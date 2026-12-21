"""Einzeltöne und Schläge zum Selberspielen (Web Audio im Spiel): audio/spiel/<instrument>/<ton>.mp3 und audio/spiel/index.json.

Aufruf: python3 -I klang/spiel.py [akt1|spaeter|alle] [--probe]
Je Ton: Mono, 44,1 kHz, MP3 (Bitrate je Instrument), auf den Einsatz geschnitten (Ziel 2 ms Vorlauf), natürlich
ausklingend mit Ausblendung, Lautheit gleich (höchste Momentan-Lautheit nach EBU R128 je Instrumentart), Melodietöne aus
dem Sampler (gleiche Stimmung wie die Stücke, gemessen mit stimmung.f0_genau). Schlagwerk direkt aus den Samples.
Nur Samples mit geklärter Lizenz (VSCO 2 CE: CC0; Celesta stamperadam: CC0).
"""
import os, sys, json, subprocess, re, math
import numpy as np
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
os.environ.setdefault('KLANG_LEISE', '1')
import sampler as S
import instrumente as I

import pfade as PF
WURZEL = PF.ARBEIT
ZIEL = os.path.join(WURZEL, 'audio', 'spiel')
VSCO = S.VSCO
NAMEN = 'c c# d d# e f f# g g# a a# b'.split()
DATEINAMEN = 'c cis d dis e f fis g gis a ais h'.split()      # ohne „#“ (in Adressen ein Fragmentzeichen)
VSCO_NENNUNG = 'VSCO 2 Community Edition, Versilian Studios (Sam Gossner, Simon Dalzell), CC0'

# Lautheit: höchste Momentan-Lautheit (400 ms) je Ton. Die Stücke haben −18 LUFS integriert, ihre lauten Stellen etwa
# −14 bis −12 LUFS momentan; Mitspieltöne etwas leiser, damit sie das Stück nicht übertönen.
ZIEL_M = {'melodie': -20.0, 'schlag': -21.0}

AKT1 = {
    'floete': dict(art='melodie', instrument='Flöten', von=67, bis=96, dauer=0.85, kbps=48, anschlag=78,
                   hinweis='VSCO 2 CE Querflöte ohne Vibrato (susNV), gehaltener Ton etwa 1 s mit weichem Ausklang; '
                           'g4–h4 aus dem tiefsten Sample (c4) gerechnet, klingt dort etwas hauchiger'),
    'klavier': dict(art='melodie', instrument='Klavier rechts', von=48, bis=84, dauer=1.6, kbps=64, anschlag=72,
                    hinweis='VSCO 2 CE Upright Piano (über das Flügel-Preset), jeder Ton einzeln gesampelt c3–c6, Ausklang 1,6 s '
                            'plus Ausblendung'),
    'glockenspiel': dict(art='melodie', instrument='Glockenspiel', von=72, bis=96, dauer=1.4, kbps=48, anschlag=90,
                         hinweis='klingend notiert; ein echtes Glockenspiel klingt ab etwa g5 (G5): c5–f#5 sind aus dem tiefsten '
                                 'Sample (g5) bis zu 7 Halbtöne tiefer gerechnet'),
    'triangel': dict(art='schlag', kbps=96, toene={
        'offen': ('Percussion/temp/Triangle3-Hit_v2_rr1_Sum.wav', 2.4),
        'gedaempft': ('Percussion/temp/Triangle6-HitM_v2_rr1_Sum.wav', 0.6)}, ziel_m=-24.0,
        hinweis='Triangel ist hell und trägt weit: 3 dB leiser als die übrigen Schläge'),
    'tamburin': dict(art='schlag', kbps=56, toene={
        'schlag': ('Percussion/Tamb1-Hit_v2_rr1_Sum.wav', 0.9),
        'schuettler': ('Percussion/Tamb1-Shake_v1_rr1_Sum.wav', 0.7)}),
}

