// v1.1 Kampagne (Deutsch): Hauptgeschichte „Opa Oolongs Rezeptbuch“, Bitten der Gäste, Plaudereien am Tresen.
// Sprecher: Spezies-IDs (der jeweilige Stammgast), 'bitter' (Käpt’n Bitterblatt), 'opa' (Opa Oolong, aus dem Buch),
// 'kruemel' (Schiffsjunge der Schwarzen Kanne) und 'narr' (Erzähltext ohne Sprecher).
import type { SpeciesId } from '../game/data';
import { ferneQuestsDe, ferneChatsDe } from './ferne.de';

export type Speaker = SpeciesId | 'bitter' | 'opa' | 'kruemel' | 'narr';
export interface Line { who: Speaker; text: string }
export interface MainChoice { label: string; reply: Line[] }
export interface MainChapter { title: string; lines: Line[]; echo: Record<string, Line>; choices: MainChoice[] }
export interface QuestText { title: string; goal: string; ask: Line[]; thanks: Line[] }
export interface ChatText { line: string; choices: { label: string; reply: string }[] }

const ada = (text: string): Line => ({ who: 'crew', text });
const bit = (text: string): Line => ({ who: 'bitter', text });
const opa = (text: string): Line => ({ who: 'opa', text });
const kr = (text: string): Line => ({ who: 'kruemel', text });
const nar = (text: string): Line => ({ who: 'narr', text });

