// Orbit & Oolong – Cloud-Speicher (Cloudflare Worker + D1). Keine E-Mail, keine persönlichen Daten.
//
// Zwei Wege, beide optional:
//  1. Anonym: ein langer, geheimer Schlüssel ist der Zugang.
//       GET    /v1/save/:key            → { data, updated, server }  (404 = noch leer)
//       PUT    /v1/save/:key  { data, updated, base? }   base = zuletzt gesehener server-Wert (409 bei Konflikt)
//       DELETE /v1/save/:key
//  2. Konto mit Passkey (Hauptweg). Discoverable Credentials, Anmeldung ganz ohne Namen.
//       POST   /v1/passkey/register/start  { name }  (ohne Bearer: neues Konto, mit Bearer: weiterer Passkey)
//       POST   /v1/passkey/register/finish { challenge, id, clientDataJSON, authenticatorData, publicKey, alg }
//                                                                 → { token, name, recovery } bzw. { ok }
//       POST   /v1/passkey/login/start                            → { challenge, options }
//       POST   /v1/passkey/login/finish    { challenge, id, clientDataJSON, authenticatorData, signature }
//                                                                 → { token, name }
//       DELETE /v1/passkey/:id                         (Bearer)   entfernt einen Passkey (nicht den letzten Zugang)
//  3. Notfall: Name + Passwort. Das Passwort verlässt das Gerät nie: der Browser leitet daraus
//     mit PBKDF2 (310 000 Runden) einen Nachweis ab, der Server speichert davon nur SHA-256 mit Salz.
//       POST   /v1/account/register { name, proof }               → { token, name, recovery }
//       POST   /v1/account/login    { name, proof }               → { token, name }
//       POST   /v1/account/recover  { name, recovery, proof }     → { token, name, recovery }
//       POST   /v1/account/password { proof }          (Bearer)   setzt oder ändert das Notfall-Passwort
//       GET    /v1/account                             (Bearer)   → { name, password, passkeys: [...] }
//       POST   /v1/account/logout                      (Bearer)
//       DELETE /v1/account                             (Bearer)   löscht Konto, Sitzungen und Spielstand
//       GET    /v1/account/save                        (Bearer)   wie oben
//       PUT    /v1/account/save  { data, updated }     (Bearer)
//  GET /v1/ping → { ok }
//
// Bindung: D1-Datenbank als `DB`. Die Tabellen legt der Worker beim ersten Aufruf selbst an.
// Optional: Variable ORIGINS (kommagetrennt), falls das Spiel unter einer anderen Adresse läuft.

const KEY_RE = /^[0-9A-Z]{20,64}$/; // anonymer Schlüssel: Crockford-Base32, ≥ 100 Bit
const NAME_RE = /^[a-z0-9][a-z0-9_.-]{2,23}$/; // 3–24 Zeichen, ohne Groß/Klein-Unterschied
const HEX64 = /^[0-9a-f]{64}$/;
const MAX_BYTES = 256 * 1024; // ein Spielstand hat typischerweise 5–40 KB
const MIN_GAP_MS = 15 * 1000; // höchstens alle 15 s ein Schreibzugriff pro Spielstand
const MAX_FAILS = 8; // danach ist das Konto kurz gesperrt
const LOCK_MS = 15 * 60 * 1000;
const SESSION_DAYS = 400; // unbenutzte Sitzungen verfallen
const CHALLENGE_MS = 5 * 60 * 1000;
const DEFAULT_ORIGINS = ['https://mroctogram.github.io', 'http://localhost:5173', 'http://localhost:4173'];

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS } });
const fail = (error, status = 400, extra = {}) => json({ error, ...extra }, status);

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (text) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const randomB64 = (bytes) => b64u(crypto.getRandomValues(new Uint8Array(bytes)));
const B64U_RE = /^[A-Za-z0-9_-]+$/;
const randomHex = (bytes) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const randomCode = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => B32[b & 31]).join('');
function sameText(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS saves (k TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL, server INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS users (name TEXT PRIMARY KEY, handle TEXT NOT NULL, salt TEXT, hash TEXT, recovery TEXT NOT NULL, fails INTEGER NOT NULL DEFAULT 0, locked INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, name TEXT NOT NULL, used INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS sessions_name ON sessions(name)',
  'CREATE TABLE IF NOT EXISTS passkeys (id TEXT PRIMARY KEY, name TEXT NOT NULL, spki TEXT NOT NULL, alg INTEGER NOT NULL, created INTEGER NOT NULL, used INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS passkeys_name ON passkeys(name)',
  'CREATE TABLE IF NOT EXISTS challenges (id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT, handle TEXT, expires INTEGER NOT NULL)',
];
const schemaReady = new WeakSet();
async function ensureSchema(db) {
  if (schemaReady.has(db)) return;
  await db.batch(SCHEMA.map((s) => db.prepare(s)));
  schemaReady.add(db);
}

async function readBody(request) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > MAX_BYTES) return { error: fail('too_large', 413) };
  const text = await request.text();
  if (text.length > MAX_BYTES) return { error: fail('too_large', 413) };
  try {
    const body = JSON.parse(text || '{}');
    return { body: body && typeof body === 'object' ? body : {} };
  } catch {
    return { error: fail('bad_json') };
  }
}

