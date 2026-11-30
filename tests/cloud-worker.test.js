// Prüft den Cloudflare-Worker mit einer echten SQLite-Datenbank als D1-Ersatz
// und einem simulierten Passkey-Gerät (WebCrypto P-256).
import { describe, expect, it, beforeEach } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { handle } from '../cloud/worker.js';

function fakeD1() {
  const db = new DatabaseSync(':memory:');
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
  });
  return { prepare: (sql) => stmt(sql), batch: async (list) => Promise.all(list.map((s) => s.run())) };
}

const ORIGIN = 'https://mroctogram.github.io';
let env;
let now;
beforeEach(() => { env = { DB: fakeD1() }; now = 1_800_000_000_000; });

async function call(method, path, body, token, origin = ORIGIN) {
  const headers = { Origin: origin };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await handle(new Request('https://save.example.workers.dev' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env, now);
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
}

const b64u = (buf) => Buffer.from(buf).toString('base64url');
const enc = (s) => new TextEncoder().encode(s);
const sha = async (data) => new Uint8Array(await crypto.subtle.digest('SHA-256', data));
const KEY = 'ABCDEFGHJKMNPQRSTVWX0123';
const proof = (c) => c.repeat(64);

function rawToDer(raw) {
  const part = (b) => { let i = 0; while (i < 31 && b[i] === 0) i++; let v = b.slice(i); if (v[0] & 0x80) v = Uint8Array.of(0, ...v); return [0x02, v.length, ...v]; };
  const body = [...part(raw.slice(0, 32)), ...part(raw.slice(32))];
  return Uint8Array.of(0x30, body.length, ...body);
}

/** Ein simuliertes Gerät mit Passkey. */
async function device() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const id = b64u(crypto.getRandomValues(new Uint8Array(16)));
  const authData = async (origin = ORIGIN) => {
    const a = new Uint8Array(37);
    a.set(await sha(enc(new URL(origin).hostname)));
    a[32] = 0x05; // anwesend + verifiziert
    return a;
  };
  return {
    id,
    async create(challenge, origin = ORIGIN) {
      return {
        challenge, id, alg: -7,
        publicKey: b64u(await crypto.subtle.exportKey('spki', pair.publicKey)),
        clientDataJSON: b64u(enc(JSON.stringify({ type: 'webauthn.create', challenge, origin }))),
        authenticatorData: b64u(await authData(origin)),
      };
    },
    async get(challenge, origin = ORIGIN) {
      const client = enc(JSON.stringify({ type: 'webauthn.get', challenge, origin }));
      const auth = await authData(origin);
      const data = new Uint8Array([...auth, ...(await sha(client))]);
      const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, data));
      return { challenge, id, clientDataJSON: b64u(client), authenticatorData: b64u(auth), signature: b64u(rawToDer(raw)) };
    },
  };
}

async function passkeyAccount(name = 'tom') {
  const dev = await device();
  const start = await call('POST', '/v1/passkey/register/start', { name });
  expect(start.status).toBe(200);
  expect(start.body.options.rp.id).toBe('mroctogram.github.io');
  const fin = await call('POST', '/v1/passkey/register/finish', await dev.create(start.body.challenge));
  expect(fin.status).toBe(200);
  return { dev, ...fin.body };
}

describe('Cloud-Worker: anonymer Schlüssel', () => {
  it('speichert, lädt und löscht', async () => {
    expect((await call('GET', '/v1/save/' + KEY)).status).toBe(404);
    expect((await call('PUT', '/v1/save/' + KEY, { data: 'abc', updated: 5 })).status).toBe(200);
    const got = await call('GET', '/v1/save/' + KEY.toLowerCase());
    expect(got.body).toMatchObject({ data: 'abc', updated: 5, server: now });
    expect((await call('DELETE', '/v1/save/' + KEY)).status).toBe(200);
    expect((await call('GET', '/v1/save/' + KEY)).status).toBe(404);
  });
  it('lehnt kurze Schlüssel, zu große und zu häufige Spielstände ab', async () => {
    expect((await call('GET', '/v1/save/ABC')).status).toBe(400);
    expect((await call('PUT', '/v1/save/' + KEY, { data: 'x'.repeat(300 * 1024), updated: 1 })).status).toBe(413);
    await call('PUT', '/v1/save/' + KEY, { data: 'a', updated: 1 });
    now += 5000;
    expect((await call('PUT', '/v1/save/' + KEY, { data: 'b', updated: 2 })).status).toBe(429);
    now += 20000;
    expect((await call('PUT', '/v1/save/' + KEY, { data: 'b', updated: 2 })).status).toBe(200);
  });
});

