// Geräusche und Hintergrundmusik, komplett per Web Audio erzeugt (keine Audiodateien, keine Lizenzen).
import { game, settings } from './store';
import { activeFestival } from './game/festivals';
import { MusicTrack, trackUnlocked } from './game/engine';
import { rainyDay } from './life';

export type Sfx = 'zap' | 'harpoon' | 'click' | 'buy' | 'upgrade' | 'star' | 'catch' | 'discover' | 'arrival' | 'critic' | 'page'
  | 'splash' | 'bite' | 'reel' | 'snap' | 'ding' | 'burnt' | 'cannon' | 'boom' | 'alarm' | 'hit' | 'order' | 'serve'
  | 'pour' | 'launch' | 'burst' | 'flash' | 'knock';

let ctx: AudioContext | null = null;
let master: GainNode;
let sfxGain: GainNode;
let musicGain: GainNode;
let musicTimer: number | undefined;

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  // iPhone: ohne „playback“ schaltet der Lautlos-Schalter Web Audio stumm (Safari 16.4+).
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (session) { try { session.type = 'playback'; } catch { /* ältere Geräte */ } }
  ctx = new AC();
  master = ctx.createGain();
  master.connect(ctx.destination);
  sfxGain = ctx.createGain();
  sfxGain.connect(master);
  musicGain = ctx.createGain();
  musicGain.connect(master);
  applyVolumes();
  return ctx;
}

export function applyVolumes(): void {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(settings.muted ? 0 : 1, t, 0.05);
  sfxGain.gain.setTargetAtTime(settings.sfx * 0.5, t, 0.05);
  musicGain.gain.setTargetAtTime(settings.music * 0.35, t, 0.3);
  if (settings.music > 0 && !settings.muted) startMusic();
}

/** Muss nach einer Nutzeraktion aufgerufen werden (Autoplay-Regeln der Browser). */
export function unlockAudio(): void {
  const c = ensure();
  if (!c || hiddenPause) return;
  // iPhone: nach dem Wechsel in den Hintergrund steht der Kontext auf „interrupted“, nicht nur „suspended“.
  if (c.state !== 'running') {
    void c.resume().catch(() => undefined);
    // Ein stiller, sehr kurzer Ton innerhalb der Nutzeraktion entsperrt Safari zuverlässig.
    try {
      const b = c.createBuffer(1, 1, 22050);
      const src = c.createBufferSource();
      src.buffer = b;
      src.connect(c.destination);
      src.start(0);
    } catch { /* egal */ }
  }
  applyVolumes();
  startAmbience();
}

/** Bei jeder Berührung: entsperrt den Ton erneut, falls iOS ihn angehalten hat (z. B. nach App-Wechsel). */
export function wakeAudio(): void {
  if (hiddenPause) return;
  if (!ctx || ctx.state !== 'running') unlockAudio();
}

// ---------- App verlassen: Ton anhalten ----------
// Mit audioSession „playback“ (nötig, damit der Lautlos-Schalter den Ton nicht stummschaltet) behandelt iOS
// das Spiel wie eine Musik-App und spielt im Hintergrund weiter. Deshalb halten wir den Ton beim Verlassen
// selbst an und setzen ihn beim Zurückkommen fort.
let hiddenPause = false;

function setSessionType(type: 'playback' | 'auto'): void {
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (session) { try { session.type = type; } catch { /* ältere Geräte */ } }
}

/** Seite unsichtbar (App gewechselt, Tab im Hintergrund, Bildschirm aus): Ton sofort anhalten. */
export function pauseForHidden(): void {
  hiddenPause = true;
  if (!ctx) return;
  setSessionType('auto');
  if (ctx.state === 'running') void ctx.suspend().catch(() => undefined);
}

/** Wieder sichtbar: Ton fortsetzen. Klappt das ohne Berührung nicht (iOS), übernimmt die nächste Berührung. */
export function resumeAfterHidden(): void {
  if (!hiddenPause) return;
  hiddenPause = false;
  if (!ctx) return;
  setSessionType('playback');
  if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
  applyVolumes();
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') pauseForHidden(); else resumeAfterHidden(); });
  window.addEventListener('pagehide', pauseForHidden);
  window.addEventListener('pageshow', () => { if (document.visibilityState === 'visible') resumeAfterHidden(); });
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, vol: number, dest: AudioNode, glideTo?: number): void {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g);
  g.connect(dest);
  o.start(start);
  o.stop(start + dur + 0.05);
}

