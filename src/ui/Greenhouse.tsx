// Das Gewächshaus: zweiter Ort neben dem Teeladen. Sechs Ausbaustufen, die man deutlich sieht,
// dazu kosmetische Deko. Von hier aus startet auch die Gartenrunde.
import { RoomEggArt } from './Eggs';
import {
  GARDEN_BONUS_MAX, GREEN_DECOR, GREEN_FRAMES, GREENHOUSE_MAX, GreenDecor, buildingStage, gardenAvailable, gardenCooldown,
  gardenCooldownLeft, greenDecorUnlocked, greenhouseMultiplier, greenhouseNextCost, herbBoostMax, setGreenFrame, toggleGreenDecor, upgradeGreenhouse,
} from '../game/engine';
import { game, notify, settings } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { clock } from './Minigames';
import { Spark, starPath } from './stageArt';
import { openModal, toast } from './uistate';
import { PlanterShelf } from './Planter';
import { plantsComplete, plantsUnlocked, bloomingPots } from '../game/herbarium';
import { recordEarl } from '../game/dex';
import { RoomCritters, RoomLife, RoomStage, RoomWeather, SKY, roomLife } from './Rooms';

const INK = '#3B2A2F';
const thin = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

const PLANT_COLORS = ['#F2B5B0', '#FFE08A', '#A99BD6', '#A9D8E0', '#FFFFFF'];

/** Eine Kräuterpflanze, wächst mit der Stufe des Kräutergartens. */
function Plant({ x, y, st, i }: { x: number; y: number; st: number; i: number }) {
  const h = 18 + st * 6;
  const flower = PLANT_COLORS[i % PLANT_COLORS.length];
  return (
    <g transform={`translate(${x} ${y}) scale(1.5)`}><g {...thin} class={`gh-plant p${i % 3}`}>
      <path d={`M0 0 q-2 ${-h / 2} 0 ${-h}`} fill="none" stroke="#5E8A45" stroke-width="3" />
      <path d={`M0 ${-h * 0.35} q-14 -4 -16 -14 q12 0 16 10 z`} fill="#9CC08B" stroke-width="2" />
      <path d={`M0 ${-h * 0.55} q14 -4 16 -14 q-12 0 -16 10 z`} fill="#B5CF8E" stroke-width="2" />
      {st >= 2 && <circle cx="0" cy={-h} r={4 + st * 0.6} fill={flower} stroke-width="2" />}
      {st >= 4 && <circle cx="0" cy={-h} r="2" fill="#E9A23B" stroke="none" />}
      {st >= 6 && <Spark x={10} y={-h - 8} r={4} />}
    </g></g>
  );
}

function Bed({ x, w, st, n, seed }: { x: number; w: number; st: number; n: number; seed: number }) {
  return (
    <g>
      <rect x={x} y={330} width={w} height={34} rx="6" fill="#8A5A3C" {...thin} />
      <rect x={x + 6} y={326} width={w - 12} height={10} rx="4" fill="#5C3B2B" {...thin} stroke-width="2" />
      {Array.from({ length: n }, (_, i) => <Plant key={i} x={x + (w / (n + 1)) * (i + 1)} y={328} st={st} i={i + seed} />)}
    </g>
  );
}

/** Belohnung fürs volle Herbarium: ein Blütenbogen über dem Weg. */
function FlowerArch() {
  const cols = ['#F2B5B0', '#FFE08A', '#A99BD6', '#FFFFFF', '#A9D8E0'];
  return (
    <g class="gh-arch" {...thin}>
      <path d="M330 400 V250 q70 -80 140 0 V400" fill="none" stroke="#5E8A45" stroke-width="7" />
      <path d="M330 400 V250 q70 -80 140 0 V400" fill="none" stroke={INK} stroke-width="2" opacity="0.4" />
      {Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        const a = Math.PI * (1 - t);
        const px = 400 + Math.cos(a) * 70;
        const py = 250 - Math.sin(a) * 52;
        return <circle key={i} cx={px} cy={py} r={i % 2 ? 7 : 9} fill={cols[i % cols.length]} />;
      })}
      {[300, 340, 380].map((py, i) => <g key={py}><circle cx={330} cy={py} r="7" fill={cols[(i + 2) % 5]} /><circle cx={470} cy={py + 10} r="7" fill={cols[(i + 4) % 5]} /></g>)}
    </g>
  );
}

