# Cloud-Speicher (Cloudflare Worker + D1)

Der Cloud-Speicher ist optional. Ohne ihn speichert das Spiel weiter nur lokal.
Der Worker läuft im kostenlosen Cloudflare-Tarif, ein eigener Server ist nicht nötig.

## Was gespeichert wird

- **Anonym:** ein Spielstand pro geheimem Schlüssel (125 Bit Zufall).
- **Konto:** Name, die öffentlichen Schlüssel der Passkeys, optional ein gesalzener Hash des Passwort-Nachweises,
  ein Hash des Wiederherstellungscodes und der Spielstand.
- Keine E-Mail, keine IP-Adressen, keine Tracker. Das Passwort verlässt das Gerät nie: der Browser leitet daraus
  mit PBKDF2 (310 000 Runden) einen Nachweis ab.
- Wer sein Konto löscht, löscht Name, Passkeys, Sitzungen und Spielstand sofort.

## Einrichten (ca. 10 Minuten, einmalig)

1. Auf <https://dash.cloudflare.com/sign-up> ein kostenloses Konto anlegen.
2. **Datenbank:** Im Menü *Storage & Databases → D1 SQL Database → Create* öffnen, Name `orbit-oolong`, erstellen.
   Tabellen sind nicht nötig, die legt der Worker selbst an.
3. **Worker:** *Compute (Workers) → Workers & Pages → Create → Start with Hello World* wählen, Name z. B.
   `orbit-oolong-save`, dann *Deploy*.
4. Danach *Edit code* öffnen, den ganzen Inhalt von [`worker.js`](./worker.js) hineinkopieren und *Deploy* drücken.
5. **Datenbank verbinden:** Im Worker unter *Settings → Bindings → Add → D1 database* den Variablennamen `DB`
   eintragen und die Datenbank `orbit-oolong` auswählen. Speichern.
6. Die Adresse des Workers kopieren (sie sieht so aus: `https://orbit-oolong-save.DEIN-NAME.workers.dev`) und
   zum Test `…/v1/ping` im Browser öffnen. Dort sollte `{"ok":true}` stehen.
7. Die Adresse in [`src/cloud-config.ts`](../src/cloud-config.ts) bei `CLOUD_URL` eintragen. Danach erscheint der
   Cloud-Speicher in den Einstellungen.

Passkeys funktionieren nur auf den Adressen in `DEFAULT_ORIGINS` (GitHub Pages und lokale Entwicklung).
Läuft das Spiel später auch woanders, z. B. auf einer eigenen Domain, die Adresse dort ergänzen oder im Worker
unter *Settings → Variables* eine Variable `ORIGINS` (kommagetrennt) setzen.

## Grenzen im Gratis-Tarif

- Workers: 100 000 Aufrufe pro Tag. D1: 5 Mio. Lesezugriffe und 100 000 Schreibzugriffe pro Tag, 5 GB Speicher.
- Das Spiel gleicht alle 2 Minuten und beim Verlassen ab, also grob 30 Schreibzugriffe pro Spielstunde.
  Das reicht für einige tausend Spielstunden pro Tag.
- Der Worker lässt höchstens alle 15 Sekunden einen Schreibzugriff pro Spielstand zu, Spielstände dürfen
  höchstens 256 KB groß sein, nach 8 falschen Passwörtern ist ein Konto 15 Minuten gesperrt.

## Schnittstelle

Steht oben in [`worker.js`](./worker.js). Tests: `tests/cloud-worker.test.js` (echte SQLite-Datenbank als D1-Ersatz
und ein simuliertes Passkey-Gerät).
