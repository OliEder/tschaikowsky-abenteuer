"""Genaue Zeiten der Melodie in den fertigen Dateien (für die mitlaufende Marke im Notenbild).

Aufruf: python3 -I klang/zeiten.py [stueck ...]       (ohne Angabe: marsch walzer zuckerfee)
Schreibt audio/stuecke/zeiten.json und je Fassung `zeiten` in audio/stuecke/index.json, Bericht
klang/berichte/zeiten.txt und klang/berichte/zeiten.json (Messung an der dekodierten MP3).

Zeiten kommen aus dem Renderer selbst (render.rendern(..., nur_zeiten=True)): dieselben Ereignisse, dieselbe
Zufallsfolge der Humanisierung, Vorlauf, Beginn der Fassung, Tempo je Profil, Legato und Atempausen (Längen), die
Kurbelverzögerung der Drehorgel. Dazu kommt der Versatz zwischen WAV und dekodierter MP3 (Kodierverzögerung, Filter),
gemessen per Kreuzkorrelation. Alle Zeiten in Sekunden ab Beginn der dekodierten MP3 (Decoder mit Gapless-Auswertung,
wie ffmpeg und die gängigen Browser); `kodierversatz_roh_s` nennt den Versatz für Decoder ohne diese Auswertung.

Katalognoten: Note i aus KATALOG.melodien (raeume.js, KLANG_RAEUME) -> der Melodieton der Fassung, der dem
Katalogeinsatz am nächsten liegt (gleiche Tonklasse, höchstens eine Viertel entfernt).
"""
import os, sys, json, subprocess
import numpy as np
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
os.environ.setdefault('KLANG_LEISE', '1')
import notentext as NT
import fassungen as F
import render as R
import sampler as S
import pfade as PF

AUDIO = R.AUDIO
STUECKE = ('marsch', 'walzer', 'zuckerfee')
# Betonte Zählzeiten je Taktart (Zählnummer -> stark/mittel); unbetonte fehlen
BETONT = {'4/4': {'1': 'stark', '3': 'mittel'}, '3/4': {'1': 'stark'}, '2/4': {'1': 'stark'}, '3/8': {'1': 'stark'},
          '6/8': {'1': 'stark', '4': 'mittel'}, '2/2': {'1': 'stark'}}


def raeume_katalog():
    """KATALOG.melodien im alten Format (Textdatei, Pfad in KLANG_RAEUME), sonst {}.
    Das Spiel liest seine Melodien seit 19.12.2026 aus den MusicXML-Dateien (raeume/katalog.js, NOTEN_KATALOG mit Pausen,
    Zeichen und anderer Lage); diese Form ist mit dem „katalog“ der Notentexte nicht vergleichbar und wird hier nicht gelesen."""
    import re
    p = os.environ.get('KLANG_RAEUME')
    if p and os.path.exists(p):
        t = open(p, encoding='utf-8').read()
        return {m.group(1): json.loads(m.group(2).replace("'", '"'))
                for m in re.finditer(r"(\w+):(?:\w+\()?\{name:'[^']*',(?:(?!\w+:(?:\w+\()?\{name:).)*?noten:(\[\[.*?\]\])", t)}
    return {}


def protokoll(st, pr, von, bis):
    von2, ev, info = R.fassung_beginn(st, pr, von, bis)
    prot = []
    uhr, _ = R.rendern(st, pr, von2, bis, ev=ev, protokoll=prot, nur_zeiten=True)
    return von2, prot, uhr, info


def hoerbar(p):
    """Hörbarer Einsatz: Notenbeginn plus halbe Einblendzeit (sin²-Einblendung erreicht dort halbe Lautstärke; beim
    Chor „oo“ 120 ms Einblendung, sonst meist 4–30 ms)."""
    return p['t'] + 0.5 * p.get('ein_s', 0.0)


def melodie(prot):
    """Melodietöne der Fassung (ohne Glanz-Doppelung, ohne linke Hand), je Einsatz der höchste."""
    by = {}
    for p in prot:
        if p['rolle'] != 'melodie' or p['glanz'] or p.get('hand') == 'L':
            continue
        k = round(p['beginn_v'], 4)
        if k not in by or p['midi'] > by[k]['midi']:
            by[k] = p
    return [by[k] for k in sorted(by)]


