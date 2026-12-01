// Texte für v1.20 „Am Tresen verbandelt“: Freundschaften der Stammgäste, Quarz und Funkel, Geburtstage, Würfelrunde, Schach.
// Sprecher: Spezies-IDs (der jeweilige Stammgast), 'quarz', 'funkel', 'glimmer' und 'narr' (Erzähltext).
// `echo`: Zeilen, die nur erscheinen, wenn früher eine bestimmte Antwort gewählt wurde
// (Schlüssel „paar:stufe:antwort“, „love:stufe:antwort“ oder „spezies:kapitel:antwort“ aus den Geschichten).
import type { SpeciesId } from '../game/data';
import type { PairId } from '../game/bonds';

export type BondSpeaker = SpeciesId | 'quarz' | 'funkel' | 'glimmer' | 'narr';
export interface BLine { who: BondSpeaker; text: string }
export interface BondChoice { label: string; reply: BLine[] }
export interface BondScene { title: string; lines: BLine[]; echo: Record<string, BLine>; choices: BondChoice[] }

const n = (text: string): BLine => ({ who: 'narr', text });
const ada = (text: string): BLine => ({ who: 'crew', text });
const blubb = (text: string): BLine => ({ who: 'glorbs', text });
const zix = (text: string): BLine => ({ who: 'vexari', text });
const eins = (text: string): BLine => ({ who: 'lumids', text });
const gneis = (text: string): BLine => ({ who: 'pebbles', text });
const ink = (text: string): BLine => ({ who: 'squids', text });
const qu = (text: string): BLine => ({ who: 'quarz', text });
const fu = (text: string): BLine => ({ who: 'funkel', text });
const gl = (text: string): BLine => ({ who: 'glimmer', text });

