# Notenblatt-Puzzle (Werkstatt)

**Seit dem 21.12.2026 im Spiel** (auf Anweisung des Auftraggebers: alles Gebaute kommt in die nächste Version, auch ohne Abnahme; Stufen und Teilezahl je Blatt in `raeume/gegenstaende.js`, `puzzle:`). Probe zu den Entscheidungen vom 18.12.2026 in `docs/entscheidungen.md` („Notenblatt-Puzzle: echte gerissene Teile“, „Drehen“). Eigene Seite, nicht im Spiel, nicht im Offline-Paket. Branch `strang/werkstatt-puzzle`. Die Integration übernimmt diese Notizen in `docs/arbeit/werkstatt.md` und setzt den Link in `werkstatt/index.html` (beides war nicht Teil des Auftrags).

Adresse: `werkstatt/puzzle/` (zum Beispiel `http://localhost:8006/werkstatt/puzzle/`). Alle Einstellungen stehen in der Adresse (`?blatt=b2&n=6&stufe=1&art=frei&fang=12&seed=1&zw=aus`) und als kopierbarer Text unten im Einstellungsfeld.

## Stand

Gebaut und geprüft (Unit-Tests, Playwright mit Chromium und WebKit, Maus, Berührung per CDP, Tastatur):

- **Zerreißen im Code** (`rein.js`, `zerreisse`): Ein Rechteck wird wiederholt von schrägen Geraden geteilt (Winkel 20 bis 70 Grad zur Waagrechten, größtes Stück zuerst, Flächenverhältnis 30 bis 70 Prozent). Es entstehen Dreiecke, Trapeze, Vierecke, Fünfecke, nie Nadelspitzen (kleinster Winkel mindestens 28 Grad, bei Not 22). Über jeden Schnitt legt sich eine fransige Risslinie (drei Wellenlängen plus Zackenrauschen, 1 bis 2 Einheiten Zacken, Punkte alle 0,7 bis 1,9 Einheiten). Der Riss ist an beiden Nachbarn derselbe Punktzug, bei Rissen, die auf einem anderen Riss enden, beginnt er genau an dessen Punkt (T-Stellen). Wiederholbar mit der Startzahl.
  Getestet: Flächensumme gleich Blattfläche, Stichproben (jeder Punkt liegt in genau einem Stück), jedes Stück ein einfaches Vieleck, jede innere Kante kommt an genau zwei Stücken vor, die äußeren genau einmal und ergeben den Umfang, Nachbarschaft gegenseitig und zusammenhängend.
- **Mindestmaß und Noteninhalt:** Die kleinste Dicke eines Stücks (Zangenmaß des groben Vielecks) ist am Telefon 844×346 (844×390 minus Kopfleiste) mindestens 44 Pixel; die Seite zeigt das gemessene Maß. Jedes Stück soll mindestens einen Tintenpunkt tragen (Notenkopf, Schlüssel, Taktzahl, Taktstrich). Kurze Melodien (Blatt 1, 5, 7, 8) haben dafür zu wenig Noten für 8 bis 10 Teile; die Seite senkt dann die Zahl und sagt es (Hinweis im Einstellungsfeld). Bis 6 Teile gilt es für alle Blätter und alle geprüften Startzahlen, Blatt 3 (Ouvertüre) hält auch 10.
- **Blätter:** alle acht des heutigen Rätsels (Kombinationen b1 bis b8 aus `raeume/gegenstaende.js`). Seit dem Folgeauftrag zeigen sie **längere Fassungen** der Melodien (`noten.js`, siehe unten „Folgeauftrag: Notenbild und mehr Noten“) auf **vier Zeilen**, gesetzt mit `notenbild` und der eingebetteten Notenschrift Bravura. Mädchen oder Junge: ohne Unterschied, das Blatt hängt nicht davon ab.
- **Wie scharf:** Die Notenbilder sind reine Vektoren (SVG, Umrisse der Notenschrift Bravura, kein Rasterbild). Gerissene Stücke sind Ausschnitte per Clip-Pfad desselben Blatts, also bei jeder Vergrößerung scharf. Ein Blatt ist 130 bis 190 Einheiten breit und 113 hoch (ein Linienabstand 3 Einheiten).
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
- `rein.js` liegt seit dem Einbau ins Spiel (21.12.2026) in `ansicht/raetsel/puzzle-rein.js` (Rechenteile: Blatt, Zerreißen, Spiel, Werte; laufen in Node und im Browser); diese Seite lädt sie von dort. Das Spiel zeichnet den Tisch in `ansicht/raetsel/puzzle-tisch.js` und baut das Fenster in `ansicht/raetsel/notenblatt.js`.
- `puzzle.js`: Zeichnen, Zeigerbedienung, Tastatur, zweiter Weg.
- `LIESMICH.md`: diese Datei.
- `tests/werkstatt-puzzle.test.js`: 22 Tests der reinen Teile und der Seite.

