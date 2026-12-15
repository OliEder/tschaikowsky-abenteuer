# Klangwerkstatt: alle Stücke selbst rendern, in mehreren Fassungen (Entwurf)

Anlass (Auftraggeber, 15.12.2026): Der Arabische Tanz aus Samples klingt „super“, die Celesta „viel besser“. Wir wollen **alle Stücke selbst rendern** (die Schellack-Aufnahmen sind schlecht und lizenzrechtlich ungewiss) und jedes Stück **in mehreren Fassungen** haben (Spieluhr, Summen, Klavier, Orchester, Celesta, …), damit immer die richtige Version vorliegt. Außerdem: leise Hintergrundmusik im Spiel erwägen.

## Prinzip: ein Notentext, viele Klangfassungen
- Je Stück **ein Notentext** (`klang/stuecke/<id>.json`): alle Stimmen als Notenereignisse (Stimme, Instrument, Tonhöhe, Beginn, Länge, Dynamik) mit Taktangabe, Tempo, Tonart, Form, Quelle (IMSLP-Datei, Seiten, Takte), Unsicherheiten markiert. Die Notentexte sind unsere Abschrift gemeinfreier Werke und gehören ins Repository.
- Je Fassung ein **Profil** (`klang/profile/<name>.json`): welche Stimmen, welche Samples, Oktave, Tempo, Raumhall, Mischung. Fassungen: `orchester` (alle Stimmen), `spieluhr` (Melodie hoch, wenige Begleittöne, Kammton, leichter Verstimmungsglanz), `summen` (Melodie als Chorstimme „mm/oo“, ohne Begleitung), `klavier` (Klavier, Melodie mit Begleitung), `celesta` (Celesta-Melodie, leichte Streicher-Pizzicati), später `blaeser`, `streicher`, `kinderglocken`.
- Ein **Renderer** (`klang/render.py <stueck> <profil> [von_takt bis_takt]`, Python mit NumPy, eigener Sampler, aufbauend auf den Arbeiten für den Arabischen Tanz) schreibt WAV und MP3 (Mono, 44,1 kHz, 96 kbit/s, `loudnorm -18`, kurzes Ein- und 0,5 s Ausblenden) nach `audio/stuecke/<id>/<id>-<profil>.mp3` und Ausschnitte nach `audio/stuecke/<id>/<id>-<profil>-<von>-<bis>.mp3`. Ein Katalog `audio/stuecke/index.json` führt Stück, Fassung, Dauer, Takte, Quelle der Noten und die Hinweise für `CREDITS`.
- **Samples** liegen nur lokal (`klangbibliothek/`, git-ignoriert); ins Repository kommen Notentexte, Profile, Skripte und die gerenderten MP3-Dateien. Lizenz je benutztes Sample im Profil vermerkt (CC0 oder Sonatina Symphonic Orchestra: CC Sampling Plus 1.0 mit Nennung), die Credits entstehen aus dem Katalog.

## Welche Stücke, in welcher Reihenfolge
1. **Phase 1, Akt 1** (Notenrätsel braucht klare, gleich gute Aufnahmen): Marsch, Blumenwalzer (Thema, nicht die Einleitung), Tanz der Zuckerfee: je Ausschnitt von 30 bis 45 Sekunden in den Fassungen Orchester, Spieluhr, Summen, Klavier, Celesta; dazu der Arabische Tanz als Ausschnitt (Takte 5 bis 32) und ganz. Ersetzt die Ausschnitte `audio/nk/*.mp3` und liefert die Summen-Dateien für das Notizbuch und das Rätsel (`audio/mel/<id>-summen.mp3`).
2. **Phase 2, Akt 2 und 3:** Trepak, Chinesischer Tanz, Tanz der Rohrflöten, Spanischer Tanz, Schneeflockenwalzer und die Miniatur-Ouvertüre (Klanglücken im Gerüst, jetzt selbst gerendert), dazu die Celesta-Aufgabe (Klangfarben).
3. **Phase 3, Akt 4:** Orchesterklänge der Instrumente (Solo-Phrasen je Instrument für das „Instrument am Klang erkennen“), das Finale (ganze Stücke aus den Notentexten).
Jedes Stück erst mit der Partitur (IMSLP) abgleichen, unsichere Takte kennzeichnen, der Auftraggeber hört und gibt frei.

## Hintergrundmusik (Vorschlag, zur Entscheidung)
- **Leise Hintergrundmusik je Raumgruppe**, ohne die Rätselstücke zu verraten: Markt (Spieluhr-/Drehorgelklang, weihnachtlich), Theater (Streicher und Holz, ruhig), Buchladen und Büro (Klavier oder Celesta, sehr leise). Die Stücke dafür sind **nicht** die Rätselstücke (Marsch, Walzer, Zuckerfee), sondern zum Beispiel die Miniatur-Ouvertüre und Abschnitte aus anderen Nummern (Weihnachtsbaum, Schneeflocken), ruhig gesetzt.
- Regeln: Pegel etwa −30 LUFS; **verstummt**, sobald ein Hören-Ort oder ein Rätsel Musik spielt, und kehrt danach langsam zurück; Schalter „Hintergrundmusik“ getrennt vom Ton-Knopf; startet erst nach dem ersten Antippen (Browser-Regel), bleibt bei reduzierter Bewegung ruhig; Schleifen von 60 bis 90 Sekunden, Mono, 48 bis 64 kbit/s (Größe für das Offline-Paket: etwa 0,5 MB je Schleife).
- Entscheidung des Auftraggebers: ob, welche Stimmung je Raumgruppe, und ob die Musik standardmäßig an ist.

## Dateien und Zuständigkeit
Neuer Strang `klang` (Werkzeuge und Notentexte): `klang/**` (Notentexte, Profile, Skripte), `tests/klang.test.js`; die gerenderten Dateien liegen in `audio/stuecke/**` (Strang `medien`). `AGENTS.md` wird mit der Integration ergänzt.
