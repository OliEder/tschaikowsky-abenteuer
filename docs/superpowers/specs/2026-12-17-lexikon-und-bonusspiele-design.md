# Nussknacker-Lexikon und Bonusspiele

Stand: 17.12.2026. Entschieden vom Auftraggeber im Gespräch am 17.12.2026. Noch nicht gebaut; Reihenfolge: nach der Veröffentlichung von Akt 3.

## Ziel
1. Wer tiefer eintauchen will, findet zu jedem echten Schauplatz, jeder echten Person und jedem Instrument des Spiels ein echtes Bild, zwei, drei Sätze und einen Verweis zum Weiterlesen, ohne selbst suchen zu müssen.
2. Das Lexikon trennt sichtbar, was belegt ist und was für die Geschichte erfunden wurde (Entscheidung vom 17.12.2026, „belegt und erfunden trennen“).
3. Das Lexikon ist eine Errungenschaft: Es füllt sich beim Spielen.
4. Lehrkräfte und Eltern finden das ganze Lexikon auch im Repository, ohne das Spiel zu öffnen, und diese Fassung ist nachweislich dieselbe wie im Spiel.
5. Gefundene Nussknacker geben Bonusspiele frei.

## Lexikon

### Eine Quelle
Alle Einträge stehen in einer Datei `lexikon.js` (Daten, kein Code der Darstellung). Daraus entstehen:
- das Lexikon im Spiel (Darstellung liest `lexikon.js`),
- `docs/lexikon.md` und `docs/lexikon.html` (Lesefassung mit allen Einträgen, Bildern, Quellen und Links), erzeugt von `npm run doku`.

`npm test` ist rot, wenn die Lesefassung nicht zu `lexikon.js` passt (wie beim Drehbuch, über `pruefe:doku`). Damit sind Spiel und Repository immer gleich; von Hand wird die Lesefassung nie geändert (Regel 9).

### Ein Eintrag
| Feld | Inhalt |
|---|---|
| `id`, `titel` | zum Beispiel `mariinski`, „Mariinski-Theater“ |
| `art` | `ort`, `person`, `instrument`, `werk` oder `begriff` |
| `text` | zwei bis drei kurze, eigene Sätze für Kinder der 4. Klasse |
| `bild` | Datei im Projekt (`img/lexikon/…`), freie Lizenz; mit `urheber`, `lizenz`, `herkunft` (Adresse der Quelle) |
| `belegt` | Liste kurzer Aussagen, die geschichtlich belegt sind, je mit `quelle` |
| `erfunden` | Liste kurzer Aussagen, was das Spiel dazuerfunden oder verändert hat (zum Beispiel „Das bunte Plakat: Bildplakate wurden in Sankt Petersburg erst 1897 in einer Ausstellung gezeigt“) |
| `mehr` | Verweise zum Weiterlesen: Titel und Adresse, zuerst das Klexikon; leer, wenn es keinen passenden Artikel gibt |
| `frei` | Bedingung, wann der Eintrag im Spiel erscheint (besuchter Raum, getroffene Person, gefundenes Instrument, gehörtes Stück), in der Schreibweise der vorhandenen Bedingungen |

Regeln für den Inhalt:
- Jede Aussage unter `belegt` braucht eine Quelle; ohne Quelle kommt sie nicht ins Spiel. Die Datenprüfung verlangt das Feld.
- Bilder nur mit freier Lizenz, im Projekt abgelegt, Urheber und Lizenz im Eintrag und in `docs/medien.md`. Keine erzeugten Bilder im Lexikon: Es zeigt das Echte.
- Texte sind eigene Texte, keine Übernahmen aus dem Klexikon.
- Jeder Verweis wird beim Anlegen geprüft (Artikel vorhanden, für Kinder geeignet). Eine Prüfung der Adressen läuft nicht im Tor (kein Netz im Test), sondern als eigener Befehl `npm run pruefe:links`, den die Integration vor jeder Veröffentlichung mit Lexikon-Änderungen ausführt.

