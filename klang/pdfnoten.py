"""Noten aus einer mit LilyPond gesetzten PDF auslesen (Vektornoten, Schrift Emmentaler) – nur lesen, nichts ausführen.

Liest den Inhaltsstrom jeder Seite (PDF 1.4, Flate) und liefert Glyphen (Name aus der /Differences-Kodierung,
Position, Größe), Linien (Notenlinien, Taktstriche, Hälse) und Texte. Darauf aufbauend:
  systeme(seite)  -> Systeme mit Notenzeilen (5 Linien), Taktstrichen, Beschriftung (Instrumentname links)
  noten(zeile)    -> Notenköpfe mit Tonhöhe (Schlüssel, Vorzeichen, Versetzungszeichen im Takt), Takt, x-Position
Aufruf zum Ansehen: python3 -I klang/pdfnoten.py <datei.pdf> <seite> [zeile]
Grenzen: Rhythmus wird nur grob erkannt (Kopf-Art, Fähnchen, Punkte; Balken nicht ausgewertet) – zum Abgleich der
Tonhöhenfolge je Takt gedacht. Oktavierungszeichen (8va) und Stichnoten werden gemeldet, nicht verrechnet.
"""
import re, sys, zlib, math

NAMEN = 'CDEFGAB'


class PDF:
    def __init__(self, pfad):
        self.d = open(pfad, 'rb').read()
        self.objs = {int(m.group(1)): m.group(2) for m in re.finditer(rb'(\d+) 0 obj(.*?)endobj', self.d, re.S)}
        root = int(re.search(rb'/Root (\d+) 0 R', self.d).group(1))
        pages = int(re.search(rb'/Pages (\d+) 0 R', self.objs[root]).group(1))
        self.seiten = []
        self._kids(pages)
        self._fonts = {}

    def _kids(self, n):
        o = self.objs[n]
        if re.search(rb'/Type\s*/Pages', o):
            for k in re.findall(rb'(\d+) 0 R', re.search(rb'/Kids\s*\[(.*?)\]', o, re.S).group(1)):
                self._kids(int(k))
        else:
            self.seiten.append(n)

    def stream(self, n):
        o = self.objs[n]
        i = o.index(b'stream') + 6
        while o[i:i + 1] in (b'\r', b'\n'):
            i += 1
        j = o.rindex(b'endstream')
        roh = o[i:j]
        return zlib.decompress(roh) if b'FlateDecode' in o[:o.index(b'stream')] else roh

    def font(self, n):
        if n in self._fonts:
            return self._fonts[n]
        o = self.objs[n]
        enc = {}
        m = re.search(rb'/Encoding (\d+) 0 R', o)
        if m:
            e = self.objs[int(m.group(1))]
            diff = re.search(rb'/Differences\s*\[(.*?)\]', e, re.S)
            if diff:
                code = 0
                for t in re.findall(rb'(\d+|/[^\s/\[\]]+)', diff.group(1)):
                    if t.startswith(b'/'):
                        enc[code] = t[1:].decode('latin1'); code += 1
                    else:
                        code = int(t)
        base = re.search(rb'/BaseFont/([^\s/]+)', o).group(1).decode()
        wid = {}
        fc = re.search(rb'/FirstChar (\d+)', o)
        wm = re.search(rb'/Widths\s*\[(.*?)\]', o, re.S)
        if fc and wm:
            for i, v in enumerate(wm.group(1).split()):
                wid[int(fc.group(1)) + i] = float(v)
        self._fonts[n] = (base, enc, wid)
        return self._fonts[n]

    def seite(self, nr):
        """Glyphen, Linien und Texte einer Seite (nr ab 1); Koordinaten in pt, y nach oben."""
        po = self.objs[self.seiten[nr - 1]]
        cont = [int(x) for x in re.findall(rb'(\d+) 0 R', re.search(rb'/Contents\s*(\[.*?\]|\d+ 0 R)', po, re.S).group(1))]
        fr = re.search(rb'/Font\s*(\d+) 0 R', po)
        fmap = {}
        if fr:
            for nm, num in re.findall(rb'/(\w+)\s*(\d+) 0 R', self.objs[int(fr.group(1))]):
                fmap[nm.decode()] = int(num)
        data = b' '.join(self.stream(c) for c in cont)
        return interpretiere(data, {k: self.font(v) for k, v in fmap.items()})


