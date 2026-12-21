# Bestand der Notentexte und Plan „alle Stücke vollständig“ (Stand 21.12.2026)

Auftrag: Alle Stücke sollen als MusicXML in ganzer Länge und mit allen Stimmen der Partitur vorliegen. Dieses Dokument hält fest,
was es gibt, was fehlt, wie es entstand, wie sicher es ist und wie der Rest zu schaffen und zu prüfen wäre.
**Gemessen** heißt: von Hand oder Werkzeug an der Quelle oder an den Dateien festgestellt (so gekennzeichnet, wo es nicht
selbstverständlich ist). **Vermutet** heißt: Schätzung oder Folgerung. **Nicht geprüft** heißt: nicht angesehen.

## 1. Die Quellen, wie sie hier liegen (gemessen am 21.12.2026)

| Datei (lokal, nicht im Repository) | Was es ist | Seiten | Lizenzlage laut IMSLP (nachgelesen) |
|---|---|---|---|
| `klangbibliothek/komplette-partitur-original.pdf` | **Suite op. 71a**, Erstdruck Moskau P. Jurgenson, Platte 17668, Nachdruck Leipzig D. Rahter (Titelblatt gesehen; Scan, keine Textschicht). Vermutlich IMSLP #231707 (gleiche Seitenzahl 120 und gleiche Platte; Dateiinhalt nicht verglichen). Es ist **nicht** das ganze Ballett. | 120 | gemeinfrei (IMSLP) |
| `klangbibliothek/IMSLP03208-Tchaikovsky-Op71aFS.pdf` | **Suite op. 71a**, Dover-Nachdruck 1987 derselben Jurgenson-Platte (Inhaltsverzeichnis gesehen; mit englischen Übersetzungen der Anmerkungen); OCR-Textschicht mit vielen Fehlern. | 121 | gemeinfrei (IMSLP); die neuen englischen Zusätze der Dover-Ausgabe hier nicht benutzt |
| `klangbibliothek/IMSLP263374-PMLP03607-The_Nutcracker_Suite.pdf` | **Suite op. 71a**, neu gesetzt von Daniel Rosen mit LilyPond 2.19.33 („re-engraving of Jurgenson's first edition“); Vektornoten, lesbar mit `klang/pdfnoten.py`. Seitenzahlen = Seitenzahlen des Dover-Inhaltsverzeichnisses. | 117 | **CC BY-NC-SA 4.0** |
| `craft-out/klangwerkstatt/dl/partituren/taneyev.pdf` | **Klavierauszug des ganzen Balletts op. 71** (Titelblatt gesehen: „Casse-Noisette, Ballet-Féerie“, Moskau P. Jurgenson, Auszug S. I. Tanejew), Scan von balletmusic.narod.ru; keine Textschicht. Dazu Seitenbilder in `dl/partituren/seiten/`. | 171 | gemeinfrei (IMSLP #30803 laut Projekt; hier nicht erneut nachgelesen) |

**Die Orchesterpartitur des ganzen Balletts (Jurgenson, IMSLP #515595 und die Einzelscans #03432–#03573) liegt lokal nicht vor.**
Die frühere Abschrift von Marsch, Blumenwalzer, Zuckerfee und Arabischem Tanz nennt als Quelle diese Einzelscans
(z. B. #03433, #03571, #03572, #03570); ich konnte das nicht nachprüfen.

## 2. Was in der Suite op. 71a steht und was nur im Ballett

Gemessen am Inhaltsverzeichnis der Dover-Ausgabe und am Titelblatt der Rahter-Ausgabe: Die Suite enthält

| Suite op. 71a | Stück des Projekts | Ballett op. 71 |
|---|---|---|
| I. Ouverture miniature | `ouverture` | Ouvertüre |
| II a) Marche | `marsch` | Nr. 2 |
| II b) Danse de la Fée-Dragée | `zuckerfee` | Nr. 14 (Pas de deux, Variation) |
| II c) Danse russe Trépak | `trepak` | Nr. 12 (Divertissement) |
| II d) Danse arabe | `arabisch` | Nr. 12 (Divertissement, Café) |
| II e) Danse chinoise | `chinesisch` | Nr. 12 (Divertissement, Thé) |
| II f) Danse des Mirlitons | `rohrfloeten` | Nr. 12 (Divertissement) |
| III. Valse des fleurs | `walzer` (Blumenwalzer) | Nr. 13 |

