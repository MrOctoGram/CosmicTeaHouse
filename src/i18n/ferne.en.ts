// v1.20 “Faraway Guests” (English): sector guests, Trio Teapot, master recipes, favourite pairings, travel passport.
import type { StoryChapter } from './stories.de';
import type { ChatText, Line, QuestText } from './story.de';
import type { ferneDe } from './ferne.de';

const fu = (text: string): Line => ({ who: 'moths', text });
const ti = (text: string): Line => ({ who: 'tardis', text });
const zi = (text: string): Line => ({ who: 'newts', text });
const me = (text: string): Line => ({ who: 'whales', text });
const nar = (text: string): Line => ({ who: 'narr', text });

export const ferneSpeciesEn = {
  moths: { name: 'Fogmoths', regular: 'Fuzz', bonus: 'Shooting stars 3% more often per favour level, 5% per chapter' },
  tardis: { name: 'Frost Tardigrades', regular: 'Tilda', bonus: 'Away earnings +3% per favour level, +5% per chapter' },
  newts: { name: 'Sparknewts', regular: 'Fizz', bonus: 'Tap value +4% per favour level, +8% per chapter' },
  whales: { name: 'Humwhales', regular: 'Aunt Melody', bonus: 'Favour of all guests +4% per favour level, +8% per chapter' },
};

export const ferneIngredientsEn = {
  lantern_pollen: 'Lantern Pollen',
  glacier_mint: 'Glacier Mint',
  smoke_vanilla: 'Smoke Vanilla',
  hum_lavender: 'Hum Lavender',
};

export const ferneSignaturesEn = {
  lantern_glow: { name: 'Lantern Glow', hint: 'Pale and warm, with something that shines in the fog.', blurb: 'Fuzz drinks it with both antennae over the cup.' },
  moth_milk: { name: 'Moth Milk', hint: 'Green and warm, gold from the jar and light from the fog.', blurb: 'Tastes of woolly socks and harbour lanterns.' },
  fog_lullaby: { name: 'Fog Lullaby', hint: 'Pale and warm, with lantern dust and a blossom made of stars.', blurb: 'After the second cup you dream of lighthouses.' },
  thaw_brew: { name: 'Thaw', hint: 'Green and boiling, with a cold herb from the ice.', blurb: 'Tilda says it’s just right after a hundred years of sleep.' },
  deep_freeze: { name: 'Deep Freeze Punch', hint: 'Black and boiling, with comet ice and glacier mint.', blurb: 'Sounds cold, is boiling hot. Tardigrades love a contradiction.' },
  water_bear: { name: 'Water Bear Broth', hint: 'Green and boiling, glacier mint and something soft and green.', blurb: 'Keeps you warm even at minus two hundred degrees.' },
  cool_ember: { name: 'Cool Ember', hint: 'Black and ice-cold, with a smoky sweetness.', blurb: 'Fizz hisses with relief after the first sip.' },
  spark_float: { name: 'Spark Float', hint: 'Pale and ice-cold, smoke and something wobbly.', blurb: 'The jelly pearls glow a little. That’s normal.' },
  salamander_sip: { name: 'Salamander Sip', hint: 'Green and ice-cold, with ember pepper and smoky vanilla.', blurb: 'Hot and cold at once, like a spark in the snow.' },
  hum_tea: { name: 'Hum Tea', hint: 'Pale and warm, with a blossom that softly hums.', blurb: 'Listen closely and the cup hums along.' },
  whale_song: { name: 'Whale Song', hint: 'Green and warm, with salt from the stone and humming lavender.', blurb: 'Aunt Melody calls it “the low C”.' },
  slow_tide: { name: 'Slow Tide', hint: 'Pale and warm, lavender and a cosmic cloud.', blurb: 'Lasts exactly one verse.' },
};

