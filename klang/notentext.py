"""Notentexte (klang/stuecke/<id>.json) laden, prüfen und in eine flache Ereignisliste wandeln; Zeitachse mit Agogik.

Format (Version 1), alle Zeiten in Vierteln:
  beginn  = (takt − 1) · viertel_je_takt + Position im Takt   (Viertel ab Takt 1 des Stücks, auch bei Ausschnitten)
  laenge  = Notendauer in Vierteln (Haltebögen zusammengefasst)
  midi    = klingende Tonhöhe (a′ = 440 Hz = 69), transponierende Instrumente umgerechnet
  dynamik = Anschlag 1…127 (ppppp 14, pppp 20, ppp 27, pp 38, p 50, mp 62, mf 76, f 92, ff 106)
  art     = '' | 'leg' (gebunden) | 'stacc' | 'spic' (kurz gestrichen, Spiccato-Samples) | 'akz' | 'schlag' | 'wirbel'
  rolle   = melodie | gegenstimme | begleitung | bass | schlag (je Stimme; ein Ereignis kann sie überschreiben)
"""
import os, json, re

HIER = os.path.dirname(os.path.abspath(__file__))
ROLLEN = ('melodie', 'gegenstimme', 'begleitung', 'bass', 'schlag')
ARTEN = ('', 'leg', 'stacc', 'spic', 'akz', 'schlag', 'wirbel')
DYN = {'ppppp': 14, 'pppp': 20, 'ppp': 27, 'pp': 38, 'p': 50, 'mp': 62, 'mf': 76, 'f': 92, 'ff': 106}
EINHEIT = {'achtel': 2, 'viertel': 1, 'halbe': 0.5}


def pfad(stueck_id):
    return os.path.join(HIER, 'stuecke', stueck_id + '.json')


def lade(stueck_id):
    p = stueck_id if stueck_id.endswith('.json') else pfad(stueck_id)
    with open(p, encoding='utf-8') as f:
        return json.load(f)


FORMATE = (1, 2)
ARTIKULATION = {'staccato', 'staccatissimo', 'akzent', 'marcato', 'tenuto', 'fermate', 'triller', 'pralltriller', 'mordent',
                'doppelschlag', 'tremolo'}
ANGABE_ARTEN = {'dynamik', 'gabel', 'text', 'tempo', 'probe', 'wiederholung', 'volta'}
DYN_WERTE = {'ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff', 'sf', 'sfz', 'sff', 'fp', 'sfp', 'fz', 'rfz', 'rf'}


def pruefe_zusatz(sid, e):
    """Format 2: optionale Felder an Ereignissen."""
    f = []
    for a in e.get('artikulation', []):
        if a not in ARTIKULATION:
            f.append(f"{sid} T{e['takt']}: artikulation {a}")
    for b in e.get('bogen', []):
        if b.get('typ') not in ('anfang', 'ende') or not isinstance(b.get('id'), int):
            f.append(f"{sid} T{e['takt']}: bogen {b}")
    if 'vorschlag' in e and not isinstance(e['vorschlag'], bool):
        f.append(f"{sid} T{e['takt']}: vorschlag")
    if 'ntole' in e and not (isinstance(e['ntole'], dict) and e['ntole'].get('n', 0) > e['ntole'].get('in', 99) > 0
                             or isinstance(e['ntole'], dict) and e['ntole'].get('n') == 6):
        f.append(f"{sid} T{e['takt']}: ntole {e['ntole']}")
    return f


def pruefe_angabe(sid, an, a, b, V):
    f = []
    if an.get('art') not in ANGABE_ARTEN:
        return [f"{sid}: angabe art {an.get('art')}"]
    if not (a <= an.get('takt', 0) <= b) or not (0 <= an.get('zz', -1) <= V + 1e-6):
        f.append(f"{sid}: angabe {an.get('art')} T{an.get('takt')} zz {an.get('zz')} außerhalb")
    if an['art'] == 'dynamik' and an.get('wert') not in DYN_WERTE:
        f.append(f"{sid}: dynamik {an.get('wert')}")
    if an['art'] == 'gabel':
        if an.get('typ') not in ('cresc', 'dim') or (an.get('bis_takt', 0), an.get('bis_zz', -1)) < (an['takt'], an['zz']):
            f.append(f"{sid}: gabel T{an.get('takt')} ungültig")
    if 'unsicher' in an and not isinstance(an['unsicher'], bool):
        f.append(f"{sid}: angabe unsicher muss bool sein")
    return f


