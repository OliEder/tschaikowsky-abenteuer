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

## Erfahrungen aus Schritt 0 (17.12.2026, Branch `umbau/module`)
Gebaut: `skripte.json`, erzeugter Skript-Block (`tools/skripte.js`), `tools/lade.js`, Probeschnitt „Zuordnen“ nach `ansicht/raetsel/zuordnen.js`. Das ganze Tor ist grün (1481 Tests, Browser 309 und 113). Was vom Entwurf abweicht oder für Schritt 1 wichtig ist:

1. **Version an einer Stelle.** Sie steht am Link des Stylesheets (`<link rel="stylesheet" href="welt.css?v=…">`); `npm run doku` übernimmt sie in jede Zeile des Skript-Blocks. Veröffentlichen heißt: dort die Version ändern, `npm run doku`, `npm run paket`. `tests/check.js` und `tools/stand.js` lesen weiter alle `?v=` und verlangen Gleichheit, das bleibt unverändert. Wird `welt.css` später geteilt, kommt auch dort ein erzeugter Block (und die Quelle wandert in `skripte.json` oder ein `<meta>`).
2. **Lader.** `tools/lade.js` führt die Skripte per `node:vm` aus. Standard ist der Kontext des Prozesses (`runInThisContext`, je Datei einmal je Prozess): Nur so sind Arrays und Objekte aus demselben Realm wie die der Tests, und `assert.deepEqual` mit Literalen geht. Ein frischer `vm.createContext` (`isoliert:true`) besteht diese Vergleiche nicht (Prototypen verschieden); er ist für die Tests des Laders und für saubere Läufe da. Heute laden alle Skripte außer `app.js` in Node ohne Platzhalter (`typeof document`-Schutz in `ansicht.js` und `offline.js`); `app.js` fasst beim Laden `Audio` und `document` an und steht in `NUR_BROWSER`. `require('../ansicht.js')` geht weiter, solange die Zeile `module.exports` bleibt; die Tests wurden in Schritt 0 nicht umgestellt, weil der verschobene Abschnitt nichts exportiert (`zuordnen` ist reine Oberfläche). Tests für den Lader: `tests/lade.test.js`.
3. **Das Offline-Paket** leitet seine Wurzelliste jetzt aus `skripte.json` ab (`tools/paket.js`, `wurzel(root)`); die Ordner wurden nicht gebraucht. `tools/skripte.js --pruefen` meldet außerdem jede `.js` unter `ansicht/`, die in der Liste fehlt.
4. **Das Drehbuch ändert sich.** „Texte der Bedienung“ nennt die Fundstelle mit Dateiname und Zeile in `ansicht.js`; ein Verschieben ändert die Zeilennummern aller Texte dahinter, und verschobene Texte nennen die neue Datei und stehen am Ende der Liste. Byteweise gleich bleibt `docs/drehbuch.md` deshalb nicht (Vorgabe nicht erfüllbar); verglichen nach Abzug der Fundstellen (und der Standzeile) ist der Inhalt gleich (6253 Zeilen, sortiert verglichen). `tools/drehbuch.js` liest jetzt `ansicht.js` und alle Teile unter `ansicht/` aus `skripte.json`. Für Schritt 1 heißt das: Das Drehbuch wird einmal neu erzeugt, die Fundstellen springen. Der Nachweis „Teile ergeben die alte Datei“ ersetzt die Byte-Gleichheit.
5. **Nachweis des Verschiebens** (Schritt 0): Setzt man den Inhalt von `ansicht/raetsel/zuordnen.js` ab seinem Abschnittskopf an die Stelle der Marke `/* Zuordnen (A24d, K28c): ansicht/raetsel/zuordnen.js */` in `ansicht.js`, entsteht die alte Datei Zeichen für Zeichen (218 675 Zeichen). Das Skript lag nur im Scratchpad; für Schritt 1 muss es aus den Teilen in Ladereihenfolge die Datei vor dem Schnitt (`git show`) zusammensetzen.
6. **Ladezeit** (Chromium, kalt, Cache aus, je fünf Läufe, Median und Spanne in ms bis `load`; Startseite bedienbar liegt jeweils 25 bis 30 ms später; Seite von der Platte ohne Audio, unkomprimiert, über Loopback mit gedrosseltem Netz per CDP):

