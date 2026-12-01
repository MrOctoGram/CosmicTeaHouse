// v1.20 Das Große Fest: Einladungen im letzten Viertel, das Fest selbst, der Neue Aufguss (New Game+)
// und Krümels Lehrjahr. Reine Logik ohne Texte.
// Achtung: engine.ts importiert diese Datei; Werte aus engine.ts nur innerhalb von Funktionen benutzen.
import type { GameEvent, GameState } from './engine';
import { GRAND_GOAL_MARKS, embark, lifetimeTotal, marksForLifetime, newJourney } from './engine';

/** Wer eine Einladung bekommt: die sechs Stammgäste, die Käpt’n, ihr Schiffsjunge und der Teekritiker. */
export type InviteId = 'crew' | 'glorbs' | 'vexari' | 'lumids' | 'pebbles' | 'squids' | 'bitter' | 'kruemel' | 'critic';
export type InviteMetric = 'none' | 'fish' | 'bake' | 'orders' | 'stars' | 'garden' | 'pirates' | 'cups' | 'critic';
export interface InviteDef { id: InviteId; metric: InviteMetric; n: number }
/** Reihenfolge = Reihenfolge der Karten und der Ankunft beim Fest. */
export const INVITES: InviteDef[] = [
  { id: 'crew', metric: 'none', n: 0 },
  { id: 'glorbs', metric: 'bake', n: 12 },
  { id: 'vexari', metric: 'orders', n: 4 },
  { id: 'lumids', metric: 'stars', n: 5 },
  { id: 'pebbles', metric: 'garden', n: 1 },
  { id: 'squids', metric: 'fish', n: 5 },
  { id: 'bitter', metric: 'pirates', n: 1 },
  { id: 'kruemel', metric: 'cups', n: 1 },
  { id: 'critic', metric: 'critic', n: 1 },
];
export const inviteDef = (id: InviteId) => INVITES.find((i) => i.id === id)!;

/** Ab so vielen erreichbaren Reisemarken schlägt Ada das Fest vor (Hälfte des Wegs). */
export const INVITE_MARKS = 1000;
/** Jedes gefeierte Fest gibt dauerhaft so viel mehr Produktion (multiplikativ). */
export const STEEP_BONUS = 4;

export interface FestState {
  /** Die Einladungen wurden verteilt. */
  opened: boolean;
  invites: Partial<Record<InviteId, { base: number; done?: boolean }>>;
  /** Wie viele Feste gefeiert wurden. */
  celebrated: number;
  /** Der wievielte Aufguss gerade läuft (1 = erster Durchlauf). */
  aufguss: number;
  /** Eigene Trinksprüche je Fest (0/1). */
  toasts: number[];
  /** Datum (ms) des Festfotos je Fest. */
  photos: number[];
  /** Kapitel aus Krümels Lehrjahr, die schon gelesen wurden. */
  kruemel: number;
  kruemelChoices: number[];
  /** Höchstes Kapitel, für das schon ein Hinweis kam (-1 = keins). */
  kruemelTold: number;
  /** Reisen zu Beginn des aktuellen Aufgusses (für Krümels zweites Kapitel). */
  steepStart: number;
  /** Der Abspann wurde einmal ganz gesehen. */
  credits: boolean;
}

export function newFest(): FestState {
  return { opened: false, invites: {}, celebrated: 0, aufguss: 1, toasts: [], photos: [], kruemel: 0, kruemelChoices: [], kruemelTold: -1, steepStart: 0, credits: false };
}

export function migrateFest(raw: Partial<FestState> | undefined): FestState {
  const b = newFest();
  if (!raw) return b;
  return {
    ...b, ...raw,
    invites: Object.fromEntries(Object.entries(raw.invites ?? {}).map(([k, v]) => [k, { ...v }])),
    toasts: [...(raw.toasts ?? [])],
    photos: [...(raw.photos ?? [])],
    kruemelChoices: [...(raw.kruemelChoices ?? [])],
  };
}

export const reachMarks = (s: GameState) => marksForLifetime(lifetimeTotal(s), s);

function inviteMetric(s: GameState, m: InviteMetric): number {
  switch (m) {
    case 'none': return 0;
    case 'fish': return Object.values(s.fishing.caught).reduce((a, c) => a + (c?.n ?? 0), 0);
    case 'bake': return s.bakery.total;
    case 'orders': return s.orders.served;
    case 'stars': return s.starsCaught;
    case 'garden': return s.garden.rounds;
    // Piratenalarm aus: Die Käpt’n schickt stattdessen eine Sternschnuppe vorbei.
    case 'pirates': return s.pirates.off ? s.starsCaught : s.pirates.wins;
    case 'cups': return s.cupsGame.rounds;
    case 'critic': return s.criticStars;
  }
}

export function inviteProgress(s: GameState, id: InviteId): number {
  const d = inviteDef(id);
  const e = s.fest.invites[id];
  if (!e) return 0;
  if (e.done) return d.n;
  return Math.max(0, Math.min(d.n, inviteMetric(s, d.metric) - e.base));
}
export const inviteDone = (s: GameState, id: InviteId) => !!s.fest.invites[id]?.done;
export const invitesDone = (s: GameState) => INVITES.filter((i) => inviteDone(s, i.id)).length;

