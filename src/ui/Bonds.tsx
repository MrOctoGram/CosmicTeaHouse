// v1.20 „Am Tresen verbandelt“: Szenen zwischen Stammgästen, Quarz und Funkel, Geburtstage, Würfelrunde, Schach,
// dazu der Abschnitt „Wer mit wem“ im Geschichtenbuch.
import { useEffect, useRef, useState } from 'preact/hooks';
import { CORE_SPECIES, SPECIES, SpeciesId } from '../game/data';
import { hasArrived, regularPresent } from '../game/engine';
import {
  BIRTHDAYS, BOND_MOMENTS_MAX, BOND_STEPS, BondCue, CHESS_DAYS, LOVE_GLIMMER, LOVE_STEPS, LOVE_WEDDING, PAIRS, PairId,
  birthdayDone, birthdayToday, bondCue, bondMoments, bondsOf, celebrateBirthday, chessView, coupleVisible, cueKey,
  daysUntilBirthday, diceWinner, echoChosen, finishBond, pairDef, pairReady, pairSteps, weddingDecor,
} from '../game/bonds';
import type { BLine, BondScene, BondSpeaker } from '../i18n/bonds.de';
import type { Dict } from '../i18n';
import { game, notify, settings } from '../store';
import { play } from '../audio';
import { GUESTS } from './art';
import { CakeArt, CakeBubbleArt, ChessArt, DiceCupArt, Funkel, Glimmer, HEAD_TOP, Heart, HeartBubbleArt, PartyHat, Quarz, WeddingGarland } from './bondsArt';
import { Modal } from './Modal';
import { useL } from './hooks';
import { closeModal, openModal, toast } from './uistate';

const pairName = (L: Dict, id: PairId) => {
  const p = pairDef(id);
  return `${L.species[p.a].regular}${L.listJoin}${L.species[p.b].regular}`;
};

export function sceneOf(L: Dict, cue: NonNullable<BondCue>): BondScene {
  return cue.kind === 'pair' ? L.bonds.pairs[cue.pair][cue.step] : L.bonds.love[cue.step];
}

// ---------- Gesprächsszene ----------

function Face({ who }: { who: BondSpeaker }) {
  if (who === 'narr') return null;
  if (who === 'quarz') return <Quarz class="talk-face" />;
  if (who === 'funkel') return <Funkel class="talk-face" />;
  if (who === 'glimmer') return <span class="talk-face glimmer-face"><Glimmer /></span>;
  const G = GUESTS[who];
  return <G class="talk-face" />;
}

function speakerName(L: Dict, who: BondSpeaker): string {
  if (who === 'narr') return '';
  if (who === 'quarz' || who === 'funkel' || who === 'glimmer') return L.bonds.names[who];
  return L.species[who].regular;
}

/** Figuren wechseln die Seite, sobald jemand anderes spricht; Erzähltext zählt nicht. */
function sidesOf(lines: BLine[]): (0 | 1)[] {
  const out: (0 | 1)[] = [];
  let last: BondSpeaker | null = null;
  let side: 0 | 1 = 0;
  for (const l of lines) {
    if (l.who !== 'narr') {
      if (last !== null && l.who !== last) side = side ? 0 : 1;
      last = l.who;
    }
    out.push(side);
  }
  return out;
}

function BondLine({ line, side, echo }: { line: BLine; side: 0 | 1; echo?: boolean }) {
  const { L } = useL();
  if (line.who === 'narr') return <p class={`talk-narr ${echo ? 'echo' : ''}`}>{line.text}</p>;
  return (
    <div class={`talk-row ${side ? 'right' : ''} ${echo ? 'echo' : ''} who-${line.who}`}>
      <Face who={line.who} />
      <div class="talk-bubble">
        <span class="talk-name">{speakerName(L, line.who)}</span>
        <p>{line.text}</p>
      </div>
    </div>
  );
}

function BondTalk({ lines, done, echoFrom = Infinity, onAll }: { lines: BLine[]; done?: boolean; echoFrom?: number; onAll?: () => void }) {
  const { L } = useL();
  const [shown, setShown] = useState(done ? lines.length : 1);
  const n = done ? lines.length : shown;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && n > 1) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    if (n >= lines.length) onAll?.();
  }, [n]);
  const next = () => { if (n < lines.length) { setShown(n + 1); play('page'); } };
  const sides = sidesOf(lines);
  return (
    <div class="talk" ref={ref} onClick={next}>
      {lines.slice(0, n).map((l, i) => <BondLine key={i} line={l} side={sides[i]} echo={i >= echoFrom} />)}
      {n < lines.length && <button type="button" class="btn ghost talk-next" onClick={(e) => { e.stopPropagation(); next(); }}>{L.story.ui.continue} ›</button>}
    </div>
  );
}

