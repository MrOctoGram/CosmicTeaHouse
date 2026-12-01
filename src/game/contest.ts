// v1.20 Teepokal der Galaxis: acht Runden gegen Silvio Samowar vom Teehaus „Silberdampf“.
// Reine Logik ohne Texte. Die Wertung ist fest berechnet (kein Zufall), damit Nochmal-Antreten ein Rätsel bleibt.
// Achtung: engine.ts importiert diese Datei; Werte aus engine.ts nur innerhalb von Funktionen benutzen.
import type { Dough, GameState, Rng } from './engine';
import {
  decorRating, hasArrived, isBestPair, jarFor, lifetimeTotal, marksForLifetime, matchScore, pourAccuracy,
  recipeAromas, regularPresent, steadyTps, earn,
} from './engine';
import { AROMA_IDS, Aroma, SIGNATURES, SPECIES, SignatureDef, SpeciesId, TEMP_IDS, Temp } from './data';
import { cellarStage } from './cellar';
import { SEA_ITEMS } from './pantry';

export type RuleId = 'debut' | 'pure' | 'glass' | 'cookie' | 'vintage' | 'secret' | 'fresh' | 'master';
export type Judge = SpeciesId | 'all';

export interface Theme { temp?: Temp; aromas: Aroma[]; judge: Judge; rule: RuleId; silvio: number }
export interface RoundDef extends Theme {
  id: string;
  /** Freischaltung: Reisemarken des Lebensverdiensts, verdiente Münzen im Durchlauf, bekannte Signaturtees. */
  unlock: { marks?: number; earned?: number; sigs?: number };
  /** Was Silvio einreicht (nur für Texte und das Bild seiner Tasse). */
  silvioSig: string;
}

export const ROUNDS: RoundDef[] = [
  { id: 'debut', aromas: ['sweet'], judge: 'crew', rule: 'debut', silvio: 16, unlock: { sigs: 2 }, silvioSig: 'honey_white' },
  { id: 'fire', temp: 'boiling', aromas: [], judge: 'vexari', rule: 'pure', silvio: 18, unlock: { earned: 3_000_000 }, silvioSig: 'amber_broth' },
  { id: 'ice', temp: 'iced', aromas: ['cosmic'], judge: 'squids', rule: 'glass', silvio: 21, unlock: { marks: 10 }, silvioSig: 'comet_clear' },
  { id: 'duet', aromas: ['sweet'], judge: 'glorbs', rule: 'cookie', silvio: 24, unlock: { marks: 25 }, silvioSig: 'glorb_jelly' },
  { id: 'vintage', temp: 'hot', aromas: ['floral'], judge: 'lumids', rule: 'vintage', silvio: 24, unlock: { marks: 50 }, silvioSig: 'aurora_white' },
  { id: 'sea', aromas: ['mineral'], judge: 'pebbles', rule: 'secret', silvio: 25, unlock: { marks: 120 }, silvioSig: 'cave_dawn' },
  { id: 'fresh', aromas: ['spicy'], judge: 'vexari', rule: 'fresh', silvio: 26, unlock: { marks: 400 }, silvioSig: 'merchant_luck' },
  { id: 'final', aromas: ['cosmic'], judge: 'all', rule: 'master', silvio: 27, unlock: { marks: 1200 }, silvioSig: 'photon_glow' },
];
/** Stammtisch im Finale: so viele Daumen (Passung ab 50 %) geben volle Geschmackspunkte. */
export const THUMBS_FULL = 4;
export const THUMB_AT = 0.5;
export const ROUND_COUNT = ROUNDS.length;
/** Abstand der Teeabende nach dem Finale (Spielzeit). */
export const EVENING_EVERY = 45 * 60;
export const TIER_SILVER = 25;
export const TIER_GOLD = 28;
/** Pokalglanz: je gewonnener Runde, und zusätzlich je Gold-Pokal. */
export const GLOW_WIN = 0.02;
export const GLOW_GOLD = 0.01;

export interface Evening extends Theme { at: number }
export interface ContestState {
  /** Beste Punktzahl je gewonnener Runde (Index als Schlüssel). */
  won: Record<number, number>;
  /** Beste Punktzahl je Runde (auch verloren). */
  best: Record<number, number>;
  tries: Record<number, number>;
  /** Eingereichter Signaturtee je gewonnener Runde (für die Regel „Neuheit“). */
  entries: Record<number, string>;
  /** Höchste Runde, für die schon ein Plakat angekündigt wurde (Anzahl). */
  announced: number;
  /** Runden, für die es schon einen Trostpreis gab. */
  consoled: number[];
  evening: Evening | null;
  eveningAt: number;
  evenings: number;
  /** Mindestens einmal volle 30 Punkte. */
  perfect?: boolean;
}

