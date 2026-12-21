"""Chinesischer Tanz (Le thé), ganzes Stück (32 Takte): maschinell aus der gesetzten Suite (IMSLP #263374, S. 70–75), siehe auto.py,
mit den Korrekturen aus korrigiere() (am Notenbild geprüft, jede steht auch in unsicher[]).
Aufruf: python3 -I klang/abschrift/chinesisch.py [von bis]      (ohne Angabe: Takte 1–32 und der Notentext wird ganz neu geschrieben)
Die Takte 1–16 (die das Spiel benutzt) kommen dabei unverändert heraus; belegt mit
`python3 -I klang/pruefe_noten.py --vergleich <alter Notentext> chinesisch`.
"""
import sys, os, json
from fractions import Fraction as Fr
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import auto

CFG = {
    'id': 'chinesisch', 'titel': 'Chinesischer Tanz', 'komponist': 'Peter Tschaikowski',
    'werk': 'Der Nussknacker op. 71, Nr. 12c (Divertissement: Le thé, Danse chinoise; Suite op. 71a, Nr. 2e)',
    'tonart': 'B-Dur', 'takt': '4/4', 'viertel_je_takt': 4,
    'tempo': {'bezeichnung': 'Allegro moderato', 'einheit': 'viertel', 'wert': 120,
              'quelle': 'Partitur ohne Metronomzahl; ♩ = 120 gewählt (32 Takte zu vier Vierteln = 64 s)', 'render': 120},
    'quelle': {'abgleich': {'datei': 'IMSLP #263374 (Suite op. 71a, gesetzt von Daniel Rosen mit LilyPond 2.19.33, 2016; CC BY-NC-SA 4.0)',
                            'seiten': '70–75', 'verfahren': 'maschinell: klang/abschrift/auto.py (pdfnoten.py, rhythmus.py)'},
               'abschrift': 'klang/abschrift/chinesisch.py (16.12.2026)'},
    'seiten': (70, 75), 'von': 1, 'bis': 32,
    'reihenfolge': ['Fl I', 'Fl II', 'Picc', 'Kl I', 'Kl II', 'Bkl', 'Fg I', 'Fg II', 'Hn II', 'Glsp', 'Vl1', 'Vl2', 'Va', 'Vc', 'Kb'],
    'schluessel': {'Fg I': 'F', 'Fg II': 'F', 'Va': 'C', 'Vc': 'F', 'Kb': 'F', 'Vl1': 'G', 'Vl2': 'G', 'Glsp': 'G'},
    'zeilen': {
        'Fl I': dict(stimme='Flöte 1', instrument='Flöte 1', rolle='melodie'),
        'Fl II': dict(stimme='Flöte 2', instrument='Flöte 2', rolle='gegenstimme'),
        'Picc': dict(stimme='Piccolo', instrument='Piccolo', rolle='gegenstimme', transp=12),
        'Kl I': dict(stimme='Klarinette 1', instrument='Klarinette 1', rolle='begleitung', transp=-2),
        'Kl II': dict(stimme='Klarinette 2', instrument='Klarinette 2', rolle='begleitung', transp=-2),
        'Bkl': dict(stimme='Bassklarinette', instrument='Bassklarinette', rolle='begleitung', bkl=True),
        'Fg I': dict(stimme='Fagott 1', instrument='Fagotte', rolle='bass'),
        'Fg II': dict(stimme='Fagott 2', instrument='Fagotte', rolle='bass'),
        'Hn II': dict(stimme='Horn 2', instrument='Horn 2', rolle='begleitung', transp=-7),
        'Glsp': dict(stimme='Glockenspiel', instrument='Glockenspiel', rolle='gegenstimme', transp=24),
        'Vl1': dict(stimme='Violinen I', instrument='Violinen', rolle='begleitung'),
        'Vl2': dict(stimme='Violinen II', instrument='Violinen II', rolle='begleitung'),
        'Va': dict(stimme='Bratschen', instrument='Bratschen (Sektion)', rolle='begleitung'),
        'Vc': dict(stimme='Celli', instrument='Celli (Sektion)', rolle='bass'),
        'Kb': dict(stimme='Kontrabässe', instrument='Kontrabässe', rolle='bass', transp=-12),
    },
    'unbekannt': '?',
    'auffuehrung': {'seed': 1892, 'melodie_je_stimme': True},
    'grund': 'Anfang (Blatt 5): Fagott-Ostinato, Flötenmelodie zweimal, Flöte und Piccolo mit Läufen, etwa 32 s (Takte 1–16; das Stück hat 32 Takte)',
    'form': [{'name': 'Ostinato', 'von': 1, 'bis': 1}, {'name': 'Flötenmelodie', 'von': 2, 'bis': 8},
             {'name': 'Flöte und Piccolo', 'von': 9, 'bis': 16}],
    'phrasen': [16.0, 32.0, 48.0, 64.0],
    'katalog': {'id': 'chinesisch', 'quelle': 'Vorschlag der Klangwerkstatt (16.12.2026), noch nicht in raeume.js',
                'noten': [['bb6', 2], ['a6', 1], ['g6', 1], ['f6', 4], ['g6', 2], ['f6', 4], ['bb4', 2]],
                'viertel_je_einheit': 0.5, 'beginn': 8.0, 'oktave_klingend': 0,
                'hinweis': 'Takte 3–4 der Flöte 1 (die Melodie ist zweitaktig und wird viermal gespielt, dazwischen Pausen und '
                           'Läufe): Auftaktlauf (Septole) und Quintolen-Abgang weggelassen, Pause nach g‴ dem Ton zugeschlagen, '
                           'f‴ bis zum Schluss-b′ gehalten. Klingt sehr hoch: Flöte eine Oktave tiefer (b′–b″), Glockenspiel in '
                           'Lage (b5–b6), Kontrabass drei Oktaven tiefer.'},
}

