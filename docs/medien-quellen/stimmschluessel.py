"""Neuer Stimmschlüssel (schlank, T-Griff) vor Magenta freistellen und auf die Fläche 480x267 setzen (19.12.2026).
Aufruf: python3 -I stimmschluessel.py <schluessel-neu-mag.png> <img/gegenstaende/stimmschluessel.webp>
Freistellen wie stimmgeraete.py (Deckkraft aus dem Abstand zu Magenta). Der Drehpunkt (Mitte der Vierkant-Aufnahme,
das Loch) wird gemessen und genau auf 8,2 % / 51,2 % der Fläche gelegt (39,36 / 136,7 Pixel); der Maßstab ist so
gewählt, dass der Griff in die Fläche passt."""
import sys, numpy as np, cv2
from PIL import Image
quelle, ziel = sys.argv[1], sys.argv[2]
B, Hh = 480, 267; PX, PY = 0.082 * B, 0.512 * Hh
a = np.asarray(Image.open(quelle).convert('RGB'), float); H, W = a.shape[:2]
r, g, b = a[..., 0], a[..., 1], a[..., 2]
alpha = 1 - np.clip((np.clip((np.minimum(r, b) - g) / 150, 0, 1) - .25) / .5, 0, 1)
kante = (alpha < .98)[..., None]; gr = g[..., None]
st = np.where(kante, np.concatenate([np.minimum(r[..., None], gr + 40), gr, np.minimum(b[..., None], gr + 40)], axis=2), a)
# Loch: Hintergrund, der nicht mit dem Rand zusammenhängt
m, lab = cv2.connectedComponents((alpha < .5).astype(np.uint8), connectivity=4)
rand = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
loecher = [(lab == i) for i in range(1, m) if i not in rand and (lab == i).sum() > 30]
loch = max(loecher, key=lambda x: x.sum()); ys, xs = np.where(loch); cx, cy = xs.mean(), ys.mean()
ys2, xs2 = np.where(alpha > .5); x0, x1, y0, y1 = xs2.min() - 6, xs2.max() + 6, ys2.min() - 6, ys2.max() + 6
# Maßstab: vom Drehpunkt bis zum rechten Ende des Griffs 436 Pixel (4 Pixel Rand rechts), Höhe darf nicht über die Fläche
s = min((B - PX - 4) / (xs2.max() - cx), (Hh / 2 - 4) / max(cy - ys2.min(), ys2.max() - cy))
voll = Image.fromarray(np.dstack([st, alpha * 255]).astype(np.uint8), 'RGBA')
klein = voll.resize((round(W * s), round(H * s)), Image.LANCZOS)
fl = Image.new('RGBA', (B, Hh), (0, 0, 0, 0))
ox, oy = round(PX - cx * s), round(PY - cy * s)
fl.alpha_composite(klein, (ox, oy)) if ox >= 0 and oy >= 0 else fl.paste(klein.crop((max(0, -ox), max(0, -oy), klein.width, klein.height)), (max(0, ox), max(0, oy)))
fl.save(ziel, quality=88, method=6)
# Kontrolle am fertigen Bild
a2 = np.asarray(fl).astype(float); al = a2[..., 3] < 128
m2, l2 = cv2.connectedComponents(al.astype(np.uint8), connectivity=4)
rd = set(np.unique(np.concatenate([l2[0], l2[-1], l2[:, 0], l2[:, -1]])))
lo = max([(l2 == i) for i in range(1, m2) if i not in rd and (l2 == i).sum() > 5], key=lambda x: x.sum()); yy, xx = np.where(lo)
print('Maßstab %.3f, Fläche %dx%d' % (s, B, Hh))
print('Drehpunkt neu gemessen: %.1f / %.1f Pixel (%.1f %% / %.1f %%)' % (xx.mean(), yy.mean(), 100 * xx.mean() / B, 100 * yy.mean() / Hh))
ys3, xs3 = np.where(a2[..., 3] > 128); print('belegt x %d..%d, y %d..%d' % (xs3.min(), xs3.max(), ys3.min(), ys3.max()))
