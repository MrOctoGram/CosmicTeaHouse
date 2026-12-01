// v1.20 „Am Tresen verbandelt“: Freundschaften zwischen Stammgästen, die Liebesgeschichte von Quarz und Funkel,
// Geburtstage, die Sonntags-Würfelrunde und eine Schachpartie in Zeitlupe.
// Alles bleibt über Sternenreisen erhalten. Nichts läuft ab, nichts kann man endgültig verpassen.
// Achtung: engine.ts importiert diese Datei; Werte aus engine.ts nur innerhalb von Funktionen benutzen.
import type { GameState, GameEvent } from './engine';
import { earn, favorLevel, regularPresent, storyReward } from './engine';
import type { SpeciesId } from './data';

export type PairId = 'zix_gneis' | 'blubb_ink' | 'ada_eins' | 'ada_gneis' | 'blubb_eins' | 'zix_ada';

export interface PairDef {
  id: PairId;
  a: SpeciesId;
  b: SpeciesId;
  /** Gelesene Kapitel, die beide Gäste je Stufe mindestens brauchen: [a, b]. */
  req: [number, number][];
}

/** Drei Szenen je Freundschaft: Kennenlernen, ein Zank oder eine Prüfung, festes Band. */
export const BOND_STEPS = 3;

export const PAIRS: PairDef[] = [
  { id: 'blubb_ink', a: 'glorbs', b: 'squids', req: [[1, 1], [2, 2], [3, 3]] },
  { id: 'ada_eins', a: 'crew', b: 'lumids', req: [[1, 1], [2, 2], [3, 3]] },
  // Z’ix und Opa Gneis lernen sich erst in Z’ix’ drittem Kapitel kennen (die alte Schuld).
  { id: 'zix_gneis', a: 'vexari', b: 'pebbles', req: [[3, 1], [3, 2], [3, 3]] },
  { id: 'ada_gneis', a: 'crew', b: 'pebbles', req: [[1, 1], [2, 2], [3, 3]] },
  { id: 'blubb_eins', a: 'glorbs', b: 'lumids', req: [[1, 1], [2, 2], [3, 3]] },
  { id: 'zix_ada', a: 'vexari', b: 'crew', req: [[1, 1], [2, 2], [3, 3]] },
];

export const pairDef = (id: PairId) => PAIRS.find((p) => p.id === id)!;
export const pairOf = (a: SpeciesId, b: SpeciesId) => PAIRS.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));

/** Liebesgeschichte: Blick, gleicher Tee, zwei Familien, Antrag, Teehochzeit, Glimmer. */
export const LOVE_STEPS = 6;
export const LOVE_WEDDING = 4;
export const LOVE_GLIMMER = 5;

/** Mindestabstand zwischen zwei Szenen (Spielsekunden), damit es nicht zu dicht wird. */
export const BOND_GAP = 480;
export const LOVE_GAP = 900;
/** Glimmer kommt frühestens so viele Kalendertage nach der Hochzeit. */
export const GLIMMER_DAYS = 3;
/** Eine Schachpartie dauert so viele echte Tage (ein Zug pro Tag). */
export const CHESS_DAYS = 10;

/** Geburtstage der Stammgäste: [Monat, Tag]. */
export const BIRTHDAYS: Record<SpeciesId, [number, number]> = {
  crew: [3, 14],
  glorbs: [7, 2],
  vexari: [10, 29],
  lumids: [6, 21],
  pebbles: [9, 9],
  squids: [8, 8],
  // v1.22 Sektorgäste (feiern nur, wenn sie gerade im Laden sind)
  moths: [4, 18],
  tardis: [1, 23],
  newts: [11, 5],
  whales: [5, 30],
};

export interface BondState {
  /** Erlebte Szenen je Freundschaft (0 bis 3). */
  steps: Partial<Record<PairId, number>>;
  /** Antworten: „paar:stufe“ bzw. „love:stufe“ → gewählte Antwort. */
  choices: Record<string, number>;
  /** Erlebte Szenen der Liebesgeschichte (0 bis 6). */
  love: number;
  /** Kalendertag (epochDay) des Antrags und der Hochzeit. */
  proposalDay?: number;
  weddingDay?: number;
  /** Spielzeit, ab der die nächste Szene erscheinen darf. */
  nextAt: number;
  /** Zuletzt gemeldete Szene (damit der Hinweis nur einmal kommt). */
  notified?: string;
  /** Geburtstage: Spezies → Jahr, in dem du gratuliert hast. */
  birthdays: Partial<Record<SpeciesId, number>>;
  /** Kalendertag, an dem die erste Schachpartie begann. */
  chessStart?: number;
}

