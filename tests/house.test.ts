import { describe, expect, it } from 'vitest';
import { HOUSE_COSTS, HOUSE_NEEDS, buildHouse, canBuildHouse, deserialize, houseMultiplier, houseNext, newGame, serialize } from '../src/game/engine';
import { houseZoom, worldBox, worldPct } from '../src/ui/HouseWorld';

describe('Teehaus-Ausbau', () => {
  it('startet bei Stufe 1 und braucht Gebäude und Münzen für die nächste', () => {
    const s = newGame(0);
    expect(s.house).toBe(1);
    expect(houseNext(s)).toEqual({ stage: 2, cost: HOUSE_COSTS[1], need: HOUSE_NEEDS[1] });
    expect(canBuildHouse(s)).toBe(false);
    s.buildings.kettle = HOUSE_NEEDS[1];
    s.coins = HOUSE_COSTS[1] - 1;
    expect(canBuildHouse(s)).toBe(false);
    s.coins = HOUSE_COSTS[1];
    expect(buildHouse(s)).toBe(true);
    expect(s.house).toBe(2);
    expect(s.coins).toBe(0);
    expect(houseMultiplier(s)).toBeCloseTo(1.05);
  });
  it('endet bei Stufe 10', () => {
    const s = newGame(0);
    s.house = 9;
    expect(houseNext(s)?.stage).toBe(10);
    s.house = 10;
    expect(houseNext(s)).toBeNull();
  });
  it('übernimmt die Stufe beim Laden und repariert Unsinn', () => {
    const s = newGame(0);
    s.house = 3;
    expect(deserialize(serialize(s, 0)).house).toBe(3);
    const raw = JSON.parse(serialize(s, 0));
    delete raw.house;
    expect(deserialize(JSON.stringify(raw)).house).toBe(1);
    raw.house = 99;
    expect(deserialize(JSON.stringify(raw)).house).toBe(10);
  });
  it('legt den alten Raum unten mittig in die größere Welt', () => {
    expect(houseZoom(1)).toBe(1);
    const b = worldBox(3);
    expect(b.x + b.w / 2).toBeCloseTo(400);
    expect(b.y + b.h).toBeCloseTo(420);
    const p = worldPct(3, 400, 420);
    expect(p.left).toBeCloseTo(50);
    expect(p.top).toBeCloseTo(100);
  });
});

describe('Ausbau Teil 2', () => {
  it('hat für jede der zehn Stufen einen Zoom, der stetig wächst', async () => {
    const { HOUSE_MAX } = await import('../src/game/engine');
    const { HOUSE_ZOOM } = await import('../src/ui/houseZoom');
    expect(HOUSE_ZOOM.length).toBe(HOUSE_MAX);
    for (let i = 1; i < HOUSE_ZOOM.length; i++) expect(HOUSE_ZOOM[i]).toBeGreaterThan(HOUSE_ZOOM[i - 1]);
    expect(HOUSE_ZOOM[HOUSE_MAX - 1]).toBeLessThanOrEqual(2.7);
  });
});
