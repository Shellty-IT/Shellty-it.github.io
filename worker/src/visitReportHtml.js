const BLUE = "#257de0";
const ORANGE = "#f47230";
const EMPTY = "#eef1f5";
const TEXT = "#1a1f26";
const MUTED = "#5c6672";
const LINE = "#e1e6ec";
const FONT = "font-family:Arial,Helvetica,sans-serif;";

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escape = (value) => String(value).replace(/[&<>"]/g, (character) => ENTITIES[character]);

const duration = (seconds) => (seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`);

const formatDay = (date) => date.toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", timeZone: "Europe/Warsaw" });

const table = (rows, style = "") =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${style}">${rows}</table>`;

const paragraph = (text, style = "") => `<p style="margin:0;${FONT}font-size:14px;line-height:1.5;color:${TEXT};${style}">${text}</p>`;

const heading = (text) => `<h2 style="margin:32px 0 10px;${FONT}font-size:17px;line-height:1.3;color:${TEXT}">${escape(text)}</h2>`;

function bar(parts, max) {
  const filled = parts.filter(([value]) => value > 0).map(([value, color]) => [Math.max(1, Math.round((value / max) * 100)), color]);
  const rest = 100 - filled.reduce((sum, [width]) => sum + width, 0);
  const cells = [...filled, ...(rest > 0 ? [[rest, EMPTY]] : [])];
  return table(`<tr>${cells.map(([width, color]) =>
    `<td width="${width}%" bgcolor="${color}" style="height:16px;font-size:0;line-height:0">&nbsp;</td>`).join("")}</tr>`);
}

const barRow = (label, parts, max, value) => `<tr>
<td width="42%" style="padding:6px 10px 6px 0;${FONT}font-size:14px;line-height:1.35;color:${TEXT}">${escape(label)}</td>
<td style="padding:6px 0">${bar(parts, max)}</td>
<td width="96" align="right" style="padding:6px 0 6px 10px;${FONT}font-size:13px;line-height:1.35;color:${TEXT}">${escape(value)}</td>
</tr>`;

const legend = (color, text) =>
  `<span style="display:inline-block;width:10px;height:10px;background:${color}">&nbsp;</span>&nbsp;${escape(text)}`;

function sourcesBlock({ sources }) {
  const max = sources[0].visits;
  return heading("1. Skąd przyszli") +
    table(sources.map(({ label, visits, contacts }) => barRow(label, [[visits, BLUE]], max, `${visits}, kontakt: ${contacts}`)).join(""));
}

function exitsBlock({ exits, otherExits }) {
  const max = Math.max(...exits.map(({ seen }) => seen));
  return heading("2. Co widzieli i gdzie wyszli") +
    paragraph(`${legend(BLUE, "poszli dalej lub się odezwali")} &nbsp; ${legend(ORANGE, "tu wyszli bez kontaktu")}`, `font-size:12px;color:${MUTED};padding-bottom:6px;`) +
    table(exits.map(({ label, seen, left }) => barRow(label, [[seen - left, BLUE], [left, ORANGE]], max, `wyszło ${left} z ${seen}`)).join("")) +
    (otherExits ? paragraph(`W pozostałych miejscach wyszło: ${otherExits}`, `font-size:13px;color:${MUTED};padding-top:6px;`) : "");
}

function causesBlock({ causes }) {
  if (!causes.length) return "";
  return heading("3. Co może być przyczyną") + table(causes.map(({ label, count, seconds, reason, detail }) => `<tr>
<td style="padding:12px 0;border-top:1px solid ${LINE}">
${paragraph(`<b>${escape(label)}</b>`)}
${paragraph(escape(`Wizyty: ${count}${seconds === null ? "" : `, zwykle ${duration(seconds)}`}`), `font-size:13px;color:${MUTED};`)}
${paragraph(escape(reason), "padding-top:4px;")}
${detail ? paragraph(escape(detail), `font-size:13px;color:${MUTED};padding-top:2px;`) : ""}
</td></tr>`).join(""));
}

function clicksBlock({ clicks }) {
  return heading("4. Co klikali") + (clicks.length
    ? table(clicks.map(({ label, count }) => barRow(label, [[count, BLUE]], clicks[0].count, count)).join(""))
    : paragraph("Nikt nic nie kliknął.", `color:${MUTED};`));
}

const chip = (text, style = `border:1px solid ${LINE};`) =>
  `<span style="display:inline-block;vertical-align:middle;margin:3px 0;padding:3px 8px;${style}">${text}</span>`;

function visitRow({ startedAt, device, source, steps, moreSteps, outcome }) {
  const path = [
    chip(escape(source)),
    ...steps.map(({ label, seconds, clicks }) =>
      chip(`${escape(label)}, ${duration(seconds)}${clicks.length ? `<br><span style="color:${BLUE}">klik: ${escape(clicks.join(", "))}</span>` : ""}`)),
    ...(moreSteps ? [chip(`i dalsze podstrony: ${moreSteps}`)] : []),
    outcome
      ? chip(escape(outcome), `background:${BLUE};color:#ffffff;border:1px solid ${BLUE};`)
      : chip("wyjście", `border:2px solid ${ORANGE};`),
  ];
  return `<tr><td style="padding:10px 0;border-top:1px solid ${LINE}">
${paragraph(`${formatDay(new Date(startedAt))}, ${device === "phone" ? "telefon" : "komputer"}`, `font-size:12px;color:${MUTED};`)}
${paragraph(path.join(" &rarr; "), "font-size:13px;")}
</td></tr>`;
}

const recentBlock = ({ recent }) => heading("5. Ostatnie wizyty krok po kroku") + table(recent.map(visitRow).join(""));

function introBlock(summary, { weeks, weekCount, previousCount, minVisits }, dates) {
  const { total, phones, lost, outcomes, exits, failedForms } = summary;
  const [worst] = exits;
  const headline = worst.left
    ? `Najczęściej wychodzą tutaj: ${worst.label}`
    : "Każda wizyta skończyła się kontaktem";
  const contacts = outcomes.length ? ` (${outcomes.map(({ label, count }) => `${label}: ${count}`).join(", ")})` : "";
  const lines = [
    `Wizyty: ${total}${previousCount ? `, poprzednio: ${previousCount}` : ""}. Telefon: ${phones}, komputer: ${total - phones}.`,
    `Z kontaktem: ${total - lost}${contacts}. Bez kontaktu: ${lost}.`,
  ];
  if (weeks > 1) lines.push(`W ostatnim tygodniu było mniej niż ${minVisits} wizyt (${weekCount}), więc raport obejmuje ${weeks} tygodnie.`);
  if (total < minVisits) lines.push("To wciąż mało wizyt. Traktuj wnioski jako wskazówki, a nie pewniki.");
  return paragraph(`Shellty, ${dates}`, `font-size:13px;color:${MUTED};`) +
    `<h1 style="margin:6px 0 10px;${FONT}font-size:22px;line-height:1.3;color:${TEXT}">${escape(headline)}</h1>` +
    lines.map((line) => paragraph(escape(line))).join("") +
    (failedForms ? paragraph(`<b>Uwaga: formularz się nie wysłał. Liczba wizyt: ${failedForms}. Sprawdź, czy działa.</b>`, `margin-top:12px;padding:10px;border:2px solid ${ORANGE};`) : "");
}

const page = (content) => `<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#ffffff">${table(`<tr><td align="center" style="padding:24px 16px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:620px;text-align:left"><tr><td>${content}</td></tr></table>
</td></tr>`)}</body></html>`;

export function renderVisitReport(summary, period) {
  const dates = `${formatDay(period.from)} - ${formatDay(period.to)}`;
  const subject = `Shellty - gdzie ludzie wychodzą ze strony (${dates})`;
  if (!summary.total) return { subject, html: page(paragraph(`Shellty, ${dates}`, `color:${MUTED};`) + paragraph("W tym czasie nie było żadnych wizyt.")) };
  return {
    subject,
    html: page([
      introBlock(summary, period, dates),
      sourcesBlock(summary),
      exitsBlock(summary),
      causesBlock(summary),
      clicksBlock(summary),
      recentBlock(summary),
    ].join("")),
  };
}
