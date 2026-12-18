"""Zopf der Rückenansicht kürzen, ohne neu zu malen: den Mantel und den Riemen hinter der alten Zopfspitze wieder aufbauen,
dann die Zopfspitze (Band und Quaste) unverändert um dy Pixel nach oben setzen. Gilt für img/spieler/maedchen-rueck.webp (300×500).
Aufruf: python3 zopf_kuerzen.py <ein> <aus> <dy>   (dy negativ, höchstens -22: darüber liegt der Schal)"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
ein, aus, dy = sys.argv[1], sys.argv[2], int(sys.argv[3]); assert -22 <= dy < 0
o = Image.open(ein).convert('RGBA'); a = np.asarray(o).astype(float); rng = np.random.default_rng(7)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
POLY = [(139, 160), (162, 160), (164, 174), (163, 188), (158, 203), (148, 206), (140, 194), (138, 176)]   # Band und Quaste
haar = ((g <= r + 6) & ((r + g + b) / 3 < 118)) | ((r > g + 45) & (r > 110))
poly = Image.new('L', o.size, 0); ImageDraw.Draw(poly).polygon(POLY, fill=255)
spitze = (np.asarray(poly) > 0) & haar
spitze = np.asarray(Image.fromarray(spitze.astype('uint8') * 255, 'L').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))) > 0   # einzelne Punkte (Mantellinien) fallen weg
# 1. Mantel hinter der alten Spitze: Zeilenfarbe aus dem Mantel rechts daneben (ohne Riemen und Linien), leichte Körnung
weg = np.asarray(Image.fromarray(spitze.astype('uint8') * 255, 'L').filter(ImageFilter.MaxFilter(7))) > 0
neu = a.copy(); koernung = np.asarray(Image.fromarray((rng.normal(0, 1, o.size[::-1]) * 40 + 128).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1))).astype(float) - 128
ys, xs = np.where(weg)
for y in range(ys.min(), ys.max() + 1):
    z = a[y, 170:194, :3]; gr = z[(z[:, 1] > z[:, 0] + 8) & (z.sum(axis=1) / 3 > 55)]
    farbe = np.median(gr, axis=0) if len(gr) > 4 else np.median(a[y, 200:212, :3], axis=0)
    for x in xs[ys == y]: neu[y, x, :3] = farbe + 0.5 * koernung[y, x]
bild = Image.fromarray(np.clip(neu, 0, 255).astype('uint8'), 'RGBA')
# 2. Riemen der Tasche durchziehen (vierfach überabgetastet, damit die Kanten weich sind)
def riemen_mitte(y):
    xs_ = [x for x in range(120, 200) if a[y, x, :3].mean() > 120 and abs(a[y, x, 0] - a[y, x, 1]) < 30 and a[y, x, 3] > 200 and not (a[y, x, 0] > a[y, x, 1] + 40)]
    return float(np.mean(xs_)) if xs_ else None
p2 = (riemen_mitte(214), 214.0); x1 = riemen_mitte(146); p1 = (x1 if x1 else p2[0] + 0.59 * 68, 146.0)
hell = tuple(int(v) for v in np.median(a[212:216, int(p2[0]) - 1:int(p2[0]) + 2, :3].reshape(-1, 3), axis=0)); dunkel = (58, 46, 38)
gross = Image.new('RGBA', (o.width * 4, o.height * 4), (0, 0, 0, 0)); d = ImageDraw.Draw(gross); q = lambda p: (p[0] * 4 + 2, p[1] * 4 + 2)
d.line([q(p1), q(p2)], fill=dunkel + (255,), width=30); d.line([q(p1), q(p2)], fill=hell + (255,), width=20)
riemen = gross.resize(o.size, Image.LANCZOS); rm = Image.fromarray((weg * 255).astype('uint8'), 'L')
bild.paste(riemen, (0, 0), Image.composite(riemen.getchannel('A'), Image.new('L', o.size, 0), rm))
rand = Image.fromarray((weg * 255).astype('uint8'), 'L').filter(ImageFilter.GaussianBlur(0.8)); bild = Image.composite(bild.filter(ImageFilter.GaussianBlur(0.3)), o, rand)
# 3. Zopfspitze unverändert nach oben
mm = Image.fromarray(spitze.astype('uint8') * 255, 'L').filter(ImageFilter.GaussianBlur(0.5))
oben = Image.new('RGBA', o.size, (0, 0, 0, 0)); oben.paste(o, (0, dy)); ms = Image.new('L', o.size, 0); ms.paste(mm, (0, dy)); bild.paste(oben, (0, 0), ms)
e = np.asarray(bild).copy(); e[..., 3] = np.asarray(o)[..., 3]; Image.fromarray(e, 'RGBA').save(aus)
ys2 = np.where(spitze)[0]; print('Spitze vorher bei %.1f %%, jetzt %.1f %% der Körperhöhe' % ((ys2.max() - 2) / 4.96, (ys2.max() + dy - 2) / 4.96))
