// v1.20 Sammelbücher: Gästebuch, Keksbuch, Herbarium und Angel-Lexikon nach denselben Regeln.
// Jeder Eintrag ist unbekannt, gesichtet, eingetragen oder hat zusätzlich einen Goldstempel.
// Eingetragenes bleibt eingetragen (auch nach einer Reise). Meilensteine bei 25/50/75 % geben je +1 % Produktion,
// 100 % schaltet die Belohnung des Buchs frei.
// Andere Themen können weitere Einträge mit einer Zeile in buildDex() anhängen.
// Achtung: engine.ts importiert diese Datei; Werte aus engine.ts nur innerhalb von Funktionen benutzen.
import type { Dough, FishDef, GameState, SectorId, Shape } from './engine';
import { DOUGHS, FISH, SHAPES, doughUnlocked, earn, favorLevel, hasArrived, steadyTps } from './engine';
import { CORE_SPECIES, SPECIES, STORY_CHAPTERS, SpeciesId, isFarSpecies } from './data';
import { PLANTS, plantGold, plantGrown, plantSeen } from './herbarium';

export type BookId = 'guests' | 'cookies' | 'plants' | 'fish';
export const BOOKS: BookId[] = ['guests', 'cookies', 'plants', 'fish'];

export interface DexEntry {
  id: string;
  book: BookId;
  /** Kennung innerhalb des Buchs (Spezies, Keks, Pflanze, Fisch …). */
  key: string;
  got: (s: GameState) => boolean;
  gold: (s: GameState) => boolean;
  /** Gesichtet (Umriss und Name sichtbar), auch wenn noch nicht eingetragen. */
  seen?: (s: GameState) => boolean;
}

export interface CookieStat { n: number; best: number }
export interface DexState {
  got: string[];
  gold: string[];
  /** Schon angesehene Einträge (für den Neu-Marker). */
  viewed: string[];
  /** Erreichte Meilensteine, z. B. „guests:50“. */
  ms: string[];
  /** Sternstaub-Gäste: wie oft je Spezies skizziert. */
  shiny: Partial<Record<SpeciesId, number>>;
  /** Earl, die Schnecke: angetippt, und ob einmal an einem Regentag. */
  earl: number;
  earlRain: boolean;
  /** Backstube: Schichten und größte Schicht je Sorte „teig-form“. */
  cookies: Record<string, CookieStat>;
  /** Sorten mit Meisterblech. */
  master: string[];
  lucky: number;
  coal: number;
  goldDough: Dough[];
  wish: number;
  wishBy: Partial<Record<Dough, SpeciesId[]>>;
}

export const newDex = (): DexState => ({
  got: [], gold: [], viewed: [], ms: [], shiny: {}, earl: 0, earlRain: false,
  cookies: {}, master: [], lucky: 0, coal: 0, goldDough: [], wish: 0, wishBy: {},
});

export function migrateDex(raw: Partial<DexState> | undefined): DexState {
  const b = newDex();
  if (!raw) return b;
  return {
    ...b, ...raw,
    got: [...(raw.got ?? [])], gold: [...(raw.gold ?? [])], viewed: [...(raw.viewed ?? [])], ms: [...(raw.ms ?? [])],
    shiny: { ...(raw.shiny ?? {}) },
    cookies: Object.fromEntries(Object.entries(raw.cookies ?? {}).map(([k, v]) => [k, { ...v }])),
    master: [...(raw.master ?? [])], goldDough: [...(raw.goldDough ?? [])],
    wishBy: Object.fromEntries(Object.entries(raw.wishBy ?? {}).map(([k, v]) => [k, [...(v ?? [])]])),
  };
}

const lifetimeMain = (s: GameState) => s.story.main;
const fishRecord = (s: GameState, id: FishDef) => {
  const c = s.fishing.caught[id.id];
  return !!c && c.best >= id.min + 0.85 * (id.max - id.min);
};

