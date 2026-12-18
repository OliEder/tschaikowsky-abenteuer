#!/usr/bin/env python3
"""Freistellen der Stuecke fuer die Werkstatt "Bildebenen mit Tiefe" (wiederholbar).

Aufruf (im Hauptordner des Projekts):  python3 -I werkstatt/ebenen/stuecke.py [--vorschau ORDNER]

Liest img/szenen/probebuehne.jpg und img/szenen/buchladen.jpg (nur lesen) und schreibt nach werkstatt/ebenen/medien/:
  <szene>-<stueck>.webp        das Stueck mit Transparenz, zugeschnitten auf sein Rechteck (Lage im Szenenbild in stuecke-daten.js)
  <szene>-<stueck>-fuell.webp  was dahinter stuende, wenn das Stueck fehlte: das Szenenbild ohne das Stueck, mit cv2.inpaint grob aufgefuellt
                               (Form wie das Stueck; nur zum Ehrlich-Zeigen, kein fertiger Hintergrund)
und werkstatt/ebenen/stuecke-daten.js (erzeugt, nicht von Hand aendern).

Die Masken sind von Hand gesetzte Vielecke in Pixeln des Szenenbilds (1280 x 714), aus Gitter-Ausschnitten abgelesen.
Die Kante ist innen 0,6 Pixel abgetragen (Lampen 0,25) und weich (Gauss 0,8), damit kein Saum des Hintergrunds mitkommt.
"""
import json, sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent / 'medien'
SZENEN = {'probe': 'img/szenen/probebuehne.jpg', 'buch': 'img/szenen/buchladen.jpg'}

# ---- Probebuehne: die neun Fusslampen (alle gleich gross: Schablone, Mitte und Unterkante je Lampe) ----
# Schablone relativ zur Mitte des Sockels (u in Sockelbreiten 34 px) und zur Unterkante (v in Lampenhoehen 46 px, nach oben negativ)
LAMPE = [(-.147,-.99),(-.13,-1.0),(.13,-1.0),(.17,-.945),(.29,-.91),(.35,-.78),(.37,-.565),(.38,-.35),(.39,-.27),(.5,-.2),(.52,-.14),(.52,-.055),(.456,-.007),(-.44,-.007),(-.485,-.055),(-.47,-.15),(-.38,-.23),(-.38,-.30),(-.4,-.565),(-.37,-.78),(-.32,-.89),(-.2,-.955)]
LAMPEN = [(71.4,665.5,47.5),(206.8,677.5,47.5),(345.4,685.8,47.5),(490.9,689.7,47.5),(639.6,691.3,47.5),(788.2,690.0,47.5),(934.0,685.2,47.5),(1072.5,678.2,47.5),(1208.0,666.0,47.5)]  # Mitte, Unterkante, Hoehe (am Bild eingepasst)
def lampe(cx, unten, b=34.0, h=46.0):
    return [(cx + u*b, unten + v*h) for u, v in LAMPE]

# Kiste (mit dem angelehnten Deckel): Ausschnitt-Pixel (X,Y) mit Ursprung (215,410) und Vergroesserung 4
def aus_ausschnitt(pts, x0, y0, z):
    return [(x0 + X/z, y0 + Y/z) for X, Y in pts]
