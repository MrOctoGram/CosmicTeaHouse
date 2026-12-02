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
    5: 'A whole upper storey with a reading nook, a sofa and a lift. Crates pile up in the kitchen and the greenhouse grows a second level.',
    6: 'A little quarter grows around the tea house, with market stalls and lanterns. Delivery drones restock the kitchen and trees grow in the greenhouse.',
    7: 'The tea house becomes part of a station ring: curved hull walls, portholes and a tube full of tea capsules. Plus big brewing vats and a waterfall.',
    8: 'A little tea train runs along under the roof. A conveyor belt hums in the kitchen and bees buzz in the greenhouse.',
    9: 'A moon harbour with a docked ship. The staff get their own table and a giant moon flower blooms in the greenhouse.',
    10: 'The enormous station: a golden teapot chandelier, fireworks above the glass roof, a giant samovar and a tea tree reaching up to the roof.',
  } as Record<number, string>,
  next: 'Next: {name}',
  needs: 'Buildings in the tea house: {n} of {need}',
  bonus: '+5% production per stage, currently {pct}',
  build: 'Expand',
  built: 'The tea house has grown: {name}!',
  soon: 'The next stages, all the way to the enormous station, are already in the works.',
  done: 'The enormous station is complete. Take a look around, there is lots to discover.',
  outside: 'You can see it from outside, too.',
};