export function play(name: Sfx): void {
  if (!ctx || settings.muted || settings.sfx === 0) return;
  const t = ctx.currentTime + 0.005;
  const d = sfxGain;
  switch (name) {
    case 'click': {
      const f = 520 + Math.random() * 120;
      tone(f, t, 0.09, 'sine', 0.35, d, f * 0.6);
      tone(f * 2, t, 0.05, 'triangle', 0.08, d);
      break;
    }
    case 'buy':
      tone(880, t, 0.12, 'triangle', 0.25, d);
      tone(1318, t + 0.07, 0.18, 'triangle', 0.2, d);
      break;
    case 'upgrade':
      [660, 880, 1100, 1320].forEach((f, i) => tone(f, t + i * 0.06, 0.2, 'triangle', 0.18, d));
      break;
    case 'star':
      tone(1568, t, 1.2, 'sine', 0.22, d);
      tone(2093, t + 0.08, 1.0, 'sine', 0.14, d);
      tone(2637, t + 0.16, 0.8, 'sine', 0.08, d);
      break;
    case 'catch':
      [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, t + i * 0.045, 0.35, 'sine', 0.18, d));
      break;
    case 'discover':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.1, 0.5, 'triangle', 0.2, d));
      break;
    case 'arrival':
      [392, 494, 587, 784].forEach((f) => tone(f, t, 1.4, 'sine', 0.12, d));
      break;
    case 'critic':
      tone(784, t, 0.25, 'triangle', 0.2, d);
      tone(1047, t + 0.18, 0.4, 'triangle', 0.2, d);
      break;
    case 'page':
      tone(1200, t, 0.06, 'sine', 0.08, d, 900);
      break;
    case 'splash':
      sfxNoise(t, 0.35, 0.25, 900, 0.7);
      tone(300, t, 0.2, 'sine', 0.12, d, 120);
      break;
    case 'bite':
      tone(660, t, 0.08, 'square', 0.08, d);
      tone(990, t + 0.09, 0.12, 'square', 0.08, d);
      break;
    case 'reel':
      tone(180 + Math.random() * 40, t, 0.04, 'square', 0.04, d);
      break;
    case 'snap':
      tone(900, t, 0.15, 'sawtooth', 0.12, d, 200);
      break;
    case 'ding':
      tone(1760, t, 0.8, 'sine', 0.2, d);
      tone(2637, t, 0.5, 'sine', 0.08, d);
      break;
    case 'burnt':
      sfxNoise(t, 0.4, 0.15, 400, 0.5);
      tone(160, t, 0.3, 'sawtooth', 0.06, d, 90);
      break;
    case 'cannon':
      tone(140, t, 0.18, 'triangle', 0.25, d, 60);
      sfxNoise(t, 0.12, 0.12, 1800, 0.8);
      break;
    case 'boom':
      sfxNoise(t, 0.5, 0.3, 300, 0.5);
      tone(90, t, 0.45, 'sine', 0.3, d, 40);
      break;
    case 'alarm':
      [0, 0.32, 0.64].forEach((o) => tone(740, t + o, 0.28, 'sawtooth', 0.07, d, 520));
      break;
    case 'hit':
      tone(220, t, 0.12, 'square', 0.12, d, 110);
      break;
    case 'zap':
      tone(1800, t, 0.09, 'sawtooth', 0.05, d, 500);
      sfxNoise(t, 0.08, 0.06, 3000, 0.6);
      break;
    case 'harpoon':
      tone(520, t, 0.14, 'triangle', 0.16, d, 160);
      sfxNoise(t, 0.06, 0.08, 1200, 0.9);
      break;
    case 'order':
      tone(1046, t, 0.12, 'sine', 0.14, d);
      tone(1318, t + 0.1, 0.2, 'sine', 0.12, d);
      break;
    case 'serve':
      [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.07, 0.3, 'sine', 0.14, d));
      break;
    // v1.20 Das Große Fest
    case 'pour':
      sfxNoise(t, 0.7, 0.12, 1400, 0.6);
      tone(420, t + 0.05, 0.6, 'sine', 0.06, d, 780);
      break;
    case 'launch':
      tone(300, t, 0.45, 'sine', 0.08, d, 1400);
      sfxNoise(t, 0.4, 0.05, 4000, 1.2);
      break;
    case 'burst': {
      sfxNoise(t, 0.6, 0.22, 500 + Math.random() * 300, 0.5);
      tone(70, t, 0.4, 'sine', 0.22, d, 40);
      for (let i = 0; i < 6; i++) tone(1800 + Math.random() * 2400, t + 0.15 + Math.random() * 0.6, 0.12, 'sine', 0.04, d);
      break;
    }
    case 'flash':
      tone(2400, t, 0.08, 'square', 0.04, d, 1200);
      sfxNoise(t, 0.25, 0.1, 6000, 0.8);
      break;
    case 'knock':
      [0, 0.22, 0.44].forEach((o) => { tone(150, t + o, 0.12, 'triangle', 0.3, d, 90); sfxNoise(t + o, 0.05, 0.1, 900, 1); });
      break;
  }
}

function sfxNoise(start: number, dur: number, vol: number, freq: number, q: number): void {
  if (!ctx) return;
  noiseTo(start, dur, vol, freq, q, sfxGain);
}

/** Kurzes Vibrieren auf dem Handy (falls erlaubt und eingeschaltet). */
export function buzz(ms: number | number[] = 15): void {
  if (settings.haptics === false) return;
  try { navigator.vibrate?.(ms); } catch { /* nicht unterstützt */ }
}

