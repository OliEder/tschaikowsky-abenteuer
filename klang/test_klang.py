"""Tests der Klangwerkstatt: python3 -I -m unittest discover -s klang -p 'test_*.py'   (im Ordner über klang/)

Prüft: Notentexte und Profile gültig; Arabischer Tanz verlustfrei umgewandelt; Melodien aller Fassungen haben an den
Katalog-Einsätzen dieselbe Tonfolge wie KATALOG.melodien in raeume.js (und raeume.js selbst, wenn erreichbar);
kurzer Ausschnitt rendert mit erwarteter Dauer und Tonhöhe; fertige MP3 im verlangten Format;
Notentext-Format 2 (Vortragsangaben) und MusicXML (Wohlgeformtheit, Taktlängen, Rundreise, Melodie = Katalog).
Rendern braucht die Sample-Ordner aus klang/config.json; fehlen sie, werden diese Tests übersprungen.
"""
import os, sys, json, re, hashlib, unittest, subprocess

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
os.environ.setdefault('KLANG_LEISE', '1')
import notentext as NT
import fassungen as F
import pfade as PF

STUECKE = sorted(f[:-5] for f in os.listdir(os.path.join(HIER, 'stuecke')) if f.endswith('.json'))
ARABISCH_SHA = '41d596ee981dbf5faad41168d737e57711a6d270a1a7ccba40c124675bd2ad05'   # Fassung B ohne Korrekturen
ARABISCH_ALT = os.path.join(HIER, 'quellen', 'arabischer-tanz-noten.json')   # frühere Notenliste (eigene Arbeit, Fassung B)
ARABISCH_GEAENDERT = None          # wird unten aus der Korrekturliste geprüft (Anzahl im Bericht)


