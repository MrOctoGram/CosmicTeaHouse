// v1.20 „Kanne mit Herz“: Gedankenblasen, Reaktionen, Blick und Schlaf der Kanne, Saison-Outfits.
// Rein kosmetisch. Logik ohne Texte liegt in src/game/potmind.ts, Texte in src/i18n/kanne.*.ts.
import { useEffect } from 'preact/hooks';
import {
  DIZZY_CLICKS, PotMood, PotOutfit, PotReaction, REACTIONS, THOUGHT_GAP, Thought, ThoughtCtx, ThoughtIcon,
  calendarOutfit, clickRush, outfitKey, pickThought, potSeason, thoughtKey, wornOutfit,
} from '../game/potmind';
import { hasArrived, piratesAlarm } from '../game/engine';
import { SPECIES } from '../game/data';
import { dayPhase, weatherOf } from '../life';
import { debugEnabled, game, initialOffline, notify, onGameEvent, restState, settings } from '../store';
import { dict, fill } from '../i18n';
import { toast, ui } from './uistate';
import { useL } from './hooks';

interface ShownThought { id: number; text?: string; icon?: ThoughtIcon; until: number }

/** Zustand der Kanne (nur Oberfläche, wird nicht gespeichert). */
export const pot = {
  mood: null as PotMood | null,
  moodUntil: 0,
  hop: '' as string,
  hopId: 0,
  thought: null as ShownThought | null,
  nextThoughtAt: Date.now() + 45_000,
  recent: [] as string[],
  lastReact: {} as Partial<Record<PotReaction, number>>,
  clicks: [] as number[],
};
let thoughtId = 1;

/** Mindestabstand je Anlass, damit nichts nervt. */
const COOLDOWN: Partial<Record<PotReaction, number>> = { star: 8_000, served: 15_000, dizzy: 90_000, achievement: 10_000, stage: 20_000, wake: 30_000 };

const textsNow = () => dict(settings.lang);
const sceneVisible = () => ui.modal.kind === 'none' && !settings.compact && !document.hidden;

/** Kurz Mimik wechseln und manchmal etwas sagen. */
export function potReact(kind: PotReaction): void {
  // Vor dem allerersten Aufguss reagiert die Kanne noch nicht, sonst stehen Sätze ohne Zusammenhang da.
  if (game.totalEarned <= 0) return;
  const now = Date.now();
  const last = pot.lastReact[kind] ?? 0;
  if (now - last < (COOLDOWN[kind] ?? 6_000)) return;
  pot.lastReact[kind] = now;
  const r = REACTIONS[kind];
  pot.mood = r.mood;
  pot.moodUntil = now + r.ms;
  if (r.hop && !settings.reduceMotion) { pot.hop = r.hop; pot.hopId++; }
  if (settings.potThoughts !== 'off' && Math.random() < r.say && sceneVisible()) {
    const lines = textsNow().kanne.reactions[kind];
    showThought({ text: lines[Math.floor(Math.random() * lines.length)] }, 4200);
  }
  notify();
}

function showThought(t: { text?: string; icon?: ThoughtIcon }, ms = 6500): void {
  pot.thought = { id: thoughtId++, ...t, until: Date.now() + ms };
  // Nach einem Gedanken (auch aus einer Reaktion) eine Weile Ruhe.
  scheduleNext();
}

function scheduleNext(): void {
  const rate = settings.potThoughts ?? 'some';
  const gap = rate === 'off' ? 600 : THOUGHT_GAP[rate];
  pot.nextThoughtAt = Date.now() + gap * 1000 * (0.6 + Math.random() * 0.8);
}

/** Vom Laden bei jedem Klick auf die Kanne aufgerufen: Bei sehr schnellem Klicken wird ihr schwindelig. */
export function potClicked(): void {
  const r = clickRush(pot.clicks, Date.now());
  pot.clicks = r.dizzy ? [] : r.times.slice(-DIZZY_CLICKS);
  if (r.dizzy) potReact('dizzy');
}

/** Aktuelle Mimik: Reaktion, sonst Schlaf im Ruhemodus. */
export function potMoodNow(): PotMood | null {
  if (pot.mood && Date.now() < pot.moodUntil) return pot.mood;
  if (restState.on) return 'sleep';
  return null;
}

/** Das Saison-Outfit, das die Kanne heute trägt. */
export function potOutfitNow(d = new Date()): PotOutfit | null {
  return wornOutfit(game.teapot.outfit, d, game.journey.unlocked ?? []);
}

function thoughtCtx(): ThoughtCtx {
  const d = new Date();
  return {
    phase: dayPhase(d),
    weather: weatherOf(d),
    sector: game.journey.sector,
    outfit: potOutfitNow(d),
    hat: game.teapot.hat,
    face: game.teapot.face,
    named: !!game.teapot.name?.trim(),
    jarEmpty: game.bakery.rounds > 0 && game.bakery.jars.every((j) => j.n <= 0),
    gardenReady: game.garden.played && game.time >= game.garden.readyAt,
    critic: !!game.critic,
    alarm: piratesAlarm(game),
    orders: game.orders.list.length,
    regulars: SPECIES.filter((sp) => hasArrived(game, sp.id)).length,
  };
}

