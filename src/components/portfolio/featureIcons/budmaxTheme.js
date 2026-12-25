import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const CustomThemeIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="5" y="7" width="86" height="82" rx="9" />
        <path className="feature-icon__shape" d="M5 62h86v18a9 9 0 0 1-9 9H14a9 9 0 0 1-9-9z" />
        <path className="feature-icon__line" d="M5 22h86M5 75.5h86M34 62v13.5M63 62v13.5M20 75.5V89M48 75.5V89M77 75.5V89" />
        <path className="feature-icon__dots" d="M14 14.5h.01M23 14.5h.01" />
        <circle className="feature-icon__glow" cx="48" cy="42" r="40" />
        <rect className="feature-icon__accent" x="19" y="29" width="58" height="26" rx="6" />
        <path className="feature-icon__accent-letters" d="M34.5 36l-6.5 6 6.5 6M61.5 36l6.5 6-6.5 6M50.5 35.5l-5 13" />
    </FeatureIcon>
);

export const FieldEditorIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="6" y="6" width="80" height="82" rx="9" />
        <path className="feature-icon__line" d="M18 18h16M18 45h22" />
        <rect className="feature-icon__shape" x="17" y="25" width="58" height="11" rx="3" />
        <rect className="feature-icon__gap" x="17" y="52" width="58" height="21" rx="5" />
        <circle className="feature-icon__glow" cx="46" cy="62" r="40" />
        <rect className="feature-icon__accent" x="17" y="52" width="58" height="21" rx="5" />
        <path className="feature-icon__accent-dots" d="M27 58.5v8M35 62.5h13" />
        <path className="feature-icon__gap" d="M62 62l30 11-13 5-5 13z" />
        <path className="feature-icon__body" d="M62 62l30 11-13 5-5 13z" />
    </FeatureIcon>
);

export const RocketDeployIcon = () => (
    <FeatureIcon>
        <g transform="rotate(45 48 48)">
        <path className="feature-icon__shape" d="M29 41L14 57v18l15-8zM67 41l15 16v18l-15-8z" />
        <circle className="feature-icon__glow" cx="48" cy="30" r="34" />
        <path className="feature-icon__accent" d="M38 62h20c1 13-4 23-10 33-6-10-11-20-10-33z" />
        <path className="feature-icon__body" d="M48-11c14 12 19 27 19 43v28H29V32c0-16 5-31 19-43z" />
        <path className="feature-icon__line" d="M39 50h18" />
        <circle className="feature-icon__accent" cx="48" cy="27" r="11" />
        </g>
    </FeatureIcon>
);
