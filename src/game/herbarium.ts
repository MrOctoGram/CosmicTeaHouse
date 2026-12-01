// v1.20 Herbarium und Pflanztisch: Samen sammeln, in Töpfen im Gewächshaus ziehen, Blüten ernten und kreuzen.
// Wächst in echter Zeit (auch wenn das Spiel zu ist). Nichts welkt: Eine Blüte wartet, bis man sie erntet.
// Achtung: engine.ts importiert diese Datei; Werte aus engine.ts nur innerhalb von Funktionen benutzen.
import type { GameState, Rng, SectorId } from './engine';
import { earn, favorLevel, hasArrived, steadyTps } from './engine';
import { addPantry } from './pantry';
import type { SpeciesId } from './data';

export type PlantId =
  | 'mint' | 'chamomile' | 'moonlily'
  | 'clover' | 'dandelion' | 'cometgrass'
  | 'lemontree' | 'jellylily' | 'emberpepper' | 'starbloom' | 'geocactus' | 'inkberry'
  | 'mistfern' | 'frostbell' | 'emberlily' | 'whisperbell'
  | 'teabush'
  | 'honeymint' | 'moonstar' | 'steamflower' | 'nightberry' | 'goldoolong';

export type PlantSource = 'garden' | 'weeds' | 'guest' | 'journey' | 'story' | 'cross';
/** Zeichenart der Pflanze (siehe PlantArt). */
export type PlantShape = 'herb' | 'daisy' | 'lily' | 'clover' | 'puff' | 'grass' | 'tree' | 'water' | 'pepper' | 'star' | 'cactus' | 'berry' | 'fern' | 'bell' | 'bush';

export interface PlantDef {
  id: PlantId;
  src: PlantSource;
  /** Minuten bis zur Blüte. */
  minutes: number;
  /** 1–4 Sterne Seltenheit (bestimmt die Ernte). */
  tier: 1 | 2 | 3 | 4;
  shape: PlantShape;
  /** Blüten- oder Fruchtfarbe, Blattfarbe, Akzent. */
  color: string;
  leaf: string;
  accent: string;
  species?: SpeciesId;
  sector?: Exclude<SectorId, 'home'>;
  parents?: [PlantId, PlantId];
}

export const PLANTS: PlantDef[] = [
  { id: 'mint', src: 'garden', minutes: 20, tier: 1, shape: 'herb', color: '#DDF5E4', leaf: '#7FC99A', accent: '#5E8A45' },
  { id: 'chamomile', src: 'garden', minutes: 30, tier: 1, shape: 'daisy', color: '#FFFFFF', leaf: '#9CC08B', accent: '#FFE08A' },
  { id: 'moonlily', src: 'garden', minutes: 45, tier: 2, shape: 'lily', color: '#A99BD6', leaf: '#8FA6D9', accent: '#FFF3B0' },
  { id: 'clover', src: 'weeds', minutes: 25, tier: 1, shape: 'clover', color: '#F2B5B0', leaf: '#6F9E55', accent: '#FFFFFF' },
  { id: 'dandelion', src: 'weeds', minutes: 40, tier: 2, shape: 'puff', color: '#FFD34D', leaf: '#8DB35E', accent: '#FFF8D6' },
  { id: 'cometgrass', src: 'weeds', minutes: 35, tier: 1, shape: 'grass', color: '#A9D8E0', leaf: '#6FA88C', accent: '#FFFFFF' },
  { id: 'lemontree', src: 'guest', species: 'crew', minutes: 90, tier: 2, shape: 'tree', color: '#FFE08A', leaf: '#7FA66A', accent: '#E9C23B' },
  { id: 'jellylily', src: 'guest', species: 'glorbs', minutes: 60, tier: 2, shape: 'water', color: '#F2B5B0', leaf: '#3E9C7E', accent: '#9FE0C9' },
  { id: 'emberpepper', src: 'guest', species: 'vexari', minutes: 60, tier: 2, shape: 'pepper', color: '#E86A3A', leaf: '#6B8F4A', accent: '#FFB347' },
  { id: 'starbloom', src: 'guest', species: 'lumids', minutes: 75, tier: 2, shape: 'star', color: '#FFE08A', leaf: '#9CC08B', accent: '#FFF8D6' },
  { id: 'geocactus', src: 'guest', species: 'pebbles', minutes: 120, tier: 3, shape: 'cactus', color: '#A99BD6', leaf: '#7E9C6B', accent: '#DDF0F5' },
  { id: 'inkberry', src: 'guest', species: 'squids', minutes: 90, tier: 2, shape: 'berry', color: '#4B4F9E', leaf: '#5E8A6F', accent: '#A9B8F0' },
  { id: 'mistfern', src: 'journey', sector: 'nebula', minutes: 80, tier: 3, shape: 'fern', color: '#E6F7FA', leaf: '#7FB5A8', accent: '#C9EDE6' },
  { id: 'frostbell', src: 'journey', sector: 'frost', minutes: 80, tier: 3, shape: 'bell', color: '#DDF0F5', leaf: '#8FB8C4', accent: '#A9D8E0' },
  { id: 'emberlily', src: 'journey', sector: 'ember', minutes: 80, tier: 3, shape: 'lily', color: '#E86A3A', leaf: '#7A8F4A', accent: '#FFE08A' },
  { id: 'whisperbell', src: 'journey', sector: 'quiet', minutes: 80, tier: 3, shape: 'bell', color: '#5B6FB8', leaf: '#6F8FA8', accent: '#FFE08A' },
  { id: 'teabush', src: 'story', minutes: 180, tier: 3, shape: 'bush', color: '#FFFFFF', leaf: '#4F7F3E', accent: '#FFE08A' },
  { id: 'honeymint', src: 'cross', parents: ['mint', 'chamomile'], minutes: 50, tier: 3, shape: 'herb', color: '#FFE08A', leaf: '#8CCB7A', accent: '#E9A23B' },
  { id: 'moonstar', src: 'cross', parents: ['moonlily', 'starbloom'], minutes: 100, tier: 4, shape: 'star', color: '#A99BD6', leaf: '#8FA6D9', accent: '#FFE08A' },
  { id: 'steamflower', src: 'cross', parents: ['emberpepper', 'frostbell'], minutes: 100, tier: 4, shape: 'bell', color: '#F2B5B0', leaf: '#8FB8A4', accent: '#FFFFFF' },
  { id: 'nightberry', src: 'cross', parents: ['inkberry', 'moonlily'], minutes: 100, tier: 4, shape: 'berry', color: '#2E2F5B', leaf: '#5E7F8F', accent: '#FFE08A' },
  { id: 'goldoolong', src: 'cross', parents: ['teabush', 'dandelion'], minutes: 240, tier: 4, shape: 'bush', color: '#FFD34D', leaf: '#6B8F3E', accent: '#FFF3B0' },
];

