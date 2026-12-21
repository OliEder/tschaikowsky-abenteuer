"""Maschinelle Abschrift aus der gesetzten Suite (LilyPond-PDF): Tonhöhen (pdfnoten.py) und Rhythmus (rhythmus.py) je Zeile
und Takt, zu einem Notentext zusammengesetzt. Für Ausschnitte und später ganze Stücke.

Verwendung aus einer Stück-Datei (z. B. abschrift/ouverture.py):
    import auto
    st = auto.abschreiben(CFG)          # CFG siehe dort
    auto.schreiben(st, 'ouverture')

Zeilen ohne lesbare Beschriftung (LilyPond setzt in späteren Systemen nur Kurznamen oder bei geteilten Gruppen gar keine)
werden über die Reihenfolge der Partitur (CFG['reihenfolge']) und den Schlüssel zugeordnet. Takte, deren gelesene Werte die
Taktart nicht füllen, kommen mit Zeile und Grund in unsicher[]. Haltebögen werden zusammengefasst.
"""
import os, sys, json, re
from fractions import Fraction as Fr
HIER = os.path.dirname(os.path.abspath(__file__))
KLANG = os.path.dirname(HIER)
sys.path.insert(0, KLANG)
import pdfnoten as P
import rhythmus as RH
import abgleich as AB


def schluessel_der_zeile(s, z, zs):
    gl = [g[0] for g in P.zugehoerig(s, z, zs) if g[0].startswith('clefs')]
    return gl[0].split('.')[1][0] if gl else None


def zuordnen(cfg, labels, schl):
    """Namen der Zeilen eines Systems: Beschriftete nach Kanon, unbeschriftete aus der Reihenfolge (Lücken von hinten
    gefüllt, Schlüssel muss passen). Rückgabe (namen, sicher)."""
    reihe = cfg['reihenfolge']
    kl = cfg.get('schluessel', {})
    # Familie mit nicht eindeutig lesbarer Nummer (z. B. „Cor. I“, „Cor. II“ -> „Hn“, „Hn I“): ganze Familie neu zuordnen
    unklar = {l.split(' ')[0] for l in labels if l not in reihe and l != '?'}
    namen = [l if (l in reihe and l.split(' ')[0] not in unklar) else None for l in labels]
    # Beschriftungen, die die Reihenfolge verletzen oder doppelt vorkommen, verwerfen (z. B. „Cor. I/II“ -> „Hn“, „Hn I“)
    letzte = -1
    for i, n in enumerate(namen):
        if n is None:
            continue
        if reihe.index(n) <= letzte or namen.count(n) > 1:
            namen[i] = None
        else:
            letzte = reihe.index(n)
    sicher = True
    i = 0
    while i < len(namen):
        if namen[i] is not None:
            i += 1
            continue
        j = i
        while j < len(namen) and namen[j] is None:
            j += 1
        vor = reihe.index(namen[i - 1]) if i > 0 else -1
        nach = reihe.index(namen[j]) if j < len(namen) else len(reihe)
        kand = reihe[vor + 1:nach]
        k = j - i
        # passende Kandidaten von hinten, Schlüssel beachten
        wahl = []
        ki = len(kand) - 1
        for pos in range(j - 1, i - 1, -1):
            while ki >= 0 and kl.get(kand[ki]) and schl[pos] and kl[kand[ki]] != schl[pos]:
                ki -= 1
            if ki < 0:
                wahl.append(None)
                sicher = False
                continue
            wahl.append(kand[ki])
            ki -= 1
        # eindeutig, wenn genau so viele Kandidaten wie Zeilen; sonst sicher nur, wenn die Wahl ein zusammenhängender Block am
        # Ende der Lücke ist und alle Schlüssel passen (LilyPond blendet leere Zeilen aus, Streicher stehen unten)
        if len(kand) != k and not (None not in wahl and list(reversed(wahl)) == kand[len(kand) - k:]
                                   and all(kl.get(w) is None or kl.get(w) == schl[p_] for w, p_ in zip(wahl, range(j - 1, i - 1, -1)))):
            sicher = False
        for pos, nm in zip(range(j - 1, i - 1, -1), wahl):
            namen[pos] = nm
        i = j
    return namen, sicher


def boegen_fortsetzung(s, z, koepfe):
    """x-Positionen von Köpfen, die per Haltebogen an den vorigen gleichen Ton gebunden sind."""
    ys = z[0]
    xs = sorted(koepfe)
    fort = set()
    for f in s['flaechen']:
        if f[0] != 'bogen':
            continue
        (bx0, by0, bx1, by1), li, re_ = f[1], f[2], f[3]
        if not (min(ys) - 25 < (by0 + by1) / 2 < max(ys) + 25):
            continue
        l = [k for k in xs if -1.0 <= li[0] - k <= 9.0]
        r = [k for k in xs if -2.0 <= k - re_[0] <= 6.0]
        if not l or not r:
            continue
        kl_, kr = max(l), min(r)
        if kr <= kl_ or [k for k in xs if kl_ < k < kr - 0.5]:
            continue
        if set(koepfe[kl_]) & set(koepfe[kr]):
            fort.add(kr)
    return fort


