// Texte für v1.33 Teehaus-Ausbau.
export const houseDe = {
  title: 'Teehaus ausbauen',
  stage: 'Stufe {n} von {max}: {name}',
  names: ['Ein Raum', 'Mit Seitenräumen', 'Mit Galerie', 'Unter dem Glasdach', 'Zweites Stockwerk', 'Teehaus-Viertel', 'Kleiner Stationsring', 'Großer Stationsring', 'Mondhafen', 'Riesige Station'],
  descs: {
    2: 'Links ein Tischchen am Fenster, rechts ein Bücherregal. Die Küche bekommt eine Vorratskammer, das Gewächshaus zwei neue Beete.',
    3: 'Eine Galerie über dem Laden, eine Treppe und eine kleine Teebar. Dazu eine zweite Kochzeile mit Koch-Roboter und hängende Gärten.',
    4: 'Ein Glasdach voller Sterne, eine kleine Bühne mit Musik und eine Fensterfront in der Küche. Das Gewächshaus bekommt eine Kuppel.',
  } as Record<number, string>,
  next: 'Als Nächstes: {name}',
  needs: 'Gebäude im Teehaus: {n} von {need}',
  bonus: '+5 % Produktion je Stufe, gerade {pct}',
  build: 'Ausbauen',
  built: 'Das Teehaus ist gewachsen: {name}!',
  soon: 'Die nächsten Stufen bis zur riesigen Station sind schon in Arbeit.',
  outside: 'Von außen sieht man es auch.',
};
