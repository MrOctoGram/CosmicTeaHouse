import { describe, expect, it } from 'vitest';
import { SIGNATURES } from '../src/game/data';
import { TEA_FACTS } from '../src/game/tea';
import { boardIndex, crowdFactor, dailySpecial, dayPhase, rainyDay } from '../src/life';
import { lifeDe } from '../src/i18n/life.de';
import { lifeEn } from '../src/i18n/life.en';

const at = (y: number, m: number, d: number, h: number) => new Date(y, m - 1, d, h, 0, 0);

describe('v1.3 Lebendiger Laden', () => {
  it('jeder Signature-Tee hat ein echtes Vorbild mit Herkunft in DE und EN', () => {
    for (const s of SIGNATURES) {
      expect(TEA_FACTS[s.id], s.id).toBeTruthy();
      expect((lifeDe.tea.origin as Record<string, string>)[s.id], s.id).toBeTruthy();
      expect((lifeEn.tea.origin as Record<string, string>)[s.id], s.id).toBeTruthy();
    }
  });
  it('Tagesablauf: morgens ruhig, abends voll, sonntags etwas mehr', () => {
    expect(dayPhase(at(2026, 12, 1, 8))).toBe('morning');
    expect(dayPhase(at(2026, 12, 1, 12))).toBe('noon');
    expect(dayPhase(at(2026, 12, 1, 20))).toBe('evening');
    expect(dayPhase(at(2026, 12, 1, 3))).toBe('night');
    expect(crowdFactor(at(2026, 12, 1, 20))).toBeGreaterThan(crowdFactor(at(2026, 12, 1, 8)));
    expect(crowdFactor(at(2026, 12, 6, 12))).toBeGreaterThan(crowdFactor(at(2026, 12, 7, 12))); // Sonntag vs. Montag
  });
  it('Tafel, Wetter und Tee des Tages bleiben einen Tag lang gleich', () => {
    expect(boardIndex(at(2026, 12, 1, 8), 14)).toBe(boardIndex(at(2026, 12, 1, 22), 14));
    expect(rainyDay(at(2026, 12, 1, 8))).toBe(rainyDay(at(2026, 12, 1, 22)));
    expect(dailySpecial(at(2026, 12, 1, 8), ['a', 'b', 'c'])).toBe(dailySpecial(at(2026, 12, 1, 23), ['a', 'b', 'c']));
    const rainy = Array.from({ length: 365 }, (_, i) => rainyDay(new Date(2026, 0, 1 + i))).filter(Boolean).length;
    expect(rainy).toBeGreaterThan(50);
    expect(rainy).toBeLessThan(150);
    expect(dailySpecial(at(2026, 12, 1, 8), [])).toBeNull();
  });
});
