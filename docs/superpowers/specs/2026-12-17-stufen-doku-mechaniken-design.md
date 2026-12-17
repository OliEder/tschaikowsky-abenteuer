# Stufen, aktuelle Dokumente und Regeln für Mechaniken

Stand: 17.12.2026. Entschieden vom Auftraggeber im Gespräch am 17.12.2026. Dieser Entwurf ändert den Arbeitsablauf, nicht das Spiel.

## Ziel
1. README, `STATUS.md` und Drehbuch sind auf jedem Branch aktuell, und ein veralteter Stand fällt von selbst auf.
2. Die Stufen von der Entwicklung bis zur Veröffentlichung stehen fest.
3. Rätsel und Mechaniken entstehen nach einer festen Überlegung, überarbeitete Mechaniken zuerst außerhalb des Spiels.
4. Offene Konzeptfragen werden mit Auswahlfragen geklärt, bevor gebaut wird.
5. Die Lehren stehen für das nächste Projekt in `agent-project-setup/LESSONS.md`.

## Nicht Teil dieses Entwurfs
- „Drehbuch zuerst“ gilt für dieses Spiel nicht. Das Drehbuch bleibt die aus `raeume.js` erzeugte Lesefassung. Die Regel steht nur in `LESSONS.md` (Abschnitt 6).
- GitHub Actions. Es bleibt bei keinem fremden Dienst im Ablauf.
- Ein Hook, der Commits selbst ändert.

## 1. Stufen auf Branches

| Stufe | Branch | Wer schreibt | Tor |
|---|---|---|---|
| Produktion | `main` | nur die Integration, per `git merge --ff-only` und Tag | ganzes Tor samt Browser-Tests |
| Nächste Version | `integration/prototyp` | Integration (Merges, gemeinsame Dateien, Version) | ganzes Tor vor jedem Push nach `main` |
| Entwicklung | `strang/<name>`, `design/<name>` | je eine Sitzung | `npm test` vor jedem Commit |

Das beschreibt den heutigen Ablauf. Neu: Die Tabelle steht in `AGENTS.md`, und ein Branch, der vollständig in `main` ist und ruht, wird samt Arbeitsordner gelöscht (bei Bedarf neu von `main` angelegt). Löschen entscheidet der Auftraggeber.

## 2. Erzeugte Dokumente

### Befehl `npm run doku`
Führt nacheinander aus:
1. `node tools/drehbuch.js` (wie bisher `npm run drehbuch`).
2. `node tools/stand.js`: schreibt in `README.md` und `STATUS.md` den Block zwischen den Zeilen `<!-- stand:anfang -->` und `<!-- stand:ende -->` neu.

### Inhalt des Blocks „Stand“
Nur, was aus den Dateien des Branches ablesbar ist, damit gleiche Dateien byteweise denselben Block ergeben:
- Version (`?v=` in `index.html`) und Datum (`<meta name="stand">`),
- freigegebene Akte (`AKTE` in `raeume.js`),
- Zahl der Räume der Spielwelt (Testzahlen stehen nicht im Block: Die Browser-Tests entstehen in Schleifen und lassen sich nicht aus den Dateien zählen),
- der Hinweis „erzeugt mit `npm run doku`, nicht von Hand ändern“.

Nicht im Block: Commit-Nummern, Datum des Laufs, Stand anderer Branches. Sonst wäre der Block nach jedem Commit veraltet.

### Prüfung
- `node tools/stand.js --pruefen` endet mit Exit-Code 1, wenn ein Block fehlt oder nicht zu den Dateien passt, und nennt die Datei.
- `npm run pruefe:doku` = `tools/stand.js --pruefen` und `tools/drehbuch.js --pruefen`.
- `npm test` ruft `pruefe:doku` zuerst auf. Damit ist ein veraltetes Dokument auf jeder Stufe ein roter Test. Die strenge Drehbuch-Prüfung bleibt Sache der Integration.
- Stolperstein: `tools/drehbuch.js` schreibt eine Zeile „Stand der Daten:“ aus `git log -1`. Sie zählt bei der Prüfung schon heute nicht und bleibt so.

### Nach einem Merge
Für die Blöcke und das Drehbuch gilt Regel 9 von `AGENTS.md` wie für `paket.json`: nie von Hand ändern oder Konflikte auflösen, sondern eine Seite nehmen und `npm run doku` laufen lassen.

### Befehl `npm run stand`
`node tools/stand.js --branches` gibt eine Tabelle aller lokalen und entfernten Branches aus: Commits voraus und zurück gegenüber `main`, auf GitHub ja oder nein, letzter Commit, Arbeitsordner, und ob der Branch vollständig in `main` ist. Schreibt keine Datei.