// ---------- Spielstände ----------

async function getSave(db, k) {
  const row = await db.prepare('SELECT data, updated, server FROM saves WHERE k = ?').bind(k).first();
  return row ? json({ data: row.data, updated: row.updated, server: row.server }) : fail('empty', 404);
}

async function putSave(db, k, body, now) {
  if (typeof body.data !== 'string' || !body.data || typeof body.updated !== 'number') return fail('bad_body');
  const prev = await db.prepare('SELECT server FROM saves WHERE k = ?').bind(k).first();
  // Optimistische Sperre: wer mit `base` schreibt, überschreibt nur den Stand, den er zuletzt gesehen hat.
  if (prev && typeof body.base === 'number' && body.base !== prev.server) return fail('conflict', 409, { server: prev.server });
  if (prev && now - prev.server < MIN_GAP_MS) return fail('too_soon', 429, { retry: Math.ceil((MIN_GAP_MS - (now - prev.server)) / 1000) });
  await db.prepare('INSERT INTO saves (k, data, updated, server) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET data = excluded.data, updated = excluded.updated, server = excluded.server')
    .bind(k, body.data, Math.floor(body.updated), now).run();
  return json({ ok: true, updated: Math.floor(body.updated), server: now });
}

// ---------- Konten ----------

const userSaveKey = (name) => 'user:' + name;
const cleanName = (n) => (typeof n === 'string' ? n.trim().toLowerCase() : '');

async function newSession(db, name, now) {
  const token = randomHex(32);
  await db.prepare('INSERT INTO sessions (token, name, used) VALUES (?, ?, ?)').bind(await sha(token), name, now).run();
  return token;
}

async function sessionUser(db, request, now) {
  const m = (request.headers.get('Authorization') || '').match(/^Bearer ([0-9a-f]{64})$/);
  if (!m) return null;
  const t = await sha(m[1]);
  const row = await db.prepare('SELECT name, used FROM sessions WHERE token = ?').bind(t).first();
  if (!row) return null;
  if (now - row.used > SESSION_DAYS * 86400000) {
    await db.prepare('DELETE FROM sessions WHERE token = ?').bind(t).run();
    return null;
  }
  if (now - row.used > 3600000) await db.prepare('UPDATE sessions SET used = ? WHERE token = ?').bind(now, t).run();
  return { name: row.name, token: t };
}

async function setSecret(db, name, proof) {
  const salt = randomHex(16);
  return { salt, hash: await sha(salt + ':' + proof) };
}

