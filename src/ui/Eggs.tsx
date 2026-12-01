// v1.31 Kleine Easter Eggs: unaufdringliche Kleinigkeiten im Teehaus, die man nur findet, wenn man genau hinschaut.
// Keine Hinweise, keine Belohnung, nur ein Satz. Gefundene merkt sich das Gerät (für eine stille Zeile in der Statistik).
import { useEffect, useState } from 'preact/hooks';
import { saveSettings, settings } from '../store';
import { play } from '../audio';
import { useL } from './hooks';

export const EGG_IDS = ['towel', 'mouse', 'note', 'gnome'] as const;
export type EggId = (typeof EGG_IDS)[number];

export const eggsFound = (): number => EGG_IDS.filter((id) => settings.eggs?.includes(id)).length;

/** Merkt sich ein gefundenes Ei. Gibt true zurück, wenn es neu war. */
export function markEgg(id: EggId, s: { eggs?: string[] } = settings): boolean {
  if (s.eggs?.includes(id)) return false;
  s.eggs = [...(s.eggs ?? []), id];
  return true;
}

export function pokeEgg(id: EggId): void {
  if (markEgg(id)) { saveSettings(); play('star'); } else play('page');
}

/** Bildchen für die Räume (gleiches 800×420-Raster wie die Raumbilder). */
export function RoomEggArt({ id }: { id: 'note' | 'gnome' }) {
  return (
    <svg class="gh-art egg-art" viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {id === 'note' ? (
        <g transform="translate(508 336) rotate(-6)" stroke="#3B2A2F" stroke-linejoin="round">
          <rect x="0" y="0" width="38" height="32" rx="2" fill="#FFF4B8" stroke-width="2.5" />
          <rect x="12" y="-4" width="14" height="7" fill="#F2B5B0" stroke-width="1.5" opacity=".9" />
          <path d="M6 11 h24 M6 18 h20 M6 25 h14" stroke-width="2" stroke-linecap="round" opacity=".7" />
        </g>
      ) : (
        <g transform="translate(256 292)" stroke="#3B2A2F" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
          <path d="M8 58 q-2 -22 14 -24 q16 2 14 24 z" fill="#5B7DB8" />
          <path d="M12 36 q10 18 20 0 q-2 -8 -10 -8 q-8 0 -10 8 z" fill="#FFFFFF" />
          <circle cx="22" cy="26" r="7" fill="#F6C9A8" />
          <path d="M12 24 L22 -2 L32 24 z" fill="#D9573B" />
          <circle cx="19" cy="26" r="1.2" fill="#3B2A2F" stroke="none" /><circle cx="25" cy="26" r="1.2" fill="#3B2A2F" stroke="none" />
          <path d="M36 46 h10 l4 -6 M38 46 v8 h8 v-8" fill="#9AA3B5" />
        </g>
      )}
    </svg>
  );
}

/** Eier im Teeladen: ein vergessenes Handtuch auf einem Hocker und ein Mauseloch in der Theke. */
export function ShopEggs() {
  const { L } = useL();
  const E = L.eggs;
  const [say, setSay] = useState<{ id: 'towel' | 'mouse'; n: number } | null>(null);
  const [count, setCount] = useState({ towel: 0, mouse: 0 });
  useEffect(() => {
    if (!say) return;
    const t = window.setTimeout(() => setSay(null), 4500);
    return () => window.clearTimeout(t);
  }, [say]);
  const poke = (id: 'towel' | 'mouse') => {
    pokeEgg(id);
    setSay({ id, n: count[id] });
    setCount({ ...count, [id]: count[id] + 1 });
  };
  const lines = say ? E[say.id].lines : [];
  return (
    <>
      <svg class="scene-bg egg-art" viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g transform="translate(14 338)" stroke="#3B2A2F" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
          <path d="M12 18 L6 82 M50 18 L56 82 M31 20 v62 M9 58 h44" fill="none" />
          <rect x="1" y="6" width="60" height="13" rx="6" fill="#B9855A" />
          <path d="M8 6 q22 -8 46 -1 q6 2 7 8 v34 q-7 3 -14 0 v-28 q-16 -5 -39 -5 z" fill="#FFFFFF" />
          <path d="M48 24 h13 M48 32 h13" stroke="#D9573B" stroke-width="3" />
          <path d="M49 49 v5 M54 50 v5 M59 49 v5" stroke-width="2.5" />
        </g>
        <g transform="translate(96 392)" stroke="#3B2A2F" stroke-width="3" stroke-linejoin="round">
          <path d="M0 28 v-12 q0 -14 14 -14 q14 0 14 14 v12 z" fill="#2A1E22" />
          {say?.id === 'mouse' && (
            <g class="egg-mouse">
              <circle cx="7" cy="10" r="5" fill="#C9CFDB" /><circle cx="21" cy="10" r="5" fill="#C9CFDB" />
              <circle cx="14" cy="17" r="8" fill="#C9CFDB" />
              <circle cx="11" cy="16" r="1.4" fill="#3B2A2F" stroke="none" /><circle cx="17" cy="16" r="1.4" fill="#3B2A2F" stroke="none" />
              <circle cx="14" cy="20" r="1.6" fill="#F2B5B0" stroke="none" />
            </g>
          )}
        </g>
      </svg>
      <button type="button" class="room-pet egg-btn" aria-label={E.towel.label} title={E.towel.label} style={{ left: '1.5%', top: '79%', width: '8%', height: '21%' }} onClick={() => poke('towel')} />
      <button type="button" class="room-pet egg-btn" aria-label={E.mouse.label} title={E.mouse.label} style={{ left: '11.5%', top: '91%', width: '4.5%', height: '9%' }} onClick={() => poke('mouse')} />
      {say && (
        <div key={`${say.id}${say.n}`} class="speech room-say edge-l egg-say" role="status" style={{ left: say.id === 'towel' ? '1.5%' : '9%', bottom: say.id === 'towel' ? '23%' : '11%' }}>
          {lines[say.n % lines.length]}
        </div>
      )}
    </>
  );
}

/** Stille Zeile für die Statistik, erst sichtbar, wenn man schon etwas gefunden hat. */
export function EggsLine() {
  const { L, fill } = useL();
  const n = eggsFound();
  if (!n) return null;
  return <p class="muted small-text eggs-line">{fill(L.eggs.found, { n, total: EGG_IDS.length })}</p>;
}
