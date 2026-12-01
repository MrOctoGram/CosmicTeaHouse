// Spielzustand, Einstellungen, Speichern und Spielschleife.
import { returnedNews } from './game/expeditions';
import {
  GameEvent, GameState, MusicTrack, applyOffline, deserialize, newGame, serialize, tick,
} from './game/engine';
import { FEST_IDS, FestId, festEnv } from './game/festivals';
import { Lang, detectLang } from './i18n';
import type { NumberFormat } from './i18n/numbers';

const SAVE_KEY = 'orbit-oolong-save-v1';
const SETTINGS_KEY = 'orbit-oolong-settings-v1';

export interface Settings {
  lang: Lang;
  numberFormat: NumberFormat;
  music: number; // 0..1
  sfx: number; // 0..1
  muted: boolean;
  reduceMotion: boolean;
  buyAmount: 1 | 10 | 100 | 'max';
  /** Einmaliger Hinweis, dass entdeckte Rezepte angerichtet werden können. */
  decorHintShown?: boolean;
  /** Gewähltes Musikstück (wird nur gespielt, wenn freigeschaltet). */
  track?: MusicTrack;
  /** Zuletzt gesehene Version, für das automatische Öffnen der Neuigkeiten. */
  seenVersion?: string;
  /** Kurzes Vibrieren in Minispielen (Handy). */
  haptics?: boolean;
  textSize?: 'm' | 'l' | 'xl';
  colorblind?: boolean;
  ambienceVol?: number;
  eggs?: string[];
  /** Eigene Klangschicht je Sektor. */
  sectorSound?: boolean;
  /** Alle Ziele statt nur des wichtigsten zeigen. */
  allGoals?: boolean;
  /** Bildrate für Minispiele und Zähler (0 = nativ, so schnell wie der Bildschirm). */
  fps?: number;
  /** Umgebungsgeräusche im Laden (Kessel, Porzellan, Gäste, Regen). */
  ambience?: boolean;
  /** v1.8: klare Darstellung ohne Papierkorn, Tuscherahmen und Aquarell-Lasur. */
  plainArt?: boolean;
  /** v1.12 Nebenbei: Ruhemodus (Standard an), Fortschritt im Tab-Titel (Standard an), Hinweise (Standard aus), Kompaktansicht. */
  saver?: boolean;
  tabStats?: boolean;
  notifyReady?: boolean;
  /** v1.20: Feste nach Kalender und Wochenereignisse (Standard an). */
  festivals?: boolean;
  compact?: boolean;
  /** v1.20: gesehene Anzahl je Sammlung (für „neu“-Punkte) und schon gezeigte Einführungen. */
  collSeen?: Record<string, number>;
  introsSeen?: string[];
  /** v1.20: Wie oft die Kanne laut denkt (Standard: manchmal). */
  potThoughts?: 'often' | 'some' | 'off';
}

function defaultSettings(): Settings {
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { lang: detectLang(), numberFormat: 'abbr', music: 0.35, sfx: 0.6, muted: false, reduceMotion: reduce, buyAmount: 1 };
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Speicher nicht verfügbar (z. B. privates Fenster): Spiel läuft trotzdem. */
  }
}

function loadSettings(): Settings {
  const raw = safeGet(SETTINGS_KEY);
  if (!raw) return defaultSettings();
  try {
    return { ...defaultSettings(), ...JSON.parse(raw) };
  } catch {
    return defaultSettings();
  }
}

export const settings: Settings = loadSettings();

/** v1.20: Feste an/aus; im Debug-Modus lassen sich Fest und Datum erzwingen (?debug&fest=winter, ?debug&date=2027-08-12). */
export function applyFestSetting(): void {
  festEnv.off = settings.festivals === false;
}
applyFestSetting();
if (typeof location !== 'undefined') {
  const q = new URLSearchParams(location.search);
  if (q.has('debug')) {
    const f = q.get('fest') as FestId | null;
    if (f && FEST_IDS.includes(f)) festEnv.force = f;
    const d = q.get('date');
    const m = d && /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
    if (m) {
      const offset = new Date(+m[1], +m[2] - 1, +m[3], new Date().getHours(), new Date().getMinutes()).getTime() - Date.now();
      festEnv.now = () => Date.now() + offset;
    }
  }
}