def lesen(cfg):
    """{zeilenname: [(takt, pos, dauer, [midi], gebunden, sicher)]} und Liste unsicherer (takt, zeile, grund)."""
    pdf = P.PDF(AB.QUELLE)
    V = Fr(cfg['viertel_je_takt']).limit_denominator(8)
    out, unsicher = {}, []
    t0 = cfg.get('erster_takt_der_seite', 1)
    for pg in range(cfg['seiten'][0], cfg['seiten'][1] + 1):
        s = pdf.seite(pg)
        zs = P.zeilen(s)
        for g in P.systeme(s):
            start = g['nr'] or t0
            t0 = start + len(g['striche'])
            if start + len(g['striche']) - 1 < cfg['von'] or start > cfg['bis']:
                continue
            labels = [P.kanon_teile(t, '?') if t else '?' for t in g['teile']]
            schl = [schluessel_der_zeile(s, z, zs) for z, _ in g['zeilen']]
            namen, sicher_z = zuordnen(cfg, labels, schl)
            if not sicher_z:
                unsicher.append((start, 'Zuordnung', f'Seite {pg}: Zeilen ohne Beschriftung nicht eindeutig zugeordnet: {namen}'))
            for (z, _), name in zip(g['zeilen'], namen):
                if name is None or name not in cfg['zeilen']:
                    continue
                tr = cfg['zeilen'][name].get('transp', 0)
                ns, striche = P.noten(s, z, tr, zs, bkl=cfg['zeilen'][name].get('bkl', False))
                koepfe = {}
                for e in ns:
                    if e[6] >= 10:
                        koepfe.setdefault(round(e[0], 1), []).append(e[2])
                fort = boegen_fortsetzung(s, z, koepfe)
                gl = P.zugehoerig(s, z, zs)
                haelse, balken = RH.staebe(s, z)
                tw = RH.takt_werte(s, z, gl, striche, haelse, balken, s['texte'])
                for ti in range(len(striche) + 1):
                    takt = start + ti
                    if not (cfg['von'] <= takt <= cfg['bis']):
                        continue
                    ev = sorted(tw.get(ti, []), key=lambda e: e[0])
                    # Ganztaktpause einer Stimme neben Noten der anderen Stimme: gehört der schweigenden Stimme, weglassen
                    if any(e[2] == 'note' for e in ev):
                        ev = [e for e in ev if not (e[2] == 'pause' and len(e) > 5 and e[5] is True)]
                    # Zwei Stimmen auf einer Zeile mit gleichem Einsatz: LilyPond versetzt die Köpfe um etwa eine Kopfbreite
                    # (Sekunden, Einklang); als ein Einsatz (Akkord) werten
                    zus = []
                    for e in ev:
                        if (zus and e[2] == 'note' and zus[-1][2] == 'note' and abs(e[0] - zus[-1][0]) < 5.5
                                and e[1] == zus[-1][1] and e[4] != zus[-1][4]):
                            zus[-1] = zus[-1][:3] + [zus[-1][3] + e[3]] + zus[-1][4:]
                            zus[-1].append(('x2', e[0]))
                            continue
                        zus.append(list(e))
                    ev = zus
                    stimmen = [ev]
                    summe = sum((e[1] for e in ev), Fr(0))
                    # N-tolen-Gruppe passt nicht (z. B. Neunerzweiunddreißigstel als Sechzehntel gelesen): Gruppe so skalieren,
                    # dass der Takt genau gefüllt ist (nur wenn der Rest allein kürzer als der Takt ist)
                    grp = [e for e in ev if 'ntole' in e[5:]]
                    if summe != V and grp:
                        rest = summe - sum((e[1] for e in grp), Fr(0))
                        if 0 <= rest < V:
                            f_ = (V - rest) / sum((e[1] for e in grp), Fr(0))
                            for e in grp:
                                e[1] = e[1] * f_
                            summe = V
                    ganz = [e for e in ev if e[2] == 'pause' and len(e) > 5 and e[5] is True]
                    if ganz and len(ganz) == len(ev):
                        continue
                    sicher = summe == V
                    if not sicher:
                        oben = [e for e in ev if e[4] == 1 or (e[2] == 'pause' and e[3][0] > (z[0][0] + z[0][-1]) / 2)]
                        unten = [e for e in ev if e[4] == -1 or (e[2] == 'pause' and e[3][0] <= (z[0][0] + z[0][-1]) / 2)]
                        if sum((e[1] for e in oben), Fr(0)) == V and sum((e[1] for e in unten), Fr(0)) == V:
                            stimmen, sicher = [oben, unten], True
                    if not sicher and ev:
                        unsicher.append((takt, name, f'Werte {sum((e[1] for e in ev), Fr(0))} statt {V} Viertel'))
                    for sv in stimmen:
                        pos = Fr(0)
                        for e in sv:
                            if not sicher and pos >= V:
                                break                      # unsicherer Takt: nichts über den Taktstrich hinaus
                            if e[2] == 'note':
                                x_alle = [e[0]] + [t[1] for t in e[5:] if isinstance(t, tuple) and t[0] == 'x2']
                                xs = [k for k in koepfe if any(abs(k - xx) < 1.2 for xx in x_alle)]
                                ms = sorted({m for k in xs for m in koepfe[k]})
                                geb = any(k in fort for k in xs)
                                if ms:
                                    out.setdefault(name, []).append((takt, pos, e[1], ms, geb, sicher))
                            pos += e[1]
    return out, unsicher


