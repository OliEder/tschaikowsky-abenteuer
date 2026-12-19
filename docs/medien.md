# Medien: Herkunft und Zuschnitt

Urheber, Lizenz und Quelle der Aufnahmen von Wikimedia Commons stehen in `data.js` (`CREDITS`).

## Instrumente (`audio/instr/`)
Zuschnitt mit ffmpeg: Mono, 44,1 kHz, 96 kbit/s, `loudnorm=I=-18:TP=-2`, kurz ein- und 0,5 s ausgeblendet.

| Datei | Quelle | Ab Sekunde | Länge |
|---|---|---|---|
| cello | Commons | 2,6 | 10 |
| floete | Commons | 0,6 | 9 |
| klarinette | Commons | 1,7 | 10 |
| oboe | Commons | 29 | 10 |
| fagott | Commons | 78 | 9 |
| trompete | Commons | 99 | 9 |
| horn | Commons | 0 | 7,5 |
| pauke | Commons | 0 | 7 |
| triangel, tamburin | Commons | 0 | 6 |
| becken | Commons | 0 | 8 |
| celesta | Commons | 0 | 9 |
| violine, bratsche, kontrabass, piccolo, posaune, tuba, grossetrommel, kleinetrommel, glockenspiel | VSCO 2 CE, ein Einzelklang | Anfangsstille entfernt | 4,5 |
| harfe | VSCO 2 CE, sechs Einzeltöne nacheinander | | 2,7 |

Nach einem neuen Zuschnitt in `app.js` die Zahl in `audio/…mp3?v=` erhöhen.

Die Bach-Aufnahme für Violine auf Commons wurde nicht verwendet: ihre Beschreibung nennt einen Gitarristen.

## Figuren (`img/fig/`)
**Die acht Figuren `pip`, `tsch`, `erz`, `clara`, `nuss`, `fee`, `koenig`, `maus` wurden in Welle 3 durch Figuren im neuen Stil ersetzt (Abschnitt unten); der Rest dieses Absatzes beschreibt die älteren Fassungen.** Mit Artlist (Nano Banana, Hochformat 2:3, Maus 4:3) vor reinem Grün erzeugt, Stil „warme Manga-Kinderbuchzeichnung mit dunklen Konturen“. Grün anhand der Eckfarbe entfernt, auf den Inhalt beschnitten, als WebP höchstens 520×620 (Maus 320×240).

## Bildmaterial Welle 1 (Spielwelt, Stil Anime)

Alle Bilder dieses Abschnitts sind **KI-erzeugt**: Artlist (Toolkit, Konto des Auftraggebers), Modell „Nano Banana 2“, am 14.12.2026. Als Vorlagen dienten nur eigene, vorher erzeugte Bilder des Projekts. Die Stilprobe (Mädchen, Markt, Karte) hat der Auftraggeber am 14.12.2026 als „super“ bestätigt; alle weiteren Bilder entstanden danach Bild-zu-Bild mit einem bestätigten Bild als Stilvorlage.

