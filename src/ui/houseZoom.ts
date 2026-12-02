// v1.33 Teehaus-Ausbau: wie weit die Ansicht je Stufe herauszoomt (gemeinsam für Räume und Außenansicht).
/** Wie weit die Ansicht je Stufe herauszoomt (Index = Stufe - 1). Ab Stufe 5 wächst sie langsamer, damit die Kanne antippbar bleibt. */
export const HOUSE_ZOOM = [1, 1.22, 1.45, 1.7, 1.95, 2.15, 2.3, 2.45, 2.55, 2.65];
export const houseZoom = (stage: number): number => HOUSE_ZOOM[Math.max(0, Math.min(HOUSE_ZOOM.length - 1, stage - 1))];

/** Sichtbarer Ausschnitt der Welt als viewBox (der alte Raum bleibt unten mittig). */
export function worldBox(stage: number, w = 800, h = 420, k = 1): { x: number; y: number; w: number; h: number } {
  const z = 1 + (houseZoom(stage) - 1) * k;
  return { x: -(w / 2) * (z - 1), y: -h * (z - 1), w: w * z, h: h * z };
}

/** Prozent-Position eines Weltpunkts im sichtbaren Ausschnitt. */
export function worldPct(stage: number, x: number, y: number, w = 800, h = 420): { left: number; top: number } {
  const b = worldBox(stage, w, h);
  return { left: ((x - b.x) / b.w) * 100, top: ((y - b.y) / b.h) * 100 };
}

