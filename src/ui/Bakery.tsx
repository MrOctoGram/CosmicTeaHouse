// Keksbäckerei: Bleche im Sternenofen im richtigen Moment herausholen.
// Die Kekse kommen in die Keksdose am Tresen. Solange Kekse drin sind, wirkt ihr Bonus.
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  BAKE_SECONDS, DOUGHS, DOUGH_AROMAS, DOUGH_UNLOCK, Dough, JAR_MAX, JAR_SLOTS, SHAPES, Shape, bakeryAvailable, bakeryCooldownLeft, doughUnlocked, finishBaking, jarInterval,
} from '../game/engine';
import { game, notify } from '../store';
import { HERB_UNLOCK } from '../game/pantry';
import { bookComplete } from '../game/dex';
import { buzz, play, setMood, unlockAudio } from '../audio';
import { Modal } from './Modal';
import { useFrame } from './frames';
import { useL } from './hooks';
import { clock } from './Minigames';
import { closeModal } from './uistate';

const INK = '#3B2A2F';
const COLORS: Record<Dough, [string, string, string]> = {
  butter: ['#F6E6B8', '#E3A857', '#6B4430'],
  choco: ['#A87A5A', '#6B4430', '#2B1A12'],
  matcha: ['#DDEBB5', '#9CC08B', '#5A5030'],
  cinnamon: ['#EED2A4', '#C27A3E', '#4A2A18'],
  lemon: ['#FFF6C4', '#F2CB4C', '#6B5020'],
};
const LID: Record<Dough, string> = { butter: '#C8693F', choco: '#6B4430', matcha: '#7FA66A', cinnamon: '#B85E36', lemon: '#E9C23B' };
const SPRINKLE: Record<Dough, string> = { butter: '#F2B5B0', choco: '#FFF3B0', matcha: '#FFFFFF', cinnamon: '#FBF4E6', lemon: '#9CC08B' };

function mix(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join('')}`;
}

/** Farbe nach Backgrad: 0 roh, 0.85 goldbraun, ab 1.1 verbrannt. */
export function bakeColor(dough: Dough, p: number): string {
  const [raw, gold, burnt] = COLORS[dough];
  return p < 0.85 ? mix(raw, gold, p / 0.85) : mix(gold, burnt, (p - 0.85) / 0.35);
}

const STAR = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const r = i % 2 ? 9 : 19;
  return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
}).join(' ');

/** Ein Keks in Stern-, Mond- oder Planetenform. */
export function CookieShape({ dough, shape, p = 0.85 }: { dough: Dough; shape: Shape; p?: number }) {
  const fill = bakeColor(dough, p);
  const s = { stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' } as const;
  const dots = p < 1.05 ? SPRINKLE[dough] : '#3B2A2F';
  return (
    <g>
      {shape === 'star' && <polygon points={STAR} fill={fill} {...s} />}
      {shape === 'moon' && <path d="M6 -17 a18 18 0 1 0 10 31 a14 14 0 1 1 -10 -31 z" fill={fill} {...s} />}
      {shape === 'planet' && (<>
        <ellipse cx="0" cy="2" rx="22" ry="6" fill="none" stroke={INK} stroke-width="5" />
        <ellipse cx="0" cy="2" rx="22" ry="6" fill="none" stroke={mix(fill, '#FFFFFF', 0.25)} stroke-width="2.5" />
        <circle r="13" fill={fill} {...s} />
        <path d="M-21 4 q21 9 42 0" fill="none" stroke={INK} stroke-width="2.5" />
      </>)}
      <circle cx="-4" cy="-3" r="1.6" fill={dots} /><circle cx="4" cy="2" r="1.6" fill={dots} /><circle cx="-1" cy="6" r="1.4" fill={dots} />
    </g>
  );
}

export function CookieArt({ dough, shape, p, class: cls }: { dough: Dough; shape: Shape; p?: number; class?: string }) {
  return <svg class={cls} viewBox="-26 -24 52 48" aria-hidden="true"><CookieShape dough={dough} shape={shape} p={p} /></svg>;
}

/** Keksdose auf dem Tresen; je voller, desto mehr Kekse sieht man. */
export function CookieJarArt({ n, dough, slot = 0 }: { n: number; dough: Dough; slot?: number }) {
  const shown = Math.max(1, Math.min(6, Math.ceil((n / JAR_MAX) * 6)));
  const spots = [[-9, 18], [8, 19], [0, 10], [-10, 4], [10, 5], [0, -3]];
  // v1.20: Belohnung fürs volle Keksbuch.
  const golden = !!game.dex && bookComplete(game, 'cookies');
  return (
    <svg class={`cookie-jar j${slot}`} viewBox="-24 -34 48 64" aria-hidden="true">
      <rect x="-16" y="-30" width="32" height="8" rx="3" fill={golden ? '#FFD34D' : LID[dough]} stroke={INK} stroke-width="3" />
      <path d="M-18 -22 h36 v40 q0 8 -8 8 h-20 q-8 0 -8 -8 z" fill={golden ? '#FFF3C4' : '#E6F4F7'} fill-opacity="0.75" stroke={golden ? '#B07A12' : INK} stroke-width="3" />
      {golden && <path d={`M14 -34 l1.6 3.4 l3.6 .4 l-2.7 2.4 l.8 3.6 l-3.3 -1.9 l-3.3 1.9 l.8 -3.6 l-2.7 -2.4 l3.6 -.4 z`} fill="#FFF3B0" stroke={INK} stroke-width="1.4" />}
      {spots.slice(0, shown).map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(0.36) rotate(${i * 37})`}><CookieShape dough={dough} shape={(['star', 'moon', 'planet'] as Shape[])[i % 3]} /></g>
      ))}
      <path d="M-12 -16 v26" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.8" />
    </svg>
  );
}