export const ferneOriginsEn = {
  lantern_glow: 'Gòng Méi, “tribute eyebrow”, is a white tea from Fujian with sturdy leaves and a honey note.',
  moth_milk: 'Lú Shān Yún Wù means “clouds and mist of Mount Lu”: green tea that grows in almost constant fog.',
  fog_lullaby: 'Rose white tea mixes dried rosebuds into white tea. It smells lovely before you even pour.',
  thaw_brew: 'Bancha is Japan’s everyday green tea made from later, larger leaves. It can take boiling water.',
  deep_freeze: 'Russian Caravan recalls the tea that once travelled to Russia for months by camel caravan through the cold.',
  water_bear: 'In Tibet, po cha is boiled for a long time and churned with butter and salt. It warms you in the mountains.',
  cool_ember: 'Cold-brewed Ceylon black tea steeps overnight in the fridge and turns mild and sweetish.',
  spark_float: 'Fruit bubble tea followed milk tea into fashion on Taiwan: tea, fruit juice and pearls, all over ice.',
  salamander_sip: 'Cold-brewed gyokuro brings out the sweet umami side of this shaded green tea.',
  hum_tea: 'Shòu Méi, “longevity eyebrow”, is a robust white tea from later leaves, popular in lavender blends.',
  whale_song: 'In Japan, kombucha really means kelp tea: kombu powder in hot water, salty and mild.',
  slow_tide: 'Sakurayu is a Japanese tea of salt-pickled cherry blossoms. It is served at weddings.',
};

