// v1.15 Talentbaum: drei Bäume (Teehaus, Minispiele, Piratenabwehr).
// Punkte verdient man im jeweiligen Bereich durch Spielen. Sie gehen nie verloren (auch nicht bei der Sternenreise),
// und Talente lassen sich jederzeit kostenlos neu verteilen. Nichts davon ist käuflich.
import type { GameState, MasteryGame } from './engine';
// Nur Funktionen aus engine (zur Laufzeit), keine Konstanten: engine importiert diese Datei ebenfalls.
import { masteryLevel } from './engine';

const GAMES: MasteryGame[] = ['garden', 'cups', 'weeds'];

export type TalentTree = 'shop' | 'games' | 'pirates';
export const TALENT_TREES: TalentTree[] = ['shop', 'games', 'pirates'];

export type TalentId =
  | 'steep' | 'warmHands' | 'regularsJoy' | 'longBrew' | 'grandTeahouse'
  | 'mgReward' | 'mgXp' | 'mgCooldown' | 'mgMaster'
  | 'pLeaves' | 'pShield' | 'pDiscount' | 'pBounty' | 'pVeteran';

export interface TalentDef {
  id: TalentId;
  tree: TalentTree;
  /** Reihe im Baum (0, 1, 2). Höhere Reihen brauchen schon verteilte Punkte in diesem Baum. */
  tier: number;
  max: number;
  /** Punkte je Stufe. */
  cost: number;
  /** Wirkung je Stufe (für Anzeige und Berechnung). */
  step: number;
}

/** Wie viele Punkte in einem Baum schon verteilt sein müssen, bevor eine Reihe aufgeht. */
export const TIER_NEED = [0, 4, 9];

export const TALENTS: TalentDef[] = [
  { id: 'steep', tree: 'shop', tier: 0, max: 5, cost: 1, step: 0.02 },
  { id: 'warmHands', tree: 'shop', tier: 0, max: 5, cost: 1, step: 0.1 },
  { id: 'regularsJoy', tree: 'shop', tier: 1, max: 3, cost: 1, step: 0.1 },
  { id: 'longBrew', tree: 'shop', tier: 1, max: 3, cost: 1, step: 0.1 },
  { id: 'grandTeahouse', tree: 'shop', tier: 2, max: 3, cost: 2, step: 0.05 },
  { id: 'mgReward', tree: 'games', tier: 0, max: 5, cost: 1, step: 0.05 },
  { id: 'mgXp', tree: 'games', tier: 0, max: 3, cost: 1, step: 0.1 },
  { id: 'mgCooldown', tree: 'games', tier: 1, max: 4, cost: 1, step: 0.04 },
  { id: 'mgMaster', tree: 'games', tier: 2, max: 2, cost: 2, step: 0.1 },
  { id: 'pLeaves', tree: 'pirates', tier: 0, max: 3, cost: 1, step: 15 },
  { id: 'pShield', tree: 'pirates', tier: 0, max: 2, cost: 1, step: 1 },
  { id: 'pDiscount', tree: 'pirates', tier: 1, max: 3, cost: 1, step: 0.05 },
  { id: 'pBounty', tree: 'pirates', tier: 1, max: 3, cost: 1, step: 0.1 },
  { id: 'pVeteran', tree: 'pirates', tier: 2, max: 2, cost: 2, step: 0.05 },
];
export const talentDef = (id: TalentId) => TALENTS.find((t) => t.id === id)!;

export interface TalentState {
  ranks: Partial<Record<TalentId, number>>;
  /** Höchster je erreichter Stand jeder Punktequelle (damit nichts verloren geht). */
  peak: Record<string, number>;
}
export function newTalents(): TalentState { return { ranks: {}, peak: {} }; }

// ---------- Punktequellen ----------

export interface TalentSource { id: string; tree: TalentTree; max: number; value: (s: GameState) => number; progress: (s: GameState) => { have: number; next: number | null } }

const cap = (n: number, max: number) => Math.max(0, Math.min(max, Math.floor(n)));
/** Stufen-Quelle: alle `per` Einheiten ein Punkt. */
function every(id: string, tree: TalentTree, per: number, max: number, raw: (s: GameState) => number): TalentSource {
  return {
    id, tree, max,
    value: (s) => cap(raw(s) / per, max),
    progress: (s) => { const have = raw(s); const pts = cap(have / per, max); return { have: Math.floor(have), next: pts >= max ? null : (pts + 1) * per }; },
  };
}
const lifetime = (s: GameState) => (s.journey?.lifetimeEarned ?? 0) + s.totalEarned;

