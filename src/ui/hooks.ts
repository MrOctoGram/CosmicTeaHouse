import { useEffect, useState } from 'preact/hooks';
import { game, settings, subscribe } from '../store';
import { dict, fill } from '../i18n';
import { formatNumber, formatTime } from '../i18n/numbers';

export function useTick(): number {
  const [v, setV] = useState(0);
  useEffect(() => subscribe(() => setV((x) => x + 1)), []);
  return v;
}

/** Texte und Formatierer für die aktuelle Sprache. */
export function useL() {
  const L = dict(settings.lang);
  return {
    L,
    lang: settings.lang,
    f: (n: number) => formatNumber(n, settings.numberFormat, settings.lang, L),
    ft: (s: number) => formatTime(s, L),
    fill,
    pct: (x: number) => `${Math.round(x * 100)} %`.replace(' %', settings.lang === 'de' ? ' %' : '%'),
  };
}

export { game };
