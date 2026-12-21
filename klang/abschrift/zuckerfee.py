"""Tanz der Zuckerfee (Nussknacker Nr. 14, Var. II: Danse de la Fée-Dragée), Takte 1–16 (Abschrift aller Stimmen, klingend).

Quellen: Partitur Jurgenson/Broude IMSLP03572, Seiten 451–452 (PDF-Seiten 34–35); Klavierauszug Tanejew IMSLP30803,
PDF-Seite 154 (Takte 1–16). Celesta klingt eine Oktave höher als notiert, Bassklarinette in B eine große None tiefer,
Kontrabässe eine Oktave tiefer. Streicher solo (4 Soli) pizzicato.

Aufbau: 1–4 Pizzicato-Einleitung (e-Moll und verminderte Klänge über E), 5–8 Celesta-Thema (g e g fis | dis e d d d |
cis cis cis c c c | h e c e h), Lauf der Bassklarinette in T. 8, 9–12 Fortsetzung (Bass Ais–A–G–Fis, crescendo zum
H-Dur-Halbschluss), 13–16 Thema wie 5–8.

Aufruf: python3 -I abschrift/zuckerfee.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werkzeug import Stueck, ziel

S = Stueck({
    'format': 1, 'id': 'zuckerfee', 'titel': 'Tanz der Zuckerfee', 'komponist': 'Peter Tschaikowski',
    'werk': 'Der Nussknacker op. 71, Nr. 14 (Pas de deux, Var. II: Danse de la Fée-Dragée)',
    'quelle': {
        'partitur': {'datei': 'IMSLP03572 (P. Jurgenson 1892, Nachdruck Broude Brothers B.B. 47)', 'seiten': '451–452 (PDF 34–35)', 'takte': '1–16'},
        'klavierauszug': {'datei': 'IMSLP30803 (S. Tanejew, Jurgenson)', 'seiten': 'PDF-Seite 154', 'takte': '1–16'},
        'abgleich': {'datei': 'IMSLP #263374 (Suite op. 71a, gesetzt von Daniel Rosen mit LilyPond 2.19.33, 2016; CC BY-NC-SA 4.0)',
                     'seiten': '46–48', 'takte': '1–16', 'verfahren': 'Tonhöhen je Takt und Stimme aus der PDF gelesen (pdfnoten.py, abgleich.py), Rhythmus am Bild'},
        'abschrift': 'klang/abschrift/zuckerfee.py (15.12.2026, nach Abgleich korrigiert)',
    },
    'tonart': 'e-Moll', 'takt': '2/4', 'viertel_je_takt': 2,
    'tempo': {'bezeichnung': 'Andante ma non troppo', 'einheit': 'viertel', 'wert': 80,
              'quelle': 'Klavierauszug Tanejew (♩ = 80); Partitur: Andante non troppo', 'render': 64,
              'render_grund': 'wie die bisherige Klangprobe und die Aufnahme (♩ ≈ 65); Takte 1–16 dauern so gut 30 s'},
    'taktzahl': 16, 'erster_takt': 1, 'letzter_takt': 16,
    'form': [{'name': 'Einleitung (Pizzicato)', 'von': 1, 'bis': 4}, {'name': 'Thema Celesta', 'von': 5, 'bis': 8},
             {'name': 'Fortsetzung bis zum Halbschluss', 'von': 9, 'bis': 12}, {'name': 'Thema Celesta', 'von': 13, 'bis': 16}],
    'phrasen': [11.0, 15.0, 22.5, 24.0, 27.0, 31.0],
    'ausschnitte': [{'von': 1, 'bis': 16, 'grund': 'Einleitung, Thema, Fortsetzung, Thema'}],
    'katalog': {'id': 'zuckerfee', 'quelle': 'raeume.js KATALOG.melodien.zuckerfee (Strang kern)',
                'noten': [['g5', 1], ['e5', 1], ['g5', 2], ['f#5', 2], ['d#5', 2], ['e5', 2], ['d5', 6]],
                'viertel_je_einheit': 0.25, 'beginn': 8.5, 'oktave_klingend': 12,
                'hinweis': 'Celesta klingt eine Oktave über dem Katalog (g6 …); Katalog in doppelten Notenwerten, die Achtelpause von Takt 5 fehlt dort.'},
    'unsicher': [],      # nach dem Abgleich: 100/101 gleich; T. 16 der Streicher auf S. 48 nicht maschinell lesbar, am Bild gleich T. 8
    'auffuehrung': {'seed': 1892,
                    'pegel': {'Celesta': 4.0, 'Celesta tief': -5.0, 'Violinen pizz': -7.0, 'Violinen II pizz': -8.0,
                              'Bratschen pizz': -8.0, 'Celli pizz': -4.0, 'Kontrabässe pizz': -6.0, 'Bassklarinette': -4.0},
                    'hall': {'rt60': 1.7, 'trocken': 0.88, 'nass': 0.32}},
})

CEL = S.stimme('Celesta', 'Celesta', 'melodie')
CT = S.stimme('Celesta tief', 'Celesta tief', 'gegenstimme')
V1 = S.stimme('Violinen pizz', 'Violinen pizz', 'begleitung')
V2 = S.stimme('Violinen II pizz', 'Violinen II pizz', 'begleitung')
VA = S.stimme('Bratschen pizz', 'Bratschen pizz', 'begleitung')
VC = S.stimme('Celli pizz', 'Celli pizz', 'bass')
KB = S.stimme('Kontrabässe pizz', 'Kontrabässe pizz', 'bass')
BK = S.stimme('Bassklarinette', 'Bassklarinette', 'bass')

EM, D7, ADIM, DDIM, E7 = ('E4', 'B3', 'G3'), ('F#4', 'C4', 'A3'), ('G4', 'C#4', 'A#3'), ('D#4', 'C4', 'A3'), ('G#4', 'D4', 'B3')


def nach(t, pos, akk, dyn='pp'):
    for sid, ton in zip((V1, V2, VA), akk):
        S.n(sid, t, pos, 0.5, ton, dyn)


def schlaege(t, vc, kb, dyn='pp', pos=(0, 1)):
    for p in pos:
        S.n(VC, t, p, 0.5, vc, dyn); S.n(KB, t, p, 0.5, kb, dyn)


def mel(t, noten, dyn='mf'):
    for pos, d, ton, tief in noten:
        S.n(CEL, t, pos, d, ton, dyn)
        for x in (tief if isinstance(tief, tuple) else (tief,) if tief else ()):
            S.n(CT, t, pos, d, x, dyn)


# ---------------------------------------------------------------- Einleitung 1–4, Thema 5–8
for t, (a, b) in {1: (EM, D7), 2: (ADIM, DDIM), 3: (EM, D7), 4: (ADIM, DDIM), 5: (EM, D7), 6: (ADIM, E7),
                  7: (('A#4', 'E4', 'C#4'), ('C5', 'F#4', 'D#4'))}.items():
    schlaege(t, 'E3', 'E2')
    nach(t, 0.5, a); nach(t, 1.5, b)
# Celesta nach der gesetzten Suite (S. 46–48): rechte Hand Melodie + Terz/Sexte, linke Hand Akkorde (klingend notiert;
# Melodie G6 wie in der Aufnahme gemessen). Je Einsatz: (Position, Dauer, Melodieton, übrige Töne beider Hände)
CELESTA = {
    5: [(0.5, 0.25, 'G6', ('B5', 'E5')), (0.75, 0.25, 'E6', ('B4', 'G5')), (1.0, 0.5, 'G6', ('B5', 'E5')), (1.5, 0.5, 'F#6', ('A5', 'C5', 'E5'))],
    6: [(0, 0.5, 'D#6', ('F#5', 'A4', 'C5')), (0.5, 0.5, 'E6', ('G5', 'A#4', 'C#5')), (1.0, 0.25, 'D6', ('G#5', 'B4', 'F5')),
        (1.25, 0.25, 'D6', ('G#5', 'B4', 'F5')), (1.5, 0.5, 'D6', ('G#5', 'B4', 'F5'))],
    7: [(0, 0.25, 'C#6', ('G5', 'A#4', 'E5')), (0.25, 0.25, 'C#6', ('G5', 'A#4', 'E5')), (0.5, 0.5, 'C#6', ('G5', 'A#4', 'E5')),
        (1.0, 0.25, 'C6', ('F#5', 'A4', 'D#5')), (1.25, 0.25, 'C6', ('F#5', 'A4', 'D#5')), (1.5, 0.5, 'C6', ('F#5', 'A4', 'D#5'))],
    8: [(0, 0.25, 'B5', ('E5', 'G4')), (0.25, 0.25, 'E6', ('G5', 'B4')), (0.5, 0.25, 'C6', ('A4', 'E5')), (0.75, 0.25, 'E6', ('F#5', 'C5')),
        (1.0, 0.5, 'B5', ('E5', 'G4'))],
    9: [(0.5, 0.25, 'G5', ('C5', 'E4')), (0.75, 0.25, 'E5', ('G4',)), (1.0, 0.5, 'G5', ('C5', 'E4')), (1.5, 0.5, 'F#5', ('C5', 'D#4'))],
    10: [(0, 0.5, 'C6', ('D#5', 'F#5', 'A4')), (0.5, 0.5, 'B5', ('E5', 'G5', 'G4')), (1.0, 0.25, 'G6', ('C#6', 'A#5', 'E5')),
         (1.25, 0.25, 'G6', ('C#6', 'A#5', 'E5')), (1.5, 0.5, 'G6', ('C#6', 'A#5', 'E5'))],
    11: [(0, 0.25, 'F#6', ('D6', 'B5', 'G#5', 'D5', 'F#5')), (0.25, 0.25, 'F#6', ('D6', 'B5', 'G#5', 'D5', 'F#5')),
         (0.5, 0.5, 'F#6', ('D6', 'B5', 'G#5', 'D5', 'F#5')), (1.0, 0.25, 'E6', ('A#5', 'C#5', 'F#5')),
         (1.25, 0.25, 'E6', ('A#5', 'C#5', 'F#5')), (1.5, 0.5, 'E6', ('A#5', 'C#5', 'F#5'))],
    12: [(0, 0.25, 'D#6', ('B5', 'B4', 'F#5')), (0.25, 0.25, 'F#6', ('D#5',)), (0.5, 0.25, 'E6', ('A#5', 'F#5')),
         (0.75, 0.25, 'F#6', ('F#4',)), (1.0, 0.5, 'D#6', ('B5', 'B4', 'F#5'))],
}
DYN_C = {5: 'mf', 6: 'mf', 7: 'mf', 8: 'mf', 9: 'mp', 10: 'f', 11: 'f', 12: 'mf'}
for t, ev in CELESTA.items():
    mel(t, ev, DYN_C[t])
# Streicher T. 8 (Suite S. 47): Achtel, Celli in der Höhe (e′), Bässe e
for p in (0, 0.5, 1.0):
    pass
for p, (v1, v2, va) in ((0, ('B4', 'G4', 'B3')), (0.5, ('C5', 'F#4', 'A3')), (1.0, ('B4', 'G4', 'B3'))):
    for sid, ton in zip((V1, V2, VA), (v1, v2, va)):
        S.n(sid, 8, p, 0.5, ton, 'p')
    S.n(VC, 8, p, 0.5, 'E4', 'p'); S.n(KB, 8, p, 0.5, 'E3', 'p')
for i, ton in enumerate(('E3', 'D3', 'C3', 'B2')):
    S.n(BK, 8, 1.5 + 0.125 * i, 0.125, ton, 'mf', 'leg')

# ---------------------------------------------------------------- Fortsetzung 9–12
S.n(VC, 9, 0, 0.5, 'A#2', 'p'); S.n(KB, 9, 0, 0.5, 'A#1', 'p'); S.n(VC, 9, 1, 0.5, 'A2', 'p'); S.n(KB, 9, 1, 0.5, 'A1', 'p')
S.n(BK, 9, 0, 1, 'A#2', 'mf', 'akz'); S.n(BK, 9, 1, 1, 'A2', 'p', 'leg')
nach(9, 0.5, ('C4', 'G3', 'E3'), 'p'); nach(9, 1.5, ('D#4', 'C4', 'F#3'), 'p')
S.n(VC, 10, 0, 0.5, 'G2', 'mp'); S.n(KB, 10, 0, 0.5, 'G1', 'mp'); S.n(VC, 10, 1, 0.5, 'F#2', 'mp'); S.n(KB, 10, 1, 0.5, 'F#1', 'mp')
S.n(BK, 10, 0, 1, 'G2', 'mp', 'leg'); S.n(BK, 10, 1, 3, 'F#2', 'mp', 'leg')
nach(10, 0.5, ('E4', 'B3', 'E3'), 'mp'); S.n(V1, 10, 0.5, 0.5, 'G3', 'mp'); nach(10, 1.5, ('E4', 'A#3', 'F#3'), 'mf'); S.n(V1, 10, 1.5, 0.5, 'C#4', 'mf')
S.n(VC, 11, 0, 0.5, 'F#3', 'f'); S.n(KB, 11, 0, 0.5, 'F#2', 'f'); S.n(VC, 11, 1, 0.5, 'F#2', 'f'); S.n(KB, 11, 1, 0.5, 'F#1', 'f')
nach(11, 0.5, ('D4', 'F#4', 'G#3'), 'mf'); S.n(V1, 11, 0.5, 0.5, 'B3', 'mf'); nach(11, 1.5, ('E4', 'F#4', 'F#3'), 'mf'); S.n(V1, 11, 1.5, 0.5, 'C#4', 'mf'); S.n(V2, 11, 1.5, 0.5, 'A#3', 'mf')
for p, (vc, kb) in ((0, ('B2', 'B1')), (0.25, ('C3', 'C2')), (0.5, ('B2', 'B1'))):
    d = 0.25 if p < 0.5 else 0.5
    S.n(VC, 12, p, d, vc, 'mf'); S.n(KB, 12, p, d, kb, 'mf')
    for sid, ton in zip((V1, V2, VA), (('D#4', 'E4', 'D#4')[int(p * 4) if p < 0.5 else 2], 'F#4', 'F#3')):
        S.n(sid, 12, p, d, ton, 'mf')
    S.n(V2, 12, p, d, ('B3', 'A#3', 'B3')[int(p * 4) if p < 0.5 else 2], 'mf')
for i, ton in enumerate(('B2', 'A2', 'G2', 'F#2')):
    S.n(BK, 12, 1.5 + 0.125 * i, 0.125, ton, 'p', 'leg')

# ---------------------------------------------------------------- Thema 13–16
for von, nach_t in ((5, 13), (6, 14), (7, 15), (8, 16)):
    S.kopie(von, nach_t, stimmen=[CEL, CT, V1, V2, VA, VC, KB])
S.n(BK, 13, 0, 6.5, 'E2', 'pp', 'leg')            # liegt bis in Takt 16 (Achtel), kein Lauf in T. 16 (Suite S. 48)

S.schreibe(ziel('zuckerfee'))
