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
Mit Artlist (Nano Banana, Hochformat 2:3, Maus 4:3) vor reinem Grün erzeugt, Stil „warme Manga-Kinderbuchzeichnung mit dunklen Konturen“. Grün anhand der Eckfarbe entfernt, auf den Inhalt beschnitten, als WebP höchstens 520×620 (Maus 320×240).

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
- `img/szenen/buero.jpg`: Auf dem Kalender steht ein russischer Titel mit Schreibfehler, die Monatsnamen sind teils verstümmelt.
- `img/karte.jpg`: Auf dem Schild des Instrumentenbauers steht das englische „INSTRUMENT MAKER“.
- `img/fig/buch.webp`: Der Buchhändler hält das Buch aufgeschlagen, verlangt war ein geschlossenes.
- `img/szenen/buchladen.jpg`: Die erste Fassung hatte Regale über Tür und Fenstern der Außenwand (baulich unmöglich); ersetzt durch die zweite Fassung (Erzeugung `01a2751f-f922-7c8e-9cc4-cbe5d4b46d35`, Ergebnis 0 von 2, die Variante B ist verworfen, 260 Credits).
- `img/szenen/aussen-buchladen.jpg` und `aussen-suesswaren.jpg`: Im Hintergrund steht eine Kirche im Stil der Erlöserkirche auf dem Blut, die 1892 noch im Bau war. In `aussen-buehnenbau.jpg` und `aussen-hafen.jpg` stehen ähnliche Zwiebelkuppeln in der Ferne.
- `img/szenen/aussen-instrumentenbauer.jpg`: Die Hängelaterne sitzt auf der Dachkante.
- Alles ist klein und stört das Spiel nicht; bei Bedarf lässt es sich mit einer Bildbearbeitung („nur den Text ersetzen“) beseitigen.

### Kosten
Stilprobe 440 Credits. Welle 1: 790 Credits, dazu 260 für die Korrektur des Buchladens und 780 für die sechs Außenansichten (je 130), zusammen 1830 Credits (Stand 14.12.2026; nach den ersten 790 Credits betrug das Guthaben etwa 33 380).

Alle Bilder sind KI-erzeugt. Ein Hinweis in `CREDITS` (`data.js`) ist nicht angelegt; `data.js` gehört nicht zum Strang `medien`, der Auftraggeber entscheidet darüber.

## Stimmen (`audio/vo/`)
Siehe `STATUS.md`, Abschnitt „Text ändern“.
