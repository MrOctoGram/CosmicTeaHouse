// v1.3 „Lebendiger Laden“: Tagestafel, echte Teekultur, Gäste mit Erinnerung, Spuren der Zeit.
import { SPECIES, STORY_CHAPTERS, SpeciesId } from '../game/data';
import { festBoard } from './Festivals';
import { FISH, FishId, regularPresent, speciesDef } from '../game/engine';
import { TEA_FACTS } from '../game/tea';
import type { Dict } from '../i18n';
import { dailySpecial, dayPhase, dayPick, daySeed, isSunday, rainyDay, boardIndex, starShowerDay } from '../life';
import { postcardReady } from '../game/postcards';
import { play } from '../audio';
import { openModal } from './uistate';
import { game } from '../store';
import { useL } from './hooks';
import { sigText } from './text';
import { orderText } from './Orders';

type Fill = (t: string, p: Record<string, string | number>) => string;

// ---------- Echte Teekultur ----------

export function TeaFactLine({ sig }: { sig: string }) {
  const { L, fill } = useL();
  const fact = TEA_FACTS[sig];
  if (!fact) return null;
  const T = L.life.tea;
  const [a, b] = fact.steep;
  const water = fact.cold ? T.coldWater : fill(T.water, { t: fact.temp });
  const steep = fact.cold ? fill(a === b ? T.steepColdOne : T.steepCold, { a, b }) : fill(a === b ? T.steepOne : T.steepMin, { a, b });
  const origin = (T.origin as Record<string, string>)[sig];
  return (
    <span class="tea-fact">
      <span class="tea-fact-head"><em>{T.model}:</em> <strong>{fact.real}</strong> · {water} · {steep}</span>
      {origin && <span class="tea-origin">{origin}</span>}
    </span>
  );
}

// ---------- Tagestafel ----------

export function DayBoard() {
  const { L, fill } = useL();
  const T = L.life.day;
  const now = new Date();
  const phase = dayPhase(now);
  const special = dailySpecial(now, game.discovered);
  const fb = festBoard(L, (n) => boardIndex(now, n));
  const tags = [fb.tag ?? '', T[phase], isSunday(now) ? T.sunday : '', rainyDay(now) ? T.rainy : '', starShowerDay(now) ? L.life.rooms.weatherStars : ''].filter(Boolean);
  return (
    <div class="dayboard" aria-label={T.board}>
      <span class="dayboard-tags">{tags.join(' · ')}</span>
      <span class="dayboard-line">„{fb.line ?? T.lines[boardIndex(now, T.lines.length)]}“</span>
      {special && <span class="dayboard-special">{fill(T.special, { tea: sigText(special, L).name })}</span>}
    </div>
  );
}

// ---------- Gäste erinnern sich ----------

/** Alle Sätze, die ein Stammgast gerade sagen könnte, aus dem, was im Spiel passiert ist. */
export function memoryLines(sp: SpeciesId, L: Dict, fill: Fill, f: (n: number) => string, now: Date, cupKind: string): string[] {
  const T = L.life.memory;
  const lines: string[] = [];
  const last = game.orders.last?.[sp];
  if (last) {
    const want = orderText({ id: 0, species: sp, want: last, until: 0 }, L, fill).want;
    lines.push(fill(T.usual, { want }), fill(T.lastOrder, { want }));
  }
  const cups = Math.floor(game.cups[sp] ?? 0);
  // Auf eine runde Zahl abrunden, so wie man es erzählen würde („schon über 500“).
  const round = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000].filter((x) => x <= cups).pop();
  if (round) lines.push(fill(T.cups, { n: f(round) }));
  lines.push(fill(T.cupFav, { cup: (T.cupNames as Record<string, string>)[cupKind] ?? T.cupNames.cup }));
  for (let ch = Math.min(game.readChapters[sp], STORY_CHAPTERS) - 1; ch >= 0; ch--) {
    const title = L.stories[sp][ch]?.title;
    if (title) lines.push(fill(T.chapter, { title }));
    if (game.storyChoices[`${sp}:${ch}`] !== undefined) lines.push(T.choice);
    break;
  }
  lines.push(T.phase[dayPhase(now)]);
  if (isSunday(now)) lines.push(T.sunday);
  if (rainyDay(now)) lines.push(T.rain);
  return lines;
}

export function pickMemory(sp: SpeciesId, L: Dict, fill: Fill, f: (n: number) => string, cupKind: string, salt: number): string {
  const now = new Date();
  const lines = memoryLines(sp, L, fill, f, now, cupKind);
  return lines[(dayPick(now, salt, 997) + salt) % lines.length];
}

