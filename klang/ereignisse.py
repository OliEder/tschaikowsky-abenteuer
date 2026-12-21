"""Melodie mit Pausen für die Notenblätter (Akt 3): Ereignisse je Takt und ihre Zeiten in jeder Fassung.

Aufruf: python3 -I klang/ereignisse.py [stueck ...]      (ohne Angabe: chinesisch arabisch trepak spanisch schneeflocken)

Je Stück:
  klang/berichte/ereignisse-<id>.json   Melodie des ganzen gespielten Ausschnitts (höchster Melodieton je Einsatz) als
                                        Liste von Ereignissen: Ton oder Pause, Takt, Zählzeit (Viertel ab Taktanfang),
                                        Wert in Vierteln, Notenwert als Wort, Haltebögen über Taktstriche, N-tolen;
                                        geprüft: die Werte füllen jeden Takt.
  audio/stuecke/zeiten.json             je Fassung zusätzlich `ereignisse` (dieselbe Liste für den Ausschnitt dieser
                                        Fassung mit `t` = Sekunden ab Beginn der dekodierten MP3; Töne: hörbarer Einsatz
                                        wie in `stimme`; Pausen und angebundene Töne: Zeit ihrer Zählzeit aus dem
                                        Zeitraster des Renderers), `mittippen` (betonte Zählzeiten mit Zeiten) und, wo
                                        vorhanden, `spuren` (Chinesischer Tanz: Fagotte).
  Fehlen `stimme` oder `melodie` (Stücke ohne Katalog im Notentext: Arabischer Tanz), werden sie ergänzt; vorhandene
  Einträge bleiben unverändert.

Regeln: Ein Ton reicht bis zu seinem notierten Ende, höchstens bis zum nächsten Einsatz; Lücken unter einer
Zweiunddreißigstel werden dem Ton zugeschlagen (klingend gekürzte Längen im Arabischen Tanz), größere Lücken sind
Pausen. Töne und Pausen werden am Taktstrich geteilt (`gebunden`: Fortsetzung eines Tons aus dem vorigen Takt).
"""
import os, sys, json
from fractions import Fraction
import numpy as np
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
os.environ.setdefault('KLANG_LEISE', '1')
import notentext as NT
import fassungen as F
import zeiten as Z

STUECKE = ('chinesisch', 'arabisch', 'trepak', 'spanisch', 'schneeflocken')
NAMEN = 'c c# d d# e f f# g g# a a# b'.split()
NAMEN_B = 'c db d eb e f gb g ab a bb b'.split()
B_TONARTEN = ('B-Dur', 'Es-Dur', 'g-Moll', 'F-Dur', 'd-Moll', 'c-Moll')
WERTE = [(4.0, 'ganze'), (3.0, 'punktierte halbe'), (2.0, 'halbe'), (1.5, 'punktierte viertel'), (1.0, 'viertel'),
         (0.75, 'punktierte achtel'), (0.5, 'achtel'), (0.375, 'punktierte sechzehntel'), (0.25, 'sechzehntel'),
         (0.125, 'zweiunddreißigstel')]
# Katalogvorschläge für Stücke, deren Notentext keinen Katalog trägt (der Notentext bleibt unverändert)
KATALOG_ZUSATZ = {
    'arabisch': {'id': 'arabisch', 'quelle': 'Vorschlag der Klangwerkstatt (16.12.2026): Violinen I, Takte 14–21 (Suite op. 71a, gesetzte Partitur)',
                 'noten': [['bb4', 4], ['c5', 2], ['d5', 2], ['d5', 4], ['d5', 3], ['c5', 1], ['d5', 2], ['c5', 2], ['bb4', 4],
                           ['c5', 4], ['d5', 2], ['bb4', 2], ['a4', 2], ['g4', 14]],
                 'ereignisse': [[['bb4', 4], ['c5', 2]], [['d5', 2], ['d5', 4]], [['d5', 3], ['c5', 1], ['d5', 2]], [['c5', 2], ['bb4', 4]],
                                [['c5', 4], ['d5', 2]], [['bb4', 2], ['a4', 2], ['g4', 2]], [['g4', 6]], [['g4', 2], ['p', 4]]],
                 'viertel_je_einheit': 0.25, 'beginn': 19.5, 'oktave_klingend': 0, 'takt': '3/8',
                 'hinweis': 'Einheit Sechzehntel, 3/8-Takt (6 je Takt). Die Verzierung in Takt 19 (fünf schnelle Töne a–b–a–b–a auf '
                            'der zweiten Achtel) ist zu einem a4 vereinfacht; das g4 ist über die Takte 19–21 gebunden.'},
}
SPUREN = {'chinesisch': {'fagotte': {'stimmen': ('Fagott 1',), 'text': 'Fagotte: zwei Töne im Wechsel, f (auf dem Schlag, „eins“) und B (dazwischen, „zwei“)'},
                         'kontrabass': {'stimmen': ('Kontrabässe',), 'text': 'Kontrabässe gezupft auf eins und drei'}}}


