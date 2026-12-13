# Geschichte, Vertonung und Spiele

## Ziel
Das Lernen soll nebenbei passieren: eine zusammenhängende Geschichte, deren Fakten später als Schlüssel für Rätsel dienen; alles vertont; Orchesterinstrumente mit Name, Familie und Klang. Lieber etwas mehr Stoff als zu wenig.

## Ansätze
1. **Quiz-Kapitel um Ton ergänzen** – schnell, bleibt aber ein Abfragebogen.
2. **Lineare Geschichte mit Spielen (gewählt)** – Mäusekönig stiehlt die Notenblätter, pro Kapitel eines zurück. Fakten fallen in der Erzählung und öffnen später Schlösser.
3. **Neubau mit Spiele-Framework** – mehr Effekte, aber zu viel Aufwand für den Nutzen.

## Umbau nach dem ersten Test
Rückmeldung: „Weiter“-Knöpfe unterbrechen den Spielfluss, keine sichtbaren Figuren, Mäuse schlecht erkennbar, Instrumente klingen synthetisch, Zweifel an der Barrierefreiheit, Querformat gewünscht.

Ansätze: eine Spiele-Engine (ScummVM spielt nur vorhandene Spiele ab; ein Engine-Wechsel kostet viel und erschwert Vorlesehilfen) oder **die eigene App umbauen (gewählt)**.

## ARC42-Aktualisierungen
**Randbedingungen:** statische Seite auf GitHub Pages, keine fremden Anfragen, Querformat auf dem Handy.

**Bausteine**
- `index.html` Gerüst und Stil, `data.js` Inhalt (Kapitel, Instrumente, Fragen, Quellen), `app.js` Ablauf, Rätsel, Spiele.
- `audio/vo/<hash>.mp3` eine Aufnahme je Text; Textänderung heißt: neue Aufnahme. `audio/instr`, `audio/nk` Ausschnitte.
- `img/` Szenen, `img/fig/` Figuren.
- Spielstand und Einstellungen (`auto`, `slow`, `mute`, `open`) in `localStorage` (`nuss-v2`).

**Laufzeitsicht**
- Spielansicht (`.play`): Szene, Figurenebene `#cast`, Feld `#p` mit den Zuständen `talk` (Textbox), `hint` (Hinweis beim Erkunden), `task` (Rätsel, Spiel).
- `dialog()`: nächste Zeile nach Ende der Aufnahme; stumm oder ohne Ton nach einer Lesezeit; Pause, Wiederholen, Überspringen.

**Querschnitt:** HTML nur über `setHTML`, das Ausführbares entfernt.

**Risiken:** GitHub Pages lieferte einmal leere Dateien; nach dem Veröffentlichen jede Datei herunterladen und mit der lokalen vergleichen.

## Tests
- **Unit:** `node tests/check.js` (jeder Text vertont, alle Dateien einschließlich Figuren vorhanden, Antworten eindeutig).
- **Integration:** alle Kapitel per Skript im Browser durchgespielt, Geschicklichkeitsspiele dabei übersprungen; die Mäusejagd einzeln gewonnen. Die übrigen Geschicklichkeitsspiele nach dem Umbau nicht erneut einzeln geprüft.
- **WCAG 2.1 AA:** umgesetzt sind Tastaturbedienung, Beschriftungen, Mitlesetext, Pause, abschaltbares Weiterlaufen, langsamere Spiele, Überspringen, reduzierte Bewegung, Ausweg aus dem Querformat. Eine vollständige Prüfung (Vorlesehilfe, Kontraste, Vergrößerung) fehlt.
- **Playwright E2E:** fehlt noch im Repository.
