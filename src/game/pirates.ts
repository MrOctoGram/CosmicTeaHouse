// Piratenabwehr: Daten und Simulation (rein, ohne UI), damit Balancing testbar ist.
// v1.14: sechs Anlagen, zehn Schiffstypen, vier Karten, Panzerung und Bremsresistenz.

export type Pt = [number, number];
export const LW = 600, LH = 360;
export const SHIELDS = 10;
export const COZY_SHIELDS = 15;
export const START_LEAVES = 120;
export const BREAK = 8;
/** Patrouille und Endlos: mehr Startblätter, die Wellen sind gemischter als früher. */
export const RAID_LEAVES = 200;
/** Reichweite im Nebel. */
export const FOG_RANGE = 0.9;
/** Kettenblitz: Sprungweite und Schaden je Sprung. */
export const CHAIN_JUMP = 70;
export const CHAIN_FALLOFF = 0.8;
/** Panzerung zieht pro Treffer ab, aber jeder Treffer macht mindestens diesen Anteil. */
export const ARMOR_FLOOR = 0.25;

export type TowerKind = 'cannon' | 'steam' | 'mortar' | 'spark' | 'harpoon' | 'samovar';
export const TOWER_KINDS: TowerKind[] = ['cannon', 'steam', 'mortar', 'spark', 'harpoon', 'samovar'];
export type EnemyKind = 'pod' | 'swarm' | 'sloop' | 'ghost' | 'hook' | 'blazer' | 'medic' | 'frigate' | 'armor' | 'boss';
export const ENEMY_KINDS: EnemyKind[] = ['pod', 'swarm', 'sloop', 'ghost', 'hook', 'blazer', 'medic', 'frigate', 'armor', 'boss'];
export type MapId = 'harbor' | 'belt' | 'ring' | 'twin';
export const MAP_IDS: MapId[] = ['harbor', 'belt', 'ring', 'twin'];
export type MissionId = 'alarm' | 'fog' | 'hooks' | 'ghost' | 'flagship';
export type Mod = 'fog' | 'hooks' | 'ghost' | null;

export interface Stats {
  range: number;
  /** Sekunden zwischen zwei Schüssen (Dampf: zwischen zwei Dampfstößen). */
  rate: number;
  /** Schaden je Treffer. */
  dmg: number;
  slow?: number;
  splash?: number;
  /** Kettenblitz: so viele weitere Schiffe. */
  chain?: number;
  /** Lähmt getroffene Schiffe so viele Sekunden. */
  stun?: number;
  /** Ignoriert Panzerung. */
  pierce?: boolean;
  /** Schadensfaktor gegen große Schiffe. */
  big?: number;
  /** Samowar: mehr Schaden für Anlagen in Reichweite. */
  buff?: number;
  /** Samowar: schnelleres Feuern. */
  haste?: number;
  /** Samowar: Teeblätter je geschaffter Welle. */
  bounty?: number;
}

export interface TowerDef {
  cost: number;
  up: [number, number];
  lv: [Stats, Stats];
  /** Stufe 3: zwei Ausbaupfade. */
  branch: [Stats, Stats];
  /** Wirkt auf alle Schiffe in Reichweite. */
  aura?: boolean;
  /** Greift nicht an, verstärkt andere Anlagen. */
  support?: boolean;
  /** Macht Tarnkapseln sichtbar. */
  reveal?: boolean;
  /** Zielt auf das stärkste statt auf das vorderste Schiff. */
  strongest?: boolean;
}

