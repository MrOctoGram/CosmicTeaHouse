// v1.20 Tee-Expeditionen: Stammgäste fliegen mit fliegendem Teegeschirr zu fernen Planeten.
// Reisen laufen in echter Zeit (auch wenn das Spiel zu ist), können nie scheitern und bringen
// Fernzutaten, Münzen und eine Postkarte mit. Fernzutaten veredeln Tee im Teekeller oder werden
// in der Vorratskammer zum Fernaufguss.
// Achtung: engine.ts importiert diese Datei; Werte aus engine.ts nur innerhalb von Funktionen benutzen.
import type { GameState, SectorId } from './engine';
import { hasArrived, steadyTps, MAIN_CHAPTERS } from './engine';
import type { SpeciesId } from './data';
import { isFarSpecies } from './data';
import { addPantry } from './pantry';

export type Biome = 'flower' | 'ice' | 'fire' | 'light' | 'rock' | 'ocean';
export const BIOMES: Biome[] = ['flower', 'ice', 'fire', 'light', 'rock', 'ocean'];
export type Region = SectorId | 'secret';
export type PlanetId = 'candy' | 'cloud' | 'smoke' | 'glimmer' | 'mycel' | 'comet' | 'aurora' | 'cinnamon' | 'dunes' | 'whisper' | 'lighthouse' | 'garden';
export type FarItem = 'kandis' | 'cloudmint' | 'smokesalt' | 'mistberry' | 'morel' | 'cometsnow' | 'aurorahoney' | 'cinnamon' | 'sundate' | 'moonkelp' | 'beaconleaf' | 'firstleaf';
export type ShipId = 'saucer' | 'jug' | 'sugar' | 'black';

export interface PlanetDef {
  id: PlanetId;
  region: Region;
  minutes: number;
  biomes: Biome[];
  item: FarItem;
  /** Lage auf der Sternkarte (0..100 × 0..60). */
  x: number;
  y: number;
  color: string;
  accent: string;
  ring?: boolean;
}

export const PLANETS: PlanetDef[] = [
  { id: 'candy', region: 'home', minutes: 10, biomes: ['ice', 'light'], item: 'kandis', x: 40, y: 25, color: '#F2B5B0', accent: '#FFF8D6' },
  { id: 'cloud', region: 'home', minutes: 30, biomes: ['flower'], item: 'cloudmint', x: 61, y: 20, color: '#A9D8E0', accent: '#FFFFFF' },
  { id: 'smoke', region: 'home', minutes: 60, biomes: ['fire', 'rock'], item: 'smokesalt', x: 59, y: 44, color: '#B07A4A', accent: '#E9A23B' },
  { id: 'glimmer', region: 'nebula', minutes: 60, biomes: ['flower', 'ocean'], item: 'mistberry', x: 22, y: 14, color: '#A99BD6', accent: '#9CC08B' },
  { id: 'mycel', region: 'nebula', minutes: 120, biomes: ['flower', 'rock'], item: 'morel', x: 10, y: 28, color: '#7E5BA6', accent: '#FFE08A', ring: true },
  { id: 'comet', region: 'frost', minutes: 60, biomes: ['ice'], item: 'cometsnow', x: 76, y: 10, color: '#E6F7FA', accent: '#A9D8E0' },
  { id: 'aurora', region: 'frost', minutes: 240, biomes: ['ice', 'light'], item: 'aurorahoney', x: 90, y: 24, color: '#5B7DB8', accent: '#9CE0B8', ring: true },
  { id: 'cinnamon', region: 'ember', minutes: 120, biomes: ['fire'], item: 'cinnamon', x: 80, y: 46, color: '#C8693F', accent: '#FFB36B' },
  { id: 'dunes', region: 'ember', minutes: 240, biomes: ['fire', 'rock'], item: 'sundate', x: 92, y: 54, color: '#E9C46A', accent: '#C8693F' },
  { id: 'whisper', region: 'quiet', minutes: 120, biomes: ['ocean', 'light'], item: 'moonkelp', x: 22, y: 48, color: '#3D5A9E', accent: '#A9D8E0' },
  { id: 'lighthouse', region: 'quiet', minutes: 480, biomes: ['light', 'rock'], item: 'beaconleaf', x: 8, y: 54, color: '#6B7F5A', accent: '#FFE08A' },
  { id: 'garden', region: 'secret', minutes: 480, biomes: ['flower', 'ice', 'fire', 'light', 'rock', 'ocean'], item: 'firstleaf', x: 50, y: 6, color: '#9CC08B', accent: '#F2B5B0', ring: true },
];
export const FAR_ITEMS: FarItem[] = PLANETS.map((p) => p.item);
export const CARDS_PER_PLANET = 3;
export const planetDef = (id: PlanetId) => PLANETS.find((p) => p.id === id)!;

