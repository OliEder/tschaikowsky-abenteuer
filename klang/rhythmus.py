"""Rhythmus aus der gesetzten Partitur lesen (LilyPond-PDF, Vektoren) und an den Handabschriften prüfen.

Aufruf: python3 -I klang/rhythmus.py pruefen          Abgleich an Marsch 1–16, Walzer 34–60, Zuckerfee 1–16, Arabischer Tanz
        python3 -I klang/rhythmus.py zeile <seite>   je Zeile und Takt die gelesenen Werte zeigen

Verfahren je Notenzeile und Takt:
  Köpfe (noteheads.s0/s1/s2), Hälse (schmale gefüllte Rechtecke, Breite < 0,5 pt, an der linken oder rechten Kante des
  Kopfes), Balken (gefüllte schräge Vierecke, die den Hals am freien Ende kreuzen), Fähnchen (flags.u3/d3 = Achtel,
  u4/d4 = Sechzehntel, u5/d5 = Zweiunddreißigstel), Punkte (dots.dot rechts vom Kopf), Pausen (rests.0 = ganze bzw.
  Ganztaktpause, rests.1 … rests.5), N-tolen (Ziffer 3/5/6/7 über oder unter einer Balkengruppe).
  Wert = Kopfart (ganze 4, halbe 2, sonst 1 Viertel) / 2^(Balken bzw. Fähnchen), × 1,5 je Punkt; N-tole × normal/actual.
  Stimmen: Notenzeilen mit Hälsen nach oben und unten zugleich werden in zwei Stimmen getrennt, wenn jede für sich
  den Takt füllt. Ein Takt gilt als sicher, wenn die Summe der Werte der Taktart entspricht.
"""
import os, sys, json
from fractions import Fraction as Fr
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import pdfnoten as P
import abgleich as AB
import notentext as NT

KOPF_BREITE = 3.4


def staebe(s, zeile):
    """Hälse (x, y_unten, y_oben) und Balken (x0, x1, y_mitte) im Bereich einer Notenzeile."""
    ys, x0, x1 = zeile
    lo, hi = min(ys) - 40, max(ys) + 40
    haelse, balken = [], []
    for f in s['flaechen']:
        if f[0] == 're':
            (ax, ay), (bx, by) = f[1]
            w, h = abs(bx - ax), abs(by - ay)
            if w < 0.5 and h > 4 and lo < min(ay, by) and max(ay, by) < hi:
                haelse.append(((ax + bx) / 2, min(ay, by), max(ay, by)))
        elif f[0] == 'fl':
            bx0, by0, bx1, by1 = f[1]
            if bx1 - bx0 > 2.5 and lo < by0 and by1 < hi and (by1 - by0) < 0.4 * (bx1 - bx0) + 2.5:
                balken.append((bx0, bx1, by0, by1))
    return haelse, balken


def balken_an(hals, balken):
    """Anzahl Balken, die den Hals an seinem freien Ende kreuzen."""
    x, y0, y1 = hals
    n = 0
    for bx0, bx1, by0, by1 in balken:
        if bx0 - 0.3 <= x <= bx1 + 0.3 and (by0 - 1.0 <= y1 <= by1 + 1.0 or by0 - 1.0 <= y0 <= by1 + 1.0
                                             or (y0 - 1.0 <= by0 and by1 <= y1 + 1.0)):
            # nur Balken nahe einem Halsende zählen
            if min(abs(by0 - y1), abs(by1 - y1), abs(by0 - y0), abs(by1 - y0)) < 6.0:
                n += 1
    return n


