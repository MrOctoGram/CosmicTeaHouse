// v1.20 Feste und Wochenereignisse: vier Saisonfeste und drei Feiertage nach echtem Kalender,
// dazu jede Woche ein wechselndes Ereignis. Alles läuft im Browser nach dem Datum des Geräts.
// Leitplanken: lange Festfenster, keine Streaks, Fortschritt bleibt bis zum nächsten Jahr, kleine Boni.
// Achtung: engine.ts importiert diese Datei; Werte aus engine.ts nur innerhalb von Funktionen benutzen.
import type { GameEvent, GameState, Rng } from './engine';
import { bakeryUnlocked, earn, fishingUnlocked, hasArrived, menuSlotCount, ordersUnlocked, steadyTps } from './engine';
import { IngredientId, Recipe, SPECIES, SpeciesId } from './data';

// ---------- Umgebung (Uhr, Schalter, Debug) ----------

const isTest = !!(globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.VITEST;

/** Uhr und Schalter. Tests und Bot schalten Feste ab, der Debug-Modus kann Datum und Fest erzwingen. */
export const festEnv = {
  now: (): number => Date.now(),
  off: isTest,
  force: null as FestId | null,
};

export const festNow = (): Date => new Date(festEnv.now());

// ---------- Feste ----------

export type FestId = 'winter' | 'blossom' | 'meteor' | 'lantern';
export const FEST_IDS: FestId[] = ['winter', 'blossom', 'meteor', 'lantern'];
/** Wo ein Feststück im Laden steht: Decke, Fensterrahmen, Wand, Theke links/rechts, vor der Tür. */
export type FestPlace = 'ceiling' | 'window' | 'wall' | 'counterL' | 'counterR' | 'outside';
export interface FestItem { id: string; fest: FestId; place: FestPlace; cost: number; gift?: boolean }
export interface FestDef {
  id: FestId;
  /** [Monat, Tag] einschließlich; das Winterfenster geht über den Jahreswechsel. */
  from: [number, number];
  to: [number, number];
  ingredient: IngredientId;
  recipe: Recipe;
  color: string;
  items: FestItem[];
}

const item = (fest: FestId, id: string, place: FestPlace, cost: number, gift = false): FestItem => ({ id: `${fest}:${id}`, fest, place, cost, gift });

export const FESTIVALS: FestDef[] = [
  {
    id: 'winter', from: [12, 1], to: [1, 6], ingredient: 'kluntje', color: '#5B7DB8',
    recipe: { base: 'black', temp: 'hot', ingredients: ['kluntje'] },
    items: [
      item('winter', 'lights', 'ceiling', 10), item('winter', 'tree', 'counterL', 20), item('winter', 'arch', 'window', 30),
      item('winter', 'stall', 'outside', 45), item('winter', 'globe', 'counterR', 60), item('winter', 'cozy', 'wall', 0, true),
    ],
  },
  {
    id: 'blossom', from: [3, 21], to: [4, 21], ingredient: 'tea_bud', color: '#E58FA8',
    recipe: { base: 'green', temp: 'warm', ingredients: ['tea_bud'] },
    items: [
      item('blossom', 'bunting', 'ceiling', 10), item('blossom', 'basket', 'counterL', 20), item('blossom', 'branches', 'window', 30),
      item('blossom', 'tree', 'outside', 45), item('blossom', 'bonsai', 'counterR', 60), item('blossom', 'cutting', 'wall', 0, true),
    ],
  },
  {
    id: 'meteor', from: [8, 1], to: [8, 24], ingredient: 'stardust', color: '#3D5A9E',
    recipe: { base: 'white', temp: 'iced', ingredients: ['stardust'] },
    items: [
      item('meteor', 'wishes', 'ceiling', 10), item('meteor', 'picnic', 'counterL', 20), item('meteor', 'starlights', 'window', 30),
      item('meteor', 'scope', 'outside', 45), item('meteor', 'jar', 'counterR', 60), item('meteor', 'shard', 'wall', 0, true),
    ],
  },
  {
    id: 'lantern', from: [9, 8], to: [10, 8], ingredient: 'osmanthus', color: '#C8693F',
    recipe: { base: 'green', temp: 'hot', ingredients: ['osmanthus'] },
    items: [
      item('lantern', 'garland', 'ceiling', 10), item('lantern', 'mooncakes', 'counterL', 20), item('lantern', 'moon', 'window', 30),
      item('lantern', 'leaves', 'outside', 45), item('lantern', 'rabbit', 'counterR', 60), item('lantern', 'lamp', 'wall', 0, true),
    ],
  },
];

export const FEST_ITEMS: FestItem[] = FESTIVALS.flatMap((f) => f.items);
export const FEST_INGREDIENTS: IngredientId[] = FESTIVALS.map((f) => f.ingredient);
export const festDef = (id: FestId): FestDef => FESTIVALS.find((f) => f.id === id)!;
export const festItem = (id: string): FestItem | undefined => FEST_ITEMS.find((i) => i.id === id);

/** Festwährung, ab der der zweite und dritte Besuch des Festgasts möglich ist. */
export const VISIT_AT = [0, 25, 70] as const;
export const VISITS = 3;
/** Mindestabstand zwischen zwei Besuchen des Festgasts (echte Zeit). */
export const VISIT_GAP_MS = 12 * 3_600_000;
/** Fundstücke: Abstand in Sekunden (zufällig dazwischen) und wie lange eins schwebt. */
export const DRIFT_GAP: [number, number] = [150, 270];
export const DRIFT_LIFE = 25;
/** Festtee auf der Tageskarte: alle so viele Sekunden eine Festmünze. */
export const TEA_TOKEN_SECONDS = 240;
/** Beim Zurückkommen: eine je halbe Stunde, höchstens so viele. */
export const OFFLINE_TOKEN_SECONDS = 1800;
export const OFFLINE_TOKEN_MAX = 6;
/** Festtagsstimmung: kleine Produktionshilfe während eines Fests. */
export const FEST_PROD_BONUS = 0.05;

/** Vollmondnacht des Mondfests (15. Tag des 8. Mondmonats), die nächsten Jahre. Monat ist 1-basiert. */
export const MOON_FESTIVAL: Record<number, [number, number]> = {
  2026: [9, 25], 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12], 2031: [10, 1], 2032: [9, 19], 2033: [9, 8], 2034: [9, 27], 2035: [9, 16],
};

