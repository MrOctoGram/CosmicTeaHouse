// v1.20 Das Große Fest (Deutsch): Einladungen, Fest in fünf Akten, Abspann, Neuer Aufguss, Krümels Lehrjahr.
import type { Speaker } from './story.de';
import type { InviteId } from '../game/finale';

export type FestSpeaker = Speaker | 'critic';
export interface FestLine { who: FestSpeaker; text: string }
export interface FestChoice { label: string; reply: FestLine[] }
export interface KruemelChapter { title: string; lines: FestLine[]; choices: FestChoice[]; page: { title: string; text: string } }
export interface InviteText { goal: string; reply: FestLine[] }

const ada = (text: string): FestLine => ({ who: 'crew', text });
const bit = (text: string): FestLine => ({ who: 'bitter', text });
const opa = (text: string): FestLine => ({ who: 'opa', text });
const kr = (text: string): FestLine => ({ who: 'kruemel', text });
const nar = (text: string): FestLine => ({ who: 'narr', text });
const cri = (text: string): FestLine => ({ who: 'critic', text });

export const festDe = {
  button: 'Großes Fest',
  title: 'Das Große Fest',
  critic: 'Monsieur Infusé',
  aufguss: '{n}. Aufguss',
  lockAufguss: 'Erreiche den {n}. Aufguss',
  lockFest: 'Feiere das Große Fest',
  // Einladungen
  prep: {
    title: 'Einladungen zum Großen Fest',
    intro: 'Ada hat in Opas Rezeptbuch eine leere Seite gefunden. Darüber steht nur: »Für das große Fest.« Ihr Vorschlag: Wenn das Teehaus zum Großen Teehaus der Galaxis wird, feiern wir. Mit allen.',
    note: 'Gefeiert wird bei 2.000 Reisemarken, so oder so mit allen. Wer vorher zusagt, hält eine eigene Rede und bringt ein Geschenk mit. Spätere Zusagen kommen per Post.',
    progress: '{n} von {total}',
    accepted: 'Zugesagt',
    open: 'Eingeladen',
    gift: 'Bringt mit: {name}',
    reply: 'Antwort lesen',
    count: '{n} von {total} haben zugesagt',
    marks: 'Weg zum Großen Teehaus: {n} von {goal} Reisemarken',
    toast: 'Ada hat eine Idee: ein großes Fest für alle! Die Einladungen liegen bereit.',
    doneToast: '{name} hat zur Einladung zugesagt!',
    goal: 'Einladungen: {n} von {total} zugesagt',
    look: 'Einladungen',
  },
  invites: {
    crew: { goal: 'Erledigt: Ada schreibt die Gästeliste.', reply: [ada('Gästeliste: alle. Fertig. Das war einfach.'), ada('Schwierig wird nur, Stühle für Opa Gneis zu finden. Kieselinge sind schwer.')] },
    glorbs: { goal: 'Backe {n} Kekse', reply: [{ who: 'glorbs', text: 'Ein Fest? Mit Keksen? Ich komme. Ich komme zweimal, wenn das geht. Blubb!' }] },
    vexari: { goal: 'Erfülle {n} Bestellungen', reply: [{ who: 'vexari', text: 'Eine Einladung, kostenlos? Ich habe sie dreimal auf versteckte Gebühren geprüft.' }, { who: 'vexari', text: 'Keine gefunden. Unerhört. Ich komme.' }] },
    lumids: { goal: 'Fange {n} Sternschnuppen', reply: [{ who: 'lumids', text: 'Wir bringen Licht mit. Viel Licht. Bitte Sonnenbrillen für die Kieselinge bereitlegen.' }] },
    pebbles: { goal: 'Spiele eine Runde im Kräutergarten', reply: [{ who: 'pebbles', text: 'Ein Fest. Hm. Ich mache mich gleich auf den Weg.' }, { who: 'pebbles', text: 'Dann bin ich pünktlich da. Ungefähr.' }] },
    squids: { goal: 'Angle {n} Fische', reply: [{ who: 'squids', text: 'Ich schreibe ein Gedicht dafür. Es wird lang. Es wird nass. Es wird wunderschön.' }] },
    bitter: { goal: 'Gewinne eine Piratenmission', reply: [bit('Ein Fest. Mit Gästen. Ohne Kanonen.'), bit('… Na gut. Aber ich bring Feuerwerk mit. Das ist fast wie Kanonen.')] },
    kruemel: { goal: 'Spiele eine Runde „Tassen einsammeln“', reply: [kr('Ich darf auch kommen? Echt jetzt? Ich bring Kekse mit! Und ich räum hinterher auf! Vielleicht!')] },
    critic: { goal: 'Erfülle einen Wunsch von Monsieur Infusé', reply: [nar('Monsieur Infusé liest die Karte zweimal, steckt sie in die Brusttasche und nickt.'), cri('Ich werde da sein. Ohne Notizbuch. Sagen Sie es niemandem.')] },
  } as Record<InviteId, InviteText>,
  bitterCalm: 'Fange eine Sternschnuppe (Piratenalarm ist aus)',
  names: { bitter: 'Käpt’n Bitterblatt', kruemel: 'Krümel', critic: 'Monsieur Infusé' } as Record<'bitter' | 'kruemel' | 'critic', string>,
  gifts: {
    festFrame: { name: 'Opas Foto, gerahmt', desc: 'Mit einem Zettel von Ada: »Damit er mitfeiern kann.«' },
    jellyLamp: { name: 'Glibber-Lampion', desc: 'Leuchtet grün und wackelt, wenn jemand lacht.' },
    emberBell: { name: 'Glutglocke', desc: 'Klingt warm. Z’ix sagt, sie ist unbezahlbar, und hat trotzdem den Preis abgeknibbelt.' },
    garland: { name: 'Lichtgirlande', desc: 'Jedes Licht ist ein kleiner Lumide, der beschlossen hat zu bleiben.' },
    druse: { name: 'Kristalldruse', desc: 'Opa Gneis hat zehntausend Jahre auf sie aufgepasst. Jetzt bist du dran.' },
    mobile: { name: 'Tintenfisch-Mobile', desc: 'Acht Arme, acht Sterne, und es dreht sich immer zum Fenster.' },
    wheelClock: { name: 'Steuerrad-Uhr', desc: 'Aus dem alten Steuerrad der Schwarzen Kanne. Geht immer ein bisschen nach Piratenzeit.' },
    cinnamonJar: { name: 'Krümels Zimtglas', desc: 'Halb leer. Krümel schwört, er hat nur probiert.' },
    goldCup: { name: 'Goldene Teetasse', desc: 'Ein Pokal von Monsieur Infusé. Eingraviert: »Hors catégorie.«' },
  },
  giftHint: 'Kommt mit der Zusage von {name} zum Großen Fest.',
  photoName: 'Das Große Fest',
  photoHint: 'Feiere das Große Fest.',
  // Bereit
  ready: {
    title: 'Alles ist bereit',
    text: 'Zweitausend Reisemarken. Überall in der Galaxis spricht man vom Großen Teehaus. Die Lampions hängen, die Tassen stehen bereit, und Ada zupft schon zum dritten Mal die Tischdecke gerade.',
    textAgain: 'Wieder zweitausend Reisemarken. Krümel steht seit dem Morgen in der Küche und will niemanden hineinlassen.',
    hint: 'Das Fest dauert etwa fünf Minuten, mit Ton am schönsten. Du kannst jederzeit überspringen und es später im Geschichtenbuch wiederholen.',
    start: 'Fest beginnen',
    later: 'Später',
    toast: 'Alles ist bereit für das Große Fest!',
    goal: 'Das Große Fest wartet auf dich',
  },
  // Die Bühne
  stage: {
    acts: ['Ankunft', 'Der Große Aufguss', 'Trinksprüche', 'Sternenfeuerwerk', 'Das Festfoto'],
    next: 'Weiter',
    skip: 'Überspringen',
    skipAct: 'Akt überspringen',
    pourHint: 'Tippe jede Tasse an, um einzugießen.',
    poured: '{n} von {total} eingegossen',
    fireHint: 'Tippe in den Himmel!',
    fireLeft: 'Noch {n} Raketen',
    snap: 'Auslösen',
    savePhoto: 'Als Bild speichern',
    toCredits: 'Weiter zum Abspann',
    photoCaption: 'Das Große Fest · {date}',
    toastChoose: 'Dein Trinkspruch',
    yourGuests: 'Deine Gäste',
  },
  arrive: {
    intro: [nar('Über der Station geht die Sonne unter. Einer nach dem anderen leuchten die Lampions auf.'), ada('Sie kommen! Kanne, Haltung! Du dampfst schief.')],
    lines: {
      crew: 'Ich hab die Gästeliste dreimal geprüft. Alle kommen. Sogar Monsieur Infusé, und der kommt sonst nie pünktlich.',
      glorbs: '{cups} Tassen hab ich bei dir getrunken. Ich hab mitgezählt. Blubb!',
      vexari: 'Ich habe ausgerechnet, was ein Abend wie dieser wert ist. Ergebnis: unbezahlbar. Ich bin entsetzt.',
      lumids: 'Für dich haben wir {stars} Sternschnuppen leuchten lassen. Heute leuchten wir nur zum Spaß.',
      pebbles: 'Ein Kieseling lebt zehntausend Jahre. An diesen Abend werde ich mich an jedem davon erinnern.',
      squids: 'Man erzählt sich, du hast einen {fish} gefangen. Ich habe ein Gedicht darüber geschrieben. Acht Strophen.',
      squidsNoFish: 'Ich habe ein Gedicht mitgebracht. Acht Strophen, eine für jeden Arm.',
      bitter: 'Ich hab angeklopft. Früher bin ich einfach reingekommen. Mit Kanonen.',
      kruemel: 'Ich hab Kekse mitgebracht. Ich hab unterwegs nur vier gegessen. Fünf.',
      critic: '{n} Kritikersterne habe ich diesem Haus verliehen. Heute verleihe ich keine. Heute trinke ich nur.',
    } as Record<InviteId | 'squidsNoFish', string>,
  },
  pour: {
    intro: [ada('Opa hat immer gesagt: zwei Tassen, nie nur eine. Heute sind es ein paar mehr.')],
    blend: 'Der Große Aufguss duftet nach {list}. Nach allen, die hier sitzen.',
    outro: [ada('Auf das Große Teehaus!')],
  },
  toast: {
    lines: {
      bitter0: 'Letztes Mal haben wir auf den Alten getrunken. Heute trinke ich auf dich. Er hätte gewollt, dass jemand wie du seine Kanne bekommt.',
      bitter1: 'Du hast mir einen Platz am Tresen angeboten. Ich sitz immer noch drauf. Mit Blick auf den Steg. Danke.',
      critic: 'Ich habe in hundert Systemen Tee getrunken. Nirgends hat man mir so gut zugehört wie hier. Auf das Haus!',
      squids: '„Ein Laden, so klein wie ein Teelöffel. Ein Herz, so groß wie ein Ozean. Und immer ist die Kanne warm.“ Das war Strophe eins.',
      glorbs: 'Ich sag nur eins: Blubb. Und das heißt bei uns: für immer.',
      vexari: 'Ich habe nie ein Geschäft gemacht, bei dem beide Seiten gewinnen. Bis zu diesem hier.',
      lumids: 'Licht wird schwächer, je weiter es reist. Deins nicht.',
      pebbles: 'Ich bin langsam. Aber ich bin geblieben. Das ist das größte Lob, das ein Stein machen kann.',
      kruemel: 'Ich bin nicht gut in Reden. Darum hab ich Kekse gebacken. Die reden für mich.',
      crew: 'Opa hat ein Buch geschrieben, damit wir die Leute finden, die dazugehören. Schaut euch um. Wir haben sie gefunden.',
    } as Record<string, string>,
    page: [
      nar('Ein Tropfen Festtee fällt auf die leere Seite in Opas Buch. Langsam erscheint Schrift.'),
      opa('»Wenn ihr das lest, ist das Haus voll. Dann ist es kein Laden mehr, sondern ein Zuhause.«'),
      opa('»Ich hab immer gesagt, man braucht zwei Tassen. Ich hab mich verzählt. Man braucht so viele, wie Leute kommen. Gießt nach. Und hebt eine für mich auf.«'),
      ada('Er hat sich nie verzählt. Er wollte nur, dass wir selbst draufkommen.'),
    ],
    choices: [
      { label: '„Auf alle, die unterwegs sind.“', reply: [nar('Alle heben ihre Tassen. Draußen zieht ein Lieferschiff vorbei und blinkt dreimal.')] },
      { label: '„Auf die nächste Tasse.“', reply: [bit('Gut gesagt. Die nächste ist immer die beste.'), nar('Jemand stellt leise eine Tasse mehr auf den Tresen. Für Opa.')] },
    ] as FestChoice[],
  },
  fire: {
    intro: [bit('Krümel! Die Raketen!'), kr('Aye, Käpt’n! … Welcher Knopf war das nochmal?')],
    outro: [nar('Über der Station blüht der Himmel in allen Farben, in denen du je gereist bist.')],
  },
  photo: {
    intro: [ada('Alle zusammenrücken! Die Kanne in die Mitte! Opa Gneis, bitte nicht so langsam lächeln!')],
  },
  // Abspann
  credits: {
    title: 'Orbit & Oolong',
    subtitle: 'Ein Teehaus am Rand der Galaxis',
    shop: 'Das Teehaus von {name}',
    numbers: 'Deine Reise in Zahlen',
    stat: {
      journeys: 'Sternenreisen', sectors: 'Besuchte Sektoren', earned: 'Teeblätter insgesamt', cups: 'Ausgeschenkte Tassen', stars: 'Gefangene Sternschnuppen',
      fish: 'Fischarten im Lexikon', cookies: 'Gebackene Keksrezepte', pirates: 'Piratensiege', critic: 'Kritikersterne', chapters: 'Gelesene Kapitel', invites: 'Zusagen zum Fest',
    },
    favorites: 'Deine Lieblinge',
    loyal: 'Treuester Stammgast: {name} ({n} Tassen)',
    rare: 'Seltenster Fang: {fish}',
    answer0: 'Du wolltest wissen, wer B. ist.',
    answer1: 'Du hast erst mal Tee gekocht.',
    cast: 'Mitwirkende',
    roles: {
      crew: 'Stationscrew. Hat die Gästeliste geschrieben.',
      glorbs: 'Glorb. Zählt jede Tasse.',
      vexari: 'Händlerin aus der Glutwolke. Unbezahlbar.',
      lumids: 'Lumide. Leuchtet heute zum Spaß.',
      pebbles: 'Kieseling. Erinnert sich an alles.',
      squids: 'Tintling. Dichter mit acht Armen.',
      bitter: 'Lieferschiff Schwarze Kanne. Zu viel Zimt.',
      kruemel: 'Schiffsjunge. Bald mehr.',
      critic: 'Teekritiker. Heute ohne Notizen.',
      opa: 'In liebevoller Erinnerung.',
      pot: 'Du.',
    } as Record<string, string>,
    potName: 'Die Kanne',
    makers: 'Gemacht von',
    makerLines: ['Ein Spiel von Tom Tausend', 'Gebaut mit Claude', 'Musik und Klänge: live im Browser erzeugt'],
    testersHead: 'Danke an unsere Testerinnen und Tester',
    testers: ['Kersten', 'Amina', 'Amelie', 'Jasmin', 'Lucas', 'Marvin'],
    thanks: 'Danke fürs Spielen.',
    tapHint: 'Tippen zum Weiterblättern',
  },
  post: {
    lines: [
      nar('Ein paar Tage später. Der Laden ist aufgeräumt, die Lampions hängen noch. Es klopft.'),
      kr('Hallo. Ich bin’s. Die Käpt’n sagt, ich soll mal was Richtiges lernen. Sie hat gesagt, hier lernt man das Beste.'),
      kr('Ich kann fegen. Und Kekse essen. Und ich lerne schnell. Meistens.'),
      ada('Klingt, als hätten wir einen Lehrling. Was meinst du, Kanne?'),
    ],
    linesAgain: [
      nar('Die letzten Gäste sind gegangen. Krümel wischt die Festtafel ab und summt den Festwalzer, falsch, aber mit Hingabe.'),
      ada('Noch ein Aufguss? Die Blätter geben noch was her.'),
    ],
    question: 'Wie geht es weiter?',
    keep: { title: 'Weiter Tee kochen', desc: 'Alles läuft weiter wie bisher. Der Neue Aufguss wartet in der Sternenreise, wann immer du willst.' },
    steep: { title: 'Neuer Aufguss', desc: 'Der Laden beginnt neu, mit allem, was du gelernt hast. Eine neue Farbpalette und Krümels Lehrjahr warten.' },
  },
  steep: {
    title: 'Neuer Aufguss',
    intro: 'Oolong wird mehrfach aufgegossen, und jeder Aufguss schmeckt anders. Dein Teehaus beginnt noch einmal von vorn, diesmal mit Rückenwind.',
    keepHead: 'Bleibt',
    keep: ['Tagebuch-Einträge, Talente und Werkzeuge', 'Erfolge, Geschichten, Album, Lexikon und Keksrezepte', 'Teekeller, Vorratskammer und Piraten-Fortschritt', 'Alle Kosmetik, besuchte Sektoren, Fest-Geschenke und Musik'],
    resetHead: 'Beginnt neu',
    reset: ['Teeblätter, Gebäude und Upgrades', 'Reisemarken, Lebensverdienst und Teeschatz'],
    bonus: 'Aufgussstärke: Jedes gefeierte Fest gibt dauerhaft +{pct} Produktion. Danach: {x}.',
    nextGoal: 'Das nächste Fest steigt, sobald dein Teehaus {n} Reisemarken erreicht.',
    palette: 'Neue Farbpalette: {name}',
    confirm: 'Neuen Aufguss beginnen',
    cancel: 'Noch nicht',
    done: 'Der {n}. Aufguss beginnt. Krümel steht schon mit dem Besen bereit.',
    journeyHead: 'Neuer Aufguss',
    journeyText: 'Das Große Fest ist gefeiert. Wenn du magst, beginnt dein Teehaus neu, mit allem, was du gelernt hast.',
    journeyButton: 'Neuen Aufguss ansehen',
    bonusShort: 'Aufgussstärke ×{x}',
  },
  palettes: ['Abendrot', 'Mondtau', 'Kirschblüte', 'Sternengold'],
  // Krümels Lehrjahr
  kruemel: {
    head: 'Krümels Lehrjahr',
    book: 'Krümels Rezeptbuch',
    sub: 'Krümel lernt bei dir, und ihr schreibt zusammen ein neues Rezeptbuch.',
    readyToast: 'Krümels Lehrjahr: Ein neues Kapitel wartet.',
    hints: {
      journey: 'Brich einmal zur Sternenreise auf.',
      marks1000: 'Erreiche 1.000 Reisemarken in diesem Aufguss.',
      marks3000: 'Erreiche 3.000 Reisemarken in diesem Aufguss.',
      marks5000: 'Erreiche 5.000 Reisemarken in diesem Aufguss.',
      fest: 'Feiere das Große Fest in diesem Aufguss.',
    } as Record<string, string>,
    pageHead: 'Eine neue Seite',
    best: 'Garten {g} · Tassen {c} · Unkraut {w}',
    loyalNone: 'noch niemand',
    fishNone: 'noch keiner',
    chapters: [
      {
        title: 'Der erste Morgen',
        lines: [nar('Der neue Aufguss beginnt mit einem leeren Laden und einem Besen, der größer ist als Krümel.'), kr('Wo fang ich an? Beim Boden? Bei den Tassen? Bei den Keksen?'), ada('Opa hat jeden Morgen mit demselben Satz angefangen.')],
        choices: [
          { label: '„Sag der Kanne Guten Morgen.“', reply: [kr('Guten Morgen, Kanne! … Hat sie gerade gedampft? Sie hat gedampft!')] },
          { label: '„Fang bei den Keksen an.“', reply: [kr('Endlich versteht mich jemand.'), nar('Die Kekse sind danach weg. Der Boden ist trotzdem gefegt. Irgendwie.')] },
        ],
        page: { title: 'Erste Seite: Der Morgen', text: 'Jeder Tag beginnt mit einem Gruß an die Kanne. Sie antwortet. Man muss nur hinhören.' },
      },
      {
        title: 'Zu heiß!',
        lines: [nar('Krümel hat seinen ersten Tee ganz allein gebrüht. Er ist so heiß, dass die Tasse pfeift.'), kr('Ich wollte, dass er schnell fertig ist.'), { who: 'vexari', text: 'Für Vexari genau richtig. Für alle anderen eine Mutprobe.' }],
        choices: [
          { label: '„Geduld ist die wichtigste Zutat.“', reply: [kr('Geduld. Okay. Wie lange dauert Geduld?')] },
          { label: '„Probier einfach weiter.“', reply: [kr('Dann trink ich die Mutprobe jetzt selber.'), nar('Er hustet. Er grinst. Er brüht den nächsten.')] },
        ],
        page: { title: 'Zweite Seite: Für wen man brüht', text: 'Dein treuester Stammgast: {loyal}. Man brüht nie für sich allein. Man brüht für den, der gleich durch die Tür kommt.' },
      },
      {
        title: 'Ein Fisch zu viel',
        lines: [nar('Krümel kommt vom Steg zurück, klitschnass und stolz. Im Eimer zappelt ein winziger Fisch.'), kr('Den behalte ich! Der kommt ins Aquarium! Der heißt Käpt’n!'), ada('Weißt du noch, was B. mit ihrem ersten Kometenkarpfen gemacht hat?')],
        choices: [
          { label: '„Lass ihn frei. Er hat noch was vor.“', reply: [kr('… Genau das hat die Käpt’n auch gesagt. Wort für Wort.'), nar('Der kleine Fisch springt einmal und ist weg.')] },
          { label: '„Erzähl ihm erst von deinem Tag.“', reply: [kr('Also, Käpt’n Fisch, hör zu: Heute hab ich …'), nar('Nach einer Stunde lässt er ihn frei. Der Fisch wirkt sehr gut informiert.')] },
        ],
        page: { title: 'Dritte Seite: Am Steg', text: 'Dein seltenster Fang: {fish}. Manche Fische fängt man nur, damit man sie wieder freilassen kann.' },
      },
      {
        title: 'Der Brief',
        lines: [nar('Spät abends sitzt Krümel am Tresen und kaut auf einem Stift.'), kr('Ich schreib der Käpt’n. »Liebe Käpt’n, mir geht es gut, es gibt Kekse.« Ist das zu kurz?'), ada('Opa hat Briefe geschrieben, die nie gelesen wurden. Schreib einen, der gelesen wird.')],
        choices: [
          { label: '„Schreib ihr, was du gelernt hast.“', reply: [kr('»Ich hab gelernt, dass man der Kanne Guten Morgen sagt. Und dass Geduld eine Zutat ist.«'), nar('Drei Tage später kommt Antwort. Nur ein Satz: »Zu wenig Zimt. Stolz auf dich. B.«')] },
          { label: '„Schreib ihr, dass du sie vermisst.“', reply: [kr('Das kann ich nicht reinschreiben. Dann weint sie. Und dann schimpft sie, weil sie geweint hat.'), nar('Er schreibt es trotzdem, ganz klein, ganz unten. Drei Tage später kommt Antwort: »Ich dich auch. Nicht weitersagen. B.«')] },
        ],
        page: { title: 'Vierte Seite: Briefe', text: 'Briefe sind Tee für später. Man brüht sie auf, wenn man sie braucht.' },
      },
      {
        title: 'Allein am Tresen',
        lines: [nar('Heute bleibt der Laden einen Nachmittag lang in Krümels Händen. Du hörst von der Kanne aus zu.'), kr('Willkommen! Was darf es sein? Eiskalt, süß, kosmisch? Kommt sofort!'), { who: 'glorbs', text: 'Blubb! Fast so gut wie bei der Kanne. Blubb.' }, kr('FAST! Habt ihr das gehört? Fast!')],
        choices: [
          { label: '„Du warst großartig.“', reply: [kr('Ich weiß. Aber sag es nochmal. Langsam.')] },
          { label: '„Fast ist ein guter Anfang.“', reply: [kr('Fast ist ein guter Anfang. Das schreib ich ins Buch.')] },
        ],
        page: { title: 'Fünfte Seite: Der Tresen', text: 'Deine Bestwerte: {best}. Aber das Beste am Tresen sind die, die davor sitzen.' },
      },
      {
        title: 'Zwei Tassen',
        lines: [nar('Das zweite Große Fest ist vorbei. Die Gäste sind gegangen, die Lampions glimmen noch.'), kr('Heute hab ich den Großen Aufguss gebrüht. Allein. Und keiner hat gehustet.'), bit('Ich hab gehustet. Aber nur, weil ich gerührt war.'), nar('Krümel klappt das neue Rezeptbuch zu. Auf dem Umschlag steht in krakeliger Schrift: »Für den Nächsten.«')],
        choices: [
          { label: '„Es ist dein Buch, Krümel.“', reply: [kr('Unser Buch. Ich hab nur die Kekskrümel reingemacht.')] },
          { label: '„Gieß der Kanne einen Schluck ein.“', reply: [nar('Krümel gießt der Kanne einen Schluck ein. Sie dampft ein bisschen mehr als sonst.'), bit('Der alte Gauner wäre stolz. Auf euch beide.')] },
        ],
        page: { title: 'Letzte Seite: Für den Nächsten', text: 'Zwei Tassen, nie nur eine. Und wenn jemand vor der Tür steht: eine mehr.' },
      },
    ] as KruemelChapter[],
  },
  replay: 'Großes Fest noch einmal erleben',
  replayHint: 'Die Einladungen, das Fest und der Abspann',
  invitesBook: 'Einladungen ansehen',
};

export type FestTexts = typeof festDe;
