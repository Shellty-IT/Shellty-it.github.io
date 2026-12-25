import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useIconPhase } from '../../hooks/useIconPhase';
import { HashLink } from 'react-router-hash-link';
import { useTranslation } from 'react-i18next';
import {
    FaWindowMaximize,
    FaLayerGroup,
    FaScrewdriverWrench,
    FaHeadset,
    FaUserGroup,
    FaStar,
    FaQuoteLeft,
    FaComments,
    FaSliders,
} from 'react-icons/fa6';
import './Services.css';
import VideoModal from '../video/VideoModal';
import SectionTitle from '../sectionTitle/SectionTitle';
import RequestButton from '../requestButton/RequestButton';
import { withPulseGlow } from '../pulseGlow/PulseGlow';

import servicesIcon from '../../assets/icons/services/services.webp';
import servicesRotating from '../../assets/icons/services/services_rotating.webp';
import servicesCenter from '../../assets/icons/services/services_center.webp';
import contactIcon from '../../assets/icons/contact/contact_cta.webp';
import contactGlow from '../../assets/icons/contact/contact_cta_glow.webp';
import showreelThumbnail from '../../assets/thumbnails/services-video.webp';

const NODE_POINTS = [
    { id: 0, x: '22%', y: '22%' },
    { id: 1, x: '50%', y: '12%' },
    { id: 2, x: '78%', y: '22%' },
    { id: 3, x: '12%', y: '50%' },
    { id: 4, x: '50%', y: '50%' },
    { id: 5, x: '88%', y: '50%' },
    { id: 6, x: '22%', y: '78%' },
    { id: 7, x: '50%', y: '88%' },
    { id: 8, x: '78%', y: '78%' },
];

const CompassIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="currentColor" style={{ width: '1em', height: '1em' }}>
        <path d="M0 256a256 256 0 1 1 512 0A256 256 0 1 1 0 256zm188.3-108.9c-7.6 3.5-13.3 10.6-14.8 19.1l-24 136c-2.3 12.9 4.8 25.7 17 30.7l128 52c7.7 3.1 16.4 2.1 23.2-2.7s10.8-12.8 10.5-21.2l-4-112c-.2-5.8-2.5-11.3-6.5-15.5L224.7 142.6c-6.2-6.5-15.3-9.1-24.4-5.5z" />
    </svg>
);

const CARDS = [
    { Icon: FaWindowMaximize, service: 'website' },
    { Icon: FaLayerGroup, service: 'app' },
    { Icon: FaScrewdriverWrench, service: 'fixes' },
    { Icon: FaHeadset, service: 'it' },
];
const WHY_ICONS = [FaLayerGroup, FaComments, CompassIcon, FaSliders];
const ICON_KICK_DURATION_MS = 1700;

const SERVICES_VIMEO_URL = 'https://vimeo.com/1211675729';

const ServicesShowreel = ({ t, onPlay }) => {
    return (
        <button
            type="button"
            className="svc-showreel"
            onClick={onPlay}
            aria-label={t('services.showreel.playAria')}
        >
            <span className="svc-showreel__thumb">
                <img src={showreelThumbnail} alt="" width="264" height="149" />
                <span className="svc-showreel__play-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                        <path d="M8 5v14l11-7z" />
                    </svg>
                </span>
            </span>
            <span className="svc-showreel__text">
                <span className="svc-showreel__kicker">{t('services.showreel.kicker')}</span>
                <span className="svc-showreel__title">{t('services.showreel.title')}</span>
                <span className="svc-showreel__sub">{t('services.showreel.sub')}</span>
            </span>
            <span className="svc-showreel__arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                    <path d="M13.2 5.2 12 6.4l4.6 4.6H4v2h12.6L12 17.6l1.2 1.2 6.8-6.8z" />
                </svg>
            </span>
        </button>
    );
};

