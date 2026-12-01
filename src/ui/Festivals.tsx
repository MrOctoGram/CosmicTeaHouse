// v1.20 Feste und Wochenereignisse: alles, was man davon im Laden sieht, und der Festkalender.
import { useState } from 'preact/hooks';
import type { GameEvent } from '../game/engine';
import { SPECIES } from '../game/data';
import {
  FESTIVALS, FEST_ITEMS, FestDef, FestId, FestPlace, HolidayId, VISITS, WEEK_GOALS, WEEK_IDS, WeekId,
  activeFestival, buyFestItem, catchDrift, daysUntil, festBadge, festItemAt, festNow, festSpecial, festTeaOnMenu, festivalsByDate,
  finishVisit, hasFestItem, holidayToday, shopAge, toggleFestHidden, toggleFestYearRound, tokens, visitBlocker, visitReady, visitsDone,
  weekEvent, weekRegular, weekStart, festItem, festEnv,
} from '../game/festivals';
import type { Dict } from '../i18n';
import { fill as fillText } from '../i18n';
import { game, notify, settings } from '../store';
import { play, unlockAudio, buzz } from '../audio';
import { recipeName } from './text';
import { Modal } from './Modal';
import { useL } from './hooks';
import { closeModal, openModal, toast } from './uistate';
import {
  FestCeiling, FestCounterArt, FestGuestArt, FestMoon, FestOutsideArt, FestToken, FestWallGift, FestWindowFrame, FestWindowFx,
  WallCalendarArt, WeekIcon,
} from './festArt';

type L = Dict;
type Fill = (t: string, p: Record<string, string | number>) => string;

const FL = (L: L, id: FestId) => L.feste.fest[id];
const itemText = (L: L, id: string) => {
  const [f, k] = id.split(':') as [FestId, string];
  return (FL(L, f).items as Record<string, { name: string; desc: string }>)[k];
};

/** Name des Wochenereignisses (Stammgastwoche mit Namen). */
export function weekName(L: L, id: WeekId): string {
  return fillText(L.feste.week[id].name, { name: L.species[weekRegular(game)].regular });
}
function weekEffect(L: L, id: WeekId): string {
  return fillText(L.feste.week[id].effect, { name: L.species[game.fest.week?.sp ?? weekRegular(game)].regular });
}
function weekGoal(L: L, id: WeekId): string {
  return fillText(L.feste.week[id].goal, { n: WEEK_GOALS[id], name: L.species[game.fest.week?.sp ?? weekRegular(game)].regular });
}

const dateText = (L: L, d: Date) => `${d.getDate()}. ${L.feste.months[d.getMonth()]}`;
const rangeText = (L: L, f: FestDef) => fillText(L.feste.range, { a: `${f.from[1]}. ${L.feste.months[f.from[0] - 1]}`, b: `${f.to[1]}. ${L.feste.months[f.to[0] - 1]}` });

/** Tage bis zum Ende des laufenden Fests (0 = heute letzter Tag). */
function daysLeft(f: FestDef, d: Date): number {
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  let end = new Date(d.getFullYear(), f.to[0] - 1, f.to[1]);
  if (end < today) end = new Date(d.getFullYear() + 1, f.to[0] - 1, f.to[1]);
  return Math.round((end.getTime() - today.getTime()) / 86_400_000);
}

// ---------- Im Laden ----------

/** Fensterblick des Fests (liegt im runden Fenster, innerhalb des Ausschnitts). */
export function FestWindow() {
  const f = activeFestival();
  const moon = festItemAt(game, 'window');
  return (
    <>
      {f && <FestWindowFx fest={f.id} moonItem={moon?.id === 'lantern:moon'} />}
      {moon?.id === 'lantern:moon' && <FestMoon />}
    </>
  );
}

/** Feststücke an Decke, Fensterrahmen und Wand (im Hintergrundbild des Ladens). */
export function FestBackdrop() {
  const at = (p: FestPlace) => festItemAt(game, p);
  const ceiling = at('ceiling');
  const win = at('window');
  const wall = at('wall');
  return (
    <g class="fest-backdrop">
      {ceiling && <FestCeiling fest={ceiling.fest} />}
      {win && win.id !== 'lantern:moon' && <FestWindowFrame fest={win.fest} />}
      {win?.id === 'lantern:moon' && <FestWindowFrame fest="lantern" />}
      {wall && <FestWallGift fest={wall.fest} />}
    </g>
  );
}

