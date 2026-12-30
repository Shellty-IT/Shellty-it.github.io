import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, NavigationType, useLocation, useNavigationType } from 'react-router-dom';
import './styles/Portfolio.css';
import './styles/PortfolioIcon.css';
import './styles/ProjectCard.css';
import './styles/ProjectImage.css';
import { Trans, useTranslation } from 'react-i18next';
import { getProjects, SHELLTY_PULSE_URL } from './projects';
import { ProjectCover, projectPath } from './ProjectParts';
import cardImage from './cardImage';

import portfolioIcon from '../../assets/icons/portfolio/portfolio.webp';
import portfolioGlow from '../../assets/icons/portfolio/portfolio_glow.webp';
import briefcaseModel from '../../assets/icons/portfolio/branded.bin';
import monitorModel from '../../assets/icons/portfolio/monitor.bin';

import ParticleIcon from '../sectionIcon/ParticleIcon';
import SectionTitle from '../sectionTitle/SectionTitle';
import useCoverMotion from './CoverMotion';

const ICON_MODELS = [
    { url: briefcaseModel },
    { url: monitorModel, twofold: false },
];
const ICON_NODES = [
    { id: 0, x: "15%", y: "15%" },
    { id: 1, x: "50%", y: "8%" },
    { id: 2, x: "85%", y: "15%" },
    { id: 3, x: "25%", y: "45%" },
    { id: 4, x: "75%", y: "45%" },
    { id: 5, x: "15%", y: "80%" },
    { id: 6, x: "50%", y: "88%" },
    { id: 7, x: "85%", y: "80%" },
    { id: 8, x: "50%", y: "50%" },
];

const TILE_TECH_LIMIT = 3;

let lastFilter = 'all';
const projectOrigins = new Map();

const TechList = ({ technologies, limit }) => {
    const shown = technologies.slice(0, limit);
    const hidden = technologies.length - shown.length;
    return (
        <ul className="project-tech-stack">
            {shown.map((tech) => <li key={tech} className="tech-badge">{tech}</li>)}
            {hidden > 0 && <li className="tech-badge tech-badge--more">+{hidden}</li>}
        </ul>
    );
};

const projectImage = project => process.env.NODE_ENV === 'production' ? cardImage(project.image) : project.image;

const TileCover = ({ project, first, paused }) => {
    const ref = useRef(null);
    const [nearby, setNearby] = useState(first);
    const visible = first || nearby || typeof IntersectionObserver === 'undefined';

    useEffect(() => {
        if (visible) return undefined;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) setNearby(true);
        }, { rootMargin: '240px 0px' });
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [visible]);

    return (
        <div className="project-tile__thumb" ref={ref}>
            {visible && <ProjectCover project={project} alt="" image={projectImage(project)} paused={paused} />}
        </div>
    );
};

const ProjectTile = ({ project, first, paused, onOpen }) => (
    <article className="project-tile">
        <TileCover project={project} first={first} paused={paused} />
        <div className="project-tile__body">
            <h2 className="project-tile__title">
                <Link
                    to={projectPath(project)}
                    className="project-tile__link"
                    id={`portfolio-${project.slug}`}
                    state={{ fromPortfolio: true }}
                    onClick={event => onOpen(event, project.slug)}
                >{project.title}</Link>
                {project.status && <span className="project-status"> ({project.status})</span>}
            </h2>
            <p className="project-tile__goal">{project.goal}</p>
            <TechList technologies={project.technologies} limit={TILE_TECH_LIMIT} />
        </div>
    </article>
);

const Portfolio = () => {
    const { t, i18n } = useTranslation();
    const currentLanguage = i18n.language;
    const { key } = useLocation();
    const historyNavigation = useNavigationType() === NavigationType.Pop;
    const origin = historyNavigation ? projectOrigins.get(key) : null;
    const [activeFilter, setActiveFilter] = useState(origin?.filter ?? lastFilter);
    const { paused, control } = useCoverMotion();

    const projects = useMemo(() => getProjects(t, currentLanguage), [t, currentLanguage]);

    const filters = [
        { key: 'all', label: t('portfolio.filters.all') },
        { key: 'web', label: t('portfolio.filters.web') },
        { key: 'sites', label: t('portfolio.filters.sites') },
        { key: 'ai', label: t('portfolio.filters.ai') },
        { key: 'mobile', label: t('portfolio.filters.mobile') },
        { key: 'wordpress', label: t('portfolio.filters.wordpress') },
        { key: 'tools', label: t('portfolio.filters.tools') },
    ];

    const selectFilter = (key) => {
        lastFilter = key;
        setActiveFilter(key);
    };

    const filteredProjects = useMemo(() => (
        activeFilter === 'all'
            ? projects
            : projects.filter((p) => p.categories?.includes(activeFilter))
    ), [projects, activeFilter]);

    const rememberProject = (event, slug) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        projectOrigins.set(key, { slug, filter: activeFilter, top: window.scrollY });
    };

    useLayoutEffect(() => {
        if (!origin) return;
        const frame = requestAnimationFrame(() => {
            document.getElementById(`portfolio-${origin.slug}`)?.focus({ preventScroll: true });
            window.scrollTo({ top: origin.top, behavior: 'instant' });
        });
        return () => cancelAnimationFrame(frame);
    }, [origin]);

    return (
        <div className="portfolio-container" id="portfolio">
            <div className="gradient-background" aria-hidden="true"></div>
            <div className="content-wrapper">
                <header className="portfolio-header animate-fade-in">
                    <ParticleIcon
                        className="pf-icon"
                        label={t('portfolio.animateIconAria')}
                        nodes={ICON_NODES}
                        icon={portfolioIcon}
                        glow={portfolioGlow}
                        size="200"
                        models={ICON_MODELS}
                    />

                    <div className="sec-head-area">
                        <SectionTitle
                            num="06"
                            title={t('portfolio.title')}
                            sub={t('portfolio.sub')}
                        />
                    </div>
                    <p className="portfolio-intro">{t('portfolio.intro')}</p>
                    <p className="portfolio-backend-note">
                        <Trans
                            i18nKey="portfolio.backendNote"
                            components={{
                                pulse: <a href={SHELLTY_PULSE_URL} target="_blank" rel="noopener noreferrer">Shellty Pulse</a>,
                            }}
                        />
                    </p>

                    <div
                        className="portfolio-filters"
                        role="group"
                        aria-label={t('portfolio.filters.aria')}
                    >
                        {filters.map((f) => (
                            <button
                                key={f.key}
                                type="button"
                                className={`portfolio-filter${activeFilter === f.key ? ' is-active' : ''}`}
                                onClick={() => selectFilter(f.key)}
                                aria-pressed={activeFilter === f.key}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                    <div className="portfolio-tools">
                        <p className="portfolio-count" role="status">{t('portfolio.results', { count: filteredProjects.length })}</p>
                        {control}
                    </div>
                </header>

                <section className="projects-grid" aria-label={t('portfolio.title')}>
                    {filteredProjects.map((project, index) => (
                        <ProjectTile key={project.id} project={project} first={index === 0} paused={paused} onOpen={rememberProject} />
                    ))}
                </section>
            </div>
        </div>
    );
};

export default Portfolio;
