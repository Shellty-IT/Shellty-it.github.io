import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const IngredientPotIcon = () => (
    <FeatureIcon>
        <circle className="feature-icon__shape" cx="26" cy="24" r="11" />
        <path className="feature-icon__line" d="M26 9v4M21 15.5l5-1.5 5 1.5" />
        <path className="feature-icon__shape" d="M44 36c-6-10-1-20 8-26 7 9 6 20-1 26z" />
        <path className="feature-icon__line" d="M50 34l1-13M12 60H10a6 6 0 0 0 0 12h2M84 60h2a6 6 0 0 1 0 12h-2" />
        <path className="feature-icon__body" d="M12 48h72v24a17 17 0 0 1-17 17H29a17 17 0 0 1-17-17z" />
        <circle className="feature-icon__glow" cx="72" cy="26" r="28" />
        <path className="feature-icon__accent" d="M83 13c5 4 5 10 1 14L62 41l8-26c2-6 9-6 13-2z" />
        <path className="feature-icon__line" d="M82 12l5-7M85 16l8-2" />
        <rect className="feature-icon__body" x="5" y="41" width="86" height="12" rx="5" />
    </FeatureIcon>
);

export const CookingTimerIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__line" d="M39 4h18M48 4v11M77 20l6-6M4 34a48 48 0 0 1 9-14" />
        <circle className="feature-icon__body" cx="48" cy="54" r="38" />
        <path className="feature-icon__line" d="M48 22v5M20 54h-4M80 54h-4M48 81v5" />
        <circle className="feature-icon__glow" cx="56" cy="48" r="34" />
        <path className="feature-icon__accent" d="M48 30a24 24 0 0 1 20.8 36L48 54z" />
        <path className="feature-icon__dots" d="M48 54h.01" />
    </FeatureIcon>
);

export const OfflinePhoneIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="6" y="3" width="56" height="90" rx="10" />
        <rect className="feature-icon__shape" x="16" y="14" width="36" height="20" rx="4" />
        <path className="feature-icon__line" d="M16 45h18M16 56h14M16 67h14M27 84h14" />
        <circle className="feature-icon__gap" cx="67" cy="61" r="25" />
        <circle className="feature-icon__glow" cx="67" cy="61" r="42" />
        <circle className="feature-icon__accent" cx="67" cy="61" r="25" />
        <path className="feature-icon__accent-detail" d="M46.5 59A26 26 0 0 1 52.3 53.6M62.5 49.4A26 26 0 0 1 87.5 59M53.2 64.2A17.5 17.5 0 0 1 58.5 59.7M71.1 58A17.5 17.5 0 0 1 80.8 64.2M59.9 69.5A9 9 0 0 1 65.1 66.2M67 75h.01M53 47l28 28" />
    </FeatureIcon>
);