**Nur im Ballett, nicht in der Suite:** der **Spanische Tanz** (`spanisch`, Divertissement Nr. 12, „Chocolat“) und der
**Schneeflockenwalzer** (`schneeflocken`, Ballett Nr. 9). Dafür gibt es hier **keine Orchesterpartitur**, nur den Klavierauszug
von Tanejew (`taneyev.pdf`). Darum sind beide Stücke eine **Bearbeitung nach dem Klavierauszug** (so auch in `docs/medien.md`
gekennzeichnet): `spanisch.json` mit fünf Stimmen (Trompete, Harfe, Celli pizz, Tamburin, Kastagnetten; Schlagwerk ausdrücklich
„eigene Zutat“), `schneeflocken.json` mit vier Stimmen (Flöte, Stimme, Harfe, Celli pizz; Harfenakkorde teils unsicher gelesen).
Eine Orchesterpartitur wäre IMSLP #03567 (Nr. 9, laut IMSLP-Seite 50 Seiten, gemeinfrei; **nicht** geladen, nur die Angabe
nachgelesen). Für den Spanischen Tanz habe ich die IMSLP-Nummer des Einzelscans nicht gefunden (**unbelegt**).

## 3. Bestand je Stück

Takte „laut Partitur“: Zählung an der gesetzten Suite (Rosen-PDF) mit `klang/pdfnoten.py`: Taktstriche je System, die
gedruckten Taktnummern am Systemanfang sind durchgängig stimmig (Abweichungen: Marsch eine, Walzer zwei Stellen, vermutlich
Klammern und Wiederholungen). Das Schlussdoppelstrich-Paar wird vom Zähler doppelt gezählt; ich habe es abgezogen und für den Chinesischen Tanz
am Bild geprüft (4 Takte im letzten System, Seite 75, und in der Erstausgabe Seite 77). Die Arabische Zählung (102)
stimmt mit der eigenen Abschrift überein. Wiederholungszeichen: in der gesetzten Suite außer im Blumenwalzer
(Seiten 89–90 und 93–94, dicke Doppelstriche mitten im System; **nicht ausgewertet**) keine gefunden; „Takte“ heißt hier
**gedruckte** Takte, nicht abgespielte.

