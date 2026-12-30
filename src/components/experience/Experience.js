import React, { useState } from "react";
import "./Experience.css";
import {
    FaBuilding,
    FaCalendarAlt,
    FaChevronDown,
    FaMapMarkerAlt,
    FaServer,
    FaNetworkWired,
    FaDatabase,
    FaPrint,
    FaCode,
    FaCogs,
    FaUniversalAccess,
    FaTasks,
    FaVial,
    FaGraduationCap,
    FaWordpressSimple,
} from "react-icons/fa";
import { SiNextdotjs } from "react-icons/si";
import { useTranslation } from "react-i18next";
import ParticleIcon from '../sectionIcon/ParticleIcon';
import SectionTitle from "../sectionTitle/SectionTitle";
import { useMediaQuery } from "../../hooks/useMediaQuery";

import experienceIcon from "../../assets/icons/experience/experience.webp";
import experienceGlow from "../../assets/icons/experience/experience_glow.webp";
import pyramidModel from "../../assets/icons/experience/branded.bin";
import badgeModel from "../../assets/icons/experience/badge.bin";

const TAG_ICONS = {
    servers: FaServer,
    net:     FaNetworkWired,
    db:      FaDatabase,
    tools:   FaCode,
    print:   FaPrint,
    mon:     FaCogs,
    backup:  FaDatabase,
    win:     FaServer,
    pos:     FaCogs,
    cfg:     FaNetworkWired,
    accessibility: FaUniversalAccess,
    requirements:  FaTasks,
    testing:       FaVial,
    elearning:     FaGraduationCap,
    nextjs:        SiNextdotjs,
    wordpress:     FaWordpressSimple,
    hosting:       FaServer,
};

const JOBS = [
    { key: "shellty",   bulletCount: 4, tags: ["tools", "db", "nextjs", "wordpress", "hosting"] },
    { key: "lpe",       bulletCount: 4, tags: ["accessibility", "requirements", "testing", "elearning"] },
    { key: "streetcom", bulletCount: 5, tags: ["servers", "net", "db", "tools"] },
    { key: "ata",       bulletCount: 4, tags: ["print", "net", "mon"] },
    { key: "hisert",    bulletCount: 4, tags: ["servers", "net", "backup"] },
    { key: "rzgw",      bulletCount: 4, tags: ["net", "win"] },
    { key: "exorigo",   bulletCount: 3, tags: ["pos", "cfg"] },
    { key: "wasko",     bulletCount: 3, tags: [] },
    { key: "eot",       bulletCount: 3, tags: [] },
];

const PHONE_QUERY = "(max-width: 720px)";
const RECENT_JOBS = 3;

const ICON_MODELS = [
    { url: pyramidModel },
    { url: badgeModel },
];

const NODE_POINTS = [
    { id: 0, x: "20%", y: "20%" },
    { id: 1, x: "50%", y: "10%" },
    { id: 2, x: "80%", y: "20%" },
    { id: 3, x: "10%", y: "50%" },
    { id: 4, x: "50%", y: "50%" },
    { id: 5, x: "90%", y: "50%" },
    { id: 6, x: "20%", y: "80%" },
    { id: 7, x: "50%", y: "90%" },
    { id: 8, x: "80%", y: "80%" },
];

const JobItem = ({ job: { key, bulletCount, tags }, collapsible }) => {
    const { t } = useTranslation();
    const [expanded, setExpanded] = useState(false);
    const collapsed = collapsible && !expanded;
    const titleId = `job-${key}-title`;
    const detailsId = `job-${key}-details`;

    return (
        <li className="exp__item">

            <div className="exp__pin" aria-hidden="true" />

            <div className={`exp__card${collapsed ? " exp__card--collapsed" : ""}`}>
                {/* Corner brackets */}
                <span className="corner tl" aria-hidden="true" />
                <span className="corner br" aria-hidden="true" />

                {/* Nagłówek karty */}
                <div className="exp__top">
                    <h2 className="exp__where">
                        <FaBuilding />
                        <span
                            id={titleId}
                            dangerouslySetInnerHTML={{
                                __html: t(`experience.jobs.${key}.where`)
                            }}
                        />
                    </h2>
                    <div className="exp__meta">
                        <span className="exp__meta-item">
                            <FaCalendarAlt />
                            {t(`experience.jobs.${key}.date`)}
                        </span>
                        <span className="exp__meta-item">
                            <FaMapMarkerAlt />
                            {t(`experience.jobs.${key}.loc`)}
                        </span>
                    </div>
                    {collapsible && (
                        <button
                            type="button"
                            className="exp__toggle"
                            aria-expanded={expanded}
                            aria-controls={detailsId}
                            aria-labelledby={titleId}
                            onClick={() => setExpanded(!expanded)}
                        >
                            <FaChevronDown aria-hidden="true" />
                        </button>
                    )}
                </div>

                <div id={detailsId} hidden={collapsed}>
                    {/* Bullet points */}
                    <ul className="exp__bullets">
                        {Array.from({ length: bulletCount }, (_, i) => (
                            <li key={i}>
                                {t(`experience.jobs.${key}.bullets.${i}`)
                                    .split('\n')
                                    .map((line, idx) => (
                                        <React.Fragment key={idx}>
                                            {line}
                                            <br />
                                        </React.Fragment>
                                    ))}
                            </li>
                        ))}
                    </ul>

                    {/* Tagi */}
                    {tags.length > 0 && (
                        <div className="exp__tags">
                            {tags.map((tag) => {
                                const Icon = TAG_ICONS[tag];
                                return (
                                    <span key={tag} className="tag">
                                        <Icon aria-hidden="true" />
                                        {t(`experience.jobs.${key}.tags.${tag}`)}
                                    </span>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </li>
    );
};

const Experience = () => {
    const { t } = useTranslation();
    const isPhone = useMediaQuery(PHONE_QUERY);

    return (
        <section id="experience" className="exp">
            <div className="exp__container">

                {/* Header */}
                <header className="exp__header">
                    <ParticleIcon
                        className="exp-icon"
                        label={t('experience.animateIconAria')}
                        nodes={NODE_POINTS}
                        icon={experienceIcon}
                        glow={experienceGlow}
                        models={ICON_MODELS}
                    />

                    <div className="sec-head-area">
                        <SectionTitle
                            num="04"
                            title={t("experience.title")}
                            sub={t("experience.sub")}
                        />
                    </div>

                </header>

                {/* Timeline */}
                <ol className="exp__timeline">
                    {JOBS.map((job, index) => (
                        <JobItem key={job.key} job={job} collapsible={isPhone && index >= RECENT_JOBS} />
                    ))}
                </ol>

            </div>
        </section>
    );
};

export default Experience;
