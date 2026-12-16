# AGENTS.md

## Was das hier ist
Lernspiel zu Tschaikowskis „Nussknacker" und den Orchesterinstrumenten für den Musikunterricht der 4. Klasse in Bayern. Statische Seite ohne Build, ausgeliefert von GitHub Pages (Branch `main`). Keine fremden Anfragen, kein Tracking. Es ist keine Bibliothek und keine App mit Server. Stand: Umbau von der Kapitelliste zum Adventure („Spielwelt“). Der Prototyp ist gebaut und in `main`, nach dem ersten Test wird der Entwurf überarbeitet (`STATUS.md`, „Offen“).

## Jede Sitzung beginnt hier
1. `STATUS.md` (Karte, Befehle, Offenes), dann `ROADMAP.md`, dann `docs/arbeit/<dein Strang>.md`.
2. Entwurf: `docs/superpowers/specs/2026-12-13-spielwelt-design.md`. Dein Plan: `docs/superpowers/plans/2026-12-13-spielwelt-00-uebersicht.md` und die Datei deines Strangs darin.
3. Nicht lesen, sondern suchen: `audio/` (Binärdateien), `img/`, `package-lock.json`, `paket.json`.

## Regeln
1. **Ein Strang pro Sitzung, ein Branch pro Strang.** Stränge: `kern`, `ansicht`, `offline`, `medien`. Branch `strang/<name>`. Nie direkt auf `main` arbeiten. GitHub Pages liefert `main` aus, und zwei Sitzungen auf einem Branch überschreiben sich.
2. **Ein Arbeitsordner pro Sitzung** unter `.worktrees/<strang>`, angelegt mit `git worktree add` (`docs/arbeit/README.md`). Nie zwei Sitzungen im selben Ordner. Der Hauptordner bleibt auf `main` und gehört dem Auftraggeber.
3. **Jeder Strang ändert nur seine Dateien** (Tabelle unten). In gemeinsame Dateien nur über die vorbereiteten Einhängestellen `weltKnopf()` und `offlineKarte()`. Brauchst du etwas von einem anderen Strang, schreibe es unter „Wünsche" in deine Strangdatei.
4. **`main` ändert nur der Auftraggeber**, oder eine Sitzung auf dessen ausdrückliche Anweisung, und nur nach grünem Qualitätstor. Pushen nur mit Freigabe. Dauerfreigabe des Auftraggebers vom 16.12.2026 für die Integrationssitzung: Jede Version, die Neues bietet und deren Qualitätstor ganz grün ist, wird veröffentlicht (Ablauf in `STATUS.md`); Stränge pushen weiterhin nicht selbst.
5. **Vor jeder neuen Aufgabe:** `git fetch --all --prune`, dann `git merge main`. So bleiben Stränge nah beieinander und Konflikte klein.
6. **Qualitätstor vor jedem Commit:** `npm test`. Vor dem Zusammenführen zusätzlich `npm run pruefe:paket` und `npm run test:e2e`. Ein roter Test wird behoben, nicht übersprungen.
7. **Strangdatei pflegen:** `docs/arbeit/<strang>.md` (Stand, Nächster Schritt, Blockiert durch, Wünsche) spätestens im Abschlusscommit des Strangs aktualisieren und immer dann, wenn man den Strang für längere Zeit verlässt. Die Pläne führen es als letzte Aufgabe.
8. **Gesprochene Texte:** Jeder geänderte Satz braucht eine neue Aufnahme (Dateiname = Hash des Textes, Verfahren in `STATUS.md`). Neue Texte bleiben ungesprochen, solange ihr Raum `fertig:false` hat. `fertig:true` setzt nur der Auftraggeber.
9. **Erzeugte Dateien nie von Hand ändern oder mergen:** `paket.json` und die Zeile `const VERSION=…` in `sw.js`. Nach jeder Änderung an Code, Bildern oder Aufnahmen `npm run paket`. Nach einem Merge neu erzeugen, nicht Konflikte auflösen.
10. **HTML nur über `setHTML`**, das Ausführbares entfernt. Orte, Leiste und Karte sind per Tastatur bedienbar und beschriftet.
11. **Keine fremden Anfragen.** Schriften, Bilder und Skripte liegen im Projekt. Fotos und Aufnahmen nur mit freier Lizenz, Urheber in `data.js` (`CREDITS`) und `docs/medien.md`.
12. **Der Entwurf gilt.** Eine Abweichung vom Entwurf wird nicht stillschweigend gemacht, der Auftraggeber entscheidet; Änderungen am Entwurf stehen in einem eigenen Commit.
13. **Deutsch** für Texte, Bezeichner und Commit-Nachrichten, wie bisher. Die Version steht als `?v=` an den Skripten in `index.html` und folgt der semantischen Versionierung `Haupt.Neben.Fehler` (bis alle vier Akte fertig sind `0.x.y`): Die Integrationssitzung zählt bei einer Veröffentlichung mit Neuem die mittlere Zahl hoch, bei reinen Korrekturen die letzte, und hängt `-alpha` an, solange das Neue noch nicht durchgeprüft ist; Stränge ändern die Version nicht.

