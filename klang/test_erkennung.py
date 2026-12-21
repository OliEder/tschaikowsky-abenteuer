"""Tests zu klang/erkennung.py (Notenerkennung der Erstausgabe).

Immer: Seitenplan stimmig, MusicXML lesen (Haltebogen, Transposition, Vorschlagsnote, Akkord), Vergleich.
Nur mit PDF und homr (klang/config.json: partitur_rahter, homr): Seite 72 des Scans ausziehen, lesen, 15 Zeilen zu 4 Takten,
Fagott-Ostinato wie im Notentext. Ohne beides wird der Test sichtbar übersprungen. Das PDF wird nie ins Repository kopiert.
"""
import os, sys, json, unittest, tempfile
from fractions import Fraction as Fr

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import pfade as PF
import erkennung as E

XML = """<?xml version="1.0"?><score-partwise version="4.0"><part-list/>
<part id="P1"><measure number="1"><attributes><divisions>2</divisions><clef><sign>G</sign><line>2</line></clef></attributes>
<note><rest/><duration>4</duration></note>
<note><grace/><pitch><step>D</step><octave>5</octave></pitch><duration>0</duration></note>
<note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><tie type="start"/></note></measure>
<measure number="2"><note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration><tie type="stop"/></note>
<note><pitch><step>E</step><octave>5</octave></pitch><duration>2</duration></note>
<note><chord/><pitch><step>G</step><octave>5</octave></pitch><duration>2</duration></note>
<note><rest/><duration>4</duration></note></measure></part></score-partwise>"""


def xml_datei(text=XML):
    d = tempfile.mkdtemp()
    p = os.path.join(d, 'x.musicxml')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(text)
    return p


class Plan(unittest.TestCase):
    def test_chinesisch_plan(self):
        p = E.plan('chinesisch')
        self.assertEqual(sum(s['takte'] for s in p['seiten']), 32)
        self.assertEqual(len(p['stimmen']), 15)
        erster = 1
        for s in p['seiten']:
            self.assertEqual(s['erster_takt'], erster)       # Seiten schließen lückenlos an
            erster += s['takte']
            self.assertTrue(set(s['stimmen']) <= set(p['stimmen']))
        self.assertEqual(set(p['transposition']), set(p['stimmen']))


class Lesen(unittest.TestCase):
    def test_musicxml(self):
        z = E.musicxml_lesen(xml_datei())
        self.assertEqual(len(z), 1)
        t1, t2 = z[0]
        self.assertEqual(t1['schluessel'], ('G', 2))
        self.assertEqual([e['dauer'] for e in t1['ereignisse']], [Fr(2), Fr(0), Fr(2)])   # Vorschlagsnote hat Dauer 0
        self.assertTrue(t1['ereignisse'][0]['rest'] and t1['ereignisse'][1]['grace'])
        self.assertEqual(t2['ereignisse'][1]['midi'], [76, 79]  )                              # Akkord E5 + G5

    def test_lesung_haltebogen_und_transposition(self):
        d = tempfile.mkdtemp()
        os.makedirs(os.path.join(d, 'erkennung', 'x'), exist_ok=True)
        seite = os.path.join(d, 'seite1.musicxml')
        with open(seite, 'w', encoding='utf-8') as f:
            f.write(XML)
        alt = E.plan
        E.plan = lambda stueck: {'stimmen': ['Klarinette'], 'transposition': {'Klarinette': -2},
                                 'seiten': [{'nr': 1, 'erster_takt': 1, 'takte': 2, 'stimmen': ['Klarinette']}]}
        try:
            les, struktur = E.lesung('x', d)
        finally:
            E.plan = alt
        ev = les['Klarinette']
        # C5 (72) über den Taktstrich gebunden = ein Ton ab Zählzeit 3 (Beginn 2) von 2 + 1 Vierteln, klingend zwei Halbtöne
        # tiefer (70); E5 und G5 als Akkord (74, 77) in Takt 2 auf Zählzeit 2; die Vorschlagsnote zählt nicht
        self.assertEqual([(e['beginn'], e['laenge'], e['midi']) for e in ev],
                         [(Fr(2), Fr(3), 70), (Fr(5), Fr(1), 74), (Fr(5), Fr(1), 77)])
        self.assertEqual(struktur[1]['takte'], [2])


class Vergleich(unittest.TestCase):
    A = {'S': [dict(beginn=Fr(0), laenge=Fr(1), midi=60), dict(beginn=Fr(1), laenge=Fr(1), midi=62)]}

    def test_gleich(self):
        r = E.vergleichen(self.A, self.A, ['S'], range(1, 3))
        z = E.zusammenfassung(r)
        self.assertEqual((z['takte_mit_toenen'], z['beides_gleich'], z['koepfe_gelesen']), (1, 1, 2))

    def test_abweichung(self):
        b = {'S': [dict(beginn=Fr(0), laenge=Fr(1), midi=60), dict(beginn=Fr(1), laenge=Fr(1, 2), midi=63)]}
        x = E.vergleichen(self.A, b, ['S'], range(1, 2))[0]
        self.assertFalse(x['ton'])
        self.assertFalse(x['rhythmus'])
        b2 = {'S': [dict(beginn=Fr(0), laenge=Fr(1), midi=60), dict(beginn=Fr(1), laenge=Fr(1), midi=63)]}
        y = E.vergleichen(self.A, b2, ['S'], range(1, 2))[0]
        self.assertTrue(y['rhythmus'] and not y['ton'])


def werkzeug_da():
    return bool(PF.pfad('partitur_rahter')) and os.path.exists(PF.pfad('partitur_rahter')) and \
        bool(PF.pfad('homr')) and os.path.exists(PF.pfad('homr'))


@unittest.skipUnless(werkzeug_da(), 'Erstausgabe (partitur_rahter) oder homr aus klang/config.json fehlen')
class Seite72(unittest.TestCase):
    def test_seite_72_lesen(self):
        alt = PF.ARBEIT
        PF.ARBEIT = tempfile.mkdtemp()
        try:
            p = E.plan('chinesisch')
            p['seiten'] = [s for s in p['seiten'] if s['nr'] == 72]
            vorher = E.plan
            E.plan = lambda stueck: p
            try:
                E.seiten_ausziehen('chinesisch')
                E.homr_lesen('chinesisch')
                les, struktur = E.lesung('chinesisch')
            finally:
                E.plan = vorher
        finally:
            PF.ARBEIT = alt
        self.assertEqual(struktur[72]['zeilen'], 15)
        self.assertEqual(struktur[72]['takte'], [4] * 15)
        ref, _ = E.aus_notentext('chinesisch')
        erg = E.vergleichen(ref, les, ['Fagott 1', 'Kontrabässe'], range(1, 5))
        self.assertTrue(all(x['ton'] and x['rhythmus'] for x in erg), [E.zeige(x, p) for x in erg if not (x['ton'] and x['rhythmus'])])


if __name__ == '__main__':
    unittest.main()
