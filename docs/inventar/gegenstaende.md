# Gegenstände, Instrumente, Karten, Oberfläche

Erzeugt von `tools/inventar.js` (`npm run doku`), nicht von Hand ändern. Sätze zu den Bildern und Aufnahmen: `docs/inventar/beschreibungen.json`.

Oben die Gegenstände der Tasche aus den Daten (`raeume/gegenstaende.js`; „Gegeben von“ = Ort, an dem `gibt:` den Gegenstand ins Spiel bringt; – = nicht über `gibt:`, sondern aus Teilen zusammengesetzt oder auf anderem Weg erhalten), darunter die Bilddateien je Ordner. Instrumente der Instrumentenkunde: `KATALOG.instrumente` in `raeume/katalog.js`, Töne: `aufnahmen.md`. Figuren: `figuren.md`.

## Gegenstände der Tasche (42, aus `raeume/gegenstaende.js`)

| Id | Name | Bild | Gegeben von |
|---|---|---|---|
| `becken` | Becken | Instrument becken | – |
| `blatt2_a` | Notenstück aus dem Buch | `img/gegenstaende/notenstueck-a.webp` | `buchladen.orte[buch]` |
| `blatt2_b` | Notenstück aus dem Album | `img/gegenstaende/notenstueck-b.webp` | `arbeitszimmer.orte[album]` |
| `blatt2_c` | Notenfetzen aus dem Plakat | `img/gegenstaende/notenstueck-c.webp` | `plakatwand.orte[fetzen]` |
| `blatt3_a` | Notenstück aus der Mappe | `img/gegenstaende/notenstueck-a.webp` | `orchestergraben.orte[pult]` |
| `blatt3_b` | Notenstück aus der Bonbontüte | `img/gegenstaende/notenstueck-b.webp` | `suesswaren.orte[ladentisch]` |
| `blatt3_c` | Notenstück vom Farbtopf | `img/gegenstaende/notenstueck-c.webp` | `buehnenbau.orte[buehnenbauer].knoten.brummen.optionen[1]` |
| `blatt4_a` | Notenstück hinter der Kulisse | `img/gegenstaende/notenstueck-a.webp` | `buehnenbau.orte[stimmung]` |
| `blatt4_b` | Notenstück aus dem Notenstapel | `img/gegenstaende/notenstueck-b.webp` | `zuschauerraum.orte[probe2]` |
| `blatt4_c` | Notenstück aus der Marzipanschachtel | `img/gegenstaende/notenstueck-c.webp` | `suesswaren.orte[schachtel]` |
| `blatt5_a` | Notenstück aus der Teekarte | `img/gegenstaende/notenstueck-a.webp` | `teestube.orte[teekarte]` |
| `blatt5_b` | Notenstück von der Tanztafel | `img/gegenstaende/notenstueck-b.webp` | `ballettsaal.orte[tafel]` |
| `blatt5_c` | Notenstück aus dem Schuhbeutel | `img/gegenstaende/notenstueck-c.webp` | `ballettsaal.orte[kolja_bank].knoten.lohn.optionen[0]` |
| `blatt6_a` | Notenstück von den Kaffeesäcken | `img/gegenstaende/notenstueck-a.webp` | `kaffeehaus.orte[kaffeesaecke]` |
| `blatt6_b` | Notenstück aus der Kiste | `img/gegenstaende/notenstueck-b.webp` | `hafen.orte[kiste_offen]` |
| `blatt6_c` | Notenstück aus dem offenen Modell | `img/gegenstaende/notenstueck-c.webp` | `instrumentenbauer.orte[vorhang]` |
| `blatt7_a` | Notenstück vom Schlägel-Kästchen | `img/gegenstaende/notenstueck-a.webp` | `orchestergraben.orte[solisten]` |
| `blatt7_b` | Notenstück vom Klavier | `img/gegenstaende/notenstueck-b.webp` | `ballettsaal.orte[trepak_probe]` |
| `blatt8_a` | Notenstück von Warja | `img/gegenstaende/notenstueck-a.webp` | `ballettsaal.orte[warja_ueben]` |
| `blatt8_b` | Notenstück aus dem Notenkasten | `img/gegenstaende/notenstueck-b.webp` | `probebuehne.orte[celesta_b]` |
| `blatt_a` | Halbes Notenblatt vom Markt | `img/gegenstaende/notenblatt-halb.webp` | `markt.orte[stand]` |
| `blatt_b` | Halbes Notenblatt aus dem Büro | `img/gegenstaende/notenblatt-halb.webp` | `buero.orte[papierkorb]` |
| `floete` | Querflöte | Instrument floete | `markt.orte[spieler].knoten.lob.optionen[0]` |
| `frachtbrief` | Frachtbrief | `img/gegenstaende/frachtbrief.webp` | `arbeitszimmer.orte[frachtbrief]` |
| `glockenspiel` | Glockenspiel | Instrument glockenspiel | `suesswaren.orte[haendlerin].knoten.glocken.optionen[0]` |
| `harfe` | Harfe | Instrument harfe | `instrumentenbauer.orte[instrumentenbauer].knoten.harfe_geschenk.optionen[0]` |
| `karte` | Stadtplan | `img/gegenstaende/stadtplan.webp` | `foyer.orte[tsch_anfang].knoten.koenig.optionen[0]` |
| `kleinetrommel` | Kleine Trommel | Instrument kleinetrommel | – |
| `notenblatt` | Notenblatt | `img/gegenstaende/notenblatt.webp` | – |
| `notenblatt2` | Zweites Notenblatt | `img/gegenstaende/notenblatt.webp` | – |
| `notenblatt3` | Drittes Notenblatt | `img/gegenstaende/notenblatt.webp` | – |
| `notenblatt4` | Viertes Notenblatt | `img/gegenstaende/notenblatt.webp` | – |
| `notenblatt5` | Fünftes Notenblatt | `img/gegenstaende/notenblatt.webp` | – |
| `notenblatt6` | Sechstes Notenblatt | `img/gegenstaende/notenblatt.webp` | – |
| `notenblatt7` | Siebtes Notenblatt | `img/gegenstaende/notenblatt.webp` | – |
| `notenblatt8` | Achtes Notenblatt | `img/gegenstaende/notenblatt.webp` | – |
| `plaettchen` | Klangplättchen | `img/gegenstaende/klangplaettchen.webp` | `kulissenlager.orte[koenig].knoten.abgabe.optionen[0]` |
| `plakat` | Plakat | `img/gegenstaende/plakat-rolle.webp` | `plakatwand.orte[plakat]` |
| `requisiten` | Requisiten | `img/gegenstaende/requisiten.webp` | `suesswaren.orte[haendlerin].knoten.hilfe.optionen[0]` |
| `schluessel` | Schlüssel | `img/gegenstaende/schluessel.webp` | `buero.orte[schublade]` |
| `tamburin` | Tamburin | Instrument tamburin | – |
| `triangel` | Triangel | Instrument triangel | – |