async function account(request, env, path, now) {
  const db = env.DB;
  const method = request.method;

  if (method === 'POST' && (path === 'register' || path === 'login' || path === 'recover')) {
    const { body, error } = await readBody(request);
    if (error) return error;
    const name = cleanName(body.name);
    if (!NAME_RE.test(name)) return fail('bad_name');
    if (typeof body.proof !== 'string' || !HEX64.test(body.proof)) return fail('bad_proof');

    if (path === 'register') {
      const recovery = randomCode(20);
      const { salt, hash } = await setSecret(db, name, body.proof);
      const r = await db.prepare('INSERT OR IGNORE INTO users (name, handle, salt, hash, recovery, created) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(name, randomB64(16), salt, hash, await sha(recovery), now).run();
      if (!r.meta || r.meta.changes !== 1) return fail('name_taken', 409);
      return json({ token: await newSession(db, name, now), name, recovery });
    }

    const user = await db.prepare('SELECT salt, hash, recovery, fails, locked FROM users WHERE name = ?').bind(name).first();
    if (!user) return fail('wrong_login', 401);
    if (user.locked > now) return fail('locked', 429, { retry: Math.ceil((user.locked - now) / 1000) });

    let ok;
    if (path === 'login') ok = !!user.hash && sameText(await sha(user.salt + ':' + body.proof), user.hash);
    else ok = typeof body.recovery === 'string' && sameText(await sha(body.recovery.toUpperCase().replace(/[^0-9A-Z]/g, '')), user.recovery);
    if (!ok) {
      const fails = user.fails + 1;
      await db.prepare('UPDATE users SET fails = ?, locked = ? WHERE name = ?')
        .bind(fails >= MAX_FAILS ? 0 : fails, fails >= MAX_FAILS ? now + LOCK_MS : 0, name).run();
      return fail(path === 'login' ? 'wrong_login' : 'wrong_recovery', 401);
    }

    if (path === 'recover') {
      const recovery = randomCode(20);
      const { salt, hash } = await setSecret(db, name, body.proof);
      await db.batch([
        db.prepare('UPDATE users SET salt = ?, hash = ?, recovery = ?, fails = 0, locked = 0 WHERE name = ?').bind(salt, hash, await sha(recovery), name),
        db.prepare('DELETE FROM sessions WHERE name = ?').bind(name),
      ]);
      return json({ token: await newSession(db, name, now), name, recovery });
    }
    if (user.fails) await db.prepare('UPDATE users SET fails = 0 WHERE name = ?').bind(name).run();
    return json({ token: await newSession(db, name, now), name });
  }

  const me = await sessionUser(db, request, now);
  if (!me) return fail('no_session', 401);

  if (path === '' && method === 'GET') {
    const u = await db.prepare('SELECT hash FROM users WHERE name = ?').bind(me.name).first();
    if (!u) return fail('no_session', 401);
    const keys = await db.prepare('SELECT id, created, used FROM passkeys WHERE name = ? ORDER BY created').bind(me.name).all();
    return json({ name: me.name, password: !!u.hash, passkeys: keys.results || [] });
  }
  if (path === 'save' && method === 'GET') return getSave(db, userSaveKey(me.name));
  if (path === 'save' && method === 'PUT') {
    const { body, error } = await readBody(request);
    return error || putSave(db, userSaveKey(me.name), body, now);
  }
  if (path === 'logout' && method === 'POST') {
    await db.prepare('DELETE FROM sessions WHERE token = ?').bind(me.token).run();
    return json({ ok: true });
  }
  if (path === 'password' && method === 'POST') {
    const { body, error } = await readBody(request);
    if (error) return error;
    if (typeof body.proof !== 'string' || !HEX64.test(body.proof)) return fail('bad_proof');
    const { salt, hash } = await setSecret(db, me.name, body.proof);
    await db.batch([
      db.prepare('UPDATE users SET salt = ?, hash = ? WHERE name = ?').bind(salt, hash, me.name),
      db.prepare('DELETE FROM sessions WHERE name = ? AND token != ?').bind(me.name, me.token),
    ]);
    return json({ ok: true });
  }
  if (path === '' && method === 'DELETE') {
    await db.batch([
      db.prepare('DELETE FROM saves WHERE k = ?').bind(userSaveKey(me.name)),
      db.prepare('DELETE FROM sessions WHERE name = ?').bind(me.name),
      db.prepare('DELETE FROM passkeys WHERE name = ?').bind(me.name),
      db.prepare('DELETE FROM users WHERE name = ?').bind(me.name),
    ]);
    return json({ ok: true });
  }
  return fail('not_found', 404);
}

// ---------- Passkeys (WebAuthn) ----------

function allowedOrigins(env) {
  return env.ORIGINS ? String(env.ORIGINS).split(',').map((o) => o.trim()).filter(Boolean) : DEFAULT_ORIGINS;
}

async function takeChallenge(db, id, now) {
  if (typeof id !== 'string' || !B64U_RE.test(id)) return null;
  const row = await db.prepare('SELECT kind, name, handle, expires FROM challenges WHERE id = ?').bind(id).first();
  if (!row) return null;
  await db.prepare('DELETE FROM challenges WHERE id = ?').bind(id).run();
  return row.expires > now ? row : null;
}

async function newChallenge(db, kind, name, handle, now) {
  const id = randomB64(32);
  await db.batch([
    db.prepare('DELETE FROM challenges WHERE expires < ?').bind(now),
    db.prepare('INSERT INTO challenges (id, kind, name, handle, expires) VALUES (?, ?, ?, ?, ?)').bind(id, kind, name, handle, now + CHALLENGE_MS),
  ]);
  return id;
}

/** Prüft clientDataJSON und authenticatorData; liefert die Rohdaten für die Signaturprüfung. */
async function checkCeremony(env, body, type, challenge) {
  if (typeof body.clientDataJSON !== 'string' || typeof body.authenticatorData !== 'string') return null;
  const clientRaw = unb64u(body.clientDataJSON);
  const auth = unb64u(body.authenticatorData);
  let client;
  try { client = JSON.parse(new TextDecoder().decode(clientRaw)); } catch { return null; }
  if (client.type !== type || client.challenge !== challenge) return null;
  if (!allowedOrigins(env).includes(client.origin)) return null;
  if (auth.length < 37) return null;
  const rpHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(new URL(client.origin).hostname)));
  for (let i = 0; i < 32; i++) if (auth[i] !== rpHash[i]) return null;
  if (!(auth[32] & 0x01)) return null; // Nutzer war anwesend
  return { clientRaw, auth };
}

