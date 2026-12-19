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
    python3 docs/medien-quellen/notenschrift/aus_musicxml.py --katalog        # die langen Fassungen des Katalogs (K43) prüfen und in raeume/katalog.js schreiben
    python3 docs/medien-quellen/notenschrift/aus_musicxml.py --katalog --zeigen marsch   # ein Stück des Katalogs als Text ausgeben, nichts schreiben
    python3 docs/medien-quellen/notenschrift/aus_musicxml.py --katalog --pruefen         # nur prüfen, ob raeume/katalog.js zum Skript passt (Exit 1 sonst)

Katalog (--katalog): Je Melodie des Spiels zwei lange Fassungen derselben Takte (KATALOG_AUSWAHL: erster und letzter Takt der Partitur, Zahl der Takte für kleine Ansichten, Regel des Vereinfachens,
Oktavversatz): `profi.noten` ist das Original (Sechzehntel, Triolen, punktierte Werte, Pausen, Haltebögen; Läufe aus Quintolen, Septolen und Neunteln, die das Notenbild nicht zeichnet, sind ausgelassen),
`noten` die vereinfachte Fassung (nur Achtel und länger, nur Töne der Partitur an ihrer Stelle im Takt, ganze Takte). Die Regel des Vereinfachens ist dieselbe wie `Fassungen.vereinfache()` in
werkstatt/fassungen/rein.js (Port nach Python; tests/raeume.test.js prüft, dass jeder Ton der vereinfachten Fassung in der Partitur an derselben Stelle steht). Gleichzeitig singende
Stimmen, die die Melodie weitergeben (Marsch: Violinen mit dem Sechzehntel-Auftakt am Ende von Takt 4), werden zur Melodielinie zusammengefügt; zweite Stimmen, die nur dieselben Einsätze verdoppeln, entfallen.
Das Ergebnis steht zwischen den Zeilen `/* noten:anfang … */` und `/* noten:ende */` in raeume/katalog.js (const NOTEN_KATALOG).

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


def melodie_stimmen(st):
    """Aus dem Notentext: je Takt alle Stimmen, die dort Melodie-Ereignisse haben (die mit den meisten zuerst)."""
    z = {}
    for s_ in st['stimmen']:
        for e in s_['ereignisse']:
            if e.get('rolle', s_['rolle']) == 'melodie':
                z.setdefault(e['takt'], {}).setdefault(s_['id'], 0)
                z[e['takt']][s_['id']] += 1
    ordnung = [s_['id'] for s_ in st['stimmen']]
    return {t: sorted(c, key=lambda n: (-c[n], ordnung.index(n))) for t, c in z.items()}


def weitere_toene(haupt, andere):
    """Töne anderer Melodiestimmen, die keinen Ton der Hauptstimme überdecken (zum Beispiel das Sechzehntel, mit dem die Violinen am Ende von Takt 4 in ihre Antwort einsetzen)."""
    ton = [e for e in haupt if not e.pause and not e.grace]
    ergaenzt = []
    for evs in andere:
        for e in evs:
            if e.pause or e.grace:
                continue
            if all(e.on + e.dur <= p.on or p.on + p.dur <= e.on for p in ton + ergaenzt):
                ergaenzt.append(e)
    return ergaenzt


def glatt(aus, laenge_achtel, takt_nr, protokoll):
    """Töne, deren Länge sich nicht schreiben lässt (zum Beispiel 2,4 Viertel aus Halber, punktiertem Sechzehntel und Quintolen-Rest), werden auf ein ganzes Sechzehntelviertel abgerundet;
    die Pausen werden aus den Lücken neu gebildet, der Takt bleibt voll."""
    toene = [x for x in aus if x[2] is not None]
    neu, pos = [], F(0)
    geaendert = any(x[2] is None and x[1] not in ERLAUBT and zerlegen(x[0], x[1]) is None for x in aus)
    for beg, d, e, b, s_ in toene:
        if d not in ERLAUBT and zerlegen(beg, d) is None:
            alt, d = d, F(int(d * 4), 4)
            protokoll.append((takt_nr, 'Länge %s Achtel (Haltebogen mit Quintolen-Rest) nicht darstellbar, auf %s abgerundet' % (('%g' % float(alt)).replace('.', ','), ('%g' % float(d)).replace('.', ','))))
            geaendert = True
        if beg > pos:
            neu.append((pos, beg - pos, None, False, False))
        neu.append((beg, d, e, b, s_))
        pos = beg + d
    if pos < laenge_achtel:
        neu.append((pos, laenge_achtel - pos, None, False, False))
    return neu if geaendert else aus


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
    stimmen_im_takt = {e.voice for e in ton}
    if len(stimmen_im_takt) > 1:
        # eine zweite Stimme darf nur die Einsätze der ersten verdoppeln (Oberstimme zählt, dasselbe oder ein Akkordton); sonst bleibt der Takt zweistimmig und wird nicht übernommen
        haupt = max(stimmen_im_takt, key=lambda v: sum(1 for e in ton if e.voice == v))
        einsaetze = {e.on for e in ton if e.voice == haupt}
        if any(e.on not in einsaetze for e in ton if e.voice != haupt):
            befund.append('zwei Stimmen im Takt (%s)' % ', '.join(sorted(stimmen_im_takt)))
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


