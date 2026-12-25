const rect = (top, bottom, width = 500) => () => ({ top, bottom, width });

function addSection(className, box, parent = document.body) {
    const element = document.createElement('div');
    element.className = className;
    element.getBoundingClientRect = box;
    parent.append(element);
    return element;
}

function setVisibility(state) {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
    document.dispatchEvent(new Event('visibilitychange'));
}

const sent = () => navigator.sendBeacon.mock.calls.map(([, body]) => JSON.parse(body));

const API_URL = process.env.REACT_APP_LEAD_API_URL;
let stop;

function open(path, apiUrl = 'https://api.test') {
    process.env.REACT_APP_LEAD_API_URL = apiUrl;
    let visit;
    jest.isolateModules(() => { visit = require('./visit'); });
    visit.recordPage(path);
    stop = visit.startVisitTracking();
    return visit;
}

beforeEach(() => {
    jest.useFakeTimers();
    window.matchMedia = () => ({ matches: false });
    window.innerHeight = 800;
    Object.defineProperty(window, 'crypto', { configurable: true, value: { randomUUID: () => 'visit-id' } });
    navigator.sendBeacon = jest.fn(() => true);
    setVisibility('visible');
});

afterEach(() => {
    stop();
    jest.useRealTimers();
    document.body.innerHTML = '';
    if (API_URL === undefined) delete process.env.REACT_APP_LEAD_API_URL;
    else process.env.REACT_APP_LEAD_API_URL = API_URL;
});

it('records the path, the sections in view and the abandoned form when the visitor leaves', () => {
    const { recordPage, recordVisit } = open('/services/');
    const cards = addSection('svc-grid', rect(100, 700));
    jest.advanceTimersByTime(3000);
    cards.remove();
    recordPage('/contact/');
    addSection('contact-side', rect(100, 700, 300));
    addSection('contact-card', rect(100, 700, 600));
    recordVisit('form', { lastField: 'email' });
    jest.advanceTimersByTime(2000);
    setVisibility('hidden');

    expect(sent()).toEqual([{
        id: 'visit-id', referrer: null, source: null, device: 'desktop',
        pages: [
            { page: '/services', seconds: 3, sections: { 'services-cards': 3 }, lastSection: 'services-cards', clicks: {} },
            { page: '/contact', seconds: 2, sections: { 'contact-form': 2, 'contact-channels': 2 }, lastSection: 'contact-form', clicks: {} },
        ],
        form: { lastField: 'email', errors: [], failed: false, sent: false },
        qualifier: null, chat: null,
    }]);
});

it('counts the inner block only and gives an open request window priority', () => {
    open('/about');
    const card = addSection('about__card', rect(0, 800));
    addSection('about__certs-block', rect(300, 600), card);
    jest.advanceTimersByTime(1000);
    addSection('lq-dialog', rect(700, 750));
    jest.advanceTimersByTime(1000);
    setVisibility('hidden');
    expect(sent()[0].pages[0].sections).toEqual({ 'about-certs': 1, qualifier: 1 });
});

it('counts sections that fill enough of the screen or are mostly visible', () => {
    open('/services');
    addSection('svc-grid', rect(-900, 300));
    addSection('svc-reviews', rect(450, 1500));
    addSection('svc-cta', rect(700, 850));
    addSection('svc-steps', rect(900, 1200));
    jest.advanceTimersByTime(1000);
    setVisibility('hidden');
    expect(sent()[0].pages[0]).toEqual({
        page: '/services', seconds: 1, sections: { 'services-reviews': 1, 'services-cta': 1 }, lastSection: 'services-reviews', clicks: {},
    });
});

it('stops counting when the visitor is idle or the tab is hidden, and sends only new data', () => {
    open('/');
    jest.advanceTimersByTime(300000);
    setVisibility('hidden');
    jest.advanceTimersByTime(5000);
    setVisibility('hidden');
    expect(sent()).toHaveLength(1);
    expect(sent()[0].pages[0].seconds).toBe(59);
});

it('hides unusual addresses', () => {
    open('/Jan.Kowalski@example.test');
    setVisibility('hidden');
    expect(sent()[0].pages[0].page).toBe('/404');
});

it('counts clicks on the page where they happened, even when the page stops the event', () => {
    const { recordPage } = open('/services');
    document.body.innerHTML = `
        <div class="svc-grid">
            <article class="svc-card"><button class="svc-card__ask"></button></article>
            <article class="svc-card"><button class="svc-card__ask"><b></b></button></article>
        </div>
        <a href="mailto:kontakt@shellty.pl"><i></i></a>
        <p></p>`;
    const click = (selector) => document.querySelector(selector).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document.querySelector('b').addEventListener('click', (event) => event.stopPropagation());
    click('b');
    click('b');
    click('p');
    recordPage('/contact');
    click('i');
    setVisibility('hidden');
    expect(sent()[0].pages.map(({ clicks }) => clicks)).toEqual([{ 'ask-apps': 2 }, { email: 1 }]);
});

it('remembers the source from a tagged link and ignores anything else', () => {
    const sourceOf = (search) => {
        window.history.replaceState(null, '', `/${search}`);
        open('/');
        setVisibility('hidden');
        stop();
        return sent().at(-1).source;
    };
    expect(sourceOf('?od=Oferteo')).toBe('oferteo');
    expect(sourceOf('?od=kup%20teraz')).toBeNull();
    expect(sourceOf('')).toBeNull();
});

it('is off when the server is not configured', () => {
    expect(open('/', '').isVisitTracked()).toBe(false);
});
