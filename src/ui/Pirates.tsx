// Ernster Modus „Piratenabwehr“: Die Piratinnen der Schwarzen Kanne greifen das Teehaus an.
// Kleines Tower-Defense: Abwehranlagen auf Bauplätze stellen, Wellen von Schiffen aufhalten.
// Bewusst anders als der Rest: dunkle Farben, Alarmlicht, ernste Musik. Verlieren kostet im Laden nichts.
import { useEffect, useRef, useState } from 'preact/hooks';
import { PIRATE_WAVES, finishPirates, piratesAvailable, piratesCooldownLeft } from '../game/engine';
import { game, notify } from '../store';
import { buzz, play, setMood, unlockAudio } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { clock } from './Minigames';
import { closeModal } from './uistate';

const INK = '#3B2A2F';
const LW = 600, LH = 360;
const SHIELDS = 10;
const START_LEAVES = 120;
const BREAK = 8;

type TowerKind = 'cannon' | 'steam' | 'mortar';
type EnemyKind = 'pod' | 'sloop' | 'frigate' | 'boss';

const TOWERS: Record<TowerKind, { cost: number; up: number[]; range: number[]; rate: number[]; dmg: number[]; slow?: number[]; splash?: number }> = {
  cannon: { cost: 50, up: [60, 100], range: [95, 105, 115], rate: [0.6, 0.5, 0.4], dmg: [10, 18, 30] },
  steam: { cost: 60, up: [70, 110], range: [70, 75, 82], rate: [0.25, 0.25, 0.25], dmg: [2.5, 4, 6], slow: [0.45, 0.55, 0.62] },
  mortar: { cost: 80, up: [90, 140], range: [140, 150, 160], rate: [2, 1.8, 1.6], dmg: [22, 36, 55], splash: 45 },
};
const ENEMIES: Record<EnemyKind, { speed: number; hp: number; reward: number; dmg: number; size: number }> = {
  pod: { speed: 75, hp: 22, reward: 6, dmg: 1, size: 0.9 },
  sloop: { speed: 48, hp: 60, reward: 10, dmg: 1, size: 0.95 },
  frigate: { speed: 30, hp: 200, reward: 22, dmg: 2, size: 1.2 },
  boss: { speed: 22, hp: 1000, reward: 100, dmg: 5, size: 1.7 },
};
/** Wellen: [Art, Anzahl, Abstand in Sekunden]. */
const WAVES: [EnemyKind, number, number][][] = [
  [['pod', 8, 1.0]],
  [['sloop', 6, 1.4], ['pod', 6, 0.8]],
  [['pod', 8, 0.6], ['sloop', 10, 1.1]],
  [['frigate', 3, 3], ['pod', 10, 0.6], ['sloop', 6, 1]],
  [['sloop', 12, 0.9], ['frigate', 6, 2.2]],
  [['pod', 12, 0.5], ['frigate', 4, 2.5], ['boss', 1, 1]],
];

// Flugbahn (Querformat): von rechts oben aus dem All bis zum Teehaus unten links.
const PATH: [number, number][] = [[640, 60], [470, 60], [470, 200], [300, 200], [300, 80], [150, 80], [150, 290], [52, 290]];
const PADS: [number, number][] = [[540, 130], [400, 130], [385, 265], [225, 140], [225, 250], [80, 195], [225, 28], [545, 250]];

interface Tower { pad: number; kind: TowerKind; lvl: number; cd: number; aim: number }
interface Enemy { id: number; kind: EnemyKind; hp: number; max: number; d: number; slow: number; hit: number }
interface Shot { id: number; x: number; y: number; tx: number; ty: number; t: number; dur: number; kind: TowerKind; target?: number; dmg: number }
interface Boom { id: number; x: number; y: number; t: number; r: number }

const SEGS = PATH.slice(1).map((p, i) => {
  const a = PATH[i];
  return { a, b: p, len: Math.hypot(p[0] - a[0], p[1] - a[1]) };
});
const PATH_LEN = SEGS.reduce((s, x) => s + x.len, 0);

