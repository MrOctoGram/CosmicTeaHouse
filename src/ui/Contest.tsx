// v1.20 Teepokal der Galaxis: Übersicht, Plakat, Vorbereitung, Eingießen auf der Bühne und die Jury-Show.
import { useEffect, useRef, useState } from 'preact/hooks';
import { SPECIES, SignatureDef, SpeciesId } from '../game/data';
import { DOUGHS, Dough, isBestPair, jarFor, lifetimeTotal, marksForLifetime, pourAccuracy, speciesDef } from '../game/engine';
import {
  ContestResult, Entry, ROUNDS, Score, TIER_GOLD, TIER_SILVER, Theme, contestDone, contestMultiplier, contestWaiting,
  currentRound, eligibleSigs, roundOpen, roundTier, roundWon, scoreEntry, silvioCards, submitEntry,
} from '../game/contest';
import { SEA_ITEMS } from '../game/pantry';
import type { CLine } from '../i18n/contest.de';
import { game, notify, settings } from '../store';
import { buzz, play, unlockAudio } from '../audio';
import { Critic, GUESTS } from './art';
import { CookieArt } from './Bakery';
import { DecorCup, PourArt, clock } from './Minigames';
import { CUP_COLORS, TEA_COLORS } from './cups';
import { Modal } from './Modal';
import { useL } from './hooks';
import { sigText } from './text';
import { closeModal, openModal, toast, ui } from './uistate';
import { Puff, Silvio, Trophy } from './contestArt';
import './contest.css';

type LL = ReturnType<typeof useL>;
const themeOf = (round: number): Theme | null => (round >= 0 ? ROUNDS[round] : game.contest.evening);
const roundName = (round: number, L: LL['L']) => (round >= 0 ? L.contest.rounds[round].name : L.contest.evening.name);

/** Was der Spieler gerade vorbereitet (überlebt das Anrichten in einem eigenen Fenster). */
const draft = { round: -2, sig: '', cookie: null as Dough | null, secret: true };

// ---------- Gespräche ----------

function Face({ who }: { who: CLine['who'] }) {
  if (who === 'narr') return null;
  if (who === 'silvio') return <Silvio class="talk-face" mood="proud" />;
  if (who === 'puff') return <Puff class="talk-face cp-puff-face" />;
  if (who === 'critic') return <Critic class="talk-face" mood="happy" />;
  const G = GUESTS[who];
  return <G class="talk-face" />;
}

function ContestTalk({ lines }: { lines: CLine[] }) {
  const { L } = useL();
  const name = (who: CLine['who']) => who === 'silvio' ? L.contest.silvio : who === 'puff' ? L.contest.puff : who === 'critic' ? L.kritik.criticName : who === 'narr' ? '' : L.species[who].regular;
  let last: CLine['who'] | null = null;
  let side = 0;
  return (
    <div class="talk cp-talk">
      {lines.map((l, i) => {
        if (l.who === 'narr') return <p key={i} class="talk-narr">{l.text}</p>;
        if (last !== null && l.who !== last) side = side ? 0 : 1;
        last = l.who;
        return (
          <div key={i} class={`talk-row ${side ? 'right' : ''} cp-who-${l.who}`}>
            <Face who={l.who} />
            <div class="talk-bubble"><span class="talk-name">{name(l.who)}</span><p>{l.text}</p></div>
          </div>
        );
      })}
    </div>
  );
}

// ---------- Übersicht ----------

/** Karte in der Aktivitäten-Zentrale. */
export function ContestCard() {
  const { L, fill } = useL();
  const T = L.contest;
  const cur = currentRound(game);
  const waiting = contestWaiting(game);
  const started = roundOpen(game, 0) || roundWon(game, 0);
  const state = !started ? T.cardLocked : waiting ? (cur < 0 ? T.evening.waiting : T.cardWaiting) : cur < 0 ? T.cardDone : fill(T.cardNext, { name: T.rounds[cur].name });
  return (
    <div class={`act-card card cp-act ${started ? '' : 'locked'} ${waiting ? 'ready' : ''}`}>
      <Trophy tier={started ? 3 : 0} class="act-icon" />
      <div class="act-main">
        <strong>{T.cardTitle}</strong>
        <span class="act-blurb">{T.cardBlurb}</span>
        <span class="act-state">{state}</span>
      </div>
      {started && <button type="button" class={`btn ${waiting ? 'primary' : 'ghost'}`} onClick={() => { closeModal(); openModal({ kind: 'contest' }); }}>{T.open}</button>}
    </div>
  );
}