export const plantDef = (id: PlantId) => PLANTS.find((p) => p.id === id)!;
export const PLANT_IDS = PLANTS.map((p) => p.id);
export const HYBRIDS = PLANTS.filter((p) => p.parents);

export interface Pot { plant: PlantId; at: number }
export interface PlantState {
  seeds: Partial<Record<PlantId, number>>;
  pots: (Pot | null)[];
  /** Je Pflanze: Ernten insgesamt und goldene Blüten. */
  grown: Partial<Record<PlantId, { n: number; gold: number }>>;
  /** Schon geschenkte Samen (Gäste, Sektoren, Geschichte, Start), damit jedes Geschenk nur einmal kommt. */
  gifts: string[];
  /** Kreuzungsversuche je Paar (ab dem dritten klappt es sicher). */
  tries: Record<string, number>;
  /** Hinweise für den Tick (werden als Ereignis gemeldet und geleert). */
  news: { plant: PlantId; n: number; from: string }[];
}

export const newPlants = (): PlantState => ({ seeds: {}, pots: [], grown: {}, gifts: [], tries: {}, news: [] });

export function migratePlants(raw: Partial<PlantState> | undefined): PlantState {
  const b = newPlants();
  if (!raw) return b;
  return {
    seeds: { ...(raw.seeds ?? {}) },
    pots: (raw.pots ?? []).map((p) => (p && PLANT_IDS.includes(p.plant) ? { ...p } : null)),
    grown: Object.fromEntries(Object.entries(raw.grown ?? {}).map(([k, v]) => [k, { ...v }])),
    gifts: [...(raw.gifts ?? [])],
    tries: { ...(raw.tries ?? {}) },
    news: [],
  };
}

const MIN = 60_000;
export const SEED_MAX = 9;
export const POTS_MAX = 6;
/** Chance auf eine goldene Blüte je Ernte. */
export const GOLD_CHANCE = 0.08;
/** Chance auf einen Kreuzungssamen, wenn zwei passende Nachbarn blühen (der dritte Versuch klappt sicher). */
export const CROSS_CHANCE = 0.4;
export const CROSS_SURE = 3;

/** Der Pflanztisch steht im Gewächshaus, sobald es einen Kräutergarten gibt. */
export const plantsUnlocked = (s: GameState) => s.buildings.garden > 0 || s.plants.pots.some((p) => p) || Object.keys(s.plants.grown).length > 0;

