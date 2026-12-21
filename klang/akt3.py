"""Akt 3: Ergänzungen zu den Einzeltönen (audio/spiel/): Harfe bis c7, Hörproben, Rätsel „Klangfarben-Detektiv“.

Aufruf: python3 -I klang/akt3.py [harfe] [proben] [detektiv]      (ohne Angabe: alles)

  harfe     ergänzt die Harfen-Einzeltöne um c#6–c7 (VSCO 2 CE Strings/Harp, CC0); damit liegt jede Katalogmelodie in
            der Lage des Notentexts (Oktavversatz 0) im Umfang g3–c7 (siehe klang/lagen.py). Vorhandene Töne bleiben.
  proben    audio/spiel/probe-schneeflocken-kontrabass.mp3 (Katalogmelodie des Schneeflockenwalzers aus den gezupften
            Kontrabass-Einzeltönen, zwei Oktaven tiefer: erst im Zupftempo ♩ = 120, dann im Tempo des Stücks ♩ = 216,
            dann drei Oktaven tiefer im Zupftempo) und audio/spiel/probe-harfe.mp3 (Schneeflocken, Spanischer Tanz,
            Arabischer Tanz, Chinesischer Tanz aus den Harfen-Einzeltönen in Lage 0).
  detektiv  audio/spiel/detektiv/<folge>-<instrument>.mp3: vier kurze Tonfolgen (c5–c6), jede mit denselben Tönen,
            Einsätzen und Längen aus den Einzeltönen von Harfe, Glockenspiel und Celesta zusammengesetzt und auf gleiche
            Lautheit gebracht (integriert, EBU R128); Eintrag `detektiv` in audio/spiel/index.json.
"""
import os, sys, json, re, subprocess, math
import numpy as np
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
os.environ.setdefault('KLANG_LEISE', '1')
import sampler as S
import spiel as SP
import notentext as NT

ZIEL = SP.ZIEL
HARFE_NEU = (85, 96)                                   # c#6–c7
DETEKTIV_INSTRUMENTE = {'harfe': 'spaeter/harfe', 'glockenspiel': 'glockenspiel', 'celesta': 'spaeter/celesta'}
# Tonfolgen: (Ton oder 'p', Dauer in Einheiten), Sekunden je Einheit; alle Töne in c5–c6
DETEKTIV = {
    'marsch': dict(titel='Marsch', quelle='Katalogmelodie (raeume.js), Töne 1–7', einheit_s=0.238,
                   noten=[('d5', 1), ('d5', 1), ('e5', 1), ('e5', 1), ('f#5', 1), ('d5', 1), ('e5', 2)]),
    'zuckerfee': dict(titel='Tanz der Zuckerfee', quelle='Katalogmelodie (raeume.js), alle 7 Töne', einheit_s=0.234,
                      noten=[('g5', 1), ('e5', 1), ('g5', 2), ('f#5', 2), ('d#5', 2), ('e5', 2), ('d5', 4)]),
    'trepak': dict(titel='Trepak', quelle='Katalogvorschlag, Takte 1–2 (Violinen I)', einheit_s=0.105,
                   noten=[('g5', 2), ('g5', 1), ('f#5', 1), ('g5', 2), ('g5', 2), ('e5', 2), ('d5', 2), ('c5', 2), ('e5', 4)]),
    'schneeflocken': dict(titel='Schneeflockenwalzer', quelle='Katalogvorschlag, Takt 1 bis Anfang Takt 2', einheit_s=0.105,
                          noten=[('g5', 2), ('g5', 1), ('e5', 1), ('g5', 2), ('p', 4), ('f#5', 1), ('c#5', 1), ('f#5', 4)]),
}
DETEKTIV_ZIEL_I = -21.0                                # integrierte Lautheit (LUFS)


def lufs_i(x):
    """Integrierte Lautheit (LUFS) über ffmpeg ebur128."""
    t = subprocess.run(['ffmpeg', '-nostats', '-f', 'f32le', '-ar', str(S.SR), '-ac', '1', '-i', '-', '-af', 'ebur128',
                        '-f', 'null', '-'], input=np.asarray(x, dtype=np.float32).tobytes(), capture_output=True).stderr.decode()
    m = re.findall(r'I:\s*(-?[\d.]+) LUFS', t)
    return float(m[-1]) if m else -70.0


