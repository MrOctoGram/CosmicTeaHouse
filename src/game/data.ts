// Statische Spieldaten (nur Zahlen und IDs). Alle Texte stehen in src/i18n.
// Startwerte aus dem Game-Design-Dokument, per Simulation angepasst (npm run sim).

export type Aroma = 'sweet' | 'herb' | 'spicy' | 'floral' | 'mineral' | 'cosmic';
export type Temp = 'iced' | 'warm' | 'hot' | 'boiling';
export type BaseTea = 'green' | 'black' | 'white';
export type SpeciesId = 'crew' | 'glorbs' | 'vexari' | 'lumids' | 'pebbles' | 'squids' | FarSpeciesId;
/** v1.20 Ferne Gäste: je ein Gast pro Reiseziel. */
export type FarSpeciesId = 'moths' | 'tardis' | 'newts' | 'whales';
export type FarSector = 'nebula' | 'frost' | 'ember' | 'quiet';
export type IngredientId =
  | 'honey' | 'lemon' | 'mint'
  | 'comet_ice' | 'jelly_pearls' | 'moon_sugar'
  | 'ember_pepper' | 'amber_resin' | 'roast_spores'
  | 'star_blossom' | 'photon_nectar' | 'aurora_dew'
  | 'geode_salt' | 'moss_milk' | 'cave_honey'
  | 'ink_berry' | 'nebula_foam' | 'tide_pepper'
  | 'lantern_pollen' | 'glacier_mint' | 'smoke_vanilla' | 'hum_lavender'
  // v1.20 Festzutaten (nur während ihres Fests im Brühtisch)
  | 'kluntje' | 'tea_bud' | 'stardust' | 'osmanthus';
export type BuildingId = 'kettle' | 'drone' | 'garden' | 'lounge' | 'asteroid' | 'caravan' | 'icewell' | 'observatory' | 'portal';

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
  { id: 'observatory', baseCost: 330_000_000, baseProd: 44_000 },
  { id: 'portal', baseCost: 5_100_000_000, baseProd: 260_000 },
];

/** Preisanstieg pro gekauftem Gebäude (GDD: 1,15; per Simulation auf 1,17 angehoben). */
export const PRICE_GROWTH = 1.17;

/** Stückzahlen, bei denen ein Gebäude-Upgrade (Produktion ×2) erscheint. */
/** Sichtbare Ausbaustufen eines Gebäudes nach Stückzahl (Stufe 1 ab dem ersten Kauf). */
export const BUILDING_STAGES = [1, 10, 25, 50, 100, 150];
export const BUILDING_UPGRADE_TIERS = [10, 25, 50, 100, 150];
/** v1.5: zusätzliche Verbesserungen dazwischen, damit es öfter etwas zu kaufen gibt (eigene IDs, alte Spielstände bleiben gültig). */
export const BUILDING_EXTRA_TIERS = [5, 15, 35, 75];
/** Wirkung einer Zwischen-Verbesserung auf die Produktion des Gebäudes. */
export const BUILDING_EXTRA_MULT = 1.5;
/** Preis einer Zwischen-Verbesserung: so viele Gebäude-Preise zu dem Zeitpunkt, an dem sie erscheint. */
export const BUILDING_EXTRA_PRICE = 60;

/** v1.20: Ab so viel verdientem Geld im Durchlauf kommen Sektorgäste. */
export const FAR_THRESHOLD = 50_000_000;

export interface SpeciesDef {
  id: SpeciesId;
  threshold: number; // insgesamt verdiente SM in diesem Durchlauf
  temp: Temp;
  likes: Aroma[];
  dislikes: Aroma[];
  ingredients: IngredientId[];
  color: string;
  tint: string;
  /** v1.20: Sektorgast, der nur in diesem Reiseziel lebt (bis er befreundet ist). */
  sector?: FarSector;
  /** v1.20: so viele Reisemarken insgesamt, bevor sich der Laden bis zu ihm herumgesprochen hat. */
  marks?: number;
}