def notentext(cfg, gelesen, unsicher):
    V = cfg['viertel_je_takt']
    stimmen = {}
    for name, evs in gelesen.items():
        z = cfg['zeilen'][name]
        sid = z['stimme']
        s = stimmen.setdefault(sid, {'id': sid, 'instrument': z['instrument'], 'rolle': z['rolle'], 'ereignisse': []})
        offen = {}
        for takt, pos, d, ms, geb, sicher in sorted(evs, key=lambda e: (e[0], e[1])):
            beg = (takt - 1) * V + float(pos)
            for m in ms:
                vorher = offen.get(m)
                if geb and vorher and abs(vorher['beginn'] + vorher['laenge'] - beg) < 1e-6:
                    vorher['laenge'] = round(vorher['laenge'] + float(d), 6)
                    continue
                e = {'takt': takt, 'beginn': round(beg, 6), 'laenge': round(float(d), 6), 'midi': m, 'dynamik': 64}
                if z.get('art'):
                    e['art'] = z['art']
                s['ereignisse'].append(e)
                offen[m] = e
        s['ereignisse'].sort(key=lambda e: (e['beginn'], e['midi']))
    uns = {}
    for takt, name, grund in unsicher:
        sid = cfg['zeilen'][name]['stimme'] if name in cfg['zeilen'] else 'alle'
        uns.setdefault((takt, grund if name == 'Zuordnung' else 'Rhythmus nicht gefüllt'), set()).add(sid)
    st = {k: cfg[k] for k in ('id', 'titel', 'komponist', 'werk', 'tonart', 'takt', 'viertel_je_takt', 'tempo')}
    st.update({'format': 1, 'quelle': cfg['quelle'], 'taktzahl': cfg['bis'] - cfg['von'] + 1, 'erster_takt': cfg['von'],
               'letzter_takt': cfg['bis'], 'vollstaendig': False, 'form': cfg.get('form', []),
               'phrasen': cfg.get('phrasen', []), 'ausschnitte': [{'von': cfg['von'], 'bis': cfg['bis'], 'grund': cfg.get('grund', '')}],
               'unsicher': [{'von': t, 'bis': t, 'stimmen': sorted(v), 'grund': g} for (t, g), v in sorted(uns.items())],
               'auffuehrung': cfg.get('auffuehrung', {'seed': 1892}),
               'stimmen': [s for s in stimmen.values() if s['ereignisse']]})
    if cfg.get('katalog'):
        st['katalog'] = cfg['katalog']
    return st


def dynamik_aus_angaben(st):
    """Anschlagstärke der Ereignisse aus den gelesenen Dynamikzeichen der eigenen Stimme (vorher 64)."""
    import notentext as NT
    V = st['viertel_je_takt']
    for s in st['stimmen']:
        marken = sorted(((a['takt'] - 1) * V + a['zz'], a['wert']) for a in s.get('angaben', []) if a['art'] == 'dynamik')
        for e in s['ereignisse']:
            vor = [w for p, w in marken if p <= e['beginn'] + 1e-6]
            w = vor[-1] if vor else (marken[0][1] if marken else 'mf')
            e['dynamik'] = NT.DYN.get(w, {'sf': 92, 'sfz': 92, 'fp': 92, 'fff': 112, 'ppp': 27}.get(w, 64))


def schreiben(st, sid):
    p = os.path.join(KLANG, 'stuecke', sid + '.json')
    json.dump(st, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    n = sum(len(s['ereignisse']) for s in st['stimmen'])
    print(f"{p}: {len(st['stimmen'])} Stimmen, {n} Ereignisse, unsicher {len(st['unsicher'])}")
    return p


def rollen_setzen(st, regeln):
    """regeln: [(stimme, von_takt, bis_takt, rolle)] -> Rolle je Ereignis überschreiben (die Melodie wandert)."""
    for s in st['stimmen']:
        for e in s['ereignisse']:
            for sid, a, b, r in regeln:
                if s['id'] == sid and a <= e['takt'] <= b:
                    if r == s['rolle']:
                        e.pop('rolle', None)
                    else:
                        e['rolle'] = r


def fertig(cfg):
    """Ganze Kette: lesen, Notentext, Rollen, Vortragsangaben (angaben.py), Anschlag aus der Dynamik, schreiben."""
    import angaben as AG
    g, u = lesen(cfg)
    st = notentext(cfg, g, u)
    rollen_setzen(st, cfg.get('rollen_takte', []))
    schreiben(st, cfg['id'])
    st, _ = AG.main(cfg['id'])
    dynamik_aus_angaben(st)
    schreiben(st, cfg['id'])
    return st