## Bilder der Gegenstände (`img/gegenstaende`)

| Datei | Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/gegenstaende/drehorgel.webp` | 602×567 | 83 | Die Drehorgel allein auf ihrem Wagen, mit Messingkurbel und Holzgriff, freigestellt, im Maßstab des Paars. | **unbenutzt** |
| `img/gegenstaende/frachtbrief.webp` | 275×360 | 21 | Frachtbrief: gelbliches Blatt mit Stempel und Unterschrift. | `GEGENSTAENDE.frachtbrief.bild` |
| `img/gegenstaende/klangplaettchen.webp` | 284×360 | 17 | Klangplättchen der Celesta: Stahlplättchen mit zwei Löchern, spiegelblank. | `GEGENSTAENDE.plaettchen.bild` |
| `img/gegenstaende/kurbel.webp` | 312×771 | 42 | Handkurbel aus Holz und Messing, senkrecht, mit Drehscheibe unten (für das Kurbel-Taktspiel, Drehpunkt 136,5/660,9). | **unbenutzt** (nur Doku: `docs/arbeit/integration.md`) |
| `img/gegenstaende/notenblatt-halb.webp` | 248×360 | 14 | Halbes Notenblatt: oben zwei Zeilen mit Noten, unten leere Notenlinien, in der Mitte abgerissen. | `GEGENSTAENDE.blatt_a.bild`, `GEGENSTAENDE.blatt_b.bild` |
| `img/gegenstaende/notenblatt.webp` | 272×360 | 24 | Ganzes Notenblatt, zerknittert, mit Noten über die Risskante hinweg. | `GEGENSTAENDE.notenblatt3.bild`, `GEGENSTAENDE.notenblatt8.bild`, `GEGENSTAENDE.notenblatt7.bild` (+5) |
| `img/gegenstaende/notenstueck-a.webp` | 192×360 | 15 | Notenstück A: dreieckiger Papierfetzen mit Notenlinien und ein paar Noten. | `GEGENSTAENDE.blatt2_a.bild`, `GEGENSTAENDE.blatt3_a.bild`, `GEGENSTAENDE.blatt4_a.bild` (+4) |
| `img/gegenstaende/notenstueck-b.webp` | 333×360 | 20 | Notenstück B: Blatt mit Notenlinien, an beiden Seiten abgerissen. | `GEGENSTAENDE.blatt2_b.bild`, `GEGENSTAENDE.blatt3_b.bild`, `GEGENSTAENDE.blatt4_b.bild` (+4) |
| `img/gegenstaende/notenstueck-c.webp` | 115×360 | 13 | Notenstück C: schmaler Papierstreifen mit Noten und Doppelstrich am Ende. | `GEGENSTAENDE.blatt2_c.bild`, `GEGENSTAENDE.blatt3_c.bild`, `GEGENSTAENDE.blatt4_c.bild` (+2) |
| `img/gegenstaende/plakat-rolle.webp` | 579×300 | 24 | Eingerolltes Plakat mit Schnur, am Rollenende ist noch ein Stück der rosa Ballerina zu sehen. | `GEGENSTAENDE.plakat.bild` |
| `img/gegenstaende/plakat.jpg` | 720×964 | 205 | Das Nussknacker-Plakat flach zum Ansehen (Nussknacker und Clara vor dem Weihnachtsbaum, Jugendstilrahmen, Schrift „Der Nussknacker“). | `GEGENSTAENDE.plakat.schau.bild` |
| `img/gegenstaende/requisiten.webp` | 360×340 | 36 | Requisiten: Zuckerstangen aus Holz und bunte Bonbons aus Papier. | `GEGENSTAENDE.requisiten.bild` |
| `img/gegenstaende/schluessel.webp` | 360×157 | 11 | Kleiner Messingschlüssel. | `GEGENSTAENDE.schluessel.bild` |
| `img/gegenstaende/stadtplan.webp` | 360×290 | 42 | Gefalteter Stadtplan von Sankt Petersburg. | `GEGENSTAENDE.karte.bild`, `ansicht/karte.js` |
| `img/gegenstaende/stimmgabel.webp` | 82×360 | 8,1 | Stählerne Stimmgabel, senkrecht: zwei Zinken, kurzer Stiel mit Ring (für die Stimm-Aufgabe). | **unbenutzt** (nur Test: `tests/werkstatt-harfe.test.js`; nur Doku: `docs/arbeit/werkstatt.md`) |
| `img/gegenstaende/stimmschluessel.webp` | 480×267 | 8,9 | Alter Harfen-Stimmschlüssel von der Seite, waagerecht: schlanker Schaft mit Vierkant-Aufnahme links, schmaler Quergriff aus dunklem Holz als T rechts, Messingring dazwischen (für die Stimm-Aufgabe, Drehpunkt in der Aufnahme 39,4/136,1 = 8,2 % / 51,0 %). | **unbenutzt** (nur Test: `tests/werkstatt-harfe.test.js`; nur Doku: `docs/arbeit/werkstatt.md`) |

## Instrumente (`img/instrumente`)

| Datei | Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/instrumente/becken.webp` | 420×372 | 27 | Becken, freigestellt (Bild für Instrumentenkunde und Tasche). | `KATALOG.instrumente.becken.bild` |
| `img/instrumente/bratsche.webp` | 366×420 | 32 | Bratsche, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/celesta.webp` | 322×420 | 33 | Celesta, freigestellt (Bild für Instrumentenkunde und Tasche). | `KATALOG.instrumente.celesta.bild` |
| `img/instrumente/cello.webp` | 177×420 | 18 | Cello, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/fagott.webp` | 420×282 | 15 | Fagott, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/floete.webp` | 420×413 | 19 | Querflöte, freigestellt (Bild für Instrumentenkunde und Tasche). | `KATALOG.instrumente.floete.bild` |
| `img/instrumente/glockenspiel.webp` | 420×275 | 29 | Glockenspiel, freigestellt (Bild für Instrumentenkunde und Tasche). | `KATALOG.instrumente.glockenspiel.bild` |
| `img/instrumente/grosse-trommel.webp` | 345×420 | 30 | Große Trommel, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/harfe.webp` | 193×420 | 36 | Harfe, freigestellt (Bild für Instrumentenkunde und Tasche). | `KATALOG.instrumente.harfe.bild` |
| `img/instrumente/horn.webp` | 420×294 | 45 | Horn, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/klarinette.webp` | 380×420 | 16 | Klarinette, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/kleine-trommel.webp` | 315×420 | 29 | Kleine Trommel, freigestellt (Bild für Instrumentenkunde und Tasche). | `KATALOG.instrumente.kleinetrommel.bild` |
| `img/instrumente/kontrabass.webp` | 189×420 | 19 | Kontrabass, freigestellt (Bild für Instrumentenkunde und Tasche). | `KATALOG.instrumente.kontrabass.bild` |
| `img/instrumente/oboe.webp` | 420×302 | 15 | Oboe, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/pauke.webp` | 363×420 | 39 | Pauke, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/piccolo.webp` | 420×386 | 20 | Piccolo, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/posaune.webp` | 420×197 | 21 | Posaune, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/tamburin.webp` | 420×300 | 21 | Tamburin, freigestellt (Bild für Instrumentenkunde und Tasche). | `KATALOG.instrumente.tamburin.bild` |
| `img/instrumente/triangel.webp` | 375×420 | 22 | Triangel, freigestellt (Bild für Instrumentenkunde und Tasche). | `KATALOG.instrumente.triangel.bild` |
| `img/instrumente/trompete.webp` | 420×160 | 21 | Trompete, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/tuba.webp` | 420×280 | 33 | Tuba, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |
| `img/instrumente/violine.webp` | 379×420 | 33 | Violine, freigestellt (Bild für Instrumentenkunde und Tasche). | **unbenutzt** |

## Karten (Bildkarten zum Ordnen) (`img/karten`)

| Datei | Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/karten/g_bescherung.webp` | 640×360 | 67 | Weihnachtsabend: Kinder bekommen Geschenke (Geschichtskarte). | `buchladen.orte[buch].raetsel.karten[g_bescherung].bild`, `kulissenlager.orte[k2].raetsel.karten[g_bescherung].bild` |
| `img/karten/g_mitternacht.webp` | 640×360 | 54 | Mitternacht: der Nussknacker kämpft gegen den Mäusekönig (Geschichtskarte). | `buchladen.orte[buch].raetsel.karten[g_mitternacht].bild`, `kulissenlager.orte[k2].raetsel.karten[g_mitternacht].bild` |
| `img/karten/g_nussknacker.webp` | 640×360 | 52 | Pate Droßelmeier schenkt Clara den Nussknacker (Geschichtskarte). | `buchladen.orte[buch].raetsel.karten[g_nussknacker].bild`, `kulissenlager.orte[k2].raetsel.karten[g_nussknacker].bild` |
| `img/karten/g_prinz.webp` | 640×360 | 56 | Der Nussknacker wird Prinz und reist mit Clara durch den verschneiten Wald (Geschichtskarte). | `buchladen.orte[buch].raetsel.karten[g_prinz].bild`, `kulissenlager.orte[k2].raetsel.karten[g_prinz].bild` |
| `img/karten/k_blumen.webp` | 640×360 | 72 | Blumengarten mit Rosenbögen und Brunnen (Kulissenkarte). | `buehnenbau.orte[modell_ordnen].raetsel.karten[k_blumen].bild`, `buehnenbau.orte[stimmung].raetsel.paare[k_blumen].bild` |
| `img/karten/k_fest.webp` | 640×360 | 62 | Festsaal mit gedrehten Säulen, Girlanden und Thron (Kulissenkarte). | `buehnenbau.orte[modell_ordnen].raetsel.karten[k_fest].bild`, `buehnenbau.orte[stimmung].raetsel.paare[k_fest].bild` |
| `img/karten/k_schloss.webp` | 640×360 | 54 | Zuckerschloss mit gestreiften Säulen, Treppe und goldener Brücke (Kulissenkarte). | `buehnenbau.orte[modell_ordnen].raetsel.karten[k_schloss].bild`, `buehnenbau.orte[stimmung].raetsel.paare[k_schloss].bild` |
| `img/karten/k_wald.webp` | 640×360 | 44 | Verschneiter Tannenwald bei Nacht mit Mond (Kulissenkarte). | `buehnenbau.orte[modell_ordnen].raetsel.karten[k_wald].bild`, `buehnenbau.orte[stimmung].raetsel.paare[k_wald].bild` |
| `img/karten/l_auftrag.webp` | 640×360 | 38 | Der Theaterleiter bittet Tschaikowski um den Nussknacker (Lebenskarte). | `arbeitszimmer.orte[album].raetsel.karten[l_auftrag].bild` |
| `img/karten/l_ballette.webp` | 640×360 | 44 | Tschaikowski schreibt Schwanensee und Dornröschen (Lebenskarte). | `arbeitszimmer.orte[album].raetsel.karten[l_ballette].bild` |
| `img/karten/l_rubinstein.webp` | 640×360 | 34 | Der junge Tschaikowski lernt bei Anton Rubinstein (Lebenskarte). | `arbeitszimmer.orte[album].raetsel.karten[l_rubinstein].bild` |
| `img/karten/l_wotkinsk.webp` | 640×360 | 35 | Ein Junge in Wotkinsk hört ein Orchestrion (Lebenskarte). | `arbeitszimmer.orte[album].raetsel.karten[l_wotkinsk].bild` |

