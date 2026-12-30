import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { FaArrowLeft, FaPaperPlane, FaTimes } from 'react-icons/fa';
import { CONTACT_STEP, QUESTION_STEPS } from '../../leads/qualifierConfig';
import { conversationSteps, relevantAnswers } from '../../leads/qualifierEngine';
import { loadLeadSession, updateLeadSession } from '../../leads/leadSession';
import { isLeadNoteUnavailable, sendChatMessage, submitLead, submitLeadNote } from '../../leads/leadApi';
import {
    clearQualifierAnswers,
    isLeadSent,
    markLeadSent,
    qualifierAnswers,
    qualifierSummary,
    saveQualifierAnswers,
    summaryText,
} from '../../leads/funnelContext';
import { trackEvent } from '../../leads/funnelEvents';
import PrivacyPolicyModal from '../contact/PrivacyPolicyModal';
import avatarSmall from '../../assets/avatar/tomek_small.webp';
import { useDialog } from '../../hooks/useDialog';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { BotTurn, TypingIndicator, UserMessage, scrollToEnd, scrollToTurn, typingDelay } from '../leadQualifier/Chat';
import PhoneStep from '../leadQualifier/PhoneStep';
import TileStep from '../leadQualifier/TileStep';
import '../leadQualifier/QualifierModal.css';

const STATE_VERSION = 2;
const PREVIOUS_REPLY_OFFSET = 72;
const MAX_MESSAGE = 500;
const MAX_SUMMARY = 2000;
const MAX_ASSISTANT_CONTEXT = 1000;
const HISTORY_LIMIT = 16;
const FULL_SCREEN_QUERY = '(max-width: 640px), (max-height: 480px)';

function pendingStep(answers) {
    return conversationSteps(answers).at(-1);
}

function withSharedProgress(state) {
    if (state.submitted) return state;
    if (isLeadSent()) return { ...state, submitted: true, turns: [...state.turns, { from: 'bot', node: 'sent' }] };
    const answers = qualifierAnswers();
    if (JSON.stringify(answers) === JSON.stringify(state.answers)) return state;
    const pending = pendingStep(answers);
    const lastTurn = state.turns.at(-1);
    const turns = lastTurn.step && lastTurn.step !== pending
        ? [...state.turns, { from: 'bot', step: pending }]
        : state.turns;
    return { ...state, answers, turns };
}

function initialState() {
    const saved = loadLeadSession().chat;
    if (saved?.version === STATE_VERSION && saved.turns?.length > 0) return withSharedProgress(saved);
    if (isLeadSent()) return { version: STATE_VERSION, answers: {}, submitted: true, turns: [{ from: 'bot', node: 'sent' }] };
    const answers = qualifierAnswers();
    return { version: STATE_VERSION, answers, submitted: false, turns: [{ from: 'bot', step: pendingStep(answers) }] };
}

