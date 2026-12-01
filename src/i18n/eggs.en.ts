// Texts for v1.31 easter eggs: little finds around the tea house.
import type { eggsDe } from './eggs.de';

export const eggsEn: typeof eggsDe = {
  found: 'Little things discovered: {n} of {total}',
  towel: {
    label: 'Towel on the stool',
    lines: [
      'A towel draped over the stool. Probably left behind by a traveller in a terrible hurry.',
      'The label says, in wobbly handwriting: “Don’t panic.”',
      'You fold it neatly. Just in case someone comes back for it.',
    ],
  },
  mouse: {
    label: 'Little hole in the counter',
    lines: [
      'Psst. A tiny star mouse lives here. Rent-free.',
      'It sniffs at a crumb and vanishes again.',
      'Sometimes it brings a cookie crumb back. Very sometimes.',
    ],
  },
  note: {
    label: 'Note on the cupboard',
    lines: [
      'A note on the cupboard: “Buy milk. And stardust. Do NOT mix them up!”',
      'Below it, in different handwriting: “Too late.”',
    ],
  },
  gnome: {
    label: 'Garden gnome',
    lines: [
      'A little garden gnome with a watering can. Nobody knows who put it here.',
      'It looks as if it moved just a moment ago.',
      'Its watering can is always slightly damp. Odd.',
    ],
  },
};
