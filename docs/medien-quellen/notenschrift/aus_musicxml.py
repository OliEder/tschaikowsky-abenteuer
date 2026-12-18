#!/usr/bin/env python3
"""Liest die Melodiestimme eines Stücks aus der MusicXML-Partitur der Klangwerkstatt und schreibt sie in der Form des Spiels
(`[Ton, Dauer in Achteln, Zeichen]`, Pausen als Ton 'r') nach werkstatt/puzzle/noten.js.

Quelle (nur gelesen, nichts dort ändern): <quelle>/noten/<stueck>.musicxml (ganze Partitur des Ausschnitts, klingend notiert),
<quelle>/noten/<stueck>-melodie.musicxml (einstimmig, die Melodie des Katalogs) und <quelle>/stuecke/<stueck>.json (der Notentext: Rolle jeder Stimme
und jedes Ereignisses, daraus ergibt sich, welche Stimme die Melodie führt, wenn sie wandert). Standard: /Users/oliver-marcuseder/craft-out/klangwerkstatt/klang.
Die Noten selbst sind die eigene Abschrift der Klangwerkstatt nach der Erstausgabe Jurgenson 1892 (gemeinfrei); siehe docs/medien.md, Abschnitt Notenschrift.

Aufruf (aus dem Hauptordner des Projekts):
    python3 docs/medien-quellen/notenschrift/aus_musicxml.py                  # alle Stücke prüfen und werkstatt/puzzle/noten.js schreiben
    python3 docs/medien-quellen/notenschrift/aus_musicxml.py --zeigen walzer  # ein Stück als Text ausgeben
    python3 docs/medien-quellen/notenschrift/aus_musicxml.py --quelle ORDNER

Nur Standardbibliothek. Was übernommen wird: Töne mit geschriebener Tonhöhe (Vorzeichen und Tonart aus dem MusicXML), Dauern (Punkte, Triolen), Pausen, Haltebögen (auch über den Taktstrich),
Staccato (als Punkt). Was nicht übernommen wird und im Bericht steht: Bögen (Legato), Akzente, Dynamik, Vorschläge, Läufe aus Quintolen und Septolen (die Takte werden dann nicht gewählt).
Prüfung: Die Melodie des Katalogs (`-melodie.musicxml`) muss Note für Note mit dem Anfang der längeren Fassung übereinstimmen (Einsatz und Tonhöhe, nach dem Oktavversatz des Katalogs).
"""
import json, os, re, sys
import xml.etree.ElementTree as ET
from fractions import Fraction as F

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.abspath(os.path.join(HIER, '..', '..', '..'))
STANDARD_QUELLE = '/Users/oliver-marcuseder/craft-out/klangwerkstatt/klang'
ZIEL = os.path.join(WURZEL, 'werkstatt', 'puzzle', 'noten.js')

# Die gewählten Ausschnitte (Takte der Partitur, einschließlich). Grund und Prüfung stehen im Bericht.
AUSWAHL = {}   # wird unten gefüllt (nach den Hilfsfunktionen, die Zahlen brauchen)

STUFE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
# Dauern, die notenbild zeichnet, in Achteln
ERLAUBT = sorted({F(1, 4), F(1, 2), F(3, 4), F(1), F(3, 2), F(2), F(3), F(4), F(6), F(8), F(1, 3), F(2, 3), F(4, 3)})
TRIOLEN = {F(1, 3), F(2, 3), F(4, 3)}


def midi(step, alter, okt):
    return 12 * (okt + 1) + STUFE[step] + alter


def tonname(step, alter, okt):
    return step.lower() + ('#' * alter if alter > 0 else 'b' * (-alter)) + str(okt)


class Ev:
    """Ein Ereignis eines Takts: Position und Länge in Vierteln."""
    __slots__ = ('on', 'dur', 'step', 'alter', 'okt', 'pause', 'tie_start', 'tie_stop', 'stacc', 'grace', 'voice', 'tuplet', 'takt')

    def __init__(self, **k):
        for s in self.__slots__:
            setattr(self, s, k.get(s))

    @property
    def midi(self):
        return midi(self.step, self.alter, self.okt)

    def __repr__(self):
        return ('r' if self.pause else tonname(self.step, self.alter, self.okt)) + '@%s/%s' % (self.on, self.dur)


