// Die Teeküche: dritter Ort neben Laden und Gewächshaus. Sechs Ausbaustufen, die man sieht,
// Fliesenfarbe und Deko zum Gestalten. Von hier aus geht es auch zum Tassen-Spülen.
import { RoomEggArt } from './Eggs';
import {
  KITCHEN_DECOR, KITCHEN_MAX, KITCHEN_TILES, KitchenDecor, cupsAvailable, cupsCooldown, cupsCooldownLeft, cupsUnlocked,
  kitchenClickMultiplier, kitchenDecorUnlocked, kitchenMultiplier, kitchenNextCost, kitchenTipMultiplier, setKitchenTiles,
  toggleKitchenDecor, upgradeKitchen,
} from '../game/engine';
import { game, notify, settings } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { clock } from './Minigames';
import { Spark, starPath } from './stageArt';
import { openModal, toast } from './uistate';
import { cellarNews, cellarUnlocked } from '../game/cellar';
import { RoomLife, RoomStage, RoomWeather, SKY, roomLife } from './Rooms';

const INK = '#3B2A2F';
const thin = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
const TIN_COLORS = ['#C8693F', '#5B7DB8', '#9CC08B', '#E9A23B', '#A99BD6', '#F2B5B0'];

/** Ein dampfender Wasserkessel. */
function Kettle({ x, y, s = 1, color = '#E9A23B', crystal }: { x: number; y: number; s?: number; color?: string; crystal?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g class="kt-steam" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.85">
        <path d="M60 -62 q-8 -12 0 -24" /><path d="M72 -58 q-8 -12 0 -24" />
      </g>
      <g {...thin}>
        <path d="M30 -22 q20 -4 30 -32" fill="none" stroke-width="7" />
        <path d="M30 -22 q20 -4 30 -32" fill="none" stroke={crystal ? '#E6F7FA' : color} stroke-width="3" />
        <path d="M-36 0 q-6 -58 36 -60 q42 2 36 60 z" fill={crystal ? '#E6F7FA' : color} />
        <path d="M-30 -12 h60" stroke="#FFFFFF" stroke-width="3" opacity="0.6" />
        <path d="M-24 -54 q24 -34 48 0" fill="none" stroke-width="5" />
        <ellipse cx="0" cy="-58" rx="16" ry="4" fill={crystal ? '#C9D7F2' : '#3B2A2F'} />
        <circle cx="0" cy="-64" r="5" fill={crystal ? '#FFFFFF' : '#3B2A2F'} />
        {crystal && <path d="M-16 -34 l8 -10 l8 10 l-8 10 z M8 -24 l6 -8 l6 8 l-6 8 z" fill="#C9D7F2" stroke-width="2" />}
      </g>
      {crystal && (<><Spark x={-40} y={-50} r={6} /><Spark x={42} y={-8} r={5} /></>)}
    </g>
  );
}