| Stück | Quelle der Länge (Rosen-PDF) | Takte ganz | Takte vorhanden (Anteil) | Zeilen der Partitur (größtes System) | Stimmen vorhanden | Quelle der Abschrift | Fehlt |
|---|---|---|---|---|---|---|---|
| `ouverture` (2/4) | S. 1–21 | 182 | 1–32 (18 %) | 18 (12 Instrumente, Streicher geteilt: Fl I/II, Picc, Ob I/II, Kl I/II, Fg I/II, Hn I/II, Triangel; Vl I/II, Va je 2 Zeilen) | 12 (Streicher 6, Fl 2, Ob 2, Kl 2) | maschinell aus Rosen-PDF (`auto.py`) | Takte 33–182 (150); Piccolo, Fagotte, Hörner, Triangel (im Ausschnitt tacet, gemessen: im vorhandenen Ausschnitt tragen nur Fl, Ob, Kl und Streicher Töne) |
| `marsch` (4/4) | S. 22–45 | 88 | 1–16 (18 %) | 20 | 17 | von Hand nach Jurgenson-Einzelscan #03433 (nicht geprüft), abgeglichen mit Rosen | Takte 17–88 (72); Bratschen (im Ausschnitt tacet) |
| `zuckerfee` (2/4) | S. 46–52 | 52 | 1–16 (31 %) | 19 | 8 | von Hand (#03572), abgeglichen | Takte 17–52 (36) |
| `trepak` (2/4) | S. 53–62 | 84 | 1–48 (57 %) | 20 | 20 | maschinell aus Rosen-PDF | Takte 49–84 (36); 7 Takte mit ungefüllten Rhythmen |
| `arabisch` (3/8) | S. 63–69 | 102 | **1–102 (ganz)** | 17 | 23 (Zeilen nach Rolle geteilt) | von Hand (#03570) nach Umwandlung der Notenliste, abgeglichen | nichts (Vollständigkeit der Stimmen: 17 Zeilen, alle abgedeckt, gemessen an den Köpfen) |
| `chinesisch` (4/4) | S. 70–75 (Erstausgabe Rahter S. 72–77) | 32 | **1–32 (ganz, neu)** | 15 | **15** | maschinell aus Rosen-PDF mit Korrekturen (siehe 6.) | nichts; 4 Einträge in `unsicher[]` |
| `rohrfloeten` (2/4) | S. 76–84 | 77 | 1–18 (23 %) | 20 | 8 | maschinell aus Rosen-PDF | Takte 19–77 (59) |
| `walzer` (3/4) | S. 85–117 | 353 | 34–60 (8 %) | 20 | 11 | von Hand (#03571), abgeglichen | Takte 1–33 und 61–353 (326); Wiederholungen offen |
| `spanisch` (3/4) | nur Ballett; Klavierauszug S. 112–114 | nicht gezählt (**Vermutung** rund 85; Seite 112 hat rund 30 Takte, Schlussstrich auf S. 114 gesehen) | 1–28 | Klavierauszug 2 Systeme | 5 (Bearbeitung) | Klavierauszug Tanejew, am Bild gelesen | Orchesterpartitur fehlt; Rest des Tanzes; Besetzung des Orchesters: nicht geprüft |
| `schneeflocken` (3/4) | nur Ballett Nr. 9; Klavierauszug S. 76–82 (nach Notizen der Abschrift; nicht gezählt) | nicht gezählt | „1–48“ (aus drei Stellen des Auszugs zusammengesetzt, nicht fortlaufend) | Klavierauszug | 4 (Bearbeitung) | Klavierauszug, am Bild gelesen | Orchesterpartitur fehlt (IMSLP #03567, nicht geladen); Chor und Orchester; 7 `unsicher[]`-Einträge (Harfenakkorde) |

Besetzung im Ausschnitt (gemessen mit `P.auszug` an den Notenköpfen der gesetzten Partitur): In allen sieben Orchesterausschnitten
tragen genau die Zeilen Töne, die als Stimmen vorhanden sind (Marsch fasst Flöten und Oboen in „Tutti“ zusammen; Arabischer Tanz
und Walzer teilen Zeilen nach Rolle oder Horn). Eine Zeile-für-Zeile-Zuordnung habe ich nur für den Chinesischen Tanz gemacht
(15 von 15). Für die anderen ist das ein Zählvergleich, kein Beweis.

**Katalog-Takte, die das Spiel benutzt** (`raeume/katalog.js`, Feld `takte`): marsch 1–16, walzer 38–53, zuckerfee 5–16,
ouverture 1–16, trepak 1–16, chinesisch 3–16, arabisch 14–29, spanisch 5–20, schneeflocken 1–8, rohrfloeten 3–18. Alle liegen
in den vorhandenen Ausschnitten. Die Aufnahmen (`audio/stuecke/…`) benutzen 1–16, 1–32, 1–48, 1–18, 5–32, 1–28.
Das Werkzeug `docs/medien-quellen/notenschrift/aus_musicxml.py --katalog --pruefen --quelle klang` vergleicht `raeume/katalog.js`
mit den MusicXML-Dateien hier und ist jetzt ein Test (`KatalogPasst` in `klang/test_klang.py`).

## 4. Wie die bisherige Abschrift entstand, wie zuverlässig sie ist

Zwei Wege (aus `klang/abschrift/*.py`, `docs/medien.md`, den Quellenfeldern der Notentexte):

1. **Von Hand** (`marsch`, `walzer`, `zuckerfee`, `arabisch`; `spanisch`, `schneeflocken` am Bild des Klavierauszugs): Programm mit
   `S.n(stimme, takt, pos, dauer, ton, dynamik, art)` je Ton (z. B. `marsch.py` 191 Zeilen, `arabisch.py` 284). Lesehilfen für
   Scans: `lupe.py`, `lupe2.py`, `streifen.py`, `taktstriche.py`. Danach `angaben.py` (Vortragszeichen aus der gesetzten Suite)
   und `abgleich.py`.
2. **Maschinell** (`ouverture`, `trepak`, `chinesisch`, `rohrfloeten`): `abschrift/auto.py` liest Tonhöhen (`pdfnoten.py`: Glyphen
   der Rosen-PDF, Notenlinien, Schlüssel, Vorzeichen) und Rhythmus (`rhythmus.py`: Hälse, Balken, Fähnchen, Punkte, Triolen) je Zeile
   und Takt, ordnet unbeschriftete Zeilen über die Reihenfolge zu und meldet Takte, deren Notenwerte den Takt nicht füllen, in
   `unsicher[]`. Rechenzeit gemessen: 1–4 Sekunden je Stück bei ganzer Länge.

**Wichtig für die Lizenzlinie (siehe 9.):** Die maschinellen Notentexte haben die **Rosen-PDF selbst als Quelle**, nicht die Erstausgabe,
und der Abgleich ist bei ihnen **nicht unabhängig** (dieselbe Quelle wird gegen sich verglichen). Auch die Vortragszeichen
(`angaben.py`: Dynamik, Staccato, Bögen, Tempo- und Textangaben) aller acht Stücke stammen aus der Rosen-PDF. `docs/medien.md`
beschreibt das als „eigene Abschrift nach der Erstausgabe, abgeglichen mit …“; für die vier maschinellen Stücke trifft das nicht zu
(die Zeile zu Chinesisch und Trepak sagt „maschinelle Abschrift der gesetzten Suite“).

**Zuverlässigkeit, gemessen** (`klang/berichte/abgleich-<id>.json`, nur für die vier Handstücke; verglichen wird die **Tonhöhenfolge
je Takt und Stimmgruppe**, nicht der Rhythmus):

| Stück | Vergleiche | gleich | gleich (Bögen) | Abweichung | Anteil gleich |
|---|---|---|---|---|---|
| marsch | 95 | 87 | 2 | 6 (Takt 8 und 16: Horn 1, Horn 3, Tutti, Becken) | 93,7 % |
| walzer | 130 | 124 | 4 | 2 (Takt 41 und 57, Horn 1) | 98,5 % |
| zuckerfee | 101 | 99 | 1 | 1 (Takt 11, Celesta) | 99,0 % |
| arabisch | 588 | 562 | 8 | 18 (Fagotte, Violinen; Takte 44–58 und 93–102) | 96,9 % |

Die Abweichungen sind je Takt im Bericht beschrieben; ob jede erklärt und behoben ist, habe ich nicht Zeile für Zeile geprüft
(Marsch Takt 8 und 16: als Vorschläge der Flöten in `unsicher[]` vermerkt). Für die vier maschinellen Stücke gibt es keinen
Abgleich.

**Was `unsicher[]` sagt** (gemessen): `marsch` 2 Einträge (Flötenvorschläge Takt 8 und 16), `arabisch` 1 (Takt 58, Rhythmus am
150-dpi-Bild gelesen), `trepak` 7 (alle „Rhythmus nicht gefüllt“, Takte 9, 16, 20, 24, 28, 32, 48), `spanisch` 3 (eigene
Vereinfachungen und Zutaten), `schneeflocken` 7 (Harfenakkorde im Scan nicht sicher lesbar), `chinesisch` 4 (neu, siehe 6.), die
übrigen 0. **Vorsicht:** Bei den maschinellen Stücken entsteht `unsicher[]` nur, wenn die Notenwerte eines Takts den Takt nicht
füllen. Zwei Fehlerarten fallen dadurch nicht auf (am Chinesischen Tanz belegt): eine Note im falschen Notensystem (C3 in der Flöte)
und ein Takt, dessen falsch gelesene Werte zufällig den Takt füllen.

## 5. Prüfwerkzeuge (neu: `klang/pruefe_noten.py`) und was sie nicht sichern

| Prüfung | Was sie fängt | Wo |
|---|---|---|
| Struktur | Takt ohne jeden Ton, Ereignis außerhalb des Stücks, `takt` ≠ `beginn`, Länge ≤ 0, Ton über das Stückende, doppelter oder überlappender Ton gleicher Höhe in einer Stimme | `pruefe_noten.py`, Test `Vollstaendigkeit` |
| Umfang | Tonhöhe außerhalb des Instrumentenumfangs (klingend): fängt falsch zugeordnete Systeme, Oktavfehler, falsche Transposition | `pruefe_noten.py` (Tabelle `UMFANG`) |
| Tonart | Anteil der Töne außerhalb der Tonleiter (Hinweis) | `pruefe_noten.py` |
| Takte unverändert | SHA-256 über alle Ereignisse der benutzten Takte (Bogennummern normiert) | `pruefsumme()`, `--vergleich` |
| Katalog passt | `raeume/katalog.js` ↔ MusicXML | Test `KatalogPasst` |
| MusicXML | wohlgeformt, Taktlängen, Rundreise Notentext → XML → Notentext, Melodie = Katalog | `musicxml.py` (vorhanden) |
| Abgleich zweier Lesungen | Tonhöhenfolge je Takt und Stimmgruppe gegen die gesetzte Partitur | `abgleich.py` (vorhanden; nur für Stücke mit unabhängiger Handabschrift sinnvoll) |
| Taktsummen je Stimme | Notenwerte füllen den Takt | `auto.py` (vorhanden, meldet nach `unsicher[]`) |

**Nicht automatisch zu sichern:** ob eine gelesene Tonhöhe oder ein Rhythmus mit der Partitur übereinstimmt, wenn beide
Lesungen dieselbe Quelle und dasselbe Verfahren haben; ob Wiederholungen, Volten und Oktavierungszeichen (8va, Glockenspiel,
Piccolo, Kontrabass) richtig gedeutet sind; ob Dynamik und Artikulation stimmen. Dafür bleiben der Blick ins Notenbild (am
besten die gemeinfreie Erstausgabe) und das Ohr. **Hörprobe durch den Auftraggeber:** jedes ganze Stück einmal rendern und
anhören; Fehler in einzelnen Stimmen fallen im Zusammenklang oft nicht auf, darum zusätzlich die Soloprobe je Stimmgruppe.

## 6. Probestück: Chinesischer Tanz (ganz, 32 Takte, 15 Stimmen)

**Warum dieses Stück:** Es ist das kürzeste der Suite (32 Takte; Zeilen × Takte = 414 Stimm-Takte, davon 311 mit Tönen, gegenüber
842 beim Zuckerfee-Tanz, dem nächstkleineren), hatte schon einen maschinellen Weg, und seine 15 Zeilen sind bei der Erstausgabe
(Rahter S. 72) und bei Rosen (S. 70) dieselben (gesehen).

**Ergebnis (gemessen):**
- Takte 1–32, alle 15 Zeilen der Partitur (Fl I, Fl II, Picc, Kl I, Kl II, Bkl, Fg I, Fg II, Hn II, Glsp, Vl I, Vl II, Va, Vc, Kb),
  1 933 Ereignisse; Notenköpfe laut gesetzter Partitur 1 956 (Differenz 23 = zusammengefasste Haltebögen).
- Die bisherige Datei sagte „33 Takte“. Das war ein Zählfehler (Doppelstrich am Schluss doppelt gezählt); das Stück hat 32 Takte:
  im letzten System stehen vier Takte (Rosen S. 75, Erstausgabe S. 77) mit Fermate und Schlussstrich. Der Text zum Tempo ist
  berichtigt.
- **Takte 1–16 unverändert:** Wiederholung der Abschrift mit `1 16` ergibt eine byte-gleiche Datei; die neue ganze Datei
  hat für Takte 1–16 dieselbe Prüfsumme der Ereignisse wie vorher (`3a912b8c…8079`, festgehalten im Test), und
  `aus_musicxml.py --katalog --pruefen` meldet „passt zum Skript“ (die Takte 3–16, die das Spiel benutzt, sind gleich).
- Prüfung vor der Korrektur (maschinell, unverändert): 10 Fehler und 8 `unsicher`-Einträge. Ursachen:
  1. **Takte 19 und 23:** Der erste Kopf von Flöte II (hoch über dem System) wurde dem System der Flöte I zugeschlagen und dort als
     C3 gelesen (vom Umfang-Test entdeckt), Flöte II verlor dadurch einen Takt Rhythmus. Behoben: Flöte II = Flöte I (am Bild
     S. 72/73 gleich), C3 entfernt.
  2. **Takte 27–32:** Achteltriolen (12 je Takt) in Flöte I, II und Piccolo wurden als Achtel gelesen und abgeschnitten
     (nur 8 statt 12 Köpfe je Takt). Töne maschinell, Rhythmus von Hand gesetzt (Bild S. 74, 75; die Erstausgabe S. 77 zeigt dieselben
     Triolen, die Zählzeit 3 mit der „3“ und den Schlusstakt mit Fermate). Schlusstakt als ein Ton von Zählzeit 2,5 bis 3,5 vereinfacht.
  3. **Takt 33** gibt es nicht (siehe oben).
- Nach der Korrektur: 0 Fehler in Struktur, Umfang und Abdeckung; 6 Umfang-Hinweise bleiben, alle auf Glockenspiel Takt 28–32:
  das geschriebene d‴ klingt mit der üblichen Transposition (+2 Oktaven) als d⁗ (MIDI 110), über dem Umfang (bis c⁗, MIDI 108).
  Ob die Oktavierung hier anders gemeint ist, ist **nicht geklärt**; die Rahter-Seite 77 zeigt die Zeile ohne ein von mir erkanntes
  Oktavierungszeichen. In `unsicher[]` eingetragen.
- `klang/noten/chinesisch.musicxml` (15 Stimmen, 32 Takte, Prüfung von `musicxml.py` bestanden, Rundreise bestanden,
  Test `test_chinesisch_musicxml_gleich_notentext`).

**Nicht geprüft, offen:** dass Tonhöhe und Rhythmus der übrigen rund 300 gefüllten Stimm-Takte (Takte 17–26 und die Läufe) mit
der Erstausgabe übereinstimmen. Stichproben am Bild (die gesetzte Ausgabe, außer wo „Erstausgabe“ steht): Takte 16–20 (S. 72: Violine I, Bratsche, Fagott, Klarinette I, Glockenspiel
stimmen mit dem Notenbild überein), 25–32 (S. 74, 75: Flöten, Piccolo), Takte 29–32 in der Erstausgabe (S. 77: gleiche Gliederung und Schlusstakt mit Fermate in allen 15 Zeilen, Sichtprüfung, nicht Note für Note). **Der Auftraggeber (oder eine
Musikerin) sollte Takte 17–32 einmal gegen die Erstausgabe lesen und anhören.** Die Dynamik ist maschinell aus den Zeichen der
gesetzten Ausgabe übernommen.

Neue Audiodateien habe ich nicht erzeugt, unter `audio/` nichts geändert.

## 7. Plan je Stück

**Reihenfolge, Begründung:** (A) Was das Spiel braucht, ist vorhanden und gegen den Katalog gesichert (Test `KatalogPasst`).
(B) Ganze Länge danach nach dem Verhältnis von Nutzen zu Aufwand und nach der Lizenzfrage (9.): erst die Stücke, die der
maschinelle Weg schon kann, dann die Handstücke, dann die Ballettstücke ohne Orchesterpartitur.

Der Aufwand wird hier in **gefüllten Stimm-Takten** gemessen (Zeilen × Takte, in denen die gesetzte Partitur mindestens einen Notenkopf
hat; `P.noten`), dazu die Zahl der Notenköpfe. Rechenzeit ist bei allen Stücken unter 5 Sekunden (gemessen für Ouvertüre, Trepak,
Rohrflöten, Chinesisch im Trockenlauf unten); **der Aufwand ist die Prüfung**. Als Maßstab diene eine **Vermutung** von etwa
0,4 Minuten je gefülltem Stimm-Takt für den Blick ins Notenbild und die Korrektur (ein Datenpunkt: Chinesischer Tanz, 311 gefüllte
Stimm-Takte, etwa zwei Stunden mit Werkzeugbau; nicht sauber gemessen). Die Spalte „noch zu lesen“ nimmt den Anteil der schon
vorhandenen Takte heraus (grob, nach Takten).

| Reihenfolge | Stück | Takte offen | gefüllte Stimm-Takte ganz / noch zu lesen | Notenköpfe ganz | Weg | Trockenlauf ganzes Stück (gemessen) | Aufwand (Vermutung) |
|---|---|---|---|---|---|---|---|
| 0 | chinesisch | 0 | 311 / 0 | 1 956 | fertig (6.) | 8 Einträge, 10 Prüffehler vor Korrektur | Prüfung Takte 17–32 gegen Erstausgabe: rund 1 h |
| 0 | arabisch | 0 | 606 / 0 | 2 100 | fertig (Handabschrift, 96,9 % im Abgleich, 18 Abweichungen offen zu klären) | – | Abweichungen klären: rund 1–2 h |
| 1 | rohrfloeten | 59 | 628 / 481 | 3 795 | maschinell, dann Prüfung | 11 `unsicher`-Einträge (17 Stimm-Takte), 1 Umfangfehler (Celli, MIDI 33), 1 Strukturfehler (Violine I, letzter Takt) | rund 3–4 h |
| 2 | zuckerfee | 36 | 459 / 318 | 1 883 | Handabschrift erweitern oder maschinell; Abgleich bleibt unabhängig, wenn von Hand | nicht gelaufen | rund 2–3 h |
| 3 | trepak | 36 | 1 389 / 595 | 5 862 | maschinell, dann Prüfung | 13 Einträge (20 Stimm-Takte), 1 Umfangfehler (Flöte, MIDI 55) | rund 4 h |
| 4 | marsch | 72 | 960 / 785 | 5 038 | Handabschrift erweitern | nicht gelaufen | rund 5 h |
| 5 | ouverture | 150 | 1 808 / 1 490 | 5 989 | maschinell, dann Prüfung; Streicher geteilt (6 Zeilen) | 31 Einträge (66 Stimm-Takte), 10 Umfangfehler (Violine I MIDI 51, Flöte 1 …) | rund 10 h |
| 6 | walzer | 326 | 3 438 / 3 175 | 11 778 | Handabschrift erweitern; erst Wiederholungen und Klammern klären | nicht gelaufen | rund 20 h |
| 7 | spanisch | Rest des Tanzes (unbekannt) | – | – | braucht die Orchesterpartitur (IMSLP-Einzelscan, gemeinfrei, laden); Scan ohne Textschicht: nur von Hand oder mit Notenerkennung | – | rund 8–12 h (Vermutung, Länge unbekannt) |
| 8 | schneeflocken | unbekannt | – | – | Orchesterpartitur IMSLP #03567 (50 S.), Chor und Orchester; Scan | – | rund 15–25 h (Vermutung) |

Summe der gemessenen offenen Stimm-Takte der Suite: 6 844 (ohne die zwei Ballettstücke), das wären nach der Faustzahl
etwa 45 Stunden Prüfarbeit; **die Zahl ist grob** (ein Datenpunkt, und die Handstücke brauchen länger als die maschinellen).
Ballettstücke: Schätzung ohne Messbasis.

**Wie die Richtigkeit je Stück geprüft wird (Reihenfolge):**
1. `pruefe_noten.py` (Struktur, Umfang, Abdeckung, Tonart) und `musicxml.py` (Taktlängen, Rundreise) laufen grün.
2. Trockenlauf-Befunde (`unsicher[]`, Umfangfehler) einzeln am Notenbild der Erstausgabe klären; jede Korrektur steht in
   `abschrift/<stueck>.py` (wie `korrigiere()` im Chinesischen Tanz) und in `unsicher[]` mit Takt und Stimme.
3. **Zweite, unabhängige Lesung:** für Handstücke `abgleich.py` gegen die Rosen-PDF (Tonhöhen); für maschinelle Stücke gibt es das
   nicht (gleiche Quelle). Ersatz: Stichprobe je Seite gegen die Erstausgabe (Rahter-Scan, Dover-Scan) und, falls gewünscht,
   eine Notenerkennung (OMR) auf dem Rahter-Scan als unabhängige zweite
   Lesung mit anschließendem Abgleich der Tonhöhenfolge: **am Chinesischen Tanz erprobt am 21.12.2026**, Ergebnisse, Messwerte und
   Empfehlung in `ERKENNUNG-ERSTAUSGABE.md` (homr: 89 % der Takte gleich; zwei Takte der vorhandenen Lesung belegt falsch: Flöte 1 und 2,
   Takte 19 und 23).
4. Taktsummen je Stimme (vorhanden), Stimmumfang (neu), **klingend gegen notiert** bei transponierenden Instrumenten
   (Klarinetten in A/B, Hörner in F, Bassklarinette, Piccolo, Glockenspiel, Kontrabass): die Tabelle in den Abschriften ist
   die Fehlerquelle Nummer eins (Glockenspiel-Oktave ungeklärt); je Stück prüfen, dass die Tonart der Stimme im Umfang stimmt.
5. Wiederholungen und Volten: je Stück am Bild festhalten (Walzer).
6. **Hörprobe** des Auftraggebers.

**Was nicht automatisch zu sichern ist:** siehe 5. Dazu: eine Lesung, die „gleich“ meldet, kann in beiden Lesungen falsch
sein, wenn beide dasselbe System falsch zuordnen.

## 8. Freie, maschinenlesbare Notenausgaben (nachgelesen 21.12.2026)

**Nichts Belegtes gefunden.**
- IMSLP, Werkseite „The Nutcracker (suite), Op.71a“ (`https://imslp.org/wiki/The_Nutcracker_(suite),_Op.71a_(Tchaikovsky,_Pyotr)`):
  vier Gesamtpartituren, alles PDF: #231707 (Jurgenson/Rahter, gemeinfrei), #03208 (Dover-Nachdruck, gemeinfrei), #1063977
  (Breitkopf & Härtel, „wohl“ gemeinfrei), #263374 (Rosen, CC BY-NC-SA 4.0); „Source Files (0)“, also **keine** LilyPond-,
  MusicXML- oder MIDI-Quelle zur Rosen-Ausgabe. Stimmen (#926657 ff., Feduol, 2024) sind PDF.
- IMSLP, Werkseite „The Nutcracker (ballet), Op.71“: Gesamtpartituren #515595 (Jurgenson/Broude, 512 S.), #831949 (Manuskript),
  Muzgiz-Ausgaben; Einzelscans #03432–#03573; „Source Files (0)“, „MIDI (0)“, kein MusicXML. Einzelne Ausgaben anderer Besetzung
  unter CC (z. B. Chor/Blasorchester zu Nr. 9, Klarinette in B #245514 CC BY-SA 3.0), alles PDF.
- Mutopia (`mutopiaproject.org`, Suche „Nutcracker“): keine Treffer.
- OpenScore (Lieder und Streichquartette sind MusicXML/MuseScore unter CC0 bzw. mit Nennungspflicht): ein Orchesterkorpus
  mit dem Nussknacker ist **nicht belegt** (nicht gefunden; die Seiten `musescore.com/openscore-orchestra` und GitHub-Adressen waren
  nicht abrufbar). MuseScore-Community: keine passende Partitur gefunden, Lizenzen dort ohnehin je Nutzer.
- Darum bleibt es bei der eigenen Abschrift. Gemeinfreie PDF-Scans (IMSLP #231707, #03208, Einzelscans) dürfen als Vorlage dienen.

## 9. Lizenzhinweise (keine Rechtsberatung)

1. Das Werk (1892) ist gemeinfrei; die Töne und Zeichen sind Tatsachen des Werks. Die **Rosen-Ausgabe (CC BY-NC-SA 4.0)** schützt
   den Notensatz und eventuell redaktionelle Zutaten. Die bisherige Linie („nur Töne und Zeichen übernehmen, nicht den Notensatz;
   die gesetzte Ausgabe dient dem Abgleich“) ist bei den **vier maschinellen Stücken** nicht eingehalten: Dort wurde die Rosen-PDF
   selbst gelesen (Töne und Rhythmus), und der „Abgleich“ ist derselbe Text. Ich halte das für unsicher: erstens, weil die Beschreibung
   in `docs/medien.md` („eigene Abschrift nach der Erstausgabe“) hier nicht zutrifft; zweitens, weil NC/SA greifen können, falls
   redaktionelle Eigenheiten der Ausgabe (Lesarten, Bogensetzung, Dynamik, Textangaben) übernommen wurden. Für den Chinesischen Tanz
   habe ich keine Abweichung der Rosen-Ausgabe von der Erstausgabe gefunden; verglichen habe ich nur Takte 29–32 (Rosen S. 75 gegen Rahter S. 77), mehr nicht.
2. Die Vortragszeichen aller acht Stücke (`angaben.py`) stammen aus der Rosen-PDF (gelesen: Dynamik, Staccato, Bögen, Tenuto, Triller,
   Texte wie „cresc.“). Sie stehen auch in der Erstausgabe; ob alle Bögen und Zeichen dort gleich stehen, ist nicht geprüft.
3. Ich habe **nichts** aus den PDFs ins Repository kopiert (keine Seiten, keine Bilder, keine Ausschnitte); in `unsicher[]` und
   diesem Dokument stehen nur Seitenzahlen und eigene Worte. `klang/quellen/arabischer-tanz-noten.json` ist die eigene frühere Notenliste.
4. Die Dover-Ausgabe (#03208) hat laut IMSLP „Public Domain“; die englischen Anmerkungen der Dover-Ausgabe habe ich nicht benutzt.
5. Entscheidung für den Auftraggeber: (A) Weiter wie bisher, aber `docs/medien.md` wahrheitsgemäß beschreiben (maschinell aus der gesetzten
   Ausgabe, Zeichen übernommen); (B) alle Stücke aus gemeinfreien Scans (Erstausgabe) neu lesen und die Rosen-Ausgabe nur zum Abgleich
   benutzen (deutlich mehr Handarbeit; für die maschinellen Stücke Notenerkennung auf den Scans erproben).

## 10. Gefunden nebenbei (nicht geändert, ohne Auftrag)

- `klang/noten/schneeflocken.musicxml` (16.12., 10:55) ist älter als `klang/stuecke/schneeflocken.json` (10:57) und weicht ab
  (Takt 8: Quintolen-Rest, „Länge 4,8 Achtel“). Neu erzeugt änderte sich der Katalog des Spiels (`aus_musicxml.py --katalog --pruefen`
  meldete „passt nicht“). Darum **nicht neu erzeugt**; die eingecheckte Datei bleibt. Entscheidung nötig: Katalog Schneeflocken Takt 8
  neu erzeugen (Strang `kern`/`ansicht`: `raeume/katalog.js`) und dann die XML aktualisieren.
- Der alte Test „Katalog des Notentexts = `raeume.js`“ (`test_kopie_gleich_raeume_js`) ist seit der Umstellung des Katalogs auf
  `NOTEN_KATALOG` (19.12.) nicht mehr vergleichbar und läuft nur noch mit `KLANG_RAEUME`; ersetzt durch `KatalogPasst`.
- `docs/medien-quellen/notenschrift/aus_musicxml.py` hat als Vorgabe den alten Pfad `craft-out/klangwerkstatt/klang` (Strang `medien`).