export const SPECIES: SpeciesDef[] = [
  { id: 'crew', threshold: 0, temp: 'hot', likes: ['sweet', 'floral'], dislikes: ['mineral'], ingredients: ['honey', 'lemon', 'mint'], color: '#5B7DB8', tint: '#F9E1DE' },
  { id: 'glorbs', threshold: 1_000, temp: 'iced', likes: ['sweet', 'cosmic'], dislikes: ['spicy'], ingredients: ['comet_ice', 'jelly_pearls', 'moon_sugar'], color: '#3E9C7E', tint: '#DDF3EC' },
  { id: 'vexari', threshold: 50_000, temp: 'boiling', likes: ['spicy', 'herb'], dislikes: ['floral'], ingredients: ['ember_pepper', 'amber_resin', 'roast_spores'], color: '#7E5BA6', tint: '#E8DFF3' },
  { id: 'lumids', threshold: 2_000_000, temp: 'hot', likes: ['floral', 'cosmic'], dislikes: ['herb'], ingredients: ['star_blossom', 'photon_nectar', 'aurora_dew'], color: '#B07A12', tint: '#FFF4CF' },
  { id: 'pebbles', threshold: 80_000_000, temp: 'warm', likes: ['mineral', 'herb'], dislikes: ['cosmic'], ingredients: ['geode_salt', 'moss_milk', 'cave_honey'], color: '#6B7F5A', tint: '#E7EEDC' },
  { id: 'squids', threshold: 1_500_000_000, temp: 'iced', likes: ['cosmic', 'spicy'], dislikes: ['herb'], ingredients: ['ink_berry', 'nebula_foam', 'tide_pepper'], color: '#3D5A9E', tint: '#DFE6F7' },
  // v1.20 Ferne Gäste: kommen nur in ihrem Sektor, ab einer Zahl Reisemarken und 50 Mio. im Durchlauf.
  { id: 'moths', threshold: FAR_THRESHOLD, sector: 'nebula', marks: 5, temp: 'warm', likes: ['floral', 'sweet'], dislikes: ['spicy'], ingredients: ['lantern_pollen'], color: '#9A4F7E', tint: '#F7E3EE' },
  { id: 'tardis', threshold: FAR_THRESHOLD, sector: 'frost', marks: 20, temp: 'boiling', likes: ['herb', 'cosmic'], dislikes: ['floral'], ingredients: ['glacier_mint'], color: '#3E7598', tint: '#DFEDF5' },
  { id: 'newts', threshold: FAR_THRESHOLD, sector: 'ember', marks: 50, temp: 'iced', likes: ['spicy', 'sweet'], dislikes: ['mineral'], ingredients: ['smoke_vanilla'], color: '#B04A22', tint: '#FBE3D6' },
  { id: 'whales', threshold: FAR_THRESHOLD, sector: 'quiet', marks: 120, temp: 'warm', likes: ['floral', 'mineral'], dislikes: ['spicy'], ingredients: ['hum_lavender'], color: '#2F7A74', tint: '#DDF0EE' },
];

/** Die sechs Gästearten der Station (ohne Sektorgäste). */
export const CORE_SPECIES = SPECIES.filter((sp) => !sp.sector);
/** v1.20: die vier Sektorgäste. */
export const FAR_SPECIES = SPECIES.filter((sp) => !!sp.sector);
export const isFarSpecies = (id: SpeciesId) => !!SPECIES.find((sp) => sp.id === id)?.sector;

