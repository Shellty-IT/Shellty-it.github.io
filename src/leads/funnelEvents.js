import { recordVisit } from '../analytics/visit';
import { sendEvent } from './leadApi';

const visitUpdates = {
    qualifier_open: () => ['qualifier'],
    qualifier_step: ({ step }) => ['qualifier', { lastStep: step }],
    chat_open: () => ['chat'],
    chat_message: () => ['chat', { asked: true }],
    lead_submitted: ({ source }) => [source, { sent: true }],
};

export function trackEvent(name, data = {}) {
    if (!process.env.REACT_APP_LEAD_API_URL) return;
    if (visitUpdates[name]) recordVisit(...visitUpdates[name](data));
    sendEvent({ name, page: window.location.pathname, data }).catch(() => {});
}
