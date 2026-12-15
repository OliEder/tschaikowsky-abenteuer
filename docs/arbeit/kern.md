# Strang kern

Stand (2026-12-15): Aufgaben K1 bis K16e und K18 sind erledigt. K1 bis K4 (Prototyp 1) und K5 bis K12d (Prototyp 2) sind in `main`, K14 bis K18 liegen auf `strang/kern` und warten auf die Zusammenführung (Integration Z, siehe „Wünsche“). Entwurf: `docs/superpowers/specs/2026-12-14-spielwelt-ueberarbeitung-design.md` und `docs/superpowers/specs/2026-12-15-akt1-ablauf-und-dramaturgie.md`. Pläne: `docs/superpowers/plans/2026-12-14-ueberarbeitung-02-kern.md` (K7 bis K13) und `docs/superpowers/plans/2026-12-15-foyer-und-nussknacker.md` (K14, K15). Meine Dateien: Tabelle in `AGENTS.md`.

`npm test`: 716 Tests, 715 grün, 1 `todo` (Summen-Dateien, wartet auf medien), Laufzeit etwa 4 bis 4,5 Sekunden. Suchlauf des Akt-1-Ausschnitts: 5378 Zustände, lösbar, keine Sackgasse, jeder Ort erreichbar.

## Erledigt
- **K5** Reaktionen mit Zustand (`reaktionen` als Objekte, `sonst`, `wissen`, `verweis`, `wenn`/`nicht`, `gelernt:`/`geklaert:`, `gelesen()`, Rätsel mit `klaert`).
- **K6** Gespräche (`gespraech` mit `start`, `knoten`, Antworten mit `braucht`, `nicht`, `setzt`, `gibt`, `weiter`/`ende`; `WELT.knoten`, `WELT.waehle`; Suchlauf durch Gespräche).
- **K7** Karte: Stationen, Wege, kürzester Weg (`karteWeg`), `reise`, `stationVon`, Ausgang `ziel:'karte'`.
- **K8** Suchlauf zählt nur Flaggen, die in einer Bedingung stehen (`wirksameFlaggen`), und nur das `erledigt` von Orten mit `gibt` oder `mit`.
- **K9** Hören-Orte (`gehoert:`, `kennt:`), Katalog (Melodien, Wissen, Fragen), `notizbuch`, `zaehle`.
- **K10** Pips Irrweg (`irre`) mit Geständnis beim nächsten Antippen.
- **K11** Rätselart `passt` mit Datenprüfung (nur gehörte und benannte Stücke, ein ähnliches dabei).
- **K12 bis K12d** Inhalt des Akt-1-Ausschnitts (Markt, Theater, Büro, Arbeitszimmer, Buchladen, Außenansichten), Noten der drei Melodien nach Tonhöhenanalyse und Partitur, Nachbesserungen nach zwei Prüfungen.
- **K14** Foyer als Verteiler, Ortsart `versteck` (sieben kleine Nussknacker mit Instrumenten, Zusatzwissen, Tipps), `nussknacker`, `KATALOG.instrumente`; K14b Nachbesserung.
- **K16a** Start im Foyer mit Anfangsszene (`eintritt`), Sichtbarkeit (`zeige`, `sichtbar`), Figuren im Raum (`figur`, `hoehe`), Leerklicks (`LEER`, `WELT.leer`), Stadtplan als Gabe (`hat_karte`).
- **K16b** Texte von Akt 1 in der Reihenfolge des Wissens (Test „Reihenfolge des Wissens“), Drehorgelspieler als Gesprächspartner (Sprecher D), Buchhändler (Sprecher B).
- **K16c** Hilfe kostet Aufwand: `zaehler.fortschritt` und `bekannt`, `hinweis(z,R,K,zufall,warte)` steigert nur nach neuer Handlung, sonst ein Satz aus `PIP_WARTE`; Pips dritte Stufen verweisen auf andere Orte und Menschen.
- **K16d** Hilfe blockiert nicht: Kombinationen mit `ohneAufwand:true` (die Hälften) und `WELT.neuesMoeglich(z,R)` (ist nichts Neues mehr möglich, steigert Pip trotzdem). `WELT.migriere(z)` für alte Stände. Merkflaggen `nicht:['gelernt:…']` an Gesprächsantworten durch `verweis` am Knoten ersetzt (ein Knoten-`verweis` braucht kein Rätsel mit `klaert`). Reihenfolge des Wissens prüft jetzt `Pip`, `Drehorgelspieler` (nur im Markt), die Anfangsszene Knoten für Knoten und `PIP_WARTE`.
- **K18** Anfang auf dem Markt, Zehn-Uhr-Tor und Anlaufstelle Tschaikowski (Entwurf 2026-12-15, Anfangsszene Punkt 2 und Abschnitt „Anlaufstelle“):
  Kombinationen dürfen eine `flagge` setzen (`kombinieren`, `pruefeKombi`, `pruefeVerweise`); die Hälften setzen `blatt_ganz`. Die Bürotür im Foyer braucht `zehn_uhr`,
  die der Fund am Marktstand setzt (Turmuhr). Das Klavier braucht `tsch_blatt1`, das Tschaikowski im Arbeitszimmer setzt, nachdem das Kind ihm das ganze Blatt gezeigt hat
  (Antwort „Ich habe etwas gefunden!“ in `hallo` und `wieder`, sichtbar mit `blatt_ganz` bis `tsch_blatt1`, Knoten `gefunden`). Anfangsszene: zuletzt auf dem Weihnachtsmarkt,
  Regel der Anlaufstelle im Knoten `karte`, Knoten `anfangen` entfällt (kürzester Weg weiter 7 Klicks). Die Frage nach dem Auftrag folgt jetzt auf Lebenslauf und Werke
  (höchstens vier Antworten je Knoten). `migriere`: alte Stände bekommen `zehn_uhr`, `gelernt:anfang`, bei ganzem Blatt oder gespieltem Klavier `blatt_ganz` und `tsch_blatt1`.
