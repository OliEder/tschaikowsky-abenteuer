# Strang medien: Prototyp 2 Implementation Plan

> **Für Ausführende:** Nutze superpowers:executing-plans. Die Schritte haben Kästchen. Übersicht und Regeln: `2026-12-14-ueberarbeitung-00-uebersicht.md`, `AGENTS.md`. Dein Arbeitsordner: `.worktrees/medien`, Branch `strang/medien`, Port 8004. Dein Bereich: `img/**` (außer `img/held.svg`), `audio/**`, `docs/medien.md`.

**Ziel:** Die Summen-Dateien der drei Melodien (Marsch, Blumenwalzer, Tanz der Zuckerfee) in guter Klangqualität, ein Platzhalterbild für den Buchladen und die Dokumentation der Herkunft. Zuerst hört der Auftraggeber eine Klangprobe und entscheidet.

**Architektur:** Die Noten stehen als Daten im Katalog (`raeume.js`, `KATALOG.melodien.<id>.noten`, Aufgabe K12 von `kern`). Aus ihnen entsteht MIDI, das SoundCraft mit Mehrfach-Samples spielt; `ffmpeg` macht daraus die MP3 im Stil der übrigen Dateien. Ausgeliefert werden fertige Dateien, es gibt keinen Synthesizer im Browser.

**Technik:** SoundCraft (MCP-Werkzeuge `mcp__soundcraft__*`, Session headless), `ffmpeg`, die Klangbibliothek VSCO 2 CE (bisher als CC0 geführt, Lizenzdatei beim Download prüfen).


**Reihenfolge:** Zuerst Bildmaterial (M0, M3 in `-06-`), parallel dazu die Klangprobe M1; die Summen M2 folgen nach den Noten aus K12. Sprache entsteht zuletzt (V in `-06-`).
---

### Aufgabe M1: Klangprobe

**Vorher klären:** Der Download der Bibliothek braucht die ausdrückliche Zustimmung des Auftraggebers. Ohne sie bleibt nur Variante A und C der Probe. Heruntergeladene Dateien liegen in einem eigenen, leeren Ordner im Scratchpad und werden nie ausgeführt.

- [ ] **Schritt 1: Zustimmung einholen.** Dem Auftraggeber die Quelle (Projektseite von VSCO 2 CE), die Größe und die Lizenz nennen und fragen. Erst bei „ja“ weiter.
- [ ] **Schritt 2: Vier Takte als Probe festlegen.** Die ersten vier Takte des Marschs aus den Noten (`KATALOG.melodien.marsch.noten`, sobald K12 sie enthält; bis dahin für die Probe die ersten acht Töne aus der Partitur wie in Aufgabe K12 Schritt 4 beschrieben). Umrechnung in MIDI: Tonhöhe `12*(Oktave+1)+Halbton` (`c`=0, `d`=2, `e`=4, `f`=5, `g`=7, `a`=9, `b`=11, `#` plus 1, `b` minus 1), Länge in Ticks `Dauer*240` (eine Viertel hat 480 Ticks, eine Achtel 240).
- [ ] **Schritt 3: Drei Varianten rendern**, jeweils in eine eigene WAV im Scratchpad (`mcp__soundcraft__bounce_mix`, `format: "wav"`):
  - **A** Apple-General-MIDI (das Vorbild, wie es nicht klingen soll): Instrumentenspur mit dem AU-Instrument `au:` des DLSMusicDevice.
  - **B** Mehrfach-Samples: je Tonhöhe die nächstliegende Datei der Bibliothek in den eingebauten Sampler laden (`mix.sampler_load`, je Spur eine Datei mit `root_note`, `key_low`, `key_high`), leichter Raumhall (`mix.insert` mit einem Hall aus `engine.plugins`), kleine Abweichungen bei Anschlag und Einsatz (`event.midi_rtp` mit `velocity` und `delay`), gebundene Töne (Längen auf 100 bis 110 Prozent).
  - **C** Synthesizer als Spieluhr oder Glöckchen (`subtractive_synth`, kurze Hüllkurve, helle Obertöne) für den Tanz der Zuckerfee.
  Vor dem Bauen die Befehle suchen: `mcp__soundcraft__list_commands` mit den Filtern `track`, `instrument`, `sampler`, `reverb`. Die Ids stehen dort mit ihren Parametern.
- [ ] **Schritt 4: Beurteilen und festhalten.** Die drei WAV-Dateien dem Auftraggeber zum Anhören geben (Pfade vollständig nennen). Die Entscheidung („B für Marsch und Walzer, C für die Zuckerfee“ oder anders) in `docs/medien.md` unter „Melodien (Summen)“ festhalten, samt Werkzeugen und Einstellungen.
- [ ] **Schritt 5: Commit** `git add docs/medien.md && git commit -m "medien: Klangprobe entschieden, Rezept für die Summen (M1)"`

