// v1.20 „Ferne Gäste“ (Deutsch): Sektorgäste, Dreierkanne, Meisterrezepte, Lieblingspaare, Reisepass.
import type { StoryChapter } from './stories.de';
import type { ChatText, Line, QuestText } from './story.de';

const fu = (text: string): Line => ({ who: 'moths', text });
const ti = (text: string): Line => ({ who: 'tardis', text });
const zi = (text: string): Line => ({ who: 'newts', text });
const me = (text: string): Line => ({ who: 'whales', text });
const nar = (text: string): Line => ({ who: 'narr', text });

export const ferneSpeciesDe = {
  moths: { name: 'Nebelfalter', regular: 'Fussel', bonus: 'Sternschnuppen 3 % häufiger je Gunst-Stufe, 5 % je Kapitel' },
  tardis: { name: 'Frostbärtierchen', regular: 'Tilda', bonus: 'Abwesenheitsertrag +3 % je Gunst-Stufe, +5 % je Kapitel' },
  newts: { name: 'Funkmolche', regular: 'Zisch', bonus: 'Klickwert +4 % je Gunst-Stufe, +8 % je Kapitel' },
  whales: { name: 'Summwale', regular: 'Tante Melodie', bonus: 'Gunst aller Gäste +4 % je Gunst-Stufe, +8 % je Kapitel' },
};

export const ferneIngredientsDe = {
  lantern_pollen: 'Laternenpollen',
  glacier_mint: 'Firnminze',
  smoke_vanilla: 'Rauchvanille',
  hum_lavender: 'Summlavendel',
};

export const ferneSignaturesDe = {
  lantern_glow: { name: 'Laternenschein', hint: 'Hell und warm, mit etwas, das im Nebel leuchtet.', blurb: 'Fussel trinkt ihn mit beiden Fühlern über der Tasse.' },
  moth_milk: { name: 'Mottenmilch', hint: 'Grün und warm, Gold aus dem Glas und Licht aus dem Nebel.', blurb: 'Schmeckt nach Wollsocken und Hafenlaternen.' },
  fog_lullaby: { name: 'Nebelwiegenlied', hint: 'Hell und warm, mit Laternenstaub und einer Blüte aus Sternen.', blurb: 'Nach der zweiten Tasse träumt man von Leuchttürmen.' },
  thaw_brew: { name: 'Tauwetter', hint: 'Grün und kochend, mit einem kalten Kraut aus dem Eis.', blurb: 'Tilda sagt, nach hundert Jahren Schlaf ist das genau richtig.' },
  deep_freeze: { name: 'Tiefkühlpunsch', hint: 'Schwarz und kochend, mit Eis vom Kometen und Minze aus dem Firn.', blurb: 'Klingt kalt, ist kochend heiß. Frostbärtierchen lieben Widersprüche.' },
  water_bear: { name: 'Wasserbärenbrühe', hint: 'Grün und kochend, Firnminze und etwas Weiches, Grünes.', blurb: 'Hält warm, auch wenn draußen minus zweihundert Grad sind.' },
  cool_ember: { name: 'Kühle Glut', hint: 'Schwarz und eiskalt, mit einer rauchigen Süße.', blurb: 'Zisch zischt nach dem ersten Schluck vor Erleichterung.' },
  spark_float: { name: 'Funkenschwebe', hint: 'Hell und eiskalt, Rauch und etwas, das wackelt.', blurb: 'Die Geleeperlen glimmen ein bisschen. Das ist normal.' },
  salamander_sip: { name: 'Molchschlückchen', hint: 'Grün und eiskalt, mit Glutpfeffer und rauchiger Vanille.', blurb: 'Scharf und kalt zugleich, wie ein Funke im Schnee.' },
  hum_tea: { name: 'Summtee', hint: 'Hell und warm, mit einer Blüte, die leise brummt.', blurb: 'Wenn man genau hinhört, summt die Tasse mit.' },
  whale_song: { name: 'Walgesang', hint: 'Grün und warm, mit Salz aus dem Stein und summendem Lavendel.', blurb: 'Tante Melodie nennt ihn „das tiefe C“.' },
  slow_tide: { name: 'Langsame Flut', hint: 'Hell und warm, Lavendel und eine kosmische Wolke.', blurb: 'Trinkt sich in genau einer Strophe aus.' },
};