- **K16e** Texte nach der Dramaturgie-Prüfung (D1 bis D10, Pips Motiv in der Szene): Tipps ohne „Wand“, Tipps im Notizbuch mit Quelle, Hälften in jeder Reihenfolge stimmig, Anfangsszene ohne Durchlaufknoten `bitte`, vier bis fünf Leerklicks je Raum, neun raumneutrale Sätze für Pips Warten. Alle neuen Texte sind Entwürfe ohne Aufnahme (`fertig:false`).

## Kosten und Messwerte
- Zustände des Hauptlaufs: K12 rund 3100; jede Antwort mit `nicht:['gelernt:…']` verdoppelte ungefähr (mit `lebenslauf` rund 9800). K16a (Start im Foyer) 20010; mit zwei Antworten, die den Stadtplan geben, waren es 40019. K16b 40018 (Merkflagge `gelernt:tipp_gehilfe`). K16d 7326. K18 5378 (das Zehn-Uhr-Tor schließt Reihenfolgen aus; `zehn_uhr` hängt am Marktstand, `blatt_ganz` am Notenblatt, nur `tsch_blatt1` ist ein neues Bit). Grenze im Test: unter 25000 (`loesbar` bricht bei 50000 ab).
- Laufzeit `npm test`: K16c etwa 22,6 Sekunden, K16d und K16e etwa 4,5 Sekunden, K18 etwa 4 bis 4,5 Sekunden (der Hauptlauf allein etwa 1 Sekunde). Die Nebenläufe in `tests/raeume.test.js` rechnen auf `ohneGespraeche` (Anfangsszene und nur die Anlaufstelle Tschaikowskis; mit `false` ohne sie).
- Testzahlen: K16c 668 grün; K16d 689; K16e 699; K18 715 (je dazu 1 `todo`).
- Mutationen (Kopie im Scratchpad, Befehl wie `npm test`, vorher ein Kontrolllauf ohne Mutation): K16d 27 von 27 getötet (eine überlebte zuerst, „nie betretener Raum“; dafür kam der Test „auch der Startraum zählt als nie betreten“ dazu), K16e 19 von 19 getötet, K18 27 von 27 getötet.

