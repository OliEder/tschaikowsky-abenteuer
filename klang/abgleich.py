"""Abgleich eines Notentexts mit der gesetzten Partitur (LilyPond-PDF, gelesen mit pdfnoten.py).

Aufruf: python3 -I klang/abgleich.py <stueck> [--takte a-b] [--alle]
Je Takt und Stimmgruppe werden die Tonhöhen in zeitlicher Reihenfolge verglichen (Akkorde als Mengen):
  gleich          Folge identisch
  gleich (Bögen)  gleich, wenn gleiche Nachbarn zusammengefasst werden (Haltebögen, Tonwiederholungen)
  ABWEICHUNG      sonst; ausgegeben werden beide Folgen
Bericht: klang/berichte/abgleich-<stueck>.json
"""
import os, sys, json
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import notentext as NT
import pdfnoten as P
import pfade as PF

QUELLE = PF.pfad('partitur_gesetzt')            # klang/config.json; nur zum Abgleich, nie ins Repository kopieren

# Stück: Seiten der Suite, unbeschriftete Zeilen, Gruppen (eigene Stimmen, Zeilen der PDF)
STUECKE = {
    'marsch': dict(seiten=(22, 27), unbekannt='?', gruppen=[
        (['Klarinette 1', 'Klarinette 2', 'Klarinetten unten'], ['Kl I', 'Kl II']), (['Trompete 1', 'Trompete 2'], ['Tp']),
        (['Horn 1', 'Horn 2'], ['Hn I&II']), (['Horn 3', 'Horn 4'], ['Hn III&IV']), (['Fagotte'], ['Fg I', 'Fg II']),
        (['Posaunen'], ['Pos']), (['Violinen'], ['Vl1']), (['Violinen II'], ['Vl2']), (['Bratschen'], ['Va']),
        (['Celli pizz'], ['Vc']), (['Kontrabässe pizz'], ['Kb']),
        (['Tutti'], ['Fl I', 'Fl II', 'Fl III', 'Ob I', 'Ob II']), (['Becken'], ['Bk'])]),
    'walzer': dict(seiten=(85, 88), unbekannt='Hf', transp={'Kl': -3}, gruppen=[
        (['Horn 1', 'Horn 2'], ['Hn I&II']), (['Horn 3', 'Horn 4'], ['Hn III&IV']), (['Klarinette 1', 'Klarinette 2'], ['Kl I&II', 'Kl I', 'Kl II']),
        (['Violinen'], ['Vl1']), (['Violinen II'], ['Vl2']), (['Bratschen'], ['Va']), (['Celli'], ['Vc']), (['Kontrabässe pizz'], ['Kb'])]),
    'zuckerfee': dict(seiten=(46, 48), unbekannt='Cel', transp={'Cel': 0}, gruppen=[
        (['Celesta', 'Celesta tief'], ['Cel']), (['Violinen pizz'], ['Vl1']), (['Violinen II pizz'], ['Vl2']),
        (['Bratschen pizz'], ['Va']), (['Celli pizz'], ['Vc']), (['Kontrabässe pizz'], ['Kb']), (['Bassklarinette'], ['Bkl'])]),
    'arabisch': dict(seiten=(63, 69), unbekannt='?', gruppen=[
        (['Klarinette 1', 'Klarinette 1 Coda'], ['Kl I']), (['Klarinette 2'], ['Kl II']), (['Englischhorn', 'Englischhorn Solo'], ['Eh']),
        (['Fagott 1'], ['Fg I']), (['Fagott 2'], ['Fg II']), (['Oboe Solo', 'Oboe'], ['Ob I']), (['Oboe 2'], ['Ob II']),
        (['Flöte 1'], ['Fl I']), (['Flöte 2'], ['Fl II']), (['Flöte 3'], ['Fl III']), (['Bassklarinette'], ['Bkl']),
        (['Violinen 1 Melodie'], ['Vl1']), (['Violinen 2 Melodie', '2. Violinen Nachschläge'], ['Vl2']),
        (['Ostinato Bratschen', 'Bratschen Melodie'], ['Va']), (['Ostinato Celli', 'Celli Akkorde'], ['Vc']),
        (['Kontrabässe'], ['Kb'])]),
}