---

### Aufgabe M2: Summen-Dateien, Platzhalterbild, Dokumentation

**Wartet auf:** M1 und die Noten aus K12 von `kern` (`git merge strang/kern`).

- [ ] **Schritt 1: Noten lesen.** Aus `raeume.js` die drei Melodien (`marsch`, `walzer`, `zuckerfee`) mit `takt` und `noten`; je Stück die MIDI-Daten wie in M1 Schritt 2 berechnen. Das Tempo ist ein ruhiges, kindgerechtes (zum Beispiel 100 Viertel je Minute beim Marsch und 120 beim Walzer), der Auftraggeber hört es gegen den Ausschnitt.
- [ ] **Schritt 2: Rendern** nach dem in M1 festgelegten Rezept, je Melodie eine WAV im Scratchpad: Hall wie in M1, Lautheit mit `bounce_mix`-Werten prüfen.
- [ ] **Schritt 3: MP3 erzeugen** wie bei den Instrumenten (`docs/medien.md`): Mono, 44,1 kHz, 96 kbit/s, `loudnorm=I=-18:TP=-2`, kurz ein- und 0,5 Sekunden ausgeblendet.
```bash
mkdir -p audio/mel
for id in marsch walzer zuckerfee; do
  ffmpeg -y -i "<Scratchpad>/${id}.wav" -ac 1 -ar 44100 -b:a 96k \
    -af "loudnorm=I=-18:TP=-2,afade=t=in:d=0.02,areverse,afade=t=in:d=0.5,areverse" \
    "audio/mel/${id}-summen.mp3"
done
ls -la audio/mel
```
Erwartet: drei Dateien `marsch-summen.mp3`, `walzer-summen.mp3`, `zuckerfee-summen.mp3`, je wenige Hundert KB. (`<Scratchpad>` ist der vollständige Pfad des Scratchpad-Ordners der Sitzung.)
- [ ] **Schritt 4: Platzhalterbild für den Buchladen.** Die Bilder `img/szene3.jpg` bis `img/szene8.jpg` ansehen (Read-Werkzeug), das ruhigste Innenraumbild wählen. Passt `szene3.jpg` nicht, in `raeume.js` Raum `buchladen` die Bildzeile anpassen lassen (Wunsch an `kern`, Datei gehört nicht `medien`). Das Platzhalterbild in `docs/medien.md` als „Platzhalter bis zur Karte und den Bildern im Stil des Spiels (Entwurf C)“ vermerken.
- [ ] **Schritt 5: Dokumentation in `docs/medien.md`:** Abschnitt „Melodien (Summen)“ mit Quelle der Noten (IMSLP-Seite und Ausgabe aus K12 Schritt 4), Bibliothek und Lizenz, Werkzeuge und Einstellungen, Tempi; Tabelle der drei Dateien. Hinweis: Notenbild und Klang stammen aus denselben Daten.
- [ ] **Schritt 6: Gegenhören durch den Auftraggeber.** Er hört jede Summen-Datei gegen den Ausschnitt in `audio/nk/` und bestätigt „ist die Melodie“. Erst dann ist M2 fertig.
- [ ] **Schritt 7: Paket und Test.** Dem Auftraggeber melden, dass `npm run paket` nötig ist (gehört zu Aufgabe Z, nie von Hand in `paket.json`). Im Test `tests/raeume.test.js` (Strang `kern`) das `todo` am Test „Summen-Dateien existieren“ entfernen lassen.
- [ ] **Schritt 8: Commit**
```bash
git add audio/mel docs/medien.md
git commit -m "medien: Summen der drei Melodien, Herkunft und Rezept dokumentiert (M2)"
```

---

### Aufgabe M3: Strangdatei aktualisieren

- [ ] `docs/arbeit/medien.md`: Stand (M1 und M2), Nächster Schritt (Karte und Szenenbilder im Stil des Spiels nach Entwurf C, Aufnahmen für die Lücken Rohrflöten, Ouvertüre, Spanischer Tanz, Schneeflockenwalzer, freie Lizenzen prüfen), Wünsche (Bild des Buchladens, endgültige Karte, Figur des Buchhändlers). Notiz: Die zehn Instrumente aus VSCO 2 CE fehlen in `CREDITS` (`data.js`, gemeinsame Datei): dem Auftraggeber melden.
- [ ] `git commit -am "medien: Strangdatei nach M1 und M2"`
