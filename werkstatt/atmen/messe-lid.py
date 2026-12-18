"""Erzeugt den Lidschlag-Ausschnitt fuer Pip (Weg i) aus der Ruhe-Bildfolge img/anim/fig/pip-ruhe.webp (Bild 5, Auge zu).
Ausrichtung des Bilds an das Standbild img/fig/pip.webp: erst ueber Gesicht und Stirn (affin, ECC), dann je Auge ein kleiner Feinabgleich
(Verschiebung) am Ring um das Auge (das Auge selbst ist ja verschieden). Ausgabe: werkstatt/atmen/medien/pip-lid.webp (Ausschnitt in Standbild-Pixeln,
weiche Kante) und die Lage auf der Standardausgabe. Aufruf im Ordner des Projekts: python3 werkstatt/atmen/messe-lid.py [Vorschau.png]"""
import sys
import cv2
import numpy as np
from PIL import Image

STAND = 'img/fig/pip.webp'
FOLGE = 'img/anim/fig/pip-ruhe.webp'
BILD = 5
OUT = 'werkstatt/atmen/medien/pip-lid.webp'
# Augenfelder im Standbild (x0, y0, x1, y1), aus dem Raster gelesen
AUGEN = [(198, 134, 242, 180), (292, 130, 324, 170)]
RAND = 4  # Pixel Rand um das Feld fuer den Ausschnitt

st = np.array(Image.open(STAND).convert('RGBA')).astype(np.float32)
fw = Image.open(FOLGE).width // 8
fr = np.array(Image.open(FOLGE).convert('RGBA'))[:, BILD * fw:(BILD + 1) * fw].astype(np.float32)


def flach(a):
    al = a[:, :, 3:4] / 255
    return a[:, :, :3] * al + 200 * (1 - al)


def grau(a):
    return cv2.cvtColor(flach(a).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)


sg, fg = grau(st), grau(fr)
m = np.zeros(fg.shape, np.uint8)
m[60:290, 150:350] = 1
W = np.array([[640 / 620, 0, 6], [0, 640 / 620, 0]], np.float32)
crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 500, 1e-6)
cc, W = cv2.findTransformECC(cv2.GaussianBlur(sg, (0, 0), 1.5), cv2.GaussianBlur(fg, (0, 0), 1.5), W, cv2.MOTION_AFFINE, crit, m, 5)
print('global ECC', round(float(cc), 3), W.round(3).tolist())


def warp(Wm):
    return cv2.warpAffine(fr, Wm, (st.shape[1], st.shape[0]), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)


x0 = min(a[0] for a in AUGEN) - RAND
y0 = min(a[1] for a in AUGEN) - RAND
x1 = max(a[2] for a in AUGEN) + RAND
y1 = max(a[3] for a in AUGEN) + RAND
patch = np.zeros((y1 - y0, x1 - x0, 4), np.float32)
for (ax0, ay0, ax1, ay1) in AUGEN:
    # Ring um das Auge als Feinabgleich (Verschiebung)
    ring = np.zeros(sg.shape, np.uint8)
    ring[ay0 - 14:ay1 + 14, ax0 - 14:ax1 + 14] = 1
    ring[ay0 - 2:ay1 + 2, ax0 - 2:ax1 + 2] = 0
    W2 = W.copy()
    # Feinabgleich als Verschiebung im Standbild: Eingabebild ist hier das umgerechnete Folgenbild
    wg = grau(warp(W))
    T = np.eye(2, 3, dtype=np.float32)
    try:
        cc2, T = cv2.findTransformECC(cv2.GaussianBlur(sg, (0, 0), 1.0), cv2.GaussianBlur(wg, (0, 0), 1.0), T, cv2.MOTION_TRANSLATION, crit, ring, 3)
    except cv2.error:
        cc2, T = 0, np.eye(2, 3, dtype=np.float32)
    print('Auge', (ax0, ay0), 'Feinabgleich', round(float(cc2), 3), T[:, 2].round(2).tolist())
    loc = cv2.warpAffine(warp(W), T, (st.shape[1], st.shape[0]), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    mask = np.zeros(sg.shape, np.float32)
    cx, cy = (ax0 + ax1) / 2, (ay0 + ay1) / 2
    cv2.ellipse(mask, (int(cx), int(cy)), (int((ax1 - ax0) / 2), int((ay1 - ay0) / 2)), 0, 0, 360, 1.0, -1)
    mask = cv2.GaussianBlur(mask, (0, 0), 2.5)
    mask = np.clip(mask * 1.15, 0, 1)
    sub = loc[y0:y1, x0:x1]
    a = mask[y0:y1, x0:x1] * (sub[:, :, 3] / 255)
    take = a > patch[:, :, 3]
    patch[take, :3] = sub[take, :3]
    patch[take, 3] = a[take]
out = np.dstack([patch[:, :, :3], patch[:, :, 3] * 255]).astype(np.uint8)
Image.fromarray(out, 'RGBA').save(OUT, lossless=True)
print('Ausschnitt x', x0, 'y', y0, 'b', x1 - x0, 'h', y1 - y0)
if len(sys.argv) > 1:
    bg = Image.open(STAND).convert('RGBA')
    p = Image.fromarray(out, 'RGBA')
    z = bg.copy()
    z.alpha_composite(p, (x0, y0))
    bg2 = Image.new('RGBA', bg.size, (200, 200, 200, 255))
    bg3 = Image.new('RGBA', bg.size, (200, 200, 200, 255))
    bg2.alpha_composite(bg)
    bg3.alpha_composite(z)
    k = 4
    box = (150, 100, 350, 200)
    o = Image.new('RGB', ((box[2] - box[0]) * k, (box[3] - box[1]) * k * 2))
    o.paste(bg2.convert('RGB').crop(box).resize(((box[2] - box[0]) * k, (box[3] - box[1]) * k), Image.LANCZOS), (0, 0))
    o.paste(bg3.convert('RGB').crop(box).resize(((box[2] - box[0]) * k, (box[3] - box[1]) * k), Image.LANCZOS), (0, (box[3] - box[1]) * k))
    o.save(sys.argv[1])
