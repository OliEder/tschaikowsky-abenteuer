# Vorschlag: neue Arbeitsregel für AGENTS.md (Umbau Schritt 4)

Fertiger Wortlaut für die Integration. Einarbeiten, dann diese Datei löschen. Quelle: Entwurf `docs/superpowers/specs/2026-12-17-modularisierung-design.md`, „Arbeitsregel danach“. Die Regeln 4 bis 16 bleiben unverändert; ihre Nummern auch.

## (a) Ersetzt die Regeln 1 bis 3 im Abschnitt „Regeln“

1. **Ein Auftrag, ein Branch, ein Arbeitsordner.** Die Stränge (`kern`, `ansicht`, `offline`, `medien`, `werkstatt`) bleiben Zuständigkeiten; Branch `strang/<strang>-<thema>`, Ordner `.worktrees/<strang>-<thema>`, angelegt mit `git worktree add` (`docs/arbeit/README.md`). Nie direkt auf `main` arbeiten (GitHub Pages liefert `main` aus), nie zwei Sitzungen im selben Ordner oder Branch (sie überschreiben sich). Der Hauptordner bleibt auf `main` und gehört dem Auftraggeber.
2. **Ein Auftrag nennt seine Dateien oder Ordner,** vor dem Start, in der Strangdatei oder im Auftrag. Er ändert nur diese und nur Dateien seines Strangs (Tabelle „Dateien“). Brauchst du etwas von einem anderen Strang, schreibe es unter „Wünsche“ in deine Strangdatei.
3. **Mehrere Aufträge je Strang sind erlaubt, solange sich ihre Dateien nicht überschneiden.** Die Überschneidung wird mit dem Werkzeug geprüft, nicht geschätzt: vor dem Start `npm run stand -- --plan <Dateien oder Ordner>`, vor dem Zusammenführen `npm run stand -- --pruefen-ueberschneidung` (Exit 1 bei Überschneidung; erzeugte Dateien zählen nicht, `README.md`, `STATUS.md` und `index.html` schon). Was dieselbe Datei braucht, läuft nacheinander. Das Werkzeug sieht nur gleiche Dateien, keine inhaltlichen Abhängigkeiten zwischen verschiedenen; die fängt das Qualitätstor nach dem Zusammenführen.
4. **Gemeinsame Dateien ändert nur die Integration** oder ein Auftrag mit ausdrücklicher Erlaubnis: `skripte.json`, `index.html`, `package.json`, `AGENTS.md`, `tools/**` und die übrigen der Zeile „gemeinsam“. Braucht ein Auftrag ein neues Skript, nennt er es (Pfad und Platz in der Ladereihenfolge) in seiner Strangdatei, und die Integration trägt es in `skripte.json` ein und führt `npm run doku` aus. Einhängestellen `weltKnopf()` und `offlineKarte()` bleiben für `app.js`.

Hinweis zur Nummerierung: Das sind vier Regeln statt drei. Die Integration setzt sie als 1 bis 3 ein und nimmt die vierte als Satz an Regel 3 (dann bleiben die Nummern 4 bis 16), oder sie nummeriert neu und passt die Verweise („Regel 14“ in der Tabelle `werkstatt`, Regel 4 in „Stufen“) an. Empfehlung: die vierte Regel als zweiten Absatz von Regel 3 einsetzen.

## (b) Neuer Absatz nach den Regeln, vor „Qualitätstor“: „So schneidest du einen Auftrag“

**So schneidest du einen Auftrag.** Nenne Dateien, nicht Themen, und nimm die kleinste Menge, die reicht. Die Ladereihenfolge und alle Skripte stehen in `skripte.json`; `ansicht/` und `raeume/` sind je Bereich geschnitten. Beispiele:
- Laufanimationen: `ansicht/figuren.js`, `ansicht/szene.js`, `welt.css` und die zugehörigen Tests (`tests/ansicht.test.js` und der Browser-Test, der das Laufen prüft).
- Ein Raum: `raeume/<raum>.js` und der Test seines Akts (`tests/raeume-akt1.test.js` oder `tests/raeume-akt2.test.js`, für spätere Akte der entsprechende Test); die Texte des Raums im Drehbuch ändert `npm run doku`.
- Ein Rätsel: `ansicht/raetsel/<art>.js` und sein Test; ein neues Skript nennt der Auftrag, die Integration trägt es ein.
- Ein neuer Gegenstand oder Satz: zusätzlich `raeume/gegenstaende.js` oder `raeume/saetze.js`; die liegen quer über Räume, sie sind Engpässe wie `raeume/katalog.js`.
Vor dem Start `npm run stand -- --plan <deine Dateien>`; nennt es Treffer, warte oder schneide anders.

## (c) Neuer Satz in „Dateien“, nach der Tabelle

`welt.css` (noch eine Datei) und `welt.js` bleiben Engpässe: Aufträge, die eine von beiden ändern, laufen nacheinander, auch wenn ihre übrigen Dateien verschieden sind. Das Werkzeug meldet sie wie jede andere Datei.

## Weitere Stellen in AGENTS.md, die mitgehen
- Abschnitt „Stufen“, Zeile „Entwicklung“: Branch `strang/<strang>-<thema>`, `design/<name>`.
- Abschnitt „Stufen“, letzter Absatz: „`npm run stand` zeigt alle Branches gegenüber `main` und die Überschneidungen aktiver Branches (`--pruefen-ueberschneidung`, `--plan`).“
- Abschnitt „Qualitätstor“: neue Zeile `npm run stand -- --pruefen-ueberschneidung   # vor dem Zusammenführen`; Ports: werkstatt 8005, integration 8100, weitere ab 8010 (`docs/arbeit/README.md`).
- Tabelle „Dateien“: Spalte „gemeinsam“ nennt `tools/stand.js` und `tests/stand.test.js` bereits.
