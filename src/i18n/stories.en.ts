// Regulars' stories (English). Same structure as stories.de.ts.
import type { SpeciesId } from '../game/data';
import type { Finale, StoryChapter } from './stories.de';
import { ferneStoriesEn } from './ferne.en';

export const storiesEn: Record<SpeciesId, StoryChapter[]> = {
  ...ferneStoriesEn,
  crew: [
    {
      title: 'The Last Shift',
      lines: [
        'Ada sets down her cup and sighs happily.',
        '“Thirty years I’ve run this station. Tomorrow was supposed to be my last shift.”',
        'She looks out of the porthole. “But who’ll look after the best tea at the edge of the galaxy then?”',
      ],
      echo: {},
      choices: [
        { label: '“Stay a little longer.”', reply: 'Ada laughs softly. “A few more shifts, then. But only because the tea is this good.”' },
        { label: '“You’ve earned your rest.”', reply: '“Maybe.” She leans back. “But rest just tastes better with tea.”' },
      ],
    },
    {
      title: 'A Letter from Long Ago',
      lines: [
        'Ada shows you a crumpled letter.',
        '“The very first owner of this shop wrote it to me. Everyone just called him Grandpa Oolong.”',
        '“He writes: One day, guests from everywhere will sit here. Then hold a Star Festival, like in the old days.”',
        'She smiles at the colourful crowd at the counter. “I think that day isn’t far off.”',
      ],
      echo: {
        'crew:0:0': '“You told me to stay. I’m glad I listened.”',
        'crew:0:1': '“You said I’d earned my rest. I found it right here at the counter.”',
      },
      choices: [
        { label: '“Let’s hold the Star Festival!”', reply: 'Ada beams. “Then we need guests from everywhere. And lanterns. Lots and lots of lanterns.”' },
        { label: '“Tell me more about Grandpa Oolong.”', reply: '“He made the first teapot himself, with a face on it. Yours looks a lot like it.”' },
      ],
    },
    {
      title: 'The Invitations',
      lines: [
        'Handwritten cards are piling up on the counter. Ada is licking the last envelope.',
        '“Invitations to the Star Festival. One for every species that has ever had tea here.”',
        'She pauses. “The only question is how big the festival should be.”',
      ],
      echo: {
        'crew:1:0': '“You wanted to celebrate, so we’re celebrating. I’ve already ordered three hundred lanterns.”',
        'crew:1:1': '“Grandpa Oolong would have wanted us to bring the festival back. I can feel it.”',
        'vexari:1:0': '“Z’ix told me you offered to help her. Word gets around, you know.”',
        'glorbs:1:0': '“And Blubb’s mum is coming too! I sent her a waterproof card.”',
      },
      choices: [
        { label: '“Invite everyone. Truly everyone.”', reply: '“Everyone!” Ada laughs and reaches for the next pile of cards. “It’ll be loud. And wonderful.”' },
        { label: '“Let’s keep it small and cosy.”', reply: '“Small and cosy,” she repeats happily. “Like an evening with good friends.”' },
      ],
    },
  ],
  glorbs: [
    {
      title: 'Little Bubbles',
      lines: [
        'Blubb wobbles nervously on his stool.',
        '“It’s the first time I’ve been this far from home,” he gurgles.',
        '“But it smells a little like moon sugar here. That’s good.”',
      ],
      echo: {},
      choices: [
        { label: '“This can be your home too.”', reply: 'Blubb turns slightly pink. “Home … with tea. I like that.”' },
        { label: '“Tell me about your planet.”', reply: '“Everything is soft and cool there. And on holidays it rains jelly!”' },
      ],
    },
    {
      title: 'A Postcard',
      lines: [
        'Blubb has brought a postcard. It’s a little damp.',
        '“From my mum! She’s asking if I’m eating enough.”',
        'He absorbs the cup until it disappears completely. “Now I am.”',
      ],
      echo: {
        'glorbs:0:0': '“I wrote to her that I’ve found a second home here. She sent back three exclamation marks.”',
        'glorbs:0:1': '“I told her you asked about the jelly rain. She thought that was very polite.”',
        'crew:1:0': '“Captain Ada says there’s going to be a Star Festival soon. Is that true?”',
      },
      choices: [
        { label: '“Why not invite your mum to the festival?”', reply: 'Blubb bubbles with excitement. “Really? She’s never seen the station!”' },
        { label: '“Write to her that you’re doing well.”', reply: '“I will. And I’ll draw you on it too. With the teapot.”' },
      ],
    },
    {
      title: 'A Visit from the Deep',
      lines: [
        'Today Blubb isn’t alone. Next to him wobbles a larger, very proud Glorb.',
        '“This is my mum,” he whispers. “She’s trying everything.”',
        'Mama Glorb takes a sip and closes her eyes. “Tastes almost like jelly rain.”',
      ],
      echo: {
        'glorbs:1:0': '“Thank you for inviting her,” Blubb gurgles. “She’s staying until after the festival.”',
        'glorbs:1:1': '“She saw the postcard with you on it and set off straight away,” Blubb gurgles.',
        'squids:0:0': '“She even read Ink’s poem on the wall. Three times.”',
      },
      choices: [
        { label: '“Let me show her our Glorb jelly.”', reply: 'Mama Glorb absorbs the recipe. “I’ll teach it to everyone back home!”' },
        { label: '“Come on, I’ll show you the garden.”', reply: 'Between the beds, both of them wobble happily back and forth. A moon lily bows.' },
      ],
    },
  ],
  vexari: [
    {
      title: 'Four Hands, Four Deals',
      lines: [
        'Z’ix counts coins with two hands, drinks with the third and waves with the fourth.',
        '“Nice shop. Really nice shop. Shame if business went badly, hm?”',
        'Then she laughs. “Just kidding. I’m here to buy, not to threaten.”',
      ],
      echo: {},
      choices: [
        { label: '“Nice try.”', reply: 'Z’ix grins with every tooth. “I like you. Someone I can do business with.”' },
        { label: '“Nobody threatens anyone here. We drink tea.”', reply: '“Fair.” She raises three hands. “Then I’ll drink. And I’ll even pay.”' },
      ],
    },
    {
      title: 'The Small Print',
      lines: [
        'Z’ix is quieter today. Her antennae droop.',
        '“Let’s say I owe someone something. A shipment of geode salt, for quite a long time now.”',
        'She pushes her empty cup towards you. “Another one. Something calming this time.”',
      ],
      echo: {
        'vexari:0:0': '“You saw right through me, so I’ll tell you the truth.”',
        'vexari:0:1': '“You said we drink tea here. So I drink instead of talking. Mostly.”',
      },
      choices: [
        { label: '“Can I help?”', reply: 'Z’ix blinks in surprise with all four eyes. “Nobody just offers a Vexari help like that.”' },
        { label: '“Who do you owe?”', reply: '“A stone. A very old, very patient stone. You’ll meet him soon enough.”' },
      ],
    },
    {
      title: 'The Debt',
      lines: [
        'Z’ix sits bolt upright. Three seats down, Grandpa Gneiss inches his way towards the counter.',
        '“He’s here,” she hisses. “For four hundred years I’ve been waiting for him to forget that shipment.”',
        '“He never forgets anything. Stones don’t forget.”',
      ],
      echo: {
        'vexari:1:0': '“You wanted to help. Now would be a good moment.”',
        'pebbles:1:1': '“So he told you about me? Then you already know.”',
      },
      choices: [
        { label: '“Pay him in tea instead of salt.”', reply: 'Z’ix sets a steaming pot in front of Grandpa Gneiss. After a long pause, he grinds out: “Accepted.”' },
        { label: '“Just tell him the truth.”', reply: 'For the first time, Z’ix talks without a sales trick. Grandpa Gneiss nods so slowly it takes almost a minute.' },
      ],
    },
  ],
  lumids: [
    {
      title: 'A Glow',
      lines: [
        'One-Who-Glows floats a hand’s breadth above the stool.',
        '“Every sip makes me a little brighter,” it says, in a voice like a glockenspiel.',
        '“That’s nice. I haven’t glowed this brightly in a while.”',
      ],
      echo: {},
      choices: [
        { label: '“You glow beautifully.”', reply: 'For a moment the light turns rosy. “Thank you. Nobody has told me that in a long time.”' },
        { label: '“What makes you glow?”', reply: '“Warmth. Company. And star blossoms, but don’t tell anyone.”' },
      ],
    },
    {
      title: 'Fading',
      lines: [
        'At the edges of One-Who-Glows, the light flickers.',
        '“Lumids fade eventually. That isn’t sad, just part of the journey.”',
        'It looks at the guests at the counter. “But I’d like to stay a little longer. It’s warm here.”',
      ],
      echo: {
        'lumids:0:1': '“You asked what makes me glow. I think the answer is sitting right here at the counter.”',
      },
      choices: [
        { label: '“Stay as long as you like.”', reply: '“Then I’ll stay a long time,” it chimes. The flickering calms down.' },
        { label: '“We’ll make you a light that lasts.”', reply: 'It floats closer. “A light that lasts? There’s no such thing for Lumids. Not yet.”' },
      ],
    },
    {
      title: 'The Lantern Light',
      lines: [
        'Ada is hanging up the first festival lanterns. They’re still dark.',
        'One-Who-Glows looks at them for a long time. “I could light them. All of them.”',
        '“It would cost a little light. But for a festival like this, it would be light well spent.”',
      ],
      echo: {
        'lumids:1:1': '“You wanted to make me a light that lasts. Maybe it’s these lanterns.”',
        'crew:2:0': '“With this many guests we need lots of lanterns,” says Ada, handing over the next box.',
        'crew:2:1': '“A small festival only needs a few lanterns,” says Ada. “But they should be lovely.”',
      },
      choices: [
        { label: '“Shine for the festival.”', reply: 'One lantern after another begins to glow. One-Who-Glows no longer flickers. It shines.' },
        { label: '“Rest. We’ll light them.”', reply: '“Then I’ll just glow along with you,” it chimes, and for the first time it properly sits down.' },
      ],
    },
  ],
  pebbles: [
    {
      title: 'Very Slowly',
      lines: [
        'It takes Grandpa Gneiss eleven minutes to sit down on the stool. Nobody rushes him.',
        '“Warm,” he finally grinds out. “Not hot. Hot is so … hasty.”',
        'A tiny moss garden grows on his back. It wiggles contentedly.',
      ],
      echo: {},
      choices: [
        { label: '“Take all the time in the world.”', reply: '“I have it.” A long, stony laugh. “I’m older than this station.”' },
        { label: '“Can I help you?”', reply: '“No, no. Slow is right. But thank you.” The moss on his back nods for him.' },
      ],
    },
    {
      title: 'The Song of Stones',
      lines: [
        'Grandpa Gneiss places a cracked-open geode on the counter. Crystals sparkle inside.',
        '“Listen closely. Stones sing. Very quietly and very slowly.”',
        'When you hold your ear to it, you really do hear a faint hum.',
        '“Someone still owes me a few of these,” he grinds. “A whole shipment.”',
      ],
      echo: {
        'pebbles:0:0': '“You gave me time. So now you get a song.”',
        'vexari:1:1': 'You think of Z’ix and her “very old, very patient stone”.',
      },
      choices: [
        { label: '“Sing me the song.”', reply: 'He hums. It takes a quarter of an hour and sounds like mountains, rain and tea.' },
        { label: '“Who owes you?”', reply: '“A Vexari with four hands. She thinks I’ve forgotten.” He smiles a stony smile.' },
      ],
    },
    {
      title: 'A Gift of Stone',
      lines: [
        'Grandpa Gneiss has brought something wrapped in moss: a small teapot made of crystal.',
        '“For the festival,” he grinds. “I’ve been polishing it for two hundred years.”',
        '“You don’t drink from it alone. Only together.”',
      ],
      echo: {
        'vexari:2:0': '“The Vexari paid me in tea. Best deal in centuries.”',
        'vexari:2:1': '“The Vexari told me the truth. That’s worth more than salt.”',
      },
      choices: [
        { label: '“It gets a place of honour on the counter.”', reply: 'The crystal teapot catches the light and paints little rainbows on every guest.' },
        { label: '“Then we’ll all drink from it at the festival.”', reply: '“Good,” he grinds. “That’s how it’s meant to be.” The moss on his back blooms a little.' },
      ],
    },
  ],
  squids: [
    {
      title: 'Ink',
      lines: [
        'Ink sits on three stools at once and writes with all eight arms.',
        'Whenever Ink thinks, a little cloud of ink rises and forms letters in the air.',
        '“I’m a poet,” Ink explains. “A very sought-after one, according to my mother.”',
      ],
      echo: {},
      choices: [
        { label: '“Write one about the shop.”', reply: 'Ink starts scribbling at once. Soon a poem about steaming teapots hangs on the wall.' },
        { label: '“May I read something?”', reply: 'Ink hands you a page. It’s a poem about the loneliness of the deep sea. And about biscuits.' },
      ],
    },
    {
      title: 'The Blank Page',
      lines: [
        'Today there’s only a blank page in front of Ink. No ink clouds anywhere.',
        '“I can’t think of anything,” Ink sighs. “Eight arms and not a single thought.”',
        'Ink looks around: Blubb and his postcards, Z’ix and her coins, the glow by the window seat.',
      ],
      echo: {
        'squids:0:0': '“Since the poem about the shop, everyone wants more. That’s a lot of pressure.”',
        'lumids:1:1': '“One-Who-Glows says you’re making it a light that lasts. I’d love to write about that.”',
        'glorbs:1:0': '“And Blubb’s mum is coming to visit! That’s practically a poem in itself.”',
      },
      choices: [
        { label: '“Write about our guests.”', reply: 'Ink looks around the room, and suddenly ink clouds start rising. Lots of them.' },
        { label: '“Take a break and have some tea first.”', reply: 'Ink drinks. Then another cup. On the third sip, the first word forms in the air: “Thanks.”' },
      ],
    },
    {
      title: 'The Festival Poem',
      lines: [
        'Ink unrolls a long sheet of paper. It reaches from the counter to the door.',
        '“The Festival Poem,” Ink announces. “About everyone who has ever had tea here.”',
        'You spot lines about Ada, about Blubb’s mum, about Grandpa Gneiss and his crystal teapot. And about you.',
      ],
      echo: {
        'crew:2:0': '“With this many guests, the poem just had to be a bit longer,” Ink says apologetically.',
        'crew:2:1': '“For a small festival I kept it extra short,” says Ink. It’s still twelve metres long.',
        'pebbles:2:0': '“I wrote the verse about the crystal teapot in rainbow ink.”',
      },
      choices: [
        { label: '“Read it out at the festival.”', reply: 'Ink blushes in three colours at once. “In front of everyone? All right. But only if you sit in the front row.”' },
        { label: '“Hang it up here on the wall.”', reply: 'Together you unroll the poem along the wall. Guests stop to read it.' },
      ],
    },
  ],
};

