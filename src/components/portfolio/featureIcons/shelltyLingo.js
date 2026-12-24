import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const CoursePathIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M62 18H30a20 20 0 0 0 0 40h36a8 8 0 0 1 0 16H20v12h46a20 20 0 0 0 0-40H30a8 8 0 0 1 0-16h32z" />
        <path className="feature-icon__shape" d="M6 80a12 12 0 1 1 24 0a12 12 0 1 1-24 0zM36 52a12 12 0 1 1 24 0a12 12 0 1 1-24 0z" />
        <path className="feature-icon__line" d="M12.5 80l4 4 7.5-8M42.5 52l4 4 7.5-8" />
        <path className="feature-icon__letters" d="M65 40V5" />
        <circle className="feature-icon__glow" cx="78" cy="16" r="30" />
        <path className="feature-icon__accent" d="M65 5h25a2 2 0 0 1 1.6 3.2L85.5 16l6.1 7.8A2 2 0 0 1 90 27H65z" />
    </FeatureIcon>
);

export const SpacedRepetitionIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__line" d="M89 48A41 41 0 1 1 74.5 16.7M63.5 16.2l11 .5-2.2-10.8" />
        <rect className="feature-icon__body" x="37" y="26" width="37" height="30" rx="6" />
        <rect className="feature-icon__gap" x="22" y="37" width="42" height="34" rx="6" />
        <circle className="feature-icon__glow" cx="43" cy="54" r="34" />
        <rect className="feature-icon__accent" x="22" y="37" width="42" height="34" rx="6" />
        <path className="feature-icon__accent-dots" d="M35.5 63l7.5-17 7.5 17M38.5 57.5h9" />
    </FeatureIcon>
);

export const ConversationQualityIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M15 6h50a9 9 0 0 1 9 9v26a9 9 0 0 1-9 9H33L19 63V50h-4a9 9 0 0 1-9-9V15a9 9 0 0 1 9-9z" />
        <path className="feature-icon__line" d="M19 20h36M19 33h14" />
        <path className="feature-icon__gap" d="M45 40h38a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8h-2v12L68 80H45a8 8 0 0 1-8-8V48a8 8 0 0 1 8-8z" />
        <circle className="feature-icon__glow" cx="64" cy="60" r="36" />
        <path className="feature-icon__accent" d="M45 40h38a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8h-2v12L68 80H45a8 8 0 0 1-8-8V48a8 8 0 0 1 8-8z" />
        <path className="feature-icon__accent-letters" d="M53 60l8 8 14-15" />
    </FeatureIcon>
);

export const ProductEcosystemIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__line" d="M48 31v10M20 50v-4a5 5 0 0 1 5-5h44a5 5 0 0 1 5 5v4" />
        <rect className="feature-icon__body" x="6" y="50" width="28" height="42" rx="6" />
        <rect className="feature-icon__shape" x="13.5" y="58" width="13" height="15" rx="2.5" />
        <path className="feature-icon__line" d="M17 83.5h6M59 91h20M69 82v9" />
        <rect className="feature-icon__body" x="43" y="50" width="49" height="32" rx="6" />
        <rect className="feature-icon__shape" x="51" y="58" width="14" height="16" rx="2.5" />
        <path className="feature-icon__line" d="M73 61h10M73 71h6" />
        <circle className="feature-icon__glow" cx="48" cy="18" r="32" />
        <rect className="feature-icon__accent" x="28" y="4" width="40" height="28" rx="6" />
        <path className="feature-icon__accent-dots" d="M37 13h.01M37 23h.01M46 13h13M46 23h13" />
    </FeatureIcon>
);
