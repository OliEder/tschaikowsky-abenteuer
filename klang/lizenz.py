"""Lizenzprüfung am Inhalt: Ist jede benutzte Datei aus „DS Orchestra Complete“ deckungsgleich mit einer Datei einer
belegten Quelle (VSCO 2 CE, Sonatina Symphonic Orchestra)?

Aufruf: python3 -I klang/lizenz.py                 prüft alle DS-Dateien aus den Dateiwahl-Berichten der im Projekt
                                                   liegenden Fassungen und die Klavierzonen der Einzeltöne
Schreibt klang/berichte/lizenz-pruefung.json. Originale werden von GitHub geladen (nichts im Repository wird berührt):
  VSCO 2 CE  github.com/sgossner/VSCO-2-CE, Commit 440300901dfe (CC0)             -> ../dl/vsco/<Pfad im Quellbaum>
  Sonatina   github.com/peastman/sso, Commit 825e240ee518 (CC Sampling Plus 1.0)  -> ../dl/sso/vergleich/<Datei>

Verfahren: beide Dateien nach Mono 22,05 kHz; ein Stück der DS-Datei (ab 0,05 s, bis 1,5 s lang) wird in der Quelldatei
gesucht (normierte Kreuzkorrelation, FFT). Liegt der Wert unter 0,98, wird das Stück zusätzlich um −60 bis +60 Cent
umgerechnet (VPO hat manche Dateien nachgestimmt) und der beste Wert genommen. Urteil:
  deckungsgleich        Korrelation >= 0,98 ohne Umrechnung
  umgestimmt            Korrelation >= 0,98 erst nach Umrechnung um x Cent (bearbeitete Fassung derselben Aufnahme)
  nicht deckungsgleich  darunter (Herkunft am Inhalt nicht belegt)
  ohne Quelle           keine namensgleiche Datei im Quellbaum
"""
import os, sys, json, re, subprocess, urllib.parse, urllib.request
import numpy as np
HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.dirname(HIER)
DS = json.load(open(os.path.join(HIER, 'config.json'), encoding='utf-8'))['bibliothek']
VSCO_KLON = json.load(open(os.path.join(HIER, 'config.json'), encoding='utf-8'))['vsco']
VSCO_COMMIT = '440300901dfe9275fd84e0b7763af1f8443ae62e'
SSO_COMMIT = '825e240ee518103e11903c49f42983914ed713cc'
DL_VSCO = os.path.join(WURZEL, 'dl', 'vsco')
DL_SSO = os.path.join(WURZEL, 'dl', 'sso', 'vergleich')
SR = 22050
_baum = {}


def vsco_baum():
    if 'vsco' not in _baum:                        # nur die Namensliste aus dem lokalen Klon (keine Dateien werden geholt)
        t = subprocess.run(['git', '-C', VSCO_KLON, 'ls-tree', '-r', '--name-only', VSCO_COMMIT], capture_output=True, text=True).stdout
        _baum['vsco'] = [z for z in t.split('\n') if z.endswith('.wav')]
    return _baum['vsco']


def sso_baum():
    if 'sso' not in _baum:
        p = os.path.join(WURZEL, 'dl', 'sso', 'baum.json')
        if not os.path.exists(p):
            d = json.load(urllib.request.urlopen(f'https://api.github.com/repos/peastman/sso/git/trees/{SSO_COMMIT}?recursive=1'))
            json.dump([e['path'] for e in d['tree'] if e['path'].endswith('.wav')], open(p, 'w', encoding='utf-8'))
        _baum['sso'] = json.load(open(p, encoding='utf-8'))
    return _baum['sso']


def laden(url, ziel):
    if not os.path.exists(ziel):
        os.makedirs(os.path.dirname(ziel), exist_ok=True)
        urllib.request.urlretrieve(url, ziel + '.teil')
        os.replace(ziel + '.teil', ziel)
    return ziel


def vsco_datei(rel):
    """Datei des VSCO-Quellbaums (Pfad wie im Repository) lokal bereitstellen: Klon, sonst ../dl/vsco, sonst laden."""
    lokal = os.path.join(VSCO_KLON, rel)
    if os.path.exists(lokal):
        return lokal
    return laden(f'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/{VSCO_COMMIT}/' + urllib.parse.quote(rel), os.path.join(DL_VSCO, rel))


def quelle(ds_rel):
    """(Quelle, Pfad im Quellbaum, lokale Datei) zu einer DS-Datei; None, wenn es keine namensgleiche Datei gibt."""
    name = os.path.basename(ds_rel)
    kern = re.sub(r'-PB(-loop)?\.wav$', '.wav', name)
    kand = [kern]
    m = re.match(r'(LDFlute_susvib_[A-G]#?\d)\.wav$', kern)
    if m:                                           # VPO hat bei zwei Dateien „_v1_1“ aus dem Namen gestrichen
        kand.append(m.group(1) + '_v1_1.wav')
    for k in kand:
        tr = [p for p in vsco_baum() if os.path.basename(p) == k]
        if tr:
            return 'VSCO 2 CE', tr[0], vsco_datei(tr[0])
    for k in kand:
        tr = [p for p in sso_baum() if os.path.basename(p) == k and '/Samples/' in p]
        if tr:
            url = f'https://raw.githubusercontent.com/peastman/sso/{SSO_COMMIT}/' + urllib.parse.quote(tr[0])
            return 'Sonatina', tr[0], laden(url, os.path.join(DL_SSO, os.path.basename(tr[0])))
    return None


