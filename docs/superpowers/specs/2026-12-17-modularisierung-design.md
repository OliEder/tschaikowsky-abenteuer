# Modularisierung: kleinere Dateien, damit Aufträge nebeneinander laufen können

Stand: 17.12.2026. Entwurf auf Wunsch des Auftraggebers, noch nicht freigegeben und nicht umgesetzt. Umsetzung frühestens nach der Veröffentlichung von Akt 4.

## Anlass
Am 17.12.2026 wartete der Einbau der Laufanimationen, weil `ansicht.js` mit Akt 4 belegt war. Die Regel „ein Strang, ein Ordner, eine Sitzung“ macht aus jeder großen Datei eine Warteschlange.

| Datei | Größe | Inhalt | Commits seit 14.12. |
|---|---|---|---|
| `ansicht.js` | 2 149 Zeilen, 190 KB | die ganze Darstellung: Laufen, Karte, Gespräche, rund zehn Rätselarten, Notenpult, Plakat, Klänge | 47 |
| `raeume.js` | 1 766 Zeilen, 246 KB | 24 Räume aller vier Akte mit allen Texten, Katalog, Gegenstände, Karte | 67 |
| `tests/e2e/akt1.spec.js` | 6 262 Zeilen, 384 KB | 309 der 407 Browser-Tests, quer durch alle Bereiche | |

Folgen: Aufträge an die Darstellung stehen hintereinander an (Akt 4, Laufanimationen, Programmzettel, Lexikon, Bonusspiele, Einbau des Notenspiels). Agenten lesen für kleine Änderungen große Dateien. Das Tor wartet acht Minuten auf ein einziges Testdrittel, die Drittel sind ungleich (309, 0, 98), und eine Änderung am Markt macht Tests in einer Datei rot, die „Akt 1“ heißt.

## Ziel
1. Zwei Aufträge, die verschiedene Dinge betreffen, ändern verschiedene Dateien und können gleichzeitig laufen.
2. Ein Agent liest für seinen Auftrag nur die Dateien seines Bereichs.
3. Das Tor läuft gleichmäßiger und zeigt je Bereich, was rot ist.
4. Am Spiel ändert sich nichts: gleiches Verhalten, kein Bauwerkzeug, keine fremden Anfragen.

## Nicht Ziel
- Kein Umbau der Regeln (`welt.js`, 78 KB, bleibt eine Datei: Sie wird selten und von einer Stelle geändert).
- Keine neue Architektur der Darstellung, keine Umbenennungen, kein Aufräumen nebenbei. Es wird nur verschoben.
- Kein Umstieg auf ES-Module (Begründung unten).

## Grundsatz: klassische Skripte bleiben
Die Seite lädt heute sieben Skripte nacheinander; alle teilen sich die oberste Ebene (`const`, `let`, `function` auf oberster Ebene eines Skripts sind in den folgenden Skripten sichtbar). Das bleibt so. Aus einem großen Skript werden mehrere kleine, in derselben Reihenfolge geladen.

Warum keine ES-Module: Sie verlangen an jeder der rund 170 Funktionen der Darstellung und in allen Tests `import`/`export`, ändern die Art, wie Node die Dateien lädt, und bringen für das Ziel (nebeneinander arbeiten) nichts, was getrennte Dateien nicht schon bringen. Der Schritt bleibt später möglich.

### Eine Liste der Skripte, daraus alles andere
Neue Datei `skripte.json`: die Skripte in Ladereihenfolge. Daraus entstehen
- der Block der `<script>`-Zeilen in `index.html` zwischen `<!-- skripte:anfang -->` und `<!-- skripte:ende -->`, erzeugt von `npm run doku` wie der Block „Stand“ (nie von Hand, Regel 9; `npm test` ist rot, wenn er nicht passt). Die Version `?v=` steht weiter an jeder Zeile.
- das Laden in Node: ein kleines Werkzeug `tools/lade.js` führt die Skripte in derselben Reihenfolge in einem gemeinsamen Kontext aus (`node:vm`), so wie der Browser, und gibt die verlangten Namen zurück. Tests und Werkzeuge holen sich `RAEUME`, `WELT` oder reine Funktionen der Darstellung über dieses Werkzeug statt über `require('../raeume.js')`. Die Zeilen `module.exports=…` am Dateiende entfallen in den zerlegten Dateien.
- Das Offline-Paket nimmt die neuen Dateien von selbst auf (`tools/paket.js` läuft durch die Ordner).

Regel für jede Teildatei: Auf oberster Ebene wird beim Laden nur benutzt, was in der Liste davor steht. Funktionen dürfen einander über Dateigrenzen aufrufen, weil sie erst laufen, wenn alles geladen ist.

## Der Schnitt

