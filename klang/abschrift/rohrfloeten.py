"""Tanz der Rohrflöten (Danse des mirlitons), Ausschnitt (Blatt 4, Akt 2): maschinell aus der gesetzten Suite
(IMSLP #263374, S. 76–79), siehe auto.py.  Aufruf: python3 -I abschrift/rohrfloeten.py [von bis]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import auto

CFG = {
    'id': 'rohrfloeten', 'titel': 'Tanz der Rohrflöten', 'komponist': 'Peter Tschaikowski',
    'werk': 'Der Nussknacker op. 71, Nr. 12d (Divertissement: Danse des mirlitons; Suite op. 71a, Nr. 2f)',
    'tonart': 'D-Dur', 'takt': '2/4', 'viertel_je_takt': 2,
    'tempo': {'bezeichnung': 'Moderato assai', 'einheit': 'viertel', 'wert': 72,
              'quelle': 'Partitur ohne Metronomzahl; ♩ = 72 gewählt (übliche Aufnahmen etwa 2:20–2:40)', 'render': 72},
    'quelle': {'abgleich': {'datei': 'IMSLP #263374 (Suite op. 71a, gesetzt von Daniel Rosen mit LilyPond 2.19.33, 2016; CC BY-NC-SA 4.0)',
                            'seiten': '76–79', 'verfahren': 'maschinell: klang/abschrift/auto.py (pdfnoten.py, rhythmus.py)'},
               'abschrift': 'klang/abschrift/rohrfloeten.py (16.12.2026)'},
    'seiten': (76, 79), 'von': 1, 'bis': 20,
    'reihenfolge': ['Fl I&II', 'Fl III', 'Ob I&II', 'Eh', 'Kl I', 'Kl II', 'Bkl', 'Fg I&II', 'Hn I&II', 'Hn III&IV', 'Tp', 'Pos',
                    'Tuba', 'Pk', 'Bk', 'Vl1', 'Vl2', 'Va', 'Vc', 'Kb'],
    'schluessel': {'Fg I&II': 'F', 'Tuba': 'F', 'Pk': 'F', 'Va': 'C', 'Vc': 'F', 'Kb': 'F', 'Vl1': 'G', 'Vl2': 'G'},
    'zeilen': {
        'Fl I&II': dict(stimme='Flöten I und II', instrument='Flöten', rolle='melodie'),
        'Fl III': dict(stimme='Flöte 3', instrument='Flöte 3', rolle='gegenstimme'),
        'Ob I&II': dict(stimme='Oboen', instrument='Oboen', rolle='begleitung'),
        'Eh': dict(stimme='Englischhorn', instrument='Englischhorn SSO', rolle='begleitung', transp=-7),
        'Kl I': dict(stimme='Klarinette 1', instrument='Klarinette 1', rolle='begleitung', transp=-3),
        'Kl II': dict(stimme='Klarinette 2', instrument='Klarinette 2', rolle='begleitung', transp=-3),
        'Bkl': dict(stimme='Bassklarinette', instrument='Bassklarinette', rolle='bass', bkl=True),
        'Fg I&II': dict(stimme='Fagotte', instrument='Fagotte', rolle='bass'),
        'Hn I&II': dict(stimme='Hörner I und II', instrument='Horn 1', rolle='begleitung', transp=-7),
        'Hn III&IV': dict(stimme='Hörner III und IV', instrument='Horn 3', rolle='begleitung', transp=-7),
        'Tp': dict(stimme='Trompete', instrument='Trompete 1', rolle='begleitung', transp=-3),
        'Pos': dict(stimme='Posaunen', instrument='Posaunen', rolle='begleitung'),
        'Vl1': dict(stimme='Violinen I', instrument='Violinen', rolle='begleitung'),
        'Vl2': dict(stimme='Violinen II', instrument='Violinen II', rolle='begleitung'),
        'Va': dict(stimme='Bratschen', instrument='Bratschen (Sektion)', rolle='begleitung'),
        'Vc': dict(stimme='Celli', instrument='Celli (Sektion)', rolle='bass'),
        'Kb': dict(stimme='Kontrabässe', instrument='Kontrabässe', rolle='bass', transp=-12),
    },
    'unbekannt': '?',
    # Summen singt in der klingenden Lage der Flöten-Oberstimme (d″–g‴ gefaltet wie bisher), nicht in der tiefer notierten
    # Katalog-Lage: feste Oktave 0 wie beim ersten Rendern
    'auffuehrung': {'seed': 1892, 'melodie_je_stimme': True, 'melodie_oktave': {'summen': 0, 'summen-chor': 0}},
    'grund': 'Flötenthema (Blatt 4, Akt 2): zwei Takte Pizzicato, Thema zweimal, etwa 30 s',
    'form': [{'name': 'Einleitung (Pizzicato)', 'von': 1, 'bis': 2}, {'name': 'Flötenthema', 'von': 3, 'bis': 10},
             {'name': 'Flötenthema wiederholt, Halbschluss', 'von': 11, 'bis': 18}],
    'phrasen': [12.0, 20.0, 28.0, 36.0],
    'katalog': {'id': 'rohrfloeten', 'quelle': 'raeume.js KATALOG.melodien.rohrfloeten (Strang kern)',
                'noten': [['d4', 1], ['c#4', 1], ['d4', 1], ['c#4', 1], ['d4', 2], ['c#4', 2], ['e4', 2], ['d4', 2], ['f#5', 4],
                          ['g5', 1], ['f#5', 1], ['g5', 1], ['f#5', 1], ['e5', 1], ['d5', 1], ['a4', 1], ['f#4', 1], ['d4', 4], ['c#5', 4]],
                'viertel_je_einheit': 0.25, 'beginn': 4.0, 'oktave_klingend': 12,
                'hinweis': 'Takte 3–6 der Flöten-Oberstimme in doppelten Notenwerten (2/2), eine Oktave tiefer notiert als sie '
                           'klingt (Katalog-Lage d′–g″, klingend d″–g‴). Zweiunddreißigstel-Lauf in T. 4 auf d″ verkürzt, '
                           'Vorschläge weggelassen.'},
}

if __name__ == '__main__':
    if len(sys.argv) > 2:
        CFG['von'], CFG['bis'] = int(sys.argv[1]), int(sys.argv[2])
    auto.fertig(CFG)