/** Einladungen verteilen (einmal, im ersten Aufguss). */
export function openInvites(s: GameState): void {
  if (s.fest.opened) return;
  const invites: FestState['invites'] = {};
  for (const d of INVITES) invites[d.id] = { base: inviteMetric(s, d.metric), done: d.metric === 'none' };
  s.fest = { ...s.fest, opened: true, invites };
}

/** Piratenalarm umgeschaltet: Der Zähler der Käpt’n beginnt zur neuen Aufgabe neu. */
export function rebaseBitter(s: GameState): void {
  const e = s.fest.invites.bitter;
  if (e && !e.done) s.fest.invites.bitter = { base: inviteMetric(s, 'pirates') };
}

/** Bereit zum Feiern: das Ziel ist erreicht und das Fest dieses Aufgusses steht noch aus. */
export function festReady(s: GameState): boolean {
  return s.journey.finale && s.fest.celebrated < s.fest.aufguss;
}

/** Jede Sekunde: Einladungen öffnen und abhaken, Krümels Kapitel melden. */
export function tickFest(s: GameState, events: GameEvent[]): void {
  const f = s.fest;
  if (!f.opened && f.celebrated === 0 && (reachMarks(s) >= INVITE_MARKS || s.journey.finale)) {
    openInvites(s);
    events.push({ type: 'festInvites' });
  }
  if (s.fest.opened) {
    for (const d of INVITES) {
      const e = s.fest.invites[d.id];
      if (!e || e.done) continue;
      if (inviteMetric(s, d.metric) - e.base >= d.n) {
        s.fest.invites[d.id] = { ...e, done: true };
        events.push({ type: 'inviteDone', id: d.id });
      }
    }
  }
  if (kruemelReady(s) && s.fest.kruemelTold < s.fest.kruemel) {
    s.fest = { ...s.fest, kruemelTold: s.fest.kruemel };
    events.push({ type: 'kruemelReady', chapter: s.fest.kruemel });
  }
}

/** Das Fest ist gefeiert: Trinkspruch und Foto merken. */
export function celebrateFest(s: GameState, toast: number, now = Date.now()): boolean {
  if (!festReady(s)) return false;
  s.fest = { ...s.fest, celebrated: s.fest.aufguss, toasts: [...s.fest.toasts, toast], photos: [...s.fest.photos, now] };
  return true;
}

export function markCredits(s: GameState): void {
  s.fest = { ...s.fest, credits: true };
}

/** Dauerbonus aus allen gefeierten Festen. */
export function steepMultiplier(s: GameState): number {
  return 1 + STEEP_BONUS * (s.fest?.celebrated ?? 0);
}

export const steepAvailable = (s: GameState) => s.fest.celebrated >= s.fest.aufguss;

/**
 * Neuer Aufguss: eine große Reise nach Hause, bei der auch Reisemarken, Lebensverdienst und Teeschatz neu beginnen.
 * Tagebuch, Talente, Sammlungen, besuchte Sektoren und alle Kosmetik bleiben.
 */
export function newSteep(s: GameState): GameState | null {
  if (!steepAvailable(s)) return null;
  const n = embark(s, 'home', true);
  if (!n) return null;
  const j = newJourney();
  n.journey = {
    ...n.journey,
    marks: 0, marksTotal: 0, lifetimeEarned: 0, treasure: 0, finale: false, sector: 'home',
    count: n.journey.count, perks: [...s.journey.perks], visited: [...s.journey.visited], keep: { ...s.journey.keep }, auto: { ...s.journey.auto }, unlocked: n.journey.unlocked ?? j.unlocked,
  };
  n.fest = { ...migrateFest(s.fest), aufguss: s.fest.aufguss + 1, steepStart: n.journey.count };
  return n;
}

// ---------- Krümels Lehrjahr (ab dem 2. Aufguss) ----------

export const KRUEMEL_CHAPTERS = 6;
/** Wann ein Kapitel bereit ist (Index = Kapitel). Das letzte gehört zum zweiten Fest. */
const KRUEMEL_REQ: ((s: GameState) => boolean)[] = [
  () => true,
  (s) => s.journey.count > s.fest.steepStart,
  (s) => reachMarks(s) >= 100,
  (s) => reachMarks(s) >= 400,
  (s) => reachMarks(s) >= 1000,
  (s) => s.fest.celebrated >= 2,
];
export type KruemelHint = 'journey' | 'marks100' | 'marks400' | 'marks1000' | 'fest';
const KRUEMEL_HINT: (KruemelHint | null)[] = [null, 'journey', 'marks100', 'marks400', 'marks1000', 'fest'];

export function kruemelReady(s: GameState): boolean {
  const f = s.fest;
  return f.aufguss >= 2 && f.kruemel < KRUEMEL_CHAPTERS && KRUEMEL_REQ[f.kruemel](s);
}
export function kruemelHint(s: GameState): KruemelHint | null {
  return s.fest.kruemel < KRUEMEL_CHAPTERS ? KRUEMEL_HINT[s.fest.kruemel] : null;
}
export function finishKruemel(s: GameState, ch: number, choice: number): boolean {
  if (ch !== s.fest.kruemel || !kruemelReady(s)) return false;
  const c = [...s.fest.kruemelChoices];
  c[ch] = choice;
  s.fest = { ...s.fest, kruemel: ch + 1, kruemelChoices: c };
  return true;
}

/** Fortschritt zum Großen Teehaus (0..1). */
export const grandProgress = (s: GameState) => Math.min(1, reachMarks(s) / GRAND_GOAL_MARKS);
