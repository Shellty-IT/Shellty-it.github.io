import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import pl from '../../locales/pl/translation.json';
import VideoModal from './VideoModal';

const i18n = i18next.createInstance();
i18n.use(initReactI18next).init({
    lng: 'pl',
    resources: { pl: { translation: pl } },
    interpolation: { escapeValue: false },
});

const { videoModal } = pl.portfolio;

function Gallery({ onClose }) {
    const [open, setOpen] = React.useState(false);
    const close = () => {
        setOpen(false);
        onClose();
    };
    return (
        <I18nextProvider i18n={i18n}>
            <button type="button" onClick={() => setOpen(true)}>Odtwórz</button>
            {open && <VideoModal onClose={close} videoUrl="https://vimeo.com/123" title="Prezentacja" />}
        </I18nextProvider>
    );
}

function openVideo() {
    const onClose = jest.fn();
    render(<Gallery onClose={onClose} />);
    const opener = screen.getByRole('button', { name: 'Odtwórz' });
    opener.focus();
    fireEvent.click(opener);
    return { onClose, opener };
}

describe('VideoModal', () => {
    it('plays the embedded video and moves focus to the close button', () => {
        openVideo();
        expect(screen.getByRole('dialog', { name: 'Prezentacja' })).toBeInTheDocument();
        expect(screen.getByTitle('Prezentacja')).toHaveAttribute(
            'src',
            'https://player.vimeo.com/video/123?autoplay=1&title=0&byline=0&portrait=0'
        );
        expect(screen.getByRole('button', { name: videoModal.closeAria })).toHaveFocus();
        expect(document.documentElement).toHaveClass('is-page-frozen');
    });

    it('shows the loading state until the player is ready', () => {
        openVideo();
        expect(screen.getByText(videoModal.loading)).toBeInTheDocument();
        fireEvent.load(screen.getByTitle('Prezentacja'));
        expect(screen.queryByText(videoModal.loading)).not.toBeInTheDocument();
    });

    it('keeps Tab between the close button and the player', () => {
        openVideo();
        const close = screen.getByRole('button', { name: videoModal.closeAria });
        fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
        expect(screen.getByTitle('Prezentacja')).toHaveFocus();
        fireEvent.keyDown(document.body, { key: 'Tab' });
        expect(close).toHaveFocus();
    });

    it('closes once with Escape, unfreezes the page and returns focus', () => {
        const { onClose, opener } = openVideo();
        fireEvent.keyDown(document.body, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(document.documentElement).not.toHaveClass('is-page-frozen');
        expect(opener).toHaveFocus();
    });
});