### Im Spiel
- **Zwei Zugänge:** von der Startseite („Lexikon“, auch ohne Spielstand) und als Kapitel im Notizbuch. Beide zeigen dieselben Einträge.
- **Freischalten:** Ein Eintrag erscheint, sobald seine Bedingung erfüllt ist. Noch nicht entdeckte Einträge stehen als Schatten mit Fragezeichen da, mit der Art (Ort, Person, Instrument), aber ohne Titel. Oben steht der Stand („7 von 24 entdeckt“).
- **Von der Startseite ohne Spielstand** ist nur zu sehen, was im zuletzt gespielten Stand entdeckt wurde; ohne Stand nur die Schatten und ein Satz, dass sich das Lexikon beim Spielen füllt.
- **Für Erwachsene** führt ein Verweis unter „Info“ zur vollständigen Lesefassung (`docs/lexikon.html`), die alles zeigt.
- **Verweise nach außen:** unter dem Eintrag „Mehr im Klexikon“, als Link erkennbar. Beim Antippen erscheint zuerst ein kurzer Hinweis („Du verlässt jetzt das Spiel. Frag einen Erwachsenen, wenn du unsicher bist.“ mit „Weiter“ und „Hierbleiben“), dann öffnet sich die Seite in einem neuen Fenster. Das Spiel selbst lädt weiterhin nichts von fremden Seiten (Regel 11): Der Verweis ist ein Link, kein eingebetteter Inhalt.
- **Ohne Internet** funktionieren Text und Bild; der Verweis ist dann ausgegraut mit dem Hinweis „Dafür brauchst du Internet“.
- Belegtes und Erfundenes stehen im Eintrag getrennt unter zwei kleinen Überschriften („Das ist wirklich so“ und „Das haben wir erfunden“).

### Erste Liste der Einträge (zu prüfen und zu ergänzen)
- Orte: Sankt Petersburg, Mariinski-Theater, Russland um 1892.
- Personen: Pjotr Tschaikowski, Marius Petipa, Lew Iwanow, E. T. A. Hoffmann (Vorlage der Geschichte).
- Werke: Der Nussknacker (Ballett), die Nussknacker-Suite, Schwanensee, Dornröschen.
- Instrumente: alle, die im Spiel vorkommen (Flöte, Glockenspiel, Kontrabass, Harfe, Celesta, Klarinette, Geige, Triangel, Tamburin, Pauke, Horn, Trompete, Drehorgel, Klavier), dazu Orchester, Dirigent, Ballett.
- Begriffe: Takt, Note, Uraufführung.
- Notenschrift für Schlagwerk (Ergänzung vom 17.12.2026): Tamburin-Noten, Schlag und Rassel. Belegt: eine Linie ohne Schlüssel, Schlag als kurze Note, Wirbel mit Strichen durch den Hals, keine einheitliche Schreibweise. Erfunden: unsere Schreibweise im Notenspiel (Kreuz für den Schlag, Note mit Wert für die Rassel). Schaltet sich frei, wenn Pip das Tamburin nach dem ersten Spielen erklärt.
Welche davon einen Artikel im Klexikon haben, ist offen und wird je Eintrag geprüft.

## Bonusspiele
- **Schwellen, nichts wird ausgegeben:** Die Zahl der gefundenen Nussknacker gibt Bonusspiele frei (Vorschlag: ab 3, 6, 9 und 12). Die Nussknacker bleiben in der Sammlung.
- **Erstes Bonusspiel:** das Hör-Memory aus der bisherigen Reise (`app.js`, `GAMES`), angebunden statt neu gebaut. Weitere Kandidaten aus dem alten Teil werden vor der Übernahme an Regel 14 gemessen (Auftrag, Lernen, Spaß, Wiederholen).
- **Ort:** im Notizbuch auf der Seite der Nussknacker; dort steht auch, wie viele bis zum nächsten Spiel fehlen.
- **Später:** das Notenspiel aus der Werkstatt als freies Spiel, mit Bestwert je Instrument.
- Bonusspiele sind nie Voraussetzung für den Fortschritt der Geschichte (Regel 15).