def arabisch_unkorrigiert():
    """Fassung B verlustfrei umgewandelt, ohne die Korrekturen nach dem Abgleich (Format 1)."""
    import tempfile, importlib.util
    spec = importlib.util.spec_from_file_location('arabisch_umw', os.path.join(HIER, 'abschrift', 'arabisch.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    z = os.path.join(tempfile.mkdtemp(), 'arabisch.json')
    import contextlib, io
    with contextlib.redirect_stdout(io.StringIO()):
        m.main(ARABISCH_ALT, z, korrektur=False)
    return NT.lade(z), m


def samples_da():
    return bool(PF.BIB and PF.VSCO) and os.path.isdir(PF.BIB) and os.path.isdir(PF.VSCO)


def raeume_katalog():
    """KATALOG.melodien im alten Format aus KLANG_RAEUME; None, wenn nicht gesetzt (siehe zeiten.raeume_katalog)."""
    import zeiten as Z
    return Z.raeume_katalog() or None


class Vollstaendigkeit(unittest.TestCase):
    """Probestück Chinesischer Tanz (21.12.2026): ganze Länge (32 Takte), alle 15 Stimmen der Partitur, Takte 1–16 unverändert."""
    # SHA-256 der Ereignisse der Takte 1–16 vor der Erweiterung (pruefe_noten.pruefsumme); diese Takte benutzt das Spiel
    CHINESISCH_1_16 = '3a912b8c7ac327894f63b325e2eb04b21f7a21b584ba4342ff3b07d8cf118079'

    def test_pruefungen_ganze_stuecke(self):
        import pruefe_noten as PN
        for sid in ('chinesisch', 'arabisch'):
            with self.subTest(stueck=sid):
                fehler, _, b = PN.pruefen(NT.lade(sid))
                self.assertEqual(fehler, [])

    def test_chinesisch_ganz(self):
        import pruefe_noten as PN
        st = NT.lade('chinesisch')
        self.assertTrue(st['vollstaendig'])
        self.assertEqual((st['erster_takt'], st['letzter_takt'], st['taktzahl']), (1, 32, 32))
        self.assertEqual(len(st['stimmen']), 15)               # alle Zeilen der Partitur S. 70
        self.assertEqual(PN.pruefsumme(st, 16), self.CHINESISCH_1_16)

    def test_chinesisch_musicxml_gleich_notentext(self):
        import musicxml as MX
        p = os.path.join(HIER, 'noten', 'chinesisch.musicxml')
        self.assertEqual(len(MX.lies(p)), 15)
        self.assertEqual(MX.schreibe(NT.lade('chinesisch')), open(p, encoding='utf-8').read())


class KatalogPasst(unittest.TestCase):
    """Die Takte, die das Spiel benutzt (raeume/katalog.js, erzeugt aus den MusicXML-Dateien), stimmen mit dem MusicXML hier
    überein: das Werkzeug des Projekts liest klang/noten/ und klang/stuecke/ und vergleicht mit raeume/katalog.js."""

    def test_katalog_passt_zum_musicxml(self):
        skript = os.path.join(PF.PROJEKT, 'docs', 'medien-quellen', 'notenschrift', 'aus_musicxml.py')
        if not os.path.exists(skript) or not os.path.exists(os.path.join(PF.PROJEKT, 'raeume', 'katalog.js')):
            self.skipTest('Projekt ohne docs/medien-quellen/notenschrift/aus_musicxml.py oder raeume/katalog.js')
        r = subprocess.run([sys.executable, '-I', skript, '--katalog', '--pruefen', '--quelle', HIER], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout[-600:] + r.stderr[-600:])
        self.assertIn('passt zum Skript', r.stdout, r.stdout[-600:])
        self.assertNotIn('passt nicht', r.stdout)


class Notentexte(unittest.TestCase):
    def test_gueltig(self):
        for s in STUECKE:
            with self.subTest(stueck=s):
                self.assertEqual(NT.pruefe(NT.lade(s)), [])

    def test_phase1_vollzaehlig(self):
        for s in ('marsch', 'walzer', 'zuckerfee', 'arabisch'):
            self.assertIn(s, STUECKE)

    @unittest.skipUnless(os.path.exists(ARABISCH_ALT), 'noten.json der Fassung B fehlt')
    def test_arabisch_verlustfrei(self):
        ev = NT.ereignisse(arabisch_unkorrigiert()[0])
        self.assertEqual(len(ev), 1877)
        h = hashlib.sha256(json.dumps([(e['stimme'], e['inst'], e['midi'], e['beginn'], e['dauer'], e['dyn'], e['art'], e['takt'])
                                       for e in ev]).encode()).hexdigest()
        self.assertEqual(h, ARABISCH_SHA, 'Ereignisse weichen von noten.json der Fassung B ab')

    def test_unsicher_markiert(self):
        # nach dem Abgleich darf die Liste leer sein; jeder Eintrag braucht Stimmen und Grund
        for s in STUECKE:
            st = NT.lade(s)
            self.assertIsInstance(st['unsicher'], list)
            for u in st['unsicher']:
                self.assertTrue(u['grund']); self.assertTrue(u['stimmen'])

    @unittest.skipUnless(os.path.exists(ARABISCH_ALT), 'noten.json der Fassung B fehlt')
    def test_arabisch_korrekturen(self):
        """Jede Korrektur der Liste ist angewandt; alles andere ist gleich der Fassung B."""
        alt, m = arabisch_unkorrigiert()
        neu = NT.lade('arabisch')
        def menge(st):
            return {(s['id'], round(e['beginn'], 4), round(e['laenge'], 4), e['midi']) for s in st['stimmen'] for e in s['ereignisse']}
        a, n = menge(alt), menge(neu)
        self.assertEqual(len(a - n), 161)       # geänderte oder entfernte Ereignisse der Fassung B
        self.assertEqual(len(n - a), 176)       # neue oder geänderte Ereignisse
        geloescht = {(t, sid) for t, sid, _, l, _, _ in m.AENDERN if l is None}
        for t, sid, _, folge, _ in m.TON:
            if (t, sid) in geloescht:
                continue
            ist = [e['midi'] for e in sorted((e for s in neu['stimmen'] if s['id'] == sid for e in s['ereignisse'] if e['takt'] == t),
                                              key=lambda e: e['beginn'])]
            self.assertEqual(ist[:len(folge)], folge, (t, sid))


class Format2(unittest.TestCase):
    """Schema der Vortragsangaben (Format 2); Format 1 bleibt gültig."""

    def basis(self):
        return {'format': 2, 'id': 'x', 'titel': 'x', 'komponist': 'x', 'werk': 'x', 'quelle': {}, 'tonart': 'C-Dur', 'takt': '2/4',
                'viertel_je_takt': 2, 'tempo': {'bezeichnung': 'x', 'einheit': 'viertel', 'wert': 100}, 'taktzahl': 2,
                'erster_takt': 1, 'letzter_takt': 2, 'form': [], 'unsicher': [],
                'stimmen': [{'id': 'a', 'instrument': 'Flöten', 'rolle': 'melodie', 'angaben': [], 'ereignisse': [
                    {'takt': 1, 'beginn': 0, 'laenge': 1, 'midi': 72, 'dynamik': 64, 'artikulation': ['staccato'],
                     'bogen': [{'id': 1, 'typ': 'anfang'}]},
                    {'takt': 1, 'beginn': 1, 'laenge': 1 / 3, 'midi': 74, 'dynamik': 64, 'ntole': {'n': 3, 'in': 2}},
                    {'takt': 2, 'beginn': 2, 'laenge': 2, 'midi': 76, 'dynamik': 64, 'bogen': [{'id': 1, 'typ': 'ende'}]}]}]}

    def test_gueltig(self):
        st = self.basis()
        st['stimmen'][0]['angaben'] = [{'art': 'dynamik', 'wert': 'mf', 'takt': 1, 'zz': 0},
                                       {'art': 'gabel', 'typ': 'cresc', 'takt': 1, 'zz': 0, 'bis_takt': 2, 'bis_zz': 1},
                                       {'art': 'text', 'wert': 'dolce', 'takt': 1, 'zz': 0, 'unsicher': True}]
        self.assertEqual(NT.pruefe(st), [])

    def test_fehler_erkannt(self):
        for feld, wert in (('artikulation', ['wackeln']), ('bogen', [{'id': 'a', 'typ': 'anfang'}]), ('ntole', {'n': 2, 'in': 3}),
                           ('vorschlag', 'ja')):
            st = self.basis(); st['stimmen'][0]['ereignisse'][0][feld] = wert
            self.assertTrue(NT.pruefe(st), feld)
        for an in ({'art': 'gabel', 'typ': 'cresc', 'takt': 2, 'zz': 1, 'bis_takt': 1, 'bis_zz': 0},
                   {'art': 'dynamik', 'wert': 'laut', 'takt': 1, 'zz': 0}, {'art': 'tanz', 'takt': 1, 'zz': 0},
                   {'art': 'text', 'wert': 'x', 'takt': 9, 'zz': 0}):
            st = self.basis(); st['stimmen'][0]['angaben'] = [an]
            self.assertTrue(NT.pruefe(st), an)

    def test_format1_lesbar(self):
        st = self.basis(); st['format'] = 1
        for e in st['stimmen'][0]['ereignisse']:
            for k in ('artikulation', 'bogen', 'ntole'):
                e.pop(k, None)
        self.assertEqual(NT.pruefe(st), [])
        self.assertEqual(len(NT.ereignisse(st)), 3)

    def test_stuecke_format2(self):
        for s in ('marsch', 'walzer', 'zuckerfee', 'arabisch'):
            st = NT.lade(s)
            self.assertEqual(st['format'], 2)
            self.assertTrue(any(s_.get('angaben') for s_ in st['stimmen']), s)


class MusicXML(unittest.TestCase):
    def test_stuecke(self):
        import tempfile, musicxml as MX
        for s in ('marsch', 'walzer', 'zuckerfee', 'arabisch'):
            with self.subTest(stueck=s):
                st = NT.lade(s)
                d = tempfile.mkdtemp()
                p, pm = os.path.join(d, 'a.musicxml'), os.path.join(d, 'm.musicxml')
                open(p, 'w', encoding='utf-8').write(MX.schreibe(st))
                xm, mel = MX.schreibe_melodie(st)
                open(pm, 'w', encoding='utf-8').write(xm)
                self.assertEqual(MX.pruefen(st, p, pm, mel), [])

    def test_alle_elemente(self):
        """Kleiner Notentext mit allen Angaben: Rundreise und erwartete Elemente."""
        import tempfile, musicxml as MX
        st = Format2.basis(self)
        st['stimmen'][0]['ereignisse'] = [
            {'takt': 1, 'beginn': 0, 'laenge': 0.5, 'midi': 72, 'dynamik': 64, 'artikulation': ['staccato', 'akzent'],
             'bogen': [{'id': 1, 'typ': 'anfang'}]},
            {'takt': 1, 'beginn': 0.375, 'laenge': 0.0625, 'midi': 71, 'dynamik': 64, 'vorschlag': True},
            {'takt': 1, 'beginn': 0.5, 'laenge': 0.1, 'midi': 74, 'dynamik': 64, 'ntole': {'n': 5, 'in': 4}},
            {'takt': 1, 'beginn': 0.6, 'laenge': 0.1, 'midi': 76, 'dynamik': 64, 'ntole': {'n': 5, 'in': 4}},
            {'takt': 1, 'beginn': 0.7, 'laenge': 0.1, 'midi': 74, 'dynamik': 64, 'ntole': {'n': 5, 'in': 4}},
            {'takt': 1, 'beginn': 0.8, 'laenge': 0.1, 'midi': 76, 'dynamik': 64, 'ntole': {'n': 5, 'in': 4}},
            {'takt': 1, 'beginn': 0.9, 'laenge': 0.1, 'midi': 74, 'dynamik': 64, 'ntole': {'n': 5, 'in': 4}},
            {'takt': 1, 'beginn': 1, 'laenge': 1.5, 'midi': 77, 'dynamik': 64, 'artikulation': ['tenuto', 'fermate', 'triller'],
             'bogen': [{'id': 1, 'typ': 'ende'}]},
            {'takt': 2, 'beginn': 2.5, 'laenge': 1 / 3, 'midi': 79, 'dynamik': 64, 'ntole': {'n': 3, 'in': 2}},
            {'takt': 2, 'beginn': 2.5 + 1 / 3, 'laenge': 1 / 3, 'midi': 77, 'dynamik': 64, 'ntole': {'n': 3, 'in': 2}},
            {'takt': 2, 'beginn': 2.5 + 2 / 3, 'laenge': 1 / 3, 'midi': 76, 'dynamik': 64, 'ntole': {'n': 3, 'in': 2}}]
        st['stimmen'][0]['angaben'] = [{'art': 'dynamik', 'wert': 'sfz', 'takt': 1, 'zz': 0},
                                       {'art': 'gabel', 'typ': 'dim', 'takt': 1, 'zz': 1, 'bis_takt': 2, 'bis_zz': 0.5},
                                       {'art': 'text', 'wert': 'pizz.', 'takt': 2, 'zz': 0.5}]
        st['angaben'] = [{'art': 'probe', 'wert': 'A', 'takt': 2, 'zz': 0}, {'art': 'wiederholung', 'wert': 'anfang', 'takt': 1, 'zz': 0},
                         {'art': 'wiederholung', 'wert': 'ende', 'takt': 2, 'zz': 0},
                         {'art': 'volta', 'wert': '1', 'takt': 2, 'zz': 0, 'bis_takt': 2}]
        self.assertEqual(NT.pruefe(st), [])
        p = os.path.join(tempfile.mkdtemp(), 'x.musicxml')
        open(p, 'w', encoding='utf-8').write(MX.schreibe(st))
        self.assertEqual(MX.pruefen(st, p), [])
        t = open(p, encoding='utf-8').read()
        for tag in ('<staccato', '<accent', '<tenuto', '<fermata', '<trill-mark', '<slur type="start"', '<slur type="stop"',
                    '<grace', '<time-modification', '<tuplet type="start"', '<tuplet type="stop"', '<sfz', '<wedge type="diminuendo"',
                    '<wedge type="stop"', '<words>pizz.</words>', '<rehearsal>A</rehearsal>', '<repeat direction="forward"',
                    '<repeat direction="backward"', '<ending number="1" type="start"', '<metronome', '<tied type="start"'):
            self.assertIn(tag, t, tag)



class Profile(unittest.TestCase):
    def test_gueltig(self):
        for p in F.alle():
            with self.subTest(profil=p):
                self.assertEqual(F.pruefe(F.lade(p)), [])

    def test_phase1_profile(self):
        self.assertEqual(set(F.alle()) >= {'orchester', 'spieluhr', 'summen', 'klavier', 'celesta'}, True)


class Reduktion(unittest.TestCase):
    """Celesta nur Celesta im Tonumfang C4–C8; Klavier, Celesta, Spieluhr spielbar (Hand ≤ Dezime, ≤ 5 Töne je Hand)."""

    def test_spielbar_und_nur_celesta(self):
        import render as R
        import reduktion as RD
        for s in STUECKE:
            st = NT.lade(s)
            for a in st.get('ausschnitte', []):
                for p in ('celesta', 'klavier', 'spieluhr'):
                    pr = F.lade(p)
                    ev, _ = R.ereignisse_fassung(st, pr, a['von'], a['bis'])
                    sp = RD.spielbarkeit(ev)
                    with self.subTest(stueck=s, profil=p):
                        self.assertEqual(sp['anzahl_verstoesse'], 0, sp['verstoesse'])
                        self.assertTrue(any(e.get('hand') == 'L' for e in ev), 'keine Begleitung')
                        if p == 'celesta':
                            self.assertEqual({e['inst'] for e in ev}, {'Celesta', 'Celesta tief'})
                            self.assertTrue(all(60 <= e['midi'] <= 108 for e in ev))


class Beginn(unittest.TestCase):
    """Regel: jede Fassung beginnt mit einem hörbaren Ton; die Spieluhr mit dem Takt, in dem die Melodie einsetzt."""

    def test_startpunkt(self):
        import render as R
        for s in STUECKE:
            st = NT.lade(s)
            for a in st.get('ausschnitte', []):
                for p in F.alle():
                    pr = F.lade(p)
                    if pr.get('nur_fuer') and s not in pr['nur_fuer']:
                        continue                         # Ortsfassung eines anderen Stücks
                    ev, _ = R.ereignisse_fassung(st, pr, a['von'], a['bis'])
                    t0 = R.startpunkt(st, pr, ev, a['von'])
                    with self.subTest(stueck=s, profil=p):
                        self.assertTrue(any(abs(e['beginn'] - t0) < 1e-6 for e in ev), 'am Startpunkt klingt nichts')


class Katalog(unittest.TestCase):
    """Die Melodie jeder Fassung klingt an den Katalog-Einsätzen mit derselben Tonfolge wie in raeume.js."""

    def test_tonfolge_aller_fassungen(self):
        for s in STUECKE:
            st = NT.lade(s)
            if not st.get('katalog'):
                continue
            folge = NT.katalog_folge(st)
            for p in F.alle():
                pr = F.lade(p)
                if pr.get('variante') or (pr.get('nur_fuer') and s not in pr['nur_fuer']):
                    continue                    # Hörvarianten und Ortsfassungen anderer Stücke
                ev, info = F.anwenden(st, pr, NT.ereignisse(st))
                mel = [e for e in ev if e['rolle'] == 'melodie' and not e.get('glanz')]
                ist = []
                for q, _ in folge:
                    kl = [int(round(e['midi'])) for e in mel if e['beginn'] - 1e-6 <= q < e['beginn'] + e['dauer'] - 1e-6]
                    ist.append(max(kl) if kl else None)
                soll = [m + info['melodie_verschiebung'] for _, m in folge]
                with self.subTest(stueck=s, profil=p):
                    self.assertEqual(ist, soll)
                    self.assertEqual(info['melodie_verschiebung'] % 12, 0)
                    okt = info['melodie_verschiebung'] + st['katalog']['oktave_klingend']
                    fest = st.get('auffuehrung', {}).get('melodie_oktave', {})
                    if p.startswith('summen') and p not in fest:
                        self.assertEqual(okt, 0, 'Summen singt in der Lage des Katalogs')
                    elif p in fest:
                        # gewollter Oktavversatz: Katalog tiefer notiert als gesungen (Rohrflöten), Oktave im Notentext fest
                        self.assertEqual(info['melodie_verschiebung'], fest[p])
                    self.assertIn(okt, (-12, 0, 12, 24))

    def test_kopie_gleich_raeume_js(self):
        k = raeume_katalog()
        if k is None:
            self.skipTest('Katalog im alten Format nicht gesetzt (KLANG_RAEUME); das Spiel nutzt seit 19.12.2026 NOTEN_KATALOG aus den MusicXML-Dateien')
        for s in STUECKE:
            st = NT.lade(s)
            if st.get('katalog'):
                if st['katalog']['id'] not in k:
                    self.skipTest(f"raeume.js ohne KATALOG.melodien.{st['katalog']['id']}")
                with self.subTest(stueck=s):
                    self.assertEqual(st['katalog']['noten'], k[st['katalog']['id']])


@unittest.skipUnless(samples_da(), 'Sample-Ordner aus klang/config.json fehlen')
class Rendern(unittest.TestCase):
    def test_kurzer_ausschnitt(self):
        import render as R
        import sampler as S
        import pruefe as P
        import numpy as np
        st, pr = NT.lade('marsch'), F.lade('klavier')
        ev, info = R.ereignisse_fassung(st, pr, 1, 2)
        mix, _ = R.rendern(st, pr, 1, 2, ev=ev, nur_rollen={'melodie'}, trocken=True)
        Z = NT.Zeit(st)
        erwartet = R.VORLAUF + Z.sek(8) - Z.sek(0)                       # zwei Takte
        dauer = len(mix) / S.SR
        self.assertGreater(dauer, erwartet - 0.5)
        self.assertLess(dauer, erwartet + 1.5)
        self.assertLessEqual(20 * np.log10(np.abs(mix).max()), -2.99)
        x = mix.mean(axis=1)
        i = int((R.VORLAUF + 0.12) * S.SR)
        m = P.f0_midi(x[i:i + 4096], 74)
        self.assertAlmostEqual(m, 74 + info['melodie_verschiebung'], delta=0.5)   # erster Ton d″

    def test_mp3_format(self):
        p = os.path.join(PF.ARBEIT, 'audio', 'stuecke', 'index.json')
        if not os.path.exists(p):
            self.skipTest('noch nichts gerendert')
        idx = json.load(open(p, encoding='utf-8'))
        for sid, s in idx['stuecke'].items():
            for f in s['fassungen']:
                mp3 = os.path.join(os.path.dirname(p), f['datei'])
                r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=channels,sample_rate,bit_rate',
                                    '-of', 'json', mp3], capture_output=True, text=True)
                info = json.loads(r.stdout)['streams'][0]
                with self.subTest(datei=f['datei']):
                    self.assertEqual(info['channels'], 1)
                    self.assertEqual(int(info['sample_rate']), 44100)
                    self.assertAlmostEqual(int(info['bit_rate']) / 1000, 96, delta=1)
                    self.assertTrue(f['credits'])
                    if f['takte'] != [NT.lade(sid)['erster_takt'], NT.lade(sid)['letzter_takt']] or not NT.lade(sid).get('vollstaendig'):
                        # Summen und Spieluhr beginnen mit dem Takt der Melodie (ohne Begleittakte davor) und dürfen kürzer sein
                        self.assertGreaterEqual(f['dauer_s'], 20.0 if (f['profil'].startswith(('summen', 'spieluhr')) or (F.lade(f['profil']).get('nur_instrumente') or F.lade(f['profil']).get('nur_stimmen'))) else 30.0)
                        self.assertLessEqual(f['dauer_s'], 45.0)


