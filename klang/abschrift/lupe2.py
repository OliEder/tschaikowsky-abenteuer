"""Lupe 2: wie lupe.py, aber für kleine oder kurze Systeme (Chorzeile über dem Klaviersystem) und gescannte Seiten.

Aufruf: python3 -I lupe2.py <seite.png> <x0> <y0> <x1> <y1> <schluessel v|b> <aus.png> [zoom] [schwelle] [ytop ybottom]
Linien: Zeilen, deren Anteil dunkler Pixel über der Schwelle liegt (Vorgabe 0,3); gesucht wird die Fünfergruppe mit
gleichmäßigem Abstand, die der Mitte am nächsten liegt. Mit ytop/ybottom (im Ausschnitt) werden die Linien vorgegeben.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from lupe import NAMEN, BASIS, diat


def main():
    p, x0, y0, x1, y1, kl, aus = sys.argv[1:8]
    zoom = float(sys.argv[8]) if len(sys.argv) > 8 else 2.0
    schw = float(sys.argv[9]) if len(sys.argv) > 9 else 0.3
    x0, y0, x1, y1 = map(int, (x0, y0, x1, y1))
    im = Image.open(p).convert('L').crop((x0, y0, x1, y1))
    a = np.array(im)
    if len(sys.argv) > 11:
        lin = list(np.linspace(float(sys.argv[10]), float(sys.argv[11]), 5))
    else:
        dunkel = (a < 140).mean(axis=1)
        idx = np.where(dunkel > schw)[0]
        grp = []
        for i in idx:
            if grp and i - grp[-1][-1] <= 2:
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
        font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 13)
    except Exception:
        font = ImageFont.load_default()
    base = BASIS[kl]
    for h in range(-9, 18):
        y = (lin[-1] - h * sp) * zoom
        if 0 <= y < im.height:
            farbe = (220, 0, 0) if h % 2 == 0 else (0, 90, 230)
            for x in range(0, im.width, 14):
                d.line([(x, y), (x + 4, y)], fill=farbe, width=1)
            for xt in (2, im.width // 2, im.width - 30):
                d.text((xt, y - 7), diat(base + h), fill=farbe, font=font)
    im.save(aus)
    print('Linien', [round(v) for v in lin], 'Halbabstand', round(sp, 1))


if __name__ == '__main__':
    main()
