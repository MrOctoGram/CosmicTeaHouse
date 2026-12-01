import { describe, expect, it } from 'vitest';
import { fmtDecimal, fmtPercent, localeOf } from '../src/i18n/numbers';
import { markEgg } from '../src/ui/Eggs';

describe('Feinschliff', () => {
  it('merkt sich Easter Eggs genau einmal', () => {
    const s: { eggs?: string[] } = {};
    expect(markEgg('towel', s)).toBe(true);
    expect(markEgg('towel', s)).toBe(false);
    expect(s.eggs).toEqual(['towel']);
  });
  it('formatiert Zahlen einheitlich je Sprache', () => {
    expect(localeOf('en')).toBe('en-GB');
    expect(fmtDecimal(1234.5, 'de')).toBe('1.234,5');
    expect(fmtDecimal(1234.5, 'en')).toBe('1,234.5');
    expect(fmtPercent(0.25, 'de')).toBe('25 %');
    expect(fmtPercent(0.25, 'en')).toBe('25%');
  });
});