## Nächster Schritt
1. **Akte 2 bis 4** nach dem Drehbuch-Gerüst (`docs/superpowers/specs/`), je Akt ein eigener Suchlauf mit eigenem Start und Ziel; vorher prüfen, dass jede neue Flagge wirklich in einer Bedingung stehen muss (sonst `verweis` am Knoten).
2. **K15 Hausplan:** Türen des Foyers (Probensaal, Bühne, Zuschauerraum) zu Ausgängen, sobald ihre Räume stehen; Hausplan als eigene `KARTE`-Instanz „haus“.
3. **Textstudio:** alle gesprochenen Texte in eine Textdatei `texte.js` (Schlüssel je Zeile), damit Auftraggeber und Sprecher sie ohne Code lesen und ändern können; `zeilenVon`, `texte` und die Aufnahmeprüfung lesen dann von dort.
4. **Instrumentensammlung und Reiter Orchester:** weitere Instrumente als Funde (Gespräch, Laden, Tür), Daten in `KATALOG.instrumente` (die Bilder liegen in `img/instrumente/`).
5. **Celesta-Aufgabe** (Hauptpfad Akt 3): Rätselart „zusammensetzen“ mit Teilen und Plätzen, dazu Rätselart „Die andere Hälfte“, verwehtes Blatt, Pools allgemeiner Antworten je Art.
6. Offene Frage an den Auftraggeber: Das Zahlenschloss ist eher zu leicht (Prüfung D11, nicht geändert).
7. Anlaufstelle für die späteren Blätter: je Blatt eine Flagge `tsch_blatt<n>`, eine Antwort „Ich habe etwas gefunden!“ mit eigener Bedingung (Fund des Blatts) und `nicht:['tsch_blatt<n>']`, ein Rätsel, das die Flagge braucht. Pro Knoten höchstens vier Antworten: `hallo` und `wieder` sind voll, weitere Fundantworten brauchen einen eigenen Startknoten oder einen Zwischenknoten.

## Blockiert durch
- **Sprecher B und D in `app.js` und `data.js`:** `FIG` (`app.js`) und `WHO` (`data.js`) kennen nur E, T, P, K. Buchhändler (B) und Drehorgelspieler (D) sprechen in `raeume.js`; ohne Eintrag fehlen Bild und Name in der Sprechblase. Gemeinsame Dateien, nur der Auftraggeber oder die Integration Z.
- **Summen-Dateien** `audio/mel/<id>-summen.mp3` (Strang medien); bis dahin steht der Test „Summen-Dateien existieren“ auf `todo`.
- **Aufnahmen:** Alle Texte von Akt 1 sind Entwürfe ohne Aufnahme. Erst wenn der Auftraggeber einen Raum auf `fertig:true` setzt, braucht jeder seiner Sätze (samt Leerklicks und `PIP_WARTE`) eine Aufnahme (`tests/vertonung.test.js`).

