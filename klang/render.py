"""Renderer der Klangwerkstatt: Notentext + Profil -> WAV (24 bit, Stereo) und MP3 (Mono, 96 kbit/s, −18 LUFS).

Aufruf:
  python3 -I klang/render.py <stueck> <profil> [von_takt bis_takt] [--tempo N] [--mp3] [--ohne-index]
  Beispiele: python3 -I klang/render.py marsch orchester 1 16 --mp3
             python3 -I klang/render.py arabisch orchester --mp3          (ganzes Stück)
Ausgabe: audio/stuecke/<id>/<id>-<profil>[-<von>-<bis>].wav/.mp3, Katalog audio/stuecke/index.json.
--tempo N: Tempo in der Einheit des Notentexts (z. B. Achtel je Minute beim Arabischen Tanz).
Zum Prüfen (pruefe.py): --nur-rollen melodie,bass  --nur-stimmen A,B  --trocken  --roh  --ziel <datei.wav>
"""
import os, sys, json, math, time
import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import sampler as S
import instrumente as I
import notentext as NT
import fassungen as F

import pfade as PF
WURZEL = PF.ARBEIT                                   # Rohdateien: klang/config.json „arbeit“ (Vorgabe klang/arbeit/)
AUDIO = os.path.join(WURZEL, 'audio', 'stuecke')
ROLLE_PEGEL = {'melodie': 2.0, 'gegenstimme': -3.0, 'begleitung': -8.0, 'bass': -5.0, 'schlag': -6.0}
BUSSE = ('holz', 'streicher', 'schlag', 'blech')


def _huelle(au, e, V):
    for r in au.get('huellen', []):
        if 'min_laenge_takte' in r and not (e['dauer'] >= r['min_laenge_takte'] * V * r['toleranz']):
            continue
        if 'ab_takt' in r and not (e['takt'] >= r['ab_takt']):
            continue
        if 'takt' in r and e['takt'] != r['takt']:
            continue
        if 'instrument' in r and e['inst'] != r['instrument']:
            continue
        if 'laenge_ueber' in r and not (e['dauer'] > r['laenge_ueber']):
            continue
        return tuple(r['db'])
    return None


def ereignisse_fassung(st, pr, von=None, bis=None):
    ev = NT.ereignisse(st)
    if von or bis:
        ev = [e for e in ev if (von or 1) <= e['takt'] <= (bis or 9999)]
        # Ausschnitt: Töne an der Schlussgrenze des letzten Taktes enden lassen (sauber an Taktgrenzen)
        if bis and bis < st['letzter_takt']:
            ende = bis * st['viertel_je_takt']
            for e in ev:
                if e['beginn'] + e['dauer'] > ende + 1e-9:
                    e['dauer'] = round(ende - e['beginn'], 5)
    return F.anwenden(st, pr, ev)


