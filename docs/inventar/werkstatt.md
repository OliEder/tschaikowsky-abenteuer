# Werkstatt, Rätselarten und Mechaniken

Erzeugt von `tools/inventar.js` (`npm run doku`), nicht von Hand ändern. Sätze zu den Bildern und Aufnahmen: `docs/inventar/beschreibungen.json`.

Regel 14 in `AGENTS.md`: Eine neue oder überarbeitete Mechanik wird zuerst in `werkstatt/<name>/` erprobt. Vor einer neuen Mechanik hier nachsehen, ob es sie schon gibt.

## Werkstattseiten (`werkstatt/`, 9)

Titel aus dem `<title>`, Satz aus `werkstatt/index.html`, Stand aus `docs/arbeit/werkstatt.md` („ins Spiel übernommen“ oder Probe). Die Seiten werden ausgeliefert, sind aber nicht im Offline-Paket und tragen `noindex`.

| Ordner | Titel | Was es ist | Stand |
|---|---|---|---|
| `werkstatt/puzzle/` | Notenblatt-Puzzle | ein zerrissenes Notenblatt aus gerissenen Stücken zusammensetzen (zwei Stufen, frei auf dem Tisch oder mit Umriss). | im Spiel |
| `werkstatt/spiele/` | Spielesammlung | jede Aufgabe und jedes Rätsel des Spiels direkt starten, ohne sich dorthin zu spielen (zum Testen und Vorführen; verrät Lösungen) | Probe |
| `werkstatt/plakat/` | Plakat | Bildfolge, Einrollen, Notenfetzen und Pip (Strecke zum Einbau) | im Spiel |
| `werkstatt/takt/` | Notenspiel | Noten laufen auf einen Kreis zu, drücken, halten, loslassen (Überarbeitung des Mittippens) | im Spiel |
| `werkstatt/fassungen/` | Fassungen der Stücke | je Stück die Noten wie heute im Spiel, das Original nach Partitur und eine vereinfachte Fassung mit der echten Taktart nebeneinander, mit Zählzeiten, zum Anhören (auch mit dem Orchester) und zum Spielen im Notenspiel; die Auswahl je Stück steht am Ende als Text (Entscheidung zu den Takten) | Probe |
| `werkstatt/video/` | Video in der Szene | Übergänge, Auslieferungsformen und Messleiste für ein erzeugtes Video (Spike) | Probe |
| `werkstatt/atmen/` | Atmen im Code | Standbilder atmen und blinzeln im Code, im Vergleich mit den Ruhe-Bildfolgen (Erprobung) | Probe |
| `werkstatt/ebenen/` | Bildebenen mit Tiefe | Figuren stehen hinter und vor Teilen der Szene (Lampen, Tresen, Klavier), sortiert nach Fußlinie (Probe, Probebühne und Buchhandlung) | Probe |
| `werkstatt/harfe/` | Harfe stimmen über die Spannung | Saiten straffen und lockern (Knöpfe halten oder tippen), Stimmgabel und Schwebung (Wummern) zum Vergleich, Schein an der Saite statt Anzeige (Probe) | im Spiel |

## Rätselarten im Spiel

Art des Ortes `art:'raetsel'` nach dem Schlüssel im Feld `raetsel`; Zahl der Orte in den Räumen von `raeume/`. Verteiler: `ansicht/raetsel/loese.js`.