def katalog_zuordnen(st, mel, kat):
    k = st.get('katalog')
    if not k:
        return [], []
    out, fehlt = [], []
    q = k['beginn']
    for i, (ton, d) in enumerate(kat or k['noten']):
        pc = NT.midi_name(ton) % 12
        kand = [m for m in mel if m['midi'] % 12 == pc and abs(m['beginn_v'] - q) <= 1.0 + 1e-6]
        if kand:
            m = min(kand, key=lambda m: abs(m['beginn_v'] - q))
            out.append({'i': i, 't': round(hoerbar(m), 3), 'd': round(m['d'] - 0.5 * m.get('ein_s', 0.0), 3), 'midi': m['midi'], 'takt': m['takt'],
                        'zz': round(m['beginn_v'] - (m['takt'] - 1) * st['viertel_je_takt'], 4)})
        else:
            fehlt.append(i)
        q += d * k['viertel_je_einheit']
    return out, fehlt


def dekodiert(pfad, roh=False):
    cmd = ['ffmpeg', '-v', 'error']
    if roh:
        cmd += ['-flags2', '+skip_manual']
    cmd += ['-i', pfad, '-ac', '1', '-ar', str(S.SR), '-f', 'f32le', '-']
    x = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(x, dtype=np.float32).astype(np.float64)


def versatz(wav, mp3, roh=False, sek=12.0):
    """Verzögerung der MP3 gegenüber der WAV (Sekunden, positiv = MP3 später), Kreuzkorrelation der ersten Sekunden."""
    a = S.lies_audio(wav, kanaele=1)[:int(sek * S.SR)]
    b = dekodiert(mp3, roh)[:int(sek * S.SR)]
    n = 1 << (len(a) + len(b)).bit_length()
    c = np.fft.irfft(np.fft.rfft(b, n) * np.conj(np.fft.rfft(a, n)), n)
    lag = int(np.argmax(np.concatenate([c[-4000:], c[:4000]]))) - 4000
    return lag / S.SR


def einsatz_messen(x, t, midi, vor=0.12, nach=0.12, vorher=None):
    """Einsatz eines Tons in der dekodierten Datei: steilster Anstieg der Energie in den Bändern der ersten drei
    Teiltöne (±3 %), Rahmen 1024 Abtastwerte, Schritt 2 ms, Zeit = Rahmenmitte. Rückgabe Sekunden oder None."""
    f0 = 440.0 * 2 ** ((midi - 69) / 12)
    N, hop = 1024, int(0.002 * S.SR)
    w = np.hanning(N)
    a = int((t - vor) * S.SR) - N // 2
    b = int((t + nach) * S.SR) - N // 2
    if a < 0:
        a = 0
    fr = np.fft.rfftfreq(N, 1 / S.SR)
    maske = np.zeros_like(fr, dtype=bool)
    fv = 440.0 * 2 ** ((vorher - 69) / 12) if vorher is not None else None
    for h in (1, 2, 3):
        # Teilton überspringen, wenn er auf einen Teilton des vorigen Tons fällt (Oktave, Quinte): sonst misst man dessen Einsatz
        if fv and any(abs(f0 * h - fv * k) < 0.03 * f0 * h for k in (1, 2, 3, 4)) and h > 1:
            continue
        maske |= (fr > f0 * h * 0.97 - 12) & (fr < f0 * h * 1.03 + 12)
    zeiten, en = [], []
    for s in range(a, b, hop):
        seg = x[s:s + N]
        if len(seg) < N:
            break
        sp = np.abs(np.fft.rfft(seg * w)) ** 2
        en.append(10 * np.log10(sp[maske].sum() + 1e-12))
        zeiten.append((s + N / 2) / S.SR)
    if len(en) < 5:
        return None
    en = np.array(en)
    d = np.convolve(np.diff(en), np.ones(3) / 3, mode='same')
    i = int(np.argmax(d))
    if d[i] < 0.3 or i < 3:             # kein deutlicher Anstieg im Fenster (z. B. gebundener Ton gleicher Höhe,
        return None                     # Energie steigt schon am Fensterrand): nicht messbar
    return zeiten[i] + 0.001