/** Lieblingslandschaft der Stammgäste (+1 Fund, wenn der Planet sie hat). */
export const AFFINITY: Record<SpeciesId, Biome> = {
  crew: 'flower', glorbs: 'ice', vexari: 'fire', lumids: 'light', pebbles: 'rock', squids: 'ocean',
  // Sektorgäste reisen nicht mit (sie sind selbst nur zu Besuch), die Einträge halten nur die Tabelle vollständig.
  moths: 'light', tardis: 'ice', newts: 'fire', whales: 'ocean',
};

/** Fernaufguss: jede Zutat wirkt anders. */
export const FAR_BREW: Record<FarItem, { prod: number; click: number; minutes: number }> = {
  kandis: { prod: 1, click: 2, minutes: 10 },
  cloudmint: { prod: 1.2, click: 1, minutes: 30 },
  smokesalt: { prod: 1.3, click: 1, minutes: 45 },
  mistberry: { prod: 1.5, click: 1, minutes: 20 },
  morel: { prod: 1.3, click: 1, minutes: 60 },
  cometsnow: { prod: 2, click: 1, minutes: 10 },
  aurorahoney: { prod: 1.6, click: 1, minutes: 60 },
  cinnamon: { prod: 1, click: 4, minutes: 20 },
  sundate: { prod: 3, click: 1, minutes: 5 },
  moonkelp: { prod: 1.4, click: 1, minutes: 45 },
  beaconleaf: { prod: 2, click: 1, minutes: 45 },
  firstleaf: { prod: 2.5, click: 2, minutes: 60 },
};
export const FAR_BUFF = 'farbrew';

export const HARBOR_COSTS = [0, 250_000, 5_000_000, 100_000_000, 2_000_000_000];
export const HARBOR_MAX = HARBOR_COSTS.length;
export const FAR_MAX = 99;
export const LUCK_BASE = 0.15;
export const LUCK_BLUBB = 0.15;
/** Münzen je Reise: Anteil der Produktion in der Reisezeit. */
export const COIN_SHARE = 1 / 3;
export const COIN_SHARE_ZIX = 0.5;
/** Dauerhafter Bonus je entdecktem Planeten (Sternatlas). */
export const ATLAS_BONUS = 0.01;
export const PROVISION_COST = 2;

export interface Trip {
  id: number;
  ship: ShipId;
  planet: PlanetId;
  crew: SpeciesId[];
  herbs: boolean;
  cookies: boolean;
  start: number;
  end: number;
  /** Im eigenen Sektor gestartet (Heimvorteil, beim Start festgehalten). */
  home: boolean;
  notified?: boolean;
}

export interface ExpeditionState {
  /** Ausbaustufe des Hafens (beginnt nach einer Sternenreise neu). */
  level: number;
  /** Der Hafen war schon einmal offen (bleibt über Reisen). */
  ever: boolean;
  trips: Trip[];
  nextId: number;
  stock: Record<FarItem, number>;
  /** Sternatlas: entdeckte Planeten, gelesene Postkarten je Planet, je gefundene Zutaten. */
  planets: PlanetId[];
  cards: Partial<Record<PlanetId, number>>;
  found: FarItem[];
  sent: number;
  brews: number;
}

