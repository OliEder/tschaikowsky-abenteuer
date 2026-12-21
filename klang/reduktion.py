"""Reduktion: aus den Begleitstimmen (rolle begleitung, bass, gegenstimme) einen spielbaren Satz für zwei Hände machen.

Die rechte Hand spielt die Melodie (kommt aus dem Profil), die linke Hand den Satz aus dieser Funktion:
an jedem Punkt eines Begleitmusters wird gehört, was in der Partitur gerade klingt; daraus entstehen der Basston
(tiefster Ton der Bassstimmen) und ein dichter Akkord (bis zu drei weitere Tonklassen, eng gelegt, unter der Melodie).

Muster (Position im Takt in Vierteln, Art):  B = Basston, A = Akkord, BA = beides, a = ein einzelner Akkordton
  'partitur'  Einsätze der Begleitstimmen auf einem Raster (Standard 0,5 Viertel): B, wo eine Bassstimme einsetzt,
              A, wo nur Begleitstimmen einsetzen (Zuckerfee-Pizzicati, Walzer)
  'wechsel'   4/4: B A B A (Marsch: Bass und Akkord im Wechsel)
  'walzer'    3/4: B A A
  'achtel3'   3/8: B A A (Achtel)
  'duenn'     Spieluhr: Basston auf der Eins, ein Akkordton auf der Taktmitte
Prüfung der Spielbarkeit: spielbarkeit() (Spanne einer Hand ≤ Dezime = 16 Halbtöne, ≤ 5 Töne je Hand, ≤ 10 gesamt).
"""
MUSTER = {
    'wechsel': [(0.0, 'B'), (1.0, 'A'), (2.0, 'B'), (3.0, 'A')],
    'walzer': [(0.0, 'B'), (1.0, 'A'), (2.0, 'A')],
    'achtel3': [(0.0, 'B'), (0.5, 'A'), (1.0, 'A')],
    'zweier': [(0.0, 'B'), (0.5, 'A'), (1.0, 'B'), (1.5, 'A')],
}


def _klingt(ev, q, dauer_min=0.0):
    return [e for e in ev if e['beginn'] - 1e-6 <= q < e['beginn'] + e['dauer'] - 1e-6]


def _falte(p, lo, hi):
    """In [lo, hi] legen (Bereich muss mindestens eine Oktave umfassen)."""
    assert hi - lo >= 11, 'Lage zu eng'
    while p < lo:
        p += 12
    while p > hi:
        p -= 12
    return p


