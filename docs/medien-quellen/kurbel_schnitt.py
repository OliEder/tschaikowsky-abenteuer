"""Kurbelarm: freistellen (Magenta), die lange Schaftmitte herausnehmen und auf die Größe der Nabe im Hintergrund bringen.
Aufruf: kurbel_schnitt.py roh.png ziel.webp NABENDURCHMESSER ABSTAND_DREHPUNKT_BIS_GRIFFENDE"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from freistellen import frei, beschneiden, skal
from PIL import Image
roh, ziel, nabe, laenge = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
im = beschneiden(frei(roh)); a = np.asarray(im); al = a[..., 3] > 24
b = al.sum(1)                                   # Breite je Zeile
H = im.height
# Scheibe unten: Zeilen mit großer Breite im unteren Fünftel
unten = np.arange(H) > H * 0.8
d_scheibe = b[unten].max(); ys = np.where(unten & (b > d_scheibe * 0.97))[0]
cy = (ys.min() + ys.max()) / 2   # Mittelpunkt der Scheibe (Drehpunkt)
# Schaft: Zeilen deren Breite < 55 % der Scheibe, zwischen Griff und Scheibe
schaft = np.where((b < d_scheibe * 0.55) & (np.arange(H) > H * 0.25) & (np.arange(H) < cy - d_scheibe * 0.6))[0]
s0, s1 = schaft.min() + 20, schaft.max() - 20
f = nabe / d_scheibe                             # Maßstab auf Nabengröße
# gewünschte Länge (Drehpunkt bis Griffende) in Originalpixeln
soll = laenge / f; ist = cy - 0; weg = int(ist - soll)
# Schnittstellen suchen, an denen die Zeilen beiderseits gleich aussehen (keine Naht im Verlauf des Messings)
af = a.astype(float)
def zeile(y):
    r = af[y - 3:y + 4, :, :]; return r
best = (1e18, 0, 0)
for z0 in range(s0, s1 - weg):
    z1 = z0 + weg
    if z1 > s1: break
    d = np.abs(af[z0 - 1:z0 + 1].mean(0) - af[z1:z1 + 2].mean(0)).mean()
    if d < best[0]: best = (d, z0, z1)
_, z0, z1 = best
W = 80; t = np.linspace(0, 1, W)[:, None, None]
pm = af.copy(); pm[..., :3] *= pm[..., 3:] / 255
mix = (1 - t) * pm[z0 - W:z0] + t * pm[z1 - W:z1]
mix[..., :3] = np.where(mix[..., 3:] > 0, mix[..., :3] * 255 / np.maximum(mix[..., 3:], 1), 0)
neu = np.concatenate([a[:z0 - W], np.clip(mix, 0, 255).astype(np.uint8), a[z1:]], axis=0)
print('Naht bei', z0, z1, 'Unterschied', round(best[0], 2))
# Naht verwischen: Schaft ist gleichmäßig; kleine Überblendung
im2 = Image.fromarray(neu, 'RGBA'); cy2 = cy - weg
out = skal(im2, int(round(im2.height * f)))
cy_aus = cy2 * f; cx_aus = (np.where(np.asarray(im2)[int(cy2)][..., 3] > 24)[0].mean()) * f
out.save(ziel, quality=90, method=6)
print(ziel, out.size, 'Drehpunkt (x,y)=', round(cx_aus, 1), round(cy_aus, 1), 'Scheibe', round(d_scheibe * f, 1), 'Entfernt', weg, 'Zeilen')
