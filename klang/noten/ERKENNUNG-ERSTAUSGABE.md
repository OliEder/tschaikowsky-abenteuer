# Notenerkennung an der Erstausgabe: Versuch am Chinesischen Tanz (21.12.2026)

Auftrag (Entscheidung des Auftraggebers vom 21.12.2026, `docs/entscheidungen.md`): Quelle neuer Lesungen ist die gemeinfreie Erstausgabe
(Rahter/Jurgenson, Scan); die mit LilyPond gesetzte Ausgabe von Daniel Rosen (CC BY-NC-SA) ist nur Gegenprobe. Hier wird erprobt, ob sich
der Scan maschinell lesen lässt, am Chinesischen Tanz (32 Takte, 15 Stimmen, Seiten 72 bis 77 der Erstausgabe), und was das für die acht
Stücke der Suite bedeutet. **Gemessen** heißt: in diesem Versuch an den Dateien oder am Bild festgestellt. **Geschätzt** heißt: Annahme, so
gekennzeichnet. Aus der Rosen-Ausgabe ist nichts in eine neue Datei geflossen: „vorhandene Lesung“ ist `klang/stuecke/chinesisch.json`
(selbst aus der Rosen-Ausgabe gelesen) und dient nur als andere Lesung; entschieden wurde am Bild der Erstausgabe.

**Kurz:** Mit homr (neuronale Erkennung) lässt sich der Scan sogar ohne Aufbereitung lesen: 277 von 311 Stimm-Takten mit Tönen (89,1 %,
entzerrt und zugeschnitten; Rohseite 276) stimmen in Tonhöhen und Rhythmus mit der vorhandenen Lesung überein, 1 934 gelesene gegen 1 933
erwartete Notenköpfe. 30 der 34 Abweichungen liegen bei Flöte und Piccolo (Septolen, Quintolen, Neunolen, Vorschlagsnoten), und bei der
Sichtprüfung am Bild war die vorhandene Lesung bis auf **zwei Takte in zwei Stimmen** (vier Stimm-Takte) richtig. Zwei Lesungen aus verschiedenen Quellen und Verfahren stimmen
also in neun von zehn Takten überein; die Abweichungen sind einzeln am Bild zu entscheiden. Audiveris liest ebenso Systeme und Takte, aber
Töne und Rhythmus nur in 43 % der Takte, liefert dafür Staccato und Bögen. oemer taugt nicht für Orchesterpartituren. Empfehlung: Weg A
(Abschnitt 9).

## 1. Der Scan (Seiten 72 bis 77)

Gemessen mit `pdfinfo`, `pdfimages -list` und am Bild:
- Datei `komplette-partitur-original.pdf`: 120 Seiten, Scanner Fujitsu fi-5530C2dj, Januar 2012, je Seite **ein 1-Bit-Bild (JBIG2) mit
  4416 × 6800 Punkten, 400 dpi**, keine Textschicht. Die PDF-Seitenzahl ist die gedruckte Seitenzahl (Seite 72 trägt die Zahl 72 und den
  Titel „e) Danse Chinoise“). Der Tanz steht auf S. 72 bis 77: Takte 1–4 (S. 72), 5–15 (S. 73, zwei Systeme mit 6 und 5 Takten, nur die
  spielenden Stimmen: je 9 Zeilen), 16–20 (S. 74), 21–24 (S. 75), 25–28 (S. 76), 29–32 (S. 77).
- Zustand: schwarzer Scanrand oben auf jeder Seite; die Seiten sind abwechselnd schief (gemessen: S. 72 +0,70°, 73 −0,85°, 74 +0,75°,
  75 −0,95°, 76 +0,30°, 77 −0,40°); die Notenlinien sind zusätzlich gewellt (nach dem Geraderücken bleibt je Notensystem über die
  Seitenbreite eine Höhenabweichung von 6,6 px auf S. 72, 8,0 auf S. 73, 29,1 auf S. 74, 27,7 auf S. 75, 16,0 auf S. 76, 12,5 auf S. 77;
  Linienabstand 22 px, also bis 1,3 Linienabstände); Linien 1 bis 3 px dünn, streckenweise unterbrochen; Balken 13 bis 14 px; Noten schwarz
  gefüllt und gut lesbar; vereinzelt Rauschpunkte; Plattennummer „319“ am Fuß. Für das Auge ist der Scan sehr gut lesbar.
- Aufbereitung für die Werkzeuge (Skripte im Scratchpad, nicht eingecheckt): Seiten ausziehen (`pdfimages`, 2,8 s für sechs Seiten),
  Schieflage über das Zeilenprofil schätzen und drehen, **Entzerren** (je Notensystem die Höhe der Linien über die Breite anpassen und das
  Bild zurechtschieben), auf das Notensystem zuschneiden mit weißem Rand. Audiveris braucht das (Abschnitt 2); homr braucht nichts davon.

## 2. Die Wege, Einrichtung und Laufzeit