## Celesta (`img/celesta`)

| Datei | Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/celesta/offen-defekt.jpg` | 1280×714 | 152 | Celesta mit offener Front: ein Hämmerchen fehlt, lose Plättchen und ein Hämmerchen auf einem Tuch (Reparaturrätsel, vorher). | **unbenutzt** (nur Doku: `docs/arbeit/integration.md` (+1)) |
| `img/celesta/offen-heil.jpg` | 1280×714 | 146 | Celesta mit offener Front, vollständig und heil (Reparaturrätsel, nachher). | **unbenutzt** |

## Oberfläche (Tasche, Notizbuch, Schriftzug) (`img/ui`)

| Datei | Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/ui/ende-schriftzug.webp` | 862×507 | 15 | Schriftzug „Ende“ in geschwungener heller Schrift für die Schlusstafel. | `ansicht/ende.js` |
| `img/ui/notizbuch-icon.webp` | 146×160 | 8,1 | Notizbuch als Symbol: rotes Buch mit Etikett, Bleistift und Lesezeichen. | `ansicht/karte.js`, `ansicht/zustand.js` |
| `img/ui/notizbuch-offen.jpg` | 1280×674 | 102 | Aufgeschlagenes leeres Buch als Hintergrund des Notizbuch-Fensters. | `welt.css` |
| `img/ui/tasche-icon.webp` | 197×160 | 9,0 | Tasche als Symbol: graue Ledertasche mit Schnalle, geschlossen. | `ansicht/leiste.js` |
| `img/ui/tasche-innen.jpg` | 1280×888 | 134 | Offene Tasche von oben mit grüner Fläche, Hintergrund des Taschen-Fensters. | `welt.css` |
| `img/ui/tasche.webp` | 213×256 | 21 | Graue Umhängetasche mit Riemen und Schnalle (Titelbild des Taschen-Fensters). | `ansicht/tasche.js` |

