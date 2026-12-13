# Arbeiten mit mehreren Sitzungen

Jede Sitzung hat einen Strang (`kern`, `ansicht`, `offline`, `medien`), einen Branch `strang/<name>` und einen eigenen Arbeitsordner unter `.worktrees/` im Hauptordner des Projekts. Die Regeln stehen in `AGENTS.md`.

Der Hauptordner selbst bleibt auf `main` und gehört dem Auftraggeber. Dort wird nicht entwickelt, sondern zusammengeführt.

## Arbeitsordner anlegen
Im Hauptordner einmal je Strang:
```sh
git worktree add .worktrees/kern -b strang/kern design/spielwelt
git worktree add .worktrees/ansicht -b strang/ansicht design/spielwelt
git worktree add .worktrees/offline -b strang/offline design/spielwelt
git worktree add .worktrees/medien -b strang/medien design/spielwelt
```
`design/spielwelt` ist die Grundlage, bis der Auftraggeber sie nach `main` übernommen hat; danach `main`. In jedem neuen Arbeitsordner einmal `npm install`, dann Claude Code dort starten. Aus einem Arbeitsordner findet man den Hauptordner mit `cd "$(git rev-parse --path-format=absolute --git-common-dir)/.."`.

Alle Arbeitsordner teilen dasselbe Git-Verzeichnis. Branches und Commits sind sofort überall sichtbar, ohne Push. Mit `git merge strang/kern` holt man fertige Arbeit eines anderen Strangs in den eigenen Ordner. `.worktrees/` ist in `.gitignore` eingetragen.

Die Manga-Sitzung arbeitete bisher im Hauptordner auf `main`. Für den Strang `medien` legt sie `.worktrees/medien` an und committet dort.

## Wer wartet auf wen
- `kern` und `offline` sind voneinander und von allem anderen unabhängig.
- `ansicht` beginnt sofort mit den Aufgaben A1 und A2. Für das Ausprobieren im Browser (A2, Schritt 4) und für A3 braucht es die Aufgabe K3 aus `strang/kern`: `git merge strang/kern`.
- `medien` ist unabhängig.

## Zusammenführen (nur Auftraggeber)
Im Hauptordner auf `main`:
```sh
git merge --no-ff strang/kern      # dann strang/offline, dann strang/ansicht
npm install && npm run paket       # paket.json und sw.js neu erzeugen, nie Konflikte darin von Hand lösen
npm test && npm run pruefe:paket && npm run test:e2e
git add -A && git commit -m "paket: neu erzeugt"
```
Pushen nur nach Freigabe.
