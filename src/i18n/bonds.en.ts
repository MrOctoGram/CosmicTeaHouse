// Texts for v1.20 "Ties at the Counter" (English). Structure mirrors bonds.de.ts.
import type { SpeciesId } from '../game/data';
import type { PairId } from '../game/bonds';
import type { BLine, BondScene } from './bonds.de';

const n = (text: string): BLine => ({ who: 'narr', text });
const ada = (text: string): BLine => ({ who: 'crew', text });
const blubb = (text: string): BLine => ({ who: 'glorbs', text });
const zix = (text: string): BLine => ({ who: 'vexari', text });
const one = (text: string): BLine => ({ who: 'lumids', text });
const gneiss = (text: string): BLine => ({ who: 'pebbles', text });
const ink = (text: string): BLine => ({ who: 'squids', text });
const qu = (text: string): BLine => ({ who: 'quarz', text });
const tw = (text: string): BLine => ({ who: 'funkel', text });
const gl = (text: string): BLine => ({ who: 'glimmer', text });

export const bondsEn = {
  ui: {
    head: 'Who’s Who',
    sub: 'What happens between your regulars. Friends stand next to each other at the counter.',
    heart: '{a} and {b} are having a moment',
    loveBubble: 'Quartz and Twinkle are having a moment',
    toastPair: 'Something’s happening at the counter: {a} and {b}.',
    toastLove: 'Something’s happening at the window seat: Quartz and Twinkle.',
    toastWedding: 'Today is Quartz and Twinkle’s tea wedding!',
    moments: '{n} of {total} moments shared',
    locked: 'Not yet',
    waiting: 'Waiting at the counter',
    pairHint: 'Happens once both regulars are here and have told you more about themselves.',
    notHere: 'Not here yet',
    watch: 'Watch',
    replay: 'Again',
    loveHead: 'Quartz and Twinkle',
    loveHint: 'Begins once Grandpa Gneiss and One-Who-Glows are regulars and have each told you a chapter.',
    loveWedding: 'The wedding is the day after the proposal.',
    loveGlimmer: 'A few days after the wedding, someone else drops by.',
    birthdaysHead: 'Birthdays',
    today: 'today!',
    tomorrow: 'tomorrow',
    inDays: 'in {n} days',
    chessHead: 'Slow-motion chess',
    chessNone: 'Ada and Grandpa Gneiss need to become friends first.',
    reward: 'Reward: {n} tea leaves and more favour',
    couple: 'Quartz and Twinkle at the window seat',
    glimmerName: 'Glimmer',
    debugNow: 'Scene now',
    soon: 'Coming soon. Check the counter now and then.',
    weddingDecor: 'Wedding decorations',
  },
  names: { quarz: 'Quartz', funkel: 'Twinkle', glimmer: 'Glimmer' },
  pairs: {
    blubb_ink: [
      {
        title: 'Two Drops of Water',
        lines: [
          n('Blubb and Ink sit side by side for the first time. Ink needs three stools, Blubb only half of one.'),
          blubb('“You smell like the sea,” Blubb gurgles carefully.'),
          ink('“And you look like a rock pool at sunset. That’s a compliment.”'),
          blubb('“Do you miss the water sometimes too?”'),
          ink('Ink rests one arm on the counter. “Every day. But least of all here.”'),
        ],
        echo: {},
        choices: [
          { label: '“You two should sit together more often.”', reply: [blubb('“May I?”'), ink('“I’ll keep the stool free for you. All three, if you like.”')] },
          { label: '“I’ll make you a tea that tastes like the sea.”', reply: [n('You add a pinch of tide pepper to two glasses.'), blubb('“Blubb! It tastes like waves!”'), ink('“Like homesickness. The good kind.”')] },
        ],
      },
      {
        title: 'Ink in the Jelly',
        lines: [
          n('A spoon clatters to the floor. Ink startles, and a cloud of ink shoots across the counter.'),
          n('When it clears, Blubb is deep blue. From top to bottom.'),
          blubb('“I’m BLUE.”'),
          ink('“I’m so sorry! It washes out. In a few weeks. Roughly.”'),
          blubb('“WEEKS?”'),
        ],
        echo: {
          'blubb_ink:0:1': ink('“And you’d only just made us sea tea.”'),
          'squids:0:0': blubb('“I liked your poem on the wall. But not ON me!”'),
        },
        choices: [
          { label: '“Blue suits you, Blubb. Honestly.”', reply: [n('Blubb studies himself in the kettle for a long time.'), blubb('“… I look like a tiny night sky.”'), ink('“May I write a poem about you? It’s called ‘Blue’.”'), blubb('“Only if it rhymes. Blubb.”')] },
          { label: '“Ink, apologise properly.”', reply: [ink('Ink lays all eight arms on the counter. “Blubb, I’m sorry. With every single arm.”'), blubb('Blubb gurgles. Quietly at first, then loudly. “Eight apologies! That’s more than I need.”')] },
        ],
      },
      {
        title: 'Letters Home',
        lines: [
          n('Ink writes, Blubb dictates. Between them lies a stack of waterproof writing paper.'),
          blubb('“Dear Mum, I’m doing well. I have a friend with eight arms.”'),
          ink('“Dear Mum,” Ink writes, “your son wobbles to the rhythm of the waves he misses.”'),
          blubb('“I didn’t say that!”'),
          ink('“But you meant it.”'),
        ],
        echo: {
          'blubb_ink:1:0': blubb('“And write that I’m sometimes blue now. So she won’t be surprised.”'),
          'blubb_ink:1:1': ink('“And I’ll add that I apologised eight times. Mothers like that sort of thing.”'),
          'glorbs:2:0': blubb('“She makes Glorb jelly every day now, by the way. Your recipe!”'),
        },
        choices: [
          { label: '“Tell her to come back soon.”', reply: [ink('“Already in there. In the last line. And the one before.”'), n('Blubb hugs the letter until it turns a little see-through. The letter, not Blubb.')] },
          { label: '“May I add a line too?”', reply: [n('Ink hands you the quill. You write: “Your son is at home here. Warm regards, the Teapot.”'), blubb('“Now it’s a perfect letter.”')] },
        ],
      },
    ],
    ada_eins: [
      {
        title: 'Night Shift',
        lines: [
          n('It’s late. Ada is still at the counter, though her cup has long been empty.'),
          ada('“Thirty years of night shifts. Now I can’t sleep at night, even when I’m allowed to.”'),
          one('One-Who-Glows floats over and dims to a warm glimmer. “Then let’s count stars. I know them all by name.”'),
          ada('“All of them?”'),
          one('“Most of them. Some have very long names.”'),
        ],
        echo: {},
        choices: [
          { label: '“Start with the brightest.”', reply: [one('“That’s Ilvara. She’s shy, but she likes to listen.”'), n('Ada laughs softly, and at some point her eyes close. One glows a little more quietly.')] },
          { label: '“I’ll make you both a sleepy tea.”', reply: [n('You brew warm white tea with a spoonful of honey.'), ada('“Just like my mother used to.”'), n('Three stars later, Ada is asleep at the counter. One lays a blanket of light over her shoulders.')] },
        ],
      },
      {
        title: 'Who Stays?',
        lines: [
          ada('“I’ve filled in my retirement form. It’s in my pocket. Has been for six weeks.”'),
          one('One flickers. “I’m fading, Ada. Slowly, but I’m fading.”'),
          ada('“And I’m retiring. What a pair of old lanterns we are.”'),
          n('For a while neither of them speaks. The teapot hums.'),
        ],
        echo: {
          'crew:0:0': ada('“You told me to stay. I know. I think about it every day.”'),
          'lumids:1:0': one('“You said I could stay as long as I like. But how long is that?”'),
        },
        choices: [
          { label: '“You don’t have to decide alone.”', reply: [ada('“Together, then.” She holds out her hand.'), one('One lays a beam of light in it. “Together is a good word.”')] },
          { label: '“If you’re still glowing, you’re not gone.”', reply: [one('The flickering stops. “I’ll tell myself that every morning from now on.”'), n('Ada pulls the form out of her pocket, folds it into a paper plane and sends it sailing through the shop.')] },
        ],
      },
      {
        title: 'A Light for the Station',
        lines: [
          n('Ada is wearing her uniform, freshly pressed. The captain’s badge is missing from the collar.'),
          ada('“Today was my last shift. Really the last.”'),
          ada('“But the station needs a beacon. For ships that can’t find their way.” She looks at One.'),
          one('“You mean …?”'),
          ada('“A light that stays. And an old captain who visits it every evening.”'),
        ],
        echo: {
          'ada_eins:1:1': one('“The whole station has been talking about your paper plane.”'),
          'lumids:1:1': one('“You wanted to build me a light that stays. Now I’m becoming one.”'),
        },
        choices: [
          { label: '“The loveliest beacon in the galaxy.”', reply: [n('One-Who-Glows shines so brightly that a freighter outside honks in greeting.'), ada('“See? They’ll find their way.”')] },
          { label: '“And I’ll bring the tea up to you.”', reply: [ada('“Two cups. One hot, one with light.”'), one('“And a third for you. Beacons like company.”')] },
        ],
      },
    ],
    zix_gneis: [
      {
        title: 'Doing Business with a Stone',
        lines: [
          n('Z’ix sits down next to Grandpa Gneiss. It takes her two seconds. He turns his head towards her. It takes him two minutes.'),
          zix('“I’ve been thinking. Your stone songs. We could sell them.”'),
          gneiss('“… Sell them?”'),
          zix('“Little geodes to hold to your ear. Each with a song. I do the trading, you do the singing. Fifty-fifty.”'),
        ],
        echo: {
          'vexari:2:0': gneiss('“You paid me in tea. So I’m listening.”'),
          'vexari:2:1': gneiss('“You told me the truth. So I’m listening.”'),
        },
        choices: [
          { label: '“Sounds like a fair deal.”', reply: [gneiss('Grandpa Gneiss thinks. For a very long time. “Seventy-thirty.”'), zix('“For you?!”'), gneiss('“For the tea. We pay the shop.”'), n('Z’ix is speechless. For the first time in her life.')] },
          { label: '“Songs are for giving, Z’ix.”', reply: [zix('Z’ix blinks with all four eyes. “Giving? That’s nowhere in my handbook.”'), gneiss('“Then write it in. I’ll wait.”')] },
        ],
      },
      {
        title: 'What Is an Hour Worth?',
        lines: [
          zix('“You took eleven minutes for one sentence! Eleven! I could close three deals in that time.”'),
          gneiss('“And I made one good sentence.”'),
          zix('“Time is the most precious thing there is!”'),
          gneiss('“Exactly. That’s why I don’t waste it on hurrying.”'),
          n('The guests at the counter turn around. Z’ix’s feelers stand straight up.'),
        ],
        echo: {
          'zix_gneis:0:0': zix('“And from my own business partner!”'),
          'zix_gneis:0:1': gneiss('“You’re still writing that page about giving, aren’t you?”'),
        },
        choices: [
          { label: '“You’re both right. Have some tea first.”', reply: [n('You set a pot between them. The tea needs five minutes to steep.'), n('Z’ix drums on the counter with four hands. Then, very slowly, she stops.'), zix('“It tastes better when you wait. Annoying.”')] },
          { label: '“Z’ix, try talking at Gneiss speed.”', reply: [zix('“Fine … How … are … you?”'), gneiss('Grandpa Gneiss crunches with laughter. “Much better. Now you, at Vexari speed. I’m listening.”'), n('Z’ix tells him half her life in forty seconds. He nods once. It’s enough.')] },
        ],
      },
      {
        title: 'One Pot for Two',
        lines: [
          n('For a few days now, Z’ix and Grandpa Gneiss have only ordered one pot. She pours, he waits until the tea is the right temperature.'),
          zix('“We’ve sold the first geodes. Well. We gave half of them away.”'),
          gneiss('“It was a good year,” he crunches. It was a week.'),
          zix('“I opened an account for him. For the remaining three hundred years of our partnership.”'),
        ],
        echo: {
          'zix_gneis:1:0': zix('“We only drink once he says the tea is ready now. He’s usually right.”'),
          'zix_gneis:1:1': gneiss('“She talks slowly sometimes now. When she means something.”'),
        },
        choices: [
          { label: '“To the oddest partnership in the galaxy.”', reply: [n('Two cups clink together, one quickly, one very, very slowly.'), zix('“Odd? Profitable.”'), gneiss('“Cosy.”')] },
          { label: '“The pot’s on the house today.”', reply: [zix('“On the house?” Z’ix puts three coins on the counter anyway. “Habit.”'), n('Grandpa Gneiss adds a fourth. In about an hour.')] },
        ],
      },
    ],
    ada_gneis: [
      {
        title: 'Two Old Hands',
        lines: [
          ada('“I’ve been on this station for thirty years.”'),
          gneiss('“I’ve been on this stool for three hundred. Or so it feels.”'),
          ada('“I bet I’m more patient than you.”'),
          gneiss('Grandpa Gneiss turns towards her. Very, very slowly. “Bet accepted.”'),
          n('Ada pulls an old travel chess set from her jacket pocket.'),
        ],
        echo: {},
        choices: [
          { label: '“I’ll keep the hourglass.”', reply: [n('Ada moves a pawn. Grandpa Gneiss studies the board. The hourglass runs out. You turn it over. And again.'), ada('“This could take a while.”')] },
          { label: '“Play for a pot of tea.”', reply: [gneiss('“For a pot,” he crunches contentedly. “I’ll have won it in about a month.”'), ada('“Optimist.”')] },
        ],
      },
      {
        title: 'Since Tuesday',
        lines: [
          n('The chessboard has been on the counter for days. Grandpa Gneiss hasn’t moved in three of them.'),
          ada('“Gneiss. It’s your move. Since Tuesday.”'),
          gneiss('“I’m thinking.”'),
          ada('“Since TUESDAY!”'),
          gneiss('“A good move grows like moss. You can’t pull it.”'),
          n('Ada drums her fingers. The moss on Gneiss’s head trembles, offended.'),
        ],
        echo: {
          'ada_gneis:0:0': ada('“The hourglass is on turn four hundred and twelve by now.”'),
        },
        choices: [
          { label: '“Ada, you wanted to prove your patience.”', reply: [n('Ada closes her mouth. Opens it. Closes it again.'), ada('“… Touché.”'), gneiss('Grandpa Gneiss moves. At last. “Check.”'), ada('“WHAT?!”')] },
          { label: '“How about one move a day?”', reply: [gneiss('“One move a day.” He tilts his head. “That’s very fast. But I’ll try.”'), ada('“Deal. One move every day. And a tea with each one.”')] },
        ],
      },
      {
        title: 'The Long Game',
        lines: [
          n('The chessboard has its own spot on the counter now. Next to it lies a notebook with every move written down.'),
          ada('“We’ve decided the game never ends. It just starts over, again and again.”'),
          gneiss('“One move a day. That’s our ritual now.”'),
          ada('“And whoever wins pours the other one’s next tea.”'),
        ],
        echo: {
          'ada_gneis:1:0': ada('“He checkmated me, by the way. After nineteen days. I let him have it.”'),
          'ada_gneis:1:1': gneiss('“One move a day. I’ve become so fast. It’s frightening.”'),
        },
        choices: [
          { label: '“I’ll check how it’s going every day.”', reply: [ada('“You can give tips too. But only to me.”'), gneiss('“I heard that.” He hears everything. Slowly, but everything.')] },
          { label: '“So who’s winning right now?”', reply: [ada('“Me!”'), gneiss('“Her.” A stony smile. “For now.”')] },
        ],
      },
    ],
    blubb_eins: [
      {
        title: 'Glow Jelly',
        lines: [
          n('One-Who-Glows floats past Blubb, and suddenly Blubb is glowing. From the inside. Like a jelly lamp.'),
          blubb('“Blubb! I’m glowing! Am I ill?”'),
          one('“No,” One chimes. “You’re see-through. My light simply shines through you.”'),
          blubb('Blubb wobbles back and forth and watches his glow wobble along. “This is the best thing that’s ever happened to me.”'),
        ],
        echo: {},
        choices: [
          { label: '“You’re the prettiest lamp in the shop.”', reply: [one('“Then let’s sit by the window tonight. For the ships outside.”'), blubb('“Blubb! A lighthouse made of jelly!”')] },
          { label: '“Do it again, One!”', reply: [n('One floats once around Blubb. Green, yellow, pink.'), n('Blubb giggles so hard the glasses on the shelf rattle.')] },
        ],
      },
      {
        title: 'Afraid of the Dark',
        lines: [
          n('A power cut on the station. For a moment, the shop is pitch black.'),
          blubb('A very quiet, very shaky “Blubb”.'),
          n('When the lights come back, Blubb has hidden behind the counter.'),
          blubb('“I … don’t like the dark. It’s never dark at home. The water glows there.”'),
          one('One floats down, very close. “Why didn’t you ever say?”'),
          blubb('“Because it’s embarrassing. I’m big now. Almost.”'),
        ],
        echo: {
          'blubb_eins:0:0': one('“And I thought you only liked the window seat because of the ships.”'),
        },
        choices: [
          { label: '“Everyone’s afraid of something.”', reply: [one('“I’m afraid of fading,” One chimes softly. “See? Now we each know a secret.”'), blubb('Blubb comes out from behind the counter. “Then we’ll look after each other.”')] },
          { label: '“One, could you leave him a light?”', reply: [n('One plucks a tiny spark of light from itself and places it inside Blubb. Ever since, Blubb has glowed ever so slightly. Always.'), blubb('“Blubb. A nightlight. Just for me.”')] },
        ],
      },
      {
        title: 'Rainy Evening',
        lines: [
          n('Outside, it’s raining comet ice. Most of the guests have already gone home.'),
          one('“I’ll stay longer today,” says One. “It’s such a dark evening.”'),
          blubb('“You don’t have to because of me …”'),
          one('“I’m not staying because of you. I’m staying because it’s nicer with you.”'),
          n('Blubb turns pink. And a little yellow where One’s light shines through.'),
        ],
        echo: {
          'blubb_eins:1:0': one('“We look after each other now. That was the deal.”'),
          'blubb_eins:1:1': blubb('“My nightlight’s still glowing. See?”'),
        },
        choices: [
          { label: '“I’ll leave the lights on as long as you stay.”', reply: [n('The shop stays warmly lit. Outside, ice crystals dance past the porthole.'), blubb('“This is the nicest rain I know.”')] },
          { label: '“Two cups of Comet Clear?”', reply: [blubb('“Ice-cold for me!”'), one('“And hot for me.”'), n('You drink together, one cold, one warm, and nobody is in a hurry.')] },
        ],
      },
    ],
    zix_ada: [
      {
        title: 'Customs Check',
        lines: [
          ada('Ada taps the counter. “Station regulation fourteen: traders declare their goods on arrival.”'),
          zix('“Of course, Captain.” Z’ix lays down a neat list. With two hands.'),
          ada('“And what’s in the other two sleeves?”'),
          zix('“What other two sleeves?”'),
        ],
        echo: {},
        choices: [
          { label: '“Ada, she’s my guest.”', reply: [ada('“And I’m the captain.” She winks. “But today I’m just a guest.”'), zix('“Finally, someone with a feel for bureaucracy.”')] },
          { label: '“Show her your sleeves, Z’ix.”', reply: [n('Out of sleeve three come ember peppers. Out of sleeve four, a sweet.'), zix('“The sweet is for you, Captain. A bribe? No. Friendship.”'), ada('Ada takes it. “I’ll inspect it. Very thoroughly.”')] },
        ],
      },
      {
        title: 'Undeclared Spices',
        lines: [
          ada('“Z’ix! Everything on deck three smells of ember pepper. Half the crew is sneezing!”'),
          zix('“The goods were declared. Partly. In small print.”'),
          ada('“How small?”'),
          n('Z’ix holds two fingers close together. Then a little closer.'),
          n('The counter falls silent. Only the teapot hums.'),
        ],
        echo: {
          'zix_ada:0:1': ada('“And after I inspected your sweet so thoroughly!”'),
          'vexari:1:0': zix('“You wanted to help me. Help me now. Please.”'),
        },
        choices: [
          { label: '“Rules are rules, Z’ix.”', reply: [zix('Z’ix sighs with all four lungs. “Fine. I’ll declare everything. In large print.”'), ada('“Thank you. And, Z’ix? The pepper is wonderful. I want two sacks. Officially.”')] },
          { label: '“Ada, maybe a little leniency would help.”', reply: [ada('Ada takes a breath. “Once. But you’ll brew the crew on deck three a tea. With your pepper.”'), zix('“Then the crew will never want to drink anything else. That’s a threat.”')] },
        ],
      },
      {
        title: 'Official Supplier',
        lines: [
          n('On the counter lies a document with a large, shiny station stamp.'),
          ada('“I hereby appoint Z’ix official spice supplier to the station.”'),
          zix('Z’ix stares at the paper. “Official. Legal. With a stamp.” Her voice trembles a little. “My mother would be ashamed.”'),
          ada('“And?”'),
          zix('“I’ve never been so happy.”'),
        ],
        echo: {
          'zix_ada:1:0': ada('“Everything declared, in large print. Accounting wept with joy.”'),
          'zix_ada:1:1': ada('“Deck three drinks nothing but pepper tea now. You were right, unfortunately.”'),
        },
        choices: [
          { label: '“This calls for a celebration!”', reply: [n('Ada fetches the good cups from the shelf. Z’ix pays for the round. Voluntarily. With all four hands.')] },
          { label: '“I’ll hang the stamp on the wall.”', reply: [zix('“Right next to the poem! So everyone can see I’m honest.”'), ada('“On paper, at least,” Ada mutters. They both grin.')] },
        ],
      },
    ],
  } as Record<PairId, BondScene[]>,
  love: [
    {
      title: 'A Glance',
      lines: [
        n('A little Pebbling rolls into the shop, far too fast for a stone. He brakes too late.'),
        n('Bump. He collides with a young being of light who is just collecting a cup.'),
        qu('“Oh! Sorry! I’m Quartz. I’m not usually so …”'),
        tw('“… fast?” The being of light flickers shyly. “I’m Twinkle.”'),
        gneiss('From the counter, Grandpa Gneiss crunches: “My great-grandson. Ninety years old and not a shred of patience.”'),
        one('“And that’s my niece,” chimes One-Who-Glows. “She always flickers when she likes someone.”'),
        n('Twinkle flickers. A lot.'),
      ],
      echo: {},
      choices: [
        { label: '“Why don’t you sit together by the window?”', reply: [qu('“Together? Yes! I mean: gladly. I mean …”'), tw('“He means yes,” says Twinkle, and floats ahead.')] },
        { label: '“No harm done. I’ll bring you two some tea.”', reply: [n('The two of them sit in opposite corners of the window seat. Ten minutes later, they’re sitting in the middle.')] },
      ],
    },
    {
      title: 'The Same Tea',
      lines: [
        n('Quartz and Twinkle are back. At the window seat, just like last time.'),
        qu('“I’ll have a Quiet Light.”'),
        tw('“Me too!”'),
        qu('“You too?”'),
        tw('“You too!”'),
        n('They both quickly look out of the window. There’s nothing special outside. They look for a very long time anyway.'),
      ],
      echo: {
        'love:0:1': tw('“Today I’m sitting in the middle straight away. Saves time.”'),
      },
      choices: [
        { label: '“One big pot for two?”', reply: [qu('“For two,” Quartz repeats, as if he’s just learned a new word.'), n('Twinkle’s light falls through the crystal on his head and paints a rainbow across the table.')] },
        { label: '“Two cups, just as you like.”', reply: [n('Quartz slides his cup a centimetre closer to Twinkle. Twinkle slides hers two centimetres closer.'), qu('“Pebblings are slow,” he whispers. “But not at everything.”')] },
      ],
    },
    {
      title: 'Two Families',
      lines: [
        gneiss('Grandpa Gneiss clears his throat. It sounds like a small landslide. “A stone and a light. How is that supposed to work?”'),
        one('“Lights fade, Gneiss,” One chimes softly. “Stones last for ever. One of them will end up alone.”'),
        qu('“We’ve talked about it,” says Quartz. “Very quickly. For a stone, anyway.”'),
        n('Twinkle flickers uncertainly and looks at you.'),
      ],
      echo: {
        'ada_eins:2:0': one('“Then again … I thought I was fading too. And now I’m a beacon.”'),
        'zix_gneis:2:0': gneiss('“Then again … the Vexari and I don’t fit together either. And yet.”'),
      },
      choices: [
        { label: '“Love has its own pace.”', reply: [gneiss('Grandpa Gneiss is silent for a very long time. Then: “That’s true. Mine went too fast back then as well. Two hundred years to the first kiss.”'), one('One-Who-Glows chimes with laughter. “Then let’s give them some time. But not two hundred years.”')] },
        { label: '“When light falls through crystal, you get a rainbow.”', reply: [n('Twinkle floats behind Quartz. Her light shines through his crystal, and a rainbow arches across the whole counter.'), gneiss('Grandpa Gneiss watches it for a long time. “All right,” he crunches. “That’s an argument.”')] },
      ],
    },
    {
      title: 'The Proposal',
      lines: [
        n('Quartz rolls behind the counter. He’s so excited he’s vibrating a little.'),
        qu('“I’ve cut a ring. From my own crystal. In three weeks! That’s a record for a stone.”'),
        qu('“I’m asking her today. But I need the perfect tea. You know her. What should I bring her?”'),
      ],
      echo: {
        'love:1:0': qu('“Ever since the pot for two, I can’t think of anything else.”'),
        'love:2:1': qu('“And the ring should make rainbows. Like you said.”'),
      },
      choices: [
        { label: '“Quiet Light. Your first tea together.”', reply: [n('Quartz sets the cup in front of Twinkle. The ring lies on the saucer.'), tw('Twinkle recognises the tea at once. Her light falls into the ring, and the crystal glows in every colour. “Yes. Yes! Of course yes!”'), n('The whole shop applauds. Grandpa Gneiss wipes something from his eye. Just dust, surely.'), qu('“We’ll have the wedding here. Tomorrow! Is that too fast?”')] },
        { label: '“Geode Green. Your family is in it.”', reply: [tw('“Your great-grandpa’s tea?” Twinkle laughs softly. “Then you’re asking me with your whole family.”'), qu('“Twinkle … will you?”'), tw('Her light falls into the ring, and it glows in every colour. “Yes!”'), n('Grandpa Gneiss nods. It takes a minute, but everyone sees it.'), qu('“We’ll have the wedding here. Tomorrow! Is that too fast?”')] },
        { label: '“Photon Glow. It tastes like sunrise.”', reply: [qu('“A sunrise. For a beginning.”'), tw('Twinkle holds the ring up to her light. The shop fills with rainbows. “Yes, Quartz. A thousand times yes.”'), n('One-Who-Glows beams so brightly that every guest has to squint. With joy.'), qu('“We’ll have the wedding here. Tomorrow! Is that too fast?”')] },
      ],
    },
    {
      title: 'The Tea Wedding',
      lines: [
        n('The shop is decorated. Garlands of tiny teacups hang over the counter, and a petal lies on every saucer.'),
        n('Sugarlump, the kitchen cat, carries in the rings on a cushion. She acts as if it were her idea.'),
        ada('Ada stands before the couple in her old uniform. “As captain of this station, I may marry people. In thirty years, I’ve never done it.”'),
        ink('Ink reads a poem. It’s called “Rainbow” and, for once, it’s short.'),
        blubb('Blubb cries so much he shrinks a little. “I always cry at weddings. Blubb.”'),
        gneiss('“My great-grandson,” Grandpa Gneiss crunches proudly. “At last, hurrying has done some good.”'),
      ],
      echo: {
        'love:3:0': tw('“I’m only drinking Quiet Light today. All day long.”'),
        'zix_gneis:2:1': zix('Z’ix paid for the wedding. She claims it’s a business deal. Nobody believes her.'),
      },
      choices: [
        { label: '“To Quartz and Twinkle!”', reply: [n('Everyone raises their cups. Twinkle shines through Quartz’s crystal, and for a moment the whole shop is a rainbow.'), n('Click. Someone took a photo. It goes in the album.')] },
        { label: '“And now: tea for everyone!”', reply: [n('You brew your biggest pot. Z’ix pours, and Grandpa Gneiss waits until the tea is the right temperature. Everyone waits with him.'), n('Click. Someone took a photo. It goes in the album.')] },
      ],
    },
    {
      title: 'Glimmer',
      lines: [
        n('Quartz and Twinkle come in. Between them rolls something very small that glows softly.'),
        tw('“May I introduce you? This is Glimmer.”'),
        qu('“A pebble with light inside. There’s never been anything like it.”'),
        gl('“Pip!”'),
        gneiss('Grandpa Gneiss slides off his stool faster than anyone has ever seen. Almost two minutes. “My great-great-grandchild.”'),
        one('One-Who-Glows floats very close. “And my great-niece. She glows just like us.”'),
      ],
      echo: {},
      choices: [
        { label: '“Welcome to the tea house, Glimmer.”', reply: [gl('“Pip! Pip!”'), n('Glimmer rolls once around the teapot, then falls happily asleep beside it. From now on, the little family drops by more often.')] },
        { label: '“A thimble of warm milk for the little one?”', reply: [n('Glimmer drains the thimble and glows a shade brighter afterwards.'), tw('“Now she has a favourite shop,” says Twinkle. “Just like her parents.”')] },
      ],
    },
  ] as BondScene[],
  gossip: {
    blubb_ink: [
      ['Ink saved a stool for me today. All three, actually.', 'I’m still a little blue on one side. Ink says it suits me.', 'Ink and I write to Mum every week now. She replies in jelly.'],
      ['Blubb reminds me of the sea. I can’t say anything nicer about anyone.', 'When Blubb sits next to me, I don’t make ink any more. Almost never.', 'Blubb’s mum wrote to me. In rhyme! She learns fast.'],
    ],
    ada_eins: [
      ['Yesterday One introduced me to forty-seven stars. I slept wonderfully.', 'One and I are stopping together. Very slowly. It’s better that way.', 'Tonight I’m visiting One at the beacon. With two cups.'],
      ['Ada can’t sleep at night. So I glow a little more quietly for her.', 'Ada says we’re two old lanterns. I think we still glow quite nicely.', 'I’m the station’s beacon now. Ada appointed me. With a stamp.'],
    ],
    zix_gneis: [
      ['I do business with a stone. Don’t you dare tell my family.', 'Gneiss taught me to wait five minutes for tea. It was the longest week of my life.', 'Gneiss and I always share a pot now. I pay. Mostly.'],
      ['The Vexari talks fast. But she means well.', 'We argued about time. For three hours. To her it was an eternity.', 'The Vexari pours, I wait. That’s how it should be.'],
    ],
    ada_gneis: [
      ['Gneiss and I are playing chess. It could take a few years.', 'One move a day. I count the hours, Gneiss counts the centuries.', 'Our chessboard lives here now. Feel free to ask how it’s going.'],
      ['The captain thinks she’s patient. Sweet.', 'I made a move today. The captain applauded.', 'The game never ends. That’s the beauty of it.'],
    ],
    blubb_eins: [
      ['When One floats by, I glow! From the inside! Blubb!', 'I’m not afraid of the dark any more. Hardly. One looks out for me.', 'On rainy evenings, One stays extra long. Because of me. And a little because of the tea.'],
      ['Blubb is the loveliest lamp I’ve ever shone through.', 'Blubb and I each know one of the other’s secrets now.', 'With Blubb, every rainy evening is a bright one.'],
    ],
    zix_ada: [
      ['The captain inspected my sleeves. All four. Very thoroughly.', 'I declare everything now. In large print. It feels strange.', 'Official station supplier! With a stamp! I carry it everywhere.'],
      ['Z’ix has four sleeves. I counted. As captain, I need to know these things.', 'Deck three still smells of pepper. I’ve got used to it.', 'Z’ix is our official supplier now. The best we’ve ever had.'],
    ],
  } as Record<PairId, [string[], string[]]>,
  birthday: {
    bubble: 'It’s {name}’s birthday today',
    toast: 'It’s {name}’s birthday today! Drop by the counter.',
    title: '{name}’s birthday',
    cake: 'Birthday cake',
    lines: {
      crew: 'You remembered? On the station, birthdays are usually celebrated with an alarm drill.',
      glorbs: 'Blubb! I’m a year older today! In Glorbish, that means one bubble bigger.',
      vexari: 'A birthday? On Vexar, you have to pay everyone else something on your birthday. A dreadful custom.',
      lumids: 'Today is the longest day of the year. I was lit on a day just like it.',
      pebbles: 'My three hundred and seventy-fourth. Or three hundred and forty-seventh. After two hundred, you stop counting so carefully.',
      squids: 'The eighth of August. Eight arms. Coincidence? My mother says no.',
    } as Record<SpeciesId, string>,
    cheers: ['“Happy birthday!” {name} calls from the other end of the counter.', '{name} has secretly drawn a card.', '{name} sings along. A little off-key, but from the heart.'],
    choices: [
      { label: '“A slice of cake for everyone!”', reply: 'You cut the cake. Everyone at the counter gets a slice, and {name} gets the biggest.' },
      { label: '“Your favourite tea is on the house today.”', reply: '{name} takes the cup and smiles quietly. “That’s the nicest present.”' },
    ],
    done: 'You’ve already wished {name} a happy birthday today. There’s still cake, though.',
  },
  dice: {
    label: 'Sunday dice game',
    win: {
      crew: 'Ada wins the dice game. She claims captains simply roll more precisely.',
      glorbs: 'Blubb wins! He briefly swallowed the die, but that doesn’t count as cheating.',
      vexari: 'Z’ix wins the dice game. Four hands roll faster. Nobody can prove a thing.',
      lumids: 'One-Who-Glows wins. The dots on the die glowed a little brighter. By accident, apparently.',
      pebbles: 'Grandpa Gneiss wins the dice game. His roll from last Sunday has just landed.',
      squids: 'Ink wins and immediately writes a poem about it. It rhymes with “six”. Sort of.',
    } as Record<SpeciesId, string>,
  },
  chess: {
    label: 'Ada and Grandpa Gneiss’s chess game',
    status: 'Game {game}, move {move} of {total}.',
    moves: [
      'Ada has moved. Grandpa Gneiss is still thinking.',
      'Grandpa Gneiss has moved a pawn. Half a centimetre.',
      'Ada is pretending not to look at the board.',
      'A knight stands dangerously close to Ada’s queen. Gneiss smiles stonily.',
      'Next to the board lies a note from Ada: “Don’t touch. I’m thinking.”',
      'Grandpa Gneiss sighed. For him, that takes four minutes.',
      'Moss is growing on the board. Gneiss says it’s part of the strategy.',
      'Ada has pulled back her rook. Tactically, she says.',
      'They both reached for the teapot at the same time and forgot whose turn it was.',
      'It’s getting serious. The other guests are only whispering now.',
    ],
    result: {
      crew: 'Ada wins! Grandpa Gneiss congratulates her, in about an hour. A new game starts tomorrow.',
      pebbles: 'Grandpa Gneiss checkmates Ada and pours her tea. A new game starts tomorrow.',
      draw: 'A draw. Both claim they could have won. A new game starts tomorrow.',
    },
  },
};
