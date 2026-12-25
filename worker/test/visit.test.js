import { env } from "cloudflare:test";
import { afterEach, expect, it, vi } from "vitest";
import worker from "../src/index.js";
import { REPORT_CRON } from "../src/visitReport.js";

const bindings = { ...env, VISIT_LIMIT_PER_IP_PER_DAY: "40", RESEND_API_KEY: "test-key", LEAD_MAIL_FROM: "zgloszenia@mail.shellty.pl", LEAD_MAIL_TO: "kontakt@shellty.pl" };

const visit = (overrides = {}) => ({
  id: crypto.randomUUID(),
  referrer: "www.google.com",
  device: "phone",
  pages: [
    { page: "/services", seconds: 40, sections: { "services-cards": 25, "services-reviews": 5 }, lastSection: "services-reviews" },
    { page: "/contact", seconds: 20, sections: { "contact-form": 20 }, lastSection: "contact-form" },
  ],
  form: { lastField: "email", errors: ["email"], failed: false, sent: false },
  qualifier: null,
  chat: null,
  ...overrides,
});

const send = (body, { origin = "http://localhost:3000", ip = "203.0.113.7" } = {}) => worker.fetch(
  new Request("https://worker.test/visit", {
    method: "POST",
    headers: { "CF-Connecting-IP": ip, "Content-Type": "text/plain", ...(origin && { Origin: origin }) },
    body: JSON.stringify(body),
  }), bindings,
);

const storedVisits = async () => (await env.DB.prepare("SELECT id, data FROM visits").all()).results;

afterEach(async () => {
  vi.restoreAllMocks();
  await env.DB.prepare("DELETE FROM visits").run();
});

it("keeps one record per visit and overwrites it with the latest state", async () => {
  const body = visit();
  expect((await send(body)).status).toBe(201);
  expect((await send({ ...body, form: { ...body.form, sent: true }, email: "ktos@example.test" })).status).toBe(201);
  const [stored, ...others] = await storedVisits();
  expect(others).toEqual([]);
  expect(JSON.parse(stored.data).form.sent).toBe(true);
  expect(stored.data).not.toContain("example.test");
});

it("rejects free text, unknown sections, missing origin and excessive traffic", async () => {
  const page = visit().pages[0];
  for (const overrides of [
    { id: "1" },
    { referrer: "https://spam.test/kup teraz" },
    { device: "tv" },
    { pages: [] },
    { pages: [{ ...page, page: "/Kup teraz" }] },
    { pages: [{ ...page, sections: { spam: 1 } }] },
    { pages: [{ ...page, seconds: -1 }] },
    { form: { ...visit().form, lastField: "treść" } },
    { qualifier: { lastStep: "spam", sent: false } },
    { chat: { asked: "tak", sent: false } },
  ]) {
    expect((await send(visit(overrides))).status, JSON.stringify(overrides)).toBe(400);
  }
  expect((await send(visit(), { origin: null })).status).toBe(403);
  expect(await storedVisits()).toEqual([]);

  const statuses = [];
  for (let i = 0; i < 41; i += 1) statuses.push((await send(visit(), { ip: "203.0.113.8" })).status);
  expect(statuses.at(-2)).toBe(201);
  expect(statuses.at(-1)).toBe(429);
});

const DAY_MS = 86_400_000;
const storeOlder = (count, days, data = visit()) => env.DB.batch(Array.from({ length: count }, () =>
  env.DB.prepare("INSERT INTO visits VALUES (?1, ?2, ?3)")
    .bind(crypto.randomUUID(), new Date(Date.now() - days * DAY_MS).toISOString(), JSON.stringify(data))));

const plainText = (html) => html.replace(/<style.*?<\/style>|<[^>]+>/gs, " ").replace(/&nbsp;|&rarr;/g, " ").replace(/\s+/g, " ");

async function sendReport() {
  const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json({ id: "resend-message" }));
  await worker.scheduled({ cron: REPORT_CRON, scheduledTime: Date.now() + 1000 }, bindings);
  const { to, subject, html } = JSON.parse(fetch.mock.calls.at(-1)[1].body);
  return { to, subject, html, text: plainText(html) };
}

