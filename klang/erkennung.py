"""Notenerkennung der gemeinfreien Erstausgabe (Versuch vom 21.12.2026, Ergebnis: klang/noten/ERKENNUNG-ERSTAUSGABE.md).

Zieht die Seiten eines Stücks aus dem Scan der Erstausgabe (400 dpi, ohne Textschicht), liest sie mit homr (Notenerkennung,
Ausgabe MusicXML) und vergleicht die Lesung Takt für Takt mit einem vorhandenen Notentext (klang/stuecke/<id>.json).
Der vorhandene Notentext ist dabei nur die „andere Lesung“: Er zeigt, wo zwei Lesungen abweichen; entschieden wird am Bild.

Aufruf (im Ordner über klang/; Stück = ein Seitenplan klang/quellen/erkennung-<stueck>.json):
  python3 -I klang/erkennung.py seiten  chinesisch          Seiten als PNG ausziehen (pdfimages aus poppler)
  python3 -I klang/erkennung.py lesen   chinesisch          jede Seite mit homr lesen (rund 15 s je Seite)
  python3 -I klang/erkennung.py vergleich chinesisch [-v]   Lesung gegen den Notentext; -v listet die abweichenden Takte
Pfade (klang/config.json, Vorlage config.beispiel.json): partitur_rahter = PDF der Erstausgabe, homr = Programm `homr`
(eigene Umgebung, z. B. `uv venv` und `uv pip install 'homr[cpu]'`; Lizenz: Programm AGPL-3.0, Modelle CC BY-SA 4.0).
Zwischenstände (Seitenbilder, MusicXML) liegen in <arbeit>/erkennung/<stueck>/, nie im Repository.

Was verglichen wird (je Stimme und Takt, nur Takte, in denen der Notentext Töne hat): gleiche Tonhöhenfolge, gleicher
Rhythmus (Einsatz und Länge je Ton, Haltebögen zusammengefasst), Zahl der Notenköpfe. Vorschlagsnoten werden nicht gezählt.
"""
import os, sys, json, subprocess, argparse
import xml.etree.ElementTree as ET
from fractions import Fraction as Fr

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import pfade as PF

SCHRITT = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
NAMEN = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']


# ---------------------------------------------------------------------------------------------------- Seitenplan
def plan(stueck):
    with open(os.path.join(HIER, 'quellen', f'erkennung-{stueck}.json'), encoding='utf-8') as f:
        p = json.load(f)
    for s in p['seiten']:
        if s['stimmen'] == 'alle':
            s['stimmen'] = list(p['stimmen'])
    return p


def arbeitsordner(stueck, teil):
    return os.path.join(PF.ARBEIT, 'erkennung', stueck, teil)


# ---------------------------------------------------------------------------------------------------- Seiten und homr
def seiten_ausziehen(stueck):
    """PDF-Seiten des Plans als seite<nr>.png (der Scan ist je Seite ein Bild; pdfimages schreibt sie unverändert)."""
    p = plan(stueck)
    pdf = PF.verlangt(p['pdf'], 'Erstausgabe als PDF')
    ziel = arbeitsordner(stueck, 'seiten')
    os.makedirs(ziel, exist_ok=True)
    nrn = [s['nr'] for s in p['seiten']]
    von, bis = min(nrn), max(nrn)
    subprocess.run(['pdfimages', '-f', str(von), '-l', str(bis), '-png', pdf, os.path.join(ziel, 'roh')], check=True)
    for i, nr in enumerate(range(von, bis + 1)):
        os.replace(os.path.join(ziel, f'roh-{i:03d}.png'), os.path.join(ziel, f'seite{nr}.png'))
    return ziel


