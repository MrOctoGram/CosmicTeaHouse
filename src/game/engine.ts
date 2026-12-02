// Reine Spiellogik ohne Oberfläche und ohne Texte.
// Wird vom Spiel, von den Tests und von der Balancing-Simulation genutzt.
import { PantryState, PantryItem, newPantry, migratePantry, addPantry, gardenHerbs, useCompost, weedsCompost, useHerbs, bakeBait, useBait, fishIngredient, HERB_UNLOCK } from './pantry';
import { MEMENTOS, GIFT_COUNT, PHOTO_COUNT, giftsOwned, photosOwned, newMementos } from './mementos';
import { PotOutfitChoice, isOutfitChoice } from './potmind';
import { CellarState, newCellar, cellarMultiplier, cellarLegends } from './cellar';
import { ExpeditionState, newExpeditions, migrateExpeditions, carryExpeditions, atlasMultiplier, syncHarbor, ATLAS_PLANETS, atlasComplete } from './expeditions';
import { allBooksComplete, DexState, DexEvent, newDex, migrateDex, syncDex, dexMultiplier, dexTeeduft, dexOrderMult, dexCookieMult, dexHerbMult, dexFishMult, recordBake, recordWish } from './dex';
import { PlantState, PlantId, newPlants, migratePlants, syncPlantGifts, gardenSeeds, weedSeeds } from './herbarium';
import { BondState, newBonds, migrateBonds, tickBonds, bondMoments, pairsComplete, quarrelsSettled, BOND_STEPS, LOVE_WEDDING, PAIRS } from './bonds';
import { ContestState, newContest, migrateContest, contestMultiplier, tickContest, wonCount, contestDone } from './contest';
import {
  FestState, newFest, migrateFest, festTick, festOffline, festProdMult, festStarMult, festClickMult, festIngredient, festOrderGapMult,
  festOrderRewardMult, festOrderSpecies, festGardenMult, festRareFishMult, festFishMult, festNibbleMult, festPairMult, festCriticGapMult, festFavorMult,
} from './festivals';
import { GrandState, InviteId, migrateGrand, newGrand, rebaseBitter, steepMultiplier, tickGrand } from './finale';
import {
  FarState, MasterId, newFar, newFarRun, migrateFar, canArrive, hasTrioPot, discoverMaster, masterMult, masterOnMenu, pairAt, PAIR_FAVORITE_MULT,
  checkPairs, checkStamps, checkNotes, farScentPoints, farGuestStars, farGuestClick, farGuestFavor, farGuestOffline, treasureMult, farFriends, MASTERS, PAIRS as FAR_PAIRS, STAMPS, MASTER_EFFECT,
} from './far';
import {
  ARRIVAL_RAMP_SECONDS, Aroma, BASES, BUILDINGS, BUILDING_STAGES, BUILDING_UPGRADE_TIERS, BUILDING_EXTRA_TIERS, BUILDING_EXTRA_MULT, BUILDING_EXTRA_PRICE, BuildingId, CRITIC_STARS_MAX,
  CRITIC_WINDOW_SECONDS, INGREDIENTS, IngredientId, MENU_BASE_STRENGTH, MISC_UPGRADES, OFFLINE_CAP_HOURS,
  OFFLINE_EFFICIENCY, PRICE_GROWTH, PROTOTYPE_GOAL, REGULAR_FROM_LEVEL, Recipe, SIGNATURES, SPECIES,
  STORY_CHAPTERS, SignatureDef, CORE_SPECIES, DecorId, SpeciesDef, SpeciesId, Temp, UNDO_SECONDS, favorThreshold,
} from './data';
import {
  TalentState, newTalents, syncTalents, TalentTree, talentProdMult, talentClickMult, talentOrderMult, talentBuffTime, talentMinigameMult, talentMasteryXp, talentCooldownMult, talentPirateCoins,
} from './talents';

export type Rng = () => number;

export interface Buff {
  id: 'rush' | 'ceremony' | 'herbs' | 'comet' | 'seabrew' | 'farbrew';
  prodMult: number;
  clickMult: number;
  until: number;
}

export interface Star {
  x: number; // 0..1 relativ zur Szene
  y: number;
  until: number;
  /** v1.5: kleiner Stern aus einem Sternenregen. */
  mini?: boolean;
}

export interface Critic {
  temp: Temp;
  aroma: Aroma;
  until: number;
}

export interface UndoInfo {
  buildingId: BuildingId;
  count: number;
  spent: number;
  until: number;
}

type PerSpecies<T> = Record<SpeciesId, T>;

export type CupKind = 'cup' | 'mug' | 'glass' | 'bowl' | 'goblet' | 'saucer';
export const CUP_KINDS: CupKind[] = ['cup', 'saucer', 'mug', 'glass', 'bowl', 'goblet'];
export type CupPattern = 'plain' | 'dots' | 'stripes' | 'rim';
export const CUP_PATTERNS: CupPattern[] = ['plain', 'dots', 'stripes', 'rim'];
export type FoamArt = 'none' | 'heart' | 'leaf' | 'spiral' | 'star' | 'tulip' | 'rosetta' | 'moon' | 'cat' | 'planet';
export const FOAM_ARTS: FoamArt[] = ['none', 'heart', 'leaf', 'spiral', 'star', 'tulip', 'rosetta', 'moon', 'cat', 'planet'];
export type SideTreat = 'none' | 'cookie' | 'macaron' | 'mooncake' | 'sugar';
export const SIDE_TREATS: SideTreat[] = ['none', 'cookie', 'macaron', 'mooncake', 'sugar'];
export const CUP_COLOR_COUNT = 8;

/** Selbst angerichtete Signatur-Tasse aus dem Anricht-Minispiel. */
export interface CupDecor {
  cup: number;
  pour: number;
  toppings: { kind: ToppingKind; x: number; y: number }[];
  kind?: CupKind;
  pattern?: CupPattern;
  art?: FoamArt;
  side?: SideTreat;
  /** Beste Gäste-Wertung (1–3 Sterne). */
  stars?: number;
}

export type ToppingKind = 'leaf' | 'blossom' | 'star' | 'lemon' | 'heart' | 'ice' | 'honey' | 'pearl' | 'moon' | 'ember' | 'sparkle' | 'spore' | 'crystal' | 'moss' | 'berry' | 'cloud' | 'wave';
export const TOPPINGS: ToppingKind[] = ['leaf', 'blossom', 'star', 'lemon', 'heart', 'ice', 'honey', 'pearl', 'moon', 'ember', 'sparkle', 'spore', 'crystal', 'moss', 'berry', 'cloud', 'wave'];
export const MAX_TOPPINGS = 7;
/** Welche Deko zu welcher Zutat passt. */
export const INGREDIENT_TOPPING: Record<IngredientId, ToppingKind> = {
  honey: 'honey', lemon: 'lemon', mint: 'leaf', comet_ice: 'ice', jelly_pearls: 'pearl', moon_sugar: 'moon',
  ember_pepper: 'ember', amber_resin: 'honey', roast_spores: 'spore', star_blossom: 'blossom', photon_nectar: 'sparkle', aurora_dew: 'star',
  geode_salt: 'crystal', moss_milk: 'moss', cave_honey: 'honey', ink_berry: 'berry', nebula_foam: 'cloud', tide_pepper: 'wave',
  lantern_pollen: 'sparkle', glacier_mint: 'leaf', smoke_vanilla: 'ember', hum_lavender: 'blossom',
  kluntje: 'crystal', tea_bud: 'leaf', stardust: 'sparkle', osmanthus: 'blossom',
};
/** Höchster Dauerbonus für den Kräutergarten aus dem Garten-Minispiel (+50 %). */
export const GARDEN_BONUS_MAX = 0.5;
/** So viele Punkte in der besten Runde ergeben den vollen Dauerbonus. */
export const GARDEN_FULL_POINTS = 100;
/** Spielzeit zwischen zwei Gartenrunden (20 Minuten). */
export const GARDEN_COOLDOWN = 20 * 60;
/** Frische Kräuter: kurzer Produktions-Boost nach jeder Runde. */
export const HERB_BOOST_SECONDS = 10 * 60;
export const HERB_BOOST_MAX = 0.3;
/** Mondlilien gibt es ab dieser Bestpunktzahl. */
export const MOONLILY_AT = 40;

export type HerbId = 'mint' | 'chamomile' | 'moonlily';
export interface HerbDef { id: HerbId; stageSeconds: number; waterSeconds: number; points: number; color: string; flower: string }
export const HERBS: HerbDef[] = [
  { id: 'mint', stageSeconds: 2.2, waterSeconds: 2, points: 1, color: '#7FC99A', flower: '#DDF5E4' },
  { id: 'chamomile', stageSeconds: 3.2, waterSeconds: 3, points: 2, color: '#9CC08B', flower: '#FFE08A' },
  { id: 'moonlily', stageSeconds: 4.6, waterSeconds: 4, points: 4, color: '#8FA6D9', flower: '#A99BD6' },
];

export interface GardenState {
  /** Mindestens eine Runde gespielt (schaltet die Blume für die Kanne frei). */
  played: boolean;
  /** Dauerbonus-Anteil 0..1 aus der besten Runde. */
  score: number;
  best: number;
  last: number;
  rounds: number;
  /** Ab dieser Spielzeit (s.time) ist der Garten wieder bereit. */
  readyAt: number;
}

export interface GardenResult { points: number; best: number; prevBest: number; newBest: boolean; score: number; boost: number }

// ---------- Teekanne gestalten (rein kosmetisch) ----------

export const TEAPOT_BODIES = ['#9CC08B', '#A9D8E0', '#F2B5B0', '#A99BD6', '#FFE08A', '#5B7DB8', '#FBF4E6'];
export const TEAPOT_LIDS = ['#E9A23B', '#C8693F', '#F2B5B0', '#A99BD6', '#9CC08B', '#FFFFFF'];
export type TeapotPattern = 'plain' | 'dots' | 'stripes' | 'hearts' | 'stars' | 'checks' | 'waves' | 'moons';
export type TeapotFace = 'smile' | 'happy' | 'sleepy' | 'cat';
export type TeapotHat = 'none' | 'bow' | 'beanie' | 'flower' | 'crown' | 'party' | 'chef' | 'antenna' | 'mortar';
export type TeapotAcc = 'none' | 'scarf' | 'glasses' | 'freckles' | 'pearls' | 'monocle';
export const TEAPOT_PATTERNS: TeapotPattern[] = ['plain', 'dots', 'stripes', 'checks', 'hearts', 'stars', 'waves', 'moons'];
export const TEAPOT_FACES: TeapotFace[] = ['smile', 'happy', 'sleepy', 'cat'];
export const TEAPOT_HATS: TeapotHat[] = ['none', 'bow', 'beanie', 'party', 'flower', 'crown', 'chef', 'antenna', 'mortar'];
export const TEAPOT_ACCS: TeapotAcc[] = ['none', 'scarf', 'glasses', 'freckles', 'pearls', 'monocle'];
/** Musterfarbe; 0 = „klassisch“ (jedes Muster in seiner eigenen Farbe). */
export const TEAPOT_ACCENTS = ['', '#FFF8D6', '#F2B5B0', '#FFE08A', '#A9D8E0', '#9CC08B', '#C8693F', '#5B7DB8'];
export const TEAPOT_NAME_MAX = 14;

export interface TeapotStyle {
  body: number; lid: number; pattern: TeapotPattern; face: TeapotFace; hat: TeapotHat;
  /** v1.11: Musterfarbe, Accessoire und ein eigener Name (alles optional für alte Spielstände). */
  accent?: number; acc?: TeapotAcc; name?: string;
  /** v1.20: Saison-Outfit (automatisch nach Kalender, aus oder ein festes, schon gesehenes). */
  outfit?: PotOutfitChoice;
}

export const DEFAULT_TEAPOT: TeapotStyle = { body: 0, lid: 0, pattern: 'dots', face: 'smile', hat: 'none', accent: 0, acc: 'none', name: '' };

type TeapotPart = TeapotPattern | TeapotFace | TeapotHat | TeapotAcc;
/** Freischalt-Bedingungen für besondere Kannen-Teile; alles andere ist von Anfang an frei. */
export type TeapotLock = 'stars5' | 'garden' | 'lumids' | 'goal' | 'bakery' | 'fishing' | 'mastery' | 'achievements20' | 'dex';
export const TEAPOT_LOCKS: Partial<Record<TeapotPart, TeapotLock>> = {
  stars: 'stars5',
  flower: 'garden',
  cat: 'lumids',
  crown: 'goal',
  chef: 'bakery',
  waves: 'fishing',
  antenna: 'mastery',
  mortar: 'dex',
  moons: 'achievements20',
  monocle: 'achievements20',
};

export function teapotUnlocked(s: GameState, id: TeapotPart): boolean {
  const lock = TEAPOT_LOCKS[id];
  if (!lock) return true;
  if (s.journey?.unlocked?.includes(`pot-${id}`)) return true;
  if (lock === 'stars5') return s.starsCaught >= 5;
  if (lock === 'garden') return s.garden.played;
  if (lock === 'lumids') return hasArrived(s, 'lumids');
  if (lock === 'bakery') return s.bakery.rounds >= 3;
  if (lock === 'fishing') return s.fishing.rounds >= 3;
  if (lock === 'mastery') return MASTERY_GAMES.some((g) => masteryLevel(s, g) >= 3);
  if (lock === 'achievements20') return s.achievements.length >= 20;
  if (lock === 'dex') return allBooksComplete(s);
  return s.goalSeen || s.totalEarned >= PROTOTYPE_GOAL;
}

export function setTeapot(s: GameState, style: TeapotStyle): boolean {
  const cur = s.teapot;
  const acc = style.acc ?? 'none';
  const curParts: string[] = [cur.pattern, cur.face, cur.hat, cur.acc ?? 'none'];
  if (![style.pattern, style.face, style.hat, acc].every((id) => curParts.includes(id) || teapotUnlocked(s, id))) return false;
  if (!TEAPOT_PATTERNS.includes(style.pattern) || !TEAPOT_FACES.includes(style.face) || !TEAPOT_HATS.includes(style.hat) || !TEAPOT_ACCS.includes(acc)) return false;
  const accent = style.accent ?? 0;
  if (!TEAPOT_BODIES[style.body] || !TEAPOT_LIDS[style.lid] || accent < 0 || accent >= TEAPOT_ACCENTS.length) return false;
  if (style.outfit !== undefined && !isOutfitChoice(style.outfit)) return false;
  s.teapot = { ...style, accent, acc, name: cleanSignText(style.name, TEAPOT_NAME_MAX) };
  return true;
}

export interface GameState {
  version: 1;
  coins: number;
  totalEarned: number;
  clicks: number;
  clickEarned: number;
  buildings: Record<BuildingId, number>;
  upgrades: string[];
  arrived: Partial<PerSpecies<number>>;
  cups: PerSpecies<number>;
  readChapters: PerSpecies<number>;
  discovered: string[];
  myRecipes: Recipe[];
  menu: (Recipe | null)[];
  /** v1.9: Keks zum Tee je Platz der Tageskarte (Teigsorte oder leer). */
  menuCookies: (Dough | null)[];
  time: number;
  buffs: Buff[];
  star: Star | null;
  nextStarAt: number;
  lastStarAt: number;
  starsCaught: number;
  critic: Critic | null;
  nextCriticAt: number;
  criticStars: number;
  undo: UndoInfo | null;
  lastSaved: number;
  goalSeen: boolean;
  garden: GardenState;
  decor: Record<string, CupDecor>;
  teapot: TeapotStyle;
  /** Antworten in Geschichten: Schlüssel „spezies:kapitel“ → gewählte Antwort (0/1). */
  storyChoices: Record<string, number>;
  achievements: string[];
  shop: ShopStyle;
  cupsGame: { readyAt: number; best: number; rounds: number };
  greenhouse: GreenhouseState;
  kitchen: KitchenState;
  /** v1.33 Teehaus-Ausbau: Größe des ganzen Teehauses (1 = ein Raum … 10 = riesige Station). */
  house: number;
  /** Rein kosmetisch: ausgeblendete Einrichtung, gewählte Varianten. Boni gelten unabhängig davon. */
  shopDecor: ShopDecorState;
  /** Sternenreise (Prestige): bleibt über alle Reisen erhalten. */
  journey: JourneyState;
  weedGame: { readyAt: number; best: number; rounds: number };
  /** v1.7: gesammelte Meisterschaftspunkte der ersten Minispiele (schalten Werkzeuge frei). */
  mastery: Record<MasteryGame, number>;
  /** v1.0: Sternenangeln, Keksbäckerei, Piratenabwehr, Bestellungen, Gästealbum. */
  fishing: FishingState;
  bakery: BakeryState;
  pirates: PirateState;
  orders: OrderState;
  /** gear: Ausrüstung je Sektor; v1.18 seen: erhaltene Geschenke/Fotos, shelf: im Laden aufgestellt. */
  album: { gear: string[]; seen?: string[]; shelf?: string[] };
  /** v1.1: Hauptgeschichte (Opa Oolongs Rezeptbuch), Bitten der Gäste, Plaudereien am Tresen. */
  story: StoryState;
  /** v1.5: Wie viele Sterne eines Sternenregens noch kommen. */
  shower: number;
  /** v1.5: Höchste erreichte Zehnerpotenz der Produktion pro Sekunde (für Rekord-Hinweise). */
  bestTpsExp: number;
  /** v1.6: Sekunden seit dem letzten automatischen Kauf. */
  autoBuyAt?: number;
  /** v1.15: Talentbaum (bleibt über alle Reisen erhalten). */
  talents: TalentState;
  /** v1.19: Vorratskammer, verbindet die Minispiele (bleibt über Reisen erhalten). */
  pantry: PantryState;
  /** v1.21: Postkarten am Tresen: Tag (daySeed), an dem die Karte eines Volks zuletzt gelesen wurde. */
  postcards: Record<string, number>;
  /** v1.17: Teekeller (bleibt über alle Reisen erhalten, reift in echter Zeit). */
  cellar: CellarState;
  /** v1.20 Ferne Gäste: Meisterrezepte, Traumpaare, Reisepass (bleibt über Reisen erhalten). */
  far: FarState;
  /** v1.20: Tee-Expeditionen (Atlas, Vorräte und laufende Reisen bleiben über alle Reisen erhalten). */
  expeditions: ExpeditionState;
  /** v1.20: Sammelbücher (bleiben über alle Reisen erhalten). */
  dex: DexState;
  /** v1.20: Pflanztisch und Herbarium (bleiben über alle Reisen erhalten, wachsen in echter Zeit). */
  plants: PlantState;
  /** v1.20: Feste und Wochenereignisse (bleibt über alle Reisen erhalten). */
  fest: FestState;
  /** v1.20: Freundschaften der Stammgäste und die Liebesgeschichte (bleibt über alle Reisen erhalten). */
  bonds?: BondState;
  /** v1.20: Teepokal gegen Silvio Samowar (bleibt über alle Reisen erhalten). */
  contest: ContestState;
  /** v1.20: Das Große Fest, Neuer Aufguss und Krümels Lehrjahr (bleibt über alle Reisen erhalten). */
  grand: GrandState;
}

export type GameEvent =
  | { type: 'arrival'; species: SpeciesId; first?: boolean }
  | { type: 'chapter'; species: SpeciesId }
  | { type: 'goal' }
  | { type: 'starSpawn' }
  | { type: 'starGone' }
  | { type: 'criticArrived' }
  | { type: 'criticSuccess' }
  | { type: 'criticGone' }
  | { type: 'gardenReady' }
  | { type: 'cupsReady' }
  | { type: 'weedsReady' }
  | { type: 'fishReady' }
  | { type: 'bakeReady' }
  | { type: 'piratesReady' }
  | { type: 'talentPoint'; tree: TalentTree }
  | { type: 'order'; species: SpeciesId }
  | { type: 'jarEmpty' }
  | { type: 'achievement'; id: string }
  | { type: 'pantry'; item: PantryItem; n: number }
  | { type: 'memento'; id: string }
  | { type: 'mainReady'; chapter: number }
  | { type: 'questReady'; species: SpeciesId }
  | { type: 'chat'; species: SpeciesId }
  | { type: 'record'; exp: number }
  | { type: 'autoStar'; reward: StarReward }
  | { type: 'autoOrder'; species: SpeciesId; coins: number }
  | { type: 'finale' }
  | { type: 'master'; id: MasterId }
  | { type: 'pair'; id: string }
  | { type: 'stamp'; id: string }
  | { type: 'note'; id: MasterId }
  | { type: 'trio' }
  | { type: 'harbor' }
  | { type: 'expedition'; planet: import('./expeditions').PlanetId }
  | { type: 'seeds'; plant: PlantId; n: number; from: string }
  | DexEvent
  | { type: 'fest'; kind: 'start' | 'visit' | 'holiday' | 'week' | 'weekDone'; id: string }
  | { type: 'bond'; pair: import('./bonds').PairId }
  | { type: 'love'; step: number }
  | { type: 'contest'; round: number }
  | { type: 'festInvites' }
  | { type: 'inviteDone'; id: InviteId }
  | { type: 'kruemelReady'; chapter: number };

const zeroSpecies = (): PerSpecies<number> => ({ crew: 0, glorbs: 0, vexari: 0, lumids: 0, pebbles: 0, squids: 0, moths: 0, tardis: 0, newts: 0, whales: 0 });

