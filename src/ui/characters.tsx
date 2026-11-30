// Figuren der Hauptgeschichte, die keine Gäste-Spezies sind: Käpt'n Bitterblatt und Opa Oolong.
// Gleicher Stil wie die Gäste in art.tsx: dicke Tuschelinie, flache Farben, viewBox 200×230.
import type { JSX } from 'preact';

const INK = '#3B2A2F';
const ink = { stroke: INK, 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
type SvgProps = JSX.SVGAttributes<SVGSVGElement> & { mood?: 'grim' | 'soft' };

/** Käpt'n Bitterblatt: Kapitänin der Schwarzen Kanne. `mood="soft"` nach der Versöhnung. */
export function Bitterblatt({ mood = 'grim', ...props }: SvgProps) {
  const soft = mood === 'soft';
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        {/* Mantel mit Kragen und Knöpfen */}
        <path d="M46 228 Q46 156 100 152 Q154 156 154 228 Z" fill="#2F4B4F" />
        <path d="M70 158 L100 196 L130 158 L118 154 L100 176 L82 154 Z" fill="#8E1F2A" />
        <circle cx="76" cy="196" r="4.5" fill="#E9A23B" stroke-width="3" />
        <circle cx="124" cy="196" r="4.5" fill="#E9A23B" stroke-width="3" />
        <circle cx="76" cy="214" r="4.5" fill="#E9A23B" stroke-width="3" />
        <circle cx="124" cy="214" r="4.5" fill="#E9A23B" stroke-width="3" />
        {/* Haare hinten */}
        <path d="M52 104 Q46 150 62 166 Q66 140 70 120 Z" fill="#9C2F2A" />
        <path d="M148 104 Q154 150 138 166 Q134 140 130 120 Z" fill="#9C2F2A" />
        {/* Gesicht */}
        <circle cx="100" cy="108" r="45" fill="#E7B78F" />
        <path d="M58 98 Q66 70 100 68 Q134 70 142 98 Q126 84 100 86 Q76 86 58 98 Z" fill="#9C2F2A" />
        {/* Augenklappe */}
        <path d="M58 92 L142 116" fill="none" stroke-width="4" />
        <ellipse cx="117" cy="111" rx="11" ry="9" fill={INK} stroke-width="3" />
        {/* Auge, Braue, Narbe */}
        <path d={soft ? 'M74 98 Q82 94 90 98' : 'M73 94 L92 101'} fill="none" stroke-width="4" />
        <g class="face-rest">
          <circle cx="83" cy="110" r="5" fill={INK} stroke="none" />
          {soft
            ? <path d="M88 128 Q100 138 112 128" fill="none" stroke-width="4" />
            : <path d="M88 130 Q100 124 114 129" fill="none" stroke-width="4" />}
        </g>
        <g class="face-sip">
          <path d="M76 110 q7 6 14 0" fill="none" stroke-width="4" />
          <ellipse cx="100" cy="130" rx="4" ry="5" fill={INK} stroke="none" />
        </g>
        <path d="M70 118 l8 10" fill="none" stroke="#B0705A" stroke-width="3" />
        {soft && <ellipse cx="74" cy="124" rx="8" ry="4.5" fill="#F2B5B0" stroke="none" />}
        {/* Dreispitz mit Teekannen-Wappen und Teeblatt */}
        <path d="M34 72 Q60 40 100 38 Q140 40 166 72 Q140 62 100 64 Q60 62 34 72 Z" fill="#1C1420" />
        <path d="M54 66 Q64 20 100 18 Q136 20 146 66 Q120 58 100 58 Q80 58 54 66 Z" fill="#1C1420" />
        <path d="M60 62 Q100 50 140 62" fill="none" stroke="#E9A23B" stroke-width="3" />
        <g transform="translate(100 40)">
          <path d="M-9 0 q0 -9 9 -9 q9 0 9 9 v4 h-18 z" fill="#E8E2D6" stroke-width="2.5" />
          <path d="M9 -2 q6 -2 7 -7" fill="none" stroke="#E8E2D6" stroke-width="2.5" />
          <circle cx="-3" cy="-2" r="1.6" fill={INK} stroke="none" /><circle cx="3" cy="-2" r="1.6" fill={INK} stroke="none" />
        </g>
        <path d="M134 34 q16 -10 20 6 q-12 8 -20 -6 z" fill="#6B7F5A" stroke-width="3" />
        <path d="M136 34 l14 4" fill="none" stroke-width="2" />
        {/* Ohrring: kleine Tasse */}
        <path d="M54 118 v6 h8 v-6 z" fill="#E9A23B" stroke-width="2.5" />
      </g>
    </svg>
  );
}