/** Meisterblech: eine Schicht ohne Verbranntes mit so vielen perfekten Blechen (Glücksbleche zählen mit). */
export const MASTER_TRAYS = 6;
/** So viele verbrannte Bleche in einer Schicht ergeben einen Kohlekeks. */
export const COAL_TRAYS = 3;
export const SHINY_GOLD = 3;

/** Alle Einträge. Wird erst beim ersten Zugriff gebaut (engine.ts und diese Datei importieren sich gegenseitig). */
function buildDex(): DexEntry[] {
  return [
  // ---- Gästebuch ----
  ...SPECIES.map((sp): DexEntry => ({
    id: `guests:${sp.id}`, book: 'guests', key: sp.id,
    seen: (s) => hasArrived(s, sp.id),
    got: (s) => hasArrived(s, sp.id) && favorLevel(s, sp.id) >= 1,
    gold: (s) => s.readChapters[sp.id] >= STORY_CHAPTERS,
  })),
  // v1.22: Sektorgäste stehen im Gästebuch, Sternstaub-Varianten gibt es nur von den Stammgästen der Station.
  ...CORE_SPECIES.map((sp): DexEntry => ({
    id: `guests:shiny-${sp.id}`, book: 'guests', key: `shiny-${sp.id}`,
    got: (s) => (s.dex.shiny[sp.id] ?? 0) >= 1,
    gold: (s) => (s.dex.shiny[sp.id] ?? 0) >= SHINY_GOLD,
  })),
  { id: 'guests:critic', book: 'guests', key: 'critic', seen: (s) => s.nextCriticAt > 900 || s.criticStars > 0, got: (s) => s.criticStars >= 1, gold: (s) => s.criticStars >= 10 },
  { id: 'guests:bitter', book: 'guests', key: 'bitter', seen: (s) => lifetimeMain(s) >= 4, got: (s) => s.pirates.mission >= 1 || lifetimeMain(s) >= 4, gold: (s) => s.pirates.mission >= 5 || lifetimeMain(s) >= 8 },
  { id: 'guests:kruemel', book: 'guests', key: 'kruemel', seen: (s) => lifetimeMain(s) >= 5, got: (s) => lifetimeMain(s) >= 6, gold: (s) => DOUGHS.every((d) => SHAPES.some((sh) => s.bakery.baked.includes(`${d}-${sh}`))) },
  { id: 'guests:opa', book: 'guests', key: 'opa', got: (s) => lifetimeMain(s) >= 1, gold: (s) => lifetimeMain(s) >= 8 },
  { id: 'guests:earl', book: 'guests', key: 'earl', seen: (s) => s.greenhouse.level >= 2, got: (s) => s.dex.earl >= 1, gold: (s) => s.dex.earlRain },
  // ---- Keksbuch ----
  ...DOUGHS.flatMap((d) => SHAPES.map((sh): DexEntry => ({
    id: `cookies:${d}-${sh}`, book: 'cookies', key: `${d}-${sh}`,
    seen: (s) => doughUnlocked(s, d),
    got: (s) => s.bakery.baked.includes(`${d}-${sh}`),
    gold: (s) => s.dex.master.includes(`${d}-${sh}`),
  }))),
  { id: 'cookies:lucky', book: 'cookies', key: 'lucky', seen: (s) => s.bakery.rounds > 0, got: (s) => s.dex.lucky >= 1, gold: (s) => s.dex.lucky >= 10 },
  { id: 'cookies:coal', book: 'cookies', key: 'coal', seen: (s) => s.bakery.rounds > 0, got: (s) => s.dex.coal >= 1, gold: (s) => s.dex.coal >= 1 && s.dex.goldDough.length >= 1 },
  { id: 'cookies:gold', book: 'cookies', key: 'gold', seen: (s) => s.dex.master.length > 0, got: (s) => s.dex.goldDough.length >= 1, gold: (s) => DOUGHS.every((d) => s.dex.goldDough.includes(d)) },
  { id: 'cookies:wish', book: 'cookies', key: 'wish', seen: (s) => s.bakery.rounds > 0, got: (s) => s.dex.wish >= 1, gold: (s) => s.dex.wish >= 25 },
  // ---- Herbarium ----
  ...PLANTS.map((p): DexEntry => ({
    id: `plants:${p.id}`, book: 'plants', key: p.id,
    seen: (s) => plantSeen(s, p.id),
    got: (s) => plantGrown(s, p.id),
    gold: (s) => plantGold(s, p.id),
  })),
  // ---- Angel-Lexikon ----
  ...FISH.map((f): DexEntry => ({
    id: `fish:${f.id}`, book: 'fish', key: f.id,
    got: (s) => !!s.fishing.caught[f.id],
    gold: (s) => fishRecord(s, f),
  })),
  ];
}
let dexCache: DexEntry[] | null = null;
export function dexAll(): DexEntry[] { return (dexCache ??= buildDex()); }