/** Ende des Prototyps: das Sternenfest. */
export const PROTOTYPE_GOAL = 10_000_000_000;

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
  geode_salt: { aromas: ['mineral'] },
  moss_milk: { aromas: ['herb', 'sweet'] },
  cave_honey: { aromas: ['mineral', 'sweet'] },
  ink_berry: { aromas: ['sweet', 'cosmic'] },
  nebula_foam: { aromas: ['floral', 'cosmic'] },
  tide_pepper: { aromas: ['spicy', 'mineral'] },
  lantern_pollen: { aromas: ['floral', 'sweet'] },
  glacier_mint: { aromas: ['herb', 'cosmic'] },
  smoke_vanilla: { aromas: ['sweet', 'spicy'] },
  hum_lavender: { aromas: ['floral', 'herb'] },
  kluntje: { aromas: ['sweet', 'mineral'] },
  tea_bud: { aromas: ['floral', 'herb'] },
  stardust: { aromas: ['cosmic', 'sweet'] },
  osmanthus: { aromas: ['floral', 'sweet'] },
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
  { id: 'geode_green', species: 'pebbles', base: 'green', temp: 'warm', ingredients: ['geode_salt'] },
  { id: 'moss_latte', species: 'pebbles', base: 'black', temp: 'warm', ingredients: ['moss_milk'] },
  { id: 'cave_dawn', species: 'pebbles', base: 'white', temp: 'warm', ingredients: ['cave_honey', 'geode_salt'] },
  { id: 'slow_hills', species: 'pebbles', base: 'green', temp: 'warm', ingredients: ['moss_milk', 'cave_honey'] },
  { id: 'ink_cooler', species: 'squids', base: 'black', temp: 'iced', ingredients: ['ink_berry'] },
  { id: 'nebula_float', species: 'squids', base: 'white', temp: 'iced', ingredients: ['nebula_foam'] },
  { id: 'deep_current', species: 'squids', base: 'black', temp: 'iced', ingredients: ['tide_pepper', 'ink_berry'] },
  { id: 'eight_arms', species: 'squids', base: 'green', temp: 'iced', ingredients: ['nebula_foam', 'tide_pepper'] },
  // v1.20 Ferne Gäste
  { id: 'lantern_glow', species: 'moths', base: 'white', temp: 'warm', ingredients: ['lantern_pollen'] },
  { id: 'moth_milk', species: 'moths', base: 'green', temp: 'warm', ingredients: ['honey', 'lantern_pollen'] },
  { id: 'fog_lullaby', species: 'moths', base: 'white', temp: 'warm', ingredients: ['lantern_pollen', 'star_blossom'] },
  { id: 'thaw_brew', species: 'tardis', base: 'green', temp: 'boiling', ingredients: ['glacier_mint'] },
  { id: 'deep_freeze', species: 'tardis', base: 'black', temp: 'boiling', ingredients: ['comet_ice', 'glacier_mint'] },
  { id: 'water_bear', species: 'tardis', base: 'green', temp: 'boiling', ingredients: ['glacier_mint', 'moss_milk'] },
  { id: 'cool_ember', species: 'newts', base: 'black', temp: 'iced', ingredients: ['smoke_vanilla'] },
  { id: 'spark_float', species: 'newts', base: 'white', temp: 'iced', ingredients: ['jelly_pearls', 'smoke_vanilla'] },
  { id: 'salamander_sip', species: 'newts', base: 'green', temp: 'iced', ingredients: ['ember_pepper', 'smoke_vanilla'] },
  { id: 'hum_tea', species: 'whales', base: 'white', temp: 'warm', ingredients: ['hum_lavender'] },
  { id: 'whale_song', species: 'whales', base: 'green', temp: 'warm', ingredients: ['geode_salt', 'hum_lavender'] },
  { id: 'slow_tide', species: 'whales', base: 'white', temp: 'warm', ingredients: ['hum_lavender', 'nebula_foam'] },
];

/** Kapitel pro Stammgast; jedes endet mit einer Antwortwahl. */
export const STORY_CHAPTERS = 3;

/** Gunst-Stufen: benötigte servierte Tassen für Stufe L (1-basiert). */
export function favorThreshold(level: number): number {
  return 30 * Math.pow(4, level - 1);
}

/** Ab dieser Gunst-Stufe erscheint der Stammgast; danach je Stufe ein Kapitel. */
export const REGULAR_FROM_LEVEL = 2;