export const storyDe = {
  ui: {
    bookTitle: 'Geschichtenbuch',
    bookOpen: 'Geschichten',
    bookSub: 'Opa Oolongs Rezeptbuch, Bitten deiner Gäste und was am Tresen erzählt wird.',
    mainHead: 'Opa Oolongs Rezeptbuch',
    chapterN: 'Kapitel {n}',
    chapterReady: 'Ein neues Kapitel wartet',
    chapterReadyToast: 'Opa Oolongs Rezeptbuch: Kapitel {n} wartet auf dich.',
    read: 'Lesen',
    reread: 'Nochmal lesen',
    locked: 'Noch verschlossen',
    nextHint: 'Als Nächstes:',
    finished: 'Das Rezeptbuch ist vollständig. Danke, dass du es mit Leben gefüllt hast.',
    questsHead: 'Bitten der Gäste',
    questsNone: 'Sobald deine Stammgäste dir ihre Geschichten erzählt haben, bitten sie dich manchmal um einen Gefallen.',
    questOffer: 'Hat eine Bitte',
    questActive: 'Läuft',
    questReady: 'Fertig, abgeben!',
    questDone: 'Erledigt',
    questReadyToast: '{name} wartet auf dich: Die Bitte ist erfüllt.',
    questAccept: 'Mach ich',
    questLater: 'Später',
    questTurnIn: 'Hier, bitte',
    questProgress: '{n} von {total}',
    questBubble: '{name} hat eine Bitte',
    chatsHead: 'Am Tresen gehört',
    chatsCount: '{n} von {total} Plaudereien gehört',
    chatBubble: '{name} möchte plaudern',
    chatToast: '{name} möchte kurz plaudern.',
    reward: 'Belohnung: {n} Teeblätter',
    rewardFavor: 'Belohnung: {n} Teeblätter und mehr Gunst',
    continue: 'Weiter',
    close: 'Schließen',
    yourAnswer: 'Deine Antwort',
    youSaid: 'Du hast gesagt:',
    toBeContinued: 'Ende der Hauptgeschichte. Die Schwarze Kanne bringt jetzt Tee zu den Sternen, und am Tresen ist ein Platz mehr besetzt.',
  },
  names: { bitter: 'Käpt’n Bitterblatt', opa: 'Opa Oolong', kruemel: 'Krümel' } as Record<'bitter' | 'opa' | 'kruemel', string>,
  hints: {
    earn: 'Verdiene weiter Teeblätter.',
    fish: 'Geh einmal sternenangeln.',
    bake: 'Back einmal Kekse in der Keksbäckerei.',
    pirate1: 'Wehre in der Piratenabwehr die erste Mission ab.',
    pirate3: 'Gewinne die Mission „Enterhaken“.',
    pirate4: 'Gewinne die Mission „Tarnkapseln“.',
    pirate5: 'Gewinne die letzte Mission „Die Schwarze Kanne“.',
    wait: 'Am nächsten Morgen geht es weiter. Nur einen Moment.',
  } as Record<string, string>,
  chapters: [
    {
      title: 'Ein Paket ohne Absender',
      lines: [
        nar('Vor der Ladentür liegt ein Paket, eingeschlagen in altes Teepapier. Kein Absender, nur eine Briefmarke mit einer Kanne darauf.'),
        ada('Das ist Opa Oolongs Handschrift. Ich würde sie überall erkennen.'),
        nar('Im Paket liegt ein dickes Buch mit Fleckeneinband. Es riecht nach Rauchtee und Bergamotte. Auf der ersten Seite steht:'),
        opa('»Für mein Enkelkind. Jedes Rezept in diesem Buch hat eine Geschichte. Ein paar Seiten fehlen. Die findest du, wenn du die Leute findest, die dazugehören.«'),
        nar('Hinten im Buch sind Seiten herausgerissen. Auf der letzten, die noch da ist, steht eine Überschrift ohne Rezept darunter: »Versöhnungstee«. Daneben ein einzelner Buchstabe: B.'),
        ada('Ein Rezept ohne Rezept. Das sieht ihm ähnlich.'),
      ],
      echo: {},
      choices: [
        { label: '„Ich will wissen, wer B. ist.“', reply: [ada('Ich auch. Er hat nie von einem B. erzählt. Und Opa hat sonst von jedem erzählt, sogar von seinem Wasserkocher.')] },
        { label: '„Erst mal koche ich Tee. Dann sehen wir weiter.“', reply: [ada('Ha! Genau das hätte er auch gesagt.'), nar('Ada blättert trotzdem schon heimlich weiter.')] },
      ],
    },
    {
      title: 'Ein Foto vom Steg',
      lines: [
        nar('Als du nach dem Angeln das Rezeptbuch aufschlägst, fällt ein Foto heraus.'),
        nar('Darauf: Opa Oolong, jünger und mit weniger Bart, am selben Steg. Neben ihm ein Mädchen mit roten Haaren und einer Angel, die größer ist als sie selbst.'),
        opa('Auf der Rückseite: »B. und ihr erster Kometenkarpfen. Sie hat ihn wieder freigelassen. Sie hat gesagt, er hätte noch was vor.«'),
        ada('Rote Haare … Das muss lange vor meiner Zeit gewesen sein.'),
        { who: 'glorbs', text: 'Wer Fische freilässt, hat ein gutes Herz. Das weiß jeder Glorb. Blubb!' },
      ],
      echo: {
        'c:0:0': ada('Da ist sie also, deine B. Sie sieht aus, als würde sie gleich ins Wasser springen.'),
        'c:0:1': ada('Siehst du? Erst Tee, dann Antworten. Das Buch spielt mit.'),
      },
      choices: [
        { label: '„Ich frage mich, wo sie heute ist.“', reply: [ada('Irgendwo da draußen. Vielleicht trinkt sie gerade Tee und denkt an diesen Steg.')] },
        { label: '„Ich hänge das Foto an den Tresen.“', reply: [nar('Das Foto hängt jetzt neben der Kasse. Manchmal bleibt ein Gast davor stehen und lächelt.')] },
      ],
    },
    {
      title: 'Rezept für Regentage',
      lines: [
        nar('Die Kekse sind noch warm, als du die Seite über Gebäck findest. Sie ist voller Fettflecken und Randnotizen.'),
        opa('»Regenkekse. Butter, Honig, eine Prise Geduld. B. nimmt immer zu viel Zimt. Ich sage ihr jedes Mal, dass das falsch ist.«'),
        opa('Darunter, mit anderer Tinte und viel später geschrieben: »Sie hatte recht. Wenn sie eines Tages wiederkommt, back ihr diese Kekse. Und sag ihr nicht, dass ich das geschrieben habe.«'),
        { who: 'vexari', text: 'Eine Lehrling also. Bei uns Vexari sagt man: Er hat sie geliebt wie eine Tochter. Und sie haben gestritten wie Vater und Tochter.' },
        ada('Zimt. Wegen Zimt hat er sich entschuldigt. In einem Kochbuch.'),
      ],
      echo: {
        'c:1:1': nar('Du schaust zum Foto am Tresen. Das Mädchen mit den roten Haaren grinst zurück, als wüsste es Bescheid.'),
      },
      choices: [
        { label: '„Ich backe sie mit extra Zimt.“', reply: [ada('Mutig. Er würde schimpfen. Und dann drei davon essen.')] },
        { label: '„Ich backe sie genau nach Rezept.“', reply: [ada('Ordentlich. Aber ich lege ein Zimtglas daneben. Nur für den Fall.')] },
      ],
    },
    {
      title: 'Eine Stimme im Funk',
      lines: [
        nar('Spät in der Nacht, als der Laden schon leer ist, knistert das alte Funkgerät hinter dem Tresen.'),
        bit('Teeladen. Hier spricht Käpt’n Bitterblatt von der Schwarzen Kanne. Ihr habt euch gut geschlagen.'),
        bit('Ist der Alte da? Sagt ihm, die Schwarze Kanne holt sich zurück, was ihr gehört.'),
        ada('Hier ist Ada. Opa Oolong ist nicht mehr da. Schon seit zwei Jahren.'),
        nar('Lange kommt nur Rauschen.'),
        bit('… Verstehe.'),
        nar('Die Verbindung bricht ab. Aber nicht sofort. Erst nach einem leisen Atemzug.'),
      ],
      echo: {
        'c:2:0': ada('Weißt du, was komisch ist? Ihre Stimme klang ein bisschen nach Zimt.'),
      },
      choices: [
        { label: '„Sie klang traurig.“', reply: [ada('Ja. Wie jemand, der zu spät nach Hause kommt.')] },
        { label: '„Was gehört ihr denn?“', reply: [ada('Keine Ahnung. Aber ich wette, die Antwort steht in diesem Buch. Auf einer der fehlenden Seiten.')] },
      ],
    },
    {
      title: 'Die Karte am Haken',
      lines: [
        nar('Du legst die Rezeptkarte vom Enterhaken neben das Buch. Der Riss passt genau. Es ist eine der fehlenden Seiten.'),
        opa('»Versöhnungstee, erste Hälfte. Ein Teil Oolong vom ersten Aufguss. Ein Teil Geduld. Zwei Tassen, nie nur eine.«'),
        opa('Am Rand: »Für B., falls sie je zurückkommt. Ich war zu stolz, ihn ihr selbst zu geben.«'),
        nar('Die zweite Hälfte des Rezepts fehlt noch.'),
        { who: 'squids', text: 'Halbe Rezepte sind wie halbe Lieder. Man summt sie trotzdem weiter. Bis jemand den Rest kennt.' },
      ],
      echo: {
        'c:3:1': ada('Das gehört ihr also. Ein Rezept, das er ihr nie gegeben hat.'),
        'c:3:0': ada('Traurig und stolz. Die beiden hätten gut zusammengepasst. Haben sie ja auch.'),
      },
      choices: [
        { label: '„Hatte sie die Seite die ganze Zeit?“', reply: [ada('Vielleicht hat sie sie mitgenommen, als sie gegangen ist. Und jetzt bringt sie sie zurück. Auf Piratenart.')] },
        { label: '„Wir brauchen die zweite Hälfte.“', reply: [ada('Und ich wette meine Dienstmütze, dass sie die auch hat.')] },
      ],
    },
    {
      title: 'Was der Nebel verbarg',
      lines: [
        nar('Der junge Pirat aus der Tarnkapsel sitzt wieder am Tresen. Er heißt Krümel, und er hält seine dritte Tasse mit beiden Händen.'),
        kr('Die Käpt’n war seine Lehrling. Zwölf Jahre lang. Das erzählt sie keinem. Aber ich hab gelauscht.'),
        kr('Sie wollte den Tee zu den Sternen bringen. Er wollte, dass die Sterne zu ihm kommen. Dann gab es Streit, und sie ist gegangen.'),
        kr('Er hat ihr Briefe geschrieben. Sie hat sie nie aufgemacht. Sie hat sie aber auch nie weggeworfen. Die liegen alle in ihrer Kajüte, neben einer alten Kanne mit einem Sprung.'),
        { who: 'pebbles', text: 'Steine brauchen tausend Jahre, um sich zu versöhnen. Menschen schaffen das schneller. Wenn sie wollen.' },
        kr('Nachts liest sie die Rezeptkarte. Ich hab’s gesehen. Sagt ihr bloß nicht, dass ich das erzählt hab.'),
      ],
      echo: {
        'c:2:0': kr('Ach, und sie nimmt immer zu viel Zimt. In alles. Auch in Suppe.'),
      },
      choices: [
        { label: '„Krümel, sag ihr, sie ist hier willkommen.“', reply: [kr('Mach ich. Sie wird schimpfen. Und dann wird sie kommen. So ist sie.')] },
        { label: '„Du kannst gern hierbleiben, Krümel.“', reply: [kr('Wirklich? … Ich muss zurück aufs Schiff. Aber ich komme wieder. Wegen der Kekse. Und wegen euch.')] },
      ],
    },
    {
      title: 'Wir müssen reden',
      lines: [
        nar('Käpt’n Bitterblatt sitzt am Tresen, den Dreispitz auf den Knien. Ohne Hut sieht sie gar nicht so gefährlich aus.'),
        bit('Ich war seine Lehrling. Zwölf Jahre. Ich hab hier den Boden geschrubbt und die Kanne poliert.'),
        bit('Wir haben uns wegen eines Rezepts gestritten. Ausgerechnet wegen dem Versöhnungstee. Komisch, oder?'),
        nar('Sie legt eine vergilbte Karte auf den Tresen. Es ist die zweite Hälfte.'),
        bit('Er hat gesagt, der Tee wirkt nur, wenn zwei ihn zusammen aufbrühen. Ich hab ihm nicht geglaubt. Ich war jung und hatte ein Schiff.'),
        ada('Dann brühen wir ihn jetzt auf. Zusammen.'),
      ],
      echo: {
        'c:2:0': nar('Bitterblatt beißt in einen Regenkeks und stockt. »Zu viel Zimt«, sagt sie leise. »Genau richtig.«'),
        'c:2:1': nar('Bitterblatt sieht das Zimtglas neben den Keksen und schnaubt. Dann streut sie sich eine ordentliche Prise darüber.'),
        'c:5:0': kr('Ich hab’s ihr gesagt, Käpt’n. Dass sie willkommen ist.'),
        'c:5:1': kr('Ich bin wiedergekommen. Wegen der Kekse. Und weil ich es versprochen hab.'),
      },
      choices: [
        { label: '„Brüh ihn mit mir zusammen auf.“', reply: [bit('… Na gut. Aber ich nehme mehr Zimt.'), nar('Zum ersten Mal lächelt sie.')] },
        { label: '„Erzähl mir zuerst von ihm.“', reply: [bit('Er hat jeden Morgen der Kanne Guten Morgen gesagt. Er hat behauptet, sie antwortet.'), bit('Ich hab ihn ausgelacht. Und dann hab ich es heimlich auch gemacht.')] },
      ],
    },
    {
      title: 'Ein Platz am Tresen',
      lines: [
        nar('Am nächsten Morgen dampft der Versöhnungstee in zwei Tassen. Er schmeckt nach Regen auf warmem Holz und ein kleines bisschen nach Zuhause.'),
        bit('Die Schwarze Kanne bleibt im Orbit. Ab jetzt als Lieferschiff. Tee zu den Sternen, so wie ich es immer wollte.'),
        ada('Und die Sterne kommen hierher, so wie er es wollte. Klingt, als hättet ihr beide recht gehabt.'),
        nar('Als ein Tropfen Tee auf die letzte Seite des Rezeptbuchs fällt, erscheint darunter Schrift, die vorher nicht zu sehen war.'),
        opa('»Wenn ihr das lest, habt ihr es geschafft. Ich wusste es. Gießt der Kanne einen Schluck ein. Von mir.«'),
        bit('Der alte Gauner. Er hat es die ganze Zeit gewusst.'),
      ],
      echo: {
        'c:6:1': bit('Guten Morgen, Kanne.'),
        'c:0:0': ada('Jetzt weißt du, wer B. ist. Und sie weiß, wer du bist.'),
      },
      choices: [
        { label: '„Auf Opa Oolong.“', reply: [nar('Alle heben ihre Tassen. Die Kanne auf dem Tresen dampft ein bisschen mehr als sonst.'), bit('Auf den Alten.')] },
        { label: '„Bleib doch, Bitterblatt.“', reply: [bit('Ein Platz am Tresen? Ja. Den nehme ich. Aber nur den mit Blick auf den Steg.')] },
      ],
    },
  ] as MainChapter[],
  quests: {
    ...ferneQuestsDe,
    crew1: {
      title: 'Laternenfische',
      goal: 'Fange {n} Fische beim Sternenangeln.',
      ask: [ada('Für das Sternenfest brauchen wir Laternen. Manche Fische leuchten im Dunkeln, wusstest du das?'), ada('Fang mir ein paar, egal welche. Ich schaue dann, welche leuchten.')],
      thanks: [ada('Zwei leuchten, einer schnarcht. Perfekt.'), nar('Die Fische schwimmen jetzt in Gläsern über dem Tresen und werfen bunte Lichtflecken.')],
    },
    crew2: {
      title: 'Tee für die Crew',
      goal: 'Erledige {n} Bestellungen von Kapitänin Ada.',
      ask: [ada('Meine Crew droht mit Streik, wenn sie keinen Tee bekommt. Erledigst du ein paar Bestellungen von mir?')],
      thanks: [ada('Die Crew ist glücklich, die Station läuft, und ich hab sogar eine Tasse für mich abgezweigt.')],
    },
    glorbs1: {
      title: 'Kekse für Mama',
      goal: 'Backe {n} Kekse in der Keksbäckerei.',
      ask: [{ who: 'glorbs', text: 'Mama kommt zu Besuch! Sie liebt Kekse. Wirklich, wirklich liebt. Kannst du ganz viele backen? Blubb!' }],
      thanks: [{ who: 'glorbs', text: 'Mama hat alle gegessen und gesagt, ich hab mir gute Freunde ausgesucht. Blubb!' }],
    },
    glorbs2: {
      title: 'Blubbs alter Freund',
      goal: 'Fange eine Nebelqualle.',
      ask: [{ who: 'glorbs', text: 'Als ich klein war, hatte ich eine Freundin. Eine Nebelqualle. Sie ist weggeschwommen.' }, { who: 'glorbs', text: 'Wenn du eine fängst, sag mir, ob sie nach Pfefferminz riecht. Dann ist sie es.' }],
      thanks: [{ who: 'glorbs', text: 'Pfefferminz! Sie ist es nicht, aber sie riecht genauso. Wir haben schon Freundschaft geschlossen.' }, nar('Blubb lässt die Qualle wieder frei. Sie winkt mit allen Armen.')],
    },
    vexari1: {
      title: 'Ein gutes Geschäft',
      goal: 'Erledige {n} Bestellungen.',
      ask: [{ who: 'vexari', text: 'Ich studiere dein Geschäft. Mir ist aufgefallen, dass deine Gäste wiederkommen. Das ist sehr ungewöhnlich.' }, { who: 'vexari', text: 'Erledige ein paar Bestellungen. Ich mache mir Notizen.' }],
      thanks: [{ who: 'vexari', text: 'Ergebnis meiner Studie: Du gibst mehr, als du nimmst. Das ist schlecht fürs Geschäft. Aber gut für alles andere.' }],
    },
    vexari2: {
      title: 'Wünsche im Angebot',
      goal: 'Fange {n} Sternschnuppen.',
      ask: [{ who: 'vexari', text: 'Ich habe eine Geschäftsidee: Wünsche zum Mitnehmen. Dafür brauche ich Sternschnuppen. Fang mir ein paar, ja?' }],
      thanks: [{ who: 'vexari', text: 'Ich habe beschlossen, die Wünsche zu verschenken. Frag nicht. Es war ein seltsamer Tag.' }],
    },
    lumids1: {
      title: 'Zwei Wünsche',
      goal: 'Fange {n} Sternschnuppen.',
      ask: [{ who: 'lumids', text: 'Ich möchte zwei Wünsche verschenken. Einen an jemanden, der traurig ist. Einen an jemanden, der es nicht weiß.' }],
      thanks: [{ who: 'lumids', text: 'Danke. Einer der Wünsche ist schon unterwegs. Der andere wartet noch auf den richtigen Moment.' }],
    },
    lumids2: {
      title: 'Lichter im Fluss',
      goal: 'Fange {n} Fische beim Sternenangeln.',
      ask: [{ who: 'lumids', text: 'Wenn du angelst, leuchtet der Fluss ein bisschen. Ich möchte es noch ein paar Mal sehen.' }],
      thanks: [{ who: 'lumids', text: 'Wunderschön. Ich habe jedes Glitzern gezählt. Es waren dreihundertvierzehn.' }],
    },
    pebbles1: {
      title: 'Langsame Kekse',
      goal: 'Backe {n} Kekse in der Keksbäckerei.',
      ask: [{ who: 'pebbles', text: 'Kekse sind immer so schnell weg. Ich möchte welche, die lange halten. Back viele, dann reicht es vielleicht bis zum nächsten Jahrhundert.' }],
      thanks: [{ who: 'pebbles', text: 'Ich habe einen gegessen. Sehr langsam. Es hat drei Tage gedauert. Hervorragend.' }],
    },
    pebbles2: {
      title: 'Ruhe für ein Nickerchen',
      goal: 'Gewinne {n}-mal in der Piratenabwehr.',
      goalCalm: 'Fange {n} Sternschnuppe, solange draußen Ruhe ist.',
      ask: [{ who: 'pebbles', text: 'Diese Piraten machen so einen Lärm. Ich möchte ein Nickerchen machen. Ein kurzes. Nur ein paar Wochen.' }],
      thanks: [{ who: 'pebbles', text: 'Herrlich still. Ich lege mich jetzt kurz hin. Weck mich, wenn der Tee kalt ist.' }],
    },
    squids1: {
      title: 'Ink zeichnet Fische',
      goal: 'Fange {n} Fische beim Sternenangeln.',
      ask: [{ who: 'squids', text: 'Ich zeichne ein Buch über Fische. Mit meiner eigenen Tinte. Ich brauche Modelle, die stillhalten. Oder fast.' }],
      thanks: [{ who: 'squids', text: 'Fertig. Der Kugelfisch wollte nur von links gemalt werden. Künstler unter sich.' }],
    },
    squids2: {
      title: 'Tinte und Tee',
      goal: 'Erledige {n} Bestellungen von Ink.',
      ask: [{ who: 'squids', text: 'Ich male am besten mit Tee im Bauch. Kannst du mir ein paar Bestellungen erfüllen? Ich male dir dafür etwas.' }],
      thanks: [{ who: 'squids', text: 'Für dich. Ein Bild vom Teehaus, von oben. Ich habe die Kanne extra lächelnd gemalt.' }],
    },
  } as Record<string, QuestText>,
  chats: {
    ...ferneChatsDe,
    crew: [
      { line: 'Weißt du, was ich an Schichtende am liebsten mag? Die erste Tasse danach.', choices: [{ label: '„Und die zweite?“', reply: 'Die zweite trinke ich langsam. Die ist für mich, nicht für die Müdigkeit.' }, { label: '„Ich mach dir gleich eine.“', reply: 'Du kennst mich zu gut. Mit Honig, bitte.' }] },
      { line: 'Auf der Station hört man nachts die Rohre singen. Hier hört man nur die Kanne summen.', choices: [{ label: '„Was ist schöner?“', reply: 'Die Kanne. Aber sag das nicht den Rohren.' }, { label: '„Die Kanne summt?“', reply: 'Hör mal genau hin, wenn alle gegangen sind.' }] },
      { line: 'Ich habe meiner Mutter von deinem Laden geschrieben. Sie will unbedingt das Rezept für Stationsklassiker.', choices: [{ label: '„Sie bekommt es.“', reply: 'Sie wird es trotzdem anders machen. Das macht sie mit allen Rezepten.' }, { label: '„Ist ein Geheimnis.“', reply: 'Gut so. Dann muss sie herkommen.' }] },
    ],
    glorbs: [
      { line: 'Blubb! Ich hab heute dreimal gelacht. Einmal davon wegen eines Witzes.', choices: [{ label: '„Und die anderen zwei?“', reply: 'Einfach so. Glorbs lachen manchmal einfach so. Blubb!' }, { label: '„Erzähl mir den Witz.“', reply: 'Was ist grün und blubbert? Ich! Haha! Blubb!' }] },
      { line: 'Eistee ist wie ein kleiner Winter in der Tasse.', choices: [{ label: '„Und heißer Tee?“', reply: 'Ein kleiner Sommer. Aber der schmilzt mich ein bisschen.' }, { label: '„Schön gesagt, Blubb.“', reply: 'Hab ich von Mama. Sie sagt so was dauernd.' }] },
      { line: 'Manchmal vermisse ich das Wasser zu Hause. Aber hier gibt es Tee. Das ist auch Wasser. Nur netter.', choices: [{ label: '„Du bist hier zu Hause.“', reply: 'Blubb … Ja. Ich glaube, das stimmt.' }, { label: '„Willst du ein Glas Wasser?“', reply: 'Nein danke, lieber Tee. Siehe oben. Blubb!' }] },
    ],
    vexari: [
      { line: 'Ich habe heute ein Geschäft gemacht, bei dem beide gewonnen haben. Ich fühle mich seltsam.', choices: [{ label: '„Das nennt man Freundschaft.“', reply: 'Hm. Ich muss das in meinem Handbuch nachschlagen.' }, { label: '„Gewöhn dich dran.“', reply: 'Niemals. Na gut. Vielleicht ein bisschen.' }] },
      { line: 'Weißt du, was auf Vexar am wertvollsten ist? Zeit. Hier verschenkst du sie mit jeder Tasse.', choices: [{ label: '„Zeit für Tee ist nie verschenkt.“', reply: 'Das ist ein gefährlicher Gedanke. Ich notiere ihn mir.' }, { label: '„Willst du sie zurück?“', reply: 'Nein. Ich glaube, ich habe sie gut angelegt.' }] },
      { line: 'Meine Kunden fragen, wo ich diesen Tee herhabe. Ich sage: Betriebsgeheimnis.', choices: [{ label: '„Du darfst es ruhig sagen.“', reply: 'Dann kommen sie selbst her und kaufen nicht mehr bei mir. Nein, nein.' }, { label: '„Gutes Geheimnis.“', reply: 'Das beste, das ich habe. Und ich habe viele.' }] },
    ],
    lumids: [
      { line: 'Wenn ich glücklich bin, leuchte ich gelb. Gerade leuchte ich ziemlich gelb.', choices: [{ label: '„Steht dir gut.“', reply: 'Danke. Du leuchtest auch. Nur anders.' }, { label: '„Wann leuchtest du blau?“', reply: 'Wenn ich an zu Hause denke. Aber nur ganz kurz.' }] },
      { line: 'Ich habe einen Stern gezählt, der nicht da war. Ich glaube, er war nur schüchtern.', choices: [{ label: '„Er kommt bestimmt wieder.“', reply: 'Ich lasse ein Licht für ihn an.' }, { label: '„Vielleicht war es ein Wunsch.“', reply: 'Oh. Dann sollte ich ihn behalten.' }] },
      { line: 'Euer Tee schmeckt nach Licht. Das ist das größte Kompliment, das ein Lumid machen kann.', choices: [{ label: '„Danke, Eins-das-Leuchtet.“', reply: 'Du darfst mich Eins nennen. Das dürfen nur Freunde.' }, { label: '„Wie schmeckt Licht?“', reply: 'Warm. Ein bisschen nach Honig. Und nach morgen.' }] },
    ],
    pebbles: [
      { line: 'Ich bin heute schon zwei Zentimeter gewandert. Ein guter Tag.', choices: [{ label: '„Wohin willst du?“', reply: 'Zum Fenster. In etwa zwanzig Jahren bin ich da.' }, { label: '„Ruh dich aus.“', reply: 'Mach ich. Gleich nach diesem Satz. Und dem nächsten.' }] },
      { line: 'Weißt du, warum Steine so geduldig sind? Weil wir wissen, dass der Tee irgendwann fertig ist.', choices: [{ label: '„Weise Worte.“', reply: 'Ich hab dreihundert Jahre an ihnen gefeilt.' }, { label: '„Dein Tee ist fertig.“', reply: 'Siehst du? Hat sich gelohnt.' }] },
      { line: 'Mein Urenkel kommt bald zu Besuch. Er ist erst neunzig, sehr ungestüm.', choices: [{ label: '„Er ist willkommen.“', reply: 'Gut. Aber stell den Tee nicht zu heiß hin. Die Jugend verträgt nichts.' }, { label: '„Neunzig ist jung?“', reply: 'Für einen Kiesel? Ein Baby. Er kann noch nicht mal richtig sitzen.' }] },
    ],
    squids: [
      { line: 'Ich habe heute ein Bild gemalt, das nur aus Blau besteht. Es heißt „Montag“.', choices: [{ label: '„Und Dienstag?“', reply: 'Grün. Mit einem kleinen gelben Punkt. Das ist die Hoffnung.' }, { label: '„Kann ich es sehen?“', reply: 'Es hängt in meinem Herzen. Und in meiner Kajüte. Beides.' }] },
      { line: 'Wenn ich mich erschrecke, mache ich Tinte. Bei deinem Tee erschrecke ich mich nie.', choices: [{ label: '„Das freut mich.“', reply: 'Mich auch. Tinte ist teuer.' }, { label: '„Und wenn ich Buh mache?“', reply: 'Bitte nicht. Dann musst du putzen.' }] },
      { line: 'Unter dem Meer gibt es keine Teeläden. Deshalb sind alle da unten so schlecht gelaunt.', choices: [{ label: '„Eröffne doch einen.“', reply: 'Vielleicht. Aber ich würde dich vermissen.' }, { label: '„Bring sie doch mal mit.“', reply: 'Alle? Das sind ziemlich viele Arme.' }] },
    ],
  } as Record<SpeciesId, ChatText[]>,
};