export const newContest = (): ContestState => ({ won: {}, best: {}, tries: {}, entries: {}, announced: 0, consoled: [], evening: null, eveningAt: 0, evenings: 0 });

export function migrateContest(raw: Partial<ContestState> | undefined): ContestState {
  const b = newContest();
  if (!raw) return b;
  return {
    ...b, ...raw,
    won: { ...(raw.won ?? {}) }, best: { ...(raw.best ?? {}) }, tries: { ...(raw.tries ?? {}) }, entries: { ...(raw.entries ?? {}) },
    consoled: [...(raw.consoled ?? [])], evening: raw.evening ? { ...raw.evening, aromas: [...raw.evening.aromas] } : null,
  };
}

export const roundWon = (s: GameState, i: number) => s.contest.won[i] !== undefined;
export const wonCount = (s: GameState) => ROUNDS.filter((_, i) => roundWon(s, i)).length;
export function tierFor(score: number): 1 | 2 | 3 { return score >= TIER_GOLD ? 3 : score >= TIER_SILVER ? 2 : 1; }
export const roundTier = (s: GameState, i: number): 0 | 1 | 2 | 3 => (roundWon(s, i) ? tierFor(s.contest.won[i]) : 0);
export const goldCount = (s: GameState) => ROUNDS.filter((_, i) => roundTier(s, i) === 3).length;
export const contestDone = (s: GameState) => wonCount(s) >= ROUND_COUNT;

export function contestMultiplier(s: GameState): number {
  if (!s.contest) return 1;
  return 1 + GLOW_WIN * wonCount(s) + GLOW_GOLD * goldCount(s);
}

/** Signaturtees, die man einreichen kann: entdeckt oder schon einmal angerichtet (überlebt Reisen). */
export function eligibleSigs(s: GameState): SignatureDef[] {
  return SIGNATURES.filter((sg) => s.discovered.includes(sg.id) || !!s.decor[sg.id]);
}


/** Bedingungen ohne Vorgänger (für die Anzeige, was noch fehlt). */
export function roundReqMet(s: GameState, i: number): boolean {
  const r = ROUNDS[i];
  const u = r.unlock;
  if (u.sigs !== undefined && (!hasArrived(s, 'glorbs') || eligibleSigs(s).length < u.sigs)) return false;
  if (u.earned !== undefined && s.totalEarned < u.earned && !roundWon(s, i)) return false;
  if (u.marks !== undefined && marksForLifetime(lifetimeTotal(s), s) < u.marks) return false;
  if (r.judge === 'all') return SPECIES.every((x) => hasArrived(s, x.id)) || roundWon(s, i);
  return hasArrived(s, r.judge) || roundWon(s, i);
}

/** Ist die Runde spielbar? Vorgänger gewonnen und Bedingungen erfüllt (gewonnene Runden bleiben offen). */
export function roundOpen(s: GameState, i: number): boolean {
  if (i < 0 || i >= ROUND_COUNT) return false;
  if (roundWon(s, i)) return true;
  if (i > 0 && !roundWon(s, i - 1)) return false;
  return roundReqMet(s, i);
}

/** Die nächste noch nicht gewonnene Runde (oder -1, wenn alle gewonnen). */
export function currentRound(s: GameState): number {
  return ROUNDS.findIndex((_, i) => !roundWon(s, i));
}

/** Wartet ein Plakat (offene, noch nicht gewonnene Runde oder ein Teeabend)? */
export function contestWaiting(s: GameState): boolean {
  const c = currentRound(s);
  if (c >= 0) return roundOpen(s, c);
  return !!s.contest.evening;
}

export interface Entry { sig: string; pour: number; cookie?: Dough | null; secret?: boolean }
export type PartId = 'temp' | 'aroma' | 'pour' | 'taste' | 'home' | 'decor' | 'stars' | 'cookie' | 'rule';
export interface Part { id: PartId; pts: number; max: number }
export interface Card { judge: 'critic' | 'guest' | 'crowd'; parts: Part[]; total: number }
export interface Score { cards: Card[]; total: number; rule: boolean }

const seaCount = (s: GameState) => SEA_ITEMS.reduce((a, it) => a + (s.pantry.items[it] ?? 0), 0);