const zeroStock = () => Object.fromEntries(FAR_ITEMS.map((i) => [i, 0])) as Record<FarItem, number>;
export const newExpeditions = (): ExpeditionState => ({
  level: 1, ever: false, trips: [], nextId: 1, stock: zeroStock(), planets: [], cards: {}, found: [], sent: 0, brews: 0,
});

export function migrateExpeditions(raw: Partial<ExpeditionState> | undefined): ExpeditionState {
  const b = newExpeditions();
  if (!raw) return b;
  return {
    ...b, ...raw,
    trips: (raw.trips ?? []).map((t) => ({ ...t, crew: [...t.crew] })),
    stock: { ...b.stock, ...(raw.stock ?? {}) },
    planets: [...(raw.planets ?? [])],
    cards: { ...(raw.cards ?? {}) },
    found: [...(raw.found ?? [])],
  };
}

/** Für die Sternenreise: alles bleibt, nur der Hafen beginnt wieder auf Stufe 1. */
export function carryExpeditions(e: ExpeditionState): ExpeditionState {
  return { ...migrateExpeditions(JSON.parse(JSON.stringify(e))), level: 1 };
}

// ---------- Hafen ----------

export function harborUnlocked(s: GameState): boolean {
  return s.expeditions.ever || hasArrived(s, 'vexari');
}

/** Merkt sich, dass der Hafen offen ist (gibt true zurück, wenn er gerade neu aufging). */
export function syncHarbor(s: GameState): boolean {
  if (s.expeditions.ever || !hasArrived(s, 'vexari')) return false;
  s.expeditions.ever = true;
  return true;
}

export function harborNextCost(s: GameState): number | null {
  return s.expeditions.level >= HARBOR_MAX ? null : HARBOR_COSTS[s.expeditions.level];
}

export function upgradeHarbor(s: GameState): boolean {
  const cost = harborNextCost(s);
  if (cost === null || !harborUnlocked(s) || s.coins < cost) return false;
  s.coins -= cost;
  s.expeditions.level++;
  return true;
}

export const crewSeats = (s: GameState) => (s.expeditions.level >= 2 ? 3 : 2);
export const storyDone = (s: GameState) => s.story.main >= MAIN_CHAPTERS;

/** Die Flotte: Untertasse, ab Stufe 3 Milchkännchen, ab Stufe 5 Zuckerdose. Die Schwarze Kanne fliegt nur in den Teegarten. */
export function ships(s: GameState): ShipId[] {
  const out: ShipId[] = ['saucer'];
  if (s.expeditions.level >= 3) out.push('jug');
  if (s.expeditions.level >= 5) out.push('sugar');
  if (storyDone(s)) out.push('black');
  return out;
}

export const shipBusy = (s: GameState, ship: ShipId) => s.expeditions.trips.some((t) => t.ship === ship);

/** Das passende freie Schiff für ein Ziel (oder null). */
export function freeShip(s: GameState, planet: PlanetId): ShipId | null {
  if (planet === 'garden') return ships(s).includes('black') && !shipBusy(s, 'black') ? 'black' : null;
  return ships(s).find((sh) => sh !== 'black' && !shipBusy(s, sh)) ?? null;
}

export const crewBusy = (s: GameState, sp: SpeciesId) => s.expeditions.trips.some((t) => t.crew.includes(sp));
export const crewAvailable = (s: GameState, sp: SpeciesId) => !isFarSpecies(sp) && hasArrived(s, sp) && !crewBusy(s, sp);

// ---------- Sternkarte ----------

export const SECRET_NEEDS = 8;
export function planetVisible(s: GameState, id: PlanetId): boolean {
  const p = planetDef(id);
  if (p.region === 'home') return true;
  if (p.region === 'secret') return s.expeditions.planets.includes('garden') || (storyDone(s) && s.expeditions.planets.length >= SECRET_NEEDS);
  return s.journey.visited.includes(p.region);
}

