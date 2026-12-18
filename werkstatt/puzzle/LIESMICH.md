# Notenblatt-Puzzle (Werkstatt)

Probe zu den Entscheidungen vom 18.12.2026 in `docs/entscheidungen.md` („Notenblatt-Puzzle: echte gerissene Teile“, „Drehen“). Eigene Seite, nicht im Spiel, nicht im Offline-Paket. Branch `strang/werkstatt-puzzle`. Die Integration übernimmt diese Notizen in `docs/arbeit/werkstatt.md` und setzt den Link in `werkstatt/index.html` (beides war nicht Teil des Auftrags).

Adresse: `werkstatt/puzzle/` (zum Beispiel `http://localhost:8006/werkstatt/puzzle/`). Alle Einstellungen stehen in der Adresse (`?blatt=b2&n=6&stufe=1&art=frei&fang=12&seed=1&zw=aus`) und als kopierbarer Text unten im Einstellungsfeld.

## Stand

Gebaut und geprüft (Unit-Tests, Playwright mit Chromium und WebKit, Maus, Berührung per CDP, Tastatur):

- **Zerreißen im Code** (`rein.js`, `zerreisse`): Ein Rechteck wird wiederholt von schrägen Geraden geteilt (Winkel 20 bis 70 Grad zur Waagrechten, größtes Stück zuerst, Flächenverhältnis 30 bis 70 Prozent). Es entstehen Dreiecke, Trapeze, Vierecke, Fünfecke, nie Nadelspitzen (kleinster Winkel mindestens 28 Grad, bei Not 22). Über jeden Schnitt legt sich eine fransige Risslinie (drei Wellenlängen plus Zackenrauschen, 1 bis 2 Einheiten Zacken, Punkte alle 0,7 bis 1,9 Einheiten). Der Riss ist an beiden Nachbarn derselbe Punktzug, bei Rissen, die auf einem anderen Riss enden, beginnt er genau an dessen Punkt (T-Stellen). Wiederholbar mit der Startzahl.
  Getestet: Flächensumme gleich Blattfläche, Stichproben (jeder Punkt liegt in genau einem Stück), jedes Stück ein einfaches Vieleck, jede innere Kante kommt an genau zwei Stücken vor, die äußeren genau einmal und ergeben den Umfang, Nachbarschaft gegenseitig und zusammenhängend.
- **Mindestmaß und Noteninhalt:** Die kleinste Dicke eines Stücks (Zangenmaß des groben Vielecks) ist am Telefon 844×346 (844×390 minus Kopfleiste) mindestens 44 Pixel; die Seite zeigt das gemessene Maß. Jedes Stück soll mindestens einen Tintenpunkt tragen (Notenkopf, Schlüssel, Taktzahl, Taktstrich). Kurze Melodien (Blatt 1, 5, 7, 8) haben dafür zu wenig Noten für 8 bis 10 Teile; die Seite senkt dann die Zahl und sagt es (Hinweis im Einstellungsfeld). Bis 6 Teile gilt es für alle Blätter und alle geprüften Startzahlen, Blatt 3 (Ouvertüre) hält auch 10.
- **Blätter:** alle acht des heutigen Rätsels (Kombinationen b1 bis b8 aus `raeume/gegenstaende.js`, Melodien aus `raeume/katalog.js`). Das Blatt wird aus denselben Noten mit derselben Funktion gezeichnet wie im Spiel (`notenbild` aus `ansicht/notenbild.js`), nur auf mehrere Zeilen (Systeme) verteilt, jede mit Schlüssel, die erste mit Taktangabe, die letzte mit Schlussstrich, Seitenverhältnis möglichst nahe 1,4. Mädchen oder Junge: ohne Unterschied.
- **Wie scharf:** Die Notenbilder sind reine Vektoren (SVG aus Tonhöhen und Dauern, kein Bild). Gerissene Stücke sind Ausschnitte per Clip-Pfad desselben Blatts, also bei jeder Vergrößerung scharf; das Blatt ist 100 bis 180 Einheiten breit (ein Linienabstand 3 Einheiten).
- **Legen:** Ziehen mit Zeiger (Maus, Finger, Stift), das gegriffene Stück kommt nach vorn. Ein Stück greift man auch knapp neben dem Rand (rund 8 Pixel Spielraum). Verteilen: Die Stücke liegen verstreut, höchstens ein Rand überlappt, keine Mitte unter einem anderen Stück, kein Paar passt schon.
  - **Art a, frei auf dem Tisch:** Liegt ein Stück innerhalb des Fangabstands an der richtigen Stelle neben einem seiner Nachbarn, rastet es genau ein, beide gehören zu einer Gruppe und wandern zusammen. Fertig, wenn alle in einer Gruppe sind.
  - **Art b, mit blassem Rahmen:** Ein gestrichelter Umriss des ganzen Blatts steht in der Mitte. Ein Stück, das nah genug an seinem Platz im Rahmen liegt, rastet ein und ist fest (nicht mehr beweglich). Fertig, wenn alle sitzen. (Im Rahmen-Modus ist das Blatt auf dem Tisch um 12 Prozent kleiner, damit außen Platz bleibt.)
  - **Fangabstand:** Regler 2 bis 30 Prozent der Blatthöhe, Voreinstellung 12 (am Telefon rund 27 Pixel, die Seite zeigt den Wert).
  - **Fertig:** Die Risse und Schatten verblassen (eine Sekunde), das ganze Blatt liegt da, unten steht ruhig „Geschafft: Das Notenblatt ist wieder ganz. Die Noten laufen über die Risse hinweg.“ Kein Zähler für Fehlversuche, keine Zeit, kein Überspringen. Nichts passiert bei falschem Loslassen.