export const TOWERS: Record<TowerKind, TowerDef> = {
  cannon: {
    cost: 50, up: [60, 110],
    lv: [{ range: 95, rate: 0.6, dmg: 10 }, { range: 105, rate: 0.5, dmg: 18 }],
    branch: [{ range: 110, rate: 0.5, dmg: 24, splash: 32 }, { range: 150, rate: 0.6, dmg: 44, pierce: true }],
  },
  // v1.14: größere Wolke (erreicht die Bahn von jedem Bauplatz), Dampfstöße statt Dauerbrause, Frostdampf bremst nur noch (fast) ohne Schaden.
  steam: {
    cost: 60, up: [70, 120], aura: true, reveal: true,
    lv: [{ range: 80, rate: 0.5, dmg: 4, slow: 0.35 }, { range: 84, rate: 0.5, dmg: 6, slow: 0.45 }],
    branch: [{ range: 88, rate: 0.5, dmg: 2, slow: 0.6 }, { range: 84, rate: 0.5, dmg: 10, slow: 0.3 }],
  },
  mortar: {
    cost: 80, up: [90, 150],
    lv: [{ range: 140, rate: 2, dmg: 22, splash: 45 }, { range: 150, rate: 1.8, dmg: 36, splash: 45 }],
    branch: [{ range: 160, rate: 1.7, dmg: 52, splash: 72 }, { range: 155, rate: 0.95, dmg: 40, splash: 45 }],
  },
  spark: {
    cost: 90, up: [90, 140],
    lv: [{ range: 90, rate: 1.1, dmg: 14, chain: 2 }, { range: 95, rate: 1, dmg: 22, chain: 3 }],
    branch: [{ range: 100, rate: 0.95, dmg: 22, chain: 6 }, { range: 95, rate: 1, dmg: 46, chain: 2, stun: 0.6 }],
  },
  harpoon: {
    cost: 100, up: [100, 160], strongest: true,
    lv: [{ range: 170, rate: 2.2, dmg: 60, pierce: true }, { range: 185, rate: 2, dmg: 100, pierce: true }],
    branch: [{ range: 200, rate: 2.4, dmg: 170, pierce: true, big: 2 }, { range: 185, rate: 0.9, dmg: 75, pierce: true }],
  },
  samovar: {
    cost: 70, up: [80, 130], support: true,
    lv: [{ range: 120, rate: 0, dmg: 0, buff: 0.15 }, { range: 130, rate: 0, dmg: 0, buff: 0.25 }],
    branch: [{ range: 145, rate: 0, dmg: 0, buff: 0.3, haste: 0.2 }, { range: 130, rate: 0, dmg: 0, buff: 0.25, bounty: 25 }],
  },
};

export interface EnemyDef {
  speed: number; hp: number; reward: number; dmg: number; size: number;
  /** Zieht von jedem Treffer ab (außer bei durchschlagenden Anlagen). */
  armor?: number;
  /** 0 = voll bremsbar, 1 = immun gegen Bremsen und Lähmen. */
  slowRes?: number;
  /** Großes Schiff (Walfänger-Harpune macht mehr Schaden). */
  big?: boolean;
  /** Flickt Schiffe in der Nähe. */
  heal?: boolean;
}
export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  pod: { speed: 75, hp: 22, reward: 6, dmg: 1, size: 0.9 },
  swarm: { speed: 92, hp: 10, reward: 2, dmg: 1, size: 0.62 },
  sloop: { speed: 48, hp: 60, reward: 10, dmg: 1, size: 0.95 },
  ghost: { speed: 58, hp: 34, reward: 10, dmg: 1, size: 0.9 },
  hook: { speed: 52, hp: 75, reward: 12, dmg: 1, size: 1 },
  blazer: { speed: 62, hp: 80, reward: 12, dmg: 1, size: 1, slowRes: 1 },
  medic: { speed: 44, hp: 95, reward: 16, dmg: 1, size: 1.05 },
  frigate: { speed: 30, hp: 200, reward: 22, dmg: 2, size: 1.2, armor: 2, slowRes: 0.3, big: true },
  armor: { speed: 34, hp: 150, reward: 20, dmg: 2, size: 1.15, armor: 6, slowRes: 0.4, big: true },
  boss: { speed: 22, hp: 1000, reward: 100, dmg: 5, size: 1.7, armor: 4, slowRes: 0.5, big: true },
};
ENEMIES.medic.heal = true;
export const HEAL_RANGE = 75;
export const HEAL_EVERY = 1.5;
export const HEAL_PART = 0.08;

// ---------- Karten ----------

export interface MapDef {
  id: MapId;
  /** Flugbahnen, jede endet am Teehaus. Mehrere Bahnen werden abwechselnd beflogen. */
  paths: Pt[][];
  pads: Pt[];
  house: Pt;
  portals: Pt[];
  planet: [number, number, number] | null;
  moon: Pt | null;
  rocks: [number, number, number][];
}

export const MAPS: Record<MapId, MapDef> = {
  harbor: {
    id: 'harbor',
    paths: [[[640, 60], [470, 60], [470, 200], [300, 200], [300, 80], [150, 80], [150, 290], [52, 290]]],
    pads: [[525, 115], [410, 140], [385, 265], [225, 140], [205, 240], [95, 200], [225, 28], [515, 235]],
    house: [44, 290], portals: [[600, 60]],
    planet: [560, 345, 1], moon: [40, 34], rocks: [[355, 330, 1], [110, 340, 0.8], [600, 175, 0.7], [365, 20, 0.6]],
  },
  belt: {
    id: 'belt',
    paths: [[[640, 300], [510, 300], [510, 70], [360, 70], [360, 290], [210, 290], [210, 70], [96, 70], [96, 290], [58, 290]]],
    pads: [[435, 128], [455, 245], [285, 232], [305, 110], [153, 128], [568, 190], [153, 300], [568, 100]],
    house: [48, 290], portals: [[600, 300]],
    planet: [590, 0, 0.7], moon: [30, 30], rocks: [[440, 30, 0.9], [300, 330, 0.8], [150, 20, 0.7], [470, 335, 0.6], [30, 160, 0.6]],
  },
  ring: {
    id: 'ring',
    paths: [[[640, 40], [40, 40], [40, 320], [560, 320], [560, 165], [158, 165]]],
    pads: [[280, 102], [420, 102], [540, 102], [260, 222], [380, 262], [500, 222], [100, 250], [100, 102]],
    house: [150, 165], portals: [[600, 40]],
    planet: null, moon: [590, 345], rocks: [[590, 230, 0.8], [330, 350, 0.6], [12, 350, 0.7]],
  },
  twin: {
    id: 'twin',
    paths: [
      [[640, 60], [440, 60], [440, 180], [280, 180], [280, 80], [140, 80], [140, 280], [52, 280]],
      [[640, 300], [440, 300], [440, 180], [280, 180], [280, 80], [140, 80], [140, 280], [52, 280]],
    ],
    pads: [[500, 118], [500, 242], [340, 125], [360, 238], [210, 140], [200, 225], [75, 170], [395, 28]],
    house: [44, 280], portals: [[600, 60], [600, 300]],
    planet: [330, 360, 0.8], moon: [40, 30], rocks: [[600, 180, 0.8], [215, 330, 0.7], [380, 22, 0.6]],
  },
};

