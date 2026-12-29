import { loadLeadSession, updateLeadSession } from './leadSession';
import { getTurnstileToken } from './turnstile';

const API_URL = process.env.REACT_APP_LEAD_API_URL;
const TURNSTILE_SITE_KEY = process.env.REACT_APP_TURNSTILE_SITEKEY;
const SESSION_REFRESH_MARGIN_MS = 60 * 1000;

export class LeadApiError extends Error {
    constructor(status, code) {
        super(code || `HTTP ${status}`);
        this.status = status;
        this.code = code;
    }
}

async function post(path, body, token) {
    if (!API_URL) throw new LeadApiError(0, 'not_configured');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${API_URL}${path}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new LeadApiError(response.status, data.error);
    return data;
}

function createSession(storageKey, open) {
    let pending = null;

    const savedToken = () => {
        const saved = loadLeadSession()[storageKey];
        return saved && Date.parse(saved.expiresAt) - Date.now() > SESSION_REFRESH_MARGIN_MS ? saved.token : null;
    };

    const token = async (challengeHost) => {
        const saved = savedToken();
        if (saved) return saved;
        pending ??= open(challengeHost)
            .then((session) => {
                updateLeadSession({ [storageKey]: session });
                return session.token;
            })
            .finally(() => {
                pending = null;
            });
        return pending;
    };

    const postWithToken = async (path, body, challengeHost) => {
        try {
            return await post(path, body, await token(challengeHost));
        } catch (error) {
            if (!(error instanceof LeadApiError) || error.status !== 401) throw error;
            updateLeadSession({ [storageKey]: null });
            return post(path, body, await token(challengeHost));
        }
    };

    return { savedToken, post: postWithToken };
}

const chatSession = createSession('apiSession', async (challengeHost) => {
    if (!API_URL || !TURNSTILE_SITE_KEY) throw new LeadApiError(0, 'not_configured');
    return post('/session', { turnstileToken: await getTurnstileToken(TURNSTILE_SITE_KEY, challengeHost) });
});
const submissionSession = createSession('submissionSession', () => post('/lead/session', {}));

export function submitLead(lead) {
    return submissionSession.post('/lead', lead);
}

export function canAddLeadNote() {
    return Boolean(submissionSession.savedToken());
}

export function isLeadNoteUnavailable(error) {
    return error instanceof LeadApiError && (error.status === 401 || error.status === 404);
}

export function submitLeadNote(note) {
    const token = submissionSession.savedToken();
    if (!token) return Promise.reject(new LeadApiError(401, 'invalid_session'));
    return post('/lead/note', { note }, token);
}

export function sendEvent({ name, page, data }) {
    const token = chatSession.savedToken();
    return token ? post('/event', { name, page, data }, token) : Promise.resolve();
}

export function sendChatMessage({ messages, lang, page, context, challengeHost }) {
    return chatSession.post('/chat', { messages, lang, page, ...(context && { context }) }, challengeHost);
}
