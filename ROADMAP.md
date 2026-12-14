# Fahrplan

Richtung: Ein Adventure, in dem Kinder der 4. Klasse als Kind der Theaterschule durch das Sankt Petersburg von 1892 ziehen, Rätsel lösen und dabei die Musik des Nussknackers und die Orchesterinstrumente kennenlernen. Das Spiel läuft ohne Internet. Entwurf: `docs/superpowers/specs/2026-12-13-spielwelt-design.md`.

| Nr | Teil | Stand | Fertig, wenn |
|---|---|---|---|
| M1 | Spielwelt-Prototyp (Teil 1) | aktiv, in `main`; erster Test durch den Auftraggeber am 2026-12-14, die Rückmeldung verlangt eine Überarbeitung (`STATUS.md`, „Offen“) | `npm test`, `npm run pruefe:paket` und `npm run test:e2e` sind grün (Stand 2026-12-14). Der Prototyp (Markt bis erstes Notenblatt) wurde auf einem iPad ohne Internet gespielt. Zwei bis drei Kinder haben ihn ohne Hilfe durchgespielt. |
| M2 | Drehbuch (Teil 2) | Stufe 1 (Gerüst: Akte, Stationen, Menschen, Musik, Rätsel) im Entwurf `docs/superpowers/specs/2026-12-14-drehbuch-geruest.md`; Stufe 2 (alle Texte und Aufnahmen) offen, nach dem Test von Prototyp 2 mit Kindern | Raumplan aller Akte ist vom Auftraggeber freigegeben. Der Lösbarkeitstest ist grün. Die Stücke für das Konzert sind gewählt. |
| M3 | Figuren und Bilder (Teil 3) | läuft teilweise (Strang `medien`) | einheitlicher Stil, Hauptfigur und Petersburg-Kulissen für alle Räume aus M2 liegen vor und sind in `docs/medien.md` belegt |
| M4 | Wissensschicht (Teil 4) | offen | Fotos echter Instrumente mit Lizenz, i-Icons in den Räumen mit Instrumenten. Duell und Quiz fragen nur Wissen aus dem Spielpfad. |
| M5 | Finale mit Konzert | Idee | Konzert der Uraufführung mit ganzen Stücken, Musikpaket und Frage zum Laden |

Aufgabenteilung für zwei oder mehr Sitzungen: `AGENTS.md`, Pläne in `docs/superpowers/plans/`, Stand je Strang in `docs/arbeit/`.
