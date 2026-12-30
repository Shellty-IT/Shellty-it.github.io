import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import avatarSmall from '../../assets/avatar/tomek_small.webp';
import { pageKey } from '../../leads/chatScenario';
import { trackEvent } from '../../leads/funnelEvents';
import { loadLeadSession, updateLeadSession } from '../../leads/leadSession';
import { normalizePath } from '../../utils/normalizePath';
import './LeadChat.css';

const ChatWindow = lazy(() => import('./ChatWindow'));

export const TEASER_DELAY_MS = 15000;
const TEASER_MIN_DELAY_MS = 5000;
const TEASER_DURATION_MS = 12000;
const CHAT_SEEN_KEY = 'shellty.chatSeen';
const NO_TEASER_PAGES = ['/contact/'];

const TimesIcon = (props) => (
    <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 352 512" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg" {...props}>
        <path d="M242.72 256l100.07-100.07c12.28-12.28 12.28-32.19 0-44.48l-22.24-22.24c-12.28-12.28-32.19-12.28-44.48 0L176 189.28 75.93 89.21c-12.28-12.28-32.19-12.28-44.48 0L9.21 111.45c-12.28 12.28-12.28 32.19 0 44.48L109.28 256 9.21 356.07c-12.28 12.28-12.28 32.19 0 44.48l22.24 22.24c12.28 12.28 32.2 12.28 44.48 0L176 322.72l100.07 100.07c12.28 12.28 32.2 12.28 44.48 0l22.24-22.24c12.28-12.28 12.28-32.19 0-44.48L242.72 256z" />
    </svg>
);

const CommentDotsIcon = (props) => (
    <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 512 512" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg" {...props}>
        <path d="M256 32C114.6 32 0 125.1 0 240c0 49.6 21.4 95 57 130.7C44.5 421.1 2.7 466 2.2 466.5c-2.2 2.3-2.8 5.7-1.5 8.7S4.8 480 8 480c66.3 0 116-31.8 140.6-51.4 32.7 12.3 69 19.4 107.4 19.4 141.4 0 256-93.1 256-208S397.4 32 256 32zM128 272c-17.7 0-32-14.3-32-32s14.3-32 32-32 32 14.3 32 32-14.3 32-32 32zm128 0c-17.7 0-32-14.3-32-32s14.3-32 32-32 32 14.3 32 32-14.3 32-32 32zm128 0c-17.7 0-32-14.3-32-32s14.3-32 32-32 32 14.3 32 32-14.3 32-32 32z" />
    </svg>
);

function chatSeenBefore() {
    try {
        return Boolean(localStorage.getItem(CHAT_SEEN_KEY));
    } catch {
        return true;
    }
}

function markChatSeen() {
    try {
        localStorage.setItem(CHAT_SEEN_KEY, '1');
    } catch {}
}

function isTeaserPage(pathname) {
    return !NO_TEASER_PAGES.includes(normalizePath(pathname));
}

function teaserAllowed(pathname) {
    const session = loadLeadSession();
    return isTeaserPage(pathname) && !session.engaged && !session.chatTeaserShown;
}

export default function LeadChat({ open, tucked, onOpen, onClose }) {
    const { t } = useTranslation();
    const { pathname } = useLocation();
    const [teaser, setTeaser] = useState(false);
    const [pulse, setPulse] = useState(() => !chatSeenBefore());
    const [hasOpened, setHasOpened] = useState(open);
    const launcherRef = useRef(null);

    useEffect(() => {
        if (open) setHasOpened(true);
    }, [open]);

    useEffect(() => {
        if (open || !teaserAllowed(pathname)) return undefined;
        const startedAt = Date.now();
        let timer;
        const stop = () => {
            clearTimeout(timer);
            window.removeEventListener('scroll', onScroll);
        };
        const show = () => {
            stop();
            if (!teaserAllowed(pathname)) return;
            updateLeadSession({ chatTeaserShown: true });
            setTeaser(true);
            trackEvent('chat_teaser_shown');
        };
        function onScroll() {
            const halfPage = document.documentElement.scrollHeight / 2;
            const reachedHalf = window.scrollY + window.innerHeight >= halfPage;
            if (reachedHalf && Date.now() - startedAt >= TEASER_MIN_DELAY_MS) show();
        }
        timer = setTimeout(show, TEASER_DELAY_MS);
        window.addEventListener('scroll', onScroll, { passive: true });
        return stop;
    }, [open, pathname]);

    useEffect(() => {
        if (!teaser) return undefined;
        if (open || !isTeaserPage(pathname)) {
            setTeaser(false);
            return undefined;
        }
        const timer = setTimeout(() => setTeaser(false), TEASER_DURATION_MS);
        return () => clearTimeout(timer);
    }, [teaser, open, pathname]);

    const openChat = () => {
        setTeaser(false);
        setPulse(false);
        markChatSeen();
        onOpen();
    };

    const closeChat = useCallback(() => {
        onClose();
        launcherRef.current?.focus();
    }, [onClose]);

    return (
        <>
            <div className={`lc-launcher-wrap lead-launcher${tucked && !open && !teaser ? ' is-tucked' : ''}`}>
                {teaser && (
                    <div className="lc-teaser" role="status">
                        <button type="button" className="lc-teaser__text" onClick={openChat}>
                            {t(`chat.teasers.${pageKey(pathname)}`)}
                        </button>
                        <button
                            type="button"
                            className="lc-teaser__close"
                            onClick={() => setTeaser(false)}
                            aria-label={t('chat.closeTeaser')}
                        >
                            <TimesIcon aria-hidden="true" />
                        </button>
                    </div>
                )}
                <button
                    ref={launcherRef}
                    type="button"
                    className={`lc-launcher${pulse ? ' is-pulse' : ''}`}
                    onClick={open ? closeChat : openChat}
                    aria-label={open ? t('chat.closeAria') : t('chat.launcherAria')}
                    title={open ? t('chat.closeAria') : t('chat.launcherAria')}
                    aria-expanded={open}
                >
                    {open ? (
                        <TimesIcon aria-hidden="true" />
                    ) : (
                        <>
                            <span className="lc-launcher__portrait" aria-hidden="true">
                                <img className="lc-launcher__avatar" src={avatarSmall} alt="" />
                                <CommentDotsIcon className="lc-launcher__badge" />
                            </span>
                            <span className="lc-launcher__label" aria-hidden="true">{t('chat.launcherLabel')}</span>
                        </>
                    )}
                </button>
            </div>
            {(open || hasOpened) && (
                <Suspense fallback={null}>
                    <ChatWindow open={open} onClose={closeChat} openerRef={launcherRef} />
                </Suspense>
            )}
        </>
    );
}
