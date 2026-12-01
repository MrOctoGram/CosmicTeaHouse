// Teekanne gestalten: rein kosmetisch, Änderungen gelten sofort.
import {
  DEFAULT_TEAPOT, TEAPOT_ACCENTS, TEAPOT_ACCS, TEAPOT_BODIES, TEAPOT_FACES, TEAPOT_HATS, TEAPOT_LIDS, TEAPOT_LOCKS, TEAPOT_NAME_MAX, TEAPOT_PATTERNS, TeapotStyle,
  setTeapot, teapotUnlocked,
} from '../game/engine';
import { game, notify } from '../store';
import { play } from '../audio';
import { Teapot } from './art';
import { Modal } from './Modal';
import { useL } from './hooks';

// Eigene Komponente außerhalb von TeapotStyler: als innere Funktion würde sie bei jedem
// Spiel-Tick neu erzeugt, die Knöpfe würden ständig neu eingehängt und Klicks gingen verloren.
function Options<K extends 'pattern' | 'face' | 'hat' | 'acc'>({ t, apply, field, ids, names }: { t: TeapotStyle; apply: (c: Partial<TeapotStyle>) => void; field: K; ids: NonNullable<TeapotStyle[K]>[]; names: Record<string, string> }) {
  const { L, fill } = useL();
  return (
    <div class="chips">
      {ids.map((id) => {
        const cur = t[field] ?? 'none';
        const open = teapotUnlocked(game, id);
        const lock = TEAPOT_LOCKS[id];
        return (
          <button key={id} type="button" class={`chip ${cur === id ? 'on' : ''} ${open ? '' : 'locked-chip'}`} aria-pressed={cur === id}
            disabled={!open} title={!open && lock ? fill(L.pot.locked, { how: L.pot.locks[lock] }) : undefined}
            onClick={() => apply({ [field]: id } as Partial<TeapotStyle>)}>
            {!open && <svg class="lock-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="2" fill="currentColor" /><path d="M5 7 V5 a3 3 0 0 1 6 0 V7" fill="none" stroke="currentColor" stroke-width="2" /></svg>}{names[id]}
            {!open && lock && <span class="sr-only"> · {fill(L.pot.locked, { how: L.pot.locks[lock] })}</span>}
          </button>
        );
      })}
    </div>
    );
}

export function TeapotStyler() {
  const { L, fill } = useL();
  const t = game.teapot;
  const apply = (change: Partial<TeapotStyle>) => {
    if (setTeapot(game, { ...t, ...change })) {
      play('page');
      notify();
    }
  };

  // Name ohne Klickgeräusch bei jedem Tastendruck übernehmen.
  const applyName = (name: string) => { if (setTeapot(game, { ...t, name })) notify(); };
  const lockedHints = [...TEAPOT_PATTERNS, ...TEAPOT_FACES, ...TEAPOT_HATS, ...TEAPOT_ACCS].filter((id) => !teapotUnlocked(game, id) && TEAPOT_LOCKS[id]);

  return (
    <Modal title={L.pot.title} wide>
      <p class="muted">{L.pot.intro}</p>
      <div class="styler">
        <div class="styler-preview"><Teapot look={t} />{t.name && <span class="pot-name in-preview">{t.name}</span>}</div>
        <div class="styler-options">
          <fieldset>
            <legend>{L.meins.name}</legend>
            <input class="text-input" type="text" value={t.name ?? ''} maxLength={TEAPOT_NAME_MAX} placeholder={L.meins.namePlaceholder}
              aria-label={L.meins.name} onInput={(e) => applyName((e.target as HTMLInputElement).value)} />
            <small class="muted">{L.meins.nameHint}</small>
          </fieldset>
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
          <fieldset><legend>{L.pot.pattern}</legend><Options t={t} apply={apply} field="pattern" ids={TEAPOT_PATTERNS} names={L.pot.patterns} /></fieldset>
          <fieldset>
            <legend>{L.meins.accent}</legend>
            <div class="chips">
              {TEAPOT_ACCENTS.map((c, i) => (
                <button key={i} type="button" class={`swatch ${i === 0 ? 'swatch-classic' : ''} ${(t.accent ?? 0) === i ? 'on' : ''}`} style={c ? { background: c } : undefined}
                  aria-pressed={(t.accent ?? 0) === i} title={i === 0 ? L.meins.classic : undefined}
                  aria-label={`${L.meins.accent}: ${i === 0 ? L.meins.classic : fill(L.pot.color, { n: i })}`} onClick={() => apply({ accent: i })} />
              ))}
            </div>
          </fieldset>
          <fieldset><legend>{L.pot.face}</legend><Options t={t} apply={apply} field="face" ids={TEAPOT_FACES} names={L.pot.faces} /></fieldset>
          <fieldset><legend>{L.pot.hat}</legend><Options t={t} apply={apply} field="hat" ids={TEAPOT_HATS} names={L.pot.hats} /></fieldset>
          <fieldset><legend>{L.meins.acc}</legend><Options t={t} apply={apply} field="acc" ids={TEAPOT_ACCS} names={L.meins.accs} /></fieldset>
          {lockedHints.length > 0 && (
            <ul class="lock-list small-text muted">
              {lockedHints.map((id) => <li key={id}>{fill(L.pot.locked, { how: L.pot.locks[TEAPOT_LOCKS[id]!] })}</li>)}
            </ul>
          )}
          <button type="button" class="btn ghost" onClick={() => apply({ ...DEFAULT_TEAPOT, name: t.name })}>{L.pot.reset}</button>
        </div>
      </div>
    </Modal>
  );
}
