"""Stimmschlüssel und Stimmgabel aus einem Bild vor Magenta freistellen und trennen (19.12.2026).
Aufruf: python3 -I stimmgeraete.py <geraete-mag.png> <img/gegenstaende>
Deckkraft aus dem Abstand zu Magenta (wie gegenstaende-blatt.py), Magentastich am Rand entfernt.
Der Drehpunkt des Schlüssels ist die Mitte der Vierkant-Aufnahme: das ist das Loch (Magenta, das nicht mit dem Rand
zusammenhängt). Ausgabe der Maße und des Drehpunkts in Pixeln und Prozent des fertigen Bilds."""
import sys, numpy as np
from PIL import Image, ImageFilter
import cv2
quelle, ziel = sys.argv[1], sys.argv[2]
im = Image.open(quelle).convert('RGB'); a = np.asarray(im, float); H, W = a.shape[:2]
r, g, b = a[..., 0], a[..., 1], a[..., 2]
mag = np.clip((np.minimum(r, b) - g) / 150, 0, 1)
alpha = 1 - np.clip((mag - .25) / .5, 0, 1)
fest = alpha > .5
dil = cv2.dilate(fest.astype(np.uint8), np.ones((13, 13), np.uint8))
n, lab, stat, _ = cv2.connectedComponentsWithStats(dil)
ids = sorted(range(1, n), key=lambda i: -stat[i, cv2.CC_STAT_AREA])[:2]
ids.sort(key=lambda i: stat[i, cv2.CC_STAT_LEFT])   # links Schlüssel, rechts Gabel
teile = [((slice(stat[i, 1], stat[i, 1] + stat[i, 3]), slice(stat[i, 0], stat[i, 0] + stat[i, 2])), i) for i in ids]
GRENZE = {'stimmschluessel': 480, 'stimmgabel': 360}
for (sl, idx), name in zip(teile, ['stimmschluessel', 'stimmgabel']):
    rand = 10
    y0, y1 = max(0, sl[0].start - rand), min(H, sl[0].stop + rand); x0, x1 = max(0, sl[1].start - rand), min(W, sl[1].stop + rand)
    al = alpha[y0:y1, x0:x1]; st = a[y0:y1, x0:x1].copy()
    kante = (al < .98)[..., None]; gr = st[..., 1:2]
    st = np.where(kante, np.concatenate([np.minimum(st[..., 0:1], gr + 40), gr, np.minimum(st[..., 2:3], gr + 40)], axis=2), st)
    voll = np.dstack([st, al * 255]).astype(np.uint8)
    bild = Image.fromarray(voll, 'RGBA')
    f = GRENZE[name] / max(bild.size)
    klein = bild.resize((round(bild.size[0] * f), round(bild.size[1] * f)), Image.LANCZOS)
    klein.save(f'{ziel}/{name}.webp', quality=88, method=6)
    print(name, klein.size)
    if name == 'stimmschluessel':
        # Loch: Hintergrund, der nicht mit dem Rand zusammenhängt
        offen = al < .5
        m, l2 = cv2.connectedComponents(offen.astype(np.uint8), connectivity=4)
        rand_ids = set(np.unique(np.concatenate([l2[0], l2[-1], l2[:, 0], l2[:, -1]])))
        loecher = [(l2 == i) for i in range(1, m) if i not in rand_ids and (l2 == i).sum() > 30]
        loch = max(loecher, key=lambda x: x.sum()); ys, xs = np.where(loch)
        cx, cy = xs.mean() * f, ys.mean() * f
        print('Drehpunkt (Mitte der Vierkant-Aufnahme): %.1f / %.1f Pixel (%.1f %% / %.1f %%)' % (cx, cy, 100 * cx / klein.size[0], 100 * cy / klein.size[1]))
        print('Loch %.0f x %.0f Pixel' % ((xs.max() - xs.min()) * f, (ys.max() - ys.min()) * f))
