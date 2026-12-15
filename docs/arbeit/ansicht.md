# Strang ansicht

Stand (2026-12-15): Aufgaben A0 bis A13 und A10 sind erledigt und liegen auf `strang/ansicht` (A1 bis A4 sind in `main`). Der Strang enthält `strang/kern` bis K16e (Merge 4a5a406) und `strang/medien`. Die Integration Z (siehe „Wünsche“) führt ihn mit `kern` in `main` zusammen. Meine Dateien: Tabelle in `AGENTS.md` (dazu `tests/e2e/akt1.spec.js`). Entwürfe: `docs/superpowers/specs/2026-12-14-spielwelt-ueberarbeitung-design.md`, `docs/superpowers/specs/2026-12-15-akt1-ablauf-und-dramaturgie.md`; Plan zu A12: `docs/superpowers/plans/2026-12-15-foyer-und-nussknacker.md`.

Tests am Ende von A13 und A10: `npm test` 747 grün, 1 `todo` (Summen-Dateien, Strang medien). Browser: `tests/e2e/akt1.spec.js` 175, `prototyp.spec.js` 28, `offline.spec.js` 2, zusammen 205 grün (Laufzeit etwa 6 Minuten, das Durchspiel allein etwa 40 Sekunden). Geprüft in Chromium bei 1100×700, 1000×560, 667×375 und 568×320, dazu 300×568 für die Spielerwahl. Safari und ein echtes iPad: siehe A15.

## Erledigt
| Aufgabe | Commit | Inhalt |
|---|---|---|
| A1 bis A4 | 5eeb6f2 … 033ba44 | Lauf-Geometrie, Darstellung (Raum, Figur, Leiste, Karte, Hinweise, Rätsel mit Weg zurück), Spielstand voll geprüft, Tastatur, Querformat (Prototyp 1, in `main`) |
| A6a | 0e83b42, 28cd3c5 | Notenbild als SVG (rein, getestet) |
| A0, A0b | cc3d0ef, 28766cd | Spielerwahl (Mädchen oder Junge) mit Fokusfalle, gesperrter Seite, Wächter |
| A8, A8b | 1dcdb36, b9928bc | Karte als Mittelpunkt mit Stationen, Beschriftungen frei von Wegen, Fahrt mit Marke |
| A5, A5b | 52fe6f5, f49769f | Orte mit Zustand, Wissen, Hören-Orte, Hinweis „Notiert“ in fester Live-Region, Doppelklick-Schutz (`klickDurchgeklickt`) |
| A6b, A6c | a8b56cc, cf0d9aa | Notizbuch mit Reitern (Melodien, Gelernt, Fragen), Tastatur, Querformat, über der Karte |
| A7 | eac382f | Gespräche mit Auswahl (Ziffern, „Gespräch beenden“, Wissen am Knoten) |
| A9, A9b | 823fb96, ef80f1b | Rätsel „Welches Stück passt?“, kein Anhören im offenen Rätsel, Fokus in Rätseln, Tastenhörer aufgeräumt; akt1 danach 136 Tests |
| A13a | c75a833 | Start im Foyer mit Anfangsszene (`WELT.eintritt` beim Laden, Raumwechsel und Reise), `WELT.migriere`, Sichtbarkeit, Figuren im Raum mit Schatten, Auftritt (Tschaikowski blendet bei `stolpern` aus, Pip erscheint), Knöpfe nach `pip_da`/`nb_da`, Stadtplan in der Leiste erst nach dem Gespräch; akt1 148; Mutationen 16 von 16 |
| A13b | 617fb0a | Tiefenskalierung `skala(y)` (Zahlen in `PROPORTION`), unsichtbare Tippflächen mit Schimmer, Fokusring und Beschriftung nur im Tastaturfokus, Schalter „Tippstellen zeigen“, Leerklicks (`WELT.leer`, Sprechblase in `#leer`); Unit 747, akt1 161; Mutationen 18 von 20, 2 gleichwertig |
| A13c, A12 | db3ef3d | Pip mit `PIP_WARTE` (Hilfe kostet Aufwand), Notizbuch mit Räumen (Nussknacker n von N, Instrumente, Marken „Tipp“ und „Zusatz“), versteckte Nussknacker; akt1 170; Mutationen 16 von 16 |
| A10 | 38c6c11 | Durchspiel von Akt 1 aus den Daten, alle Räume ohne Fehler, Ersatz der alten Prototyp-Tests; alle 205 Browser-Tests grün; Mutationen 13 von 13 |

