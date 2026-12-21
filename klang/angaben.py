"""Vortragsangaben aus der gesetzten Partitur (LilyPond-PDF) in einen Notentext übernehmen.

Aufruf: python3 -I klang/angaben.py <stueck> [--trocken]

Gelesen werden je Notenzeile (Vektorzeichen, siehe pdfnoten.py):
  Dynamik (Text pp … ff, sf, sfz, fp), Gabeln (zwei schräge Linien mit gemeinsamem Punkt), Artikulation
  (scripts.staccato, .staccatissimo, .sforzato = Akzent, .tenuto, .marcato, .fermata, .trill), Bögen (gefüllte
  Bézier-Sicheln), Spielanweisungen und Vortragstexte (pizz., arco, dolce, cresc., dim., con sordini …),
  Probenbuchstaben und Tempotexte über dem System.
Zuordnung: Die Notenspalten der Partitur werden je Takt und Stimmgruppe (wie in abgleich.py) mit den Einsätzen des
Notentexts abgeglichen (gleiche Tonhöhenmengen, difflib). Eine Angabe übernimmt die Zeit der nächsten abgeglichenen
Spalte; liegt keine innerhalb der Toleranz, wird sie weggelassen und im Bericht genannt (nicht geraten).
Haltebögen (Bogen innerhalb eines Ereignisses des Notentexts) werden nicht als Bindebogen übernommen; sie entstehen in
der MusicXML-Ausgabe aus den Längen.
Ergebnis: Felder artikulation/bogen an den Ereignissen, angaben[] je Stimme und im Stück; Format 2.
Bericht: klang/berichte/angaben-<stueck>.json
"""
import os, sys, re, json, difflib
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import notentext as NT
import pdfnoten as P
import abgleich as AB
sys.path.insert(0, os.path.join(HIER, 'abschrift'))

DYN = re.compile(r'^(ppp|pp|p|mp|mf|f|ff|fff|sf|sfz|sff|fp|sfp|fz|rfz|rf)$')
SKRIPT = {'scripts.staccato': 'staccato', 'scripts.ustaccatissimo': 'staccatissimo', 'scripts.dstaccatissimo': 'staccatissimo',
          'scripts.sforzato': 'akzent', 'scripts.tenuto': 'tenuto', 'scripts.umarcato': 'marcato', 'scripts.dmarcato': 'marcato',
          'scripts.ufermata': 'fermate', 'scripts.dfermata': 'fermate', 'scripts.trill': 'triller', 'scripts.prall': 'pralltriller',
          'scripts.mordent': 'mordent', 'scripts.turn': 'doppelschlag', 'scripts.portato': 'tenuto'}
SPIEL = re.compile(r'^(pizz\.?|arco|con sord(ini|ino)?\.?|senza sord(ini|ino)?\.?|div\.?|unis\.?|a ?2|Solo|solo|Soli|tutti|Tutti)$')
VORTRAG = re.compile(r'(dolce|espress|cantabile|cresc|dim|decresc|rit|rall|accel|a tempo|morendo|sempre|poco|più|meno|marcato|'
                     r'legato|staccato|leggiero|smorz|string|tranquillo|grazioso|perdendosi|molto)', re.I)
TEMPO = re.compile(r'(Tempo|Andante|Allegr|Moderato|Adagio|Presto|Vivace|Commodo|Lento|Largo|Valse|marcia)', re.I)
TOL = 4.5          # pt: größter Abstand einer Angabe zur Notenspalte


def ist_label(t, labels):
    return t in labels or t.strip().isdigit()


