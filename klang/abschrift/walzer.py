"""Blumenwalzer (Nussknacker Nr. 13 Valse des fleurs), Takte 34–60: Walzerthema der Hörner mit Begleitung,
Antwort der Klarinette, Thema wiederholt (Abschrift aller Stimmen, klingend).

Quellen: Partitur Jurgenson/Broude IMSLP03571, Seiten 387–388 (PDF-Seiten 3–4); Takt 34 = „a tempo“ nach der
Harfenkadenz (Taktzählung aus der Partitur, Bleistiftzahlen im Scan bestätigen 26/33); Gegenprobe Klavierauszug
Tanejew IMSLP30803, PDF-Seiten 135–136. Hörner in F (klingen Quinte tiefer), Klarinetten in A (kleine Terz tiefer),
Kontrabässe eine Oktave tiefer als notiert.

Aufbau: 34–37 Begleitung allein (pp: Bässe pizz. D, Celli D und D/A, Bratschen Fis), 38–44 Hornthema
(A D Fis | G… | Fis), 39 und 43 verminderter Klang über D (Celli B, Bratschen E/G), 45–53 Antwort der Klarinette
über chromatisch fallendem Bass D–Cis–C–H–G–E–H–B–A, 54–60 Hornthema wie 38–44.

Aufruf: python3 -I abschrift/walzer.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werkzeug import Stueck, ziel

S = Stueck({
    'format': 1, 'id': 'walzer', 'titel': 'Blumenwalzer', 'komponist': 'Peter Tschaikowski',
    'werk': 'Der Nussknacker op. 71, Nr. 13 (Valse des fleurs)',
    'quelle': {
        'partitur': {'datei': 'IMSLP03571 (P. Jurgenson 1892, Nachdruck Broude Brothers B.B. 47)', 'seiten': '387–388 (PDF 3–4)', 'takte': '34–60'},
        'klavierauszug': {'datei': 'IMSLP30803 (S. Tanejew, Jurgenson)', 'seiten': 'PDF-Seiten 135–136'},
        'abgleich': {'datei': 'IMSLP #263374 (Suite op. 71a, gesetzt von Daniel Rosen mit LilyPond 2.19.33, 2016; CC BY-NC-SA 4.0)',
                     'seiten': '85–88', 'takte': '34–60', 'verfahren': 'Tonhöhen je Takt und Stimme aus der PDF gelesen (pdfnoten.py, abgleich.py), Rhythmus am Bild'},
        'abschrift': 'klang/abschrift/walzer.py (15.12.2026, nach Abgleich korrigiert)',
    },
    'tonart': 'D-Dur', 'takt': '3/4', 'viertel_je_takt': 3,
    'tempo': {'bezeichnung': 'Tempo di Valse', 'einheit': 'viertel', 'wert': 160,
              'quelle': 'keine Metronomzahl in Partitur und Klavierauszug; ♩ = 160 (punktierte Halbe ≈ 53) gewählt', 'render': 160},
    'taktzahl': 27, 'erster_takt': 34, 'letzter_takt': 60,
    'form': [{'name': 'Begleitung allein', 'von': 34, 'bis': 37}, {'name': 'Hornthema', 'von': 38, 'bis': 44},
             {'name': 'Antwort Klarinette', 'von': 45, 'bis': 53}, {'name': 'Hornthema (Wiederholung, Buchstabe A)', 'von': 54, 'bis': 60}],
    'phrasen': [123.0, 132.0, 137.5, 143.5, 159.5, 171.0, 180.0],
    'ausschnitte': [{'von': 34, 'bis': 60, 'grund': 'Hornthema nach 4 Takten Begleitung (statt Einleitung), Antwort, Thema wiederholt'}],
    'katalog': {'id': 'walzer', 'quelle': 'raeume.js KATALOG.melodien.walzer (Strang kern)',
                'noten': [['a4', 2], ['d5', 2], ['f#5', 2], ['g5', 6], ['f#5', 6]],
                'viertel_je_einheit': 0.5, 'beginn': 111.0, 'oktave_klingend': -12,
                'hinweis': 'Hörner klingen eine Oktave unter dem Katalog (a3 d4 fis4 | g4 | fis4); das Sechzehntel fis vor Takt 40 ist im Katalog auf die Eins gelegt.'},
    'unsicher': [],      # nach dem Abgleich mit der gesetzten Suite (128/130 Takt-Stimmgruppen gleich, Rest Lesefehler an Haltebögen)
    'auffuehrung': {'seed': 1892, 'phrasierung': True, 'hall': {'art': 'bild', 'rt60': 1.7, 'trocken': 0.8, 'nass': 0.42},
                    'pegel': {'Horn 1': 3.0, 'Horn 2': -5.0, 'Horn 3': -8.0, 'Klarinette 1': 3.0, 'Klarinette 2': -6.0,
                              'Violinen': -8.0, 'Violinen II': -9.0, 'Bratschen': -9.0, 'Celli': -7.0, 'Kontrabässe pizz': -3.0}},
})

HN1 = S.stimme('Horn 1', 'Horn 1', 'melodie')
HN2 = S.stimme('Horn 2', 'Horn 2', 'gegenstimme')
HN3 = S.stimme('Horn 3', 'Horn 3', 'begleitung')
HN4 = S.stimme('Horn 4', 'Horn 4', 'begleitung')
KL1 = S.stimme('Klarinette 1', 'Klarinette 1', 'melodie')
KL2 = S.stimme('Klarinette 2', 'Klarinette 2', 'gegenstimme')
VL1 = S.stimme('Violinen', 'Violinen', 'begleitung')
VL2 = S.stimme('Violinen II', 'Violinen II', 'begleitung')
VA = S.stimme('Bratschen', 'Bratschen (Sektion)', 'begleitung')
VC = S.stimme('Celli', 'Celli (Sektion)', 'begleitung')
KB = S.stimme('Kontrabässe pizz', 'Kontrabässe pizz', 'bass')

VERM = {39, 43, 55, 59}


def begleitung(t, dyn='pp'):
    S.n(KB, t, 0, 1, 'D2', dyn)
    S.n(VC, t, 0, 1, 'D3', dyn, 'spic', rolle='bass')
    for z in (1, 2):                      # „Pa-pa“: kurz (Spiccato-Samples)
        if t in VERM:
            S.n(VC, t, z, 1, 'D3', dyn, 'spic'); S.n(VC, t, z, 1, 'Bb3', dyn, 'spic')
            S.n(VA, t, z, 1, 'E3', dyn, 'spic'); S.n(VA, t, z, 1, 'G3', dyn, 'spic')
        else:
            S.n(VC, t, z, 1, 'D3', dyn, 'spic'); S.n(VC, t, z, 1, 'A3', dyn, 'spic')
            S.n(VA, t, z, 1, 'F#3', dyn, 'spic')


def hornthema(t0):
    """Takte t0 … t0+6 (38–44 bzw. 54–60), Hörner I–IV nach der gesetzten Suite (S. 87–88)."""
    for i, (h1, h2, h3) in enumerate((('A3', 'D3', 'F#3'), ('D4', 'F#3', 'A3'), ('F#4', 'A3', 'D4'))):
        S.n(HN1, t0, i, 1, h1, 'p', 'leg'); S.n(HN2, t0, i, 1, h2, 'p', 'leg'); S.n(HN3, t0, i, 1, h3, 'p', 'leg')
    S.n(HN1, t0 + 1, 0, 2.75, 'G4', 'mp', 'akz'); S.n(HN1, t0 + 1, 2.75, 6.25, 'F#4', 'p', 'leg')
    S.n(HN2, t0 + 1, 0, 2.75, 'C#4', 'mp', 'akz'); S.n(HN2, t0 + 1, 2.75, 6.25, 'D4', 'p', 'leg')
    S.n(HN3, t0 + 1, 0, 2.75, 'E4', 'mp', 'akz'); S.n(HN3, t0 + 1, 2.75, 0.75, 'D4', 'p', 'leg')   # Hn. III: nur Achtel im 3. Takt
    S.n(HN4, t0 + 1, 0, 2.75, 'Bb3', 'mp', 'akz'); S.n(HN4, t0 + 1, 2.75, 6.25, 'A3', 'p', 'leg')
    for i, (h1, h2, h3) in enumerate((('A3', 'D3', 'F#3'), ('D4', 'F#3', 'A3'), ('F#4', 'A3', 'D4'))):
        S.n(HN1, t0 + 4, i, 1, h1, 'p', 'leg'); S.n(HN2, t0 + 4, i, 1, h2, 'p', 'leg'); S.n(HN3, t0 + 4, i, 1, h3, 'p', 'leg')
    S.n(HN1, t0 + 5, 0, 1, 'G4', 'mp', 'akz'); S.n(HN1, t0 + 5, 1, 1.5, 'F#4', 'p'); S.n(HN1, t0 + 5, 2.5, 0.5, 'E4', 'p')
    S.n(HN2, t0 + 5, 0, 1, 'C#4', 'mp', 'akz'); S.n(HN2, t0 + 5, 1, 1.5, 'Bb3', 'p'); S.n(HN2, t0 + 5, 2.5, 0.5, 'Bb3', 'p')
    S.n(HN3, t0 + 5, 0, 1, 'E4', 'mp', 'akz'); S.n(HN3, t0 + 5, 1, 1.5, 'C#4', 'p'); S.n(HN3, t0 + 5, 2.5, 0.5, 'C#4', 'p')
    S.n(HN4, t0 + 5, 0, 1, 'Bb3', 'mp', 'akz'); S.n(HN4, t0 + 5, 1, 1.5, 'G3', 'p'); S.n(HN4, t0 + 5, 2.5, 0.5, 'G3', 'p')
    S.n(HN1, t0 + 6, 0, 2, 'A4', 'mp', 'akz'); S.n(HN1, t0 + 6, 2, 1, 'D4', 'p')
    S.n(HN2, t0 + 6, 0, 2, 'A3', 'mp'); S.n(HN2, t0 + 6, 2, 1, 'A3', 'p')
    S.n(HN3, t0 + 6, 0, 2, 'D4', 'mp'); S.n(HN3, t0 + 6, 2, 1, 'D4', 'p')
    S.n(HN4, t0 + 6, 0, 2, 'F#3', 'mp'); S.n(HN4, t0 + 6, 2, 1, 'F#3', 'p')


for t in range(34, 45):
    begleitung(t)
hornthema(38)

# ---------------------------------------------------------------- Antwort der Klarinette 45–53
KLAR = {
    45: [(1, 'A3'), (1.5, 'B3'), (2, 'C#4'), (2.5, 'D4')],
    46: [(0, 'D#4'), (0.5, 'F#4'), (1, 'D#4'), (1.5, 'F#4'), (2, 'E4')],
    47: [(1, 'C4'), (1.5, 'D4'), (2, 'D#4'), (2.5, 'E4')],
    48: [(0, 'F#4'), (0.5, 'A4'), (1, 'F#4'), (1.5, 'A4'), (2, 'G4')],
    49: [(1, 'E4'), (1.5, 'F#4'), (2, 'G4'), (2.5, 'A4')],
    50: [(0, 'A#4'), (0.5, 'C#5'), (1, 'B4'), (1.5, 'A#4'), (2, 'B4'), (2.5, 'C#5')],
    51: [(0, 'E5'), (0.5, 'D5'), (1, 'C#5'), (1.5, 'D5'), (2, 'B4'), (2.5, 'G4')],
    53: [(0, 'E4'), (0.5, 'Eb4'), (1, 'D4'), (1.5, 'C#4'), (2, 'B3'), (2.5, 'Bb3')],
}
DYN_K = {45: 'p', 46: 'p', 47: 'p', 48: 'mp', 49: 'mp', 50: 'mf', 51: 'f', 53: 'mp'}
for t, noten in KLAR.items():
    for pos, ton in noten:
        S.n(KL1, t, pos, 0.5, ton, DYN_K[t], 'leg' if pos < 2.5 or t in (45, 47, 49, 50, 51, 53) else '')
S.n(KL1, 52, 0, 2, 'F#4', 'mf', 'akz'); S.n(KL1, 52, 2, 1, 'E4', 'mp', 'leg')
S.n(KL1, 54, 0, 0.5, 'A3', 'p')
S.n(KL2, 51, 1, 2, 'E3', 'mf', 'leg'); S.n(KL2, 52, 1, 2.5, 'E3', 'mp', 'leg')     # Kl. II tief (Suite S. 87)

# Kontrabässe 45–49 mit den Celli unisono, ab 50 wieder eine Oktave tiefer (Suite S. 87)
BASS = {45: ('D3', 'D3'), 46: ('C#3', 'C#3'), 47: ('C3', 'C3'), 48: ('B2', 'B2'), 49: ('G2', 'G2'), 50: ('E3', 'E2'),
        51: ('B2', 'B1'), 52: ('Bb2', 'Bb1')}
VL2T = {45: 'A3', 46: 'A3', 47: 'A#3', 48: 'B3', 49: 'B3', 50: 'B3', 51: 'G4', 52: 'G#4'}
VAT = {45: ['F#3'], 46: ['E3'], 47: ['E3', 'G3'], 48: ['E3', 'G3'], 49: ['E3', 'G3'], 50: ['G3', 'E4'], 51: ['G3', 'E4'], 52: ['G#3']}
DYN_B = {45: 'pp', 46: 'pp', 47: 'pp', 48: 'p', 49: 'p', 50: 'mp', 51: 'mp', 52: 'mp'}
for t in range(45, 53):
    vc, kb = BASS[t]
    S.n(VC, t, 0, 3, vc, DYN_B[t], 'leg', rolle='bass')
    S.n(KB, t, 0, 1, kb, DYN_B[t])
    for z in (1, 2):
        S.n(VL2, t, z, 1, VL2T[t], DYN_B[t], 'spic')
        for ton in VAT[t]:
            S.n(VA, t, z, 1, ton, DYN_B[t], 'spic')
S.n(VL1, 52, 1, 1, 'D4', 'mp', 'spic'); S.n(VL1, 52, 2, 1, 'D4', 'mp', 'spic')
for sid, ton in ((VL1, 'C#4'), (VL2, 'A4'), (VA, 'G3'), (VC, 'A2'), (KB, 'A1')):
    S.n(sid, 53, 0, 0.5, ton, 'pp', rolle='bass' if sid in (VC, KB) else None)

# ---------------------------------------------------------------- Wiederholung 54–60
for t in range(54, 61):
    begleitung(t)
hornthema(54)

S.schreibe(ziel('walzer'))
