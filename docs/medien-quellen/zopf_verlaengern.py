"""Zopf einer Figur verlängern, ohne neu zu malen (Gegenstück zu zopf_kuerzen.py).
Die Zopfspitze (Band und Quaste) wird unverändert um n Pixel nach unten gesetzt (und der Neigung des Zopfs folgend seitlich versetzt).
Die Lücke füllt das Flechtmuster: das Glied (Länge P) direkt über dem Band wird wiederholt, so dass das Muster durchläuft.
Was die neue Spitze verdeckt, wird überdeckt; wo die alte Spitze liegen bliebe, wird der Hintergrund aus den Zeilen darunter ergänzt.
Mit negativem n wird gekürzt (ein Stück Zopf über dem Band fällt weg, die Spitze rückt nach oben; nur für frei hängende Spitzen mit --luft).
Alpha und Bildgröße bleiben; ragt der Zopf über den bisherigen Umriss hinaus, wandert die Deckung mit.

Aufruf: python3 zopf_verlaengern.py <ein> <aus> --spitze X0,X1,YBAND,YENDE --n N [--poly "x,y;x,y;..."] [--glied P] [--neigung S] [--luft] [--stauchen]
  --spitze  Spalten X0..X1 (um den Zopf, ohne Schal und Mantelkante soweit möglich), YBAND = oberste Zeile des roten Bands, YENDE = unterste Zeile der Quaste
  --poly    Vieleck um Band und Quaste (Bildpunkte): nur darin liegt die Spitze; alles darin wird beim Entfernen der alten Spitze aus den Zeilen darunter ergänzt.
            Ohne Angabe gilt das Rechteck der Angabe --spitze. Das Vieleck hält Mantellinien neben der Quaste aus der Spitze heraus.
  --n       um so viele Pixel nach unten (Bildpunkte der Datei)
  --luft    die Spitze hängt frei in der Luft (Seitenansicht): der alte Platz wird durchsichtig statt aus den Zeilen darunter ergänzt
  --glied   Länge eines Flechtglieds in Pixeln (Standard 12); wird gebraucht, um das Muster fortzusetzen
  --stauchen nur wenn n <= P: ein einziges Glied, auf n Zeilen gestaucht, statt es zu wiederholen (Hals trifft auf Hals, keine Naht)
  --versatz seitlicher Versatz je Glied (Standard: so, dass die Kopie an die Zeile über dem Band anschließt)
  --neigung seitlicher Versatz je Pixel nach unten (negativ = nach links); Standard: aus dem Zopf über dem Band gemessen
Das Maß (Spitze bei 37 % der Figurhöhe) misst zopf_messen.py."""
import sys, numpy as np
from PIL import Image, ImageFilter

def opt(k, d=None):
    return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d

ein, aus = sys.argv[1], sys.argv[2]
X0, X1, YB, YE = [int(v) for v in opt('--spitze').split(',')]
N = int(opt('--n')); P = int(opt('--glied', 12))
o = Image.open(ein).convert('RGBA'); a = np.asarray(o).astype(float)
H, W = a.shape[:2]
r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
haar = (al > 40) & (g <= r + 8) & ((r + g + b) / 3 < 125)
band = (al > 40) & (r > g + 45) & (r > 110) & (b < 110)
box = np.zeros((H, W), bool); box[:, X0:X1 + 1] = True

def verbreitern(m, k):           # Maske um k Pixel vergrößern (k ungerade Filtergröße)
    return np.asarray(Image.fromarray(m.astype('uint8') * 255, 'L').filter(ImageFilter.MaxFilter(k))) > 0
def weich(m, s):
    return Image.fromarray(m.astype('uint8') * 255, 'L').filter(ImageFilter.GaussianBlur(s))

# 1. Spitze: Haar und Band in der Box ab der Bandzeile; einzelne Punkte (Mantellinien) fallen weg
from PIL import ImageDraw
poly = Image.new('L', (W, H), 0)
if opt('--poly'):
    ImageDraw.Draw(poly).polygon([tuple(int(v) for v in pt.split(',')) for pt in opt('--poly').split(';')], fill=255)
else:
    ImageDraw.Draw(poly).rectangle([X0, YB, X1, YE], fill=255)
