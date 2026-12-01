// v1.20 Das Große Fest: Einladungen, die Fest-Bühne in fünf Akten, Festfoto, Abspann, Neuer Aufguss und Krümels Lehrjahr.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren, JSX } from 'preact';
import { SPECIES } from '../game/data';
import {
  FISH, GRAND_GOAL_MARKS, STEEP_GOAL_STEP, grandGoal, SectorId, WALL_COLORS, lifetimeTotal,
} from '../game/engine';
import {
  INVITES, InviteId, KRUEMEL_CHAPTERS, STEEP_BONUS, celebrateFest, festReady, finishKruemel, inviteDef, inviteDone, inviteProgress,
  invitesDone, kruemelHint, kruemelReady, markCredits, newSteep, reachMarks, steepAvailable, steepMultiplier,
} from '../game/finale';
import { FEST_GIFTS } from '../game/mementos';
import type { FestChoice, FestLine } from '../i18n/fest.de';
import { game, notify, replaceGame } from '../store';
import { play, playShantyMajor, setMood, setMoodLevel } from '../audio';
import { GUESTS, Critic, Teapot } from './art';
import { Bitterblatt, Kruemel, OpaOolong } from './characters';
import { GiftArt, inviteName } from './Mementos';
import { OutsideView, shade } from './shopArt';
import { starPath } from './stageArt';
import { Modal } from './Modal';
import { useL } from './hooks';
import './fest.css';
import { closeModal, openModal, toast, ui, type ModalState } from './uistate';

/** Aus einem offenen Fenster in ein anderes wechseln (openModal allein würde nur einreihen). */
function go(m: ModalState): void { closeModal(); openModal(m); }

const INK = '#3B2A2F';
type L_ = ReturnType<typeof useL>['L'];

/** Eine Figur des Festes an Position (x = Mitte, y = Fußlinie, h = Höhe). */
function Figure({ id, x, y, h, cls = '' }: { id: InviteId; x: number; y: number; h: number; cls?: string }) {
  const w = id === 'critic' ? h * 0.8 : h * (200 / 230);
  const p = { x: x - w / 2, y: y - h, width: w, height: h };
  let el: JSX.Element;
  if (id === 'bitter') el = <Bitterblatt mood="soft" {...p} />;
  else if (id === 'kruemel') el = <Kruemel {...p} />;
  else if (id === 'critic') el = <Critic mood="happy" {...p} />;
  else { const G = GUESTS[id]; el = <G {...p} />; }
  return <g class={`fest-fig ${cls}`}>{el}</g>;
}

/** Porträt für eine Gesprächszeile. */
function Face({ who }: { who: FestLine['who'] }) {
  if (who === 'narr') return null;
  if (who === 'bitter') return <Bitterblatt class="talk-face" mood="soft" />;
  if (who === 'opa') return <OpaOolong class="talk-face" />;
  if (who === 'kruemel') return <Kruemel class="talk-face" />;
  if (who === 'critic') return <Critic class="talk-face" mood="happy" />;
  const G = GUESTS[who];
  return <G class="talk-face" />;
}

function speakerName(L: L_, who: FestLine['who']): string {
  if (who === 'narr') return '';
  if (who === 'opa') return L.story.names.opa;
  if (who === 'bitter' || who === 'kruemel' || who === 'critic') return L.fest.names[who];
  return L.species[who].regular;
}

function Line({ line }: { line: FestLine }) {
  const { L } = useL();
  if (line.who === 'narr') return <p class="talk-narr">{line.text}</p>;
  return (
    <div class={`talk-row who-${line.who}`}>
      <Face who={line.who} />
      <div class="talk-bubble"><span class="talk-name">{speakerName(L, line.who)}</span><p>{line.text}</p></div>
    </div>
  );
}

// ---------- Einladungen ----------

/** Fortschritt in Worten für eine Karte. */
function inviteGoal(L: L_, id: InviteId, fill: (t: string, p?: Record<string, string | number>) => string): string {
  if (id === 'bitter' && game.pirates.off) return L.fest.bitterCalm;
  return fill(L.fest.invites[id].goal, { n: inviteDef(id).n });
}

function InviteCard({ id }: { id: InviteId }) {
  const { L, fill } = useL();
  const [open, setOpen] = useState(false);
  const done = inviteDone(game, id);
  const d = inviteDef(id);
  const prog = inviteProgress(game, id);
  const gift = FEST_GIFTS[id];
  const color = SPECIES.find((s) => s.id === id)?.color ?? '#C8693F';
  return (
    <li class={`invite card ${done ? 'done' : ''}`}>
      <div class="invite-top">
        <svg class="invite-face" viewBox="0 0 120 130" aria-hidden="true"><Figure id={id} x={60} y={128} h={124} /></svg>
        <div class="invite-text">
          <strong>{inviteName(L, id)}</strong>
          <span class="small-text">{inviteGoal(L, id, fill)}</span>
          {done
            ? <span class="invite-ok">✓ {L.fest.prep.accepted}</span>
            : d.n > 0 && (<span class="invite-prog"><span class="progress"><span style={{ width: `${(prog / d.n) * 100}%`, background: '#E9A23B' }} /></span><span class="small-text muted">{fill(L.fest.prep.progress, { n: prog, total: d.n })}</span></span>)}
        </div>
        <span class="invite-gift" title={L.fest.gifts[gift as keyof typeof L.fest.gifts].name}><GiftArt kind={gift} color={color} /></span>
      </div>
      <p class="small-text muted invite-giftname">{fill(L.fest.prep.gift, { name: L.fest.gifts[gift as keyof typeof L.fest.gifts].name })}</p>
      {done && (open
        ? <div class="talk invite-reply">{L.fest.invites[id].reply.map((l, i) => <Line key={i} line={l} />)}</div>
        : <button type="button" class="btn small ghost" onClick={() => { setOpen(true); play('page'); }}>{L.fest.prep.reply}</button>)}
    </li>
  );
}

