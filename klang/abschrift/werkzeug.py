"""Hilfen zum Abschreiben: Stimmen und Ereignisse bequem notieren, Notentext als JSON schreiben.

Positionen und Dauern in Vierteln (pos = Position im Takt, 0 = Zählzeit 1). Töne als Namen ('F#4', 'Bb3') oder MIDI.
Dynamik als Name (p, mf …) oder Zahl. Klingende Tonhöhen (transponierende Instrumente umgerechnet).
"""
import json, os

DYN = {'ppppp': 14, 'pppp': 20, 'ppp': 27, 'pp': 38, 'p': 50, 'mp': 62, 'mf': 76, 'f': 92, 'ff': 106}
H = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def m(n):
    if isinstance(n, (int, float)):
        return n
    s = H[n[0].upper()]
    i = 1
    while n[i] in 'b#':
        s += -1 if n[i] == 'b' else 1
        i += 1
    return 12 * (int(n[i:]) + 1) + s


class Stueck:
    def __init__(self, kopf):
        self.kopf = kopf
        self.V = kopf['viertel_je_takt']
        self.stimmen = {}

    def stimme(self, sid, instrument, rolle):
        self.stimmen.setdefault(sid, {'id': sid, 'instrument': instrument, 'rolle': rolle, 'ereignisse': []})
        return sid

    def n(self, sid, takt, pos, dauer, ton, dyn, art='', rolle=None, instrument=None):
        e = {'takt': takt, 'beginn': round((takt - 1) * self.V + pos, 5), 'laenge': round(dauer, 5), 'midi': m(ton),
             'dynamik': DYN[dyn] if isinstance(dyn, str) else dyn}
        if art:
            e['art'] = art
        if rolle and rolle != self.stimmen[sid]['rolle']:
            e['rolle'] = rolle
        if instrument and instrument != self.stimmen[sid]['instrument']:
            e['instrument'] = instrument
        self.stimmen[sid]['ereignisse'].append(e)

    def kopie(self, von_takt, nach_takt, stimmen=None, dyn_delta=0):
        """Alle Ereignisse eines Taktes (ausgewählter Stimmen) in einen anderen Takt kopieren."""
        for s in self.stimmen.values():
            if stimmen and s['id'] not in stimmen:
                continue
            for e in [e for e in s['ereignisse'] if e['takt'] == von_takt]:
                n = dict(e)
                n['takt'] = nach_takt
                n['beginn'] = round(e['beginn'] + (nach_takt - von_takt) * self.V, 5)
                n['dynamik'] = max(1, min(127, e['dynamik'] + dyn_delta))
                s['ereignisse'].append(n)

    def schreibe(self, ziel):
        st = dict(self.kopf)
        for s in self.stimmen.values():
            s['ereignisse'].sort(key=lambda e: (e['beginn'], e['midi']))
        st['stimmen'] = [s for s in self.stimmen.values() if s['ereignisse']]
        os.makedirs(os.path.dirname(ziel), exist_ok=True)
        json.dump(st, open(ziel, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        n = sum(len(s['ereignisse']) for s in st['stimmen'])
        print(f'{ziel}: {len(st["stimmen"])} Stimmen, {n} Ereignisse')


def ziel(name):
    return os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'stuecke', name + '.json')