### Erzählender Teil von `STATUS.md`
Bleibt Handarbeit. Die Veröffentlichungsroutine bekommt den Schritt „Abschnitt ‚Stand der Spielwelt‘ in `STATUS.md` nachführen“; einmalig wird der Abschnitt von 0.17.0-alpha auf den heutigen Stand gebracht.

## 3. Hook vor dem Commit
- Datei `tools/hooks/pre-commit` im Repository: ruft `npm run pruefe:doku` auf und bricht den Commit bei Exit-Code 1 mit dem Hinweis „`npm run doku` ausführen“ ab. Er ändert nichts.
- Einschalten einmal je Klon: `git config core.hooksPath tools/hooks`. Die Einstellung gilt für alle Arbeitsordner des Klons. Steht in `AGENTS.md` und `docs/arbeit/README.md`.
- Ohne eingeschalteten Hook greift weiterhin `npm test`.

## 4. Mechaniken und Rätsel

### Vor jedem neuen Rätsel
Die Antworten stehen kurz im Entwurf des Akts oder in `docs/entscheidungen.md`:
1. Warum diese Mechanik, was ist ihr Auftrag?
2. Was lernt das Kind dabei für das Fach?
3. Wie macht sie Spaß?
4. Wiederholen die Kinder sie gern? Gibt sie einen Anreiz, das Spiel noch einmal zu spielen?
5. Können die Kinder stolz sein, etwas gemeistert zu haben?
6. Können sie sich daran messen und gegenseitig anspornen?
7. Gibt es eine bekannte Spielmechanik, die wenig Erklärung braucht?
8. Einmalige Aufgabe oder wiederholbar und steigerbar?
9. Wie kommt ein Kind weiter, das die Mechanik nicht meistert? (Pflicht, siehe „Immer ein Weg weiter“)

### Immer ein Weg weiter
Kein Rätsel und keine Mechanik darf ein Kind am Weiterspielen hindern. Für jede Mechanik steht deshalb vor dem Bau fest, wie ein Kind weiterkommt, das sie nicht schafft. Für diesen Weg gilt:
- **Er kostet Aufwand** und wirkt nicht geschenkt. Kein Knopf „Überspringen“, keine Lösung, die nach Fehlversuchen von selbst erscheint.
- **Er beschämt nicht.** Kein Text nennt ihn die leichte Fassung oder verweist auf das Scheitern; im Aufgabenbuch und am Ende zählt die Aufgabe als gelöst wie auf dem ersten Weg.
- **Zwei Formen sind möglich:** die Mechanik selbst leichter machen (beim Mittippen etwa das Tempo senken) oder ein ganz anderer Lösungsweg.
- **Ein anderer Lösungsweg ist ein Fund:** Er liegt in der Welt wie ein Versteck (ein Ort, eine Figur, ein Gegenstand) und bringt etwas Eigenes mit, das Kinder auf dem ersten Weg nicht bekommen, zum Beispiel ein Zusatzwissen, einen Klang oder eine kleine Szene. So hat das Kind etwas vorzuzeigen, das die anderen nicht entdeckt haben.
- Pip führt dorthin wie zu jedem anderen Ort, in den Stufen seiner Hilfe, ohne den Grund zu nennen.

**Rätsel, an denen der Fortschritt hängt** (wie das lose Plakat mit Pips Frage) haben keinen zweiten Weg. Für sie gilt stattdessen:
- **Man kann an ihnen nicht scheitern.** Keine falsche Antwort beendet den Versuch, sperrt etwas oder kostet etwas; jede Antwort führt weiter zur richtigen.
- **Es fühlt sich nicht nach Sonderhilfe an.** Was auf eine falsche Antwort folgt, gehört für alle Kinder zum Rätsel (die Figur fragt nach, erzählt weiter, zeigt noch einmal hin) und erscheint nicht als Hilfe, die nur bekommt, wer danebenlag. Kein Satz wie „Ich helfe dir“ oder „Versuch es noch einmal“, keine Lösung, die nach mehreren Fehlern von selbst erscheint, kein Zähler für Fehlversuche.
- Im Entwurf des Akts ist jedes solche Rätsel als „unabdingbar“ markiert, mit dem Satz, was auf eine falsche Antwort folgt.

Prüfung: Der Suchlauf (`PRUEFUNG.loesbar`) zeigt für jede Mechanik mit Geschick (Takt, Zeit, Gehör), dass das Ziel des Akts auch ohne ihr Gelingen erreichbar ist. Diese Prüfung baut der Strang `kern`, wenn die erste Mechanik nach dieser Regel entsteht (Wunsch in `docs/arbeit/integration.md`); bis dahin prüft es die Integration am Entwurf.

