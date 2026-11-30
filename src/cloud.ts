// Optionaler Cloud-Speicher: anonym über einen geheimen Schlüssel oder mit Konto (Passkey, Notfall-Passwort).
// Der Spielstand bleibt immer zuerst lokal; die Cloud ist nur eine Kopie, die zwischen Geräten wandert.
import { CLOUD_URL } from './cloud-config';
import { GameState, applyOffline, exportCode, importCode } from './game/engine';
import { debugEnabled, game, notify, replaceGame, saveGame } from './store';

const STATE_KEY = 'orbit-oolong-cloud-v1';
/** Ab so vielen Sekunden Spielzeit seit dem letzten Abgleich gilt der lokale Stand als „eigener Fortschritt“. */
const PLAYED_LIMIT = 30;
const PUSH_EVERY_MS = 2 * 60 * 1000;

export type CloudMode = 'off' | 'key' | 'account';
export interface CloudState {
  mode: CloudMode;
  key?: string;
  token?: string;
  name?: string;
  /** Server-Zeitstempel des zuletzt gesehenen Cloud-Stands. */
  server?: number;
  syncedAt?: number;
  /** Sekunden aktiver Spielzeit seit dem letzten Abgleich. */
  played: number;
  /** Womit `server` zuletzt abgeglichen wurde ('key:…' oder 'account:…'), damit erneutes Anmelden nicht nachfragt. */
  target?: string;
}

export interface Remote { data: string; updated: number; server: number }
export interface SaveSummary { earned: number; journeys: number; achievements: number; saved: number }

export type CloudStatus = 'idle' | 'syncing' | 'ok' | 'error';
export const cloud = {
  status: 'idle' as CloudStatus,
  error: '' as string,
  /** Wartender Konflikt: Cloud-Stand, über den der Spieler entscheiden muss. */
  conflict: null as Remote | null,
  /** Frisch angelegtes Konto: Wiederherstellungscode einmal anzeigen. */
  recovery: '' as string,
  /** Angemeldet über ein anderes Gerät (z. B. Handy per QR-Code): eigenen Passkey vorschlagen. */
  viaHybrid: false,
};

/** Cloud-Stand nur lesen (für die Vorschau im Konfliktfenster). */
export const importRemote = (data: string) => importCode(data);

function urlOverride(): string {
  if (!debugEnabled || typeof location === 'undefined') return '';
  return new URLSearchParams(location.search).get('cloud') ?? '';
}
export const cloudUrl = (urlOverride() || CLOUD_URL).replace(/\/+$/, '');
export const cloudAvailable = () => !!cloudUrl;

function loadState(): CloudState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) return { played: 0, ...JSON.parse(raw) };
  } catch { /* ohne Speicher: Cloud aus */ }
  return { mode: 'off', played: 0 };
}
export const cs: CloudState = loadState();
function persist(): void {
  try { localStorage.setItem(STATE_KEY, JSON.stringify(cs)); } catch { /* egal */ }
}

// ---------- Hilfsfunktionen ----------

const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
/** 25 Zeichen Crockford-Base32 = 125 Bit Zufall. */
export function newKeyString(): string {
  return [...crypto.getRandomValues(new Uint8Array(25))].map((b) => B32[b & 31]).join('');
}
/** Schlüssel aus Eingabe oder Link säubern (Leerzeichen, Bindestriche, O→0, I/L→1). */
export function normalizeKey(input: string): string | null {
  const m = input.match(/sync=([0-9A-Za-z-]+)/);
  const k = (m ? m[1] : input).toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return /^[0-9A-HJKMNP-TV-Z]{20,64}$/.test(k) ? k : null;
}
export const groupKey = (k: string) => k.replace(/(.{5})(?=.)/g, '$1-');
export function shareLink(k: string): string {
  const base = typeof location !== 'undefined' ? location.origin + location.pathname : '';
  return `${base}#sync=${k}`;
}

export function summarize(s: GameState): SaveSummary {
  return { earned: s.journey.lifetimeEarned + s.totalEarned, journeys: s.journey.count, achievements: s.achievements.length, saved: s.lastSaved };
}
/** Ein Stand ohne nennenswerten Fortschritt wird beim Verbinden ohne Rückfrage ersetzt. */
export const isFresh = (s: GameState) => s.journey.count === 0 && s.journey.lifetimeEarned + s.totalEarned < 1000;

