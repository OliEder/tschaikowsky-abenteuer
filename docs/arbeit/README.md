# Arbeiten mit mehreren Sitzungen

Jede Sitzung hat einen Strang (`kern`, `ansicht`, `offline`, `medien`), einen Branch `strang/<name>` und einen eigenen Arbeitsordner unter `.worktrees/` im Hauptordner des Projekts. Die Regeln stehen in `AGENTS.md`.

Der Hauptordner selbst bleibt auf `main` und gehört dem Auftraggeber. Dort wird nicht entwickelt, sondern zusammengeführt.

## Arbeitsordner anlegen
Im Hauptordner einmal je Strang:
```sh
git worktree add .worktrees/kern -b strang/kern main
git worktree add .worktrees/ansicht -b strang/ansicht main
git worktree add .worktrees/offline -b strang/offline main
git worktree add .worktrees/medien -b strang/medien main
```
Grundlage ist `main`. In jedem neuen Arbeitsordner einmal `npm install`, dann Claude Code dort starten. Einmal je Klon `git config core.hooksPath tools/hooks` (prüft vor jedem Commit, ob Drehbuch und Block „Stand“ aktuell sind; gilt für alle Arbeitsordner). Aus einem Arbeitsordner findet man den Hauptordner mit `cd "$(git rev-parse --path-format=absolute --git-common-dir)/.."`.

Alle Arbeitsordner teilen dasselbe Git-Verzeichnis. Branches und Commits sind sofort überall sichtbar, ohne Push. Mit `git merge strang/kern` holt man fertige Arbeit eines anderen Strangs in den eigenen Ordner. `.worktrees/` ist in `.gitignore` eingetragen.

Die Manga-Sitzung arbeitete bisher im Hauptordner auf `main`. Für den Strang `medien` legt sie `.worktrees/medien` an und committet dort.

## Wer wartet auf wen
- `kern` und `offline` sind voneinander und von allem anderen unabhängig.
- `ansicht` beginnt sofort mit den Aufgaben A1 und A2. Für das Ausprobieren im Browser (A2, Schritt 4) und für A3 braucht es die Aufgabe K3 aus `strang/kern`: `git merge strang/kern`.
- `medien` ist unabhängig.

## Zusammenführen (nur Auftraggeber)
Die Stränge des Prototyps sind schon im Branch `integration/prototyp` zusammengeführt und geprüft (`?v=` hochgezählt, Paket neu erzeugt). Im Hauptordner auf `main`:
```sh
git merge --ff-only integration/prototyp
npm install && npm test && npm run pruefe:paket && npm run test:e2e
```
Pushen nur nach Freigabe. Bei künftigen Strängen läuft es so: Stränge nacheinander mit `git merge --no-ff strang/<name>` in einen Integrationsbranch mischen, `?v=` an geänderten Skripten in `index.html` hochzählen, `npm run paket` (nie Konflikte in `paket.json` oder `sw.js` von Hand lösen), die drei Prüfungen laufen lassen, committen, erst dann nach `main`.