export function FestPrep() {
  const { L, fill } = useL();
  const reach = Math.min(reachMarks(game), grandGoal(game));
  return (
    <Modal title={L.fest.prep.title} wide>
      <p>{L.fest.prep.intro}</p>
      <p class="muted small-text">{L.fest.prep.note}</p>
      <div class="fest-goal-line">
        <span class="small-text">{fill(L.fest.prep.marks, { n: reach, goal: grandGoal(game) })}</span>
        <span class="progress"><span style={{ width: `${(reach / grandGoal(game)) * 100}%`, background: '#9B8FD0' }} /></span>
      </div>
      <p><strong>{fill(L.fest.prep.count, { n: invitesDone(game), total: INVITES.length })}</strong></p>
      <ul class="invite-list">{INVITES.map((d) => <InviteCard key={d.id} id={d.id} />)}</ul>
      {festReady(game) && <button type="button" class="btn primary" onClick={() => go({ kind: 'festival' })}>{L.fest.ready.start}</button>}
    </Modal>
  );
}

/** Alles ist bereit: das Fest beginnt erst auf Knopfdruck. */
export function FestReady() {
  const { L } = useL();
  const again = game.grand.aufguss > 1;
  return (
    <Modal title={L.fest.ready.title} wide>
      <div class="fest-ready">
        <svg class="fest-ready-art" viewBox="0 0 400 150" aria-hidden="true">
          <Lanterns w={400} y={18} lit={9} />
          {INVITES.slice(0, 5).map((d, i) => <Figure key={d.id} id={d.id} x={60 + i * 70} y={148} h={100} />)}
        </svg>
        <p>{again ? L.fest.ready.textAgain : L.fest.ready.text}</p>
        <p class="muted small-text">{L.fest.ready.hint}</p>
      </div>
      <div class="row-btns">
        <button type="button" class="btn primary" onClick={() => { play('discover'); go({ kind: 'festival' }); }}>{L.fest.ready.start}</button>
        <button type="button" class="btn ghost" onClick={closeModal}>{L.fest.ready.later}</button>
      </div>
    </Modal>
  );
}

// ---------- Bühnenbausteine ----------

const LANTERN_COLORS = ['#F2B5B0', '#FFE08A', '#A9D8E0', '#9CC08B', '#A99BD6', '#E9A23B', '#F2B5B0', '#FFE08A', '#A9D8E0'];

/** Eine Lampionkette quer über die Bühne; `lit` Lampions leuchten. */
function Lanterns({ w, y, lit, n = 9 }: { w: number; y: number; lit: number; n?: number }) {
  const step = w / (n + 1);
  return (
    <g class="fest-lanterns">
      <path d={`M0 ${y} ${Array.from({ length: n + 1 }, (_, i) => `Q${step * i + step / 2} ${y + 22} ${step * (i + 1)} ${y}`).join(' ')}`} fill="none" stroke={INK} stroke-width="2.5" />
      {Array.from({ length: n }, (_, i) => {
        const x = step * (i + 1);
        const on = i < lit;
        const c = LANTERN_COLORS[i % LANTERN_COLORS.length];
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {on && <circle cy="20" r="24" fill={c} fill-opacity="0.32" class="fest-glow" />}
            <line y1="0" y2="6" stroke={INK} stroke-width="2" />
            <ellipse cy="20" rx="12" ry="15" fill={on ? c : shade(c, -0.35)} stroke={INK} stroke-width="2.5" />
            <path d="M-12 20 h24 M-9 11 h18 M-9 29 h18" stroke={INK} stroke-width="1.2" opacity="0.5" />
            <rect x="-6" y="3" width="12" height="4" rx="1.5" fill={INK} />
          </g>
        );
      })}
    </g>
  );
}