export const ferneStoriesEn: Record<'moths' | 'tardis' | 'newts' | 'whales', StoryChapter[]> = {
  moths: [
    {
      title: 'The Light in the Fog',
      lines: [
        'Something fluffy bumps against the window three times, then flutters in through the door and lands on the rim of the teapot.',
        '“Sorry,” it says. “Your teapot is the warmest light in the whole harbour. I couldn’t help myself.”',
        'It’s a moth with two little lanterns on her antennae. Her name is Fuzz, and she hasn’t had anything warm to drink in three days.',
      ],
      echo: {},
      choices: [
        { label: '“Sit by the window, it’s bright there.”', reply: 'Fuzz sits so close to the lamp that her wings glow. Then she drinks her tea in tiny sips.' },
        { label: '“You can stay on the teapot.”', reply: 'The teapot blushes with pride. Fuzz snuggles up to the lid and almost purrs like a cat.' },
      ],
    },
    {
      title: 'The Lost Ferry',
      lines: [
        'The fog outside is so thick you can barely see your own cup. Somewhere a ferry sounds its horn, very lost.',
        'Fuzz trembles. “We fogmoths should light its way. But I’m scared of getting lost myself.”',
        'Her lanterns flicker nervously. The guests gather at the window and peer out with worried faces.',
      ],
      echo: {
        'moths:0:0': '“At the window I learned how far light reaches,” Fuzz whispers. “Further than you think.”',
        'moths:0:1': '“If the teapot shines for me, I’ll find my way back,” Fuzz says quietly.',
      },
      choices: [
        { label: '“Let’s put every lamp in the window.”', reply: 'Together with the guests you put every lamp in the window. The shop shines like a lighthouse, and the ferry docks safely.' },
        { label: '“Fly, I’ll keep your tea warm.”', reply: 'Fuzz takes a deep breath and flies into the fog. An hour later she’s back, with a whole ferry in tow.' },
      ],
    },
    {
      title: 'The Lantern Festival',
      lines: [
        'Today the fogmoths celebrate their lantern festival. A thousand tiny lights dance above the harbour.',
        'Fuzz wears a new lantern. “I’m the harbour light now,” she says proudly. “Because of you. And the ferry.”',
        '“But a harbour light may travel,” she adds. “Wherever you fly, I’ll find you. You shine, after all.”',
      ],
      echo: {
        'moths:1:0': 'Since that night, a lantern that never goes out hangs in the shop window.',
        'moths:1:1': 'The ferry crews now greet Fuzz with three short toots.',
      },
      choices: [
        { label: '“Then visit us everywhere.”', reply: 'Fuzz nods so hard her lanterns jingle. “I’m a wandering guest now. That sounds almost as lovely as harbour light.”' },
        { label: '“A cup for the harbour light.”', reply: 'You clink cups, and at the same moment a thousand fogmoths outside glow brighter. Fuzz giggles. “They’re jealous.”' },
      ],
    },
  ],
  tardis: [
    {
      title: 'Thawed',
      lines: [
        'A block of ice slides through the door. Inside, looking very content, sits a small shaggy creature with eight stubby legs.',
        'The block cracks, the creature stretches and yawns. “Ah. Awake. I’ll have the hottest tea you’ve got.”',
        'Her name is Tilda and she’s a frost tardigrade. “We survive anything,” she explains. “Except cold tea.”',
      ],
      echo: {},
      choices: [
        { label: '“Boiling hot, coming right up.”', reply: 'Tilda drinks the boiling tea in one go. The last of the frost melts off her fur. “Finally. I dreamed of this for a hundred and twenty years.”' },
        { label: '“How long were you in there?”', reply: '“A hundred and twenty years, I reckon,” says Tilda, counting on her legs. “Or a hundred and twenty-two. I napped in between.”' },
      ],
    },
    {
      title: 'What Did I Miss?',
      lines: [
        'Tilda sits at the counter with a notebook. The first page says: “Things that are new”.',
        '“I slept through a few things,” she says. “Flying teapots? Tea houses in space? Since when do squids drink iced tea?”',
        'She looks at you expectantly, pen in her mouth.',
      ],
      echo: {
        'moths:1:0': '“And then there was a shop that shone like a lighthouse. I saw that even from inside the ice.”',
        'tardis:0:1': '“A hundred and twenty-two years,” says Tilda. “I did the maths.”',
      },
      choices: [
        { label: '“I’ll tell you everything, from the start.”', reply: 'You talk late into the night. Tilda’s notebook is full afterwards, and she needs a second one for the questions.' },
        { label: '“Not much. The tea got better.”', reply: 'Tilda laughs so hard she rolls off her stool. “Then waking up was worth it.”' },
      ],
    },
    {
      title: 'The Alarm Clock',
      lines: [
        'Tilda is quiet today. She holds on to her cup as if it were the only thing keeping her awake.',
        '“When it gets too cold, I fall asleep again,” she says. “Just like that. And when I wake up, everyone’s gone.”',
        'Outside, the Frost Ring glitters. It is very beautiful and very cold.',
      ],
      echo: {
        'tardis:1:0': '“I don’t want to forget the stories you told me,” she says.',
        'tardis:1:1': '“And I want to find out if the tea gets even better,” she says with a small smile.',
      },
      choices: [
        { label: '“When you wake, there’ll be tea waiting.”', reply: 'Tilda looks into her cup for a long time. Then she nods. “That’s the best alarm clock there is.” From now on she travels with you, wherever you go.' },
        { label: '“Then come with us, where it’s warm.”', reply: '“Come along?” Tilda beams. “On a journey? That goes in my book of new things. Right at the top.” From now on she travels with you.' },
      ],
    },
  ],
  newts: [
    {
      title: 'Flying Sparks',
      lines: [
        'Suddenly it smells of campfire. A small orange-red newt is sitting on the counter, and the counter is smoking a bit.',
        '“Sorry!” the newt calls and hops onto a coaster. “I’m Fizz. I’m always a bit too hot. Do you have iced tea?”',
        'Little sparks jump from his tail in every direction.',
      ],
      echo: {},
      choices: [
        { label: '“Iced tea with extra ice.”', reply: 'Fizz dips half his head into the glass. It hisses loudly and a little cloud of steam rises. “Ahhh. Just right.”' },
        { label: '“Sit on the stone slab.”', reply: 'Fizz makes himself comfortable on the stone slab. It gets warm, and the teapot shuffles closer out of curiosity.' },
      ],
    },
    {
      title: 'Cold Feet',
      lines: [
        'Fizz is leafing through a picture book about the Frost Ring. There’s snow on every page.',
        '“I want to touch snow just once,” he sighs. “But all snow melts as soon as I arrive. It doesn’t like me.”',
        'A spark falls on the book. Fizz quickly blows it out.',
      ],
      echo: {
        'tardis:2:1': '“Tilda says it’s so cold in the Frost Ring that even sparks freeze. Is that true?”',
        'newts:0:0': '“If iced tea cools me down, maybe snow could too?”',
      },
      choices: [
        { label: '“We’ll make you snow from comet ice.”', reply: 'With comet ice from the kitchen you build a tiny snowman. It lasts a whole three seconds. Fizz cries with joy, and it steams.' },
        { label: '“Snow likes you. It just turns into tea.”', reply: 'Fizz thinks for a long time. “So every tea is a little snow that liked me?” He drinks very reverently.' },
      ],
    },
    {
      title: 'Fireworks',
      lines: [
        'Fizz has a plan. He shows you a drawing: enormous fireworks above the tea house.',
        '“The sparks I always lose,” he says, “I’ve collected them. A whole jar full. For you.”',
        'The jar glows in every colour. The other guests keep a respectful distance.',
      ],
      echo: {
        'newts:1:0': 'Next to the jar stands the tiny snowman from back then. Fizz has frozen it, somehow.',
        'newts:1:1': '“And some of the sparks taste like snow,” says Fizz. “I put those right at the top.”',
      },
      choices: [
        { label: '“Let them go up tonight.”', reply: 'At midnight Fizz lights the jar. The sky above the Ember Station blooms in gold, green and pink. “For my favourite shop,” he whispers. From now on he comes along everywhere.' },
        { label: '“Keep a few for the road.”', reply: 'Fizz tucks three sparks into his pocket. “One for every journey,” he says. “Because I’m coming with you.”' },
      ],
    },
  ],
  whales: [
    {
      title: 'The Humming',
      lines: [
        'The cups on the shelf start to rattle. Very softly, very evenly, like a low note.',
        'Outside the window floats a whale no bigger than a sofa, humming. Then she carefully squeezes in through the door.',
        '“Pardon me, dear,” she says. “I’m Aunt Melody. When I’m happy, I hum. I’m very happy here.”',
      ],
      echo: {},
      choices: [
        { label: '“Keep humming.”', reply: 'Aunt Melody hums, and one by one all the guests hum along. Even the teapot buzzes a note lower.' },
        { label: '“What are you humming?”', reply: '“An old song from the Quiet Lane,” she says. “My mother used to sing it. I still know how it starts.”' },
      ],
    },
    {
      title: 'The Lost Song',
      lines: [
        'Aunt Melody hums the same four notes. Over and over. Then she stops and sighs.',
        '“I’ve forgotten the ending,” she says. “My mother’s song. It had an ending that made everyone smile.”',
        'A tear the size of a teacup rolls down her cheek. You catch it with a saucer.',
      ],
      echo: {
        'whales:0:1': '“Remember when you asked me about the song? It hasn’t let go of me since.”',
        'moths:2:0': '“Fuzz says if you get lost, light brings you back. Maybe that works for songs too.”',
      },
      choices: [
        { label: '“Let’s invent a new ending.”', reply: 'Together with the guests you try out notes. None of them is right, but all of them are lovely. Aunt Melody laughs through her tears.' },
        { label: '“Maybe it’ll come back on its own.”', reply: 'Aunt Melody nods slowly. “Songs are like whales,” she says. “They surface when you’re not looking.”' },
      ],
    },
    {
      title: 'A Song for Everyone',
      lines: [
        'In the middle of the afternoon the shop goes quiet. Aunt Melody has closed her eyes.',
        'Then she sings. The four notes, and then another, and another. The ending is there. It sounds like tea being poured.',
        '“It was here all along,” she says softly. “In that sound. My mother always made tea while she sang.”',
      ],
      echo: {
        'whales:1:0': 'She has woven in a few of the invented notes. “The song is a little bit all of ours now,” she says.',
        'whales:1:1': '“You were right,” she says. “It simply surfaced.”',
      },
      choices: [
        { label: '“Sing it with us, wherever we are.”', reply: '“I will,” says Aunt Melody. “An aunt travels with her family.” From now on she hums in every sector.' },
        { label: '“Teach it to me.”', reply: 'She teaches it to you, note by note. Since then you hum it while pouring. Aunt Melody now travels along to make sure you get it right.' },
      ],
    },
  ],
};