function lockText(i: number, L: LL['L'], fill: LL['fill'], f: LL['f']): string {
  const T = L.contest;
  if (i > 0 && !roundWon(game, i - 1)) return T.needPrev;
  const r = ROUNDS[i];
  if (r.unlock.sigs) return fill(T.needSigs, { n: r.unlock.sigs });
  if (r.unlock.earned && game.totalEarned < r.unlock.earned) return fill(T.needEarned, { n: f(r.unlock.earned) });
  if (r.unlock.marks) {
    const have = marksForLifetime(lifetimeTotal(game), game);
    if (have < r.unlock.marks) return fill(T.needMarks, { n: r.unlock.marks, have });
  }
  return fill(T.needJudge, { name: r.judge === 'all' ? T.poster.stammtisch : L.species[r.judge].regular });
}

function Hub() {
  const { L, f, fill, pct } = useL();
  const T = L.contest;
  const cur = currentRound(game);
  const glow = contestMultiplier(game) - 1;
  const ev = game.contest.evening;
  return (
    <div class="cp-hub">
      <div class="cp-hero">
        <Silvio class="cp-hero-silvio" mood={contestDone(game) ? 'happy' : 'proud'} />
        <div>
          <p>{T.intro}</p>
          {glow > 0 && <p class="good-text"><strong>{fill(T.glow, { pct: pct(glow) })}</strong> <span class="small-text muted">{T.glowHint}</span></p>}
        </div>
        <Puff class="cp-hero-puff" />
      </div>
      {cur < 0 && (
        <div class={`card cp-round cp-evening ${ev ? 'open' : ''}`}>
          <Puff class="cp-round-trophy" />
          <div class="cp-round-main">
            <strong>{T.evening.name}</strong>
            <span class="small-text muted">{ev ? T.evening.waiting : fill(T.evening.next, { t: clock(Math.max(0, game.contest.eveningAt - game.time)) })}</span>
            {game.contest.evenings > 0 && <span class="small-text muted">{fill(T.evening.count, { n: game.contest.evenings })}</span>}
          </div>
          {ev && <button type="button" class="btn primary" onClick={() => go(-1, 'poster')}>{T.enter}</button>}
        </div>
      )}
      <ol class="cp-rounds">
        {ROUNDS.map((r, i) => {
          const open = roundOpen(game, i);
          const won = roundWon(game, i);
          const tier = roundTier(game, i);
          const next = i === cur || (i === cur + 1 && cur >= 0);
          return (
            <li key={r.id} class={`card cp-round ${open && !won ? 'open' : ''} ${won ? 'won' : ''} ${!open ? 'locked' : ''}`}>
              <Trophy tier={tier} round={i} class="cp-round-trophy" />
              <div class="cp-round-main">
                <span class="small-text muted">{fill(T.roundN, { n: i + 1 })}</span>
                <strong>{open || won || next ? T.rounds[i].name : T.locked}</strong>
                {won && <span class="small-text">{fill(T.tierPokal, { tier: T.tiers[tier - 1] })} · {fill(T.bestScore, { n: game.contest.won[i] })}</span>}
                {!won && open && (game.contest.tries[i] ?? 0) > 0 && <span class="small-text muted">{fill(T.bestScore, { n: game.contest.best[i] ?? 0 })} · {fill(T.tries, { n: game.contest.tries[i] })}</span>}
                {!open && next && <span class="small-text muted">{lockText(i, L, fill, f)}</span>}
              </div>
              {open && <button type="button" class={`btn ${won ? 'ghost' : 'primary'}`} onClick={() => go(i, 'poster')}>{won ? T.rematch : T.enter}</button>}
            </li>
          );
        })}
      </ol>
      <p class="small-text muted">{fill(T.tierHint, { s: TIER_SILVER, g: TIER_GOLD })}</p>
    </div>
  );
}

function go(round: number, view: 'poster' | 'prep' | 'hub') {
  play('page');
  if (draft.round !== round) Object.assign(draft, { round, sig: '', cookie: null, secret: true });
  closeModal();
  openModal(view === 'hub' ? { kind: 'contest' } : { kind: 'contest', round, view });
}

// ---------- Plakat ----------

