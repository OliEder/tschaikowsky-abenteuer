"""Instrumente der Klangwerkstatt: Name -> Zonen (Sample-Dateien) und Spielparameter, dazu Herkunft und Lizenz.

Ein Notentext nennt je Stimme ein Instrument (z. B. „Klarinette 1“). Ein Profil kann Stimmen auf andere Instrumente
legen (z. B. „Celesta“, „Klavier rechts“). Jedes Instrument hat eigene Round-Robin-Zähler; Instrumente mit gleichem
Zonensatz (Klarinette 1 und 2) teilen nur die Zonen.

Lizenzen (Nachweise im README):
  VSCO 2 CE                         CC0 1.0 (Nennung erbeten: Versilian Studios / Sam Gossner, Simon Dalzell)
  Sonatina Symphonic Orchestra      CC Sampling Plus 1.0, Nennung + Hinweis auf Bearbeitung nötig
  stamperadam (Freesound 6166)      CC0 (Celesta)
  Virtual Playing Orchestra (-PB)   Bearbeitung durch Paul Battersby; Ursprung je Datei (siehe QUELLEN)
"""
import os, re
import sampler as S

S_ = '01 String/'
W_ = '03 Woodwind/'

# Lizenzgruppen: Schlüssel -> (Lizenz, Nennung)
LIZENZ = {
    'vsco': ('CC0 1.0', 'VSCO 2 Community Edition, Versilian Studios (Sam Gossner, Simon Dalzell), CC0'),
    'sso': ('CC Sampling Plus 1.0', 'Sonatina Symphonic Orchestra (Mattias Westlund / Peter Eastman), '
                                    'CC Sampling Plus 1.0, https://creativecommons.org/licenses/sampling+/1.0/ – bearbeitet'),
    'vcsl': ('CC0 1.0', 'Gitarre (Strumstick): Versilian Community Sample Library (VCSL), Versilian Studios (Sam Gossner), CC0, github.com/sgossner/VCSL'),
    'stamperadam': ('CC0 1.0', 'Celesta: stamperadam (freesound.org, Pack 6166), CC0'),
    'vocalset': ('CC BY 4.0', 'Summen (Solostimme): VocalSet, J. Wilkins, P. Seetharaman, A. Wahl, B. Pardo (2018), CC BY 4.0, https://zenodo.org/records/1442513 – Einzeltöne ausgeschnitten und bearbeitet'),
    'sso-direkt': ('CC Sampling Plus 1.0', 'Sonatina Symphonic Orchestra, Mattias Westlund (Dateien unverändert aus github.com/peastman/sso), '
                                     'CC Sampling Plus 1.0, https://creativecommons.org/licenses/sampling+/1.0/ – belegt'),
    'unklar': ('unklar', 'Englischhorn aus DS Orchestra Complete, von Virtual Playing Orchestra (Paul Battersby) bearbeitet, vermutlich Philharmonia Orchestra (nicht belegt; siehe berichte/ds-orchestra-herkunft.md)'),
}

# Instrument -> (Lizenzgruppe, Beschreibung der Dateien)
QUELLEN = {}


def _q(name, gruppe, text):
    QUELLEN[name] = (gruppe, text)


def _stacc(sus, stc):
    for z in stc:
        z['art'] = 'stacc'
    return sus + stc


_zcache = {}


def _z(key, fn):
    if key not in _zcache:
        _zcache[key] = fn()
    return _zcache[key]


def _original(zs):
    """Zonen eines DS-Presets auf die Originaldateien der belegten Quelle umstellen (VSCO 2 CE bzw. Sonatina, von GitHub
    nach ../dl/vsco und ../dl/sso/vergleich geladen, siehe lizenz.py). Zonenplan (Grundton, Anschlagbereich) wie im Preset,
    Tonhöhe an der Originaldatei gemessen. Grund (16.12.2026): Einige „-PB“-Dateien in „DS Orchestra Complete“ sind von
    Virtual Playing Orchestra bearbeitet (gekürzt, geschleift, nachgestimmt) und mit der Quelle nicht deckungsgleich."""
    import lizenz as LZ
    out = []
    for z in zs:
        q = LZ.quelle(os.path.relpath(z['pfad'], S.BIB))
        if q is None:
            raise FileNotFoundError(f"keine Quelldatei zu {z['pfad']} (lizenz.py)")
        gem, quelle = S.tonhoehe(q[2], z['preset_root'])
        if 'unsicher' in quelle:
            gem, quelle = z['root'], 'wie DS-Datei (Messung am Original unsicher)'
        out.append(dict(z, pfad=q[2], root=gem, quelle=quelle,
                        herkunft=('VSCO 2 CE: ' if q[0] == 'VSCO 2 CE' else 'Sonatina Symphonic Orchestra: ') + q[1].split('Sonatina Symphonic Orchestra/')[-1]))
    return out


def _preset_vertrauen(zs):
    """Bei Presets, deren Grundtöne stimmen (Klavier, Celli-Pizzicato), einzelne Fehlmessungen (Oktav- oder
    Teiltonfehler der Autokorrelation) durch den Preset-Grundton ersetzen."""
    for z in zs:
        if abs(z['root'] - z['preset_root']) > 0.7:
            z['root'] = float(z['preset_root'])
            z['quelle'] = 'Preset (Messung verworfen)'
    return zs