def rendern(st, pr, von=None, bis=None, tempo=None, nur_rollen=None, nur_stimmen=None, trocken=False, roh=False,
            begl_db=0.0, ev=None, protokoll=None, vorlauf=None, nur_zeiten=False, nur_hoeren=None):
    """Mischung als Stereo-Array (float64). begl_db: zusätzlicher Pegel aller Nicht-Melodie-Stimmen (Abgleich).
    protokoll (Liste): je gespieltem Ton Einsatz und Dauer in Sekunden ab Dateibeginn (für zeiten.py);
    nur_zeiten: nur das Protokoll erzeugen, nichts klingen lassen (gleiche Zufallsfolge wie beim Rendern)."""
    au = st.get('auffuehrung', {})
    V = st['viertel_je_takt']
    if ev is None:
        ev, _ = ereignisse_fassung(st, pr, von, bis)
    Z = NT.Zeit(dict(st, auffuehrung={}) if pr.get('mechanisch') else st, tempo, pr.get('tempo_faktor', 1.0))   # Walze: ohne Agogik
    t0 = startpunkt(st, pr, ev, von)
    if vorlauf is None:
        vorlauf = au.get('vorlauf_s', pr.get('vorlauf_s', VORLAUF))
    ende_v = max(e['beginn'] + e['dauer'] for e in ev)
    gesamt = Z.sek(ende_v) - Z.sek(t0)
    busse = {b: np.zeros((int((vorlauf + gesamt + 4.5) * S.SR), 2)) for b in BUSSE}
    mensch = S.Mensch(au.get('seed', 1892))
    instr = {}
    # Legato: je Stimme folgende Note
    nach_stimme = {}
    for e in ev:
        nach_stimme.setdefault(e['stimme'], []).append(e)
    weiter = {}
    for stm, l in nach_stimme.items():
        l.sort(key=lambda e: e['beginn'])
        for a, b in zip(l, l[1:]):
            if abs(a['beginn'] + a['dauer'] - b['beginn']) < 1e-6:
                weiter[id(a)] = True
                weiter[id(b)] = weiter.get(id(b), False)
    vorher_legato = set()
    for stm, l in nach_stimme.items():
        for a, b in zip(l, l[1:]):
            if abs(a['beginn'] + a['dauer'] - b['beginn']) < 1e-6 and a['art'] in ('leg', '') and b['dauer'] >= 0.5:
                vorher_legato.add(id(b))
            elif b.get('gebunden') and a['art'] == 'leg' and b['dauer'] >= 0.25 \
                    and abs(a['beginn'] + a['dauer'] - b['beginn']) < 0.05:
                vorher_legato.add(id(b))                     # Bogen der Partitur: weicher Ansatz auch bei Achteln
    pegel = au.get('pegel', {})
    feste = au.get('feste_pegel', False)
    spic = set(au.get('spiccato_stimmen', []))
    phrasen = au.get('phrasierung') and sorted(set(st.get('phrasen', [])) | {(von or st['erster_takt']) * 0 + t0})
    zuf = np.random.default_rng(7)
    vorige = {}
    for e in ev:
        if nur_rollen and e['rolle'] not in nur_rollen:
            continue
        if nur_stimmen and e['stimme'] not in nur_stimmen:
            continue
        if e['inst'] not in instr:
            instr[e['inst']] = I.neu(e['inst'])
        inst = instr[e['inst']]
        schnell = e['dauer'] < 0.2
        mech = pr.get('mechanisch')                             # Drehorgel: Stiftwalze, keine Humanisierung der Zeit
        start = vorlauf + Z.sek(e['beginn']) - Z.sek(t0) + (0.0 if mech else mensch.zeit(0.003 if schnell else 0.006)) \
            + e.get('verzoegerung', 0.0)
        dauer = Z.sek(e['beginn'] + e['dauer']) - Z.sek(e['beginn'])
        if e['art'] == 'stacc':
            dauer *= 0.45
        elif e['art'] == 'spic':
            dauer *= 0.75
        elif id(e) in weiter and weiter[id(e)]:
            dauer = dauer + 0.02
        elif e['art'] in ('leg',):
            dauer = dauer * (1.04 if pr.get('mechanisch') else mensch.laenge()) + min(0.03, 0.12 * dauer)
        elif e.get('tenuto'):
            dauer *= 0.98
        else:
            dauer *= 0.92
        if e.get('bogen_ende') and e['art'] != 'stacc':
            dauer *= 0.9                                     # Bogenende leicht absetzen
        if e.get('atem_s'):
            dauer = max(0.08, dauer - e['atem_s'])
        dyn = e['dyn']
        if phrasen and e['rolle'] != 'schlag':
            # Phrasierung: Bogen über die Phrase (Mitte lauter, Ende zurücknehmen)
            a_ = max([p for p in phrasen if p <= e['beginn'] + 1e-6] or [t0])
            b_ = min([p for p in phrasen if p > e['beginn'] + 1e-6] or [a_ + 4 * V])
            x_ = (e['beginn'] - a_) / max(1e-6, b_ - a_)
            dyn = int(np.clip(dyn + 9 * np.sin(math.pi * x_) - 4, 1, 127))
        vel = mensch.vel(dyn + (8 if (e['art'] == 'akz' or e.get('akzent')) else 0)) if not pr.get('mechanisch') else \
            int(np.clip(pr['mechanisch'].get('anschlag', 80), 1, 127))   # Drehorgel: kaum Dynamik
        if 'pegel_rolle' in e:                                   # Profil mit eigener Rollenmischung
            g = e['pegel_rolle']
        elif feste:
            g = pegel.get(e['stimme'], 0.0)
        else:
            g = pegel.get(e['stimme'], ROLLE_PEGEL[e['rolle']])
        for r in au.get('pegel_regeln', []):
            if e['stimme'] in r['stimmen'] and r['von'] <= e['takt'] <= r['bis']:
                g += r['stimmen'][e['stimme']]
        if e['rolle'] != 'melodie':
            g += begl_db
        g += e.get('gabel_db', 0.0)
        huelle = _huelle(au, e, V)
        wahl = 'stacc' if (e['stimme'] in spic or e['art'] == 'spic') else None
        tonh = e['midi']
        if phrasen and inst.bus == 'streicher':
            tonh = tonh + zuf.normal(0, 0.02)                   # Intonation ±2 Cent je Note
        if protokoll is not None:
            weich_ = (id(e) in vorher_legato and inst.bus != 'schlag') or bool(pr.get('weich'))
            ein_s = min(0.03 if (weich_ and dauer > 0.3) else inst.einblenden, max(0.004, 0.12 * dauer))  # wie S.spiele
            protokoll.append({'ein_s': ein_s, 'stimme': e['stimme'], 'rolle': e['rolle'], 'midi': int(round(e['midi'])), 'midi_f': float(e['midi']), 'beginn_v': e['beginn'],
                              'takt': e['takt'], 't': max(0.0, start) + pr.get('kurbel', {}).get('verzoegerung_s', 0.0),
                              'd': dauer, 'glanz': bool(e.get('glanz')), 'hand': e.get('hand'), 'inst': e['inst']})
        if nur_zeiten or (nur_hoeren is not None and not nur_hoeren(e)):
            continue                                            # nur_hoeren: Einzelstimme bei gleicher Zufallsfolge
        S.spiele(inst, tonh, vel, max(0.0, start), dauer, busse[inst.bus], art=e['art'], wahl=wahl,
                 rel_max=0.07 if weiter.get(id(e)) else None,
                 weich=(id(e) in vorher_legato and inst.bus != 'schlag') or bool(pr.get('weich')), huelle=huelle,
                 gain_extra_db=g, gleiten_von=vorige.get(e['stimme']) if id(e) in vorher_legato or weiter.get(id(e)) is not None else None)
        vorige[e['stimme']] = e['midi']
        if e.get('atem_s') and pr.get('atem', {}).get('rauschen_db') is not None:
            ende_s = max(0.0, start) + dauer + 0.03
            S.atem(busse['holz'], ende_s, min(0.3, e['atem_s'] + 0.08),
                   10 ** ((pr['atem']['rauschen_db'] + g) / 20) * (vel / 127.0) ** 1.4 * 0.1, seed=int(e['beginn'] * 100))
    if nur_zeiten:
        # Zeit eines Viertelwerts q ab Dateibeginn (vor dem ersten Ton auch negativ: Taktstrich vor einem Auftakt)
        kv = pr.get('kurbel', {}).get('verzoegerung_s', 0.0)
        return (lambda q: vorlauf + Z.sek(q) - Z.sek(t0) + kv), instr
    filt = dict(au.get('filter', {}))
    filt.update(pr.get('filter', {}))
    for bus, name in filt.items():
        if bus == 'alle':
            continue
        if np.abs(busse[bus]).max() > 0:
            busse[bus] = S.eq(busse[bus], S.FILTER[name])
    trocken_mix = busse['holz'] + busse['streicher'] + busse['schlag'] + busse['blech']
    if 'alle' in filt:
        trocken_mix = S.eq(trocken_mix, S.FILTER[filt['alle']])
    h = au['hall'] if (pr.get('hall_aus_notentext') and 'hall' in au) else pr['hall']
    if trocken or os.environ.get('TROCKEN'):
        mix = trocken_mix
    else:
        ir = S.raum_bild(rt60=h['rt60']) if h.get('art') == 'bild' else S.raum_ir(rt60=h['rt60'])
        nass = S.falte(trocken_mix, ir)[:len(trocken_mix)]
        mix = trocken_mix * h['trocken'] + nass * h['nass']
    if pr.get('kurbel'):
        mix = S.kurbel(mix, **pr['kurbel'])
    spitze = np.abs(mix).max()
    if spitze <= 0:
        return mix[:int(S.SR)], instr
    laut = np.where(np.abs(mix).max(axis=1) > spitze * 10 ** (-66 / 20))[0]
    mix = mix[:min(len(mix), laut[-1] + int(0.3 * S.SR))]
    if not roh:
        mix *= 10 ** (-3 / 20) / spitze
    S.cache_speichern()
    return mix, instr


