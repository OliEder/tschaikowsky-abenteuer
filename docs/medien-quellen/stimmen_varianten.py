#!/usr/bin/env python3
"""Stimmen nachbearbeiten: Tonhöhe, Formanten, Tempo und Klangfarbe einer Aufnahme ändern.

Gedacht für die Kinderstimmen: Aus einer Stimme von Artlist werden mehrere leicht
verschiedene Stimmen, ohne neue Aufnahmen zu bezahlen. Dieselbe Bearbeitung lässt sich
später auf alle Sätze einer Rolle anwenden (gleiche Zahlen, gleiches Ergebnis).

  python3 stimmen_varianten.py EINGABE AUSGABE [--halbtoene N] [--formanten M]
                               [--tempo F] [--klang hell|warm|neutral]

  --halbtoene N   Tonhöhe um N Halbtöne verschieben (negativ = tiefer), Tempo bleibt gleich.
  --formanten M   Formanten (Klangfarbe des Vokaltrakts: „großes“ oder „kleines“ Kind) um M
                  Halbtöne verschieben, unabhängig von der Tonhöhe. Ohne Angabe: unverändert.
                  --formanten gleich --halbtoene: klingt wie ein größeres oder kleineres Kind.
  --tempo F       Sprechtempo als Faktor (0.94 = 94 Prozent, langsamer), Tonhöhe bleibt gleich.
  --klang K       hell: Höhen anheben; warm: Tiefen anheben, Höhen senken (Equalizer, ffmpeg).

Voraussetzungen: ffmpeg; Python mit numpy, soundfile und pyworld (WORLD-Vocoder:
trennt Grundton, Spektrum und Rauschanteil; `pip install numpy soundfile pyworld`,
dazu bei neueren Pythons `pip install "setuptools<81"`). Der Filter `rubberband` von
ffmpeg ist auf dem Entwicklungsrechner nicht eingebaut. Ohne pyworld geht nur der
Weg `--halbtoene` mit `--formanten` gleich `--halbtoene` (ffmpeg: asetrate, aresample, atempo).
Ausgabe: MP3, mono, 44,1 kHz, 64 kbit/s (wie die übrigen Aufnahmen).
"""
import argparse, os, subprocess, sys, tempfile

def ffmpeg(*a):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)

def lade(pfad, sr=44100):
    import numpy as np
    roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', pfad, '-ac', '1', '-ar', str(sr), '-f', 'f64le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(roh, dtype='<f8').copy()

def welt(x, sr, halbtoene, formanten):
    """Grundton um `halbtoene`, Formanten um `formanten` Halbtöne verschieben (WORLD)."""
    import numpy as np, pyworld as pw
    f0, t = pw.harvest(x, sr, f0_floor=80.0, f0_ceil=700.0, frame_period=5.0)
    sp = pw.cheaptrick(x, f0, t, sr)
    ap = pw.d4c(x, f0, t, sr)
    f0 = f0 * 2 ** (halbtoene / 12)
    if formanten:
        s = 2 ** (formanten / 12)          # >1: Spektrum nach oben (kleineres Kind)
        n = sp.shape[1]
        quelle = np.arange(n) / s
        sp = np.array([np.interp(quelle, np.arange(n), z) for z in sp])
    return pw.synthesize(f0, sp, ap, sr, frame_period=5.0)

def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('eingabe'); p.add_argument('ausgabe')
    p.add_argument('--halbtoene', type=float, default=0.0)
    p.add_argument('--formanten', type=float, default=None)
    p.add_argument('--tempo', type=float, default=1.0)
    p.add_argument('--klang', choices=['hell', 'warm', 'neutral'], default='neutral')
    a = p.parse_args()
    sr = 44100
    filter_ = []
    mit = tempfile.mkdtemp(prefix='stimme-')
    quelle = a.eingabe
    if a.halbtoene or a.formanten:
        fm = a.formanten if a.formanten is not None else 0.0
        try:
            import numpy as np, soundfile as sf
            y = welt(lade(a.eingabe, sr), sr, a.halbtoene, fm)
            quelle = os.path.join(mit, 'welt.wav')
            sf.write(quelle, np.clip(y, -1, 1), sr)
        except ImportError:
            if a.formanten is None or abs(a.formanten - a.halbtoene) > 1e-9:
                sys.exit('pyworld fehlt: ohne pyworld nur --formanten gleich --halbtoene')
            r = 2 ** (-a.halbtoene / 12)
            filter_ += [f'aresample={sr}', f'asetrate={sr}*{r}', f'aresample={sr}', f'atempo={1/r}']
    if a.tempo != 1.0:
        filter_.append(f'atempo={a.tempo}')
    if a.klang == 'hell':
        filter_ += ['equalizer=f=3500:t=h:w=1.0:g=4', 'equalizer=f=200:t=h:w=1.0:g=-1']
    elif a.klang == 'warm':
        filter_ += ['equalizer=f=250:t=h:w=1.0:g=3', 'equalizer=f=4000:t=h:w=1.0:g=-3']
    cmd = ['-i', quelle, '-ac', '1', '-ar', str(sr)]
    if filter_: cmd += ['-af', ','.join(filter_)]
    ffmpeg(*cmd, '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', a.ausgabe)

if __name__ == '__main__':
    main()