def folge(noten, ordner, versatz, einheit_s, laenge='klingen', ausklang=1.2, vor=0.05):
    """Tonfolge aus Einzeltönen (ordner relativ zu audio/spiel). noten: (Ton oder 'p', Einheiten). laenge: 'klingen'
    (Ton klingt aus wie die Datei, gezupft/geschlagen) oder Faktor der Notendauer (0.9 = fast gebunden)."""
    gesamt = sum(d for _, d in noten) * einheit_s
    buf = np.zeros(int((gesamt + ausklang + vor + 3.0) * S.SR))
    t = vor
    einsaetze = []
    for ton, d in noten:
        dd = d * einheit_s
        if ton != 'p':
            midi = NT.midi_name(ton) + versatz
            x = SP.dekodiert(os.path.join(ZIEL, ordner, SP.dateiname(midi) + '.mp3'))
            if laenge != 'klingen':
                lang = int((laenge * dd + 0.03) * S.SR)
                if lang < len(x):
                    x = x[:lang].copy()
                    n = min(len(x), int(0.05 * S.SR))
                    x[-n:] *= np.linspace(1, 0, n)
            i = int(t * S.SR)
            buf[i:i + len(x)] += x[:len(buf) - i]
            einsaetze.append((round(t, 4), midi))
        t += dd
    ende = int((t + ausklang) * S.SR)
    y = buf[:ende].copy()
    n = int(0.25 * S.SR)
    y[-n:] *= np.cos(np.linspace(0, math.pi / 2, n)) ** 2
    return y, einsaetze


