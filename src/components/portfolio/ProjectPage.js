import React, { useMemo, useState, useCallback } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { HashLink } from 'react-router-hash-link';
import { Trans, useTranslation } from 'react-i18next';
import { FaArrowLeft, FaArrowRight, FaKey } from 'react-icons/fa';
import './styles/ProjectCard.css';
import './styles/ProjectImage.css';
import './styles/TestAccount.css';
import './styles/ProjectPage.css';
import '../pulseGlow/PulseGlow.css';
import VideoModal from '../video/VideoModal';
import NotFound from '../notFound/NotFound';
import { getProjects } from './projects';
import { FeatureIconDefs } from './featureIcons/FeatureIcon';
import { ProjectCover, ProjectActions, ProjectDescription, TestAccountBox, projectPath } from './ProjectParts';
import useCoverMotion from './CoverMotion';

const splitHighlight = (text) => {
    const clean = text.trim();
    const newline = clean.indexOf('\n');
    const match = newline > 0
        ? [null, clean.slice(0, newline), clean.slice(newline + 1)]
        : clean.match(/^(.{3,48}?)(?::| - )\s*([\s\S]+)$/);
    if (!match) return { title: '', body: clean };
    const body = match[2].trim();
    return { title: match[1].trim(), body: body.charAt(0).toUpperCase() + body.slice(1) };
};

const PulseLink = ({ children }) => (
    <Link className="warning-glow pulse-glow__word" to="/portfolio/shellty-pulse/">
        <span className="pulse-glow__halo" data-text={children} aria-hidden="true" />
        {children}
    </Link>
);

const ProjectPage = () => {
    const { slug } = useParams();
    const { state } = useLocation();
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const [video, setVideo] = useState(null);
    const { paused, control } = useCoverMotion();

    const projects = useMemo(() => getProjects(t, i18n.language), [t, i18n.language]);
    const index = projects.findIndex((p) => p.slug === slug);
    const project = projects[index];

    const openVideo = (url, title) => setVideo({ url, title });
    const closeVideo = useCallback(() => setVideo(null), []);
    const returnToPortfolio = event => {
        if (!state?.fromPortfolio || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigate(-1);
    };

    if (!project) return <NotFound />;

    const pager = [
        { key: 'prev', label: t('portfolio.page.prev'), target: projects[(index - 1 + projects.length) % projects.length] },
        { key: 'next', label: t('portfolio.page.next'), target: projects[(index + 1) % projects.length] },
    ];

    const categories = project.categories.map((category) => t(`portfolio.filters.${category}`));
    const facts = [
        { label: t('portfolio.page.facts.year'), value: project.year },
        { label: t('portfolio.page.facts.category'), value: categories.join(', ') },
        project.status && { label: t('portfolio.page.facts.status'), value: project.status },
    ].filter(Boolean);

    const hasAccess = Boolean(project.testAccount?.fields?.length || project.setupNote);
    const sections = [
        {
            id: 'about',
            title: t('portfolio.page.about'),
            content: <ProjectDescription description={project.description} />,
        },
        hasAccess && {
            id: 'access',
            title: t('portfolio.testAccount.title'),
            content: (
                <div className="project-access">
                    <TestAccountBox account={project.testAccount} t={t} />
                    {project.setupNote && (
                        <p className="project-setup-note">
                            <FaKey aria-hidden="true" />
                            <span>{project.setupNote}</span>
                        </p>
                    )}
                </div>
            ),
        },
        project.highlights.length > 0 && {
            id: 'features',
            title: t('portfolio.page.features'),
            content: (
                <ul className="project-features">
                    {project.highlights.map(({ text, Icon }) => {
                        const { title, body } = splitHighlight(text);
                        return (
                            <li key={text} className="project-feature">
                                <span className="project-feature__icon" aria-hidden="true"><Icon /></span>
                                <div>
                                    {title && <h3 className="project-feature__title">{title}</h3>}
                                    <p className="project-feature__text">{body}</p>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            ),
        },
        {
            id: 'tech',
            title: t('portfolio.page.tech'),
            content: (
                <ul className="project-tech-stack">
                    {project.technologies.map((tech) => <li key={tech} className="tech-badge">{tech}</li>)}
                </ul>
            ),
        },
        {
            id: 'contact',
            title: t('portfolio.page.contact'),
            content: (
                <div className="project-cta">
                    <div>
                        <p className="project-cta__title">{t('portfolio.page.ctaTitle')}</p>
                        <p className="project-cta__text">{t('portfolio.page.ctaText')}</p>
                    </div>
                    <HashLink to="/contact/#contact" className="project-link project-link--primary">
                        {t('portfolio.page.ctaButton')} <FaArrowRight aria-hidden="true" />
                    </HashLink>
                </div>
            ),
        },
    ].filter(Boolean);

    return (
        <article className="project-page" itemScope itemType="https://schema.org/CreativeWork">
            <FeatureIconDefs />
            <div className="project-page__inner">
                <nav className="project-page__crumbs" aria-label={t('portfolio.page.breadcrumbAria')}>
                    <HashLink to="/portfolio/#portfolio" className="project-page__back" onClick={returnToPortfolio}>
                        <FaArrowLeft aria-hidden="true" /> {t('portfolio.page.back')}
                    </HashLink>
                </nav>

                <header className="project-hero">
                    <div className="project-hero__body">
                        <div className="project-hero__text">
                            <ul className="project-hero__categories">
                                {categories.map((category) => <li key={category}>{category}</li>)}
                            </ul>
                            <h1 className="project-page__title" itemProp="name">{project.title}</h1>
                            <p className="project-hero__goal">{project.goal}</p>
                            <ProjectActions project={project} t={t} onVideo={openVideo} />
                            {project.wakeDemo && (
                                <p className="project-demo-note">
                                    <Trans i18nKey="portfolio.demoWake" components={{ pulse: <PulseLink /> }} />
                                </p>
                            )}
                            {(project.coverVideo || project.videoOverlay?.src) && control}
                        </div>
                        <div className="project-hero__image">
                            <ProjectCover project={project} alt={project.title} paused={paused} />
                        </div>
                    </div>

                    <dl className="project-facts">
                        {facts.map(({ label, value }) => (
                            <div key={label} className="project-facts__item">
                                <dt>{label}</dt>
                                <dd>{value}</dd>
                            </div>
                        ))}
                    </dl>
                </header>

                <div className="project-sections">
                    {sections.map(({ id, title, content }, index) => (
                        <section key={id} className={`project-section project-section--${id}`} aria-labelledby={`project-section-${id}`}>
                            <div className="project-section__label">
                                <span className="project-section__num" aria-hidden="true">
                                    {String(index + 1).padStart(2, '0')}
                                </span>
                                <h2 id={`project-section-${id}`} className="project-page__heading">{title}</h2>
                            </div>
                            <div className="project-section__body">{content}</div>
                        </section>
                    ))}
                </div>

                <nav className="project-pager" aria-label={t('portfolio.page.pagerAria')}>
                    {pager.map(({ key, label, target }) => (
                        <Link key={key} to={projectPath(target)} className={`project-pager__link project-pager__link--${key}`}>
                            <span className="project-pager__label">
                                {key === 'prev' && <FaArrowLeft aria-hidden="true" />}
                                {label}
                                {key === 'next' && <FaArrowRight aria-hidden="true" />}
                            </span>
                            <span className="project-pager__title">{target.title}</span>
                        </Link>
                    ))}
                </nav>
            </div>

            {video && <VideoModal onClose={closeVideo} videoUrl={video.url} title={video.title} />}
        </article>
    );
};

export default ProjectPage;
