import React, { forwardRef } from 'react';
import { useTranslation } from 'react-i18next';

const TYPING_DELAY_MS = 600;
const REDUCED_TYPING_DELAY_MS = 150;

function prefersReducedMotion() {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export function typingDelay() {
    return prefersReducedMotion() ? REDUCED_TYPING_DELAY_MS : TYPING_DELAY_MS;
}

function scrollChat(container, top) {
    container?.scrollTo?.({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

export function scrollToTurn(container, turn, offset) {
    if (turn) scrollChat(container, Math.max(0, turn.offsetTop - offset));
}

export function scrollToEnd(container) {
    scrollChat(container, container?.scrollHeight);
}

export const BotTurn = forwardRef(function BotTurn({ messages, focusable, ask, children }, ref) {
    const visible = messages.filter(Boolean);
    const lastIndex = visible.length - 1;
    return (
        <div className="lq-bot">
            <div className="lq-bot__content">
                {visible.map((message, index) => {
                    const isFocusTarget = focusable && index === lastIndex;
                    return (
                        <p
                            key={message}
                            ref={isFocusTarget ? ref : undefined}
                            tabIndex={isFocusTarget ? -1 : undefined}
                            className={`lq-bubble${ask && index === lastIndex ? ' lq-bubble--ask' : ''}`}
                        >
                            {message}
                        </p>
                    );
                })}
                {children}
            </div>
        </div>
    );
});

export function UserMessage({ children }) {
    const { t } = useTranslation();
    return (
        <div className="lq-user">
            <p className="lq-bubble lq-bubble--user">
                <span className="lq-visually-hidden">{t('qualifier.chat.you')}: </span>
                {children}
            </p>
        </div>
    );
}

export function TypingIndicator() {
    const { t } = useTranslation();
    return (
        <div className="lq-bot">
            <div className="lq-bot__content">
                <p className="lq-bubble lq-typing" role="status">
                    <span className="lq-visually-hidden">{t('qualifier.chat.typing')}</span>
                    <span className="lq-typing__dot" aria-hidden="true" />
                    <span className="lq-typing__dot" aria-hidden="true" />
                    <span className="lq-typing__dot" aria-hidden="true" />
                </p>
            </div>
        </div>
    );
}
