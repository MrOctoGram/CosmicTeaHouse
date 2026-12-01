import { describe, expect, it } from 'vitest';
import { isSwipe, swipeTarget } from '../src/ui/Handy';

describe('Wischen zwischen Reitern', () => {
  it('geht nach links gewischt einen Reiter weiter, nach rechts zurück', () => {
    expect(swipeTarget('shop', -100)).toBe('buildings');
    expect(swipeTarget('upgrades', 100)).toBe('buildings');
  });
  it('bleibt am Rand stehen', () => {
    expect(swipeTarget('shop', 100)).toBe('shop');
    expect(swipeTarget('menu', -100)).toBe('menu');
  });
  it('zählt nur deutliche, waagrechte, zügige Bewegungen', () => {
    expect(isSwipe(90, 10, 300)).toBe(true);
    expect(isSwipe(40, 0, 200)).toBe(false);
    expect(isSwipe(90, 60, 300)).toBe(false);
    expect(isSwipe(120, 0, 1500)).toBe(false);
  });
});
