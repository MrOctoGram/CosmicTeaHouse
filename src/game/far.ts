// v1.20 „Ferne Gäste“: Inhalte für das Mittelspiel (Stunde 3 bis 15).
// Sektorgäste, Dreierkanne, Meisterrezepte, Traumpaare und der Reisepass.
// Alles hier bleibt über Reisen erhalten, nur die Zähler in `run` beginnen je Durchlauf neu.
// Achtung: engine.ts importiert diese Datei; Werte aus engine.ts nur innerhalb von Funktionen benutzen.
import type { GameState, SectorId } from './engine';
import {
  favorLevel, hasArrived, jarFor, normalizeRecipe, recipeKey, signatureFor,
} from './engine';
import type { Dough } from './engine';
import { BaseTea, CORE_SPECIES, FAR_SPECIES, IngredientId, Recipe, SIGNATURES, SpeciesId, Temp } from './data';

// ---------- Sektorgäste ----------

/** Befreundet: alle drei Kapitel gelesen. Dann kommt der Gast als Wandergast in jeden Sektor. */
export function befriended(s: GameState, id: SpeciesId): boolean {
  return (s.readChapters[id] ?? 0) >= 3;
}

export function farFriends(s: GameState): number {
  return FAR_SPECIES.filter((sp) => befriended(s, sp.id)).length;
}

/** Hat sich der Laden schon bis zu diesem Gast herumgesprochen (genug Reisemarken)? */
export function farHeard(s: GameState, id: SpeciesId): boolean {
  const sp = FAR_SPECIES.find((x) => x.id === id);
  return !sp || (s.journey.marksTotal ?? 0) >= (sp.marks ?? 0);
}

/** Darf diese Art in diesem Durchlauf (überhaupt) kommen? Stationsgäste immer, Sektorgäste nur in ihrem Sektor oder befreundet. */
export function canArrive(s: GameState, id: SpeciesId): boolean {
  const sp = FAR_SPECIES.find((x) => x.id === id);
  if (!sp) return true;
  return farHeard(s, id) && (s.journey.sector === sp.sector || befriended(s, id));
}

/** Gerüchte im Reisetagebuch: Sektorgäste, die man noch nicht kennt. */
export type FarRumor = { id: SpeciesId; sector: SectorId; marks: number; state: 'far' | 'near' | 'met' | 'friend' };
export function farRumors(s: GameState): FarRumor[] {
  return FAR_SPECIES.map((sp) => {
    const met = (s.far.met ?? []).includes(sp.id) || (s.readChapters[sp.id] ?? 0) > 0;
    const state = befriended(s, sp.id) ? 'friend' : met ? 'met' : farHeard(s, sp.id) ? 'near' : 'far';
    return { id: sp.id, sector: sp.sector as SectorId, marks: sp.marks ?? 0, state };
  });
}

/** Wirkungen der Sektorgäste (wie bei den Stammgästen: je Gunst-Stufe und je Kapitel im Durchlauf). */
export function farGuestStars(s: GameState): number {
  return 1 + 0.03 * favorLevel(s, 'moths') + 0.05 * chapters(s, 'moths');
}
export function farGuestOffline(s: GameState): number {
  return 1 + 0.03 * favorLevel(s, 'tardis') + 0.05 * chapters(s, 'tardis');
}
export function farGuestClick(s: GameState): number {
  return 1 + 0.04 * favorLevel(s, 'newts') + 0.08 * chapters(s, 'newts');
}
export function farGuestFavor(s: GameState): number {
  return 1 + 0.04 * favorLevel(s, 'whales') + 0.08 * chapters(s, 'whales');
}
function chapters(s: GameState, id: SpeciesId): number {
  if (!hasArrived(s, id)) return 0;
  return Math.max(0, Math.min(3, favorLevel(s, id) - 1));
}

// ---------- Dreierkanne ----------

/** Das erste Kapitel des ersten Sektorgasts schenkt einen dritten Zutatenplatz. Bleibt für immer. */
export function hasTrioPot(s: GameState): boolean {
  return FAR_SPECIES.some((sp) => (s.readChapters[sp.id] ?? 0) >= 1);
}