VORLAUF = 0.012


def startpunkt(st, pr, ev, von):
    """Regel: jede Fassung beginnt mit einem hörbaren Ton. Start = erster Einsatz im Ausschnitt (Taktanfang oder Auftakt),
    nie eine Pause davor; Fassungen ohne Begleitung (Summen) beginnen mit dem ersten Melodieton."""
    t0 = ((von or 1) - 1) * st['viertel_je_takt']
    return max(t0, min(e['beginn'] for e in ev))


def rms_db(x, a=0, b=None):
    s = x[a:b]
    return 10 * np.log10(np.mean(s ** 2) + 1e-20)


def balance(st, pr, von, bis, tempo, ev):
    """Melodie gegen Begleitung (RMS über die Zeit, in der beide klingen), trocken gerendert. Rückgabe dB."""
    m, _ = rendern(st, pr, von, bis, tempo, nur_rollen={'melodie'}, trocken=True, roh=True, ev=ev)
    b, _ = rendern(st, pr, von, bis, tempo, nur_rollen=set(NT.ROLLEN) - {'melodie'}, trocken=True, roh=True, ev=ev)
    n = min(len(m), len(b))
    if n == 0 or np.abs(b).max() == 0:
        return None
    m, b = m[:n], b[:n]
    fen = int(0.4 * S.SR)
    em = np.array([np.mean(m[i:i + fen] ** 2) for i in range(0, n - fen, fen)])
    eb = np.array([np.mean(b[i:i + fen] ** 2) for i in range(0, n - fen, fen)])
    beide = (em > em.max() * 1e-3) & (eb > eb.max() * 1e-3)
    if beide.sum() == 0:
        return None
    return 10 * np.log10(em[beide].mean() / eb[beide].mean())