**Verfahren.** Figuren 2:3, 1K (848×1264), vor reinem Magenta (#FF00FF) erzeugt: Die Mäntel sind dunkelgrün, deshalb ist Grün (wie bei den älteren Figuren) als Hintergrund hier ungeeignet. Kulissen und Karte 16:9, 2K (2752×1536). Die Originale (je etwa 7 MB) liegen nicht im Projekt; die Erzeugungs-Id nennt, woraus ein Bild entstanden ist. Nachbearbeitet wird mit Python (Pillow, NumPy), siehe unten.

**Stilanker** in allen Prompts (der Name eines Studios wird nicht genannt): *anime-style illustration in the manner of classic hand-drawn Japanese animated films: warm watercolor-like colors, clean dark-brown outlines, soft cel shading, gentle expressive faces, children's storybook mood, winter in Saint Petersburg in 1892*.

| Datei | Erzeugungs-Id | Verfahren und Prompt (gekürzt) | Nachbearbeitung (Größe) |
|---|---|---|---|
| `img/spieler/maedchen.webp` | `01a2751a-72cc-7074-978a-f0d7224d72ce` | Bild-zu-Bild aus der Stilprobe (`01a27509-9927-78a1-8afb-ede798100c52`): Hintergrund grün → reines Magenta, alles andere unverändert | freigestellt, auf den Inhalt beschnitten, Höhe 496, mittig auf 300×500, Füße 2 Pixel über dem unteren Rand, WebP Qualität 90 (19,3 KB) |
| `img/spieler/maedchen-portrait.webp` | wie oben | wie oben | freigestellt, Quadrat 480×480 aus dem Original (Pixel x 190 bis 670, y 40 bis 520), auf 400×400, WebP Qualität 90 (25,7 KB) |
| `img/spieler/junge.webp` | `01a2751a-76e9-7662-9204-1d9491de8877` | Bild-zu-Bild aus dem Jungen der Stilprobe (`01a2750a-da56-7e0e-8c33-7a74aff98e12`), entstanden mit dem Mädchen als Vorlage, Hintergrund Magenta | freigestellt, auf den Inhalt beschnitten, Höhe 496, mittig auf 300×500, Füße 2 Pixel über dem unteren Rand, WebP Qualität 90 (19,2 KB) |
| `img/spieler/junge-portrait.webp` | wie oben | wie oben | freigestellt, Quadrat 480×480 (x 190 bis 670, y 30 bis 510), auf 400×400, WebP Qualität 90 (27,4 KB) |
| `img/fig/buch.webp` | `01a2751a-9072-76ce-a339-a3ab60a04efb` | Bild-zu-Bild mit dem Mädchen als Stilvorlage, 2:3, 1K, Magenta-Hintergrund: älterer Buchhändler, weiße Haare, grauer Bart, runde Brille, braune Weste, grüne Schürze, Buch in der Hand | freigestellt, auf den Inhalt beschnitten, Höhe 620 (Breite 236), WebP Qualität 88 (36,2 KB) |
| `img/szenen/markt.jpg` | `01a27509-9d73-7e6b-b43f-548759006896` | Text-zu-Bild (Stilprobe), 16:9, 2K: Weihnachtsmarkt Sankt Petersburg 1892 am Abend, Schnee, geschnitzter Nussknacker rechts, Drehorgel, Wegweiser, freie Gasse unten, keine Personen | auf 1280×714, JPEG Qualität 80 (231,8 KB) |
| `img/szenen/buero.jpg` | `01a2751a-7b72-704e-9b3b-b25ebda7c4ae` | Bild-zu-Bild mit dem Markt als Stilvorlage, 16:9, 2K: Theaterbüro des Mariinski-Theaters 1892, Wandkalender rechts oben, Gemälde eines Mannes in Uniform links oben, Kommode mit Zahlenschloss in der Mitte, Spieluhr auf dem Regal links, Papierkorb links unten, schwere Tür rechts, Fenster links | auf 1280×714, JPEG Qualität 80 (191,3 KB) |
| `img/szenen/arbeitszimmer.jpg` | `01a2751a-7fad-7237-bae7-3ef9bb3f59e8` | wie das Büro: Arbeitszimmer von Tschaikowski, Klavier rechts, Notenpult rechts oben, Schreibtisch mit zerrissenen Notenblättern, Fenster mit Schnee, Tür links unten | auf 1280×714, JPEG Qualität 80 (209,1 KB) |
| `img/szenen/buchladen.jpg` | `01a2751f-f922-7c8e-9cc4-cbe5d4b46d35` (Ergebnis 0 von 2) | Bild-zu-Bild aus der ersten Fassung (`01a2751a-8485-706c-8533-05d759a585cb`), 16:9, 2K: nur die linke Seite korrigieren, Tür und Fenster liegen in einer Außenwand ohne Regale, Bücher oder Ablagen darüber; darüber schlichte warme Putzwand mit dunklen Deckenbalken, Hängelaterne und Garderobenhaken; alles andere identisch | auf 1280×714, JPEG Qualität 80 (205,5 KB) |
| `img/karte.jpg` | `01a2751a-8a62-794c-bbce-fbb62651f5d5` | Bild-zu-Bild mit der Karte der Stilprobe (`01a27509-a1db-7098-a918-24d5b7b44d56`), 16:9, 2K: Stadtplan Sankt Petersburg 1892, sieben größere Wahrzeichen (Weihnachtsmarkt unten links, Buchladen unten Mitte, Theater oben rechts, Süßwarengeschäft Mitte, Bühnenbauer-Werkstatt oben Mitte, Instrumentenbauer rechts Mitte, Hafen oben links), keine eingezeichneten Wege, keine Schrift | auf 1280×714, JPEG Qualität 80 (331,5 KB) |

### Außenansichten
Eine Fassade je Station, zu sehen bei der Ankunft an einem noch geschlossenen Ort (Wunsch des Auftraggebers, 14.12.2026). Gemeinsamer Prompt-Rahmen: gleicher Stil, flache Frontalansicht am Abend mit fallendem Schnee, freier verschneiter Gehweg im unteren Drittel, keine Personen, keine Schrift, keine Buchstaben oder Zahlen. Je eine Erzeugung mit einem Ergebnis.

| Datei | Erzeugungs-Id | Verfahren und Prompt (gekürzt) | Nachbearbeitung (Größe) |
|---|---|---|---|
| `img/szenen/aussen-theater.jpg` | `01a27521-ab34-7208-aed0-1f407660468d` | Bild-zu-Bild mit dem Markt als Stilvorlage, 16:9, 2K: Mariinski-Theater 1892: cremefarbene und hellgrüne Fassade mit Säulen, breite Treppe, großes Doppeltor, zwei Plakattafeln mit Tänzerinnen, Laternen, Straßenlaterne links, Schlitten in der Ferne | auf 1280×714, JPEG Qualität 80 (204,9 KB) |
| `img/szenen/aussen-buchladen.jpg` | `01a27521-af4b-7e4a-8fa7-513eea547b93` | Bild-zu-Bild mit dem Markt als Stilvorlage, 16:9, 2K: schmales Fachwerkhaus, Erkerfenster mit Büchern und kleinem Nussknacker, Tür mit Glocke, Holzschild mit offenem Buch, Kreidetafel (nur Zeichnungen), Laterne | auf 1280×714, JPEG Qualität 80 (177,7 KB) |
| `img/szenen/aussen-suesswaren.jpg` | `01a27521-b551-7bcf-b622-ed590c4cf5bc` | Bild-zu-Bild mit dem Markt als Stilvorlage, 16:9, 2K: Süßwarengeschäft in Rosa und Mint, gestreifte Markise, Schaufenster voller Lebkuchen und Marzipan, Schild mit Zuckerstange und Zuckerpflaume, Kreidetafel | auf 1280×714, JPEG Qualität 80 (222,6 KB) |
| `img/szenen/aussen-buehnenbau.jpg` | `01a27521-ba31-71c3-8f0c-f42eb0863553` | Bild-zu-Bild mit dem Markt als Stilvorlage, 16:9, 2K: Holzwerkstatt mit großem Scheunentor, angelehnte bemalte Kulissen (Wald, Burgturm, Schneeflockenhimmel), Farbeimer und Pinsel, Seitentür, Kreidetafel mit Krone, Masken und Sternen | auf 1280×714, JPEG Qualität 80 (185,2 KB) |
| `img/szenen/aussen-instrumentenbauer.jpg` | `01a27521-be3f-7d3c-ab45-6f5a73050199` | Bild-zu-Bild mit dem Markt als Stilvorlage, 16:9, 2K: Backsteinhaus, Schaufenster mit Geigen, Harfe, Horn und Flöte auf Samt, Tür mit Harfenschild, Kreidetafel mit Instrumenten, halb geschlossene Fensterläden | auf 1280×714, JPEG Qualität 80 (180,3 KB) |
| `img/szenen/aussen-hafen.jpg` | `01a27521-c3ee-7ce7-8837-540919978fc8` | Bild-zu-Bild mit dem Markt als Stilvorlage, 16:9, 2K: Holzkai im Hafen, Kran, Fässer und Kisten, eine große Transportkiste mit Seilgriffen, Backsteinlager mit Tor links, Segelschiff rechts, Wegweiser | auf 1280×714, JPEG Qualität 80 (245,6 KB) |

### Freistellen (Magenta entfernen)
Die Figuren werden mit `freistellen.py` (unten) freigestellt, dann mit `aufbereiten.py` zugeschnitten und gespeichert. Der Alphakanal ergibt sich aus der Magenta-Ähnlichkeit `m = min(R, B) − G` (auf dem Hintergrund etwa 245, in den Figuren 0 und weniger); die Randfarben werden entmischt (Magentaanteil abgezogen), im Randband von 3 Pixeln bleibt kein Magentastich. Die Bildränder (4 Pixel) werden immer durchsichtig, weil der äußerste Rand der Erzeugungen nicht ganz Magenta ist. Verkleinert wird mit vormultipliziertem Alpha (Lanczos), damit der Rand beim Verkleinern keinen Magentasaum bekommt.

Ausprobiert und verworfen: `ffmpeg -vf "colorkey=0xFF00FF:0.30:0.10"` ergibt einen harten Rand und ließ bei der Buchhändler-Figur rund 3 600 Pixel mit deutlichem Magentastich zurück (das eigene Verfahren: 0). Auch das Zurücknehmen des Alphakanals um 1 Pixel (`MinFilter`) wurde verworfen: Es macht die dunkle Kontur sichtbar dünner, und die Entmischung macht es unnötig.

Prüfung nach dem Freistellen: eine zusammenhängende Figur ohne Splitter, kein sichtbares Pixel mit `m > 20` (die Magenta-Reste), Ansicht auf hellem, dunklem und kariertem Grund (`docs/galerie.html`).

Wiederholen (Pfade anpassen; `QUELLE` enthält die `*-mag.png` und die 2752×1536-Bilder, `ARBEIT` ist ein leerer Ordner außerhalb des Projekts, beide Skripte liegen darin):
```sh
cd ARBEIT
for n in maedchen junge buchhaendler; do python3 -I freistellen.py QUELLE/$n-mag.png $n-voll.png; done
python3 -I aufbereiten.py PROJEKTORDNER ARBEIT QUELLE
```
Danach `npm run paket` (Strang `offline`), weil sich Bilder ändern.

`freistellen.py`:
```python
#!/usr/bin/env python3
"""Magenta (#FF00FF) entfernen. Aufruf: python3 -I freistellen.py EINGABE.png AUSGABE.png
Ergebnis: RGBA in voller Auflösung."""
import sys
import numpy as np
from PIL import Image, ImageFilter

LO, HI = 0.0, 240.0   # m bis LO: ganz sichtbar, ab HI: ganz durchsichtig, dazwischen linear
RAND = 4              # Pixel Bildrand, die immer durchsichtig werden (Erzeugungsartefakt)
MAG = np.array([255.0, 0.0, 255.0])

def freistellen(src, dst):
    rgb = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    # m = min(R,B) - G: etwa 245 auf Magenta, 0 und weniger in der Figur (grün, rot, braun, Haut, Grau)
    m = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]
    a = np.clip((HI - m) / (HI - LO), 0.0, 1.0)
    a[a < 0.05] = 0.0
    a[:RAND, :] = a[-RAND:, :] = 0.0
    a[:, :RAND] = a[:, -RAND:] = 0.0
    # Farben entmischen: Pixel = a * Figur + (1 - a) * Magenta
    fg = np.clip((rgb - (1.0 - a)[..., None] * MAG) / np.maximum(a, 0.05)[..., None], 0, 255)
    # Randband (3 Pixel an Durchsichtigem): übrigen Magentastich entfernen
    loch = Image.fromarray(((a < 0.5) * 255).astype(np.uint8))
    band = np.asarray(loch.filter(ImageFilter.MaxFilter(7))) > 0
    rest = np.minimum(fg[..., 0], fg[..., 2]) - fg[..., 1]
    abzug = np.where(band & (rest > 0), rest, 0.0)
    fg[..., 0] -= abzug
    fg[..., 2] -= abzug
    Image.fromarray(np.dstack([np.clip(fg, 0, 255), a * 255]).astype(np.uint8), 'RGBA').save(dst)

if __name__ == '__main__':
    freistellen(sys.argv[1], sys.argv[2])
```

`aufbereiten.py` (Quelle für den Buchladen ist `buchladen-v2a.png`, die zweite Fassung):
```python
#!/usr/bin/env python3
"""Spieler, Buchhändler, Szenen und Karte für das Spiel bauen.
Aufruf: python3 -I aufbereiten.py PROJEKTORDNER ARBEITSORDNER QUELLORDNER
ARBEITSORDNER enthält <name>-voll.png (Ausgabe von freistellen.py), QUELLORDNER die 2752x1536-Bilder."""
import os, sys
import numpy as np
from PIL import Image

PROJEKT, ARBEIT, QUELLE = sys.argv[1:4]

def verkleinern(im, groesse):
    """RGBA mit vormultipliziertem Alpha verkleinern (kein Magentasaum durch Mittelung)."""
    return im.convert('RGBa').resize(groesse, Image.LANCZOS).convert('RGBA')

def inhalt(im):
    ys, xs = np.where(np.asarray(im)[..., 3] > 10)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))

def webp(im, rel, qualitaet):
    pfad = os.path.join(PROJEKT, rel)
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    im.save(pfad, 'WEBP', quality=qualitaet, alpha_quality=100, method=6)
    print(rel, im.size, os.path.getsize(pfad))

def sprite(name):                       # 300x500, Füße 2 Pixel über dem unteren Rand, mittig
    k = inhalt(Image.open(f'{ARBEIT}/{name}-voll.png'))
    h = 496
    b = round(k.width * h / k.height)
    assert b <= 300
    leinwand = Image.new('RGBA', (300, 500), (0, 0, 0, 0))
    k = verkleinern(k, (b, h))
    leinwand.paste(k, ((300 - b) // 2, 2), k)
    webp(leinwand, f'img/spieler/{name}.webp', 90)

def portrait(name, box):                # Quadrat aus dem Original, auf 400x400
    k = Image.open(f'{ARBEIT}/{name}-voll.png').crop(box)
    webp(verkleinern(k, (400, 400)), f'img/spieler/{name}-portrait.webp', 90)

def figur(name, ziel):                  # auf den Inhalt beschnitten, Höhe 620
    k = inhalt(Image.open(f'{ARBEIT}/{name}-voll.png'))
    b = round(k.width * 620 / k.height)
    assert b <= 520
    webp(verkleinern(k, (b, 620)), ziel, 88)

def jpeg(quelle, rel, grenze):          # 1280x714, Qualität 80, bei Bedarf kleiner bis unter die Grenze
    im = Image.open(f'{QUELLE}/{quelle}.png').convert('RGB').resize((1280, 714), Image.LANCZOS)
    pfad = os.path.join(PROJEKT, rel)
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    q = 80
    while True:
        im.save(pfad, 'JPEG', quality=q, optimize=True, subsampling='4:2:0')
        n = os.path.getsize(pfad)
        if n <= grenze or q <= 60:
            break
        q -= 2
    print(rel, im.size, 'Qualität', q, n)

for n, box in (('maedchen', (190, 40, 670, 520)), ('junge', (190, 30, 670, 510))):
    sprite(n)
    portrait(n, box)
figur('buchhaendler', 'img/fig/buch.webp')
for name, quelle in (('markt', 'markt'), ('buero', 'buero'), ('arbeitszimmer', 'arbeitszimmer'), ('buchladen', 'buchladen-v2a')):
    jpeg(quelle, f'img/szenen/{name}.jpg', 300_000)
for name in ('theater', 'buchladen', 'suesswaren', 'buehnenbau', 'instrumentenbauer', 'hafen'):
    jpeg(f'aussen-{name}', f'img/szenen/aussen-{name}.jpg', 300_000)
jpeg('karte2', 'img/karte.jpg', 350_000)
```

### Bekannte kleine Mängel
- `img/szenen/buero.jpg`: behoben am 15.12.2026. Der erste Entwurf zeigte auf dem Kalender einen russischen Titel mit Schreibfehlern und verstümmelten Monatsnamen. Ersetzt durch Artlist-Erzeugung `01a27715-9cb2-7878-a318-17dea726c63d` (Ergebnis 0 von 2, Bild-zu-Bild aus `01a2751a-7b72-704e-9b3b-b25ebda7c4ae`, 16:9, 2K, 260 Credits für zwei Varianten, die zweite verworfen): Der Kalender zeigt jetzt groß lesbar „1892“ über einem Raster, der Rest des Bildes ist unverändert. Das Bild wurde wie die übrigen Kulissen auf 1280×714 verkleinert (JPEG Qualität 80, 187,4 KB). Zweite Änderung am 15.12.2026: Die Glastür mit Straßenblick links führte im Spiel ins Foyer, das passte nicht. Ersetzt durch eine schlichte geschlossene Holztür (Artlist-Erzeugung `01a278d9-c20d-7908-bf58-c21b57454e0b`, Ergebnis 0 von 2, Bild-zu-Bild aus `01a27715-9cb2-7878-a318-17dea726c63d`, 260 Credits für zwei Varianten, die zweite verworfen); Kalender 1892 und alles übrige unverändert.
- `img/karte.jpg`: Auf dem Schild des Instrumentenbauers steht das englische „INSTRUMENT MAKER“.
- `img/fig/buch.webp`: Der Buchhändler hält das Buch aufgeschlagen, verlangt war ein geschlossenes.
- `img/szenen/buchladen.jpg`: Die erste Fassung hatte Regale über Tür und Fenstern der Außenwand (baulich unmöglich); ersetzt durch die zweite Fassung (Erzeugung `01a2751f-f922-7c8e-9cc4-cbe5d4b46d35`, Ergebnis 0 von 2, die Variante B ist verworfen, 260 Credits).
- `img/szenen/aussen-buchladen.jpg` und `aussen-suesswaren.jpg`: Im Hintergrund steht eine Kirche im Stil der Erlöserkirche auf dem Blut, die 1892 noch im Bau war. In `aussen-buehnenbau.jpg` und `aussen-hafen.jpg` stehen ähnliche Zwiebelkuppeln in der Ferne.
- `img/szenen/aussen-instrumentenbauer.jpg`: Die Hängelaterne sitzt auf der Dachkante.
- Alles ist klein und stört das Spiel nicht; bei Bedarf lässt es sich mit einer Bildbearbeitung („nur den Text ersetzen“) beseitigen.

### Kosten
Stilprobe 440 Credits. Welle 1: 790 Credits, dazu 260 für die Korrektur des Buchladens und 780 für die sechs Außenansichten (je 130), zusammen 1830 Credits (Stand 14.12.2026; nach den ersten 790 Credits betrug das Guthaben etwa 33 380).

Alle Bilder sind KI-erzeugt. Ein Hinweis in `CREDITS` (`data.js`) ist nicht angelegt; `data.js` gehört nicht zum Strang `medien`, der Auftraggeber entscheidet darüber.

## Bildmaterial Welle 2 und 3 (Innenräume, Figuren, Rätselbilder)

Alle Bilder dieses Abschnitts sind **KI-erzeugt**: Artlist (Toolkit, Konto des Auftraggebers), Modell „Nano Banana 2“, am 14.12.2026, Bild-zu-Bild mit einem bestätigten Bild aus Welle 1 als Stilvorlage, Stilanker wie in Welle 1. Die Originale (2752×1536 für Innenräume und Rätselbilder, 848×1264 für Figuren, Maus 1200×896) liegen nicht im Projekt. Die Herkunftsprotokolle der Erzeugung (Ids, Prompts, Auffälligkeiten) standen in drei Dateien `herkunft.md` außerhalb des Projekts; ihr Inhalt steht hier.

**Nutzungsbedingungen.** Die Bedingungen von Artlist für erzeugte Inhalte hat noch niemand geprüft. Der Auftraggeber muss sie bestätigen, bevor ein Hinweis in `CREDITS` (`data.js`) kommt; `data.js` gehört nicht zum Strang `medien`.

### Innenräume Akt 2 bis 4 (Welle 2)
Anlass: Nach Welle 1 fehlten Szenen (Süßwarengeschäft innen, Bühne und weitere). Die Liste folgt dem Drehbuch-Gerüst (`docs/superpowers/specs/2026-12-14-drehbuch-geruest.md`): alle Stationen der Akte 2 bis 4 ohne die schon vorhandenen Bilder.

**Verfahren.** Bild-zu-Bild mit `buero.png` (Erzeugung `01a2751a-7b72-704e-9b3b-b25ebda7c4ae`, Stilvorlage aus Welle 1) als Referenz, 16:9, 2K, je ein Ergebnis, je 130 Credits. Gemeinsamer Rahmen im Prompt: gleicher Stil, flache Frontalansicht eines Innenraums, freier Boden im unteren Drittel zum Gehen, Türen und Fenster nur in schlichten Wandabschnitten (Folge des Hinweises zum Buchladen), keine Personen, keine Schrift, keine Buchstaben oder Zahlen.

| Datei | Erzeugungs-Id | Station | Inhalt (gekürzt) | Nachbearbeitung (Größe) |
|---|---|---|---|---|
| `img/szenen/suesswaren.jpg` | `01a275fb-3bff-7543-86ce-c22394cd0d4d` | Süßwarengeschäft, Akt 2 | Süßwarenladen in Rosa und Mint, langer Ladentisch mit Gläsern und Waage, Regale mit Dosen, Marzipan, Lebkuchen, Turm aus Zuckerpflaumen, Girlanden, Ladentür mit Glocke rechts, Tür zum Lager links | auf 1280×714, JPEG Qualität 80 (214,6 KB) |
| `img/szenen/buehnenbau.jpg` | `01a275fb-4099-758f-9263-55085659bf0b` | Werkstatt des Bühnenbauers, Akt 2 | hohe Holzhalle, halb bemalte Kulissen (Winterwald, Schloss), Werkbank mit Farben und Werkzeug, kleines Modelltheater links, Leiter, halb fertige Tanne, großes Tor rechts | auf 1280×714, JPEG Qualität 80 (209,2 KB) |
| `img/szenen/probensaal.jpg` | `01a275fb-44ca-7809-9da0-a2d2935865c7` | Probensaal, Akt 2 (Schneeflocken, Dirigentenpult) und Akt 3 (Tanzgruppen) | Spiegelwand, Ballettstange, Dirigentenpult mit Notenständer und Taktstock, Klavier rechts, Papierschneeflocken, Bank mit Ballettschuhen; geändert am 15.12.2026: der erste Entwurf hatte links eine Glastür und Fenster, die baulich unmöglich in den Raum ragten, ersetzt durch Erzeugung `01a278b1-59b8-7113-abab-8f2d5d110d73` (Ergebnis 0 von 2, Bild-zu-Bild aus `01a275fb-44ca-7809-9da0-a2d2935865c7`, 260 Credits für zwei Varianten, die zweite verworfen): links eine glatte Holzwand ohne Tür und Fenster | auf 1280×714, JPEG Qualität 80 (171,0 KB) |
| `img/szenen/instrumentenbauer.jpg` | `01a275fb-497c-774b-83ab-49f497999f0e` | Werkstatt des Instrumentenbauers, Akt 3 | große Harfe in der Mitte mit Stimmschlüssel, Werkbank mit Geigen, Instrumente an der Wand, kleine Trommel im Regal, Schnittmodell eines kleinen Tasteninstruments am Tisch rechts | auf 1280×714, JPEG Qualität 80 (200,3 KB) |
| `img/szenen/probebuehne.jpg` | `01a275fb-4e76-79a3-817a-3eceb73d3664` | Probebühne, Akt 3 (Celesta-Aufgabe) | Bühnenboden mit Fußlichtern, dunkelrote Vorhänge, halb bemalter Winterwald-Prospekt, kleines Tasteninstrument ohne Frontplatte (eines der Hämmerchen fehlt), lose Plättchen und ein Hämmerchen auf einem Tuch, offene Transportkiste mit Stroh links | auf 1280×714, JPEG Qualität 80 (176,4 KB) |
| `img/szenen/orchestergraben.jpg` | `01a275fb-548c-7f49-b13d-b8a6836607f7` | Orchestergraben, Akt 4 | gebogene Stuhlreihen mit Notenständern, Instrumente auf den Stühlen, Harfe links, Pauken hinten rechts, Dirigentenpult vorn in der Mitte, Fußlichter oben | auf 1280×714, JPEG Qualität 80 (220,5 KB) |
| `img/szenen/kulissenlager.jpg` | `01a275fb-5b2f-7c8a-8587-99a669452b31` | Kulissenlager, Akt 4 (Kunstwerk-Baukasten) | hohe Halle mit Seilen, Stapel bemalter Kulissen (Tannen, Schloss, Süßigkeiten, Schneeflocken), Werktisch mit Papierformen, Leiter, großes Tor rechts | auf 1280×714, JPEG Qualität 80 (236,0 KB) |
| `img/szenen/zuschauerraum.jpg` | `01a275fb-5f1e-7df3-8fa8-b03e73f2d0de` | Zuschauerraum, Akt 4 (Uraufführung) | blau-goldener Saal, Sitzreihen und Mittelgang, Ränge und Logen, Kronleuchter, geschlossener Vorhang mit Fußlichtern | auf 1280×714, JPEG Qualität 80 (284,3 KB) |

### Foyer des Theaters (15.12.2026, Wunsch des Auftraggebers: Verteiler zwischen den Räumen)
`img/szenen/foyer.jpg`: Eingangshalle des Mariinski-Theaters, Artlist-Erzeugung `01a278c4-cd28-7f3f-8f6d-ff8b81e05800` (Ergebnis 0 von 2, Bild-zu-Bild aus dem Zuschauerraum `01a275fb-5f1e-7df3-8fa8-b03e73f2d0de`, 16:9, 2K, 260 Credits für zwei Varianten, die zweite verworfen), auf 1280×714, JPEG Qualität 80 (209,2 KB). Von links nach rechts: große braune Eingangstür (linke Seitenwand, Schnee auf der Schwelle), Garderobentresen mit Haken und Glocke, gerahmter Hausplan (Linien ohne Schrift), schlichte Tür, Rundbogentür mit Ballettschuh über dem Sturz, schmale Tür (rechte Seitenwand) und blaugoldene Doppeltür. Alle Türen liegen in glatten Wandstücken. Bekannte kleine Mängel: keine.

### Celesta-Rätselbilder (Welle 3)
Stilvorlage: die Probebühne (`01a275fb-4e76-79a3-817a-3eceb73d3664`), Bild-zu-Bild, 16:9, 2K, 130 Credits je Erzeugung. Das defekte Bild entstand durch eine Minimal-Bearbeitung des ersten defekten Versuchs statt neu aus dem heilen Bild.

| Datei | Erzeugungs-Id | Verfahren und Prompt (gekürzt) | Nachbearbeitung (Größe) |
|---|---|---|---|
| `img/celesta/offen-heil.jpg` | `01a27615-456a-7cbe-a052-991a93beca2d` | Aufgeschnittene Celesta, Frontalansicht, braune Wand: acht Stahlplättchen auf Resonanzkästchen, von links lang nach rechts kurz, Filzhämmerchen auf Hebeln, Tasten darunter | auf 1280×714, JPEG Qualität 80 (149,8 KB) |
| `img/celesta/offen-defekt.jpg` | `01a27616-f696-78ac-ab8f-ec6121e5967e` | Bild-zu-Bild aus dem ersten defekten Versuch (`01a27615-f37c-7abd-9596-d339859f634c`), nur Änderung: Plättchen 3 und 4 samt Kästchen vertauschen (3 deutlich kürzer als 4), alles andere unverändert. Zu sehen sind drei Fehler: Hämmerchen über Plättchen 5 fehlt, Plättchen 3 kürzer als 4, loses Filzhämmerchen mit abgebrochenem Stiel und Stimmschlüssel auf einem grauen Tuch unten rechts | auf 1280×714, JPEG Qualität 80 (155,7 KB) |

### Figuren (Welle 3)
Bild-zu-Bild mit der freigegebenen Spielerin (`img/spieler/maedchen.webp`, Erzeugung `01a2751a-72cc-7074-978a-f0d7224d72ce`) als Stilvorlage, 2:3 (die Maus 4:3), 1K (848×1264, Maus 1200×896), je ein Bild, PNG ohne Alpha. Rahmen im Prompt: gleicher Anime-Stil, anderer Charakter, Ganzkörper, stehend, im Dreiviertelprofil nach rechts, ganz im Bild mit kleinem Rand, völlig einfarbiger Hintergrund, Winterkleidung Sankt Petersburg 1892, kein Text; dazu die Beschreibung. Der Hintergrund ist je nach Kleidung der Figur Magenta oder Grün (dunkelgrüne Kleidung auf Grün gäbe Kanten, die man nicht trennen kann). Er liegt bei Magenta etwa bei `#FD00F8` (Soll `#FF00FF`), bei Grün etwa bei `#06F604` (Soll `#00FF00`), gemessen am Rand der Bilder. Der Hintergrund ist praktisch gleichmäßig (Streuung etwa 1 bis 2 Stufen im Randring, kein Verlauf, kein Bodenschatten). Bei den Magenta-Bildern liegt unten und rechts ein 1 bis 2 Pixel breiter, hellerer Streifen; deshalb werden zuerst 4 Pixel an allen Rändern abgeschnitten. Keine Figur enthält Text.

| Datei | Quelle (Hintergrund) | Erzeugungs-Id | Beschreibung (gekürzt) | Ergebnis |
|---|---|---|---|---|
| `img/fig/pip.webp` | `pip-gruen.png` (grün) | `01a27615-708d-7f3c-bafb-7556443faac6` | Pip, rundliche Hamster-Maus, braunes Fell, rosa Ohren, rotes Halstuch mit Spiralmuster, Ledertasche | 380×620, WebP Qualität 85 (50,7 KB), ersetzt die ältere Figur |
| `img/fig/tsch.webp` | `tschaikowski-mag.png` (magenta) | `01a27615-7513-76ad-bca0-6191ac54f693` | Komponist Anfang fünfzig, graues Haar, Vollbart, schwarzer Gehrock, Federkiel und Notenblätter | 276×620, WebP Qualität 85 (28,7 KB), ersetzt die ältere Figur |
| `img/fig/erz.webp` | `erzaehlerin-mag.png` (magenta) | `01a27615-7afd-76cf-ab74-1e26e48fcf32` | Erzählerin Mitte dreißig, Haarknoten, runde Brille, dunkelblaues Kleid, cremefarbener Strickschal, altes Buch | 222×620, WebP Qualität 85 (29,8 KB), ersetzt die ältere Figur |
| `img/fig/clara.webp` | `clara-mag.png` (magenta) | `01a27615-8006-7843-a05d-d4a9193e1a35` | Mädchen (zehn), lange gewellte braune Haare, weißes Nachthemd mit rosa Schleife, weiße Pantoffeln | 208×620, WebP Qualität 85 (26,6 KB), ersetzt die ältere Figur |
| `img/fig/nuss.webp` | `nussknacker-mag.png` (magenta) | `01a27615-86e5-716a-ad61-d6cd132949e8` | geschnitzter Nussknacker-Soldat, schwarzer Tschako mit goldenem Wappen, weißer Bart, roter Rock, weiße Hose, schwarze Stiefel | 194×620, WebP Qualität 85 (31,0 KB), ersetzt die ältere Figur |
| `img/fig/fee.webp` | `zuckerfee-gruen.png` (grün) | `01a27615-8b66-798e-9742-47b625722830` | Zuckerfee, fliederfarbenes Tutu, Diadem, Haarknoten, Zauberstab mit Stern, auf Spitze | 391×620, WebP Qualität 85 (47,7 KB), ersetzt die ältere Figur |
| `img/fig/koenig.webp` | `maeusekoenig-gruen.png` (grün) | `01a27615-8f46-781e-9e44-f132f61a277d` | Mäusekönig, dicke dunkelgraue Maus, goldene Krone, lila Umhang am Hals geknotet, freches Grinsen, Pfoten in den Hüften | 398×620, WebP Qualität 85 (50,4 KB), ersetzt die ältere Figur |
| `img/fig/maus.webp` | `maus-gruen.png` (grün) | `01a27617-a4d1-7d59-b32a-777a1b509a5d` | kleine graue Maus im Gehen von der Seite nach rechts, rosa Nase und Ohren, lange dünne Schwanzschlinge, ohne Kleidung (zweiter Versuch) | 320×197, WebP Qualität 85 (14,1 KB), ersetzt die ältere Figur |
| `img/fig/drehorgel.webp` | `drehorgelspieler-mag.png` (magenta) | `01a27615-9a55-7828-bddc-36887bf22efa` | alter Straßenmusikant, Schiebermütze, Strickschal, geflickter brauner Mantel, fingerlose Handschuhe, Drehorgel am Riemen | 270×620, WebP Qualität 85 (37,8 KB), neu |
| `img/fig/haendlerin.webp` | `suesswarenhaendlerin-gruen.png` (grün) | `01a27615-9eba-7bd9-8518-4bb41676ed11` | rundliche Frau in den Fünfzigern, weiße Haube, rosa-weiß gestreifte Schürze, mintgrünes Kleid, Tablett mit Lebkuchen, Zuckerstangen, Marzipanfrüchten | 305×620, WebP Qualität 85 (41,4 KB), neu |
| `img/fig/buehnenbauer.webp` | `buehnenbauer-mag.png` (magenta) | `01a27615-a2c1-77dd-9427-766a4d12b330` | breitschultriger Bühnenbauer Mitte vierzig, hochgekrempelte Ärmel, Latzhose, flache Mütze, großer Pinsel, weißer Farbstreifen, herzhaftes Lachen | 272×620, WebP Qualität 85 (41,1 KB), neu |
| `img/fig/instrumentenbauer.webp` | `instrumentenbauer-mag.png` (magenta) | `01a27615-a69f-7e08-b292-9f55c63e3c2b` | hagerer älterer Instrumentenbauer, runde Brille, Lupe auf der Stirn, Lederschürze, Maßband um den Hals, kleine Geige und Bogen | 231×620, WebP Qualität 85 (39,2 KB), neu |
| `img/fig/iwanow.webp` | `iwanow-mag.png` (magenta) | `01a27615-ab1b-7fbf-86a8-3ee1ccb6ce2e` | Ballettmeister Lev Iwanow, etwa sechzig, grauer Schnurrbart, Geheimratsecken, langer dunkler Mantel mit Samtkragen, Seidenkrawatte, Gehstock | 237×620, WebP Qualität 85 (27,6 KB), neu |
| `img/fig/hafenarbeiter.webp` | `hafenarbeiter-mag.png` (magenta) | `01a27615-af19-7b3d-a4d6-1e7f86c38e33` | stämmiger Hafenarbeiter, brauner Wollmantel, graue Wollmütze, große Fäustlinge, Seil über der Schulter, rote Wangen, kurzer Bart | 251×620, WebP Qualität 85 (36,6 KB), neu |
| `img/fig/dirigent.webp` | `dirigent-mag.png` (magenta) | `01a27615-b429-7537-97f3-6969bfd57953` | eleganter Dirigent Mitte vierzig, schwarzer Frack mit weißer Fliege, weiße Handschuhe, leicht gewelltes dunkles Haar, erhobener Taktstock | 329×620, WebP Qualität 85 (29,7 KB), neu |

**Ersetzen der acht Figuren.** `pip`, `tsch`, `erz`, `clara`, `nuss`, `fee`, `koenig`, `maus` haben dieselben Dateinamen wie die älteren Figuren (Manga-Sitzung) und ersetzen sie; die alten Fassungen stehen in der Git-Historie. `img/fig/buch.webp` blieb unverändert. Kein Code musste angepasst werden: Die Maße ändern sich nur in der Breite (alle Figuren sind wie bisher 620 Pixel hoch, die Maus ist jetzt 320×197 statt 320×152). Die Maus schaut wie die alte nach rechts.

### Freistellen (Magenta und Grün)
Wie in Welle 1 (siehe oben): Alphakanal aus dem Abstand zur Hintergrundfarbe, Entmischen der Randfarben, Verkleinern mit vormultipliziertem Alpha. Erweitert wurde das Verfahren in `freistellen2.py` (unten), weil es zwei Hintergrundfarben gibt und die Farbe je Bild etwas anders ist:
- Die Hintergrundfarbe wird je Bild aus dem Median eines 30 Pixel breiten Randrings geschätzt. Magenta (Grünanteil klein) misst `min(R,B) − G`, Grün misst `G − max(R,B)`; auf dem Hintergrund liegt das Maß bei 236 bis 248, in den Figuren bei 0 und weniger (Ausnahmen: mintgrünes Kleid der Händlerin und grüner Rock des Mäusekönigs bis etwa 50, der lila Schlips Iwanows etwa 20 bis 40).
- Als sicherer Hintergrund gilt ein Pixel ab der Hälfte des Hintergrundmaßes. Der Hintergrund wächst von dort bis zu 8 Pixel über schwächere Pixel (ab einem Viertel), damit schmale Lücken von 2 bis 4 Pixel Breite (zwischen den Beinen Tschaikowskis, des Nussknackers, zwischen Stock und Hand Iwanows) nicht stehen bleiben: Dort erreicht kein Pixel den sicheren Wert, weil beide Seiten dunkle Konturen haben.
- Halbtransparenz gibt es nur in einem Band von 3 Pixeln um den Hintergrund. Alles weiter innen ist deckend; so können rote Röcke, rosa Wangen, die rote Weste, das rosa Tutu oder der grüne Rock nicht durchlöchert werden, auch wenn ihre Farbe dem Hintergrund nahekommt.
- Im Band wird der Alphawert mit einer dunklen Kontur als Figurfarbe gerechnet (`MFIG = −12` statt 0). Mit 0 wurden die dünnen Schnurrhaare von Pip und dem Mäusekönig olivgrün; so bleiben sie braungrau.
- Die Bildränder werden nicht durchsichtig gemacht, sondern abgeschnitten (4 Pixel), bevor etwas gerechnet wird.

Ergebnis (Prüfung auf dem fertigen WebP): Jede Figur ist ein zusammenhängendes Teil (keine Splitter, auch die Schnurrhaare hängen zusammen); an den Rändern bleibt kein Pixel mit Hintergrundstich (Magenta: höchstens 2 Pixel über Maß 20, meist 0). Eingeschlossene durchsichtige Flächen sind echte Lücken (zwischen Beinen und Arm, Haarlücken, Zwischenräume im Stern des Zauberstabs). Geprüft auf hellem, dunklem und kariertem Grund (`docs/galerie.html`), vergrößert an Haaren, Händen, Fell, Schnurrhaaren und Taktstock.

Wiederholen (Pfade anpassen; `QUELLE` enthält die `*-mag.png` und `*-gruen.png` der Figuren, `ARBEIT` ist ein leerer Ordner außerhalb des Projekts, in dem die drei Skripte liegen):
```sh
cd ARBEIT
mkdir voll
for n in pip-gruen tschaikowski-mag erzaehlerin-mag clara-mag nussknacker-mag zuckerfee-gruen maeusekoenig-gruen maus-gruen \
         drehorgelspieler-mag suesswarenhaendlerin-gruen buehnenbauer-mag instrumentenbauer-mag iwanow-mag hafenarbeiter-mag dirigent-mag; do
  python3 -I freistellen2.py QUELLE/$n.png voll/$n.png
done
python3 -I figuren.py voll PROJEKTORDNER/img/fig
python3 -I szenen.py PROJEKTORDNER QUELLE_WELLE2 QUELLE_INSTRUMENTE
```
Danach `npm run paket` (Strang `offline`), weil sich Bilder ändern.

`freistellen2.py`:
```python
#!/usr/bin/env python3
"""Magenta oder Grün entfernen. Aufruf: python3 -I freistellen2.py EINGABE.png AUSGABE.png
Die Hintergrundfarbe wird aus dem Rand geschätzt (Median), Magenta oder Grün ergibt sich daraus.
Ergebnis: RGBA in voller Auflösung, 4 Pixel an allen Rändern abgeschnitten."""
import sys
import numpy as np
from PIL import Image, ImageFilter

CROP = 4        # Pixel, die an allen Rändern weggeschnitten werden (heller Streifen unten und rechts)
RING = 30       # Breite des Randrings für die Schätzung der Hintergrundfarbe
SICHER = 0.5    # ab diesem Anteil des Hintergrundmaßes gilt ein Pixel sicher als Hintergrund
SCHWACH = 0.25  # ab diesem Anteil zählt ein Pixel mit, wenn es an sicheren Hintergrund grenzt (schmale Lücken, dunkle Konturen daneben)
WACHSEN = 8     # höchstens so viele Pixel wächst der Hintergrund über schwache Pixel hinaus
MFIG = -12      # Maß der dunklen braunen Konturen am Figurenrand (nicht 0: sonst werden dünne Linien olivgrün oder violett)
BAND = 3        # Pixel um den sicheren Hintergrund, in denen Halbtransparenz berechnet wird
RESTBAND = 7    # Fenstergröße (MaxFilter) für das Entfernen restlicher Hintergrundfarbe am Rand

def mass(rgb, magenta):
    """Abstandsmaß zum Hintergrund: Magenta min(R,B)-G, Grün G-max(R,B). Hintergrund etwa 240 bis 248, Figur 0 und weniger."""
    if magenta:
        return np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]
    return rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2])

def freistellen(src, dst, bericht=True):
    rgb = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)[CROP:-CROP, CROP:-CROP]
    h, w = rgb.shape[:2]
    ring = np.concatenate([rgb[:RING].reshape(-1, 3), rgb[-RING:].reshape(-1, 3),
                           rgb[:, :RING].reshape(-1, 3), rgb[:, -RING:].reshape(-1, 3)])
    bg = np.median(ring, axis=0)
    magenta = bg[1] < 128                          # Grünanteil klein: Magenta, sonst Grün
    mbg = float(mass(bg[None, None, :], magenta)[0, 0])
    m = mass(rgb, magenta)
    sicher = m > SICHER * mbg                      # sicher Hintergrund
    # Hintergrund wächst über schwache Pixel (Lücken von 2 bis 4 Pixel Breite erreichen den sicheren Wert nie)
    schwach = m > SCHWACH * mbg
    wuchs = sicher.copy()
    for _ in range(WACHSEN):
        neu = np.asarray(Image.fromarray((wuchs * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
        neu &= schwach
        if (neu == wuchs).all():
            break
        wuchs = neu | wuchs
    # Band um den Hintergrund: nur dort gibt es Halbtransparenz (Randpixel, die Hintergrund und Figur mischen)
    maske = Image.fromarray((wuchs * 255).astype(np.uint8))
    band = np.asarray(maske.filter(ImageFilter.MaxFilter(2 * BAND + 1))) > 0
    a = np.clip((mbg - m) / (mbg - MFIG), 0.0, 1.0)  # Mischmodell: Pixel = a * Figur + (1 - a) * Hintergrund
    a[a > 0.95] = 1.0
    a = np.where(band, a, 1.0)
    a[sicher] = 0.0
    a[a < 0.05] = 0.0
    # Farben entmischen
    fg = np.clip((rgb - (1.0 - a)[..., None] * bg) / np.maximum(a, 0.05)[..., None], 0, 255)
    # Randband: restlichen Hintergrundstich entfernen
    loch = Image.fromarray(((a < 0.5) * 255).astype(np.uint8))
    nah = np.asarray(loch.filter(ImageFilter.MaxFilter(RESTBAND))) > 0
    rest = mass(fg, magenta)
    abzug = np.where(nah & (rest > 0), rest, 0.0)
    if magenta:
        fg[..., 0] -= abzug; fg[..., 2] -= abzug
    else:
        fg[..., 1] -= abzug
    out = np.dstack([np.clip(fg, 0, 255), a * 255]).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(dst)
    if bericht:
        print(f'{src.split("/")[-1]}: Hintergrund {bg.round().astype(int).tolist()} {"Magenta" if magenta else "Grün"} Maß {mbg:.0f}, '
              f'halbtransparent {int(((a > 0) & (a < 1)).sum())}, sichtbar {int((a > 0.5).sum())}')

if __name__ == '__main__':
    freistellen(sys.argv[1], sys.argv[2])
```

`figuren.py` (Zuschnitt auf den Inhalt, Verkleinern mit vormultipliziertem Alpha, WebP Qualität 85, bei mehr als 70 KB schrittweise niedriger; keine Figur brauchte das):
```python
[('pip', 'pip-gruen', 'grün', '01a27615-708d-7f3c-bafb-7556443faac6', 'Pip, rundliche Hamster-Maus, braunes Fell, rosa Ohren, rotes Halstuch mit Spiralmuster, Ledertasche'), ('tsch', 'tschaikowski-mag', 'magenta', '01a27615-7513-76ad-bca0-6191ac54f693', 'Komponist Anfang fünfzig, graues Haar, Vollbart, schwarzer Gehrock, Federkiel und Notenblätter'), ('erz', 'erzaehlerin-mag', 'magenta', '01a27615-7afd-76cf-ab74-1e26e48fcf32', 'Erzählerin Mitte dreißig, Haarknoten, runde Brille, dunkelblaues Kleid, cremefarbener Strickschal, altes Buch'), ('clara', 'clara-mag', 'magenta', '01a27615-8006-7843-a05d-d4a9193e1a35', 'Mädchen (zehn), lange gewellte braune Haare, weißes Nachthemd mit rosa Schleife, weiße Pantoffeln'), ('nuss', 'nussknacker-mag', 'magenta', '01a27615-86e5-716a-ad61-d6cd132949e8', 'geschnitzter Nussknacker-Soldat, schwarzer Tschako mit goldenem Wappen, weißer Bart, roter Rock, weiße Hose, schwarze Stiefel'), ('fee', 'zuckerfee-gruen', 'grün', '01a27615-8b66-798e-9742-47b625722830', 'Zuckerfee, fliederfarbenes Tutu, Diadem, Haarknoten, Zauberstab mit Stern, auf Spitze'), ('koenig', 'maeusekoenig-gruen', 'grün', '01a27615-8f46-781e-9e44-f132f61a277d', 'Mäusekönig, dicke dunkelgraue Maus, goldene Krone, lila Umhang am Hals geknotet, freches Grinsen, Pfoten in den Hüften'), ('maus', 'maus-gruen', 'grün', '01a27617-a4d1-7d59-b32a-777a1b509a5d', 'kleine graue Maus im Gehen von der Seite nach rechts, rosa Nase und Ohren, lange dünne Schwanzschlinge, ohne Kleidung (zweiter Versuch)'), ('drehorgel', 'drehorgelspieler-mag', 'magenta', '01a27615-9a55-7828-bddc-36887bf22efa', 'alter Straßenmusikant, Schiebermütze, Strickschal, geflickter brauner Mantel, fingerlose Handschuhe, Drehorgel am Riemen'), ('haendlerin', 'suesswarenhaendlerin-gruen', 'grün', '01a27615-9eba-7bd9-8518-4bb41676ed11', 'rundliche Frau in den Fünfzigern, weiße Haube, rosa-weiß gestreifte Schürze, mintgrünes Kleid, Tablett mit Lebkuchen, Zuckerstangen, Marzipanfrüchten'), ('buehnenbauer', 'buehnenbauer-mag', 'magenta', '01a27615-a2c1-77dd-9427-766a4d12b330', 'breitschultriger Bühnenbauer Mitte vierzig, hochgekrempelte Ärmel, Latzhose, flache Mütze, großer Pinsel, weißer Farbstreifen, herzhaftes Lachen'), ('instrumentenbauer', 'instrumentenbauer-mag', 'magenta', '01a27615-a69f-7e08-b292-9f55c63e3c2b', 'hagerer älterer Instrumentenbauer, runde Brille, Lupe auf der Stirn, Lederschürze, Maßband um den Hals, kleine Geige und Bogen'), ('iwanow', 'iwanow-mag', 'magenta', '01a27615-ab1b-7fbf-86a8-3ee1ccb6ce2e', 'Ballettmeister Lev Iwanow, etwa sechzig, grauer Schnurrbart, Geheimratsecken, langer dunkler Mantel mit Samtkragen, Seidenkrawatte, Gehstock'), ('hafenarbeiter', 'hafenarbeiter-mag', 'magenta', '01a27615-af19-7b3d-a4d6-1e7f86c38e33', 'stämmiger Hafenarbeiter, brauner Wollmantel, graue Wollmütze, große Fäustlinge, Seil über der Schulter, rote Wangen, kurzer Bart'), ('dirigent', 'dirigent-mag', 'magenta', '01a27615-b429-7537-97f3-6969bfd57953', 'eleganter Dirigent Mitte vierzig, schwarzer Frack mit weißer Fliege, weiße Handschuhe, leicht gewelltes dunkles Haar, erhobener Taktstock')]
```

`szenen.py` (Innenräume und Celesta-Bilder, 1280×714, JPEG Qualität 80, bei mehr als 300 KB schrittweise niedriger; keines brauchte das):
```python
#!/usr/bin/env python3
"""Innenräume (Welle 2) und Celesta-Rätselbilder (Welle 3) auf 1280x714 verkleinern, JPEG.
Aufruf: python3 -I szenen.py PROJEKTORDNER QUELLE_WELLE2 QUELLE_INSTRUMENTE"""
import os, sys
from PIL import Image

PROJEKT, WELLE2, INSTR = sys.argv[1:4]
GRENZE = 300_000

def jpeg(quelle, rel):
    im = Image.open(quelle).convert('RGB').resize((1280, 714), Image.LANCZOS)
    pfad = os.path.join(PROJEKT, rel)
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    q = 80
    while True:
        im.save(pfad, 'JPEG', quality=q, optimize=True, subsampling='4:2:0')
        n = os.path.getsize(pfad)
        if n <= GRENZE or q <= 60:
            break
        q -= 2
    print(rel, im.size, 'Qualität', q, n)

for name in ('suesswaren', 'buehnenbau', 'probensaal', 'instrumentenbauer', 'probebuehne', 'orchestergraben', 'kulissenlager', 'zuschauerraum'):
    jpeg(f'{WELLE2}/innen-{name}.png', f'img/szenen/{name}.jpg')
for name in ('heil', 'defekt'):
    jpeg(f'{INSTR}/celesta-offen-{name}.png', f'img/celesta/offen-{name}.jpg')
```

### Instrumente (Welle 3, `img/instrumente/`)
22 Orchesterinstrumente als einzelne Bilder, Stil und Verfahren wie die Figuren. Die Erzeugung (Artlist, „Nano Banana 2“, am 14.12.2026) lief in zwei Teilen:
- **Vier Blätter** (A Schlagwerk, B Holzbläser, C Streicher, D Blech), Bild-zu-Bild, 16:9, 2K (2752×1536), 130 Credits je Erzeugung, vor Magenta. Stilvorlage der Blätter: Erzeugung `01a2751a-7b72-704e-9b3b-b25ebda7c4ae` (Büro, Welle 1). Blatt A: Triangel, Tamburin, Glockenspiel, kleine Trommel, große Trommel, Becken, Pauke, Celesta (4×2); Blatt B: Flöte, Piccolo, Klarinette, Oboe, Fagott; Blatt C: Violine, Bratsche, Cello, Kontrabass, Harfe (jeweils mit Bogen); Blatt D: Trompete, Waldhorn, Posaune, Tuba.
- **Sechs Einzelbilder** (Flöte, Piccolo, Klarinette, Glockenspiel, Kontrabass, Celesta) als Nachlieferung, weil diese Instrumente auf den Blättern mangelhaft waren. Stilvorlage: Blatt D (`01a27615-41af-76a8-8ebd-45504d6f68be`, frei von Geisterbildern), Bild-zu-Bild, 1:1, 1K (1024×1024), 90 Credits je Erzeugung. Prompt-Rahmen: gleicher Stil wie die Vorlage, aber ein völlig anderes Motiv, ein einzelnes Instrument, vollständig in klarer Dreiviertelansicht, mittig, großzügiger Rand, auf völlig gleichmäßigem reinem Magenta, ohne Verlauf, Boden, Schatten und andere Gegenstände, ohne Geisterbilder, ohne Hände, Personen, Beschriftung, Text, Buchstaben oder Zahlen.

Verwendet werden von den Blättern nur die gelungenen Instrumente: Schlagwerk (ohne Glockenspiel und ohne das Klavier, das die Celesta sein sollte) von Blatt A, Oboe und Fagott von Blatt B, Violine, Bratsche, Cello und Harfe von Blatt C (ohne Kontrabass), alle vier von Blatt D. Der Rest kommt aus den Einzelbildern.

| Datei | Quelle | Erzeugungs-Id | Ergebnis |
|---|---|---|---|
| `img/instrumente/triangel.webp` | Blatt A | `01a27618-587d-7713-a627-e1b3c583156c` | Triangel: mit Schlägel (zwei Teile); 375×420, WebP Qualität 85 (22,1 KB) |
| `img/instrumente/tamburin.webp` | Blatt A | `01a27618-587d-7713-a627-e1b3c583156c` | Tamburin; 420×300, WebP Qualität 85 (21,7 KB) |
| `img/instrumente/kleine-trommel.webp` | Blatt A | `01a27618-587d-7713-a627-e1b3c583156c` | Kleine Trommel: mit zwei Stöcken; 315×420, WebP Qualität 85 (29,5 KB) |
| `img/instrumente/grosse-trommel.webp` | Blatt A | `01a27618-587d-7713-a627-e1b3c583156c` | Große Trommel: mit Schlägel; 345×420, WebP Qualität 85 (30,9 KB) |
| `img/instrumente/becken.webp` | Blatt A | `01a27618-587d-7713-a627-e1b3c583156c` | Becken: das Paar, die Becken überlappen einander; 420×372, WebP Qualität 85 (27,7 KB) |
| `img/instrumente/pauke.webp` | Blatt A | `01a27618-587d-7713-a627-e1b3c583156c` | Pauke: mit zwei Schlägeln; 363×420, WebP Qualität 85 (39,8 KB) |
| `img/instrumente/glockenspiel.webp` | Einzelbild | `01a2761d-2601-78af-9bf6-ce11b678728a` | Glockenspiel: flacher Holzrahmen mit zwei Reihen Stahlstäben, zwei Schlägel liegen auf den Stäben; 420×275, WebP Qualität 85 (30,0 KB) |
| `img/instrumente/floete.webp` | Einzelbild | `01a2761d-1a44-72c3-9b7a-9b70fbe0da14` | Querflöte: silbern mit leichtem Perlmuttglanz; 420×413, WebP Qualität 85 (19,9 KB) |
| `img/instrumente/piccolo.webp` | Einzelbild | `01a2761d-1e46-7642-aec0-172d31192f89` | Piccolo: silberner Körper, schwarzer Holzkopf; 420×386, WebP Qualität 85 (20,4 KB) |
| `img/instrumente/klarinette.webp` | Einzelbild | `01a2761d-2249-769c-b80e-48aa6035b380` | Klarinette: Mundstück und Schallbecher vollständig; 380×420, WebP Qualität 85 (16,1 KB) |
| `img/instrumente/oboe.webp` | Blatt B | `01a27615-3a0a-755e-b2ab-ce912598b17b` | Oboe; 420×302, WebP Qualität 85 (15,5 KB) |
| `img/instrumente/fagott.webp` | Blatt B | `01a27615-3a0a-755e-b2ab-ce912598b17b` | Fagott; 420×282, WebP Qualität 85 (15,0 KB) |
| `img/instrumente/violine.webp` | Blatt C | `01a27618-630b-7d9b-9879-5ee7a272287d` | Violine: mit Bogen (zwei Teile); 379×420, WebP Qualität 85 (33,7 KB) |
| `img/instrumente/bratsche.webp` | Blatt C | `01a27618-630b-7d9b-9879-5ee7a272287d` | Bratsche: mit Bogen (zwei Teile); 366×420, WebP Qualität 85 (32,9 KB) |
| `img/instrumente/cello.webp` | Blatt C | `01a27618-630b-7d9b-9879-5ee7a272287d` | Cello: mit Bogen und Stachel (zwei Teile); 177×420, WebP Qualität 85 (18,0 KB) |
| `img/instrumente/kontrabass.webp` | Einzelbild | `01a2761d-29d9-746b-8aa8-601835f1efe2` | Kontrabass: abfallende Schultern, Schnecke, Stachel, Bogen lehnt am Korpus; 189×420, WebP Qualität 85 (19,5 KB) |
| `img/instrumente/harfe.webp` | Blatt C | `01a27618-630b-7d9b-9879-5ee7a272287d` | Harfe: mit Krone und Pedalen, alle Saiten sichtbar; 193×420, WebP Qualität 85 (36,5 KB) |
| `img/instrumente/trompete.webp` | Blatt D | `01a27615-41af-76a8-8ebd-45504d6f68be` | Trompete; 420×160, WebP Qualität 85 (21,8 KB) |
| `img/instrumente/horn.webp` | Blatt D | `01a27615-41af-76a8-8ebd-45504d6f68be` | Waldhorn; 420×294, WebP Qualität 85 (45,8 KB) |
| `img/instrumente/posaune.webp` | Blatt D | `01a27615-41af-76a8-8ebd-45504d6f68be` | Posaune; 420×197, WebP Qualität 85 (21,9 KB) |
| `img/instrumente/tuba.webp` | Blatt D | `01a27615-41af-76a8-8ebd-45504d6f68be` | Tuba; 420×280, WebP Qualität 85 (33,9 KB) |
| `img/instrumente/celesta.webp` | Einzelbild | `01a2761e-63d4-7742-8abd-be258b8dc0ad` | Celesta: Neuerzeugung, geöffneter Deckel mit Stahlplättchen und Filzhämmerchen; 322×420, WebP Qualität 85 (33,9 KB) |

**Verfahren.** Die Hintergrundfarbe ist je Bild etwas anders (Mittelwert am Rand: A (253, 2, 250), B (253, 51, 253), C (253, 32, 253), D (253, 15, 252), Einzelbilder etwa (252, 8, 249)); `freistellen2.py` schätzt sie je Bild aus dem Rand und rechnet mit dem Maß `min(R,B) − G` (auf Blatt B nur 202 statt 248, weil der Grund heller ist). Danach zerlegt `instrumente.py` (unten, mit der Hilfsfunktion aus `teile2.py`) die Blätter in zusammenhängende Teile (Deckkraft über 50 %). Jedes Instrument bekommt die Teile, deren Mittelpunkt in einem von Hand festgelegten Rechteck liegt: der Körper, dazu Schlägel, Stöcke und Bogen, die auf den Blättern eigene Teile sind (auch unter 20 000 Pixel). Rechtecke ohne Teile fallen weg, das heißt die Geisterflecken (rosa Kalenderfleck rechts vom Xylophon und Ballerina-Bildchen über der Pauke auf Blatt A, drei orangefarbene Flecken in der Mitte von Blatt B), das Glockenspiel und das Klavier von Blatt A, Flöte, Piccolo und Klarinette von Blatt B und der Kontrabass samt Bogen von Blatt C. Der Geisterfleck über der Pauke liegt nur 3 Pixel vom Fell entfernt; um die nicht gewählten Teile gilt deshalb eine Sperrzone von 6 Pixel, die das Instrument selbst nicht trifft. Das gewählte Teil wächst um 8 Pixel (halbtransparenter Rand, dünne Linien). Zugeschnitten wird auf den Inhalt mit 6 Pixel Rand, verkleinert wird mit vormultipliziertem Alpha so, dass die längste Seite 420 Pixel misst (kein Bild wird vergrößert; alle waren größer), als WebP Qualität 85. Jedes Bild bekommt seine eigene Skalierung; die Größenverhältnisse zwischen den Instrumenten bleiben unberührt.

Prüfung: auf hellem, dunklem und kariertem Grund (`docs/galerie.html`) und vergrößert an Kanten, Saiten, Schlägeln und Bögen: kein Magentastich (kein sichtbares Pixel mit Maß über 40, höchstens 119 mit Maß über 20 beim Fagott, dort ist es der rotbraune Rand der Stürze), keine Löcher in Trommelfellen, Beckenglanz und Perlmuttklappen der Flöte erhalten, alle Harfensaiten (dünn, grau, einzelne rot) und die Bögen sind erhalten, der Geisterrand über der Pauke ist weg. Jedes Instrument ist ein oder zwei (mit Zubehör) zusammenhängende Teile.

Wiederholen: die `freistellen2.py`-Schleife wie oben, aber mit den zehn Quelldateien (`instrumente-a-schlagwerk-mag.png` bis `instrumente-d-blech-mag.png`, `instrument-<name>-mag.png`) nach `ARBEIT/ivoll/`, dann
```sh
python3 -I instrumente.py ARBEIT/ivoll PROJEKTORDNER/img/instrumente
```
(`teile2.py` und `instrumente.py` liegen im selben Ordner wie `freistellen2.py`. Das Zerlegen der Blätter dauert in reinem Python etwa eine Minute je Blatt; das Ergebnis wird als `<Name>.lab.npy` neben die Bilder gelegt.) Danach `npm run paket` (Strang `offline`).

`teile2.py` (Hilfsfunktion, der Rest der Datei ist eine Ausgabe der Teile je Bild):
```python
import sys, glob, os
import numpy as np
from PIL import Image

def komponenten(maske):
    """8er-Nachbarschaft, Python-Flutfüllung. Gibt (Markierung, Liste (n, x0, y0, x1, y1)) zurück."""
    h, w = maske.shape
    m = np.pad(maske, 1).astype(np.uint8).ravel().copy()   # Rand aus Nullen
    W = w + 2
    lab = np.zeros(m.shape, dtype=np.int32)
    nachbarn = (-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1)
    liste = []
    for start in np.flatnonzero(m).tolist():
        if lab[start]:
            continue
        k = len(liste) + 1
        lab[start] = k
        stapel = [start]; n = 0
        x0 = x1 = start % W; y0 = y1 = start // W
        while stapel:
            p = stapel.pop(); n += 1
            for d in nachbarn:
                q = p + d
                if m[q] and not lab[q]:
                    lab[q] = k; stapel.append(q)
            x = p % W; y = p // W
            if x < x0: x0 = x
            if x > x1: x1 = x
            if y < y0: y0 = y
            if y > y1: y1 = y
        liste.append((n, x0 - 1, y0 - 1, x1 - 1, y1 - 1))
    lab = lab.reshape(h + 2, W)[1:-1, 1:-1]
    return lab, liste
```

`instrumente.py`:
```python
#!/usr/bin/env python3
"""Orchesterinstrumente aus den freigestellten Blättern und Einzelbildern zuschneiden.
Aufruf: python3 -I instrumente.py ARBEITSORDNER ZIELORDNER
ARBEITSORDNER enthält die Ausgabe von freistellen2.py (<Name>.png, RGBA, 4 Pixel Rand abgeschnitten, also gegenüber dem Original um 4 Pixel versetzt).
Ein Blatt wird in zusammenhängende Teile zerlegt (Deckkraft über 50 %). Jedes Instrument bekommt die Teile, deren Mittelpunkt in einem seiner Rechtecke liegt
(Instrumentenkörper samt Schlägeln, Stöcken und Bogen); alles andere (Geisterflecken, nicht verwendete Instrumente) fällt weg."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ARBEIT, ZIEL = sys.argv[1:3]
RAND = 6            # Pixel Rand um das Instrument
LAENGSTE = 420      # längste Seite höchstens so viele Pixel
GRENZE = 50_000     # Byte
FREMDSAUM = 6      # Pixel, um die nicht gewählte Teile als Sperrzone wachsen
SAUM = 8            # Pixel, um die die gewählten Teile wachsen (halbtransparenter Rand, dünne Saiten)

A, B, C, D = ('instrumente-a-schlagwerk-mag', 'instrumente-b-holzblaeser-mag', 'instrumente-c-streicher-mag', 'instrumente-d-blech-mag')
# Name -> (Quelle, [Rechtecke x0, y0, x1, y1 im Bild nach dem Abschneiden der 4 Pixel]); Einzelbilder: Quelle, None (größtes Teil)
BLAETTER = {
    'triangel':       (A, [(100, 60, 700, 640)]),
    'tamburin':       (A, [(740, 150, 1300, 560)]),
    'kleine-trommel': (A, [(2140, 90, 2700, 720)]),
    'grosse-trommel': (A, [(60, 720, 700, 1480)]),
    'becken':         (A, [(740, 840, 1300, 1340)]),
    'pauke':          (A, [(1420, 820, 2020, 1480)]),
    'oboe':           (B, [(150, 700, 1150, 1480)]),
    'fagott':         (B, [(1700, 690, 2700, 1480)]),
    'violine':        (C, [(60, 60, 680, 740)]),
    'bratsche':       (C, [(680, 60, 1300, 780)]),
    'cello':          (C, [(1350, 60, 2000, 1480)]),
    'harfe':          (C, [(2000, 60, 2748, 1480)]),
    'trompete':       (D, [(60, 60, 1400, 700)]),
    'horn':           (D, [(1400, 60, 2740, 740)]),
    'posaune':        (D, [(60, 800, 1400, 1480)]),
    'tuba':           (D, [(1400, 740, 2740, 1480)]),
}
EINZEL = {
    'floete': 'instrument-floete-mag', 'piccolo': 'instrument-piccolo-mag', 'klarinette': 'instrument-klarinette-mag',
    'glockenspiel': 'instrument-glockenspiel-mag', 'kontrabass': 'instrument-kontrabass-mag', 'celesta': 'instrument-celesta-mag',
}

from teile2 import komponenten

def laden(name):
    im = Image.open(f'{ARBEIT}/{name}.png').convert('RGBA')
    lab_pfad = f'{ARBEIT}/{name}.lab.npy'
    a = np.asarray(im)[..., 3]
    if os.path.exists(lab_pfad):
        lab = np.load(lab_pfad)
        n = lab.max()
        zl = []
        for k in range(1, n + 1):
            ys, xs = np.nonzero(lab == k)
            zl.append((len(xs), xs.min(), ys.min(), xs.max(), ys.max()))
    else:
        lab, zl = komponenten(a > 128)
        np.save(lab_pfad, lab)
    return im, a, lab, zl

def verkleinern(im, groesse):
    return im.convert('RGBa').resize(groesse, Image.LANCZOS).convert('RGBA')

def speichern(im, name):
    ys, xs = np.where(np.asarray(im)[..., 3] > 10)
    x0, y0, x1, y1 = max(xs.min() - RAND, 0), max(ys.min() - RAND, 0), xs.max() + 1 + RAND, ys.max() + 1 + RAND
    k = Image.new('RGBA', (x1 - x0, y1 - y0), (0, 0, 0, 0))
    k.paste(im.crop((x0, y0, x1, y1)), (0, 0))
    s = min(1.0, LAENGSTE / max(k.size))
    groesse = (round(k.width * s), round(k.height * s))
    pfad = f'{ZIEL}/{name}.webp'
    q = 85
    while True:
        verkleinern(k, groesse).save(pfad, 'WEBP', quality=q, alpha_quality=100, method=6)
        n = os.path.getsize(pfad)
        if n <= GRENZE or q <= 70:
            break
        q -= 3
    print(f'{name}.webp', k.size, '->', groesse, 'Qualität', q, n, 'Byte', '' if n <= GRENZE else 'ÜBER DER GRENZE')

def auswahl(im, a, lab, zl, ids):
    m = np.isin(lab, ids)
    breit = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * SAUM + 1))) > 0
    # nicht gewählte Teile (Geisterflecken dicht am Instrument) samt ihrem weichen Rand ausschließen
    fremd = (lab > 0) & ~m
    fremd = np.asarray(Image.fromarray((fremd * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * FREMDSAUM + 1))) > 0
    breit &= ~(fremd & ~m)
    arr = np.asarray(im).copy()
    arr[..., 3] = np.where(breit, arr[..., 3], 0)
    return Image.fromarray(arr, 'RGBA')

os.makedirs(ZIEL, exist_ok=True)
cache = {}
os.makedirs(ZIEL, exist_ok=True)
for name, (quelle, rechtecke) in BLAETTER.items():
    if quelle not in cache:
        cache[quelle] = laden(quelle)
    im, a, lab, zl = cache[quelle]
    ids = []
    for k, (n, x0, y0, x1, y1) in enumerate(zl, 1):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        if any(r[0] <= cx <= r[2] and r[1] <= cy <= r[3] for r in rechtecke) and n >= 300:
            ids.append(k)
    teile = [(zl[k - 1][0]) for k in ids]
    print(f'{name}: Teile {len(ids)} Pixel {teile}')
    speichern(auswahl(im, a, lab, zl, ids), name)
for name, quelle in EINZEL.items():
    im, a, lab, zl = laden(quelle)
    k = max(range(1, len(zl) + 1), key=lambda i: zl[i - 1][0])
    rest = sorted((c[0] for i, c in enumerate(zl, 1) if i != k and c[0] >= 400), reverse=True)
    print(f'{name}: größtes Teil {zl[k - 1][0]}, weitere Teile ab 400 Pixel: {rest}')
    speichern(auswahl(im, a, lab, zl, [k]), name)
```

**Bekannte kleine Mängel der Instrumente**
- Die Größenverhältnisse stimmen nicht: Jedes Bild ist auf dieselbe längste Seite (420 Pixel) skaliert. Der Piccolo ist wie jedes Einzelbild auf dasselbe Quadrat skaliert und wirkt deshalb so groß wie die Flöte (in Wirklichkeit etwa halb so lang); der Maßstab wird im Spiel gesetzt.
- Die Celesta wirkt eher gedrungen und breit und hat die Silhouette eines kleinen Klaviers mit Tastaturbacken; der Unterschied zum Klavier liegt im Inneren (Reihe von Stahlplättchen auf Kästchen mit Filzhämmerchen statt Saiten, ein einziges Pedal, kurze Tastatur; rund neun Plättchen sichtbar, das letzte halb hinter der rechten Wand). Die Celesta auf Blatt A war ein gewöhnliches Klavier mit drei Pedalen und wird nicht verwendet.
- Klarinette, Piccolo und Flöte haben roségoldfarbene bis kupferfarbene Klappen statt silberner (bei der Flöte nur leicht, sie wirkt silbern mit Perlmuttglanz).
- Das Glockenspiel ist ein flacher Holzrahmen mit zwei Reihen Stäben (etwa 8 bis 10 je Reihe), die Schlägel liegen auf den Stäben und sind Teil des Bildes. Das Glockenspiel von Blatt A (ein Vibraphon mit Gestell) wird nicht verwendet.
- Kontrabass: Der Bogen lehnt am Korpus und ist Teil des Bildes; der Stachel endet knapp über dem Rand des Originals (nichts abgeschnitten). Der Kontrabass von Blatt C (geigenartige Schultern, schräg liegend) wird nicht verwendet.
- Blatt B ist als Ganzes nicht brauchbar: Die Klarinette hat keinen Schallbecher und läuft in einen rosa Schmierfleck aus, drei orangefarbene Geisterflecken, Flöte und Tasten roségoldfarben, Piccolo fast so lang wie die Flöte. Von Blatt B werden nur Oboe und Fagott verwendet.
- Blatt C: Die Bögen sind eigene Teile; die Harfe hat keinen. Violine und Bratsche sehen einander ähnlich.
- Auf Blatt A überlappen die Becken einander (ein Paar), die Stöcke, Schlägel und Triangelschlägel liegen getrennt vom Instrument.
- Die Geisterbilder auf den Blättern A und B (Kalender mit kyrillischen Monatsnamen, Ballerina-Plakat, orange Flecken) stammen aus der Stilvorlage (eine Szene der Probebühne), die durch den Magentagrund durchscheint. Blatt D blieb davon frei und wurde deshalb Vorlage der Einzelbilder.

**Verworfene Versuche** (nicht im Projekt, nur im Arbeitsordner außerhalb):

| Erzeugungs-Id | Was | Grund |
|---|---|---|
| `01a27614-f8c3-7738-be74-3f730caeaa2c` | Blatt A, erster Versuch | großer verschwommener Geisterfleck (Probebühne) in der Mitte, mit der Pauke zum Teil verwachsen; Celesta ebenfalls als Klavier |
| `01a27618-5c40-71e5-be12-133e2042dbce` | Blatt B, zweiter Versuch | stark verschlechtert: die ganze Probebühne scheint als Geisterbild durch, Klarinette in zwei Stücke zerrissen, Oboe verblasst, alles zu einer Fläche verwachsen |
| `01a27615-3e15-758a-ae01-cbc55e5daeb6` | Blatt C, erster Versuch | Kalender-Geisterbild zwischen Bratsche und Cello, Geisterrechteck am Cello-Bogen, Harfenkopf verschmiert |
| `01a2761d-2e36-7e1b-9941-8f25d8419952` | Celesta als Einzelbild, erster Versuch | ein gewöhnliches Klavier (Saiten und Stimmwirbel statt Plättchen, zwei Pedale, lange Tastatur) |

### Bekannte kleine Mängel
Aus den Herkunftsprotokollen; nichts davon stört das Spiel.
- Mehrere Figuren tragen ungefragt Zusatzkleidung, vermutlich ausgelöst durch „Winterkleidung“ im Rahmen: Pip (brauner Mantel, hellbraune Strickmütze), der Mäusekönig (grüner Rock mit Goldborte und Pelzkragen, gemusterte Weste, Stiefel; der lila Umhang ist dadurch nur teilweise sichtbar), der Dirigent (rote Samtweste), der Bühnenbauer (Strickpullover). Eine Neuerzeugung mit dem Zusatz „no hat, no coat“ wäre möglich.
- `img/fig/pip.webp`: Das Fell ist nur im Gesicht und an den Füßen sichtbar, die Hände sind etwas versteckt.
- `img/fig/nuss.webp`: Blick und Körper fast frontal statt im Dreiviertelprofil (bei einer Holzfigur unproblematisch); das Wappen ist ein goldener Doppeladler.
- `img/fig/clara.webp`: wirkt eher wie zwölf als wie zehn. `erz.webp`: wirkt eher wie Ende dreißig. `dirigent.webp`: wirkt eher wie Anfang dreißig als wie vierzig.
- `img/fig/maus.webp`: Das zweite Ohr ist nur zum Teil sichtbar, die Maus ist „naturalistischer“ als „klein, rund, einfach“. Der erste Versuch (`01a27615-9567-7567-be8c-e1317bda2bce`) wurde verworfen: Er stand aufrecht wie Pip und trug Mütze, roten Schal, grünen Mantel und Tasche (leicht mit Pip zu verwechseln); er liegt nur im Arbeitsordner außerhalb des Projekts.
- `img/fig/buehnenbauer.webp`: Die Latzhose ist beige-erdfarben mit Farbspritzern statt blau; der Bleistift steckt am Mützenrand über dem Ohr statt hinter dem Ohr.
- `img/fig/instrumentenbauer.webp`: Die „Lupe auf der Stirn“ ist eine Kopflupe (Stirnband mit Linse); der Bogen hängt schräg nach unten.
- `img/fig/haendlerin.webp`: Das Haar unter der Haube ist grau (nicht verlangt); unter dem Tablett liegt ein weicher dunklerer Schatten auf der Schürze (Teil der Figur).
- `img/fig/iwanow.webp` und `tsch.webp`: nicht mit echten Porträts abgeglichen, wirken wie frei erfundene Figuren.
- Die Gesichter der Männer sind etwas realistischer proportioniert als die der Kinderfiguren.
- `img/celesta/offen-heil.jpg`: Die Tastatur zeigt etwa 15 weiße und 10 schwarze Tasten statt acht; Plättchen 1 bis 4 stehen perspektivisch schräg, 5 bis 8 gerade.
- `img/celesta/offen-defekt.jpg`: Der Unterschied bei den vertauschten Plättchen 3 und 4 ist sichtbar, aber nicht groß; das Tuch unten rechts verdeckt die letzten Tasten.
- `img/szenen/probebuehne.jpg` und `instrumentenbauer.jpg`: Das „kleine Tasteninstrument“ sieht aus wie ein aufrechtes Klavier beziehungsweise Spinett; die Celesta ist erst in den Rätselbildern als solche zu erkennen.

### Kosten (Welle 2 und 3)
- Welle 2: 8 Innenräume zu 130 Credits = 1040 Credits.
- Welle 3, Figuren: 16 Erzeugungen (15 Erstaufträge, 1 Neuerzeugung der Maus) zu 90 Credits = 1440 Credits.
- Welle 3, Instrumentenblätter und Celesta-Rätselbilder: 10 Erzeugungen zu 130 Credits = 1300 Credits. Davon sind 6 Erstaufträge (Blätter A bis D, Celesta heil, Celesta defekt) und 4 Neuerzeugungen (Blatt A, B, C je einmal, Celesta defekt einmal); die drei Celesta-Erzeugungen (heil, defekter erster Versuch, defekter zweiter Versuch) kosten davon 390 Credits.
- Welle 3, Einzelinstrumente: 7 Erzeugungen (6 Einzelbilder und 1 Neuerzeugung der Celesta) zu 90 Credits = 630 Credits.
- Instrumentenblätter, Celesta-Bilder und Einzelinstrumente zusammen: 17 Erzeugungen, 1930 Credits.
- Gesamtkosten aller Bildwellen bis jetzt: 1830 (Welle 1) + 1040 + 1440 + 1930 = **6240 Credits**, ohne die Stilprobe (440).
- Guthaben laut Artlist zuletzt: 27 930 von 40 000 Credits (Plan „AI Suite 40K“, Erneuerung am 23.12.2026).

Alle Bilder sind KI-erzeugt. Ein Hinweis in `CREDITS` (`data.js`) ist nicht angelegt; die Bedingungen von Artlist muss zuerst der Auftraggeber bestätigen.

## Bildkarten für die Ordnen-Rätsel (`img/karten/`, Welle 4)
Acht Karten (640×360, WebP) für Blatt 2: vier zur Geschichte (`g_bescherung`, `g_nussknacker`, `g_mitternacht`, `g_prinz`) und vier zum Leben Tschaikowskis (`l_wotkinsk`, `l_rubinstein`, `l_ballette`, `l_auftrag`). Erzeugt am 15.12.2026 mit Artlist (Modell Nano Banana 2, Bild-zu-Bild, 16:9, 2K) als zwei Blätter mit je vier Feldern im Raster, danach zugeschnitten.
- Blatt Geschichte: Erzeugungs-Id `01a27b62-1195-7c6e-962d-da69defb2943`, Vorlagen Clara, Nussknacker und Mäusekönig aus Welle 3 (damit die Karten dieselben Figuren zeigen wie das Spiel).
- Blatt Leben: Erzeugungs-Id `01a27b62-1600-745c-9db0-30d637501ae7`, Vorlagen Tschaikowski aus Welle 3 und die Heldin als Stilvorlage.
- Zuschnitt mit Python und PIL: weiße Stege finden, je Feld 10 Pixel Rahmen wegschneiden, mittig auf 16:9, auf 640×360 verkleinern, WebP Qualität 82.
- Kosten: 2 Erzeugungen zu 130 Credits = 260 Credits. Die Originale (PNG, 2752×1536) liegen nur im Scratchpad der Sitzung (`welle4-karten/`, mit `herkunft.md`) und lassen sich über die Ids bei Artlist wieder holen.
- Bekannte kleine Mängel: Auf `g_bescherung` sehen zwei Mädchen Clara ähnlich. Die Standuhr auf `g_mitternacht` zeigt Ziffern (zwölf Uhr). Das Orchestrion auf `l_wotkinsk` hat zusätzlich eine Klaviatur. Tschaikowski ist auf `l_ballette` schon grauhaarig wie auf `l_auftrag` (bei Schwanensee war er 37); die Karten unterscheiden sich durch Schwan und Schloss an der Wand bzw. Brief und Nussknacker. Die Personen auf den Lebenskarten sind frei gezeichnet, nicht nach Porträts (Anton Rubinstein mit wilder Mähne nach der üblichen Beschreibung).

## Kulissen-Bildkarten und Kinder der Tanzgruppe (Welle 5, Akt 2)
Erzeugt am 16.12.2026 mit Artlist (Modell Nano Banana 2, Bild-zu-Bild, 16:9, 2K), 2 Erzeugungen zu 130 Credits = 260 Credits. Die Originale liegen nur im Scratchpad der Sitzung (`welle5-akt2/`, mit `herkunft.md`).
- **Vier Kulissen-Karten** `img/karten/k_wald.webp`, `k_schloss.webp`, `k_fest.webp`, `k_blumen.webp` (640×360) für das Rätsel „Kulissen ordnen“ in der Werkstatt: verschneiter Tannenwald bei Nacht, das Zuckerschloss von außen mit Treppe und Brücke, der Festsaal mit Thron und Kerzenleuchtern, der Blumengarten mit Rosenbögen und Brunnen. Erzeugungs-Id `01a27c2f-2393-7937-8c06-aa22f252d8ca`, Stilvorlage das Blatt der Geschichte-Karten. Als gemalte Bühnenprospekte angelegt (frontal, symmetrisch, ein Fluchtpunkt, ohne Menschen, ohne Schrift, nichts Modernes). Zuschnitt wie bei Welle 4.
- **Drei Kinder der Tanzgruppe** `img/fig/warja.webp` (223×620), `kolja.webp` (229×620), `sonja.webp` (207×620): Warja (zwei dunkelblonde Zöpfe, weißes Übungskleid, hellblaue Schärpe, keckes Lächeln), Kolja (schwarzes Strubbelhaar, weißes Hemd, dunkelblaue Kniehose, verträumt, Hand am Hinterkopf), Sonja (kastanienbrauner Dutt mit dunkelroter Schleife, graues Wolltuch, dunkelrote Schärpe, ernst und aufmerksam). Erzeugungs-Id `01a27c2f-2820-74a8-a26c-d90541639325`, Stilvorlage die Heldin; alle drei auf einem Blatt vor Magenta, damit die Größenverhältnisse stimmen. Freistellen mit Python und PIL: Magenta-Anteil `min(R,B) − G` zwischen 70 und 150 wird zur Durchsichtigkeit, an Rändern werden Rot und Blau auf `G + 40` begrenzt (Farbsaum), dann Zuschnitt auf die Figur und 620 Pixel Höhe, WebP Qualität 85. Geprüft vor dunklem und hellem Grund: kein Magenta-Rand. Alle drei schauen nach rechts (Dreiviertelansicht).
- Kleidung nach Übungskleidung der Zeit frei gezeichnet (weißes Kleid mit Schärpe, Hemd und Kniehose), nicht nach einer Quelle belegt.

## Räume von Akt 2: Ballettsaal und Orchestergraben (Welle 6)
Am 16.12.2026 hat der Auftraggeber entschieden: Der bisherige „Probensaal“ ist ein Ballettsaal, das Orchester probt im Orchestergraben. Erzeugt mit Artlist, Modell Nano Banana 2 (Bild-zu-Bild aus den vorhandenen Räumen, 16:9, 2K), je 130 Credits, zusammen 390. Aufbereitung: auf 1280×714, JPEG.
| Datei | Erzeugungs-Id | Vorlage | Inhalt |
|---|---|---|---|
| `img/szenen/ballettsaal.jpg` | `01a27e1a-04d1-794a-9cca-310b41df43d9` | Probensaal `01a278b1-59b8-7113-abab-8f2d5d110d73` | wie `probensaal.jpg`, aber ohne Dirigentenpult, Notenständer und Taktstock: Spiegelwand mit Ballettstange, Bank mit Ballettschuhen, Klavier rechts, Papierschneeflocken. `probensaal.jpg` ist seit K30 gelöscht. |
| `img/szenen/orchestergraben-probe.jpg` | `01a27e1a-050f-7067-9557-ea20dab390a1` | Orchestergraben `01a275fb-548c-7f49-b13d-b8a6836607f7` | derselbe Graben aus derselben Sicht während einer Probe: Musiker in dunklen Anzügen der Zeit auf den Stühlen, Pauker hinten rechts, Kontrabässe rechts, die Harfe links ohne Spieler, das Dirigentenpult vorn in der Mitte leer (der Dirigent ist eine Figur des Spiels). `orchestergraben.jpg` (leer) zeigt die Pause. **Ersetzt in Welle 8.** |
| `img/szenen/zuschauerraum-probe.jpg` | `01a27e1a-04d2-7bef-9135-7a174ad634df` | Zuschauerraum `01a275fb-5f1e-7df3-8fa8-b03e73f2d0de` | derselbe Saal mit offenem Vorhang: auf der Bühne der gemalte Festsaal aus dem Reich der Süßigkeiten (gestreifte gedrehte Säulen, Girlanden, Leuchter, Thron), für die Probe mit Bühnenbild und später für die Aufführung. |

Geprüft: Blickwinkel und Raum stimmen mit den Vorlagen überein (Türen, Lampen, Stuhlreihen an derselben Stelle), der Spiegel im Ballettsaal zeigt den Raum ohne Pult, keine Gegenstände, die es 1892 nicht gab. Kleiner Mangel: Im Graben sitzt ein Bläser zwischen den Celli.

## Orchestergraben in Blau und Gold, Korrepetitor (Welle 8)
Der Auftraggeber am 16.12.2026: Der Graben passte mit rotem Vorhang und brauner Vertäfelung nicht zum blau-goldenen Zuschauerraum; und im Ballettsaal steht nur ein Klavier, die Probenmusik kommt dort vom Klavier. Erzeugt mit Artlist, Modell Nano Banana 2 (Bild-zu-Bild, 16:9, 2K), drei Erzeugungen zu je 130 Credits, zusammen 390.
| Datei | Erzeugungs-Id | Vorlage | Inhalt |
|---|---|---|---|
| `img/szenen/orchestergraben.jpg` | `01a27e30-dd6e-750d-a55f-50fc0b07001b` | bisheriger Graben `01a275fb-548c-7f49-b13d-b8a6836607f7`, Farben nach dem Zuschauerraum `01a275fb-5f1e-7df3-8fa8-b03e73f2d0de` | gleiche Sicht und gleiche Gegenstände wie bisher (leere Stühle, Instrumente, Harfe links, Pauken hinten rechts, Kontrabässe rechts, Dirigentenpult vorn Mitte, Tür links), jetzt mit blau-goldenem Vorhang über der Bühnenkante, heller Vertäfelung mit Goldornamenten und blauer Samtbrüstung. Ersetzt die frühere Fassung. |
| `img/szenen/orchestergraben-probe.jpg` | `01a27e32-22cf-7be0-83ca-50d69afe6d10` | der neue Graben | derselbe Graben während der Probe: Musiker in dunklen Anzügen der Zeit, Harfenist links, Pauker hinten rechts, zwei Kontrabassisten rechts, das Dirigentenpult leer. Ersetzt die Fassung aus Welle 6. |
| `img/fig/korrepetitor.webp` | `01a27e30-dd77-7360-82e5-581701742d86` | Stil: Bühnenbauer | Korrepetitor des Ballettsaals, um die fünfunddreißig, Zwicker, kleiner Schnurrbart, weißes Hemd, graue Weste, sitzt im Profil nach rechts auf einem Klavierhocker, die Hände wie auf Tasten (345×620; gehört an das Klavier am rechten Bildrand des Ballettsaals, etwa mit 0,85 der Höhe eines stehenden Erwachsenen) |

## Rückansichten der Spielfigur und von Pip (Welle 12, Befund B19)
Wunsch des Auftraggebers: Im Zuschauerraum gehen Kind und Pip den Mittelgang von unten nach oben; dafür braucht es Rückansichten (und sie werden nach oben hin kleiner). Erzeugt mit Artlist, Nano Banana 2 (Bild-zu-Bild, jede Figur aus ihrer eigenen Vorlage, 16:9, 2K), drei Erzeugungen zu je 130 Credits, zusammen 390.
| Datei | Erzeugungs-Id | Vorlage | Aufbereitung |
|---|---|---|---|
| `img/spieler/maedchen-rueck.webp` | `01a28010-674e-74cf-adc8-9dc491c800e4` | das Mädchen `01a2751a-72cc-7074-978a-f0d7224d72ce` | freigestellt vor Magenta, Höhe 496 auf 300×500 wie die Vorderansicht (Füße 2 Pixel über dem Rand) |
| `img/spieler/junge-rueck.webp` | `01a28010-6750-7def-9e76-c14d4021207a` | der Junge `01a2751a-76e9-7662-9204-1d9491de8877` | wie oben |
| `img/fig/pip-rueck.webp` | `01a28010-675e-7f8e-8fef-2752951facaf` | Pip `01a27615-708d-7f3c-bafb-7556443faac6` | freigestellt vor Grün (wegen der rosa Ohren), 411×620 |

Gleiche Kleidung, Zöpfe, Schal, Tasche und Proportionen wie von vorn; das Gesicht ist nicht zu sehen.

## Vorläufiges App-Icon (`img/icon/`)
Wunsch des Auftraggebers: ein provisorisches Icon. `img/icon/icon-512.png`, `icon-192.png`, `icon-180.png` (Apple), `icon-32.png` (Reiter im Browser) sind Verkleinerungen bzw. eine Vergrößerung von `img/portraet.jpg` (Tschaikowski, 320×320, KI-erzeugt, wie in `CREDITS` genannt). Vorläufig: Die Vergrößerung auf 512 ist etwas weich; ein eigenes Icon im Stil des Spiels folgt mit dem Icon-Satz.

## Das lose Plakat vor dem Theater (Welle 11, Befund B11)
Nach der Regel des Auftraggebers vom 16.12.2026: Varianten eines vorhandenen Bildes entstehen durch direktes Bearbeiten, Eigenständiges wird erzeugt, Schrift wird gesetzt (keine der Dateien enthält Schrift).
| Datei | Herkunft | Inhalt |
|---|---|---|
| `img/szenen/aussen-theater-plakat-lose.jpg` | direkt bearbeitet aus `aussen-theater.jpg` (nur die Ecke gezeichnet) | die Theaterfront wie bisher, am linken Plakat steht die untere rechte Ecke ab |
| `img/szenen/aussen-theater-ohne-plakat.jpg` | direkt bearbeitet aus `aussen-theater.jpg` (nur die Papierfläche im linken Rahmen ersetzt, die Fläche stammt aus dem Bild selbst) | die Theaterfront wie bisher, die linke Tafel ist leer (blankes Brett mit Kleisterresten) |
| `img/szenen/plakatwand.jpg` | erzeugt mit Artlist, Nano Banana 2, Bild-zu-Bild aus der Theaterfront `01a27521-ab34-7208-aed0-1f407660468d`: Erzeugung `01a27fc8-a496-7687-a0b1-e70ee1355233`, 130 Credits | Nahansicht der linken Tafel, frontal: geschnitzter Rahmen, das Plakat mit der Tänzerin, oben und unten ein leeres cremefarbenes Band für gesetzten Text, die untere rechte Ecke steht ab; rechts die Wandlaterne |
| `img/szenen/plakatwand-leer.jpg` | direkt bearbeitet aus `plakatwand.jpg` (Innenfläche des Rahmens, in 1280er Pixeln 440,146 bis 839,656) | dieselbe Nahansicht mit leerem Brett |
| `img/gegenstaende/plakat.jpg` | Ausschnitt des Papiers aus der Nahansicht, die abstehende Ecke aus den Flächenfarben geschlossen | das flache Plakat zum Ansehen (720×922): oben und unten je ein leeres Band, in das die Ansicht den Text setzt (Titel des Balletts, „vom Komponisten von Schwanensee und Dornröschen“, Ort und Datum) |
| `img/gegenstaende/plakat-rolle.webp` | erzeugt mit Artlist, Nano Banana 2 (Stil: Icons `01a27f42-a7bc-7462-beaa-8304b7a9a3ff`): Erzeugung `01a27fc8-a4be-7726-bfe5-fbb20a327cce`, 130 Credits; freigestellt vor Magenta | das eingerollte Plakat mit Schnur, am offenen Ende ein Stück der Tänzerin (579×300) |

Die Tafel liegt im Raumbild bei etwa x 705 bis 788, y 313 bis 490 (Pixel), das entspricht der Fläche des Orts `theater_aussen.plakat2`.

## Der Bühnenbauer am Kontrabass (Welle 10)
Wunsch des Auftraggebers (16.12.2026): ein Bild, wie der Bühnenbauer den Kontrabass spielt. Erzeugt mit Artlist, Nano Banana 2 (Bild-zu-Bild aus der Figur des Bühnenbauers `01a27615-a2c1-77dd-9427-766a4d12b330`, 16:9, 2K), 130 Credits.
| Datei | Erzeugungs-Id | Inhalt | Aufbereitung |
|---|---|---|---|
| `img/fig/buehnenbauer-bass.webp` | `01a27f9a-b358-73f1-a2a7-2836607dba94` | derselbe Mann (Mütze, Strickpullover, Latzhose mit Farbflecken, Lachen), ohne Pinsel: Er steht neben dem alten Kontrabass, die linke Hand am Hals, die rechte zupft die Saiten (ohne Bogen) | freigestellt vor Magenta, 334×620, WebP. Die Schnecke des Kontrabasses ragt über den Kopf: Der Mann ist in dieser Datei etwa 0,93 so hoch wie in `buehnenbauer.webp`, im Raum also etwa 1,07-fach zeigen. |

Gedacht für die Werkstatt, solange er vorspielt (Vorspiel im Gespräch und beim Zuordnen der Stimmungen), sonst die bisherige Figur.

## Tasche und Notizbuch: Icons und Fensterhintergründe (Welle 9, `img/ui/`)
Für die Befunde B2 und B3 des Auftraggebers (16.12.2026). Erzeugt mit Artlist, Modell Nano Banana 2 (Bild-zu-Bild mit der Spielfigur `01a2751a-72cc-7074-978a-f0d7224d72ce` als Stilvorlage, 16:9, 2K), drei Erzeugungen zu je 130 Credits, zusammen 390. Ohne Schrift (Text kommt immer von der Seite).
| Datei | Erzeugungs-Id | Inhalt | Aufbereitung |
|---|---|---|---|
| `img/ui/tasche-icon.webp` | `01a27f42-a7bc-7462-beaa-8304b7a9a3ff` (Blatt mit Tasche und Notizbuch vor Magenta) | die graubraune Umhängetasche der Spielfigur, geschlossen, ohne die Schlaufe des Riemens: für den Knopf in der Leiste | freigestellt, 197×160, WebP |
| `img/ui/tasche.webp` | wie oben | dieselbe Tasche mit Riemen | freigestellt, 213×256, WebP |
| `img/ui/notizbuch-icon.webp` | wie oben | geschlossenes Notizbuch, roter Leineneinband mit Lederecken, leeres Etikett, Lesebändchen, Bleistift | freigestellt, 146×160, WebP |
| `img/ui/tasche-innen.jpg` | `01a27f42-a7cc-71ae-9862-d5657c4974ac` | die offene Tasche von oben: Lederrand mit Naht rundum, Klappe mit Schnalle oben, innen eine große leere dunkelgrüne Fläche für die Gegenstände | auf die Tasche zugeschnitten (ohne Riemenschlaufe links), 1280×888, JPEG |
| `img/ui/notizbuch-offen.jpg` | `01a27f42-a901-7a74-8f00-fcfdd88ff241` | aufgeschlagenes Notizbuch von oben, zwei leere cremefarbene Seiten, Falz genau in der Mitte, roter Einbandrand mit Lederecken | Tischkante und Bleistift unten abgeschnitten, 1280×674, JPEG |

## Räume und Figuren für Akt 3 (Welle 7)
Erzeugt am 16.12.2026 mit Artlist, Modell Nano Banana 2 (Bild-zu-Bild, 16:9, 2K), sieben Erzeugungen zu je 130 Credits, zusammen 910. Räume auf 1280×714 (JPEG), Figuren freigestellt vor Magenta, 620 Pixel hoch (WebP Qualität 85).
| Datei | Erzeugungs-Id | Vorlage | Inhalt |
|---|---|---|---|
| `img/szenen/aussen-kaffeehaus.jpg` | `01a27e21-bed4-7841-860c-f0dd02db009c` (zweite Fassung; die erste `01a27e20-6d54-78d1-a8a4-c4fad01a7152` hatte Tische im Schnee vor dem Haus) | Stil: Süßwarengeschäft außen | Straßenfront eines Kaffeehauses an einer Hauptstraße, frontal: ockergelbe klassizistische Putzfassade mit weißen Pilastern, in der Mitte die Tür mit Glasfeldern über zwei Stufen, links und rechts je ein hohes Bogenfenster mit Blick auf Marmortischchen, Hängeschild mit Kaffeetasse und Teekanne (ohne Schrift), Gaslaterne, Schnee, freie Straße vorn. Keine Kirche im Hintergrund. |
| `img/szenen/kaffeehaus.jpg` | `01a27e20-6d47-7141-b1c2-d98886998081` | Stil: Süßwarengeschäft innen | Kaffeehaus innen: links die Eingangstür mit Glasfeldern, an der Rückwand ein weißer Kachelofen, der Tresen mit Kaffeeröster, Kupferkannen, Mühle und Gläsern, davor zwei Säcke Kaffeebohnen, Regal mit Tassen, rechts in der Rückwand ein Rundbogen mit dunkelrotem Vorhang und roter Papierlaterne (Durchgang zur Teestube); rechts zwei Marmortische mit Bugholzstühlen, auf einem ein Schachbrett, Zeitungen an Haltern; Gaslampen. |
| `img/szenen/teestube.jpg` | `01a27e20-6d76-79b6-8507-3003b87a3804` | Stil: Süßwarengeschäft innen | Teestube im Stil der Chinoiserie: links der Rundbogen mit zurückgezogenem rotem Vorhang (zurück ins Kaffeehaus), rot-schwarze Lackpaneele mit goldenen Zweigen und Vögeln, links gestapelte Teekisten, in der Mitte der Tresen mit Samowar, Teekanne und Tassen, dahinter ein Regal mit blau-weißen Porzellandosen, rechts daneben eine Spieluhr auf einem Tischchen, rechts ein bemalter Paravent und zwei niedrige runde Tische mit Hockern, Papierlaternen. |
| `img/szenen/aussen-hafen.jpg` | `01a27e20-6da0-7bc9-acb5-ae0655e83c59` | der bisherige Hafen `01a27521-c3ee-7ce7-8837-540919978fc8` | wie bisher (Lagerhaus mit Tor links, Wegweiser, Kran, Fässer, große Transportkiste mit Seilgriffen, Eis auf dem Wasser, Segelschiff rechts), neu rechts ein Laufsteg vom Schiff und ein Stapel Jutesäcke, einer offen mit Kakaobohnen. Ersetzt die frühere Fassung. |
| `img/fig/wirt.webp` | `01a27e20-6e47-7018-a613-65d1a2243ad6` (Blatt mit vier Erwachsenen) | Stil: Bühnenbauer | Kaffeehauswirt um die fünfzig, Schnurrbart, weiße Hemdsärmel, braune Weste, lange weiße Schürze, Kupferkännchen (267×620) |
| `img/fig/teedame.webp` | wie oben | wie oben | Teedame um die vierzig, hochgeschlossenes dunkelgrünes Kleid, besticktes cremefarbenes Seidentuch, Porzellankanne (256×620) |
| `img/fig/matrose.webp` | wie oben | wie oben | spanischer Matrose um die dreißig, Strickmütze, dunkelblaue Wolljacke, rotes Halstuch, Gitarre (343×620) |
| `img/fig/musiker.webp` | wie oben | wie oben | Kaffeehausmusiker um die sechzig, grauer Bart, abgetragener Anzug, Wollschal, Klarinette (213×620) |
| `img/fig/kolja-bank.webp` | `01a27e20-6e69-7182-919b-21e2539d22fb` (Blatt mit vier Kindern) | Stil: Kinder der Tanzgruppe | Kolja sitzt auf einer niedrigen Holzbank, das rechte Bein eingegipst und ausgestreckt, eine Holzkrücke an der Bank (452×620; die Datei ist wie alle 620 Pixel hoch, Kolja sitzt aber: im Raum etwa mit 0,8 der Höhe eines stehenden Kindes zeigen) |
| `img/fig/schiffsjunge.webp` | wie oben | wie oben | spanischer Schiffsjunge, Strickmütze, Ringelhemd unter zu großer Wolljacke, Schal, Segeltuchhose, Stiefel (196×620) |
| `img/fig/wirtssohn.webp` | wie oben | wie oben | Sohn des Wirts, kurzes blondes Haar, weißes Hemd, dunkle Weste, kurze weiße Schürze, Kniehose (157×620) |
| `img/fig/teetochter.webp` | wie oben | wie oben | Tochter der Teedame, brauner Zopf mit Schleife, dunkelgrünes Kleid mit weißem Kragen, besticktes Tuch (222×620) |

Geprüft auf Geometrie und Zeit (Sankt Petersburg 1892): Wände gerade, Türen und Möbel stehen auf dem Boden, der Durchgang zwischen Kaffeehaus und Teestube ist in beiden Bildern derselbe Rundbogen mit rotem Vorhang; Gaslicht, Kachelofen, Samowar, Bugholzstühle, Gipsverband und Holzkrücke passen in die Zeit; keine Schrift, kein elektrisches Licht, im Winter keine Tische im Freien. Anmerkungen: Die Tür des Kaffeehauses liegt außen in der Mitte der Front, innen in der linken Seitenwand (verschiedene Blickrichtungen); der Hafen von Sankt Petersburg friert im Winter zu, das Bild zeigt Eisschollen: Die Geschichte sollte das Schiff als das letzte vor dem Eis erzählen; in der Ferne des Hafenbilds stehen weiter Zwiebelkuppeln (bekannter Mangel).

## Musikstücke aus der Klangwerkstatt (`audio/stuecke/`)
Selbst gerenderte Ausschnitte (15.12.2026), je Stück vier Fassungen: `orchester`, `klavier`, `spieluhr`, `summen`. Mono, 44,1 kHz, 96 kbit/s, Lautheit etwa −18 LUFS, 24 bis 34 Sekunden. Der Dateiname nennt Stück, Fassung und Takte (zum Beispiel `walzer-spieluhr-38-60.mp3`).

| Stück | Takte | Dateien |
|---|---|---|
| Marsch (Nr. 2) | 1–16 | `marsch/marsch-{orchester,klavier,spieluhr,summen}-1-16.mp3` |
| Blumenwalzer (Valse des fleurs) | 34–60 (Orchester, Klavier), 38–60 (Spieluhr, Summen: ab dem Einsatz der Melodie) | `walzer/walzer-orchester-34-60.mp3`, `walzer-klavier-34-60.mp3`, `walzer-spieluhr-38-60.mp3`, `walzer-summen-38-60.mp3` |
| Tanz der Zuckerfee | 1–16 (Orchester, Klavier), 5–16 (Spieluhr, Summen) | `zuckerfee/zuckerfee-orchester-1-16.mp3`, `zuckerfee-klavier-1-16.mp3`, `zuckerfee-spieluhr-5-16.mp3`, `zuckerfee-summen-5-16.mp3` |
| Ouverture miniature (für Akt 2) | 1–32 | `ouverture/ouverture-{orchester,klavier,summen,streicher}-1-32.mp3`; `streicher` ist die Ortsfassung „Probe der Streicher“. Vollständig maschinell aus der gesetzten Partitur abgeschrieben, alle Instrumente aus VSCO 2 CE (CC0) bzw. VocalSet (Summen). |
| Tanz der Rohrflöten (für Akt 2) | 1–18 (Orchester, Klavier), 3–18 (Summen, Flöten: ab dem Thema) | `rohrfloeten/rohrfloeten-orchester-1-18.mp3`, `rohrfloeten-klavier-1-18.mp3`, `rohrfloeten-summen-3-18.mp3`, `rohrfloeten-floeten-3-18.mp3` (Ortsfassung: die drei Flöten allein). Maschinell aus der gesetzten Partitur abgeschrieben; Flöten, Fagotte, Violinen, Bratschen, Celli aus VSCO 2 CE (CC0), Kontrabässe aus Sonatina (Nennung). |

Dazu `marsch/marsch-drehorgel-1-16.mp3` (Fassung `drehorgel` für die Drehorgel auf dem Weihnachtsmarkt: Querflöte, Klarinette und Fagott aus VSCO 2 CE (CC0), mechanisch gespielt, mit leichter Tonhöhenschwankung wie von einer Kurbel, fast ohne Hall) und `zeiten.json`: je Klangdatei die Einsatzzeit und Länge jeder Note der Katalogmelodie und aller Töne der Melodiestimme (Sekunden ab Dateibeginn), die Taktanfänge und das Tempo. Damit lässt die Ansicht im Notenbild eine Marke mitlaufen. Gemessene Abweichung der Einsätze: im Median unter 16 ms, höchstens 79 ms.

**Herkunft:** Das Werk (Tschaikowski, „Der Nussknacker“ op. 71 und Suite op. 71a, 1892) ist gemeinfrei. Die Noten sind eine eigene Abschrift nach der Erstausgabe von P. Jurgenson (IMSLP), abgeglichen mit der mit LilyPond gesetzten Ausgabe der Suite von Daniel Rosen (IMSLP #263374, CC BY-NC-SA 4.0; übernommen sind nur die Töne und Zeichen des gemeinfreien Werks, nicht der Notensatz). Gerendert mit einem eigenen Sampler (Python, NumPy). Werkzeug, Notentexte, Profile, MusicXML und die Messberichte liegen noch außerhalb des Repositorys unter `craft-out/klangwerkstatt/` (künftiger Strang `klang`); dort steht je Datei die genaue Liste der Samples (`audio/stuecke/index.json`).

**Samples und Lizenzen der hier abgelegten Dateien:**
- VSCO 2 Community Edition, Versilian Studios (Sam Gossner, Simon Dalzell), CC0: Streicher, Holz- und Blechbläser, Becken, Glockenspiel (Spieluhr), Klavier (Upright Piano).
- Celesta: stamperadam (freesound.org, Pack 6166), CC0.
- Sonatina Symphonic Orchestra (Mattias Westlund), CC Sampling Plus 1.0, https://creativecommons.org/licenses/sampling+/1.0/, bearbeitet: Bassklarinette in `zuckerfee-orchester-1-16.mp3`. **Nennung nötig.**
- VocalSet (J. Wilkins, P. Seetharaman, A. Wahl, B. Pardo, 2018), CC BY 4.0, https://zenodo.org/records/1442513: Einzeltöne einer Sängerin, ausgeschnitten und bearbeitet, in den drei `summen`-Dateien. **Nennung nötig.**

Die Nennungen gehören in `CREDITS` (`data.js`, gemeinsame Datei, trägt die Integration ein). Nicht abgelegt ist der Arabische Tanz: Seine Orchesterfassung nutzt ein Englischhorn-Sample ungeklärter Herkunft und bleibt draußen, bis das geklärt oder ersetzt ist. Die alten Ausschnitte unter `audio/nk/` (Schellack-Aufnahmen) bleiben für die Kapitel der bisherigen Reise.

### Lizenzprüfung am Inhalt (16.12.2026)
Jede Sample-Datei aus der Sammlung „DS Orchestra Complete“, die eine Projektdatei benutzt, ist am Inhalt mit ihrer Quelle verglichen worden (Kreuzkorrelation gegen die Originale von VSCO 2 CE, Sonatina und das Celesta-Paket von stamperadam; Werkzeug `klang/lizenz.py` der Klangwerkstatt, Bericht `craft-out/klangwerkstatt/abgabe-lizenz/bericht.md`). 16 der 21 Stück-Dateien und alle Einzeltöne waren belegt. Fünf Dateien nutzten einzelne Flöten-, Bratschen- und Bassklarinetten-Samples, die sich nicht zweifelsfrei zuordnen ließen (sehr wahrscheinlich bearbeitete Kopien derselben Aufnahmen): Sie sind **neu gerendert**, jetzt unmittelbar aus den Quellen (VSCO 2 CE, CC0; Sonatina Symphonic Orchestra, CC Sampling Plus 1.0, unveränderte Dateien aus github.com/peastman/sso), bei gleichen Noten, Längen und Zeiten: `zuckerfee-orchester-1-16`, `rohrfloeten-orchester-1-18`, `rohrfloeten-floeten-3-18`, `ouverture-orchester-1-32`, `ouverture-streicher-1-32`. `zeiten.json` bleibt gültig. Das Klavier gilt als belegt (bearbeitete Kopie der VSCO-Aufnahmen: 16 statt 24 Bit, lauter; Korrelation 0,95 bis 1,00). Neue Fassungen werden vor der Abgabe mit demselben Werkzeug geprüft. Die Klangfarbe der neuen Dateien ist gemessen, nicht gehört.

### Klänge für Akt 3 (Lieferung der Klangwerkstatt, alle Fassungen am Inhalt auf belegte Quellen geprüft)
Regel des Auftraggebers: Wo eine einzelne Figur spielt, klingt nur ihr Instrument. Deshalb sind die Ortsfassungen `chinesisch-floete-2-16` (nur Flöte), `arabisch-klarinette-5-32` (nur Klarinette) und `spanisch-hafen-5-28` (ein Zupfinstrument: Strumstick aus VCSL, CC0, als Gitarre des Matrosen) neu; `chinesisch-floete-pizzicato-1-16` und `spanisch-hafen-1-28` sind entfernt.

# Ergänzung für `docs/medien.md` (Akt 3, Klangwerkstatt, 16.12.2026)

Fertige Absätze. Abschnitt 1 gehört unter „Musikstücke aus der Klangwerkstatt (`audio/stuecke/`)“, Abschnitt 2 nennt die Zeilen für `CREDITS`. Nachbesserung vom 16.12. abends: neu sind `chinesisch-floete-2-16`, `arabisch-klarinette-5-32` (ersetzt) und `spanisch-hafen-5-28`; im Projekt zu löschen: `chinesisch-floete-pizzicato-1-16.mp3`, `spanisch-hafen-1-28.mp3`.

## 1. Musikstücke für Akt 3 (`audio/stuecke/`)

Selbst gerenderte Ausschnitte (16.12.2026). Mono, 44,1 kHz, 96 kbit/s, Lautheit etwa −18 LUFS. Der Dateiname nennt Stück, Fassung und Takte. Im Ballettsaal (nur ein Klavier) laufen die Proben in der Fassung `klavier`: Sie liegt für Chinesischen Tanz, Arabischen Tanz, Trepak und Spanischen Tanz bei.

| Stück | Takte | Dateien | Dauer | Noten |
|---|---|---|---|---|
| Chinesischer Tanz (Le thé) | 1–16, 2–16 | `chinesisch/chinesisch-klavier-1-16.mp3`, `chinesisch/chinesisch-orchester-1-16.mp3`, `chinesisch/chinesisch-floete-2-16.mp3`, `chinesisch/chinesisch-summen-2-16.mp3` | 33 s, 34 s, 30 s, 31 s | maschinelle Abschrift der gesetzten Suite op. 71a (IMSLP #263374, S. 70–75) |
| Trepak | 1–48 | `trepak/trepak-drehorgel-1-48.mp3`, `trepak/trepak-klavier-1-48.mp3`, `trepak/trepak-orchester-1-48.mp3`, `trepak/trepak-summen-1-48.mp3` | 38 s, 39 s, 40 s, 41 s | maschinelle Abschrift der gesetzten Suite op. 71a (IMSLP #263374); 7 Takte Innenstimmen unsicher |
| Arabischer Tanz (Le café) | 5–32 | `arabisch/arabisch-klarinette-5-32.mp3`, `arabisch/arabisch-klavier-5-32.mp3`, `arabisch/arabisch-orchester-5-32.mp3`, `arabisch/arabisch-summen-5-32.mp3` | 36 s, 36 s, 38 s, 37 s | Abschrift nach der Partitur (Jurgenson), abgeglichen mit der gesetzten Suite |
| Spanischer Tanz (Le chocolat) | 1–28, 5–28 | `spanisch/spanisch-klavier-1-28.mp3`, `spanisch/spanisch-hafen-5-28.mp3` | 30 s, 27 s | **Bearbeitung nach dem Klavierauszug von S. I. Tanejew** (IMSLP30803, S. 112, Takte 1–28), keine Orchesterabschrift |

**Spanischer Tanz, Fassung `hafen`** (`spanisch/spanisch-hafen-5-28.mp3`, Takte 5–28 der Bearbeitung, 27 s): Ortsfassung für den Matrosen im Hafen, der Gitarre spielt. Ein einziges gezupftes Soloinstrument, kein anderes: die Strumstick (dreisaitiges Zupfinstrument mit Bünden, fingergezupft) aus der Versilian Community Sample Library (VCSL), Chordophones/Composite Chordophones/Strumstick/Finger, 57 Dateien unverändert aus github.com/sgossner/VCSL (Stand siehe `dl/vcsl/COMMIT`), **CC0 1.0**, Nennung erbeten: „Gitarre (Strumstick): Versilian Community Sample Library (VCSL), Versilian Studios (Sam Gossner), CC0“. Eine echte Gitarre gibt es in VCSL und VSCO nicht. Melodie der Trompetenstimme eine Oktave tiefer (Gitarrenlage) mit sparsamen Basstönen auf der Eins; die Datei beginnt mit dem Thema (die vier Takte Vorspiel der Klavierfassung entfallen). Ersetzt die erste Hafenfassung mit Trompete, Harfe, Cello-Pizzicato, Tamburin und Kastagnetten (`alt-trompete/`, nicht ausgeliefert).

**Spanischer Tanz, Fassung `klavier`** (`spanisch/spanisch-klavier-1-28.mp3`): Klavierfassung für den Ballettsaal (Takte 1–28, vier Takte Vorspiel). Eigene schlichte Bearbeitung nach dem Klavierauszug von S. I. Tanejew, keine Orchesterabschrift. Samples: VSCO 2 CE Upright Piano (CC0).

**Chinesischer Tanz, Trepak, Arabischer Tanz:** Fassungen vom 16.12.2026. Chinesischer Tanz `orchester` und `klavier` am 16.12. nachmittags neu gerendert: Flöte 1 nimmt jetzt die Originaldateien von VSCO 2 CE (vorher bearbeitete Kopie aus „DS Orchestra Complete“, nicht deckungsgleich), im Klavier fehlt die Zone `Player_dyn3_rr1_030.wav` (Korrelation 0,87 mit dem Original). Noten, Tempo und Zeiten unverändert.

**Chinesischer Tanz, Fassung `floete`** (`chinesisch/chinesisch-floete-2-16.mp3`, Takte 2–16, 30 s; ersetzt `floete-pizzicato` als Ortsfassung der Teestube): nur die Querflöte, eine Stimme, die Flötenstimme des Stücks (VSCO 2 CE, Originaldateien, CC0) mit etwas Raum; kein Pizzicato, kein Fagott, keine Begleitung. Die Datei beginnt mit dem ersten Flötenton (Auftakt in Takt 2). Die Pausen der Flöte (je 7,5 Viertel) bleiben, sie sind kürzer als zwei Takte.

**Arabischer Tanz, Fassung `klarinette`** (`arabisch/arabisch-klarinette-5-32.mp3`, Takte 5–32, 36 s): Ortsfassung für einen Kaffeehausmusiker. Nur die Klarinette (VSCO 2 CE, CC0), eine Stimme: das Klarinettenmotiv der Takte 5–13 und ab Takt 14 die Melodie der ersten Violinen. Keine Streicher, kein Tamburin, kein Bordun. Gleiche Takte und gleiche Struktur in `zeiten.json` wie die übrigen Arabisch-Fassungen.

Quellen je Datei:

- `chinesisch/chinesisch-klavier-1-16.mp3`: CC0 1.0 (VSCO 2 Community Edition).
- `chinesisch/chinesisch-orchester-1-16.mp3`: CC Sampling Plus 1.0 (Sonatina Symphonic Orchestra (Mattias Westlund / Peter Eastman)); CC0 1.0 (VSCO 2 Community Edition).
- `chinesisch/chinesisch-floete-2-16.mp3`: CC0 1.0 (VSCO 2 Community Edition).
- `chinesisch/chinesisch-summen-2-16.mp3`: CC BY 4.0 (Summen (Solostimme)).
- `trepak/trepak-drehorgel-1-48.mp3`: CC0 1.0 (VSCO 2 Community Edition).
- `trepak/trepak-klavier-1-48.mp3`: CC0 1.0 (VSCO 2 Community Edition).
- `trepak/trepak-orchester-1-48.mp3`: CC Sampling Plus 1.0 (Sonatina Symphonic Orchestra (Mattias Westlund / Peter Eastman)); CC Sampling Plus 1.0 (Sonatina Symphonic Orchestra); CC0 1.0 (VSCO 2 Community Edition).
- `trepak/trepak-summen-1-48.mp3`: CC BY 4.0 (Summen (Solostimme)).
- `arabisch/arabisch-klarinette-5-32.mp3`: CC0 1.0 (VSCO 2 Community Edition).
- `arabisch/arabisch-klavier-5-32.mp3`: CC0 1.0 (VSCO 2 Community Edition).
- `arabisch/arabisch-orchester-5-32.mp3`: CC Sampling Plus 1.0 (Sonatina Symphonic Orchestra); CC0 1.0 (VSCO 2 Community Edition).
- `arabisch/arabisch-summen-5-32.mp3`: CC BY 4.0 (Summen (Solostimme)).

Sonatina (CC Sampling Plus 1.0) und VocalSet (CC BY 4.0) verlangen die Nennung; VSCO 2 CE und die Celesta von stamperadam sind CC0 (Nennung erbeten). Jede Datei wurde am Inhalt gegen die Quelle geprüft (`python3 -I klang/lizenz.py`, Bericht `lizenz-pruefung.json`).

**`zeiten.json`** enthält die bisherigen Einträge unverändert und für die neuen Dateien zusätzlich `ereignisse` (Melodie des ganzen Ausschnitts als Töne und Pausen mit Notenwert, Takt, Zählzeit und Zeit), `mittippen` (betonte Zählzeiten mit Zeit) und beim Chinesischen Tanz `spuren` (Fagotte auf eins und zwei, Kontrabass). Zeiten der Töne aus dem Renderer, an der dekodierten MP3 nachgemessen (`klang/berichte/zeiten.txt`); Zeiten der Pausen aus dem Zeitraster.

## 2. Nennungen für `CREDITS` (`data.js`)

- VSCO 2 Community Edition, Versilian Studios (Sam Gossner, Simon Dalzell), CC0
- Sonatina Symphonic Orchestra (Mattias Westlund / Peter Eastman), CC Sampling Plus 1.0, https://creativecommons.org/licenses/sampling+/1.0/ – bearbeitet
- Summen (Solostimme): VocalSet, J. Wilkins, P. Seetharaman, A. Wahl, B. Pardo (2018), CC BY 4.0, https://zenodo.org/records/1442513 – Einzeltöne ausgeschnitten und bearbeitet
- Sonatina Symphonic Orchestra, Mattias Westlund (Dateien unverändert aus github.com/peastman/sso), CC Sampling Plus 1.0, https://creativecommons.org/licenses/sampling+/1.0/ – belegt
- Gitarre (Strumstick): Versilian Community Sample Library (VCSL), Versilian Studios (Sam Gossner), CC0, github.com/sgossner/VCSL
- Noten: Peter Tschaikowski, „Der Nussknacker“ op. 71 (1892), gemeinfrei; Spanischer Tanz und Schneeflockenwalzer: Bearbeitung nach dem Klavierauszug von S. I. Tanejew (P. Jurgenson, Moskau 1892; IMSLP30803), gemeinfrei.

## Einzeltöne zum Selberspielen (`audio/spiel/`)
Kurze Einzeltöne und Schläge je Instrument, die das Spiel im Browser einzeln abspielt (Klangstäbe ordnen, später Mittippen und Melodien spielen). Aus der Klangwerkstatt (`craft-out/klangwerkstatt/audio/spiel/`, dort `index.json` mit Tonumfang, Vorlauf, Stimmung, Quelle und Lizenz je Datei), auf 440 Hz gestimmt, Einsatz nach höchstens 3 Millisekunden, gleiche Lautheit. Dateinamen ohne Kreuz (`cis5`, `fis5`), Oktave dahinter.
- `glockenspiel/c6.mp3`, `e6.mp3`, `g6.mp3`, `c7.mp3` (für die Klangstäbe im Süßwarengeschäft, Akt 2): VSCO 2 CE Glockenspiel, CC0.
- Seit dem 16.12.2026 liegen alle Töne für Akt 1 und der Kontrabass für Akt 2 im Projekt (162 Dateien, 1,7 MB), mit `audio/spiel/index.json` (je Instrument Art, Töne mit Datei, Tonumfang, Vorlauf, Quelle, Lizenz):
  - `klavier/` (37 Töne c3 bis c6, VSCO 2 CE Upright Piano, jeder Ton einzeln gesampelt), `floete/` (30 Töne g4 bis c7, VSCO 2 CE Querflöte ohne Vibrato, g4 bis h4 hochgerechnet), `glockenspiel/` (25 Töne c5 bis c7, VSCO 2 CE; c5 bis fis5 tiefer gerechnet und etwas dumpfer), `triangel/` (`offen`, `gedaempft`), `tamburin/` (`schlag`, `schuettler`), `kontrabass-gezupft/` und `kontrabass-gestrichen/` (je 33 Töne e1 bis c4, VSCO 2 CE Solo Contrabass; gespielt werden die Melodien zwei Oktaven unter dem Katalog). Alles CC0.
  - Weitere vorbereitete Instrumente (Klarinette, Oboe, Fagott, Piccolo, Celesta, Harfe, Trompete, Horn, Violine, kleine Trommel, Becken, Pauke) liegen in der Klangwerkstatt und kommen mit Akt 3 und 4.
  - Das Offline-Paket muss `audio/spiel` aufnehmen (`tools/paket.js`, Integration).

## Das Nussknacker-Plakat und erste Bildfolgen (Welle 13, 17.12.2026)
Entscheidung des Auftraggebers: Das Plakat vor dem Theater zeigt statt der Ballerina den Nussknacker mit Clara vor dem Weihnachtsbaum, druckfrisch, im Jugendstil. Bewusste Abweichung von „Sankt Petersburg 1892“: Bildplakate dieser Art wurden dort erst 1897 in der ersten internationalen Plakatausstellung gezeigt; das Spiel soll darauf hinweisen (`docs/entscheidungen.md`). Das Plakat hängt von Anfang an, lose wird es erst später.

| Datei | Herkunft | Inhalt |
|---|---|---|
| Motiv (nicht im Projekt, Original 1792×2400) | Artlist, Nano Banana 2, Bild-zu-Bild: Rahmen und Schriftfelder aus Erzeugung `01a28340-9898-7a1e-8657-7b44d4f9ea4e` (Ausgabe 1, Stilvorlage Plakatwand `01a27fc8-a496-7687-a0b1-e70ee1355233`), Mittelbild ersetzt in Erzeugung `01a28347-2bfc-7126-8649-4a39f081c3d3` (Ausgabe 0); je 260 Credits für zwei Bilder | Nussknacker und Clara, ohne Schrift |
| `img/gegenstaende/plakat.jpg` | das Motiv mit gesetztem Text, 720×964, JPEG Qualität 88 | flaches Plakat zum Ansehen. Der Text steht jetzt im Bild: „Der Nussknacker“, „Ballett in zwei Akten“, „Musik vom Komponisten von „Schwanensee“ und „Dornröschen““, „Mariinski-Theater, Sankt Petersburg, 18. Dezember 1892“. Schrift Federo (Cyreal, SIL Open Font License 1.1, aus google/fonts), 132, 64, 41 und 41 Pixel bei 1792×2400, Farbe 46/36/40. Die Felder `oben` und `unten` in `GEGENSTAENDE.plakat.schau` (`kern`) entfallen damit. |
| `img/szenen/plakatwand.jpg` | direkt bearbeitet: das Plakat auf der Fläche des alten Papiers (440,146 bis 840,656); die abstehende Ecke und das Brett dahinter stammen aus dem bisherigen Bild | Nahansicht mit neuem Plakat |
| `img/szenen/aussen-theater.jpg`, `img/szenen/aussen-theater-plakat-lose.jpg` | direkt bearbeitet: das Plakat perspektivisch auf die Kanten des alten Papiers gesetzt (Ecken 705,318.8; 786,302.1; 786,490.4; 705,481.5), nur dort, wo vorher Papier war (die Laterne bleibt davor); in der losen Fassung bleibt die abstehende Ecke des bisherigen Bildes | Theaterfront mit neuem Plakat, einmal glatt, einmal mit loser Ecke |
| `img/anim/plakat-ecke-theater.webp` | SpriteCook (Tarif Starter, Ergebnisse privat): Ausschnitt 640,260 bis 860,540 der losen Fassung dreifach vergrößert hochgeladen (Asset `ffecb7a2-ed59-4a9c-98ea-a34736f11cb0`), Animation `2bfa690d-9f2f-44be-8ffa-a7faeef3ae1c` (8 Bilder, 20 Credits); daraus nur das Feld der Ecke mit weichem Rand | Streifen aus 8 Bildern je 88×88 (gezeigt 44×44 an Szenenpixel 750, 451.67). Nur die Bilder 0 bis 2 taugen: Folge 0,1,0,1,0 (dezent) oder 0,1,2,1,0,1,0, dazwischen Pause. Ab Bild 3 klappt die Ecke um. |
| `img/anim/pip-fetzen.webp` | SpriteCook: `img/fig/pip.webp` hochgeladen (Asset `620c30bc-9138-4be3-9516-7ff2cb0c5b91`), Standbild mit angehobener Pfote und Notenfetzen `85b38dfd-afe5-4e11-ad1c-ec2e4624a112` (12 Credits), Animation `524e3aba-41d0-4d96-b1b3-d43643683d8e` (8 Bilder, 20 Credits) | Streifen aus 8 Bildern je 360×640, Schleife bei 8 Bildern je Sekunde: Pip hält den Notenfetzen in der Pfote und winkt leicht. Die Füße sind unten knapp angeschnitten (Pip kommt von unten ins Bild). |

Unverändert: `img/szenen/plakatwand-leer.jpg` (zeigt noch den Abdruck des alten Plakats, sollte geglättet werden), `img/szenen/aussen-theater-ohne-plakat.jpg`, `img/gegenstaende/plakat-rolle.webp` (im Rollenende ist noch ein Stück der rosa Ballerina zu sehen).

Das Skript, das die vier Bilder aus dem Motiv und den bisherigen Fassungen erzeugt hat, liegt als `docs/medien-quellen/plakat-einbau.py` (Aufruf: `python3 plakat-einbau.py <Ordner mit plakat-c-text.png und pip-winkt-sheet.png> <Projektordner>`; es braucht die Fassungen vor diesem Commit als Eingang).

Lehren zu SpriteCook: Helles Papier immer mit seinem Hintergrund und ohne Freistellung animieren (sonst wird das Papier weggeschnitten). Erzeugte Bildfolgen verschieben Motiv und Schrift, deshalb nur den bewegten Bereich übernehmen und das Einrollen des Plakats rechnen statt erzeugen. Im kostenlosen Tarif sind Ergebnisse öffentlich; die zwei Proben mit der Spielerin (`586fb5df-7172-448f-8386-6a99563f8c52`, `bbe271f7-6e27-4db3-88b2-d6bb7a051784`) sind es noch.

## Ruhebewegungen der Figuren (Welle 14, 17.12.2026)
SpriteCook (Tarif Apprentice, Ergebnisse privat), Animation ohne Auftragsverbesserung, Standard-Freistellung, 8 Bilder, Schleife bei 8 Bildern je Sekunde: stehen und ruhig atmen, Kopf neigt sich leicht, ein Detail (Schal, Zopf, Rocksaum, Schnurrhaare) bewegt sich, einmal blinzeln; gehaltene Gegenstände bleiben in der Hand, der Nussknacker nickt steif und klappert mit dem Kiefer. Jede Datei ist ein waagerechter Streifen aus 8 Bildern gleicher Größe (Bildbreite = Streifenbreite ÷ 8, Höhe 640 bzw. 512), freigestellt, WebP mit Transparenz, Qualität 88. Die Figur steht auf der Unterkante (Standlinie des Dienstes); die Streifen wurden nicht beschnitten. Jede Animation kostete 20 Credits. Das Laufen der Spielerfiguren gibt es als Probe schon; die Ruhebewegung gilt für die Ansicht von vorn und von hinten.

Der Dienst nimmt nur Quellbilder mit Seitenverhältnis zwischen 1:2 und 2:1 und mindestens 256 Pixel Kantenlänge. Die schlanken Figuren (Höhe mehr als doppelt so groß wie die Breite) und die flache Maus wurden deshalb für den Upload auf eine Leinwand von mindestens 314×620 (die Maus 320×256, unten bündig) gestellt (mittig, unten bündig, transparent ergänzt, Kopie nur im Arbeitsordner außerhalb des Projekts); in der Spalte „Quelle“ steht dann „mit Rand“ und das Asset der erweiterten Kopie. Die Bilder des Streifens enthalten dort einen leeren Rand links und rechts. Eine erste Auftragsfassung ohne Rand wurde vom Dienst abgelehnt (keine Credits).

| Datei | Quelle | Animation | Bild (Zahl × Größe) | Bemerkung |
|---|---|---|---|---|
| `img/anim/fig/pip-ruhe.webp` | `img/fig/pip.webp`, Asset `620c30bc-9138-4be3-9516-7ff2cb0c5b91` | `59a1f29b-125e-455a-9364-93fbcbba4af5`, 20 Credits | 8 × 392×640 | ohne Befund |
| `img/anim/fig/tsch-ruhe.webp` | `img/fig/tsch.webp`, Asset `821235f7-1e6c-4aec-bdd9-de09a832560f` (mit Rand, 314×620) | `eb1f373a-4953-4a85-987b-a63a785f3775`, 20 Credits | 8 × 328×640 | Schnurrbart in manchen Bildern schwächer |
| `img/anim/fig/clara-ruhe.webp` | `img/fig/clara.webp`, Asset `ad18dd8c-7cde-479b-a7bd-9e839ddfbf78` (mit Rand, 314×620) | `99c15393-c791-401f-bb57-1a73918134fb`, 20 Credits | 8 × 328×640 | Körper dreht sich leicht, Füße berühren die Unterkante nicht (kleiner Abstand) |
| `img/anim/fig/haendlerin-ruhe.webp` | `img/fig/haendlerin.webp`, Asset `ef1e5a5c-17f4-4606-a743-ee669649f756` (mit Rand, 314×620) | `a9e15a94-fdad-44cc-a7ae-c3e1a7cc0634`, 20 Credits | 8 × 328×640 | Körper dreht sich leicht |
| `img/anim/fig/buehnenbauer-bass-ruhe.webp` | `img/fig/buehnenbauer-bass.webp`, Asset `685650f6-fe43-4fea-a99d-9997470e0b7e` | `bc8678d9-fd3b-4323-b902-9b5e2ba22966`, 20 Credits | 8 × 344×640 | Hand am Kontrabass wechselt etwas |
| `img/anim/fig/buehnenbauer-ruhe.webp` | `img/fig/buehnenbauer.webp`, Asset `fd913792-38f5-4acd-93b0-3a1ebeafe967` (mit Rand, 314×620) | `4f7b73b3-cfa0-4742-8408-80c23b387e4b`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/dirigent-ruhe.webp` | `img/fig/dirigent.webp`, Asset `ce55949b-0ab4-4e6f-88c8-ef74b80d08ca` | `3591d2b7-9291-423b-9b8a-d28c8b16eb6e`, 20 Credits | 8 × 336×640 | ohne Befund |
| `img/anim/fig/erz-ruhe.webp` | `img/fig/erz.webp`, Asset `b5255dba-e2da-445c-9b98-6998d3b6de6c` (mit Rand, 314×620) | `688d2bc3-a8ed-457f-95fa-03a911287179`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/fee-ruhe.webp` | `img/fig/fee.webp`, Asset `b50a46e1-0db1-4df0-908b-ce6b7c168d96` | `621c7372-63d3-4b1b-8e8c-a9eaa0ad00b3`, 20 Credits | 8 × 400×640 | Rock schwingt, Zehenspitzen auf der Unterkante |
| `img/anim/fig/koenig-ruhe.webp` | `img/fig/koenig.webp`, Asset `ae8b0618-b353-461e-b7d9-21df0d2e0b2b` | `c9300d1b-ede5-44ce-8526-09d705ec8b6c`, 40 Credits | 8 × 408×640 | zweiter Versuch (40 Credits). Erster Versuch `b0270ec1-d74b-4340-806b-cfec96395125` verworfen: Grinsen wich in Bild 2 bis 8 einem finsteren Blick, Bild 8 glich Bild 1 nicht |
| `img/anim/fig/kolja-ruhe.webp` | `img/fig/kolja.webp`, Asset `db4a2f7e-d130-4931-9746-4f6d4aa05e84` (mit Rand, 314×620) | `b4b806cb-b6a0-42bc-ba8e-26ab6e9fc2dc`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/nuss-ruhe.webp` | `img/fig/nuss.webp`, Asset `63b00d7a-eb5b-42d3-940c-ca5e72c9a435` (mit Rand, 314×620) | `6d4f1f04-a075-4f1c-8832-a097884a5c64`, 20 Credits | 8 × 328×640 | Nicken und Kieferklappern statt Atmen; Kopf dreht dabei leicht |
| `img/anim/fig/pip-rueck-ruhe.webp` | `img/fig/pip-rueck.webp`, Asset `457b9dfb-afd6-41cf-9f02-b01e9696dd7b` | `b6b29bcf-99ba-4944-a7b6-a7d6d900dcb7`, 20 Credits | 8 × 424×640 | Schwanz schwingt leicht |
| `img/anim/fig/sonja-ruhe.webp` | `img/fig/sonja.webp`, Asset `a1f0b02f-1995-4a94-a194-1316de3d0fd9` (mit Rand, 314×620) | `f927f84f-be14-4e5f-a322-d707ddb906b7`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/warja-ruhe.webp` | `img/fig/warja.webp`, Asset `28a7ee4f-5b3c-4ef4-a2c1-b26e83dc3c3d` (mit Rand, 314×620) | `d011e904-ed21-4c80-98ff-2cf657e5e098`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/wirt-ruhe.webp` | `img/fig/wirt.webp`, Asset `2908ecc8-8afa-4518-8489-8182e18b39b1` (mit Rand, 314×620) | `d3ed74b9-028a-4696-be35-38b9d62cf689`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/wirtssohn-ruhe.webp` | `img/fig/wirtssohn.webp`, Asset `8a9df2a3-38c8-4893-8d8a-cd3b496eed1b` (mit Rand, 314×620) | `842ef1f6-df5d-4f4b-b0c3-89666de2dd08`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/teedame-ruhe.webp` | `img/fig/teedame.webp`, Asset `7760f089-04f2-4de8-b0be-e02a39449af9` (mit Rand, 314×620) | `eb2b18fe-11ce-4506-897e-b17c7d6287c5`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/teetochter-ruhe.webp` | `img/fig/teetochter.webp`, Asset `30b72ed7-8861-4082-aad7-82a91321a385` (mit Rand, 314×620) | `76511ea0-4bde-47b9-b5a0-cd1b0bb02836`, 20 Credits | 8 × 328×640 | Körper dreht sich leicht |
| `img/anim/fig/matrose-ruhe.webp` | `img/fig/matrose.webp`, Asset `c53de496-f955-4ef8-be7f-029a609c9375` | `9c8750a2-4128-4e23-96e3-321f10685a6e`, 20 Credits | 8 × 352×640 | Gitarrenhals wechselt leicht den Winkel |
| `img/anim/fig/schiffsjunge-ruhe.webp` | `img/fig/schiffsjunge.webp`, Asset `37ab3c8b-7735-4e1a-a1e6-48ee29f215ee` (mit Rand, 314×620) | `4121e6c3-07e7-4696-b61d-1f35bbf224ac`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/hafenarbeiter-ruhe.webp` | `img/fig/hafenarbeiter.webp`, Asset `73440f25-1896-4303-a272-eeee67071c60` (mit Rand, 314×620) | `7a83c686-2da6-4f7f-8948-04bf2f11f7e9`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/instrumentenbauer-ruhe.webp` | `img/fig/instrumentenbauer.webp`, Asset `4d9daa7f-eae9-4634-8f0a-9908258ed7d0` (mit Rand, 314×620) | `5e956e0b-69cf-498f-bf66-fff36d83687c`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/musiker-ruhe.webp` | `img/fig/musiker.webp`, Asset `dc842964-e627-4339-b4d7-d251dfbb6f49` (mit Rand, 314×620) | `5a0d4ef0-1c0f-47a5-b42b-c4904ac86ff6`, 20 Credits | 8 × 328×640 | Klarinette wippt leicht |
| `img/anim/fig/iwanow-ruhe.webp` | `img/fig/iwanow.webp`, Asset `feba09c3-d632-4009-97d3-2c4a944f6335` (mit Rand, 314×620) | `1aca499e-b2f1-41c3-a928-49132b8b9091`, 20 Credits | 8 × 328×640 | ohne Befund |
| `img/anim/fig/korrepetitor-ruhe.webp` | `img/fig/korrepetitor.webp`, Asset `d71617e7-f714-48ec-91e1-3f7d2c659553` | `9e46dc0f-3097-4a84-a1f5-622b54d70d57`, 20 Credits | 8 × 360×640 | Füße und Hocker unten knapp angeschnitten |
| `img/anim/fig/kolja-bank-ruhe.webp` | `img/fig/kolja-bank.webp`, Asset `9abcc8f5-4d04-48db-bec9-95827c5a02ff` | `7decde74-95ba-4a09-b033-3609ad13a5cc`, 20 Credits | 8 × 464×640 | Krücke verschiebt sich leicht; Bänkchen unten angeschnitten |
| `img/anim/spieler/maedchen-ruhe.webp` | `img/spieler/maedchen.webp`, Asset `5761e7fa-5e31-4c42-98f7-db77c7fbd3c0` | `5e38a557-2ba6-4214-90e8-2a9d7ac049ef`, 20 Credits | 8 × 384×640 | Körper dreht sich leicht |
| `img/anim/spieler/maedchen-rueck-ruhe.webp` | `img/spieler/maedchen-rueck.webp`, Asset `0d1a2cbd-3da3-4a40-b546-a5d89df5209b` | `7c76db7a-0a34-4745-bba5-b054330ff553`, 20 Credits | 8 × 384×640 | ohne Befund |
| `img/anim/spieler/junge-ruhe.webp` | `img/spieler/junge.webp`, Asset `9762d680-9f45-4c7f-966e-f7cf8747ad1c` | `84e71edf-e27d-4085-9ed3-6434d8607841`, 20 Credits | 8 × 384×640 | ohne Befund |
| `img/anim/spieler/junge-rueck-ruhe.webp` | `img/spieler/junge-rueck.webp`, Asset `a759f069-6f9d-40ba-b02f-e6ec8cd0d785` | `0f287dbd-038b-46d9-b57a-134f85829031`, 20 Credits | 8 × 384×640 | ohne Befund |

Verworfen (nicht im Projekt): `maus` (`img/fig/maus.webp`, Quelle mit Rand, Asset `4ec98f15-3db1-4b6d-b28b-1605af2ba854`, 640×512 je Bild). Zwei Versuche (`a579f1a3-f45f-423c-9afb-6eb7b1eccf43` und, mit strengerem Auftrag, `283129f2-b902-432a-9e01-ac32053fcd3b`, je 20 Credits): die Maus ändert ihre Körperhaltung (Vorderpfote erst gehoben, dann abgesetzt, Kopf und Rücken heben sich), Bild 8 gleicht Bild 1 nicht, die Schleife spränge sichtbar.

Ausgelassen: `img/fig/buch.webp` (Gegenstand, keine Figur), `img/fig/drehorgel.webp` (auf Wunsch des Auftraggebers nicht animiert, siehe unten). Die Porträts (`img/spieler/*-portrait.webp`) und `img/spieler/pip-fetzen.webp` wurden nicht animiert.

Vorschlag Drehorgelspieler (nicht im Projekt, Entscheidung beim Auftraggeber): Standbild mit kleiner hölzerner Drehorgel am Lederriemen vor dem Bauch und einer Hand an der Kurbel, 12 Credits, Asset `d26db6b4-5e6a-4112-a640-49bec43be037` (1376×1376, Figur 601 Pixel breit, transparent), aus `img/fig/drehorgel.webp` (Asset der erweiterten Kopie `c2df98aa-15c3-4831-9bff-552ab699d271`). Die bisherige Figur hält bereits eine kleine Orgel in der Hand, ohne Riemen.

Kosten dieses Auftrags: 692 Credits (34 Animationen, davon 31 übernommen, 1 verworfener erster Versuch beim König und 2 verworfene bei der Maus; dazu 1 Standbild); Stand vorher 862, nachher 170.

Nicht geprüft: die Bewegung selbst (nur Kontaktbögen der 8 Einzelbilder), der Lauf der Schleife im Spiel, die Wirkung bei Anzeigegröße.

## Laufen: Junge und Pip in vier Richtungen (Welle 15, 17.12.2026)
SpriteCook, je 8 Bilder nebeneinander, Höhe 640, WebP Qualität 88, auf den gemeinsamen Rand der acht Bilder beschnitten. Auftrag jeweils „ruhige, kleine Schritte, Arme schwingen nur leicht“ (dem Auftraggeber waren die Ruhebewegungen zu stark). „links“ ist die gespiegelte Fassung von „rechts“. Für das Mädchen fehlen Seitenansicht und ruhigere Fassungen noch (die zwei Proben vom Morgen liegen öffentlich bei SpriteCook und sind nicht im Projekt).

| Datei | Quelle | Animation (Asset, Credits) | Bemerkung |
|---|---|---|---|
| `img/anim/spieler/junge-lauf-vorn.webp` | frontales Standbild des Jungen, erzeugt mit Artlist, Nano Banana 2, Bild-zu-Bild aus dem Jungen `01a2751a-76e9-7662-9204-1d9491de8877`: Erzeugung `01a28388-a31a-7dc8-bcb0-81c2e50851d7` (90 Credits), vor Magenta freigestellt, auf 620×1176 mit Rand hochgeladen (Asset `50327886-7309-452b-954f-ba3a198411c2`) | `31a4479f-ec2b-45f9-b3de-1ef365c9541a`, 20 | 8 × 284×640, läuft genau auf die Kamera zu, beide Füße heben sich abwechselnd. Ersetzt die erste, schräge Fassung (`c60d9369-9bed-4f6b-b193-8c5908a4091b`), die nur einen Schritt enthielt. Das Gesicht wirkt etwas ernster als im Standbild `junge.webp`. |
| `img/anim/spieler/junge-lauf-hinten.webp` | `img/spieler/junge-rueck.webp`, Asset `a759f069-6f9d-40ba-b02f-e6ec8cd0d785` | `d2487824-c5bb-492a-9a04-eabeb81f0375`, 20 | |
| `img/anim/spieler/junge-lauf-rechts.webp`, `…-links.webp` | Seitenansicht erzeugt aus dem Jungen: Asset `4cd2ffc6-b476-4175-8f13-47b2686760f5` (12 Credits, gemini-nano-banana-2.1) | `07f3922a-57ea-4aaf-9d87-f6559c3f7f84`, 20 | klarer Schrittwechsel |
| `img/anim/fig/pip-lauf-vorn.webp` | `img/fig/pip.webp`, Asset `620c30bc-9138-4be3-9516-7ff2cb0c5b91` | `dab5e8ad-4769-4afd-8e65-915594b36661`, 20 | sehr kleine Schritte, eher ein Trippeln |
| `img/anim/fig/pip-lauf-hinten.webp` | `img/fig/pip-rueck.webp`, Asset `457b9dfb-afd6-41cf-9f02-b01e9696dd7b` | `9c5f2821-a70e-432e-8ca8-214f24201e13`, 20 | sehr kleine Schritte |
| `img/anim/fig/pip-lauf-rechts.webp`, `…-links.webp` | Seitenansicht erzeugt aus Pip: Asset `9e9a82dd-30ce-4bcc-8328-7f00331ae66a` (12 Credits) | `baba37bc-65f1-40df-a984-84e99e436132`, 20 | keine strenge Seitenansicht, eher Dreiviertel nach rechts |

Guthaben bei SpriteCook danach: 6 Credits (Erneuerung monatlich).

## Drehorgelspieler an der großen Orgel (Welle 16, 17.12.2026)
Entscheidung des Auftraggebers: Der Drehorgelspieler trägt keine kleine Orgel mehr. Er steht links an der großen Orgel auf Rädern vor dem Wegweiser, seitlich zu ihr, und bedient die Kurbel mit der rechten Hand; angesprochen dreht er sich zu uns. Orgel und Spieler sind in die Szene gezeichnet (Fluchtlinien, Schatten, Spuren im Schnee). Aus den erzeugten Bildern ist jeweils nur die Gruppe mit Schatten und Spuren übernommen (gemeinsame weiche Maske, Bildpixel 316,356 bis 814,714; zunächst leicht weichgezeichnet, auf Wunsch des Auftraggebers vom 17.12.2026 wieder so scharf wie erzeugt: `docs/medien-quellen/markt-gruppe.py`, JPEG Qualität 89); der Rest ist das bisherige Marktbild.

| Datei | Herkunft (Artlist, Nano Banana 2) | Inhalt |
|---|---|---|
| `img/szenen/markt-ohne-orgel.jpg` | Orgel entfernt in Erzeugung `01a283a0-689b-7ea2-855a-87fdc11d157a` (130 Credits, aus dem Markt `01a27509-9d73-7e6b-b43f-548759006896`); übernommen nur der Bereich 415,370 bis 645,590 | Markt ohne Orgel und ohne Spieler (Grundlage, auch für einen späteren Walzentausch) |
| `img/szenen/markt.jpg` | Gruppe aus Erzeugung `01a283b9-dc91-74de-a9bc-5998e80a5ac4` (130) | **neues Standardbild:** er steht an der Orgel, die Kurbel ist frei |
| `img/szenen/markt-spielt.jpg` | Gruppe aus Erzeugung `01a283b7-1cfa-7a39-af29-02673f1a00f6` (130; leerer Markt + Gruppe `01a283a8-7fcb-7468-bd0a-3a4babc09399` + bisheriger Markt als Vorlage für Ort und Größe) | er dreht die Kurbel |
| `img/szenen/markt-schaut.jpg` | Gruppe aus Erzeugung `01a283b9-e5a6-734c-b40a-150ba52b0884` (130) | angesprochen: er hat sich zu uns gedreht |
| `img/fig/drehorgel.webp` | Erzeugung `01a2838b-0ddc-7d4a-9bf3-41281a56dd41` (90, aus dem Spieler `01a27615-9a55-7828-bddc-36887bf22efa`), vor Magenta freigestellt | Gesprächsfigur: derselbe Mann ohne Orgel und ohne Riemen, eine Hand in der Tasche (ersetzt die Fassung mit umgehängter Orgel) |

Lage im Marktbild (Bildpixel 1280×714): der Spieler etwa 360 bis 440 × 395 bis 590, die Orgel etwa 440 bis 630 × 390 bis 595, die Kurbel bei etwa 455/450. Der Tisch am rechten Stand (Fundort von Blatt A, 811/493) und das Versteck links (290/421) sind frei.

Nicht übernommene Versuche derselben Welle (zusammen 1 150 Credits): Spieler mit Kurbel ohne Orgel, Spieler im Marktbild rechts der Orgel (verdeckte den Stand), Orgel und Spieler als freigestellte Einzelteile (passten nicht in die Fluchtlinien), zwei Fassungen in der Szene mit falschem Platz oder falscher Größe. Die frontalen Standbilder von Junge, Mädchen und Pip (Vorlagen fürs Laufen) liegen noch im Scratchpad der Sitzung: Junge `01a28388-a31a-7dc8-bcb0-81c2e50851d7`, Mädchen `01a2838d-6bfc-72b3-bad5-576c9f5c49e3`, Pip `01a2838f-18e5-70d0-a467-a2b5e6987d18` (Ausgabe 0).

Offen: das Kurbeln als Bildfolge (SpriteCook, die Orgel soll sich leicht mitbewegen), die Orgel ganz ohne Spieler in der Szene (für den Walzentausch).

## Innenräume nach dem Mariinski-Theater, Loge, Lager des Mäusekönigs (Welle 17, 17.12.2026)
Entscheidung des Auftraggebers nach Vergleich mit Fotos des echten Hauses: Die Innenräume sollen dem Mariinski-Theater erkennbar ähneln (nicht genau, aber nicht „total off“): elfenbeinfarbene Wände, reich vergoldete, durchgehende Ränge, türkisblauer Samt auf den Brüstungen, kleine Kristallleuchter unter den Rängen, bemalte hellblaue Decke mit tanzenden Figuren, Uhr über dem Bühnenbogen, dunkelblauer Vorhang mit Gold, im Parkett Holzstühle mit roten Polstern. Die Fotos selbst wurden nicht als Vorlage hochgeladen, nur beschrieben. Alle Bilder Artlist, Nano Banana 2, 16:9, 2K, je 130 Credits, auf 1280×714, JPEG Qualität 84. Der Bildaufbau der vier ersetzten Bilder ist gleich geblieben (Bild-zu-Bild aus der bisherigen Fassung), damit die Orte in den Räumen weiter passen.

| Datei | Erzeugung | Vorlage | Inhalt |
|---|---|---|---|
| `img/szenen/zuschauerraum.jpg` | `01a28435-5c34-71bb-a3e2-4f939990e158` | bisheriger Zuschauerraum `01a275fb-5f1e-7df3-8fa8-b03e73f2d0de` | Saal mit geschlossenem Vorhang, ersetzt die braun-goldene Fassung |
| `img/szenen/zuschauerraum-probe.jpg` | `01a28436-4c33-7b14-92c7-859495665745` | neuer Saal + bisherige Probe `01a27e1a-04d2-7bef-9135-7a174ad634df` | derselbe Saal, Vorhang offen, Festsaal aus dem Reich der Süßigkeiten |
| `img/szenen/orchestergraben.jpg` | `01a28435-6008-74ac-9187-77293c5c1bd2` | bisheriger Graben `01a27e30-dd6e-750d-a55f-50fc0b07001b` | gleicher Graben, Samt türkis, Vorhangstreifen dunkelblau mit Gold |
| `img/szenen/orchestergraben-probe.jpg` | `01a28436-508c-711b-b3bf-806f949d0103` | neuer Graben + bisherige Probe `01a27e32-22cf-7be0-83ca-50d69afe6d10` | derselbe Graben mit den Musikern |
| `img/szenen/loge.jpg` | `01a28430-e01b-75a8-9639-54d674225e9b`, links um 8,5 Prozent beschnitten | Stil der bisherigen Probe | **neu, Akt 4:** Blick aus einer Loge links über die Brüstung schräg zur offenen Bühne (Reich der Süßigkeiten); vorn türkisblauer Samt und vergoldete Stühle |
| `img/szenen/kulissenlager-koenig.jpg` | `01a28427-0d9a-7662-894c-7c858b09c4c8` | Kulissenlager `01a275fb-5b2f-7c8a-8587-99a669452b31` | **neu, Akt 4:** das Kulissenlager mit dem Thron des Mäusekönigs aus Programmheften (rechts unten, etwa Bildpixel 1130 bis 1200 × 470 bis 620) und dem hohen Spiegel mit Sprung (rechts, etwa 1190 bis 1270 × 300 bis 610), Käserinden und Kerzenstummel |

Abweichungen vom echten Haus, bewusst hingenommen: im Zuschauerraum drei statt fünf Ränge (Bildausschnitt), in der Loge vier; neben der Bühne je eine kleine verhängte Loge. Verworfene Versuche der Loge (390 Credits): warm gold mit rotem Samt (`01a28427-09c3-…`), mit drei bekrönten Logen (`01a2842b-7266-…`, `01a2842f-f637-…`).

Noch offen für Akt 4: Celesta von innen (zeichnen, nicht erzeugen, die Längen der Plättchen müssen stimmen), acht Sinnbilder fürs Finale, drei Musiker (Geigerin, Hornist, Pauker), ein Becken-Nussknacker.

## Bühnenfelder für das Finale in der Loge (Welle 18, 17.12.2026)

Acht Bilder der Bühne, die über `img/szenen/loge.jpg` gelegt werden, je Stück des Finales eines (Reihenfolge im Ballett). Alle erzeugt mit Artlist, Nano Banana 2 (1K, je 90 Credits), Bild-zu-Bild aus der Loge (`01a28430-e01b-75a8-9639-54d674225e9b`) mit dem Auftrag, nur die Bühne zu ändern. Übernommen ist nur, was sich im Feld um die Bühnenöffnung geändert hat (Maske aus dem Unterschied zur Loge, weicher Rand); der Rand jedes Felds ist Bild für Bild die Loge. Verfahren: `docs/medien-quellen/loge-buehne.py`.

Lage im Bild der Loge (1280×714): links 770, oben 290, Breite 445, Höhe 285 (in der Schreibweise der Bildfolgen `px:[770,290,445,285]`). Zusammen 346 KB.

| Datei | Artlist | Stück | Zu sehen |
|---|---|---|---|
| `img/szenen/loge-buehne/ouverture.webp` | `01a28466-d64c-7cc7-be10-3e0f5bc79133` | Ouvertüre | Prospekt mit verschneitem Haus bei Nacht, erleuchtete Fenster, keine Tänzer |
| `img/szenen/loge-buehne/marsch.webp` | `01a28468-710a-7d83-bedf-8377599c9508` | Marsch | sechs Kinder marschieren um den Weihnachtsbaum, eines mit Trommel |
| `img/szenen/loge-buehne/arabisch.webp` | `01a28466-d648-7644-bc72-9bcadcbbcc15` | Arabischer Tanz | Tänzerin mit langem Schleier, dampfende Kaffeekanne |
| `img/szenen/loge-buehne/chinesisch.webp` | `01a28466-d64a-799d-a87f-989a73bbf7b4` | Chinesischer Tanz | zwei Tänzer springen hinter einer großen Teekanne hervor |
| `img/szenen/loge-buehne/trepak.webp` | `01a28466-d658-73fd-b728-576786f8eba9` | Trepak | drei Tänzer in roten Hemden im Sprung |
| `img/szenen/loge-buehne/rohrfloeten.webp` | `01a28466-d807-7871-9fc8-0bd0c25ffaf6` | Tanz der Rohrflöten | drei Tänzerinnen mit Flöten zwischen Schilf |
| `img/szenen/loge-buehne/walzer.webp` | `01a28466-d762-7e16-96f9-fca9383781de` | Blumenwalzer | Kreis von Tänzerinnen in Blütenröcken, ein Paar in der Mitte, Blumengirlande |
| `img/szenen/loge-buehne/zuckerfee.webp` | `01a28466-d792-7276-80bc-bd0dfb0951d2` | Tanz der Zuckerfee | die Zuckerfee allein, um sie schwebende Glöckchen |

Verworfen (90 Credits): erster Marsch (`01a28466-d645-75db-a327-8a945062be65`), ein Salon ohne Baum und ohne Kinder. Bekannte Schwäche: Die Girlande im Blumenwalzer hängt vor den Vorhängen statt dahinter. Kosten der Welle: 810 Credits.

## Schriftzug „Ende“ für die Schlusstafel (Welle 19, 17.12.2026)

| Datei | Artlist | Zu sehen | Bearbeitung |
|---|---|---|---|
| `img/ui/ende-schriftzug.webp` | `01a28551-3601-79a0-9a6f-ca65f22e1961` (Nano Banana 2, Text zu Bild, 1K, 16:9, 90 Credits, erster Versuch) | das Wort „Ende“ als handgemalter, geschwungener Schriftzug mit Schwung am E und langem Unterstrich aus dem letzten e, wie auf der Schlusstafel eines Stummfilms | cremeweiß (236, 226, 200) auf durchsichtigem Grund: Deckkraft aus der Helligkeit des schwarzgrundigen Originals, auf den Inhalt beschnitten (862×507), WebP Qualität 90 (14 KB) |

Ersetzt in der Tafel „Ende“ die Schrift des Geräts (Snell Roundhand gibt es nur auf Apple-Geräten), damit die Tafel überall gleich aussieht. Rahmen, Ranken, Korn und Flackern der Tafel bleiben in der Darstellung gezeichnet.

## Gegenstände für die Tasche (Welle 20, 17.12.2026)

Ein Blatt mit zehn Gegenständen vor Magenta: Artlist `01a285a9-39a2-7765-a0cb-dd0531ce4832` (Nano Banana 2, Bild-zu-Bild mit Blatt D der Instrumente `01a27615-41af-76a8-8ebd-45504d6f68be` als Stilvorlage, 2K, 16:9, 130 Credits, erster Versuch). Geschnitten und freigestellt mit `docs/medien-quellen/gegenstaende-blatt.py` (Deckkraft aus dem Abstand zu Magenta, Magentastich am Rand entfernt), längste Seite 360 Pixel, WebP Qualität 88, zusammen 212 KB.

| Datei | Zu sehen | Gedacht für die Gegenstände |
|---|---|---|
| `img/gegenstaende/notenblatt-halb.webp` | linke Hälfte eines Notenblatts, rechts abgerissen | `blatt_a`, `blatt_b` |
| `img/gegenstaende/notenstueck-a.webp` | dreieckiges Stück Notenpapier | `blatt2_a` bis `blatt8_a` |
| `img/gegenstaende/notenstueck-b.webp` | fast quadratisches Stück Notenpapier | `blatt2_b` bis `blatt8_b` |
| `img/gegenstaende/notenstueck-c.webp` | schmaler Streifen Notenpapier | `blatt2_c` bis `blatt6_c` |
| `img/gegenstaende/notenblatt.webp` | ganzes, aus Stücken zusammengesetztes Notenblatt mit feinen Rissen | `notenblatt`, `notenblatt2` bis `notenblatt8` |
| `img/gegenstaende/schluessel.webp` | kleiner Messingschlüssel, liegend: Griff links, Bart rechts unten (auf Wunsch des Auftraggebers um 90 Grad gedreht und gespiegelt, 360×157) | `schluessel` |
| `img/gegenstaende/stadtplan.webp` | gefalteter alter Stadtplan mit Fluss und Kanälen | `karte` |
| `img/gegenstaende/frachtbrief.webp` | vergilbtes Formular mit rotem Stempel und Unterschrift, ohne lesbare Wörter | `frachtbrief` |
| `img/gegenstaende/klangplaettchen.webp` | glänzendes Stahlplättchen mit zwei Löchern | `plaettchen` |
| `img/gegenstaende/requisiten.webp` | zwei Zuckerstangen aus Holz, drei Bonbons aus Papier | `requisiten` |

Die Noten auf den Blättern sind Zeichnung, keine lesbare Musik.

## Laufen: Mädchen in vier Richtungen, Pip von vorn neu (Welle 21, 18.12.2026)

SpriteCook nach der Aufladung durch den Auftraggeber (Guthaben 2 506 → 2 414, verbraucht 92). Je 8 Bilder nebeneinander, Höhe 640, WebP Qualität 88, auf den gemeinsamen Rand der acht Bilder beschnitten und auf die Höhe gebracht: `docs/medien-quellen/laufstreifen.py`. Auftrag jeweils ruhige, kleine Schritte, die Arme schwingen nur leicht. Vorlagen in `docs/medien-quellen/lauf-vorlagen/`.

| Datei | Quelle | Animation (Auftrag, Asset, Credits) | Bemerkung |
|---|---|---|---|
| `img/anim/spieler/maedchen-lauf-vorn.webp` | `maedchen-frontal.png` auf 620×1176 mit Rand (Asset `1732ffaf-d166-4314-9b97-e0def6a91933`) | `227ccf79-e3af-4465-852d-7a30bfa1121f`, Asset `53ef936e-f5ed-4ba4-a778-829307da6f37`, 20 | 8 × 240×640, genau auf die Kamera zu, kleine Schritte |
| `img/anim/spieler/maedchen-lauf-hinten.webp` | `img/spieler/maedchen-rueck.webp` doppelt so groß mit Rand (Asset `056fce14-0fd4-418e-99bf-d59055e4259c`) | `6bef546d-090b-43e5-b7ac-05eb71b4c0dc`, Asset `f37d9b35-9096-4758-b253-a4070440dca2`, 20 | 8 × 244×640; die Rückenansicht zeigt wie das Standbild zwei Zöpfe, Vorder- und Seitenansicht zeigen einen (Unstimmigkeit der Standbilder, nicht der Animation) |
| `img/anim/spieler/maedchen-lauf-rechts.webp`, `…-links.webp` | Seitenansicht erzeugt aus dem Standbild des Mädchens (Vorlage Asset `94f77ef8-a54a-4921-ad83-083a2ff5ffcc`): Asset `d75f37ca-3abc-480a-8f7a-ec0507b6b719` (12 Credits, gemini-nano-banana-2.1) | `c97dd345-33dc-47c4-b275-044b8cf3a3a4`, Asset `5ef447fd-eb4b-4412-ab96-c78bfb403a3b`, 20 | 8 × 296×640, klarer Schrittwechsel; „links“ ist die gespiegelte Fassung |
| `img/anim/fig/pip-lauf-vorn.webp` (ersetzt) | `pip-frontal.png`, streng von vorn (Asset `2d869c66-159b-4b87-a655-fe091476bf78`) | `e77ef9e4-afef-48e9-87db-c90b8d2d5c99`, Asset `4f7b7766-4f5e-44ba-8eb1-f4f822230e1d`, 20 | 8 × 424×640 (vorher 392), jetzt genau von vorn; die Schritte bleiben sehr klein (Trippeln) |

### Mädchen von hinten mit einem Zopf (Welle 22, 18.12.2026)

Die Rückenansicht zeigte zwei Zöpfe, Vorder- und Seitenansicht einen. Entscheidung des Auftraggebers vom 18.12.2026: angleichen.

| Datei | Quelle | Erzeugung, Credits | Anmerkung |
|---|---|---|---|
| `img/spieler/maedchen-rueck.webp` | Artlist, Nano Banana 2, Bild-zu-Bild aus der bisherigen Rückenansicht `01a28010-674e-74cf-adc8-9dc491c800e4` | `01a2883d-90dc-79b5-8c4b-7dd97eb5c1ae`, 90 | nur die Frisur geändert (ein Zopf in der Mitte, rotes Band); freigestellt vor Magenta, Höhe 496 auf 300×500 wie bisher |
| `img/anim/spieler/maedchen-lauf-hinten.webp` | das neue Standbild doppelt so groß mit Rand (SpriteCook-Asset `c283ee82-cb48-4413-88d9-a12e145f323a`) | `3ddbd598-939a-467c-a409-5f5a31794caa`, Asset `ed70cf3f-6ac6-4b93-8ec2-a03cee1519cb`, 20 | 8 × 244×640 wie bisher, geschnitten mit `docs/medien-quellen/laufstreifen.py` |

**Nachtrag am selben Tag:** Der Zopf der Rückenansicht war länger und breiter als in den Seitenansichten (Rückmeldung des Auftraggebers auf der Darsteller-Seite). Neu, wieder nur die Frisur geändert: kurzer, schmaler Zopf bis zu den Schulterblättern.

| Datei | Quelle | Erzeugung, Credits | Anmerkung |
|---|---|---|---|
| `img/spieler/maedchen-rueck.webp` | Artlist, Bild-zu-Bild aus `01a2883d-90dc-79b5-8c4b-7dd97eb5c1ae` | `01a2885e-3e6d-76a2-bafe-2e8b1b62df65`, 90 | ersetzt die Fassung mit langem Zopf |
| `img/anim/spieler/maedchen-lauf-hinten.webp` | SpriteCook-Asset `0948d6cf-fc63-435f-82bc-6a3a6e866bd9` | `1f19c96b-ffa7-44b8-be05-cb12abda75ed`, Asset `215b8762-aa9a-4912-bf4e-298c093f1a41`, 20 | 8 × 244×640 (aus 252 je Seite 4 Pixel Rand abgeschnitten, damit das Maß bleibt) |
| `img/anim/spieler/maedchen-rueck-ruhe.webp` | dasselbe Asset | `ae979ac2-afbe-475c-b70e-9f38ef8f2635`, Asset `9bd03f62-b941-45d5-a0e7-d912e9b3d470`, 20 | 8 × 384×640, Figur auf volle Höhe skaliert wie die übrigen Ruhefolgen |

**Zweiter Nachtrag:** Der Zopf war dem Auftraggeber immer noch zu lang (Maß: die Länge der früheren zwei Zöpfe). Neu: Zopf endet auf Höhe der Schalfransen. Standbild Artlist `01a28866-3624-7690-982b-10621569118e` (90 Credits, aus `01a2885e-…`), SpriteCook-Asset `5d419c42-4d40-499a-b31a-1ff0f484ee3b`, Laufen `490b4884-d665-4553-9103-a36513f3585f` und Ruhe `2c4f411a-03a9-4190-b9d1-ba2653a13b00` (je 20 Credits); Formate wie zuvor. Die drei Dateien oben sind damit ersetzt.

### Figurenblatt Mädchen (gilt für jedes neue Bild; festgelegt am 18.12.2026 nach Rückmeldung des Auftraggebers)

- **Zopf (berichtigt am 18.12.2026):** ein einziger, schmaler geflochtener Zopf. Er setzt im Nacken an und hängt gerade in der MITTE des Rückens herab, nicht über eine Schulter gelegt. Begründung des Auftraggebers: „Kein Zopf bleibt so seitlich, wenn man sich bewegt.“ Von der Seite (rechts wie links) sieht man ihn deshalb hinter dem Kopf am Rücken hängen; in der Bewegung darf er leicht mitschwingen, bleibt aber am Rücken. Kleines rotes Haarband kurz vor der Spitze. (Die frühere Festlegung „über ihre rechte Schulter“ ist damit ersetzt.)
- **Länge:** nie länger als der Schal, nur etwas kürzer: Die Spitze endet sichtbar über dem unteren Ende der Schalfransen (etwa ein Zehntel der Schallänge darüber). **Maß (seit Welle 24, 18.12.2026): Spitze bei 37 % der Figurhöhe, erlaubt 36 bis 38 %**; Figurhöhe = Höhe des Kastens der Figur (`getbbox` der Deckung), Spitze = unterstes Haar der Quaste unter dem roten Band, von oben gemessen. Das Maß gilt für jedes Bild und jedes Einzelbild der Bildfolgen und wird mit `docs/medien-quellen/zopf_messen.py` geprüft (Messblatt). Ein Standbild wird nicht neu erzeugt, sondern mit `docs/medien-quellen/zopf_verlaengern.py` verlängert oder gekürzt.
- **Kleidung:** dunkelgrüner Mantel mit Riegel im Rücken, roter Schal (das lange Ende hängt hinten links im Bild), cremefarbene Strümpfe, dunkle Stiefel. Umhängetasche an ihrer LINKEN Hüfte, Riemen über die rechte Schulter.
- **Hände:** Sie greift mit der rechten Hand.
- **Lauf nach links:** behoben am 18.12.2026 (Welle 23): eigene Ansicht von links, Tasche vorn an der linken Hüfte, Zopf am Rücken.
- **Offene Abweichung:** Im Porträt und im Standbild von vorn (`maedchen-portrait.webp`, `maedchen.webp`, vom Auftraggeber freigegeben, unverändert) hängt der Zopf seitlich neben dem Hals nach vorn. Weil der Kopf dort gedreht ist, ist das mit einem Zopf, der am Rücken in der Mitte hängt, vereinbar, wenn man ihn als über die Schulter nach vorn gefallen liest; im Lauf nach vorn (`maedchen-lauf-vorn.webp`) ist er nicht zu sehen.
- Vor dem Vorzeigen jedes neue Bild auf `docs/darsteller.html` gegen Porträt, Standbild von vorn und die Seitenansicht prüfen.

**Dritter Nachtrag (18.12.2026), Rückenansicht nach dem Figurenblatt:** Standbild Artlist `01a288f3-b608-7779-9c02-1b3fabeae119` (zwei Fassungen, 180 Credits; Bild 0: Zopf seitlich) und daraus `01a288f4-92dc-7079-9aa7-b71db7041433` (90 Credits, Zopf gekürzt); SpriteCook-Asset `7a01b61c-93d8-470c-a4f9-e269064215f4`, Laufen `08c3ad13-da8d-4542-885f-ec20f28afc7f`, Ruhe `0ac55c01-b6ce-4716-83c1-1ed40bd04d9e` (je 20 Credits). Ersetzt `img/spieler/maedchen-rueck.webp`, `img/anim/spieler/maedchen-lauf-hinten.webp` (8 × 244×640) und `img/anim/spieler/maedchen-rueck-ruhe.webp` (8 × 384×640).

**Vierter Nachtrag (18.12.2026), Zopf wieder in der Mitte (Anweisung des Auftraggebers):** siehe Welle 23. Die Fassung „Zopf seitlich“ ist ersetzt.

Noch offen bei SpriteCook: Drehorgelspieler kurbelt, Plakatecke sauberer.

## Standbilder und Läufe von links, Rückenansicht mit mittigem Zopf (Welle 23, 18.12.2026)

Bisher war der Lauf nach links das Spiegelbild des Laufs nach rechts (Tasche und Zopf auf der falschen Seite). Jetzt gibt es je Figur ein Standbild von links und einen eigenen Lauf nach links, die Tasche ist vorn auf der uns zugewandten, linken Hüfte zu sehen. Zugleich änderte der Auftraggeber den Sitz des Zopfs (Mitte des Rückens, siehe Figurenblatt); daraufhin wurde auch die Rückenansicht des Mädchens erneuert. Freistellen und Vorlagen: `docs/medien-quellen/freistellen.py` (Magenta-Maß `min(R,B)−G`, Deckung `clip((110−m)/60,0,1)`, 300×500 mit Figur 496 hoch; SpriteCook-Vorlage doppelt so groß, auf mindestens 1:2 verbreitert, weil der Dienst schmalere Quellen ablehnt). Läufe: `docs/medien-quellen/laufstreifen.py`, neu mit `--breite N` und `--oben N`.

**Artlist (Nano Banana 2, Bild-zu-Bild, Vorlage die gespiegelte Seitenansicht auf Magenta; Assets `3f47e2e9-7b45-4d74-b3a4-50808ffd5381` Mädchen, `52e7d473-e2fb-4e8d-b85d-dd3d9f434c54` Junge):**

| Schritt | Erzeugung | Credits | Befund |
|---|---|---|---|
| Mädchen 1 | `01a288f8-5cb3-7c5b-86bc-51e2c278ed43` | 130 | Seite stimmt; Tasche etwa doppelt so groß, Band am Hinterkopf, Hand hält die Tasche: verworfen |
| Junge 1 | `01a288f8-5cb2-77da-9b39-08eece0c9d2f` | 130 | Tasche zu groß, Hand hält sie: verworfen |
| Mädchen 2 (Tasche kleiner, Band weg) | `01a288fa-39a9-742e-aaba-599520f752c6` | 130 | Haar nun lang und offen: verworfen |
| Junge 2 (Tasche kleiner) | `01a288fa-39a9-7dd0-ba10-f34fe4311f80` | 130 | Tasche noch etwas zu groß |
| Mädchen 3 (Haar zurückgenommen, Tasche kleiner) | `01a288fb-a61a-70e5-a486-d8359d18f706` | 130 | gut, aber ohne Zopf (Zopf-Regel inzwischen geändert) |
| Junge 3 (Tasche 30 Prozent kleiner) | `01a288fb-a61e-7f5e-a345-8c33d3e8b8c6` | 130 | **übernommen** als `img/spieler/junge-links.webp` |
| Mädchen 4 (Tasche kleiner) | `01a288fc-fe9a-773a-92bc-e775f025b1d2` | 130 | Tasche kaum kleiner |
| Mädchen 5 (Zopf mittig am Rücken) | `01a288fd-7782-7358-b9d2-49e60c478dde` | 130 | Zopf zu lang (Spitze unter den Fransen) |
| Mädchen 6 (Zopf um ein Drittel kürzer) | `01a288fe-3eb6-7300-be13-432eab99bb88` | 130 | **übernommen** als `img/spieler/maedchen-links.webp`; Zopfspitze etwa 15 Pixel (von 496) über dem Fransenende |
| Rücken 1 (aus `01a28866-…`, Zopf kürzen) | `01a288fd-7786-7a38-92e2-3533cbd386df` | 90 | Zopf länger statt kürzer, verworfen |
| Rücken 2 (Zopf 40 Prozent kürzer) | `01a288fe-3ec0-7dca-9f32-74c844c1d6c9` | 90 | **übernommen** als `img/spieler/maedchen-rueck.webp`; Spitze endet etwa 5 Prozent der Schallänge über dem Fransenende (verlangt war ein Zehntel; knapp) |

Summe Artlist: 1 350 Credits (davon 260 im ersten Versuch vor der Weiterbearbeitung). Befund Tasche: Im Standbild von links ist sie noch rund ein Viertel höher als in den Rückenansichten (beim Mädchen etwa 15 Prozent der Figurhöhe gegenüber etwa 11 Prozent), weil man ihre Breitseite sieht; der Junge liegt knapp unter einem Fünftel Abweichung.

**SpriteCook (je 20 Credits, `pixel:false`, 8 Bilder, Spritesheet, ohne Auftragsverbesserung):**

| Datei | Quelle (Asset) | Animation, Asset | Maß, Befund |
|---|---|---|---|
| `img/anim/spieler/maedchen-lauf-links.webp` | `maedchen-seite-links.png` (`06ecbfc1-fd80-4bd0-b7c1-be8f2530674c`; ein erster Upload `583a1e6d-…` wurde als zu schmal abgelehnt, keine Credits) | `8146e60c-0a4b-4afb-af60-ecf8d376af07`, Asset `ea5f8b17-3b81-40c2-9b05-4353f5534306` | 8 × 296×640 (Inhalt 268 breit, durchsichtig ergänzt); Zopf bleibt am Rücken, Länge gleich; größte Fußspreizung 257 gegenüber 262 beim Lauf nach rechts (−2 Prozent); Figur etwa 630 statt 640 hoch |
| `img/anim/spieler/junge-lauf-links.webp` | `junge-seite-links.png` (`140eb5c5-4e35-4b92-bd67-9be55408b0e2`) | `adcd2839-ca76-400f-a448-bd7c3e6d6c85`, Asset `52b9aed6-8d55-4dfc-895d-99026a5e90e9` | 8 × 272×640; Spreizung 236 gegenüber 248 (−5 Prozent); Figur etwa 626 hoch |
| `img/anim/spieler/maedchen-lauf-hinten.webp` | `maedchen-rueck-vorlage.png` (`7f036682-4b82-4117-9bef-f186ab84d219`) | `f2250b87-53c7-41b4-93a3-787fbd4b881d`, Asset `be667c62-24e2-4662-83c6-d58cfaa5840e` | 8 × 244×640 (4 Pixel Rand abgeschnitten); Zopf in allen Bildern mittig, kürzer als der Schal, in einzelnen Bildern leicht nach links geschwungen |
| `img/anim/spieler/maedchen-rueck-ruhe.webp` | dasselbe Asset | `0fdb1519-14d1-4d3d-8806-7e3f9c04d16e`, Asset `15e831a1-db10-48f4-9e92-09d4a53fd6d9` | 8 × 384×640, Figur 638 hoch, Füße unten, mittig; Zopf bleibt am Rücken |

Verbrauch SpriteCook: 80 Credits (Guthaben danach 2 096). Zwei erste Aufträge mit zu schmaler Quelle (Seitenverhältnis über 1:2) wurden abgelehnt und kosteten nichts.

### Junge, Figurenblatt (ergänzt am 18.12.2026)
Blondes, zerzaustes Haar; dunkelgrüner Mantel mit Knöpfen und Aufschlägen, roter Schal mit Fransen, dunkle Hose, braune Stiefel. Umhängetasche an der LINKEN Hüfte (Riemen über die rechte Schulter), von links gesehen vorn; die rechte Hand hängt frei neben der Tasche, in den Bildern von vorn und von der Seite greift sie die Tasche nicht. Standbild von links: `img/spieler/junge-links.webp`, Lauf `img/anim/spieler/junge-lauf-links.webp`.

Ungeprüft: Anzeige im Spiel (Ausrichtung der Füße gegenüber der Fußlinie des Laufs nach rechts), und ob der Auftraggeber die Tasche von links noch etwas kleiner will.

## Welle 24: Zopf auf 37 % (18.12.2026)

Der Zopf des Mädchens war in den Ansichten verschieden lang (viermal durch Neuerzeugen nicht behoben). Neu gilt ein gemessenes Maß (Figurenblatt oben: Spitze bei 37 % der Figurhöhe, erlaubt 36 bis 38 %). Standbilder und Vorlagen wurden **mit Bildbearbeitung per Skript geändert, nicht neu erzeugt**: Die Zopfspitze (Band und Quaste) bleibt Pixel für Pixel, sie wird nur verschoben, und die Lücke füllt ein Flechtglied des Zopfs selbst. Die Bildfolgen wurden mit den berichtigten Vorlagen bei SpriteCook neu erzeugt.

**Skripte** (`docs/medien-quellen/`): `zopf_verlaengern.py` (Verlängern und, mit negativem n, Kürzen; Aufruf mit Datei, Lage der Spitze, n; Vorbild `zopf_kuerzen.py`), `zopf_vorlage_vorn.py` (setzt den Zopf des Standbilds in die Vorlage von vorn, weil dort der Zopf hinter dem Schal verschwindet), `zopf_messen.py` (Messblatt aller Ansichten, bei Bildfolgen erstes Bild und Bild mit der tiefsten Spitze; `--spitzen "Ansicht" datei.jpg` ergibt ein Blatt zum Ablesen von Hand). Die Spitze findet das Programm am Zopf, der mit dem Kopfhaar zusammenhängt, oder in einem engen Fenster; wo Riemen oder Mantelkanten an die Spitze stoßen, ist sie von Hand am Spitzenblatt abgelesen (Tabelle `HAND`, Genauigkeit etwa ±0,5 Punkte; in der Ausgabe mit „h“).

**Standbilder und Vorlagen (mit Skript, keine Credits):**

| Datei | Spitze vorher | Spitze nachher | Änderung |
|---|---|---|---|
| `img/spieler/maedchen.webp` (von vorn) | 32,8 % | 36,8 % | 20 Pixel (von 494) verlängert, Flechtglied 10 Pixel zweimal wiederholt, Neigung des Zopfs fortgesetzt |
| `img/spieler/maedchen-links.webp` | 39,1 % (außerhalb des Maßes) | 36,9 % | 11 Pixel Zopf über dem Band entfernt (Hals an Hals geschnitten), Spitze nach oben gesetzt |
| `img/spieler/maedchen-rueck.webp` | 36,7 % | 36,7 % | unverändert (nur nachgemessen) |
| `docs/medien-quellen/lauf-vorlagen/maedchen-seite.png` (Vorlage Laufen nach rechts) | 34,7 % | 37,0 % | 31 Pixel (von 1344) gekürzte Wiederholung des Glieds über dem Band, auf 31 Zeilen gestaucht (Hals trifft Hals) |
| `…/maedchen-frontal.png` (Vorlage Laufen von vorn) | Zopf hinter dem Schal verschwunden, nicht messbar | 36,8 % | Zopf des Standbilds unverändert ausgeschnitten, auf die Größe der Vorlage gebracht (2,33fach) und vor Schal und Schulter gesetzt (`zopf_vorlage_vorn.py`) |
| `…/maedchen-seite-links.png`, `…/maedchen-rueck-vorlage.png`, `…/maedchen-ruhe-vorn-vorlage.png` | | | neu aus den berichtigten Standbildern: doppelt so groß, Rand 80 oben und unten, seitlich bis 1:2 und breiter; die Rückenvorlage hatte noch den langen Zopf der Zeit vor dem Kürzen (deshalb waren Lauf und Ruhe von hinten bei etwa 40 bis 41 %) |

**Bildfolgen (SpriteCook, je 20 Credits, `pixel:false`, 8 Bilder, Spritesheet, ohne Auftragsverbesserung, geschnitten mit `laufstreifen.py`, Ruhe `--oben 1 --breite 384`, Läufe `--breite` 240, 244, 296):** Aufträge mit dem Zusatz, dass der Zopf Länge, Breite und Lage behält. Für die Ruhe galt neu (Wunsch des Auftraggebers): so wenig Bewegung wie möglich, nur Atmen, ein Lidschlag (von hinten keiner), minimales Zittern der Haare.

| Datei | Vorlage (Asset) | Auftrag, Asset der Folge | Spitze vorher (Bild 1 bis 8) | Spitze nachher (kleinster bis größter Wert) |
|---|---|---|---|---|
| `img/anim/spieler/maedchen-ruhe.webp` | `maedchen-ruhe-vorn-vorlage.png` (`6895b8b7-e819-4d49-8ffd-e1dbed46ab09`) | `3939b73b-9093-4fd5-a22b-f01c4ea79d04`, `d28850a7-30e2-4f6c-bada-0f0055178abe` | 32,3 bis 34,7 % | 36,0 bis 37,4 % |
| `…/maedchen-lauf-vorn.webp` | `maedchen-frontal.png` auf 620×1176 (`b3ee9602-a09c-456b-aba8-7f34455e2c09`) | `30932247-7734-4b06-a9e2-eba32a5a2d9f`, `efcc84b7-b62f-4e57-98f1-0de3384db67d` | 22,4 bis 27,0 % | 35,5 bis 37,2 % |
| `…/maedchen-lauf-rechts.webp` | `maedchen-seite.png` (`c00e5b39-69de-4d2e-8f61-9de3e6a69ae5`) | `57110390-1121-466b-ab21-7b53661bb4bb`, `58cd984d-0051-4bae-80f8-5d8bd849aecc` | 34,4 bis 35,1 % | 36,1 bis 37,4 % |
| `…/maedchen-lauf-links.webp` | `maedchen-seite-links.png` (`e8c172c9-4f94-4368-9bc2-ac9c0ffa4624`) | `348d7bb6-2cdd-4b34-8e49-86ab86f4852a`, `26ca8a5c-d3e2-4ba6-9e28-7e77bbef54b0` | etwa 37 bis 40 % (von Hand) | 36,8 bis 37,5 % (von Hand) |
| `…/maedchen-lauf-hinten.webp` | `maedchen-rueck-vorlage.png` (`56b03e00-a9a2-437b-a963-3ee6a21e1098`) | `4dc7c3d0-2202-42bf-987b-e8e6b3810bc2`, `84af7014-f599-4553-9577-e23299d80fa1` | etwa 40 bis 41 % | 35,8 bis 37,0 % (von Hand) |
| `…/maedchen-rueck-ruhe.webp` | dieselbe Vorlage | `318b437f-0484-4d1e-9212-cd6c2b9e136d`, `47c7fe0a-8829-4db1-8164-16dba939f1f1` | etwa 40 bis 41 % | 35,7 bis 36,7 % (von Hand) |

Verbrauch SpriteCook: 160 Credits (8 Aufträge; Obergrenze des Auftrags 160). Zwei Aufträge (Läufe und Ruhe von hinten) mussten wiederholt werden, weil die erste Rückenvorlage noch den alten, längeren Zopf trug (erste Aufträge `cc549799-6d66-43a1-9680-0ec4038cf236` und `83376126-ca3c-4dd2-908b-a3fa27b4ce10`, verworfen: 40 Credits); der Lauf nach links musste neu, weil das Standbild von links bei 39,1 % lag. Guthaben danach 1 896.

**Befund und Grenzen:** In den Läufen von vorn und rechts liegt jetzt in jedem Bild die Spitze zwischen 35,5 und 37,4 %. Der Zopf schwingt in den Bildfolgen weiter etwas mit (kürzer, nie länger als der Schal). In der Ruhe von vorn bewegt sich der Zopf mehr, als der Auftraggeber wollte (er schwingt in einzelnen Bildern nach außen); eine zweite Fassung war im Rahmen der Credits nicht mehr möglich. Der Zopf in der Vorlage von vorn liegt vor dem Schal, nicht dahinter. Messblätter und Vergrößerungen dieses Auftrags: Arbeitsordner der Sitzung (`scratchpad/zopf37/`), nicht im Repository.

## Welle 25: Medienpaket Grischa, Kurbelbild, Buchhändler (18.12.2026)

Auftrag des Auftraggebers, alles neu, nichts Vorhandenes überschrieben. Artlist (Nano Banana 2, Bild-zu-Bild, immer das vorhandene Bild als Vorlage; Figuren 2:3, 1K, auf Magenta), SpriteCook (`animate_game_art`, `pixel:false`, ohne Auftragsverbesserung, Spritesheet). Kein Text im Bild; die kyrillischen Schilder des Marktbilds blieben unberührt. Neue Skripte (`docs/medien-quellen/`): `freistellen_fig.py` (Freistellen wie `freistellen.py`, aber beschnitten auf Höhe 620 wie `img/fig/*.webp`, dazu die Vorlage für SpriteCook), `kurbel_schnitt.py` (Kurbelarm), `medienpaket/markt_setzen.py` (Marktbild), `laufstreifen.py` neu mit `--bilder N` (Folgen mit 16 Bildern). Vorlagen und Rohbilder: `docs/medien-quellen/medienpaket/`.

### 1. Marktbild ohne den gemalten Mann (`img/szenen/markt-ohne-spieler.jpg`)
Erzeugung `01a2899b-4883-758a-9036-71934ffb418f` (130 Credits, 2K, Vorlage `img/szenen/markt.jpg`): Mann entfernt, an der linken Seite der Orgel eine Handkurbel aus Holz und Messing. Die Erzeugung hat das ganze Bild neu gemalt (Gebäude, Wegweiser, Nussknacker um 1 bis 3 Pixel verschoben, im Mittel 23 Stufen Abweichung): **nicht übernommen**. Übernommen ist nur der Bereich von Mann und Kurbel (Rechteck 346,358 bis 452,606 und Rechteck 425,426 bis 500,500, weiche Maske 5 Pixel, Verschiebung der Erzeugung um 2 Pixel ausgeglichen), der Rest ist `markt.jpg` (außerhalb der Maske mittlere Abweichung 1,3 Stufen durch die neue JPEG-Kompression, 22 Pixel über 12 Stufen, größte 20). 1280×714, JPEG Qualität 88 progressiv, 262 KB (Vorlage 268 KB). Rohbild `medienpaket/markt-ohne-spieler-roh.jpg`, Maske `markt-maske.png`.
Lage der Kurbel (Bildpixel 1280×714): Kasten x 434 bis 483, y 436 bis 476 (33,9 bis 37,7 % der Breite, 61,1 bis 66,7 % der Höhe); Achse (Nabe) bei 479/444 (37,4 % / 62,2 %); Griff (Mitte) bei 452/471 (35,3 % / 66,0 %). Die Kurbel ist ins Bild gemalt und steht still. Die frühere Orgelkurbel (kleine dunkle Kurbel auf der Seitenwand) ist durch die neue ersetzt.

### 2. Grischa (Vorlage `img/fig/drehorgel.webp`, Erzeugung `01a2838b-0ddc-7d4a-9bf3-41281a56dd41`)
| Datei | Herkunft | Maß, Befund |
|---|---|---|
| `img/fig/grischa-seite.webp` | Artlist `01a2899e-0d1c-7dc3-82b3-32d02f5e8ab5` (90 Credits): Dreiviertelprofil nach rechts, beide Hände frei vor der Brust. Vorlage für SpriteCook: Asset `a8119d2f-8faa-4df4-90ca-3fc1550d245b` | 260×620; gleicher Mann (Mütze, Schal, Flicken, fingerlose Handschuhe), Hände je fünf Finger |
| `img/anim/fig/grischa-waermen.webp` | SpriteCook `61c2141b-872b-47f8-bd4f-32fdb7305dce`, Asset `c89830fd-2eba-4313-95e9-f9cb83da26d3` (20) | **16 Bilder** × 352×640 (Zeile aus 16 nebeneinander, 5632×640): Reiben (1 bis 8), Hände zum Mund, Hauchen (9 bis 13), senken (14 bis 16). Füße und Körper ruhig. Bild 16 gleicht Bild 1 nicht ganz (Hände etwas näher beieinander), kleiner Sprung in der Schleife |
| `img/anim/fig/grischa-kurbeln.webp` | Standbild mit vorgestrecktem Arm und lockerer Faust, ohne Kurbel: Artlist `01a289a2-959e-7f14-b801-3f358d06056b` (90), Vorlage `medienpaket/grischa-kurbel-vorlage.png`, Asset `63a8842c-b3ad-445a-893a-dc21c169118d`; Folge `fc9c76d0-bbdd-43e2-a9f8-59ea94c36297`, Asset `a64b913b-03ee-49ee-aa12-dbe0c6bef6eb` (20) | **16 Bilder** × 352×640. Ohne Kurbel gezeichnet. Die Faust bewegt sich von Bild 1 (Höhe y 275 von 640) nach oben (Bild 6: y 196), dann nach unten (Bilder 9 bis 13: y 309 bis 316), zurück nach Bild 1; waagerecht nur etwa 25 Pixel. Von der Seite gesehen ist ein Kreis in der Ebene der Orgelwand ohnehin ein hohes Oval, so liest sich die Bewegung als Kurbeln, aber es ist kein gleichmäßiger Kreis: der Aufstieg dauert 5 Bilder, der Abstieg samt tiefer Haltung 6; der Arm hebt sich höher als bis zur Hüfte (bis etwa Brusthöhe). Das Gesicht bleibt ruhig. Bild 16 schließt an Bild 1 an |

Verworfen: Kurbeln aus dem Wärmen-Standbild (`d55be5dc-9bd0-4711-b2d0-3406af3a825b`, die Hände reiben nur) und eine erste Folge aus der Kurbel-Vorlage (`5a2a0b23-6cc4-401d-b77a-dea607a1b784`, nur ein Hin und Her der Faust um 20 Pixel), je 20 Credits. Eine Fassung mit Kurbel in der Hand wurde nicht gebraucht und nicht erzeugt.

### 3. Taktspiel „Kurbeln im Takt“
| Datei | Herkunft | Maß, Befund |
|---|---|---|
| `img/szenen/drehorgel-nah.jpg` | Artlist `01a289a0-87e8-7a67-b15c-1e3b4add74b7` (130, 2K, Vorlage `markt.jpg`); Rohbild `medienpaket/drehorgel-nah-roh.jpg` | 1280×714, JPEG Qualität 88, 178 KB. Seitenwand der Orgel in der Mitte (Holzrahmen, Messingecken, Ranken in den Ecken), in der Mitte eine runde Messingnabe ohne Arm, rundherum ein glatter, ruhiger Kreis (Durchmesser etwa 600 Pixel = 84 % der Höhe, hinter dem eine geschnitzte Kreislinie liegt), am Rand unscharf der Markt mit Lichtern und Schnee. **Nabe: Mitte bei 639/357 Pixeln (49,9 % / 50,0 %), äußerer Durchmesser etwa 110 Pixel.** Keine Figuren, kein Text |
| `img/gegenstaende/kurbel.webp` | Artlist `01a289a3-17fc-708f-9b04-aff2c4b001ab` (90, 1:4, Magenta, Vorlage das Nahbild), Rohbild `medienpaket/kurbel-roh.png`; freigestellt und der lange Schaft herausgenommen (Überblendung) mit `kurbel_schnitt.py`, Größe auf die Nabe abgestimmt | 312×771, **doppelte Größe** (Scheibe 224 Pixel, im Spiel auf 50 % skalieren, dann passt die Scheibe auf die Nabe). Senkrecht nach oben. **Drehpunkt (Mitte der Scheibe): 136,5/660,9 Pixel im Bild (43,8 % / 85,7 %).** Arm samt Griff bei 50 %: 330 Pixel vom Drehpunkt bis zur Griffspitze, das reicht bis an den Rand des freien Kreises; für kürzere Wirkung im Spiel verkleinern (die Scheibe wird dann kleiner als die gemalte Nabe) |

### 4. Buchhändler (Vorlage `img/fig/buch.webp`, Erzeugung `01a2751a-9072-76ce-a339-a3ab60a04efb`)
| Datei | Herkunft | Maß, Befund |
|---|---|---|
| `img/fig/buch-seite.webp` | Artlist `01a2899e-275b-78f3-83fd-52e983b60024` (90): gehend nach rechts, reine Seitenansicht, Hände leer, wie die Seitenansichten der Kinder mitten im Schritt | 254×620, gleicher Mann (weißes Haar, Bart, Brille, Weste, grüne Schürze) |
| `img/fig/buch-rueck.webp` | Artlist `01a289a0-2f86-74f7-afca-355f13779a9e` (90): von hinten, Arme hängend; eine schwarze Bodenlinie der Erzeugung wurde vor dem Freistellen übermalt (`medienpaket`, Zeilen 1216 bis 1218) | 224×620; Kopf leicht zur Seite gedreht (Brillenbügel sichtbar); Schürzenband als Schleife im Rücken |
| `img/fig/buch-seite-steht.webp` | Artlist `01a289b6-9bba-7c7d-94a6-68fca81e3e3b` (90): stehend, Füße beieinander, Arme hängend (Quelle für „greift ein Buch“) | 193×620, Dreiviertelprofil nach rechts, nicht ganz reine Seite |
| `img/fig/buch-mit-buch.webp` | Artlist `01a289b6-a313-7a2a-bbee-72f93ac4359f` (90): von vorn, ein **geschlossenes** braunes Buch ohne Aufschrift in beiden Händen vor der Brust | 219×620 |
| `img/anim/fig/buch-lauf-rechts.webp` | SpriteCook `66af8cf2-0f93-44b0-adfc-c96a6e49ad5b`, Asset `ee4c4e66-d573-4710-8090-a24ec4799769` (20), Quelle Asset `3d1ac18b-4ff9-4ff2-9ce4-f63bfbe22b71` | 8 × 288×640, gemächlicher Schritt, Arme schwingen leicht; die Schleife schließt (Bild 8 geht in 1 über) |
| `img/anim/fig/buch-lauf-hinten.webp` | `99ea9570-baa3-433c-addf-2a54aa431f7e`, Asset `be3bf136-6958-4137-8d44-4a0a8d1b7a2f` (20), Quelle `cd4f3358-d9ac-4a00-92f3-3cea84ac90c0` | 8 × 240×640, geht vom Betrachter weg, wird nicht kleiner |
| `img/anim/fig/buch-lauf-vorn.webp` | `efbfdc37-3902-4326-a5a4-8383291796b0`, Asset `faac4c0b-4ce6-4c73-b5b9-afda8899ac91` (20), Quelle: `buch.webp` doppelt so groß mit Rand (`medienpaket/buch-vorn-vorlage.png`, Asset `de1d1790-9c82-4eea-ae2b-15d00ad7ac7f`) | 8 × 268×640; er trägt das aufgeschlagene Buch aus `buch.webp` weiter in beiden Händen (der bekannte Mangel „Buch aufgeschlagen“ bleibt); Dreiviertelansicht, nicht streng von vorn; Bild 1 steht, Bild 8 mitten im Schritt (kleiner Sprung in der Schleife) |
| `img/anim/fig/buch-greift.webp` | `7df0e15c-a9b3-48a5-943e-b091e1cfab2e`, Asset `985c9a63-047f-42d7-9c03-b38f7d456248` (20), Quelle `buch-seite-steht` auf 1000×1152 verbreitert (`medienpaket/buch-steht-vorlage-breit.png`, Asset `8b443b31-5456-4f92-994f-6ae8a7b08843`) | **16 Bilder** × 320×640, keine Schleife. Bilder 1 bis 8: leere Hand hebt sich vor und hinauf, Bild 9: das Buch ist in der Hand auf Kopfhöhe (es erscheint von einem Bild zum anderen, das Regal ist nicht gemalt, das Spiel zeigt es), 10 bis 12 senken, 13 bis 16 hält er das geschlossene Buch vor der Brust, Bild 16 = Endpose |

Verworfen: zwei Fassungen von „greift ein Buch“ (`5f099849-e7bb-4130-8fc4-f9f2f99f7053`: der Arm wurde am Bildrand abgeschnitten, weil die Quelle zu schmal war; `18b77a71-c73a-4a87-99e3-c95f79148218`: das Buch erscheint in Bild 3 an der Hüfte aus dem Nichts), je 20 Credits.

### Verbrauch und Stand
Artlist 890 Credits (Markt 130, Nahbild 130, Kurbel 90, Grischa Seite 90, Grischa Kurbelstellung 90, Buchhändler vier Standbilder 360; eine Anfrage brach mit ECONNRESET ab und wurde nicht berechnet), SpriteCook 200 Credits (zehn Aufträge, davon vier verworfen). **Hinweis zu `tools/uebersichten.js`:** Die Übersicht `docs/darsteller.html` rechnet fest mit 8 Bildern je Streifen (`BILDER=8`); die drei Folgen mit 16 Bildern (`grischa-waermen`, `grischa-kurbeln`, `buch-greift`) erscheinen dort falsch beschnitten (gemeinsame Datei, Wunsch an die Integration: Bildzahl aus Breite ÷ Bildbreite ermitteln oder je Datei angeben). Nicht geprüft: die Bewegungen im Spiel selbst (nur Kontaktbögen der Einzelbilder), der Lauf der Schleifen, die Wirkung bei Anzeigegröße.

## Welle 26: Grischa mit Drehorgel aus einem Guss (18.12.2026, Folgeauftrag)

Befund des Auftraggebers: „Grischa kurbelt“ neben der fest gemalten, stehenden Kurbel des Marktbilds geht nicht (die Faust winkt neben der Kurbel). Neu: Grischa und Orgel werden zusammen als ein Bild erzeugt und zusammen animiert. Kurswechsel während der Arbeit: kein Video bei Artlist, die Bewegung kommt von SpriteCook (`animate_game_art`, Modell `frame-engine-v1.1`, detailliert, `pixel:false`, ohne Auftragsverbesserung, Spritesheet; 24 Bilder je Auftrag gehen, 20 Credits). Ein Artlist-Video war da schon gestartet und ist nur als Vergleich abgelegt.

**Quellbilder (Artlist, Nano Banana 2, 2K, 16:9, Magenta-Grund, je 130 Credits):**
- `01a28a19-d6c7-76b2-93c9-884287341d9b` „Grischa neben seiner Drehorgel“: Vorlagen die Grischa-Seitenansicht (`01a2899e-0d1c-7dc3-82b3-32d02f5e8ab5`) und ein vierfach vergrößerter Ausschnitt der Orgel aus `markt-ohne-spieler.jpg` (Upload `c8b8899e-06e6-4372-a1c8-2fe304e05240`). Ein Anlauf. Beide ganz im Bild, Orgel etwa 90 % so hoch wie er (am Marktbild gemessen: Mann 195 bis 225 Pixel, Orgel 200), Kurbel an seiner Seite in Ruhe (Arm hängt, Griff zeigt zu ihm), Hände frei. Magenta trennt sauber (Orgel braun, gold, grün, rot; er braun, oliv). Roh: `medienpaket/grischa-orgel-steht-roh.jpg`.
- `01a28a1e-6e72-7def-9ac3-3cc552c266be` „Hand am Griff“, Bild-zu-Bild aus dem ersten (alles gleich, nur die nähere Hand um den Griff; Füße, Orgel und Kasten sind Pixel für Pixel gleich). Roh: `medienpaket/grischa-orgel-griff-roh.jpg`.
- Orgel und Grischa sehen anders aus als die ins Marktbild gemalten (dort anderer Mantel, einfarbiger Schal, kleine dunkle Kurbel; in `markt-spielt.jpg` und `markt-schaut.jpg` dasselbe). Genommen ist deshalb die Fassung, die zur Figur `drehorgel.webp` und zu „Hände wärmen“ passt (Schiebermütze, gestreifter Schal, geflickter Mantel). Die Orgel stimmt in Form, Fenster mit Pfeifen, Girlande mit roter Schleife und Rädern, hat aber eine auffälligere Messingkurbel mit langem Holzgriff.

**Ablage:**
| Datei | Inhalt | Maß |
|---|---|---|
| `img/fig/grischa-orgel.webp` | Paar freigestellt (`medienpaket/paar_schnitt.py`, Magenta-Verfahren von `freistellen.py`), Ruhe | 905×620 (Mann 620 hoch), 128 KB |
| `img/gegenstaende/drehorgel.webp` | Orgel allein, im selben Maßstab, ohne Grischa | 602×567, 85 KB; Kasten im Rohbild 1270,193 bis 2630,1474 |
| `img/anim/fig/grischa-orgel-dreht.webp` | **12 Bilder** = eine Umdrehung, Schleife | 12 × 590×400 (7080×400), 578 KB |
| `img/anim/fig/grischa-orgel-greift.webp` | **10 Bilder**, Ruhe bis Hand am Griff | 10 × 590×400, 481 KB |
| `img/anim/fig/grischa-orgel-laesst-los.webp` | **12 Bilder**, Hand am Griff bis Ruhe | 12 × 590×400, 575 KB |
| `docs/medien-quellen/medienpaket/grischa-orgel-kling-vergleich.mp4` | Vergleich: Artlist-Video, Kling 3.0, 10 s, 720p, ohne Ton, Start- und Endbild gleich, 800 Credits (`01a28a1b-814d-73fe-b121-d79c32050c1f`), 1284×716 | 7,5 MB, nicht für das Spiel |
| `docs/medien-quellen/medienpaket/grischa-probe.html` | Probeseite (siehe unten) | |

Alle drei Streifen sind auf denselben Kasten zugeschnitten (590×400, Vereinigung der Deckung aller Bilder), Mann und Orgel stehen in jedem Bild an derselben Stelle (Schwerpunkt der Füße schwankt um höchstens 1 Pixel, der der Räder um 0,4 Pixel). Aufträge (je 20 Credits): dreht `251151f5-af79-42c6-a6f1-aed27d00a238` (Quelle Asset `3a1e9015-1c48-4998-bec1-4d8acea01eee`, die Vorlage „Hand am Griff“, 24 Bilder, zwei Umdrehungen verlangt), laesst-los `e9e31553-b516-4916-974c-5338ab6e3eae` (gleiche Quelle, 16 Bilder). Rohstreifen `medienpaket/grischa-orgel-dreht-roh.webp` (24 × 640×456) und `-laesst-los-roh.webp` (16 × 640×456), Zusammenbau mit `medienpaket/paar_streifen.py`.
- **dreht:** Die Hand bleibt in allen 24 Bildern um den Griff, der Griff beschreibt von der Seite gesehen ein hohes Oval (die Griffhöhe der Hand schwankt um 25 von 456 Pixel: höchster Punkt Bild 6 und 18, tiefster Bild 12 und 23/24), die Bewegung hat zwei volle Umdrehungen, Periode 12 Bilder. Die Schleife besteht aus den Bildern 14 bis 23 und 12, 13 (Naht 23 → 12: Abweichung 3,2, kleiner als der Abstand benachbarter Bilder 2,6 bis 5,5). Winkel des Griffs je Bild des Streifens (0° = Griff oben, aus der Griffhöhe geschätzt, Fehler bis etwa 20°, gleichmäßig 30° je Bild): 1: 240°, 2: 270°, 3: 300°, 4: 330°, 5: 0°, 6: 30°, 7: 60°, 8: 90°, 9: 120°, 10: 150°, 11: 180°, 12: 210°. Einzelne Bilder (um 90° und 270°) zeigen den Kurbelarm leicht verwischt. Die Orgel bleibt stehen, Wagen und Räder bewegen sich nicht. **Die Pfeifen bewegen sich nicht erkennbar** (SpriteCook hat das nicht umgesetzt).
- **laesst-los:** Hand löst sich in den Bildern 1 bis 7, Kurbel fällt in die Ruhe, ab Bild 8 steht er mit hängenden Händen. **greift:** dieselben Bilder rückwärts (16, 9, 8 bis 1), also Ruhe bis Hand am Griff; die erste Fassung von SpriteCook (`50b49979-73a9-42da-a651-28352e026a92`, 20 Credits, verworfen) griff an die Achse statt an den Griff und ließ den Mann einen Schritt machen.
- **Abweichung:** Die Ruhe der Streifen (Kurbelarm hängt, Griff zeigt zum Betrachter, nur als kurzes Holzstück zu sehen) ist nicht dieselbe Kurbelstellung wie im Standbild `grischa-orgel.webp` (Griff waagerecht zu ihm). Als „steht“ im Spiel deshalb das letzte Bild von `laesst-los` nehmen (so steht es auch in der Probe), nicht das Standbild. Der Mantel ist in den Streifen etwas dunkler als im Standbild.

**Marktbild ohne Orgel:** Es gibt schon `img/szenen/markt-ohne-orgel.jpg` (Welle 16: Markt ohne Orgel und ohne Spieler, außerhalb des Bereichs 312,342 bis 816,713 deckungsgleich mit `markt.jpg`). Nichts Neues erzeugt; die Probe benutzt es. (Zwischendurch entstandene Mischung aus beiden, 0 Credits, wurde wieder entfernt.)
**Lage im Marktbild (1280×714):** Das Paar passt im Maßstab 0,5 der Streifenbilder (Orgel 190 Pixel breit wie die alte): linke obere Ecke des Streifenbilds bei x=330, y=392, Größe 295×200 (25,8 % / 54,9 % / 23,0 % / 28,0 %). Fußlinie des Mannes y=592 (82,9 %), Füße bei x≈372, Räder der Orgel x 440 bis 620, Kurbelachse (Nabe) etwa bei x=463, y=459.

**Kosten dieses Folgeauftrags:** Artlist 1 060 Credits: Standbild Paar 130, Standbild Hand am Griff 130 (Bilder zusammen 260 von 400), Video 800 (vor dem Kurswechsel gestartet, nur Vergleich). SpriteCook 60 Credits (dreht 20, los 20, verworfenes Greifen 20; Rest 1 636). Ersetzt wären durch das Neue `img/anim/fig/grischa-kurbeln.webp` und `img/szenen/markt-ohne-spieler.jpg` (liegen noch).
**Probe:** `docs/medien-quellen/medienpaket/grischa-probe.html` (Port der Integration 8100, Pfad `/docs/medien-quellen/medienpaket/grischa-probe.html`): Marktbild ohne Orgel, darauf das Paar; Knöpfe „steht“ und „greift zu → dreht → lässt los“, Regler für Sekunden je Umdrehung (0,3 bis 4), Umdrehungen, und ein Regler Kurbelwinkel (ein Bild je Winkel). Ungeprüft: Gleichlauf mit dem Takt im Spiel.

## Notenschrift im Notenbild (Bravura, 18.12.2026)

Das Notenbild des Spiels (`ansicht/notenbild.js`: Notizbuch, Notenpult, Tasche, Rätsel „Welches Stück passt?“, Zusammensetzen) ist mit der freien Notenschrift **Bravura** gesetzt (Steinberg Media Technologies GmbH, Version 1.482, SMuFL 1.2, **SIL Open Font License 1.1**, https://github.com/steinbergmedia/bravura, Commit `37b194378b710cc40e406ab6c4b07608bb9548ae`). Die Schrift wird nicht geladen und nicht mitgeliefert: Die Umrisse von 33 Zeichen (Violinschlüssel, Notenköpfe, Fähnchen, Vorzeichen, Pausen, Punkt, Staccatopunkt, Triolenziffer, Ziffern der Taktangabe) stehen als SVG-Pfade im Quelltext (20 349 Bytes), erzeugt von `docs/medien-quellen/notenschrift/glyphen.py` (wiederholbar, prüft die Prüfsumme der Schrift und die Umrisskästen gegen die Metadaten). Lizenztext (`OFL.txt`), Urhebervermerk (`LICENSE.txt`), Änderungsverlauf der Schrift (`FONTLOG.txt`), Version, Adresse, Datum und die Bedingungen der OFL stehen in `docs/medien-quellen/notenschrift/HERKUNFT.md`. Zeile für `CREDITS` (Integration trägt sie in `data.js` ein):

```js
["Notenschrift im Notenbild (Bravura, Umrisse eingebettet)","Steinberg Media Technologies GmbH, Bravura 1.482 (SMuFL)","SIL Open Font License 1.1","https://github.com/steinbergmedia/bravura"]
```

**Noten der längeren Blätter** (`werkstatt/puzzle/noten.js`, nur Werkstatt): gelesen von `docs/medien-quellen/notenschrift/aus_musicxml.py` aus den MusicXML-Dateien der Klangwerkstatt (Melodiestimme; Herkunft der Noten wie im Abschnitt „Musikstücke aus der Klangwerkstatt“: eigene Abschrift nach der Erstausgabe Jurgenson 1892, gemeinfrei). Es kommt nichts Neues hinzu.

## Welle 27: Mädchen mit zwei Zöpfen in allen Ansichten (18.12.2026)

Entscheidung des Auftraggebers (18.12.2026, `docs/entscheidungen.md`): Es bleibt bei zwei schmalen Zöpfen, je einer hinter jedem Ohr; die ursprüngliche Rückenansicht gilt in Form, Ansatz und Länge als richtig. Die Ein-Zopf-Fassungen der Wellen 22 bis 24 sind damit hinfällig. Stand der Bilder vorher: der von 0.26.0 (Rückenansicht und Lauf hinten mit einem mittigen Zopf).

**Bestandsaufnahme (Zopfspitze in Prozent der Figurhöhe, am Lineal gelesen, ±1,5 Punkte; `zopf_messen.py` kennt nur den Ein-Zopf-Fall und taugt hier nicht):**
| Ansicht | Zöpfe sichtbar | Spitze |
|---|---|---|
| Rückenansicht, Standbild (Fassung vom 16.12., zwei Zöpfe) | 2, je einer hinter jedem Ohr, schmal, kleine Quaste | 35 % (34,5 bis 35,5) |
| Lauf hinten (Fassung vom 18.12. morgens aus diesem Standbild) | 2 in allen 8 Bildern, schmal, gleich lang | 34 bis 35,5 % |
| vorn (Dreiviertel, `maedchen.webp`) und Porträt | 1 sichtbar (der andere verdeckt), stimmt | 33 % (Stand `maedchen.webp`) |
| von rechts (Standbild fehlt, Lauf rechts) | 1 (der rechte, am Rücken), stimmt | 33,5 % |
| von links (Standbild und Lauf links) | 1 (der linke, am Rücken), stimmt | Stand 38 %, Lauf 34 % |
| Lauf vorn, alte Fassung | **nur ein Zopfstummel hinter dem Schal**, der zweite fehlt | (verdeckt, nicht messbar) |
Die Ein-Zopf-Dateien der Wellen 22 bis 24 (37 Prozent) sind nicht Ziel; die Zeit seit b63df08 war reine Ein-Zopf-Arbeit.

**Ersetzt:**
- `img/spieler/maedchen-rueck.webp` (300×500) und `img/anim/spieler/maedchen-lauf-hinten.webp` (8 × 244×640, 1952×640): **keine Erzeugung**, wiederhergestellt aus Commit `b63df08` (18.12. 09:12, Rückenansicht aus b37593a, Lauf aus Welle 21). Der Lauf entstand damals aus genau diesem Standbild, zeigt in allen acht Bildern zwei schmale, gleich lange Zöpfe; 0 Credits statt der geplanten neuen Folge.
- `img/anim/spieler/maedchen-lauf-vorn.webp` (8 × 240×640, 1920×640) neu: Standbild streng von vorn mit zwei Zöpfen per Artlist (Nano Banana 2, Bild-zu-Bild aus dem frontalen Standbild `01a2838d-6bfc-72b3-bad5-576c9f5c49e3`, 1K, 2:3): erste Fassung `01a28a71-d3c5-75c8-99a6-a249bd8e951e` (90 Credits; beide Zöpfe vor den Schultern neben dem Schal, gleich, aber bis zur Taille, 45 %), zweite `01a28a72-6c09-70ff-a561-069cb0412827` (90, daraus „um 40 Prozent kürzer“; Spitzen bei etwa 41 %, beide gleich) **übernommen**. Freigestellt mit `freistellen.py`, Vorlage `docs/medien-quellen/zwei-zoepfe/maedchen-vorn-2zoepfe-vorlage.png` (599×1152; SpriteCook-Asset `a5690137-a2e7-4f29-813c-095fb6ced0d3`). Bildfolge SpriteCook `9618a04f-ed3b-4e66-a5b6-6dac4fe1c155` (Asset `3af87c27-6d11-4bc3-8254-45a0d0bc9681`, 20 Credits, 8 Bilder, ein Anlauf), geschnitten mit `laufstreifen.py --breite 240`.
- Urteil Lauf vorn: In allen acht Bildern zwei schmale, gleich lange, getrennte Zöpfe vor den Schultern, sie verschmelzen nicht und werden nicht breiter; Gesicht und Mantel wie zuvor, Spitzen bei etwa 38 bis 41 % (länger als hinten mit 35 %: ein dritter Anlauf bei Artlist wäre nötig gewesen, die Obergrenze von 260 Credits war mit 180 fast erreicht).
- Das Standbild `maedchen.webp` und das Porträt blieben unverändert (ein Zopf sichtbar, der andere verdeckt, stimmt).

**Ansichten von links (nur angesehen, nichts erzeugt):** In den Laufstreifen nach links ist alles in Ordnung (kleine graue Tasche, dunkelbraunes Haar, gleiche Farben wie rechts). Die **Standbilder** `maedchen-links.webp` und `junge-links.webp` (beide unbenutzt) sind es nicht: Die Tasche ist rund doppelt so groß wie im Lauf und rotbraun statt grau, das Haar des Mädchens ist rotviolett, das des Jungen orangefarben, die Mäntel sind gelbstichiger, beim Mädchen sind die Beine nackt rosa statt cremefarbener Strümpfe. Da das Spiel nur die Läufe benutzt, stört es dort nicht.

**Nicht stimmig geblieben:** `img/anim/spieler/maedchen-rueck-ruhe.webp` (8 × 384×640) zeigt noch den einen mittigen Zopf und passt nicht mehr zum Standbild; nicht neu erzeugt, die Integration entscheidet, ob sie entfällt (die Fassung mit zwei Zöpfen liegt in Commit b63df08, `git show b63df08:img/anim/spieler/maedchen-rueck-ruhe.webp`).
**Kosten:** Artlist 180 Credits (Obergrenze 260), SpriteCook 20 (Obergrenze 120; Rest 1 616). Bogen: Arbeitsordner der Sitzung (`scratchpad/zopf2/zoepfe.jpg`), nicht im Repository.

## Stimmen (`audio/vo/`)
Siehe `STATUS.md`, Abschnitt „Text ändern“.

## Stimmproben aller Sprechrollen (`docs/medien-quellen/stimmproben/`, 19.12.2026)
Zur Auswahl der Stimmen, nicht im Spiel. 81 Proben (die 4 der Erzählerin und 77 neue, je Figur 2 bis 5) aus den fertigen Vorschauen (Demos) der Artlist-Stimmen zu Eleven v3, Sprache Deutsch (Artlist-Stimmen aus der Liste mit Filter „Deutsch“; 46 verschiedene Stimmen). Die Vorschauen sind nicht bearbeitet, nur für den Browser umkodiert (mono, 64 kbit/s, MP3, höchstens 15 s; die Demos dauern 3 bis 11 s). Es wurde nichts erzeugt, es wurden keine Credits verbraucht. Die Demos sagen einen eigenen Text, fast alle auf Englisch („Tell your story exactly how you imagine it …“); nur Otto, Lea und Ava sprechen Deutsch. Der Text steht je Probe in `stimmproben.json`. Die Seite `docs/darsteller.html` zeigt die Proben bei der Figur (Antworten des Kindes: bei `maedchen` und `junge`). Das Paket enthält sie nicht: `docs/` steht nicht in `paket.json` und `sw.js`. Die Dateien sind über die Website öffentlich erreichbar (die Seite trägt `noindex`); Nutzungsbedingungen der Vorschauen wurden nicht geprüft.

## Harfe in Nahansicht, Stimmschlüssel und Stimmgabel für „Harfe stimmen“ (19.12.2026)
Für die Stimm-Aufgabe (Probe `werkstatt/harfe/`, dort bisher ein einfacher SVG-Rahmen). Alles **KI-erzeugt**: Artlist, Modell „Nano Banana 2“, Konto des Auftraggebers. Der Code zeichnet die vier Saiten und den Schlüssel selbst; das Bild gibt Hals, Wirbel und Auflage. Kein Text im Bild.

| Datei | Erzeugung, Vorgabe | Kosten | Maß, Befund |
|---|---|---|---|
| `img/szenen/harfe-nah.jpg` | Artlist `01a28f01-89d7-7642-b1f0-72c12a58cce0` (2K, 16:9), Bild-zu-Bild mit drei Vorlagen: Werkstatt `img/szenen/instrumentenbauer.jpg` und Celesta-Nahbild `img/celesta/offen-defekt.jpg` als Stil, erster Entwurf (`01a28efe-c6a8-7277-be1e-dfcb1351950c`) nur für die Anordnung. Vorgabe: fein gearbeiteter Ausschnitt der Harfe von vorn, geschnitzter vergoldeter Hals mit vier großen Messingwirbeln, Säule links angeschnitten, unten Kante mit vier Messingösen, Mitte ruhig dunkel und ohne Saiten. Rohbild `docs/medien-quellen/medienpaket/harfe-nah-roh.jpg` (2752×1536) | 130 | 1280×714, JPEG Qualität 88 (234 KB). Keine Saiten gemalt (kein Nachbearbeiten nötig), keine Schrift, keine Figuren. Lage der Punkte: siehe unten |
| `img/gegenstaende/stimmschluessel.webp`, `img/gegenstaende/stimmgabel.webp` | Artlist `01a28f00-2402-77ee-9f3d-aa459bb85e1d` (1K, 3:2), Bild-zu-Bild mit Werkstatt und Schlüssel `img/gegenstaende/schluessel.webp` auf Magenta als Vorlagen; beide auf reinem Magenta (#FF00FF), Rohbild `medienpaket/stimmgeraete-mag.png`. Freigestellt und getrennt mit `docs/medien-quellen/stimmgeraete.py` (Verfahren wie `gegenstaende-blatt.py`) | 90 | Schlüssel 480×267, Gabel 82×360, WebP Qualität 88 (15 KB und 8 KB). **Der Schlüssel dieser Erzeugung wurde am selben Tag ersetzt (siehe unten); die Gabel gilt weiter.** Der erste Schlüssel hatte einen dicken Holzkopf und las sich im Spiel als Hammer |

**Verworfen:** ein erster Entwurf des Harfenbilds (`01a28efe-c6a8-7277-be1e-dfcb1351950c`, 130 Credits, 3:2): richtige Anordnung (vier Wirbel, vier Ösen, ruhige Mitte), aber flächig und einfach gemalt wie ein Rahmen, mit schwarzen Balken oben und unten; er blieb als Anordnungsvorlage für den zweiten Anlauf. **Kosten zusammen: 350 Credits** (Obergrenze 450).

**Lage der Punkte im Bild** (1280×714; Mittelpunkte; Prozent von Breite und Höhe). Wirbelkopf = runde Scheibe am Hals, Wirbelknopf = ovaler Knopf unten, Saitenanfang = Unterkante des Knopfs, Ose = Mitte der Messingöse in der unteren Kante.
| Saite | Wirbelkopf | Wirbelknopf | Saitenanfang | Ose (Saitenende) |
|---|---|---|---|---|
| 1 | 375/160 (29,3 % / 22,4 %) | 372/347 (29,1 % / 48,6 %) | 372/392 (29,1 % / 54,9 %) | 375/638 (29,3 % / 89,4 %) |
| 2 | 576/118 (45,0 % / 16,5 %) | 572/312 (44,7 % / 43,7 %) | 572/355 (44,7 % / 49,7 %) | 575/638 (44,9 % / 89,4 %) |
| 3 | 783/115 (61,2 % / 16,1 %) | 786/312 (61,4 % / 43,7 %) | 786/355 (61,4 % / 49,7 %) | 785/638 (61,3 % / 89,4 %) |
| 4 | 989/152 (77,3 % / 21,3 %) | 990/335 (77,3 % / 46,9 %) | 990/380 (77,3 % / 53,2 %) | 993/638 (77,6 % / 89,4 %) |

Die Wirbel hängen mit der Rundung des Halses auf verschiedenen Höhen (Knopf 2 und 3 etwa 35 Pixel höher als 1 und 4); die Saiten sind dadurch verschieden lang und leicht schräg (um 3 Pixel). Freier Bereich für Saiten: x etwa 330 bis 1040, y etwa 400 bis 625 (alles ruhiger dunkler Grund, links hinten verschwommen ein Lampenschein bei x 300 bis 380, rechts bei x 1100 bis 1150, beide blass). Rechts von x 1050 steigt der Hals zum Rand hin an (oben rechts), darunter ist nur dunkle Wand (Platz für Skala). Oben (y unter 40) und unten (y über 640) liegt Schnitzwerk, kein Text.

### Stimmschlüssel neu (schlank, T-Griff, 19.12.2026)
`img/gegenstaende/stimmschluessel.webp` ersetzt (gleicher Name): Artlist `01a28f7b-dce1-785d-9d0d-635ee663cef8` (Nano Banana 2, 1K, 3:2, 90 Credits, erster Anlauf), Bild-zu-Bild mit `img/celesta/offen-defekt.jpg` (Stil, kleiner Schlüssel auf dem Tuch) und dem alten Schlüssel auf Magenta. Vorgabe: ein einzelner alter Harfen-Stimmschlüssel von der Seite, waagerecht, dünner Stahlschaft mit Vierkant-Aufnahme links, rechts ein schmaler Quergriff aus dunklem Holz in T-Form wie ein Uhr- oder Rollschuhschlüssel, ausdrücklich kein Hammer, kein klobiger Kopf. Rohbild `docs/medien-quellen/medienpaket/schluessel-neu-mag.png` (1264×848). Freigestellt und auf die Fläche gesetzt mit `docs/medien-quellen/stimmschluessel.py`: **480×267** wie vorher, WebP Qualität 88. **Drehpunkt (Mitte der Vierkant-Aufnahme), am fertigen Bild neu gemessen: 39,4/136,1 Pixel (8,2 % / 51,0 %)**; Soll 8,2 % / 51,2 %, Abweichung unter 1 Pixel. Belegt sind x 17 bis 475 und y 31 bis 238; der Griff steht 105 Pixel über und 102 unter der Achse. Beurteilung: liest sich als Schlüssel zum Drehen (schlanker Schaft, schmaler Quergriff mit Messingring), nicht als Hammer; der Schaft ist dünn und von der Farbe her kupfrig statt stählern, auf dem Messing des Wirbels wenig kontrastreich (bei 55 % Größe etwa 3 Pixel dick). Der alte Schlüssel steht in der Git-Geschichte (Commit c20b4cb). Kosten dieser Erneuerung: 90 Credits.

### Deutsche Proben für Pip (19.12.2026, erzeugt)
Wunsch des Auftraggebers: hören, ob die englischen Artlist-Stimmen Tattle („Geplapper“) und Twinkle („Funkeln“) auch auf Deutsch gut klingen, gegebenenfalls mit ganz leichtem russischem Akzent. Modell Eleven v3 (Modellgruppe „Eleven v3“), Einstellung `language: German`, sonst Vorgaben der Stimme (`accent` Tattle British, Twinkle American, `voice_stability` und `voiceEffect` nicht gesetzt). **Text** (derselbe für alle vier, 32 Wörter, aus Sätzen von Pip zusammengesetzt, der vorletzte nur zur Hälfte): „Hoppla! Vorsicht, hier unten wohne ich! Das ist Tschaikowskis Fotoalbum. Frag ihn doch erst, wie er Komponist geworden ist! Und jetzt weiter mit den Notenblättern. Hast du dir dazu nicht etwas aufgeschrieben?“
**Akzent:** Bei Tattle und Twinkle bietet Artlist nur `accent` British, American, Australian, Indian; Russisch (und Deutsch) gibt es nur bei den Stimmen der Community (zum Beispiel Violetta: unter anderem German, Russian, Moscow). Ein leichter russischer Akzent ist deshalb nur über eine Regieanweisung in eckigen Klammern am Textanfang möglich, die Eleven v3 nicht mitspricht: `[speaking German with a very slight Russian accent]`. Eine Abstufung außer „very slight“ im Wortlaut gibt es nicht; ob der Akzent hörbar ist, ist nicht geprüft.
| Datei | Stimme | Erzeugung | Credits |
|---|---|---|---|
| `pip--de-geplapper.mp3` | Tattle | `01a28f96-4d7b-76d9-9b86-f8e3121d87cc` | 41 |
| `pip--de-funkeln.mp3` | Twinkle | `01a28f96-5917-73b8-b98f-089c23824d36` | 41 |
| `pip--de-geplapper-akzent.mp3` | Tattle, Anweisung Akzent | `01a28f97-6ae3-70b9-9817-4eab44eb1127` | 52 |
| `pip--de-funkeln-akzent.mp3` | Twinkle, Anweisung Akzent | `01a28f97-6e78-719a-9c97-35b238568028` | 52 |
Zusammen 186 Credits. Preis: rund 0,2 Credits je Zeichen (41 Credits für 211 Zeichen); die Anweisung am Anfang kostet 11 Credits mehr. Die Dateien sind mono 64 kbit/s umkodiert, ungekürzt (14 bis 20 s). Mit Whisper (Sprache Deutsch) mitgeschrieben: der Text ist jeweils vollständig; „Tschaikowskis“ erscheint als „Tchaikovskis“ (Tattle, mit und ohne Akzent und Twinkle mit Akzent) und „Tchaikovsky's“ (Twinkle ohne Akzent), was auf eine englisch gefärbte Aussprache hindeutet (Whisper schreibt Namen oft in der geläufigen englischen Form); ein Eintrag im Aussprachewörterbuch („Tschai-kow-ski“) wird nötig sein.

### Deutsche Proben für die Teedame (19.12.2026, erzeugt)
Eleven v3, `language: German`. Lea mit `accent: German` (die Vorgabe American passt nicht zu einer deutschen Stimme; bei Wegweiser gibt es nur englische Akzente, Vorgabe American). **Text** (30 Wörter, drei Sätze der Teedame aus `raeume/teestube.js`): „Willkommen in meiner kleinen Teestube. Möchtest du eine Tasse Tee? Mein Tee kommt aus China, auf einem langen Weg über Land, mit Kamelkarawanen. Darum heißt er bei uns auch Karawanentee.“

| Datei | Stimme | Erzeugung | Credits |
|---|---|---|---|
| `teedame--de-lea.mp3` | Lea | `01a28fa4-432d-76f1-8ca1-39db4e055772` | 37 |
| `teedame--de-wegweiser.mp3` | Wegweiser (Path) | `01a28fa4-4aee-7d0c-a8bf-c4528133614e` | 37 |
Zusammen 74 Credits. Whisper: „Tee-Stube“ (beide), Lea „Kamelkaravan … Karawantee“, Wegweiser „Kamelkaravanen … Karavanen-Tee“; Länge 11,7 s (Lea, 153 Wörter je Minute) und 13,0 s (Wegweiser, 138).

### Stimmproben für den Mäusekönig und Auswahl (19.12.2026, keine Credits)
Die Suche der Stimmen hat nur Namen und Beschreibungen zur Auswahl; ein Eintrag „Monster“ gibt es unter den Stimmen nicht, wohl aber die Wirkung `voiceEffect: MONSTER` (Einstellung bei jeder Erzeugung). Dunkle Kandidaten und „nach dem Sieg“ (alle Demos Englisch außer Jarnathan, Indonesisch) stehen bei `koenig`. Gewählt vom Auftraggeber: Matrose Adam (`matrose--1-adam.mp3`), Schiffsjunge Vibes, Kaffeehauswirt Geschmeidig (Sleek), Pip Geplapper (Tattle, deutsch ohne Akzent), Sonja Törtchen (Cupcake) „etwas tiefer“. Für Sonja liegen zwei nachbearbeitete Hörproben: aus der Vorschau von Törtchen, 1 und 2 Halbtöne tiefer bei gleichem Tempo (`asetrate`, `aresample`, `atempo` in ffmpeg; `rubberband` fehlt auf dem Rechner); gemessene Grundfrequenz 291 → 271 → 258 Hz.

### Kinderstimmen mit Varianten zum Unterscheiden (19.12.2026, Probe)
Auftrag: Alle Kinder klingen mit nur wenigen Artlist-Stimmen gleich. Sechs Stimmen (Neugier = Curiosity, Törtchen = Cupcake, Quest, Vibes, Aufrichtig = Candid, Technik = Pixel) sprechen denselben Text aus dem Spiel („Wollen wir es probieren? Du gibst den Takt an, ich hüpfe dazu. Eins, zwei, drei, vier! Es klappt, es klappt wirklich!“, 21 Wörter, Sprecher U), Eleven v3, `language: German`, sonst die Vorgaben der Stimme (Quest: British, die anderen American). Erzeugt je 23 Credits, zusammen 138: `01a28fae-dc95-7cb7-8ddd-0c5daba0adfa` (Neugier), `01a28fae-e3af-753e-9d51-3d4aed0848c4` (Törtchen), `01a28fae-e792-7fe2-9e9c-d7c700186e56` (Quest), `01a28fae-ed3d-7c13-bc81-5818449a2050` (Vibes), `01a28fae-f10d-7fc5-ae66-2d73618744ed` (Aufrichtig), `01a28fae-f598-7881-b882-f32423b50eae` (Technik). Technik ist die einzige zusätzliche Stimme (junge Erwachsene, nicht aus der ersten Auswahl der Kinder).
**Nachbearbeitung** (keine Credits) mit `docs/medien-quellen/stimmen_varianten.py`: `rubberband` fehlt im ffmpeg des Rechners; Tonhöhe und Formanten getrennt mit dem WORLD-Vocoder (`pyworld`, Grundton, Spektrum, Rauschanteil getrennt; Formanten durch Verzerren der Frequenzachse des Spektrums), Tempo (`atempo`) und Klangfarbe (`equalizer`) mit ffmpeg. Zehn Varianten je Stimme: Ton −1 und +1 (Formanten unverändert), „Größer“ −2 und −1 und „Kleiner“ +1 und +2 (Tonhöhe und Formanten gemeinsam), Tempo 94 und 106 Prozent, heller, wärmer. Die Seite `docs/medien-quellen/stimmproben/kinder/index.html` stellt alle 66 Dateien in einer Tabelle nebeneinander und schlägt eine Besetzung vor; `messung.json` daneben hat die Zahlen (Grundton, Tempo, Länge, Spektralschwerpunkt, Whisper-Text, Übereinstimmung mit dem Text).
**Gemessen** (Grundton in Hertz, Grundaufnahme → Ton −1 → „Größer“ −2 → „Kleiner“ +2): Neugier 310 → 286 → 270 → 312; Törtchen 329 → 311 → 297 → 367; Quest 161 → 160 → 148 → 190; Vibes 186 → 178 → 170 → 212; Aufrichtig 246 → 232 → 220 → 278; Technik 223 → 208 → 197 → 249 (die Messung des Grundtons schwankt um etwa einen halben Halbton, bei Quest sind die Werte für „heller“ und „wärmer“ und bei Neugier und Technik für „wärmer“ unsicher). Tempo 94 und 106 Prozent ändern die Wörter je Minute um etwa −6 und +6 Prozent. Alle Varianten bleiben verständlich (Whisper: 90 bis 100 Prozent Übereinstimmung; die schwächsten sind „Kleiner“ +1 bei Neugier „würdig“ statt „wirklich“ und bei Technik „Wollen wir's“). Gehört wurde nichts.

### Deutsche Proben für Tschaikowski, Grischa und den Buchhändler, kreuzweise (19.12.2026, erzeugt)
Jede der drei Stimmen Weihnachtsmann (Santa, 141), Father Christmas - Magical Storyteller und Gelehrter (englisch „Professor“) spricht je einen Satz der drei Rollen; Eleven v3, `language: German`, Vorgaben der Stimme (British), ohne Regieanweisung. **Texte:** Tschaikowski (19 Wörter, `raeume/arbeitszimmer.js`/Foyer): „Ich bin Pjotr Iljitsch Tschaikowski, der Komponist. Hier ist ein Stadtplan, damit du dich in Sankt Petersburg nicht verirrst.“ Grischa (22 Wörter, `raeume/markt.js`): „Das ist eine Scharmanka. So heißt die Drehorgel bei uns in Russland. Das Wort kommt von einem alten deutschen Lied, „Scharmante Katharine“.“ Buchhändler (24 Wörter, `raeume/buchladen.js`): „Willkommen in meinem Buchladen! Die ganze Stadt redet vom neuen Ballett im Theater. Um Mitternacht wird der Nussknacker lebendig und kämpft gegen den Mäusekönig.“
| Rolle | Weihnachtsmann | Father Christmas | Gelehrter |
|---|---|---|---|
| Tschaikowski | `01a28fb5-2cf4-7d46-b61c-3bf25a0f27dc` (25 Credits; 10,8 s, 106 W/min) | `01a28fb5-326f-7ff3-a22a-b17e88eb8288` (25; 9,2 s, 129) | `01a28fb5-36b3-7827-809a-44e91db72d38` (25; 9,3 s, 124) |
| Grischa | `01a28fb5-43b2-73af-8e78-cb849caff46b` (27; 12,4 s, 108) | `01a28fb5-482e-718d-94e0-54761aaa555e` (27; 10,8 s, 125) | `01a28fb5-529d-7934-8873-3f8de83a22a2` (27; 9,6 s, 139) |
| Buchhändler | `01a28fb5-5953-752b-844a-2d91143f92c1` (32; 15,7 s, 92) | `01a28fb5-5e5d-7e31-948b-c7b88d1d9545` (32; 12,0 s, 121) | `01a28fb5-6294-7692-a3ba-cfe84d91b0ad` (32; 12,5 s, 116) |
Zusammen 252 Credits. Whisper (Sprache Deutsch): „Pjotr Iljitsch Tschaikowski“ erscheint bei allen als „Piotr Ilyich Tchaikovsky“ (Weihnachtsmann, Gelehrter) und bei Father Christmas als „Pierre-Tere Ehrgeitz Tchaikovsky“ (der Vorname fällt schwer); „Sankt Petersburg“ als „St. Petersburg“. „Scharmanka“: „Scharmanker“ (Weihnachtsmann, Gelehrter), „Schamanka“ (Father Christmas). Der Buchhändler-Text ist bei allen drei vollständig (Übereinstimmung 100 Prozent). Nichts davon gehört.