export function newGame(now = Date.now()): GameState {
  return {
    version: 1,
    coins: 0,
    totalEarned: 0,
    clicks: 0,
    clickEarned: 0,
    buildings: Object.fromEntries(BUILDINGS.map((b) => [b.id, 0])) as Record<BuildingId, number>,
    upgrades: [],
    arrived: { crew: 0 },
    cups: zeroSpecies(),
    readChapters: zeroSpecies(),
    discovered: [],
    myRecipes: [],
    menu: [],
    menuCookies: [],
    time: 0,
    buffs: [],
    star: null,
    nextStarAt: 150,
    lastStarAt: 0,
    starsCaught: 0,
    critic: null,
    nextCriticAt: 900,
    criticStars: 0,
    undo: null,
    lastSaved: now,
    goalSeen: false,
    garden: { played: false, score: 0, best: 0, last: 0, rounds: 0, readyAt: 0 },
    decor: {},
    teapot: { ...DEFAULT_TEAPOT },
    storyChoices: {},
    achievements: [],
    shop: { ...DEFAULT_SHOP },
    cupsGame: { readyAt: 0, best: 0, rounds: 0 },
    greenhouse: { level: 1, frame: 0, decor: ['path'] },
    kitchen: { level: 1, tiles: 0, decor: ['tins'] },
    house: 1,
    shopDecor: { hidden: [], variant: {} },
    journey: newJourney(),
    weedGame: { readyAt: 0, best: 0, rounds: 0 },
    mastery: { garden: 0, cups: 0, weeds: 0 },
    talents: newTalents(),
    pantry: newPantry(),
    postcards: {},
    cellar: newCellar(),
    far: newFar(),
    expeditions: newExpeditions(),
    dex: newDex(),
    plants: newPlants(),
    fest: newFest(now),
    bonds: newBonds(),
    contest: newContest(),
    grand: newGrand(),
    fishing: newFishing(),
    bakery: newBakery(),
    pirates: newPirates(),
    orders: newOrders(),
    story: newStory(),
    album: { gear: [] },
    shower: 0,
    bestTpsExp: 0,
  };
}

// ---------- Spezies und Gunst ----------

export function speciesDef(id: SpeciesId): SpeciesDef {
  return SPECIES.find((s) => s.id === id)!;
}

export function hasArrived(s: GameState, id: SpeciesId): boolean {
  return s.arrived[id] !== undefined;
}

export function favorLevel(s: GameState, id: SpeciesId): number {
  let level = 0;
  while (s.cups[id] >= favorThreshold(level + 1)) level++;
  return level;
}

export function favorProgress(s: GameState, id: SpeciesId): number {
  const lvl = favorLevel(s, id);
  const lo = lvl === 0 ? 0 : favorThreshold(lvl);
  const hi = favorThreshold(lvl + 1);
  return Math.min(1, (s.cups[id] - lo) / (hi - lo));
}

export function chaptersUnlocked(s: GameState, id: SpeciesId): number {
  const n = favorLevel(s, id) - REGULAR_FROM_LEVEL + 1;
  return Math.max(0, Math.min(STORY_CHAPTERS, n));
}

export function regularPresent(s: GameState, id: SpeciesId): boolean {
  return hasArrived(s, id) && favorLevel(s, id) >= REGULAR_FROM_LEVEL;
}

export function unreadChapter(s: GameState, id: SpeciesId): boolean {
  return chaptersUnlocked(s, id) > s.readChapters[id];
}

export function buildingDiscount(s: GameState): number {
  const pct = 0.01 * favorLevel(s, 'vexari') + 0.02 * chaptersUnlocked(s, 'vexari');
  return Math.max(0.5, 1 - pct);
}

export function starFrequency(s: GameState): number {
  return (1 + 0.03 * favorLevel(s, 'lumids') + 0.05 * chaptersUnlocked(s, 'lumids')) * (1 + upgradeSum(s, 'starPct')) * (hasPerk(s, 'compass') ? 1.4 : 1) * festStarMult(s) * farGuestStars(s) * masterMult(s, 'comet_tail');
}

// ---------- Gebäude ----------

export function buildingDef(id: BuildingId) {
  return BUILDINGS.find((b) => b.id === id)!;
}

export function buildingCost(s: GameState, id: BuildingId, count = 1): number {
  const def = buildingDef(id);
  const n = s.buildings[id] ?? 0;
  const first = def.baseCost * Math.pow(PRICE_GROWTH, n);
  const sum = count === 1 ? first : first * (Math.pow(PRICE_GROWTH, count) - 1) / (PRICE_GROWTH - 1);
  return Math.ceil(sum * buildingDiscount(s));
}

