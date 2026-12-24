import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const AutopilotIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="24" y="22" width="48" height="60" rx="8" />
        <rect className="feature-icon__gap" x="6" y="34" width="54" height="57" rx="9" />
        <rect className="feature-icon__body" x="6" y="34" width="54" height="57" rx="9" />
        <rect className="feature-icon__shape" x="16" y="44" width="34" height="20" rx="3" />
        <path className="feature-icon__line" d="M16 73.5h34M16 82h18" />
        <path className="feature-icon__gap" d="M93 3L48 21l17 8 7 18z" />
        <circle className="feature-icon__glow" cx="72" cy="24" r="32" />
        <path className="feature-icon__accent" d="M93 3L48 21l17 8 7 18z" />
        <path className="feature-icon__accent-dots" d="M66 28l11-10" />
    </FeatureIcon>
);

export const CreativeStudioIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M13 5h24a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8h-24a8 8 0 0 1-8-8v-24a8 8 0 0 1 8-8zM59 5h24a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8h-24a8 8 0 0 1-8-8v-24a8 8 0 0 1 8-8zM13 51h24a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8h-24a8 8 0 0 1-8-8v-24a8 8 0 0 1 8-8z" />
        <path className="feature-icon__letters" d="M16 16h18M25 16v18" />
        <path className="feature-icon__shape" d="M57 37l9-12 6 7 4-4 9 9z" />
        <path className="feature-icon__dots" d="M78 16h.01" />
        <path className="feature-icon__shape" d="M19 61l16 10-16 10z" />
        <path className="feature-icon__gap" d="M71 49c2.4 14.3 7.7 19.6 22 22-14.3 2.4-19.6 7.7-22 22-2.4-14.3-7.7-19.6-22-22 14.3-2.4 19.6-7.7 22-22z" />
        <circle className="feature-icon__glow" cx="71" cy="71" r="34" />
        <path className="feature-icon__accent" d="M71 49c2.4 14.3 7.7 19.6 22 22-14.3 2.4-19.6 7.7-22 22-2.4-14.3-7.7-19.6-22-22 14.3-2.4 19.6-7.7 22-22z" />
    </FeatureIcon>
);

export const TokenVaultIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__letters" d="M29 42V25a19 19 0 0 1 38 0v17" />
        <rect className="feature-icon__body" x="12" y="41" width="72" height="51" rx="10" />
        <circle className="feature-icon__glow" cx="48" cy="66" r="38" />
        <circle className="feature-icon__accent" cx="48" cy="66.5" r="17" />
        <path className="feature-icon__accent-letters" d="M45.5 61.5a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1-5 0zM48 64v10" />
    </FeatureIcon>
);

export const InstallableAppIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="16" y="3" width="54" height="90" rx="10" />
        <path className="feature-icon__shape" d="M29 14h7a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4zM50 14h7a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4zM29 36h7a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z" />
        <path className="feature-icon__line" d="M36 84h14" />
        <rect className="feature-icon__gap" x="45" y="35" width="46" height="42" rx="9" />
        <circle className="feature-icon__glow" cx="68" cy="56" r="38" />
        <rect className="feature-icon__accent" x="45" y="35" width="46" height="42" rx="9" />
        <path className="feature-icon__accent-letters" d="M68 43v14M61 50.5l7 7 7-7M58 67.5h20" />
    </FeatureIcon>
);
