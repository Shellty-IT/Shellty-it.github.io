import React from 'react';
import './styles/FeatureIcons.css';

const MENU_SLICES = [
    'M69.3 43.1A23.5 23.5 0 0 1 69.3 62.9L54.6 55.4A7 7 0 0 0 54.6 50.6Z',
    'M67.3 66.5A23.5 23.5 0 0 1 50.1 76.4L49.2 59.9A7 7 0 0 0 53.4 57.5Z',
    'M46 76.4A23.5 23.5 0 0 1 28.8 66.5L42.6 57.5A7 7 0 0 0 46.8 59.9Z',
    'M26.7 62.9A23.5 23.5 0 0 1 26.7 43.1L41.4 50.6A7 7 0 0 0 41.4 55.4Z',
    'M28.8 39.5A23.5 23.5 0 0 1 46 29.6L46.8 46.1A7 7 0 0 0 42.6 48.5Z',
];

const LANGUAGE_PLATE = 'M43 45h38a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8H43a8 8 0 0 1-8-8V53a8 8 0 0 1 8-8z';
const SELECTED_SLICE = 'M53.1 15A31 31 0 0 1 78.3 29.6L57.7 42A7 7 0 0 0 52.6 39Z';

export const FeatureIconDefs = () => (
    <svg className="feature-icon-defs" width="0" height="0" aria-hidden="true">
        <defs>
            <linearGradient id="feature-icon-edge" gradientUnits="userSpaceOnUse" x1="30" y1="4" x2="58" y2="92">
                <stop offset="0" stopColor="#7dfbe9" />
                <stop offset="0.38" stopColor="#1fd0ff" />
                <stop offset="1" stopColor="#2b78ff" />
            </linearGradient>
            <linearGradient id="feature-icon-body" gradientUnits="userSpaceOnUse" x1="30" y1="4" x2="58" y2="92">
                <stop offset="0" stopColor="#0a3547" />
                <stop offset="0.55" stopColor="#062039" />
                <stop offset="1" stopColor="#061433" />
            </linearGradient>
            <linearGradient id="feature-icon-shape" gradientUnits="userSpaceOnUse" x1="30" y1="4" x2="58" y2="92">
                <stop offset="0" stopColor="#0d5a78" />
                <stop offset="1" stopColor="#0c2f86" />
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

const FeatureIcon = ({ children }) => (
    <svg className="feature-icon" viewBox="0 0 96 96" aria-hidden="true">{children}</svg>
);

export const PizzaBuilderIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__line" d="M79 85.4A33 7 0 1 1 29.1 77.3M72.8 82.8l7.7 1.8-3 7.2" />
        <path className="feature-icon__body" d="M19.5 35.5C34 23.5 62 23.5 76.5 35.5L51.8 80a4.4 4.4 0 0 1-7.6 0z" />
        <path className="feature-icon__trace" d="M41 49.5l6.5 6.5v5" />
        <path className="feature-icon__shape" d="M36.5 36l6.5 3.8v7.4L36.5 51 30 47.2v-7.4zM47.5 61l5.2 3v6l-5.2 3-5.2-3v-6z" />
        <path className="feature-icon__body" d="M9.5 26C28 5 68 5 86.5 26a5.8 5.8 0 0 1-7.8 8.6C63 20.3 33 20.3 17.3 34.6A5.8 5.8 0 0 1 9.5 26z" />
        <circle className="feature-icon__glow" cx="58" cy="46" r="30" />
        <path className="feature-icon__accent" d="M58 35.5l9.1 5.3v10.4L58 56.5l-9.1-5.3V40.8z" />
        <path className="feature-icon__accent-dots" d="M58 41.5h.01M54.5 48h.01M61.5 48.5h.01" />
    </FeatureIcon>
);

export const IngredientMatchIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M17 14h62a9 9 0 0 1 9 9v36a9 9 0 0 1-9 9H47L30 84V68H17a9 9 0 0 1-9-9V23a9 9 0 0 1 9-9z" />
        <path className="feature-icon__shape" d="M18 55C14 36.5 26 26.5 43 28 45 45.5 35.5 58.5 18 55z" />
        <path className="feature-icon__shape" d="M67.5 33.5c8-2.5 14 2.5 14 10S75 57 67.5 57s-14-6-14-13.5 6-12.5 14-10z" />
        <path className="feature-icon__line" d="M18 55l15.5-16.5M67.5 29v5.5M61.5 36l6-1.5 6 1.5M48.2 40.5v7M44.7 44h7" />
        <path className="feature-icon__gap" d="M80 2c1.3 8 4 10.7 12 12-8 1.3-10.7 4-12 12-1.3-8-4-10.7-12-12 8-1.3 10.7-4 12-12z" />
        <circle className="feature-icon__glow" cx="80" cy="14" r="30" />
        <path className="feature-icon__accent" d="M80-1c1.7 10 4.9 13.2 15 15-10.1 1.8-13.3 5-15 15-1.7-10-4.9-13.2-15-15 10.1-1.8 13.3-5 15-15z" />
    </FeatureIcon>
);

export const PolishEnglishIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M15 5h38a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8H15a8 8 0 0 1-8-8V13a8 8 0 0 1 8-8z" />
        <path className="feature-icon__letters" d="M19 34V15h7.5a5 5 0 0 1 5 5v1.5a5 5 0 0 1-5 5H19M39 15v19h11" />
        <path className="feature-icon__line" d="M71 11h6a6 6 0 0 1 6 6v13M77.5 25l5.5 5.5 5.5-5.5M25 81h-6a6 6 0 0 1-6-6V62M7.5 67l5.5-5.5 5.5 5.5" />
        <circle className="feature-icon__glow" cx="62" cy="66" r="44" />
        <path className="feature-icon__gap" d={LANGUAGE_PLATE} />
        <path className="feature-icon__accent" d={LANGUAGE_PLATE} />
        <path className="feature-icon__accent-letters" d="M57 56H46v20h11M46 66h9.5M66 76V56l12 20V56" />
    </FeatureIcon>
);

export const PizzaMenuIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M27 3h42a9 9 0 0 1 9 9v72a9 9 0 0 1-9 9H27a9 9 0 0 1-9-9V12a9 9 0 0 1 9-9z" />
        {MENU_SLICES.map((slice) => <path key={slice} className="feature-icon__shape" d={slice} />)}
        <path className="feature-icon__dots" d="M64 53h.01M56 66.9h.01M40 66.9h.01M32 53h.01M40 39.1h.01" />
        <path className="feature-icon__line" d="M41 86h14" />
        <circle className="feature-icon__glow" cx="62" cy="28.7" r="30" />
        <path className="feature-icon__gap" d={SELECTED_SLICE} />
        <path className="feature-icon__accent" d={SELECTED_SLICE} />
        <path className="feature-icon__accent-dots" d="M58.5 23.4h.01M68.7 28.7h.01M59.3 33.4h.01" />
    </FeatureIcon>
);
