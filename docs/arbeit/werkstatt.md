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

## Stufen der Flöte mit Tonhöhen (18.12.2026, gebaut von der Sitzung `ansicht-notenspiel`; seit dem Folgeauftrag 3 auch Harfe und Klavier, siehe `docs/arbeit/ansicht.md`)
Entscheidung des Auftraggebers: Das Notenspiel gilt für alle Instrumente; bei der Flöte gibt es schwerere Stufen, in denen man die Tonhöhe drücken muss. Gebaut im Kern (`ansicht/notenspiel/rein.js`, `kern.js`), in der Werkstatt wählbar (Zeile „Stufe“, nur bei Instrumenten mit `tonhoehen:true` in `Takt.INSTRUMENTE`; heute nur die Flöte), im Spiel in den Einstellungen und im Ergebnis.
- **Stufen:** 1 Rhythmus (ein Knopf, die ganze Melodie), 2 Töne mit Namen (ein Knopf je Tonhöhe, Namen über den Noten, Balken in der Farbe des Knopfs), 3 Töne ohne Namen (Namen über den Noten weg), 4 Vom Blatt (auch die Balkenfarben weg, einfarbig grau-blau; die Knöpfe behalten Namen und Farbe). Stufe 2 bis 4 spielen einen **Ausschnitt mit höchstens fünf verschiedenen Tonhöhen**.
- **Regel des Ausschnitts** (`Takt.ausschnittFuenf(noten,takt,anfang)`, rein, getestet in `tests/werkstatt-takt.test.js`): der längste zusammenhängende Abschnitt der Katalognoten mit höchstens fünf verschiedenen Tonhöhen, der an einem Taktanfang beginnt und an einem Taktende (oder am Ende der Melodie) aufhört; gibt es keinen von mindestens zwei Takten, der längste ab einem Taktanfang (Ende an einer beliebigen Notengrenze); bei Gleichstand der frühere; hat die ganze Melodie höchstens fünf Töne, ist es die ganze. `anfang`: Achtel vom Taktanfang bis zur ersten Note (Auftakt, aus `zeiten.json`).
- **Mit Aufnahme** (Marsch, Walzer: „Mitspielen“) werden Noten und Zeitmarken (`melodie[]` in `zeiten.json`) gleich zugeschnitten; die Runde beginnt am Taktanfang des Ausschnitts und läuft genau bis zu seinem Taktende, die Aufnahme dazu von `takte[..]` bis dahin. Beide Stücke haben höchstens fünf Töne, ihr Ausschnitt ist die ganze Melodie. Alle anderen Stücke laufen in den Tonhöhen-Stufen als „Selbst spielen“ (ohne Aufnahme, im Kreis).
- **Knöpfe:** je Tonhöhe einer, von tief nach hoch von links nach rechts, mit deutschem Notennamen (c d e f g a h, cis fis, es b …; ein Strich ′ je höherer Oktave nur bei gleichem Namen). Farben (Okabe und Ito): Blau `#0072b2`, Orange `#c1540a`, Grün `#00775a`, Violett `#8f3b8f`, Gelb `#f0c000` (dunkle Schrift); der Name am Knopf ist das zweite Merkmal. Tasten: bei fünf Knöpfen D F G H J, bei drei F G H, bei vier D F G H, bei zwei F G, bei einem G; zusätzlich die Zifferntasten 1 bis 5.
- **Wertung:** Einsatz 70 Prozent, Halten 30 Prozent wie bisher. Ein anderer Knopf zur richtigen Zeit (die Note, deren Einsatz im Fenster am nächsten liegt und noch frei ist) zählt 40 Prozent der Punkte der Note (`FALSCH_ANTEIL`); weil das unter der Trefferschwelle (50) liegt, beginnt die Serie von vorn wie bei jedem ungenauen Treffer (kein harter Bruch, kein Abbruch), die Note zählt nicht als „getroffen“, ist aber verbraucht. Es klingt immer der Ton des gedrückten Knopfs. Das Wort „Zu hoch“ oder „Zu tief“ steht gleich beim Drücken über dem Zielkreis; ein richtiger Knopf geht vor, auch wenn eine andere Note zeitlich näher liegt.
- **Bestwerte** je Stück, Instrument, Tempo und Stufe: Schlüssel `<stück>|<instrument>|<tempo>` für Stufe 1 (wie bisher), `…|s2` bis `…|s4` für die anderen. Die gewählte Stufe wird je Instrument gemerkt (`schwerWahl` im Speicher des Notenspiels).
- **Angebot:** Nach einer Runde über der Aufstiegsschwelle (100 Punkte im Durchschnitt) bietet das Ergebnis die nächste Stufe an („Schaffst du es auch mit Tönen?“, „… ohne die Namen über den Noten?“, „… ohne die Farben? Dann liest du vom Blatt.“); nichts wird erzwungen. Beim ersten Mal in Stufe 2 erklärt Pip die Knöpfe (`nsErklaerungToene`, Text der Bedienung, ungesprochen).