def tonname(midi, tonart=''):
    n = (NAMEN_B if tonart in B_TONARTEN else NAMEN)[midi % 12]
    return n + str(midi // 12 - 1)


def wort(w):
    """Notenwert als Wort; N-tolen als Verhältnis; sonst None (zusammengesetzter Wert, siehe teile)."""
    for v, name in WERTE:
        if abs(w - v) < 1e-3:
            return name, None
    for n in (3, 5, 6, 7, 9):
        for spanne in (0.5, 1.0, 2.0):
            if abs(w - spanne / n) < 2e-3:
                return f'{n}-tole', {'n': n, 'spanne': spanne}
    return None, None


def teile(w, zz, schlag=1.0, pause=False):
    """Zusammengesetzten Wert in einfache Werte zerlegen. Pausen füllen erst die laufende Zählzeit, dann große Werte."""
    out, rest, pos = [], Fraction(w).limit_denominator(96), Fraction(zz).limit_denominator(96)
    werte = [Fraction(v).limit_denominator(96) for v, _ in WERTE]
    s = Fraction(schlag).limit_denominator(96)
    schutz = 0
    while rest > Fraction(1, 96) and schutz < 32:
        schutz += 1
        bis_schlag = (s - pos % s) % s
        grenze = bis_schlag if (pause and bis_schlag > 0) else rest
        v = next((x for x in werte if x <= min(grenze, rest) + Fraction(1, 192)), None)
        if v is None:
            out.append(float(rest)); break
        out.append(float(v)); rest -= v; pos += v
    return out


def linie(st, von, bis):
    """Höchster Melodieton je Einsatz im Ausschnitt: Liste (beginn, ende, midi) in Vierteln."""
    V = st['viertel_je_takt']
    by = {}
    for e in NT.ereignisse(st):
        if e['rolle'] != 'melodie' or not (von <= e['takt'] <= bis):
            continue
        k = round(e['beginn'], 4)
        if k not in by or e['midi'] > by[k]['midi']:
            by[k] = e
    out = []
    ks = sorted(by)
    for i, k in enumerate(ks):
        e = by[k]
        ende = k + e['dauer']
        naechst = ks[i + 1] if i + 1 < len(ks) else bis * V
        if ende > naechst - 0.126:                      # Überlappung oder Lücke unter einer Zweiunddreißigstel
            ende = naechst
        ende = round(min(ende, bis * V), 5)
        out.append((k, ende, int(round(e['midi']))))
    return out


def ereignisse(st, von, bis):
    """Töne und Pausen je Takt (am Taktstrich geteilt)."""
    V = st['viertel_je_takt']
    schlag = V / int(st['takt'].split('/')[0])
    lin = linie(st, von, bis)
    roh, pos = [], (von - 1) * V
    for b, e, midi in lin:
        if b - pos > 1e-4:
            roh.append(('pause', pos, b, None))
        if e - b > 1e-4:
            roh.append(('ton', b, e, midi))
        pos = max(pos, e)
    if bis * V - pos > 1e-4:
        roh.append(('pause', pos, bis * V, None))
    out = []
    for art, a, b, midi in roh:
        erstes = True
        while b - a > 1e-4:
            takt = int((a + 1e-6) // V) + 1
            grenze = min(b, takt * V)
            w = round(grenze - a, 5)
            zz = round(a - (takt - 1) * V, 5)
            ev = {'art': art, 'takt': takt, 'zz': zz, 'wert': w}
            name, ntole = wort(w)
            if name:
                ev['notenwert'] = name
            else:                                       # zusammengesetzt: einfacher Wert + N-tolen-Wert (Viertel an Quintole gebunden) …
                tl = next(([v, round(w - v, 5)] for v, _ in WERTE if v < w and wort(round(w - v, 5))[1]), None)
                ev['teile'] = tl or teile(w, zz, schlag, pause=(art == 'pause'))      # … oder einfache Werte
            if ntole:
                ev['ntole'] = ntole
            if art == 'ton':
                ev['midi'] = midi
                ev['ton'] = tonname(midi, st.get('tonart', ''))
                if not erstes:
                    ev['gebunden'] = True               # Fortsetzung über den Taktstrich (Haltebogen)
            out.append(ev)
            a, erstes = grenze, False
    return out


def pruefe_takte(ev, st, von, bis):
    """Fehlerliste: Takte, deren Werte die Taktart nicht füllen oder deren Zählzeiten nicht aneinander schließen."""
    V = st['viertel_je_takt']
    fehler = []
    for t in range(von, bis + 1):
        im = [e for e in ev if e['takt'] == t]
        s = sum(e['wert'] for e in im)
        if abs(s - V) > 2e-3:
            fehler.append(f'Takt {t}: Summe {s:.4f} statt {V}')
        pos = 0.0
        for e in im:
            if abs(e['zz'] - pos) > 2e-3:
                fehler.append(f'Takt {t}: Lücke bei Zählzeit {pos:.3f}')
            pos = e['zz'] + e['wert']
    return fehler


def spur(st, prot, uhr, kv, stimmen, von, bis):
    V = st['viertel_je_takt']
    schlag = V / int(st['takt'].split('/')[0])
    out = []
    for p in sorted((p for p in prot if p['stimme'] in stimmen and von <= p['takt'] <= bis), key=lambda p: p['beginn_v']):
        zz = round(p['beginn_v'] - (p['takt'] - 1) * V, 4)
        auf = abs(zz / schlag - round(zz / schlag)) < 1e-6
        out.append({'t': round(Z.hoerbar(p) + kv, 3), 'takt': p['takt'], 'zz': zz, 'midi': p['midi'],
                    'schlag': 1 if auf else 2})
    return out


def datei(st, f, kat, alt):
    """Zeiten einer Fassung: vorhandenen Eintrag ergänzen (oder neu rechnen)."""
    pr = F.lade(f['profil'])
    von, bis = f['takte']
    von2, prot, uhr, info = Z.protokoll(st, pr, von, bis)
    erster = von2 or von
    V = st['viertel_je_takt']
    if alt and 'kodierversatz_s' in alt:
        erg, kv = dict(alt), alt['kodierversatz_s']
        mel = Z.melodie(prot)
    else:
        erg, mel, kv = Z.datei_zeiten(st, f, kat)
    if 'stimme' not in erg:
        erg['stimme'] = [{'t': round(Z.hoerbar(m) + kv, 3), 'd': round(m['d'] - 0.5 * m.get('ein_s', 0.0), 3), 'midi': m['midi'],
                          'takt': m['takt'], 'zz': round(m['beginn_v'] - (m['takt'] - 1) * V, 4)} for m in mel]
    zus = KATALOG_ZUSATZ.get(st['id'])
    if zus and not erg.get('melodie'):
        kn, fehlt = Z.katalog_zuordnen(dict(st, katalog=zus), mel, None)
        for k in kn:
            k['t'] = round(k['t'] + kv, 3)
        erg['melodie'] = kn
        if fehlt:
            erg['katalog_fehlt'] = fehlt
    # Ereignisse mit Zeiten: Töne am hörbaren Einsatz der Fassung, Pausen und Bindungen am Zeitraster
    nach_beginn = {round(m['beginn_v'], 3): m for m in mel}
    evs, ohne = [], 0
    for e in ereignisse(st, erster, bis):
        q = (e['takt'] - 1) * V + e['zz']
        e = dict(e)
        m = nach_beginn.get(round(q, 3)) if (e['art'] == 'ton' and not e.get('gebunden')) else None
        if m is not None:
            e['t'] = round(Z.hoerbar(m) + kv, 3)
            e['midi'] = m['midi']                       # klingende Höhe in dieser Fassung (Spieluhr, Summen: oktaviert)
            e['ton'] = tonname(m['midi'], st.get('tonart', ''))
        else:
            e['t'] = round(uhr(q) + kv, 3)
            if e['art'] == 'ton' and not e.get('gebunden'):
                e['stumm'] = True                       # in dieser Fassung klingt der Ton nicht (ausgedünnt)
                ohne += 1
        evs.append(e)
    erg['ereignisse'] = evs
    if ohne:
        erg['ereignisse_stumm'] = ohne
    zaehl = int(st['takt'].split('/')[0])
    schlag = V / zaehl
    bet = erg.get('betont') or Z.BETONT.get(st['takt'], {'1': 'stark'})
    erg['mittippen'] = [{'t': round(uhr((t - 1) * V + (int(k) - 1) * schlag) + kv, 3), 'takt': t, 'zaehlzeit': int(k), 'gewicht': g}
                        for t in range(erster, bis + 1) for k, g in sorted(bet.items(), key=lambda kv_: int(kv_[0]))]
    for name, sp in SPUREN.get(st['id'], {}).items():
        s = spur(st, prot, uhr, kv, sp['stimmen'], erster, bis)
        if not s:                                       # Stimme fehlt in dieser Fassung: Muster aus dem Notentext am Zeitraster
            for stm in st['stimmen']:
                if stm['id'] in sp['stimmen']:
                    for e in stm['ereignisse']:
                        if erster <= e['takt'] <= bis:
                            zz = round(e['beginn'] - (e['takt'] - 1) * V, 4)
                            s.append({'t': round(uhr(e['beginn']) + kv, 3), 'takt': e['takt'], 'zz': zz, 'midi': e['midi'],
                                      'schlag': 1 if abs(zz / schlag - round(zz / schlag)) < 1e-6 else 2, 'stumm': True})
            s.sort(key=lambda x: x['t'])
        erg.setdefault('spuren', {})[name] = {'text': sp['text'], 'einsaetze': s}
    return erg, mel


def main(stuecke):
    kat = Z.raeume_katalog()
    p_idx = os.path.join(Z.AUDIO, 'index.json')
    idx = json.load(open(p_idx, encoding='utf-8'))
    p_z = os.path.join(Z.AUDIO, 'zeiten.json')
    alle = json.load(open(p_z, encoding='utf-8')) if os.path.exists(p_z) else {}
    ok = True
    for sid in stuecke:
        st = NT.lade(sid)
        fs = [f for f in idx['stuecke'][sid]['fassungen'] if f.get('datei')]
        von, bis = st['ausschnitte'][0]['von'], st['ausschnitte'][0]['bis']               # der gespielte Ausschnitt
        ev = ereignisse(st, von, bis)
        fehler = pruefe_takte(ev, st, von, bis)
        k = st.get('katalog') or KATALOG_ZUSATZ.get(sid)
        bericht = {'id': sid, 'titel': st['titel'], 'takt': st['takt'], 'tonart': st.get('tonart'), 'viertel_je_takt': st['viertel_je_takt'],
                   'tempo': st['tempo'], 'ausschnitt': [von, bis], 'quelle': st['quelle'], 'bearbeitung': st.get('bearbeitung'),
                   'katalog': k, 'toene': sum(1 for e in ev if e['art'] == 'ton' and not e.get('gebunden')),
                   'pausen': sum(1 for e in ev if e['art'] == 'pause'), 'taktsummen_fehler': fehler, 'ereignisse': ev}
        json.dump(bericht, open(os.path.join(HIER, 'berichte', f'ereignisse-{sid}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print(f"{sid}: Takte {von}–{bis}, {bericht['toene']} Töne, {bericht['pausen']} Pausen, Taktsummen "
              + ('in Ordnung' if not fehler else 'FEHLER: ' + '; '.join(fehler[:4])))
        ok = ok and not fehler
        for f in fs:
            erg, mel = datei(st, f, kat.get(sid), alle.get(f['datei']))
            fe = pruefe_takte(erg['ereignisse'], st, erg['erster_takt'], erg['letzter_takt'])
            ts = [e['t'] for e in erg['ereignisse']]
            mono = all(b >= a - 0.06 for a, b in zip(ts, ts[1:]))
            alle[f['datei']] = erg
            f['zeiten'] = erg
            print(f"   {f['datei']:46s} {len(erg['ereignisse'])} Ereignisse, Katalog {len(erg.get('melodie', []))}, Stimme {len(erg.get('stimme', []))}, "
                  f"stumm {erg.get('ereignisse_stumm', 0)}, Zeiten {'aufsteigend' if mono else 'NICHT aufsteigend'}"
                  + ('' if not fe else '  TAKTFEHLER ' + fe[0]))
            ok = ok and not fe and mono
    json.dump(alle, open(p_z, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(idx, open(p_idx, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return ok


if __name__ == '__main__':
    sys.exit(0 if main(sys.argv[1:] or list(STUECKE)) else 1)
