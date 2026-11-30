// v1.7 „Werkzeugkiste“: Meisterschaft der ersten Minispiele, Werkzeug-Anzeige und gemeinsame Spielleiste.
import type { ComponentChildren } from 'preact';
import { MASTERY_MAX, MASTERY_REWARD_STEP, MASTERY_TOOLS, MasteryGame, masteryProgress } from '../game/engine';
import { game } from '../store';
import { useL } from './hooks';

const INK = '#3B2A2F';
const s = { stroke: INK, 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

/** Kleine Zeichnungen der Werkzeuge (32×32). */
const GLYPHS: Record<string, ComponentChildren> = {
  snailFence: (<>
    <path d="M5 26 V10 l2 -3 l2 3 V26 M14 26 V10 l2 -3 l2 3 V26 M23 26 V10 l2 -3 l2 3 V26" fill="#E9C79A" />
    <path d="M3 14 H29 M3 21 H29" fill="none" />
  </>),
  rainBarrel: (<>
    <path d="M8 9 h16 l-1 17 q-7 3 -14 0 z" fill="#C8693F" />
    <path d="M8 14 h16 M8 21 h16" fill="none" />
    <path d="M16 3 q4 5 0 7 q-4 -2 0 -7 z" fill="#A9D8E0" />
  </>),
  goldSeeds: (<>
    <ellipse cx="11" cy="18" rx="4" ry="6" fill="#F4C542" transform="rotate(-20 11 18)" />
    <ellipse cx="21" cy="20" rx="4" ry="6" fill="#F4C542" transform="rotate(25 21 20)" />
    <path d="M24 5 l1.5 3.5 l3.5 1 l-3 2 l1 3.5 l-3 -2 l-3 2 l1 -3.5 l-3 -2 l3.5 -1 z" fill="#FFF3B0" stroke-width="1.4" />
  </>),
  patience: (<>
    <path d="M4 15 q12 -12 24 0 z" fill="#F2B5B0" />
    <path d="M16 15 V27 q0 2 -3 2" fill="none" />
    <path d="M10 15 q0 -6 6 -12 M22 15 q0 -6 -6 -12" fill="none" stroke-width="1.6" />
  </>),
  longAfternoon: (<>
    <circle cx="16" cy="16" r="11" fill="#FFE08A" />
    <path d="M16 9 V16 L21 19" fill="none" />
  </>),
  bigTray: (<>
    <ellipse cx="16" cy="22" rx="13" ry="5" fill="#C9CED6" />
    <path d="M7 19 v-6 h6 v6 M19 19 v-6 h6 v6" fill="#FBF4E6" />
  </>),
  patientGuests: (<>
    <circle cx="16" cy="14" r="9" fill="#A9D8E0" />
    <path d="M12 13 h1 M19 13 h1" fill="none" stroke-width="3" />
    <path d="M12 17 q4 3 8 0" fill="none" />
    <path d="M10 27 h12" fill="none" />
  </>),
  goldRim: (<>
    <path d="M7 11 h16 v7 q0 7 -8 7 q-8 0 -8 -7 z" fill="#F4C542" />
    <path d="M23 13 q5 0 4 4 q-1 3 -5 3" fill="none" />
    <ellipse cx="15" cy="11" rx="8" ry="2.5" fill="#FFF3B0" />
  </>),
  gentleHands: (<>
    <path d="M6 22 q0 -8 4 -10 l0 -4 q2 -2 3 0 v5 l0 -7 q2 -2 3 0 v7 l0 -6 q2 -2 3 0 v7 l0 -4 q2 -2 3 0 v7 q0 7 -8 7 q-6 0 -8 -2 z" fill="#FBE3D0" />
  </>),
  sinkHelper: (<>
    <path d="M4 16 h24 l-3 10 h-18 z" fill="#C9CED6" />
    <path d="M20 16 V8 q0 -3 -3 -3 h-4" fill="none" />
    <circle cx="10" cy="11" r="2.5" fill="#FFFFFF" stroke-width="1.5" /><circle cx="14" cy="8" r="1.8" fill="#FFFFFF" stroke-width="1.5" />
  </>),
  gloves: (<>
    <path d="M9 28 v-8 q-4 -3 -3 -7 q2 -1 4 2 v-9 q2 -2 3 0 v7 v-9 q2 -2 3 0 v9 v-7 q2 -2 3 0 v8 v-5 q2 -2 3 0 v9 q0 6 -5 10 z" fill="#9CC08B" />
    <path d="M9 24 h13" fill="none" />
  </>),
  mulch: (<>
    <path d="M3 26 q13 -10 26 0 z" fill="#8A5A3C" />
    <path d="M9 22 l3 -1 M16 19 l3 1 M21 23 l3 -1" fill="none" stroke-width="1.6" />
    <path d="M16 18 V8 q-6 0 -6 -5 q6 0 6 5" fill="#9CC08B" stroke-width="1.8" />
  </>),
  cloverLuck: (<>
    <circle cx="12" cy="11" r="5" fill="#9CC08B" /><circle cx="20" cy="11" r="5" fill="#9CC08B" />
    <circle cx="12" cy="19" r="5" fill="#9CC08B" /><circle cx="20" cy="19" r="5" fill="#9CC08B" />
    <path d="M16 15 q2 8 6 13" fill="none" />
  </>),
  flowerFence: (<>
    <path d="M4 27 h24 M7 27 v-9 M25 27 v-9 M4 21 h24" fill="none" />
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="16" cy="8" rx="2.6" ry="4" fill="#F2B5B0" stroke-width="1.4" transform={`rotate(${a} 16 12)`} />)}
    <circle cx="16" cy="12" r="2.4" fill="#FFE08A" stroke-width="1.4" />
  </>),
  rake: (<>
    <path d="M16 30 V9" fill="none" stroke-width="2.6" />
    <path d="M5 9 h22 M7 9 v-5 M12 9 v-5 M16 9 v-5 M20 9 v-5 M25 9 v-5" fill="none" />
  </>),
};

