// v1.18 Erinnerungen: Geschenke der Stammgäste, Schnappschüsse, Bilderleisten im Laden.
import { SPECIES } from '../game/data';
import { FishId } from '../game/engine';
import {
  FEST_COUNT, GIFT_COUNT, GiftKind, MEMENTOS, MementoDef, PHOTO_COUNT, SHELF_MAX, TROPHY_COUNT, festOwned, giftsOwned, hasMemento, mementoDef, photosOwned, toggleShelf, trophiesOwned,
} from '../game/mementos';
import type { InviteId } from '../game/finale';
import { Teapot } from './art';
import { game, notify } from '../store';
import { play } from '../audio';
import { CoupleArt, StammtischArt } from './bondsArt';
import { GUESTS, Critic } from './art';
import { starPath } from './stageArt';
import { Bitterblatt } from './characters';
import { FishArt } from './Fishing';
import { CookieArt } from './Bakery';
import { useL } from './hooks';
import { Trophy } from './contestArt';
import { roundTier } from '../game/contest';
import { openModal, toast } from './uistate';

const INK = '#3B2A2F';
const ln = { stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
/** Name eines eingeladenen Gastes (Stammgast oder eine der drei Sonderfiguren). */
export function inviteName(L: ReturnType<typeof useL>['L'], id: InviteId): string {
  return id === 'bitter' || id === 'kruemel' || id === 'critic' ? L.fest.names[id] : L.species[id].regular;
}
const colorOf = (m: MementoDef) => SPECIES.find((x) => x.id === m.species)?.color ?? '#C8693F';

/** Ein Geschenk als kleines Bild (Grundlinie bei y = 14). */
export function GiftArt({ kind, color, class: cls }: { kind: GiftKind; color: string; class?: string }) {
  let body;
  switch (kind) {
    case 'mug': body = (<g {...ln}><path d="M-14 -16 h24 v22 q0 8 -12 8 q-12 0 -12 -8 z" fill={color} /><path d="M10 -10 q10 0 10 7 q0 7 -10 7" fill="none" stroke-width="3" /><path d="M-10 -10 h16" stroke="#FFFFFF" opacity="0.6" /><g fill="none" stroke="#FFFFFF" stroke-width="2.5" opacity="0.8"><path d="M-6 -22 q-4 -6 0 -12" /><path d="M2 -22 q-4 -6 0 -12" /></g></g>); break;
    case 'patch': body = (<g {...ln}><circle r="18" cy="-4" fill={color} /><circle r="14" cy="-4" fill="none" stroke="#FFF8D6" stroke-dasharray="3 3" stroke-width="2" /><path d="M0 -14 l3 7 l7 1 l-5 5 l1.5 7 l-6.5 -3.5 l-6.5 3.5 l1.5 -7 l-5 -5 l7 -1 z" fill="#FFE08A" stroke-width="1.8" /></g>); break;
    case 'rocket': body = (<g {...ln}><path d="M0 -34 q12 12 10 34 h-20 q-2 -22 10 -34 z" fill="#FBF4E6" /><circle cy="-14" r="5" fill={color} /><path d="M-10 -4 l-8 10 h8 z M10 -4 l8 10 h-8 z" fill={color} /><path d="M-4 0 h8 l-2 8 h-4 z" fill="#E86A3A" stroke-width="2" /><rect x="-14" y="10" width="28" height="4" rx="2" fill="#8A5A3C" /></g>); break;
    case 'jar': body = (<g {...ln}><rect x="-14" y="-22" width="28" height="34" rx="6" fill="#E6F7FA" opacity="0.9" /><rect x="-16" y="-28" width="32" height="7" rx="3" fill={color} />{[[-6, 2, '#F2B5B0'], [5, 4, '#FFE08A'], [-2, -8, '#A99BD6'], [7, -6, '#9CC08B'], [-8, -6, '#A9D8E0']].map(([x, y, c], i) => <circle key={i} cx={x as number} cy={y as number} r="4" fill={c as string} stroke-width="1.5" />)}</g>); break;
    case 'globe': body = (<g {...ln}><circle cy="-10" r="17" fill="#DDEFF2" opacity="0.9" /><path d="M-6 -2 v-8 l6 -5 l6 5 v8 z" fill="#C8693F" stroke-width="2" /><g fill="#FFFFFF" stroke="none">{[[-10, -18], [6, -22], [10, -12], [-4, -24]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" />)}</g><path d="M-16 4 h32 l-4 10 h-24 z" fill={color} /></g>); break;
    case 'plush': { const G = GUESTS.glorbs; body = (<g><ellipse cx="0" cy="10" rx="20" ry="5" fill={color} opacity="0.6" stroke={INK} stroke-width="2" /><G x="-20" y="-34" width="40" height="46" /></g>); break; }
    case 'wreath': body = (<g {...ln}><circle cy="-8" r="15" fill="none" stroke="#6B8F4E" stroke-width="6" /><circle cy="-8" r="15" fill="none" stroke-width="1.5" />{Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <path key={i} transform={`translate(${Math.cos(a) * 15} ${-8 + Math.sin(a) * 15}) rotate(${(a * 180) / Math.PI + 90})`} d="M0 -6 q4 3 0 10 q-4 -7 0 -10 z" fill="#E86A3A" stroke-width="1.5" />; })}<path d="M-6 8 l6 -6 l6 6 l-2 6 l-4 -4 l-4 4 z" fill={color} stroke-width="2" /></g>); break;
    case 'scroll': body = (<g {...ln}><rect x="-16" y="-22" width="32" height="30" fill="#F1D9A2" /><rect x="-20" y="-26" width="40" height="7" rx="3.5" fill="#B07A4A" /><rect x="-20" y="5" width="40" height="7" rx="3.5" fill="#B07A4A" /><path d="M-10 -12 q6 4 10 -2 q4 6 10 0 M-8 -2 h6" fill="none" stroke={color} stroke-width="2" /><circle cx="6" cy="-2" r="3" fill="none" stroke="#C7413E" stroke-width="2" /></g>); break;
    case 'lantern': body = (<g {...ln}><circle cy="-6" r="20" fill="#FFE08A" opacity="0.35" stroke="none" class="mm-glow" /><path d="M-4 -30 h8 M0 -30 v4" fill="none" /><path d="M-10 -26 h20 l-2 6 h-16 z" fill={color} /><rect x="-10" y="-20" width="20" height="26" rx="5" fill="#FFE08A" /><path d="M-4 -14 q4 -6 8 0 q-2 8 -4 8 q-2 0 -4 -8 z" fill="#E86A3A" stroke-width="1.5" /><path d="M-12 6 h24 l-2 6 h-20 z" fill={color} /></g>); break;
    case 'vase': body = (<g {...ln}><path d="M0 -16 v-10" fill="none" stroke="#6B8F4E" stroke-width="3" /><path d="M0 -36 l3 6 l6 1 l-4.5 4 l1 6 l-5.5 -3 l-5.5 3 l1 -6 l-4.5 -4 l6 -1 z" fill="#FFE08A" stroke-width="1.8" /><path d="M-8 -16 h16 q-2 6 4 14 q4 14 -12 16 q-16 -2 -12 -16 q6 -8 4 -14 z" fill={color} /><path d="M-6 -2 q-2 6 0 10" fill="none" stroke="#FFFFFF" opacity="0.5" /></g>); break;
    case 'prism': body = (<g {...ln}><path d="M-6 0 L24 -6 M-6 0 L24 0 M-6 0 L24 6" stroke-width="2.5" fill="none" />{['#E86A3A', '#FFE08A', '#9CC08B', '#5B7DB8'].map((c, i) => <path key={c} d={`M-6 0 L24 ${-6 + i * 4}`} stroke={c} stroke-width="2" />)}<path d="M-14 12 L-2 -20 L10 12 Z" fill="#E6F7FA" opacity="0.85" /><path d="M-8 6 l6 -16" stroke="#FFFFFF" stroke-width="2" /><rect x="-18" y="12" width="32" height="3" rx="1.5" fill={color} /></g>); break;
    case 'crystal': body = (<g {...ln}><circle cy="-10" r="20" fill="#FFF3B0" opacity="0.35" stroke="none" class="mm-glow" /><path d="M0 -32 l10 12 v18 l-10 12 l-10 -12 v-18 z" fill="#E6F7FA" /><path d="M0 -32 v42 M-10 -20 l10 8 l10 -8" fill="none" stroke-width="1.6" /><path d="M-14 10 h28 l-3 4 h-22 z" fill={color} /></g>); break;
    case 'stone': body = (<g {...ln}><ellipse cy="2" rx="18" ry="12" fill="#9AA3B5" /><path d="M-8 -4 q4 -4 8 0" fill="none" stroke="#FFFFFF" stroke-width="2.5" opacity="0.7" /><path d="M0 8 q-6 -4 -6 -8 q0 -4 3 -4 q3 0 3 3 q0 -3 3 -3 q3 0 3 4 q0 4 -6 8 z" fill={color} stroke-width="1.6" /></g>); break;
    case 'bonsai': body = (<g {...ln}><path d="M-18 14 q0 -12 18 -12 q18 0 18 12 z" fill="#9AA3B5" /><path d="M0 2 q-4 -10 4 -18" fill="none" stroke="#8A5A3C" stroke-width="4" /><ellipse cx="6" cy="-20" rx="13" ry="8" fill="#9CC08B" /><ellipse cx="-8" cy="-12" rx="9" ry="6" fill="#B5CF8E" /><circle cx="-12" cy="8" r="2.5" fill={color} stroke="none" /></g>); break;
    case 'geode': body = (<g {...ln}><path d="M-20 10 a20 20 0 0 1 40 0 z" fill="#9AA3B5" /><path d="M-14 10 a14 14 0 0 1 28 0 z" fill="#3B3F7A" />{[[-8, 4], [0, -2], [8, 4], [-3, 8], [5, 8]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 5} l3 5 l-3 5 l-3 -5 z`} fill={i % 2 ? '#A99BD6' : '#E6F7FA'} stroke-width="1.2" />)}<rect x="-22" y="10" width="44" height="4" rx="2" fill={color} /></g>); break;
    case 'shell': body = (<g {...ln}><path d="M0 12 L-18 -6 q18 -26 36 0 Z" fill="#F2B5B0" /><path d="M0 12 L-10 -14 M0 12 L0 -18 M0 12 L10 -14" fill="none" stroke-width="1.8" /><path d="M-6 12 h12 l-2 4 h-8 z" fill={color} stroke-width="2" /></g>); break;
    case 'inkwell': body = (<g {...ln}><path d="M-12 14 v-14 q0 -8 6 -10 v-4 h12 v4 q6 2 6 10 v14 z" fill={color} /><rect x="-7" y="-18" width="14" height="5" rx="2" fill="#3B3F5C" /><path d="M4 -16 q10 -16 18 -22 q-2 10 -14 22" fill="#FBF4E6" stroke-width="2" /><path d="M-6 4 h12" stroke="#FFFFFF" opacity="0.5" /></g>); break;
    // v1.20: Geschenke zum Großen Fest
    case 'festFrame': body = (<g {...ln}><rect x="-18" y="-30" width="36" height="42" rx="3" fill="#B07A4A" /><rect x="-13" y="-25" width="26" height="28" fill="#DDEFF2" /><path d="M-13 -2 h26 v5 h-26 z" fill="#8A5A3C" stroke-width="1.5" /><circle cx="-4" cy="-14" r="4" fill="#F2B5B0" stroke-width="1.5" /><path d="M-8 -6 q4 -4 8 0" fill="none" stroke-width="1.5" /><circle cx="6" cy="-12" r="3" fill="#E86A3A" stroke-width="1.5" /><path d="M-6 8 h12" stroke="#FFE08A" stroke-width="2" /></g>); break;
    case 'jellyLamp': body = (<g {...ln}><circle cy="-10" r="20" fill="#9CE0C0" opacity="0.35" stroke="none" class="mm-glow" /><path d="M0 -34 v6" fill="none" /><path d="M-14 -12 q0 -16 14 -16 q14 0 14 16 q0 14 -14 18 q-14 -4 -14 -18 z" fill="#7FD3AE" /><path d="M-8 -16 q2 -6 8 -6" fill="none" stroke="#FFFFFF" opacity="0.7" /><circle cx="-4" cy="-8" r="2" fill={INK} stroke="none" /><circle cx="5" cy="-8" r="2" fill={INK} stroke="none" /><path d="M-3 -2 q3 3 6 0" fill="none" stroke-width="1.8" /><path d="M-6 6 q2 6 0 8 M6 6 q-2 6 0 8" fill="none" stroke-width="1.8" /></g>); break;
    case 'emberBell': body = (<g {...ln}><path d="M0 -32 v5" fill="none" /><path d="M-14 4 q0 -30 14 -30 q14 0 14 30 z" fill="#E9A23B" /><path d="M-18 4 h36 v4 h-36 z" fill="#C8693F" /><circle cy="12" r="4" fill="#E86A3A" /><path d="M-6 -16 q2 -6 6 -6" fill="none" stroke="#FFF3B0" stroke-width="2" /><path d="M-4 -6 q4 -6 8 0 q-2 6 -4 6 q-2 0 -4 -6 z" fill="#E86A3A" stroke-width="1.4" /></g>); break;
    case 'garland': body = (<g {...ln}><path d="M-26 -24 q26 22 52 0" fill="none" stroke-width="2" />{[[-18, -15, '#FFE08A'], [-8, -9, '#F2B5B0'], [2, -8, '#A9D8E0'], [12, -11, '#9CC08B'], [21, -17, '#A99BD6']].map(([x, y, c], i) => <g key={i}><circle cx={x as number} cy={(y as number) + 6} r="7" fill={c as string} opacity="0.35" stroke="none" class="mm-glow" /><path d={`M${x} ${(y as number) + 1} q-4 4 0 9 q4 -5 0 -9 z`} fill={c as string} stroke-width="1.5" /></g>)}<rect x="-12" y="8" width="24" height="5" rx="2.5" fill={color} /></g>); break;
    case 'druse': body = (<g {...ln}><path d="M-20 12 q-2 -14 8 -18 l20 -2 q12 6 12 20 z" fill="#8A8F9E" />{[[-10, 4, -24, '#C9B8F2'], [-2, 2, -30, '#E6F7FA'], [6, 4, -22, '#A99BD6'], [12, 6, -14, '#E6F7FA']].map(([x, y, h, c], i) => <path key={i} d={`M${(x as number) - 4} ${y} L${x} ${(y as number) + (h as number)} L${(x as number) + 4} ${y} Z`} fill={c as string} stroke-width="1.6" />)}<path d="M-2 -20 l1 -6" stroke="#FFFFFF" stroke-width="1.5" /></g>); break;
    case 'mobile': body = (<g {...ln}><path d="M0 -36 v8 M-20 -28 h40" fill="none" stroke-width="2" /><path d="M-20 -28 v8 M20 -28 v12 M-6 -28 v18 M8 -28 v6" fill="none" stroke-width="1.4" />{[[-20, -18, '#FFE08A'], [20, -14, '#A9D8E0'], [8, -20, '#F2B5B0']].map(([x, y, c], i) => <path key={i} d={`M${x} ${(y as number) - 4} l1.5 3 l3.5 .5 l-2.5 2.5 l.6 3.5 l-3.1 -1.7 l-3.1 1.7 l.6 -3.5 l-2.5 -2.5 l3.5 -.5 z`} fill={c as string} stroke-width="1.2" />)}<g transform="translate(-6 -2)"><path d="M-9 0 q0 -10 9 -10 q9 0 9 10 z" fill="#5B7DB8" />{[-7, -3, 1, 5].map((x) => <path key={x} d={`M${x} 0 q-1 6 1 9`} fill="none" stroke-width="1.6" />)}<circle cx="-3" cy="-4" r="1.4" fill={INK} stroke="none" /><circle cx="3" cy="-4" r="1.4" fill={INK} stroke="none" /></g></g>); break;
    case 'wheelClock': body = (<g {...ln}>{Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <path key={i} d={`M${Math.cos(a) * 14} ${-8 + Math.sin(a) * 14} L${Math.cos(a) * 22} ${-8 + Math.sin(a) * 22}`} stroke="#8A5A3C" stroke-width="4" />; })}<circle cy="-8" r="15" fill="#B07A4A" /><circle cy="-8" r="11" fill="#FBF4E6" stroke-width="1.8" /><path d="M0 -8 v-7 M0 -8 l5 3" fill="none" stroke-width="2" /><circle cy="-8" r="1.5" fill={INK} stroke="none" /></g>); break;
    case 'cinnamonJar': body = (<g {...ln}><rect x="-13" y="-22" width="26" height="34" rx="6" fill="#F6EBDD" opacity="0.95" /><rect x="-13" y="-2" width="26" height="14" rx="5" fill="#B5652F" stroke="none" /><rect x="-13" y="-22" width="26" height="34" rx="6" fill="none" /><rect x="-15" y="-28" width="30" height="7" rx="3" fill="#C7413E" /><rect x="-9" y="-16" width="18" height="9" rx="2" fill="#FFF8D6" stroke-width="1.5" /><path d="M-6 -12 h12" stroke="#B5652F" stroke-width="1.6" /><circle cx="18" cy="10" r="2.5" fill="#C9894A" stroke-width="1.2" /><circle cx="22" cy="6" r="1.8" fill="#C9894A" stroke-width="1.2" /></g>); break;
    case 'goldCup': body = (<g {...ln}><circle cy="-12" r="20" fill="#FFE08A" opacity="0.35" stroke="none" class="mm-glow" /><path d="M-14 -26 h28 q0 22 -14 24 q-14 -2 -14 -24 z" fill="#E9B949" /><path d="M14 -22 q10 0 8 8 q-2 6 -10 6 M-14 -22 q-10 0 -8 8 q2 6 10 6" fill="none" stroke-width="2.5" /><path d="M-3 -2 h6 v8 h-6 z" fill="#E9B949" stroke-width="2" /><rect x="-12" y="6" width="24" height="7" rx="2" fill="#8A5A3C" /><path d="M-8 -20 q2 8 6 12" fill="none" stroke="#FFF3B0" stroke-width="2" /><path d="M0 -20 l2 4 l4 .5 l-3 3 l.8 4 l-3.8 -2 l-3.8 2 l.8 -4 l-3 -3 l4 -.5 z" fill="#FFF3B0" stroke-width="1.2" /></g>); break;
    case 'kite': body = (<g {...ln}><path d="M0 -34 L14 -16 L0 4 L-14 -16 Z" fill={color} /><path d="M0 -34 V4 M-14 -16 H14" fill="none" stroke-width="1.6" /><path d="M0 4 q-6 6 0 10 q6 4 0 8" fill="none" stroke-width="1.8" />{[0, 1].map((i) => <path key={i} d={`M-4 ${8 + i * 8} l4 2 l-4 2`} fill="#FFE08A" stroke-width="1.5" />)}</g>); break;
    // v1.20 Ferne Gäste
    case 'cocoon': body = (<g {...ln}><path d="M0 -34 v6" fill="none" /><ellipse cy="-8" rx="13" ry="20" fill="#FBF4E6" /><path d="M-12 -16 q12 6 24 0 M-13 -6 q13 6 26 0 M-11 4 q11 6 22 0" fill="none" stroke-width="1.8" /><path d="M-16 14 h32" stroke={color} stroke-width="4" /></g>); break;
    case 'mothlamp': body = (<g {...ln}><circle cy="-8" r="20" fill="#FFE08A" opacity="0.35" stroke="none" class="mm-glow" /><path d="M-6 -32 q6 -6 12 0" fill="none" /><rect x="-11" y="-28" width="22" height="30" rx="8" fill="#FFE08A" /><path d="M-12 -28 h24 M-12 2 h24" stroke-width="3" /><path d="M-4 -14 q4 -6 8 0 q-2 8 -4 8 q-2 0 -4 -8 z" fill="#E86A3A" stroke-width="1.5" /><path d="M-14 10 h28 l-3 4 h-22 z" fill={color} /></g>); break;
    case 'fogbell': body = (<g {...ln}><path d="M0 -34 v6" fill="none" /><path d="M-14 4 q0 -30 14 -30 q14 0 14 30 h4 v5 h-36 v-5 z" fill="#E9C46A" /><circle cy="12" r="4" fill={color} /><g fill="#F4FBF6" stroke-width="2"><circle cx="-18" cy="-6" r="5" /><circle cx="18" cy="-12" r="4" /></g></g>); break;
    case 'thawcube': body = (<g {...ln}><path d="M-14 -22 l14 -6 l14 6 v24 l-14 8 l-14 -8 z" fill="#DDEFF2" opacity="0.95" /><path d="M-14 -22 l14 8 l14 -8 M0 -14 v24" fill="none" stroke-width="1.8" /><path d="M-6 -2 l4 -6" stroke="#FFFFFF" stroke-width="2.5" /><path d="M8 10 q2 4 0 6 q-2 -2 0 -6 z" fill="#A9D8E0" stroke-width="1.5" /><rect x="-16" y="12" width="32" height="3" rx="1.5" fill={color} /></g>); break;
    case 'hotbottle': body = (<g {...ln}><rect x="-6" y="-30" width="12" height="7" rx="2" fill="#C8693F" /><path d="M-14 -22 h28 q4 0 4 6 v24 q0 8 -8 8 h-20 q-8 0 -8 -8 v-24 q0 -6 4 -6 z" fill={color} /><path d="M-12 -12 h24 M-12 -4 h24 M-12 4 h24" stroke="#FFFFFF" stroke-dasharray="3 3" stroke-width="2" opacity="0.8" /></g>); break;
    case 'alarmclock': body = (<g {...ln}><circle cx="-14" cy="-26" r="6" fill="#E9A23B" /><circle cx="14" cy="-26" r="6" fill="#E9A23B" /><circle cy="-8" r="17" fill={color} /><circle cy="-8" r="12" fill="#FBF4E6" stroke-width="2" /><path d="M0 -8 v-8 M0 -8 l6 3" fill="none" stroke-width="2.5" /><path d="M-12 8 l-5 6 M12 8 l5 6" fill="none" /></g>); break;
    case 'sparkler': body = (<g {...ln}><path d="M0 14 v-28" stroke="#8A8A8A" stroke-width="3" />{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * Math.PI * 2; return <path key={i} d={`M${Math.cos(a) * 5} ${-20 + Math.sin(a) * 5} L${Math.cos(a) * 13} ${-20 + Math.sin(a) * 13}`} stroke={i % 2 ? '#FFE08A' : '#E86A3A'} stroke-width="2.5" />; })}<circle cy="-20" r="4" fill="#FFF3B0" stroke-width="2" /><rect x="-10" y="10" width="20" height="5" rx="2" fill={color} /></g>); break;
    case 'glassflake': body = (<g {...ln}><g stroke="#A9D8E0" stroke-width="3">{[0, 60, 120].map((r) => <path key={r} transform={`rotate(${r} 0 -10)`} d="M0 -30 V10 M-5 -24 l5 5 l5 -5 M-5 4 l5 -5 l5 5" fill="none" />)}</g><g stroke-width="1.4" fill="none">{[0, 60, 120].map((r) => <path key={r} transform={`rotate(${r} 0 -10)`} d="M0 -30 V10" />)}</g><rect x="-12" y="12" width="24" height="3" rx="1.5" fill={color} /></g>); break;
    case 'firework': body = (<g {...ln}><rect x="-12" y="-20" width="24" height="32" rx="6" fill="#2E2440" opacity="0.9" /><rect x="-14" y="-26" width="28" height="7" rx="3" fill={color} />{[[-5, -8, '#FFE08A'], [5, -2, '#F2B5B0'], [-2, 4, '#9CC08B'], [6, -12, '#A9D8E0']].map(([x, y, c], i) => <path key={i} d={starPath(x as number, y as number, 3.5)} fill={c as string} stroke-width="1.2" />)}</g>); break;
    case 'musicbox': body = (<g {...ln}><rect x="-18" y="-10" width="36" height="22" rx="3" fill={color} /><path d="M-18 -10 l6 -12 h24 l6 12 z" fill="#E9C46A" /><circle cx="22" cy="0" r="3" fill="#8A8A8A" stroke-width="2" /><path d="M-6 2 h12" stroke="#FFFFFF" opacity="0.6" /><g fill={INK} stroke="none"><ellipse cx="-4" cy="-30" rx="3.5" ry="2.6" /><path d="M-1 -31 v-8" stroke={INK} stroke-width="2" /></g></g>); break;
    case 'tuningfork': body = (<g {...ln}><path d="M-6 -32 v18 q0 8 6 8 q6 0 6 -8 v-18" fill="none" stroke="#B5B5C0" stroke-width="5" /><path d="M-6 -32 v18 q0 8 6 8 q6 0 6 -8 v-18" fill="none" stroke-width="1.5" /><path d="M0 -6 v16" stroke="#B5B5C0" stroke-width="4" /><path d="M-14 -24 q-4 6 0 12 M14 -24 q4 6 0 12" fill="none" stroke-width="2" opacity="0.7" /><rect x="-12" y="10" width="24" height="5" rx="2" fill={color} /></g>); break;
    case 'songshell': body = (<g {...ln}><path d="M-18 8 q-2 -26 18 -34 q20 8 18 34 q-18 8 -36 0 z" fill="#F7E3EE" /><path d="M0 -26 q-6 16 -10 32 M0 -26 v34 M0 -26 q6 16 10 32" fill="none" stroke-width="1.6" /><rect x="-14" y="10" width="28" height="4" rx="2" fill={color} /><g fill={INK} stroke="none"><ellipse cx="20" cy="-22" rx="3" ry="2.3" /></g><path d="M22.5 -23 v-8" stroke={INK} stroke-width="2" /></g>); break;
  }
  return <svg class={cls} viewBox="-30 -40 60 56" aria-hidden="true">{body}</svg>;
}

/** Das Bild in einem Schnappschuss. */
function PhotoScene({ m }: { m: MementoDef }) {
  if (m.species) { const G = GUESTS[m.species]; return <G class="mm-photo-art" />; }
  const caught = Object.keys(game.fishing.caught)[0] as FishId | undefined;
  switch (m.photo) {
    case 'fish': return <FishArt id={caught ?? 'teabag'} class="mm-photo-art" />;
    case 'cookie': return <CookieArt dough="butter" shape="star" p={0.85} class="mm-photo-art" />;
    case 'critic': return <Critic mood="happy" class="mm-photo-art" />;
    case 'pirates': return <Bitterblatt mood="soft" class="mm-photo-art" />;
    case 'journey': return <GiftArt kind="rocket" color="#A99BD6" class="mm-photo-art" />;
    case 'group': {
      const A = GUESTS.crew, B = GUESTS.glorbs, C = GUESTS.lumids;
      return (
        <svg class="mm-photo-art" viewBox="0 0 200 230" aria-hidden="true">
          <B x="-14" y="70" width="110" height="126" /><C x="104" y="66" width="110" height="126" /><A x="44" y="40" width="112" height="130" />
        </svg>
      );
    }
    case 'wedding': return <CoupleArt class="mm-photo-art" wedding />;
    case 'stammtisch': return <StammtischArt class="mm-photo-art" />;
    case 'festival': return <Teapot look={game.teapot} class="mm-photo-art" />;
    default: return <GiftArt kind="vase" color="#9CC08B" class="mm-photo-art" />;
  }
}

const PHOTO_BG: Record<string, string> = { garden: '#DDF3EC', fish: '#DFE6F7', cookie: '#FFF4CF', critic: '#F3E3D3', pirates: '#2E2440', journey: '#232650', group: '#F9E1DE', wedding: '#FBE3EC', stammtisch: '#FFF4CF', festival: '#FCE3C8' };

export function MementoArt({ id, tilt = 0 }: { id: string; tilt?: number }) {
  const m = mementoDef(id);
  if (!m) return null;
  if (m.kind === 'trophy') return <span class="mm-gift mm-trophy" style={{ transform: `rotate(${tilt * 0.3}deg)` }}><Trophy tier={roundTier(game, m.round!)} round={m.round} /></span>;
  if (m.kind === 'gift') return <span class="mm-gift" style={{ transform: `rotate(${tilt * 0.4}deg)` }}><GiftArt kind={m.gift!} color={colorOf(m)} /></span>;
  const bg = m.species ? SPECIES.find((x) => x.id === m.species)!.tint : PHOTO_BG[m.photo!] ?? '#FBF4E6';
  return (
    <span class="mm-polaroid" style={{ transform: `rotate(${tilt}deg)` }}>
      <span class="mm-pic" style={{ background: bg }}><PhotoScene m={m} /></span>
    </span>
  );
}

function useMementoText() {
  const { L, fill } = useL();
  const T = L.memories;
  const F = L.fest;
  const giftText = (m: MementoDef) => (m.fest ? F.gifts[m.gift as keyof typeof F.gifts] : T.giftNames[m.gift as keyof typeof T.giftNames]);
  const name = (m: MementoDef) => m.kind === 'trophy' ? `${L.contest.rounds[m.round!].name} · ${fill(L.contest.tierPokal, { tier: L.contest.tiers[Math.max(1, roundTier(game, m.round!)) - 1] })}` : (m.fest === 'photo' ? F.photoName : m.kind === 'gift' ? giftText(m).name : T.photoNames[m.photo as keyof typeof T.photoNames]);
  const desc = (m: MementoDef) => (m.kind === 'gift' ? giftText(m).desc : '');
  const hint = (m: MementoDef) => {
    if (m.kind === 'trophy') return fill(L.contest.cardNext, { name: L.contest.rounds[m.round!].name });
    if (m.fest === 'photo') return F.photoHint;
    if (m.fest) return fill(F.giftHint, { name: inviteName(L, m.fest) });
    if (m.kind === 'gift') return fill(T.giftHint, { n: Number(m.id.split(':')[2]) + 1, name: L.species[m.species!].regular });
    return m.species ? T.photoHints.arrive : T.photoHints[m.photo as keyof typeof T.photoHints];
  };
  return { T, name, desc, hint };
}

/** Zwei Bilderleisten an der Ladenwand mit den aufgestellten Stücken. */
export function MementoLedges() {
  const { T, name } = useMementoText();
  const shelf = (game.album.shelf ?? []).filter((id) => mementoDef(id));
  if (!shelf.length) return null;
  const half = Math.ceil(shelf.length / 2);
  const tilts = [-5, 4, -2, 6, -4, 3];
  const ledge = (ids: string[], side: 'l' | 'r') => ids.length > 0 && (
    <div class={`mm-ledge ${side}`}>
      <div class="mm-items">
        {ids.map((id, i) => (
          <button key={id} type="button" class="mm-item" title={name(mementoDef(id)!)} aria-label={name(mementoDef(id)!)}
            onClick={() => { play('page'); openModal({ kind: 'album', tab: 'memories' }); }}>
            <MementoArt id={id} tilt={tilts[(i + (side === 'r' ? 3 : 0)) % tilts.length]} />
          </button>
        ))}
      </div>
      <span class="mm-board" aria-hidden="true" title={T.ledgeHint} />
    </div>
  );
  return <>{ledge(shelf.slice(0, half), 'l')}{ledge(shelf.slice(half), 'r')}</>;
}

/** Album-Reiter „Erinnerungen“. */
export function MementoAlbum() {
  const { T, name, desc, hint } = useMementoText();
  const { L, fill } = useL();
  const shelf = game.album.shelf ?? [];
  const toggle = (id: string) => {
    if (!toggleShelf(game, id)) { toast(T.full, 'info', 'mm-full'); return; }
    play('page');
    notify();
  };
  const list = (kind: 'gift' | 'photo' | 'trophy' | 'fest') => (
    <ul class="album-grid mm-grid">
      {MEMENTOS.filter((m) => (kind === 'fest' ? !!m.fest : m.kind === kind && !m.fest)).map((m) => {
        const got = hasMemento(game, m.id);
        const on = shelf.includes(m.id);
        return (
          <li key={m.id} class={`album-item card mm-card ${got ? '' : 'unknown'} ${on ? 'on' : ''}`}>
            <span class={got ? '' : 'ghosted'}><MementoArt id={m.id} /></span>
            <strong>{got ? name(m) : T.unknown}</strong>
            {got ? (<>
              {desc(m) && <span class="small-text muted">{desc(m)}</span>}
              <button type="button" class={`btn small ${on ? '' : 'ghost'}`} aria-pressed={on} onClick={() => toggle(m.id)}>{on ? T.remove : T.place}</button>
            </>) : <span class="small-text muted">{hint(m)}</span>}
          </li>
        );
      })}
    </ul>
  );
  return (
    <div class="mm-album">
      <p class="muted">{fill(T.intro, { n: SHELF_MAX })} <strong>{fill(T.shelf, { n: shelf.length, max: SHELF_MAX })}</strong></p>
      <h3 class="mm-head">{T.gifts} <small>{giftsOwned(game)}/{GIFT_COUNT}</small></h3>
      {list('gift')}
      <h3 class="mm-head">{T.photos} <small>{photosOwned(game)}/{PHOTO_COUNT}</small></h3>
      {list('photo')}
      {trophiesOwned(game) > 0 && (<>
        <h3 class="mm-head">{L.contest.title} <small>{trophiesOwned(game)}/{TROPHY_COUNT}</small></h3>
        {list('trophy')}
      </>)}
      {(game.grand.opened || festOwned(game) > 0) && (<>
        <h3 class="mm-head">{L.fest.title} <small>{festOwned(game)}/{FEST_COUNT}</small></h3>
        {list('fest')}
      </>)}
    </div>
  );
}

/** Hinweis bei einem neuen Stück. */
export function mementoToast(id: string, L: ReturnType<typeof useL>['L'], fill: ReturnType<typeof useL>['fill']): void {
  const m = mementoDef(id);
  if (!m) return;
  const T = L.memories;
  if (m.fest === 'photo') toast(fill(T.newPhoto, { photo: L.fest.photoName }), 'good');
  else if (m.fest) toast(fill(T.newGift, { name: inviteName(L, m.fest), gift: L.fest.gifts[m.gift as keyof typeof L.fest.gifts].name }), 'good');
  else if (m.kind === 'gift') toast(fill(T.newGift, { name: L.species[m.species!].regular, gift: T.giftNames[m.gift as keyof typeof T.giftNames].name }), 'good');
  else toast(fill(T.newPhoto, { photo: T.photoNames[m.photo as keyof typeof T.photoNames] }), 'good');
}