export function SpeechBubble({ text, edge }: { text: string; edge?: 'l' | 'r' }) {
  return <span class={`speech ${edge ? `edge-${edge}` : ''}`} role="status">{text}</span>;
}

// ---------- Spuren der Zeit ----------

const INK = '#3B2A2F';

export function Postcard({ sp, tilt }: { sp: SpeciesId; tilt: number }) {
  const def = speciesDef(sp);
  return (
    <svg class="trace postcard" viewBox="0 0 44 32" style={{ transform: `rotate(${tilt}deg)` }}>
      <rect x="2" y="2" width="40" height="28" rx="2" fill={def.tint} stroke={INK} stroke-width="2.4" />
      <rect x="30" y="5" width="9" height="10" fill={def.color} stroke={INK} stroke-width="1.6" />
      <path d="M6 10 h18 M6 15 h14 M6 20 h17" stroke={INK} stroke-width="1.6" stroke-linecap="round" />
      <path d="M18 -1 v6" stroke="#C8693F" stroke-width="4" stroke-linecap="round" />
    </svg>
  );
}

function FishPhoto({ fish, tilt }: { fish: FishId; tilt: number }) {
  const rare = FISH.find((f) => f.id === fish)?.rarity ?? 1;
  const color = ['#A9D8E0', '#A9D8E0', '#F2B5B0', '#E9A23B', '#FFD447'][rare];
  return (
    <svg class="trace photo" viewBox="0 0 34 38" style={{ transform: `rotate(${tilt}deg)` }}>
      <rect x="2" y="2" width="30" height="34" rx="2" fill="#FFFFFF" stroke={INK} stroke-width="2.4" />
      <rect x="6" y="6" width="22" height="20" fill="#5B7DB8" stroke={INK} stroke-width="1.6" />
      <path d="M10 16 q6 -6 12 0 q-6 6 -12 0 z M22 16 l4 -3 v6 z" fill={color} stroke={INK} stroke-width="1.6" stroke-linejoin="round" />
      <path d="M14 -1 v6" stroke="#9CC08B" stroke-width="4" stroke-linecap="round" />
    </svg>
  );
}

function Pennant({ tilt }: { tilt: number }) {
  return (
    <svg class="trace pennant" viewBox="0 0 40 30" style={{ transform: `rotate(${tilt}deg)` }}>
      <path d="M3 4 L37 15 L3 26 z" fill="#2A2238" stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
      <circle cx="13" cy="13" r="4" fill="#F4EDE0" /><path d="M10 19 l6 -2 M10 17 l6 2" stroke="#F4EDE0" stroke-width="1.8" stroke-linecap="round" />
    </svg>
  );
}

function Medal({ tilt }: { tilt: number }) {
  return (
    <svg class="trace medal" viewBox="0 0 30 40" style={{ transform: `rotate(${tilt}deg)` }}>
      <path d="M8 2 l7 14 l7 -14" fill="none" stroke="#E8826F" stroke-width="5" />
      <circle cx="15" cy="26" r="11" fill="#E9B872" stroke={INK} stroke-width="2.4" />
      <circle cx="12" cy="24" r="1.6" fill="#6B4430" /><circle cx="18" cy="27" r="1.6" fill="#6B4430" /><circle cx="14" cy="30" r="1.4" fill="#6B4430" />
    </svg>
  );
}

function Ticket({ tilt }: { tilt: number }) {
  return (
    <svg class="trace ticket" viewBox="0 0 44 24" style={{ transform: `rotate(${tilt}deg)` }}>
      <path d="M2 4 h40 v5 a3 3 0 0 0 0 6 v5 h-40 v-5 a3 3 0 0 0 0 -6 z" fill="#A99BD6" stroke={INK} stroke-width="2.4" stroke-linejoin="round" />
      <path d="M10 12 l2 -4 l2 4 l-2 4 z M24 12 l1.5 -3 l1.5 3 l-1.5 3 z" fill="#FFF8D6" />
      <path d="M32 6 v12" stroke={INK} stroke-width="1.6" stroke-dasharray="2 2" />
    </svg>
  );
}