def homr_lesen(stueck, seite=None):
    """Jede Seite mit homr lesen; die MusicXML-Datei entsteht neben dem Bild (homr schreibt sie dorthin)."""
    p = plan(stueck)
    homr = PF.verlangt('homr', 'Notenerkennung homr')
    ordner = arbeitsordner(stueck, 'seiten')
    erg = []
    for s in p['seiten']:
        if seite and s['nr'] != seite:
            continue
        bild = os.path.join(ordner, f"seite{s['nr']}.png")
        subprocess.run([homr, bild], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        erg.append(bild[:-4] + '.musicxml')
    return erg


# ---------------------------------------------------------------------------------------------------- MusicXML lesen
def musicxml_lesen(pfad):
    """[Zeile][Takt] -> Takt = dict(ereignisse=[dict(pos, dauer, midi (geschrieben), rest, grace, bindung)], schluessel)."""
    wurzel = ET.parse(pfad).getroot()
    zeilen = []
    for part in wurzel.findall('part'):
        div, schl, takte = 1, None, []
        for m in part.findall('measure'):
            pos, ev, letzte = Fr(0), [], None
            for el in m:
                if el.tag == 'attributes':
                    if el.find('divisions') is not None:
                        div = int(el.findtext('divisions'))
                    c = el.find('clef')
                    if c is not None:
                        schl = (c.findtext('sign'), int(c.findtext('line') or 0))
                elif el.tag == 'note':
                    dauer = Fr(int(el.findtext('duration') or 0), div)
                    pt = el.find('pitch')
                    midi = None
                    if pt is not None:
                        midi = 12 * (int(pt.findtext('octave')) + 1) + SCHRITT[pt.findtext('step')] + int(float(pt.findtext('alter') or 0))
                    if el.find('chord') is not None and letzte is not None:
                        if midi is not None:
                            letzte['midi'].append(midi)
                        continue
                    e = dict(pos=pos, dauer=dauer, midi=[midi] if midi is not None else [], rest=el.find('rest') is not None,
                             grace=el.find('grace') is not None, bindung=[t.get('type') for t in el.findall('tie')])
                    ev.append(e)
                    letzte = e
                    if not e['grace']:
                        pos += dauer
                elif el.tag == 'backup':
                    pos -= Fr(int(el.findtext('duration')), div)
                elif el.tag == 'forward':
                    pos += Fr(int(el.findtext('duration')), div)
            takte.append(dict(ereignisse=ev, schluessel=schl))
        zeilen.append(takte)
    return zeilen


def lesung(stueck, ordner=None):
    """{Stimme: [dict(beginn, laenge, midi)]} in klingender Höhe, Haltebögen zusammengefasst; plus Angaben zur Struktur."""
    p = plan(stueck)
    ordner = ordner or arbeitsordner(stueck, 'seiten')
    erg = {s: [] for s in p['stimmen']}
    struktur = {}
    for s in p['seiten']:
        zeilen = musicxml_lesen(os.path.join(ordner, f"seite{s['nr']}.musicxml"))
        struktur[s['nr']] = dict(zeilen=len(zeilen), takte=[len(z) for z in zeilen])
        for i, takte in enumerate(zeilen[:len(s['stimmen'])]):
            stimme = s['stimmen'][i]
            tr = p['transposition'][stimme]
            offen = {}
            for k, t in enumerate(takte):
                bar = s['erster_takt'] + k
                for e in t['ereignisse']:
                    if e['rest'] or e['grace'] or not e['midi']:
                        continue
                    for m in e['midi']:
                        verschiebung = (-14 if (t['schluessel'] or ('G', 2))[0] == 'G' else -2) if tr == 'bkl' else tr
                        midi = m + verschiebung
                        if 'stop' in e['bindung'] and midi in offen:
                            offen[midi]['laenge'] += e['dauer']
                            if 'start' not in e['bindung']:
                                del offen[midi]
                            continue
                        ev = dict(beginn=Fr(bar - 1) * 4 + e['pos'], laenge=e['dauer'], midi=midi)
                        erg[stimme].append(ev)
                        if 'start' in e['bindung']:
                            offen[midi] = ev
    return erg, struktur


# ---------------------------------------------------------------------------------------------------- Vergleich
def aus_notentext(stueck):
    with open(os.path.join(HIER, 'stuecke', stueck + '.json'), encoding='utf-8') as f:
        d = json.load(f)
    return {s['id']: [dict(beginn=Fr(e['beginn']).limit_denominator(96), laenge=Fr(e['laenge']).limit_denominator(96), midi=e['midi'])
                      for e in s['ereignisse']] for s in d['stimmen']}, d.get('taktzahl', 0)


def je_takt(les, viertel_je_takt=4):
    aus = {}
    for stimme, evs in les.items():
        t = {}
        for e in evs:
            b = Fr(e['beginn']).limit_denominator(48)
            tk = int(b // viertel_je_takt) + 1
            t.setdefault(tk, []).append((b - (tk - 1) * viertel_je_takt, Fr(e['laenge']).limit_denominator(48), e['midi']))
        for v in t.values():
            v.sort(key=lambda x: (x[0], x[2]))
        aus[stimme] = t
    return aus


def vergleichen(ref, les, stimmen, takte):
    """Je Stimme und Takt mit Tönen im Notentext: dict(stimme, takt, ton, rhythmus, na, nb, ea, eb)."""
    a, b = je_takt(ref), je_takt(les)
    erg = []
    for st in stimmen:
        for t in takte:
            ea, eb = a.get(st, {}).get(t, []), b.get(st, {}).get(t, [])
            if not ea and not eb:
                continue
            erg.append(dict(stimme=st, takt=t, na=len(ea), nb=len(eb), ea=ea, eb=eb,
                            ton=[m for _, _, m in ea] == [m for _, _, m in eb],
                            rhythmus=[(x, l) for x, l, _ in ea] == [(x, l) for x, l, _ in eb]))
    return erg


def zusammenfassung(erg):
    gef = [x for x in erg if x['na'] > 0]
    return dict(takte_mit_toenen=len(gef), ton_gleich=sum(x['ton'] for x in gef), rhythmus_gleich=sum(x['rhythmus'] for x in gef),
                beides_gleich=sum(x['ton'] and x['rhythmus'] for x in gef),
                koepfe_erwartet=sum(x['na'] for x in erg), koepfe_gelesen=sum(x['nb'] for x in erg),
                takte_ohne_ton_mit_erkannten_toenen=sum(1 for x in erg if x['na'] == 0 and x['nb'] > 0))


def name(m, verschiebung=0):
    m -= verschiebung
    return f'{NAMEN[m % 12]}{m // 12 - 1}'


def zeige(x, p):
    tr = p['transposition'][x['stimme']]
    tr = -14 if tr == 'bkl' else tr

    def f(ev):
        return ' '.join(f'{float(b):g}:{name(m, tr)}:{float(l):.3g}' for b, l, m in ev)
    return f"{x['stimme']} Takt {x['takt']}: Tonhöhen {'=' if x['ton'] else '#'} Rhythmus {'=' if x['rhythmus'] else '#'}\n  Notentext {f(x['ea'])}\n  Erkennung {f(x['eb'])}"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('befehl', choices=('seiten', 'lesen', 'vergleich'))
    ap.add_argument('stueck')
    ap.add_argument('-v', '--ausfuehrlich', action='store_true')
    a = ap.parse_args(argv)
    if a.befehl == 'seiten':
        print(seiten_ausziehen(a.stueck))
    elif a.befehl == 'lesen':
        for f in homr_lesen(a.stueck):
            print(f)
    else:
        p = plan(a.stueck)
        ref, n = aus_notentext(a.stueck)
        les, struktur = lesung(a.stueck)
        erg = vergleichen(ref, les, p['stimmen'], range(1, (n or 32) + 1))
        print(json.dumps(zusammenfassung(erg), ensure_ascii=False))
        print('Aufbau:', json.dumps(struktur))
        if a.ausfuehrlich:
            for x in erg:
                if x['na'] and not (x['ton'] and x['rhythmus']):
                    print(zeige(x, p))


if __name__ == '__main__':
    main()