| Weg | Version, Lizenz, Quelle | Einrichtung (gemessen) | Laufzeit | Ausgabe |
|---|---|---|---|---|
| **homr** | 1.0.0, Programm AGPL-3.0 mit Zusatzerlaubnis, Modelle CC BY-SA 4.0 (github.com/liebharc/homr; PyPI) | `uv venv` + `uv pip install 'homr[cpu]'`: 16 s, 237 MB (onnxruntime 1.32.0, opencv-python-headless, rapidocr); `homr --init` lädt die Modelle (145 MB, github.com/liebharc/homr/releases): 29 s | **12,6 bis 18,1 s je Seite**, sechs Seiten 93 s (aufbereitet) bzw. 97 s (Rohseite aus `pdfimages`), Mac Air M1, sonst unbelastet | MusicXML, alle 6 Seiten |
| **Audiveris** | 5.11.0 (11.07.2026), AGPL-3.0 (github.com/Audiveris/audiveris), Java-Laufzeit liegt bei (Zulu 25) | Installationspaket `.dmg` für macOS arm64, 84 929 243 B (81 MiB), SHA-256 `17491af8…2eb6`, Download 16 s; ohne Installation aus dem Abbild kopiert (162 MB), Aufruf im Stapelbetrieb mit `java -cp … Audiveris -batch -transcribe -export` | **rund 27 s je Seite** (sechs Seiten 163 s) | MusicXML (.mxl), alle 6 Seiten, aber siehe unten |
| **oemer** | 0.1.5, MIT (github.com/BreezeWhite/oemer), Modelle 219 MB | `uv pip install oemer`: 32 s, 375 MB; **läuft nicht ohne Eingriff**: `np.int` (numpy ≥ 1.24) – numpy 1.26 festgelegt und `np.int` im Paket der eigenen Umgebung durch `int` ersetzt | 261 s bis 340 s je Bild mit zwei Notensystemen (vier Minuten, Seite mit 15 Zeilen 5 Minuten bis zum Abbruch) | siehe unten |
| **Eigener Weg** (Teile von `pdfnoten.py`) | eigener Code im Scratchpad | – | 0,3 s je Seite | Notensysteme, Taktstriche, Köpfe, diatonische Höhen |

Zu Audiveris: Bei der ersten Aufbereitung (nur geraderückt) fand es auf S. 75 nur 10 von 15 Notensystemen, S. 74 scheiterte
(`GridBuilder`-Ausnahme), 73 und 77 überschritten mit zu viel Rand die Grenze von 20 Millionen Punkten. Nach Entzerren, Zuschnitt und
150 px Rand lief es für alle Seiten (Seitengröße höchstens 4100 × 4567). Texte (Tempo, „cresc.“, „pizz.“) liest es nicht: Mit nachgeladenen
Tesseract-Daten (eng, ita, 39 MB, Apache-2.0) lief die Texterkennung, schrieb aber keine einzige Zeile in die MusicXML.

Zu oemer: `assert track_nums == 2` – das Programm nimmt Klaviersysteme (zwei Zeilen je System) an. Die Seite mit 15 Zeilen bricht ab
(es zählte 10 Notenzeilen). Danach je zwei Zeilen als eigenes Bild geschnitten (S. 72, Zeilenpaare): drei Paare gelaufen, **zwei brachen
ab** (`AgglomerativeClustering` mit einer Probe; Indexfehler), das dritte (Flöte I und II) ergab ein einziges Notensystem mit vier Takten
und **5 Notenköpfen statt 18** (Takte mit Dauer 0, 5/4 und 3/2 statt 4). Weitere Paare wurden nicht mehr versucht. Ergebnis: **für diese
Partitur unbrauchbar** (Grund: gebaut für Klaviernoten; Seite ≈ 35 Minuten bei Zeilenpaaren).

Zum eigenen Weg, was sich von `pdfnoten.py` überträgt: Das Modul liest Glyphen und Pfade aus dem Vektor-PDF (Notenköpfe sind benannte
Zeichen, Balken und Hälse Linienzüge); im Scan gibt es keine Zeichen, **nichts davon lässt sich unmittelbar übernehmen**. Übertragen lässt
sich die Logik darüber: Notenlinien in Fünfergruppen finden, Systeme, Taktstriche als Konsens der Zeilen, Tonhöhe aus der Lage zur untersten
Linie mit dem Schlüssel der Zeile. Das ist umgesetzt (Skripte im Scratchpad): **93 von 93 Notensystemen** und **32 von 32 Takten**
(Taktstriche) richtig gefunden; Köpfe über eine Öffnung mit ovalem Element und Abzug der Linien erkannt: 2 063 gegen 1 933 erwartete (Pausen
und Punkte werden mitgezählt), Tonhöhenfolge (diatonisch, Vorzeichnung nach Stimme, ohne Versetzungszeichen) gleich in **124 von 311
Takten (40 %)**, Kopfzahl gleich in 150 von 311. Den Rhythmus (Hälse, Balken, Fähnchen, Punkte, Triolen) liest dieser Weg nicht; er müsste
als Bilderkennung neu gebaut werden. **Nutzen: Lesehilfe** (Zeilen, Takte, Ausschnitte für die Sichtprüfung), nicht Quelle.

