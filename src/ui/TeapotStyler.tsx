// Teekanne gestalten: rein kosmetisch, Änderungen gelten sofort.
import {
  DEFAULT_TEAPOT, TEAPOT_BODIES, TEAPOT_FACES, TEAPOT_HATS, TEAPOT_LIDS, TEAPOT_LOCKS, TEAPOT_PATTERNS, TeapotStyle,
  setTeapot, teapotUnlocked,
} from '../game/engine';
import { game, notify } from '../store';
import { play } from '../audio';
import { Teapot } from './art';
import { Modal } from './Modal';
import { useL } from './hooks';

export function TeapotStyler() {
  const { L, fill } = useL();
  const t = game.teapot;
  const apply = (change: Partial<TeapotStyle>) => {
    if (setTeapot(game, { ...t, ...change })) {
      play('page');
      notify();
    }
  };

  const Options = <K extends 'pattern' | 'face' | 'hat'>({ field, ids, names }: { field: K; ids: TeapotStyle[K][]; names: Record<string, string> }) => (
    <div class="chips">
      {ids.map((id) => {
        const open = teapotUnlocked(game, id);
        const lock = TEAPOT_LOCKS[id];
        return (
          <button key={id} type="button" class={`chip ${t[field] === id ? 'on' : ''} ${open ? '' : 'locked-chip'}`} aria-pressed={t[field] === id}
            disabled={!open} title={!open && lock ? fill(L.pot.locked, { how: L.pot.locks[lock] }) : undefined}
            onClick={() => apply({ [field]: id } as Partial<TeapotStyle>)}>
            {!open && <svg class="lock-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="2" fill="currentColor" /><path d="M5 7 V5 a3 3 0 0 1 6 0 V7" fill="none" stroke="currentColor" stroke-width="2" /></svg>}{names[id]}
            {!open && lock && <span class="sr-only"> · {fill(L.pot.locked, { how: L.pot.locks[lock] })}</span>}
          </button>
        );
      })}
    </div>
  );

  const lockedHints = [...TEAPOT_PATTERNS, ...TEAPOT_FACES, ...TEAPOT_HATS].filter((id) => !teapotUnlocked(game, id) && TEAPOT_LOCKS[id]);

  return (
    <Modal title={L.pot.title} wide>
      <p class="muted">{L.pot.intro}</p>
      <div class="styler">
        <div class="styler-preview"><Teapot look={t} /></div>
        <div class="styler-options">
          <fieldset>
            <legend>{L.pot.body}</legend>
            <div class="chips">
              {TEAPOT_BODIES.map((c, i) => (
                <button key={c} type="button" class={`swatch ${t.body === i ? 'on' : ''}`} style={{ background: c }} aria-pressed={t.body === i} aria-label={`${L.pot.body}: ${fill(L.pot.color, { n: i + 1 })}`} onClick={() => apply({ body: i })} />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{L.pot.lid}</legend>
            <div class="chips">
              {TEAPOT_LIDS.map((c, i) => (
                <button key={c} type="button" class={`swatch ${t.lid === i ? 'on' : ''}`} style={{ background: c }} aria-pressed={t.lid === i} aria-label={`${L.pot.lid}: ${fill(L.pot.color, { n: i + 1 })}`} onClick={() => apply({ lid: i })} />
              ))}
            </div>
          </fieldset>
          <fieldset><legend>{L.pot.pattern}</legend><Options field="pattern" ids={TEAPOT_PATTERNS} names={L.pot.patterns} /></fieldset>
          <fieldset><legend>{L.pot.face}</legend><Options field="face" ids={TEAPOT_FACES} names={L.pot.faces} /></fieldset>
          <fieldset><legend>{L.pot.hat}</legend><Options field="hat" ids={TEAPOT_HATS} names={L.pot.hats} /></fieldset>
          {lockedHints.length > 0 && (
            <ul class="lock-list small-text muted">
              {lockedHints.map((id) => <li key={id}>{fill(L.pot.locked, { how: L.pot.locks[TEAPOT_LOCKS[id]!] })}</li>)}
            </ul>
          )}
          <button type="button" class="btn ghost" onClick={() => apply({ ...DEFAULT_TEAPOT })}>{L.pot.reset}</button>
        </div>
      </div>
    </Modal>
  );
}
