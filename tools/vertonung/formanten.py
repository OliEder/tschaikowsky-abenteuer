#!/usr/bin/env python3
"""Formanten und Tonhöhe verschieben (WORLD-Vocoder), wie docs/medien-quellen/stimmen_varianten.py auf dem Zweig strang/medien.
Aufruf: formanten.py EINGABE.wav AUSGABE.wav HALBTOENE FORMANTEN
Braucht numpy, soundfile und pyworld (pip install numpy soundfile pyworld)."""
import sys, subprocess
import numpy as np, soundfile as sf, pyworld as pw

def lade(pfad, sr=44100):
    roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', pfad, '-ac', '1', '-ar', str(sr), '-f', 'f64le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(roh, dtype='<f8').copy()

def main():
    ein, aus, halbtoene, formanten = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
    sr = 44100
    x = lade(ein, sr)
    f0, t = pw.harvest(x, sr, f0_floor=80.0, f0_ceil=700.0, frame_period=5.0)
    sp = pw.cheaptrick(x, f0, t, sr)
    ap = pw.d4c(x, f0, t, sr)
    f0 = f0 * 2 ** (halbtoene / 12)
    if formanten:
        s = 2 ** (formanten / 12)
        n = sp.shape[1]
        quelle = np.arange(n) / s
        sp = np.array([np.interp(quelle, np.arange(n), z) for z in sp])
    y = pw.synthesize(f0, sp, ap, sr, frame_period=5.0)
    sf.write(aus, np.clip(y, -1, 1), sr)

if __name__ == '__main__':
    main()
