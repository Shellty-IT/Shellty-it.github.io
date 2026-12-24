import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const PromptGeneratorIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="5" y="11" width="86" height="74" rx="9" />
        <path className="feature-icon__letters" d="M17 25l9 8-9 8" />
        <path className="feature-icon__line" d="M37 33h40" />
        <circle className="feature-icon__glow" cx="46" cy="61" r="42" />
        <path className="feature-icon__accent" d="M21.5 48h21a4.5 4.5 0 0 1 0 9h-21a4.5 4.5 0 0 1 0-9zM57.5 48h17a4.5 4.5 0 0 1 0 9h-17a4.5 4.5 0 0 1 0-9zM21.5 65.5h13a4.5 4.5 0 0 1 0 9h-13a4.5 4.5 0 0 1 0-9z" />
        <path className="feature-icon__accent-line" d="M49 63v14" />
    </FeatureIcon>
);

export const PromptAnalysisIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="8" y="5" width="60" height="80" rx="9" />
        <path className="feature-icon__line" d="M20 20h36M20 33h13M20 46h9M20 59h9M20 72h13" />
        <circle className="feature-icon__gap" cx="60" cy="55" r="21" />
        <path className="feature-icon__letters" d="M77 72l12 12" />
        <circle className="feature-icon__glow" cx="60" cy="55" r="40" />
        <circle className="feature-icon__accent" cx="60" cy="55" r="21" />
        <path className="feature-icon__accent-letters" d="M50.5 55.5l6.5 6.5 13-13.5" />
    </FeatureIcon>
);

export const ImproveModeIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="10" y="4" width="76" height="53" rx="9" />
        <path className="feature-icon__line" d="M22 19h20M22 30.5h12M22 42h20M9 78h78" />
        <path className="feature-icon__shape" d="M64 14c1.8 10.7 5.7 14.6 16.5 16.5-10.8 1.8-14.7 5.7-16.5 16.5-1.8-10.8-5.7-14.7-16.5-16.5 10.8-1.9 14.7-5.8 16.5-16.5z" />
        <path className="feature-icon__shape" d="M4.5 78a4.5 4.5 0 1 1 9 0a4.5 4.5 0 1 1-9 0zM24 78a4.5 4.5 0 1 1 9 0a4.5 4.5 0 1 1-9 0zM43.5 78a4.5 4.5 0 1 1 9 0a4.5 4.5 0 1 1-9 0zM82.5 78a4.5 4.5 0 1 1 9 0a4.5 4.5 0 1 1-9 0z" />
        <circle className="feature-icon__gap" cx="67.5" cy="78" r="10.5" />
        <circle className="feature-icon__glow" cx="67.5" cy="78" r="30" />
        <circle className="feature-icon__accent" cx="67.5" cy="78" r="10.5" />
    </FeatureIcon>
);

export const KnowledgeBaseIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M48 23c-10-8-25-9-42-6v57c17-3 32-2 42 6 10-8 25-9 42-6V17c-17-3-32-2-42 6z" />
        <path className="feature-icon__line" d="M48 23v57M59 37c6-2.4 13-3.2 20-2.8M59 50c6-2.4 13-3.2 20-2.8M59 63c4-1.6 8-2.4 12-2.7" />
        <circle className="feature-icon__glow" cx="28" cy="46" r="38" />
        <path className="feature-icon__accent-line" d="M20 34l16 11.5L20 60" />
        <path className="feature-icon__accent" d="M13 34a7 7 0 1 1 14 0a7 7 0 1 1-14 0zM29 45.5a7 7 0 1 1 14 0a7 7 0 1 1-14 0zM13 60a7 7 0 1 1 14 0a7 7 0 1 1-14 0z" />
    </FeatureIcon>
);