/** Erinnerungsstücke vorne am Tresen: Postkarten der Stammgäste links, Fundstücke rechts. */
export function CounterTraces() {
  const { L, fill } = useL();
  const T = L.life.traces;
  const cards = SPECIES.filter((sp) => regularPresent(game, sp.id) && game.readChapters[sp.id] >= 1).map((sp) => sp.id);
  const caught = Object.entries(game.fishing.caught) as [FishId, { n: number; best: number }][];
  const biggest = caught.sort((a, b) => b[1].best - a[1].best)[0]?.[0];
  const pirateWins = game.pirates.wins;
  const cookies = game.bakery.total;
  const journeys = game.journey.count;
  if (!cards.length && !biggest && !pirateWins && !cookies && !journeys) return null;
  const tilts = [-6, 4, -2, 7, -5, 3];
  const day = daySeed(new Date());
  // v1.21: Alle Stücke lassen sich antippen. Postkarten öffnen einen Gruß (mit Trinkgeld einmal am Tag), der Rest führt zur passenden Sammlung.
  const go = (m: Parameters<typeof openModal>[0]) => () => { play('page'); openModal(m); };
  return (
    <div class="traces">
      <div class="traces-left">
        {cards.map((sp, i) => {
          const label = fill(T.postcard, { name: L.species[sp].regular });
          return (
            <button key={sp} type="button" class={`trace-btn ${postcardReady(game, sp, day) ? 'fresh' : ''}`} title={label} aria-label={label} onClick={go({ kind: 'postcard', species: sp })}>
              <Postcard sp={sp} tilt={tilts[i % tilts.length]} />
            </button>
          );
        })}
      </div>
      <div class="traces-right">
        {biggest && <button type="button" class="trace-btn" title={fill(T.fish, { fish: L.v1.fishing.fish[biggest].name })} aria-label={fill(T.fish, { fish: L.v1.fishing.fish[biggest].name })} onClick={go({ kind: 'fishdex', id: biggest })}><FishPhoto fish={biggest} tilt={-4} /></button>}
        {pirateWins > 0 && <button type="button" class="trace-btn" title={fill(T.pirates, { n: pirateWins })} aria-label={fill(T.pirates, { n: pirateWins })} onClick={go({ kind: 'pirates' })}><Pennant tilt={5} /></button>}
        {cookies > 0 && <button type="button" class="trace-btn" title={fill(T.cookies, { n: cookies })} aria-label={fill(T.cookies, { n: cookies })} onClick={go({ kind: 'album', tab: 'cookies' })}><Medal tilt={-3} /></button>}
        {journeys > 0 && <button type="button" class="trace-btn" title={fill(T.journey, { n: journeys })} aria-label={fill(T.journey, { n: journeys })} onClick={go({ kind: 'journey' })}><Ticket tilt={6} /></button>}
      </div>
    </div>
  );
}

/** Abgenutzte Stellen auf dem Tresen: je mehr Tassen über die Theke gingen, desto mehr. */
export function CounterWear() {
  const cups = SPECIES.reduce((a, sp) => a + (game.cups[sp.id] ?? 0), 0);
  const n = Math.min(SCUFFS.length, Math.floor(Math.log10(cups + 1) * 1.6));
  if (n <= 0) return null;
  return (
    <svg class="wear" viewBox="0 0 800 20" preserveAspectRatio="none" aria-hidden="true">
      {SCUFFS.slice(0, n).map(([x, w], i) => <ellipse key={i} cx={x} cy={9} rx={w} ry={2.4} fill="#FFF8D6" fill-opacity={0.32} />)}
    </svg>
  );
}
const SCUFFS: [number, number][] = [[120, 26], [610, 30], [210, 14], [700, 18], [70, 12], [540, 16], [260, 22], [660, 10], [160, 9], [740, 14]];

/** Regentropfen im Fenster (nur an Regentagen). */
export function WindowRain() {
  if (!rainyDay(new Date())) return null;
  return (
    <g class="window-rain" stroke="#E6F7FA" stroke-width="2" stroke-linecap="round" opacity="0.55">
      {RAIN.map(([x, y, d], i) => <line key={i} x1={x} y1={y} x2={x - 6} y2={y + 18} style={{ animationDelay: `${d}s` }} />)}
    </g>
  );
}
/** Meteorschauer am Ladenfenster (v1.16, nur Kulisse). */
export function WindowMeteors() {
  if (!starShowerDay(new Date())) return null;
  return (
    <g class="room-meteors" aria-hidden="true">
      {[[360, 70, 0], [470, 120, -2.1], [420, 50, -4.3], [500, 180, -1.2]].map(([x, y, d], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(0.7)`}><g class="meteor" style={{ animationDelay: `${d}s` }}>
          <path d="M0 0 L-70 -30" stroke="#FFF3B0" stroke-width="3" stroke-linecap="round" opacity="0.8" /><circle r="4" fill="#FFFFFF" />
        </g></g>
      ))}
    </g>
  );
}
const RAIN: [number, number, number][] = Array.from({ length: 26 }, (_, i) => [300 + ((i * 37) % 210), 40 + ((i * 53) % 200), -((i * 0.13) % 1.1)]);