## Wünsche an andere Stränge
**Strang ansicht (A13), Schnittstellen aus `welt.js`:**
- Beim Laden eines Spielstands zuerst `z=WELT.migriere(z)` (gibt ein neues Objekt zurück, ändert den alten Stand nicht). Alte Stände außerhalb des Foyers ohne `pip_da` bekommen so Vorwissen und Stadtplan, sonst kämen sie nie aus ihrem Raum; seit K18 auch `zehn_uhr` und die Flaggen der Anlaufstelle (gleicher Aufruf, keine neue Schnittstelle).
- **K18, neue Flaggen (reine Daten, keine neue Schnittstelle):** `zehn_uhr` (Fund am Marktstand, öffnet die Bürotür im Foyer), `blatt_ganz` (gesetzt von `WELT.kombinieren` beim Zusammensetzen der Hälften), `tsch_blatt1` (Gespräch im Arbeitszimmer, öffnet das Klavier). Die Ansicht muss nichts davon lesen. Der Browser-Durchlauf (`tests/e2e/prototyp.spec.js`) braucht die neue Reihenfolge: Anfangsszene im Foyer, Stadtplan, Markt (Marktstand), zurück ins Foyer, Büro (Kalender, Schublade, Papierkorb), Hälften kombinieren, Arbeitszimmer, Tschaikowski „Ich habe etwas gefunden!“ und „Ich höre mich um!“, alle drei Melodien gehört (Drehorgel, Spieluhr, Musikdose), dann Klavier (passt: Blumenwalzer) und Notenpult. Die Bürotür im Foyer ist vor dem Marktstand gesperrt (Sperrgrund der Erzählerin).
- Beim Betreten eines Raums und nach dem Laden `WELT.eintritt(z,R)` aufrufen; liefert es eine Ort-id, diesen Ort sofort auslösen (im Foyer die Anfangsszene, solange `pip_da` fehlt).
- Orte nur zeigen, wenn `WELT.sichtbar(z,o)` gilt (Tschaikowski im Foyer verschwindet nach der Szene, die übrigen Orte des Foyers erscheinen erst danach). `pip_da` kommt erst mit der letzten Antwort der Szene; die Figur Tschaikowskis blendet die Ansicht aber schon aus, sobald das Gespräch den Knoten `stolpern` erreicht (er eilt davon, Pip erscheint).
- Figuren: Orte mit `figur:'<name>'` zeigen das Bild `img/fig/<name>.webp`, mit dem Fußpunkt `x,y` auf dem Boden, Höhe `hoehe` (falls gesetzt), antippbar wie ein Ort.
- Klick ohne Ort: `WELT.leer(z,LEER)` (`{art:'leerklick',lines}`), Pip spricht dort erst ab `pip_da`.
- Pip-Knopf: `WELT.hinweis(z,R,KOMBI,Math.random,PIP_WARTE)` genau einmal je Antippen. Ergebnis mit `wartet:true`: Pip stupst nur (keine höhere Stufe). Den Pip-Knopf erst zeigen, wenn `pip_da` gesetzt ist; den Notizbuch-Knopf erst mit `nb_da`; den Stadtplan (Kartenzugang) erst mit `hat_karte`.
- Stadtplan in der Leiste: Der Gegenstand `karte` kommt mit der Antwort „Kann ich Ihnen helfen?“ in die Tasche, also vor den Zeilen „Hier ist ein Stadtplan“. Die Datenstruktur kennt `gibt` nur an Antworten, nicht an Knoten. Die Ansicht zeigt den Stadtplan in der Leiste deshalb erst, wenn die Zeilen des Knotens `karte` gelesen sind.
- Notizbuch: Einträge mit `tipp:true` (aus `WELT.notizbuch`, Feld `tipp`) sichtbar als „Tipp“ kennzeichnen; ihr Text beginnt mit der Quelle („Der Drehorgelspieler hat erzählt: …“).
- Gesprächsknoten mit gelesenem Wissen liefern `wiederholt:true` und den kurzen `verweis` statt der vollen Zeilen; die Antworten bleiben gleich.
- Bestehend: Ergebnis von `ausloesen` bei Orten mit Zustand `{art, lines, reaktion, wissen, verweis}`; mit `wissen` nach der letzten Zeile `WELT.gelesen(z, wissen)` (bei Abbruch nicht). Gespräche: `WELT.knoten`, `WELT.waehle`, nach jeder Antwort speichern. Karte: `art:'karte'` (`von`), `WELT.karteWeg`, `WELT.reise`, `WELT.stationVon`. Hören: `art:'hoeren'` (`melodie`, `erstmals`, `lines`). Versteck: `art:'versteck'` (`lohn`, `wissen`, `wiederholt`), `WELT.nussknacker`. Nach jedem Antippen den Zustand `z` auswerten (`tasche`, `blaetter`, `erledigt`), nicht nur das Ergebnis.

