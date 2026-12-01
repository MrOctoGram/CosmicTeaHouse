import { describe, expect, it } from 'vitest';
import { ambienceVolume } from '../src/audio';
import { accessClasses } from '../src/ui/Zugang';

describe('Barrierefreiheit', () => {
  it('übernimmt die alte An/Aus-Einstellung für Hintergrundgeräusche', () => {
    expect(ambienceVolume({})).toBe(1);
    expect(ambienceVolume({ ambience: false })).toBe(0);
    expect(ambienceVolume({ ambience: false, ambienceVol: 0.4 })).toBe(0.4);
    expect(ambienceVolume({ ambienceVol: 3 })).toBe(1);
  });
  it('setzt die passenden Klassen für Textgröße und Farbenblind-Modus', () => {
    expect(accessClasses({})).toEqual({ 'ts-l': false, 'ts-xl': false, cb: false });
    expect(accessClasses({ textSize: 'xl', colorblind: true })).toEqual({ 'ts-l': false, 'ts-xl': true, cb: true });
  });
});
