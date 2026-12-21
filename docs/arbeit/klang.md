# Strang klang (Klangwerkstatt)

**Stand (21.12.2026):** Der Ordner `klang/` ist aus `~/craft-out/klangwerkstatt/klang/` ins Repository übernommen (ohne Zwischendateien, Vergleichs-WAV und Protokolle). Aufbau und Aufrufe: `klang/README.md`. Die Samples (`klangbibliothek/`, rund 2,4 GB unter `craft-out/klangwerkstatt/dl/`) und die erzeugten Rohdateien (`craft-out/klangwerkstatt/audio/`) bleiben außerhalb.

**MusicXML (`klang/noten/`):** je Stück `<stueck>.musicxml` (alle abgeschriebenen Stimmen) und `<stueck>-melodie.musicxml`. Umfang am 21.12.2026: Marsch 17 Stimmen, Takte 1–16; Walzer 11, 34–60; Zuckerfee 8, 1–16; Ouvertüre 12, 1–32; Trepak 20, 1–48; Chinesisch 9, 1–16; Arabisch 23, 1–102 (ganz); Spanisch 5, 1–28 (nach dem Klavierauszug); Schneeflocken 4, 1–48; Rohrflöten 8, 1–18. Es sind Ausschnitte; ob je Ausschnitt alle Orchesterstimmen stehen, ist nicht geprüft.

**Nächster Schritt:**
1. Feste Pfade des alten Orts durch Pfade relativ zum Projekt ersetzen (`test_klang.py`, `abgabe.py`, `abgleich.py`, `lizenz.py`, `lizenz_abgabe.py`, `ds_herkunft.py`, `zeiten.py`, `erzeugen.sh`; `tonhoehen.json` nennt 163 Pfade unter `craft-out/.../dl`), die Tests (`test_klang.py`) im Projekt zum Laufen bringen.
2. Auftrag des Auftraggebers vom 21.12.2026: alle Stücke vollständig in MusicXML (ganze Länge, alle Stimmen). Zuerst Bestandsaufnahme und Plan je Stück, dann ein Stück als Probe.

**Blockiert durch:** nichts.

**Wünsche:** keine.