/** Keksregal: alle Dosen mit Inhalt, Wirkung und Restzeit (Tageskarte, Bäckerei). */
export function JarStatus({ compact }: { compact?: boolean }) {
  const { L, fill, ft } = useL();
  const jars = game.bakery.jars;
  if (!jars.length) return compact ? null : <p class="muted jar-empty">{L.kekse.shelfEmpty}</p>;
  return (
    <div class="jar-shelf" aria-label={L.kekse.shelf}>
      {jars.map((j) => {
        const name = L.v1.bakery.cookies[`${j.dough}-${j.shape}` as keyof typeof L.v1.bakery.cookies];
        return (
          <div key={j.dough} class="jar-status">
            <CookieArt dough={j.dough} shape={j.shape} class="jar-cookie" />
            <span>{fill(L.kekse.jarLine, { n: j.n, name, t: ft(j.n * jarInterval(game, j)) })} · <span class="good">{L.v1.bakery.doughs[j.dough].effect}{j.shape === 'star' ? ' ×1,6' : ''}</span></span>
          </div>
        );
      })}
    </div>
  );
}

// ---------- Minispiel ----------

const RACKS = 3;
const GOOD_FROM = 0.62;
const PERFECT_FROM = 0.78;
const PERFECT_TO = 0.92;
const GOOD_TO = 1.02;
const AUTO_BURN = 1.3;

interface Tray { id: number; p: number; speed: number; wait: number; lucky: boolean }
const LUCKY_CHANCE = 0.1;
const HEAT_SECONDS = 4;
interface Fx { id: number; rack: number; text: string; tone: 'good' | 'perfect' | 'bad' }

function grade(p: number): 'raw' | 'good' | 'perfect' | 'burnt' {
  if (p < GOOD_FROM) return 'raw';
  if (p >= PERFECT_FROM && p <= PERFECT_TO) return 'perfect';
  if (p <= GOOD_TO) return 'good';
  return 'burnt';
}

