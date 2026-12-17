# AGENTS.md

## Was das hier ist
Lernspiel zu Tschaikowskis „Nussknacker" und den Orchesterinstrumenten für den Musikunterricht der 4. Klasse in Bayern. Statische Seite ohne Build, ausgeliefert von GitHub Pages (Branch `main`). Keine fremden Anfragen, kein Tracking. Es ist keine Bibliothek und keine App mit Server. Stand: Umbau von der Kapitelliste zum Adventure („Spielwelt“). Der Prototyp ist gebaut und in `main`, nach dem ersten Test wird der Entwurf überarbeitet (`STATUS.md`, „Offen“).

## Jede Sitzung beginnt hier
1. `STATUS.md` (Karte, Befehle, Offenes), dann `ROADMAP.md`, dann `docs/arbeit/<dein Strang>.md`.
2. Entwurf: `docs/superpowers/specs/2026-12-13-spielwelt-design.md`. Dein Plan: `docs/superpowers/plans/2026-12-13-spielwelt-00-uebersicht.md` und die Datei deines Strangs darin.
3. Nicht lesen, sondern suchen: `audio/` (Binärdateien), `img/`, `package-lock.json`, `paket.json`.

## Stufen
| Stufe | Branch | Wer schreibt | Tor |
|---|---|---|---|
| Produktion | `main` | nur die Integration, per `git merge --ff-only` und Tag | ganzes Tor samt Browser-Tests |
| Nächste Version | `integration/prototyp` | Integration (Merges, gemeinsame Dateien, Version) | ganzes Tor vor jedem Push nach `main` |
| Entwicklung | `strang/<name>`, `design/<name>` | je eine Sitzung | `npm test` vor jedem Commit |

`npm run stand` zeigt alle Branches gegenüber `main`. Ein Branch, der ganz in `main` ist und ruht, wird samt Arbeitsordner gelöscht; das entscheidet der Auftraggeber.

