"""Herkunft aller Presets von „DS Orchestra Complete“ bestimmen (nur lesen).

Aufruf: python3 -I klang/ds_herkunft.py <ordner mit vcsl.tsv, sso.tsv, vsco.tsv>
Schreibt klang/berichte/ds-orchestra-herkunft.json und .md.

Je Preset: Samples aus der .dspreset-Datei, Ordner, Anzahl, Namensmuster; Abgleich der Dateinamen (und Größen bzw. Längen)
gegen die vollständigen Dateibäume von VSCO 2 CE (lokales Git), VCSL (GitHub sgossner/VCSL) und Sonatina Symphonic
Orchestra (GitHub peastman/sso); Namensmerkmale: „-PB“ = von Paul Battersby für Virtual Playing Orchestra bearbeitet,
„Player_dyn“ = VSCO-Klavier, „NT5_/Rode_“ = VSCO-Orgel (Ivy Audio), Freesound-Celesta (stamperadam).
"""
import os, sys, re, json, wave, xml.etree.ElementTree as ET
from collections import Counter, defaultdict

HIER = os.path.dirname(os.path.abspath(__file__))
DS = '/Users/oliver-marcuseder/01-vibe-coding/tschaikowsky-abenteuer/klangbibliothek/DS Orchestra Complete'


def baum(p):
    d = defaultdict(list)
    for z in open(p, encoding='utf-8'):
        if '\t' not in z:
            continue
        pfad, groesse = z.rstrip('\n').split('\t')
        d[os.path.basename(pfad).lower()].append((pfad, int(groesse) if groesse.isdigit() else -1))
    return d


def stamm(n):
    """Dateiname ohne Endung, ohne VPO-Zusätze (-PB, -loop), klein."""
    n = os.path.splitext(os.path.basename(n))[0].lower()
    n = re.sub(r'(-pb)?(-loop)?$', '', n)
    n = re.sub(r'_rr(\d+)', r'_\1', n)            # ältere VSCO-Fassungen: _1 statt _rr1
    n = re.sub(r'_sum$', '', n)
    return n


def muster(namen):
    m = Counter(re.sub(r'[a-g]#?-?\d|\d+', '#', stamm(n)) for n in namen)
    return [k for k, _ in m.most_common(3)]


def dauer(p):
    try:
        with wave.open(p) as w:
            return w.getnframes() / w.getframerate()
    except Exception:
        return None