export function maxAffordable(s: GameState, id: BuildingId): number {
  if (buildingCost(s, id, 1) > s.coins) return 0;
  let lo = 1;
  let hi = 2;
  while (buildingCost(s, id, hi) <= s.coins && hi < 100_000) {
    lo = hi;
    hi *= 2;
  }
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (buildingCost(s, id, mid) <= s.coins) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function buildingUnlocked(s: GameState, index: number): boolean {
  if (index === 0) return true;
  const prev = BUILDINGS[index - 1];
  return (s.buildings[prev.id] ?? 0) > 0 || s.totalEarned >= BUILDINGS[index].baseCost * 0.5;
}

// ---------- Upgrades ----------

export interface UpgradeView {
  id: string;
  cost: number;
  /** Gebäude-Upgrade: Gebäude-ID und Stufe */
  building?: BuildingId;
  tier?: number;
  /** v1.5: Zwischen-Verbesserung (Stufe = Index in BUILDING_EXTRA_TIERS). */
  extra?: boolean;
  /** Sonstige Upgrades: Art und ggf. sichtbare Einrichtung (für das Symbol). */
  kind?: string;
  decor?: DecorId;
}

export function buildingStage(count: number): number {
  return BUILDING_STAGES.filter((n) => count >= n).length;
}

export function nextStageAt(count: number): number | null {
  return BUILDING_STAGES.find((n) => count < n) ?? null;
}

export function buildingUpgradeId(buildingId: BuildingId, tier: number): string {
  return `b:${buildingId}:${tier}`;
}

export function buildingUpgradeCost(buildingId: BuildingId, tier: number): number {
  return buildingDef(buildingId).baseCost * 50 * Math.pow(15, tier);
}

export function buildingExtraId(buildingId: BuildingId, tier: number): string {
  return `bx:${buildingId}:${tier}`;
}

/** Zwischen-Verbesserung: kostet ein Vielfaches des Gebäudepreises bei der Stückzahl, ab der sie erscheint. */
export function buildingExtraCost(buildingId: BuildingId, tier: number): number {
  return Math.ceil(buildingDef(buildingId).baseCost * Math.pow(PRICE_GROWTH, BUILDING_EXTRA_TIERS[tier]) * BUILDING_EXTRA_PRICE);
}

export function buildingUpgradeMult(s: GameState, buildingId: BuildingId): number {
  let m = 1;
  BUILDING_UPGRADE_TIERS.forEach((_, t) => {
    if (s.upgrades.includes(buildingUpgradeId(buildingId, t))) m *= 2;
  });
  BUILDING_EXTRA_TIERS.forEach((_, t) => {
    if (s.upgrades.includes(buildingExtraId(buildingId, t))) m *= BUILDING_EXTRA_MULT;
  });
  return m;
}

/** v1.5: Synergien. Ein Gebäude wird stärker, je mehr man vom Partnergebäude besitzt. */
export function synergyMult(s: GameState, id: BuildingId): number {
  let m = 1;
  for (const u of MISC_UPGRADES) {
    if (!u.syn || !s.upgrades.includes(u.id)) continue;
    if (u.syn.a === id) m += u.syn.pa * (s.buildings[u.syn.b] ?? 0);
    if (u.syn.b === id) m += u.syn.pb * (s.buildings[u.syn.a] ?? 0);
  }
  return m;
}

export function availableUpgrades(s: GameState): UpgradeView[] {
  const list: UpgradeView[] = [];
  for (const b of BUILDINGS) {
    const owned = s.buildings[b.id] ?? 0;
    BUILDING_UPGRADE_TIERS.forEach((need, t) => {
      const id = buildingUpgradeId(b.id, t);
      if (owned >= need && !s.upgrades.includes(id)) list.push({ id, cost: buildingUpgradeCost(b.id, t), building: b.id, tier: t });
    });
    BUILDING_EXTRA_TIERS.forEach((need, t) => {
      const id = buildingExtraId(b.id, t);
      if (owned >= need && !s.upgrades.includes(id)) list.push({ id, cost: buildingExtraCost(b.id, t), building: b.id, tier: t, extra: true });
    });
  }
  for (const u of MISC_UPGRADES) {
    if (s.upgrades.includes(u.id)) continue;
    if (u.req.clicks !== undefined && s.clicks < u.req.clicks) continue;
    if (u.req.totalEarned !== undefined && s.totalEarned < u.req.totalEarned) continue;
    if (u.req.species !== undefined && !hasArrived(s, u.req.species)) continue;
    if (u.req.after !== undefined && !s.upgrades.includes(u.req.after)) continue;
    if (u.req.stars !== undefined && s.starsCaught < u.req.stars) continue;
    if (u.req.buildings && Object.entries(u.req.buildings).some(([b, n]) => (s.buildings[b as BuildingId] ?? 0) < (n ?? 0))) continue;
    list.push({ id: u.id, cost: u.cost, kind: u.kind, decor: u.decor });
  }
  return list.sort((a, b) => a.cost - b.cost);
}

export function buyUpgrade(s: GameState, id: string): boolean {
  const up = availableUpgrades(s).find((u) => u.id === id);
  if (!up || s.coins < up.cost) return false;
  s.coins -= up.cost;
  s.upgrades.push(id);
  syncMenuSlots(s);
  return true;
}

// ---------- Rezepte und Tageskarte ----------

export function normalizeRecipe(r: Recipe): Recipe {
  const ingredients = [...new Set(r.ingredients.filter((i) => INGREDIENTS[i]))].sort() as IngredientId[];
  return { base: r.base, temp: r.temp, ingredients };
}

export function recipeKey(r: Recipe): string {
  const n = normalizeRecipe(r);
  return `${n.base}|${n.temp}|${n.ingredients.join('+')}`;
}

export function recipeAromas(r: Recipe): Aroma[] {
  const set = new Set<Aroma>([BASES[r.base].aroma]);
  for (const i of r.ingredients) INGREDIENTS[i]?.aromas.forEach((a) => set.add(a));
  return [...set];
}

let signatureIndex: Map<string, SignatureDef> | null = null;

export function signatureFor(r: Recipe): SignatureDef | undefined {
  if (!signatureIndex) signatureIndex = new Map(SIGNATURES.map((sig) => [recipeKey(sig), sig]));
  return signatureIndex.get(recipeKey(r));
}

export function matchScore(r: Recipe, speciesId: SpeciesId): number {
  const sp = speciesDef(speciesId);
  const aromas = recipeAromas(r);
  const t = r.temp === sp.temp ? 1 : 0;
  const hits = sp.likes.filter((a) => aromas.includes(a)).length;
  const dis = sp.dislikes.some((a) => aromas.includes(a)) ? 1 : 0;
  const sig = signatureFor(r);
  const raw = 0.25 * t + 0.3 * hits - 0.5 * dis;
  // Signaturrezepte fühlen sich für „ihre“ Spezies immer richtig gut an.
  if (sig && sig.species === speciesId) return Math.min(1, Math.max(0.8, raw + 0.25));
  return Math.max(0, Math.min(1, raw));
}

export function menuSlotCount(s: GameState): number {
  if (!hasArrived(s, 'glorbs')) return 0;
  const extra = MISC_UPGRADES.filter((u) => u.kind === 'menuSlot' && s.upgrades.includes(u.id)).reduce((a, u) => a + u.value, 0);
  return 1 + extra;
}

export function ingredientSlotCount(s: GameState): number {
  if (hasTrioPot(s)) return 3;
  return hasArrived(s, 'vexari') ? 2 : 1;
}

export function menuStrength(s: GameState): number {
  return MENU_BASE_STRENGTH + MISC_UPGRADES.filter((u) => u.kind === 'menuStrength' && s.upgrades.includes(u.id)).reduce((a, u) => a + u.value, 0);
}

export function syncMenuSlots(s: GameState): void {
  const n = menuSlotCount(s);
  while (s.menu.length < n) s.menu.push(null);
  if (s.menu.length > n) s.menu.length = n;
}

export function unlockedIngredients(s: GameState): IngredientId[] {
  const fi = festIngredient();
  const own = SPECIES.filter((sp) => hasArrived(s, sp.id)).flatMap((sp) => sp.ingredients);
  return fi ? [...own, fi] : own;
}

export function speciesShares(s: GameState): PerSpecies<number> {
  const weights = zeroSpecies();
  for (const sp of SPECIES) {
    const at = s.arrived[sp.id];
    if (at === undefined) continue;
    weights[sp.id] = sp.id === 'crew' ? 1 : Math.min(1, Math.max(0.05, (s.time - at) / ARRIVAL_RAMP_SECONDS));
    // v1.20: Sektorgäste sind seltener im Laden (verdünnen die Kartenpassung nur halb so stark).
    if (sp.sector) weights[sp.id] *= 0.5;
  }
  const total = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  const out = zeroSpecies();
  for (const sp of SPECIES) out[sp.id] = weights[sp.id] / total;
  return out;
}

/** Bestes Rezept der Karte für eine Spezies (Passung 0..1). */
export function bestMatch(s: GameState, id: SpeciesId): { score: number; slot: number } {
  let best = { score: 0, slot: -1 };
  s.menu.forEach((r, i) => {
    if (!r) return;
    const sc = matchScore(r, id);
    if (sc > best.score) best = { score: sc, slot: i };
  });
  return best;
}

export function menuMultiplier(s: GameState): number {
  if (menuSlotCount(s) === 0) return 1;
  const shares = speciesShares(s);
  let sum = 0;
  for (const sp of SPECIES) sum += shares[sp.id] * bestMatch(s, sp.id).score;
  return 1 + menuStrength(s) * sum;
}

export function recipeBookMultiplier(s: GameState): number {
  return 1 + 0.01 * s.discovered.length;
}

export function criticMultiplier(s: GameState): number {
  return 1 + 0.01 * s.criticStars;
}

/** Setzt ein Rezept zusammen; neue Rezepte landen in „Meine Rezepte“. */
export type BrewResult = { recipe: Recipe; signature?: SignatureDef; newDiscovery: boolean; master?: MasterId };
export function brew(s: GameState, raw: Recipe): BrewResult {
  const allowed = new Set(unlockedIngredients(s));
  const recipe = normalizeRecipe({ ...raw, ingredients: raw.ingredients.filter((i) => allowed.has(i)).slice(0, ingredientSlotCount(s)) });
  const key = recipeKey(recipe);
  if (!s.myRecipes.some((r) => recipeKey(r) === key)) {
    s.myRecipes.unshift(recipe);
    if (s.myRecipes.length > 16) {
      const onMenu = new Set(s.menu.filter(Boolean).map((r) => recipeKey(r!)));
      for (let i = s.myRecipes.length - 1; i >= 0; i--) {
        if (!onMenu.has(recipeKey(s.myRecipes[i]))) {
          s.myRecipes.splice(i, 1);
          break;
        }
      }
    }
  }
  const signature = signatureFor(recipe);
  let newDiscovery = false;
  if (signature && !s.discovered.includes(signature.id)) {
    s.discovered.push(signature.id);
    newDiscovery = true;
  }
  const master = discoverMaster(s, recipe) ?? undefined;
  return { recipe, signature, newDiscovery, master };
}

export function setMenuSlot(s: GameState, slot: number, recipe: Recipe | null): void {
  syncMenuSlots(s);
  if (slot < 0 || slot >= s.menu.length) return;
  s.menu[slot] = recipe ? normalizeRecipe(recipe) : null;
}

export function criticSatisfiedBy(c: Critic, r: Recipe): boolean {
  return r.temp === c.temp && recipeAromas(r).includes(c.aroma);
}

// ---------- Produktion ----------

// ---------- Minispiele ----------

export function gardenMultiplier(s: GameState): number {
  return (1 + GARDEN_BONUS_MAX * (s.garden?.score ?? 0)) * greenhouseMultiplier(s);
}

// ---------- Gewächshaus (zweiter Ort) ----------

/** Kosten, um die jeweilige Stufe zu erreichen (Stufe 1 ist gratis, sobald ein Kräutergarten steht). */
export const GREENHOUSE_COSTS = [0, 20_000, 400_000, 8_000_000, 150_000_000, 3_000_000_000];
export const GREENHOUSE_MAX = GREENHOUSE_COSTS.length;
export const GREEN_FRAMES = ['#FBF4E6', '#9CC08B', '#A9D8E0', '#F2B5B0', '#A99BD6', '#3B2A2F'];
export type GreenDecor = 'path' | 'gnome' | 'pond' | 'bees' | 'lights' | 'swing' | 'chimes' | 'statue';
export const GREEN_DECOR: { id: GreenDecor; level: number }[] = [
  { id: 'path', level: 1 }, { id: 'gnome', level: 1 }, { id: 'pond', level: 2 }, { id: 'bees', level: 3 },
  { id: 'lights', level: 3 }, { id: 'swing', level: 4 }, { id: 'chimes', level: 5 }, { id: 'statue', level: 6 },
];
export interface GreenhouseState { level: number; frame: number; decor: GreenDecor[] }

export function greenhouseUnlocked(s: GameState): boolean {
  return s.buildings.garden > 0;
}

/** Jede Gewächshausstufe ab der zweiten: +15 % Kräutergarten-Produktion. */
export function greenhouseMultiplier(s: GameState): number {
  return 1 + 0.15 * Math.max(0, (s.greenhouse?.level ?? 1) - 1);
}

export function greenhouseNextCost(s: GameState): number | null {
  return s.greenhouse.level >= GREENHOUSE_MAX ? null : GREENHOUSE_COSTS[s.greenhouse.level];
}

export function upgradeGreenhouse(s: GameState): boolean {
  const cost = greenhouseNextCost(s);
  if (cost === null || !greenhouseUnlocked(s) || s.coins < cost) return false;
  s.coins -= cost;
  s.greenhouse = { ...s.greenhouse, level: s.greenhouse.level + 1 };
  return true;
}

export function greenDecorUnlocked(s: GameState, id: GreenDecor): boolean {
  const d = GREEN_DECOR.find((x) => x.id === id);
  return !!d && s.greenhouse.level >= d.level;
}

export function toggleGreenDecor(s: GameState, id: GreenDecor): boolean {
  const has = s.greenhouse.decor.includes(id);
  if (!has && !greenDecorUnlocked(s, id)) return false;
  s.greenhouse = { ...s.greenhouse, decor: has ? s.greenhouse.decor.filter((d) => d !== id) : [...s.greenhouse.decor, id] };
  return true;
}

export function setGreenFrame(s: GameState, frame: number): boolean {
  if (frame < 0 || frame >= GREEN_FRAMES.length) return false;
  s.greenhouse = { ...s.greenhouse, frame };
  return true;
}

/** Abklingzeit der Gartenrunde: je Stufe 8 % kürzer. */
export function gardenCooldown(s: GameState): number {
  return GARDEN_COOLDOWN * (1 - 0.08 * Math.max(0, s.greenhouse.level - 1)) * minigameCooldownMult(s) * festGardenMult(s);
}

/** Höchster Kräuter-Boost: je Stufe +10 %. */
export function herbBoostMax(s: GameState): number {
  return HERB_BOOST_MAX * (1 + 0.1 * Math.max(0, s.greenhouse.level - 1)) * dexHerbMult(s);
}

/** Garten gekauft und Abklingzeit vorbei: eine neue Runde ist möglich. */
export function gardenAvailable(s: GameState): boolean {
  return s.buildings.garden > 0 && s.time >= s.garden.readyAt;
}

/** Sekunden bis zur nächsten Gartenrunde (0 = bereit). */
export function gardenCooldownLeft(s: GameState): number {
  return Math.max(0, s.garden.readyAt - s.time);
}

/** Mehr Beete, wenn der Kräutergarten ausgebaut ist (ab 10 Stück). */
export function gardenBeds(s: GameState): number {
  return buildingStage(s.buildings.garden) >= 2 || s.greenhouse.level >= 3 ? 9 : 6;
}

export function herbUnlocked(s: GameState, id: HerbId): boolean {
  return id !== 'moonlily' || s.garden.best >= MOONLILY_AT;
}

/** Punkte einer Ernte: Kräuterwert, ×3 für goldene Blüten, +1 ab dem zweiten Treffer einer Combo. */
export function harvestPoints(herb: HerbId, golden: boolean, combo: number): number {
  const base = HERBS.find((h) => h.id === herb)!.points;
  return base * (golden ? 3 : 1) + (combo >= 2 ? 1 : 0);
}

/**
 * Gartenrunde abschließen: Die beste Runde bestimmt den Dauerbonus,
 * jede Runde gibt Frische Kräuter (kurzer Boost) und startet die Abklingzeit.
 */
export function finishGarden(s: GameState, points: number): GardenResult {
  const p = Math.max(0, Math.floor(points));
  const prevBest = s.garden.best;
  const newBest = p > prevBest;
  const best = Math.max(s.garden.best, p);
  const score = Math.min(1, best / GARDEN_FULL_POINTS);
  s.garden = { played: true, score, best, last: p, rounds: s.garden.rounds + 1, readyAt: s.time + gardenCooldown(s) };
  const compost = p > 0 ? useCompost(s) : 1;
  const boost = herbBoostMax(s) * Math.min(1, p / GARDEN_FULL_POINTS) * minigameMultiplier(s) * masteryRewardMult(s, 'garden') * compost;
  addPantry(s, 'herbs', gardenHerbs(p, GARDEN_FULL_POINTS));
  gardenSeeds(s, p);
  s.buffs = s.buffs.filter((b) => b.id !== 'herbs');
  if (boost > 0) s.buffs.push({ id: 'herbs', prodMult: 1 + boost, clickMult: 1, until: s.time + HERB_BOOST_SECONDS });
  return { points: p, best, prevBest, newBest, score, boost };
}

/** Wie gut eingegossen wurde: 1 genau auf der Linie (85 %), 0 bei Überlauf oder viel zu wenig. */
export function pourAccuracy(fill: number): number {
  if (fill > 1) return 0;
  return Math.max(0, Math.min(1, 1 - Math.abs(fill - 0.85) / 0.35));
}

export interface DecorRating { stars: number; pour: number; match: number; care: number }
/** Gewichte der drei Wertungsteile (für die Erklärung im Anrichten). */
export const RATING_WEIGHTS = { pour: 0.4, match: 0.35, care: 0.25 } as const;
export const STAR_AT = [0, 0.5, 0.8] as const;
export const CARE_TOUCHES = 4;

/** Aufschlüsselung für die Anzeige: gewünschte Deko, vorhandene Details und Gesamtpunktzahl 0..1. */
export function decorBreakdown(sigId: string, decor: CupDecor) {
  const sig = SIGNATURES.find((x) => x.id === sigId);
  const want = [...new Set((sig?.ingredients ?? []).map((i) => INGREDIENT_TOPPING[i]))];
  const have = new Set(decor.toppings.map((t) => t.kind));
  const r = decorRating(sigId, decor);
  const score = RATING_WEIGHTS.pour * r.pour + RATING_WEIGHTS.match * r.match + RATING_WEIGHTS.care * r.care;
  return {
    ...r, score, want, wantHave: want.filter((k) => have.has(k)),
    touches: { toppings: have.size, art: !!decor.art && decor.art !== 'none', side: !!decor.side && decor.side !== 'none', pattern: !!decor.pattern && decor.pattern !== 'plain' },
  };
}

/** Gäste-Wertung einer angerichteten Tasse: Eingießen, passende Deko zu den Zutaten, Liebe zum Detail. */
export function decorRating(sigId: string, decor: CupDecor): DecorRating {
  const sig = SIGNATURES.find((x) => x.id === sigId);
  const pour = pourAccuracy(decor.pour);
  const want = [...new Set((sig?.ingredients ?? []).map((i) => INGREDIENT_TOPPING[i]))];
  const have = new Set(decor.toppings.map((t) => t.kind));
  const match = want.length ? want.filter((k) => have.has(k)).length / want.length : have.size ? 1 : 0;
  const touches = have.size + (decor.art && decor.art !== 'none' ? 1 : 0) + (decor.side && decor.side !== 'none' ? 1 : 0)
    + (decor.pattern && decor.pattern !== 'plain' ? 1 : 0);
  const care = Math.min(1, touches / CARE_TOUCHES);
  const score = RATING_WEIGHTS.pour * pour + RATING_WEIGHTS.match * match + RATING_WEIGHTS.care * care;
  const stars = score >= STAR_AT[2] ? 3 : score >= STAR_AT[1] ? 2 : 1;
  return { stars, pour, match, care };
}

/**
 * Angerichtete Signatur-Tasse speichern; gibt das Trinkgeld der Gäste zurück.
 * Volles Trinkgeld beim ersten Mal, danach nur, wenn die Wertung besser wird.
 */
export function finishDecor(s: GameState, sigId: string, decor: CupDecor): number {
  if (!s.discovered.includes(sigId)) return 0;
  const prev = s.decor[sigId];
  const { stars } = decorRating(sigId, decor);
  const prevStars = prev ? (prev.stars ?? 1) : 0;
  s.decor[sigId] = { ...decor, toppings: decor.toppings.slice(0, MAX_TOPPINGS), stars: Math.max(stars, prevStars) };
  if (stars <= prevStars) return 0;
  const base = Math.max(25, steadyTps(s) * 60) * minigameMultiplier(s);
  const tip = prev ? base * 0.5 * (stars - prevStars) : base * (0.5 + stars * 0.5);
  earn(s, tip);
  return tip;
}

/** Was ein Gast gerade trinkt: das bestpassende Rezept der Tageskarte (oder Hausmischung). */
export function guestRecipe(s: GameState, id: SpeciesId, pick?: number): Recipe | null {
  const filled = s.menu.filter((r): r is Recipe => !!r);
  if (!filled.length) return null;
  if (pick !== undefined) return filled[Math.abs(Math.floor(pick)) % filled.length];
  const m = bestMatch(s, id);
  return m.slot >= 0 ? s.menu[m.slot] ?? filled[0] : filled[0];
}

export function buildingProduction(s: GameState, id: BuildingId): number {
  const def = buildingDef(id);
  const n = s.buildings[id] ?? 0;
  const place = id === 'garden' ? gardenMultiplier(s) : id === 'kettle' ? kitchenMultiplier(s) : 1;
  return def.baseProd * n * buildingUpgradeMult(s, id) * (1 + 0.1 * Math.floor(n / 50)) * place * sectorBuildingMult(s, id) * synergyMult(s, id);
}

export function baseProduction(s: GameState): number {
  return BUILDINGS.reduce((sum, b) => sum + buildingProduction(s, b.id), 0);
}

export function buffProdMult(s: GameState): number {
  return s.buffs.filter((b) => b.until > s.time).reduce((m, b) => m * b.prodMult, 1);
}

export function buffClickMult(s: GameState): number {
  return s.buffs.filter((b) => b.until > s.time).reduce((m, b) => m * b.clickMult, 1);
}

/** Alle dauerhaften Multiplikatoren außer den Gebäuden selbst. */
export function globalMultiplier(s: GameState): number {
  return menuMultiplier(s) * recipeBookMultiplier(s) * criticMultiplier(s) * decorMultiplier(s) * achievementMultiplier(s) * pebbleMultiplier(s) * journeyMultiplier(s) * cookieProdMult(s) * scentMultiplier(s) * pairingMultiplier(s) * talentProdMult(s) * cellarMultiplier(s) * dexMultiplier(s) * contestMultiplier(s) * festProdMult() * atlasMultiplier(s) * steepMultiplier(s) * masterMult(s, 'starleaf') * treasureMult(s, 'home') * houseMultiplier(s);
}

function upgradeSum(s: GameState, kind: string): number {
  return MISC_UPGRADES.filter((u) => u.kind === kind && s.upgrades.includes(u.id)).reduce((a, u) => a + u.value, 0);
}

/** Einrichtung (Wimpel, Pflanzen, Lichterkette …): kleine dauerhafte Produktionsboni. */
export function decorMultiplier(s: GameState): number {
  return 1 + upgradeSum(s, 'prodPct');
}

/** Jeder Erfolg gibt +1 % Produktion. */
export function achievementMultiplier(s: GameState): number {
  return 1 + 0.01 * s.achievements.length;
}

/** Kieselinge: +2 % Produktion je Gunst-Stufe, +5 % je Kapitel. */
export function pebbleMultiplier(s: GameState): number {
  return 1 + 0.02 * favorLevel(s, 'pebbles') + 0.05 * chaptersUnlocked(s, 'pebbles');
}

/** Tintlinge: Minispiel-Belohnungen +5 % je Gunst-Stufe, +10 % je Kapitel. */
export function minigameMultiplier(s: GameState): number {
  return (1 + 0.05 * favorLevel(s, 'squids') + 0.1 * chaptersUnlocked(s, 'squids')) * (hasPerk(s, 'rested') ? 2 : 1) * (1 + 0.25 * cookiePower(s, 'lemon')) * talentMinigameMult(s);
}

// ---------- Einrichtung: Inventar (rein kosmetisch) ----------

/** Zusätzliche Einrichtung ohne Bonus, freigeschaltet über Erfolge. */
export type ExtraDecor = 'cupTower' | 'moonLamp' | 'globe' | 'nebulaJar' | 'frostCrystal' | 'emberLantern' | 'quietBell';
export type AnyDecor = DecorId | ExtraDecor;
export const EXTRA_DECOR: { id: ExtraDecor; achievements: number }[] = [
  { id: 'cupTower', achievements: 8 }, { id: 'moonLamp', achievements: 16 }, { id: 'globe', achievements: 24 },
];
/** Anzahl der Varianten je Einrichtungsgegenstand (Farb- und Formvarianten). */
export const DECOR_VARIANTS: Record<AnyDecor, number> = {
  bunting: 3, tipjar: 3, plants: 3, fairy: 3, clock: 3, neon: 3, cakestand: 3, starmap: 3, jukebox: 3, aquarium: 3, robocat: 3, mosaic: 3, chandelier: 3,
  cupTower: 3, moonLamp: 3, globe: 3, nebulaJar: 3, frostCrystal: 3, emberLantern: 3, quietBell: 3,
};
/** Souvenirs: eines je besuchtem Sektor, landen im Inventar. */
export const SOUVENIRS: Record<Exclude<SectorId, 'home'>, ExtraDecor> = { nebula: 'nebulaJar', frost: 'frostCrystal', ember: 'emberLantern', quiet: 'quietBell' };
export interface ShopDecorState { hidden: AnyDecor[]; variant: Partial<Record<AnyDecor, number>> }

export function extraDecorUnlocked(s: GameState, id: ExtraDecor): boolean {
  const souvenir = (Object.entries(SOUVENIRS) as [SectorId, ExtraDecor][]).find(([, d]) => d === id);
  if (souvenir) return !!s.journey?.visited.includes(souvenir[0]);
  const d = EXTRA_DECOR.find((x) => x.id === id);
  return !!d && s.achievements.length >= d.achievements;
}

/** Alles, was im Inventar liegt: gekaufte Einrichtung plus freigeschaltete Extras. */
export function inventoryDecor(s: GameState): AnyDecor[] {
  return [...ownedDecor(s), ...EXTRA_DECOR.filter((d) => extraDecorUnlocked(s, d.id)).map((d) => d.id), ...Object.values(SOUVENIRS).filter((d) => extraDecorUnlocked(s, d))];
}

/** Was im Laden tatsächlich zu sehen ist. */
export function visibleDecor(s: GameState): Set<AnyDecor> {
  const hidden = new Set(s.shopDecor?.hidden ?? []);
  return new Set(inventoryDecor(s).filter((d) => !hidden.has(d)));
}

export function decorVariant(s: GameState, id: AnyDecor): number {
  const v = s.shopDecor?.variant?.[id] ?? 0;
  return v >= 0 && v < DECOR_VARIANTS[id] ? v : 0;
}

export function toggleDecorHidden(s: GameState, id: AnyDecor): boolean {
  if (!inventoryDecor(s).includes(id)) return false;
  const hidden = s.shopDecor.hidden.includes(id) ? s.shopDecor.hidden.filter((d) => d !== id) : [...s.shopDecor.hidden, id];
  s.shopDecor = { ...s.shopDecor, hidden };
  return true;
}

export function setDecorVariant(s: GameState, id: AnyDecor, v: number): boolean {
  if (!inventoryDecor(s).includes(id) || v < 0 || v >= DECOR_VARIANTS[id]) return false;
  s.shopDecor = { ...s.shopDecor, variant: { ...s.shopDecor.variant, [id]: v } };
  return true;
}

/** Sichtbare Einrichtung aus gekauften Upgrades. */
export function ownedDecor(s: GameState): Set<DecorId> {
  return new Set(MISC_UPGRADES.filter((u) => u.decor && s.upgrades.includes(u.id)).map((u) => u.decor!));
}

/** Dauerhafte Produktion ohne temporäre Effekte. */
export function steadyTps(s: GameState): number {
  return baseProduction(s) * globalMultiplier(s);
}

export function tps(s: GameState): number {
  return steadyTps(s) * buffProdMult(s);
}

export function clickValue(s: GameState): number {
  const flat = MISC_UPGRADES.filter((u) => u.kind === 'click' && s.upgrades.includes(u.id)).reduce((m, u) => m * u.value, 1);
  const pct = MISC_UPGRADES.filter((u) => u.kind === 'clickPct' && s.upgrades.includes(u.id)).reduce((a, u) => a + u.value, 0);
  const favor = 1 + 0.02 * favorLevel(s, 'crew') + 0.05 * chaptersUnlocked(s, 'crew');
  return (flat + pct * tps(s)) * favor * kitchenClickMultiplier(s) * sectorClickMult(s) * buffClickMult(s) * cookieClickMult(s) * talentClickMult(s) * festClickMult(s) * farGuestClick(s) * masterMult(s, 'spark_rain') * treasureMult(s, 'ember');
}

/** Zusätzliche Produktion pro Sekunde, wenn man ein Gebäude mehr kauft. */
export function buildingGain(s: GameState, id: BuildingId): number {
  // Einmal kurz „probehalber“ kaufen: so zählen Synergien, Orte und Sektoren mit.
  const before = baseProduction(s);
  s.buildings[id] = (s.buildings[id] ?? 0) + 1;
  const after = baseProduction(s);
  s.buildings[id] -= 1;
  return (after - before) * globalMultiplier(s);
}

/** Amortisationszeit in Sekunden (Kosten geteilt durch zusätzliche Produktion). */
export function buildingPayback(s: GameState, id: BuildingId): number {
  const gain = buildingGain(s, id);
  return gain > 0 ? buildingCost(s, id) / gain : Infinity;
}

export function bestBuilding(s: GameState): BuildingId | null {
  let best: BuildingId | null = null;
  let bestPb = Infinity;
  BUILDINGS.forEach((b, i) => {
    if (!buildingUnlocked(s, i)) return;
    const pb = buildingPayback(s, b.id);
    if (pb < bestPb) {
      bestPb = pb;
      best = b.id;
    }
  });
  return best;
}

// ---------- Aktionen ----------

export function earn(s: GameState, amount: number): void {
  s.coins += amount;
  s.totalEarned += amount;
}

export function click(s: GameState): number {
  const v = clickValue(s);
  earn(s, v);
  s.clicks++;
  s.clickEarned += v;
  return v;
}

export function buyBuilding(s: GameState, id: BuildingId, count = 1): boolean {
  const idx = BUILDINGS.findIndex((b) => b.id === id);
  if (idx < 0 || count < 1 || !buildingUnlocked(s, idx)) return false;
  const cost = buildingCost(s, id, count);
  if (cost > s.coins) return false;
  s.coins -= cost;
  s.buildings[id] = (s.buildings[id] ?? 0) + count;
  s.undo = { buildingId: id, count, spent: cost, until: s.time + UNDO_SECONDS };
  return true;
}

export function undoPurchase(s: GameState): boolean {
  const u = s.undo;
  if (!u || u.until < s.time || (s.buildings[u.buildingId] ?? 0) < u.count) return false;
  s.buildings[u.buildingId] -= u.count;
  s.coins += u.spent;
  s.undo = null;
  return true;
}

export type StarReward =
  | { kind: 'tip'; amount: number }
  | { kind: 'rush' }
  | { kind: 'ceremony' }
  | { kind: 'comet' }
  | { kind: 'shower'; count: number }
  | { kind: 'showerTip'; amount: number; left: number };

/** Sterne eines Sternenregens. */
export const SHOWER_STARS = 8;
/** Grundchancen der seltenen Sternschnuppen (Wunschknochen erhöhen sie). */
export const COMET_CHANCE = 0.04;
export const SHOWER_CHANCE = 0.06;

/** Wie lange Sternschnuppen-Buffs halten (Sternenstaub verlängert sie). */
export function buffDuration(s: GameState): number {
  return 1 + upgradeSum(s, 'buffTime') + (hasPerk(s, 'longnights') ? 0.25 : 0) + 0.25 * cookiePower(s, 'cinnamon') + talentBuffTime(s);
}

export function starLuck(s: GameState): number {
  return 1 + upgradeSum(s, 'starLuck') + (hasPerk(s, 'comet') ? 0.5 : 0);
}

function addBuff(s: GameState, b: Buff): void {
  s.buffs = s.buffs.filter((x) => x.id !== b.id);
  s.buffs.push(b);
}

export function catchStar(s: GameState, rng: Rng): StarReward {
  const wasShower = s.star?.mini === true;
  s.star = null;
  s.starsCaught++;
  s.far.run.stars++;
  const t = steadyTps(s);
  if (wasShower) {
    // Sternenregen: viele kleine Trinkgelder, der nächste Stern folgt sofort.
    const amount = Math.max(t * 45, 25);
    earn(s, amount);
    s.shower = Math.max(0, s.shower - 1);
    if (s.shower > 0) spawnMiniStar(s, rng);
    return { kind: 'showerTip', amount, left: s.shower };
  }
  const luck = starLuck(s);
  const dur = buffDuration(s);
  const roll = rng();
  if (roll < COMET_CHANCE * luck) {
    addBuff(s, { id: 'comet', prodMult: 77, clickMult: 1, until: s.time + 10 * dur });
    return { kind: 'comet' };
  }
  if (roll < (COMET_CHANCE + SHOWER_CHANCE) * luck) {
    s.shower = SHOWER_STARS;
    spawnMiniStar(s, rng);
    return { kind: 'shower', count: SHOWER_STARS };
  }
  const r2 = rng();
  if (r2 < 0.5) {
    const amount = Math.max(Math.min(t * 900, s.coins * 0.15), t * 60 + 25);
    earn(s, amount);
    return { kind: 'tip', amount };
  }
  if (r2 < 0.8) {
    addBuff(s, { id: 'rush', prodMult: 7, clickMult: 1, until: s.time + 77 * dur });
    return { kind: 'rush' };
  }
  addBuff(s, { id: 'ceremony', prodMult: 1, clickMult: 40, until: s.time + 12 * dur });
  return { kind: 'ceremony' };
}

export function spawnStar(s: GameState, rng: Rng): void {
  s.star = { x: 0.1 + rng() * 0.65, y: 0.08 + rng() * 0.45, until: s.time + 13 };
  s.lastStarAt = s.time;
  s.nextStarAt = s.time + (180 + rng() * 300) / starFrequency(s);
}

/** Ein kleiner Stern des Sternenregens: kurz sichtbar, irgendwo in der Szene. */
function spawnMiniStar(s: GameState, rng: Rng): void {
  s.star = { x: 0.08 + rng() * 0.75, y: 0.06 + rng() * 0.55, until: s.time + 4, mini: true };
  s.lastStarAt = s.time;
}

export function spawnCritic(s: GameState, rng: Rng): boolean {
  if (menuSlotCount(s) === 0) return false;
  const arrived = SPECIES.filter((sp) => hasArrived(s, sp.id));
  let pick: Critic | null = null;
  for (let i = 0; i < 12; i++) {
    const sp = arrived[Math.floor(rng() * arrived.length)];
    const c: Critic = { temp: sp.temp, aroma: sp.likes[Math.floor(rng() * sp.likes.length)], until: s.time + CRITIC_WINDOW_SECONDS };
    pick = c;
    if (!s.menu.some((r) => r && criticSatisfiedBy(c, r))) break;
  }
  s.critic = pick;
  return pick !== null;
}

function cupsRate(s: GameState): number {
  const buildings = Object.values(s.buildings).reduce((a, b) => a + b, 0);
  return (0.5 + 0.02 * buildings) * (1 + upgradeSum(s, 'cupsPct')) * cookieFavorMult(s) * (hasPerk(s, 'favor') ? 1.5 : 1) * farGuestFavor(s) * masterMult(s, 'guest_breeze');
}

/**
 * Lässt die Spielzeit um dt Sekunden laufen.
 * `visible`: Sternschnuppen erscheinen nur, wenn das Spiel sichtbar ist.
 */
export function tick(s: GameState, dt: number, rng: Rng, visible = true): GameEvent[] {
  const events: GameEvent[] = [];
  let remaining = dt;
  while (remaining > 0) {
    const step = Math.min(remaining, 1);
    remaining -= step;
    const chaptersBefore = SPECIES.map((sp) => chaptersUnlocked(s, sp.id));
    earn(s, tps(s) * step);
    // Kannengeist (Reisetagebuch): tippt jede Sekunde einmal für dich auf die Kanne.
    if (hasPerk(s, 'spirit')) {
      const v = clickValue(s) * step * (hasPerk(s, 'spirit2') ? 3 : 1);
      earn(s, v);
      s.clickEarned += v;
    }
    const gardenWaiting = s.time < s.garden.readyAt;
    const cupsWaiting = s.time < s.cupsGame.readyAt;
    const weedsWaiting = s.time < s.weedGame.readyAt;
    const fishWaiting = s.time < s.fishing.readyAt;
    const bakeWaiting = s.time < s.bakery.readyAt;
    const piratesWaiting = s.time < s.pirates.readyAt;
    s.time += step;
    if (fishWaiting && s.time >= s.fishing.readyAt && fishingUnlocked(s)) events.push({ type: 'fishReady' });
    if (bakeWaiting && s.time >= s.bakery.readyAt && bakeryUnlocked(s)) events.push({ type: 'bakeReady' });
    if (piratesWaiting && s.time >= s.pirates.readyAt && piratesUnlocked(s) && !s.pirates.off) events.push({ type: 'piratesReady' });
    tickCookies(s, step, events);
    tickOrders(s, rng, visible, events);
    recordGear(s);
    if (gardenWaiting && s.time >= s.garden.readyAt && s.buildings.garden > 0) events.push({ type: 'gardenReady' });
    if (cupsWaiting && s.time >= s.cupsGame.readyAt && cupsUnlocked(s)) events.push({ type: 'cupsReady' });
    if (weedsWaiting && s.time >= s.weedGame.readyAt && weedsUnlocked(s)) events.push({ type: 'weedsReady' });

    const shares = speciesShares(s);
    const rate = cupsRate(s);
    for (const sp of SPECIES) {
      if (!hasArrived(s, sp.id)) continue;
      s.cups[sp.id] += rate * shares[sp.id] * (1 + 2 * bestMatch(s, sp.id).score) * festFavorMult(s, sp.id) * step;
    }
    SPECIES.forEach((sp, i) => {
      // Nur melden, wenn das Kapitel noch ungelesen ist (nach einer Reise wächst die Freundschaft neu, gelesene Kapitel bleiben gelesen).
      if (chaptersUnlocked(s, sp.id) > chaptersBefore[i] && chaptersUnlocked(s, sp.id) > s.readChapters[sp.id]) events.push({ type: 'chapter', species: sp.id });
    });

    for (const sp of SPECIES) {
      if (!hasArrived(s, sp.id) && s.totalEarned >= sp.threshold && canArrive(s, sp.id)) {
        s.arrived[sp.id] = s.time;
        syncMenuSlots(s);
        const first = sp.sector ? !s.far.met.includes(sp.id) : undefined;
        if (first) s.far.met.push(sp.id);
        events.push({ type: 'arrival', species: sp.id, first });
      }
    }
    if (!s.goalSeen && s.totalEarned >= PROTOTYPE_GOAL) {
      s.goalSeen = true;
      events.push({ type: 'goal' });
    }

    s.buffs = s.buffs.filter((b) => b.until > s.time);
    if (s.undo && s.undo.until < s.time) s.undo = null;

    if (s.star && s.star.until <= s.time) {
      // Ein verpasster Stern im Sternenregen: der Regen zieht weiter, solange noch Sterne übrig sind.
      if (s.star.mini && s.shower > 1) {
        s.shower--;
        spawnMiniStar(s, rng);
      } else {
        if (s.star.mini) s.shower = 0;
        s.star = null;
        events.push({ type: 'starGone' });
      }
    }
    if (visible && !s.star && (s.time >= s.nextStarAt || s.time - s.lastStarAt >= 600)) {
      spawnStar(s, rng);
      events.push({ type: 'starSpawn' });
    }

    if (s.critic) {
      const c = s.critic;
      if (s.menu.some((r) => r && criticSatisfiedBy(c, r))) {
        criticDelighted(s, rng);
        events.push({ type: 'criticSuccess' });
      } else if (c.until <= s.time) {
        s.critic = null;
        s.nextCriticAt = s.time + (900 + rng() * 600) * festCriticGapMult(s) / masterMult(s, 'critics_darling');
        events.push({ type: 'criticGone' });
      }
    } else if (visible && s.time >= s.nextCriticAt && s.criticStars < CRITIC_STARS_MAX && spawnCritic(s, rng)) {
      events.push({ type: 'criticArrived' });
    }
  }
  tickAuto(s, dt, rng, events);
  tickStory(s, rng, visible, events);
  festTick(s, dt, rng, visible, events);
  tickBonds(s, visible, events);
  for (const nw of s.pantry.news.splice(0)) events.push({ type: 'pantry', item: nw.item, n: nw.n });
  tickFar(s, events);
  if (syncHarbor(s)) events.push({ type: 'harbor' });
  for (const round of tickContest(s, rng, visible)) events.push({ type: 'contest', round });
  for (const id of newMementos(s)) events.push({ type: 'memento', id });
  syncPlantGifts(s);
  for (const nw of s.plants.news.splice(0)) events.push({ type: 'seeds', plant: nw.plant, n: nw.n, from: nw.from });
  events.push(...syncDex(s));
  for (const id of checkAchievements(s)) events.push({ type: 'achievement', id });
  // Rekorde: jede neue Zehnerpotenz der dauerhaften Produktion ab 1.000 pro Sekunde.
  const st = steadyTps(s);
  const exp = st >= 1000 ? Math.floor(Math.log10(st) + 1e-9) : 0;
  if (exp > s.bestTpsExp) {
    if (s.bestTpsExp > 0 || exp === 3) events.push({ type: 'record', exp });
    s.bestTpsExp = exp;
  }
  for (const tree of syncTalents(s)) events.push({ type: 'talentPoint', tree });
  return events;
}

/** v1.20: Traumpaare, Reisepass, Rätselzettel und die Dreierkanne. */
function tickFar(s: GameState, events: GameEvent[]): void {
  if (hasTrioPot(s) && !s.far.notes.includes('trio')) { s.far.notes.push('trio'); events.push({ type: 'trio' }); }
  for (const id of checkPairs(s)) events.push({ type: 'pair', id });
  for (const id of checkStamps(s)) events.push({ type: 'stamp', id });
  for (const id of checkNotes(s)) events.push({ type: 'note', id });
}

/** v1.6: Automatik aus dem Reisetagebuch und das Große Teehaus. */
function tickAuto(s: GameState, dt: number, rng: Rng, events: GameEvent[]): void {
  const auto = s.journey.auto ?? { buy: true, stars: true, orders: true };
  if (hasPerk(s, 'autobuy') && auto.buy) {
    s.autoBuyAt = (s.autoBuyAt ?? 0) + dt;
    if (s.autoBuyAt >= 5) {
      s.autoBuyAt = 0;
      const b = bestBuilding(s);
      if (b && buildingCost(s, b) <= s.coins) {
        buyBuilding(s, b);
        s.undo = null;
      }
    }
  }
  // Sternennetz: ein normaler Stern fängt sich nach drei Sekunden selbst.
  if (hasPerk(s, 'starnet') && auto.stars && s.star && !s.star.mini && s.star.until - s.time <= 10) {
    events.push({ type: 'autoStar', reward: catchStar(s, rng) });
  }
  if (hasPerk(s, 'butler') && auto.orders) {
    for (const o of [...s.orders.list]) {
      if (!orderSatisfied(s, o)) continue;
      const coins = serveOrder(s, o.id);
      if (coins !== null) events.push({ type: 'autoOrder', species: o.species, coins });
    }
  }
  if (!s.journey.finale && marksForLifetime(lifetimeTotal(s), s) >= grandGoal(s)) {
    s.journey = { ...s.journey, finale: true };
    events.push({ type: 'finale' });
  }
  tickGrand(s, events);
}

// ---------- Offline-Fortschritt ----------

export function offlineEfficiency(s: GameState): number {
  const dream = MISC_UPGRADES.filter((u) => u.kind === 'offlinePct' && s.upgrades.includes(u.id)).reduce((a, u) => a + u.value, 0);
  const quiet = s.journey?.sector === 'quiet' ? 2 : 1;
  return Math.min(1, OFFLINE_EFFICIENCY * (1 + 0.03 * favorLevel(s, 'glorbs') + 0.05 * chaptersUnlocked(s, 'glorbs')) * 1.05 * (1 + dream + (hasPerk(s, 'dreams') ? 0.25 : 0)) * quiet);
}

/** v1.20: Frostbärtierchen, Stille Stunde und der Schatz der Stillen Bahn (über der Grenze von 100 %). */
export function farOfflineMult(s: GameState): number {
  return farGuestOffline(s) * masterMult(s, 'cozy_hour') * treasureMult(s, 'quiet');
}

/** Wie viele Stunden der Laden ohne dich weiterläuft (Grundzeit plus Nachtschicht-Upgrades). */
export function offlineCapHours(s: GameState): number {
  return OFFLINE_CAP_HOURS + MISC_UPGRADES.filter((u) => u.kind === 'offlineHours' && s.upgrades.includes(u.id)).reduce((a, u) => a + u.value, 0) + (s.journey?.sector === 'quiet' ? 6 : 0) + (hasPerk(s, 'dreams') ? 4 : 0);
}

export function applyOffline(s: GameState, now: number): { seconds: number; coins: number; away: number; capped: boolean } {
  const elapsed = Math.max(0, (now - s.lastSaved) / 1000);
  const seconds = Math.min(elapsed, offlineCapHours(s) * 3600);
  s.lastSaved = now;
  if (seconds < 60) return { seconds: 0, coins: 0, away: elapsed, capped: false };
  // Der Garten erholt sich auch, während der Laden geschlossen ist.
  s.garden.readyAt = Math.max(Math.min(s.garden.readyAt, s.time), s.garden.readyAt - seconds);
  s.cupsGame.readyAt = Math.max(Math.min(s.cupsGame.readyAt, s.time), s.cupsGame.readyAt - seconds);
  s.weedGame.readyAt = Math.max(Math.min(s.weedGame.readyAt, s.time), s.weedGame.readyAt - seconds);
  s.fishing.readyAt = Math.max(Math.min(s.fishing.readyAt, s.time), s.fishing.readyAt - seconds);
  s.bakery.readyAt = Math.max(Math.min(s.bakery.readyAt, s.time), s.bakery.readyAt - seconds);
  s.pirates.readyAt = Math.max(Math.min(s.pirates.readyAt, s.time), s.pirates.readyAt - seconds);
  const coins = steadyTps(s) * seconds * offlineEfficiency(s) * farOfflineMult(s);
  earn(s, coins);
  s.far.run.offline += seconds;
  festOffline(s, seconds);
  return { seconds, coins, away: elapsed, capped: elapsed > seconds + 1 };
}

// ---------- Speichern ----------

export function serialize(s: GameState, now = Date.now()): string {
  return JSON.stringify({ ...s, lastSaved: now });
}

export function deserialize(json: string): GameState {
  const raw = JSON.parse(json) as Partial<GameState>;
  if (typeof raw !== 'object' || raw === null || typeof raw.coins !== 'number') throw new Error('invalid save');
  const base = newGame(raw.lastSaved ?? Date.now());
  const s: GameState = {
    ...base,
    ...raw,
    buildings: { ...base.buildings, ...(raw.buildings ?? {}) },
    cups: { ...base.cups, ...(raw.cups ?? {}) },
    readChapters: { ...base.readChapters, ...(raw.readChapters ?? {}) },
    arrived: { ...base.arrived, ...(raw.arrived ?? {}) },
    garden: migrateGarden(base.garden, raw.garden),
    decor: { ...(raw.decor ?? {}) },
    teapot: { ...DEFAULT_TEAPOT, ...(raw.teapot ?? {}) },
    storyChoices: { ...(raw.storyChoices ?? {}) },
    achievements: [...(raw.achievements ?? [])],
    shop: { ...DEFAULT_SHOP, ...(raw.shop ?? {}), outside: [...(raw.shop?.outside ?? DEFAULT_SHOP.outside)] },
    cupsGame: { readyAt: 0, best: 0, rounds: 0, ...(raw.cupsGame ?? {}) },
    greenhouse: { level: 1, frame: 0, decor: ['path'], ...(raw.greenhouse ?? {}) },
    kitchen: { level: 1, tiles: 0, decor: ['tins'], ...(raw.kitchen ?? {}) },
    house: typeof raw.house === 'number' ? Math.max(1, Math.min(HOUSE_MAX, Math.floor(raw.house))) : 1,
    shopDecor: { hidden: [...(raw.shopDecor?.hidden ?? [])], variant: { ...(raw.shopDecor?.variant ?? {}) } },
    journey: { ...newJourney(), ...(raw.journey ?? {}), keep: { ...newJourney().keep, ...(raw.journey?.keep ?? {}) }, auto: { ...newJourney().auto, ...(raw.journey?.auto ?? {}) } },
    weedGame: { readyAt: 0, best: 0, rounds: 0, ...(raw.weedGame ?? {}) },
    mastery: raw.mastery ? { ...base.mastery, ...raw.mastery } : migrateMastery(raw),
    fishing: { ...newFishing(), ...(raw.fishing ?? {}), caught: { ...(raw.fishing?.caught ?? {}) } },
    bakery: migrateBakery(raw.bakery),
    menuCookies: [...(raw.menuCookies ?? [])],
    pirates: { ...newPirates(), ...(raw.pirates ?? {}) },
    talents: { ranks: { ...(raw.talents?.ranks ?? {}) }, peak: { ...(raw.talents?.peak ?? {}) } },
    orders: { ...newOrders(), ...(raw.orders ?? {}), list: [...(raw.orders?.list ?? [])], bySpecies: { ...(raw.orders?.bySpecies ?? {}) } },
    album: { gear: [...(raw.album?.gear ?? [])], seen: raw.album?.seen ? [...raw.album.seen] : undefined, shelf: [...(raw.album?.shelf ?? [])] },
    cellar: { ...newCellar(), ...(raw.cellar ?? {}), slots: [...(raw.cellar?.slots ?? newCellar().slots)], best: { ...(raw.cellar?.best ?? {}) } },
    pantry: migratePantry(raw.pantry),
    far: migrateFar(raw.far),
    expeditions: migrateExpeditions(raw.expeditions),
    dex: migrateDex(raw.dex),
    plants: migratePlants(raw.plants),
    fest: migrateFest(raw.fest),
    grand: migrateGrand(raw.grand),
    postcards: { ...(raw.postcards ?? {}) },
    contest: migrateContest(raw.contest),
    story: migrateStory(raw.story),
    bonds: migrateBonds(raw.bonds),
    version: 1,
  };
  if (s.journey.count > 0 && !raw.journey?.unlocked) {
    const sh = s.shop;
    s.journey.unlocked = [`wall-${sh.wall}`, `counter-${sh.counter}`, sh.pattern, sh.view, sh.light, sh.sign === 'stars' ? 'sign-stars' : sh.sign, ...sh.outside,
      `pot-${s.teapot.pattern}`, `pot-${s.teapot.face}`, `pot-${s.teapot.hat}`];
  }
  // v1.18: Bestehende Spielstände bekommen ihre Erinnerungsstücke still dazu (ohne Hinweis-Flut).
  if (!raw.album?.seen) {
    s.album.seen = MEMENTOS.filter((m) => m.check(s)).map((m) => m.id);
    if (!s.album.shelf?.length) s.album.shelf = s.album.seen.slice(0, 3);
  }
  // v1.20: Bestehende Spielstände tragen ihre Sammelbücher still nach.
  if (!raw.dex) syncDex(s, true);
  migrateMarks(s, raw.journey);
  repairUpgradeChain(s);
  syncMenuSlots(s);
  return s;
}

/** v1.6: Reisemarken nach der neuen Formel. Niemand verliert etwas: es gilt das Höhere aus alter und neuer Rechnung. */
function migrateMarks(s: GameState, raw: Partial<JourneyState> | undefined): void {
  if (!raw || raw.marksTotal !== undefined) return;
  const spent = s.journey.perks.reduce((a, id) => a + (PERKS.find((p) => p.id === id)?.cost ?? 0), 0);
  const old = s.journey.marks + spent;
  const now = marksForLifetime(s.journey.lifetimeEarned);
  const total = Math.max(old, now);
  s.journey = { ...s.journey, marks: s.journey.marks + (total - old), marksTotal: total };
}

/** Alte Spielstände kannten nur {played, score}: daraus wird eine Bestpunktzahl. */
function migrateGarden(base: GardenState, raw: Partial<GardenState> | undefined): GardenState {
  const g = { ...base, ...(raw ?? {}) };
  if (raw && raw.best === undefined && raw.played) g.best = Math.round((raw.score ?? 0) * GARDEN_FULL_POINTS);
  g.score = Math.min(1, g.best / GARDEN_FULL_POINTS);
  return g;
}

/**
 * Ältere Spielstände konnten z. B. die dritte Tafel ohne die zweite kaufen.
 * Fehlende Vorgänger werden geschenkt, damit „Dritte Tafel“ auch drei Plätze bedeutet.
 */
export function repairUpgradeChain(s: GameState): void {
  let changed = true;
  while (changed) {
    changed = false;
    for (const u of MISC_UPGRADES) {
      if (s.upgrades.includes(u.id) && u.req.after && !s.upgrades.includes(u.req.after)) {
        s.upgrades.push(u.req.after);
        changed = true;
      }
    }
  }
}

export function exportCode(s: GameState): string {
  const bytes = new TextEncoder().encode(serialize(s));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

export function importCode(code: string): GameState {
  const bin = atob(code.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return deserialize(new TextDecoder().decode(bytes));
}

// ---------- Debug ----------

export function debugAddProduction(s: GameState, seconds: number): void {
  earn(s, Math.max(steadyTps(s) * seconds, 1000));
}

export function debugNextSpecies(s: GameState): void {
  const next = CORE_SPECIES.find((sp) => !hasArrived(s, sp.id));
  if (next && s.totalEarned < next.threshold) earn(s, next.threshold - s.totalEarned);
}

// ---------- Laden gestalten (innen, außen, Musik) ----------

// v1.20: ab Index 7 (Wand), 6 (Tresen, Fassade, Markise) je eine Farbe der Aufguss-Paletten Abendrot, Mondtau, Kirschblüte, Sternengold.
export const WALL_COLORS = ['#F6E3C4', '#E3EEDB', '#DDE6F3', '#F3DDE3', '#EAE1F4', '#FBF0C8', '#2E2F5B', '#F6D5C3', '#DCE9EC', '#FBE4EA', '#1F2A4D'];
export const COUNTER_COLORS = ['#C8693F', '#8A5A3C', '#5B7DB8', '#6B7F5A', '#A99BD6', '#3B2A2F', '#9C4A2F', '#7E97A6', '#6E2F3A', '#C9A13B'];
export const FACADE_COLORS = ['#F2B5B0', '#A9D8E0', '#9CC08B', '#FFE08A', '#A99BD6', '#FBF4E6', '#E8A27C', '#BFE3D6', '#F6C9D6', '#3A4775'];
export const AWNING_COLORS = ['#C8693F', '#E9A23B', '#5B7DB8', '#9CC08B', '#F2B5B0', '#A99BD6', '#B5523B', '#6E8FA8', '#D9708F', '#E0B84A'];
export type WallPattern = 'dots' | 'plain' | 'stripes' | 'stars' | 'tiles';
export const WALL_PATTERNS: WallPattern[] = ['dots', 'plain', 'stripes', 'stars', 'tiles'];
export type WindowView = 'ringed' | 'moon' | 'blue' | 'nebula' | 'twins';
export const WINDOW_VIEWS: WindowView[] = ['ringed', 'moon', 'blue', 'nebula', 'twins'];
export type ShopLight = 'day' | 'dusk' | 'night' | 'auto';
export const SHOP_LIGHTS: ShopLight[] = ['day', 'dusk', 'night', 'auto'];

/** „Echte Tageszeit“: Licht nach der Uhr des Geräts (7–17 Uhr Tag, morgens und abends Abendrot, sonst Nacht). */
export function effectiveLight(light: ShopLight, hour: number = new Date().getHours()): Exclude<ShopLight, 'auto'> {
  if (light !== 'auto') return light;
  if (hour >= 7 && hour < 17) return 'day';
  if ((hour >= 17 && hour < 21) || (hour >= 5 && hour < 7)) return 'dusk';
  return 'night';
}
export type SignStyle = 'wood' | 'chalk' | 'neon' | 'stars';
export const SIGN_STYLES: SignStyle[] = ['wood', 'chalk', 'neon', 'stars'];
export type OutsideDecor = 'plants' | 'bench' | 'lanterns' | 'banner' | 'telescope' | 'robot' | 'fountain' | 'snow';
export const OUTSIDE_DECOR: OutsideDecor[] = ['plants', 'bench', 'lanterns', 'banner', 'telescope', 'robot', 'fountain', 'snow'];
export type CurtainStyle = 'none' | 'lace' | 'linen' | 'velvet' | 'stars' | 'beads';
export const CURTAIN_STYLES: CurtainStyle[] = ['none', 'lace', 'linen', 'velvet', 'stars', 'beads'];
export type RunnerStyle = 'none' | 'lace' | 'checks' | 'scallop';
export const RUNNER_STYLES: RunnerStyle[] = ['none', 'lace', 'checks', 'scallop'];
export type MusicTrack = 'teatime' | 'rain' | 'waltz' | 'jazz' | 'festwalzer';
export const MUSIC_TRACKS: MusicTrack[] = ['teatime', 'rain', 'waltz', 'jazz', 'festwalzer'];

export interface ShopStyle {
  wall: number;
  pattern: WallPattern;
  counter: number;
  view: WindowView;
  light: ShopLight;
  facade: number;
  awning: number;
  sign: SignStyle;
  /** Eigene Texte für das Neonschild innen und das Ladenschild außen (leer = Standardtext). */
  neonText?: string;
  signText?: string;
  outside: OutsideDecor[];
  /** v1.11: Vorhänge am Rundfenster und Decke über der Tresenkante. */
  curtain?: CurtainStyle;
  runner?: RunnerStyle;
}

export const DEFAULT_SHOP: ShopStyle = { wall: 0, pattern: 'dots', counter: 0, view: 'ringed', light: 'day', facade: 0, awning: 0, sign: 'wood', outside: ['plants'] };

/** Freischaltbedingungen für Gestaltungsteile (ohne Eintrag: sofort frei). */
export type ShopLock = { upgrade?: string; species?: SpeciesId; building?: BuildingId; achievements?: number; stars?: number; aufguss?: number; fest?: number };
export const SHOP_LOCKS: Record<string, ShopLock> = {
  stars: { upgrade: 'fairy' },
  tiles: { upgrade: 'mosaic' },
  nebula: { upgrade: 'starmap' },
  twins: { species: 'squids' },
  blue: { species: 'pebbles' },
  night: { upgrade: 'neon' },
  dusk: { upgrade: 'fairy' },
  neon: { upgrade: 'neon' },
  'sign-stars': { achievements: 15 },
  lanterns: { building: 'lounge' },
  banner: { upgrade: 'bunting' },
  telescope: { building: 'observatory' },
  robot: { upgrade: 'robocat' },
  fountain: { building: 'icewell' },
  snow: { achievements: 25 },
  'wall-6': { upgrade: 'neon' },
  'counter-5': { species: 'squids' },
  rain: { building: 'garden' },
  waltz: { species: 'lumids' },
  jazz: { upgrade: 'jukebox' },
  'curtain-velvet': { upgrade: 'chandelier' },
  'curtain-stars': { upgrade: 'starmap' },
  'curtain-beads': { species: 'squids' },
  'runner-scallop': { achievements: 10 },
  // v1.20: Musik vom Großen Fest und die Aufguss-Paletten.
  festwalzer: { fest: 1 },
  'wall-7': { aufguss: 2 }, 'counter-6': { aufguss: 2 }, 'facade-6': { aufguss: 2 }, 'awning-6': { aufguss: 2 },
  'wall-8': { aufguss: 3 }, 'counter-7': { aufguss: 3 }, 'facade-7': { aufguss: 3 }, 'awning-7': { aufguss: 3 },
  'wall-9': { aufguss: 4 }, 'counter-8': { aufguss: 4 }, 'facade-8': { aufguss: 4 }, 'awning-8': { aufguss: 4 },
  'wall-10': { aufguss: 5 }, 'counter-9': { aufguss: 5 }, 'facade-9': { aufguss: 5 }, 'awning-9': { aufguss: 5 },
};

export function shopLockMet(s: GameState, lock: ShopLock | undefined): boolean {
  if (!lock) return true;
  if (lock.upgrade && !s.upgrades.includes(lock.upgrade)) return false;
  if (lock.species && !hasArrived(s, lock.species)) return false;
  if (lock.building && !(s.buildings[lock.building] > 0)) return false;
  if (lock.achievements && s.achievements.length < lock.achievements) return false;
  if (lock.stars && s.starsCaught < lock.stars) return false;
  if (lock.aufguss && (s.grand?.aufguss ?? 1) < lock.aufguss) return false;
  if (lock.fest && (s.grand?.celebrated ?? 0) < lock.fest) return false;
  return true;
}

/** Kosmetik, die einmal freigeschaltet war, bleibt es auch nach einer Sternenreise. */
export function shopUnlocked(s: GameState, key: string): boolean {
  return shopLockMet(s, SHOP_LOCKS[key]) || !!s.journey?.unlocked?.includes(key);
}

/** Alle gerade freigeschalteten Kosmetik-Schlüssel (Laden, Musik, Kanne), für die Reise gemerkt. */
export function cosmeticUnlocks(s: GameState): string[] {
  const shop = Object.keys(SHOP_LOCKS).filter((k) => shopUnlocked(s, k));
  const pot = (Object.keys(TEAPOT_LOCKS) as (keyof typeof TEAPOT_LOCKS)[]).filter((k) => teapotUnlocked(s, k)).map((k) => `pot-${k}`);
  return [...new Set([...(s.journey?.unlocked ?? []), ...shop, ...pot])];
}

/** Gestaltung übernehmen, gesperrte oder unbekannte Teile werden abgelehnt. */
export function setShop(s: GameState, style: ShopStyle): boolean {
  // Was schon eingestellt ist, bleibt erlaubt (z. B. nach einer Reise übernommene Gestaltung).
  const cur = s.shop;
  const u = (key: string, same: boolean) => same || shopUnlocked(s, key);
  const ok = style.wall >= 0 && style.wall < WALL_COLORS.length && u(`wall-${style.wall}`, style.wall === cur.wall)
    && style.counter >= 0 && style.counter < COUNTER_COLORS.length && u(`counter-${style.counter}`, style.counter === cur.counter)
    && style.facade >= 0 && style.facade < FACADE_COLORS.length && u(`facade-${style.facade}`, style.facade === cur.facade)
    && style.awning >= 0 && style.awning < AWNING_COLORS.length && u(`awning-${style.awning}`, style.awning === cur.awning)
    && WALL_PATTERNS.includes(style.pattern) && u(style.pattern, style.pattern === cur.pattern)
    && WINDOW_VIEWS.includes(style.view) && u(style.view, style.view === cur.view)
    && SHOP_LIGHTS.includes(style.light) && u(style.light, style.light === cur.light)
    && SIGN_STYLES.includes(style.sign) && u(style.sign === 'stars' ? 'sign-stars' : style.sign, style.sign === cur.sign)
    && style.outside.every((d) => OUTSIDE_DECOR.includes(d) && u(d, cur.outside.includes(d)))
    && CURTAIN_STYLES.includes(style.curtain ?? 'none') && u(`curtain-${style.curtain ?? 'none'}`, (style.curtain ?? 'none') === (cur.curtain ?? 'none'))
    && RUNNER_STYLES.includes(style.runner ?? 'none') && u(`runner-${style.runner ?? 'none'}`, (style.runner ?? 'none') === (cur.runner ?? 'none'));
  if (!ok) return false;
  s.shop = { ...style, outside: [...new Set(style.outside)], neonText: cleanSignText(style.neonText, NEON_TEXT_MAX), signText: cleanSignText(style.signText, SIGN_TEXT_MAX) };
  return true;
}

export const NEON_TEXT_MAX = 12;
export const SIGN_TEXT_MAX = 18;
/** Schildtext säubern: Leerraum zusammenfassen, Steuerzeichen raus, Länge begrenzen. */
export function cleanSignText(text: string | undefined, max: number): string {
  return (text ?? '').replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, max);
}

export function trackUnlocked(s: GameState, id: MusicTrack): boolean {
  return MUSIC_TRACKS.includes(id) && shopUnlocked(s, id);
}

// ---------- Minispiel: Tassen einsammeln ----------

export const CUPS_COOLDOWN = 10 * 60;
export const CUPS_SECONDS = 40;

export function cupsUnlocked(s: GameState): boolean {
  return hasArrived(s, 'glorbs');
}

export function cupsAvailable(s: GameState): boolean {
  return cupsUnlocked(s) && s.time >= s.cupsGame.readyAt;
}

export function cupsCooldownLeft(s: GameState): number {
  return Math.max(0, s.cupsGame.readyAt - s.time);
}

/** Runde abschließen: Trinkgeld je eingesammelter Tasse, Abzug für Scherben. */
export function finishCups(s: GameState, collected: number, broken: number): number {
  const c = Math.max(0, Math.floor(collected));
  const b = Math.max(0, Math.floor(broken));
  const net = Math.max(0, c - 2 * b);
  const coins = Math.max(20 * net, steadyTps(s) * 2.5 * net) * minigameMultiplier(s) * kitchenTipMultiplier(s) * masteryRewardMult(s, 'cups');
  s.cupsGame = { readyAt: s.time + cupsCooldown(s), best: Math.max(s.cupsGame.best, c), rounds: s.cupsGame.rounds + 1 };
  if (coins > 0) earn(s, coins);
  return coins;
}

// ---------- Teeküche (dritter Ort) ----------

/** Kosten, um die jeweilige Stufe zu erreichen (Stufe 1 gibt es mit dem ersten Wasserkocher). */
export const KITCHEN_COSTS = [0, 4_000, 120_000, 3_000_000, 80_000_000, 2_000_000_000];
export const KITCHEN_MAX = KITCHEN_COSTS.length;
export const KITCHEN_TILES = ['#F7F1E3', '#A9D8E0', '#9CC08B', '#F2B5B0', '#FFE08A', '#A99BD6', '#5B7DB8'];
export type KitchenDecor = 'tins' | 'plant' | 'radio' | 'towels' | 'samovar' | 'teabags' | 'cuckoo' | 'bonsai';
export const KITCHEN_DECOR: { id: KitchenDecor; level: number }[] = [
  { id: 'tins', level: 1 }, { id: 'plant', level: 1 }, { id: 'radio', level: 2 }, { id: 'towels', level: 2 },
  { id: 'samovar', level: 3 }, { id: 'teabags', level: 4 }, { id: 'cuckoo', level: 5 }, { id: 'bonsai', level: 6 },
];
export interface KitchenState { level: number; tiles: number; decor: KitchenDecor[] }

export function kitchenUnlocked(s: GameState): boolean {
  return s.buildings.kettle > 0;
}

function kitchenSteps(s: GameState): number {
  return Math.max(0, (s.kitchen?.level ?? 1) - 1);
}

/** Jede Küchenstufe ab der zweiten: Wasserkocher +25 % Produktion. */
export function kitchenMultiplier(s: GameState): number {
  return 1 + 0.25 * kitchenSteps(s);
}

/** … und +5 % pro Antippen der Kanne. */
export function kitchenClickMultiplier(s: GameState): number {
  return 1 + 0.05 * kitchenSteps(s);
}

/** … und +10 % Trinkgeld beim Tassen-Einsammeln. */
export function kitchenTipMultiplier(s: GameState): number {
  return 1 + 0.1 * kitchenSteps(s);
}

/** Abklingzeit „Tassen einsammeln“: je Küchenstufe 8 % kürzer. */
export function cupsCooldown(s: GameState): number {
  return CUPS_COOLDOWN * (1 - 0.08 * kitchenSteps(s)) * minigameCooldownMult(s);
}

export function kitchenNextCost(s: GameState): number | null {
  return s.kitchen.level >= KITCHEN_MAX ? null : KITCHEN_COSTS[s.kitchen.level];
}

export function upgradeKitchen(s: GameState): boolean {
  const cost = kitchenNextCost(s);
  if (cost === null || !kitchenUnlocked(s) || s.coins < cost) return false;
  s.coins -= cost;
  s.kitchen = { ...s.kitchen, level: s.kitchen.level + 1 };
  return true;
}

export function kitchenDecorUnlocked(s: GameState, id: KitchenDecor): boolean {
  const d = KITCHEN_DECOR.find((x) => x.id === id);
  return !!d && s.kitchen.level >= d.level;
}

export function toggleKitchenDecor(s: GameState, id: KitchenDecor): boolean {
  const has = s.kitchen.decor.includes(id);
  if (!has && !kitchenDecorUnlocked(s, id)) return false;
  s.kitchen = { ...s.kitchen, decor: has ? s.kitchen.decor.filter((d) => d !== id) : [...s.kitchen.decor, id] };
  return true;
}

export function setKitchenTiles(s: GameState, tiles: number): boolean {
  if (tiles < 0 || tiles >= KITCHEN_TILES.length) return false;
  s.kitchen = { ...s.kitchen, tiles };
  return true;
}

// ---------- Minispiel: Unkraut jäten ----------

export const WEEDS_COOLDOWN = 12 * 60;
export const WEEDS_SECONDS = 45;
export const WEEDS_UNLOCK_EARNED = 3_000;

export function weedsUnlocked(s: GameState): boolean {
  return s.totalEarned >= WEEDS_UNLOCK_EARNED;
}

export function weedsAvailable(s: GameState): boolean {
  return weedsUnlocked(s) && s.time >= s.weedGame.readyAt;
}

export function weedsCooldownLeft(s: GameState): number {
  return Math.max(0, s.weedGame.readyAt - s.time);
}

/** Runde abschließen: Trinkgeld der Nachbarn je Unkraut, Abzug für ausgerupfte Blumen. */
export function finishWeeds(s: GameState, pulled: number, flowers: number): number {
  const p = Math.max(0, Math.floor(pulled));
  const net = Math.max(0, p - 3 * Math.max(0, Math.floor(flowers)));
  const coins = Math.max(15 * net, steadyTps(s) * 2 * net) * minigameMultiplier(s) * masteryRewardMult(s, 'weeds');
  s.weedGame = { readyAt: s.time + WEEDS_COOLDOWN * minigameCooldownMult(s) * festGardenMult(s), best: Math.max(s.weedGame.best, p), rounds: s.weedGame.rounds + 1 };
  addPantry(s, 'compost', weedsCompost(net));
  weedSeeds(s, p);
  if (coins > 0) earn(s, coins);
  return coins;
}

// ---------- Meisterschaft der ersten Minispiele (v1.7) ----------
// Jede Runde bringt Meisterschaftspunkte (mindestens ein paar, auch bei einer schwachen Runde).
// Jede Stufe schaltet ein Werkzeug frei, das das Minispiel dauerhaft leichter oder ergiebiger macht,
// und erhöht die Belohnung dieses Minispiels um 5 %. Nichts davon ist käuflich.

export type MasteryGame = 'garden' | 'cups' | 'weeds';
export const MASTERY_GAMES: MasteryGame[] = ['garden', 'cups', 'weeds'];
/** Benötigte Meisterschaftspunkte (kumuliert) für Stufe 1 bis 5. */
export const MASTERY_GOALS: Record<MasteryGame, number[]> = {
  garden: [60, 200, 450, 800, 1300],
  cups: [30, 100, 220, 400, 650],
  weeds: [40, 130, 280, 500, 800],
};
export const MASTERY_MAX = 5;
/** Mindestpunkte je Runde, damit auch ungeübte Spielerinnen vorankommen. */
export const MASTERY_MIN_XP = 10;
export const MASTERY_REWARD_STEP = 0.05;

/** Werkzeuge je Stufe (Index 0 = Stufe 1). Die Texte stehen in L.mastery.tools. */
export const MASTERY_TOOLS: Record<MasteryGame, string[]> = {
  garden: ['snailFence', 'rainBarrel', 'goldSeeds', 'patience', 'longAfternoon'],
  cups: ['bigTray', 'patientGuests', 'goldRim', 'gentleHands', 'sinkHelper'],
  weeds: ['gloves', 'mulch', 'cloverLuck', 'flowerFence', 'rake'],
};

export function masteryLevel(s: GameState, g: MasteryGame): number {
  const xp = s.mastery?.[g] ?? 0;
  return MASTERY_GOALS[g].filter((need) => xp >= need).length;
}

export function hasTool(s: GameState, g: MasteryGame, level: number): boolean {
  return masteryLevel(s, g) >= level;
}

/** Fortschritt zur nächsten Stufe: 0..1, plus fehlende Punkte (0 bei voller Meisterschaft). */
export function masteryProgress(s: GameState, g: MasteryGame): { level: number; xp: number; from: number; to: number; frac: number } {
  const xp = s.mastery?.[g] ?? 0;
  const level = masteryLevel(s, g);
  const goals = MASTERY_GOALS[g];
  if (level >= MASTERY_MAX) return { level, xp, from: goals[MASTERY_MAX - 1], to: goals[MASTERY_MAX - 1], frac: 1 };
  const from = level ? goals[level - 1] : 0;
  const to = goals[level];
  return { level, xp, from, to, frac: Math.max(0, Math.min(1, (xp - from) / (to - from))) };
}

export function masteryRewardMult(s: GameState, g: MasteryGame): number {
  return 1 + MASTERY_REWARD_STEP * masteryLevel(s, g);
}

/** Punkte gutschreiben; gibt die neu erreichten Stufen zurück (meist leer). */
export function addMastery(s: GameState, g: MasteryGame, score: number): { xp: number; levels: number[] } {
  const xp = Math.floor(Math.max(MASTERY_MIN_XP, Math.floor(score)) * talentMasteryXp(s));
  const before = masteryLevel(s, g);
  s.mastery = { ...s.mastery, [g]: (s.mastery?.[g] ?? 0) + xp };
  const after = masteryLevel(s, g);
  const levels: number[] = [];
  for (let l = before + 1; l <= after; l++) levels.push(l);
  return { xp, levels };
}

/** Spielregeln der Minispiele mit den freigeschalteten Werkzeugen (die UI liest nur diese Werte). */
export function gardenRules(s: GameState) {
  return {
    snailRate: hasTool(s, 'garden', 1) ? 0.025 : 0.06,
    waterMult: hasTool(s, 'garden', 2) ? 1.5 : 1,
    goldChance: hasTool(s, 'garden', 3) ? 0.2 : 0.12,
    ripeSeconds: hasTool(s, 'garden', 4) ? 10 : 7,
    seconds: hasTool(s, 'garden', 5) ? 70 : 60,
  };
}

export function cupsRules(s: GameState) {
  return {
    trayMax: hasTool(s, 'cups', 1) ? 8 : 6,
    emptyLife: hasTool(s, 'cups', 2) ? 5.4 : 4.2,
    goldChance: hasTool(s, 'cups', 3) ? 0.14 : 0.08,
    gentle: hasTool(s, 'cups', 4),
    autoSink: hasTool(s, 'cups', 5),
    seconds: CUPS_SECONDS + (hasTool(s, 'cups', 5) ? 5 : 0),
  };
}

export function weedsRules(s: GameState) {
  return {
    bigHp: hasTool(s, 'weeds', 1) ? 1 : 2,
    spreadMult: hasTool(s, 'weeds', 2) ? 1.6 : 1,
    goldChance: hasTool(s, 'weeds', 3) ? 0.13 : 0.07,
    flowerSafe: hasTool(s, 'weeds', 4),
    rake: hasTool(s, 'weeds', 5),
    seconds: WEEDS_SECONDS + (hasTool(s, 'weeds', 5) ? 5 : 0),
  };
}

/** Alte Spielstände: bisherige Runden grob anrechnen (beste Runde × Runden × 0,6). */
function migrateMastery(raw: Partial<GameState>): Record<MasteryGame, number> {
  const est = (g?: { best?: number; rounds?: number }) => Math.floor((g?.best ?? 0) * (g?.rounds ?? 0) * 0.6);
  return { garden: est(raw.garden), cups: est(raw.cupsGame), weeds: est(raw.weedGame) };
}

// ---------- Sternenreise (Prestige) ----------

/** Sektoren: jede Reise führt in einen Sektor mit eigener Eigenheit, die anders spielen lässt. */
export type SectorId = 'home' | 'nebula' | 'frost' | 'ember' | 'quiet';
export const SECTORS: SectorId[] = ['home', 'nebula', 'frost', 'ember', 'quiet'];
/** Vorteile aus dem Reisetagebuch, mit Reisemarken freigeschaltet. Fast alle verändern das Spiel, nicht nur Zahlen. */
export type PerkId =
  | 'headstart' | 'recipes' | 'regulars' | 'menu' | 'places' | 'quick' | 'compass' | 'spirit'
  // v1.6: der Sternenbaum
  | 'leaves1' | 'leaves2' | 'leaves3' | 'luggage' | 'tools' | 'autobuy'
  | 'comet' | 'longnights' | 'starnet' | 'spirit2'
  | 'favor' | 'butler' | 'critics' | 'generous'
  | 'dreams' | 'souvenirs' | 'rested' | 'nose' | 'post';
export type PerkBranch = 'shop' | 'stars' | 'guests' | 'travel';
export interface PerkDef { id: PerkId; cost: number; branch: PerkBranch; req?: PerkId }
/** Das Reisetagebuch als Sternenbaum: vier Äste, jeder Eintrag braucht seinen Vorgänger. */
export const PERKS: PerkDef[] = [
  { id: 'headstart', cost: 2, branch: 'shop' },
  { id: 'leaves1', cost: 3, branch: 'shop', req: 'headstart' },
  { id: 'places', cost: 3, branch: 'shop', req: 'headstart' },
  { id: 'luggage', cost: 8, branch: 'shop', req: 'places' },
  { id: 'leaves2', cost: 8, branch: 'shop', req: 'leaves1' },
  { id: 'autobuy', cost: 12, branch: 'shop', req: 'luggage' },
  { id: 'tools', cost: 15, branch: 'shop', req: 'luggage' },
  { id: 'leaves3', cost: 18, branch: 'shop', req: 'leaves2' },
  { id: 'compass', cost: 2, branch: 'stars' },
  { id: 'spirit', cost: 5, branch: 'stars', req: 'compass' },
  { id: 'comet', cost: 6, branch: 'stars', req: 'compass' },
  { id: 'longnights', cost: 8, branch: 'stars', req: 'comet' },
  { id: 'spirit2', cost: 12, branch: 'stars', req: 'spirit' },
  { id: 'starnet', cost: 15, branch: 'stars', req: 'longnights' },
  { id: 'menu', cost: 2, branch: 'guests' },
  { id: 'regulars', cost: 3, branch: 'guests', req: 'menu' },
  { id: 'recipes', cost: 4, branch: 'guests', req: 'menu' },
  { id: 'favor', cost: 5, branch: 'guests', req: 'regulars' },
  { id: 'generous', cost: 8, branch: 'guests', req: 'recipes' },
  { id: 'butler', cost: 10, branch: 'guests', req: 'generous' },
  { id: 'critics', cost: 12, branch: 'guests', req: 'favor' },
  { id: 'quick', cost: 2, branch: 'travel' },
  { id: 'dreams', cost: 5, branch: 'travel', req: 'quick' },
  { id: 'souvenirs', cost: 6, branch: 'travel', req: 'quick' },
  { id: 'rested', cost: 10, branch: 'travel', req: 'dreams' },
  { id: 'nose', cost: 14, branch: 'travel', req: 'souvenirs' },
  { id: 'post', cost: 16, branch: 'travel', req: 'rested' },
];
export const PERK_BRANCHES: PerkBranch[] = ['shop', 'stars', 'guests', 'travel'];
/** Was der Spieler beim Aufbruch freiwillig mitnimmt (rein kosmetisch). */
export interface JourneyKeep { inventory: boolean; recipeDecor: boolean; shop: boolean; teapot: boolean; places: boolean }
export interface JourneyState {
  count: number;
  marks: number;
  perks: PerkId[];
  sector: SectorId;
  visited: SectorId[];
  keep: JourneyKeep;
  lifetimeEarned: number;
  /** Kosmetik, die in früheren Durchläufen freigeschaltet wurde (bleibt dauerhaft). */
  unlocked: string[];
  /** v1.6: alle jemals erhaltenen Reisemarken (auch ausgegebene). Jede gibt dauerhaft +2 % Produktion. */
  marksTotal: number;
  /** v1.6: Automatik aus dem Reisetagebuch, einzeln abschaltbar. */
  auto: { buy: boolean; stars: boolean; orders: boolean };
  /** v1.6: Das Große Teehaus wurde schon gefeiert. */
  finale: boolean;
  /** v1.6: Stufen des Teeschatzes (beliebig oft kaufbar, wird immer teurer). */
  treasure: number;
}
/** Ab so vielen verdienten Sternenmünzen in einem Durchlauf kann man aufbrechen. */
export const JOURNEY_UNLOCK = 1_000_000_000;

export function newJourney(): JourneyState {
  return { count: 0, marks: 0, perks: [], sector: 'home', visited: ['home'], keep: { inventory: true, recipeDecor: true, shop: true, teapot: true, places: true }, lifetimeEarned: 0, unlocked: [], marksTotal: 0, auto: { buy: true, stars: true, orders: true }, finale: false, treasure: 0 };
}

/** Bonus je gesammelter Reisemarke. */
export const MARK_BONUS = 0.01;
/** Ende des Spiels: das Große Teehaus der Galaxis. v1.37: 4000 statt 2000, damit der erste Weg etwa 20 Stunden dauert. */
export const GRAND_GOAL_MARKS = 4000;
/** Jeder Neue Aufguss verlangt mehr Reichweite fürs nächste Fest (4000, 8000, 12000 …). */
export const STEEP_GOAL_STEP = 1;
export function grandGoalFor(aufguss: number): number {
  return Math.round(GRAND_GOAL_MARKS * (1 + STEEP_GOAL_STEP * (Math.max(1, aufguss) - 1)));
}
export function grandGoal(s: GameState): number {
  return grandGoalFor(s.grand?.aufguss ?? 1);
}

/** Exponent der Markenformel: je kleiner, desto stärker flacht der Zuwachs ab. */
export const MARK_EXP = 0.25;

/** Wie viele Reisemarken ein Lebensverdienst insgesamt wert ist: wächst mit der vierten Wurzel (1 Mrd. = 5, 1 Bio. ≈ 28, 1 Brd. ≈ 158). */
export function marksForLifetime(lifetime: number, s?: GameState): number {
  const post = s && hasPerk(s, 'post') ? 1.1 : 1;
  return Math.floor(5 * Math.pow(Math.max(0, lifetime) / 1e9, MARK_EXP) * post);
}

/** Lebensverdienst, ab dem es insgesamt m Marken gibt (Umkehrung von marksForLifetime). */
export function lifetimeForMarks(m: number, s?: GameState): number {
  const post = s && hasPerk(s, 'post') ? 1.1 : 1;
  return 1e9 * Math.pow(m / (5 * post), 1 / MARK_EXP);
}

export function lifetimeTotal(s: GameState): number {
  return s.journey.lifetimeEarned + s.totalEarned;
}

/** Nächste Reisemarke: wie viel noch fehlt. */
export function nextMarkIn(s: GameState): number {
  const have = marksForLifetime(lifetimeTotal(s), s);
  return Math.max(0, lifetimeForMarks(have + 1, s) - lifetimeTotal(s));
}

export function hasPerk(s: GameState, id: PerkId): boolean {
  return !!s.journey?.perks.includes(id);
}

/** Neue Reisemarken, wenn man jetzt aufbricht: was der ganze Lebensverdienst wert ist, minus was man schon hat. */
export function journeyMarks(s: GameState): number {
  return journeyBaseMarks(s) + journeyBlendBonus(s);
}

/** Marken aus dem Lebensverdienst (ohne den Bonus des Großen Teehaus-Blends, der zählt extra). */
export function journeyBaseMarks(s: GameState): number {
  if (s.totalEarned < JOURNEY_UNLOCK) return 0;
  return Math.max(0, marksForLifetime(lifetimeTotal(s), s) - (s.journey.marksTotal - (s.far?.blendMarks ?? 0)));
}

/** v1.20: Großer Teehaus-Blend auf der Karte: +10 % Marken beim Aufbruch. */
export function journeyBlendBonus(s: GameState): number {
  return masterOnMenu(s, 'grand_blend') ? Math.floor(journeyBaseMarks(s) * MASTER_EFFECT.grand_blend) : 0;
}

export function journeyAvailable(s: GameState): boolean {
  return s.totalEarned >= JOURNEY_UNLOCK;
}

/** Sichtbar, sobald man in die Nähe kommt oder schon einmal gereist ist. */
export function journeyVisible(s: GameState): boolean {
  return s.journey.count > 0 || s.totalEarned >= JOURNEY_UNLOCK / 10;
}

/** v1.6: Jede gesammelte Reisemarke gibt dauerhaft +2 % auf alles, dazu Teeblatt-Vorräte und Souvenirs aus dem Tagebuch. */
export function journeyMultiplier(s: GameState): number {
  const j = s.journey;
  if (!j) return 1;
  let m = 1 + MARK_BONUS * (j.marksTotal ?? 0);
  if (hasPerk(s, 'leaves1')) m *= 1.25;
  if (hasPerk(s, 'leaves2')) m *= 1.5;
  if (hasPerk(s, 'leaves3')) m *= 2;
  if (hasPerk(s, 'souvenirs')) m *= 1 + 0.1 * Math.max(0, j.visited.length - 1);
  m *= Math.pow(1 + TREASURE_BONUS, j.treasure ?? 0);
  return m;
}

/** Teeschatz: ist das Tagebuch voll, wandern übrige Marken hierhin. Jede Stufe +5 % Produktion, jede kostet mehr. */
export const TREASURE_BONUS = 0.05;
export function treasureCost(level: number): number {
  return Math.ceil(25 * Math.pow(1.35, level));
}
export function buyTreasure(s: GameState): boolean {
  const c = treasureCost(s.journey.treasure ?? 0);
  if (s.journey.marks < c) return false;
  s.journey = { ...s.journey, marks: s.journey.marks - c, treasure: (s.journey.treasure ?? 0) + 1 };
  return true;
}

/** Kann dieser Eintrag gerade ins Tagebuch (Vorgänger da, noch nicht eingetragen)? */
export function perkOpen(s: GameState, id: PerkId): boolean {
  const p = PERKS.find((x) => x.id === id);
  return !!p && !hasPerk(s, id) && (!p.req || hasPerk(s, p.req));
}

export function setJourneyAuto(s: GameState, auto: Partial<JourneyState['auto']>): void {
  s.journey = { ...s.journey, auto: { ...s.journey.auto, ...auto } };
}

// ---------- v1.6: Teeduft ----------

/** Teeduft: alles, was man über alle Reisen hinweg gesammelt hat. Duftkerzen machen daraus Produktion. */
export function teeduftPoints(s: GameState): number {
  const chapters = Object.values(s.readChapters).reduce((a, b) => a + b, 0);
  return s.achievements.length + Object.keys(s.fishing.caught).length + s.bakery.baked.length + s.album.gear.length + chapters + s.story.main + dexTeeduft(s) + bondMoments(s) + farScentPoints(s);
}

export function scentMultiplier(s: GameState): number {
  const pts = teeduftPoints(s) * (hasPerk(s, 'nose') ? 1.5 : 1);
  return MISC_UPGRADES.filter((u) => u.kind === 'scent' && s.upgrades.includes(u.id)).reduce((m, u) => m * (1 + u.value * pts), 1);
}

export function sectorBuildingMult(s: GameState, id: BuildingId): number {
  // v1.20: Sektorschätze aus dem Reisepass gelten danach in jedem Sektor.
  const treasure = id === 'garden' ? treasureMult(s, 'nebula') : id === 'icewell' ? treasureMult(s, 'frost') : 1;
  return treasure * sectorQuirk(s, id);
}

function sectorQuirk(s: GameState, id: BuildingId): number {
  switch (s.journey?.sector) {
    case 'nebula': return id === 'garden' ? 2.5 : id === 'kettle' ? 0.5 : 1;
    case 'frost': return id === 'icewell' ? 3 : id === 'drone' ? 0.7 : 1;
    case 'ember': return 0.85;
    default: return 1;
  }
}

export function sectorClickMult(s: GameState): number {
  switch (s.journey?.sector) {
    case 'ember': return 3;
    case 'quiet': return 0.5;
    default: return 1;
  }
}

export function minigameCooldownMult(s: GameState): number {
  return (hasPerk(s, 'quick') ? 0.75 : 1) * talentCooldownMult(s);
}

export function buyPerk(s: GameState, id: PerkId): boolean {
  const p = PERKS.find((x) => x.id === id);
  if (!p || !perkOpen(s, id) || s.journey.marks < p.cost) return false;
  s.journey = { ...s.journey, marks: s.journey.marks - p.cost, perks: [...s.journey.perks, id] };
  return true;
}

export function setJourneyKeep(s: GameState, keep: Partial<JourneyKeep>): void {
  s.journey = { ...s.journey, keep: { ...s.journey.keep, ...keep } };
}

/**
 * Aufbrechen: Der Laden reist in einen neuen Sektor. Münzen, Gebäude, Upgrades und Fortschritt des Durchlaufs
 * beginnen neu; Erfolge, Geschichten, Tagebuch und Souvenirs bleiben. Kosmetik nur, wenn der Spieler es möchte.
 */
export function embark(s: GameState, sector: SectorId, force = false): GameState | null {
  if ((!force && !journeyAvailable(s)) || !SECTORS.includes(sector)) return null;
  const marks = journeyMarks(s);
  const keep = s.journey.keep;
  const perks = s.journey.perks;
  const n = newGame(s.lastSaved);
  n.time = s.time;
  n.nextStarAt = s.time + 150;
  n.lastStarAt = s.time;
  n.nextCriticAt = s.time + 900;
  n.journey = {
    ...s.journey,
    count: s.journey.count + 1,
    marks: s.journey.marks + marks,
    marksTotal: s.journey.marksTotal + marks,
    sector,
    visited: s.journey.visited.includes(sector) ? s.journey.visited : [...s.journey.visited, sector],
    lifetimeEarned: s.journey.lifetimeEarned + s.totalEarned,
    unlocked: cosmeticUnlocks(s),
  };
  // Immer: Erfolge, gelesene Geschichten und Antworten, Statistik der Sternschnuppen.
  n.achievements = [...s.achievements];
  n.readChapters = { ...s.readChapters };
  n.storyChoices = { ...s.storyChoices };
  n.starsCaught = s.starsCaught;
  n.goalSeen = s.goalSeen;
  // Sammlungen bleiben: Fangbuch, Keksrezepte, Piraten-Siege, Bestellungen, Gästealbum.
  n.fishing = { ...newFishing(), caught: JSON.parse(JSON.stringify(s.fishing.caught)), rounds: s.fishing.rounds };
  n.bakery = { ...newBakery(), baked: [...s.bakery.baked], rounds: s.bakery.rounds, total: s.bakery.total };
  n.menuCookies = [];
  n.pirates = { ...newPirates(), rounds: s.pirates.rounds, best: s.pirates.best, wins: s.pirates.wins, mission: s.pirates.mission, endless: s.pirates.endless, cozy: s.pirates.cozy, map: s.pirates.map, off: s.pirates.off };
  n.orders = { ...newOrders(), served: s.orders.served, bySpecies: { ...s.orders.bySpecies }, last: { ...s.orders.last } };
  n.album = { gear: [...s.album.gear], seen: [...(s.album.seen ?? [])], shelf: [...(s.album.shelf ?? [])] };
  n.cellar = JSON.parse(JSON.stringify(s.cellar));
  n.far = { ...migrateFar(s.far), blendMarks: (s.far?.blendMarks ?? 0) + journeyBlendBonus(s), run: newFarRun(s.cellar.opened) };
  n.expeditions = carryExpeditions(s.expeditions);
  n.fest = migrateFest(JSON.parse(JSON.stringify(s.fest)));
  n.fest.drift = null;
  n.fest.nextDriftAt = s.time + 60;
  n.contest = migrateContest(s.contest);
  n.grand = migrateGrand(s.grand);
  n.pantry = { ...s.pantry, items: { ...s.pantry.items }, news: [] };
  n.dex = migrateDex(s.dex);
  n.plants = migratePlants(s.plants);
  n.postcards = { ...s.postcards };
  n.talents = { ranks: { ...s.talents.ranks }, peak: { ...s.talents.peak } };
  // Die Geschichte läuft über alle Reisen weiter. Nur die Plauderei am Tresen beginnt neu.
  n.story = { ...migrateStory(s.story), chat: null, chatAt: 120 };
  // Freundschaften und die Liebesgeschichte bleiben, nur der Abstand zur nächsten Szene beginnt neu.
  n.bonds = { ...migrateBonds(JSON.parse(JSON.stringify(s.bonds ?? newBonds()))), nextAt: 0 };
  // Freiwillig (Kosmetik).
  if (keep.inventory) n.shopDecor = { hidden: [...s.shopDecor.hidden], variant: { ...s.shopDecor.variant } };
  if (keep.recipeDecor) n.decor = JSON.parse(JSON.stringify(s.decor));
  if (keep.shop) n.shop = { ...s.shop, outside: [...s.shop.outside] };
  if (keep.teapot) n.teapot = { ...s.teapot };
  if (keep.places) {
    n.greenhouse = { ...n.greenhouse, frame: s.greenhouse.frame, decor: [...s.greenhouse.decor] };
    n.kitchen = { ...n.kitchen, tiles: s.kitchen.tiles, decor: [...s.kitchen.decor] };
  }
  // Vorteile aus dem Reisetagebuch.
  if (perks.includes('headstart')) { n.buildings.kettle = 10; n.buildings.drone = 3; n.coins = 500; n.totalEarned = 500; }
  if (perks.includes('recipes')) { n.discovered = [...s.discovered]; n.myRecipes = JSON.parse(JSON.stringify(s.myRecipes)); }
  if (perks.includes('regulars')) {
    for (const sp of SPECIES) if (hasArrived(s, sp.id) && (!sp.sector || canArrive(n, sp.id))) n.arrived[sp.id] = s.time - ARRIVAL_RAMP_SECONDS;
  }
  if (perks.includes('places')) { n.greenhouse.level = 2; n.kitchen.level = 2; }
  if (perks.includes('luggage')) {
    Object.assign(n.buildings, { kettle: 25, drone: 20, garden: 15, lounge: 10 });
    n.coins = Math.max(n.coins, 1e6);
    n.totalEarned = Math.max(n.totalEarned, 1e6);
  }
  if (perks.includes('tools')) n.upgrades = s.upgrades.filter((u) => u.startsWith('bx:'));
  if (perks.includes('critics')) n.criticStars = s.criticStars;
  syncMenuSlots(n);
  if (perks.includes('menu')) {
    n.menu = n.menu.map((_, i) => (s.menu[i] ? JSON.parse(JSON.stringify(s.menu[i])) : null));
    n.menuCookies = [...(s.menuCookies ?? [])];
  }
  return n;
}

// ---------- Geschichten mit Antworten ----------

export function storyChoice(s: GameState, species: SpeciesId, chapter: number): number | undefined {
  return s.storyChoices[`${species}:${chapter}`];
}

/** Antwort auf ein Kapitel geben; das Kapitel gilt damit als gelesen. */
export function chooseStory(s: GameState, species: SpeciesId, chapter: number, choice: number): boolean {
  if (chapter >= chaptersUnlocked(s, species) || (choice !== 0 && choice !== 1)) return false;
  s.storyChoices[`${species}:${chapter}`] = choice;
  s.readChapters[species] = Math.max(s.readChapters[species], chapter + 1);
  return true;
}

// ---------- Erfolge ----------

export interface AchievementDef { id: string; check: (s: GameState) => boolean }

export const totalBuildings = (s: GameState) => Object.values(s.buildings).reduce((a, b) => a + b, 0);
const readTotal = (s: GameState) => Object.values(s.readChapters).reduce((a, b) => a + b, 0);

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'click100', check: (s) => s.clicks >= 100 },
  { id: 'click1k', check: (s) => s.clicks >= 1_000 },
  { id: 'click10k', check: (s) => s.clicks >= 10_000 },
  { id: 'earn1k', check: (s) => s.totalEarned >= 1e3 },
  { id: 'earn1m', check: (s) => s.totalEarned >= 1e6 },
  { id: 'earn1b', check: (s) => s.totalEarned >= 1e9 },
  { id: 'earn10b', check: (s) => s.totalEarned >= 1e10 },
  { id: 'kettle50', check: (s) => s.buildings.kettle >= 50 },
  { id: 'build100', check: (s) => totalBuildings(s) >= 100 },
  { id: 'build500', check: (s) => totalBuildings(s) >= 500 },
  { id: 'allBuildings', check: (s) => BUILDINGS.every((b) => s.buildings[b.id] > 0) },
  { id: 'stage6', check: (s) => BUILDINGS.some((b) => s.buildings[b.id] >= 150) },
  { id: 'glorbs', check: (s) => hasArrived(s, 'glorbs') },
  { id: 'vexari', check: (s) => hasArrived(s, 'vexari') },
  { id: 'lumids', check: (s) => hasArrived(s, 'lumids') },
  { id: 'pebbles', check: (s) => hasArrived(s, 'pebbles') },
  { id: 'squids', check: (s) => hasArrived(s, 'squids') },
  { id: 'recipes4', check: (s) => s.discovered.length >= 4 },
  { id: 'recipes12', check: (s) => s.discovered.length >= 12 },
  { id: 'recipesAll', check: (s) => s.discovered.length >= SIGNATURES.length },
  { id: 'inventor', check: (s) => s.myRecipes.length >= 10 },
  { id: 'star1', check: (s) => s.starsCaught >= 1 },
  { id: 'star25', check: (s) => s.starsCaught >= 25 },
  { id: 'critic5', check: (s) => s.criticStars >= 5 },
  { id: 'critic15', check: (s) => s.criticStars >= 15 },
  { id: 'gardener', check: (s) => s.garden.rounds >= 1 },
  { id: 'garden100', check: (s) => s.garden.best >= GARDEN_FULL_POINTS },
  { id: 'master', check: (s) => Object.values(s.decor).some((d) => (d.stars ?? 0) >= 3) },
  { id: 'busser', check: (s) => s.cupsGame.rounds >= 1 },
  { id: 'busser30', check: (s) => s.cupsGame.best >= 30 },
  { id: 'listener', check: (s) => readTotal(s) >= 6 },
  { id: 'storyteller', check: (s) => CORE_SPECIES.every((sp) => s.readChapters[sp.id] >= STORY_CHAPTERS) },
  { id: 'stylist', check: (s) => JSON.stringify(s.teapot) !== JSON.stringify(DEFAULT_TEAPOT) },
  { id: 'decorator', check: (s) => JSON.stringify(s.shop) !== JSON.stringify(DEFAULT_SHOP) },
  { id: 'cozy', check: (s) => ownedDecor(s).size >= 6 },
  { id: 'greenhouse3', check: (s) => s.greenhouse.level >= 3 },
  { id: 'greenhouseMax', check: (s) => s.greenhouse.level >= GREENHOUSE_MAX },
  { id: 'kitchen3', check: (s) => s.kitchen.level >= 3 },
  { id: 'kitchenMax', check: (s) => s.kitchen.level >= KITCHEN_MAX },
  { id: 'weeder', check: (s) => s.weedGame.rounds >= 1 },
  { id: 'weeder40', check: (s) => s.weedGame.best >= 40 },
  { id: 'gardenMaster', check: (s) => masteryLevel(s, 'garden') >= MASTERY_MAX },
  { id: 'cupsMaster', check: (s) => masteryLevel(s, 'cups') >= MASTERY_MAX },
  { id: 'weedsMaster', check: (s) => masteryLevel(s, 'weeds') >= MASTERY_MAX },
  { id: 'journey1', check: (s) => s.journey.count >= 1 },
  { id: 'journey3', check: (s) => s.journey.count >= 3 },
  { id: 'allSectors', check: (s) => SECTORS.every((x) => s.journey.visited.includes(x)) },
  { id: 'angler', check: (s) => Object.keys(s.fishing.caught).length >= 1 },
  { id: 'anglerAll', check: (s) => FISH.every((f) => s.fishing.caught[f.id]) },
  { id: 'baker', check: (s) => s.bakery.rounds >= 1 },
  { id: 'bakerAll', check: (s) => s.bakery.baked.length >= DOUGHS.length * SHAPES.length },
  { id: 'defender', check: (s) => s.pirates.wins >= 1 },
  { id: 'defender3', check: (s) => s.pirates.wins >= 3 },
  { id: 'waiter10', check: (s) => s.orders.served >= 10 },
  { id: 'waiter50', check: (s) => s.orders.served >= 50 },
  { id: 'album', check: (s) => s.album.gear.length >= 12 },
  { id: 'gifts6', check: (s) => giftsOwned(s) >= 6 },
  { id: 'giftsAll', check: (s) => giftsOwned(s) >= GIFT_COUNT },
  { id: 'photosAll', check: (s) => photosOwned(s) >= PHOTO_COUNT },
  { id: 'cellar1', check: (s) => s.cellar.opened >= 1 },
  { id: 'cellarLegend', check: (s) => cellarLegends(s) >= 1 },
  { id: 'cellarBook', check: (s) => cellarLegends(s) >= 6 },
  // v1.20 Ferne Gäste
  { id: 'farGuest', check: (s) => (s.far?.met.length ?? 0) >= 1 },
  { id: 'farFriends', check: (s) => farFriends(s) >= 4 },
  { id: 'trioPot', check: (s) => hasTrioPot(s) },
  { id: 'master1', check: (s) => (s.far?.found.length ?? 0) >= 1 },
  { id: 'masterAll', check: (s) => (s.far?.found.length ?? 0) >= MASTERS.length },
  { id: 'pairs4', check: (s) => (s.far?.pairs.length ?? 0) >= 4 },
  { id: 'pairsAll', check: (s) => (s.far?.pairs.length ?? 0) >= FAR_PAIRS.length },
  { id: 'passFull', check: (s) => (s.far?.stamps.length ?? 0) >= STAMPS.length },
  { id: 'exp1', check: (s) => s.expeditions.sent >= 1 },
  { id: 'expAll', check: (s) => s.expeditions.planets.filter((p) => p !== 'garden').length >= ATLAS_PLANETS - 1 },
  { id: 'expSecret', check: (s) => s.expeditions.planets.includes('garden') },
  { id: 'expCards', check: (s) => atlasComplete(s) },
  { id: 'friends1', check: (s) => bondMoments(s) - (s.bonds?.love ?? 0) >= 1 },
  { id: 'peacemaker', check: (s) => quarrelsSettled(s) >= PAIRS.length },
  { id: 'friendsAll', check: (s) => pairsComplete(s) >= PAIRS.length && PAIRS.length * BOND_STEPS > 0 },
  { id: 'wedding', check: (s) => (s.bonds?.love ?? 0) > LOVE_WEDDING },
  { id: 'cup1', check: (s) => wonCount(s) >= 1 },
  { id: 'cupAll', check: (s) => contestDone(s) },
  { id: 'cup30', check: (s) => !!s.contest.perfect },
  { id: 'fullMenu', check: (s) => menuSlotCount(s) >= 4 && s.menu.length >= menuSlotCount(s) && s.menu.every((r) => !!r) },
];