## Regeln
1. **Ein Strang pro Sitzung, ein Branch pro Strang.** Stränge: `kern`, `ansicht`, `offline`, `medien`, `werkstatt`. Branch `strang/<name>`. Nie direkt auf `main` arbeiten. GitHub Pages liefert `main` aus, und zwei Sitzungen auf einem Branch überschreiben sich.
2. **Ein Arbeitsordner pro Sitzung** unter `.worktrees/<strang>`, angelegt mit `git worktree add` (`docs/arbeit/README.md`). Nie zwei Sitzungen im selben Ordner. Der Hauptordner bleibt auf `main` und gehört dem Auftraggeber.
3. **Jeder Strang ändert nur seine Dateien** (Tabelle unten). In gemeinsame Dateien nur über die vorbereiteten Einhängestellen `weltKnopf()` und `offlineKarte()`. Brauchst du etwas von einem anderen Strang, schreibe es unter „Wünsche" in deine Strangdatei.
4. **`main` ändert nur der Auftraggeber**, oder eine Sitzung auf dessen ausdrückliche Anweisung, und nur nach grünem Qualitätstor. Pushen nur mit Freigabe. Dauerfreigabe des Auftraggebers vom 16.12.2026 für die Integrationssitzung: Jede Version, die Neues bietet und deren Qualitätstor ganz grün ist, wird veröffentlicht (Ablauf in `STATUS.md`); Stränge pushen weiterhin nicht selbst.
5. **Vor jeder neuen Aufgabe:** `git fetch --all --prune`, dann `git merge main`. So bleiben Stränge nah beieinander und Konflikte klein.
6. **Qualitätstor vor jedem Commit:** `npm test`. Vor dem Zusammenführen zusätzlich `npm run pruefe:paket` und `npm run test:e2e`. Ein roter Test wird behoben, nicht übersprungen.
7. **Strangdatei pflegen:** `docs/arbeit/<strang>.md` (Stand, Nächster Schritt, Blockiert durch, Wünsche) spätestens im Abschlusscommit des Strangs aktualisieren und immer dann, wenn man den Strang für längere Zeit verlässt. Die Pläne führen es als letzte Aufgabe.
8. **Gesprochene Texte:** Jeder geänderte Satz braucht eine neue Aufnahme (Dateiname = Hash des Textes, Verfahren in `STATUS.md`). Neue Texte bleiben ungesprochen, solange ihr Raum `fertig:false` hat. `fertig:true` setzt nur der Auftraggeber.
9. **Erzeugte Dateien nie von Hand ändern oder mergen:** `paket.json`, die Zeile `const VERSION=…` in `sw.js`, `docs/drehbuch.md`, `docs/drehbuch.html`, der Block zwischen `<!-- stand:anfang -->` und `<!-- stand:ende -->` in `README.md` und `STATUS.md` und der Block der `<script>`-Zeilen zwischen `<!-- skripte:anfang -->` und `<!-- skripte:ende -->` in `index.html` (Quelle: `skripte.json`, die Skripte in Ladereihenfolge; ein neues Skript trägt man dort ein und führt `npm run doku` aus). Nach jeder Änderung an Code, Bildern oder Aufnahmen `npm run paket` und `npm run doku`. Nach einem Merge neu erzeugen, nicht Konflikte auflösen. `npm test` ist rot, solange ein erzeugtes Dokument veraltet ist; das gilt auf jeder Stufe. Einmal je Klon `git config core.hooksPath tools/hooks` schaltet die Prüfung vor jedem Commit ein.
10. **HTML nur über `setHTML`**, das Ausführbares entfernt. Orte, Leiste und Karte sind per Tastatur bedienbar und beschriftet.
11. **Keine fremden Anfragen.** Schriften, Bilder und Skripte liegen im Projekt. Fotos und Aufnahmen nur mit freier Lizenz, Urheber in `data.js` (`CREDITS`) und `docs/medien.md`.
12. **Der Entwurf gilt.** Eine Abweichung vom Entwurf wird nicht stillschweigend gemacht, der Auftraggeber entscheidet; Änderungen am Entwurf stehen in einem eigenen Commit.
13. **Deutsch** für Texte, Bezeichner und Commit-Nachrichten, wie bisher. Die Version steht an einer Stelle: am Link des Stylesheets in `index.html` (`welt.css?v=…`); `npm run doku` übernimmt sie in den Skript-Block. Sie folgt der semantischen Versionierung `Haupt.Neben.Fehler` (bis alle vier Akte fertig sind `0.x.y`): Die Integrationssitzung zählt bei einer Veröffentlichung mit Neuem die mittlere Zahl hoch, bei reinen Korrekturen die letzte, und hängt `-alpha` an, solange das Neue noch nicht durchgeprüft ist; Stränge ändern die Version nicht.
14. **Mechaniken und Rätsel:** Vor jedem neuen Rätsel stehen im Entwurf des Akts oder in `docs/entscheidungen.md` kurze Antworten: Warum diese Mechanik, was ist ihr Auftrag? Was lernt das Kind für das Fach? Wie macht sie Spaß? Wiederholen die Kinder sie gern, gibt sie einen Anreiz, das Spiel noch einmal zu spielen? Können die Kinder stolz sein, etwas gemeistert zu haben? Können sie sich daran messen? Gibt es eine bekannte Mechanik, die wenig Erklärung braucht? Einmalig oder wiederholbar und steigerbar? Wie kommt ein Kind weiter, das sie nicht meistert? Dann wird einer von drei Wegen gewählt: direkt einbauen (passt es überhaupt ins Spiel?), ersten Aufschlag einbauen, oder außerhalb rund machen in `werkstatt/<name>/` (eigene Seite, wird ausgeliefert, nicht im Paket) und erst nach Freigabe des Auftraggebers einbauen. Wird eine vorhandene Mechanik überarbeitet, gilt immer die Werkstatt.
15. **Immer ein Weg weiter:** Kein Rätsel hindert ein Kind am Weiterspielen. Jede Mechanik hat einen zweiten Weg, der Aufwand kostet (kein „Überspringen“, keine Lösung, die nach Fehlversuchen von selbst erscheint) und nicht beschämt (kein Text nennt ihn leichter, die Aufgabe zählt als gelöst wie sonst). Er macht die Mechanik leichter (beim Mittippen das Tempo) oder ist ein anderer Lösungsweg; ein anderer Lösungsweg liegt in der Welt wie ein Versteck und bringt etwas Eigenes mit, das Kinder auf dem ersten Weg nicht bekommen. Rätsel, an denen der Fortschritt hängt (wie das lose Plakat), haben keinen zweiten Weg: An ihnen kann man nicht scheitern, und was auf eine falsche Antwort folgt, gehört für alle zum Rätsel und fühlt sich nicht nach Sonderhilfe an (kein „Ich helfe dir“, kein Zähler für Fehlversuche). Der Entwurf markiert sie als „unabdingbar“.
16. **Konzeptfragen:** Offene Fragen zu Konzept und Anforderungen klärt die Koordination vor dem Bau mit dem Auftraggeber: eine Frage nach der anderen, zwei bis vier Antworten zur Auswahl, mit Empfehlung. Die Entscheidung kommt am selben Tag nach `docs/entscheidungen.md`.

## Qualitätstor
```sh
npm test                 # pruefe:doku (Block „Stand“, Drehbuch), tests/check.js und alle tests/*.test.js
npm run doku             # Drehbuch und Block „Stand“ neu erzeugen
npm run pruefe:paket     # paket.json und sw.js passen zum Ordnerinhalt
npm run test:e2e         # Browser-Tests (Playwright, eigener Port je Ordner): erst kurz, dann durchspiel, rund 8 Minuten
npm run test:e2e:kurz    # alle Dateien außer den langen Durchspielen (423 Tests, rund 3 Minuten)
npm run test:e2e:durchspiel  # nur durchspiel-akt1 bis -akt4 (12 Tests, rund 5 Minuten); läuft allein, weil nebenher belastete Rechner die Zeitgrenze (bis 600 s) reißen
npx playwright test tests/e2e/raetsel/   # nur ein Bereich (eine Datei oder ein Ordner); am Ende steht die Zahl der Tests je Datei
```
Erstmals pro Arbeitsordner `npm install`; fehlt der Browser für die Tests, einmal `npx playwright install chromium`. Zum Spielen: `python3 -m http.server <Port>` im Ordner. Jeder Arbeitsordner nimmt einen anderen Port (kern 8001, ansicht 8002, offline 8003, medien 8004, werkstatt 8005). Der Service Worker ist auf `localhost` aus, mit `?sw=1` an der Adresse an; danach bleibt er auf diesem Port an (Merkzeichen `nuss-sw` im `localStorage`), bis die Website-Daten gelöscht werden.

