"""Lagentabelle: In welcher Oktavlage liegt jede Katalogmelodie vollständig im Umfang der Einzeltöne eines Instruments?

Aufruf: python3 -I klang/lagen.py            schreibt klang/berichte/lagen.json und lagen.md
Melodien: KATALOG.melodien aus raeume.js (Strang kern), sonst der Katalog des Notentexts, sonst ereignisse.KATALOG_ZUSATZ.
Umfang: audio/spiel/index.json (tonumfang je Instrument). Lage = Oktavversatz gegenüber dem Notentext des Katalogs.
Bewertung: Unter den Lagen, in denen alle Töne vorhanden sind, die mit dem Median der Melodie am nächsten an der
Mitte des guten Bereichs des Instruments (GUT); „–“ = keine Lage passt (fehlende Töne werden genannt).
"""
import os, sys, json
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
os.environ.setdefault('KLANG_LEISE', '1')
import notentext as NT
import zeiten as Z
import pfade as PF
import ereignisse as E

MELODIEN = ('marsch', 'walzer', 'zuckerfee', 'ouverture', 'rohrfloeten', 'chinesisch', 'arabisch', 'trepak', 'schneeflocken', 'spanisch')
INSTRUMENTE = ('harfe', 'floete', 'glockenspiel', 'kontrabass-gezupft', 'klavier', 'celesta')
# guter Bereich je Instrument (MIDI): dort klingt die Melodie am natürlichsten
GUT = {'harfe': (60, 84), 'floete': (72, 91), 'glockenspiel': (79, 96), 'kontrabass-gezupft': (33, 55), 'klavier': (55, 79),
       'celesta': (72, 91)}
NAMEN = 'c c# d d# e f f# g g# a a# b'.split()


def name(m):
    return NAMEN[m % 12] + str(m // 12 - 1)


def kataloge():
    r = Z.raeume_katalog()
    out = {}
    for sid in MELODIEN:
        if sid in r and r[sid]:
            out[sid] = (r[sid], 'raeume.js')
            continue
        try:
            k = NT.lade(sid).get('katalog')
        except Exception:
            k = None
        if k:
            out[sid] = (k['noten'], 'Notentext (Vorschlag)')
        elif sid in E.KATALOG_ZUSATZ:
            out[sid] = (E.KATALOG_ZUSATZ[sid]['noten'], 'Vorschlag (ereignisse.py)')
    return out


def umfaenge():
    idx = json.load(open(os.path.join(PF.ARBEIT, 'audio', 'spiel', 'index.json'), encoding='utf-8'))
    return {k: sorted(t['midi'] for t in idx['instrumente'][k]['toene'].values()) for k in INSTRUMENTE if k in idx['instrumente']}


def lage(midis, vorhanden, gut):
    lo, hi = min(midis), max(midis)
    med = sorted(midis)[len(midis) // 2]
    mitte = (gut[0] + gut[1]) / 2
    passend = [k for k in range(-5, 6) if all(m + 12 * k in vorhanden for m in set(midis))]
    if passend:
        k = min(passend, key=lambda k: (abs(med + 12 * k - mitte), abs(k)))
        return {'lage': k, 'alle': passend, 'von': name(lo + 12 * k), 'bis': name(hi + 12 * k), 'fehlt': []}
    k = min(range(-5, 6), key=lambda k: (sum(1 for m in set(midis) if m + 12 * k not in vorhanden), abs(med + 12 * k - mitte)))
    return {'lage': None, 'naechste': k, 'alle': [], 'von': name(lo + 12 * k), 'bis': name(hi + 12 * k),
            'fehlt': sorted({name(m + 12 * k) for m in midis if m + 12 * k not in vorhanden}, key=lambda n: NT.midi_name(n))}


def tabelle():
    kat, umf = kataloge(), umfaenge()
    out = {'umfang': {k: [name(v[0]), name(v[-1]), len(v)] for k, v in umf.items()}, 'melodien': {}}
    for sid, (noten, quelle) in kat.items():
        midis = [NT.midi_name(t) for t, _ in noten]
        z = {'quelle': quelle, 'toene': len(midis), 'von': name(min(midis)), 'bis': name(max(midis)),
             'umfang_halbtoene': max(midis) - min(midis), 'instrumente': {}}
        for k, v in umf.items():
            z['instrumente'][k] = lage(midis, set(v), GUT[k])
        out['melodien'][sid] = z
    return out


def markdown(t):
    ins = list(t['umfang'])
    z = ['| Melodie | Töne (Notentext) | ' + ' | '.join(f"{k} ({t['umfang'][k][0]}–{t['umfang'][k][1]})" for k in ins) + ' |',
         '|---|---|' + '---|' * len(ins)]
    for sid, m in t['melodien'].items():
        zellen = []
        for k in ins:
            l = m['instrumente'][k]
            if l['lage'] is None:
                zellen.append(f"– (bei {l['naechste']:+d} fehlen {', '.join(l['fehlt'])})")
            else:
                weitere = [f'{x:+d}' for x in l['alle'] if x != l['lage']]
                zellen.append(f"**{l['lage']:+d}** ({l['von']}–{l['bis']})" + (f"; auch {', '.join(weitere)}" if weitere else ''))
        z.append(f"| {sid} | {m['von']}–{m['bis']} ({m['toene']}) | " + ' | '.join(zellen) + ' |')
    return '\n'.join(z)


if __name__ == '__main__':
    t = tabelle()
    json.dump(t, open(os.path.join(HIER, 'berichte', 'lagen.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    md = markdown(t)
    open(os.path.join(HIER, 'berichte', 'lagen.md'), 'w', encoding='utf-8').write(md + '\n')
    print(md)