function thoughtText(t: Thought): { text?: string; icon?: ThoughtIcon } {
  if ('icon' in t) return { icon: t.icon };
  const L = textsNow().kanne;
  const line = (L.thoughts[t.group] as string[])[t.i] ?? '';
  return { text: fill(line, { name: game.teapot.name?.trim() ?? '' }) };
}

/** Saison-Outfits, die die Kanne einmal getragen hat, bleiben für immer im Kleiderschrank (auch über Reisen). */
function rememberOutfit(): void {
  const d = new Date();
  const list = game.journey.unlocked ?? (game.journey.unlocked = []);
  // Feiertag und Jahreszeit zählen beide (im Dezember also Weihnachten und Schneehäubchen).
  const fresh = [...new Set([calendarOutfit(d), potSeason(d)])].filter((o) => !list.includes(outfitKey(o)));
  if (!fresh.length) return;
  for (const o of fresh) list.push(outfitKey(o));
  if (game.totalEarned > 0 && (game.teapot.outfit ?? 'auto') !== 'off') {
    const L = textsNow().kanne;
    const o = fresh[0];
    setTimeout(() => toast(fill(L.outfitNew, { name: L.outfits[o] }), 'good', 'pot-outfit'), 2500);
  }
}

/** Blick: Die Augen folgen dem Zeiger (Maus oder letzter Finger), ganz leicht. Ohne Neuzeichnen, nur CSS-Variablen. */
function startGaze(): () => void {
  let frame = 0;
  let px = 0;
  let py = 0;
  let back: number | undefined;
  const apply = () => {
    frame = 0;
    const el = document.querySelector<HTMLElement>('.scene .teapot');
    if (!el) return;
    if (settings.reduceMotion || restState.on) { el.style.setProperty('--gx', '0'); el.style.setProperty('--gy', '0'); return; }
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width * 0.53;
    const cy = r.top + r.height * 0.8;
    const dx = px - cx;
    const dy = py - cy;
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, len / (r.width * 1.4));
    el.style.setProperty('--gx', ((dx / len) * 7 * k).toFixed(2));
    el.style.setProperty('--gy', ((dy / len) * 4 * k).toFixed(2));
    clearTimeout(back);
    back = window.setTimeout(() => { el.style.setProperty('--gx', '0'); el.style.setProperty('--gy', '0'); }, 5000);
  };
  const move = (e: PointerEvent) => {
    px = e.clientX; py = e.clientY;
    if (!frame) frame = requestAnimationFrame(apply);
  };
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerdown', move, { passive: true });
  return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', move); cancelAnimationFrame(frame); clearTimeout(back); };
}

/** Einmal im Laden eingehängt: hört auf Ereignisse und plant die Gedanken. */
export function usePotMind(): void {
  useEffect(() => {
    rememberOutfit();
    let welcome = initialOffline.seconds >= 600;
    let restSince = restState.on ? Date.now() : 0;
    const off = onGameEvent((e) => {
      switch (e.type) {
        case 'criticArrived': potReact('criticIn'); break;
        case 'criticSuccess': potReact('criticHappy'); break;
        case 'criticGone': potReact('criticSad'); break;
        case 'achievement': potReact('achievement'); break;
        case 'record': potReact('record'); break;
        case 'piratesReady': potReact('alarm'); break;
        case 'arrival': potReact('arrival'); break;
        case 'memento': potReact('memento'); break;
      }
    });
    const timer = window.setInterval(() => {
      const now = Date.now();
      // Aufwachen nach dem Dösen (mindestens eine Minute geschlafen).
      if (restState.on && !restSince) restSince = now;
      if (!restState.on && restSince) {
        if (now - restSince > 60_000) potReact('wake');
        restSince = 0;
      }
      if (welcome && sceneVisible() && game.totalEarned > 0) { welcome = false; potReact('welcome'); }
      if (pot.thought && now > pot.thought.until) { pot.thought = null; notify(); }
      if (now - (pot.lastReact.wake ?? 0) > 3600_000) rememberOutfit();
      const rate = settings.potThoughts ?? 'some';
      if (rate === 'off' || now < pot.nextThoughtAt) return;
      if (!sceneVisible() || restState.on || game.totalEarned <= 0) { pot.nextThoughtAt = now + 20_000; return; }
      const t = pickThought(thoughtCtx(), Math.random, pot.recent);
      pot.recent = [...pot.recent, thoughtKey(t)].slice(-10);
      showThought(thoughtText(t));
      notify();
    }, 1000);
    const offGaze = startGaze();
    // ?debug: Reaktionen und Gedanken von Hand auslösen (Konsole: potDebug.react('star'), potDebug.think()).
    if (debugEnabled) (window as unknown as Record<string, unknown>).potDebug = { react: (k: PotReaction) => { delete pot.lastReact[k]; potReact(k); }, think: () => { pot.nextThoughtAt = 0; } };
    return () => { off(); clearInterval(timer); offGaze(); };
  }, []);
}

