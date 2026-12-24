import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const AnnouncementIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__shape" d="M14 56h15l5 25a4 4 0 0 1-4 5h-7a4 4 0 0 1-4-3z" />
        <path className="feature-icon__body" d="M25 34H13a9 9 0 0 0-9 9v5a9 9 0 0 0 9 9h12l26 17a3 3 0 0 0 5-2.6V19.6a3 3 0 0 0-5-2.6z" />
        <path className="feature-icon__line" d="M25 34v23" />
        <circle className="feature-icon__glow" cx="77" cy="44" r="30" />
        <path className="feature-icon__accent" d="M77 45c5.2 0 12 7 12 13 0 4-3.5 5.6-6.6 5.1-2.2-.3-3.6-.8-5.4-.8s-3.2.5-5.4.8c-3.1.5-6.6-1.1-6.6-5.1 0-6 6.8-13 12-13zM61.6 41.9a4.1 5.3 -20 1 1 7.7 -2.8a4.1 5.3 -20 1 1 -7.7 2.8zM68.6 31.8a4.1 5.6 -4 1 1 8.2 -0.6a4.1 5.6 -4 1 1 -8.2 0.6zM77.2 31.2a4.1 5.6 4 1 1 8.2 0.6a4.1 5.6 4 1 1 -8.2 -0.6zM84.6 39.1a4.1 5.3 20 1 1 7.7 2.8a4.1 5.3 20 1 1 -7.7 -2.8z" />
    </FeatureIcon>
);

export const AvailabilityCalendarIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="7" y="12" width="82" height="78" rx="9" />
        <path className="feature-icon__line" d="M7 32h82M28 5v14M68 5v14" />
        <path className="feature-icon__shape" d="M19 41h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3zM42 41h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H42a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3zM65 41h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H65a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3zM19 62h12a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V65a3 3 0 0 1 3-3z" />
        <circle className="feature-icon__glow" cx="60" cy="72" r="34" />
        <rect className="feature-icon__accent" x="38" y="61" width="43" height="22" rx="4" />
        <path className="feature-icon__accent-letters" d="M52 72l5.5 5.5L68 66.5" />
    </FeatureIcon>
);
