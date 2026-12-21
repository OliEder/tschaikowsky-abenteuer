"""Abgabe „Lizenz“: neu gerenderte Fassungen (Flöten, Bratschen, Celli-Spiccato, Bassklarinette aus den Originaldateien
der Quellen statt aus „DS Orchestra Complete“), Vergleich alt gegen neu und die Liste aller im Projekt liegenden Dateien
mit ihren Samples.

Aufruf: python3 -I klang/lizenz_abgabe.py
Voraussetzung: klang/lizenz.py (Inhaltsvergleich) ist gelaufen, die Fassungen sind neu gerendert, die alten liegen in
audio/stuecke/<id>/alt-ds/. Schreibt <Klangwerkstatt>/abgabe-lizenz/ (audio/stuecke/<id>/<datei>.mp3, bericht.md) und
klang/berichte/lizenz-abgabe.json; trägt in audio/stuecke/index.json die Zeiten der neu gerenderten Fassungen wieder ein,
wenn sie weiter stimmen. Das Repository wird nur gelesen.
"""
import os, sys, json, shutil, subprocess, hashlib, collections
import numpy as np
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
os.environ.setdefault('KLANG_LEISE', '1')
import pruefe as P
import zeiten as Z

WURZEL = os.path.dirname(HIER)
ZIEL = os.path.join(WURZEL, 'abgabe-lizenz')
PROJEKT = '/Users/oliver-marcuseder/01-vibe-coding/tschaikowsky-abenteuer/.worktrees/medien/audio'
NEU = [('rohrfloeten', 'orchester', 1, 18), ('rohrfloeten', 'floeten', 3, 18), ('zuckerfee', 'orchester', 1, 16),
       ('ouverture', 'orchester', 1, 32), ('ouverture', 'streicher', 1, 32), ('trepak', 'orchester', 1, 48)]
SPIEL_QUELLE = {'floete': 'VSCO 2 CE: Woodwinds/Flute/susNV (direkt aus dem Klon)', 'glockenspiel': 'VSCO 2 CE: Percussion/Glock (direkt)',
                'kontrabass-gezupft': 'VSCO 2 CE: Strings/Solo Contrabass/Pizz (direkt)',
                'kontrabass-gestrichen': 'VSCO 2 CE: Strings/Solo Contrabass/SusNV (direkt)',
                'triangel': 'VSCO 2 CE: Percussion/temp/Triangle3-Hit, Triangle6-HitM (direkt)',
                'tamburin': 'VSCO 2 CE: Percussion/Tamb1-Hit, Tamb1-Shake (direkt)'}


def lade(p):
    return json.load(open(p, encoding='utf-8'))


def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def dateiwahl(pfad):
    """Dateiwahl-Bericht -> {Instrument: {Herkunft-Zeile}}"""
    out = collections.defaultdict(set)
    for z in open(pfad, encoding='utf-8'):
        out[z.split(' Grundton')[0].strip()].add(z.split(']', 1)[1].strip())
    return out


def urteil_datei(herk, pruefung, celesta):
    """(Quelle, belegt?, Text) für eine Herkunftszeile."""
    if herk.startswith('VSCO 2 CE:'):
        return 'VSCO 2 CE', True, 'Originaldatei'
    if herk.startswith('VocalSet'):
        return 'VocalSet', True, 'aus dem Archiv geschnitten (stimme_zonen.py)'
    if herk.startswith('Sonatina Symphonic Orchestra:'):
        return 'Sonatina', True, 'Originaldatei (GitHub peastman/sso)'
    if herk.startswith('DS Orchestra Complete: '):
        rel = herk.split(': ', 1)[1]
        name = os.path.basename(rel)
        if 'celesta Samples' in rel:
            c = celesta.get(name)
            ok = bool(c and c['korrelation'] >= 0.98)
            return 'Freesound stamperadam', ok, f"DS-Datei = Freesound „{c['vorschau']}“ (Korrelation {c['korrelation']})" if c else 'kein Vergleich'
        e = pruefung.get(rel)
        if not e:
            return 'DS', False, 'nicht geprüft'
        q = e.get('quelle', '–')
        if e['urteil'] == 'deckungsgleich':
            return q, True, f"DS-Datei deckungsgleich mit {q} (Korrelation {e['korrelation']})"
        if e.get('gleiche_abtastzahl') and e.get('korrelation_ganze_datei', 0) >= 0.95:
            return q, True, (f"DS-Datei = {q}, bearbeitet: gleiche Abtastzahl, 16 statt 24 bit, um {e['pegel_db_gegen_quelle']} dB verstärkt "
                             f"(Korrelation über die ganze Datei {e['korrelation_ganze_datei']})")
        return q, False, (f"DS-Datei **nicht deckungsgleich** mit {q} (Korrelation {e['korrelation']}"
                          + (f", nach Umrechnen um {e['cent']} Cent {e['korrelation_umgerechnet']}" if e.get('cent') else '') + ')')
    return '?', False, herk


