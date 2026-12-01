// Texts for v1.33 tea house expansion.
import type { houseDe } from './house.de';

export const houseEn: typeof houseDe = {
  title: 'Expand the tea house',
  stage: 'Stage {n} of {max}: {name}',
  names: ['One room', 'With side rooms', 'With a gallery', 'Under the glass roof', 'A second storey', 'Tea house quarter', 'Small station ring', 'Great station ring', 'Moon harbour', 'Enormous station'],
  descs: {
    2: 'A little table by the window on the left, a bookshelf on the right. The kitchen gets a pantry and the greenhouse two new beds.',
    3: 'A gallery above the shop, a staircase and a small tea bar. Plus a second cooking line with a chef robot and hanging gardens.',
    4: 'A glass roof full of stars, a small stage with music and a window wall in the kitchen. The greenhouse gets a dome.',
  } as Record<number, string>,
  next: 'Next: {name}',
  needs: 'Buildings in the tea house: {n} of {need}',
  bonus: '+5% production per stage, currently {pct}',
  build: 'Expand',
  built: 'The tea house has grown: {name}!',
  soon: 'The next stages, all the way to the enormous station, are already in the works.',
  outside: 'You can see it from outside, too.',
};
