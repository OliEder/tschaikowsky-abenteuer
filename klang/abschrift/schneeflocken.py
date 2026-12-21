"""Schneeflockenwalzer (Nussknacker Nr. 9, Valse des flocons de neige): Stimmungsfassung.

**Bearbeitung nach dem Klavierauszug von S. I. Tanejew** (IMSLP30803, PDF-Seiten 76–81), keine Orchesterabschrift:
Die Orchesterpartitur des ganzen Balletts lag nicht vor (die gesetzte Suite op. 71a enthält den Walzer nicht). Aus dem
Klavierauszug stammen Melodie, Chorstimme, die Wirbelfigur über dem Chor und die Harmonien; die Verteilung auf Flöte,
Harfe, gezupfte Celli und eine gesummte Stimme ist eigene, schlichte Zutat (leise, ohne Schlagwerk).

Takte dieser Fassung (T) und Takte des Klavierauszugs (KA, gezählt ab Nr. 9, Takt 1; S. 76 = KA 1–20):
  T 1–8   = KA 37–44   (S. 77, System 3 Takt 6 bis System 5 Takt 1): leggiero-Thema, e-Moll, Flöte
  T 9–16  = KA 53–60   (S. 77 letzter Takt bis S. 78, System 2 Takt 2): dasselbe eine Oktave höher
  T 17–32 = KA 117–132 (S. 80, System 1 Takt 3 bis System 4 Takt 3): Chor (hier gesummt), G-Dur, Wirbelfigur der Flöte
  T 33–48 = KA 133–148 (S. 80 System 4 Takt 4 bis S. 81 System 3 Takt 4): Chor zum zweiten Mal, Begleitung in Achteln
Weggelassen: KA 1–36 (Einleitung), 45–52 (Thema zum zweiten Mal in der tiefen Lage), 61–116 (Mittelteil, Wiederkehr).

Gelesen mit abschrift/lupe.py (Linienhöhen eingezeichnet), jede Melodienote zweimal (Schlüssel, Vorzeichen, Taktsumme).
Unsicher (siehe unsicher[]): Mittelstimmen der Akkorde T 5–7 und 13–15, der Akkord auf der Drei in T 23 und 39, T 29/45.

Aufruf: python3 -I abschrift/schneeflocken.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werkzeug import Stueck, ziel

# Katalogmelodie (T 1–8 = KA 37–44) als Ereignisse mit Pausen, Dauer in Sechzehnteln ('p' = Pause)
KATALOG_EREIGNISSE = [
    [('g5', 2), ('g5', 1), ('e5', 1), ('g5', 2), ('p', 4), ('f#5', 1), ('c#5', 1)],
    [('f#5', 2), ('p', 4), ('e5', 1), ('c5', 1), ('e5', 2), ('p', 2)],
    [('p', 2), ('e5', 1), ('b4', 1), ('e5', 2), ('p', 4), ('c5', 1), ('a#4', 1)],
    [('c5', 2), ('p', 4), ('b4', 1), ('g4', 1), ('b4', 2), ('p', 2)],
    [('p', 2), ('g4', 1), ('e4', 1), ('g4', 2), ('p', 4), ('g4', 1), ('e4', 1)],
    [('g4', 2), ('p', 4), ('g4', 1), ('e4', 1), ('g4', 2), ('p', 2)],
    [('p', 2), ('g4', 1), ('e4', 1), ('g4', 2), ('p', 4), ('g4', 1), ('e4', 1)],
    [('b4', 10), ('p', 2)],
]
# Chorstimme (Oberstimme), zwei Perioden zu 16 Takten, Dauer in Vierteln ('p' = Pause)
CHOR = [
    [('b4', 3)], [('a4', 3)], [('g4', 2), ('a4', 1)], [('b4', 2.5), ('p', 0.5)],
    [('d5', 3)], [('e5', 3)], [('c5', 2), ('b4', 1)], [('a4', 2.5), ('p', 0.5)],
    [('b4', 3)], [('a4', 3)], [('g4', 2), ('a4', 1)], [('b4', 1.5), ('p', 0.5), ('d5', 1)],
    [('e5', 1), ('d5', 1), ('c5', 1)], [('b4', 3)], [('a4', 3)], [('b4', 2.5), ('p', 0.5)],
]
# Unterstimme des Chors (Terz darunter), nur für die Harfe in der zweiten Periode
CHOR_UNTEN = [
    ['g4'], ['f#4'], ['e4', 'f#4'], ['g4'], ['b4'], ['c5'], ['a4', 'g4'], ['f#4'],
    ['g4'], ['f#4'], ['e4', 'f#4'], ['g4', 'b4'], ['c5', 'b4', 'a4'], ['g4'], ['f#4'], ['g4'],
]


def katalog():
    flach = [e for takt in KATALOG_EREIGNISSE for e in takt]
    assert all(sum(d for _, d in t) == 12 for t in KATALOG_EREIGNISSE), 'Katalogtakt füllt den 3/4-Takt nicht'
    noten = []
    for ton, d in flach:                      # Pausen dem vorigen Ton zuschlagen (Einsatzabstände, wie die übrigen Kataloge)
        if ton == 'p':
            noten[-1][1] += d
        else:
            noten.append([ton, d])
    return {
        'id': 'schneeflocken', 'quelle': 'Vorschlag der Klangwerkstatt (16.12.2026): leggiero-Thema, Klavierauszug Tanejew S. 77, '
                                         'System 3 Takt 6 bis System 5 Takt 1 (KA 37–44), rechte Hand',
        'noten': noten, 'viertel_je_einheit': 0.25, 'beginn': 0.0, 'oktave_klingend': 0,
        'ereignisse': [[[ton, d] for ton, d in takt] for takt in KATALOG_EREIGNISSE],
        'hinweis': 'noten: Töne mit Einsatzabständen (Pausen dem vorigen Ton zugeschlagen), Einheit Sechzehntel; ereignisse: je '
                   'Takt Töne und Pausen („p“) mit ihren Notenwerten in Sechzehnteln. Der Ton b4 in Takt 8 ist eine Halbe, '
                   'an eine Achtel gebunden. Der allererste Ton (g5, Achtel) schließt im Klavierauszug den Lauf davor ab.'}


S = Stueck({
    'format': 1, 'id': 'schneeflocken', 'titel': 'Schneeflockenwalzer', 'komponist': 'Peter Tschaikowski',
    'werk': 'Der Nussknacker op. 71, Nr. 9 (Valse des flocons de neige), Bearbeitung nach dem Klavierauszug von S. I. Tanejew',
    'bearbeitung': 'Bearbeitung nach dem Klavierauszug von S. I. Tanejew (keine Orchesterabschrift): Flöte, Harfe, gezupfte Celli, '
                   'gesummte Stimme; gekürzt auf KA 37–44, 53–60, 117–148',
    'quelle': {
        'klavierauszug': {'datei': 'IMSLP30803 (S. I. Tanejew, P. Jurgenson; gemeinfrei), Scan 300 dpi', 'seiten': 'PDF-Seiten 77, 78, 80, 81',
                          'takte': 'KA 37–44, 53–60, 117–148 (Zählung ab Nr. 9 Takt 1; S. 76 hat 20 Takte)'},
        'abschrift': 'klang/abschrift/schneeflocken.py (16.12.2026), am Bild gelesen mit abschrift/lupe.py'},
    'tonart': 'e-Moll / G-Dur', 'takt': '3/4', 'viertel_je_takt': 3,
    'tempo': {'bezeichnung': 'Tempo di Valse, ma con moto', 'einheit': 'viertel', 'wert': 216,
              'quelle': 'Klavierauszug Tanejew: punktierte Halbe = 72', 'render': 216,
              'render_grund': 'wie im Klavierauszug; 48 Takte = 40 s, mit Ausklang gut 43 s'},
    'taktzahl': 48, 'erster_takt': 1, 'letzter_takt': 48, 'vollstaendig': False,
    'form': [{'name': 'Thema (leggiero), Flöte, KA 37–44', 'von': 1, 'bis': 8},
             {'name': 'Thema eine Oktave höher, KA 53–60', 'von': 9, 'bis': 16},
             {'name': 'Chor (gesummt) mit Wirbelfigur der Flöte, KA 117–132', 'von': 17, 'bis': 32},
             {'name': 'Chor zum zweiten Mal, Harfe in Achteln, KA 133–148', 'von': 33, 'bis': 48}],
    'phrasen': [24.0, 48.0, 60.0, 72.0, 84.0, 96.0, 108.0, 120.0, 132.0, 144.0],
    'ausschnitte': [{'von': 1, 'bis': 48, 'grund': 'Stimmungsfassung für den verschneiten Wald: Thema zweimal, Chor zweimal, etwa 43 s'}],
    'katalog': katalog(),
    'unsicher': [
        {'von': 5, 'bis': 7, 'stimmen': ['Harfe'], 'grund': 'Mittelstimmen der Akkorde über dem Bass d–cis–c–h–ais (KA 41–43) im Scan nicht sicher lesbar; Melodie und Bass sicher'},
        {'von': 13, 'bis': 15, 'stimmen': ['Harfe'], 'grund': 'wie T 5–7 (KA 57–59)'},
        {'von': 23, 'bis': 23, 'stimmen': ['Harfe'], 'grund': 'Akkord auf der Drei (KA 123) als G-Dur gelesen, nicht sicher'},
        {'von': 29, 'bis': 29, 'stimmen': ['Harfe', 'Flöte'], 'grund': 'KA 129: Akkord (C mit Sexte) und Ende der Flötenfigur vereinfacht'},
        {'von': 39, 'bis': 39, 'stimmen': ['Harfe'], 'grund': 'wie T 23 (KA 139)'},
        {'von': 45, 'bis': 45, 'stimmen': ['Harfe'], 'grund': 'wie T 29 (KA 145)'},
        {'von': 33, 'bis': 48, 'stimmen': ['Harfe', 'Flöte'], 'grund': 'eigene Begleitung: Achtelmuster nach dem Vorbild der rechten Hand, Flöte verdoppelt die Chorstimme (nicht im Klavierauszug)'}],
    'auffuehrung': {'seed': 1892,
                    'pegel': {'Flöte': 0.0, 'Stimme': 3.0, 'Harfe': -5.0, 'Celli pizz': -9.0},
                    'hall': {'rt60': 2.1, 'trocken': 0.84, 'nass': 0.42}},
})

FL = S.stimme('Flöte', 'Flöten', 'melodie')
ST = S.stimme('Stimme', 'Stimme', 'melodie')
HF = S.stimme('Harfe', 'Harfe', 'begleitung')
VC = S.stimme('Celli pizz', 'Celli pizz', 'bass')
V = 3


def tp(ton, halb):
    """Tonname um Halbtöne verschoben (als MIDI)."""
    from werkzeug import m
    return m(ton.upper() if len(ton) == 2 else ton[0].upper() + ton[1:]) + halb


def n(sid, viertel, dauer, ton, dyn, art='', rolle=None):
    """Note an absoluter Position (Viertel ab T 1)."""
    takt = int(viertel // V) + 1
    S.n(sid, takt, round(viertel - (takt - 1) * V, 5), dauer, ton, dyn, art, rolle)


# ---------------------------------------------------------------- A: leggiero-Thema (T 1–8, T 9–16 eine Oktave höher)
A_AKKORDE = {0: ('B3', 'E4', 'G4'), 2: ('A#3', 'C#4', 'E4', 'F#4'), 4: ('A3', 'C4', 'E4'), 6: ('G#3', 'B3', 'E4'),
             8: ('F#3', 'A#3', 'C4', 'E4'), 10: ('G3', 'B3', 'E4'), 12: ('D3', 'E3', 'G3', 'B3'), 14: ('C#3', 'E3', 'G3', 'B3'),
             16: ('C3', 'E3', 'G3', 'A#3'), 18: ('B2', 'E3', 'G3', 'B3'), 20: ('A#2', 'E3', 'G3', 'C#4')}


def thema(basis, oktave, dyn_fl, dyn_hf):
    q = basis
    for takt in KATALOG_EREIGNISSE:
        for ton, d in takt:
            if ton != 'p':
                lang = d * 0.25
                n(FL, q, lang, tp(ton, 12 * oktave), dyn_fl, 'leg' if lang == 0.25 else '')
            q += d * 0.25
    for pos, akk in A_AKKORDE.items():                       # Harfe: Akkord alle zwei Viertel (Hemiole wie im Klavierauszug)
        for ton in akk:
            n(HF, basis + pos, 1.0, ton, dyn_hf)
    for pos in range(1, 22, 2):                              # gezupfter Bass auf e dazwischen
        n(VC, basis + pos, 1.0, 'E3' if pos < 12 else 'E2', 'pp')
    for i, ton in enumerate(('E3', 'G3', 'B3', 'E4', 'G4', 'B4')):   # T 8: e-Moll-Dreiklang aufwärts in Achteltriolen
        n(HF, basis + 22 + i / 3.0, 1 / 3.0, ton, dyn_hf)
    for ton in ('E3', 'B3'):
        n(HF, basis + 21, 1.0, ton, dyn_hf)


thema(0, 0, 'p', 'pp')
thema(24, 1, 'p', 'pp')

# ---------------------------------------------------------------- B: Chor (gesummt), zwei Perioden (T 17–32, 33–48)
G_, D7G, C6, D7 = ('G3', 'B3', 'D4'), ('A3', 'C4', 'D4', 'F#4'), ('G3', 'A3', 'C4', 'E4'), ('F#3', 'A3', 'C4', 'D4')
#          Akkord Eins, Akkord Drei, Bass (auf der Zwei)
B_HARM = [(G_, G_, 'G2'), (D7G, D7G, 'G2'), (D7G, D7G, 'G2'), (G_, G_, 'G2'),
          (G_, G_, 'G2'), (C6, C6, 'C3'), (C6, G_, 'C3'), (D7, D7, 'D3'),
          (G_, G_, 'G2'), (D7G, D7G, 'G2'), (D7G, D7G, 'G2'), (G_, G_, 'G2'),
          (C6, C6, 'C3'), (G_, G_, 'D3'), (D7, D7, 'D3'), (G_, G_, 'G2')]
E_FIG = ('E5', 'Eb5', 'D5', 'C#5', 'D5')
B_FIGUR = [E_FIG, E_FIG, E_FIG, E_FIG, ('A5', 'Ab5', 'G5', 'F#5', 'G5'), ('A5', 'Ab5', 'G5', 'F#5', 'G5'),
           ('G5', 'F#5', 'E5', 'D#5', 'E5'), E_FIG, E_FIG, E_FIG, E_FIG, E_FIG, ('D5', 'C5', 'B4', 'A4', 'C5'), E_FIG, E_FIG, E_FIG]


def chor(basis, zweite):
    for i in range(16):
        q = basis + i * V
        pos = 0.0
        for ton, d in CHOR[i]:                                # gesummte Stimme (Oberstimme des Chors)
            if ton != 'p':
                letzter = zweite and i == 15
                n(ST, q + pos, 3.0 if letzter else d, tp(ton, 0), 'mp' if zweite else 'p', 'leg')
                if zweite:                                    # Flöte verdoppelt eine Oktave höher (eigene Zutat)
                    n(FL, q + pos, 3.0 if letzter else d, tp(ton, 12), 'pp', 'leg', rolle='gegenstimme')
            pos += d
        a1, a3, bass = B_HARM[i]
        n(VC, q + 1, 1.0, bass, 'pp')
        if not zweite:
            for ton in a1:
                n(HF, q, 2.0, ton, 'pp')
            for ton in a3:
                n(HF, q + 2, 1.0, ton, 'pp')
            f = B_FIGUR[i]                                    # Wirbelfigur: Viertelpause, vier Sechzehntel, Achtel
            for k in range(4):
                n(FL, q + 1 + 0.25 * k, 0.25, f[k], 'p', 'leg', rolle='gegenstimme')
            n(FL, q + 2, 0.5, f[4], 'p', '', rolle='gegenstimme')
        else:
            n(HF, q, 1.0, a1[0], 'pp')                        # Grundton der Harfe auf der Eins
            unten, oben = CHOR_UNTEN[i], [t for t, _ in CHOR[i] if t != 'p']
            paar = lambda k: (tp(unten[min(k, len(unten) - 1)], 0), tp(oben[min(k, len(oben) - 1)], 0))
            if i == 15:                                       # Schluss: G-Dur-Dreiklang aufwärts
                for k, ton in enumerate(('G2', 'D3', 'G3', 'B3', 'D4', 'G4')):
                    n(HF, q + 0.5 * k, 0.5, ton, 'p')
                continue
            for p_, k in ((0.5, 0), (1.0, 0), (2.5, len(oben) - 1)):
                for ton in paar(k):
                    n(HF, q + p_, 0.5, ton, 'pp')
            for p_ in (1.5, 2.0):                             # liegendes d (wie die Achtel der rechten Hand im Klavierauszug)
                n(HF, q + p_, 0.5, 'D4', 'pp')


chor(48, False)
chor(96, True)

if __name__ == '__main__':
    S.schreibe(ziel('schneeflocken'))