# ---------------------------------------------------------------- Korrekturen nach dem maschinellen Lesen
KL = {'F4': 65, 'F5': 77, 'F6': 89, 'F7': 101, 'D6': 86}     # klingend (a′ = 69)


def korrigiere(g, u):
    """Stellen, an denen das maschinelle Lesen nachweislich falsch ist (am Bild der gesetzten Partitur, S. 72–75, geprüft).
    g = {Zeile: [(takt, pos, dauer, [midi], gebunden, sicher)]}, u = [(takt, Zeile, Grund)].
    1. Takte 19 und 23: Der erste Kopf von Flöte II (hoch über dem System, Hilfslinien) wurde dem Notensystem von Flöte I
       zugeschlagen und dort als C3 gelesen; Flöte II verlor dadurch einen Takt Rhythmus. Flöte I und II spielen dort dasselbe
       (Bild S. 72, 73): Flöte II bekommt die Takte von Flöte I, das C3 entfällt.
    2. Takte 27–32: Achteltriolen (12 je Takt), vom Leser als Achtel gelesen und abgeschnitten; Töne maschinell, Rhythmus von Hand
       (Bild S. 74, 75). Takt 32: sechs Triolen, dann Achtelpause, Achtel mit Haltebogen (ff, Fermate), Achtelpause."""
    D = Fr(1, 3)
    # 1.
    for t in (19, 23):
        fl1 = [e for e in g['Fl I'] if e[0] == t and 48 not in e[3]]
        g['Fl I'] = [e for e in g['Fl I'] if e[0] != t] + fl1
        g['Fl II'] = [e for e in g['Fl II'] if e[0] != t] + [(t, e[1], e[2], list(e[3]), e[4], True) for e in fl1]
        u = [x for x in u if not (x[0] == t and x[1] == 'Fl II')]
    # 2.
    muster = {
        'Fl I': ['F6', 'F5', 'F5', 'F4', 'F5', 'F5', 'F5', 'F6', 'F6', 'F5', 'F6', 'F6'],
        'Fl II': ['F5', 'F6', 'F6', 'F5', 'F6', 'F6', 'F6', 'F5', 'F5', 'F4', 'F5', 'F5'],
    }
    for name in ('Fl I', 'Fl II', 'Picc'):
        g[name] = [e for e in g[name] if e[0] < 27]
    for t in range(27, 33):
        for name, folge in muster.items():
            n = 12 if t < 32 else 6
            for k in range(n):
                g[name].append((t, D * k, D, [KL[folge[k]]], False, True))
        for k, (h, m) in enumerate((('F6', 0), ('F7', 1), ('F7', 2))):
            g['Picc'].append((t, D * k, D, [KL[h]], False, True))
        if t < 32:
            for k, h in enumerate(('F6', 'F7', 'F7')):
                g['Picc'].append((t, Fr(2) + D * k, D, [KL[h]], False, True))
    # Schluss Takt 32: Achtelpause, F (Achtel) gebunden an F (Achtel), Achtelpause mit Fermate -> ein Ton von 2,5 bis 3,5
    g['Fl I'].append((32, Fr(5, 2), Fr(1), [KL['F6']], False, True))
    g['Fl II'].append((32, Fr(5, 2), Fr(1), [KL['D6']], False, True))
    g['Picc'].append((32, Fr(5, 2), Fr(1), [KL['F6']], False, True))
    u = [x for x in u if x[0] < 27]
    return g, u