/** Die Szene des Gewächshauses (800×420 wie der Laden). */
/** Earl, die Gewächshausschnecke, kriecht gemächlich über den Boden. */
function Snail() {
  // Comic-Schnecke: großes Spiralhaus, Fühler mit Kulleraugen, Lächeln und eine glänzende Schleimspur.
  return (
    <g transform="translate(470 386)"><g class="gh-snail">
      <path d="M-58 1 q20 3 44 0" stroke="#CFEFF5" stroke-width="5" stroke-linecap="round" opacity="0.75" fill="none" />
      <path d="M-50 -1 h14 M-28 0 h8" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.8" />
      <g {...thin} stroke-width="2.6">
        {/* Fuß und Kopf */}
        <path d="M-14 0 q-6 -9 4 -11 h44 q10 0 14 -10 q4 -12 14 -12 q12 0 12 14 q0 14 -14 18 q-8 1 -12 1 z" fill="#C7E39A" />
        <path d="M-6 -4 h40" fill="none" stroke-width="1.5" opacity="0.4" />
        {/* Fühler mit Augen */}
        <path d="M56 -30 q-4 -12 -10 -20 M66 -30 q2 -12 8 -20" fill="none" />
        <circle cx="45" cy="-52" r="6.5" fill="#FFFFFF" /><circle cx="75" cy="-52" r="6.5" fill="#FFFFFF" />
        <circle cx="46.5" cy="-51" r="3" fill={INK} stroke="none" /><circle cx="76.5" cy="-51" r="3" fill={INK} stroke="none" />
        <circle cx="47.5" cy="-52.5" r="1" fill="#FFFFFF" stroke="none" /><circle cx="77.5" cy="-52.5" r="1" fill="#FFFFFF" stroke="none" />
        <path d="M62 -14 q5 4 10 0" fill="none" stroke-width="2" />
        <ellipse cx="72" cy="-19" rx="3" ry="2" fill="#F2B5B0" stroke="none" opacity="0.8" />
        {/* Schneckenhaus mit deutlicher Spirale */}
        <circle cx="14" cy="-30" r="24" fill="#E9A23B" />
        <path d="M14 -30 m0 -16 a16 16 0 1 1 -16 16 a11 11 0 0 1 11 -11 a7 7 0 1 1 -7 7 a3.5 3.5 0 0 1 3.5 -3.5" fill="none" stroke-width="2.6" />
        <path d="M-2 -46 q8 -6 16 -6" fill="none" stroke="#FFF3D6" stroke-width="2.5" opacity="0.8" />
      </g>
    </g></g>
  );
}