- **Stufen:** 1 nur schieben (alle Stücke richtig herum). 2 Stücke in Vierteldrehungen (etwa 80 Prozent verdreht), ein kurzer Tipp ohne Ziehen dreht um 90 Grad im Uhrzeigersinn; Einrasten nur richtig herum, eingerastete Stücke lassen sich nicht mehr drehen. Freies Drehen gibt es nicht.
- **Tastatur und Bildschirmleser:** Jedes Stück ist ein Tab-Ziel (`role="button"`) mit Beschriftung „Stück 3 von 6, liegt lose auf dem Tisch“ (in Stufe 2 zusätzlich „gedreht um 90 Grad“ oder „nicht gedreht“). Die Lage am Blatt („oben links am Blatt“) steht erst nach dem Einrasten in der Beschriftung. Pfeiltasten schieben 5 Einheiten, mit Umschalt 16; R oder Leertaste dreht (Stufe 2); Eingabe versucht einzurasten. Ansagen über eine Live-Region beim Einrasten („Stück 4 ist eingerastet: oben in der Mitte am Blatt“, bei Art a „… und hängt jetzt an 2 weiteren“) und am Ende; zusätzlich als Blase im Bild. Der blaue Fokusring erscheint nur, wenn man mit der Tastatur arbeitet. „Bewegung reduzieren“: nichts dreht oder blendet weich, alles springt; die Seite zeigt einen Hinweis.
- **Zweiter Weg (Regel 15), zum Umschalten (`zw=summen`):** Gebaut ist der Vorschlag „Pip summt“: Ein Knopf in der Leiste spielt die Summ-Aufnahme des Blatts (`audio/stuecke/<melodie>/…-summen-….mp3`, dieselbe wie das heutige Rätsel am Notenpult) und lässt das Stück leuchten, das gerade die klingende Note trägt (Zeiten aus `audio/stuecke/zeiten.json`, wie beim Mitlesen im Spiel; fehlt der Ton, läuft es stumm mit derselben Zeitreihe). Das zeigt die Reihenfolge der Melodie, löst aber nichts: Legen muss das Kind selbst. Kostet Zeit und Zuhören, kein Text nennt es leichter, nichts erscheint von selbst nach Fehlversuchen.
  **Nur Vorschlag, nicht gebaut:** Der blasse Rahmen (Art b) als Fund in der Welt (zum Beispiel ein Bogen Transparentpapier oder ein Notenständer im Arbeitszimmer), der erst gefunden werden muss und dann an Stelle von Art a angeboten wird. Art b ist dafür fertig und umschaltbar.
- **Zufälle zum Fotografieren:** `window.__p` gibt der Seite einen Prüfzugang (Zustand, Stapel, Umrechnung in Bildschirmkoordinaten) für Playwright-Skripte. Kein Teil der Bedienung.

## Empfehlung