### Ausschnitte mit höchstens fünf Tönen, alle zehn Melodien des Katalogs
Takte zählen ab dem ersten Takt der Melodie im Katalog (Aufnahme: Takt in der Aufnahme, wo Zeitmarken je Note vorhanden sind). Noten: Ausschnitt von Gesamtzahl.

| Stück | verschiedene Töne gesamt | Ausschnitt von Takt bis Takt | Noten | Töne |
|---|---|---|---|---|
| Marsch | 3 | 1 bis 4 (ganz; Aufnahme Takt 1 bis 4) | 14 von 14 | d e fis |
| Walzer | 4 | 1 bis 3 (ganz; Aufnahme Takt 38 bis 40) | 5 von 5 | a d fis g |
| Zuckerfee | 5 | 1 bis 3 (ganz; Aufnahme Takt 5 bis 7) | 7 von 7 | d dis e fis g |
| Ouvertüre | 7 | 3 bis 5 (Aufnahme Takt 3 bis 5) | 8 von 25 | b c d es |
| Trepak | 5 | 1 bis 2 (ganz) | 9 von 9 | c d e fis g |
| Chinesischer Tanz | 5 | 1 bis 4 (ganz; Aufnahme Takt 3 bis 6) | 7 von 7 | b f g a b′ (b und b′: zweimal der Name b, eine Oktave auseinander) |
| Arabischer Tanz | 5 | 1 bis 7 (ganz; Aufnahme Takt 14 bis 20) | 14 von 14 | g a b c d |
| Spanischer Tanz | 7 | 3 bis 4 (nur ein Zweitaktabschnitt; Aufnahme Takt 6 bis 8, nicht an einer Taktgrenze zu Ende) | 6 von 13 | b cis d es g |
| Schneeflocken | 9 | 4 bis 8 | 19 von 34 | e g h c |
| Rohrflöten | 10 | 1 bis 2 | 9 von 19 | cis d e fis |

(Die Tabelle wird von `tests/werkstatt-takt.test.js` nicht als Zahlen festgeschrieben, sondern über Eigenschaften geprüft; die Zahlen oben stammen aus dem Lauf von `Takt.ausschnittFuenf` über `KATALOG.melodien` am 18.12.2026.)