def gabeln(linien, zeilen_ys):
    """Paare schräger Linien mit gemeinsamem Endpunkt -> (typ, x0, x1, y)."""
    sch = []
    for a, b, w in linien:
        dx, dy = abs(a[0] - b[0]), abs(a[1] - b[1])
        if dx > 8 and 0.15 < dy < 0.25 * dx:
            l, r = (a, b) if a[0] < b[0] else (b, a)
            sch.append((l, r))
    out, benutzt = [], set()
    for i, (l1, r1) in enumerate(sch):
        for j in range(i + 1, len(sch)):
            l2, r2 = sch[j]
            if i in benutzt or j in benutzt:
                continue
            if abs(l1[0] - l2[0]) < 0.6 and abs(r1[0] - r2[0]) < 0.6:
                if abs(l1[1] - l2[1]) < 0.3 and abs(r1[1] - r2[1]) > 1.5:
                    out.append(('cresc', l1[0], r1[0], (l1[1] + r1[1] + r2[1]) / 3)); benutzt |= {i, j}
                elif abs(r1[1] - r2[1]) < 0.3 and abs(l1[1] - l2[1]) > 1.5:
                    out.append(('dim', l1[0], r1[0], (r1[1] + l1[1] + l2[1]) / 3)); benutzt |= {i, j}
    return out


def naechste_zeile(y, zeilen, richtung=None):
    """Index der Notenzeile für eine Angabe auf Höhe y.
    richtung 'unter': Angabe steht unter ihrer Zeile (Dynamik, Gabeln; LilyPond-Voreinstellung) -> Zeile darüber;
    richtung 'ueber': Angabe steht über ihrer Zeile (Spielanweisungen, Vortragstexte) -> Zeile darunter;
    sonst die nächstgelegene Zeile."""
    for i, (ys, x0, x1) in enumerate(zeilen):
        if min(ys) - 0.5 <= y <= max(ys) + 0.5:
            return i
    darueber = [(min(ys) - y, i) for i, (ys, x0, x1) in enumerate(zeilen) if min(ys) > y]
    darunter = [(y - max(ys), i) for i, (ys, x0, x1) in enumerate(zeilen) if max(ys) < y]
    if richtung == 'unter' and darueber:
        return min(darueber)[1]
    if richtung == 'ueber' and darunter:
        return min(darunter)[1]
    return min(darueber + darunter)[1]