/** Neue Erfolge eintragen; gibt die neu erreichten IDs zurück. */
export function checkAchievements(s: GameState): string[] {
  const got: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (!s.achievements.includes(a.id) && a.check(s)) {
      s.achievements.push(a.id);
      got.push(a.id);
    }
  }
  return got;
}

// ---------- v1.0: Sternenangeln ----------

export type FishId = 'teabag' | 'herring' | 'puffer' | 'carp' | 'jelly' | 'cinnamon' | 'eel' | 'koi';
export interface FishDef { id: FishId; rarity: 1 | 2 | 3 | 4; min: number; max: number; depth: number; pull: number; sector?: Exclude<SectorId, 'home'> }
/** depth: 0 = nah am Steg, 1 = weit draußen. pull: wie stark der Fisch zieht (0..1). */
export const FISH: FishDef[] = [
  { id: 'teabag', rarity: 1, min: 8, max: 18, depth: 0.15, pull: 0.25 },
  { id: 'herring', rarity: 1, min: 12, max: 26, depth: 0.45, pull: 0.35, sector: 'frost' },
  { id: 'puffer', rarity: 2, min: 10, max: 22, depth: 0.3, pull: 0.45 },
  { id: 'carp', rarity: 2, min: 25, max: 60, depth: 0.7, pull: 0.55 },
  { id: 'jelly', rarity: 2, min: 15, max: 40, depth: 0.55, pull: 0.3, sector: 'nebula' },
  { id: 'cinnamon', rarity: 3, min: 14, max: 30, depth: 0.85, pull: 0.65, sector: 'ember' },
  { id: 'eel', rarity: 3, min: 50, max: 120, depth: 0.95, pull: 0.8 },
  { id: 'koi', rarity: 4, min: 40, max: 90, depth: 1, pull: 0.9, sector: 'quiet' },
];
const RARITY_WEIGHT = [0, 50, 22, 8, 2];
const RARITY_VALUE = [0, 1, 2, 4, 12];
export const FISH_CASTS = 5;
export const FISH_COOLDOWN = 15 * 60;
export const FISH_UNLOCK_EARNED = 20_000;
export interface FishingState { readyAt: number; rounds: number; caught: Partial<Record<FishId, { n: number; best: number }>> }
export function newFishing(): FishingState { return { readyAt: 0, rounds: 0, caught: {} }; }