| Rätselart | Schlüssel | Datei | Orte | Räume |
|---|---|---|---|---|
| Notenspiel (Taktspiel) | `raetsel:{notenspiel}` | `ansicht/raetsel/mittippen.js`, `ansicht/notenspiel/` | 0 | kein Rätsel im Ort; wahlfrei „Selbst spielen“ nach einem Hören-Ort, im Notizbuch und an der Notenzeile |
| Stück benennen am Notenpult | `raetsel:{benennen}` | `ansicht/notenpult.js` | 8 | arbeitszimmer |
| Bildkarten ordnen | `raetsel:{reihenfolge}` | `ansicht/raetsel/ordnen.js` | 7 | arbeitszimmer, buchladen, buehnenbau, instrumentenbauer, kulissenlager, probebuehne, suesswaren |
| Zuordnen (Paare, Kulissen und Musik) | `raetsel:{zuordnen}` | `ansicht/raetsel/zuordnen.js` | 9 | ballettsaal, buehnenbau, instrumentenbauer, kulissenlager, orchestergraben, probebuehne |
| Dirigentenpult (Tempo und Lautstärke) | `raetsel:{dirigieren}` | `ansicht/raetsel/dirigent.js` | 1 | orchestergraben |
| Welches Stück passt? | `raetsel:{passt}` | `ansicht/raetsel/stueck.js` | 0 | - |
| Auswahl mit Klängen (Hörauswahl, Vorspiel) | `raetsel:{klaenge}` | `ansicht/raetsel/auswahl.js` | 9 | ballettsaal, kaffeehaus, kulissenlager, teestube, zuschauerraum |
| Zahlenschloss | `raetsel:{code}` | `app.js` (`code`) | 1 | buero |
| Hörrätsel mit Klangprobe | `raetsel:{hear}` | `app.js` (`choice`) | 0 | - |
| Frage mit Antworten | `raetsel:{choice}` | `app.js` (`choice`) | 6 | hafen, kulissenlager, plakatwand, probebuehne, suesswaren |
| Ordnen (bisherige Reise) | `raetsel:{order}` | `app.js` (`order`) | 0 | - |
| Paare (bisherige Reise) | `raetsel:{pairs}` | `app.js` (`pairs`) | 0 | - |
| Minispiel (bisherige Reise) | `raetsel:{game}` | `app.js` (`GAMES`) | 0 | - |

## Andere Arten von Orten

Zahl der Orte je `art` in allen Räumen: `ansehen` 40, `ausgang` 40, `gegenstand` 4, `gespraech` 27, `hoeren` 20, `raetsel` 41, `versteck` 22. Darstellung: `ansicht/tippen.js`, `ansicht/gespraech.js`, `ansicht/orte.js`.

## Dateien der Rätsel und besonderen Räume (`ansicht/raetsel/`, `ansicht/raum/`)

| Datei | Kopfzeile der Datei | Vorkommen |
|---|---|---|
| `ansicht/raetsel/auswahl.js` | Auswahl mit Klängen und Vorspiel mit Einzeltönen (A24c, A24d) | 9 Orte |
| `ansicht/raetsel/dirigent.js` | Dirigentenpult (A24b, K28b) | 1 Ort |
| `ansicht/raetsel/harfe.js` | Harfe stimmen über die Spannung (Einbau am 21.12.2026 nach der Werkstatt werkstatt/harfe/; vorher ordnete das Kind beim  | Hilfsteil, kein eigener Ort |
| `ansicht/raetsel/instrumente.js` | Instrumente spielen (A23, K26/K27) | Hilfsteil, kein eigener Ort |
| `ansicht/raetsel/loese.js` | Rätsel aus den Bausteinen der Daten | Hilfsteil, kein eigener Ort |
| `ansicht/raetsel/mittippen.js` | Notenspiel im Spiel (B18): ersetzt das frühere Mittippen mit Zielkreis | kein Rätsel im Ort; wahlfrei „Selbst spielen“ nach einem Hören-Ort, im Notizbuch und an der Notenzeile |
| `ansicht/raetsel/notenblatt.js` | Notenblatt zusammensetzen (Notenblatt-Puzzle, Einbau am 21.12.2026 nach der Werkstatt werkstatt/puzzle/; vorher A17c mit | 8 Zusammensetzungen (KOMBI in raeume/) |
| `ansicht/raetsel/ordnen.js` | Bildkarten ordnen (A22, K24/K25) | 7 Orte |
| `ansicht/raetsel/puzzle-rein.js` | Reine Rechenteile des Notenblatt-Puzzles (laufen in Node und im Browser; getestet in tests/werkstatt-puzzle.test.js) | Hilfsteil, kein eigener Ort |
| `ansicht/raetsel/puzzle-tisch.js` | Tisch des Notenblatt-Puzzles: zeichnet die gerissenen Stücke (SVG), bedient sie mit Zeiger und Tastatur und meldet das E | Hilfsteil, kein eigener Ort |
| `ansicht/raetsel/stueck.js` | Rätsel „Welches Stück passt?“ | 0 Orte |
| `ansicht/raetsel/zuordnen.js` | Rätselart „Zuordnen“ (A24d, K28c): Kulissen und Musik einander zuordnen, aus ansicht.js unverändert hierher verschoben | 9 Orte |
| `ansicht/raum/loge.js` | Loge (Akt 4): Bühnenfeld und Programmzettel | Raum `loge` |
| `ansicht/raum/plakat.js` | Plakatstrecke (Bildfolge, Einrollen, Notenfetzen mit Pip) | Bildfolgen in den Daten: 2 |
