# Notenschrift im Notenbild: Herkunft

Das Notenbild des Spiels (`ansicht/notenbild.js`) ist mit der freien Notenschrift **Bravura** gesetzt. Die Schrift wird nicht geladen: Nur die Umrisse von 33 Zeichen stehen als SVG-Pfade im Quelltext (20 349 Bytes Daten).

| | |
|---|---|
| Schrift | Bravura, Version 1.482 (SMuFL, Standard Music Font Layout 1.2) |
| Urheber | Steinberg Media Technologies GmbH (Daniel Spreadbury und andere), reservierter Schriftname „Bravura“ |
| Quelle | https://github.com/steinbergmedia/bravura, Commit `37b194378b710cc40e406ab6c4b07608bb9548ae` (24.08.2026), Dateien `redist/otf/Bravura.otf` und `redist/Bravura.json` (Metadaten: Ankerpunkte, Umrisskästen, Maße des Stichs) |
| Abgeholt | 18.12.2026 |
| Prüfsumme | `Bravura.otf` SHA-256 `cdf0f893ee1fdb64b7f6713d71ee0dcfc349c0ac01429a8e451b01a9e79f5f3b` (das Skript prüft sie) |
| Lizenz | SIL Open Font License 1.1: `OFL.txt` (Text, Urhebervermerk „Copyright © 2015, Steinberg Media Technologies GmbH, with Reserved Font Name Bravura“), `LICENSE.txt` (Vermerk der Quelle, „Copyright © 2026“), `FONTLOG.txt` (Änderungsverlauf der Schrift) |

## Bedingungen der OFL und wie sie erfüllt sind

- **Weitergabe und Einbettung erlaubt**, auch in Software, solange die Schrift nicht allein verkauft wird: Die Umrisse sind Teil des Spiels, es gibt keine Schriftdatei.
- **Lizenztext und Urhebervermerk gehen mit:** Sie liegen in diesem Ordner im Repository (und damit in jedem Klon), der Vermerk steht außerdem im Kopf des Datenblocks in `ansicht/notenbild.js`, der Name steht in `CREDITS` (`data.js`; die Zeile steht in `docs/medien.md`, die Integration trägt sie ein).
- **Reservierter Schriftname:** Es entsteht keine veränderte Schrift und keine Schriftdatei, daher kein Name „Bravura“ für eine abgeleitete Schrift; der Name nennt nur die Herkunft der Umrisse. Die Pfade sind unverändert (nur in ganzen Schrifteinheiten, y nach oben), skaliert wird beim Zeichnen.
- Die Lizenz gilt weiter für diese Daten (nicht für Dokumente, die mit ihnen gesetzt werden): Der Datenblock bleibt unter der OFL, der übrige Code unter der Lizenz des Projekts.

## Auswahl: warum Bravura

Das Blatt ist ein gedruckter Notentext von 1892. Gewählt ist **Bravura**: klassisch gestochen (kräftige, ruhige Köpfe, ausgewogener Violinschlüssel), SMuFL-Maße und Ankerpunkte in der mitgelieferten Datei `Bravura.json` (Halsansätze, Fähnchen), Pflege durch den Hersteller, OFL. **Leland** (MuseScore, nach Angabe des Projekts ebenfalls OFL) wäre eine zweite Möglichkeit; **Petaluma** (Steinberg, handschriftlich) passt nicht zu einem gestochenen Druck. Leland und Petaluma sind nicht im Einzelnen geprüft (Lizenz, Metadaten), weil sie nicht gewählt wurden.

## Erzeugen

```sh
python3 -m venv /tmp/schrift-venv && /tmp/schrift-venv/bin/pip install fonttools
/tmp/schrift-venv/bin/python docs/medien-quellen/notenschrift/glyphen.py --einsetzen
```

`glyphen.py` lädt die Schrift von der festen Adresse, prüft die Prüfsumme, liest die Umrisse (fontTools), vergleicht jeden Umrisskasten mit den Metadaten und schreibt den Block zwischen `/* notenschrift:anfang` und `/* notenschrift:ende */` in `ansicht/notenbild.js`. Gebraucht werden: Violinschlüssel; Notenköpfe ganz, halb, schwarz; Fähnchen für Achtel, Sechzehntel, Zweiunddreißigstel aufwärts und abwärts; Kreuz, Be, Auflösungszeichen; Punkt; Pausen ganz bis Zweiunddreißigstel; Staccatopunkte; Triolenziffer 3; Ziffern 0 bis 9 der Taktangabe.

## Noten der längeren Blätter

`aus_musicxml.py` liest die Melodiestimme aus den MusicXML-Dateien der Klangwerkstatt und schreibt `werkstatt/puzzle/noten.js` (Herkunft der Noten: siehe `docs/medien.md`, „Musikstücke aus der Klangwerkstatt“: eigene Abschrift nach der Erstausgabe Jurgenson 1892, gemeinfrei; der Abgleich mit der Ausgabe von Daniel Rosen bei IMSLP, CC BY-NC-SA 4.0, ist dort schon genannt, übernommen sind nur Noten und Angaben des Werks).