export type BondModalProps = { pair?: PairId; love?: boolean; step: number; replay?: boolean };

/** Eine Szene zwischen zwei Gästen (oder aus der Liebesgeschichte) mit Antwortwahl. */
export function BondSceneModal({ pair, love, step, replay }: BondModalProps) {
  const { L, f, fill } = useL();
  const cue: NonNullable<BondCue> = love ? { kind: 'love', step } : { kind: 'pair', pair: pair!, step };
  const key = cueKey(cue);
  const scene = sceneOf(L, cue);
  const stored = bondsOf(game).choices[key];
  const [picked, setPicked] = useState<number | undefined>(replay ? stored : undefined);
  const [reward, setReward] = useState(0);
  const [revealed, setRevealed] = useState(!!replay);
  if (!scene) return null;
  const echoes = Object.entries(scene.echo).filter(([k]) => echoChosen(game, k)).map(([, l]) => l);
  const lines = [...scene.lines, ...echoes];
  const title = love ? L.bonds.ui.loveHead : pairName(L, pair!);
  const answer = (i: number) => {
    const r = finishBond(game, cue, i);
    if (!r && !replay) return;
    setPicked(i);
    setReward(r);
    play(love && step === LOVE_WEDDING - 1 ? 'discover' : 'page');
    notify();
  };
  return (
    <Modal title={`${title} · ${scene.title}`} wide>
      <div class="campaign bond-scene">
        <BondTalk lines={lines} done={replay} echoFrom={scene.lines.length} onAll={() => setRevealed(true)} />
        {revealed && picked === undefined && !replay && (
          <div class="story-choices" role="group" aria-label={L.story.ui.yourAnswer}>
            <p class="choice-label">{L.story.ui.yourAnswer}</p>
            {scene.choices.map((c, i) => <button key={i} type="button" class="btn choice" onClick={() => answer(i)}>{c.label}</button>)}
          </div>
        )}
        {picked !== undefined && scene.choices[picked] && (
          <div class="story-reply" role="status">
            <p class="muted small-text">{L.story.ui.youSaid} <em>{scene.choices[picked].label}</em></p>
            <BondTalk lines={scene.choices[picked].reply} done={!!replay} />
            {reward > 0 && <p class="campaign-reward">{fill(L.bonds.ui.reward, { n: f(reward) })}</p>}
            <button type="button" class="btn primary" onClick={closeModal}>{L.story.ui.continue}</button>
          </div>
        )}
        {replay && picked === undefined && <button type="button" class="btn primary" onClick={closeModal}>{L.story.ui.close}</button>}
      </div>
    </Modal>
  );
}

export function openCue(cue: NonNullable<BondCue>) {
  openModal(cue.kind === 'pair' ? { kind: 'bond', pair: cue.pair, step: cue.step } : { kind: 'bond', love: true, step: cue.step });
}

// ---------- Geburtstag ----------

export function BirthdayModal({ species }: { species: SpeciesId }) {
  const { L, f, fill } = useL();
  const T = L.bonds.birthday;
  const name = L.species[species].regular;
  const now = new Date();
  const [picked, setPicked] = useState<number | null>(null);
  const [reward, setReward] = useState(0);
  const already = birthdayDone(game, species, now) && picked === null;
  // Wer gratuliert: Freunde zuerst, sonst wer gerade da ist.
  const friends = PAIRS.filter((p) => (p.a === species || p.b === species) && pairSteps(game, p.id) >= 1).map((p) => (p.a === species ? p.b : p.a));
  const others = SPECIES.map((s) => s.id).filter((s) => s !== species && regularPresent(game, s));
  const cheerers = [...friends, ...others.filter((s) => !friends.includes(s))].filter((s) => regularPresent(game, s)).slice(0, 3);
  const lines: BLine[] = [
    { who: species, text: T.lines[species] },
    ...cheerers.map((s, i): BLine => ({ who: 'narr', text: fill(T.cheers[i % T.cheers.length], { name: L.species[s].regular }) })),
  ];
  return (
    <Modal title={fill(T.title, { name })}>
      <div class="campaign bond-scene">
        <span class="birthday-cake"><CakeArt /></span>
        <BondTalk lines={lines} done />
        {already ? <p class="muted">{fill(T.done, { name })}</p> : picked === null ? (
          <div class="story-choices">
            {T.choices.map((c, i) => (
              <button key={i} type="button" class="btn choice" onClick={() => { setReward(celebrateBirthday(game, species)); setPicked(i); play('discover'); notify(); }}>{c.label}</button>
            ))}
          </div>
        ) : (
          <>
            <p class="talk-narr">{fill(T.choices[picked].reply, { name })}</p>
            {reward > 0 && <p class="campaign-reward">{fill(L.bonds.ui.reward, { n: f(reward) })}</p>}
          </>
        )}
        {(already || picked !== null) && <button type="button" class="btn primary" onClick={closeModal}>{L.story.ui.continue}</button>}
      </div>
    </Modal>
  );
}

