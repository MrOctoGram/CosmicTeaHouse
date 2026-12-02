import { useEffect, useState } from 'preact/hooks';
import { BUILDINGS, SPECIES, STORY_CHAPTERS, SpeciesId } from '../game/data';
import {
  chaptersUnlocked, chooseStory, hasArrived, storyChoice,
  baseProduction, buffClickMult, buffProdMult, buildingProduction, clickValue, criticMultiplier, debugAddProduction,
  debugNextSpecies, exportCode, favorLevel, importCode, menuMultiplier, newGame, recipeBookMultiplier, spawnCritic,
  spawnStar, speciesDef, tps, offlineCapHours, offlineEfficiency, achievementMultiplier, decorMultiplier, greenhouseMultiplier,
  synergyMult, journeyMultiplier, pebbleMultiplier, cookieProdMult, globalMultiplier, teeduftPoints, scentMultiplier,
} from '../game/engine';
import { LANGS, Lang } from '../i18n';
import type { NumberFormat } from '../i18n/numbers';
import { debugBondNow } from '../game/bonds';
import { applyFestSetting, debug, game, notify, replaceGame, rng, saveSettings, settings } from '../store';
import { askNotifyPermission, recheckRest } from './nebenbei';
import { piratesUnlocked, setPiratesOff } from '../game/engine';
import { setCompact } from './Compact';
import { ambienceVolume, applyVolumes, play } from '../audio';
import { SaveStatus, TEXT_SIZES } from './Zugang';
import { EggsLine } from './Eggs';
import { GUESTS } from './art';
import { canPromptInstall, isStandalone, platform, promptInstall } from '../install';
import { Modal } from './Modal';
import { DEFAULT_FPS, FPS_STEPS, measureRefresh } from './frames';
import { useL } from './hooks';
import { CloudBox } from './Cloud';
import { cloudAvailable } from '../cloud';
import { closeModal, openModal, toast } from './uistate';
import { resetIntros } from './collections';
import { WelcomeSummary } from './Komfort';
import { StatsCurve, StatsRecords } from './Rueckmeldung';
import { fmtDecimal } from '../i18n/numbers';