/** Innenraum mit Festtafel (Akt 2, 3 und Foto). */
function Hall({ children }: { children?: ComponentChildren }) {
  const wall = WALL_COLORS[game.shop.wall] ?? WALL_COLORS[0];
  return (
    <>
      <rect width="800" height="500" fill={wall} />
      <rect width="800" height="500" fill="#2A1E3A" fill-opacity="0.18" />
      <g opacity="0.25">{Array.from({ length: 14 }, (_, i) => <circle key={i} cx={30 + i * 57} cy={120 + (i % 3) * 40} r="5" fill={shade(wall, -0.25)} />)}</g>
      <circle cx="400" cy="128" r="66" fill="#1E2550" stroke={INK} stroke-width="6" />
      {[[372, 100], [420, 112], [395, 150], [438, 150], [360, 140]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" fill="#FFF3B0" />)}
      <Lanterns w={800} y={20} lit={9} />
      {children}
    </>
  );
}

const TABLE_Y = 352;
const seatX = (i: number, n: number) => 70 + (i * 660) / Math.max(1, n - 1);

// ---------- Feuerwerk ----------

const SECTOR_FIRE: Record<SectorId, string> = { home: '#FFE08A', nebula: '#C9B8F2', frost: '#A9E4F0', ember: '#FF8A5B', quiet: '#F7C1CF' };
type Shape = 'ring' | 'star' | 'heart' | 'pot' | 'fish' | 'cookie';
const SHAPES: Shape[] = ['ring', 'star', 'heart', 'pot', 'fish', 'cookie'];
interface Burst { id: number; x: number; y: number; shape: Shape; color: string; big?: boolean }

function BurstArt({ b }: { b: Burst }) {
  const s = b.big ? 1.5 : 1;
  const dots = (n: number, r: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r="3.2" fill={b.color} />; });
  let shape: JSX.Element;
  switch (b.shape) {
    case 'ring': shape = <g>{dots(18, 46)}{dots(10, 24)}</g>; break;
    case 'star': shape = <path d={starPath(0, 0, 50)} fill="none" stroke={b.color} stroke-width="5" stroke-linejoin="round" />; break;
    case 'heart': shape = <path d="M0 40 C-60 0 -30 -50 0 -18 C30 -50 60 0 0 40 Z" fill="none" stroke={b.color} stroke-width="5" stroke-linejoin="round" />; break;
    case 'pot': shape = <path d="M-30 -10 q0 -22 30 -22 q30 0 30 22 q0 30 -30 30 q-30 0 -30 -30 z M30 -6 l26 -16 M-30 0 q-16 0 -16 12 q0 10 16 6 M-8 -32 h16 l-4 -8 h-8 z" fill="none" stroke={b.color} stroke-width="5" stroke-linejoin="round" stroke-linecap="round" />; break;
    case 'fish': shape = <path d="M-40 0 q30 -34 66 0 q-36 34 -66 0 z M26 0 l22 -18 v36 z" fill="none" stroke={b.color} stroke-width="5" stroke-linejoin="round" />; break;
    default: shape = <g><circle r="36" fill="none" stroke={b.color} stroke-width="5" />{[[-12, -10], [10, -14], [14, 10], [-10, 14], [0, 0]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill={b.color} />)}</g>;
  }
  return (
    <g transform={`translate(${b.x} ${b.y}) scale(${s})`}>
      <g class="fw-burst">
        <circle r="70" fill={b.color} fill-opacity="0.14" />
        {dots(24, 64)}
        {shape}
      </g>
    </g>
  );
}

/** Die Schwarze Kanne zieht vorbei. */
function BlackKettle() {
  return (
    <g class="fest-ship">
      <g transform="translate(0 70)">
        <path d="M0 30 q60 26 130 0 l-12 -22 h-106 z" fill="#2E2440" stroke={INK} stroke-width="4" stroke-linejoin="round" />
        <path d="M30 8 q0 -26 34 -26 q34 0 34 26 z" fill="#3B2A2F" stroke={INK} stroke-width="4" />
        <path d="M98 0 q20 -6 28 -20" fill="none" stroke="#3B2A2F" stroke-width="7" stroke-linecap="round" />
        <path d="M64 -18 v-30 l26 10 l-26 10" fill="#C7413E" stroke={INK} stroke-width="3" stroke-linejoin="round" />
        {[30, 60, 90].map((x) => <circle key={x} cx={x} cy="20" r="5" fill="#FFE08A" stroke={INK} stroke-width="2" />)}
      </g>
    </g>
  );
}

// ---------- Festfoto ----------

/** Das Festfoto: alle in zwei Reihen, die Kanne vorn in der Mitte. Wird auch als PNG gespeichert. */
function PhotoScene({ svgRef }: { svgRef?: { current: SVGSVGElement | null } }) {
  // Hintere Reihe steht versetzt zwischen der vorderen, damit jedes Gesicht frei bleibt.
  const back: InviteId[] = ['bitter', 'pebbles', 'critic', 'lumids', 'vexari'];
  const front: InviteId[] = ['glorbs', 'kruemel', 'crew', 'squids'];
  return (
    <svg ref={svgRef} class="fest-photo-svg" viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" role="img">
      <Hall />
      <rect x="0" y="420" width="800" height="80" fill="#8A5A3C" stroke={INK} stroke-width="4" />
      {back.map((id, i) => <Figure key={id} id={id} x={[150, 280, 400, 520, 650][i]} y={325} h={150} />)}
      {front.map((id, i) => <Figure key={id} id={id} x={[80, 215, 585, 720][i]} y={470} h={155} />)}
      <Teapot look={game.teapot} x={300} y={300} width={200} height={175} />
    </svg>
  );
}

function dateText(lang: string, ms: number): string {
  return new Date(ms).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Festfoto als PNG speichern: SVG auf eine Leinwand malen, Polaroid-Rand und Beschriftung dazu. */
async function savePhoto(svg: SVGSVGElement, caption: string, sub: string): Promise<void> {
  const xml = new XMLSerializer().serializeToString(svg);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('svg')); img.src = url; });
  const W = 1600, H = 1000, pad = 60, foot = 220;
  const c = document.createElement('canvas');
  c.width = W + pad * 2;
  c.height = H + pad + foot;
  const g = c.getContext('2d')!;
  g.fillStyle = '#FBF7EE';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, pad, pad, W, H);
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.strokeRect(pad, pad, W, H);
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.font = 'bold 64px Georgia, serif';
  g.fillText(caption, c.width / 2, H + pad + 110);
  g.font = 'italic 40px Georgia, serif';
  g.fillText(sub, c.width / 2, H + pad + 170);
  URL.revokeObjectURL(url);
  const a = document.createElement('a');
  a.download = 'orbit-oolong-festfoto.png';
  a.href = c.toDataURL('image/png');
  a.click();
}

// ---------- Die Bühne ----------

type Act = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0..4 Akte, 5 Abspann, 6 Nachspann
type Phase = 'talk' | 'pour' | 'choice' | 'fire' | 'snap' | 'photo';
interface Beat { line?: FestLine; arrive?: InviteId; phase?: Phase; light?: number; speaker?: InviteId }

/** Rarester Fang des Spielstands (oder null). */
function rarestFish(): (typeof FISH)[number] | null {
  const caught = FISH.filter((f) => game.fishing.caught[f.id]);
  return caught.sort((a, b) => b.rarity - a.rarity)[0] ?? null;
}

function loyalRegular(): { id: (typeof SPECIES)[number]['id']; n: number } | null {
  const by = game.orders.bySpecies ?? {};
  const best = SPECIES.map((s) => ({ id: s.id, n: by[s.id] ?? 0 })).sort((a, b) => b.n - a.n)[0];
  return best && best.n > 0 ? best : null;
}

