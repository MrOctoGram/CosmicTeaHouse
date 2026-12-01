// Bildrate: Minispiele und der Teeblätter-Zähler laufen über requestAnimationFrame,
// gedrosselt auf die eingestellte Bildrate. 0 = so schnell, wie der Bildschirm kann (nativ).
import { useEffect, useRef } from 'preact/hooks';
import { REST_REDRAW_MS, restState, settings } from '../store';

export const FPS_STEPS = [30, 45, 60, 90, 120, 0] as const;
export const DEFAULT_FPS = 60;

/** Mindestabstand zwischen zwei Bildern in ms (0 = keine Drosselung). */
export function frameGap(): number {
  if (restState.on) return REST_REDRAW_MS;
  const fps = settings.fps ?? DEFAULT_FPS;
  return fps > 0 ? 1000 / fps : 0;
}

/**
 * Ruft `cb(dt)` mit der eingestellten Bildrate auf, solange `active` wahr ist.
 * dt in Sekunden, auf `maxDt` begrenzt (gegen Sprünge nach Pausen).
 */
export function useFrame(cb: (dt: number) => void, active: boolean, maxDt = 0.1): void {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();
    let due = last;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const gap = frameGap();
      // Kleine Toleranz, damit 60 Bilder auf einem 60-Hz-Schirm nicht zu 30 werden.
      if (gap && now < due - 1.5) return;
      due = gap ? Math.max(due + gap, now - gap) : now;
      const dt = Math.min(maxDt, Math.max(0, (now - last) / 1000));
      last = now;
      ref.current(dt);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

/** Misst die echte Bildwiederholrate des Bildschirms (für die Anzeige im Regler). */
export function measureRefresh(): Promise<number> {
  return new Promise((resolve) => {
    let n = 0;
    let start = 0;
    const step = (t: number) => {
      if (!start) start = t;
      n++;
      if (t - start >= 500) resolve(Math.round((n - 1) / ((t - start) / 1000)));
      else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