/** Echte Vorbilder der neuen Signaturtees (Herkunftstexte zu src/game/tea.ts). */
export const ferneOriginsDe = {
  lantern_glow: 'Gòng Méi, die „Tributbraue“, ist ein weißer Tee aus Fujian mit kräftigen Blättern und Honignote.',
  moth_milk: 'Lú Shān Yún Wù heißt „Wolken und Nebel vom Lu-Berg“: Grüntee, der in fast ständigem Nebel wächst.',
  fog_lullaby: 'Für Rosen-Weißtee werden getrocknete Rosenknospen unter weißen Tee gemischt. Er duftet schon im Glas.',
  thaw_brew: 'Bancha ist Japans Alltags-Grüntee aus späten, großen Blättern. Er verträgt kochendes Wasser.',
  deep_freeze: 'Russian Caravan erinnert an Tee, der früher monatelang mit Kamelkarawanen durch die Kälte nach Russland reiste.',
  water_bear: 'In Tibet wird Po Cha lange gekocht und mit Butter und Salz geschlagen. Er wärmt im Hochgebirge.',
  cool_ember: 'Kaltauszug aus Ceylon-Schwarztee zieht über Nacht im Kühlschrank und wird dabei mild und süßlich.',
  spark_float: 'Früchte-Perlentee kam nach dem Milchtee auf Taiwan in Mode: Tee, Fruchtsaft und Perlen, alles auf Eis.',
  salamander_sip: 'Gyokuro als Kaltauszug bringt die süße Umami-Seite des beschatteten Grüntees besonders hervor.',
  hum_tea: 'Shòu Méi, „Augenbraue des Alters“, ist ein kräftiger weißer Tee aus späteren Blättern, beliebt als Lavendel-Mischung.',
  whale_song: 'Kombucha heißt in Japan eigentlich Seetangtee: Kombu-Pulver in heißem Wasser, salzig und mild.',
  slow_tide: 'Sakurayu ist japanischer Tee aus salzig eingelegten Kirschblüten. Er wird bei Hochzeiten serviert.',
};