export function saveSettings(): void {
  safeSet(SETTINGS_KEY, JSON.stringify(settings));
}

export interface OfflineResult { seconds: number; coins: number; away: number; capped: boolean }

function loadGame(): { state: GameState; offline: OfflineResult } {
  const raw = safeGet(SAVE_KEY);
  if (raw) {
    try {
      const state = deserialize(raw);
      const offline = applyOffline(state, Date.now());
      return { state, offline };
    } catch {
      /* defekter Spielstand: neues Spiel */
    }
  }
  return { state: newGame(), offline: { seconds: 0, coins: 0, away: 0, capped: false } };
}

const loaded = loadGame();
export let game: GameState = loaded.state;
export const initialOffline = loaded.offline;

export function replaceGame(next: GameState): void {
  game = next;
  saveGame();
  notify();
}

export function saveGame(): void {
  game.lastSaved = Date.now();
  safeSet(SAVE_KEY, serialize(game));
}

// ---------- Debug ----------

export const debugEnabled = typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');
export const debug = { speed: 1 };

// ---------- Abonnenten ----------

type Listener = () => void;
const listeners = new Set<Listener>();
export function subscribe(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function notify(): void {
  listeners.forEach((fn) => fn());
}

type EventListener = (e: GameEvent) => void;
const eventListeners = new Set<EventListener>();
export function onGameEvent(fn: EventListener): () => void {
  eventListeners.add(fn);
  return () => eventListeners.delete(fn);
}

export const rng = () => Math.random();

type OfflineListener = (r: OfflineResult) => void;
const offlineListeners = new Set<OfflineListener>();
export function onOffline(fn: OfflineListener): () => void {
  offlineListeners.add(fn);
  return () => offlineListeners.delete(fn);
}

// ---------- Spielschleife ----------

let last = performance.now();
let sinceSave = 0;
/** Ruhemodus (siehe ui/nebenbei.ts): Oberfläche zeichnet dann nur einmal pro Sekunde neu. */
export const restState = { on: false };
export const REST_REDRAW_MS = 1000;
let lastNotifyAt = 0;
/** Zeitpunkt des letzten Spielschritts (für den flüssig mitlaufenden Zähler). */
export let lastTickAt = performance.now();

function loop(): void {
  const now = performance.now();
  let dt = Math.max(0, (now - last) / 1000);
  last = now;
  const visible = typeof document === 'undefined' || document.visibilityState === 'visible';
  dt *= debug.speed;
  // Sehr lange Pausen (Tab im Hintergrund) grob nachrechnen.
  const events = tick(game, Math.min(dt, 3600), rng, visible && dt < 5 * debug.speed);
  for (const planet of returnedNews(game, Date.now())) events.push({ type: 'expedition', planet });
  lastTickAt = now;
  events.forEach((e) => eventListeners.forEach((fn) => fn(e)));
  sinceSave += dt / debug.speed;
  if (sinceSave > 30) {
    sinceSave = 0;
    saveGame();
  }
  // Ereignisse (Toasts, Abzeichen) sofort weitergeben, sonst im Ruhemodus seltener neu zeichnen.
  if (!restState.on || events.length > 0 || now - lastNotifyAt >= REST_REDRAW_MS) {
    lastNotifyAt = now;
    notify();
  }
}

let started = false;
export function startLoop(): void {
  if (started) return;
  started = true;
  last = performance.now();
  setInterval(loop, 100);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        saveGame();
        return;
      }
      // Zurück aus dem Hintergrund (z. B. iPhone-App wieder geöffnet): die Zeit dazwischen
      // als Offline-Fortschritt abrechnen, statt sie in der Spielschleife zu überspringen.
      const r = applyOffline(game, Date.now());
      last = performance.now();
      if (r.seconds > 0) offlineListeners.forEach((fn) => fn(r));
      notify();
    });
    window.addEventListener('beforeunload', () => saveGame());
  }
}
