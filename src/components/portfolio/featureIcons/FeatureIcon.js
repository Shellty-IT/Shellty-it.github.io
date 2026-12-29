import React from 'react';
import '../styles/FeatureIcons.css';

export const FeatureIconDefs = () => (
    <svg className="feature-icon-defs" width="0" height="0" aria-hidden="true">
        <defs>
            <linearGradient id="feature-icon-edge" gradientUnits="userSpaceOnUse" x1="30" y1="4" x2="58" y2="92">
                <stop offset="0" stopColor="#36c8c2" />
                <stop offset="0.38" stopColor="#00abdf" />
                <stop offset="1" stopColor="#0a5ff3" />
            </linearGradient>
            <linearGradient id="feature-icon-body" gradientUnits="userSpaceOnUse" x1="30" y1="4" x2="58" y2="92">
                <stop offset="0" stopColor="#002b3f" />
                <stop offset="0.55" stopColor="#001a35" />
                <stop offset="1" stopColor="#001032" />
            </linearGradient>
            <linearGradient id="feature-icon-shape" gradientUnits="userSpaceOnUse" x1="30" y1="4" x2="58" y2="92">
                <stop offset="0" stopColor="#004a6b" />
                <stop offset="1" stopColor="#002584" />
            </linearGradient>
            <linearGradient id="feature-icon-accent" x1="0" y1="0" x2="0.35" y2="1">
                <stop offset="0" stopColor="var(--feature-accent-light)" />
                <stop offset="0.45" stopColor="var(--feature-accent)" />
                <stop offset="1" stopColor="var(--feature-accent-deep)" />
            </linearGradient>
            <radialGradient id="feature-icon-glow">
                <stop offset="0" stopColor="var(--feature-accent)" stopOpacity="0.55" />
                <stop offset="0.5" stopColor="var(--feature-accent-deep)" stopOpacity="0.18" />
                <stop offset="1" stopColor="var(--feature-accent-deep)" stopOpacity="0" />
            </radialGradient>
        </defs>
    </svg>
);

export const FeatureIcon = ({ children, className }) => (
    <svg className={className ? `feature-icon ${className}` : 'feature-icon'} viewBox="0 0 96 96" aria-hidden="true">{children}</svg>
);
