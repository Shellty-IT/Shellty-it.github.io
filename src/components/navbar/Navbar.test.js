import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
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
    return render(
        <I18nextProvider i18n={i18n}>
            <MemoryRouter><Navbar /></MemoryRouter>
        </I18nextProvider>
    );
}

it.each(Object.keys(LOCALES))('names the menu controls in %s', (lang) => {
    const { nav } = LOCALES[lang];
    renderNavbar(lang);
    expect(screen.getByRole('navigation', { name: nav.mainAria })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: nav.languageAria })).toBeVisible();

    const burger = screen.getByRole('button', { name: nav.openMenu });
    fireEvent.click(burger);
    const menu = within(screen.getByRole('dialog', { name: nav.mainAria }));
    expect(burger).toHaveAttribute('aria-expanded', 'true');
    expect(document.documentElement).toHaveClass('is-page-frozen');
    expect(menu.getByRole('group', { name: nav.languageAria })).toBeVisible();

    fireEvent.click(menu.getByRole('link', { name: nav.services }));
    expect(burger).toHaveAttribute('aria-expanded', 'false');
    expect(document.documentElement).not.toHaveClass('is-page-frozen');
});

it('keeps keyboard focus in the open menu and closes it with Escape', () => {
    const { nav } = LOCALES.pl;
    const { container } = renderNavbar('pl');
    const burger = screen.getByRole('button', { name: nav.openMenu });
    fireEvent.click(burger);

    const menu = within(screen.getByRole('dialog'));
    const close = menu.getByRole('button', { name: nav.closeMenu });
    const last = menu.getByRole('button', { name: 'EN' });
    expect(menu.getByRole('link', { name: nav.home })).toHaveFocus();
    expect(container).toHaveAttribute('inert');
    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(close).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(burger).toHaveAttribute('aria-expanded', 'false');
    expect(burger).toHaveFocus();
    expect(container).not.toHaveAttribute('inert');
});