export const ferneQuestsEn: Record<string, QuestText & { goalCalm?: string }> = {
  moths1: {
    title: 'Lights for the Harbour',
    goal: 'Catch {n} shooting stars.',
    ask: [fu('Shooting stars shine so beautifully. If you catch a few, I can fill my lanterns with their light.')],
    thanks: [fu('Thank you! Now my antennae glow like two little moons.'), nar('Fuzz loops once under the ceiling and paints rings of light on the wall.')],
  },
  moths2: {
    title: 'Cookies for the Ferry',
    goal: 'Bake {n} cookies in the bakery.',
    ask: [fu('The ferry crews are always frozen to the bone. Will you bake them something? I’ll take it over, promise.')],
    thanks: [fu('The ferry crews tooted three times. That means “thank you”. And “more please”.')],
  },
  tardis1: {
    title: 'Fish That Didn’t Exist Before',
    goal: 'Catch {n} fish while star fishing.',
    ask: [ti('In my day there were only three fish in the river. They were all called Gerald. Show me what there is now.')],
    thanks: [ti('Astonishing. A fish made of tea! That goes in my book of new things.')],
  },
  tardis2: {
    title: 'Tilda Wants to Taste',
    goal: 'Fill {n} orders from Tilda.',
    ask: [ti('I have a hundred and twenty years of tea to catch up on. I’m just going to order. Repeatedly.')],
    thanks: [ti('Excellent. I’m now at about nineteen years of tea caught up. Keep going.')],
  },
  newts1: {
    title: 'So Much to Do',
    goal: 'Fill {n} orders from anyone.',
    ask: [zi('I want to help! I carry cups! But only once the guests order. Then I run really fast.')],
    thanks: [zi('I only scorched one cup! That’s a record!')],
  },
  newts2: {
    title: 'Sparks Against Pirates',
    goal: 'Win the pirate defence {n} time(s).',
    goalCalm: 'Catch {n} shooting star while it’s calm outside.',
    ask: [zi('Those pirates! When they come, I throw sparks. But only if you run the defence. I’m not great at aiming.')],
    thanks: [zi('They’re gone! I threw a spark and it hit a sail. On purpose. Almost.')],
  },
  whales1: {
    title: 'Fish to Hum Along',
    goal: 'Catch {n} fish while star fishing.',
    ask: [me('The fish in the star river don’t sing. I’d like to find out why. Will you bring me a few to listen to?')],
    thanks: [me('They do sing. Just very, very quietly. I taught them a song. They’re still practising.')],
  },
  whales2: {
    title: 'Stars as Notes',
    goal: 'Catch {n} shooting stars.',
    ask: [me('Every shooting star is a note, dear. Catch me a few and I’ll write a song from them.')],
    thanks: [me('Listen.'), nar('Aunt Melody hums four new notes. They sound exactly like falling stars.')],
  },
};