- **6 Teile**, Stufe 1 mit **Art a (frei)** und Fangabstand 12. Am Telefon quer ist das kleinste Stück im Mittel 65 Pixel dick und nie unter 44 (gemessen über alle Blätter und je 10 Startzahlen), das Blatt ist noch gut zu überblicken, jedes Stück hat Noten. 4 Teile sind schnell gelegt (kleinstes im Mittel 85 Pixel), ab 8 Teilen liegt das kleinste Stück im Mittel bei 53, bei 10 bei 50 Pixel, also nahe dem Mindestmaß. In der Art b (Rahmen) sind es wegen des kleineren Blatts 12 Prozent weniger (kleinste Dicke dann ab 39 Pixel).
- **Art a** für alle; **Art b** als zweiter Weg (Fund in der Welt) oder für Stufe 2, wo Drehen und Platzsuchen zusammen schon genug sind.
- Stufe 2 mit 5 Teilen.

## Was der Auftraggeber prüfen soll

1. Sehen die Stücke wie gerissenes Papier aus (Risskante, weißer Faserrand, Schatten)? Mir fehlen noch echte Papierfasern; bei starker Vergrößerung wirkt die Kante etwas treppig.
2. Ist 6 Teile, Art a, Fangabstand 12 für Kinder von 9 bis 10 Jahren am Telefon richtig? Zu leicht, zu schwer?
3. Stufe 2: Ist ein Tipp zum Drehen gut, oder drehen Kinder aus Versehen beim Greifen (Greifen bewegt erst ab 8 Pixel Weg)?
4. Passt der Zweite Weg „Pip summt, die Stücke leuchten“, oder soll es der Rahmen als Fund sein?
5. Echtes Gerät: iPhone Safari quer, Tablet.

## Offene Fragen (für den Entwurf)

- **Stücke im Spiel gegen Teile im Puzzle:** Im Spiel findet das Kind je Blatt 2 bis 3 Stücke (Gegenstände in der Tasche, `blatt_a` und so weiter). Das Puzzle hat 4 bis 10 Teile. Möglichkeiten: (1) Alle Fundstücke sind schon Puzzleteile (das Blatt wird in genau so viele Teile zerrissen, wie das Kind findet; Blätter mit 2 Fundstücken sind dann sehr leicht). (2) Jedes Fundstück ist ein größeres Stück, das beim Zusammensetzen in kleinere Teile zerfällt (Fundstücke an den ersten Rissen, Feinzerlegung darin). (3) Das Puzzle bekommt eine eigene Teilezahl je Blatt und wird erst gelegt, wenn alle Fundstücke da sind. Empfehlung (3), Teilezahl wächst mit den Akten (Akt 1: 4, später 6 bis 8).
- **Stufen den Blättern zuordnen:** Blätter 1 bis 3 Stufe 1, ab Blatt 4 Stufe 2? Die Entscheidung sagt nur „früh“ und „später“.
- **Kurze Melodien** (Blatt 1, 5, 7, 8, 5 bis 9 Noten) tragen nicht 8 bis 10 Teile: Teilezahl je Blatt deckeln oder das Blatt mit Leerzeilen füllen?
- **Rahmen als Fund:** Wo liegt er, und gilt er für alle späteren Blätter?
- **Zeit und Wiederholen (Regel 14):** Kein Messen ist eingebaut. Soll es einen Anreiz zum Wiederholen geben (nächstes Blatt schwerer)?

## Beim Einbau ins Spiel (nur beschrieben)

Betroffen wäre ein neuer Rechenteil (die Funktionen aus `rein.js` ohne die Werkstatt-Besonderheiten, als neues Skript, das die Integration in `skripte.json` einträgt, etwa vor `ansicht/raetsel/notenblatt.js`) und der Austausch der Ansicht.