/** Das Drehbuch des Festes, aus dem Spielstand zusammengesetzt. */
function useScript(L: L_, fill: (t: string, p?: Record<string, string | number>) => string, f: (n: number) => string): Beat[][] {
  return useMemo(() => {
    const F = L.fest;
    const fish = rarestFish();
    const arrive: Beat[] = [...F.arrive.intro.map((line) => ({ line }))];
    INVITES.forEach((d, i) => {
      let text = F.arrive.lines[d.id];
      if (d.id === 'squids' && !fish) text = F.arrive.lines.squidsNoFish;
      text = fill(text, { cups: f(Math.floor(game.cups.glorbs ?? 0)), stars: f(game.starsCaught), fish: fish ? L.v1.fishing.fish[fish.id].name : '', n: game.criticStars });
      arrive.push({ arrive: d.id, light: i + 1, line: { who: d.id, text } });
    });
    const firsts = SPECIES.map((sp) => L.ingredients[sp.ingredients[0]]);
    const blend = fill(F.pour.blend, { list: firsts.join(', ') });
    const pour: Beat[] = [...F.pour.intro.map((line) => ({ line })), { phase: 'pour' }, { line: { who: 'narr', text: blend } }, ...F.pour.outro.map((line) => ({ line }))];
    // Trinksprüche: bis zu drei Gäste mit Zusage (Bitterblatt und Monsieur Infusé zuerst), Ada immer zum Schluss.
    const order: InviteId[] = ['bitter', 'critic', 'squids', 'glorbs', 'kruemel', 'pebbles', 'lumids', 'vexari'];
    const speakers = order.filter((id) => inviteDone(game, id)).slice(0, 3);
    const toastBeats: Beat[] = speakers.map((id) => {
      const key = id === 'bitter' ? `bitter${(game.story.choices[7] ?? 0) === 1 ? 1 : 0}` : id;
      return { speaker: id, line: { who: id, text: F.toast.lines[key] } };
    });
    toastBeats.push({ speaker: 'crew', line: { who: 'crew', text: F.toast.lines.crew } });
    toastBeats.push(...F.toast.page.map((line) => ({ line })));
    toastBeats.push({ phase: 'choice' });
    const fire: Beat[] = [...F.fire.intro.map((line) => ({ line })), { phase: 'fire' }, ...F.fire.outro.map((line) => ({ line }))];
    const photo: Beat[] = [...F.photo.intro.map((line) => ({ line })), { phase: 'snap' }, { phase: 'photo' }];
    return [arrive, pour, toastBeats, fire, photo];
  }, [L]);
}