interface Seg { a: Pt; b: Pt; len: number }
interface Track { segs: Seg[]; len: number }
const trackCache = new Map<MapDef, Track[]>();
function tracks(m: MapDef): Track[] {
  let t = trackCache.get(m);
  if (!t) {
    t = m.paths.map((p) => {
      const segs = p.slice(1).map((b, i) => ({ a: p[i], b, len: Math.hypot(b[0] - p[i][0], b[1] - p[i][1]) }));
      return { segs, len: segs.reduce((s, x) => s + x.len, 0) };
    });
    trackCache.set(m, t);
  }
  return t;
}
export function pathLen(m: MapDef, path = 0): number { return tracks(m)[path].len; }
export function posAt(m: MapDef, path: number, d: number): Pt {
  const tr = tracks(m)[path];
  let rest = d;
  for (const s of tr.segs) {
    if (rest <= s.len) { const t = rest / s.len; return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]; }
    rest -= s.len;
  }
  const p = m.paths[path];
  return p[p.length - 1];
}
/** Abstand eines Punkts zur nächsten Flugbahn (für Tests und Bauplatz-Prüfung). */
export function distToPath(m: MapDef, p: Pt): number {
  let best = Infinity;
  for (const tr of tracks(m)) for (const s of tr.segs) {
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - s.a[0]) * dx + (p[1] - s.a[1]) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(s.a[0] + dx * t - p[0], s.a[1] + dy * t - p[1]));
  }
  return best;
}
/** Wie viel Flugbahn (in px) eine Anlage auf diesem Bauplatz mit dieser Reichweite abdeckt. */
export function coverage(m: MapDef, pad: Pt, range: number): number {
  let n = 0;
  m.paths.forEach((_, i) => { const L = pathLen(m, i); for (let d = 0; d < L; d += 5) { const [x, y] = posAt(m, i, d); if (Math.hypot(x - pad[0], y - pad[1]) <= range) n += 5; } });
  return n / m.paths.length;
}

// ---------- Wellen und Einsätze ----------

export type Wave = [EnemyKind, number, number][];
/** Wellen: [Art, Anzahl, Abstand in Sekunden]. */
export const RAID: Wave[] = [
  [['pod', 8, 1.0]],
  [['sloop', 6, 1.4], ['pod', 6, 0.8]],
  [['pod', 8, 0.6], ['sloop', 10, 1.1]],
  [['frigate', 3, 3], ['pod', 10, 0.6], ['sloop', 6, 1]],
  [['sloop', 12, 0.9], ['frigate', 6, 2.2]],
  [['pod', 12, 0.5], ['frigate', 4, 2.5], ['boss', 1, 1]],
];

