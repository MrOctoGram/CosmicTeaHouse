import { describe, expect, it } from 'vitest';
import { newGame, deserialize, serialize, embark, JOURNEY_UNLOCK, teeduftPoints, checkAchievements } from '../src/game/engine';
import {
  BOND_GAP, BOND_MOMENTS_MAX, LOVE_WEDDING, PAIRS, bondCue, bondMoments, birthdayToday, celebrateBirthday, chessView, cueKey,
  daysUntilBirthday, echoChosen, epochDay, finishBond, seatOrder, seatNeighbours,
} from '../src/game/bonds';
import { de } from '../src/i18n/de';
import { en } from '../src/i18n/en';
import type { SpeciesId } from '../src/game/data';

const ALL: SpeciesId[] = ['crew', 'glorbs', 'vexari', 'lumids', 'pebbles', 'squids'];

function lateGame(chapters = 3) {
  const s = newGame(0);
  for (const sp of ALL) { s.arrived[sp] = 0; s.cups[sp] = 5000; s.readChapters[sp] = chapters; }
  s.time = 10_000;
  return s;
}

describe('v1.20 Freundschaften', () => {
  it('ohne Stammgäste wartet keine Szene', () => {
    expect(bondCue(newGame(0))).toBeNull();
  });

  it('Szenen kommen der Reihe nach, mit Abstand, und bringen Gunst und Teeblätter', () => {
    const s = lateGame(1);
    // Die Liebesgeschichte zuerst.
    const first = bondCue(s, new Date(2026, 0, 5))!;
    expect(first).toEqual({ kind: 'love', step: 0 });
    const cups = s.cups.pebbles;
    expect(finishBond(s, first, 0, new Date(2026, 0, 5))).toBeGreaterThan(0);
    expect(s.cups.pebbles).toBeGreaterThan(cups);
    expect(bondCue(s, new Date(2026, 0, 5))).toBeNull();
    s.time += 2000;
    const next = bondCue(s, new Date(2026, 0, 5))!;
    expect(next.kind).toBe('love');
    finishBond(s, next, 1, new Date(2026, 0, 5));
    s.time += 2000;
    // Liebesgeschichte braucht jetzt Kapitel 2, also kommt eine Freundschaft (Z’ix und Gneis brauchen Kapitel 3 bei Z’ix).
    const pair = bondCue(s, new Date(2026, 0, 5))!;
    expect(pair.kind).toBe('pair');
    expect(pair.kind === 'pair' && pair.pair).not.toBe('zix_gneis');
    // Eine falsche Szene zählt nicht.
    expect(finishBond(s, { kind: 'pair', pair: 'zix_gneis', step: 0 }, 0)).toBe(0);
    expect(finishBond(s, pair, 1)).toBeGreaterThan(0);
    expect(s.bonds!.nextAt).toBe(s.time + BOND_GAP);
    expect(echoChosen(s, `${cueKey(pair)}:1`)).toBe(true);
    expect(echoChosen(s, 'love:0:0')).toBe(true);
  });

  it('Hochzeit erst am nächsten Kalendertag, Glimmer drei Tage danach', () => {
    const s = lateGame(3);
    const day = new Date(2026, 4, 10, 15);
    for (let i = 0; i < LOVE_WEDDING; i++) {
      const c = bondCue(s, day)!;
      expect(c).toEqual({ kind: 'love', step: i });
      finishBond(s, c, 0, day);
      s.time += 5000;
    }
    expect(bondCue(s, day)?.kind).not.toBe('love');
    const tomorrow = new Date(2026, 4, 11, 9);
    const wedding = bondCue(s, tomorrow)!;
    expect(wedding).toEqual({ kind: 'love', step: LOVE_WEDDING });
    finishBond(s, wedding, 1, tomorrow);
    expect(s.bonds!.weddingDay).toBe(epochDay(tomorrow));
    expect(checkAchievements(s)).toContain('wedding');
    s.time += 5000;
    expect(bondCue(s, new Date(2026, 4, 12))?.kind).not.toBe('love');
    expect(bondCue(s, new Date(2026, 4, 14))).toEqual({ kind: 'love', step: LOVE_WEDDING + 1 });
  });

  it('alle Momente zählen als Teeduft und bleiben über die Sternenreise', () => {
    const s = lateGame(3);
    const base = teeduftPoints(s);
    for (const p of PAIRS) s.bonds!.steps[p.id] = 3;
    s.bonds!.love = 6;
    expect(bondMoments(s)).toBe(BOND_MOMENTS_MAX);
    expect(teeduftPoints(s)).toBe(base + BOND_MOMENTS_MAX);
    s.totalEarned = JOURNEY_UNLOCK * 4;
    const n = embark(s, 'frost')!;
    expect(bondMoments(n)).toBe(BOND_MOMENTS_MAX);
    const back = deserialize(serialize(n));
    expect(back.bonds!.steps.blubb_ink).toBe(3);
    expect(checkAchievements(s)).toEqual(expect.arrayContaining(['friends1', 'peacemaker', 'friendsAll']));
  });

  it('alte Spielstände ohne Freundschaften laden', () => {
    const raw = JSON.parse(serialize(lateGame()));
    delete raw.bonds;
    const s = deserialize(JSON.stringify(raw));
    expect(s.bonds!.love).toBe(0);
    expect(bondCue(s)).not.toBeNull();
  });

  it('Freunde stehen nebeneinander', () => {
    const s = lateGame();
    s.bonds!.steps.blubb_ink = 3;
    const order = seatOrder(s, ALL, null);
    const near = seatNeighbours(order.length).map(([a, b]) => [order[a], order[b]].sort().join());
    expect(near).toContain(['glorbs', 'squids'].sort().join());
    expect(seatOrder(s, ['crew'], null)).toEqual(['crew']);
  });

  it('Geburtstage, Schach und Würfel folgen dem Kalender', () => {
    const s = lateGame();
    expect(birthdayToday(s, new Date(2026, 2, 14))).toBe('crew');
    expect(celebrateBirthday(s, 'crew', new Date(2026, 2, 14))).toBeGreaterThan(0);
    expect(celebrateBirthday(s, 'crew', new Date(2026, 2, 14))).toBe(0);
    expect(daysUntilBirthday('crew', new Date(2026, 2, 13))).toBe(1);
    expect(daysUntilBirthday('crew', new Date(2026, 2, 15))).toBe(364);
    expect(chessView(s, new Date())).toBeNull();
    s.bonds!.chessStart = epochDay(new Date(2026, 0, 1));
    expect(chessView(s, new Date(2026, 0, 1))).toMatchObject({ game: 1, move: 1, done: false });
    expect(chessView(s, new Date(2026, 0, 11))).toMatchObject({ game: 1, done: true });
    expect(chessView(s, new Date(2026, 0, 12))).toMatchObject({ game: 2, move: 1 });
  });

  it('Texte: jede Szene hat Antworten, Echos verweisen auf echte Antworten, beide Sprachen gleich lang', () => {
    for (const L of [de, en]) {
      for (const p of PAIRS) expect(L.bonds.pairs[p.id]).toHaveLength(3);
      expect(L.bonds.love).toHaveLength(6);
      const scenes = [...PAIRS.flatMap((p) => L.bonds.pairs[p.id]), ...L.bonds.love];
      for (const sc of scenes) {
        expect(sc.choices.length).toBeGreaterThanOrEqual(2);
        for (const key of Object.keys(sc.echo)) expect(key).toMatch(/^(\w+:\d|love:\d):[0-2]$/);
      }
    }
  });
});
