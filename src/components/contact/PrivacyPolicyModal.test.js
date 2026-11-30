import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import pl from '../../locales/pl/translation.json';
import en from '../../locales/en/translation.json';
import PrivacyPolicyModal from './PrivacyPolicyModal';
import { BACKGROUND_PAUSE_EVENT, setBackgroundPaused, setPageFrozen } from '../../background/backgroundPause';

const LOCALES = { pl, en };

function renderPolicy(lang) {
    const i18n = i18next.createInstance();
    i18n.use(initReactI18next).init({
        lng: lang,
        resources: { [lang]: { translation: LOCALES[lang] } },
        interpolation: { escapeValue: false },
    });
    return render(
        <I18nextProvider i18n={i18n}>
            <PrivacyPolicyModal onClose={jest.fn()} />
        </I18nextProvider>
    );
}

describe('PrivacyPolicyModal', () => {
    it.each(Object.keys(LOCALES))('renders every section in %s', (lang) => {
        renderPolicy(lang);
        for (const { title } of LOCALES[lang].privacyPolicy.sections) {
            expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
        }
        expect(screen.getAllByRole('link', { name: 'kontakt@shellty.pl' })).toHaveLength(2);
        expect(screen.queryByText(/zohomail/)).not.toBeInTheDocument();
    });

    it.each(Object.keys(LOCALES))('describes the real data flow of the lead funnel in %s', (lang) => {
        const text = JSON.stringify(LOCALES[lang].privacyPolicy);
        for (const provider of ['Resend', 'Cloudflare', 'Turnstile', 'Groq', 'Gemini']) {
            expect(text).toContain(provider);
        }
        expect(text).toMatch(/12 (miesięcy|months)/);
        expect(text).not.toContain('Google Analytics');
        expect(text).not.toContain('—');
    });

    it('freezes the page behind the overlay only while it is open', () => {
        const states = [];
        const onPause = (event) => states.push(event.detail);
        window.addEventListener(BACKGROUND_PAUSE_EVENT, onPause);

        const { unmount } = renderPolicy('pl');
        expect(document.documentElement).toHaveClass('is-page-frozen');
        expect(states.at(-1)).toBe(true);

        unmount();
        expect(document.documentElement).not.toHaveClass('is-page-frozen');
        expect(states.at(-1)).toBe(false);
        window.removeEventListener(BACKGROUND_PAUSE_EVENT, onPause);
    });

    it.each([
        ['the chat window', setBackgroundPaused, false],
        ['the qualifier modal', setPageFrozen, true],
    ])('keeps the page paused when it closes on top of %s', (_, pauseBelow, frozenBelow) => {
        const states = [];
        const onPause = (event) => states.push(event.detail);
        window.addEventListener(BACKGROUND_PAUSE_EVENT, onPause);
        pauseBelow(true);

        const { unmount } = renderPolicy('pl');
        unmount();
        expect(states.at(-1)).toBe(true);
        expect(document.documentElement.classList.contains('is-page-frozen')).toBe(frozenBelow);

        pauseBelow(false);
        expect(states.at(-1)).toBe(false);
        expect(document.documentElement).not.toHaveClass('is-page-frozen');
        window.removeEventListener(BACKGROUND_PAUSE_EVENT, onPause);
    });
});