export interface MissionDef { id: MissionId; map: MapId; mod: Mod; leaves: number; waves: Wave[]; fresh: EnemyKind[] }
export const MISSIONS: MissionDef[] = [
  { id: 'alarm', map: 'harbor', mod: null, leaves: START_LEAVES, fresh: ['pod', 'sloop', 'frigate'], waves: RAID.slice(0, 4) },
  {
    id: 'fog', map: 'belt', mod: 'fog', leaves: 150, fresh: ['swarm'], waves: [
      [['pod', 8, 0.9]],
      [['sloop', 6, 1.3], ['swarm', 10, 0.3]],
      [['frigate', 2, 3.2], ['sloop', 5, 1.2]],
      [['pod', 10, 0.55], ['swarm', 14, 0.28], ['sloop', 6, 1]],
      [['frigate', 4, 2.2], ['swarm', 18, 0.25], ['sloop', 6, 0.9]],
    ],
  },
  {
    id: 'hooks', map: 'ring', mod: 'hooks', leaves: 160, fresh: ['hook', 'armor'], waves: [
      [['pod', 10, 0.8], ['hook', 2, 2.5]],
      [['sloop', 8, 1.1], ['hook', 3, 2]],
      [['hook', 5, 1.4], ['armor', 2, 3], ['pod', 10, 0.5]],
      [['frigate', 3, 2.4], ['hook', 5, 1.3], ['armor', 3, 2.6]],
      [['sloop', 12, 0.8], ['hook', 6, 1.1], ['armor', 5, 2.2]],
    ],
  },
  {
    id: 'ghost', map: 'harbor', mod: 'ghost', leaves: 180, fresh: ['ghost', 'medic'], waves: [
      [['pod', 8, 0.9], ['ghost', 2, 2]],
      [['sloop', 6, 1.2], ['ghost', 4, 1.4]],
      [['ghost', 7, 1], ['medic', 1, 1], ['pod', 8, 0.7]],
      [['frigate', 3, 2.6], ['medic', 2, 2.5], ['ghost', 6, 1]],
      [['sloop', 10, 0.9], ['ghost', 8, 0.8], ['medic', 2, 2]],
      [['frigate', 5, 2.2], ['medic', 2, 2.5], ['ghost', 9, 0.7], ['hook', 3, 1.8]],
    ],
  },
  {
    id: 'flagship', map: 'twin', mod: null, leaves: 220, fresh: ['blazer', 'boss'], waves: [
      [['pod', 12, 0.6], ['hook', 2, 2]],
      [['sloop', 8, 1.1], ['blazer', 4, 1.4], ['ghost', 4, 1.2]],
      [['frigate', 3, 2.4], ['swarm', 16, 0.25], ['hook', 4, 1.4]],
      [['ghost', 7, 0.9], ['blazer', 6, 1.1], ['medic', 2, 2]],
      [['armor', 4, 2.2], ['frigate', 3, 2.4], ['blazer', 6, 1], ['swarm', 16, 0.25]],
      [['pod', 12, 0.5], ['blazer', 6, 1], ['frigate', 3, 2.5], ['medic', 2, 2], ['boss', 1, 1]],
    ],
  },
];

/** Patrouille: die alten Wellen, aber mit Zusatzgefahr und je Welle einem der neuen Schiffstypen. */
export function raidWaves(mod: Mod): Wave[] {
  const extra: EnemyKind[] = ['swarm', 'blazer', 'medic', 'armor', 'swarm', 'swarm'];
  return RAID.map((w, i) => {
    const out: Wave = [...w];
    if (mod === 'hooks') out.push(['hook', 2 + w.length, 1.4]);
    if (mod === 'ghost') out.push(['ghost', 2 + w.length * 2, 0.9]);
    const k = extra[i];
    if (i > 0) out.push([k, k === 'swarm' ? 8 + i : 1 + Math.floor(i / 2), k === 'swarm' ? 0.28 : 2]);
    return out;
  });
}

/** Endlosmodus: jede Welle größer und zäher, neue Schiffstypen kommen früh dazu, alle zehn Wellen das Flaggschiff.
 *  v1.37: deutlich schwerer, weil gute Abwehren die Piraten sonst über viele Wellen schon in den ersten Kurven versenkten. */
export function endlessWave(n: number): Wave {
  const w: Wave = [['pod', 6 + 2 * n, Math.max(0.3, 0.8 - n * 0.02)], ['sloop', n, 1]];
  if (n >= 2) w.push(['swarm', 4 + n * 2, 0.25]);
  if (n >= 2) w.push(['frigate', Math.ceil(n / 3), 2.2]);
  if (n >= 3) w.push(['hook', Math.ceil(n / 2), 1.2]);
  if (n >= 4) w.push(['blazer', Math.ceil(n / 2), 1.1]);
  if (n >= 5) w.push(['ghost', Math.ceil(n / 2), 0.9]);
  if (n >= 6) w.push(['medic', Math.ceil(n / 4), 2]);
  if (n >= 6) w.push(['armor', Math.ceil(n / 4), 2.2]);
  if (n % 10 === 0) w.push(['boss', Math.max(1, Math.floor(n / 10)), 3]);
  return w;
}

/** Lebenspunkte je Welle: Einsätze wachsen linear, der Endlosmodus zusätzlich quadratisch. */
export function waveHpMult(wave: number, endless: boolean): number {
  const w = Math.max(0, wave - 1);
  return endless ? 1 + ENDLESS_HP_LIN * w + ENDLESS_HP_SQ * w * w : 1 + 0.18 * w;
}
export const ENDLESS_HP_LIN = 0.22;
export const ENDLESS_HP_SQ = 0.01;

// ---------- Simulation ----------

