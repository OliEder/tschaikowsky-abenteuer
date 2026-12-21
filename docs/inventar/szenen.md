# Szenenbilder (`img/szenen/`)

Erzeugt von `tools/inventar.js` (`npm run doku`), nicht von Hand ändern. Sätze zu den Bildern und Aufnahmen: `docs/inventar/beschreibungen.json`.

Ein Bild je Zeile, nach Namen geordnet, Varianten desselben Orts stehen beieinander (Grundbild zuerst). „Benutzt in“: Raum-id und Feld in `raeume/` (bei Varianten die Bedingung), sonst die Code-Datei; **unbenutzt**: nichts im Spiel verweist darauf. Räume und ihre Bilder: `raeume.md`.

44 Bilder. **Unbenutzt (6):** `drehorgel-nah.jpg`, `harfe-nah.jpg`, `markt-ohne-orgel.jpg`, `markt-ohne-spieler.jpg`, `markt-schaut.jpg`, `markt-spielt.jpg`

| Datei | Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/szenen/arbeitszimmer.jpg` | 1280×714 | 204 | Tschaikowskis Arbeitszimmer: Klavier und Notenpult rechts, Schreibtisch mit zerrissenen Notenblättern, Fenster mit Schnee, Tür links unten. | `arbeitszimmer.bild` |
| `img/szenen/aussen-buchladen.jpg` | 1280×714 | 174 | Buchladen von außen: schmales Fachwerkhaus, Erkerfenster mit Büchern und kleinem Nussknacker, Tür mit Glocke, Holzschild mit offenem Buch, Kreidetafel, Laterne. | `buchladen_aussen.bild` |
| `img/szenen/aussen-buehnenbau.jpg` | 1280×714 | 181 | Werkstatt des Bühnenbauers von außen: Holzhalle mit großem Scheunentor, angelehnte bemalte Kulissen, Farbeimer und Pinsel, Seitentür, Kreidetafel. | `buehnenbau_aussen.bild` |
| `img/szenen/aussen-hafen.jpg` | 1280×714 | 231 | Hafen im Winter: Lagerhaus mit Tor links, Wegweiser, Kran, Fässer, große Transportkiste mit Seilgriffen, Eis auf dem Wasser, Segelschiff rechts mit Laufsteg und Jutesäcken. | `hafen.bild` |
| `img/szenen/aussen-instrumentenbauer.jpg` | 1280×714 | 176 | Werkstatt des Instrumentenbauers von außen: Backsteinhaus, Schaufenster mit Geigen, Harfe, Horn und Flöte, Tür mit Harfenschild, Kreidetafel, halb geschlossene Fensterläden. | `instrumentenbauer_aussen.bild` |
| `img/szenen/aussen-kaffeehaus.jpg` | 1280×714 | 172 | Kaffeehaus von außen: ockergelbe Fassade mit weißen Pilastern, Glastür über zwei Stufen, hohe Bogenfenster mit Blick auf Marmortische. | `kaffeehaus_aussen.bild` |
| `img/szenen/aussen-suesswaren.jpg` | 1280×714 | 217 | Süßwarengeschäft von außen in Rosa und Mint: gestreifte Markise, Schaufenster voller Lebkuchen und Marzipan, Schild mit Zuckerstange, Kreidetafel. | `suesswaren_aussen.bild` |
| `img/szenen/aussen-theater.jpg` | 1280×714 | 279 | Mariinski-Theater von außen: Säulenfront, Laterne links, links das glatt hängende Nussknacker-Plakat, rechts eine Tafel mit Ballerina; die Grundfassung ohne Zustandswechsel. | `theater_aussen.bild` |
| `img/szenen/aussen-theater-ohne-plakat.jpg` | 1280×714 | 255 | Wie aussen-theater.jpg, aber die linke Tafel ist leer (blankes Brett mit Kleisterresten): das Plakat ist abgenommen. | `theater_aussen.bilder[0 (wenn plakat_ab)].bild` |
| `img/szenen/aussen-theater-plakat-lose.jpg` | 1280×714 | 275 | Wie aussen-theater.jpg, aber das Nussknacker-Plakat steht mit einer losen Ecke ab (Zustand vor dem Abnehmen). | `theater_aussen.bilder[1 (wenn blatt2_suche; nicht plakat_ab)].bild` |
| `img/szenen/ballettsaal.jpg` | 1280×714 | 178 | Ballettsaal: Spiegelwand mit Ballettstange, Bank mit Ballettschuhen, Klavier rechts, Papierschneeflocken; kein Dirigentenpult. | `ballettsaal.bild` |
| `img/szenen/buchladen.jpg` | 1280×714 | 201 | Buchladen innen: Bücherregale und Leiter, Ladentisch in der Mitte, Fenster und Tür links, Hängelaterne, Nussknacker im Regal. | `buchladen.bild` |
| `img/szenen/buehnenbau.jpg` | 1280×714 | 204 | Werkstatt des Bühnenbauers innen: hohe Holzhalle, halb bemalte Kulissen (Winterwald, Schloss), Werkbank mit Farben, Modelltheater links, Leiter, großes Tor rechts. | `buehnenbau.bild` |
| `img/szenen/buero.jpg` | 1280×714 | 178 | Theaterbüro: Gemälde eines Mannes in Uniform, Wandkalender 1892, Kommode mit Zahlenschloss in der Mitte, Spieluhr auf dem Regal links, Papierkorb, schwere Tür rechts. | `buero.bild` |
| `img/szenen/drehorgel-nah.jpg` | 1280×714 | 174 | Nahbild der Orgelwand ohne Figuren: Holzrahmen mit Messingecken, runde Messingnabe ohne Kurbel in der Mitte, rundherum ein freier Kreis, am Rand unscharf der Markt (für das Kurbel-Taktspiel). | **unbenutzt** (nur Doku: `docs/arbeit/ansicht.md` (+1)) |
| `img/szenen/foyer.jpg` | 1280×714 | 204 | Foyer des Theaters: leere Eingangshalle mit Kronleuchter und rotem Läufer, Garderobentresen und Wandplan, mehrere Türen (Verteiler zwischen den Räumen). | `foyer.bild` |
| `img/szenen/harfe-nah.jpg` | 1280×714 | 228 | Nahansicht des oberen Teils einer vergoldeten Konzertharfe ohne Saiten: geschnitzter Hals mit vier großen Messingwirbeln in einer Reihe, links angeschnittene Säule, unten Kante mit vier Messingösen, in der Mitte ruhiger dunkler Werkstattgrund (für die Stimm-Aufgabe, die Saiten zeichnet der Code). | **unbenutzt** (nur Test: `tests/werkstatt-harfe.test.js`; nur Doku: `docs/arbeit/werkstatt.md`) |
| `img/szenen/instrumentenbauer.jpg` | 1280×714 | 196 | Werkstatt des Instrumentenbauers innen: große Harfe in der Mitte, Werkbank mit Geigen, Instrumente an der Wand, kleine Trommel im Regal, Schnittmodell eines Tasteninstruments rechts. | `instrumentenbauer.bild` |
| `img/szenen/kaffeehaus.jpg` | 1280×714 | 179 | Kaffeehaus innen: weißer Kachelofen, Tresen mit Röster und Kupferkannen, Kaffeesäcke, Rundbogen mit rotem Vorhang (Durchgang zur Teestube), Marmortische rechts. | `kaffeehaus.bild` |
| `img/szenen/kulissenlager.jpg` | 1280×714 | 231 | Kulissenlager (Akt 4): hohe Halle mit Seilen, Stapel bemalter Kulissen (Tannen, Schloss, Süßigkeiten), Werktisch mit Papierformen, Leiter, großes Tor rechts. | `kulissenlager.bild` |
| `img/szenen/kulissenlager-koenig.jpg` | 1280×714 | 283 | Wie kulissenlager.jpg, aber mit dem Thron des Mäusekönigs aus Programmheften (rechts unten) und dem hohen Spiegel mit Sprung rechts; Käserinden und Kerzenstummel. | `kulissenlager.bilder[0 (wenn celesta_kaputt)].bild` |
| `img/szenen/loge.jpg` | 1280×714 | 354 | Loge (Akt 4): Blick über die Brüstung schräg zur Bühne im Reich der Süßigkeiten; vorn türkisblauer Samt und vergoldete Stühle. | `loge.bild` |
| `img/szenen/loge-buehne/arabisch.webp` | 445×285 | 44 | Bühnenfeld für die Loge: Arabischer Tanz, Tänzerin mit langem Schleier, dampfende Kaffeekanne. | `ansicht/raum/loge.js (Ordner)` |
| `img/szenen/loge-buehne/chinesisch.webp` | 445×285 | 45 | Bühnenfeld für die Loge: Chinesischer Tanz, zwei Tänzer springen hinter einer großen Teekanne hervor. | `ansicht/raum/loge.js (Ordner)` |
| `img/szenen/loge-buehne/marsch.webp` | 445×285 | 44 | Bühnenfeld für die Loge: Marsch, sechs Kinder marschieren um den Weihnachtsbaum, eines mit Trommel. | `ansicht/raum/loge.js (Ordner)` |
| `img/szenen/loge-buehne/ouverture.webp` | 445×285 | 36 | Bühnenfeld für die Loge: Ouvertüre, Prospekt mit verschneitem Haus bei Nacht, keine Tänzer. | `ansicht/raum/loge.js (Ordner)` |
| `img/szenen/loge-buehne/rohrfloeten.webp` | 445×285 | 46 | Bühnenfeld für die Loge: Tanz der Rohrflöten, drei Tänzerinnen mit Flöten zwischen Schilf. | `ansicht/raum/loge.js (Ordner)` |
| `img/szenen/loge-buehne/trepak.webp` | 445×285 | 43 | Bühnenfeld für die Loge: Trepak, drei Tänzer in roten Hemden im Sprung. | `ansicht/raum/loge.js (Ordner)` |
| `img/szenen/loge-buehne/walzer.webp` | 445×285 | 46 | Bühnenfeld für die Loge: Blumenwalzer, Kreis von Tänzerinnen in Blütenröcken, ein Paar in der Mitte, Blumengirlande. | `ansicht/raum/loge.js (Ordner)` |
| `img/szenen/loge-buehne/zuckerfee.webp` | 445×285 | 42 | Bühnenfeld für die Loge: Tanz der Zuckerfee, die Fee allein, um sie schwebende Glöckchen. | `ansicht/raum/loge.js (Ordner)` |
| `img/szenen/markt.jpg` | 1280×714 | 262 | Christbaummarkt am Abend (Standardbild): Drehorgel auf Rädern mit dem Drehorgelspieler daneben, die Kurbel ist frei; geschnitzter Nussknacker rechts, Wegweiser, Marktstände, Kirche im Hintergrund. | `markt.bild` |
| `img/szenen/markt-ohne-orgel.jpg` | 1280×714 | 282 | Markt ohne Drehorgel und ohne Drehorgelspieler: leere Gasse zwischen den Ständen (Grundlage, auch für einen Walzentausch). | **unbenutzt** (nur Doku: `docs/arbeit/integration.md` (+1)) |
| `img/szenen/markt-ohne-spieler.jpg` | 1280×714 | 256 | Markt mit der Drehorgel (jetzt mit einer gemalten Handkurbel an der linken Seite), aber ohne den Drehorgelspieler. | **unbenutzt** |
| `img/szenen/markt-schaut.jpg` | 1280×714 | 263 | Markt mit Orgel und Spieler: der Spieler hat sich zum Betrachter gedreht (angesprochen). | **unbenutzt** (nur Doku: `docs/arbeit/kern.md`) |
| `img/szenen/markt-spielt.jpg` | 1280×714 | 262 | Markt mit Orgel und Spieler: der Spieler steht seitlich an der Orgel und dreht die Kurbel. | **unbenutzt** (nur Doku: `docs/arbeit/kern.md`) |
| `img/szenen/orchestergraben.jpg` | 1280×714 | 302 | Orchestergraben ohne Musiker: leere Stühle und Instrumente (Harfe, Pauken, Kontrabass), Pult in der Mitte, Samt türkis, dunkelblaue Vorhangstreifen mit Gold. | `orchestergraben.bild` |
| `img/szenen/orchestergraben-probe.jpg` | 1280×714 | 312 | Derselbe Graben mit den Musikern auf ihren Plätzen (Probe, Akt 4: voll besetzt). | `orchestergraben.bilder[0 (nicht auftrag2)].bild`, `orchestergraben.bilder[1 (wenn buehnenbild_steht; nicht blatt4_benannt)].bild`, `orchestergraben.bilder[2 (wenn akt3_ende)].bild` |
| `img/szenen/plakatwand.jpg` | 1280×714 | 209 | Nahansicht der Plakattafel an der Hauswand mit dem Nussknacker-Plakat (die Ecke steht ab), daneben die Laterne. | `plakatwand.bild` |
| `img/szenen/plakatwand-leer.jpg` | 1280×714 | 136 | Dieselbe Nahansicht mit leerem Brett (Plakat abgenommen; zeigt noch den Abdruck des alten Plakats). | `plakatwand.bilder[0 (wenn plakat_ab)].bild` |
| `img/szenen/probebuehne.jpg` | 1280×714 | 172 | Probebühne: Bühnenboden mit Fußlichtern, rote Vorhänge, halb bemalter Winterwald, Klavier, offene Transportkiste mit Stroh; auf dem Tuch lose Plättchen und ein Hämmerchen der Celesta. | `probebuehne.bild` |
| `img/szenen/suesswaren.jpg` | 1280×714 | 210 | Süßwarenladen innen in Rosa und Mint: langer Ladentisch mit Gläsern und Waage, Regale mit Dosen, Marzipan und Lebkuchen, Girlanden, Tür mit Glocke rechts, Tür zum Lager links. | `suesswaren.bild` |
| `img/szenen/teestube.jpg` | 1280×714 | 225 | Teestube im Stil der Chinoiserie: Rundbogen mit rotem Vorhang links, rot-schwarze Lackpaneele mit goldenen Zweigen, Tresen mit Samowar, Regal mit blau-weißem Porzellan, Spieluhr rechts. | `teestube.bild` |
| `img/szenen/zuschauerraum.jpg` | 1280×714 | 334 | Zuschauerraum des Theaters mit geschlossenem blauem Vorhang, Logenränge, Kronleuchter, Parkett. | `zuschauerraum.bild` |
| `img/szenen/zuschauerraum-probe.jpg` | 1280×714 | 345 | Derselbe Saal mit geöffnetem Vorhang: Festsaal aus dem Reich der Süßigkeiten auf der Bühne. | `zuschauerraum.bilder[0 (wenn buehnenbild_steht; nicht akt2_ende)].bild`, `zuschauerraum.bilder[1 (wenn finale)].bild` |

## Bisherige Kapitelreise (nicht die Spielwelt)

| Datei | Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/karte.jpg` | 1280×714 | 324 | Stadtplan von Sankt Petersburg 1892 in der Vogelschau mit Wahrzeichen und Fluss (Hintergrund der Karte). | `ansicht/karte.js`, `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)` |
| `img/portraet.jpg` | 320×320 | 23 | Porträt Tschaikowskis (älterer Herr mit weißem Haar und Bart, Fliege) für Sprechblasen der bisherigen Reise. | `data.js`, `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)` |
| `img/szene0.jpg` | 1280×714 | 162 | Kapitel 1 der bisherigen Reise: Weihnachtsmarkt bei Vollmond mit Schneefläche, links und rechts Buden. | `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)`, `app.js (Nummer)` |
| `img/szene1.jpg` | 1280×714 | 288 | Kapitel 2: Zimmer mit Bücherregal, Klavier, Kerzenleuchter und rotem Teppich, Bogenfenster mit Schnee. | `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)`, `app.js (Nummer)` |
| `img/szene2.jpg` | 1280×714 | 267 | Kapitel 3: Rotes Zimmer mit Vorhängen, Bildern an der Wand und Schreibtisch. | `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)`, `app.js (Nummer)` |
| `img/szene3.jpg` | 1280×714 | 216 | Kapitel 4: verschneiter Tannenwald in der Dämmerung. | `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)`, `app.js (Nummer)` |
| `img/szene4.jpg` | 1280×714 | 242 | Kapitel 5: Süßigkeitenreich mit Zuckerstangen, Zuckerschloss und gestreiftem Weg. | `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)`, `app.js (Nummer)` |
| `img/szene5.jpg` | 1280×714 | 261 | Kapitel 6: Bühne mit Zuckerstangen-Säulen und Scheinwerferlicht. | `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)`, `app.js (Nummer)` |
| `img/szene6.jpg` | 1280×714 | 183 | Kapitel 7: blauer Raum mit Werkbank und Instrumenten an der Wand (Celesta-Werkstatt). | `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)`, `app.js (Nummer)` |
| `img/szene7.jpg` | 1280×714 | 256 | Kapitel 8: Orchestergraben mit Stühlen und aufgeschlagenem Notenpult. | `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)`, `app.js (Nummer)` |
| `img/szene8.jpg` | 1280×714 | 214 | Kapitel 9: Bühne mit geöffnetem roten Vorhang und Zuschauerköpfen im Vordergrund. | `ansicht/harfe/seite.js (Ordner)`, `ansicht/raetsel/harfe.js (Ordner)`, `app.js (Nummer)` |