### Messwerte und Entscheidungen (A13)
- **Proportionen** (Bildschirmfotos aller sieben Räume bei 1100×700 und 568×320): Das Kind ist vorn (y 92) 30 Einheiten hoch, hinten (y 64 und darüber) 22, dazwischen linear. Die Laufwege liegen bei y 88 bis 92, dort ist das Kind 29 bis 30 hoch (vorher 20). Erwachsene ohne eigene `hoehe` sind 1,22 mal so groß wie das Kind am selben Fußpunkt (Tschaikowski im Foyer bei y 86 etwa 34), Pip halb so groß wie das Kind. Abweichung vom Auftrag: Der Auftrag nannte für Figuren „Standard 26“; bei einem Kind von 30 wäre ein Erwachsener mit 26 kleiner als das Kind. Darum skalieren auch die Figuren nach der Tiefe; eine `hoehe` in den Daten gilt weiter.
- **Tippflächen**: 18 Einheiten (Kreis, bei Figuren ein Rechteck mindestens 18×18). Bei 568×320 sind das 48 px, bei 1100×700 etwa 115 px.
- **Leerklick**: Die Figur läuft nicht (entschieden nach dem Eindruck: ein Lauf zu einer leeren Stelle wirkte wie ein Fehler). Die Blase steht über der Stelle, sonst darunter, im Bild geklammert, fängt keine Klicks und verschwindet nach der Lesezeit, beim Antippen eines Orts und beim Raumwechsel. Gesprochen wird sie mit `speak` (ohne Aufnahme: Lesezeit).
- **Gleichwertige Mutationen** (A13b): `pointer-events:none` an der Blase (erbt es von `#leer`), die Abfrage `.world.raetsel` im Leerklick (im Rätsel ist `busy` ohnehin gesetzt).
- **Doppelklick-Schutz**: Er verwirft auch einen schnellen Tipp an der Stelle der eben geschlossenen Spielerwahl (gewollt). Tests, die sofort nach der Wahl an dieselbe Stelle tippen, warten 450 ms.

### Ersetzte Tests (A10)
Nach dem Merge von `kern` (Start im Foyer, Karte mit Stationen) waren in beiden Dateien viele Tests rot (der Vergleichslauf wurde nach 28 Roten abgebrochen: die 9 aus dem Auftrag, die übrigen durch den neuen Start, je zur Hälfte in `prototyp.spec.js` und `akt1.spec.js`). Verbleib in `prototyp.spec.js`:
- „Prototyp: vom Markt bis zum ersten Notenblatt“ → ersetzt durch „Akt 1 vom Start bis zum ersten Notenblatt auf dem Pult“ (akt1, A10).
- Karte: „sperrt die Seite dahinter …“, „räumt sich weg …“, „auch mitten in der Fahrt …“ → entfernt, akt1 prüft dasselbe („Tastatur: Fokus bleibt in der Karte …“, „die Karte räumt sich weg …“, „Zurück während der Fahrt …“).
- „Karte im kleinen Querformat“ (drei Größen) → entfernt; akt1 „Karte, Ziele und Zurück passen ohne Scrollen“ jetzt bei 1100×700, 667×375 und 568×320.
- „nach einem Raumwechsel hat der erste Ort den Fokus“ → akt1 „nach einem Raumwechsel durch eine Tür und nach der Reise …“.
- „auch das Hörrätsel hat einen Weg zurück“ → akt1 „Rätsel ‚Welches Stück passt?‘ im kleinen Querformat (667×375)“.
- An den neuen Start angepasst und behalten: „ohne erledigt beginnt das Spiel neu …“ und die zehn „beschädigter Spielstand …“ (neues Spiel im Startraum mit Anfangsszene), „Neu beginnen fragt vorher nach“, „ein unbekannter Gegenstand fliegt raus …“ (der Stadtplan kommt dazu), „Enter und Leertaste …“, „Orte lassen sich per Tastatur bedienen“ und „der Fokusring …“ (jetzt an der Tippfläche `.treffer`). Ein Spiel beginnt in beiden Dateien mit `neuesSpiel` nach der Anfangsszene auf dem Markt; ein ganz neues Spiel heißt in akt1 `ganzNeu`.
- In akt1 wurden Tests mit festen Texten auf Daten umgestellt (Tschaikowski-Gespräch, Hebel), weil sich die Texte in `kern` ändern (K18). Die Anfangsszene prüft keine Texte und keine Knotennamen außer `stolpern` (an ihm hängt `AUFTRITT`).