# Oktavversatz der Noten im Spiel gegen die klingenden Töne der Partitur (das Spiel notiert zwischen a3 und e6; Walzer: Hörner klingen eine Oktave tiefer, Zuckerfee, Rohrflöten und
# Chinesischer Tanz klingen eine Oktave höher als notiert)
OKTAVEN = {'walzer': 12, 'marsch': 0, 'zuckerfee': -12, 'trepak': 0, 'ouverture': 0, 'rohrfloeten': -12, 'chinesisch': -12, 'arabisch': 0, 'spanisch': 0, 'schneeflocken': 0}


def lies_melodie_datei(pfad):
    stimmen, tonart, takt = lies_stimmen(pfad)
    return stimmen['Melodie'], tonart, takt


def baue_stueck(sid, quelle, von, bis, katalog=False):
    """katalog=True (Katalog des Spiels): weitere Melodiestimmen im Takt ergänzen (Auftakt einer anderen Stimme), nicht darstellbare Längen auf Sechzehntelviertel abrunden."""
    stimmen, tonart, takt = lies_stimmen(os.path.join(quelle, 'noten', sid + '.musicxml'))
    st = json.load(open(os.path.join(quelle, 'stuecke', sid + '.json'), encoding='utf-8'))
    mt = melodie_takte(st)
    mehr = melodie_stimmen(st) if katalog else {}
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
        if katalog:
            evs = evs + weitere_toene(evs, [stimmen[v].get(b, []) for v in mehr.get(b, []) if v != teil and v in stimmen])
        aus, befund = takt_linie(evs, lq)
        alle_ev[b] = [x[2] for x in aus if x[2] is not None]
        rest = [x for x in befund.split('; ') if x and 'nicht darstellbar' not in x]
        if rest:
            raise ValueError('%s Takt %d (%s): %s' % (sid, b, teil, '; '.join(rest)))
        aus = vereinfachen(aus, b, protokoll)
        if katalog:
            aus = glatt(aus, lq * 2, b, protokoll)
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

# ---------------------------------------------------------------------------------------------------- Katalog des Spiels (K43)
KATALOG_AUSWAHL = {
    # Stück: (erster Takt, letzter Takt der Partitur, Takte für kleine Ansichten, Regel des Vereinfachens)
    # Länge: der längere Ausschnitt, den es als Aufnahme gibt (alle Fassungen der Aufnahme decken ihn ab), höchstens 16 Takte; Beginn: der erste Takt mit Melodie
    'marsch': (1, 16, 4, 'zaehlzeit'),
    'walzer': (38, 53, 3, 'achtelraster'),
    'zuckerfee': (5, 16, 4, 'achtelraster'),
    'ouverture': (1, 16, 4, 'achtelraster'),
    'trepak': (1, 16, 4, 'achtelraster'),
    'chinesisch': (3, 16, 2, 'achtelraster'),
    'arabisch': (14, 29, 4, 'achtelraster'),
    'spanisch': (5, 20, 4, 'achtelraster'),
    'schneeflocken': (1, 8, 4, 'achtelraster'),
    'rohrfloeten': (3, 18, 4, 'achtelraster'),
}
KATALOG_DATEI = os.path.join(WURZEL, 'raeume', 'katalog.js')
MARKE_ANFANG = '/* noten:anfang'
MARKE_ENDE = '/* noten:ende */'
# Werte der vereinfachten Fassung (Achtel und länger) und Pausen, wie Fassungen.vereinfache() in werkstatt/fassungen/rein.js
EINFACH = [F(1, 4), F(1, 2), F(3, 4), F(1), F(3, 2), F(2), F(3), F(4), F(6), F(8)]
VEREINFACHT_ERLAUBT = [F(1), F(3, 2), F(2), F(3), F(4), F(6), F(8)]
PAUSEN = [F(8), F(6), F(4), F(3), F(2), F(3, 2), F(1), F(3, 4), F(1, 2), F(1, 4)]


