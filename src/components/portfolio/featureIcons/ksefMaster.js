import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const TaxGatewayIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M48 4l43 21v10H5V25z" />
        <path className="feature-icon__shape" d="M14 40h7a2 2 0 0 1 2 2v28a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-28a2 2 0 0 1 2-2zM75 40h7a2 2 0 0 1 2 2v28a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-28a2 2 0 0 1 2-2z" />
        <rect className="feature-icon__body" x="4" y="76" width="88" height="15" rx="4" />
        <path className="feature-icon__dots" d="M48 23h.01" />
        <circle className="feature-icon__glow" cx="48" cy="56" r="32" />
        <path className="feature-icon__accent-line" d="M39 69V43M31.5 50.5L39 43l7.5 7.5M57 43v26M49.5 61.5L57 69l7.5-7.5" />
    </FeatureIcon>
);

export const QrInvoiceIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M22 4h34l25 25v54a9 9 0 0 1-9 9H22a9 9 0 0 1-9-9V13a9 9 0 0 1 9-9z" />
        <path className="feature-icon__line" d="M56 4v17a8 8 0 0 0 8 8h17M25 22h18M25 34h24M25 45h44M25 57h8M25 69h8M25 81h8" />
        <rect className="feature-icon__gap" x="41" y="51" width="36" height="36" rx="5" />
        <circle className="feature-icon__glow" cx="59" cy="69" r="36" />
        <rect className="feature-icon__accent" x="41" y="51" width="36" height="36" rx="5" />
        <path className="feature-icon__accent-dots" d="M49.5 59.5h5v5h-5zM63.5 59.5h5v5h-5zM49.5 73.5h5v5h-5zM63 73h.01M69 78.5h.01" />
    </FeatureIcon>
);

export const MonorepoIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M14 8h22l9 12h37a9 9 0 0 1 9 9v50a9 9 0 0 1-9 9H14a9 9 0 0 1-9-9V17a9 9 0 0 1 9-9z" />
        <circle className="feature-icon__glow" cx="48" cy="55" r="38" />
        <path className="feature-icon__accent-line" d="M29 42v3a10 10 0 0 0 10 10h18a10 10 0 0 0 10-10v-3M48 55v14" />
        <path className="feature-icon__accent" d="M21.5 39a7.5 7.5 0 1 1 15 0a7.5 7.5 0 1 1-15 0zM59.5 39a7.5 7.5 0 1 1 15 0a7.5 7.5 0 1 1-15 0zM40.5 71a7.5 7.5 0 1 1 15 0a7.5 7.5 0 1 1-15 0z" />
    </FeatureIcon>
);

export const LayeredArchitectureIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M48 46l42 21-42 21L6 67z" />
        <path className="feature-icon__gap" d="M48 26l42 21-42 21L6 47z" />
        <path className="feature-icon__body" d="M48 26l42 21-42 21L6 47z" />
        <path className="feature-icon__gap" d="M48 6l42 21-42 21L6 27z" />
        <circle className="feature-icon__glow" cx="48" cy="27" r="46" />
        <path className="feature-icon__accent" d="M48 6l42 21-42 21L6 27z" />
        <path className="feature-icon__accent-letters" d="M37 27l8 6 15-12" />
    </FeatureIcon>
);