/** Die Szene der Teeküche (800×420 wie der Laden; Wichtiges in der Mitte, damit es auch im Hochformat zu sehen ist). */
/** Kandis, die Küchenkatze, in ihrem Korb: tags schläft sie, nachts sitzt sie wach. */
function KitchenCat({ awake }: { awake: boolean }) {
  return (
    <g transform="translate(76 404)" class={`kt-cat ${awake ? 'awake' : 'asleep'}`}>
      <ellipse cx="0" cy="2" rx="52" ry="7" fill="#000" opacity="0.15" />
      <g {...thin}>
        <path d="M-50 -22 q0 22 50 22 q50 0 50 -22 z" fill="#C48D58" />
        <path d="M-44 -16 q44 10 88 0 M-40 -8 q40 8 80 0" fill="none" stroke-width="2" opacity="0.6" />
        <ellipse cx="0" cy="-22" rx="50" ry="8" fill="#E9A23B" />
      </g>
      {awake ? (
        <g {...thin} class="kt-cat-body">
          <path d="M-22 -24 q-6 -40 22 -42 q28 2 22 42 z" fill="#F1D9A2" />
          <path d="M18 -26 q30 -2 26 -26" fill="none" stroke="#F1D9A2" stroke-width="9" />
          <path d="M18 -26 q30 -2 26 -26" fill="none" stroke-width="2" />
          <g class="kt-cat-head">
            <path d="M-20 -74 l4 -18 l12 10 h8 l12 -10 l4 18 q2 22 -20 24 q-22 -2 -20 -24 z" fill="#F1D9A2" />
            <circle cx="-8" cy="-70" r="4" fill="#FFF8D6" stroke-width="2" /><circle cx="8" cy="-70" r="4" fill="#FFF8D6" stroke-width="2" />
            <circle cx="-8" cy="-70" r="1.8" fill={INK} stroke="none" /><circle cx="8" cy="-70" r="1.8" fill={INK} stroke="none" />
            <path d="M-3 -62 l3 2 l3 -2" fill="none" stroke-width="2" />
            <path d="M-12 -84 l-2 -6 M12 -84 l2 -6" stroke="#C8693F" stroke-width="3" />
          </g>
        </g>
      ) : (
        <g {...thin} class="kt-cat-body">
          <path d="M-36 -22 q0 -30 36 -30 q36 0 36 30 z" fill="#F1D9A2" />
          <path d="M-14 -46 q-8 -8 -4 -18 M8 -50 q10 -6 8 -16" fill="none" stroke="#C8693F" stroke-width="3" />
          <path d="M30 -24 q8 10 -14 12 q-24 0 -30 -8" fill="#F1D9A2" />
          <g transform="translate(-24 -34)">
            <path d="M-16 4 l-2 -18 l10 8 h12 l10 -8 l-2 18 q-2 14 -14 14 q-12 0 -14 -14 z" fill="#F1D9A2" />
            <path d="M-11 2 q3 3 6 0 M3 2 q3 3 6 0" fill="none" stroke-width="2" />
            <circle cx="-14" cy="9" r="3" fill="#F2B5B0" stroke="none" opacity="0.8" /><circle cx="10" cy="9" r="3" fill="#F2B5B0" stroke="none" opacity="0.8" />
          </g>
          <g class="kt-zzz" fill={INK} stroke="none" font-family="Fredoka, sans-serif" font-weight="700">
            <text x="-6" y="-60" font-size="14">z</text><text x="6" y="-76" font-size="18">z</text>
          </g>
        </g>
      )}
    </g>
  );
}