const md = (d: Date) => (d.getMonth() + 1) * 100 + d.getDate();
const mdOf = ([m, d]: [number, number]) => m * 100 + d;

export function inFestWindow(f: FestDef, d: Date): boolean {
  const x = md(d), a = mdOf(f.from), b = mdOf(f.to);
  return a <= b ? x >= a && x <= b : x >= a || x <= b;
}

/** Das gerade laufende Fest (oder keins). Beachtet den Schalter und den Debug-Zwang. */
export function activeFestival(d: Date = festNow()): FestDef | null {
  if (festEnv.off) return null;
  if (festEnv.force) return festDef(festEnv.force);
  return FESTIVALS.find((f) => inFestWindow(f, d)) ?? null;
}

/** Jahr, in dem das laufende Festfenster begonnen hat (Wintermarkt im Januar gehört zum Vorjahr). */
export function festYear(f: FestDef, d: Date): number {
  return mdOf(f.from) > mdOf(f.to) && md(d) <= mdOf(f.to) ? d.getFullYear() - 1 : d.getFullYear();
}

/** Ganze Tage bis zum nächsten Beginn (0 = läuft gerade). */
export function daysUntil(f: FestDef, d: Date = festNow()): number {
  if (inFestWindow(f, d)) return 0;
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  let start = new Date(d.getFullYear(), f.from[0] - 1, f.from[1]);
  if (start < today) start = new Date(d.getFullYear() + 1, f.from[0] - 1, f.from[1]);
  return Math.round((start.getTime() - today.getTime()) / 86_400_000);
}

/** Feste nach Abstand sortiert (laufendes zuerst). */
export function festivalsByDate(d: Date = festNow()): FestDef[] {
  return [...FESTIVALS].sort((a, b) => daysUntil(a, d) - daysUntil(b, d));
}

/** Tage, an denen das Fest eine Besonderheit hat. */
export function festSpecial(f: FestDef | null, d: Date = festNow()): boolean {
  if (!f) return false;
  if (f.id === 'blossom') return md(d) <= 404; // vor Qingming
  if (f.id === 'meteor') return md(d) >= 811 && md(d) <= 813; // Maximum der Perseiden
  if (f.id === 'lantern') { const m = MOON_FESTIVAL[d.getFullYear()]; return !!m && md(d) === mdOf(m); }
  return false;
}

// ---------- Feiertage ----------