// ---------- Im Laden ----------

/** Klatsch: Was ein Stammgast über Freunde erzählt (oder null). */
export function gossipLine(sp: SpeciesId, L: Dict, salt: number): string | null {
  const opts: string[] = [];
  for (const p of PAIRS) {
    const n = pairSteps(game, p.id);
    if (!n || (p.a !== sp && p.b !== sp)) continue;
    const other = p.a === sp ? p.b : p.a;
    if (!regularPresent(game, other)) continue;
    opts.push(L.bonds.gossip[p.id][p.a === sp ? 0 : 1][n - 1]);
  }
  return opts.length ? opts[salt % opts.length] : null;
}

/** Herz über zwei Gästen, deren Szene wartet. `mid` = Mitte zwischen beiden in Prozent der Szene. */
export function BondHeart({ cue, mid }: { cue: NonNullable<BondCue>; mid: number }) {
  const { L, fill } = useL();
  const label = cue.kind === 'pair' ? fill(L.bonds.ui.heart, { a: L.species[pairDef(cue.pair).a].regular, b: L.species[pairDef(cue.pair).b].regular }) : L.bonds.ui.loveBubble;
  return (
    <div class="guest bond-anchor" style={{ left: `${mid}%` }}>
      <button type="button" class="bubble cue cue-bond" onClick={() => openCue(cue)} aria-label={label} title={label}><HeartBubbleArt /></button>
    </div>
  );
}

export function BirthdayBubble({ species }: { species: SpeciesId }) {
  const { L, fill } = useL();
  const label = fill(L.bonds.birthday.bubble, { name: L.species[species].regular });
  return <button type="button" class="bubble cue cue-birthday" onClick={() => openModal({ kind: 'birthday', species })} aria-label={label} title={label}><CakeBubbleArt /></button>;
}

export function GuestPartyHat({ species }: { species: SpeciesId }) {
  return <PartyHat top={HEAD_TOP[species]} />;
}

/** Quarz und Funkel (später mit Glimmer) am Fensterplatz rechts neben der Kanne. */
export function WindowCouple() {
  const { L } = useL();
  const now = new Date();
  if (!coupleVisible(game, now)) return null;
  const b = bondsOf(game);
  const wedding = weddingDecor(game, now);
  const glimmer = b.love > LOVE_GLIMMER;
  return (
    <div class={`window-couple ${b.love >= 2 ? 'close' : ''}`} aria-label={L.bonds.ui.couple}>
      <span class="wc-quarz"><Quarz class="guest-art" wedding={wedding} /></span>
      <span class="wc-funkel"><Funkel class="guest-art" wedding={wedding} /></span>
      {glimmer && <span class="wc-glimmer"><Glimmer /></span>}
      {b.love >= 2 && <svg class="wc-heart" viewBox="-20 -20 40 40" aria-hidden="true"><Heart x={0} y={0} s={0.8} /></svg>}
    </div>
  );
}

/** Dinge auf dem Tresen: Geburtstagstorte, sonntags der Würfelbecher, das Schachbrett von Ada und Opa Gneis. */
export function BondsCounter() {
  const { L, fill } = useL();
  const now = new Date();
  const bday = birthdayToday(game, now);
  const dice = diceWinner(game, now);
  const chess = chessView(game, now);
  if (!bday && !dice && !chess) return null;
  const chessText = () => {
    if (!chess) return '';
    const T = L.bonds.chess;
    const status = fill(T.status, { game: chess.game, move: chess.move, total: CHESS_DAYS });
    return chess.done ? `${status} ${T.result[chess.winner]}` : `${status} ${T.moves[(chess.move - 1) % T.moves.length]}`;
  };
  return (
    <div class="bonds-counter">
      {bday && (
        <button type="button" class="bc-item bc-cake" onClick={() => openModal({ kind: 'birthday', species: bday })} aria-label={L.bonds.birthday.cake} title={L.bonds.birthday.cake}><CakeArt /></button>
      )}
      {dice && (
        <button type="button" class="bc-item bc-dice" onClick={() => { play('page'); toast(`${L.bonds.dice.label}: ${L.bonds.dice.win[dice]}`, 'good'); }} aria-label={L.bonds.dice.label} title={L.bonds.dice.label}><DiceCupArt /></button>
      )}
      {chess && (
        <button type="button" class="bc-item bc-chess" onClick={() => { play('page'); toast(`${L.bonds.chess.label}: ${chessText()}`, 'good'); }} aria-label={L.bonds.chess.label} title={L.bonds.chess.label}><ChessArt move={chess.move} /></button>
      )}
    </div>
  );
}