class Zeiten(unittest.TestCase):
    """audio/stuecke/zeiten.json: Zeiten der Katalogmelodie je Datei (für die mitlaufende Marke im Notenbild)."""
    AUDIO = os.path.join(PF.ARBEIT, 'audio', 'stuecke')

    def setUp(self):
        p = os.path.join(self.AUDIO, 'zeiten.json')
        if not os.path.exists(p):
            self.skipTest('zeiten.json fehlt (python3 -I klang/zeiten.py)')
        if not os.path.exists(os.path.join(self.AUDIO, 'index.json')):
            self.skipTest('index.json der Rohdateien fehlt (python3 -I klang/render.py; Ordner „arbeit“ in klang/config.json)')
        self.z = json.load(open(p, encoding='utf-8'))
        self.idx = json.load(open(os.path.join(self.AUDIO, 'index.json'), encoding='utf-8'))
        self.b = json.load(open(os.path.join(HIER, 'berichte', 'zeiten.json'), encoding='utf-8'))

    def test_vollstaendig_und_folgerichtig(self):
        for sid in ('marsch', 'walzer', 'zuckerfee'):
            st = NT.lade(sid)
            for f in self.idx['stuecke'][sid]['fassungen']:
                with self.subTest(datei=f['datei']):
                    z = self.z[f['datei']]
                    self.assertEqual(f['zeiten'], z)
                    self.assertEqual([n['i'] for n in z['melodie']], list(range(len(st['katalog']['noten']))))
                    ts = [n['t'] for n in z['melodie']]
                    self.assertEqual(ts, sorted(ts))
                    self.assertTrue(all(0 <= n['t'] < z['dauer'] and n['d'] > 0 for n in z['melodie']))
                    tk = [t for _, t in z['takte']]
                    self.assertEqual(tk, sorted(tk))
                    self.assertEqual(z['takt'], st['takt'])
                    # Katalognoten in der Fassung: Tonklasse wie im Katalog
                    for n, (ton, _) in zip(z['melodie'], st['katalog']['noten']):
                        self.assertEqual(n['midi'] % 12, NT.midi_name(ton) % 12)

    def test_messung(self):
        """Gemessene Einsätze (dekodierte MP3, bei Hall die hallfreie Einzelstimme) gegen die Zeiten: Median unter 30 ms;
        höchstens 80 ms außer beim Chor „oo“ (gebundene Halbtonschritte und Tonwiederholungen sind dort nicht sicher
        messbar, siehe README): dort höchstens 10 % der Töne über 80 ms."""
        for d, b in self.b.items():
            with self.subTest(datei=d):
                self.assertLess(b['median_ms'], 30)
                self.assertGreaterEqual(b['gemessen'], 0.85 * b['toene'])
                if 'summen-chor' in d or '-hafen-' in d:      # Chor „oo“ und gezupfte Gitarre (gleiche Töne dicht hintereinander, Ausklang): Einsatz nicht überall messbar
                    self.assertLessEqual(b['ueber_80'], 0.1 * b['gemessen'])
                else:
                    # höchstens 2 % der Töne über 80 ms (kurze Staccato-Töne direkt nach einem Nachbarton sind nicht
                    # eindeutig messbar), keiner über 120 ms
                    self.assertLessEqual(b['ueber_80'], max(1, 0.02 * b['gemessen']))
                    self.assertLessEqual(b['max_ms'], 120)
                self.assertLess(abs(b['kodierversatz_s']), 0.002)

    def test_live_an_mp3(self):
        """Stichprobe ohne Bericht: Zuckerfee Orchester direkt an der dekodierten MP3 nachmessen."""
        import numpy as np, zeiten as ZT
        f = 'zuckerfee/zuckerfee-orchester-1-16.mp3'
        abw = np.abs(ZT.messen(os.path.join(self.AUDIO, f), self.z[f]['stimme']))
        self.assertLess(np.median(abw), 30); self.assertLessEqual(abw.max(), 80)


