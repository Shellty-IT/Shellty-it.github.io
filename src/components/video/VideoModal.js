import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { FaTimes } from 'react-icons/fa';
import { useDialog } from '../../hooks/useDialog';
import './VideoModal.css';

/**
 * Wspólny modal wideo (pionowy 9:16, wyśrodkowany na ciemnej nakładce).
 * Używany w Portfolio i w sekcji Usługi.
 */
const VideoModal = ({ onClose, videoUrl, title }) => {
    const { t } = useTranslation();
    const overlayRef = useRef(null);
    const closeBtnRef = useRef(null);
    const [frameLoaded, setFrameLoaded] = useState(false);

    useDialog(overlayRef, onClose, { initialFocusRef: closeBtnRef });

    const embedUrl = videoUrl.replace('vimeo.com/', 'player.vimeo.com/video/') + '?autoplay=1&title=0&byline=0&portrait=0';

    return createPortal(
        <div
            ref={overlayRef}
            className="video-modal-overlay"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label={title}
        >
            <button
                ref={closeBtnRef}
                className="video-modal-close"
                onClick={(e) => { e.stopPropagation(); onClose(); }}
                aria-label={t('portfolio.videoModal.closeAria')}
                type="button"
            >
                <FaTimes />
            </button>
            <div className="video-modal-content" onClick={(e) => e.stopPropagation()}>
                {!frameLoaded && (
                    <div className="video-modal-loading" aria-hidden="true">
                        <div className="video-modal-loading__grid" />
                        <div className="video-modal-loading__scanline" />
                        <span className="video-modal-loading__label">
                            {t('portfolio.videoModal.loading')}
                        </span>
                    </div>
                )}
                <iframe
                    src={embedUrl}
                    title={title}
                    frameBorder="0"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                    onLoad={() => setFrameLoaded(true)}
                />
            </div>
        </div>,
        document.body
    );
};

export default VideoModal;
