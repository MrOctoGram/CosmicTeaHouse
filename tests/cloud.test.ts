import { describe, expect, it } from 'vitest';
import { groupKey, isFresh, newKeyString, normalizeKey, passwordProof, planSync, recommend } from '../src/cloud';
import { newGame } from '../src/game/engine';

describe('Cloud-Speicher im Spiel', () => {
  it('erzeugt und erkennt Schlüssel, auch aus Links und mit Verwechslern', () => {
    const k = newKeyString();
    expect(k).toMatch(/^[0-9A-HJKMNP-TV-Z]{25}$/);
    expect(normalizeKey(groupKey(k).toLowerCase())).toBe(k);
    expect(normalizeKey(`https://x.example/game/#sync=${k}`)).toBe(k);
    expect(normalizeKey('O1234-56789-ABCDE-FGHJK')).toBe('0123456789ABCDEFGHJK');
    expect(normalizeKey('kurz')).toBeNull();
  });
  it('entscheidet beim Abgleich richtig', () => {
    const remote = { data: 'x', updated: 1, server: 100 };
    expect(planSync(null, { played: 999 }, false)).toBe('push'); // Cloud leer: Stand überführen
    expect(planSync(remote, { server: 100, played: 999 }, false)).toBe('push'); // niemand sonst hat geschrieben
    expect(planSync(remote, { server: 50, played: 5 }, false)).toBe('adopt'); // anderes Gerät war dran, hier kaum gespielt
    expect(planSync(remote, { server: 50, played: 300 }, false)).toBe('conflict'); // beide haben gespielt
    expect(planSync(remote, { played: 30 }, false)).toBe('conflict'); // erstes Verbinden mit eigenem Fortschritt
    expect(planSync(remote, { played: 30 }, true)).toBe('adopt'); // neues Gerät ohne Fortschritt
  });
  it('empfiehlt den weiter fortgeschrittenen Stand', () => {
    const a = { earned: 1e9, journeys: 0, achievements: 5, saved: 1 };
    const b = { earned: 1e6, journeys: 1, achievements: 3, saved: 2 };
    expect(recommend(a, b)).toBe('remote');
    expect(recommend(a, { ...b, journeys: 0 })).toBe('local');
    expect(isFresh(newGame())).toBe(true);
  });
  it('leitet den Passwort-Nachweis stabil und namensabhängig ab', async () => {
    const p1 = await passwordProof('Tom', 'geheim123');
    expect(p1).toMatch(/^[0-9a-f]{64}$/);
    expect(await passwordProof(' tom ', 'geheim123')).toBe(p1);
    expect(await passwordProof('anna', 'geheim123')).not.toBe(p1);
  });
});