export const dexEntry = (id: string) => dexAll().find((e) => e.id === id);
export const bookEntries = (b: BookId) => dexAll().filter((e) => e.book === b);

export type EntryState = 'unknown' | 'seen' | 'got';
export function entryState(s: GameState, e: DexEntry): EntryState {
  if (s.dex.got.includes(e.id) || e.got(s)) return 'got';
  return e.seen?.(s) ? 'seen' : 'unknown';
}
export const entryGold = (s: GameState, e: DexEntry) => s.dex.gold.includes(e.id) || (entryState(s, e) === 'got' && e.gold(s));
export const entryNew = (s: GameState, e: DexEntry) => s.dex.got.includes(e.id) && !s.dex.viewed.includes(e.id);

export function bookProgress(s: GameState, b: BookId): { got: number; gold: number; total: number } {
  const list = bookEntries(b);
  return {
    got: list.filter((e) => s.dex.got.includes(e.id)).length,
    gold: list.filter((e) => s.dex.gold.includes(e.id)).length,
    total: list.length,
  };
}
export const bookComplete = (s: GameState, b: BookId) => s.dex.ms.includes(`${b}:100`);
export const allBooksComplete = (s: GameState) => BOOKS.every((b) => bookComplete(s, b));
export const bookNews = (s: GameState, b: BookId) => bookEntries(b).filter((e) => entryNew(s, e)).length;
export const MILESTONES = [25, 50, 75, 100] as const;
/** Jeder Meilenstein unter 100 % gibt dauerhaft +1 % Produktion. */
export const MILESTONE_BONUS = 0.01;

/** Sammlerfreude: +1 % Produktion je Meilenstein (25/50/75 %) in jedem Buch. */
export function dexMultiplier(s: GameState): number {
  const n = (s.dex?.ms ?? []).filter((m) => !m.endsWith(':100')).length;
  return 1 + MILESTONE_BONUS * n;
}

/** Teeduft: Einträge, die nicht schon anders zählen (Fische und Kekssorten zählen bereits), plus alle Goldstempel. */
export function dexTeeduft(s: GameState): number {
  const d = s.dex;
  if (!d) return 0;
  // v1.22: Sektorgäste zählen hier nicht mit (sie belohnen schon mit Signaturen, Kanne und Reisepass).
  const far = (id: string) => isFarSpecies(id.slice(7) as SpeciesId);
  return d.got.filter((id) => (id.startsWith('guests:') && !far(id)) || id.startsWith('plants:') || (id.startsWith('cookies:') && !id.includes('-'))).length
    + d.gold.filter((id) => !(id.startsWith('guests:') && far(id))).length;
}

// ---- Belohnungen bei 100 % ----
/** Gästebuch: Bestellungen bringen 10 % mehr. */
export const dexOrderMult = (s: GameState) => (bookComplete(s, 'guests') ? 1.1 : 1);
/** Keksbuch: Kekse halten 25 % länger in der Dose. */
export const dexCookieMult = (s: GameState) => (bookComplete(s, 'cookies') ? 1.25 : 1);
/** Herbarium: Kräuter-Boost aus der Gartenrunde +25 %. */
export const dexHerbMult = (s: GameState) => (bookComplete(s, 'plants') ? 1.25 : 1);
/** Angel-Lexikon: 10 % kürzere Pause zwischen den Angelrunden. */
export const dexFishMult = (s: GameState) => (bookComplete(s, 'fish') ? 0.9 : 1);