export interface Tower { pad: number; kind: TowerKind; lvl: number; branch: 0 | 1 | -1; cd: number; aim: number; stun: number; fired: number; buff: number; haste: number }
export interface Enemy { id: number; kind: EnemyKind; path: number; hp: number; max: number; d: number; slow: number; hit: number; reveal: number; hooked: boolean; split: boolean; stun: number; healCd: number; healed: number }
export interface Shot { id: number; x: number; y: number; tx: number; ty: number; t: number; dur: number; kind: 'cannon' | 'mortar' | 'harpoon'; target?: number; dmg: number; splash: number; pierce: boolean; big: number }
export interface Boom { id: number; x: number; y: number; t: number; r: number; big: boolean }
export interface Float { id: number; x: number; y: number; t: number; text: string; tone?: 'heal' | 'gold' }
export interface Chain { id: number; x: number; y: number; tx: number; ty: number; t: number }
export interface Bolt { id: number; pts: Pt[]; t: number }

export type SimEvent = 'wave' | 'alarm' | 'boss' | 'snap' | 'hit' | 'cannon' | 'boom' | 'zap' | 'harpoon' | 'won' | 'lost';

/** v1.15: Talente aus dem Talentbaum. */
export interface SimBonus { leaves: number; shields: number; discount: number; dmg: number }
export const NO_BONUS: SimBonus = { leaves: 0, shields: 0, discount: 0, dmg: 0 };
export interface SimOpts { map: MapId; mod: Mod; waves: Wave[] | null; cozy: boolean; leaves?: number; bonus?: SimBonus }
export function newSim(o: SimOpts) {
  const bonus = o.bonus ?? NO_BONUS;
  const max = (o.cozy ? COZY_SHIELDS : SHIELDS) + bonus.shields;
  return {
    bonus,
    map: MAPS[o.map], mod: o.mod, waves: o.waves, total: o.waves ? o.waves.length : Infinity, cozy: o.cozy,
    rangeMult: o.mod === 'fog' ? FOG_RANGE : 1,
    towers: [] as Tower[], enemies: [] as Enemy[], shots: [] as Shot[], booms: [] as Boom[], floats: [] as Float[], chains: [] as Chain[], bolts: [] as Bolt[],
    leaves: (o.leaves ?? START_LEAVES) + bonus.leaves, shields: max, max,
    wave: 0, cleared: 0, queue: [] as { kind: EnemyKind; at: number }[], waveT: 0, spawned: 0,
    breakT: 6, id: 1, speed: 1, over: false, won: false, shake: 0, boss: false, bubble: 0, bubbleLine: 0, sunk: 0, leaked: 0,
  };
}
export type Sim = ReturnType<typeof newSim>;
type Emit = (e: SimEvent) => void;

export function baseStats(t: Pick<Tower, 'kind' | 'lvl' | 'branch'>): Stats {
  const d = TOWERS[t.kind];
  return t.lvl >= 3 && t.branch !== -1 ? d.branch[t.branch] : d.lv[t.lvl >= 2 ? 1 : 0];
}
/** Werte mit Samowar-Verstärkung und Nebel, so wie die Anlage gerade wirklich wirkt. */
export function liveStats(s: Pick<Sim, 'rangeMult' | 'bonus'>, t: Pick<Tower, 'kind' | 'lvl' | 'branch' | 'buff' | 'haste'>): Stats {
  const b = baseStats(t);
  return { ...b, range: b.range * s.rangeMult, dmg: b.dmg * (1 + t.buff) * (1 + s.bonus.dmg), rate: b.rate / (1 + t.haste) };
}
/** Baukosten und Ausbaukosten (mit Werftrabatt aus dem Talentbaum). */
export const buildCost = (s: Pick<Sim, 'bonus'>, kind: TowerKind) => Math.round(TOWERS[kind].cost * (1 - s.bonus.discount));
export const upCost = (s: Pick<Sim, 'bonus'>, kind: TowerKind, lvl: number) => {
  const c = TOWERS[kind].up[lvl - 1];
  return c === undefined ? undefined : Math.round(c * (1 - s.bonus.discount));
};
/** Schaden pro Sekunde gegen ein einzelnes ungepanzertes Ziel. */
export function dps(st: Stats): number { return st.rate > 0 ? st.dmg / st.rate : 0; }

export function towerSpent(s: Pick<Sim, 'bonus'>, t: Pick<Tower, 'kind' | 'lvl'>): number {
  let n = buildCost(s, t.kind);
  for (let l = 1; l < t.lvl; l++) n += upCost(s, t.kind, l) ?? 0;
  return n;
}
export const sellValue = (s: Pick<Sim, 'bonus'>, t: Pick<Tower, 'kind' | 'lvl'>) => Math.floor(towerSpent(s, t) * 0.6);