TOK = re.compile(rb'\((?:\\.|[^\\)])*\)|<[0-9A-Fa-f\s]*>|\[|\]|/[^\s/\[\]()<>]+|[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?|[A-Za-z\'"*]+')


def mat(a, b):
    return [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3],
            a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]]


def punkt(m, x, y):
    return (m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5])


def str_bytes(t):
    if t.startswith(b'<'):
        h = re.sub(rb'\s', b'', t[1:-1])
        return bytes.fromhex(h.decode())
    s = t[1:-1]
    out = bytearray()
    i = 0
    while i < len(s):
        c = s[i]
        if c == 0x5c:
            i += 1
            n = s[i:i + 1]
            if n.isdigit():
                k = 0
                v = 0
                while k < 3 and i < len(s) and s[i:i + 1].isdigit():
                    v = v * 8 + int(s[i:i + 1]); i += 1; k += 1
                out.append(v); continue
            out.append({b'n': 10, b'r': 13, b't': 9, b'b': 8, b'f': 12}.get(n, n[0]))
        else:
            out.append(c)
        i += 1
    return bytes(out)


def interpretiere(data, fonts):
    ctm = [1, 0, 0, 1, 0, 0]
    stack = []
    tm = [1, 0, 0, 1, 0, 0]
    tlm = [1, 0, 0, 1, 0, 0]
    font, size, lw = None, 1, 1
    leading = 0.0
    ops = []
    pfad = []; kurve = []
    glyphen, linien, texte, flaechen = [], [], [], []
    for m in TOK.finditer(data):
        t = m.group(0)
        if t[:1].isalpha() or t in (b"'", b'"'):
            op = t.decode()
            a = ops
            ops = []
            if op == 'q':
                stack.append((ctm[:], lw))
            elif op == 'Q':
                ctm, lw = stack.pop() if stack else (ctm, lw)
            elif op == 'cm':
                ctm = mat([float(x) for x in a[-6:]], ctm)
            elif op == 'w':
                lw = float(a[-1])
            elif op == 'BT':
                tm = [1, 0, 0, 1, 0, 0]; tlm = tm[:]
            elif op == 'Tf':
                font = fonts.get(a[-2].decode()[1:]); size = float(a[-1])
            elif op == 'Tm':
                tm = [float(x) for x in a[-6:]]; tlm = tm[:]
            elif op in ('Td', 'TD'):
                tlm = mat([1, 0, 0, 1, float(a[-2]), float(a[-1])], tlm); tm = tlm[:]
            elif op == 'TL':
                leading = float(a[-1])
            elif op == 'T*':
                tlm = mat([1, 0, 0, 1, 0, -leading], tlm); tm = tlm[:]
            elif op in ('Tj', 'TJ', "'", '"'):
                if op in ("'", '"'):
                    tlm = mat([1, 0, 0, 1, 0, -leading], tlm); tm = tlm[:]
                elems = a if op == 'TJ' else a[-1:]
                txt = []
                for e in elems:
                    if isinstance(e, bytes) and (e.startswith(b'(') or e.startswith(b'<')):
                        for c in str_bytes(e):
                            name = font[1].get(c) if font else None
                            mm = mat(tm, ctm)
                            x, y = punkt(mm, 0, 0)
                            sc = math.hypot(mm[0], mm[1]) * size
                            if font and 'Emmentaler' in font[0] and name:
                                glyphen.append((name, x, y, sc))
                            else:
                                txt.append((chr(c), x, y, sc))
                            w = font[2].get(c, 0) if font else 0
                            tm = mat([1, 0, 0, 1, w * size / 1000.0, 0], tm)
                    elif isinstance(e, bytes):
                        try:
                            v = float(e)
                        except ValueError:
                            continue
                        tm = mat([1, 0, 0, 1, -v / 1000.0 * size, 0], tm)
                if txt:
                    texte.append((''.join(c for c, *_ in txt), txt[0][1], txt[0][2], txt[0][3]))
            elif op == 'm':
                pfad = [punkt(ctm, float(a[-2]), float(a[-1]))]; kurve = []
            elif op in ('c', 'v', 'y'):
                k = [float(v) for v in a[-(6 if op == 'c' else 4):]]
                pts = [punkt(ctm, k[i], k[i + 1]) for i in range(0, len(k), 2)]
                kurve.append((pfad[-1] if pfad else pts[-1], pts[-1]))
                pfad.extend(pts)
            elif op == 'l':
                pfad.append(punkt(ctm, float(a[-2]), float(a[-1])))
            elif op == 're':
                x, y, w, h = [float(v) for v in a[-4:]]
                pfad = [punkt(ctm, x, y), punkt(ctm, x + w, y + h)]
                flaechen.append(('re', pfad))
            elif op == 'S':
                if len(pfad) == 2:
                    sc = math.hypot(ctm[0], ctm[1])
                    linien.append((pfad[0], pfad[1], lw * sc))
                pfad = []
            elif op in ('f', 'f*', 'b', 'B') and kurve:
                # gefüllte Bézierform: Binde- oder Haltebogen (LilyPond zeichnet Bögen als gefüllte Sichel)
                xs = [p[0] for p in pfad]; ys = [p[1] for p in pfad]
                links = min(pfad, key=lambda p: p[0]); rechts = max(pfad, key=lambda p: p[0])
                mitte = (links[1] + rechts[1]) / 2
                oben = max(ys) - mitte > mitte - min(ys)
                flaechen.append(('bogen', (min(xs), min(ys), max(xs), max(ys)), links, rechts, oben))
                pfad = []; kurve = []
            elif op in ('S', 's') and kurve:
                xs = [p[0] for p in pfad]; ys = [p[1] for p in pfad]
                flaechen.append(('kurve', (min(xs), min(ys), max(xs), max(ys)), pfad[0], pfad[-1], False))
                pfad = []; kurve = []
            elif op in ('f', 'f*', 'b', 'B'):
                if pfad:
                    xs = [p[0] for p in pfad]; ys = [p[1] for p in pfad]
                    flaechen.append(('fl', (min(xs), min(ys), max(xs), max(ys))))
                pfad = []
            elif op == 'n':
                pfad = []
        else:
            if t == b'[':
                ops.append(b'[')
            elif t == b']':
                i = len(ops) - 1 - ops[::-1].index(b'[')
                arr = ops[i + 1:]
                ops = ops[:i] + arr
            else:
                ops.append(t)
    return {'glyphen': glyphen, 'linien': linien, 'texte': texte, 'flaechen': flaechen}