def _lage_soft(n):
    return (1, 84) if 'soft' in n else (85, 127)


def celesta_zonen():
    """DS-Celesta (stamperadam, CC0, über VPO). Oktave aus dem Preset (rootNote − 12), Feinstimmung gemessen."""
    zs = S.zonen_ds('04 Keys/03 Celesta.dspreset', lagen=_lage_soft)
    for z in zs:
        soll = z['preset_root'] - 12
        z['root'] += 12 * round((soll - z['root']) / 12)
        if abs(z['root'] - soll) > 0.6:
            z['root'] = float(soll)
    return zs


def glock_zonen():
    """VSCO-2-CE-Glockenspiel (glock_medium_<Ton>.wav): klingt eine Oktave über dem Namen (Name C5 -> C6, gemessen
    1054 Hz). Die Autokorrelation versagt beim unharmonischen Klang; die Feinstimmung kommt daher aus der stärksten
    Spektralspitze in ±80 Cent um den erwarteten Grundton (etwa +10 bis +15 Cent)."""
    import numpy as np
    out = []
    ordner = os.path.join(S.VSCO, 'Percussion/Glock')
    for name in sorted(os.listdir(ordner)):
        if not name.endswith('.wav'):
            continue
        ton = name.split('_')[-1][:-4]
        erw = 12 * (int(ton[-1]) + 1) + S.NOTE[ton[0]] + (1 if '#' in ton else 0) + 12
        p = os.path.join(ordner, name)
        x = S.roh_laden(p).mean(axis=1)
        k = int(np.argmax(np.abs(x)))
        seg = x[k + 500:k + 500 + 8192]
        X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), 65536))
        fr = np.fft.rfftfreq(65536, 1 / S.SR)
        f0 = 440 * 2 ** ((erw - 69) / 12)
        m = (fr > f0 * 2 ** (-0.8 / 12)) & (fr < f0 * 2 ** (0.8 / 12))
        fp = fr[m][int(np.argmax(X[m]))]
        root = 69 + 12 * np.log2(fp / 440)
        out.append(dict(pfad=p, root=float(root), vlo=1, vhi=127, preset_root=erw,
                        quelle='Spektralspitze', herkunft=S.herkunft(p)))
    return out


