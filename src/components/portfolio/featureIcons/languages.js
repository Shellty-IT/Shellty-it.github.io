import React from 'react';
import { FeatureIcon } from './FeatureIcon';

const LanguageSwitchIcon = ({ from, to }) => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="7" y="5" width="54" height="40" rx="8" />
        <path className="feature-icon__letters" d={from} />
        <path className="feature-icon__line" d="M71 11h6a6 6 0 0 1 6 6v13M77.5 25l5.5 5.5 5.5-5.5M25 81h-6a6 6 0 0 1-6-6V62M7.5 67l5.5-5.5 5.5 5.5" />
        <circle className="feature-icon__glow" cx="62" cy="66" r="44" />
        <rect className="feature-icon__gap" x="35" y="45" width="54" height="42" rx="8" />
        <rect className="feature-icon__accent" x="35" y="45" width="54" height="42" rx="8" />
        <path className="feature-icon__accent-letters" d={to} />
    </FeatureIcon>
);

export const PolishEnglishIcon = () => (
    <LanguageSwitchIcon
        from="M19 34V15h7.5a5 5 0 0 1 5 5v1.5a5 5 0 0 1-5 5H19M39 15v19h11"
        to="M57 56H46v20h11M46 66h9.5M66 76V56l12 20V56"
    />
);

export const EnglishThaiIcon = () => (
    <LanguageSwitchIcon
        from="M29 15H18v19h11M18 24.5h9.5M38 34V15l12 19V15"
        to="M53 77V66l-4.5-4.5C49.5 56 55 54 62 54c8 0 13 3.5 13 10v13"
    />
);