# ------------------------------------------------------------------ Notenzeilen und Systeme
def zeilen(s):
    """Notenzeilen: Gruppen von 5 waagrechten Linien gleichen Abstands; Rückgabe [(ys oben->unten, x0, x1)]."""
    h = [(round(a[1], 1), min(a[0], b[0]), max(a[0], b[0])) for a, b, w in s['linien'] if abs(a[1] - b[1]) < 0.01 and abs(a[0] - b[0]) > 50]
    if h:                                    # nur lange Linien (Notenlinien), keine Hilfslinien/Balken/Gabeln
        lmax = max(x1 - x0 for _, x0, x1 in h)
        h = [t for t in h if t[2] - t[1] > 0.5 * lmax]
    h.sort(key=lambda t: (-t[0], t[1]))
    # gleiche y mit gleicher Ausdehnung zusammenfassen
    ys = []
    for y, x0, x1 in h:
        if ys and abs(ys[-1][0] - y) < 0.05 and abs(ys[-1][1] - x0) < 1:
            continue
        ys.append((y, x0, x1))
    out = []
    i = 0
    while i + 4 < len(ys):
        g = ys[i:i + 5]
        d = [g[k][0] - g[k + 1][0] for k in range(4)]
        if max(d) - min(d) < 0.3 and 2 < d[0] < 12 and all(abs(g[k][1] - g[0][1]) < 2 for k in range(5)):
            out.append(([v[0] for v in g], g[0][1], g[0][2]))
            i += 5
        else:
            i += 1
    return out