export default function ChatWindow({ open = true, onClose, openerRef }) {
    const { t, i18n } = useTranslation();
    const { pathname } = useLocation();
    const [state, setState] = useState(initialState);
    const [draft, setDraft] = useState('');
    const [waiting, setWaiting] = useState(false);
    const [showPrivacy, setShowPrivacy] = useState(false);
    const hidePrivacy = useCallback(() => setShowPrivacy(false), []);
    const fullScreen = useMediaQuery(FULL_SCREEN_QUERY);
    const dialogRef = useRef(null);
    const closeRef = useRef(null);
    const challengeHost = useRef(null);
    const logRef = useRef(null);
    const currentTurnRef = useRef(null);
    const promptRef = useRef(null);

    const { turns, answers, submitted } = state;
    const lastIndex = turns.length - 1;
    const current = turns[lastIndex];
    const lang = i18n.language;
    const emergency = answers.service === 'emergency';
    const [revealedIndex, setRevealedIndex] = useState(lastIndex - 1);
    const typing = revealedIndex < lastIndex;
    const showingPhone = !submitted && (
        current.step === CONTACT_STEP || current.node === 'fallback' || current.ai?.action === 'show_contact_card'
    );

    useEffect(() => {
        updateLeadSession({ chat: state });
    }, [state]);

    useEffect(() => {
        if (!submitted) saveQualifierAnswers(answers);
    }, [answers, submitted]);

    useEffect(() => {
        if (!open) {
            setDraft('');
            setShowPrivacy(false);
            return;
        }
        setState(withSharedProgress);
    }, [open]);

    useDialog(dialogRef, onClose, {
        enabled: open && fullScreen,
        initialFocusRef: closeRef,
        returnFocusRef: openerRef,
    });

    useEffect(() => {
        const viewport = window.visualViewport;
        const panel = dialogRef.current;
        if (!open || !fullScreen || !viewport) return undefined;
        const updateViewport = () => {
            panel.style.setProperty('--chat-height', `${viewport.height}px`);
            panel.style.setProperty('--chat-top', `${viewport.offsetTop}px`);
        };
        updateViewport();
        viewport.addEventListener('resize', updateViewport);
        viewport.addEventListener('scroll', updateViewport);
        return () => {
            viewport.removeEventListener('resize', updateViewport);
            viewport.removeEventListener('scroll', updateViewport);
            panel.style.removeProperty('--chat-height');
            panel.style.removeProperty('--chat-top');
        };
    }, [fullScreen, open]);

    useEffect(() => {
        if (revealedIndex >= lastIndex) return undefined;
        const timer = setTimeout(() => setRevealedIndex(lastIndex), typingDelay());
        return () => clearTimeout(timer);
    }, [lastIndex, revealedIndex]);

    useEffect(() => {
        if (!open || dialogRef.current.hasAttribute('inert')) return;
        if (typing || waiting) {
            if (fullScreen && !dialogRef.current.contains(document.activeElement)) {
                closeRef.current?.focus({ preventScroll: true });
            }
            scrollToEnd(logRef.current);
            return;
        }
        if (!showingPhone || (fullScreen && !logRef.current.contains(document.activeElement))) {
            promptRef.current?.focus({ preventScroll: true });
        }
        scrollToTurn(logRef.current, currentTurnRef.current, PREVIOUS_REPLY_OFFSET);
    }, [open, fullScreen, typing, waiting, lastIndex, showingPhone]);

    const botMessages = (turn) => {
        if (turn.ai) return [turn.ai.reply];
        if (turn.node) return [t(`chat.nodes.${turn.node}`)];
        if (turn.step === 'service') return [t('chat.nodes.start')];
        if (turn.step === CONTACT_STEP) return [t(emergency ? 'chat.nodes.contactEmergency' : 'chat.nodes.contact')];
        return [t(`qualifier.steps.${turn.step}.prompt`)];
    };

    const addTurns = (...newTurns) => {
        setState((previous) => ({ ...previous, turns: [...previous.turns, ...newTurns] }));
    };

    const answerStep = (stepId, value) => {
        setState((previous) => ({
            ...previous,
            answers: { ...relevantAnswers(previous.answers), [stepId]: value },
            turns: [
                ...previous.turns,
                { from: 'user', text: t(`qualifier.steps.${stepId}.options.${value}.label`), choice: stepId },
                { from: 'bot', step: QUESTION_STEPS[stepId].next(value) },
            ],
        }));
        trackEvent('chat_step', { step: stepId, answer: value });
    };

    const askForCall = () => {
        addTurns({ from: 'user', text: t('chat.callMe'), choice: 'callMe' }, { from: 'bot', step: CONTACT_STEP });
    };

    const canGoBack = !submitted && Boolean(current.step) && Boolean(turns[lastIndex - 1]?.choice);

    const goBack = () => {
        setState((previous) => {
            const { choice } = previous.turns.at(-2);
            const { [choice]: removed, ...answersLeft } = previous.answers;
            return { ...previous, answers: answersLeft, turns: previous.turns.slice(0, -2) };
        });
        setRevealedIndex(lastIndex - 2);
    };

    const askAssistant = async (text) => {
        const history = turns.flatMap((turn) => {
            if (turn.from === 'user') return [{ role: 'user', content: turn.text }];
            return [{ role: 'assistant', content: botMessages(turn).join(' ').slice(0, MAX_ASSISTANT_CONTEXT) }];
        });
        const messages = [...history, { role: 'user', content: text }].slice(-HISTORY_LIMIT);
        addTurns({ from: 'user', text, typed: true });
        setWaiting(true);
        trackEvent('chat_message');

        let answer = null;
        try {
            const context = summaryText(qualifierSummary(t, answers));
            const result = await sendChatMessage({ messages, lang, page: pathname, context, challengeHost });
            if (!result.fallback) answer = result;
        } catch {}
        setWaiting(false);
        if (!answer) {
            addTurns({ from: 'bot', node: 'fallback' });
            return;
        }
        const action = answer.action ?? 'none';
        setState((previous) => {
            const recognized = action === 'none' && !previous.answers.service && answer.signals?.service;
            const nextAnswers = recognized ? relevantAnswers({ ...previous.answers, service: recognized }) : previous.answers;
            const followUp = action === 'open_qualifier' || nextAnswers.service !== previous.answers.service;
            return {
                ...previous,
                answers: nextAnswers,
                turns: [
                    ...previous.turns,
                    { from: 'bot', ai: { reply: answer.reply, action } },
                    ...(followUp ? [{ from: 'bot', step: pendingStep(nextAnswers) }] : []),
                ],
            };
        });
    };

    const sendMessage = async (event) => {
        event.preventDefault();
        const text = draft.trim();
        if (!text || waiting) return;
        setDraft('');
        if (!submitted) {
            await askAssistant(text);
            return;
        }
        try {
            await submitLeadNote(text);
            addTurns({ from: 'user', text }, { from: 'bot', node: 'noted' });
        } catch (error) {
            if (!isLeadNoteUnavailable(error)) {
                addTurns({ from: 'user', text }, { from: 'bot', node: 'noteFailed' });
                return;
            }
            setState((previous) => ({
                ...previous,
                submitted: false,
                turns: [...previous.turns, { from: 'user', text, typed: true }, { from: 'bot', step: CONTACT_STEP }],
            }));
        }
    };

    const sendLead = async ({ display, ...contact }) => {
        await submitLead({
            ...contact,
            name: '',
            source: 'chat',
            page: pathname,
            lang,
            answers,
            chatSummary: turns.filter((turn) => turn.typed).map((turn) => turn.text).join(' → ').slice(0, MAX_SUMMARY),
        });
        markLeadSent();
        clearQualifierAnswers();
        trackEvent('lead_submitted', { source: 'chat' });
        setState((previous) => ({
            ...previous,
            submitted: true,
            turns: [...previous.turns, { from: 'user', text: display }, { from: 'bot', node: 'thanks' }],
        }));
    };

    const renderActions = () => {
        if (submitted) return null;
        if (showingPhone) {
            return <PhoneStep source="chat" onSubmit={sendLead} onShowPrivacy={() => setShowPrivacy(true)} />;
        }
        if (current.step) return <TileStep stepId={current.step} onAnswer={(value) => answerStep(current.step, value)} />;
        if (current.ai) {
            return (
                <div className="lc-replies">
                    <button type="button" className="lc-reply lc-reply--accent" onClick={askForCall}>
                        {t('chat.callMe')}
                    </button>
                </div>
            );
        }
        return null;
    };

    if (!open && !waiting) return null;

    return createPortal(
        <section
            ref={dialogRef}
            className="lc-window"
            role="dialog"
            aria-modal={fullScreen}
            hidden={!open}
            tabIndex={-1}
            aria-labelledby="lc-title"
            aria-describedby="lc-subtitle"
            onKeyDown={(event) => {
                if (event.key === 'Escape' && !fullScreen && !showPrivacy) onClose();
            }}
        >
            <header className="lc-header">
                <span className="lc-header__logo" aria-hidden="true">
                    <img src={avatarSmall} alt="" width="44" height="44" />
                </span>
                <div className="lc-header__text">
                    <h2 id="lc-title" className="lc-header__title">
                        {t('chat.title')}
                    </h2>
                    <p id="lc-subtitle" className="lc-header__subtitle">{t('chat.subtitle')}</p>
                </div>
                <button ref={closeRef} type="button" className="lq-icon-btn" onClick={onClose} aria-label={t('chat.closeAria')}>
                    <FaTimes aria-hidden="true" />
                </button>
            </header>

            <div className="lc-body">
                <div ref={logRef} className="lq-chat lc-log" role="log" aria-labelledby="lc-title">
                    {turns.map((turn, index) => {
                        const isCurrent = index === lastIndex;
                        if (turn.from === 'user') return <UserMessage key={index}>{turn.text}</UserMessage>;
                        if (isCurrent && typing) return <TypingIndicator key="typing" />;
                        return (
                            <div key={index} ref={isCurrent ? currentTurnRef : undefined} className="lq-turn">
                                <BotTurn
                                    ref={isCurrent ? promptRef : undefined}
                                    focusable={isCurrent}
                                    ask={Boolean(turn.step)}
                                    messages={botMessages(turn)}
                                >
                                    {isCurrent && !waiting && renderActions()}
                                    {isCurrent && canGoBack && (
                                        <button type="button" className="lq-back" onClick={goBack}>
                                            <FaArrowLeft aria-hidden="true" /> {t('qualifier.back')}
                                        </button>
                                    )}
                                </BotTurn>
                            </div>
                        );
                    })}
                    {waiting && <TypingIndicator key="waiting" />}
                </div>

                <div ref={challengeHost} hidden={!waiting} />
                {!showingPhone && (
                    <form className="lc-input" onSubmit={sendMessage}>
                        <label className="lq-visually-hidden" htmlFor="lc-message">{t('chat.inputLabel')}</label>
                        <input
                            id="lc-message"
                            className="lq-input"
                            type="text"
                            autoComplete="off"
                            maxLength={MAX_MESSAGE}
                            placeholder={t(submitted ? 'chat.notePlaceholder' : 'chat.placeholder')}
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                        />
                        <button type="submit" className="lc-send" disabled={!draft.trim() || waiting} aria-label={t('chat.send')}>
                            <FaPaperPlane aria-hidden="true" />
                        </button>
                        <div className="lc-input__actions">
                            <button type="button" className="lq-inline-link lc-privacy" onClick={() => setShowPrivacy(true)}>
                                {t('chat.privacyLink')}
                            </button>
                        </div>
                    </form>
                )}
            </div>
            {open && showPrivacy && <PrivacyPolicyModal onClose={hidePrivacy} parentRef={dialogRef} />}
        </section>,
        document.body
    );
}
