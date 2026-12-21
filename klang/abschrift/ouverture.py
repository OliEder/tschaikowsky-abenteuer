"""Ouverture miniature, Ausschnitt (Blatt 3, Akt 2): maschinell aus der gesetzten Suite (IMSLP #263374, S. 1–6),
siehe auto.py; Rhythmus und Tonhöhen aus den Vektoren, unsichere Takte in unsicher[].
Aufruf: python3 -I abschrift/ouverture.py [von bis]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import auto

STR = dict(art='')
CFG = {
    'id': 'ouverture', 'titel': 'Ouverture miniature', 'komponist': 'Peter Tschaikowski',
    'werk': 'Der Nussknacker op. 71, Ouverture (Suite op. 71a, Nr. 1: Ouverture miniature)',
    'tonart': 'B-Dur', 'takt': '2/4', 'viertel_je_takt': 2,
    'tempo': {'bezeichnung': 'Allegro giusto', 'einheit': 'viertel', 'wert': 116,
              'quelle': 'Partitur ohne Metronomzahl; ♩ = 116 gewählt (übliche Aufnahmen etwa 3:15–3:30 für 183 Takte)', 'render': 116},
    'quelle': {'abgleich': {'datei': 'IMSLP #263374 (Suite op. 71a, gesetzt von Daniel Rosen mit LilyPond 2.19.33, 2016; CC BY-NC-SA 4.0)',
                            'seiten': '1–6', 'verfahren': 'maschinell: klang/abschrift/auto.py (pdfnoten.py, rhythmus.py)'},
               'abschrift': 'klang/abschrift/ouverture.py (16.12.2026)'},
    'seiten': (1, 6), 'von': 1, 'bis': 40,
    'reihenfolge': ['Fl I', 'Fl II', 'Picc', 'Ob I', 'Ob II', 'Kl I', 'Kl II', 'Fg I', 'Fg II', 'Hn I', 'Hn II', 'Trgl',
                    'Vl1a', 'Vl1b', 'Vl2a', 'Vl2b', 'Vaa', 'Vab'],
    'schluessel': {'Fg I': 'F', 'Fg II': 'F', 'Vaa': 'C', 'Vab': 'C', 'Vl1a': 'G', 'Vl1b': 'G', 'Vl2a': 'G', 'Vl2b': 'G',
                   'Hn I': 'G', 'Hn II': 'G'},
    'zeilen': {
        'Fl I': dict(stimme='Flöte 1', instrument='Flöte 1', rolle='gegenstimme'),
        'Fl II': dict(stimme='Flöte 2', instrument='Flöte 2', rolle='begleitung'),
        'Picc': dict(stimme='Piccolo', instrument='Piccolo', rolle='gegenstimme', transp=12),
        'Ob I': dict(stimme='Oboe 1', instrument='Oboe', rolle='gegenstimme'),
        'Ob II': dict(stimme='Oboe 2', instrument='Oboe 2', rolle='begleitung'),
        'Kl I': dict(stimme='Klarinette 1', instrument='Klarinette 1', rolle='gegenstimme', transp=-2),
        'Kl II': dict(stimme='Klarinette 2', instrument='Klarinette 2', rolle='begleitung', transp=-2),
        'Fg I': dict(stimme='Fagott 1', instrument='Fagotte', rolle='bass'),
        'Fg II': dict(stimme='Fagott 2', instrument='Fagotte', rolle='bass'),
        'Hn I': dict(stimme='Horn 1', instrument='Horn 1', rolle='begleitung', transp=-7),
        'Hn II': dict(stimme='Horn 2', instrument='Horn 2', rolle='begleitung', transp=-7),
        'Trgl': dict(stimme='Triangel', instrument='Triangel', rolle='schlag', art='schlag'),
        'Vl1a': dict(stimme='Violinen I', instrument='Violinen', rolle='melodie'),
        'Vl1b': dict(stimme='Violinen I geteilt', instrument='Violinen', rolle='gegenstimme'),
        'Vl2a': dict(stimme='Violinen II', instrument='Violinen II', rolle='begleitung'),
        'Vl2b': dict(stimme='Violinen II geteilt', instrument='Violinen II', rolle='begleitung'),
        'Vaa': dict(stimme='Bratschen', instrument='Bratschen (Sektion)', rolle='bass'),
        'Vab': dict(stimme='Bratschen geteilt', instrument='Bratschen (Sektion)', rolle='bass'),
    },
    'unbekannt': '?',
    # Klarinette (T. 21–24) liegt eine Oktave unter dem Thema: in Celesta, Klavier, Spieluhr eigene Oktave je Stimme
    'auffuehrung': {'seed': 1892, 'melodie_je_stimme': True},
    # Die Melodie wandert: Violinen I (Thema), Flöte 1 (T. 17–20), Klarinette 1 (T. 21–24), Violinen I (T. 24–32)
    'rollen_takte': [('Violinen I', 17, 23, 'begleitung'), ('Flöte 1', 16, 20, 'melodie'), ('Klarinette 1', 20, 24, 'melodie')],
    'form': [{'name': 'Thema (Violinen)', 'von': 1, 'bis': 8}, {'name': 'Thema wiederholt', 'von': 9, 'bis': 16},
             {'name': 'Flöte, dann Klarinette', 'von': 17, 'bis': 24}, {'name': 'Steigerung bis zum Forte', 'von': 25, 'bis': 32}],
    'phrasen': [16.0, 32.0, 48.0, 64.0],
    'grund': 'Anfang mit dem Hauptthema (Blatt 3, Akt 2): Thema zweimal, Holzbläser, Steigerung bis zum Forte, etwa 33 s',
    'katalog': {'id': 'ouverture', 'quelle': 'Vorschlag der Klangwerkstatt (16.12.2026), noch nicht in raeume.js',
                'noten': [['bb4', 2], ['eb5', 2], ['c5', 1], ['g5', 1], ['f5', 1], ['bb4', 1], ['eb5', 1], ['d5', 1], ['c5', 1],
                          ['bb4', 1], ['d5', 2], ['c5', 2], ['bb4', 2], ['eb5', 2], ['c5', 1], ['g5', 1], ['f5', 1], ['bb5', 1],
                          ['g5', 1], ['f5', 1], ['eb5', 1], ['d5', 1], ['c5', 1], ['d5', 1], ['bb4', 2]],
                'viertel_je_einheit': 0.5, 'beginn': 0.0, 'oktave_klingend': 0,
                'hinweis': 'Takte 1–8 der Violinen I; Pausen dem vorigen Ton zugeschlagen, das Sechzehntel d″ vor Takt 2 und 6 '
                           'weggelassen. Lage: Flöte wie notiert (b′–b″), Glockenspiel eine Oktave höher, Kontrabass zwei Oktaven tiefer.'},
}

if __name__ == '__main__':
    if len(sys.argv) > 2:
        CFG['von'], CFG['bis'] = int(sys.argv[1]), int(sys.argv[2])
    auto.fertig(CFG)