export function fishDef(id: FishId): FishDef { return FISH.find((f) => f.id === id)!; }
export function fishingUnlocked(s: GameState): boolean { return s.totalEarned >= FISH_UNLOCK_EARNED || s.fishing.rounds > 0; }
export function fishingAvailable(s: GameState): boolean { return fishingUnlocked(s) && s.time >= s.fishing.readyAt; }
export function fishingCooldownLeft(s: GameState): number { return Math.max(0, s.fishing.readyAt - s.time); }

/** Welcher Fisch beißt? Weite Würfe locken seltene Fische, der Sektor bringt seinen eigenen Fisch öfter. */
export function pickFish(s: GameState, distance: number, rng: Rng): { id: FishId; size: number; bait?: boolean } {
  const bait = useBait(s);
  const weights = FISH.map((f) => {
    const near = 1 - Math.min(1, Math.abs(f.depth - distance) * 1.6);
    let w = RARITY_WEIGHT[f.rarity] * (0.15 + near);
    if (f.sector && f.sector === s.journey.sector) w *= 3;
    if (f.rarity >= 3 && distance < 0.5) w *= 0.2;
    if (f.rarity >= 3) w *= bait * festRareFishMult(s);
    return w;
  });
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  let i = 0;
  for (; i < FISH.length - 1; i++) { r -= weights[i]; if (r <= 0) break; }
  const f = FISH[i];
  return { id: f.id, size: Math.round(f.min + (f.max - f.min) * Math.pow(rng(), 1.6)), bait: bait > 1 };
}