KISTE = aus_ausschnitt([(268,100),(819,43),(831,52),(828,88),(858,125),(930,68),(985,100),(1010,85),(1040,125),(1092,92),(1108,140),(1112,152),(1110,520),(1050,548),(690,615),(622,648),(545,612),(380,562),(297,555),(297,300),(217,524),(130,524),(262,108)], 215, 410, 4)
# Klavier mit dem angelehnten Brett: Ausschnitt-Ursprung (535,290), Vergroesserung 3,6
KLAVIER_OBEN = aus_ausschnitt([(155,70),(165,52),(915,42),(1060,55),(1066,72),(1052,85),(1052,335),(1088,335),(1100,400),(1172,900),(1172,945),(1160,975),(1000,1012),(955,1012),(940,985),(938,975)], 535, 290, 3.6)
# Unterkante von rechts nach links in Pixeln des Szenenbilds (rechter Fuss, Leiste mit den drei Pedalen, linker Fuss mit Rolle)
KLAVIER_UNTEN = [(770,573),(757,574),(752,570),(748,556),(745,551),(694,545),(693,547),(680,548),(678,545),(664,546),(662,542),(650,543),(648,540),(640,538),(593,532),(590,536),(570,540),(562,545),(556,543),(553,538),(554,522)]
KLAVIER_LINKS = aus_ausschnitt([(88,828),(90,700),(88,570),(88,535),(60,515),(40,495),(42,380),(60,370),(110,360),(155,345),(190,305),(172,295),(168,80)], 535, 290, 3.6)
KLAVIER = KLAVIER_OBEN + KLAVIER_UNTEN + KLAVIER_LINKS
# Luecke zwischen dem linken Bein und dem Korpus (dort sieht man die Wand)
KLAVIER_LUECKE = aus_ausschnitt([(135,525),(172,525),(172,815),(135,815)], 535, 290, 3.6)

# ---- Buchhandlung: der Tresen mit allem, was darauf steht ----
TRESEN = [(499,516),(503,506),(835,507),(838,519),(836,530),(829,532),(829,629),(806,629),(806,625),(530,625),(530,629),(502,629),(502,531),(499,530)]
LATERNE = aus_ausschnitt([(150,80),(200,58),(250,80),(255,150),(325,230),(325,470),(330,490),(300,508),(100,508),(82,490),(97,460),(97,262),(82,240),(170,170),(150,150)], 515, 436, 6.5)
BUCH = aus_ausschnitt([(440,490),(480,430),(620,390),(740,372),(850,395),(960,400),(1110,418),(1145,452),(1100,480),(1000,500),(900,510),(780,505),(710,522),(600,510),(480,500),(450,498)], 515, 436, 6.5)
FEDER = aus_ausschnitt([(305,335),(330,420),(320,520),(250,620),(215,720),(230,760),(245,805),(230,840),(160,850),(95,830),(95,800),(120,770),(170,740),(190,690),(230,570),(270,450),(290,360)], 740, 436, 11)
TINTE = aus_ausschnitt([(470,655),(545,655),(555,690),(600,760),(600,830),(570,865),(440,865),(395,830),(385,770),(420,700)], 740, 436, 11)
KIEL = aus_ausschnitt([(880,110),(830,140),(740,210),(640,290),(560,370),(500,470),(495,560),(505,640),(490,650),(550,600),(650,520),(740,420),(790,330),(830,250),(870,160),(885,120)], 740, 436, 11)

STUECKE = {
  'probe': [dict(id='lampe%d' % (i+1), polys=[lampe(cx, un, 34.0, hh)], abtragen=0.25) for i, (cx, un, hh) in enumerate(LAMPEN)]
           + [dict(id='kiste', polys=[KISTE]), dict(id='klavier', polys=[KLAVIER], minus=[KLAVIER_LUECKE])],
  'buch': [dict(id='tresen', polys=[TRESEN, LATERNE, BUCH, FEDER, TINTE, KIEL])],
}

def maske(groesse, polys, minus=(), abtragen=0.6, ss=4):
    """Anti-aliased Maske 0..1 aus Vielecken (4fach ueberabgetastet), innen 0,6 px abgetragen, Gauss 0,8"""
    w, h = groesse
    m = np.zeros((h*ss, w*ss), np.uint8)
    for p in polys:
        cv2.fillPoly(m, [np.round(np.array(p) * ss).astype(np.int32)], 255)
    for p in minus:
        cv2.fillPoly(m, [np.round(np.array(p) * ss).astype(np.int32)], 0)
    k = max(1, int(round(abtragen * ss)))
    m = cv2.erode(m, np.ones((2*k+1, 2*k+1), np.uint8))
    m = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return np.clip(cv2.GaussianBlur(m, (0, 0), 0.8), 0, 1)

