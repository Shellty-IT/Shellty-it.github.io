import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const BudMaxBuildIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M7 67h82v17H7zM20 50h69v17H20zM39 33h50v17H39z" />
        <path className="feature-icon__line" d="M33 67v17m30-17v17M46 50v17m24-17v17M63 33v17" />
        <circle className="feature-icon__glow" cx="51" cy="27" r="36" />
        <path className="feature-icon__accent-line" d="M12 49 24 31l14-6 13-13h26m-8-7 8 7-8 7" />
    </FeatureIcon>
);

export const BudMaxHouseIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M17 43 48 14l31 29v34H17z" />
        <path className="feature-icon__outline" d="M9 49 48 12l39 37M17 57h62M48 38v39" />
        <circle className="feature-icon__glow" cx="48" cy="54" r="38" />
        <path className="feature-icon__accent" d="M25 42h15v9H25zM55 64h16v13H55z" />
        <path className="feature-icon__line" d="M11 76c-13 13 43 19 68 8m-8-5h11l-4 9" />
    </FeatureIcon>
);

export const BudMaxLanguagesIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M57 40h29a6 6 0 0 1 6 6v27a6 6 0 0 1-6 6h-5v10L68 79H52a6 6 0 0 1-6-6V52" />
        <path className="feature-icon__shape" d="M11 13h46a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H29L15 63V51h-4a6 6 0 0 1-6-6V19a6 6 0 0 1 6-6z" />
        <circle className="feature-icon__glow" cx="48" cy="48" r="40" />
        <path className="feature-icon__accent-line" d="M18 42V23h8a5 5 0 0 1 0 10h-8m19-10v19h12M67 71H56V55h11m-11 8h8m10 8V55l11 16V55" />
    </FeatureIcon>
);

export const BudMaxExportIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="7" y="12" width="82" height="61" rx="8" />
        <path className="feature-icon__line" d="M7 28h82" />
        <path className="feature-icon__dots" d="M17 20h.01M26 20h.01M35 20h.01" />
        <circle className="feature-icon__glow" cx="48" cy="57" r="36" />
        <path className="feature-icon__accent" d="M41 39h14v18h10L48 74 31 57h10z" />
        <path className="feature-icon__outline" d="M22 78v8h52v-8" />
    </FeatureIcon>
);
