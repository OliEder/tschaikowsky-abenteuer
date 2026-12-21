"""Technische Prüfung einer Fassung (ersetzt kein Hören).

Aufruf: python3 -I klang/pruefe.py <stueck> <profil> [von bis] [--schnell]
        python3 -I klang/pruefe.py --alle            (alle Fassungen aus audio/stuecke/index.json)
Prüft die fertige Datei (WAV und MP3) und rendert Stimmen einzeln und trocken nach:
  - Dauer, Spitze (≤ −3 dBFS), Lautheit, Stille vorn (≤ 0,2 s) und hinten, geclippte Werte
  - Klicks: isolierte Spitzen der 2. Differenz (Einzelspitze ≥ 4× Umgebung, Kandidat ≥ 40× Median im 50-ms-Fenster)
  - Tonhöhe je Stimme: Grundfrequenz in der Mitte jeder Note (Stimme allein, ohne Hall) gegen den Notentext
  - Melodie gegen Katalog (raeume.js): Tonfolge an den Katalog-Einsätzen, Oktave
  - Balance Melodie gegen Begleitung (trocken, RMS dort, wo beide klingen)
  - Chroma je Takt der fertigen Datei gegen die Noten (Ähnlichkeit, beste Verschiebung)
  - unsichere Takte im Ausschnitt
Bericht: klang/berichte/<datei>.json, Kurzfassung auf der Konsole.
"""
import os, sys, json, math, re, subprocess
import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
os.environ.setdefault('KLANG_LEISE', '1')
import sampler as S
import notentext as NT
import fassungen as F
import render as R

NAMEN = 'C C# D Eb E F F# G Ab A Bb B'.split()


