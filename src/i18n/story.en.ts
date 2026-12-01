// v1.1 campaign (English): main story "Grandpa Oolong's Recipe Book", guest requests, counter chats.
import type { SpeciesId } from '../game/data';
import type { ChatText, Line, MainChapter, QuestText, storyDe } from './story.de';
import { ferneQuestsEn, ferneChatsEn } from './ferne.en';

const ada = (text: string): Line => ({ who: 'crew', text });
const bit = (text: string): Line => ({ who: 'bitter', text });
const opa = (text: string): Line => ({ who: 'opa', text });
const kr = (text: string): Line => ({ who: 'kruemel', text });
const nar = (text: string): Line => ({ who: 'narr', text });

export const storyEn: typeof storyDe = {
  ui: {
    bookTitle: 'Storybook',
    bookOpen: 'Stories',
    bookSub: 'Grandpa Oolong’s recipe book, your guests’ requests and what gets said at the counter.',
    mainHead: 'Grandpa Oolong’s Recipe Book',
    chapterN: 'Chapter {n}',
    chapterReady: 'A new chapter is waiting',
    chapterReadyToast: 'Grandpa Oolong’s recipe book: chapter {n} is waiting for you.',
    read: 'Read',
    reread: 'Read again',
    locked: 'Still locked',
    nextHint: 'Next:',
    finished: 'The recipe book is complete. Thank you for filling it with life.',
    questsHead: 'Guest requests',
    questsNone: 'Once your regulars have told you their stories, they will sometimes ask you for a favour.',
    questOffer: 'Has a request',
    questActive: 'In progress',
    questReady: 'Done, hand it in!',
    questDone: 'Completed',
    questReadyToast: '{name} is waiting for you: the request is fulfilled.',
    questAccept: 'I’ll do it',
    questLater: 'Later',
    questTurnIn: 'Here you go',
    questProgress: '{n} of {total}',
    questBubble: '{name} has a request',
    chatsHead: 'Overheard at the counter',
    chatsCount: '{n} of {total} chats heard',
    chatBubble: '{name} would like to chat',
    chatToast: '{name} would like a quick chat.',
    reward: 'Reward: {n} tea leaves',
    rewardFavor: 'Reward: {n} tea leaves and more favour',
    continue: 'Continue',
    close: 'Close',
    yourAnswer: 'Your answer',
    youSaid: 'You said:',
    toBeContinued: 'End of the main story. The Black Kettle now brings tea to the stars, and one more seat at the counter is taken.',
  },
  names: { bitter: 'Captain Bitterleaf', opa: 'Grandpa Oolong', kruemel: 'Crumb' },
  hints: {
    earn: 'Keep earning tea leaves.',
    fish: 'Go star fishing once.',
    bake: 'Bake cookies once in the cookie bakery.',
    pirate1: 'Win the first mission in Pirate Defence.',
    pirate3: 'Win the mission “Grappling hooks”.',
    pirate4: 'Win the mission “Cloaked pods”.',
    pirate5: 'Win the final mission, “The Black Kettle”.',
    wait: 'The story continues the next morning. Just a moment.',
  },
  chapters: [
    {
      title: 'A Parcel Without a Sender',
      lines: [
        nar('A parcel lies outside the shop door, wrapped in old tea paper. No sender, just a stamp with a teapot on it.'),
        ada('That’s Grandpa Oolong’s handwriting. I’d know it anywhere.'),
        nar('Inside is a thick book with a stained cover. It smells of smoky tea and bergamot. The first page reads:'),
        opa('“For my grandchild. Every recipe in this book has a story. A few pages are missing. You’ll find them when you find the people they belong to.”'),
        nar('Pages have been torn out at the back. On the last one left there is a heading with no recipe beneath it: “Reconciliation Tea”. Next to it, a single letter: B.'),
        ada('A recipe without a recipe. That’s so like him.'),
      ],
      echo: {},
      choices: [
        { label: '“I want to know who B. is.”', reply: [ada('Me too. He never mentioned a B. And Grandpa talked about everyone, even his kettle.')] },
        { label: '“First I’ll make some tea. Then we’ll see.”', reply: [ada('Ha! That’s exactly what he would have said.'), nar('Ada is already secretly turning the pages anyway.')] },
      ],
    },
    {
      title: 'A Photo from the Dock',
      lines: [
        nar('When you open the recipe book after fishing, a photo falls out.'),
        nar('It shows Grandpa Oolong, younger and with less beard, on the very same dock. Next to him stands a girl with red hair and a fishing rod taller than she is.'),
        opa('On the back: “B. and her first comet carp. She let it go again. She said it still had things to do.”'),
        ada('Red hair … That must have been long before my time.'),
        { who: 'glorbs', text: 'Anyone who lets fish go has a good heart. Every Glorb knows that. Blubb!' },
      ],
      echo: {
        'c:0:0': ada('So there she is, your B. She looks like she’s about to jump into the water.'),
        'c:0:1': ada('See? Tea first, then answers. The book plays along.'),
      },
      choices: [
        { label: '“I wonder where she is today.”', reply: [ada('Somewhere out there. Maybe she’s drinking tea right now and thinking of this dock.')] },
        { label: '“I’ll hang the photo by the counter.”', reply: [nar('The photo now hangs next to the till. Now and then a guest stops in front of it and smiles.')] },
      ],
    },
    {
      title: 'A Recipe for Rainy Days',
      lines: [
        nar('The cookies are still warm when you find the page about baking. It is full of butter stains and notes in the margin.'),
        opa('“Rainy-day cookies. Butter, honey, a pinch of patience. B. always uses too much cinnamon. I tell her every time that it’s wrong.”'),
        opa('Below, in different ink and written much later: “She was right. If she ever comes back, bake her these cookies. And don’t tell her I wrote this.”'),
        { who: 'vexari', text: 'An apprentice, then. We Vexari have a saying for this: he loved her like a daughter. And they argued like father and daughter.' },
        ada('Cinnamon. He apologised about cinnamon. In a cookbook.'),
      ],
      echo: {
        'c:1:1': nar('You glance at the photo by the counter. The girl with the red hair grins back as if she knows.'),
      },
      choices: [
        { label: '“I’ll bake them with extra cinnamon.”', reply: [ada('Brave. He would grumble. And then eat three of them.')] },
        { label: '“I’ll bake them exactly by the recipe.”', reply: [ada('Very proper. But I’ll put a jar of cinnamon next to them. Just in case.')] },
      ],
    },
    {
      title: 'A Voice on the Radio',
      lines: [
        nar('Late at night, when the shop is already empty, the old radio behind the counter crackles.'),
        bit('Tea shop. This is Captain Bitterleaf of the Black Kettle. You put up a good fight.'),
        bit('Is the old man there? Tell him the Black Kettle is taking back what belongs to her.'),
        ada('This is Ada. Grandpa Oolong isn’t here any more. He’s been gone for two years.'),
        nar('For a long time there is only static.'),
        bit('… I see.'),
        nar('The connection drops. But not right away. Only after a quiet breath.'),
      ],
      echo: {
        'c:2:0': ada('You know what’s funny? Her voice sounded a little like cinnamon.'),
      },
      choices: [
        { label: '“She sounded sad.”', reply: [ada('Yes. Like someone who comes home too late.')] },
        { label: '“What belongs to her?”', reply: [ada('No idea. But I bet the answer is in this book. On one of the missing pages.')] },
      ],
    },
    {
      title: 'The Card on the Hook',
      lines: [
        nar('You lay the recipe card from the grappling hook next to the book. The torn edge fits perfectly. It is one of the missing pages.'),
        opa('“Reconciliation Tea, first half. One part oolong from the first steep. One part patience. Two cups, never just one.”'),
        opa('In the margin: “For B., in case she ever comes back. I was too proud to give it to her myself.”'),
        nar('The second half of the recipe is still missing.'),
        { who: 'squids', text: 'Half a recipe is like half a song. You keep humming it anyway. Until someone knows the rest.' },
      ],
      echo: {
        'c:3:1': ada('So that’s what belongs to her. A recipe he never gave her.'),
        'c:3:0': ada('Sad and proud. Those two would have been a good match. They were, really.'),
      },
      choices: [
        { label: '“Did she have the page all along?”', reply: [ada('Maybe she took it when she left. And now she’s bringing it back. Pirate style.')] },
        { label: '“We need the second half.”', reply: [ada('And I’ll bet my captain’s cap she has that too.')] },
      ],
    },
    {
      title: 'What the Fog Was Hiding',
      lines: [
        nar('The young pirate from the cloaked pod is back at the counter. His name is Crumb, and he holds his third cup with both hands.'),
        kr('The captain was his apprentice. For twelve years. She never tells anyone. But I listened.'),
        kr('She wanted to take the tea out to the stars. He wanted the stars to come to him. Then they had a row, and she left.'),
        kr('He wrote her letters. She never opened them. But she never threw them away either. They’re all in her cabin, next to an old teapot with a crack in it.'),
        { who: 'pebbles', text: 'Stones take a thousand years to make up. People can do it faster. If they want to.' },
        kr('At night she reads the recipe card. I’ve seen it. Just don’t tell her I told you.'),
      ],
      echo: {
        'c:2:0': kr('Oh, and she always uses too much cinnamon. In everything. Even soup.'),
      },
      choices: [
        { label: '“Crumb, tell her she’s welcome here.”', reply: [kr('I will. She’ll grumble. And then she’ll come. That’s how she is.')] },
        { label: '“You’re welcome to stay, Crumb.”', reply: [kr('Really? … I have to get back to the ship. But I’ll come back. For the cookies. And for you.')] },
      ],
    },
    {
      title: 'We Need to Talk',
      lines: [
        nar('Captain Bitterleaf sits at the counter with her tricorn on her knees. Without the hat she doesn’t look all that dangerous.'),
        bit('I was his apprentice. Twelve years. I scrubbed the floor here and polished the teapot.'),
        bit('We fell out over a recipe. Of all things, the Reconciliation Tea. Funny, isn’t it?'),
        nar('She lays a yellowed card on the counter. It is the second half.'),
        bit('He said the tea only works if two people brew it together. I didn’t believe him. I was young and I had a ship.'),
        ada('Then let’s brew it now. Together.'),
      ],
      echo: {
        'c:2:0': nar('Bitterleaf bites into a rainy-day cookie and stops. “Too much cinnamon,” she says quietly. “Just right.”'),
        'c:2:1': nar('Bitterleaf spots the cinnamon jar next to the cookies and snorts. Then she sprinkles a generous pinch over them.'),
        'c:5:0': kr('I told her, Captain. That she’s welcome.'),
        'c:5:1': kr('I came back. For the cookies. And because I promised.'),
      },
      choices: [
        { label: '“Brew it with me.”', reply: [bit('… Fine. But I’m adding more cinnamon.'), nar('For the first time, she smiles.')] },
        { label: '“Tell me about him first.”', reply: [bit('Every morning he said good morning to the teapot. He claimed it answered.'), bit('I laughed at him. And then I secretly started doing it too.')] },
      ],
    },
    {
      title: 'A Seat at the Counter',
      lines: [
        nar('The next morning the Reconciliation Tea steams in two cups. It tastes of rain on warm wood and just a little of home.'),
        bit('The Black Kettle stays in orbit. From now on as a delivery ship. Tea to the stars, just as I always wanted.'),
        ada('And the stars come here, just as he wanted. Sounds like you were both right.'),
        nar('When a drop of tea falls on the last page of the recipe book, writing appears that wasn’t visible before.'),
        opa('“If you’re reading this, you did it. I knew you would. Pour the teapot a sip. From me.”'),
        bit('The old rascal. He knew all along.'),
      ],
      echo: {
        'c:6:1': bit('Good morning, teapot.'),
        'c:0:0': ada('Now you know who B. is. And she knows who you are.'),
      },
      choices: [
        { label: '“To Grandpa Oolong.”', reply: [nar('Everyone raises their cups. The teapot on the counter steams a little more than usual.'), bit('To the old man.')] },
        { label: '“Stay, Bitterleaf.”', reply: [bit('A seat at the counter? Yes. I’ll take it. But only the one looking out at the dock.')] },
      ],
    },
  ] as MainChapter[],
  quests: {
    ...ferneQuestsEn,
    crew1: {
      title: 'Lantern Fish',
      goal: 'Catch {n} fish while star fishing.',
      ask: [ada('We need lanterns for the Star Festival. Some fish glow in the dark, did you know that?'), ada('Catch me a few, any kind. I’ll see which ones glow.')],
      thanks: [ada('Two glow, one snores. Perfect.'), nar('The fish now swim in jars above the counter, casting colourful spots of light.')],
    },
    crew2: {
      title: 'Tea for the Crew',
      goal: 'Complete {n} orders from Captain Ada.',
      ask: [ada('My crew is threatening to strike if they don’t get their tea. Could you take care of a few orders for me?')],
      thanks: [ada('The crew is happy, the station is running, and I even sneaked a cup for myself.')],
    },
    glorbs1: {
      title: 'Cookies for Mum',
      goal: 'Bake {n} cookies in the cookie bakery.',
      ask: [{ who: 'glorbs', text: 'Mum is coming to visit! She loves cookies. Really, really loves them. Can you bake lots and lots? Blubb!' }],
      thanks: [{ who: 'glorbs', text: 'Mum ate every single one and said I picked good friends. Blubb!' }],
    },
    glorbs2: {
      title: 'Blubb’s Old Friend',
      goal: 'Catch a fog jelly.',
      ask: [{ who: 'glorbs', text: 'When I was little I had a friend. A fog jelly. She swam away.' }, { who: 'glorbs', text: 'If you catch one, tell me whether it smells of peppermint. Then it’s her.' }],
      thanks: [{ who: 'glorbs', text: 'Peppermint! It’s not her, but it smells exactly the same. We’re already friends.' }, nar('Blubb lets the jellyfish go again. It waves with all its arms.')],
    },
    vexari1: {
      title: 'A Good Deal',
      goal: 'Complete {n} orders.',
      ask: [{ who: 'vexari', text: 'I am studying your business. I’ve noticed your guests keep coming back. That is highly unusual.' }, { who: 'vexari', text: 'Complete a few orders. I’ll take notes.' }],
      thanks: [{ who: 'vexari', text: 'Result of my study: you give more than you take. That’s bad for business. But good for everything else.' }],
    },
    vexari2: {
      title: 'Wishes for Sale',
      goal: 'Catch {n} shooting stars.',
      ask: [{ who: 'vexari', text: 'I have a business idea: wishes to go. For that I need shooting stars. Catch me a few, would you?' }],
      thanks: [{ who: 'vexari', text: 'I have decided to give the wishes away. Don’t ask. It was a strange day.' }],
    },
    lumids1: {
      title: 'Two Wishes',
      goal: 'Catch {n} shooting stars.',
      ask: [{ who: 'lumids', text: 'I would like to give away two wishes. One to someone who is sad. One to someone who doesn’t know it yet.' }],
      thanks: [{ who: 'lumids', text: 'Thank you. One of the wishes is already on its way. The other is waiting for the right moment.' }],
    },
    lumids2: {
      title: 'Lights in the River',
      goal: 'Catch {n} fish while star fishing.',
      ask: [{ who: 'lumids', text: 'When you fish, the river glows a little. I would like to see it a few more times.' }],
      thanks: [{ who: 'lumids', text: 'Beautiful. I counted every sparkle. There were three hundred and fourteen.' }],
    },
    pebbles1: {
      title: 'Slow Cookies',
      goal: 'Bake {n} cookies in the cookie bakery.',
      ask: [{ who: 'pebbles', text: 'Cookies always disappear so quickly. I’d like some that last. Bake plenty, then perhaps they’ll keep until the next century.' }],
      thanks: [{ who: 'pebbles', text: 'I ate one. Very slowly. It took three days. Excellent.' }],
    },
    pebbles2: {
      title: 'Peace for a Nap',
      goal: 'Win {n} time in Pirate Defence.',
      goalCalm: 'Catch {n} shooting star while all is quiet outside.',
      ask: [{ who: 'pebbles', text: 'Those pirates make such a racket. I’d like a nap. A short one. Just a few weeks.' }],
      thanks: [{ who: 'pebbles', text: 'Wonderfully quiet. I’ll lie down for a bit. Wake me when the tea’s gone cold.' }],
    },
    squids1: {
      title: 'Ink Draws Fish',
      goal: 'Catch {n} fish while star fishing.',
      ask: [{ who: 'squids', text: 'I’m drawing a book about fish. With my own ink. I need models who keep still. Or almost.' }],
      thanks: [{ who: 'squids', text: 'Finished. The pufferfish would only be painted from the left. Artists understand each other.' }],
    },
    squids2: {
      title: 'Ink and Tea',
      goal: 'Complete {n} orders from Ink.',
      ask: [{ who: 'squids', text: 'I paint best with tea in my tummy. Could you fill a few orders for me? I’ll paint you something in return.' }],
      thanks: [{ who: 'squids', text: 'For you. A picture of the tea house from above. I painted the teapot smiling, just for you.' }],
    },
  } as Record<string, QuestText>,
  chats: {
    ...ferneChatsEn,
    crew: [
      { line: 'You know what I like best at the end of a shift? The first cup afterwards.', choices: [{ label: '“And the second?”', reply: 'The second I drink slowly. That one’s for me, not for the tiredness.' }, { label: '“I’ll make you one right now.”', reply: 'You know me too well. With honey, please.' }] },
      { line: 'On the station you can hear the pipes singing at night. Here you only hear the teapot humming.', choices: [{ label: '“Which is nicer?”', reply: 'The teapot. But don’t tell the pipes.' }, { label: '“The teapot hums?”', reply: 'Listen closely once everyone has gone.' }] },
      { line: 'I wrote to my mother about your shop. She desperately wants the recipe for the Station Classic.', choices: [{ label: '“She can have it.”', reply: 'She’ll make it differently anyway. She does that with every recipe.' }, { label: '“It’s a secret.”', reply: 'Good. Then she’ll have to come here.' }] },
    ],
    glorbs: [
      { line: 'Blubb! I laughed three times today. Once because of a joke.', choices: [{ label: '“And the other two?”', reply: 'Just because. Glorbs sometimes laugh just because. Blubb!' }, { label: '“Tell me the joke.”', reply: 'What’s green and bubbles? Me! Haha! Blubb!' }] },
      { line: 'Iced tea is like a little winter in a cup.', choices: [{ label: '“And hot tea?”', reply: 'A little summer. But that melts me a bit.' }, { label: '“Nicely put, Blubb.”', reply: 'I got it from Mum. She says things like that all the time.' }] },
      { line: 'Sometimes I miss the water back home. But here there’s tea. That’s water too. Just friendlier.', choices: [{ label: '“This is your home.”', reply: 'Blubb … Yes. I think that’s true.' }, { label: '“Would you like a glass of water?”', reply: 'No thanks, tea please. See above. Blubb!' }] },
    ],
    vexari: [
      { line: 'Today I made a deal where both sides won. I feel strange.', choices: [{ label: '“That’s called friendship.”', reply: 'Hm. I shall have to look that up in my handbook.' }, { label: '“Get used to it.”', reply: 'Never. Well. Maybe a little.' }] },
      { line: 'Do you know what is most valuable on Vexar? Time. Here you give it away with every cup.', choices: [{ label: '“Time for tea is never wasted.”', reply: 'That is a dangerous thought. I’m writing it down.' }, { label: '“Do you want it back?”', reply: 'No. I think I invested it well.' }] },
      { line: 'My customers ask where I get this tea. I tell them: trade secret.', choices: [{ label: '“You can tell them.”', reply: 'Then they’ll come here themselves and stop buying from me. No, no.' }, { label: '“Good secret.”', reply: 'The best I have. And I have many.' }] },
    ],
    lumids: [
      { line: 'When I’m happy, I glow yellow. Right now I’m glowing quite yellow.', choices: [{ label: '“It suits you.”', reply: 'Thank you. You glow too. Just differently.' }, { label: '“When do you glow blue?”', reply: 'When I think of home. But only very briefly.' }] },
      { line: 'I counted a star that wasn’t there. I think it was just shy.', choices: [{ label: '“I’m sure it’ll come back.”', reply: 'I’ll leave a light on for it.' }, { label: '“Maybe it was a wish.”', reply: 'Oh. Then I should keep it.' }] },
      { line: 'Your tea tastes of light. That is the highest compliment a Lumid can give.', choices: [{ label: '“Thank you, One-Who-Glows.”', reply: 'You may call me One. Only friends may.' }, { label: '“What does light taste like?”', reply: 'Warm. A little like honey. And like tomorrow.' }] },
    ],
    pebbles: [
      { line: 'I’ve already wandered two centimetres today. A good day.', choices: [{ label: '“Where are you heading?”', reply: 'To the window. I’ll be there in about twenty years.' }, { label: '“Have a rest.”', reply: 'I will. Right after this sentence. And the next.' }] },
      { line: 'Do you know why stones are so patient? Because we know the tea will be ready eventually.', choices: [{ label: '“Wise words.”', reply: 'I’ve been polishing them for three hundred years.' }, { label: '“Your tea is ready.”', reply: 'You see? It was worth it.' }] },
      { line: 'My great-grandson is coming to visit soon. He’s only ninety, very boisterous.', choices: [{ label: '“He’s welcome.”', reply: 'Good. But don’t serve his tea too hot. The young can’t take anything.' }, { label: '“Ninety is young?”', reply: 'For a pebble? A baby. He can’t even sit properly yet.' }] },
    ],
    squids: [
      { line: 'Today I painted a picture that is entirely blue. It’s called “Monday”.', choices: [{ label: '“And Tuesday?”', reply: 'Green. With a little yellow dot. That’s hope.' }, { label: '“Can I see it?”', reply: 'It hangs in my heart. And in my cabin. Both.' }] },
      { line: 'When I get a fright, I make ink. With your tea I never get a fright.', choices: [{ label: '“I’m glad.”', reply: 'Me too. Ink is expensive.' }, { label: '“And if I say boo?”', reply: 'Please don’t. Then you’ll have to mop.' }] },
      { line: 'There are no tea shops under the sea. That’s why everyone down there is so grumpy.', choices: [{ label: '“Why not open one?”', reply: 'Maybe. But I would miss you.' }, { label: '“Bring them along some time.”', reply: 'All of them? That’s an awful lot of arms.' }] },
    ],
  } as Record<SpeciesId, ChatText[]>,
};
