// Geräusche und Hintergrundmusik, komplett per Web Audio erzeugt (keine Audiodateien, keine Lizenzen).
import { settings } from './store';

export type Sfx = 'click' | 'buy' | 'upgrade' | 'star' | 'catch' | 'discover' | 'arrival' | 'critic' | 'page';

let ctx: AudioContext | null = null;
let master: GainNode;
let sfxGain: GainNode;
let musicGain: GainNode;
let musicTimer: number | undefined;

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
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
  if (!c) return;
  if (c.state === 'suspended') void c.resume();
  applyVolumes();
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
  }
}

// ---------- Musik: ruhiger Lo-fi-Loop ----------

const CHORDS = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [164.81, 196.0, 246.94, 293.66], // Em7
  [146.83, 174.61, 220.0, 261.63], // Dm7
  [130.81, 164.81, 196.0, 246.94], // Cmaj7
];
const BASS = [87.31, 82.41, 73.42, 65.41];
const MELODY = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const BEAT = 60 / 70;

let nextBarTime = 0;
let bar = 0;

function scheduleBar(start: number): void {
  if (!ctx) return;
  const chord = CHORDS[bar % CHORDS.length];
  const barLen = BEAT * 4;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.connect(musicGain);
  for (const f of chord) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    o.detune.value = (Math.random() - 0.5) * 8;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(0.06, start + 0.8);
    g.gain.linearRampToValueAtTime(0.045, start + barLen - 0.4);
    g.gain.linearRampToValueAtTime(0.0001, start + barLen + 0.3);
    o.connect(g);
    g.connect(filter);
    o.start(start);
    o.stop(start + barLen + 0.4);
  }
  [0, 2].forEach((beat) => tone(BASS[bar % BASS.length], start + beat * BEAT, BEAT * 1.6, 'sine', 0.16, musicGain));
  for (let i = 0; i < 8; i++) {
    if (Math.random() < 0.3) {
      const f = MELODY[Math.floor(Math.random() * MELODY.length)];
      tone(f, start + i * (BEAT / 2) + Math.random() * 0.03, 0.9, 'sine', 0.05, musicGain);
    }
  }
  bar++;
}

function startMusic(): void {
  if (!ctx || musicTimer !== undefined) return;
  nextBarTime = ctx.currentTime + 0.2;
  musicTimer = window.setInterval(() => {
    if (!ctx) return;
    if (settings.muted || settings.music === 0) return;
    if (nextBarTime < ctx.currentTime) nextBarTime = ctx.currentTime + 0.1;
    while (nextBarTime < ctx.currentTime + 1.5) {
      scheduleBar(nextBarTime);
      nextBarTime += BEAT * 4;
    }
  }, 300);
}
