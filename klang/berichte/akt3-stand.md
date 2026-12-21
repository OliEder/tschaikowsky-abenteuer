# Akt 3: Stand der Arbeit (16.12.2026, nachmittags)

Der Auftrag wurde umgestellt: Geliefert ist **nur die Katalogmelodie `schneeflocken`** (Auftrag 1 a). Alles andere ruht, bis der Auftraggeber es abruft. Kein Prozess läuft.

## Fertig
- `../abgabe-akt3/noten-schneeflocken.md`: Entscheidung, Quelle (Klavierauszug Tanejew S. 77, Takte 37–44 der Nr. 9), Noten mit Pausen, Katalogeintrag für `raeume.js`, Lage auf dem gezupften Kontrabass, Hörprobe mit Messwerten.
- `stuecke/schneeflocken.json` (`katalog.noten`, `katalog.ereignisse`), erzeugt von `abschrift/schneeflocken.py`.
- `../audio/spiel/probe-schneeflocken-kontrabass.mp3` (`python3 -I klang/akt3.py probe-schneeflocken`).
- Klavierauszug gesichert: `../dl/partituren/taneyev.pdf`, Seitenbilder und Lupenbilder in `../dl/partituren/seiten/`.
- Kastagnetten aus Sonatina: `../dl/sso/kastagnetten/` (mit HERKUNFT.txt, SHA256SUMS, LICENSE).

## Begonnen, nicht fertig (Entwürfe, nicht im Index, nicht in der Abgabe)
- **Schneeflockenwalzer, Stimmungsfassung (1 b):** Notentext und Profil `stimmung` stehen. Die Datei `../audio/stuecke/schneeflocken/schneeflocken-stimmung-1-48.mp3` (43,1 s, −18,4 LUFS, 0 Klicks, 48/48 Takte Chroma) ist ein Entwurf vor der letzten Berichtigung des Notentexts (Längen der langen Töne 2,4 → 2,5 und 2,9 → 3,0 Viertel): neu rendern.
- **Spanischer Tanz (2):** Notentext `stuecke/spanisch.json` (Klavierauszug S. 112, Takte 1–28, Melodie Note für Note gelesen, Takte 21–27 nachgelesen), Profile `hafen` und `klavier`. `spanisch-klavier-1-28.mp3` ist mit ♩ = 174 gerendert (30,3 s), `spanisch-hafen-1-28.mp3` noch mit ♩ = 184 und dem alten Tamburin: neu rendern.
- **Noten mit Pausen (3):** `ereignisse.py` geschrieben, trocken geprüft (Taktsummen aller fünf Stücke stimmen), noch nicht auf `zeiten.json` angewendet.
- **Harfe, Lagen, Detektiv (4):** `lagen.py` läuft (Tabelle), `akt3.py` geschrieben, Harfe c#6–c7 und Detektiv noch nicht erzeugt.
- **Abgabe (5):** `abgabe.py` geschrieben, nicht ausgeführt (der Ordner `../abgabe-akt3/` enthält nur `noten-schneeflocken.md`; `abgabe.py` ersetzt nur seine eigenen Teile `audio/`, `noten/`, `noten.md`, `medien-ergaenzung.md` und lässt andere Dateien stehen).
- Zusatz des Auftraggebers: Im Ballettsaal wird immer mit Klavier geprobt. Klavierfassungen liegen vor für `chinesisch` (1–16), `arabisch` (5–32), `trepak` (1–48); `spanisch` als Entwurf.

## So geht es weiter (eine Kette, etwa 20 Minuten)
```sh
python3 -I klang/render.py schneeflocken stimmung 1 48 --mp3
python3 -I klang/render.py spanisch hafen 1 28 --mp3
python3 -I klang/render.py spanisch klavier 1 28 --mp3
python3 -I klang/pruefe.py schneeflocken stimmung 1 48; python3 -I klang/pruefe.py spanisch hafen 1 28; python3 -I klang/pruefe.py spanisch klavier 1 28
python3 -I klang/zeiten.py schneeflocken spanisch
python3 -I klang/ereignisse.py
python3 -I klang/akt3.py
python3 -I klang/abgabe.py
python3 -I -m unittest discover -s klang -p 'test_*.py'
```
Die Index-Einträge der Entwürfe liegen in `berichte/akt3-index-entwuerfe.json`; das Rendern legt sie neu an. Vor dem Test `test_mp3_format` beachten: jede Fassung muss 30 bis 45 s dauern (Hafenfassung mit ♩ = 174 knapp über 30 s erwartet).

## Befunde
- **Lizenz:** `Flöte 1` (DS „Flute Solo – Sustain 1“) und `Tamburin` (DS „Percussion Set 2“) enthalten Dateien ohne Beleg; neue Stücke nutzen `Flöten` und `Tamburin VSCO` (VSCO 2 CE direkt). Die zwei fraglichen Flötendateien (`LDFlute_susvib_C3-PB-loop.wav`, `…E3-PB-loop.wav`) korrelieren mit den VSCO-Originalen `…C3_v1_1.wav`, `…E3_v1_1.wav` mit 0,42 und 0,31 (Gegenprobe 0,01; namensgleiche Datei 1,00): sehr wahrscheinlich bearbeitete VSCO-Dateien. Betroffen im Bestand: `trepak-orchester-1-48`, `rohrfloeten-orchester-1-18`, `rohrfloeten-floeten-3-18`. Entscheidung beim Auftraggeber.
- **VCSL** hat keine Gitarre und keine Kastagnetten (Dateibaum geprüft); Begleitung deshalb Harfe und gezupfte Celli.
- Taktzählung der Nr. 9 im Klavierauszug: S. 76 = 1–20, S. 77 = 21–53, S. 78 = 54–84, S. 79 = 85–114, S. 80 = 115–134 (Chor ab 117), S. 81 Chor bis 148.

## Nachtrag: Lizenzprüfung am Inhalt (16.12.2026, 15:30)
Auf Anweisung erledigt, siehe `../abgabe-lizenz/bericht.md` und README, Abschnitt „Lizenzprüfung am Inhalt“. Flöte 1–3, Bratschen, Celli-Spiccato und Bassklarinette nehmen jetzt die Originaldateien (`instrumente._original`, Downloads in `../dl/vsco/`, `../dl/sso/vergleich/`). Neu gerendert: `rohrfloeten-orchester-1-18`, `rohrfloeten-floeten-3-18`, `zuckerfee-orchester-1-16`, `ouverture-orchester-1-32`, `ouverture-streicher-1-32`, `trepak-orchester-1-48`; alte Dateien in `audio/stuecke/<id>/alt-ds/`. `zeiten.json` unverändert gültig. Noch nicht am Inhalt geprüft: Fassungen, die nur in der Klangwerkstatt liegen (Arabischer Tanz, Chinesischer Tanz, übrige Trepak-Fassungen, Celesta- und Chor-Fassungen) und die Einzeltöne unter `audio/spiel/spaeter/`.
