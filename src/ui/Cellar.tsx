// v1.17 Teekeller: Regal mit Tonkrügen, in denen Tee in echter Zeit reift.
import { useEffect, useState } from 'preact/hooks';
import {
  CELLAR_BOOK_SIZE, CELLAR_LEGEND_BONUS, CELLAR_MAX_SLOTS, CELLAR_MAX_STAGE, CELLAR_STAGES, CellarSlot,
  cellarLegends, cellarNextIn, cellarNotes, cellarProgress, cellarReward, cellarSlotCount, cellarStage, markCellarSeen, openTea, refineTea, storeTea, syncCellar,
} from '../game/cellar';
import { SIGNATURES } from '../game/data';
import { checkAchievements } from '../game/engine';
import { game, notify } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { sigText } from './text';
import { TEA_COLORS } from './cups';
import { toast } from './uistate';
import { FAR_ITEMS, FarItem } from '../game/expeditions';
import { FarIcon } from './Expeditions';
import { PlaceIntro } from './Intro';
import { introSeen } from './collections';
import { fmtPercent } from '../i18n/numbers';

const INK = '#3B2A2F';
const CLAY = ['#C8693F', '#B07A4A', '#8A5A3C', '#A99BD6', '#5B7DB8'];

/** Ein Tonkrug: je reifer, desto mehr Sterne und Glanz. */
function Jar({ slot, stage, i }: { slot: CellarSlot | null; stage: number; i: number }) {
  const def = slot ? SIGNATURES.find((x) => x.id === slot.sig) : undefined;
  const tea = def ? TEA_COLORS[def.base] : '#FBF4E6';
  return (
    <svg viewBox="-40 -66 80 102" class={`cellar-jar st${stage} ${slot ? '' : 'empty'}`} aria-hidden="true">
      <ellipse cx="0" cy="32" rx="30" ry="5" fill="#000" opacity="0.18" />
      {slot ? (
        <g stroke={INK} stroke-width="3" stroke-linejoin="round">
          <path d="M-22 30 q-12 -30 -2 -54 h48 q10 24 -2 54 z" fill={CLAY[i % CLAY.length]} />
          <rect x="-18" y="-34" width="36" height="10" rx="3" fill="#E9A23B" />
          <path d="M-16 -40 q16 -12 32 0 v6 h-32 z" fill="#FBF4E6" />
          <rect x="-14" y="-6" width="28" height="20" rx="3" fill="#FBF4E6" stroke-width="2.5" />
          <circle cx="0" cy="4" r="6" fill={tea} stroke-width="2" />
          <path d="M-16 -18 q-4 14 0 30" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.35" />
        </g>
      ) : (
        <g stroke={INK} stroke-width="2.5" stroke-dasharray="5 5" fill="none" opacity="0.5">
          <path d="M-22 30 q-12 -30 -2 -54 h48 q10 24 -2 54 z" />
          <path d="M-6 4 h12 M0 -2 v12" stroke-dasharray="none" />
        </g>
      )}
      {slot && stage >= 4 && <circle class="cellar-glow" cx="0" cy="0" r="38" fill="#FFF3B0" opacity="0.25" />}
      {slot && Array.from({ length: stage }, (_, k) => (
        <path key={k} d="M0 -5 l1.5 3.5 l3.7 .4 l-2.8 2.5 l.8 3.6 l-3.2 -1.9 l-3.2 1.9 l.8 -3.6 l-2.8 -2.5 l3.7 -.4 z" transform={`translate(${(k - (stage - 1) / 2) * 13} -56) scale(1.2)`} fill="#FFE08A" stroke={INK} stroke-width="1" />
      ))}
    </svg>
  );
}

