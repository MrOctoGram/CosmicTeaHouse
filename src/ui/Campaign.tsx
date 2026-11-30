// v1.1 Kampagne: Hauptgeschichte als Gesprächsszene, Bitten der Gäste, Plaudereien und das Geschichtenbuch.
import { useEffect, useRef, useState } from 'preact/hooks';
import { SPECIES, SpeciesId } from '../game/data';
import {
  CHATS_PER_SPECIES, MAIN_CHAPTERS, QUESTS, acceptQuest, chatFor, completeQuest, finishChat, finishMain, hasArrived,
  mainChoice, mainHint, mainReady, questDef, questFor, questProgress, regularPresent,
} from '../game/engine';
import type { Line, Speaker } from '../i18n/story.de';
import { game, notify } from '../store';
import { play } from '../audio';
import { GUESTS } from './art';
import { Bitterblatt, Kruemel, OpaOolong } from './characters';
import { Modal } from './Modal';
import { useL } from './hooks';
import { closeModal, openModal } from './uistate';

/** Kleines Porträt für eine Gesprächszeile. Bitterblatt wird nach der Versöhnung weicher. */
function Portrait({ who, soft }: { who: Speaker; soft?: boolean }) {
  if (who === 'narr') return null;
  if (who === 'bitter') return <Bitterblatt class="talk-face" mood={soft ? 'soft' : 'grim'} />;
  if (who === 'opa') return <OpaOolong class="talk-face" />;
  if (who === 'kruemel') return <Kruemel class="talk-face" />;
  const G = GUESTS[who];
  return <G class="talk-face" />;
}

function useSpeakerName() {
  const { L } = useL();
  return (who: Speaker) => who === 'narr' ? '' : (who === 'bitter' || who === 'opa' || who === 'kruemel') ? L.story.names[who] : L.species[who].regular;
}

/** Neue Zeilen sanft ins Bild rollen. */
function useAutoScroll(n: number) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && n > 1) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [n]);
  return ref;
}

/** Eine Gesprächszeile: Erzähltext mittig, Figuren mit Porträt und Sprechblase (abwechselnd links und rechts). */
function TalkLine({ line, side, soft, echo }: { line: Line; side: 0 | 1; soft?: boolean; echo?: boolean }) {
  const name = useSpeakerName();
  if (line.who === 'narr') return <p class={`talk-narr ${echo ? 'echo' : ''}`}>{line.text}</p>;
  return (
    <div class={`talk-row ${side ? 'right' : ''} ${echo ? 'echo' : ''} who-${line.who}`}>
      <Portrait who={line.who} soft={soft} />
      <div class="talk-bubble">
        <span class="talk-name">{name(line.who)}</span>
        <p>{line.text}</p>
      </div>
    </div>
  );
}

/** Zeilen nacheinander aufdecken: Antippen oder „Weiter“ zeigt die nächste. */
function Talk({ lines, soft, done, echoFrom = Infinity }: { lines: Line[]; soft?: boolean; done?: boolean; echoFrom?: number }) {
  const { L } = useL();
  const [shown, setShown] = useState(done ? lines.length : 1);
  const n = done ? lines.length : shown;
  const scroller = useAutoScroll(n);
  // Figuren wechseln die Seite, sobald jemand anderes spricht; Erzähltext zählt nicht.
  const sides: (0 | 1)[] = [];
  let last: Speaker | null = null;
  let side: 0 | 1 = 0;
  for (const l of lines) {
    if (l.who !== 'narr') {
      if (last !== null && l.who !== last) side = side ? 0 : 1;
      last = l.who;
    }
    sides.push(side);
  }
  return (
    <div class="talk" ref={scroller} onClick={() => n < lines.length && setShown(n + 1)}>
      {lines.slice(0, n).map((l, i) => <TalkLine key={i} line={l} side={sides[i]} soft={soft} echo={i >= echoFrom} />)}
      {n < lines.length && (
        <button type="button" class="btn ghost talk-next" onClick={(e) => { e.stopPropagation(); setShown(n + 1); play('page'); }}>{L.story.ui.continue} ›</button>
      )}
    </div>
  );
}
const talkDone = (lines: Line[], el: number) => el >= lines.length;

/** Zeilen aus früheren Antworten der Hauptgeschichte („c:Kapitel:Antwort“). */
function echoLines(echo: Record<string, Line>): Line[] {
  return Object.entries(echo).filter(([key]) => {
    const [, ch, choice] = key.split(':');
    return mainChoice(game, Number(ch)) === Number(choice);
  }).map(([, l]) => l);
}

