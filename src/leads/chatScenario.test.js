import pl from '../locales/pl/translation.json';
import en from '../locales/en/translation.json';
import { pageKey } from './chatScenario';

const LOCALES = { pl, en };
const CHAT_NODES = ['start', 'contact', 'contactEmergency', 'fallback', 'thanks', 'sent', 'noted', 'noteFailed'];

describe('chat scenario', () => {
    it.each([
        ['/', 'home'],
        ['/services', 'services'],
        ['/services/', 'services'],
        ['/portfolio', 'portfolio'],
        ['/portfolio/', 'portfolio'],
        ['/about/', 'default'],
        ['/portfolio/shellty-pulse/', 'default'],
    ])('matches the teaser on %s', (pathname, key) => {
        expect(pageKey(pathname)).toBe(key);
    });
});

describe('chat translations', () => {
    it.each(Object.keys(LOCALES))('has every message and teaser in %s', (lang) => {
        const { chat } = LOCALES[lang];
        for (const node of CHAT_NODES) expect(chat.nodes[node]).toBeTruthy();
        for (const key of ['home', 'services', 'portfolio', 'default']) expect(chat.teasers[key]).toBeTruthy();
    });

    it.each(Object.keys(LOCALES))('never mentions a price or uses an em dash in %s', (lang) => {
        const text = JSON.stringify(LOCALES[lang].chat);
        expect(text).not.toMatch(/\d\s*(zł|pln|eur|usd)|[€$£]/i);
        expect(text).not.toContain('—');
    });
});