## Spike: Video in der Szene (18.12.2026, `werkstatt/video/`, Branch `strang/werkstatt`)
Auftrag: sehen, wie sich ein erzeugtes Video (Mädchen löst in der Nahansicht das Plakat, rollt es ein, steckt es weg; Kling 3.0, 500 Credits) in eine Szene einfügt und wie Übergänge und Auslieferungsformen auf Geräten laufen. Seite `werkstatt/video/index.html` (Bühne 16:10 wie im Spiel, Bild füllt; fünf Übergänge a bis e, Blendzeit 150/300/600 ms, drei Formen, Messleiste mit Kopierknopf, Adresse trägt die Wahl), `rein.js` und `tests/werkstatt-video.test.js` (reine Funktionen), `messe-versatz.py` (Versatz), `server.js` (Bereichsantworten), `medien/` (4,0 MB: nicht im Offline-Paket, `paket.json` enthält nichts aus `werkstatt/`). Start: `node werkstatt/video/server.js` (Port 8005), Adresse `/werkstatt/video/`.
- **Versatz Szene/Video** (SIFT, Ähnlichkeitsabbildung, beide Bilder auf 1280x714): unausgeglichen 4 bis 8 px im Mittel (Rahmen links oben 2,3 px, Mitte 4 px, Laterne rechts oben etwa 8 px, rechts unten 9,5 px). Das Video ist 1 Prozent kleiner (Maßstab 0,990, keine Drehung) und liegt 2,5 px rechts, 3,2 px tiefer. Ausgeglichen (`translate(0,195%,0,448%) scale(0,99)`) bleiben 0,6 px (Median), 1,7 px (90 Prozent). Erstes und letztes Bild gleich (Unterschied 0,3 px). Der Schalter „ausgerichtet“ macht das; die gemalten Einzelheiten (Plakatmotiv, Schrift) sind trotzdem nicht pixelgleich, das Kind und der Zopf sind es ohnehin nicht.
- **Dateien** (Clip 5,04 s): MP4 1280x716 crf 21: 0,78 MB (1,26 Mbit/s); MP4 960: 231 KB (0,37 Mbit/s); WebM VP9 1280: 775 KB; WebM 960: 304 KB; animiertes WebP 800x448, 12 B/s, q45: 381 KB; Einzelbilder als vier Blätter 3200x1792 (je 16 Bilder, WebP q60): zusammen 1,36 MB, entpackt 92 MB; Start- und Endbild je 90 bis 112 KB. Schon die 960er MP4 ist für die Bühne (bis etwa 1100 px breit) ordentlich; die großen Dateien kosten nur Offline-Platz.
- **Messwerte** (Playwright am Mac, nur Anhaltspunkte): Video 58 bis 80 ms bis zum ersten bewegten Bild bei vorgeladener Datei, 23,3 bis 24,1 Bilder/s; WebP 7 bis 70 ms, Bildrate nicht messbar; Canvas-Folge 97 bis 150 ms, 12,0 Bilder/s. Chromium unter Playwright kann kein H.264 (Rückfall auf Endzustand getestet, WebM läuft).
- **Range:** `python3 -m http.server` antwortet immer mit 200, ohne `Accept-Ranges`; Safari braucht 206. `server.js` kann es (geprüft mit curl: 206, `Content-Range`). **Service Worker:** `sw.js` `bedienen` schneidet `Range` aus dem Cache (206), liest dafür die ganze Datei (`arrayBuffer`), bei 0,3 bis 0,8 MB unkritisch; ein Clip im Grundpaket spielte also in Safari. Zu ändern wäre nur der Eintrag in `paket.json`/`tools/paket.js` (Videodateien aufnehmen); `Content-Type` kommt aus dem Cache. Zuwachs je Clip: MP4 960 0,23 MB, MP4 1280 0,78 MB, WebP 0,38 MB, Streifen 1,36 MB (entpackt viel mehr).
- **Sonderfälle** (geprüft in Chromium und WebKit): Bewegung reduzieren (Schalter und echte Systemeinstellung): kein Video, kurzes Blenden zum Endzustand; fehlende Datei oder nicht abspielbares Format: Meldung, Endzustand nach 300 ms, kein Hängen; Zurück und Esc mitten im Lauf: Video angehalten und entfernt, Bühne wieder im Anfangszustand, neuer Start geht; Hochformat 390x844 und Querformat 844x390 laufen.
- **Urteil nach den Bögen:** (c) trägt am besten, weil das Kind im Video größer ist als die Spielfigur und nicht in der Szene steht; es „tritt ein“ (Startbild blenden, halten) und bleibt auf dem letzten Bild stehen, bis es geht. Bei (a) springt das Kind ins Bild, bei (b) geistert es bei 150 bis 300 ms durch die Tafel, ohne Ausgleich sieht man doppelte Linien. (d) und (e) verstecken den Versatz, (d) ändert aber den Ort, (e) wirkt wie eine Filmszene. Offen: das Kind im Video ist nicht die Spielfigur (Größe, Kleidung); am Ende bleibt es bis zum Ausblenden stehen, im Spiel müsste die Figur davor ausgeblendet werden.
- **Nur auf einem echten Gerät klärbar:** Start aus der Berührung und stummes Autoplay auf dem iPhone (`muted playsinline`), Zeit bis zum ersten Bild über WLAN, Dekodierung und verpasste Bilder auf schwachen Geräten, Speicher der Streifen (92 MB entpackt), Verhalten bei Telefonsperre, App-Wechsel und Adressleiste, Safari-Range über das LAN.
- **Offene Fragen an den Auftraggeber:** Welche Übergangsform? Soll das Video die Spielfigur zeigen (heutige Stilfigur, `heldBild`), damit sie nicht wechselt? Welche Form (Video, MP4 960 für alle, WebM nicht nötig)? Soll der Clip ins Offline-Paket (+0,23 bis 0,78 MB je Clip)?
- **Folgeauftrag 18.12.2026: Spielfigur, Pip, Fetzen** (`werkstatt/video/`, Varianten f und g, Regler, Pip- und Fetzen-Schalter): Die Spielfigur (`maedchen-rueck.webp`, Ruhe `maedchen-rueck-ruhe.webp`; Gehen `maedchen-lauf-rechts.webp`) liegt vorher bei x 32,5 / y 44,1 Einheiten, Höhe 109,2 (Maßstab 3,64 gegenüber 30; 5,46 gegenüber der Grundgröße 20), nachher bei x 20,6 / y 45,4, Höhe 106,8 (Maßstab 3,56), gemessen mit `messe-figur.py` (Schal und Haar, größte Überdeckung); Versatz beim Wechsel 3 Einheiten (Scheitel, erstes Bild) bis 7 px (letztes Bild). Fetzen fällt ab 2,6 s Videozeit (Plakat gibt (645|408) frei), Pip wie im Spiel; drei Reihenfolgen am Ende, 3 (letzte Sekunde) wirkt am natürlichsten. Befund: Die Figuren passen in Farbe und Strich, der Maßstab ist 3,6fach der Spielgröße; auffälliger als die Figur ist der Wechsel der Tafel (Video: nacktes braunes Holz, Spiel: beige Fläche). Empfehlung für ein zweites Video: Start und Ende aus den Szenenbildern der Szene und Kind als Spielfigur von hinten, ganz im Bild und in der Größe der Figur in der Nahansicht. Ungeprüft: echtes Gerät, Pips Größe auf kleinen Telefonen.
- **Dritter Teil 18.12.2026: Ablauf „Wie im Spiel“** (Voreinstellung der Seite, `werkstatt/video/spiel.js`; die alten Übergänge a bis g unter „Vergleich“): Lagekorrektur ist Standard (Restversatz Laterne, Rahmen, Fugen unter 0,25 px, `messe-diff.py`); Tafel des letzten Bildes blendet 1,6 s langsam (mildert, trägt nicht); sieben Schritte (Auftritt von Kind und Pip, Hinweise, Tippen der Ecke, Einrollen mit liegendem Fetzen, Texte, Pip bückt sich = Platzhalter, klassisches Spiel mit `pip-fetzen.webp`); Größe „groß“ trägt, „Spielgröße“ springt (Kind 30 gegen Video-Kind 109, Pip 15 gegen 42,3); Drehung hart oder blendend+stauchend; Anschluss der echten Bildfolge „bücken“ und Quellgrößen für das iPad siehe „Befunde“ auf der Seite. Zu erzeugen für eine echte Fassung: Drehung Seite zu Rücken (Mädchen, Junge, Pip), Kind „groß“ als Ruhe-, Lauf- und Drehstreifen mit etwa 1280 px Höhe, Pip „bückt sich“ (Zelle 360x640, Endbild = erstes Bild `pip-fetzen.webp`). Ungeprüft: echtes Gerät, die Spielgröße-Variante in Chromium, die Tastaturbedienung im Detail.

