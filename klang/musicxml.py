"""MusicXML 4.0 (score-partwise, unkomprimiert) aus einem Notentext; nur Standardbibliothek.

Aufruf: python3 -I klang/musicxml.py <stueck> [...]   (oder --alle)
Schreibt klang/noten/<id>.musicxml (alle Stimmen, klingend notiert) und klang/noten/<id>-melodie.musicxml
(Melodie in Katalog-Lage, eine Stimme, Violinschlüssel) und prüft beide (Wohlgeformtheit, Taktlängen, Rundreise).

Abbildung:
  je Stimme des Notentexts ein <part>; überlappende Töne verschiedener Länge werden auf <voice>s verteilt (<backup>)
  Töne über Taktstriche oder mit nicht darstellbarer Länge: gebundene Teilnoten (<tie>/<tied>)
  artikulation -> <articulations>/<fermata>/<ornaments>, bogen -> <slur>, ntole -> <time-modification>/<tuplet>,
  vorschlag -> <grace>, angaben je Stimme -> <direction> (<dynamics>, <wedge>, <words>), angaben des Stücks ->
  Tempo (<words>+<metronome>+<sound>), <rehearsal>, <repeat>, <ending>
Die Dynamikwerte der Ereignisse (Anschlagstärke für den Renderer) werden nicht als Zeichen ausgegeben.
"""
import os, sys, json, math
import xml.etree.ElementTree as ET
from fractions import Fraction as F
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import notentext as NT