def auto_stueck(sid):
    """Konfiguration einer maschinellen Abschrift (abschrift/<sid>.py, CFG) für angaben.py und Abgleich."""
    import importlib.util
    p = os.path.join(HIER, 'abschrift', sid + '.py')
    spec = importlib.util.spec_from_file_location('cfg_' + sid, p)
    m = importlib.util.module_from_spec(spec)
    sys.path.insert(0, os.path.join(HIER, 'abschrift'))
    spec.loader.exec_module(m)
    c = dict(m.CFG)
    gr = {}
    for name, z in c['zeilen'].items():
        gr.setdefault(z['stimme'], []).append(name)
    c['gruppen'] = [([sid_], labs) for sid_, labs in gr.items()]
    return c


class _Stuecke(dict):
    def __missing__(self, sid):
        return auto_stueck(sid)


STUECKE = _Stuecke(STUECKE)


def eigene_folge(st, stimmen, takt):
    V = st['viertel_je_takt']
    a, b = (takt - 1) * V, takt * V
    sp = {}
    for s in st['stimmen']:
        if s['id'] not in stimmen:
            continue
        for e in s['ereignisse']:
            beg, end = e['beginn'], e['beginn'] + e['laenge']
            if a - 1e-6 <= beg < b - 1e-6:
                sp.setdefault(round(beg, 3), set()).add(int(round(e['midi'])))
            elif beg < a - 1e-6 < end - 1e-6:          # über den Taktstrich gehalten: Kopf am Taktanfang
                sp.setdefault(round(a, 3), set()).add(int(round(e['midi'])))
    return [sorted(v) for k, v in sorted(sp.items())]


def pdf_folge(ausz, labels, takt):
    sp = {}
    for lab in labels:
        for x, koepfe in ausz.get(takt, {}).get(lab, {}).items():
            # Spalten auf 2,5 pt runden (Akkorde mit versetzten Köpfen zusammenfassen)
            k = next((k for k in sp if abs(k - x) < 2.5), x)
            sp.setdefault(k, set()).update(int(round(m)) for m, kopf, gr in koepfe if gr >= 10)
    return [sorted(v) for k, v in sorted(sp.items()) if v]


def zusammen(f):
    out = []
    for v in f:
        if not out or out[-1] != v:
            out.append(v)
    return out


def main(sid, takte=None, alle=False):
    st = NT.lade(sid)
    cfg = STUECKE[sid]
    pdf = P.PDF(PF.verlangt('partitur_gesetzt', 'Abgleich mit der gesetzten Suite'))
    ausz = P.auszug(pdf, cfg['seiten'][0], cfg['seiten'][1], unbekannt=cfg['unbekannt'], transp=cfg.get('transp'))
    erg = []
    von, bis = takte or (st['erster_takt'], st['letzter_takt'])
    for t in range(von, bis + 1):
        seite = ausz.get(t, {}).get('_seite')
        for stimmen, labels in cfg['gruppen']:
            eig = eigene_folge(st, stimmen, t)
            pdf_ = pdf_folge(ausz, labels, t)
            if not eig and not pdf_:
                continue
            if eig == pdf_:
                urteil = 'gleich'
            elif zusammen(eig) == zusammen(pdf_):
                urteil = 'gleich (Bögen)'
            else:
                urteil = 'ABWEICHUNG'
            erg.append(dict(takt=t, stimmen=stimmen, pdf=labels, seite=seite, urteil=urteil,
                            eigen=[[P.mname(m) for m in c] for c in eig], partitur=[[P.mname(m) for m in c] for c in pdf_]))
            if urteil == 'ABWEICHUNG' or alle:
                print(f"T{t:3d} S.{seite} {'/'.join(stimmen)[:28]:28s} {urteil}\n      eigen   : {' '.join('+'.join(c) for c in erg[-1]['eigen'])}\n      partitur: {' '.join('+'.join(c) for c in erg[-1]['partitur'])}")
    n = len(erg); g = sum(1 for e in erg if e['urteil'] != 'ABWEICHUNG')
    print(f'{sid}: {g}/{n} Takt-Stimmgruppen gleich')
    os.makedirs(os.path.join(HIER, 'berichte'), exist_ok=True)
    json.dump(erg, open(os.path.join(HIER, 'berichte', f'abgleich-{sid}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return erg


if __name__ == '__main__':
    a = sys.argv[1:]
    tk = None
    if '--takte' in a:
        x = a[a.index('--takte') + 1].split('-'); tk = (int(x[0]), int(x[1]))
    main(a[0], tk, '--alle' in a)
