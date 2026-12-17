"""Drehorgelspieler und Orgel scharf in das Marktbild setzen (Welle 16, Nachtrag vom 17.12.2026).
Aufruf: python3 markt-gruppe.py <Ordner mit szene3-{wartet,spielt,schaut}-roh.png> <img/szenen>
Übernommen wird aus den erzeugten Szenen nur die Gruppe mit Schatten und Spuren (weiche Maske), ohne Weichzeichnen."""
import sys, numpy as np
from PIL import Image, ImageFilter
quelle, ziel = sys.argv[1], sys.argv[2]
leer = Image.open(f'{ziel}/markt-ohne-orgel.jpg').convert('RGB'); W, H = leer.size
FELD = (316, 356, 814, 714)
la = np.asarray(leer, np.int16)
paare = [('wartet', 'markt.jpg'), ('spielt', 'markt-spielt.jpg'), ('schaut', 'markt-schaut.jpg')]
roh = {n: Image.open(f'{quelle}/szene3-{n}-roh.png').convert('RGB').resize((W, H), Image.LANCZOS) for n, _ in paare}
# gemeinsame Maske: wo sich irgendeine der drei Szenen im Feld vom leeren Markt unterscheidet
m = np.zeros((H, W), bool)
for n, _ in paare:
    d = np.abs(np.asarray(roh[n], np.int16) - la).max(axis=2) > 34
    m[FELD[1]:FELD[3], FELD[0]:FELD[2]] |= d[FELD[1]:FELD[3], FELD[0]:FELD[2]]
M = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.GaussianBlur(7))
M.save(f'{quelle}/maske-scharf.png')
for n, datei in paare:
    Image.composite(roh[n], leer, M).save(f'{ziel}/{datei}', quality=89, optimize=True, progressive=True)
    print(datei, 'Maske %', round((np.asarray(M) > 128).mean() * 100, 1))