## 3. Messwerte gegen die vorhandene Lesung

Verglichen je Stimme und Takt gegen `klang/stuecke/chinesisch.json` (15 Stimmen, 32 Takte, 480 Stimm-Takte, **311 mit Tönen, 169 ohne**;
1 933 Ereignisse; Haltebögen zusammengefasst; transponierende Stimmen auf klingende Höhe wie in `klang/abschrift/chinesisch.py`:
Klarinetten −2, Horn in F −7, Bassklarinette −14 (Violinschlüssel), Piccolo +12, Glockenspiel +24, Kontrabass −12). „Tonhöhenfolge gleich“:
die nach Einsatz geordnete Folge der Tonhöhen im Takt stimmt; „Rhythmus gleich“: Einsatz und Länge je Ton stimmen.

| Maß (311 Stimm-Takte mit Tönen) | homr (aufbereitet) | homr (Rohseite) | Audiveris | eigener Weg |
|---|---|---|---|---|
| Tonhöhenfolge gleich | 281 (90,4 %) | 287 (92,3 %) | 167 (53,7 %) | 124 (39,9 %), diatonisch |
| Rhythmus gleich | 277 (89,1 %) | 276 (88,7 %) | 134 (43,1 %) | nicht gelesen |
| beides gleich | **277 (89,1 %)** | **276 (88,7 %)** | 133 (42,8 %) | – |
| Notenköpfe gelesen / erwartet | 1 934 / 1 933 | 1 938 / 1 933 | 1 804 / 1 933 (93,3 %) | 2 063 / 1 933 |
| Takte ohne Töne als leer erkannt | 169 / 169 | 169 / 169 | 169 / 169 | – |
| Zeilen je Seite gefunden (Seiten 72–77) | 15, 9 (= 2×9, zusammengefasst), 15, 15, 15, 15 | gleich | 15, 9 (2 Systeme), 15, 15, 15, 15 | 93 / 93 Notensysteme |
| Takte je Seite | 4, 11, 5, 4, 4, 4 = 32 | gleich | 4, 11, 5, 4, 4, 4 = 32 | 32 / 32 |
| Schlüssel am Zeilenanfang (84 Zeilen) | 84 | – | 84 | – (nach Stimme vorgegeben) |
| Vorzeichnung am Zeilenanfang (84 Zeilen) | 84 | – | **64** | – |
| Taktart (S. 72, 15 Zeilen) | 15 | – | 15 | – |
| Pausensumme je Takt, wo die Töne stimmen | 276 / 277 | – | 121 / 133 | – |
| Takte 27–31 (Triolen, 3 Stimmen × 5 Takte) | **15 / 15** gleich | 12 / 15 | **0 / 15** | – |
| Takte mit Fremdtönen (Versetzungszeichen, 12 Töne in 12 Takten) | 8 / 12 (alle 8 Takte in Streichern; die 4 Fehler sind die Neunolen-Takte) | – | 8 / 12 | – |

Je Stimme (homr, aufbereitet; Takte mit Tönen / beides gleich): Flöte 1 25 / 7, Flöte 2 13 / 6, Piccolo 12 / 7, **alle übrigen zwölf
Stimmen 252 / 248**: Klarinette 1 14/14, Klarinette 2 14/14, Bassklarinette 14/14, Fagott 1 32/28, Fagott 2 32/32, Horn 2 14/14,
Glockenspiel 13/13, Violinen I, II, Bratschen, Celli je 24/24, Kontrabässe 32/32. Die vier Fehler bei Fagott 1 sind Takte 5–7 (die
Seite 73 mit zwei Systemen: homr las dort zwölf statt elf Takte) und Takt 16 (jeder Ton doppelt). Audiveris je Stimme: Flöte 1, 2 und
Piccolo 0 von 50; Klarinetten 11 von 42; Fagotte 26 von 64; Horn 4 von 14; Glockenspiel 9 von 13; Streicher 83 von 128.

**Läufe sind nicht deterministisch gegenüber der Aufbereitung.** Dieselben Seiten, einmal entzerrt und zugeschnitten, einmal als
Rohseite, ergaben in 270 Takten dasselbe Ergebnis wie die Rosen-Lesung, in 26 Takten verschiedene Ergebnisse der beiden Läufe, in 15 Takten
dasselbe falsche Ergebnis in beiden (Tuplets) und in 13 Takten ein richtiges und ein falsches. Zwei Läufe und ihr Vergleich entdecken also 19 der 34 Fehler (56 %) ohne jede zweite Lesung; die übrigen 15 (stabil falsch) sind die Tuplets.

