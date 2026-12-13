# Arbeiten mit mehreren Sitzungen

Jede Sitzung hat einen Strang (`kern`, `ansicht`, `offline`, `medien`), einen Branch `strang/<name>` und einen eigenen Arbeitsordner. Die Regeln stehen in `AGENTS.md`.

## Arbeitsordner anlegen
Im Hauptordner (dem mit `.git`) einmal je Strang:
```sh
git worktree add ../strang-kern -b strang/kern design/spielwelt
git worktree add ../strang-ansicht -b strang/ansicht design/spielwelt
git worktree add ../strang-offline -b strang/offline design/spielwelt
git worktree add ../strang-medien -b strang/medien design/spielwelt
```
`design/spielwelt` ist die Grundlage, bis der Auftraggeber sie nach `main` übernommen hat; danach `main`. In jedem neuen Ordner einmal `npm install`, dann Claude Code dort starten.

Alle Arbeitsordner teilen dasselbe Git-Verzeichnis. Branches und Commits sind sofort überall sichtbar, ohne Push. Mit `git merge strang/kern` holt man fertige Arbeit eines anderen Strangs in den eigenen Ordner.

Die Manga-Sitzung arbeitet bisher in einem eigenen Klon (`~/01-vibe-coding/tschaikowsky-abenteuer`). Damit sie die Regeln sieht, entweder dort `git remote add lokal "<Hauptordner>"`, `git fetch lokal` und `git checkout -b strang/medien lokal/design/spielwelt`, oder den Klon aufgeben und `git worktree add ../strang-medien -b strang/medien design/spielwelt` nutzen.

## Wer wartet auf wen
- `kern` und `offline` sind voneinander und von allem anderen unabhängig.
- `ansicht` beginnt sofort mit den Aufgaben A1 und A2. Für das Ausprobieren im Browser (A2, Schritt 4) und für A3 braucht es die Aufgabe K3 aus `strang/kern`: `git merge strang/kern`.
- `medien` ist unabhängig.

## Zusammenführen (nur Auftraggeber)
```sh
git checkout main
git merge --no-ff strang/kern      # dann strang/offline, dann strang/ansicht
npm run paket                      # paket.json und sw.js neu erzeugen, nie Konflikte darin von Hand lösen
npm test && npm run pruefe:paket && npm run test:e2e
git add -A && git commit -m "paket: neu erzeugt"
```
Pushen nur nach Freigabe.