def main(ordner):
    vsco, vcsl, sso = (baum(os.path.join(ordner, f)) for f in ('vsco.tsv', 'vcsl.tsv', 'sso.tsv'))
    vsco_st = defaultdict(list); vcsl_st = defaultdict(list); sso_st = defaultdict(list)
    for d, st in ((vsco, vsco_st), (vcsl, vcsl_st), (sso, sso_st)):
        for k, v in d.items():
            st[stamm(k)] += v
    erg = []
    for wurzel, _, dateien in sorted(os.walk(DS)):
        for f in sorted(dateien):
            if not f.endswith('.dspreset'):
                continue
            pp = os.path.join(wurzel, f)
            try:
                root = ET.parse(pp).getroot()
            except ET.ParseError:
                erg.append(dict(preset=os.path.relpath(pp, DS), fehler='XML nicht lesbar'))
                continue
            samples = sorted({s.get('path') for s in root.iter('sample') if s.get('path')})
            ordn = sorted({os.path.dirname(s) for s in samples})
            treffer = Counter()
            groesse_gleich = 0
            for s in samples:
                b = os.path.basename(s).lower()
                voll = os.path.join(os.path.dirname(pp), s)
                gr = os.path.getsize(voll) if os.path.exists(voll) else -1
                if b in vsco or stamm(b) in vsco_st:
                    treffer['VSCO 2 CE'] += 1
                    if any(g == gr for _, g in vsco.get(b, [])):
                        groesse_gleich += 1
                elif b in vcsl or stamm(b) in vcsl_st:
                    treffer['VCSL'] += 1
                    if any(g == gr for _, g in vcsl.get(b, [])):
                        groesse_gleich += 1
                elif b in sso or stamm(b) in sso_st:
                    treffer['Sonatina (SSO)'] += 1
                    if any(g == gr for _, g in sso.get(b, [])):
                        groesse_gleich += 1
                elif re.search(r'-pb(-loop)?\.wav$', b):
                    treffer['VPO-bearbeitet (Quelle offen)'] += 1
                else:
                    treffer['unbekannt'] += 1
            vpo = sum(1 for s in samples if re.search(r'-pb(-loop)?\.wav$', s.lower()))
            erg.append(dict(preset=os.path.relpath(pp, DS), dateien=len(samples), ordner=ordn, muster=muster(samples),
                            treffer=dict(treffer), groesse_gleich=groesse_gleich, vpo_pb=vpo,
                            beispiel=[os.path.basename(s) for s in samples[:3]]))
    json.dump(erg, open(os.path.join(HIER, 'berichte', 'ds-orchestra-roh.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return erg


if __name__ == '__main__':
    e = main(sys.argv[1])
    print(len(e), 'Presets')
    c = Counter()
    for x in e:
        q = max(x.get('treffer', {'?': 1}).items(), key=lambda kv: kv[1])[0] if x.get('treffer') else '?'
        c[q] += 1
    print(c)


# ------------------------------------------------------------------------------------------------- Einstufung
LIZENZEN = {
    'VSCO 2 CE': ('CC0 1.0', 'frei ohne Nennung (Nennung erbeten)', 'https://versilian-studios.com/vsco-community/ („The library is under a Creative Commons 0 (i.e. public domain) license.“); Repository-LICENSE CC0 1.0'),
    'VCSL': ('CC0 1.0', 'frei ohne Nennung', 'https://github.com/sgossner/VCSL (Lizenz CC0-1.0 laut GitHub)'),
    'Sonatina (SSO)': ('CC Sampling Plus 1.0', 'frei mit Nennung (Mattias Westlund, Sonatina Symphonic Orchestra); Einschränkung: nicht für Werbung, unveränderte Weitergabe der Samples nur nicht-kommerziell',
                       'http://sso.mattiaswestlund.net/ ; Lizenz laut Virtual Playing Orchestra: „Creative Commons Sampling Plus 1.0 license“'),
    'VPO (Philharmonia vermutet)': ('Philharmonia-Bedingungen (vermutet)', 'mit Einschränkung: Musik daraus erlaubt, Samples nicht „as is“ weitergeben oder verkaufen; Nennung Philharmonia Orchestra und Virtual Playing Orchestra (Paul Battersby)',
                                    'https://philharmonia.co.uk/audio-sound-samples/ ; ältere Bedingungen: „must not be sold or made available ‘as is’ (i.e. as samples or as a sampler instrument)“; VPO-Lizenz: „provided appropriate credit is given to creators of the content used“'),
    'Freesound (je Datei)': ('je Datei verschieden (CC0, CC BY, CC BY-NC)', 'ungeklärt bis zur Einzelprüfung jeder Freesound-ID',
                             'https://freesound.org (Lizenz je Klang auf der Seite des Klangs)'),
    'stamperadam (Freesound)': ('CC0 1.0', 'frei ohne Nennung', 'Freesound-Pack 6166 von stamperadam (CC0), auch von VPO so angegeben'),
    'SoundFont/Synthesizer (unbekannt)': ('unbekannt', 'ungeklärt, nicht verwenden', 'Namen wie „Choral Aahs“, „Florestan“, „FS1R“, „Church Organ“, „Orchhit“ deuten auf SoundFonts bzw. gesampelte Synthesizer ohne belegte Lizenz'),
    'unbekannt': ('unbekannt', 'ungeklärt, nicht verwenden', '–'),
}


def einstufen(x):
    t = x.get('treffer', {})
    n = max(1, x.get('dateien', 1))
    bsp = ' '.join(x.get('beispiel', [])).lower()
    alle = ' '.join(x.get('ordner', [])).lower() + ' ' + bsp
    quellen = []
    for k in ('VSCO 2 CE', 'VCSL', 'Sonatina (SSO)'):
        if t.get(k):
            quellen.append((k, t[k], 'belegt (Dateiname im Quellbaum)'))
    rest = t.get('VPO-bearbeitet (Quelle offen)', 0) + t.get('unbekannt', 0)
    if rest:
        if 'celesta' in alle:
            quellen.append(('stamperadam (Freesound)', rest, 'belegt durch VPO-Quellenangabe, Name „celesta“'))
        elif re.search(r'\d+__\w+__', alle):
            quellen.append(('Freesound (je Datei)', rest, 'belegt (Freesound-ID im Dateinamen), Lizenz je Datei offen'))
        elif t.get('VPO-bearbeitet (Quelle offen)'):
            quellen.append(('VPO (Philharmonia vermutet)', rest, 'vermutet: von Paul Battersby bearbeitet („-PB“), Name nicht in SSO/VSCO/VCSL'))
        elif re.search(r'aahs|florestan|fs1r|church organ|drawbar|synth|orch ?hit|orchhit|irie|vox |brass (sfz|shot|tom|up|horns)|wagner|crunk|mca_', alle):
            quellen.append(('SoundFont/Synthesizer (unbekannt)', rest, 'vermutet (Namensmuster)'))
        else:
            quellen.append(('unbekannt', rest, 'nicht zuzuordnen'))
    quellen.sort(key=lambda q: -q[1])
    rang = ['unbekannt', 'SoundFont/Synthesizer (unbekannt)', 'Freesound (je Datei)', 'VPO (Philharmonia vermutet)', 'Sonatina (SSO)',
            'stamperadam (Freesound)', 'VCSL', 'VSCO 2 CE']
    schwaechste = min((q[0] for q in quellen), key=rang.index) if quellen else 'unbekannt'
    return quellen, schwaechste


def bericht(erg):
    zeilen = []
    for x in erg:
        q, schw = einstufen(x)
        lz = LIZENZEN[schw]
        x.update(quellen=[dict(quelle=a, dateien=b, sicherheit=c) for a, b, c in q], urteil=lz[1], lizenz=lz[0], beleg=lz[2],
                 massgeblich=schw)
        zeilen.append(x)
    json.dump(zeilen, open(os.path.join(HIER, 'berichte', 'ds-orchestra-herkunft.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    md = ['# DS Orchestra Complete: Herkunft der 148 Presets', '',
          'Urheber: Shovan Das (https://imshovan.wordpress.com/ds-orchestra-complete/). Er schreibt: „The library is under a '
          'Creative Commons 0 (i.e. public domain) license.“ und „This library is made with samples from Versillian Studios '
          '(VSCO2 CE, VCSL) and few other public domains.“ Versilian nennt als Quellen „VSCO 2 CE, VCSL, The Alpine Project, and '
          'Virtual Playing Orchestra“ (https://versilian-studios.com/vsco-community/). Der Abgleich unten zeigt, dass ein Teil '
          'der Dateien aus Sonatina (CC Sampling Plus), aus VPO (Philharmonia-Bedingungen), aus Freesound (je Datei) und aus '
          'SoundFonts unbekannter Lizenz stammt: Die CC0-Angabe des Pakets kann für diese Teile nicht gelten, weil Shovan Das '
          'sie nicht vergeben konnte. Maßgeblich ist je Preset die schwächste beteiligte Quelle.', '',
          'Verfahren: Dateinamen aus jeder .dspreset gegen die vollständigen Dateibäume von VSCO 2 CE (lokales Git, '
          '`ls-tree`), VCSL (GitHub sgossner/VCSL) und Sonatina (GitHub peastman/sso); Namen ohne VPO-Zusatz „-PB/-loop“ und '
          'mit „_rr1“ = „_1“ (ältere VSCO-Fassung). Inhaltsgleichheit nur stichprobenweise geprüft (Piccolo, Orgel: gleiche '
          'Länge, Korrelation 0,86/0,99, also bearbeitete Kopien). „belegt“ = Dateiname im Quellbaum; „vermutet“ = nur Namensmuster.', '',
          '| Preset | Dateien | Quellen (Dateien, Sicherheit) | Lizenz | Urteil |', '|---|---|---|---|---|']
    for x in zeilen:
        qs = '; '.join(f"{q['quelle']} {q['dateien']} ({q['sicherheit'].split(' ')[0]})" for q in x['quellen'])
        md.append(f"| {x['preset'].replace('.dspreset', '')} | {x.get('dateien', '?')} | {qs} | {x['lizenz']} | {x['urteil']} |")
    md += ['', '## Belege der Lizenzen', '']
    for k, (l, u, b) in LIZENZEN.items():
        md.append(f'- **{k}**: {l}. {b}')
    open(os.path.join(HIER, 'berichte', 'ds-orchestra-herkunft.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
    return zeilen


if __name__ == '__main__' and len(sys.argv) > 2 and sys.argv[2] == '--bericht':
    z = bericht(json.load(open(os.path.join(HIER, 'berichte', 'ds-orchestra-roh.json'), encoding='utf-8')))
    print(Counter(x['massgeblich'] for x in z))
