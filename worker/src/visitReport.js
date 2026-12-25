import sections from "../../src/analytics/sections.json";
import pl from "../../src/locales/pl/translation.json";
import metadata from "../../src/seo/metadata.json";
import { isEmailConfigured, sendEmail } from "./email.js";

export const REPORT_CRON = "0 6 * * MON";

const WEEK_MS = 7 * 24 * 60 * 60_000;
const MAX_ATTEMPTS = 3;
const TOP = 10;
const MIN_VISITS = 20;
const ROUTE_NAMES = { "/": "home", "/about": "about", "/services": "services", "/experience": "experience", "/skills": "skills", "/portfolio": "portfolio", "/contact": "contact" };
const SECTION_LABELS = Object.fromEntries(sections.map(({ id, label }) => [id, label]));

function pageLabel(page) {
  if (ROUTE_NAMES[page]) return pl.nav[ROUTE_NAMES[page]];
  const project = metadata.routes[`${page}/`]?.project;
  return project ? pl.portfolio.projects[project].title : page;
}

const placeLabel = (page, section) => (section ? `${pageLabel(page)} - ${SECTION_LABELS[section]}` : pageLabel(page));
const fieldLabel = (field) => (field ? pl.contact.fields[field] : "nieznane");
const stepLabel = (step) => pl.qualifier.steps[step]?.summary ?? (step ? "Dane kontaktowe" : "pierwsze pytanie");