export const isHome = (s: GameState, id: PlanetId) => planetDef(id).region === s.journey.sector && s.journey.sector !== 'home';

export interface TripPlan { planet: PlanetId; crew: SpeciesId[]; herbs: boolean; cookies: boolean }

/** Dauer in Millisekunden. */
export function tripDuration(s: GameState, plan: TripPlan): number {
  const p = planetDef(plan.planet);
  let m = p.minutes;
  if (p.region !== 'secret') {
    if (plan.crew.includes('crew')) m *= 0.85;
    if (plan.herbs) m *= 0.8;
    if (isHome(s, plan.planet)) m *= 0.7;
    if (s.expeditions.level >= 4) m *= 0.85;
  }
  return Math.round(m * 60_000);
}

export const matchesOf = (plan: TripPlan) => plan.crew.filter((sp) => planetDef(plan.planet).biomes.includes(AFFINITY[sp]));

/** Funde ohne Glücksfund. */
export function tripFinds(s: GameState, plan: TripPlan, home = isHome(s, plan.planet)): number {
  const p = planetDef(plan.planet);
  return 2 + matchesOf(plan).length + (home ? 1 : 0) + (plan.cookies ? 1 : 0) + (plan.crew.includes('lumids') && p.minutes >= 120 ? 1 : 0);
}

export const luckChance = (crew: SpeciesId[]) => LUCK_BASE + (crew.includes('glorbs') ? LUCK_BLUBB : 0);

export function tripCoins(s: GameState, crew: SpeciesId[], ms: number): number {
  return Math.floor(steadyTps(s) * (ms / 1000) * (crew.includes('vexari') ? COIN_SHARE_ZIX : COIN_SHARE));
}

export function canProvision(s: GameState, what: 'herbs' | 'cookies'): boolean {
  return s.pantry.items[what === 'herbs' ? 'herbs' : 'bait'] >= PROVISION_COST;
}

export type StartError = 'locked' | 'planet' | 'ship' | 'crew' | 'provisions';
export function checkPlan(s: GameState, plan: TripPlan): StartError | null {
  if (!harborUnlocked(s)) return 'locked';
  if (!planetVisible(s, plan.planet)) return 'planet';
  if (!freeShip(s, plan.planet)) return 'ship';
  const seats = plan.planet === 'garden' ? 3 : crewSeats(s);
  if (plan.crew.length < 1 || plan.crew.length > seats || new Set(plan.crew).size !== plan.crew.length || plan.crew.some((sp) => !crewAvailable(s, sp))) return 'crew';
  if ((plan.herbs && !canProvision(s, 'herbs')) || (plan.cookies && !canProvision(s, 'cookies'))) return 'provisions';
  return null;
}

export function startTrip(s: GameState, plan: TripPlan, now: number): Trip | null {
  if (checkPlan(s, plan)) return null;
  const e = s.expeditions;
  // Opa Gneis ist sparsam: Mit ihm an Bord kommt der Proviant unverbraucht zurück.
  if (!plan.crew.includes('pebbles')) {
    if (plan.herbs) s.pantry.items.herbs -= PROVISION_COST;
    if (plan.cookies) s.pantry.items.bait -= PROVISION_COST;
  }
  const trip: Trip = {
    id: e.nextId++, ship: freeShip(s, plan.planet)!, planet: plan.planet, crew: [...plan.crew],
    herbs: plan.herbs, cookies: plan.cookies, start: now, end: now + tripDuration(s, plan), home: isHome(s, plan.planet),
  };
  e.trips.push(trip);
  return trip;
}

export const tripDone = (t: Trip, now: number) => now >= t.end;
export const tripProgress = (t: Trip, now: number) => Math.min(1, Math.max(0, (now - t.start) / Math.max(1, t.end - t.start)));