export function CellarModal() {
  const { L, f, fill, lang } = useL();
  const pct = (x: number) => fmtPercent(x, lang, 1);
  const T = L.keller;
  const [now, setNow] = useState(() => Date.now());
  const [picking, setPicking] = useState<number | null>(null);
  const [refining, setRefining] = useState<number | null>(null);
  const E = L.expe;
  const farStock = FAR_ITEMS.filter((it) => game.expeditions.stock[it] > 0);
  useEffect(() => {
    syncCellar(game);
    markCellarSeen(game, Date.now());
    notify();
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const hm = (ms: number) => {
    const mins = Math.max(1, Math.ceil(ms / 60_000));
    const h = Math.floor(mins / 60), m = mins % 60;
    return h > 0 ? (m > 0 ? fill(T.hm, { h, m }) : fill(T.h, { h })) : fill(T.m, { m });
  };
  const n = cellarSlotCount(game);
  const slots = game.cellar.slots.slice(0, Math.max(n, game.cellar.slots.length));
  const legends = cellarLegends(game);

  const store = (idx: number, sig: string) => {
    if (!storeTea(game, idx, sig, Date.now())) return;
    play('buy');
    toast(fill(T.stored, { tea: (sigText(sig, L)?.name ?? sig) }), 'good');
    setPicking(null);
    notify();
  };
  const refine = (idx: number, item: FarItem) => {
    const slot = game.cellar.slots[idx];
    if (!slot || !refineTea(game, idx, item, Date.now())) return;
    play('discover');
    toast(fill(E.refinedToast, { tea: (sigText(slot.sig, L)?.name ?? slot.sig) }), 'good');
    setRefining(null);
    notify();
  };
  const open = (idx: number) => {
    const slot = game.cellar.slots[idx];
    if (!slot) return;
    const st = cellarStage(slot, Date.now());
    const wasLegend = (game.cellar.best[slot.sig] ?? 0) >= CELLAR_MAX_STAGE;
    const coins = openTea(game, idx, Date.now());
    if (coins < 0) return;
    const name = (sigText(slot.sig, L)?.name ?? slot.sig);
    if (st > 0) {
      play(st >= CELLAR_MAX_STAGE ? 'discover' : 'star');
      toast(fill(T.tasted, { tea: name, n: f(coins) }), 'good');
      if (st >= CELLAR_MAX_STAGE && !wasLegend) toast(fill(T.tastedLegend, { tea: name }), 'good');
    } else play('page');
    checkAchievements(game);
    notify();
  };

  return (
    <Modal title={T.title} wide>
      <PlaceIntro id="cellar" />
      {introSeen('cellar') && <p class="muted">{T.intro}</p>}
      <p class="small-text muted">{T.stageTimes}</p>
      {(() => {
        const ripe = slots.map((x, i) => (x && cellarStage(x, now) >= CELLAR_MAX_STAGE ? i : -1)).filter((i) => i >= 0);
        return ripe.length >= 2 && <button type="button" class="btn small primary cellar-all" onClick={() => ripe.forEach(open)}>{fill(L.komfort.cellarAll, { n: ripe.length })}</button>;
      })()}
      <div class="cellar-shelf">
        {slots.map((slot, i) => {
          const st = slot ? cellarStage(slot, now) : 0;
          const name = slot ? (sigText(slot.sig, L)?.name ?? slot.sig) : T.empty;
          const [a, b] = slot ? cellarNotes(slot.sig, st, T.noteWords.length) : [0, 1];
          return (
            <div key={i} class={`cellar-slot card ${slot ? `st${st}` : 'free'}`}>
              <Jar slot={slot} stage={st} i={i} />
              <strong class="cellar-name">{name}</strong>
              {slot ? (<>
                <span class={`cellar-stage st${st}`}>{T.stages[st]}</span>
                <span class="cellar-bar" aria-hidden="true"><i style={{ width: `${cellarProgress(slot, now) * 100}%` }} /></span>
                <small class="muted">{st >= CELLAR_MAX_STAGE ? T.ripe : fill(T.nextIn, { stage: T.stages[st + 1], t: hm(cellarNextIn(slot, now)) })}</small>
                {slot.far && <span class="cellar-refined"><FarIcon item={slot.far} class="hb-ico" />{fill(E.refined, { item: E.items[slot.far].name })}</span>}
                {!slot.far && st < CELLAR_MAX_STAGE && farStock.length > 0 && <button type="button" class="btn small ghost cellar-refine" onClick={() => setRefining(i)}>{E.refine}</button>}
                {st > 0 && <small class="cellar-notes">{fill(T.notes, { a: T.noteWords[a], b: T.noteWords[b] })}</small>}
                {st > 0
                  ? <button type="button" class="btn small primary" onClick={() => open(i)}>{fill(T.taste, { n: f(cellarReward(game, slot, now)) })}</button>
                  : <button type="button" class="btn small ghost" onClick={() => open(i)}>{T.takeOut}</button>}
                <small class="muted cellar-hint">{st > 0 ? fill(T.rewardHint, { t: hm(CELLAR_STAGES[st].reward * 1000) }) : T.rewardNone}</small>
              </>) : (
                <button type="button" class="btn small" onClick={() => setPicking(i)}>{T.store}</button>
              )}
            </div>
          );
        })}
      </div>
      <p class="small-text muted">{fill(T.slots, { n, max: CELLAR_MAX_SLOTS })} · {T.slotsHint}</p>

      {picking !== null && (
        <div class="cellar-pick card" role="dialog" aria-label={T.pick}>
          <strong>{T.pick}</strong>
          {game.discovered.length ? (
            <div class="chips">
              {game.discovered.map((sig) => {
                const def = SIGNATURES.find((x) => x.id === sig);
                return (
                  <button key={sig} type="button" class="chip" onClick={() => store(picking, sig)}>
                    <span class="cellar-dot" style={{ background: def ? TEA_COLORS[def.base] : '#FBF4E6' }} aria-hidden="true" />
                    {(sigText(sig, L)?.name ?? sig)}
                    {(game.cellar.best[sig] ?? 0) > 0 && <small> · {'★'.repeat(game.cellar.best[sig])}</small>}
                  </button>
                );
              })}
            </div>
          ) : <p class="muted">{T.pickNone}</p>}
          <button type="button" class="link-btn small" onClick={() => setPicking(null)}>{T.cancel}</button>
        </div>
      )}

      {refining !== null && (
        <div class="cellar-pick card" role="dialog" aria-label={E.refinePick}>
          <strong>{E.refinePick}</strong>
          <p class="small-text muted">{E.refineHint}</p>
          <div class="chips">
            {farStock.map((it) => (
              <button key={it} type="button" class="chip" onClick={() => refine(refining, it)}>
                <FarIcon item={it} class="hb-ico" />{E.items[it].name}<small> · {game.expeditions.stock[it]}</small>
              </button>
            ))}
          </div>
          <button type="button" class="link-btn small" onClick={() => setRefining(null)}>{T.cancel}</button>
        </div>
      )}
      {farStock.length === 0 && game.expeditions.ever && <p class="small-text muted">{E.refineHint} {E.refineNone}</p>}

      <details class="cellar-book">
        <summary>{T.book} · {fill(T.bookBonus, { n: legends, max: CELLAR_BOOK_SIZE, p: pct(CELLAR_LEGEND_BONUS * legends) })}</summary>
        <p class="small-text muted">{fill(T.bookIntro, { p: pct(CELLAR_LEGEND_BONUS) })}</p>
        <ul class="cellar-list">
          {SIGNATURES.map((d) => {
            const known = game.discovered.includes(d.id);
            const best = game.cellar.best[d.id] ?? 0;
            return (
              <li key={d.id} class={`${known ? '' : 'unknown'} ${best >= CELLAR_MAX_STAGE ? 'legend' : ''}`}>
                <span class="cellar-dot" style={{ background: known ? TEA_COLORS[d.base] : '#CFC6B8' }} aria-hidden="true" />
                <span>{known ? sigText(d.id, L).name : T.bookUnknown}</span>
                <span class="cellar-stars" aria-label={known ? fill(T.stageLabel, { stage: T.stages[best] }) : undefined}>{'★'.repeat(best)}<span class="dim">{'★'.repeat(CELLAR_MAX_STAGE - best)}</span></span>
              </li>
            );
          })}
        </ul>
      </details>
    </Modal>
  );
}
