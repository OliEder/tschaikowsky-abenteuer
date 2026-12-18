# Strang werkstatt

Mechaniken, die außerhalb des Spiels gebaut und erprobt werden (`werkstatt/**`, Regel 14 in `AGENTS.md`). Eigener Strang seit dem 17.12.2026 (Entscheidung des Auftraggebers), damit die Werkstatt neben der Arbeit an der Darstellung weitergehen kann. Arbeitsordner `.worktrees/werkstatt`, Branch `strang/werkstatt`, Port 8005.

## Stand
- **Kern geteilt (18.12.2026, Auftrag B der Sitzung `ansicht-notenspiel`):** Der Kern des Notenspiels liegt jetzt in `ansicht/notenspiel/rein.js` (reine Teile, Objekt `Takt`) und `ansicht/notenspiel/kern.js` (`Notenspiel.erzeuge(...)`: Uhr, Töne, Zeichnen, Runde, Eingaben); `werkstatt/takt/takt.js` ist nur die Schale der Seite (Menü, Einstellungen, Ergebnisse), `werkstatt/takt/index.html` lädt `katalog.js`, `rein.js`, `kern.js`, `takt.js`. Das Spiel benutzt dieselben beiden Dateien (`ansicht/raetsel/mittippen.js`, Fenster `notenspielFenster`). Neu im Kern: Instrumente `kleinetrommel`, `becken` und `drehorgel` (ein Knopf, Ersatztöne aus Tamburin und Triangel), Rückrufe `beiEnde`, `beiAbbruch`, `beiVersatz`, Optionen `kontext`, `stumm`, `ruhig`, `speicher`, `escape`, `bestKey`. Tests: `tests/werkstatt-takt.test.js` (jetzt gegen `rein.js`), `tests/e2e/werkstatt-takt.spec.js`, `tests/e2e/hilfen/notenspiel.js` (spielt eine Runde mit synthetischen Eingaben). Änderungen am Notenspiel gehen künftig in diese Dateien, nicht mehr in `werkstatt/takt/takt.js`; die Werkstatt-Sitzung merged `strang/ansicht-notenspiel` (oder die Integration) vor der nächsten Änderung.
- Notenspiel (`werkstatt/takt/`): Noten mit echten Notenwerten, Einzählen, Tastatur, Wertung 0 bis 100. Längenbalken seit dem 17.12.2026 in der Notenzeile (Skizze Fassung A): hinter der Note, über den Linien (dünn nachgezogen), so hoch wie der Zielkreis, 30 Prozent Deckkraft, beim Halten gleichmäßig bis 100 Prozent; gehaltene Note bleibt im Kreis stehen (Balken wird kürzer), beim Loslassen ab 90 Punkten kräftig spritzen, ab 50 klein spritzen, darunter herunterfallen (kurze Noten stehen 160 ms). Tamburin: Rasseln (erster Knopf) über, Schlagen unter der Linie, zwei kleinere Zielkreise in Knopffarbe. Reine Funktionen `balkenDeckkraft`, `balkenRest`, `knopfLage`, `abgangArt` mit Tests. Ungeprüft: echtes Gerät, Spielgefühl.
- Notenspiel, Umbau vom 18.12.2026 (Branch `strang/werkstatt`, ungeprüft auf echtem Gerät):
  1. **Eine Uhr:** Spielzeit aus `AudioContext.currentTime`; die Aufnahme ist im Originaltempo ein `AudioBufferSourceNode`, der bei `start(T0, Beginn)` auf derselben Uhr beginnt, Klicks und Einzeltöne werden auf dieselbe Uhr geplant. Schnittstelle „Zeitgeber“ (`zeitgeberKontext`, `zeitgeberElement`, Wahl in der reinen Funktion `zeitgeberArt`). Rückfall auf das Audio-Element (mit geschätzter Zeit) bei langsamen Tempi mit Aufnahme, bei Lade- oder Dekodierfehlern und wenn der Kontext nicht läuft; `?zeitgeber=element` erzwingt den Rückfall (zum Messen). Start nur aus dem Knopf, `resume()` wird abgewartet (höchstens 1,5 s).
  2. **Selbst spielen im Kreis:** Noten aus dem Katalog (`eAusKatalog`, Zeiten aus Takt, Achtelwerten und dem Takt der Aufnahme, `grundTakt`), Durchgänge hängen ohne Lücke aneinander (`gesamtRunde`, `durchgangAnhaengen`), Wertung je Durchgang (`wertungDurchgang`), Serie läuft weiter, Bestwert je Instrument und Tempo. Nach gutem Durchgang eine Stufe schneller (0,6 bis 1,3 in Schritten von 0,1, Ansage „schneller!“), „Tempo halten“ schaltet es ab; entschieden wird nach 60 Prozent des Durchgangs oder sobald die neuen Noten ins Bild liefen (`entscheidungsZeit`). Triangel und Tamburin: das Spiel spielt die Melodie mit Klaviertönen. Ohne Eingabe über einen Durchgang endet es; „Stopp“ zeigt die Durchgänge.
  3. **Mitzählen:** zweiter Vorlauftakt „Jetzt du: eins, zwei, …“, Versatz aus den Tippern (Median, mindestens drei, Streuung höchstens 60 ms, Ausreißer über 120 ms vom Median zählen nicht, ±250 ms), erster Wert gilt ganz, danach gleitend (ein Drittel neu); in `SPEICHER` als `versatz`; Startwert aus `outputLatency`/`baseLatency`. Wertung und Haltebalken ziehen den Versatz ab. Einstellungen: Anzeige, „zurücksetzen“, Schalter „Mitzählen“.
  4. **Starttempo:** `startTempo` (Ziel etwa ein Einsatz je Sekunde): Triangel im Originaltempo, Flöte und Tamburin Schneckentempo. Nur Voreinstellung, die eigene Wahl je Instrument (`tempoWahl`) gilt danach.