| Netz | Server | 8 Skripte (vorher) | 9 Skripte (Schritt 0) | 49 Skripte (`ansicht.js` in 41 Teile geschnitten) |
|---|---|---|---|---|
| 1,6 Mbit/s, 150 ms | HTTP/2 (Node) | 4031 (4024 bis 4055) | 4041 (4033 bis 4057) | 4154 (4148 bis 4155) |
| 1,6 Mbit/s, 150 ms | HTTP/1.0 (Python) | 4039 (4031 bis 4040) | 4048 (4032 bis 4053) | 4214 (4198 bis 4223) |
| 10 Mbit/s, 40 ms | HTTP/2 (Node) | 700 (692 bis 708) | 704 (700 bis 705) | 752 (713 bis 755) |
| 10 Mbit/s, 40 ms | HTTP/1.0 (Python) | 700 (698 bis 706) | 704 (700 bis 711) | 771 (756 bis 780) |

   Einordnung: Schritt 0 kostet nichts Messbares (innerhalb der Spanne). Bei 49 Skripten kommen rund 3 % (1,6 Mbit/s) bis 7 bis 10 % (10 Mbit/s) dazu, also etwa 120 bis 210 ms auf dem langsamen und 50 bis 70 ms auf dem schnellen Netz; die Zeit wird von den Bytes bestimmt, nicht von der Zahl der Anfragen. HTTP/2 ist etwas besser als der HTTP/1.0 des Python-Servers (der keine Verbindung wiederverwendet). Grenzen: kein Gzip (GitHub Pages sendet komprimiert, die Bytes sind dort kleiner und die Anfragen machen einen größeren Anteil aus), echte Latenz und Server von GitHub nicht gemessen, nur Chromium, die Zerlegung für die 49 Skripte ist mechanisch und liegt nur im Scratchpad. Ein zweiter Besuch kommt aus dem Service Worker und ist von der Zahl der Dateien unberührt. Ergebnis: Das Sammelskript als Ausweg ist nicht nötig.
7. **Stolpersteine für Schritt 1.** (a) Die lange `module.exports`-Zeile am Ende von `ansicht.js` (rund 60 Namen) muss in einer Datei bleiben oder auf `tools/lade.js` umgestellt werden; zerlegt man, sind die Namen in mehreren Dateien deklariert, und `require('../ansicht.js')` in `tests/ansicht.test.js`, `tests/abspann.test.js` müssen auf `lade([...])` wechseln. (b) Code auf oberster Ebene, der beim Laden läuft: die Blöcke `if(typeof document!=='undefined'){…}` (Zeilen um 340, 1631), `addEventListener('resize',…)`, der Klick-Schutz am Ende, `const Plakat=(()=>{…})()` und `const ortFolgePx=(…,ab=Plakat.szeneAbbildung())` (Standardwert wird erst beim Aufruf gerechnet): Sie benutzen Werte aus früheren Abschnitten und bestimmen die Reihenfolge. (c) Gemeinsame `let`-Variablen (`W`, `letzterKlick`, `groesseZeit`, `gen` kommt aus `app.js`): Sie müssen vor dem ersten Gebrauch auf oberster Ebene stehen, am sichersten in der ersten Datei (`rein.js` oder `start.js` am Anfang); `let` ist nicht hochgezogen, `function` schon. (d) Drehbuch und `tests/e2e/akt1.spec.js` (liest `ansicht.js` als Text, Zeile 5276) müssen mitziehen. (e) `tools/skripte.js` verlangt jede Datei unter `ansicht/` in der Liste; Reihenfolge der Liste ist die Ladereihenfolge.
8. **Empfehlung.** Schritt 1 ist so durchführbar: ja. Vorgehen: erst die Funktionen, dann die Blöcke auf oberster Ebene in zwei Läufen; ein Skript schneidet `ansicht.js` an den Abschnittsüberschriften (`/* ---------- … ----------`) und schreibt die Teile samt `skripte.json`, jeder Teil beginnt mit `"use strict";` und dem Kopfkommentar; Nachweis per Zusammensetzen in Ladereihenfolge gegen `git show`; danach `npm run doku`, `npm run paket`, ganzes Tor einschließlich der drei Drittel. Die Drittel sind weiter ungleich (309 und 113 Tests) und eine Aufgabe für Schritt 2.

