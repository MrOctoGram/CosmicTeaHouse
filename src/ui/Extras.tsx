// Neuigkeiten (Changelog) und Erfolge.
import { ACHIEVEMENTS, achievementMultiplier } from '../game/engine';
import { game } from '../store';
import { Modal } from './Modal';
import { useL } from './hooks';
import { closeModal } from './uistate';

/** Aktuelle Version des Prototyps; ändert sich diese, öffnen sich die Neuigkeiten automatisch. */
export const APP_VERSION = '1.29.0';

export function Changelog() {
  const { L, fill } = useL();
  return (
    <Modal title={L.changelog.title} wide>
      <p class="muted">{L.changelog.intro}</p>
      <div class="changelog">
        {L.changelog.entries.map((e, i) => (
          <section key={e.version} class={`cl-entry ${i === 0 ? 'current' : ''}`}>
            <h3>
              <span class="cl-version">v{e.version}</span> {e.title}
              {i === 0 && <span class="chip on cl-badge">{L.changelog.current}</span>}
            </h3>
            <p class="muted small-text">{e.date}</p>
            <ul>{e.items.map((item, j) => <li key={j}>{item}</li>)}</ul>
          </section>
        ))}
      </div>
      <button type="button" class="btn primary" onClick={closeModal}>{L.changelog.close}</button>
      <span class="sr-only">{fill(L.changelog.badge, { v: APP_VERSION })}</span>
    </Modal>
  );
}

function Trophy({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
      <g stroke="#3B2A2F" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <path d="M12 6 h16 v8 q0 10 -8 10 q-8 0 -8 -10 z" fill={on ? '#F4C542' : '#E5DCCB'} />
        <path d="M12 9 h-5 q0 8 6 8 M28 9 h5 q0 8 -6 8" fill="none" />
        <path d="M20 24 v6 M13 34 h14 l-2 -4 h-10 z" fill={on ? '#E9A23B' : '#D9CDB8'} />
        {on && <path d="M20 9 l1.5 3 l3.3 .4 l-2.4 2.3 l.6 3.3 l-3 -1.6 l-3 1.6 l.6 -3.3 l-2.4 -2.3 l3.3 -.4 z" fill="#FFF3B0" stroke-width="1.5" />}
      </g>
    </svg>
  );
}

export function Achievements() {
  const { L } = useL();
  return <Modal title={L.ach.title} wide><AchievementList /></Modal>;
}

export function AchievementList() {
  const { L, fill, pct } = useL();
  const got = new Set(game.achievements);
  const list = L.ach.list as Record<string, { name: string; desc: string }>;
  return (
    <>
      <p><strong>{fill(L.ach.progress, { n: got.size, total: ACHIEVEMENTS.length, pct: pct(achievementMultiplier(game) - 1) })}</strong></p>
      <span class="progress ach-progress" role="progressbar" aria-valuemin={0} aria-valuemax={ACHIEVEMENTS.length} aria-valuenow={got.size}>
        <span style={{ width: `${(got.size / ACHIEVEMENTS.length) * 100}%`, background: '#F4C542' }} />
      </span>
      <ul class="ach-grid">
        {ACHIEVEMENTS.map((a) => {
          const on = got.has(a.id);
          return (
            <li key={a.id} class={`ach ${on ? 'on' : ''}`}>
              <Trophy on={on} />
              <div>
                <strong>{list[a.id]?.name ?? a.id}</strong>
                <span class="small-text muted">{list[a.id]?.desc}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
