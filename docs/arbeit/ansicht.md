# Strang ansicht

Stand: Aufgaben A1 bis A4 sind erledigt. Lauf-Geometrie, Darstellung (Raum, Figur mit Pip, Leiste, Karte, Hinweise, Rätsel mit Weg zurück in den Raum) und Browser-Tests liegen vor. 8 Unit-Tests der Geometrie und 37 Browser-Tests sind grün. Die Darstellung wurde in Chromium bei 1000×560, 667×375 und 568×320 geprüft. Safari und ein echtes iPad sind noch nicht geprüft.
Plan: `docs/superpowers/plans/2026-12-13-spielwelt-03-ansicht.md`. Meine Dateien: Tabelle in `AGENTS.md`.

## Nächster Schritt
Warten auf die Zusammenführung durch den Auftraggeber und den Test mit Kindern (M1 in `ROADMAP.md`). Danach Rückmeldungen der Kinder einarbeiten.

## Blockiert durch
Nichts.

## Wünsche an andere Stränge
Strang medien: endgültige Hauptfigur als Bild in zwei Blickrichtungen (heute Platzhalter `img/held.svg`), eine gezeichnete Karte statt der Platzhalterkarte und Szenenbilder, die zeigen, was die Tippstellen versprechen (Tür im Theaterbüro, Papierkorb, Notenpult).
Auftraggeber: Beim Zusammenführen die `?v=`-Zahlen in `index.html` hochzählen (`ansicht.js`, `welt.css`) und `npm run paket` ausführen.

## Notizen
- Die Figur ist ein Platzhalter, die Karte eine einfache SVG-Zeichnung. "Reduzierte Bewegung" lässt die Figur zum Ziel springen.
- Der Spielstand der Welt liegt in `P.welt` (`localStorage` `nuss-v2`) und wird beim Laden voll geprüft. Ein unbrauchbarer Stand lässt das Spiel neu beginnen, unbekannte Gegenstände werden entfernt.
- Bekannt und bewusst offen: Ein Ausgang mit `gibt` oder `blatt` meldet den Gegenstand nicht (kein Inhalt nutzt das). Die Sterne eines Rätsels lassen sich über ← nach "Richtig!" doppelt zählen, wie in den Kapiteln (`solved()` in `app.js`).
