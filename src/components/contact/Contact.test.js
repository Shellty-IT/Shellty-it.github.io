import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import pl from '../../locales/pl/translation.json';
import Contact from './Contact';
import { submitLead } from '../../leads/leadApi';

jest.mock('../../leads/leadApi', () => ({ submitLead: jest.fn() }));

const i18n = i18next.createInstance();
i18n.use(initReactI18next).init({
    lng: 'pl',
    resources: { pl: { translation: pl } },
    interpolation: { escapeValue: false },
});

const { contact } = pl;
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
    global.IntersectionObserver = originalObserver;
});

describe('Contact', () => {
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

    it('keeps the typed message when sending fails', async () => {
        submitLead.mockRejectedValue(new Error('offline'));
        renderContact();
        fill('name', 'Jan');
        fill('email', 'jan@example.org');
        fill('message', 'Treść');
        submit();

        expect(await screen.findByText(contact.status.network)).toBeInTheDocument();
        expect(field('message')).toHaveValue('Treść');
    });

    it('puts a starter in the message field and focuses it', async () => {
        renderContact();
        const [starter] = contact.starters.items;
        fireEvent.click(screen.getByRole('button', { name: starter.label }));
        expect(field('message')).toHaveValue(starter.template);
        await waitFor(() => expect(field('message')).toHaveFocus());
    });
});