export type HolidayId = 'newyear' | 'teaday' | 'birthday';

export function holidayToday(s: GameState, d: Date = festNow()): HolidayId | null {
  if (festEnv.off) return null;
  const x = md(d);
  if (x === 101) return 'newyear';
  if (x === 521) return 'teaday';
  const f = s.fest?.founded;
  if (f) {
    const fd = new Date(f);
    if (md(fd) === x && d.getFullYear() > fd.getFullYear()) return 'birthday';
  }
  return null;
}

/** Wievielter Ladengeburtstag (1 = ein Jahr). */
export function shopAge(s: GameState, d: Date = festNow()): number {
  return s.fest?.founded ? d.getFullYear() - new Date(s.fest.founded).getFullYear() : 0;
}

// ---------- Wochenereignisse ----------

export type WeekId = 'comet' | 'orders' | 'garden' | 'regular' | 'fishing' | 'bakery' | 'critic' | 'teapot';
export const WEEK_IDS: WeekId[] = ['comet', 'orders', 'garden', 'regular', 'fishing', 'bakery', 'critic', 'teapot'];
/** Wochenziel: so viel muss in der Woche dazukommen. */
export const WEEK_GOALS: Record<WeekId, number> = { comet: 20, orders: 15, garden: 3, regular: 8, fishing: 2, bakery: 2, critic: 2, teapot: 1000 };
/** Belohnung des Wochenziels: so viele Sekunden Produktion. */
export const WEEK_REWARD_SECONDS = 20 * 60;

/** Nummer der Woche (Montag bis Sonntag) seit 1970, nach lokalem Datum. */
export function weekNumber(d: Date = festNow()): number {
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  return Math.floor((day + 3) / 7); // 1.1.1970 war ein Donnerstag
}

/** Montag der Woche als Datum (für Anzeigen). */
export function weekStart(d: Date = festNow()): Date {
  const wd = (d.getDay() + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - wd);
}

function weekAvailable(s: GameState, id: WeekId): boolean {
  switch (id) {
    case 'comet': case 'teapot': return true;
    case 'orders': return ordersUnlocked(s);
    case 'garden': return s.buildings.garden > 0;
    case 'regular': return SPECIES.filter((sp) => hasArrived(s, sp.id)).length >= 2 && ordersUnlocked(s);
    case 'fishing': return fishingUnlocked(s);
    case 'bakery': return bakeryUnlocked(s);
    case 'critic': return menuSlotCount(s) > 0 && s.criticStars >= 1 && s.criticStars < 30;
  }
}

/** Das Wochenereignis dieser Woche. Während eines Fests pausiert der Wechsel. */
export function weekEvent(s: GameState, d: Date = festNow()): WeekId | null {
  if (festEnv.off || activeFestival(d)) return null;
  const n = weekNumber(d);
  for (let i = 0; i < WEEK_IDS.length; i++) {
    const id = WEEK_IDS[(n + i) % WEEK_IDS.length];
    if (weekAvailable(s, id)) return id;
  }
  return 'comet';
}

/** Gast der Stammgastwoche: wechselt jede Woche unter den angekommenen Stammgästen. */
export function weekRegular(s: GameState, d: Date = festNow()): SpeciesId {
  const arrived = SPECIES.filter((sp) => hasArrived(s, sp.id)).map((sp) => sp.id);
  if (!arrived.length) return 'crew';
  return arrived[Math.floor(weekNumber(d) / WEEK_IDS.length) % arrived.length];
}

function weekMetric(s: GameState, id: WeekId, sp?: SpeciesId): number {
  switch (id) {
    case 'comet': return s.starsCaught;
    case 'orders': return s.orders.served;
    case 'garden': return s.garden.rounds + s.weedGame.rounds;
    case 'regular': return sp ? s.orders.bySpecies[sp] ?? 0 : 0;
    case 'fishing': return s.fishing.rounds;
    case 'bakery': return s.bakery.rounds;
    case 'critic': return s.criticStars;
    case 'teapot': return s.clicks;
  }
}

// ---------- Spielstand ----------

