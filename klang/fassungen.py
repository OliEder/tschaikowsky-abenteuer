"""Profile (klang/profile/<name>.json): aus den Ereignissen eines Notentexts die Ereignisse einer Fassung machen.

Ein Profil legt je Rolle fest, ob sie erklingt, auf welchem Instrument, in welcher Oktave und wie dicht.
Das Profil „orchester“ lässt alles, wie es ist (Instrumente des Notentexts).
"""
import os, json, copy
import notentext as NT
import reduktion as RD

HIER = os.path.dirname(os.path.abspath(__file__))


STANDARDMUSTER = {'4/4': 'wechsel', '3/4': 'walzer', '3/8': 'achtel3', '2/4': 'partitur'}


def lade(name):
    with open(os.path.join(HIER, 'profile', name + '.json'), encoding='utf-8') as f:
        return json.load(f)


def alle():
    return sorted(f[:-5] for f in os.listdir(os.path.join(HIER, 'profile')) if f.endswith('.json'))


def pruefe(pr):
    f = []
    for k in ('id', 'name', 'beschreibung', 'rollen', 'hall'):
        if k not in pr:
            f.append(f'Feld fehlt: {k}')
    for r, d in pr.get('rollen', {}).items():
        if r not in NT.ROLLEN:
            f.append(f'unbekannte Rolle {r}')
        if d is None:
            continue
        if 'instrument' not in d:
            f.append(f'{r}: instrument fehlt')
    if 'melodie' not in pr.get('rollen', {}) or pr['rollen']['melodie'] is None:
        f.append('melodie muss erklingen')
    return f


