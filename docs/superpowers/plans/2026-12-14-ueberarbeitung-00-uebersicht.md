# Spielwelt-Überarbeitung, Prototyp 2 (Akt-1-Ausschnitt): Übersicht

> **Für Ausführende:** Nutze superpowers:subagent-driven-development (empfohlen) oder superpowers:executing-plans, um die Pläne Aufgabe für Aufgabe abzuarbeiten. Die Schritte haben Kästchen (`- [ ]`). Regeln für mehrere Sitzungen: `AGENTS.md`. Dein Strang und dein Plan stehen unten.

**Ziel:** Ein spielbarer Ausschnitt des ersten Akts (Markt, Theater, Buchladen), der alle neuen Mechaniken zeigt: Karte als Mittelpunkt, Orte und Menschen mit Zustand, Gespräche mit Auswahl, Hören-Orte, Notizbuch, das Notenrätsel „Welches Stück passt?“ und Pips Irrweg. Kinder und der Auftraggeber spielen ihn, bevor das fertige Drehbuch (Texte, Aufnahmen) geschrieben wird.

**Architektur:** Die Regeln bleiben datengetrieben in `welt.js` (ohne DOM, in Node testbar), der Inhalt in `raeume.js` (jetzt mit `KATALOG` und neuer `KARTE`), die Darstellung in `ansicht.js` und `welt.css`. Es entstehen **keine neuen Skripte im Browser**, daher keine Änderung an `index.html` außer dem Hochzählen von `?v=` bei der Zusammenführung.

**Technik:** JavaScript ohne Build, `node --test` für Unit-Tests, Playwright (Chromium) für Browser-Tests, SoundCraft und `ffmpeg` für den Klang.

Grundlagen: Entwurf `docs/superpowers/specs/2026-12-14-spielwelt-ueberarbeitung-design.md`, Gerüst `docs/superpowers/specs/2026-12-14-drehbuch-geruest.md`.

> **Reihenfolge, Zwischenstände und Agenten:** verbindlich in `2026-12-14-ueberarbeitung-06-ablauf-und-agenten.md` (Bildmaterial zuerst, Sprache zuletzt, früh testbare Stände, Spuren für weitere Agenten). Die Tabelle unten nennt die Aufgaben, die Phasen stehen dort.

---

## Umfang von Prototyp 2

**Drin (Akt 1 ohne zweites Blatt):**
- **Stationen** Weihnachtsmarkt, Theater (Büro und Arbeitszimmer), Buchladen; Karte als Mittelpunkt, alle drei von Anfang an betretbar.
- **Zustand:** Kalender im Büro (Wissen „1892“, Verweis aufs Notizbuch, bis das Zahlenschloss gelöst ist), Bild im Büro (Pips Irrweg, Zusatzwissen).
- **Hören-Orte:** Drehorgel (Marsch), Spieluhr (Blumenwalzer), Musikdose im Buchladen (Zuckerfee). Das Notizbuch zeigt die Melodie zuerst ohne Namen.
- **Gespräche mit Auswahl:** Tschaikowski (nennt die Melodien beim Namen, Lebenslauf), Buchhändler (Hoffmann, Ballett).
- **Rätsel „Welches Stück passt?“** am Klavier: Notenblatt mit Summen, Ausschnitte 1 bis 3 ohne Namen. Es braucht alle drei gehörten Stücke, damit man in der Stadt herumkommen muss.
- **Notizbuch** mit Reitern Melodien, Gelernt, Fragen, immer erreichbar.
- **Ziel:** das erste Notenblatt auf dem Pult.

**Nicht drin (später):** Rätselart „Die andere Hälfte“, Celesta-Aufgabe, Instrumentensammlung und Reiter „Orchester“, verwehtes Blatt, zweites Blatt (Bilderfolge), allgemeine Antwort-Pools je Art, Akte 2 bis 4, Spieler im Anime-Stil (Entwurf C).

**Abweichungen vom Vorschlag im Entwurf (bitte mit der Freigabe bestätigen):**
1. Dritte Station ist der **Buchladen** statt des Instrumentenbauers. Das passt zum Gerüst (Akt 1), der Instrumentenbauer folgt mit Akt 3.
2. Der **Katalog** liegt in `raeume.js` statt in einer neuen Datei `katalog.js`, ebenso der Notizbuch-Teil in `welt.js`. So braucht kein neues Skript in `index.html`.
3. Die **Oberfläche** bleibt in `ansicht.js` und `welt.css`, die dadurch wachsen. Eine Aufteilung in eigene Skripte wäre später eine Zeile je Skript in `index.html`.

## Aufgaben und Reihenfolge