poly = np.asarray(poly) > 0
spitze = (haar | band) & poly
spitze = np.asarray(Image.fromarray(spitze.astype('uint8') * 255, 'L').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))) > 0
spitze_m = verbreitern(spitze, 3)     # einschließlich der halbdeckenden Randpunkte

# 2. Neigung des Zopfs über dem Band (Schwerpunkt je Zeile des Haars in den 2P Zeilen darüber)
def mitte(y):
    xs = np.where((haar & box)[y])[0]
    return xs.mean() if len(xs) else None
if opt('--neigung') is not None:
    s = float(opt('--neigung'))
else:
    ys = [y for y in range(YB - 2 * P, YB - 1) if mitte(y) is not None]
    s = float(np.polyfit(ys, [mitte(y) for y in ys], 1)[0]) if len(ys) > 5 else 0.0
# seitlicher Versatz je Glied: so, dass die oberste Zeile der Kopie genau an die Zeile über dem Band anschließt
m1, m0 = mitte(YB - 1), mitte(YB - P)
dxg = (m1 - m0) if (m1 is not None and m0 is not None and opt('--neigung') is None) else s * P
dxg = float(opt('--versatz', dxg))
print('Neigung %.3f Pixel je Zeile, Versatz je Glied %.2f' % (s, dxg))

# 3. alte Spitze entfernen: Haar und Band (etwas größer) und halbdurchsichtige Ränder im Vieleck, Hintergrund aus den Zeilen darunter holen
sperr = poly | spitze_m
weg = verbreitern(spitze_m, 5) & (poly | verbreitern(poly, 3)) | (poly & (al < 250))
weg[:YB] = False
neu = a.copy()
ys, xs = np.where(weg)
luft = '--luft' in sys.argv       # die Spitze hängt frei in der Luft: der Hintergrund ist durchsichtig (Mantelpixel bleiben)
for y, x in zip(ys, xs):
    if luft:
        if not (al[y, x] > 200 and g[y, x] > r[y, x] + 8 and not haar[y, x]):
            neu[y, x] = (0, 0, 0, 0)
        continue
    for k in range(1, 80):
        if y + k < H and not weg[y + k, x] and not sperr[y + k, x]:
            neu[y, x] = a[y + k, x]; break
    else:
        neu[y, x] = (0, 0, 0, 0)
basis = Image.fromarray(np.clip(neu, 0, 255).astype('uint8'), 'RGBA')

if N < 0:
    # Kürzen: Zeilen YB+N .. YB-1 über dem Band fallen weg (alles darin, was nicht Mantel ist), die Spitze rückt um N nach oben
    M = -N
    bild_arr = np.asarray(basis).copy()
    for y in range(YB - M, YB):
        for x in range(X0, X1 + 1):
            if not (bild_arr[y, x, 3] > 200 and g[y, x] > r[y, x] + 8 and not haar[y, x]): bild_arr[y, x] = (0, 0, 0, 0)
    bild = Image.fromarray(bild_arr, 'RGBA')
    mc_, mt_ = mitte(YB - M - 1), mitte(YB)
    dx = int(round(mc_ - mt_)) if (mc_ is not None and mt_ is not None) else 0
    sm = weich(spitze_m, 0.5)
    sp = o.copy(); sp.putalpha(Image.fromarray((np.asarray(o)[..., 3].astype(float) * np.asarray(sm) / 255).astype('uint8'), 'L'))
    neu_spitze = Image.new('RGBA', o.size, (0, 0, 0, 0)); neu_spitze.paste(sp, (dx, N))
    bild.alpha_composite(neu_spitze)
    YJ = YB - M
    y0, y1 = YJ - 3, YJ + 8
    fenster = np.asarray(bild).copy(); dk = Image.fromarray(fenster[y0 - 6:y1 + 6, :, 3], 'L')
    dk2 = np.asarray(dk.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))).astype(int)[6:-6]
    fenster[y0:y1, :, 3] = np.minimum(fenster[y0:y1, :, 3].astype(int), dk2).astype('uint8')
    Image.fromarray(fenster, 'RGBA').save(aus)
    ys2 = np.where(spitze)[0]
    print('Spitze vorher bei Zeile %d, jetzt %d (n=%d, dx=%d)' % (ys2.max(), ys2.max() + N, N, dx))
    sys.exit(0)

