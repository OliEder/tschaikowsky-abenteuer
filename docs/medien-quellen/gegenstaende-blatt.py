"""Blatt mit zehn Gegenständen vor Magenta in Einzelbilder schneiden (Welle 20, 17.12.2026).
Aufruf: python3 gegenstaende-blatt.py <blatt.png> <img/gegenstaende>
Die Gegenstände stehen in zwei Reihen zu je fünf, getrennt durch freien Hintergrund."""
import sys, numpy as np
from PIL import Image, ImageFilter
quelle, ziel = sys.argv[1], sys.argv[2]
NAMEN = [['notenblatt-halb', 'notenstueck-a', 'notenstueck-b', 'notenstueck-c', 'notenblatt'],
         ['schluessel', 'stadtplan', 'frachtbrief', 'klangplaettchen', 'requisiten']]
im = Image.open(quelle).convert('RGB'); a = np.asarray(im, float); H, W = a.shape[:2]
r, g, b = a[..., 0], a[..., 1], a[..., 2]
# Magenta: Rot und Blau hoch, Grün niedrig. Deckkraft aus dem Abstand zum Hintergrund, weicher Rand
mag = np.clip((np.minimum(r, b) - g) / 150, 0, 1)
alpha = 1 - np.clip((mag - .25) / .5, 0, 1)
fest = np.asarray(Image.fromarray(((alpha > .5) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))) > 0

def laeufe(belegt, luecke=24):
    """zusammenhängende Bereiche einer Reihe von Wahrheitswerten, kleine Lücken überbrückt"""
    aus, start, leer = [], None, 0
    for i, v in enumerate(belegt):
        if v:
            if start is None: start = i
            ende, leer = i, 0
        elif start is not None:
            leer += 1
            if leer > luecke: aus.append((start, ende)); start = None
    if start is not None: aus.append((start, ende))
    return [l for l in aus if l[1] - l[0] > 30]

reihen = laeufe(fest.any(axis=1), 40); assert len(reihen) == 2, reihen
for zeile, (ya, yb) in zip(NAMEN, reihen):
    spalten = laeufe(fest[ya:yb + 1].any(axis=0)); assert len(spalten) == 5, spalten
    for name, (xa, xb) in zip(zeile, spalten):
        ys = np.where(fest[ya:yb + 1, xa:xb + 1].any(axis=1))[0]
        rand = 10; y0, y1, x0, x1 = max(0, ya + ys.min() - rand), min(H, ya + ys.max() + rand), max(0, xa - rand), min(W, xb + rand)
        al = alpha[y0:y1, x0:x1]; st = a[y0:y1, x0:x1].copy()
        # Magentastich am halb durchsichtigen Rand nehmen: Rot und Blau dort an Grün heranziehen
        kante = (al < .98)[..., None]; gr = st[..., 1:2]
        st = np.where(kante, np.concatenate([np.minimum(st[..., 0:1], gr + 40), gr, np.minimum(st[..., 2:3], gr + 40)], axis=2), st)
        bild = Image.fromarray(np.dstack([st, al * 255]).astype(np.uint8), 'RGBA')
        bild.thumbnail((360, 360), Image.LANCZOS)
        bild.save(f'{ziel}/{name}.webp', quality=88, method=6)
        print(name, bild.size)
