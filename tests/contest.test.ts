import { describe, expect, it } from 'vitest';
import { newGame, deserialize, serialize, embark, JOURNEY_UNLOCK, checkAchievements, CupDecor, INGREDIENT_TOPPING, globalMultiplier, Dough, DOUGHS, isBestPair, GameState } from '../src/game/engine';
import { SIGNATURES, SPECIES } from '../src/game/data';
import {
  ROUNDS, ROUND_COUNT, Entry, contestMultiplier, currentRound, roundOpen, scoreEntry, submitEntry, tickContest, eligibleSigs, tierFor, contestWaiting,
} from '../src/game/contest';

/** Eine Drei-Sterne-Tasse mit allen passenden Deko-Teilen (wahlweise im Glas). */
function bestDecor(sig: string, glass = false): CupDecor {
  const def = SIGNATURES.find((x) => x.id === sig)!;
  const want = [...new Set(def.ingredients.map((i) => INGREDIENT_TOPPING[i]))];
  const extra = want.length >= 3 ? [] : ['sparkle', 'star', 'heart'].slice(0, 3 - want.length) as CupDecor['toppings'][number]['kind'][];
  return { cup: 1, pour: 0.85, toppings: [...want, ...extra].map((kind, i) => ({ kind, x: i, y: 0 })), kind: glass ? 'glass' : 'cup', pattern: 'dots', art: 'heart', side: 'cookie' };
}

/** Spielstand, in dem alles bereitsteht: alle Gäste, alle Tees angerichtet, Kekse, Keller, Vorratskammer. */
function richGame(opts: { decor?: boolean; glass?: boolean } = {}): GameState {
  const s = newGame(0);
  for (const sp of SPECIES) { s.arrived[sp.id] = 0; s.cups[sp.id] = 1e9; }
  s.discovered = SIGNATURES.map((x) => x.id);
  if (opts.decor !== false) for (const sg of SIGNATURES) s.decor[sg.id] = bestDecor(sg.id, opts.glass);
  s.bakery.jars = DOUGHS.map((d) => ({ dough: d, shape: 'star' as const, n: 30 }));
  s.pantry.items.seasalt = 3;
  for (const sg of SIGNATURES) s.cellar.best[sg.id] = 1;
  s.journey.lifetimeEarned = 1e30;
  return s;
}

function bestFor(s: GameState, round: number): { sig: string; total: number } {
  let best = { sig: '', total: -1 };
  for (const sg of eligibleSigs(s)) {
    const cookie = DOUGHS.find((d) => isBestPair(sg, d)) ?? DOUGHS[0];
    const e: Entry = { sig: sg.id, pour: 0.85, cookie: cookie as Dough, secret: true };
    const t = scoreEntry(s, ROUNDS[round], round, e, 0).total;
    if (t > best.total) best = { sig: sg.id, total: t };
  }
  return best;
}