def takt_werte(s, zeile, glyphen, striche, haelse, balken, texte):
    """Je Takt (Index) Liste der Ereignisse [(x, dauer(Fraction), art, kopf_ys, richtung)] art = note|pause."""
    ys, x0, x1 = zeile
    sp = (ys[0] - ys[-1]) / 4
    takte = {}
    def takt_von(x):
        return sum(1 for st in striche if x > st + 0.5)
    koepfe = [g for g in glyphen if g[0].startswith('noteheads') and g[3] >= 10]
    spalten = {}
    for g in koepfe:
        k = next((k for k in spalten if abs(k - g[1]) < 1.0 and spalten[k][0][0] == g[0]), None)
        if k is None:
            spalten[g[1]] = [g]
        else:
            spalten[k].append(g)
    for x, gs in spalten.items():
        kopf = gs[0][0].split('.')[-1]
        yk = [g[2] for g in gs]
        if kopf == 's0':
            d, richtung = Fr(4), 0
        else:
            # Hals rechts (nach oben) oder links (nach unten) am Kopf
            kand = [h for h in haelse if (abs(h[0] - (x + KOPF_BREITE)) < 1.2 or abs(h[0] - x) < 1.2)
                    and h[1] - 1 <= max(yk) + sp and h[2] + 1 >= min(yk) - sp]
            hals = min(kand, key=lambda h: min(abs(h[0] - x - KOPF_BREITE), abs(h[0] - x))) if kand else None
            richtung = 1 if hals and abs(hals[0] - x - KOPF_BREITE) < abs(hals[0] - x) else -1
            d = Fr(2) if kopf == 's1' else Fr(1)
            if hals and kopf == 's2':
                n = balken_an(hals, balken)
                if n == 0:
                    fl = [g for g in glyphen if g[0].startswith('flags.') and abs(g[1] - hals[0]) < 1.5]
                    if fl:
                        n = int(fl[0][0][-1]) - 2
                d = d / (2 ** n)
        punkte = [g for g in glyphen if g[0] == 'dots.dot' and 0.5 < g[1] - x < 8 + (2 if kopf == 's0' else 0)
                  and any(abs(g[2] - y) < sp * 0.8 for y in yk)]
        px = sorted({round(p[1], 1) for p in punkte})
        if px:
            d = d * (Fr(3, 2) if len(px) == 1 else Fr(7, 4))
        takte.setdefault(takt_von(x), []).append([x, d, 'note', yk, richtung])
    for g in glyphen:
        if g[0].startswith('rests.') and g[3] >= 10:
            r = g[0].split('.')[-1].rstrip('o')
            d = {'0': Fr(4), '1': Fr(2), '2': Fr(1), '3': Fr(1, 2), '4': Fr(1, 4), '5': Fr(1, 8)}.get(r)
            if d is None:
                continue
            if [p for p in glyphen if p[0] == 'dots.dot' and 0.5 < p[1] - g[1] < 7 and abs(p[2] - g[2]) < sp * 1.5]:
                d = d * Fr(3, 2)
            takte.setdefault(takt_von(g[1]), []).append([g[1], d, 'pause', [g[2]], 0, r == '0'])
    # N-tolen: Ziffern nahe einer Balkengruppe
    for t, x, y, sc in texte:
        if (t.strip().isdigit() and 3 <= int(t.strip()) <= 15 and int(t.strip()) not in (4, 8) and min(ys) - 30 < y < max(ys) + 30
                and x > zeile[1] + 25 and not (striche and x < striche[0] - 2 and x < zeile[1] + 60)):   # keine Taktzahl
            n = int(t.strip())
            normal = {3: 2, 5: 4, 6: 4, 7: 4}.get(n, 2 ** (n.bit_length() - 1))     # 9–15: in der Zeit von 8
            tk = takt_von(x)
            ev = [e for e in takte.get(tk, []) if e[2] == 'note']
            # Gruppe: die n Ereignisse, deren x der Ziffer am nächsten liegt (zusammenhängend)
            ev.sort(key=lambda e: e[0])
            if len(ev) < n:
                continue
            best = min(range(len(ev) - n + 1), key=lambda i: abs((ev[i][0] + ev[i + n - 1][0]) / 2 - x))
            for e in ev[best:best + n]:
                if len(e) < 6:
                    e[1] = e[1] * Fr(normal, n)
                    e.append('ntole')
    return takte


def stimmen_trennen(ev, laenge):
    """Ereignisse eines Takts zu Einsätzen: eine Stimme, wenn die Werte den Takt füllen; sonst Hals oben/unten getrennt."""
    ev = sorted(ev, key=lambda e: e[0])
    def folge(es):
        out, pos = [], Fr(0)
        for e in es:
            if e[2] == 'pause' and len(e) > 5 and e[5] is True:      # Ganztaktpause
                return [], laenge
            out.append((pos, e[1], e[2], e[3]))
            pos += e[1]
        return out, pos
    f, pos = folge(ev)
    if pos == laenge:
        return [f], True
    oben = [e for e in ev if e[4] >= 0 or e[2] == 'pause']
    unten = [e for e in ev if e[4] <= 0 or e[2] == 'pause']
    fo, po = folge([e for e in ev if e[4] == 1] + [e for e in ev if e[2] == 'pause' and e[3][0] > 0])
    fu, pu = folge([e for e in ev if e[4] == -1])
    if po == laenge and pu == laenge:
        return [fo, fu], True
    return [f], False


