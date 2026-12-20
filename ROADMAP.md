# Fahrplan

Richtung: Ein Adventure, in dem Kinder der 4. Klasse als Kind der Theaterschule durch das Sankt Petersburg von 1892 ziehen, Rätsel lösen und dabei die Musik des Nussknackers und die Orchesterinstrumente kennenlernen. Das Spiel läuft ohne Internet. Entwurf: `docs/superpowers/specs/2026-12-13-spielwelt-design.md`.

| Nr | Teil | Stand | Fertig, wenn |
|---|---|---|---|
| M1 | Spielwelt-Prototyp (Teil 1) | aktiv, in `main`; erster Test durch den Auftraggeber am 2026-12-14, die Rückmeldung verlangt eine Überarbeitung (`STATUS.md`, „Offen“) | `npm test`, `npm run pruefe:paket` und `npm run test:e2e` sind grün (Stand 2026-12-14). Der Prototyp (Markt bis erstes Notenblatt) wurde auf einem iPad ohne Internet gespielt. Zwei bis drei Kinder haben ihn ohne Hilfe durchgespielt. |
| M2 | Drehbuch (Teil 2) | Stufe 1 (Gerüst: Akte, Stationen, Menschen, Musik, Rätsel) im Entwurf `docs/superpowers/specs/2026-12-14-drehbuch-geruest.md`; Stufe 2 (alle Texte und Aufnahmen) offen, nach dem Test von Prototyp 2 mit Kindern | Raumplan aller Akte ist vom Auftraggeber freigegeben. Der Lösbarkeitstest ist grün. Die Stücke für das Konzert sind gewählt. |
| M3 | Figuren und Bilder (Teil 3) | läuft teilweise (Strang `medien`) | einheitlicher Stil, Hauptfigur und Petersburg-Kulissen für alle Räume aus M2 liegen vor und sind in `docs/medien.md` belegt |
| M4 | Wissensschicht (Teil 4) | offen | Fotos echter Instrumente mit Lizenz, i-Icons in den Räumen mit Instrumenten. Duell und Quiz fragen nur Wissen aus dem Spielpfad. |
| M5 | Finale mit Konzert | Idee | Konzert der Uraufführung mit ganzen Stücken, Musikpaket und Frage zum Laden |
| M6 | Aktualisieren in Teilen | bis 1.0 (erste Stufe seit 20.12.2026 gebaut: nur geänderte Dateien werden neu geladen) | stabile Lösung, mit der sich Änderungen gezielt auslösen lassen: je Art (Aufnahmen, Bilder), später je Akt oder Szene; beim Betreten einer Szene prüfen, ob es für sie Neues gibt, und bei Netz nachladen (`docs/entscheidungen.md`, 20.12.2026) |
| M8 | Christbaummarkt nach dem Beleg | später, Entscheidung vom 20.12.2026 | Die Marktszene rückt näher an das Belegte (`docs/entscheidungen.md`, „Christbaummarkt statt Weihnachtsmarkt, mit Beleg“): ein Wald aus Bäumen auf Holzkreuzen, Feuer, Sbiten-Verkäufer; Stände mit Mandeln und die Drehorgel sind bisher erzählerische Freiheit. Braucht neue Bilder und Texte |
| M7 | Verteilen im Schulnetz | Idee für 1.x oder 2.x, erst wenn die Geschichte ganz fertig ist | die Dateien so anbieten, dass sie sich innerhalb der Schule von Gerät zu Gerät verteilen (etwa über Torrent-Dateien) und die Internetleitung kaum belasten |

Aufgabenteilung für zwei oder mehr Sitzungen: `AGENTS.md`, Pläne in `docs/superpowers/plans/`, Stand je Strang in `docs/arbeit/`.
