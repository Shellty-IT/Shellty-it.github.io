import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react/pure';
import '@testing-library/jest-dom';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import pl from '../../locales/pl/translation.json';
import en from '../../locales/en/translation.json';
import Contact from './Contact';
import { LeadApiError, submitLead } from '../../leads/leadApi';

jest.mock('../../leads/leadApi', () => ({
    ...jest.requireActual('../../leads/leadApi'),
    submitLead: jest.fn(),
}));

const i18n = i18next.createInstance();
i18n.use(initReactI18next).init({
    lng: 'pl',
    resources: { pl: { translation: pl }, en: { translation: en } },
    interpolation: { escapeValue: false },
});

const { contact } = pl;
const sendErrors = pl.qualifier.contact.errors;
const originalObserver = global.IntersectionObserver;
const originalMatchMedia = window.matchMedia;

const field = (key) => screen.getByRole('textbox', { name: new RegExp(`^${contact.fields[key]}`) });
const fill = (key, value) => fireEvent.change(field(key), { target: { value } });
const renderContact = (options) => render(<I18nextProvider i18n={i18n}><Contact {...options} /></I18nextProvider>);
const submit = () => fireEvent.click(screen.getByRole('button', { name: contact.buttons.send }));

beforeEach(() => {
    global.IntersectionObserver = jest.fn(function () {
        this.observe = jest.fn();
        this.disconnect = jest.fn();
    });
    window.matchMedia = jest.fn(() => ({ matches: true }));
    submitLead.mockReset().mockResolvedValue({ ok: true });
});

afterEach(() => {
    for (const control of screen.queryAllByRole('textbox')) fireEvent.change(control, { target: { value: '' } });
    cleanup();
});

afterEach(() => {
    global.IntersectionObserver = originalObserver;
    window.matchMedia = originalMatchMedia;
});

