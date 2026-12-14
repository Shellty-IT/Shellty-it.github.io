import React, { useMemo, useState, useEffect, useCallback, memo } from 'react';
import { FaExternalLinkAlt, FaKey, FaCopy, FaCheck, FaPlay, FaDownload, FaGithub } from 'react-icons/fa';

export const projectPath = (project) => `/portfolio/${project.slug}/`;

const ProjectReveal = ({ children }) => {
    const [phase, setPhase] = useState('loading');

    useEffect(() => {
        if (phase !== 'decoding') return undefined;
        const timer = setTimeout(() => setPhase('done'), 700);
        return () => clearTimeout(timer);
    }, [phase]);

    const reveal = useCallback(() => setPhase('decoding'), []);

    return (
        <div className="project-img-reveal" data-phase={phase}>
            <div className="project-img-placeholder" aria-hidden="true">
                <div className="project-img-placeholder__scanline" />
                <div className="project-img-placeholder__grid" aria-hidden="true" />
                <span className="project-img-placeholder__label">LOADING...</span>
            </div>

            {children(reveal)}

            <div className="project-img-glitch" aria-hidden="true" />
        </div>
    );
};

const ProjectImage = memo(({ src, alt, loading = 'lazy' }) => (
    <ProjectReveal>
        {(reveal) => (
            <img
                src={src}
                alt={alt}
                className="project-image"
                loading={loading}
                decoding="async"
                width="1280"
                height="720"
                onLoad={reveal}
            />
        )}
    </ProjectReveal>
));

const VideoWithPoster = ({ src, poster, overlay, alt, onReady, onError }) => {
    const videoRef = React.useRef(null);

    useEffect(() => {
        const video = videoRef.current;
        const play = () => {
            if (!video.hasAttribute('src')) video.src = src;
            video.play().catch((error) => {
                if (error.name !== 'AbortError') onError();
            });
        };

        if (typeof IntersectionObserver === 'undefined') {
            play();
            return () => video.pause();
        }

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) play();
            else video.pause();
        });
        observer.observe(video);
        return () => {
            observer.disconnect();
            video.pause();
        };
    }, [src, onError]);

    useEffect(() => {
        if (overlay) return undefined;
        const image = new Image();
        image.onload = onReady;
        image.src = poster;
        return () => { image.onload = null; };
    }, [poster, overlay, onReady]);

    const video = (
        <video
            ref={videoRef}
            className={overlay ? 'project-light-overlay' : 'project-image'}
            poster={overlay ? undefined : poster}
            preload="none"
            muted
            loop
            playsInline
            aria-hidden="true"
            onError={onError}
        />
    );

    if (!overlay) return video;

    return (
        <div className="project-image">
            <img src={poster} alt={alt} onLoad={onReady} />
            {video}
        </div>
    );
};

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

const ProjectVideoCover = ({ src, poster, overlay, alt, loading }) => {
    const [reducedMotion, setReducedMotion] = useState(
        () => window.matchMedia?.(reducedMotionQuery).matches ?? false
    );
    const [failed, setFailed] = useState(false);
    const handleError = useCallback(() => setFailed(true), []);

    useEffect(() => {
        const preference = window.matchMedia?.(reducedMotionQuery);
        const handleChange = (event) => setReducedMotion(event.matches);
        preference?.addEventListener('change', handleChange);
        return () => preference?.removeEventListener('change', handleChange);
    }, []);

    if (reducedMotion || navigator.connection?.saveData || failed) return <ProjectImage src={poster} alt={alt} loading={loading} />;

    return (
        <ProjectReveal>
            {(reveal) => (
                <VideoWithPoster
                    src={src}
                    poster={poster}
                    overlay={overlay}
                    alt={alt}
                    onReady={reveal}
                    onError={handleError}
                />
            )}
        </ProjectReveal>
    );
};

export const ProjectCover = ({ project, alt, loading }) => {
    const src = project.lightOverlay || project.coverVideo;
    if (!src) return <ProjectImage src={project.image} alt={alt} loading={loading} />;

    return (
        <ProjectVideoCover
            key={src}
            src={src}
            poster={project.image}
            overlay={Boolean(project.lightOverlay)}
            alt={alt}
            loading={loading}
        />
    );
};

const CopyButton = memo(({ text, label }) => {
    const [copied, setCopied] = useState(false);
    const copiedTimerRef = React.useRef(null);

    useEffect(() => {
        return () => {
            if (copiedTimerRef.current) {
                clearTimeout(copiedTimerRef.current);
                copiedTimerRef.current = null;
            }
        };
    }, []);

    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.cssText = 'position:fixed;opacity:0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
        }
        setCopied(true);
        if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = setTimeout(() => {
            setCopied(false);
            copiedTimerRef.current = null;
        }, 2000);
    }, [text]);

    return (
        <button
            className={`copy-btn${copied ? ' copied' : ''}`}
            onClick={handleCopy}
            aria-label={label}
            title={label}
            type="button"
        >
            {copied ? <FaCheck /> : <FaCopy />}
        </button>
    );
});

export const TestAccountBox = memo(({ account, t }) => {
    if (!account?.fields?.length) return null;

    return (
        <div className="test-account" role="region" aria-label={t('portfolio.testAccount.title')}>
            <div className="test-account-header">
                <FaKey className="test-account-icon" />
                <span>{t('portfolio.testAccount.title')}</span>
            </div>
            <p className="test-account-note">
                {account.noteKey ? t(account.noteKey) : t('portfolio.testAccount.note')}
            </p>
            <div className="test-account-credentials">
                {account.fields.map(({ labelKey, value }) => (
                    <div className="credential-row" key={labelKey}>
                        <div className="credential-label-container">
                            <span className="credential-label">
                                {t(`portfolio.testAccount.fields.${labelKey}`)}
                            </span>
                        </div>
                        <div className="credential-value-wrapper">
                            <code className="credential-value">{value}</code>
                            <CopyButton
                                text={value}
                                label={t(`portfolio.testAccount.copy.${labelKey}`)}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
});

export const ProjectDescription = memo(({ description }) => {
    const lines = useMemo(() => description.split('\n'), [description]);
    return (
        <p className="project-description" itemProp="description">
            {lines.map((line, i) => (
                <React.Fragment key={i}>
                    {line}
                    {i < lines.length - 1 && <br />}
                </React.Fragment>
            ))}
        </p>
    );
});

export const ProjectActions = ({ project, t, onVideo, showCode = false }) => (
    <div className="project-links">
        {project.demoLink && (
            <a href={project.demoLink} target="_blank" rel="noopener noreferrer" className="project-link project-link--primary">
                <FaExternalLinkAlt aria-hidden="true" /> {t('portfolio.actions.demo')}
            </a>
        )}
        {project.download && (
            <a
                href={project.download.href}
                className={`project-link${project.demoLink ? ' project-link--download' : ' project-link--primary'}`}
                target="_blank"
                rel="noopener noreferrer"
            >
                <FaDownload aria-hidden="true" /> {t(project.download.labelKey)}
            </a>
        )}
        {showCode && project.githubLink && (
            <a href={project.githubLink} target="_blank" rel="noopener noreferrer" className="project-link">
                <FaGithub aria-hidden="true" /> {t('portfolio.actions.code')}
            </a>
        )}
        {project.videoLink && (
            <button
                type="button"
                className="project-link project-link--video"
                onClick={() => onVideo(project.videoLink, project.title)}
            >
                <FaPlay aria-hidden="true" /> {t('portfolio.actions.videoPresentation')}
            </button>
        )}
    </div>
);