## Erfahrungen aus Schritt 3 (17.12.2026, Branch `umbau/module`)
`raeume.js` (1 766 Zeilen) ist in 30 Dateien unter `raeume/` geschnitten; `skripte.json` hat jetzt 38 Einträge. Das ganze Tor ist grün (1 481 Tests ohne Änderung an einem Test, Browser 309 und 113 ohne Änderung an einem Browser-Test, Paket- und Drehbuch-Prüfung). Was vom Entwurf abweicht oder wichtig ist:

1. **Gliederung.** `_anfang.js` (Beschreibung der Welt, `nuss`, `weiter`, `ersatz`, leeres `RAEUME`), 24 Raumdateien (kleinste `instrumentenbauer_aussen.js` 1,7 KB, größte `arbeitszimmer.js` 41 KB, dann `orchestergraben.js` 18 KB), `gegenstaende.js`, `saetze.js`, `katalog.js` (28 KB), `karte.js`, `akte.js`. Die Reihenfolge der Dateien ist die alte Reihenfolge des Textes. Deshalb steht `KARTE_DRINNEN` nicht in `karte.js`, sondern (wie im alten Text) zwischen `PIP_WARTE` und `HAND_SAETZE` in `saetze.js`, und `saetze.js` steht vor `katalog.js`; ein Umsortieren hätte den Nachweis „Text Zeichen für Zeichen“ unmöglich gemacht und nichts gebracht.
2. **Nahtstellen.** Auf oberster Ebene brauchen die Räume beim Laden nur `nuss`, `weiter`, `ersatz` (alle in `_anfang.js`); `KATALOG` braucht nur `gehoert` und `klang`, die in `katalog.js` stehen, und lädt deshalb allein (die Werkstatt Takt lädt nur `raeume/katalog.js`, ohne Konsolenfehler; `RAEUME` gibt es dort nicht). Alle anderen Teile stehen für sich. Funktionen rufen einander über Dateigrenzen nicht auf.
3. **Einstieg für Node.** `raeume.js` bleibt als kleine Datei (`lade([…Namen…],{root:__dirname,nur:[alle raeume/ aus skripte.json]})`), steht nicht in `skripte.json`, wird vom Browser nicht geladen und ist nicht im Offline-Paket (die 30 neuen Dateien sind es, über die Wurzelliste). Alle `require('../raeume.js')` in Tests und Werkzeugen blieben unverändert. Das Laden im Standardkontext führt jede Datei je Prozess nur einmal aus; ein zweiter Ordner (`root`) im selben Prozess würde dieselben `const` erneut deklarieren und scheitern (heute braucht das keiner: `tools/stand.js` und die Tests mit Wegwerf-Ordnern schreiben ihre eigene kleine `raeume.js`).
4. **`tools/skripte.js --pruefen`** meldet jetzt auch jede `.js` unter `raeume/`, die nicht in `skripte.json` steht.
5. **Nachweis.** (a) Setzt man die Rümpfe in Ladereihenfolge zusammen (Kopfzeilen weg, `RAEUME.<raum>={…};` zurück zu ` <raum>:{…},`, die Klammern von `RAEUME` und die Exportzeile ergänzt bzw. weggelassen), entsteht die alte Datei Zeichen für Zeichen, bis auf zwei Leerzeilen: Vor `kaffeehaus_aussen` und `probebuehne` stand im alten Text keine Leerzeile zwischen den Räumen, die zusammengesetzte Fassung setzt eine. (b) Die Daten sind tief gleich: 10 658 Knoten, 7 Funktionen über ihren Quelltext, gleiche Namen und Schlüsselreihenfolge auf jeder Ebene, 24 Räume in gleicher Reihenfolge. (c) `docs/drehbuch.md` blieb byteweise gleich (das Drehbuch nennt für Räume keine Dateien und Zeilen).
6. **Zum Schneiden.** Die Grenzen der Räume ergeben sich aus den Zeilenanfängen der Raumschlüssel (` <raum>:{` mit genau einem Leerzeichen, 24 Treffer) mit Gegenprobe (Ende jedes Raums `},`, danach ein Zeilenkommentar möglich: `arbeitszimmer` hat hinter dem schließenden `},` einen `//`-Kommentar); Kommentare vor einem Raumschlüssel (`/* … */` über mehrere Zeilen) gehören zum folgenden Raum (`plakatwand`, `ballettsaal`, `kaffeehaus_aussen`, `probebuehne`, `kulissenlager`). Das Skript lag im Arbeitsordner der Sitzung, nicht im Repository (einmaliger Schnitt).

