// Neue Version erkennen: GitHub Pages und der Browser halten die Startseite gern ein paar Minuten fest,
// und auf dem Handy wird eine App beim Schließen oft nur pausiert. Deshalb fragen wir beim Zurückkehren
// in die App (und alle 10 Minuten) version.json ab und bieten dann einen Neustart an.
import { notify } from './store';

declare const __BUILD_ID__: string;

export const update = { ready: false };

async function check(reg?: ServiceWorkerRegistration): Promise<void> {
  if (update.ready) return;
  try {
    reg?.update().catch(() => {});
    const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const { build } = (await res.json()) as { build?: string };
    if (build && build !== __BUILD_ID__) {
      update.ready = true;
      notify();
    }
  } catch { /* offline: später nochmal */ }
}

export function startUpdateChecks(reg: () => ServiceWorkerRegistration | undefined): void {
  const run = () => void check(reg());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run(); });
  window.addEventListener('focus', run);
  window.setInterval(run, 10 * 60 * 1000);
  window.setTimeout(run, 5000);
}

export function reloadNow(): void {
  location.reload();
}
