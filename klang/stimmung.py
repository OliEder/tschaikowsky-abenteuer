"""Stimmung prüfen: Sample-Zonen, Einzelstimmen und Mischung gegen a′ = 440 Hz.

Aufruf:
  python3 -I klang/stimmung.py zonen <instrument> ...          Zonen eines Instruments genau nachmessen
  python3 -I klang/stimmung.py fassung <stueck> <profil> <von> <bis>   Einzelstimmen (ohne Hall) und Mischung messen
Bericht: klang/berichte/stimmung-<…>.json

Grundton „genau“: lange FFT (Nullauffüllung, 0,17-Hz-Raster) über einen ausgehaltenen Abschnitt; je Teilton h = 1…8 das
leistungsgewichtete Mittel der Frequenz im Band ±2,5 % um h·f (Werte über Spitze −30 dB; bei Vibrato = mittlere
Frequenz); f0 = Σ a_h f_h / Σ a_h h. Für Celesta und Glockenspiel (nicht harmonisch) zählt nur der Grundton (h = 1),
dazu wird der stärkste Teilton genannt.
"""
import os, sys, json, math
import numpy as np
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
os.environ.setdefault('KLANG_LEISE', '1')
import sampler as S
import instrumente as I
import notentext as NT
import fassungen as F
import render as R

INHARMONISCH = ('Celesta', 'Glockenspiel', 'Spieluhr')


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def f0_genau(x, f_schaetz, nur_grundton=False, teiltoene=8):
    """Genauer Grundton (Hz) einer einstimmigen Mono-Folge x nahe f_schaetz; Rückgabe (f0, Teiltöne [(h, f, dB)])."""
    if len(x) < 2048:
        return None, []
    N = 1 << 18
    while N < 2 * len(x):
        N <<= 1
    X = np.abs(np.fft.rfft((x - x.mean()) * np.hanning(len(x)), N)) ** 2
    fr = np.fft.rfftfreq(N, 1 / S.SR)
    teile = []
    for h in range(1, (1 if nur_grundton else teiltoene) + 1):
        lo, hi = h * f_schaetz * 0.975, h * f_schaetz * 1.025
        if hi > S.SR / 2 - 200:
            break
        i0, i1 = np.searchsorted(fr, [lo, hi])
        P = X[i0:i1]
        if len(P) < 3 or P.max() <= 0:
            continue
        m = P > P.max() * 10 ** (-30 / 10)
        f_h = float((P[m] * fr[i0:i1][m]).sum() / P[m].sum())
        teile.append((h, f_h, 10 * math.log10(P.max() + 1e-30)))
    if not teile:
        return None, []
    top = max(t[2] for t in teile)
    teile = [t for t in teile if t[2] > top - 40]
    w = [10 ** ((t[2] - top) / 20) for t in teile]
    f0 = sum(wi * t[1] for wi, t in zip(w, teile)) / sum(wi * t[0] for wi, t in zip(w, teile))
    return f0, teile


def cent(f, m):
    return 1200 * math.log2(f / hz(m))


def zone_messen(pfad, root_benutzt, inharm=False):
    """Zone (Sample) genau messen: Abweichung (Cent) der wirklichen Tonhöhe von der beim Abspielen angenommenen."""
    x = S.roh_laden(pfad).mean(axis=1)
    hop = 2048
    e = np.array([np.sum(x[i:i + hop] ** 2) for i in range(0, max(1, len(x) - hop), hop)])
    k = int(np.argmax(e)) * hop
    a = k + int(0.03 * S.SR)                          # nach dem Anschlag
    seg = x[a:a + int(0.8 * S.SR)]
    f, teile = f0_genau(seg, hz(root_benutzt), nur_grundton=inharm)
    if f is None:
        return None
    return {'cent': round(cent(f, root_benutzt), 1),
            'grundton_cent': round(cent(teile[0][1] / teile[0][0], root_benutzt), 1) if teile and teile[0][0] == 1 else None}


def zonen(name):
    inst = I.neu(name)
    inh = any(n in name for n in INHARMONISCH)
    out = []
    for z in inst.zonen:
        if z.get('quelle') == 'Geräusch':
            continue
        r = zone_messen(z['pfad'], z['root'], inh)
        if r:
            out.append(dict(r, datei=os.path.basename(z['pfad']), root=round(z['root'], 3), quelle=z.get('quelle'),
                            preset_root=z.get('preset_root')))
    return out


def lage(m):
    return 'tief' if m < 55 else ('mittel' if m <= 72 else 'hoch')