def pruefe(st):
    """Liste von Fehlern (leer = gültig)."""
    f = []
    for k in ('id', 'titel', 'komponist', 'werk', 'quelle', 'tonart', 'takt', 'viertel_je_takt', 'tempo', 'taktzahl',
              'erster_takt', 'letzter_takt', 'form', 'stimmen', 'unsicher'):
        if k not in st:
            f.append(f'Feld fehlt: {k}')
    if f:
        return f
    V = st['viertel_je_takt']
    a, b = st['erster_takt'], st['letzter_takt']
    if st['taktzahl'] != b - a + 1:
        f.append('taktzahl passt nicht zu erster_takt/letzter_takt')
    t = st['tempo']
    if t.get('einheit') not in EINHEIT or not (20 <= t.get('wert', 0) <= 300):
        f.append('tempo: einheit/wert ungültig')
    for ab in st['form']:
        if not (a <= ab['von'] <= ab['bis'] <= b):
            f.append(f"form {ab.get('name')}: Takte außerhalb")
    ids = set()
    mel = False
    for s in st['stimmen']:
        for k in ('id', 'instrument', 'rolle', 'ereignisse'):
            if k not in s:
                f.append(f"Stimme {s.get('id')}: {k} fehlt")
        if s.get('id') in ids:
            f.append(f"Stimme doppelt: {s.get('id')}")
        ids.add(s.get('id'))
        if s.get('rolle') not in ROLLEN:
            f.append(f"Stimme {s.get('id')}: rolle {s.get('rolle')}")
        for e in s.get('ereignisse', []):
            r = e.get('rolle', s.get('rolle'))
            if r not in ROLLEN:
                f.append(f"{s['id']} T{e.get('takt')}: rolle {r}")
            mel = mel or r == 'melodie'
            if not (a <= e['takt'] <= b):
                f.append(f"{s['id']}: Takt {e['takt']} außerhalb {a}-{b}")
            pos = e['beginn'] - (e['takt'] - 1) * V
            if not (-1e-6 <= pos < V + 1e-6):
                f.append(f"{s['id']} T{e['takt']}: beginn {e['beginn']} liegt nicht im Takt")
            if not (e['laenge'] > 0):
                f.append(f"{s['id']} T{e['takt']}: laenge {e['laenge']}")
            if not (12 <= e['midi'] <= 120):
                f.append(f"{s['id']} T{e['takt']}: midi {e['midi']}")
            if not (1 <= e['dynamik'] <= 127):
                f.append(f"{s['id']} T{e['takt']}: dynamik {e['dynamik']}")
            if e.get('art', '') not in ARTEN:
                f.append(f"{s['id']} T{e['takt']}: art {e.get('art')}")
            f += pruefe_zusatz(s['id'], e)
        for an in s.get('angaben', []):
            f += pruefe_angabe(s['id'], an, a, b, V)
    for an in st.get('angaben', []):
        f += pruefe_angabe('Stück', an, a, b, V)
    if st.get('format', 1) not in FORMATE:
        f.append(f"format {st.get('format')} unbekannt")
    if not mel:
        f.append('keine Stimme/kein Ereignis mit rolle melodie')
    for u in st['unsicher']:
        if not (a <= u['von'] <= u['bis'] <= b):
            f.append('unsicher: Takte außerhalb')
    return f


def ereignisse(st, vortrag_anwenden=True):
    """Flache Liste wie im Renderer des Arabischen Tanzes: stimme, inst, midi, beginn, dauer, dyn, art, takt, rolle.
    Sortiert nach (beginn, stimme); innerhalb einer Stimme bleibt die Reihenfolge des Notentexts.
    Format 2: die Vortragsangaben der Partitur werden als Klanghinweise übernommen (vortrag())."""
    ev = []
    for s in st['stimmen']:
        for e in s['ereignisse']:
            n = dict(stimme=s['id'], inst=e.get('instrument', s['instrument']), midi=e['midi'], beginn=e['beginn'],
                     dauer=e['laenge'], dyn=e['dynamik'], art=e.get('art', ''), takt=e['takt'],
                     rolle=e.get('rolle', s['rolle']))
            if vortrag_anwenden and st.get('format', 1) >= 2:
                n['_quelle'] = e
            ev.append(n)
    ev.sort(key=lambda e: (e['beginn'], e['stimme']))
    if vortrag_anwenden and st.get('format', 1) >= 2:
        vortrag(st, ev)
    return ev


ARCO = {'Violinen pizz': 'Violinen', 'Violinen II pizz': 'Violinen II', 'Bratschen pizz': 'Bratschen (Sektion)',
        'Celli pizz': 'Celli (Sektion)', 'Kontrabässe pizz': 'Kontrabässe'}
PIZZ = {v: k for k, v in ARCO.items()}
PIZZ.update({'Bratschen': 'Bratschen pizz', 'Celli': 'Celli pizz'})
GABEL_DB = 4.0