export function WeddingDecor() {
  if (!weddingDecor(game, new Date())) return null;
  return (
    <>
      <WeddingGarland />
      <div class="wedding-petals" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => <span key={i} style={{ left: `${6 + i * 9.3}%`, animationDelay: `${-(i * 1.7) % 9}s` }} />)}
      </div>
    </>
  );
}

/** Ab und zu stoßen befreundete Nachbarn an. Gibt das Paar zurück, das gerade anstößt (Index links). */
export function useClink(order: SpeciesId[], neighbours: [number, number][], calm: boolean): number | null {
  const [left, setLeft] = useState<number | null>(null);
  const ref = useRef({ order, neighbours });
  ref.current = { order, neighbours };
  useEffect(() => {
    if (calm) return;
    const t = window.setInterval(() => {
      if (document.hidden) return;
      const { order: o, neighbours: nb } = ref.current;
      const ok = nb.filter(([i, j]) => {
        const p = PAIRS.find((x) => (x.a === o[i] && x.b === o[j]) || (x.a === o[j] && x.b === o[i]));
        return p && pairSteps(game, p.id) >= 2 && regularPresent(game, o[i]) && regularPresent(game, o[j]);
      });
      if (!ok.length || Math.random() < 0.4) return;
      setLeft(ok[Math.floor(Math.random() * ok.length)][0]);
      window.setTimeout(() => setLeft(null), 1600);
    }, 22000);
    return () => clearInterval(t);
  }, [calm]);
  return left;
}

// ---------- Geschichtenbuch: Wer mit wem ----------

const NET_POS: Partial<Record<SpeciesId, [number, number]>> = {
  crew: [160, 34], vexari: [266, 92], pebbles: [266, 206], squids: [160, 262], glorbs: [54, 206], lumids: [54, 92],
};

function BondNet() {
  const { L } = useL();
  const cue = bondCue(game);
  return (
    <svg class="bond-net" viewBox="0 0 320 300" role="img" aria-label={L.bonds.ui.head}>
      {PAIRS.map((p) => {
        const [x1, y1] = NET_POS[p.a]!;
        const [x2, y2] = NET_POS[p.b]!;
        const n = pairSteps(game, p.id);
        const waiting = cue?.kind === 'pair' && cue.pair === p.id;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        return (
          <g key={p.id} class={`net-line st${n} ${waiting ? 'waiting' : ''}`}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke-width={n ? 2.5 + n : 2.5} stroke-dasharray={n ? undefined : '5 6'} stroke-linecap="round" />
            {Array.from({ length: n }, (_, i) => <Heart key={i} x={mx + (i - (n - 1) / 2) * 15} y={my} s={0.5} />)}
            {waiting && <circle class="net-pulse" cx={mx} cy={my} r="12" fill="none" stroke-width="3" />}
          </g>
        );
      })}
      {CORE_SPECIES.map((sp) => {
        const [x, y] = NET_POS[sp.id]!;
        const known = hasArrived(game, sp.id);
        const G = GUESTS[sp.id];
        return (
          <g key={sp.id}>
            <circle cx={x} cy={y} r="27" fill={known ? sp.tint : '#E8E1D9'} stroke="#3B2A2F" stroke-width="3" />
            {known ? <G x={x - 26} y={y - 28} width="52" height="60" /> : <text x={x} y={y + 9} text-anchor="middle" font-size="26" font-weight="800" fill="#6B5249">?</text>}
          </g>
        );
      })}
    </svg>
  );
}