describe('Cloud-Worker: Passkeys', () => {
  it('legt ein Konto an und meldet sich ohne Namen wieder an', async () => {
    const acc = await passkeyAccount();
    expect(acc.recovery).toMatch(/^[0-9A-Z]{20}$/);
    const start = await call('POST', '/v1/passkey/login/start', {});
    const fin = await call('POST', '/v1/passkey/login/finish', await acc.dev.get(start.body.challenge));
    expect(fin.status).toBe(200);
    expect(fin.body.name).toBe('tom');
    const info = await call('GET', '/v1/account', undefined, fin.body.token);
    expect(info.body).toMatchObject({ name: 'tom', password: false });
    expect(info.body.passkeys).toHaveLength(1);
  });
  it('verweigert falsche Signatur, fremde Herkunft und doppelte Challenge', async () => {
    const acc = await passkeyAccount();
    const other = await device();
    let s = await call('POST', '/v1/passkey/login/start', {});
    const fake = { ...(await other.get(s.body.challenge)), id: acc.dev.id };
    expect((await call('POST', '/v1/passkey/login/finish', fake)).status).toBe(401);
    expect((await call('POST', '/v1/passkey/login/finish', await acc.dev.get(s.body.challenge))).status).toBe(400); // schon verbraucht
    s = await call('POST', '/v1/passkey/login/start', {});
    expect((await call('POST', '/v1/passkey/login/finish', await acc.dev.get(s.body.challenge, 'https://evil.example'))).status).toBe(400);
    expect((await call('POST', '/v1/passkey/login/start', {}, undefined, 'https://evil.example')).status).toBe(403);
  });
  it('vergibt Namen nur einmal und fügt weitere Passkeys hinzu', async () => {
    const acc = await passkeyAccount();
    expect((await call('POST', '/v1/passkey/register/start', { name: 'TOM' })).status).toBe(409);
    const pc = await device();
    const start = await call('POST', '/v1/passkey/register/start', {}, acc.token);
    expect(start.body.options.excludeCredentials).toHaveLength(1);
    expect((await call('POST', '/v1/passkey/register/finish', await pc.create(start.body.challenge))).status).toBe(401); // ohne Sitzung
    const start2 = await call('POST', '/v1/passkey/register/start', {}, acc.token);
    expect((await call('POST', '/v1/passkey/register/finish', await pc.create(start2.body.challenge), acc.token)).status).toBe(200);
    const s = await call('POST', '/v1/passkey/login/start', {});
    expect((await call('POST', '/v1/passkey/login/finish', await pc.get(s.body.challenge))).body.name).toBe('tom');
    // letzter Zugang lässt sich nicht entfernen
    expect((await call('DELETE', '/v1/passkey/' + pc.id, undefined, acc.token)).status).toBe(200);
    expect((await call('DELETE', '/v1/passkey/' + acc.dev.id, undefined, acc.token)).status).toBe(409);
  });
});

describe('Cloud-Worker: Notfall-Passwort und Konto', () => {
  it('Passwort setzen, anmelden, Sperre nach Fehlversuchen', async () => {
    const acc = await passkeyAccount();
    expect((await call('POST', '/v1/account/login', { name: 'tom', proof: proof('a') })).status).toBe(401); // noch kein Passwort
    expect((await call('POST', '/v1/account/password', { proof: proof('a') }, acc.token)).status).toBe(200);
    const ok = await call('POST', '/v1/account/login', { name: 'Tom', proof: proof('a') });
    expect(ok.status).toBe(200);
    for (let i = 0; i < 8; i++) await call('POST', '/v1/account/login', { name: 'tom', proof: proof('b') });
    expect((await call('POST', '/v1/account/login', { name: 'tom', proof: proof('a') })).status).toBe(429);
    now += 16 * 60 * 1000;
    expect((await call('POST', '/v1/account/login', { name: 'tom', proof: proof('a') })).status).toBe(200);
  });
  it('Wiederherstellungscode setzt Passwort neu und beendet alte Sitzungen', async () => {
    const acc = await passkeyAccount();
    const rec = await call('POST', '/v1/account/recover', { name: 'tom', recovery: acc.recovery.toLowerCase().replace(/(.{5})/g, '$1-'), proof: proof('c') });
    expect(rec.status).toBe(200);
    expect(rec.body.recovery).not.toBe(acc.recovery);
    expect((await call('GET', '/v1/account', undefined, acc.token)).status).toBe(401);
    expect((await call('POST', '/v1/account/login', { name: 'tom', proof: proof('c') })).status).toBe(200);
  });
  it('Spielstand im Konto, Abmelden und Konto löschen', async () => {
    const reg = await call('POST', '/v1/account/register', { name: 'anna', proof: proof('d') });
    expect(reg.status).toBe(200);
    const t = reg.body.token;
    expect((await call('GET', '/v1/account/save', undefined, t)).status).toBe(404);
    expect((await call('PUT', '/v1/account/save', { data: 'save1', updated: 9 }, t)).status).toBe(200);
    expect((await call('GET', '/v1/account/save', undefined, t)).body.data).toBe('save1');
    expect((await call('GET', '/v1/account/save')).status).toBe(401);
    expect((await call('POST', '/v1/account/register', { name: 'anna', proof: proof('e') })).status).toBe(409);
    expect((await call('DELETE', '/v1/account', undefined, t)).status).toBe(200);
    expect((await call('POST', '/v1/account/login', { name: 'anna', proof: proof('d') })).status).toBe(401);
    expect((await call('POST', '/v1/account/register', { name: 'anna', proof: proof('e') })).status).toBe(200);
    expect((await call('GET', '/v1/account/save', undefined, (await call('POST', '/v1/account/login', { name: 'anna', proof: proof('e') })).body.token)).status).toBe(404);
  });
});

describe('Cloud-Worker: Konflikte', () => {
  it('überschreibt mit base nur den zuletzt gesehenen Stand', async () => {
    const a = await call('PUT', '/v1/save/' + KEY, { data: 'a', updated: 1 });
    now += 20000;
    expect((await call('PUT', '/v1/save/' + KEY, { data: 'b', updated: 2, base: a.body.server })).status).toBe(200);
    now += 20000;
    const stale = await call('PUT', '/v1/save/' + KEY, { data: 'c', updated: 3, base: a.body.server });
    expect(stale.status).toBe(409);
    expect(stale.body.server).toBe(now - 20000);
  });
});
