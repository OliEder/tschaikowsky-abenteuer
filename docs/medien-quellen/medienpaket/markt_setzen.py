"""Marktbild ohne Spieler: nur der Bereich von Mann und Kurbel aus der Erzeugung, weiche Maske (Rest = Original)."""
import sys, numpy as np
from PIL import Image, ImageFilter
orig, neu, ziel = sys.argv[1:4]
o = Image.open(orig).convert('RGB'); n = Image.open(neu).convert('RGB').resize(o.size, Image.LANCZOS)
dx, dy = 2, 0   # gemessene Verschiebung der Erzeugung gegen das Original
n = n.transform(o.size, Image.AFFINE, (1, 0, dx, 0, 1, dy), Image.BICUBIC)
m = Image.new('L', o.size, 0); from PIL import ImageDraw; d = ImageDraw.Draw(m)
d.rectangle((346, 358, 452, 606), fill=255); d.rectangle((425, 426, 500, 500), fill=255)
m = m.filter(ImageFilter.GaussianBlur(5))
Image.composite(n, o, m).save(ziel, quality=int(sys.argv[4]) if len(sys.argv) > 4 else 88, progressive=True, optimize=True)
m.save(ziel + '.maske.png')
