import { describe, expect, it } from 'vitest';
import { POT_OUTFITS, REACTION_COUNTS, THOUGHT_COUNTS, ThoughtCtx, calendarOutfit, clickRush, DIZZY_CLICKS, outfitKey, pickThought, potHoliday, potSeason, thoughtKey, wornOutfit } from '../src/game/potmind';
import { de } from '../src/i18n/de';
import { en } from '../src/i18n/en';
import { newGame, setTeapot } from '../src/game/engine';

const d = (m: number, day: number) => new Date(2026, m - 1, day, 12);
const ctx: ThoughtCtx = { phase: 'morning', weather: 'clear', sector: 'home', outfit: null, hat: 'none', face: 'smile', named: false, jarEmpty: false, gardenReady: false, critic: false, alarm: false, orders: 0, regulars: 2 };

describe('Kanne: Kalender', () => {
  it('Jahreszeiten und Feiertage', () => {
    expect(potSeason(d(1, 10))).toBe('winter');
    expect(potSeason(d(4, 10))).toBe('spring');
    expect(potSeason(d(7, 10))).toBe('summer');
    expect(potSeason(d(10, 10))).toBe('autumn');
    expect(potHoliday(d(12, 1))).toBe('xmas');
    expect(potHoliday(d(12, 27))).toBe(null);
    expect(potHoliday(d(12, 31))).toBe('newyear');
    expect(potHoliday(d(1, 1))).toBe('newyear');
    expect(potHoliday(d(10, 31))).toBe('halloween');
    expect(calendarOutfit(d(12, 28))).toBe('winter');
  });
  it('festes Outfit nur, wenn schon gesehen', () => {
    expect(wornOutfit('off', d(12, 1), [])).toBe(null);
    expect(wornOutfit('auto', d(12, 1), [])).toBe('xmas');
    expect(wornOutfit('summer', d(12, 1), [])).toBe('xmas');
    expect(wornOutfit('summer', d(12, 1), [outfitKey('summer')])).toBe('summer');
  });
  it('setTeapot nimmt nur gültige Outfit-Wahl an', () => {
    const s = newGame();
    expect(setTeapot(s, { ...s.teapot, outfit: 'spring' })).toBe(true);
    expect(setTeapot(s, { ...s.teapot, outfit: 'disco' as never })).toBe(false);
  });
});

describe('Kanne: Gedanken', () => {
  it('jede Gruppe hat in DE und EN genau so viele Texte wie gezählt', () => {
    for (const L of [de, en]) {
      for (const [g, n] of Object.entries(THOUGHT_COUNTS)) expect((L.kanne.thoughts as Record<string, string[]>)[g]?.length, g).toBe(n);
      for (const [g, n] of Object.entries(REACTION_COUNTS)) expect((L.kanne.reactions as Record<string, string[]>)[g]?.length, g).toBe(n);
      for (const o of POT_OUTFITS) expect(L.kanne.outfits[o]).toBeTruthy();
    }
  });
  it('Gedanken bleiben kurz genug für die Blase', () => {
    for (const L of [de, en]) {
      for (const list of [...Object.values(L.kanne.thoughts), ...Object.values(L.kanne.reactions)]) for (const t of list) expect(t.length, t).toBeLessThanOrEqual(72);
    }
  });
  it('wählt passend zur Lage und wiederholt sich nicht sofort', () => {
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const recent: string[] = [];
    const groups = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const t = pickThought({ ...ctx, weather: 'rain', outfit: 'xmas' }, rnd, recent.slice(-10));
      const k = thoughtKey(t);
      expect(recent.slice(-10)).not.toContain(k);
      recent.push(k);
      if ('group' in t) { groups.add(t.group); expect(t.i).toBeLessThan(THOUGHT_COUNTS[t.group]); }
    }
    expect(groups.has('rain')).toBe(true);
    expect(groups.has('xmas')).toBe(true);
    expect(groups.has('nebula')).toBe(false);
  });
  it('dringende Lagen kommen öfter dran', () => {
    let alarm = 0;
    for (let i = 0; i < 400; i++) { const t = pickThought({ ...ctx, alarm: true }, Math.random); if ('group' in t && t.group === 'alarm') alarm++; }
    expect(alarm).toBeGreaterThan(100);
  });
  it('schnelles Klicken macht schwindelig', () => {
    let times: number[] = [];
    let dizzy = false;
    for (let i = 0; i < DIZZY_CLICKS; i++) { const r = clickRush(times, 1000 + i * 100); times = r.times; dizzy = r.dizzy; }
    expect(dizzy).toBe(true);
    expect(clickRush([0, 10, 20], 9000).dizzy).toBe(false);
  });
});
