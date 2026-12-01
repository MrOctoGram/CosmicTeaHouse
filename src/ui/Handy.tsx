// v1.24 Handy: Wischen zwischen den unteren Reitern, Wisch-Punkte und kurze Vibration bei wichtigen Momenten.
import { useEffect } from 'preact/hooks';
import { notify } from '../store';
import { buzz } from '../audio';
import { ui } from './uistate';

export const TAB_ORDER = ['shop', 'buildings', 'upgrades', 'menu'] as const;
export type TabId = (typeof TAB_ORDER)[number];

/** Nächster Reiter beim Wischen (dx < 0: nach links gewischt, also weiter nach rechts). Am Rand bleibt es stehen. */
export function swipeTarget(current: TabId, dx: number): TabId {
  const i = TAB_ORDER.indexOf(current);
  const j = Math.max(0, Math.min(TAB_ORDER.length - 1, i + (dx < 0 ? 1 : -1)));
  return TAB_ORDER[j];
}

/** Zählt eine Bewegung als Wischen? Weit genug, deutlich waagrecht und zügig. */
export function isSwipe(dx: number, dy: number, ms: number): boolean {
  return Math.abs(dx) >= 70 && Math.abs(dx) > 2 * Math.abs(dy) && ms <= 700;
}

/** Elemente, in denen waagrechtes Wischen schon etwas anderes tut (Szene umschauen, Regler, Listen zum Seitwärtsscrollen). */
function blocksSwipe(el: Element | null): boolean {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.matches('input, textarea, select, .tabs, .modal, .backdrop, [data-noswipe]')) return true;
    const cs = getComputedStyle(n);
    if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 2) return true;
  }
  return false;
}

/** Auf dem Handy mit dem Daumen seitlich wischen, um zwischen Laden, Gebäuden, Upgrades und Karte zu wechseln. */
export function useSwipeTabs(): void {
  useEffect(() => {
    let sx = 0, sy = 0, st = 0, ok = false;
    const start = (e: TouchEvent) => {
      ok = e.touches.length === 1 && innerWidth <= 900 && ui.modal.kind === 'none' && !blocksSwipe(e.target as Element);
      if (!ok) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = performance.now();
    };
    const end = (e: TouchEvent) => {
      if (!ok) return;
      ok = false;
      const t = e.changedTouches[0];
      if (!t || !isSwipe(t.clientX - sx, t.clientY - sy, performance.now() - st)) return;
      const next = swipeTarget((ui.tab as TabId) ?? 'shop', t.clientX - sx);
      if (next === ui.tab) return;
      ui.tab = next;
      buzz(8);
      notify();
    };
    document.addEventListener('touchstart', start, { passive: true });
    document.addEventListener('touchend', end, { passive: true });
    return () => { document.removeEventListener('touchstart', start); document.removeEventListener('touchend', end); };
  }, []);
}

/** Kleine Punkte über den Reitern: zeigen, wo man ist und dass man wischen kann. */
export function SwipeDots({ current }: { current: string }) {
  return (
    <span class="swipe-dots" aria-hidden="true">
      {TAB_ORDER.map((t) => <i key={t} class={t === current ? 'on' : ''} />)}
    </span>
  );
}