function duration(seconds) {
  return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

function countBy(items) {
  const counts = new Map();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

function timeSpent(visits, entries) {
  const places = new Map();
  for (const visit of visits) {
    const seen = new Map();
    for (const [place, seconds] of visit.pages.flatMap(entries)) seen.set(place, (seen.get(place) ?? 0) + seconds);
    for (const [place, seconds] of seen) {
      const total = places.get(place) ?? { visits: 0, seconds: 0 };
      places.set(place, { visits: total.visits + 1, seconds: total.seconds + seconds });
    }
  }
  return [...places].map(([place, { visits: count, seconds }]) => ({ place, visits: count, average: Math.round(seconds / count) }));
}

const isConverted = ({ form, qualifier, chat }) => Boolean(form?.sent || qualifier?.sent || chat?.sent);
const triedContact = ({ form, qualifier, chat }) => Boolean(form || qualifier || chat);

function exitPlace({ pages }) {
  const { page, lastSection } = pages.at(-1);
  return placeLabel(page, lastSection);
}

function block(title, lines) {
  return [title, ...(lines.length ? lines.map((line) => `- ${line}`) : ["- brak danych"])].join("\n");
}

const counted = (entries, limit = TOP) => entries.slice(0, limit).map(([name, count]) => `${name}: ${count}`);

function conclusions(visits, lost, abandonedForms, abandonedQualifiers) {
  const lines = [];
  if (visits.length < MIN_VISITS) lines.push(`Wizyt jest mniej niż ${MIN_VISITS}, więc traktuj to jako pierwsze wskazówki, a nie pewne wnioski.`);
  const untouched = lost.filter((visit) => !triedContact(visit)).length;
  if (untouched) lines.push(`${untouched} z ${visits.length} wizyt skończyło się bez rozpoczęcia formularza, „Zgłoś sprawę” i czatu. Te osoby odeszły wcześniej, więc powodu szukaj w treści podstron, a nie w formularzu.`);
  if (lost.length) lines.push(`Najwięcej wizyt bez zgłoszenia kończy się tutaj: ${countBy(lost.map(exitPlace))[0][0]}.`);
  if (abandonedForms.length) lines.push(`Formularz kontaktowy najczęściej jest porzucany przy polu: ${countBy(abandonedForms.map(({ form }) => fieldLabel(form.lastField)))[0][0]}.`);
  if (abandonedQualifiers.length) lines.push(`„Zgłoś sprawę” najczęściej jest porzucane na kroku: ${countBy(abandonedQualifiers.map(({ qualifier }) => stepLabel(qualifier.lastStep)))[0][0]}.`);
  return lines;
}

export function formatVisitReport(visits, previousCount, from, to) {
  const day = (date) => date.toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", timeZone: "Europe/Warsaw" });
  const subject = `Shellty - co działo się na stronie (${day(from)} - ${day(to)})`;
  if (!visits.length) return { subject, text: `W tym tygodniu nie było żadnych wizyt.\nTydzień wcześniej: ${previousCount}.` };

  const lost = visits.filter((visit) => !isConverted(visit));
  const forms = visits.filter(({ form }) => form);
  const qualifiers = visits.filter(({ qualifier }) => qualifier);
  const chats = visits.filter(({ chat }) => chat);
  const abandonedForms = forms.filter(({ form }) => !form.sent);
  const abandonedQualifiers = qualifiers.filter(({ qualifier }) => !qualifier.sent);
  const sawContact = visits.filter(({ pages }) => pages.some(({ page }) => page === "/contact")).length;
  const formErrors = countBy(forms.flatMap(({ form }) => form.errors.map(fieldLabel)));
  const failedForms = forms.filter(({ form }) => form.failed).length;

  const pages = timeSpent(visits, ({ page, seconds }) => [[pageLabel(page), seconds]])
    .sort((a, b) => b.visits - a.visits);
  const places = timeSpent(visits, ({ page, sections: seen }) => Object.entries(seen).map(([id, seconds]) => [placeLabel(page, id), seconds]))
    .sort((a, b) => b.average * b.visits - a.average * a.visits);
  const timeLine = ({ place, visits: count, average }) => `${place} - wizyty: ${count}, średnio ${duration(average)}`;

  const text = [
    block("NAJWAŻNIEJSZE", conclusions(visits, lost, abandonedForms, abandonedQualifiers)),
    block("WIZYTY", [
      `W tym tygodniu: ${visits.length}, tydzień wcześniej: ${previousCount}`,
      `Telefon lub tablet: ${visits.filter(({ device }) => device === "phone").length}, komputer: ${visits.filter(({ device }) => device === "desktop").length}`,
      `Zakończone zgłoszeniem: ${visits.length - lost.length}`,
    ]),
    block("SKĄD PRZYSZLI", counted(countBy(visits.map(({ referrer }) => referrer ?? "wejście bezpośrednie lub nieznane")))),
    block("PODSTRONY", pages.slice(0, TOP).map(timeLine)),
    block("SEKCJE, NA KTÓRYCH ZATRZYMALI SIĘ NAJDŁUŻEJ (czas na ekranie)", places.slice(0, TOP).map(timeLine)),
    block("GDZIE KOŃCZYLI WIZYTĘ BEZ ZGŁOSZENIA", counted(countBy(lost.map(exitPlace)))),
    block("NAJCZĘSTSZE DROGI", counted(countBy(visits.map((visit) => visit.pages.map(({ page }) => pageLabel(page)).join(" → "))), 5)),
    block("FORMULARZ KONTAKTOWY", [
      `Weszło na Kontakt: ${sawContact}, zaczęło pisać: ${forms.length}, wysłało: ${forms.length - abandonedForms.length}`,
      ...counted(countBy(abandonedForms.map(({ form }) => `Przerwane przy polu ${fieldLabel(form.lastField)}`))),
      ...counted(formErrors.map(([field, count]) => [`Błąd w polu ${field}`, count])),
      ...(failedForms ? [`Nieudana wysyłka: ${failedForms}`] : []),
    ]),
    block("„ZGŁOŚ SPRAWĘ”", [
      `Otworzyło: ${qualifiers.length}, wysłało: ${qualifiers.length - abandonedQualifiers.length}`,
      ...counted(countBy(abandonedQualifiers.map(({ qualifier }) => `Przerwane na kroku ${stepLabel(qualifier.lastStep)}`))),
    ]),
    block("CZAT", [
      `Otworzyło: ${chats.length}, zadało pytanie: ${chats.filter(({ chat }) => chat.asked).length}, zostawiło kontakt: ${chats.filter(({ chat }) => chat.sent).length}`,
    ]),
  ].join("\n\n");
  return { subject, text };
}

export async function sendVisitReport(env, nowMs) {
  if (!isEmailConfigured(env)) {
    console.error({ event: "visit_report_failed", reason: "missing_configuration" });
    return;
  }
  const to = new Date(nowMs);
  const from = new Date(nowMs - WEEK_MS);
  const before = new Date(nowMs - 2 * WEEK_MS);
  const [current, previous] = await env.DB.batch([
    env.DB.prepare("SELECT data FROM visits WHERE started_at >= ?1 AND started_at < ?2").bind(from.toISOString(), to.toISOString()),
    env.DB.prepare("SELECT COUNT(*) AS total FROM visits WHERE started_at >= ?1 AND started_at < ?2").bind(before.toISOString(), from.toISOString()),
  ]);
  const visits = current.results.map(({ data }) => JSON.parse(data));
  const email = { to: [env.LEAD_MAIL_TO], ...formatVisitReport(visits, previous.results[0].total, from, to) };

  let result;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    result = await sendEmail(env, email, `shellty/visits/${to.toISOString().slice(0, 10)}`);
    if (result.providerId || !result.retryable) break;
  }
  if (result.failure) console.error({ event: "visit_report_failed", reason: result.failure });
}
