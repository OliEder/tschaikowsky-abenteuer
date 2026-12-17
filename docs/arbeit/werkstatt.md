# Strang werkstatt

Mechaniken, die außerhalb des Spiels gebaut und erprobt werden (`werkstatt/**`, Regel 14 in `AGENTS.md`). Eigener Strang seit dem 17.12.2026 (Entscheidung des Auftraggebers), damit die Werkstatt neben der Arbeit an der Darstellung weitergehen kann. Arbeitsordner `.worktrees/werkstatt`, Branch `strang/werkstatt`, Port 8005.

## Stand
- Notenspiel (`werkstatt/takt/`): Noten mit echten Notenwerten, Einzählen, Tastatur, Wertung 0 bis 100, Längenbalken unter dem System (Commit 5d489eb aus `strang/ansicht`).
- Plakatstrecke (`werkstatt/plakat/`): ins Spiel übernommen.

## Nächster Schritt
Längenbalken in die Notenzeile (Skizze vom 17.12.2026, vom Auftraggeber bestätigt): Balken hinter der Note und über den Linien, so hoch wie der Zielkreis, wird beim Halten gleichmäßig kräftiger (30 bis 100 Prozent); die Note bleibt beim Halten im Zielkreis stehen; beim Loslassen fällt sie je nach Punkten herunter oder spritzt weg; Tamburin: Schüttler über, Schlag unter der Linie.

## Danach (Wünsche des Auftraggebers vom 17.12.2026, noch nicht gebaut)
1. Eine Uhr: Musik im selben `AudioContext` wie die eigenen Töne abspielen und dessen Uhr nehmen (heute Audio-Element mit geschätzter Zeit); langsame Fassungen vorab in der Klangwerkstatt erzeugen statt im Browser strecken.
2. Einmessen durch Mitzählen: Das Kind tippt das Einzählen mit, daraus wird die Verzögerung des Geräts bestimmt (nur gleichmäßige Tipper, begrenzt, je Gerät gespeichert).
3. Starttempo je Instrument nach Notendichte (die Triangel nicht im Schneckentempo), freie Wahl bleibt.
4. Tonhöhen-Stufen für die Flöte: richtige Tonhöhe drücken, Notenname erst sichtbar, später weg. Geeignete Stücke nach Zahl der verschiedenen Töne: Marsch 3, Walzer 4, Arabisch, Trepak, Zuckerfee, Chinesisch je 5; Rohrflöten 10 (ungeeignet).
5. Musikbattle gegen den Mäusekönig, Notenwerte aus der Klangwerkstatt, Klangfarben-Detektiv (zwei Fassungen).

## Blockiert durch
nichts

## Wünsche
keine
