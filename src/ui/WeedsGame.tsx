// Minispiel „Unkraut jäten“: vor dem Laden sprießt Weltraum-Unkraut aus den Pflasterfugen.
// Kleines Unkraut: einmal tippen. Große Büschel: zweimal. Blumen stehen lassen, goldene Pusteblumen schnell pflücken.
import { useRef, useState } from 'preact/hooks';
import { addMastery, finishWeeds, masteryRewardMult, minigameMultiplier, steadyTps, weedsAvailable, weedsCooldownLeft, weedsRules } from '../game/engine';
import { game, notify } from '../store';
import { play, unlockAudio } from '../audio';
import { Modal } from './Modal';
import { useFrame } from './frames';
import { useL } from './hooks';
import { clock } from './Minigames';
import { closeModal } from './uistate';
import { HudIcons, MasteryPanel, MasteryResult, MiniHud } from './Mastery';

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

const STONE_SHAPES = [
  'M10 7 Q32 3 54 8 Q59 30 55 54 Q32 59 9 55 Q5 30 10 7 Z',
  'M8 10 Q30 5 56 7 Q58 32 54 56 Q30 58 7 54 Q5 34 8 10 Z',
  'M11 8 Q34 5 55 10 Q57 34 53 55 Q28 57 10 56 Q6 28 11 8 Z',
];

