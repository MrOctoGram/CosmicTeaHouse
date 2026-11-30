// Ein einfacher Spieler-Bot für Simulation und Tests.
import { BUILDINGS, Recipe, BASE_IDS, TEMP_IDS, IngredientId, BuildingId } from './data';
import {
  GameState, availableUpgrades, buildingCost, buildingGain, buildingUnlocked, buyBuilding,
  buyUpgrade, click, catchStar, ingredientSlotCount, menuMultiplier, menuSlotCount, setMenuSlot, tick,
  unlockedIngredients, brew, Rng, steadyTps,
} from './engine';

export interface BotProfile {
  clicksPerSecond: number;
  catchStars: boolean;
  /** Wie oft (Sekunden) der Bot Käufe und Karte prüft */
  checkEvery: number;
}

export const ACTIVE: BotProfile = { clicksPerSecond: 4, catchStars: true, checkEvery: 5 };
export const CASUAL: BotProfile = { clicksPerSecond: 0.5, catchStars: false, checkEvery: 120 };

function allRecipes(s: GameState): Recipe[] {
  const bases = BASE_IDS;
  const temps = TEMP_IDS;
  const ings = unlockedIngredients(s);
  const combos: IngredientId[][] = [[]];
  for (const a of ings) combos.push([a]);
  if (ingredientSlotCount(s) >= 2) for (let i = 0; i < ings.length; i++) for (let j = i + 1; j < ings.length; j++) combos.push([ings[i], ings[j]]);
  const out: Recipe[] = [];
  for (const base of bases) for (const temp of temps) for (const ingredients of combos) out.push({ base, temp, ingredients });
  return out;
}

export function optimizeMenu(s: GameState): void {
  const slots = menuSlotCount(s);
  if (slots === 0) return;
  const recipes = allRecipes(s);
  for (let slot = 0; slot < slots; slot++) {
    let best: Recipe | null = s.menu[slot] ?? null;
    let bestK = menuMultiplier(s);
    for (const r of recipes) {
      setMenuSlot(s, slot, r);
      const k = menuMultiplier(s);
      if (k > bestK + 1e-9) {
        bestK = k;
        best = r;
      }
    }
    setMenuSlot(s, slot, best);
    if (best) brew(s, best);
  }
}

function bestPurchase(s: GameState): { kind: 'b' | 'u'; id: string; cost: number; pb: number } | null {
  let best: { kind: 'b' | 'u'; id: string; cost: number; pb: number } | null = null as { kind: 'b' | 'u'; id: string; cost: number; pb: number } | null;
  BUILDINGS.forEach((b, i) => {
    if (!buildingUnlocked(s, i)) return;
    const cost = buildingCost(s, b.id);
    const pb = cost / buildingGain(s, b.id);
    if (!best || pb < best.pb) best = { kind: 'b', id: b.id, cost, pb };
  });
  const tpsNow = steadyTps(s) || 1;
  for (const u of availableUpgrades(s)) {
    // Probehalber kaufen und schauen, wie viel mehr Produktion es bringt.
    s.upgrades.push(u.id);
    let gain = steadyTps(s) - tpsNow;
    s.upgrades.pop();
    if (gain <= tpsNow * 1e-6) gain = tpsNow * 0.25; // grobe Schätzung für Klick-/Karten-/Sternupgrades
    const pb = u.cost / Math.max(gain, 1e-9);
    if (!best || pb < best.pb) best = { kind: 'u', id: u.id, cost: u.cost, pb };
  }
  return best;
}

export function botStep(s: GameState, p: BotProfile, dt: number, rng: Rng, sinceCheck: { t: number; menuSig?: string }): void {
  const clicks = p.clicksPerSecond * dt;
  for (let i = 0; i < Math.floor(clicks); i++) click(s);
  if (rng() < clicks % 1) click(s);
  tick(s, dt, rng, true);
  if (p.catchStars && s.star) catchStar(s, rng);
  sinceCheck.t += dt;
  if (sinceCheck.t >= p.checkEvery) {
    sinceCheck.t = 0;
    for (let guard = 0; guard < 200; guard++) {
      const b = bestPurchase(s);
      if (!b || b.cost > s.coins) break;
      if (b.kind === 'b') buyBuilding(s, b.id as BuildingId);
      else buyUpgrade(s, b.id);
    }
    const sig = `${menuSlotCount(s)}|${unlockedIngredients(s).length}|${Math.floor(s.time / 600)}`;
    if (sig !== sinceCheck.menuSig) {
      sinceCheck.menuSig = sig;
      optimizeMenu(s);
    }
  }
}

export function seededRng(seed = 42): Rng {
  let x = seed >>> 0;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
}
