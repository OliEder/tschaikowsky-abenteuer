"""Solostimme für das Summen aus VocalSet (Wilkins u. a. 2018, CC BY 4.0, zenodo.org/records/1442513):
gesungene Tonleitern, Arpeggien und lange Töne auf „u“ (slow_piano, pp) einer Sängerin in Einzeltöne zerlegen.

Aufruf: python3 -I klang/stimme_zonen.py <VocalSet-Ordner FULL> <ziel-ordner> [sängerin, z. B. female5] [--analyse]
Ablauf: Tonhöhe je 10 ms (Autokorrelation), stabile Abschnitte ≥ 0,35 s innerhalb ±45 Cent eines Halbtons, Abschnitt
ohne je 50 ms Übergang als WAV <midi>_<nr>.wav mit 40 ms Anlauf; Liste stimme.json (Ton, gemessene Tonhöhe,
Länge, Vibrato-Tiefe, Quelle). Die Dateien sind Daten der lokalen Bibliothek, nicht des Repositorys.
"""
import os, sys, json, math, subprocess
import numpy as np

SR = 44100


def lies(p):
    roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(roh, dtype=np.float32).astype(np.float64)


def tonhoehe_verlauf(x, hop=441, n=2048, fmin=150, fmax=1100):
    out = []
    lo, hi = int(SR / fmax), int(SR / fmin)
    for i in range(0, len(x) - n, hop):
        s = x[i:i + n] * np.hanning(n)
        if np.sqrt((s ** 2).mean()) < 1e-3:
            out.append(np.nan); continue
        sp = np.fft.rfft(s, 2 * n)
        ac = np.fft.irfft(np.abs(sp) ** 2)[:n]
        ac /= ac[0] + 1e-12
        r = ac[lo:hi]
        j = int(np.argmax(r))
        if r[j] < 0.6:
            out.append(np.nan); continue
        j += lo
        a, b, c = ac[j - 1], ac[j], ac[j + 1]
        p = 0.5 * (a - c) / (a - 2 * b + c) if (a - 2 * b + c) != 0 else 0
        p = float(np.clip(p, -0.5, 0.5))
        out.append(69 + 12 * math.log2(SR / (j + p) / 440))
    return np.array(out)


def abschnitte(m, min_len=35):
    """Stabile Abschnitte (Rahmen à 10 ms): gleicher gerundeter Halbton, Abweichung < 0,45."""
    seg, i = [], 0
    while i < len(m):
        if np.isnan(m[i]):
            i += 1; continue
        k = round(m[i])
        j = i
        while j < len(m) and not np.isnan(m[j]) and abs(m[j] - k) < 0.45:
            j += 1
        if j - i >= min_len:
            seg.append((i, j, k))
        i = max(j, i + 1)
    return seg


def main(quelle, ziel, saengerin=None, analyse=False):
    os.makedirs(ziel, exist_ok=True)
    liste = []
    for wurzel, _, dateien in sorted(os.walk(quelle)):
        for d in sorted(dateien):
            if not d.endswith('_u.wav'):
                continue
            if saengerin and f'/{saengerin}/' not in wurzel + '/':
                continue
            p = os.path.join(wurzel, d)
            x = lies(p)
            m = tonhoehe_verlauf(x)
            for a, b, k in abschnitte(m):
                # ohne die ersten/letzten 50 ms des stabilen Abschnitts (Übergänge zum Nachbarton)
                a2, b2 = a + 5, b - 5
                if b2 - a2 < 20:
                    continue
                mm = m[a2:b2]
                liste.append(dict(datei=os.path.relpath(p, quelle), midi=int(k), gemessen=round(float(np.nanmedian(mm)), 3),
                                  laenge_s=round((b2 - a2) * 0.01, 2), vibrato_cent=round(float(np.nanstd(mm)) * 100, 1),
                                  start=(a2 * 441), ende=(b2 * 441), pegel_db=round(float(20 * np.log10(np.sqrt((x[a2 * 441:b2 * 441] ** 2).mean()) + 1e-9)), 1)))
    if analyse:
        by = {}
        for z in liste:
            by.setdefault(z['datei'].split('/')[0], []).append(z)
        for s, zs in sorted(by.items()):
            ms = sorted({z['midi'] for z in zs})
            print(f"{s}: {len(zs)} Töne, Bereich {min(ms)}–{max(ms)}, Halbtöne {ms}, Vibrato Median {np.median([z['vibrato_cent'] for z in zs]):.0f} Cent")
        return
    # je Halbton höchstens drei Abschnitte (die längsten), als WAV schreiben
    out = []
    for k in sorted({z['midi'] for z in liste}):
        zs = sorted([z for z in liste if z['midi'] == k], key=lambda z: -z['laenge_s'])[:3]
        for i, z in enumerate(zs):
            x = lies(os.path.join(quelle, z['datei']))
            a = max(0, z['start'] - int(0.04 * SR))
            seg = x[a:z['ende']]
            n = int(0.04 * SR)
            seg[:n] *= np.sin(np.linspace(0, math.pi / 2, n)) ** 2
            seg[-n:] *= np.cos(np.linspace(0, math.pi / 2, n)) ** 2
            name = f'{k}_{i + 1}.wav'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f64le', '-ar', str(SR), '-ac', '1', '-i', '-',
                            '-c:a', 'pcm_s24le', os.path.join(ziel, name)], input=seg.tobytes(), check=True)
            z = dict(z, wav=name)
            out.append(z)
    json.dump({'quelle': 'VocalSet 1.1 (Wilkins, Seetharaman, Wahl, Pardo 2018), CC BY 4.0, https://zenodo.org/records/1442513',
               'saengerin': saengerin, 'toene': out}, open(os.path.join(ziel, 'stimme.json'), 'w'), indent=1, ensure_ascii=False)
    print(f'{len(out)} Einzeltöne nach {ziel}: {sorted({z["midi"] for z in out})}')


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    main(a[0], a[1], a[2] if len(a) > 2 else None, '--analyse' in sys.argv)