def punkte(st, ev, muster, von, bis, raster=0.5):
    """Liste (beginn, art) der Anschläge im Ausschnitt."""
    V = st['viertel_je_takt']
    out = []
    if muster == 'partitur':
        bass_ein = {round(e['beginn'], 4) for e in ev if e['rolle'] == 'bass'}
        alle_ein = {round(e['beginn'], 4) for e in ev}
        for q in sorted(alle_ein):
            pos = q - (int(q // V)) * V
            r = pos / raster
            if abs(r - round(r)) > 1e-3:
                continue
            art = 'BA' if q in bass_ein and any(abs(q - x) < 1e-4 for x in alle_ein - bass_ein) else ('B' if q in bass_ein else 'A')
            out.append((q, art))
        return out
    if muster == 'duenn':
        mitte = V / 2 if V >= 2 else V * 2 / 3
        m = [(0.0, 'B'), (round(mitte * 2) / 2, 'a')]
    else:
        m = MUSTER[muster]
    for t in range(von, bis + 1):
        for pos, art in m:
            out.append(((t - 1) * V + pos, art))
    return out


def reduktion(st, ev, mel, opt, von, bis):
    """ev: Ereignisse des Ausschnitts (Partitur), mel: Melodie-Ereignisse der Fassung (schon in ihrer Lage).
    opt: muster, bass_lage, akkord_lage, akkord_toene, unter_melodie, instrument, pegel_bass_db, pegel_akkord_db.
    Rückgabe: Ereignisse der linken Hand (hand='L')."""
    quelle = [e for e in ev if e['rolle'] in ('begleitung', 'bass', 'gegenstimme')]
    if not quelle:
        return []
    V = st['viertel_je_takt']
    pkt = punkte(st, quelle, opt['muster'], von, bis, opt.get('raster', 0.5))
    ende_ausschnitt = bis * V
    out = []
    for i, (q, art) in enumerate(pkt):
        kl = _klingt(quelle, q)
        if not kl:
            continue
        naechster = pkt[i + 1][0] if i + 1 < len(pkt) else ende_ausschnitt
        dauer = max(0.25, min(naechster - q, V)) * opt.get('dauerfaktor', 0.9)
        bass_t = [e for e in kl if e['rolle'] == 'bass'] or kl
        bass = min(e['midi'] for e in bass_t)
        dyn = int(sum(e['dyn'] for e in kl) / len(kl))
        takt = int(q // V) + 1
        if 'B' in art:
            out.append(dict(stimme='Begleitung links', inst=opt['instrument'], midi=_falte(bass, *opt['bass_lage']),
                            beginn=q, dauer=dauer, dyn=dyn, art='', takt=takt, rolle='bass', hand='L',
                            pegel_rolle=opt.get('pegel_bass_db', -6.0)))
        if 'A' in art or 'a' in art:
            # Tonklassen nach Gewicht (Dauer × Anschlag), ohne die des Basstons, höchstens n
            gew = {}
            for e in kl:
                pc = int(round(e['midi'])) % 12
                gew[pc] = gew.get(pc, 0) + e['dauer'] * e['dyn']
            pcs = [pc for pc, _ in sorted(gew.items(), key=lambda kv: -kv[1]) if pc != int(round(bass)) % 12]
            if not pcs:
                pcs = [int(round(bass)) % 12]
            n = 1 if art == 'a' else opt.get('akkord_toene', 3)
            pcs = pcs[:n]
            m_kl = [e['midi'] for e in mel if e['beginn'] - 1e-6 <= q < e['beginn'] + e['dauer'] - 1e-6 and not e.get('glanz')]
            lo, hi = opt['akkord_lage']
            if m_kl:
                hi = min(hi, min(m_kl) - opt.get('unter_melodie', 2))
            toene = []
            for pc in pcs:
                p = hi - ((hi - pc) % 12)          # höchste Lage der Tonklasse ≤ hi
                if p >= lo:
                    toene.append(p)
            # eng: Spanne der Akkordhand ≤ Oktave; zusammen mit dem Basston höchstens eine Dezime
            if toene and max(toene) - min(toene) > 12:
                toene = [t for t in toene if t >= max(toene) - 12]
            if 'B' in art:
                bn = _falte(bass, *opt['bass_lage'])
                toene = [t for t in toene if bn < t <= bn + opt.get('spanne', 16)]
            for p in sorted(set(toene)):
                out.append(dict(stimme='Begleitung links', inst=opt['instrument'], midi=p, beginn=q, dauer=dauer,
                                dyn=max(1, dyn - 6), art='', takt=takt, rolle='begleitung', hand='L',
                                pegel_rolle=opt.get('pegel_akkord_db', -9.0)))
    return out


def spielbarkeit(ev, spanne=16, je_hand=5, gesamt=10):
    """Prüft gleichzeitige Anschläge je Hand. Rückgabe dict mit Verstößen."""
    gruppen = {}
    for e in ev:
        if e.get('glanz'):
            continue
        h = e.get('hand') or ('R' if e['rolle'] == 'melodie' else 'L')
        gruppen.setdefault(round(e['beginn'], 4), {}).setdefault(h, []).append(e['midi'])
    verstoesse = []
    max_sp = {'L': 0, 'R': 0}
    max_n = {'L': 0, 'R': 0}
    for q, hs in sorted(gruppen.items()):
        tot = sum(len(set(v)) for v in hs.values())
        for h, ps in hs.items():
            ps = sorted(set(round(p) for p in ps))
            sp = ps[-1] - ps[0]
            max_sp[h] = max(max_sp.get(h, 0), sp)
            max_n[h] = max(max_n.get(h, 0), len(ps))
            if sp > spanne or len(ps) > je_hand:
                verstoesse.append((q, h, ps))
        if tot > gesamt:
            verstoesse.append((q, 'gesamt', tot))
    return {'max_spanne': max_sp, 'max_toene': max_n, 'verstoesse': verstoesse[:10], 'anzahl_verstoesse': len(verstoesse)}