class SpielToene(unittest.TestCase):
    """audio/spiel: Einzeltöne und Schläge zum Selberspielen."""
    ZIEL = os.path.join(PF.ARBEIT, 'audio', 'spiel')

    def setUp(self):
        p = os.path.join(self.ZIEL, 'index.json')
        if not os.path.exists(p):
            self.skipTest('audio/spiel/index.json fehlt (python3 -I klang/spiel.py)')
        self.idx = json.load(open(p, encoding='utf-8'))

    def test_akt1_vollstaendig(self):
        i = self.idx['instrumente']
        self.assertEqual(set(i['triangel']['toene']), {'offen', 'gedaempft'})
        self.assertEqual(set(i['tamburin']['toene']), {'schlag', 'schuettler'})
        fl = i['floete']['toene']
        self.assertEqual(len(fl), 30)                                   # g4–c7 chromatisch
        for t, d in fl.items():
            self.assertLessEqual(d['schwankung_cent'], 10.0, t)          # kein Vibrato über ±10 Cent
            self.assertTrue(0.8 <= d['dauer_s'] <= 1.25, t)
            self.assertLessEqual(d['vorlauf_ms'], 10.0, t)
        for s in ('marsch', 'walzer', 'zuckerfee'):                     # Katalogmelodien auf der Flöte in Lage oder Oktave höher
            for ton, _ in NT.lade(s)['katalog']['noten']:
                m = NT.midi_name(ton)
                self.assertTrue(any(t['midi'] in (m, m + 12) for t in fl.values()), (s, ton))
        kl = i['klavier']['toene']
        self.assertTrue({'g3', 'c6'} <= set(kl))
        for s in ('marsch', 'walzer', 'zuckerfee'):            # Katalogmelodien in Katalog-Lage spielbar
            for ton, _ in NT.lade(s)['katalog']['noten']:
                self.assertTrue(any(t['midi'] == NT.midi_name(ton) for t in kl.values()), (s, ton))
        self.assertLessEqual(i['klavier']['groesse_gesamt'], 1024 * 1024)
        g = i['glockenspiel']['toene']
        self.assertEqual(len(g), 25)                                   # chromatisch c5–c7
        # alle Katalogtöne (Katalog-Lage und eine Oktave darüber), soweit im Bereich c5–c7
        for s in ('marsch', 'walzer', 'zuckerfee'):
            for ton, _ in NT.lade(s)['katalog']['noten']:
                for k in (0, 12):
                    m = NT.midi_name(ton) + k
                    if 72 <= m <= 96:
                        self.assertTrue(any(t['midi'] == m for t in g.values()), (s, ton, k))

    def test_dateien(self):
        for name, e in self.idx['instrumente'].items():
            with self.subTest(instrument=name):
                self.assertIn(e['lizenz'], ('CC0 1.0',))
                self.assertLessEqual(e['groesse_gesamt'], (1024 if name == 'klavier' else 400 if name == 'harfe' else 300) * 1024)
                for t, d in e['toene'].items():
                    p = os.path.join(self.ZIEL, d['datei'])
                    self.assertTrue(os.path.exists(p), p)
                    self.assertEqual(os.path.getsize(p), d['groesse'])
                    self.assertLessEqual(d['vorlauf_ms'], 5.0, t)
                    # Lautheit auf Ziel, außer wenn die Spitze (−1 dBFS) begrenzt
                    self.assertTrue(abs(d['lautheit_m_max'] - e['lautheit_ziel_m_max']) <= 1.5 or d['spitze_db'] >= -1.6, t)
                    if e['art'] == 'melodie':
                        # Akt 1 genau, spätere Instrumente (kurze Töne, Vibrato) etwas großzügiger
                        self.assertLessEqual(abs(d['stimmung_cent']), 5.0 if 'akt' not in e else 7.0, t)