// ---------- Meisterrezepte ----------

export type MasterId = 'spark_rain' | 'guest_breeze' | 'comet_tail' | 'cozy_hour' | 'golden_pour' | 'critics_darling' | 'starleaf' | 'grand_blend';
export type MasterHint = 'trio' | `friend:${SpeciesId}` | 'stamps6' | 'friends4';
export interface MasterDef { id: MasterId; base: BaseTea; temp: Temp; ingredients: IngredientId[]; hint: MasterHint; color: string }

export const MASTERS: MasterDef[] = [
  { id: 'spark_rain', base: 'black', temp: 'boiling', ingredients: ['amber_resin', 'ember_pepper', 'roast_spores'], hint: 'trio', color: '#C8693F' },
  { id: 'guest_breeze', base: 'white', temp: 'warm', ingredients: ['honey', 'lemon', 'mint'], hint: 'trio', color: '#9CC08B' },
  { id: 'comet_tail', base: 'white', temp: 'hot', ingredients: ['comet_ice', 'lantern_pollen', 'star_blossom'], hint: 'friend:moths', color: '#FFE08A' },
  { id: 'cozy_hour', base: 'green', temp: 'boiling', ingredients: ['cave_honey', 'glacier_mint', 'moon_sugar'], hint: 'friend:tardis', color: '#A9D8E0' },
  { id: 'golden_pour', base: 'green', temp: 'hot', ingredients: ['cave_honey', 'photon_nectar', 'smoke_vanilla'], hint: 'friend:newts', color: '#E9A23B' },
  { id: 'critics_darling', base: 'white', temp: 'iced', ingredients: ['hum_lavender', 'jelly_pearls', 'nebula_foam'], hint: 'friend:whales', color: '#A99BD6' },
  { id: 'starleaf', base: 'black', temp: 'hot', ingredients: ['aurora_dew', 'geode_salt', 'glacier_mint'], hint: 'stamps6', color: '#5B7DB8' },
  { id: 'grand_blend', base: 'white', temp: 'warm', ingredients: ['hum_lavender', 'lantern_pollen', 'smoke_vanilla'], hint: 'friends4', color: '#F2B5B0' },
];

/** Wirkungen der Meisterrezepte, solange sie auf der Tageskarte stehen. */
export const MASTER_EFFECT = {
  spark_rain: 2, // Klickwert ×2
  guest_breeze: 1.5, // Gunst ×1,5
  comet_tail: 1.3, // Sternschnuppen ×1,3
  cozy_hour: 1.3, // Abwesenheitsertrag ×1,3
  golden_pour: 2, // Bestellungen ×2
  critics_darling: 2, // Kritiker kommt doppelt so oft
  starleaf: 1.15, // Produktion ×1,15
  grand_blend: 0.1, // +10 % Reisemarken beim Aufbruch
} as const;

let masterIndex: Map<string, MasterDef> | null = null;
export function masterFor(r: Recipe): MasterDef | undefined {
  if (!masterIndex) masterIndex = new Map(MASTERS.map((m) => [recipeKey(m), m]));
  return masterIndex.get(recipeKey(r));
}
export const masterDef = (id: MasterId) => MASTERS.find((m) => m.id === id)!;

/** Steht dieses Meisterrezept gerade auf der Tageskarte? (Nur entdeckte zählen.) */
export function masterOnMenu(s: GameState, id: MasterId): boolean {
  if (!(s.far?.found ?? []).includes(id)) return false;
  return s.menu.some((r) => r && masterFor(r)?.id === id);
}
export function mastersOnMenu(s: GameState): MasterId[] {
  const set = new Set<MasterId>();
  for (const r of s.menu) { const m = r && masterFor(r); if (m && s.far.found.includes(m.id)) set.add(m.id); }
  return [...set];
}
export function masterMult(s: GameState, id: Exclude<MasterId, 'grand_blend'>): number {
  return masterOnMenu(s, id) ? MASTER_EFFECT[id] : 1;
}