**Strang medien:** Summen-Dateien `audio/mel/marsch-summen.mp3`, `walzer-summen.mp3`, `zuckerfee-summen.mp3`. Szenenbilder müssen zeigen, was die Tippstellen versprechen (Tür im Büro rechts, Papierkorb unten links, Notenpult am Klavier, Musikdose auf dem Regal im Buchladen). Aufnahmen der Texte erst nach Freigabe (`fertig:true`).

**Auftraggeber (Integration Z):** `strang/kern` mit `strang/ansicht` (A13) zusammenführen; Sprecher B (Buchhändler) und D (Drehorgelspieler) in `FIG` (`app.js`) und `WHO` (`data.js`) eintragen (Bilder `img/fig/buch.webp`, `img/fig/drehorgel.webp`); `?v=` von `welt.js` und `raeume.js` in `index.html` hochzählen; `npm run paket` (`paket.json` und `sw.js` nicht von Hand mischen); danach `npm run pruefe:paket` und `npm run test:e2e`.

## Notizen
- Neue Texte bleiben ungesprochen, solange der Raum `fertig:false` hat. Hinweise (`hinweise`) haben genau drei Stufen.
- `loesbar(R,K,start,ziel,{karte,max})` bricht über `max` Zuständen mit einem Fehler ab. Große Welten je Akt mit eigenem Start und Ziel prüfen, zuerst `pruefen`, dann `loesbar`.
- Zustandszahl klein halten: Merkflaggen (`nicht:['gelernt:…']`) an Antworten vermeiden, stattdessen `verweis` am Knoten. Jede Antwort mit `gibt` zählt im Suchlauf eigens; den Stadtplan gibt genau eine Antwort.
- Pip gibt Hinweise in der Reihenfolge der `orte` eines Raums. Hinweise so schreiben, dass sie zum Zeitpunkt ihrer Anzeige stimmen. Stufe 3 verweist auf einen anderen Ort oder Menschen, nie auf die Lösung.
- Reaktionen mit Zustand: Ein Ort zählt dazu, wenn er `sonst` hat oder Reaktionen als Objekte (`WELT.zustand`). Verweise an Reaktionen zählen im ganzen Spiel (`VERWEIS_IMMER`, `VERWEIS_CHANCE` oben in `welt.js`) und brauchen ein Rätsel mit `klaert`; Verweise an Gesprächsknoten nicht.
- Gespräche: Der Ort liefert nur den Startknoten, die Ansicht hält den Stand des Gesprächs. Ein `gibt` einer Antwort kommt je Antwort nur einmal in die Tasche. Sprecherkürzel in `ZEILE` (`pruefung.js`): E, T, P, K, B, D.
- `ANFANG`, `TOR` und `BLATT1` (oben in `welt.js`, nicht ausgegeben) nennen für `migriere` Raum, Flaggen, Wissen und Gabe der Anfangsszene, den Fund des Zehn-Uhr-Tors und die Flaggen des ersten Blatts; `tests/raeume.test.js` prüft sie gegen den Inhalt. Ändert sich der Inhalt, beides nachziehen. Jede Regel in `migriere` erkennt einen alten Stand an einem Zustand, den die heutigen Regeln nicht erzeugen (zum Beispiel Notenblatt ohne `blatt_ganz`), damit ein neuer Stand beim Laden nichts umgeht.
- Mutationsläufe mit genau dem Befehl aus `package.json` (`node tests/check.js && node --test "tests/*.test.js"`) und einem Kontrolllauf ohne Mutation: `node --test tests/` scheitert in dieser Node-Version an sich und zählte jede Mutation als getötet.
- Die Spieleliste `SPIELE` in `pruefung.js` wird gegen `GAMES` in `app.js` getestet. `art` fehlt mit Absicht.
