"""Laufstreifen aus dem Spritesheet von SpriteCook (8 Bilder nebeneinander, 640 hoch) zuschneiden.
Aufruf: python3 laufstreifen.py <roh.png> <ziel.webp> [--spiegeln]
Alle acht Bilder werden auf denselben Rand beschnitten (gemeinsamer Kasten des Inhalts), so dass die Figur in jedem Bild an derselben Stelle steht;
die Höhe bleibt 640, die Figur wird so skaliert, dass sie die Höhe füllt und die Füße am unteren Rand stehen (wie bei den Streifen des Jungen)."""
import sys, numpy as np
from PIL import Image
roh, ziel = sys.argv[1], sys.argv[2]; spiegeln = '--spiegeln' in sys.argv
im = Image.open(roh).convert('RGBA'); N = 8; fw = im.width // N; H = im.height
bilder = [im.crop((i * fw, 0, (i + 1) * fw, H)) for i in range(N)]
al = np.max([np.asarray(b)[..., 3] for b in bilder], axis=0) > 24
ys, xs = np.where(al); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
rand = 4; x0, x1, y0 = max(0, x0 - rand), min(fw, x1 + rand), max(0, y0 - rand)
f = 640 / (y1 - y0); b = int(round((x1 - x0) * f / 4) * 4)
aus = Image.new('RGBA', (b * N, 640), (0, 0, 0, 0))
for i, bild in enumerate(bilder):
    t = bild.crop((x0, y0, x1, y1)).resize((b, 640), Image.LANCZOS)
    if spiegeln: t = t.transpose(Image.FLIP_LEFT_RIGHT)
    aus.paste(t, (i * b, 0))
aus.save(ziel, quality=88, method=6)
print(ziel, aus.size, 'Bild', b, 'x 640')
