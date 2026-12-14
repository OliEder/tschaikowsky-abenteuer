# Spielwelt: Umsetzungsübersicht

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Den Prototyp der Spielwelt (Markt, Theaterbüro, Arbeitszimmer bis zum ersten Notenblatt, offline spielbar) in drei Strängen bauen, die in getrennten Sitzungen unabhängig laufen können.

**Architecture:** Regeln ohne DOM in `welt.js` (in Node getestet), Inhalt als Daten in `raeume.js`, Darstellung in `ansicht.js`, Offline über Service Worker und Paketliste. Die Stränge teilen nur die hier beschriebenen Verträge und berühren verschiedene Dateien.

**Tech Stack:** Klassische Skripte im Browser ohne Build, Node 22 mit `node:test`, Playwright für Browser-Tests, Service Worker und Cache API.

---

## Ausgangslage
Die Grundlage ist erledigt und auf `design/spielwelt` committet: Gerüst-Dateien, Einhängepunkte in `app.js`, `package.json`, Playwright-Konfiguration, `AGENTS.md`, `ROADMAP.md`, `docs/arbeit/`. Aufzeichnung: `2026-12-13-spielwelt-01-grundlage.md`. Entwurf: `docs/superpowers/specs/2026-12-13-spielwelt-design.md`.

## Pläne
| Plan | Strang | Inhalt | wartet auf |
|---|---|---|---|
| `2026-12-13-spielwelt-02-kern.md` | `kern` | Regeln (`welt.js`), Prüfung (`pruefung.js`), Prototyp-Inhalt (`raeume.js`), Tests | nichts |
| `2026-12-13-spielwelt-04-offline.md` | `offline` | Paketliste, Service Worker, Seite, Musikpaket, Browser-Test | nichts |
| `2026-12-13-spielwelt-03-ansicht.md` | `ansicht` | Lauf-Geometrie, Darstellung, Browser-Test | A1 und A2 (Schritte 1 bis 3) nichts, danach `kern` ab Aufgabe K3 |

Die drei Pläne lassen sich in drei Sitzungen gleichzeitig ausführen. Anleitung für die Arbeitsordner: `docs/arbeit/README.md`.

## Verträge zwischen den Strängen

**Ort** (Eintrag in `orte` eines Raums in `raeume.js`):

| Feld | Bedeutung |
|---|---|
| `id`, `art`, `x`, `y`, `cap` | Pflicht. `art`: `ansehen`, `gegenstand`, `figur`, `raetsel`, `ausgang`. Koordinaten 160×100. |
| `lines` | Zeilen `"X|Text"` für ansehen und gegenstand. X ist E (Erzählerin), T (Tschaikowski), P (Pip) oder K (Mäusekönig). |
| `gibt`, `flagge`, `blatt` | Wirkung bei Erfolg: Gegenstand in die Tasche, Flagge setzen, Notenblatt gewinnen. |
| `braucht` | Liste von Flaggen, die gesetzt sein müssen. |
| `mit` | Ein Gegenstand, der in der Leiste angetippt und dann auf den Ort benutzt werden muss. |
| `sperrgrund` | Zeile, die gesprochen wird, wenn es noch nicht geht. |
| `hinweise` | Genau drei Zeilen für Pip (Richtung, Ort, Lösung). |
| `raetsel`, `nach` | Rätsel im Format der Schritte in `data.js` (`code`+`ans`, `choice`+`a`, `hear`+`clip`+`a`, `order`, `pairs`, `game`) und Zeilen nach dem Lösen. |
| `reaktionen` | Bei `figur`: Liste von Zeilen-Listen, reihum. |
| `darstellung`, `ziel` | Bei `ausgang`: `platz`, `tuer` oder `karte`; `ziel:[raum, eingang]`. |

**Raum:** `{titel, bild, fertig, snow?, weg:[[x,y],…], eingaenge:{name:[x,y]}, orte:[…]}`. **Zustand:** `{raum, pos, tasche, flaggen, erledigt, blaetter, stufe}`, gespeichert in `P.welt` (im `localStorage`-Eintrag `nuss-v2`).

**Globale Daten aus `raeume.js`:** `RAEUME`, `KOMBI` (`{a, b, ergibt, lines?, hinweise?}`), `GEGENSTAENDE` (`id → {name, e}`), `KARTE` (`{punkte, pfad, raumPunkt}`), `START`, `ZIEL`.

**Programmierschnittstelle `WELT` (`welt.js`):**

