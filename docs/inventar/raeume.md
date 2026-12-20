# Räume

Erzeugt von `tools/inventar.js` (`npm run doku`), nicht von Hand ändern. Sätze zu den Bildern und Aufnahmen: `docs/inventar/beschreibungen.json`.

24 Räume der Spielwelt (`raeume/<id>.js`), nach Akt und Reihenfolge der Daten. „Szenenbild(er)“: Grundbild und Zustände aus den Daten (Bedingungen: `szenen.md`, Spalte „Benutzt in“). „Orte“: Tippstellen im Raum. Rätselarten: `werkstatt.md`. `fertig`: Raum ist von der Vertonung freigegeben (`fertig:true` setzt nur der Auftraggeber).

| Raum | Titel | Akt | Szenenbild(er) | Figuren | Orte | Rätsel | fertig |
|---|---|---|---|---|---|---|---|
| `markt` | Christbaummarkt | 1 | `markt.jpg` | - | 7 | 0 | nein |
| `buero` | Theaterbüro | 1 | `buero.jpg` | - | 8 | 1 (code 1) | nein |
| `arbeitszimmer` | Tschaikowskis Arbeitszimmer | 1 | `arbeitszimmer.jpg` | `tsch` | 14 | 9 (benennen 8, reihenfolge 1) | nein |
| `buchladen` | Buchladen | 1 | `buchladen.jpg` | `buch` | 6 | 1 (reihenfolge 1) | nein |
| `foyer` | Foyer des Theaters | 1 | `foyer.jpg` | `tsch` | 9 | 0 | nein |
| `theater_aussen` | Vor dem Mariinski-Theater | 1 | `aussen-theater.jpg`, `aussen-theater-ohne-plakat.jpg`, `aussen-theater-plakat-lose.jpg` | - | 6 | 0 | nein |
| `plakatwand` | An der Plakattafel | 1 | `plakatwand.jpg`, `plakatwand-leer.jpg` | - | 3 | 1 (choice 1) | nein |
| `buchladen_aussen` | Vor dem Buchladen | 1 | `aussen-buchladen.jpg` | - | 4 | 0 | nein |
| `ballettsaal` | Ballettsaal | 2 | `ballettsaal.jpg` | `iwanow`, `kolja`, `kolja-bank`, `korrepetitor`, `schiffsjunge`, `sonja`, `teetochter`, `warja`, `wirtssohn` | 17 | 3 (klaenge 2, zuordnen 1) | nein |
| `zuschauerraum` | Zuschauerraum | 2 | `zuschauerraum.jpg`, `zuschauerraum-probe.jpg` | - | 8 | 1 (klaenge 1) | nein |
| `orchestergraben` | Orchestergraben | 2 | `orchestergraben.jpg`, `orchestergraben-probe.jpg` | `dirigent` | 15 | 4 (dirigieren 1, zuordnen 3) | nein |
| `suesswaren_aussen` | Vor dem Süßwarengeschäft | 2 | `aussen-suesswaren.jpg` | - | 4 | 0 | nein |
| `suesswaren` | Süßwarenladen | 2 | `suesswaren.jpg` | `haendlerin` | 6 | 2 (choice 1, reihenfolge 1) | nein |
| `buehnenbau_aussen` | Vor der Werkstatt des Bühnenbauers | 2 | `aussen-buehnenbau.jpg` | - | 4 | 0 | nein |
| `buehnenbau` | Werkstatt des Bühnenbauers | 2 | `buehnenbau.jpg` | `buehnenbauer`, `buehnenbauer-bass` | 7 | 2 (reihenfolge 1, zuordnen 1) | nein |
| `kaffeehaus_aussen` | Vor dem Kaffeehaus | 3 | `aussen-kaffeehaus.jpg` | - | 5 | 0 | nein |
| `kaffeehaus` | Kaffeehaus „Zur Silbernen Kanne“ | 3 | `kaffeehaus.jpg` | `musiker`, `wirt`, `wirtssohn` | 9 | 1 (klaenge 1) | nein |
| `teestube` | Teestube | 3 | `teestube.jpg` | `teedame`, `teetochter` | 7 | 1 (klaenge 1) | nein |
| `hafen` | Hafen | 3 | `aussen-hafen.jpg` | `hafenarbeiter`, `matrose`, `schiffsjunge` | 8 | 1 (choice 1) | nein |
| `instrumentenbauer_aussen` | Vor der Werkstatt des Instrumentenbauers | 3 | `aussen-instrumentenbauer.jpg` | - | 4 | 0 | nein |
| `instrumentenbauer` | Werkstatt des Instrumentenbauers | 3 | `instrumentenbauer.jpg` | `instrumentenbauer` | 9 | 2 (reihenfolge 1, zuordnen 1) | nein |
| `loge` | Loge | 4 | `loge.jpg` | - | 11 | 0 | nein |
| `probebuehne` | Probebühne | 4 | `probebuehne.jpg` | `tsch` | 10 | 3 (choice 1, reihenfolge 1, zuordnen 1) | nein |
| `kulissenlager` | Kulissenlager unter der Bühne | 4 | `kulissenlager.jpg`, `kulissenlager-koenig.jpg` | `koenig` | 13 | 9 (choice 2, klaenge 4, reihenfolge 1, zuordnen 2) | nein |
