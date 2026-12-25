import clicks from "../../src/analytics/clicks.json";
import sections from "../../src/analytics/sections.json";
import pl from "../../src/locales/pl/translation.json";
import metadata from "../../src/seo/metadata.json";

const TOP_EXITS = 8;
const TOP_CAUSES = 3;
const TOP_CLICKS = 10;
const RECENT_VISITS = 10;
const MAX_STEPS = 6;
const GLANCE_SECONDS = 10;
const READING_SECONDS = 30;

const ROUTE_NAMES = { "/": "home", "/about": "about", "/services": "services", "/experience": "experience", "/skills": "skills", "/portfolio": "portfolio", "/contact": "contact" };
const SECTION_LABELS = Object.fromEntries(sections.map(({ id, label }) => [id, label]));
const CLICK_LABELS = Object.fromEntries(clicks.map(({ id, label }) => [id, label]));
const REFERRERS = [
  [/^mail\.google\.|android\.gm$/, "Gmail"],
  [/google/, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/duckduckgo/, "DuckDuckGo"],
  [/linkedin|^lnkd\.in$/, "LinkedIn"],
  [/facebook/, "Facebook"],
  [/instagram/, "Instagram"],
  [/oferteo/, "Oferteo"],
  [/github/, "GitHub"],
];

const hasClicked = (id) => ({ pages }) => pages.some((page) => page.clicks?.[id]);
const OUTCOMES = [
  ["wysłany formularz", ({ form }) => form?.sent],
  ["wysłane „Zgłoś sprawę”", ({ qualifier }) => qualifier?.sent],
  ["kontakt zostawiony na czacie", ({ chat }) => chat?.sent],
  ["kliknięty adres e-mail", hasClicked("email")],
  ["przejście do wyceny", hasClicked("pricing")],
];

function pageLabel(page) {
  if (ROUTE_NAMES[page]) return pl.nav[ROUTE_NAMES[page]];
  const project = metadata.routes[`${page}/`]?.project;
  return project ? pl.portfolio.projects[project].title : page;
}

const placeLabel = (page, section) => (section ? `${pageLabel(page)} - ${SECTION_LABELS[section]}` : pageLabel(page));
const fieldLabel = (field) => (field ? pl.contact.fields[field] : "nieznane");
const stepLabel = (step) => pl.qualifier.steps[step]?.summary ?? (step ? "Dane kontaktowe" : "pierwsze pytanie");

function sourceLabel({ source, referrer }) {
  if (source) return `Link „${source}”`;
  if (!referrer) return "Nie wiadomo";
  return REFERRERS.find(([pattern]) => pattern.test(referrer))?.[1] ?? referrer.replace(/^www\./, "");
}

const outcomeOf = (visit) => OUTCOMES.find(([, happened]) => happened(visit))?.[0] ?? null;
const lastPage = ({ pages }) => pages.at(-1);
const exitPlace = (visit) => placeLabel(lastPage(visit).page, lastPage(visit).lastSection);
const triedContact = ({ form, qualifier, chat }) => Boolean(form || qualifier || chat);

function exitSeconds(visit) {
  const { seconds, sections: seen, lastSection } = lastPage(visit);
  return lastSection ? seen[lastSection] : seconds;
}

function seenPlaces({ pages }) {
  return new Set(pages.flatMap(({ page, sections: seen }) => {
    const ids = Object.keys(seen);
    return ids.length ? ids.map((id) => placeLabel(page, id)) : [pageLabel(page)];
  }));
}

function groupBy(items, keyOf) {
  const groups = new Map();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups].sort((a, b) => b[1].length - a[1].length);
}

const listCounts = (counts) => counts.map(({ label, count }) => `${label} (${count})`).join(", ");
const mostly = (group) => (group.length > 1 ? ", najczęściej" : "");
const countBy = (items) => groupBy(items, (item) => item).map(([label, group]) => ({ label, count: group.length }));

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return Math.round(sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2);
}

function summarizeSources(visits) {
  return groupBy(visits, sourceLabel).map(([label, group]) => ({
    label, visits: group.length, contacts: group.filter(outcomeOf).length,
  }));
}

function summarizeExits(visits, lost) {
  const left = new Map(countBy(lost.map(exitPlace)).map(({ label, count }) => [label, count]));
  return countBy(visits.flatMap((visit) => [...seenPlaces(visit)]))
    .map(({ label, count }) => ({ label, seen: count, left: left.get(label) ?? 0 }))
    .sort((a, b) => b.left - a.left || b.seen - a.seen);
}

