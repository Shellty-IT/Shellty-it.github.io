import clicks from './clicks.json';
import sections from './sections.json';

const API_URL = process.env.REACT_APP_LEAD_API_URL;
const IDLE_AFTER_MS = 60 * 1000;
const MAX_PAGES = 30;
const MIN_SCREEN_SHARE = 0.4;
const PAGE_PATTERN = /^\/[a-z0-9/-]{0,80}$/;
const HOST_PATTERN = /^[a-z0-9.-]{1,100}$/;
const SOURCE_PARAM = 'od';
const SOURCE_PATTERN = /^[a-z0-9-]{1,30}$/;
const BOT_PATTERN = /bot|crawl|spider|headless|lighthouse/i;
const ACTIVITY_EVENTS = ['pointermove', 'pointerdown', 'keydown', 'scroll'];
const OVERLAYS = ['qualifier', 'chat'];

const DEFAULTS = {
    form: { lastField: null, errors: [], failed: false, sent: false },
    qualifier: { lastStep: null, sent: false },
    chat: { asked: false, sent: false },
};

function externalReferrer() {
    if (!document.referrer) return null;
    const { hostname } = new URL(document.referrer);
    return hostname !== window.location.hostname && HOST_PATTERN.test(hostname) ? hostname : null;
}

function linkSource() {
    const source = new URLSearchParams(window.location.search).get(SOURCE_PARAM)?.toLowerCase();
    return SOURCE_PATTERN.test(source ?? '') ? source : null;
}

let visit = null;
let changed = false;

function currentVisit() {
    visit ??= {
        id: crypto.randomUUID(),
        referrer: externalReferrer(),
        source: linkSource(),
        device: window.matchMedia('(pointer: coarse)').matches ? 'phone' : 'desktop',
        pages: [],
        form: null,
        qualifier: null,
        chat: null,
    };
    return visit;
}

export const isVisitTracked = () =>
    Boolean(API_URL && window.crypto?.randomUUID) && !navigator.webdriver && !BOT_PATTERN.test(navigator.userAgent);

export function recordVisit(part, change = {}) {
    if (!isVisitTracked()) return;
    const current = currentVisit();
    current[part] = { ...DEFAULTS[part], ...current[part], ...change };
    changed = true;
}

export function recordPage(pathname) {
    const path = pathname.replace(/(.)\/+$/, '$1');
    const page = PAGE_PATTERN.test(path) ? path : '/404';
    const { pages } = currentVisit();
    if (pages.at(-1)?.page === page) return;
    pages.push({ page, seconds: 0, sections: {}, lastSection: null, clicks: {} });
    changed = true;
}

function visibleSections() {
    const found = sections.flatMap(({ id, selector }) =>
        [...document.querySelectorAll(selector)].map((element) => {
            const { top, bottom, width } = element.getBoundingClientRect();
            const visibleHeight = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
            return { id, element, visibleHeight, height: bottom - top, area: visibleHeight * width };
        }));
    const overlay = found.find(({ id }) => OVERLAYS.includes(id));
    if (overlay) return [overlay.id];

    const inView = found.filter(({ visibleHeight, height }) =>
        visibleHeight > 0 && visibleHeight >= Math.min(height / 2, window.innerHeight * MIN_SCREEN_SHARE));
    return inView
        .filter(({ element }) => !inView.some((other) => other.element !== element && element.contains(other.element)))
        .sort((a, b) => b.area - a.area)
        .map(({ id }) => id);
}

function countSecond() {
    const page = currentVisit().pages.at(-1);
    if (!page) return;
    const visible = [...new Set(visibleSections())];
    page.seconds += 1;
    for (const id of visible) page.sections[id] = (page.sections[id] ?? 0) + 1;
    if (visible.length) [page.lastSection] = visible;
    changed = true;
}

function countClick({ target }) {
    const page = currentVisit().pages.at(-1);
    const click = clicks.find(({ selector }) => target.closest(selector));
    if (!page || !click) return;
    page.clicks[click.id] = (page.clicks[click.id] ?? 0) + 1;
    changed = true;
}

function sendVisit() {
    if (!changed) return;
    const current = currentVisit();
    changed = !navigator.sendBeacon(`${API_URL}/visit`, JSON.stringify({ ...current, pages: current.pages.slice(-MAX_PAGES) }));
}

export function startVisitTracking() {
    let lastActivity = Date.now();
    const markActive = () => { lastActivity = Date.now(); };
    const sendWhenHidden = () => {
        if (document.visibilityState === 'hidden') sendVisit();
        else markActive();
    };
    const timer = setInterval(() => {
        if (document.visibilityState === 'visible' && Date.now() - lastActivity < IDLE_AFTER_MS) countSecond();
    }, 1000);

    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, markActive, { passive: true }));
    document.addEventListener('click', countClick, true);
    document.addEventListener('visibilitychange', sendWhenHidden);
    return () => {
        clearInterval(timer);
        ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, markActive));
        document.removeEventListener('click', countClick, true);
        document.removeEventListener('visibilitychange', sendWhenHidden);
    };
}
