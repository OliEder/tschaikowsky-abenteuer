# Strang ansicht

Stand: Aufgaben A1 bis A4 sind erledigt. Lauf-Geometrie, Darstellung (Raum, Figur mit Pip, Leiste, Karte, Hinweise, Rätsel mit Weg zurück in den Raum) und Browser-Tests liegen vor. 8 Unit-Tests der Geometrie und 37 Browser-Tests sind grün. Die Darstellung wurde in Chromium bei 1000×560, 667×375 und 568×320 geprüft. Safari und ein echtes iPad sind noch nicht geprüft.
Plan: `docs/superpowers/plans/2026-12-13-spielwelt-03-ansicht.md`. Meine Dateien: Tabelle in `AGENTS.md`.

## Nächster Schritt
Zusammengeführt in `main` (2026-12-14), der Auftraggeber hat den Prototyp einmal selbst gespielt. Auf die Überarbeitung des Entwurfs warten (Rückmeldung in `STATUS.md`, „Offen“): Sie bringt vermutlich Gespräche mit Auswahl, ein Notenblatt zum Ansehen und Summen, eine Wahl des Spielers am Anfang und weniger Hilfstexte in die Darstellung. Danach der Test mit Kindern (M1 in `ROADMAP.md`).

## Blockiert durch
Nichts.

## Wünsche an andere Stränge
Strang medien: endgültige Hauptfigur als Bild in zwei Blickrichtungen (heute Platzhalter `img/held.svg`), nach dem ersten Test im Anime-Stil und in zwei Ausführungen zur Wahl, eine gezeichnete Karte statt der Platzhalterkarte und Szenenbilder, die zeigen, was die Tippstellen versprechen (Tür im Theaterbüro, Papierkorb, Notenpult).

## Notizen
- Die Figur ist ein Platzhalter, die Karte eine einfache SVG-Zeichnung. "Reduzierte Bewegung" lässt die Figur zum Ziel springen.
- Der Spielstand der Welt liegt in `P.welt` (`localStorage` `nuss-v2`) und wird beim Laden voll geprüft. Ein unbrauchbarer Stand lässt das Spiel neu beginnen, unbekannte Gegenstände werden entfernt.
- Bekannt und bewusst offen: Ein Ausgang mit `gibt` oder `blatt` meldet den Gegenstand nicht (kein Inhalt nutzt das). Die Sterne eines Rätsels lassen sich über ← nach "Richtig!" doppelt zählen, wie in den Kapiteln (`solved()` in `app.js`).
