// Geschichten der Stammgäste (Deutsch). Jedes Kapitel endet mit zwei Antworten.
// `echo`: Zeilen, die nur erscheinen, wenn früher eine bestimmte Antwort gewählt wurde
// (Schlüssel „spezies:kapitel:antwort“). So greifen die Geschichten ineinander.
import type { SpeciesId } from '../game/data';
import { ferneStoriesDe } from './ferne.de';

export interface StoryChoice { label: string; reply: string }
export interface StoryChapter { title: string; lines: string[]; echo: Record<string, string>; choices: StoryChoice[] }
export interface Finale { title: string; intro: string; echo: Record<string, string>; outro: string }

export const storiesDe: Record<SpeciesId, StoryChapter[]> = {
  ...ferneStoriesDe,
  crew: [
    {
      title: 'Die letzte Schicht',
      lines: [
        'Ada stellt die Tasse ab und seufzt zufrieden.',
        '„Dreißig Jahre leite ich diese Station. Morgen sollte eigentlich meine letzte Schicht sein.“',
        'Sie schaut aus dem Bullauge. „Aber wer kümmert sich dann um den besten Tee am Rand der Galaxie?“',
      ],
      echo: {},
      choices: [
        { label: '„Bleib doch noch ein bisschen.“', reply: 'Ada lacht leise. „Ein paar Schichten mehr. Aber nur, weil der Tee so gut ist.“' },
        { label: '„Du hast dir die Ruhe verdient.“', reply: '„Vielleicht.“ Sie lehnt sich zurück. „Aber Ruhe schmeckt mit Tee einfach besser.“' },
      ],
    },
    {
      title: 'Ein Brief von früher',
      lines: [
        'Ada zeigt dir einen zerknitterten Brief.',
        '„Den hat mir der erste Besitzer dieses Ladens geschrieben. Alle nannten ihn nur Opa Oolong.“',
        '„Er schreibt: Eines Tages sitzen hier Gäste von überall her. Dann feiert ein Sternenfest, so wie früher.“',
        'Sie lächelt in die bunte Runde am Tresen. „Ich glaube, dieser Tag ist nicht mehr weit.“',
      ],
      echo: {
        'crew:0:0': '„Du hast gesagt, ich soll bleiben. Ich bin froh, dass ich auf dich gehört habe.“',
        'crew:0:1': '„Du meintest, ich hätte Ruhe verdient. Hier am Tresen habe ich sie gefunden.“',
      },
      choices: [
        { label: '„Lass uns das Sternenfest feiern!“', reply: 'Ada strahlt. „Dann brauchen wir Gäste von überall. Und Laternen. Ganz viele Laternen.“' },
        { label: '„Erzähl mir mehr über Opa Oolong.“', reply: '„Er hat die erste Kanne selbst getöpfert, mit einem Gesicht drauf. Deine sieht ihr ziemlich ähnlich.“' },
      ],
    },
    {
      title: 'Die Einladungen',
      lines: [
        'Auf dem Tresen stapeln sich handgeschriebene Karten. Ada leckt gerade den letzten Umschlag an.',
        '„Einladungen zum Sternenfest. Eine für jede Spezies, die je hier Tee getrunken hat.“',
        'Sie hält inne. „Bleibt nur die Frage, wie groß das Fest werden soll.“',
      ],
      echo: {
        'crew:1:0': '„Du wolltest feiern, also feiern wir. Ich habe schon dreihundert Laternen bestellt.“',
        'crew:1:1': '„Opa Oolong hätte gewollt, dass wir das Fest wieder aufleben lassen. Ich spüre das.“',
        'vexari:1:0': '„Z’ix hat erzählt, dass du ihr helfen wolltest. Das spricht sich herum, weißt du?“',
        'glorbs:1:0': '„Und Blubbs Mama kommt auch! Ich habe ihr eine wasserfeste Karte geschickt.“',
      },
      choices: [
        { label: '„Lade alle ein. Wirklich alle.“', reply: '„Alle!“ Ada lacht und greift nach dem nächsten Stapel Karten. „Das wird laut. Und wunderbar.“' },
        { label: '„Lieber klein und gemütlich.“', reply: '„Klein und gemütlich“, wiederholt sie zufrieden. „Wie ein Abend mit guten Freunden.“' },
      ],
    },
  ],
  glorbs: [
    {
      title: 'Bläschen',
      lines: [
        'Blubb wackelt nervös auf dem Hocker.',
        '„Ich bin zum ersten Mal so weit weg von zu Hause“, gluckert er.',
        '„Aber hier riecht es ein bisschen nach Mondzucker. Das ist gut.“',
      ],
      echo: {},
      choices: [
        { label: '„Hier bist du auch zu Hause.“', reply: 'Blubb wird ein bisschen rosa. „Zu Hause … mit Tee. Das gefällt mir.“' },
        { label: '„Erzähl mir von deinem Planeten.“', reply: '„Alles ist dort weich und kühl. Und es regnet Gelee, wenn Feiertag ist!“' },
      ],
    },
    {
      title: 'Eine Postkarte',
      lines: [
        'Blubb hat eine Postkarte mitgebracht. Sie ist ein wenig feucht.',
        '„Von meiner Mama! Sie fragt, ob ich auch genug esse.“',
        'Er nimmt die Tasse in sich auf, bis sie ganz verschwunden ist. „Jetzt schon.“',
      ],
      echo: {
        'glorbs:0:0': '„Ich habe ihr geschrieben, dass ich hier ein zweites Zuhause habe. Sie hat drei Ausrufezeichen zurückgeschickt.“',
        'glorbs:0:1': '„Ich habe ihr erzählt, dass du nach dem Geleeregen gefragt hast. Sie fand das sehr höflich.“',
        'crew:1:0': '„Kapitänin Ada sagt, es gibt bald ein Sternenfest. Stimmt das?“',
      },
      choices: [
        { label: '„Lad deine Mama doch zum Fest ein!“', reply: 'Blubb blubbert vor Aufregung. „Wirklich? Sie hat noch nie die Station gesehen!“' },
        { label: '„Schreib ihr, dass es dir gut geht.“', reply: '„Mach ich. Und ich male dich mit drauf. Mit Kanne.“' },
      ],
    },
    {
      title: 'Besuch aus der Tiefe',
      lines: [
        'Heute sitzt Blubb nicht allein. Neben ihm wabert ein größerer, sehr stolzer Glorb.',
        '„Das ist meine Mama“, flüstert er. „Sie probiert gerade alles.“',
        'Mama Glorb nimmt einen Schluck und schließt die Augen. „Schmeckt fast wie Geleeregen.“',
      ],
      echo: {
        'glorbs:1:0': '„Danke, dass du sie eingeladen hast“, gluckert Blubb. „Sie bleibt bis nach dem Fest.“',
        'glorbs:1:1': '„Sie hat die Postkarte mit dir drauf gesehen und ist sofort losgeflogen“, gluckert Blubb.',
        'squids:0:0': '„Sie hat sogar das Gedicht von Ink an der Wand gelesen. Dreimal.“',
      },
      choices: [
        { label: '„Ich zeige ihr unser Glorb-Gelee.“', reply: 'Mama Glorb nimmt das Rezept in sich auf. „Das bringe ich allen zu Hause bei!“' },
        { label: '„Kommt, ich zeige euch den Garten.“', reply: 'Zwischen den Beeten wackeln beide glücklich hin und her. Eine Mondlilie verneigt sich.' },
      ],
    },
  ],
  vexari: [
    {
      title: 'Vier Hände, vier Geschäfte',
      lines: [
        'Z’ix zählt Münzen mit zwei Händen, trinkt mit der dritten und winkt mit der vierten.',
        '„Netter Laden. Wirklich netter Laden. Wäre doch schade, wenn er nicht gut liefe, hm?“',
        'Dann lacht sie. „Nur ein Scherz. Ich bin zum Kaufen hier, nicht zum Drohen.“',
      ],
      echo: {},
      choices: [
        { label: '„Netter Versuch.“', reply: 'Z’ix grinst mit allen Zähnen. „Du gefällst mir. Mit dir kann man Geschäfte machen.“' },
        { label: '„Hier wird nicht gedroht, hier wird getrunken.“', reply: '„Fair.“ Sie hebt drei Hände. „Dann trinke ich. Und zahle sogar.“' },
      ],
    },
    {
      title: 'Kleingedrucktes',
      lines: [
        'Z’ix ist heute leiser. Ihre Fühler hängen.',
        '„Sagen wir, ich schulde jemandem etwas. Eine Lieferung Geodensalz, seit ziemlich langer Zeit.“',
        'Sie schiebt dir die leere Tasse hin. „Noch einen. Aber diesmal etwas Beruhigendes.“',
      ],
      echo: {
        'vexari:0:0': '„Du hast mich durchschaut, also sage ich dir die Wahrheit.“',
        'vexari:0:1': '„Du hast gesagt, hier wird getrunken. Also trinke ich, statt zu reden. Meistens.“',
      },
      choices: [
        { label: '„Kann ich dir helfen?“', reply: 'Z’ix blinzelt überrascht mit allen vier Augen. „Niemand bietet einer Vexari einfach so Hilfe an.“' },
        { label: '„Wem schuldest du denn etwas?“', reply: '„Einem Stein. Einem sehr alten, sehr geduldigen Stein. Du wirst ihn noch kennenlernen.“' },
      ],
    },
    {
      title: 'Die Schuld',
      lines: [
        'Z’ix sitzt kerzengerade. Drei Plätze weiter schiebt sich Opa Gneis millimeterweise an den Tresen.',
        '„Er ist da“, zischt sie. „Seit vierhundert Jahren warte ich darauf, dass er die Lieferung vergisst.“',
        '„Er vergisst nie etwas. Steine vergessen nicht.“',
      ],
      echo: {
        'vexari:1:0': '„Du wolltest helfen. Jetzt wäre ein guter Moment.“',
        'pebbles:1:1': '„Er hat dir also von mir erzählt? Dann weißt du ja Bescheid.“',
      },
      choices: [
        { label: '„Bezahle ihn mit Tee statt mit Salz.“', reply: 'Z’ix stellt Opa Gneis eine dampfende Kanne hin. Nach einer langen Pause knirscht er: „Angenommen.“' },
        { label: '„Sag ihm einfach die Wahrheit.“', reply: 'Z’ix redet zum ersten Mal ohne Verkaufstrick. Opa Gneis nickt so langsam, dass es fast eine Minute dauert.' },
      ],
    },
  ],
  lumids: [
    {
      title: 'Ein Leuchten',
      lines: [
        'Eins-das-Leuchtet schwebt eine Handbreit über dem Hocker.',
        '„Jeder Schluck macht mich ein wenig heller“, sagt es mit einer Stimme wie ein Glockenspiel.',
        '„Das ist schön. Ich habe in letzter Zeit nicht mehr so hell geleuchtet.“',
      ],
      echo: {},
      choices: [
        { label: '„Du leuchtest wunderschön.“', reply: 'Das Licht wird für einen Moment rosig. „Danke. Das hat mir lange niemand gesagt.“' },
        { label: '„Was lässt dich leuchten?“', reply: '„Wärme. Gesellschaft. Und Sternblüten, aber verrate es niemandem.“' },
      ],
    },
    {
      title: 'Verblassen',
      lines: [
        'Am Rand von Eins-das-Leuchtet flackert das Licht.',
        '„Lumiden verblassen irgendwann. Das ist nicht traurig, nur ein Teil des Weges.“',
        'Es betrachtet die Gäste am Tresen. „Aber ich möchte noch ein bisschen bleiben. Hier ist es warm.“',
      ],
      echo: {
        'lumids:0:1': '„Du hast gefragt, was mich leuchten lässt. Ich glaube, die Antwort sitzt gerade hier am Tresen.“',
      },
      choices: [
        { label: '„Bleib, solange du magst.“', reply: '„Dann bleibe ich lange“, klingelt es. Das Flackern wird ruhiger.' },
        { label: '„Wir bauen dir ein Licht, das bleibt.“', reply: 'Es schwebt näher. „Ein Licht, das bleibt? So etwas gibt es für Lumiden nicht. Noch nicht.“' },
      ],
    },
    {
      title: 'Das Licht der Laternen',
      lines: [
        'Ada hängt die ersten Festlaternen auf. Sie sind noch dunkel.',
        'Eins-das-Leuchtet betrachtet sie lange. „Ich könnte sie anzünden. Alle.“',
        '„Es kostet etwas Licht. Aber für so ein Fest wäre es gut angelegt.“',
      ],
      echo: {
        'lumids:1:1': '„Du wolltest mir ein Licht bauen, das bleibt. Vielleicht sind es diese Laternen.“',
        'crew:2:0': '„Bei so vielen Gästen brauchen wir viele Laternen“, sagt Ada und reicht die nächste Kiste.',
        'crew:2:1': '„Für ein kleines Fest reichen ein paar Laternen“, sagt Ada. „Aber die sollen schön sein.“',
      },
      choices: [
        { label: '„Leuchte für das Fest.“', reply: 'Eine Laterne nach der anderen glimmt auf. Eins-das-Leuchtet flackert nicht mehr, es strahlt.' },
        { label: '„Ruh dich aus, wir zünden sie an.“', reply: '„Dann leuchte ich einfach mit euch“, klingelt es und setzt sich zum ersten Mal richtig hin.' },
      ],
    },
  ],
  pebbles: [
    {
      title: 'Sehr langsam',
      lines: [
        'Opa Gneis braucht elf Minuten, um sich auf den Hocker zu setzen. Niemand drängelt.',
        '„Warm“, knirscht er schließlich. „Nicht heiß. Heiß ist so … eilig.“',
        'Auf seinem Rücken wächst ein winziges Moosgärtchen. Es wackelt zufrieden.',
      ],
      echo: {},
      choices: [
        { label: '„Nimm dir alle Zeit der Welt.“', reply: '„Habe ich.“ Ein langes, steiniges Lachen. „Ich bin älter als diese Station.“' },
        { label: '„Darf ich dir helfen?“', reply: '„Nein, nein. Langsam ist richtig. Aber danke.“ Das Moos auf seinem Rücken nickt für ihn.' },
      ],
    },
    {
      title: 'Das Lied der Steine',
      lines: [
        'Opa Gneis legt eine aufgebrochene Geode auf den Tresen. Innen funkeln Kristalle.',
        '„Hör genau hin. Steine singen. Sehr leise und sehr langsam.“',
        'Wenn du das Ohr daran hältst, hörst du tatsächlich ein feines Summen.',
        '„Jemand schuldet mir noch so eine“, knirscht er. „Eine ganze Lieferung.“',
      ],
      echo: {
        'pebbles:0:0': '„Du hast mir Zeit gelassen. Dafür bekommst du jetzt ein Lied.“',
        'vexari:1:1': 'Du denkst an Z’ix und ihren „sehr alten, sehr geduldigen Stein“.',
      },
      choices: [
        { label: '„Sing mir das Lied vor.“', reply: 'Er summt. Es dauert eine Viertelstunde und klingt nach Bergen, Regen und Tee.' },
        { label: '„Wer schuldet dir etwas?“', reply: '„Eine Vexari mit vier Händen. Sie denkt, ich hätte es vergessen.“ Er lächelt steinern.' },
      ],
    },
    {
      title: 'Ein Geschenk aus Stein',
      lines: [
        'Opa Gneis hat etwas mitgebracht, eingewickelt in Moos: eine kleine Teekanne aus Kristall.',
        '„Für das Fest“, knirscht er. „Ich habe zweihundert Jahre daran geschliffen.“',
        '„Man trinkt nicht allein aus ihr. Nur zusammen.“',
      ],
      echo: {
        'vexari:2:0': '„Die Vexari hat mich mit Tee bezahlt. Bester Handel seit Jahrhunderten.“',
        'vexari:2:1': '„Die Vexari hat mir die Wahrheit gesagt. Das ist mehr wert als Salz.“',
      },
      choices: [
        { label: '„Sie bekommt einen Ehrenplatz auf dem Tresen.“', reply: 'Die Kristallkanne fängt das Licht und malt kleine Regenbögen auf alle Gäste.' },
        { label: '„Dann trinken wir beim Fest alle daraus.“', reply: '„Gut“, knirscht er. „So ist es gedacht.“ Das Moos auf seinem Rücken blüht ein wenig auf.' },
      ],
    },
  ],
  squids: [
    {
      title: 'Tinte',
      lines: [
        'Ink sitzt auf drei Hockern gleichzeitig und schreibt mit allen acht Armen.',
        'Jedes Mal, wenn Ink nachdenkt, steigt ein kleines Tintenwölkchen auf und formt Buchstaben in der Luft.',
        '„Ich bin Dichter“, erklärt Ink. „Ein sehr gefragter, sagt meine Mutter.“',
      ],
      echo: {},
      choices: [
        { label: '„Schreib doch eins über den Laden.“', reply: 'Ink kritzelt sofort los. Am Ende hängt ein Gedicht über dampfende Kannen an der Wand.' },
        { label: '„Darf ich etwas lesen?“', reply: 'Ink reicht dir ein Blatt. Es ist ein Gedicht über die Einsamkeit der Tiefsee. Und über Kekse.' },
      ],
    },
    {
      title: 'Das leere Blatt',
      lines: [
        'Heute liegt vor Ink nur ein leeres Blatt. Keine Tintenwölkchen, nirgends.',
        '„Mir fällt nichts mehr ein“, seufzt Ink. „Acht Arme und kein einziger Gedanke.“',
        'Ink schaut sich um: Blubb und seine Postkarten, Z’ix und ihre Münzen, das Leuchten am Fensterplatz.',
      ],
      echo: {
        'squids:0:0': '„Seit dem Gedicht über den Laden fragen mich alle nach mehr. Das macht Druck.“',
        'lumids:1:1': '„Eins-das-Leuchtet sagt, du baust ihm ein Licht, das bleibt. Darüber würde ich gern schreiben.“',
        'glorbs:1:0': '„Und Blubbs Mama kommt zu Besuch! Das ist eigentlich ein ganzes Gedicht für sich.“',
      },
      choices: [
        { label: '„Schreib über unsere Gäste.“', reply: 'Ink schaut in die Runde, und plötzlich steigen Tintenwölkchen auf. Ganz viele.' },
        { label: '„Mach eine Pause und trink erst mal.“', reply: 'Ink trinkt. Dann noch eine Tasse. Beim dritten Schluck formt sich das erste Wort in der Luft: „Danke.“' },
      ],
    },
    {
      title: 'Das Festgedicht',
      lines: [
        'Ink rollt ein langes Papier aus. Es reicht vom Tresen bis zur Tür.',
        '„Das Festgedicht“, verkündet Ink. „Über jeden, der hier je Tee getrunken hat.“',
        'Du entdeckst Zeilen über Ada, über Blubbs Mama, über Opa Gneis und seine Kristallkanne. Und über dich.',
      ],
      echo: {
        'crew:2:0': '„Bei so vielen Gästen musste das Gedicht eben etwas länger werden“, sagt Ink entschuldigend.',
        'crew:2:1': '„Für ein kleines Fest habe ich es extra kurz gehalten“, sagt Ink. Es ist trotzdem zwölf Meter lang.',
        'pebbles:2:0': '„Die Strophe über die Kristallkanne habe ich in Regenbogentinte geschrieben.“',
      },
      choices: [
        { label: '„Lies es beim Fest vor.“', reply: 'Ink errötet in drei Farben gleichzeitig. „Vor allen? Na gut. Aber nur, wenn du in der ersten Reihe sitzt.“' },
        { label: '„Häng es hier an die Wand.“', reply: 'Gemeinsam rollt ihr das Gedicht an der Wand entlang aus. Die Gäste bleiben stehen und lesen.' },
      ],
    },
  ],
};