/** Töpfe: zwei auf Stufe 1, einer mehr je Gewächshausstufe, höchstens sechs. */
export function potCount(s: GameState): number {
  return Math.min(POTS_MAX, s.greenhouse.level + 1);
}

/** Töpfe an die aktuelle Anzahl anpassen. Belegte Töpfe bleiben immer stehen (z. B. nach einer Reise). */
export function syncPots(s: GameState): void {
  const n = potCount(s);
  const pots = s.plants.pots;
  while (pots.length < n) pots.push(null);
  while (pots.length > n && pots[pots.length - 1] === null) pots.pop();
}

export function growMs(s: GameState, id: PlantId): number {
  return plantDef(id).minutes * MIN * (s.plants.grown && plantsComplete(s) ? 0.75 : 1);
}

/** 0..1 bis zur Blüte. */
export function potProgress(s: GameState, pot: Pot, now: number): number {
  return Math.min(1, Math.max(0, (now - pot.at) / growMs(s, pot.plant)));
}
export const potReady = (s: GameState, pot: Pot | null, now: number) => !!pot && potProgress(s, pot, now) >= 1;
export function potLeft(s: GameState, pot: Pot, now: number): number {
  return Math.max(0, pot.at + growMs(s, pot.plant) - now);
}
/** Wachstumsstufe für die Zeichnung: 0 Samen, 1 Keimling, 2 Pflanze, 3 Knospe, 4 Blüte. */
export function potStage(s: GameState, pot: Pot, now: number): number {
  const p = potProgress(s, pot, now);
  return p >= 1 ? 4 : p >= 0.66 ? 3 : p >= 0.3 ? 2 : p >= 0.05 ? 1 : 0;
}

export const seedCount = (s: GameState, id: PlantId) => s.plants.seeds[id] ?? 0;
export const plantGrown = (s: GameState, id: PlantId) => (s.plants.grown[id]?.n ?? 0) > 0;
export const plantGold = (s: GameState, id: PlantId) => (s.plants.grown[id]?.gold ?? 0) > 0;
/** Gesichtet: schon einen Samen gehabt (oder geerntet). */
export const plantSeen = (s: GameState, id: PlantId) => plantGrown(s, id) || seedCount(s, id) > 0 || s.plants.pots.some((p) => p?.plant === id);
export const plantsComplete = (s: GameState) => PLANTS.every((p) => plantGrown(s, p.id));

/** Samen dazulegen (höchstens SEED_MAX je Sorte). Gibt die tatsächliche Zahl zurück. */
export function addSeeds(s: GameState, id: PlantId, n: number, from: string): number {
  const have = seedCount(s, id);
  const add = Math.max(0, Math.min(SEED_MAX - have, Math.floor(n)));
  if (add <= 0) return 0;
  s.plants.seeds = { ...s.plants.seeds, [id]: have + add };
  s.plants.news.push({ plant: id, n: add, from });
  return add;
}

function giftOnce(s: GameState, key: string, id: PlantId, n: number): void {
  if (s.plants.gifts.includes(key)) return;
  s.plants.gifts = [...s.plants.gifts, key];
  addSeeds(s, id, n, key.split(':')[0]);
}

/** Geschenke prüfen: Start, Stammgäste ab Gunststufe 2, neue Sektoren, Hauptgeschichte. Läuft im Tick. */
export function syncPlantGifts(s: GameState): void {
  if (!plantsUnlocked(s)) return;
  syncPots(s);
  giftOnce(s, 'start:mint', 'mint', 2);
  for (const p of PLANTS) {
    if (p.species && hasArrived(s, p.species) && favorLevel(s, p.species) >= 2) giftOnce(s, `guest:${p.species}`, p.id, 1);
    if (p.sector && (s.journey.sector === p.sector || s.journey.visited.includes(p.sector))) giftOnce(s, `journey:${p.sector}`, p.id, 1);
  }
  if (s.story.main >= 3) giftOnce(s, 'story:teabush', 'teabush', 1);
}

/** Gartenrunde: ein Samen eines freien Gartenkrauts, ab 60 Punkten zwei. */
export function gardenSeeds(s: GameState, points: number, rng: Rng = Math.random): void {
  if (points <= 0 || !plantsUnlocked(s)) return;
  const pool: PlantId[] = ['mint', 'chamomile'];
  if (s.garden.best >= 40) pool.push('moonlily');
  const n = points >= 60 ? 2 : 1;
  for (let i = 0; i < n; i++) addSeeds(s, pool[Math.floor(rng() * pool.length)], 1, 'garden');
}