# 4. Lücke: Flechtglieder (die P Zeilen über dem Band) wiederholen, Kante weich
glied = (haar & box).copy(); glied[:YB - P] = False; glied[YB:] = False
gm = np.asarray(weich(verbreitern(glied, 3), 0.7)).astype(float) / 255
# oben und unten ohne Weichzeichnen der Schnittkante: die Randzeilen der Glieder mit sich selbst verlängern, dann abschneiden
ext = verbreitern(np.pad(glied[YB - P:YB], ((3, 3), (0, 0)), mode='edge'), 3)
gm = np.asarray(weich(ext, 0.7)).astype(float)[3:-3] / 255
gfull = np.zeros((H, W)); gfull[YB - P:YB] = gm
glied_m = Image.fromarray((gfull * 255).astype('uint8'), 'L')
glied_bild = o.copy(); glied_bild.putalpha(Image.fromarray((np.asarray(o)[..., 3].astype(float) * np.asarray(glied_m) / 255).astype('uint8'), 'L'))
bild = basis.copy()
def versetzt(img, dx, dy):
    return img.transform(img.size, Image.AFFINE, (1, 0, -dx, 0, 1, -dy), Image.BICUBIC)
stauchen = '--stauchen' in sys.argv and N <= P
if stauchen:
    # ein einziges Glied, senkrecht auf N Zeilen gestaucht (Glieder werden zum Ende hin ohnehin kürzer): von Hals zu Hals, ohne Naht
    streifen = glied_bild.crop((0, YB - P, W, YB)).resize((W, N), Image.LANCZOS)
    ebene = Image.new('RGBA', o.size, (0, 0, 0, 0)); ebene.paste(streifen, (0, YB))
    dxc = (m1 - m0) if (m1 is not None and m0 is not None) else 0.0
    ebene = versetzt(ebene, dxc, 0)
    bild.alpha_composite(ebene)
    mb = mitte(YB)
    dx_spitze = int(round(m1 + dxc - mb)) if mb is not None else int(round(dxc))
else:
    k = 1
    while (k - 1) * P < N:
        t = versetzt(glied_bild, dxg * k, k * P)
        bild.alpha_composite(t)         # Stück k liegt in den Zeilen YB+(k-1)P .. YB+kP; was unter die Spitze rutscht, überdeckt sie
        k += 1
    dx_spitze = int(round(dxg * N / P))
# nur die Zeilen bis zur neuen Bandzeile bleiben von den Gliedern (der Rest liegt unter der neuen Spitze)
# 5. Spitze unverändert nach unten setzen (ganzzahlig)
dx = dx_spitze
sm = weich(spitze_m, 0.5)
sp = o.copy(); sp.putalpha(Image.fromarray((np.asarray(o)[..., 3].astype(float) * np.asarray(sm) / 255).astype('uint8'), 'L'))
neu_spitze = Image.new('RGBA', o.size, (0, 0, 0, 0)); neu_spitze.paste(sp, (dx, N))
# Glieder unterhalb der neuen Bandzeile wegschneiden (sonst ragen sie unter der Spitze hervor)
bild_arr = np.asarray(bild).copy()
bild_arr[YB + N:, X0 - 30:X1 + 31] = np.asarray(basis)[YB + N:, X0 - 30:X1 + 31]
bild = Image.fromarray(bild_arr, 'RGBA'); bild.alpha_composite(neu_spitze)
# Naht über dem Band: dünne Zacken (Ränder der Flechtlinien, die an der Naht etwas überstehen) mit einer Öffnung der Deckung entfernen
y0, y1 = YB - 3, YB + 8
fenster = np.asarray(bild).copy(); dk = Image.fromarray(fenster[y0 - 6:y1 + 6, :, 3], 'L')
dk2 = np.asarray(dk.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))).astype(int)[6:-6]
fenster[y0:y1, :, 3] = np.minimum(fenster[y0:y1, :, 3].astype(int), dk2).astype('uint8')
bild = Image.fromarray(fenster, 'RGBA')
bild.save(aus)
ys2 = np.where(spitze)[0]
print('Spitze vorher bei Zeile %d, jetzt %d (n=%d, dx=%d)' % (ys2.max(), ys2.max() + N, N, dx))