/** ECDSA-Signaturen kommen DER-codiert, WebCrypto erwartet r‖s mit je 32 Byte. */
function derToRaw(der) {
  if (der[0] !== 0x30) return null;
  let i = 2;
  if (der[1] & 0x80) i = 2 + (der[1] & 0x7f);
  const out = new Uint8Array(64);
  for (let part = 0; part < 2; part++) {
    if (der[i] !== 0x02) return null;
    let len = der[i + 1];
    let start = i + 2;
    i = start + len;
    while (len > 32 && der[start] === 0) { start++; len--; }
    if (len > 32) return null;
    out.set(der.subarray(start, start + len), part * 32 + 32 - len);
  }
  return out;
}

async function verifySignature(alg, spki, data, sig) {
  if (alg === -7) {
    const key = await crypto.subtle.importKey('spki', spki, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const raw = derToRaw(sig);
    return !!raw && crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, raw, data);
  }
  if (alg === -257) {
    const key = await crypto.subtle.importKey('spki', spki, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, data);
  }
  return false;
}

async function passkey(request, env, path, now) {
  const db = env.DB;
  const method = request.method;
  const rel = path.split('/');

  if (rel[0] && rel[1] === undefined && method === 'DELETE') {
    const me = await sessionUser(db, request, now);
    if (!me) return fail('no_session', 401);
    const u = await db.prepare('SELECT hash FROM users WHERE name = ?').bind(me.name).first();
    const count = await db.prepare('SELECT COUNT(*) AS n FROM passkeys WHERE name = ?').bind(me.name).first();
    if (!u || (!u.hash && count.n <= 1)) return fail('last_login', 409);
    await db.prepare('DELETE FROM passkeys WHERE id = ? AND name = ?').bind(rel[0], me.name).run();
    return json({ ok: true });
  }
  if (method !== 'POST') return fail('method', 405);
  const { body, error } = await readBody(request);
  if (error) return error;
  const origin = request.headers.get('Origin');
  const rpId = origin && allowedOrigins(env).includes(origin) ? new URL(origin).hostname : null;
  if (!rpId) return fail('bad_origin', 403);

  if (path === 'register/start') {
    const me = await sessionUser(db, request, now);
    let name, handle, exclude = [];
    if (me) {
      const u = await db.prepare('SELECT handle FROM users WHERE name = ?').bind(me.name).first();
      if (!u) return fail('no_session', 401);
      name = me.name;
      handle = u.handle;
      exclude = ((await db.prepare('SELECT id FROM passkeys WHERE name = ?').bind(name).all()).results || []).map((r) => ({ type: 'public-key', id: r.id }));
    } else {
      name = cleanName(body.name);
      if (!NAME_RE.test(name)) return fail('bad_name');
      if (await db.prepare('SELECT 1 FROM users WHERE name = ?').bind(name).first()) return fail('name_taken', 409);
      handle = randomB64(16);
    }
    const challenge = await newChallenge(db, me ? 'add' : 'register', name, handle, now);
    return json({
      challenge,
      options: {
        challenge,
        rp: { id: rpId, name: 'Orbit & Oolong' },
        user: { id: handle, name, displayName: name },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'preferred' },
        excludeCredentials: exclude,
        attestation: 'none',
        timeout: CHALLENGE_MS,
      },
    });
  }

  if (path === 'register/finish') {
    const ch = await takeChallenge(db, body.challenge, now);
    if (!ch || (ch.kind !== 'register' && ch.kind !== 'add')) return fail('bad_challenge', 400);
    const adding = ch.kind === 'add';
    if (adding) {
      const me = await sessionUser(db, request, now);
      if (!me || me.name !== ch.name) return fail('no_session', 401);
    }
    const cer = await checkCeremony(env, body, 'webauthn.create', body.challenge);
    if (!cer) return fail('bad_ceremony', 400);
    if (typeof body.id !== 'string' || !B64U_RE.test(body.id) || body.id.length > 1400) return fail('bad_id');
    if (typeof body.publicKey !== 'string' || !B64U_RE.test(body.publicKey) || (body.alg !== -7 && body.alg !== -257)) return fail('bad_key');
    try {
      const spki = unb64u(body.publicKey);
      if (body.alg === -7) await crypto.subtle.importKey('spki', spki, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      else await crypto.subtle.importKey('spki', spki, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    } catch {
      return fail('bad_key');
    }
    if (await db.prepare('SELECT 1 FROM passkeys WHERE id = ?').bind(body.id).first()) return fail('known_key', 409);
    const insertKey = db.prepare('INSERT INTO passkeys (id, name, spki, alg, created, used) VALUES (?, ?, ?, ?, ?, ?)').bind(body.id, ch.name, body.publicKey, body.alg, now, now);
    if (adding) {
      await insertKey.run();
      return json({ ok: true });
    }
    const recovery = randomCode(20);
    const r = await db.prepare('INSERT OR IGNORE INTO users (name, handle, salt, hash, recovery, created) VALUES (?, ?, NULL, NULL, ?, ?)')
      .bind(ch.name, ch.handle, await sha(recovery), now).run();
    if (!r.meta || r.meta.changes !== 1) return fail('name_taken', 409);
    await insertKey.run();
    return json({ token: await newSession(db, ch.name, now), name: ch.name, recovery });
  }

  if (path === 'login/start') {
    const challenge = await newChallenge(db, 'login', null, null, now);
    return json({ challenge, options: { challenge, rpId, userVerification: 'preferred', timeout: CHALLENGE_MS, allowCredentials: [] } });
  }

  if (path === 'login/finish') {
    const ch = await takeChallenge(db, body.challenge, now);
    if (!ch || ch.kind !== 'login') return fail('bad_challenge', 400);
    if (typeof body.id !== 'string' || !B64U_RE.test(body.id) || typeof body.signature !== 'string') return fail('bad_body');
    const key = await db.prepare('SELECT name, spki, alg FROM passkeys WHERE id = ?').bind(body.id).first();
    if (!key) return fail('unknown_key', 401);
    const cer = await checkCeremony(env, body, 'webauthn.get', body.challenge);
    if (!cer) return fail('bad_ceremony', 400);
    const clientHash = new Uint8Array(await crypto.subtle.digest('SHA-256', cer.clientRaw));
    const data = new Uint8Array(cer.auth.length + 32);
    data.set(cer.auth);
    data.set(clientHash, cer.auth.length);
    let ok = false;
    try { ok = await verifySignature(key.alg, unb64u(key.spki), data, unb64u(body.signature)); } catch { ok = false; }
    if (!ok) return fail('bad_signature', 401);
    await db.prepare('UPDATE passkeys SET used = ? WHERE id = ?').bind(now, body.id).run();
    return json({ token: await newSession(db, key.name, now), name: key.name });
  }
  return fail('not_found', 404);
}

// ---------- Einstieg ----------

export async function handle(request, env, now = Date.now()) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  if (path === '/v1/ping') return json({ ok: true });
  await ensureSchema(env.DB);

  const pk = path.match(/^\/v1\/passkey\/(.+)$/);
  if (pk) return passkey(request, env, pk[1], now);

  const acc = path.match(/^\/v1\/account(?:\/([a-z]+))?$/);
  if (acc) return account(request, env, acc[1] || '', now);

  const m = path.match(/^\/v1\/save\/([^/]+)$/);
  if (!m) return fail('not_found', 404);
  const key = m[1].toUpperCase();
  if (!KEY_RE.test(key)) return fail('bad_key');
  const k = 'anon:' + key;
  if (request.method === 'GET') return getSave(env.DB, k);
  if (request.method === 'PUT') {
    const { body, error } = await readBody(request);
    return error || putSave(env.DB, k, body, now);
  }
  if (request.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM saves WHERE k = ?').bind(k).run();
    return json({ ok: true });
  }
  return fail('method', 405);
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (e) {
      return fail('server', 500, { message: String((e && e.message) || e) });
    }
  },
};
