// v1.15 Talentbaum: drei Bäume mit Punkten aus dem eigenen Spiel, dazu die Werkzeuge der Meisterschaft.
import { useState, useEffect } from 'preact/hooks';
import { MASTERY_GAMES, MASTERY_TOOLS, masteryLevel } from '../game/engine';
import {
  TALENTS, TALENT_SOURCES, TALENT_TREES, TIER_NEED, TalentDef, TalentTree, canLearn, learnTalent, resetTalents, talentFree, talentMaxPoints,
  talentPoints, talentRank, tierOpen,
} from '../game/talents';
import { game, notify } from '../store';
import { play } from '../audio';
import { Modal } from './Modal';
import { useL } from './hooks';
import { ToolGlyph } from './Mastery';
import { PlaceIntro } from './Intro';
import { introSeen } from './collections';

const ICONS: Record<string, string> = {
  steep: '🫖', warmHands: '✋', regularsJoy: '💌', longBrew: '⏳', grandTeahouse: '🏮',
  mgReward: '🧺', mgXp: '📖', mgCooldown: '⏱️', mgMaster: '🏅',
  pLeaves: '🍃', pShield: '🛡️', pDiscount: '🔧', pBounty: '🪙', pVeteran: '⚓',
};
const TREE_ICONS: Record<TalentTree, string> = { shop: '🫖', games: '🧺', pirates: '🏴‍☠️' };
const ABSOLUTE = new Set(['pLeaves', 'pShield']);

export function TalentsModal({ tree: start }: { tree?: TalentTree }) {
  const { L, f, fill, pct } = useL();
  const T = L.talente;
  const [tree, setTree] = useState<TalentTree>(start ?? 'shop');
  useEffect(() => { if (start) setTree(start); }, [start]);
  const free = talentFree(game, tree);
  const total = talentPoints(game, tree);

  const value = (d: TalentDef, rank: number) => {
    const v = d.step * rank;
    return T.talents[d.id].fmt.replace('{v}', ABSOLUTE.has(d.id) ? String(v) : pct(v));
  };
  const learn = (d: TalentDef) => {
    if (!learnTalent(game, d.id)) return;
    play('upgrade');
    notify();
  };

  return (
    <Modal title={T.title} wide>
      <PlaceIntro id="talents" />
      {introSeen('talents') && <p class="muted">{T.intro}</p>}
      <div class="talent-tabs" role="tablist">
        {TALENT_TREES.map((t) => {
          const n = talentFree(game, t);
          return (
            <button key={t} type="button" role="tab" aria-selected={tree === t} class={`talent-tab tree-${t}`} onClick={() => { setTree(t); play('page'); }}>
              <span aria-hidden="true">{TREE_ICONS[t]}</span> {T.trees[t].name}
              {n > 0 && <span class="talent-free">{fill(T.free, { n })}</span>}
            </button>
          );
        })}
      </div>
      <section class={`talent-tree tree-${tree}`}>
        <header class="talent-head">
          <div>
            <strong>{T.trees[tree].name}</strong>
            <small class="muted">{T.trees[tree].desc}</small>
          </div>
          <span class="talent-points">{fill(T.points, { free, total, max: talentMaxPoints(tree) })}</span>
          <button type="button" class="btn small ghost" title={T.resetHint} disabled={free === total} onClick={() => { resetTalents(game, tree); play('page'); notify(); }}>{T.reset}</button>
        </header>
        {[0, 1, 2].map((tier) => {
          const open = tierOpen(game, tree, tier);
          const nodes = TALENTS.filter((d) => d.tree === tree && d.tier === tier);
          return (
            <div key={tier} class={`talent-tier ${open ? '' : 'locked'}`}>
              <span class="tier-label">{T.tiers[tier]}{!open && <small> · {fill(T.tierNeed, { n: TIER_NEED[tier] })}</small>}</span>
              <ul class="talent-nodes">
                {nodes.map((d) => {
                  const rank = talentRank(game, d.id);
                  const maxed = rank >= d.max;
                  return (
                    <li key={d.id} class={`talent ${rank > 0 ? 'has' : ''} ${maxed ? 'maxed' : ''}`}>
                      <span class="talent-icon" aria-hidden="true">{ICONS[d.id]}</span>
                      <div class="talent-body">
                        <strong>{T.talents[d.id].name}</strong>
                        <small>{T.talents[d.id].desc}</small>
                        <span class="talent-pips" aria-label={fill(T.rank, { n: rank, max: d.max })}>
                          {Array.from({ length: d.max }, (_, i) => <i key={i} class={i < rank ? 'on' : ''} />)}
                        </span>
                        <small class="talent-eff">
                          {rank > 0 && fill(T.now, { v: value(d, rank) })}
                          {rank > 0 && !maxed && ' · '}
                          {!maxed && fill(T.next, { v: value(d, rank + 1) })}
                        </small>
                      </div>
                      {maxed
                        ? <span class="talent-max">{T.maxed}</span>
                        : <button type="button" class="btn small primary" disabled={!canLearn(game, d.id)} onClick={() => learn(d)}>{fill(T.learn, { c: d.cost, p: d.cost === 1 ? T.point : T.pointsWord })}</button>}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {tree === 'games' && (
          <div class="talent-tools">
            <strong>{T.toolsTitle}</strong>
            <small class="muted">{T.toolsHint}</small>
            {MASTERY_GAMES.map((g) => {
              const lvl = masteryLevel(game, g);
              return (
                <div key={g} class="tool-row">
                  <span class="tool-game">{T.games[g]}</span>
                  <ul>
                    {MASTERY_TOOLS[g].map((tool, i) => {
                      const text = L.mastery.tools[tool as keyof typeof L.mastery.tools];
                      const own = lvl > i;
                      return (
                        <li key={tool} class={own ? 'own' : ''} title={`${text.name}: ${text.desc}`}>
                          <ToolGlyph tool={tool} size={28} />
                          <small>{own ? text.name : fill(T.toolLocked, { n: i + 1 })}</small>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
        <details class="talent-sources" open={total === 0}>
          <summary>{T.sourcesTitle}</summary>
          <ul>
            {TALENT_SOURCES.filter((src) => src.tree === tree).map((src) => {
              const have = Math.min(src.max, game.talents.peak[src.id] ?? 0);
              const pr = src.progress(game);
              return (
                <li key={src.id}>
                  <span>{T.sources[src.id as keyof typeof T.sources]}</span>
                  <span class="talent-src-bar" aria-hidden="true"><i style={{ width: `${(have / src.max) * 100}%` }} /></span>
                  <small>{fill(T.sourceLine, { have, max: src.max })} · {have >= src.max || pr.next === null ? T.sourceDone : fill(T.sourceNext, { n: f(pr.next) })}</small>
                </li>
              );
            })}
          </ul>
        </details>
      </section>
    </Modal>
  );
}
