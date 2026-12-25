import clicks from "../../src/analytics/clicks.json";
import sections from "../../src/analytics/sections.json";
import pl from "../../src/locales/pl/translation.json";
import { HttpError, assertValid, clientIp, isPlainObject, json, readJson } from "./http.js";
import { enforceVisitLimits } from "./rateLimit.js";

const ID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const PAGE_PATTERN = /^\/[a-z0-9/-]{0,80}$/;
const HOST_PATTERN = /^[a-z0-9.-]{1,100}$/;
const SOURCE_PATTERN = /^[a-z0-9-]{1,30}$/;
const DEVICES = ["phone", "desktop"];
const FORM_FIELDS = ["name", "email", "message"];
const QUALIFIER_STEPS = [...Object.keys(pl.qualifier.steps), "contact"];
const SECTION_IDS = sections.map(({ id }) => id);
const CLICK_IDS = clicks.map(({ id }) => id);
const MAX_PAGES = 30;
const MAX_SECONDS = 24 * 60 * 60;
const MAX_CLICKS = 1000;

const isSeconds = (value) => Number.isInteger(value) && value >= 0 && value <= MAX_SECONDS;

function isClicks(value) {
  return (
    isPlainObject(value) &&
    Object.entries(value).every(([id, count]) => CLICK_IDS.includes(id) && Number.isInteger(count) && count > 0 && count <= MAX_CLICKS)
  );
}

function isPage(value) {
  return (
    isPlainObject(value) &&
    typeof value.page === "string" &&
    PAGE_PATTERN.test(value.page) &&
    isSeconds(value.seconds) &&
    isPlainObject(value.sections) &&
    Object.entries(value.sections).every(([id, seconds]) => SECTION_IDS.includes(id) && isSeconds(seconds)) &&
    (value.lastSection === null || SECTION_IDS.includes(value.lastSection)) &&
    (value.clicks === undefined || isClicks(value.clicks))
  );
}

function isForm(value) {
  return (
    isPlainObject(value) &&
    (value.lastField === null || FORM_FIELDS.includes(value.lastField)) &&
    Array.isArray(value.errors) &&
    value.errors.length <= FORM_FIELDS.length &&
    value.errors.every((field) => FORM_FIELDS.includes(field)) &&
    typeof value.failed === "boolean" &&
    typeof value.sent === "boolean"
  );
}

function isQualifier(value) {
  return (
    isPlainObject(value) &&
    (value.lastStep === null || QUALIFIER_STEPS.includes(value.lastStep)) &&
    typeof value.sent === "boolean"
  );
}

function isChat(value) {
  return isPlainObject(value) && typeof value.asked === "boolean" && typeof value.sent === "boolean";
}

function validateVisit({ id, referrer, source = null, device, pages, form, qualifier, chat }) {
  const checks = {
    id: typeof id === "string" && ID_PATTERN.test(id),
    referrer: referrer === null || (typeof referrer === "string" && HOST_PATTERN.test(referrer)),
    source: source === null || (typeof source === "string" && SOURCE_PATTERN.test(source)),
    device: DEVICES.includes(device),
    pages: Array.isArray(pages) && pages.length > 0 && pages.length <= MAX_PAGES && pages.every(isPage),
    form: form === null || isForm(form),
    qualifier: qualifier === null || isQualifier(qualifier),
    chat: chat === null || isChat(chat),
  };
  assertValid(Object.fromEntries(Object.entries(checks).filter(([, valid]) => !valid).map(([key]) => [key, "invalid"])));
  return {
    id,
    data: {
      referrer,
      source,
      device,
      pages: pages.map(({ page, seconds, sections: seen, lastSection, clicks: clicked }) => ({ page, seconds, sections: seen, lastSection, clicks: clicked })),
      form: form && { lastField: form.lastField, errors: form.errors, failed: form.failed, sent: form.sent },
      qualifier: qualifier && { lastStep: qualifier.lastStep, sent: qualifier.sent },
      chat: chat && { asked: chat.asked, sent: chat.sent },
    },
  };
}

export async function handleVisit(request, env) {
  if (!request.headers.get("Origin")) throw new HttpError(403, "origin_required");
  await enforceVisitLimits(env, clientIp(request));
  const { id, data } = validateVisit(await readJson(request));
  await env.DB.prepare(
    `INSERT INTO visits (id, started_at, data) VALUES (?1, ?2, ?3)
     ON CONFLICT (id) DO UPDATE SET data = excluded.data`,
  ).bind(id, new Date().toISOString(), JSON.stringify(data)).run();
  return json({ ok: true }, 201);
}
