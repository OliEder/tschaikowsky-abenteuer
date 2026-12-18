# Figuren: Spieler, Pip und Hauptfiguren

Erzeugt von `tools/inventar.js` (`npm run doku`), nicht von Hand ändern. Sätze zu den Bildern und Aufnahmen: `docs/inventar/beschreibungen.json`.

Je Figur eine Tabelle mit den Standbildern (`img/spieler`, `img/fig`) und den Bildfolgen (`img/anim`: Laufen, Ruhe, besondere Bewegungen; acht Bilder nebeneinander, außer wo die Zahl dabeisteht), zusammengefasst nach dem Anfang des Dateinamens (Gruppierung wie `tools/uebersichten.js`; `docs/darsteller.html` zeigt dieselben Bilder als Seite). „Benutzt in“: Raum.Ort.Feld mit `figur:…` oder die Code-Datei. Personen, die nur an einem Ort stehen: `figuren-weitere.md`.

## Mädchen (Spielerin) (`maedchen`)

Steht in keinem Raum als eigene Figur. Standbilder: 4, Bildfolgen: 6, Vorschläge: 3; unbenutzt: 3.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/spieler/maedchen-links.webp` | Standbild 300×500 | 22 | Spielerin im Profil nach links, mitten im Schritt (Vorlage für den Laufstreifen nach links). | **unbenutzt** (nur Doku: `docs/medien-quellen/lauf-vorlagen/LIESMICH.md`) |
| `img/spieler/maedchen-portrait.webp` | Standbild 400×400 | 25 | Spielerin, Kopf und Schultern (Quadrat 400×400) für Sprechblasen und Spielerwahl. | `ansicht/zustand.js` |
| `img/spieler/maedchen-rueck.webp` | Standbild 300×500 | 18 | Spielerin von hinten mit zwei schmalen Zöpfen, je einer hinter jedem Ohr, und Umhängetasche. | `ansicht/figuren.js` |
| `img/spieler/maedchen.webp` | Standbild 300×500 | 19 | Spielerin (Mädchen): grüner Mantel, roter Schal, zwei dunkle Zöpfe (in der Dreiviertelansicht ist einer sichtbar), Umhängetasche; stehend, Dreiviertelansicht nach rechts. | `ansicht/figuren.js`, `ansicht/zustand.js` |
| `img/anim/spieler/maedchen-lauf-hinten.webp` | Bildfolge 8 × 244×640 | 182 | Laufstreifen des Mädchens nach hinten (vom Betrachter weg), 8 Bilder, Schleife; zwei schmale Zöpfe. | `ansicht/figuren.js` |
| `img/anim/spieler/maedchen-lauf-links.webp` | Bildfolge 8 × 296×640 | 142 | Laufstreifen nach links, 8 Bilder, Schleife. | `ansicht/figuren.js` |
| `img/anim/spieler/maedchen-lauf-rechts.webp` | Bildfolge 8 × 296×640 | 140 | Laufstreifen nach rechts, 8 Bilder, Schleife. | `ansicht/figuren.js` |
| `img/anim/spieler/maedchen-lauf-vorn.webp` | Bildfolge 8 × 240×640 | 194 | Laufstreifen des Mädchens nach vorn (auf den Betrachter zu), 8 Bilder, Schleife; beide Zöpfe hängen vor den Schultern neben dem Schal. | `ansicht/figuren.js` |
| `img/anim/spieler/maedchen-rueck-ruhe.webp` | Bildfolge 8 × 384×640 | 208 | Ruhebewegung des Mädchens von hinten (leichtes Atmen), 8 Bilder, Schleife; zeigt noch einen Zopf und passt nicht zum Standbild mit zwei Zöpfen; noch nicht im Spiel. | **unbenutzt** (nur Werkstatt: `werkstatt/video/index.html`; nur Test: `tests/paket.test.js`) |
| `img/anim/spieler/maedchen-ruhe.webp` | Bildfolge 8 × 384×640 | 125 | Ruhebewegung im Stehen (atmen, Kopf neigt sich, einmal blinzeln), 8 Bilder, Schleife; wippt laut werkstatt/atmen zu stark; noch nicht im Spiel. | **unbenutzt** (nur Werkstatt: `werkstatt/atmen/daten.js`) |
| `docs/medien-quellen/kandidaten/maedchen--plakat-1-linke-hand-von-hinten.jpg` | Vorschlag 1280×714 | 174 | Vorschlag: plakat 1 linke hand von hinten | Vorschlag, nicht im Spiel |
| `docs/medien-quellen/kandidaten/maedchen--plakat-2-linke-hand-im-profil.jpg` | Vorschlag 1280×714 | 174 | Vorschlag: plakat 2 linke hand im profil | Vorschlag, nicht im Spiel |
| `docs/medien-quellen/kandidaten/maedchen--plakat-3-rechte-hand-vor-dem-plakat.jpg` | Vorschlag 1280×714 | 164 | Vorschlag: plakat 3 rechte hand vor dem plakat | Vorschlag, nicht im Spiel |

## Junge (Spieler) (`junge`)

Steht in keinem Raum als eigene Figur. Standbilder: 4, Bildfolgen: 6, Vorschläge: 3; unbenutzt: 3.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/spieler/junge-links.webp` | Standbild 300×500 | 22 | Spieler im Profil nach links, mitten im Schritt (Vorlage für den Laufstreifen nach links). | **unbenutzt** |
| `img/spieler/junge-portrait.webp` | Standbild 400×400 | 27 | Spieler, Kopf und Schultern (Quadrat 400×400) für Sprechblasen und Spielerwahl. | `ansicht/zustand.js` |
| `img/spieler/junge-rueck.webp` | Standbild 300×500 | 19 | Spieler von hinten mit Umhängetasche. | `ansicht/figuren.js` |
| `img/spieler/junge.webp` | Standbild 300×500 | 19 | Spieler (Junge): grüner Mantel, roter Schal, rotblonde Haare, Umhängetasche; stehend, Dreiviertelansicht nach rechts. | `ansicht/figuren.js`, `ansicht/zustand.js` |
| `img/anim/spieler/junge-lauf-hinten.webp` | Bildfolge 8 × 268×640 | 123 | Laufstreifen nach hinten (vom Betrachter weg), 8 Bilder, Schleife. | `ansicht/figuren.js` |
| `img/anim/spieler/junge-lauf-links.webp` | Bildfolge 8 × 272×640 | 116 | Laufstreifen nach links, 8 Bilder, Schleife. | `ansicht/figuren.js` |
| `img/anim/spieler/junge-lauf-rechts.webp` | Bildfolge 8 × 272×640 | 116 | Laufstreifen nach rechts, 8 Bilder, Schleife. | `ansicht/figuren.js` |
| `img/anim/spieler/junge-lauf-vorn.webp` | Bildfolge 8 × 284×640 | 148 | Laufstreifen nach vorn (auf den Betrachter zu), 8 Bilder, Schleife. | `ansicht/figuren.js` |
| `img/anim/spieler/junge-rueck-ruhe.webp` | Bildfolge 8 × 384×640 | 129 | Ruhebewegung von hinten (leichtes Atmen), 8 Bilder, Schleife; noch nicht im Spiel. | **unbenutzt** |
| `img/anim/spieler/junge-ruhe.webp` | Bildfolge 8 × 384×640 | 122 | Ruhebewegung im Stehen (atmen, Kopf neigt sich, einmal blinzeln), 8 Bilder, Schleife; wippt laut werkstatt/atmen zu stark; noch nicht im Spiel. | **unbenutzt** (nur Werkstatt: `werkstatt/atmen/daten.js`; nur Test: `tests/paket.test.js`) |
| `docs/medien-quellen/kandidaten/junge--plakat-1-linke-hand-von-hinten.jpg` | Vorschlag 1280×714 | 178 | Vorschlag: plakat 1 linke hand von hinten | Vorschlag, nicht im Spiel |
| `docs/medien-quellen/kandidaten/junge--plakat-2-linke-hand-im-profil.jpg` | Vorschlag 1280×714 | 180 | Vorschlag: plakat 2 linke hand im profil | Vorschlag, nicht im Spiel |
| `docs/medien-quellen/kandidaten/junge--plakat-3-rechte-hand-vor-dem-plakat.jpg` | Vorschlag 1280×714 | 163 | Vorschlag: plakat 3 rechte hand vor dem plakat | Vorschlag, nicht im Spiel |

