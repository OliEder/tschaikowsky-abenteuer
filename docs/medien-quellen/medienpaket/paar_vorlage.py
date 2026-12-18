"""Vorlage für SpriteCook aus einem Bild von Grischa und der Orgel vor Magenta: freistellen, beschneiden, 80 Pixel Rand, durchsichtig.
Aufruf: python3 -I paar_vorlage.py PAAR.png VORLAGE.png [BREITE=1800]"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from freistellen import frei, beschneiden, skal
from PIL import Image
im = beschneiden(frei(sys.argv[1])); b = int(sys.argv[3]) if len(sys.argv) > 3 else 1800
s = skal(im, round(im.height * b / im.width)) if im.width > b else im
v = Image.new('RGBA', (s.width + 160, s.height + 160), (0, 0, 0, 0)); v.paste(s, (80, 80)); v.save(sys.argv[2]); print(sys.argv[2], v.size)
