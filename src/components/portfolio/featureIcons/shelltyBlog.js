import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const AdminVoteIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M11 48h74v33a9 9 0 0 1-9 9H20a9 9 0 0 1-9-9z" />
        <path className="feature-icon__shape" d="M20 81a7 7 0 0 1 14 0zM23 66a4 4 0 1 1 8 0a4 4 0 1 1-8 0zM41 81a7 7 0 0 1 14 0zM44 66a4 4 0 1 1 8 0a4 4 0 1 1-8 0zM62 81a7 7 0 0 1 14 0zM65 66a4 4 0 1 1 8 0a4 4 0 1 1-8 0z" />
        <path className="feature-icon__gap" d="M30 3h36a4 4 0 0 1 4 4v37H26V7a4 4 0 0 1 4-4z" />
        <circle className="feature-icon__glow" cx="48" cy="24" r="34" />
        <path className="feature-icon__accent" d="M30 3h36a4 4 0 0 1 4 4v37H26V7a4 4 0 0 1 4-4z" />
        <path className="feature-icon__accent-letters" d="M37 23l8.5 8.5L60 15.5" />
        <rect className="feature-icon__body" x="5" y="41" width="86" height="12" rx="5" />
    </FeatureIcon>
);

export const MvcStructureIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__line" d="M36 40l-5 10M60 40l5 10M43 71h10" />
        <path className="feature-icon__body" d="M23 50l17.3 10v20l-17.3 10-17.3-10v-20zM73 50l17.3 10v20l-17.3 10-17.3-10v-20z" />
        <path className="feature-icon__line" d="M16 62l7 16 7-16M78.5 64.5a8 8 0 1 0 0 11" />
        <path className="feature-icon__gap" d="M48 3l18.2 10.5v21l-18.2 10.5-18.2-10.5v-21z" />
        <circle className="feature-icon__glow" cx="48" cy="24" r="34" />
        <path className="feature-icon__accent" d="M48 3l18.2 10.5v21l-18.2 10.5-18.2-10.5v-21z" />
        <path className="feature-icon__accent-letters" d="M39.5 32V17l8.5 9.5 8.5-9.5v15" />
    </FeatureIcon>
);

export const ImageUploadIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="5" y="8" width="86" height="70" rx="9" />
        <path className="feature-icon__shape" d="M13 69l21-27 14 17 10-11 25 21z" />
        <circle className="feature-icon__shape" cx="66" cy="27" r="7.5" />
        <circle className="feature-icon__gap" cx="75" cy="73" r="18" />
        <circle className="feature-icon__glow" cx="75" cy="73" r="34" />
        <circle className="feature-icon__accent" cx="75" cy="73" r="18" />
        <path className="feature-icon__accent-letters" d="M75 82V65M67.5 72l7.5-7.5 7.5 7.5" />
    </FeatureIcon>
);

export const ContainerIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__line" d="M48 2v9M48 11L17 32M48 11l31 21M12 91h72" />
        <rect className="feature-icon__body" x="5" y="32" width="86" height="48" rx="6" />
        <path className="feature-icon__line" d="M17 43v26M28 43v26M39 43v26" />
        <circle className="feature-icon__glow" cx="67" cy="56" r="32" />
        <rect className="feature-icon__accent" x="50" y="40" width="33" height="32" rx="4" />
        <path className="feature-icon__accent-dots" d="M61 48v16M72 48v16" />
    </FeatureIcon>
);