## Pip (`pip`)

Steht in keinem Raum als eigene Figur; Sprecher P (Sprechblasen). Standbilder: 2, Bildfolgen: 7; unbenutzt: 2.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/fig/pip-rueck.webp` | Standbild 411×620 | 50 | Pip von hinten mit Tasche über dem Rücken. | `ansicht/figuren.js` |
| `img/fig/pip.webp` | Standbild 380×620 | 49 | Pip, die Maus: braune Maus in Mantel mit rotem Halstuch und Umhängetasche, von vorn (Dreiviertelansicht nach rechts). | `ansicht/figuren.js`, `ansicht/raetsel/mittippen.js`, `ansicht/raetsel/notenblatt.js` (+4) |
| `img/anim/fig/pip-lauf-hinten.webp` | Bildfolge 8 × 424×640 | 333 | Laufstreifen nach hinten (vom Betrachter weg), 8 Bilder, Schleife. | `ansicht/figuren.js` |
| `img/anim/fig/pip-lauf-links.webp` | Bildfolge 8 × 360×640 | 286 | Laufstreifen nach links, 8 Bilder, Schleife. | `ansicht/figuren.js` |
| `img/anim/fig/pip-lauf-rechts.webp` | Bildfolge 8 × 360×640 | 283 | Laufstreifen nach rechts, 8 Bilder, Schleife. | `ansicht/figuren.js` |
| `img/anim/fig/pip-lauf-vorn.webp` | Bildfolge 8 × 424×640 | 383 | Laufstreifen nach vorn (auf den Betrachter zu), 8 Bilder, Schleife. | `ansicht/figuren.js` |
| `img/anim/fig/pip-rueck-ruhe.webp` | Bildfolge 8 × 424×640 | 338 | Ruhebewegung von hinten (leichtes Atmen), 8 Bilder, Schleife; noch nicht im Spiel. | **unbenutzt** (nur Test: `tests/paket.test.js`) |
| `img/anim/fig/pip-ruhe.webp` | Bildfolge 8 × 392×640 | 325 | Ruhebewegung im Stehen (atmen, Kopf neigt sich, einmal blinzeln), 8 Bilder, Schleife; wippt laut werkstatt/atmen zu stark; noch nicht im Spiel. | **unbenutzt** (nur Werkstatt: `werkstatt/atmen/daten.js`; nur Test: `tests/paket.test.js`) |
| `img/anim/pip-fetzen.webp` | Bildfolge 8 × 360×640 | 311 | Pip hält den Notenfetzen in der Pfote und winkt leicht; 8 Bilder, Schleife (Plakatwand). | `plakatwand.orte[fetzen].bildfolge.bild` |

## Buchhändler (`buch`)

Steht als Figur im Raum in: `buchladen`; Sprecher B (Sprechblasen). Standbilder: 5, Bildfolgen: 4; unbenutzt: 8.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/fig/buch-mit-buch.webp` | Standbild 219×620 | 31 | Buchhändler von vorn mit einem geschlossenen braunen Buch in beiden Händen vor der Brust. | **unbenutzt** |
| `img/fig/buch-rueck.webp` | Standbild 224×620 | 37 | Buchhändler von hinten, Arme hängend, Schürzenband als Schleife im Rücken. | **unbenutzt** |
| `img/fig/buch-seite-steht.webp` | Standbild 193×620 | 31 | Buchhändler stehend im Dreiviertelprofil nach rechts, Arme hängend (Quelle der Bildfolge buch-greift). | **unbenutzt** |
| `img/fig/buch-seite.webp` | Standbild 254×620 | 35 | Buchhändler gehend nach rechts in reiner Seitenansicht, Hände leer, mitten im Schritt. | **unbenutzt** |
| `img/fig/buch.webp` | Standbild 236×620 | 35 | Buchhändler: älterer Mann, weißes Haar, grauer Bart, runde Brille, braune Weste, grüne Schürze, hält ein aufgeschlagenes Buch; von vorn (Gesprächsfigur). | `buchladen.orte[buchhaendler].figur`, `Sprechblase (FIG in app.js)` |
| `img/anim/fig/buch-greift.webp` | Bildfolge 16 × 320×640 | 454 | Buchhändler greift ein Buch: leere Hand hebt sich, hält das geschlossene Buch vor der Brust; 16 Bilder, keine Schleife. | **unbenutzt** |
| `img/anim/fig/buch-lauf-hinten.webp` | Bildfolge 8 × 240×640 | 243 | Laufstreifen nach hinten (vom Betrachter weg), 8 Bilder, Schleife. | **unbenutzt** |
| `img/anim/fig/buch-lauf-rechts.webp` | Bildfolge 8 × 288×640 | 211 | Laufstreifen nach rechts, 8 Bilder, Schleife. | **unbenutzt** |
| `img/anim/fig/buch-lauf-vorn.webp` | Bildfolge 8 × 268×640 | 231 | Laufstreifen des Buchhändlers nach vorn, trägt das Buch; 8 Bilder (Dreiviertelansicht). | **unbenutzt** |

