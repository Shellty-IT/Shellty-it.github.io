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

it("emails a weekly summary that shows where visitors give up", async () => {
  const start = visit().pages[0];
  await send(visit());
  await send(visit({ form: { lastField: "message", errors: [], failed: false, sent: true }, device: "desktop" }));
  await send(visit({ pages: [start], form: null, qualifier: { lastStep: "timeline", sent: false }, referrer: null }));
  await send(visit({ pages: [{ ...start, page: "/portfolio/tomi-forno", sections: {}, lastSection: null }], form: null }));
  await env.DB.prepare("INSERT INTO visits VALUES ('poprzednia', ?1, '{}')").bind(new Date(Date.now() - 8 * 86_400_000).toISOString()).run();

  const fetch = vi.spyOn(globalThis, "fetch")
    .mockImplementationOnce(async () => new Response(null, { status: 503 }))
    .mockImplementation(async () => Response.json({ id: "resend-message" }));
  await worker.scheduled({ cron: REPORT_CRON, scheduledTime: Date.now() + 1000 }, bindings);

  expect(fetch).toHaveBeenCalledTimes(2);
  const { to, subject, text } = JSON.parse(fetch.mock.calls[1][1].body);
  expect(to).toEqual(["kontakt@shellty.pl"]);
  expect(subject).toContain("Shellty - co działo się na stronie");
  for (const line of [
    "W tym tygodniu: 4, tydzień wcześniej: 1",
    "Telefon lub tablet: 3, komputer: 1",
    "Zakończone zgłoszeniem: 1",
    "www.google.com: 3",
    "Usługi - karty usług - wizyty: 3, średnio 25 s",
    "Usługi → Kontakt: 2",
    "Weszło na Kontakt: 2, zaczęło pisać: 2, wysłało: 1",
    "Przerwane przy polu Email: 1",
    "Błąd w polu Email: 1",
    "Otworzyło: 1, wysłało: 0",
    "Tomi Forno: 1",
    "1 z 4 wizyt skończyło się bez rozpoczęcia formularza",
  ]) expect(text).toContain(line);
  expect(text).not.toMatch(/undefined|null|NaN/);
});

it("reports a week without visits", async () => {
  const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json({ id: "resend-message" }));
  await worker.scheduled({ cron: REPORT_CRON, scheduledTime: Date.now() }, bindings);
  expect(JSON.parse(fetch.mock.calls[0][1].body).text).toContain("nie było żadnych wizyt");
});