function guessReason(group, seconds) {
  const { page } = lastPage(group[0]);
  if (page === "/contact") return "Doszli do Kontaktu, ale nie napisali. Byli blisko decyzji, więc coś ich wstrzymało na końcu, np. brak ceny albo terminu.";
  if (seconds < GLANCE_SECONDS) {
    return group.filter(({ pages }) => pages.length === 1).length * 2 >= group.length
      ? "Wychodzą, zanim cokolwiek przeczytają. Szukali czegoś innego albo pierwszy ekran ich nie przekonał."
      : "Rzucili okiem i wyszli. Nie znaleźli tu tego, po co przeszli na tę podstronę.";
  }
  if (seconds < READING_SECONDS) return "Przejrzeli pobieżnie i wyszli. Treść ich nie dotyczyła albo trudno było znaleźć to, co ważne.";
  if (page === "/services") return "Czytali uważnie i wyszli. Temat ich ciekawi, ale czegoś brakuje, np. ceny albo przykładu.";
  if (page.startsWith("/portfolio")) return "Oglądali dokładnie i wyszli. Projekty ich ciekawią, ale nie zobaczyli powodu, żeby się odezwać.";
  return "Czytali uważnie i wyszli. Treść ich zatrzymała, ale zabrakło następnego kroku.";
}

function placeCause([label, group]) {
  const seconds = median(group.map(exitSeconds));
  const measured = group.map((visit) => lastPage(visit).clicks).filter(Boolean);
  const clicked = countBy(measured.flatMap((ids) => Object.keys(ids).map((id) => CLICK_LABELS[id])));
  return {
    label, count: group.length, seconds,
    reason: guessReason(group, seconds),
    detail: measured.length ? `Kliknięcia na tej podstronie: ${clicked.length ? listCounts(clicked) : "brak"}.` : null,
  };
}

function contactCauses(lost) {
  const causes = [];
  const [forms, qualifiers, chats] = ["form", "qualifier", "chat"].map((part) => lost.filter((visit) => visit[part]));
  if (forms.length) {
    const [field] = countBy(forms.map(({ form }) => fieldLabel(form.lastField)));
    const errors = countBy(forms.flatMap(({ form }) => form.errors.map(fieldLabel)));
    causes.push({
      label: "Zaczęty formularz", count: forms.length, seconds: null,
      reason: `Zaczęli pisać i przerwali${mostly(forms)} przy polu ${field.label}. Przeszkadza raczej sam formularz niż oferta.`,
      detail: errors.length ? `Błędy w polach: ${listCounts(errors)}.` : null,
    });
  }
  if (qualifiers.length) {
    const [step] = countBy(qualifiers.map(({ qualifier }) => stepLabel(qualifier.lastStep)));
    causes.push({
      label: "Otwarte „Zgłoś sprawę”", count: qualifiers.length, seconds: null,
      reason: `Przerwali${mostly(qualifiers)} na kroku ${step.label}. To pytanie może być za trudne albo zadane za wcześnie.`,
      detail: null,
    });
  }
  if (chats.length) {
    const asked = chats.filter(({ chat }) => chat.asked).length;
    causes.push({
      label: "Otwarty czat", count: chats.length, seconds: null,
      reason: asked ? "Zapytali i wyszli. Odpowiedź im wystarczyła albo nie pomogła." : "Otworzyli czat, ale o nic nie zapytali.",
      detail: asked ? `Zadało pytanie: ${asked} z ${chats.length}.` : null,
    });
  }
  return causes;
}

function summarizeClicks(visits) {
  return countBy(visits.flatMap(({ pages }) => [...new Set(pages.flatMap(({ page, clicks: clicked = {} }) =>
    Object.keys(clicked).map((id) => `${pageLabel(page)} - ${CLICK_LABELS[id]}`)))]));
}

function describeStep({ page, seconds, sections: seen, clicks: clicked = {} }) {
  const [longest] = Object.entries(seen).sort((a, b) => b[1] - a[1]);
  return { label: placeLabel(page, longest?.[0]), seconds, clicks: Object.keys(clicked).map((id) => CLICK_LABELS[id]) };
}

function describeVisit(visit) {
  return {
    startedAt: visit.startedAt,
    device: visit.device,
    source: sourceLabel(visit),
    steps: visit.pages.slice(0, MAX_STEPS).map(describeStep),
    moreSteps: Math.max(0, visit.pages.length - MAX_STEPS),
    outcome: outcomeOf(visit),
  };
}

export function summarizeVisits(visits) {
  const lost = visits.filter((visit) => !outcomeOf(visit));
  const exits = summarizeExits(visits, lost);
  return {
    total: visits.length,
    phones: visits.filter(({ device }) => device === "phone").length,
    lost: lost.length,
    outcomes: countBy(visits.map(outcomeOf).filter(Boolean)),
    failedForms: visits.filter(({ form }) => form?.failed).length,
    sources: summarizeSources(visits),
    exits: exits.slice(0, TOP_EXITS),
    otherExits: exits.slice(TOP_EXITS).reduce((sum, { left }) => sum + left, 0),
    causes: [
      ...groupBy(lost.filter((visit) => !triedContact(visit)), exitPlace).slice(0, TOP_CAUSES).map(placeCause),
      ...contactCauses(lost),
    ],
    clicks: summarizeClicks(visits).slice(0, TOP_CLICKS),
    recent: visits.slice(0, RECENT_VISITS).map(describeVisit),
  };
}
