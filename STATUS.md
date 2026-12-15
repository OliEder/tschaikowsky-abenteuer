# Tschaikowsky-Abenteuer – Stand 2026-12-14

Lern-App zu Tschaikowskis „Nussknacker“ und den Orchesterinstrumenten für den Musikunterricht der 4. Klasse an einer bayerischen Grundschule.

## Karte
- Spielen: https://olieder.github.io/tschaikowsky-abenteuer/ (GitHub Pages, Branch `main`, Wurzelordner).
- `data.js` – Inhalt: Kapitel `CH[]` mit Schritten, Instrumente `INSTR`, Tänze `STUECKE`, Fragen `QUIZ`. Koordinaten 160×100.
- `app.js` – Ablauf, Rätsel, Spiele (`GAMES`), Seiten. `index.html` – Gerüst und CSS; bei Änderungen an JS `?v=` hochzählen.
- `audio/vo/` eine Datei je Text, Name = Hash (`hash()` in app.js). `audio/instr/`, `audio/nk/` Ausschnitte. Binär, nicht lesen.
- `img/` KI-erzeugte Hintergründe und Porträt, `harfe.svg`.
- `img/fig/` Figuren (KI, Grün freigestellt), `CREDITS` am Ende von `data.js`.
- `tests/check.js`, Entwurf (ARC42, Tests) in `docs/superpowers/specs/`, Medienherkunft in `docs/medien.md`.
- Spielwelt (Umbau zum Adventure): Regeln `welt.js`, Datenprüfung und Lösbarkeitssuche `pruefung.js` (nur Tests), Inhalt `raeume.js`, Darstellung `ansicht.js` und `welt.css`, Offline `offline.js`, `sw.js`, `tools/paket.js`, `paket.json` (erzeugt mit `npm run paket`). Regeln für mehrere Sitzungen in `AGENTS.md`, Fahrplan in `ROADMAP.md`, Pläne (Verlauf) in `docs/superpowers/plans/`, Stand je Strang in `docs/arbeit/`.
- Spielstand: localStorage `nuss-v2`.

## Text ändern
Jeder geänderte Text braucht eine neue Sprachaufnahme. Stimmen (Artlist): Erzählerin „Susi“, Pip „Curiosity“, Tschaikowski „Professor“, Mäusekönig „Keen“ (nachträglich tiefer: `asetrate=44100*0.9,atempo=1.08`). Mehrere Sätze in einem Auftrag mit `<break time="2.0s" />` trennen und an den Pausen schneiden (ffmpeg `silencedetect`, -35 dB).

## Erledigt
- Geschichte mit Schlüsselrätseln, Vertonung, sieben Minispiele, Orchesterkunde mit Klang, Üben-Bereich.
- Umbau nach dem ersten Test: Spielansicht im Querformat, Figuren beim Sprechen, selbstlaufende Dialoge, größere Mäuse mit Schild, „Spiele langsamer“, echte Instrumentenaufnahmen.
- Nach dem Umbau alle Kapitel per Skript durchgespielt (Geschicklichkeitsspiele übersprungen, Mäusejagd einzeln gewonnen).
- Spielwelt-Prototyp in drei Strängen gebaut und geprüft, am 2026-12-14 lokal nach `main` übernommen (Fast-Forward von `integration/prototyp`; die Strang-Branches enthalten nichts Eigenes mehr): 152 Unit-Tests und 39 Browser-Tests (Chromium) grün, Lösbarkeit des Prototyps bewiesen (53 Zustände, keine Sackgasse), Paket für Offline erzeugt und geprüft.
- Erster manueller Test durch den Auftraggeber am 2026-12-14; die Rückmeldung steht unter „Offen“ und verlangt eine Überarbeitung des Entwurfs.
- Uraufführung geklärt: 18.12.1892 (heutiger Kalender), nach dem damals in Russland geltenden julianischen Kalender der 6.12. (Wikipedia, Bachtrack). Das 17.12. bei EBSCO nennt keinen Kalender und passt zu keinem von beiden; im Text bleibt der 18.