export function GreenhouseArt({ level, frame, decor, gardens, calm, life }: { level: number; frame: number; decor: GreenDecor[]; gardens: number; calm?: boolean; life?: RoomLife }) {
  const sky = SKY[life?.light ?? 'night'];
  const fc = GREEN_FRAMES[frame] ?? GREEN_FRAMES[0];
  // Nur Stücke zeigen, die auf dieser Stufe schon freigeschaltet sind (nach einer Reise kann die Wunschliste weiter sein).
  const has = (d: GreenDecor) => decor.includes(d) && level >= (GREEN_DECOR.find((x) => x.id === d)?.level ?? 99);
  const st = Math.max(1, buildingStage(gardens));
  const beds = level >= 3 ? 3 : 2;
  const perBed = Math.min(5, 2 + Math.floor(st / 2));
  const glass = level >= 5 ? '#C9D7F2' : '#DDEFF2';
  const roofY = level >= 2 ? 30 : 150;
  return (
    <svg class={`gh-art lv${level} ${calm ? 'calm' : ''}`} viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="gh-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color={life ? sky[0] : '#232650'} /><stop offset="1" stop-color={life ? sky[1] : '#3B3F7A'} /></linearGradient>
      </defs>
      {/* Weltraum hinter dem Glas */}
      <rect width="800" height="420" fill="url(#gh-sky)" />
      <g fill="#FFF8D6">{[[60, 50], [180, 30], [300, 70], [520, 40], [660, 80], [740, 30], [420, 20], [120, 120], [700, 150]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 2 : 3} />)}</g>
      <circle cx="650" cy="90" r="34" fill="#F4E3B0" stroke={INK} stroke-width="4" />
      <circle cx="640" cy="84" r="6" fill="#E3CC8A" /><circle cx="660" cy="100" r="4" fill="#E3CC8A" />
      {life && <RoomWeather weather={life.weather} area={[0, 0, 800, 330]} />}

      {/* Glashaus: Stufe 1 nur ein Frühbeet, ab Stufe 2 Glaswände, ab 3 Spitzdach, ab 5 Kuppel, 6 Kristalldach */}
      {level >= 2 && (
        <g>
          <rect x="20" y={roofY + 40} width="760" height={330 - roofY} fill={glass} opacity="0.35" />
          {level <= 2 && <rect x="20" y={roofY + 30} width="760" height="14" fill={fc} {...thin} />}
          {level >= 3 && level <= 4 && <path d={`M10 ${roofY + 50} L400 ${roofY - 10} L790 ${roofY + 50} Z`} fill={glass} opacity="0.55" {...thin} stroke={INK} />}
          {level >= 3 && level <= 4 && <path d={`M10 ${roofY + 50} L400 ${roofY - 10} L790 ${roofY + 50}`} fill="none" stroke={fc} stroke-width="8" />}
          {level >= 5 && <path d="M10 140 Q400 -90 790 140 Z" fill={glass} opacity="0.5" stroke={INK} stroke-width="3" />}
          {level >= 5 && <path d="M10 140 Q400 -90 790 140" fill="none" stroke={fc} stroke-width="8" />}
          {level >= 5 && [160, 280, 400, 520, 640].map((x) => <path key={x} d={`M${x} ${x === 400 ? 25 : 140 - (1 - Math.abs(x - 400) / 390) * 115} V140`} stroke={fc} stroke-width="5" />)}
          {level >= 6 && (
            <g>
              {[[200, 70], [400, 40], [600, 70], [300, 95], [500, 95]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 26} l18 26 l-18 26 l-18 -26 z`} fill="#E6F7FA" opacity="0.8" stroke={INK} stroke-width="2.5" />)}
              <Spark x={250} y={50} r={7} /><Spark x={560} y={44} r={6} /><Spark x={420} y={92} r={5} />
            </g>
          )}
          {/* senkrechte Streben */}
          {[20, 150, 275, 400, 525, 650, 780].map((x) => <path key={x} d={`M${x} ${level >= 5 ? 140 : roofY + 44} V370`} stroke={fc} stroke-width="7" />)}
          {[20, 150, 275, 400, 525, 650, 780].map((x) => <path key={`i${x}`} d={`M${x} ${level >= 5 ? 140 : roofY + 44} V370`} stroke={INK} stroke-width="2" opacity="0.5" />)}
          <path d={`M20 220 H780`} stroke={fc} stroke-width="5" />
        </g>
      )}

      {/* Boden */}
      <rect x="0" y="362" width="800" height="58" fill="#B07A4A" stroke={INK} stroke-width="4" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i * 100 + 40} 364 v56`} stroke="#8A5A3C" stroke-width="2" />)}
      {has('path') && <g {...thin}>{[120, 210, 300, 500, 590, 680].map((x, i) => <ellipse key={x} cx={x} cy={392 + (i % 2) * 6} rx="30" ry="9" fill="#C9CED6" />)}</g>}

      {/* Stufe 1: Frühbeet in der Mitte */}
      {level === 1 && (
        <g {...thin}>
          <rect x="250" y="300" width="300" height="64" fill="#8A5A3C" />
          <path d="M250 300 L550 300 L550 250 L250 280 Z" fill={glass} opacity="0.7" />
          <path d="M250 300 L550 300 L550 250 L250 280 Z" fill="none" stroke={fc} stroke-width="5" />
          {Array.from({ length: perBed + 1 }, (_, i) => <Plant key={i} x={280 + i * (240 / (perBed + 1))} y={300} st={st} i={i} />)}
        </g>
      )}

      {/* ab Stufe 2: Pflanzbank an der Rückwand */}
      {level >= 2 && (
        <g {...thin}>
          <rect x="40" y="292" width="720" height="10" rx="3" fill="#B07A4A" />
          {[70, 150, 230, 570, 650, 730].map((x, i) => (
            <g key={x}>
              <path d={`M${x - 14} 292 l3 -18 h22 l3 18 z`} fill={['#C8693F', '#E9A23B', '#A99BD6'][i % 3]} />
              <path d={`M${x} 274 q-10 -14 -4 -26 M${x} 274 q8 -16 2 -30 M${x} 274 q14 -8 14 -20`} fill="none" stroke="#6B8F4E" stroke-width="3.5" />
              {i % 2 === 0 && <circle cx={x - 4} cy={246} r="5" fill={PLANT_COLORS[i % PLANT_COLORS.length]} stroke-width="2" />}
            </g>
          ))}
        </g>
      )}

      {/* ab Stufe 2: Hochbeete */}
      {level >= 2 && Array.from({ length: beds }, (_, b) => {
        const w = beds === 3 ? 200 : 240;
        const gap = (800 - beds * w) / (beds + 1);
        return <Bed key={b} x={gap + b * (w + gap)} w={w} st={st} n={perBed} seed={b * 2} />;
      })}

      {/* ab Stufe 3: Kräuterregal an der Rückwand */}
      {level >= 3 && (
        <g {...thin}>
          <rect x="300" y="236" width="200" height="10" rx="3" fill="#C8693F" />
          {['#A9D8E0', '#9CC08B', '#F2B5B0', '#FFE08A', '#A99BD6'].map((c, i) => (
            <g key={c}><rect x={312 + i * 38} y={206} width="24" height="30" rx="5" fill={c} /><rect x={315 + i * 38} y={200} width="18" height="7" rx="2" fill="#FBF4E6" /></g>
          ))}
        </g>
      )}

      {/* ab Stufe 4: Sternenlampen und Bewässerung */}
      {level >= 4 && (
        <g>
          <path d="M60 180 H740" stroke="#9AA3B5" stroke-width="6" />
          <path d="M60 180 H740" stroke={INK} stroke-width="1.5" />
          {[150, 400, 650].map((x) => (
            <g key={x} {...thin}>
              <path d={`M${x} ${level >= 5 ? 60 : roofY + 44} V150`} fill="none" stroke-width="2" />
              <path d={starPath(x, 164, 14)} fill="#FFE08A" />
              <circle class="gh-glow" cx={x} cy={164} r="34" fill="#FFF3B0" opacity="0.3" stroke="none" />
            </g>
          ))}
          {[100, 260, 540, 700].map((x, i) => <path key={x} class={`gh-drop d${i % 3}`} d={`M${x} 186 q-4 8 0 10 q4 -2 0 -10 z`} fill="#A9D8E0" stroke={INK} stroke-width="1.5" />)}
        </g>
      )}

      {/* ab Stufe 5: schwebende Töpfe */}
      {level >= 5 && [[110, 250], [690, 240]].map(([x, y], i) => (
        <g key={i} class={`gh-float f${i}`} {...thin}>
          <path d={`M${x - 18} ${y} h36 l-5 24 h-26 z`} fill="#A99BD6" />
          <Plant x={x} y={y} st={st} i={i + 3} />
          <ellipse cx={x} cy={y + 36} rx="14" ry="3" fill="#A9D8E0" opacity="0.6" stroke="none" />
        </g>
      ))}

      {life && <RoomCritters light={life.light} />}
      {life && <PlanterShelf />}
      {life && plantsComplete(game) && <FlowerArch />}
      {life && level >= 2 && <Snail />}

      {/* Deko */}
      {has('pond') && (
        <g {...thin}>
          <ellipse cx="400" cy="398" rx="70" ry="16" fill="#5B7DB8" />
          <ellipse cx="380" cy="396" rx="14" ry="5" fill="#9CC08B" stroke-width="2" /><circle cx="384" cy="392" r="4" fill="#F2B5B0" stroke-width="1.5" />
          <ellipse cx="426" cy="402" rx="11" ry="4" fill="#9CC08B" stroke-width="2" />
        </g>
      )}
      {has('gnome') && (
        <g {...thin} transform="translate(60 330)">
          <path d="M0 34 q0 -22 16 -22 q16 0 16 22 z" fill="#5B7DB8" />
          <circle cx="16" cy="12" r="9" fill="#F1C9A5" />
          <path d="M16 18 q-10 6 -6 16 q6 -4 6 -4 q0 0 6 4 q4 -10 -6 -16 z" fill="#FFFFFF" />
          <path d="M5 8 q11 -26 22 0 z" fill="#C8693F" />
          <circle cx="12" cy="12" r="1.5" fill={INK} stroke="none" /><circle cx="20" cy="12" r="1.5" fill={INK} stroke="none" />
        </g>
      )}
      {has('statue') && (
        <g {...thin} transform="translate(720 270)">
          <rect x="-26" y="70" width="52" height="24" rx="4" fill="#C9CED6" />
          <path d="M-18 70 q0 -36 18 -36 q18 0 18 36 z" fill="#DADDE4" />
          <circle cx="0" cy="22" r="16" fill="#DADDE4" />
          <path d="M-12 30 q12 14 24 0" fill="#FFFFFF" stroke-width="2" />
          <path d="M-14 8 q14 -14 28 0" fill="none" />
          <path d="M8 48 h18 v14 q0 6 -9 6 q-9 0 -9 -6 z" fill="#DADDE4" stroke-width="2" />
        </g>
      )}
      {has('swing') && (
        <g {...thin} class="gh-swing">
          <path d={`M560 ${level >= 5 ? 90 : roofY + 44} V300 M610 ${level >= 5 ? 90 : roofY + 44} V300`} fill="none" stroke-width="2" />
          <rect x="550" y="298" width="70" height="10" rx="4" fill="#E9A23B" />
        </g>
      )}
      {has('chimes') && (
        <g {...thin} class="gh-chimes" transform={`translate(240 ${level >= 5 ? 110 : roofY + 50})`}>
          <path d="M0 0 v12" fill="none" stroke-width="2" />
          <ellipse cx="0" cy="14" rx="18" ry="4" fill="#C8693F" />
          {[-12, -4, 4, 12].map((x, i) => <rect key={x} x={x - 2} y={18} width="4" height={22 + i * 5} rx="2" fill="#A9D8E0" stroke-width="1.5" />)}
          <path d={starPath(0, 64, 6)} fill="#FFE08A" stroke-width="1.5" />
        </g>
      )}
      {has('bees') && (
        <g class="gh-bees">
          {[[300, 270], [470, 250], [620, 290]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}><g class={`bee b${i}`}>
              <ellipse cx="-2" cy="-7" rx="5" ry="4" fill="#FFFFFF" stroke={INK} stroke-width="1.5" opacity="0.9" />
              <ellipse cx="0" cy="0" rx="8" ry="6" fill="#FFE08A" stroke={INK} stroke-width="2" />
              <path d="M-2 -5 v10 M3 -5 v10" stroke={INK} stroke-width="2" />
            </g></g>
          ))}
        </g>
      )}
      {has('lights') && (
        <g class="gh-fireflies">
          {Array.from({ length: 14 }, (_, i) => <circle key={i} class={`ff f${i % 4}`} cx={60 + ((i * 131) % 680)} cy={150 + ((i * 47) % 170)} r="4" fill="#FFF3B0" stroke="#E9A23B" stroke-width="1" />)}
        </g>
      )}
    </svg>
  );
}