Drei Lesungen im Takt (Rosen-Lesung = R, homr = H, Audiveris = A; 311 Takte): R=H=A in 130, nur R=H in 147, nur R=A in 3, nur H=A in 3
(die drei sind dieselbe Septole/Sextole, die beide Programme nur zu vier Köpfen lesen), keine zwei gleich in 28.

Audiveris, die 178 abweichenden Takte nach Art: zu wenige Köpfe 95, zu viele 35, nur der Rhythmus anders 34, gleich viele Köpfe mit
anderen Tönen 14. Typisch: Septolen, Quintolen, Neunolen (Köpfe fehlen oder werden als Sechzehntel gelesen), Bögen über Balken, Takte mit
mehreren Stimmen.

## 4. Abweichungen aufgeklärt (homr gegen vorhandene Lesung, alle 34 Takte des aufbereiteten Laufs)

Jeder dieser Takte wurde am Bild der Erstausgabe angesehen (Streifen je Notensystem und Ausschnitte in voller Auflösung; Takt → Seite:
1–4 S. 72, 5–15 S. 73, 16–20 S. 74, 21–24 S. 75, 25–28 S. 76, 29–32 S. 77). Urteil: **Erkennung falsch** (E), **vorhandene Lesung falsch**
(V), **die Ausgaben weichen voneinander ab** (A), **nicht lesbar** (N).

| Stimme, Takte | Was dasteht (Bild) | homr liest | Urteil |
|---|---|---|---|
| Flöte 1: 2, 6, 18, 22; Flöte 2: 18, 22 | Septole (sieben Sechzehntel für ein Viertel, „7“), Bb5 C6 D6 Eb6 F6 G6 A6 | nur vier Köpfe als Sechzehntel (Rest fällt in den nächsten Takt) | **E** (vorhandene Lesung gleich dem Bild) |
| Flöte 1: 10; Piccolo: 10 | Sextole (sechs Sechzehntel „6“) G6 F6 Eb6 D6 C6 Bb5 | vier Köpfe | **E** |
| Flöte 1: 11, 15; Piccolo: 11, 15 | Viertel A5, zwei Achtel, Neunole (neun 32stel „9“, mit E natürlich), zwei Achtel | Neunole als Sechsolen, Zusatzköpfe aus Nachbartakt | **E** |
| Flöte 1: 4, 8, 12, 16, 20, 24; Flöte 2: 20, 24; Piccolo 12, 16 | Quintole („5“): Viertel an den ersten Ton der Quintole gebunden, vier weitere Sechzehntel, Achtel | Quintole als Sechzehntel; in 8, 24 (Flöte 2) und 20 zusätzlich falsche Töne (B6 statt G6; Bb6, A6 statt G6, F6) | **E** |
| Flöte 1: 3, 7 | Viertel Bb6, zwei Achtel A6 G6, Halbe F6 mit Triller und Haltebogen zu zwei kleinen Noten | zusätzliche Köpfe aus dem Vortakt (Rest der Septole), falsche Längen | **E** |
| Flöte 1 und 2: 19, 23 | wie Takt 3: **erstes Viertel Bb6 auf Zählzeit 1 steht im Bild** | liest Bb6 (daneben Spill-over) | **V**: die vorhandene Lesung hat dort nur A6, G6, F6 |
| Flöte 1, 2: 32 | sechs Achteltriolen (zwei Gruppen), Achtelpause, zwei gebundene Achtel (F6 bzw. D6) mit Fermate, Achtelpause | sechs Achtel, Ton zu spät, ohne Triolen | **E** (vorhandene Lesung gibt die Dauer 2,5 bis 3,5 richtig als einen Ton wieder) |
| Fagott 1: 5, 6, 7 | 8 Achtel F2 Bb1 | 5, 3, 4 Köpfe (zwölf statt elf Takte gelesen) | **E** |
| Fagott 1: 16 | 8 Achtel F2 Bb1 (eine Zeile) | jeder Ton doppelt | **E** |

Damit sind **alle** 34 Abweichungen geklärt (keine „nicht lesbar“, keine echte Abweichung der Ausgaben; der Rohlauf hat kleine andere Unterschiede, vor allem bei Flöte, Piccolo und drei Takten von Fagott 2). Der Rest sind die 277 Takte,
in denen homr und die vorhandene Lesung gleich sind; um zu sehen, ob Gleichheit auch Richtigkeit heißt, habe ich 16 davon gezogen
(`random.seed(1892)` auf die sortierte Liste der gleichen Takte; Klarinette 1: 26, 31; Bassklarinette 32; Fagott 1 17; Horn 2 24, 25, 32;
Violinen I 14; Bratschen 10, 28, 31; Celli 30, 31; Kontrabässe 21, 25, 27) und am Bild geprüft (Köpfe mit eigener Höhenmessung
beschriftet): **16 von 16 stimmen**. Weitere Prüfungen am Bild: Flöte 1 T. 2–4, 6–8, 11–12, 15, 16, 18–20, 22–24 und T. 29–32 (Flöten,
Piccolo), dazu die Streifen aller Takte des Glockenspiels.

