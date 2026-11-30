// Statische Spieldaten (nur Zahlen und IDs). Alle Texte stehen in src/i18n.
// Startwerte aus dem Game-Design-Dokument, per Simulation angepasst (npm run sim).

export type Aroma = 'sweet' | 'herb' | 'spicy' | 'floral' | 'mineral' | 'cosmic';
export type Temp = 'iced' | 'warm' | 'hot' | 'boiling';
export type BaseTea = 'green' | 'black' | 'white';
export type SpeciesId = 'crew' | 'glorbs' | 'vexari' | 'lumids';
export type IngredientId =
  | 'honey' | 'lemon' | 'mint'
  | 'comet_ice' | 'jelly_pearls' | 'moon_sugar'
  | 'ember_pepper' | 'amber_resin' | 'roast_spores'
  | 'star_blossom' | 'photon_nectar' | 'aurora_dew';
export type BuildingId = 'kettle' | 'drone' | 'garden' | 'lounge' | 'asteroid' | 'caravan' | 'icewell';

export interface BuildingDef {
  id: BuildingId;
  baseCost: number;
  baseProd: number;
}

export const BUILDINGS: BuildingDef[] = [
  { id: 'kettle', baseCost: 15, baseProd: 0.1 },
  { id: 'drone', baseCost: 120, baseProd: 1 },
  { id: 'garden', baseCost: 1_300, baseProd: 8 },
  { id: 'lounge', baseCost: 14_000, baseProd: 50 },
  { id: 'asteroid', baseCost: 150_000, baseProd: 280 },
  { id: 'caravan', baseCost: 1_700_000, baseProd: 1_500 },
  { id: 'icewell', baseCost: 20_000_000, baseProd: 8_000 },
];

/** Preisanstieg pro gekauftem Gebäude (GDD: 1,15; per Simulation auf 1,17 angehoben). */
export const PRICE_GROWTH = 1.17;

/** Stückzahlen, bei denen ein Gebäude-Upgrade (Produktion ×2) erscheint. */
/** Sichtbare Ausbaustufen eines Gebäudes nach Stückzahl (Stufe 1 ab dem ersten Kauf). */
export const BUILDING_STAGES = [1, 10, 25, 50, 100, 150];
export const BUILDING_UPGRADE_TIERS = [10, 25, 50, 100, 150];

export interface SpeciesDef {
  id: SpeciesId;
  threshold: number; // insgesamt verdiente SM in diesem Durchlauf
  temp: Temp;
  likes: Aroma[];
  dislikes: Aroma[];
  ingredients: IngredientId[];
  color: string;
  tint: string;
}

export const SPECIES: SpeciesDef[] = [
  { id: 'crew', threshold: 0, temp: 'hot', likes: ['sweet', 'floral'], dislikes: ['mineral'], ingredients: ['honey', 'lemon', 'mint'], color: '#5B7DB8', tint: '#F9E1DE' },
  { id: 'glorbs', threshold: 1_000, temp: 'iced', likes: ['sweet', 'cosmic'], dislikes: ['spicy'], ingredients: ['comet_ice', 'jelly_pearls', 'moon_sugar'], color: '#3E9C7E', tint: '#DDF3EC' },
  { id: 'vexari', threshold: 50_000, temp: 'boiling', likes: ['spicy', 'herb'], dislikes: ['floral'], ingredients: ['ember_pepper', 'amber_resin', 'roast_spores'], color: '#7E5BA6', tint: '#E8DFF3' },
  { id: 'lumids', threshold: 2_000_000, temp: 'hot', likes: ['floral', 'cosmic'], dislikes: ['herb'], ingredients: ['star_blossom', 'photon_nectar', 'aurora_dew'], color: '#B07A12', tint: '#FFF4CF' },
];

/** Ende des Prototyps: Die Krr'Tak sind unterwegs. */
export const PROTOTYPE_GOAL = 100_000_000;

export const INGREDIENTS: Record<IngredientId, { aromas: Aroma[] }> = {
  honey: { aromas: ['sweet'] },
  lemon: { aromas: ['floral'] },
  mint: { aromas: ['herb'] },
  comet_ice: { aromas: ['cosmic'] },
  jelly_pearls: { aromas: ['sweet'] },
  moon_sugar: { aromas: ['sweet', 'cosmic'] },
  ember_pepper: { aromas: ['spicy'] },
  amber_resin: { aromas: ['herb', 'spicy'] },
  roast_spores: { aromas: ['herb'] },
  star_blossom: { aromas: ['floral', 'cosmic'] },
  photon_nectar: { aromas: ['sweet'] },
  aurora_dew: { aromas: ['cosmic'] },
};

export const BASES: Record<BaseTea, { aroma: Aroma }> = {
  green: { aroma: 'herb' },
  black: { aroma: 'spicy' },
  white: { aroma: 'floral' },
};

export const BASE_IDS: BaseTea[] = ['green', 'black', 'white'];
export const TEMP_IDS: Temp[] = ['iced', 'warm', 'hot', 'boiling'];
export const AROMA_IDS: Aroma[] = ['sweet', 'herb', 'spicy', 'floral', 'mineral', 'cosmic'];

export interface Recipe {
  base: BaseTea;
  temp: Temp;
  ingredients: IngredientId[];
}

