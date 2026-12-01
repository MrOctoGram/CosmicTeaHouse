import { masterFor } from '../game/far';
import type { Recipe } from '../game/data';
import { signatureFor, recipeAromas } from '../game/engine';
import type { Dict } from '../i18n';
import { fill } from '../i18n';

export function recipeName(r: Recipe, L: Dict): string {
  const m = masterFor(r);
  if (m) return L.ferne.masters[m.id].name;
  const sig = signatureFor(r);
  if (sig) return L.signatures[sig.id as keyof Dict['signatures']].name;
  if (r.ingredients.length === 0) return L.bases[r.base];
  return fill(L.recipeWith, { base: L.bases[r.base], list: r.ingredients.map((i) => L.ingredients[i]).join(L.listJoin) });
}

export function recipeTags(r: Recipe, L: Dict): string {
  return [L.temps[r.temp], ...recipeAromas(r).map((a) => L.aromas[a])].join(' · ');
}

export function sigText(id: string, L: Dict) {
  return L.signatures[id as keyof Dict['signatures']];
}