def datei_zeiten(st, eintrag, kat):
    pr = F.lade(eintrag['profil'])
    von, bis = eintrag['takte']
    von2, prot, uhr, info = protokoll(st, pr, von, bis)
    mp3 = os.path.join(AUDIO, eintrag['datei'])
    wav = os.path.join(AUDIO, eintrag['master_wav'])
    kv = versatz(wav, mp3)
    kv_roh = versatz(wav, mp3, roh=True)
    mel = melodie(prot)
    kat_noten, fehlt = katalog_zuordnen(st, mel, kat)
    for k in kat_noten:
        k['t'] = round(k['t'] + kv, 3)
    stimme = [{'t': round(hoerbar(m) + kv, 3), 'd': round(m['d'] - 0.5 * m.get('ein_s', 0.0), 3), 'midi': m['midi'], 'takt': m['takt'],
               'zz': round(m['beginn_v'] - (m['takt'] - 1) * st['viertel_je_takt'], 4)} for m in mel]
    V = st['viertel_je_takt']
    zaehl = int(st['takt'].split('/')[0])            # Zählzeiten je Takt (3/8: drei Achtel)
    schlag = V / zaehl
    erster = von2 or von
    takte = [[t, round(uhr((t - 1) * V) + kv, 3)] for t in range(erster, bis + 1)]
    zaehlzeiten = [[t, k + 1, round(uhr((t - 1) * V + k * schlag) + kv, 3)] for t in range(erster, bis + 1) for k in range(zaehl)]
    dauer = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3],
                                 capture_output=True, text=True).stdout)
    tempo = eintrag.get('tempo')
    erg = {'dauer': round(dauer, 3), 'takt': st['takt'], 'tempo': tempo, 'erster_takt': von2 or von, 'letzter_takt': bis,
           'takte': takte,
           'zaehlzeiten': zaehlzeiten,
           'betont': BETONT.get(st['takt'], {'1': 'stark'}),
           'melodie': kat_noten,
           'kodierversatz_s': round(kv, 4), 'kodierversatz_roh_s': round(kv_roh, 4),
           'hinweis': 'zaehlzeiten: [Takt, Zählzeit, Sekunden]; betont: Zählzeiten mit Betonung. Sekunden ab Beginn der dekodierten MP3; t = hörbarer Einsatz (Notenbeginn + halbe Einblendzeit), d = klingende Länge (Legato, Atem, Staccato '
                       'eingerechnet); ein Taktanfang vor dem ersten Ton (Fassung beginnt mit einem Auftakt) ist negativ'}
    if fehlt:
        erg['katalog_fehlt'] = fehlt
    k = st.get('katalog')
    if k and kat_noten and stimme and (len(stimme) > len(kat_noten)):
        erg['stimme'] = stimme
    return erg, mel, kv


def trocken_stimme(st, eintrag):
    """Hallfreie Einzelstimme: dieselbe Fassung ohne Hall, nur die Melodietöne klingen (alle anderen Ereignisse laufen
    mit, damit die Zufallsfolge der Humanisierung und damit jede Zeit gleich bleibt). Mono."""
    pr = F.lade(eintrag['profil'])
    von, ev, _ = R.fassung_beginn(st, pr, *eintrag['takte'])
    hoeren = lambda e: e['rolle'] == 'melodie' and not e.get('glanz') and e.get('hand') != 'L'
    mix, _ = R.rendern(st, pr, von, eintrag['takte'][1], ev=ev, trocken=True, roh=True, nur_hoeren=hoeren)
    return mix.mean(axis=1)


def messen(mp3, noten, x=None):
    """Einsätze der Katalog- und Melodietöne an der dekodierten MP3 (oder an x) messen; Abweichungen in ms."""
    if x is None:
        x = dekodiert(mp3)
    abw = []
    ts = sorted(n['t'] for n in noten)
    folge = sorted(noten, key=lambda n: n['t'])
    for n in noten:
        # Suchfenster bis zur Mitte der Nachbareinsätze (sonst wird der vorige Ton gleicher Höhe gefunden)
        i = ts.index(n['t'])
        vor = min(0.12, 0.5 * (n['t'] - ts[i - 1])) if i > 0 else 0.12
        nach = min(0.12, 0.5 * (ts[i + 1] - n['t'])) if i + 1 < len(ts) else 0.12
        vorher = folge[i - 1]['midi'] if i > 0 else None
        m = einsatz_messen(x, n['t'], n['midi'], max(0.03, vor), max(0.03, nach), vorher)
        if m is not None:
            abw.append((m - n['t']) * 1000)
    return abw