def main():
    vorschau = None
    if '--vorschau' in sys.argv:
        vorschau = Path(sys.argv[sys.argv.index('--vorschau') + 1]); vorschau.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    daten = {}
    for szene, datei in SZENEN.items():
        rgb = np.array(Image.open(ROOT / datei).convert('RGB'))
        h, w = rgb.shape[:2]
        masken = {s['id']: maske((w, h), s['polys'], s.get('minus', ()), s.get('abtragen', 0.6)) for s in STUECKE[szene]}
        alle = np.max(list(masken.values()), axis=0)
        # grobe Fuellung des ganzen Szenenbilds ohne Stuecke (Telea, Radius 5), Maske um 3 px vergroessert
        loch = cv2.dilate((alle > 0.02).astype(np.uint8) * 255, np.ones((7, 7), np.uint8))
        fuell = cv2.inpaint(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), loch, 5, cv2.INPAINT_TELEA)
        fuell = cv2.cvtColor(fuell, cv2.COLOR_BGR2RGB)
        daten[szene] = {}
        for s in STUECKE[szene]:
            m = masken[s['id']]
            ys, xs = np.where(m > 0.004)
            x0, y0, x1, y1 = max(0, xs.min() - 2), max(0, ys.min() - 2), min(w, xs.max() + 3), min(h, ys.max() + 3)
            a = (m[y0:y1, x0:x1] * 255).round().astype(np.uint8)
            st = np.dstack([rgb[y0:y1, x0:x1], a])
            name = '%s-%s' % (szene, s['id'])
            Image.fromarray(st, 'RGBA').save(OUT / (name + '.webp'), quality=93, method=6, alpha_quality=100)
            # Fuellung: Form des Stuecks, um 2 px vergroessert, damit der alte Rand sicher verdeckt ist
            af = cv2.dilate((m[y0:y1, x0:x1] > 0.02).astype(np.uint8) * 255, np.ones((5, 5), np.uint8))
            af = cv2.GaussianBlur(af, (0, 0), 0.8)
            Image.fromarray(np.dstack([fuell[y0:y1, x0:x1], af]), 'RGBA').save(OUT / (name + '-fuell.webp'), quality=90, method=6, alpha_quality=100)
            daten[szene][s['id']] = dict(bild='medien/%s.webp' % name, fuell='medien/%s-fuell.webp' % name, px=[int(x0), int(y0), int(x1 - x0), int(y1 - y0)])
            if vorschau:  # Stueck ueber mintgruenem Grund, 3fach
                g = np.zeros((y1-y0, x1-x0, 3), np.float32); g[:] = (40, 200, 120)
                v = (st[:, :, :3] * (a[..., None]/255.0) + g * (1 - a[..., None]/255.0)).astype(np.uint8)
                Image.fromarray(v).resize(((x1-x0)*3, (y1-y0)*3), Image.LANCZOS).save(vorschau / (name + '.png'))
        if vorschau:
            Image.fromarray(fuell).save(vorschau / (szene + '-fuell.jpg'), quality=90)
    kopf = '/* ERZEUGT von werkstatt/ebenen/stuecke.py (nicht von Hand aendern): Lage der freigestellten Stuecke im Szenenbild (px = [x, y, Breite, Hoehe] in Pixeln des Bilds 1280 x 714) */\n'
    (Path(__file__).resolve().parent / 'stuecke-daten.js').write_text(kopf + 'const EBENEN_STUECKE=' + json.dumps(daten, indent=1) + ';\nif(typeof module!==\'undefined\')module.exports=EBENEN_STUECKE;\n')
    print('fertig:', {k: len(v) for k, v in daten.items()})

main()