def lies_stimmen(pfad):
    """MusicXML -> {Stimmenname: {Taktnummer: [Ev]}}, dazu (Quinten, (Zähler, Nenner)) je Takt der ersten Stimme."""
    root = ET.parse(pfad).getroot()
    namen = {sp.get('id'): sp.findtext('part-name') for sp in root.find('part-list').findall('score-part')}
    out, tonart, takt = {}, {}, {}
    for teil in root.findall('part'):
        name = namen[teil.get('id')]
        takte = {}
        div, fifths, zeit = 1, 0, (4, 4)
        for m in teil.findall('measure'):
            nr = int(m.get('number'))
            a = m.find('attributes')
            if a is not None:
                if a.findtext('divisions'):
                    div = int(a.findtext('divisions'))
                k = a.find('key')
                if k is not None:
                    fifths = int(k.findtext('fifths'))
                t = a.find('time')
                if t is not None:
                    zeit = (int(t.findtext('beats')), int(t.findtext('beat-type')))
            if teil is root.findall('part')[0]:
                tonart[nr] = fifths
                takt[nr] = zeit
            pos, letzte, evs = 0, 0, []
            for c in m:
                if c.tag == 'backup':
                    pos -= int(c.findtext('duration'))
                elif c.tag == 'forward':
                    pos += int(c.findtext('duration'))
                elif c.tag == 'note':
                    grace = c.find('grace') is not None
                    akkord = c.find('chord') is not None
                    d = 0 if grace else int(c.findtext('duration'))
                    beginn = letzte if akkord else pos
                    ties = {t.get('type') for t in c.findall('tie')}
                    tm = c.find('time-modification')
                    ev = Ev(on=F(beginn, div), dur=F(d, div), pause=c.find('rest') is not None, tie_start='start' in ties, tie_stop='stop' in ties,
                            stacc=c.find('notations/articulations/staccato') is not None or c.find('notations/articulations/staccatissimo') is not None,
                            grace=grace, voice=c.findtext('voice'), tuplet=(int(tm.findtext('actual-notes')), int(tm.findtext('normal-notes'))) if tm is not None else None, takt=nr)
                    p = c.find('pitch')
                    if p is not None:
                        ev.step, ev.alter, ev.okt = p.findtext('step'), int(float(p.findtext('alter') or 0)), int(p.findtext('octave'))
                    evs.append(ev)
                    if not akkord:
                        letzte = pos
                        pos += d
            takte[nr] = evs
        out[name] = takte
    return out, tonart, takt


def melodie_takte(st):
    """Aus dem Notentext: je Takt die Stimme, die in diesem Takt die meisten Melodie-Ereignisse hat (Rolle melodie)."""
    z = {}
    for s in st['stimmen']:
        for e in s['ereignisse']:
            if e.get('rolle', s['rolle']) == 'melodie':
                z.setdefault(e['takt'], {}).setdefault(s['id'], 0)
                z[e['takt']][s['id']] += 1
    # Reihenfolge der Stimmen im Notentext entscheidet bei Gleichstand (Verdopplungen: Klarinette 1 und Trompete 1 spielen dasselbe)
    ordnung = [s['id'] for s in st['stimmen']]
    return {t: max(c, key=lambda n: (c[n], -ordnung.index(n))) for t, c in z.items()}


def oberstimme(evs, taktlaenge):
    """Töne eines Takts einer Stimme -> Linie: höchster Ton je Einsatz, kein Einsatz, solange der vorige Ton noch klingt; Vorschläge entfallen."""
    nach = {}
    for e in evs:
        if e.pause or e.grace:
            continue
        if e.on not in nach or e.midi > nach[e.on].midi:
            nach[e.on] = e
    linie, ende = [], F(-1)
    for on in sorted(nach):
        e = nach[on]
        if on < ende:
            continue
        linie.append(e)
        ende = on + e.dur
    return linie


# ---------------------------------------------------------------------------------------------------- ein Takt der Melodielinie
def einheit(v):
    """Raster in Achteln, auf dem ein Notenwert beginnen soll (Punktierte: auf dem Raster ihres Grundwerts)."""
    if v in (F(3, 4), F(3, 2), F(3), F(6)):
        return v * 2 / 3
    return v