export const bondsDe = {
  ui: {
    head: 'Wer mit wem',
    sub: 'Was zwischen deinen Stammgästen passiert. Freunde stehen am Tresen nebeneinander.',
    heart: '{a} und {b} haben einen Moment',
    loveBubble: 'Quarz und Funkel haben einen Moment',
    toastPair: 'Am Tresen tut sich was: {a} und {b}.',
    toastLove: 'Am Fensterplatz tut sich was: Quarz und Funkel.',
    toastWedding: 'Heute ist die Teehochzeit von Quarz und Funkel!',
    moments: '{n} von {total} Momenten erlebt',
    locked: 'Noch nicht erlebt',
    waiting: 'Wartet am Tresen',
    pairHint: 'Kommt, wenn beide Stammgäste da sind und dir mehr von sich erzählt haben.',
    notHere: 'Noch nicht da',
    watch: 'Ansehen',
    replay: 'Nochmal',
    loveHead: 'Quarz und Funkel',
    loveHint: 'Beginnt, sobald Opa Gneis und Eins-das-Leuchtet Stammgäste sind und dir je ein Kapitel erzählt haben.',
    loveWedding: 'Die Hochzeit ist am Tag nach dem Antrag.',
    loveGlimmer: 'Ein paar Tage nach der Hochzeit kommt noch jemand vorbei.',
    birthdaysHead: 'Geburtstage',
    today: 'heute!',
    tomorrow: 'morgen',
    inDays: 'in {n} Tagen',
    chessHead: 'Schach in Zeitlupe',
    chessNone: 'Ada und Opa Gneis müssen sich erst noch anfreunden.',
    reward: 'Belohnung: {n} Teeblätter und mehr Gunst',
    couple: 'Quarz und Funkel am Fensterplatz',
    glimmerName: 'Glimmer',
    debugNow: 'Szene jetzt',
    soon: 'Bald soweit. Schau ab und zu am Tresen vorbei.',
    weddingDecor: 'Hochzeitsschmuck',
  },
  names: { quarz: 'Quarz', funkel: 'Funkel', glimmer: 'Glimmer' },
  pairs: {
    blubb_ink: [
      {
        title: 'Zwei Wassertropfen',
        lines: [
          n('Blubb und Ink sitzen zum ersten Mal nebeneinander. Ink braucht drei Hocker, Blubb nur einen halben.'),
          blubb('„Du riechst nach Meer“, gluckert Blubb vorsichtig.'),
          ink('„Und du siehst aus wie ein Gezeitentümpel bei Sonnenuntergang. Das ist ein Kompliment.“'),
          blubb('„Vermisst du das Wasser auch manchmal?“'),
          ink('Ink legt einen Arm auf den Tresen. „Jeden Tag. Aber hier am wenigsten.“'),
        ],
        echo: {},
        choices: [
          { label: '„Ihr zwei solltet öfter zusammensitzen.“', reply: [blubb('„Darf ich?“'), ink('„Ich halte dir den Hocker frei. Alle drei, wenn du willst.“')] },
          { label: '„Ich mache euch einen Tee, der nach Meer schmeckt.“', reply: [n('Du gibst eine Prise Gezeitenpfeffer in zwei Gläser.'), blubb('„Blubb! Das schmeckt nach Wellen!“'), ink('„Nach Heimweh. Aber nach dem guten.“')] },
        ],
      },
      {
        title: 'Tinte im Gelee',
        lines: [
          n('Ein Löffel fällt klirrend zu Boden. Ink erschrickt, und eine Tintenwolke schießt über den Tresen.'),
          n('Als sie sich lichtet, ist Blubb tiefblau. Von oben bis unten.'),
          blubb('„Ich bin BLAU.“'),
          ink('„Es tut mir so leid! Das geht wieder raus. In ein paar Wochen. Ungefähr.“'),
          blubb('„WOCHEN?“'),
        ],
        echo: {
          'blubb_ink:0:1': ink('„Und dabei hast du uns gerade erst Meerestee gemacht.“'),
          'squids:0:0': blubb('„Dein Gedicht an der Wand mochte ich. Aber nicht AN mir!“'),
        },
        choices: [
          { label: '„Blau steht dir, Blubb. Ehrlich.“', reply: [n('Blubb betrachtet sich lange im Teekessel.'), blubb('„… Ich sehe aus wie ein kleiner Nachthimmel.“'), ink('„Darf ich ein Gedicht über dich schreiben? Es heißt ‚Blau‘.“'), blubb('„Nur, wenn es sich reimt. Blubb.“')] },
          { label: '„Ink, entschuldige dich richtig.“', reply: [ink('Ink legt alle acht Arme auf den Tresen. „Blubb, es tut mir leid. Mit jedem einzelnen Arm.“'), blubb('Blubb gluckert. Erst leise, dann laut. „Acht Entschuldigungen! Das ist ja mehr, als ich brauche.“')] },
        ],
      },
      {
        title: 'Briefe nach Hause',
        lines: [
          n('Ink schreibt, Blubb diktiert. Zwischen den beiden liegt ein Stapel wasserfester Briefbögen.'),
          blubb('„Liebe Mama, mir geht es gut. Ich habe einen Freund mit acht Armen.“'),
          ink('„Liebe Mama“, schreibt Ink, „Ihr Sohn wackelt im Takt der Wellen, die er vermisst.“'),
          blubb('„Das habe ich nicht gesagt!“'),
          ink('„Aber gemeint.“'),
        ],
        echo: {
          'blubb_ink:1:0': blubb('„Und schreib, dass ich jetzt manchmal blau bin. Sie soll sich nicht wundern.“'),
          'blubb_ink:1:1': ink('„Und ich schreibe dazu, dass ich mich achtmal entschuldigt habe. Mütter mögen so etwas.“'),
          'glorbs:2:0': blubb('„Sie macht übrigens jeden Tag Glorb-Gelee. Nach deinem Rezept!“'),
        },
        choices: [
          { label: '„Schreibt, dass sie bald wieder herkommen soll.“', reply: [ink('„Steht schon drin. In der letzten Zeile. Und in der vorletzten.“'), n('Blubb drückt den Brief an sich, bis er ein bisschen durchsichtig wird. Der Brief, nicht Blubb.')] },
          { label: '„Darf ich auch eine Zeile dazuschreiben?“', reply: [n('Ink reicht dir die Feder. Du schreibst: „Ihr Sohn ist hier zu Hause. Herzliche Grüße, die Kanne.“'), blubb('„Jetzt ist es ein perfekter Brief.“')] },
        ],
      },
    ],
    ada_eins: [
      {
        title: 'Nachtschicht',
        lines: [
          n('Es ist spät. Ada sitzt noch am Tresen, obwohl ihre Tasse längst leer ist.'),
          ada('„Dreißig Jahre Nachtschicht. Jetzt kann ich nachts nicht mehr schlafen, selbst wenn ich darf.“'),
          eins('Eins-das-Leuchtet schwebt heran und dimmt sein Licht zu einem warmen Glimmen. „Dann zählen wir Sterne. Ich kenne alle mit Namen.“'),
          ada('„Alle?“'),
          eins('„Die meisten. Manche haben sehr lange Namen.“'),
        ],
        echo: {},
        choices: [
          { label: '„Fangt mit dem hellsten an.“', reply: [eins('„Das ist Ilvara. Sie ist schüchtern, aber sie hört gern zu.“'), n('Ada lacht leise, und irgendwann fallen ihr die Augen zu. Eins leuchtet etwas leiser.')] },
          { label: '„Ich mache euch einen Schlummertee.“', reply: [n('Du brühst warmen Weißtee mit einem Löffel Honig.'), ada('„Wie früher bei meiner Mutter.“'), n('Nach drei Sternen schläft Ada am Tresen ein. Eins legt ihr eine Decke aus Licht über die Schultern.')] },
        ],
      },
      {
        title: 'Wer bleibt?',
        lines: [
          ada('„Ich habe den Antrag auf Ruhestand ausgefüllt. Er steckt in meiner Tasche. Seit sechs Wochen.“'),
          eins('Eins flackert. „Ich verblasse, Ada. Langsam, aber ich verblasse.“'),
          ada('„Und ich gehe in Rente. Was sind wir für ein Paar alter Laternen.“'),
          n('Eine Weile sagen beide nichts. Die Kanne summt.'),
        ],
        echo: {
          'crew:0:0': ada('„Du hast gesagt, ich soll bleiben. Ich weiß. Ich denke jeden Tag daran.“'),
          'lumids:1:0': eins('„Du hast gesagt, ich darf bleiben, solange ich mag. Aber wie lange ist das?“'),
        },
        choices: [
          { label: '„Ihr müsst das nicht allein entscheiden.“', reply: [ada('„Zusammen also.“ Sie streckt die Hand aus.'), eins('Eins legt einen Lichtstrahl hinein. „Zusammen ist ein gutes Wort.“')] },
          { label: '„Wer leuchtet, ist noch lange nicht weg.“', reply: [eins('Das Flackern hört auf. „Das sage ich mir ab jetzt jeden Morgen.“'), n('Ada zieht den Antrag aus der Tasche, faltet daraus einen Papierflieger und lässt ihn durch den Laden segeln.')] },
        ],
      },
      {
        title: 'Ein Licht für die Station',
        lines: [
          n('Ada trägt ihre Uniform, frisch gebügelt. Am Kragen fehlt das Kapitänsabzeichen.'),
          ada('„Heute war meine letzte Schicht. Wirklich die letzte.“'),
          ada('„Aber die Station braucht ein Leuchtfeuer. Für Schiffe, die den Weg nicht finden.“ Sie sieht Eins an.'),
          eins('„Du meinst …?“'),
          ada('„Ein Licht, das bleibt. Und eine alte Kapitänin, die es jeden Abend besucht.“'),
        ],
        echo: {
          'ada_eins:1:1': eins('„Von deinem Papierflieger hat die ganze Station erzählt.“'),
          'lumids:1:1': eins('„Du wolltest mir ein Licht bauen, das bleibt. Jetzt werde ich selbst eins.“'),
        },
        choices: [
          { label: '„Das schönste Leuchtfeuer der Galaxie.“', reply: [n('Eins-das-Leuchtet strahlt so hell, dass draußen ein Frachter freundlich hupt.'), ada('„Siehst du? Sie finden den Weg schon.“')] },
          { label: '„Und den Tee bringe ich euch hoch.“', reply: [ada('„Zwei Tassen. Eine heiß, eine mit Licht.“'), eins('„Und eine dritte für dich. Leuchtfeuer sind gesellig.“')] },
        ],
      },
    ],
    zix_gneis: [
      {
        title: 'Ein Geschäft mit Stein',
        lines: [
          n('Z’ix setzt sich neben Opa Gneis. Das dauert bei ihr zwei Sekunden. Er dreht den Kopf zu ihr. Das dauert bei ihm zwei Minuten.'),
          zix('„Ich habe nachgedacht. Deine Steinlieder. Die könnte man verkaufen.“'),
          gneis('„… Verkaufen?“'),
          zix('„Kleine Geoden zum Ans-Ohr-Halten. Jede mit einem Lied. Ich mache den Handel, du das Singen. Halbe-halbe.“'),
        ],
        echo: {
          'vexari:2:0': gneis('„Du hast mich mit Tee bezahlt. Also höre ich dir zu.“'),
          'vexari:2:1': gneis('„Du hast mir die Wahrheit gesagt. Also höre ich dir zu.“'),
        },
        choices: [
          { label: '„Klingt nach einem fairen Handel.“', reply: [gneis('Opa Gneis denkt nach. Sehr lange. „Siebzig zu dreißig.“'), zix('„Für dich?!“'), gneis('„Für den Tee. Wir bezahlen den Laden.“'), n('Z’ix ist sprachlos. Zum ersten Mal in ihrem Leben.')] },
          { label: '„Lieder verschenkt man, Z’ix.“', reply: [zix('Z’ix blinzelt mit allen vier Augen. „Verschenken? Das steht nirgends in meinem Handbuch.“'), gneis('„Dann schreib es hinein. Ich warte.“')] },
        ],
      },
      {
        title: 'Was kostet eine Stunde?',
        lines: [
          zix('„Du hast für einen Satz elf Minuten gebraucht! Elf! In der Zeit mache ich drei Geschäfte.“'),
          gneis('„Und ich einen guten Satz.“'),
          zix('„Zeit ist das Wertvollste, was es gibt!“'),
          gneis('„Eben. Deshalb verschwende ich sie nicht mit Eile.“'),
          n('Die Gäste am Tresen drehen sich um. Z’ix’ Fühler stehen steil nach oben.'),
        ],
        echo: {
          'zix_gneis:0:0': zix('„Und so etwas von meinem Geschäftspartner!“'),
          'zix_gneis:0:1': gneis('„Du schreibst immer noch an der Seite über das Verschenken, oder?“'),
        },
        choices: [
          { label: '„Ihr habt beide recht. Trinkt erst mal.“', reply: [n('Du stellst eine Kanne zwischen die beiden. Der Tee muss fünf Minuten ziehen.'), n('Z’ix trommelt mit vier Händen auf den Tresen. Dann hört sie auf, ganz langsam.'), zix('„Er schmeckt besser, wenn man wartet. Ärgerlich.“')] },
          { label: '„Z’ix, versuch mal ein Gespräch im Gneis-Tempo.“', reply: [zix('„Gut … Wie … geht … es … dir?“'), gneis('Opa Gneis knirscht vor Lachen. „Viel besser. Und jetzt du, im Vexari-Tempo. Ich höre zu.“'), n('Z’ix erzählt ihm in vierzig Sekunden ihr halbes Leben. Er nickt einmal. Es reicht.')] },
        ],
      },
      {
        title: 'Eine Kanne für zwei',
        lines: [
          n('Seit ein paar Tagen bestellen Z’ix und Opa Gneis nur noch eine Kanne. Sie schenkt ein, er wartet, bis der Tee die richtige Temperatur hat.'),
          zix('„Wir haben die ersten Geoden verkauft. Na ja. Die Hälfte haben wir verschenkt.“'),
          gneis('„Es war ein gutes Jahr“, knirscht er. Es war eine Woche.'),
          zix('„Ich habe ihm ein Konto eröffnet. Für die restlichen dreihundert Jahre unserer Partnerschaft.“'),
        ],
        echo: {
          'zix_gneis:1:0': zix('„Wir trinken jetzt immer erst, wenn er sagt, dass der Tee fertig ist. Er hat meistens recht.“'),
          'zix_gneis:1:1': gneis('„Sie spricht jetzt manchmal langsam. Wenn sie etwas ernst meint.“'),
        },
        choices: [
          { label: '„Auf die seltsamste Partnerschaft der Galaxie.“', reply: [n('Zwei Tassen klirren aneinander, eine schnell, eine sehr, sehr langsam.'), zix('„Seltsam? Profitabel.“'), gneis('„Gemütlich.“')] },
          { label: '„Die Kanne geht heute aufs Haus.“', reply: [zix('„Aufs Haus?“ Z’ix legt trotzdem drei Münzen auf den Tresen. „Gewohnheit.“'), n('Opa Gneis legt eine vierte dazu. In ungefähr einer Stunde.')] },
        ],
      },
    ],
    ada_gneis: [
      {
        title: 'Zwei alte Hasen',
        lines: [
          ada('„Ich bin seit dreißig Jahren auf dieser Station.“'),
          gneis('„Ich sitze seit dreihundert Jahren auf diesem Hocker. Gefühlt.“'),
          ada('„Ich wette, ich habe mehr Geduld als du.“'),
          gneis('Opa Gneis dreht sich zu ihr um. Sehr, sehr langsam. „Wette angenommen.“'),
          n('Ada zieht ein altes Reiseschach aus der Jackentasche.'),
        ],
        echo: {},
        choices: [
          { label: '„Ich halte die Sanduhr.“', reply: [n('Ada zieht einen Bauern. Opa Gneis betrachtet das Brett. Die Sanduhr läuft durch. Du drehst sie um. Und noch einmal.'), ada('„Das kann dauern.“')] },
          { label: '„Spielt um eine Kanne Tee.“', reply: [gneis('„Um eine Kanne“, knirscht er zufrieden. „Die habe ich in ungefähr einem Monat gewonnen.“'), ada('„Optimist.“')] },
        ],
      },
      {
        title: 'Seit Dienstag',
        lines: [
          n('Das Schachbrett steht seit Tagen auf dem Tresen. Opa Gneis hat seit drei Tagen nicht gezogen.'),
          ada('„Gneis. Du bist dran. Seit Dienstag.“'),
          gneis('„Ich denke.“'),
          ada('„Seit DIENSTAG!“'),
          gneis('„Ein guter Zug wächst wie Moos. Man kann ihn nicht ziehen.“'),
          n('Ada trommelt mit den Fingern. Das Moos auf Gneis’ Kopf zittert beleidigt.'),
        ],
        echo: {
          'ada_gneis:0:0': ada('„Die Sanduhr ist inzwischen bei Umdrehung vierhundertzwölf.“'),
        },
        choices: [
          { label: '„Ada, du wolltest doch Geduld beweisen.“', reply: [n('Ada schließt den Mund. Öffnet ihn. Schließt ihn wieder.'), ada('„… Touché.“'), gneis('Opa Gneis zieht. Endlich. „Schach.“'), ada('„WAS?!“')] },
          { label: '„Wie wäre es mit einem Zug pro Tag?“', reply: [gneis('„Ein Zug pro Tag.“ Er wiegt den Kopf. „Das ist sehr schnell. Aber ich versuche es.“'), ada('„Abgemacht. Jeden Tag ein Zug. Und jeden Tag ein Tee dazu.“')] },
        ],
      },
      {
        title: 'Die lange Partie',
        lines: [
          n('Das Schachbrett hat jetzt einen festen Platz auf dem Tresen. Daneben liegt ein Notizbuch, in dem jeder Zug steht.'),
          ada('„Wir haben beschlossen, dass die Partie nie endet. Sie fängt einfach immer wieder von vorn an.“'),
          gneis('„Ein Zug pro Tag. Das ist jetzt unser Ritual.“'),
          ada('„Und wer gewinnt, gießt dem anderen den nächsten Tee ein.“'),
        ],
        echo: {
          'ada_gneis:1:0': ada('„Er hat mich übrigens schachmatt gesetzt. Nach neunzehn Tagen. Ich habe es ihm gegönnt.“'),
          'ada_gneis:1:1': gneis('„Ein Zug pro Tag. Ich bin so schnell geworden. Es ist beängstigend.“'),
        },
        choices: [
          { label: '„Ich schaue jeden Tag, wie es steht.“', reply: [ada('„Du darfst auch Tipps geben. Aber nur mir.“'), gneis('„Ich höre das.“ Er hört alles. Langsam, aber alles.')] },
          { label: '„Wer führt denn gerade?“', reply: [ada('„Ich!“'), gneis('„Sie.“ Ein steinernes Lächeln. „Noch.“')] },
        ],
      },
    ],
    blubb_eins: [
      {
        title: 'Leuchtgelee',
        lines: [
          n('Eins-das-Leuchtet schwebt an Blubb vorbei, und plötzlich leuchtet Blubb. Von innen. Wie eine Lampe aus Gelee.'),
          blubb('„Blubb! Ich glühe! Bin ich krank?“'),
          eins('„Nein“, klingelt Eins. „Du bist durchsichtig. Mein Licht scheint einfach durch dich hindurch.“'),
          blubb('Blubb wackelt hin und her und sieht zu, wie sein Leuchten mitwackelt. „Das ist das Schönste, was mir je passiert ist.“'),
        ],
        echo: {},
        choices: [
          { label: '„Ihr seid die schönste Lampe im Laden.“', reply: [eins('„Dann sitzen wir heute Abend am Fenster. Für die Schiffe draußen.“'), blubb('„Blubb! Ein Leuchtturm aus Gelee!“')] },
          { label: '„Mach das noch mal, Eins!“', reply: [n('Eins schwebt einmal um Blubb herum. Grün, gelb, rosa.'), n('Blubb kichert so sehr, dass die Gläser im Regal klirren.')] },
        ],
      },
      {
        title: 'Angst im Dunkeln',
        lines: [
          n('Stromausfall auf der Station. Für einen Moment ist der Laden stockdunkel.'),
          blubb('Ein sehr leises, sehr zittriges „Blubb“.'),
          n('Als das Licht zurückkommt, hat sich Blubb hinter dem Tresen verkrochen.'),
          blubb('„Ich … mag kein Dunkel. Zu Hause ist es nie dunkel. Da leuchtet das Wasser.“'),
          eins('Eins schwebt hinunter, ganz nah. „Warum hast du das nie gesagt?“'),
          blubb('„Weil es peinlich ist. Ich bin doch schon groß. Fast.“'),
        ],
        echo: {
          'blubb_eins:0:0': eins('„Und ich dachte, du sitzt nur wegen der Schiffe so gern am Fenster.“'),
        },
        choices: [
          { label: '„Jeder hat vor irgendetwas Angst.“', reply: [eins('„Ich habe Angst vor dem Verblassen“, klingelt Eins leise. „Siehst du? Jetzt kennen wir beide ein Geheimnis.“'), blubb('Blubb kommt hinter dem Tresen hervor. „Dann passen wir aufeinander auf.“')] },
          { label: '„Eins, kannst du ihm ein Licht dalassen?“', reply: [n('Eins pflückt einen winzigen Lichtfunken von sich ab und legt ihn in Blubb hinein. Seitdem glimmt Blubb ganz leicht. Immer.'), blubb('„Blubb. Ein Nachtlicht. Nur für mich.“')] },
        ],
      },
      {
        title: 'Regenabend',
        lines: [
          n('Draußen regnet es Kometeneis. Die meisten Gäste sind schon nach Hause gegangen.'),
          eins('„Ich bleibe heute länger“, sagt Eins. „Es ist so ein dunkler Abend.“'),
          blubb('„Du musst nicht wegen mir …“'),
          eins('„Ich bleibe nicht wegen dir. Ich bleibe, weil es mit dir schöner ist.“'),
          n('Blubb wird rosa. Und ein bisschen gelb, wo Eins’ Licht hindurchscheint.'),
        ],
        echo: {
          'blubb_eins:1:0': eins('„Wir passen ja jetzt aufeinander auf. So war es abgemacht.“'),
          'blubb_eins:1:1': blubb('„Mein Nachtlicht leuchtet immer noch. Siehst du?“'),
        },
        choices: [
          { label: '„Ich lasse das Licht an, solange ihr bleibt.“', reply: [n('Der Laden bleibt warm erleuchtet. Draußen tanzen Eiskristalle vor dem Bullauge.'), blubb('„Das ist der schönste Regen, den ich kenne.“')] },
          { label: '„Zwei Tassen Kometen-Klar?“', reply: [blubb('„Eiskalt für mich!“'), eins('„Und heiß für mich.“'), n('Ihr trinkt zusammen, einer kalt, einer warm, und keiner hat es eilig.')] },
        ],
      },
    ],
    zix_ada: [
      {
        title: 'Zollkontrolle',
        lines: [
          ada('Ada klopft auf den Tresen. „Stationsvorschrift vierzehn: Händler melden ihre Ware bei der Ankunft.“'),
          zix('„Selbstverständlich, Kapitänin.“ Z’ix legt eine ordentliche Liste hin. Mit zwei Händen.'),
          ada('„Und was ist in den anderen beiden Ärmeln?“'),
          zix('„In welchen anderen Ärmeln?“'),
        ],
        echo: {},
        choices: [
          { label: '„Ada, sie ist mein Gast.“', reply: [ada('„Und ich bin die Kapitänin.“ Sie zwinkert. „Aber heute bin ich nur ein Gast.“'), zix('„Endlich jemand mit Gefühl für Bürokratie.“')] },
          { label: '„Zeig ihr die Ärmel, Z’ix.“', reply: [n('Aus Ärmel drei kommen Glutpfefferschoten. Aus Ärmel vier ein Bonbon.'), zix('„Das Bonbon ist für dich, Kapitänin. Bestechung? Nein. Freundschaft.“'), ada('Ada nimmt es. „Ich prüfe es. Sehr gründlich.“')] },
        ],
      },
      {
        title: 'Ungemeldete Gewürze',
        lines: [
          ada('„Z’ix! Auf Deck drei riecht alles nach Glutpfeffer. Die halbe Crew niest!“'),
          zix('„Die Ware wurde gemeldet. Teilweise. In kleiner Schrift.“'),
          ada('„Wie klein?“'),
          n('Z’ix hält zwei Finger dicht aneinander. Dann noch etwas dichter.'),
          n('Am Tresen wird es still. Nur die Kanne summt.'),
        ],
        echo: {
          'zix_ada:0:1': ada('„Und das, nachdem ich dein Bonbon so gründlich geprüft habe!“'),
          'vexari:1:0': zix('„Du wolltest mir doch helfen. Hilf mir jetzt. Bitte.“'),
        },
        choices: [
          { label: '„Regeln sind Regeln, Z’ix.“', reply: [zix('Z’ix seufzt mit allen vier Lungen. „Gut. Ich melde alles. In großer Schrift.“'), ada('„Danke. Und, Z’ix? Der Pfeffer ist großartig. Ich will zwei Säcke. Offiziell.“')] },
          { label: '„Ada, vielleicht hilft ein bisschen Nachsicht.“', reply: [ada('Ada atmet durch. „Einmal. Dafür brühst du der Crew auf Deck drei einen Tee. Mit deinem Pfeffer.“'), zix('„Dann will die Crew nie wieder etwas anderes trinken. Das ist eine Drohung.“')] },
        ],
      },
      {
        title: 'Offizielle Lieferantin',
        lines: [
          n('Auf dem Tresen liegt ein Dokument mit einem großen, glänzenden Stationsstempel.'),
          ada('„Hiermit ernenne ich Z’ix zur offiziellen Gewürzlieferantin der Station.“'),
          zix('Z’ix starrt auf das Papier. „Offiziell. Legal. Mit Stempel.“ Ihre Stimme zittert ein bisschen. „Meine Mutter würde sich schämen.“'),
          ada('„Und?“'),
          zix('„Ich habe mich noch nie so gefreut.“'),
        ],
        echo: {
          'zix_ada:1:0': ada('„Alles gemeldet, in großer Schrift. Die Buchhaltung hat vor Glück geweint.“'),
          'zix_ada:1:1': ada('„Deck drei trinkt seitdem nur noch Pfeffertee. Du hattest leider recht.“'),
        },
        choices: [
          { label: '„Das muss gefeiert werden!“', reply: [n('Ada holt die Festtagstassen aus dem Regal. Z’ix bezahlt die Runde. Freiwillig. Mit allen vier Händen.')] },
          { label: '„Den Stempel hänge ich an die Wand.“', reply: [zix('„Gleich neben das Gedicht! Damit jeder sieht, dass ich ehrlich bin.“'), ada('„Zumindest auf dem Papier“, murmelt Ada. Beide grinsen.')] },
        ],
      },
    ],
  } as Record<PairId, BondScene[]>,
  love: [
    {
      title: 'Ein Blick',
      lines: [
        n('Ein kleiner Kieseling rollt in den Laden, viel zu schnell für einen Stein. Er bremst zu spät.'),
        n('Bumm. Er stößt mit einem jungen Lichtwesen zusammen, das gerade seine Tasse abholt.'),
        qu('„Oh! Verzeihung! Ich bin Quarz. Ich bin sonst nicht so …“'),
        fu('„… schnell?“ Das Lichtwesen flackert verlegen. „Ich bin Funkel.“'),
        gneis('Vom Tresen knirscht Opa Gneis: „Mein Urenkel. Neunzig Jahre und kein bisschen Geduld.“'),
        eins('„Und das ist meine Nichte“, klingelt Eins-das-Leuchtet. „Sie flackert immer, wenn sie jemanden mag.“'),
        n('Funkel flackert. Sehr.'),
      ],
      echo: {},
      choices: [
        { label: '„Setzt euch doch zusammen ans Fenster.“', reply: [qu('„Zusammen? Ja! Ich meine: gern. Ich meine …“'), fu('„Er meint ja“, sagt Funkel und schwebt voraus.')] },
        { label: '„Nichts passiert. Ich bringe euch zwei Tee.“', reply: [n('Die beiden setzen sich in verschiedene Ecken des Fensterplatzes. Nach zehn Minuten sitzen sie in der Mitte.')] },
      ],
    },
    {
      title: 'Der gleiche Tee',
      lines: [
        n('Quarz und Funkel sind wieder da. Am Fensterplatz, wie beim letzten Mal.'),
        qu('„Ich nehme ein Leises Licht.“'),
        fu('„Ich auch!“'),
        qu('„Du auch?“'),
        fu('„Du auch!“'),
        n('Beide sehen schnell aus dem Fenster. Draußen ist nichts Besonderes. Sie sehen trotzdem sehr lange hin.'),
      ],
      echo: {
        'love:0:1': fu('„Heute setze ich mich gleich in die Mitte. Das spart Zeit.“'),
      },
      choices: [
        { label: '„Eine große Kanne für zwei?“', reply: [qu('„Für zwei“, wiederholt Quarz, als hätte er gerade ein neues Wort gelernt.'), n('Funkels Licht fällt durch den Kristall auf seinem Kopf und malt einen Regenbogen auf den Tisch.')] },
        { label: '„Zwei Tassen, ganz wie ihr wollt.“', reply: [n('Quarz schiebt seine Tasse einen Zentimeter näher zu Funkel. Funkel schiebt ihre zwei Zentimeter näher.'), qu('„Kieselinge sind langsam“, flüstert er. „Aber nicht in allem.“')] },
      ],
    },
    {
      title: 'Zwei Familien',
      lines: [
        gneis('Opa Gneis räuspert sich. Es klingt wie ein kleiner Erdrutsch. „Ein Stein und ein Licht. Wie soll das gehen?“'),
        eins('„Lichter verblassen, Gneis“, klingelt Eins leise. „Steine bleiben ewig. Einer von beiden wird allein sein.“'),
        qu('„Wir haben darüber geredet“, sagt Quarz. „Sehr schnell. Also für einen Stein.“'),
        n('Funkel flackert unsicher und sieht dich an.'),
      ],
      echo: {
        'ada_eins:2:0': eins('„Wobei … ich dachte auch, ich verblasse. Und jetzt bin ich ein Leuchtfeuer.“'),
        'zix_gneis:2:0': gneis('„Wobei … die Vexari und ich passen auch nicht zusammen. Und doch.“'),
      },
      choices: [
        { label: '„Liebe hat ihr eigenes Tempo.“', reply: [gneis('Opa Gneis schweigt sehr lange. Dann: „Das stimmt. Bei mir ging es damals auch zu schnell. Zweihundert Jahre bis zum ersten Kuss.“'), eins('Eins-das-Leuchtet klingelt vor Lachen. „Dann geben wir den beiden etwas Zeit. Aber keine zweihundert Jahre.“')] },
        { label: '„Wenn Licht durch Kristall fällt, entsteht ein Regenbogen.“', reply: [n('Funkel schwebt hinter Quarz. Ihr Licht fällt durch seinen Kristall, und ein Regenbogen spannt sich über den ganzen Tresen.'), gneis('Opa Gneis sieht lange hin. „Na gut“, knirscht er. „Das ist ein Argument.“')] },
      ],
    },
    {
      title: 'Der Antrag',
      lines: [
        n('Quarz rollt hinter den Tresen. Er ist so aufgeregt, dass er ein bisschen vibriert.'),
        qu('„Ich habe einen Ring geschliffen. Aus meinem eigenen Kristall. In drei Wochen! Das ist Rekord für einen Stein.“'),
        qu('„Heute frage ich sie. Aber ich brauche den perfekten Tee. Du kennst sie doch. Was soll ich ihr bringen?“'),
      ],
      echo: {
        'love:1:0': qu('„Seit der Kanne für zwei denke ich an nichts anderes.“'),
        'love:2:1': qu('„Und der Ring soll Regenbögen machen. Wie du gesagt hast.“'),
      },
      choices: [
        { label: '„Leises Licht. Euer erster gemeinsamer Tee.“', reply: [n('Quarz stellt die Tasse vor Funkel. Der Ring liegt auf der Untertasse.'), fu('Funkel erkennt den Tee sofort. Ihr Licht fällt in den Ring, und der Kristall glüht in allen Farben. „Ja. Ja! Natürlich ja!“'), n('Der ganze Laden applaudiert. Opa Gneis wischt sich etwas aus dem Auge. Bestimmt nur Staub.'), qu('„Die Hochzeit feiern wir hier. Morgen! Ist das zu schnell?“')] },
        { label: '„Geoden-Grüner. Da steckt deine Familie drin.“', reply: [fu('„Der Tee von deinem Uropa?“ Funkel lacht leise. „Dann fragst du mich ja mit deiner ganzen Familie.“'), qu('„Funkel … willst du?“'), fu('Ihr Licht fällt in den Ring, und er glüht in allen Farben. „Ja!“'), n('Opa Gneis nickt. Es dauert eine Minute, aber alle sehen es.'), qu('„Die Hochzeit feiern wir hier. Morgen! Ist das zu schnell?“')] },
        { label: '„Photonenglanz. Er schmeckt wie Sonnenaufgang.“', reply: [qu('„Ein Sonnenaufgang. Für einen Anfang.“'), fu('Funkel hält den Ring in ihr Licht. Der Laden füllt sich mit Regenbögen. „Ja, Quarz. Tausendmal ja.“'), n('Eins-das-Leuchtet strahlt so hell, dass alle Gäste die Augen zukneifen. Vor Freude.'), qu('„Die Hochzeit feiern wir hier. Morgen! Ist das zu schnell?“')] },
      ],
    },
    {
      title: 'Die Teehochzeit',
      lines: [
        n('Der Laden ist geschmückt. Über dem Tresen hängen Girlanden aus kleinen Teetassen, auf jeder Untertasse liegt ein Blütenblatt.'),
        n('Kandis, die Küchenkatze, trägt die Ringe auf einem Kissen herein. Sie tut so, als wäre das ihre Idee gewesen.'),
        ada('Ada steht in ihrer alten Uniform vor dem Paar. „Als Kapitänin dieser Station darf ich trauen. Das habe ich in dreißig Jahren noch nie gemacht.“'),
        ink('Ink liest ein Gedicht vor. Es heißt „Regenbogen“ und ist ausnahmsweise kurz.'),
        blubb('Blubb weint so sehr, dass er ein bisschen kleiner wird. „Ich weine immer bei Hochzeiten. Blubb.“'),
        gneis('„Mein Urenkel“, knirscht Opa Gneis stolz. „Endlich hat die Eile etwas Gutes gebracht.“'),
      ],
      echo: {
        'love:3:0': fu('„Ich trinke heute nur Leises Licht. Den ganzen Tag.“'),
        'zix_gneis:2:1': zix('Z’ix hat die Hochzeit bezahlt. Sie behauptet, es sei ein Geschäft. Niemand glaubt ihr.'),
      },
      choices: [
        { label: '„Auf Quarz und Funkel!“', reply: [n('Alle heben die Tassen. Funkel leuchtet durch Quarz’ Kristall, und für einen Augenblick ist der ganze Laden ein Regenbogen.'), n('Klick. Jemand hat ein Foto gemacht. Es kommt ins Album.')] },
        { label: '„Und jetzt: Tee für alle!“', reply: [n('Du brühst die größte Kanne, die du hast. Z’ix schenkt ein, Opa Gneis wartet, bis der Tee die richtige Temperatur hat. Alle warten mit.'), n('Klick. Jemand hat ein Foto gemacht. Es kommt ins Album.')] },
      ],
    },
    {
      title: 'Glimmer',
      lines: [
        n('Quarz und Funkel kommen herein. Zwischen ihnen rollt etwas sehr Kleines, das leise leuchtet.'),
        fu('„Darf ich vorstellen? Das ist Glimmer.“'),
        qu('„Ein Kiesel mit Licht drin. So etwas gab es noch nie.“'),
        gl('„Pip!“'),
        gneis('Opa Gneis rutscht so schnell vom Hocker, wie man es noch nie gesehen hat. Fast zwei Minuten. „Mein Ururenkel.“'),
        eins('Eins-das-Leuchtet schwebt ganz nah heran. „Und meine Großnichte. Sie leuchtet genau wie wir.“'),
      ],
      echo: {},
      choices: [
        { label: '„Willkommen im Teehaus, Glimmer.“', reply: [gl('„Pip! Pip!“'), n('Glimmer rollt einmal um die Kanne herum und schläft dann zufrieden neben ihr ein. Ab jetzt kommt die kleine Familie öfter vorbei.')] },
        { label: '„Ein Fingerhut warme Milch für die Kleine?“', reply: [n('Glimmer trinkt den Fingerhut leer und leuchtet danach eine Spur heller.'), fu('„Jetzt hat sie einen Lieblingsladen“, sagt Funkel. „Wie ihre Eltern.“')] },
      ],
    },
  ] as BondScene[],
  /** Was Freunde übereinander erzählen: je Paar [Sätze von a über b, Sätze von b über a], je Stufe einer. */
  gossip: {
    blubb_ink: [
      ['Ink hat heute einen Hocker für mich frei gehalten. Alle drei sogar.', 'Ich bin an der Seite immer noch ein bisschen blau. Ink sagt, es steht mir.', 'Ink und ich schreiben jetzt jede Woche an Mama. Sie antwortet in Gelee.'],
      ['Blubb erinnert mich ans Meer. Etwas Schöneres kann ich über niemanden sagen.', 'Wenn Blubb neben mir sitzt, mache ich keine Tinte mehr. Fast nie.', 'Blubbs Mama hat mir geschrieben. In Reimen! Sie lernt schnell.'],
    ],
    ada_eins: [
      ['Eins hat mir gestern siebenundvierzig Sterne vorgestellt. Ich habe wunderbar geschlafen.', 'Eins und ich hören zusammen auf. Ganz langsam. So ist es besser.', 'Heute Abend besuche ich Eins am Leuchtfeuer. Mit zwei Tassen.'],
      ['Ada kann nachts nicht schlafen. Dann leuchte ich etwas leiser für sie.', 'Ada sagt, wir sind zwei alte Laternen. Ich finde, wir leuchten noch ganz gut.', 'Ich bin jetzt das Leuchtfeuer der Station. Ada hat mich ernannt. Mit Stempel.'],
    ],
    zix_gneis: [
      ['Ich mache Geschäfte mit einem Stein. Sag das bloß nicht meiner Familie.', 'Gneis hat mir beigebracht, fünf Minuten auf Tee zu warten. Es war die längste Woche meines Lebens.', 'Gneis und ich teilen uns jetzt immer eine Kanne. Ich bezahle. Meistens.'],
      ['Die Vexari redet schnell. Aber sie meint es gut.', 'Wir haben über Zeit gestritten. Drei Stunden lang. Für sie war es eine Ewigkeit.', 'Die Vexari schenkt ein, ich warte. So ist es richtig.'],
    ],
    ada_gneis: [
      ['Gneis und ich spielen Schach. Das könnte ein paar Jahre dauern.', 'Ein Zug pro Tag. Ich zähle die Stunden, Gneis die Jahrhunderte.', 'Unser Schachbrett steht jetzt für immer hier. Frag ruhig, wie es steht.'],
      ['Die Kapitänin glaubt, sie hätte Geduld. Niedlich.', 'Ich habe heute einen Zug gemacht. Die Kapitänin hat geklatscht.', 'Die Partie endet nie. Das ist das Schöne daran.'],
    ],
    blubb_eins: [
      ['Wenn Eins vorbeischwebt, leuchte ich! Von innen! Blubb!', 'Ich habe keine Angst mehr im Dunkeln. Fast keine. Eins passt auf.', 'An Regenabenden bleibt Eins extra lange. Wegen mir. Und ein bisschen wegen dem Tee.'],
      ['Blubb ist die schönste Lampe, durch die ich je geschienen habe.', 'Blubb und ich kennen jetzt jeder ein Geheimnis des anderen.', 'Mit Blubb wird jeder Regenabend hell.'],
    ],
    zix_ada: [
      ['Die Kapitänin hat meine Ärmel kontrolliert. Alle vier. Sehr gründlich.', 'Ich melde jetzt alles. In großer Schrift. Es fühlt sich seltsam an.', 'Offizielle Lieferantin der Station! Mit Stempel! Ich trage ihn immer bei mir.'],
      ['Z’ix hat vier Ärmel. Ich habe nachgezählt. Als Kapitänin muss ich so etwas wissen.', 'Auf Deck drei riecht es immer noch nach Pfeffer. Ich habe mich daran gewöhnt.', 'Z’ix ist jetzt unsere offizielle Lieferantin. Die beste, die wir je hatten.'],
    ],
  } as Record<PairId, [string[], string[]]>,
  birthday: {
    bubble: '{name} hat heute Geburtstag',
    toast: 'Heute hat {name} Geburtstag! Schau mal am Tresen vorbei.',
    title: 'Geburtstag von {name}',
    cake: 'Geburtstagstorte',
    lines: {
      crew: 'Ihr habt daran gedacht? Auf der Station feiert man Geburtstage normalerweise mit einem Alarmtest.',
      glorbs: 'Blubb! Heute bin ich ein Jahr älter! Auf Glorbisch heißt das: ein Bläschen größer.',
      vexari: 'Geburtstag? Auf Vexar muss man an seinem Geburtstag allen anderen etwas bezahlen. Ein schrecklicher Brauch.',
      lumids: 'Heute ist der längste Tag des Jahres. An so einem Tag wurde ich angezündet.',
      pebbles: 'Mein dreihundertvierundsiebzigster. Oder der dreihundertsiebenundvierzigste. Ab zweihundert zählt man nicht mehr so genau.',
      squids: 'Der achte August. Acht Arme. Zufall? Meine Mutter sagt: nein.',
    } as Record<SpeciesId, string>,
    cheers: ['„Alles Gute!“, ruft {name} vom anderen Ende des Tresens.', '{name} hat heimlich eine Karte gemalt.', '{name} singt mit. Ein bisschen schief, aber von Herzen.'],
    choices: [
      { label: '„Ein Stück Torte für alle!“', reply: 'Du schneidest die Torte an. Jeder am Tresen bekommt ein Stück, {name} das größte.' },
      { label: '„Dein Lieblingstee geht heute aufs Haus.“', reply: '{name} nimmt die Tasse und lächelt still. „Das ist das schönste Geschenk.“' },
    ],
    done: 'Du hast {name} heute schon gratuliert. Die Torte ist trotzdem noch da.',
  },
  dice: {
    label: 'Sonntags-Würfelrunde',
    win: {
      crew: 'Ada gewinnt die Würfelrunde. Sie behauptet, Kapitäninnen würfeln eben präziser.',
      glorbs: 'Blubb gewinnt! Er hat den Würfel kurz verschluckt, aber das zählt nicht als Schummeln.',
      vexari: 'Z’ix gewinnt die Würfelrunde. Mit vier Händen würfelt es sich schneller. Beweisen kann es niemand.',
      lumids: 'Eins-das-Leuchtet gewinnt. Die Augen auf dem Würfel haben heller geleuchtet. Aus Versehen, angeblich.',
      pebbles: 'Opa Gneis gewinnt die Würfelrunde. Sein Wurf von letztem Sonntag ist gerade gelandet.',
      squids: 'Ink gewinnt und schreibt sofort ein Gedicht darüber. Es reimt sich auf „Sechs“. Irgendwie.',
    } as Record<SpeciesId, string>,
  },
  chess: {
    label: 'Schachpartie von Ada und Opa Gneis',
    status: 'Partie {game}, Zug {move} von {total}.',
    moves: [
      'Ada hat gezogen. Opa Gneis denkt noch nach.',
      'Opa Gneis hat einen Bauern bewegt. Um einen halben Zentimeter.',
      'Ada tut so, als würde sie nicht aufs Brett schauen.',
      'Ein Springer steht gefährlich nah an Adas Dame. Gneis lächelt steinern.',
      'Neben dem Brett liegt ein Zettel von Ada: „Nicht anfassen. Ich denke.“',
      'Opa Gneis hat geseufzt. Bei ihm dauert das vier Minuten.',
      'Auf dem Brett wächst Moos. Gneis sagt, das gehört zur Strategie.',
      'Ada hat ihren Turm zurückgezogen. Taktisch, sagt sie.',
      'Beide haben gleichzeitig nach der Kanne gegriffen und dann vergessen, wer dran ist.',
      'Es wird ernst. Die anderen Gäste flüstern nur noch.',
    ],
    result: {
      crew: 'Ada gewinnt! Opa Gneis gratuliert ihr, in ungefähr einer Stunde. Morgen beginnt die nächste Partie.',
      pebbles: 'Opa Gneis setzt Ada schachmatt und gießt ihr den Tee ein. Morgen beginnt die nächste Partie.',
      draw: 'Remis. Beide behaupten, sie hätten gewinnen können. Morgen beginnt die nächste Partie.',
    },
  },
};