def dateiname(st, pr, von, bis):
    base = f"{st['id']}-{pr['id']}"
    von = von or st['erster_takt']
    bis = bis or st['letzter_takt']
    if not st.get('vollstaendig') or not (von == st['erster_takt'] and bis == st['letzter_takt']):
        base += f'-{von}-{bis}'
    return base


def quellen(instr):
    """Benutzte Sample-Gruppen, Lizenzen und Nennungen."""
    q, c = {}, []
    for name, inst in sorted(instr.items()):
        if not inst.benutzt:
            continue
        g, liz, nennung, text = I.lizenz(name)
        q[name] = {'dateien': text, 'lizenz': liz, 'quelle': nennung.split(',')[0],
                   'belegt': g in ('vsco', 'sso', 'sso-direkt', 'stamperadam', 'vocalset', 'vcsl')}
        if nennung not in c:
            c.append(nennung)
    return q, c


def index_eintrag(st, pr, von, bis, wav, mp3, info, instr, tempo, bal):
    q, c = quellen(instr)
    dauer = None
    if mp3 and os.path.exists(mp3):
        import subprocess
        dauer = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3],
                                     capture_output=True, text=True).stdout)
    unsich = NT.unsicher_in(st, von or st['erster_takt'], bis or st['letzter_takt'])
    t = st['tempo']
    return {
        'profil': pr['id'], 'name': pr['name'],
        'datei': os.path.relpath(mp3, AUDIO) if mp3 else None,
        'master_wav': os.path.relpath(wav, AUDIO),
        'dauer_s': round(dauer, 2) if dauer else None,
        'groesse_mp3': os.path.getsize(mp3) if mp3 and os.path.exists(mp3) else None,
        'takte': [von or st['erster_takt'], bis or st['letzter_takt']],
        'tempo': {'einheit': t['einheit'], 'wert': round((tempo or t.get('render', t['wert'])) * pr.get('tempo_faktor', 1.0), 1)},
        'melodie_oktave_gegen_partitur': info.get('melodie_verschiebung', 0),
        'melodie_ueber_begleitung_db': None if bal is None else round(bal, 1),
        'unsichere_takte': [[u['von'], u['bis']] for u in unsich],
        'noten': f"klang/stuecke/{st['id']}.json",
        'quellen': q, 'credits': c,
        'erzeugt': time.strftime('%Y-%m-%d'),
    }


