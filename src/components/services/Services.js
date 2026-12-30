import React, { useMemo, useState } from 'react';
import { HashLink } from 'react-router-hash-link';
import { useTranslation } from 'react-i18next';
import {
    FaUserGroup,
    FaStar,
    FaQuoteLeft,
} from 'react-icons/fa6';
import './Services.css';
import { ReactComponent as WebsiteIcon } from '../../assets/icons/services/section-icons/strony-internetowe.svg';
import { ReactComponent as WebAppsIcon } from '../../assets/icons/services/section-icons/aplikacje-webowe.svg';
import { ReactComponent as CodeFixesIcon } from '../../assets/icons/services/section-icons/pomoc-programistyczna.svg';
import { ReactComponent as ItSupportIcon } from '../../assets/icons/services/section-icons/wsparcie-it.svg';
import { ReactComponent as ConversationIcon } from '../../assets/icons/services/section-icons/rozmowa.svg';
import { ReactComponent as PlanIcon } from '../../assets/icons/services/section-icons/wycena-i-plan.svg';
import { ReactComponent as DevelopmentIcon } from '../../assets/icons/services/section-icons/realizacja.svg';
import { ReactComponent as DeploymentIcon } from '../../assets/icons/services/section-icons/wdrozenie-i-wsparcie.svg';
import { ReactComponent as CodeAndInfrastructureIcon } from '../../assets/icons/services/section-icons/programista-i-informatyk.svg';
import { ReactComponent as DirectContactIcon } from '../../assets/icons/services/section-icons/bezposredni-kontakt.svg';
import { ReactComponent as LivePortfolioIcon } from '../../assets/icons/services/section-icons/dzialajace-portfolio.svg';
import { ReactComponent as TailoredApproachIcon } from '../../assets/icons/services/section-icons/indywidualne-podejscie.svg';
import VideoModal from '../video/VideoModal';
import SectionTitle from '../sectionTitle/SectionTitle';
import RequestButton from '../requestButton/RequestButton';
import { withPulseGlow } from '../pulseGlow/PulseGlow';
import ParticleIcon from '../sectionIcon/ParticleIcon';

import servicesIcon from '../../assets/icons/services/services.webp';
import toolsModel from '../../assets/icons/services/tools.bin';
import gearModel from '../../assets/icons/services/gear.bin';
import { EnvelopeIcon } from '../ctaButton/CtaIcons';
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

const CARDS = [
    { Icon: WebsiteIcon, service: 'website' },
    { Icon: WebAppsIcon, service: 'app' },
    { Icon: CodeFixesIcon, service: 'fixes' },
    { Icon: ItSupportIcon, service: 'it' },
];
const STEP_ICONS = [ConversationIcon, PlanIcon, DevelopmentIcon, DeploymentIcon];
const WHY_ICONS = [CodeAndInfrastructureIcon, DirectContactIcon, LivePortfolioIcon, TailoredApproachIcon];
const ICON_MODELS = [
    { url: toolsModel, twofold: false },
    { url: gearModel, twofold: false },
];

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
    const intro = t('services.intro');
    const introHtml = useMemo(() => withPulseGlow(intro), [intro]);

    const cards = CARDS.map(({ Icon, service }, i) => {
        const key = `services.card${i + 1}`;
        return {
            icon: <Icon aria-hidden="true" focusable="false" />,
            service,
            num: String(i + 1).padStart(2, '0'),
            kicker: t(`${key}.kicker`),
            title: t(`${key}.title`),
            desc: t(`${key}.desc`),
            forWhom: t(`${key}.forWhom`),
        };
    });

    const steps = STEP_ICONS.map((Icon, i) => ({
        n: i + 1,
        icon: <Icon aria-hidden="true" focusable="false" />,
        title: t(`services.step${i + 1}.title`),
        desc: t(`services.step${i + 1}.desc`),
    }));

    const whys = WHY_ICONS.map((Icon, i) => ({
        icon: <Icon aria-hidden="true" focusable="false" />,
        title: t(`services.why${i + 1}.title`),
        desc: t(`services.why${i + 1}.desc`),
    }));

    const reviews = t('services.reviews.items', { returnObjects: true, defaultValue: [] });

    return (
        <section id="services" className="svc">
            <div className="svc__container">
                <header className="svc__header">
                    <div className="sec-head-area">
                        <ParticleIcon
                            className="svc-icon-wrap"
                            nodes={NODE_POINTS}
                            icon={servicesIcon}
                            glow={servicesIcon}
                            models={ICON_MODELS}
                            label={t('services.animateIconAria')}
                        />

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
                                aria-label={t('services.askFor', { service: card.title })}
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

                <ol className="svc-steps">
                    {steps.map((step) => (
                        <li key={step.n} className="svc-step">
                            <div className="svc-step__head">
                                <span className="svc-step__icon">{step.icon}</span>
                                <span className="svc-step__n" aria-hidden="true">{step.n}</span>
                            </div>
                            <h3 className="svc-step__title">{step.title}</h3>
                            <p className="svc-step__desc">{step.desc}</p>
                        </li>
                    ))}
                </ol>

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
                    <HashLink to="/contact/#contact" className="btn btn--primary">
                        <span className="btn-icon" aria-hidden="true">
                            <EnvelopeIcon />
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