### Darstellung (`ansicht.js` → `ansicht/`)
Die Datei ist schon in 26 beschriftete Abschnitte gegliedert. Der Schnitt folgt ihnen:

| Datei | Abschnitte heute | Größe etwa | Wird geändert für |
|---|---|---|---|
| `ansicht/rein.js` | Geometrie, Tiefenskalierung, Flächen, Karte (rein), Doppelklick-Schutz, Reiter | 10 KB | selten |
| `ansicht/szene.js` | Darstellung, DOM (Raum zeichnen, Leiste, Karte, Fenster) | 28 KB | neue Räume mit Besonderheiten |
| `ansicht/figuren.js` | Laufen, Wer spricht, Pip, Ruhebewegungen | 17 KB | Laufanimationen |
| `ansicht/tastatur.js` | Steuerung mit der Tastatur | 8 KB | selten |
| `ansicht/klang.js` | Klänge mit Rückfall, Stopp | 4 KB | selten |
| `ansicht/noten.js` | Notenbild (rein), mitlaufende Noten | 34 KB | Notenspiel |
| `ansicht/notenpult.js` | Notenpult: summen, vorspielen, benennen | 19 KB | Blätter |
| `ansicht/notizbuch.js` | Notizbuch, Tasche, Gegenstand ansehen | 6 KB und wachsend | Lexikon, Bonusspiele |
| `ansicht/raetsel/mittippen.js` | Mittippen mit Zielkreis | 15 KB | Einbau des Notenspiels |
| `ansicht/raetsel/notenblatt.js` | Notenblatt zusammensetzen | 22 KB | |
| `ansicht/raetsel/instrumente.js` | Instrumente spielen, Vorspiel mit Einzeltönen | 6 KB | |
| `ansicht/raetsel/ordnen.js`, `zuordnen.js`, `auswahl.js`, `dirigent.js`, `stueck.js` | je eine Rätselart | je 1 bis 6 KB | je Mechanik |
| `ansicht/raum/plakat.js`, `ansicht/raum/loge.js` | Plakatstrecke; Bühnenfeld und Programmzettel (kommt mit Akt 4) | | je Raum |
| `ansicht/start.js` | `startWelt`, Freigabe-Schnitt, Ereignisse auf oberster Ebene | klein | selten |

Die genaue Zuordnung jeder Funktion legt der Plan fest; die Tabelle ist die Richtung. `welt.css` (57 KB) wird im selben Zug nach denselben Bereichen geteilt, wenn es sich ohne Änderung der Reihenfolge der Regeln machen lässt, sonst bleibt es eine Datei.

### Inhalt (`raeume.js` → `raeume/`)
Ein Schnitt nach Akten ginge nicht auf: Mehrere Räume tragen Orte aus mehreren Akten (das Arbeitszimmer mit 36 KB aus Akt 1, 3 und 4, der Ballettsaal aus 2, 3 und 4, der Orchestergraben aus 2 und 4). Geschnitten wird deshalb nach Raum:

- `raeume/<raum>.js`, eine Datei je Raum (24 Dateien, 1 bis 36 KB): Jede trägt ihren Raum in das gemeinsame `RAEUME` ein, in der heutigen Reihenfolge.
- `raeume/katalog.js` (24 KB), `raeume/gegenstaende.js` (mit `KOMBI`), `raeume/karte.js`, `raeume/saetze.js` (`LEER`, `PIP_WARTE`, `HAND_SAETZE`), `raeume/akte.js` (`AKTE`, Ziele, `START`).
- Die Werkstatt lädt nur noch `raeume/katalog.js` statt der ganzen Datei.

Ein Auftrag für einen Akt ändert dann die Dateien seiner Räume. Zwei Aufträge stoßen nur zusammen, wenn sie denselben Raum brauchen.

### Browser-Tests (`tests/e2e/`)
`akt1.spec.js` wird nach Bereichen geteilt, in derselben Gliederung wie die Darstellung: `szene`, `figuren`, `tastatur`, `notizbuch`, `karte`, je Rätselart eine Datei, die Durchspiele je Akt je eine Datei. Gemeinsame Hilfen (Spielstand setzen, Ort antippen, Durchspiel aus den Daten) kommen in `tests/e2e/hilfen.js`; heute sind sie in den Dateien der Akte wiederholt. Das Tor nennt die Zahlen je Datei. Die langen Durchspiele bekommen ein eigenes Drittel, damit sie nicht mit den vielen kurzen Tests um die Zeit streiten.

## Arbeitsregel danach
Die Stränge bleiben als Zuständigkeiten (Regeln und Inhalt, Darstellung, Offline, Medien, Werkstatt). Neu:

