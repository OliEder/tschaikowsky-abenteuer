# Tschaikowsky-Abenteuer – Stand 2026-12-13

Lern-App zu Tschaikowskis „Nussknacker“ und den Orchesterinstrumenten für den Musikunterricht der 4. Klasse an einer bayerischen Grundschule.

## Karte
- Spielen: https://olieder.github.io/tschaikowsky-abenteuer/ (GitHub Pages, Branch `main`, Wurzelordner).
- `data.js` – Inhalt: Kapitel `CH[]` mit Schritten, Instrumente `INSTR`, Tänze `STUECKE`, Fragen `QUIZ`. Koordinaten 160×100.
- `app.js` – Ablauf, Rätsel, Spiele (`GAMES`), Seiten. `index.html` – Gerüst und CSS; bei Änderungen an JS `?v=` hochzählen.
- `audio/vo/` eine Datei je Text, Name = Hash (`hash()` in app.js). `audio/instr/`, `audio/nk/` Ausschnitte. Binär, nicht lesen.
- `img/` KI-erzeugte Hintergründe und Porträt, `harfe.svg`.
- `img/fig/` Figuren (KI, Grün freigestellt), `CREDITS` am Ende von `data.js`.
- `tests/check.js`, Entwurf in `docs/superpowers/specs/`.
- Spielstand: localStorage `nuss-v2`.

## Text ändern
Jeder geänderte Text braucht eine neue Sprachaufnahme. Stimmen (Artlist): Erzählerin „Susi“, Pip „Curiosity“, Tschaikowski „Professor“, Mäusekönig „Keen“ (nachträglich tiefer: `asetrate=44100*0.9,atempo=1.08`). Mehrere Sätze in einem Auftrag mit `<break time="2.0s" />` trennen und an den Pausen schneiden (ffmpeg `silencedetect`, -35 dB).

## Erledigt
- Geschichte mit Schlüsselrätseln, Vertonung, sieben Minispiele, Orchesterkunde mit Klang, Üben-Bereich.
- Alle Kapitel und Spiele per Skript im Browser durchgespielt, Handyformat geprüft.

- Umbau nach erstem Test: Spielansicht im Querformat, Figuren beim Sprechen, Dialoge laufen selbst weiter (Pause, Überspringen, abschaltbar), größere Mäuse mit Schild, „Spiele langsamer“, echte Instrumentenaufnahmen.
- Violine ist ein Einzelton aus VSCO: die auf Commons gefundene Bach-Aufnahme nennt als Spieler einen Gitarristen.

## Offen
- Aussprache der Sprachaufnahmen und die Klangausschnitte anhören (bisher nur technisch geprüft).
- Auf einem echten Handy testen (Ton).
- Lizenzbedingungen von Artlist für die Weitergabe der KI-Stimmen und -Bilder prüfen.
- Inhalte mit den Unterrichtsmaterialien abgleichen (lagen nicht vor).
- Uraufführung 18.12.1892 (Bachtrack) vs. 17.12. (EBSCO); im Text steht der 18.
- Einsatzstellen von Oboe, Fagott, Trompete sind nach Spektrogramm gewählt, bitte anhören.
- Gute Aufnahmen für Violine, Bratsche, Kontrabass, Harfe, Piccolo, Posaune, Tuba, Trommeln, Glockenspiel.
- Playwright-Test; vollständige Barrierefreiheitsprüfung.

## Testen
`node tests/check.js`, dann `python3 -m http.server` im Ordner und im Browser spielen.