/** Vor der Tür (Außenansicht). */
export function FestOutside() {
  const it = festItemAt(game, 'outside');
  return it ? <FestOutsideArt fest={it.fest} /> : null;
}

/** Theke, Wandkalender, Fundstück und Festgast (über dem Hintergrund, als Knöpfe antippbar). */
export function FestFront() {
  const { L, fill } = useL();
  const f = activeFestival();
  const left = festItemAt(game, 'counterL');
  const right = festItemAt(game, 'counterR');
  const hol = holidayToday(game);
  const drift = game.fest.drift;
  const week = weekEvent(game);
  const golden = game.fest.stamps.length >= WEEK_IDS.length;
  const dot = festBadge(game) || (!!week && game.fest.week?.id === week && !game.fest.week.done && false);
  const onDrift = () => {
    unlockAudio();
    const n = catchDrift(game);
    if (n && f) {
      play('catch');
      buzz(15);
      toast(fill(L.feste.got, { n, token: n === 1 ? FL(L, f.id).tokenOne : FL(L, f.id).token }), 'good', 'fest-drift');
    }
    notify();
  };
  const label = f ? `${L.feste.title}: ${FL(L, f.id).name}` : week ? `${L.feste.title}: ${weekName(L, week)}` : L.feste.title;
  return (
    <>
      {left && <span class={`fest-counter fc-l fc-${left.id.replace(':', '-')}`} aria-hidden="true"><FestCounterArt id={left.id} /></span>}
      {right && <span class={`fest-counter fc-r fc-${right.id.replace(':', '-')}`} aria-hidden="true"><FestCounterArt id={right.id} /></span>}
      {hol === 'birthday' && <span class="fest-counter fc-cake" aria-hidden="true"><FestCounterArt id="birthday" /></span>}
      {!festEnv.off && (
        <button type="button" class={`wall-calendar ${dot ? 'has-dot' : ''}`} aria-label={label} title={label}
          onClick={() => { unlockAudio(); play('page'); openModal({ kind: 'fest' }); }}>
          <WallCalendarArt fest={f?.id ?? null} week={week} golden={golden} day={festNow().getDate()} />
        </button>
      )}
      {drift && f && drift.kind === f.id && (
        <button key={drift.until} type="button" class={`fest-drift fd-${f.id}`} style={{ left: `${drift.x * 100}%`, top: `${drift.y * 100}%` }}
          aria-label={L.feste.drift} title={L.feste.drift} onClick={onDrift}>
          <span class="fest-drift-in"><FestToken fest={f.id} /></span>
        </button>
      )}
      {f && visitReady(game) && <FestVisitor fest={f.id} />}
    </>
  );
}

function FestVisitor({ fest }: { fest: FestId }) {
  const { L, fill } = useL();
  const guest = FL(L, fest).guest;
  const label = fill(L.feste.visitBubble, { guest });
  return (
    <div class={`fest-visitor fv-${fest}`}>
      <button type="button" class="bubble fest-bubble" aria-label={label} title={label}
        onClick={() => { unlockAudio(); play('page'); openModal({ kind: 'festVisit' }); }}>
        <svg viewBox="0 0 40 30" width="40" height="30" aria-hidden="true"><path d="M4 4 h32 v16 h-20 l-8 7 v-7 h-4 z" fill="#FFFFFF" stroke="#3B2A2F" stroke-width="3" stroke-linejoin="round" /><circle cx="13" cy="12" r="2" fill="#3B2A2F" /><circle cx="20" cy="12" r="2" fill="#3B2A2F" /><circle cx="27" cy="12" r="2" fill="#3B2A2F" /></svg>
      </button>
      <span class="fest-visitor-walk"><FestGuestArt fest={fest} step={visitsDone(game, fest)} class="fest-visitor-art" /></span>
    </div>
  );
}