**Belegte Fehler der vorhandenen Lesung** (zwei Takte in zwei Stimmen; Korrektur beschließt die Koordination):

| Stimme | Takt | alt (`klang/stuecke/chinesisch.json`) | neu (Bild) | Beleg |
|---|---|---|---|---|
| Flöte 1 | 19 | A6 (Zz. 2, ½), G6 (Zz. 2½, ½), F6 (Zz. 3, 2) | davor **Bb6, Viertel auf Zz. 1** (beginn 72,0, laenge 1, midi 94) | Erstausgabe S. 74, erstes System, Takt 19: die Figur von Takt 3 und 7 (Bb6, A6 G6, F6 mit Triller) |
| Flöte 2 | 19 | wie Flöte 1 | dasselbe Bb6, Viertel (beginn 72,0, midi 94) | S. 74, Fl. II genauso wie Fl. I |
| Flöte 1 | 23 | wie Takt 19 | Bb6, Viertel (beginn 88,0, midi 94) | S. 75, Takt 23 |
| Flöte 2 | 23 | wie Takt 19 | Bb6, Viertel (beginn 88,0, midi 94) | S. 75, Takt 23 |

Ursache (gefolgert, nicht belegt): Der Kopf liegt mit vier Hilfslinien hoch über dem System; `korrigiere()` in `klang/abschrift/chinesisch.py`
nahm den hohen ersten Kopf von Flöte 2 als fremd (C3) heraus und ließ ihn bei Flöte 1 und 2 aus. In den Takten 3 und 7 steht dieselbe
Figur mit dem Bb6 in der vorhandenen Lesung. Die Takte 19 und 23 sind die zwei Takte, die der BESTAND bei Flöte II als offen führt.

**Echte Unterschiede der Ausgaben:** keine gefunden. In allen 311 Takten, in denen sie sich nicht an einem Fehler der Erkennung oder der
beiden genannten Stellen aufhängen, liest die Erstausgabe dieselben Töne und Längen wie die Rosen-Lesung. Nicht verglichen sind Dynamik,
Bögen und Artikulation der beiden Ausgaben.

**In keiner der Lesungen** (Vollständigkeit des Notenbilds, nicht Fehler der Töne): Vorschlags- und Nachschlagnoten (zwei kleine
Sechzehntel mit Auflösungszeichen am Ende der Triller-Takte der Flöten: Flöte 1 T. 3, 7, 19, 23; Flöte 2 T. 19, 23); Triller-Zeichen sind in
der vorhandenen Lesung als Artikulation gesetzt (6), die Akzente (>) über dem Viertel in den Quintolen-Takten und die Fermaten in Takt 32
(alle Stimmen) nicht. Beide Erkennungen lesen die kleinen Noten nicht.

## 5. Antworten zu den offenen Punkten

- **Glockenspiel Takte 28–32 (Oktave):** Zwei Lesungen (homr, Rosen-Lesung) und die Sichtprüfung geben dieselben **geschriebenen** Töne:
  T. 28–30: D6 Bb5 F5 C6 (Achtel mit Achtelpausen), T. 31: D6 Bb5 D6 Bb5, T. 32: D6 Bb5. In der Erstausgabe (S. 76/77) steht über,
  unter und im Notensystem **kein Oktavierungszeichen** (Streifen mit 330 px, 15 Linienabständen, über dem System gesichtet; Audiveris
  exportierte keine Oktavverschiebung), auch nicht für die früheren Einsätze (T. 18–27, S. 74–76). Die englischen Zusätze der Dover-Ausgabe
  (Textebene durchsucht nach „octave/Oktav/8va“) sagen dazu nichts; sie nennen das Instrument „Glockenspiel (Carillon; Chimes)“. **Aus der
  Erstausgabe ist die klingende Oktave also nicht zu entscheiden**; die geschriebene Höhe ist gesichert. Hinweise (Allgemeinwissen, nicht
  aus der Quelle): Das übliche Glockenspiel klingt zwei Oktaven über der Notation (geschriebener Umfang etwa g bis c‴), dann klingt d‴
  als d⁗ (110) und liegt knapp über dem Umfang; die Figur in T. 19–24 (Bb5 A5 G5 F5) ist die Flötenmelodie eine Oktave tiefer geschrieben
  (klingt mit +24 eine Oktave über den Flöten, also mit dem Piccolo). Die Entscheidung bleibt bei einer Musikerin oder dem Auftraggeber.
- **Flöte II Takte 19 und 23:** Flöte II spielt in T. 18–24 im Bild dieselbe Figur wie Flöte I, mit dem ersten Viertel Bb6; **beide**
  Stimmen haben dieses Viertel in der vorhandenen Lesung nicht (Tabelle in Abschnitt 4). Die Lesung „Flöte II = Flöte I“ ist richtig, aber
  aus der Gleichheit wurde ein Ton zu viel entfernt.