/** Welcher Stand ist weiter? 'local' | 'remote'. */
export function recommend(local: SaveSummary, remote: SaveSummary): 'local' | 'remote' {
  if (local.journeys !== remote.journeys) return local.journeys > remote.journeys ? 'local' : 'remote';
  return local.earned >= remote.earned ? 'local' : 'remote';
}

export type SyncPlan = 'push' | 'adopt' | 'conflict' | 'none';
/** Entscheidet nach dem Abruf, was passieren soll. Reine Logik, damit sie testbar ist. */
export function planSync(remote: Remote | null, state: Pick<CloudState, 'server' | 'played'>, localFresh: boolean): SyncPlan {
  if (!remote) return 'push';
  if (state.server !== undefined && remote.server === state.server) return 'push';
  if (localFresh || (state.server !== undefined && state.played < PLAYED_LIMIT)) return 'adopt';
  return 'conflict';
}

export class CloudError extends Error {
  constructor(public code: string, public retry?: number) { super(code); }
}

async function api(method: string, path: string, body?: unknown, opts: { auth?: boolean; keepalive?: boolean } = {}): Promise<any> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.auth && cs.token) headers.Authorization = 'Bearer ' + cs.token;
  let res: Response;
  try {
    res = await fetch(cloudUrl + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), keepalive: opts.keepalive });
  } catch {
    throw new CloudError('network');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new CloudError(data.error || 'server', data.retry);
  return data;
}

const savePath = () => (cs.mode === 'account' ? '/v1/account/save' : `/v1/save/${cs.key}`);
const authed = () => cs.mode === 'account';

// ---------- Abgleich ----------

let busy: Promise<void> | null = null;

function done(server: number): void {
  cs.server = server;
  cs.syncedAt = Date.now();
  cs.played = 0;
  cloud.status = 'ok';
  cloud.error = '';
  persist();
  notify();
}

async function push(base: number | undefined, keepalive = false): Promise<void> {
  saveGame();
  const data = exportCode(game);
  const r = await api('PUT', savePath(), { data, updated: game.lastSaved, base }, { auth: authed(), keepalive: keepalive && data.length < 60000 });
  done(r.server);
}

function adopt(remote: Remote): void {
  const next = importCode(remote.data);
  applyOffline(next, Date.now());
  replaceGame(next);
  cloud.conflict = null;
  done(remote.server);
}

async function fetchRemote(): Promise<Remote | null> {
  try {
    return await api('GET', savePath(), undefined, { auth: authed() });
  } catch (e) {
    if (e instanceof CloudError && e.code === 'empty') return null;
    throw e;
  }
}

function handleError(e: unknown): void {
  const code = e instanceof CloudError ? e.code : 'server';
  if (code === 'no_session') {
    cs.mode = 'off';
    cs.token = undefined;
    persist();
  }
  if (code === 'too_soon') return; // nächster Versuch kommt von allein
  cloud.status = 'error';
  cloud.error = code;
  notify();
}

/** Voller Abgleich: holt den Cloud-Stand und entscheidet. Läuft nie doppelt. */
export function sync(): Promise<void> {
  if (cs.mode === 'off' || !cloudAvailable()) return Promise.resolve();
  if (busy) return busy;
  cloud.status = 'syncing';
  notify();
  busy = (async () => {
    try {
      const remote = await fetchRemote();
      const plan = planSync(remote, cs, isFresh(game));
      if (plan === 'push') {
        try {
          await push(remote ? remote.server : undefined);
        } catch (e) {
          if (e instanceof CloudError && e.code === 'conflict') { cs.server = undefined; cs.played = PLAYED_LIMIT; busy = null; return sync(); }
          throw e;
        }
      } else if (plan === 'adopt' && remote) adopt(remote);
      else if (plan === 'conflict' && remote) {
        cloud.conflict = remote;
        cloud.status = 'idle';
        notify();
      }
    } catch (e) {
      handleError(e);
    } finally {
      busy = null;
    }
  })();
  return busy;
}