// ---------- Darstellung ----------

const INK = '#3B2A2F';

function ThoughtIconArt({ icon }: { icon: ThoughtIcon }) {
  const s = { stroke: INK, 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
  let body;
  if (icon === 'heart') body = <path d="M18 29 q-14 -9 -11 -17 q3 -6 11 -1 q8 -5 11 1 q3 8 -11 17 z" fill="#E86A7A" {...s} />;
  else if (icon === 'note') body = <g {...s}><path d="M14 26 V8 l12 -3 v17" fill="none" /><ellipse cx="11" cy="26" rx="4.5" ry="3.5" fill={INK} /><ellipse cx="23" cy="22" rx="4.5" ry="3.5" fill={INK} /></g>;
  else if (icon === 'cookie') body = <g {...s}><circle cx="18" cy="18" r="11" fill="#E0A86A" /><circle cx="14" cy="14" r="1.8" fill={INK} stroke="none" /><circle cx="22" cy="17" r="1.8" fill={INK} stroke="none" /><circle cx="16" cy="23" r="1.8" fill={INK} stroke="none" /></g>;
  else if (icon === 'star') body = <path d="M18 5 l3.8 8 8.6 1 -6.4 5.8 1.8 8.5 -7.8 -4.4 -7.8 4.4 1.8 -8.5 -6.4 -5.8 8.6 -1 z" fill="#FFE08A" {...s} />;
  else if (icon === 'leaf') body = <g {...s}><path d="M8 28 Q6 8 28 6 Q30 26 8 28 z" fill="#9CC08B" /><path d="M9 27 L22 13" fill="none" /></g>;
  else if (icon === 'cup') body = <g {...s}><path d="M7 14 h18 v6 q0 8 -9 8 q-9 0 -9 -8 z" fill="#FFFFFF" /><path d="M25 16 q6 0 5 5 q-1 4 -6 3" fill="none" /><path d="M12 10 q-2 -3 0 -6 M18 10 q-2 -3 0 -6" fill="none" /></g>;
  else if (icon === 'sparkle') body = <g {...s} fill="#FFE08A"><path d="M14 5 q1.5 8 9 9 q-7.5 1 -9 9 q-1.5 -8 -9 -9 q7.5 -1 9 -9 z" /><path d="M27 20 q.8 4 4.5 4.5 q-3.7 .5 -4.5 4.5 q-.8 -4 -4.5 -4.5 q3.7 -.5 4.5 -4.5 z" /></g>;
  else if (icon === 'moon') body = <path d="M22 5 A12 12 0 1 0 30 24 A10 10 0 0 1 22 5 z" fill="#FFE08A" {...s} />;
  else if (icon === 'sun') body = <g {...s}><circle cx="18" cy="18" r="7" fill="#FFD36A" /><path d="M18 4 v4 M18 28 v4 M4 18 h4 M28 18 h4 M8 8 l3 3 M25 25 l3 3 M8 28 l3 -3 M25 11 l3 -3" fill="none" /></g>;
  else if (icon === 'drop') body = <g {...s} fill="#A9D8E0"><path d="M13 6 q-7 10 0 13 q7 -3 0 -13 z" /><path d="M24 14 q-7 10 0 13 q7 -3 0 -13 z" /></g>;
  else if (icon === 'flake') body = <g {...s} fill="none"><path d="M18 5 V31 M7 11.5 L29 24.5 M7 24.5 L29 11.5" stroke="#5B7DB8" /><path d="M15 7 l3 3 l3 -3 M15 29 l3 -3 l3 3" stroke="#5B7DB8" /></g>;
  else body = <path d="M12 12 q0 -7 6 -7 q7 0 7 6 q0 5 -6 7 v4 M19 28 v1" fill="none" {...s} stroke-width="3.2" />;
  return <svg class="pt-icon" viewBox="0 0 36 34" width="36" height="34" aria-hidden="true">{body}</svg>;
}

/** Die Gedankenblase über der Kanne. Fängt keine Klicks ab. */
export function PotThought() {
  const { L } = useL();
  const t = pot.thought;
  if (!t || Date.now() > t.until || settings.potThoughts === 'off') return null;
  const label = t.text ?? fill(L.kanne.iconThought, { what: L.kanne.icons[t.icon!] });
  return (
    <div key={t.id} class={`pot-thought ${t.icon ? 'is-icon' : ''}`} role="status" aria-label={`${L.kanne.thoughtLabel}: ${label}`}>
      <span class="pt-cloud" aria-hidden="true">{t.icon ? <ThoughtIconArt icon={t.icon} /> : t.text}</span>
      <i class="pt-dot d1" aria-hidden="true" /><i class="pt-dot d2" aria-hidden="true" />
    </div>
  );
}
