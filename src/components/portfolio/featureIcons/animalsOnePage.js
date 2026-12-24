import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const AnimalSpeciesIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M16 30c5-1 10 4 11 11s-2 13-7 13-10-4-11-11 2-12 7-13zM36 8c6 0 10 6 10 13s-4 13-9 13-10-6-10-13S31 8 36 8zM60 8c5 0 9 6 9 13s-5 13-10 13-9-6-9-13S54 8 60 8zM80 30c5 1 8 6 7 13s-6 11-11 11-8-6-7-13 6-12 11-11z" />
        <path className="feature-icon__gap" d="M48 42c12 0 28 17 28 31 0 9-8 13-15 12-5-1-8-2-13-2s-8 1-13 2c-7 1-15-3-15-12 0-14 16-31 28-31z" />
        <circle className="feature-icon__glow" cx="48" cy="64" r="38" />
        <path className="feature-icon__accent" d="M48 42c12 0 28 17 28 31 0 9-8 13-15 12-5-1-8-2-13-2s-8 1-13 2c-7 1-15-3-15-12 0-14 16-31 28-31z" />
    </FeatureIcon>
);

export const TriviaPageIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="6" y="4" width="54" height="88" rx="9" />
        <path className="feature-icon__shape" d="M18 14h22a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V17a3 3 0 0 1 3-3z" />
        <path className="feature-icon__line" d="M15 43h22M15 55h22M15 67h26M15 79h18" />
        <path className="feature-icon__gap" d="M70 13a23 23 0 0 1 13 42c-3 2-4 5-4 9H61c0-4-1-7-4-9a23 23 0 0 1 13-42z" />
        <circle className="feature-icon__glow" cx="70" cy="38" r="38" />
        <path className="feature-icon__accent" d="M70 13a23 23 0 0 1 13 42c-3 2-4 5-4 9H61c0-4-1-7-4-9a23 23 0 0 1 13-42z" />
        <path className="feature-icon__accent-letters" d="M63 31.5a7 7 0 1 1 10.5 6c-2.3 1.4-3.5 2.7-3.5 5.5M70 52h.01" />
        <path className="feature-icon__line" d="M64 72h12M67 79.5h6" />
    </FeatureIcon>
);
