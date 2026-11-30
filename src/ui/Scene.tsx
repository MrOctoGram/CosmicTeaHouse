import { useRef, useState } from 'preact/hooks';
import { SPECIES } from '../game/data';
import { catchStar, click, hasArrived, unreadChapter, regularPresent } from '../game/engine';
import { game, rng, settings } from '../store';
import { play, unlockAudio } from '../audio';
import { GUESTS, MiniDrone, ShootingStar, Teapot, Cup } from './art';
import { useL } from './hooks';
import { openModal, toast } from './uistate';

interface Pop {
  id: number;
  text: string;
  x: number;
  y: number;
}

const GUEST_POS: Record<string, number> = { crew: 4, glorbs: 21, vexari: 64, lumids: 80 };

let popId = 1;

export function Scene() {
  const { L, f, fill } = useL();
  const [pops, setPops] = useState<Pop[]>([]);
  const holdTimer = useRef<number | undefined>();
  const holdCount = useRef(0);

  const doClick = (x = 50, y = 40) => {
    unlockAudio();
    const v = click(game);
    play('click');
    if (settings.reduceMotion && pops.length > 3) return;
    const id = popId++;
    setPops((p) => [...p.slice(-12), { id, text: `+${f(v)}`, x: x + (Math.random() - 0.5) * 16, y }]);
    setTimeout(() => setPops((p) => p.filter((q) => q.id !== id)), 1000);
  };

  const stopHold = () => {
    if (holdTimer.current !== undefined) clearInterval(holdTimer.current);
    holdTimer.current = undefined;
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    holdCount.current = 0;
    doClick();
    stopHold();
    holdTimer.current = window.setInterval(() => {
      holdCount.current++;
      doClick();
    }, 100);
  };

  const onStar = () => {
    unlockAudio();
    const r = catchStar(game, rng);
    play('catch');
    if (r.kind === 'tip') toast(fill(L.ui.starTip, { n: f(r.amount) }), 'good');
    else if (r.kind === 'rush') toast(L.ui.starRush, 'good');
    else toast(L.ui.starCeremony, 'good');
  };

  const drones = Math.min(3, game.buildings.drone);
  return (
    <section class={`scene card ${settings.reduceMotion ? 'calm' : ''}`} aria-label={L.ui.tabShop}>
      <svg class="scene-bg" viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern id="dots" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="3" fill="#EBCDA2" /></pattern>
          <clipPath id="hole"><circle cx="400" cy="150" r="104" /></clipPath>
        </defs>
        <rect width="800" height="420" fill="#F6E3C4" />
        <rect width="800" height="420" fill="url(#dots)" />
        <circle cx="400" cy="150" r="126" fill="#C8693F" stroke="#3B2A2F" stroke-width="5" />
        <circle cx="400" cy="150" r="104" fill="#2E2F5B" stroke="#3B2A2F" stroke-width="5" />
        <g clip-path="url(#hole)">
          <g fill="#FFF8D6">
            <circle cx="330" cy="90" r="2.5" /><circle cx="460" cy="80" r="2" /><circle cx="480" cy="170" r="2" /><circle cx="350" cy="200" r="2" /><circle cx="420" cy="110" r="1.6" /><circle cx="310" cy="150" r="1.8" />
          </g>
          <circle cx="360" cy="120" r="28" fill="#A99BD6" stroke="#3B2A2F" stroke-width="4" />
          <ellipse cx="360" cy="124" rx="48" ry="10" fill="none" stroke="#F2B5B0" stroke-width="5" transform="rotate(-14 360 124)" />
          {game.buildings.asteroid > 0 && (
            <g stroke="#3B2A2F" stroke-width="4" stroke-linejoin="round">
              <path d="M420 210 q0 -30 36 -34 q40 -2 48 26 q4 24 -26 32 q-38 8 -58 -24 z" fill="#9AA3B5" />
              <circle cx="448" cy="184" r="9" fill="#9CC08B" /><circle cx="466" cy="180" r="10" fill="#9CC08B" />
            </g>
          )}
          {game.buildings.caravan > 0 && (
            <g class="ship" stroke="#3B2A2F" stroke-width="3.5" stroke-linejoin="round">
              <path d="M440 120 q4 -12 20 -12 h10 l8 8 l-8 8 h-10 q-16 0 -20 -4 z" fill="#A99BD6" />
            </g>
          )}
        </g>
        <g stroke="#3B2A2F" stroke-width="4" stroke-linejoin="round">
          <rect x="560" y="70" width="200" height="12" rx="4" fill="#C8693F" />
          <rect x="574" y="34" width="30" height="36" rx="5" fill="#9CC08B" /><rect x="614" y="42" width="26" height="28" rx="5" fill="#F2B5B0" /><rect x="652" y="30" width="32" height="40" rx="5" fill="#A99BD6" /><rect x="696" y="40" width="26" height="30" rx="5" fill="#E9A23B" />
          <rect x="40" y="70" width="200" height="12" rx="4" fill="#C8693F" />
          <rect x="54" y="38" width="28" height="32" rx="5" fill="#A9D8E0" /><rect x="92" y="30" width="32" height="40" rx="5" fill="#5B7DB8" /><rect x="136" y="42" width="26" height="28" rx="5" fill="#9CC08B" />
          {game.buildings.garden > 0 && (
            <g>
              <path d="M186 70 l-6 -24 h36 l-6 24 z" fill="#C8693F" />
              <path d="M198 46 q-16 -20 -4 -34 q12 10 4 34 M198 46 q14 -22 30 -20 q-2 16 -30 20" fill="#9CC08B" />
            </g>
          )}
        </g>
      </svg>

      {drones > 0 && (
        <div class="drones" aria-hidden="true">
          {Array.from({ length: drones }, (_, i) => <MiniDrone key={i} class={`drone d${i}`} />)}
        </div>
      )}

      <div class="guests">
        {SPECIES.filter((sp) => hasArrived(game, sp.id)).map((sp) => {
          const G = GUESTS[sp.id];
          const name = L.species[sp.id].regular;
          return (
            <div key={sp.id} class="guest" style={{ left: `${GUEST_POS[sp.id]}%` }}>
              {regularPresent(game, sp.id) && unreadChapter(game, sp.id) && (
                <button type="button" class="bubble" onClick={() => openModal({ kind: 'story', species: sp.id, chapter: game.readChapters[sp.id] })}
                  aria-label={fill(L.ui.chapterReady, { name })} title={fill(L.ui.chapterReady, { name })}>
                  <svg viewBox="0 0 40 30" width="40" height="30" aria-hidden="true"><path d="M4 4 h32 v16 h-20 l-8 7 v-7 h-4 z" fill="#FFFFFF" stroke="#3B2A2F" stroke-width="3" stroke-linejoin="round" /><circle cx="13" cy="12" r="2" fill="#3B2A2F" /><circle cx="20" cy="12" r="2" fill="#3B2A2F" /><circle cx="27" cy="12" r="2" fill="#3B2A2F" /></svg>
                </button>
              )}
              <G class="guest-art" />
            </div>
          );
        })}
      </div>

      <div class="counter" aria-hidden="true">
        <Cup class="cup c1" /><Cup class="cup c2" /><Cup class="cup c3" />
      </div>

      <button type="button" class="teapot" aria-label={L.ui.teapotLabel}
        onPointerDown={onDown as unknown as (e: Event) => void}
        onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}
        onClick={(e) => { if ((e as MouseEvent).detail === 0) doClick(); }}
        onContextMenu={(e) => e.preventDefault()}>
        <Teapot class="teapot-art" />
      </button>

      {pops.map((p) => <span key={p.id} class="pop" style={{ left: `${p.x}%`, top: `calc(${p.y}% + var(--pop-dy, 0%))` }} aria-hidden="true">{p.text}</span>)}

      {game.star && (
        <button type="button" class="star" style={{ left: `${game.star.x * 100}%`, top: `${game.star.y * 100}%` }} onClick={onStar} aria-label={L.ui.starLabel} title={L.ui.starLabel}>
          <ShootingStar width="96" height="64" />
        </button>
      )}

      <p class="hint">{L.ui.clickHint}</p>
    </section>
  );
}