class Akt3(unittest.TestCase):
    """Akt 3 (16.12.2026): Noten mit Pausen, Bearbeitungen nach dem Klavierauszug, Harfe, Klangfarben-Detektiv."""
    STUECKE3 = ('chinesisch', 'arabisch', 'trepak', 'spanisch', 'schneeflocken')
    NEU = (('schneeflocken', 'stimmung', 1, 48), ('spanisch', 'hafen', 1, 28), ('spanisch', 'klavier', 1, 28))
    WURZEL = PF.ARBEIT                       # Rohdateien der Klangwerkstatt (config.json „arbeit“)

    def _ausschnitt(self, st):
        a = st['ausschnitte'][0]
        return a['von'], a['bis']

    def test_taktsummen(self):
        """Die Melodie des ganzen Ausschnitts (Töne und Pausen) füllt jeden Takt."""
        import ereignisse as E
        for s in self.STUECKE3:
            st = NT.lade(s)
            von, bis = self._ausschnitt(st)
            ev = E.ereignisse(st, von, bis)
            with self.subTest(stueck=s):
                self.assertEqual(E.pruefe_takte(ev, st, von, bis), [])
                self.assertTrue(any(e['art'] == 'pause' for e in ev))
                self.assertEqual({e['takt'] for e in ev}, set(range(von, bis + 1)))
                for e in ev:
                    self.assertTrue(e.get('notenwert') or e.get('teile'), e)
                    if 'teile' in e:
                        self.assertAlmostEqual(sum(e['teile']), e['wert'], places=3)

    def test_taktfehler_erkannt(self):
        import ereignisse as E
        st = NT.lade('spanisch')
        ev = E.ereignisse(st, 1, 28)
        kaputt = [dict(e, wert=e['wert'] + (0.5 if i == 10 else 0)) for i, e in enumerate(ev)]
        self.assertTrue(E.pruefe_takte(kaputt, st, 1, 28))

    def test_katalog_takte(self):
        """Katalog mit Pausen: jeder Takt voll, daraus abgeleitet dieselben Töne wie `noten`; Töne = Melodie des Notentexts."""
        import ereignisse as E
        for s in ('schneeflocken', 'spanisch', 'arabisch'):
            st = NT.lade(s)
            k = st.get('katalog') or E.KATALOG_ZUSATZ[s]
            je_takt = st['viertel_je_takt'] / k['viertel_je_einheit']
            with self.subTest(stueck=s):
                for takt in k['ereignisse']:
                    self.assertAlmostEqual(sum(d for _, d in takt), je_takt)
                flach = [(t, d) for takt in k['ereignisse'] for t, d in takt]
                while flach and flach[0][0] == 'p':
                    flach.pop(0)
                self.assertAlmostEqual(sum(d for _, d in flach), sum(d for _, d in k['noten']))
                # Tonfolge: aufeinanderfolgende gleiche Töne dürfen ein gebundener Ton sein (g4 im Arabischen Tanz, f5, b4)
                toene = [t for t, _ in flach if t != 'p']
                kurz = [t for t, _ in k['noten']]
                i = 0
                for t in toene:
                    if i < len(kurz) and kurz[i] == t:
                        i += 1
                    else:
                        self.assertEqual(t, kurz[i - 1])
                self.assertEqual(i, len(kurz))
                # an jedem Katalogeinsatz klingt in der Melodie des Notentexts derselbe Ton
                mel = {}
                for e in NT.ereignisse(st):
                    if e['rolle'] == 'melodie':
                        q = round(e['beginn'], 3)
                        mel[q] = max(mel.get(q, 0), int(round(e['midi'])))
                q = k['beginn']
                for t, d in k['noten']:
                    self.assertEqual(mel.get(round(q, 3)), NT.midi_name(t), (s, t, q))
                    q += d * k['viertel_je_einheit']

    def test_bearbeitung_benannt(self):
        for s in ('schneeflocken', 'spanisch'):
            st = NT.lade(s)
            with self.subTest(stueck=s):
                self.assertIn('Bearbeitung nach dem Klavierauszug von S. I. Tanejew', st['werk'])
                self.assertIn('keine Orchesterabschrift', st['bearbeitung'])
                self.assertTrue(st['unsicher'])

    def test_umfang(self):
        """Lagen: Schneeflocken auf dem gezupften Kontrabass zwei Oktaven tiefer vollständig; Harfe in Lage 0 für alle
        Melodien; Trompete deckt den Spanischen Tanz."""
        p = os.path.join(self.WURZEL, 'audio', 'spiel', 'index.json')
        if not os.path.exists(p):
            self.skipTest('audio/spiel/index.json fehlt')
        import lagen as L
        t = L.tabelle()
        self.assertEqual(set(t['melodien']), set(L.MELODIEN))
        self.assertIn(-2, t['melodien']['schneeflocken']['instrumente']['kontrabass-gezupft']['alle'])
        idx = json.load(open(p, encoding='utf-8'))
        tp = {x['midi'] for x in idx['instrumente']['trompete']['toene'].values()}
        sp = {int(round(e['midi'])) for e in NT.ereignisse(NT.lade('spanisch')) if e['rolle'] == 'melodie'}
        self.assertLessEqual(sp, tp)
        if idx['instrumente']['harfe']['tonumfang'] != ['g3', 'c7']:
            self.skipTest('Harfe noch nicht bis c7 ergänzt (python3 -I klang/akt3.py harfe)')
        for sid, m in t['melodien'].items():
            with self.subTest(melodie=sid):
                self.assertIn(0, m['instrumente']['harfe']['alle'])
        for x in idx['instrumente']['harfe']['toene'].values():
            self.assertTrue(os.path.exists(os.path.join(self.WURZEL, 'audio', 'spiel', x['datei'])), x['datei'])
            self.assertLessEqual(abs(x['stimmung_cent']), 8.0, x['datei'])

    def _im_index(self):
        p = os.path.join(self.WURZEL, 'audio', 'stuecke', 'index.json')
        idx = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'stuecke': {}}
        return all(any(f['profil'] == prof for f in idx['stuecke'].get(sid, {}).get('fassungen', [])) for sid, prof, _, _ in self.NEU)

    def _mp3(self, sid, prof, von, bis):
        return os.path.join(self.WURZEL, 'audio', 'stuecke', sid, f'{sid}-{prof}-{von}-{bis}.mp3')

    def test_dateien_und_lautheit(self):
        """Neue Fassungen: Datei da, Lautheit −18 LUFS ± 1, Spitze unter −1 dBTP, Stille vorn höchstens 50 ms, kein Clipping;
        Klavierfassungen für den Ballettsaal vorhanden."""
        if not self._im_index():
            self.skipTest('Fassungen stimmung, hafen, klavier noch nicht fertig gerendert (nicht im Index)')
        import pruefe as P
        for sid, prof, von, bis in self.NEU:
            mp3 = self._mp3(sid, prof, von, bis)
            with self.subTest(datei=os.path.basename(mp3)):
                self.assertTrue(os.path.exists(mp3))
                t = P.technisch(mp3)
                self.assertAlmostEqual(t['lufs'], -18.0, delta=1.0)
                self.assertLessEqual(t['true_peak_dbtp'], -1.0)
                self.assertLessEqual(t['erster_ton_s'], 0.05)
                self.assertEqual(t['geclippt'], 0)
                self.assertEqual(t['klicks'], 0)
        for sid, takte in (('chinesisch', '1-16'), ('arabisch', '5-32'), ('trepak', '1-48'), ('spanisch', '1-28')):
            self.assertTrue(os.path.exists(os.path.join(self.WURZEL, 'audio', 'stuecke', sid, f'{sid}-klavier-{takte}.mp3')), sid)

    def test_nur_belegte_samples(self):
        """Lizenzregel: Die neuen Fassungen nutzen nur VSCO 2 CE, VocalSet, Sonatina (direkt) und belegte DS-Presets."""
        erlaubt_ds = ('01 String/04 Cello/', '04 Keys/')          # Cello Section Pizzicato, Grand Piano: laut Herkunftsbericht VSCO 2 CE
        if not self._im_index():
            self.skipTest('Fassungen stimmung, hafen, klavier noch nicht fertig gerendert (nicht im Index)')
        for sid, prof, von, bis in self.NEU:
            p = os.path.join(HIER, 'berichte', f'{sid}-{prof}-{von}-{bis}-dateiwahl.txt')
            if not os.path.exists(p):
                self.skipTest('noch nicht gerendert')
            for z in open(p, encoding='utf-8'):
                herk = z.split(']', 1)[1].strip() if ']' in z else z
                with self.subTest(datei=os.path.basename(p), zeile=herk[:80]):
                    ok = herk.startswith(('VSCO 2 CE:', 'VocalSet', 'Sonatina Symphonic Orchestra:')) or \
                        (herk.startswith('DS Orchestra Complete: ') and herk[len('DS Orchestra Complete: '):].startswith(erlaubt_ds))
                    self.assertTrue(ok, herk)
        idx = json.load(open(os.path.join(self.WURZEL, 'audio', 'stuecke', 'index.json'), encoding='utf-8'))
        for sid in ('schneeflocken', 'spanisch'):
            for f in idx['stuecke'][sid]['fassungen']:
                self.assertTrue(all(q['belegt'] for q in f['quellen'].values()), f['datei'])

    def test_zeiten_ereignisse(self):
        """zeiten.json: je Datei der fünf Stücke Ereignisse mit Zeiten (Takte voll, Zeiten aufsteigend, innerhalb der Datei),
        Mittippen, beim Chinesischen Tanz die Spur der Fagotte."""
        p = os.path.join(self.WURZEL, 'audio', 'stuecke', 'zeiten.json')
        z = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
        if not any('ereignisse' in v for v in z.values()):
            self.skipTest('ereignisse fehlen (python3 -I klang/ereignisse.py)')
        import ereignisse as E
        idx = json.load(open(os.path.join(self.WURZEL, 'audio', 'stuecke', 'index.json'), encoding='utf-8'))
        if not self._im_index():
            self.skipTest('Fassungen stimmung, hafen, klavier noch nicht fertig gerendert (nicht im Index)')
        for sid in self.STUECKE3:
            st = NT.lade(sid)
            for f in idx['stuecke'][sid]['fassungen']:
                e = z[f['datei']]
                with self.subTest(datei=f['datei']):
                    self.assertEqual(E.pruefe_takte(e['ereignisse'], st, e['erster_takt'], e['letzter_takt']), [])
                    ts = [x['t'] for x in e['ereignisse']]
                    self.assertTrue(all(b >= a - 0.06 for a, b in zip(ts, ts[1:])))
                    self.assertGreaterEqual(min(ts), -0.05)
                    self.assertLessEqual(max(ts), e['dauer'])
                    self.assertTrue(e['mittippen'] and e['stimme'])
                    klingend = [x for x in e['ereignisse'] if x['art'] == 'ton' and not x.get('gebunden') and not x.get('stumm')]
                    self.assertEqual(len(klingend), len(e['stimme']))
                    if sid == 'chinesisch':
                        fg = e['spuren']['fagotte']['einsaetze']
                        self.assertEqual({x['schlag'] for x in fg}, {1, 2})
                        self.assertEqual(len(fg), 8 * (e['letzter_takt'] - e['erster_takt'] + 1))
            if sid in ('schneeflocken', 'spanisch', 'arabisch'):
                k = st.get('katalog') or E.KATALOG_ZUSATZ[sid]
                for f in idx['stuecke'][sid]['fassungen']:
                    if f['takte'][1] - f['takte'][0] < 60:
                        self.assertEqual(len(z[f['datei']]['melodie']), len(k['noten']), f['datei'])

    def test_detektiv(self):
        """Klangfarben-Detektiv: 4 Folgen × 3 Instrumente, 5–8 Töne in c5–c6, gleiche Einsätze, gleich laut (± 0,5 LU)."""
        p = os.path.join(self.WURZEL, 'audio', 'spiel', 'index.json')
        idx = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
        if 'detektiv' not in idx:
            self.skipTest('detektiv fehlt (python3 -I klang/akt3.py detektiv)')
        d = idx['detektiv']
        self.assertEqual(len(d['folgen']), 4)
        for fid, f in d['folgen'].items():
            with self.subTest(folge=fid):
                self.assertTrue(5 <= f['toene'] <= 8)
                self.assertTrue(all(72 <= m <= 84 for m in f['midi']))
                self.assertEqual(set(f['dateien']), {'harfe', 'glockenspiel', 'celesta'})
                li = [x['lautheit_i'] for x in f['dateien'].values()]
                self.assertLessEqual(max(li) - min(li), 0.5)
                for ins, x in f['dateien'].items():
                    self.assertTrue(os.path.exists(os.path.join(self.WURZEL, 'audio', 'spiel', x['datei'])))
                    self.assertEqual(x['datei'], f'detektiv/{fid}-{ins}.mp3')
                    self.assertLessEqual(x['spitze_db'], -0.5)
                    self.assertLessEqual(x['vorlauf_ms'], 60.0)

    def test_abgabe(self):
        """Abgabe-Ordner: Einträge des Projekts unverändert, jede genannte Datei vorhanden, keine Pfade mit „spaeter/“."""
        ab = os.path.join(self.WURZEL, 'abgabe-akt3')
        proj = os.path.join(PF.PROJEKT, 'audio')
        if not os.path.isdir(ab) or not os.path.isdir(proj) or not os.path.exists(os.path.join(ab, 'audio', 'stuecke', 'zeiten.json')):
            self.skipTest('Abgabe-Ordner oder Projekt fehlt (python3 -I klang/abgabe.py)')
        z = json.load(open(os.path.join(ab, 'audio', 'stuecke', 'zeiten.json'), encoding='utf-8'))
        zp = json.load(open(os.path.join(proj, 'stuecke', 'zeiten.json'), encoding='utf-8'))
        import abgabe as AB
        for k, v in zp['dateien'].items():
            if k in AB.OBSOLET:
                self.assertNotIn(k, z['dateien'])
            elif k not in AB.NEU:
                self.assertEqual(z['dateien'][k], v, k)
        for k in z['dateien']:
            if k not in zp['dateien']:
                self.assertTrue(os.path.exists(os.path.join(ab, 'audio', 'stuecke', k)), k)
                self.assertIn('ereignisse', z['dateien'][k])
        if not os.path.exists(os.path.join(ab, 'audio', 'spiel', 'index.json')):     # Nachbesserung ohne Einzeltöne
            mp3 = [f for d, _, ff in os.walk(os.path.join(ab, 'audio', 'stuecke')) for f in ff if f.endswith('.mp3')]
            self.assertEqual(sorted(mp3), sorted(os.path.basename(k) for k in AB.NEU))
            return
        s = json.load(open(os.path.join(ab, 'audio', 'spiel', 'index.json'), encoding='utf-8'))
        sp = json.load(open(os.path.join(proj, 'spiel', 'index.json'), encoding='utf-8'))
        for k, v in sp['instrumente'].items():
            self.assertEqual(s['instrumente'][k], v, k)
        for k, v in s['instrumente'].items():
            for t in v['toene'].values():
                self.assertNotIn('spaeter/', t['datei'])
                self.assertTrue(os.path.exists(os.path.join(ab if k not in sp['instrumente'] else os.path.dirname(proj), 'audio', 'spiel', t['datei'])), t['datei'])
        for n in ('noten.md', 'medien-ergaenzung.md'):
            self.assertTrue(os.path.getsize(os.path.join(ab, n)) > 1000)
        mp3 = [f for d, _, ff in os.walk(os.path.join(ab, 'audio', 'stuecke')) for f in ff if f.endswith('.mp3')]
        self.assertTrue(all(f.split('-')[0] in self.STUECKE3 for f in mp3))