def index_aktualisieren(st, eintrag):
    p = os.path.join(AUDIO, 'index.json')
    idx = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'format': 1, 'stuecke': {}}
    s = idx['stuecke'].setdefault(st['id'], {})
    s.update({'titel': st['titel'], 'komponist': st['komponist'], 'werk': st['werk'],
              'quelle_noten': st['quelle'], 'noten': f"klang/stuecke/{st['id']}.json"})
    for k, n in (('musicxml', f"{st['id']}.musicxml"), ('musicxml_melodie', f"{st['id']}-melodie.musicxml")):
        if os.path.exists(os.path.join(HIER, 'noten', n)):
            s[k] = f'klang/noten/{n}'
    fs = [f for f in s.get('fassungen', []) if not (f['profil'] == eintrag['profil'] and f['takte'] == eintrag['takte'])]
    fs.append(eintrag)
    fs.sort(key=lambda f: (f['takte'][0], f['takte'][1], f['profil']))
    s['fassungen'] = fs
    alle = []
    for sid, sx in idx['stuecke'].items():
        for f in sx['fassungen']:
            for c in f['credits']:
                if c not in alle:
                    alle.append(c)
    idx['credits'] = alle
    os.makedirs(AUDIO, exist_ok=True)
    json.dump(idx, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


def fassung_beginn(st, pr, von, bis):
    """Erster Takt der Fassung und ihre Ereignisse (Summen: kein stummer Takt vorn; „beginn: melodie“: Melodietakt)."""
    ev, info = ereignisse_fassung(st, pr, von, bis)
    erster = min(e['takt'] for e in ev)
    if pr.get('beginn') == 'melodie':
        roh_ev = NT.ereignisse(st)
        mt = min(e['takt'] for e in roh_ev if e['rolle'] == 'melodie' and (von or 1) <= e['takt'] <= (bis or 9999))
        erster = max(erster, mt)
    if von and erster > von:
        von = erster
        ev, info = ereignisse_fassung(st, pr, von, bis)
    return von, ev, info


def main(a):
    pos = [x for x in a if not x.startswith('--')]
    def opt(k, typ=str):
        return typ(a[a.index(k) + 1]) if k in a else None
    for k in ('--tempo', '--ziel', '--nur-rollen', '--nur-stimmen'):
        if k in a:
            pos.remove(a[a.index(k) + 1])
    sid, prof = pos[0], pos[1]
    von = int(pos[2]) if len(pos) > 3 else None
    bis = int(pos[3]) if len(pos) > 3 else None
    st = NT.lade(sid)
    fehler = NT.pruefe(st)
    if fehler:
        sys.exit('Notentext ungültig: ' + '; '.join(fehler[:5]))
    pr = F.lade(prof)
    tempo = opt('--tempo', float)
    nur_r = set(opt('--nur-rollen').split(',')) if opt('--nur-rollen') else None
    nur_s = set(opt('--nur-stimmen').split(',')) if opt('--nur-stimmen') else None
    von, ev, info = fassung_beginn(st, pr, von, bis)
    bal = None
    begl = 0.0
    ziel_bal = pr.get('balance_db')
    fest = pr['id'] == 'orchester' and st.get('auffuehrung', {}).get('feste_pegel')
    if ziel_bal is not None and not fest and not (nur_r or nur_s):
        bal = balance(st, pr, von, bis, tempo, ev)
        if bal is not None:
            begl = float(np.clip(bal - ziel_bal, -12, 12))
            print(f'Abgleich: Melodie {bal:.1f} dB über Begleitung, Begleitung {begl:+.1f} dB -> Ziel {ziel_bal} dB')
            bal = bal - begl
    mix, instr = rendern(st, pr, von, bis, tempo, nur_r, nur_s, '--trocken' in a, '--roh' in a, begl_db=begl, ev=ev)
    name = dateiname(st, pr, von, bis)
    wav = opt('--ziel') or os.path.join(AUDIO, st['id'], name + '.wav')
    S.schreibe_wav(mix, wav)
    mp3 = None
    if '--mp3' in a:
        mp3 = wav[:-4] + '.mp3'
        S.schreibe_mp3(wav, mp3)
    print(f'geschrieben: {wav}  {len(mix) / S.SR:.2f} s' + (f'  + {os.path.basename(mp3)}' if mp3 else ''))
    if not opt('--ziel') and '--ohne-index' not in a and not (nur_r or nur_s):
        index_aktualisieren(st, index_eintrag(st, pr, von, bis, wav, mp3, info, instr, tempo, bal))
    log = os.path.join(HIER, 'berichte', name + '-dateiwahl.txt')
    if not opt('--ziel'):
        os.makedirs(os.path.dirname(log), exist_ok=True)
        with open(log, 'w', encoding='utf-8') as f:
            for n, inst in sorted(instr.items()):
                for (herk, root), toene in sorted(inst.benutzt.items(), key=lambda kv: kv[0][1]):
                    f.write(f'{n:18s} Grundton {root:7.2f}  Töne {sorted(toene)}  {herk}\n')
    return wav, mp3


if __name__ == '__main__':
    main(sys.argv[1:])
