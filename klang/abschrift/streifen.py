"""Streifen: mehrere schmale Ausschnitte einer Seite senkrecht gestreckt untereinander (zum Lesen kleiner Systeme).

Aufruf: python3 -I streifen.py <seite.png> <aus.png> <xzoom> <yzoom> <x0,y0,x1,y1> [<x0,y0,x1,y1> …]
"""
import sys
from PIL import Image

if __name__ == '__main__':
    p, aus, xz, yz = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
    im = Image.open(p).convert('L')
    teile = []
    for arg in sys.argv[5:]:
        x0, y0, x1, y1 = map(int, arg.split(','))
        t = im.crop((x0, y0, x1, y1))
        teile.append(t.resize((int(t.width * xz), int(t.height * yz)), Image.LANCZOS))
    W = max(t.width for t in teile)
    H = sum(t.height for t in teile) + 12 * len(teile)
    o = Image.new('L', (W, H), 255)
    y = 0
    for t in teile:
        o.paste(t, (0, y))
        y += t.height + 12
    o.save(aus)
    print(o.size)
