"""Zopf des Mädchens in allen Ansichten messen (Maß: Spitze bei 37 % der Figurhöhe, erlaubt 36 bis 38 %).
Jede Ansicht wird auf den Kasten der Figur zugeschnitten (Deckung > 24), die Höhe des Kastens ist 100 %. Die Zopfspitze ist das unterste Haar
unter dem roten Band; das Band wird in einem je Ansicht von Hand gesetzten Suchfenster (Anteile von Breite und Höhe des Kastens) gesucht, das Haar von dort
nach unten verfolgt (Einzelheiten in spitze()). Halbautomatisch: Das Messblatt zeigt je Ansicht das Bild mit einer Marke an der gemessenen Zeile,
so dass man jeden Wert nachprüfen kann; ein Wert nahe der Fensterunterkante ist ein Zeichen, dass das Fenster zu weit ist.
Zahlen mit „h“ sind von Hand am Spitzenblatt abgelesen (Tabelle HAND), die übrigen vom Programm gefunden und am Messblatt geprüft.
Aufruf: python3 zopf_messen.py [blatt.jpg] [--wurzel ORDNER] [--hand] [--lupe lupe.jpg] [--spitzen 'Ansicht' blatt.jpg]   (druckt die Zahlen, schreibt das Messblatt; --lupe: zusätzlich je Bild ein vierfach vergrößerter Ausschnitt um die Spitze mit Marke, zum Nachprüfen)
Blatt: je Ansicht eine Spalte, obere Hälfte der Figur auf gleiche Höhe gebracht, Linien bei 30 % (blau), 35 % (grün), 40 % (rot), 37 % (gelb gestrichelt),
Marke (weiß) an der gemessenen Zeile; Zeile 1 erstes Bild, Zeile 2 das Bild mit der tiefsten Spitze (bei Standbildern leer)."""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter

WURZEL = sys.argv[sys.argv.index('--wurzel') + 1] if '--wurzel' in sys.argv else '.'
HANDAN = '--hand' in sys.argv      # Tabelle HAND anwenden (gilt nur für den Stand nach Welle 24)
LUPE = sys.argv[sys.argv.index('--lupe') + 1] if '--lupe' in sys.argv else None
SPITZEN = sys.argv[sys.argv.index('--spitzen') + 1] if '--spitzen' in sys.argv else None      # Name der Ansicht
SPITZEN_DATEI = sys.argv[sys.argv.index('--spitzen') + 2] if '--spitzen' in sys.argv else None
args = [a for a in sys.argv[1:] if not a.startswith('--') and a not in (WURZEL, LUPE, SPITZEN, SPITZEN_DATEI)]
BLATT = args[0] if args else 'zopf_messblatt.jpg'

