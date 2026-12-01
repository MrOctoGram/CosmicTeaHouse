import { describe, expect, it } from 'vitest';
import { HISTORY_MAX, HISTORY_STEP, recordSample, sparkPath } from '../src/ui/history';

describe('v1.23 Produktionsverlauf', () => {
  it('nimmt höchstens alle 5 Minuten einen Punkt und begrenzt die Länge', () => {
    let list = recordSample(10, 0, []);
    list = recordSample(20, 1000, list);
    expect(list.length).toBe(1);
    for (let i = 1; i <= HISTORY_MAX + 5; i++) list = recordSample(i, i * HISTORY_STEP, list);
    expect(list.length).toBe(HISTORY_MAX);
  });
  it('zeichnet eine Kurve erst ab zwei Punkten', () => {
    expect(sparkPath([{ t: 0, v: 1 }], 100, 50)).toBe('');
    const d = sparkPath([{ t: 0, v: 10 }, { t: 1, v: 1000 }], 100, 50);
    expect(d.startsWith('M0.0 50.0')).toBe(true);
    expect(d).toContain('L100.0 0.0');
  });
});