// ---------- Musik: vier kleine, generierte Stücke ----------

interface Track {
  beat: number; // Sekunden pro Schlag
  beats: number; // Schläge pro Takt
  chords: number[][];
  bass: number[];
  melody: number[];
  bar: (start: number, t: Track, n: number) => void;
}

const BAR_PADS = (start: number, t: Track, n: number, vol = 0.06, cutoff = 900) => {
  if (!ctx) return;
  const chord = t.chords[n % t.chords.length];
  const barLen = t.beat * t.beats;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  filter.connect(musicGain);
  for (const f of chord) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    o.detune.value = (Math.random() - 0.5) * 8;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.8);
    g.gain.linearRampToValueAtTime(vol * 0.75, start + barLen - 0.4);
    g.gain.linearRampToValueAtTime(0.0001, start + barLen + 0.3);
    o.connect(g);
    g.connect(filter);
    o.start(start);
    o.stop(start + barLen + 0.4);
  }
};

let noiseBuffer: AudioBuffer | null = null;
function noise(start: number, dur: number, vol: number, freq: number, q = 0.8): void {
  noiseTo(start, dur, vol, freq, q, musicGain);
}

function ensureNoise(c: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    noiseBuffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function noiseTo(start: number, dur: number, vol: number, freq: number, q: number, dest: AudioNode): void {
  if (!ctx) return;
  ensureNoise(ctx);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(vol, start + Math.min(0.4, dur / 3));
  g.gain.linearRampToValueAtTime(vol, start + dur - Math.min(0.4, dur / 3));
  g.gain.linearRampToValueAtTime(0.0001, start + dur);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(start, Math.random());
  src.stop(start + dur + 0.05);
}

const TRACKS: Record<MusicTrack, Track> = {
  // v1.20: der Festwalzer als ruhige Ladenfassung (nach dem Großen Fest freigeschaltet).
  festwalzer: {
    beat: 60 / 108, beats: 3, chords: [], bass: [], melody: [],
    bar(start, t, n) { festBar(start, t.beat, n, 'shop'); },
  },
  // Teestunde: ruhiger Lo-fi-Loop (das bisherige Stück).
  teatime: {
    beat: 60 / 70, beats: 4,
    chords: [[174.61, 220.0, 261.63, 329.63], [164.81, 196.0, 246.94, 293.66], [146.83, 174.61, 220.0, 261.63], [130.81, 164.81, 196.0, 246.94]],
    bass: [87.31, 82.41, 73.42, 65.41],
    melody: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5],
    bar(start, t, n) {
      BAR_PADS(start, t, n);
      [0, 2].forEach((b) => tone(t.bass[n % t.bass.length], start + b * t.beat, t.beat * 1.6, 'sine', 0.16, musicGain));
      for (let i = 0; i < 8; i++) {
        if (Math.random() < 0.3) tone(t.melody[Math.floor(Math.random() * t.melody.length)], start + i * (t.beat / 2) + Math.random() * 0.03, 0.9, 'sine', 0.05, musicGain);
      }
    },
  },
  // Regen am Fenster: langsam, Moll, leises Rauschen und einzelne Tropfen.
  rain: {
    beat: 60 / 58, beats: 4,
    chords: [[220.0, 261.63, 329.63, 392.0], [174.61, 220.0, 261.63, 329.63], [130.81, 164.81, 196.0, 246.94], [196.0, 246.94, 293.66, 329.63]],
    bass: [110.0, 87.31, 65.41, 98.0],
    melody: [440.0, 523.25, 587.33, 659.25, 783.99, 880.0],
    bar(start, t, n) {
      BAR_PADS(start, t, n, 0.05, 700);
      tone(t.bass[n % t.bass.length], start, t.beat * 3.5, 'sine', 0.14, musicGain);
      noise(start, t.beat * 4 + 0.3, 0.035, 2600, 0.6);
      for (let i = 0; i < 10; i++) {
        if (Math.random() < 0.35) tone(2000 + Math.random() * 1600, start + Math.random() * t.beat * 4, 0.05, 'sine', 0.025, musicGain, 1200);
      }
      for (let i = 0; i < 4; i++) {
        if (Math.random() < 0.35) tone(t.melody[Math.floor(Math.random() * t.melody.length)], start + i * t.beat + 0.1, 1.6, 'sine', 0.045, musicGain);
      }
    },
  },
  // Sternenwalzer: Dreivierteltakt mit Bass auf Eins und Akkordtupfern.
  waltz: {
    beat: 60 / 132, beats: 3,
    chords: [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]],
    bass: [130.81, 110.0, 87.31, 98.0],
    melody: [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5],
    bar(start, t, n) {
      const chord = t.chords[n % t.chords.length];
      tone(t.bass[n % t.bass.length], start, t.beat * 1.2, 'sine', 0.17, musicGain);
      [1, 2].forEach((b) => chord.forEach((f) => tone(f, start + b * t.beat, t.beat * 0.6, 'triangle', 0.035, musicGain)));
      const root = chord[0] * 2;
      const steps = [root, chord[1] * 2, chord[2] * 2];
      const pick = Math.random();
      if (pick < 0.5) tone(steps[n % 3], start, t.beat * 2.6, 'sine', 0.06, musicGain);
      else steps.forEach((f, i) => tone(f, start + i * t.beat, t.beat * 0.95, 'sine', 0.05, musicGain));
    },
  },
  // Kosmischer Jazz: geswingt, laufender Bass, Akkordtupfer und Besen.
  jazz: {
    beat: 60 / 104, beats: 4,
    chords: [[146.83, 174.61, 220.0, 261.63, 329.63], [196.0, 246.94, 293.66, 349.23, 440.0], [130.81, 164.81, 196.0, 246.94, 293.66], [220.0, 277.18, 329.63, 392.0, 466.16]],
    bass: [73.42, 98.0, 65.41, 110.0],
    melody: [587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66],
    bar(start, t, n) {
      const chord = t.chords[n % t.chords.length];
      const root = t.bass[n % t.bass.length];
      const walk = [root, root * 1.26, root * 1.5, root * 1.335];
      walk.forEach((f, i) => tone(f, start + i * t.beat, t.beat * 0.9, 'triangle', 0.12, musicGain));
      const swing = t.beat * 0.66;
      [[1, swing], [2, 0], [3, swing]].forEach(([b, off]) => {
        if (Math.random() < 0.7) chord.slice(1).forEach((f) => tone(f, start + b * t.beat + off, 0.25, 'triangle', 0.025, musicGain));
      });
      [1, 3].forEach((b) => noise(start + b * t.beat, 0.12, 0.05, 6000, 1.2));
      for (let i = 0; i < 4; i++) {
        if (Math.random() < 0.4) {
          const f = t.melody[Math.floor(Math.random() * t.melody.length)];
          tone(f, start + i * t.beat, swing, 'sine', 0.045, musicGain);
          tone(f * 0.89, start + i * t.beat + swing, t.beat - swing + 0.05, 'sine', 0.035, musicGain);
        }
      }
    },
  },
};