export function KitchenArt({ level, tiles, decor, calm, life }: { level: number; tiles: number; decor: KitchenDecor[]; calm?: boolean; life?: RoomLife }) {
  const light = life?.light ?? 'day';
  const tc = KITCHEN_TILES[tiles] ?? KITCHEN_TILES[0];
  const has = (d: KitchenDecor) => decor.includes(d) && level >= (KITCHEN_DECOR.find((x) => x.id === d)?.level ?? 99);
  const counterL = level >= 2 ? 20 : 220;
  const counterR = level >= 2 ? 780 : 580;
  return (
    <svg class={`gh-art kt-art lv${level} ${calm ? 'calm' : ''}`} viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id="kt-tiles" width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill={tc} />
          <path d="M0 0 H40 V40" fill="none" stroke={INK} stroke-width="1.5" opacity="0.35" />
          <rect x="6" y="6" width="10" height="4" rx="2" fill="#FFFFFF" opacity="0.45" />
        </pattern>
        <clipPath id="kt-win"><circle cx="400" cy="110" r="64" /></clipPath>
      </defs>
      {/* Wand: unten Fliesen, oben warme Farbe */}
      <rect width="800" height="420" fill="#F3DDB8" />
      <rect y="150" width="800" height="150" fill="url(#kt-tiles)" />
      <path d="M0 150 H800" stroke={INK} stroke-width="4" />

      {/* Bullauge mit Weltraum (ab Stufe 2; ab Stufe 5 mit Planet) */}
      {level >= 2 && (
        <g>
          <circle cx="400" cy="110" r="76" fill="#C8693F" stroke={INK} stroke-width="4" />
          <circle cx="400" cy="110" r="64" fill={SKY[light][0]} stroke={INK} stroke-width="3" />
          <g clip-path="url(#kt-win)">
            {life && <RoomWeather weather={life.weather} area={[336, 46, 128, 128]} />}
            <g fill="#FFF8D6">{[[360, 80], [430, 70], [450, 140], [372, 150], [410, 100]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 2 : 3} />)}</g>
            {level >= 5 && <g {...thin}><circle cx="430" cy="130" r="30" fill="#A99BD6" /><path d="M392 136 q38 -24 76 -10" fill="none" stroke="#F2B5B0" stroke-width="6" /></g>}
          </g>
        </g>
      )}

      {/* Tags fällt ein Sonnenstreifen durch das Bullauge auf die Arbeitsplatte. */}
      {life && level >= 2 && light === 'day' && <path class="kt-beam" d="M352 150 L448 150 L540 296 L280 296 Z" fill="#FFF3B0" opacity="0.16" />}

      {/* Stufe 1: ein Brett mit Haken statt Fenster */}
      {level === 1 && (
        <g {...thin}>
          <rect x="300" y="80" width="200" height="12" rx="4" fill="#B07A4A" />
          {[330, 370, 410, 450].map((x) => <path key={x} d={`M${x} 92 v10 q0 6 6 6`} fill="none" stroke-width="2.5" />)}
          <path d="M360 108 q10 10 20 0" fill="#F2B5B0" stroke-width="2" />
        </g>
      )}

      {/* Ab Stufe 3: Dunstabzug über dem Herd, ab 4 Topfhimmel und Sternenlampe */}
      {level >= 3 && (
        <g {...thin}>
          <path d="M120 40 h120 l30 70 h-180 z" fill="#C9CED6" />
          <rect x="150" y="0" width="60" height="40" fill="#C9CED6" />
          <path d="M100 110 h160" stroke-width="4" />
        </g>
      )}
      {level >= 4 && (
        <g>
          <path d="M520 46 H740" stroke="#9AA3B5" stroke-width="7" />
          <path d="M520 46 H740" stroke={INK} stroke-width="1.5" />
          {[[550, '#C8693F', 22], [600, '#E9A23B', 16], [650, '#C8693F', 26], [700, '#B07A4A', 18]].map(([x, c, r]) => (
            <g key={x as number} class="kt-pot" {...thin}>
              <path d={`M${x} 46 v14`} fill="none" stroke-width="2" />
              <path d={`M${(x as number) - (r as number)} 62 h${(r as number) * 2} v${(r as number) * 0.8} q0 ${(r as number) * 0.6} -${r} ${(r as number) * 0.6} q-${r} 0 -${r} -${(r as number) * 0.6} z`} fill={c as string} />
            </g>
          ))}
          <g {...thin}>
            <path d="M400 0 V22" fill="none" stroke-width="2" />
            <path d={starPath(400, 32, 12)} fill="#FFE08A" />
            <circle class="gh-glow" cx="400" cy="32" r="30" fill="#FFF3B0" opacity="0.35" stroke="none" />
          </g>
        </g>
      )}

      {/* Teedosen-Regal (ab Stufe 2 an der Wand) */}
      {level >= 2 && (
        <g {...thin}>
          <rect x="520" y="150" width="200" height="10" rx="3" fill="#B07A4A" />
          {has('tins') && TIN_COLORS.slice(0, 5).map((c, i) => (
            <g key={c}><rect x={530 + i * 38} y={118} width="26" height="32" rx="4" fill={c} /><rect x={533 + i * 38} y={112} width="20" height="7" rx="2" fill="#FBF4E6" /></g>
          ))}
        </g>
      )}

      {/* Arbeitsplatte */}
      <rect x={counterL} y="296" width={counterR - counterL} height="18" rx="4" fill="#E9A23B" {...thin} stroke-width="4" />
      <rect x={counterL + 10} y="312" width={counterR - counterL - 20} height="108" fill="#B07A4A" {...thin} stroke-width="4" />
      {Array.from({ length: Math.floor((counterR - counterL - 20) / 110) }, (_, i) => (
        <g key={i} {...thin} stroke-width="2.5">
          <rect x={counterL + 24 + i * 110} y="326" width="90" height="80" rx="6" fill="#C48D58" />
          <circle cx={counterL + 69 + i * 110} cy="340" r="4" fill="#FBF4E6" />
        </g>
      ))}
      <rect x="0" y="404" width="800" height="16" fill="#8A5A3C" />

      {/* Stufe 1 und 2: Kochplatte; ab 3 großer Herd mit Ofentür */}
      {level <= 2 && (
        <g {...thin}>
          <rect x="300" y="282" width="110" height="16" rx="4" fill="#5C5F6E" />
          <ellipse cx="355" cy="284" rx="34" ry="5" fill="#E86A3A" stroke-width="2" />
        </g>
      )}
      {level >= 3 && (
        <g {...thin}>
          <rect x="100" y="200" width="170" height="98" rx="8" fill="#3B3F5C" />
          <rect x="116" y="220" width="138" height="62" rx="6" fill="#232650" />
          <rect x="128" y="232" width="114" height="38" rx="4" fill="#E86A3A" opacity="0.6" stroke-width="2" />
          <rect x="96" y="190" width="178" height="14" rx="4" fill="#5C5F6E" />
          {[140, 230].map((x) => <ellipse key={x} cx={x} cy={190} rx="26" ry="4" fill="#E86A3A" stroke-width="2" />)}
          {/* Topf und Deckel getrennt: Der Deckel hüpft und klappert, Dampf und Blasen entweichen darunter. */}
          <path d="M158 160 h68 v24 q0 6 -6 6 h-56 q-6 0 -6 -6 z" fill="#C8693F" />
          <path d="M158 166 q-10 0 -10 6 M226 166 q10 0 10 6" fill="none" stroke-width="3.5" />
          <path d="M162 172 h60" stroke="#A9532F" stroke-width="2" opacity="0.6" />
          <g class="kt-bubbles" fill="#FFFFFF" stroke-width="1.5">{[176, 196, 214].map((x, i) => <circle key={x} class={`kt-bubble b${i}`} cx={x} cy="158" r={4 + (i % 2) * 2} />)}</g>
          <g class="kt-lid">
            <path d="M152 159 q2 -22 40 -22 q38 0 40 22 z" fill="#D9824F" />
            <path d="M166 150 q10 -8 22 -8" fill="none" stroke="#FFF3D6" stroke-width="2.5" opacity="0.7" />
            <rect x="185" y="128" width="14" height="9" rx="4" fill="#3B2A2F" />
          </g>
          <g class="kt-puff" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0">
            <path d="M150 156 q-8 -6 -2 -12 q6 -6 0 -12" /><path d="M234 156 q8 -6 2 -12 q-6 -6 0 -12" />
          </g>
        </g>
      )}

      {/* Kessel (Hauptfigur der Küche) */}
      <Kettle x={level >= 3 ? 395 : 355} y={level >= 3 ? 296 : 282} s={level >= 3 ? 1.05 : 0.85} crystal={level >= 6} />

      {/* Ab Stufe 2: Spüle mit Hahn */}
      {level >= 2 && (
        <g {...thin}>
          <path d="M560 296 h120 l-10 -8 h-100 z" fill="#C9CED6" />
          <path d="M640 288 v-46 q0 -12 -14 -12 h-14" fill="none" stroke="#9AA3B5" stroke-width="7" />
          <path d="M640 288 v-46 q0 -12 -14 -12 h-14" fill="none" stroke-width="2" />
          <path class="gh-drop d0" d="M612 238 q-4 8 0 10 q4 -2 0 -10 z" fill="#A9D8E0" stroke-width="1.5" />
          {/* gespülte Tassen */}
          {[[700, '#A9D8E0'], [728, '#F2B5B0']].map(([x, c]) => <path key={x as number} d={`M${x} 296 v-18 h22 v8 q0 10 -11 10 q-11 0 -11 -10`} fill={c as string} stroke-width="2.5" />)}
        </g>
      )}

      {/* Ab Stufe 5: schwebendes Gewürzkarussell */}
      {level >= 5 && (
        <g transform="translate(520 196)">
          <g class="kt-carousel">
            <ellipse cx="0" cy="0" rx="46" ry="10" fill="none" stroke="#9AA3B5" stroke-width="5" />
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const a = (i / 6) * Math.PI * 2;
              return <rect key={i} x={Math.cos(a) * 44 - 6} y={Math.sin(a) * 9 - 16} width="12" height="18" rx="3" fill={TIN_COLORS[i]} {...thin} stroke-width="2" />;
            })}
          </g>
          <ellipse cx="0" cy="96" rx="26" ry="4" fill="#A9D8E0" opacity="0.6" />
        </g>
      )}

      {/* Deko */}
      {level === 1 && has('tins') && (
        <g {...thin}>{TIN_COLORS.slice(0, 3).map((c, i) => <g key={c}><rect x={300 + i * 32} y={50} width="22" height="30" rx="4" fill={c} /><rect x={302 + i * 32} y={44} width="18" height="7" rx="2" fill="#FBF4E6" /></g>)}</g>
      )}
      {has('plant') && (
        <g {...thin} transform={`translate(${level >= 2 ? 300 : 460} 296)`}>
          <path d="M-14 0 l3 -22 h22 l3 22 z" fill="#C8693F" />
          <path d="M0 -22 q-14 -16 -6 -30 M0 -22 q10 -18 2 -34 M0 -22 q16 -8 16 -22" fill="none" stroke="#6B8F4E" stroke-width="4" />
        </g>
      )}
      {has('radio') && (
        <g {...thin} transform="translate(468 296)">
          <rect x="-28" y="-32" width="56" height="32" rx="8" fill="#9CC08B" />
          <circle cx="-10" cy="-16" r="9" fill="#FBF4E6" stroke-width="2" />
          <rect x="6" y="-24" width="14" height="6" rx="2" fill="#FBF4E6" stroke-width="2" />
          <path d="M-20 -32 l-8 -16" fill="none" stroke-width="2.5" />
          <g class="kt-note" fill={INK} stroke="none"><circle cx="34" cy="-40" r="4" /><path d="M37 -40 v-14 h6" fill="none" stroke={INK} stroke-width="2" /></g>
        </g>
      )}
      {has('towels') && (
        <g {...thin} stroke-width="2.5">
          <path d={`M${counterL + 40} 314 h40 v40 h-40 z`} fill="#F2B5B0" />
          <path d={`M${counterL + 40} 326 h40 M${counterL + 40} 340 h40`} stroke="#FFFFFF" stroke-width="3" />
          <path d={`M${counterR - 90} 314 h36 v44 h-36 z`} fill="#A9D8E0" />
          <path d={`M${counterR - 90} 330 h36`} stroke="#FFFFFF" stroke-width="3" />
        </g>
      )}
      {has('samovar') && (
        <g {...thin} transform={`translate(${level >= 3 ? 528 : 250} 296)`}>
          <path d="M-20 0 h40 l-4 -8 h-32 z" fill="#B07A4A" />
          <path d="M-18 -8 q-6 -40 18 -46 q24 6 18 46 z" fill="#E9A23B" />
          <path d="M-8 -54 h16 l-3 -10 h-10 z" fill="#C8693F" />
          <path d="M18 -24 h10 v6" fill="none" stroke-width="2.5" />
          <path d="M-12 -30 h24" stroke="#FFF3B0" stroke-width="3" />
        </g>
      )}
      {has('teabags') && (
        <g>
          <path d="M40 8 Q400 70 760 8" fill="none" stroke={INK} stroke-width="2" />
          {Array.from({ length: 9 }, (_, i) => {
            const x = 90 + i * 77;
            const t = (x - 40) / 720;
            const y = 8 + 4 * 62 * t * (1 - t);
            return (
              <g key={i} {...thin} stroke-width="2">
                <path d={`M${x} ${y} v14`} fill="none" stroke-width="1.5" />
                <rect x={x - 9} y={y + 14} width="18" height="22" rx="3" fill={i % 2 ? '#FBF4E6' : '#F1D9A2'} />
                <rect x={x - 5} y={y + 4} width="10" height="7" rx="1.5" fill={TIN_COLORS[i % TIN_COLORS.length]} stroke-width="1.5" />
              </g>
            );
          })}
        </g>
      )}
      {has('cuckoo') && (
        <g {...thin} transform="translate(80 180)">
          <path d="M-30 -10 L0 -36 L30 -10 Z" fill="#8A5A3C" />
          <rect x="-24" y="-10" width="48" height="50" rx="4" fill="#B07A4A" />
          <circle cx="0" cy="14" r="15" fill="#FBF4E6" stroke-width="2.5" />
          <g class="clock-hand"><path d="M0 14 V4" stroke-width="2.5" /></g>
          <path d="M0 14 h7" stroke-width="2" />
          <path d="M-8 40 v20 M8 40 v28" stroke-width="2" />
          <path d={starPath(-8, 64, 5)} fill="#FFE08A" stroke-width="1.5" />
          <circle cx="8" cy="72" r="5" fill="#E9A23B" stroke-width="1.5" />
        </g>
      )}
      {life && <KitchenCat awake={light === 'night'} />}
      {has('bonsai') && (
        <g {...thin} transform={`translate(${level >= 2 ? 750 : 545} 296)`}>
          <path d="M-20 0 h40 l-4 -12 h-32 z" fill="#5B7DB8" />
          <path d="M0 -12 q-4 -14 6 -24 q-10 -6 -14 -16" fill="none" stroke="#8A5A3C" stroke-width="5" />
          <ellipse cx="10" cy="-40" rx="18" ry="11" fill="#9CC08B" />
          <ellipse cx="-12" cy="-54" rx="15" ry="9" fill="#B5CF8E" />
          <circle cx="12" cy="-44" r="3" fill="#FFFFFF" stroke-width="1.2" /><circle cx="-8" cy="-56" r="3" fill="#FFFFFF" stroke-width="1.2" />
        </g>
      )}
    </svg>
  );
}