export function FestivalStage({ replay }: { replay?: boolean }) {
  const { L, fill, f, lang } = useL();
  const F = L.fest;
  const script = useScript(L, fill, f);
  const [act, setAct] = useState<Act>(0);
  const [beat, setBeat] = useState(0);
  const [poured, setPoured] = useState<number[]>([]);
  const [potAt, setPotAt] = useState<number | null>(null);
  const [toastPick, setToastPick] = useState<number | null>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [rockets, setRockets] = useState(12);
  const [flash, setFlash] = useState(false);
  const [photoAt, setPhotoAt] = useState<number>(Date.now());
  const photoRef = useRef<SVGSVGElement | null>(null);
  const burstId = useRef(0);
  const celebrated = useRef(false);

  const beats = act <= 4 ? script[act] : [];
  const cur: Beat | undefined = beats[beat];
  const phase: Phase = cur?.phase ?? 'talk';
  // Wer schon da ist und wie viele Lampions leuchten (Akt 1).
  const arrivedN = act > 0 ? INVITES.length : beats.slice(0, beat + 1).filter((b) => b.arrive).length;
  const lit = act > 0 ? 9 : Math.max(0, ...beats.slice(0, beat + 1).map((b) => b.light ?? 0));

  // Musik: der Festwalzer in der Fassung des Aktes.
  useEffect(() => {
    setMood('festival');
    return () => { setMood(null); setMoodLevel(0); };
  }, []);
  useEffect(() => {
    setMoodLevel(act === 0 ? 0 : act === 3 ? 0.9 : act === 5 ? 0.25 : act === 6 ? 0 : 0.5);
  }, [act]);
  useEffect(() => {
    if (cur?.arrive) {
      play('page');
      if (cur.arrive === 'bitter') playShantyMajor();
    }
  }, [act, beat]);

  const celebrate = () => {
    if (celebrated.current || replay) return;
    celebrated.current = true;
    if (celebrateFest(game, toastPick ?? 0)) { setPhotoAt(Date.now()); notify(); }
  };

  const nextAct = () => {
    if (act === 4) celebrate();
    const n = (act + 1) as Act;
    setAct(n);
    setBeat(0);
    if (n === 5) play('page');
  };
  const next = () => {
    if (act > 4) return;
    if (phase === 'pour' && poured.length < INVITES.length) return;
    if (phase === 'choice' && toastPick === null) return;
    if (phase === 'fire' && rockets > 0) return;
    if (phase === 'snap') return;
    if (beat + 1 < beats.length) { setBeat(beat + 1); play('page'); }
    else nextAct();
  };
  const skipAct = () => {
    if (act === 1) setPoured(INVITES.map((_, i) => i));
    if (act === 2 && toastPick === null) setToastPick(0);
    nextAct();
  };
  const skipAll = () => {
    celebrate();
    setAct(5);
    setBeat(0);
  };

  const pourCup = (i: number) => {
    if (poured.includes(i)) return;
    setPotAt(i);
    play('pour');
    setTimeout(() => {
      setPoured((p) => (p.includes(i) ? p : [...p, i]));
    }, 450);
  };
  useEffect(() => {
    if (phase === 'pour' && poured.length >= INVITES.length) { const t = setTimeout(() => { setPotAt(null); next(); }, 900); return () => clearTimeout(t); }
    return undefined;
  }, [poured.length, phase]);

  const sectors = game.journey.visited.length ? game.journey.visited : (['home'] as SectorId[]);
  const addBurst = (x: number, y: number, big = false) => {
    const id = ++burstId.current;
    const b: Burst = { id, x, y, big, shape: SHAPES[id % SHAPES.length], color: SECTOR_FIRE[sectors[id % sectors.length]] };
    setBursts((bs) => [...bs, b]);
    play('burst');
    setTimeout(() => setBursts((bs) => bs.filter((o) => o.id !== id)), 2200);
  };
  const fireAt = (e: MouseEvent) => {
    if (phase !== 'fire' || rockets <= 0) return;
    const svg = (e.currentTarget as SVGSVGElement);
    const r = svg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 800;
    const y = Math.min(300, ((e.clientY - r.top) / r.height) * 500);
    play('launch');
    setTimeout(() => addBurst(x, y), 260);
    const left = rockets - 1;
    setRockets(left);
    if (left === 0) {
      // Schlussbukett
      [0, 1, 2, 3, 4, 5, 6, 7].forEach((k) => setTimeout(() => addBurst(100 + ((k * 97) % 600), 70 + ((k * 53) % 180), k % 3 === 0), 900 + k * 220));
      setTimeout(() => { setBeat((b) => b + 1); }, 3600);
    }
  };
  const snap = () => {
    play('flash');
    setFlash(true);
    setTimeout(() => { setFlash(false); setBeat((b) => b + 1); celebrate(); }, 450);
  };

  const close = () => {
    setMood(null);
    closeModal();
  };

  // ---------- Bühnenbild je Akt ----------
  let stage: JSX.Element | null = null;
  if (act === 0) {
    stage = (
      <svg class="fest-stage" viewBox="0 0 800 500" onClick={next}>
        <g class="fest-dusk"><OutsideView shop={game.shop} name={game.shop.signText?.trim() || L.meta.title} guests={[]} buildings={game.buildings} teapot={<Teapot look={game.teapot} width="200" height="200" />} /></g>
        <rect width="800" height="500" fill="#3A2A5C" fill-opacity="0.32" pointer-events="none" />
        <Lanterns w={800} y={14} lit={lit} />
        {INVITES.slice(0, arrivedN).map((d, i) => <Figure key={d.id} id={d.id} x={52 + i * 87} y={496} h={118} cls={`fest-walk ${cur?.arrive === d.id ? 'speaking' : ''}`} />)}
      </svg>
    );
  } else if (act === 1 || act === 2) {
    const speaker = cur?.speaker ?? (cur?.line && cur.line.who !== 'narr' && cur.line.who !== 'opa' ? (cur.line.who as InviteId) : undefined);
    stage = (
      <svg class="fest-stage" viewBox="0 0 800 500" onClick={phase === 'talk' ? next : undefined}>
        <Hall>
          {INVITES.map((d, i) => <Figure key={d.id} id={d.id} x={seatX(i, INVITES.length)} y={TABLE_Y + 14} h={124} cls={speaker === d.id ? 'speaking' : ''} />)}
          <rect x="20" y={TABLE_Y} width="760" height="34" rx="6" fill="#B07A4A" stroke={INK} stroke-width="4" />
          <path d={`M20 ${TABLE_Y + 4} h760`} stroke="#FBF4E6" stroke-width="10" opacity="0.8" />
          <rect x="40" y={TABLE_Y + 34} width="16" height="110" fill="#8A5A3C" stroke={INK} stroke-width="3" />
          <rect x="744" y={TABLE_Y + 34} width="16" height="110" fill="#8A5A3C" stroke={INK} stroke-width="3" />
          {INVITES.map((d, i) => {
            const x = seatX(i, INVITES.length);
            const full = act === 2 || poured.includes(i);
            const tint = SPECIES.find((s) => s.id === d.id)?.color ?? '#C8693F';
            return (
              <g key={d.id} class={`fest-cup ${phase === 'pour' && !full ? 'tap' : ''}`} transform={`translate(${x} ${TABLE_Y - 2})`}
                onClick={phase === 'pour' ? (e) => { e.stopPropagation(); pourCup(i); } : undefined}>
                {phase === 'pour' && !full && <circle cy="-14" r="30" fill="#FFE08A" fill-opacity="0.3" class="fest-glow" />}
                {phase === 'pour' && !full && <rect x="-40" y="-130" width="80" height="150" fill="transparent" />}
                <path d="M-15 -24 h30 l-4 22 q-11 6 -22 0 z" fill="#FBF4E6" stroke={INK} stroke-width="3" stroke-linejoin="round" />
                {full && <path d="M-13 -20 h26 l-1 6 h-24 z" fill={tint} />}
                <path d="M15 -18 q8 0 7 7 q-1 5 -8 4" fill="none" stroke={INK} stroke-width="3" />
                {full && <path class="fest-steam" d="M-4 -30 q-4 -8 0 -14 M5 -30 q-4 -8 0 -14" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.85" />}
              </g>
            );
          })}
          <g class="fest-pot" style={{ transform: potAt === null ? 'translate(330px, 400px)' : `translate(${seatX(potAt, INVITES.length) - 120}px, 236px) rotate(-24deg)` }}>
            <Teapot look={game.teapot} width={150} height={131} />
            {potAt !== null && !poured.includes(potAt) && <path d="M150 52 q10 30 14 62" fill="none" stroke="#C8693F" stroke-width="6" stroke-linecap="round" class="fest-stream" />}
          </g>
        </Hall>
      </svg>
    );
  } else if (act === 3) {
    stage = (
      <svg class={`fest-stage fest-night ${phase === 'fire' ? 'aim' : ''}`} viewBox="0 0 800 500" onClick={phase === 'fire' ? fireAt : next}>
        <defs>
          <linearGradient id="fest-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121433" /><stop offset="1" stop-color="#3A2A5C" /></linearGradient>
        </defs>
        <rect width="800" height="500" fill="url(#fest-sky)" />
        {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 173) % 800} cy={(i * 97) % 330} r={i % 5 === 0 ? 2.2 : 1.2} fill="#FFF3B0" opacity="0.8" />)}
        <BlackKettle />
        {bursts.map((b) => <BurstArt key={b.id} b={b} />)}
        <path d="M0 420 q120 -30 240 -10 t260 -6 t300 10 v86 h-800 z" fill="#241A33" stroke={INK} stroke-width="4" />
        <Lanterns w={800} y={330} lit={9} />
        {INVITES.map((d, i) => <Figure key={d.id} id={d.id} x={60 + i * 85} y={500} h={104} />)}
      </svg>
    );
  } else if (act === 4) {
    stage = phase === 'photo'
      ? (
        <div class="fest-polaroid">
          <PhotoScene svgRef={photoRef} />
          <p class="fest-caption">{fill(F.stage.photoCaption, { date: dateText(lang, photoAt) })}</p>
          <p class="fest-caption-sub">{game.shop.signText?.trim() || L.meta.title}</p>
        </div>
      )
      : <div class="fest-photo-live"><PhotoScene />{flash && <div class="fest-flash" />}</div>;
  }

  // ---------- Dialog unter der Bühne ----------
  let panel: JSX.Element | null = null;
  if (act <= 4) {
    const showLine = cur?.line;
    const answered = phase === 'choice' && toastPick !== null;
    panel = (
      <div class="fest-panel">
        {showLine && <div class="talk fest-talk"><Line line={showLine} /></div>}
        {phase === 'pour' && <p class="fest-hint">{F.stage.pourHint} <span class="muted">{fill(F.stage.poured, { n: poured.length, total: INVITES.length })}</span></p>}
        {phase === 'fire' && <p class="fest-hint">{rockets > 0 ? <>{F.stage.fireHint} <span class="muted">{fill(F.stage.fireLeft, { n: rockets })}</span></> : '✦'}</p>}
        {phase === 'choice' && (
          <div class="fest-choice">
            <p class="talk-narr"><strong>{F.stage.toastChoose}</strong></p>
            {!answered
              ? F.toast.choices.map((c: FestChoice, i: number) => <button key={i} type="button" class="btn choice" onClick={() => { setToastPick(i); play('serve'); }}>{c.label}</button>)
              : <div class="talk">{F.toast.choices[toastPick!].reply.map((l, i) => <Line key={i} line={l} />)}</div>}
          </div>
        )}
        <div class="row-btns fest-btns">
          {phase === 'snap' && <button type="button" class="btn primary" onClick={snap}>{F.stage.snap}</button>}
          {phase === 'photo' && (<>
            <button type="button" class="btn ghost" onClick={() => { if (photoRef.current) void savePhoto(photoRef.current, F.photoName, `${game.shop.signText?.trim() || L.meta.title} · ${dateText(lang, photoAt)}`).catch(() => toast(F.stage.savePhoto, 'info')); }}>{F.stage.savePhoto}</button>
            <button type="button" class="btn primary" onClick={nextAct}>{F.stage.toCredits}</button>
          </>)}
          {(phase === 'talk' || answered) && <button type="button" class="btn primary" onClick={next}>{F.stage.next} ›</button>}
          {phase !== 'photo' && <button type="button" class="btn ghost small" onClick={skipAct}>{F.stage.skipAct}</button>}
          {!replay && phase !== 'photo' && <button type="button" class="btn ghost small" onClick={skipAll}>{F.stage.skip}</button>}
        </div>
      </div>
    );
  }

  return (
    <Modal title={act <= 4 ? `${F.title} · ${F.stage.acts[act]}` : F.title} full onClose={close}>
      <div class={`fest act-${act}`}>
        {act <= 4 && (
          <ol class="fest-acts" aria-hidden="true">{F.stage.acts.map((a, i) => <li key={a} class={i === act ? 'on' : i < act ? 'done' : ''}>{i + 1}</li>)}</ol>
        )}
        {stage && <div class="fest-stage-wrap">{stage}</div>}
        {panel}
        {act === 5 && <Credits onDone={() => { markCredits(game); if (replay) close(); else setAct(6); }} />}
        {act === 6 && <PostCredits onClose={close} />}
      </div>
    </Modal>
  );
}