// ---------- Stimmungen für Minispiele und Klangfarbe der Sektoren ----------

export type Mood = 'pirates' | 'fishing' | 'bakery' | 'festival';
let mood: Mood | null = null;
/** Minispiele können die Musik vorübergehend umstimmen (null = zurück zum gewählten Stück). */
export function setMood(m: Mood | null): void {
  mood = m;
}
/** Wie dicht die Stimmungsmusik ist (0..1): in der Piratenabwehr steigt sie mit jeder Welle, beim Angeln mit dem Drill. */
let moodLevel = 0;
export function setMoodLevel(v: number): void {
  moodLevel = Math.max(0, Math.min(1, v));
}

/** Seemannslied der Schwarzen Kanne: acht Takte in a-Moll (Am F G E), je acht Achtel, 0 = Pause. */
const PIRATE_THEME: number[][] = [
  [440.0, 0, 523.25, 659.25, 880.0, 783.99, 659.25, 523.25],
  [698.46, 0, 659.25, 587.33, 523.25, 0, 440.0, 0],
  [392.0, 493.88, 587.33, 783.99, 698.46, 659.25, 587.33, 493.88],
  [659.25, 0, 415.3, 493.88, 659.25, 0, 0, 0],
  [659.25, 659.25, 880.0, 0, 783.99, 659.25, 523.25, 659.25],
  [698.46, 880.0, 1046.5, 880.0, 698.46, 0, 523.25, 0],
  [587.33, 0, 783.99, 0, 987.77, 880.0, 783.99, 698.46],
  [659.25, 0, 0, 587.33, 493.88, 0, 415.3, 0],
];

// ---------- v1.20 Der Festwalzer: Opa Oolongs Thema, 16 Takte im Dreivierteltakt in F-Dur ----------
const N = { E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 };
/** Melodie je Takt als [Ton, Schläge]. */
const FEST_MELODY: [number, number][][] = [
  [[N.C5, 2], [N.A4, 1]], [[N.F5, 2], [N.E5, 0.5], [N.D5, 0.5]], [[N.D5, 2], [N.Bb4, 1]], [[N.A4, 3]],
  [[N.G4, 1], [N.A4, 1], [N.Bb4, 1]], [[N.E5, 2], [N.D5, 1]], [[N.C5, 1], [N.A4, 1], [N.F4, 1]], [[N.G4, 3]],
  [[N.C5, 2], [N.A4, 1]], [[N.F5, 2], [N.G5, 0.5], [N.F5, 0.5]], [[N.D5, 1.5], [N.E5, 0.5], [N.F5, 1]], [[N.G5, 2], [N.Bb4, 1]],
  [[N.A4, 1], [N.C5, 1], [N.F5, 1]], [[N.E5, 2], [N.G4, 1]], [[N.C5, 1], [N.E4, 1], [N.G4, 1]], [[N.F4, 3]],
];
const CH = { F: [174.61, 220.0, 261.63], Bb: [233.08, 293.66, 349.23], C: [196.0, 261.63, 329.63], C7: [196.0, 233.08, 329.63], Gm: [196.0, 233.08, 293.66], F7: [174.61, 220.0, 311.13] };
const FEST_CHORDS = [CH.F, CH.F, CH.Bb, CH.F, CH.C, CH.C, CH.F, CH.C7, CH.F, CH.F7, CH.Bb, CH.Gm, CH.F, CH.C7, CH.C7, CH.F];
const FEST_BASS = [87.31, 87.31, 116.54, 87.31, 65.41, 65.41, 87.31, 65.41, 87.31, 87.31, 116.54, 98.0, 65.41, 65.41, 65.41, 87.31];