def _median(xs):
    xs = sorted(xs)
    return xs[len(xs) // 2] if xs else 60


def melodie_oktave(st, ev, regel):
    """Verschiebung (Halbtöne, Vielfaches von 12) der Melodie gegenüber der Partitur."""
    if regel in (None, 'original'):
        return 0
    if isinstance(regel, int):
        return regel
    mel = [e['midi'] for e in ev if e['rolle'] == 'melodie']
    if regel.get('modus') == 'katalog' and st.get('katalog'):
        return -st['katalog']['oktave_klingend']
    lo, hi = regel['lage']
    m = _median(mel)
    if lo <= m <= hi:
        return 0
    best = None
    for k in (-24, -12, 12, 24, 36):
        if lo <= m + k <= hi and (best is None or abs(k) < abs(best)):
            best = k
    if best is None:
        best = 12 * round(((lo + hi) / 2 - m) / 12)
    return best


def falte(p, lo, hi):
    while p < lo:
        p += 12
    while p > hi:
        p -= 12
    return p


def rhythmisieren(evs, schlag):
    """Lange Begleitnoten in wiederholte Anschläge je Schlag teilen (für gezupfte/angeschlagene Klänge)."""
    out = []
    for e in evs:
        if e['dauer'] <= schlag * 1.01:
            out.append(e)
            continue
        q = e['beginn']
        ende = e['beginn'] + e['dauer']
        erst = True
        while q < ende - 1e-6:
            n = dict(e)
            n['beginn'] = round(q, 5)
            n['dauer'] = round(min(schlag, ende - q), 5)
            if not erst:
                n['dyn'] = max(1, e['dyn'] - 6)
                n['art'] = ''
            out.append(n)
            erst = False
            q += schlag
    return out


def schlag_einheit(st):
    """Schlag in Vierteln: punktierte Viertel bei x/8-Takten (3/8, 6/8), sonst Viertel."""
    return 1.5 if st['takt'].endswith('/8') else 1.0


def ausduennen(evs, regel, V, einheit):
    """'takt': nur Noten auf der Eins; 'schlaege': nur Noten auf Schlaganfängen; Zahl: nur Noten auf diesem Raster (Viertel)."""
    if not regel:
        return evs
    if regel == 'takt':
        raster = V
    elif regel == 'schlaege':
        raster = einheit
    else:
        raster = float(regel)
    out = []
    for e in evs:
        pos = e['beginn'] - (e['takt'] - 1) * V
        r = pos / raster
        if abs(r - round(r)) < 1e-3:
            out.append(e)
    return out


def akkord_max(evs, n, oben=True):
    """Je Einsatzzeit höchstens n Töne (die höchsten oder die tiefsten), doppelte Töne entfernt."""
    gruppen = {}
    for e in evs:
        gruppen.setdefault(round(e['beginn'], 4), []).append(e)
    out = []
    for q, g in sorted(gruppen.items()):
        seen = {}
        for e in g:
            seen.setdefault(e['midi'], e)
        g2 = sorted(seen.values(), key=lambda e: e['midi'], reverse=oben)[:n]
        out.extend(sorted(g2, key=lambda e: e['midi']))
    return out


def anwenden(st, pr, ev):
    """Ereignisse eines Notentexts -> Ereignisse der Fassung; Rückgabe (ereignisse, info)."""
    V = st['viertel_je_takt']
    info = {'melodie_verschiebung': 0}
    if pr.get('nur_instrumente'):                   # Ortsfassung: nur einzelne Instrumente des Notentexts (z. B. Streicher)
        ev = [e for e in ev if e['inst'] in pr['nur_instrumente']]
    if pr.get('nur_stimmen'):                       # Solofassung: nur diese Stimmen (id), je mit Taktgrenzen [von, bis]
        ev = [e for e in ev if e['stimme'] in pr['nur_stimmen'] and pr['nur_stimmen'][e['stimme']][0] <= e['takt'] <= pr['nur_stimmen'][e['stimme']][1]]
    if pr.get('instrument_ersatz'):                 # Hörvariante: Instrument durch ein anderes ersetzen
        ev = [dict(e, inst=pr['instrument_ersatz'].get(e['inst'], e['inst'])) for e in ev]
    if pr.get('instrument_oktave'):                 # Hörvariante: einzelne Instrumente oktaviert (nicht partiturgetreu)
        ev = [dict(e, midi=e['midi'] + pr['instrument_oktave'].get(e['inst'], 0)) for e in ev]
    if pr.get('unveraendert'):
        return ev, info
    neu = []
    red = pr.get('reduktion')
    for rolle, d in pr['rollen'].items():
        if d is None:
            continue
        if red and rolle in ('begleitung', 'bass', 'gegenstimme'):
            continue
        evs = [dict(e) for e in ev if e['rolle'] == rolle]
        if not evs:
            continue
        if rolle == 'melodie':
            k = melodie_oktave(st, ev, d.get('oktave'))
            # feste Oktave je Profil aus dem Notentext (z. B. wenn der Katalog bewusst eine Oktave tiefer notiert ist)
            k = st.get('auffuehrung', {}).get('melodie_oktave', {}).get(pr.get('id'), k)
            info['melodie_verschiebung'] = k
            je = {}
            regel = d.get('oktave') or {}
            je_stimme = isinstance(regel, dict) and (regel.get('je_stimme') or st.get('auffuehrung', {}).get('melodie_je_stimme'))
            if je_stimme and st.get('katalog'):
                # Stimmen, die die Katalog-Melodie nicht tragen, eigene Oktave: Höchstton ≤ lage_hi + 2, Median nahe der Katalog-Stimme
                folge = NT.katalog_folge(st)
                k_stimmen = {e['stimme'] for e in evs for q, _ in folge if e['beginn'] - 1e-6 <= q < e['beginn'] + e['dauer'] - 1e-6}
                ziel = _median([e['midi'] + k for e in evs if e['stimme'] in k_stimmen])
                for sname in {e['stimme'] for e in evs} - k_stimmen:
                    tm = [e['midi'] for e in evs if e['stimme'] == sname]
                    kand = [j for j in (-24, -12, 0, 12, 24) if max(tm) + j <= regel['lage'][1] + 2] or [min((-24, -12, 0, 12, 24), key=lambda j: abs(max(tm) + j - regel['lage'][1]))]
                    je[sname] = min(kand, key=lambda j: abs(_median(tm) + j - ziel))
                info['melodie_verschiebung_je_stimme'] = je
            for e in evs:
                e['midi'] += je.get(e['stimme'], k)
        elif d.get('lage'):
            lo, hi = d['lage']
            for e in evs:
                e['midi'] = falte(e['midi'], lo, hi)
        u = schlag_einheit(st)
        evs = ausduennen(evs, d.get('ausduennen'), V, u)
        if d.get('rhythmisieren'):
            r = d['rhythmisieren']
            evs = rhythmisieren(evs, V if r == 'takt' else u if r == 'schlag' else float(r))
        if d.get('akkord_max'):
            evs = akkord_max(evs, d['akkord_max'], oben=d.get('akkord_oben', True))
        inst = d['instrument']
        for e in evs:
            if inst != 'original':
                e['inst'] = inst if isinstance(inst, str) else inst.get(e['stimme'], inst.get('*'))
            if d.get('art'):
                e['art'] = d['art']
            if d.get('dauer_max'):
                e['dauer'] = min(e['dauer'], d['dauer_max'])
            e['stimme'] = d.get('stimme', e['stimme'])
            e['pegel_rolle'] = d.get('pegel_db', 0.0)
        neu.extend(evs)
    # Reduktion: Begleitung, Bass und Gegenstimmen als spielbarer Satz der linken Hand
    if red:
        for e in neu:
            if e['rolle'] == 'melodie':
                e['hand'] = 'R'
        opt = dict(red)
        opt['muster'] = red.get('muster') or st.get('reduktion', {}).get('muster') or STANDARDMUSTER.get(st['takt'], 'partitur')
        von, bis = min(e['takt'] for e in ev), max(e['takt'] for e in ev)
        neu.extend(RD.reduktion(st, ev, [e for e in neu if e['rolle'] == 'melodie'], opt, von, bis))
        info['reduktion_muster'] = opt['muster']
    # Begleitung nie über der Melodie (Klavier, Celesta, Spieluhr): Töne zu nah an/über der Melodie eine Oktave tiefer
    if pr.get('unter_melodie'):
        mel = sorted((e['beginn'], e['beginn'] + e['dauer'], e['midi']) for e in neu if e['rolle'] == 'melodie')
        for e in neu:
            if e['rolle'] in ('begleitung', 'gegenstimme'):
                m = [p for a, b, p in mel if a <= e['beginn'] + 1e-6 < b]
                if m:
                    while e['midi'] > min(m) - pr['unter_melodie']:
                        e['midi'] -= 12
    # Glanz der Spieluhr: leicht verstimmte, minimal verzögerte Doppelung der Melodie
    gl = pr.get('glanz')
    if gl:
        # Mittlere Tonhöhe aus Melodie und Glanz soll die Nenntonhöhe treffen: liegt der pegelgewichtete Mittelwert der
        # Glanz-Verstimmungen merklich daneben (> 0,5 Cent, z. B. Drehorgel nur +5 Cent), Melodie und Glanz gegenläufig verschieben
        w = 10 ** (gl['pegel_db'] / 20)
        versatz = sum(c * w for c in gl['cents']) / (1 + w * len(gl['cents']))
        if abs(versatz) <= 0.5:
            versatz = 0.0
        info['glanz_ausgleich_cent'] = round(-versatz, 2)
        for e in neu:
            if e['rolle'] == 'melodie' and versatz:
                e['midi'] -= versatz / 100.0
        dopp = []
        for e in neu:
            if e['rolle'] == 'melodie':
                for c in gl['cents']:
                    n = dict(e)
                    n['midi'] = e['midi'] + c / 100.0
                    n['inst'] = gl['instrument']
                    n['stimme'] = 'Glanz'
                    n['pegel_rolle'] = gl['pegel_db']
                    n['verzoegerung'] = gl.get('verzoegerung_s', 0.0)
                    n['rolle'] = 'melodie'
                    n['glanz'] = True
                    dopp.append(n)
        neu.extend(dopp)
    # Atempausen an Phrasenenden (Summen)
    at = pr.get('atem')
    if at:
        # Atem an den Bogenenden der Melodie, wenn die Partitur Bögen liefert; sonst an den festen Phrasenenden
        boegen = sorted({round(e['beginn'] + e['dauer'], 4) for e in neu if e['rolle'] == 'melodie' and e.get('bogen_ende')})
        enden = boegen if boegen else st.get('phrasen', [])
        info['atem'] = 'Bogenenden der Partitur' if boegen else 'Phrasenenden (fest)'
        for e in neu:
            if e['rolle'] != 'melodie':
                continue
            ende = e['beginn'] + e['dauer']
            for p in enden:
                if e['beginn'] < p - 1e-6 and ende >= p - 1e-6:
                    e['atem_s'] = at['pause_s']
    neu.sort(key=lambda e: (e['beginn'], e['stimme']))
    return neu, info