export function buildTower(s: Sim, pad: number, kind: TowerKind): boolean {
  const cost = buildCost(s, kind);
  if (s.leaves < cost || s.towers.some((t) => t.pad === pad) || pad < 0 || pad >= s.map.pads.length) return false;
  s.leaves -= cost;
  s.towers.push({ pad, kind, lvl: 1, branch: -1, cd: 0, aim: 180, stun: 0, fired: 0, buff: 0, haste: 0 });
  refreshBuffs(s);
  return true;
}
export function upgradeTower(s: Sim, t: Tower, branch: 0 | 1 = 0): boolean {
  const c = upCost(s, t.kind, t.lvl);
  if (c === undefined || s.leaves < c) return false;
  s.leaves -= c;
  t.lvl++;
  if (t.lvl === 3) t.branch = branch;
  refreshBuffs(s);
  return true;
}
export function sellTower(s: Sim, t: Tower) {
  s.leaves += sellValue(s, t);
  s.towers = s.towers.filter((x) => x !== t);
  refreshBuffs(s);
}

/** Samowar-Verstärkung: es zählt der stärkste Samowar in Reichweite (nicht gestapelt). */
export function refreshBuffs(s: Sim) {
  const pads = s.map.pads;
  for (const t of s.towers) {
    t.buff = 0; t.haste = 0;
    if (TOWERS[t.kind].support) continue;
    for (const sv of s.towers) {
      if (sv.kind !== 'samovar') continue;
      const st = baseStats(sv);
      const [ax, ay] = pads[sv.pad], [bx, by] = pads[t.pad];
      if (Math.hypot(ax - bx, ay - by) > st.range * s.rangeMult) continue;
      t.buff = Math.max(t.buff, st.buff ?? 0);
      t.haste = Math.max(t.haste, st.haste ?? 0);
    }
  }
}

export function startWave(s: Sim, emit: Emit) {
  if (s.wave >= s.total) return;
  const plan = s.waves ? s.waves[s.wave] : endlessWave(s.wave + 1);
  const q: { kind: EnemyKind; at: number }[] = [];
  let t0 = 0;
  for (const [kind, n, gap] of plan) {
    for (let i = 0; i < n; i++) q.push({ kind, at: t0 + i * gap });
    t0 += n * gap * 0.55;
  }
  s.queue = q.sort((a, b) => a.at - b.at);
  s.waveT = 0;
  s.wave++;
  s.breakT = 0;
  emit('wave');
  if (plan.some(([k]) => k === 'boss')) { s.boss = true; emit('boss'); } else emit('alarm');
}

function spawn(s: Sim, kind: EnemyKind, d = 0, path?: number) {
  const hp = ENEMIES[kind].hp * waveHpMult(s.wave, !s.waves) * (s.cozy ? 0.7 : 1);
  const p = path ?? (s.spawned++ % s.map.paths.length);
  s.enemies.push({ id: s.id++, kind, path: p, hp, max: hp, d, slow: 0, hit: 0, reveal: 0, hooked: false, split: false, stun: 0, healCd: HEAL_EVERY, healed: 0 });
  if (kind === 'boss') { s.bubble = 3.5; s.bubbleLine = 0; }
}

export function enemyPos(s: Sim, e: Enemy): Pt { return posAt(s.map, e.path, e.d); }
const left = (s: Sim, e: Enemy) => pathLen(s.map, e.path) - e.d;
export const visible = (e: Enemy) => e.kind !== 'ghost' || e.reveal > 0;

function hurt(e: Enemy, dmg: number, pierce: boolean, big = 1) {
  const def = ENEMIES[e.kind];
  let d = dmg * (def.big ? big : 1);
  if (!pierce && def.armor) d = Math.max(d * ARMOR_FLOOR, d - def.armor);
  e.hp -= d;
  e.hit = 0.08;
}
function slowDown(e: Enemy, slow: number) {
  const r = ENEMIES[e.kind].slowRes ?? 0;
  e.slow = Math.max(e.slow, slow * (1 - r));
}