export function Stats() {
  const { L, f, ft, lang } = useL();
  const x = (n: number) => `×${fmtDecimal(n, lang, 2, 2)}`;
  return (
    <Modal title={L.ui.stats}>
      <table class="stats">
        <tbody>
          <tr><th scope="row">{L.ui.statsBuildings}</th><td>{f(baseProduction(game))}/s</td></tr>
          {BUILDINGS.filter((b) => game.buildings[b.id] > 0).map((b) => (
            <tr key={b.id} class="sub"><th scope="row">{L.buildings[b.id].name} ({game.buildings[b.id]}){synergyMult(game, b.id) > 1.001 && <span class="muted"> · {L.sog.stats.synergy} {x(synergyMult(game, b.id))}</span>}</th><td>{f(buildingProduction(game, b.id))}/s</td></tr>
          ))}
          <tr><th scope="row">{L.ui.statsMenu}</th><td>{x(menuMultiplier(game))}</td></tr>
          <tr><th scope="row">{L.ui.statsBook}</th><td>{x(recipeBookMultiplier(game))}</td></tr>
          <tr><th scope="row">{L.ui.statsCritic} ({game.criticStars})</th><td>{x(criticMultiplier(game))}</td></tr>
          <tr><th scope="row">{L.ach.title} ({game.achievements.length})</th><td>{x(achievementMultiplier(game))}</td></tr>
          <tr><th scope="row">{L.shop.title}</th><td>{x(decorMultiplier(game))}</td></tr>
          <tr><th scope="row">{L.green.title}</th><td>{x(greenhouseMultiplier(game))}</td></tr>
          {journeyMultiplier(game) > 1 && <tr><th scope="row">{L.sog.stats.journey} ({game.journey.count})</th><td>{x(journeyMultiplier(game))}</td></tr>}
          {pebbleMultiplier(game) > 1 && <tr><th scope="row">{L.sog.stats.regulars}</th><td>{x(pebbleMultiplier(game))}</td></tr>}
          {cookieProdMult(game) > 1 && <tr><th scope="row">{L.sog.stats.cookies}</th><td>{x(cookieProdMult(game))}</td></tr>}
          <tr><th scope="row" title={L.reise.scent.hint}>{L.reise.scent.stat.replace('{n}', String(teeduftPoints(game)))}</th><td>{x(scentMultiplier(game))}</td></tr>
          <tr class="total"><th scope="row">{L.sog.stats.combo}</th><td>{x(globalMultiplier(game) * buffProdMult(game))}</td></tr>
          <tr><th scope="row">{L.ui.statsBuffs}</th><td>{x(buffProdMult(game))} / {x(buffClickMult(game))}</td></tr>
          <tr class="total"><th scope="row">{L.ui.statsTotal}</th><td>{f(tps(game))}/s</td></tr>
          <tr><th scope="row">{L.ui.statsClick}</th><td>{f(clickValue(game))}</td></tr>
          <tr><th scope="row">{L.ui.statsClicks}</th><td>{f(game.clicks)}</td></tr>
          <tr><th scope="row">{L.ui.statsEarned}</th><td>{f(game.totalEarned)}</td></tr>
          <tr><th scope="row">{L.ui.statsStars}</th><td>{game.starsCaught}</td></tr>
          <tr><th scope="row">{L.ui.statsPlaytime}</th><td>{ft(game.time)}</td></tr>
        </tbody>
      </table>
      <StatsCurve />
      <StatsRecords />
      <EggsLine />
      <h3>{L.ui.regular}</h3>
      <ul class="favor-list">
        {SPECIES.filter((sp) => hasArrived(game, sp.id)).map(({ id }) => (
          <li key={id}>
            <strong>{L.species[id].name}</strong> · {L.ui.favor.replace('{n}', String(favorLevel(game, id)))}<br /><span class="muted">{L.species[id].bonus}</span>
            <div class="chips story-links">
              <span class="small-text">{L.festival.stories}:</span>
              {Array.from({ length: STORY_CHAPTERS }, (_, ch) => {
                const open = ch < chaptersUnlocked(game, id);
                return (
                  <button key={ch} type="button" class="chip small-chip" disabled={!open} title={open ? undefined : L.festival.lockedChapter}
                    onClick={() => { closeModal(); openModal({ kind: 'story', species: id, chapter: ch }); }}>
                    {L.festival.chapter.replace('{n}', String(ch + 1))}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      {game.goalSeen && <button type="button" class="btn pink" onClick={() => { closeModal(); openModal({ kind: 'goal' }); }}>{L.festival.button}</button>}
    </Modal>
  );
}

const FORMATS: { id: NumberFormat; key: 'formatAbbr' | 'formatWords' | 'formatScientific' | 'formatEngineering' }[] = [
  { id: 'abbr', key: 'formatAbbr' },
  { id: 'words', key: 'formatWords' },
  { id: 'scientific', key: 'formatScientific' },
  { id: 'engineering', key: 'formatEngineering' },
];

/** Schieberegler für die Bildrate (30 … 120 Bilder pro Sekunde oder nativ). */
function FpsSlider() {
  const { L, fill } = useL();
  const [hz, setHz] = useState(0);
  useEffect(() => { let on = true; void measureRefresh().then((n) => on && setHz(n)); return () => { on = false; }; }, []);
  const cur = settings.fps ?? DEFAULT_FPS;
  const idx = Math.max(0, FPS_STEPS.indexOf(cur as (typeof FPS_STEPS)[number]));
  const T = L.v1.settings;
  return (
    <label>
      <span>{T.fps}: {cur === 0 ? T.fpsNative : fill(T.fpsValue, { n: cur })}</span>
      <input type="range" min="0" max={FPS_STEPS.length - 1} step="1" value={idx}
        onInput={(e) => { settings.fps = FPS_STEPS[Number((e.target as HTMLInputElement).value)]; saveSettings(); notify(); }} />
      {hz > 0 && <small class="muted">{fill(T.fpsScreen, { n: hz })}</small>}
    </label>
  );
}

/** v1.12: Einstellungen für das Spiel nebenbei (Ruhemodus, Tab-Titel, Hinweise, Kompaktansicht). */
function NebenbeiSettings() {
  const { L } = useL();
  const T = L.nebenbei.settings;
  const [note, setNote] = useState('');
  const set = <K extends 'saver' | 'tabStats' | 'notifyReady'>(k: K, v: boolean) => { settings[k] = v; saveSettings(); recheckRest(); notify(); };
  const toggleNotify = async (on: boolean) => {
    setNote('');
    if (!on) { set('notifyReady', false); return; }
    if (typeof Notification === 'undefined') { setNote(T.notifyUnsupported); return; }
    const ok = await askNotifyPermission();
    if (ok) set('notifyReady', true);
    else { setNote(T.notifyDenied); notify(); }
  };
  return (
    <fieldset class="settings-group">
      <legend>{T.title}</legend>
      {piratesUnlocked(game) && (<>
        <label class="check">
          <input type="checkbox" checked={!game.pirates.off} onChange={(e) => { setPiratesOff(game, !(e.target as HTMLInputElement).checked); notify(); }} />
          <span>{L.v1.pirates.alarmToggle}</span>
        </label>
        <small class="muted">{L.v1.pirates.alarmToggleHint}</small>
      </>)}
      <label class="check">
        <input type="checkbox" checked={settings.saver !== false} onChange={(e) => set('saver', (e.target as HTMLInputElement).checked)} />
        <span>{T.saver}</span>
      </label>
      <small class="muted">{T.saverHint}</small>
      <label class="check">
        <input type="checkbox" checked={settings.tabStats !== false} onChange={(e) => set('tabStats', (e.target as HTMLInputElement).checked)} />
        <span>{T.tabStats}</span>
      </label>
      <label class="check">
        <input type="checkbox" checked={!!settings.notifyReady} onChange={(e) => void toggleNotify((e.target as HTMLInputElement).checked)} />
        <span>{T.notify}</span>
      </label>
      <small class="muted">{note || T.notifyHint}</small>
      <label class="check">
        <input type="checkbox" checked={!!settings.compact} onChange={(e) => setCompact((e.target as HTMLInputElement).checked)} />
        <span>{T.compact}</span>
      </label>
    </fieldset>
  );
}

export function SettingsPanel() {
  const { L, pct } = useL();
  const Z = L.zugang;
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const set = <K extends keyof typeof settings>(k: K, v: (typeof settings)[K]) => {
    settings[k] = v;
    saveSettings();
    applyVolumes();
    notify();
  };
  return (
    <Modal title={L.ui.settings}>
      <div class="form">
        <label>
          <span>{L.ui.language}</span>
          <select value={settings.lang} onChange={(e) => set('lang', (e.target as HTMLSelectElement).value as Lang)}>
            {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </label>
        <label>
          <span>{L.ui.numberFormat}</span>
          <select value={settings.numberFormat} onChange={(e) => set('numberFormat', (e.target as HTMLSelectElement).value as NumberFormat)}>
            {FORMATS.map((fm) => <option key={fm.id} value={fm.id}>{L.ui[fm.key]}</option>)}
          </select>
        </label>
      </div>
      <fieldset class="settings-group">
        <legend>{Z.sections.sound}</legend>
        <label>
          <span>{L.ui.music} ({pct(settings.music)})</span>
          <input type="range" min="0" max="1" step="0.05" value={settings.music} onInput={(e) => set('music', Number((e.target as HTMLInputElement).value))} />
        </label>
        <label>
          <span>{L.ui.effects} ({pct(settings.sfx)})</span>
          <input type="range" min="0" max="1" step="0.05" value={settings.sfx} onInput={(e) => set('sfx', Number((e.target as HTMLInputElement).value))} onChange={() => play('click')} />
        </label>
        <label>
          <span>{Z.ambienceVol} ({pct(ambienceVolume(settings))})</span>
          <input type="range" min="0" max="1" step="0.05" value={ambienceVolume(settings)} onInput={(e) => { const v = Number((e.target as HTMLInputElement).value); settings.ambience = v > 0; set('ambienceVol', v); }} />
        </label>
        <label class="check">
          <input type="checkbox" checked={settings.sectorSound !== false} onChange={(e) => set('sectorSound', (e.target as HTMLInputElement).checked)} />
          <span>{L.v1.settings.sectorSound}</span>
        </label>
      </fieldset>
      <fieldset class="settings-group">
        <legend>{Z.sections.look}</legend>
        <label>
          <span>{Z.textSize}</span>
          <div class="chips" role="radiogroup" aria-label={Z.textSize}>
            {TEXT_SIZES.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={(settings.textSize ?? 'm') === t} class={`chip ts-chip-${t} ${(settings.textSize ?? 'm') === t ? 'on' : ''}`} onClick={() => set('textSize', t)}>{Z.sizes[t]}</button>
            ))}
          </div>
        </label>
        <label class="check">
          <input type="checkbox" checked={!!settings.colorblind} onChange={(e) => set('colorblind', (e.target as HTMLInputElement).checked)} />
          <span>{Z.colorblind}</span>
        </label>
        <label class="check">
          <input type="checkbox" checked={settings.reduceMotion} onChange={(e) => set('reduceMotion', (e.target as HTMLInputElement).checked)} />
          <span>{L.ui.reduceMotion}<small class="muted set-hint">{Z.reduceMotionHint}</small></span>
        </label>
        <label class="check">
          <input type="checkbox" checked={!settings.plainArt} onChange={(e) => set('plainArt', !(e.target as HTMLInputElement).checked)} />
          <span>{L.mastery.inkLook}</span>
        </label>
        <FpsSlider />
        {'vibrate' in navigator && (
          <label class="check">
            <input type="checkbox" checked={settings.haptics !== false} onChange={(e) => set('haptics', (e.target as HTMLInputElement).checked)} />
            <span>{L.v1.settings.haptics}</span>
          </label>
        )}
      </fieldset>
      <fieldset class="settings-group">
        <legend>{Z.sections.play}</legend>
        <label class="check" title={L.feste.settingHint}>
          <input type="checkbox" checked={settings.festivals !== false} onChange={(e) => { set('festivals', (e.target as HTMLInputElement).checked); applyFestSetting(); notify(); }} />
          <span>{L.feste.settingLabel}</span>
        </label>
        <label class="check">
          <input type="checkbox" checked={!!settings.allGoals} onChange={(e) => set('allGoals', (e.target as HTMLInputElement).checked)} />
          <span>{L.v1.settings.allGoals}</span>
        </label>
        <label>
          <span>{L.kanne.rate}</span>
          <select value={settings.potThoughts ?? 'some'} onChange={(e) => set('potThoughts', (e.target as HTMLSelectElement).value as 'often' | 'some' | 'off')}>
            {(['often', 'some', 'off'] as const).map((r) => <option key={r} value={r}>{L.kanne.rates[r]}</option>)}
          </select>
          <small class="muted">{L.kanne.rateHint}</small>
        </label>
      </fieldset>
      <NebenbeiSettings />

      <div class="row">
        <button type="button" class="btn" onClick={() => { closeModal(); openModal({ kind: 'teapot' }); }}>{L.pot.open}</button>
        <button type="button" class="btn" onClick={() => { closeModal(); openModal({ kind: 'shop' }); }}>{L.shop.open}</button>
        <button type="button" class="btn" onClick={() => { closeModal(); openModal({ kind: 'changelog' }); }}>{L.changelog.button}</button>
        <button type="button" class="btn" onClick={() => { resetIntros(); toast(L.orient.introsResetDone, 'info', 'intros'); }}>{L.orient.introsReset}</button>
      </div>

      <h3>{L.install.title}</h3>
      <InstallBox />

      {cloudAvailable() && <h3>{L.cloud.section}</h3>}
      {cloudAvailable() && <CloudBox />}

      <h3>{L.ui.saveSection}</h3>
      <p><SaveStatus /></p>
      <div class="form">
        <label>
          <span class="muted">{L.ui.exportHint} / {L.ui.importHint}</span>
          <textarea rows={3} value={code} onInput={(e) => setCode((e.target as HTMLTextAreaElement).value)} />
        </label>
        <div class="row">
          <button type="button" class="btn" onClick={() => {
            const c = exportCode(game);
            setCode(c);
            navigator.clipboard?.writeText(c).then(() => setMsg(L.ui.copied), () => setMsg(''));
          }}>{L.ui.exportSave}</button>
          <button type="button" class="btn" onClick={() => {
            try {
              replaceGame(importCode(code));
              setMsg(L.ui.importOk);
            } catch {
              setMsg(L.ui.importFail);
            }
          }}>{L.ui.importSave}</button>
          <span role="status" class="muted">{msg}</span>
        </div>
        <button type="button" class={`btn ${confirmReset ? 'danger' : 'ghost'}`} onClick={() => {
          if (!confirmReset) {
            setConfirmReset(true);
            return;
          }
          replaceGame(newGame());
          setConfirmReset(false);
          closeModal();
        }}>{confirmReset ? L.ui.resetConfirm : L.ui.reset}</button>
      </div>
      <p class="muted small-text">{L.meta.title} · {L.meta.version}</p>
    </Modal>
  );
}

/** Zeilen aus früheren Antworten, die in dieses Kapitel hineinwirken. */
function echoLines(echo: Record<string, string>): string[] {
  return Object.entries(echo).filter(([key]) => {
    const [sp, ch, choice] = key.split(':');
    return game.storyChoices[`${sp}:${ch}`] === Number(choice);
  }).map(([, line]) => line);
}

function InstallBox() {
  const { L } = useL();
  const [, force] = useState(0);
  const pf = platform();
  const text = isStandalone() ? L.install.installed : pf === 'ios' ? L.install.ios : pf === 'android' ? L.install.android : L.install.other;
  return (
    <div class="install-box">
      <img src="./icons/icon-192.png" alt="" width="56" height="56" />
      <div>
        <p>{text}</p>
        {!isStandalone() && canPromptInstall() && (
          <button type="button" class="btn small primary" onClick={() => { void promptInstall().then(() => force((n) => n + 1)); }}>{L.install.button}</button>
        )}
      </div>
    </div>
  );
}

export function Story({ species, chapter }: { species: SpeciesId; chapter: number }) {
  const { L, fill } = useL();
  const story = L.stories[species][chapter];
  const G = GUESTS[species];
  const earlier = storyChoice(game, species, chapter);
  const [picked, setPicked] = useState<number | undefined>(earlier);
  if (!story) return null;
  const answer = (i: number) => {
    if (chooseStory(game, species, chapter, i)) {
      setPicked(i);
      play('page');
      notify();
    }
  };
  const echoes = echoLines(story.echo);
  return (
    <Modal title={`${L.species[species].regular} · ${fill(L.ui.chapterOf, { n: chapter + 1 })}`}>
      <div class="story" style={{ background: speciesDef(species).tint }}>
        <G class="story-art" />
        <div>
          <h3>{story.title}</h3>
          {story.lines.map((line, i) => <p key={i}>{line}</p>)}
          {echoes.map((line, i) => <p key={`e${i}`} class="story-echo">{line}</p>)}
        </div>
      </div>
      {picked === undefined ? (
        <div class="story-choices" role="group" aria-label={L.ui.yourAnswer}>
          <p class="choice-label">{L.ui.yourAnswer}</p>
          {story.choices.map((c, i) => (
            <button key={i} type="button" class="btn choice" onClick={() => answer(i)}>{c.label}</button>
          ))}
        </div>
      ) : (
        <div class="story-reply" role="status">
          <p class="muted small-text">{L.ui.answered} <em>{story.choices[picked].label}</em></p>
          <p class="reply-line">{story.choices[picked].reply}</p>
          <p class="muted small-text">{L.ui.bonus}: {L.species[species].bonus}</p>
          <button type="button" class="btn primary" onClick={closeModal}>{L.ui.continue}</button>
        </div>
      )}
    </Modal>
  );
}

export function Welcome({ seconds, coins, away, capped }: { seconds: number; coins: number; away?: number; capped?: boolean }) {
  const { L, f, ft, fill, pct } = useL();
  return (
    <Modal title={L.ui.welcomeBack}>
      <p>{fill(L.ui.awayFor, { time: ft(away ?? seconds) })}</p>
      <p><strong>{fill(L.ui.earnedAway, { n: f(coins) })}</strong></p>
      <p class="muted small-text">{fill(L.offline.info, { h: offlineCapHours(game), pct: pct(offlineEfficiency(game)) })}</p>
      {capped && <p class="offline-capped">{fill(L.offline.capped, { time: ft(seconds) })}</p>}
      <WelcomeSummary />
      <button type="button" class="btn primary" onClick={closeModal}>{L.ui.continue}</button>
    </Modal>
  );
}

export function Arrival({ species }: { species: SpeciesId }) {
  const { L, fill } = useL();
  const G = GUESTS[species];
  const sp = speciesDef(species);
  return (
    <Modal title={fill(L.ui.arrival, { name: L.species[species].name })}>
      <div class="story" style={{ background: sp.tint }}>
        <G class="story-art" />
        <div>
          <p><strong>{fill(L.ui.newIngredients, { list: sp.ingredients.map((i) => L.ingredients[i]).join(', ') })}</strong></p>
          {species === 'glorbs' && <p>{L.ui.arrivalMenu}</p>}
          {sp.sector && <p class="far-arrival"><strong>{fill(L.ferne.farFrom, { sector: L.journey.sectors[sp.sector].name })}</strong><br />{fill(L.ferne.arrivalFarSub, { ing: L.ingredients[sp.ingredients[0]] })}</p>}
          <p class="muted">{L.species[species].bonus}</p>
        </div>
      </div>
      <button type="button" class="btn primary" onClick={closeModal}>{L.ui.continue}</button>
    </Modal>
  );
}

export function Goal() {
  const { L } = useL();
  const fin = L.finale;
  const echoes = echoLines(fin.echo);
  return (
    <Modal title={fin.title} wide>
      <div class="finale">
        <div class="finale-guests" aria-hidden="true">
          {SPECIES.filter((sp) => hasArrived(game, sp.id)).map((sp) => { const G = GUESTS[sp.id]; return <G key={sp.id} class="finale-guest" />; })}
        </div>
        <p>{L.ui.goalText}</p>
        <p>{fin.intro}</p>
        {echoes.map((line, i) => <p key={i} class="story-echo">{line}</p>)}
        <p><strong>{fin.outro}</strong></p>
      </div>
      <button type="button" class="btn primary" onClick={closeModal}>{L.ui.continue}</button>
    </Modal>
  );
}

/** v1.6: Das Große Teehaus, das Ende der Reise. */
export function GrandFinale() {
  const { L } = useL();
  const fin = L.reise.finale;
  return (
    <Modal title={fin.title} wide>
      <div class="finale">
        <div class="finale-guests" aria-hidden="true">
          {SPECIES.filter((sp) => !sp.sector || game.far.met.includes(sp.id)).map((sp) => { const G = GUESTS[sp.id]; return <G key={sp.id} class="finale-guest" />; })}
        </div>
        {fin.text.map((t, i) => <p key={i}>{t}</p>)}
        <p><strong>{fin.thanks}</strong></p>
      </div>
      <button type="button" class="btn primary" onClick={closeModal}>{fin.button}</button>
    </Modal>
  );
}

export function DebugBar() {
  const { L } = useL();
  return (
    <div class="debug card" role="region" aria-label={L.ui.debug}>
      <strong>{L.ui.debugActive}</strong>
      <span>{L.ui.speed}:</span>
      {[1, 10, 100].map((s) => (
        <button key={s} type="button" class={`chip ${debug.speed === s ? 'on' : ''}`} onClick={() => { debug.speed = s; notify(); }}>×{s}</button>
      ))}
      <button type="button" class="chip" onClick={() => { debugAddProduction(game, 3600); notify(); }}>{L.ui.debugCoins}</button>
      <button type="button" class="chip" onClick={() => { spawnStar(game, rng); play('star'); notify(); }}>{L.ui.debugStar}</button>
      <button type="button" class="chip" onClick={() => { if (spawnCritic(game, rng)) toast(L.ui.criticArrived); notify(); }}>{L.ui.debugCritic}</button>
      <button type="button" class="chip" onClick={() => { debugNextSpecies(game); notify(); }}>{L.ui.debugSpecies}</button>
      <button type="button" class="chip" onClick={() => { game.garden.readyAt = game.time; game.cupsGame.readyAt = game.time; notify(); }}>{L.ui.debugGarden}</button>
      <button type="button" class="chip" onClick={() => { debugBondNow(game); notify(); }}>{L.bonds.ui.debugNow}</button>
    </div>
  );
}