/** Ist die Sonderregel erfüllt? (ohne Ausgießen; `round` = Index oder -1 für einen Teeabend) */
export function ruleMet(s: GameState, theme: Theme, round: number, e: Omit<Entry, 'pour'>, now: number): boolean {
  const sig = SIGNATURES.find((x) => x.id === e.sig);
  if (!sig) return false;
  const decor = s.decor[sig.id];
  const cookie = cookiePts(s, sig, e.cookie);
  switch (theme.rule) {
    case 'debut': return true;
    case 'pure': return sig.ingredients.length === 1;
    case 'glass': return decor?.kind === 'glass';
    case 'cookie': return cookie > 0;
    case 'vintage': return s.cellar.slots.some((x) => x && x.sig === sig.id && cellarStage(x, now) >= 1) || (s.cellar.best[sig.id] ?? 0) >= 1;
    case 'secret': return !!e.secret && seaCount(s) > 0;
    case 'fresh': return !Object.entries(s.contest.entries).some(([k, v]) => Number(k) !== round && v === sig.id);
    case 'master': return !!decor && decorRating(sig.id, decor).stars >= 3 && cookie > 0;
  }
}

function cookiePts(s: GameState, sig: SignatureDef, d: Dough | null | undefined): number {
  if (!d || !jarFor(s, d)) return 0;
  return isBestPair(sig, d) ? 2 : 1;
}

/** Wertung einer Einreichung: drei Karten zu je höchstens 10 Punkten. */
export function scoreEntry(s: GameState, theme: Theme, round: number, e: Entry, now: number): Score {
  const sig = SIGNATURES.find((x) => x.id === e.sig);
  if (!sig) return { cards: [], total: 0, rule: false };
  const rule = ruleMet(s, theme, round, e, now);
  const r1 = rule ? 1 : 0;
  const aromas = recipeAromas(sig);
  const temp = !theme.temp || sig.temp === theme.temp ? 3 : 0;
  const aroma = theme.aromas.length ? Math.round((3 * theme.aromas.filter((a) => aromas.includes(a)).length) / theme.aromas.length) : 3;
  const pour = Math.round(3 * pourAccuracy(e.pour));
  const critic: Card = { judge: 'critic', parts: [{ id: 'temp', pts: temp, max: 3 }, { id: 'aroma', pts: aroma, max: 3 }, { id: 'pour', pts: pour, max: 3 }, { id: 'rule', pts: r1, max: 1 }], total: 0 };
  let taste: number;
  if (theme.judge === 'all') {
    const ups = SPECIES.filter((x) => hasArrived(s, x.id) && matchScore(sig, x.id) >= THUMB_AT).length;
    taste = Math.round(7 * Math.min(1, ups / THUMBS_FULL));
  } else taste = Math.round(7 * matchScore(sig, theme.judge));
  const home = theme.judge === 'all' ? (regularPresent(s, sig.species) ? 2 : 0) : sig.species === theme.judge ? 2 : 0;
  const guest: Card = { judge: 'guest', parts: [{ id: 'taste', pts: taste, max: 7 }, { id: 'home', pts: home, max: 2 }, { id: 'rule', pts: r1, max: 1 }], total: 0 };
  const decor = s.decor[sig.id];
  const rating = decor ? decorRating(sig.id, decor) : null;
  const pres = rating ? Math.round(6 * (0.5 * rating.match + 0.5 * rating.care)) : 0;
  const crowd: Card = { judge: 'crowd', parts: [{ id: 'decor', pts: pres, max: 6 }, { id: 'stars', pts: rating && rating.stars >= 3 ? 1 : 0, max: 1 }, { id: 'cookie', pts: cookiePts(s, sig, e.cookie), max: 2 }, { id: 'rule', pts: r1, max: 1 }], total: 0 };
  const cards = [critic, guest, crowd];
  for (const c of cards) c.total = Math.min(10, c.parts.reduce((a, p) => a + p.pts, 0));
  return { cards, total: cards.reduce((a, c) => a + c.total, 0), rule };
}

/** Silvios drei Karten (für die Show): seine Punkte, ungefähr gleich verteilt. */
export function silvioCards(total: number): number[] {
  const a = Math.round(total / 3);
  const b = Math.round((total - a) / 2);
  return [Math.min(10, b), Math.min(10, a), Math.min(10, total - a - b)];
}

export interface ContestResult {
  score: Score; silvio: number; win: boolean; first: boolean; tier: 0 | 1 | 2 | 3; prevTier: 0 | 1 | 2 | 3;
  coins: number; consolation: boolean; usedSecret: boolean;
}