export interface FestWeek { key: number; id: WeekId; sp?: SpeciesId; last: number; prog: number; done: boolean }
export interface FestState {
  /** Gründungstag des Ladens (für den Ladengeburtstag). */
  founded: number;
  /** Festwährung, die man ausgeben kann, und alles je Gesammelte (für die Besuche des Festgasts). */
  tokens: Partial<Record<FestId, number>>;
  earned: Partial<Record<FestId, number>>;
  /** Gekaufte und geschenkte Feststücke. */
  items: string[];
  /** Stücke, die auch außerhalb ihres Fests stehen sollen, und solche, die man ausgeblendet hat. */
  yearRound: string[];
  hidden: string[];
  visits: Partial<Record<FestId, number>>;
  /** Antworten in den Festgeschichten: „fest:besuch“ → 0/1. */
  choices: Record<string, number>;
  lastVisit: number;
  drift: { x: number; y: number; until: number; kind: FestId } | null;
  nextDriftAt: number;
  teaAcc: number;
  week: FestWeek | null;
  stamps: WeekId[];
  /** Bereits gezeigte Postkarten: „fest:winter:2026“, „week:2920“, „hol:newyear:2027“, „visit:winter:1“. */
  seen: string[];
}

export function newFest(now = festEnv.now()): FestState {
  return { founded: now, tokens: {}, earned: {}, items: [], yearRound: [], hidden: [], visits: {}, choices: {}, lastVisit: 0, drift: null, nextDriftAt: 60, teaAcc: 0, week: null, stamps: [], seen: [] };
}

/** Ältere Spielstände: Gründungstag = heute, damit der erste Geburtstag in einem Jahr ist. */
export function migrateFest(raw: Partial<FestState> | undefined): FestState {
  const b = newFest();
  if (!raw) return b;
  return {
    ...b, ...raw,
    tokens: { ...(raw.tokens ?? {}) }, earned: { ...(raw.earned ?? {}) }, items: [...(raw.items ?? [])],
    yearRound: [...(raw.yearRound ?? [])], hidden: [...(raw.hidden ?? [])], visits: { ...(raw.visits ?? {}) },
    choices: { ...(raw.choices ?? {}) }, stamps: [...(raw.stamps ?? [])], seen: [...(raw.seen ?? [])],
    week: raw.week ? { ...raw.week } : null, drift: raw.drift ? { ...raw.drift } : null,
  };
}

// ---------- Wirkungen (von engine.ts abgefragt) ----------

export const festOn = (s: GameState, id: WeekId): boolean => !festEnv.off && weekEvent(s) === id;

export function festProdMult(): number {
  return activeFestival() ? 1 + FEST_PROD_BONUS : 1;
}

export function festStarMult(s: GameState): number {
  const f = activeFestival();
  let m = festOn(s, 'comet') ? 1.3 : 1;
  if (f?.id === 'meteor') m *= festSpecial(f) ? 1.8 : 1.25;
  return m;
}

export const festClickMult = (s: GameState): number => (festOn(s, 'teapot') ? 1.5 : 1);
export const festOrderGapMult = (s: GameState): number => (festOn(s, 'orders') || festOn(s, 'regular') ? 1 / 1.5 : 1);
export const festOrderRewardMult = (s: GameState): number => (festOn(s, 'orders') ? 1.25 : 1);
export const festGardenMult = (s: GameState): number => (festOn(s, 'garden') ? 0.7 : 1);
export const festFishMult = (s: GameState): number => (festOn(s, 'fishing') ? 1.25 : 1);
export const festRareFishMult = (s: GameState): number => (festOn(s, 'fishing') ? 1.5 : 1);
export const festNibbleMult = (s: GameState): number => (festOn(s, 'bakery') ? 1.5 : 1);
export const festPairMult = (s: GameState): number => (festOn(s, 'bakery') ? 2 : 1);
export const festCriticGapMult = (s: GameState): number => (festOn(s, 'critic') ? 0.5 : 1);
export function festFavorMult(s: GameState, sp: SpeciesId): number {
  return festOn(s, 'regular') && weekRegular(s) === sp ? 1.5 : 1;
}
/** Stammgastwoche: Bestellungen kommen bevorzugt vom Gast der Woche. */
export function festOrderSpecies(s: GameState, free: SpeciesId[], rng: Rng): SpeciesId | null {
  if (!festOn(s, 'regular')) return null;
  const sp = weekRegular(s);
  return free.includes(sp) && rng() < 0.6 ? sp : null;
}

/** Festzutat, die gerade im Brühtisch angeboten wird. */
export function festIngredient(): IngredientId | null {
  return activeFestival()?.ingredient ?? null;
}

