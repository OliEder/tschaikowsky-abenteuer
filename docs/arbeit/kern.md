# Strang kern

Stand: Aufgaben K1 bis K4 sind erledigt (Prototyp, in `main`). Dazu aus dem Entwurf der Überarbeitung (`docs/superpowers/specs/2026-12-14-spielwelt-ueberarbeitung-design.md`):
- **K5 erledigt:** Reaktionen mit Zustand in `welt.js` (`reaktionen` als Objekte, `sonst`, `wissen`, `verweis`, `wenn`/`nicht`, Flaggen `gelernt:` und `geklaert:`, `gelesen()`, Rätsel mit `klaert`), Prüfung dafür in `pruefung.js`, Suchlauf liest Wissen als gelesen. 
- **K6 erledigt:** Gespräche. Ort-Art `gespraech` mit `start`, `knoten` und Antworten (`braucht`, `nicht`, `setzt`, `gibt`, `weiter` oder `ende`), `WELT.knoten` und `WELT.waehle`, Prüfung (höchstens zwei Zeilen am Stück, ein bis vier Antworten, immer eine Antwort ohne Bedingung, jeder Knoten erreichbar) und ein Suchlauf, der das Gespräch als Folge von Zuständen durchläuft. 233 Unit-Tests und 39 Browser-Tests sind grün.
Plan: `docs/superpowers/plans/2026-12-13-spielwelt-02-kern.md` (nur für K1 bis K4). Für die Überarbeitung gibt es noch keinen Plan, die Aufgaben stehen hier unter „Nächster Schritt“. Meine Dateien: Tabelle in `AGENTS.md`.

## Nächster Schritt
Der Entwurf der Überarbeitung ist vom Auftraggeber bestätigt (Branch `design/ueberarbeitung`, in diesem Strang eingemischt). Reihenfolge der weiteren Aufgaben, jeweils Test zuerst:
1. **K7 Karte:** Stationen mit Wegen, kürzester Weg, Ausgang `darstellung:'karte'` ohne festes Ziel, Regel „jeder Fortschritt öffnet ein Nebenziel“.
2. **K8 Katalog und Hören:** Katalog der Melodien (Noten als Daten, Hälften, ähnliche Stücke), Hören-Ort (`gehoert:`, `kennt:`), Notizbuch-Einträge und offene Fragen abgeleitet aus Flaggen, Prüfung „Rätsel nur mit gehörten und benannten Stücken“.
3. **K9 Hinweise und Pip:** Stufen laut denken, Richtung, Ort; `irre`-Hinweise mit den Leitplanken aus dem Entwurf.
4. **Pools je Art:** allgemeine Antworten für Orte ohne eigenes `sonst` (kleine gemeinsame Pools).
5. **K10 Rätselarten:** „Welches Stück passt?“, „Die andere Hälfte“, „zusammensetzen“ (Celesta), verwehtes Blatt, Maß „mindestens zwei weiterführende Schritte“ im Suchlauf.
Danach beginnt das Drehbuch (M2 in `ROADMAP.md`), jeder Raum mit `fertig:false`, bis der Auftraggeber freigibt. Vor jeder Änderung der Inhalte `npm test` laufen lassen: `pruefen` und `loesbar` prüfen die Daten.

## Blockiert durch
Nichts.

## Wünsche an andere Stränge
Strang ansicht: Nach jedem Antippen nicht nur das Ergebnis von `ausloesen` auswerten, sondern den Zustand `z` (`tasche`, `blaetter`, `erledigt`). Notenblätter und Geschenke an Ausgängen stehen nur dort.
Strang ansicht (neu, K5): Das Ergebnis von `ausloesen` bei Orten mit Zustand hat `{art, lines, reaktion, wissen, verweis}` (`art` ist `ansehen` oder `figur`). Hat es `wissen`, ruft die Ansicht `WELT.gelesen(z, wissen)` auf, sobald die letzte Zeile gelesen ist (bei Abbruch nicht). Dabei erscheint der Notizbuch-Eintrag. Der fünfte Parameter `zufall` von `ausloesen` ist nur für Tests. Der Spielstand hat jetzt `gesehen` und `zaehler`; alte Stände ohne sie laden weiter.
Strang ansicht (neu, K6): Bei `art:'gespraech'` liefert `ausloesen` `{art, ort, knoten}`. Die Ansicht merkt sich den Knoten, zeigt `WELT.knoten(z,R,ort,knoten)` (`lines`, `optionen` mit `i` und `text`, `wissen`, `wiederholt`), ruft nach der letzten Zeile `WELT.gelesen(z, wissen)` auf und wendet die Wahl mit `WELT.waehle(z,R,ort,knoten,i)` an (`{ok, weiter, ende}`). Die Zeile des Kindes (`text`) erscheint nur als Text. Das Gespräch kann man jederzeit schließen. Der Spielstand muss nach jeder Antwort gespeichert werden.
Auftraggeber: Beim Zusammenführen die `?v=` von `welt.js` in `index.html` hochzählen und `npm run paket` ausführen (`paket.json` und `sw.js` nicht von Hand mischen).
Strang medien: Das Szenenbild muss zeigen, was die Tippstellen versprechen: eine Tür im Theaterbüro (`buero.tuer`, rechts), einen Papierkorb (`buero.papierkorb`, unten links), ein Notenpult am Klavier (`arbeitszimmer.notenpult`) und einen Wegweiser zum Theater (`markt.zum_theater`).

## Notizen
- Neue Texte bleiben ungesprochen, solange der Raum `fertig:false` hat. Hinweise (`hinweise`) haben genau drei Stufen.
- `loesbar(R,K,start,ziel,max=50000)` bricht bei zu großen Welten mit einem Fehler ab. Große Welten je Akt mit eigenem Start und Ziel prüfen, zuerst `pruefen`, dann `loesbar`.
- Pip gibt Hinweise in der Reihenfolge der `orte` eines Raums. Orte so anordnen, wie man sie braucht, und Hinweise so schreiben, dass sie zum Zeitpunkt ihrer Anzeige stimmen.
- Reaktionen mit Zustand: Ein Ort zählt dazu, wenn er `sonst` hat oder Reaktionen als Objekte (`WELT.zustand`). Reaktionen als Listen von Listen (Figur) laufen unverändert reihum. Verweise zählen im ganzen Spiel (`zaehler.verweise`, die ersten drei immer, danach bei `zufall()<0.5`); `VERWEIS_IMMER` und `VERWEIS_CHANCE` stehen oben in `welt.js`. Ein `verweis` braucht ein Rätsel mit `klaert` für dasselbe Wissen, sonst meldet `pruefen` es.
- Gespräche: Der Ort liefert nur den Startknoten, die Ansicht hält den Stand des Gesprächs. Ein `gibt` einer Antwort kommt je Antwort nur einmal in die Tasche (`erledigt` mit `WELT.keyAntwort`), der Suchlauf zählt es dafür zum Zustand. Die Sprecherkürzel in `ZEILE` (`pruefung.js`) sind E, T, P, K. Für Nebenfiguren (Buchhändler, Instrumentenbauer) muss das Kürzel dort erweitert werden, sobald die erste vorkommt, und `tests/vertonung.test.js` beachten.
- Die Spieleliste `SPIELE` in `pruefung.js` wird gegen `GAMES` in `app.js` getestet. `art` fehlt mit Absicht, die Spielwelt startet es nicht.