function posAt(d: number): [number, number] {
  let rest = d;
  for (const s of SEGS) {
    if (rest <= s.len) { const t = rest / s.len; return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]; }
    rest -= s.len;
  }
  return PATH[PATH.length - 1];
}

/** Piratenschiff: dunkler Rumpf, rote Segel, schwarze Teekanne auf der Flagge. */
function ShipArt({ kind, hit }: { kind: EnemyKind; hit: boolean }) {
  const hull = hit ? '#FFFFFF' : kind === 'boss' ? '#1C1420' : '#2A2230';
  const sail = kind === 'boss' ? '#8E1F2A' : '#B23A3A';
  if (kind === 'pod') {
    return (
      <g stroke={INK} stroke-width="3" stroke-linejoin="round">
        <ellipse cx="0" cy="0" rx="16" ry="11" fill={hull} />
        <circle cx="-3" cy="-2" r="5" fill="#E85D4A" />
        <path d="M14 0 l10 -5 v10 z" fill="#FFB86B" stroke-width="2" />
      </g>
    );
  }
  return (
    <g stroke={INK} stroke-width="3" stroke-linejoin="round">
      <path d="M-30 4 h52 l-10 14 h-34 z" fill={hull} />
      {kind !== 'sloop' && <path d="M-26 4 h44" stroke="#E9A23B" stroke-width="2" />}
      <path d="M-4 4 v-34" />
      <path d="M-4 -30 q-20 12 -2 30 h-22 q6 -18 24 -30 z" fill={sail} />
      <path d="M-4 -30 l16 5 l-16 5" fill="#1C1420" stroke-width="2" />
      <circle cx="3" cy="-25" r="2" fill="#E8E2D6" stroke="none" />
      {kind === 'boss' && (<>
        <path d="M6 4 v-24" /><path d="M6 -20 q16 10 0 24 h16 q-4 -14 -16 -24 z" fill={sail} />
        <path d="M-30 18 h52" stroke="#E9A23B" stroke-width="2" />
      </>)}
      <path d="M22 6 l10 -4 l-2 8 z" fill="#FFB86B" stroke-width="2" />
      {[-20, -10, 2, 12].slice(0, kind === 'sloop' ? 2 : 4).map((x) => <circle key={x} cx={x} cy="11" r="2" fill="#E9A23B" stroke="none" />)}
    </g>
  );
}

function TowerArt({ kind, lvl, aim }: { kind: TowerKind; lvl: number; aim: number }) {
  const s = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  const base = <path d="M-18 14 h36 l-4 8 h-28 z" fill="#5A5A6E" {...s} />;
  const stars = Array.from({ length: lvl }, (_, i) => <circle key={i} cx={-8 + i * 8} cy="27" r="2.6" fill="#FFD447" stroke={INK} stroke-width="1.5" />);
  if (kind === 'cannon') {
    return (
      <g>
        {base}
        <g transform={`rotate(${aim})`} {...s}>
          <path d="M8 -4 h22 v8 h-22 z" fill="#3B3F5A" />
          <path d="M-14 8 q-2 -22 14 -22 q16 0 14 22 z" fill="#5B7DB8" />
          <ellipse cx="0" cy="-14" rx="8" ry="3" fill="#E9A23B" />
        </g>
        {stars}
      </g>
    );
  }
  if (kind === 'steam') {
    return (
      <g {...s}>
        {base}
        <path d="M-14 12 q-4 -20 14 -22 q18 2 14 22 z" fill="#9CC08B" />
        <path d="M12 -2 q10 -4 12 -14" fill="none" />
        <path d="M-6 -12 h12 v-4 h-12 z" fill="#E9A23B" />
        <circle cx="-5" cy="2" r="1.8" fill={INK} stroke="none" /><circle cx="5" cy="2" r="1.8" fill={INK} stroke="none" />
        {stars}
      </g>
    );
  }
  return (
    <g {...s}>
      {base}
      <path d="M-16 12 q0 -18 16 -18 q16 0 16 18 z" fill="#F2B5B0" />
      <g transform={`rotate(${Math.max(-60, Math.min(60, aim / 3)) - 30})`}><path d="M-5 -6 v-18 h10 v18 z" fill="#3B3F5A" /></g>
      <rect x="-4" y="-2" width="8" height="8" rx="1.5" fill="#FFFFFF" stroke-width="2" />
      {stars}
    </g>
  );
}