export const ferneChatsEn: Record<'moths' | 'tardis' | 'newts' | 'whales', ChatText[]> = {
  moths: [
    { line: 'I always fly to the brightest lamp. Today that was your smile.', choices: [{ label: '“That’s sweet.”', reply: 'And a bit dangerous. I flew into the shelf.' }, { label: '“Mind the teapot.”', reply: 'The teapot and I are friends. It only gets warm, never hot.' }] },
    { line: 'Do you know why moths are so fluffy? So the fog doesn’t tickle.', choices: [{ label: '“Does it tickle otherwise?”', reply: 'Terribly. You giggle while flying and lose your way.' }, { label: '“I thought it was for looks.”', reply: 'That too. I’m very proud of my fur collar.' }] },
    { line: 'In the Nebula Harbour they say: give away a lantern and you’ll always find home.', choices: [{ label: '“Then I’ll give you one.”', reply: 'Oh! Then I’ll find home twice. Here and at home.' }, { label: '“Lovely saying.”', reply: 'My grandma embroidered it on every lantern. There are a lot of lanterns.' }] },
  ],
  tardis: [
    { line: 'I learned something new today: there are cookies with chocolate in them now. Incredible.', choices: [{ label: '“They’ve been around for ages.”', reply: 'Not in my world. My world was a hundred and twenty years of ice.' }, { label: '“Want one?”', reply: 'Two. One for each century.' }] },
    { line: 'We frost tardigrades can survive even in empty space. But not without company.', choices: [{ label: '“Then stay with us.”', reply: 'That’s the plan. You’re very good company. And warm.' }, { label: '“Really, in space?”', reply: 'Only briefly. It was boring. No tea.' }] },
    { line: 'My notebook is almost full. Page one: “Tea”. Pages two to a hundred: “More tea”.', choices: [{ label: '“Very thorough.”', reply: 'A tardigrade is always thorough. We have the time.' }, { label: '“And page a hundred and one?”', reply: '“Friends”. With three exclamation marks.' }] },
  ],
  newts: [
    { line: 'Today I only set fire to two things. One of them on purpose.', choices: [{ label: '“Which one on purpose?”', reply: 'The candle on the counter. The other was … also the candle. Twice.' }, { label: '“I’m proud of you.”', reply: 'Really? Then I won’t set fire to anything else today. Almost.' }] },
    { line: 'In the Ember Station everyone is as hot as me. Here I’m the only one. That’s new.', choices: [{ label: '“You’re special.”', reply: 'A special spark. I like that.' }, { label: '“Do you miss home?”', reply: 'A little. But there’s iced tea here. At home it evaporates instantly.' }] },
    { line: 'When I laugh, sparks fly. So better not tell me a joke.', choices: [{ label: '“What’s orange and hisses?”', reply: 'Hahaha! Oh no. Sorry, tablecloth.' }, { label: '“Promise.”', reply: 'Thanks. The tablecloth thanks you too.' }] },
  ],
  whales: [
    { line: 'On the Quiet Lane you can hear every sound for miles. That’s why we all whisper there.', choices: [{ label: '“You can be loud here.”', reply: 'Better not, dear. A loud whale and your cups don’t mix.' }, { label: '“Sounds peaceful.”', reply: 'Very. But sometimes you long for a clinking spoon.' }] },
    { line: 'As a calf I was once as big as a teacup. That was a long time ago.', choices: [{ label: '“How big will you get?”', reply: 'Hopefully not bigger than your door. That would be impractical.' }, { label: '“Do you have a photo?”', reply: 'Only a song. Whales make songs instead of photos.' }] },
    { line: 'Your tea tastes like a long, calm note. That’s our highest praise.', choices: [{ label: '“Thank you, Aunt Melody.”', reply: 'You can just say Auntie. All my favourites may.' }, { label: '“And a short note?”', reply: 'That’s coffee. We don’t talk about it.' }] },
  ],
};