/** Zusatz für die Tagestafel: Festspruch statt Alltagsspruch, und das Ereignis als Schlagwort. */
export function festBoard(L: L, idx: (n: number) => number): { tag: string | null; line: string | null } {
  const f = activeFestival();
  const hol = holidayToday(game);
  const w = weekEvent(game);
  const tag = [f ? FL(L, f.id).name : w ? weekName(L, w) : null, hol ? L.feste.holidayShort[hol] : null].filter(Boolean).join(' · ') || null;
  const lines = f ? FL(L, f.id).board : null;
  return { tag, line: lines ? lines[idx(lines.length)] : null };
}

// ---------- Ereignisse (Postkarten) ----------

export function handleFestEvent(e: Extract<GameEvent, { type: 'fest' }>, L: L): void {
  if (e.kind === 'start') {
    const f = FL(L, e.id as FestId);
    play('discover');
    toast(fillText(L.feste.postcard.start, { fest: f.name }), 'good', 'fest-start');
  } else if (e.kind === 'visit') {
    play('arrival');
    toast(fillText(L.feste.postcard.visit, { guest: FL(L, e.id as FestId).guest }), 'good', 'fest-visit');
  } else if (e.kind === 'week') {
    toast(fillText(L.feste.postcard.week, { name: weekName(L, e.id as WeekId) }), 'info', 'fest-week');
  } else if (e.kind === 'weekDone') {
    play('discover');
    toast(fillText(L.feste.postcard.weekDone, { name: weekName(L, e.id as WeekId) }), 'good', 'fest-week');
  } else if (e.kind === 'holiday') {
    play('discover');
    openModal({ kind: 'festHoliday', id: e.id as HolidayId });
  }
}

// ---------- Aufgabenbuch ----------

export type FestFace = { fest: FestId } | { week: WeekId };
export interface FestTaskRow { key: string; face: FestFace; title: string; sub?: string; progress?: { n: number; total: number }; now: boolean; btn?: { label: string } }

export function festTaskRows(L: L, fill: Fill): FestTaskRow[] {
  const rows: FestTaskRow[] = [];
  const f = activeFestival();
  if (f) {
    const T = FL(L, f.id);
    if (visitReady(game)) rows.push({ key: 'fest-visit', face: { fest: f.id }, now: true, title: fill(L.feste.taskVisit, { guest: T.guest }), btn: { label: L.feste.listen } });
    const next = f.items.find((i) => !i.gift && !hasFestItem(game, i.id));
    rows.push({
      key: 'fest-tokens', face: { fest: f.id }, now: false, title: fill(L.feste.taskFest, { fest: T.name, n: game.fest.earned[f.id] ?? 0, token: T.token }),
      sub: next ? itemText(L, next.id).name : undefined, progress: next ? { n: Math.min(tokens(game, f.id), next.cost), total: next.cost } : undefined,
    });
  }
  const w = weekEvent(game);
  const st = game.fest.week;
  if (w && st && st.id === w && !st.done) {
    rows.push({ key: 'fest-week', face: { week: w }, now: false, title: fill(L.feste.taskWeek, { goal: weekGoal(L, w) }), sub: weekName(L, w), progress: { n: Math.min(st.prog, WEEK_GOALS[w]), total: WEEK_GOALS[w] } });
  }
  return rows;
}

export function FestFaceArt({ face, class: cls }: { face: FestFace; class?: string }) {
  if ('fest' in face) return <FestGuestArt fest={face.fest} step={visitsDone(game, face.fest)} class={cls} />;
  return <WeekIcon id={face.week} class={cls} />;
}

// ---------- Festkalender ----------