## Erfahrungen aus Schritt 1 (17.12.2026, Branch `umbau/module`)
`ansicht.js` (2 479 Zeilen, 225 KB) ist in 30 neue Teile unter `ansicht/` geschnitten; mit `ansicht/raetsel/zuordnen.js` sind es 31, `skripte.json` hat 67 Einträge. Reines Verschieben, kein Test geändert außer drei Stellen (unten). Das ganze Tor ist grün: 1 494 Tests, Browser 309 und 126 (Drittel 1/3 und 3/3 nacheinander), Paket- und Drehbuch-Prüfung. Was vom Entwurf abweicht oder wichtig ist:

1. **Die Überschriften der alten Datei trafen den Inhalt nicht.** Zwei der 32 Überschriften („rein“, „DOM“) stehen mitten in der Funktion `Plakat`; „Mitlaufende Noten“ (29 KB) enthielt auch Gespräche, Laufen, Tippen und den Verteiler der Rätsel; „Wer spricht“ den ganzen Raumaufbau; „Loge“ am Ende das Zeichnen der Orte; „Notenblatt“ die Sprechblasen und Meldungen; „Notenpult“ Raumwechsel, Karte und Aktende. Deshalb schneidet das Werkzeug an 30 festen Zeilen (Überschriften und, wo die Überschrift nicht stimmte, am Kommentar vor der ersten Deklaration des Bereichs); die Dateinamen und der Kopfkommentar folgen dem Inhalt. Weiter gilt: Die Reihenfolge der Dateien ist die des alten Textes, nichts wurde umsortiert.
2. **Dateien (KB mit Kopfkommentar):**

| Datei | KB | Datei | KB |
|---|---|---|---|
| `rein.js` | 10,5 | `raetsel/instrumente.js` | 6,4 |
| `notenbild.js` | 6,1 | `raetsel/mittippen.js` | 15,9 |
| `rein_bedienung.js` | 7,2 | `raetsel/ordnen.js` | 6,5 |
| `zustand.js` | 6,5 | `raetsel/auswahl.js` (mit Vorspiel) | 2,9 |
| `tastatur.js` | 8,8 | `raetsel/zuordnen.js` | 4,1 |
| `szene.js` | 16,0 | `raetsel/dirigent.js` | 4,7 |
| `raum/plakat.js` | 15,3 | `raetsel/notenblatt.js` | 6,2 |
| `raum/loge.js` | 9,0 | `meldungen.js` | 4,3 |
| `orte.js` | 6,6 | `notizbuch.js` | 15,2 |
| `leiste.js` | 4,2 | `klang.js` | 6,1 |
| `tasche.js` | 8,3 | `noten.js` | 7,6 |
| `gespraech.js` | 6,8 | `figuren.js` | 4,8 |
| `tippen.js` | 9,7 | `raetsel/loese.js` | 2,6 |
| `notenpult.js` | 5,7 | `raetsel/stueck.js` | 3,9 |
| `karte.js` | 6,9 | `ende.js` | 18,6 |
| `klickschutz.js` | 1,9 | | |

   Größte `ende.js` (18,6), kleinste `klickschutz.js` (1,9); Summe 239 KB (die Kopfkommentare machen rund 14 KB aus).