- Plakatstrecke (`werkstatt/plakat/`): ins Spiel übernommen.

## Nächster Schritt
Der Auftraggeber spielt den Umbau auf einem echten Gerät (Telefon, Bluetooth) und sagt, ob es „rund“ läuft. Danach: vorab erzeugte langsame Fassungen der Aufnahmen (dann nur `zeitgeberArt` auf `rate>=1` durch „Puffer vorhanden“ ersetzen), längere Notenfolgen im Katalog, Tonhöhen-Stufen für die Flöte.

## Danach (Wünsche des Auftraggebers vom 17.12.2026, noch nicht gebaut)
1. (gebaut am 18.12.2026, offen: langsame Fassungen vorab in der Klangwerkstatt erzeugen statt im Browser strecken, siehe Wünsche)
2. (gebaut am 18.12.2026)
3. (gebaut am 18.12.2026)
4. Tonhöhen-Stufen für die Flöte: richtige Tonhöhe drücken, Notenname erst sichtbar, später weg. Geeignete Stücke nach Zahl der verschiedenen Töne: Marsch 3, Walzer 4, Arabisch, Trepak, Zuckerfee, Chinesisch je 5; Rohrflöten 10 (ungeeignet).
5. Musikbattle gegen den Mäusekönig, Notenwerte aus der Klangwerkstatt, Klangfarben-Detektiv (zwei Fassungen).

## Rückmeldungen des Auftraggebers vom 17.12.2026 nach dem Umbau der Balken
- Die Balken in der Notenzeile bleiben vorerst so (Überlappen der Enden bei dichten Vierteln, Rasseln oben und Schlagen unten, Note bleibt bis zum Loslassen stehen). **Kurz vor dem Erzeugen der Sprachaufnahmen** wird entschieden, ob noch einmal umgestellt wird (auch: Schlag als gewöhnliche Note oder als Kreuz; Pip erklärt das Tamburin nach dem ersten Spielen, `docs/entscheidungen.md`).
- **Länger spielen:** Die Runde bricht ab, wenn man gerade im Fluss ist. Heute: 8 Takte voreingestellt, 16 wählbar; die Aufnahmen sind kurz (Marsch 16 Takte, Walzer 27). Gewünscht ist, weiterspielen zu können. Wege: Voreinstellung auf die ganze Aufnahme; nahtlos im Kreis weiterspielen, solange man will (wie beim alten Mittippen), mit Wertung je Durchgang; längere Aufnahmen aus der Klangwerkstatt.

## Bestandsaufnahme der Einzeltöne (18.12.2026, Schritt 0)
Quelle: `audio/spiel/index.json` (je Ton `midi`, `datei`, optional `vorlauf_ms`), im Spiel `toeneFuer`, `tonWaehlen` (schiebt in Oktaven in den Umfang, dann nächster vorhandener Ton), `SPIEL` (geladener Index). Töne liegen chromatisch, jeder Halbton.