export function newBonds(): BondState {
  return { steps: {}, choices: {}, love: 0, nextAt: 0, birthdays: {} };
}

export function migrateBonds(raw: Partial<BondState> | undefined): BondState {
  const b = newBonds();
  if (!raw || typeof raw !== 'object') return b;
  return {
    ...b,
    ...raw,
    steps: { ...(raw.steps ?? {}) },
    choices: { ...(raw.choices ?? {}) },
    birthdays: { ...(raw.birthdays ?? {}) },
    love: Math.max(0, Math.min(LOVE_STEPS, raw.love ?? 0)),
    nextAt: typeof raw.nextAt === 'number' ? raw.nextAt : 0,
  };
}

/** Ältere Spielstände haben noch keinen Freundschaftsteil. */
export function bondsOf(s: GameState): BondState {
  if (!s.bonds) s.bonds = newBonds();
  return s.bonds;
}

// ---------- Kalender ----------

/** Fortlaufende Tagesnummer nach lokalem Kalender (für „am nächsten Tag“). */
export function epochDay(d: Date): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

function hash(n: number): number {
  let x = (n ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}
export const dayHash = (d: Date, salt: number) => hash(epochDay(d) * 977 + salt);

// ---------- Freundschaften ----------

export const pairSteps = (s: GameState, id: PairId) => bondsOf(s).steps[id] ?? 0;

/** Kann die nächste Szene dieser Freundschaft gerade stattfinden (ohne Abstand)? */
export function pairReady(s: GameState, p: PairDef): boolean {
  const step = pairSteps(s, p.id);
  if (step >= BOND_STEPS) return false;
  if (!regularPresent(s, p.a) || !regularPresent(s, p.b)) return false;
  const [ra, rb] = p.req[step];
  return s.readChapters[p.a] >= ra && s.readChapters[p.b] >= rb;
}

// ---------- Liebesgeschichte ----------

/** Quarz ist Opa Gneis’ Urenkel, Funkel die Nichte von Eins-das-Leuchtet. */
export function loveReady(s: GameState, now: Date): boolean {
  const b = bondsOf(s);
  if (b.love >= LOVE_STEPS) return false;
  if (!regularPresent(s, 'pebbles') || !regularPresent(s, 'lumids')) return false;
  const ch = Math.min(s.readChapters.pebbles, s.readChapters.lumids);
  const today = epochDay(now);
  switch (b.love) {
    case 0: case 1: return ch >= 1;
    case 2: case 3: return ch >= 2;
    // Die Hochzeit ist am Tag nach dem Antrag (oder später, wann immer du wieder da bist).
    case LOVE_WEDDING: return today > (b.proposalDay ?? today);
    case LOVE_GLIMMER: return today >= (b.weddingDay ?? today) + GLIMMER_DAYS;
    default: return false;
  }
}

export type BondCue = { kind: 'pair'; pair: PairId; step: number } | { kind: 'love'; step: number } | null;

/** Welche Szene gerade wartet. Die Hochzeit und Glimmer warten nicht auf den Abstand. */
export function bondCue(s: GameState, now: Date = new Date()): BondCue {
  const b = bondsOf(s);
  const love = loveReady(s, now);
  if (love && b.love >= LOVE_WEDDING) return { kind: 'love', step: b.love };
  if (s.time < b.nextAt) return null;
  // Die Liebesgeschichte zuerst, danach die Freundschaft mit den wenigsten Szenen.
  if (love) return { kind: 'love', step: b.love };
  const ready = PAIRS.filter((p) => pairReady(s, p));
  if (!ready.length) return null;
  const p = ready.reduce((best, x) => (pairSteps(s, x.id) < pairSteps(s, best.id) ? x : best), ready[0]);
  return { kind: 'pair', pair: p.id, step: pairSteps(s, p.id) };
}

export const cueKey = (c: BondCue) => (!c ? '' : c.kind === 'pair' ? `${c.pair}:${c.step}` : `love:${c.step}`);

/** Szene abschließen. Gibt die Belohnung in Teeblättern zurück (0, wenn sie nicht dran war). */
export function finishBond(s: GameState, cue: NonNullable<BondCue>, choice: number, now: Date = new Date()): number {
  const b = bondsOf(s);
  const cur = bondCue(s, now);
  if (!cur || cueKey(cur) !== cueKey(cue)) return 0;
  const favor = (sp: SpeciesId, base: number) => { s.cups[sp] += base + favorLevel(s, sp) * 3; };
  let reward: number;
  if (cue.kind === 'pair') {
    const p = pairDef(cue.pair);
    b.choices[`${cue.pair}:${cue.step}`] = choice;
    b.steps[cue.pair] = cue.step + 1;
    favor(p.a, 8);
    favor(p.b, 8);
    reward = storyReward(s, 90);
    if (pairSteps(s, 'ada_gneis') >= BOND_STEPS && b.chessStart === undefined) b.chessStart = epochDay(now);
  } else {
    b.choices[`love:${cue.step}`] = choice;
    b.love = cue.step + 1;
    if (cue.step === LOVE_WEDDING - 1) b.proposalDay = epochDay(now);
    if (cue.step === LOVE_WEDDING) b.weddingDay = epochDay(now);
    favor('pebbles', 10);
    favor('lumids', 10);
    reward = storyReward(s, cue.step === LOVE_WEDDING ? 400 : 150);
  }
  b.nextAt = s.time + (cue.kind === 'love' ? LOVE_GAP : BOND_GAP);
  earn(s, reward);
  return reward;
}

/** Antwort aus einer früheren Szene (oder einem Kapitel der Stammgäste) für Echo-Zeilen. */
export function echoChosen(s: GameState, key: string): boolean {
  const parts = key.split(':');
  const choice = Number(parts.pop());
  const id = parts.join(':');
  const b = bondsOf(s);
  if (id in b.choices || id.startsWith('love:') || PAIRS.some((p) => id.startsWith(`${p.id}:`))) return b.choices[id] === choice;
  return s.storyChoices[id] === choice;
}

/** Erlebte Momente insgesamt (zählen als Teeduft). */
export function bondMoments(s: GameState): number {
  const b = s.bonds;
  if (!b) return 0;
  return PAIRS.reduce((a, p) => a + (b.steps[p.id] ?? 0), 0) + b.love;
}
export const BOND_MOMENTS_MAX = PAIRS.length * BOND_STEPS + LOVE_STEPS;

export const pairsComplete = (s: GameState) => PAIRS.filter((p) => pairSteps(s, p.id) >= BOND_STEPS).length;
/** Szene 2 jeder Freundschaft ist ein Zank oder eine Prüfung. */
export const quarrelsSettled = (s: GameState) => PAIRS.filter((p) => pairSteps(s, p.id) >= 2).length;

// ---------- Sitzordnung ----------

/** Welche Plätze nebeneinander liegen (die Teekanne steht dazwischen). */
export function seatNeighbours(count: number): [number, number][] {
  if (count <= 4) return [[0, 1], [2, 3]].filter(([a, b]) => a < count && b < count) as [number, number][];
  return [[0, 1], [1, 2], [3, 4], [4, 5]].filter(([a, b]) => a < count && b < count) as [number, number][];
}

function permutations<T>(list: T[]): T[][] {
  if (list.length <= 1) return [list];
  return list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest]));
}