| ID | Strang | Aufgabe | wartet auf |
|---|---|---|---|
| K7 | kern | Karte: Stationen, Wege, kürzester Weg, Ausgang `ziel:'karte'`, Reise | – |
| K8 | kern | Suchlauf: nur wirksame Flaggen im Zustandsschlüssel | – |
| K9 | kern | Hören-Orte, Katalog, Notizbuch-Ableitung, Zähler | K7 (Prüfung) |
| K10 | kern | Pips Irrweg (`irre`) | – |
| K11 | kern | Rätselart `passt`: Datenprüfung | K9 |
| K12 | kern | Inhalt des Akt-1-Ausschnitts, Noten der drei Melodien | K7 bis K11 |
| M1 | medien | Klangprobe (Auftraggeber hört und entscheidet) | Zustimmung zum Download |
| M2 | medien | Platzhalterbild Buchladen, Rendern der Summen-Dateien | M1, K12 (Noten) |
| A5 | ansicht | Reaktionen, Wissen, Hören in der Ansicht, „Notiert“-Hinweis | K9 |
| A6 | ansicht | Notizbuch (Knopf, Fenster, Reiter) und Notenbild | K9 |
| A7 | ansicht | Gespräche mit Auswahl | – |
| A8 | ansicht | Karte als Mittelpunkt | K7 |
| A9 | ansicht | Rätsel „Welches Stück passt?“ | K11 |
| A10 | ansicht | Browser-Tests des Akt-1-Ausschnitts | K12 |
| M0 | medien | Stilprobe: vier Bilder, Entscheidung G0 (Aufgabe steht in -06-) | – |
| M3 | medien | Bildmaterial Welle 1: Spieler in zwei Ausführungen, Szenen, Karte, Buchhändler (-06-) | G0 |
| A0 | ansicht | Spielerwahl und neuer Held (-06-) | M3 (Spielerbilder) |
| Z | Auftraggeber | Zusammenführen: gemeinsame Dateien, `?v=`, Paket, Prüfungen | alle |
| V | Sprache | Aufnahmen erzeugen, erst wenn Texte, Bilder und Klang feststehen (-06-) | alle, zuletzt |

`kern` beginnt mit K7, K8 und K10 (unabhängig), dann K9, K11, K12. `ansicht` beginnt mit A7 und A6 (nur das Notenbild), dann A5, A8, A9 und A10, sobald die Daten aus `kern` da sind (`git merge strang/kern`). `medien` beginnt mit M1. Jeder Strang arbeitet nur in seinem Worktree (`.worktrees/<strang>`), Port 8001 kern, 8002 ansicht, 8004 medien. Vor jeder neuen Aufgabe: `git fetch --all --prune`, `git merge main`, bis `design/ueberarbeitung` in `main` ist auch `git merge design/ueberarbeitung`.

Pläne je Strang: `2026-12-14-ueberarbeitung-02-kern.md`, `2026-12-14-ueberarbeitung-03-ansicht.md`, `2026-12-14-ueberarbeitung-05-medien.md`. Der Strang `offline` hat keine eigenen Aufgaben (Paket neu erzeugen bei Z).

## Gemeinsame Änderungen (mit der Freigabe dieses Plans abgesprochen)
Nur durch den Auftraggeber oder die Integrationssitzung (Aufgabe Z), nie in einem Strang:
1. `app.js`, Tabelle `FIG`: Eintrag für den Sprecher `B` (Buchhändler) mit vorläufigem Bild, zum Beispiel `B:['erz','l']`; `data.js`, Tabelle `WHO`: `B:['📚','Buchhändler']`. Ohne beides stürzt die Sprechblase bei `B|…` ab. `tests/check.js` danach laufen lassen.
2. `AGENTS.md`, Tabelle „Dateien“: Zeile `ansicht` um `tests/e2e/akt1.spec.js` ergänzen.
3. `index.html`: `?v=` von `raeume.js`, `welt.js`, `ansicht.js` (und `welt.css`) hochzählen.
4. `npm run paket`, nie von Hand in `paket.json` und `sw.js` mischen.
5. `data.js`, `CREDITS`: Einträge für die zehn Instrumente aus VSCO 2 CE und für jede neue Klangquelle nachtragen (Regel 11).

## Fertig, wenn (Prototyp 2)
- `npm test`, `npm run pruefe:paket` und `npm run test:e2e` sind grün.
- Der Lösbarkeitstest beweist: lösbar, keine Sackgasse, jeder Ort erreichbar, alle Räume besucht.
- Ein Kind kann in beliebiger Reihenfolge Markt, Büro und Buchladen besuchen, hört drei Stücke, findet Kalender, Schlüssel und die beiden Blatthälften, löst das Klavier-Rätsel und legt das Blatt auf das Pult.
- Das Notizbuch ist jederzeit offen, zeigt die Melodien erst ohne, dann mit Namen und gibt Verweise statt Wiederholungen.
- Der Auftraggeber hat die Klangprobe gehört und entschieden, die Summen-Dateien liegen im Projekt.
- Spieltest auf einem iPad ohne Internet und mit zwei bis drei Kindern (M1 in `ROADMAP.md`).

## Danach (nicht in diesem Plan)
Art 2 und Celesta-Aufgabe (Akt 3), Instrumentensammlung, zweites Blatt, Akte 2 bis 4, Pools für allgemeine Antworten je Art, Entwurf C (Spieler), zweite Stufe des Drehbuchs mit Texten und Aufnahmen nach dem Kindertest.
