// Texts for v1.21 Comfort: postcards, return summary, collect all, keyboard shortcuts, exact numbers.
import type { komfortDe } from './komfort.de';

export const komfortEn: typeof komfortDe = {
  postcard: {
    title: 'Postcard from {name}',
    from: 'Warm wishes, {name}',
    tip: 'A little tip was tucked inside: {n} coins.',
    tipDone: 'You’ve already had today’s tip. More post arrives tomorrow.',
    hint: 'Read postcard',
    readAll: 'Read all postcards',
    readAllDone: 'Read {n} postcards: {coins} coins in tips.',
    messages: {
      crew: [
        'Dear tea shop folks, the station is humming so peacefully today. I think it’s your honey tea. Please don’t tell anyone I had two cups.',
        'We flew past the Ring Nebula. The whole bridge smelled of lemon and mint, because I’d brought a flask of your tea.',
        'Sometimes I think your shop is the real centre of the station. Navigation says otherwise, but navigation doesn’t drink tea.',
      ],
      glorbs: [
        'Blubb! Sorry the postcard is a bit damp. I kept it in comet ice so it would stay fresh.',
        'My aunt tried your iced tea and popped three times with joy. Don’t worry, Glorbs pull themselves back together.',
        'Today I found a jelly pearl that looks just like your teapot. I’ll bring it next time. Maybe. It’s very pretty.',
      ],
      vexari: [
        'Greetings from Z’ix the trader. Everyone at the ember market asks about your pepper tea. I tell them it’s a secret. Good for the price.',
        'I haggled for three moons and then traded it all for one tin of your tea blend. Best deal of my life.',
        'A Vexari proverb: whoever has good tea needs no map. I just made it up, but it’s true.',
      ],
      lumids: [
        'We’re glowing a little brighter than usual today. We think it’s your blossom tea. Or the sun. Probably the tea.',
        'Yesterday we built a little constellation for you. It looks like a teacup if you squint.',
        'Quiet greetings from the clearing. We saw the lantern in your window and felt right at home.',
      ],
      pebbles: [
        'Grandpa Gneiss here. I rolled three centimetres yesterday. For a pebble, that’s an adventure. I needed a tea afterwards.',
        'My grandson asked where the best tea in the galaxy is. I thought about it for a very long time. About forty years. Then I said: your place.',
        'I found a very smooth stone and thought of you. I’m not sure why. Maybe because it’s so cosy.',
      ],
      squids: [
        'Ink writes with eight arms at once, so this card got a bit wild. The main thing: thank you for the tea!',
        'We painted your teapot. In ink. On a shell. It hangs in our cave now and everyone admires it.',
        'A little tip from the sea floor: if you hum while fishing, you catch more. I’ve never proved it, but it’s good for the mood.',
      ],
      moths: [
        'Fuzz here! The fog in Nebula Harbour is so thick today that I can’t see my own antennae. But I can always find your lantern light.',
        'I named a lantern after you. It flickers a little when it’s happy. Just like me when there’s tea.',
        'A little moth wisdom: you don’t need to know where you’re flying. You only need to know where it’s warm. With you.',
      ],
      tardis: [
        'Tilda says hello from the Frost Ring. I only slept eleven hours today, a record! Then straight to a boiling tea. Lovely.',
        'I found a pebble in the ice that has been lying there for a thousand years. It looked a bit lonely. I told it about you.',
        'If I freeze again, please wake me with glacier mint. It’s the nicest alarm clock I know.',
      ],
      newts: [
        'FIZZ! Sorry, one corner of this card is a bit singed. I got too excited while writing.',
        'Ember Station has an iced tea day now. Guess who invented it. Little hint: he’s orange and he sparks.',
        'My tail is glowing extra bright today. Grandma says that comes from good tea and good friends. So, from you!',
      ],
      whales: [
        'Dear tea house, Aunt Melody is humming you a verse across space. If there’s a soft rumble today, that was me.',
        'The Quiet Lane is so calm you can hear the tea steeping. I pictured myself sitting by your window.',
        'An old whale saying: swim slowly and you see more stars. Drink slowly and you taste more tea.',
      ],
    },
  },
  welcome: {
    meanwhile: 'While you were away',
    cellar: '{n} teas in the cellar matured a stage further.',
    cellarLegend: '{n} teas in the cellar are legendary and waiting to be tasted.',
    games: '{n} games are ready again.',
    postcards: '{n} postcards with tips are waiting at the counter.',
    talents: '{n} talent points are waiting for you.',
    collection: '{n} new entries in your collection.',
    go: 'Go',
    collectAll: 'Collect everything',
    collected: 'Collected: {coins} coins.',
  },
  cellarAll: 'Taste all legendary ({n})',
  next: {
    label: 'Up next',
    affordable: '{name} affordable now',
    in: '{name} in {time}',
  },
  exact: 'Exactly: {n}',
  keys: {
    title: 'Keyboard shortcuts',
    open: 'Keyboard shortcuts',
    intro: 'On PC, lots of things are quicker with the keyboard. Shortcuts work whenever no text field is active.',
    list: [
      ['1 / 2 / 3 / 4', 'Tea shop, kitchen, greenhouse, Star Harbour'],
      ['Space', 'Brew tea (in the shop)'],
      ['B', 'Recipe book'],
      ['S', 'Collection'],
      ['T', 'Talents'],
      ['G', 'Games'],
      ['V', 'Pantry'],
      ['L', 'Fishing lexicon'],
      ['K', 'Tea cellar'],
      ['R', 'Star journey'],
      ['A', 'Tasks'],
      ['E', 'Settings'],
      ['?', 'This overview'],
      ['Esc', 'Close window'],
      ['Space / P', 'Pause (pirate defense)'],
    ],
  },
};