export const finaleEn: Finale = {
  title: 'The Star Festival',
  intro: 'The station is glowing. Guests from every corner of the galaxy crowd into the little tea shop, and a star sparkles on every saucer.',
  echo: {
    'crew:2:0': 'Ada really did invite everyone. Even a Krr’Tak freighter docked, just to pick up a tea to go.',
    'crew:2:1': 'It stayed a small festival, with familiar faces and just the right amount of noise.',
    'lumids:2:0': 'Above it all glow the lanterns, lit by One-Who-Glows. It shines brighter than ever.',
    'lumids:2:1': 'You lit the lanterns together. One-Who-Glows sits right in the middle and simply glows along.',
    'glorbs:2:0': 'Mama Glorb hands out Glorb jelly to anyone who doesn’t run away fast enough.',
    'glorbs:2:1': 'Blubb and his mum lead tours through the herb garden. The moon lilies bow to every guest.',
    'vexari:2:0': 'Z’ix and Grandpa Gneiss share a pot. Ever since the tea deal, they’ve been inseparable.',
    'vexari:2:1': 'Z’ix isn’t selling anything today. She just sits there with all four hands around a warm cup.',
    'pebbles:2:0': 'On the counter, the crystal teapot catches the lantern light and paints rainbows on the walls.',
    'pebbles:2:1': 'The crystal teapot passes from hand to hand, from tentacle to tentacle. Everyone takes a sip.',
    'squids:2:0': 'Then it goes quiet. Ink reads the Festival Poem aloud, and at the end even the drones applaud.',
    'squids:2:1': 'The Festival Poem hangs on the wall. Again and again someone stops, reads and smiles.',
  },
  outro: 'Ada raises her cup. “To Grandpa Oolong. And to everyone still to come.” This is where this test version ends. Thanks for playing! Feel free to keep going, collect recipes and decorate your shop.',
};
