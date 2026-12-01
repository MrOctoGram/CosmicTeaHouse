// Aufgabenbuch: alles, was gerade ansteht, in einer einfachen Liste.
import { SPECIES, SpeciesId } from '../game/data';
import { canArrive } from '../game/far';
import {
  MAIN_CHAPTERS, QUESTS, chatFor, hasArrived, mainReady, mainHint, orderSatisfied, questFor, questProgress,
  regularPresent, unreadChapter,
} from '../game/engine';
import type { Dict } from '../i18n';
import { game } from '../store';
import { GUESTS } from './art';
import { OpaOolong } from './characters';
import { ActIcon, ActId, activities } from './Activities';
import { QuestBar } from './Campaign';
import { FestFace, FestFaceArt, festTaskRows } from './Festivals';
import { orderText } from './Orders';
import { Modal } from './Modal';
import { useL } from './hooks';
import { ModalState, closeModal, openModal } from './uistate';

type Face = { species: SpeciesId } | { act: ActId } | { opa: true } | FestFace;
export interface TaskRow {
  key: string;
  face: Face;
  title: string;
  sub?: string;
  progress?: { n: number; total: number };
  btn?: { label: string; open: ModalState };
  /** Sofort erledigbar (oben, mit hervorgehobenem Knopf, zählt fürs Abzeichen). */
  now: boolean;
}

type Fill = (t: string, p: Record<string, string | number>) => string;

/** Reine Datensammlung, damit Knopf-Abzeichen und Fenster dieselbe Liste nutzen. */
export function taskRows(L: Dict, fill: Fill): TaskRow[] {
  const T = L.v1.tasks;
  const S = L.story;
  const rows: TaskRow[] = [];
  const s = game;

  // Hauptgeschichte
  const main = s.story.main;
  if (main < MAIN_CHAPTERS) {
    const ready = mainReady(s);
    const hint = mainHint(s);
    rows.push({
      key: 'main', face: { opa: true }, now: ready,
      title: fill(ready ? T.mainReady : T.mainNext, { n: main + 1 }),
      sub: ready ? S.chapters[main].title : hint ? S.hints[hint] : undefined,
      btn: ready ? { label: T.read, open: { kind: 'campaign', chapter: main } } : undefined,
    });
  }

  for (const sp of SPECIES) {
    if (!hasArrived(s, sp.id)) continue;
    const name = L.species[sp.id].regular;
    if (unreadChapter(s, sp.id)) {
      rows.push({ key: `story-${sp.id}`, face: { species: sp.id }, now: true, title: fill(T.guestStory, { name }),
        btn: { label: T.read, open: { kind: 'story', species: sp.id, chapter: s.readChapters[sp.id] } } });
    }
    if (chatFor(s, sp.id) !== null) {
      rows.push({ key: `chat-${sp.id}`, face: { species: sp.id }, now: true, title: fill(T.chat, { name }),
        btn: { label: T.talk, open: { kind: 'chat', species: sp.id } } });
    }
  }

  // Bitten der Gäste: angeboten, laufend oder fertig.
  for (const q of QUESTS) {
    const e = s.story.quests[q.id];
    if (e?.st === 'done') continue;
    const v = questFor(s, q.species);
    const mine = v?.id === q.id ? v : null;
    if (!mine && e?.st !== 'active') continue;
    const name = L.species[q.species].regular;
    const here = regularPresent(s, q.species);
    const qt = S.quests[q.id];
    const goal = fill(qt.goal, { n: q.n });
    if (mine?.st === 'offer') {
      rows.push({ key: q.id, face: { species: q.species }, now: true, title: fill(T.questOffer, { name }), sub: qt.title,
        btn: { label: T.look, open: { kind: 'quest', species: q.species } } });
    } else if (mine?.st === 'ready') {
      rows.push({ key: q.id, face: { species: q.species }, now: true, title: fill(T.questReady, { title: qt.title }), sub: name,
        btn: { label: T.handIn, open: { kind: 'quest', species: q.species } } });
    } else {
      rows.push({ key: q.id, face: { species: q.species }, now: false, title: qt.title,
        sub: here ? goal : `${goal} · ${name} ${T.away}`, progress: { n: questProgress(s, q.id), total: q.n } });
    }
  }

  // Bestellungen
  for (const o of s.orders.list) {
    const ok = orderSatisfied(s, o);
    const t = orderText(o, L, fill);
    rows.push({ key: `order-${o.id}`, face: { species: o.species }, now: ok,
      title: fill(T.order, { name: L.species[o.species].regular, want: t.want }),
      sub: ok ? undefined : `${L.v1.orders.missing}: ${t.missing}`,
      btn: { label: ok ? T.serve : T.look, open: { kind: 'orders' } } });
  }

  // Bereite Aktivitäten
  for (const a of activities()) {
    if (!a.unlocked || !a.ready) continue;
    rows.push({ key: `act-${a.id}`, face: { act: a.id }, now: true,
      title: fill(T.activity, { name: L.v1.activities.names[a.id] }), btn: { label: T.play, open: { kind: a.id } } });
  }

  // v1.20 Feste und Wochenereignisse
  for (const r of festTaskRows(L, fill)) {
    rows.push({ key: r.key, face: r.face, now: r.now, title: r.title, sub: r.sub, progress: r.progress,
      btn: { label: r.btn?.label ?? L.feste.title, open: r.key === 'fest-visit' ? { kind: 'festVisit' } : { kind: 'fest' } } });
  }

  // Nächster Gast als langfristiges Ziel
  const next = SPECIES.find((sp) => !hasArrived(s, sp.id) && canArrive(s, sp.id));
  if (next) {
    rows.push({ key: 'goal', face: { species: next.id }, now: false, title: T.goal,
      sub: L.species[next.id].name, progress: { n: Math.min(s.totalEarned, next.threshold), total: next.threshold } });
  }

  return [...rows.filter((r) => r.now), ...rows.filter((r) => !r.now)];
}