export function PiratesGame() {
  const { L, f, fill } = useL();
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [, force] = useState(0);
  const [menu, setMenu] = useState<number | null>(null);
  const [result, setResult] = useState<{ won: boolean; waves: number; coins: number } | null>(null);
  const [portrait] = useState(() => typeof window !== 'undefined' && window.innerHeight > window.innerWidth * 1.1);
  const st = useRef({
    towers: [] as Tower[], enemies: [] as Enemy[], shots: [] as Shot[], booms: [] as Boom[],
    leaves: START_LEAVES, shields: SHIELDS, wave: 0, cleared: 0, queue: [] as { kind: EnemyKind; at: number }[], waveT: 0,
    breakT: 3, id: 1, speed: 1, over: false, shake: 0, boss: false,
  });
  const s = st.current;

  // Hochformat: Karte drehen, damit sie das Handy ausfüllt (Piraten kommen von oben).
  const P = (x: number, y: number): [number, number] => (portrait ? [y, LW - x] : [x, y]);
  const VW = portrait ? LH : LW, VH = portrait ? LW : LH;

  useEffect(() => { setMood('pirates'); return () => setMood(null); }, []);

  const startWave = () => {
    if (s.wave >= PIRATE_WAVES) return;
    const plan = WAVES[s.wave];
    const q: { kind: EnemyKind; at: number }[] = [];
    let t0 = 0;
    for (const [kind, n, gap] of plan) {
      for (let i = 0; i < n; i++) q.push({ kind, at: t0 + i * gap });
      t0 += n * gap * 0.55;
    }
    s.queue = q.sort((a, b) => a.at - b.at);
    s.waveT = 0;
    s.wave++;
    s.breakT = 0;
    if (plan.some(([k]) => k === 'boss')) { s.boss = true; play('alarm'); buzz([60, 60, 60]); }
    else play('alarm');
  };

  const finish = (won: boolean) => {
    if (s.over) return;
    s.over = true;
    const coins = finishPirates(game, s.cleared, won);
    setResult({ won, waves: s.cleared, coins });
    setPhase('done');
    play(won ? 'discover' : 'page');
    notify();
  };

  useEffect(() => {
    if (phase !== 'play') return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const real = Math.min(0.1, (now - last) / 1000);
      last = now;
      for (let k = 0; k < s.speed; k++) step(real);
      force((n) => n + 1);
    }, 33);
    return () => clearInterval(timer);
  }, [phase]);

  function step(dt: number) {
    if (s.over) return;
    s.shake = Math.max(0, s.shake - dt);
    // Wellensteuerung
    if (s.breakT > 0) {
      s.breakT -= dt;
      if (s.breakT <= 0) startWave();
    } else if (s.queue.length) {
      s.waveT += dt;
      while (s.queue.length && s.queue[0].at <= s.waveT) {
        const q = s.queue.shift()!;
        const hp = ENEMIES[q.kind].hp * (1 + 0.18 * (s.wave - 1));
        s.enemies.push({ id: s.id++, kind: q.kind, hp, max: hp, d: 0, slow: 0, hit: 0 });
      }
    } else if (!s.enemies.length && s.wave > 0) {
      s.cleared = s.wave;
      if (s.wave >= PIRATE_WAVES) { finish(true); return; }
      s.breakT = BREAK;
      s.leaves += 15 + s.wave * 5;
      s.boss = false;
    }
    // Schiffe bewegen
    for (const e of s.enemies) {
      const def = ENEMIES[e.kind];
      e.d += def.speed * (1 - e.slow) * dt;
      e.slow = Math.max(0, e.slow - dt * 0.8);
      e.hit = Math.max(0, e.hit - dt);
    }
    const arrived = s.enemies.filter((e) => e.d >= PATH_LEN);
    if (arrived.length) {
      for (const e of arrived) s.shields -= ENEMIES[e.kind].dmg;
      s.enemies = s.enemies.filter((e) => e.d < PATH_LEN);
      s.shake = 0.4;
      play('hit');
      buzz(60);
      if (s.shields <= 0) { s.shields = 0; finish(false); return; }
    }
    // Abwehranlagen
    for (const t of s.towers) {
      const def = TOWERS[t.kind];
      const [tx, ty] = PADS[t.pad];
      t.cd -= dt;
      const range = def.range[t.lvl - 1];
      const inRange = s.enemies.filter((e) => { const [x, y] = posAt(e.d); return Math.hypot(x - tx, y - ty) <= range; });
      if (!inRange.length) continue;
      const target = inRange.reduce((a, b) => (a.d > b.d ? a : b));
      const [ex, ey] = posAt(target.d);
      t.aim = (Math.atan2(ey - ty, ex - tx) * 180) / Math.PI;
      if (t.cd > 0) continue;
      t.cd = def.rate[t.lvl - 1];
      if (t.kind === 'steam') {
        for (const e of inRange) { e.hp -= def.dmg[t.lvl - 1]; e.slow = Math.max(e.slow, def.slow![t.lvl - 1]); }
      } else if (t.kind === 'cannon') {
        s.shots.push({ id: s.id++, x: tx, y: ty, tx: ex, ty: ey, t: 0, dur: 0.18, kind: 'cannon', target: target.id, dmg: def.dmg[t.lvl - 1] });
        if (Math.random() < 0.5) play('cannon');
      } else {
        const lead = posAt(target.d + ENEMIES[target.kind].speed * 0.7 * (1 - target.slow));
        s.shots.push({ id: s.id++, x: tx, y: ty, tx: lead[0], ty: lead[1], t: 0, dur: 0.7, kind: 'mortar', dmg: def.dmg[t.lvl - 1] });
      }
    }
    // Geschosse
    const keep: Shot[] = [];
    for (const sh of s.shots) {
      sh.t += dt;
      if (sh.t < sh.dur) { keep.push(sh); continue; }
      if (sh.kind === 'cannon') {
        const e = s.enemies.find((x) => x.id === sh.target);
        if (e) { e.hp -= sh.dmg; e.hit = 0.08; }
      } else {
        for (const e of s.enemies) { const [x, y] = posAt(e.d); if (Math.hypot(x - sh.tx, y - sh.ty) <= TOWERS.mortar.splash!) { e.hp -= sh.dmg; e.hit = 0.08; } }
        s.booms.push({ id: s.id++, x: sh.tx, y: sh.ty, t: 0, r: TOWERS.mortar.splash! });
        play('boom');
      }
    }
    s.shots = keep;
    s.booms = s.booms.filter((b) => (b.t += dt) < 0.4);
    const dead = s.enemies.filter((e) => e.hp <= 0);
    if (dead.length) {
      for (const e of dead) {
        s.leaves += ENEMIES[e.kind].reward;
        const [x, y] = posAt(e.d);
        s.booms.push({ id: s.id++, x, y, t: 0, r: 18 * ENEMIES[e.kind].size + 6 });
      }
      s.enemies = s.enemies.filter((e) => e.hp > 0);
    }
  }

  const start = () => {
    unlockAudio();
    st.current = { towers: [], enemies: [], shots: [], booms: [], leaves: START_LEAVES, shields: SHIELDS, wave: 0, cleared: 0, queue: [], waveT: 0, breakT: 6, id: 1, speed: 1, over: false, shake: 0, boss: false };
    setMenu(null);
    setPhase('play');
  };

  const build = (pad: number, kind: TowerKind) => {
    const def = TOWERS[kind];
    if (s.leaves < def.cost) return;
    s.leaves -= def.cost;
    s.towers.push({ pad, kind, lvl: 1, cd: 0, aim: 180 });
    setMenu(null);
    play('buy');
    buzz(15);
  };
  const upgrade = (t: Tower) => {
    const c = TOWERS[t.kind].up[t.lvl - 1];
    if (c === undefined || s.leaves < c) return;
    s.leaves -= c;
    t.lvl++;
    setMenu(null);
    play('upgrade');
  };
  const spent = (t: Tower) => TOWERS[t.kind].cost + TOWERS[t.kind].up.slice(0, t.lvl - 1).reduce((a, b) => a + b, 0);
  const sell = (t: Tower) => {
    s.leaves += Math.floor(spent(t) * 0.6);
    s.towers = s.towers.filter((x) => x !== t);
    setMenu(null);
    play('page');
  };

  const wait = piratesCooldownLeft(game);
  const pathD = PATH.map(([x, y], i) => `${i ? 'L' : 'M'}${P(x, y).join(' ')}`).join(' ');
  const house = P(44, 290);
  const menuTower = menu !== null ? s.towers.find((t) => t.pad === menu) : undefined;
  const menuPos = menu !== null ? P(...PADS[menu]) : [0, 0];

  return (
    <Modal title={phase === 'intro' ? L.v1.pirates.alarmTitle : L.v1.pirates.title} wide full>
      <div class="pirates-mode">
        {phase === 'intro' && (
          <div class="pirate-intro">
            <div class="radio" role="status"><span class="rec" aria-hidden="true" />{L.v1.pirates.radio}</div>
            <div class="pirate-hero" aria-hidden="true">
              <svg viewBox="-60 -50 120 80"><g transform="scale(1.4)"><ShipArt kind="frigate" hit={false} /></g></svg>
            </div>
            <p>{fill(L.v1.pirates.intro, { n: PIRATE_WAVES, hp: SHIELDS })}</p>
            <p class="muted">{L.v1.pirates.how}</p>
            <ul class="tower-legend">
              {(Object.keys(TOWERS) as TowerKind[]).map((k) => (
                <li key={k}><svg viewBox="-24 -26 48 58" aria-hidden="true"><TowerArt kind={k} lvl={1} aim={0} /></svg><span><strong>{L.v1.pirates.towers[k].name}</strong> · {TOWERS[k].cost} 🍃<br /><small>{L.v1.pirates.towers[k].desc}</small></span></li>
              ))}
            </ul>
            <p class="garden-stats">{game.pirates.rounds ? fill(L.v1.pirates.stats, { best: game.pirates.best, total: PIRATE_WAVES, wins: game.pirates.wins }) : L.v1.pirates.first}</p>
            {wait > 0 && <p class="garden-wait" role="status">{fill(L.v1.pirates.readyIn, { t: clock(wait) })}</p>}
            <div class="row">
              <button type="button" class="btn danger" disabled={!piratesAvailable(game)} onClick={start}>{L.v1.pirates.start}</button>
              <button type="button" class="btn ghost" onClick={closeModal}>{L.v1.pirates.later}</button>
            </div>
            {piratesAvailable(game) && <p class="muted small">{L.v1.pirates.laterHint}</p>}
          </div>
        )}
        {phase === 'play' && (
          <>
            <div class="mini-bar pirate-bar">
              <strong>{fill(L.v1.pirates.wave, { n: Math.max(1, s.wave), total: PIRATE_WAVES })}</strong>
              <strong class={s.shields <= 3 ? 'hurry' : ''}>🛡 {fill(L.v1.pirates.shields, { n: s.shields })}</strong>
              <strong>🍃 {fill(L.v1.pirates.leaves, { n: s.leaves })}</strong>
              <button type="button" class="btn small" onClick={() => { s.speed = s.speed === 1 ? 2 : 1; force((n) => n + 1); }}>{L.v1.pirates.speed} ×{s.speed}</button>
            </div>
            <div class={`td-stage ${portrait ? 'portrait' : ''} ${s.shake > 0 ? 'shake' : ''}`}>
              <svg viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true" onPointerDown={(e) => { if (e.target === e.currentTarget) setMenu(null); }}>
                <rect width={VW} height={VH} fill="#141428" />
                {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 97) % VW} cy={(i * 61) % VH} r={i % 4 ? 1 : 1.8} fill="#C9C3E6" opacity="0.6" />)}
                <path d={pathD} fill="none" stroke="#2C2A48" stroke-width="44" stroke-linecap="round" stroke-linejoin="round" />
                <path d={pathD} fill="none" stroke="#B23A3A" stroke-width="2" stroke-dasharray="6 10" opacity="0.6" stroke-linecap="round" stroke-linejoin="round" />
                {/* Teehaus mit Schutzschild */}
                <g transform={`translate(${house[0]} ${house[1]})`}>
                  <circle r="44" fill="#5B7DB8" fill-opacity={0.08 + (s.shields / SHIELDS) * 0.18} stroke="#A9D8E0" stroke-width="2" stroke-dasharray={s.shields < 4 ? '4 6' : 'none'} />
                  <g stroke={INK} stroke-width="3" stroke-linejoin="round">
                    <path d="M-22 -2 l22 -20 l22 20 z" fill="#C8693F" />
                    <rect x="-18" y="-2" width="36" height="26" fill="#F6E3C4" />
                    <rect x="-5" y="8" width="10" height="16" fill="#8A5A3C" />
                    <rect x="-15" y="2" width="8" height="8" fill="#FFE08A" /><rect x="7" y="2" width="8" height="8" fill="#FFE08A" />
                  </g>
                </g>
                {PADS.map(([x, y], i) => {
                  const [px, py] = P(x, y);
                  const t = s.towers.find((tw) => tw.pad === i);
                  return (
                    <g key={i} transform={`translate(${px} ${py})`} class="td-pad" onPointerDown={(e) => { e.stopPropagation(); setMenu(menu === i ? null : i); play('page'); }}>
                      <circle r="24" fill={t ? '#22223A' : '#1E1E34'} stroke={menu === i ? '#FFD447' : '#4A4870'} stroke-width="3" stroke-dasharray={t ? 'none' : '5 5'} />
                      {menu === i && t && <circle r={TOWERS[t.kind].range[t.lvl - 1]} fill="#FFD447" fill-opacity="0.06" stroke="#FFD447" stroke-opacity="0.4" stroke-width="1.5" />}
                      {t ? <TowerArt kind={t.kind} lvl={t.lvl} aim={portrait ? t.aim - 90 : t.aim} /> : <path d="M-7 0 h14 M0 -7 v14" stroke="#6E6A9A" stroke-width="3" stroke-linecap="round" />}
                      {t && t.kind === 'steam' && s.enemies.some((e) => { const [ex, ey] = posAt(e.d); return Math.hypot(ex - x, ey - y) <= TOWERS.steam.range[t.lvl - 1]; }) && (
                        <circle r={TOWERS.steam.range[t.lvl - 1]} fill="#FFFFFF" fill-opacity="0.08" class="steam-cloud" />
                      )}
                    </g>
                  );
                })}
                {s.enemies.map((e) => {
                  const [x0, y0] = posAt(e.d);
                  const [x1] = posAt(e.d + 2);
                  const [x, y] = P(x0, y0);
                  const ahead = P(...posAt(e.d + 2));
                  const flip = portrait ? ahead[0] < x - 0.01 : x1 < x0;
                  const def = ENEMIES[e.kind];
                  return (
                    <g key={e.id} transform={`translate(${x} ${y})`}>
                      <g transform={`scale(${flip ? def.size : -def.size} ${def.size})`}><ShipArt kind={e.kind} hit={e.hit > 0} /></g>
                      {e.slow > 0.05 && <circle r={20 * def.size} fill="#FFFFFF" fill-opacity="0.15" />}
                      <rect x={-16 * def.size} y={-30 * def.size - 6} width={32 * def.size} height="5" rx="2" fill="#2C2A48" />
                      <rect x={-16 * def.size} y={-30 * def.size - 6} width={32 * def.size * Math.max(0, e.hp / e.max)} height="5" rx="2" fill={e.kind === 'boss' ? '#E85D4A' : '#9CC08B'} />
                    </g>
                  );
                })}
                {s.shots.map((sh) => {
                  const k = sh.t / sh.dur;
                  const [x0, y0] = [sh.x + (sh.tx - sh.x) * k, sh.y + (sh.ty - sh.y) * k - (sh.kind === 'mortar' ? Math.sin(k * Math.PI) * 50 : 0)];
                  const [x, y] = P(x0, y0);
                  return sh.kind === 'mortar'
                    ? <rect key={sh.id} x={x - 5} y={y - 5} width="10" height="10" rx="2" fill="#FFFFFF" stroke={INK} stroke-width="2" />
                    : <circle key={sh.id} cx={x} cy={y} r="4" fill="#E9A23B" stroke={INK} stroke-width="1.5" />;
                })}
                {s.booms.map((b) => { const [x, y] = P(b.x, b.y); return <circle key={b.id} cx={x} cy={y} r={b.r * (0.4 + b.t * 1.5)} fill="#FFB86B" fill-opacity={0.5 - b.t} stroke="#E85D4A" stroke-width="2" stroke-opacity={0.8 - b.t * 2} />; })}
              </svg>
              {menu !== null && (
                <div class="td-menu card" style={{ left: `${(menuPos[0] / VW) * 100}%`, top: `${(menuPos[1] / VH) * 100}%` }} onPointerDown={(e) => e.stopPropagation()}>
                  {!menuTower && (Object.keys(TOWERS) as TowerKind[]).map((k) => (
                    <button key={k} type="button" class="td-opt" disabled={s.leaves < TOWERS[k].cost} onClick={() => build(menu, k)}>
                      <svg viewBox="-24 -26 48 58" aria-hidden="true"><TowerArt kind={k} lvl={1} aim={0} /></svg>
                      <span>{L.v1.pirates.towers[k].name}<small>🍃 {TOWERS[k].cost}</small></span>
                    </button>
                  ))}
                  {menuTower && (<>
                    <strong class="td-title">{L.v1.pirates.towers[menuTower.kind].name} {'★'.repeat(menuTower.lvl)}</strong>
                    {TOWERS[menuTower.kind].up[menuTower.lvl - 1] !== undefined
                      ? <button type="button" class="btn small primary" disabled={s.leaves < TOWERS[menuTower.kind].up[menuTower.lvl - 1]} onClick={() => upgrade(menuTower)}>{fill(L.v1.pirates.upgrade, { c: TOWERS[menuTower.kind].up[menuTower.lvl - 1] })}</button>
                      : <span class="muted small">{L.v1.pirates.maxed}</span>}
                    <button type="button" class="btn small ghost" onClick={() => sell(menuTower)}>{fill(L.v1.pirates.sell, { c: Math.floor(spent(menuTower) * 0.6) })}</button>
                  </>)}
                  <button type="button" class="link-btn small" onClick={() => setMenu(null)}>{L.v1.pirates.cancel}</button>
                </div>
              )}
              {s.breakT > 0 && s.wave < PIRATE_WAVES && (
                <div class="td-next">
                  <span>{fill(L.v1.pirates.waveIn, { n: s.wave + 1, s: Math.ceil(s.breakT) })}</span>
                  <button type="button" class="btn small danger" onClick={() => { s.breakT = 0.01; }}>{L.v1.pirates.nextWave}</button>
                </div>
              )}
              {s.boss && <div class="td-boss" role="status">{L.v1.pirates.bossWarn}</div>}
            </div>
          </>
        )}
        {phase === 'done' && result && (
          <div class="pirate-intro">
            <div class="pirate-hero" aria-hidden="true">
              <svg viewBox="-60 -50 120 80"><g transform={result.won ? 'translate(0 10) rotate(18) scale(1.2)' : 'scale(1.3)'} opacity={result.won ? 0.6 : 1}><ShipArt kind={result.won ? 'sloop' : 'frigate'} hit={false} /></g></svg>
            </div>
            <h3>{result.won ? L.v1.pirates.won : L.v1.pirates.lost}</h3>
            <p>{result.won ? L.v1.pirates.wonText : L.v1.pirates.lostText}</p>
            <p><strong>{fill(L.v1.pirates.reward, { n: result.waves, c: f(result.coins) })}</strong></p>
            <p class="muted">{fill(L.v1.pirates.again, { t: clock(piratesCooldownLeft(game)) })}</p>
            <button type="button" class="btn primary" onClick={closeModal}>{L.v1.pirates.finish}</button>
          </div>
        )}
      </div>
    </Modal>
  );
}
