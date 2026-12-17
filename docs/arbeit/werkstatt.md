# Strang werkstatt

Mechaniken, die außerhalb des Spiels gebaut und erprobt werden (`werkstatt/**`, Regel 14 in `AGENTS.md`). Eigener Strang seit dem 17.12.2026 (Entscheidung des Auftraggebers), damit die Werkstatt neben der Arbeit an der Darstellung weitergehen kann. Arbeitsordner `.worktrees/werkstatt`, Branch `strang/werkstatt`, Port 8005.

## Stand
- Notenspiel (`werkstatt/takt/`): Noten mit echten Notenwerten, Einzählen, Tastatur, Wertung 0 bis 100. Längenbalken seit dem 17.12.2026 in der Notenzeile (Skizze Fassung A): hinter der Note, über den Linien (dünn nachgezogen), so hoch wie der Zielkreis, 30 Prozent Deckkraft, beim Halten gleichmäßig bis 100 Prozent; gehaltene Note bleibt im Kreis stehen (Balken wird kürzer), beim Loslassen ab 90 Punkten kräftig spritzen, ab 50 klein spritzen, darunter herunterfallen (kurze Noten stehen 160 ms). Tamburin: Rasseln (erster Knopf) über, Schlagen unter der Linie, zwei kleinere Zielkreise in Knopffarbe. Reine Funktionen `balkenDeckkraft`, `balkenRest`, `knopfLage`, `abgangArt` mit Tests. Ungeprüft: echtes Gerät, Spielgefühl.
- Plakatstrecke (`werkstatt/plakat/`): ins Spiel übernommen.

## Nächster Schritt
Eine Uhr (Nummer 1 unten): Musik im selben `AudioContext` abspielen und dessen Uhr nehmen.

## Danach (Wünsche des Auftraggebers vom 17.12.2026, noch nicht gebaut)
1. Eine Uhr: Musik im selben `AudioContext` wie die eigenen Töne abspielen und dessen Uhr nehmen (heute Audio-Element mit geschätzter Zeit); langsame Fassungen vorab in der Klangwerkstatt erzeugen statt im Browser strecken.
2. Einmessen durch Mitzählen: Das Kind tippt das Einzählen mit, daraus wird die Verzögerung des Geräts bestimmt (nur gleichmäßige Tipper, begrenzt, je Gerät gespeichert).
3. Starttempo je Instrument nach Notendichte (die Triangel nicht im Schneckentempo), freie Wahl bleibt.
4. Tonhöhen-Stufen für die Flöte: richtige Tonhöhe drücken, Notenname erst sichtbar, später weg. Geeignete Stücke nach Zahl der verschiedenen Töne: Marsch 3, Walzer 4, Arabisch, Trepak, Zuckerfee, Chinesisch je 5; Rohrflöten 10 (ungeeignet).
5. Musikbattle gegen den Mäusekönig, Notenwerte aus der Klangwerkstatt, Klangfarben-Detektiv (zwei Fassungen).

## Rückmeldungen des Auftraggebers vom 17.12.2026 nach dem Umbau der Balken
- Die Balken in der Notenzeile bleiben vorerst so (Überlappen der Enden bei dichten Vierteln, Rasseln oben und Schlagen unten, Note bleibt bis zum Loslassen stehen). **Kurz vor dem Erzeugen der Sprachaufnahmen** wird entschieden, ob noch einmal umgestellt wird (auch: Schlag als gewöhnliche Note oder als Kreuz; Pip erklärt das Tamburin nach dem ersten Spielen, `docs/entscheidungen.md`).
- **Länger spielen:** Die Runde bricht ab, wenn man gerade im Fluss ist. Heute: 8 Takte voreingestellt, 16 wählbar; die Aufnahmen sind kurz (Marsch 16 Takte, Walzer 27). Gewünscht ist, weiterspielen zu können. Wege: Voreinstellung auf die ganze Aufnahme; nahtlos im Kreis weiterspielen, solange man will (wie beim alten Mittippen), mit Wertung je Durchgang; längere Aufnahmen aus der Klangwerkstatt.

## Bestandsaufnahme der Einzeltöne (18.12.2026, Schritt 0)
Quelle: `audio/spiel/index.json` (je Ton `midi`, `datei`, optional `vorlauf_ms`), im Spiel `toeneFuer`, `tonWaehlen` (schiebt in Oktaven in den Umfang, dann nächster vorhandener Ton), `SPIEL` (geladener Index). Töne liegen chromatisch, jeder Halbton.

| Instrument | Umfang (MIDI) | Töne |
|---|---|---|
| Flöte | 67 (g4) bis 96 (c7) | 30 |
| Klavier | 48 (c3) bis 84 (c6) | 37 |
| Harfe | 55 (g3) bis 96 (c7) | 42 |
| Celesta, Glockenspiel | 72 (c5) bis 96 (c7) | je 25 |
| Kontrabass (gestrichen, gezupft) | 28 (e1) bis 60 (c4) | je 33 |
| Triangel | ohne Tonhöhe | `offen`, `gedaempft` |
| Tamburin | ohne Tonhöhe | `schlag`, `schuettler` |

Tonhöhen der Melodien (`KATALOG.melodien`, tiefster bis höchster Ton) und wer sie ohne Umstimmen und ohne Oktavsprung spielen kann:

| Stück | Umfang (MIDI) | Flöte | Klavier | Harfe | Celesta/Glockenspiel |
|---|---|---|---|---|---|
| Marsch | 74 bis 78 | ja | ja | ja | ja |
| Walzer | 69 bis 79 | ja | ja | ja | nein (a4 fehlt, 3 Halbtöne) |
| Zuckerfee | 74 bis 79 | ja | ja | ja | ja |
| Trepak | 72 bis 79 | ja | ja | ja | ja |
| Ouvertüre, Chinesisch | 70 bis 82 | ja | ja | ja | nein (2 Halbtöne) |
| Arabisch, Spanisch | 67 bis 79 | ja | ja | ja | nein (5 Halbtöne) |
| Schneeflocken | 64 bis 79 | nein, e4 fehlt (3 Halbtöne) | ja | ja | nein |
| Rohrflöten | 61 bis 79 | nein, c#4 fehlt (6 Halbtöne) | ja | ja | nein |

Folgerung: Für Marsch und Walzer reichen die Flötentöne ohne Lücke. Für Triangel und Tamburin (Begleitmelodie aus Einzeltönen) nimmt das Spiel das Klavier: es deckt alle zehn Melodien vollständig ab. Umstimmen ist nicht nötig; wo ein Ton unter dem Umfang liegt (Flöte bei Schneeflocken und Rohrflöten), springt `tonWaehlen` eine Oktave hoch. Es fehlen keine Klangdateien für die Prototypen. Wünsche an die Klangwerkstatt: Flöte ab d4 abwärts ergänzen (Rohrflöten, Schneeflocken), tiefere Celesta- und Glockenspieltöne (a4 und tiefer).

## Blockiert durch
nichts

## Wünsche
keine