SPAETER = {
    'piccolo': dict(art='melodie', instrument='Piccolo', von=76, bis=105, dauer=0.85, kbps=48, anschlag=78, akt=2,
                    hinweis='VSCO 2 CE Piccolo (Sus, fünf Zonen g5, c6, g6, c7, g7 klingend); sauber e5–a7, außerhalb höchstens '
                            '3 Halbtöne verschoben'),
    'klarinette': dict(art='melodie', instrument='Klarinetten', von=55, bis=82, dauer=0.9, kbps=48, anschlag=80, akt=2),
    'oboe': dict(art='melodie', instrument='Oboen', von=60, bis=86, dauer=0.9, kbps=48, anschlag=80, akt=2),
    'fagott': dict(art='melodie', instrument='Fagotte', von=38, bis=67, dauer=0.9, kbps=48, anschlag=80, akt=2),
    'celesta': dict(art='melodie', instrument='Celesta', von=72, bis=96, dauer=1.2, kbps=48, anschlag=85, akt=3),
    'trompete': dict(art='melodie', instrument='Trompete 1', von=60, bis=82, dauer=0.8, kbps=48, anschlag=80, akt=4),
    'horn': dict(art='melodie', instrument='Horn 1', von=48, bis=72, dauer=0.9, kbps=48, anschlag=80, akt=4),
    'violine-pizzicato': dict(art='melodie', instrument='Violinen pizz', von=55, bis=84, dauer=0.6, kbps=48, anschlag=85, akt=4),
    'violine-kurz': dict(art='melodie', vsco_ordner=('Strings/Violin Section/Spic', {'v1': (1, 70), 'v2': (71, 127)},
                         r'_([A-G]#?)(\d)_(v\d)', 2), von=55, bis=84, dauer=0.35, kbps=48, anschlag=90, akt=4,
                         quelle_vsco='Strings/Violin Section/Spic (VSCO 2 CE)', hinweis='kurz gestrichen (Spiccato der Violingruppe)'),
    'kontrabass-gezupft': dict(art='melodie', vsco_ordner=('Strings/Solo Contrabass/Pizz', {'v1': (1, 84), 'v3': (85, 127)},
                               r'_([A-G]#?)(\d)_(v\d)', 2), von=28, bis=60, dauer=0.9, kbps=48, anschlag=90, akt=2,
                               quelle_vsco='Strings/Solo Contrabass/Pizz BKCtbss_Pizz (VSCO 2 CE)', hinweis='Solo-Kontrabass gezupft'),
    'kontrabass-gestrichen': dict(art='melodie', vsco_ordner=('Strings/Solo Contrabass/SusNV', {'v1': (1, 84), 'v3': (85, 127)},
                                  r'_([A-G]#?)(\d)_(v\d)', 2), von=28, bis=60, dauer=0.8, kbps=48, anschlag=80, akt=2,
                                  quelle_vsco='Strings/Solo Contrabass/SusNV BKCtbss_SusNV (VSCO 2 CE)',
                                  hinweis='Solo-Kontrabass gestrichen ohne Vibrato, kurzer gehaltener Ton'),
    'harfe': dict(art='melodie', vsco_ordner=('Strings/Harp', {'mf': (1, 127), 'f': (1, 127), 'mp': (1, 127)},
                  r'_([A-G]#?)(\d)_(mf|f|mp)', 1), von=55, bis=84, dauer=1.1, kbps=48, anschlag=80, akt=3,
                  quelle_vsco='Strings/Harp KSHarp_* (VSCO 2 CE)', hinweis='eine Lage (mf), Zonen im Terz- bis Quartabstand'),
    'kleine-trommel': dict(art='schlag', kbps=56, akt=3, toene={
        'schlag': ('Percussion/Snare2-HitSN_v5_rr1_Sum.wav', 0.8),
        'leise': ('Percussion/Snare2-HitSN_v3_rr1_Sum.wav', 0.7)}),
    'becken': dict(art='schlag', kbps=96, akt=4, ziel_m=-23.0, toene={
        'schlag': ('Percussion/cymbal-crash1_mf_rr1.wav', 2.5),
        'leise': ('Percussion/cymbal-crash1_pp_rr1.wav', 2.0)}),
    'pauke': dict(art='schlag', kbps=48, akt=4, toene={
        'tief': ('Percussion/Timpani/Timpani1_Hit_v3_rr1_Sum.wav', 1.6),
        'mittel': ('Percussion/Timpani/Timpani3_Hit_v3_rr1_Sum.wav', 1.4),
        'hoch': ('Percussion/Timpani/Timpani5_Hit_v3_rr1_Sum.wav', 1.2)},
        hinweis='drei Kessel als Schläge; ihre Tonhöhe ist nicht auf die Stücke gestimmt (stärkster Teilton etwa 90, 211, 283 Hz)'),
}
# Piccolo: VSCO 2 CE Woodwinds/Piccolo (CC0); im Sparse-Checkout nachträglich ergänzt (frühere Aussage „fehlt“ war falsch)


