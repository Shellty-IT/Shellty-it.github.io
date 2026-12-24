import React from 'react';
import { FeatureIcon } from './FeatureIcon';

export const RecordingIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__outline" d="M19 41v3a29 29 0 0 0 58 0v-3M48 73v17M33 91h30M6 36v16M90 36v16" />
        <circle className="feature-icon__glow" cx="48" cy="29" r="34" />
        <rect className="feature-icon__accent" x="32" y="3" width="32" height="52" rx="16" />
        <path className="feature-icon__accent-dots" d="M40 25v9M48 18v23M56 25v9" />
    </FeatureIcon>
);

export const TranscriptIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="9" y="6" width="78" height="84" rx="9" />
        <path className="feature-icon__dots" d="M21 21h.01M21 75h.01" />
        <path className="feature-icon__line" d="M33 21h40M33 75h26" />
        <rect className="feature-icon__gap" x="3" y="34" width="90" height="28" rx="7" />
        <circle className="feature-icon__glow" cx="48" cy="48" r="46" />
        <rect className="feature-icon__accent" x="3" y="34" width="90" height="28" rx="7" />
        <path className="feature-icon__accent-dots" d="M15 42.5v11l9-5.5zM38 43.5h42M38 52.5h24" />
    </FeatureIcon>
);

export const MeetingReportIcon = () => (
    <FeatureIcon>
        <rect className="feature-icon__body" x="13" y="9" width="70" height="83" rx="9" />
        <rect className="feature-icon__gap" x="33" y="3" width="30" height="14" rx="5" />
        <rect className="feature-icon__shape" x="33" y="3" width="30" height="14" rx="5" />
        <path className="feature-icon__line" d="M53 34h18M53 44h10M53 65h18M53 75h10" />
        <rect className="feature-icon__shape" x="25" y="61" width="17" height="17" rx="4" />
        <circle className="feature-icon__glow" cx="34" cy="39" r="30" />
        <rect className="feature-icon__accent" x="23" y="28" width="22" height="22" rx="5" />
        <path className="feature-icon__accent-dots" d="M28.5 39l4 4.5 7.5-9" />
    </FeatureIcon>
);

export const AskRecordingIcon = () => (
    <FeatureIcon>
        <path className="feature-icon__body" d="M15 4h54a9 9 0 0 1 9 9v27a9 9 0 0 1-9 9H47L34 61V49H15a9 9 0 0 1-9-9V13a9 9 0 0 1 9-9z" />
        <path className="feature-icon__letters" d="M34.5 19a7.5 7.5 0 1 1 11 6.8c-2.5 1.4-3.5 2.7-3.5 5.2M42 39h.01" />
        <path className="feature-icon__line" d="M7 73v8M16 68v18M25 73v8M71 71v12M80 67v20M89 74v6" />
        <circle className="feature-icon__glow" cx="48" cy="77" r="32" />
        <path className="feature-icon__accent-line" d="M37 67v20M48 60v33M59 66v22" />
    </FeatureIcon>
);
