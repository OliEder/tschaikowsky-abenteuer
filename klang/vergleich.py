"""Vorher/nachher: zwei Aufnahmen desselben Ausschnitts messen und Spektrogramme nebeneinander zeichnen.

Aufruf: python3 -I klang/vergleich.py <alt.wav> <neu.wav> <von_s> <bis_s> <bild.png> [titel]
Messungen im Zeitfenster (Mono):
  - Hüllkurve: RMS in 10-ms-Rahmen; Schwankung (Standardabweichung in dB) und Modulationsspektrum:
    Anteil 0,5–3 Hz (Schwebungen, Schleifen-Pumpen) und 3–15 Hz (Flattern) an der Gesamtmodulation
  - Ein-/Ausschwingen: mittlere Dauer eines Klangs über −20 dB der lokalen Spitze (Länge der Töne)
  - Obertonstruktur: spektraler Schwerpunkt, Anteil 2–8 kHz (Bogen-/Anstrichgeräusch, Glanz), spektrale Flachheit
  - Gleichförmigkeit: Korrelation aufeinanderfolgender Spektren (hoch = statisch, „Synthesizer“)
"""
import os, sys, json, math
import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import sampler as S


def mono(p, a, b):
    x = S.lies_audio(p).mean(axis=1)
    return x[int(a * S.SR):int(b * S.SR)]


def messen(x):
    fr = int(0.01 * S.SR)
    n = len(x) // fr
    rms = np.sqrt((x[:n * fr].reshape(n, fr) ** 2).mean(axis=1)) + 1e-9
    db = 20 * np.log10(rms)
    aktiv = db > db.max() - 40
    d = db[aktiv]
    dd = d - np.convolve(d, np.ones(51) / 51, mode='same')          # langsame Formverläufe entfernen
    M = np.abs(np.fft.rfft(dd * np.hanning(len(dd)))) ** 2
    f = np.fft.rfftfreq(len(dd), 0.01)
    ges = M[(f > 0.3) & (f < 25)].sum() + 1e-12
    out = {
        'pegelschwankung_db': round(float(d.std()), 2),
        'modulation_0.5_3hz_anteil': round(float(M[(f >= 0.5) & (f < 3)].sum() / ges), 3),
        'modulation_3_15hz_anteil': round(float(M[(f >= 3) & (f < 15)].sum() / ges), 3),
    }
    # Tonlängen: Abschnitte über −20 dB der gleitenden Spitze
    spitze = np.maximum.accumulate(db) if False else np.array([db[max(0, i - 50):i + 50].max() for i in range(n)])
    ueber = db > spitze - 20
    laengen, l = [], 0
    for u in ueber:
        if u:
            l += 1
        elif l:
            laengen.append(l); l = 0
    out['mittlere_klanglaenge_s'] = round(float(np.mean(laengen)) * 0.01, 3) if laengen else None
    N = 4096
    spek = []
    for i in range(0, len(x) - N, N // 2):
        spek.append(np.abs(np.fft.rfft(x[i:i + N] * np.hanning(N))))
    P = np.array(spek) ** 2
    fq = np.fft.rfftfreq(N, 1 / S.SR)
    Pm = P.mean(axis=0) + 1e-20
    out['schwerpunkt_hz'] = round(float((fq * Pm).sum() / Pm.sum()))
    out['anteil_2_8khz_db'] = round(float(10 * np.log10(Pm[(fq > 2000) & (fq < 8000)].sum() / Pm.sum())), 1)
    band = (fq > 100) & (fq < 6000)
    out['flachheit'] = round(float(np.exp(np.log(Pm[band]).mean()) / Pm[band].mean()), 4)
    L = np.log(P[:, band] + 1e-12)
    kor = [np.corrcoef(L[i], L[i + 1])[0, 1] for i in range(len(L) - 1)]
    out['spektren_korrelation'] = round(float(np.mean(kor)), 3)
    return out


def spektrogramm(x, h=260):
    N, hop = 2048, 256
    fr = [np.abs(np.fft.rfft(x[i:i + N] * np.hanning(N))) for i in range(0, len(x) - N, hop)]
    S_ = 20 * np.log10(np.array(fr).T + 1e-9)
    fq = np.fft.rfftfreq(N, 1 / S.SR)
    # logarithmische Frequenzachse 60 Hz – 10 kHz
    ziel = np.geomspace(60, 10000, h)
    idx = np.searchsorted(fq, ziel)
    img = S_[idx][::-1]
    img = np.clip((img - (img.max() - 70)) / 70, 0, 1)
    return (255 * (1 - img)).astype(np.uint8)


def bild(a, b, pfad, titel=''):
    from PIL import Image, ImageDraw
    A, B = spektrogramm(a), spektrogramm(b)
    w = max(A.shape[1], B.shape[1])
    can = Image.new('L', (w, A.shape[0] + B.shape[0] + 40), 255)
    can.paste(Image.fromarray(A), (0, 20))
    can.paste(Image.fromarray(B), (0, A.shape[0] + 40))
    d = ImageDraw.Draw(can)
    d.text((4, 4), f'vorher  {titel}', fill=0)
    d.text((4, A.shape[0] + 24), f'nachher  {titel}', fill=0)
    can.save(pfad)


if __name__ == '__main__':
    alt, neu, a, b, png = sys.argv[1:6]
    titel = sys.argv[6] if len(sys.argv) > 6 else ''
    xa, xb = mono(alt, float(a), float(b)), mono(neu, float(a), float(b))
    erg = {'vorher': messen(xa), 'nachher': messen(xb), 'fenster_s': [float(a), float(b)]}
    bild(xa, xb, png, titel)
    print(json.dumps(erg, ensure_ascii=False, indent=1))
    json.dump(erg, open(png[:-4] + '.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