def harfe_ergaenzen():
    cfg = dict(SP.SPAETER['harfe'], von=HARFE_NEU[0], bis=HARFE_NEU[1])
    e = SP.instrument_bauen('harfe', cfg, os.path.join('spaeter', 'harfe'))
    p_idx = os.path.join(ZIEL, 'index.json')
    idx = json.load(open(p_idx, encoding='utf-8'))
    h = idx['instrumente']['harfe']
    h['toene'].update(e['toene'])
    h['toene'] = dict(sorted(h['toene'].items(), key=lambda kv: kv[1]['midi']))
    ms = [t['midi'] for t in h['toene'].values()]
    h['tonumfang'] = [SP.name(min(ms)), SP.name(max(ms))]
    h['groesse_gesamt'] = sum(t['groesse'] for t in h['toene'].values())
    h['hinweis'] = ('eine Lage (mf), Zonen im Terz- bis Quartabstand; c#6–c7 am 16.12.2026 ergänzt (klang/akt3.py), damit alle '
                    'Katalogmelodien in der Lage des Notentexts spielbar sind')
    json.dump(idx, open(p_idx, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    ts = e['toene'].values()
    print(f"harfe ergänzt: {len(e['toene'])} Dateien {SP.name(HARFE_NEU[0])}–{SP.name(HARFE_NEU[1])}, Stimmung "
          f"{min(t['stimmung_cent'] for t in ts)}…{max(t['stimmung_cent'] for t in ts)} Cent, Lautheit "
          f"{min(t['lautheit_m_max'] for t in ts)}…{max(t['lautheit_m_max'] for t in ts)}, Umfang jetzt {h['tonumfang']}")


PROBE_SCHNEEFLOCKEN = ((-24, 120), (-24, 216), (-36, 120))      # (Versatz in Halbtönen, Viertel je Minute)


def probe_schneeflocken():
    """Katalogmelodie des Schneeflockenwalzers aus den gezupften Kontrabass-Einzeltönen. Rückgabe: je Teil
    (Versatz, Tempo, Beginn in der Datei, Einsätze [(Sekunden im Teil, MIDI)])."""
    pause = np.zeros(int(0.8 * S.SR))
    st = NT.lade('schneeflocken')
    # katalog.noten: Töne mit Einsatzabständen; jeder Ton klingt bis zum nächsten Einsatz (auch durch die Pausen) und wird
    # dann abgedämpft, so wie das Spiel einen neuen Ton den vorigen beenden lässt
    er = [(t, d) for t, d in st['katalog']['noten']]
    teile, plan, pos = [], [], 0
    for versatz, viertel in PROBE_SCHNEEFLOCKEN:
        y, eins = folge(er, 'spaeter/kontrabass-gezupft', versatz, 60.0 / viertel * 0.25, laenge=1.0, vor=0.02)
        plan.append((versatz, viertel, pos / S.SR, eins))
        teile += [y, pause]
        pos += len(y) + len(pause)
    y = np.concatenate(teile)
    y *= 10 ** (-1.5 / 20) / np.abs(y).max()
    SP.schreiben(y, os.path.join(ZIEL, 'probe-schneeflocken-kontrabass.mp3'), 64)
    print('probe-schneeflocken-kontrabass.mp3', round(len(y) / S.SR, 1), 's')
    return plan


def proben():
    import ereignisse as E
    pause = np.zeros(int(0.8 * S.SR))
    st = NT.lade('schneeflocken')
    er = [(t, d) for takt in st['katalog']['ereignisse'] for t, d in takt]
    probe_schneeflocken()
    teile = []
    sp = NT.lade('spanisch')
    ch = NT.lade('chinesisch')
    for noten, einheit_s in (
            (er, 60.0 / 160 * 0.25),
            ([(t, d) for takt in sp['katalog']['ereignisse'] for t, d in takt], 60.0 / 184 * 0.5),
            ([(t, d) for takt in E.KATALOG_ZUSATZ['arabisch']['ereignisse'] for t, d in takt], 60.0 / 144 * 0.5),
            ([(t, d) for t, d in ch['katalog']['noten']], 60.0 / 120 * 0.5)):
        y, _ = folge(noten, 'spaeter/harfe', 0, einheit_s)
        teile += [y, pause]
    y = np.concatenate(teile)
    y *= 10 ** (-1.5 / 20) / np.abs(y).max()
    SP.schreiben(y, os.path.join(ZIEL, 'probe-harfe.mp3'), 64)
    print('probe-harfe.mp3', round(len(y) / S.SR, 1), 's')


def detektiv():
    eintrag = {'art': 'raetsel', 'name': 'Klangfarben-Detektiv',
               'beschreibung': 'Vier kurze Tonfolgen (c5–c6), jede mit denselben Tönen, Einsätzen und Längen auf Harfe, Glockenspiel '
                               'und Celesta, aus den Einzeltönen zusammengesetzt, gleich laut (integrierte Lautheit).',
               'instrumente': list(DETEKTIV_INSTRUMENTE), 'lautheit_ziel_i': DETEKTIV_ZIEL_I, 'bitrate_kbit': 64, 'folgen': {},
               'lizenz': 'CC0 1.0', 'nennung': SP.VSCO_NENNUNG + '; Celesta: stamperadam (freesound.org, Pack 6166), CC0',
               'quelle': 'Einzeltöne aus audio/spiel (Harfe und Glockenspiel: VSCO 2 CE; Celesta: stamperadam)'}
    for fid, f in DETEKTIV.items():
        ms = [NT.midi_name(t) for t, _ in f['noten'] if t != 'p']
        assert 72 <= min(ms) and max(ms) <= 84, fid
        roh = {}
        for ins, ordner in DETEKTIV_INSTRUMENTE.items():
            y, eins = folge(f['noten'], ordner, 0, f['einheit_s'])
            roh[ins] = y * 10 ** ((DETEKTIV_ZIEL_I - lufs_i(y)) / 20)
        sp = max(np.abs(y).max() for y in roh.values())
        if sp > 10 ** (-1 / 20):                         # Spitze höchstens −1 dBFS: alle drei um denselben Betrag leiser
            roh = {k: y * (10 ** (-1 / 20) / sp) for k, y in roh.items()}
        dateien = {}
        for ins, y in roh.items():
            pfad = os.path.join(ZIEL, 'detektiv', f'{fid}-{ins}.mp3')
            SP.schreiben(y, pfad, 64)
            d = SP.dekodiert(pfad)
            dateien[ins] = {'datei': os.path.relpath(pfad, ZIEL), 'dauer_s': round(len(d) / S.SR, 3), 'groesse': os.path.getsize(pfad),
                            'lautheit_i': round(lufs_i(d), 1), 'lautheit_m_max': round(SP.m_max(d), 1),
                            'spitze_db': round(20 * math.log10(np.abs(d).max() + 1e-12), 1),
                            'vorlauf_ms': round(SP.einsatz(d) / S.SR * 1000, 1)}
        eintrag['folgen'][fid] = {'titel': f['titel'], 'quelle': f['quelle'], 'einheit_s': f['einheit_s'],
                                  'noten': [[t, d] for t, d in f['noten']], 'toene': len(ms),
                                  'einsaetze_s': [e[0] for e in eins], 'midi': [e[1] for e in eins], 'dateien': dateien}
        li = [v['lautheit_i'] for v in dateien.values()]
        print(f"detektiv {fid:14s} {len(ms)} Töne, Lautheit I {li}, Spitze {[v['spitze_db'] for v in dateien.values()]}, "
              f"Dauer {[v['dauer_s'] for v in dateien.values()]}")
    p_idx = os.path.join(ZIEL, 'index.json')
    idx = json.load(open(p_idx, encoding='utf-8'))
    idx['detektiv'] = eintrag
    json.dump(idx, open(p_idx, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    a = sys.argv[1:] or ['harfe', 'proben', 'detektiv']
    if 'harfe' in a:
        harfe_ergaenzen()
    if 'probe-schneeflocken' in a:
        probe_schneeflocken()
    if 'proben' in a:
        proben()
    if 'detektiv' in a:
        detektiv()
