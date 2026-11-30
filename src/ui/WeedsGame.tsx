// Minispiel „Unkraut jäten“: vor dem Laden sprießt Weltraum-Unkraut aus den Pflasterfugen.
// Kleines Unkraut: einmal tippen. Große Büschel: zweimal. Blumen stehen lassen, goldene Pusteblumen schnell pflücken.
import { useEffect, useRef, useState } from 'preact/hooks';
import { WEEDS_SECONDS, finishWeeds, minigameMultiplier, steadyTps, weedsAvailable, weedsCooldownLeft } from '../game/engine';
import { game, notify } from '../store';
import { play, unlockAudio } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { clock } from './Minigames';
import { closeModal } from './uistate';

const INK = '#3B2A2F';
const SLOTS = 12;
const COLS = 4;
const GROW = 2.4; // Sekunden je Wachstumsstufe
const SPREAD = 3.2; // so lange steht ein großes Büschel, bevor es sich aussät
const FLOWER_LIFE = 6;
const GOLD_LIFE = 3;
const FLOWER_COLORS = ['#F2B5B0', '#A99BD6', '#A9D8E0', '#FFFFFF'];

type Kind = 'weed' | 'flower' | 'gold';
interface Sprout { id: number; slot: number; kind: Kind; age: number; hp: number; color: string; grown: number }
interface Fx { id: number; slot: number; text: string; bad?: boolean }

function stageOf(s: Sprout): number {
  return s.kind !== 'weed' ? 1 : s.age >= GROW * 2 ? 3 : s.age >= GROW ? 2 : 1;
}

/** Pflasterstein mit Fuge (Hintergrund jedes Feldes). */
function Stone({ i }: { i: number }) {
  return (
    <svg class="weed-stone" viewBox="0 0 64 64" aria-hidden="true">
      <rect x="3" y="3" width="58" height="58" rx="12" fill={i % 3 === 0 ? '#D9CDB8' : i % 3 === 1 ? '#CFC3AE' : '#E2D7C3'} stroke={INK} stroke-width="3" />
      <path d={i % 2 ? 'M14 48 q10 -6 18 2 q8 6 18 -4' : 'M12 40 q12 4 20 -4 q10 -6 20 2'} fill="none" stroke="#9C8E78" stroke-width="2.5" stroke-linecap="round" />
      <circle cx={i % 2 ? 46 : 18} cy="18" r="2.5" fill="#B9AC95" />
    </svg>
  );
}

/** Unkraut in drei Größen, Blume oder goldene Pusteblume. */
export function SproutArt({ kind, stage, color }: { kind: Kind; stage: number; color: string }) {
  const s = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  if (kind === 'flower') {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true"><g {...s}>
        <path d="M32 58 q-2 -14 0 -26" fill="none" stroke="#5E8A45" />
        <path d="M32 48 q-12 -2 -14 -10 q10 0 14 8 z" fill="#9CC08B" stroke-width="2" />
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="32" cy="16" rx="6" ry="9" fill={color} transform={`rotate(${a} 32 26)`} stroke-width="2" />)}
        <circle cx="32" cy="26" r="5" fill="#FFE08A" stroke-width="2" />
      </g></svg>
    );
  }
  if (kind === 'gold') {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true"><g {...s}>
        <path d="M32 58 V30" fill="none" stroke="#5E8A45" />
        <circle cx="32" cy="22" r="15" fill="#FFF3B0" stroke="#E9A23B" stroke-width="2" />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return <path key={i} d={`M32 22 L${32 + Math.cos(a) * 15} ${22 + Math.sin(a) * 15}`} stroke="#E9A23B" stroke-width="1.5" />;
        })}
        <circle cx="32" cy="22" r="4" fill="#E9A23B" stroke-width="1.5" />
      </g></svg>
    );
  }
  // Weltraum-Unkraut: lila-grüne Blätter mit kleinen Augen-Punkten, wird mit jeder Stufe buschiger.
  const leaves = stage === 1 ? 2 : stage === 2 ? 4 : 6;
  const h = stage === 1 ? 14 : stage === 2 ? 22 : 30;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true"><g {...s} stroke-width="2.5">
      {Array.from({ length: leaves }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const tilt = (Math.floor(i / 2) + 1) * 8 * side;
        return <path key={i} d={`M32 56 q${tilt} ${-h * 0.6} ${tilt * 1.7} ${-h} q${-tilt * 0.4} ${h * 0.55} ${-tilt * 1.7} ${h}`} fill={i % 3 === 2 ? '#7FA66A' : '#8DB86F'} />;
      })}
      {stage >= 2 && <circle cx="32" cy={56 - h - 2} r={stage === 3 ? 6 : 4} fill="#A99BD6" />}
      {stage === 3 && (<>
        <circle cx="30" cy={56 - h - 3} r="1.4" fill={INK} stroke="none" /><circle cx="35" cy={56 - h - 3} r="1.4" fill={INK} stroke="none" />
        <path d="M14 58 q4 -6 8 0 M42 58 q4 -6 8 0" fill="none" stroke="#6B8F4E" stroke-width="2" />
      </>)}
    </g></svg>
  );
}

