# Spielwelt: Grundlage (erledigt)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Das Projekt so aufsetzen, dass drei Sitzungen in getrennten Strängen arbeiten können, ohne einander in die Dateien zu geraten.

**Architecture:** Gerüst-Dateien mit Export-Zeile für Node, zwei Einhängepunkte in `app.js`, Regeln und Dateibesitz in `AGENTS.md`, Stand je Strang in `docs/arbeit/`.

**Tech Stack:** wie in der Übersicht.

---

Diese Aufgaben sind erledigt und mit dem Commit `gemeinsam: Grundlage für parallele Stränge` auf `design/spielwelt` festgehalten. Der Plan bleibt als Aufzeichnung.

### Aufgabe G1: Konfiguration
- [x] `package.json` mit den Befehlen `test`, `test:e2e`, `paket`, `pruefe:paket` und `@playwright/test` 1.56.1 als Entwicklungsabhängigkeit; `package-lock.json` eingecheckt.
- [x] `.gitignore` um `node_modules/`, `test-results/`, `playwright-report/` ergänzt.
- [x] `playwright.config.js` mit Port je Ordner (aus dem Ordnerpfad abgeleitet, 8100 bis 8899), `reuseExistingServer:false` und `contextOptions:{reducedMotion:'reduce'}`. Reduzierte Bewegung braucht der Test, weil die pulsierenden Rahmen der Orte für Playwright nie „stabil" sind.

### Aufgabe G2: Gerüst und Einhängepunkte
- [x] Leere Dateien `welt.js`, `raeume.js`, `ansicht.js`, `offline.js`, `welt.css`, jeweils mit Export-Zeile für Node, damit Tests der Stränge zuerst fehlschlagen und nicht mit „Datei fehlt" abbrechen.
- [x] `index.html`: Skripte `raeume.js`, `welt.js`, `ansicht.js`, `offline.js` vor `app.js`, `welt.css` im Kopf, `?v=` von 9 auf 10. Die Reihenfolge ist wichtig: `ansicht.js` und `offline.js` müssen vor `app.js` laden, weil `app.js` beim Laden schon `map()` zeichnet.
- [x] `app.js`: `if(typeof weltKnopf==='function')weltKnopf()` am Ende von `map()` und `if(typeof offlineKarte==='function')offlineKarte($('#app'))` am Ende von `info()`.
- [x] Geprüft: Die Seite lädt mit dem Gerüst fehlerfrei, die neun Kapitel erscheinen, `npm test` läuft (0 Tests).

### Aufgabe G3: Regeln und Fahrplan
- [x] `AGENTS.md` (Regeln, Qualitätstor, Dateibesitz je Strang), `CLAUDE.md` (`@AGENTS.md`), `ROADMAP.md`, `docs/arbeit/README.md` und je eine Strangdatei.
- [x] `audit_agents_md.py` gelaufen: keine toten Links. Gemeldet werden nur Pfade, die die Stränge noch anlegen. Nach den Strängen läuft der Befehl sauber.

### Aufgabe G4: Entwurf nachgezogen
- [x] `docs/superpowers/specs/2026-12-13-spielwelt-design.md` präzisiert: `mit` (Gegenstand benutzen) und `braucht` (Flaggen) getrennt, `pruefung.js` neu, Tests laufen mit `node --test`, `?sw=1` für den Service Worker auf `localhost`.
- [x] `STATUS.md`: Karte und Befehle aktualisiert, Uraufführung als geklärt eingetragen.
