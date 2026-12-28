import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react/pure';
import '@testing-library/jest-dom';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import pl from '../../locales/pl/translation.json';
import Contact from './Contact';
import { LeadApiError, submitLead } from '../../leads/leadApi';

jest.mock('../../leads/leadApi', () => ({
    ...jest.requireActual('../../leads/leadApi'),
    submitLead: jest.fn(),
}));

const i18n = i18next.createInstance();
i18n.use(initReactI18next).init({
    lng: 'pl',
    resources: { pl: { translation: pl } },
    interpolation: { escapeValue: false },
});

const { contact } = pl;
const sendErrors = pl.qualifier.contact.errors;
const originalObserver = global.IntersectionObserver;

const field = (key) => screen.getByRole('textbox', { name: new RegExp(`^${contact.fields[key]}`) });
const fill = (key, value) => fireEvent.change(field(key), { target: { value } });
const renderContact = () => render(<I18nextProvider i18n={i18n}><Contact /></I18nextProvider>);
const submit = () => fireEvent.click(screen.getByRole('button', { name: contact.buttons.send }));

beforeEach(() => {
    global.IntersectionObserver = jest.fn(function () {
        this.observe = jest.fn();
        this.disconnect = jest.fn();
    });
    submitLead.mockReset().mockResolvedValue({ ok: true });
});

afterEach(() => {
    for (const key of ['name', 'email', 'message']) fill(key, '');
    cleanup();
});

afterEach(() => {
    global.IntersectionObserver = originalObserver;
});

describe('Contact', () => {
    it('cycles the large icon and keeps the selected link in sync', () => {
        renderContact();
        const stage = screen.getByRole('button', { name: /Następny profil/ });
        for (const name of ['GitHub', 'Instagram', 'Facebook', 'LinkedIn']) {
            fireEvent.click(stage);
            expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
            expect(screen.getByRole('link', { name: new RegExp(name) })).toBeInTheDocument();
        }
        expect(submitLead).not.toHaveBeenCalled();
    });

    it('keeps the selected social link when tabbing past other choices', () => {
        renderContact();
        const choose = name => screen.getByRole('button', { name });
        const profile = name => screen.getByRole('link', { name: new RegExp(name) });
        expect(choose('LinkedIn')).toHaveAttribute('aria-pressed', 'true');
        expect(profile('LinkedIn')).toHaveAttribute('href', 'https://www.linkedin.com/in/tomasz-skorupski-shellty/');
        fireEvent.click(choose('GitHub'));
        fireEvent.focus(choose('Instagram'));
        expect(choose('LinkedIn')).toHaveAttribute('aria-pressed', 'false');
        expect(choose('GitHub')).toHaveAttribute('aria-pressed', 'true');
        expect(profile('GitHub')).toHaveAttribute('href', 'https://github.com/Shellty-IT');
        fireEvent.click(choose('Instagram'));
        expect(profile('Instagram')).toHaveAttribute('href', 'https://www.instagram.com/skorupski.tomek/');
        fireEvent.click(choose('Facebook'));
        expect(profile('Facebook')).toHaveAttribute('href', 'https://www.facebook.com/profile.php?id=61591840655522');
        expect(profile('Facebook')).toHaveAttribute('rel', 'noopener noreferrer');
        fireEvent.keyDown(choose('Facebook'), { key: 'ArrowRight' });
        expect(choose('LinkedIn')).toHaveFocus();
        expect(screen.getByText('Tomasz Skorupski')).toBeInTheDocument();
        fireEvent.keyDown(choose('LinkedIn'), { key: 'ArrowLeft' });
        expect(choose('Facebook')).toHaveFocus();
        expect(screen.getByText('Shellty')).toBeInTheDocument();
        expect(submitLead).not.toHaveBeenCalled();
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
