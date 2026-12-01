import { describe, expect, it } from 'vitest';
import { newGame, deserialize, serialize, embark, JOURNEY_UNLOCK, steadyTps, checkAchievements } from '../src/game/engine';
import {
  CELLAR_MAX_STAGE, cellarMultiplier, cellarNews, cellarSlotCount, cellarStage, markCellarSeen, openTea, storeTea, syncCellar,
} from '../src/game/cellar';

const H = 3_600_000;
const setup = () => {
  const s = newGame(0);
  s.kitchen.level = 2;
  s.discovered = ['honey_white', 'mint_morning'];
  s.buildings.kettle = 10;
  return s;
};

describe('v1.17 Teekeller', () => {
  it('erst ab Küchenstufe 2, nur entdeckte Tees, Plätze wachsen mit', () => {
    const s = setup();
    s.kitchen.level = 1;
    expect(storeTea(s, 0, 'honey_white', 0)).toBe(false);
    s.kitchen.level = 2;
    expect(storeTea(s, 0, 'lemon_sun', 0)).toBe(false);
    expect(storeTea(s, 0, 'honey_white', 0)).toBe(true);
    expect(storeTea(s, 0, 'mint_morning', 0)).toBe(false); // belegt
    expect(cellarSlotCount(s)).toBe(2);
    s.kitchen.level = 5;
    syncCellar(s);
    expect(s.cellar.slots.length).toBe(4);
  });

  it('reift in echter Zeit, verdirbt nie, bringt mehr je länger', () => {
    const s = setup();
    storeTea(s, 0, 'honey_white', 0);
    const slot = s.cellar.slots[0]!;
    expect(cellarStage(slot, 0.5 * H)).toBe(0);
    expect(cellarStage(slot, 1 * H)).toBe(1);
    expect(cellarStage(slot, 5 * H)).toBe(2);
    expect(cellarStage(slot, 24 * H)).toBe(CELLAR_MAX_STAGE);
    expect(cellarStage(slot, 999 * H)).toBe(CELLAR_MAX_STAGE);
    const tps = steadyTps(s);
    const c0 = s.coins;
    expect(openTea(s, 0, 2 * H)).toBe(Math.floor(tps * 600));
    expect(s.coins - c0).toBe(Math.floor(tps * 600));
    expect(s.cellar.best.honey_white).toBe(1);
  });

  it('frischer Tee lässt sich ohne Belohnung wieder herausnehmen', () => {
    const s = setup();
    storeTea(s, 0, 'honey_white', 0);
    expect(openTea(s, 0, 10)).toBe(0);
    expect(s.cellar.opened).toBe(0);
    expect(s.cellar.slots[0]).toBe(null);
  });

  it('Neuigkeiten melden neue Stufen, legendär gibt dauerhaften Bonus und Erfolge', () => {
    const s = setup();
    storeTea(s, 0, 'honey_white', 0);
    expect(cellarNews(s, 2 * H)).toBe(1);
    markCellarSeen(s, 2 * H);
    expect(cellarNews(s, 3 * H)).toBe(0);
    expect(cellarNews(s, 5 * H)).toBe(1);
    const tps = steadyTps(s);
    openTea(s, 0, 30 * H);
    expect(cellarMultiplier(s)).toBeCloseTo(1.005);
    expect(steadyTps(s) / tps).toBeCloseTo(1.005);
    checkAchievements(s);
    expect(s.achievements).toContain('cellar1');
    expect(s.achievements).toContain('cellarLegend');
  });

  it('bleibt über Speichern und Sternenreisen erhalten', () => {
    const s = setup();
    storeTea(s, 1, 'mint_morning', 1234);
    s.cellar.best.honey_white = 4;
    const back = deserialize(serialize(s));
    expect(back.cellar.slots[1]?.sig).toBe('mint_morning');
    expect(back.cellar.best.honey_white).toBe(4);
    s.totalEarned = JOURNEY_UNLOCK;
    const n = embark(s, 'nebula')!;
    expect(n.cellar.slots[1]?.at).toBe(1234);
    expect(n.cellar.best.honey_white).toBe(4);
    // Alte Spielstände ohne Keller laden sauber.
    const old = JSON.parse(serialize(newGame(0)));
    delete old.cellar;
    expect(deserialize(JSON.stringify(old)).cellar.slots).toEqual([null, null]);
  });
});

describe('v1.17 Teekeller: Duftnotizen', () => {
  it('zwei verschiedene Noten, stabil und abwechslungsreich', async () => {
    const { cellarNotes } = await import('../src/game/cellar');
    const { SIGNATURES } = await import('../src/game/data');
    const firsts = new Set<number>();
    for (const d of SIGNATURES) for (let st = 1; st <= 4; st++) {
      const [a, b] = cellarNotes(d.id, st, 12);
      expect(a).not.toBe(b);
      expect(cellarNotes(d.id, st, 12)).toEqual([a, b]);
      firsts.add(a);
    }
    expect(firsts.size).toBeGreaterThan(8);
  });
});