| Instrument | Umfang (MIDI) | Töne |
|---|---|---|
| Flöte | 67 (g4) bis 96 (c7) | 30 |
| Klavier | 48 (c3) bis 84 (c6) | 37 |
| Harfe | 55 (g3) bis 96 (c7) | 42 |
| Celesta, Glockenspiel | 72 (c5) bis 96 (c7) | je 25 |
| Kontrabass (gestrichen, gezupft) | 28 (e1) bis 60 (c4) | je 33 |
| Triangel | ohne Tonhöhe | `offen`, `gedaempft` |
| Tamburin | ohne Tonhöhe | `schlag`, `schuettler` |

Tonhöhen der Melodien (`KATALOG.melodien`, tiefster bis höchster Ton) und wer sie ohne Umstimmen und ohne Oktavsprung spielen kann:

| Stück | Umfang (MIDI) | Flöte | Klavier | Harfe | Celesta/Glockenspiel |
|---|---|---|---|---|---|
| Marsch | 74 bis 78 | ja | ja | ja | ja |
| Walzer | 69 bis 79 | ja | ja | ja | nein (a4 fehlt, 3 Halbtöne) |
| Zuckerfee | 74 bis 79 | ja | ja | ja | ja |
| Trepak | 72 bis 79 | ja | ja | ja | ja |
| Ouvertüre, Chinesisch | 70 bis 82 | ja | ja | ja | nein (2 Halbtöne) |
| Arabisch, Spanisch | 67 bis 79 | ja | ja | ja | nein (5 Halbtöne) |
| Schneeflocken | 64 bis 79 | nein, e4 fehlt (3 Halbtöne) | ja | ja | nein |
| Rohrflöten | 61 bis 79 | nein, c#4 fehlt (6 Halbtöne) | ja | ja | nein |

Folgerung: Für Marsch und Walzer reichen die Flötentöne ohne Lücke. Für Triangel und Tamburin (Begleitmelodie aus Einzeltönen) nimmt das Spiel das Klavier: es deckt alle zehn Melodien vollständig ab. Umstimmen ist nicht nötig; wo ein Ton unter dem Umfang liegt (Flöte bei Schneeflocken und Rohrflöten), springt `tonWaehlen` eine Oktave hoch. Es fehlen keine Klangdateien für die Prototypen. Wünsche an die Klangwerkstatt: Flöte ab d4 abwärts ergänzen (Rohrflöten, Schneeflocken), tiefere Celesta- und Glockenspieltöne (a4 und tiefer).

## Blockiert durch
nichts

## Wünsche
An medien/Klangwerkstatt:
- Vorab erzeugte langsame Fassungen (60, 80 Prozent, Tonhöhe erhalten) der Aufnahmen: erst dann läuft die Aufnahme in langsamen Tempi über die Kontext-Uhr statt über das Audio-Element.
- Fehlende Einzeltöne: Flöte unter g4 (d4 bis f#4, für Rohrflöten und Schneeflocken), Celesta und Glockenspiel unter c5 (bis a4, für den Walzer).
- Längere Notenfolgen im Katalog (heute 3 bis 4 Takte je Stück, also kurze Kreise).

## Messung der Uhr (18.12.2026, Headless-Chromium, Skripte in der Sitzung, nicht im Repository)
Spielzeit `jetzt()` gegen `performance.now()` je Bild über rund 9 s (Marsch, Originaltempo), Abweichung von der ausgleichenden Geraden:

| Zeitgeber | Bilder | Mittel | Maximum | Rücksprünge |
|---|---|---|---|---|
| Audio-Element (Rückfall, `?zeitgeber=element`) | 534 | 10,5 ms | 29,8 ms | 0 |
| Kontext-Uhr | 532 | 1,3 ms | 3,0 ms | 0 |

Selbst spielen, synthetische Tastendrücke genau auf den Noten über vier Durchgänge: Abstand der letzten Note zur ersten des nächsten Durchgangs gleich dem Sollwert (0,952 s und 0,865 s, auch beim Tempowechsel 1,1 zu 1,2), Punkte 159, 196, 198 (mit Kombo-Faktor), jeweils 14 von 14 getroffen. Mitzählen mit um 80 ms verspäteten Tippern: gemessen 85 bis 87 ms (die synthetischen Tipper hängen an der Bildfolge von 16 ms), Punkte 159 gegen 130 ohne Mitzählen bei gleicher Verspätung.
Was das beweist: die Zeitzählung ist gleichmäßig und die Rechnung an der Naht stimmt. Was nicht: Headless-Chromium hat eine andere Tonausgabe (keine echte Ausgabeverzögerung, kein Bluetooth), Gehör und Spielgefühl sind ungeprüft. Ob `decodeAudioData` und das Audio-Element den Anfang der MP3 gleich behandeln (`kodierversatz_roh_s`), ist am Gerät zu hören.