it("accepts visits with and without clicks and a tagged link", async () => {
  const [page] = visit().pages;
  expect((await send(visit({ source: "oferteo", pages: [{ ...page, clicks: { email: 2 } }] }))).status).toBe(201);
  const [{ data }] = await storedVisits();
  expect(JSON.parse(data)).toMatchObject({ source: "oferteo", pages: [{ clicks: { email: 2 } }] });
  for (const overrides of [
    { source: "kup teraz" },
    { pages: [{ ...page, clicks: { spam: 1 } }] },
    { pages: [{ ...page, clicks: { email: 0 } }] },
    { pages: [{ ...page, clicks: "email" }] },
  ]) {
    expect((await send(visit(overrides))).status, JSON.stringify(overrides)).toBe(400);
  }
});

it("emails a report that shows where visitors come from, leave and what may stop them", async () => {
  const [services, contact] = visit().pages;
  const clicks = (page, ...ids) => ({ ...page, clicks: Object.fromEntries(ids.map((id) => [id, 1])) });
  await send(visit());
  await send(visit({ form: { lastField: "message", errors: [], failed: false, sent: true }, device: "desktop" }));
  await send(visit({ pages: [clicks(services, "services-video"), clicks(contact, "email")], form: null, source: "oferteo" }));
  await send(visit({ pages: [clicks(services, "ask-websites")], form: null, qualifier: { lastStep: "timeline", sent: false }, referrer: null }));
  await send(visit({ pages: [{ page: "/", seconds: 4, sections: { "home-intro": 4 }, lastSection: "home-intro", clicks: {} }], form: null, referrer: null }));
  await send(visit({ pages: [{ page: "/portfolio/tomi-forno", seconds: 0, sections: {}, lastSection: null }], form: null }));

  const { to, subject, text } = await sendReport();
  expect(to).toEqual(["kontakt@shellty.pl"]);
  expect(subject).toContain("Shellty - gdzie ludzie wychodzą ze strony");
  for (const line of [
    "Wizyty: 6. Telefon: 5, komputer: 1.",
    "Z kontaktem: 2 (",
    "wysłany formularz: 1",
    "kliknięty adres e-mail: 1",
    "Bez kontaktu: 4.",
    "Google 3, kontakt: 1",
    "Link „oferteo” 1, kontakt: 1",
    "Usługi - opinie wyszło 1 z 4",
    "Kontakt - formularz wyszło 1 z 3",
    "Start - opis i przyciski Wizyty: 1, zwykle 4 s Wychodzą, zanim cokolwiek przeczytają.",
    "Kliknięcia na tej podstronie: brak.",
    "przerwali przy polu Email.",
    "Błędy w polach: Email (1).",
    "Przerwali na kroku Termin.",
    "Usługi - „Zapytaj o tę usługę”: strony internetowe 1",
    "Tomi Forno, 0 s wyjście",
    "klik: adres e-mail kliknięty adres e-mail",
  ]) expect(text).toContain(line);
  expect(text).not.toMatch(/undefined|null|NaN/);
});

it("covers four weeks only while a single week has too few visits", async () => {
  await storeOlder(2, 10);
  await storeOlder(1, 40);
  await send(visit());
  const quiet = await sendReport();
  expect(quiet.text).toContain("Wizyty: 3, poprzednio: 1.");
  expect(quiet.text).toContain("mniej niż 20 wizyt (1), więc raport obejmuje 4 tygodnie");

  await storeOlder(19, 2);
  const busy = await sendReport();
  expect(busy.text).toContain("Wizyty: 20, poprzednio: 2.");
  expect(busy.text).not.toContain("4 tygodnie");
});

it("warns when the contact form failed to send", async () => {
  await send(visit({ form: { lastField: "message", errors: [], failed: true, sent: false } }));
  expect((await sendReport()).text).toContain("formularz się nie wysłał. Liczba wizyt: 1");
});

it("retries a failed report and handles a period without visits", async () => {
  const fetch = vi.spyOn(globalThis, "fetch")
    .mockImplementationOnce(async () => new Response(null, { status: 503 }))
    .mockImplementation(async () => Response.json({ id: "resend-message" }));
  await worker.scheduled({ cron: REPORT_CRON, scheduledTime: Date.now() }, bindings);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(JSON.parse(fetch.mock.calls[1][1].body).html).toContain("nie było żadnych wizyt");
});