export interface SignatureDef extends Recipe {
  id: string;
  species: SpeciesId;
}

export const SIGNATURES: SignatureDef[] = [
  { id: 'honey_white', species: 'crew', base: 'white', temp: 'hot', ingredients: ['honey'] },
  { id: 'mint_morning', species: 'crew', base: 'green', temp: 'hot', ingredients: ['mint'] },
  { id: 'lemon_sun', species: 'crew', base: 'white', temp: 'warm', ingredients: ['lemon'] },
  { id: 'station_classic', species: 'crew', base: 'black', temp: 'hot', ingredients: ['honey', 'lemon'] },
  { id: 'glorb_jelly', species: 'glorbs', base: 'white', temp: 'iced', ingredients: ['jelly_pearls'] },
  { id: 'comet_clear', species: 'glorbs', base: 'green', temp: 'iced', ingredients: ['comet_ice'] },
  { id: 'moon_cloud', species: 'glorbs', base: 'white', temp: 'iced', ingredients: ['moon_sugar', 'comet_ice'] },
  { id: 'homesick', species: 'glorbs', base: 'white', temp: 'iced', ingredients: ['jelly_pearls', 'moon_sugar'] },
  { id: 'fire_kettle', species: 'vexari', base: 'black', temp: 'boiling', ingredients: ['ember_pepper'] },
  { id: 'amber_broth', species: 'vexari', base: 'green', temp: 'boiling', ingredients: ['amber_resin'] },
  { id: 'spore_roast', species: 'vexari', base: 'black', temp: 'boiling', ingredients: ['roast_spores'] },
  { id: 'merchant_luck', species: 'vexari', base: 'green', temp: 'boiling', ingredients: ['ember_pepper', 'roast_spores'] },
  { id: 'aurora_white', species: 'lumids', base: 'white', temp: 'hot', ingredients: ['star_blossom'] },
  { id: 'photon_glow', species: 'lumids', base: 'white', temp: 'hot', ingredients: ['photon_nectar', 'aurora_dew'] },
  { id: 'night_sky', species: 'lumids', base: 'black', temp: 'hot', ingredients: ['aurora_dew'] },
  { id: 'quiet_light', species: 'lumids', base: 'white', temp: 'warm', ingredients: ['star_blossom', 'photon_nectar'] },
];

/** Kapitel pro Stammgast im Prototyp. */
export const STORY_CHAPTERS = 2;

/** Gunst-Stufen: benötigte servierte Tassen für Stufe L (1-basiert). */
export function favorThreshold(level: number): number {
  return 30 * Math.pow(4, level - 1);
}

/** Ab dieser Gunst-Stufe erscheint der Stammgast; danach je Stufe ein Kapitel. */
export const REGULAR_FROM_LEVEL = 2;

export interface MiscUpgradeDef {
  id: string;
  cost: number;
  kind: 'click' | 'clickPct' | 'menuSlot' | 'menuStrength';
  value: number;
  /** `after`: dieses Upgrade muss vorher gekauft sein (z. B. zweite vor dritter Tafel). */
  req: { clicks?: number; totalEarned?: number; species?: SpeciesId; after?: string };
}

export const MISC_UPGRADES: MiscUpgradeDef[] = [
  { id: 'spoon1', cost: 100, kind: 'click', value: 2, req: { clicks: 15 } },
  { id: 'spoon2', cost: 2_000, kind: 'clickPct', value: 0.01, req: { clicks: 150, after: 'spoon1' } },
  { id: 'spoon3', cost: 50_000, kind: 'clickPct', value: 0.01, req: { clicks: 500, after: 'spoon2' } },
  { id: 'spoon4', cost: 500_000, kind: 'clickPct', value: 0.01, req: { clicks: 1_500, after: 'spoon3' } },
  { id: 'spoon5', cost: 10_000_000, kind: 'clickPct', value: 0.01, req: { clicks: 3_000, after: 'spoon4' } },
  { id: 'board2', cost: 8_000, kind: 'menuSlot', value: 1, req: { species: 'glorbs' } },
  { id: 'chalk', cost: 40_000, kind: 'menuStrength', value: 0.25, req: { species: 'glorbs', totalEarned: 20_000 } },
  { id: 'board3', cost: 250_000, kind: 'menuSlot', value: 1, req: { species: 'vexari', after: 'board2' } },
  { id: 'chalk2', cost: 900_000, kind: 'menuStrength', value: 0.25, req: { species: 'vexari', totalEarned: 400_000, after: 'chalk' } },
  { id: 'board4', cost: 12_000_000, kind: 'menuSlot', value: 1, req: { species: 'lumids', after: 'board3' } },
  { id: 'chalk3', cost: 40_000_000, kind: 'menuStrength', value: 0.25, req: { species: 'lumids', totalEarned: 15_000_000, after: 'chalk2' } },
];

export const MENU_BASE_STRENGTH = 0.5;
export const OFFLINE_EFFICIENCY = 0.5;
export const OFFLINE_CAP_HOURS = 8;
export const UNDO_SECONDS = 10;
export const ARRIVAL_RAMP_SECONDS = 600;
export const CRITIC_STARS_MAX = 30;
export const CRITIC_WINDOW_SECONDS = 600;