describe('Contact', () => {
    it('links every social profile directly', () => {
        renderContact();
        const links = {
            LinkedIn: 'https://www.linkedin.com/in/tomasz-skorupski-shellty/',
            GitHub: 'https://github.com/Shellty-IT',
            Instagram: 'https://www.instagram.com/skorupski.tomek/',
            Facebook: 'https://www.facebook.com/profile.php?id=61591840655522',
        };
        for (const [name, href] of Object.entries(links)) {
            const link = screen.getByRole('link', { name: new RegExp(name) });
            expect(link).toHaveAttribute('href', href);
            expect(link).toHaveAttribute('target', '_blank');
            expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        }
    });

    it('describes missing and invalid fields only once they have an error', () => {
        renderContact();
        expect(field('name')).not.toHaveAttribute('aria-describedby');
        fill('email', 'zle');
        submit();

        expect(field('name')).toBeInvalid();
        expect(field('name')).toHaveAccessibleDescription(contact.errors.name);
        expect(field('email')).toHaveAccessibleDescription(contact.errors.emailInvalid);
        expect(field('message')).toHaveAccessibleDescription(contact.errors.message);
        expect(screen.getByText(contact.errors.fillAll)).toBeInTheDocument();
        expect(submitLead).not.toHaveBeenCalled();
    });

    it('translates validation after changing the language and clears it after correction', async () => {
        renderContact();
        submit();
        expect(field('name')).toHaveAccessibleName(contact.fields.name);
        expect(field('name')).toHaveAccessibleDescription(contact.errors.name);

        await act(() => i18n.changeLanguage('en'));
        try {
            expect(screen.getByRole('status')).toHaveTextContent(en.contact.errors.fillAll);
            for (const [key, value] of Object.entries({ name: 'Jan', email: 'jan@example.org', message: 'Test' })) {
                fireEvent.change(screen.getByRole('textbox', { name: en.contact.fields[key] }), { target: { value } });
            }
            expect(screen.getByRole('status')).toBeEmptyDOMElement();
        } finally {
            await act(() => i18n.changeLanguage('pl'));
        }
    });

    it('offers email and a draft instead of submitting when the form API is unavailable', async () => {
        const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
        const writeText = jest.fn().mockResolvedValue();
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
        try {
            renderContact({ formEnabled: false });
            expect(screen.getByRole('link', { name: /kontakt@shellty.pl/ })).toHaveAttribute('href', 'mailto:kontakt@shellty.pl');
            expect(screen.queryByRole('button', { name: contact.buttons.send })).not.toBeInTheDocument();
            fill('message', 'Wiadomość do poczty');
            fireEvent.click(screen.getByRole('button', { name: contact.buttons.copy }));
            expect(await screen.findByText(contact.status.copied)).toBeInTheDocument();
            expect(writeText).toHaveBeenCalledWith('Wiadomość do poczty');
            expect(submitLead).not.toHaveBeenCalled();
        } finally {
            if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
            else delete navigator.clipboard;
        }
    });

    it('keeps the typed text after leaving the page until the message is sent', async () => {
        const { unmount } = renderContact();
        fill('name', 'Jan');
        fill('email', 'jan@example.org');
        fill('message', 'Szkic wiadomości');
        unmount();

        const { unmount: leaveAgain } = renderContact();
        expect(field('message')).toHaveValue('Szkic wiadomości');
        submit();
        expect(await screen.findByText(contact.status.ok)).toBeInTheDocument();
        leaveAgain();

        renderContact();
        expect(field('message')).toHaveValue('');
    });

    it('sends trimmed values and clears the form', async () => {
        renderContact();
        fill('name', ' Jan ');
        fill('email', 'jan@example.org');
        fill('message', 'Treść wiadomości ');
        submit();

        expect(await screen.findByText(contact.status.ok)).toBeInTheDocument();
        expect(submitLead).toHaveBeenCalledWith({
            name: 'Jan',
            email: 'jan@example.org',
            message: 'Treść wiadomości',
            source: 'contact',
            page: '/',
            lang: 'pl',
        });
        for (const key of ['name', 'email', 'message']) {
            expect(field(key)).toHaveValue('');
            expect(field(key)).toBeValid();
        }
    });

    it('locks the submitted fields and starters until a failed send can be retried', async () => {
        let rejectSend;
        submitLead.mockImplementationOnce(() => new Promise((resolve, reject) => { rejectSend = reject; }));
        renderContact();
        fill('name', 'Jan');
        fill('email', 'jan@example.org');
        fill('message', 'Wiadomość do wysłania');
        submit();

        const form = field('message').form;
        const starter = screen.getByRole('button', { name: contact.starters.items[0].label });
        expect(form).toHaveAttribute('aria-busy', 'true');
        for (const key of ['name', 'email', 'message']) expect(field(key)).toHaveAttribute('readonly');
        expect(starter).toBeDisabled();
        fireEvent.submit(form);
        expect(submitLead).toHaveBeenCalledTimes(1);

        rejectSend(new Error('offline'));
        expect(await screen.findByText(sendErrors.network)).toBeInTheDocument();
        expect(form).toHaveAttribute('aria-busy', 'false');
        expect(field('message')).not.toHaveAttribute('readonly');
        expect(field('message')).toHaveValue('Wiadomość do wysłania');
        expect(starter).toBeEnabled();
        submit();
        expect(await screen.findByText(contact.status.ok)).toBeInTheDocument();
    });

    it('focuses the first invalid field after a failed submit', () => {
        renderContact();
        fill('name', 'Jan');
        submit();
        expect(field('email')).toHaveFocus();
    });

    it.each([
        [new Error('offline'), sendErrors.network],
        [new LeadApiError(429, 'rate_limited'), sendErrors.rateLimited],
    ])('keeps the typed message and explains the failure (%s)', async (error, text) => {
        submitLead.mockRejectedValue(error);
        renderContact();
        fill('name', 'Jan');
        fill('email', 'jan@example.org');
        fill('message', 'Treść');
        submit();

        expect(await screen.findByText(text)).toBeInTheDocument();
        expect(field('message')).toHaveValue('Treść');
    });

    it('puts a starter in the message field and focuses it', async () => {
        renderContact();
        const [starter] = contact.starters.items;
        fireEvent.click(screen.getByRole('button', { name: starter.label }));
        expect(field('message')).toHaveValue(starter.template);
        await waitFor(() => expect(field('message')).toHaveFocus());
    });

    it('swaps an untouched starter but never drops typed text', () => {
        renderContact();
        const [first, second] = contact.starters.items;
        const choose = ({ label }) => fireEvent.click(screen.getByRole('button', { name: label }));

        choose(first);
        choose(second);
        expect(field('message')).toHaveValue(second.template);

        fill('message', 'Moja treść');
        choose(first);
        choose(first);
        expect(field('message')).toHaveValue(`Moja treść\n\n${first.template}`);
    });
});
