# Geschichte, Vertonung und Spiele

## Ziel
Das Lernen soll nebenbei passieren: eine zusammenhängende Geschichte, deren Fakten später als Schlüssel für Rätsel dienen; alles vertont; Orchesterinstrumente mit Name, Familie und Klang. Lieber etwas mehr Stoff als zu wenig.

## Ansätze
1. **Quiz-Kapitel um Ton ergänzen** – schnell, bleibt aber ein Abfragebogen.
2. **Lineare Geschichte mit Spielen (gewählt)** – Mäusekönig stiehlt die Notenblätter, pro Kapitel eines zurück. Fakten fallen in der Erzählung und öffnen später Schlösser.
3. **Neubau mit Spiele-Framework** – mehr Effekte, aber zu viel Aufwand für den Nutzen.

## Aufbau (ARC42: Bausteine)
- `index.html` Gerüst und Stil, `data.js` Inhalt (Kapitel, Instrumente, Fragen), `app.js` Ablauf, Rätsel, Spiele.
- `audio/vo/<hash>.mp3` eine Aufnahme je Text; der Dateiname ist ein Hash des Textes. Textänderung heißt: neue Aufnahme.
- `audio/instr`, `audio/nk` kurze Ausschnitte aus freien Aufnahmen.
- Spielstand in `localStorage` (`nuss-v2`). Keine Server, keine fremden Anfragen.
- HTML wird nur über `setHTML` eingesetzt, das ausführbare Elemente und Attribute entfernt.

## Tests
- Daten/Unit: `node tests/check.js` (jeder Text vertont, alle Dateien vorhanden, Antworten eindeutig).
- Integration und E2E: Durchspielen aller Kapitel und Spiele per Skript im Browser. Ein Playwright-Test im Repo fehlt noch.
- WCAG 2.1 AA: Tastaturbedienung der Szenenorte, Beschriftungen, Mitlesetext, Ton abschaltbar, reduzierte Bewegung. Eine vollständige Prüfung fehlt noch; die Hörspiele sind ohne Gehör nicht lösbar.
