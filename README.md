# Orbit & Oolong

Ein gemütliches Idle-Spiel über einen Teeladen am Rand der Galaxie. Du brühst Tee für Gäste von fernen Sternen, entdeckst ihre Lieblingsrezepte und lernst ihre kleinen Geschichten kennen.

**Spielen:** https://mroctogram.github.io/cosmicteahouse/ (nach dem Merge auf `main`)

## Prototyp v0.1

- Klicken (oder gedrückt halten) an der Teekanne, sieben Gebäude mit je fünf Upgrade-Stufen
- Vier Gäste-Spezies (Stationscrew, Glorbs, Vexari, Lumiden) mit eigenen Vorlieben, Zutaten und Boni
- Brautisch und Tageskarte: Rezepte aus Basis, Temperatur und Zutaten, 16 Signaturrezepte im Rezeptbuch
- Stammgäste mit Gunst-Stufen und je zwei kurzen Geschichten
- Ereignisse: Sternschnuppen (Trinkgeld, Ansturm, Teezeremonie) und Gastrokritiker
- Komfort: Kaufmenge ×1/×10/×100/Max (Shift/Strg), Rückgängig für 10 s, „Bester Kauf“-Markierung, Amortisationszeit, nächste Ziele
- Autospeichern, Offline-Fortschritt (50 %, max. 8 h), Export/Import per Code
- Deutsch und Englisch, vier Zahlenformate (K, M, B, T, Qa, Qi … / Wörter / wissenschaftlich / technisch)
- Synthetisierte Klänge und Lo-fi-Musik per Web Audio (keine Audiodateien)
- Desktop-Layout und Hochformat für Handys, „Bewegung reduzieren“
- Prototyp-Ende bei 100 Mio. verdienten Sternmünzen: aktiv ca. 1 h, gelegentlich ca. 2 h

## Debug-Modus

`?debug` an die Adresse hängen, z. B. `…/cosmicteahouse/?debug`. Dann gibt es oben Schalter für Tempo ×10/×100, +1 h Produktion, Sternschnuppe, Kritiker und die nächste Spezies.

## Entwicklung

```bash
npm install
npm run dev      # lokaler Server
npm test         # Tests (Spiellogik, Übersetzungen, Balancing-Bot)
npm run sim      # Balancing-Simulation mit zwei Spielertypen
npm run build    # Produktions-Build nach dist/
```

Aufbau: `src/game` enthält die reine Spiellogik ohne Texte (auch vom Bot und den Tests genutzt), `src/i18n` die Übersetzungen (`en.ts` muss dieselben Schlüssel wie `de.ts` haben, ein Test prüft das), `src/ui` die Preact-Oberfläche.

## Veröffentlichung

Jeder Push auf `main` baut und veröffentlicht das Spiel über GitHub Actions auf GitHub Pages. Unter *Settings → Pages* muss als Quelle „GitHub Actions“ eingestellt sein.