## Dateien
| Strang | Dateien |
|---|---|
| kern | `welt.js`, `pruefung.js`, `raeume/**` (der Inhalt, eine Datei je Raum; `raeume.js` im Wurzelordner ist nur der Einstieg für Node), `raeume.js`, `tests/welt.test.js`, `tests/pruefung.test.js`, `tests/raeume.test.js`, `tests/raeume-akt1.test.js`, `tests/raeume-akt2.test.js`, `tests/raeume-hilfen.js`, `tests/vertonung.test.js`, `tests/beispielwelt.js` |
| ansicht | `ansicht/**` (die Darstellung in Teilen, je Bereich eine Datei, Karte in `STATUS.md`; `ansicht.js` im Hauptordner ist nur noch der Einstieg für Node), `welt.css`, `img/held.svg`, `tests/ansicht.test.js`, `tests/e2e/**` außer `tests/e2e/offline.spec.js` (die Browser-Tests, je Bereich eine Datei, gemeinsame Hilfen in `tests/e2e/hilfen/`; Zuordnung der Dateien zu den Bereichen der Darstellung in `STATUS.md`) |
| werkstatt | `werkstatt/**`, `tests/werkstatt-*.test.js`, `docs/arbeit/werkstatt.md` (Mechaniken, die außerhalb des Spiels erprobt werden, Regel 14; ins Spiel baut sie `ansicht` ein) |
| offline | `sw.js`, `offline.js`, `tools/paket.js`, `paket.json`, `tests/paket.test.js`, `tests/offline.test.js`, `tests/e2e/offline.spec.js` |
| medien | `img/**` (außer `img/held.svg`), `audio/**`, `docs/medien.md` |
| gemeinsam (nur Auftraggeber oder Absprache) | `app.js`, `data.js`, `index.html`, `README.md`, `CLAUDE.md`, `package.json`, `package-lock.json`, `tests/check.js`, `skripte.json`, `tools/skripte.js`, `tools/lade.js`, `tools/stand.js`, `tools/drehbuch.js`, `tests/skripte.test.js`, `tests/lade.test.js`, `tools/hooks/**`, `tests/stand.test.js`, `docs/arbeit/README.md`, `playwright.config.js`, `AGENTS.md`, `STATUS.md`, `ROADMAP.md`, `docs/superpowers/**` |

Die Dateien der Stränge `kern`, `ansicht`, `offline` folgen den Plänen in `docs/superpowers/plans/` (Verlauf, der Code im Repository ist maßgeblich). Die Spielregeln stehen in `welt.js`, der Inhalt in `raeume/` (je Raum eine Datei `raeume/<raum>.js`, dazu `gegenstaende.js`, `saetze.js`, `katalog.js`, `karte.js`, `akte.js`; die Ladereihenfolge steht in `skripte.json`; `raeume.js` führt sie nur für Node aus), die Darstellung in `ansicht/` (je Bereich eine Datei: Laufen `figuren.js`, Tasche `tasche.js`, Notizbuch `notizbuch.js`, eine Datei je Rätselart unter `ansicht/raetsel/` und so weiter; die Ladereihenfolge steht in `skripte.json`; `ansicht.js` führt sie nur für Node aus). Wer an einem Bereich arbeitet, liest nur dessen Datei (Karte in `STATUS.md`). Die Kapitel der bisherigen Reise liegen in `data.js` und `app.js` und bleiben, bis der Prototyp überzeugt.

## Dokumente aktuell halten
| Was | Wo | Wann |
|---|---|---|
| Stand, Befehle, Offenes | `STATUS.md` | nach jeder größeren Arbeit, durch den Auftraggeber oder nach Absprache |
| Fahrplan der Teile | `ROADMAP.md` | wenn ein Teil beginnt oder fertig ist |
| Stand je Strang | `docs/arbeit/<strang>.md` | nach jeder Aufgabe, im selben Commit |
| Entwurf, Pläne | `docs/superpowers/` | nur auf Anweisung des Auftraggebers |
| Herkunft von Bildern und Aufnahmen | `docs/medien.md` | bei jedem neuen Medium |
| Verbrauch an Credits und Tokens | `docs/kosten.md` | nach jeder Sitzung mit Erzeugungen oder Agenten, durch die Integration |
| Block „Stand“, Drehbuch | `README.md`, `STATUS.md`, `docs/drehbuch.*` | `npm run doku` nach jeder Änderung, geprüft von `npm test` |