/** Ort „Teeküche“: Szene plus Bedienfeld (Ausbau, Deko, Tassen spülen). */
export function KitchenScene() {
  const { L, f, fill, pct } = useL();
  const k = game.kitchen;
  const next = kitchenNextCost(game);
  const upgrade = () => {
    if (upgradeKitchen(game)) {
      play('upgrade');
      toast(fill(L.kitchen.upgraded, { name: L.kitchen.levelNames[game.kitchen.level - 1] }), 'good');
      notify();
    }
  };
  const canWash = cupsUnlocked(game);
  const news = cellarUnlocked(game) ? cellarNews(game, Date.now()) : 0;
  const life = roomLife();
  const ready = cupsAvailable(game);
  return (
    <section class={`card greenhouse kitchen ${settings.reduceMotion ? 'calm' : ''}`} aria-label={L.kitchen.title}>
      <RoomStage cls="kt-stage" place="kitchen" stage={game.house ?? 1} light={life.light} pages={L.life.rooms.pagesKitchen}
        art={<><KitchenArt level={k.level} tiles={k.tiles} decor={k.decor} calm={settings.reduceMotion} life={life} /><RoomEggArt id="note" /></>}
        pets={[{ x: 24, y: 330, w: 104, h: 84, label: L.life.rooms.cat, lines: life.light === 'night' ? [L.life.rooms.catNight, ...L.life.rooms.catLines] : L.life.rooms.catLines }, { x: 500, y: 326, w: 56, h: 50, label: L.eggs.note.label, lines: L.eggs.note.lines, egg: 'note' }]} />
      <div class="gh-panel">
        <div class="gh-title">
          <strong>{L.kitchen.levelNames[k.level - 1]}</strong>
          <span class="muted">{fill(L.kitchen.level, { n: k.level, max: KITCHEN_MAX })}</span>
        </div>
        <p class="gh-effects small-text">{fill(L.kitchen.effects, { prod: pct(kitchenMultiplier(game) - 1), click: pct(kitchenClickMultiplier(game) - 1), cd: clock(cupsCooldown(game)), tip: pct(kitchenTipMultiplier(game) - 1) })}</p>
        {next !== null && <p class="small-text muted gh-next">{fill(L.kitchen.nextEffect, { what: L.kitchen.nextWhat[k.level] })}</p>}
        <div class="gh-actions">
          {next !== null
            ? <button type="button" class="btn small primary" disabled={game.coins < next} onClick={upgrade}>{fill(L.kitchen.upgrade, { n: f(next) })}</button>
            : <span class="chip on">{L.kitchen.maxed}</span>}
          {canWash
            ? <button type="button" class={`btn small ${ready ? 'wash-go' : ''}`} onClick={() => openModal({ kind: 'cups' })}>
                {ready ? L.kitchen.wash : fill(L.kitchen.rest, { t: clock(cupsCooldownLeft(game)) })}
              </button>
            : <span class="small-text muted">{L.kitchen.washLocked}</span>}
          {cellarUnlocked(game)
            ? <button type="button" class={`btn small cellar-btn ${news > 0 ? 'has-news' : ''}`} onClick={() => openModal({ kind: 'cellar' })}>{news > 0 ? fill(L.keller.buttonNews, { n: news }) : L.keller.button}</button>
            : <span class="small-text muted">{L.keller.locked}</span>}
          <button type="button" class="btn small ghost" onClick={() => openModal({ kind: 'kitchenDecor' })}>{L.kitchen.decorate}</button>
        </div>
      </div>
    </section>
  );
}