export interface MiscUpgradeDef {
  id: string;
  cost: number;
  kind: 'click' | 'clickPct' | 'menuSlot' | 'menuStrength' | 'prodPct' | 'cupsPct' | 'starPct' | 'offlineHours' | 'offlinePct' | 'synergy' | 'buffTime' | 'starLuck' | 'scent';
  value: number;
  /** Synergie: Gebäude a bekommt +pa je Gebäude b, Gebäude b +pb je Gebäude a. */
  syn?: { a: BuildingId; b: BuildingId; pa: number; pb: number };
  /** Sichtbare Einrichtung im Laden, die dieses Upgrade mitbringt. */
  decor?: DecorId;
  /** `after`: dieses Upgrade muss vorher gekauft sein (z. B. zweite vor dritter Tafel). */
  req: { clicks?: number; totalEarned?: number; species?: SpeciesId; after?: string; buildings?: Partial<Record<BuildingId, number>>; stars?: number };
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
  { id: 'board5', cost: 900_000_000, kind: 'menuSlot', value: 1, req: { species: 'pebbles', after: 'board4' } },
  { id: 'chalk4', cost: 2_500_000_000, kind: 'menuStrength', value: 0.25, req: { species: 'pebbles', totalEarned: 1_500_000_000, after: 'chalk3' } },
  { id: 'board6', cost: 12_000_000_000, kind: 'menuSlot', value: 1, req: { species: 'squids', after: 'board5' } },
  { id: 'spoon6', cost: 400_000_000, kind: 'clickPct', value: 0.01, req: { clicks: 5_000, after: 'spoon5' } },
  // Einrichtung: kleine Boni, die man im Laden sieht.
  { id: 'night1', cost: 2_500, kind: 'offlineHours', value: 2, req: { totalEarned: 1_000 } },
  { id: 'night2', cost: 150_000, kind: 'offlineHours', value: 3, req: { after: 'night1', totalEarned: 60_000 } },
  { id: 'night3', cost: 12_000_000, kind: 'offlineHours', value: 4, req: { after: 'night2', totalEarned: 5_000_000 } },
  { id: 'night4', cost: 800_000_000, kind: 'offlineHours', value: 6, req: { after: 'night3', totalEarned: 300_000_000 } },
  { id: 'night5', cost: 9_000_000_000, kind: 'offlineHours', value: 6, req: { after: 'night4', totalEarned: 5_000_000_000 } },
  { id: 'dream1', cost: 400_000, kind: 'offlinePct', value: 0.25, req: { after: 'night1', totalEarned: 200_000 } },
  { id: 'dream2', cost: 2_000_000_000, kind: 'offlinePct', value: 0.25, req: { after: 'dream1', totalEarned: 1_000_000_000 } },
  { id: 'bunting', cost: 600, kind: 'prodPct', value: 0.05, decor: 'bunting', req: { totalEarned: 300 } },
  { id: 'tipjar', cost: 4_000, kind: 'clickPct', value: 0.005, decor: 'tipjar', req: { clicks: 60 } },
  { id: 'plants', cost: 18_000, kind: 'prodPct', value: 0.06, decor: 'plants', req: { totalEarned: 10_000 } },
  { id: 'fairy', cost: 75_000, kind: 'prodPct', value: 0.08, decor: 'fairy', req: { totalEarned: 40_000 } },
  { id: 'clock', cost: 300_000, kind: 'cupsPct', value: 0.1, decor: 'clock', req: { species: 'vexari' } },
  { id: 'neon', cost: 1_200_000, kind: 'prodPct', value: 0.08, decor: 'neon', req: { totalEarned: 700_000 } },
  { id: 'cakestand', cost: 5_000_000, kind: 'cupsPct', value: 0.1, decor: 'cakestand', req: { totalEarned: 3_000_000 } },
  { id: 'starmap', cost: 20_000_000, kind: 'starPct', value: 0.1, decor: 'starmap', req: { species: 'lumids' } },
  { id: 'jukebox', cost: 60_000_000, kind: 'prodPct', value: 0.1, decor: 'jukebox', req: { totalEarned: 40_000_000 } },
  { id: 'aquarium', cost: 250_000_000, kind: 'prodPct', value: 0.1, decor: 'aquarium', req: { totalEarned: 150_000_000 } },
  { id: 'robocat', cost: 1_000_000_000, kind: 'clickPct', value: 0.01, decor: 'robocat', req: { species: 'pebbles' } },
  { id: 'mosaic', cost: 4_000_000_000, kind: 'prodPct', value: 0.12, decor: 'mosaic', req: { totalEarned: 2_500_000_000 } },
  // v1.5: Synergien zwischen benachbarten Gebäuden. Das kleinere profitiert stark vom größeren, das größere ein wenig vom kleineren.
  { id: 'syn_kettle_drone', cost: 6_000, kind: 'synergy', value: 0, syn: { a: 'kettle', b: 'drone', pa: 0.01, pb: 0.002 }, req: { buildings: { kettle: 15, drone: 10 } } },
  { id: 'syn_drone_garden', cost: 60_000, kind: 'synergy', value: 0, syn: { a: 'drone', b: 'garden', pa: 0.01, pb: 0.002 }, req: { buildings: { drone: 15, garden: 10 } } },
  { id: 'syn_garden_lounge', cost: 650_000, kind: 'synergy', value: 0, syn: { a: 'garden', b: 'lounge', pa: 0.01, pb: 0.002 }, req: { buildings: { garden: 15, lounge: 10 } } },
  { id: 'syn_lounge_asteroid', cost: 7_000_000, kind: 'synergy', value: 0, syn: { a: 'lounge', b: 'asteroid', pa: 0.01, pb: 0.002 }, req: { buildings: { lounge: 15, asteroid: 10 } } },
  { id: 'syn_asteroid_caravan', cost: 80_000_000, kind: 'synergy', value: 0, syn: { a: 'asteroid', b: 'caravan', pa: 0.01, pb: 0.002 }, req: { buildings: { asteroid: 15, caravan: 10 } } },
  { id: 'syn_caravan_icewell', cost: 900_000_000, kind: 'synergy', value: 0, syn: { a: 'caravan', b: 'icewell', pa: 0.01, pb: 0.002 }, req: { buildings: { caravan: 15, icewell: 10 } } },
  { id: 'syn_icewell_observatory', cost: 15_000_000_000, kind: 'synergy', value: 0, syn: { a: 'icewell', b: 'observatory', pa: 0.01, pb: 0.002 }, req: { buildings: { icewell: 15, observatory: 10 } } },
  { id: 'syn_observatory_portal', cost: 250_000_000_000, kind: 'synergy', value: 0, syn: { a: 'observatory', b: 'portal', pa: 0.01, pb: 0.002 }, req: { buildings: { observatory: 15, portal: 10 } } },
  // v1.5: Sternschnuppen-Glück.
  { id: 'stardust1', cost: 50_000, kind: 'buffTime', value: 0.2, req: { stars: 5 } },
  { id: 'wishbone', cost: 3_000_000, kind: 'starLuck', value: 0.5, req: { stars: 12 } },
  { id: 'stardust2', cost: 400_000_000, kind: 'buffTime', value: 0.2, req: { stars: 25, after: 'stardust1' } },
  { id: 'wishbone2', cost: 20_000_000_000, kind: 'starLuck', value: 0.5, req: { stars: 40, after: 'wishbone' } },
  // v1.6: Duftkerzen machen aus Teeduft (Erfolge, Sammlungen, Geschichten) Produktion. Jede Kerze multipliziert.
  { id: 'candle1', cost: 300_000_000, kind: 'scent', value: 0.01, req: { totalEarned: 100_000_000 } },
  { id: 'candle2', cost: 30_000_000_000, kind: 'scent', value: 0.01, req: { totalEarned: 10_000_000_000, after: 'candle1' } },
  { id: 'candle3', cost: 3_000_000_000_000, kind: 'scent', value: 0.01, req: { totalEarned: 1_000_000_000_000, after: 'candle2' } },
  { id: 'candle4', cost: 300_000_000_000_000, kind: 'scent', value: 0.01, req: { totalEarned: 100_000_000_000_000, after: 'candle3' } },
  { id: 'candle5', cost: 3e16, kind: 'scent', value: 0.01, req: { totalEarned: 1e16, after: 'candle4' } },
  { id: 'chandelier', cost: 15_000_000_000, kind: 'prodPct', value: 0.15, decor: 'chandelier', req: { species: 'squids' } },
];

export type DecorId = 'bunting' | 'tipjar' | 'plants' | 'fairy' | 'clock' | 'neon' | 'cakestand' | 'starmap' | 'jukebox' | 'aquarium' | 'robocat' | 'mosaic' | 'chandelier';

export const MENU_BASE_STRENGTH = 0.5;
export const OFFLINE_EFFICIENCY = 0.5;
/** Grundzeit, die der Laden ohne dich weiterläuft; Upgrades verlängern sie bis auf 24 Stunden. */
export const OFFLINE_CAP_HOURS = 3;
export const UNDO_SECONDS = 10;
export const ARRIVAL_RAMP_SECONDS = 600;
export const CRITIC_STARS_MAX = 30;
export const CRITIC_WINDOW_SECONDS = 600;
