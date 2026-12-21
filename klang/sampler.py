"""Mehrfach-Sampler der Klangwerkstatt (NumPy). Aus dem Renderer des Arabischen Tanzes übernommen und verallgemeinert;
die Rechenschritte sind unverändert, damit das Profil „orchester“ den Arabischen Tanz wie vorher erzeugt.

Liest nur Audiodateien und Decent-Sampler-XML (.dspreset); ändert nichts in den Sample-Ordnern.
Pfade der Sample-Ordner: klang/config.json über pfade.py (bibliothek = DS Orchestra Complete, vsco = VSCO 2 CE, dl = weitere Quellen).
Gemessene Tonhöhen jeder Sample-Datei: klang/tonhoehen.json (Schlüssel „ds:“, „vsco:“, „stimme:“ bzw. „dl:“ + relativer Pfad).
"""
import os, sys, json, math, re, subprocess
import xml.etree.ElementTree as ET
import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import pfade as PF
SR = 44100
BIB = PF.BIB
VSCO = PF.VSCO
STIMME = PF.STIMME
DL = PF.DL
CACHE = os.path.join(HIER, 'tonhoehen.json')


# ---------------------------------------------------------------- Pfade
def schluessel(pfad):
    """Absoluter Pfad -> Schlüssel für den Tonhöhen-Cache (unabhängig vom Ort der Bibliotheken)."""
    if BIB and pfad.startswith(BIB + os.sep):
        return 'ds:' + os.path.relpath(pfad, BIB)
    if VSCO and pfad.startswith(VSCO + os.sep):
        return 'vsco:' + os.path.relpath(pfad, VSCO)
    if STIMME and pfad.startswith(STIMME + os.sep):
        return 'stimme:' + os.path.relpath(pfad, STIMME)
    if DL and pfad.startswith(DL + os.sep):
        return 'dl:' + os.path.relpath(pfad, DL)
    return 'abs:' + pfad


def herkunft(pfad):
    if BIB and pfad.startswith(BIB + os.sep):
        return 'DS Orchestra Complete: ' + os.path.relpath(pfad, BIB)
    if VSCO and pfad.startswith(VSCO + os.sep):
        return 'VSCO 2 CE: ' + os.path.relpath(pfad, VSCO)
    if STIMME and pfad.startswith(STIMME + os.sep):
        return 'VocalSet (female5, „u“): ' + os.path.relpath(pfad, STIMME)
    return pfad


# ---------------------------------------------------------------- Decent-Sampler-Presets
NAMEN = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}


def _note(v):
    v = str(v).strip()
    try:
        return int(float(v))
    except ValueError:
        pass
    n = NAMEN[v[0].lower()]
    i = 1
    while i < len(v) and v[i] in '#b':
        n += 1 if v[i] == '#' else -1
        i += 1
    return 12 * (int(v[i:]) + 1) + n


def dspreset(rel):
    """Samples einer .dspreset-Datei (relativ zur Bibliothek): Pfad, rootNote, Notenbereich, Velocity-Bereich, Gruppe."""
    pfad = os.path.join(BIB, rel)
    basis = os.path.dirname(pfad)
    root = ET.parse(pfad).getroot()
    out = []
    for gs in root.iter('groups'):
        gsat = dict(gs.attrib)
        for g in gs.iter('group'):
            gat = {**gsat, **g.attrib}
            for s in g.iter('sample'):
                a = {**gat, **s.attrib}
                out.append({
                    'pfad': os.path.normpath(os.path.join(basis, a['path'])),
                    'root': _note(a.get('rootNote', 60)),
                    'lo': _note(a.get('loNote', 0)), 'hi': _note(a.get('hiNote', 127)),
                    'lovel': int(float(a.get('loVel', 1))), 'hivel': int(float(a.get('hiVel', 127))),
                    'gruppe': g.attrib.get('name', g.attrib.get('tags', '')),
                    'tuning': float(a.get('tuning', 0) or 0),
                })
    return out


# ---------------------------------------------------------------- Laden, Tonhöhe messen
_cache = {}
_th = json.load(open(CACHE, encoding='utf-8')) if os.path.exists(CACHE) else {}
_th_geaendert = [False]