def messen(mp3, eintrag):
    probe = eintrag['melodie'] + [s for s in eintrag.get('stimme', []) if not any(abs(s['t'] - m['t']) < 1e-3 for m in eintrag['melodie'])]
    abw = Z.messen(mp3, probe)
    a = np.abs(abw) if abw else np.array([np.nan])
    return {'toene': len(probe), 'gemessen': len(abw), 'median_ms': round(float(np.median(a)), 1), 'max_ms': round(float(np.max(a)), 1),
            'ueber_80': int(np.sum(a > 80))}


def main():
    pruefung = lade(os.path.join(HIER, 'berichte', 'lizenz-pruefung.json'))
    celesta = lade(os.path.join(HIER, 'berichte', 'lizenz-celesta.json'))
    zeiten = lade(os.path.join(WURZEL, 'audio', 'stuecke', 'zeiten.json'))
    zproj = lade(os.path.join(PROJEKT, 'stuecke', 'zeiten.json'))['dateien']
    p_idx = os.path.join(WURZEL, 'audio', 'stuecke', 'index.json')
    idx = lade(p_idx)
    alt_idx = lade(os.path.join(HIER, 'berichte', 'alt-ds', 'index-eintraege.json'))
    if os.path.isdir(ZIEL):
        shutil.rmtree(ZIEL)
    erg = {'neu': {}, 'projekt': {}}
    # ------------------------------------------------ 1. neu gerenderte Fassungen: alt gegen neu
    for sid, prof, von, bis in NEU:
        name = f'{sid}-{prof}-{von}-{bis}'
        datei = f'{sid}/{name}.mp3'
        neu = os.path.join(WURZEL, 'audio', 'stuecke', sid, name + '.mp3')
        alt = os.path.join(WURZEL, 'audio', 'stuecke', sid, 'alt-ds', name + '.mp3')
        im_projekt = os.path.exists(os.path.join(PROJEKT, 'stuecke', datei))
        e = {'im_projekt': im_projekt, 'alt_gleich_projekt': im_projekt and sha(alt) == sha(os.path.join(PROJEKT, 'stuecke', datei))}
        for k, p in (('alt', alt), ('neu', neu)):
            t = P.technisch(p)
            d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout)
            e[k] = {'dauer_s': round(d, 3), 'lufs': t['lufs'], 'true_peak_dbtp': t['true_peak_dbtp'], 'erster_ton_s': t['erster_ton_s'],
                    'stille_vorn_s': t['stille_vorn_s'], 'klicks': t['klicks']['anzahl'] if isinstance(t['klicks'], dict) else t['klicks'],
                    'groesse': os.path.getsize(p)}
            if datei in zeiten:
                e[k]['zeiten'] = messen(p, zeiten[datei])
        if datei in zeiten:
            e['zeiten_eintrag_gleich_projekt'] = (datei in zproj and all(zeiten[datei].get(k) == v for k, v in zproj[datei].items()))
            zn, za = e['neu']['zeiten'], e['alt']['zeiten']
            e['zeiten_gueltig'] = bool(zn['max_ms'] <= max(80.0, za['max_ms'] + 10.0) and zn['median_ms'] <= max(20.0, za['median_ms'] + 5.0)
                                       and abs(e['neu']['dauer_s'] - e['alt']['dauer_s']) <= 0.06)
        # Samples alt und neu
        dw_alt = dateiwahl(os.path.join(HIER, 'berichte', 'alt-ds', name + '-dateiwahl.txt'))
        dw_neu = dateiwahl(os.path.join(HIER, 'berichte', name + '-dateiwahl.txt'))
        unb_alt = {i: sorted(os.path.basename(h) for h in hs if not urteil_datei(h, pruefung, celesta)[1]) for i, hs in dw_alt.items()}
        unb_neu = {i: sorted(os.path.basename(h) for h in hs if not urteil_datei(h, pruefung, celesta)[1]) for i, hs in dw_neu.items()}
        e['unbelegt_alt'] = {i: v for i, v in unb_alt.items() if v}
        e['unbelegt_neu'] = {i: v for i, v in unb_neu.items() if v}
        e['quelle_neu'] = {i: sorted({urteil_datei(h, pruefung, celesta)[0] for h in dw_neu[i]}) for i in e['unbelegt_alt']}
        erg['neu'][datei] = e
        os.makedirs(os.path.join(ZIEL, 'audio', 'stuecke', sid), exist_ok=True)
        shutil.copyfile(neu, os.path.join(ZIEL, 'audio', 'stuecke', datei))
        # Zeiten im Index wieder eintragen (das Rendern hat den Eintrag ersetzt)
        if e.get('zeiten_gueltig'):
            for f in idx['stuecke'][sid]['fassungen']:
                if f['datei'] == datei and 'zeiten' not in f and 'zeiten' in alt_idx.get(datei, {}):
                    f['zeiten'] = alt_idx[datei]['zeiten']
        print(f"{datei:40s} alt {e['alt']['dauer_s']} s {e['alt']['lufs']} LUFS erster Ton {e['alt']['erster_ton_s']} | neu {e['neu']['dauer_s']} s "
              f"{e['neu']['lufs']} LUFS erster Ton {e['neu']['erster_ton_s']} Klicks {e['neu']['klicks']} | Zeiten alt {e['alt'].get('zeiten')} neu {e['neu'].get('zeiten')} "
              f"gültig {e.get('zeiten_gueltig')} | unbelegt neu {e['unbelegt_neu']}")
    json.dump(idx, open(p_idx, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # ------------------------------------------------ 2. alle Dateien im Projekt
    for d, _, ff in sorted(os.walk(os.path.join(PROJEKT, 'stuecke'))):
        for f in sorted(ff):
            if not f.endswith('.mp3'):
                continue
            name = f[:-4]
            datei = os.path.relpath(os.path.join(d, f), os.path.join(PROJEKT, 'stuecke'))
            neu_gerendert = datei in erg['neu']
            rep = os.path.join(HIER, 'berichte', 'alt-ds' if neu_gerendert else '', name + '-dateiwahl.txt')
            dw = dateiwahl(rep)
            zeilen = {}
            for inst, hs in sorted(dw.items()):
                u = [urteil_datei(h, pruefung, celesta) for h in sorted(hs)]
                unb = [(os.path.basename(h), urteil_datei(h, pruefung, celesta)[2]) for h in sorted(hs) if not urteil_datei(h, pruefung, celesta)[1]]
                ueber_ds = sum(1 for h in hs if h.startswith('DS Orchestra Complete'))
                zeilen[inst] = {'quellen': sorted({x[0] for x in u}), 'dateien': len(hs), 'ueber_ds': ueber_ds, 'unbelegt': unb}
            erg['projekt'][datei] = {'instrumente': zeilen, 'belegt': all(not z['unbelegt'] for z in zeilen.values()), 'neu_gerendert': neu_gerendert}
    json.dump(erg, open(os.path.join(HIER, 'berichte', 'lizenz-abgabe.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(os.path.join(ZIEL, 'bericht.md'), 'w', encoding='utf-8').write(bericht(erg, pruefung, celesta))
    print(os.path.join(ZIEL, 'bericht.md'))


def bericht(erg, pruefung, celesta):
    r = []
    a = r.append
    a('# Lizenzprüfung am Inhalt und neu gerenderte Fassungen (Klangwerkstatt, 16.12.2026)\n')
    a('Frage: Nutzt eine im Projekt liegende Klangdatei Samples aus „DS Orchestra Complete“, deren Herkunft nicht am Inhalt belegt ist? '
      'Der frühere Herkunftsbericht verglich nur Dateinamen. Hier ist jede benutzte DS-Datei mit der Datei der Quelle verglichen '
      '(`klang/lizenz.py`): VSCO 2 CE und Sonatina von GitHub geladen, Celesta mit den Vorschau-Dateien des Freesound-Pakets 6166 von '
      'stamperadam (alle 24 Aufnahmen dort CC0). Alles ist gemessen, nichts gehört.\n')
    a('**Maßstab.** Belegt heißt: Ein Stück von bis zu 1,5 s der DS-Datei findet sich in der Quelldatei mit einer Kreuzkorrelation von '
      'mindestens 0,98, oder die DS-Datei hat genau die Abtastzahl der Quelldatei und korreliert über die ganze Länge mit mindestens 0,95 '
      '(das trifft das Klavier: dieselben Aufnahmen, auf 16 bit gebracht und verstärkt). Alles darunter gilt als nicht belegt, auch wenn '
      'es sehr wahrscheinlich eine von Virtual Playing Orchestra bearbeitete Fassung derselben Aufnahme ist (gekürzt, geschleift, '
      'nachgestimmt).\n')
    a('## 1. Neu gerenderte Dateien\n')
    a('Noten, Tempo, Profil und Zufallsfolge unverändert; geändert ist nur, woher die Instrumente ihre Dateien nehmen '
      '(`klang/instrumente.py`, Funktion `_original`: Zonenplan des DS-Presets, Dateien aus der Quelle, Tonhöhe an der Originaldatei '
      'gemessen). Die Dateien liegen mit den Pfaden des Projekts unter `audio/stuecke/` in diesem Ordner.\n')
    a('| Datei | im Projekt | alte Quelle (nicht belegt) | neue Quelle | Länge alt → neu | Lautheit alt → neu | erster Ton alt → neu | Zeiten: Abweichung der Einsätze alt → neu (Median / größte) | `zeiten.json` |')
    a('|---|---|---|---|---|---|---|---|---|')
    for datei, e in erg['neu'].items():
        altq = '; '.join(f"{i}: {', '.join(v)}" for i, v in e['unbelegt_alt'].items())
        neuq = '; '.join(f"{i}: {', '.join(v)} (Originaldateien)" for i, v in e['quelle_neu'].items())
        za, zn = e['alt'].get('zeiten'), e['neu'].get('zeiten')
        zt = f"{za['median_ms']} / {za['max_ms']} ms → {zn['median_ms']} / {zn['max_ms']} ms ({zn['gemessen']} Töne)" if za else '–'
        a(f"| `{datei}` | {'ja' if e['im_projekt'] else 'nein (nur Klangwerkstatt)'} | {altq} | {neuq} | {e['alt']['dauer_s']:.2f} → {e['neu']['dauer_s']:.2f} s | "
          f"{e['alt']['lufs']} → {e['neu']['lufs']} LUFS | {e['alt']['erster_ton_s'] * 1000:.0f} → {e['neu']['erster_ton_s'] * 1000:.0f} ms | {zt} | "
          + ('bleibt gültig, keine Änderung' if e.get('zeiten_gueltig') else 'PRÜFEN') + ' |')
    a('')
    rest = {d: e['unbelegt_neu'] for d, e in erg['neu'].items() if e['unbelegt_neu']}
    a('Nach dem Neurendern nutzt keine dieser Dateien mehr eine nicht belegte Datei.' if not rest else f'**Noch nicht belegt:** {rest}')
    klicks = {d: (e['alt']['klicks'], e['neu']['klicks']) for d, e in erg['neu'].items()}
    a(f"Weitere Messwerte neu: Spitze {min(e['neu']['true_peak_dbtp'] for e in erg['neu'].values())} bis "
      f"{max(e['neu']['true_peak_dbtp'] for e in erg['neu'].values())} dBTP, Klicks alt/neu je Datei: "
      + ', '.join(f"{os.path.basename(d)[:-4]} {k[0]}/{k[1]}" for d, k in klicks.items()) + '. '
      'Die Einträge in `zeiten.json` sind aus dem Renderer berechnet; die Spalte „Zeiten“ zeigt, wie weit die an der MP3 gemessenen '
      'Einsätze davon abweichen, einmal für die alte und einmal für die neue Datei.\n')
    a('Die alten Dateien liegen in der Klangwerkstatt unter `audio/stuecke/<stück>/alt-ds/`.\n')
    a('## 2. Alle Klangdateien im Projekt (`audio/stuecke/`, Strang medien)\n')
    a('„über DS“ = Zahl der benutzten Dateien, die aus „DS Orchestra Complete“ geladen wurden (alle am Inhalt geprüft). '
      'Stand vor dem Neurendern.\n')
    a('| Datei | Instrumente und Quelle | belegt? |')
    a('|---|---|---|')
    for datei, e in erg['projekt'].items():
        teile = []
        for inst, z in e['instrumente'].items():
            t = f"{inst}: {', '.join(z['quellen'])}" + (f" ({z['ueber_ds']} über DS)" if z['ueber_ds'] else '')
            if z['unbelegt']:
                t += ' **nicht belegt: ' + ', '.join(n for n, _ in z['unbelegt']) + '**'
            teile.append(t)
        a(f"| `{datei}` | {'; '.join(teile)} | " + ('ja' if e['belegt'] else '**nein**, neu gerendert (Abschnitt 1)') + ' |')
    a('')
    a('## 3. Einzeltöne im Projekt (`audio/spiel/`)\n')
    a('| Ordner | Quelle | belegt? |')
    a('|---|---|---|')
    for k, v in SPIEL_QUELLE.items():
        a(f'| `{k}/` | {v} | ja |')
    kl = [e for rel, e in pruefung.items() if 'spiel/klavier' in e['benutzt_in']]
    a(f"| `klavier/` | VSCO 2 CE Upright Piano über das DS-Preset „Grand Piano“ ({len(kl)} Dateien): gleiche Abtastzahl wie die VSCO-Dateien, "
      f"Korrelation über die ganze Datei {min(e['korrelation_ganze_datei'] for e in kl)} bis {max(e['korrelation_ganze_datei'] for e in kl)}, "
      f"16 statt 24 bit, um {min(e['pegel_db_gegen_quelle'] for e in kl)} bis {max(e['pegel_db_gegen_quelle'] for e in kl)} dB verstärkt | ja (bearbeitete Kopie) |")
    a('')
    a('## 4. Die geprüften DS-Dateien im Einzelnen\n')
    grp = collections.defaultdict(list)
    for rel, e in pruefung.items():
        grp[os.path.dirname(rel).split('/')[-1]].append((os.path.basename(rel), e))
    a('| Gruppe (DS-Ordner) | Quelle | geprüft | belegt | nicht belegt |')
    a('|---|---|---|---|---|')
    for g, v in sorted(grp.items()):
        if 'celesta' in g:
            continue
        ok = [n for n, e in v if e['urteil'] == 'deckungsgleich' or (e.get('gleiche_abtastzahl') and e.get('korrelation_ganze_datei', 0) >= 0.95)]
        nein = [(n, e) for n, e in v if n not in ok]
        a(f"| {g} | {v[0][1].get('quelle', '–')} | {len(v)} | {len(ok)} | "
          + ('–' if not nein else '; '.join(f"`{n}` ({e.get('korrelation')}" + (f", umgerechnet um {e['cent']} Cent {e['korrelation_umgerechnet']}" if e.get('cent') else '') + ')' for n, e in nein)) + ' |')
    a(f"| celesta Samples | Freesound, stamperadam, Paket 6166 (CC0) | {len(celesta)} | {sum(1 for c in celesta.values() if c['korrelation'] >= 0.98)} | – |")
    a('')
    a('Die Bassklarinette aus Sonatina ist in der Quelle bis zu 23 Cent zu tief; Virtual Playing Orchestra hat sie nachgestimmt '
      '(darum korrelieren die DS-Dateien erst nach dem Umrechnen). Der Sampler misst die Tonhöhe jeder Originaldatei und gleicht sie aus.\n')
    a('## 5. Was offen bleibt\n')
    a('- Lizenzen unverändert: VSCO 2 CE und die Celesta sind CC0, Sonatina ist CC Sampling Plus 1.0 (Nennung nötig; die Bassklarinette in '
      '`zuckerfee-orchester-1-16.mp3` kommt jetzt unverändert aus dem Repository `peastman/sso`), VocalSet ist CC BY 4.0.')
    a('- `audio/stuecke/zeiten.json` und `audio/spiel/` bleiben unverändert und liegen deshalb nicht bei. Die fünf Dateien des Projekts '
      'ersetzen die gleichnamigen; danach `npm run paket` (Strang offline), weil sich die Dateien ändern.')
    a('- Satz für `docs/medien.md`: „Seit dem 16.12.2026 nehmen Flöten, Bratschen und Bassklarinette ihre Samples unmittelbar aus den '
      'Quellen (VSCO 2 CE, CC0; Sonatina Symphonic Orchestra, CC Sampling Plus 1.0, unveränderte Dateien aus github.com/peastman/sso) '
      'statt aus der Sammlung DS Orchestra Complete, deren bearbeitete Kopien sich am Inhalt nicht zweifelsfrei zuordnen ließen; neu '
      'gerendert sind `rohrfloeten-orchester-1-18`, `rohrfloeten-floeten-3-18`, `ouverture-orchester-1-32`, `ouverture-streicher-1-32` '
      'und `zuckerfee-orchester-1-16`.“')
    a('- Nur in der Klangwerkstatt, nicht im Projekt, liegen weitere Fassungen (Arabischer Tanz, Chinesischer Tanz, Trepak außer '
      '`orchester`, Celesta- und Chor-Fassungen). Sie sind hier nicht geprüft; vor einer Lieferung `klang/lizenz.py <name der Fassung>` '
      'laufen lassen. Mit der neuen Definition nehmen Flöte 1 bis 3, Bratschen, Celli (Spiccato) und Bassklarinette künftig immer die Originaldateien.')
    a('- Die Klangfarbe ist nicht gehört: Die Originaldateien sind dieselben Aufnahmen ohne die Bearbeitung von Virtual Playing Orchestra '
      '(andere Schleifenpunkte, keine Nachstimmung); bitte die neuen Dateien gegen die alten anhören.')
    a('')
    return '\n'.join(r)


if __name__ == '__main__':
    main()