## Einstimmen und Kennenlernen in der Takt-Werkstatt (18.12.2026, Sitzung `ansicht-notenspiel`)
Zwei neue Schritte vor dem Spielen, nach der Entscheidung vom 18.12.2026 (`docs/entscheidungen.md`), nur in `werkstatt/takt/` eingeschaltet (Chip „Kennenlernen und Einstimmen vorher“ im Menü, Voreinstellung an; `?ohne=1` schaltet es ab). Alles Nähere, Messzahlen, offene Fragen und die Liste für den Einbau: `docs/arbeit/ansicht.md`, Auftrag D. Die Seite hat oben ein Feld „Für Erwachsene“ (was ist neu, was prüfen) und in „Einstellungen zum Ausprobieren“: Frage nach 5/15/30/60 Sekunden, künstliche Verzögerung (0/60/120/200 ms), Plätze im Einstimmen und den Knopf „Alles vergessen“. Tests: `tests/werkstatt-takt.test.js` (reine Teile), `tests/e2e/werkstatt-takt.spec.js` (Abläufe, Messung).

## Nächster Schritt
Der Auftraggeber spielt den Umbau auf einem echten Gerät (Telefon, Bluetooth) und sagt, ob es „rund“ läuft. Danach: vorab erzeugte langsame Fassungen der Aufnahmen (dann nur `zeitgeberArt` auf `rate>=1` durch „Puffer vorhanden“ ersetzen), längere Notenfolgen im Katalog, Tonhöhen-Stufen für die Flöte.

## Danach (Wünsche des Auftraggebers vom 17.12.2026, noch nicht gebaut)
1. (gebaut am 18.12.2026, offen: langsame Fassungen vorab in der Klangwerkstatt erzeugen statt im Browser strecken, siehe Wünsche)
2. (gebaut am 18.12.2026)
3. (gebaut am 18.12.2026)
4. (gebaut am 18.12.2026, Abschnitt „Stufen der Flöte mit Tonhöhen“ oben; Ausschnitte mit höchstens fünf Tönen statt nur geeigneter Stücke)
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