Bestand: Die vorhandenen Rätsel von Akt 1 bis 3 werden bei der unabhängigen Prüfung je Akt einmal an dieser Regel gemessen; Verstöße kommen als Befunde nach `STATUS.md`.

### Drei Wege, je Rätsel gewählt
- **Direkt einbauen:** wenn zuerst zu klären ist, ob es überhaupt ins Spiel passt.
- **Erster Aufschlag einbauen:** einfache Fassung im Spiel, danach entscheiden.
- **Außerhalb rund machen:** eigene Seite in der Werkstatt, Einbau erst nach Freigabe des Auftraggebers.

Wird eine vorhandene Mechanik überarbeitet, gilt immer der dritte Weg.

### Werkstatt
- Ordner `werkstatt/<name>/` im Repository, je Mechanik eine eigenständige Seite (`index.html`, eigenes Skript), dazu `werkstatt/index.html` als Liste.
- Wird von GitHub Pages mit ausgeliefert, damit andere sie testen können: `…/werkstatt/<name>/`. `noindex`, vom Spiel aus nicht verlinkt.
- Nicht im Offline-Paket: `tools/paket.js` nimmt nur aufgezählte Dateien und Ordner auf; ein Test hält fest, dass `werkstatt/` nicht dazugehört.
- Gleiche Regeln wie im Spiel: keine fremden Anfragen, HTML nur über `setHTML`.
- Zuständig ist der Strang `ansicht`; `werkstatt/**` kommt in seine Zeile der Dateitabelle.
- Erste Anwendung: die nächste Überarbeitung des Mittippens (Schwelle `taktFazit`).

## 5. Konzeptfragen
Offene Fragen zu Konzept und Anforderungen klärt die Koordination, bevor gebaut wird: eine Frage nach der anderen, mit zwei bis vier Antworten zur Auswahl und einer Empfehlung. Die Entscheidung kommt am selben Tag nach `docs/entscheidungen.md`, bei Änderungen am Entwurf in einen eigenen Commit.

## 6. Einträge in `agent-project-setup/LESSONS.md`
- **Drehbuch zuerst:** Bei einem Spiel mit Geschichte wird das Drehbuch (Texte, Abläufe, Rätsel) zuerst geschrieben und freigegeben. Umsetzung und Tests richten sich danach; eine Prüfung vergleicht den Code mit dem Drehbuch statt das Drehbuch aus dem Code zu erzeugen. Hier kam die Lesefassung erst aus dem fertigen Code, und der Auftraggeber sah Texte erst nach dem Bau.
- **Mechaniken:** Fragenkatalog und drei Wege aus Abschnitt 4. Anlass: das Mittippen wurde im Spiel mehrfach umgebaut.
- **Immer ein Weg weiter:** Jede Mechanik hat einen zweiten Weg, der Aufwand kostet, nicht beschämt und als eigener Fund etwas mitbringt.
- **Erzeugte Dokumente mit Prüfung im Tor von Anfang an.** Anlass: `STATUS.md` nannte drei Versionen lang einen alten Stand.
- **Stufen auf Branches von Anfang an** (Produktion, nächste Version, Entwicklung) mit einer Tabelle, wer wo schreibt.
- **Konzeptfragen als Auswahlfragen** mit Empfehlung.

## Umsetzung
Alles in gemeinsamen Dateien, gebaut von der Integration auf `integration/prototyp`:
`tools/stand.js` mit `tests/stand.test.js`, `tools/hooks/pre-commit`, `package.json`, `AGENTS.md`, `README.md`, `STATUS.md`, `docs/arbeit/README.md`, `werkstatt/index.html`. Ohne neue Version: Nichts davon gehört zum Paket, `main` rückt mit Commits „gemeinsam: …“ vor. Die Stränge holen es mit `git merge main`.

## Prüfung des Ergebnisses
- `tests/stand.test.js`: gleicher Inhalt ergibt denselben Block; ein geänderter `?v=` macht `--pruefen` rot; ein fehlender Block wird gemeldet; `--branches` schreibt keine Datei.
- `tests/paket.test.js`: keine Datei aus `werkstatt/` im Paket.
- Von Hand: Version in `index.html` ändern, `npm test` ist rot und nennt `README.md` und `STATUS.md`; nach `npm run doku` grün. Mit eingeschaltetem Hook bricht ein Commit im veralteten Zustand ab.