/** Spieluhr-Ton: hell, kurz angeschlagen, mit Oberton. */
function musicBox(f: number, start: number, dur: number, vol: number): void {
  tone(f * 2, start, Math.max(0.6, dur * 1.6), 'sine', vol, musicGain);
  tone(f * 4, start, 0.35, 'sine', vol * 0.25, musicGain);
}

/**
 * Ein Takt des Festwalzers. Fassungen: 'box' Spieluhr (Ankunft, Abspann-Beginn), 'band' Festkapelle (Aufguss, Reden),
 * 'fire' eine Tonart höher mit Pauken (Feuerwerk), 'credits' langsam mit weichen Flächen, 'shop' leise für den Laden.
 */
function festBar(start: number, beat: number, n: number, version: 'box' | 'band' | 'fire' | 'credits' | 'shop'): void {
  const i = n % 16;
  const up = version === 'fire' ? Math.pow(2, 2 / 12) : 1;
  const chord = FEST_CHORDS[i].map((f) => f * up);
  const root = FEST_BASS[i] * up;
  const mel = FEST_MELODY[i];
  let t0 = start;
  if (version === 'box') {
    for (const [f, b] of mel) { musicBox(f * up, t0, b * beat, 0.06); t0 += b * beat; }
    if (n % 2 === 0) tone(root * 2, start, beat * 3, 'sine', 0.05, musicGain);
    noise(start, beat * 3 + 0.2, 0.006, 3000, 0.4);
    return;
  }
  if (version === 'credits') {
    BAR_PADS(start, { beat, beats: 3, chords: [chord], bass: [root], melody: [], bar: () => {} }, 0, 0.045, 800);
    tone(root, start, beat * 2.6, 'sine', 0.12, musicGain);
    const box = Math.floor(n / 16) % 2 === 0;
    for (const [f, b] of mel) {
      if (box) musicBox(f, t0, b * beat, 0.05);
      else tone(f, t0, b * beat * 1.3, 'triangle', 0.05, musicGain);
      t0 += b * beat;
    }
    return;
  }
  const soft = version === 'shop' ? 0.7 : 1;
  // Bass auf Eins, Akkordtupfer auf Zwei und Drei.
  tone(root, start, beat * 1.1, 'sine', 0.18 * soft, musicGain);
  tone(root * 2, start, beat * 0.5, 'triangle', 0.05 * soft, musicGain);
  [1, 2].forEach((b) => chord.forEach((f) => tone(f * 2, start + b * beat, beat * 0.55, 'triangle', 0.028 * soft, musicGain)));
  // Melodie: Sinus mit etwas Dreieck, damit sie singt.
  for (const [f, b] of mel) {
    tone(f * up, t0, b * beat * 0.95, 'sine', 0.07 * soft, musicGain);
    tone(f * up, t0, b * beat * 0.6, 'triangle', 0.025 * soft, musicGain);
    // Gegenstimme in der zweiten Hälfte: eine Terz darunter.
    if (version !== 'shop' && Math.floor(n / 16) % 2 === 1) tone(f * up * 0.794, t0, b * beat * 0.9, 'sine', 0.03, musicGain);
    t0 += b * beat;
  }
  if (version === 'shop') return;
  // Schellenkranz auf Zwei und Drei.
  [1, 2].forEach((b) => noise(start + b * beat, 0.08, 0.035, 7000, 1.4));
  if (version === 'fire') {
    tone(65, start, 0.5, 'sine', 0.28, musicGain, 45);
    if (i % 4 === 3) for (let k = 0; k < 6; k++) tone(70, start + beat * 2 + k * beat / 6, 0.12, 'sine', 0.12 + k * 0.02, musicGain, 50);
    chord.forEach((f) => tone(f * 4, start, beat * 2.8, 'triangle', 0.012, musicGain));
  }
}

/** Welche Fassung gerade gespielt wird (das Fest stellt sie über setMoodLevel ein). */
function festVersion(): 'box' | 'band' | 'fire' | 'credits' {
  return moodLevel < 0.15 ? 'box' : moodLevel < 0.35 ? 'credits' : moodLevel < 0.75 ? 'band' : 'fire';
}