function JudgeLine({ theme }: { theme: Theme }) {
  const { L, fill } = useL();
  const T = L.contest.poster;
  const j = theme.judge;
  let guest;
  if (j === 'all') {
    guest = (
      <li class="cp-judge">
        <span class="cp-judge-faces">{SPECIES.slice(0, 3).map((sp) => { const G = GUESTS[sp.id]; return <G key={sp.id} class="cp-judge-mini" />; })}</span>
        <span><strong>{T.stammtisch}</strong><small>{T.stammtischAbout}</small><small>{T.guestRole}</small></span>
      </li>
    );
  } else {
    const sp = speciesDef(j);
    const G = GUESTS[j];
    guest = (
      <li class="cp-judge">
        <G class="cp-judge-face" />
        <span>
          <strong>{L.species[j].regular}</strong>
          <small>{fill(T.likes, { likes: sp.likes.map((a) => L.aromas[a]).join(' & '), temp: L.temps[sp.temp] })} · {fill(T.dislikes, { aroma: sp.dislikes.map((a) => L.aromas[a]).join(', ') })}</small>
          <small>{T.guestRole}</small>
        </span>
      </li>
    );
  }
  return (
    <ul class="cp-jury">
      <li class="cp-judge"><Critic class="cp-judge-face" mood="neutral" /><span><strong>{T.critic}</strong><small>{T.criticRole}</small></span></li>
      {guest}
      <li class="cp-judge">
        <span class="cp-judge-faces">{(['glorbs', 'pebbles', 'squids'] as SpeciesId[]).map((id) => { const G = GUESTS[id]; return <G key={id} class="cp-judge-mini" />; })}</span>
        <span><strong>{T.crowd}</strong><small>{T.crowdRole}</small></span>
      </li>
    </ul>
  );
}

export function themeText(theme: Theme, L: LL['L']): string {
  const T = L.contest.poster;
  const temp = theme.temp ? L.temps[theme.temp] : T.anyTemp;
  const ar = theme.aromas.length ? theme.aromas.map((a) => L.aromas[a]).join(' & ') : T.anyAroma;
  return `${temp} · ${ar}`;
}

function Poster({ round }: { round: number }) {
  const { L, fill } = useL();
  const T = L.contest;
  const theme = themeOf(round);
  if (!theme) return <Hub />;
  const lines = round >= 0 ? T.rounds[round].intro : T.evening.intro;
  const first = round >= 0 && !(game.contest.tries[round] ?? 0);
  const rule = T.rules[theme.rule];
  const silvioTea = round >= 0 ? T.rounds[round].silvioTea : '';
  return (
    <div class="cp-poster-wrap">
      {first ? <ContestTalk lines={lines} /> : <details class="cp-again"><summary>{roundName(round, L)}</summary><ContestTalk lines={lines} /></details>}
      <article class="cp-poster" aria-label={roundName(round, L)}>
        <header>
          <span class="cp-poster-kicker">{round >= 0 ? `${T.title} · ${fill(T.roundN, { n: round + 1 })}` : T.house}</span>
          <h3>{roundName(round, L)}</h3>
        </header>
        <dl class="cp-poster-facts">
          <div><dt>{T.poster.theme}</dt><dd>{themeText(theme, L)}</dd></div>
          <div><dt>{T.poster.rule}</dt><dd><strong>{rule.name}:</strong> {rule.desc}</dd></div>
        </dl>
        <h4>{T.poster.jury}</h4>
        <JudgeLine theme={theme} />
        {silvioTea && <p class="cp-poster-silvio"><Silvio class="cp-mini-silvio" mood="proud" /><span>{T.poster.silvioSays} <em>{silvioTea}</em></span></p>}
      </article>
      <div class="row">
        <button type="button" class="btn" onClick={() => go(round, 'hub')}>{T.prep.back}</button>
        <button type="button" class="btn primary" onClick={() => go(round, 'prep')}>{T.prep.title}</button>
      </div>
    </div>
  );
}

// ---------- Vorbereitung ----------

interface Checks { theme: boolean; guest: boolean; home: boolean; decor: boolean; rule: boolean }
function checksOf(sc: Score): Checks {
  const p = (j: number, id: string) => sc.cards[j]?.parts.find((x) => x.id === id);
  return {
    theme: p(0, 'temp')!.pts === p(0, 'temp')!.max && p(0, 'aroma')!.pts === p(0, 'aroma')!.max,
    guest: p(1, 'taste')!.pts >= 5,
    home: p(1, 'home')!.pts > 0,
    decor: p(2, 'decor')!.pts >= 5,
    rule: sc.rule,
  };
}
const checkCount = (c: Checks) => Object.values(c).filter(Boolean).length;

