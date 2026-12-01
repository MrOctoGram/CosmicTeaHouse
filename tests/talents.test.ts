import { describe, expect, it } from 'vitest';
import { JOURNEY_UNLOCK, addMastery, deserialize, embark, finishPirates, newGame, serialize, steadyTps, tick, clickValue, minigameCooldownMult } from '../src/game/engine';
import {
  TALENTS, TALENT_TREES, canLearn, learnTalent, pirateTalents, resetTalents, syncTalents, talentFree, talentMaxPoints, talentPoints, talentRank, tierOpen,
} from '../src/game/talents';
import { newSim, buildTower, buildCost } from '../src/game/pirates';

const rich = () => {
  const s = newGame(0);
  s.arrived = {};
  s.totalEarned = 1e9; // 6 Punkte (1e4 … 1e9)
  s.achievements = Array.from({ length: 8 }, (_, i) => `a${i}`); // 2 Punkte
  s.pirates.mission = 3; s.pirates.wins = 6; // 3 + 2
  s.mastery = { garden: 5000, cups: 0, weeds: 0 }; // 5
  syncTalents(s);
  return s;
};

describe('v1.15 Talentbaum', () => {
  it('Punkte kommen aus dem eigenen Spiel, je Baum getrennt', () => {
    const s = rich();
    expect(talentPoints(s, 'shop')).toBe(8);
    expect(talentPoints(s, 'pirates')).toBe(5);
    expect(talentPoints(s, 'games')).toBe(5);
    for (const t of TALENT_TREES) expect(talentMaxPoints(t)).toBeGreaterThan(10);
  });

  it('Punkte gehen nie verloren, auch nicht auf der Sternenreise', () => {
    const s = rich();
    learnTalent(s, 'steep');
    s.totalEarned = Math.max(s.totalEarned, JOURNEY_UNLOCK);
    syncTalents(s);
    const pts = talentPoints(s, 'shop');
    const n = embark(s, 'nebula')!;
    expect(n.totalEarned).toBeLessThan(s.totalEarned);
    expect(n.mastery.garden).toBe(0);
    syncTalents(n);
    expect(talentPoints(n, 'shop')).toBeGreaterThanOrEqual(pts);
    expect(talentPoints(n, 'games')).toBe(5);
    expect(talentRank(n, 'steep')).toBe(1);
    const back = deserialize(serialize(n));
    expect(back.talents.ranks.steep).toBe(1);
  });

  it('Lernen kostet Punkte, höhere Reihen brauchen verteilte Punkte, Zurücksetzen ist kostenlos', () => {
    const s = rich();
    expect(tierOpen(s, 'shop', 1)).toBe(false);
    expect(canLearn(s, 'regularsJoy')).toBe(false);
    for (let i = 0; i < 4; i++) expect(learnTalent(s, 'steep')).toBe(true);
    expect(tierOpen(s, 'shop', 1)).toBe(true);
    expect(learnTalent(s, 'regularsJoy')).toBe(true);
    expect(talentFree(s, 'shop')).toBe(3);
    resetTalents(s, 'shop');
    expect(talentFree(s, 'shop')).toBe(8);
    expect(talentRank(s, 'steep')).toBe(0);
  });

  it('Stufen enden beim Maximum', () => {
    const s = rich();
    s.talents.peak.earned = 12; s.talents.peak.achievements = 10;
    const max = TALENTS.find((t) => t.id === 'steep')!.max;
    for (let i = 0; i < max + 3; i++) learnTalent(s, 'steep');
    expect(talentRank(s, 'steep')).toBe(max);
  });

  it('Wirkungen: Produktion, Tipps, Wartezeit, Meisterschaft, Piraten', () => {
    const s = rich();
    s.buildings.kettle = 10;
    const tps0 = steadyTps(s), cd0 = minigameCooldownMult(s);
    learnTalent(s, 'steep'); learnTalent(s, 'steep');
    expect(steadyTps(s) / tps0).toBeCloseTo(1.04);
    const click0 = clickValue(s);
    learnTalent(s, 'warmHands');
    expect(clickValue(s) / click0).toBeCloseTo(1.1);
    learnTalent(s, 'mgXp');
    expect(addMastery(s, 'cups', 100).xp).toBe(110);
    learnTalent(s, 'mgReward'); learnTalent(s, 'mgReward'); learnTalent(s, 'mgReward');
    learnTalent(s, 'mgCooldown');
    expect(minigameCooldownMult(s)).toBeCloseTo(cd0 * 0.96);
    learnTalent(s, 'pShield'); learnTalent(s, 'pDiscount');
    expect(learnTalent(s, 'pDiscount')).toBe(false); // Reihe 2 noch zu
    learnTalent(s, 'pLeaves'); learnTalent(s, 'pLeaves'); learnTalent(s, 'pLeaves');
    expect(learnTalent(s, 'pDiscount')).toBe(true);
    const sim = newSim({ map: 'harbor', mod: null, waves: [], cozy: false, leaves: 100, bonus: pirateTalents(s) });
    expect(sim.max).toBe(11);
    expect(sim.leaves).toBe(145);
    expect(buildCost(sim, 'cannon')).toBe(48);
    expect(buildTower(sim, 0, 'cannon')).toBe(true);
    expect(sim.leaves).toBe(97);
  });

  it('Kopfgeld erhöht die Piraten-Belohnung', () => {
    const a = rich(), b = rich();
    for (let i = 0; i < 4; i++) learnTalent(b, 'pLeaves');
    learnTalent(b, 'pShield');
    learnTalent(b, 'pBounty');
    expect(finishPirates(b, 4, true) / finishPirates(a, 4, true)).toBeCloseTo(1.1);
  });

  it('neue Punkte melden sich als Ereignis', () => {
    const s = newGame(0);
    s.totalEarned = 50_000;
    const ev = tick(s, 1, () => 0.5);
    expect(ev.some((e) => e.type === 'talentPoint' && e.tree === 'shop')).toBe(true);
    expect(tick(s, 1, () => 0.5).some((e) => e.type === 'talentPoint')).toBe(false);
  });
});