/** Unkraut jäten: ab 8 gezupften Büscheln ein Samen, ab 15 mit etwas Glück eine Goldene Pusteblume. */
export function weedSeeds(s: GameState, pulled: number, rng: Rng = Math.random): void {
  if (pulled < 8 || !plantsUnlocked(s)) return;
  addSeeds(s, rng() < 0.5 ? 'clover' : 'cometgrass', 1, 'weeds');
  if (pulled >= 15 && rng() < 0.35) addSeeds(s, 'dandelion', 1, 'weeds');
}

export function plantSeed(s: GameState, idx: number, id: PlantId, now: number): boolean {
  syncPots(s);
  if (idx < 0 || idx >= potCount(s) || s.plants.pots[idx] || seedCount(s, id) <= 0) return false;
  s.plants.seeds = { ...s.plants.seeds, [id]: seedCount(s, id) - 1 };
  s.plants.pots[idx] = { plant: id, at: now };
  return true;
}

const pairKey = (a: PlantId, b: PlantId) => [a, b].sort().join('+');

/** Welche Kreuzung zwei Pflanzen ergeben könnten. */
export function crossOf(a: PlantId, b: PlantId): PlantDef | undefined {
  return HYBRIDS.find((h) => h.parents && pairKey(h.parents[0], h.parents[1]) === pairKey(a, b));
}

/** Blühende Nachbarn, mit denen eine Kreuzung möglich ist. */
export function crossPartners(s: GameState, idx: number, now: number): { idx: number; hybrid: PlantDef }[] {
  const pot = s.plants.pots[idx];
  if (!pot || !potReady(s, pot, now)) return [];
  const out: { idx: number; hybrid: PlantDef }[] = [];
  for (const j of [idx - 1, idx + 1]) {
    const other = s.plants.pots[j];
    if (!other || !potReady(s, other, now)) continue;
    const h = crossOf(pot.plant, other.plant);
    if (h) out.push({ idx: j, hybrid: h });
  }
  return out;
}

export interface HarvestResult { plant: PlantId; gold: boolean; first: boolean; seeds: number; herbs: number; coins: number; cross: PlantId | null }

/** Ernten: Eintrag im Herbarium, Samen zurück, Kräuter für die Vorratskammer, ein paar Münzen, vielleicht eine Kreuzung. */
export function harvestPot(s: GameState, idx: number, now: number, rng: Rng = Math.random): HarvestResult | null {
  const pot = s.plants.pots[idx];
  if (!pot || !potReady(s, pot, now)) return null;
  const d = plantDef(pot.plant);
  let cross: PlantId | null = null;
  for (const c of crossPartners(s, idx, now)) {
    const key = pairKey(pot.plant, s.plants.pots[c.idx]!.plant);
    const tries = (s.plants.tries[key] ?? 0) + 1;
    if (tries >= CROSS_SURE || rng() < CROSS_CHANCE) {
      s.plants.tries = { ...s.plants.tries, [key]: 0 };
      if (addSeeds(s, c.hybrid.id, 1, 'cross') > 0 || seedCount(s, c.hybrid.id) >= SEED_MAX) { cross = c.hybrid.id; break; }
    } else s.plants.tries = { ...s.plants.tries, [key]: tries };
  }
  const gold = rng() < GOLD_CHANCE;
  const prev = s.plants.grown[pot.plant];
  const first = !prev?.n;
  s.plants.grown = { ...s.plants.grown, [pot.plant]: { n: (prev?.n ?? 0) + 1, gold: (prev?.gold ?? 0) + (gold ? 1 : 0) } };
  s.plants.pots[idx] = null;
  syncPots(s);
  // Eigene Samen: einer zurück, mit etwas Glück zwei; Kreuzungen geben seltener Samen zurück.
  const back = d.src === 'cross' ? (rng() < 0.5 ? 1 : 0) : rng() < 0.3 ? 2 : 1;
  const seeds = addSeedsQuiet(s, pot.plant, back);
  const herbs = addPantry(s, 'herbs', (gold ? 2 : 1) * (d.tier >= 3 ? 2 : 1));
  const coins = Math.max(25 * d.tier, steadyTps(s) * 40 * d.tier * (gold ? 3 : 1));
  earn(s, coins);
  return { plant: pot.plant, gold, first, seeds, herbs, coins, cross };
}

function addSeedsQuiet(s: GameState, id: PlantId, n: number): number {
  const have = seedCount(s, id);
  const add = Math.max(0, Math.min(SEED_MAX - have, n));
  if (add > 0) s.plants.seeds = { ...s.plants.seeds, [id]: have + add };
  return add;
}

/** Wie viele Töpfe gerade blühen (für Aktivitäten und Hinweise). */
export function bloomingPots(s: GameState, now: number): number {
  return s.plants.pots.filter((p) => potReady(s, p, now)).length;
}