## Clara (`clara`)

Steht in keinem Raum als eigene Figur. Standbilder: 1, Bildfolgen: 1; unbenutzt: 1.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/fig/clara.webp` | Standbild 208×620 | 26 | Clara: Mädchen mit langen braunen Haaren in weißem Nachthemd, rosa Schleife; stehend. | `app.js (Name im Code)` |
| `img/anim/fig/clara-ruhe.webp` | Bildfolge 8 × 328×640 | 139 | Ruhebewegung im Stehen (atmen, Kopf neigt sich, einmal blinzeln), 8 Bilder, Schleife; wippt laut werkstatt/atmen zu stark; noch nicht im Spiel. | **unbenutzt** |

## Dirigent (`dirigent`)

Steht als Figur im Raum in: `orchestergraben`; Sprecher G (Sprechblasen). Standbilder: 1, Bildfolgen: 1; unbenutzt: 1.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/fig/dirigent.webp` | Standbild 329×620 | 29 | Dirigent: junger Mann in Frack mit roter Weste, weißen Handschuhen und Taktstock, Arm erhoben. | `orchestergraben.orte[dirigent_auftakt].figur`, `orchestergraben.orte[dirigent].figur`, `Sprechblase (FIG in app.js)` |
| `img/anim/fig/dirigent-ruhe.webp` | Bildfolge 8 × 336×640 | 144 | Ruhebewegung im Stehen (atmen, Kopf neigt sich, einmal blinzeln), 8 Bilder, Schleife; wippt laut werkstatt/atmen zu stark; noch nicht im Spiel. | **unbenutzt** |