export function MainChapterModal({ chapter }: { chapter: number }) {
  const { L, f, fill } = useL();
  const T = L.story;
  const ch = T.chapters[chapter];
  const replay = chapter < game.story.main;
  const [picked, setPicked] = useState<number | undefined>(replay ? mainChoice(game, chapter) : undefined);
  const [reward, setReward] = useState(0);
  const [revealed, setRevealed] = useState(replay);
  if (!ch) return null;
  const echoes = echoLines(ch.echo);
  const lines = [...ch.lines, ...echoes];
  const showChoices = revealed || lines.length <= 1;
  const soft = chapter >= 6;
  const answer = (i: number) => {
    const r = finishMain(game, chapter, i);
    setPicked(i);
    setReward(r);
    play(chapter === MAIN_CHAPTERS - 1 ? 'discover' : 'page');
    notify();
  };
  return (
    <Modal title={`${T.ui.mainHead} · ${fill(T.ui.chapterN, { n: chapter + 1 })}`} wide>
      <div class="campaign">
        <h3 class="campaign-title">{ch.title}</h3>
        <TalkReveal lines={lines} soft={soft} done={replay} echoFrom={ch.lines.length} onAll={() => setRevealed(true)} />
        {showChoices && picked === undefined && (
          <div class="story-choices" role="group" aria-label={T.ui.yourAnswer}>
            <p class="choice-label">{T.ui.yourAnswer}</p>
            {ch.choices.map((c, i) => <button key={i} type="button" class="btn choice" onClick={() => answer(i)}>{c.label}</button>)}
          </div>
        )}
        {picked !== undefined && (
          <div class="story-reply" role="status">
            <p class="muted small-text">{T.ui.youSaid} <em>{ch.choices[picked].label}</em></p>
            <Talk lines={ch.choices[picked].reply} soft={soft} done />
            {reward > 0 && <p class="campaign-reward">{fill(T.ui.reward, { n: f(reward) })}</p>}
            {chapter === MAIN_CHAPTERS - 1 && <p class="campaign-end">{T.ui.toBeContinued}</p>}
            <button type="button" class="btn primary" onClick={closeModal}>{T.ui.continue}</button>
          </div>
        )}
      </div>
    </Modal>
  );
}

/** Wie Talk, meldet aber, sobald alle Zeilen zu sehen sind. */
function TalkReveal({ lines, soft, done, echoFrom, onAll }: { lines: Line[]; soft?: boolean; done?: boolean; echoFrom?: number; onAll: () => void }) {
  const { L } = useL();
  const [shown, setShown] = useState(done ? lines.length : 1);
  const n = done ? lines.length : shown;
  const scroller = useAutoScroll(n);
  const next = () => {
    if (n >= lines.length) return;
    setShown(n + 1);
    play('page');
    if (talkDone(lines, n + 1)) onAll();
  };
  const sides: (0 | 1)[] = [];
  let last: Speaker | null = null;
  let side: 0 | 1 = 0;
  for (const l of lines) {
    if (l.who !== 'narr') {
      if (last !== null && l.who !== last) side = side ? 0 : 1;
      last = l.who;
    }
    sides.push(side);
  }
  return (
    <div class="talk" ref={scroller} onClick={next}>
      {lines.slice(0, n).map((l, i) => <TalkLine key={i} line={l} side={sides[i]} soft={soft} echo={echoFrom !== undefined && i >= echoFrom} />)}
      {n < lines.length && (
        <button type="button" class="btn ghost talk-next" onClick={(e) => { e.stopPropagation(); next(); }}>{L.story.ui.continue} ›</button>
      )}
    </div>
  );
}

export function QuestModal({ species }: { species: SpeciesId }) {
  const { L, f, fill } = useL();
  const T = L.story;
  const [doneId, setDoneId] = useState<string | null>(null);
  const [reward, setReward] = useState(0);
  const view = questFor(game, species);
  const id = doneId ?? view?.id;
  if (!id) return null;
  const q = questDef(id);
  const text = T.quests[id];
  const goal = fill(text.goal, { n: q.n });
  const prog = questProgress(game, id);
  return (
    <Modal title={`${L.species[species].regular} · ${text.title}`}>
      <div class="campaign quest">
        {doneId ? (
          <>
            <Talk lines={text.thanks} />
            <p class="campaign-reward">{fill(T.ui.rewardFavor, { n: f(reward) })}</p>
            <button type="button" class="btn primary" onClick={closeModal}>{T.ui.continue}</button>
          </>
        ) : view?.st === 'offer' ? (
          <>
            <Talk lines={text.ask} done />
            <p class="quest-goal">{goal}</p>
            <div class="row">
              <button type="button" class="btn primary" onClick={() => { if (acceptQuest(game, id)) { play('page'); notify(); closeModal(); } }}>{T.ui.questAccept}</button>
              <button type="button" class="btn ghost" onClick={closeModal}>{T.ui.questLater}</button>
            </div>
          </>
        ) : view?.st === 'ready' ? (
          <>
            <TalkLine line={{ who: species, text: goal }} side={0} />
            <button type="button" class="btn primary" onClick={() => { const r = completeQuest(game, id); if (r) { setReward(r); setDoneId(id); play('discover'); notify(); } }}>{T.ui.questTurnIn}</button>
          </>
        ) : (
          <>
            <Talk lines={text.ask} done />
            <p class="quest-goal">{goal}</p>
            <QuestBar n={prog} total={q.n} />
            <button type="button" class="btn ghost" onClick={closeModal}>{T.ui.close}</button>
          </>
        )}
      </div>
    </Modal>
  );
}