def seiten_lesen(pdf, cfg):
    """Je Takt und Zeilenbezeichnung: Spalten (x, Tonhöhen) und Angaben (art, wert, x, x_ende, extra)."""
    out, glob = {}, []
    takt = 1
    merk = dict(cfg.get('transp') or {})
    for pg in range(cfg['seiten'][0], cfg['seiten'][1] + 1):
        s = pdf.seite(pg)
        zs = P.zeilen(s)
        for g in P.systeme(s):
            start = g['nr'] if g['nr'] else takt
            striche = g['striche']
            zeilen = [z for z, _ in g['zeilen']]
            labs = []
            if cfg.get('reihenfolge'):                   # maschinelle Abschrift: Zeilennamen wie in abschrift/auto.py
                import auto
                namen, _ = auto.zuordnen(cfg, [P.kanon_teile(t, '?') if t else '?' for t in g['teile']],
                                         [auto.schluessel_der_zeile(s, z, zs) for z, _ in g['zeilen']])
            for i_z, ((z, lab), teile) in enumerate(zip(g['zeilen'], g['teile'])):
                if cfg.get('reihenfolge'):
                    lab_k = namen[i_z] or '?'
                    tr = cfg['zeilen'].get(lab_k, {}).get('transp', 0)
                else:
                    lab_k = P.kanon_teile(teile, cfg['unbekannt']) if teile else cfg['unbekannt']
                    tr = P.transposition(lab, merk) if lab_k != cfg['unbekannt'] else merk.get(cfg['unbekannt'], P.TRANSP_INSTR.get(cfg['unbekannt'], 0))
                ns, _ = P.noten(s, z, tr, zs, bkl=lab_k.startswith('Bkl'))
                labs.append(lab_k)
                for e in ns:
                    d = out.setdefault((start + e[3], lab_k), {'spalten': {}, 'items': [], 'seite': pg, 'system': (pg, start)})
                    d['spalten'].setdefault(e[0], set()).add((int(round(e[2])), e[6] >= 10))
            alle_labels = set(sum(g['teile'], []))
            x_links = zeilen[0][1]
            sys_lo = min(min(z[0]) for z in zeilen) - 25
            sys_hi = max(max(z[0]) for z in zeilen) + 40

            def takt_von(x):
                i = sum(1 for st in striche if x > st + 0.5)
                return start + i

            def ablegen(i, item):
                lab = labs[i]
                t = takt_von(item[2])
                d = out.setdefault((t, lab), {'spalten': {}, 'items': [], 'seite': pg, 'system': (pg, start)})
                d['items'].append(item)
            oberste = max(zeilen[0][0])
            for txt, x, y, sc in s['texte']:
                if not (sys_lo < y < sys_hi) or x < x_links - 1:
                    continue
                t = txt.strip()
                if not t or ist_label(t, alle_labels):
                    continue
                if y > oberste + 4:                       # über dem System: Probenbuchstabe, Tempo
                    if re.fullmatch(r'[A-Z]', t):
                        glob.append(('probe', t, takt_von(x), x, pg))
                    elif TEMPO.search(t) or VORTRAG.search(t):
                        glob.append(('tempo', t, takt_von(x), x, pg))
                    continue
                i = naechste_zeile(y, zeilen, 'unter' if DYN.match(t) or re.match(r'(cresc|dim|decresc)', t) else 'ueber')
                if DYN.match(t):
                    ablegen(i, ('dynamik', t, x + 3, None, y))
                elif t in ('3', '5', '6', '7'):
                    ablegen(i, ('ntole', int(t), x, None, y))
                elif SPIEL.match(t) or VORTRAG.search(t):
                    ablegen(i, ('text', t, x, None, y))
            for name, x, y, sc in s['glyphen']:
                if name in SKRIPT and sys_lo < y < sys_hi and x > x_links:
                    ablegen(naechste_zeile(y, zeilen), ('skript', SKRIPT[name], x + 1.5, None, y))
            for f in s['flaechen']:
                if f[0] != 'bogen':
                    continue
                (x0, y0, x1, y1), links, rechts, oben = f[1], f[2], f[3], f[4]
                if not (sys_lo < y0 < sys_hi) or x1 - x0 < 3:
                    continue
                i = naechste_zeile((y0 + y1) / 2, zeilen)
                ablegen(i, ('bogen', oben, links[0], rechts[0], (links[1], rechts[1])))
            for typ, x0, x1, y in gabeln(s['linien'], zeilen):
                if sys_lo < y < sys_hi:
                    ablegen(naechste_zeile(y, zeilen, 'unter'), ('gabel', typ, x0, x1, y))
            takt = start + len(striche)
    return out, glob


def eigene_einsaetze(st, ids, takt):
    """Einsätze einer Stimmgruppe in einem Takt: [(pos, {midi}, [(stimme, ereignis)])], Kopf eines übergebundenen Tons am Taktanfang."""
    V = st['viertel_je_takt']
    a, b = (takt - 1) * V, takt * V
    sp = {}
    for s in st['stimmen']:
        if s['id'] not in ids:
            continue
        for e in s['ereignisse']:
            if e.get('vorschlag'):
                continue
            beg, end = e['beginn'], e['beginn'] + e['laenge']
            if a - 1e-6 <= beg < b - 1e-6:
                k = round(beg - a, 4)
                sp.setdefault(k, [set(), []]); sp[k][0].add(int(round(e['midi']))); sp[k][1].append((s['id'], e))
            elif beg < a - 1e-6 < end - 1e-6:
                sp.setdefault(0.0, [set(), []]); sp[0.0][0].add(int(round(e['midi'])))
    return [(k, v[0], v[1]) for k, v in sorted(sp.items())]