function YearRing({ now }: { now: Date }) {
  const { L } = useL();
  const day = (m: number, d: number) => (new Date(2001, m - 1, d).getTime() - new Date(2001, 0, 1).getTime()) / 86_400_000;
  const ang = (m: number, d: number) => (day(m, d) / 365) * 360 - 90;
  const pt = (a: number, r: number) => [100 + r * Math.cos((a * Math.PI) / 180), 100 + r * Math.sin((a * Math.PI) / 180)];
  const arc = (a1: number, a2: number, r: number) => {
    let b = a2;
    if (b < a1) b += 360;
    const [x1, y1] = pt(a1, r); const [x2, y2] = pt(b, r);
    return `M${x1} ${y1} A${r} ${r} 0 ${b - a1 > 180 ? 1 : 0} 1 ${x2} ${y2}`;
  };
  const nowA = ang(now.getMonth() + 1, Math.min(28, now.getDate()) + (now.getDate() > 28 ? (now.getDate() - 28) : 0));
  const [nx, ny] = pt(nowA, 62);
  return (
    <svg class="year-ring" viewBox="0 0 200 200" role="img" aria-label={L.feste.yearTitle}>
      <circle cx="100" cy="100" r="78" fill="var(--card)" stroke="var(--line)" stroke-width="3" />
      {L.feste.months.map((m, i) => {
        const a = ang(i + 1, 15);
        const [x, y] = pt(a, 92);
        const [t1x, t1y] = pt(ang(i + 1, 1), 72); const [t2x, t2y] = pt(ang(i + 1, 1), 82);
        return (
          <g key={m}>
            <path d={`M${t1x} ${t1y} L${t2x} ${t2y}`} stroke="var(--line)" stroke-width="2" />
            <text x={x} y={y + 3.5} text-anchor="middle" font-size="9.5" font-weight="700" fill="currentColor">{m}</text>
          </g>
        );
      })}
      {FESTIVALS.map((f) => {
        const a1 = ang(...f.from); const a2 = ang(...f.to);
        const mid = a1 + (((a2 < a1 ? a2 + 360 : a2) - a1) / 2);
        const [ix, iy] = pt(mid, 77);
        return (
          <g key={f.id}>
            <path d={arc(a1, a2, 77)} fill="none" stroke={f.color} stroke-width="11" stroke-linecap="round" />
            <circle cx={ix} cy={iy} r="10" fill="#FFFDF6" stroke="#3B2A2F" stroke-width="2" />
            <svg x={ix - 8} y={iy - 8} width="16" height="16" viewBox="0 0 48 48"><FestTokenInner fest={f.id} /></svg>
          </g>
        );
      })}
      <path d={`M100 100 L${nx} ${ny}`} stroke="currentColor" stroke-width="3.5" stroke-linecap="round" />
      <circle cx="100" cy="100" r="6" fill="#E9A23B" stroke="currentColor" stroke-width="2" />
    </svg>
  );
}

function FestTokenInner({ fest }: { fest: FestId }) {
  return <FestToken fest={fest} width="48" height="48" />;
}

