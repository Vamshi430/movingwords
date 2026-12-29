import {createHash} from 'node:crypto';

// Request checks shared by every API route.
// Moving Words runs on your own machine by default (127.0.0.1), and can also be hosted publicly.
// A hosted copy normally has no Sarvam key of its own: each visitor sends their own key with the request.

const KEY_PATTERN = /^[A-Za-z0-9._-]{16,256}$/;

export function parseHosts(value) {
  return String(value || '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
}

export function createGuard({port, publicHosts = [], trustProxy = false}) {
  const local = new Set(['127.0.0.1:' + port, 'localhost:' + port]);
  const hosted = new Set(publicHosts);
  const hostAllowed = (host) => local.has(host) || hosted.has(String(host || '').toLowerCase());
  const originAllowed = (req, host) => {
    const origin = req.headers.origin;
    if (!origin) return true;
    if (origin === 'http://' + host) return true;
    return hosted.has(String(host || '').toLowerCase()) && origin === 'https://' + host;
  };
  const clientIp = (req) => {
    if (trustProxy) {
      const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      if (forwarded) return forwarded;
    }
    return req.socket?.remoteAddress || 'local';
  };
  return {hostAllowed, originAllowed, clientIp, isPublic: (host) => hosted.has(String(host || '').toLowerCase())};
}

// The key a request should use: the visitor's own key if they sent one, otherwise the server's key, if any.
// Keys are never logged or stored by the server.
export function requestKey(req, serverKey) {
  const sent = req.headers['x-sarvam-key'];
  if (sent !== undefined) {
    const key = String(sent).trim();
    if (!KEY_PATTERN.test(key)) return {error: 'invalid'};
    return {key, own: true};
  }
  return serverKey ? {key: serverKey, own: false} : {error: 'missing'};
}

// A short, one-way fingerprint so limits can be applied per key without keeping the key itself.
export function keyFingerprint(key) {
  return createHash('sha256').update(key).digest('hex').slice(0, 16);
}

// Per-client limits: a sliding window of calls per minute, one call in flight per client, and a cap on
// how many calls the whole server runs at once.
export function createLimiter({perMinute, oneAtATime = true, totalConcurrent = Infinity, windowMs = 60_000}) {
  const clients = new Map();
  let running = 0;
  return {
    acquire(id, now = Date.now()) {
      let state = clients.get(id);
      if (!state) clients.set(id, (state = {busy: false, calls: []}));
      while (state.calls.length && state.calls[0] < now - windowMs) state.calls.shift();
      if (oneAtATime && state.busy) return {reason: 'busy'};
      if (state.calls.length >= perMinute) return {reason: 'rate'};
      if (running >= totalConcurrent) return {reason: 'server'};
      state.busy = true;
      state.inFlight = (state.inFlight || 0) + 1;
      state.calls.push(now);
      running++;
      let released = false;
      return {
        release() {
          if (released) return;
          released = true;
          state.inFlight--;
          state.busy = state.inFlight > 0;
          running--;
        },
      };
    },
    get running() {
      return running;
    },
    sweep(now = Date.now()) {
      for (const [id, state] of clients) {
        while (state.calls.length && state.calls[0] < now - windowMs) state.calls.shift();
        if (!state.busy && !state.calls.length) clients.delete(id);
      }
    },
  };
}

export function limiterClientId(req, resolved, guard) {
  return resolved.own ? 'key:' + keyFingerprint(resolved.key) : 'ip:' + (guard ? guard.clientIp(req) : req.socket?.remoteAddress || 'local');
}