## Ungeprüft

- Echtes iPhone und iPad (Safari), Berührung nur per CDP in Chromium und Maus in WebKit.
- Bildschirmleser (VoiceOver, NVDA): Beschriftungen und Ansagen sind gesetzt, aber nicht gehört.
- Ton des zweiten Wegs: Die Zeitreihe lief stumm (Chromium ohne Tonausgabe); Wiedergabe im Browser nicht gehört.
- Hochformat am Telefon: nicht gezielt geprüft (Tisch passt sich an, bei starkem Wechsel des Seitenverhältnisses neu verteilt).


## Folgeauftrag: Notenbild und mehr Noten (18.12.2026)

Rückmeldung des Auftraggebers: Risskanten bleiben; zu verbessern war das Notenbild: mehr Noten, Taktstriche nie auf einer Note oder einem Vorzeichen, sauberer Violinschlüssel mit freier Notenschrift.

**A. Freie Notenschrift.** Bravura 1.482 (Steinberg, SMuFL, SIL Open Font License 1.1), Umrisse von 33 Zeichen als SVG-Pfade in `ansicht/notenbild.js` (20 349 Bytes Daten, kein Nachladen, offline), erzeugt von `docs/medien-quellen/notenschrift/glyphen.py`; Lizenztext, Urhebervermerk, Herkunft, Prüfsumme und die Bedingungen der OFL in `docs/medien-quellen/notenschrift/` und `docs/medien.md`. Die Zeile für `CREDITS` steht in `docs/medien.md` (die Integration trägt sie in `data.js` ein). Maße nach SMuFL: ein Linienabstand ist 3 Einheiten (250 Schrifteinheiten), Halsansätze und Fähnchen sitzen an den Ankerpunkten der Schrift.

**B. Sauberer Satz** (`ansicht/notenbild.js`, für das ganze Spiel: Notizbuch, Notenpult, Tasche, Rätsel). Alte Aufrufe bleiben gültig; neu sind nur freiwillige Angaben (`tonart`, `breite`, Pausen `['r',Dauer]`, Zeichen `b` und `s` als dritter Eintrag, Sechzehntel, Zweiunddreißigstel, punktierte Achtel, Triolen). Der Satz: Platz nach dem Notenwert (logarithmisch), festes Mindestmaß zwischen den Zeichen, Taktstriche mittig in eigener Lücke (mindestens 0,85 Linienabstände zu beiden Seiten), Vorzeichen nach den Regeln des Satzes (gelten im Takt, nur in derselben Oktave, Auflösung, nicht bei gebundener Fortsetzung), Schlüssel, Vorzeichnung und Taktangabe am Zeilenanfang, Hälse ab der Mittellinie abwärts, Fähnchen der Schrift. Die Prüfung `notenbildPruefung` meldet Überschneidungen der Zeichenkästen; getestet für alle Melodien des Katalogs in allen Arten, wie das Spiel sie zeichnet (Notizbuch, Notenpult, Stücke und ganze Blätter der Tasche, Dehnen auf feste Breite): 79 Bilder, keine Überschneidung (die Schneeflocken haben eine punktierte Ganze und können nicht gezeichnet werden, wie schon vorher).