# (Name, Datei, Bilder, Suchfenster (x0, x1, y0, y1) als Anteile des Kastens der Figur)
ANSICHTEN = [
    ('vorn (Standbild)',   'img/spieler/maedchen.webp',                        1, (0.06, 0.165, 0.25, 0.40), 'fenster'),
    ('links (Standbild)',  'img/spieler/maedchen-links.webp',                  1, (0.84, 0.97, 0.28, 0.395), 'fenster'),
    ('hinten (Standbild)', 'img/spieler/maedchen-rueck.webp',                 1, (0.44, 0.56, 0.28, 0.40), 'fenster', 5),
    ('Ruhe vorn',          'img/anim/spieler/maedchen-ruhe.webp',             8, (0.00, 0.33, 0.0, 0.43)),
    ('Lauf vorn',          'img/anim/spieler/maedchen-lauf-vorn.webp',        8, (0.00, 0.33, 0.0, 0.43)),
    ('Lauf rechts',        'img/anim/spieler/maedchen-lauf-rechts.webp',      8, (0.00, 0.45, 0.0, 0.43)),
    ('Lauf links',         'img/anim/spieler/maedchen-lauf-links.webp',        8, (0.72, 1.00, 0.28, 0.42), 'fenster'),
    ('Lauf hinten',        'img/anim/spieler/maedchen-lauf-hinten.webp',      8, (0.36, 0.54, 0.28, 0.395), 'fenster', 3),
    ('Ruhe hinten',        'img/anim/spieler/maedchen-rueck-ruhe.webp',       8, (0.36, 0.54, 0.28, 0.395), 'fenster', 3),
]
# Fenster je Bild einzeln überschreiben: FENSTER[(Name, Nummer)] = (x0, x1, y0, y1)
FENSTER = {}
# Von Hand abgelesen (Spitzenblatt: --spitzen, auf ±0,5 Punkte), wo das Programm an Riemen und Mantelkanten scheitert, die an die Spitze stoßen.
# Schlüssel (Ansicht, Bildnummer ab 1) -> Prozent der Figurhöhe. Stand 18.12.2026 (nach Welle 24).
HAND = {
    ('Ruhe vorn', 7): 36.5,
    **{('Lauf links', i + 1): v for i, v in enumerate([37.4, 36.8, 36.9, 37.0, 37.0, 37.3, 36.9, 37.5])},
    **{('Lauf hinten', i + 1): v for i, v in enumerate([36.5, 36.5, 36.0, 36.3, 35.9, 36.7, 37.0, 35.8])},
    **{('Ruhe hinten', i + 1): v for i, v in enumerate([36.3, 35.9, 36.0, 36.0, 36.7, 36.6, 35.7, 35.7])},
}

def kasten(im):
    return im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()

def dunkel(a):
    """Haarfarbe: dunkel (kein Kanal über 118) und nicht grünlich (Mantel); schließt das dunkle Rot des Bandrands und das Bordeaux des Haars von links ein"""
    r, g, b, al = (a[..., i].astype(int) for i in range(4))
    return (al > 100) & (np.maximum(np.maximum(r, g), b) <= 118) & (g <= r + 3)

def oeffnen(m, k):
    return np.asarray(Image.fromarray(m.astype('uint8') * 255, 'L').filter(ImageFilter.MinFilter(k)).filter(ImageFilter.MaxFilter(k))) > 0

def senkrecht_schliessen(m, L):
    """Lücken bis L Zeilen in senkrechter Richtung schließen (das rote Band unterbricht den Zopf)"""
    d = m.copy()
    for i in range(1, L + 1):
        d[i:] |= m[:-i]; d[:-i] |= m[i:]
    e = d.copy()
    for i in range(1, L + 1):
        e[i:] &= d[:-i] | ~d[i:]; 
    return d