def ausrichten(eig, spalten):
    """PDF-Spalten (x -> Tonhöhen) mit eigenen Einsätzen abgleichen; Rückgabe [(x, pos, ereignisse)]."""
    xs = sorted(spalten)
    # Spalten mit versetzten Köpfen (Sekunden) zusammenfassen
    gr = []
    for x in xs:
        if gr and x - gr[-1][0] < 2.5:
            gr[-1][1].update(m for m, gross in spalten[x] if gross)
        else:
            gr.append([x, set(m for m, gross in spalten[x] if gross)])
    gr = [g for g in gr if g[1]]
    a = [tuple(sorted(v)) for _, v, _ in eig]
    b = [tuple(sorted(v)) for _, v in gr]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    paare = []
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            i, j = blk.a + k, blk.b + k
            paare.append((gr[j][0], eig[i][0], eig[i][2]))
    return paare, len(a), len(b)


def raster(pos, V, r=0.125):
    return None if pos is None else min(round(round(pos / r) * r, 4), V)


def wort(t):
    t = re.sub(r'(molto|poco|sempre|con|più|meno|ben|un|assai)(?=[a-z])', r'\1 ', t)
    return t


def zeit_von(x, paare, tol=TOL):
    if not paare:
        return None
    best = min(paare, key=lambda p: abs(p[0] - x))
    return best if abs(best[0] - x) <= tol else None


def zeit_interpoliert(x, paare, V):
    """Für Gabel-Enden: zwischen abgeglichenen Spalten linear, am Taktende V."""
    if not paare:
        return None
    ps = sorted(paare, key=lambda p: p[0])
    if x <= ps[0][0]:
        return ps[0][1]
    for p, q in zip(ps, ps[1:]):
        if p[0] <= x <= q[0]:
            return round(p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]), 3)
    return round(min(V, ps[-1][1] + 0.5 * (V - ps[-1][1]) + 0.25), 3)