export const ferneStoriesDe: Record<'moths' | 'tardis' | 'newts' | 'whales', StoryChapter[]> = {
  moths: [
    {
      title: 'Das Licht im Nebel',
      lines: [
        'Etwas Flauschiges stößt dreimal gegen die Scheibe, dann flattert es zur Tür herein und landet auf dem Rand der Kanne.',
        '„Entschuldigung“, sagt es. „Deine Kanne ist das wärmste Licht im ganzen Hafen. Da konnte ich nicht anders.“',
        'Es ist eine Motte mit zwei Laternen an den Fühlern. Sie heißt Fussel und hat seit drei Tagen nichts Warmes getrunken.',
      ],
      echo: {},
      choices: [
        { label: '„Setz dich ans Fenster, da ist es hell.“', reply: 'Fussel setzt sich so nah an die Lampe, dass ihre Flügel glühen. Dann trinkt sie ihre Tasse in winzigen Schlucken.' },
        { label: '„Du darfst auf der Kanne sitzen bleiben.“', reply: 'Die Kanne wird rot vor Stolz. Fussel kuschelt sich an den Deckel und schnurrt fast wie eine Katze.' },
      ],
    },
    {
      title: 'Die verlorene Fähre',
      lines: [
        'Draußen ist der Nebel so dicht, dass man die eigene Tasse kaum sieht. Irgendwo hupt eine Fähre, ganz verloren.',
        'Fussel zittert. „Wir Nebelfalter sollten ihr den Weg leuchten. Aber ich habe Angst, mich selbst zu verirren.“',
        'Ihre Laternen flackern unruhig. Am Fenster stehen die Gäste und schauen besorgt hinaus.',
      ],
      echo: {
        'moths:0:0': '„Am Fenster habe ich gelernt, wie weit Licht reicht“, flüstert Fussel. „Weiter, als man denkt.“',
        'moths:0:1': '„Wenn die Kanne für mich leuchtet, finde ich auch zurück“, sagt Fussel leise.',
      },
      choices: [
        { label: '„Wir stellen alle Lampen ins Fenster.“', reply: 'Zusammen mit den Gästen stellt ihr jede Lampe ins Fenster. Der Laden leuchtet wie ein Leuchtturm, und die Fähre legt sicher an.' },
        { label: '„Flieg los, ich halte dir Tee warm.“', reply: 'Fussel atmet tief durch und fliegt in den Nebel. Eine Stunde später kommt sie zurück, mit einer ganzen Fähre im Schlepptau.' },
      ],
    },
    {
      title: 'Das Laternenfest',
      lines: [
        'Heute feiern die Nebelfalter ihr Laternenfest. Tausend kleine Lichter tanzen über dem Hafen.',
        'Fussel trägt eine neue Laterne. „Ich bin jetzt Hafenlicht“, sagt sie stolz. „Wegen dir. Und wegen der Fähre.“',
        '„Aber ein Hafenlicht darf reisen“, fügt sie hinzu. „Wohin du auch fliegst, ich finde dich. Du leuchtest ja.“',
      ],
      echo: {
        'moths:1:0': 'Am Fenster des Ladens hängt seit jener Nacht eine Laterne, die nie ausgeht.',
        'moths:1:1': 'Die Fährleute grüßen Fussel jetzt mit drei kurzen Huptönen.',
      },
      choices: [
        { label: '„Dann komm uns überall besuchen.“', reply: 'Fussel nickt so heftig, dass ihre Laternen klimpern. „Ab jetzt bin ich Wandergast. Das klingt fast so schön wie Hafenlicht.“' },
        { label: '„Eine Tasse für das Hafenlicht.“', reply: 'Ihr stoßt an, und tausend Nebelfalter draußen leuchten im gleichen Moment heller. Fussel kichert. „Die sind neidisch.“' },
      ],
    },
  ],
  tardis: [
    {
      title: 'Aufgetaut',
      lines: [
        'Ein Eisklotz rutscht durch die Tür. Darin sitzt, sehr zufrieden, ein kleines zotteliges Wesen mit acht Stummelbeinen.',
        'Der Klotz knackt, das Wesen streckt sich und gähnt. „Ah. Wach. Ich nehme den heißesten Tee, den du hast.“',
        'Sie heißt Tilda und ist ein Frostbärtierchen. „Wir überstehen alles“, erklärt sie. „Außer kalten Tee.“',
      ],
      echo: {},
      choices: [
        { label: '„Kochend heiß, kommt sofort.“', reply: 'Tilda trinkt den kochenden Tee in einem Zug. Auf ihrem Fell taut der letzte Reif. „Endlich. Hundertzwanzig Jahre habe ich davon geträumt.“' },
        { label: '„Wie lange warst du da drin?“', reply: '„Hundertzwanzig Jahre, schätze ich“, sagt Tilda und zählt an ihren Beinen nach. „Oder hundertzweiundzwanzig. Ich habe zwischendurch geschlafen.“' },
      ],
    },
    {
      title: 'Was habe ich verpasst?',
      lines: [
        'Tilda sitzt mit einem Notizbuch am Tresen. Auf der ersten Seite steht: „Dinge, die neu sind“.',
        '„Ich habe einiges verschlafen“, sagt sie. „Fliegende Kannen? Teehäuser im All? Seit wann trinken Kraken Eistee?“',
        'Sie sieht dich erwartungsvoll an, den Stift im Mund.',
      ],
      echo: {
        'moths:1:0': '„Und dann war da ein Laden, der wie ein Leuchtturm geleuchtet hat. Das habe ich sogar im Eis gesehen.“',
        'tardis:0:1': '„Hundertzweiundzwanzig Jahre“, sagt Tilda. „Ich habe nachgerechnet.“',
      },
      choices: [
        { label: '„Ich erzähle dir alles, von Anfang an.“', reply: 'Ihr redet bis spät in die Nacht. Tildas Notizbuch ist danach voll, und sie braucht ein zweites für die Fragen.' },
        { label: '„Nicht viel. Nur der Tee wurde besser.“', reply: 'Tilda lacht so sehr, dass sie vom Hocker kullert. „Dann hat sich das Aufwachen ja gelohnt.“' },
      ],
    },
    {
      title: 'Der Wecker',
      lines: [
        'Heute ist Tilda still. Sie hält ihre Tasse fest, als wäre sie das Einzige, was sie wach hält.',
        '„Wenn es zu kalt wird, schlafe ich wieder ein“, sagt sie. „Einfach so. Und wenn ich aufwache, sind alle weg.“',
        'Draußen glitzert der Frostring. Es ist sehr schön und sehr kalt.',
      ],
      echo: {
        'tardis:1:0': '„Ich will die Geschichten nicht vergessen, die du mir erzählt hast“, sagt sie.',
        'tardis:1:1': '„Und ich will herausfinden, ob der Tee noch besser wird“, sagt sie mit einem kleinen Lächeln.',
      },
      choices: [
        { label: '„Wenn du aufwachst, steht ein Tee bereit.“', reply: 'Tilda schaut lange in ihre Tasse. Dann nickt sie. „Das ist der beste Wecker, den es gibt.“ Ab jetzt reist sie mit, wohin du auch gehst.' },
        { label: '„Dann kommst du mit uns, wo es warm ist.“', reply: '„Mitkommen?“ Tilda strahlt. „Auf eine Reise? Das schreibe ich in mein Buch der neuen Dinge. Ganz oben.“ Ab jetzt reist sie mit.' },
      ],
    },
  ],
  newts: [
    {
      title: 'Funkenflug',
      lines: [
        'Es riecht plötzlich nach Lagerfeuer. Auf dem Tresen sitzt ein kleiner orangeroter Molch, und der Tresen raucht ein bisschen.',
        '„Tschuldigung!“, ruft der Molch und hüpft auf einen Untersetzer. „Ich bin Zisch. Ich bin immer etwas zu heiß. Habt ihr Eistee?“',
        'Von seinem Schwanz springen kleine Funken in alle Richtungen.',
      ],
      echo: {},
      choices: [
        { label: '„Eistee mit extra viel Eis.“', reply: 'Zisch taucht den Kopf halb ins Glas. Es zischt laut, und eine kleine Dampfwolke steigt auf. „Ahhh. Genau so.“' },
        { label: '„Setz dich auf die Steinplatte.“', reply: 'Zisch macht es sich auf der Steinplatte gemütlich. Sie wird warm, und die Kanne rückt neugierig näher.' },
      ],
    },
    {
      title: 'Kalte Füße',
      lines: [
        'Zisch blättert in einem Bilderbuch über den Frostring. Auf jeder Seite ist Schnee.',
        '„Ich will einmal Schnee anfassen“, seufzt er. „Aber jeder Schnee schmilzt, sobald ich komme. Er mag mich nicht.“',
        'Ein Funke fällt auf das Buch. Zisch pustet ihn schnell aus.',
      ],
      echo: {
        'tardis:2:1': '„Tilda hat gesagt, im Frostring ist es so kalt, dass sogar Funken frieren. Stimmt das?“',
        'newts:0:0': '„Wenn Eistee mich kühlt, vielleicht kühlt Schnee mich auch?“',
      },
      choices: [
        { label: '„Wir machen dir Schnee aus Kometeneis.“', reply: 'Mit dem Kometeneis aus der Küche baut ihr einen winzigen Schneemann. Er hält ganze drei Sekunden. Zisch weint vor Glück, und es dampft.' },
        { label: '„Schnee mag dich. Er wird nur zu Tee.“', reply: 'Zisch denkt lange nach. „Dann ist jeder Tee ein bisschen Schnee, der mich mochte?“ Er trinkt sehr andächtig.' },
      ],
    },
    {
      title: 'Feuerwerk',
      lines: [
        'Zisch hat einen Plan. Er zeigt dir eine Zeichnung: ein riesiges Feuerwerk über dem Teehaus.',
        '„Die Funken, die ich immer verliere“, sagt er, „ich habe sie gesammelt. Ein ganzes Glas voll. Für dich.“',
        'Das Glas glüht in allen Farben. Die anderen Gäste halten respektvoll Abstand.',
      ],
      echo: {
        'newts:1:0': 'Neben dem Glas steht der winzige Schneemann von damals. Zisch hat ihn eingefroren, irgendwie.',
        'newts:1:1': '„Und ein paar Funken schmecken nach Schnee“, sagt Zisch. „Die habe ich ganz oben hingetan.“',
      },
      choices: [
        { label: '„Lass es heute Nacht steigen.“', reply: 'Um Mitternacht zündet Zisch das Glas. Der Himmel über der Glutstation blüht in Gold, Grün und Pink. „Für meinen Lieblingsladen“, flüstert er. Ab jetzt kommt er überall mit.' },
        { label: '„Behalte ein paar für unterwegs.“', reply: 'Zisch steckt drei Funken in seine Tasche. „Für jede Reise einen“, sagt er. „Ich komme nämlich mit.“' },
      ],
    },
  ],
  whales: [
    {
      title: 'Das Summen',
      lines: [
        'Die Tassen auf dem Regal fangen an zu klirren. Ganz leise, ganz gleichmäßig, wie ein tiefer Ton.',
        'Vor dem Fenster schwebt ein Wal, nicht größer als ein Sofa, und summt. Dann quetscht sie sich vorsichtig durch die Tür.',
        '„Verzeihung, mein Kind“, sagt sie. „Ich bin Tante Melodie. Wenn es mir gut geht, summe ich. Hier geht es mir sehr gut.“',
      ],
      echo: {},
      choices: [
        { label: '„Summ ruhig weiter.“', reply: 'Tante Melodie summt, und nach und nach summen alle Gäste mit. Sogar die Kanne brummt einen Ton tiefer.' },
        { label: '„Was summst du da?“', reply: '„Ein altes Lied aus der Stillen Bahn“, sagt sie. „Meine Mutter hat es gesungen. Den Anfang kenne ich noch.“' },
      ],
    },
    {
      title: 'Das verlorene Lied',
      lines: [
        'Tante Melodie summt dieselben vier Töne. Immer wieder. Dann bricht sie ab und seufzt.',
        '„Ich habe das Ende vergessen“, sagt sie. „Das Lied meiner Mutter. Es hatte ein Ende, das alle zum Lächeln brachte.“',
        'Eine Träne, groß wie eine Tasse, rollt ihre Wange herunter. Du fängst sie mit einer Untertasse auf.',
      ],
      echo: {
        'whales:0:1': '„Weißt du noch, als du mich nach dem Lied gefragt hast? Seitdem lässt es mich nicht los.“',
        'moths:2:0': '„Fussel sagt, wer sich verirrt, findet mit Licht zurück. Vielleicht gilt das auch für Lieder.“',
      },
      choices: [
        { label: '„Wir erfinden ein neues Ende.“', reply: 'Gemeinsam mit den Gästen probiert ihr Töne aus. Keiner ist richtig, aber alle sind schön. Tante Melodie lacht unter Tränen.' },
        { label: '„Vielleicht kommt es von allein zurück.“', reply: 'Tante Melodie nickt langsam. „Lieder sind wie Wale“, sagt sie. „Sie tauchen auf, wenn man nicht hinsieht.“' },
      ],
    },
    {
      title: 'Das Lied für alle',
      lines: [
        'Mitten am Nachmittag wird es still im Laden. Tante Melodie hat die Augen geschlossen.',
        'Dann singt sie. Die vier Töne, und dann noch einen, und noch einen. Das Ende ist da. Es klingt wie Tee, der eingegossen wird.',
        '„Es war die ganze Zeit hier“, sagt sie leise. „In diesem Geräusch. Meine Mutter hat beim Singen immer Tee gekocht.“',
      ],
      echo: {
        'whales:1:0': 'Ein paar der ausgedachten Töne hat sie mit eingebaut. „Das Lied ist jetzt ein bisschen von uns allen“, sagt sie.',
        'whales:1:1': '„Du hattest recht“, sagt sie. „Es ist einfach aufgetaucht.“',
      },
      choices: [
        { label: '„Sing es bei uns, wo immer wir sind.“', reply: '„Das werde ich“, sagt Tante Melodie. „Eine Tante reist mit ihrer Familie.“ Ab jetzt summt sie in jedem Sektor.' },
        { label: '„Bring es mir bei.“', reply: 'Sie bringt es dir bei, Ton für Ton. Seitdem summst du es beim Eingießen. Tante Melodie reist ab jetzt mit, um aufzupassen, dass du es richtig machst.' },
      ],
    },
  ],
};