export function FestCalendar() {
  const { L, fill, ft } = useL();
  const now = festNow();
  const f = activeFestival(now);
  const w = weekEvent(game, now);
  const upcoming = festivalsByDate(now).filter((x) => x.id !== f?.id).slice(0, 3);
  const memories = FESTIVALS.filter((x) => FEST_ITEMS.some((i) => i.fest === x.id && hasFestItem(game, i.id)) || visitsDone(game, x.id) > 0);
  return (
    <Modal title={L.feste.title} wide>
      <div class="fest-cal">
        <div class="fest-top">
          <YearRing now={now} />
          <div class="fest-top-text">
            <p class="muted small-text">{dateText(L, now)} {now.getFullYear()}</p>
            {f ? (<>
              <h3 class="fest-name" style={{ '--fest': f.color }}>{FL(L, f.id).name}</h3>
              <p class="small-text"><strong>{daysLeft(f, now) === 0 ? L.feste.runsLast : fill(L.feste.runs, { n: daysLeft(f, now) })}</strong> · {L.feste.mood}</p>
              <p class="fest-intro">{FL(L, f.id).intro}</p>
              <p class="muted small-text">{FL(L, f.id).origin}</p>
              <p class={`small-text ${festSpecial(f, now) ? 'fest-special-on' : 'muted'}`}>{festSpecial(f, now) ? `${L.feste.special}: ` : ''}{FL(L, f.id).specialText}</p>
            </>) : (
              <p>{L.feste.calm}</p>
            )}
            {(() => { const h = holidayToday(game, now); return h ? <p class="fest-holiday-tag"><strong>{L.feste.holidayShort[h]}</strong></p> : null; })()}
          </div>
        </div>

        {f && <FestNow f={f} />}

        {w && <WeekCard id={w} />}
        {!w && f && <p class="muted small-text">{L.feste.weekPaused}</p>}

        <section class="fest-sec">
          <h3>{L.feste.nextTitle}</h3>
          <ul class="fest-next">
            {upcoming.map((x) => {
              const n = daysUntil(x, now);
              return (
                <li key={x.id} style={{ '--fest': x.color }}>
                  <span class="fest-next-icon"><FestToken fest={x.id} /></span>
                  <span><strong>{FL(L, x.id).name}</strong><br /><span class="muted small-text">{rangeText(L, x)}</span></span>
                  <span class="fest-next-when">{n === 1 ? L.feste.tomorrow : fill(L.feste.inDays, { n })}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section class="fest-sec">
          <h3>{L.feste.memTitle}</h3>
          {memories.length === 0 && <p class="muted small-text">{L.feste.memNone}</p>}
          {memories.map((x) => (
            <div key={x.id} class="fest-mem">
              <p><strong>{FL(L, x.id).name}</strong> <span class="muted small-text">{fill(L.feste.memLine, { n: x.items.filter((i) => hasFestItem(game, i.id)).length, v: visitsDone(game, x.id) })}</span></p>
              <div class="fest-mem-items">
                {x.items.filter((i) => hasFestItem(game, i.id)).map((i) => (
                  <div key={i.id} class="fest-mem-item">
                    <span class="fest-item-icon"><FestItemIcon id={i.id} /></span>
                    <span class="fest-mem-name">{itemText(L, i.id).name}</span>
                    <label class="check small-text">
                      <input type="checkbox" checked={game.fest.yearRound.includes(i.id)} onChange={() => { toggleFestYearRound(game, i.id); notify(); }} />
                      <span>{L.feste.yearRound}</span>
                    </label>
                    <label class="check small-text">
                      <input type="checkbox" checked={game.fest.hidden.includes(i.id)} onChange={() => { toggleFestHidden(game, i.id); notify(); }} />
                      <span>{L.feste.hidden}</span>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
        <p class="muted small-text">{L.feste.keep}</p>
      </div>
      {void ft}
    </Modal>
  );
}

function FestNow({ f }: { f: FestDef }) {
  const { L, fill, ft } = useL();
  const T = FL(L, f.id);
  const have = tokens(game, f.id);
  const done = visitsDone(game, f.id);
  const block = visitBlocker(game);
  const onMenu = festTeaOnMenu(game, f);
  const ing = L.ingredients[f.ingredient];
  const buy = (id: string) => {
    if (buyFestItem(game, id)) {
      play('buy');
      toast(fill(L.feste.boughtToast, { name: itemText(L, id).name }), 'good');
      notify();
    }
  };
  return (
    <>
      <section class="fest-sec fest-tokens-sec" style={{ '--fest': f.color }}>
        <div class="fest-have">
          <span class="fest-have-icon"><FestToken fest={f.id} /></span>
          <strong>{fill(L.feste.have, { n: have, token: have === 1 ? T.tokenOne : T.token })}</strong>
        </div>
        <details class="fest-how">
          <summary>{fill(L.feste.howTitle, { token: T.token })}</summary>
          <ul>{L.feste.how.map((h, i) => <li key={i}>{fill(h, { ing })}</li>)}</ul>
        </details>
      </section>

      <div class="fest-grid">
        <section class="fest-sec fest-guest">
          <h3>{L.feste.guestTitle}</h3>
          <div class="fest-guest-row">
            <span class="fest-guest-art"><FestGuestArt fest={f.id} step={done} /></span>
            <div>
              <p><strong>{T.guest}</strong></p>
              <p class="small-text">{T.guestBlurb}</p>
              <p class="fest-pips" aria-label={fill(L.feste.visitOf, { n: done })}>{Array.from({ length: VISITS }, (_, i) => <span key={i} class={i < done ? 'on' : ''} />)}</p>
              {visitReady(game) ? (
                <button type="button" class="btn primary small" onClick={() => { closeModal(); openModal({ kind: 'festVisit' }); }}>{L.feste.listen}</button>
              ) : done >= VISITS ? <p class="small-text muted">{L.feste.visitDone}</p>
                : block && block.tokens > 0 ? <p class="small-text muted">{fill(L.feste.visitTokens, { n: block.tokens, token: T.token })}</p>
                : block && block.ms > 0 ? <p class="small-text muted">{fill(L.feste.visitWait, { t: ft(block.ms / 1000) })}</p> : null}
            </div>
          </div>
        </section>

        <section class="fest-sec fest-tea">
          <h3>{L.feste.teaTitle}</h3>
          <p><strong>{T.tea}</strong></p>
          <p class="small-text">{T.teaBlurb}</p>
          {onMenu ? <p class="small-text fest-ok">{fill(L.feste.teaOn, { token: T.token })}</p> : (<>
            <p class="small-text">{fill(L.feste.teaOff, { ing })} <em>{L.temps[f.recipe.temp]}, {recipeName(f.recipe, L)}</em></p>
            <button type="button" class="btn small" onClick={() => { closeModal(); openModal({ kind: 'brewing' }); }}>{L.feste.toBrew}</button>
          </>)}
          <p class="muted small-text">{L.feste.teaAfter}</p>
        </section>
      </div>

      <section class="fest-sec">
        <h3>{L.feste.shopTitle}</h3>
        <div class="fest-shop">
          {f.items.map((i) => {
            const own = hasFestItem(game, i.id);
            const t = itemText(L, i.id);
            return (
              <div key={i.id} class={`fest-item ${own ? 'own' : ''}`}>
                <span class="fest-item-icon"><FestItemIcon id={i.id} /></span>
                <span class="fest-item-text">
                  <strong>{t.name}</strong>
                  <span class="small-text muted">{L.feste.places[i.place]} · {t.desc}</span>
                </span>
                {own ? <span class="fest-item-own">{L.feste.owned}</span>
                  : i.gift ? <span class="small-text muted fest-item-lock">{L.feste.giftLocked}</span>
                  : <button type="button" class="btn small" disabled={have < i.cost} onClick={() => buy(i.id)}>
                      <span class="fest-cost-icon"><FestToken fest={f.id} /></span>{fill(L.feste.buy, { n: i.cost })}
                    </button>}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

/** Kleines Bild eines Feststücks (für Bude und Erinnerungen). */
function FestItemIcon({ id }: { id: string }) {
  const it = festItem(id)!;
  if (it.place === 'counterL' || it.place === 'counterR') return <FestCounterArt id={id} />;
  if (it.place === 'wall') return <svg viewBox="260 10 64 76" aria-hidden="true"><FestWallGift fest={it.fest} /></svg>;
  if (it.place === 'outside') return <svg viewBox="582 296 146 110" aria-hidden="true"><FestOutsideArt fest={it.fest} /></svg>;
  if (it.place === 'ceiling') return <svg viewBox="60 0 150 70" aria-hidden="true"><g><FestCeiling fest={it.fest} /></g></svg>;
  return (
    <svg viewBox="250 0 300 300" aria-hidden="true">
      <circle cx="400" cy="150" r="126" fill="#C8693F" stroke="#3B2A2F" stroke-width="5" />
      <circle cx="400" cy="150" r="104" fill="#2E2F5B" />
      {id === 'lantern:moon' ? <FestMoon /> : null}
      <FestWindowFrame fest={it.fest} />
    </svg>
  );
}

function WeekCard({ id }: { id: WeekId }) {
  const { L, fill } = useL();
  const st = game.fest.week;
  const prog = st && st.id === id ? st.prog : 0;
  const done = !!st && st.id === id && st.done;
  const goal = WEEK_GOALS[id];
  const mon = weekStart(festNow());
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
  return (
    <section class="fest-sec fest-week">
      <h3>{L.feste.weekTitle}</h3>
      <div class="fest-week-row">
        <span class="fest-week-icon"><WeekIcon id={id} /></span>
        <div>
          <p><strong>{weekName(L, id)}</strong> <span class="muted small-text">{fill(L.feste.weekRange, { a: dateText(L, mon), b: dateText(L, sun) })}</span></p>
          <p class="small-text">{weekEffect(L, id)}</p>
          <p class="small-text"><strong>{L.feste.weekGoal}:</strong> {weekGoal(L, id)}</p>
          <div class="bar" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(prog, goal)}><span style={{ width: `${Math.min(100, (prog / goal) * 100)}%` }} /></div>
          <p class="small-text muted">{done ? L.feste.weekDone : `${Math.min(prog, goal)} / ${goal} · ${L.feste.weekReward}`}</p>
        </div>
      </div>
      <p class="small-text"><strong>{fill(L.feste.stamps, { n: game.fest.stamps.length })}</strong></p>
      <div class="fest-stamps">
        {WEEK_IDS.map((x) => (
          <span key={x} class={`fest-stamp ${game.fest.stamps.includes(x) ? 'on' : ''}`} title={L.feste.week[x].name.replace(': {name}', '')}>
            <WeekIcon id={x} />
          </span>
        ))}
      </div>
      <p class="muted small-text">{L.feste.stampsHint}</p>
    </section>
  );
}

// ---------- Besuch des Festgasts ----------

export function FestVisit() {
  const { L, fill } = useL();
  const f = activeFestival();
  const [picked, setPicked] = useState<number | null>(null);
  const [step] = useState(() => (f ? visitsDone(game, f.id) : 0));
  if (!f) return null;
  const T = FL(L, f.id);
  const v = T.visits[Math.min(step, T.visits.length - 1)];
  const answer = (i: number) => {
    if (picked !== null) return;
    unlockAudio();
    const gift = finishVisit(game, i);
    setPicked(i);
    play('page');
    if (gift) { play('discover'); toast(fill(L.feste.boughtToast, { name: itemText(L, gift).name }), 'good'); }
    notify();
  };
  return (
    <Modal title={`${T.guest} · ${fill(L.feste.visitOf, { n: step + 1 })}`}>
      <div class={`story fest-story fs-${f.id}`}>
        <span class="story-art"><FestGuestArt fest={f.id} step={picked !== null ? step + 1 : step} /></span>
        <div>
          {v.lines.map((line, i) => <p key={i}>{line}</p>)}
        </div>
      </div>
      {picked === null ? (
        <div class="story-choices" role="group" aria-label={v.ask}>
          <p class="choice-label">{v.ask}</p>
          {v.choices.map((c, i) => <button key={i} type="button" class="btn choice" onClick={() => answer(i)}>{c}</button>)}
        </div>
      ) : (
        <div class="story-reply" role="status">
          <p class="muted small-text">{L.ui.answered} <em>{v.choices[picked]}</em></p>
          <p class="reply-line">{v.answers[picked]}</p>
          {step + 1 >= VISITS && (() => { const g = f.items.find((i) => i.gift)!; return <p class="fest-gift-line"><span class="fest-item-icon"><FestItemIcon id={g.id} /></span> <strong>{fill(L.feste.gift, { guest: T.guest })}:</strong> {itemText(L, g.id).name}</p>; })()}
          <button type="button" class="btn primary" onClick={closeModal}>{L.feste.farewell}</button>
        </div>
      )}
    </Modal>
  );
}

// ---------- Feiertag ----------

export function FestHoliday({ id }: { id: HolidayId }) {
  const { L, fill } = useL();
  const t = L.feste.holiday[id];
  const guests = SPECIES.filter((sp) => (game.arrived[sp.id] ?? -1) >= 0).length;
  return (
    <Modal title={t.title}>
      <div class={`fest-holiday fh-${id}`}>
        <span class="fest-holiday-art">{id === 'birthday' ? <FestCounterArt id="birthday" /> : <WeekIcon id={id === 'teaday' ? 'teapot' : 'comet'} />}</span>
        <p class="fest-postcard-text">{fill(t.text, { n: Math.max(1, shopAge(game)) })}</p>
      </div>
      {void guests}
      <button type="button" class="btn primary" onClick={closeModal}>{L.ui.continue}</button>
    </Modal>
  );
}

/** Für das Mehr-Menü und Abzeichen. */
export function festDot(): boolean {
  return settings.festivals !== false && festBadge(game);
}