// ---------- Abspann ----------

function Credits({ onDone }: { onDone: () => void }) {
  const { L, f, fill } = useL();
  const C = L.fest.credits;
  const [page, setPage] = useState(0);
  const loyal = loyalRegular();
  const fish = rarestFish();
  const chapters = Object.values(game.readChapters).reduce((a, b) => a + b, 0) + game.story.main;
  const stats: [string, string][] = [
    [C.stat.journeys, f(game.journey.count)],
    [C.stat.sectors, `${game.journey.visited.length}`],
    [C.stat.earned, f(lifetimeTotal(game))],
    [C.stat.cups, f(game.orders.served)],
    [C.stat.stars, f(game.starsCaught)],
    [C.stat.fish, `${Object.keys(game.fishing.caught).length}`],
    [C.stat.cookies, `${game.bakery.baked.length}`],
    [C.stat.pirates, f(game.pirates.wins)],
    [C.stat.critic, f(game.criticStars)],
    [C.stat.chapters, `${chapters}`],
    [C.stat.invites, `${invitesDone(game)} / ${INVITES.length}`],
  ];
  const cast: { id: InviteId | 'opa' | 'pot'; name: string }[] = [
    ...INVITES.map((d) => ({ id: d.id, name: inviteName(L, d.id) })),
    { id: 'opa', name: L.story.names.opa },
    { id: 'pot', name: game.teapot.name?.trim() || C.potName },
  ];
  const castFace = (id: InviteId | 'opa' | 'pot') => {
    if (id === 'opa') return <OpaOolong class="credit-face" />;
    if (id === 'pot') return <Teapot look={game.teapot} class="credit-face" />;
    return <svg class="credit-face" viewBox="0 0 120 130" aria-hidden="true"><Figure id={id} x={60} y={128} h={124} /></svg>;
  };
  const pages: JSX.Element[] = [
    <div class="credit-title" key="t">
      <h3>{C.title}</h3>
      <p class="credit-sub">{C.subtitle}</p>
      <Teapot look={game.teapot} class="credit-pot" />
      <p>{fill(C.shop, { name: game.shop.signText?.trim() || L.meta.title })}</p>
    </div>,
    <div key="n"><h3>{C.numbers}</h3><dl class="credit-stats">{stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>,
    <div key="fav">
      <h3>{C.favorites}</h3>
      {loyal && <p>{fill(C.loyal, { name: L.species[loyal.id].regular, n: f(loyal.n) })}</p>}
      {fish && <p>{fill(C.rare, { fish: L.v1.fishing.fish[fish.id].name })}</p>}
      <p>{(game.story.choices[0] ?? 0) === 1 ? C.answer1 : C.answer0}</p>
      <p class="credit-quote">{L.fest.toast.choices[game.grand.toasts.at(-1) ?? 0].label}</p>
    </div>,
    <div key="c1"><h3>{C.cast}</h3><ul class="credit-cast">{cast.slice(0, 6).map((c) => <li key={c.id}>{castFace(c.id)}<span><strong>{c.name}</strong><span class="small-text">{C.roles[c.id]}</span></span></li>)}</ul></div>,
    <div key="c2"><h3>{C.cast}</h3><ul class="credit-cast">{cast.slice(6).map((c) => <li key={c.id}>{castFace(c.id)}<span><strong>{c.name}</strong><span class="small-text">{C.roles[c.id]}</span></span></li>)}</ul></div>,
    <div key="m">
      <h3>{C.makers}</h3>
      {C.makerLines.map((l, i) => <p key={i} class={i === 0 ? 'credit-maker' : ''}>{l}</p>)}
      <h4>{C.testersHead}</h4>
      <p class="credit-testers">{C.testers.join(' · ')}</p>
    </div>,
    <div class="credit-end" key="e"><Teapot look={game.teapot} class="credit-pot steam" /><h3>{C.thanks}</h3></div>,
  ];
  useEffect(() => {
    const t = setTimeout(() => { if (page + 1 < pages.length) setPage(page + 1); }, 7000);
    return () => clearTimeout(t);
  }, [page]);
  const turn = () => { play('page'); if (page + 1 < pages.length) setPage(page + 1); else onDone(); };
  return (
    <div class="credits">
      <div class="credit-book" onClick={turn} role="button" tabIndex={0} aria-label={C.tapHint} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } }}>
        <div class="credit-page" key={page}>{pages[page]}</div>
        <span class="credit-num small-text">{page + 1} / {pages.length}</span>
      </div>
      <div class="row-btns">
        <button type="button" class="btn primary" onClick={turn}>{L.fest.stage.next} ›</button>
        <button type="button" class="btn ghost small" onClick={onDone}>{L.fest.stage.skip}</button>
      </div>
      <p class="muted small-text credit-hint">{C.tapHint}</p>
    </div>
  );
}

