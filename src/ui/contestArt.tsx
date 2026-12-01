// v1.20 Teepokal: Silvio Samowar, sein Dampfwölkchen Puff, Pokale und Punktekarten im Tusche-&-Tee-Stil.
import type { JSX } from 'preact';

const INK = '#3B2A2F';
const ink = { stroke: INK, 'stroke-width': 3.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
type SvgProps = JSX.SVGAttributes<SVGSVGElement>;
export type SilvioMood = 'proud' | 'happy' | 'sad' | 'nervous';

/** Silvio Samowar: ein lebendiger Samowar aus Silber, mit Dampfschnurrbart, Zuckerglas-Monokel und selbst verliehener Medaille. */
export function Silvio({ mood = 'proud', ...props }: SvgProps & { mood?: SilvioMood }) {
  const eyesClosed = mood === 'proud';
  return (
    <svg viewBox="0 0 120 160" aria-hidden="true" {...props}>
      <g {...ink}>
        {/* Dampf aus dem Schornstein */}
        <g class="sv-steam" fill="none" stroke="#FFFFFF" stroke-width="4" opacity="0.9">
          <path d="M60 16 q-8 -6 0 -12" /><path d="M68 18 q8 -8 2 -14" />
        </g>
        <g fill="none" stroke={INK} stroke-width="1.6" opacity="0.6"><path d="M60 16 q-8 -6 0 -12" /><path d="M68 18 q8 -8 2 -14" /></g>
        {/* Schornstein und Krone */}
        <rect x="56" y="16" width="12" height="12" rx="2" fill="#AEB6C4" />
        <path d="M42 34 q20 -12 40 0 z" fill="#E9A23B" />
        {/* Henkel */}
        <path d="M24 60 q-14 0 -14 14 q0 10 10 12" fill="none" stroke-width="5" />
        <path d="M96 60 q14 0 14 14 q0 10 -10 12" fill="none" stroke-width="5" />
        {/* Körper (Urne) */}
        <path d="M36 34 h48 q16 10 16 40 q0 30 -22 38 h-36 q-22 -8 -22 -38 q0 -30 16 -40 z" fill="#C9CED6" />
        <path d="M30 70 q30 8 60 0" fill="none" stroke="#9AA3B5" stroke-width="3" />
        <path d="M34 50 q4 -8 12 -10" fill="none" stroke="#FFFFFF" stroke-width="4" />
        {/* Hahn */}
        <path d="M60 100 v8 h-10 v6" fill="none" stroke-width="3" />
        <circle cx="60" cy="98" r="3" fill="#E9A23B" stroke-width="2" />
        {/* Fuß */}
        <path d="M40 112 h40 l6 14 h-52 z" fill="#AEB6C4" />
        <path d="M34 126 h52 v6 h-52 z" fill="#9AA3B5" />
        <ellipse cx="38" cy="136" rx="6" ry="4" fill={INK} /><ellipse cx="82" cy="136" rx="6" ry="4" fill={INK} />
        {/* Gesicht */}
        {eyesClosed
          ? <path d="M44 60 q5 -5 10 0 M66 60 q5 -5 10 0" fill="none" stroke-width="3" />
          : mood === 'sad'
            ? <><path d="M44 56 l9 3 M76 56 l-9 3" fill="none" stroke-width="2.5" /><circle cx="49" cy="63" r="3.6" fill={INK} stroke="none" /><circle cx="71" cy="63" r="3.6" fill={INK} stroke="none" /></>
            : <><circle cx="49" cy="61" r="3.8" fill={INK} stroke="none" /><circle cx="71" cy="61" r="3.8" fill={INK} stroke="none" /></>}
        {/* Monokel aus Zuckerglas */}
        <circle cx="71" cy="61" r="9" fill="#FFF3B0" fill-opacity="0.35" stroke="#E9A23B" stroke-width="2.6" />
        <path d="M79 66 q6 10 2 20" fill="none" stroke="#E9A23B" stroke-width="1.6" stroke-dasharray="2 3" />
        {/* Dampfschnurrbart */}
        <path d="M60 74 q-6 -4 -14 0 q-8 4 -12 -2 q4 8 14 6 q8 -2 12 -4 z" fill="#FFFFFF" stroke-width="2.4" />
        <path d="M60 74 q6 -4 14 0 q8 4 12 -2 q-4 8 -14 6 q-8 -2 -12 -4 z" fill="#FFFFFF" stroke-width="2.4" />
        {mood === 'happy' && <path d="M52 82 q8 7 16 0" fill="none" stroke-width="3" />}
        {mood === 'sad' && <path d="M52 86 q8 -5 16 0" fill="none" stroke-width="3" />}
        {mood === 'nervous' && <path d="M52 84 q4 -3 8 0 q4 3 8 0" fill="none" stroke-width="2.6" />}
        {mood === 'proud' && <path d="M54 83 q6 3 12 -1" fill="none" stroke-width="2.6" />}
        <circle cx="40" cy="70" r="3" fill="#F2B5B0" stroke="none" opacity="0.8" /><circle cx="80" cy="70" r="3" fill="#F2B5B0" stroke="none" opacity="0.8" />
        {/* Selbst verliehene Medaille */}
        <path d="M48 88 l6 12 M60 88 l-6 12" fill="none" stroke="#C7413E" stroke-width="3" />
        <circle cx="54" cy="104" r="6" fill="#F2C14E" stroke-width="2.4" />
        {mood === 'nervous' && <path d="M90 44 q3 6 0 8 q-3 -2 0 -8 z" fill="#A9D8E0" stroke-width="1.6" />}
      </g>
    </svg>
  );
}

/** Puff: Silvios Dampfwölkchen-Assistent. */
export function Puff({ cold, ...props }: SvgProps & { cold?: boolean }) {
  return (
    <svg viewBox="0 0 80 64" aria-hidden="true" {...props}>
      <g {...ink} stroke-width="3">
        <path d="M18 50 q-14 0 -14 -12 q0 -12 14 -12 q2 -16 18 -16 q12 0 16 10 q16 -2 18 12 q8 2 8 9 q0 9 -12 9 z" fill={cold ? '#E6F7FA' : '#FFFFFF'} />
        <circle cx="32" cy="34" r="3" fill={INK} stroke="none" /><circle cx="48" cy="34" r="3" fill={INK} stroke="none" />
        <path d="M36 40 q4 4 8 0" fill="none" stroke-width="2.4" />
        <circle cx="26" cy="40" r="3" fill="#F2B5B0" stroke="none" /><circle cx="54" cy="40" r="3" fill="#F2B5B0" stroke="none" />
        {cold && <g stroke="#5B7DB8" stroke-width="2"><path d="M14 58 l4 4 M18 58 l-4 4 M62 58 l4 4 M66 58 l-4 4" /></g>}
      </g>
    </svg>
  );
}

export const TIER_COLORS = ['#D9D2C5', '#C98B4F', '#C9CED6', '#F2C14E'];
const TIER_SHADE = ['#B8AE9E', '#9C6534', '#9AA3B5', '#C9922A'];

/** Pokal: 0 = noch nicht gewonnen (Umriss), 1 Bronze, 2 Silber, 3 Gold. Grundlinie unten. */
export function Trophy({ tier, round, ...props }: SvgProps & { tier: number; round?: number }) {
  const c = TIER_COLORS[tier] ?? TIER_COLORS[0];
  const d = TIER_SHADE[tier] ?? TIER_SHADE[0];
  return (
    <svg viewBox="0 0 64 72" aria-hidden="true" {...props}>
      <g {...ink} stroke-width="3" opacity={tier ? 1 : 0.55}>
        <path d="M18 14 q-12 0 -12 10 q0 12 16 14" fill="none" stroke-width="4" />
        <path d="M46 14 q12 0 12 10 q0 12 -16 14" fill="none" stroke-width="4" />
        <path d="M16 8 h32 v14 q0 18 -16 18 q-16 0 -16 -18 z" fill={c} />
        <path d="M22 14 q0 12 6 18" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.7" />
        <path d="M26 40 h12 l2 10 h-16 z" fill={d} />
        <rect x="16" y="50" width="32" height="12" rx="2" fill="#8A5A3C" />
        <rect x="22" y="53" width="20" height="6" rx="1" fill={tier ? '#FFF3B0' : '#E6D5BC'} stroke-width="1.6" />
        {tier > 0 && <path d="M32 14 l2.4 5 l5.4 .8 l-3.9 3.8 l.9 5.4 l-4.8 -2.6 l-4.8 2.6 l.9 -5.4 l-3.9 -3.8 l5.4 -.8 z" fill="#FFFFFF" stroke-width="1.6" />}
        {round !== undefined && <text x="32" y="58.5" text-anchor="middle" font-size="6" font-weight="800" fill={INK} stroke="none">{round + 1}</text>}
      </g>
    </svg>
  );
}

/** Kleiner Pokal-Knopf für Aktivitäten und Menüs. */
export function CupIcon(props: SvgProps) {
  return <Trophy tier={3} {...props} />;
}
