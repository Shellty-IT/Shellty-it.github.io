const RESEND_ENDPOINT = "https://api.resend.com/emails";
const REQUEST_TIMEOUT_MS = 8_000;

export function isEmailConfigured(env) {
  return Boolean(env.RESEND_API_KEY && env.LEAD_MAIL_FROM && env.LEAD_MAIL_TO);
}

export async function sendEmail(env, email, idempotencyKey) {
  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ from: env.LEAD_MAIL_FROM, ...email }),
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