const Services = () => {
    const { t } = useTranslation();
    const [videoOpen, setVideoOpen] = useState(false);
    const [iconKicked, setIconKicked] = useState(false);
    const iconKickTimeoutRef = useRef(null);
    const iconKickRafRef = useRef(null);
    const { iconRef, iconPhase } = useIconPhase('svc-icon-wrap--pulse');
    const intro = t('services.intro');
    const introHtml = useMemo(() => withPulseGlow(intro), [intro]);

    const cancelIconKick = useCallback(() => {
        clearTimeout(iconKickTimeoutRef.current);
        cancelAnimationFrame(iconKickRafRef.current);
    }, []);

    useEffect(() => cancelIconKick, [cancelIconKick]);

    const handleIconKick = () => {
        cancelIconKick();
        setIconKicked(false);

        iconKickRafRef.current = requestAnimationFrame(() => {
            setIconKicked(true);
            iconKickTimeoutRef.current = setTimeout(() => setIconKicked(false), ICON_KICK_DURATION_MS);
        });
    };

    const handleIconKickKeyDown = (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            handleIconKick();
        }
    };

    const cards = CARDS.map(({ Icon, service }, i) => {
        const key = `services.card${i + 1}`;
        return {
            icon: <Icon />,
            service,
            num: String(i + 1).padStart(2, '0'),
            kicker: t(`${key}.kicker`),
            title: t(`${key}.title`),
            desc: t(`${key}.desc`),
            forWhom: t(`${key}.forWhom`),
        };
    });

    const steps = [1, 2, 3, 4].map((n) => ({
        n: String(n),
        title: t(`services.step${n}.title`),
        desc: t(`services.step${n}.desc`),
    }));

    const whys = WHY_ICONS.map((Icon, i) => ({
        icon: <Icon />,
        title: t(`services.why${i + 1}.title`),
        desc: t(`services.why${i + 1}.desc`),
    }));

    const reviews = t('services.reviews.items', { returnObjects: true, defaultValue: [] });

    return (
        <section id="services" className="svc">
            <div className="svc__container">
                <header className="svc__header">
                    <div className="sec-head-area">
                        <div
                            ref={iconRef}
                            className={`svc-icon-wrap svc-icon-wrap--${iconPhase}${iconKicked ? ' svc-icon-wrap--kick' : ''}`}
                            role="button"
                            tabIndex={0}
                            aria-label={t('services.spinIconAria')}
                            onPointerDown={handleIconKick}
                            onKeyDown={handleIconKickKeyDown}
                        >
                            <div className="svc-icon-wrap__nodes" aria-hidden="true">
                                {NODE_POINTS.map((n) => (
                                    <span
                                        key={n.id}
                                        className="svc-icon-wrap__node"
                                        style={{ left: n.x, top: n.y }}
                                    />
                                ))}
                            </div>

                            <img
                                src={servicesIcon}
                                alt=""
                                className="svc-icon-wrap__base"
                                draggable="false"
                                width="240"
                                height="240"
                            />

                            <div className="svc-icon-wrap__rotating-shell" aria-hidden="true">
                                <img
                                    src={servicesRotating}
                                    alt=""
                                    className="svc-icon-wrap__rotating"
                                    draggable="false"
                                    width="240"
                                    height="240"
                                />
                            </div>

                            <img
                                src={servicesCenter}
                                alt=""
                                className="svc-icon-wrap__center"
                                draggable="false"
                                width="240"
                                height="240"
                            />
                        </div>

                        <SectionTitle
                            num="03"
                            title={t('services.title')}
                            sub={t('services.sub')}
                        />
                    </div>
                </header>

                <ServicesShowreel t={t} onPlay={() => setVideoOpen(true)} />

                <p className="svc-intro" dangerouslySetInnerHTML={{ __html: introHtml }} />

                <div className="svc-grid">
                    {cards.map((card) => (
                        <article key={card.num} className="svc-card">
                            <span className="corner tl" />
                            <span className="corner br" />
                            <div className="svc-card__head">
                                <span className="svc-card__icon">{card.icon}</span>
                                <span className="svc-card__num">{card.num}</span>
                            </div>
                            <div className="svc-card__kicker">{card.kicker}</div>
                            <h2 className="svc-card__title">{card.title}</h2>
                            <p className="svc-card__desc">{card.desc}</p>
                            <div className="svc-card__for">
                                <FaUserGroup />
                                <span><b>{t('services.forWhomLabel')}</b> {card.forWhom}</span>
                            </div>
                            <RequestButton
                                service={card.service}
                                className="btn-glass svc-card__ask"
                                aria-label={`${t('services.ask')}: ${card.title}`}
                            >
                                {t('services.ask')}
                            </RequestButton>
                        </article>
                    ))}
                </div>

                <div className="svc-block-head">
                    <span className="num">01</span>
                    <h2>{t('services.howTitle')}</h2>
                    <span className="rule" />
                </div>

                <div className="svc-steps">
                    {steps.map((step) => (
                        <div key={step.n} className="svc-step">
                            <div className="svc-step__n">{step.n}</div>
                            <h3 className="svc-step__title">{step.title}</h3>
                            <p className="svc-step__desc">{step.desc}</p>
                        </div>
                    ))}
                </div>

                <div className="svc-block-head">
                    <span className="num">02</span>
                    <h2>{t('services.whyTitle')}</h2>
                    <span className="rule" />
                </div>

                <div className="svc-why-grid">
                    {whys.map((why, i) => (
                        <div key={i} className="svc-why">
                            <span className="ic">{why.icon}</span>
                            <div>
                                <h3>{why.title}</h3>
                                <p>{why.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {Array.isArray(reviews) && reviews.length > 0 && (
                    <>
                        <div className="svc-block-head">
                            <span className="num">03</span>
                            <h2>{t('services.reviews.title')}</h2>
                            <span className="rule" />
                        </div>

                        <div className="svc-reviews">
                            {reviews.map((review, i) => (
                                <figure key={i} className="svc-review">
                                    <FaQuoteLeft className="svc-review__quote" aria-hidden="true" />
                                    <div
                                        className="svc-review__stars"
                                        role="img"
                                        aria-label={t('services.reviews.ratingAria', { rating: review.rating || 5 })}
                                    >
                                        {Array.from({ length: review.rating || 5 }).map((_, s) => (
                                            <FaStar key={s} aria-hidden="true" />
                                        ))}
                                    </div>
                                    <blockquote className="svc-review__text">
                                        {review.text}
                                    </blockquote>
                                    <figcaption className="svc-review__meta">
                                        <span className="svc-review__author">{review.author}</span>
                                        <span className="svc-review__source">{review.source}</span>
                                    </figcaption>
                                </figure>
                            ))}
                        </div>
                    </>
                )}

                <div className="svc-cta">
                    <div className="svc-cta__text">
                        <h2>{t('services.ctaTitle')}</h2>
                        <p>{t('services.ctaSubtitle')} <span className="accent">{t('services.ctaAccent')}</span></p>
                    </div>
                    <HashLink smooth to="/contact/#contact" className="btn btn--primary">
                        <span className="btn-icon" aria-hidden="true">
                            <img src={contactIcon} alt="" className="btn-icon__base" width="30" height="30" />
                            <img src={contactGlow} alt="" className="btn-icon__lit" width="30" height="30" />
                        </span>
                        {t('services.ctaBtn')}
                    </HashLink>
                </div>
            </div>

            {videoOpen && (
                <VideoModal
                    onClose={() => setVideoOpen(false)}
                    videoUrl={SERVICES_VIMEO_URL}
                    title={t('services.showreel.iframeTitle')}
                />
            )}
        </section>
    );
};

export default Services;