/** Bitterblatts Seemannslied, einmal in Dur: aus C, F, G werden Cis, Fis, Gis (A-Dur). */
export function playShantyMajor(): void {
  if (!ctx || settings.muted || settings.music === 0) return;
  const sharp = (f: number) => {
    const semis = Math.round(12 * Math.log2(f / 440));
    const pc = ((semis % 12) + 12) % 12;
    return [3, 8, 10].includes(pc) ? f * Math.pow(2, 1 / 12) : f;
  };
  const e8 = 60 / 140 / 2;
  let t = ctx.currentTime + 0.1;
  for (const bar of PIRATE_THEME.slice(0, 2)) {
    bar.forEach((f, k) => { if (f) tone(sharp(f), t + k * e8, e8 * 0.9, 'triangle', 0.05, musicGain); });
    t += e8 * 8;
  }
}

const MOODS: Record<Mood, Track> = {
  // Piratenalarm: Moll, treibende Pauken, tiefe Bläser und ein eigenes Seemannslied als Leitmotiv.
  // Ruhig (Stufe 0: Einsatzbesprechung, Pause) klingt das Motiv nur als Spieluhr über einem leisen Teppich.
  pirates: {
    beat: 60 / 128, beats: 4,
    chords: [[110.0, 130.81, 164.81], [87.31, 110.0, 130.81], [98.0, 123.47, 146.83], [82.41, 103.83, 123.47]],
    bass: [55.0, 43.65, 49.0, 41.2],
    melody: [440.0, 493.88, 523.25, 587.33, 659.25],
    bar(start, t, n) {
      const chord = t.chords[n % t.chords.length];
      const root = t.bass[n % t.bass.length];
      const theme = PIRATE_THEME[n % PIRATE_THEME.length];
      const e8 = t.beat / 2;
      if (moodLevel < 0.05) {
        BAR_PADS(start, t, n, 0.035, 600);
        tone(root, start, t.beat * 3.5, 'sine', 0.1, musicGain);
        theme.forEach((f, i) => { if (f && i % 2 === 0) tone(f * 2, start + i * e8, 0.6, 'sine', 0.025, musicGain); });
        if (n % 4 === 3) noise(start + t.beat * 2, t.beat * 2, 0.015, 400, 0.5);
        return;
      }
      for (let i = 0; i < 8; i++) tone(root, start + i * e8, t.beat * 0.4, 'triangle', i % 2 ? 0.08 : 0.16, musicGain);
      [0, 2].forEach((b) => { tone(70, start + b * t.beat, 0.3, 'sine', 0.3, musicGain, 40); noise(start + b * t.beat, 0.15, 0.06, 200, 0.6); });
      [1, 3].forEach((b) => noise(start + b * t.beat, 0.1, 0.07, 2500, 1));
      chord.forEach((f) => tone(f * 2, start, t.beat * 3.8, 'sawtooth', 0.012, musicGain));
      // Leitmotiv: immer da, damit die Abwehr eine richtige Melodie hat.
      theme.forEach((f, i) => { if (f) tone(f, start + i * e8, e8 * 0.85, 'square', 0.016, musicGain); });
      // Je später die Welle, desto dichter: Sechzehntel-Hi-Hats, Gegenstimme, Oktav-Fanfare, tiefe Streicher.
      if (moodLevel > 0.3) for (let i = 0; i < 16; i++) noise(start + i * (t.beat / 4), 0.04, i % 4 === 0 ? 0.05 : 0.025, 7000, 1.5);
      if (moodLevel > 0.45) [0, 1, 2, 3].forEach((i) => tone(chord[(i + n) % chord.length] * 4, start + i * t.beat + e8, e8 * 0.7, 'triangle', 0.018, musicGain));
      if (moodLevel > 0.6) theme.forEach((f, i) => { if (f) tone(f * 2, start + i * e8, e8 * 0.6, 'triangle', 0.012, musicGain); });
      if (moodLevel > 0.85) tone(root / 2, start, t.beat * 4, 'sawtooth', 0.03, musicGain, 300);
    },
  },
  // v1.20 Das Große Fest: der Festwalzer, Fassung nach Stimmungsstufe. Das Tempo hängt an der Fassung.
  festival: {
    get beat() { const v = festVersion(); return v === 'box' ? 60 / 96 : v === 'credits' ? 60 / 84 : v === 'fire' ? 60 / 132 : 60 / 120; },
    beats: 3, chords: [], bass: [], melody: [],
    bar(start, t, n) { festBar(start, t.beat, n, festVersion()); },
  },
  // Am Steg: Wasser plätschert, langsame Gitarrentupfer.
  fishing: {
    beat: 60 / 66, beats: 4,
    chords: [[196.0, 246.94, 293.66], [164.81, 196.0, 246.94], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]],
    bass: [98.0, 82.41, 87.31, 98.0],
    melody: [587.33, 659.25, 783.99, 880.0, 987.77],
    bar(start, t, n) {
      const chord = t.chords[n % t.chords.length];
      noise(start, t.beat * 4 + 0.3, 0.025, 500, 0.4);
      tone(t.bass[n % t.bass.length], start, t.beat * 3, 'sine', 0.12, musicGain);
      chord.forEach((f, i) => tone(f * 2, start + i * 0.12 + t.beat, 1.4, 'triangle', 0.04, musicGain));
      // Beim Warten auf den Biss bleibt es ganz leise, beim Drillen kommt ein pochender Bass dazu.
      if (moodLevel >= 0.2 && Math.random() < 0.5) tone(t.melody[Math.floor(Math.random() * t.melody.length)], start + t.beat * 2.5, 1.2, 'sine', 0.05, musicGain);
      if (moodLevel > 0.6) for (let i = 0; i < 8; i++) tone(t.bass[n % t.bass.length] * 2, start + i * (t.beat / 2), 0.15, 'triangle', 0.07, musicGain);
    },
  },
  // Backstube: munter, Holzblock-Takt und Spieluhr.
  bakery: {
    beat: 60 / 116, beats: 4,
    chords: [[261.63, 329.63, 392.0], [293.66, 349.23, 440.0], [246.94, 293.66, 392.0], [261.63, 329.63, 392.0]],
    bass: [130.81, 146.83, 98.0, 130.81],
    melody: [1046.5, 1174.66, 1318.51, 1567.98, 1760.0],
    bar(start, t, n) {
      const chord = t.chords[n % t.chords.length];
      [0, 2].forEach((b) => tone(t.bass[n % t.bass.length], start + b * t.beat, t.beat * 0.8, 'triangle', 0.13, musicGain));
      [1, 3].forEach((b) => chord.forEach((f) => tone(f, start + b * t.beat, 0.2, 'triangle', 0.03, musicGain)));
      for (let i = 0; i < 4; i++) tone(1400 + (i % 2) * 300, start + i * t.beat + t.beat / 2, 0.03, 'square', 0.02, musicGain);
      for (let i = 0; i < 4; i++) if (Math.random() < 0.5) tone(t.melody[Math.floor(Math.random() * t.melody.length)], start + i * t.beat, 0.5, 'sine', 0.04, musicGain);
    },
  },
};