- **Triolen Takte 27–32:** Bestätigt. Flöte 1 und 2: zwölf Achteltriolen je Takt (vier Gruppen zu drei, Klammer „3“ an der ersten),
  Töne wie in der vorhandenen Lesung (homr liest T. 27–31 aller drei Stimmen mit Tönen und Rhythmus gleich, 15 von 15). Piccolo: je Takt zwei
  Dreiergruppen mit Viertelpausen dazwischen (sechs Töne). **Takt 32:** Flöten sechs Triolenachtel, Achtelpause, zwei durch Haltebogen
  gebundene Achtel (Flöte 1 F6, Flöte 2 D6) mit Fermate, Achtelpause; Piccolo drei Triolen, Pause, gebundenes F5. Die vereinfachte Fassung
  (ein Ton von Zählzeit 2,5 bis 3,5, Länge 1) gibt die Dauer richtig wieder.

## 6. Vortragszeichen aus der Erstausgabe: lesbar?

Gezählt wurden Seiten 72 und 77 vollständig (Dynamik) und die Zeichen im Ganzen auf sechs Seiten; das Bild als Maßstab.

| Art | homr | Audiveris | Trefferzahl |
|---|---|---|---|
| Dynamik (f, mf, p, ff …) | **ja** | schlecht | S. 72 gedruckt: f 1, mf 6, p 1 = 8; homr 8 von 8, Stimme und Takt richtig; Audiveris 17 (f 2, mf 4, mp 2, p 4, pp 4, sf 1), davon höchstens 6 richtig. S. 77 gedruckt: ff in 14 Zeilen; homr 14 von 14, richtig zugeordnet; Audiveris 10 ff, dazu 5 p, 1 sf zu viel. S. 74: homr 15 Zeichen, einmal „mp“ als p, die Zuordnung der Zeichen zwischen Klarinetten und Bassklarinette uneindeutig |
| Staccato (Punkte) | nein | **ja** | S. 72 gedruckt rund 65 (Fagott-Ostinato 2 × 32, 1 Flöte), Audiveris 61; auf sechs Seiten 726 Staccato (+15 Staccatissimo) gegen 737 Ereignisse mit Staccato im Notentext; homr 1 |
| Bögen und Haltebögen | nein | **teilweise** | S. 72: Audiveris 3 Bögen und 1 Haltebogen (gedruckt: vier bis fünf Bögen und Haltebögen); sechs Seiten 181 Bögen, 19 Haltebögen; homr 1 |
| Triolen-, Quintolen-Klammern | nein | teilweise | Audiveris 11 Klammern auf sechs Seiten, aber nicht mit den richtigen Dauern; homr 1 |
| Akzent (>), Tenuto, Fermate | – | ja, unzuverlässig | Fermaten S. 77: Audiveris 3 von 15 |
| Triller-Zeichen (tr) | nein | 2 von 6 | gedruckt: Flöte 1 T. 3, 7, 19, 23, Flöte 2 T. 19, 23 |
| Gabeln (cresc./decresc.) und Text („cresc.“, „pizz.“, „senza sordini“, „sempre stacc.“, Tempo) | **nein** | **nein** (auch mit nachgeladener Texterkennung) | von Hand |
| Pizzicato / arco | nein (Text) | nein (Text) | von Hand |

Für `klang/angaben.py` (bisher aus der Rosen-Ausgabe) heißt das: Dynamik maschinell (homr) und prüfen, Staccato und Bögen maschinell
(Audiveris) und stichprobenweise prüfen, alles Textliche und die Gabeln von Hand (nach den Seitenbildern, je Stück einige Dutzend).

## 7. Was nicht geprüft werden konnte

- Nur dieses Stück, 6 Seiten. Die übrigen Stücke haben größere Seiten (bis 20 Zeilen), 3/4- und 2/4-Takt, geteilte Streicher, Wiederholungen,
  Mehrstimmigkeit in einer Zeile; wie homr dort abschneidet, ist **ungemessen**.
- Ob zwei gleiche Lesungen auch gleich richtig sind: 16 von 16 gezogenen Takten stimmten; das ist eine Stichprobe, kein Beweis, und die
  Lesungen sind nicht unabhängig bei Versetzungszeichen, die beide gleich deuten könnten (nur 12 Fremdtöne im Stück).
- Zeilenzuordnung: Weder homr noch Audiveris lesen die Namen der Stimmen. Die Zuordnung stützt sich hier auf die feste Reihenfolge und
  auf Seite 73 auf meine Kenntnis, welche Stimmen im System stehen. Für andere Stücke ist die Zuordnung je System von Hand festzulegen
  (Seitenplan, `klang/quellen/erkennung-chinesisch.json`) oder über Schlüssel und Vorzeichnung zu stützen.
- Dynamikzeichen und Bögen der Erstausgabe gegen die der Rosen-Ausgabe: nicht verglichen.
- Audiveris mit anderen Einstellungen (Mehrfachläufe, manuelle Korrektur im Oberflächenprogramm): nicht erprobt; ein Fachmann würde es in
  der Oberfläche besser nachbessern können als hier in der Stapelverarbeitung.
