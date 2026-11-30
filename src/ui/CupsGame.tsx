// Minispiel „Tassen einsammeln“: leere Tassen aufs Tablett, volle stehen lassen,
// volles Tablett zur Spüle bringen. Leere Tassen, die zu lange stehen, fallen herunter.
import { useEffect, useRef, useState } from 'preact/hooks';
import { CUPS_SECONDS, cupsAvailable, cupsCooldownLeft, finishCups, minigameMultiplier, steadyTps } from '../game/engine';
import { game, notify } from '../store';
import { play, unlockAudio } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { clock } from './Minigames';
import { closeModal } from './uistate';

const INK = '#3B2A2F';
const SLOTS = 12;
const TRAY_MAX = 6;
const EMPTY_LIFE = 4.2; // Sekunden, bis eine leere Tasse herunterfällt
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
  const [left, setLeft] = useState(CUPS_SECONDS);
  const [fx, setFx] = useState<Fx[]>([]);
  const [result, setResult] = useState<{ n: number; b: number; coins: number } | null>(null);
  const st = useRef({ cups: [] as Cup[], tray: 0, trayGold: 0, collected: 0, broken: 0, t: 0, nextSpawn: 0, id: 1 });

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
      // Altern: volle Tassen werden leer, leere fallen nach einer Weile herunter.
      const keep: Cup[] = [];
      for (const c of s.cups) {
        const age = c.age + dt;
        if (c.state === 'full' && age >= c.life) {
          keep.push({ ...c, state: 'empty', age: 0, life: EMPTY_LIFE, wobble: false });
        } else if (c.state !== 'full' && age >= c.life) {
          s.broken++;
          addFx(c.slot, '✕', true);
          play('page');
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
          const state: CupState = r < 0.08 ? 'gold' : r < 0.36 ? 'full' : 'empty';
          s.cups = [...s.cups, { id: s.id++, slot, state, age: 0, life: state === 'full' ? FULL_LIFE + Math.random() * 1.5 : state === 'gold' ? EMPTY_LIFE * 0.7 : EMPTY_LIFE, color: COLORS[Math.floor(Math.random() * COLORS.length)], wobble: false }];
        }
        const pace = Math.max(0.42, 1.15 - s.t * 0.018);
        s.nextSpawn = s.t + pace * (0.7 + Math.random() * 0.6);
      }
      const remaining = CUPS_SECONDS - s.t;
      if (remaining <= 0) {
        // Was noch auf dem Tablett liegt, zählt am Ende mit.
        const total = s.collected + s.tray + s.trayGold * 2;
        const coins = finishCups(game, total, s.broken);
        setResult({ n: total, b: s.broken, coins });
        setPhase('done');
        play(coins > 0 ? 'discover' : 'page');
        notify();
        return;
      }
      setCups(s.cups);
      setBroken(s.broken);
      setLeft(remaining);
    }, 100);
    return () => clearInterval(timer);
  }, [phase]);

  const start = () => {
    unlockAudio();
    st.current = { cups: [], tray: 0, trayGold: 0, collected: 0, broken: 0, t: 0, nextSpawn: 0.3, id: 1 };
    setCups([]); setTray(0); setCollected(0); setBroken(0); setLeft(CUPS_SECONDS);
    setPhase('play');
  };

  const tapCup = (id: number) => {
    const s = st.current;
    const c = s.cups.find((x) => x.id === id);
    if (!c) return;
    if (c.state === 'full') {
      s.broken++;
      s.cups = s.cups.filter((x) => x.id !== id);
      addFx(c.slot, L.cups.oops, true);
      play('page');
    } else {
      if (s.tray >= TRAY_MAX) {
        addFx(c.slot, L.cups.trayFull, true);
        return;
      }
      s.tray++;
      if (c.state === 'gold') s.trayGold++;
      s.cups = s.cups.filter((x) => x.id !== id);
      addFx(c.slot, c.state === 'gold' ? '+3' : '+1');
      play(c.state === 'gold' ? 'catch' : 'click');
    }
    setCups(s.cups); setTray(s.tray); setBroken(s.broken);
  };

  const toSink = () => {
    const s = st.current;
    if (!s.tray) return;
    s.collected += s.tray + s.trayGold * 2;
    s.tray = 0;
    s.trayGold = 0;
    play('buy');
    setTray(0); setCollected(s.collected);
  };

  const wait = cupsCooldownLeft(game);
  const g = game.cupsGame;
  const perCup = Math.max(20, steadyTps(game) * 2.5) * minigameMultiplier(game);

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
          </div>
        </div>
      )}
      {phase === 'play' && (
        <>
          <div class="mini-bar">
            <strong>{fill(L.cups.collected, { n: collected })}</strong>
            <span class={broken ? 'bad' : ''}>{fill(L.cups.broken, { n: broken })}</span>
            <strong class={left < 8 ? 'hurry' : ''}>{fill(L.cups.time, { s: Math.ceil(left) })}</strong>
          </div>
          <div class="cups-counter">
            {Array.from({ length: SLOTS }, (_, i) => {
              const c = cups.find((x) => x.slot === i);
              return (
                <div key={i} class="cup-slot">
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
              <span class="tray-cups" aria-hidden="true">{Array.from({ length: TRAY_MAX }, (_, i) => <i key={i} class={i < tray ? 'on' : ''} />)}</span>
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
            <p class="muted">{fill(L.cups.again, { t: clock(cupsCooldownLeft(game)) })}</p>
            <button type="button" class="btn primary" onClick={closeModal}>{L.cups.finish}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