export function fishValue(s: GameState, id: FishId): number {
  const v = RARITY_VALUE[fishDef(id).rarity];
  return Math.max(30 * v, steadyTps(s) * 15 * v) * minigameMultiplier(s) * festFishMult(s);
}

export function finishFishing(s: GameState, catches: { id: FishId; size: number }[]): { coins: number; fresh: FishId[] } {
  const fresh: FishId[] = [];
  let coins = 0;
  for (const c of catches) {
    const prev = s.fishing.caught[c.id];
    if (!prev && !fresh.includes(c.id)) fresh.push(c.id);
    s.fishing.caught[c.id] = { n: (prev?.n ?? 0) + 1, best: Math.max(prev?.best ?? 0, c.size) };
    coins += fishValue(s, c.id);
    const ing = fishIngredient(c.id);
    if (ing) addPantry(s, ing, 1);
  }
  s.fishing = { ...s.fishing, readyAt: s.time + FISH_COOLDOWN * minigameCooldownMult(s) * dexFishMult(s), rounds: s.fishing.rounds + 1 };
  if (coins > 0) earn(s, coins);
  return { coins, fresh };
}

// ---------- v1.0: Keksbäckerei ----------

export type Dough = 'butter' | 'choco' | 'matcha' | 'cinnamon' | 'lemon';
export type Shape = 'star' | 'moon' | 'planet';
export const DOUGHS: Dough[] = ['butter', 'choco', 'matcha', 'cinnamon', 'lemon'];
export const SHAPES: Shape[] = ['star', 'moon', 'planet'];
/** v1.9: neue Teigsorten werden mit der Zahl der Backschichten freigeschaltet. */
export const DOUGH_UNLOCK: Record<Dough, number> = { butter: 0, choco: 0, matcha: 0, cinnamon: 3, lemon: 8 };
/** Welche Aromen ein Keks besonders gut begleitet (Lieblingspaar zum Tee). */
export const DOUGH_AROMAS: Record<Dough, Aroma[]> = {
  butter: ['sweet', 'floral'],
  choco: ['spicy', 'cosmic'],
  matcha: ['herb', 'mineral'],
  cinnamon: ['spicy', 'sweet'],
  lemon: ['floral', 'herb'],
};
export const BAKE_COOLDOWN = 15 * 60;
export const BAKE_SECONDS = 35;
export const JAR_MAX = 60;
/** v1.9: Keksregal mit drei Dosen, je Teigsorte höchstens eine. */
export const JAR_SLOTS = 3;
/** Keks zum Tee: +4 % Produktion je Platz, +8 % beim Lieblingspaar, solange die Dose nicht leer ist. */
export const PAIR_BONUS = 0.04;
export const PAIR_BONUS_BEST = 0.08;
/** Jeder Platz mit diesem Keks lässt die Gäste 25 % schneller naschen. */
export const PAIR_NIBBLE = 0.25;
export interface CookieJar { dough: Dough; shape: Shape; n: number; nibble?: number }
export interface BakeryState { readyAt: number; rounds: number; total: number; baked: string[]; jars: CookieJar[] }
export function newBakery(): BakeryState { return { readyAt: 0, rounds: 0, total: 0, baked: [], jars: [] }; }

