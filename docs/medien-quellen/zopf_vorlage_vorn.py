"""Zopf in die Vorlage von vorn (lauf-vorlagen/maedchen-frontal.png) setzen.
In dieser Vorlage verschwindet der Zopf hinter dem Schal, es gibt keine Spitze zum Verlängern. Darum wird der Zopf des (berichtigten)
Standbilds von vorn (img/spieler/maedchen.webp, Spitze bei 37 %) unverändert ausgeschnitten, auf die Größe der Vorlage gebracht und vor Schal und Schulter
gesetzt; oben geht er weich in den sichtbaren Zopf der Vorlage über. Die Spitze liegt danach bei 37 % der Figurhöhe.
Aufruf: python3 zopf_vorlage_vorn.py <standbild.webp> <vorlage.png> <aus.png> [--x X] [--oben Y]
  --x    Spalte der Zopfmitte in der Vorlage auf Höhe der Übergangszone (Standard 124)
  --oben Zeile der Vorlage, in der die Zopfzeile 100 des Standbilds liegt (Standard 230)"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter

def opt(k, d):
    return type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d

st, vl, aus = sys.argv[1:4]
X = opt('--x', 124.0); OBEN = opt('--oben', 230)
s = Image.open(st).convert('RGBA'); v = Image.open(vl).convert('RGBA'); a = np.asarray(s).astype(float)
r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
haar = (al > 40) & (g <= r + 8) & ((r + g + b) / 3 < 125); band = (al > 40) & (r > g + 45) & (r > 110) & (b < 110)
poly = Image.new('L', s.size, 0)
ImageDraw.Draw(poly).polygon([(84, 100), (107, 100), (107, 128), (104, 131), (104, 138), (97, 142), (97, 176), (95, 178), (95, 187), (80, 187), (80, 100)], fill=255)
m = ((haar | band) & (np.asarray(poly) > 0))
m = np.asarray(Image.fromarray(m.astype('uint8') * 255, 'L').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))) > 0
mm = Image.fromarray(m.astype('uint8') * 255, 'L').filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
ov = s.copy(); ov.putalpha(Image.fromarray((np.asarray(s)[..., 3].astype(float) * np.asarray(mm) / 255).astype('uint8'), 'L'))
ys, xs = np.where(m); y0, y1 = 100, ys.max() + 2
box = (60, y0, 130, y1)
ov = ov.crop(box)
F = 1157 / 496.0    # Figurhöhe der Vorlage (8 bis 1165) durch die des Standbilds
ov = ov.resize((int(round(ov.width * F)), int(round(ov.height * F))), Image.LANCZOS)
# Mitte des Zopfs im Standbild auf Zeile 110 -> auf X in der Vorlage
cx = np.where(m[110])[0].mean() - 60
px = int(round(X - cx * F)); py = OBEN
# oben weich einblenden (15 Zeilen), damit der Übergang zum sichtbaren Zopf der Vorlage nicht als Kante steht
oa = np.asarray(ov).copy(); ramp = np.clip(np.arange(oa.shape[0]) / 18.0, 0, 1)[:, None]
oa[..., 3] = (oa[..., 3] * ramp).astype('uint8'); ov = Image.fromarray(oa, 'RGBA')
bild = v.copy(); bild.alpha_composite(ov, (px, py)) if px >= 0 else bild.paste(ov, (px, py), ov)
bild.save(aus)
ys_ = np.where(np.asarray(ov)[..., 3] > 128)[0]
print('Zopfspitze in Zeile %d der Vorlage (%.1f %% der Figurhöhe 8..1165)' % (py + ys_.max(), (py + ys_.max() - 8) / 11.57))
