// Ein einfacher Spieler-Bot für Simulation und Tests.
import { BUILDINGS, Recipe, BASE_IDS, TEMP_IDS, IngredientId, BuildingId } from './data';
import {
  GameState, availableUpgrades, buildingCost, buildingGain, buildingUnlocked, buyBuilding,
  buyUpgrade, click, catchStar, ingredientSlotCount, menuMultiplier, menuSlotCount, setMenuSlot, tick,
  unlockedIngredients, brew, Rng, steadyTps, PERKS, perkOpen, buyPerk, journeyMarks, journeyAvailable, SECTORS, embark, buyTreasure, buildHouse,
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
    // Teehaus ausbauen, sobald es geht (feste Kosten, dauerhaft +5 % je Stufe bis zur nächsten Reise).
    for (let g = 0; g < 10 && buildHouse(s); g++);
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

// ---------- v1.6: Reisen im Bot ----------

/** Kauft Tagebuch-Einträge (günstigste zuerst) und entscheidet, ob es Zeit zum Aufbrechen ist. */
export function journeyBotStep(s: GameState, runSeconds: number): GameState | null {
  for (let guard = 0; guard < 40; guard++) {
    const open = PERKS.filter((p) => perkOpen(s, p.id) && p.cost <= s.journey.marks).sort((a, b) => a.cost - b.cost);
    if (!open.length || !buyPerk(s, open[0].id)) break;
  }
  if (PERKS.every((p) => s.journey.perks.includes(p.id))) while (buyTreasure(s)) { /* übrige Marken in den Teeschatz */ }
  const pending = journeyMarks(s);
  const total = s.journey.marksTotal;
  // Faustregel vieler Spieler: aufbrechen, wenn die Marken um gut ein Drittel wachsen würden, spätestens nach 2 Stunden.
  const worth = pending >= Math.max(5, Math.ceil(total * 0.35)) || (runSeconds > 2 * 3600 && pending >= 1);
  if (!journeyAvailable(s) || !worth) return null;
  const sector = SECTORS.find((x) => !s.journey.visited.includes(x)) ?? SECTORS[(s.journey.count + 1) % SECTORS.length];
  return embark(s, sector);
}