def zerlegen(start, dauer):
    """Dauer (in Achteln) in darstellbare Werte zerlegen, die auf ihrem Raster beginnen: [(Wert)], oder None."""
    teile, rest, pos = [], dauer, start
    while rest > 0:
        wahl = None
        triolisch = (rest * 3).denominator == 1 and (rest.denominator == 3 or pos.denominator == 3)
        kandidaten = [v for v in reversed(ERLAUBT) if v <= rest and ((v in TRIOLEN) == triolisch)]
        for v in kandidaten:
            e = einheit(v)
            if (pos / e).denominator == 1:
                wahl = v
                break
        if wahl is None and kandidaten:
            wahl = kandidaten[0]
        if wahl is None:
            return None
        teile.append(wahl)
        rest -= wahl
        pos += wahl
    return teile


def takt_linie(evs, laenge_q):
    """Die Töne einer Stimme in einem Takt -> (Liste [(Beginn in Achteln, Dauer in Achteln, Ereignis oder None, bindung, staccato)], Befund).
    Befund: '' wenn sauber; sonst der Grund, warum der Takt nicht übernommen werden sollte."""
    ton = [e for e in evs if not e.pause and not e.grace]
    nach = {}
    for e in ton:
        nach.setdefault(e.on, []).append(e)
    befund = []
    linie = []
    if len({e.voice for e in ton}) > 1:
        befund.append('zwei Stimmen im Takt (%s)' % ', '.join(sorted({e.voice for e in ton})))
    for on in sorted(nach):
        g = nach[on]
        top = max(g, key=lambda e: e.midi)
        if len({e.dur for e in g}) > 1 or len({e.voice for e in g}) > 1 and len({e.dur for e in g}) > 1:
            befund.append('Akkord mit verschiedenen Längen bei %s' % on)
        linie.append(top)
    # Haltebögen innerhalb des Takts zusammenfassen (Aufsplitterungen wie 1/4 + 1/16 + 1/48 ergeben eine Länge)
    verb = []
    for e in linie:
        if verb and verb[-1].tie_start and e.tie_stop and verb[-1].midi == e.midi and verb[-1].on + verb[-1].dur == e.on:
            v = verb[-1]
            neu = Ev(**{s: getattr(v, s) for s in Ev.__slots__})
            neu.dur = v.dur + e.dur
            neu.tie_start = e.tie_start
            verb[-1] = neu
        else:
            verb.append(e)
    # Überlappungen: ein Ton beginnt, bevor der vorige endet
    for a, b in zip(verb, verb[1:]):
        if a.on + a.dur > b.on:
            befund.append('mehrstimmig: %s überlappt %s' % (a, b))
    # Lücken zu Pausen, Längen prüfen
    aus, pos = [], F(0)
    for e in verb:
        if e.on > pos:
            aus.append((pos * 2, (e.on - pos) * 2, None, False, False))
        aus.append((e.on * 2, e.dur * 2, e, e.tie_start, e.stacc))
        pos = e.on + e.dur
    if pos < laenge_q:
        aus.append((pos * 2, (laenge_q - pos) * 2, None, False, False))
    for beg, d, e, b, s in aus:
        if d not in ERLAUBT and zerlegen(beg, d) is None:
            befund.append('Länge %s Achtel nicht darstellbar bei %s' % (d, e or 'Pause'))
    return aus, '; '.join(befund)