- Rechtlich: Das Programm homr ist AGPL-3.0 (mit Zusatzerlaubnis), die Modelle CC BY-SA 4.0. Das Ergebnis ist unsere Lesung eines
  gemeinfreien Scans; ob die Lizenz der Modelle etwas am Ausgabewerk ändert, ist nicht geprüft (keine Rechtsberatung); vor einem Verkauf eine
  Fachperson ansehen lassen. Das Programm wird nicht ausgeliefert.

## 8. Hochrechnung auf die acht Stücke der Suite

Grundlage: `BESTAND.md` (gefüllte Stimm-Takte je Stück) und die Messungen oben. **Gemessen:** Maschinenzeit je Seite, Fehlerrate am
Chinesischen Tanz. **Geschätzt:** alles andere (Spalte „Art“).

| Größe | Wert | Art |
|---|---|---|
| gefüllte Stimm-Takte der Suite (acht Stücke) | 9 599 (Ouvertüre 1 808, Marsch 960, Zuckerfee 459, Trepak 1 389, Arabisch 606, Chinesisch 311, Rohrflöten 628, Walzer 3 438) | `BESTAND.md` |
| davon bereits von Hand nach der Erstausgabe (Arabisch ganz, Marsch 1–16, Zuckerfee 1–16, Walzer 34–60) | 1 185 | `BESTAND.md` (Handabschrift nach Einzelscan, ungeprüft) |
| neu aus der Erstausgabe zu lesen (einschließlich der vier maschinell aus der Rosen-Ausgabe gelesenen Teile und der Takte, die es noch nicht gibt) | 8 414 | gerechnet |
| Seiten der Suite (Rosen-Zählung, ohne Arabisch 110) | 117 | `BESTAND.md` |
| Maschinenzeit homr | 16 s je Seite → 31 min (110 Seiten: 29 min) | gemessen; Seiten mit 20 Zeilen nicht gemessen |
| Maschinenzeit Audiveris | 27 s je Seite → 53 min; mit beiden Programmen etwa 1,4 h | gemessen |
| Abweichungen zwischen Erkennung und Gegenprobe | Chinesischer Tanz: 34 von 311 Takten (10,9 %); ohne Flöten und Piccolo 4 von 261 (1,5 %); Flöten und Piccolo 30 von 50 (60 %, Tuplets) | gemessen |
| zu entscheidende Takte für die Suite | niedrig 2 % = 170; mittel 11 % = 920; hoch 20 % = 1 680 | Annahme (Anteil an Tuplets und Fiorituren in den anderen Stücken unbekannt) |
| Zeit je zu entscheidendem Takt (Bild ansehen, zwei Kandidaten, Korrektur eintragen) | rund 2 min | Schätzung |
| Seitenplan von Hand (Stimmen je System, Takte je Seite, Wiederholungen) | rund 4 min je Seite → 8 h | Schätzung |
| Stichprobe der übereinstimmenden Takte (3 %) | 250 Takte × 0,5 min = 2 h | Schätzung |
| Gegenprobe-Lesung der Rosen-Ausgabe für die noch fehlenden Takte | `auto.py` rechnet 1–4 s je Stück; Anpassung 1–2 h je Stück | Schätzung nach `BESTAND.md` |

| Weg | Rechnung | Stunden (Schätzung) |
|---|---|---|
| **A** Erkennung (homr, Audiveris für Staccato und Bögen) als Quelle, Rosen-Lesung als Gegenprobe | Maschine 1,4 + Seitenplan 8 + Gegenprobe 6 + Entscheidungen 6 / 31 / 56 + Stichprobe 2 + Vortragszeichen von Hand 6 | **rund 30 / 55 / 80** (niedrig / mittel / hoch) |
| **B** Handabschrift nach der Erstausgabe, Rosen-Lesung als Gegenprobe, Erkennung nur als Lesehilfe | 8 414 Takte × 0,4 min (Faktor aus `BESTAND.md`: 785 Marsch-Takte = 5 h, 3 175 Walzer-Takte = 20 h) | **rund 56**; wenn wie in `BESTAND.md` nur ein Datenpunkt (Prüfung, nicht Eingabe) zugrunde liegt, eher 56 bis 140 (Eingabe aller 6,2 Köpfe je Takt: 10 s je Kopf) |

Die Zahlen sind eng beieinander, weil in A die Entscheidungen je Takt teurer sind als eine einfache Prüfung. Anders als in B kommt A
aber mit einer **zweiten, unabhängigen Lesung** (die Gegenprobe) und mit der Erstausgabe als belegbarer Quelle jedes Tons, B hat sie auch,
braucht aber zwei Handgriffe je Takt. Der Weg A wird billiger, wenn die Abweichungsrate unter 5 % liegt (wie in den zwölf Stimmen
ohne Flöten und Piccolo, 1,5 %); er wird teurer, sobald Stücke voller Tuplets stehen (Ouvertüre, Trepak?). Erst ein zweiter Versuch an
Trepak (S. 53–62, 10 Seiten; vorhandene Lesung 1 389 gefüllte Stimm-Takte) würde zeigen, welche Rate für die Suite gilt (Aufwand etwa
eine Stunde).

