// v1.20 Einführungen: eine kleine Karte beim ersten Besuch, danach ein unauffälliger „Kurz erklärt“-Knopf.
import { useState } from 'preact/hooks';
import { play } from '../audio';
import { useL } from './hooks';
import { IntroId, introSeen, markIntro } from './collections';

export function PlaceIntro({ id, help = true }: { id: IntroId; help?: boolean }) {
  const { L } = useL();
  const [again, setAgain] = useState(false);
  const [open, setOpen] = useState(false);
  const t = L.orient.intros[id];
  if (introSeen(id) && !again) {
    return help ? (
      <button type="button" class="link-btn intro-help" onClick={() => { play('page'); setAgain(true); }} aria-label={`${L.orient.introHelp}: ${t.title}`}>
        <span aria-hidden="true">?</span> {L.orient.introHelp}
      </button>
    ) : null;
  }
  return (
    <aside class={`intro-card ${open ? 'open' : ''}`} role="note">
      <svg viewBox="0 0 40 40" class="intro-ico" aria-hidden="true">
        <circle cx="20" cy="20" r="16" fill="#FFE08A" stroke="#3B2A2F" stroke-width="3" />
        <path d="M15 16 q0 -6 5 -6 q5 0 5 5 q0 3 -4 5 v3" fill="none" stroke="#3B2A2F" stroke-width="3" stroke-linecap="round" />
        <circle cx="21" cy="28" r="2" fill="#3B2A2F" />
      </svg>
      <div>
        <strong>{t.title}</strong>
        <p>{t.text}</p>
        {/* Auf dem Handy ist die Karte zuerst kompakt, damit Kanne und Szene sichtbar bleiben. */}
        <button type="button" class="link-btn intro-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? L.orient.introLess : L.orient.introMore}</button>
      </div>
      <button type="button" class="btn small" onClick={() => { play('page'); markIntro(id); setAgain(false); }}>{L.orient.introGotIt}</button>
    </aside>
  );
}