| Aufruf | Ergebnis |
|---|---|
| `WELT.neu(R, start)` | neuer Zustand am Startort |
| `WELT.ausloesen(z, R, id, benutzt)` | `{art:'gesperrt', sperrgrund, fehlt, hatGegenstand}`, `{art:'ausgang', raum, eingang, darstellung}`, `{art:'gegenstand', gibt, blatt, lines}`, `{art:'raetsel', raetsel, ort}`, `{art:'figur', lines}`, `{art:'ansehen', lines}` oder `{art:'leer'}`. Ändert `z`. |
| `WELT.geloest(z, R, id)` | `{art:'geloest', gibt, blatt, lines}` nach einem gelösten Rätsel |
| `WELT.kombinieren(z, K, a, b)` | `{ok:true, ergibt, lines}` oder `{ok:false}` |
| `WELT.hinweis(z, R, K)` | `{text, stufe}` oder `null` |
| `WELT.ort`, `WELT.key`, `WELT.klon`, `WELT.zeilenVon`, `WELT.zeilenKombi` | Helfer |

**Einhängepunkte in `app.js`:** `weltKnopf()` (definiert in `ansicht.js`, aufgerufen am Ende von `map()`) und `offlineKarte(container)` (definiert in `offline.js`, aufgerufen am Ende von `info()`). Beide sind mit `typeof … === 'function'` abgesichert und ändern `app.js` nicht mehr.

**Befehle:** `npm test` (Daten und Unit-Tests), `npm run test:e2e` (Browser, eigener Port je Arbeitsordner), `npm run paket` und `npm run pruefe:paket` (Offline-Paket).

## Zusammenführen und Abnahme (Auftraggeber)
- [ ] Reihenfolge: `strang/kern`, `strang/offline`, `strang/ansicht` nach `main` mischen (Anleitung in `docs/arbeit/README.md`).
- [ ] `npm run paket`, dann `npm test`, `npm run pruefe:paket`, `npm run test:e2e`. Erwartet beim ersten Entwurf: 37 Unit-Tests und 4 Browser-Tests grün. Tatsächlicher Stand nach der Umsetzung: 152 und 39 (siehe „Umsetzungsstand").
- [ ] Nach Freigabe zum Pushen: auf einem iPad die Seite öffnen, unter „Info" auf „Bereit ohne Internet" warten, zum Home-Bildschirm hinzufügen, Flugmodus an, Prototyp spielen. Nach einigen Tagen noch einmal prüfen, ob der Speicher noch da ist.
- [ ] Zwei bis drei Kinder spielen den Prototyp ohne Hilfe. Beobachten, wo sie hängen bleiben. Danach beginnt das Drehbuch (M2 in `ROADMAP.md`).

## Umsetzungsstand (14.12.2026)
Die drei Stränge wurden mit Subagenten ausgeführt (je Aufgabe ein Umsetzer, danach Prüfung auf Plantreue und auf Codequalität, bei Mängeln Behebung und erneute Prüfung). Zusammengeführt im Branch `integration/prototyp`. Ergebnis: 152 Unit-Tests, 39 Browser-Tests (Chromium), `npm run pruefe:paket` grün. Der Prototyp ist lösbar (53 Zustände, keine Sackgasse, jeder Ort erreichbar).

Wichtige Abweichungen vom Plan, alle nach Prüfungen:
- **kern:** `welt.js` gehärtet: Gegenstand muss in der Tasche liegen, eine aufgeschlossene Sperre bleibt offen, `gibt` nur einmal, klare Fehlermeldungen. `pruefung.js` deutlich erweitert: Pflichtfelder, Wertebereiche, Rätselaufbau, Kombinationen, `sperrgrund`-Pflicht, Spieleliste gegen `app.js`, Zustandsschlüssel ohne harmlose Orte (sonst wuchs der Suchlauf exponentiell), Obergrenze `max=50000`, `nie` für unerreichbare Orte. Texte und Lagen des Prototyps korrigiert, Mindestabstand der Tippstellen 20.
- **offline:** `tools/paket.js` prüft `sw.js` zuerst und bricht klar ab; `sw.js` mit testbarer Range-Berechnung, ohne `skipWaiting`, Updates melden sich still; `offline.js` füllt den Speicher bei „Jetzt laden" selbst, Musikabbruch lässt das Grundpaket „bereit"; Browsertest um den Notfall (leerer Speicher) erweitert.
- **ansicht:** Spielstand wird voll geprüft, Karte sperrt die Seite dahinter (`inert`), Rätsel blendet Leiste und Pip aus und hat einen Weg zurück, Tastatur und Fokus, Ziffernblock im niedrigen Querformat, 37 Browsertests.

Bekannt und bewusst offen: Safari und ein echtes iPad sind ungeprüft; Ausgänge mit `gibt`/`blatt` melden den Gegenstand nicht (kein Inhalt nutzt das); die Sterne eines Rätsels lassen sich über ← nach „Richtig!" doppelt zählen (wie in den Kapiteln); kleine Verbesserungen in den Strangdateien unter „Notizen".