def main(stuecke):
    kat = raeume_katalog()
    p_idx = os.path.join(AUDIO, 'index.json')
    idx = json.load(open(p_idx, encoding='utf-8'))
    p_z = os.path.join(AUDIO, 'zeiten.json')
    alle = json.load(open(p_z, encoding='utf-8')) if os.path.exists(p_z) else {}
    p_b = os.path.join(HIER, 'berichte', 'zeiten.json')
    bericht = json.load(open(p_b, encoding='utf-8')) if os.path.exists(p_b) else {}
    for sid in stuecke:
        st = NT.lade(sid)
        k = kat.get(st.get('katalog', {}).get('id'))
        for f in idx['stuecke'][sid]['fassungen']:
            if not f.get('datei'):
                continue
            erg, mel, kv = datei_zeiten(st, f, k)
            alle[f['datei']] = erg
            f['zeiten'] = erg
            mp3 = os.path.join(AUDIO, f['datei'])
            probe = erg['melodie'] + [s for s in erg.get('stimme', []) if not any(abs(s['t'] - m['t']) < 1e-3 for m in erg['melodie'])]
            abw = messen(mp3, probe)
            a = np.abs(abw) if abw else np.array([np.nan])
            b = {'gemessen': len(abw), 'toene': len(probe), 'median_ms': round(float(np.median(a)), 1),
                 'max_ms': round(float(np.max(a)), 1), 'mittel_ms': round(float(np.mean(abw)), 1) if abw else None,
                 'messung': 'dekodierte MP3', 'ueber_80': int(np.sum(a > 80)),
                 'kodierversatz_s': erg['kodierversatz_s'], 'kodierversatz_roh_s': erg['kodierversatz_roh_s'],
                 'katalog_toene': len(erg['melodie']), 'katalog_fehlt': erg.get('katalog_fehlt', [])}
            if b['max_ms'] > 80 or b['median_ms'] > 30:
                # Hall und weiche, gebundene Einsätze verwischen den Anstieg: an der hallfreien Fassung nachmessen
                # (gleiche Zeitachse; der Versatz WAV -> MP3 ist per Kreuzkorrelation gemessen)
                kv_ = erg['kodierversatz_s']
                abw2 = messen(None, [dict(n, t=n['t'] - kv_) for n in probe], x=trocken_stimme(st, f))
                a2 = np.abs(abw2)
                b.update({'mp3_median_ms': b['median_ms'], 'mp3_max_ms': b['max_ms'], 'gemessen': len(abw2),
                          'median_ms': round(float(np.median(a2)), 1), 'max_ms': round(float(np.max(a2)), 1),
                          'mittel_ms': round(float(np.mean(abw2)), 1), 'messung': 'hallfreie Einzelstimme + Versatz',
                          'ueber_80': int(np.sum(a2 > 80))})
            bericht[f['datei']] = b
            print(f"[{b['messung']}] {f['datei']:40s} Katalog {len(erg['melodie'])} Töne, Stimme {len(erg.get('stimme', []))}; gemessen "
                  f"{b['gemessen']}/{b['toene']}: Median {b['median_ms']} ms, max {b['max_ms']} ms, Mittel {b['mittel_ms']} ms; "
                  f"Versatz MP3 {kv * 1000:.1f} ms (roh {erg['kodierversatz_roh_s'] * 1000:.1f} ms)")
    json.dump(alle, open(p_z, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(idx, open(p_idx, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    os.makedirs(os.path.dirname(p_b), exist_ok=True)
    json.dump(bericht, open(p_b, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    with open(os.path.join(HIER, 'berichte', 'zeiten.txt'), 'w', encoding='utf-8') as fh:
        for d, b in sorted(bericht.items()):
            fh.write(f"{d:42s} {b['messung']:32s} gemessen {b['gemessen']}/{b['toene']}  Median {b['median_ms']} ms  "
                     f"max {b['max_ms']} ms  "
                     + (f"(MP3 direkt: Median {b['mp3_median_ms']} ms, max {b['mp3_max_ms']} ms)  " if 'mp3_max_ms' in b else '') +
                     f"Versatz {b['kodierversatz_s'] * 1000:.1f} ms (roh {b['kodierversatz_roh_s'] * 1000:.1f} ms)\n")
    return bericht


if __name__ == '__main__':
    main(sys.argv[1:] or list(STUECKE))