def roh_laden(pfad):
    """Sample als Stereo-float64 bei 44,1 kHz; Lautheitsabgleich: lautestes 300-ms-Fenster auf −20 dBFS RMS."""
    if pfad in _cache:
        return _cache[pfad]
    if not os.path.exists(pfad):
        raise FileNotFoundError(f'Sample fehlt: {pfad} (Pfade in klang/config.json prüfen)')
    roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', pfad, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(roh, dtype=np.float32).reshape(-1, 2).astype(np.float64)
    w = int(0.3 * SR)
    if len(x) > w:
        c = np.concatenate([[0.0], np.cumsum((x ** 2).mean(axis=1))])
        e = (c[w:] - c[:-w]) / w
    else:
        e = np.array([(x ** 2).mean()])
    rms = math.sqrt(max(e.max(), 1e-12))
    x = x * (10 ** (-20 / 20) / rms)
    _cache[pfad] = x
    return x


def f0(x):
    """Grundfrequenz (Autokorrelation des lautesten Abschnitts, mit Oktavprüfung)."""
    m = x.mean(axis=1)
    hop = 2048
    e = np.array([np.sum(m[i:i + hop] ** 2) for i in range(0, max(1, len(m) - hop), hop)])
    k = int(np.argmax(e)) * hop
    seg = m[k:k + 16384]
    if len(seg) < 4096:
        seg = m[:16384]
    seg = (seg - seg.mean()) * np.hanning(len(seg))
    n = len(seg)
    sp = np.fft.rfft(seg, 2 * n)
    ac = np.fft.irfft(np.abs(sp) ** 2)[:n]
    ac /= ac[0] + 1e-12
    lo, hi = int(SR / 2500), int(SR / 25)
    region = ac[lo:hi]
    best = np.max(region)
    j = lo + int(np.argmax(region))
    for i in range(1, len(region) - 1):
        if region[i] >= 0.85 * best and region[i] >= region[i - 1] and region[i] >= region[i + 1]:
            j = i + lo
            break
    a, b, c = ac[j - 1], ac[j], ac[j + 1]
    p = 0.5 * (a - c) / (a - 2 * b + c) if (a - 2 * b + c) != 0 else 0
    f = SR / (j + p)
    X = np.abs(np.fft.rfft(seg, 8 * n))
    fr = np.fft.rfftfreq(8 * n, 1 / SR)

    def amp(q):
        i = int(round(q / fr[1]))
        return X[max(0, i - 3):i + 4].max() if i < len(X) - 4 else 0.0
    for _ in range(2):
        if f / 2 < 25:
            break
        harm = np.mean([amp(k * f) for k in range(1, 7)])
        odd = np.mean([amp((2 * k - 1) * f / 2) for k in range(1, 7)])
        if odd > 0.2 * harm:
            f = f / 2
        else:
            break
    return f


def cache_speichern():
    if _th_geaendert[0]:
        json.dump(_th, open(CACHE, 'w', encoding='utf-8'), indent=0, ensure_ascii=False, sort_keys=True)
        _th_geaendert[0] = False


def tonhoehe(pfad, erwartet):
    """Gemessene MIDI-Tonhöhe; bei Oktav-/Messfehlern (> 0,6 HT zur erwarteten Tonklasse) die erwartete Tonhöhe."""
    k = schluessel(pfad)
    if k not in _th:
        f = f0(roh_laden(pfad))
        _th[k] = 69 + 12 * math.log2(f / 440) if f > 0 else -100.0
        _th_geaendert[0] = True
    gem = _th[k]
    kand = erwartet + 12 * round((gem - erwartet) / 12)
    if abs(gem - kand) <= 0.6:
        return gem, 'gemessen'
    return float(kand), f'Messung {gem:.2f} unsicher'


# ---------------------------------------------------------------- Zonen
LEISE = os.environ.get('KLANG_LEISE')


def _melde(*a):
    if not LEISE:
        print(*a)


def zonen_ds(rel, filter_=None, lagen=None):
    """Zonen aus einer .dspreset-Datei. lagen: Funktion Dateiname -> (vel_lo, vel_hi), sonst aus dem Preset."""
    seen = {}
    for d in dspreset(rel):
        name = os.path.basename(d['pfad'])
        if filter_ and not filter_(name):
            continue
        if d['pfad'] in seen:
            continue
        vlo, vhi = lagen(name) if lagen else (d['lovel'], d['hivel'])
        seen[d['pfad']] = (d['pfad'], d['root'], vlo, vhi)
    out = []
    for pfad, root, vlo, vhi in seen.values():
        gem, quelle = tonhoehe(pfad, root)
        if 'unsicher' in quelle:
            _melde('  Zone ausgelassen (Tonhöhe nicht messbar):', os.path.basename(pfad), quelle)
            continue
        out.append(dict(pfad=pfad, root=gem, vlo=vlo, vhi=vhi, preset_root=root, quelle=quelle, herkunft=herkunft(pfad)))
    return out


NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def zonen_vsco_ordner(ordner, lagen, muster=r'_([A-G]#?)(\d)_(v\d)', oktave_plus=2, filter_=None):
    """Alle WAV eines VSCO-2-CE-Ordners; Dateiname enthält den Ton (eine Oktave unter der wissenschaftlichen
    Schreibweise, daher +2 auf die Namensoktave), Feinstimmung gemessen. lagen: {'v1': (1, 80), ...}"""
    out = []
    pfad0 = os.path.join(VSCO, ordner)
    for name in sorted(os.listdir(pfad0)):
        mm = re.search(muster, name)
        if not name.endswith('.wav') or not mm or mm.group(3) not in lagen:
            continue
        if filter_ and not filter_(name):
            continue
        erwartet = 12 * (int(mm.group(2)) + oktave_plus) + NOTE[mm.group(1)[0]] + (1 if '#' in mm.group(1) else 0)
        pfad = os.path.join(pfad0, name)
        gem, quelle = tonhoehe(pfad, erwartet)
        if 'unsicher' in quelle:
            _melde('  Zone ausgelassen (Tonhöhe nicht messbar):', name, quelle)
            continue
        vlo, vhi = lagen[mm.group(3)]
        gem += 12 * round((erwartet - gem) / 12)
        out.append(dict(pfad=pfad, root=gem, vlo=vlo, vhi=vhi, preset_root=erwartet, quelle=quelle, herkunft=herkunft(pfad)))
    return out


def perc_zonen(rel, muster):
    out = []
    for d in dspreset(rel):
        name = os.path.basename(d['pfad'])
        if re.search(muster, name) and d['pfad'] not in [z['pfad'] for z in out]:
            out.append(dict(pfad=d['pfad'], root=60.0, vlo=1, vhi=127, preset_root=60, quelle='Geräusch',
                            herkunft=herkunft(d['pfad']), name=name))
    return out


def geraeusch_zonen(pfade_lagen):
    """Ungestimmte Einzeldateien: [(absoluter Pfad, vel_lo, vel_hi)]."""
    return [dict(pfad=p, root=60.0, vlo=a, vhi=b, preset_root=60, quelle='Geräusch', herkunft=herkunft(p),
                 name=os.path.basename(p)) for p, a, b in pfade_lagen]


# ---------------------------------------------------------------- Instrument
class Instrument:
    def __init__(self, name, zonen, gain_db=0.0, pan=0.0, release=0.15, einsatz_db=-20.0, einblenden=0.004,
                 bus='holz', einmal=False, max_s=None, vel_exp=1.4, abklingen=None, xf=0.15, bogen_db=None,
                 schwellen=False, vibrato=None, schichten=1, verstimmung_cent=0.0):
        self.name, self.zonen, self.gain_db, self.pan = name, zonen, gain_db, pan
        self.release, self.einsatz_db, self.einblenden = release, einsatz_db, einblenden
        self.bus, self.einmal, self.max_s, self.vel_exp = bus, einmal, max_s, vel_exp
        self.abklingen = abklingen          # Zeitkonstante (s) einer zusätzlichen Dämpfung (Spieluhr), sonst None
        self.xf = xf                        # Kreuzblende der Schleife (s)
        self.bogen_db = bogen_db            # Anstrichgeräusch relativ zum Ton (dB), None = aus
        self.schwellen = schwellen          # lange Töne an- und abschwellen, Bogendruck leicht schwankend
        self.vibrato = vibrato              # Stimme: dict(tiefe_cent, rate, verzoegerung, zufall_cent, scoop_cent, scoop_s, drift_cent)
        self.schichten = schichten          # Anzahl geschichteter Samples je Ton (Streicher)
        self.verstimmung_cent = verstimmung_cent
        self.rr = {}
        self.benutzt = {}
        self.max_verschiebung = 0.0
        self.rng = np.random.default_rng(sum((i + 1) * ord(ch) for i, ch in enumerate(name)))

    def waehle(self, pitch, vel, art=''):
        z = self.zonen
        if any('art' in q for q in z):
            ziel = art if art in ('schlag', 'wirbel', 'stacc') else ''
            z = [q for q in z if q.get('art', '') == ziel] or z
            if getattr(self, 'max_shift', None) and min(abs(pitch - q['root']) for q in z) > self.max_shift:
                z = self.zonen                      # keine Datei der Spielart nah genug: andere Spielart statt großer Verschiebung
        passend = [q for q in z if q['vlo'] <= vel <= q['vhi']] or z
        best = min(passend, key=lambda q: (abs(pitch - q['root']), -q['root']))
        gleich = [q for q in passend if abs(q['root'] - best['root']) < 0.5]
        k = (round(best['root']), vel > 84, art)
        i = self.rr.get(k, 0)
        self.rr[k] = i + 1
        return gleich[i % len(gleich)]


