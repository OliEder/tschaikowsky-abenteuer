"""Marsch (Nussknacker Nr. 2), Takte 1–16: Abschrift aller Stimmen (klingend).

Quellen: Partitur Jurgenson/Broude IMSLP03433, Seiten 48–49 (PDF-Seiten 1–2, Takte 1–8); Klavierauszug Tanejew
IMSLP30803, PDF-Seite 18 (Takte 1–16). Abgleich aller Takte 1–16 mit der gesetzten Suiten-Partitur (D. Rosen,
LilyPond, IMSLP #263374, CC BY-NC-SA 4.0; Seiten 22–25), Tonhöhen programmatisch ausgelesen (klang/pdfnoten.py,
klang/abgleich.py) und am Bild geprüft. Ballett und Suite stimmen in diesen Takten überein (Stichproben im Jurgenson-Scan).
Transpositionen: Klarinetten und Trompeten in A (klingen kleine Terz tiefer), Hörner in F (Quinte tiefer),
Kontrabässe eine Oktave tiefer als notiert.

Aufbau: A (1–4) Thema Klarinetten + Trompeten + Hörner, Antwort mit Fagott/Posaunen-Tupfern;
B (5–8) Violinen (Achtel + Sechzehntel, gebunden), Fagotte liegend, Celli/Bässe pizzicato chromatisch,
T. 8 Zählzeit 4: Tutti-Schlag D-Dur (Flöten mit Vorschlägen, Becken mit Paukenschlägel);
A (9–12) wie 1–4; B' (13–16) wie 5–8 eine Terz höher, crescendo, T. 16 Zählzeit 4 Schlag H-Dur.

Aufruf: python3 -I abschrift/marsch.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werkzeug import Stueck, ziel

S = Stueck({
    'format': 1, 'id': 'marsch', 'titel': 'Marsch', 'komponist': 'Peter Tschaikowski',
    'werk': 'Der Nussknacker op. 71, Nr. 2 (Marche)',
    'quelle': {
        'partitur': {'datei': 'IMSLP03433 (P. Jurgenson 1892, Nachdruck Broude Brothers B.B. 47)', 'seiten': '48–49 (PDF 1–2)', 'takte': '1–8'},
        'klavierauszug': {'datei': 'IMSLP30803 (S. Tanejew, Jurgenson)', 'seiten': 'PDF-Seite 18', 'takte': '1–16'},
        'abgleich': {'datei': 'IMSLP #263374 (Suite op. 71a, gesetzt von Daniel Rosen mit LilyPond 2.19.33, 2016; CC BY-NC-SA 4.0)',
                     'seiten': '22–25', 'takte': '1–16', 'verfahren': 'Tonhöhen je Takt und Stimme aus der PDF gelesen (pdfnoten.py), Rhythmus am Bild'},
        'abschrift': 'klang/abschrift/marsch.py (15.12.2026, nach Abgleich korrigiert)',
    },
    'tonart': 'G-Dur', 'takt': '4/4', 'viertel_je_takt': 4,
    'tempo': {'bezeichnung': 'Tempo di marcia viva', 'einheit': 'viertel', 'wert': 144,
              'quelle': 'Klavierauszug Tanejew (♩ = 144); Partitur ohne Metronomzahl', 'render': 126,
              'render_grund': 'etwas ruhiger als ♩ = 144, damit Takte 1–16 gut 30 s dauern und die Kinder mitkommen'},
    'taktzahl': 16, 'erster_takt': 1, 'letzter_takt': 16,
    'form': [{'name': 'A Thema (Bläser)', 'von': 1, 'bis': 4}, {'name': 'B Antwort (Violinen)', 'von': 5, 'bis': 8},
             {'name': 'A Thema', 'von': 9, 'bis': 12}, {'name': "B' Antwort, crescendo", 'von': 13, 'bis': 16}],
    'phrasen': [8.0, 16.0, 31.0, 40.0, 48.0, 63.0],
    'ausschnitte': [{'von': 1, 'bis': 16, 'grund': 'Thema und Antwort zweimal, endet mit dem Tutti-Schlag (Halbschluss)'}],
    'katalog': {'id': 'marsch', 'quelle': 'raeume.js KATALOG.melodien.marsch (Strang kern)',
                'noten': [['d5', 2], ['d5', 2], ['e5', 2], ['e5', 2], ['f#5', 2], ['d5', 2], ['e5', 4],
                          ['d5', 2], ['d5', 2], ['e5', 2], ['e5', 2], ['f#5', 2], ['d5', 2], ['e5', 4]],
                'viertel_je_einheit': 0.5, 'beginn': 0.0, 'oktave_klingend': 0,
                'hinweis': 'Takte 1–4 (Takt 3–4 = Takt 1–2). Die Achteltriole d-d-d auf Zählzeit 2 steht im Katalog als ein Viertel d '
                           '(in raeume.js „Sechzehnteltriole“ genannt; es ist eine Achteltriole); das e″ in Takt 4 (punktierte '
                           'Halbe ohne Sechzehntel, 1¾ Viertel) steht als Halbe.'},
    'unsicher': [
        {'von': 8, 'bis': 8, 'stimmen': ['Flöten'], 'grund': 'Vorschläge der Flöten (A–H–C–Cis) als 64tel unmittelbar vor dem Schlag gesetzt; genaue Dauer im Notenbild nicht angegeben'},
        {'von': 16, 'bis': 16, 'stimmen': ['Flöten'], 'grund': 'wie Takt 8 (Fis–G–A–B)'},
    ],
    'auffuehrung': {'seed': 1892, 'phrasierung': True, 'hall': {'art': 'bild', 'rt60': 1.5, 'trocken': 0.82, 'nass': 0.4},
                    'pegel': {'Klarinette 1': 1.0, 'Trompete 1': -1.0, 'Klarinette 2': -4.0, 'Trompete 2': -6.0,
                              'Horn 1': -7.0, 'Horn 2': -9.0, 'Horn 3': -9.0, 'Horn 4': -11.0, 'Klarinetten unten': -6.0, 'Violinen': 3.0, 'Fagotte': -6.0, 'Posaunen': -8.0,
                              'Celli pizz': -2.0, 'Kontrabässe pizz': -4.0, 'Tutti': -6.0, 'Becken': -10.0}},
})

KL1 = S.stimme('Klarinette 1', 'Klarinette 1', 'melodie')
TP1 = S.stimme('Trompete 1', 'Trompete 1', 'melodie')
KL2 = S.stimme('Klarinette 2', 'Klarinette 2', 'gegenstimme')
TP2 = S.stimme('Trompete 2', 'Trompete 2', 'gegenstimme')
HN1 = S.stimme('Horn 1', 'Horn 1', 'begleitung')
HN2 = S.stimme('Horn 2', 'Horn 2', 'begleitung')
HN3 = S.stimme('Horn 3', 'Horn 3', 'begleitung')
HN4 = S.stimme('Horn 4', 'Horn 4', 'begleitung')
KLU = S.stimme('Klarinetten unten', 'Klarinetten', 'gegenstimme')
FG = S.stimme('Fagotte', 'Fagotte', 'gegenstimme')
POS = S.stimme('Posaunen', 'Posaunen', 'bass')
VL = S.stimme('Violinen', 'Violinen', 'melodie')
VL2 = S.stimme('Violinen II', 'Violinen II', 'begleitung')
VC = S.stimme('Celli pizz', 'Celli pizz', 'bass')
KB = S.stimme('Kontrabässe pizz', 'Kontrabässe pizz', 'bass')
TU = S.stimme('Tutti', 'Flöten', 'begleitung')      # Flöten und Oboen im Schlag T. 8/16
BK = S.stimme('Becken', 'Becken', 'schlag')

T3 = (1.0, 1.0 + 1 / 3, 1.0 + 2 / 3)        # Achteltriole auf Zählzeit 2


def thema_takt1(t):
    for sid, ton, art in ((KL1, 'D5', ''), (TP1, 'D5', 'stacc'), (KL2, 'G4', ''), (TP2, 'G4', 'stacc'), (HN1, 'B4', ''), (HN3, 'B4', '')):
        S.n(sid, t, 0, 0.5, ton, 'p', art)
        for p in T3:
            S.n(sid, t, p, 1 / 3, ton, 'p', art)
    for sid, ton, art in ((KL1, 'E5', ''), (TP1, 'E5', 'stacc'), (KL2, 'G4', ''), (TP2, 'G4', 'stacc'), (HN1, 'B4', ''), (HN2, 'E4', ''),
                          (HN3, 'B4', ''), (HN4, 'E4', '')):
        S.n(sid, t, 2, 0.5, ton, 'p', art)
        S.n(sid, t, 3, 0.5, ton, 'p', art)


def thema_takt2(t, schluss=2.0):
    for sid, tone, art in ((KL1, ('F#5', 'D5', 'E5'), ''), (TP1, ('F#5', 'D5', 'E5'), 'stacc'),
                           (KL2, ('F#4', 'G4', 'G4'), ''), (TP2, ('F#4', 'G4', 'G4'), 'stacc'), (HN1, ('B4', 'B4', 'B4'), ''),
                           (HN3, ('B4', 'B4', 'B4'), '')):
        S.n(sid, t, 0, 0.5, tone[0], 'p', art)
        S.n(sid, t, 1, 0.5, tone[1], 'p', art)
        S.n(sid, t, 2, schluss, tone[2], 'mf', '' if art == 'stacc' else 'akz')
    for h in (HN2, HN4):
        S.n(h, t, 0, 0.5, 'D4', 'p')
        S.n(h, t, 2, schluss, 'E4', 'mf')
    S.n(FG, t, 0, 0.5, 'B3', 'p', rolle='bass')
    S.n(POS, t, 0, 0.5, 'B3', 'p')                     # Posaunen unisono h (Partitur S. 22)


def zeile(t, noten, dyn):
    """Violinen: je Zählzeit Achtel + Sechzehntelpause + Sechzehntel (an die nächste Note gebunden)."""
    for i, ton in enumerate(noten):
        z, sechzehntel = divmod(i, 2)
        for v in (VL, VL2):                    # 1. und 2. Violinen unisono (Suite S. 23, 24, 25)
            if sechzehntel == 0:               # kurz gestrichen (Spiccato-Samples), wie ein Marsch
                S.n(v, t, z, 0.5, ton, dyn, 'spic')
            else:
                S.n(v, t, z + 0.75, 0.25, ton, dyn, 'spic')


def bass(t, toene, dyn='p'):
    for i, (vc, kb) in enumerate(toene):
        if vc:
            S.n(VC, t, 0.5 * i, 0.5, vc, dyn)
            S.n(KB, t, 0.5 * i, 0.5, kb, dyn)


def oktaven(liste):
    from werkzeug import m
    return [(x, m(x) - 12) for x in liste]


def schlag(t, floete, lauf, ob, kl, tp, hn, dyn='f'):
    """Schlag auf Zählzeit 4 (Achtel) mit Becken; Flöten (unisono) mit Vorschlägen kurz davor (Suite S. 23, 25)."""
    for i, ton in enumerate(lauf):
        S.n(TU, t, 3 - 0.0625 * (len(lauf) - i), 0.0625, ton, 'mf', 'stacc')
        S.stimmen[TU]['ereignisse'][-1]['vorschlag'] = True     # Vorschlag (Notentext Format 2; klingt als 64tel vor dem Schlag)
    S.n(TU, t, 3, 0.5, floete, dyn, 'akz')
    for ton in ob:
        S.n(TU, t, 3, 0.5, ton, dyn, 'akz', instrument='Oboen')
    for sid, ton in zip((KL1, KL2), kl):
        S.n(sid, t, 3, 0.5, ton, dyn, 'akz', rolle='begleitung')
    for sid, ton in zip((TP1, TP2), tp):
        S.n(sid, t, 3, 0.5, ton, dyn, 'stacc', rolle='begleitung')
    for sid, ton in hn:
        S.n(sid, t, 3, 0.5, ton, dyn, 'akz')
    S.n(BK, t, 3, 0.5, 60, dyn, 'schlag')


# ---------------------------------------------------------------- A (1–4)
thema_takt1(1)
thema_takt2(2)
thema_takt1(3)
thema_takt2(4, schluss=1.75)
S.n(VL, 4, 3.75, 0.25, 'E4', 'p', 'spic')                    # Auftakt der Violinen
S.n(VL2, 4, 3.75, 0.25, 'E4', 'p', 'spic')

# ---------------------------------------------------------------- B (5–8)
zeile(5, ['C5', 'D5', 'C5', 'B4', 'A4', 'G4', 'F#4', 'D4'], 'p')
zeile(6, ['B4', 'C5', 'B4', 'A4', 'G4', 'F#4', 'E4', 'G4'], 'p')
zeile(7, ['F#4', 'E4', 'D#4', 'A4', 'G4', 'F#4', 'E4', 'B4'], 'mp')
zeile(8, ['C5', 'B4', 'A4', 'G4'], 'mf')
S.n(VL, 8, 2, 0.5, 'D5', 'mf', 'spic'); S.n(VL2, 8, 2, 0.5, 'D5', 'mf', 'spic')
S.n(FG, 5, 0, 3, 'E4', 'pp', 'leg'); S.n(FG, 5, 3, 0.5, 'A3', 'pp')
S.n(FG, 6, 0, 3, 'D4', 'pp', 'leg'); S.n(FG, 6, 3, 0.5, 'G3', 'pp')
S.n(FG, 7, 0, 1, 'C4', 'p', 'leg'); S.n(FG, 7, 1, 0.5, 'F#3', 'p'); S.n(FG, 7, 2, 1, 'B3', 'mp', 'leg'); S.n(FG, 7, 3, 0.5, 'B3', 'mp')
S.n(FG, 8, 0, 2, 'E4', 'mf', 'leg'); S.n(FG, 8, 2, 0.5, 'F#4', 'mf')
bass(5, oktaven(['A2', 'G#2', 'A2', 'B2', 'C3', 'C#3', 'D3', 'F#2']))
bass(6, oktaven(['G2', 'F#2', 'G2', 'A2', 'A#2', 'B2', 'C3', 'E2']))
bass(7, oktaven(['A2', 'A#2', 'B2', 'C3', 'C#3', 'D#3', 'E3', 'G3']), 'mp')
bass(8, oktaven(['A3', 'B3', 'C4', 'C#4', 'D4']), 'mf')
S.n(HN3, 8, 0, 2.5, 'A4', 'mp', 'leg'); S.n(HN4, 8, 0, 2.5, 'A3', 'mp', 'leg')       # Hörner III/IV liegend (S. 23)
schlag(8, 'D6', ['A5', 'B5', 'C6', 'C#6'], ['A5', 'F#5'], ['A5', 'F#5'], ['D5', 'F#4'], [(HN3, 'A4'), (HN4, 'D4')])

# ---------------------------------------------------------------- A (9–12)
for von, nach in ((1, 9), (2, 10), (3, 11), (4, 12)):
    S.kopie(von, nach, stimmen=[KL1, TP1, KL2, TP2, HN1, HN2, HN3, HN4, FG, POS, VL, VL2])

# ---------------------------------------------------------------- B' (13–16)
zeile(13, ['C5', 'D5', 'C5', 'B4', 'A4', 'G4', 'F#4', 'A4'], 'p')
zeile(14, ['D5', 'E5', 'D5', 'C5', 'B4', 'A4', 'G4', 'B4'], 'mp')
zeile(15, ['E5', 'D5', 'C5', 'E5', 'F#5', 'E5', 'D5', 'F#5'], 'mf')
zeile(16, ['G5', 'F#5', 'E5', 'F#5'], 'f')
S.n(VL, 16, 2, 0.5, 'D#5', 'f', 'spic'); S.n(VL2, 16, 2, 0.5, 'D#5', 'f', 'spic')
# Liegestimme 13–16: Klarinetten I/II unisono (nicht Fagotte; Suite S. 24–25)
S.n(KLU, 13, 0, 3, 'E4', 'pp', 'leg'); S.n(KLU, 13, 3, 0.5, 'A3', 'pp')
S.n(KLU, 14, 0, 3, 'F#4', 'p', 'leg'); S.n(KLU, 14, 3, 0.5, 'B3', 'p')
S.n(KLU, 15, 0, 1, 'G4', 'mp', 'leg'); S.n(KLU, 15, 1, 2, 'A4', 'mp', 'leg'); S.n(KLU, 15, 3, 1, 'B4', 'mf', 'leg')
S.n(KLU, 16, 0, 1, 'B4', 'mf', 'leg'); S.n(KLU, 16, 1, 1, 'C#5', 'mf'); S.n(KLU, 16, 2, 0.5, 'F#4', 'f')
bass(13, oktaven(['A2', 'G#2', 'A2', 'B2', 'C3', 'C#3', 'D3', 'C3']))
bass(14, oktaven(['B2', 'A#2', 'B2', 'C3', 'D3', 'D#3', 'E3', 'D3']), 'mp')
bass(15, oktaven(['C3', 'B2', 'A2', 'C3', 'D3', 'C3', 'B2', 'D3']), 'mf')
bass(16, oktaven(['E3', 'G3', 'A3', 'A#3', 'B3']), 'f')
S.n(VC, 16, 3, 0.5, 'B3', 'f'); S.n(KB, 16, 3, 0.5, 'B2', 'f')
schlag(16, 'B5', ['F#5', 'G5', 'A5', 'A#5'], ['F#5', 'D#5'], ['F#5', 'D#5'], ['B4', 'D#4'],
       [(HN1, 'F#4'), (HN2, 'B3'), (HN3, 'F#4'), (HN4, 'B3')])

S.schreibe(ziel('marsch'))