export const isFestTea = (r: Recipe | null | undefined, f: FestDef): boolean => !!r && r.ingredients.includes(f.ingredient);
export const festTeaOnMenu = (s: GameState, f: FestDef): boolean => s.menu.some((r) => isFestTea(r, f));

// ---------- Festwährung, Bude, Fundstücke ----------

export function addTokens(s: GameState, f: FestId, n: number): void {
  if (n <= 0) return;
  s.fest.tokens[f] = (s.fest.tokens[f] ?? 0) + n;
  s.fest.earned[f] = (s.fest.earned[f] ?? 0) + n;
}

export const tokens = (s: GameState, f: FestId): number => s.fest.tokens[f] ?? 0;
export const hasFestItem = (s: GameState, id: string): boolean => s.fest.items.includes(id);

/** Kaufen geht nur während des Fests. */
export function buyFestItem(s: GameState, id: string): boolean {
  const it = festItem(id);
  const f = activeFestival();
  if (!it || it.gift || !f || f.id !== it.fest || hasFestItem(s, id) || tokens(s, it.fest) < it.cost) return false;
  s.fest.tokens[it.fest] = tokens(s, it.fest) - it.cost;
  s.fest.items = [...s.fest.items, id];
  return true;
}

/** Steht das Stück gerade im Laden? Im Fest von selbst, sonst nur, wenn man es ganzjährig aufstellt. */
export function festItemShown(s: GameState, id: string): boolean {
  const it = festItem(id);
  if (!it || !hasFestItem(s, id) || s.fest.hidden.includes(id)) return false;
  return activeFestival()?.id === it.fest || s.fest.yearRound.includes(id);
}

/** Das Stück für einen Platz im Laden: das laufende Fest hat Vorrang, sonst das zuletzt aufgestellte. */
export function festItemAt(s: GameState, place: FestPlace): FestItem | null {
  const shown = FEST_ITEMS.filter((i) => i.place === place && festItemShown(s, i.id));
  const f = activeFestival();
  return shown.find((i) => i.fest === f?.id) ?? shown[shown.length - 1] ?? null;
}

export function toggleFestYearRound(s: GameState, id: string): void {
  if (!hasFestItem(s, id)) return;
  const on = s.fest.yearRound.includes(id);
  s.fest.yearRound = on ? s.fest.yearRound.filter((x) => x !== id) : [...s.fest.yearRound, id];
}

export function toggleFestHidden(s: GameState, id: string): void {
  if (!hasFestItem(s, id)) return;
  const on = s.fest.hidden.includes(id);
  s.fest.hidden = on ? s.fest.hidden.filter((x) => x !== id) : [...s.fest.hidden, id];
}

/** Fundstück antippen: eine Festmünze (Laternenfest-Vollmondnacht: zwei). */
export function catchDrift(s: GameState): number {
  const d = s.fest.drift;
  const f = activeFestival();
  if (!d || !f || d.kind !== f.id) { s.fest.drift = null; return 0; }
  const n = f.id === 'lantern' && festSpecial(f) ? 2 : 1;
  addTokens(s, f.id, n);
  s.fest.drift = null;
  return n;
}

// ---------- Festgast ----------

export function visitsDone(s: GameState, f: FestId): number { return s.fest.visits[f] ?? 0; }

/** Kann der Festgast gerade kommen? */
export function visitReady(s: GameState, now = festEnv.now()): boolean {
  const f = activeFestival();
  if (!f) return false;
  const n = visitsDone(s, f.id);
  if (n >= VISITS) return false;
  if ((s.fest.earned[f.id] ?? 0) < VISIT_AT[n]) return false;
  return n === 0 || now - s.fest.lastVisit >= VISIT_GAP_MS;
}

/** Was dem nächsten Besuch noch fehlt (für die Anzeige). */
export function visitBlocker(s: GameState, now = festEnv.now()): { tokens: number; ms: number } | null {
  const f = activeFestival();
  if (!f) return null;
  const n = visitsDone(s, f.id);
  if (n >= VISITS) return null;
  return { tokens: Math.max(0, VISIT_AT[n] - (s.fest.earned[f.id] ?? 0)), ms: n === 0 ? 0 : Math.max(0, s.fest.lastVisit + VISIT_GAP_MS - now) };
}