## Was dafür gebaut werden muss
- **kern:** `lexikon.js` mit Datenprüfung (Pflichtfelder, Quelle je belegter Aussage, Bilddatei vorhanden, Bedingung gültig), Freischalt-Bedingungen, Schwellen der Bonusspiele im Zustand.
- **ansicht:** Lexikon (Startseite und Notizbuch), Hinweis vor dem Verlassen, Seite der Bonusspiele.
- **Integration:** Erzeugung und Prüfung der Lesefassung in `npm run doku` und `pruefe:doku`, `npm run pruefe:links`, Einträge in `AGENTS.md`.
- **medien:** freie Bilder suchen und ablegen (`img/lexikon/`), Urheber in `docs/medien.md` und `CREDITS`.
- **Inhalt:** Texte, belegte Aussagen mit Quellen, Verweise; jeder Eintrag wird vom Auftraggeber gelesen, bevor er erscheint.

## Offen
- Die endgültige Liste der Einträge und welche Klexikon-Artikel es gibt.
- Die Schwellen der Bonusspiele (Vorschlag 3, 6, 9, 12) und welche weiteren Spiele aus dem alten Teil taugen.
- Ob das Lexikon im Offline-Paket liegt (Vorschlag: ja, die Bilder klein halten).

## Nachtrag vom 18.12.2026: Einstimmen und Klangfarbe, Einträge „Für Neugierige“

Wunsch des Auftraggebers: Das Lexikon erklärt das Einstimmen des Orchesters und, wer mag, auch die Klangfarbe der Instrumente. Das ist bewusst mehr, als die 3. und 4. Klasse braucht („klares Nerdwissen“), aber spannend für Kinder, die es wissen wollen.

- **Neue Kennzeichnung „Für Neugierige“.** Einträge mit dieser Kennzeichnung gehen über den Unterrichtsstoff hinaus. Sie sind nie Voraussetzung für ein Rätsel, zählen nicht für Schwellen oder Bonusspiele und stehen in der Lesefassung in einem eigenen Abschnitt, damit Lehrkräfte sie auf einen Blick vom Pflichtstoff trennen können.
- **Eintrag „Einstimmen“** (Grundwissen, kurz): Vor dem Konzert stimmt sich das Orchester ein; die Oboe gibt den Ton a, die anderen übernehmen ihn; die Streicher prüfen danach ihre leeren Saiten. Freigeschaltet beim ersten Einstimmen im Notenspiel oder beim Betreten der Probe im Orchestergraben. Mit Hörbeispiel (`docs/medien-quellen/toene/orchester-stimmt-ein-entwurf.mp3`, Entwurf, noch nicht abgenommen).
- **Eintrag „Kammerton a“** (Für Neugierige): warum gerade a, was 440 Schwingungen in der Sekunde bedeuten, dass Orchester oft etwas höher stimmen.
- **Eintrag „Klangfarbe“** (Für Neugierige): Derselbe Ton klingt auf Oboe, Flöte und Geige verschieden, weil in jedem Ton leisere höhere Töne mitschwingen (Obertöne), bei jedem Instrument in anderer Mischung. Zum Ausprobieren: dasselbe a nacheinander von drei Instrumenten, dazu je ein einfaches Balkenbild der mitschwingenden Töne (aus unseren eigenen Aufnahmen gemessen, nicht gezeichnet nach Gefühl).
- **Belege zuerst.** Wie bei allen Einträgen: Jede Aussage wird vor dem Schreiben gegen eine Quelle geprüft und als belegt gekennzeichnet (Klexikon oder ein Fachtext; für die Oboe als Stimmgeberin liegen Fundstellen in `docs/entscheidungen.md`, 18.12.2026). Offen zu belegen: Kammerton und seine Höhe, Obertöne als Ursache der Klangfarbe in kindgerechter, aber richtiger Formulierung.