DIV = 10080                                 # Teile je Viertel: Zweiunddreißigstel, Triolen, Quintolen, Septolen, Neunerlen
TYPEN = [(DIV * 4, 'whole'), (DIV * 2, 'half'), (DIV, 'quarter'), (DIV // 2, 'eighth'), (DIV // 4, '16th'), (DIV // 8, '32nd'),
         (DIV // 16, '64th'), (DIV // 32, '128th')]
TONART = {'C-Dur': (0, 'major'), 'G-Dur': (1, 'major'), 'D-Dur': (2, 'major'), 'e-Moll': (1, 'minor'), 'g-Moll': (-2, 'minor'),
          'a-Moll': (0, 'minor'), 'F-Dur': (-1, 'major'), 'B-Dur': (-2, 'major'), 'h-Moll': (2, 'minor'), 'd-Moll': (-1, 'minor')}
SCHREIB_KREUZ = {0: ('C', 0), 1: ('C', 1), 2: ('D', 0), 3: ('D', 1), 4: ('E', 0), 5: ('F', 0), 6: ('F', 1), 7: ('G', 0),
                 8: ('G', 1), 9: ('A', 0), 10: ('A', 1), 11: ('B', 0)}
SCHREIB_B = {1: ('D', -1), 3: ('E', -1), 8: ('A', -1), 10: ('B', -1)}
ART_XML = {'staccato': 'staccato', 'staccatissimo': 'staccatissimo', 'akzent': 'accent', 'marcato': 'strong-accent', 'tenuto': 'tenuto'}
ORN_XML = {'triller': 'trill-mark', 'pralltriller': 'inverted-mordent', 'mordent': 'mordent', 'doppelschlag': 'turn'}
STUFE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def q2d(q):
    return int(round(q * DIV))


def schreibung(midi, fifths):
    pc = midi % 12
    if fifths < 0 and pc in SCHREIB_B:
        st, alt = SCHREIB_B[pc]
    elif fifths < 0 and pc == 6:
        st, alt = 'F', 1
    else:
        st, alt = SCHREIB_KREUZ[pc]
        if pc == 10 and fifths != 1:          # G-Dur/e-Moll: Ais (Leitton zu H), sonst B
            st, alt = 'B', -1
    okt = (midi - STUFE[st] - alt) // 12 - 1
    return st, alt, okt


def typ_zerlegen(d):
    """Dauer in Teilen -> [(dauer, typ, punkte)] mit darstellbaren Notenwerten (absteigend)."""
    out = []
    while d > 0:
        for basis, name in TYPEN:
            for punkte, f in ((2, 1.75), (1, 1.5), (0, 1)):
                w = int(basis * f)
                if w <= d and (basis * f) == w:
                    out.append((w, name, punkte)); d -= w
                    break
            else:
                continue
            break
        else:
            raise ValueError(f'Dauer {d} nicht darstellbar')
    return out


def zerlegen(d):
    """Wie typ_zerlegen, bei nicht binären Dauern als Triole/Quintole/Sextole: [(dauer, typ, punkte, ntole)]."""
    try:
        return [(a, b, c, None) for a, b, c in typ_zerlegen(d)]
    except ValueError:
        pass
    # binärer Anteil vorn, Rest als N-tole
    for n, i in ((3, 2), (5, 4), (6, 4), (7, 4), (9, 8)):
        for bin_teil in range(d - d % (DIV // 32), -1, -(DIV // 32)):
            rest = d - bin_teil
            if rest <= 0 or (rest * n) % i:
                continue
            normal = rest * n // i
            try:
                teile = typ_zerlegen(normal)
                vorn = typ_zerlegen(bin_teil) if bin_teil else []
            except ValueError:
                continue
            if any((w * i) % n for w, _, _ in teile):
                continue
            return [(a, b, c, None) for a, b, c in vorn] + [(w * i // n, nm, pk, {'n': n, 'in': i}) for w, nm, pk in teile]
    raise ValueError(f'Dauer {d} nicht darstellbar')


def typ_einzeln(d):
    for basis, name in TYPEN:
        for punkte, f in ((0, 1), (1, 1.5), (2, 1.75)):
            if abs(basis * f - d) < 0.5:
                return name, punkte
    return None


def raster_q(x):
    """Auf 1/48 Viertel (Sechzehnteltriolen) rücken, wenn höchstens 0,006 Viertel entfernt (Rundungen der Fassung B)."""
    if abs(x * DIV - round(x * DIV)) < 0.02:
        return x                                   # schon auf dem Raster (auch Septolen, Neunerlen)
    r = round(x * 48) / 48
    return r if abs(r - x) < 0.006 and abs(x * 40 - round(x * 40)) > 1e-6 else x


def notiert(e):
    """Notierte Länge in Vierteln: die Länge selbst, wenn darstellbar (auch als N-tole); sonst auf das nächste
    Zweiunddreißigstel aufgerundet (die Fassung B des Arabischen Tanzes kürzt manche Längen klingend, z. B. 0,675)."""
    l = raster_q(e['laenge'])
    if e.get('ntole'):
        return l
    try:
        zerlegen(q2d(l))
        if abs(q2d(l) - l * DIV) < 1e-6:
            return l
    except ValueError:
        pass
    return math.ceil(l / 0.125 - 1e-9) * 0.125


def ebenen(ereignisse):
    """Ereignisse einer Stimme auf MusicXML-<voice>s verteilen; gleiche Einsätze und Längen bilden Akkorde."""
    ereignisse = [dict(e, laenge=notiert(e), beginn=raster_q(e['beginn'])) if not e.get('vorschlag') else e for e in ereignisse]
    ev = sorted((e for e in ereignisse if not e.get('vorschlag')), key=lambda e: (q2d(e['beginn']), -q2d(e['laenge']), -e['midi']))
    lagen = []                                 # je Lage: Liste von Akkorden [beginn, laenge, [ereignisse]]
    for e in ev:
        b, l = q2d(e['beginn']), q2d(e['laenge'])
        for lage in lagen:
            k = lage[-1]
            if k[0] == b and k[1] == l and all(int(round(x['midi'])) != int(round(e['midi'])) for x in k[2]):
                k[2].append(e); break
            if k[0] + k[1] <= b:
                lage.append([b, l, [e]]); break
        else:
            lagen.append([[b, l, [e]]])
    # Vorschläge der folgenden Hauptnote in Lage 1 zuordnen
    vs = sorted((e for e in ereignisse if e.get('vorschlag')), key=lambda e: e['beginn'])
    return lagen, vs


def dyn_el(parent, wert):
    d = ET.SubElement(parent, 'dynamics')
    if wert in ('ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff', 'sf', 'sfz', 'sff', 'fp', 'sfp', 'fz', 'rfz', 'rf'):
        ET.SubElement(d, wert)
    else:
        ET.SubElement(d, 'other-dynamics').text = wert


def direction(parent, art, wert, offset=0, platz='below', extra=None):
    di = ET.Element('direction', placement=platz)
    dt = ET.SubElement(di, 'direction-type')
    if art == 'dynamik':
        dyn_el(dt, wert)
    elif art == 'gabel':
        ET.SubElement(dt, 'wedge', type=wert, number=str(extra or 1))
    elif art == 'probe':
        ET.SubElement(dt, 'rehearsal').text = wert
    elif art in ('text', 'tempo'):
        w = ET.SubElement(dt, 'words'); w.text = wert
        if art == 'tempo' and extra:
            dt2 = ET.SubElement(di, 'direction-type')
            m = ET.SubElement(dt2, 'metronome')
            ET.SubElement(m, 'beat-unit').text = extra[0]
            if extra[2]:
                ET.SubElement(m, 'beat-unit-dot')
            ET.SubElement(m, 'per-minute').text = str(extra[1])
    if offset:
        ET.SubElement(di, 'offset').text = str(offset)
    if art == 'tempo' and extra:
        ET.SubElement(di, 'sound', tempo=str(round(extra[3], 2)))
    if art == 'text' and wert.startswith('pizz'):
        ET.SubElement(di, 'sound', pizzicato='yes')
    elif art == 'text' and wert.startswith('arco'):
        ET.SubElement(di, 'sound', pizzicato='no')
    parent.append(di)


def schluessel(evs):
    ms = sorted(e['midi'] for e in evs) or [67]
    med = ms[len(ms) // 2]
    return ('G', 2) if med >= 57 else ('F', 4)


def tempo_angabe(st):
    t = st['tempo']
    einheit = {'viertel': ('quarter', 0, 1.0), 'achtel': ('eighth', 0, 0.5), 'halbe': ('half', 0, 2.0),
               'punktierte_halbe': ('half', 1, 3.0), 'punktierte_viertel': ('quarter', 1, 1.5)}.get(t['einheit'], ('quarter', 0, 1.0))
    return (einheit[0], t['wert'], einheit[1], t['wert'] * einheit[2])


def teil_xml(st, s, nr, erste, fifths, mode, global_angaben):
    V = q2d(st['viertel_je_takt'])
    zaehler, nenner = st['takt'].split('/')
    part = ET.Element('part', id=f'P{nr}')
    lagen, vorschl = ebenen(s['ereignisse'])
    if not lagen:
        lagen = [[]]
    sign, line = schluessel(s['ereignisse'])
    schlag = s['rolle'] == 'schlag'
    angaben = sorted(s.get('angaben', []), key=lambda a: (a['takt'], a['zz']))
    slur_nr = {}                                  # bogen-id -> number
    tuplet_offen = {}
    for t in range(st['erster_takt'], st['letzter_takt'] + 1):
        m = ET.SubElement(part, 'measure', number=str(t))
        a0 = (t - 1) * V
        if t == st['erster_takt']:
            at = ET.SubElement(m, 'attributes')
            ET.SubElement(at, 'divisions').text = str(DIV)
            k = ET.SubElement(at, 'key'); ET.SubElement(k, 'fifths').text = str(fifths); ET.SubElement(k, 'mode').text = mode
            ti = ET.SubElement(at, 'time'); ET.SubElement(ti, 'beats').text = zaehler; ET.SubElement(ti, 'beat-type').text = nenner
            c = ET.SubElement(at, 'clef')
            if schlag:
                ET.SubElement(c, 'sign').text = 'percussion'
            else:
                ET.SubElement(c, 'sign').text = sign; ET.SubElement(c, 'line').text = str(line)
        for b in st.get('angaben', []):
            if b['art'] == 'wiederholung' and b['takt'] == t and b['wert'] == 'anfang':
                bl = ET.SubElement(m, 'barline', location='left'); ET.SubElement(bl, 'bar-style').text = 'heavy-light'
                ET.SubElement(bl, 'repeat', direction='forward')
            if b['art'] == 'volta' and b['takt'] == t:
                bl = ET.SubElement(m, 'barline', location='left')
                ET.SubElement(bl, 'ending', number=b['wert'], type='start').text = b['wert'] + '.'
        if erste:
            for b in global_angaben:
                if b['takt'] == t and b['art'] in ('tempo', 'probe'):
                    direction(m, b['art'], b['wert'], q2d(b['zz']), 'above',
                              tempo_angabe(st) if (b['art'] == 'tempo' and b.get('mit_metronom')) else None)
        for li, lage in enumerate(lagen):
            if li > 0:
                ET.SubElement(ET.SubElement(m, 'backup'), 'duration').text = str(V)
            pos = a0
            stuecke = []                          # (beginn, dauer, akkord oder None, ist_anfang, ist_ende)
            for b, l, evs in lage:
                e_end = b + l
                if e_end <= a0 or b >= a0 + V:
                    continue
                s0, s1 = max(b, a0), min(e_end, a0 + V)
                if s0 > pos:
                    stuecke.append((pos, s0 - pos, None, True, True))
                stuecke.append((s0, s1 - s0, evs, s0 == b, s1 == e_end))
                pos = s1
            if pos < a0 + V:
                stuecke.append((pos, a0 + V - pos, None, True, True))
            dir_offen = [x for x in angaben if x['takt'] == t] if li == 0 else []
            ende_offen = [x for x in angaben if x['art'] == 'gabel' and x.get('bis_takt') == t] if li == 0 else []
            for beg, dauer, evs, anf, end in stuecke:
                rel = beg - a0
                if li == 0:
                    for x in [x for x in dir_offen if q2d(x['zz']) < rel + dauer and q2d(x['zz']) >= rel]:
                        off = q2d(x['zz']) - rel
                        if x['art'] == 'gabel':
                            direction(m, 'gabel', 'crescendo' if x['typ'] == 'cresc' else 'diminuendo', off)
                        else:
                            direction(m, x['art'], x['wert'], off, 'above' if x['art'] == 'text' else 'below')
                        dir_offen.remove(x)
                    for x in [x for x in ende_offen if q2d(x['bis_zz']) < rel + dauer and q2d(x['bis_zz']) >= rel]:
                        direction(m, 'gabel', 'stop', q2d(x['bis_zz']) - rel); ende_offen.remove(x)
                    # Vorschläge vor einer Hauptnote dieser Lage
                    if evs and anf:
                        for v in [v for v in vorschl if q2d(v['beginn']) < beg and q2d(v['beginn']) >= beg - DIV and not v.get('_aus')]:
                            note_xml(m, v, None, fifths, schlag, li, grace=True); v['_aus'] = True
                note_teile(m, beg, dauer, evs, anf, end, fifths, schlag, li, slur_nr, tuplet_offen)
            if li == 0:
                for x in dir_offen:
                    direction(m, x['art'] if x['art'] != 'gabel' else 'gabel',
                              x.get('wert') or ('crescendo' if x['typ'] == 'cresc' else 'diminuendo'), 0)
                for x in ende_offen:
                    di = ET.Element('direction'); dt = ET.SubElement(di, 'direction-type')
                    ET.SubElement(dt, 'wedge', type='stop', number='1'); m.append(di)
        for b in st.get('angaben', []):
            if b['art'] == 'wiederholung' and b['takt'] == t and b['wert'] == 'ende':
                bl = ET.SubElement(m, 'barline', location='right'); ET.SubElement(bl, 'bar-style').text = 'light-heavy'
                ET.SubElement(bl, 'repeat', direction='backward')
            if b['art'] == 'volta' and b.get('bis_takt', b['takt']) == t:
                bl = ET.SubElement(m, 'barline', location='right')
                ET.SubElement(bl, 'ending', number=b['wert'], type='stop')
    for v in vorschl:
        v.pop('_aus', None)
    return part


def note_teile(m, beg, dauer, evs, anf, end, fifths, schlag, li, slur_nr, tuplet_offen):
    e0 = evs[0] if evs else None
    nt = e0.get('ntole') if e0 else None
    if nt and abs(q2d(e0['laenge']) - dauer) < 1:
        normal = dauer * nt['n'] / nt['in']
        ty = typ_einzeln(normal)
        teile = [(dauer, ty[0], ty[1], nt)] if ty else zerlegen(dauer)
    else:
        teile = zerlegen(dauer)
    for i, (d, name, punkte, ntole) in enumerate(teile):
        erst, letzt = i == 0, i == len(teile) - 1
        if evs is None:
            n = ET.SubElement(m, 'note'); ET.SubElement(n, 'rest')
            ET.SubElement(n, 'duration').text = str(d); ET.SubElement(n, 'voice').text = str(li + 1)
            ET.SubElement(n, 'type').text = name
            for _ in range(punkte):
                ET.SubElement(n, 'dot')
            if ntole:
                tm = ET.SubElement(n, 'time-modification')
                ET.SubElement(tm, 'actual-notes').text = str(ntole['n']); ET.SubElement(tm, 'normal-notes').text = str(ntole['in'])
                tuplet_klammer(n, d, li, tuplet_offen)
            continue
        for k, e in enumerate(sorted(evs, key=lambda e: e['midi'])):
            tie_stop = not (anf and erst)
            tie_start = not (end and letzt)
            n = note_xml(m, e, (d, name, punkte), fifths, schlag, li, chord=k > 0, tie_start=tie_start, tie_stop=tie_stop,
                         ntole=ntole)
            no = n.find('notations')
            def notations():
                nonlocal no
                if no is None:
                    no = n.find('notations')
                if no is None:
                    no = ET.SubElement(n, 'notations')
                return no
            if tie_stop:
                ET.SubElement(notations(), 'tied', type='stop')
            if tie_start:
                ET.SubElement(notations(), 'tied', type='start')
            if ntole and k == 0:
                tuplet_klammer(n, d, li, tuplet_offen)
            if anf and erst:
                arts = [a for a in e.get('artikulation', []) if a in ART_XML]
                if arts:
                    ar = ET.SubElement(notations(), 'articulations')
                    for a in arts:
                        ET.SubElement(ar, ART_XML[a])
                orn = [a for a in e.get('artikulation', []) if a in ORN_XML or a == 'tremolo']
                if orn:
                    o = ET.SubElement(notations(), 'ornaments')
                    for a in orn:
                        if a == 'tremolo':
                            ET.SubElement(o, 'tremolo', type='single').text = '3'
                        else:
                            ET.SubElement(o, ORN_XML[a])
                if 'fermate' in e.get('artikulation', []):
                    ET.SubElement(notations(), 'fermata', type='upright')
                for b in e.get('bogen', []):
                    if b['typ'] == 'anfang':
                        frei = next(x for x in range(1, 17) if x not in slur_nr.values())
                        slur_nr[b['id']] = frei
                        ET.SubElement(notations(), 'slur', type='start', number=str(frei))
            if end and letzt:
                for b in e.get('bogen', []):
                    if b['typ'] == 'ende' and b['id'] in slur_nr:
                        ET.SubElement(notations(), 'slur', type='stop', number=str(slur_nr.pop(b['id'])))


def tuplet_klammer(n, d, li, tuplet_offen):
    """Klammer auf beim ersten Ton einer N-tolen-Gruppe, zu, sobald die Gruppe eine binäre Dauer füllt."""
    g = tuplet_offen.setdefault(li, {'summe': 0, 'offen': False})
    no = n.find('notations')
    if no is None:
        no = ET.SubElement(n, 'notations')
    if not g['offen']:
        ET.SubElement(no, 'tuplet', type='start', number='1', bracket='yes'); g['offen'] = True; g['summe'] = 0
    g['summe'] += d
    if g['summe'] % (DIV // 32) == 0:
        try:
            typ_zerlegen(g['summe'])
            if len(typ_zerlegen(g['summe'])) == 1:
                ET.SubElement(no, 'tuplet', type='stop', number='1'); g['offen'] = False
        except ValueError:
            pass


def note_xml(m, e, typ, fifths, schlag, li, chord=False, tie_start=False, tie_stop=False, grace=False, ntole=None):
    n = ET.SubElement(m, 'note')
    if grace:
        ET.SubElement(n, 'grace', slash='yes')
    if chord:
        ET.SubElement(n, 'chord')
    midi = int(round(e['midi']))
    st_, alt, okt = schreibung(midi, fifths)
    if schlag:
        p = ET.SubElement(n, 'unpitched'); ET.SubElement(p, 'display-step').text = st_; ET.SubElement(p, 'display-octave').text = str(okt)
    else:
        p = ET.SubElement(n, 'pitch'); ET.SubElement(p, 'step').text = st_
        if alt:
            ET.SubElement(p, 'alter').text = str(alt)
        ET.SubElement(p, 'octave').text = str(okt)
    if not grace:
        ET.SubElement(n, 'duration').text = str(typ[0])
    if tie_stop:
        ET.SubElement(n, 'tie', type='stop')
    if tie_start:
        ET.SubElement(n, 'tie', type='start')
    ET.SubElement(n, 'voice').text = str(li + 1)
    if grace:
        ET.SubElement(n, 'type').text = '32nd'
    else:
        ET.SubElement(n, 'type').text = typ[1]
        for _ in range(typ[2]):
            ET.SubElement(n, 'dot')
    if ntole:
        tm = ET.SubElement(n, 'time-modification')
        ET.SubElement(tm, 'actual-notes').text = str(ntole['n']); ET.SubElement(tm, 'normal-notes').text = str(ntole['in'])
    return n


def kopf(root, st, titel_zusatz=''):
    w = ET.SubElement(root, 'work')
    ET.SubElement(w, 'work-number').text = st['werk']
    ET.SubElement(w, 'work-title').text = st['titel'] + titel_zusatz
    ET.SubElement(root, 'movement-title').text = st['titel'] + titel_zusatz + f" (Takte {st['erster_takt']}–{st['letzter_takt']})"
    idn = ET.SubElement(root, 'identification')
    ET.SubElement(idn, 'creator', type='composer').text = 'Peter Tschaikowski (1840–1893)'
    ET.SubElement(idn, 'rights').text = ('Werk gemeinfrei. Abschrift: eigene Arbeit (Klangwerkstatt für das Lernspiel). '
                                         'Abgleich mit der Ausgabe IMSLP #263374 (Daniel Rosen, CC BY-NC-SA 4.0); '
                                         'übernommen sind nur Noten und Angaben des Werks, nicht der Satz.')
    enc = ET.SubElement(idn, 'encoding')
    ET.SubElement(enc, 'software').text = 'klang/musicxml.py (Klangwerkstatt)'
    ET.SubElement(enc, 'encoding-date').text = '2026-12-15'
    ET.SubElement(enc, 'supports', element='accidental', type='no')
    ET.SubElement(enc, 'supports', element='transpose', type='no')
    q = st.get('quelle', {})
    quelle = []
    for k in ('partitur', 'abgleich'):
        if isinstance(q.get(k), dict):
            quelle.append(f"{q[k].get('datei')}, Seiten {q[k].get('seiten')}")
    ET.SubElement(idn, 'source').text = '; '.join(quelle)
    misc = ET.SubElement(idn, 'miscellaneous')
    uns = ', '.join(f"T. {u['von']}" + (f"–{u['bis']}" if u['bis'] != u['von'] else '') + f" ({'/'.join(u['stimmen'])}: {u['grund']})"
                    for u in st['unsicher']) or 'keine'
    ET.SubElement(misc, 'miscellaneous-field', name='hinweis').text = f'Abschrift für das Lernspiel, unsichere Takte: {uns}'
    ET.SubElement(misc, 'miscellaneous-field', name='notation').text = ('Klingend notiert (Partitur in C): transponierende '
                                                                       'Instrumente stehen in klingender Höhe.')


def schreibe(st):
    root = ET.Element('score-partwise', version='4.0')
    kopf(root, st)
    fifths, mode = TONART.get(st['tonart'], (0, 'major'))
    pl = ET.SubElement(root, 'part-list')
    for i, s in enumerate(st['stimmen'], 1):
        sp = ET.SubElement(pl, 'score-part', id=f'P{i}')
        ET.SubElement(sp, 'part-name').text = s['id']
        si = ET.SubElement(sp, 'score-instrument', id=f'P{i}-I1')
        ET.SubElement(si, 'instrument-name').text = s['instrument']
    glob = list(st.get('angaben', []))
    if not any(b['art'] == 'tempo' and b['takt'] == st['erster_takt'] for b in glob):
        glob.append({'art': 'tempo', 'wert': st['tempo']['bezeichnung'], 'takt': st['erster_takt'], 'zz': 0.0})
    for b in glob:
        if b['art'] == 'tempo' and b['takt'] == st['erster_takt']:
            b['mit_metronom'] = True
            break
    for i, s in enumerate(st['stimmen'], 1):
        root.append(teil_xml(st, s, i, i == 1, fifths, mode, glob))
    for b in glob:
        b.pop('mit_metronom', None)
    return text(root)


def text(root):
    ET.indent(root, space=' ')
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" '
            '"http://www.musicxml.org/dtds/partwise.dtd">\n' + ET.tostring(root, encoding='unicode') + '\n')


def melodie_noten(st):
    """Melodie in Katalog-Lage: [(beginn, laenge, midi)]; ohne Katalog die Hauptstimme (Rolle melodie, oberster Ton)."""
    k = st.get('katalog')
    if k:
        out, q = [], k['beginn']
        for ton, d in k['noten']:
            l = d * k['viertel_je_einheit']
            out.append((q, l, NT.midi_name(ton))); q += l
        return out, 'Katalog (raeume.js KATALOG.melodien.' + k['id'] + ')'
    ev = [e for e in NT.ereignisse(st) if e['rolle'] == 'melodie']
    by = {}
    for e in ev:
        b = round(e['beginn'], 4)
        if b not in by or e['midi'] > by[b]['midi']:
            by[b] = e
    out, ende = [], -1
    for b in sorted(by):
        e = by[b]
        if b < ende - 1e-6:
            continue
        out.append((b, e['dauer'], int(round(e['midi'])))); ende = b + e['dauer']
    return out, 'Hauptstimme des Notentexts (kein Katalogeintrag): Töne der Rolle melodie, oberster Ton je Einsatz'


def schreibe_melodie(st):
    noten, herkunft = melodie_noten(st)
    V = st['viertel_je_takt']
    von = int(noten[0][0] // V) + 1
    bis = int(math.ceil((noten[-1][0] + noten[-1][1]) / V - 1e-9))
    s = {'id': 'Melodie', 'instrument': 'Melodie', 'rolle': 'melodie', 'angaben': [],
         'ereignisse': [{'takt': int(b // V) + 1, 'beginn': b, 'laenge': l, 'midi': m, 'dynamik': 64} for b, l, m in noten]}
    from_ntole = {'stimmen': [s]}
    import angaben as AG
    AG.ntolen_markieren(from_ntole)
    st2 = dict(st, stimmen=[s], erster_takt=von, letzter_takt=bis, angaben=[], unsicher=st['unsicher'])
    root = ET.Element('score-partwise', version='4.0')
    kopf(root, st2, ' – Melodie')
    misc = root.find('identification/miscellaneous')
    ET.SubElement(misc, 'miscellaneous-field', name='melodie').text = herkunft
    fifths, mode = TONART.get(st['tonart'], (0, 'major'))
    pl = ET.SubElement(root, 'part-list')
    sp = ET.SubElement(pl, 'score-part', id='P1'); ET.SubElement(sp, 'part-name').text = 'Melodie'
    part = teil_xml(st2, s, 1, True, fifths, mode, [{'art': 'tempo', 'wert': st['tempo']['bezeichnung'], 'takt': von, 'zz': 0.0,
                                                     'mit_metronom': True}])
    c = part.find('measure/attributes/clef')
    c.find('sign').text = 'G'; c.find('line').text = '2'
    root.append(part)
    return text(root), noten


# ------------------------------------------------------------------------------------------------- eigener Leser
def lies(pfad):
    """MusicXML lesen -> {part-name: {'ereignisse': [(beginn, laenge, midi, artikulation, boegen, vorschlag, ntole)],
    'angaben': [...], 'takte': [(nr, voice, summe)], 'taktlaenge': teile}}; gebundene Teilnoten werden zusammengefasst."""
    root = ET.parse(pfad).getroot()
    namen = {sp.get('id'): sp.findtext('part-name') for sp in root.iter('score-part')}
    out = {}
    for part in root.findall('part'):
        div, takt_len, pos, takt0 = DIV, None, 0, None
        ev, angaben, takte, offen = [], [], [], {}
        letzter_beginn = 0
        for m in part.findall('measure'):
            nr = int(m.get('number'))
            if takt0 is None:
                takt0 = nr
            start = pos
            summen = {}
            for el in m:
                if el.tag == 'attributes':
                    if el.findtext('divisions'):
                        div = int(el.findtext('divisions'))
                    if el.find('time') is not None:
                        takt_len = int(el.findtext('time/beats')) * 4 * div // int(el.findtext('time/beat-type'))
                elif el.tag == 'backup':
                    pos -= int(el.findtext('duration'))
                elif el.tag == 'forward':
                    pos += int(el.findtext('duration'))
                elif el.tag == 'direction':
                    off = int(el.findtext('offset') or 0)
                    for dt in el.findall('direction-type'):
                        for x in dt:
                            if x.tag == 'dynamics':
                                w = x[0].tag if x[0].tag != 'other-dynamics' else x[0].text
                                angaben.append(('dynamik', w, nr, (pos + off - start) / div))
                            elif x.tag == 'wedge':
                                angaben.append(('gabel', x.get('type'), nr, (pos + off - start) / div))
                            elif x.tag == 'words':
                                angaben.append(('text', x.text, nr, (pos + off - start) / div))
                            elif x.tag == 'rehearsal':
                                angaben.append(('probe', x.text, nr, (pos + off - start) / div))
                elif el.tag == 'note':
                    voice = el.findtext('voice') or '1'
                    grace = el.find('grace') is not None
                    dur = 0 if grace else int(el.findtext('duration'))
                    chord = el.find('chord') is not None
                    b = letzter_beginn if chord else pos
                    if el.find('rest') is None:
                        p = el.find('pitch')
                        if p is None:
                            p = el.find('unpitched')
                            stp, okt, alt = p.findtext('display-step'), int(p.findtext('display-octave')), 0
                        else:
                            stp, okt, alt = p.findtext('step'), int(p.findtext('octave')), int(p.findtext('alter') or 0)
                        midi = 12 * (okt + 1) + STUFE[stp] + alt
                        ties = {t.get('type') for t in el.findall('tie')}
                        arts = set()
                        boegen = []
                        nt = None
                        for no in el.findall('notations'):
                            for a in no.iter():
                                rev = {v: k for k, v in ART_XML.items()}
                                rev.update({v: k for k, v in ORN_XML.items()})
                                if a.tag in rev:
                                    arts.add(rev[a.tag])
                                if a.tag == 'fermata':
                                    arts.add('fermate')
                                if a.tag == 'tremolo':
                                    arts.add('tremolo')
                                if a.tag == 'slur':
                                    boegen.append(a.get('type'))
                        tm = el.find('time-modification')
                        if tm is not None:
                            nt = (int(tm.findtext('actual-notes')), int(tm.findtext('normal-notes')))
                        key = (voice, midi)
                        if 'stop' in ties and key in offen:
                            e = offen.pop(key)
                            e[1] += dur
                            if 'stop' in boegen:
                                e[4].append('stop')
                        else:
                            e = [b, dur, midi, arts, boegen, grace, nt]
                            ev.append(e)
                        if 'start' in ties:
                            offen[key] = e
                    if not chord:
                        letzter_beginn = pos
                        pos += dur
                        summen[voice] = summen.get(voice, 0) + dur
            for v, s_ in summen.items():
                takte.append((nr, v, s_))
            pos = start + (takt_len or 0)
        out[namen[part.get('id')]] = {'ereignisse': [(b / div, l / div, m_, a, bo, g, nt) for b, l, m_, a, bo, g, nt in ev],
                                      'angaben': angaben, 'takte': takte, 'taktlaenge': takt_len, 'div': div, 'erster': takt0}
    return out


def pruefen(st, pfad, pfad_mel=None, mel_noten=None):
    """Prüfungen: wohlgeformt, Taktlängen, Rundreise gegen den Notentext, Melodiedatei gegen den Katalog. Rückgabe Fehlerliste."""
    f = []
    try:
        ET.parse(pfad)
    except ET.ParseError as e:
        return [f'nicht wohlgeformt: {e}']
    r = lies(pfad)
    V = st['viertel_je_takt']
    for s in st['stimmen']:
        p = r.get(s['id'])
        if not p:
            f.append(f"Stimme {s['id']} fehlt"); continue
        for nr, v, summe in p['takte']:
            if summe != p['taktlaenge']:
                f.append(f"{s['id']} T{nr} voice {v}: Länge {summe} statt {p['taktlaenge']}")
        a0 = (st['erster_takt'] - 1) * V
        eig = sorted((round(raster_q(e['beginn']) - a0, 4), round(notiert(e), 4) if not e.get('vorschlag') else 0.0, int(round(e['midi'])),
                      tuple(sorted(e.get('artikulation', []))),
                      ('start',) * sum(1 for b in e.get('bogen', []) if b['typ'] == 'anfang') + ('stop',) * sum(1 for b in e.get('bogen', []) if b['typ'] == 'ende'),
                      bool(e.get('vorschlag'))) for e in s['ereignisse'])
        les = sorted((round(b, 4), round(l, 4), m_, tuple(sorted(a)), tuple(sorted(bo, key=lambda x: x != 'start')), g)
                     for b, l, m_, a, bo, g, nt in p['ereignisse'])
        # Vorschläge: Lesezeit = Zeit der Hauptnote; nur Tonhöhe und Anzahl vergleichen
        eig_v = sorted(x[2] for x in eig if x[5]); les_v = sorted(x[2] for x in les if x[5])
        eig_h = [x for x in eig if not x[5]]; les_h = [x for x in les if not x[5]]
        if eig_v != les_v:
            f.append(f"{s['id']}: Vorschläge {eig_v} ≠ {les_v}")
        if eig_h != les_h:
            diff = [x for x in eig_h if x not in les_h][:3]
            f.append(f"{s['id']}: Rundreise weicht ab ({len(eig_h)} gegen {len(les_h)}), z. B. {diff}")
        # Angaben
        erw = sorted((a['art'], a.get('wert') if a['art'] != 'gabel' else ('crescendo' if a['typ'] == 'cresc' else 'diminuendo'),
                      a['takt'], round(a['zz'], 3)) for a in s.get('angaben', []))
        erw += sorted(('gabel', 'stop', a['bis_takt'], round(a['bis_zz'], 3)) for a in s.get('angaben', []) if a['art'] == 'gabel')
        gel = sorted((a, w, t, round(z, 3)) for a, w, t, z in p['angaben'] if a in ('dynamik', 'gabel', 'text'))
        if st['stimmen'][0] is s:
            gel = [g for g in gel if not (g[0] == 'text' and any(b['art'] == 'tempo' and b['wert'] == g[1] for b in st.get('angaben', [])
                                                                 + [{'art': 'tempo', 'wert': st['tempo']['bezeichnung']}]))]
        if sorted(erw) != gel:
            f.append(f"{s['id']}: Angaben weichen ab: fehlen {[x for x in sorted(erw) if x not in gel][:3]}, zuviel {[x for x in gel if x not in erw][:3]}")
    if pfad_mel:
        try:
            rm = lies(pfad_mel)
        except ET.ParseError as e:
            return f + [f'Melodie nicht wohlgeformt: {e}']
        p = list(rm.values())[0]
        for nr, v, summe in p['takte']:
            if summe != p['taktlaenge']:
                f.append(f"Melodie T{nr}: Länge {summe} statt {p['taktlaenge']}")
        a0 = (p['erster'] - 1) * V
        gel = [(round(b + a0, 4), round(l, 4), m_) for b, l, m_, *_ in sorted(p['ereignisse'])]
        erw = [(round(b, 4), round(l, 4), m_) for b, l, m_ in mel_noten]
        if gel != erw:
            f.append(f'Melodie weicht ab: {[x for x in erw if x not in gel][:3]}')
        k = st.get('katalog')
        if k:
            kat = [(round(q, 4), NT.midi_name(t)) for (q, t) in
                   zip([k['beginn'] + sum(d * k['viertel_je_einheit'] for _, d in k['noten'][:i]) for i in range(len(k['noten']))],
                       [t for t, _ in k['noten']])]
            if [(b, m_) for b, l, m_ in gel] != kat:
                f.append('Melodie stimmt nicht mit KATALOG.melodien überein')
    return f


def main(sid):
    st = NT.lade(sid)
    os.makedirs(os.path.join(HIER, 'noten'), exist_ok=True)
    p = os.path.join(HIER, 'noten', f'{sid}.musicxml')
    pm = os.path.join(HIER, 'noten', f'{sid}-melodie.musicxml')
    open(p, 'w', encoding='utf-8').write(schreibe(st))
    xm, mel = schreibe_melodie(st)
    open(pm, 'w', encoding='utf-8').write(xm)
    f = pruefen(st, p, pm, mel)
    r = lies(p)
    takte = st['letzter_takt'] - st['erster_takt'] + 1
    print(f"{p}: {len(r)} Stimmen, {takte} Takte; {pm}: {len(mel)} Töne; "
          + ('Prüfung bestanden' if not f else f'{len(f)} Fehler'))
    for x in f[:20]:
        print('  ', x)
    return f


if __name__ == '__main__':
    args = sys.argv[1:]
    if args == ['--alle']:
        args = ['marsch', 'walzer', 'zuckerfee', 'arabisch']
    fehler = sum(len(main(a)) for a in args)
    sys.exit(1 if fehler else 0)