/** Opa Oolong, wie er auf dem alten Foto im Rezeptbuch aussieht. */
export function OpaOolong(props: SvgProps) {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M54 228 Q54 158 100 154 Q146 158 146 228 Z" fill="#C8693F" />
        <path d="M84 156 L100 172 L116 156" fill="#FBF4E6" />
        <path d="M70 186 h30 v26 h-30 z" fill="#F6E3C4" stroke-width="4" />
        <circle cx="100" cy="104" r="44" fill="#F1C9A5" />
        <path d="M58 92 Q60 66 80 64 Q72 76 74 86 Z M142 92 Q140 66 120 64 Q128 76 126 86 Z" fill="#E8E2D6" />
        <path d="M74 96 Q82 90 90 96" fill="none" stroke="#E8E2D6" stroke-width="7" />
        <path d="M110 96 Q118 90 126 96" fill="none" stroke="#E8E2D6" stroke-width="7" />
        <circle cx="84" cy="106" r="11" fill="#FBF4E6" fill-opacity="0.5" stroke-width="3" />
        <circle cx="116" cy="106" r="11" fill="#FBF4E6" fill-opacity="0.5" stroke-width="3" />
        <path d="M95 106 h10" fill="none" stroke-width="3" />
        <circle cx="84" cy="107" r="3.5" fill={INK} stroke="none" />
        <circle cx="116" cy="107" r="3.5" fill={INK} stroke="none" />
        {/* Bart wie eine kleine Teekanne */}
        <path d="M70 124 Q72 160 100 164 Q128 160 130 124 Q116 132 100 130 Q84 132 70 124 Z" fill="#E8E2D6" />
        <path d="M90 136 Q100 142 110 136" fill="none" stroke-width="3.5" />
        <ellipse cx="66" cy="118" rx="7" ry="4" fill="#F2B5B0" stroke="none" />
        <ellipse cx="134" cy="118" rx="7" ry="4" fill="#F2B5B0" stroke="none" />
      </g>
    </svg>
  );
}

/** Krümel: Schiffsjunge der Schwarzen Kanne, jung, mit Kopftuch und zu großer Jacke. */
export function Kruemel(props: SvgProps) {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" {...props}>
      <g {...ink}>
        <path d="M52 228 Q50 162 100 158 Q150 162 148 228 Z" fill="#5B6E8C" />
        <path d="M78 162 L100 190 L122 162" fill="#F3E9D6" />
        <path d="M86 172 h28 M84 184 h32" fill="none" stroke="#B23A3A" stroke-width="4" />
        <circle cx="100" cy="112" r="44" fill="#D9A27B" />
        {/* Kopftuch mit Knoten */}
        <path d="M56 104 Q58 64 100 62 Q142 64 144 104 Q122 90 100 90 Q78 90 56 104 Z" fill="#B23A3A" />
        <circle cx="76" cy="80" r="3" fill="#F3E9D6" stroke="none" /><circle cx="104" cy="74" r="3" fill="#F3E9D6" stroke="none" /><circle cx="126" cy="84" r="3" fill="#F3E9D6" stroke="none" />
        <path d="M142 96 q18 -2 22 12 q-14 2 -20 -6 z" fill="#B23A3A" stroke-width="4" />
        <path d="M142 100 q12 10 6 24 q-8 -10 -8 -20 z" fill="#B23A3A" stroke-width="4" />
        {/* Gesicht: große Augen, Sommersprossen, Krümel am Mund */}
        <g class="face-rest">
          <circle cx="84" cy="114" r="6" fill={INK} stroke="none" /><circle cx="116" cy="114" r="6" fill={INK} stroke="none" />
          <circle cx="86" cy="112" r="2" fill="#FFFFFF" stroke="none" /><circle cx="118" cy="112" r="2" fill="#FFFFFF" stroke="none" />
          <path d="M90 134 Q100 142 110 134" fill="none" stroke-width="4" />
        </g>
        <g class="face-sip">
          <path d="M78 114 q6 5 12 0 M110 114 q6 5 12 0" fill="none" stroke-width="4" />
          <ellipse cx="100" cy="136" rx="4" ry="5" fill={INK} stroke="none" />
        </g>
        <g fill="#A0603E" stroke="none"><circle cx="74" cy="126" r="1.8" /><circle cx="80" cy="130" r="1.8" /><circle cx="70" cy="131" r="1.6" /><circle cx="126" cy="126" r="1.8" /><circle cx="120" cy="130" r="1.8" /><circle cx="130" cy="131" r="1.6" /></g>
        <circle cx="114" cy="140" r="2.2" fill="#C98E4E" stroke-width="1.5" />
      </g>
    </svg>
  );
}
