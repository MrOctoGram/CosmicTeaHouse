import { describe, expect, it } from 'vitest';
import { REST_AFTER_MS, shouldRest } from '../src/ui/nebenbei';

describe('Nebenbei: Ruhemodus', () => {
  const base = { enabled: true, focused: true, hidden: false, idleMs: 0, busy: false };
  it('döst nur, wenn niemand hinschaut', () => {
    expect(shouldRest(base)).toBe(false);
    expect(shouldRest({ ...base, focused: false })).toBe(true);
    expect(shouldRest({ ...base, hidden: true })).toBe(true);
    expect(shouldRest({ ...base, idleMs: REST_AFTER_MS - 1 })).toBe(false);
    expect(shouldRest({ ...base, idleMs: REST_AFTER_MS })).toBe(true);
  });
  it('nie in Minispielen und nie, wenn abgeschaltet', () => {
    expect(shouldRest({ ...base, focused: false, busy: true })).toBe(false);
    expect(shouldRest({ ...base, focused: false, enabled: false })).toBe(false);
  });
});