function QuestBar({ n, total }: { n: number; total: number }) {
  const { L, fill } = useL();
  return (
    <div class="quest-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={n}>
      <span style={{ width: `${(n / total) * 100}%` }} />
      <em>{fill(L.story.ui.questProgress, { n, total })}</em>
    </div>
  );
}

export function ChatModal({ species }: { species: SpeciesId }) {
  const { L, f, fill } = useL();
  const T = L.story;
  const [id] = useState(() => chatFor(game, species));
  const [picked, setPicked] = useState<number | null>(null);
  const [reward, setReward] = useState(0);
  if (id === null) return null;
  const chat = T.chats[species][id];
  return (
    <Modal title={L.species[species].regular}>
      <div class="campaign chat">
        <TalkLine line={{ who: species, text: chat.line }} side={0} />
        {picked === null ? (
          <div class="story-choices">
            {chat.choices.map((c, i) => (
              <button key={i} type="button" class="btn choice" onClick={() => { setReward(finishChat(game, species)); setPicked(i); play('page'); notify(); }}>{c.label}</button>
            ))}
          </div>
        ) : (
          <>
            <p class="talk-me">{chat.choices[picked].label}</p>
            <TalkLine line={{ who: species, text: chat.choices[picked].reply }} side={0} />
            {reward > 0 && <p class="campaign-reward">{fill(T.ui.rewardFavor, { n: f(reward) })}</p>}
            <button type="button" class="btn primary" onClick={closeModal}>{T.ui.continue}</button>
          </>
        )}
      </div>
    </Modal>
  );
}

/** Was über einem Stammgast schwebt: Bitte (!, ✓) oder Plauderei (…). */
export type GuestCue = { kind: 'quest-offer' | 'quest-ready' | 'chat'; open: () => void; label: string } | null;
export function guestCue(sp: SpeciesId, L: ReturnType<typeof useL>['L'], fill: ReturnType<typeof useL>['fill']): GuestCue {
  const name = L.species[sp].regular;
  const q = questFor(game, sp);
  if (q?.st === 'ready') return { kind: 'quest-ready', open: () => openModal({ kind: 'quest', species: sp }), label: fill(L.story.ui.questReadyToast, { name }) };
  if (q?.st === 'offer') return { kind: 'quest-offer', open: () => openModal({ kind: 'quest', species: sp }), label: fill(L.story.ui.questBubble, { name }) };
  if (chatFor(game, sp) !== null) return { kind: 'chat', open: () => openModal({ kind: 'chat', species: sp }), label: fill(L.story.ui.chatBubble, { name }) };
  return null;
}