export const ferneQuestsDe: Record<string, QuestText & { goalCalm?: string }> = {
  moths1: {
    title: 'Lichter für den Hafen',
    goal: 'Fange {n} Sternschnuppen.',
    ask: [fu('Sternschnuppen leuchten so schön. Wenn du ein paar fängst, kann ich ihr Licht in meine Laternen füllen.')],
    thanks: [fu('Danke! Jetzt leuchten meine Fühler wie zwei kleine Monde.'), nar('Fussel dreht eine Runde unter der Decke und malt Lichtkringel an die Wand.')],
  },
  moths2: {
    title: 'Kekse für die Fähre',
    goal: 'Backe {n} Kekse in der Keksbäckerei.',
    ask: [fu('Die Fährleute sind immer so durchgefroren. Backst du ihnen etwas? Ich bringe es hin, versprochen.')],
    thanks: [fu('Die Fährleute haben dreimal gehupt. Das heißt bei denen „Danke“. Und „mehr bitte“.')],
  },
  tardis1: {
    title: 'Fische, die es früher nicht gab',
    goal: 'Fange {n} Fische beim Sternenangeln.',
    ask: [ti('Zu meiner Zeit gab es im Fluss nur drei Fische. Alle hießen Gerd. Zeig mir, was es heute gibt.')],
    thanks: [ti('Erstaunlich. Ein Fisch aus Tee! Ich schreibe ihn in mein Buch der neuen Dinge.')],
  },
  tardis2: {
    title: 'Tilda will kosten',
    goal: 'Erledige {n} Bestellungen von Tilda.',
    ask: [ti('Ich habe hundertzwanzig Jahre Tee nachzuholen. Ich bestelle jetzt einfach. Mehrmals.')],
    thanks: [ti('Hervorragend. Ich bin jetzt bei etwa neunzehn Jahren nachgeholtem Tee. Weiter so.')],
  },
  newts1: {
    title: 'Viel zu tun',
    goal: 'Erledige {n} beliebige Bestellungen.',
    ask: [zi('Ich will helfen! Ich trage Tassen! Aber erst, wenn die Gäste bestellen. Dann renne ich ganz schnell.')],
    thanks: [zi('Ich habe nur eine Tasse angesengt! Das ist Rekord!')],
  },
  newts2: {
    title: 'Funken gegen Piraten',
    goal: 'Gewinne {n}-mal in der Piratenabwehr.',
    goalCalm: 'Fange {n} Sternschnuppe, solange draußen Ruhe ist.',
    ask: [zi('Diese Piraten! Wenn sie kommen, werfe ich Funken. Aber nur, wenn du die Abwehr steuerst. Ich ziele nicht so gut.')],
    thanks: [zi('Sie sind weg! Ich habe einen Funken geworfen, und er hat ein Segel getroffen. Absichtlich. Fast.')],
  },
  whales1: {
    title: 'Fische zum Mitsummen',
    goal: 'Fange {n} Fische beim Sternenangeln.',
    ask: [me('Die Fische im Sternenfluss singen nicht. Ich möchte herausfinden, warum. Bringst du mir ein paar zum Zuhören?')],
    thanks: [me('Sie singen doch. Nur sehr, sehr leise. Ich habe ihnen ein Lied beigebracht. Sie üben noch.')],
  },
  whales2: {
    title: 'Sterne als Noten',
    goal: 'Fange {n} Sternschnuppen.',
    ask: [me('Jede Sternschnuppe ist eine Note, mein Kind. Fang mir ein paar, dann schreibe ich ein Lied daraus.')],
    thanks: [me('Hör mal.'), nar('Tante Melodie summt vier neue Töne. Sie klingen genau wie fallende Sterne.')],
  },
};