export function KitchenDecorModal() {
  const { L, fill } = useL();
  const k = game.kitchen;
  return (
    <Modal title={L.kitchen.decorTitle} wide>
      <p class="muted">{L.kitchen.decorIntro}</p>
      <div class="styler">
        <div class="styler-preview gh-preview"><KitchenArt level={k.level} tiles={k.tiles} decor={k.decor} calm /></div>
        <div class="styler-options">
          <fieldset>
            <legend>{L.kitchen.tiles}</legend>
            <div class="chips">
              {KITCHEN_TILES.map((c, i) => (
                <button key={c} type="button" class={`swatch ${k.tiles === i ? 'on' : ''}`} style={{ background: c }} aria-pressed={k.tiles === i}
                  aria-label={`${L.kitchen.tiles}: ${fill(L.shop.color, { n: i + 1 })}`} onClick={() => { if (setKitchenTiles(game, i)) { play('page'); notify(); } }} />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{L.kitchen.items}</legend>
            <div class="chips">
              {KITCHEN_DECOR.map((d) => {
                const open = kitchenDecorUnlocked(game, d.id);
                const on = k.decor.includes(d.id);
                return (
                  <button key={d.id} type="button" class={`chip ${on ? 'on' : ''} ${open ? '' : 'locked-chip'}`} aria-pressed={on} disabled={!open}
                    onClick={() => { if (toggleKitchenDecor(game, d.id)) { play('page'); notify(); } }}>
                    {L.kitchen.decor[d.id]}{!open && <small> · {fill(L.kitchen.lockLevel, { n: d.level })}</small>}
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