export const ferneGiftsEn = {
  cocoon: { name: 'Silk Cocoon', desc: 'Fuzz lived in it as a child. Inside it’s as soft as a cloud.' },
  mothlamp: { name: 'Harbour Lantern', desc: 'A real fogmoth lantern. It never quite goes out, not even by day.' },
  fogbell: { name: 'Fog Bell', desc: 'Rings bright enough to reach through any fog. Please don’t ring it in the shop.' },
  thawcube: { name: 'Thaw Cube', desc: 'A piece of Tilda’s ice block. It never melts, but it drips a little.' },
  hotbottle: { name: 'Hot Water Bottle', desc: 'With an eight-legged cover. Tilda knitted it herself, very thoroughly.' },
  alarmclock: { name: 'Tea Alarm', desc: 'Doesn’t ring, it whistles like a kettle. So Tilda never oversleeps again.' },
  sparkler: { name: 'Sparkler', desc: 'Fizz’s very first spark, set in glass. It sprays when someone laughs.' },
  glassflake: { name: 'Glass Snowflake', desc: 'Snow that doesn’t melt. Fizz touches it once every day.' },
  firework: { name: 'Spark Jar', desc: 'Left over from the big fireworks. It glimmers in every colour.' },
  musicbox: { name: 'Music Box', desc: 'Plays the first four notes of Aunt Melody’s song. Then it waits.' },
  tuningfork: { name: 'Tuning Fork', desc: 'Strike it and every cup in the shop hums along.' },
  songshell: { name: 'Song Shell', desc: 'Hold it to your ear and you hear the whole song. With the ending.' },
};

export const fernePhotosEn = {
  arrive_moths: 'Fuzz lands on the teapot',
  arrive_tardis: 'Tilda thaws out',
  arrive_newts: 'Fizz sets the counter alight',
  arrive_whales: 'Aunt Melody fits through the door',
};