def vortrag(st, ev):
    """Angaben der Partitur für den Klang (nur wo die Partitur etwas sagt; sonst bleibt die bisherige Regel):
    Staccato -> art stacc (kürzer), Akzent/Marcato -> lauter, Tenuto -> volle Länge, Töne unter einem Bogen ->
    legato (art leg, weicher Ansatz der Folgetöne), Bogenende leicht abgesetzt, Gabeln und cresc./dim. ->
    Lautstärkeverlauf (±4 dB über die Strecke), pizz./arco -> Wahl der Spielart (Instrument)."""
    V = st['viertel_je_takt']
    nach = {}
    for e in ev:
        nach.setdefault(e['stimme'], []).append(e)
    stimmen = {s['id']: s for s in st['stimmen']}
    for sid, l in nach.items():
        l.sort(key=lambda e: e['beginn'])
        offen = set()
        for e in l:
            q = e.pop('_quelle', {})
            arts = q.get('artikulation', [])
            if ('staccato' in arts or 'staccatissimo' in arts) and e['art'] in ('', 'leg'):
                e['art'] = 'stacc'
            if 'akzent' in arts or 'marcato' in arts:
                e['akzent'] = True
            if 'tenuto' in arts and e['art'] in ('', 'stacc'):
                e['art'] = ''; e['tenuto'] = True
            b = q.get('bogen', [])
            if offen and e['art'] in ('', 'leg') and not e.get('tenuto'):
                e['gebunden'] = True                          # Folgeton unter einem Bogen: weicher Ansatz
            for x in b:
                if x['typ'] == 'anfang':
                    offen.add(x['id'])
            for x in b:
                if x['typ'] == 'ende':
                    offen.discard(x['id']); e['bogen_ende'] = True
            if offen and e['art'] == '':
                e['art'] = 'leg'
        # Lautstärkeverläufe
        ang = stimmen[sid].get('angaben', [])
        dyn_pos = sorted((a['takt'] - 1) * V + a['zz'] for a in ang if a['art'] == 'dynamik')
        strecken = []
        for a in ang:
            p0 = (a['takt'] - 1) * V + a['zz']
            if a['art'] == 'gabel':
                p1 = (a['bis_takt'] - 1) * V + a['bis_zz']
                strecken.append((p0, max(p1, p0 + 0.25), 1 if a['typ'] == 'cresc' else -1))
            elif a['art'] == 'text' and re.match(r'(cresc|dim|decresc)', a['wert']):
                p1 = min([d for d in dyn_pos if d > p0 + 1e-6] or [p0 + 4 * V])
                strecken.append((p0, p1, 1 if a['wert'].startswith('cresc') else -1))
        for e in l:
            g = 0.0
            for p0, p1, r in strecken:
                if p0 - 1e-6 <= e['beginn'] < p1:
                    g += r * GABEL_DB * (e['beginn'] - p0) / (p1 - p0)
            if g:
                e['gabel_db'] = round(g, 2)
        # pizz./arco
        wechsel = sorted(((a['takt'] - 1) * V + a['zz'], a['wert']) for a in ang
                         if a['art'] == 'text' and re.match(r'(pizz|arco)', a['wert']))
        if wechsel:
            for e in l:
                vor = [w for p, w in wechsel if p <= e['beginn'] + 1e-6]
                if not vor:
                    continue
                if vor[-1].startswith('pizz') and e['inst'] in PIZZ:
                    e['inst'] = PIZZ[e['inst']]
                elif vor[-1].startswith('arco') and e['inst'] in ARCO:
                    e['inst'] = ARCO[e['inst']]


class Zeit:
    """Viertel -> Sekunden mit Tempo und Agogik (Taktdauer-Faktoren)."""

    def __init__(self, st, tempo=None, faktor=1.0):
        t = st['tempo']
        wert = float(tempo if tempo is not None else t.get('render', t['wert']))
        e = EINHEIT[t['einheit']]
        self.spv = 60.0 / wert * e
        if faktor != 1.0:
            self.spv = self.spv / faktor
        self.V = st['viertel_je_takt']
        ag = {int(k): v for k, v in st.get('auffuehrung', {}).get('agogik', {}).items()}
        self.ag = ag
        self.kum = [0.0]
        for t_ in range(1, st['letzter_takt'] + 3):
            self.kum.append(self.kum[-1] + self.V * self.spv * ag.get(t_, 1.0))

    def sek(self, q):
        t = int(q // self.V)
        frac = (q - t * self.V) / self.V
        return self.kum[t] + frac * self.V * self.spv * self.ag.get(t + 1, 1.0)


def unsicher_in(st, von, bis):
    return [u for u in st['unsicher'] if not (u['bis'] < von or u['von'] > bis)]


def katalog_folge(st):
    """Erwartete Melodie aus KATALOG.melodien (raeume.js): [(beginn in Vierteln, klingende MIDI-Höhe laut Partitur)]."""
    k = st.get('katalog')
    if not k:
        return []
    out = []
    q = k['beginn']
    for ton, d in k['noten']:
        out.append((q, midi_name(ton) + k['oktave_klingend']))
        q += d * k['viertel_je_einheit']
    return out


H = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}


def midi_name(t):
    """'f#5' -> 78, 'bb3' -> 58, 'D#4' -> 63."""
    t = t.strip()
    h = H[t[0].lower()]
    rest = t[1:]
    while rest and rest[0] in '#b':
        h += 1 if rest[0] == '#' else -1
        rest = rest[1:]
    return 12 * (int(rest) + 1) + h
