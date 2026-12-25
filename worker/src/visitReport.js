import { isEmailConfigured, sendEmail } from "./email.js";
import { renderVisitReport } from "./visitReportHtml.js";
import { summarizeVisits } from "./visitSummary.js";

export const REPORT_CRON = "0 6 * * MON";

const WEEK_MS = 7 * 24 * 60 * 60_000;
const MIN_VISITS = 20;
const LONG_PERIOD_WEEKS = 4;
const MAX_ATTEMPTS = 3;

const countVisits = (env, from, to) =>
  env.DB.prepare("SELECT COUNT(*) AS total FROM visits WHERE started_at >= ?1 AND started_at < ?2").bind(from.toISOString(), to.toISOString());

export async function buildVisitReport(env, nowMs) {
  const weeksAgo = (weeks) => new Date(nowMs - weeks * WEEK_MS);
  const to = weeksAgo(0);
  const { total: weekCount } = await countVisits(env, weeksAgo(1), to).first();
  const weeks = weekCount < MIN_VISITS ? LONG_PERIOD_WEEKS : 1;
  const from = weeksAgo(weeks);
  const [current, previous] = await env.DB.batch([
    env.DB.prepare("SELECT started_at, data FROM visits WHERE started_at >= ?1 AND started_at < ?2 ORDER BY started_at DESC").bind(from.toISOString(), to.toISOString()),
    countVisits(env, weeksAgo(2 * weeks), from),
  ]);
  const visits = current.results.map(({ started_at: startedAt, data }) => ({ ...JSON.parse(data), startedAt }));
  return renderVisitReport(summarizeVisits(visits), {
    from, to, weeks, weekCount, previousCount: previous.results[0].total, minVisits: MIN_VISITS,
  });
}

export async function sendVisitReport(env, nowMs) {
  if (!isEmailConfigured(env)) {
    console.error({ event: "visit_report_failed", reason: "missing_configuration" });
    return;
  }
  const email = { to: [env.LEAD_MAIL_TO], ...await buildVisitReport(env, nowMs) };

  let result;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    result = await sendEmail(env, email, `shellty/visits/${new Date(nowMs).toISOString().slice(0, 10)}`);
    if (result.providerId || !result.retryable) break;
  }
  if (result.failure) console.error({ event: "visit_report_failed", reason: result.failure });
}