export function ToolGlyph({ tool, size = 30 }: { tool: string; size?: number }) {
  return <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true"><g {...s}>{GLYPHS[tool]}</g></svg>;
}

/** Werkzeugkiste im Startbildschirm: Stufe, Fortschritt und alle fünf Werkzeuge. */
export function MasteryPanel({ g }: { g: MasteryGame }) {
  const { L, fill, pct } = useL();
  const m = masteryProgress(game, g);
  const tools = MASTERY_TOOLS[g];
  return (
    <section class="mastery" aria-label={L.mastery.title}>
      <header>
        <strong>{L.mastery.title}</strong>
        <span class="mastery-level">{fill(L.mastery.level, { n: m.level, max: MASTERY_MAX })}</span>
      </header>
      <span class="progress mastery-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(m.frac * 100)}>
        <span style={{ width: `${m.frac * 100}%` }} />
      </span>
      <p class="muted mastery-hint">
        {m.level >= MASTERY_MAX ? L.mastery.maxed : fill(L.mastery.progress, { n: Math.max(0, m.to - m.xp) })}
        {m.level > 0 && <> · {fill(L.mastery.rewardBonus, { pct: `+${pct(MASTERY_REWARD_STEP * m.level)}` })}</>}
      </p>
      <ul class="tool-list">
        {tools.map((t, i) => {
          const own = m.level > i;
          const next = m.level === i;
          const text = L.mastery.tools[t as keyof typeof L.mastery.tools];
          return (
            <li key={t} class={`tool ${own ? 'own' : ''} ${next ? 'next' : ''}`} title={text.desc}>
              <span class="tool-icon"><ToolGlyph tool={t} /></span>
              <span class="tool-text">
                <b>{text.name}</b>
                <small>{own || next ? text.desc : fill(L.mastery.locked, { n: i + 1 })}</small>
              </span>
              {own && <span class="tool-check" aria-hidden="true">✓</span>}
            </li>
          );
        })}
      </ul>
      {m.level === 0 && <p class="muted mastery-hint">{L.mastery.howto}</p>}
    </section>
  );
}