**C. Mehr Noten.** `noten.js` (erzeugt von `docs/medien-quellen/notenschrift/aus_musicxml.py`) hält je Melodie eine längere Fassung der Melodiestimme, gelesen aus den MusicXML-Partituren der Klangwerkstatt (nur gelesen). Das Skript prüft den Anfang gegen die einstimmige Melodiedatei (`-melodie.musicxml`) und gegen den Katalog des Spiels (Einsatz und Tonhöhe, Oktave wie im Spiel).

| Blatt | Stück, Takte der Partitur | Noten vorher (Katalog) | Noten nachher (auf dem Blatt, Takte) | Stimme in den Takten |
|---|---|---|---|---|
| 1 | Blumenwalzer, T. 38 bis 49 | 5 | 38 (12 Takte) | Horn 1 (T. 38 bis 44), Klarinette 1 (T. 45 bis 49); T. 40 und 41 nur der gebundene Ton |
| 2 | Marsch, T. 1 bis 8 | 14 | 35 (6 Takte) | Klarinette 1 und Trompete 1 spielen dasselbe (T. 1 bis 4), ab T. 5 die Violinen |
| 3 | Ouvertüre, T. 1 bis 12 | 25 | 40 (12 Takte) | Violinen I |
| 4 | Rohrflöten, T. 3 bis 8 | 19 | 34 (6 Takte) | Flöten I und II; T. 7 und 8 reichen bis a3 |
| 5 | Chinesischer Tanz, T. 2 bis 12 | 7 | 29 (11 Takte, davon 11 Pausen) | Flöte 1 |
| 6 | Arabischer Tanz, T. 14 bis 25 | 14 | 25 (12 Takte) | Violinen 1 (Melodie) |
| 7 | Trepak, T. 1 bis 8 | 9 | 43 (8 Takte) | Violinen I |
| 8 | Tanz der Zuckerfee, T. 5 bis 12 | 7 | 40 (8 Takte) | Celesta |

Offene Fragen der Quelle: **Marsch** T. 5 bis 8: Die Violinen führen zwei Linien (Achtel und Sechzehntel auf dem Nachschlag) in einer Stimme, die Klangwerkstatt zählt beides als Melodie; das Blatt zeigt sie als eine Linie wie die Fassung zum Summen. Beim **Walzer** wechselt die Melodie von den Hörnern zur Klarinette (T. 45), die Aufnahme folgt ihr. **Chinesischer Tanz** gibt nur ein zweitaktiges Thema her (T. 3 und 4, viermal gespielt) mit Läufen aus Septolen, Quintolen und Neunteln: Die Läufe sind ausgelassen, wie schon im Katalog (Auftaktlauf als Pause, Abgang auf dem ersten Ton gehalten, sechs Stellen); darum nur 29 Noten und viele Pausen. **Arabischer Tanz**: ein Fünferlauf in T. 19 gehalten, das lange g (T. 19 bis 21) liegt über drei Takte gebunden. **Zuckerfee** T. 7: Der Katalog schließt mit einem langen d, die Partitur hat an dieser Stelle (erster Ton in T. 7) ein cis, das Notenbild der längeren Fassung folgt der Partitur; das ist die einzige Abweichung vom Katalog in den übernommenen Takten außer dem Walzer (Katalog: das Sechzehntel fis vor T. 40 auf die Eins gelegt). Nicht gezeichnet werden Bögen (Legato), Akzente und Dynamik; Staccato steht als Punkt, Haltebögen als Bogen. Die Notenschrift des Spiels bietet keine Balken: Achtel und Sechzehntel tragen Fähnchen.

Es passen so viele Takte auf das Blatt, wie auf vier Zeilen (Breite höchstens das 1,75fache der Höhe) gehen; die Zahl der Teile ohne leeres Stück ist damit für 6 Teile bei allen acht Blättern erfüllt (Test, 5 Startzahlen).