/** Pflasterstein mit Fuge (Hintergrund jedes Feldes). */
function Stone({ i }: { i: number }) {
  return (
    <svg class="weed-stone" viewBox="0 0 64 64" aria-hidden="true">
      <path d={STONE_SHAPES[i % STONE_SHAPES.length]} fill={i % 3 === 0 ? '#E3D6BF' : i % 3 === 1 ? '#D8CAB1' : '#EADFCB'} stroke={INK} stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
      <path d={i % 2 ? 'M16 46 q8 -4 14 1' : 'M38 18 q6 3 10 -1'} fill="none" stroke="#B5A68C" stroke-width="1.8" stroke-linecap="round" />
      <path d={i % 2 ? 'M10 14 q6 -2 10 2' : 'M42 50 q5 -3 10 1'} fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.7" />
      {i % 4 === 1 && <path d="M3 62 q2 -7 4 0 q2 -6 4 0 q2 -7 4 0" fill="#6F9E55" />}
      {i % 5 === 3 && <g stroke={INK} stroke-width="1.5" vector-effect="non-scaling-stroke"><circle cx="56" cy="8" r="3" fill="#9CC08B" /><circle cx="60" cy="11" r="3" fill="#9CC08B" /><circle cx="56" cy="13" r="3" fill="#9CC08B" /></g>}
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
  const h = stage === 1 ? 16 : stage === 2 ? 24 : 32;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true"><g {...s} stroke-width="2">
      {Array.from({ length: leaves }, (_, i) => {
        // Breite, gebogene Blätter, die mit jeder Stufe weiter aufgefächert sind.
        const side = i % 2 ? 1 : -1;
        const spread = (Math.floor(i / 2) + 1) * 0.36 * side;
        const len = h * (1 - Math.floor(i / 2) * 0.12);
        const tx = 32 + Math.sin(spread) * len, ty = 57 - Math.cos(spread) * len;
        const mx = (32 + tx) / 2, my = (57 + ty) / 2;
        const nx = -(ty - 57) / len, ny = (tx - 32) / len;
        const w = 4 + stage;
        return <path key={i} d={`M32 57 Q${mx + nx * w} ${my + ny * w} ${tx} ${ty} Q${mx - nx * w * 0.6} ${my - ny * w * 0.6} 32 57 Z`} fill={i % 3 === 2 ? '#7FA66A' : '#9CCB7A'} />;
      })}
      {stage >= 2 && <path d={`M32 57 Q30 ${57 - h * 0.5} 32 ${56 - h}`} fill="none" stroke="#5E8A45" stroke-width="2.5" />}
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
  const [left, setLeft] = useState(weedsRules(game).seconds);
  const [fx, setFx] = useState<Fx[]>([]);
  const [result, setResult] = useState<{ n: number; f: number; coins: number; xp: number; levels: number[] } | null>(null);
  const rules = useRef(weedsRules(game));
  const R = rules.current;
  const st = useRef({ sprouts: [] as Sprout[], pulled: 0, flowers: 0, t: 0, nextSpawn: 0, id: 1 });

  const addFx = (slot: number, text: string, bad = false) => {
    const id = st.current.id++;
    setFx((x) => [...x.slice(-6), { id, slot, text, bad }]);
    setTimeout(() => setFx((x) => x.filter((y) => y.id !== id)), 800);
  };

  useFrame((dt) => {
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
        if (sp.kind === 'weed' && age >= GROW * 2 + SPREAD * R.spreadMult) {
          const free = neighbours(sp.slot).filter((n) => !used.has(n));
          if (free.length) {
            const slot = free[Math.floor(Math.random() * free.length)];
            used.add(slot);
            born.push({ id: s.id++, slot, kind: 'weed', age: 0, hp: 1, color: '', grown: 0 });
          }
          next = { ...next, age: GROW * 2 };
        }
        if (next.kind === 'weed' && stageOf(next) === 3 && next.grown < 3) next = { ...next, grown: 3, hp: R.bigHp };
        keep.push(next);
      }
      s.sprouts = [...keep, ...born];
      if (s.t >= s.nextSpawn) {
        const free = Array.from({ length: SLOTS }, (_, i) => i).filter((i) => !used.has(i));
        if (free.length) {
          const slot = free[Math.floor(Math.random() * free.length)];
          const r = Math.random();
          const kind: Kind = r < R.goldChance ? 'gold' : r < R.goldChance + 0.2 ? 'flower' : 'weed';
          s.sprouts = [...s.sprouts, { id: s.id++, slot, kind, age: 0, hp: 1, color: FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)], grown: 0 }];
        }
        const pace = Math.max(0.45, 1.2 - s.t * 0.016);
        s.nextSpawn = s.t + pace * (0.7 + Math.random() * 0.6);
      }
      const remaining = R.seconds - s.t;
      if (remaining <= 0) {
        const coins = finishWeeds(game, s.pulled, s.flowers);
        const m = addMastery(game, 'weeds', s.pulled);
        setResult({ n: s.pulled, f: s.flowers, coins, xp: m.xp, levels: m.levels });
        setPhase('done');
        play(coins > 0 ? 'discover' : 'page');
        notify();
        return;
      }
      setSprouts(s.sprouts);
      setLeft(remaining);
  }, phase === 'play', 0.3);

  const start = () => {
    unlockAudio();
    rules.current = weedsRules(game);
    st.current = { sprouts: [], pulled: 0, flowers: 0, t: 0, nextSpawn: 0.3, id: 1 };
    setSprouts([]); setPulled(0); setFlowers(0); setLeft(rules.current.seconds);
    setPhase('play');
  };

  const tap = (id: number) => {
    const s = st.current;
    const sp = s.sprouts.find((x) => x.id === id);
    if (!sp) return;
    if (sp.kind === 'flower' && R.flowerSafe) {
      addFx(sp.slot, L.mastery.hud.spared);
      play('click');
      return;
    } else if (sp.kind === 'flower') {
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
      if (big && R.rake) {
        // Rechen: kleine Sprösslinge in den Nachbarfugen gehen gleich mit.
        const near = new Set(neighbours(sp.slot));
        const raked = s.sprouts.filter((x) => near.has(x.slot) && x.kind === 'weed' && stageOf(x) === 1);
        if (raked.length) {
          s.pulled += raked.length;
          s.sprouts = s.sprouts.filter((x) => !raked.includes(x));
          raked.forEach((x) => addFx(x.slot, '+1'));
        }
      }
      play('click');
    }
    setSprouts(s.sprouts); setPulled(s.pulled); setFlowers(s.flowers);
  };

  const wait = weedsCooldownLeft(game);
  const g = game.weedGame;
  const perWeed = Math.max(15, steadyTps(game) * 2) * minigameMultiplier(game) * masteryRewardMult(game, 'weeds');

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
            <MasteryPanel g="weeds" />
          </div>
        </div>
      )}
      {phase === 'play' && (
        <>
          <MiniHud
            items={[
              { icon: HudIcons.weed, label: L.mastery.hud.score, value: pulled },
              { icon: HudIcons.flower, label: L.mastery.hud.misses, value: flowers, bad: flowers > 0 },
            ]}
            left={left} total={R.seconds} timeLabel={fill(L.weeds.time, { s: Math.ceil(left) })} />
          <div class="weed-front" aria-hidden="true">
            <svg viewBox="0 0 800 40" preserveAspectRatio="xMidYMax slice">
              <rect width="800" height="40" fill="#C8693F" />
              {Array.from({ length: 40 }, (_, i) => <path key={i} d={`M${i * 20} 0 v22 q10 8 20 0 v-22 z`} fill={i % 2 ? '#FBF4E6' : '#F2B5B0'} stroke={INK} stroke-width="1.5" />)}
              <path d="M0 34 H800 V40 H0 z" fill="#E9A23B" stroke={INK} stroke-width="2" />
              <rect x="386" y="12" width="28" height="22" rx="4" fill="#5B4A6E" stroke={INK} stroke-width="2" />
              <circle cx="408" cy="24" r="1.6" fill="#FFE08A" />
              <g stroke={INK} stroke-width="1.5"><path d="M160 34 v-8 h14 v8" fill="#C8693F" /><circle cx="164" cy="24" r="4" fill="#F2B5B0" /><circle cx="171" cy="23" r="4" fill="#A99BD6" /><path d="M626 34 v-8 h14 v8" fill="#C8693F" /><circle cx="630" cy="24" r="4" fill="#FFE08A" /><circle cx="637" cy="23" r="4" fill="#A9D8E0" /></g>
            </svg>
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
            <MasteryResult g="weeds" xp={result.xp} levels={result.levels} />
            <p class="muted">{fill(L.weeds.again, { t: clock(weedsCooldownLeft(game)) })}</p>
            <button type="button" class="btn primary" onClick={closeModal}>{L.weeds.finish}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
