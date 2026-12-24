import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const LiveBoardIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="4" y="8" width="88" height="76" rx="9" />
        <path className="feature-icon__line" d="M33.5 8v76M62.5 8v76M12 19h13M41.5 19h13M71 19h13" />
        <path className="feature-icon__shape" d="M13 28h11a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3zM13 48h11a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3zM72 28h11a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H72a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3z" />
        <rect className="feature-icon__gap" x="36" y="45" width="35" height="24" rx="5" />
        <circle className="feature-icon__glow" cx="54" cy="57" r="36" />
        <rect className="feature-icon__accent" x="36" y="45" width="35" height="24" rx="5" />
        <path className="feature-icon__accent-dots" d="M45 53.5h17M45 61h8" />
        <path className="feature-icon__gap" d="M63 61l25 9.5-10.5 4L73 85z" />
        <path className="feature-icon__body" d="M63 61l25 9.5-10.5 4L73 85z" />
    </FeatureIcon>
);

export const PushNotificationIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M46 12c-15 0-25 11-25 26v14l-8 13a3 3 0 0 0 2.5 5h61a3 3 0 0 0 2.5-5l-8-13V38c0-15-10-26-25-26z" />
        <path className="feature-icon__line" d="M46 5v7M36 79a10.5 10.5 0 0 0 20 0M7 44c0-11 3-20 9-28" />
        <circle className="feature-icon__gap" cx="73" cy="22" r="16" />
        <circle className="feature-icon__glow" cx="73" cy="22" r="32" />
        <circle className="feature-icon__accent" cx="73" cy="22" r="16" />
        <path className="feature-icon__accent-letters" d="M69 17l5-4v18" />
    </FeatureIcon>
);

export const TokenRotationIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__outline" d="M10.4 34.3A40 40 0 0 1 85.6 34.3M76.1 28.8l9.5 5.5 3.8-10.3M85.6 61.7A40 40 0 0 1 10.4 61.7M19.9 67.2l-9.5-5.5-3.8 10.3" />
        <circle className="feature-icon__glow" cx="48" cy="48" r="40" />
        <path className="feature-icon__accent" d="M42.6 47.2L63.3 26.5Q65 24.7 66.8 26.5L76.3 36Q77.7 37.4 76.3 38.8L74.2 40.9Q72.7 42.3 71.3 40.9L67 36.6Q66.3 35.9 65.6 36.6L63.8 38.4Q63.1 39.1 63.8 39.8L66 42Q67.4 43.4 66 44.8L63.9 46.9Q62.5 48.4 61.1 46.9L58.9 44.7Q58.2 44 57.5 44.7L48.8 53.4A12.5 12.5 0 1 1 42.6 47.2z" />
        <circle className="feature-icon__accent-dots" cx="35.6" cy="60.4" r="2" />
    </FeatureIcon>
);

export const PipelineIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__line" d="M26 48c10 0 5-27 14-27M26 48c10 0 5 27 14 27M58 21c10 0 4 22 12 24M58 75c10 0 4-22 12-24" />
        <path className="feature-icon__body" d="M4 48a11 11 0 1 1 22 0a11 11 0 1 1-22 0zM33.5 20a13.5 13.5 0 1 1 27 0a13.5 13.5 0 1 1-27 0zM33.5 76a13.5 13.5 0 1 1 27 0a13.5 13.5 0 1 1-27 0z" />
        <path className="feature-icon__dots" d="M15 48h.01" />
        <path className="feature-icon__line" d="M41 20l4.5 4.5 8-9M41 76l4.5 4.5 8-9" />
        <circle className="feature-icon__gap" cx="77" cy="48" r="16" />
        <circle className="feature-icon__glow" cx="77" cy="48" r="32" />
        <circle className="feature-icon__accent" cx="77" cy="48" r="16" />
        <path className="feature-icon__accent-letters" d="M77 56V41M70 47l7-7 7 7" />
    </FeatureIcon>
);