**Zu den Aufnahmen.** „Pip summt“ nimmt die Zeiten der Einsätze aus `audio/stuecke/zeiten.json` (`stimme`), vom Skript je Note vorberechnet (`summen.zeit` in `noten.js`; alle Töne haben eine Zeit). Die Summ-Aufnahmen decken die gewählten Takte ab: Walzer T. 38 bis 60 (28,7 s), Marsch T. 1 bis 16 (32,7 s), Ouvertüre T. 1 bis 32 (36,2 s), Rohrflöten T. 3 bis 18 (29,4 s), Chinesischer Tanz T. 2 bis 16 (31,1 s), Arabischer Tanz T. 5 bis 32 (37,2 s), Trepak T. 1 bis 48 (41,2 s), Zuckerfee T. 5 bis 16 (23,9 s). Die Blätter benutzen nur den Anfang davon.

**Wie die längeren Fassungen später in den Katalog kämen (nur beschrieben).** `raeume/katalog.js` kennt je Melodie nur `[Ton, Dauer]` (Dauern 1, 2, 3, 4, 6, 8 Achtel, keine Pausen, keine Triolen, keine Tonart, bei einigen Stücken doppelte Notenwerte). Für die längeren Fassungen müsste der Katalog Pausen, Haltebögen, Triolen, Sechzehntel und eine Tonart kennen; `pruefung.js` (Tonbereich c4 bis c6, Dauern 1 bis 8) und die Tests in `tests/raeume*.test.js`, die Zahl und Reihenfolge der Katalognoten prüfen, müssten mitgehen; das Notenspiel (`ansicht/notenspiel/`) und das Mitlesen (`ansicht/noten.js`: Note i gehört zu `zeiten.json` `melodie[i]`) hängen an Katalognote i, `klang/zeiten.py` der Klangwerkstatt müsste die Zeiten für die längere Liste neu schreiben (`melodie`), und der Auftraggeber müsste Ausschnitte wählen, die zu den Aufnahmen passen. Bis dahin bleibt die längere Fassung eine Werkstattdatei.

**Was im Spiel anders aussieht.** Alle Notenbilder des Spiels sind jetzt gestochen gesetzt (anderer Schlüssel, andere Köpfe, Fähnchen statt Strichen, Taktstriche mit Luft, Vorzeichen stehen vor der Note, Schlussstrich dünn und dick). Die Zeilen sind etwas breiter bei Achteln und Sechzehnteln, schmaler bei Halben. Das Mitlesen (Marke, klingende Note) funktioniert wie vorher; die klingende Note bekommt einen goldenen Rand (der Kopf der Schrift liegt über dem Marker `ellipse.n`, den `ansicht/noten.js` und `welt.css` ansprechen; ein ganz goldener Kopf bräuchte eine Zeile in `welt.css`).

## Dritte Runde (18.12.2026): Balken, Zeilen, goldene Note, Telefon quer