/** Ist der Rätselzettel zu diesem Rezept schon gefunden? */
export function masterHintOpen(s: GameState, m: MasterDef): boolean {
  if (m.hint === 'trio') return hasTrioPot(s);
  if (m.hint === 'stamps6') return (s.far?.stamps ?? []).length >= 6;
  if (m.hint === 'friends4') return farFriends(s) >= 4;
  return befriended(s, m.hint.slice(7) as SpeciesId);
}

/** Beim Brühen: neues Meisterrezept entdeckt? Gibt die ID zurück (nur beim ersten Mal). */
export function discoverMaster(s: GameState, r: Recipe): MasterId | null {
  const m = masterFor(normalizeRecipe(r));
  if (!m || s.far.found.includes(m.id)) return null;
  s.far.found.push(m.id);
  return m.id;
}

// ---------- Traumpaare ----------

export interface PairDef { id: string; sig: string; dough: Dough }
export const PAIRS: PairDef[] = [
  { id: 'sunday', sig: 'honey_white', dough: 'butter' },
  { id: 'breakfast', sig: 'station_classic', dough: 'cinnamon' },
  { id: 'fresh_comet', sig: 'comet_clear', dough: 'lemon' },
  { id: 'fireside', sig: 'fire_kettle', dough: 'choco' },
  { id: 'moss_path', sig: 'moss_latte', dough: 'matcha' },
  { id: 'deep_chat', sig: 'deep_current', dough: 'cinnamon' },
  { id: 'lantern_magic', sig: 'lantern_glow', dough: 'butter' },
  { id: 'whale_song', sig: 'hum_tea', dough: 'lemon' },
];
/** Ein entdecktes Traumpaar verdoppelt den Paarbonus seines Platzes. */
export const PAIR_FAVORITE_MULT = 2;

export function pairAt(s: GameState, slot: number): PairDef | undefined {
  const r = s.menu[slot];
  const d = s.menuCookies?.[slot];
  if (!r || !d) return undefined;
  const sig = signatureFor(r);
  return sig ? PAIRS.find((p) => p.sig === sig.id && p.dough === d) : undefined;
}

/** Neue Traumpaare eintragen (Tee und Keks gemeinsam auf einem Platz, Keksdose nicht leer). */
export function checkPairs(s: GameState): string[] {
  const got: string[] = [];
  for (let i = 0; i < s.menu.length; i++) {
    const p = pairAt(s, i);
    if (!p || s.far.pairs.includes(p.id) || !jarFor(s, p.dough)) continue;
    s.far.pairs.push(p.id);
    got.push(p.id);
  }
  return got;
}

/** Für die Silhouette im Rezeptbuch: Welche Art trinkt den Tee des Paars? */
export function pairSpecies(p: PairDef): SpeciesId {
  return SIGNATURES.find((x) => x.id === p.sig)!.species;
}

// ---------- Reisepass ----------

export interface FarRun { stars: number; orders: number; offline: number; cellarAt: number }
export interface FarState {
  /** Entdeckte Meisterrezepte. */
  found: MasterId[];
  /** Entdeckte Traumpaare. */
  pairs: string[];
  /** Reisepass-Stempel. */
  stamps: string[];
  /** Schon gesehene Rätselzettel (für den Hinweis „Zettel gefunden“). */
  notes: string[];
  /** Sektorgäste, die man schon einmal getroffen hat. */
  met: SpeciesId[];
  /** Zusätzliche Marken aus dem Großen Teehaus-Blend (zählen nicht gegen künftige Aufbrüche). */
  blendMarks: number;
  /** Zähler für den aktuellen Durchlauf. */
  run: FarRun;
}
export const newFarRun = (cellarAt = 0): FarRun => ({ stars: 0, orders: 0, offline: 0, cellarAt });
export const newFar = (): FarState => ({ found: [], pairs: [], stamps: [], notes: [], met: [], blendMarks: 0, run: newFarRun() });
export function migrateFar(raw: Partial<FarState> | undefined): FarState {
  const b = newFar();
  if (!raw) return b;
  return {
    found: [...(raw.found ?? [])], pairs: [...(raw.pairs ?? [])], stamps: [...(raw.stamps ?? [])], notes: [...(raw.notes ?? [])],
    met: [...(raw.met ?? [])], blendMarks: raw.blendMarks ?? 0, run: { ...b.run, ...(raw.run ?? {}) },
  };
}