export const ferneChatsDe: Record<'moths' | 'tardis' | 'newts' | 'whales', ChatText[]> = {
  moths: [
    { line: 'Ich fliege immer zur hellsten Lampe. Heute war das dein Lächeln.', choices: [{ label: '„Das ist süß.“', reply: 'Und ein bisschen gefährlich. Ich bin gegen das Regal geflogen.' }, { label: '„Pass auf die Kanne auf.“', reply: 'Die Kanne und ich sind Freunde. Sie wird nur warm, nicht heiß.' }] },
    { line: 'Weißt du, warum Motten so flauschig sind? Damit der Nebel nicht kitzelt.', choices: [{ label: '„Kitzelt er sonst?“', reply: 'Furchtbar. Man muss beim Fliegen kichern und verfliegt sich.' }, { label: '„Ich dachte, für die Optik.“', reply: 'Das auch. Ich bin sehr stolz auf meinen Pelzkragen.' }] },
    { line: 'Im Nebelhafen sagt man: Wer eine Laterne verschenkt, findet immer heim.', choices: [{ label: '„Dann schenk ich dir eine.“', reply: 'Oh! Dann finde ich ja doppelt heim. Hierher und nach Hause.' }, { label: '„Schöner Spruch.“', reply: 'Meine Oma hat ihn auf jede Laterne gestickt. Es sind sehr viele Laternen.' }] },
  ],
  tardis: [
    { line: 'Ich habe heute etwas Neues gelernt: Es gibt jetzt Kekse mit Schokolade drin. Unglaublich.', choices: [{ label: '„Die gibt es schon lange.“', reply: 'Nicht in meiner Welt. Meine Welt war hundertzwanzig Jahre Eis.' }, { label: '„Willst du einen?“', reply: 'Zwei. Für jedes Jahrhundert einen.' }] },
    { line: 'Wir Frostbärtierchen können sogar im leeren Weltall überleben. Aber nicht ohne Gesellschaft.', choices: [{ label: '„Dann bleib bei uns.“', reply: 'Das habe ich vor. Ihr seid sehr gute Gesellschaft. Und warm.' }, { label: '„Wirklich im Weltall?“', reply: 'Ganz kurz. Es war langweilig. Kein Tee.' }] },
    { line: 'Mein Notizbuch ist fast voll. Seite eins: „Tee“. Seite zwei bis hundert: „Mehr Tee“.', choices: [{ label: '„Sehr gründlich.“', reply: 'Ein Frostbärtierchen ist immer gründlich. Wir haben ja Zeit.' }, { label: '„Und Seite hunderteins?“', reply: '„Freunde“. Mit drei Ausrufezeichen.' }] },
  ],
  newts: [
    { line: 'Heute habe ich nur zwei Sachen angezündet. Eine davon absichtlich.', choices: [{ label: '„Welche absichtlich?“', reply: 'Die Kerze auf dem Tresen. Die andere war … auch die Kerze. Zweimal.' }, { label: '„Ich bin stolz auf dich.“', reply: 'Wirklich? Dann zünde ich heute nichts mehr an. Fast.' }] },
    { line: 'In der Glutstation sind alle so heiß wie ich. Hier bin ich der Einzige. Das ist neu.', choices: [{ label: '„Du bist etwas Besonderes.“', reply: 'Ein besonderer Funke. Das gefällt mir.' }, { label: '„Vermisst du zu Hause?“', reply: 'Ein bisschen. Aber hier gibt es Eistee. Zu Hause verdampft der sofort.' }] },
    { line: 'Wenn ich lache, sprühen Funken. Erzähl mir also lieber keinen Witz.', choices: [{ label: '„Was ist orange und zischt?“', reply: 'Hahaha! Oh nein. Tut mir leid, Tischdecke.' }, { label: '„Versprochen.“', reply: 'Danke. Die Tischdecke dankt dir auch.' }] },
  ],
  whales: [
    { line: 'In der Stillen Bahn hört man jedes Geräusch über Meilen. Deshalb flüstern wir dort alle.', choices: [{ label: '„Hier darfst du laut sein.“', reply: 'Lieber nicht, mein Kind. Ein lauter Wal und deine Tassen, das geht nicht gut.' }, { label: '„Klingt friedlich.“', reply: 'Sehr. Aber manchmal sehnt man sich nach einem klirrenden Löffel.' }] },
    { line: 'Ich war als Kalb einmal so groß wie eine Teetasse. Das ist lange her.', choices: [{ label: '„Wie groß wirst du noch?“', reply: 'Hoffentlich nicht größer als deine Tür. Das wäre unpraktisch.' }, { label: '„Hast du ein Foto?“', reply: 'Nur ein Lied. Wale machen Lieder statt Fotos.' }] },
    { line: 'Dein Tee schmeckt wie ein langer, ruhiger Ton. Das ist bei uns das höchste Lob.', choices: [{ label: '„Danke, Tante Melodie.“', reply: 'Du darfst auch einfach Tante sagen. Alle meine Lieblinge dürfen das.' }, { label: '„Und ein kurzer Ton?“', reply: 'Das ist Kaffee. Wir reden nicht darüber.' }] },
  ],
};