describe('v1.20 Teepokal', () => {
  it('jede Runde ist mit guter Vorbereitung klar gewinnbar, Gold ist möglich', () => {
    for (let i = 0; i < ROUND_COUNT; i++) {
      const s = richGame({ glass: ROUNDS[i].rule === 'glass' });
      const b = bestFor(s, i);
      expect(b.total, `Runde ${i + 1}`).toBeGreaterThanOrEqual(ROUNDS[i].silvio + 2);
      expect(tierFor(b.total), `Runde ${i + 1}`).toBe(3);
    }
  });

  it('ab Runde 3 reicht ein Tee ohne angerichtete Tasse nicht', () => {
    for (let i = 2; i < ROUND_COUNT; i++) {
      const s = richGame({ decor: false });
      expect(bestFor(s, i).total, `Runde ${i + 1}`).toBeLessThan(ROUNDS[i].silvio);
    }
  });

  it('nur wenige Tees treffen Thema und Jury so gut, dass Gold drin ist', () => {
    for (let i = 0; i < ROUND_COUNT; i++) {
      const s = richGame({ glass: ROUNDS[i].rule === 'glass' });
      const gold = eligibleSigs(s).filter((sg) => scoreEntry(s, ROUNDS[i], i, { sig: sg.id, pour: 0.85, cookie: DOUGHS.find((d) => isBestPair(sg, d)), secret: true }, 0).total >= 28);
      // v1.22: Mit den Signaturen der Sektorgäste gibt es in der letzten Runde zwei Gold-Kandidaten mehr.
      expect(gold.length, `Runde ${i + 1}`).toBeLessThanOrEqual(7);
    }
  });

  it('Runden öffnen der Reihe nach, Sieg bringt Pokal, Pokalglanz und Münzen', () => {
    const s = newGame(0);
    expect(roundOpen(s, 0)).toBe(false);
    s.arrived.glorbs = 0;
    s.discovered = ['honey_white', 'glorb_jelly'];
    expect(roundOpen(s, 0)).toBe(true);
    expect(roundOpen(s, 1)).toBe(false);
    expect(tickContest(s, () => 0.5, true)).toEqual([0]);
    expect(tickContest(s, () => 0.5, true)).toEqual([]);
    expect(contestWaiting(s)).toBe(true);
    // Ohne Deko und schlecht eingegossen: verloren, einmal Trostpreis.
    const lose = submitEntry(s, 0, { sig: 'glorb_jelly', pour: 0.2 }, 0)!;
    expect(lose.win).toBe(false);
    expect(lose.consolation).toBe(true);
    expect(submitEntry(s, 0, { sig: 'glorb_jelly', pour: 0.2 }, 0)!.consolation).toBe(false);
    s.decor.glorb_jelly = bestDecor('glorb_jelly');
    const before = globalMultiplier(s);
    const win = submitEntry(s, 0, { sig: 'glorb_jelly', pour: 0.85 }, 0)!;
    expect(win.win).toBe(true);
    expect(win.first).toBe(true);
    expect(win.coins).toBeGreaterThan(0);
    expect(contestMultiplier(s)).toBeGreaterThan(1);
    expect(globalMultiplier(s)).toBeGreaterThan(before);
    expect(currentRound(s)).toBe(1);
    expect(checkAchievements(s)).toContain('cup1');
    // Nicht entdeckter, nie angerichteter Tee wird abgelehnt.
    expect(submitEntry(s, 0, { sig: 'night_sky', pour: 0.85 }, 0)).toBeNull();
  });

  it('Geheimzutat wird nur bei Nutzung verbraucht, Neuheit zählt frühere Siege', () => {
    const s = richGame();
    for (let i = 0; i < 5; i++) s.contest.won[i] = 25;
    s.contest.entries = { 0: 'deep_current' };
    const r = submitEntry(s, 5, { sig: 'deep_current', pour: 0.85, secret: true }, 0)!;
    expect(r.usedSecret).toBe(true);
    expect(s.pantry.items.seasalt).toBe(2);
    submitEntry(s, 5, { sig: 'deep_current', pour: 0.85, secret: false }, 0);
    expect(s.pantry.items.seasalt).toBe(2);
    s.contest.won[5] = 25;
    s.contest.entries[5] = 'geode_green';
    expect(scoreEntry(s, ROUNDS[6], 6, { sig: 'geode_green', pour: 0.85 }, 0).rule).toBe(false);
    expect(scoreEntry(s, ROUNDS[6], 6, { sig: 'slow_hills', pour: 0.85 }, 0).rule).toBe(true);
  });

  it('bleibt über Reisen und im Speicherstand, Teeabende nach dem Finale', () => {
    const s = richGame();
    for (let i = 0; i < ROUND_COUNT; i++) { s.contest.won[i] = 28; s.contest.entries[i] = SIGNATURES[i].id; }
    s.totalEarned = JOURNEY_UNLOCK;
    const n = embark(s, 'nebula')!;
    expect(Object.keys(n.contest.won).length).toBe(ROUND_COUNT);
    const back = deserialize(serialize(n));
    expect(back.contest.won[7]).toBe(28);
    expect(contestMultiplier(back)).toBeCloseTo(1 + 0.02 * 8 + 0.01 * 8);
    const raw = JSON.parse(serialize(newGame(0)));
    delete raw.contest;
    const old = deserialize(JSON.stringify(raw));
    expect(old.contest.won).toEqual({});
    const g = richGame();
    for (let i = 0; i < ROUND_COUNT; i++) g.contest.won[i] = 28;
    g.contest.eveningAt = 0;
    expect(tickContest(g, () => 0.3, true)).toEqual([-1]);
    expect(g.contest.evening).not.toBeNull();
    const res = submitEntry(g, -1, { sig: 'eight_arms', pour: 0.85, cookie: 'butter' }, 0)!;
    expect(res).not.toBeNull();
  });
});
