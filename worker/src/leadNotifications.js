import en from "../../src/locales/en/translation.json";
import pl from "../../src/locales/pl/translation.json";

const BATCH_SIZE = 20;
const LEASE_MS = 2 * 60_000;
const RETRY_MS = 5 * 60_000;
const REQUEST_TIMEOUT_MS = 8_000;
const RESEND_ENDPOINT = "https://api.resend.com/emails";
const RETRY_WINDOW_MS = 23 * 60 * 60_000;

const sources = { qualifier: "Dobierz rozwiązanie", chat: "Czat", contact: "Formularz kontaktowy" };
const priorities = { hot: "pilne", warm: "standardowe", cold: "na później" };
const contactFields = pl.qualifier.contact.fields;
const extraLabels = { siteUrl: "Adres strony", callTime: contactFields.callTime, description: contactFields.description, message: contactFields.message };

const confirmations = {
  pl: {
    subject: "Shellty - mam Twoje zgłoszenie",
    greeting: "Cześć!",
    promises: pl.qualifier.thanks.text,
    reply: "Jeśli chcesz coś dodać, po prostu odpowiedz na tego maila.",
    mistake: "Jeśli ta wiadomość trafiła do Ciebie przez pomyłkę, zignoruj ją.",
  },
  en: {
    subject: "Shellty - I've got your request",
    greeting: "Hi!",
    promises: en.qualifier.thanks.text,
    reply: "If you want to add anything, just reply to this email.",
    mistake: "If you received this message by mistake, please ignore it.",
  },
};

function formatClientConfirmation(lead) {
  const { subject, greeting, promises, reply, mistake } = confirmations[lead.lang];
  const promise = JSON.parse(lead.answers).service === "emergency" ? promises.emergency : promises.contact;
  return { subject, text: [greeting, promise, reply, "Tomasz Skorupski\nShellty\nhttps://shellty.pl", mistake].join("\n\n") };
}

function formatLeadNotification(lead) {
  const source = sources[lead.source];
  const answers = Object.entries(JSON.parse(lead.answers)).map(([key, value]) => {
    const step = Object.hasOwn(pl.qualifier.steps, key) ? pl.qualifier.steps[key] : undefined;
    const label = step?.summary ?? (Object.hasOwn(extraLabels, key) ? extraLabels[key] : key);
    const values = Array.isArray(value) ? value : [value];
    const formatted = values.map((item) => {
      if (typeof item === "boolean") return item ? "Tak" : "Nie";
      if (key === "callTime" && Object.hasOwn(pl.qualifier.contact.callTimes, item)) return pl.qualifier.contact.callTimes[item];
      return step?.options && Object.hasOwn(step.options, item) ? step.options[item].label ?? item : item;
    });
    return `${label}: ${formatted.join(", ")}`;
  });
  const subject = `${lead.note === null ? "Nowe zgłoszenie" : "Dopisek do zgłoszenia"} Shellty · ${source}`;
  const message = [
    `KONTAKT\nImię: ${lead.name || "-"}\nTelefon: ${lead.phone || "-"}\nE-mail: ${lead.email || "-"}`,
    lead.note !== null && `DOPISEK OD KLIENTA\n${lead.note}`,
    answers.length > 0 && `ODPOWIEDZI I SZCZEGÓŁY\n${answers.join("\n")}`,
    lead.chat_summary && `WIADOMOŚCI KLIENTA W CZACIE\n${lead.chat_summary}`,
    `ZGŁOSZENIE\nŹródło: ${source}\nPriorytet: ${priorities[lead.score]}\nPodstrona: ${lead.page || "-"}\nJęzyk: ${lead.lang}\nData (UTC): ${lead.created_at}\nNumer: ${lead.lead_id}`,
    lead.source !== "contact" && `ZGODA NA KONTAKT\n${lead.consent_text || "Zapisana przy zgłoszeniu."}`,
  ].filter(Boolean).join("\n\n");
  return { subject, text: message };
}

function buildEmail(env, lead) {
  if (lead.to_client) {
    return { to: [lead.email], reply_to: env.LEAD_MAIL_TO, ...formatClientConfirmation(lead) };
  }
  return { to: [env.LEAD_MAIL_TO], ...formatLeadNotification(lead), ...(lead.email && { reply_to: lead.email }) };
}

async function sendLeadEmail(env, lead, notificationId) {
  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `shellty/${lead.lead_id}/${notificationId}`,
      },
      body: JSON.stringify({ from: env.LEAD_MAIL_FROM, ...buildEmail(env, lead) }),
      redirect: "manual",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      const retryable = response.status >= 500 || [408, 409, 429].includes(response.status);
      return { failure: `http_${response.status}`, retryable };
    }
    const { id } = await response.json();
    if (typeof id !== "string" || !id) throw new Error("missing_message_id");
    return { providerId: id };
  } catch {
    return { failure: "response_unavailable", retryable: true };
  }
}

export async function deliverLeadNotifications(env) {
  const { results } = await env.DB.prepare(
    `SELECT id FROM lead_notifications WHERE next_attempt_at <= ?1 AND accepted_at IS NULL AND failed_at IS NULL
     ORDER BY next_attempt_at, id LIMIT ?2`,
  ).bind(Date.now(), BATCH_SIZE).all();
  if (!env.RESEND_API_KEY || !env.LEAD_MAIL_FROM || !env.LEAD_MAIL_TO) {
    if (results.length) console.error({ event: "lead_notification_failed", reason: "missing_configuration" });
    return;
  }

  for (const { id } of results) {
    const now = Date.now();
    const { meta } = await env.DB.prepare(
      `UPDATE lead_notifications SET next_attempt_at = ?1, first_attempt_at = COALESCE(first_attempt_at, ?3)
       WHERE id = ?2 AND next_attempt_at <= ?3 AND accepted_at IS NULL AND failed_at IS NULL`,
    ).bind(now + LEASE_MS, id, now).run();
    if (!meta.changes) continue;

    const lead = await env.DB.prepare(
      `SELECT leads.*, lead_notifications.note, lead_notifications.lead_id,
         lead_notifications.to_client, lead_notifications.first_attempt_at
       FROM lead_notifications JOIN leads ON leads.id = lead_notifications.lead_id
       WHERE lead_notifications.id = ?1`,
    ).bind(id).first();
    if (!lead) continue;

    const { providerId, failure, retryable } = now < lead.first_attempt_at + RETRY_WINDOW_MS
      ? await sendLeadEmail(env, lead, id)
      : { failure: "retry_window_expired", retryable: false };

    if (providerId) {
      await env.DB.prepare("UPDATE lead_notifications SET accepted_at = ?1, provider_id = ?2, last_error = NULL WHERE id = ?3")
        .bind(Date.now(), providerId, id).run();
      console.log("Lead notification accepted by Resend", lead.lead_id, providerId);
      continue;
    }

    const nextAttempt = Date.now() + RETRY_MS;
    const retry = retryable && nextAttempt < lead.first_attempt_at + RETRY_WINDOW_MS;
    await env.DB.prepare("UPDATE lead_notifications SET next_attempt_at = ?1, failed_at = ?2, last_error = ?3 WHERE id = ?4")
      .bind(nextAttempt, retry ? null : Date.now(), failure, id).run();
    if (retry) {
      console.warn("Lead notification retry scheduled", lead.lead_id, failure);
    } else {
      console.error({ event: "lead_notification_failed", leadId: lead.lead_id, reason: failure });
    }
  }
}
