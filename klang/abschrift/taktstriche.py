"""Taktstriche in einem gescannten Klavierauszug zählen (Hilfe zum Taktzählen).

Aufruf: python3 -I taktstriche.py <seite.png> …
Sucht Notenlinien (Zeilen mit vielen dunklen Pixeln), fasst je zwei Fünfergruppen zu einem Klaviersystem zusammen und
zählt Spalten, die vom obersten bis zum untersten Linienzug durchgehend dunkel sind (Taktstriche der Akkolade).
Ausgabe je System: y-Bereich, x-Positionen der Taktstriche, Zahl der Takte. Zusatzzeilen (Chor) werden als eigene
Fünfergruppe erkannt und nicht mitgezählt.
"""
import sys
import numpy as np
from PIL import Image


def linien(a):
    dunkel = (a < 140).mean(axis=1)
    idx = np.where(dunkel > 0.4)[0]
    grp = []
    for i in idx:
        if grp and i - grp[-1][-1] <= 3:
            grp[-1].append(i)
        else:
            grp.append([i])
    ys = [float(np.mean(g)) for g in grp]
    staebe, i = [], 0
    while i + 4 < len(ys):
        d = np.diff(ys[i:i + 5])
        if d.max() < 1.5 * d.min() + 3 and d.max() < 30:
            staebe.append((ys[i], ys[i + 4]))
            i += 5
        else:
            i += 1
    return staebe


def systeme(a):
    st = linien(a)
    out, i = [], 0
    while i + 1 < len(st):
        ab = st[i + 1][0] - st[i][1]
        hoehe = st[i][1] - st[i][0]
        # Klaviersystem: zwei Stäbe, die durch Taktstriche verbunden sind
        y0, y1 = int(st[i][1]) + 2, int(st[i + 1][0]) - 2
        zw = (a[y0:y1] < 140).mean(axis=0)
        if ab < 4.5 * hoehe and (zw > 0.93).sum() >= 2:
            out.append((st[i][0], st[i + 1][1]))
            i += 2
        else:
            i += 1
    return out


def striche(a, y0, y1):
    sp = (a[int(y0):int(y1)] < 140).mean(axis=0)
    xs = np.where(sp > 0.95)[0]
    grp = []
    for x in xs:
        if grp and x - grp[-1][-1] <= 6:
            grp[-1].append(x)
        else:
            grp.append([x])
    return [int(np.mean(g)) for g in grp]


if __name__ == '__main__':
    for p in sys.argv[1:]:
        a = np.array(Image.open(p).convert('L'))
        print(p)
        for y0, y1 in systeme(a):
            xs = striche(a, y0, y1)
            print(f'  y {y0:.0f}–{y1:.0f}: {len(xs) - 1} Takte, Striche {xs}')
