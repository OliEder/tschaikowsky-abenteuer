# Tschaikowsky-Abenteuer – Stand 2026-12-13

Lern-App zu Tschaikowskis „Nussknacker“ und den Orchesterinstrumenten für den Musikunterricht der 4. Klasse an einer bayerischen Grundschule.

## Karte
- Spielen: https://olieder.github.io/tschaikowsky-abenteuer/ (GitHub Pages, Branch `main`, Wurzelordner).
- `data.js` – Inhalt: Kapitel `CH[]` mit Schritten, Instrumente `INSTR`, Tänze `STUECKE`, Fragen `QUIZ`. Koordinaten 160×100.
- `app.js` – Ablauf, Rätsel, Spiele (`GAMES`), Seiten. `index.html` – Gerüst und CSS; bei Änderungen an JS `?v=` hochzählen.
- `audio/vo/` eine Datei je Text, Name = Hash (`hash()` in app.js). `audio/instr/`, `audio/nk/` Ausschnitte. Binär, nicht lesen.
- `img/` KI-erzeugte Hintergründe und Porträt, `harfe.svg`.
- `img/fig/` Figuren (KI, Grün freigestellt), `CREDITS` am Ende von `data.js`.
- `tests/check.js`, Entwurf (ARC42, Tests) in `docs/superpowers/specs/`, Medienherkunft in `docs/medien.md`.
- Spielwelt (Umbau zum Adventure, im Aufbau): `welt.js`, `pruefung.js`, `raeume.js`, `ansicht.js`, `welt.css`, `offline.js`, `sw.js`. Regeln für mehrere Sitzungen in `AGENTS.md`, Fahrplan in `ROADMAP.md`, Pläne in `docs/superpowers/plans/`, Stand je Strang in `docs/arbeit/`.
- Spielstand: localStorage `nuss-v2`.

## Text ändern
Jeder geänderte Text braucht eine neue Sprachaufnahme. Stimmen (Artlist): Erzählerin „Susi“, Pip „Curiosity“, Tschaikowski „Professor“, Mäusekönig „Keen“ (nachträglich tiefer: `asetrate=44100*0.9,atempo=1.08`). Mehrere Sätze in einem Auftrag mit `<break time="2.0s" />` trennen und an den Pausen schneiden (ffmpeg `silencedetect`, -35 dB).

## Erledigt
- Geschichte mit Schlüsselrätseln, Vertonung, sieben Minispiele, Orchesterkunde mit Klang, Üben-Bereich.
- Umbau nach dem ersten Test: Spielansicht im Querformat, Figuren beim Sprechen, selbstlaufende Dialoge, größere Mäuse mit Schild, „Spiele langsamer“, echte Instrumentenaufnahmen.
- Nach dem Umbau alle Kapitel per Skript durchgespielt (Geschicklichkeitsspiele übersprungen, Mäusejagd einzeln gewonnen).
- Uraufführung geklärt: 18.12.1892 (heutiger Kalender), nach dem damals in Russland geltenden julianischen Kalender der 6.12. (Wikipedia, Bachtrack). Das 17.12. bei EBSCO nennt keinen Kalender und passt zu keinem von beiden; im Text bleibt der 18.

## Offen
- Auf einem echten Handy testen: Ton, Drehen, Vollbild, Tempo der Dialoge.
- Sprachaufnahmen und Klangausschnitte anhören (bisher nur technisch geprüft), besonders die Einsatzstellen von Oboe, Fagott, Trompete (nach Spektrogramm gewählt).
- Bessere Aufnahmen für Violine, Bratsche, Kontrabass, Harfe, Piccolo, Posaune, Tuba, Trommeln, Glockenspiel.
- Noten fangen, Dirigieren und Melodie nach dem Umbau einzeln durchspielen.
- Spielwelt-Prototyp: Pläne liegen vor, Umsetzung in den Strängen kern, ansicht, offline (Stand in `docs/arbeit/`). Der Playwright-Test für den Prototyp gehört dazu.
- Vollständige Barrierefreiheitsprüfung.
- Lizenzbedingungen von Artlist für die Weitergabe der KI-Stimmen und -Bilder prüfen.
- Inhalte mit den Unterrichtsmaterialien abgleichen (lagen nicht vor).
- Das private claude.ai-Artifact hat den Stand vor der Geschichte.

## Testen
`npm test` (prüft `tests/check.js` und alle `tests/*.test.js`), `npm run test:e2e` (Browser, einmal `npm install`), dann `python3 -m http.server` im Ordner und im Browser spielen. Auf `localhost` ist der Service Worker aus, mit `?sw=1` an der Adresse an.