const seatCache = new Map<string, SpeciesId[]>();

/**
 * Sitzordnung: Freunde stehen nebeneinander. Gewicht = erlebte Szenen, die wartende Szene zählt extra,
 * damit die beiden schon zusammenrücken. Bei Gleichstand bleibt es nah an der gewohnten Reihenfolge.
 */
export function seatOrder(s: GameState, shown: SpeciesId[], cue: BondCue): SpeciesId[] {
  if (shown.length < 2) return shown;
  const weight = (x: SpeciesId, y: SpeciesId) => {
    // Bei der Liebesgeschichte rücken die beiden Familien zusammen: Opa Gneis und Eins-das-Leuchtet.
    if (cue?.kind === 'love' && ((x === 'pebbles' && y === 'lumids') || (x === 'lumids' && y === 'pebbles'))) return 2.5;
    const p = pairOf(x, y);
    if (!p) return 0;
    const pending = cue?.kind === 'pair' && cue.pair === p.id ? 2.5 : 0;
    return pairSteps(s, p.id) + pending;
  };
  const key = `${shown.join(',')}|${PAIRS.map((p) => pairSteps(s, p.id)).join('')}|${cueKey(cue)}`;
  const hit = seatCache.get(key);
  if (hit) return hit;
  const near = seatNeighbours(shown.length);
  let best = shown;
  let bestScore = -Infinity;
  for (const perm of permutations(shown)) {
    let score = near.reduce((a, [i, j]) => a + weight(perm[i], perm[j]), 0);
    // Kleine Strafe für jeden Platzwechsel, damit niemand ohne Grund wandert.
    score -= perm.reduce((a, sp, i) => a + (sp === shown[i] ? 0 : 0.01), 0);
    if (score > bestScore) { bestScore = score; best = perm; }
  }
  if (seatCache.size > 200) seatCache.clear();
  seatCache.set(key, best);
  return best;
}

// ---------- Geburtstage ----------

export function birthdayToday(s: GameState, now: Date): SpeciesId | null {
  for (const [sp, [m, d]] of Object.entries(BIRTHDAYS) as [SpeciesId, [number, number]][]) {
    if (now.getMonth() + 1 === m && now.getDate() === d && regularPresent(s, sp)) return sp;
  }
  return null;
}