export const ferneGiftsDe = {
  cocoon: { name: 'Seidenkokon', desc: 'Fussel hat ihn als Kind bewohnt. Er ist innen so weich wie eine Wolke.' },
  mothlamp: { name: 'Hafenlaterne', desc: 'Eine echte Laterne der Nebelfalter. Sie geht nie ganz aus, auch nicht tagsüber.' },
  fogbell: { name: 'Nebelglocke', desc: 'Klingt hell genug, um durch jeden Nebel zu kommen. Bitte nicht im Laden läuten.' },
  thawcube: { name: 'Taueiswürfel', desc: 'Ein Stück aus Tildas Eisklotz. Es schmilzt nie, aber es tropft ein bisschen.' },
  hotbottle: { name: 'Wärmflasche', desc: 'Mit acht Beinen-Bezug. Tilda hat sie selbst gestrickt, sehr gründlich.' },
  alarmclock: { name: 'Teewecker', desc: 'Klingelt nicht, sondern pfeift wie eine Kanne. Damit Tilda nie wieder zu lange schläft.' },
  sparkler: { name: 'Wunderkerze', desc: 'Zischs allererster Funke, in Glas gefasst. Sprüht, wenn jemand lacht.' },
  glassflake: { name: 'Gläserne Schneeflocke', desc: 'Schnee, der nicht schmilzt. Zisch fasst sie jeden Tag einmal an.' },
  firework: { name: 'Funkenglas', desc: 'Ein Rest vom großen Feuerwerk. Er glimmt in allen Farben.' },
  musicbox: { name: 'Spieluhr', desc: 'Spielt die ersten vier Töne von Tante Melodies Lied. Dann wartet sie.' },
  tuningfork: { name: 'Stimmgabel', desc: 'Schlägt man sie an, summen alle Tassen im Laden mit.' },
  songshell: { name: 'Liedmuschel', desc: 'Hält man sie ans Ohr, hört man das ganze Lied. Mit Ende.' },
};