def taktstriche(s, zeile):
    """x-Positionen der Taktstriche, die diese Zeile (oberste bis unterste Linie) vollständig überdecken."""
    ys, x0, x1 = zeile
    top, bot = ys[0], ys[-1]
    xs = []
    for a, b, w in s['linien']:
        if abs(a[0] - b[0]) < 0.01 and w > 0.5:
            lo, hi = min(a[1], b[1]), max(a[1], b[1])
            if lo <= bot + 0.3 and hi >= top - 0.3 and hi - lo >= (top - bot) - 0.5 and x0 - 1 <= a[0] <= x1 + 1:
                xs.append(round(a[0], 1))
    xs = sorted(set(xs))
    rein = []
    for x in xs:
        if rein and x - rein[-1] < 2.5:          # Doppelstrich
            continue
        rein.append(x)
    return rein


SCHLUESSEL_BASIS = {'clefs.G': (32, 1), 'clefs.F': (24, 3), 'clefs.C': (28, 2)}   # (diat. Index der Schlüssellinie, Linie von unten 0..4)


def diat(n):
    return NAMEN[n % 7] + str(n // 7)


def zugehoerig(s, zeile, alle):
    """Glyphen, deren nächste Notenzeile (Abstand zur Linienbündel-Mitte, innerhalb gleicher x-Spanne) diese ist."""
    ys, x0, x1 = zeile
    out = []
    for g in s['glyphen']:
        if not (x0 - 2 <= g[1] <= x1 + 2):
            continue
        beste = min((z for z in alle if z[1] - 2 <= g[1] <= z[2] + 2),
                    key=lambda z: max(0.0, g[2] - z[0][0], z[0][-1] - g[2]) + 0.001 * abs(g[2] - (z[0][0] + z[0][-1]) / 2))
        if beste == zeile:
            out.append(g)
    return out


def noten(s, zeile, transp=0, alle=None, bkl=False):
    """Köpfe einer Notenzeile: [(x, diatonischer Index, MIDI klingend, takt_index, kopf, vz, gross)]"""
    ys, x0, x1 = zeile
    sp = (ys[0] - ys[-1]) / 4            # Linienabstand
    unten = ys[-1]
    gl = zugehoerig(s, zeile, alle or zeilen(s))
    gl.sort(key=lambda g: g[1])
    striche = taktstriche(s, zeile)
    schl = None
    vorz = {}                               # Grundvorzeichnung: Tonklasse -> +1/-1
    takt_vz = {}
    ergeb = []
    takt = 0
    letzter_strich = x0
    vorz_phase = True
    def vor_kopf(i, x, y):
        # Versetzungszeichen direkt vor einem Notenkopf gleicher Höhe gehört zur Note, nicht zur Vorzeichnung
        for nm, x2, y2, _ in gl[i + 1:i + 4]:
            if x2 - x > 9:
                break
            if nm.startswith('noteheads') and abs(y2 - y) < sp * 0.3:
                return True
        return False
    for i, (name, x, y, sc) in enumerate(gl):
        while takt < len(striche) and x > striche[takt]:
            takt += 1; takt_vz = {}
        stufe = round((y - unten) / (sp / 2))          # Halbabstände über der untersten Linie
        if name.startswith('clefs.'):
            basis = name.replace('_change', '')
            if basis in SCHLUESSEL_BASIS:
                b, linie = SCHLUESSEL_BASIS[basis]
                # tatsächliche Linie des Schlüssels aus der y-Position (G-Schlüssel sitzt auf der 2. Linie)
                lin = round((y - unten) / sp)
                schl = b + 2 * (lin - linie) - 2 * (lin - linie)   # Linie verschoben -> Basis verschiebt sich mit
                schl = (b, linie, lin)
                vorz_phase = True
            continue
        if schl is None:
            continue
        b, linie, lin = schl
        unterste = b - 2 * lin                          # diatonischer Index der untersten Linie
        n = unterste + stufe
        if name.startswith('accidentals.'):
            wert = {'accidentals.sharp': 1, 'accidentals.flat': -1, 'accidentals.natural': 0,
                    'accidentals.doublesharp': 2, 'accidentals.flatflat': -2}.get(name, 0)
            if vorz_phase and not ergeb_in_takt(ergeb, takt) and not vor_kopf(i, x, y):
                vorz[n % 7] = wert
            else:
                takt_vz[n] = wert
            continue
        if name.startswith('timesig') or name.startswith('rests') or name.startswith('scripts') or name.startswith('flags') or name.startswith('dots'):
            if name.startswith('rests') or name.startswith('timesig'):
                vorz_phase = False
            continue
        if name.startswith('noteheads'):
            vorz_phase = False
            if n in takt_vz:
                a = takt_vz[n]
            else:
                a = vorz.get(n % 7, 0)
            tr = transp
            if bkl:                                  # Bassklarinette in B: Violinschlüssel große None, Bassschlüssel große Sekunde tiefer
                tr = -2 if b == 24 else -14
            midi = 12 * (n // 7 + 1) + [0, 2, 4, 5, 7, 9, 11][n % 7] + a + tr
            ergeb.append((round(x, 1), n, midi, takt, name.split('.')[-1], a, round(sc, 1)))
    return ergeb, striche


def ergeb_in_takt(ergeb, takt):
    return any(e[3] == takt for e in ergeb)


def texte_links(s, zeile):
    ys, x0, x1 = zeile
    mitte = (ys[0] + ys[-1]) / 2
    return [t for t in s['texte'] if t[1] < x0 and abs(t[2] - mitte) < 12]


NOTE = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']


def mname(m):
    return NOTE[int(round(m)) % 12] + str(int(round(m)) // 12 - 1)


if __name__ == '__main__':
    p = PDF(sys.argv[1])
    s = p.seite(int(sys.argv[2]))
    zs = zeilen(s)
    for i, z in enumerate(zs):
        if len(sys.argv) > 3 and i != int(sys.argv[3]):
            continue
        n, striche = noten(s, z, alle=zs)
        lab = ' '.join(t[0] for t in texte_links(s, z))
        print(f'Zeile {i} y={z[0][0]:.1f} Takte {len(striche)} [{lab}]')
        takte = {}
        for e in n:
            takte.setdefault(e[3], []).append(mname(e[2]) + ('' if e[4] in ('s2',) else '/' + e[4]) + ('' if e[6] >= 14 else '(k)'))
        print('   ', ' | '.join(' '.join(v) for k, v in sorted(takte.items())))


# ------------------------------------------------------------------ Systeme, Taktnummern, Auszug je Takt
def systeme(s):
    """Notenzeilen zu Systemen gruppieren (gleiche Taktstrich-Positionen), oben nach unten.
    Rückgabe [{'zeilen': [(zeile, beschriftung)], 'striche': [...], 'nr': gedruckte Taktnummer am Anfang oder None}]"""
    zs = zeilen(s)
    gruppen = []
    for z in zs:
        st = taktstriche(s, z)
        lab = ' '.join(t[0] for t in texte_links(s, z)).strip()
        for g in gruppen:
            if len(g['striche']) == len(st) and all(abs(a - b) < 1.5 for a, b in zip(g['striche'], st)):
                g['zeilen'].append((z, lab)); break
        else:
            gruppen.append({'zeilen': [(z, lab)], 'striche': st})
    for g in gruppen:
        top = g['zeilen'][0][0]
        x0 = top[1]
        kand = [t for t in s['texte'] if t[0].strip().isdigit() and x0 - 25 <= t[1] <= x0 + 40 and top[0][0] < t[2] < top[0][0] + 30]
        kand.sort(key=lambda t: t[2] - top[0][0])
        g['nr'] = int(kand[0][0].strip()) if kand else None
        g['zeilen'] = [(z, re.sub(r'^\d+\s*', '', lab).strip()) for z, lab in g['zeilen']]
        g['teile'] = [[t[0] for t in texte_links(s, z) if not t[0].strip().isdigit()] for z, _ in g['zeilen']]
    gruppen.sort(key=lambda g: -g['zeilen'][0][0][0][0])
    return gruppen


KANON = [(r'(Flute|Fl)', 'Fl'), (r'(Oboe|Ob)', 'Ob'), (r'(EnglishHorn|EngHn|Eng)', 'Eh'), (r'(BassClarinet|BassCl|BCl)', 'Bkl'),
         (r'(Clarinet|Cl)', 'Kl'), (r'(Bassoon|Bsn)', 'Fg'), (r'(Horns?|Hn|Cor$|Cor[IV]|Corni)', 'Hn'), (r'(Triangle|Triang|Trgl)', 'Trgl'), (r'(Trumpets?|Tpt|Tr)', 'Tp'),
         (r'(TenorTrombones?|TenTbn|Tbn|Trombones?)', 'Pos'), (r'(BassTrombone|BassTbn|BTbn|Tuba)', 'Tuba'),
         (r'(Timpani|Timp)', 'Pk'), (r'(Cymbals?|Cym)', 'Bk'), (r'(Tambourine|Tamb)', 'Tamb'), (r'(Cello|Cell|Vc|Vlc)', 'Vc'),
         (r'(Celesta|Cel)', 'Cel'), (r'(Harp|Hp)', 'Hf'), (r'(Piccolo|Picc)', 'Picc'), (r'(Triangle|Trgl)', 'Trgl'),
         (r'(ViolinII|VlnII|VnII)', 'Vl2'), (r'(ViolinI|VlnI|VnI)', 'Vl1'), (r'(Viola|Vla)', 'Va'),
         (r'(Contrabass|Cb|Db)', 'Kb')]


def _flach(label):
    return re.sub(r'[\s.]', '', label)


def kanon_teile(teile, unbekannt='?'):
    """Mehrzeilige Beschriftung ('Hn. I', 'Hn. II') -> 'Hn I&II'."""
    ks = [kanon(t, None) for t in teile]
    ks = [k for k in ks if k]
    if not ks:
        return kanon(' '.join(teile), unbekannt)
    inst = ks[0].split(' ')[0]
    nrs = []
    for k in ks:
        if k.split(' ')[0] == inst and ' ' in k:
            for n in k.split(' ', 1)[1].split('&'):
                if n not in nrs:
                    nrs.append(n)
    return inst + (' ' + '&'.join(nrs) if nrs else '')


def kanon(label, unbekannt='?'):
    """'Clarinet I in A' / 'ClarinetIinA' -> 'Kl I', 'Fl. II.' -> 'Fl II', 'Horns III & IV in F' -> 'Hn III&IV'."""
    f = _flach(label)
    for rx, k in KANON:
        m = re.match(rx, f)
        if m:
            rest = f[m.end():]
            n = re.match(r'(IV|I{1,3})(&(IV|I{1,3}))?', rest) if k not in ('Vl1', 'Vl2') else None
            return k + (' ' + n.group(0) if n else '')
    return unbekannt


TRANSP_TEXT = [(r'in(A)$', -3), (r'in(B|Bb|B♭)$', -2), (r'in(F)$', -7)]
TRANSP_INSTR = {'Eh': -7, 'Kb': -12, 'Bkl': -14, 'Picc': 12, 'Cel': 12}


def transposition(label, merk):
    """Transposition aus der Beschriftung; Kurzbeschriftungen späterer Systeme erben die der ersten Beschriftung."""
    k = kanon(label).split(' ')[0]
    for t, v in TRANSP_TEXT:
        if re.search(t, _flach(label)):
            merk[k] = v
            return v
    if k in TRANSP_INSTR:
        return TRANSP_INSTR[k]
    return merk.get(k, 0)


def auszug(pdf, von_seite, bis_seite, erster_takt=1, unbekannt='?', transp=None):
    """Je Takt und Notenzeile die Spalten (x) mit klingenden Tonhöhen; Rückgabe {takt: {label: [(x, [midi...], köpfe)]}}"""
    out = {}
    takt = erster_takt
    merk = dict(transp or {})
    for pg in range(von_seite, bis_seite + 1):
        s = pdf.seite(pg)
        zs = zeilen(s)
        for g in systeme(s):
            start = g['nr'] if g['nr'] else takt
            for (z, lab), teile in zip(g['zeilen'], g['teile']):
                lab_k = kanon_teile(teile, unbekannt) if teile else unbekannt
                tr = transposition(lab, merk) if lab_k != unbekannt else merk.get(unbekannt, TRANSP_INSTR.get(unbekannt, 0))
                ns, striche = noten(s, z, tr, zs, bkl=lab_k.startswith('Bkl'))
                lab = lab_k
                for e in ns:
                    if e[6] < 10:            # Stichnoten/Vorschläge (klein) getrennt markieren
                        pass
                    t = start + e[3]
                    sp = out.setdefault(t, {}).setdefault(lab, {})
                    sp.setdefault(e[0], []).append((e[2], e[4], e[6]))
            takt = start + len(g['striche'])
            for t in range(start, takt):
                out.setdefault(t, {}).setdefault('_seite', pg)
    return out