def technisch(p):
    x = S.lies_audio(p)
    mono = x.mean(axis=1)
    out = {'dauer_s': round(len(x) / S.SR, 2), 'spitze_dbfs': round(20 * np.log10(np.abs(x).max() + 1e-12), 2),
           'geclippt': int((np.abs(x) >= 0.9999).sum())}
    e = subprocess.run(['ffmpeg', '-nostats', '-i', p, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', e)
    TP = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)
    out['lufs'] = float(I[-1]) if I else None
    out['true_peak_dbtp'] = float(TP[-1]) if TP else None
    schw = 10 ** (-50 / 20)
    laut = np.where(np.abs(x).max(axis=1) > schw)[0]
    out['stille_vorn_s'] = round(laut[0] / S.SR, 3)
    # erster hörbarer Ton: erster Wert über Spitze − 40 dB (Regel: höchstens 50 ms)
    hoer = np.where(np.abs(x).max(axis=1) > np.abs(x).max() * 10 ** (-40 / 20))[0]
    out['erster_ton_s'] = round(float(hoer[0] / S.SR), 3)
    out['stille_hinten_s'] = round((len(x) - laut[-1]) / S.SR, 3)
    out['klicks'] = klicks(mono)
    return out


def klicks(mono, schwelle=40.0):
    d2 = np.abs(np.diff(mono, 2))
    w = int(0.05 * S.SR)
    blk = d2[:len(d2) // w * w].reshape(-1, w)
    med = np.median(blk, axis=1) + 1e-9
    mx = blk.max(axis=1)
    pos = blk.argmax(axis=1)
    kand = np.where((mx / med > schwelle) & (mx > 10 ** (-60 / 20)))[0]
    echt = []
    nah, ring = int(0.00025 * S.SR), int(0.003 * S.SR)
    for k in kand:
        i = k * w + pos[k]
        a, b = max(0, i - ring), min(len(d2), i + ring)
        umg = np.concatenate([d2[a:max(a, i - 2 * nah)], d2[min(b, i + 2 * nah):b]])
        if len(umg) and d2[i] > 4 * np.percentile(umg, 99):
            echt.append(round(i / S.SR, 3))
    return {'kandidaten': int(len(kand)), 'einzelspitzen': echt[:20], 'anzahl': len(echt)}


def f0_midi(seg, soll):
    """Grundton (MIDI, Kommazahl) im Bereich soll ± 13 Halbtöne: Harmonische Summe mit Strafe für halbzahlige
    Teiltöne (verhindert Oktavfehler: f/2 hätte ungerade Teiltöne, 2f verlöre die ungeraden)."""
    if len(seg) < 2048 or np.abs(seg).max() < 1e-5:
        return None
    n = len(seg)
    X = np.abs(np.fft.rfft((seg - seg.mean()) * np.hanning(n), 8 * n))
    df = S.SR / (8 * n)

    def A(q):
        if q >= S.SR / 2 - 50:
            return 0.0
        a, b = int(q * 0.985 / df), int(q * 1.015 / df) + 1
        return X[a:b].max()
    best, bm = -1e9, None
    for c in np.arange(soll - 13, soll + 13.001, 0.05):
        f = 440 * 2 ** ((c - 69) / 12)
        if f < 28:
            continue
        sc = sum(A(k * f) / k ** 0.3 for k in range(1, 7)) - sum(A((k - 0.5) * f) / k ** 0.3 for k in range(1, 7))
        if sc > best:
            best, bm = sc, c
    # Hörbarer Grundton: fehlen der gefundenen Tonhöhe die ungeraden Teiltöne (1, 3, 5), ist sie nur eine
    # Unteroktave (Korpus-/Anschlaggeräusch); dann liegt der wahrgenommene Ton eine Oktave höher.
    for _ in range(2):
        f = 440 * 2 ** ((bm - 69) / 12)
        ung = sum(A(k * f) for k in (1, 3, 5))
        ger = sum(A(k * f) for k in (2, 4, 6))
        if ung < 0.35 * ger:
            bm += 12
        else:
            break
    return bm


def spektrum_bestaetigt(seg, soll):
    """Bei Oktav-Verdacht: Hat das Spektrum am Soll-Grundton eine klare Spitze und darunter (f/2, 3f/2) wenig?"""
    n = len(seg)
    X = np.abs(np.fft.rfft(seg * np.hanning(n), 8 * n))
    fr = np.fft.rfftfreq(8 * n, 1 / S.SR)
    f = 440 * 2 ** ((soll - 69) / 12)

    def amp(q):
        i = np.searchsorted(fr, q * 0.97), np.searchsorted(fr, q * 1.03)
        return X[i[0]:i[1]].max() if i[1] > i[0] else 0.0
    return amp(f) > 0 and amp(f / 2) < 0.3 * amp(f) and amp(1.5 * f) < 0.3 * amp(f)


INHARMONISCH = ('Glockenspiel', 'Glockenspiel Glanz', 'Celesta', 'Celesta tief', 'Spieluhr tief')


def spitze_midi(seg, soll):
    """Unharmonische Stabspiele: stärkste Spektralspitze in soll ± 13 Halbtönen (Teiltöne liegen bei 2,9× und höher)."""
    if len(seg) < 2048 or np.abs(seg).max() < 1e-5:
        return None
    n = len(seg)
    X = np.abs(np.fft.rfft((seg - seg.mean()) * np.hanning(n), 8 * n))
    fr = np.fft.rfftfreq(8 * n, 1 / S.SR)
    f = 440 * 2 ** ((soll - 69) / 12)
    m = (fr > f * 2 ** (-13 / 12)) & (fr < f * 2 ** (13 / 12))
    if not m.any():
        return None
    return 69 + 12 * math.log2(fr[m][int(np.argmax(X[m]))] / 440)


def tonhoehen(st, pr, von, bis, ev, Z, vorlauf, t0, schnell=False):
    """Je Stimme allein und trocken rendern, Grundton in jeder Note messen."""
    stimmen = sorted({e['stimme'] for e in ev if e['rolle'] != 'schlag' and not e.get('glanz')})
    if schnell:
        stimmen = [s for s in stimmen if any(e['rolle'] == 'melodie' and e['stimme'] == s for e in ev)]
    erg = {}
    for sname in stimmen:
        x, _ = R.rendern(st, pr, von, bis, None, nur_stimmen={sname}, trocken=True, roh=True,
                         ev=[e for e in ev if not e.get('glanz')])
        x = x.mean(axis=1)
        evs = [e for e in ev if e['stimme'] == sname and not e.get('glanz')]
        gruppen = {}
        for e in evs:
            gruppen.setdefault(round(e['beginn'], 4), []).append(e)
        ok = n = okt = akk = spek = 0
        fehl = []
        for b, g in sorted(gruppen.items()):
            if len({q['midi'] for q in g}) > 1:
                akk += 1                       # Akkorde: Grundfrequenz nicht eindeutig, über Chroma geprüft
                continue
            e = g[0]
            a_s = vorlauf + Z.sek(b) - Z.sek(t0)
            d_s = Z.sek(b + e['dauer']) - Z.sek(b)
            if d_s < 0.12:
                continue
            mitte = a_s + min(0.5 * d_s, 0.35)
            lang = 4096 if d_s > 0.25 else 2048
            if e['midi'] <= 45:
                lang *= 2
            i = int(mitte * S.SR) - lang // 2
            mess = spitze_midi if e['inst'] in INHARMONISCH else f0_midi
            m = mess(x[max(0, i):i + lang], e['midi'])
            if m is None:
                continue
            n += 1
            if any(abs(m - q['midi']) < 0.5 for q in g):
                ok += 1
            elif abs((m - e['midi']) % 12) < 0.5 or abs((m - e['midi']) % 12 - 12) < 0.5:
                if spektrum_bestaetigt(x[max(0, i):i + lang], e['midi']):
                    ok += 1; spek += 1
                else:
                    okt += 1
                    fehl.append((e['takt'], round(e['midi'], 2), round(m, 2), 'Oktave'))
            else:
                fehl.append((e['takt'], round(e['midi'], 2), round(m, 2), ''))
        erg[sname] = {'gemessen': n, 'richtig': ok, 'davon_oktave_nur_im_spektrum_bestaetigt': spek, 'oktavfehler': okt,
                      'akkorde_uebersprungen': akk, 'abweichungen': fehl[:8]}
    return erg


def katalog(st, ev, info):
    """Melodie der Fassung an den Katalog-Einsätzen: gleiche Tonfolge? Oktave gegen Katalog."""
    folge = NT.katalog_folge(st)
    if not folge:
        return None
    k = st['katalog']
    mel = [e for e in ev if e['rolle'] == 'melodie' and not e.get('glanz')]
    soll, ist = [], []
    for q, m_part in folge:
        klingt = [int(round(e['midi'])) for e in mel if e['beginn'] - 1e-6 <= q < e['beginn'] + e['dauer'] - 1e-6]   # Feinstimmung (Glanz-Ausgleich) ignorieren
        ist.append(max(klingt) if klingt else None)
        soll.append(m_part + info['melodie_verschiebung'])
    gleiche_folge = all(i is not None and i == s for i, s in zip(ist, soll))
    okt = info['melodie_verschiebung'] + k['oktave_klingend']
    return {'katalog': [t for t, _ in k['noten']], 'erwartet_midi': soll, 'fassung_midi': ist,
            'gleiche_tonfolge': gleiche_folge, 'oktave_gegen_katalog': okt}


def chroma(x, sr, lo=70, hi=2500):
    n = 8192
    C = np.zeros(12)
    if len(x) < 2048:
        return C
    for i in range(0, max(1, len(x) - n + 1), n // 2):
        seg = x[i:i + n]
        if len(seg) < n:
            seg = np.pad(seg, (0, n - len(seg)))
        s = np.abs(np.fft.rfft(seg * np.hanning(n))) ** 2
        f = np.fft.rfftfreq(n, 1 / sr)
        m = (f > lo) & (f < hi)
        pc = np.round(69 + 12 * np.log2(f[m] / 440)).astype(int) % 12
        np.add.at(C, pc, s[m])
    return C


def chroma_takte(st, ev, wav, Z, vorlauf, von, bis, t0):
    sr = 22050
    x = S.lies_audio(wav, kanaele=1, sr=sr)
    V = st['viertel_je_takt']
    pegel = st.get('auffuehrung', {}).get('pegel', {})
    werte = []
    for t in range(von, bis + 1):
        a, b = (t - 1) * V, t * V
        e_ = np.zeros(12)
        for e in ev:
            if e['rolle'] == 'schlag':
                continue
            u, w = max(a, e['beginn']), min(b, e['beginn'] + e['dauer'])
            if w > u:
                db = e['pegel_rolle'] if 'pegel_rolle' in e else pegel.get(e['stimme'], R.ROLLE_PEGEL[e['rolle']])
                g = (e['dyn'] / 127) ** 1.4 * 10 ** (db / 20)
                e_[int(round(e['midi'])) % 12] += (w - u) * g ** 2
        i0 = max(0, int((vorlauf + Z.sek(max(a, t0)) - Z.sek(t0) + 0.03) * sr))
        i1 = int((vorlauf + Z.sek(b) - Z.sek(t0)) * sr)
        g_ = chroma(x[i0:i1], sr)
        if e_.sum() == 0 or g_.sum() == 0:
            continue
        sims = [float(np.roll(e_, k) @ g_ / (np.linalg.norm(e_) * np.linalg.norm(g_) + 1e-12)) for k in range(12)]
        best = int(np.argmax(sims)); best = best if best <= 6 else best - 12
        werte.append((t, round(sims[0], 3), best))
    s = [w[1] for w in werte]
    return {'mittel': round(float(np.mean(s)), 3) if s else None, 'minimum': min(s) if s else None,
            'takte_ohne_verschiebung': sum(1 for w in werte if w[2] == 0), 'takte': len(werte),
            'abweichend': [w for w in werte if w[2] != 0][:12]}


def pruefen(sid, prof, von=None, bis=None, schnell=False):
    st = NT.lade(sid)
    pr = F.lade(prof)
    von = von or st['erster_takt']
    bis = bis or st['letzter_takt']
    name = R.dateiname(st, pr, von, bis)
    wav = os.path.join(R.AUDIO, sid, name + '.wav')
    mp3 = wav[:-4] + '.mp3'
    vb = (von, bis)
    ev, info = R.ereignisse_fassung(st, pr, *vb)
    Z = NT.Zeit(st, None, pr.get('tempo_faktor', 1.0))
    vorlauf = st.get('auffuehrung', {}).get('vorlauf_s', pr.get('vorlauf_s', R.VORLAUF))
    t0 = R.startpunkt(st, pr, ev, von)
    b = {'datei': os.path.relpath(mp3, R.AUDIO), 'stueck': sid, 'profil': prof, 'takte': [von, bis]}
    b['wav'] = technisch(wav)
    b['mp3'] = technisch(mp3) if os.path.exists(mp3) else None
    b['unsichere_takte'] = [[u['von'], u['bis'], ', '.join(u['stimmen']), u['grund']] for u in NT.unsicher_in(st, von, bis)]
    b['katalog'] = katalog(st, ev, info)
    if prof in ('orchester', 'klavier', 'celesta'):
        b['balance_melodie_db'] = None if (bal := R.balance(st, pr, *vb, None, ev)) is None else round(bal, 1)
        if prof == 'orchester':
            # wie beim Arabischen Tanz früher gemessen: Melodie + Gegenstimmen gegen Begleitung + Bass
            ev2 = [dict(e, rolle='melodie') if e['rolle'] == 'gegenstimme' else e for e in ev]
            b2 = R.balance(st, pr, *vb, None, ev2)
            b['balance_melodie_und_gegenstimmen_db'] = None if b2 is None else round(b2, 1)
        if not (prof == 'orchester' and st.get('auffuehrung', {}).get('feste_pegel')):
            idx = json.load(open(os.path.join(R.AUDIO, 'index.json'), encoding='utf-8'))
            for f in idx['stuecke'][sid]['fassungen']:
                if f['profil'] == prof and f['takte'] == [von, bis]:
                    b['balance_melodie_db_nach_abgleich'] = f.get('melodie_ueber_begleitung_db')
    b['tonhoehen'] = tonhoehen(st, pr, *vb, ev, Z, vorlauf, t0, schnell)
    if pr.get('reduktion'):
        import reduktion as RD
        b['spielbarkeit'] = RD.spielbarkeit(ev)
    if pr.get('tonumfang'):
        lo, hi = pr['tonumfang']
        b['ausserhalb_tonumfang'] = sorted({round(e['midi']) for e in ev if not (lo <= e['midi'] <= hi)})
        b['instrumente'] = sorted({e['inst'] for e in ev})
    b['start'] = {'erster_einsatz_viertel': t0, 'takt': int(t0 // st['viertel_je_takt']) + 1,
                  'auftakt': bool(abs(t0 / st['viertel_je_takt'] - round(t0 / st['viertel_je_takt'])) > 1e-6),
                  'erster_ton_s_wav': b['wav']['erster_ton_s'], 'erster_ton_s_mp3': (b['mp3'] or {}).get('erster_ton_s'),
                  'regel_erfuellt': bool(b['wav']['erster_ton_s'] <= 0.05)}
    b['chroma'] = chroma_takte(st, ev, wav, Z, vorlauf, von, bis, t0)
    os.makedirs(os.path.join(HIER, 'berichte'), exist_ok=True)
    json.dump(b, open(os.path.join(HIER, 'berichte', name + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return b


def kurz(b):
    w, m = b['wav'], b['mp3'] or {}
    th = b['tonhoehen']
    n = sum(v['gemessen'] for v in th.values()); ok = sum(v['richtig'] for v in th.values())
    okt = sum(v['oktavfehler'] for v in th.values())
    k = b['katalog']
    bal = b.get('balance_melodie_db_nach_abgleich', b.get('balance_melodie_db'))
    return (f"{b['datei']:38s} {m.get('dauer_s', w['dauer_s']):6.2f} s  WAV-Spitze {w['spitze_dbfs']:6.2f}  MP3 {m.get('lufs')} LUFS "
            f"TP {m.get('true_peak_dbtp')}  Stille vorn {m.get('stille_vorn_s', w['stille_vorn_s'])} s  Klicks {w['klicks']['anzahl']}  "
            f"Töne {ok}/{n} (Oktavfehler {okt})  Chroma {b['chroma']['mittel']} ({b['chroma']['takte_ohne_verschiebung']}/{b['chroma']['takte']})"
            + (f"  Balance {bal} dB" if bal is not None else '')
            + (f"  Katalog {'gleich' if k['gleiche_tonfolge'] else 'ABWEICHEND'} (Oktave {k['oktave_gegen_katalog']:+d})" if k else '')
            + f"  erster Ton {w['erster_ton_s']} s"
            + (f"  spielbar: Spanne {b['spielbarkeit']['max_spanne']} Töne {b['spielbarkeit']['max_toene']} Verstöße {b['spielbarkeit']['anzahl_verstoesse']}" if b.get('spielbarkeit') else '')
            + (f"  Instrumente {b['instrumente']} außerhalb {b['ausserhalb_tonumfang']}" if 'instrumente' in b else '')
            + (f"  unsicher: {[u[:2] for u in b['unsichere_takte']]}" if b['unsichere_takte'] else ''))


if __name__ == '__main__':
    a = sys.argv[1:]
    schnell = '--schnell' in a
    a = [x for x in a if not x.startswith('--')] if '--alle' not in sys.argv else []
    if '--alle' in sys.argv:
        idx = json.load(open(os.path.join(R.AUDIO, 'index.json'), encoding='utf-8'))
        zeilen = []
        for sid, s in idx['stuecke'].items():
            for f in s['fassungen']:
                b = pruefen(sid, f['profil'], *f['takte'], schnell=schnell)
                zeilen.append(kurz(b)); print(zeilen[-1], flush=True)
        open(os.path.join(HIER, 'berichte', 'uebersicht.txt'), 'w', encoding='utf-8').write('\n'.join(zeilen) + '\n')
    else:
        von = int(a[2]) if len(a) > 3 else None
        bis = int(a[3]) if len(a) > 3 else None
        b = pruefen(a[0], a[1], von, bis, schnell)
        print(kurz(b))
        for s, v in b['tonhoehen'].items():
            if v['abweichungen']:
                print(f'   {s}: {v["richtig"]}/{v["gemessen"]}  {v["abweichungen"]}')