# ---------------------------------------------------------------------------------------------------- Vereinfachen, Zerlegen, Zusammenbauen
def vereinfachen(aus, takt_nr, protokoll):
    """Läufe aus Quintolen, Septolen und Neunteln (nicht darstellbar) auslassen: steht der Lauf am Ende des Takts hinter lauter Pausen, wird er zur Pause (Auftaktlauf),
    sonst bleibt sein erster Ton so lang wie der ganze Lauf. Wie die Katalogfassung der Klangwerkstatt. Rückgabe: neue Liste."""
    neu, i = [], 0
    nicht = lambda x: x[2] is not None and x[1] not in ERLAUBT and zerlegen(x[0], x[1]) is None
    while i < len(aus):
        beg, d, e, b, s = aus[i]
        if nicht(aus[i]):
            j, T = i, F(0)
            while j < len(aus) and nicht(aus[j]):
                T += aus[j][1]
                j += 1
            if j == len(aus) and neu and all(x[2] is None for x in neu):
                neu.append((beg, T, None, False, False))
                protokoll.append((takt_nr, 'Auftaktlauf aus %d Tönen (%s bis %s) ausgelassen, als Pause gesetzt' % (j - i, e, aus[j - 1][2])))
            else:
                neu.append((beg, T, e, False, s))
                protokoll.append((takt_nr, 'Lauf aus %d Tönen (%s bis %s) ausgelassen, der erste Ton wird gehalten' % (j - i, e, aus[j - 1][2])))
            i = j
            continue
        neu.append(aus[i])
        i += 1
    voll = []                      # nebeneinanderliegende Pausen zusammenfassen
    for x in neu:
        if voll and voll[-1][2] is None and x[2] is None:
            v = voll[-1]
            voll[-1] = (v[0], v[1] + x[1], None, False, False)
        else:
            voll.append(x)
    return voll