export function bakeryUnlocked(s: GameState): boolean { return kitchenUnlocked(s) || s.bakery.rounds > 0; }
export function bakeryAvailable(s: GameState): boolean { return bakeryUnlocked(s) && s.time >= s.bakery.readyAt; }
export function bakeryCooldownLeft(s: GameState): number { return Math.max(0, s.bakery.readyAt - s.time); }
export function doughUnlocked(s: GameState, d: Dough): boolean { return s.bakery.rounds >= DOUGH_UNLOCK[d] || (s.pantry.herbsTotal >= HERB_UNLOCK[d] && HERB_UNLOCK[d] > 0); }
export function jarFor(s: GameState, d: Dough): CookieJar | undefined { return s.bakery.jars.find((j) => j.dough === d && j.n > 0); }

/** Alte Spielstände hatten eine einzige Dose (bakery.jar). */
function migrateBakery(raw: (Partial<BakeryState> & { jar?: CookieJar | null; nibble?: number }) | undefined): BakeryState {
  const base = newBakery();
  if (!raw) return base;
  const jars = raw.jars ?? (raw.jar ? [{ ...raw.jar, nibble: raw.nibble ?? 0 }] : []);
  return { readyAt: raw.readyAt ?? 0, rounds: raw.rounds ?? 0, total: raw.total ?? 0, baked: [...(raw.baked ?? [])], jars: jars.map((j) => ({ ...j })) };
}

/** Sekunden, bis die Gäste den nächsten Keks aus einer Dose naschen (Mondkekse halten länger). */
export function cookieInterval(shape: Shape): number { return shape === 'moon' ? 32 : 20; }
/** Wie schnell aus dieser Dose genascht wird: Kekse zum Tee gehen schneller weg. */
export function jarInterval(s: GameState, j: CookieJar): number {
  return cookieInterval(j.shape) * dexCookieMult(s) / (1 + PAIR_NIBBLE * pairedSlots(s, j.dough)) * festNibbleMult(s);
}
/** Sternkekse wirken stärker. */
function cookiePower(s: GameState, dough: Dough): number {
  const j = jarFor(s, dough);
  if (!j) return 0;
  return j.shape === 'star' ? 1.6 : 1;
}
/** Butterkekse: +15 % Produktion. */
export function cookieProdMult(s: GameState): number { return 1 + 0.15 * cookiePower(s, 'butter'); }
/** Schokokekse: Tippen auf die Kanne +50 %. */
export function cookieClickMult(s: GameState): number { return 1 + 0.5 * cookiePower(s, 'choco'); }
/** Matchakekse: Gäste werden 50 % schneller Freunde. */
export function cookieFavorMult(s: GameState): number { return 1 + 0.5 * cookiePower(s, 'matcha'); }

/** Keks zum Tee für einen Platz der Tageskarte wählen (null = keiner). */
export function setMenuCookie(s: GameState, slot: number, dough: Dough | null): void {
  const list = [...(s.menuCookies ?? [])];
  while (list.length <= slot) list.push(null);
  list[slot] = dough;
  s.menuCookies = list;
}

/** Lieblingspaar: Der Keks teilt ein Aroma mit dem Tee. */
export function isBestPair(r: Recipe, d: Dough): boolean {
  const aromas = recipeAromas(r);
  return DOUGH_AROMAS[d].some((a) => aromas.includes(a));
}

function pairedSlots(s: GameState, d: Dough): number {
  return s.menu.filter((r, i) => r && s.menuCookies?.[i] === d).length;
}

/** Bonus eines einzelnen Platzes (0, wenn kein Keks gewählt oder die Dose leer ist). */
export function pairBonus(s: GameState, slot: number): number {
  const r = s.menu[slot];
  const d = s.menuCookies?.[slot];
  if (!r || !d || !jarFor(s, d)) return 0;
  const base = (isBestPair(r, d) ? PAIR_BONUS_BEST : PAIR_BONUS) * festPairMult(s);
  // v1.20: Ein entdecktes Traumpaar verdoppelt den Bonus.
  const fav = pairAt(s, slot);
  return fav && s.far?.pairs.includes(fav.id) ? base * PAIR_FAVORITE_MULT : base;
}

export function pairingMultiplier(s: GameState): number {
  let sum = 0;
  for (let i = 0; i < s.menu.length; i++) sum += pairBonus(s, i);
  return 1 + sum;
}

/** Backschicht abschließen: perfekte Kekse zählen doppelt, Glücksbleche dreifach, Planetenkekse ergeben mehr Stück.
 *  Die Kekse kommen in die Dose ihrer Teigsorte. Ist das Regal voll, wird die leerste Dose ersetzt. */
export function finishBaking(s: GameState, dough: Dough, shape: Shape, perfect: number, good: number, lucky = 0, burnt = 0): number {
  const raw = (Math.max(0, Math.floor(perfect)) * 2 + Math.max(0, Math.floor(good)) + Math.max(0, Math.floor(lucky)) * 3) * (shape === 'planet' ? 1.3 : 1);
  const n = Math.round(raw > 0 ? raw * useHerbs(s) : 0);
  const id = `${dough}-${shape}`;
  if (n > 0) {
    const jars = s.bakery.jars.filter((j) => j.n > 0).map((j) => ({ ...j }));
    const own = jars.find((j) => j.dough === dough);
    if (own) {
      own.n = Math.min(JAR_MAX, own.n + n);
      if (own.shape !== shape) { own.shape = shape; own.nibble = 0; }
    } else {
      if (jars.length >= JAR_SLOTS) {
        const low = jars.reduce((a, b) => (b.n < a.n ? b : a));
        jars.splice(jars.indexOf(low), 1);
      }
      jars.push({ dough, shape, n: Math.min(JAR_MAX, n), nibble: 0 });
    }
    s.bakery.jars = jars;
    if (!s.bakery.baked.includes(id)) s.bakery.baked = [...s.bakery.baked, id];
  }
  s.bakery = { ...s.bakery, readyAt: s.time + BAKE_COOLDOWN * minigameCooldownMult(s), rounds: s.bakery.rounds + 1, total: s.bakery.total + n };
  addPantry(s, 'bait', bakeBait(n));
  recordBake(s, dough, shape, perfect, good, lucky, burnt, n);
  return n;
}

function tickCookies(s: GameState, step: number, events: GameEvent[]): void {
  if (!s.bakery.jars.length) return;
  let emptied = false;
  const jars: CookieJar[] = [];
  for (const j0 of s.bakery.jars) {
    const j = { ...j0, nibble: (j0.nibble ?? 0) + step };
    const every = jarInterval(s, j);
    while (j.nibble >= every && j.n > 0) {
      j.nibble -= every;
      j.n -= 1;
    }
    if (j.n > 0) jars.push(j); else emptied = true;
  }
  s.bakery.jars = jars;
  if (emptied) events.push({ type: 'jarEmpty' });
}

// ---------- v1.0: Piratenabwehr ----------

export const PIRATE_COOLDOWN = 30 * 60;
export const PIRATE_UNLOCK_EARNED = 500_000;
export const PIRATE_WAVES = 6;
/** v1.1: Einsätze der Piraten-Kampagne (Käpt'n Bitterblatt). */
export const PIRATE_MISSIONS = 5;
export type PirateMode = { kind: 'mission'; idx: number } | { kind: 'raid' } | { kind: 'endless' };
export interface PirateState {
  readyAt: number; rounds: number; best: number; wins: number;
  /** Abgeschlossene Kampagnen-Einsätze (0..PIRATE_MISSIONS). */
  mission: number;
  /** Beste Welle im Endlosmodus. */
  endless: number;
  /** Gemütlich: schwächere Schiffe, mehr Schilde. */
  cozy: boolean;
  /** v1.14: zuletzt gewählte Karte für Patrouille und Endlosmodus. */
  map?: string;
  /** v1.15.1: Piratenalarm aus. Die Abwehr bleibt freiwillig spielbar, nichts anderes wird dadurch blockiert. */
  off?: boolean;
}
export function newPirates(): PirateState { return { readyAt: 0, rounds: 0, best: 0, wins: 0, mission: 0, endless: 0, cozy: false }; }
export function piratesUnlocked(s: GameState): boolean { return s.totalEarned >= PIRATE_UNLOCK_EARNED || s.pirates.rounds > 0; }
export function piratesAvailable(s: GameState): boolean { return piratesUnlocked(s) && s.time >= s.pirates.readyAt; }
/** Alarm (Toast, Licht, rote Markierung): nur wenn bereit und nicht abgeschaltet. */
export function piratesAlarm(s: GameState): boolean { return piratesAvailable(s) && !s.pirates.off; }
export function piratesCooldownLeft(s: GameState): number { return Math.max(0, s.pirates.readyAt - s.time); }
export function pirateCampaignDone(s: GameState): boolean { return s.pirates.mission >= PIRATE_MISSIONS; }

/**
 * Abwehr abgeschlossen: Belohnung je überstandener Welle, Bonus für den Sieg. Verlieren kostet nichts,
 * nur die Pause bis zur nächsten Sichtung ist dann kürzer.
 */
export function finishPirates(s: GameState, waves: number, won: boolean, mode: PirateMode = { kind: 'raid' }): number {
  const raw = Math.max(0, Math.floor(waves));
  const w = mode.kind === 'endless' ? Math.min(12, raw) * 0.75 : Math.min(PIRATE_WAVES, raw);
  const win = won && mode.kind !== 'endless';
  const coins = Math.max(400 * w + (win ? 3000 : 0), steadyTps(s) * (45 * w + (win ? 240 : 0))) * minigameMultiplier(s) * talentPirateCoins(s);
  const p = s.pirates;
  const cooldown = PIRATE_COOLDOWN * minigameCooldownMult(s) * (won || mode.kind === 'endless' ? 1 : 0.35);
  s.pirates = {
    ...p,
    readyAt: s.time + cooldown,
    rounds: p.rounds + 1,
    best: mode.kind === 'endless' ? p.best : Math.max(p.best, Math.min(PIRATE_WAVES, raw)),
    wins: p.wins + (win ? 1 : 0),
    mission: mode.kind === 'mission' && won && mode.idx === p.mission ? p.mission + 1 : p.mission,
    endless: mode.kind === 'endless' ? Math.max(p.endless, raw) : p.endless,
  };
  if (coins > 0) earn(s, coins);
  return coins;
}

// ---------- v1.0: Bestellungen der Gäste ----------

export type OrderWant = { kind: 'sig'; sig: string } | { kind: 'wish'; aroma: Aroma; temp: Temp } | { kind: 'cookie'; dough: Dough };
export interface Order { id: number; species: SpeciesId; want: OrderWant; until: number }
export interface OrderState {
  list: Order[]; nextAt: number; served: number; bySpecies: Partial<Record<SpeciesId, number>>; seq: number;
  /** Zuletzt servierter Wunsch je Stammgast (v1.3: Gäste erinnern sich daran). */
  last?: Partial<Record<SpeciesId, OrderWant>>;
}
export function newOrders(): OrderState { return { list: [], nextAt: 90, served: 0, bySpecies: {}, seq: 1 }; }
export const ORDER_LIFETIME = 8 * 60;
export const ORDER_MAX = 2;
export const COOKIE_ORDER_COST = 3;

