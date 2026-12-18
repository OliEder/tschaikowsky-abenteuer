"""Grischa und Orgel (Standbild vor Magenta): freistellen (freistellen.py), das Paar und die Orgel allein ablegen.
Aufruf: python3 -I paar_schnitt.py PAAR.png PAAR_AUS.webp ORGEL_AUS.webp [HOEHE_PAAR=620] [TRENNSPALTE_ROH=1215]
Maßstab: Das Paar wird auf HOEHE_PAAR (Kasten des Paars) gebracht, die Orgel allein mit demselben Faktor, also im selben Maßstab."""
import sys, os, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from freistellen import frei, beschneiden, skal
from PIL import Image
roh, paar, orgel = sys.argv[1:4]
h = int(sys.argv[4]) if len(sys.argv) > 4 else 620
trenn = int(sys.argv[5]) if len(sys.argv) > 5 else 1215
im = frei(roh)
bb = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
f = h / (bb[3] - bb[1])
p = im.crop(bb); s = skal(p, h); s.save(paar, quality=88, method=6); print(paar, s.size, 'Faktor', round(f, 4))
a = np.asarray(im).copy(); a[:, :trenn, 3] = 0
o = Image.fromarray(a, 'RGBA'); ob = o.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); o = o.crop(ob)
so = skal(o, int(round(o.height * f))); so.save(orgel, quality=88, method=6); print(orgel, so.size, 'Orgel Kasten (roh)', ob, 'Paar Kasten (roh)', bb)