def lies(p):
    x = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(x, dtype=np.float32).astype(float)


def korr(seg, b):
    seg = seg - seg.mean(); b = b - b.mean()
    n = len(seg)
    if len(b) < n:
        b = np.concatenate([b, np.zeros(n - len(b) + 1)])
    N = 1 << int(np.ceil(np.log2(len(b) + n)))
    c = np.fft.irfft(np.fft.rfft(b, N) * np.conj(np.fft.rfft(seg, N)), N)[:len(b) - n + 1]
    cs = np.concatenate([[0.0], np.cumsum(b ** 2)])
    e = np.sqrt((cs[n:] - cs[:-n]) * (seg ** 2).sum()) + 1e-9
    return float((c / e).max())


def vergleiche(ds_pfad, quell_pfad):
    a, b = lies(ds_pfad), lies(quell_pfad)
    laut = np.where(np.abs(a) > 0.05 * np.abs(a).max())[0]
    i0 = (int(laut[0]) if len(laut) else 0) + int(0.05 * SR)
    seg = a[i0:i0 + int(min(1.5, max(0.25, (len(a) - i0) / SR * 0.6)) * SR)]
    k0 = korr(seg, b)
    erg = {'laenge_ds_s': round(len(a) / SR, 2), 'laenge_quelle_s': round(len(b) / SR, 2), 'korrelation': round(k0, 3), 'cent': 0}
    if k0 >= 0.98:
        erg['urteil'] = 'deckungsgleich'
        return erg
    best = (k0, 0)
    for cent in list(range(-60, 61, 2)):
        if cent == 0:
            continue
        r = 2 ** (cent / 1200)                       # DS-Stück so umrechnen, als wäre es um cent höher gestimmt worden
        s2 = np.interp(np.arange(0, len(seg) - 1, 1 / r), np.arange(len(seg)), seg)
        k = korr(s2, b)
        if k > best[0]:
            best = (k, cent)
    if best[1] != 0:                                 # fein nachsuchen
        for cent in np.arange(best[1] - 2, best[1] + 2.01, 0.25):
            r = 2 ** (cent / 1200)
            s2 = np.interp(np.arange(0, len(seg) - 1, 1 / r), np.arange(len(seg)), seg)
            k = korr(s2, b)
            if k > best[0]:
                best = (k, float(cent))
    erg.update({'korrelation_umgerechnet': round(best[0], 3), 'cent': best[1],
                'urteil': 'umgestimmt' if best[0] >= 0.98 else 'nicht deckungsgleich'})
    return erg


def ds_dateien():
    """DS-Dateien der im Projekt liegenden Fassungen (aus den Dateiwahl-Berichten) und der Klavier-Einzeltöne."""
    out = {}
    projekt = '/Users/oliver-marcuseder/01-vibe-coding/tschaikowsky-abenteuer/.worktrees/medien/audio/stuecke'
    extra = [a for a in sys.argv[1:] if not a.startswith('--')]
    namen = [f[:-4] for d, _, ff in os.walk(projekt) for f in ff if f.endswith('.mp3')] + extra
    for name in sorted(namen):
        rep = os.path.join(HIER, 'berichte', name + '-dateiwahl.txt')
        if not os.path.exists(rep):
            continue
        for z in open(rep, encoding='utf-8'):
            herk = z.split(']', 1)[1].strip()
            if herk.startswith('DS Orchestra Complete: '):
                out.setdefault(herk.split(': ', 1)[1], set()).add((name, z.split(' Grundton')[0].strip()))
    os.environ.setdefault('KLANG_LEISE', '1')
    sys.path.insert(0, HIER)
    import instrumente as I
    inst = I.neu('Klavier rechts')
    for m in range(48, 85):                          # Einzeltöne klavier c3–c6 (spiel.py: Anschlag 72)
        z = inst.waehle(m, 72)
        out.setdefault(os.path.relpath(z['pfad'], DS), set()).add(('spiel/klavier', 'Klavier rechts'))
    return out


def main():
    erg = {}
    for rel, wo in sorted(ds_dateien().items()):
        q = quelle(rel)
        e = {'benutzt_in': sorted({w[0] for w in wo}), 'instrumente': sorted({w[1] for w in wo})}
        if q is None:
            e.update({'urteil': 'ohne Quelle'})
        else:
            e.update({'quelle': q[0], 'quelldatei': q[1]})
            e.update(vergleiche(os.path.join(DS, rel), q[2]))
        erg[rel] = e
        print(f"{e['urteil']:22s} {e.get('korrelation', '')!s:6} {e.get('korrelation_umgerechnet', '')!s:6} {e.get('cent', '')!s:6} "
              f"{os.path.basename(rel):40s} {e.get('quelle', '-'):10s} {len(e['benutzt_in'])} Fassungen", flush=True)
    json.dump(erg, open(os.path.join(HIER, 'berichte', 'lizenz-pruefung.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    import collections
    print(collections.Counter(e['urteil'] for e in erg.values()))


if __name__ == '__main__':
    main()