/** Ergebnis-Ausschnitt: gewonnene Punkte, Fortschritt und ggf. neue Werkzeuge. */
export function MasteryResult({ g, xp, levels }: { g: MasteryGame; xp: number; levels: number[] }) {
  const { L, fill } = useL();
  const m = masteryProgress(game, g);
  return (
    <div class="mastery-result">
      <span class="mastery-gain">{fill(L.mastery.gained, { n: xp })}</span>
      <span class="progress mastery-bar"><span style={{ width: `${m.frac * 100}%` }} /></span>
      <small class="muted">{m.level >= MASTERY_MAX ? L.mastery.maxed : fill(L.mastery.progress, { n: Math.max(0, m.to - m.xp) })}</small>
      {levels.map((l) => {
        const t = MASTERY_TOOLS[g][l - 1];
        const text = L.mastery.tools[t as keyof typeof L.mastery.tools];
        return (
          <div key={l} class="new-tool" role="status">
            <span class="tool-icon"><ToolGlyph tool={t} size={40} /></span>
            <span><b>{fill(L.mastery.newTool, { name: text.name })}</b><br /><small>{text.desc}</small></span>
          </div>
        );
      })}
    </div>
  );
}

export interface HudItem { icon: ComponentChildren; label: string; value: string | number; bad?: boolean }

/** Gemeinsame Spielleiste: Zähler als Chips und eine Zeitleiste, die sich leert. */
export function MiniHud({ items, left, total, timeLabel, extra }: { items: HudItem[]; left: number; total: number; timeLabel: string; extra?: ComponentChildren }) {
  const frac = Math.max(0, Math.min(1, left / total));
  return (
    <div class="mini-hud">
      {items.map((it, i) => (
        <span key={i} class={`hud-chip ${it.bad ? 'bad' : ''}`} title={it.label}>
          <span class="hud-icon" aria-hidden="true">{it.icon}</span>
          <span class="sr-only">{it.label}: </span><b>{it.value}</b>
        </span>
      ))}
      {extra}
      <span class={`hud-time ${left < 8 ? 'hurry' : ''}`}>
        <span class="hud-time-bar" aria-hidden="true"><span style={{ width: `${frac * 100}%` }} /></span>
        <b>{timeLabel}</b>
      </span>
    </div>
  );
}

/** Kleine Symbole für die Spielleiste. */
export const HudIcons = {
  cup: <svg viewBox="0 0 24 24" width="20" height="20"><g {...s}><path d="M4 8 h13 v5 q0 6 -6.5 6 q-6.5 0 -6.5 -6 z" fill="#FBF4E6" /><path d="M17 10 q4 0 3 3 q-1 3 -4 3" fill="none" /></g></svg>,
  shard: <svg viewBox="0 0 24 24" width="20" height="20"><g {...s}><path d="M4 18 l5 -10 l3 5 l3 -7 l5 12 z" fill="#FF9C8A" /></g></svg>,
  weed: <svg viewBox="0 0 24 24" width="20" height="20"><g {...s}><path d="M12 21 q-6 -4 -7 -12 q6 2 7 8 q1 -8 6 -12 q1 9 -6 16 z" fill="#8DB86F" /></g></svg>,
  flower: <svg viewBox="0 0 24 24" width="20" height="20"><g {...s} stroke-width="1.6">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="12" cy="6" rx="3" ry="4.5" fill="#F2B5B0" transform={`rotate(${a} 12 11)`} />)}<circle cx="12" cy="11" r="3" fill="#FFE08A" /></g></svg>,
  leaf: <svg viewBox="0 0 24 24" width="20" height="20"><g {...s}><path d="M5 19 q0 -13 15 -14 q0 14 -15 14 z" fill="#9CC08B" /><path d="M5 19 l9 -9" fill="none" /></g></svg>,
};