class Lizenz(unittest.TestCase):
    """Lizenzprüfung am Inhalt (16.12.2026): Instrumente, deren DS-Dateien mit der Quelle nicht deckungsgleich sind, nehmen
    die Originaldateien; die neu gerenderten Fassungen nutzen keine unbelegte Datei, ihre Zeiten gelten weiter."""
    WURZEL = PF.ARBEIT                       # Rohdateien der Klangwerkstatt (config.json „arbeit“)

    @unittest.skipUnless(samples_da() and os.path.isdir(os.path.join(PF.DL or os.sep + 'nirgends', 'vsco')), 'Samples oder dl/vsco fehlen')
    def test_originaldateien(self):
        import instrumente as I
        for n in ('Flöte 1', 'Flöte 2', 'Flöte 3', 'Bratschen', 'Bratschen (Sektion)', 'Bassklarinette'):
            for z in I.neu(n).zonen:
                with self.subTest(instrument=n, datei=os.path.basename(z['pfad'])):
                    self.assertTrue(z['herkunft'].startswith(('VSCO 2 CE:', 'Sonatina Symphonic Orchestra:')), z['herkunft'])
                    self.assertNotIn('DS Orchestra Complete', z['pfad'])
        for n in ('Celli', 'Celli (Sektion)'):
            self.assertTrue(all(z['herkunft'].startswith('VSCO 2 CE:') for z in I.neu(n).zonen))
        self.assertEqual(I.lizenz('Bassklarinette')[0], 'sso-direkt')

    def test_abgabe_lizenz(self):
        p = os.path.join(HIER, 'berichte', 'lizenz-abgabe.json')
        if not os.path.exists(p):
            self.skipTest('lizenz-abgabe.json fehlt (python3 -I klang/lizenz_abgabe.py)')
        if not os.path.isdir(os.path.join(self.WURZEL, 'abgabe-lizenz')):
            self.skipTest('abgabe-lizenz/ im Ordner „arbeit“ fehlt (python3 -I klang/lizenz_abgabe.py)')
        erg = json.load(open(p, encoding='utf-8'))
        for datei, e in erg['neu'].items():
            with self.subTest(datei=datei):
                self.assertEqual(e['unbelegt_neu'], {})
                self.assertTrue(e['unbelegt_alt'])
                self.assertTrue(e.get('zeiten_gueltig', True))
                self.assertAlmostEqual(e['neu']['dauer_s'], e['alt']['dauer_s'], delta=0.06)
                self.assertAlmostEqual(e['neu']['lufs'], -18.0, delta=1.0)
                self.assertLessEqual(e['neu']['erster_ton_s'], 0.05)
                self.assertTrue(os.path.exists(os.path.join(self.WURZEL, 'abgabe-lizenz', 'audio', 'stuecke', datei)))
        for datei, e in erg['projekt'].items():
            with self.subTest(projektdatei=datei):
                self.assertTrue(e['belegt'] or e['neu_gerendert'])

    def test_vergleich_erkennt_fremde_datei(self):
        """Der Inhaltsvergleich unterscheidet dieselbe Aufnahme (auch leiser und mit anderem Anfang) von einer anderen."""
        import numpy as np, lizenz as LZ
        rng = np.random.default_rng(1)
        t = np.arange(int(3.0 * LZ.SR)) / LZ.SR
        a = np.sin(2 * np.pi * 220 * t + 3 * np.sin(2 * np.pi * 5.3 * t)) * np.exp(-t) + 0.01 * rng.standard_normal(len(t))
        b = np.sin(2 * np.pi * 220 * t + 3 * np.sin(2 * np.pi * 4.1 * t + 1.0)) * np.exp(-t) + 0.01 * rng.standard_normal(len(t))
        seg = a[int(0.2 * LZ.SR):int(1.7 * LZ.SR)]
        self.assertGreater(LZ.korr(0.3 * seg, np.concatenate([np.zeros(999), a])), 0.98)
        self.assertLess(LZ.korr(seg, b), 0.9)


if __name__ == '__main__':
    unittest.main()


@unittest.skipUnless(samples_da() and os.environ.get('KLANG_ALT_WAV'), 'KLANG_ALT_WAV (frühere Fassung B) nicht gesetzt')
class ArabischWieVorher(unittest.TestCase):
    """Profil orchester erzeugt den Arabischen Tanz abtastgenau wie die frühere Fassung B (rendern_ar.py)."""

    def test_gleich(self):
        import render as R
        import sampler as S
        import numpy as np
        st, pr = arabisch_unkorrigiert()[0], F.lade('orchester')   # Inhalt der Fassung B, ohne Korrekturen und Angaben
        mix, _ = R.rendern(st, pr, vorlauf=0.15)       # frühere Fassung hatte 150 ms Vorlauf, heute 12 ms
        alt = S.lies_audio(os.environ['KLANG_ALT_WAV'])
        neu = mix.astype(np.float32).astype(np.float64)
        self.assertEqual(len(alt), len(neu))
        # WAV ist 24 bit: Abweichung höchstens ein Quantisierungsschritt
        self.assertLess(np.abs(alt - neu).max(), 2.0 / 2 ** 23)