// ---------- Nachspann und Wahl ----------

function PostCredits({ onClose }: { onClose: () => void }) {
  const { L } = useL();
  const P = L.fest.post;
  const again = game.grand.aufguss > 1;
  const lines = again ? P.linesAgain : P.lines;
  const [n, setN] = useState(1);
  useEffect(() => { if (!again) play('knock'); }, []);
  const doneTalking = n >= lines.length;
  return (
    <div class="fest-post">
      <div class="talk">{lines.slice(0, n).map((l, i) => <Line key={i} line={l} />)}</div>
      {!doneTalking && <button type="button" class="btn primary" onClick={() => { setN(n + 1); play('page'); }}>{L.fest.stage.next} ›</button>}
      {doneTalking && (
        <div class="fest-choose">
          <h3>{P.question}</h3>
          <div class="fest-options">
            <button type="button" class="card fest-option" onClick={onClose}><strong>{P.keep.title}</strong><span class="small-text">{P.keep.desc}</span></button>
            {steepAvailable(game) && <button type="button" class="card fest-option steep" onClick={() => { setMood(null); go({ kind: 'steep' }); }}><strong>{P.steep.title}</strong><span class="small-text">{P.steep.desc}</span></button>}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Neuer Aufguss ----------

export function SteepModal() {
  const { L, lang, fill, pct } = useL();
  const S = L.fest.steep;
  const next = game.grand.aufguss + 1;
  const palette = L.fest.palettes[Math.min(next - 2, L.fest.palettes.length - 1)];
  const x = (n: number) => `×${n.toLocaleString(undefined, { maximumFractionDigits: 1 })}`;
  const go = () => {
    const n = newSteep(game);
    if (!n) return;
    play('discover');
    closeModal();
    ui.place = 'shop';
    replaceGame(n);
    toast(fill(S.done, { n: next }), 'good');
  };
  return (
    <Modal title={S.title} wide>
      <p>{S.intro}</p>
      <div class="steep-cols">
        <section class="card"><h3>{S.keepHead}</h3><ul>{S.keep.map((k) => <li key={k}>{k}</li>)}</ul></section>
        <section class="card"><h3>{S.resetHead}</h3><ul>{S.reset.map((k) => <li key={k}>{k}</li>)}</ul></section>
      </div>
      <p><strong>{fill(S.bonus, { pct: pct(STEEP_BONUS), x: x(steepMultiplier(game)) })}</strong></p>
      <p>{fill(S.nextGoal, { n: (GRAND_GOAL_MARKS * (1 + STEEP_GOAL_STEP * game.grand.aufguss)).toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB') })}</p>
      {palette && <p>{fill(S.palette, { name: palette })}</p>}
      <div class="row-btns">
        <button type="button" class="btn primary" disabled={!steepAvailable(game)} onClick={go}>{S.confirm}</button>
        <button type="button" class="btn ghost" onClick={closeModal}>{S.cancel}</button>
      </div>
    </Modal>
  );
}

/** Kasten in der Sternenreise: Fortschritt zum Fest, Einladungen, Neuer Aufguss. */
export function FestJourneyBox() {
  const { L, fill } = useL();
  const fe = game.grand;
  if (!fe.opened && fe.celebrated === 0 && fe.aufguss === 1) return null;
  return (
    <section class="card fest-box">
      {fe.aufguss > 1 && <p class="small-text"><strong>{fill(L.fest.aufguss, { n: fe.aufguss })}</strong> · {fill(L.fest.steep.bonusShort, { x: steepMultiplier(game).toLocaleString(undefined, { maximumFractionDigits: 1 }) })}</p>}
      {fe.opened && fe.celebrated === 0 && <p class="small-text">{fill(L.fest.prep.goal, { n: invitesDone(game), total: INVITES.length })}</p>}
      <div class="row-btns">
        {fe.opened && <button type="button" class="btn small ghost" onClick={() => go({ kind: 'festPrep' })}>{L.fest.prep.look}</button>}
        {festReady(game) && <button type="button" class="btn small primary" onClick={() => go({ kind: 'finale' })}>{L.fest.ready.start}</button>}
        {steepAvailable(game) && <button type="button" class="btn small primary" onClick={() => go({ kind: 'steep' })}>{L.fest.steep.journeyButton}</button>}
      </div>
      {steepAvailable(game) && <p class="small-text muted">{L.fest.steep.journeyText}</p>}
    </section>
  );
}

// ---------- Krümels Lehrjahr ----------

function pageText(L: L_, fill: (t: string, p?: Record<string, string | number>) => string, f: (n: number) => string, text: string): string {
  const loyal = loyalRegular();
  const fish = rarestFish();
  return fill(text, {
    loyal: loyal ? L.species[loyal.id].regular : L.fest.kruemel.loyalNone,
    fish: fish ? L.v1.fishing.fish[fish.id].name : L.fest.kruemel.fishNone,
    best: fill(L.fest.kruemel.best, { g: f(game.garden.best ?? 0), c: f(game.cupsGame.best), w: f(game.weedGame.best) }),
  });
}

export function KruemelModal({ chapter }: { chapter: number }) {
  const { L, fill, f } = useL();
  const K = L.fest.kruemel;
  const ch = K.chapters[chapter];
  const read = chapter < game.grand.kruemel;
  const [n, setN] = useState(read ? ch.lines.length : 1);
  const [pick, setPick] = useState<number | null>(read ? game.grand.kruemelChoices[chapter] ?? 0 : null);
  const choose = (i: number) => {
    if (!read && !finishKruemel(game, chapter, i)) return;
    setPick(i);
    play('serve');
    notify();
  };
  return (
    <Modal title={`${K.head} · ${ch.title}`} wide>
      <div class="talk">{ch.lines.slice(0, n).map((l, i) => <Line key={i} line={l} />)}</div>
      {n < ch.lines.length && <button type="button" class="btn primary" onClick={() => { setN(n + 1); play('page'); }}>{L.fest.stage.next} ›</button>}
      {n >= ch.lines.length && pick === null && (
        <div class="fest-choice">{ch.choices.map((c, i) => <button key={i} type="button" class="btn choice" onClick={() => choose(i)}>{c.label}</button>)}</div>
      )}
      {pick !== null && (<>
        <div class="talk">{ch.choices[pick].reply.map((l, i) => <Line key={i} line={l} />)}</div>
        <section class="kruemel-page card">
          <span class="small-text muted">{K.pageHead}</span>
          <h3>{ch.page.title}</h3>
          <p>{pageText(L, fill, f, ch.page.text)}</p>
        </section>
        <button type="button" class="btn primary" onClick={closeModal}>{L.story.ui.close}</button>
      </>)}
    </Modal>
  );
}

/** Abschnitt im Geschichtenbuch: Fest wiederholen, Einladungen, Krümels Lehrjahr. */
export function FestStorySection() {
  const { L } = useL();
  const fe = game.grand;
  if (!fe.opened && fe.celebrated === 0) return null;
  const K = L.fest.kruemel;
  const T = L.story;
  const hint = kruemelHint(game);
  const ready = kruemelReady(game);
  return (<>
    <section class="book-sec grand-story">
      <h3>{L.fest.title}</h3>
      <div class="row-btns">
        {fe.opened && <button type="button" class="btn small ghost" onClick={() => go({ kind: 'festPrep' })}>{L.fest.invitesBook}</button>}
        {fe.celebrated > 0 && <button type="button" class="btn small ghost" onClick={() => go({ kind: 'festival', replay: true })}>{L.fest.replay}</button>}
        {festReady(game) && <button type="button" class="btn small primary" onClick={() => go({ kind: 'finale' })}>{L.fest.ready.start}</button>}
      </div>
    </section>
    {fe.aufguss >= 2 && (
      <section class="book-sec">
        <div class="book-head"><Kruemel class="book-face" /><h3>{K.book}</h3></div>
        <p class="muted small-text">{K.sub}</p>
        <ol class="book-chapters">
          {K.chapters.map((c, i) => {
            const done = i < fe.kruemel;
            const now = i === fe.kruemel && ready;
            return (
              <li key={i} class={done ? 'done' : now ? 'now' : 'locked'}>
                <span class="book-n">{i + 1}</span>
                <span class="book-t">{done || now ? c.title : T.ui.locked}</span>
                {(done || now) && <button type="button" class={`btn small ${now ? 'primary' : 'ghost'}`} onClick={() => go({ kind: 'kruemel', chapter: i })}>{now ? T.ui.read : T.ui.reread}</button>}
              </li>
            );
          })}
        </ol>
        {fe.kruemel >= KRUEMEL_CHAPTERS ? <p class="book-hint done">{K.chapters[KRUEMEL_CHAPTERS - 1].page.text}</p>
          : !ready && hint && <p class="book-hint"><strong>{T.ui.nextHint}</strong> {K.hints[hint]}</p>}
      </section>
    )}
  </>);
}
