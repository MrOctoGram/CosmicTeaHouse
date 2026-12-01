import type { Dict } from './de';
import type { Lang } from './index';

export type NumberFormat = 'abbr' | 'words' | 'scientific' | 'engineering';

const UNITS = ['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];
const TENS = ['', 'Dc', 'Vg', 'Tg', 'Qd', 'Qq', 'Sg', 'St', 'Og', 'Nn'];
const FIRST = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

/** Kurzname für 10^(3·g), z. B. g=2 → M, g=5 → Qa, g=55 → QaQq (Quattuorquinquagintillion). */
export function abbrFor(group: number): string {
  if (group < FIRST.length) return FIRST[group];
  const illion = group - 1; // 10^(3·illion+3)
  const u = illion % 10;
  const t = Math.floor(illion / 10) % 10;
  const h = Math.floor(illion / 100);
  return `${UNITS[u]}${TENS[t]}${h > 0 ? `C${h}` : ''}`;
}

function locale(lang: Lang): string {
  return lang === 'de' ? 'de-DE' : 'en-GB';
}

function num(n: number, lang: Lang, digits: number): string {
  return n.toLocaleString(locale(lang), { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

/** Formatiert eine Zahl. Bis unter 1 Million werden volle Zahlen gezeigt. */
export function formatNumber(n: number, mode: NumberFormat, lang: Lang, L: Dict): string {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + formatNumber(-n, mode, lang, L);
  if (n < 1e6) {
    if (n < 10 && n % 1 !== 0) return num(Math.floor(n * 10) / 10, lang, 1);
    return num(Math.floor(n), lang, 0);
  }
  const exp = Math.floor(Math.log10(n));
  if (mode === 'scientific') return `${num(n / Math.pow(10, exp), lang, 2)}e${exp}`;
  const group = Math.floor(exp / 3);
  const mant = n / Math.pow(10, group * 3);
  if (mode === 'engineering') return `${num(mant, lang, 2)}e${group * 3}`;
  if (mode === 'words') {
    const idx = group - 2;
    const word = L.numbers.words[idx];
    if (word) return `${num(mant, lang, 2)} ${word}`;
    return `${num(n / Math.pow(10, exp), lang, 2)}e${exp}`;
  }
  return `${num(mant, lang, 2)} ${abbrFor(group)}`;
}

export function formatTime(seconds: number, L: Dict): string {
  if (!isFinite(seconds)) return '–';
  const s = Math.max(0, Math.ceil(seconds));
  if (s < 60) return L.time.seconds.replace('{n}', String(s));
  if (s < 3600) return L.time.minutes.replace('{m}', String(Math.floor(s / 60))).replace('{s}', String(s % 60).padStart(2, '0'));
  const h = Math.floor(s / 3600);
  if (h < 48) return L.time.hours.replace('{h}', String(h)).replace('{m}', String(Math.floor((s % 3600) / 60)));
  return L.time.days.replace('{n}', String(Math.floor(h / 24)));
}

// ---------- v1.31 Einheitliche Formate: überall dieselbe Schreibweise für Uhrzeit, Datum und Kommazahlen ----------
/** Ein Gebietsschema je Sprache (Englisch durchgängig britisch, passend zu den Texten). */
export const localeOf = (lang: string): string => (lang === 'de' ? 'de-DE' : 'en-GB');
export const fmtClock = (t: number, lang: string): string => new Date(t).toLocaleTimeString(localeOf(lang), { hour: '2-digit', minute: '2-digit' });
export const fmtDate = (t: number, lang: string): string => new Date(t).toLocaleDateString(localeOf(lang));
export const fmtDateTime = (t: number, lang: string): string => new Date(t).toLocaleString(localeOf(lang), { dateStyle: 'short', timeStyle: 'short' });
/** Kommazahl mit höchstens `max` (und mindestens `min`) Nachkommastellen. */
export const fmtDecimal = (n: number, lang: string, max = 2, min = 0): string => n.toLocaleString(localeOf(lang), { maximumFractionDigits: max, minimumFractionDigits: min });
/** Prozent mit schmalem Leerzeichen im Deutschen („12 %“), ohne im Englischen („12%“). */
export const fmtPercent = (x: number, lang: string, max = 0): string => `${fmtDecimal(x * 100, lang, max)}${lang === 'de' ? ' %' : '%'}`;