def _bauen():
    """Instanzname -> Funktion, die ein frisches Instrument liefert."""
    B = {}
    # ------------------------------------------------ Arabischer Tanz (unverändert aus rendern_ar.py)
    B['Violinen 1'] = lambda: S.Instrument('Violinen 1', _z('vl1', lambda: S.zonen_ds(S_ + '01 1st Violin/03 1st Violin Section - Sustain.dspreset')),
                                           gain_db=0, pan=-0.45, release=0.18, einsatz_db=-14, einblenden=0.03, bus='streicher')
    _q('Violinen 1', 'sso', '1st-violins-sus-*.wav (DS, aus SSO)')
    B['Violinen 2'] = lambda: S.Instrument('Violinen 2', _z('vl2', lambda: _stacc(
        S.zonen_ds(S_ + '02 2nd Violin/03 2nd Violin Section - Sustain.dspreset'),
        S.zonen_ds(S_ + '02 2nd Violin/01 2nd Violin Section - Staccato.dspreset'))),
        gain_db=0, pan=-0.15, release=0.18, einsatz_db=-14, einblenden=0.03, bus='streicher')
    _q('Violinen 2', 'sso', '2nd-violins-sus/-stc-*.wav (DS, aus SSO, bearbeitet von VPO)')
    B['Bratschen'] = lambda: S.Instrument('Bratschen', _z('va', lambda: _stacc(
        _original(S.zonen_ds(S_ + '03 Viola/03 Viola Section - Sustain.dspreset', filter_=lambda n: n.startswith('ViolaEns'))),
        _original(S.zonen_ds(S_ + '03 Viola/01 Viola Section - Staccato.dspreset')))),
        gain_db=0, pan=0.2, release=0.12, einsatz_db=-16, einblenden=0.012, bus='streicher')
    _q('Bratschen', 'vsco', 'Strings/Viola Section/susvib, spic (VSCO 2 CE, Originaldateien; Zonenplan des DS-Presets)')
    B['Celli'] = lambda: S.Instrument('Celli', _z('vc', lambda: _stacc(
        S.zonen_vsco_ordner('Strings/Cello Section/susvib', {'v1': (1, 80), 'v3': (81, 127)}),
        _original(S.zonen_ds(S_ + '04 Cello/01 Cello Section - Staccato.dspreset')))),
        gain_db=0, pan=0.4, release=0.12, einsatz_db=-16, einblenden=0.012, bus='streicher')
    _q('Celli', 'vsco', 'Strings/Cello Section/susvib, spic (VSCO 2 CE, Originaldateien)')
    B['Kontrabässe'] = lambda: S.Instrument('Kontrabässe', _z('kb', lambda: S.zonen_ds(S_ + '05 Double Bass/03 Double Bass Section - Sustain.dspreset')),
                                            gain_db=0, pan=0.5, release=0.4, einsatz_db=-14, einblenden=0.15, bus='streicher')
    _q('Kontrabässe', 'sso', 'basses-sus-*.wav (DS, aus SSO)')
    ob = lambda: _z('ob', lambda: S.zonen_vsco_ordner('Woodwinds/Oboe/Sus', {'v1': (1, 80), 'v3': (81, 127)}))
    B['Oboe'] = lambda: S.Instrument('Oboe', ob(), gain_db=0, pan=0.05, release=0.12, einsatz_db=-18, einblenden=0.008)
    B['Oboe 2'] = lambda: S.Instrument('Oboe 2', ob(), gain_db=0, pan=0.12, release=0.12, einsatz_db=-18, einblenden=0.008)
    _q('Oboe', 'vsco', 'Woodwinds/Oboe/Sus (VSCO 2 CE)'); _q('Oboe 2', 'vsco', 'Woodwinds/Oboe/Sus (VSCO 2 CE)')
    B['Englischhorn'] = lambda: S.Instrument('Englischhorn', _z('eh', lambda: S.zonen_ds(W_ + '03 Double Reeds/07 English Horn - Sustain.dspreset')),
                                             gain_db=0, pan=0.15, release=0.12, einsatz_db=-18, einblenden=0.008)
    _q('Englischhorn', 'unklar', 'english_horn-*-PB-loop.wav (DS/VPO)')

    def eh_sso():
        ordner = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dl', 'sso', 'cor-anglais')
        namen = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}
        out = []
        for f in sorted(os.listdir(ordner)):
            mm = re.match(r'cor_anglais-([a-g])(#?)(\d)\.wav$', f)
            if not mm:
                continue
            erw = 12 * (int(mm.group(3)) + 1) + namen[mm.group(1)] + (1 if mm.group(2) else 0)
            pfad = os.path.join(ordner, f)
            gem, quelle = S.tonhoehe(pfad, erw)
            out.append(dict(pfad=pfad, root=gem if 'unsicher' not in quelle else float(erw), vlo=1, vhi=127, preset_root=erw,
                            quelle=quelle, herkunft='Sonatina Symphonic Orchestra: Samples/Cor Anglais/' + f))
        return out
    B['Englischhorn SSO'] = lambda: S.Instrument('Englischhorn SSO', _z('eh_sso', eh_sso), gain_db=0, pan=0.15, release=0.12,
                                                 einsatz_db=-18, einblenden=0.008)
    _q('Englischhorn SSO', 'sso-direkt', 'Samples/Cor Anglais cor_anglais-*.wav (Sonatina, GitHub peastman/sso; in dl/sso/cor-anglais)')
    kl = lambda: _z('kl', lambda: S.zonen_vsco_ordner('Woodwinds/Clarinet/susLong', {'v2': (1, 84), 'v3': (85, 127)}))
    B['Klarinette 1'] = lambda: S.Instrument('Klarinette 1', kl(), gain_db=0, pan=-0.12, release=0.12, einsatz_db=-18, einblenden=0.008)
    B['Klarinette 2'] = lambda: S.Instrument('Klarinette 2', kl(), gain_db=0, pan=-0.05, release=0.12, einsatz_db=-18, einblenden=0.008)
    _q('Klarinette 1', 'vsco', 'Woodwinds/Clarinet/susLong (VSCO 2 CE)'); _q('Klarinette 2', 'vsco', 'Woodwinds/Clarinet/susLong (VSCO 2 CE)')
    B['Bassklarinette'] = lambda: S.Instrument('Bassklarinette', _z('bkl', lambda: _original(S.zonen_ds(W_ + '02 Single Reeds/02 Bass Clarinet - Sustain.dspreset'))),
                                               gain_db=0, pan=-0.05, release=0.12, einsatz_db=-18, einblenden=0.008)
    _q('Bassklarinette', 'sso-direkt', 'Samples/Bass Clarinet bass_clarinet-*.wav (Sonatina, GitHub peastman/sso; in dl/sso/vergleich)')
    fg = lambda: _z('fg', lambda: S.zonen_ds(W_ + '03 Double Reeds/02 Bassoon - Sustain.dspreset', filter_=lambda n: n.endswith('-PB-loop.wav')))
    B['Fagott 1'] = lambda: S.Instrument('Fagott 1', fg(), gain_db=0, pan=0.08, release=0.12, einsatz_db=-18, einblenden=0.008)
    B['Fagott 2'] = lambda: S.Instrument('Fagott 2', fg(), gain_db=0, pan=0.15, release=0.12, einsatz_db=-18, einblenden=0.008)
    _q('Fagott 1', 'sso', 'bassoon-*-PB-loop.wav (DS, aus SSO)'); _q('Fagott 2', 'sso', 'bassoon-*-PB-loop.wav (DS, aus SSO)')
    fl = lambda: _z('fl', lambda: _original(S.zonen_ds(W_ + '01 Flutes/04 Flute Solo - Sustain 1.dspreset')))
    for k, p in (('Flöte 1', -0.2), ('Flöte 2', -0.15), ('Flöte 3', -0.1)):
        B[k] = (lambda k=k, p=p: S.Instrument(k, fl(), gain_db=0, pan=p, release=0.12, einsatz_db=-18, einblenden=0.008))
        _q(k, 'vsco', 'Woodwinds/Flute/susvib LDFlute_susvib_* (VSCO 2 CE, Originaldateien; Zonenplan des DS-Presets)')

    def tamb():
        tz = S.perc_zonen('05 Percussion/02 Untuned Percussion/11 Percussion Set 2.dspreset', r'^Tamb1-Hit_v[12]_rr[12]')
        for z in tz:
            z['art'] = 'schlag' if '_v2_' in z['name'] else 'wirbel'
        return tz
    B['Tamburin'] = lambda: S.Instrument('Tamburin', _z('tamb', tamb), gain_db=0, pan=0.3, einmal=True, max_s=1.2, bus='schlag', vel_exp=1.6)
    _q('Tamburin', 'vsco', 'Tamb1-Hit (DS, aus VSCO 2 CE)')

    # ------------------------------------------------ weitere Orchesterinstrumente (CC0 bevorzugt)
    hn = lambda: _z('hn', lambda: S.zonen_vsco_ordner('Brass/F Horn/sus', {'v1': (1, 70), 'v2': (71, 100), 'v3': (101, 127)}))
    for k, p in (('Horn 1', 0.25), ('Horn 2', 0.3), ('Horn 3', 0.35), ('Horn 4', 0.4)):
        B[k] = (lambda k=k, p=p: S.Instrument(k, hn(), gain_db=0, pan=p, release=0.2, einsatz_db=-16, einblenden=0.02, bus='blech'))
        _q(k, 'vsco', 'Brass/F Horn/sus (VSCO 2 CE)')
    tp = lambda: _z('tp', lambda: _stacc(S.zonen_vsco_ordner('Brass/Trumpet/sus', {'v1': (1, 84), 'v3': (85, 127)}),
                                         S.zonen_vsco_ordner('Brass/Trumpet/stac', {'v2': (1, 84), 'v3': (85, 127)})))
    for k, p in (('Trompete 1', 0.1), ('Trompete 2', 0.15)):
        B[k] = (lambda k=k, p=p: S.Instrument(k, tp(), gain_db=0, pan=p, release=0.12, einsatz_db=-16, einblenden=0.006, bus='blech'))
        _q(k, 'vsco', 'Brass/Trumpet/sus, stac (VSCO 2 CE)')
    pos = lambda: _z('pos', lambda: S.zonen_vsco_ordner('Brass/Tenor Trombone/sus', {'v1': (1, 84), 'v2': (85, 127)}))
    B['Posaunen'] = lambda: S.Instrument('Posaunen', pos(), gain_db=0, pan=0.35, release=0.15, einsatz_db=-16, einblenden=0.008, bus='blech')
    _q('Posaunen', 'vsco', 'Brass/Tenor Trombone/sus (VSCO 2 CE)')
    fgv = lambda: _z('fgv', lambda: S.zonen_vsco_ordner('Woodwinds/Bassoon/sus', {'v1': (1, 84), 'v2': (85, 127)}))
    B['Fagotte'] = lambda: S.Instrument('Fagotte', fgv(), gain_db=0, pan=0.12, release=0.14, einsatz_db=-18, einblenden=0.01)
    _q('Fagotte', 'vsco', 'Woodwinds/Bassoon/sus (VSCO 2 CE)')
    flv = lambda: _z('flv', lambda: S.zonen_vsco_ordner('Woodwinds/Flute/susNV', {'v1': (1, 84), 'v3': (85, 127)}))
    B['Flöten'] = lambda: S.Instrument('Flöten', flv(), gain_db=0, pan=-0.2, release=0.1, einsatz_db=-14, einblenden=0.004)
    _q('Flöten', 'vsco', 'Woodwinds/Flute/susNV (VSCO 2 CE)')
    pic = lambda: _z('pic', lambda: S.zonen_vsco_ordner('Woodwinds/Piccolo/Sus', {'sustain1': (1, 127)},
                                                        muster=r'_([A-G]#?)(\d)_(sustain1)', oktave_plus=2))
    def orgel(sub, praefix, nummern, versatz):
        out = []
        for n in nummern:
            pfad = os.path.join(S.VSCO, 'Keys/Organ', sub, praefix.format(n))
            erw = n + versatz
            gem, quelle = S.tonhoehe(pfad, erw)
            if 'unsicher' in quelle:
                gem = float(erw)
            out.append(dict(pfad=pfad, root=gem, vlo=1, vhi=127, preset_root=erw, quelle=quelle, herkunft=S.herkunft(pfad)))
        return out
    B['Orgel leise'] = lambda: S.Instrument('Orgel leise', _z('orgq', lambda: orgel('Quiet', 'NT5_Man3Quiet_{:03d}_rr1.wav', range(122, 183, 3), -86)),
                                            gain_db=0, pan=0.0, release=0.12, einsatz_db=-24, einblenden=0.006)
    _q('Orgel leise', 'vsco', 'Keys/Organ/Quiet NT5_Man3Quiet (VSCO 2 CE; Ivy Audio, Simon Dalzell)')
    B['Orgel laut'] = lambda: S.Instrument('Orgel laut', _z('orgl', lambda: orgel('Loud', 'Rode_Man3Open_{:02d}.wav', range(1, 62, 3), 35)),
                                           gain_db=0, pan=0.0, release=0.12, einsatz_db=-24, einblenden=0.006)
    _q('Orgel laut', 'vsco', 'Keys/Organ/Loud Rode_Man3Open (VSCO 2 CE; Ivy Audio, Simon Dalzell)')
    tri = lambda: S.geraeusch_zonen([(os.path.join(S.VSCO, 'Percussion/temp', f), a, b) for f, a, b in
                                     (('Triangle3-Hit_v1_rr1_Sum.wav', 1, 70), ('Triangle3-Hit_v1_rr2_Sum.wav', 1, 70),
                                      ('Triangle3-Hit_v2_rr1_Sum.wav', 71, 127), ('Triangle3-Hit_v2_rr2_Sum.wav', 71, 127))])
    B['Triangel'] = lambda: S.Instrument('Triangel', tri(), gain_db=-4, pan=0.25, einmal=True, max_s=2.5, bus='schlag', vel_exp=1.4)
    _q('Triangel', 'vsco', 'Percussion/temp/Triangle3-Hit (VSCO 2 CE)')
    tuba = lambda: _z('tuba', lambda: S.zonen_vsco_ordner('Brass/Tuba/sus', {'v1': (1, 64), 'v2': (65, 100), 'v3': (101, 127)}))
    B['Tuba'] = lambda: S.Instrument('Tuba', tuba(), gain_db=0, pan=0.15, release=0.15, einsatz_db=-18, einblenden=0.01, bus='blech')
    _q('Tuba', 'vsco', 'Brass/Tuba/sus (VSCO 2 CE)')

    def pauke():
        # fünf Kessel mit je einer Tonhöhe; Grundton aus dem Teiltonmuster 1 : 1,5 : 2 gemessen (16.12.2026), der Sampler
        # verschiebt auf den geforderten Ton (meist ±1–2 Halbtöne)
        o = os.path.join(S.VSCO, 'Percussion/Timpani')
        roots = {1: 41.46, 2: 46.81, 3: 49.5, 4: 52.5, 5: 54.4}
        out = []
        for k, r in roots.items():
            for lage, (a, b) in (('v1', (1, 80)), ('v3', (81, 127))):
                f = os.path.join(o, f'Timpani{k}_Hit_{lage}_rr1_Sum.wav')
                if os.path.exists(f):
                    out.append(dict(pfad=f, root=r, vlo=a, vhi=b, preset_root=round(r), quelle='gemessen (Teiltonmuster)',
                                    herkunft=S.herkunft(f)))
        return out
    B['Pauke'] = lambda: S.Instrument('Pauke', _z('pauke', pauke), gain_db=0, pan=0.0, einmal=True, max_s=2.0, bus='schlag', vel_exp=1.5)
    _q('Pauke', 'vsco', 'Percussion/Timpani Timpani1–5_Hit (VSCO 2 CE), auf den geforderten Ton verschoben')
    B['Piccolo'] = lambda: S.Instrument('Piccolo', pic(), gain_db=0, pan=-0.25, release=0.08, einsatz_db=-14, einblenden=0.004)
    _q('Piccolo', 'vsco', 'Woodwinds/Piccolo/Sus (VSCO 2 CE; klingend g5–g7, fünf Zonen)')
    B['Oboen'] = lambda: S.Instrument('Oboen', ob(), gain_db=0, pan=0.05, release=0.1, einsatz_db=-16, einblenden=0.006)
    _q('Oboen', 'vsco', 'Woodwinds/Oboe/Sus (VSCO 2 CE)')
    B['Klarinetten'] = lambda: S.Instrument('Klarinetten', kl(), gain_db=0, pan=-0.1, release=0.1, einsatz_db=-16, einblenden=0.006)
    _q('Klarinetten', 'vsco', 'Woodwinds/Clarinet/susLong (VSCO 2 CE)')
    vlv = lambda: _z('vlv', lambda: _stacc(S.zonen_vsco_ordner('Strings/Violin Section/susVib', {'v1': (1, 84), 'v2': (85, 127)}),
                                           S.zonen_vsco_ordner('Strings/Violin Section/Spic', {'v1': (1, 84), 'v2': (85, 127)})))
    # Streichersektion (Marsch, Walzer): lange Schleifen-Überblendung, zwei Samples je Ton (±2,5 Cent, 9 ms versetzt),
    # Anstrichgeräusch, An- und Abschwellen langer Töne, Verschiebung höchstens 2 Halbtöne
    SEK = dict(release=0.28, einsatz_db=-12, einblenden=0.035, bus='streicher', xf=0.25, bogen_db=-24.0, schwellen=True,
               schichten=2, verstimmung_cent=5.0)

    def sek(name, zonen, pan):
        i = S.Instrument(name, zonen, gain_db=0, pan=pan, **SEK)
        i.max_shift = 2.0
        return i
    B['Violinen'] = lambda: sek('Violinen', vlv(), -0.35)
    B['Violinen II'] = lambda: sek('Violinen II', vlv(), -0.15)
    B['Bratschen (Sektion)'] = lambda: sek('Bratschen (Sektion)', _z('va', lambda: _stacc(
        _original(S.zonen_ds(S_ + '03 Viola/03 Viola Section - Sustain.dspreset', filter_=lambda n: n.startswith('ViolaEns'))),
        _original(S.zonen_ds(S_ + '03 Viola/01 Viola Section - Staccato.dspreset')))), 0.2)
    B['Celli (Sektion)'] = lambda: sek('Celli (Sektion)', _z('vc', lambda: _stacc(
        S.zonen_vsco_ordner('Strings/Cello Section/susvib', {'v1': (1, 80), 'v3': (81, 127)}),
        _original(S.zonen_ds(S_ + '04 Cello/01 Cello Section - Staccato.dspreset')))), 0.4)
    _q('Bratschen (Sektion)', 'vsco', 'Strings/Viola Section/susvib, spic (VSCO 2 CE, Originaldateien; Zonenplan des DS-Presets)')
    _q('Celli (Sektion)', 'vsco', 'Strings/Cello Section/susvib, spic (VSCO 2 CE, Originaldateien)')
    _q('Violinen', 'vsco', 'Strings/Violin Section/susVib, Spic (VSCO 2 CE)'); _q('Violinen II', 'vsco', 'Strings/Violin Section/susVib, Spic (VSCO 2 CE)')
    vpz = lambda: _z('vpz', lambda: S.zonen_vsco_ordner('Strings/Violin Section/Pizz', {'v1': (1, 84), 'v2': (85, 127)}))
    B['Violinen pizz'] = lambda: S.Instrument('Violinen pizz', vpz(), gain_db=0, pan=-0.35, einmal=True, max_s=1.0, einsatz_db=-24, bus='streicher')
    B['Violinen II pizz'] = lambda: S.Instrument('Violinen II pizz', vpz(), gain_db=0, pan=-0.12, einmal=True, max_s=1.0, einsatz_db=-24, bus='streicher')
    _q('Violinen pizz', 'vsco', 'Strings/Violin Section/Pizz (VSCO 2 CE)'); _q('Violinen II pizz', 'vsco', 'Strings/Violin Section/Pizz (VSCO 2 CE)')
    vapz = lambda: _z('vapz', lambda: S.zonen_vsco_ordner('Strings/Viola Section/pizz', {'v1': (1, 84), 'v2': (85, 127)}))
    B['Bratschen pizz'] = lambda: S.Instrument('Bratschen pizz', vapz(), gain_db=0, pan=0.15, einmal=True, max_s=1.0, einsatz_db=-24, bus='streicher')
    _q('Bratschen pizz', 'vsco', 'Strings/Viola Section/pizz (VSCO 2 CE)')
    vcpz = lambda: _z('vcpz', lambda: _preset_vertrauen(S.zonen_ds(S_ + '04 Cello/02 Cello Section - Pizzicato.dspreset')))
    B['Celli pizz'] = lambda: S.Instrument('Celli pizz', vcpz(), gain_db=0, pan=0.35, einmal=True, max_s=1.4, einsatz_db=-24, bus='streicher')
    _q('Celli pizz', 'vsco', 'pizzT_* (DS, aus VSCO 2 CE)')
    kbpz = lambda: _z('kbpz', lambda: S.zonen_ds(S_ + '05 Double Bass/02 Double Bass Section - Pizzicato.dspreset'))
    B['Kontrabässe pizz'] = lambda: S.Instrument('Kontrabässe pizz', kbpz(), gain_db=0, pan=0.45, einmal=True, max_s=1.6, einsatz_db=-24, bus='streicher')
    _q('Kontrabässe pizz', 'sso', 'basses-piz-*-PB.wav (DS, aus SSO)')

    def becken():
        o = os.path.join(S.VSCO, 'Percussion')
        return S.geraeusch_zonen([(os.path.join(o, 'cymbal-crash1_mf_rr1.wav'), 1, 90),
                                  (os.path.join(o, 'cymbal-crash1_ff_rr1.wav'), 91, 127)])
    B['Becken'] = lambda: S.Instrument('Becken', _z('beck', becken), gain_db=0, pan=0.2, einmal=True, max_s=2.5, bus='schlag', vel_exp=1.6)
    _q('Becken', 'vsco', 'Percussion/cymbal-crash1 (VSCO 2 CE)')

    # ------------------------------------------------ Tasten, Stabspiele, Chor
    B['Celesta'] = lambda: S.Instrument('Celesta', _z('cel', celesta_zonen), gain_db=0, pan=0.0, release=0.45, einsatz_db=-30,
                                        einblenden=0.002, bus='holz')
    B['Celesta tief'] = lambda: S.Instrument('Celesta tief', _z('cel', celesta_zonen), gain_db=0, pan=0.05, release=0.45, einsatz_db=-30,
                                             einblenden=0.002, bus='holz')
    _q('Celesta', 'stamperadam', 'celesta Samples/*-PB.wav (DS, aus stamperadam/Freesound über VPO)')
    _q('Celesta tief', 'stamperadam', 'celesta Samples/*-PB.wav (DS, aus stamperadam/Freesound über VPO)')
    # Player_dyn3_rr1_030.wav: Korrelation mit dem VSCO-Original nur 0,87 (nicht belegt), von keiner abgenommenen Fassung benutzt: weglassen (16.12.2026)
    pf = lambda: _z('pf', lambda: _preset_vertrauen([z for z in S.zonen_ds('04 Keys/01 Grand Piano.dspreset') if not z['pfad'].endswith('Player_dyn3_rr1_030.wav')]))
    B['Klavier rechts'] = lambda: S.Instrument('Klavier rechts', pf(), gain_db=0, pan=-0.1, release=0.35, einsatz_db=-30,
                                               einblenden=0.002, bus='holz', vel_exp=1.6)
    B['Klavier links'] = lambda: S.Instrument('Klavier links', pf(), gain_db=0, pan=0.1, release=0.9, einsatz_db=-30,
                                              einblenden=0.002, bus='holz', vel_exp=1.6)
    _q('Klavier rechts', 'vsco', 'Player_dyn*_rr1_*.wav (DS „Grand Piano“ = VSCO 2 CE Upright Piano)')
    _q('Klavier links', 'vsco', 'Player_dyn*_rr1_*.wav (DS „Grand Piano“ = VSCO 2 CE Upright Piano)')
    B['Glockenspiel'] = lambda: S.Instrument('Glockenspiel', _z('glock', glock_zonen), gain_db=0, pan=0.0, einmal=True, max_s=1.6,
                                             einsatz_db=-30, bus='holz', abklingen=0.45)
    B['Glockenspiel Glanz'] = lambda: S.Instrument('Glockenspiel Glanz', _z('glock', glock_zonen), gain_db=0, pan=0.0, einmal=True,
                                                   max_s=1.2, einsatz_db=-30, bus='holz', abklingen=0.35)
    _q('Glockenspiel', 'vsco', 'Percussion/Glock/glock_medium_* (VSCO 2 CE)')
    _q('Glockenspiel Glanz', 'vsco', 'Percussion/Glock/glock_medium_* (VSCO 2 CE)')
    B['Spieluhr tief'] = lambda: S.Instrument('Spieluhr tief', _z('cel', celesta_zonen), gain_db=0, pan=0.0, einmal=True, max_s=1.4,
                                              einsatz_db=-30, bus='holz', abklingen=0.5)
    _q('Spieluhr tief', 'stamperadam', 'celesta Samples (DS, stamperadam), gedämpft')
    chor = lambda: _z('chor', lambda: S.zonen_ds('06 Choir/02 Female Choir Sustain.dspreset'))
    B['Chor'] = lambda: S.Instrument('Chor', chor(), gain_db=0, pan=0.0, release=0.35, einsatz_db=-14, einblenden=0.07, bus='holz')
    _q('Chor', 'sso', 'chorus-female-*-PB-loop.wav (DS, aus SSO „Chorus Female“ über VPO)')
    # Summen B: kleiner Chor „oo“, menschlicher gemacht (Ansatz von unten bzw. Gleiten, Intonation, Drift, weiche Hüllkurve)
    B['Chor oo'] = lambda: S.Instrument('Chor oo', chor(), gain_db=0, pan=0.0, release=0.45, einsatz_db=-12, einblenden=0.12,
                                        bus='holz', xf=0.3, vibrato=dict(tiefe_cent=0, zufall_cent=5, scoop_cent=-30, scoop_s=0.09,
                                                                         drift_cent=3, gleiten_s=0.09))
    def stimme_zonen():
        import json as _j
        d = _j.load(open(os.path.join(S.STIMME, 'stimme.json'), encoding='utf-8'))
        return [dict(pfad=os.path.join(S.STIMME, z['wav']), root=z['gemessen'], vlo=1, vhi=127, preset_root=z['midi'],
                     quelle='gemessen (stimme_zonen.py)', herkunft=S.herkunft(os.path.join(S.STIMME, z['wav']))) for z in d['toene']]
    # Summen A: Solostimme (Mezzosopran, „u“, piano) mit leichtem, verzögertem Vibrato, Ansatz von unten, Gleiten,
    # Intonation ±6 Cent, langsamer Drift, weicher Einsatz
    B['Stimme'] = lambda: S.Instrument('Stimme', _z('stimme', stimme_zonen), gain_db=0, pan=0.0, release=0.32, einsatz_db=-30,
                                       einblenden=0.09, bus='holz', xf=0.08,
                                       vibrato=dict(tiefe_cent=14, rate=5.0, verzoegerung=0.35, zufall_cent=6, scoop_cent=-40,
                                                    scoop_s=0.08, drift_cent=4, gleiten_s=0.08))
    _q('Stimme', 'vocalset', 'female5 long_tones/pp, scales/arpeggios slow_piano auf „u“ (VocalSet 1.1)')
    _q('Chor oo', 'sso', 'chorus-female-*-PB-loop.wav (DS, aus SSO „Chorus Female“ über VPO)')
    # ------------------------------------------------ Akt 3 (16.12.2026): Harfe, Kastagnetten
    # Harfe: VSCO 2 CE Strings/Harp (CC0), 23 Zonen E1–F7 (Dateiname = wissenschaftliche Schreibweise), eine Lage
    harfe = lambda: _z('harfe', lambda: S.zonen_vsco_ordner('Strings/Harp', {'mf': (1, 127), 'f': (1, 127), 'mp': (1, 127)},
                                                            muster=r'_([A-G]#?)(\d)_(mf|f|mp)', oktave_plus=1))
    B['Harfe'] = lambda: S.Instrument('Harfe', harfe(), gain_db=0, pan=-0.3, einmal=True, max_s=2.2, einsatz_db=-30,
                                      bus='streicher', vel_exp=1.3)
    _q('Harfe', 'vsco', 'Strings/Harp KSHarp_* (VSCO 2 CE)')


    # Gitarre: VCSL (CC0) Chordophones/Composite Chordophones/Strumstick/Finger, 19 Töne D3–A5 (klingend; Dateiname eine Oktave tiefer),
    # drei Anschlagstärken, teils zwei Anschläge je Ton; Dateien unverändert aus github.com/sgossner/VCSL (dl/vcsl/strumstick)
    def gitarre_zonen():
        import re as _re
        ordner = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dl', 'vcsl', 'strumstick')
        lagen = {'vl1': (1, 60), 'vl2': (61, 100), 'vl3': (101, 127)}
        out = []
        for name in sorted(os.listdir(ordner)):
            mm = _re.search(r'_([A-G]#?)(\d)_(vl\d)_rr', name)
            if not name.endswith('.wav') or not mm:
                continue
            erwartet = 12 * (int(mm.group(2)) + 2) + S.NOTE[mm.group(1)[0]] + (1 if '#' in mm.group(1) else 0)
            pfad = os.path.join(ordner, name)
            gem, quelle = S.tonhoehe(pfad, erwartet)
            if 'unsicher' in quelle:
                gem, quelle = float(erwartet), 'Name (Messung unsicher)'
            vlo, vhi = lagen[mm.group(3)]
            out.append(dict(pfad=pfad, root=gem, vlo=vlo, vhi=vhi, preset_root=erwartet, quelle=quelle,
                            herkunft='VCSL: Chordophones/Composite Chordophones/Strumstick/Finger/' + name))
        return out
    B['Gitarre'] = lambda: S.Instrument('Gitarre', _z('gitarre', gitarre_zonen), gain_db=0, pan=0.0, einmal=True, max_s=2.2, einsatz_db=-30,
                                        einblenden=0.002, bus='streicher', vel_exp=1.3)
    _q('Gitarre', 'vcsl', 'Strumstick_Finger_*.wav (VCSL, GitHub sgossner/VCSL; in dl/vcsl/strumstick, Stand siehe dl/vcsl/COMMIT)')

    # Tamburin direkt aus VSCO 2 CE (CC0); das DS-Preset „Percussion Set 2“ enthält auch Dateien ungeklärter Herkunft
    tamb_vsco = lambda: S.geraeusch_zonen([(os.path.join(S.VSCO, 'Percussion', f), a, b) for f, a, b in
                                           (('Tamb1-Hit_v1_rr1_Sum.wav', 1, 70), ('Tamb1-Hit_v1_rr2_Sum.wav', 1, 70),
                                            ('Tamb1-Hit_v2_rr1_Sum.wav', 71, 127), ('Tamb1-Hit_v2_rr2_Sum.wav', 71, 127))])
    B['Tamburin VSCO'] = lambda: S.Instrument('Tamburin VSCO', tamb_vsco(), gain_db=0, pan=0.3, einmal=True, max_s=1.2, bus='schlag', vel_exp=1.6)
    _q('Tamburin VSCO', 'vsco', 'Percussion/Tamb1-Hit_v1, v2 (VSCO 2 CE)')

    def kastagnetten():
        o = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dl', 'sso', 'kastagnetten')
        zs = S.geraeusch_zonen([(os.path.join(o, 'castanets-rr1.wav'), 1, 127), (os.path.join(o, 'castanets-rr2.wav'), 1, 127)])
        for z in zs:
            z['herkunft'] = 'Sonatina Symphonic Orchestra: Samples/Percussion/' + os.path.basename(z['pfad'])
        return zs
    B['Kastagnetten'] = lambda: S.Instrument('Kastagnetten', _z('kast', kastagnetten), gain_db=0, pan=0.3, einmal=True, max_s=0.6,
                                             bus='schlag', vel_exp=1.5)
    _q('Kastagnetten', 'sso-direkt', 'Samples/Percussion/castanets-rr1.wav, castanets-rr2.wav (Sonatina, GitHub peastman/sso; in dl/sso/kastagnetten)')
    return B


_BAUER = None


def neu(name):
    """Frisches Instrument (eigene Round-Robin-Zähler) für einen Instanznamen."""
    global _BAUER
    if _BAUER is None:
        _BAUER = _bauen()
    if name not in _BAUER:
        raise KeyError(f'Instrument „{name}“ unbekannt (instrumente.py)')
    return _BAUER[name]()


def bekannt():
    global _BAUER
    if _BAUER is None:
        _BAUER = _bauen()
    return sorted(_BAUER)


def lizenz(name):
    if _BAUER is None:
        bekannt()
    g, text = QUELLEN[name]
    return g, LIZENZ[g][0], LIZENZ[g][1], text
