import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const RequestShieldIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M57 4l34 12v26c0 22-13 38-34 48-21-10-34-26-34-48V16z" />
        <path className="feature-icon__shape" d="M46.5 29h23a3.5 3.5 0 0 1 3.5 3.5v7a3.5 3.5 0 0 1-3.5 3.5h-23a3.5 3.5 0 0 1-3.5-3.5v-7a3.5 3.5 0 0 1 3.5-3.5zM46.5 50h23a3.5 3.5 0 0 1 3.5 3.5v7a3.5 3.5 0 0 1-3.5 3.5h-23a3.5 3.5 0 0 1-3.5-3.5v-7a3.5 3.5 0 0 1 3.5-3.5z" />
        <path className="feature-icon__dots" d="M51 36h.01M51 57h.01" />
        <path className="feature-icon__line" d="M60 36h6M60 57h6M3 24l9 6M3 72l9-6" />
        <circle className="feature-icon__gap" cx="24" cy="48" r="15" />
        <circle className="feature-icon__glow" cx="24" cy="48" r="30" />
        <circle className="feature-icon__accent" cx="24" cy="48" r="15" />
        <path className="feature-icon__accent-letters" d="M18.5 42.5l11 11M29.5 42.5l-11 11" />
    </FeatureIcon>
);

export const WorkingHoursIcon = () => (
    <FeatureIcon>
        <circle className="feature-icon__body" cx="48" cy="48" r="43" />
        <path className="feature-icon__dots" d="M48 12.4h.01M65.8 17.2h.01M78.8 30.2h.01M83.6 48h.01M78.8 65.8h.01M65.8 78.8h.01M48 83.6h.01M30.2 78.8h.01M17.2 65.8h.01M12.4 48h.01M17.2 30.2h.01M30.2 17.2h.01" />
        <circle className="feature-icon__glow" cx="48" cy="48" r="44" />
        <path className="feature-icon__accent" d="M48 48H19A29 29 0 1 1 62.5 73.1z" />
        <path className="feature-icon__accent-letters" d="M48 29v19l12 7" />
    </FeatureIcon>
);

export const InfrastructureCodeIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__letters" d="M7 12l9 8-9 8" />
        <rect className="feature-icon__body" x="5" y="68" width="86" height="24" rx="7" />
        <path className="feature-icon__dots" d="M17 80h.01M27 80h.01" />
        <path className="feature-icon__line" d="M50 80h29" />
        <path className="feature-icon__body" d="M16 40h26a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4h-26a4 4 0 0 1-4-4v-16a4 4 0 0 1 4-4zM54 40h26a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4h-26a4 4 0 0 1-4-4v-16a4 4 0 0 1 4-4z" />
        <path className="feature-icon__line" d="M23.5 47v10M34.5 47v10M61.5 47v10M72.5 47v10" />
        <rect className="feature-icon__gap" x="31" y="9" width="34" height="26" rx="4" />
        <circle className="feature-icon__glow" cx="48" cy="22" r="34" />
        <rect className="feature-icon__accent" x="31" y="9" width="34" height="26" rx="4" />
        <path className="feature-icon__accent-dots" d="M42.5 17v10M53.5 17v10" />
    </FeatureIcon>
);

export const AutoDeployIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__line" d="M20 14h56" />
        <path className="feature-icon__shape" d="M6 14a8 8 0 1 1 16 0a8 8 0 1 1-16 0zM74 14a8 8 0 1 1 16 0a8 8 0 1 1-16 0zM40 14a8 8 0 1 1 16 0a8 8 0 1 1-16 0z" />
        <rect className="feature-icon__body" x="8" y="58" width="80" height="33" rx="8" />
        <path className="feature-icon__dots" d="M21 75h.01M32 75h.01" />
        <path className="feature-icon__line" d="M54 75h22" />
        <path className="feature-icon__gap" d="M41 30h14v16h12L48 66 29 46h12z" />
        <circle className="feature-icon__glow" cx="48" cy="48" r="36" />
        <path className="feature-icon__accent" d="M41 30h14v16h12L48 66 29 46h12z" />
    </FeatureIcon>
);
