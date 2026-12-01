import { describe, expect, it } from 'vitest';
import { game, settings } from '../src/store';
import { syncDex } from '../src/game/dex';
import { collectionCounts, initSeen, markSeen, matches, newIn, albumNews, introSeen, markIntro, resetIntros } from '../src/ui/collections';

describe('v1.20 Orientierung', () => {
  it('Suche ignoriert Groß/Klein und Akzente', () => {
    expect(matches('', 'x')).toBe(true);
    expect(matches('karpf', 'Kometenkarpfen')).toBe(true);
    expect(matches('CAFE', 'Café')).toBe(true);
    expect(matches('zz', 'Kometenkarpfen', undefined)).toBe(false);
  });

  it('Neu-Punkte: Vorhandenes gilt beim ersten Start als gesehen, Neues erst nach dem Anschauen', () => {
    settings.collSeen = undefined;
    initSeen();
    expect(albumNews()).toBe(0);
    game.fishing.caught.teabag = { n: 1, best: 10 };
    syncDex(game); // passiert im Spiel bei jedem Tick
    expect(newIn('fish')).toBe(1);
    expect(albumNews()).toBeGreaterThanOrEqual(1); // der erste Fisch bringt auch einen Schnappschuss
    markSeen('fish');
    expect(newIn('fish')).toBe(0);
    expect(collectionCounts().fish[0]).toBeGreaterThan(0);
  });

  it('Einführungen lassen sich abhaken und wieder zurücksetzen', () => {
    resetIntros();
    expect(introSeen('cellar')).toBe(false);
    markIntro('cellar');
    expect(introSeen('cellar')).toBe(true);
    resetIntros();
    expect(introSeen('cellar')).toBe(false);
  });
});