export function CueBubble({ cue }: { cue: NonNullable<GuestCue> }) {
  return (
    <button type="button" class={`bubble cue cue-${cue.kind}`} onClick={cue.open} aria-label={cue.label} title={cue.label}>
      <svg viewBox="0 0 40 34" width="40" height="34" aria-hidden="true">
        <path d="M4 4 h32 v18 h-18 l-8 8 v-8 h-6 z" fill={cue.kind === 'chat' ? '#FFFFFF' : '#FFD447'} stroke="#3B2A2F" stroke-width="3" stroke-linejoin="round" />
        {cue.kind === 'quest-offer' && <path d="M20 8 v7 M20 18.5 v.5" stroke="#3B2A2F" stroke-width="3.4" stroke-linecap="round" />}
        {cue.kind === 'quest-ready' && <path d="M13 13 l5 5 l9 -9" fill="none" stroke="#3B2A2F" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" />}
        {cue.kind === 'chat' && <path d="M12 13 q8 -6 16 0" fill="none" stroke="#3B2A2F" stroke-width="3" stroke-linecap="round" />}
      </svg>
    </button>
  );
}

/** Wie viele Dinge im Geschichtenbuch gerade auf dich warten (neues Kapitel, abzugebende Bitten). */
export function storyWaiting(): number {
  return (mainReady(game) ? 1 : 0) + SPECIES.filter((sp) => questFor(game, sp.id)?.st === 'ready').length;
}

export function StoryButton() {
  const { L } = useL();
  const n = storyWaiting();
  const ready = mainReady(game);
  return (
    <button type="button" class={`scene-btn story-btn ${n ? 'has-ready' : ''}`}
      onClick={() => openModal(ready ? { kind: 'campaign', chapter: game.story.main } : { kind: 'storybook' })}
      aria-label={ready ? L.story.ui.chapterReady : L.story.ui.bookTitle} title={ready ? L.story.ui.chapterReady : L.story.ui.bookTitle}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 5 q4 -2 8 1 v14 q-4 -3 -8 -1 z" /><path d="M20 5 q-4 -2 -8 1 v14 q4 -3 8 -1 z" />
      </svg>
      <span class="act-label">{L.story.ui.bookOpen}</span>
      {n > 0 && <span class="act-badge">{n}</span>}
    </button>
  );
}

export function StoryBook() {
  const { L, fill } = useL();
  const T = L.story;
  const main = game.story.main;
  const ready = mainReady(game);
  const hint = mainHint(game);
  const chatsHeard = game.story.chats.length;
  const chatsTotal = SPECIES.filter((sp) => hasArrived(game, sp.id)).length * CHATS_PER_SPECIES;
  return (
    <Modal title={T.ui.bookTitle} wide>
      <p class="muted">{T.ui.bookSub}</p>
      <section class="book-sec">
        <div class="book-head">
          <OpaOolong class="book-face" />
          <h3>{T.ui.mainHead}</h3>
        </div>
        <ol class="book-chapters">
          {T.chapters.map((c, i) => {
            const done = i < main;
            const now = i === main && ready;
            return (
              <li key={i} class={done ? 'done' : now ? 'now' : 'locked'}>
                <span class="book-n">{i + 1}</span>
                <span class="book-t">{done || now ? c.title : T.ui.locked}</span>
                {(done || now) && (
                  <button type="button" class={`btn small ${now ? 'primary' : 'ghost'}`} onClick={() => { closeModal(); openModal({ kind: 'campaign', chapter: i }); }}>
                    {now ? T.ui.read : T.ui.reread}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        {main >= MAIN_CHAPTERS ? <p class="book-hint done">{T.ui.finished}</p>
          : !ready && hint && <p class="book-hint"><strong>{T.ui.nextHint}</strong> {T.hints[hint]}</p>}
      </section>
      <section class="book-sec">
        <h3>{T.ui.questsHead}</h3>
        <QuestList />
      </section>
      <section class="book-sec">
        <h3>{T.ui.chatsHead}</h3>
        <p class="muted">{fill(T.ui.chatsCount, { n: chatsHeard, total: chatsTotal })}</p>
      </section>
    </Modal>
  );
}

function QuestList() {
  const { L, fill } = useL();
  const T = L.story;
  const rows = QUESTS.filter((q) => game.story.quests[q.id] || questFor(game, q.species)?.id === q.id);
  if (!rows.length) return <p class="muted">{T.ui.questsNone}</p>;
  return (
    <ul class="book-quests">
      {rows.map((q) => {
        const e = game.story.quests[q.id];
        const v = questFor(game, q.species);
        const st = e?.st === 'done' ? 'done' : v?.id === q.id ? v.st : e ? 'active' : 'offer';
        const label = st === 'done' ? T.ui.questDone : st === 'ready' ? T.ui.questReady : st === 'active' ? T.ui.questActive : T.ui.questOffer;
        const G = GUESTS[q.species];
        const canOpen = st !== 'done' && regularPresent(game, q.species) && v?.id === q.id;
        return (
          <li key={q.id} class={`book-quest st-${st}`}>
            <G class="book-face small" />
            <div>
              <strong>{T.quests[q.id].title}</strong>
              <span class="muted small-text">{fill(T.quests[q.id].goal, { n: q.n })}</span>
              {st === 'active' && <QuestBar n={questProgress(game, q.id)} total={q.n} />}
            </div>
            {canOpen ? (
              <button type="button" class={`btn small ${st === 'ready' ? 'primary' : 'ghost'}`} onClick={() => { closeModal(); openModal({ kind: 'quest', species: q.species }); }}>{label}</button>
            ) : <span class={`book-state st-${st}`}>{label}</span>}
          </li>
        );
      })}
    </ul>
  );
}
