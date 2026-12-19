# Inventar: was es schon gibt

Erzeugt von `tools/inventar.js` (`npm run doku`), nicht von Hand ändern. Sätze zu den Bildern und Aufnahmen: `docs/inventar/beschreibungen.json`.

Vor jedem Auftrag, der Bilder, Bildfolgen, Aufnahmen oder eine Mechanik braucht oder erzeugt: hier die passende Datei lesen und nichts beauftragen, was schon da ist, **auch nicht, wenn das Spiel es nicht benutzt** (Spalte „Benutzt in“: **unbenutzt** heißt, es liegt fertig im Ordner).

| Datei | Wofür | Einträge | davon unbenutzt |
|---|---|---|---|
| [`szenen.md`](szenen.md) | Welche Szenenbilder und Varianten eines Orts gibt es? | 54 | 5 |
| [`figuren.md`](figuren.md) | Welche Standbilder und Bildfolgen haben Spieler, Pip und die Hauptfiguren? | 59 | 28 |
| [`figuren-weitere.md`](figuren-weitere.md) | Und die Personen, die nur in einem Raum stehen (Händlerin, Wirt, Tänzer, …)? | 36 | 18 |
| [`gegenstaende.md`](gegenstaende.md) | Welche Gegenstände, Instrumente, Karten, Oberflächenbilder gibt es? | 105 | 17 |
| [`aufnahmen.md`](aufnahmen.md) | Welche Musikstücke, Einzeltöne, Stimmen gibt es? | 153 | 13 |
| [`werkstatt.md`](werkstatt.md) | Welche Mechaniken und Rätselarten gibt es, welche Probeseiten? | 32 | 0 |
| [`raeume.md`](raeume.md) | Welcher Raum hat welche Bilder, Figuren, Rätsel? | 24 | 0 |

Beschreibung fehlt bei 0 Einträgen (davon 0 Pflicht: Szenenbilder und Standbilder der Figuren). Liste: `node tools/inventar.js --luecken`.

## So findest du etwas

In der Datei nach dem Ort oder der Figur suchen (`grep -n markt docs/inventar/szenen.md`). Beispiele: „Gibt es einen Markt ohne Drehorgel?“ → `szenen.md`, Zeilen mit `markt`, Beschreibung lesen. „Welche Bildfolgen hat der Buchhändler?“ → `figuren.md`, Abschnitt „Buchhändler“. „Welche Rätselarten gibt es?“ → `werkstatt.md`.

## Eine Beschreibung ergänzen

Ein neues Medium bekommt einen Satz in `docs/inventar/beschreibungen.json` (Pfad → was man sieht oder hört, sachlich, mit dem, was es von seinen Varianten unterscheidet; Muster mit `*` gelten für Gruppen, ein genauer Pfad geht vor). Danach `npm run doku`. Ohne Satz für ein Szenenbild oder ein Standbild einer Figur wird `npm test` rot. Die Sätze zu Bildern und Aufnahmen pflegt der Strang `medien`.

## Wie „benutzt“ ermittelt wird, und wo es täuschen kann

- Aus den geladenen Daten (`raeume.js`, `data.js`): jede Zeichenkette, die ein Dateipfad ist, mit ihrem Pfad in den Daten (`markt.bild`, `theater_aussen.bilder[0 (wenn plakat_ab)].bild`, `GEGENSTAENDE.plakat.bild`). Dazu Wege ohne `audio/` und `.mp3` (`stuecke/…`).
- Aus dem Code: der vollständige Pfad als Text in den Skripten (`skripte.json`), `welt.css`, `index.html`, `manifest.webmanifest`, `rechtliches.html`; Kommentare zählen nicht.
- Ausdrückliche Regeln für zusammengesetzte Pfade: `img/fig/<name>.webp` (Feld `figur…` eines Ortes, Sprecher in `FIG` in `app.js` oder der Name als Zeichenkette in einer Datei, die `img/fig/` zusammensetzt), ein Ordner, den eine Zeichenkette im Code ganz nennt, bloße Anfänge wie `img/szene`, Töne aus `audio/spiel/index.json`.
- Treffer nur in `werkstatt/`, `tests/` oder `docs/` zählen **nicht**: sie stehen als „nur Werkstatt“, „nur Test“, „nur Doku“ bei den unbenutzten.
- Täuschen kann es: (1) ein Pfad, den der Code auf neue Weise zusammensetzt, erscheint als unbenutzt; (2) eine Datei, die nur ein Ordner-Treffer oder ein Datenfeld nennt, gilt als benutzt, auch wenn die Bedingung im Spiel nie eintritt; (3) `audio/spiel/` und Ordner-Treffer sind grob (ein Ton gilt als benutzt, sobald der Index geladen wird); (4) Sprachaufnahmen (`audio/vo/`) stehen nur als Zahl da.
- Die Ruhebewegungen (`img/anim/*/*-ruhe.webp`) sind laut `tools/paket.js` noch nicht im Spiel und nicht im Offline-Paket.

## Was nicht hier steht

Texte und Abläufe: `docs/drehbuch.md`. Herkunft, Erzeugungs-Ids, Kosten und Lizenzen der Medien: `docs/medien.md` (1 000+ Zeilen, gezielt suchen). Bilder ansehen: `docs/szenen.html`, `docs/darsteller.html`, `docs/gegenstaende.html`. Die Dateien dieses Ordners liegen nicht im Offline-Paket (`tools/paket.js` packt nur `img/`, `audio/` und die Skripte).