export function tasksWaiting(L: Dict, fill: Fill): number {
  return taskRows(L, fill).filter((r) => r.now).length;
}

function TaskFace({ face }: { face: Face }) {
  if ('opa' in face) return <OpaOolong class="task-face" />;
  if ('act' in face) return <ActIcon id={face.act} class="task-face" />;
  if ('fest' in face || 'week' in face) return <FestFaceArt face={face} class="task-face" />;
  const G = GUESTS[face.species];
  return <G class="task-face" />;
}

function GoalBar({ n, total }: { n: number; total: number }) {
  const { f } = useL();
  return (
    <div class="quest-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={n}>
      <span style={{ width: `${Math.min(1, n / total) * 100}%` }} />
      <em>{f(n)} / {f(total)}</em>
    </div>
  );
}

function TaskItem({ r }: { r: TaskRow }) {
  return (
    <li class={`task ${r.now ? 'now' : ''}`}>
      <TaskFace face={r.face} />
      <div class="task-main">
        <strong>{r.title}</strong>
        {r.sub && <span class="muted small-text">{r.sub}</span>}
        {r.progress && (r.key === 'goal' ? <GoalBar {...r.progress} /> : <QuestBar {...r.progress} />)}
      </div>
      {r.btn && (
        <button type="button" class={`btn small ${r.now ? 'primary' : 'ghost'}`} onClick={() => { closeModal(); openModal(r.btn!.open); }}>
          {r.btn.label}
        </button>
      )}
    </li>
  );
}

export function TasksModal() {
  const { L, fill } = useL();
  const T = L.v1.tasks;
  const rows = taskRows(L, fill);
  const now = rows.filter((r) => r.now);
  const later = rows.filter((r) => !r.now);
  return (
    <Modal title={T.title}>
      <p class="muted">{T.intro}</p>
      {rows.length === 0 && <p>{T.none}</p>}
      {now.length > 0 && <h3 class="task-head">{T.now}</h3>}
      {now.length > 0 && <ul class="task-list">{now.map((r) => <TaskItem key={r.key} r={r} />)}</ul>}
      {later.length > 0 && <h3 class="task-head">{T.running}</h3>}
      {later.length > 0 && <ul class="task-list">{later.map((r) => <TaskItem key={r.key} r={r} />)}</ul>}
      <button type="button" class="link-btn" onClick={() => { closeModal(); openModal({ kind: 'storybook' }); }}>{T.storybook}</button>
    </Modal>
  );
}

export function TasksButton() {
  const { L, fill } = useL();
  const n = tasksWaiting(L, fill);
  return (
    <button type="button" class={`scene-btn tasks-btn ${n ? 'has-ready' : ''}`} onClick={() => openModal({ kind: 'tasks' })}
      aria-label={n ? `${L.v1.tasks.button} · ${n}` : L.v1.tasks.button} title={L.v1.tasks.button}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 8 l1.5 1.5 l3 -3 M8 14 l1.5 1.5 l3 -3 M15 9 h1.5 M15 15 h1.5" />
      </svg>
      <span class="act-label">{L.v1.tasks.button}</span>
      {n > 0 && <span class="act-badge">{n}</span>}
    </button>
  );
}