3. **Abweichungen vom Entwurf.** `figuren.js` enthält nur Laufen, Pip und Blickrichtung (das „Wer spricht“ steht in `szene.js`, es hängt am Raumaufbau). `notenbild.js` steht allein (es liegt im alten Text nicht neben `mitlaufende Noten`; `noten.js` hat nur die mitlaufenden). `start.js` gibt es nicht: `startWelt` steht mit dem Zustand in `zustand.js` (sein Platz im alten Text), die Ereignisse auf oberster Ebene dort, wo ihr Bereich steht, der Klick-Schutz zuletzt in `klickschutz.js`. `notizbuch.js` enthält nur das Notizbuch (die Tasche steht in `tasche.js`). `raetsel/auswahl.js` fasst Auswahl und Vorspiel zusammen, `raetsel/loese.js` ist der Verteiler.
4. **Code auf oberster Ebene, der beim Laden läuft:** in `tastatur.js` (keydown-Hörer), `orte.js` (`groesseZeit`, resize), `klang.js` (click und Esc), `klickschutz.js` (`letzterKlick`, click), `raum/plakat.js` (`const Plakat=(()=>…)()`). Alle Hörer benutzen ihre Werte erst beim Ereignis; die Laderegel (nur benutzen, was in `skripte.json` davor steht) ist eingehalten, weil die Reihenfolge die alte ist. Die gemeinsamen Variablen (`W` in `zustand.js`, `letzterKlick`, `groesseZeit`, `stoppAn` und die anderen `let`) stehen jeweils in der Datei, die sie zuerst braucht, und werden beim Laden nur dort gelesen. Eine Folge der Teilung: In einer Datei sind Funktionen hochgezogen, über Dateien nicht; ein Aufruf einer später deklarierten Funktion beim Laden ginge nicht mehr (es gibt keinen).
5. **Einstieg für Node.** `ansicht.js` ist eine kleine Datei (wie `raeume.js`): `lade([68 Namen],{root,nur:[alle ansicht/ aus skripte.json]})`; sie steht nicht in `skripte.json`, der Browser lädt sie nicht, das Paket enthält sie nicht. Alle `require('../ansicht.js')` blieben unverändert.
6. **Geänderte Tests und Werkzeuge.** `tests/e2e/akt1.spec.js` (liest jetzt alle `ansicht/`-Teile aus `skripte.json` statt `ansicht.js`); `tests/drehbuch.test.js` (eine Fundstelle: `ansicht/raetsel/ordnen.js` statt `ansicht.js`); `tools/drehbuch.js` (liest die Teile; Satz „im Programm der Ansicht (ansicht/)“); `tools/lade.js` (nur Beispiele im Kommentar). `werkstatt/plakat/` und `werkstatt/takt/` laden `ansicht.js` nicht (eigene Kopien), nichts zu tun.
7. **Nachweise.** (a) Rümpfe in der Reihenfolge von `skripte.json` ergeben die alte Datei Zeichen für Zeichen (225 772 Zeichen; abgezogen sind Kopfzeilen 1 bis 6 mit 381, die Exportzeile mit 830 Zeichen; die Marke von Zuordnen samt Leerzeile (58) ist durch den Rumpf von `zuordnen.js` (3 518) ersetzt; an `zuordnen.js` kam eine Leerzeile am Ende dazu, damit zwischen Zuordnen und Dirigentenpult wie früher eine steht). (b) 279 Deklarationen auf oberster Ebene alt, 280 neu (dazu `zuordnen`), keine doppelt; 68 Exportnamen in gleicher Reihenfolge. (c) Drehbuch: 6 321 Zeilen, nach Abzug der Fundstellen sortiert gleich.
8. **Empfehlung für Schritt 2 (Browser-Tests teilen).** Gliederung wie die Darstellung: `szene`, `figuren` (Laufen, Pip), `tastatur`, `notizbuch`, `karte`, `tasche`, je Rätselart eine Datei, Durchspiele je Akt; die Dateinamen der Darstellung (`ansicht/…`) eignen sich als Namen. Die Drittel sind ungleich (309 und 126 Tests, das zweite leer); die langen Durchspiele (Akt 1 bis 4) in ein eigenes Drittel. Der Browser-Lauf dauert 8,3 und 5,5 Minuten. `tests/e2e/akt1.spec.js` ist mit rund 5 300 Zeilen die größte Datei.
9. **Für `welt.css` (später).** Die Klassen folgen den Bereichen der Darstellung (`.ov2.tasche`, `.zettel`, `.et-…`, `.ab…`, Notizbuch `.nb…`); die Reihenfolge der Regeln wird bei Gleichrangigkeit durch die Quelle bestimmt, deshalb auch dort nur an Bereichsgrenzen schneiden und die Reihenfolge behalten.