## Qualitätstor
```sh
npm test                 # tests/check.js und alle tests/*.test.js
npm run pruefe:paket     # paket.json und sw.js passen zum Ordnerinhalt
npm run test:e2e         # Browser-Tests (Playwright, eigener Port je Ordner)
```
Erstmals pro Arbeitsordner `npm install`; fehlt der Browser für die Tests, einmal `npx playwright install chromium`. Zum Spielen: `python3 -m http.server <Port>` im Ordner. Jeder Arbeitsordner nimmt einen anderen Port (kern 8001, ansicht 8002, offline 8003, medien 8004). Der Service Worker ist auf `localhost` aus, mit `?sw=1` an der Adresse an; danach bleibt er auf diesem Port an (Merkzeichen `nuss-sw` im `localStorage`), bis die Website-Daten gelöscht werden.

## Dateien
| Strang | Dateien |
|---|---|
| kern | `welt.js`, `pruefung.js`, `raeume.js`, `tests/welt.test.js`, `tests/pruefung.test.js`, `tests/raeume.test.js`, `tests/raeume-akt1.test.js`, `tests/raeume-akt2.test.js`, `tests/raeume-hilfen.js`, `tests/vertonung.test.js`, `tests/beispielwelt.js` |
| ansicht | `ansicht.js`, `welt.css`, `img/held.svg`, `tests/ansicht.test.js`, `tests/e2e/prototyp.spec.js`, `tests/e2e/akt1.spec.js`, `tests/e2e/akt2.spec.js`, `tests/e2e/mobil.spec.js` |
| offline | `sw.js`, `offline.js`, `tools/paket.js`, `paket.json`, `tests/paket.test.js`, `tests/offline.test.js`, `tests/e2e/offline.spec.js` |
| medien | `img/**` (außer `img/held.svg`), `audio/**`, `docs/medien.md` |
| gemeinsam (nur Auftraggeber oder Absprache) | `app.js`, `data.js`, `index.html`, `README.md`, `CLAUDE.md`, `package.json`, `package-lock.json`, `tests/check.js`, `docs/arbeit/README.md`, `playwright.config.js`, `AGENTS.md`, `STATUS.md`, `ROADMAP.md`, `docs/superpowers/**` |

Die Dateien der Stränge `kern`, `ansicht`, `offline` folgen den Plänen in `docs/superpowers/plans/` (Verlauf, der Code im Repository ist maßgeblich). Die Spielregeln stehen in `welt.js`, der Inhalt in `raeume.js`, die Darstellung in `ansicht.js`. Die Kapitel der bisherigen Reise liegen in `data.js` und `app.js` und bleiben, bis der Prototyp überzeugt.

## Dokumente aktuell halten
| Was | Wo | Wann |
|---|---|---|
| Stand, Befehle, Offenes | `STATUS.md` | nach jeder größeren Arbeit, durch den Auftraggeber oder nach Absprache |
| Fahrplan der Teile | `ROADMAP.md` | wenn ein Teil beginnt oder fertig ist |
| Stand je Strang | `docs/arbeit/<strang>.md` | nach jeder Aufgabe, im selben Commit |
| Entwurf, Pläne | `docs/superpowers/` | nur auf Anweisung des Auftraggebers |
| Herkunft von Bildern und Aufnahmen | `docs/medien.md` | bei jedem neuen Medium |
