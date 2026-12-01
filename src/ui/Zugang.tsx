// v1.25 Barrierefreiheit & Einstellungen: Textgröße, Farbenblind-Modus, Speicherstatus.
import { useEffect } from 'preact/hooks';
import { cloud, cloudAvailable, cs } from '../cloud';
import { game, settings } from '../store';
import { useL } from './hooks';

export type TextSize = 'm' | 'l' | 'xl';
export const TEXT_SIZES: TextSize[] = ['m', 'l', 'xl'];

/** Klassen am Wurzelelement, damit auch Fenster und Hintergrund folgen. */
export function accessClasses(s: { textSize?: TextSize; colorblind?: boolean }): Record<string, boolean> {
  return { 'ts-l': s.textSize === 'l', 'ts-xl': s.textSize === 'xl', cb: !!s.colorblind };
}

export function useAccessClasses(): void {
  useEffect(() => {
    const c = accessClasses(settings);
    for (const k of Object.keys(c)) document.documentElement.classList.toggle(k, c[k]);
  });
}

type SaveState = { tone: 'good' | 'muted' | 'bad'; text: string };

/** Wo und wann zuletzt gespeichert wurde, in einem Satz. */
export function useSaveState(): SaveState {
  const { L, fill, lang } = useL();
  const Z = L.zugang.save;
  const fmt = (t: number) => new Date(t).toLocaleTimeString(lang === 'de' ? 'de-DE' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
  if (cloudAvailable() && cs.mode !== 'off') {
    if (cloud.status === 'syncing') return { tone: 'muted', text: Z.cloudSyncing };
    if (cloud.status === 'error') return { tone: 'bad', text: Z.cloudError };
    if (cs.syncedAt) return { tone: 'good', text: fill(Z.cloudOk, { time: fmt(cs.syncedAt) }) };
  }
  return { tone: 'muted', text: fill(Z.local, { time: fmt(game.lastSaved) }) };
}

/** Kleiner Hinweis mit Wolke oder Haus, z. B. im Mehr-Menü und in den Einstellungen. */
export function SaveStatus() {
  const st = useSaveState();
  const inCloud = cloudAvailable() && cs.mode !== 'off';
  return (
    <span class={`save-status ${st.tone}`} role="status">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        {inCloud
          ? <path d="M7 18h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 18z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" />
          : <path d="M4 11l8-6 8 6v8H4z M10 19v-5h4v5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" />}
        {st.tone === 'good' && <path d="M9.5 13.5l2 2 3.5-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />}
        {st.tone === 'bad' && <path d="M12 10v4 M12 16.5v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />}
      </svg>
      <span>{st.text}</span>
    </span>
  );
}