def zu_eintraegen(aus, okt_versatz, taktbeginn_q, takt_nr):
    """[(Beginn, Dauer, Ev|None, bindung, staccato)] -> Einträge des Spiels [[Ton, Dauer, Zeichen], …] und die Einsatzorte (Takt, Viertel im Takt)."""
    eintraege, orte = [], []
    for beg, d, e, bindung, stacc in aus:
        teile = [d] if d in ERLAUBT else zerlegen(beg, d)
        if teile is None:
            raise ValueError('Takt %d: Dauer %s nicht darstellbar' % (takt_nr, d))
        pos = beg
        for k, t in enumerate(teile):
            letzte = k == len(teile) - 1
            flags = ''
            if e is not None and (bindung if letzte else True):
                flags += 'b'
            if e is not None and stacc:
                flags += 's'
            ton = 'r' if e is None else tonname(e.step, e.alter, e.okt + okt_versatz // 12)
            eintraege.append([ton, t, flags])
            orte.append((takt_nr, float(pos / 2)))
            pos += t
    return eintraege, orte


def js_zahl(f):
    f = F(f)
    if f.denominator == 1:
        return str(f.numerator)
    if f.denominator in (2, 4):
        return repr(float(f))
    return '%d/%d' % (f.numerator, f.denominator)


# ---------------------------------------------------------------------------------------------------- ein Stück
AUSWAHL = {
    # Stück: (erster Takt, letzter Takt) der Partitur
    'walzer': (38, 49), 'marsch': (1, 8), 'zuckerfee': (5, 12), 'trepak': (1, 8),
    'ouverture': (1, 12), 'rohrfloeten': (3, 8), 'chinesisch': (2, 12), 'arabisch': (14, 25),
}


def lies_katalog_js(ids):
    """Noten der Melodien im Spiel (raeume/katalog.js): {id: [[Ton, Dauer], …]}. Zum Oktavversatz: das Spiel notiert zwischen c4 und c6."""
    text = open(os.path.join(WURZEL, 'raeume', 'katalog.js'), encoding='utf-8').read()
    kopf = text.index('melodien:{')
    out = {}
    for sid in ids:
        pos = text.index('\n  %s:' % sid, kopf)
        i = text.index('noten:[[', pos) + len('noten:')
        tiefe, j = 0, i
        while True:
            tiefe += text[j] == '['
            tiefe -= text[j] == ']'
            j += 1
            if tiefe == 0:
                break
        out[sid] = json.loads(text[i:j].replace("'", '"'))
    return out


def lies_melodie_datei(pfad):
    stimmen, tonart, takt = lies_stimmen(pfad)
    return stimmen['Melodie'], tonart, takt


def baue_stueck(sid, quelle, von, bis):
    stimmen, tonart, takt = lies_stimmen(os.path.join(quelle, 'noten', sid + '.musicxml'))
    st = json.load(open(os.path.join(quelle, 'stuecke', sid + '.json'), encoding='utf-8'))
    mt = melodie_takte(st)
    protokoll, bericht = [], []
    takte_aus, alle_ev, stimmen_takt = {}, {}, {}
    zeit = takt[von]
    vorige = None                     # Stimme des vorigen Takts, wenn dort ein Haltebogen in diesen Takt reicht
    for b in range(von, bis + 1):
        if takt[b] != zeit or tonart[b] != tonart[von]:
            raise ValueError('%s Takt %d: Takt- oder Tonart wechselt im Ausschnitt' % (sid, b))
        lq = F(zeit[0] * 4, zeit[1])
        teil = mt.get(b)
        if teil is None and vorige is not None:
            fort = [e for e in stimmen[vorige].get(b, []) if not e.pause and not e.grace]
            if fort and fort[0].tie_stop and fort[0].on == 0:
                teil = vorige          # der Ton aus dem vorigen Takt klingt hier weiter (gebunden)
        if teil is None:
            vorige = None
            takte_aus[b] = [(F(0), lq * 2, None, False, False)]
            alle_ev[b] = []
            bericht.append((b, 'keine Melodie in diesem Takt, ganze Pause'))
            continue
        evs = stimmen[teil].get(b, [])
        aus, befund = takt_linie(evs, lq)
        alle_ev[b] = [x[2] for x in aus if x[2] is not None]
        rest = [x for x in befund.split('; ') if x and 'nicht darstellbar' not in x]
        if rest:
            raise ValueError('%s Takt %d (%s): %s' % (sid, b, teil, '; '.join(rest)))
        aus = vereinfachen(aus, b, protokoll)
        if sum(x[1] for x in aus) != lq * 2:
            raise ValueError('%s Takt %d: Längen ergeben %s statt %s Achtel' % (sid, b, sum(x[1] for x in aus), lq * 2))
        takte_aus[b] = aus
        bericht.append((b, teil))
        mel = [x for x in aus if x[2] is not None]
        vorige = teil if mel and mel[-1][3] else None
        stimmen_takt[b] = teil
    return dict(takte=takte_aus, ev=alle_ev, zeit=zeit, tonart=tonart[von], stimmen_je_takt={b: stimmen_takt.get(b) for b in range(von, bis + 1)}, protokoll=protokoll, bericht=bericht)


def vergleiche_katalog(sid, quelle, ev):
    """Die einstimmige Melodiedatei muss Note für Note zum Anfang passen: Einsatz (Takt, Position) und Tonhöhe, nach einem festen Oktavversatz."""
    mel, _, _ = lies_melodie_datei(os.path.join(quelle, 'noten', sid + '-melodie.musicxml'))
    diffs, fehlt, sonst = [], [], []
    for b, evs in sorted(mel.items()):
        if b not in ev:
            continue                      # Takte außerhalb des gewählten Ausschnitts
        ton = [e for e in evs if not e.pause and not e.grace]
        mein = {e.on: e for e in ev.get(b, [])}
        for e in ton:
            m = mein.get(e.on)
            if m is None:
                fehlt.append('Takt %d, Position %s: %s fehlt in der längeren Fassung' % (b, e.on, e))
                continue
            d = e.midi - m.midi
            diffs.append((d, 'Takt %d, Position %s: Melodiedatei %s, Partitur %s' % (b, e.on, e, m)))
            if (e.step, e.alter) != (m.step, m.alter) and d % 12 == 0:
                sonst.append('Takt %d: Schreibung %s gegen %s' % (b, e, m))
    if not diffs:
        raise ValueError(sid + ': keine gemeinsamen Noten mit der Melodiedatei')
    zahlen = [d for d, _ in diffs]
    haeufig = max(set(zahlen), key=zahlen.count)
    schief = [t for d, t in diffs if d != haeufig]
    return haeufig, len(diffs), fehlt, schief, sonst, {b for b in mel}


def abgleich_zeiten(sid, eintraege, orte, zeiten):
    """Zu den Einsätzen der Noten die Zeit in der Summ-Aufnahme suchen (audio/stuecke/zeiten.json, stimme: Takt und Zählzeit in Vierteln). Rückgabe: (Datei, von, bis, Dauer, [Zeit oder None je Eintrag])."""
    schluessel = next((k for k in zeiten if k.startswith(sid + '/') and '-summen-' in k), None)
    if not schluessel:
        return None
    e = zeiten[schluessel]
    m = re.search(r'-summen-(\d+)-(\d+)\.mp3$', schluessel)
    stimme = e['stimme']
    zeit = []
    for k, (ton, d, flags) in enumerate(eintraege):
        fortsetzung = k > 0 and 'b' in eintraege[k - 1][2] and eintraege[k - 1][0] == ton
        if ton == 'r' or fortsetzung:
            zeit.append(None)
            continue
        t = next((x['t'] for x in stimme if x['takt'] == orte[k][0] and abs(x['zz'] - orte[k][1]) < 0.02), None)
        zeit.append(t)
    return 'audio/stuecke/' + schluessel, int(m.group(1)), int(m.group(2)), e['dauer'], zeit


def schreibe_js(daten, pfad):
    zeilen = ['"use strict";',
              '/* Längere Fassungen der Melodien für die Notenblätter der Werkstatt „Puzzle“. ERZEUGT von docs/medien-quellen/notenschrift/aus_musicxml.py, nicht von Hand ändern.',
              '   Quelle: die MusicXML-Partituren der Klangwerkstatt (eigene Abschrift nach der Erstausgabe Jurgenson 1892, gemeinfrei; docs/medien.md, Abschnitt Notenschrift),',
              '   die Melodiestimme über den Ausschnitt `von` bis `bis` (Takte der Partitur). Form wie im Spiel: [Ton, Dauer in Achteln, Zeichen] (Ton r = Pause, Zeichen b = Haltebogen, s = Staccato),',
              '   dazu je Eintrag der Einsatz [Takt, Viertel im Takt] und, wo es die Summ-Aufnahme gibt, ihre Zeit in Sekunden (zeit). */',
              'const NOTEN_LANG={']
    for sid, d in daten.items():
        def eintrag(e):
            t = "'%s',%s" % (e[0], js_zahl(e[1]) if not isinstance(e[1], F) else js_zahl(e[1]))
            return '[%s%s]' % (t, (",'%s'" % e[2]) if e[2] else '')
        zeilen.append(' %s:{takt:%r,tonart:%d,von:%d,bis:%d,oktave:%d,' % (sid, d['takt'], d['tonart'], d['von'], d['bis'], d['oktave']))
        zeilen.append('  noten:[%s],' % ','.join(eintrag(e) for e in d['noten']))
        zeilen.append('  orte:[%s],' % ','.join('[%d,%s]' % (a, repr(b)) for a, b in d['orte']))
        if d.get('summen'):
            f, v, b, dauer, zeit = d['summen']
            zeilen.append("  summen:{datei:'%s',von:%d,bis:%d,dauer:%s,zeit:[%s]}," % (f, v, b, dauer, ','.join('null' if z is None else repr(z) for z in zeit)))
        zeilen.append('  katalog:{takte:[%d,%d],noten:%d},' % (d['katalog_von'], d['katalog_bis'], d['katalog_noten']))
        zeilen.append('  vereinfacht:%s},' % json.dumps(d['vereinfacht'], ensure_ascii=False))
    zeilen.append('};')
    zeilen.append("if(typeof module!=='undefined')module.exports=NOTEN_LANG;")
    open(pfad, 'w', encoding='utf-8').write('\n'.join(zeilen) + '\n')


def main(argv):
    quelle = STANDARD_QUELLE
    zeigen = None
    a = argv[1:]
    while a:
        x = a.pop(0)
        if x == '--quelle':
            quelle = a.pop(0)
        elif x == '--zeigen':
            zeigen = a.pop(0)
    zeiten = json.load(open(os.path.join(WURZEL, 'audio', 'stuecke', 'zeiten.json'), encoding='utf-8'))['dateien']
    daten, text = {}, []
    KATALOG_SPIEL = lies_katalog_js(list(AUSWAHL))
    for sid, (von, bis) in AUSWAHL.items():
        if zeigen and sid != zeigen:
            continue
        r = baue_stueck(sid, quelle, von, bis)
        versatz_xml, n_gemeinsam, fehlt, schief, sonst, mel_takte = vergleiche_katalog(sid, quelle, r['ev'])
        # Oktave wie im Spiel: erste Note des Ausschnitts gegen die erste Note der Katalogmelodie des Spiels (raeume/katalog.js); beide müssen dieselbe Tonhöhenklasse haben
        erster = next(x[2] for bb in range(von, bis + 1) for x in r['takte'][bb] if x[2] is not None)
        spiel = KATALOG_SPIEL[sid][0][0]
        spiel_midi = midi(spiel[0].upper(), 1 if '#' in spiel else -1 if spiel[1:2] == 'b' else 0, int(spiel[-1]))
        if (spiel_midi - erster.midi) % 12:
            raise ValueError('%s: erster Ton im Spiel (%s) passt nicht zur Partitur (%s)' % (sid, spiel, erster))
        versatz = spiel_midi - erster.midi
        eintraege, orte, taktlaenge = [], [], F(r['zeit'][0] * 8, r['zeit'][1])
        taktstart = {}
        for b in range(von, bis + 1):
            e, o = zu_eintraegen(r['takte'][b], versatz, None, b)
            taktstart[b] = len(eintraege)
            eintraege += e
            orte += o
        alle = [x for x in eintraege if x[0] != 'r']
        toene = [x[0] for x in alle]
        tiefste = min(midi(t[0].upper(), 1 if '#' in t else -1 if t[1:2] == 'b' else 0, int(t[-1])) for t in toene)
        hoechste = max(midi(t[0].upper(), 1 if '#' in t else -1 if t[1:2] == 'b' else 0, int(t[-1])) for t in toene)
        if tiefste < 57 or hoechste > 88:
            text.append('%s: Tonumfang %d bis %d liegt außerhalb von a3 bis e6' % (sid, tiefste, hoechste))
        kt = sorted(mel_takte & set(range(von, bis + 1)))
        ab = abgleich_zeiten(sid, eintraege, orte, zeiten)
        daten[sid] = dict(takt='%d/%d' % r['zeit'], tonart=r['tonart'], von=von, bis=bis, oktave=versatz, noten=eintraege, orte=orte,
                          katalog_von=kt[0], katalog_bis=kt[-1], katalog_noten=n_gemeinsam, summen=ab,
                          vereinfacht=['Takt %d: %s' % x for x in r['protokoll']] + sonst)
        if ab:
            gesamt = sum(1 for z, x in zip(ab[4], eintraege) if x[0] != 'r')
            treffer = sum(1 for z in ab[4] if z is not None)
            text.append('   Summ-Aufnahme %s (Takte %d bis %d, %.1f s): %d von %d Einsätzen mit Zeit' % (ab[0], ab[1], ab[2], ab[3], treffer, treffer + sum(1 for z, x, k in zip(ab[4], eintraege, range(len(eintraege))) if z is None and x[0] != 'r' and not (k > 0 and 'b' in eintraege[k - 1][2] and eintraege[k - 1][0] == x[0]))))
            if ab[1] > von or ab[2] < bis:
                text.append('   ACHTUNG: Ausschnitt liegt nicht ganz in der Summ-Aufnahme')
        text.append('%s: Takte %d bis %d (%d), %d Noten, %d Pausen, Oktavversatz im Spiel %+d (Melodiedatei %+d), Katalogtakte %s mit %d Noten stimmen überein%s' % (
            sid, von, bis, bis - von + 1, len(alle), len(eintraege) - len(alle), versatz, versatz_xml, sorted(mel_takte & set(range(von, bis + 1))), n_gemeinsam, ('; Abweichungen: %s' % (fehlt[:2] + schief[:2])) if fehlt or schief else ''))
        if zeigen:
            for b in range(von, bis + 1):
                text.append('   Takt %2d %-18s %s' % (b, r['stimmen_je_takt'][b] or '-', ' '.join(('r' if e is None else tonname(e.step, e.alter, e.okt + versatz // 12)) + ':' + js_zahl(d) for beg, d, e, bi, st in r['takte'][b])))
        for t, g in r['protokoll']:
            text.append('   Takt %d: %s' % (t, g))
        for s in sonst[:3]:
            text.append('   ' + s)
    print('\n'.join(text))
    if not zeigen:
        schreibe_js(daten, ZIEL)
        print('geschrieben:', ZIEL)
    return daten, zeiten


if __name__ == '__main__':
    main(sys.argv)