export const finaleDe: Finale = {
  title: 'Das Sternenfest',
  intro: 'Die Station leuchtet. Gäste aus allen Ecken der Galaxie drängen sich im kleinen Teeladen, und auf jeder Untertasse funkelt ein Stern.',
  echo: {
    'crew:2:0': 'Ada hat wirklich alle eingeladen. Sogar ein Krr’Tak-Frachter hat angedockt, nur um einen Tee zum Mitnehmen zu holen.',
    'crew:2:1': 'Es ist ein kleines Fest geblieben, mit vertrauten Gesichtern und genau der richtigen Menge Lärm.',
    'lumids:2:0': 'Über allem leuchten die Laternen, angezündet von Eins-das-Leuchtet. Es strahlt heller als je zuvor.',
    'lumids:2:1': 'Die Laternen habt ihr gemeinsam angezündet. Eins-das-Leuchtet sitzt mittendrin und leuchtet einfach mit.',
    'glorbs:2:0': 'Mama Glorb verteilt Glorb-Gelee an alle, die nicht schnell genug weglaufen.',
    'glorbs:2:1': 'Blubb und seine Mama führen Gruppen durch den Kräutergarten. Die Mondlilien verneigen sich vor jedem Gast.',
    'vexari:2:0': 'Z’ix und Opa Gneis teilen sich eine Kanne. Seit dem Tee-Handel sind sie unzertrennlich.',
    'vexari:2:1': 'Z’ix verkauft heute nichts. Sie sitzt einfach da, mit allen vier Händen um eine warme Tasse.',
    'pebbles:2:0': 'Auf dem Tresen fängt die Kristallkanne das Licht der Laternen und malt Regenbögen an die Wände.',
    'pebbles:2:1': 'Die Kristallkanne geht von Hand zu Hand, von Tentakel zu Tentakel. Jeder trinkt einen Schluck.',
    'squids:2:0': 'Dann wird es still. Ink liest das Festgedicht vor, und am Ende applaudieren sogar die Drohnen.',
    'squids:2:1': 'Das Festgedicht hängt an der Wand. Immer wieder bleibt jemand stehen, liest und lächelt.',
  },
  outro: 'Ada hebt ihre Tasse. „Auf Opa Oolong. Und auf alle, die noch kommen.“ Hier endet diese Testversion. Danke fürs Spielen! Du kannst gerne weiterspielen, Rezepte sammeln und deinen Laden gestalten.',
};