export type DexEvent = { type: 'dex'; id: string; gold: boolean } | { type: 'dexMilestone'; book: BookId; pct: number };

/** Neue Einträge, Goldstempel und Meilensteine eintragen. `quiet`: ohne Ereignisse (alte Spielstände). */
export function syncDex(s: GameState, quiet = false): DexEvent[] {
  const d = s.dex;
  const out: DexEvent[] = [];
  for (const e of dexAll()) {
    if (!d.got.includes(e.id) && e.got(s)) { d.got.push(e.id); if (!quiet) out.push({ type: 'dex', id: e.id, gold: false }); }
    if (d.got.includes(e.id) && !d.gold.includes(e.id) && e.gold(s)) { d.gold.push(e.id); if (!quiet) out.push({ type: 'dex', id: e.id, gold: true }); }
  }
  for (const b of BOOKS) {
    const p = bookProgress(s, b);
    for (const pct of MILESTONES) {
      const key = `${b}:${pct}`;
      if (d.ms.includes(key) || p.got * 100 < pct * p.total) continue;
      d.ms.push(key);
      if (!quiet) out.push({ type: 'dexMilestone', book: b, pct });
    }
  }
  if (quiet) d.viewed = [...new Set([...d.viewed, ...d.got])];
  return out;
}

export function markViewed(s: GameState, id: string): void {
  if (s.dex.got.includes(id) && !s.dex.viewed.includes(id)) s.dex.viewed.push(id);
}
export function markBookViewed(s: GameState, b: BookId): void {
  for (const e of bookEntries(b)) markViewed(s, e.id);
}

// ---- Zähler aus den Minispielen ----

/** Nach einer Backschicht: Statistik, Meisterblech, besondere Kekse. */
export function recordBake(s: GameState, dough: Dough, shape: Shape, perfect: number, good: number, lucky: number, burnt: number, n: number): void {
  const d = s.dex;
  const id = `${dough}-${shape}`;
  const top = Math.max(0, perfect) + Math.max(0, lucky);
  if (n > 0) {
    const st = d.cookies[id] ?? { n: 0, best: 0 };
    d.cookies = { ...d.cookies, [id]: { n: st.n + 1, best: Math.max(st.best, n) } };
  }
  if (burnt <= 0 && top >= MASTER_TRAYS && !d.master.includes(id)) d.master = [...d.master, id];
  if (burnt <= 0 && good <= 0 && top >= MASTER_TRAYS && !d.goldDough.includes(dough)) d.goldDough = [...d.goldDough, dough];
  d.lucky += Math.max(0, Math.floor(lucky));
  if (burnt >= COAL_TRAYS) d.coal += 1;
}

/** Eine Keks-Bestellung wurde erfüllt. */
export function recordWish(s: GameState, dough: Dough, species: SpeciesId): void {
  const d = s.dex;
  d.wish += 1;
  const by = d.wishBy[dough] ?? [];
  if (!by.includes(species)) d.wishBy = { ...d.wishBy, [dough]: [...by, species] };
}

/** Sternstaub-Gast skizziert. */
export function recordShiny(s: GameState, species: SpeciesId): void {
  s.dex.shiny = { ...s.dex.shiny, [species]: (s.dex.shiny[species] ?? 0) + 1 };
}

/** Earl angetippt. */
export function recordEarl(s: GameState, rainy: boolean): void {
  s.dex.earl += 1;
  if (rainy) s.dex.earlRain = true;
}

/** Etwa jeder 320. Gast ist ein Sternstaub-Gast (bei vollem Laden ungefähr alle 40 Minuten). */
export const SHINY_CHANCE = 1 / 320;
export type { SectorId };

/** Sternstaub-Gast antippen: Eintrag plus kleines Trinkgeld wie bei einer Sternschnuppe. */
export function sketchShiny(s: GameState, species: SpeciesId): number {
  recordShiny(s, species);
  const coins = Math.max(steadyTps(s) * 300, 50);
  earn(s, coins);
  return coins;
}
