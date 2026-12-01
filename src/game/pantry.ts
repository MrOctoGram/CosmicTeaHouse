// v1.19 Vorratskammer: Die Minispiele greifen ineinander.
// Garten → Kräuter → Backstube (mehr Kekse, neue Teige früher)
// Backstube → Keksköder → Angeln (seltene Fische öfter)
// Angeln → Sternensalz, Perlmutt, Koigold → Teehaus (Meeresaufguss als kurzer Produktionsschub)
// Unkraut → Kompost → Garten (stärkerer Kräuter-Boost)
// Achtung: engine.ts importiert diese Datei; Werte aus engine.ts nur innerhalb von Funktionen benutzen.
import type { Dough, FishId, GameState } from './engine';
import { fishDef } from './engine';

export type PantryItem = 'herbs' | 'compost' | 'bait' | 'seasalt' | 'pearl' | 'koigold';
export const PANTRY_ITEMS: PantryItem[] = ['herbs', 'compost', 'bait', 'seasalt', 'pearl', 'koigold'];
export const SEA_ITEMS = ['seasalt', 'pearl', 'koigold'] as const;
export type SeaItem = (typeof SEA_ITEMS)[number];

export interface PantryState {
  items: Record<PantryItem, number>;
  /** Je gesammelte Kräuter insgesamt (schalten Teige früher frei). */
  herbsTotal: number;
  /** Kräuter beim Backen verwenden, Keksköder beim Angeln verwenden. */
  herbsOn: boolean;
  baitOn: boolean;
  brews: number;
  /** Frische Zugänge für Hinweise (werden im Tick als Ereignis gemeldet und geleert). */
  news: { item: PantryItem; n: number }[];
}

export const PANTRY_MAX = 99;
export const newPantry = (): PantryState => ({
  items: { herbs: 0, compost: 0, bait: 0, seasalt: 0, pearl: 0, koigold: 0 },
  herbsTotal: 0, herbsOn: true, baitOn: true, brews: 0, news: [],
});

export function migratePantry(raw: Partial<PantryState> | undefined): PantryState {
  const base = newPantry();
  if (!raw) return base;
  return { ...base, ...raw, items: { ...base.items, ...(raw.items ?? {}) }, news: [] };
}

export function addPantry(s: GameState, item: PantryItem, n: number): number {
  const p = s.pantry;
  const add = Math.max(0, Math.min(PANTRY_MAX - p.items[item], Math.floor(n)));
  if (add <= 0) return 0;
  p.items[item] += add;
  if (item === 'herbs') p.herbsTotal += add;
  p.news.push({ item, n: add });
  return add;
}

function take(s: GameState, item: PantryItem, n: number): boolean {
  if (s.pantry.items[item] < n) return false;
  s.pantry.items[item] -= n;
  return true;
}

// ---- Garten ----
export const COMPOST_BOOST = 1.25;
/** Kräuter aus einer Gartenrunde: 1 bis 5 je nach Ernte. */
export function gardenHerbs(points: number, full: number): number {
  return points <= 0 ? 0 : 1 + Math.floor(4 * Math.min(1, points / full));
}
/** Kompost wird beim Gärtnern verbraucht und macht den Kräuter-Boost stärker. */
export function useCompost(s: GameState): number {
  return take(s, 'compost', 1) ? COMPOST_BOOST : 1;
}

// ---- Unkraut ----
export function weedsCompost(net: number): number {
  return net >= 12 ? 2 : net > 0 ? 1 : 0;
}

// ---- Backstube ----
export const HERB_COST = 2;
export const HERB_BAKE = 1.25;
/** Mit Kräutern schalten sich Zimt- und Zitronenteig auch ohne viele Backschichten frei. */
export const HERB_UNLOCK: Record<Dough, number> = { butter: 0, choco: 0, matcha: 0, cinnamon: 8, lemon: 25 };
export function useHerbs(s: GameState): number {
  return s.pantry.herbsOn && take(s, 'herbs', HERB_COST) ? HERB_BAKE : 1;
}
export function bakeBait(n: number): number {
  return n >= 10 ? 2 : n > 0 ? 1 : 0;
}

// ---- Angeln ----
export const BAIT_RARE = 2.5;
/** Ein Keksköder je Wurf (wenn an): seltene Fische (ab drei Sternen) beißen viel öfter. */
export function useBait(s: GameState): number {
  return s.pantry.baitOn && take(s, 'bait', 1) ? BAIT_RARE : 1;
}
export function fishIngredient(id: FishId): SeaItem | null {
  const r = fishDef(id).rarity;
  return r === 2 ? 'seasalt' : r === 3 ? 'pearl' : r === 4 ? 'koigold' : null;
}

// ---- Teehaus ----
export const BREW: Record<SeaItem, { mult: number; seconds: number }> = {
  seasalt: { mult: 1.15, seconds: 600 },
  pearl: { mult: 1.4, seconds: 600 },
  koigold: { mult: 2, seconds: 900 },
};
export const BREW_BUFF = 'seabrew';

/** Meeresaufguss: eine Zutat brauen, ein kurzer Produktionsschub (ersetzt einen laufenden Aufguss). */
export function brewSea(s: GameState, item: SeaItem): boolean {
  if (!take(s, item, 1)) return false;
  const b = BREW[item];
  s.buffs = s.buffs.filter((x) => x.id !== BREW_BUFF);
  s.buffs.push({ id: BREW_BUFF, prodMult: b.mult, clickMult: 1, until: s.time + b.seconds });
  s.pantry.brews++;
  return true;
}