- `ansicht/raetsel/notenblatt.js` (`legen`, `lageText`, 66 Zeilen): Streifen mit Plätzen, Tausch per Ziehen und Knopf „Drehen“ fällt weg. Neu: Tisch als SVG wie `werkstatt/puzzle/puzzle.js` (Stücke, Schatten, Hit-Test, Einrasten, Gruppen, Tastatur, Ansagen). `fenster('legen',…)` samt Fokusfalle und Schließen bleibt. Die Pip-Hilfe (`WELT.hinweis`) und `sprich(r.lines…)` nach dem Fertigwerden bleiben.
- `welt.js` (Strang kern): `auslage`, `lageRichtig`, `zusammensetzen`, `loesung` kennen nur Reihenfolge und Drehung 0 oder 180 je Stück der Kombination. Sie müssten durch „fertig, wenn das Puzzle ganz ist“ ersetzt werden; das Puzzle selbst (Lage der Stücke) wird wie heute nicht gespeichert. Der Suchlauf (`loesung`) zählt das Zusammensetzen als einen Zug und bleibt davon unberührt, wenn `zusammensetzen(z,K,id,…)` ein Ergebnis ohne Lage annimmt.
- `raeume/gegenstaende.js`: `KOMBI[].stuecke` (`takte`, `schluessel`, `taktangabe`, `schluss`) bestimmt heute, welche Takte das Fundstück zeigt (`WELT.gegenstand` für das Notenbild in der Tasche mit `riss`). Für Option (1) oder (2) oben bliebe es; für (3) würde das Puzzle nur `melodie` und die Teilezahl brauchen, neue Felder `teile` (4 bis 10), `stufe` (1 oder 2), `seed` je Kombination. Die Hinweise (`hinweise`) und die Zeile „Die drei Stücke passen genau zusammen“ (`lines`) müssten zum neuen Rätsel passen („Setz die Stücke zusammen“), das ist ein geänderter Satz und braucht eine neue Aufnahme (Regel 8, Raum `fertig:false` ausgenommen).
- `ansicht/tasche.js` (Knopf „Zusammensetzen“, `vollstaendig`): bleibt.
- `welt.css`: die Regeln `.ov2.legen …` (Zeilen 311 bis 345) werden ersetzt.
- Texte: `Schieb die Stücke an ihren Platz und dreh sie richtig herum.` (Aufgabentext), `aria-label` der Stücke und die Ansagen kommen aus der Werkstatt-Seite (deutsch, neu zu sprechen nur, wenn sie vertont werden; sie sind es nicht).
- Tests: `tests/raeume-akt1.test.js` und `tests/raeume-akt2.test.js` (Kombinationen und Auslage), `tests/welt.test.js` und `tests/pruefung.test.js` (Zusammensetzen und Suchlauf), `tests/e2e/raetsel/notenblatt.spec.js`, `tests/e2e/durchspiel-akt1.spec.js` bis `-akt4.spec.js`, `tests/e2e/hilfen/basis.js` (Hilfe, die das Zusammensetzen im Durchspiel macht), `tests/e2e/mobil.spec.js`, `tests/e2e/leiste-tasche.spec.js`. Die Durchspiele brauchen eine Lösehilfe (wie `tastaturLegen` und `loese` in den Playwright-Skripten dieser Sitzung, mit `window.__p`-ähnlichem Zugang oder über `WELT.loesung`).
- Barrierefreiheit: Regel 10 (Tastatur, beschriftet) ist erfüllt, der Einbau müsste `setHTML` für alles nutzen, was als Text kommt; die Werkstatt baut ausschließlich per DOM-Methoden.
- Offline-Paket: neues Skript und eventuell Bilder kommen mit `npm run paket` hinein.

## Dateien

- `index.html`: Seite, Stil, Erklärung, Einstellungen.
- `rein.js`: Rechenteile (Blatt, Zerreißen, Spiel, Werte), laufen in Node und im Browser.
- `puzzle.js`: Zeichnen, Zeigerbedienung, Tastatur, zweiter Weg.
- `LIESMICH.md`: diese Datei.
- `tests/werkstatt-puzzle.test.js`: 22 Tests der reinen Teile und der Seite.

## Ungeprüft

- Echtes iPhone und iPad (Safari), Berührung nur per CDP in Chromium und Maus in WebKit.
- Bildschirmleser (VoiceOver, NVDA): Beschriftungen und Ansagen sind gesetzt, aber nicht gehört.
- Ton des zweiten Wegs: Die Zeitreihe lief stumm (Chromium ohne Tonausgabe); Wiedergabe im Browser nicht gehört.
- Hochformat am Telefon: nicht gezielt geprüft (Tisch passt sich an, bei starkem Wechsel des Seitenverhältnisses neu verteilt).