export const TALENT_SOURCES: TalentSource[] = [
  {
    // Ab 10 000 verdienten Münzen (über alle Reisen) ein Punkt je Zehnerpotenz.
    id: 'earned', tree: 'shop', max: 12,
    value: (s) => cap(Math.log10(Math.max(1, lifetime(s))) - 3, 12),
    progress: (s) => { const pts = cap(Math.log10(Math.max(1, lifetime(s))) - 3, 12); return { have: lifetime(s), next: pts >= 12 ? null : 10 ** (pts + 4) }; },
  },
  every('achievements', 'shop', 4, 10, (s) => s.achievements.length),
  every('guests', 'shop', 1, 8, (s) => Object.keys(s.arrived ?? {}).length),
  every('orders', 'shop', 10, 6, (s) => s.orders?.served ?? 0),
  every('recipes', 'shop', 6, 6, (s) => s.discovered.length),
  ...GAMES.map((g) => every(`mastery-${g}`, 'games', 1, 5, (s) => masteryLevel(s, g))),
  every('fishing', 'games', 4, 5, (s) => s.fishing?.rounds ?? 0),
  every('bakery', 'games', 4, 5, (s) => s.bakery?.rounds ?? 0),
  every('missions', 'pirates', 1, 5, (s) => s.pirates?.mission ?? 0),
  every('pirateWins', 'pirates', 3, 5, (s) => s.pirates?.wins ?? 0),
  every('endless', 'pirates', 5, 4, (s) => s.pirates?.endless ?? 0),
];

/** Bestwerte der Quellen nachziehen. Gibt die Bäume zurück, in denen neue Punkte dazugekommen sind. */
export function syncTalents(s: GameState): TalentTree[] {
  if (!s.talents) s.talents = newTalents();
  const before = TALENT_TREES.map((t) => talentPoints(s, t));
  const peak = { ...s.talents.peak };
  let changed = false;
  for (const src of TALENT_SOURCES) {
    const v = src.value(s);
    if (v > (peak[src.id] ?? 0)) { peak[src.id] = v; changed = true; }
  }
  if (!changed) return [];
  s.talents = { ...s.talents, peak };
  return TALENT_TREES.filter((t, i) => talentPoints(s, t) > before[i]);
}

export function talentPoints(s: GameState, tree: TalentTree): number {
  const peak = s.talents?.peak ?? {};
  return TALENT_SOURCES.filter((x) => x.tree === tree).reduce((a, x) => a + Math.min(x.max, peak[x.id] ?? 0), 0);
}
export function talentSpent(s: GameState, tree: TalentTree): number {
  return TALENTS.filter((t) => t.tree === tree).reduce((a, t) => a + talentRank(s, t.id) * t.cost, 0);
}
export function talentFree(s: GameState, tree: TalentTree): number { return talentPoints(s, tree) - talentSpent(s, tree); }
export function talentMaxPoints(tree: TalentTree): number { return TALENT_SOURCES.filter((x) => x.tree === tree).reduce((a, x) => a + x.max, 0); }
export function talentRank(s: GameState, id: TalentId): number {
  const r = s.talents?.ranks?.[id] ?? 0;
  return Math.max(0, Math.min(talentDef(id).max, r));
}
export function tierOpen(s: GameState, tree: TalentTree, tier: number): boolean { return talentSpent(s, tree) >= TIER_NEED[tier]; }

export function canLearn(s: GameState, id: TalentId): boolean {
  const d = talentDef(id);
  return talentRank(s, id) < d.max && tierOpen(s, d.tree, d.tier) && talentFree(s, d.tree) >= d.cost;
}
export function learnTalent(s: GameState, id: TalentId): boolean {
  if (!canLearn(s, id)) return false;
  s.talents = { ...s.talents, ranks: { ...s.talents.ranks, [id]: talentRank(s, id) + 1 } };
  return true;
}
/** Alle Punkte eines Baums zurück, kostenlos. */
export function resetTalents(s: GameState, tree: TalentTree): void {
  const ranks = { ...s.talents.ranks };
  for (const t of TALENTS) if (t.tree === tree) delete ranks[t.id];
  s.talents = { ...s.talents, ranks };
}

// ---------- Wirkungen ----------

const r = (s: GameState, id: TalentId) => talentRank(s, id) * talentDef(id).step;
export const talentProdMult = (s: GameState) => 1 + r(s, 'steep') + r(s, 'grandTeahouse');
export const talentClickMult = (s: GameState) => 1 + r(s, 'warmHands');
export const talentOrderMult = (s: GameState) => 1 + r(s, 'regularsJoy');
export const talentBuffTime = (s: GameState) => r(s, 'longBrew');
export const talentMinigameMult = (s: GameState) => (1 + r(s, 'mgReward')) * (1 + r(s, 'mgMaster'));
export const talentMasteryXp = (s: GameState) => 1 + r(s, 'mgXp');
export const talentCooldownMult = (s: GameState) => 1 - r(s, 'mgCooldown');
export const talentPirateCoins = (s: GameState) => 1 + r(s, 'pBounty');
/** Für die Piraten-Simulation. */
export function pirateTalents(s: GameState) {
  return { leaves: r(s, 'pLeaves'), shields: r(s, 'pShield'), discount: r(s, 'pDiscount'), dmg: r(s, 'pVeteran') };
}
