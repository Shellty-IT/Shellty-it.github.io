import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import pl from '../../locales/pl/translation.json';
import SocialProfiles from './SocialProfiles';

const i18n = i18next.createInstance();
i18n.use(initReactI18next).init({
    lng: 'pl',
    resources: { pl: { translation: pl } },
    interpolation: { escapeValue: false },
});

const renderProfiles = () => render(<I18nextProvider i18n={i18n}><SocialProfiles /></I18nextProvider>);

describe('SocialProfiles', () => {
    it('cycles the large icon and keeps the selected link in sync', () => {
        renderProfiles();
        const stage = screen.getByRole('button', { name: /Następny profil/ });
        for (const name of ['GitHub', 'Instagram', 'Facebook', 'LinkedIn']) {
            fireEvent.click(stage);
            expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
            expect(screen.getByRole('link', { name: new RegExp(name) })).toBeInTheDocument();
        }
    });

    it('keeps the selected social link when tabbing past other choices', () => {
        renderProfiles();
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
    });
});