function Prep({ round, onStage }: { round: number; onStage: () => void }) {
  const { L, fill } = useL();
  const T = L.contest;
  const theme = themeOf(round)!;
  const [, force] = useState(0);
  const now = Date.now();
  const sigs = eligibleSigs(game);
  const entryFor = (sig: string): Entry => ({ sig, pour: 0.85, cookie: draft.cookie, secret: draft.secret });
  const rows = sigs.map((sg) => ({ sg, c: checksOf(scoreEntry(game, theme, round, entryFor(sg.id), now)) }))
    .sort((a, b) => checkCount(b.c) - checkCount(a.c));
  if (!draft.sig && rows.length) draft.sig = rows[0].sg.id;
  const sel = sigs.find((x) => x.id === draft.sig);
  const set = (patch: Partial<typeof draft>) => { Object.assign(draft, patch); play('page'); force((x) => x + 1); };
  const doughs = DOUGHS.filter((d) => jarFor(game, d));
  const sea = SEA_ITEMS.reduce((a, it) => a + (game.pantry.items[it] ?? 0), 0);
  const guestName = theme.judge === 'all' ? T.poster.stammtisch : L.species[theme.judge].regular;
  const decorate = () => {
    if (!sel) return;
    closeModal();
    openModal({ kind: 'decorate', sig: sel.id });
    ui.queue.unshift({ kind: 'contest', round, view: 'prep' });
    notify();
  };
  const chk = (ok: boolean, text: string) => <span class={`rate-check ${ok ? 'ok' : ''}`}>{ok ? '✓' : '○'} {text}</span>;
  return (
    <div class="cp-prep">
      <p class="cp-prep-theme"><strong>{T.poster.theme}:</strong> {themeText(theme, L)} · <strong>{T.rules[theme.rule].name}:</strong> {T.rules[theme.rule].desc}</p>
      {!sigs.length && <p class="muted">{T.prep.none}</p>}
      {sigs.length > 0 && (
        <div class="cp-prep-grid">
          <div class="cp-prep-list">
            <h4>{T.prep.pick}</h4>
            <p class="small-text muted">{T.prep.pickHint}</p>
            <ul class="cp-sig-list" role="radiogroup" aria-label={T.prep.pick}>
              {rows.map(({ sg, c }) => (
                <li key={sg.id}>
                  <button type="button" role="radio" aria-checked={draft.sig === sg.id} class={`cp-sig ${draft.sig === sg.id ? 'on' : ''}`} onClick={() => set({ sig: sg.id })}>
                    <DecorCup sigId={sg.id} class="cp-sig-cup" />
                    <span class="cp-sig-text">
                      <strong>{sigText(sg.id, L).name}</strong>
                      <small>{L.temps[sg.temp]}{game.decor[sg.id] ? '' : ` · ${T.prep.noDecor}`}</small>
                      <span class="cp-checks">
                        {chk(c.theme, T.prep.checkTheme)}{chk(c.guest, fill(T.prep.checkGuest, { name: guestName }))}{c.home && chk(true, T.prep.checkHome)}{chk(c.decor, T.prep.checkDecor)}{chk(c.rule, T.prep.checkRule)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {sel && (
            <div class="cp-prep-side">
              <div class="cp-prep-cup">
                <DecorCup sigId={sel.id} class="cp-big-cup" />
                {draft.cookie && <CookieArt dough={draft.cookie} shape={jarFor(game, draft.cookie)?.shape ?? 'star'} class="cp-big-cookie" />}
              </div>
              <strong class="center">{sigText(sel.id, L).name}</strong>
              <button type="button" class="btn small" onClick={decorate}>{game.decor[sel.id] ? T.prep.redecorate : T.prep.decorate}</button>
              <fieldset class="cp-field">
                <legend>{T.prep.cookie}</legend>
                {doughs.length ? (
                  <div class="chips" role="radiogroup" aria-label={T.prep.cookie}>
                    <button type="button" role="radio" aria-checked={!draft.cookie} class={`chip ${!draft.cookie ? 'on' : ''}`} onClick={() => set({ cookie: null })}>{T.prep.cookieNone}</button>
                    {doughs.map((d) => (
                      <button key={d} type="button" role="radio" aria-checked={draft.cookie === d} class={`chip pair-chip ${draft.cookie === d ? 'on' : ''}`} onClick={() => set({ cookie: d })} title={L.v1.bakery.doughs[d].name}>
                        <CookieArt dough={d} shape={jarFor(game, d)?.shape ?? 'star'} />{L.v1.bakery.doughs[d].name}{isBestPair(sel, d) && <span class="cp-best"> ♥ {T.prep.cookieBest}</span>}
                      </button>
                    ))}
                  </div>
                ) : <p class="small-text muted">{T.prep.cookieEmpty}</p>}
              </fieldset>
              {theme.rule === 'secret' && (
                <label class="cp-field cp-secret">
                  <input type="checkbox" checked={draft.secret && sea > 0} disabled={sea === 0} onChange={(e) => set({ secret: (e.target as HTMLInputElement).checked })} />
                  <span><strong>{T.prep.secret}</strong><small>{sea ? fill(T.prep.secretHave, { n: sea }) : T.prep.secretNone}</small></span>
                </label>
              )}
              {theme.rule === 'vintage' && <p class="small-text muted">{T.prep.vintageHint}</p>}
              <div class="row">
                <button type="button" class="btn" onClick={() => go(round, 'poster')}>{T.prep.back}</button>
                <button type="button" class="btn primary" onClick={() => { unlockAudio(); play('critic'); onStage(); }}>{T.prep.toStage}</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Bühne ----------

const POUR_SPEED = 0.42;

function Stage({ round, sig, onServe }: { round: number; sig: SignatureDef; onServe: (pour: number) => void }) {
  const { L } = useL();
  const T = L.contest;
  const [level, setLevel] = useState(0);
  const [pouring, setPouring] = useState(false);
  const [done, setDone] = useState(false);
  const lv = useRef(0);
  useEffect(() => {
    if (!pouring) return;
    let last = performance.now();
    let raf = 0;
    const step = (t: number) => {
      lv.current += ((t - last) / 1000) * POUR_SPEED;
      last = t;
      setLevel(lv.current);
      if (lv.current > 1.08) { setPouring(false); setDone(true); play('click'); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [pouring]);
  const start = (e: Event) => { e.preventDefault(); if (done) return; unlockAudio(); play('page'); setPouring(true); };
  const stop = () => {
    if (!pouring) return;
    setPouring(false);
    setDone(true);
    play(lv.current <= 1 && pourAccuracy(lv.current) > 0.85 ? 'discover' : 'click');
  };
  const acc = pourAccuracy(level);
  const verdict = level > 1 ? T.stage.spill : acc > 0.85 ? T.stage.perfect : acc > 0.55 ? T.stage.good : T.stage.meh;
  const cupColor = CUP_COLORS[game.decor[sig.id]?.cup ?? 0];
  return (
    <div class="cp-stage">
      <div class="cp-spot">
        <div class="cp-spot-light" aria-hidden="true" />
        <Silvio class="cp-stage-silvio" mood={done ? (acc > 0.85 && level <= 1 ? 'nervous' : 'proud') : 'proud'} />
        <PourArt level={level} pouring={pouring} tea={TEA_COLORS[sig.base]} cupColor={cupColor} />
      </div>
      <div class="pour-side">
        <p><strong>{sigText(sig.id, L).name}</strong> · {round >= 0 ? T.rounds[round].before : ''}</p>
        <p class="small-text muted">{T.stage.hint}</p>
        <button type="button" class={`btn primary pour-btn ${pouring ? 'active' : ''}`} disabled={done}
          onPointerDown={start as unknown as (e: Event) => void} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
          onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); }} onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') stop(); }}
          onContextMenu={(e) => e.preventDefault()}>{T.stage.pour}</button>
        {done && <p role="status"><strong>{verdict}</strong></p>}
        {done && <button type="button" class="btn primary" onClick={() => onServe(Math.min(level, 1.08))}>{T.stage.serve}</button>}
      </div>
    </div>
  );
}

// ---------- Jury-Show ----------

const band = (n: number) => (n >= 8 ? 2 : n >= 5 ? 1 : 0);

function ScoreCard({ n, mine, shown }: { n: number; mine?: boolean; shown: boolean }) {
  return <span class={`cp-score ${mine ? 'mine' : 'silvio'} ${shown ? 'up' : ''}`} aria-hidden={!shown}>{shown ? n : '?'}</span>;
}

function missingLines(res: ContestResult, theme: Theme, sig: SignatureDef, L: LL['L'], fill: LL['fill']): string[] {
  const T = L.contest;
  const out: string[] = [];
  const name = theme.judge === 'all' ? T.poster.stammtisch : L.species[theme.judge].regular;
  for (const c of res.score.cards) for (const p of c.parts) {
    if (p.pts >= p.max) continue;
    if (p.id === 'rule') { if (c.judge === 'critic') out.push(fill(T.missing.rule, { rule: `${T.rules[theme.rule].name} (${T.rules[theme.rule].desc})` })); continue; }
    if (p.id === 'temp') out.push(fill(T.missing.temp, { temp: L.temps[theme.temp!], yours: L.temps[sig.temp] }));
    else if (p.id === 'aroma') out.push(fill(T.missing.aroma, { aromas: theme.aromas.map((a) => L.aromas[a]).join(' & ') }));
    else if (p.id === 'taste') {
      if (theme.judge === 'all') out.push(T.missing.tasteAll);
      else { const sp = speciesDef(theme.judge); out.push(fill(T.missing.taste, { name, likes: sp.likes.map((a) => L.aromas[a]).join(' & '), temp: L.temps[sp.temp], dislike: sp.dislikes.map((a) => L.aromas[a]).join(', ') })); }
    } else if (p.id === 'home') out.push(theme.judge === 'all' ? T.missing.homeAll : fill(T.missing.home, { species: L.species[theme.judge].name, name }));
    else out.push(T.missing[p.id as 'pour' | 'decor' | 'stars' | 'cookie']);
  }
  return out;
}

function Show({ round, sig, res, onAgain }: { round: number; sig: SignatureDef; res: ContestResult; onAgain: () => void }) {
  const { L, f, fill } = useL();
  const T = L.contest;
  const theme = themeOf(round) ?? ROUNDS[0];
  const steps = 6;
  const [step, setStep] = useState(settings.reduceMotion ? steps + 1 : 0);
  const sil = silvioCards(res.silvio);
  useEffect(() => {
    if (step > steps) return;
    const id = setTimeout(() => {
      setStep((x) => x + 1);
      if (step < steps) play(step % 2 ? 'ding' : 'page');
      else if (res.win) { play('discover'); buzz([30, 60, 30]); } else play('click');
    }, step === 0 ? 700 : 950);
    return () => clearTimeout(id);
  }, [step]);
  const finished = step > steps;
  const mineSum = res.score.cards.reduce((a, c, j) => a + (step >= 2 * j + 2 ? c.total : 0), 0);
  const silSum = sil.reduce((a, n, j) => a + (step >= 2 * j + 1 ? n : 0), 0);
  const judgeFace = (j: number) => {
    if (j === 0) return <Critic class="cp-show-face" mood={finished && res.score.cards[0].total >= 8 ? 'happy' : 'neutral'} />;
    if (j === 1) { if (theme.judge === 'all') { const G = GUESTS.glorbs; return <G class="cp-show-face" />; } const G = GUESTS[theme.judge]; return <G class="cp-show-face" />; }
    const G = GUESTS.pebbles;
    return <span class="cp-show-crowd"><G class="cp-show-face" /></span>;
  };
  const judgeName = (j: number) => j === 0 ? L.kritik.criticName : j === 1 ? (theme.judge === 'all' ? T.poster.stammtisch : L.species[theme.judge].regular) : T.poster.crowd;
  const quotes = [T.quotes.critic, T.quotes.guest, T.quotes.crowd];
  const tie = res.win && res.score.total === res.silvio;
  const lines = round >= 0 && res.win && res.first ? T.rounds[round].win : null;
  const miss = finished ? missingLines(res, theme, sig, L, fill) : [];
  return (
    <div class="cp-show">
      <div class="cp-duel">
        <div class="cp-side">
          <Silvio class="cp-duel-face" mood={finished ? (res.win ? 'sad' : 'happy') : 'proud'} />
          <span class="cp-side-name">{T.show.silvio}</span>
          <span class="cp-sum" aria-live="polite">{silSum}</span>
        </div>
        <span class="cp-vs">vs</span>
        <div class="cp-side mine">
          <DecorCup sigId={sig.id} class="cp-duel-face" />
          <span class="cp-side-name">{T.show.you}</span>
          <span class="cp-sum" aria-live="polite">{mineSum}</span>
        </div>
      </div>
      <ul class="cp-judges">
        {res.score.cards.map((c, j) => (
          <li key={c.judge} class={`cp-jrow ${step >= 2 * j + 1 ? 'active' : ''}`}>
            {judgeFace(j)}
            <div class="cp-jmain">
              <strong>{judgeName(j)}</strong>
              <small class="muted">{step >= 2 * j + 2 ? quotes[j][band(c.total)] : step >= 2 * j + 1 ? fill(T.show.tasting, { name: judgeName(j) }) : '…'}</small>
            </div>
            <ScoreCard n={sil[j]} shown={step >= 2 * j + 1} />
            <ScoreCard n={c.total} mine shown={step >= 2 * j + 2} />
          </li>
        ))}
      </ul>
      {!finished && <button type="button" class="btn ghost small" onClick={() => setStep(steps + 1)}>{T.show.skip}</button>}
      {finished && (
        <div class={`cp-result ${res.win ? 'win' : 'lose'}`} role="status">
          <h3>{tie ? T.show.tie : res.win ? T.show.win : T.show.lose}</h3>
          {res.win && res.tier > 0 && (res.first || res.tier > res.prevTier) && (
            <p class="cp-trophy-line"><Trophy tier={res.tier} class="cp-result-trophy" />{fill(res.first ? T.show.newTrophy : T.show.better, { tier: T.tiers[res.tier - 1] })}</p>
          )}
          {res.coins > 0 && <p class="good-text">{fill(res.consolation ? T.show.consolation : T.show.coins, { n: f(res.coins) })}</p>}
          {round < 0 && res.win && <p>{T.evening.win}</p>}
          {lines && <ContestTalk lines={lines} />}
          {!res.win && round >= 0 && <ContestTalk lines={[{ who: 'silvio', text: T.rounds[round].lose }]} />}
          {res.win && res.first && round >= 0 && <p class="small-text muted">{T.show.trophyShelf}</p>}
          <details class="cp-miss" open={!res.win}>
            <summary>{T.show.whatCost}</summary>
            {miss.length ? <ul>{miss.map((m, i) => <li key={i}>{m}</li>)}</ul> : <p>{T.show.allGood}</p>}
          </details>
          <div class="row">
            {(!res.win || round >= 0) && <button type="button" class="btn" onClick={onAgain}>{T.show.again}</button>}
            <button type="button" class="btn primary" onClick={() => go(round, 'hub')}>{T.show.close}</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Fenster ----------

export function ContestModal({ round, view }: { round?: number; view?: 'poster' | 'prep' }) {
  const { L, fill } = useL();
  const T = L.contest;
  const [phase, setPhase] = useState<'prep' | 'stage' | 'show'>('prep');
  const [res, setRes] = useState<ContestResult | null>(null);
  if (round === undefined || (round >= 0 && !roundOpen(game, round)) || (round < 0 && !game.contest.evening && !res)) {
    return <Modal title={T.title} wide><Hub /></Modal>;
  }
  if (draft.round !== round) Object.assign(draft, { round, sig: '', cookie: null, secret: true });
  const sig = eligibleSigs(game).find((x) => x.id === draft.sig);
  const title = round >= 0 ? `${fill(T.roundN, { n: round + 1 })} · ${T.rounds[round].name}` : T.evening.name;
  let body;
  if (view !== 'prep') body = <Poster round={round} />;
  else if (phase === 'stage' && sig) body = <Stage round={round} sig={sig} onServe={(pour) => {
    const r = submitEntry(game, round, { sig: sig.id, pour, cookie: draft.cookie, secret: draft.secret }, Date.now());
    if (!r) { toast(T.prep.none); setPhase('prep'); return; }
    setRes(r);
    setPhase('show');
    notify();
  }} />;
  else if (phase === 'show' && sig && res) body = <Show round={round} sig={sig} res={res} onAgain={() => { setRes(null); setPhase('prep'); }} />;
  else body = <Prep round={round} onStage={() => setPhase('stage')} />;
  return <Modal title={title} wide>{body}</Modal>;
}

/** Hinweis bei einem neuen Plakat. */
export function contestToast(round: number, L: LL['L'], fill: LL['fill']): void {
  if (round < 0) { toast(L.contest.evening.toast, 'good', 'contest'); return; }
  toast(round === 0 ? L.contest.toastFirst : fill(L.contest.toastOpen, { name: L.contest.rounds[round].name }), 'good', 'contest');
}