def seite_lesen(pdf, pg, takt_start, laenge, cfg):
    """Je Zeile (Beschriftung) und Takt: Einsätze [(pos Viertel, dauer, art, [midi])], sicher?"""
    s = pdf.seite(pg)
    zs = P.zeilen(s)
    out = {}
    t0 = takt_start
    merk = dict(cfg.get('transp') or {})
    for g in P.systeme(s):
        start = g['nr'] or t0
        for (z, lab), teile in zip(g['zeilen'], g['teile']):
            lab_k = P.kanon_teile(teile, cfg['unbekannt']) if teile else cfg['unbekannt']
            tr = P.transposition(lab, merk) if lab_k != cfg['unbekannt'] else merk.get(cfg['unbekannt'], P.TRANSP_INSTR.get(cfg['unbekannt'], 0))
            ns, striche = P.noten(s, z, tr, zs, bkl=lab_k.startswith('Bkl'))
            midi_an = {}
            for e in ns:
                midi_an.setdefault(round(e[0], 1), []).append(e[2])
            gl = P.zugehoerig(s, z, zs)
            haelse, balken = staebe(s, z)
            tw = takt_werte(s, z, gl, striche, haelse, balken, s['texte'])
            # Haltebögen: Bogen zwischen zwei benachbarten Notenspalten mit gemeinsamer Tonhöhe -> rechte Spalte ist Fortsetzung
            ys_ = z[0]
            koepfe_x = sorted(midi_an)
            fortsetzung = set()
            for f in s['flaechen']:
                if f[0] != 'bogen':
                    continue
                (bx0, by0, bx1, by1), li, re_ = f[1], f[2], f[3]
                if not (min(ys_) - 25 < (by0 + by1) / 2 < max(ys_) + 25):
                    continue
                l = [k for k in koepfe_x if -1.0 <= li[0] - k <= 9.0]
                r = [k for k in koepfe_x if -2.0 <= k - re_[0] <= 6.0]
                if not l or not r:
                    continue
                kl, kr = max(l), min(r)
                if kr <= kl:
                    continue
                zwischen = [k for k in koepfe_x if kl < k < kr - 0.5]
                if zwischen:
                    continue                       # Köpfe dazwischen: Bindebogen, kein Haltebogen
                if set(midi_an[kl]) & set(midi_an[kr]):
                    fortsetzung.add(kr)
            for ti, ev in tw.items():
                if ti >= len(striche) + 1:
                    continue
                vs, sicher = stimmen_trennen(ev, laenge)
                eins = []
                for v in vs:
                    for pos, d, art, yk in v:
                        if art == 'note':
                            x_e = next(e[0] for e in ev if e[3] is yk)
                            xs = [k for k in midi_an if abs(k - x_e) < 1.2]
                            gebunden = any(k in fortsetzung for k in xs)
                            eins.append((pos, d, sorted(set(m for k in xs for m in midi_an[k])), gebunden))
                out[(start + ti, lab_k)] = (eins, sicher)
        t0 = start + len(g['striche'])
    return out, t0


def lesen(sid_cfg, laenge, erster=1):
    pdf = P.PDF(AB.QUELLE)
    erg = {}
    t = erster
    for pg in range(sid_cfg['seiten'][0], sid_cfg['seiten'][1] + 1):
        o, t = seite_lesen(pdf, pg, t, laenge, sid_cfg)
        erg.update(o)
    return erg


def eigene(st, ids, takt):
    V = st['viertel_je_takt']
    a = (takt - 1) * V
    sp = {}
    for s in st['stimmen']:
        if s['id'] not in ids:
            continue
        for e in s['ereignisse']:
            if e.get('vorschlag'):
                continue
            if a - 1e-6 <= e['beginn'] < a + V - 1e-6:
                sp.setdefault(round(e['beginn'] - a, 3), set()).add(int(round(e['midi'])))
    return sp


def pruefen():
    bericht = {}
    for sid in ('marsch', 'walzer', 'zuckerfee', 'arabisch'):
        st = NT.lade(sid)
        cfg = AB.STUECKE[sid]
        laenge = Fr(st['viertel_je_takt']).limit_denominator(8)
        gel = lesen(cfg, laenge)
        n = sicher = gleich = 0
        for ids, labels in cfg['gruppen']:
            for t in range(st['erster_takt'], st['letzter_takt'] + 1):
                eig = eigene(st, ids, t)
                pdf_e = {}
                ok = True
                for lab in labels:
                    if (t, lab) in gel:
                        eins, s_ = gel[(t, lab)]
                        ok = ok and s_
                        for pos, d, ms, geb in eins:
                            if not geb:                       # Fortsetzung eines Haltebogens ist kein Einsatz
                                pdf_e.setdefault(round(float(pos), 3), set()).update(ms)
                if not eig and not pdf_e:
                    continue
                n += 1
                sicher += ok
                # gleich: gleiche Einsatzzeiten (Tonhöhen nicht verglichen, die prüft abgleich.py)
                if ok and set(eig) == set(pdf_e):
                    gleich += 1
        bericht[sid] = dict(takt_gruppen=n, sicher=sicher, einsaetze_gleich=gleich)
        print(f'{sid:10s} Takt-Stimmgruppen {n:4d}  Takt gefüllt {sicher:4d} ({100 * sicher / max(1, n):.0f} %)  '
              f'Einsätze wie Handabschrift {gleich:4d} ({100 * gleich / max(1, n):.0f} %)')
    json.dump(bericht, open(os.path.join(HIER, 'berichte', 'rhythmus-pruefung.json'), 'w'), ensure_ascii=False, indent=1)
    return bericht


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'pruefen':
        pruefen()