1. **Ein Auftrag nennt seine Dateien.** Vor dem Start stehen in der Strangdatei oder im Auftrag die Dateien oder Ordner, die er ändern darf.
2. **Mehrere Aufträge je Strang sind erlaubt,** jeder in eigenem Arbeitsordner und Branch (`strang/<strang>-<thema>`, Ordner `.worktrees/<strang>-<thema>`), solange sich die Dateien nicht überschneiden.
3. **Die Überschneidung wird geprüft, nicht geschätzt.** `npm run stand -- --branches` zeigt zusätzlich je aktivem Branch die gegenüber `integration/prototyp` geänderten Dateien und meldet jede Datei, die in zwei aktiven Branches geändert ist. Die Integration sieht das vor jedem Start und vor jedem Merge.
4. **Gemeinsame Dateien bleiben bei der Integration:** `skripte.json`, `index.html`, `package.json`, `AGENTS.md`, `tools/**`. Braucht ein Auftrag ein neues Skript, nennt er es; die Integration trägt es ein.
5. Was wirklich dieselbe Datei braucht, läuft weiter nacheinander.

## Vorgehen
Jeder Schritt ist reines Verschieben, hat ein grünes Tor und einen eigenen Commit. Während eines Schritts arbeitet niemand sonst an den betroffenen Dateien.

| Schritt | Was | Nachweis, dass sich nichts geändert hat |
|---|---|---|
| 0 | Probeschnitt: `skripte.json`, erzeugter Skript-Block, `tools/lade.js`; eine einzige Rätselart wandert in eine eigene Datei | ganzes Tor; die Tests der reinen Funktionen laufen über `tools/lade.js` |
| 1 | `ansicht.js` ganz zerlegen | Die Teile, in Ladereihenfolge aneinandergehängt, ergeben bis auf Kopf- und Exportzeilen Zeichen für Zeichen die alte Datei (einmalige Prüfung per Skript); ganzes Tor |
| 2 | Browser-Tests teilen, Hilfen zusammenführen | Zahl und Namen der Tests vorher und nachher gleich (Liste aus `playwright test --list`); ganzes Tor |
| 3 | `raeume.js` zerlegen | Das erzeugte Drehbuch (`docs/drehbuch.md`) ist vorher und nachher Byte für Byte gleich; die Daten sind tief gleich (Vergleich einschließlich des Quelltexts der Funktionen); ganzes Tor |
| 4 | Arbeitsregel in `AGENTS.md`, Prüfung der Überschneidung in `tools/stand.js`, Karte in `STATUS.md` (welche Datei wofür) | Tests des Werkzeugs |

Reihenfolge und Zeitpunkt: nach der Veröffentlichung von Akt 4, vor Laufanimationen, Lexikon und Bonusspielen. Schritt 0 und 1 gehören zusammen an einen Tag, an dem kein Auftrag an der Darstellung läuft. Schritt 3 braucht einen Tag, an dem kein Auftrag am Inhalt läuft. Schritt 2 kann dazwischen laufen.

## Risiken
- **Reihenfolge beim Laden.** Code auf oberster Ebene, der etwas aus einer späteren Datei benutzt, bricht beim Start. Schutz: die Regel oben, der Probeschnitt, und ein Test, der die Seite lädt und auf Fehler in der Konsole prüft (gibt es in den Browser-Tests).
- **Mehr Anfragen beim ersten Laden** (rund 50 Skripte statt 7). GitHub Pages liefert über HTTP/2, das Offline-Paket hält danach alles vor. Gemessen wird beim Probeschnitt: Ladezeit vorher und nachher auf einem gedrosselten Netz. Wird es merklich langsamer, bleibt als Ausweg ein erzeugtes Sammelskript für die Veröffentlichung; das wäre aber ein Bauschritt und wird nur bei Bedarf entschieden.
- **Die Umstellung selbst blockiert einmal alles** an Darstellung und danach am Inhalt. Deshalb in einem Zug und zu einem Zeitpunkt, an dem dort nichts anderes läuft.
- **Offene Branches** (`strang/werkstatt`, künftige) müssen vor Schritt 1 und 3 eingemischt sein oder danach von Hand nachgezogen werden. Vor jedem Schritt: alle aktiven Branches mergen.
- **Geteilter Zustand** (das laufende Spiel `W` und ähnliche Variablen der Darstellung) bleibt auf oberster Ebene und für alle Teile sichtbar. Das ist so gewollt; aufgeräumt wird das nicht in diesem Zug.

## Offen für die Freigabe
1. Schnitt des Inhalts nach Raum (Vorschlag) oder gröber nach Schauplatz (Theater, Stadt, Hafen): weniger Dateien, aber das Theater bliebe mit rund 110 KB ein Engpass.
2. `welt.css` mitteilen oder lassen.
3. Ob die neue Arbeitsregel (mehrere Aufträge je Strang) so gelten soll, oder ob die Stränge selbst feiner geschnitten werden.