def pausen_fuellen(von, bis, takt):
    """Pausenwerte, die eine Lücke füllen: nie über einen Taktstrich, größte zuerst."""
    liste, p = [], von
    while bis - p > 0:
        im_takt = takt - (p % takt)
        rest = min(bis - p, im_takt if im_takt > 0 else takt)
        w = next((x for x in PAUSEN if x <= rest), None)
        if w is None:
            raise ValueError('Lücke nicht zu füllen: %s' % rest)
        liste.append(['r', w, ''])
        p += w
    return liste


def vereinfache(noten, takt, regel):
    """Port von Fassungen.vereinfache() (werkstatt/fassungen/rein.js). noten: [[Ton, Wert (Fraction), Zeichen]]; Rückgabe dieselbe Form.
    Fenster = Zählzeit ('zaehlzeit') oder Achtel ('achtelraster'); in jedem Fenster bleibt der erste Ton an seiner Stelle, anschließende Töne ohne Pause werden zusammengefasst,
    alles andere entfällt, Pausen füllen die Lücken."""
    zaehler, nenner = (int(x) for x in takt.split('/'))
    be, zaehlzeit = F(zaehler * 8, nenner), F(8, nenner)
    ev, p = [], F(0)
    for i, n in enumerate(noten):
        ev.append(dict(i=i, ton=n[0], wert=n[1], zeichen=n[2], pos=p, pause=n[0] == 'r'))
        p += n[1]
    gesamt = p
    fenster = zaehlzeit if regel == 'zaehlzeit' else F(1)
    if regel not in ('zaehlzeit', 'achtelraster'):
        raise ValueError('Unbekannte Regel: ' + regel)
    bei = lambda pos: next((e for e in ev if e['pos'] == pos), None)

    def abrunden(w):
        k = [x for x in EINFACH if x <= w]
        return k[-1] if k else F(1)

    aus, cursor, w = [], F(0), 0
    while w * fenster < gesamt:
        ws, we = w * fenster, w * fenster + fenster
        w += 1
        erster = next((e for e in ev if ws <= e['pos'] < we and not e['pause']), None)
        if erster is None or erster['pos'] < cursor:
            continue
        if regel == 'achtelraster' and erster['pos'] != ws:
            continue
        takt_ende = (int(erster['pos'] // be) + 1) * be
        ende = erster['pos'] + erster['wert']
        lim = max(we, ende)
        letzter = erster
        n = bei(ende)
        while n and not n['pause'] and n['pos'] < takt_ende and (n['pos'] < lim or ('b' in letzter['zeichen'] and n['ton'] == letzter['ton'])):
            ende = n['pos'] + n['wert']
            letzter = n
            n = bei(ende)
        wert = ende - erster['pos']
        if regel == 'achtelraster':
            wert = max(F(1), F(int(wert + F(1, 2))))
        wert = min(wert, takt_ende - erster['pos'])
        if wert not in EINFACH:
            wert = abrunden(wert)
        aus.append(dict(ton=erster['ton'], pos=erster['pos'], wert=wert, zeichen=erster['zeichen']))
        cursor = max(erster['pos'] + wert, ende)
    for i, a in enumerate(aus):
        n = aus[i + 1] if i + 1 < len(aus) else None
        a['zeichen'] = a['zeichen'].replace('b', '')
        o = next((e for e in ev if e['pos'] == a['pos']), None)
        if o and 'b' in o['zeichen'] and n and n['ton'] == a['ton'] and a['pos'] + a['wert'] == n['pos']:
            a['zeichen'] += 'b'
    neu, p = [], F(0)
    for a in aus:
        if a['pos'] > p:
            neu += pausen_fuellen(p, a['pos'], be)
        neu.append([a['ton'], a['wert'], a['zeichen']])
        p = a['pos'] + a['wert']
    if gesamt > p:
        neu += pausen_fuellen(p, gesamt, be)
    return neu


def midi_von_ton(ton):
    m = re.match(r'^([a-g])(#|b)?(-?\d)$', ton)
    return 12 * (int(m.group(3)) + 1) + STUFE[m.group(1).upper()] + (1 if m.group(2) == '#' else -1 if m.group(2) == 'b' else 0)


def positionen(noten):
    """[(Beginn, Ton, Wert, Zeichen)] der Töne (ohne Pausen)."""
    aus, p = [], F(0)
    for n in noten:
        if n[0] != 'r':
            aus.append((p, n[0], n[1], n[2]))
        p += n[1]
    return aus


def katalog_stueck(sid, quelle):
    """Eine Melodie des Katalogs: Original (profi) und vereinfachte Fassung (noten), geprüft."""
    von, bis, anfang, regel = KATALOG_AUSWAHL[sid]
    versatz = OKTAVEN[sid]
    r = baue_stueck(sid, quelle, von, bis, katalog=True)
    zeit = r['zeit']
    takt = '%d/%d' % zeit
    be = F(zeit[0] * 8, zeit[1])
    profi = []
    for b in range(von, bis + 1):
        e, _ = zu_eintraegen(r['takte'][b], versatz, None, b)
        profi += [[x[0], F(x[1]), x[2]] for x in e]
    if profi and 'b' in profi[-1][2]:
        profi[-1][2] = profi[-1][2].replace('b', '')
    einfach = vereinfache(profi, takt, regel)
    # Prüfung
    zahl_takte = bis - von + 1
    for name, liste in (('profi', profi), ('noten', einfach)):
        gesamt = sum(x[1] for x in liste)
        if gesamt != be * zahl_takte:
            raise ValueError('%s %s: %s Achtel statt %s' % (sid, name, gesamt, be * zahl_takte))
        p = F(0)
        for x in liste:
            if p // be != (p + x[1] - F(1, 1000000)) // be:
                raise ValueError('%s %s: Note %s über dem Taktstrich bei %s' % (sid, name, x, p))
            p += x[1]
        toene = [midi_von_ton(x[0]) for x in liste if x[0] != 'r']
        if min(toene) < 57 or max(toene) > 88:
            raise ValueError('%s %s: Tonumfang %d bis %d außerhalb von a3 bis e6' % (sid, name, min(toene), max(toene)))
    if any(x[1] not in VEREINFACHT_ERLAUBT for x in einfach):
        raise ValueError('%s: vereinfachte Fassung mit Werten kürzer als ein Achtel: %s' % (sid, [x for x in einfach if x[1] not in VEREINFACHT_ERLAUBT][:3]))
    pro = {(p, t) for p, t, _, _ in positionen(profi)}
    fremd = [(p, t) for p, t, _, _ in positionen(einfach) if (p, t) not in pro]
    if fremd:
        raise ValueError('%s: Töne der vereinfachten Fassung stehen nicht so in der Partitur: %s' % (sid, fremd[:3]))
    erste_melodie = r['stimmen_je_takt']
    return dict(sid=sid, takt=takt, tonart=r['tonart'], von=von, bis=bis, anfang=anfang, regel=regel, profi=profi, noten=einfach, protokoll=r['protokoll'],
                stimmen=[erste_melodie[b] for b in range(von, bis + 1)], bar_laenge=be, fehlend=len(positionen(profi)) - len(positionen(einfach)))


def js_eintrag(x):
    z = js_zahl(x[1])
    return "['%s',%s%s]" % (x[0], z, (",'%s'" % x[2]) if x[2] else '')


def js_takte(liste, be):
    """Die Noten, ein Takt je Zeile."""
    zeilen, akt, p = [], [], F(0)
    for x in liste:
        akt.append(js_eintrag(x))
        p += x[1]
        if p % be == 0:
            zeilen.append('   ' + ','.join(akt))
            akt = []
    if akt:
        zeilen.append('   ' + ','.join(akt))
    return ',\n'.join(zeilen)


def hinweise_von(protokoll):
    """Hinweise für das Notenbild: ohne die Einsatzangaben in Klammern, ohne den Sonderfall eines einzelnen Tons."""
    return ['Takt %d: %s' % (n, re.sub(r' \([^)]*\)', '', g)) for n, g in protokoll if 'Lauf aus 1 Tönen' not in g]


def katalog_block(daten):
    z = [MARKE_ANFANG + ' (erzeugt von docs/medien-quellen/notenschrift/aus_musicxml.py --katalog, nicht von Hand ändern) */',
         '/* Lange Fassungen der Melodien nach der Partitur (eigene Abschrift der Klangwerkstatt nach der Erstausgabe Jurgenson 1892, gemeinfrei; docs/medien.md, Abschnitt Notenschrift). Je Melodie:',
         '   takt (echte Taktart), tonart (Vorzeichen der Partitur: 2 = zwei Kreuze, -2 = zwei Be), takte [erster, letzter] der Partitur (die Takte der Aufnahmen), anfang (Zahl der Takte für kleine Ansichten),',
         '   noten (vereinfacht: nur Achtel und länger, nur Töne der Partitur an ihrer Stelle im Takt, ganze Takte) und profi.noten (das Original: Sechzehntel, Triolen, punktierte Werte; dieselben Takte, dieselbe Taktart),',
         '   profi.hinweise (was das Notenbild nicht zeichnet und darum fehlt). Form einer Note: [Ton, Dauer in Achteln, Zeichen]; Ton r ist eine Pause, Zeichen b = Haltebogen zur nächsten Note, s = Staccato. */',
         'const NOTEN_KATALOG={']
    for k, d in enumerate(daten):
        be = d['bar_laenge']
        z.append(" %s:{takt:'%s',tonart:%d,takte:[%d,%d],anfang:%d," % (d['sid'], d['takt'], d['tonart'], d['von'], d['bis'], d['anfang']))
        z.append('  noten:[')
        z.append(js_takte(d['noten'], be) + '],')
        z.append('  profi:{noten:[')
        z.append(js_takte(d['profi'], be) + '],')
        z.append('   hinweise:%s}}%s' % (json.dumps(hinweise_von(d['protokoll']), ensure_ascii=False), ',' if k < len(daten) - 1 else ''))
    z.append('};')
    z.append(MARKE_ENDE)
    return '\n'.join(z)


def katalog_zeigen(d):
    z = ['%s: %s, Takte %d bis %d, %d Töne vereinfacht, %d Töne im Original (Regel %s), anfang %d' % (d['sid'], d['takt'], d['von'], d['bis'], len(positionen(d['noten'])), len(positionen(d['profi'])), d['regel'], d['anfang'])]
    for name, liste in (('profi', d['profi']), ('einfach', d['noten'])):
        be, p, akt, nr = d['bar_laenge'], F(0), [], d['von']
        for x in liste:
            akt.append('%s:%s%s' % (x[0], js_zahl(x[1]), x[2]))
            p += x[1]
            if p % be == 0:
                z.append('  %-7s %3d %s' % (name, nr, ' '.join(akt)))
                akt, nr = [], nr + 1
    for t in d['protokoll']:
        z.append('  Takt %d: %s' % t)
    return '\n'.join(z)


def main_katalog(quelle, zeigen, nur_pruefen):
    daten = []
    for sid in KATALOG_AUSWAHL:
        if zeigen and sid != zeigen:
            continue
        d = katalog_stueck(sid, quelle)
        daten.append(d)
        print(katalog_zeigen(d) if zeigen else '%-13s %s Takte %2d bis %2d (%2d), %3d Töne vereinfacht, %3d im Original, anfang %d%s' % (
            sid, d['takt'], d['von'], d['bis'], d['bis'] - d['von'] + 1, len(positionen(d['noten'])), len(positionen(d['profi'])), d['anfang'], ('; ' + '; '.join('Takt %d: %s' % t for t in d['protokoll'])) if d['protokoll'] else ''))
    if zeigen:
        return
    text = open(KATALOG_DATEI, encoding='utf-8').read()
    i, j = text.index(MARKE_ANFANG), text.index(MARKE_ENDE) + len(MARKE_ENDE)
    neu = text[:i] + katalog_block(daten) + text[j:]
    if nur_pruefen:
        if neu != text:
            print('raeume/katalog.js passt nicht zum Skript: python3 docs/medien-quellen/notenschrift/aus_musicxml.py --katalog')
            sys.exit(1)
        print('raeume/katalog.js passt zum Skript')
        return
    open(KATALOG_DATEI, 'w', encoding='utf-8').write(neu)
    print('geschrieben:', KATALOG_DATEI)


def main(argv):
    quelle = STANDARD_QUELLE
    zeigen = None
    katalog, pruefen, ziel = False, False, ZIEL
    a = argv[1:]
    while a:
        x = a.pop(0)
        if x == '--quelle':
            quelle = a.pop(0)
        elif x == '--zeigen':
            zeigen = a.pop(0)
        elif x == '--katalog':
            katalog = True
        elif x == '--pruefen':
            pruefen = True
        elif x == '--ziel':
            ziel = a.pop(0)
    if katalog:
        return main_katalog(quelle, zeigen, pruefen)
    zeiten = json.load(open(os.path.join(WURZEL, 'audio', 'stuecke', 'zeiten.json'), encoding='utf-8'))['dateien']
    daten, text = {}, []
    for sid, (von, bis) in AUSWAHL.items():
        if zeigen and sid != zeigen:
            continue
        r = baue_stueck(sid, quelle, von, bis)
        versatz_xml, n_gemeinsam, fehlt, schief, sonst, mel_takte = vergleiche_katalog(sid, quelle, r['ev'])
        versatz = OKTAVEN[sid]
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
        schreibe_js(daten, ziel)
        print('geschrieben:', ziel)
    return daten, zeiten


if __name__ == '__main__':
    main(sys.argv)
