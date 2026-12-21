"""Automatische Prüfungen eines Notentexts (klang/stuecke/<id>.json) auf Vollständigkeit und Plausibilität.

Aufruf: python3 -I klang/pruefe_noten.py [<stueck> ...]        (ohne Angabe: alle Notentexte)
        python3 -I klang/pruefe_noten.py --vergleich <alt.json> <stueck>   (Takte bis zum letzten Takt von alt.json unverändert?)

Was geprüft wird (alles ohne Samples und ohne PDF):
  STRUKTUR   jeder Takt zwischen erstem und letztem Takt kommt vor; kein Ereignis liegt außerhalb des Stücks; `takt` stimmt mit
             `beginn` überein; Längen > 0; kein Ton einer Stimme dauert über das Stückende; keine zwei gleichen Töne einer
             Stimme überlappen (gleiche Tonhöhe, gleicher Beginn = doppelt gelesen)
  UMFANG     klingende Tonhöhe liegt im Umfang des Instruments (Tabelle UMFANG); Ausreißer sind meist Zeilen, die einer
             falschen Stimme zugeordnet wurden, oder Oktavfehler
  TONART     Anteil der Töne außerhalb der Tonleiter der Tonart (Hinweis, kein Fehler; eine falsche Transposition fällt hier auf)
  ABDECKUNG  Takte ohne einen einzigen Ton in irgendeiner Stimme (Fehler: Lücke) und je Stimme die Takte mit Tönen
Was sich damit NICHT sichern lässt: ob die gelesene Tonhöhe oder der Rhythmus mit der Partitur übereinstimmt. Dafür braucht es
eine zweite, unabhängige Lesung (Abgleich) oder das Ohr.
"""
import os, sys, json

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import notentext as NT

# Klingender Umfang in MIDI (großzügig: Orchesterstimmen gehen bis an die Grenze des Instruments)
UMFANG = [
    ('piccolo', 74, 108), ('flöte', 59, 98), ('floete', 59, 98), ('oboe', 58, 93), ('englischhorn', 52, 84),
    ('bassklarinette', 34, 82), ('klarinette', 49, 94), ('fagott', 34, 79), ('horn', 34, 79), ('hörner', 34, 79),
    ('trompete', 54, 86), ('posaune', 38, 72), ('tuba', 26, 65), ('glockenspiel', 79, 108), ('celesta', 60, 108),
    ('harfe', 23, 103), ('violinen', 55, 100), ('violine', 55, 100), ('bratsche', 48, 88), ('celli', 36, 88),
    ('cello', 36, 88), ('kontrab', 28, 64), ('stimme', 48, 84),
]
OHNE_TON = ('pauke', 'tamburin', 'becken', 'triangel', 'kastagnetten', 'tutti')       # unbestimmte Tonhöhe oder Sammelzeile
DUR = {'C-Dur': 0, 'G-Dur': 7, 'D-Dur': 2, 'A-Dur': 9, 'E-Dur': 4, 'F-Dur': 5, 'B-Dur': 10, 'Es-Dur': 3, 'As-Dur': 8}
MOLL = {'a-Moll': 9, 'e-Moll': 4, 'h-Moll': 11, 'd-Moll': 2, 'g-Moll': 7, 'c-Moll': 0}
TONLEITER_DUR = (0, 2, 4, 5, 7, 9, 11)
TONLEITER_MOLL = (0, 2, 3, 5, 7, 8, 9, 10, 11)            # natürlich, harmonisch und melodisch zusammen


def umfang_von(instrument, stimme):
    n = (instrument + ' ' + stimme).lower()
    if any(k in n for k in OHNE_TON):
        return None
    for k, lo, hi in UMFANG:
        if k in n:
            return lo, hi
    return None


def tonleiter(tonart):
    pcs = set()
    for teil in tonart.split('/'):
        teil = teil.strip()
        if teil in DUR:
            pcs |= {(DUR[teil] + x) % 12 for x in TONLEITER_DUR}
        elif teil in MOLL:
            pcs |= {(MOLL[teil] + x) % 12 for x in TONLEITER_MOLL}
    return pcs


