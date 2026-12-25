import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import pl from '../../locales/pl/translation.json';
import en from '../../locales/en/translation.json';
import Navbar from './Navbar';

jest.mock('react-router-dom', () => {
    const { TextDecoder, TextEncoder } = require('util');
    Object.assign(global, { TextDecoder, TextEncoder });
    return jest.requireActual('react-router');
}, { virtual: true });

jest.mock('../glowIcon/GlowIcon', () => () => null);

const LOCALES = { pl, en };

function renderNavbar(lang) {
    const i18n = i18next.createInstance();
    i18n.use(initReactI18next).init({
        lng: lang,
        resources: { [lang]: { translation: LOCALES[lang] } },
        interpolation: { escapeValue: false },
    });
    render(
        <I18nextProvider i18n={i18n}>
            <MemoryRouter><Navbar /></MemoryRouter>
        </I18nextProvider>
    );
}

it.each(Object.keys(LOCALES))('names the menu controls in %s', (lang) => {
    const { nav } = LOCALES[lang];
    renderNavbar(lang);
    expect(screen.getByRole('navigation', { name: nav.mainAria })).toBeInTheDocument();
    expect(screen.getAllByRole('group', { name: nav.languageAria })).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: nav.openMenu }));
    expect(screen.getByRole('button', { name: nav.closeMenu })).toHaveAttribute('aria-expanded', 'true');
    expect(document.body).toHaveStyle({ overflow: 'hidden' });

    fireEvent.click(screen.getByRole('link', { name: new RegExp(nav.services) }));
    expect(screen.getByRole('button', { name: nav.openMenu })).toHaveAttribute('aria-expanded', 'false');
    expect(document.body).not.toHaveStyle({ overflow: 'hidden' });
});

it('keeps keyboard focus in the open menu and closes it with Escape', () => {
    const { nav, logo } = LOCALES.pl;
    renderNavbar('pl');
    const burger = screen.getByRole('button', { name: nav.openMenu });
    fireEvent.click(burger);

    burger.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(screen.getByRole('link', { name: logo.ariaLabel })).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(burger).toHaveAttribute('aria-expanded', 'false');
    expect(burger).toHaveFocus();
});
