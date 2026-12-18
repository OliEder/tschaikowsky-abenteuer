"""Streifen aus den Roh-Spritesheets von SpriteCook (Grischa an der Orgel) zusammenstellen.
Aufruf: python3 -I paar_streifen.py DREHT_ROH LOS_ROH ZIELORDNER [QUALITAET=86]
- dreht: 12 Bilder = eine volle Umdrehung, Bilder 14..23 und 12, 13 der 24 Bilder (Periode 12, Naht 23 -> 12 am kleinsten),
- laesst-los: Bilder 1..9, 11, 13, 16 der 16 Bilder (Hand löst sich, Kurbel hängt, Mann steht, letztes Bild = Ruhe),
- greift: dieselben Bilder rückwärts: 16, 9, 8 .. 1 (letztes Bild = Hand am Griff).
Alle drei Streifen werden auf denselben Kasten zugeschnitten (Vereinigung der Deckung aller Bilder), damit Mann und Orgel in jedem Streifen am selben Pixel stehen."""
import sys, numpy as np
from PIL import Image
dreht_roh, los_roh, ziel = sys.argv[1:4]; q = int(sys.argv[4]) if len(sys.argv) > 4 else 86
def bilder(p, n):
    im = Image.open(p).convert('RGBA'); fw = im.width // n
    return [im.crop((i*fw, 0, (i+1)*fw, im.height)) for i in range(n)]
d = bilder(dreht_roh, 24); l = bilder(los_roh, 16)
folgen = {
  'grischa-orgel-dreht': [d[i-1] for i in (14,15,16,17,18,19,20,21,22,23,12,13)],
  'grischa-orgel-laesst-los': [l[i-1] for i in (1,2,3,4,5,6,7,8,9,11,13,16)],
  'grischa-orgel-greift': [l[i-1] for i in (16,9,8,7,6,5,4,3,2,1)],
}
al = np.max([np.asarray(b)[..., 3] for f in folgen.values() for b in f], axis=0) > 24
ys, xs = np.where(al); x0, x1, y0, y1 = xs.min()-2, xs.max()+3, ys.min()-2, ys.max()+3
x0, y0 = max(0, x0), max(0, y0); w, h = x1-x0, y1-y0
for name, f in folgen.items():
    out = Image.new('RGBA', (w*len(f), h), (0, 0, 0, 0))
    for i, b in enumerate(f): out.paste(b.crop((x0, y0, x1, y1)), (i*w, 0))
    out.save(f'{ziel}/{name}.webp', quality=q, method=6); print(name, len(f), 'Bilder', w, 'x', h, out.size)
