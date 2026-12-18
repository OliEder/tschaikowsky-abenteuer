# Vorlagen für Laufanimationen

Standbilder, aus denen die Laufstreifen mit SpriteCook erzeugt werden (Herkunft der Bilder: `docs/medien.md`, „Laufen: Junge und Pip in vier Richtungen (Welle 15)“). Abgelegt am 18.12.2026, weil sie sonst nur im flüchtigen Arbeitsordner der Sitzung lagen.

| Datei | Wofür | Stand |
|---|---|---|
| `junge-frontal.png`, `junge-seite.png` | Junge von vorn und von der Seite | benutzt (Streifen liegen in `img/anim/spieler/`) |
| `maedchen-frontal.png` | Mädchen von vorn | noch nicht animiert |
| `pip-frontal.png`, `pip-frontal-roh.png` | Pip streng von vorn (zweiter Versuch, Ausgabe a) | noch nicht animiert; der vorhandene Streifen `pip-lauf-vorn.webp` stammt aus dem nicht ganz frontalen Standbild |
| `pip-seite.png` | Pip von der Seite | benutzt |

Noch zu erzeugen (SpriteCook, Stand 18.12.2026 6 Credits Guthaben): Mädchen von der Seite als Standbild (12 Credits), daraus Laufen rechts und links, dazu Laufen vorn (aus `maedchen-frontal.png`) und hinten (aus `img/spieler/maedchen-rueck.webp`), je 20 bis 26 Credits; Pip vorn aus `pip-frontal.png`. Namensmuster und Eintrag: `img/anim/spieler/maedchen-lauf-<richtung>.webp`, Tabelle `LAUF_STREIFEN` in `ansicht/figuren.js`.