def fassung(sid, prof, von, bis, mischung_wav=None):
    """Je Stimme einzeln und ohne Hall rendern (alle Ereignisse laufen mit, gleiche Zufallsfolge) und jeden ausgehaltenen
    Ton messen; dazu die Melodietöne in der fertigen Mischung (WAV). Rückgabe Bericht."""
    st = NT.lade(sid)
    pr = F.lade(prof)
    v2, ev, _ = R.fassung_beginn(st, pr, von, bis)
    prot = []
    R.rendern(st, pr, v2, bis, ev=ev, protokoll=prot, nur_zeiten=True)
    stimmen = sorted({p['stimme'] for p in prot})
    erg = {}
    for sname in stimmen:
        mix, _ = R.rendern(st, pr, v2, bis, ev=ev, trocken=True, roh=True, nur_hoeren=lambda e, s=sname: e['stimme'] == s)
        x = mix.mean(axis=1)
        noten = [p for p in prot if p['stimme'] == sname]
        for p in noten:
            if p['d'] < 0.15:
                continue
            # nur Töne ohne gleichzeitigen anderen Ton derselben Stimme
            if any(q is not p and q['t'] < p['t'] + p['d'] and q['t'] + q['d'] > p['t'] for q in noten):
                continue
            a = p['t'] + min(0.08, 0.3 * p['d'])
            b = p['t'] + min(p['d'], 1.2) - 0.02
            seg = x[int(a * S.SR):int(b * S.SR)]
            inh = any(n in p['inst'] for n in INHARMONISCH)
            f, teile = f0_genau(seg, hz(p['midi_f']), nur_grundton=inh)
            if f is None:
                continue
            c = cent(f, p['midi_f'])
            if abs(c) > 60:
                continue                                 # falscher Ton/Oktave: in pruefe.py gezählt
            d = erg.setdefault(p['inst'], {})
            d.setdefault(lage(p['midi']), []).append(round(c, 1))
    zus = {i: {l: {'n': len(v), 'mittel': round(float(np.mean(v)), 1), 'median': round(float(np.median(v)), 1),
                   'min': min(v), 'max': max(v)} for l, v in d.items()} for i, d in erg.items()}
    bericht = {'datei': f'{sid}-{prof}-{v2}-{bis}', 'instrumente': zus}
    if mischung_wav and os.path.exists(mischung_wav):
        x = S.lies_audio(mischung_wav, kanaele=1)
        mel = [p for p in prot if p['rolle'] == 'melodie' and not p['glanz'] and p.get('hand') != 'L' and p['d'] >= 0.15]
        cs = []
        for p in mel:
            seg = x[int((p['t'] + 0.06) * S.SR):int((p['t'] + min(p['d'], 1.0) - 0.02) * S.SR)]
            f, _ = f0_genau(seg, hz(p['midi_f']), nur_grundton=False, teiltoene=4)
            if f is not None and abs(cent(f, p['midi_f'])) < 60:
                cs.append(cent(f, p['midi_f']))
        bericht['mischung_melodie'] = {'n': len(cs), 'mittel': round(float(np.mean(cs)), 1) if cs else None,
                                      'median': round(float(np.median(cs)), 1) if cs else None}
        X = np.abs(np.fft.rfft(x)) ** 2
        fr = np.fft.rfftfreq(len(x), 1 / S.SR)
        bericht['anteil_ueber_4khz_db'] = round(10 * math.log10(X[fr > 4000].sum() / X.sum()), 1)
        bericht['schwerpunkt_hz'] = round(float((X * fr).sum() / X.sum()), 0)
    return bericht


def korrigieren(namen):
    """tonhoehen.json berichtigen: Zonen, deren genaue Messung mehr als 8 Cent von der gespeicherten abweicht und näher an
    der Tonhöhe des Presets liegt als die gespeicherte (Autokorrelation bei tiefen oder sehr hohen Tönen ungenau)."""
    geaendert = []
    for name in namen:
        inst = I.neu(name)
        inh = any(n in name for n in INHARMONISCH)
        for z in inst.zonen:
            k = S.schluessel(z['pfad'])
            if k not in S._th or z.get('quelle') == 'Geräusch':
                continue
            alt = S._th[k]
            pr = z.get('preset_root', z['root'])
            basis = pr + 12 * round((alt - pr) / 12)          # Oktavlage der gespeicherten Messung
            if abs(basis - pr) > 0.5:
                # gespeicherte Messung in anderer Oktave (verworfen, Preset gilt): Grundton in der Preset-Lage nachmessen
                r = zone_messen(z['pfad'], pr, True)
                if r and r['grundton_cent'] is not None and 8 < abs(r['grundton_cent']) < 50:
                    S._th[k] = pr + r['grundton_cent'] / 100
                    S._th_geaendert[0] = True
                    geaendert.append((name, os.path.basename(z['pfad']), round(alt, 3), round(S._th[k], 3)))
                continue
            r = zone_messen(z['pfad'], basis, inh)
            if not r:
                continue
            neu = basis + r['cent'] / 100
            if abs(neu - alt) * 100 > 8 and abs(neu - basis) < abs(alt - basis):
                S._th[k] = neu
                S._th_geaendert[0] = True
                geaendert.append((name, os.path.basename(z['pfad']), round(alt, 3), round(neu, 3)))
    S.cache_speichern()
    return geaendert


if __name__ == '__main__':
    a = sys.argv[1:]
    os.makedirs(os.path.join(HIER, 'berichte'), exist_ok=True)
    if a[0] == 'korrigieren':
        for g in korrigieren(a[1:]):
            print('berichtigt', g)
        sys.exit(0)
    if a[0] == 'zonen':
        out = {n: zonen(n) for n in a[1:]}
        for n, zs in out.items():
            c = [z['cent'] for z in zs]
            print(f"{n:22s} Zonen {len(zs):3d}  Mittel {np.mean(c):+6.1f}  Median {np.median(c):+6.1f}  "
                  f"min {min(c):+6.1f}  max {max(c):+6.1f}  über ±8: {sum(abs(x) > 8 for x in c)}")
        json.dump(out, open(os.path.join(HIER, 'berichte', 'stimmung-zonen.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    else:
        sid, prof, von, bis = a[1], a[2], int(a[3]), int(a[4])
        wav = os.path.join(R.AUDIO, sid, R.dateiname(NT.lade(sid), F.lade(prof), von, bis) + '.wav')
        b = fassung(sid, prof, von, bis, wav)
        print(json.dumps(b, ensure_ascii=False))
        json.dump(b, open(os.path.join(HIER, 'berichte', f"stimmung-{b['datei']}.json"), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