function StepChips({ count, done, waitingStep, titles, open }: { count: number; done: number; waitingStep: number | null; titles: string[]; open: (step: number, replay: boolean) => void }) {
  const { L } = useL();
  return (
    <div class="bond-steps">
      {Array.from({ length: count }, (_, i) => {
        if (i < done) return <button key={i} type="button" class="chip bond-chip done" onClick={() => open(i, true)} title={`${L.bonds.ui.replay}: ${titles[i]}`}>♥ {titles[i]}</button>;
        if (i === waitingStep) return <button key={i} type="button" class="chip bond-chip now" onClick={() => open(i, false)}>{L.bonds.ui.watch}: {titles[i]}</button>;
        return <span key={i} class="chip bond-chip locked">{L.bonds.ui.locked}</span>;
      })}
    </div>
  );
}

export function BondsBook() {
  const { L, fill } = useL();
  const T = L.bonds.ui;
  const now = new Date();
  const cue = bondCue(game, now);
  const b = bondsOf(game);
  const anyArrived = SPECIES.filter((sp) => hasArrived(game, sp.id)).length >= 2;
  if (!anyArrived) return null;
  const go = (c: NonNullable<BondCue>, replay: boolean) => {
    closeModal();
    openModal(c.kind === 'pair' ? { kind: 'bond', pair: c.pair, step: c.step, replay } : { kind: 'bond', love: true, step: c.step, replay });
  };
  const chess = chessView(game, now);
  const lang = settings.lang;
  const dateFmt = (sp: SpeciesId) => {
    const [m, d] = BIRTHDAYS[sp];
    try { return new Date(2001, m - 1, d).toLocaleDateString(lang === 'en' ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'long' }); } catch { return `${d}.${m}.`; }
  };
  return (
    <section class="book-sec bonds-book">
      <h3>{T.head}</h3>
      <p class="muted">{T.sub} {fill(T.moments, { n: bondMoments(game), total: BOND_MOMENTS_MAX })}</p>
      <BondNet />
      <ul class="bond-pairs">
        {PAIRS.map((p) => {
          const n = pairSteps(game, p.id);
          const here = regularPresent(game, p.a) && regularPresent(game, p.b);
          const A = GUESTS[p.a];
          const B = GUESTS[p.b];
          const waiting = cue?.kind === 'pair' && cue.pair === p.id ? cue.step : null;
          return (
            <li key={p.id} class="bond-pair">
              <span class="bond-faces"><A class="book-face small" /><B class="book-face small" /></span>
              <div>
                <strong>{pairName(L, p.id)}</strong>
                {n < BOND_STEPS && waiting === null && (n === 0 || pairReady(game, p)) && <span class="muted small-text">{!here ? T.notHere : pairReady(game, p) ? T.soon : T.pairHint}</span>}
                <StepChips count={BOND_STEPS} done={n} waitingStep={waiting} titles={L.bonds.pairs[p.id].map((s) => s.title)} open={(step, replay) => go({ kind: 'pair', pair: p.id, step }, replay)} />
              </div>
            </li>
          );
        })}
        <li class="bond-pair love">
          <span class="bond-faces"><Quarz class="book-face small" /><Funkel class="book-face small" /></span>
          <div>
            <strong>{T.loveHead}</strong>
            {b.love === 0 && cue?.kind !== 'love' && <span class="muted small-text">{T.loveHint}</span>}
            {b.love === LOVE_WEDDING && cue?.kind !== 'love' && <span class="muted small-text">{T.loveWedding}</span>}
            {b.love === LOVE_GLIMMER && cue?.kind !== 'love' && <span class="muted small-text">{T.loveGlimmer}</span>}
            <StepChips count={LOVE_STEPS} done={b.love} waitingStep={cue?.kind === 'love' ? cue.step : null} titles={L.bonds.love.map((s) => s.title)} open={(step, replay) => go({ kind: 'love', step }, replay)} />
          </div>
        </li>
      </ul>
      <h4>{T.birthdaysHead}</h4>
      <ul class="bond-birthdays">
        {SPECIES.filter((sp) => hasArrived(game, sp.id)).map((sp) => {
          const d = daysUntilBirthday(sp.id, now);
          return <li key={sp.id}><span>{L.species[sp.id].regular}</span><span>{dateFmt(sp.id)}</span><em class={d === 0 ? 'today' : ''}>{d === 0 ? T.today : d === 1 ? T.tomorrow : fill(T.inDays, { n: d })}</em></li>;
        })}
      </ul>
      <h4>{T.chessHead}</h4>
      <p class="muted">{chess ? `${fill(L.bonds.chess.status, { game: chess.game, move: chess.move, total: CHESS_DAYS })} ${chess.done ? L.bonds.chess.result[chess.winner] : L.bonds.chess.moves[(chess.move - 1) % L.bonds.chess.moves.length]}` : T.chessNone}</p>
    </section>
  );
}
