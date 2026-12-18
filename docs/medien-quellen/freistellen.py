"""Figur vor Magenta freistellen und auf das Standbildformat bringen.
Aufruf: python3 -I freistellen.py EINGABE.png STANDBILD.webp [VORLAGE_SPRITECOOK.png]
Maß m = min(R,B) - G (auf Magenta etwa 245, in der Figur <= 0), Deckung a = clip((110-m)/60, 0, 1),
Rot und Blau am Rand auf Grün gezogen (Entmischen). Ergebnis: Figur 496 hoch, mittig auf 300x500, Füße 2 Pixel über dem Rand
(WebP Qualität 90). Die Vorlage für SpriteCook: doppelt so groß (Figur 992 hoch), 120 Pixel Rand links/rechts, 80 oben/unten, durchsichtig; schmale Figuren bekommen mehr Rand, weil SpriteCook nur Quellen bis 1:2 annimmt."""
import sys, numpy as np
from PIL import Image
def frei(pfad):
    a = np.asarray(Image.open(pfad).convert('RGB')).astype(np.float32)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(R, B) - G
    al = np.clip((110 - m) / 60, 0, 1)
    rand = al < 1
    ex = np.maximum(0, np.minimum(R, B) - G) * rand
    a[..., 0] = np.where(rand, R - ex, R); a[..., 2] = np.where(rand, B - ex, B)
    al[:4] = 0; al[-4:] = 0; al[:, :4] = 0; al[:, -4:] = 0
    return Image.fromarray(np.dstack([np.clip(a, 0, 255), al * 255]).astype(np.uint8), 'RGBA')
def beschneiden(im):
    b = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    return im.crop(b)
def skal(im, h):
    p = np.asarray(im).astype(np.float32); p[..., :3] *= p[..., 3:] / 255
    w = round(im.width * h / im.height)
    ch = [Image.fromarray(p[..., i]).resize((w, h), Image.LANCZOS) for i in range(4)]
    q = np.dstack([np.asarray(c) for c in ch]); al = q[..., 3:]
    q[..., :3] = np.where(al > 0, q[..., :3] * 255 / np.maximum(al, 1), 0)
    return Image.fromarray(np.clip(q, 0, 255).astype(np.uint8), 'RGBA')
if __name__ == '__main__':
    fig = beschneiden(frei(sys.argv[1]))
    s = skal(fig, 496); c = Image.new('RGBA', (300, 500), (0, 0, 0, 0))
    c.paste(s, ((300 - s.width) // 2, 500 - 2 - 496)); c.save(sys.argv[2], quality=90, method=6)
    print(sys.argv[2], 'Figur', s.size)
    if len(sys.argv) > 3:
        g = skal(fig, 992); W = max(g.width + 240, 1152 // 2 + 4); v = Image.new('RGBA', (W, 992 + 160), (0, 0, 0, 0)); v.paste(g, ((W - g.width) // 2, 80)); v.save(sys.argv[3]); print(sys.argv[3], v.size)
