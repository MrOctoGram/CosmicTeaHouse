// Texts for v1.6 "Grand Journey": star tree, tea treasure, tea aroma, automation and the Grand Tea House.
import type { reiseDe } from './reise.de';

export const reiseEn: typeof reiseDe = {
  branches: { shop: 'Shop', stars: 'Stars', guests: 'Guests', travel: 'Travel' },
  needs: 'needs “{name}”',
  marksTotal: 'Stamps collected: {n} · +{pct} production for good',
  nextMark: 'Next stamp in {n} star coins',
  pending: '+{n} stamps when you set off',
  pendingShort: '+{n}',
  goal: 'Grand Tea House: {n} of {goal} stamps',
  treasure: {
    title: 'Tea treasure',
    desc: 'You can put spare stamps into the tea treasure at any time. Every level gives +5% production for good, and each costs a little more.',
    level: 'Level {n} · production {x}',
    buy: 'Put in · {n} stamps',
  },
  auto: {
    title: 'Automation',
    buy: 'Busy drones buy buildings',
    stars: 'Star net catches shooting stars',
    orders: 'Order butler serves orders',
  },
  autoStar: 'Landed in the star net: {what}',
  autoOrder: 'The order butler served {name}: +{n}',
  autoWhat: { tip: 'tip +{n}', rush: 'rush hour', ceremony: 'tea ceremony', comet: 'Golden Comet', shower: 'star shower' },
  scent: {
    title: 'Tea aroma',
    stat: 'Tea aroma ({n} points)',
    hint: 'Tea aroma grows with everything you collect: achievements, fish species, cookie recipes, gear in the guest album and stories you have read. Scented candles turn it into production.',
  },
  finale: {
    title: 'The Grand Tea House of the Galaxy',
    text: [
      'Two thousand travel stamps now fill the journal, one beside the other, from every ring and every nebula.',
      'Grandpa Oolong leafs through it for a long time. Then he closes it and simply says: “Do you know what this has become? Not a shop any more. A home, for everyone who is on the road.”',
      'All across the galaxy, travellers tell each other about the little tea room where there is always a warm pot. The Grand Tea House, that is what they call it now.',
    ],
    thanks: 'Thank you for travelling with us for so long. The game does not end here: your tea house keeps running, and new guests are already on their way.',
    button: 'Keep brewing',
  },
};
