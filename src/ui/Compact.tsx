// v1.12 „Nebenbei“: Kompaktansicht für ein kleines Fenster neben der Arbeit, und der Tab-Titel.
import { game, notify, saveSettings, settings } from '../store';
import { ActIcon, activities, openActivity } from './Activities';
import { useL } from './hooks';
import { clock } from './Minigames';
import { recheckRest } from './nebenbei';

type Texts = ReturnType<typeof useL>['L'];

/** Minispiele, in denen der Ruhemodus nie greift. */
export const MINIGAME_MODALS = ['garden', 'cups', 'weeds', 'fishing', 'bakery', 'pirates', 'decorate'] as const;

/** Tab-Titel: Teeblätter und bereite Minispiele, damit man sie in der Tableiste sieht. */
export function tabTitle(L: Texts, f: (n: number) => string, ready: number): string {
  if (settings.tabStats === false) return `${L.meta.title} · ${L.meta.tagline}`;
  const coins = f(game.coins);
  if (ready > 0) return `✨ ${L.nebenbei.titleReady.replace('{n}', String(ready))} · ${coins} · ${L.meta.title}`;
  return `🍃 ${coins} · ${L.meta.title}`;
}

export function setCompact(on: boolean): void {
  settings.compact = on;
  saveSettings();
  recheckRest();
  notify();
  window.scrollTo({ top: 0 });
}

/** Schmale Leiste unter dem Kopf: bereite Minispiele als Knöpfe, sonst die Zeit bis zum nächsten. */
export function CompactBar() {
  const { L, fill } = useL();
  const acts = activities().filter((a) => a.unlocked);
  const ready = acts.filter((a) => a.ready);
  const next = acts.filter((a) => !a.ready && a.wait > 0).sort((a, b) => a.wait - b.wait)[0];
  return (
    <div class="compact-bar card" role="region" aria-label={L.nebenbei.compact}>
      <div class="compact-acts">
        {ready.map((a) => (
          <button key={a.id} type="button" class="btn small compact-act" onClick={() => openActivity(a.id)}>
            <ActIcon id={a.id} class="compact-icon" />{L.v1.activities.names[a.id]}
          </button>
        ))}
        {ready.length === 0 && (
          <span class="muted small-text">
            {next ? fill(L.nebenbei.nextIn, { name: L.v1.activities.names[next.id], t: clock(next.wait) }) : L.nebenbei.nothingReady}
          </span>
        )}
      </div>
      <button type="button" class="btn small ghost" onClick={() => setCompact(false)}>{L.nebenbei.leaveCompact}</button>
    </div>
  );
}

/** Knopf im Kopf: Kompaktansicht an oder aus. */
export function CompactToggle() {
  const { L } = useL();
  const on = !!settings.compact;
  const label = on ? L.nebenbei.leaveCompact : L.nebenbei.enterCompact;
  return (
    <button type="button" class="icon-btn compact-btn" aria-pressed={on} aria-label={label} title={label} onClick={() => setCompact(!on)}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          {on
            ? <><path d="M4 9 V4 h5 M20 9 V4 h-5 M4 15 v5 h5 M20 15 v5 h-5" /></>
            : <><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><rect x="11" y="11" width="7" height="5.5" rx="1.2" fill="currentColor" /></>}
        </g>
      </svg>
    </button>
  );
}
