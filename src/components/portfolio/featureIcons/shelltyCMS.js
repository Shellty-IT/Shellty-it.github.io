import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const QuickLaunchIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M44 24l34 17v34L44 92 10 75V41z" />
        <path className="feature-icon__line" d="M10 41l34 17 34-17M44 58v34M27 32.5l34 17" />
        <path className="feature-icon__gap" d="M50 62C48 40 56 27 70 23V11l23 20-21 18V38c-8 2-13 11-12 24z" />
        <circle className="feature-icon__glow" cx="72" cy="34" r="34" />
        <path className="feature-icon__accent" d="M50 62C48 40 56 27 70 23V11l23 20-21 18V38c-8 2-13 11-12 24z" />
    </FeatureIcon>
);

export const CloudMediaIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M27 62a19 19 0 0 1-1.5-38A25 25 0 0 1 73 22a20 20 0 0 1 0 40z" />
        <path className="feature-icon__line" d="M12 90V74M5.5 80.5L12 74l6.5 6.5M84 74v16M77.5 83.5L84 90l6.5-6.5" />
        <rect className="feature-icon__gap" x="26" y="40" width="44" height="38" rx="7" />
        <circle className="feature-icon__glow" cx="48" cy="58" r="38" />
        <rect className="feature-icon__accent" x="26" y="40" width="44" height="38" rx="7" />
        <path className="feature-icon__accent-dots" d="M33 70l9-12 7 8 5-5 9 9M58.5 50h.01" />
    </FeatureIcon>
);

export const RouteGlobeIcon = () => (
    <FeatureIcon>
        <circle className="feature-icon__body" cx="48" cy="48" r="41" />
        <ellipse className="feature-icon__trace" cx="48" cy="48" rx="19" ry="41" />
        <path className="feature-icon__trace" d="M9 48h78M17 25q31 17 62 0M17 71q31-17 62 0" />
        <circle className="feature-icon__glow" cx="48" cy="48" r="36" />
        <path className="feature-icon__accent-line" d="M22 56Q30 28 49 33T77 46M49 33Q66 44 59 69" />
        <circle className="feature-icon__accent" cx="22" cy="56" r="4" />
        <circle className="feature-icon__accent" cx="49" cy="33" r="5" />
        <circle className="feature-icon__accent" cx="77" cy="46" r="4" />
        <circle className="feature-icon__accent" cx="59" cy="69" r="4" />
    </FeatureIcon>
);

export const SiteAssistantIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="5" y="6" width="82" height="66" rx="9" />
        <path className="feature-icon__line" d="M5 21h82M47 32h28" />
        <path className="feature-icon__dots" d="M14 13.5h.01M23 13.5h.01" />
        <rect className="feature-icon__shape" x="15" y="31" width="20" height="28" rx="3" />
        <path className="feature-icon__gap" d="M47 43h36a8 8 0 0 1 8 8v19a8 8 0 0 1-8 8h-3v13L66 78H47a8 8 0 0 1-8-8V51a8 8 0 0 1 8-8z" />
        <circle className="feature-icon__glow" cx="65" cy="61" r="36" />
        <path className="feature-icon__accent" d="M47 43h36a8 8 0 0 1 8 8v19a8 8 0 0 1-8 8h-3v13L66 78H47a8 8 0 0 1-8-8V51a8 8 0 0 1 8-8z" />
        <path className="feature-icon__accent-letters" d="M53 60.5h.01M65 60.5h.01M77 60.5h.01" />
    </FeatureIcon>
);
