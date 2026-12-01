// v1.20 Orientierung: zählt alle Sammlungen an einer Stelle und merkt sich, was schon gesehen wurde.
// So können Sammlung, Rezeptbuch und Menü einen „neu“-Punkt zeigen, bis man hineinschaut.
import { CORE_SPECIES, SIGNATURES } from '../game/data';
import { ACHIEVEMENTS, DOUGHS, FISH, SECTORS, SHAPES, lifetimeTotal } from '../game/engine';
import { MASTERS, PAIRS } from '../game/far';
import { GIFT_COUNT, PHOTO_COUNT, giftsOwned, photosOwned } from '../game/mementos';
import { game, notify, saveSettings, settings } from '../store';

export type CollKey = 'guests' | 'memories' | 'fish' | 'cookies' | 'ach' | 'recipes';
export const ALBUM_KEYS: CollKey[] = ['guests', 'memories', 'fish', 'cookies', 'ach'];
export const COLL_KEYS: CollKey[] = [...ALBUM_KEYS, 'recipes'];

export function collectionCounts(): Record<CollKey, [number, number]> {
  return {
    guests: [game.album.gear.length, CORE_SPECIES.length * SECTORS.length],
    memories: [giftsOwned(game) + photosOwned(game), GIFT_COUNT + PHOTO_COUNT],
    fish: [Object.keys(game.fishing.caught).length, FISH.length],
    cookies: [game.bakery.baked.length, DOUGHS.length * SHAPES.length],
    ach: [game.achievements.length, ACHIEVEMENTS.length],
    recipes: [game.discovered.length + game.far.found.length + game.far.pairs.length, SIGNATURES.length + MASTERS.length + PAIRS.length],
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
  return Math.max(0, counts[key][0] - (settings.collSeen?.[key] ?? 0));
}
export function albumNews(counts = collectionCounts()): number {
  return ALBUM_KEYS.reduce((a, k) => a + newIn(k, counts), 0);
}
export function markSeen(...keys: CollKey[]): void {
  const c = collectionCounts();
  const seen = { ...(settings.collSeen ?? {}) };
  let changed = false;
  for (const k of keys) if (seen[k] !== c[k][0]) { seen[k] = c[k][0]; changed = true; }
  if (!changed) return;
  settings.collSeen = seen;
  saveSettings();
  notify();
}

// ---- Einführungen ----
export const INTRO_IDS = ['shop', 'kitchen', 'greenhouse', 'cellar', 'pantry', 'album', 'activities', 'talents', 'journey', 'fishdex'] as const;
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