export interface TripResult {
  planet: PlanetId;
  crew: SpeciesId[];
  item: FarItem;
  n: number;
  lucky: boolean;
  coins: number;
  /** Ink bringt Sternensalz (lange Reisen: Perlmutt) für die Vorratskammer mit. */
  sea: { item: 'seasalt' | 'pearl'; n: number } | null;
  card: number;
  firstVisit: boolean;
  newCard: boolean;
}

/** Ein zurückgekehrtes Schiff abholen. */
export function collectTrip(s: GameState, id: number, now: number, rng: () => number): TripResult | null {
  const e = s.expeditions;
  const idx = e.trips.findIndex((t) => t.id === id);
  if (idx < 0) return null;
  const t = e.trips[idx];
  if (!tripDone(t, now)) return null;
  e.trips.splice(idx, 1);
  const p = planetDef(t.planet);
  const lucky = rng() < luckChance(t.crew);
  const base = tripFinds(s, t, t.home);
  const n = Math.max(0, Math.min(FAR_MAX - e.stock[p.item], lucky ? base * 2 : base));
  e.stock[p.item] += n;
  const coins = tripCoins(s, t.crew, t.end - t.start);
  s.coins += coins;
  s.totalEarned += coins;
  let sea: TripResult['sea'] = null;
  if (t.crew.includes('squids')) {
    const item = p.minutes >= 240 ? 'pearl' : 'seasalt';
    const got = addPantry(s, item, 1);
    if (got > 0) sea = { item, n: got };
  }
  const firstVisit = !e.planets.includes(t.planet);
  if (firstVisit) e.planets.push(t.planet);
  if (!e.found.includes(p.item)) e.found.push(p.item);
  const read = e.cards[t.planet] ?? 0;
  const newCard = read < CARDS_PER_PLANET;
  const card = newCard ? read : Math.floor(rng() * CARDS_PER_PLANET);
  if (newCard) e.cards[t.planet] = read + 1;
  e.sent++;
  return { planet: t.planet, crew: [...t.crew], item: p.item, n, lucky, coins, sea, card, firstVisit, newCard };
}

/** Schiffe, die zurück sind und noch nicht gemeldet wurden (markiert sie als gemeldet). */
export function returnedNews(s: GameState, now: number): PlanetId[] {
  const out: PlanetId[] = [];
  for (const t of s.expeditions.trips) {
    if (!t.notified && tripDone(t, now)) { t.notified = true; out.push(t.planet); }
  }
  return out;
}

export const waitingTrips = (s: GameState, now: number) => s.expeditions.trips.filter((t) => tripDone(t, now)).length;

// ---------- Fernzutaten ----------

/** Fernaufguss: eine Zutat brauen (ersetzt einen laufenden Fernaufguss, läuft neben dem Meeresaufguss). */
export function brewFar(s: GameState, item: FarItem): boolean {
  const e = s.expeditions;
  if (e.stock[item] < 1) return false;
  e.stock[item]--;
  const b = FAR_BREW[item];
  s.buffs = s.buffs.filter((x) => x.id !== FAR_BUFF);
  s.buffs.push({ id: FAR_BUFF, prodMult: b.prod, clickMult: b.click, until: s.time + b.minutes * 60 });
  e.brews++;
  return true;
}

export const farTotal = (s: GameState) => FAR_ITEMS.reduce((a, i) => a + s.expeditions.stock[i], 0);

// ---------- Sternatlas ----------

export const ATLAS_PLANETS = PLANETS.length;
export const ATLAS_CARDS = PLANETS.length * CARDS_PER_PLANET;
export const cardsRead = (s: GameState) => PLANETS.reduce((a, p) => a + (s.expeditions.cards[p.id] ?? 0), 0);
export const atlasComplete = (s: GameState) => cardsRead(s) >= ATLAS_CARDS;

export function atlasMultiplier(s: GameState): number {
  return 1 + ATLAS_BONUS * (s.expeditions?.planets.length ?? 0);
}