/** Ort „Gewächshaus“: Szene plus Bedienfeld (Ausbau, Deko, Gartenrunde). */
export function GreenhouseScene() {
  const { L, f, fill, pct } = useL();
  const g = game.greenhouse;
  const next = greenhouseNextCost(game);
  const upgrade = () => {
    if (upgradeGreenhouse(game)) {
      play('upgrade');
      toast(fill(L.green.upgraded, { name: L.green.levelNames[game.greenhouse.level - 1] }), 'good');
      notify();
    }
  };
  const ready = gardenAvailable(game);
  const life = roomLife();
  const blooms = bloomingPots(game, Date.now());
  return (
    <section class={`card greenhouse ${settings.reduceMotion ? 'calm' : ''}`} aria-label={L.green.title}>
      <RoomStage place="greenhouse" stage={game.house ?? 1} light={life.light} pages={L.life.rooms.pagesGreen}
        art={<><GreenhouseArt level={g.level} frame={g.frame} decor={g.decor} gardens={game.buildings.garden} calm={settings.reduceMotion} life={life} /><RoomEggArt id="gnome" /></>}
        pets={[...(g.level >= 2 ? [{ x: 400, y: 318, w: 260, h: 80, label: L.life.rooms.snail, lines: life.weather === 'rain' ? [L.life.rooms.snailRain, ...L.life.rooms.snailLines] : L.life.rooms.snailLines, onPoke: () => { recordEarl(game, life.weather === 'rain'); notify(); } }] : []), { x: 250, y: 288, w: 56, h: 66, label: L.eggs.gnome.label, lines: L.eggs.gnome.lines, egg: 'gnome' as const }]} />
      <div class="gh-panel">
        <div class="gh-title">
          <strong>{L.green.levelNames[g.level - 1]}</strong>
          <span class="muted">{fill(L.green.level, { n: g.level, max: GREENHOUSE_MAX })}</span>
        </div>
        <p class="gh-effects small-text">{fill(L.green.effects, { prod: pct(greenhouseMultiplier(game) * (1 + GARDEN_BONUS_MAX * game.garden.score) - 1), cd: clock(gardenCooldown(game)), boost: pct(herbBoostMax(game)) })}</p>
        {next !== null && <p class="small-text muted gh-next">{fill(L.green.nextEffect, { what: L.green.nextWhat[g.level] })}</p>}
        <div class="gh-actions">
          {next !== null
            ? <button type="button" class="btn small primary" disabled={game.coins < next} onClick={upgrade}>{fill(L.green.upgrade, { n: f(next) })}</button>
            : <span class="chip on">{L.green.maxed}</span>}
          <button type="button" class={`btn small ${ready ? 'garden-go' : ''}`} onClick={() => openModal({ kind: 'garden' })}>
            {ready ? L.green.play : fill(L.green.rest, { t: clock(gardenCooldownLeft(game)) })}
          </button>
          {plantsUnlocked(game) && (
            <button type="button" class={`btn small ${blooms ? 'garden-go' : ''}`} onClick={() => openModal({ kind: 'planter' })}>
              {L.dex.plants.open}{blooms > 0 && <span class="news-tag">{blooms}</span>}
            </button>
          )}
          <button type="button" class="btn small ghost" onClick={() => openModal({ kind: 'greenDecor' })}>{L.green.decorate}</button>
        </div>
      </div>
    </section>
  );
}