## Grischa, der Drehorgelspieler (`drehorgel`)

Steht in keinem Raum als eigene Figur; Sprecher D (Sprechblasen). Standbilder: 3, Bildfolgen: 5; unbenutzt: 7.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/fig/drehorgel.webp` | Standbild 347×620 | 35 | Grischa, der Drehorgelspieler: alter Mann mit Mütze, Schal und Mantel mit Flicken, eine Hand in der Tasche, ohne Orgel (Gesprächsfigur). | `Sprechblase (FIG in app.js)` |
| `img/fig/grischa-orgel.webp` | Standbild 905×620 | 125 | Grischa steht neben seiner Drehorgel, Hände nicht an der Kurbel; Paar aus einem Bild, freigestellt. | **unbenutzt** |
| `img/fig/grischa-seite.webp` | Standbild 260×620 | 41 | Grischa im Dreiviertelprofil nach rechts, beide Hände frei vor der Brust (Vorlage für Bildfolgen). | **unbenutzt** |
| `img/anim/fig/grischa-kurbeln.webp` | Bildfolge 16 × 352×640 | 581 | Grischa kurbelt: Faust kreist mit vorgestrecktem Arm, ohne gezeichnete Kurbel; 16 Bilder, Schleife. | **unbenutzt** |
| `img/anim/fig/grischa-orgel-dreht.webp` | Bildfolge 12 × 590×400 | 564 | Grischa dreht die Kurbel seiner Drehorgel, eine Umdrehung als Schleife (12 Bilder); vom Auftraggeber am 18.12.2026 abgelehnt (Kurbel verformt sich, eher Schwenken als Kurbeln). | **unbenutzt** |
| `img/anim/fig/grischa-orgel-greift.webp` | Bildfolge 10 × 590×400 | 470 | Grischa greift zur Kurbel der Drehorgel (10 Bilder, rückwärts abgespieltes Loslassen); mit der Drehfolge abgelehnt. | **unbenutzt** |
| `img/anim/fig/grischa-orgel-laesst-los.webp` | Bildfolge 12 × 590×400 | 562 | Grischa lässt die Kurbel der Drehorgel los und kehrt in die Ruhe zurück (12 Bilder); mit der Drehfolge abgelehnt. | **unbenutzt** |
| `img/anim/fig/grischa-waermen.webp` | Bildfolge 16 × 352×640 | 513 | Grischa wärmt sich: Hände reiben, zum Mund führen, anhauchen; 16 Bilder, Schleife. | **unbenutzt** |

## Erzählerin (`erz`)

Steht in keinem Raum als eigene Figur; Sprecher E (Sprechblasen). Standbilder: 1, Bildfolgen: 1; unbenutzt: 1.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/fig/erz.webp` | Standbild 222×620 | 29 | Erzählerin: Frau mit Haarknoten und Brille, blaues Kleid, helles Schultertuch, hält ein Buch. | `Sprechblase (FIG in app.js)` |
| `img/anim/fig/erz-ruhe.webp` | Bildfolge 8 × 328×640 | 166 | Ruhebewegung im Stehen (atmen, Kopf neigt sich, einmal blinzeln), 8 Bilder, Schleife; wippt laut werkstatt/atmen zu stark; noch nicht im Spiel. | **unbenutzt** |