UNSICHER = [
    {'von': 19, 'bis': 19, 'stimmen': ['Flöte 2'], 'grund': 'maschinell falsch gelesen (erster Kopf dem System von Flöte 1 zugeschlagen); von Flöte 1 übernommen, im Notenbild S. 72 gleich'},
    {'von': 23, 'bis': 23, 'stimmen': ['Flöte 2'], 'grund': 'wie Takt 19 (Notenbild S. 73)'},
    {'von': 27, 'bis': 32, 'stimmen': ['Flöte 1', 'Flöte 2', 'Piccolo'], 'grund': 'Achteltriolen: Töne maschinell gelesen, Rhythmus von Hand nach dem Notenbild S. 74–75 gesetzt (der Leser schnitt die Takte ab); Takt 32 Schluss mit Haltebogen und Fermate vereinfacht als ein Ton von Zählzeit 2,5 bis 3,5'},
    {'von': 28, 'bis': 32, 'stimmen': ['Glockenspiel'], 'grund': 'geschriebenes d‴ klingt mit der üblichen Transposition (+2 Oktaven) als d⁗ (MIDI 110) und liegt über dem Umfang des Glockenspiels (bis c⁗, MIDI 108); Oktavierung in dieser Partitur nicht geklärt'},
]


def main(von=1, bis=32):
    import angaben as AG
    CFG['von'], CFG['bis'] = von, bis
    g, u = auto.lesen(CFG)
    if bis >= 32:
        g, u = korrigiere(g, u)
    st = auto.notentext(CFG, g, u)
    if bis >= 32:
        st['unsicher'] = sorted(UNSICHER, key=lambda x: (x['von'], x['stimmen']))
        st['vollstaendig'] = True
        st['ausschnitte'] = [{'von': 1, 'bis': 16, 'grund': CFG['grund']}]
        st['form'] = CFG['form'] + [{'name': 'Wiederholung mit Klarinetten, Glockenspiel und Läufen, Schluss (nicht weiter gegliedert)', 'von': 17, 'bis': 32}]
    auto.rollen_setzen(st, CFG.get('rollen_takte', []))
    auto.schreiben(st, CFG['id'])
    st, _ = AG.main(CFG['id'])
    auto.dynamik_aus_angaben(st)
    auto.schreiben(st, CFG['id'])
    return st


if __name__ == '__main__':
    if len(sys.argv) > 2:
        main(int(sys.argv[1]), int(sys.argv[2]))
    else:
        main()
