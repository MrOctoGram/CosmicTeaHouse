import { describe, expect, it } from 'vitest';
import { rainyDay, starShowerDay, weatherOf } from '../src/life';

describe('v1.16 Lebendige Räume: Wetter', () => {
  it('ein Tag hat genau ein Wetter, Regen und Sternenregen schließen sich aus', () => {
    let stars = 0, rain = 0;
    for (let i = 0; i < 365; i++) {
      const d = new Date(2027, 0, 1 + i, 12);
      expect(rainyDay(d) && starShowerDay(d)).toBe(false);
      const w = weatherOf(d);
      if (w === 'stars') stars++;
      if (w === 'rain') rain++;
      // Den ganzen Tag gleich.
      expect(weatherOf(new Date(2027, 0, 1 + i, 1))).toBe(w);
    }
    expect(stars).toBeGreaterThan(20);
    expect(stars).toBeLessThan(rain);
  });
});