export function ordersUnlocked(s: GameState): boolean { return menuSlotCount(s) > 0; }

export function spawnOrder(s: GameState, rng: Rng): Order | null {
  const arrived = SPECIES.filter((sp) => hasArrived(s, sp.id) && !s.orders.list.some((o) => o.species === sp.id));
  if (!arrived.length) return null;
  const fav = festOrderSpecies(s, arrived.map((a) => a.id), rng);
  const sp = (fav && arrived.find((a) => a.id === fav)) || arrived[Math.floor(rng() * arrived.length)];
  const sigs = SIGNATURES.filter((g) => g.species === sp.id && s.discovered.includes(g.id));
  const r = rng();
  let want: OrderWant;
  if (bakeryUnlocked(s) && s.bakery.rounds > 0 && r < 0.25) { const open = DOUGHS.filter((d) => doughUnlocked(s, d)); want = { kind: 'cookie', dough: open[Math.floor(rng() * open.length)] }; }
  else if (sigs.length && r < 0.6) want = { kind: 'sig', sig: sigs[Math.floor(rng() * sigs.length)].id };
  else want = { kind: 'wish', aroma: sp.likes[Math.floor(rng() * sp.likes.length)], temp: sp.temp };
  const o: Order = { id: s.orders.seq++, species: sp.id, want, until: s.time + ORDER_LIFETIME };
  s.orders.list = [...s.orders.list, o];
  return o;
}

export function orderSatisfied(s: GameState, o: Order): boolean {
  const w = o.want;
  if (w.kind === 'cookie') return (jarFor(s, w.dough)?.n ?? 0) >= COOKIE_ORDER_COST;
  if (w.kind === 'sig') return s.menu.some((r) => r && signatureFor(r)?.id === w.sig);
  return s.menu.some((r) => r && r.temp === w.temp && recipeAromas(r).includes(w.aroma));
}

export function orderReward(s: GameState, o: Order): number {
  const k = o.want.kind === 'sig' ? 1.5 : o.want.kind === 'cookie' ? 1.25 : 1;
  return Math.max(250, steadyTps(s) * 120) * k * minigameMultiplier(s) * (hasPerk(s, 'generous') ? 2 : 1) * talentOrderMult(s) * dexOrderMult(s) * festOrderRewardMult(s) * masterMult(s, 'golden_pour');
}

/** v1.13: Passt ein frisch gebrühter Tee zu einem Teewunsch? (Kekswünsche nie.) */
export function recipeMeetsWant(w: OrderWant, r: Recipe): boolean {
  if (w.kind === 'cookie') return false;
  if (w.kind === 'sig') return signatureFor(r)?.id === w.sig;
  return r.temp === w.temp && recipeAromas(r).includes(w.aroma);
}

/** Bestellung servieren: Trinkgeld und ein ordentlicher Schub Freundschaft. */
export function serveOrder(s: GameState, id: number): number | null {
  const o = s.orders.list.find((x) => x.id === id);
  if (!o || !orderSatisfied(s, o)) return null;
  return completeOrder(s, o);
}

/**
 * v1.13: Bestellung direkt vom Brühtisch servieren, ohne den Tee auf die Karte zu setzen.
 * Der Tee wird dabei gebrüht (zählt also auch als Entdeckung) und landet in „Meine Rezepte“.
 */
export function serveOrderWith(s: GameState, id: number, recipe: Recipe): { coins: number; brewed: BrewResult } | null {
  const o = s.orders.list.find((x) => x.id === id);
  if (!o || !recipeMeetsWant(o.want, normalizeRecipe(recipe))) return null;
  const brewed = brew(s, recipe);
  return { coins: completeOrder(s, o), brewed };
}

/** v1.13: Dem Kritiker direkt einen Tee servieren. Gibt das Brühergebnis zurück, wenn er begeistert ist. */
export function serveCritic(s: GameState, recipe: Recipe, rng: Rng = Math.random): BrewResult | null {
  const c = s.critic;
  const r = normalizeRecipe(recipe);
  if (!c || !criticSatisfiedBy(c, r)) return null;
  const brewed = brew(s, r);
  criticDelighted(s, rng);
  return brewed;
}

function criticDelighted(s: GameState, rng: Rng): void {
  s.critic = null;
  s.criticStars = Math.min(CRITIC_STARS_MAX, s.criticStars + 1);
  s.nextCriticAt = s.time + (1200 + rng() * 1200) * festCriticGapMult(s) / masterMult(s, 'critics_darling');
}

function completeOrder(s: GameState, o: Order): number {
  const id = o.id;
  const coins = orderReward(s, o);
  if (o.want.kind === 'cookie') {
    const d = o.want.dough;
    s.bakery.jars = s.bakery.jars.map((j) => (j.dough === d ? { ...j, n: j.n - COOKIE_ORDER_COST } : j)).filter((j) => j.n > 0);
    recordWish(s, d, o.species);
  }
  const lvl = favorLevel(s, o.species);
  s.cups[o.species] += Math.max(5, (favorThreshold(lvl + 1) - favorThreshold(Math.max(1, lvl))) * 0.15);
  s.far.run.orders++;
  s.orders = { ...s.orders, list: s.orders.list.filter((x) => x.id !== id), served: s.orders.served + 1, bySpecies: { ...s.orders.bySpecies, [o.species]: (s.orders.bySpecies[o.species] ?? 0) + 1 }, last: { ...s.orders.last, [o.species]: o.want } };
  earn(s, coins);
  return coins;
}

export function dismissOrder(s: GameState, id: number): void {
  s.orders = { ...s.orders, list: s.orders.list.filter((x) => x.id !== id) };
}

function tickOrders(s: GameState, rng: Rng, visible: boolean, events: GameEvent[]): void {
  if (s.orders.list.some((o) => o.until <= s.time)) s.orders = { ...s.orders, list: s.orders.list.filter((o) => o.until > s.time) };
  if (!visible || !ordersUnlocked(s) || s.orders.list.length >= ORDER_MAX || s.time < s.orders.nextAt) return;
  const o = spawnOrder(s, rng);
  s.orders.nextAt = s.time + (120 + rng() * 180) * festOrderGapMult(s);
  if (o) events.push({ type: 'order', species: o.species });
}

// ---------- v1.0: Gästealbum ----------

/** Merkt sich, in welchen Sektoren man welche Gäste (mit ihrer Ausrüstung) getroffen hat. */
function recordGear(s: GameState): void {
  for (const sp of CORE_SPECIES) {
    if (!hasArrived(s, sp.id)) continue;
    const key = `${sp.id}:${s.journey.sector}`;
    if (!s.album.gear.includes(key)) s.album.gear = [...s.album.gear, key];
  }
}

// ---------- v1.1: Kampagne ----------
// Drei Ebenen: die Hauptgeschichte „Opa Oolongs Rezeptbuch“ (8 Kapitel, an Meilensteine gebunden),
// Bitten der Stammgäste (2 je Spezies, kleine Aufgaben mit Gesprächen) und kurze Plaudereien am Tresen.

export const MAIN_CHAPTERS = 8;
export const CHATS_PER_SPECIES = 3;
export const CHAT_LIFETIME = 4 * 60;

export interface QuestEntry { st: 'active' | 'done'; base: number; ready?: boolean }
export interface StoryState {
  /** Abgeschlossene Kapitel der Hauptgeschichte. */
  main: number;
  /** Antwort je Kapitel (Index = Kapitel). */
  choices: number[];
  /** Höchstes Kapitel, für das schon ein Hinweis kam. */
  notified: number;
  /** Spielzeit, zu der das letzte Kapitel abgeschlossen wurde. */
  lastAt: number;
  quests: Record<string, QuestEntry>;
  chat: { species: SpeciesId; id: number; until: number } | null;
  chatAt: number;
  chats: string[];
}
export function newStory(): StoryState {
  return { main: 0, choices: [], notified: 0, lastAt: 0, quests: {}, chat: null, chatAt: 180, chats: [] };
}
function migrateStory(raw: Partial<StoryState> | undefined): StoryState {
  const b = newStory();
  if (!raw) return b;
  return {
    ...b, ...raw,
    choices: [...(raw.choices ?? [])],
    quests: Object.fromEntries(Object.entries(raw.quests ?? {}).map(([k, v]) => [k, { ...v }])),
    chats: [...(raw.chats ?? [])],
    chat: raw.chat ? { ...raw.chat } : null,
  };
}

const lifetime = (s: GameState) => s.journey.lifetimeEarned + s.totalEarned;

/** Piratenalarm aus: Die Piraten-Kapitel kommen dann einfach nach einer kleinen Pause (wie das letzte Kapitel). */
const CALM_WAIT = 300;
function calmInstead(s: GameState): boolean { return !!s.pirates.off && s.time >= s.story.lastAt + CALM_WAIT; }

/** Wann ein Kapitel der Hauptgeschichte bereit ist (Index = Kapitel). */
const MAIN_REQ: ((s: GameState) => boolean)[] = [
  (s) => lifetime(s) >= 2_000,
  (s) => s.fishing.rounds >= 1,
  (s) => s.bakery.rounds >= 1,
  (s) => s.pirates.mission >= 1 || calmInstead(s),
  (s) => s.pirates.mission >= 3 || calmInstead(s),
  (s) => s.pirates.mission >= 4 || calmInstead(s),
  (s) => s.pirates.mission >= 5 || calmInstead(s),
  (s) => s.time >= s.story.lastAt + 120,
];
/** Was für das nächste Kapitel noch fehlt (für das Geschichtenbuch). */
export type MainHint = 'earn' | 'fish' | 'bake' | 'pirate1' | 'pirate3' | 'pirate4' | 'pirate5' | 'wait';
const MAIN_HINT: MainHint[] = ['earn', 'fish', 'bake', 'pirate1', 'pirate3', 'pirate4', 'pirate5', 'wait'];

export function mainReady(s: GameState): boolean {
  return s.story.main < MAIN_CHAPTERS && MAIN_REQ[s.story.main](s);
}
export function mainHint(s: GameState): MainHint | null {
  if (s.story.main >= MAIN_CHAPTERS) return null;
  const h = MAIN_HINT[s.story.main];
  return s.pirates.off && h.startsWith('pirate') ? 'wait' : h;
}
export function mainChoice(s: GameState, ch: number): number | undefined {
  const c = s.story.choices[ch];
  return c === undefined || c < 0 ? undefined : c;
}

/** Belohnung für Kapitel und Bitten: Teeproduktion einiger Minuten, mindestens ein kleiner Grundbetrag. */
export function storyReward(s: GameState, seconds: number): number {
  return Math.max(150, tps(s) * seconds);
}

/** Kapitel abschließen. Gibt die Belohnung zurück (0, wenn das Kapitel nicht dran war). */
export function finishMain(s: GameState, ch: number, choice: number): number {
  if (ch !== s.story.main || !mainReady(s)) return 0;
  s.story.choices[ch] = choice;
  s.story.main = ch + 1;
  s.story.lastAt = s.time;
  const r = storyReward(s, 120);
  earn(s, r);
  return r;
}

// Bitten der Gäste. Ziele zählen nur, was nach dem Annehmen passiert.
export type QuestMetric = 'fish' | 'bake' | 'orders' | 'ordersOwn' | 'stars' | 'pirates' | 'fishKind';
export interface QuestDef { id: string; species: SpeciesId; metric: QuestMetric; n: number; fish?: FishId }
export const QUESTS: QuestDef[] = [
  { id: 'crew1', species: 'crew', metric: 'fish', n: 3 },
  { id: 'crew2', species: 'crew', metric: 'ordersOwn', n: 2 },
  { id: 'glorbs1', species: 'glorbs', metric: 'bake', n: 10 },
  { id: 'glorbs2', species: 'glorbs', metric: 'fishKind', n: 1, fish: 'jelly' },
  { id: 'vexari1', species: 'vexari', metric: 'orders', n: 3 },
  { id: 'vexari2', species: 'vexari', metric: 'stars', n: 3 },
  { id: 'lumids1', species: 'lumids', metric: 'stars', n: 2 },
  { id: 'lumids2', species: 'lumids', metric: 'fish', n: 4 },
  { id: 'pebbles1', species: 'pebbles', metric: 'bake', n: 20 },
  { id: 'pebbles2', species: 'pebbles', metric: 'pirates', n: 1 },
  { id: 'squids1', species: 'squids', metric: 'fish', n: 5 },
  { id: 'squids2', species: 'squids', metric: 'ordersOwn', n: 3 },
  // v1.20 Ferne Gäste
  { id: 'moths1', species: 'moths', metric: 'stars', n: 3 },
  { id: 'moths2', species: 'moths', metric: 'bake', n: 10 },
  { id: 'tardis1', species: 'tardis', metric: 'fish', n: 4 },
  { id: 'tardis2', species: 'tardis', metric: 'ordersOwn', n: 2 },
  { id: 'newts1', species: 'newts', metric: 'orders', n: 3 },
  { id: 'newts2', species: 'newts', metric: 'pirates', n: 1 },
  { id: 'whales1', species: 'whales', metric: 'fish', n: 3 },
  { id: 'whales2', species: 'whales', metric: 'stars', n: 4 },
];
export function questDef(id: string): QuestDef { return QUESTS.find((q) => q.id === id)!; }

function fishTotal(s: GameState, kind?: FishId): number {
  if (kind) return s.fishing.caught[kind]?.n ?? 0;
  return Object.values(s.fishing.caught).reduce((a, c) => a + (c?.n ?? 0), 0);
}
function questMetric(s: GameState, q: QuestDef): number {
  switch (q.metric) {
    case 'fish': return fishTotal(s);
    case 'fishKind': return fishTotal(s, q.fish);
    case 'bake': return s.bakery.total;
    case 'orders': return s.orders.served;
    case 'ordersOwn': return s.orders.bySpecies[q.species] ?? 0;
    case 'stars': return s.starsCaught;
    // Piratenalarm aus: Opa Gneis wünscht sich stattdessen eine Sternschnuppe (draußen ist es ja ruhig).
    case 'pirates': return s.pirates.off ? s.starsCaught : s.pirates.wins;
  }
}
/** Ist die Aufgabe überhaupt machbar (Aktivität freigeschaltet)? */
function questPossible(s: GameState, q: QuestDef): boolean {
  switch (q.metric) {
    case 'fish': case 'fishKind': return fishingUnlocked(s);
    case 'bake': return bakeryUnlocked(s);
    case 'orders': case 'ordersOwn': return ordersUnlocked(s);
    case 'pirates': return !!s.pirates.off || piratesUnlocked(s);
    case 'stars': return true;
  }
}
export function questProgress(s: GameState, id: string): number {
  const q = questDef(id);
  const e = s.story.quests[id];
  if (!e) return 0;
  if (e.st === 'done') return q.n;
  return Math.max(0, Math.min(q.n, questMetric(s, q) - e.base));
}

/** Welche Bitte ein Gast gerade hat: angeboten, läuft, fertig zum Abgeben, oder keine. */
export type QuestView = { id: string; st: 'offer' | 'active' | 'ready' } | null;
export function questFor(s: GameState, sp: SpeciesId): QuestView {
  if (!regularPresent(s, sp)) return null;
  const list = QUESTS.filter((q) => q.species === sp);
  for (let i = 0; i < list.length; i++) {
    const q = list[i];
    const e = s.story.quests[q.id];
    if (e?.st === 'done') continue;
    if (e?.st === 'active') return { id: q.id, st: questProgress(s, q.id) >= q.n ? 'ready' : 'active' };
    // Die erste Bitte nach dem ersten Kapitel der Gastgeschichte, die zweite nach dem zweiten.
    if (s.readChapters[sp] >= i + 1 && questPossible(s, q)) return { id: q.id, st: 'offer' };
    return null;
  }
  return null;
}
/** Piratenalarm umgeschaltet: laufende Piraten-Bitten neu starten, damit der Zähler zur neuen Aufgabe passt. */
export function setPiratesOff(s: GameState, off: boolean): void {
  s.pirates = { ...s.pirates, off };
  rebaseBitter(s);
  for (const q of QUESTS) {
    const e = s.story.quests[q.id];
    if (q.metric === 'pirates' && e?.st === 'active') s.story.quests[q.id] = { ...e, base: questMetric(s, q) };
  }
}
export function acceptQuest(s: GameState, id: string): boolean {
  const q = questDef(id);
  const v = questFor(s, q.species);
  if (!v || v.id !== id || v.st !== 'offer') return false;
  s.story.quests[id] = { st: 'active', base: questMetric(s, q) };
  return true;
}
/** Bitte abgeben. Gibt die Belohnung zurück. */
export function completeQuest(s: GameState, id: string): number {
  const q = questDef(id);
  const v = questFor(s, q.species);
  if (!v || v.id !== id || v.st !== 'ready') return 0;
  s.story.quests[id] = { ...s.story.quests[id], st: 'done' };
  const lvl = favorLevel(s, q.species);
  s.cups[q.species] += Math.max(10, (favorThreshold(lvl + 1) - favorThreshold(Math.max(1, lvl))) * 0.25);
  const r = storyReward(s, 300) * (hasPerk(s, 'generous') ? 2 : 1);
  earn(s, r);
  return r;
}
export function questsDone(s: GameState): number {
  return Object.values(s.story.quests).filter((e) => e.st === 'done').length;
}

/** Plaudereien: ab und zu möchte ein Stammgast kurz reden. */
export function chatFor(s: GameState, sp: SpeciesId): number | null {
  const c = s.story.chat;
  return c && c.species === sp && c.until > s.time ? c.id : null;
}
/** Plauderei beenden. Gibt die Belohnung zurück. */
export function finishChat(s: GameState, sp: SpeciesId): number {
  const id = chatFor(s, sp);
  if (id === null) return 0;
  const key = `${sp}:${id}`;
  if (!s.story.chats.includes(key)) s.story.chats.push(key);
  s.story.chat = null;
  s.cups[sp] += 5 + favorLevel(s, sp) * 2;
  const r = storyReward(s, 45);
  earn(s, r);
  return r;
}

function tickStory(s: GameState, rng: Rng, visible: boolean, events: GameEvent[]): void {
  const st = s.story;
  if (mainReady(s) && st.notified <= st.main) {
    st.notified = st.main + 1;
    events.push({ type: 'mainReady', chapter: st.main });
  }
  for (const [id, e] of Object.entries(st.quests)) {
    if (e.st !== 'active' || e.ready) continue;
    const q = questDef(id);
    if (questMetric(s, q) - e.base >= q.n) {
      e.ready = true;
      events.push({ type: 'questReady', species: q.species });
    }
  }
  if (st.chat && st.chat.until <= s.time) st.chat = null;
  if (!st.chat && visible && s.time >= st.chatAt) {
    const present = SPECIES.filter((sp) => regularPresent(s, sp.id) && !questFor(s, sp.id) && !unreadChapter(s, sp.id));
    st.chatAt = s.time + 240 + Math.floor(rng() * 240);
    if (present.length) {
      const sp = present[Math.floor(rng() * present.length)].id;
      // Noch nicht gehörte Plaudereien zuerst.
      const fresh = Array.from({ length: CHATS_PER_SPECIES }, (_, i) => i).filter((i) => !st.chats.includes(`${sp}:${i}`));
      const pool = fresh.length ? fresh : Array.from({ length: CHATS_PER_SPECIES }, (_, i) => i);
      st.chat = { species: sp, id: pool[Math.floor(rng() * pool.length)], until: s.time + CHAT_LIFETIME };
      events.push({ type: 'chat', species: sp });
    }
  }
}

// ---------- v1.33 Teehaus-Ausbau: das ganze Teehaus wächst in zehn Stufen ----------
/** Kosten je Stufe (Index = Stufe - 1). Stufe 1 hat man von Anfang an. */
export const HOUSE_COSTS = [0, 250_000, 25_000_000, 2_500_000_000, 250e9, 25e12, 2.5e15, 250e15, 25e18, 2.5e21];
/** Wie viele Gebäude insgesamt stehen müssen, bevor die Stufe möglich ist. */
export const HOUSE_NEEDS = [0, 25, 80, 160, 260, 380, 520, 680, 860, 1060];
export const HOUSE_MAX = HOUSE_COSTS.length;
/** Bis hierher gibt es Bilder (alle zehn Stufen). */
export const HOUSE_BUILT = 10;

/** Jede Ausbaustufe über der ersten: +5 % Produktion. */
export function houseMultiplier(s: GameState): number {
  return 1 + 0.05 * (Math.max(1, s.house ?? 1) - 1);
}

export function houseNext(s: GameState): { stage: number; cost: number; need: number } | null {
  const cur = s.house ?? 1;
  if (cur >= Math.min(HOUSE_MAX, HOUSE_BUILT)) return null;
  return { stage: cur + 1, cost: HOUSE_COSTS[cur], need: HOUSE_NEEDS[cur] };
}

export function canBuildHouse(s: GameState): boolean {
  const n = houseNext(s);
  return !!n && totalBuildings(s) >= n.need && s.coins >= n.cost;
}

export function buildHouse(s: GameState): boolean {
  const n = houseNext(s);
  if (!n || !canBuildHouse(s)) return false;
  s.coins -= n.cost;
  s.house = n.stage;
  return true;
}
