import { updateLeadSession } from './leadSession';
import { getTurnstileToken } from './turnstile';

jest.mock('./turnstile', () => ({ getTurnstileToken: jest.fn() }));

const WORKER = 'https://worker.test';

const lead = {
    name: 'Test',
    email: 'test@example.com',
    source: 'qualifier',
    answers: { service: 'website' },
    consentText: 'Zgoda testowa',
};

const result = (status, data) => ({ status, ok: status >= 200 && status < 300, json: async () => data });
let api;
const originalFetch = global.fetch;
const originalEnvironment = process.env;


beforeEach(() => {
    sessionStorage.clear();
    jest.clearAllMocks();
    global.fetch = jest.fn();

    process.env = { ...originalEnvironment, REACT_APP_LEAD_API_URL: WORKER, REACT_APP_TURNSTILE_SITEKEY: 'test' };
    jest.isolateModules(() => { api = require('./leadApi'); });
});

afterEach(() => {
    global.fetch = originalFetch;

    process.env = originalEnvironment;
});

function saveSession() {
    updateLeadSession({ submissionSession: { token: 'signed', expiresAt: new Date(Date.now() + 600_000).toISOString() } });
}

it.each(['qualifier', 'chat', 'contact'])('sends a %s submission to the Worker', async (source) => {
    saveSession();
    global.fetch.mockResolvedValue(result(201, { ok: true }));
    const submission = { ...lead, source, message: 'Treść zgłoszenia' };
    await expect(api.submitLead(submission)).resolves.toEqual({ ok: true });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, request] = global.fetch.mock.calls[0];
    expect(url).toBe(WORKER + '/lead');
    expect(request.headers.Authorization).toBe('Bearer signed');
    expect(JSON.parse(request.body)).toEqual(submission);
});

it('rejects an unconfirmed submission instead of sending it through another provider', async () => {
    saveSession();
    global.fetch.mockRejectedValueOnce(new TypeError('Connection closed'));
    await expect(api.submitLead(lead)).rejects.toThrow('Connection closed');
    expect(global.fetch).toHaveBeenCalledTimes(1);
});

it('starts a dedicated submission session without running the assistant verification', async () => {
    global.fetch.mockResolvedValueOnce(result(200, { token: 'form', expiresAt: new Date(Date.now() + 600_000).toISOString() }));
    global.fetch.mockResolvedValueOnce(result(201, { ok: true }));
    await api.submitLead(lead);
    expect(getTurnstileToken).not.toHaveBeenCalled();
    expect(global.fetch.mock.calls.map(([url]) => url)).toEqual([WORKER + '/lead/session', WORKER + '/lead']);
    expect(global.fetch.mock.calls[1][1].headers.Authorization).toBe('Bearer form');
});

it('continues to authenticate AI chat sessions through Turnstile', async () => {
    getTurnstileToken.mockResolvedValue('challenge-token');
    global.fetch.mockResolvedValueOnce(result(200, { token: 'signed', expiresAt: new Date(Date.now() + 600_000).toISOString() }));
    global.fetch.mockResolvedValueOnce(result(200, { reply: 'Odpowiedź' }));

    const challengeHost = { current: document.createElement('div') };
    const data = await api.sendChatMessage({
        messages: [{ role: 'user', content: 'Pytanie' }],
        lang: 'pl',
        page: '/',
        context: 'Odpowiedzi formularza',
        challengeHost,
    });
    expect(data.reply).toBe('Odpowiedź');
    expect(getTurnstileToken).toHaveBeenCalledWith('test', challengeHost);
    expect(global.fetch.mock.calls[0][0]).toBe(`${WORKER}/session`);
    expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toEqual({ turnstileToken: 'challenge-token' });
    expect(global.fetch.mock.calls[1][0]).toBe(`${WORKER}/chat`);
    const payload = JSON.parse(global.fetch.mock.calls[1][1].body);
    expect(payload.context).toBe('Odpowiedzi formularza');
    expect(payload).not.toHaveProperty('challengeHost');
});

const freshSession = (token) => result(200, { token, expiresAt: new Date(Date.now() + 600_000).toISOString() });
const sentTokens = () => global.fetch.mock.calls.map(([url, request]) => [url.replace(WORKER, ''), request.headers.Authorization]);

it('renews a rejected submission session once and repeats the submission', async () => {
    saveSession();
    global.fetch
        .mockResolvedValueOnce(result(401, { error: 'invalid_session' }))
        .mockResolvedValueOnce(freshSession('renewed'))
        .mockResolvedValueOnce(result(201, { ok: true }));

    await expect(api.submitLead(lead)).resolves.toEqual({ ok: true });
    expect(sentTokens()).toEqual([
        ['/lead', 'Bearer signed'],
        ['/lead/session', undefined],
        ['/lead', 'Bearer renewed'],
    ]);
});

it('gives up when the renewed session is rejected too', async () => {
    saveSession();
    global.fetch
        .mockResolvedValueOnce(result(401, { error: 'invalid_session' }))
        .mockResolvedValueOnce(freshSession('renewed'))
        .mockResolvedValueOnce(result(401, { error: 'invalid_session' }));

    await expect(api.submitLead(lead)).rejects.toMatchObject({ status: 401 });
    expect(global.fetch).toHaveBeenCalledTimes(3);
});

it('does not repeat a submission rejected for another reason', async () => {
    saveSession();
    global.fetch.mockResolvedValueOnce(result(429, { error: 'rate_limited' }));
    await expect(api.submitLead(lead)).rejects.toMatchObject({ status: 429, code: 'rate_limited' });
    expect(global.fetch).toHaveBeenCalledTimes(1);
});

it('shares one verification between simultaneous chat messages', async () => {
    getTurnstileToken.mockResolvedValue('challenge-token');
    global.fetch.mockImplementation(async (url) => (
        url.endsWith('/session') ? freshSession('chat') : result(200, { reply: 'Odpowiedź' })
    ));
    const message = { messages: [{ role: 'user', content: 'Pytanie' }], lang: 'pl', page: '/' };

    await Promise.all([api.sendChatMessage(message), api.sendChatMessage(message)]);
    expect(getTurnstileToken).toHaveBeenCalledTimes(1);
    expect(sentTokens()).toEqual([
        ['/session', undefined],
        ['/chat', 'Bearer chat'],
        ['/chat', 'Bearer chat'],
    ]);
});
