"""Prüfdateien zum Selbsthören der Stimmung: audio/pruef/<datei>-stimmgabel.mp3 (nicht im Spiel, nicht in index.json).

Aufbau: die ersten 8 s der Fassung, 0,5 s Pause, 4 s reiner Sinuston auf dem Grundton der Tonart (a′ = 440 Hz, in der
Oktave, die der Mitte der Melodie am nächsten liegt), dann noch einmal die ersten 8 s mit dem Sinuston leise darunter
(−16 dB): Schwebungen zeigen eine Verstimmung.
Aufruf: python3 -I klang/stimmgabel.py
"""
import os, sys, json, subprocess
import numpy as np
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
os.environ.setdefault('KLANG_LEISE', '1')
import sampler as S
import notentext as NT
import fassungen as F
import zeiten as Z

GRUNDTON = {'G-Dur': 7, 'g-Moll': 7, 'D-Dur': 2, 'e-Moll': 4, 'C-Dur': 0, 'a-Moll': 9}
import pfade as PF
ZIEL = os.path.join(PF.ARBEIT, 'audio', 'pruef')


def sinus(midi, s, pegel=0.25):
    t = np.arange(int(s * S.SR)) / S.SR
    x = pegel * np.sin(2 * np.pi * 440.0 * 2 ** ((midi - 69) / 12) * t)
    k = int(0.02 * S.SR)
    x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k)
    return x


def main():
    os.makedirs(ZIEL, exist_ok=True)
    idx = json.load(open(os.path.join(Z.AUDIO, 'index.json'), encoding='utf-8'))
    out = []
    for sid, d in idx['stuecke'].items():
        st = NT.lade(sid)
        for f in d['fassungen']:
            if not f.get('datei'):
                continue
            _, prot, _, _ = Z.protokoll(st, F.lade(f['profil']), *f['takte'])
            mel = sorted(p['midi'] for p in Z.melodie(prot))
            mitte = mel[len(mel) // 2]
            g = GRUNDTON[st['tonart']]
            ton = min((g + 12 * k for k in range(2, 9)), key=lambda m: abs(m - mitte))
            x = Z.dekodiert(os.path.join(Z.AUDIO, f['datei']))[:int(8 * S.SR)]
            k = int(0.3 * S.SR)
            x[-k:] *= np.linspace(1, 0, k)
            spitze = np.abs(x).max() + 1e-9
            sin_ = sinus(ton, 4.0, 0.5 * spitze)
            drunter = x + sinus(ton, len(x) / S.SR, spitze * 10 ** (-16 / 20))[:len(x)]
            y = np.concatenate([x, np.zeros(int(0.5 * S.SR)), sin_, np.zeros(int(0.5 * S.SR)), drunter])
            name = os.path.basename(f['datei'])[:-4] + '-stimmgabel.mp3'
            ziel = os.path.join(ZIEL, name)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(S.SR), '-ac', '1', '-i', '-',
                            '-c:a', 'libmp3lame', '-b:a', '96k', ziel], input=y.astype(np.float32).tobytes(), check=True)
            out.append((name, NT.midi_name if False else ton, round(440.0 * 2 ** ((ton - 69) / 12), 2)))
            print(f'{name:48s} Sinus MIDI {ton} = {out[-1][2]} Hz (Mitte der Melodie MIDI {mitte})')
    return out


if __name__ == '__main__':
    main()