## App-Icons (`img/icon`)

| Datei | Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/icon/icon-180.png` | 180×180 | 28 | App-Symbol 180×180 (Apple-Touch-Icon, vorläufig). | `index.html` |
| `img/icon/icon-192.png` | 192×192 | 31 | App-Symbol 192×192 für das Manifest (vorläufig). | `manifest.webmanifest` |
| `img/icon/icon-32.png` | 32×32 | 1,7 | App-Symbol 32×32 (Favicon, vorläufig). | `index.html` |
| `img/icon/icon-512.png` | 512×512 | 160 | App-Symbol 512×512 für das Manifest (vorläufig). | `manifest.webmanifest` |

## Einzelne Bilder und Bildfolgen von Dingen

| Datei | Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/harfe.svg` | SVG | 0,3 | Harfe als goldene Umrisszeichnung (bisherige Reise). | `CH[6].steps[1].explore[0].img`, `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)` |
| `img/held.svg` | SVG | 0,4 | Einfache Spielfigur als Zeichnung (Kopf mit braunen Haaren, blaues Kleid), Platzhalter. | `ansicht/zustand.js`, `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)` |
| `img/anim/plakat-ecke-theater.webp` | 704×88 | 17 | Lose Plakatecke vor dem Theater, wippt (8 Bilder à 88×88, brauchbar sind die Bilder 0 bis 2). | `theater_aussen.bilder[1 (wenn blatt2_suche; nicht plakat_ab)].bildfolge.bild` |