/** Hast du heute schon gratuliert? */
export const birthdayDone = (s: GameState, sp: SpeciesId, now: Date) => bondsOf(s).birthdays[sp] === now.getFullYear();

export function celebrateBirthday(s: GameState, sp: SpeciesId, now: Date = new Date()): number {
  if (birthdayToday(s, now) !== sp || birthdayDone(s, sp, now)) return 0;
  bondsOf(s).birthdays[sp] = now.getFullYear();
  s.cups[sp] += 15 + favorLevel(s, sp) * 4;
  const r = storyReward(s, 120);
  earn(s, r);
  return r;
}

/** Tage bis zum nächsten Geburtstag (0 = heute). */
export function daysUntilBirthday(sp: SpeciesId, now: Date): number {
  const [m, d] = BIRTHDAYS[sp];
  const today = epochDay(now);
  let next = epochDay(new Date(now.getFullYear(), m - 1, d));
  if (next < today) next = epochDay(new Date(now.getFullYear() + 1, m - 1, d));
  return next - today;
}

// ---------- Würfelrunde und Schach ----------

/** Sonntags würfeln die Stammgäste, sobald mindestens drei da sind. Gibt die Gewinnerin des Tages zurück. */
export function diceWinner(s: GameState, now: Date): SpeciesId | null {
  if (now.getDay() !== 0) return null;
  const here = (['crew', 'glorbs', 'vexari', 'lumids', 'pebbles', 'squids'] as SpeciesId[]).filter((sp) => regularPresent(s, sp));
  if (here.length < 3) return null;
  return here[dayHash(now, 31) % here.length];
}

export interface ChessView { game: number; move: number; done: boolean; winner: 'crew' | 'pebbles' | 'draw' }

/** Ada und Opa Gneis: ein Zug pro echtem Tag, nach zehn Tagen steht das Ergebnis fest, dann beginnt die nächste Partie. */
export function chessView(s: GameState, now: Date): ChessView | null {
  const start = bondsOf(s).chessStart;
  if (start === undefined || !regularPresent(s, 'crew') || !regularPresent(s, 'pebbles')) return null;
  const days = Math.max(0, epochDay(now) - start);
  const game = Math.floor(days / (CHESS_DAYS + 1)) + 1;
  const move = days % (CHESS_DAYS + 1) + 1;
  const r = hash(start * 131 + game) % 5;
  return { game, move: Math.min(move, CHESS_DAYS), done: move > CHESS_DAYS, winner: r < 2 ? 'pebbles' : r < 4 ? 'crew' : 'draw' };
}

// ---------- Quarz und Funkel im Laden ----------

/** Sitzen die beiden gerade am Fensterplatz? Nach dem ersten Blick an ungefähr jeder zweiten Stunde, an besonderen Tagen immer. */
export function coupleVisible(s: GameState, now: Date): boolean {
  const b = bondsOf(s);
  if (!regularPresent(s, 'pebbles') || !regularPresent(s, 'lumids')) return false;
  const cue = bondCue(s, now);
  if (cue?.kind === 'love') return true;
  if (b.love < 1) return false;
  if (b.weddingDay !== undefined && epochDay(now) === b.weddingDay) return true;
  return hash(epochDay(now) * 24 + now.getHours()) % 100 < 55;
}

/** Hochzeitsschmuck: am Hochzeitstag und solange die Hochzeit wartet. */
export function weddingDecor(s: GameState, now: Date): boolean {
  const b = bondsOf(s);
  if (b.weddingDay !== undefined) return epochDay(now) === b.weddingDay;
  return b.love === LOVE_WEDDING && loveReady(s, now);
}

// ---------- Spieltakt ----------

/** Meldet einmal, wenn eine neue Szene wartet. */
export function tickBonds(s: GameState, visible: boolean, events: GameEvent[], now: Date = new Date()): void {
  if (!visible) return;
  const b = bondsOf(s);
  const cue = bondCue(s, now);
  const key = cueKey(cue);
  if (cue && key !== b.notified) {
    b.notified = key;
    events.push(cue.kind === 'pair' ? { type: 'bond', pair: cue.pair } : { type: 'love', step: cue.step });
  }
}

/** Debug (?debug): nächste Szene sofort, Hochzeit und Glimmer ohne Warten auf den Kalender. */
export function debugBondNow(s: GameState): void {
  const b = bondsOf(s);
  b.nextAt = 0;
  if (b.proposalDay !== undefined) b.proposalDay -= 1;
  if (b.weddingDay !== undefined) b.weddingDay -= GLIMMER_DAYS;
}
