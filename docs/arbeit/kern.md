# Strang kern

Stand: Aufgaben K1 bis K4 sind erledigt. Regeln (`welt.js`), Datenprüfung mit Lösbarkeits-Suchlauf (`pruefung.js`) und der Prototyp-Inhalt (`raeume.js`, drei Räume) liegen vor. 130 Tests sind grün. Der Prototyp ist lösbar (53 Zustände, keine Sackgasse, jeder Ort erreichbar).
Plan: `docs/superpowers/plans/2026-12-13-spielwelt-02-kern.md`. Meine Dateien: Tabelle in `AGENTS.md`.

## Nächster Schritt
Zusammengeführt in `main` (2026-12-14). Nichts Neues an Regeln oder Inhalt anfangen, bis der Auftraggeber den Entwurf nach dem ersten Test überarbeitet hat (Rückmeldung in `STATUS.md`, „Offen“): Sie berührt Rätsel, Hinweise, Gespräche und die Struktur der Räume und damit `welt.js`, `raeume.js` und `pruefung.js`. Danach beginnt das Drehbuch (M2 in `ROADMAP.md`), jeder Raum mit `fertig:false`, bis der Auftraggeber freigibt. Vor jeder Änderung der Inhalte `npm test` laufen lassen: `pruefen` und `loesbar` prüfen die Daten.

## Blockiert durch
Nichts.

## Wünsche an andere Stränge
Strang ansicht: Nach jedem Antippen nicht nur das Ergebnis von `ausloesen` auswerten, sondern den Zustand `z` (`tasche`, `blaetter`, `erledigt`). Notenblätter und Geschenke an Ausgängen stehen nur dort.
Strang medien: Das Szenenbild muss zeigen, was die Tippstellen versprechen: eine Tür im Theaterbüro (`buero.tuer`, rechts), einen Papierkorb (`buero.papierkorb`, unten links), ein Notenpult am Klavier (`arbeitszimmer.notenpult`) und einen Wegweiser zum Theater (`markt.zum_theater`).

## Notizen
- Neue Texte bleiben ungesprochen, solange der Raum `fertig:false` hat. Hinweise (`hinweise`) haben genau drei Stufen.
- `loesbar(R,K,start,ziel,max=50000)` bricht bei zu großen Welten mit einem Fehler ab. Große Welten je Akt mit eigenem Start und Ziel prüfen, zuerst `pruefen`, dann `loesbar`.
- Pip gibt Hinweise in der Reihenfolge der `orte` eines Raums. Orte so anordnen, wie man sie braucht, und Hinweise so schreiben, dass sie zum Zeitpunkt ihrer Anzeige stimmen.
- Die Spieleliste `SPIELE` in `pruefung.js` wird gegen `GAMES` in `app.js` getestet. `art` fehlt mit Absicht, die Spielwelt startet es nicht.