## 9. Empfehlung

**Weg A, mit zwei Läufen und Handarbeit für die Zeichen:**
1. Seiten aus dem Scan (`pdfimages`), jede Seite zweimal mit homr lesen (Rohseite und aufbereitet) – die Takte, in denen die Läufe
   verschieden sind (hier 26 von 311), sind ohne jede Gegenprobe verdächtig. Audiveris nur, um Staccato, Bögen und Haltebögen zu lesen.
2. Die Rosen-Ausgabe (vorhandene maschinelle Lesung, `klang/abschrift/auto.py`) ist die Gegenprobe: Jeder Takt, in dem Erkennung und
   Gegenprobe oder die beiden Läufe verschieden sind, wird am Bild der Erstausgabe entschieden; die Gleichen gehen durch (Stichprobe).
3. Seitenplan je Stück von Hand (Stimmen je System, Takte je Seite), weil keine Erkennung die Namen der Stimmen liest.
4. Gabeln und Texte („cresc.“, „pizz.“, „senza sordini“, Tempo) und Fermaten, Akzente, Vorschlagsnoten von Hand nach dem Bild; Dynamik
   maschinell (homr), prüfen.
5. Zuerst die Tuplet-Stellen (Flöten und Piccolo, Streicher-Figurationen) mit der Hand lesen und nicht der Erkennung glauben.

Begründung: gemessen 89 % der Stimm-Takte stimmen mit einer anderen Lesung überein, von 34 Abweichungen liegen 30 bei Flöten und Piccolo (Tuplets), sonst sind sie selten; Erkennung und Vergleich finden einen Fehler, den die frühere Lesung hatte (Flöte, Takte 19 und 23) und den die Prüfwerkzeuge
des Bestands (Taktsummen, Umfang) nicht fanden. B ist sicher, aber teuer und mit der Hand allein weniger genau als zwei Maschinen und
der Blick.

(C) Etwas anderes gefunden: nichts, was A ersetzt. Zwei Beobachtungen für die Koordination: (a) Die Vorzeichnung „B-Dur“ und die
Instrumentenzeile ließen sich aus dem Bild ablesen (homr liest Schlüssel und Vorzeichnung zu 100 %), so dass ein Teil des Seitenplans
automatisch zu prüfen wäre; (b) die Namen der Stimmen am Systemanfang liest keines der Programme; sie mit Tesseract auf dem Bild zu
lesen wurde nicht erprobt.

## 10. Wiederholen

`python3 -I klang/erkennung.py seiten chinesisch`, `… lesen chinesisch` (rund 100 s), `… vergleich chinesisch -v` (Pfade in
`klang/config.json`: `partitur_rahter`, `homr`; Seitenplan `klang/quellen/erkennung-chinesisch.json`; Test `klang/test_erkennung.py`, die
Seitenprüfung wird ohne PDF und homr sichtbar übersprungen). Das Skript liest die Rohseite (homr braucht keine Aufbereitung) und kommt
auf 287 / 276 / 276 von 311 (Tonhöhen / Rhythmus / beides). Audiveris, oemer und der eigene Weg sind nur als Messungen hier festgehalten,
nicht als Skript (kein brauchbares, wiederholbares Skript: Audiveris liest nur nach Entzerren und Zuschnitt).

## 11. Was geladen wurde (alles in `…/scratchpad/omr/`, nichts systemweit, nichts im Repository)

| Was | Größe | Lizenz |
|---|---|---|
| Audiveris 5.11.0 macOS arm64 (.dmg 81 MiB, entpackt 162 MB, mit Java 25) | 162 MB | AGPL-3.0 |
| Tesseract-Daten eng, ita (tessdata, github.com/tesseract-ocr/tessdata) | 39 MB | Apache-2.0 |
| homr 1.0.0 und Umgebung (Python 3.12 über `uv`; onnxruntime, opencv, numpy) | 439 MB | AGPL-3.0 mit Zusatz; onnxruntime MIT |
| homr-Modelle (github.com/liebharc/homr/releases, onnx_checkpoints) | 145 MB | CC BY-SA 4.0 |
| oemer 0.1.5 und Umgebung (numpy 1.26.4, scipy 1.12, scikit-learn 1.4.2) und Modelle | 738 MB | MIT |
| Basisumgebung (numpy, opencv, scipy, pillow) | 175 MB | BSD u. a. |
| `uv`-Zwischenspeicher | 815 MB | – |

Python 3.12 stammte aus der vorhandenen Installation, `uv` ist vorhanden. Insgesamt rund 2,4 GB im Scratchpad (keine Datei über 3 GB). Der
Scan und alle Seitenbilder bleiben außerhalb des Repositorys.
