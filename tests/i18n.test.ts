import { describe, expect, it } from 'vitest';
import { de } from '../src/i18n/de';
import { en } from '../src/i18n/en';
import { abbrFor, formatNumber } from '../src/i18n/numbers';
import { fill } from '../src/i18n';

function shape(o: unknown, prefix = ''): string[] {
  if (typeof o === 'string') return [`${prefix}:${(o.match(/\{\w+\}/g) ?? []).sort().join(',')}`];
  if (Array.isArray(o)) return [`${prefix}[${o.length}]`, ...o.flatMap((v, i) => shape(v, `${prefix}.${i}`))];
  if (o && typeof o === 'object') return Object.keys(o).sort().flatMap((k) => shape((o as Record<string, unknown>)[k], `${prefix}.${k}`));
  return [prefix];
}

describe('Übersetzungen', () => {
  it('Deutsch und Englisch haben dieselben Schlüssel und Platzhalter', () => {
    expect(shape(en)).toEqual(shape(de));
  });
  it('keine leeren Texte', () => {
    for (const line of [...shape(de), ...shape(en)]) expect(line).not.toMatch(/^$/);
    const strings = (o: unknown): string[] => typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [];
    for (const s of [...strings(de), ...strings(en)]) expect(s.trim().length).toBeGreaterThan(0);
  });
  it('fill ersetzt Platzhalter', () => {
    expect(fill('Hallo {name}', { name: 'Ada' })).toBe('Hallo Ada');
  });
});

describe('Zahlenformate', () => {
  it('Kürzel folgen der Standardreihe', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(abbrFor)).toEqual(['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc']);
    expect(abbrFor(12)).toBe('UDc');
  });
  it('kleine Zahlen voll, große gekürzt', () => {
    expect(formatNumber(999, 'abbr', 'de', de)).toBe('999');
    expect(formatNumber(1_500_000, 'abbr', 'en', en)).toMatch(/^1\.5\d* M$|^1\.50 M$|^1\.5M$/);
    expect(formatNumber(1_500_000, 'words', 'de', de)).toMatch(/Mio/);
    expect(formatNumber(1_500_000, 'words', 'en', en)).toMatch(/million/);
    expect(formatNumber(1.5e9, 'scientific', 'en', en)).toMatch(/e9|×10/);
  });
});
