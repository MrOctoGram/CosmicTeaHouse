// Texte für v1.6 „Große Reise“: Sternenbaum, Teeschatz, Teeduft, Automatik und das Große Teehaus.

export const reiseDe = {
  branches: { shop: 'Laden', stars: 'Sterne', guests: 'Gäste', travel: 'Reise' },
  needs: 'braucht „{name}“',
  marksTotal: 'Gesammelte Marken: {n} · dauerhaft +{pct} Produktion',
  nextMark: 'Nächste Marke in {n} Sternenmünzen',
  pending: '+{n} Marken beim Aufbruch',
  pendingShort: '+{n}',
  goal: 'Großes Teehaus: {n} von {goal} Marken',
  treasure: {
    title: 'Teeschatz',
    desc: 'Übrige Marken kannst du jederzeit in den Teeschatz legen. Jede Stufe gibt dauerhaft +5 % Produktion, jede kostet etwas mehr.',
    level: 'Stufe {n} · Produktion {x}',
    buy: 'Hineinlegen · {n} Marken',
  },
  auto: {
    title: 'Automatik',
    buy: 'Fleißige Drohnen kaufen Gebäude',
    stars: 'Sternennetz fängt Sternschnuppen',
    orders: 'Bestellbutler serviert Bestellungen',
  },
  autoStar: 'Im Sternennetz gelandet: {what}',
  autoOrder: 'Der Bestellbutler hat {name} bedient: +{n}',
  autoWhat: { tip: 'Trinkgeld +{n}', rush: 'Ansturm', ceremony: 'Teezeremonie', comet: 'Goldener Komet', shower: 'Sternenregen' },
  scent: {
    title: 'Teeduft',
    stat: 'Teeduft ({n} Punkte)',
    hint: 'Teeduft wächst mit allem, was du sammelst: Erfolge, Fischarten, Keksrezepte, Ausrüstung im Gästealbum und gelesene Geschichten. Duftkerzen machen daraus Produktion.',
  },
  finale: {
    title: 'Das Große Teehaus der Galaxis',
    text: [
      'Zweitausend Reisemarken kleben jetzt im Tagebuch, eine neben der anderen, von jedem Ring und jedem Nebel.',
      'Opa Oolong blättert lange darin. Dann klappt er es zu und sagt nur: „Weißt du, was das hier geworden ist? Kein Laden mehr. Ein Zuhause, für alle, die unterwegs sind.“',
      'Überall in der Galaxis erzählen sich Reisende von der kleinen Teestube, in der immer eine Kanne warm ist. Das Große Teehaus, so nennen sie sie inzwischen.',
    ],
    thanks: 'Danke, dass du so lange mitgereist bist. Das Spiel ist hier nicht vorbei: Dein Teehaus läuft weiter, und neue Gäste sind schon unterwegs.',
    button: 'Weiter Tee kochen',
  },
};
