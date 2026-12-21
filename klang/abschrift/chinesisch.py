"""Chinesischer Tanz (Le thé), Ausschnitt (Blatt 5): maschinell aus der gesetzten Suite (IMSLP #263374, S. 70–75), siehe auto.py.
Aufruf: python3 -I abschrift/chinesisch.py [von bis]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import auto

CFG = {
    'id': 'chinesisch', 'titel': 'Chinesischer Tanz', 'komponist': 'Peter Tschaikowski',
    'werk': 'Der Nussknacker op. 71, Nr. 12c (Divertissement: Le thé, Danse chinoise; Suite op. 71a, Nr. 2e)',
    'tonart': 'B-Dur', 'takt': '4/4', 'viertel_je_takt': 4,
    'tempo': {'bezeichnung': 'Allegro moderato', 'einheit': 'viertel', 'wert': 120,
              'quelle': 'Partitur ohne Metronomzahl; ♩ = 120 gewählt (übliche Aufnahmen gut eine Minute für 33 Takte)', 'render': 120},
    'quelle': {'abgleich': {'datei': 'IMSLP #263374 (Suite op. 71a, gesetzt von Daniel Rosen mit LilyPond 2.19.33, 2016; CC BY-NC-SA 4.0)',
                            'seiten': '70–75', 'verfahren': 'maschinell: klang/abschrift/auto.py (pdfnoten.py, rhythmus.py)'},
               'abschrift': 'klang/abschrift/chinesisch.py (16.12.2026)'},
    'seiten': (70, 75), 'von': 1, 'bis': 33,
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
    'grund': 'Anfang (Blatt 5): Fagott-Ostinato, Flötenmelodie zweimal, Flöte und Piccolo mit Läufen, etwa 32 s',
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

if __name__ == '__main__':
    if len(sys.argv) > 2:
        CFG['von'], CFG['bis'] = int(sys.argv[1]), int(sys.argv[2])
    auto.fertig(CFG)
