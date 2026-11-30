import { render } from 'preact';
import { App } from './ui/App';
import './styles.css';
import { startUpdateChecks } from './update';

render(<App />, document.getElementById('app')!);

// iPhone: schnelles Tippen soll nicht zoomen. Den Doppeltipp-Zoom verhindert touch-action im CSS;
// Safari ignoriert user-scalable=no, daher Pinch-Gesten hier abfangen (Scrollen bleibt erlaubt).
const stop = (e: Event) => e.preventDefault();
document.addEventListener('gesturestart', stop, { passive: false });
document.addEventListener('gesturechange', stop, { passive: false });
document.addEventListener('dblclick', stop, { passive: false });
// Kein Markieren beim schnellen Tippen (Eingabefelder ausgenommen), sonst zeigt iOS „Kopieren“ an.
const editable = (t: EventTarget | null) => t instanceof Element && !!t.closest('input, textarea, select, [contenteditable], .selectable');
document.addEventListener('selectstart', (e) => { if (!editable(e.target)) e.preventDefault(); });
document.addEventListener('contextmenu', (e) => { if (!editable(e.target)) e.preventDefault(); });

// Neue Versionen erkennen (siehe update.ts).
let swReg: ServiceWorkerRegistration | undefined;
if (import.meta.env.PROD && /^https?:$/.test(location.protocol)) startUpdateChecks(() => swReg);

// Offline-Start und Installation als App (nur in der veröffentlichten Fassung).
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => { swReg = reg; })
      .catch(() => { /* z. B. in eingebetteten Vorschauen nicht erlaubt */ });
  });
}
