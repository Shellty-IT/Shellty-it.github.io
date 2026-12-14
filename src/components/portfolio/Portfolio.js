import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import './styles/Portfolio.css';
import './styles/PortfolioIcon.css';
import './styles/ProjectCard.css';
import './styles/ProjectImage.css';
import './styles/Skeleton.css';
import './styles/TestAccount.css';
import { useTranslation, Trans } from 'react-i18next';
import { getProjects } from './projects';
import { ProjectCover, projectPath } from './ProjectParts';

import portfolioIcon from '../../assets/icons/portfolio/portfolio.webp';
import portfolioGlow from '../../assets/icons/portfolio/portfolio_glow.webp';

import SectionIcon from '../sectionIcon/SectionIcon';
import SectionTitle from '../sectionTitle/SectionTitle';
import PulseGlow from '../pulseGlow/PulseGlow';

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

const ProjectTile = ({ project }) => (
    <article className="project-tile">
        <div className="project-tile__thumb">
            <ProjectCover project={project} alt="" />
        </div>
        <div className="project-tile__body">
            <h2 className="project-tile__title">
                <Link to={projectPath(project)} className="project-tile__link">{project.title}</Link>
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
    const [titleHovered, setTitleHovered] = useState(false);
    const [activeFilter, setActiveFilter] = useState('all');

    const projects = useMemo(() => getProjects(t, currentLanguage), [t, currentLanguage]);

    const filters = [
        { key: 'all', label: t('portfolio.filters.all') },
        { key: 'web', label: t('portfolio.filters.web') },
        { key: 'ai', label: t('portfolio.filters.ai') },
        { key: 'mobile', label: t('portfolio.filters.mobile') },
        { key: 'wordpress', label: t('portfolio.filters.wordpress') },
        { key: 'tools', label: t('portfolio.filters.tools') },
    ];

    const filteredProjects = useMemo(() => (
        activeFilter === 'all'
            ? projects
            : projects.filter((p) => p.categories?.includes(activeFilter))
    ), [projects, activeFilter]);

    return (
        <div className="portfolio-container" id="portfolio">
            <div className="gradient-background" aria-hidden="true"></div>
            <div className="content-wrapper">
                <header className="portfolio-header animate-fade-in">
                    <SectionIcon
                        className="pf-icon"
                        nodes={ICON_NODES}
                        icon={portfolioIcon}
                        glow={portfolioGlow}
                        size="200"
                    />

                    <div
                        className="portfolio-header-hover-area"
                        onMouseEnter={() => setTitleHovered(true)}
                        onMouseLeave={() => setTitleHovered(false)}
                    >
                        <SectionTitle
                            num="06"
                            title={t('portfolio.title')}
                            sub={t('portfolio.sub')}
                            hovered={titleHovered}
                        />
                    </div>
                    <div className="portfolio-intro">
                        <p className="portfolio-intro__lead">
                            <Trans i18nKey="portfolio.introHtml" components={{ b: <b /> }} />
                        </p>
                        <p className="portfolio-intro__more">{t('portfolio.introMore')}</p>
                        <p className="portfolio-intro__note">
                            <Trans
                                i18nKey="portfolio.noteHtml"
                                components={{
                                    pulseLink: <PulseGlow as="a" href="https://shellty-pulse.duckdns.org" target="_blank" rel="noopener noreferrer" className="warning-glow" aria-label="Shellty Pulse" />,
                                    warning: <PulseGlow className="warning-glow" />
                                }}
                            />
                        </p>
                    </div>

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
                                onClick={() => setActiveFilter(f.key)}
                                aria-pressed={activeFilter === f.key}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                </header>

                <section className="projects-grid" aria-label={t('portfolio.title')}>
                    {filteredProjects.map((project) => (
                        <ProjectTile key={project.id} project={project} />
                    ))}
                </section>
            </div>
        </div>
    );
};

export default Portfolio;
