import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const QuoteTemplateIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="14" y="4" width="68" height="88" rx="9" />
        <rect className="feature-icon__shape" x="24" y="14" width="30" height="11" rx="3" />
        <path className="feature-icon__line" d="M64 19.5h8" />
        <path className="feature-icon__shape" d="M27 65h15a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-15a3 3 0 0 1-3-3v-10a3 3 0 0 1 3-3zM54 65h15a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-15a3 3 0 0 1-3-3v-10a3 3 0 0 1 3-3z" />
        <rect className="feature-icon__gap" x="20" y="33" width="56" height="24" rx="5" />
        <circle className="feature-icon__glow" cx="48" cy="45" r="40" />
        <rect className="feature-icon__accent" x="20" y="33" width="56" height="24" rx="5" />
        <path className="feature-icon__accent-dots" d="M30 41h36M30 49.5h20" />
    </FeatureIcon>
);

export const ProfitabilityAnalysisIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="5" y="8" width="86" height="80" rx="9" />
        <path className="feature-icon__shape" d="M18.5 63h11a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5h-11a2.5 2.5 0 0 1-2.5-2.5v-9a2.5 2.5 0 0 1 2.5-2.5zM42.5 56h11a2.5 2.5 0 0 1 2.5 2.5v16a2.5 2.5 0 0 1-2.5 2.5h-11a2.5 2.5 0 0 1-2.5-2.5v-16a2.5 2.5 0 0 1 2.5-2.5zM66.5 24h11a2.5 2.5 0 0 1 2.5 2.5v48a2.5 2.5 0 0 1-2.5 2.5h-11a2.5 2.5 0 0 1-2.5-2.5v-48a2.5 2.5 0 0 1 2.5-2.5z" />
        <circle className="feature-icon__glow" cx="36" cy="33" r="34" />
        <path className="feature-icon__accent" d="M36 12c2.3 13.7 7.3 18.7 21 21-13.7 2.3-18.7 7.3-21 21-2.3-13.7-7.3-18.7-21-21 13.7-2.3 18.7-7.3 21-21z" />
    </FeatureIcon>
);

export const TwoPdfEnginesIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="8" y="4" width="52" height="66" rx="8" />
        <path className="feature-icon__line" d="M19 17h22M19 29h10" />
        <rect className="feature-icon__gap" x="34" y="20" width="52" height="72" rx="8" />
        <rect className="feature-icon__body" x="34" y="20" width="52" height="72" rx="8" />
        <path className="feature-icon__line" d="M46 33h28M46 43h16" />
        <rect className="feature-icon__gap" x="20" y="52" width="72" height="30" rx="7" />
        <circle className="feature-icon__glow" cx="56" cy="67" r="44" />
        <rect className="feature-icon__accent" x="20" y="52" width="72" height="30" rx="7" />
        <path className="feature-icon__accent-dots" d="M31 75V59h5.5a5 5 0 0 1 0 10H31M50 59v16h3a8 8 0 0 0 0-16zM71 75V59h11M71 67.5h9" />
    </FeatureIcon>
);

export const SignatureIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="5" y="14" width="74" height="70" rx="9" />
        <path className="feature-icon__line" d="M17 28h30M17 40h18M17 72h46" />
        <circle className="feature-icon__glow" cx="38" cy="58" r="32" />
        <path className="feature-icon__accent-line" d="M18 63c6-15 14-17 14-9 0 6-7 10-3.5 10 5 0 7.5-12 11.5-12 3 0 0 9.5 4 9.5 3 0 5-3.5 9-3.5" />
        <path className="feature-icon__gap" d="M58 56l3.4-13L82 20a4 4 0 0 1 5.6-.3l3 2.7a4 4 0 0 1 .4 5.6L70.4 51z" />
        <path className="feature-icon__body" d="M58 56l3.4-13L82 20a4 4 0 0 1 5.6-.3l3 2.7a4 4 0 0 1 .4 5.6L70.4 51z" />
        <path className="feature-icon__line" d="M75 27.8l9 8" />
    </FeatureIcon>
);

export const QuoteToInvoiceIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="5" y="5" width="42" height="54" rx="8" />
        <path className="feature-icon__line" d="M16 18h20M16 29h12" />
        <rect className="feature-icon__body" x="49" y="37" width="42" height="54" rx="8" />
        <path className="feature-icon__line" d="M60 80h20M68 69h12" />
        <circle className="feature-icon__gap" cx="48" cy="48" r="16" />
        <circle className="feature-icon__glow" cx="48" cy="48" r="32" />
        <circle className="feature-icon__accent" cx="48" cy="48" r="16" />
        <path className="feature-icon__accent-letters" d="M40.5 48h15M49 41l7 7-7 7" />
    </FeatureIcon>
);