/** Besuch abschließen (mit Antwort 0/1). Beim dritten Besuch gibt es das Geschenk. */
export function finishVisit(s: GameState, choice: number, now = festEnv.now()): string | null {
  if (!visitReady(s, now)) return null;
  const f = activeFestival()!;
  const n = visitsDone(s, f.id);
  s.fest.choices[`${f.id}:${n}`] = choice ? 1 : 0;
  s.fest.visits[f.id] = n + 1;
  s.fest.lastVisit = now;
  if (n + 1 === VISITS) {
    const gift = f.items.find((i) => i.gift)!;
    if (!hasFestItem(s, gift.id)) s.fest.items = [...s.fest.items, gift.id];
    return gift.id;
  }
  return null;
}

// ---------- Takt ----------

/** Einmal pro Spieltakt. Meldet Postkarten (Festbeginn, Feiertag, neue Woche), Festgast und Wochenziel. */
export function festTick(s: GameState, dt: number, rng: Rng, visible: boolean, events: GameEvent[]): void {
  if (festEnv.off) { s.fest.drift = null; return; }
  const now = festNow();
  const st = s.fest;
  const seen = (key: string) => {
    if (st.seen.includes(key)) return true;
    st.seen = [...st.seen.slice(-60), key];
    return false;
  };
  const f = activeFestival(now);
  if (f) {
    if (!seen(`fest:${f.id}:${festYear(f, now)}`)) events.push({ type: 'fest', kind: 'start', id: f.id });
    if (st.drift && (st.drift.until <= s.time || st.drift.kind !== f.id)) st.drift = null;
    if (visible && !st.drift && s.time >= st.nextDriftAt) {
      st.drift = { x: 0.08 + rng() * 0.7, y: 0.12 + rng() * 0.45, until: s.time + DRIFT_LIFE, kind: f.id };
      st.nextDriftAt = s.time + DRIFT_GAP[0] + rng() * (DRIFT_GAP[1] - DRIFT_GAP[0]);
    }
    if (visible && festTeaOnMenu(s, f)) {
      st.teaAcc += dt;
      while (st.teaAcc >= TEA_TOKEN_SECONDS) {
        st.teaAcc -= TEA_TOKEN_SECONDS;
        addTokens(s, f.id, f.id === 'blossom' && festSpecial(f, now) ? 2 : 1);
      }
    }
    if (visitReady(s, now.getTime()) && !seen(`visit:${f.id}:${visitsDone(s, f.id)}:${festYear(f, now)}`)) events.push({ type: 'fest', kind: 'visit', id: f.id });
  } else st.drift = null;

  const h = holidayToday(s, now);
  if (h && !seen(`hol:${h}:${now.getFullYear()}`)) events.push({ type: 'fest', kind: 'holiday', id: h });

  const w = weekEvent(s, now);
  if (w) {
    const key = weekNumber(now);
    if (!st.week || st.week.key !== key || st.week.id !== w) {
      const sp = w === 'regular' ? weekRegular(s, now) : undefined;
      st.week = { key, id: w, sp, last: weekMetric(s, w, sp), prog: 0, done: false };
      if (!seen(`week:${key}`)) events.push({ type: 'fest', kind: 'week', id: w });
    } else {
      const m = weekMetric(s, w, st.week.sp);
      if (m > st.week.last) st.week.prog += m - st.week.last;
      st.week.last = m; // nach einer Reise fangen Zähler bei null an: dann einfach von dort weiterzählen
      if (!st.week.done && st.week.prog >= WEEK_GOALS[w]) {
        st.week.done = true;
        earn(s, steadyTps(s) * WEEK_REWARD_SECONDS);
        if (!st.stamps.includes(w)) st.stamps = [...st.stamps, w];
        events.push({ type: 'fest', kind: 'weekDone', id: w });
      }
    }
  }
}

/** Beim Zurückkommen nach einer Pause: ein paar Festmünzen, damit Weggehen nicht bestraft wird. */
export function festOffline(s: GameState, seconds: number): number {
  const f = activeFestival();
  if (!f) return 0;
  const n = Math.min(OFFLINE_TOKEN_MAX, Math.floor(seconds / OFFLINE_TOKEN_SECONDS));
  addTokens(s, f.id, n);
  return n;
}

/** Ein Ereignis gerade aktiv? (für die Anzeige im Laden). */
export function festBadge(s: GameState): boolean {
  const f = activeFestival();
  return !!f && (visitReady(s) || f.items.some((i) => !i.gift && !hasFestItem(s, i.id) && tokens(s, f.id) >= i.cost));
}