def spitze(bild, fenster=None, modus='kette', ko=3):
    """(Anteil in Prozent, Zeile im Kasten, Kasten). Verfahren (der Zopf ist das dunkle Haar, das mit dem Kopfhaar zusammenhängt):
    1. dunkle Pixel (Haarfarbe, nicht grün); eine Öffnung (5 Pixel) entfernt Linien von Mantel, Riemen und Schal,
       der Zopf (breiter) bleibt;
    2. senkrechte Lücken bis 2,2 % der Figurhöhe werden geschlossen (das rote Band unterbricht den Zopf);
    3. vom Kopfhaar (obere 12 % des Kastens) aus wird der zusammenhängende Teil gefüllt; sein unterster Punkt in den oberen 55 % ist das Ende des Zopfs;
    4. die auslaufende Spitze (schmaler als die Öffnung) wird angehängt: weitere Zeilen, solange sie dunkle Pixel im Bereich der letzten Zeile haben und
       nicht breiter werden (höchstens 3 % der Höhe).
    Das Suchfenster (Anteile von Breite und Höhe des Kastens; Breite gilt unterhalb von 25 % der Höhe) schneidet die Fläche zu, in der gefüllt wird; es verhindert, dass
    der Zopf mit Mantelkanten oder dem Riemen verwechselt wird, die an ihn stoßen."""
    bb = kasten(bild); x0, y0, x1, y1 = bb; w, h = x1 - x0, y1 - y0
    a = np.asarray(bild.crop(bb)); dk = dunkel(a)
    fx0, fx1, fy0, fy1 = fenster if fenster else (0, 1, 0, 0.55)
    if modus == 'fenster':
        # enges Fenster von Hand um die Spitze: unterste Zeile mit mindestens 2 dunklen Pixeln (nach einer Öffnung mit 3 Pixeln); liegt der Wert an der
        # Unterkante des Fensters, ist das Fenster zu weit oder die Spitze liegt darunter
        m = oeffnen(dk, ko); f = np.zeros_like(m); f[int(fy0 * h):int(fy1 * h) + 1, int(fx0 * w):int(fx1 * w) + 1] = True
        zeilen = np.where((m & f).sum(axis=1) >= 2)[0]
        if not len(zeilen): return None, None, bb
        return 100.0 * zeilen.max() / h, int(zeilen.max()), bb
    fe = np.zeros_like(dk); fe[:int(fy1 * h) + 1, int(fx0 * w):int(fx1 * w) + 1] = True
    fe[:int(0.25 * h)] = True; fe[int(fy1 * h) + 1:] = False      # oberhalb von 25 % (Kopf, Ansatz) ist die ganze Breite frei
    k = 5
    mo = oeffnen(dk, k) & fe
    mc = senkrecht_schliessen(mo, int(0.022 * h)) & fe
    # Füllen vom Kopfhaar aus
    gesehen = np.zeros_like(mc); stapel = [(y, x) for y, x in zip(*np.where(mc[:int(0.12 * h)]))]
    for y, x in stapel: gesehen[y, x] = True
    while stapel:
        cy, cx = stapel.pop()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and mc[ny, nx] and not gesehen[ny, nx]:
                gesehen[ny, nx] = True; stapel.append((ny, nx))
    reihe = np.where((gesehen & mo)[:int(fy1 * h) + 1].any(axis=1))[0]
    if not len(reihe): return None, None, bb
    ende = int(reihe.max()); xs = np.where((gesehen & mo)[ende])[0]; lo, hi = xs.min(), xs.max(); breite = hi - lo + 1; y = ende; tip = ende
    gleich = 0
    while y + 1 < h and y + 1 - ende <= 0.03 * h:
        y += 1
        xs = np.where(dk[y, max(0, lo - 3):hi + 4])[0]
        if not len(xs): break
        l2, h2 = xs.min() + max(0, lo - 3), xs.max() + max(0, lo - 3)
        if h2 - l2 + 1 > breite + 2: break
        # eine Spitze wird schmaler; bleibt die Breite vier Zeilen gleich, ist es eine Linie (Riemen, Mantelkante) und kein Haar mehr
        gleich = gleich + 1 if abs((h2 - l2 + 1) - breite) <= 0 else 0
        if gleich >= 4: break
        breite = h2 - l2 + 1; lo, hi = l2, h2; tip = y
    return 100.0 * tip / h, int(tip), bb

def bilder(datei, n):
    im = Image.open(os.path.join(WURZEL, datei)).convert('RGBA'); fw = im.width // n
    return [im.crop((i * fw, 0, (i + 1) * fw, im.height)) for i in range(n)]

def zelle(bild, wert, zeile, bb, hoehe=420, breite=250, titel=''):
    """obere Hälfte der Figur auf Höhe bringen (Kasten = 2 * hoehe), Linien und Marke einzeichnen"""
    f = 2 * hoehe / (bb[3] - bb[1]); c = bild.crop(bb).resize((max(1, int(round((bb[2] - bb[0]) * f))), 2 * hoehe), Image.LANCZOS)
    c = c.crop((0, 0, c.width, hoehe))
    grund = Image.new('RGBA', (max(breite, c.width), hoehe + 22), (200, 200, 200, 255)); grund.alpha_composite(c, (0, 22))
    d = ImageDraw.Draw(grund)
    for p, farbe in ((30, (60, 90, 255)), (35, (0, 170, 0)), (40, (230, 30, 30))):
        y = 22 + int(round(p / 100 * 2 * hoehe)); d.line([(0, y), (grund.width, y)], fill=farbe, width=1)
    y37 = 22 + int(round(0.37 * 2 * hoehe))
    for x in range(0, grund.width, 8): d.line([(x, y37), (x + 3, y37)], fill=(255, 220, 0), width=1)
    if zeile is not None:
        y = 22 + int(round(zeile * f)); d.line([(0, y), (14, y)], fill=(255, 255, 255), width=3); d.line([(grund.width - 14, y), (grund.width, y)], fill=(255, 255, 255), width=3)
    d.text((3, 4), '%s  %s' % (titel, ('%.1f %%' % wert) if wert is not None else '?'), fill=(0, 0, 0))
    return grund