def name(m):
    return NAMEN[m % 12] + str(m // 12 - 1)


def dateiname(m):
    return DATEINAMEN[m % 12] + str(m // 12 - 1)


def m_max(x):
    """Höchste Momentan-Lautheit (LUFS, 400 ms) über ffmpeg ebur128."""
    t = subprocess.run(['ffmpeg', '-nostats', '-f', 'f32le', '-ar', str(S.SR), '-ac', '1', '-i', '-', '-af', 'ebur128',
                        '-f', 'null', '-'], input=np.asarray(x, dtype=np.float32).tobytes(), capture_output=True).stderr.decode()
    ms = [float(v) for v in re.findall(r'M:\s*(-?[\d.]+)', t)]
    return max(ms) if ms else -70.0


def einsatz(x, schwelle_db=-30.0):
    """Index des Einsatzes: erster Wert über Spitze + schwelle_db."""
    p = np.abs(x).max()
    i = np.where(np.abs(x) > p * 10 ** (schwelle_db / 20))[0]
    return int(i[0]) if len(i) else 0


def zuschneiden(x, dauer, vor_ms=2.0, ende_ms=None):
    a = max(0, einsatz(x) - int(vor_ms / 1000 * S.SR))
    y = x[a:a + int(dauer * S.SR)].copy()
    # natürlich ausklingen lassen, das letzte Drittel (höchstens 0,4 s) weich ausblenden
    n = min(len(y) // 3, int(0.4 * S.SR))
    if n > 1:
        y[-n:] *= np.cos(np.linspace(0, math.pi / 2, n)) ** 2
    return y


def pegeln(y, ziel):
    g = 10 ** ((ziel - m_max(y)) / 20)
    y = y * g
    sp = np.abs(y).max()
    if sp > 10 ** (-1 / 20):                    # Spitze höchstens −1 dBFS
        y = y * (10 ** (-1 / 20) / sp)
    return y


def schreiben(y, pfad, kbps):
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(S.SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame',
                    '-b:a', f'{kbps}k', '-ar', str(S.SR), pfad], input=y.astype(np.float32).tobytes(), check=True)


def dekodiert(pfad, roh=False):
    cmd = ['ffmpeg', '-v', 'error'] + (['-flags2', '+skip_manual'] if roh else []) + ['-i', pfad, '-ac', '1', '-ar', str(S.SR),
                                                                                       '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32).astype(np.float64)


def ueber_150(x):
    """Anteil der Energie oberhalb 150 Hz (dB); Laptop- und Tablet-Lautsprecher geben unter etwa 80–150 Hz kaum etwas wieder."""
    X = np.abs(np.fft.rfft(x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / S.SR)
    return round(10 * math.log10(X[f > 150].sum() / max(1e-20, X.sum())), 1)


def ton_rendern(inst, midi, anschlag, dauer):
    b = np.zeros((int((dauer + 1.0) * S.SR), 2))
    S.spiele(inst, midi, anschlag, 0.05, dauer, b)
    return b.mean(axis=1)


def sample_laden(rel):
    p = os.path.join(VSCO, rel)
    if not os.path.exists(p):
        raise FileNotFoundError(f'{rel} fehlt (git -C klangbibliothek/VSCO-2-CE sparse-checkout add …)')
    return S.lies_audio(p, kanaele=1)


def instrument_bauen(key, cfg, ordner):
    import stimmung as ST
    art = cfg['art']
    ziel = cfg.get('ziel_m', ZIEL_M[art])
    eintraege = {}
    if art == 'melodie':
        if 'vsco_ordner' in cfg:
            ordn, lagen, muster, okt = cfg['vsco_ordner']
            inst = S.Instrument(key, S.zonen_vsco_ordner(ordn, lagen, muster=muster, oktave_plus=okt), einmal=True,
                                max_s=cfg['dauer'] + 0.5, release=0.12)
            lz = ('vsco', 'CC0 1.0', VSCO_NENNUNG, cfg['quelle_vsco'])
        else:
            inst = I.neu(cfg['instrument'])
            lz = I.lizenz(cfg['instrument'])
        inh = any(n in cfg.get('instrument', key) for n in ST.INHARMONISCH)
        for m in range(cfg['von'], cfg['bis'] + 1):
            korr, best = 0.0, None
            for versuch in range(6):
                # gleiche Datei bei jedem Versuch (Round-Robin und Zufall zurückgesetzt), Feinstimmung nach Messung
                inst.rr = {}
                inst.rng = np.random.default_rng(m)
                x = ton_rendern(inst, m + korr, cfg['anschlag'], cfg['dauer'])
                y = pegeln(zuschneiden(x, cfg['dauer'] + 0.3), ziel)
                f, _ = ST.f0_genau(y[int(0.03 * S.SR):int(min(0.5, cfg['dauer']) * S.SR)], ST.hz(m), nur_grundton=inh)
                c = ST.cent(f, m) if f else 0.0
                if best is None or abs(c) < abs(best[0]):
                    best = (c, y, korr)
                if abs(c) <= 3.0:
                    break
                korr -= 0.7 * c / 100.0                     # gedämpft nachstimmen (Messung schwankt bei manchen Dateien)
            c, y, korr = best
            # Schwankung der Tonhöhe im gehaltenen Teil (Fenster 80 ms): größte Abweichung vom Mittel in Cent
            sw = []
            for a in np.arange(0.06, max(0.07, min(cfg['dauer'], 1.0) - 0.08), 0.04):
                g, _ = ST.f0_genau(y[int(a * S.SR):int((a + 0.08) * S.SR)], ST.hz(m), nur_grundton=inh, teiltoene=4)
                if g:
                    sw.append(ST.cent(g, m))
            schw = round(float(max(abs(v - np.median(sw)) for v in sw)), 1) if len(sw) > 2 else None
            eintraege[dateiname(m)] = dict(midi=m, ton=name(m), y=y, cent=round(c, 1) if f else None,
                                          nachgestimmt=round(korr * 100, 1) if korr else None, schwankung=schw)
        quelle, lizenz, nennung = lz[3], lz[1], lz[2]
    else:
        for t, (rel, dauer) in cfg['toene'].items():
            y = pegeln(zuschneiden(sample_laden(rel), dauer), ziel)
            eintraege[t] = dict(y=y, quelle_datei=rel)
        quelle = 'VSCO 2 CE: ' + ', '.join(r for r, _ in cfg['toene'].values())
        lizenz, nennung = 'CC0 1.0', VSCO_NENNUNG
    toene = {}
    for t, d in eintraege.items():
        pfad = os.path.join(ZIEL, ordner, t + '.mp3')
        schreiben(d['y'], pfad, cfg['kbps'])
        dek, roh = dekodiert(pfad), dekodiert(pfad, roh=True)
        toene[t] = {k: v for k, v in dict(
            datei=os.path.relpath(pfad, ZIEL), ton=d.get('ton'), midi=d.get('midi'), stimmung_cent=d.get('cent'),
            nachgestimmt_cent=d.get('nachgestimmt'), schwankung_cent=d.get('schwankung'),
            vorlauf_ms=round(einsatz(dek) / S.SR * 1000, 1), vorlauf_roh_ms=round(einsatz(roh) / S.SR * 1000, 1),
            dauer_s=round(len(dek) / S.SR, 3), groesse=os.path.getsize(pfad),
            lautheit_m_max=round(m_max(dek), 1),
            spitze_db=round(20 * math.log10(np.abs(dek).max() + 1e-12), 1),
            anteil_ueber_150hz_db=ueber_150(dek)).items() if v is not None}
    e = {'art': art, 'toene': toene, 'quelle': quelle, 'lizenz': lizenz, 'nennung': nennung,
         'groesse_gesamt': sum(t['groesse'] for t in toene.values()), 'bitrate_kbit': cfg['kbps'],
         'lautheit_ziel_m_max': ziel, 'hinweis': cfg.get('hinweis', '')}
    if art == 'melodie':
        e['tonumfang'] = [name(cfg['von']), name(cfg['bis'])]
        e['dateinamen'] = 'Ton in deutscher Schreibung ohne „#“: c cis d dis e f fis g gis a ais h + Oktave (c5 = MIDI 72)'
    if 'akt' in cfg:
        e['akt'] = cfg['akt']
    return e


def folge(sid, ordner, versatz, art='legato', ausklang=1.0):
    """Katalogmelodie eines Stücks aus Einzeltönen (ordner relativ zu audio/spiel), um versatz Halbtöne verschoben."""
    import notentext as NT
    st = NT.lade(sid)
    k = st['katalog']
    spv = 60.0 / st['tempo']['render']
    buf = np.zeros(int((sum(d for _, d in k['noten']) * k['viertel_je_einheit'] * spv + 3.0) * S.SR))
    t = 0.1
    for ton, d in k['noten']:
        x = dekodiert(os.path.join(ZIEL, ordner, dateiname(NT.midi_name(ton) + versatz) + '.mp3'))
        dd = d * k['viertel_je_einheit'] * spv
        lang = dd + 0.05 if art == 'legato' else 0.6 * dd
        if lang * S.SR < len(x):
            x = x[:int(lang * S.SR)].copy()
            n = min(len(x), int(0.05 * S.SR))
            x[-n:] *= np.linspace(1, 0, n)
        i = int(t * S.SR)
        buf[i:i + len(x)] += x[:len(buf) - i]
        t += dd
    return buf[:int((t + ausklang) * S.SR)]


def probe_kontrabass():
    pause = np.zeros(int(0.7 * S.SR))
    teile = []
    for ordner in ('spaeter/kontrabass-gezupft', 'spaeter/kontrabass-gestrichen'):
        for sid in ('walzer', 'marsch'):
            teile += [folge(sid, ordner, -24, 'legato' if 'gestrichen' in ordner else 'abgesetzt'), pause]
    schreiben(np.concatenate(teile), os.path.join(ZIEL, 'probe-kontrabass.mp3'), 64)
    teile = []
    for sid in ('walzer', 'marsch'):
        teile += [folge(sid, 'floete', 0), pause, folge(sid, 'spaeter/kontrabass-gestrichen', -24), pause, pause]
    schreiben(np.concatenate(teile), os.path.join(ZIEL, 'probe-hoch-tief.mp3'), 64)


def probe(index):
    """Walzer-Katalogmelodie aus Glockenspiel-Einzeltönen; Marsch-Orchester mit Triangel auf eins, Tamburin auf zwei."""
    import notentext as NT
    st = NT.lade('walzer')
    k = st['katalog']
    spv = 60.0 / st['tempo']['render']                     # Sekunden je Viertel wie im Stück
    out = np.zeros(int(12 * S.SR))
    t = 0.2
    for ton, d in k['noten']:
        m = NT.midi_name(ton) + 12                         # eine Oktave über der Katalog-Lage (Glockenspiel-Lage)
        x = dekodiert(os.path.join(ZIEL, 'glockenspiel', dateiname(m) + '.mp3'))
        i = int(t * S.SR)
        out[i:i + len(x)] += x[:len(out) - i]
        t += d * k['viertel_je_einheit'] * spv
    out = out[:int((t + 1.5) * S.SR)]
    schreiben(out, os.path.join(ZIEL, 'probe-glockenspiel.mp3'), 64)
    # Klavier: Walzer- und Marsch-Katalogmelodie in der Katalog-Lage, aus den Einzeltönen
    teile = []
    for sid in ('walzer', 'marsch'):
        st = NT.lade(sid)
        k = st['katalog']
        spv = 60.0 / st['tempo']['render']
        dauer = sum(d for _, d in k['noten']) * k['viertel_je_einheit'] * spv + 2.0
        buf = np.zeros(int(dauer * S.SR))
        t = 0.1
        for ton, d in k['noten']:
            x = dekodiert(os.path.join(ZIEL, 'klavier', dateiname(NT.midi_name(ton)) + '.mp3'))
            # der nächste Ton dämpft den vorigen (wie beim Spielen mit einem Finger): Ton nach seiner Dauer kurz ausblenden
            lang = int((d * k['viertel_je_einheit'] * spv + 0.08) * S.SR)
            x = x[:lang].copy()
            n = min(len(x), int(0.08 * S.SR))
            x[-n:] *= np.linspace(1, 0, n)
            i = int(t * S.SR)
            buf[i:i + len(x)] += x[:len(buf) - i]
            t += d * k['viertel_je_einheit'] * spv
        teile += [buf[:int((t + 1.2) * S.SR)], np.zeros(int(0.8 * S.SR))]
    schreiben(np.concatenate(teile), os.path.join(ZIEL, 'probe-klavier.mp3'), 64)
    # Flöte: Walzer und Marsch in der Katalog-Lage, erst gebunden (Ton bis zum nächsten, kurz überblendet), dann abgesetzt
    teile = []
    for art in ('legato', 'abgesetzt'):
        for sid in ('walzer', 'marsch'):
            st = NT.lade(sid)
            k = st['katalog']
            spv = 60.0 / st['tempo']['render']
            buf = np.zeros(int((sum(d for _, d in k['noten']) * k['viertel_je_einheit'] * spv + 2.0) * S.SR))
            t = 0.1
            for ton, d in k['noten']:
                x = dekodiert(os.path.join(ZIEL, 'floete', dateiname(NT.midi_name(ton)) + '.mp3'))
                dd = d * k['viertel_je_einheit'] * spv
                lang = dd + 0.03 if art == 'legato' else 0.6 * dd
                if lang * S.SR < len(x):                    # wie in der Ansicht: kürzen mit Ausblendung
                    x = x[:int(lang * S.SR)].copy()
                    n = min(len(x), int(0.05 * S.SR))
                    x[-n:] *= np.linspace(1, 0, n)
                i = int(t * S.SR)
                buf[i:i + len(x)] += x[:len(buf) - i]
                t += dd
            teile += [buf[:int((t + 1.0) * S.SR)], np.zeros(int(0.6 * S.SR))]
    schreiben(np.concatenate(teile), os.path.join(ZIEL, 'probe-floete.mp3'), 64)
    z = json.load(open(os.path.join(WURZEL, 'audio', 'stuecke', 'zeiten.json'), encoding='utf-8'))
    f = 'marsch/marsch-orchester-1-16.mp3'
    x = dekodiert(os.path.join(WURZEL, 'audio', 'stuecke', f))
    tri = dekodiert(os.path.join(ZIEL, 'triangel', 'offen.mp3'))
    tam = dekodiert(os.path.join(ZIEL, 'tamburin', 'schlag.mp3'))
    for takt, zz, s in z[f]['zaehlzeiten']:
        h = tri if zz == 1 else (tam if zz == 2 else None)
        if h is None or s < 0:
            continue
        i = int(s * S.SR)
        n = min(len(h), len(x) - i)
        if n > 0:
            x[i:i + n] += h[:n]
    x *= 10 ** (-1 / 20) / max(1e-9, np.abs(x).max())
    schreiben(x, os.path.join(ZIEL, 'probe-schlagwerk.mp3'), 96)


def main(a):
    os.makedirs(ZIEL, exist_ok=True)
    p_idx = os.path.join(ZIEL, 'index.json')
    idx = json.load(open(p_idx, encoding='utf-8')) if os.path.exists(p_idx) else {'format': 1, 'instrumente': {}}
    welche = {}
    if 'akt1' in a or 'alle' in a:
        welche.update({k: (v, k) for k, v in AKT1.items()})
    if 'spaeter' in a or 'alle' in a:
        welche.update({k: (v, os.path.join('spaeter', k)) for k, v in SPAETER.items()})
    for k, (cfg, ordner) in welche.items():
        e = instrument_bauen(k, cfg, ordner)
        idx['instrumente'][k] = e
        ts = e['toene'].values()
        print(f"{k:18s} {len(e['toene']):3d} Dateien  {e['groesse_gesamt'] / 1024:6.0f} KB  Vorlauf "
              f"{min(t['vorlauf_ms'] for t in ts)}–{max(t['vorlauf_ms'] for t in ts)} ms (roh {max(t['vorlauf_roh_ms'] for t in ts)} ms)  "
              f"Lautheit {min(t['lautheit_m_max'] for t in ts)}…{max(t['lautheit_m_max'] for t in ts)}  "
              + (f"Stimmung {min(t['stimmung_cent'] for t in ts)}…{max(t['stimmung_cent'] for t in ts)} Cent" if e['art'] == 'melodie' else ''))
    idx['hinweis'] = ('Je Ton eine MP3 (Mono, 44,1 kHz). vorlauf_ms: Zeit bis zum Einsatz in der dekodierten Datei '
                      '(Decoder mit Gapless-Auswertung wie ffmpeg, Chrome, Firefox); vorlauf_roh_ms ohne diese Auswertung '
                      '(LAME-Vorlauf 1105 Abtastwerte + Decoder). Lautheit: höchste Momentan-Lautheit (LUFS, 400 ms).')
    S.cache_speichern()
    json.dump(idx, open(p_idx, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if '--probe' in a:
        probe(idx)


if __name__ == '__main__':
    main(sys.argv[1:] or ['akt1', '--probe'])
