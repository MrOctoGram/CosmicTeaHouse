// Minispiel „Tassen einsammeln“: leere Tassen aufs Tablett, volle stehen lassen,
// volles Tablett zur Spüle bringen. Leere Tassen, die zu lange stehen, fallen herunter.
import { useRef, useState } from 'preact/hooks';
import { addMastery, cupsAvailable, cupsCooldownLeft, cupsRules, finishCups, masteryRewardMult, minigameMultiplier, steadyTps } from '../game/engine';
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
const STREAK_BONUS = 10; // alle 10 Tassen ohne Scherbe gibt es 2 Bonustassen
const FULL_LIFE = 3.2; // so lange wird aus einer vollen Tasse noch getrunken, dann ist sie leer
const COLORS = ['#FFF8D6', '#A9D8E0', '#F2B5B0', '#A99BD6', '#9CC08B', '#FFFFFF'];

type CupState = 'empty' | 'full' | 'gold';
interface Cup { id: number; slot: number; state: CupState; age: number; life: number; color: string; wobble: boolean }
interface Fx { id: number; slot: number; text: string; bad?: boolean }

export function CupArt({ state, color }: { state: CupState; color: string }) {
  const body = state === 'gold' ? '#F4C542' : color;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <g stroke={INK} stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
        <ellipse cx="32" cy="54" rx="26" ry="6" fill="#FBF4E6" />
        <path d="M46 28 q12 0 10 10 q-2 8 -12 6" fill="none" />
        <path d="M12 24 h36 v14 q0 14 -18 14 q-18 0 -18 -14 z" fill={body} />
        <ellipse cx="30" cy="24" rx="18" ry="5" fill={state === 'full' ? '#9A5A34' : '#EADBC4'} />
        {state === 'empty' && <path d="M24 25 q4 2 8 0" fill="none" stroke="#B08A6A" stroke-width="2" />}
        {state === 'full' && (<>
          <path class="cup-steam" d="M22 16 q-4 -6 0 -12" fill="none" stroke="#FFFFFF" stroke-width="3" />
          <path class="cup-steam s2" d="M34 16 q-4 -6 0 -12" fill="none" stroke="#FFFFFF" stroke-width="3" />
        </>)}
        {state === 'gold' && <path d="M52 8 l2 5 l5 1 l-4 3 l1 5 l-4 -3 l-4 3 l1 -5 l-4 -3 l5 -1 z" fill="#FFF3B0" stroke-width="1.5" />}
      </g>
    </svg>
  );
}