def main(sid, trocken=False):
    st = json.load(open(os.path.join(HIER, 'stuecke', sid + '.json'), encoding='utf-8'))
    cfg = AB.STUECKE[sid]
    pdf = P.PDF(AB.QUELLE)
    daten, glob = seiten_lesen(pdf, cfg)
    V = st['viertel_je_takt']
    stimmen = {s['id']: s for s in st['stimmen']}
    for s in st['stimmen']:                         # frisch beginnen (wiederholbar)
        s['angaben'] = []
        for e in s['ereignisse']:
            e.pop('artikulation', None); e.pop('bogen', None)
    bericht = {'uebernommen': {}, 'weggelassen': [], 'abgleich': []}
    zaehl = bericht['uebernommen']
    bogen_id = [0]
    offen = {}                                      # Stimme -> offene Bogenanfänge aus dem vorigen System
    von, bis = st['erster_takt'], st['letzter_takt']

    def merke(art):
        zaehl[art] = zaehl.get(art, 0) + 1

    for ids, labels in cfg['gruppen']:
        ids = [i for i in ids if i in stimmen]
        if not ids:
            continue
        for t in range(von, bis + 1):
            eig = eigene_einsaetze(st, ids, t)
            spalten, items, seite, system = {}, [], None, None
            for lab in labels:
                d = daten.get((t, lab))
                if d:
                    for x, v in d['spalten'].items():
                        spalten.setdefault(x, set()).update(v)
                    items += d['items']; seite = d['seite']; system = d['system']
            if not items:
                continue
            paare, na, nb = ausrichten(eig, spalten)
            bericht['abgleich'].append((t, ids[0], len(paare), na, nb))
            for art, wert, x, x2, extra in items:
                if art in ('dynamik', 'text'):
                    p = zeit_von(x, paare, tol=12 if art == 'text' else 8)
                    if p is None:
                        pos = raster(zeit_interpoliert(x, paare, V), V) if paare else None
                        if pos is None:
                            bericht['weggelassen'].append((t, ids[0], art, wert, 'keine Spalte')); continue
                    else:
                        pos = p[1]
                    for i in ids:
                        stimmen[i]['angaben'].append({'art': art, 'wert': wort(wert), 'takt': t, 'zz': pos, 'quelle': f'S. {seite}'})
                    merke(art)
                elif art == 'gabel':
                    p0 = raster(zeit_interpoliert(x, paare, V), V)
                    if p0 is None:
                        bericht['weggelassen'].append((t, ids[0], art, wert, 'keine Spalte')); continue
                    # Ende: Takt aus der x-Position (Gabel kann über Taktstriche reichen)
                    t_end, pos_end = t, None
                    for t2 in range(t, min(bis, t + 8) + 1):
                        sp2 = {}
                        for lab in labels:
                            d2 = daten.get((t2, lab))
                            if d2 and d2.get('system') == system:
                                for xx, v in d2['spalten'].items():
                                    sp2.setdefault(xx, set()).update(v)
                        if sp2 and min(sp2) <= x2 + TOL:
                            pr2, _, _ = ausrichten(eigene_einsaetze(st, ids, t2), sp2)
                            if pr2:
                                t_end, pos_end = t2, raster(zeit_interpoliert(x2, pr2, V), V)
                    if pos_end is None:
                        pos_end = V
                    for i in ids:
                        stimmen[i]['angaben'].append({'art': 'gabel', 'typ': wert, 'takt': t, 'zz': p0, 'bis_takt': t_end,
                                                      'bis_zz': pos_end, 'quelle': f'S. {seite}'})
                    merke('gabel')
                elif art == 'skript':
                    p = zeit_von(x, paare)
                    if p is None:
                        bericht['weggelassen'].append((t, ids[0], art, wert, 'keine Spalte')); continue
                    for sid_, e in p[2]:
                        e.setdefault('artikulation', [])
                        if wert not in e['artikulation']:
                            e['artikulation'].append(wert)
                    merke(wert)
                elif art == 'bogen':
                    pa, pe = zeit_von(x, paare, tol=7), None
                    # Ende im selben Takt oder in einem der folgenden Takte derselben Seite
                    for t2 in range(t, min(bis, t + 8) + 1):
                        sp2 = {}
                        for lab in labels:
                            d2 = daten.get((t2, lab))
                            if d2 and d2.get('system') == system:
                                for xx, v in d2['spalten'].items():
                                    sp2.setdefault(xx, set()).update(v)
                        if not sp2:
                            continue
                        pr2, _, _ = ausrichten(eigene_einsaetze(st, ids, t2), sp2)
                        q = zeit_von(x2, pr2, tol=7)
                        if q:
                            pe = (t2, q)
                            break
                    if pa is None and pe is None:
                        bericht['weggelassen'].append((t, ids[0], 'bogen', '', 'Enden ohne Spalte')); continue
                    if pa and pe and pe[0] == t and abs(pe[1][1] - pa[1]) < 1e-6:
                        continue                                    # beide Enden an derselben Note
                    anf = pa[2] if pa else []
                    end = pe[1][2] if pe else []
                    for i in ids:
                        ea = [e for s_, e in anf if s_ == i]
                        ee = [e for s_, e in end if s_ == i]
                        if ea and ee and ea[0] is ee[0]:
                            continue
                        # Haltebogen: Ende fällt in ein Ereignis, das schon vor dem Bogenanfang klingt
                        if ea and pe and not ee:
                            continue
                        if ea and not pe:                           # Bogen läuft ins nächste System
                            bogen_id[0] += 1
                            ea[0].setdefault('bogen', []).append({'id': bogen_id[0], 'typ': 'anfang'})
                            offen.setdefault(i, []).append(bogen_id[0]); merke('bogen'); continue
                        if ee and not pa:                           # Fortsetzung aus dem vorigen System
                            if offen.get(i):
                                ee[0].setdefault('bogen', []).append({'id': offen[i].pop(0), 'typ': 'ende'})
                            continue
                        if ea and ee:
                            bogen_id[0] += 1
                            ea[0].setdefault('bogen', []).append({'id': bogen_id[0], 'typ': 'anfang'})
                            ee[0].setdefault('bogen', []).append({'id': bogen_id[0], 'typ': 'ende'})
                            merke('bogen')
                elif art == 'ntole':
                    merke('ntole_ziffer')
    # offene Bögen ohne Ende entfernen (lieber weglassen als raten)
    for i, ids_ in offen.items():
        for bid in ids_:
            for e in stimmen[i]['ereignisse']:
                if 'bogen' in e:
                    e['bogen'] = [b for b in e['bogen'] if b['id'] != bid]
                    if not e['bogen']:
                        del e['bogen']
            bericht['weggelassen'].append(('?', i, 'bogen', bid, 'kein Ende gefunden'))
    # Angaben je Stimme: doppelte entfernen, ordnen
    for s in st['stimmen']:
        seen, neu = set(), []
        for a in sorted(s['angaben'], key=lambda a: (a['takt'], a['zz'], a['art'])):
            k = json.dumps({k: v for k, v in a.items() if k != 'quelle'}, sort_keys=True)
            if k not in seen:
                seen.add(k); neu.append(a)
        s['angaben'] = neu
    st['angaben'] = []
    for art, wert, t, x, pg in glob:
        if von <= t <= bis:
            st['angaben'].append({'art': art, 'wert': wert, 'takt': t, 'zz': 0.0, 'quelle': f'S. {pg}'})
    st['angaben'] = [dict(t) for t in {json.dumps(a, sort_keys=True): a for a in st['angaben']}.values()]
    st['angaben'] = sorted((json.loads(x) for x in {json.dumps(a, sort_keys=True) for a in st['angaben']}), key=lambda a: (a['takt'], a['art']))
    ntolen_markieren(st)
    st['format'] = 2
    st.setdefault('quelle', {})['angaben'] = ('Vortragsangaben gelesen aus ' + os.path.basename(AB.QUELLE) +
                                              f" S. {cfg['seiten'][0]}–{cfg['seiten'][1]} mit klang/angaben.py")
    bericht['weggelassen_anzahl'] = len(bericht['weggelassen'])
    os.makedirs(os.path.join(HIER, 'berichte'), exist_ok=True)
    json.dump(bericht, open(os.path.join(HIER, 'berichte', f'angaben-{sid}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if not trocken:
        json.dump(st, open(os.path.join(HIER, 'stuecke', sid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f"{sid}: übernommen {dict(sorted(zaehl.items()))}; weggelassen {len(bericht['weggelassen'])}")
    return st, bericht


def ntolen_markieren(st):
    """N-tolen aus den Längen erkennen: Gruppen gleich langer Töne, deren Länge kein Zweierbruch ist."""
    for s in st['stimmen']:
        ev = sorted(s['ereignisse'], key=lambda e: e['beginn'])
        for e in ev:
            e.pop('ntole', None)
        for e in ev:
            if e.get('vorschlag'):
                continue
            L = e['laenge']
            for n, normal, basis in ((5, 4, None), (3, 2, None), (6, 4, None), (7, 4, None), (9, 8, None)):
                einheit = L * n / normal      # Länge der normalen Note
                if abs(L * 2 ** 6 - round(L * 2 ** 6)) < 1e-3:
                    break                      # binäre Länge: keine N-tole
                if abs(einheit * 2 ** 6 - round(einheit * 2 ** 6)) < 1e-3:
                    e['ntole'] = {'n': n, 'in': normal}
                    break


if __name__ == '__main__':
    main(sys.argv[1], '--trocken' in sys.argv)
