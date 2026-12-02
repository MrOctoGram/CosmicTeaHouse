// v1.20 Orientierung: zählt alle Sammlungen an einer Stelle und merkt sich, was schon gesehen wurde.
// So können Sammlung, Rezeptbuch und Menü einen „neu“-Punkt zeigen, bis man hineinschaut.
import { SIGNATURES } from '../game/data';
import { MASTERS, PAIRS as FAR_PAIRS } from '../game/far';
import { ACHIEVEMENTS, lifetimeTotal } from '../game/engine';
import { BookId, bookNews, bookProgress, markBookViewed } from '../game/dex';
import { GIFT_COUNT, PHOTO_COUNT, giftsOwned, photosOwned } from '../game/mementos';
import { game, notify, saveSettings, settings } from '../store';

export type CollKey = 'guests' | 'cookies' | 'plants' | 'fish' | 'memories' | 'ach' | 'recipes';
export const ALBUM_KEYS: CollKey[] = ['guests', 'cookies', 'plants', 'fish', 'memories', 'ach'];
/** v1.20: Die Sammelbücher merken sich selbst, welche Einträge schon angesehen wurden (Neu-Marker je Eintrag). */
const BOOK_KEYS: CollKey[] = ['guests', 'cookies', 'plants', 'fish'];
export const COLL_KEYS: CollKey[] = [...ALBUM_KEYS, 'recipes'];

const book = (b: BookId): [number, number] => { const p = bookProgress(game, b); return [p.got, p.total]; };

export function collectionCounts(): Record<CollKey, [number, number]> {
  return {
    guests: book('guests'),
    cookies: book('cookies'),
    plants: book('plants'),
    fish: book('fish'),
    memories: [giftsOwned(game) + photosOwned(game), GIFT_COUNT + PHOTO_COUNT],
    ach: [game.achievements.length, ACHIEVEMENTS.length],
    recipes: [game.discovered.length + game.far.found.length + game.far.pairs.length, SIGNATURES.length + MASTERS.length + FAR_PAIRS.length],
  };
}

/** Beim ersten Start mit v1.20: alles Vorhandene gilt als gesehen, damit nicht überall Punkte leuchten. */
export function initSeen(): void {
  if (settings.collSeen) return;
  const c = collectionCounts();
  settings.collSeen = Object.fromEntries(COLL_KEYS.map((k) => [k, c[k][0]]));
  if (!settings.introsSeen && lifetimeTotal(game) > 5000) settings.introsSeen = [...INTRO_IDS];
  saveSettings();
}

export function newIn(key: CollKey, counts = collectionCounts()): number {
  if (BOOK_KEYS.includes(key)) return bookNews(game, key as BookId);
  return Math.max(0, counts[key][0] - (settings.collSeen?.[key] ?? 0));
}
export function albumNews(counts = collectionCounts()): number {
  return ALBUM_KEYS.reduce((a, k) => a + newIn(k, counts), 0);
}
export function markSeen(...keys: CollKey[]): void {
  const c = collectionCounts();
  const seen = { ...(settings.collSeen ?? {}) };
  let changed = false;
  for (const k of keys) {
    if (BOOK_KEYS.includes(k)) { if (bookNews(game, k as BookId) > 0) { markBookViewed(game, k as BookId); changed = true; } continue; }
    if (seen[k] !== c[k][0]) { seen[k] = c[k][0]; changed = true; }
  }
  if (!changed) return;
  settings.collSeen = seen;
  saveSettings();
  notify();
}

// ---- Einführungen ----
export const INTRO_IDS = ['shop', 'kitchen', 'greenhouse', 'cellar', 'pantry', 'album', 'activities', 'talents', 'journey', 'fishdex', 'harbor'] as const;
export type IntroId = (typeof INTRO_IDS)[number];
export const introSeen = (id: IntroId) => !!settings.introsSeen?.includes(id);
export function markIntro(id: IntroId): void {
  if (introSeen(id)) return;
  settings.introsSeen = [...(settings.introsSeen ?? []), id];
  saveSettings();
  notify();
}
export function resetIntros(): void {
  settings.introsSeen = [];
  saveSettings();
  notify();
}

/** Einfache Suche: ohne Groß/Klein und ohne Akzente. */
export function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
export function matches(query: string, ...texts: (string | undefined)[]): boolean {
  const q = norm(query.trim());
  return !q || texts.some((t) => t && norm(t).includes(q));
}