def lupe(bild, wert, zeile, bb, fenster, titel, k=4, seite=110):
    if zeile is None: return Image.new('RGB', (seite * k, seite * k), (255, 255, 255))
    x0, y0, x1, y1 = bb; w = x1 - x0
    cx = x0 + int((fenster[0] + fenster[1]) / 2 * w); cy = y0 + zeile
    box = (cx - seite // 2, cy - seite // 2, cx + seite // 2, cy + seite // 2)
    g = Image.new('RGBA', bild.size, (200, 200, 200, 255)); g.alpha_composite(bild)
    c = g.crop(box).resize((seite * k, seite * k), Image.LANCZOS).convert('RGB'); d = ImageDraw.Draw(c)
    y = (cy - box[1]) * k + k // 2; d.line([(0, y), (c.width, y)], fill=(255, 0, 255), width=1)
    d.text((3, 3), '%s %.1f %%' % (titel, wert), fill=(0, 0, 0))
    return c

def spitzenblatt(name, ausgabe, k=5):
    """Zum Ablesen von Hand: je Bild der Ansicht der Ausschnitt um die Zopfspitze (Zeilen 30 bis 45 % der Figurhöhe), vierfach vergrößert, mit Linien bei
    35 % (blau), 36 % (grün), 37 % (gelb), 38 % (rot) und 39 % (violett) und der vom Programm gefundenen Zeile (weiß, falls vorhanden). Die Spitze soll zwischen blau und rot liegen."""
    for n_, datei, n, fenster, *modus in ANSICHTEN:
        if n_ != name: continue
        ko = modus[1] if len(modus) > 1 else 3
        bs = bilder(datei, n); zs = []
        for i, b in enumerate(bs):
            w, z, bb = spitze(b, FENSTER.get((name, i), fenster), modus[0] if modus else 'kette', ko)
            if HANDAN and (name, i + 1) in HAND: w = HAND[(name, i + 1)]; z = int(round(w / 100 * (bb[3] - bb[1])))
            x0, y0, x1, y1 = bb; bw, bh = x1 - x0, y1 - y0
            fx0, fx1 = fenster[0], fenster[1]; cx0 = max(0, int(min(fx0, 0.5) * bw) - 10); cx1 = min(bw, int(max(fx1, 0.3) * bw) + 10)
            g = Image.new('RGBA', b.size, (200, 200, 200, 255)); g.alpha_composite(b)
            c = g.crop((x0 + cx0, y0 + int(0.30 * bh), x0 + cx1, y0 + int(0.45 * bh))).resize(((cx1 - cx0) * k, (int(0.45 * bh) - int(0.30 * bh)) * k), Image.LANCZOS).convert('RGB')
            d = ImageDraw.Draw(c)
            for pz, farbe in ((35, (0, 120, 255)), (36, (0, 200, 0)), (37, (255, 230, 0)), (38, (255, 0, 0)), (39, (255, 0, 255))):
                y = int((pz / 100 * bh - int(0.30 * bh)) * k); d.line([(0, y), (c.width, y)], fill=farbe, width=1)
            if z is not None:
                y = int((z - int(0.30 * bh)) * k); d.line([(0, y), (12, y)], fill=(255, 255, 255), width=3)
            d.text((3, 3), 'B%d %s' % (i + 1, ('%.1f' % w) if w is not None else '?'), fill=(0, 0, 0)); zs.append(c)
        je = 4; zeilen_ = [zs[i:i + je] for i in range(0, len(zs), je)]
        W = max(sum(c.width + 4 for c in z) for z in zeilen_); Hh = sum(max(c.height for c in z) + 4 for z in zeilen_)
        blatt = Image.new('RGB', (W, Hh), (255, 255, 255)); yy = 0
        for z in zeilen_:
            x = 0
            for c in z: blatt.paste(c, (x, yy)); x += c.width + 4
            yy += max(c.height for c in z) + 4
        blatt.save(ausgabe, quality=90); print('Spitzenblatt:', ausgabe)

def main():
    if SPITZEN: spitzenblatt(SPITZEN, SPITZEN_DATEI); return
    zellen = []; ausgabe = []; lupen = []
    for name, datei, n, fenster, *modus in ANSICHTEN:
        ko = modus[1] if len(modus) > 1 else 3
        if not os.path.exists(os.path.join(WURZEL, datei)):
            print('fehlt:', datei); continue
        bs = bilder(datei, n); werte = []
        for i, b in enumerate(bs):
            w, z, bb = spitze(b, FENSTER.get((name, i), fenster), modus[0] if modus else 'kette', ko)
            if HANDAN and (name, i + 1) in HAND:
                w = HAND[(name, i + 1)]; z = int(round(w / 100 * (bb[3] - bb[1])))
            werte.append((w, z, bb))
        gueltig = [(w, i) for i, (w, z, bb) in enumerate(werte) if w is not None]
        fehlt = [i + 1 for i, (w, z, bb) in enumerate(werte) if w is None]
        if fehlt: print('  Spitze nicht gefunden in Bild', fehlt)
        if not gueltig:
            print('%-20s Spitze nirgends gefunden' % name); continue
        tief = max(gueltig)[1]; flach = min(gueltig)[1]
        if n == 1:
            print('%-20s %s' % (name, ('%5.1f %%' % werte[0][0]) if werte[0][0] is not None else 'Spitze nicht gefunden'))
        else:
            print('%-20s kleinster %5.1f %% (Bild %d), größter %5.1f %% (Bild %d)   alle: %s' % (name, werte[flach][0], flach + 1, werte[tief][0], tief + 1, ' '.join(('%.1f' % w + ('h' if HANDAN and (name, i + 1) in HAND else '')) if w is not None else '?' for i, (w, z, bb) in enumerate(werte))))
        ausgabe.append((name, werte))
        z1 = zelle(bs[0], werte[0][0], werte[0][1], werte[0][2], titel=name + ' B1')
        z2 = zelle(bs[tief], werte[tief][0], werte[tief][1], werte[tief][2], titel=name + ' B%d' % (tief + 1)) if n > 1 else None
        zellen.append((z1, z2))
        lupen.append([lupe(bs[i], werte[i][0], werte[i][1], werte[i][2], FENSTER.get((name, i), fenster), '%s B%d' % (name, i + 1)) for i in ([0] if n == 1 else range(n))])
    breite = max(z.width for p in zellen for z in p if z is not None)
    hoehe = zellen[0][0].height
    blatt = Image.new('RGB', (len(zellen) * (breite + 6), 2 * hoehe + 6), (255, 255, 255))
    for i, (z1, z2) in enumerate(zellen):
        blatt.paste(z1.convert('RGB'), (i * (breite + 6), 0))
        if z2 is not None: blatt.paste(z2.convert('RGB'), (i * (breite + 6), hoehe + 6))
    blatt.save(BLATT, quality=90); print('Messblatt:', BLATT)
    if LUPE:
        zl = max(len(l) for l in lupen); ls = lupen[0][0].width
        lb = Image.new('RGB', (zl * (ls + 4), len(lupen) * (ls + 4)), (255, 255, 255))
        for r, l in enumerate(lupen):
            for c, im in enumerate(l): lb.paste(im, (c * (ls + 4), r * (ls + 4)))
        lb.save(LUPE, quality=88); print('Lupen:', LUPE)

main()