export const fernePhotosDe = {
  arrive_moths: 'Fussel landet auf der Kanne',
  arrive_tardis: 'Tilda taut auf',
  arrive_newts: 'Zisch zündet den Tresen an',
  arrive_whales: 'Tante Melodie passt durch die Tür',
};

export const ferneAchievementsDe = {
  farGuest: { name: 'Ferne Gäste', desc: 'Triff deinen ersten Sektorgast.' },
  farFriends: { name: 'Freunde überall', desc: 'Befreunde dich mit allen vier Sektorgästen.' },
  trioPot: { name: 'Zu dritt', desc: 'Bekomme die Dreierkanne geschenkt.' },
  master1: { name: 'Meisterlich', desc: 'Entdecke ein Meisterrezept.' },
  masterAll: { name: 'Großmeisterin des Tees', desc: 'Entdecke alle Meisterrezepte.' },
  pairs4: { name: 'Gute Gesellschaft', desc: 'Entdecke 4 Lieblingspaare.' },
  pairsAll: { name: 'Für jeden Tee ein Keks', desc: 'Entdecke alle Lieblingspaare.' },
  passFull: { name: 'Weitgereist', desc: 'Sammle alle Stempel im Reisepass.' },
};

export const ferneDe = {
  farFrom: 'Sektorgast aus {sector}',
  wanderer: 'Wandergast',
  wandererHint: 'Befreundet: kommt jetzt in jeden Sektor, die Zutat {ing} gibt es überall.',
  arrivalFar: '{name} aus {sector}!',
  arrivalFarSub: 'Ein Sektorgast, den es nur hier gibt. Bringt {ing} mit.',
  rumorsTitle: 'Gerüchte aus der Ferne',
  rumorsIntro: 'In manchen Sektoren leben Gäste, die es nirgends sonst gibt. Je bekannter dein Laden wird, desto weiter spricht er sich herum.',
  rumorFar: 'Man hört Gerüchte aus {sector}. Ab {marks} Reisemarken spricht sich der Laden bis dorthin herum.',
  rumorNear: 'In {sector} wartet jemand auf dich. Reise hin, und verdiene dort 50 Mio.',
  rumorMet: 'Schon getroffen. Drei Kapitel bis zur Freundschaft (gelesen: {n}/3).',
  rumorFriend: 'Befreundet. Kommt jetzt überall mit.',
  trioTitle: 'Die Dreierkanne',
  trioText: '{name} schenkt dir eine Kanne mit drei Tüllen. „Bei uns trinkt man zu dritt“, heißt es. Ab jetzt passen drei Zutaten in jedes Rezept, auch auf künftigen Reisen.',
  trioMore: 'Im Rezeptbuch liegen jetzt zwei Rätselzettel für Meisterrezepte.',
  masterTitle: 'Meisterrezepte',
  masterIntro: 'Versteckte Rezepte mit genau drei Zutaten. Auf der Tageskarte wirken sie zusätzlich zur Passung.',
  masterLocked: 'Noch kein Rätselzettel. {how}',
  masterHow: {
    trio: 'Kommt mit der Dreierkanne.',
    'friend:moths': 'Fussel hat ihn, wenn ihr befreundet seid.',
    'friend:tardis': 'Tilda hat ihn, wenn ihr befreundet seid.',
    'friend:newts': 'Zisch hat ihn, wenn ihr befreundet seid.',
    'friend:whales': 'Tante Melodie hat ihn, wenn ihr befreundet seid.',
    stamps6: 'Liegt dem Reisepass bei 6 Stempeln bei.',
    friends4: 'Kommt, wenn alle vier Sektorgäste befreundet sind.',
  },
  masterNeedsTrio: 'Braucht die Dreierkanne.',
  masterOn: 'Steht auf der Karte',
  masterFound: 'Meisterrezept entdeckt!',
  masterNote: 'Neuer Rätselzettel im Rezeptbuch.',
  masters: {
    spark_rain: { name: 'Funkenregen', effect: 'Klickwert ×2', riddle: '„Dreimal Vexari, sprudelnd heiß, auf schwarzem Grund.“', blurb: 'Jeder Schluck knistert wie ein Funke.' },
    guest_breeze: { name: 'Gästebrise', effect: 'Gunst aller Gäste ×1,5', riddle: '„Das Erste, was die Crew je mitbrachte. Alles davon, warm und hell.“', blurb: 'Riecht nach dem allerersten Tag im Laden.' },
    comet_tail: { name: 'Kometenschweif', effect: 'Sternschnuppen 30 % häufiger', riddle: '„Fussels Licht, ein Stück Komet und eine Blüte aus Sternen. Heiß und hell.“', blurb: 'Hinterlässt einen glitzernden Streifen in der Tasse.' },
    cozy_hour: { name: 'Stille Stunde', effect: 'Abwesenheitsertrag ×1,3', riddle: '„Tildas Kraut, Zucker vom Mond und Honig aus der Tiefe. Grün und kochend.“', blurb: 'Für Stunden, in denen der Laden allein zurechtkommt.' },
    golden_pour: { name: 'Goldener Aufguss', effect: 'Bestellungen bringen doppelt so viel', riddle: '„Zischs rauchige Süße, süßes Licht und Honig aus dem Stein. Grün und heiß.“', blurb: 'Gäste geben dafür besonders gern Trinkgeld.' },
    critics_darling: { name: 'Kritikerliebling', effect: 'Monsieur Infusé kommt doppelt so oft', riddle: '„Das Summen von Tante Melodie, eine kosmische Wolke und etwas, das wackelt. Hell und eiskalt.“', blurb: 'Monsieur Infusé riecht ihn angeblich durch drei Sektoren.' },
    starleaf: { name: 'Sternenblatt', effect: 'Produktion ×1,15', riddle: '„Polarlicht, Salz aus der Geode und Minze aus dem Firn. Schwarz und heiß.“', blurb: 'Die Blätter leuchten nach, wenn die Tasse leer ist.' },
    grand_blend: { name: 'Großer Teehaus-Blend', effect: 'Beim Aufbruch 10 % mehr Reisemarken', riddle: '„Ein Licht aus dem Nebel, ein Funke aus der Glut, ein Lied aus der Stille. Hell und warm.“', blurb: 'Der Abschiedstee vor jeder großen Reise.' },
  },
  pairsTitle: 'Lieblingspaare',
  pairsIntro: 'Manche Tees haben einen Lieblingskeks. Stell beide zusammen auf einen Platz der Tageskarte (die Keksdose darf nicht leer sein). Ein entdecktes Paar verdoppelt den Keksbonus seines Platzes.',
  pairUnknown: 'Ein Tee der {species} mit {dough}',
  pairFound: 'Lieblingspaar entdeckt!',
  pairs: {
    sunday: { name: 'Sonntagsbesuch', desc: 'Honig-Weißer mit Butterkeks. Wie bei Oma, nur im All.' },
    breakfast: { name: 'Stationsfrühstück', desc: 'Stationsklassiker mit Zimtkeks. Ada isst den Keks zuerst.' },
    fresh_comet: { name: 'Frischer Komet', desc: 'Kometen-Klar mit Zitronenkeks. Prickelt bis in die Zehen.' },
    fireside: { name: 'Kaminabend', desc: 'Vexari-Feuerkessel mit Schokokeks. Z’ix verhandelt dabei nie.' },
    moss_path: { name: 'Moosweg', desc: 'Moos-Latte mit Matchakeks. Opa Gneis braucht dafür einen Nachmittag.' },
    deep_chat: { name: 'Tiefseeplausch', desc: 'Tiefenströmung mit Zimtkeks. Ink schreibt danach immer ein Gedicht.' },
    lantern_magic: { name: 'Laternenzauber', desc: 'Laternenschein mit Butterkeks. Fussel tunkt mit beiden Fühlern.' },
    whale_song: { name: 'Walgesang am Abend', desc: 'Summtee mit Zitronenkeks. Tante Melodie summt eine Strophe pro Bissen.' },
  },
  passTitle: 'Reisepass',
  passIntro: 'Drei Stempel pro Sektor, alle ohne Zeitlimit. Sie zählen nur, solange der Laden im jeweiligen Sektor steht. Drei Stempel ergeben einen Sektorschatz, der danach überall gilt.',
  passHere: 'Hier gerade verdienbar',
  passStamp: 'Neuer Stempel im Reisepass!',
  passTreasure: 'Sektorschatz',
  stamps: {
    home_regulars: '6 Stammgäste der Station auf Gunst-Stufe 3',
    home_masters: '3 Meisterrezepte gleichzeitig auf der Karte',
    home_kettles: '200 Wasserkocher',
    nebula_gardens: '150 Kräutergärten',
    nebula_greenhouse: 'Gewächshaus auf höchster Stufe',
    nebula_sigs: 'Alle 3 Rezepte der Nebelfalter entdeckt',
    frost_wells: '100 Eisbrunnen',
    frost_orders: '25 Bestellungen erledigt',
    frost_sigs: 'Alle 3 Rezepte der Frostbärtierchen entdeckt',
    ember_clicks: '5.000-mal auf die Kanne getippt',
    ember_stars: '20 Sternschnuppen gefangen',
    ember_sigs: 'Alle 3 Rezepte der Funkmolche entdeckt',
    quiet_away: '1 Stunde Abwesenheit eingesammelt',
    quiet_cellar: 'Einen Tee aus dem Teekeller verkostet',
    quiet_sigs: 'Alle 3 Rezepte der Summwale entdeckt',
  },
  treasures: {
    home: 'Produktion +10 %',
    nebula: 'Kräutergärten +50 %',
    frost: 'Eisbrunnen +50 %',
    ember: 'Klickwert +30 %',
    quiet: 'Abwesenheitsertrag +25 %',
  },
  pageMasters: 'Meisterrezepte',
  pagePairs: 'Lieblingspaare',
  pageSigs: 'Signaturen',
  noteToast: 'Rätselzettel: {name}',
  trioToast: 'Die Dreierkanne: jetzt drei Zutaten pro Rezept!',
  stampToast: 'Stempel: {name}',
  pairToast: 'Lieblingspaar: {name}',
  masterToast: 'Meisterrezept: {name} ({effect})',
  blendMarks: 'Großer Teehaus-Blend: +{n} Marken',
};