/** Jeder Sektor legt eine eigene Klangschicht über das Stück. */
function sectorLayer(start: number, barLen: number, n: number): void {
  if (settings.sectorSound === false) return;
  switch (game.journey.sector) {
    case 'nebula':
      // Nebelhafen: fernes Nebelhorn und weiches Rauschen.
      noise(start, barLen + 0.3, 0.018, 350, 0.5);
      if (n % 4 === 0) { tone(110, start + 0.2, 2.6, 'sawtooth', 0.02, musicGain); tone(82.4, start + 0.2, 2.6, 'sine', 0.05, musicGain); }
      break;
    case 'frost':
      // Frostgürtel: gläserne Glöckchen und knisterndes Eis.
      for (let i = 0; i < 3; i++) if (Math.random() < 0.6) tone(2093 + Math.random() * 1500, start + Math.random() * barLen, 0.6, 'sine', 0.02, musicGain);
      if (Math.random() < 0.5) noise(start + Math.random() * barLen, 0.08, 0.03, 5000, 2);
      break;
    case 'ember':
      // Glutwolke: tiefer Herzschlag und knackende Glut.
      [0, 0.35].forEach((o) => tone(58, start + o, 0.25, 'sine', 0.12, musicGain, 40));
      for (let i = 0; i < 4; i++) if (Math.random() < 0.5) noise(start + Math.random() * barLen, 0.03, 0.05, 3000, 3);
      break;
    case 'quiet':
      // Stille Weite: eine einzelne, lang ausklingende Klangschale.
      if (n % 2 === 0) { tone(523.25, start + 0.1, 4, 'sine', 0.035, musicGain); tone(1046.5 * 1.01, start + 0.1, 3, 'sine', 0.012, musicGain); }
      break;
    default:
  }
}

/** v1.20: Jedes Fest legt eine leise eigene Klangschicht über das Stück. */
function festLayer(start: number, barLen: number, n: number): void {
  const f = activeFestival();
  if (!f) return;
  switch (f.id) {
    case 'winter':
      // Wintermarkt: Schlittenglöckchen und eine Celesta-Tonleiter.
      if (n % 2 === 0) for (let i = 0; i < 4; i++) noiseTo(start + i * (barLen / 4), 0.06, 0.012, 7000, 3, musicGain);
      if (Math.random() < 0.6) [1318.51, 1567.98, 2093.0].forEach((fq, i) => tone(fq, start + barLen * 0.5 + i * 0.14, 0.9, 'sine', 0.018, musicGain));
      break;
    case 'blossom':
      // Teeblütenfest: pentatonische Flöte.
      if (Math.random() < 0.7) { const p = [587.33, 659.25, 783.99, 880.0, 1046.5]; tone(p[Math.floor(Math.random() * p.length)], start + Math.random() * barLen * 0.6, 1.1, 'triangle', 0.02, musicGain); }
      break;
    case 'meteor':
      // Sternschnuppennacht: hohe Spieluhr-Tupfer.
      for (let i = 0; i < 2; i++) if (Math.random() < 0.6) tone(1760 + Math.random() * 1200, start + Math.random() * barLen, 0.7, 'sine', 0.016, musicGain);
      break;
    case 'lantern':
      // Laternenfest: gezupfte Saiten.
      if (n % 2 === 1) [392.0, 440.0, 587.33].forEach((fq, i) => tone(fq * 2, start + i * 0.18, 0.5, 'triangle', 0.022, musicGain));
      break;
  }
}