export function GreenDecorModal() {
  const { L, fill } = useL();
  const g = game.greenhouse;
  return (
    <Modal title={L.green.decorTitle} wide>
      <p class="muted">{L.green.decorIntro}</p>
      <div class="styler">
        <div class="styler-preview gh-preview"><GreenhouseArt level={g.level} frame={g.frame} decor={g.decor} gardens={game.buildings.garden} calm /></div>
        <div class="styler-options">
          <fieldset>
            <legend>{L.green.frame}</legend>
            <div class="chips">
              {GREEN_FRAMES.map((c, i) => (
                <button key={c} type="button" class={`swatch ${g.frame === i ? 'on' : ''}`} style={{ background: c }} aria-pressed={g.frame === i}
                  aria-label={`${L.green.frame}: ${fill(L.shop.color, { n: i + 1 })}`} onClick={() => { if (setGreenFrame(game, i)) { play('page'); notify(); } }} />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{L.green.items}</legend>
            <div class="chips">
              {GREEN_DECOR.map((d) => {
                const open = greenDecorUnlocked(game, d.id);
                const on = g.decor.includes(d.id);
                return (
                  <button key={d.id} type="button" class={`chip ${on ? 'on' : ''} ${open ? '' : 'locked-chip'}`} aria-pressed={on} disabled={!open}
                    onClick={() => { if (toggleGreenDecor(game, d.id)) { play('page'); notify(); } }}>
                    {L.green.decor[d.id]}{!open && <small> · {fill(L.green.lockLevel, { n: d.level })}</small>}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>
      </div>
    </Modal>
  );
}
