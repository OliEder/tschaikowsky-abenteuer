"""Lupe: Ausschnitt einer Notenseite mit einem Notensystem, Linien erkannt, jede Linien-/Zwischenraumhöhe
farbig markiert und am Rand beschriftet (Tonname im gegebenen Schlüssel, ohne Vorzeichen).

Aufruf: python3 -I lupe.py <seite.png> <x0> <y0> <x1> <y1> <schluessel: v|b|a|t> <aus.png> [zoom]
  v = Violinschlüssel (unterste Linie E4), b = Bassschlüssel (G2), a = Altschlüssel (F3), t = Tenorschlüssel (D3)
Die Notenlinien werden im Ausschnitt gesucht (das System mit den meisten dunklen Pixeln in der Mitte).
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

NAMEN = 'CDEFGAB'
BASIS = {'v': 30, 'b': 18, 'a': 24, 't': 22}   # diatonischer Index der untersten Linie (C4 = 28)


def diat(n):
    return NAMEN[n % 7] + str(n // 7)


def main():
    p, x0, y0, x1, y1, kl, aus = sys.argv[1:8]
    zoom = float(sys.argv[8]) if len(sys.argv) > 8 else 2.0
    x0, y0, x1, y1 = map(int, (x0, y0, x1, y1))
    im = Image.open(p).convert('L').crop((x0, y0, x1, y1))
    a = np.array(im)
    dunkel = (a < 140).mean(axis=1)
    idx = np.where(dunkel > 0.45)[0]
    grp = []
    for i in idx:
        if grp and i - grp[-1][-1] <= 3:
            grp[-1].append(i)
        else:
            grp.append([i])
    ys = [float(np.mean(g)) for g in grp]
    best = None
    for i in range(len(ys) - 4):
        d = np.diff(ys[i:i + 5])
        if d.max() < 1.35 * d.min() + 3:
            mitte = abs(np.mean(ys[i:i + 5]) - a.shape[0] / 2)
            if best is None or mitte < best[0]:
                best = (mitte, ys[i:i + 5])
    if best is None:
        print('keine Linien gefunden', ys)
        sys.exit(1)
    lin = best[1]
    sp = (lin[-1] - lin[0]) / 8.0
    im = im.resize((int(im.width * zoom), int(im.height * zoom))).convert('RGB')
    d = ImageDraw.Draw(im)
    try:
        font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 15)
    except Exception:
        font = ImageFont.load_default()
    base = BASIS[kl]
    for h in range(-9, 18):
        y = (lin[-1] - h * sp) * zoom
        if 0 <= y < im.height:
            farbe = (220, 0, 0) if h % 2 == 0 else (0, 90, 230)
            for x in range(0, im.width, 14):
                d.line([(x, y), (x + 4, y)], fill=farbe, width=1)
            d.text((2, y - 8), diat(base + h), fill=farbe, font=font)
            d.text((im.width - 34, y - 8), diat(base + h), fill=farbe, font=font)
    im.save(aus)
    print('Linien', [round(v) for v in lin], 'Halbabstand', round(sp, 1))


if __name__ == '__main__':
    main()