def pruefen(st):
    """Rückgabe (fehler, hinweise, bericht)."""
    V = st['viertel_je_takt']
    a, b = st['erster_takt'], st['letzter_takt']
    ende = b * V
    fehler, hinweise = [], []
    belegt = {}
    je_stimme = {}
    tl = tonleiter(st.get('tonart', ''))
    for s in st['stimmen']:
        ev = s['ereignisse']
        lo_hi = umfang_von(s.get('instrument', ''), s['id'])
        takte = set()
        aus = 0
        gesehen = {}
        for e in ev:
            t = e['takt']
            takte.add(t)
            belegt[t] = belegt.get(t, 0) + 1
            if not a <= t <= b:
                fehler.append(f"STRUKTUR {s['id']}: Takt {t} außerhalb {a}–{b}")
            if e['laenge'] <= 0:
                fehler.append(f"STRUKTUR {s['id']} T{t}: Länge {e['laenge']}")
            if not (t - 1) * V - 1e-6 <= e['beginn'] < t * V + 1e-6:
                fehler.append(f"STRUKTUR {s['id']} T{t}: beginn {e['beginn']} passt nicht zum Takt")
            if e['beginn'] + e['laenge'] > ende + 1e-6:
                fehler.append(f"STRUKTUR {s['id']} T{t}: Ton endet nach dem Stückende ({e['beginn'] + e['laenge']} > {ende})")
            k = (round(e['beginn'], 4), e['midi'])
            if k in gesehen:
                fehler.append(f"STRUKTUR {s['id']} T{t}: Ton {e['midi']} doppelt am selben Beginn")
            gesehen[k] = e
            if lo_hi and not lo_hi[0] <= e['midi'] <= lo_hi[1]:
                aus += 1
                vermerkt = any(u['von'] <= t <= u['bis'] and (s['id'] in u['stimmen'] or 'alle' in u['stimmen']) for u in st.get('unsicher', []))
                (hinweise if vermerkt else fehler).append(('(in unsicher[] vermerkt) ' if vermerkt else '') + f"UMFANG {s['id']} ({s.get('instrument')}) T{t} Zählzeit {round(e['beginn'] - (t - 1) * V, 3)}: "
                              f"MIDI {e['midi']} außerhalb {lo_hi[0]}–{lo_hi[1]}")
        # gleiche Tonhöhe überlappt
        je_ton = {}
        for e in ev:
            je_ton.setdefault(e['midi'], []).append(e)
        for m, l in je_ton.items():
            l.sort(key=lambda e: e['beginn'])
            for x, y in zip(l, l[1:]):
                if y['beginn'] < x['beginn'] + x['laenge'] - 1e-6:
                    fehler.append(f"STRUKTUR {s['id']} T{y['takt']}: Ton {m} überlappt den vorigen (Beginn {x['beginn']}+{x['laenge']} > {y['beginn']})")
        if tl and ev and not (lo_hi is None and any(k in s['id'].lower() for k in OHNE_TON)):
            aussen = sum(1 for e in ev if e['midi'] % 12 not in tl)
            anteil = aussen / len(ev)
            if anteil > 0.25 and len(ev) >= 8:
                hinweise.append(f"TONART {s['id']}: {anteil:.0%} der Töne außerhalb von {st['tonart']}")
        je_stimme[s['id']] = (len(ev), min(takte) if takte else None, max(takte) if takte else None, len(takte))
    for t in range(a, b + 1):
        if t not in belegt:
            fehler.append(f"ABDECKUNG Takt {t}: kein Ton in irgendeiner Stimme")
    bericht = {'takte': b - a + 1, 'stimmen': len(st['stimmen']), 'ereignisse': sum(v[0] for v in je_stimme.values()),
               'je_stimme': je_stimme, 'unsicher': len(st.get('unsicher', []))}
    return fehler, hinweise, bericht


def pruefsumme(st, bis):
    """SHA-256 über alle Ereignisse bis Takt `bis` (Bogennummern neu vergeben): hält fest, dass die Takte, die das Spiel benutzt, gleich bleiben."""
    import hashlib
    return hashlib.sha256(json.dumps(_normiert(st, bis), sort_keys=True).encode()).hexdigest()


def _normiert(st, bis):
    """Ereignisse je Stimme als Text; die Nummern der Bögen werden in der Reihenfolge ihres Auftretens neu vergeben
    (sie zählen durch das ganze Stück und verschieben sich, wenn Takte dazukommen; gemeint ist dieselbe Bogenpaarung)."""
    out = {}
    for s in st['stimmen']:
        ids = {}
        zeilen = []
        for e in sorted((e for e in s['ereignisse'] if e['takt'] <= bis), key=lambda e: (e['beginn'], e['midi'])):
            e = json.loads(json.dumps(e))
            for bg in e.get('bogen', []):
                bg['id'] = ids.setdefault(bg['id'], len(ids) + 1)
            zeilen.append(json.dumps(e, sort_keys=True))
        out[s['id']] = zeilen
    return {k: v for k, v in out.items() if v}


def vergleich(alt, neu):
    """Alle Ereignisse der alten Fassung (bis zu deren letztem Takt) stehen unverändert in der neuen; keine neuen in diesem Bereich."""
    bis = alt['letzter_takt']

    schluessel = lambda st: _normiert(st, bis)
    a, n = schluessel(alt), schluessel(neu)
    diff = []
    for k in sorted(set(a) | set(n)):
        if a.get(k) != n.get(k):
            diff.append(f"Stimme {k}: {len(a.get(k, []))} Ereignisse vorher, {len(n.get(k, []))} nachher (Takte 1–{bis})")
    return diff


def main(argv):
    if argv[:1] == ['--vergleich']:
        alt = json.load(open(argv[1], encoding='utf-8'))
        d = vergleich(alt, NT.lade(argv[2]))
        print(f"Vergleich Takte 1–{alt['letzter_takt']}: " + ('GLEICH' if not d else f'{len(d)} Unterschiede'))
        for x in d:
            print('  ', x)
        return 1 if d else 0
    ids = argv or sorted(f[:-5] for f in os.listdir(os.path.join(HIER, 'stuecke')) if f.endswith('.json'))
    rc = 0
    for sid in ids:
        st = NT.lade(sid)
        fehler, hinweise, b = pruefen(st)
        print(f"{sid}: Takte {st['erster_takt']}–{st['letzter_takt']} ({b['takte']}), {b['stimmen']} Stimmen, {b['ereignisse']} Ereignisse, "
              f"unsicher[] {b['unsicher']}, Fehler {len(fehler)}, Hinweise {len(hinweise)}")
        for f in fehler[:40]:
            print('   FEHLER', f)
        for h in hinweise:
            print('   Hinweis', h)
        rc |= 1 if fehler else 0
    return rc


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