export function BakeryGame() {
  const { L, fill } = useL();
  const [phase, setPhase] = useState<'pick' | 'play' | 'done'>('pick');
  const [dough, setDough] = useState<Dough>(game.bakery.jars[0]?.dough ?? 'butter');
  const [shape, setShape] = useState<Shape>(game.bakery.jars[0]?.shape ?? 'star');
  const [trays, setTrays] = useState<(Tray | null)[]>([null, null, null]);
  const [counts, setCounts] = useState({ p: 0, g: 0, l: 0, b: 0 });
  const [heat, setHeat] = useState(false);
  const [left, setLeft] = useState(BAKE_SECONDS);
  const [fx, setFx] = useState<Fx[]>([]);
  const [result, setResult] = useState<{ n: number; fresh: boolean; replaced: boolean; unlocked: Dough[] } | null>(null);
  const newState = () => ({ trays: [null, null, null] as (Tray | null)[], waits: [0.2, 1.1, 2.0], t: 0, id: 1, counts: { p: 0, g: 0, l: 0, b: 0 }, heatAt: 10 + Math.random() * 14 });
  const st = useRef(newState());

  useEffect(() => { setMood('bakery'); return () => setMood(null); }, []);

  const addFx = (rack: number, text: string, tone: Fx['tone']) => {
    const id = st.current.id++;
    setFx((x) => [...x.slice(-5), { id, rack, text, tone }]);
    setTimeout(() => setFx((x) => x.filter((y) => y.id !== id)), 900);
  };

  const end = () => {
    const s = st.current;
    const id = `${dough}-${shape}`;
    const fresh = !game.bakery.baked.includes(id);
    const before = game.bakery.jars.map((j) => j.dough);
    const lockedBefore = DOUGHS.filter((d) => !doughUnlocked(game, d));
    const n = finishBaking(game, dough, shape, s.counts.p, s.counts.g, s.counts.l, s.counts.b);
    const replaced = n > 0 && before.length >= JAR_SLOTS && !before.includes(dough);
    setResult({ n, fresh: fresh && n > 0, replaced, unlocked: lockedBefore.filter((d) => doughUnlocked(game, d)) });
    setPhase('done');
    play(n > 0 ? 'discover' : 'page');
    notify();
  };

  useFrame((dt) => {
      const s = st.current;
      s.t += dt;
      // Einmal pro Schicht glüht der Ofen kurz auf: alles bäckt schneller.
      const hot = s.t >= s.heatAt && s.t < s.heatAt + HEAT_SECONDS;
      s.trays = s.trays.map((tr, i) => {
        if (!tr) {
          s.waits[i] -= dt;
          if (s.waits[i] <= 0 && s.t < BAKE_SECONDS - 2) return { id: s.id++, p: 0, speed: (0.2 + Math.random() * 0.14) * (1 + s.t / BAKE_SECONDS * 0.7), wait: 0, lucky: Math.random() < LUCKY_CHANCE };
          return null;
        }
        const p = tr.p + tr.speed * (hot ? 1.5 : 1) * dt;
        if (p >= AUTO_BURN) {
          s.counts = { ...s.counts, b: s.counts.b + 1 };
          s.waits[i] = 0.8 + Math.random() * 0.8;
          addFx(i, L.v1.bakery.burnt, 'bad');
          play('burnt');
          return null;
        }
        return { ...tr, p };
      });
      const remaining = BAKE_SECONDS - s.t;
      if (remaining <= 0 || (s.t > BAKE_SECONDS - 2 && s.trays.every((x) => !x))) {
        end();
        return;
      }
      setTrays(s.trays);
      setCounts(s.counts);
      setLeft(remaining);
      setHeat(hot);
  }, phase === 'play', 0.2);

  const start = () => {
    unlockAudio();
    st.current = newState();
    setTrays([null, null, null]); setCounts({ p: 0, g: 0, l: 0, b: 0 }); setHeat(false); setLeft(BAKE_SECONDS); setFx([]);
    setPhase('play');
  };

  const pull = (i: number) => {
    const s = st.current;
    const tr = s.trays[i];
    if (!tr) return;
    const g = grade(tr.p);
    if (g === 'raw') { addFx(i, L.v1.bakery.raw, 'bad'); play('page'); buzz(30); return; }
    if (tr.lucky && (g === 'perfect' || g === 'good')) { s.counts = { ...s.counts, l: s.counts.l + 1 }; addFx(i, L.kekse.lucky, 'perfect'); play('star'); buzz([10, 30, 10, 30]); }
    else if (g === 'perfect') { s.counts = { ...s.counts, p: s.counts.p + 1 }; addFx(i, L.v1.bakery.perfect, 'perfect'); play('ding'); buzz([10, 30, 10]); }
    else if (g === 'good') { s.counts = { ...s.counts, g: s.counts.g + 1 }; addFx(i, L.v1.bakery.good, 'good'); play('buy'); buzz(15); }
    else { s.counts = { ...s.counts, b: s.counts.b + 1 }; addFx(i, L.v1.bakery.burnt, 'bad'); play('burnt'); buzz(40); }
    s.trays = s.trays.map((x, k) => (k === i ? null : x));
    s.waits[i] = 0.5 + Math.random() * 0.9;
    setTrays(s.trays); setCounts(s.counts);
  };

  const wait = bakeryCooldownLeft(game);
  const cookieName = (d: Dough, sh: Shape) => L.v1.bakery.cookies[`${d}-${sh}` as keyof typeof L.v1.bakery.cookies];
  const jars = game.bakery.jars;
  const own = jars.find((j) => j.dough === dough);
  const lowest = jars.length >= JAR_SLOTS && !own ? jars.reduce((a, b) => (b.n < a.n ? b : a)) : null;
  const countText = fill(L.kekse.countsLucky, { p: counts.p, g: counts.g, l: counts.l, b: counts.b });

  return (
    <Modal title={L.v1.bakery.title} wide full>
      {phase === 'pick' && (
        <div class="bake-pick">
          <p>{L.v1.bakery.intro}</p>
          <div class="bake-preview">
            <CookieArt dough={dough} shape={shape} class="bake-hero" />
            <div>
              <strong class="bake-name">{cookieName(dough, shape)}</strong>
              <span class="good">{L.v1.bakery.doughs[dough].effect} · {L.v1.bakery.shapes[shape].effect}</span>
              <small class="muted">{fill(L.kekse.aromaLike, { aromas: DOUGH_AROMAS[dough].map((a) => L.aromas[a]).join(', ') })}</small>
              {own && <small>{fill(L.kekse.addTo, { name: cookieName(own.dough, own.shape) })}</small>}
              {lowest && <small class="bad">{fill(L.kekse.replaceWarn, { name: cookieName(lowest.dough, lowest.shape) })}</small>}
            </div>
          </div>
          <h3>{L.v1.bakery.dough}</h3>
          <div class="chips" role="radiogroup" aria-label={L.v1.bakery.dough}>
            {DOUGHS.map((d) => {
              const open = doughUnlocked(game, d);
              return (
                <button key={d} type="button" role="radio" aria-checked={dough === d} disabled={!open} class={`chip bake-chip ${dough === d ? 'on' : ''} ${open ? '' : 'locked-chip'}`} onClick={() => { setDough(d); play('page'); }}>
                  <CookieArt dough={d} shape={shape} class="chip-cookie" /><span><strong>{L.v1.bakery.doughs[d].name}</strong><small>{open ? L.v1.bakery.doughs[d].effect : (HERB_UNLOCK[d] > 0 ? fill(L.vorrat.doughHerbs, { n: DOUGH_UNLOCK[d], h: HERB_UNLOCK[d] }) : fill(L.kekse.doughLocked, { n: DOUGH_UNLOCK[d] }))}</small></span>
                </button>
              );
            })}
          </div>
          <h3>{L.v1.bakery.shape}</h3>
          <div class="chips" role="radiogroup" aria-label={L.v1.bakery.shape}>
            {SHAPES.map((sh) => (
              <button key={sh} type="button" role="radio" aria-checked={shape === sh} class={`chip bake-chip ${shape === sh ? 'on' : ''}`} onClick={() => { setShape(sh); play('page'); }}>
                <CookieArt dough={dough} shape={sh} class="chip-cookie" /><span><strong>{L.v1.bakery.shapes[sh].name}</strong><small>{L.v1.bakery.shapes[sh].effect}</small></span>
              </button>
            ))}
          </div>
          <p class="muted">{L.v1.bakery.how}</p>
          {game.pantry.items.herbs >= 2 && game.pantry.herbsOn && <p class="pt-status">{fill(L.vorrat.herbsStatus, { n: game.pantry.items.herbs })}</p>}
          <p class="garden-stats">{game.bakery.rounds ? fill(L.v1.bakery.stats, { n: game.bakery.baked.length, total: DOUGHS.length * SHAPES.length, total2: game.bakery.total }) : L.v1.bakery.first}</p>
          <h3>{L.kekse.shelf}</h3>
          <p class="muted small-text">{L.kekse.shelfHint}</p>
          <JarStatus />
          {wait > 0 && <p class="garden-wait" role="status">{fill(L.v1.bakery.readyIn, { t: clock(wait) })}</p>}
          <div class="row">
            <button type="button" class="btn primary" disabled={!bakeryAvailable(game)} onClick={start}>{L.v1.bakery.start}</button>
            <button type="button" class="btn ghost" onClick={closeModal}>{L.v1.bakery.later}</button>
          </div>
        </div>
      )}
      {phase === 'play' && (
        <>
          <div class="mini-bar">
            <strong class="good">{countText}</strong>
            {heat && <strong class="bake-heat" role="status">{L.kekse.heat}</strong>}
            <strong class={left < 6 ? 'hurry' : ''}>{fill(L.v1.bakery.time, { s: Math.ceil(left) })}</strong>
          </div>
          <div class={`oven ${heat ? 'hot' : ''}`}>
            <svg class="oven-top" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true">
              <rect x="4" y="6" width="292" height="30" rx="10" fill="#C8693F" stroke={INK} stroke-width="4" />
              {[40, 80, 120].map((x) => <circle key={x} cx={x} cy="21" r="7" fill="#FBF4E6" stroke={INK} stroke-width="3" />)}
              <rect x="190" y="13" width="80" height="16" rx="5" fill="#3B2A2F" /><text x="230" y="25" text-anchor="middle" font-size="11" font-weight="800" fill="#FFB86B">180°</text>
            </svg>
            {Array.from({ length: RACKS }, (_, i) => {
              const tr = trays[i];
              const g = tr ? grade(tr.p) : 'raw';
              return (
                <button key={i} type="button" class={`rack ${tr ? `has g-${g}` : 'empty'} ${tr?.lucky ? 'lucky' : ''}`} disabled={!tr}
                  onPointerDown={(e) => { e.preventDefault(); pull(i); }}
                  onClick={(e) => { if ((e as MouseEvent).detail === 0) pull(i); }}
                  aria-label={tr ? `${L.v1.bakery.pull} ${i + 1}` : L.v1.bakery.empty}>
                  <svg viewBox="0 0 300 92" aria-hidden="true">
                    <rect x="4" y="4" width="292" height="84" rx="12" fill="#3B2420" stroke={INK} stroke-width="4" />
                    <rect x="14" y="12" width="272" height="68" rx="8" fill={tr ? (tr.lucky ? '#FFEFA8' : '#FFD9A0') : '#6B4A3E'} />
                    {tr?.lucky && <path d="M40 30 l3 -7 l3 7 l-3 7 z M206 34 l2 -5 l2 5 l-2 5 z M150 24 l2 -4 l2 4 l-2 4 z" fill="#FFF8D6" stroke={INK} stroke-width="1.5" />}
                    {tr && <rect x="14" y="12" width="272" height="68" rx="8" fill="#FF8A3C" fill-opacity={0.15 + Math.min(1, tr.p) * 0.25} />}
                    <path d="M24 20 h252" stroke="#C8693F" stroke-width="3" stroke-dasharray="10 6" opacity={tr ? 0.9 : 0.4} />
                    {tr && (<>
                      <rect x="30" y="56" width="180" height="10" rx="3" fill="#9AA3B5" stroke={INK} stroke-width="2.5" />
                      {[60, 120, 180].map((x) => <g key={x} transform={`translate(${x} 44) scale(0.8)`}><CookieShape dough={dough} shape={shape} p={tr.p} /></g>)}
                      {tr.p > 1.05 && <path d="M70 26 q-6 -10 2 -16 M130 24 q-6 -10 2 -16 M190 26 q-6 -10 2 -16" fill="none" stroke="#9AA3B5" stroke-width="3" stroke-linecap="round" />}
                      <g transform="translate(232 18)">
                        <rect x="0" y="0" width="16" height="58" rx="5" fill="#FBF4E6" stroke={INK} stroke-width="2.5" />
                        <rect x="2" y={56 - (GOOD_TO / AUTO_BURN) * 54} width="12" height={((GOOD_TO - GOOD_FROM) / AUTO_BURN) * 54} fill="#9CC08B" />
                        <rect x="2" y={56 - (PERFECT_TO / AUTO_BURN) * 54} width="12" height={((PERFECT_TO - PERFECT_FROM) / AUTO_BURN) * 54} fill="#FFD447" />
                        <path d={`M-6 ${56 - (Math.min(tr.p, AUTO_BURN) / AUTO_BURN) * 54} h28`} stroke={INK} stroke-width="4" stroke-linecap="round" />
                      </g>
                    </>)}
                  </svg>
                  {tr && <span class="rack-pull">{L.v1.bakery.pull}</span>}
                  {fx.filter((x) => x.rack === i).map((x) => <span key={x.id} class={`pop ${x.tone}`}>{x.text}</span>)}
                </button>
              );
            })}
          </div>
        </>
      )}
      {phase === 'done' && result && (
        <div class="mini-intro">
          <div class="cups-hero" aria-hidden="true"><CookieArt dough={dough} shape={shape} /></div>
          <div>
            <h3>{L.v1.bakery.done}</h3>
            <p><strong>{countText}</strong></p>
            <p>{result.n > 0 ? fill(L.v1.bakery.result, { n: result.n }) : L.v1.bakery.nothing}</p>
            {result.fresh && <p class="good"><strong>{L.v1.bakery.newCookie}</strong> {cookieName(dough, shape)}</p>}
            {result.replaced && <p class="muted">{L.v1.bakery.replaced}</p>}
            {result.unlocked.map((d) => <p key={d} class="garden-unlock">{fill(L.kekse.newDough, { name: L.v1.bakery.doughs[d].name })}</p>)}
            <JarStatus />
            <p class="muted">{fill(L.v1.bakery.again, { t: clock(bakeryCooldownLeft(game)) })}</p>
            <button type="button" class="btn primary" onClick={closeModal}>{L.v1.bakery.finish}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