export const ferneAchievementsEn = {
  farGuest: { name: 'Faraway Guests', desc: 'Meet your first sector guest.' },
  farFriends: { name: 'Friends Everywhere', desc: 'Befriend all four sector guests.' },
  trioPot: { name: 'Three’s Company', desc: 'Receive the Trio Teapot.' },
  master1: { name: 'Masterful', desc: 'Discover a master recipe.' },
  masterAll: { name: 'Grand Master of Tea', desc: 'Discover all master recipes.' },
  pairs4: { name: 'Good Company', desc: 'Discover 4 favourite pairings.' },
  pairsAll: { name: 'A Cookie for Every Tea', desc: 'Discover all favourite pairings.' },
  passFull: { name: 'Well Travelled', desc: 'Collect every stamp in the passport.' },
};

export const ferneEn: typeof ferneDe = {
  farFrom: 'Sector guest from {sector}',
  wanderer: 'Wandering guest',
  wandererHint: 'Befriended: now visits every sector, and {ing} is available everywhere.',
  arrivalFar: '{name} from {sector}!',
  arrivalFarSub: 'A sector guest found only here. Brings {ing}.',
  rumorsTitle: 'Rumours from afar',
  rumorsIntro: 'Some sectors have guests you won’t find anywhere else. The better known your shop becomes, the further word spreads.',
  rumorFar: 'There are rumours from {sector}. From {marks} travel marks, word of the shop reaches that far.',
  rumorNear: 'Someone is waiting for you in {sector}. Travel there and earn 50M.',
  rumorMet: 'Already met. Three chapters to friendship (read: {n}/3).',
  rumorFriend: 'Befriended. Now comes along everywhere.',
  trioTitle: 'The Trio Teapot',
  trioText: '{name} gives you a teapot with three spouts. “Where we come from, you drink in threes,” they say. From now on, three ingredients fit in every recipe, on future journeys too.',
  trioMore: 'Two riddle notes for master recipes are now tucked into the recipe book.',
  masterTitle: 'Master recipes',
  masterIntro: 'Hidden recipes with exactly three ingredients. On the menu they work on top of the usual match.',
  masterLocked: 'No riddle note yet. {how}',
  masterHow: {
    trio: 'Comes with the Trio Teapot.',
    'friend:moths': 'Fuzz has it once you’re friends.',
    'friend:tardis': 'Tilda has it once you’re friends.',
    'friend:newts': 'Fizz has it once you’re friends.',
    'friend:whales': 'Aunt Melody has it once you’re friends.',
    stamps6: 'Comes with the passport at 6 stamps.',
    friends4: 'Comes once all four sector guests are friends.',
  },
  masterNeedsTrio: 'Needs the Trio Teapot.',
  masterOn: 'On the menu',
  masterFound: 'Master recipe discovered!',
  masterNote: 'New riddle note in the recipe book.',
  masters: {
    spark_rain: { name: 'Spark Shower', effect: 'Tap value ×2', riddle: '“Three times Vexari, bubbling hot, on a black base.”', blurb: 'Every sip crackles like a spark.' },
    guest_breeze: { name: 'Guest Breeze', effect: 'Favour of all guests ×1.5', riddle: '“The first things the crew ever brought. All of them, warm and pale.”', blurb: 'Smells like the very first day in the shop.' },
    comet_tail: { name: 'Comet Tail', effect: 'Shooting stars 30% more often', riddle: '“Fuzz’s light, a piece of comet and a blossom of stars. Hot and pale.”', blurb: 'Leaves a glittering streak in the cup.' },
    cozy_hour: { name: 'Quiet Hour', effect: 'Away earnings ×1.3', riddle: '“Tilda’s herb, sugar from the moon and honey from the deep. Green and boiling.”', blurb: 'For hours when the shop gets by on its own.' },
    golden_pour: { name: 'Golden Pour', effect: 'Orders pay twice as much', riddle: '“Fizz’s smoky sweetness, sweet light and honey from the stone. Green and hot.”', blurb: 'Guests love to tip for this one.' },
    critics_darling: { name: 'Critic’s Darling', effect: 'Monsieur Infusé visits twice as often', riddle: '“Aunt Melody’s hum, a cosmic cloud and something wobbly. Pale and ice-cold.”', blurb: 'Monsieur Infusé claims he can smell it three sectors away.' },
    starleaf: { name: 'Starleaf', effect: 'Production ×1.15', riddle: '“Aurora, salt from the geode and mint from the glacier. Black and hot.”', blurb: 'The leaves keep glowing after the cup is empty.' },
    grand_blend: { name: 'Grand Tea House Blend', effect: '10% more travel marks when you set off', riddle: '“A light from the fog, a spark from the embers, a song from the silence. Pale and warm.”', blurb: 'The farewell tea before every great journey.' },
  },
  pairsTitle: 'Favourite pairings',
  pairsIntro: 'Some teas have a favourite cookie. Put both together in one menu slot (the cookie jar mustn’t be empty). A discovered pairing doubles the cookie bonus of its slot.',
  pairUnknown: 'A {species} tea with {dough}',
  pairFound: 'Favourite pairing discovered!',
  pairs: {
    sunday: { name: 'Sunday Visit', desc: 'Honey White with a butter cookie. Like at Grandma’s, only in space.' },
    breakfast: { name: 'Station Breakfast', desc: 'Station Classic with a cinnamon cookie. Ada eats the cookie first.' },
    fresh_comet: { name: 'Fresh Comet', desc: 'Comet Clear with a lemon cookie. Tingles right down to your toes.' },
    fireside: { name: 'Fireside Evening', desc: 'Vexari Fire Kettle with a chocolate cookie. Z’ix never haggles over this.' },
    moss_path: { name: 'Moss Path', desc: 'Moss Latte with a matcha cookie. Grandpa Gneiss needs an afternoon for it.' },
    deep_chat: { name: 'Deep-Sea Chat', desc: 'Deep Current with a cinnamon cookie. Ink always writes a poem afterwards.' },
    lantern_magic: { name: 'Lantern Magic', desc: 'Lantern Glow with a butter cookie. Fuzz dunks with both antennae.' },
    whale_song: { name: 'Evening Whale Song', desc: 'Hum Tea with a lemon cookie. Aunt Melody hums one verse per bite.' },
  },
  passTitle: 'Passport',
  passIntro: 'Three stamps per sector, none of them timed. They only count while the shop is in that sector. Three stamps make a sector treasure that then works everywhere.',
  passHere: 'Can be earned here right now',
  passStamp: 'New stamp in your passport!',
  passTreasure: 'Sector treasure',
  stamps: {
    home_regulars: '6 station regulars at favour level 3',
    home_masters: '3 master recipes on the menu at once',
    home_kettles: '200 kettles',
    nebula_gardens: '150 herb gardens',
    nebula_greenhouse: 'Greenhouse at its highest level',
    nebula_sigs: 'All 3 fogmoth recipes discovered',
    frost_wells: '100 ice wells',
    frost_orders: '25 orders filled',
    frost_sigs: 'All 3 frost tardigrade recipes discovered',
    ember_clicks: 'Tapped the teapot 5,000 times',
    ember_stars: '20 shooting stars caught',
    ember_sigs: 'All 3 sparknewt recipes discovered',
    quiet_away: '1 hour of away time collected',
    quiet_cellar: 'Tasted a tea from the tea cellar',
    quiet_sigs: 'All 3 humwhale recipes discovered',
  },
  treasures: {
    home: 'Production +10%',
    nebula: 'Herb gardens +50%',
    frost: 'Ice wells +50%',
    ember: 'Tap value +30%',
    quiet: 'Away earnings +25%',
  },
  pageMasters: 'Master recipes',
  pagePairs: 'Favourite pairings',
  pageSigs: 'Signatures',
  noteToast: 'Riddle note: {name}',
  trioToast: 'The Trio Teapot: three ingredients per recipe now!',
  stampToast: 'Stamp: {name}',
  pairToast: 'Favourite pairing: {name}',
  masterToast: 'Master recipe: {name} ({effect})',
  blendMarks: 'Grand Tea House Blend: +{n} marks',
};