/** Entscheidung im Konfliktfenster. */
export async function resolveConflict(choice: 'local' | 'remote'): Promise<void> {
  const remote = cloud.conflict;
  if (!remote) return;
  cloud.conflict = null;
  try {
    if (choice === 'remote') adopt(remote);
    else await push(remote.server);
  } catch (e) {
    handleError(e);
  }
  notify();
}

function connected(): void {
  const target = cs.mode === 'account' ? `account:${cs.name}` : `key:${cs.key}`;
  if (target !== cs.target) {
    cs.server = undefined;
    cs.played = Math.max(cs.played, PLAYED_LIMIT);
    cs.target = target;
  }
  persist();
  void sync();
}

// ---------- Anonymer Schlüssel ----------

export function connectKey(key: string): void {
  cs.mode = 'key';
  cs.key = key;
  cs.token = undefined;
  cs.name = undefined;
  connected();
}
export function disconnect(): void {
  const token = cs.mode === 'account' ? cs.token : undefined;
  // `server`, `target` und `played` bleiben: meldet man sich wieder am selben Ziel an, ist klar, ob sich etwas geändert hat.
  Object.assign(cs, { mode: 'off', key: undefined, token: undefined, name: undefined, syncedAt: undefined });
  cloud.conflict = null;
  cloud.status = 'idle';
  persist();
  notify();
  if (token) void fetch(cloudUrl + '/v1/account/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }).catch(() => undefined);
}
export async function deleteKeyCopy(): Promise<void> {
  if (cs.mode !== 'key' || !cs.key) return;
  await api('DELETE', `/v1/save/${cs.key}`);
  cs.target = undefined;
  disconnect();
}

// ---------- Konto ----------

const b64u = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf instanceof Uint8Array ? buf : new Uint8Array(buf)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

export const passkeySupported = () =>
  typeof window !== 'undefined' && !!window.PublicKeyCredential && typeof navigator.credentials?.create === 'function';

/** Das Passwort verlässt das Gerät nie: daraus wird hier ein Nachweis abgeleitet. */
export async function passwordProof(name: string, password: string): Promise<string> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('orbit-oolong|' + name.trim().toLowerCase()), iterations: 310000 }, base, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const NAME_RE = /^[a-z0-9][a-z0-9_.-]{2,23}$/;
export const cleanName = (n: string) => n.trim().toLowerCase();

const previousKey = () => (cs.mode === 'key' ? cs.key : undefined);

function signedIn(r: { token: string; name: string; recovery?: string }, fromKey?: string, isNew = false): void {
  cs.mode = 'account';
  cs.token = r.token;
  cs.name = r.name;
  cs.key = undefined;
  if (r.recovery) cloud.recovery = r.recovery;
  // Neues Konto aus einem anonymen Schlüssel: der Stand wandert ins Konto, die anonyme Kopie wird entfernt.
  if (isNew && fromKey) void fetch(`${cloudUrl}/v1/save/${fromKey}`, { method: 'DELETE' }).catch(() => undefined);
  connected();
}

function passkeyError(e: unknown): never {
  if (e instanceof CloudError) throw e;
  const name = (e as { name?: string })?.name;
  throw new CloudError(name === 'NotAllowedError' || name === 'AbortError' ? 'passkey_cancel' : name === 'InvalidStateError' ? 'passkey_known' : 'passkey_failed');
}

async function createCredential(options: any): Promise<Record<string, unknown>> {
  const publicKey: PublicKeyCredentialCreationOptions = {
    ...options,
    challenge: unb64u(options.challenge),
    user: { ...options.user, id: unb64u(options.user.id) },
    excludeCredentials: (options.excludeCredentials || []).map((c: { id: string }) => ({ type: 'public-key', id: unb64u(c.id) })),
  };
  let cred: PublicKeyCredential;
  try {
    cred = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential;
  } catch (e) {
    passkeyError(e);
  }
  const res = cred.response as AuthenticatorAttestationResponse;
  const spki = res.getPublicKey?.();
  if (!spki || !res.getAuthenticatorData) throw new CloudError('passkey_old');
  return {
    challenge: options.challenge,
    id: b64u(cred.rawId),
    alg: res.getPublicKeyAlgorithm(),
    publicKey: b64u(spki),
    clientDataJSON: b64u(res.clientDataJSON),
    authenticatorData: b64u(res.getAuthenticatorData()),
  };
}

