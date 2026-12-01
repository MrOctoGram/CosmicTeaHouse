import { describe, expect, it } from 'vitest';
import { newGame, serialize, deserialize, embark, JOURNEY_UNLOCK } from '../src/game/engine';
import { postcardMessage, postcardReady, readPostcard } from '../src/game/postcards';

describe('v1.21 Postkarten', () => {
  it('Trinkgeld gibt es einmal am Tag je Stammgast', () => {
    const s = newGame(0);
    const before = s.coins;
    const tip = readPostcard(s, 'crew', 100);
    expect(tip).toBeGreaterThanOrEqual(25);
    expect(s.coins).toBe(before + tip);
    expect(readPostcard(s, 'crew', 100)).toBe(0);
    expect(postcardReady(s, 'glorbs', 100)).toBe(true);
    expect(readPostcard(s, 'crew', 101)).toBeGreaterThan(0);
  });

  it('wird gespeichert und bleibt über die Sternenreise erhalten', () => {
    const s = newGame(0);
    readPostcard(s, 'crew', 7);
    const t = deserialize(serialize(s));
    expect(t.postcards.crew).toBe(7);
    t.totalEarned = JOURNEY_UNLOCK * 10;
    const n = embark(t, 'frost');
    expect((n ?? t).postcards.crew).toBe(7);
  });

  it('Nachricht wächst mit den Kapiteln', () => {
    expect(postcardMessage(1, 5)).toBe(0);
    expect(postcardMessage(2, 5)).toBe(1);
    expect([0, 1, 2]).toContain(postcardMessage(3, 5));
  });
});