export interface StampDef { id: string; sector: SectorId; check: (s: GameState) => boolean; progress: (s: GameState) => [number, number] }

const sigsOf = (sp: SpeciesId) => SIGNATURES.filter((x) => x.species === sp).map((x) => x.id);
const sigStamp = (sector: SectorId, sp: SpeciesId): StampDef => ({
  id: `${sector}_sigs`, sector,
  check: (s) => sigsOf(sp).every((id) => s.discovered.includes(id)),
  progress: (s) => [sigsOf(sp).filter((id) => s.discovered.includes(id)).length, 3],
});
const count = (id: string, sector: SectorId, n: number, v: (s: GameState) => number): StampDef => ({
  id, sector, check: (s) => v(s) >= n, progress: (s) => [Math.min(n, Math.floor(v(s))), n],
});

export const STAMPS: StampDef[] = [
  count('home_regulars', 'home', 6, (s) => CORE_SPECIES.filter((sp) => favorLevel(s, sp.id) >= 3).length),
  count('home_masters', 'home', 3, (s) => mastersOnMenu(s).length),
  count('home_kettles', 'home', 200, (s) => s.buildings.kettle),
  count('nebula_gardens', 'nebula', 150, (s) => s.buildings.garden),
  count('nebula_greenhouse', 'nebula', 6, (s) => s.greenhouse.level),
  sigStamp('nebula', 'moths'),
  count('frost_wells', 'frost', 100, (s) => s.buildings.icewell),
  count('frost_orders', 'frost', 25, (s) => s.far.run.orders),
  sigStamp('frost', 'tardis'),
  count('ember_clicks', 'ember', 5000, (s) => s.clicks),
  count('ember_stars', 'ember', 20, (s) => s.far.run.stars),
  sigStamp('ember', 'newts'),
  count('quiet_away', 'quiet', 60, (s) => s.far.run.offline / 60),
  count('quiet_cellar', 'quiet', 1, (s) => s.cellar.opened - s.far.run.cellarAt),
  sigStamp('quiet', 'whales'),
];
export const STAMP_SECTORS: SectorId[] = ['home', 'nebula', 'frost', 'ember', 'quiet'];

/** Neue Stempel (nur im passenden Sektor zu verdienen). */
export function checkStamps(s: GameState): string[] {
  const got: string[] = [];
  for (const st of STAMPS) {
    if (s.far.stamps.includes(st.id) || s.journey.sector !== st.sector || !st.check(s)) continue;
    s.far.stamps.push(st.id);
    got.push(st.id);
  }
  return got;
}

/** Sektorschatz: alle drei Stempel eines Sektors. */
export function sectorTreasure(s: GameState, sector: SectorId): boolean {
  return STAMPS.filter((x) => x.sector === sector).every((x) => (s.far?.stamps ?? []).includes(x.id));
}
export const TREASURE_EFFECT = { home: 1.1, nebula: 1.5, frost: 1.5, ember: 1.3, quiet: 1.25 } as const;
export function treasureMult(s: GameState, sector: SectorId): number {
  return sectorTreasure(s, sector) ? TREASURE_EFFECT[sector] : 1;
}

/** Neue Rätselzettel (für einen kleinen Hinweis). */
export function checkNotes(s: GameState): MasterId[] {
  const got: MasterId[] = [];
  for (const m of MASTERS) {
    if (s.far.notes.includes(m.id) || !masterHintOpen(s, m)) continue;
    s.far.notes.push(m.id);
    if (!s.far.found.includes(m.id)) got.push(m.id);
  }
  return got;
}

/** Punkte für den Teeduft: Meisterrezepte und Traumpaare (Stempel belohnen schon mit dem Sektorschatz). */
export function farScentPoints(s: GameState): number {
  return (s.far?.found.length ?? 0) + (s.far?.pairs.length ?? 0);
}