export async function createAccountPasskey(name: string): Promise<void> {
  const from = previousKey();
  const start = await api('POST', '/v1/passkey/register/start', { name: cleanName(name) });
  const cred = await createCredential(start.options);
  signedIn(await api('POST', '/v1/passkey/register/finish', cred), from, true);
}

export async function addPasskey(): Promise<void> {
  const start = await api('POST', '/v1/passkey/register/start', {}, { auth: true });
  const cred = await createCredential(start.options);
  await api('POST', '/v1/passkey/register/finish', cred, { auth: true });
}

export async function loginPasskey(): Promise<void> {
  const start = await api('POST', '/v1/passkey/login/start', {});
  let cred: PublicKeyCredential;
  try {
    cred = (await navigator.credentials.get({
      publicKey: { challenge: unb64u(start.options.challenge), rpId: start.options.rpId, userVerification: 'preferred', timeout: start.options.timeout },
    })) as PublicKeyCredential;
  } catch (e) {
    passkeyError(e);
  }
  const res = cred.response as AuthenticatorAssertionResponse;
  cloud.viaHybrid = cred.authenticatorAttachment === 'cross-platform';
  signedIn(await api('POST', '/v1/passkey/login/finish', {
    challenge: start.challenge,
    id: b64u(cred.rawId),
    clientDataJSON: b64u(res.clientDataJSON),
    authenticatorData: b64u(res.authenticatorData),
    signature: b64u(res.signature),
  }));
}

export async function createAccountPassword(name: string, password: string): Promise<void> {
  const from = previousKey();
  const n = cleanName(name);
  signedIn(await api('POST', '/v1/account/register', { name: n, proof: await passwordProof(n, password) }), from, true);
}
export async function loginPassword(name: string, password: string): Promise<void> {
  const n = cleanName(name);
  signedIn(await api('POST', '/v1/account/login', { name: n, proof: await passwordProof(n, password) }));
}
export async function recoverAccount(name: string, code: string, password: string): Promise<void> {
  const n = cleanName(name);
  signedIn(await api('POST', '/v1/account/recover', { name: n, recovery: code, proof: await passwordProof(n, password) }));
}
export async function setPassword(password: string): Promise<void> {
  if (!cs.name) return;
  await api('POST', '/v1/account/password', { proof: await passwordProof(cs.name, password) }, { auth: true });
}

export interface AccountInfo { name: string; password: boolean; passkeys: { id: string; created: number; used: number }[] }
export const accountInfo = (): Promise<AccountInfo> => api('GET', '/v1/account', undefined, { auth: true });
export const removePasskey = (id: string) => api('DELETE', `/v1/passkey/${id}`, undefined, { auth: true });
export async function deleteAccount(): Promise<void> {
  await api('DELETE', '/v1/account', undefined, { auth: true });
  cs.token = undefined;
  cs.target = undefined;
  disconnect();
}

// ---------- Automatik ----------

/** Link `#sync=KEY` aus der Adresse lesen und entfernen. */
export function takeSyncLink(): string | null {
  if (typeof location === 'undefined' || !location.hash.includes('sync=')) return null;
  const key = normalizeKey(location.hash);
  history.replaceState(null, '', location.pathname + location.search);
  return key;
}

let started = false;
export function startCloud(): void {
  if (started || !cloudAvailable()) return;
  started = true;
  void sync();
  setInterval(() => {
    // Auch abgemeldet weiterzählen: so geht beim erneuten Anmelden kein lokaler Fortschritt verloren.
    if (document.visibilityState !== 'visible' || (cs.mode === 'off' && !cs.target)) return;
    cs.played += 5;
    if (cs.played % 30 === 0) persist();
  }, 5000);
  setInterval(() => {
    if (cs.mode !== 'off' && document.visibilityState === 'visible' && !cloud.conflict) void sync();
  }, PUSH_EVERY_MS);
  document.addEventListener('visibilitychange', () => {
    if (cs.mode === 'off' || cloud.conflict) return;
    if (document.visibilityState === 'hidden') {
      if (cs.server !== undefined) void push(cs.server, true).catch(() => undefined);
    } else void sync();
  });
}