- **Balken** (`ansicht/notenbild.js`): Achtel und kürzere innerhalb einer Zählzeit (4/4, 3/4, 2/4 je Viertel, 2/2 je Halbe, 6/8, 3/8, 12/8 je punktierte Viertel) werden mit Balken verbunden; Pausen und längere Noten unterbrechen; eine einzelne Note behält ihr Fähnchen; gemeinsame Halsrichtung nach dem fernsten Kopf; Balken ein Parallelogramm von 0,5 Linienabständen Dicke, Neigung aus dem Verlauf der Köpfe (höchstens 0,25), zweiter und dritter Balken im Abstand 0,75, Teilbalken bei punktierten Figuren, Hälse bis an die Außenkante; Triolen unter einem Balken tragen nur die Ziffer 3. `notenbildPruefung` prüft die Balken (kein Balken durch Kopf, Vorzeichen, Taktstrich). Die im Auftrag genannte Regel `Takt.balkenSpanne` (`ansicht/notenspiel/rein.js`) ist keine Regel für Notenbalken, sondern setzt die Längenbalken der Notenspiel-Spuren (Dauer einer gehaltenen Note) ohne Kopfüberdeckung; die Gruppierung gilt darum nur nach den Zählzeiten der Taktart.
- **Taktstriche und Zeilen:** In den Daten stimmt die Summe der Notenwerte je Takt bei allen acht Blättern (Test); jeder Takt hat seinen Strich, geprüft je Zeile. Dass im Marsch (T. 5 bis 8) nur am Zeilenende ein Strich stand, lag daran, dass dort je Zeile nur ein Takt steht (dichte Violinfigur). Jetzt: je Zeile gleich viele Takte (höchstens ein Unterschied), alle Zeilen füllen die Blattbreite, die letzte nur dann kürzer, wenn sie weniger als die Hälfte füllt; ein gebundener Ton über den Zeilenwechsel bekommt einen kurzen Bogen am Zeilenende und am Anfang der nächsten Zeile (der Walzer hat ein f über drei Takte).
- **Klingende Note ganz golden:** `ansicht/noten.js` (`klingt` auch am Kopf der Schrift hinter dem Marker) und `welt.css` (`.noten .kopf.klingt`).
- **Telefon quer:** Kopfleiste 44 auf 36 Pixel (Tisch 844×354), Blatt höchstens 50 Prozent der Breite und 64 Prozent der Höhe (vorher 70), Randabstand der Stücke 7 statt 4 Einheiten. Folge: Linienabstand am Telefon 6 bis 8,4 Pixel je Blatt (vorher 6,4 bis 8,4). Bei 6 Teilen berühren die Stücke den Rand nicht; im freien Legen überlappen sie am Telefon weiter am Rand etwas, alle bleiben zu greifen (keine Mitte unter einem anderen Stück).

## Notenspiel mit der Notenschrift (18.12.2026)

`ansicht/notenspiel/kern.js` zeichnet Schlüssel, Kreuze der Tonart, Taktangabe, Notenköpfe (voll, hohl, ganz), Hälse, Fähnchen, Vorzeichen, Punkte und Pausen aus denselben Umrissen wie das Notenbild: `ansicht/notenbild.js` veröffentlicht `NOTENSCHRIFT` (benannte Daten, eine Quelle), der Kern macht daraus je Zeichen einmal ein `Path2D` und füllt es nur noch (kein Pfadtext je Bild). `ansicht/notenbild.js` muss davor geladen sein (im Spiel steht es schon davor in `skripte.json`; `werkstatt/takt/index.html` bekam die Zeile). Spielregeln unverändert: Lage der Köpfe (Mitte genau gleich), Zielkreis, Farben, Namen, Stufen, Kurbeln (keine Noten), Einstimmen, Kennenlernen.
- **Köpfe:** Die Köpfe der Schrift sind 1,18 Linienabstände breit, die früheren Ellipsen etwa 1,6: Darum werden sie mit dem Faktor 1,3 (ganze Note 1,1) gezeichnet; Breite 1,53 A gegen 1,69 A mit Rand (0,16 A weniger, am Telefon etwa 3 Pixel bei A = 19, bei 1440×900 etwa 4 Pixel bei A = 26), Höhe 1,30 A gegen 1,32 A, Mitte unverändert. Hälse sitzen an den Ankerpunkten der Schrift. Treffer leuchten wie vorher (gefüllter Kopf mit dunklem Rand).
- **Balken:** Achtel innerhalb einer Zählzeit (gleiche Gruppierung wie im Notenbild, `Takt.balkenGruppen` in `rein.js`, getestet) bekommen einen Balken, solange alle Noten der Gruppe ruhig laufen; steht eine im Kreis oder geht ab, tragen die übrigen wieder Fähnchen. Die Längenbalken (`Takt.balkenSpanne`, gehaltene Noten) sind etwas anderes und unverändert.
- **Zeit je Bild** (Zeit des Rückrufs je Bild, Chromium, 844×390, Flöte, 6 Sekunden, Mittel): vorher 0,38 Millisekunden, nachher 0,37 bis 0,43 (abwechselnd gemessen, die Messung schwankt mit der Last des Rechners um etwa 0,1); bei 1440×900 vorher 0,34 bis 0,45, nachher 0,35 bis 0,39. Spitzen höchstens 0,5 Millisekunden.