function neighbours(slot: number): number[] {
  const r = Math.floor(slot / COLS), c = slot % COLS;
  const out: number[] = [];
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nc >= 0 && nc < COLS && nr * COLS + nc < SLOTS) out.push(nr * COLS + nc);
  }
  return out;
}

export function WeedsGame() {
  const { L, f, fill } = useL();
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [sprouts, setSprouts] = useState<Sprout[]>([]);
  const [pulled, setPulled] = useState(0);
  const [flowers, setFlowers] = useState(0);
  const [left, setLeft] = useState(WEEDS_SECONDS);
  const [fx, setFx] = useState<Fx[]>([]);
  const [result, setResult] = useState<{ n: number; f: number; coins: number } | null>(null);
  const st = useRef({ sprouts: [] as Sprout[], pulled: 0, flowers: 0, t: 0, nextSpawn: 0, id: 1 });

  const addFx = (slot: number, text: string, bad = false) => {
    const id = st.current.id++;
    setFx((x) => [...x.slice(-6), { id, slot, text, bad }]);
    setTimeout(() => setFx((x) => x.filter((y) => y.id !== id)), 800);
  };

  useEffect(() => {
    if (phase !== 'play') return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.3, (now - last) / 1000);
      last = now;
      const s = st.current;
      s.t += dt;
      const used = new Set(s.sprouts.map((x) => x.slot));
      const keep: Sprout[] = [];
      const born: Sprout[] = [];
      for (const sp of s.sprouts) {
        const age = sp.age + dt;
        if (sp.kind === 'flower' && age >= FLOWER_LIFE) { used.delete(sp.slot); continue; }
        if (sp.kind === 'gold' && age >= GOLD_LIFE) { used.delete(sp.slot); continue; }
        let next = { ...sp, age };
        // Ausgewachsenes Unkraut sät sich in eine freie Nachbarfuge aus.
        if (sp.kind === 'weed' && age >= GROW * 2 + SPREAD) {
          const free = neighbours(sp.slot).filter((n) => !used.has(n));
          if (free.length) {
            const slot = free[Math.floor(Math.random() * free.length)];
            used.add(slot);
            born.push({ id: s.id++, slot, kind: 'weed', age: 0, hp: 1, color: '', grown: 0 });
          }
          next = { ...next, age: GROW * 2 };
        }
        if (next.kind === 'weed' && stageOf(next) === 3 && next.grown < 3) next = { ...next, grown: 3, hp: 2 };
        keep.push(next);
      }
      s.sprouts = [...keep, ...born];
      if (s.t >= s.nextSpawn) {
        const free = Array.from({ length: SLOTS }, (_, i) => i).filter((i) => !used.has(i));
        if (free.length) {
          const slot = free[Math.floor(Math.random() * free.length)];
          const r = Math.random();
          const kind: Kind = r < 0.07 ? 'gold' : r < 0.27 ? 'flower' : 'weed';
          s.sprouts = [...s.sprouts, { id: s.id++, slot, kind, age: 0, hp: 1, color: FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)], grown: 0 }];
        }
        const pace = Math.max(0.45, 1.2 - s.t * 0.016);
        s.nextSpawn = s.t + pace * (0.7 + Math.random() * 0.6);
      }
      const remaining = WEEDS_SECONDS - s.t;
      if (remaining <= 0) {
        const coins = finishWeeds(game, s.pulled, s.flowers);
        setResult({ n: s.pulled, f: s.flowers, coins });
        setPhase('done');
        play(coins > 0 ? 'discover' : 'page');
        notify();
        return;
      }
      setSprouts(s.sprouts);
      setLeft(remaining);
    }, 100);
    return () => clearInterval(timer);
  }, [phase]);

  const start = () => {
    unlockAudio();
    st.current = { sprouts: [], pulled: 0, flowers: 0, t: 0, nextSpawn: 0.3, id: 1 };
    setSprouts([]); setPulled(0); setFlowers(0); setLeft(WEEDS_SECONDS);
    setPhase('play');
  };

  const tap = (id: number) => {
    const s = st.current;
    const sp = s.sprouts.find((x) => x.id === id);
    if (!sp) return;
    if (sp.kind === 'flower') {
      s.flowers++;
      s.sprouts = s.sprouts.filter((x) => x.id !== id);
      addFx(sp.slot, L.weeds.oops, true);
      play('page');
    } else if (sp.kind === 'gold') {
      s.pulled += 3;
      s.sprouts = s.sprouts.filter((x) => x.id !== id);
      addFx(sp.slot, '+3');
      play('catch');
    } else if (sp.hp > 1) {
      s.sprouts = s.sprouts.map((x) => (x.id === id ? { ...x, hp: x.hp - 1 } : x));
      addFx(sp.slot, L.weeds.tug);
      play('click');
    } else {
      const big = stageOf(sp) === 3;
      s.pulled += big ? 2 : 1;
      s.sprouts = s.sprouts.filter((x) => x.id !== id);
      addFx(sp.slot, big ? '+2' : '+1');
      play('click');
    }
    setSprouts(s.sprouts); setPulled(s.pulled); setFlowers(s.flowers);
  };

  const wait = weedsCooldownLeft(game);
  const g = game.weedGame;
  const perWeed = Math.max(15, steadyTps(game) * 2) * minigameMultiplier(game);

  return (
    <Modal title={L.weeds.title} wide full>
      {phase === 'intro' && (
        <div class="mini-intro">
          <div class="cups-hero weed-hero" aria-hidden="true"><SproutArt kind="weed" stage={3} color="" /><SproutArt kind="flower" stage={1} color="#F2B5B0" /><SproutArt kind="gold" stage={1} color="" /></div>
          <div>
            <p>{L.weeds.intro}</p>
            <p>{L.weeds.tips}</p>
            <p class="muted">{L.weeds.reward} (≈ {f(perWeed)})</p>
            <p class="garden-stats">{g.rounds ? fill(L.weeds.stats, { best: g.best, rounds: g.rounds }) : L.weeds.first}</p>
            {wait > 0 && <p class="garden-wait" role="status">{fill(L.weeds.readyIn, { t: clock(wait) })}</p>}
            <div class="row">
              <button type="button" class="btn primary" disabled={!weedsAvailable(game)} onClick={start}>{L.weeds.start}</button>
              <button type="button" class="btn ghost" onClick={closeModal}>{L.weeds.later}</button>
            </div>
          </div>
        </div>
      )}
      {phase === 'play' && (
        <>
          <div class="mini-bar">
            <strong>{fill(L.weeds.pulled, { n: pulled })}</strong>
            <span class={flowers ? 'bad' : ''}>{fill(L.weeds.flowers, { n: flowers })}</span>
            <strong class={left < 8 ? 'hurry' : ''}>{fill(L.weeds.time, { s: Math.ceil(left) })}</strong>
          </div>
          <div class="weed-front" aria-hidden="true">
            <svg viewBox="0 0 400 40" preserveAspectRatio="none"><rect width="400" height="40" fill="#C8693F" /><path d="M0 40 V30 H400 V40" fill="#E9A23B" stroke={INK} stroke-width="3" /><rect x="180" y="4" width="40" height="28" rx="6" fill="#5B4A6E" stroke={INK} stroke-width="3" /></svg>
          </div>
          <div class="weed-yard">
            {Array.from({ length: SLOTS }, (_, i) => {
              const sp = sprouts.find((x) => x.slot === i);
              const stage = sp ? stageOf(sp) : 0;
              return (
                <div key={i} class="weed-slot">
                  <Stone i={i} />
                  {sp && (
                    <button type="button" class={`weed-btn ${sp.kind} s${stage} ${sp.hp > 1 ? 'tough' : ''}`}
                      aria-label={sp.kind === 'flower' ? L.weeds.flowerLabel : sp.kind === 'gold' ? L.weeds.goldLabel : sp.hp > 1 ? L.weeds.bigLabel : L.weeds.weedLabel}
                      onPointerDown={(e) => { e.preventDefault(); tap(sp.id); }}
                      onClick={(e) => { if ((e as MouseEvent).detail === 0) tap(sp.id); }}>
                      <SproutArt kind={sp.kind} stage={stage} color={sp.color} />
                    </button>
                  )}
                  {fx.filter((x) => x.slot === i).map((x) => <span key={x.id} class={`pop ${x.bad ? 'bad' : ''}`}>{x.text}</span>)}
                </div>
              );
            })}
          </div>
        </>
      )}
      {phase === 'done' && result && (
        <div class="mini-intro">
          <div class="cups-hero weed-hero" aria-hidden="true"><SproutArt kind="flower" stage={1} color="#A99BD6" /></div>
          <div>
            <h3>{L.weeds.done}</h3>
            <p><strong>{fill(L.weeds.result, { n: result.n, f: result.f })}</strong></p>
            <p>{result.coins > 0 ? fill(L.weeds.tip, { n: f(result.coins) }) : L.weeds.noTip}</p>
            <p class="muted">{fill(L.weeds.again, { t: clock(weedsCooldownLeft(game)) })}</p>
            <button type="button" class="btn primary" onClick={closeModal}>{L.weeds.finish}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
