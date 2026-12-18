# Arbeiten mit mehreren Sitzungen

Jeder Auftrag hat einen Strang (`kern`, `ansicht`, `offline`, `medien`, `werkstatt`), einen eigenen Branch und einen eigenen Arbeitsordner unter `.worktrees/` im Hauptordner des Projekts. Je Strang können mehrere Aufträge nebeneinander laufen, solange sie verschiedene Dateien ändern. Die Regeln stehen in `AGENTS.md`.

Der Hauptordner selbst bleibt auf `main` und gehört dem Auftraggeber. Dort wird nicht entwickelt, sondern zusammengeführt.

## Benennung
| Was | Muster | Beispiel |
|---|---|---|
| Branch | `strang/<strang>-<thema>` | `strang/ansicht-laufanimation` |
| Arbeitsordner | `.worktrees/<strang>-<thema>` | `.worktrees/ansicht-laufanimation` |
| Strangdatei | `docs/arbeit/<strang>.md` | `docs/arbeit/ansicht.md` (der Auftrag trägt sich dort mit seinen Dateien ein) |

## Vor dem Start
1. Dateien und Ordner des Auftrags festlegen (Regel 2 in `AGENTS.md`).
2. Prüfen, ob sie frei sind. Das Werkzeug liest alle aktiven Branches gegenüber `integration/prototyp` und die offenen Änderungen aller Arbeitsordner:
```sh
npm run stand -- --plan ansicht/figuren.js ansicht/szene.js welt.css
npm run stand -- --plan raeume/markt.js
```
„frei“: loslegen. Sonst werden die Branches genannt, die dieselben Dateien berühren; der Auftrag wartet oder wird anders geschnitten.
3. Arbeitsordner anlegen, im Hauptordner:
```sh
git worktree add .worktrees/ansicht-laufanimation -b strang/ansicht-laufanimation integration/prototyp
cd .worktrees/ansicht-laufanimation && npm install
```
Grundlage ist `integration/prototyp` (die nächste Version), bis die Integration etwas anderes sagt. In jedem Arbeitsordner einmal `npm install`, dann Claude Code dort starten. Einmal je Klon `git config core.hooksPath tools/hooks` (prüft vor jedem Commit, ob Drehbuch und Block „Stand“ aktuell sind; gilt für alle Arbeitsordner). Aus einem Arbeitsordner findet man den Hauptordner mit `cd "$(git rev-parse --path-format=absolute --git-common-dir)/.."`.

Alle Arbeitsordner teilen dasselbe Git-Verzeichnis. Branches und Commits sind sofort überall sichtbar, ohne Push. `.worktrees/` ist in `.gitignore` eingetragen.

## Ports
Jeder Arbeitsordner spielt auf einem eigenen Port (`python3 -m http.server <Port>`) und startet die Browser-Tests auf einem eigenen Port:

| Port | Ordner |
|---|---|
| 8001 | kern |
| 8002 | ansicht |
| 8003 | offline |
| 8004 | medien |
| 8005 | werkstatt |
| 8100 | integration |

Weitere Ordner nehmen den nächsten freien Port ab 8010 und nennen ihn in ihrer Strangdatei (`docs/arbeit/<strang>.md`), damit ihn kein zweiter Ordner nimmt.

## Während der Arbeit
Vor jeder neuen Aufgabe `git fetch --all --prune`, dann `git merge integration/prototyp` (Regel 5). Die Dateien des Auftrags ändern sich nicht still: Kommt eine hinzu, noch einmal `--plan` mit der neuen Datei.

## Wer wartet auf wen
Wer dieselbe Datei braucht, läuft nacheinander. Engpässe sind heute `welt.css` (eine Datei) und `welt.js`. Alles andere ist in Dateien je Bereich geschnitten (`ansicht/`, `raeume/`).

## Vor dem Zusammenführen
```sh
npm run stand -- --pruefen-ueberschneidung    # Exit 1, wenn zwei aktive Branches dieselbe Datei ändern
npm run stand -- --branches                   # Tabelle der Branches und Abschnitt „Überschneidungen“
```
Erzeugte Dateien (`paket.json`, `sw.js`, `docs/drehbuch.*`) zählen dabei nicht, sie werden nach dem Merge neu erzeugt. `README.md`, `STATUS.md` und `index.html` zählen und sind als „enthält erzeugte Blöcke“ gekennzeichnet. Das Werkzeug sieht nur gleiche Dateien, keine Abhängigkeiten zwischen verschiedenen Dateien (eine Funktion, die ein anderer Auftrag umbenennt): dafür bleibt das Qualitätstor nach dem Merge.

## Nach dem Zusammenführen aufräumen
Im Hauptordner, wenn der Branch ganz in `integration/prototyp` (oder `main`) ist:
```sh
git worktree remove .worktrees/ansicht-laufanimation
git branch -d strang/ansicht-laufanimation
git worktree prune
```
`git branch -d` weigert sich, wenn der Branch noch nicht zusammengeführt ist; `-D` nur auf Anweisung des Auftraggebers. Die Strangdatei bekommt im Abschlusscommit des Auftrags ihren Stand.

## Zusammenführen (nur Auftraggeber)
Die Stränge des Prototyps sind schon im Branch `integration/prototyp` zusammengeführt und geprüft (`?v=` hochgezählt, Paket neu erzeugt). Im Hauptordner auf `main`:
```sh
git merge --ff-only integration/prototyp
npm install && npm test && npm run pruefe:paket && npm run test:e2e
```
Pushen nur nach Freigabe. Bei künftigen Strängen läuft es so: Stränge nacheinander mit `git merge --no-ff strang/<name>` in einen Integrationsbranch mischen, `?v=` an geänderten Skripten in `index.html` hochzählen, `npm run paket` (nie Konflikte in `paket.json` oder `sw.js` von Hand lösen), die drei Prüfungen laufen lassen, committen, erst dann nach `main`.