export function step(s: Sim, dt: number, emit: Emit) {
  if (s.over) return;
  const m = s.map;
  s.shake = Math.max(0, s.shake - dt);
  s.bubble = Math.max(0, s.bubble - dt);
  // Wellensteuerung
  if (s.breakT > 0) {
    s.breakT -= dt;
    if (s.breakT <= 0) startWave(s, emit);
  } else if (s.queue.length) {
    s.waveT += dt;
    while (s.queue.length && s.queue[0].at <= s.waveT) spawn(s, s.queue.shift()!.kind);
  } else if (!s.enemies.length && s.wave > 0) {
    s.cleared = s.wave;
    if (s.wave >= s.total) { s.over = true; s.won = true; emit('won'); return; }
    s.breakT = BREAK;
    s.leaves += 15 + s.wave * 5;
    for (const t of s.towers) {
      const b = t.kind === 'samovar' ? baseStats(t).bounty : 0;
      if (b) { s.leaves += b; const [x, y] = m.pads[t.pad]; s.floats.push({ id: s.id++, x, y: y - 20, t: 0, text: `+${b}`, tone: 'gold' }); }
    }
    s.boss = false;
  }
  // Schiffe bewegen
  for (const e of s.enemies) {
    const def = ENEMIES[e.kind];
    if (e.stun > 0) e.stun -= dt;
    else e.d += def.speed * (1 - e.slow) * dt;
    e.slow = Math.max(0, e.slow - dt * 0.8);
    e.hit = Math.max(0, e.hit - dt);
    e.reveal = Math.max(0, e.reveal - dt);
    e.healed = Math.max(0, e.healed - dt);
    // Tarnkapseln flackern alle paar Sekunden kurz auf, auch ohne Dampfwerfer.
    if (e.kind === 'ghost' && (e.d / def.speed + e.id * 0.7) % 3.2 < 0.7) e.reveal = Math.max(e.reveal, 0.05);
    // Enterhaken: legt die nächste Anlage kurz lahm.
    if (e.kind === 'hook' && !e.hooked) {
      const [x, y] = enemyPos(s, e);
      const t = s.towers.find((tw) => { const [tx, ty] = m.pads[tw.pad]; return Math.hypot(tx - x, ty - y) < 70 && tw.stun <= 0; });
      if (t) {
        e.hooked = true;
        t.stun = 2;
        const [tx, ty] = m.pads[t.pad];
        s.chains.push({ id: s.id++, x, y, tx, ty, t: 0 });
        emit('snap');
      }
    }
    // Flickschiff: repariert Schiffe in der Nähe.
    if (def.heal) {
      e.healCd -= dt;
      if (e.healCd <= 0) {
        e.healCd = HEAL_EVERY;
        const [x, y] = enemyPos(s, e);
        for (const o of s.enemies) {
          if (o === e || o.hp >= o.max) continue;
          const [ox, oy] = enemyPos(s, o);
          if (Math.hypot(ox - x, oy - y) > HEAL_RANGE) continue;
          o.hp = Math.min(o.max, o.hp + o.max * HEAL_PART * (o.kind === 'boss' ? 0.25 : 1));
          o.healed = 0.4;
        }
      }
    }
    // Flaggschiff: ruft bei halber Kraft Verstärkung.
    if (e.kind === 'boss' && !e.split && e.hp < e.max / 2) {
      e.split = true;
      for (let i = 1; i <= 4; i++) spawn(s, 'pod', Math.max(0, e.d - i * 14), e.path);
      s.bubble = 3; s.bubbleLine = 1;
      emit('alarm');
    }
  }
  const arrived = s.enemies.filter((e) => left(s, e) <= 0);
  if (arrived.length) {
    for (const e of arrived) { s.shields -= ENEMIES[e.kind].dmg; s.leaked++; }
    s.enemies = s.enemies.filter((e) => left(s, e) > 0);
    s.shake = 0.4;
    emit('hit');
    if (s.shields <= 0) { s.shields = 0; s.over = true; s.won = false; emit('lost'); return; }
  }
  // Abwehranlagen
  const pos = new Map<Enemy, Pt>();
  for (const e of s.enemies) pos.set(e, enemyPos(s, e));
  for (const t of s.towers) {
    const def = TOWERS[t.kind];
    t.cd -= dt;
    t.fired = Math.max(0, t.fired - dt);
    if (t.stun > 0) { t.stun -= dt; continue; }
    if (def.support) continue;
    const st0 = liveStats(s, t);
    const [tx, ty] = m.pads[t.pad];
    const near = s.enemies.filter((e) => { const [x, y] = pos.get(e)!; return Math.hypot(x - tx, y - ty) <= st0.range; });
    if (def.reveal) for (const e of near) if (e.kind === 'ghost') e.reveal = 2.5;
    const inRange = def.aura ? near : near.filter(visible);
    if (!inRange.length) continue;
    const target = def.strongest
      ? inRange.reduce((a, b) => (b.hp > a.hp ? b : a))
      : inRange.reduce((a, b) => (left(s, b) < left(s, a) ? b : a));
    const [ex, ey] = pos.get(target)!;
    t.aim = (Math.atan2(ey - ty, ex - tx) * 180) / Math.PI;
    if (t.cd > 0) continue;
    t.cd = st0.rate;
    t.fired = 0.15;
    if (t.kind === 'steam') {
      for (const e of inRange) { hurt(e, st0.dmg, false); slowDown(e, st0.slow!); }
    } else if (t.kind === 'cannon') {
      s.shots.push({ id: s.id++, x: tx, y: ty, tx: ex, ty: ey, t: 0, dur: 0.18, kind: 'cannon', target: target.id, dmg: st0.dmg, splash: st0.splash ?? 0, pierce: !!st0.pierce, big: 1 });
      if (s.id % 2) emit('cannon');
    } else if (t.kind === 'harpoon') {
      s.shots.push({ id: s.id++, x: tx, y: ty, tx: ex, ty: ey, t: 0, dur: 0.22, kind: 'harpoon', target: target.id, dmg: st0.dmg, splash: 0, pierce: true, big: st0.big ?? 1 });
      emit('harpoon');
    } else if (t.kind === 'spark') {
      // Kettenblitz: springt zum nächsten noch nicht getroffenen Schiff.
      const hit = new Set<Enemy>([target]);
      const pts: Pt[] = [[tx, ty], [ex, ey]];
      let cur = target, dmg = st0.dmg;
      hurt(cur, dmg, false);
      if (st0.stun) cur.stun = Math.max(cur.stun, st0.stun * (1 - (ENEMIES[cur.kind].slowRes ?? 0)));
      for (let k = 0; k < (st0.chain ?? 0); k++) {
        const [cx, cy] = pos.get(cur)!;
        let next: Enemy | null = null, nd = CHAIN_JUMP;
        for (const e of s.enemies) {
          if (hit.has(e) || !visible(e)) continue;
          const [x, y] = pos.get(e)!;
          const dd = Math.hypot(x - cx, y - cy);
          if (dd <= nd) { nd = dd; next = e; }
        }
        if (!next) break;
        dmg *= CHAIN_FALLOFF;
        hurt(next, dmg, false);
        if (st0.stun) next.stun = Math.max(next.stun, st0.stun * (1 - (ENEMIES[next.kind].slowRes ?? 0)));
        hit.add(next);
        pts.push(pos.get(next)!);
        cur = next;
      }
      s.bolts.push({ id: s.id++, pts, t: 0 });
      emit('zap');
    } else {
      const sp = ENEMIES[target.kind].speed * (1 - target.slow) * (target.stun > 0 ? 0 : 1);
      const lead = posAt(m, target.path, target.d + sp * 0.7);
      s.shots.push({ id: s.id++, x: tx, y: ty, tx: lead[0], ty: lead[1], t: 0, dur: 0.7, kind: 'mortar', dmg: st0.dmg, splash: st0.splash ?? 45, pierce: false, big: 1 });
    }
  }
  // Geschosse
  const keep: Shot[] = [];
  for (const sh of s.shots) {
    sh.t += dt;
    if (sh.t < sh.dur) { keep.push(sh); continue; }
    if (sh.kind !== 'mortar' && !sh.splash) {
      const e = s.enemies.find((x) => x.id === sh.target);
      if (e) hurt(e, sh.dmg, sh.pierce, sh.big);
    } else {
      const e0 = sh.kind === 'cannon' ? s.enemies.find((x) => x.id === sh.target) : undefined;
      const [cx, cy] = e0 ? enemyPos(s, e0) : [sh.tx, sh.ty];
      for (const e of s.enemies) {
        if (sh.kind === 'mortar' && !visible(e)) continue;
        const [x, y] = enemyPos(s, e);
        if (Math.hypot(x - cx, y - cy) <= sh.splash) hurt(e, sh.dmg, sh.pierce);
      }
      s.booms.push({ id: s.id++, x: cx, y: cy, t: 0, r: sh.splash, big: false });
      if (sh.kind === 'mortar') emit('boom');
    }
  }
  s.shots = keep;
  s.booms = s.booms.filter((b) => (b.t += dt) < 0.5);
  s.floats = s.floats.filter((fl) => (fl.t += dt) < 0.9);
  s.chains = s.chains.filter((c) => (c.t += dt) < 0.6);
  s.bolts = s.bolts.filter((b) => (b.t += dt) < 0.2);
  const dead = s.enemies.filter((e) => e.hp <= 0);
  if (dead.length) {
    for (const e of dead) {
      const rw = ENEMIES[e.kind].reward;
      s.leaves += rw;
      s.sunk++;
      const [x, y] = enemyPos(s, e);
      s.booms.push({ id: s.id++, x, y, t: 0, r: 18 * ENEMIES[e.kind].size + 8, big: true });
      s.floats.push({ id: s.id++, x, y: y - 14, t: 0, text: `+${rw}` });
    }
    s.enemies = s.enemies.filter((e) => e.hp > 0);
  }
}

/** Alle Schiffstypen, die in diesen Wellen vorkommen (für die Vorschau im Einsatzbriefing). */
export function enemiesIn(waves: Wave[] | null): EnemyKind[] {
  const set = new Set<EnemyKind>();
  if (waves) for (const w of waves) for (const [k] of w) set.add(k);
  else for (let n = 1; n <= 10; n++) for (const [k] of endlessWave(n)) set.add(k);
  return ENEMY_KINDS.filter((k) => set.has(k));
}
