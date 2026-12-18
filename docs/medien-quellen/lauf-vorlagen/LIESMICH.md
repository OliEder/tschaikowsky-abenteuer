# Vorlagen für Laufanimationen

Standbilder, aus denen die Laufstreifen mit SpriteCook erzeugt werden (Herkunft der Bilder: `docs/medien.md`, „Laufen: Junge und Pip in vier Richtungen (Welle 15)“). Abgelegt am 18.12.2026, weil sie sonst nur im flüchtigen Arbeitsordner der Sitzung lagen.

| Datei | Wofür | Stand |
|---|---|---|
| `junge-frontal.png`, `junge-seite.png` | Junge von vorn und von der Seite | benutzt (Streifen liegen in `img/anim/spieler/`) |
| `maedchen-frontal.png` | Mädchen von vorn | animiert am 18.12.2026 (Welle 21) |
| `pip-frontal.png`, `pip-frontal-roh.png` | Pip streng von vorn (zweiter Versuch, Ausgabe a) | animiert am 18.12.2026 (Welle 21), ersetzt den alten Streifen |
| `pip-seite.png` | Pip von der Seite | benutzt |

`maedchen-seite.png`: Seitenansicht des Mädchens, erzeugt am 18.12.2026, Vorlage für das Laufen nach rechts und links.

`maedchen-seite-links.png`, `junge-seite-links.png`: Seitenansicht nach LINKS mit der Tasche vorn (Welle 23, 18.12.2026), doppelt so groß, mit Rand, breiter als 1:2 gemacht; Vorlagen für `maedchen-lauf-links.webp` und `junge-lauf-links.webp`. `maedchen-rueck-vorlage.png`: Rückenansicht mit mittigem Zopf, Vorlage für `maedchen-lauf-hinten.webp` und `maedchen-rueck-ruhe.webp`. Erzeugt mit `docs/medien-quellen/freistellen.py`.

**Stand 18.12.2026 (Welle 24, Zopf auf 37 % der Figurhöhe):** Die Vorlagen des Mädchens wurden berichtigt, damit der Zopf in allen Ansichten gleich lang ist (Spitze bei 37 %, erlaubt 36 bis 38 %). Die alten Fassungen stehen in der Git-Geschichte.

| Datei | Änderung |
|---|---|
| `maedchen-seite.png` | Zopf um 31 Pixel gekürzt wiederholt (Spitze von 34,7 auf 37,0 %), `docs/medien-quellen/zopf_verlaengern.py` |
| `maedchen-frontal.png` | Zopf des Standbilds von vorn eingesetzt (in der alten Vorlage verschwand er hinter dem Schal), `docs/medien-quellen/zopf_vorlage_vorn.py`; Spitze bei 36,8 %. Für SpriteCook auf 620×1176 verbreitert hochgeladen |
| `maedchen-seite-links.png` | neu aus dem gekürzten Standbild `img/spieler/maedchen-links.webp` (Spitze 36,9 %) |
| `maedchen-rueck-vorlage.png` | neu aus `img/spieler/maedchen-rueck.webp` (Spitze 36,7 %); die frühere Fassung trug noch den Zopf vor dem Kürzen |
| `maedchen-ruhe-vorn-vorlage.png` | neu: Standbild von vorn (`maedchen.webp`, Spitze 36,8 %), doppelt so groß, 620 breit; Vorlage für `maedchen-ruhe.webp` (Ruhe von vorn) |

Messen: `python3 docs/medien-quellen/zopf_messen.py blatt.jpg --hand` (Messblatt; ohne `--hand` nur die vom Programm gefundenen Werte).