## Erfahrungen aus Schritt 4 (17.12.2026, Branch `integration/prototyp`)
Gebaut: Überschneidungsprüfung in `tools/stand.js` (`--branches` mit Abschnitt „Überschneidungen“, `--basis`, `--pruefen-ueberschneidung`, `--plan`), sieben neue Tests in `tests/stand.test.js`, neue Anleitung in `docs/arbeit/README.md`, fertiger Wortlaut der Regel in `docs/arbeit/vorschlag-arbeitsregel.md` (`AGENTS.md` und `STATUS.md` fasst Schritt 4 nicht an, die Integration arbeitet sie ein).

1. **Aktiv** heißt: hat Commits, die nicht in der Basis sind (`integration/prototyp`, Rückfall `main`; `main` und die Basis zählen nie). Geändert heißt `git diff --name-only <merge-base>..<branch>`; ein Arbeitsordner mit offenen Änderungen (`git status --porcelain -uall`) zählt mit, auch wenn sein Branch noch keinen Commit hat, und wird als „noch nicht committet“ gekennzeichnet.
2. **Ausnahmen** stehen als Konstanten `ERZEUGT` (`paket.json`, `sw.js`, `docs/drehbuch.md`, `docs/drehbuch.html`: zählen nicht) und `MIT_BLOECKEN` (`README.md`, `STATUS.md`, `index.html`: zählen, gekennzeichnet) im Werkzeug.
3. **Stolperstein:** `git status --porcelain` darf nicht mit `trim()` gelesen werden, sonst fehlt der ersten Zeile das führende Leerzeichen und der Dateiname ist um ein Zeichen verschoben (der Test mit dem zweiten Arbeitsordner fing das).
4. **Grenzen:** Das Werkzeug sieht gleiche Dateien, keine Abhängigkeiten zwischen verschiedenen (ein Auftrag benennt eine Funktion um, ein anderer ruft sie in einer anderen Datei auf), keine Branches nur auf GitHub und keine Änderungen im Hauptordner auf `main`. Die erste Art fängt das Qualitätstor nach dem Zusammenführen.
5. **Offen:** Die Regel nennt `welt.css` und `welt.js` als Engpässe; ob `welt.css` geschnitten wird (Frage 2 oben), ist noch nicht entschieden.