### Bonus „Klanglabor“ (Nachtrag vom 18.12.2026, Idee des Auftraggebers)

„Entdecke, wie der unterschiedliche Klang der Instrumente entsteht“, aufbereitet wie ein Experiment und freischaltbar wie die Bonusspiele (an welcher Schwelle, entscheidet der Auftraggeber; Vorschlag: die höchste, weil es am weitesten über den Stoff hinausgeht).

**Ablauf als Experiment, drei Stationen:**
1. **Hören und vermuten.** Dasselbe a von Oboe, Flöte und Geige, ohne Bild. Frage: „Gleicher Ton, und doch erkennst du sie. Woran liegt das?“ Keine Antwort ist falsch, es gibt keine Wertung.
2. **Sichtbar machen.** Zu jedem Instrument erscheinen Balken: der Grundton und die leiseren Töne, die mitschwingen, aus unseren Aufnahmen gemessen. Die Balken wachsen, während der Ton klingt. Tippt man einen Balken an, hört man nur diesen einen Teilton.
3. **Selbst mischen.** Sechs Schieber (Grundton und fünf mitschwingende Töne) erzeugen einen Klang im Gerät. Aufgabe: „Misch den Klang der Oboe nach.“ Mit einem Knopf wechselt man zwischen dem eigenen Klang und der echten Aufnahme; ein zweiter Knopf zeigt das gemessene Rezept und stellt die Schieber darauf. Danach frei weitermischen, auch eigene Klänge.

**Antworten nach Regel 14 (kurz):** Auftrag der Mechanik: entdecken statt erklärt bekommen. Für das Fach: Klangfarbe als Eigenschaft des Tons neben Höhe, Länge und Lautstärke; Instrumente am Klang erkennen. Spaß: selbst Klänge bauen, die es nicht gibt. Wiederholbar: ja, freies Mischen und weitere Instrumente. Stolz und Messen: das Nachmischen gelingt hörbar; keine Punkte. Bekannte Form: Schieberegler, braucht kaum Erklärung. Kein Scheitern: Der Rezept-Knopf gehört für alle dazu (Regel 15). Weg: Werkstatt `werkstatt/klanglabor/`, Einbau nach Freigabe.

**Technik und Grenzen:** Töne im Gerät erzeugen (Web Audio, ohne fremde Anfragen), Rezepte als kleine Tabelle im Projekt, gemessen mit einem Skript aus den freien Aufnahmen (VSCO 2 CE). Ein aus sechs Teiltönen gemischter Klang ähnelt dem Instrument nur grob: Ansatz, Luftgeräusch und Vibrato fehlen. Das wird im Experiment gesagt („Dein Klang ist nah dran. Was fehlt noch?“) und ist selbst eine Erkenntnis. Für die Geige liegen nur Aufnahmen der Gruppe vor, kein Solo. Lautstärke begrenzen, Start erst nach Berührung.

## Nachtrag 19.12.2026 (Auftraggeber): Töne sichtbar machen

Zum Stimmen der Harfe (Probe `werkstatt/harfe/`, Textvorschläge in `werkstatt/harfe/wissen.md`) kommen Lexikon-Einträge „Für Neugierige“: Stimmgabel und Kammerton (435 Hz damals, 440 Hz heute), Schwebung („Wummern“), Lissajous-Figur („Lichtzeichner“), Papier-Reiter und Resonanz, dazu die anderen historischen Wege, Töne sichtbar zu machen: Rußwalze (Phonautograph), Flammenzeiger, Tonmesser aus Stimmgabeln, Klangfiguren im Sand. Jede Angabe wird vor dem Einbau belegt. Im Notizbuch stehen nur die kurzen Sätze, die das Kind beim Stimmen erwirbt (Spannung und Tonhöhe, Lichtzeichner, Papierreiter).
