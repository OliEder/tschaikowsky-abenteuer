"""Spanischer Tanz „Schokolade“ (Nussknacker Nr. 12a, Divertissement: Le chocolat), Takte 1–28: Ortsfassung für den Hafen.

**Bearbeitung nach dem Klavierauszug von S. I. Tanejew** (IMSLP30803, PDF-Seite 112), keine Orchesterabschrift: Die
gesetzte Suite op. 71a enthält den Tanz nicht. Aus dem Klavierauszug stammen die Melodie (Oberstimme der rechten Hand),
der Bass (Eins und Drei) und die Akkorde (Zwei); die Verteilung auf Trompete, Harfe, gezupfte Celli, Tamburin und
Kastagnetten ist eigene, schlichte Zutat (der Klavierauszug nennt kein Schlagwerk).

Takte wie im Klavierauszug (S. 112: System 1 = T 1–7, System 2 = 8–13, System 3 = 14–18, System 4 = 19–23, System 5 = 24–28).
  T 1–4   Vorspiel (Es-Dur, Bass Es – B, Akkord auf der Zwei)
  T 5–12  Thema (Oberstimme; Note für Note mit abschrift/lupe.py gelesen, jeder Takt füllt 3/4)
  T 13–20 Thema zum zweiten Mal; im Klavierauszug mit liegendem b″ und Läufen verziert: hier nur die Hauptlinie
          (T 15 Es-Dur-Dreiklang abwärts wie im Klavierauszug, T 19 g′ – es′; der Sechzehntellauf in T 20 ersetzt durch die
          Triolen aus T 12)
  T 21–28 Thema zum dritten Mal; im Klavierauszug forte, eine Oktave höher und in Akkorden (Oberstimme mit der Lupe
          nachgelesen: T 21–27 = T 5–11 eine Oktave höher, in T 24 Achtel und Pause statt der Viertel): hier in der Lage
          der Trompete; T 28 (im Klavierauszug es″ als Halbe mit Lauf in den nächsten Teil) durch einen Schluss ersetzt.

Aufruf: python3 -I abschrift/spanisch.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werkzeug import Stueck, ziel, m

T3 = 1 / 3.0
# Melodie je Takt: (Ton oder 'p', Dauer in Achteln[, 'b' = an den nächsten Ton gebunden])
THEMA = {
    5: [('p', 2), ('f5', 4, 'b')],
    6: [('f5', 1), ('p', 1), ('eb5', 1), ('d5', 1), ('c#5', 1), ('d5', 1)],
    7: [('eb5', 1), ('p', 1), ('g5', 3), ('eb5', 1)],
    8: [('bb4', 2), ('g4', 1), ('g4', 1), ('g4', 1), ('bb4', 1)],
    9: [('ab4', 2), ('f4', 1), ('f4', 1), ('f4', 1), ('bb4', 1)],
    10: [('ab4', 2), ('f4', 1), ('f4', 1), ('f4', 1), ('bb4', 1)],
    11: [('g4', 1), ('p', 1), ('bb4', 3), ('g4', 1)],
    12: [('eb4', 1), ('p', 1), ('g4', 2 * T3), ('ab4', 2 * T3), ('bb4', 2 * T3), ('c5', 2 * T3), ('d5', 2 * T3), ('eb5', 2 * T3)],
}
ZWEI = {
    13: [('f5', 1), ('p', 1), ('f5', 4, 'b')],
    14: THEMA[6],
    15: [('eb5', 1), ('bb5', 1), ('g5', 1), ('eb5', 1), ('bb4', 1), ('g4', 1)],
    16: [('eb4', 1), ('p', 1), ('g4', 1), ('g4', 1), ('g4', 1), ('bb4', 1)],
    17: THEMA[9], 18: THEMA[10],
    19: [('g4', 1), ('p', 1), ('eb4', 4, 'b')],
    20: [('eb4', 1), ('p', 1)] + THEMA[12][2:],
}
DREI = {21: ZWEI[13], 22: THEMA[6], 23: THEMA[7], 24: THEMA[8], 25: THEMA[9], 26: THEMA[10], 27: THEMA[11],
        28: [('eb4', 1), ('p', 1), ('eb5', 4)]}
MELODIE = {t: [('p', 6)] for t in range(1, 5)}
MELODIE.update(THEMA); MELODIE.update(ZWEI); MELODIE.update(DREI)
for t_, ev_ in MELODIE.items():
    assert abs(sum(e[1] for e in ev_) - 6) < 1e-9, f'Takt {t_} füllt den 3/4-Takt nicht'


def katalog():
    """Katalogmelodie: Thema T 5–12 ohne die Triolen am Ende (Überleitung), Einheit Achtel."""
    er = [[list(e[:2]) for e in MELODIE[t]] for t in range(5, 12)] + [[['eb4', 1], ['p', 5]]]
    noten = []
    for t, takt in zip(range(5, 13), [MELODIE[t] for t in range(5, 12)] + [[('eb4', 1), ('p', 5)]]):
        for e in takt:
            if e[0] == 'p':
                if noten:
                    noten[-1][1] += e[1]
            elif noten and noten[-1][2]:                     # Haltebogen: Dauer zum vorigen Ton
                noten[-1][1] += e[1]; noten[-1][2] = len(e) > 2
            else:
                noten.append([e[0], e[1], len(e) > 2])
    return {
        'id': 'spanisch', 'quelle': 'Vorschlag der Klangwerkstatt (16.12.2026): Thema, Klavierauszug Tanejew S. 112, T 5–12, Oberstimme',
        'noten': [[a, b] for a, b, _ in noten], 'viertel_je_einheit': 0.5, 'beginn': 13.0, 'oktave_klingend': 0,
        'ereignisse': er,
        'hinweis': 'noten: Töne mit Einsatzabständen (Pausen und der Haltebogen f5 T 5–6 dem Ton zugeschlagen), Einheit Achtel, '
                   'Beginn auf der Zwei von T 5; ereignisse: je Takt (T 5–12) Töne und Pausen („p“) in Achteln, das f5 der Halben '
                   'in T 5 ist an die Achtel in T 6 gebunden. Die beiden Triolen am Ende von T 12 (g as b, c d es) leiten in die '
                   'Wiederholung und fehlen im Katalog.'}


S = Stueck({
    'format': 1, 'id': 'spanisch', 'titel': 'Spanischer Tanz (Schokolade)', 'komponist': 'Peter Tschaikowski',
    'werk': 'Der Nussknacker op. 71, Nr. 12a (Divertissement: Le chocolat, Danse espagnole), Bearbeitung nach dem Klavierauszug von S. I. Tanejew',
    'bearbeitung': 'Bearbeitung nach dem Klavierauszug von S. I. Tanejew (keine Orchesterabschrift): Trompete, Harfe, gezupfte Celli, '
                   'Tamburin, Kastagnetten; T 13–20 ohne Verzierungen, T 21–28 in der Lage der Trompete, Schluss ergänzt',
    'quelle': {
        'klavierauszug': {'datei': 'IMSLP30803 (S. I. Tanejew, P. Jurgenson; gemeinfrei), Scan 300 dpi', 'seiten': 'PDF-Seite 112', 'takte': '1–28'},
        'abschrift': 'klang/abschrift/spanisch.py (16.12.2026), am Bild gelesen mit abschrift/lupe.py'},
    'tonart': 'Es-Dur', 'takt': '3/4', 'viertel_je_takt': 3,
    'tempo': {'bezeichnung': 'Allegro brillante', 'einheit': 'viertel', 'wert': 207,
              'quelle': 'Klavierauszug Tanejew: punktierte Halbe = 69', 'render': 174,
              'render_grund': 'gemächlicher (Matrosen im Hafen, Triolen der Trompete deutlich); 28 Takte = 29 s, mit Ausklang gut 30 s'},
    'taktzahl': 28, 'erster_takt': 1, 'letzter_takt': 28, 'vollstaendig': False,
    'form': [{'name': 'Vorspiel', 'von': 1, 'bis': 4}, {'name': 'Thema (Trompete)', 'von': 5, 'bis': 12},
             {'name': 'Thema zum zweiten Mal, mit Kastagnetten', 'von': 13, 'bis': 20},
             {'name': 'Thema zum dritten Mal, forte', 'von': 21, 'bis': 28}],
    'phrasen': [36.0, 60.0, 84.0],
    'ausschnitte': [{'von': 1, 'bis': 28, 'grund': 'Vorspiel und Thema dreimal, etwa 29 s'}],
    'katalog': katalog(),
    'unsicher': [
        {'von': 20, 'bis': 20, 'stimmen': ['Trompete 1'], 'grund': 'Sechzehntellauf des Klavierauszugs ersetzt durch die Triolen aus T 12 (eigene Vereinfachung)'},
        {'von': 21, 'bis': 28, 'stimmen': ['alle'], 'grund': 'im Klavierauszug eine Oktave höher und in Akkorden (Oberstimme nachgelesen, gleich T 5–11); hier in der Lage der Trompete; Schluss T 28 ergänzt (eigene Zutat)'},
        {'von': 1, 'bis': 28, 'stimmen': ['Tamburin', 'Kastagnetten'], 'grund': 'Schlagwerk ist eigene Zutat (im Klavierauszug nicht notiert)'}],
    'auffuehrung': {'seed': 1892, 'pegel': {'Trompete 1': 0.0, 'Harfe': -4.0, 'Celli pizz': -6.0, 'Tamburin': -10.0, 'Kastagnetten': -10.0},
                    'hall': {'rt60': 1.1, 'trocken': 0.9, 'nass': 0.22}},
})

TP = S.stimme('Trompete 1', 'Trompete 1', 'melodie')
HF = S.stimme('Harfe', 'Harfe', 'begleitung')
VC = S.stimme('Celli pizz', 'Celli pizz', 'bass')
TB = S.stimme('Tamburin', 'Tamburin VSCO', 'schlag')
KA = S.stimme('Kastagnetten', 'Kastagnetten', 'schlag')


def ton(name):
    return m(name[0].upper() + name[1:])


# ---------------------------------------------------------------- Melodie (Trompete)
for t in range(1, 29):
    pos, dyn = 0.0, ('f' if t >= 21 else 'mf')
    offen = None                                              # gebundener Ton aus dem vorigen Takt
    ev = MELODIE[t]
    for i, e in enumerate(ev):
        name, d = e[0], e[1] * 0.5
        if name != 'p':
            if t in (6, 14, 22) and i == 0:                   # Fortsetzung der gebundenen Halben: schon im Takt davor notiert
                pass
            elif len(e) > 2:                                  # Halbe + gebundene Achtel im nächsten Takt
                S.n(TP, t, pos, d + 0.5, ton(name), dyn, 'leg')
            else:
                # Achtel staccato (wie im Klavierauszug gepunktet), Triolen gebunden, punktierte Viertel mit Akzent
                art = 'stacc' if abs(d - 0.5) < 1e-9 else ('leg' if d < 0.4 else 'akz' if d == 1.5 else '')
                S.n(TP, t, pos, d, ton(name), dyn, art)
        pos += d

# ---------------------------------------------------------------- Begleitung: Bass Eins und Drei, Akkord auf der Zwei
TONIKA = set(range(1, 5)) | {7, 8, 11, 12, 15, 16, 19, 20, 23, 24, 27, 28}
for t in range(1, 29):
    laut = 'mf' if t >= 21 else 'p'
    if t in TONIKA:
        bass, akk = 'Eb3', ('G3', 'Bb3', 'Eb4')
    else:
        bass, akk = 'D3', ('F3', 'Ab3', 'Bb3')
    S.n(VC, t, 0, 1.0, bass, laut)
    if t <= 4:
        S.n(VC, t, 0, 1.0, 'Eb2', laut)
        for x in ('G3', 'Bb3', 'Eb4'):
            S.n(HF, t, 0, 0.5, x, 'p')
    if t == 28:                                               # Schluss: Akkord auf der Zwei, kein Bass auf der Drei
        for x in ('Eb3', 'Bb3', 'Eb4', 'G4', 'Bb4'):
            S.n(HF, t, 1, 2.0, x, 'mf')
        S.n(VC, t, 1, 2.0, 'Eb2', 'mf')
        S.n(TB, t, 1, 1.0, 60, 'mf', 'schlag')
        S.n(KA, t, 1, 0.5, 60, 'mf', 'schlag')
        continue
    for x in akk:
        S.n(HF, t, 1, 2.0, x, laut)
    S.n(VC, t, 2, 1.0, 'Bb2', laut)
    S.n(TB, t, 1, 1.0, 60, 'p' if t < 21 else 'mf', 'schlag')         # Tamburin auf der Zwei
    if t >= 13 or t in (3, 4):                                        # Kastagnetten: Achtel, zwei Sechzehntel, vier Achtel
        for pos, d, dyn in ((0, 0.5, 'mf'), (0.5, 0.25, 'pp'), (0.75, 0.25, 'pp'), (1.0, 0.5, 'p'), (1.5, 0.5, 'pp'),
                            (2.0, 0.5, 'p'), (2.5, 0.5, 'pp')):
            S.n(KA, t, pos, d, 60, dyn if t >= 21 else {'mf': 'p', 'p': 'pp', 'pp': 'ppp'}[dyn], 'schlag')

if __name__ == '__main__':
    S.schreibe(ziel('spanisch'))
