// v1.23 Rückmeldung: kleine Feier-Momente (Konfetti, kurzer Zoom, Klang) für Meilensteine.
// Mit „Weniger Bewegung“ bleibt nur ein sanftes Aufleuchten, ganz ohne Konfetti und Zoom.
import { settings } from '../store';
import { buzz } from '../audio';

const COLORS = ['#E9A23B', '#F2B5B0', '#9CC08B', '#A99BD6', '#A9D8E0', '#FFD447'];
let last = 0;

export function celebrate(size: 'small' | 'big' = 'small'): void {
  if (typeof document === 'undefined') return;
  const now = performance.now();
  if (now - last < 700) return; // mehrere Meilensteine auf einmal: nur eine Feier
  last = now;
  buzz(size === 'big' ? [20, 50, 20, 50, 60] : [15, 40, 15]);
  const stage = document.querySelector<HTMLElement>('.scene-wrap, .room-stage, .gh-stage');
  if (settings.reduceMotion) {
    stage?.classList.add('juice-glow');
    setTimeout(() => stage?.classList.remove('juice-glow'), 900);
    return;
  }
  if (stage) {
    stage.classList.remove('juice-zoom');
    void stage.offsetWidth;
    stage.classList.add('juice-zoom');
    setTimeout(() => stage.classList.remove('juice-zoom'), 650);
  }
  const box = stage?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth, height: innerHeight / 2 };
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  const n = size === 'big' ? 70 : 32;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    const x = box.left + box.width * (0.25 + Math.random() * 0.5);
    const y = box.top + box.height * 0.45;
    const dx = (Math.random() - 0.5) * (size === 'big' ? 520 : 320);
    const dy = -120 - Math.random() * (size === 'big' ? 260 : 160);
    p.style.cssText = `left:${x}px;top:${y}px;background:${COLORS[i % COLORS.length]};--dx:${dx}px;--dy:${dy}px;--r:${Math.round(Math.random() * 720 - 360)}deg;animation-delay:${Math.random() * 80}ms;${i % 3 === 0 ? 'border-radius:50%;width:8px;height:8px;' : ''}`;
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1700);
}

if (typeof window !== 'undefined' && new URLSearchParams(location.search).has('debug')) Object.assign(window, { __celebrate: celebrate });
