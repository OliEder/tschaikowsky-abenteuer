"""Figur vor Magenta freistellen, auf den Inhalt beschneiden und auf Höhe 620 bringen (Format von img/fig/*.webp).
Aufruf: python3 -I freistellen_fig.py EINGABE.png ZIEL.webp [VORLAGE_SPRITECOOK.png] [--hoehe N]
Verfahren und Maße wie freistellen.py (das hier nur importiert wird); Unterschied: Ergebnis ist die beschnittene Figur (Höhe 620, Breite nach Seitenverhältnis), nicht 300x500.
Die Vorlage für SpriteCook ist wie bei freistellen.py doppelt so groß (Figur 992 hoch) mit 80 Pixel Rand oben/unten und mindestens 1:1,9 Seitenverhältnis (SpriteCook nimmt nur Quellen bis 1:2)."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from freistellen import frei, beschneiden, skal
from PIL import Image
a = [x for x in sys.argv[1:] if not x.startswith('--')]
h = int(sys.argv[sys.argv.index('--hoehe') + 1]) if '--hoehe' in sys.argv else 620
if '--hoehe' in sys.argv: a.remove(sys.argv[sys.argv.index('--hoehe') + 1])
fig = beschneiden(frei(a[0])); s = skal(fig, h); s.save(a[1], quality=88, method=6); print(a[1], s.size)
if len(a) > 2:
    g = skal(fig, 992); W = max(g.width + 240, 1152 // 2 + 4)
    v = Image.new('RGBA', (W, 992 + 160), (0, 0, 0, 0)); v.paste(g, ((W - g.width) // 2, 80)); v.save(a[2]); print(a[2], v.size)