# ---------------------------------------------------------------- Ton erzeugen
def verlaengere(x, n_bedarf, a0, xf_s=0.15):
    """Sample über eine Gleichleistungs-Überblendung im ruhigen Teil schleifen, bis n_bedarf Abtastwerte da sind."""
    if len(x) >= n_bedarf:
        return x
    L = len(x)
    a = max(a0 + int(0.3 * SR), int(0.35 * L))
    b = int(0.9 * L)
    if b - a < int(0.6 * SR):
        a = max(a0 + int(0.1 * SR), b - int(0.6 * SR))
    xf = int(xf_s * SR)
    if b - a < 2 * xf:
        xf = max(int(0.05 * SR), (b - a) // 2)
    seg = x[a:b]
    out = x[:b].copy()
    w = np.linspace(0, math.pi / 2, xf)
    ein, aus = np.sin(w) ** 2, np.cos(w) ** 2
    rng = np.random.default_rng(len(x))
    while len(out) < n_bedarf + xf:
        s = int(rng.integers(0, max(1, len(seg) // 4)))
        neu = seg[s:]
        mix = out[-xf:] * np.sqrt(aus)[:, None] + neu[:xf] * np.sqrt(ein)[:, None]
        out = np.concatenate([out[:-xf], mix, neu[xf:]])
    return out


def anschnitt(x, einsatz_db):
    m = np.abs(x).max(axis=1)
    k = int(0.005 * SR)
    c = np.concatenate([[0.0], np.cumsum(m)])
    e = np.zeros_like(m)
    e[k // 2:k // 2 + len(m) - k + 1] = (c[k:] - c[:-k]) / k
    i = int(np.argmax(e > e.max() * 10 ** (einsatz_db / 20)))
    return max(0, i - int(0.008 * SR))


def _modulation(inst, n, dauer_s, gleiten_von, pitch):
    """Tonhöhenverlauf in Halbtönen (Stimme): Ansatz von unten bzw. Gleiten vom vorigen Ton, verzögertes Vibrato
    mit leicht schwankender Rate, langsame Drift, zufällige Intonation je Note."""
    v = inst.vibrato
    r = inst.rng
    t = np.arange(n) / SR
    d = np.full(n, r.normal(0, v.get('zufall_cent', 0)) / 100.0)
    if gleiten_von is not None and abs(gleiten_von - pitch) < 7:
        g_s = v.get('gleiten_s', 0.07)
        d += np.where(t < g_s, (gleiten_von - pitch) * (1 - np.sin(np.clip(t / g_s, 0, 1) * math.pi / 2)), 0.0)
    elif v.get('scoop_cent'):
        sc = v['scoop_s']
        d += np.where(t < sc, v['scoop_cent'] / 100.0 * (1 - np.clip(t / sc, 0, 1)) ** 2, 0.0)
    if v.get('tiefe_cent'):
        rate = v['rate'] * (1 + 0.06 * np.sin(2 * math.pi * 0.7 * t + r.uniform(0, 6)))
        phase = 2 * math.pi * np.cumsum(rate) / SR + r.uniform(0, 6)
        ein = np.clip((t - v.get('verzoegerung', 0.25)) / 0.35, 0, 1)
        d += v['tiefe_cent'] / 100.0 * ein * np.sin(phase)
    if v.get('drift_cent'):
        d += v['drift_cent'] / 100.0 * np.sin(2 * math.pi * r.uniform(0.15, 0.35) * t + r.uniform(0, 6))
    return d


def _bogen(n, pegel, rng):
    """Anstrichgeräusch: kurzes Rauschen 1,5–7 kHz, 50 ms abklingend."""
    m = int(0.07 * SR)
    w = rng.standard_normal(m)
    F = np.fft.rfft(w)
    f = np.fft.rfftfreq(m, 1 / SR)
    F *= ((f > 1500) & (f < 7000))
    w = np.fft.irfft(F, m)
    w *= np.exp(-np.arange(m) / SR / 0.018) * np.sin(np.linspace(0, math.pi / 2, m)) ** 0.2
    w /= np.sqrt((w ** 2).mean()) + 1e-12
    out = np.zeros(n)
    out[:min(n, m)] = w[:min(n, m)] * pegel
    return out


def spiele(inst, pitch, vel, start_s, dauer_s, puffer, art='', weich=False, huelle=None, wahl=None, rel_max=None,
           gain_extra_db=0.0, vel_zone=None, gleiten_von=None, _schicht=0):
    if inst.schichten > 1 and _schicht == 0 and not inst.einmal:
        # Streicher: zweites Sample (andere Dynamikstufe bzw. Datei), leicht verstimmt und versetzt, beide −3 dB
        c = inst.verstimmung_cent / 100.0
        spiele(inst, pitch - c / 2, vel, start_s, dauer_s, puffer, art, weich, huelle, wahl, rel_max, gain_extra_db - 3.0,
               vel_zone, gleiten_von, _schicht=1)
        v2 = vel + 30 if vel < 70 else vel - 30
        spiele(inst, pitch + c / 2, vel, start_s + 0.009, dauer_s - 0.009, puffer, art, weich, huelle, wahl, rel_max,
               gain_extra_db - 3.0, v2, gleiten_von, _schicht=2)
        return
    zone = inst.waehle(pitch, vel if vel_zone is None else vel_zone, wahl if wahl is not None else art)
    x = roh_laden(zone['pfad'])
    ed = inst.einsatz_db if (dauer_s >= 0.45 or inst.einmal) else max(inst.einsatz_db, -7.0)
    i0 = anschnitt(x, ed)
    ratio = 2 ** ((pitch - zone['root']) / 12.0)
    inst.max_verschiebung = max(inst.max_verschiebung, abs(pitch - zone['root']))
    if inst.einmal:
        n_out = int((inst.max_s or (len(x) - i0) / SR / ratio) * SR)
    else:
        rel = min(inst.release, max(0.05, 0.6 * dauer_s))
        if rel_max is not None:
            rel = min(rel, rel_max)
        n_out = int((dauer_s + rel) * SR)
    mod = _modulation(inst, n_out, dauer_s, gleiten_von, pitch) if inst.vibrato else None
    rmax = ratio * (2 ** (np.abs(mod).max() / 12) if mod is not None else 1.0)
    bedarf = i0 + int(n_out * rmax) + 4
    if not inst.einmal and bedarf > len(x):
        x = verlaengere(x, bedarf, i0, inst.xf)
    n_out = min(n_out, int((len(x) - i0 - 2) / rmax))
    if n_out <= 0:
        return
    if mod is None:
        t = i0 + np.arange(n_out) * ratio
    else:
        rt = ratio * 2 ** (mod[:n_out] / 12.0)
        t = i0 + np.concatenate([[0.0], np.cumsum(rt[:-1])])
    y = np.stack([np.interp(t, np.arange(len(x)), x[:, c]) for c in (0, 1)], axis=1)
    env = np.ones(n_out)
    ein_s = 0.03 if (weich and dauer_s > 0.3) else inst.einblenden
    ein_s = min(ein_s, max(0.004, 0.12 * dauer_s))
    a = min(n_out, max(1, int(ein_s * SR)))
    env[:a] = np.sin(np.linspace(0, math.pi / 2, a)) ** 2
    if not inst.einmal:
        r0 = min(n_out, int(dauer_s * SR))
        r = n_out - r0
        if r > 0:
            env[r0:] *= 0.5 * (1 + np.cos(np.linspace(0, math.pi, r)))
    else:
        r = min(n_out, int(0.08 * SR))
        env[-r:] *= np.linspace(1, 0, r)
    if inst.abklingen:
        env *= np.exp(-np.arange(n_out) / SR / inst.abklingen)
    if inst.schwellen and dauer_s > 0.8 and not inst.einmal:
        r0 = min(n_out, int(dauer_s * SR))
        u = np.linspace(0, 1, r0)
        kurve = np.where(u < 0.4, -2.5 + 2.5 * np.sin(u / 0.4 * math.pi / 2), -1.5 * (np.clip(u - 0.4, 0, None) / 0.6) ** 1.5)
        kurve = kurve + 0.4 * np.sin(2 * math.pi * inst.rng.uniform(0.25, 0.5) * np.arange(r0) / SR + inst.rng.uniform(0, 6))
        env[:r0] *= 10 ** (kurve / 20)
        if r0 < n_out:
            env[r0:] *= 10 ** (kurve[-1] / 20)
    if huelle is not None:
        db0, db1 = huelle
        r0 = min(n_out, int(dauer_s * SR))
        kurve = np.concatenate([np.linspace(db0, db1, r0), np.full(n_out - r0, db1)])
        env *= 10 ** (kurve / 20)
    g = 10 ** ((inst.gain_db + gain_extra_db) / 20) * (vel / 127.0) ** inst.vel_exp
    w = (inst.pan + 1) * math.pi / 4
    pl, pr = math.cos(w) * math.sqrt(2), math.sin(w) * math.sqrt(2)
    if inst.bogen_db is not None and not inst.einmal and dauer_s > 0.2 and _schicht < 2:
        pegel = np.sqrt((y[:int(0.25 * SR)] ** 2).mean()) * 10 ** (inst.bogen_db / 20)
        b = _bogen(n_out, pegel, inst.rng)
        y += b[:, None]
    y[:, 0] *= env * g * pl
    y[:, 1] *= env * g * pr
    s0 = int(start_s * SR)
    ende = min(len(puffer), s0 + n_out)
    if ende > s0:
        puffer[s0:ende] += y[:ende - s0]
    key = (zone['herkunft'], round(zone['root'], 2))
    inst.benutzt.setdefault(key, set()).add(int(round(pitch)))


# ---------------------------------------------------------------- Hall, Filter
def raum_ir(rt60=1.8, laenge=3.0, predelay=0.018, seed=7):
    """Synthetische Raumantwort: frühe Reflexionen + dunkler werdender Nachhall, Hochpass 200 Hz."""
    rng = np.random.default_rng(seed)
    n = int(laenge * SR)
    t = np.arange(n) / SR
    abfall = np.exp(-6.91 * t / rt60)
    rausch = rng.standard_normal((n, 2)) * abfall[:, None]
    blk = 2048
    for s in range(0, n, blk):
        seg = rausch[s:s + blk]
        F = np.fft.rfft(seg, axis=0)
        f = np.fft.rfftfreq(len(seg), 1 / SR)
        fc = 8000 * (2200 / 8000) ** min(1.0, s / SR / rt60)
        F *= (1 / np.sqrt(1 + (f / fc) ** 4))[:, None]
        rausch[s:s + blk] = np.fft.irfft(F, n=len(seg), axis=0)
    ein = np.clip(t / 0.04, 0, 1)
    ir = rausch * ein[:, None] * 0.6
    for d, g, ch in [(0.009, 0.45, 0), (0.013, 0.42, 1), (0.019, 0.33, 0), (0.026, 0.3, 1), (0.033, 0.24, 0),
                     (0.041, 0.2, 1), (0.052, 0.16, 0), (0.061, 0.14, 1)]:
        ir[int(d * SR), ch] += g
    pd = int(predelay * SR)
    ir = np.concatenate([np.zeros((pd, 2)), ir])
    ir /= np.sqrt((ir ** 2).sum(axis=0)).max()
    N = 1 << (len(ir) - 1).bit_length()
    f = np.fft.rfftfreq(N, 1 / SR)
    H = (f / 200) ** 2 / np.sqrt(1 + (f / 200) ** 4)
    return np.stack([np.fft.irfft(np.fft.rfft(ir[:, c], N) * H, N)[:len(ir)] for c in (0, 1)], axis=1)


def atem(puffer, start_s, dauer_s, amp, seed=0):
    """Hörbares Einatmen zwischen Phrasen: Rauschen 300–4000 Hz mit weichem An- und Abklingen."""
    rng = np.random.default_rng(seed)
    n = int(dauer_s * SR)
    w = rng.standard_normal(n)
    F = np.fft.rfft(w)
    f = np.fft.rfftfreq(n, 1 / SR)
    F *= np.exp(-((np.log(np.maximum(f, 1) / 1300)) ** 2) / 1.0) * (f > 250)
    w = np.fft.irfft(F, n)
    w /= np.abs(w).max() + 1e-12
    w *= np.sin(np.linspace(0, math.pi, n)) ** 2 * amp
    s0 = int(start_s * SR)
    e = min(len(puffer), s0 + n)
    if e > s0:
        puffer[s0:e, 0] += w[:e - s0]
        puffer[s0:e, 1] += w[:e - s0]


def raum_bild(rt60=1.5, raum=(26.0, 17.0, 11.0), quelle=(9.0, 6.0, 1.5), hoerer=(13.0, 12.5, 2.0), laenge=2.5, seed=11):
    """Raumantwort aus frühen Reflexionen (Spiegelquellen bis 3. Ordnung eines Quaders, frequenzabhängig gedämpft,
    Stereo nach Einfallswinkel) und diffusem Nachhall (wie raum_ir), Hochpass 120 Hz."""
    c = 343.0
    n = int(laenge * SR)
    ir = np.zeros((n, 2))
    L = np.array(raum)
    q, h = np.array(quelle), np.array(hoerer)
    d0 = np.linalg.norm(q - h)
    for i in range(-3, 4):
        for j in range(-3, 4):
            for k in range(-2, 3):
                ordnung = abs(i) + abs(j) + abs(k)
                if ordnung == 0 or ordnung > 3:
                    continue
                bild = np.array([(i + (i % 2)) * L[0] + (1 - 2 * (i % 2)) * q[0],
                                 (j + (j % 2)) * L[1] + (1 - 2 * (j % 2)) * q[1],
                                 (k + (k % 2)) * L[2] + (1 - 2 * (k % 2)) * q[2]])
                v = bild - h
                d = np.linalg.norm(v)
                t = (d - d0) / c + 0.004
                idx = int(t * SR)
                if idx >= n:
                    continue
                g = (d0 / d) * 0.78 ** ordnung
                az = math.atan2(v[0], v[1])
                pl, pr = math.cos((math.sin(az) + 1) * math.pi / 4), math.sin((math.sin(az) + 1) * math.pi / 4)
                ir[idx, 0] += g * pl * math.sqrt(2) * 0.55
                ir[idx, 1] += g * pr * math.sqrt(2) * 0.55
    # frühe Reflexionen leicht verschmieren und dunkler machen (Wandabsorption)
    N = 1 << (n - 1).bit_length()
    f = np.fft.rfftfreq(N, 1 / SR)
    tief = 1 / np.sqrt(1 + (f / 6000) ** 2)
    ir = np.stack([np.fft.irfft(np.fft.rfft(ir[:, ch], N) * tief, N)[:n] for ch in (0, 1)], axis=1)
    tail = raum_ir(rt60=rt60, laenge=laenge, predelay=0.045, seed=seed)[:n]
    tail *= np.sqrt((ir ** 2).sum()) / (np.sqrt((tail ** 2).sum()) + 1e-12) * 1.6
    ir = ir + tail[:n]
    H = (f / 120) ** 2 / np.sqrt(1 + (f / 120) ** 4)
    ir = np.stack([np.fft.irfft(np.fft.rfft(ir[:, ch], N) * H, N)[:n] for ch in (0, 1)], axis=1)
    ir /= np.sqrt((ir ** 2).sum(axis=0)).max()
    return ir


def falte(x, ir):
    n = len(x) + len(ir) - 1
    Nf = 1 << (n - 1).bit_length()
    out = np.zeros((n, 2))
    for c in (0, 1):
        out[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], Nf) * np.fft.rfft(ir[:, c], Nf), Nf)[:n]
    return out


def eq(x, kurve):
    N = 1 << (len(x) - 1).bit_length()
    f = np.fft.rfftfreq(N, 1 / SR)
    H = kurve(f)
    return np.stack([np.fft.irfft(np.fft.rfft(x[:, c], N) * H, N)[:len(x)] for c in (0, 1)], axis=1)


FILTER = {
    # Dämpfer: Höhen ab etwa 2,5 kHz abgesenkt (−6 dB bei 4 kHz, −12 dB bei 8 kHz)
    'sordino': lambda f: 1 / np.sqrt(1 + (f / 3800) ** 2.4) * (1 + 0.12 * np.exp(-((f - 700) / 400) ** 2)),
    # Summen: Vokal „a“ abdunkeln (Formanten über ~1 kHz stark abgesenkt) -> näher an „u/m“
    'summen': lambda f: 1 / np.sqrt(1 + (f / 1100) ** 4) * (1 + 0.25 * np.exp(-((f - 350) / 200) ** 2)),
    # Spieluhr: sehr tiefe Anteile weg (kleiner Resonanzkörper), Glanz über 3 kHz leicht betont
    # Hörvariante „dunkler“: Höhen über 3 kHz um 6 dB abgesenkt (sanfter Kuhschwanz)
    'dunkel': lambda f: np.sqrt((1 + 10 ** (-12 / 20) * (f / 3000) ** 4) / (1 + (f / 3000) ** 4)),
    'drehorgel': lambda f: (f / 90) ** 2 / (1 + (f / 90) ** 2) * (1 + 0.5 / np.sqrt(1 + (1800 / np.maximum(f, 1)) ** 4))
                           / np.sqrt(1 + (f / 7000) ** 4),
    'spieluhr': lambda f: (f / 250) ** 2 / np.sqrt(1 + (f / 250) ** 4) * (1 + 0.3 / np.sqrt(1 + (3000 / np.maximum(f, 1)) ** 4)),
    # Summen „mm“ (geschlossene Lippen): Tiefpass um 1 kHz (2. Ordnung), Nasalresonanz um 250 Hz, Obertöne schwach
    'mm': lambda f: 1 / (1 + (f / 1000) ** 4) ** 0.5 * (1 + 0.35 * np.exp(-((f - 250) / 120) ** 2)) * (f / 90) ** 2 / np.sqrt(1 + (f / 90) ** 4),
    # Chor „oo“: Tiefpass um 1,4 kHz, Grundtonbereich etwas wärmer
    'oo': lambda f: 1 / (1 + (f / 1400) ** 4) ** 0.5 * (1 + 0.2 * np.exp(-((f - 400) / 250) ** 2)) * (f / 90) ** 2 / np.sqrt(1 + (f / 90) ** 4),
    # Klavier: leicht weicher
    'klavier': lambda f: 1 / np.sqrt(1 + (f / 9000) ** 2),
}


# ---------------------------------------------------------------- Humanisierung
def kurbel(mix, cents=8.0, hz=0.8, verzoegerung_s=0.004, balg_db=0.8, seed=71):
    """Drehorgel: gemeinsame langsame Tonhöhenschwankung aller Pfeifen (Kurbel ungleichmäßig gedreht, variable
    Verzögerung) und leichtes Atmen des Balgs (Lautstärke). Mittlere Verzögerung verzoegerung_s (in den Zeiten berücksichtigt)."""
    n = len(mix)
    t = np.arange(n) / SR
    r = np.random.default_rng(seed)
    # Drehzahl schwankt: Grundfrequenz der Kurbel mit kleiner Zufallsdrift
    drift = np.cumsum(r.normal(0, 1, n // 4410 + 2)); drift = np.interp(t, np.arange(len(drift)) * 0.1, drift)
    drift = drift / (np.abs(drift).max() + 1e-9)
    phase = 2 * np.pi * hz * t + 0.6 * drift
    a = (2 ** (cents / 1200) - 1) / (2 * np.pi * hz)            # Amplitude der Verzögerung für ±cents
    d = verzoegerung_s + min(a, verzoegerung_s * 0.95) * np.sin(phase)
    pos = np.clip(np.arange(n) - d * SR, 0, n - 1)
    i0 = np.floor(pos).astype(int); fr = pos - i0; i1 = np.minimum(i0 + 1, n - 1)
    out = mix[i0] * (1 - fr)[:, None] + mix[i1] * fr[:, None] if mix.ndim == 2 else mix[i0] * (1 - fr) + mix[i1] * fr
    balg = 10 ** (balg_db / 20 * np.sin(2 * phase + 0.4) / 2)   # Balg: zwei Hübe je Kurbelumdrehung
    return out * (balg[:, None] if mix.ndim == 2 else balg)


class Mensch:
    def __init__(self, seed):
        self.r = np.random.default_rng(seed)

    def vel(self, v):
        return int(np.clip(v + self.r.integers(-6, 7), 1, 127))

    def zeit(self, sigma=0.006):
        return float(np.clip(self.r.normal(0, sigma), -0.014, 0.014))

    def laenge(self):
        return float(self.r.uniform(1.00, 1.10))


# ---------------------------------------------------------------- Dateien
def schreibe_wav(mix, pfad):
    os.makedirs(os.path.dirname(os.path.abspath(pfad)), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                    '-c:a', 'pcm_s24le', pfad], input=mix.astype(np.float32).tobytes(), check=True)


def lies_audio(pfad, kanaele=2, sr=SR):
    roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', pfad, '-ac', str(kanaele), '-ar', str(sr), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(roh, dtype=np.float32).astype(np.float64)
    return x.reshape(-1, kanaele) if kanaele > 1 else x


def schreibe_mp3(wav, mp3):
    """Wie skripte/mp3.sh: Mono, 44,1 kHz, 96 kbit/s, loudnorm I=-18 TP=-2 (zweipassig), 20 ms ein-, 0,5 s ausblenden."""
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav],
                             capture_output=True, text=True, check=True).stdout)
    st = max(0.0, d - 0.5)
    pan = 'pan=mono|c0=0.5*c0+0.5*c1'
    t = subprocess.run(['ffmpeg', '-nostats', '-i', wav, '-af', pan + ',loudnorm=I=-18:TP=-2:LRA=11:print_format=json',
                        '-f', 'null', '-'], capture_output=True, text=True).stderr
    j = json.loads(t[t.rindex('{'):t.rindex('}') + 1])
    m = (f"measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:"
         f"measured_thresh={j['input_thresh']}:offset={j['target_offset']}")
    af = (f'{pan},loudnorm=I=-18:TP=-2:LRA=11:{m}:linear=true,afade=t=in:st=0:d=0.02,'
          f'afade=t=out:st={st}:d=0.5')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', af, '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame',
                    '-b:a', '96k', mp3], check=True)