## Offen
- **Rückmeldung aus dem ersten manuellen Test (Auftraggeber, 2026-12-14).** Noch nicht im Entwurf. Eine Abweichung vom Entwurf entscheidet der Auftraggeber (`AGENTS.md`, Regel 12), Änderungen am Entwurf stehen in einem eigenen Commit. Berührt sind die Entscheidungen 2 (Hauptfigur ohne Namen und Stimme), 6 (Struktur), 8 (Hinweise in drei Stufen) und 9 (Lernen) sowie Teil 3 (Stil).
  - Zu leicht: Fragt Tschaikowski „Welcher Marsch?“ und die Auswahl enthält nur einen Marsch (`raeume.js`, Klavier), ist das Rätsel geschenkt. Die Auswahl braucht mehrere ähnliche Stücke.
  - Vorher gehört: Die Kinder müssen die Stücke vor dem Rätsel gehört haben, sonst können sie sie nicht erkennen.
  - Notenblatt und Summen: Der Spieler ist Tänzer im Theater und kann sicher auch singen. Findet er Teile des Notenblatts, summt er vielleicht das Stück an. Das Rätsel: Ausschnitte aus den Stücken hören und sagen, welches zu den Noten passt. Als Hilfe das Notenblatt noch einmal ansehen und es summen.
  - Hilfen subtiler: Schon der erste Tipp darf nicht verraten, was zu tun ist.
  - Das Lehrende fehlt: Pip erzählt auf dem Weg vom Markt zum Theater etwas über Tschaikowski, oder man muss sich im klassischen Point-and-Click-Stil mit ihm unterhalten, um die nötigen Informationen zu bekommen.
  - Spieler im Anime-Stil, und am Anfang wählt man das Geschlecht des Spielers (schon früher erwähnt).
  - Mehr Entdecken statt klarer Anweisung. Ein so linearer Ablauf wird schnell langweilig.
  - Entwurf zur Überarbeitung (Teile A und B, vom Auftraggeber bestätigt am 2026-12-14, Branch `design/ueberarbeitung`, noch nicht in `main`): `docs/superpowers/specs/2026-12-14-spielwelt-ueberarbeitung-design.md`. Der Anime-Spieler mit Geschlechtswahl (Teil C) folgt als eigener Entwurf.
  - Umsetzung: Strang `kern` (Branch `strang/kern`) hat Reaktionen mit Zustand (K5) und Gespräche (K6) fertig, weitere Aufgaben stehen in `docs/arbeit/kern.md`. Plan für Prototyp 2 (Akt-1-Ausschnitt, Entwurf zur Prüfung): `docs/superpowers/plans/2026-12-14-ueberarbeitung-00-uebersicht.md` mit je einer Datei für `kern` (K7 bis K12), `ansicht` (A5 bis A10) und `medien` (M1, M2). Noch nicht begonnen: Notizbuch, Gespräche und Karte in der Ansicht (Strang `ansicht`), Klangprobe und Rendern der Melodien (Strang `medien`, braucht die Zustimmung des Auftraggebers zum Download der Klangbibliothek).
- `main` ist lokal 43 Commits vor `origin/main`. Pushen erst nach Freigabe; der Push bringt den Prototyp über GitHub Pages live, bisher zeigt die Seite das Spiel vor dem Umbau.
- Auf einem echten Handy testen: Ton, Drehen, Vollbild, Tempo der Dialoge.
- Sprachaufnahmen und Klangausschnitte anhören (bisher nur technisch geprüft), besonders die Einsatzstellen von Oboe, Fagott, Trompete (nach Spektrogramm gewählt).
- Bessere Aufnahmen für Violine, Bratsche, Kontrabass, Harfe, Piccolo, Posaune, Tuba, Trommeln, Glockenspiel.
- Noten fangen, Dirigieren und Melodie nach dem Umbau einzeln durchspielen.
- Spielwelt-Prototyp (Markt bis erstes Notenblatt): auf einem iPad ohne Internet spielen (Safari, Home-Bildschirm, Offline-Speicher nach einigen Tagen, Teilantworten für Audio) und mit zwei bis drei Kindern ausprobieren (ROADMAP M1). Danach das Drehbuch (M2).
- Einsprechen der neuen Prototyp-Texte, sobald sie freigegeben sind (Räume haben `fertig:false`).
- Vollständige Barrierefreiheitsprüfung.
- Lizenzbedingungen von Artlist für die Weitergabe der KI-Stimmen und -Bilder prüfen.
- Inhalte mit den Arbeitsblättern der Klasse abgleichen (liegen nicht vor). Die Titel der acht Lehreinheiten, Lernziele und die Faktenrecherche stehen im claude.ai-Doc „Konzept: Tschaikowsky und der Nussknacker – Musik-Abenteuer“ (https://claude.ai/artifact/E1nSJYShQnGeDt8wWhGMib) und sind in `docs/superpowers/specs/2026-12-14-drehbuch-geruest.md` übernommen.
- Das private claude.ai-Artifact hat den Stand vor der Geschichte.

## Testen
`npm test` (prüft `tests/check.js` und alle `tests/*.test.js`), `npm run pruefe:paket` (Offline-Paket aktuell?), `npm run test:e2e` (Browser, einmal `npm install`), dann `python3 -m http.server` im Ordner und im Browser spielen. Auf `localhost` ist der Service Worker aus, mit `?sw=1` an der Adresse an und bleibt dann an, bis die Website-Daten gelöscht werden.