## Nächster Schritt
1. **K18 von kern zusammenführen** (Einstieg schickt zuerst auf den Markt, `zehn_uhr`, `blatt_ganz`, `tsch_blatt1`): `git merge strang/kern`, dann `npx playwright test`. Das Durchspiel geht schon Markt vor Büro; prüfen, dass `stolpern` noch der Knoten des Auftritts ist (`AUFTRITT` in `ansicht.js`).
2. **Akt 2 bis 4** nach dem Drehbuch: K15 Hausplan (eigene Karte „haus“ mit denselben Funktionen wie die Stadtkarte; `karteOeffnen` dafür verallgemeinern), Instrumentensammlung und Reiter „Orchester“ im Notizbuch (heute nur die Zeile oben in „Gelernt“), Celesta-Aufgabe (Rätselart „zusammensetzen“), Rätselart „Die andere Hälfte“.
3. **Notenformat** um Pausen, Sechzehntel und Triolen erweitern (`notenbild`, `DAUERN`), zusammen mit kern (Daten) und medien (Partiturabgleich).
4. **`ansicht.js` aufteilen** (heute etwa 700 Zeilen): reine Teile (Geometrie, Karte, Notenbild, Rätsel-Hilfen, `skala`) in eine eigene Datei. Braucht eine Änderung an `index.html` (neues Skript mit `?v=`) und `tools/paket.js`: Absprache mit dem Auftraggeber.
5. Danach der Test mit Kindern (M1 in `ROADMAP.md`).

## Blockiert durch
- **Sprecher B und D**: `FIG` (`app.js`) und `WHO` (`data.js`) kennen nur E, T, P, K. Der Drehorgelspieler (D) und der Buchhändler (B) sprechen in `raeume.js`; ohne Eintrag bricht `bubble()` beim ersten Satz mit einem Fehler ab. Die Tests setzen Platzhalter per `evaluate` (`platzhalterSprecher` in akt1).
- **`index.html`** (gemeinsam): `.shake` kennt keine reduzierte Bewegung (in `welt.css` für die Welt überschrieben); `?v=` von `ansicht.js`, `welt.js`, `raeume.js` und `welt.css` hochzählen.

## Wünsche an andere Stränge
**kern:** Für den Auftritt einer Figur in Gesprächen ein Datenfeld am Knoten (zum Beispiel `auftritt:{fort:'tsch_anfang',pip:true}`), dann entfällt die Tabelle `AUFTRITT` in `ansicht.js`. Optional `hoehe` an Figuren, die deutlich größer oder kleiner sind als ein Erwachsener (die Ansicht nimmt sonst 1,22 mal das Kind).

**medien:** Summen-Dateien `audio/mel/marsch-summen.mp3`, `walzer-summen.mp3`, `zuckerfee-summen.mp3`; ein besserer Walzer-Ausschnitt (der heutige endet nach 30 Sekunden mit dem Hornthema); Figurenbilder für das Foyer, falls Gäste oder Personal dort stehen sollen. Beobachtung: Vor dem Buchladen steht Pip neben dem Kind vor dem versteckten Nussknacker auf der Fensterbank (Einstieg bei x 101); kein Fehler, aber ein Bildaufbau mit dem Nussknacker etwas höher wäre leichter zu finden.

**Auftraggeber (Integration Z):** `strang/kern` und `strang/ansicht` zusammenführen; `FIG.B=['buch','l']`, `FIG.D=['drehorgel','l']` in `app.js`, `WHO.B`, `WHO.D` in `data.js` (Namen „Buchhändler“, „Drehorgelspieler“); in `tests/check.js` prüfen, dass jede Sprecherkennung in `RAEUME`, `LEER` und `PIP_WARTE` in `WHO` und `FIG` steht und ihr Bild existiert; `?v=` in `index.html` hochzählen; `npm run paket`; danach `npm run pruefe:paket` und `npm run test:e2e`.

## Notizen
- Der Spielstand der Welt liegt in `P.welt` (`localStorage` `nuss-v2`), der Schalter „Tippstellen zeigen“ in `P.tippstellen`. Ein Stand wird erst geprüft (`weltZustand`), dann mit `WELT.migriere` ergänzt.
- `W.gespraech` hält Ort und Knoten des laufenden Gesprächs (für `AUFTRITT` und die Tests); `W.fort` die ausgeblendeten Figuren, `W.pipSzene` Pip vor `pip_da`.
- Tests ohne Wortlaut: `anfangsszeneDurchspielen`, `bisAntworten`, `waehleAntwort`, `spieleAus`, `geheNach`, `erkunde` in akt1 lesen alles aus `RAEUME`, `KOMBI`, `KARTE`, `KATALOG`.
- Bekannt und bewusst offen: Ein Ausgang mit `gibt` oder `blatt` meldet den Gegenstand nicht (kein Inhalt nutzt das). Die Sterne eines Rätsels lassen sich über ← nach „Richtig!“ doppelt zählen, wie in den Kapiteln (`solved()` in `app.js`).
