"""Trepak (Russischer Tanz), Ausschnitt (Blatt 7): maschinell aus der gesetzten Suite (IMSLP #263374, S. 53–58), siehe auto.py.
Aufruf: python3 -I abschrift/trepak.py [von bis]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import auto

CFG = {
    'id': 'trepak', 'titel': 'Trepak', 'komponist': 'Peter Tschaikowski',
    'werk': 'Der Nussknacker op. 71, Nr. 12d (Divertissement: Trépak, danse russe; Suite op. 71a, Nr. 2c)',
    'tonart': 'G-Dur', 'takt': '2/4', 'viertel_je_takt': 2,
    'tempo': {'bezeichnung': 'Tempo di trepak, molto vivace', 'einheit': 'viertel', 'wert': 152,
              'quelle': 'Partitur ohne Metronomzahl; ♩ = 152 gewählt (übliche Aufnahmen gut eine Minute für 85 Takte)', 'render': 152},
    'quelle': {'abgleich': {'datei': 'IMSLP #263374 (Suite op. 71a, gesetzt von Daniel Rosen mit LilyPond 2.19.33, 2016; CC BY-NC-SA 4.0)',
                            'seiten': '53–58', 'verfahren': 'maschinell: klang/abschrift/auto.py (pdfnoten.py, rhythmus.py)'},
               'abschrift': 'klang/abschrift/trepak.py (16.12.2026)'},
    'seiten': (53, 58), 'von': 1, 'bis': 48,
    'reihenfolge': ['Fl I', 'Fl II&III', 'Ob I&II', 'Eh', 'Kl I', 'Kl II', 'Bkl', 'Fg I&II', 'Hn I&II', 'Hn III&IV', 'Tp', 'Pos',
                    'Tuba', 'Pk', 'Tamb', 'Vl1', 'Vl2', 'Va', 'Vc', 'Kb'],
    'schluessel': {'Fg I&II': 'F', 'Tuba': 'F', 'Pk': 'F', 'Va': 'C', 'Vc': 'F', 'Kb': 'F', 'Vl1': 'G', 'Vl2': 'G'},
    'zeilen': {
        'Fl I': dict(stimme='Flöte 1', instrument='Flöte 1', rolle='gegenstimme'),
        'Fl II&III': dict(stimme='Flöten II und III', instrument='Flöten', rolle='begleitung'),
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
        'Tuba': dict(stimme='Tuba', instrument='Tuba', rolle='bass'),
        'Pk': dict(stimme='Pauke', instrument='Pauke', rolle='schlag'),
        'Tamb': dict(stimme='Tamburin', instrument='Tamburin', rolle='schlag', art='schlag'),
        'Vl1': dict(stimme='Violinen I', instrument='Violinen', rolle='melodie'),
        'Vl2': dict(stimme='Violinen II', instrument='Violinen II', rolle='begleitung'),
        'Va': dict(stimme='Bratschen', instrument='Bratschen (Sektion)', rolle='begleitung'),
        'Vc': dict(stimme='Celli', instrument='Celli (Sektion)', rolle='bass'),
        'Kb': dict(stimme='Kontrabässe', instrument='Kontrabässe', rolle='bass', transp=-12),
    },
    'unbekannt': '?',
    'auffuehrung': {'seed': 1892, 'melodie_je_stimme': True},
    'grund': 'Anfang (Blatt 7): Thema der Violinen, Tutti mit Tamburin und Pauke, Mittelteil, etwa 38 s',
    'form': [{'name': 'Thema', 'von': 1, 'bis': 8}, {'name': 'Thema wiederholt', 'von': 9, 'bis': 16},
             {'name': 'Tutti mit Tamburin', 'von': 17, 'bis': 32}, {'name': 'Mittelteil', 'von': 33, 'bis': 48}],
    'phrasen': [16.0, 32.0, 48.0, 64.0, 80.0, 96.0],
    'katalog': {'id': 'trepak', 'quelle': 'Vorschlag der Klangwerkstatt (16.12.2026), noch nicht in raeume.js',
                'noten': [['g5', 2], ['g5', 1], ['f#5', 1], ['g5', 2], ['g5', 2], ['e5', 2], ['d5', 2], ['c5', 2], ['e5', 2],
                          ['d5', 2], ['d5', 1], ['c#5', 1], ['d5', 2], ['d5', 2], ['b4', 2], ['a4', 2], ['g4', 2], ['b4', 1], ['d5', 1],
                          ['a4', 2], ['a4', 1], ['d5', 1], ['g4', 2], ['g4', 1], ['d5', 1], ['f#4', 2], ['f#4', 1], ['d5', 1],
                          ['a4', 2], ['a4', 1], ['d5', 1], ['b4', 2], ['b4', 1], ['d5', 1], ['g4', 2], ['g4', 1], ['d5', 1],
                          ['a4', 2], ['g4', 2], ['a4', 1], ['d5', 1], ['e5', 1], ['f#5', 1]],
                'viertel_je_einheit': 0.25, 'beginn': 0.0, 'oktave_klingend': 0,
                'hinweis': 'Takte 1–8 der Violinen I in doppelten Notenwerten (1 = Sechzehntel der Partitur), unverändert '
                           '(keine Vereinfachung nötig). Teilbar nach Takt 2, 4 und 6. Lage f#′–g″: Flöte und Glockenspiel '
                           'eine Oktave höher, Kontrabass zwei Oktaven tiefer.'},
}

if __name__ == '__main__':
    if len(sys.argv) > 2:
        CFG['von'], CFG['bis'] = int(sys.argv[1]), int(sys.argv[2])
    auto.fertig(CFG)