## Zuckerfee (`fee`)

Steht in keinem Raum als eigene Figur. Standbilder: 1, Bildfolgen: 1; unbenutzt: 1.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/fig/fee.webp` | Standbild 391×620 | 47 | Zuckerfee: Tänzerin in rosa Tutu mit Krönchen und Zauberstab auf Spitzenschuhen. | `app.js (Name im Code)` |
| `img/anim/fig/fee-ruhe.webp` | Bildfolge 8 × 400×640 | 271 | Ruhebewegung im Stehen (atmen, Kopf neigt sich, einmal blinzeln), 8 Bilder, Schleife; wippt laut werkstatt/atmen zu stark; noch nicht im Spiel. | **unbenutzt** |

## Mäusekönig (`koenig`)

Steht als Figur im Raum in: `kulissenlager`; Sprecher K (Sprechblasen). Standbilder: 1, Bildfolgen: 1; unbenutzt: 1.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/fig/koenig.webp` | Standbild 398×620 | 49 | Mäusekönig: aufrecht stehende graue Ratte mit Krone, grünem Rock und violettem Umhang, grinst. | `kulissenlager.orte[koenig].figur`, `Sprechblase (FIG in app.js)` |
| `img/anim/fig/koenig-ruhe.webp` | Bildfolge 8 × 408×640 | 305 | Ruhebewegung im Stehen (atmen, Kopf neigt sich, einmal blinzeln), 8 Bilder, Schleife; wippt laut werkstatt/atmen zu stark; noch nicht im Spiel. | **unbenutzt** |

## Maus (graue Maus) (`maus`)

Steht in keinem Raum als eigene Figur. Standbilder: 1, Bildfolgen: 0; unbenutzt: 0.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/fig/maus.webp` | Standbild 320×197 | 14 | Graue Maus (Platzhalter der älteren Reise), von der Seite. | `app.js` |

## Nussknacker (`nuss`)

Steht in keinem Raum als eigene Figur. Standbilder: 1, Bildfolgen: 1; unbenutzt: 1.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/fig/nuss.webp` | Standbild 194×620 | 30 | Nussknacker: hölzerner Soldat in roter Uniform mit hoher schwarzer Mütze und weißem Bart, von vorn. | `ansicht/notizbuch.js`, `ansicht/szene.js` |
| `img/anim/fig/nuss-ruhe.webp` | Bildfolge 8 × 328×640 | 189 | Ruhebewegung des Nussknackers: nickt steif und klappert mit dem Kiefer, 8 Bilder, Schleife; noch nicht im Spiel. | **unbenutzt** |

## Tschaikowski (`tsch`)

Steht als Figur im Raum in: `arbeitszimmer`, `foyer`, `probebuehne`; Sprecher T (Sprechblasen). Standbilder: 1, Bildfolgen: 1; unbenutzt: 1.

| Datei | Art, Maße | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `img/fig/tsch.webp` | Standbild 276×620 | 28 | Tschaikowski: älterer Herr mit weißem Bart in schwarzem Rock, Feder in der einen, Notenblatt in der anderen Hand. | `arbeitszimmer.orte[tsch].figur`, `foyer.orte[tsch_anfang].figur`, `probebuehne.orte[tsch_buehne].figur` (+1) |
| `img/anim/fig/tsch-ruhe.webp` | Bildfolge 8 × 328×640 | 157 | Ruhebewegung im Stehen (atmen, Kopf neigt sich, einmal blinzeln), 8 Bilder, Schleife; wippt laut werkstatt/atmen zu stark; noch nicht im Spiel. | **unbenutzt** (nur Werkstatt: `werkstatt/atmen/daten.js`) |