let nextBarTime = 0;
let bar = 0;
let playing: MusicTrack | Mood = 'teatime';

/** Das gewählte Stück, sofern freigeschaltet; sonst die Teestunde. */
export function currentTrack(): MusicTrack {
  const want = settings.track ?? 'teatime';
  return trackUnlocked(game, want) ? want : 'teatime';
}

function startMusic(): void {
  if (!ctx || musicTimer !== undefined) return;
  nextBarTime = ctx.currentTime + 0.2;
  musicTimer = window.setInterval(() => {
    if (!ctx) return;
    if (settings.muted || settings.music === 0) return;
    const want: MusicTrack | Mood = mood ?? currentTrack();
    if (want !== playing) {
      playing = want;
      bar = 0;
      nextBarTime = Math.max(nextBarTime, ctx.currentTime + 0.3);
    }
    if (nextBarTime < ctx.currentTime) nextBarTime = ctx.currentTime + 0.1;
    while (nextBarTime < ctx.currentTime + 1.5) {
      const t = (MOODS as Record<string, Track>)[playing] ?? TRACKS[playing as MusicTrack];
      if (!mood) { sectorLayer(nextBarTime, t.beat * t.beats, bar); festLayer(nextBarTime, t.beat * t.beats, bar); }
      t.bar(nextBarTime, t, bar++);
      nextBarTime += t.beat * t.beats;
    }
  }, 300);
}

// ---------- Umgebung: Stimmengewirr, Porzellan, Kessel, Regen (v1.3) ----------

let ambGuests = 0;
/** Wie viele Gäste gerade im Laden sitzen (vom Laden gemeldet). */
export function setAmbienceGuests(n: number): void { ambGuests = n; }

interface Bed { gain: GainNode }
let murmur: Bed | null = null;
let rain: Bed | null = null;
let ambTimer: number | undefined;
let nextKettle = 0;

function noiseBed(type: BiquadFilterType, freq: number, q: number): Bed | null {
  if (!ctx) return null;
  const src = ctx.createBufferSource();
  src.buffer = ensureNoise(ctx);
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = 0;
  src.connect(f);
  f.connect(g);
  g.connect(sfxGain);
  src.start();
  return { gain: g };
}

function kettle(t: number): void {
  if (!ctx) return;
  noiseTo(t, 2.4, 0.012, 300, 0.6, sfxGain);
  tone(1650, t + 1.6, 2.2, 'triangle', 0.012, sfxGain, 2050);
  tone(3300, t + 1.8, 1.8, 'sine', 0.004, sfxGain, 4100);
}

function clink(t: number): void {
  const f = 2500 + Math.random() * 1100;
  tone(f, t, 0.18, 'sine', 0.018 + Math.random() * 0.014, sfxGain);
  tone(f * 2.7, t, 0.08, 'sine', 0.006, sfxGain);
  if (Math.random() < 0.4) tone(f * 0.92, t + 0.09, 0.14, 'sine', 0.012, sfxGain);
}

/** Lautstärke der Hintergrundgeräusche (früher nur an/aus). */
export function ambienceVolume(s: { ambience?: boolean; ambienceVol?: number }): number {
  if (typeof s.ambienceVol === 'number') return Math.max(0, Math.min(1, s.ambienceVol));
  return s.ambience === false ? 0 : 1;
}

function startAmbience(): void {
  if (!ctx || ambTimer !== undefined) return;
  murmur = noiseBed('bandpass', 420, 0.7);
  rain = noiseBed('highpass', 2600, 0.5);
  nextKettle = ctx.currentTime + 60 + Math.random() * 120;
  ambTimer = window.setInterval(() => {
    if (!ctx || !murmur || !rain) return;
    const t = ctx.currentTime;
    const vol = ambienceVolume(settings);
    const on = vol > 0 && !settings.muted && document.visibilityState === 'visible' && !mood;
    const crowd = on ? vol * Math.min(0.05, 0.006 + ambGuests * 0.0055) * (0.85 + Math.random() * 0.3) : 0;
    murmur.gain.gain.setTargetAtTime(crowd, t, 0.8);
    rain.gain.gain.setTargetAtTime(on && rainyDay(new Date()) ? 0.03 * vol : 0, t, 1.5);
    if (!on) return;
    if (Math.random() < (0.03 + ambGuests * 0.02) * vol) clink(t + Math.random() * 0.8);
    if (t > nextKettle) {
      kettle(t);
      nextKettle = t + 180 + Math.random() * 240;
    }
  }, 1000);
}