const reward = (s: GameState, seconds: number) => Math.max(500, steadyTps(s) * seconds);

/** Eine Einreichung abgeben (Runde `round`, oder -1 für den aktuellen Teeabend). */
export function submitEntry(s: GameState, round: number, e: Entry, now: number): ContestResult | null {
  const theme: Theme | null = round >= 0 ? (roundOpen(s, round) ? ROUNDS[round] : null) : s.contest.evening;
  if (!theme || !eligibleSigs(s).some((x) => x.id === e.sig)) return null;
  const score = scoreEntry(s, theme, round, e, now);
  // Die Geheimzutat wird nur verbraucht, wenn sie wirklich benutzt wurde.
  let usedSecret = false;
  if (theme.rule === 'secret' && e.secret && score.rule) {
    const it = SEA_ITEMS.find((x) => (s.pantry.items[x] ?? 0) > 0);
    if (it) { s.pantry.items[it] -= 1; usedSecret = true; }
  }
  const c = s.contest;
  const win = score.total >= theme.silvio;
  if (score.total >= 30) c.perfect = true;
  let coins = 0;
  let first = false;
  let consolation = false;
  let tier: 0 | 1 | 2 | 3 = 0;
  let prevTier: 0 | 1 | 2 | 3 = 0;
  if (round < 0) {
    if (win) {
      coins = reward(s, 180);
      c.evenings += 1;
      c.evening = null;
      c.eveningAt = s.time + EVENING_EVERY;
    }
  } else {
    c.tries[round] = (c.tries[round] ?? 0) + 1;
    c.best[round] = Math.max(c.best[round] ?? 0, score.total);
    prevTier = roundTier(s, round);
    if (win) {
      first = !roundWon(s, round);
      if (first || score.total > c.won[round]) {
        c.won[round] = Math.max(c.won[round] ?? 0, score.total);
        c.entries[round] = e.sig;
      }
      tier = roundTier(s, round);
      if (first) coins = reward(s, 600);
      else if (tier > prevTier) coins = reward(s, 180 * (tier - prevTier));
      if (first && round === ROUND_COUNT - 1) c.eveningAt = s.time + EVENING_EVERY;
    } else if (!c.consoled.includes(round) && !roundWon(s, round)) {
      c.consoled.push(round);
      coins = reward(s, 60);
      consolation = true;
    }
  }
  if (coins > 0) earn(s, coins);
  return { score, silvio: theme.silvio, win, first, tier, prevTier, coins, consolation, usedSecret };
}

const RULE_POOL: RuleId[] = ['debut', 'pure', 'glass', 'cookie'];

/** Teeabend nach dem Finale: zufälliges Thema mit einem anwesenden Gastjuror. */
export function makeEvening(s: GameState, rng: Rng): Evening {
  const sps = SPECIES.filter((x) => hasArrived(s, x.id)).map((x) => x.id);
  const judge = sps[Math.floor(rng() * sps.length)] ?? 'crew';
  const temp = rng() < 0.6 ? TEMP_IDS[Math.floor(rng() * TEMP_IDS.length)] : undefined;
  const aromas: Aroma[] = [AROMA_IDS[Math.floor(rng() * AROMA_IDS.length)]];
  // Nur Themen, die mit einem bekannten Tee überhaupt erreichbar sind.
  const sigs = eligibleSigs(s);
  const fits = sigs.some((sg) => (!temp || sg.temp === temp) && recipeAromas(sg).includes(aromas[0]));
  const rule = RULE_POOL[Math.floor(rng() * RULE_POOL.length)];
  return { temp: fits ? temp : undefined, aromas, judge, rule, silvio: 23 + Math.floor(rng() * 4), at: s.time };
}

/** Im Spieltakt: neue Plakate melden und Teeabende ansetzen. Gibt neu angekündigte Runden zurück (-1 = Teeabend). */
export function tickContest(s: GameState, rng: Rng, visible: boolean): number[] {
  const c = s.contest;
  const out: number[] = [];
  const cur = currentRound(s);
  if (cur >= 0 && cur >= c.announced && roundOpen(s, cur)) {
    c.announced = cur + 1;
    out.push(cur);
  }
  if (cur < 0 && !c.evening && visible && s.time >= c.eveningAt && eligibleSigs(s).length > 0) {
    c.evening = makeEvening(s, rng);
    out.push(-1);
  }
  return out;
}