export function CupsGame() {
  const { L, f, fill } = useL();
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [cups, setCups] = useState<Cup[]>([]);
  const [tray, setTray] = useState(0);
  const [collected, setCollected] = useState(0);
  const [broken, setBroken] = useState(0);
  const [left, setLeft] = useState(cupsRules(game).seconds);
  const [fx, setFx] = useState<Fx[]>([]);
  const [streak, setStreak] = useState(0);
  const [shake, setShake] = useState(0);
  const [result, setResult] = useState<{ n: number; b: number; coins: number; xp: number; levels: number[] } | null>(null);
  const rules = useRef(cupsRules(game));
  const R = rules.current;
  const st = useRef({ cups: [] as Cup[], tray: 0, trayGold: 0, collected: 0, broken: 0, streak: 0, t: 0, nextSpawn: 0, id: 1 });

  const breakOne = (slot: number, text: string) => {
    const s = st.current;
    s.broken++;
    s.streak = 0;
    addFx(slot, text, true);
    play('page');
    setStreak(0);
    setShake((x) => x + 1);
  };

  const addFx = (slot: number, text: string, bad = false) => {
    const id = st.current.id++;
    setFx((x) => [...x.slice(-6), { id, slot, text, bad }]);
    setTimeout(() => setFx((x) => x.filter((y) => y.id !== id)), 800);
  };

  useFrame((dt) => {
      const s = st.current;
      s.t += dt;
      // Altern: volle Tassen werden leer, leere fallen nach einer Weile herunter.
      const keep: Cup[] = [];
      for (const c of s.cups) {
        const age = c.age + dt;
        if (c.state === 'full' && age >= c.life) {
          keep.push({ ...c, state: 'empty', age: 0, life: R.emptyLife, wobble: false });
        } else if (c.state !== 'full' && age >= c.life) {
          breakOne(c.slot, '✕');
        } else {
          keep.push({ ...c, age, wobble: c.state !== 'full' && age > c.life - 1.3 });
        }
      }
      s.cups = keep;
      // Neue Tassen: mit der Zeit immer schneller.
      if (s.t >= s.nextSpawn) {
        const used = new Set(s.cups.map((c) => c.slot));
        const free = Array.from({ length: SLOTS }, (_, i) => i).filter((i) => !used.has(i));
        if (free.length) {
          const slot = free[Math.floor(Math.random() * free.length)];
          const r = Math.random();
          const state: CupState = r < R.goldChance ? 'gold' : r < R.goldChance + 0.28 ? 'full' : 'empty';
          s.cups = [...s.cups, { id: s.id++, slot, state, age: 0, life: state === 'full' ? FULL_LIFE + Math.random() * 1.5 : state === 'gold' ? R.emptyLife * 0.7 : R.emptyLife, color: COLORS[Math.floor(Math.random() * COLORS.length)], wobble: false }];
        }
        const pace = Math.max(0.42, 1.15 - s.t * 0.018);
        s.nextSpawn = s.t + pace * (0.7 + Math.random() * 0.6);
      }
      const remaining = R.seconds - s.t;
      if (remaining <= 0) {
        // Was noch auf dem Tablett liegt, zählt am Ende mit.
        const total = s.collected + s.tray + s.trayGold * 2;
        const coins = finishCups(game, total, s.broken);
        const m = addMastery(game, 'cups', total);
        setResult({ n: total, b: s.broken, coins, xp: m.xp, levels: m.levels });
        setPhase('done');
        play(coins > 0 ? 'discover' : 'page');
        notify();
        return;
      }
      setCups(s.cups);
      setBroken(s.broken);
      setLeft(remaining);
  }, phase === 'play', 0.3);

  const start = () => {
    unlockAudio();
    rules.current = cupsRules(game);
    st.current = { cups: [], tray: 0, trayGold: 0, collected: 0, broken: 0, streak: 0, t: 0, nextSpawn: 0.3, id: 1 };
    setCups([]); setTray(0); setCollected(0); setBroken(0); setStreak(0); setLeft(rules.current.seconds);
    setPhase('play');
  };

  const tapCup = (id: number) => {
    const s = st.current;
    const c = s.cups.find((x) => x.id === id);
    if (!c) return;
    if (c.state === 'full') {
      if (R.gentle) {
        addFx(c.slot, L.mastery.hud.notYet, true);
        return;
      }
      s.cups = s.cups.filter((x) => x.id !== id);
      breakOne(c.slot, L.cups.oops);
    } else {
      if (s.tray >= R.trayMax) {
        addFx(c.slot, L.cups.trayFull, true);
        return;
      }
      s.tray++;
      if (c.state === 'gold') s.trayGold++;
      s.cups = s.cups.filter((x) => x.id !== id);
      s.streak++;
      const bonus = s.streak % STREAK_BONUS === 0;
      if (bonus) s.collected += 2;
      addFx(c.slot, bonus ? `${c.state === 'gold' ? '+3' : '+1'} · +2` : c.state === 'gold' ? '+3' : '+1');
      play(c.state === 'gold' || bonus ? 'catch' : 'click');
      setStreak(s.streak);
      if (bonus) setCollected(s.collected);
      if (R.autoSink && s.tray >= R.trayMax) toSink();
    }
    setCups(s.cups); setTray(s.tray); setBroken(s.broken);
  };

  function toSink() {
    const s = st.current;
    if (!s.tray) return;
    s.collected += s.tray + s.trayGold * 2;
    s.tray = 0;
    s.trayGold = 0;
    play('buy');
    setTray(0); setCollected(s.collected);
  }

  const wait = cupsCooldownLeft(game);
  const g = game.cupsGame;
  const perCup = Math.max(20, steadyTps(game) * 2.5) * minigameMultiplier(game) * masteryRewardMult(game, 'cups');
  const TRAY_MAX = R.trayMax;

  return (
    <Modal title={L.cups.title} wide full>
      {phase === 'intro' && (
        <div class="mini-intro">
          <div class="cups-hero" aria-hidden="true"><CupArt state="empty" color="#A9D8E0" /><CupArt state="full" color="#F2B5B0" /><CupArt state="gold" color="#FFF" /></div>
          <div>
            <p>{L.cups.intro}</p>
            <p>{L.cups.tips}</p>
            <p class="muted">{L.cups.reward} (≈ {f(perCup)})</p>
            <p class="garden-stats">{g.rounds ? fill(L.cups.stats, { best: g.best, rounds: g.rounds }) : L.cups.first}</p>
            {wait > 0 && <p class="garden-wait" role="status">{fill(L.cups.readyIn, { t: clock(wait) })}</p>}
            <div class="row">
              <button type="button" class="btn primary" disabled={!cupsAvailable(game)} onClick={start}>{L.cups.start}</button>
              <button type="button" class="btn ghost" onClick={closeModal}>{L.cups.later}</button>
            </div>
            <MasteryPanel g="cups" />
          </div>
        </div>
      )}
      {phase === 'play' && (
        <>
          <MiniHud
            items={[
              { icon: HudIcons.cup, label: L.mastery.hud.score, value: collected },
              { icon: HudIcons.shard, label: L.mastery.hud.misses, value: broken, bad: broken > 0 },
            ]}
            extra={streak >= 3 ? <strong class="hud-streak" key={streak}>{fill(L.mastery.hud.streak, { n: streak })}</strong> : undefined}
            left={left} total={R.seconds} timeLabel={fill(L.cups.time, { s: Math.ceil(left) })} />
          <CafeWall />
          <div class={`cups-counter ${shake % 2 ? 'shake-a' : shake ? 'shake-b' : ''}`}>
            {Array.from({ length: SLOTS }, (_, i) => {
              const c = cups.find((x) => x.slot === i);
              return (
                <div key={i} class="cup-slot">
                  <span class="coaster" aria-hidden="true" />
                  {c && (
                    <button type="button" class={`cup-btn ${c.state} ${c.wobble ? 'wobble' : ''}`}
                      aria-label={c.state === 'full' ? L.cups.fullLabel : c.state === 'gold' ? L.cups.goldLabel : L.cups.cupLabel}
                      onPointerDown={(e) => { e.preventDefault(); tapCup(c.id); }}
                      onClick={(e) => { if ((e as MouseEvent).detail === 0) tapCup(c.id); }}>
                      <CupArt state={c.state} color={c.color} />
                    </button>
                  )}
                  {fx.filter((x) => x.slot === i).map((x) => <span key={x.id} class={`pop ${x.bad ? 'bad' : ''}`}>{x.text}</span>)}
                </div>
              );
            })}
          </div>
          <div class="cups-tray-row">
            <div class={`tray ${tray >= TRAY_MAX ? 'full' : ''}`} aria-live="polite">
              <TrayArt n={tray} max={TRAY_MAX} />
              <span>{fill(L.cups.tray, { n: tray, max: TRAY_MAX })}</span>
            </div>
            <button type="button" class={`btn primary sink ${tray >= TRAY_MAX ? 'pulse' : ''}`} disabled={!tray} onClick={toSink}>{L.cups.sink}</button>
          </div>
        </>
      )}
      {phase === 'done' && result && (
        <div class="mini-intro">
          <div class="cups-hero" aria-hidden="true"><CupArt state="empty" color="#9CC08B" /></div>
          <div>
            <h3>{L.cups.done}</h3>
            <p><strong>{fill(L.cups.result, { n: result.n, b: result.b })}</strong></p>
            <p>{result.coins > 0 ? fill(L.cups.tip, { n: f(result.coins) }) : L.cups.noTip}</p>
            <MasteryResult g="cups" xp={result.xp} levels={result.levels} />
            <p class="muted">{fill(L.cups.again, { t: clock(cupsCooldownLeft(game)) })}</p>
            <button type="button" class="btn primary" onClick={closeModal}>{L.cups.finish}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Rückwand des Ladens hinter dem Tresen: Regal mit Teedosen, rundes Sternenfenster, Hängelampen. */
function CafeWall() {
  return (
    <div class="cafe-wall" aria-hidden="true">
      <svg viewBox="0 0 1200 70" preserveAspectRatio="xMidYMid slice">
        <rect width="1200" height="70" fill="#F6E7CF" />
        {Array.from({ length: 25 }, (_, i) => <path key={i} d={`M${i * 48 + 10} 0 V70`} stroke="#EBD6B5" stroke-width="2" />)}
        <g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
          <circle cx="600" cy="34" r="25" fill="#2E2A4F" />
          <circle cx="592" cy="25" r="2" fill="#FFF3B0" stroke="none" /><circle cx="610" cy="40" r="1.6" fill="#FFF3B0" stroke="none" /><circle cx="606" cy="21" r="1.2" fill="#FFF3B0" stroke="none" /><circle cx="588" cy="44" r="1.2" fill="#FFF3B0" stroke="none" />
          <path d="M575 34 H625 M600 9 V59" fill="none" stroke-width="2" />
          {[200, 980].map((x0) => (
            <g key={x0}>
              <rect x={x0 - 20} y="50" width="220" height="7" rx="2" fill="#C8693F" />
              {['#9CC08B', '#F2B5B0', '#A99BD6', '#FFE08A', '#A9D8E0', '#FBF4E6'].map((c, i) => (i % 2
                ? <g key={i}><path d={`M${x0 + i * 34} 50 v-12 q0 -6 9 -6 q9 0 9 6 v12 z`} fill={c} /><path d={`M${x0 + i * 34 + 18} 38 q6 0 5 5 q-1 4 -5 4`} fill="none" /></g>
                : <g key={i}><rect x={x0 + i * 34} y="30" width="22" height="20" rx="4" fill={c} /><rect x={x0 + i * 34 - 1} y="26" width="24" height="6" rx="2" fill="#FBF4E6" /></g>))}
            </g>
          ))}
          <path d="M470 0 V14 M730 0 V14 M100 0 V10 M1100 0 V10" stroke-width="2" fill="none" />
          <path d="M460 22 q10 -12 20 0 z M720 22 q10 -12 20 0 z" fill="#E9A23B" />
          <path d="M88 26 q12 -18 24 0 z M1088 26 q12 -18 24 0 z" fill="#9CC08B" />
          <path d="M92 26 q-4 10 2 16 M108 26 q4 10 -2 16 M1092 26 q-4 10 2 16 M1108 26 q4 10 -2 16" fill="none" stroke="#5E8A45" />
        </g>
        <circle cx="470" cy="26" r="5" fill="#FFF3B0" opacity="0.8" /><circle cx="730" cy="26" r="5" fill="#FFF3B0" opacity="0.8" />
      </svg>
    </div>
  );
}

/** Kleines Tablett mit den eingesammelten Tassen. */
function TrayArt({ n, max }: { n: number; max: number }) {
  const w = 24 + max * 22;
  return (
    <svg class="tray-art" viewBox={`0 0 ${w} 40`} width={w} height="40" aria-hidden="true">
      <g stroke={INK} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
        <path d={`M4 30 H${w - 4} l-4 7 H8 z`} fill="#C9CED6" />
        {Array.from({ length: max }, (_, i) => {
          const x = 14 + i * 22;
          return i < n
            ? <g key={i} class="tray-cup"><path d={`M${x} 14 h14 v8 q0 7 -7 7 q-7 0 -7 -7 z`} fill={COLORS[i % COLORS.length]} /><ellipse cx={x + 7} cy="14" rx="7" ry="2" fill="#EADBC4" /></g>
            : <ellipse key={i} cx={x + 7} cy="28" rx="6" ry="1.6" fill="none" stroke="#9AA0AA" stroke-width="1.8" />;
        })}
      </g>
    </svg>
  );
}
