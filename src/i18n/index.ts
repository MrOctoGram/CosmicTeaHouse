import { de, Dict } from './de';
import { en } from './en';

export type Lang = 'de' | 'en';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'de', label: 'Deutsch' },
  { id: 'en', label: 'English' },
];

const DICTS: Record<Lang, Dict> = { de, en };

export function dict(lang: Lang): Dict {
  return DICTS[lang];
}

export function detectLang(): Lang {
  const nav = typeof navigator !== 'undefined' ? navigator.language : 'de';
  return nav.toLowerCase().startsWith('de') ? 'de' : 'en';
}

/** Ersetzt {platzhalter} im Text. */
export function fill(text: string, params: Record<string, string | number> = {}): string {
  return text.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}

export type { Dict };
