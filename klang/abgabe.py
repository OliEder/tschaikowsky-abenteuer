"""Abgabe-Ordner für Akt 3: Dateien mit genau den Pfaden, die sie im Projekt haben sollen.

Aufruf: python3 -I klang/abgabe.py
Schreibt nach <Klangwerkstatt>/abgabe-akt3/ (ersetzt nur die eigenen Teile audio/, noten/, noten.md, medien-ergaenzung.md;
andere Dateien im Ordner, etwa noten-schneeflocken.md, bleiben stehen):
  audio/stuecke/<id>/…mp3      aktuelle Fassungen von chinesisch, trepak, arabisch, spanisch, schneeflocken
  audio/stuecke/zeiten.json    zusammengeführt: Einträge des Projekts (Strang medien) unverändert, neue ergänzt
  audio/spiel/<instrument>/…   harfe, celesta, piccolo, klarinette, oboe, fagott, trompete, horn, violine-pizzicato,
                               violine-kurz, kleine-trommel, becken, pauke, detektiv
  audio/spiel/index.json       zusammengeführt: Instrumente des Projekts unverändert, neue ohne „spaeter/“ im Pfad
  noten/ereignisse-<id>.json   Melodie des ganzen Ausschnitts mit Pausen (maschinenlesbar, ohne Zeiten)
  medien-ergaenzung.md, noten.md
Das Repository wird nur gelesen.
"""
import os, sys, re, json, shutil, subprocess
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
os.environ.setdefault('KLANG_LEISE', '1')
import notentext as NT
import ereignisse as E
import lagen as L

import pfade as PF
WURZEL = PF.ARBEIT
ZIEL = os.path.join(WURZEL, 'abgabe-akt3')
PROJEKT = PF.PROJEKT                                  # das Projekt (audio/stuecke, audio/spiel liegen dort)
STUECKE = ('chinesisch', 'trepak', 'arabisch', 'spanisch')
FASSUNGEN = {'arabisch': ('klavier', 'orchester', 'summen', 'klarinette'), 'chinesisch': ('floete', 'klavier', 'orchester', 'summen')}   # nur diese Ausschnitte (ohne celesta, spieluhr, summen-chor, ganzes Stück)
INSTRUMENTE = ('harfe', 'celesta')
NEU = ('chinesisch/chinesisch-floete-2-16.mp3', 'arabisch/arabisch-klarinette-5-32.mp3', 'spanisch/spanisch-hafen-5-28.mp3')   # Nachbesserung 16.12. abends: nur diese Dateien liefern
OBSOLET = ('chinesisch/chinesisch-floete-pizzicato-1-16.mp3', 'spanisch/spanisch-hafen-1-28.mp3')                         # im Projekt zu löschen
OHNE = ('hinweis', 'kodierversatz_s')                     # stehen in den Einträgen des Projekts nicht (dort im Kopf)
LILY = {4.0: '1', 3.0: '2.', 2.0: '2', 1.5: '4.', 1.0: '4', 0.75: '8.', 0.5: '8', 0.375: '16.', 0.25: '16', 0.125: '32'}
DETEKTIV = False                                          # Rätsel „Klangfarben-Detektiv“ (noch nicht erzeugt)
FAMILIE = {'harfe': 'Streicher (Zupfinstrument)', 'celesta': 'Tasteninstrumente'}


def lade(p):
    return json.load(open(p, encoding='utf-8'))


def kopiere(quelle, ziel):
    os.makedirs(os.path.dirname(ziel), exist_ok=True)
    shutil.copyfile(quelle, ziel)


def stuecke(idx):
    """MP3 kopieren; Rückgabe: Liste (stück, fassung)."""
    out = []
    for sid in STUECKE:
        for f in idx['stuecke'][sid]['fassungen']:
            if not f.get('datei') or not re.search(r'-\d+-\d+\.mp3$', f['datei']):
                continue
            if sid in FASSUNGEN and f['profil'] not in FASSUNGEN[sid]:
                continue
            if f['datei'] in NEU:
                kopiere(os.path.join(WURZEL, 'audio', 'stuecke', f['datei']), os.path.join(ZIEL, 'audio', 'stuecke', f['datei']))
            out.append((sid, f))
    return out


def zeiten(fassungen):
    proj = lade(os.path.join(PROJEKT, 'audio', 'stuecke', 'zeiten.json'))
    lokal = lade(os.path.join(WURZEL, 'audio', 'stuecke', 'zeiten.json'))
    out = {'format': proj['format'], 'hinweis': proj['hinweis'],
           'hinweis_akt3': 'Neu ab Akt 3 (nur in den ergänzten Einträgen): ereignisse = Melodie des ganzen Ausschnitts als Töne und Pausen '
                           '(art, takt, zz = Zählzeit in Vierteln ab Taktanfang, wert = Notenwert in Vierteln, notenwert als Wort oder '
                           'teile bei zusammengesetzten Werten, ntole, gebunden = Fortsetzung eines Tons über den Taktstrich, t = Sekunden; '
                           'bei Tönen der hörbare Einsatz, bei Pausen und angebundenen Tönen die Zeit ihrer Zählzeit; stumm = der Ton '
                           'klingt in dieser Fassung nicht). mittippen = betonte Zählzeiten mit Zeit und Gewicht. spuren = weitere '
                           'Stimmen zum Mittippen (Chinesischer Tanz: fagotte mit schlag 1 = auf dem Schlag, 2 = dazwischen; kontrabass). '
                           'Erzeugt von klang/ereignisse.py der Klangwerkstatt.',
           'dateien': {k: v for k, v in proj['dateien'].items() if k not in OBSOLET}}
    for sid, f in fassungen:
        e = {k: v for k, v in lokal[f['datei']].items() if k not in OHNE}
        if f['profil'] in ('floete', 'klarinette', 'hafen'):
            e.pop('spuren', None)                              # Solofassung: keine weiteren Stimmen zum Mitklopfen
        if f['datei'] in NEU:
            out['dateien'][f['datei']] = e
    assert all(out['dateien'][k] == v for k, v in proj['dateien'].items() if k not in OBSOLET and k not in NEU)
    p = os.path.join(ZIEL, 'audio', 'stuecke', 'zeiten.json')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return out, proj


def spiel():
    proj = lade(os.path.join(PROJEKT, 'audio', 'spiel', 'index.json'))
    lokal = lade(os.path.join(WURZEL, 'audio', 'spiel', 'index.json'))
    out = {'format': proj['format'], 'hinweis': proj['hinweis'], 'instrumente': dict(proj['instrumente'])}
    n = 0
    for k in INSTRUMENTE:
        assert k not in proj['instrumente'], k
        e = json.loads(json.dumps(lokal['instrumente'][k]))
        for name, t in e['toene'].items():
            quelle = os.path.join(WURZEL, 'audio', 'spiel', t['datei'])
            t['datei'] = t['datei'].replace('spaeter/', '', 1)
            kopiere(quelle, os.path.join(ZIEL, 'audio', 'spiel', t['datei']))
            n += 1
        out['instrumente'][k] = e
    if 'detektiv' in lokal and DETEKTIV:
        d = json.loads(json.dumps(lokal['detektiv']))
        for f in d['folgen'].values():
            for t in f['dateien'].values():
                kopiere(os.path.join(WURZEL, 'audio', 'spiel', t['datei']), os.path.join(ZIEL, 'audio', 'spiel', t['datei']))
                n += 1
        out['detektiv'] = d
    assert all(out['instrumente'][k] == v for k, v in proj['instrumente'].items())
    json.dump(out, open(os.path.join(ZIEL, 'audio', 'spiel', 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return out, n


# ---------------------------------------------------------------- Texte
def js_noten(noten):
    return '[' + ','.join(f"['{t}',{d:g}]" for t, d in noten) + ']'


def js_takte(takte):
    return '[' + ','.join('[' + ','.join(f"['{t}',{d:g}]" for t, d in takt) + ']' for takt in takte) + ']'


def lily(ev):
    """Ereignisse eines Takts als kurze Textzeile: ton:dauer (Dauer wie in LilyPond: 4 = Viertel, 8. = punktierte Achtel),
    p = Pause, ~ = an den nächsten Ton gebunden, 8*2/3 = Triolenachtel."""
    out = []
    for i, e in enumerate(ev):
        name = e['ton'] if e['art'] == 'ton' else 'p'
        if e['wert'] in LILY or round(e['wert'], 3) in LILY:
            d = [LILY[round(e['wert'], 3)]]
        elif e.get('ntole'):
            n, sp = e['ntole']['n'], e['ntole']['spanne']
            basis = {0.5: {3: '16', 5: '32', 6: '32', 7: '32', 9: '64'}, 1.0: {3: '8', 5: '16', 6: '16', 7: '16', 9: '32'},
                     2.0: {3: '4', 5: '8', 6: '8', 7: '8', 9: '16'}}[sp][n]
            zaehler = {3: 2, 5: 4, 6: 4, 7: 4, 9: 8}[n]
            d = [f'{basis}*{zaehler}/{n}']
        else:
            d = [LILY.get(round(x, 3), f'{x:g}v') for x in e.get('teile', [e['wert']])]
        out.append('~'.join(f'{name}:{x}' for x in d) + ('~' if e.get('bindet') else ''))
    return ' '.join(out)


def takte_text(ev):
    for i, e in enumerate(ev):                               # „bindet“: der nächste Eintrag setzt diesen Ton fort
        e['bindet'] = bool(i + 1 < len(ev) and ev[i + 1].get('gebunden'))
    z, t = [], None
    for takt in sorted({e['takt'] for e in ev}):
        im = [e for e in ev if e['takt'] == takt]
        if all(e['art'] == 'pause' for e in im):
            z.append(f'T {takt}: Pause')
        else:
            z.append(f'T {takt}: ' + lily(im))
    return z


def noten_md(idx, lag):
    r = []
    a = r.append
    a('# Noten für Akt 3 (Klangwerkstatt, 16.12.2026)\n')
    a('Für den Strang `kern`: fertige Einträge für `KATALOG.melodien` in `raeume.js` (Chinesischer, Arabischer, Spanischer Tanz, Trepak), '
      'dazu die Melodie jedes Ausschnitts mit Pausen und die Lagen je Instrument. Alle Töne klingend, a′ = 440 Hz, Schreibweise wie im '
      'Katalog (`c5` = c″, Kreuz `#`, Be `b`).\n')
    a('## 1. Einträge für `KATALOG.melodien`\n')
    a('Format wie die Einträge von Marsch, Walzer und Zuckerfee: `noten` = `[Ton, Dauer in Achteln]` (Einheit des Notenbilds; bei Sechzehntel-Melodien in '
      'doppelten Notenwerten notiert, damit die kleinste Einheit eine Achtel ist), `takt`, `klang` mit den Takten je Fassung. **Keine Pausen**: '
      'Eine Pause ist der Note davor zugeschlagen, ein Haltebogen zusammengefasst. Höchstens 16 Noten, Töne c4 bis c6. Alle Töne klingend, '
      'a′ = 440 Hz, Schreibweise wie im Katalog (`c5` = c″, Kreuz `#`, Be `b`). **Zum Mittippen:** Note *i* des Eintrags gehört zum Eintrag '
      '`melodie[i]` jeder Datei in `audio/stuecke/zeiten.json` (die Melodie dort beginnt mit denselben Noten und ist mindestens so lang; '
      'bei Spanischem Tanz und Trepak ist der Eintrag der Anfang einer längeren Melodie).\n')
    sp = NT.lade('spanisch')['katalog']
    ar = E.KATALOG_ZUSATZ['arabisch']
    ch = NT.lade('chinesisch')['katalog']
    tr = NT.lade('trepak')['katalog']
    ch_noten = [[(t.replace('6', '5') if i < 6 else t), d] for i, (t, d) in enumerate(ch['noten'])]   # erste sechs Töne eine Oktave tiefer (bb6..f6 -> bb5..f5)
    sp_noten = sp['noten'][:13]                       # Takte 5–8 des Klavierauszugs (vier Takte 3/4)
    tr_noten = tr['noten'][:9]                        # Takte 1–2 (2/2 in doppelten Notenwerten)
    a('```js\n'
      "/* Spanischer Tanz (Schokolade): Thema, Klavierauszug Tanejew S. 112, Takte 5–8 (die ersten vier Takte des achttaktigen Themas; das Thema hat 27 Töne,\n"
      "   `melodie` in zeiten.json zählt alle), 3/4, Es-Dur. In `klavier` setzt das Thema erst in Takt 5 ein (Melodie in zeiten.json ab t ≈ 4,5 s), in `hafen` beginnt die Datei mit dem Thema;\n"
      "   hafen = Gitarre solo (Strumstick, eine Oktave tiefer, sparsame Bässe), Datei beginnt mit dem Thema (Takte 5–28); klavier für den Ballettsaal (Takte 1–28, vier Takte Vorspiel).\n"
      "   Kein Summen (nicht bestellt). Aufnahme der Hörprobe: nur die Fassungen hafen und klavier. */\n"
      "spanisch:gehoert({name:'Spanischer Tanz',fundort:'vom Hafen',gehoertAls:'hafen',ohneBlatt:true,\n"
      " klang:{hafen:'audio/stuecke/spanisch/spanisch-hafen-5-28.mp3',klavier:'audio/stuecke/spanisch/spanisch-klavier-1-28.mp3'},takt:'3/4',\n"
      f" noten:{js_noten(sp_noten)},aehnlich:[]}}),\n"
      "/* Arabischer Tanz: Violinen I, Takte 14–21 der Suite op. 71a, g-Moll, in doppelten Notenwerten (3/4 statt 3/8); die Verzierung in Takt 19 ist ein a4,\n"
      "   das g4 ist über die Takte 19–21 gebunden, die Schlusspause dem g4 zugeschlagen. 14 Töne. */\n"
      "arabisch:gehoert({name:'Arabischer Tanz',fundort:'aus dem Kaffeehaus',gehoertAls:'klarinette',summen:'stuecke/arabisch/arabisch-summen-5-32',\n"
      " klang:klang('arabisch',{klavier:'5-32',orchester:'5-32',summen:'5-32',klarinette:'5-32'}),takt:'3/4',\n"
      f" noten:{js_noten(ar['noten'])},aehnlich:[]}}),\n"
      "/* Chinesischer Tanz: Flöte 1, Takte 3–4 (g″-Lage), B-Dur, 4/4, Einheit Achtel; erste sechs Töne eine Oktave tiefer notiert (bb5 bis f5), damit das Notenbild\n"
      "   bis c6 reicht; Pause nach g dem Ton zugeschlagen, Septolen-Auftakt und Quintolen-Abgang weggelassen (wie der bisherige Eintrag, aber nur ein Durchgang mit\n"
      "   7 Tönen: Die Melodie kommt im Stück viermal, mit Pausen und Läufen dazwischen; `melodie` in zeiten.json hat den ersten Durchgang. Der bisherige\n"
      "   Eintrag mit 14 Tönen (zweimal hintereinander) ist für das Mittippen nicht belegt: die zweite Hälfte hätte keine Zeiten). */\n"
      "chinesisch:gehoert({name:'Chinesischer Tanz',fundort:'aus der Teestube',gehoertAls:'floete',summen:'stuecke/chinesisch/chinesisch-summen-2-16',\n"
      " klang:klang('chinesisch',{floete:'2-16',klavier:'1-16',orchester:'1-16',summen:'2-16'}),takt:'4/4',\n"
      f" noten:{js_noten(ch_noten)},aehnlich:['rohrfloeten']}}),\n"
      "/* Trepak: Violinen I, Takte 1–2 (die ersten zwei von acht Takten; Takt 1–4 hätten 19 Töne), 2/2 in doppelten Notenwerten (im Original 2/4 mit\n"
      "   Sechzehnteln), G-Dur. 9 Töne. */\n"
      "trepak:gehoert({name:'Trepak',fundort:'vom Weihnachtsmarkt',gehoertAls:'drehorgel',summen:'stuecke/trepak/trepak-summen-1-48',\n"
      " klang:klang('trepak',{drehorgel:'1-48',klavier:'1-48',orchester:'1-48',summen:'1-48'}),takt:'2/2',\n"
      f" noten:{js_noten(tr_noten)},aehnlich:[]}}),\n"
      '```\n')
    a('Hinweise: Beim Trepak sind es zwei Takte (9 Töne); bis Takt 3 wären es 14 Töne (Takt 3 endet auf dem d5, Takt 4 hat noch 5 Töne, 19 gesamt). '
      'Beim Chinesischen Tanz klingt die Melodie in der Fassung `orchester` und `klavier` im Original sehr hoch (bb6), `floete` ebenso; '
      'der Notenblatt-Eintrag steht eine Oktave tiefer, die Tonklasse ist dieselbe. Die vollständige Melodie jedes Ausschnitts mit Pausen steht '
      'unten in Abschnitt 3 und maschinenlesbar in `noten/ereignisse-<id>.json` (Pausen als eigene Einträge) und in `zeiten.json` (`ereignisse`, `mittippen`).\n')
    a('Der Schneeflockenwalzer (`ohneBlatt`, nur Stimmung) steht in `noten-schneeflocken.md`.\n')
    a('## 3. Melodie des ganzen gespielten Ausschnitts mit Pausen\n')
    a('Maschinenlesbar: `noten/ereignisse-<id>.json` (ohne Zeiten) und je Klangdatei `ereignisse` in `audio/stuecke/zeiten.json` '
      '(mit der Zeit jedes Ereignisses, dazu `mittippen` und beim Chinesischen Tanz `spuren`). Hier dieselbe Melodie zum Lesen: '
      '`ton:dauer`, Dauer wie in LilyPond (4 = Viertel, 8. = punktierte Achtel, 16 = Sechzehntel), `p` = Pause, `~` = gebunden, '
      '`8*2/3` = Triolenachtel, `16*4/7` = Septole. Geprüft: Die Dauern füllen jeden Takt.\n')
    for sid in ('chinesisch', 'arabisch', 'trepak', 'spanisch'):
        b = lade(os.path.join(HIER, 'berichte', f'ereignisse-{sid}.json'))
        st = NT.lade(sid)
        q = st['quelle']
        quelle = (q.get('klavierauszug') or q.get('abgleich') or q.get('partitur') or {})
        a(f"### {b['titel']} (`{sid}`)\n")
        a(f"Takt {b['takt']}, {b['tonart']}, Takte {b['ausschnitt'][0]}–{b['ausschnitt'][1]}; {b['toene']} Töne, {b['pausen']} Pausen. "
          f"Quelle: {quelle.get('datei', '')}, {quelle.get('seiten', '')}."
          + (f" **{b['bearbeitung']}.**" if b.get('bearbeitung') else '')
          + (f" Unsichere Takte: " + '; '.join(f"T {u['von']}–{u['bis']} ({', '.join(u['stimmen'])}): {u['grund']}" for u in st.get('unsicher', [])) + '.' if st.get('unsicher') else '')
          + '\n')
        bet = E.Z.BETONT.get(b['takt'], {'1': 'stark'})
        a('Mittippen: betont ' + ', '.join(f'Zählzeit {k} ({v})' for k, v in bet.items()) + '.'
          + (' Zusätzliche Spur `fagotte`: Achtel im Wechsel f (auf dem Schlag, `schlag: 1`) und B (dazwischen, `schlag: 2`), durchgehend von Takt 1 bis 16; '
             'Spur `kontrabass`: gezupft auf eins und drei.' if sid == 'chinesisch' else '') + '\n')
        a('```\n' + '\n'.join(takte_text(b['ereignisse'])) + '\n```\n')
    a('## 4. Lagen: Melodie × Instrument\n')
    a('Lage = Oktavversatz gegenüber den Noten des Katalogs, in dem **alle** Töne der Melodie als Einzelton vorhanden sind; fett die '
      'empfohlene Lage (Median der Melodie am nächsten an der Mitte des guten Bereichs), dahinter der klingende Tonraum und weitere '
      'mögliche Lagen. Umfang der Einzeltöne in Klammern im Tabellenkopf. Die Harfe reicht jetzt von g3 bis c7 (c#6–c7 ergänzt): '
      'Damit ist **Lage 0 für alle zehn Melodien** möglich.\n')
    a(L.markdown(lag) + '\n')
    a('Eine feste Lage je Instrument (`KATALOG.instrumente.<instrument>.lage`):\n')
    for k in lag['umfang']:
        zahl = {}
        for sid, m in lag['melodien'].items():
            for x in m['instrumente'][k]['alle']:
                zahl.setdefault(x, []).append(sid)
        if not zahl:
            continue
        beste = max(zahl, key=lambda x: (len(zahl[x]), -abs(x)))
        rest = [sid for sid in lag['melodien'] if sid not in zahl[beste]]
        aus = []
        for sid in rest:
            l = lag['melodien'][sid]['instrumente'][k]
            aus.append(f"{sid} (" + (f"nur Lage {', '.join(f'{x:+d}' for x in l['alle'])}" if l['alle'] else f"keine Lage; bei {l['naechste']:+d} fehlt {', '.join(l['fehlt'])}") + ')')
        a(f"- `{k}` ({lag['umfang'][k][0]}–{lag['umfang'][k][1]}): Lage {beste:+d} passt für {len(zahl[beste])} von {len(lag['melodien'])} Melodien"
          + ('.' if not aus else '; Ausnahmen: ' + '; '.join(aus) + '.'))
    a('')
    a('Für die Harfe also `harfe:{…,art:\'melodie\',lage:0,umfang:[\'g3\',\'c7\']}`. Die Flöten-Einzeltöne beginnen bei g4 (das Instrument '
      'reicht bis c4); sollen alle Melodien in einer Lage liegen, müssten c4–f#4 ergänzt werden, sonst je Melodie die Lage aus der Tabelle.\n')
    return '\n'.join(r)


def medien_md(fassungen, zeiten_neu, spiel_idx, n_spiel):
    idx = lade(os.path.join(WURZEL, 'audio', 'stuecke', 'index.json'))
    r = []
    a = r.append
    a('# Ergänzung für `docs/medien.md` (Akt 3, Klangwerkstatt, 16.12.2026)\n')
    a('Fertige Absätze. Abschnitt 1 gehört unter „Musikstücke aus der Klangwerkstatt (`audio/stuecke/`)“, Abschnitt 2 nennt die Zeilen für `CREDITS`. '
      'Nachbesserung vom 16.12. abends: neu sind `chinesisch-floete-2-16`, `arabisch-klarinette-5-32` (ersetzt) und `spanisch-hafen-5-28`; im Projekt zu löschen: `chinesisch-floete-pizzicato-1-16.mp3`, `spanisch-hafen-1-28.mp3`.\n')
    a('## 1. Musikstücke für Akt 3 (`audio/stuecke/`)\n')
    a('Selbst gerenderte Ausschnitte (16.12.2026). Mono, 44,1 kHz, 96 kbit/s, Lautheit etwa −18 LUFS. Der Dateiname nennt Stück, Fassung '
      'und Takte. Im Ballettsaal (nur ein Klavier) laufen die Proben in der Fassung `klavier`: Sie liegt für Chinesischen Tanz, '
      'Arabischen Tanz, Trepak und Spanischen Tanz bei.\n')
    a('| Stück | Takte | Dateien | Dauer | Noten |\n|---|---|---|---|---|')
    name = {'chinesisch': 'Chinesischer Tanz (Le thé)', 'trepak': 'Trepak', 'arabisch': 'Arabischer Tanz (Le café)',
            'spanisch': 'Spanischer Tanz (Le chocolat)', 'schneeflocken': 'Schneeflockenwalzer (Nr. 9)'}
    herkunft = {'chinesisch': 'maschinelle Abschrift der gesetzten Suite op. 71a (IMSLP #263374, S. 70–75)',
                'trepak': 'maschinelle Abschrift der gesetzten Suite op. 71a (IMSLP #263374); 7 Takte Innenstimmen unsicher',
                'arabisch': 'Abschrift nach der Partitur (Jurgenson), abgeglichen mit der gesetzten Suite',
                'spanisch': '**Bearbeitung nach dem Klavierauszug von S. I. Tanejew** (IMSLP30803, S. 112, Takte 1–28), keine Orchesterabschrift',
                'schneeflocken': '**Bearbeitung nach dem Klavierauszug von S. I. Tanejew** (IMSLP30803, S. 77–81; Takte 37–44, 53–60, 117–148 der Nr. 9), keine Orchesterabschrift'}
    for sid in STUECKE:
        fs = [f for s, f in fassungen if s == sid]
        a(f"| {name[sid]} | " + ', '.join(sorted({f'{f["takte"][0]}–{f["takte"][1]}' for f in fs})) + ' | '
          + ', '.join(f"`{f['datei']}`" for f in fs) + ' | ' + ', '.join(f"{f['dauer_s']:.0f} s" for f in fs) + f' | {herkunft[sid]} |')
    a('')
    a('**Spanischer Tanz, Fassung `hafen`** (`spanisch/spanisch-hafen-5-28.mp3`, Takte 5–28 der Bearbeitung, 27 s): Ortsfassung für den Matrosen im Hafen, '
      'der Gitarre spielt. Ein einziges gezupftes Soloinstrument, kein anderes: die Strumstick (dreisaitiges Zupfinstrument mit Bünden, fingergezupft) aus der '
      'Versilian Community Sample Library (VCSL), Chordophones/Composite Chordophones/Strumstick/Finger, 57 Dateien unverändert aus github.com/sgossner/VCSL '
      '(Stand siehe `dl/vcsl/COMMIT`), **CC0 1.0**, Nennung erbeten: „Gitarre (Strumstick): Versilian Community Sample Library (VCSL), Versilian Studios '
      '(Sam Gossner), CC0“. Eine echte Gitarre gibt es in VCSL und VSCO nicht. Melodie der Trompetenstimme eine Oktave tiefer (Gitarrenlage) mit sparsamen '
      'Basstönen auf der Eins; die Datei beginnt mit dem Thema (die vier Takte Vorspiel der Klavierfassung entfallen). Ersetzt die erste Hafenfassung '
      'mit Trompete, Harfe, Cello-Pizzicato, Tamburin und Kastagnetten (`alt-trompete/`, nicht ausgeliefert).\n')
    a('**Spanischer Tanz, Fassung `klavier`** (`spanisch/spanisch-klavier-1-28.mp3`): Klavierfassung für den Ballettsaal (Takte 1–28, vier Takte Vorspiel). '
      'Eigene schlichte Bearbeitung nach dem Klavierauszug von S. I. Tanejew, keine Orchesterabschrift. Samples: VSCO 2 CE Upright Piano (CC0).\n')
    a('**Chinesischer Tanz, Trepak, Arabischer Tanz:** Fassungen vom 16.12.2026. Chinesischer Tanz `orchester` und `klavier` am 16.12. nachmittags '
      'neu gerendert: Flöte 1 nimmt jetzt die Originaldateien von VSCO 2 CE (vorher bearbeitete Kopie aus „DS Orchestra Complete“, nicht deckungsgleich), im Klavier '
      'fehlt die Zone `Player_dyn3_rr1_030.wav` (Korrelation 0,87 mit dem Original). Noten, Tempo und Zeiten unverändert.\n')
    a('**Chinesischer Tanz, Fassung `floete`** (`chinesisch/chinesisch-floete-2-16.mp3`, Takte 2–16, 30 s; ersetzt `floete-pizzicato` als Ortsfassung der Teestube): '
      'nur die Querflöte, eine Stimme, die Flötenstimme des Stücks (VSCO 2 CE, Originaldateien, CC0) mit etwas Raum; kein Pizzicato, kein Fagott, keine Begleitung. '
      'Die Datei beginnt mit dem ersten Flötenton (Auftakt in Takt 2). Die Pausen der Flöte (je 7,5 Viertel) bleiben, sie sind kürzer als zwei Takte.\n')
    a('**Arabischer Tanz, Fassung `klarinette`** (`arabisch/arabisch-klarinette-5-32.mp3`, Takte 5–32, 36 s): Ortsfassung für einen Kaffeehausmusiker. Nur die '
      'Klarinette (VSCO 2 CE, CC0), eine Stimme: das Klarinettenmotiv der Takte 5–13 und ab Takt 14 die Melodie der ersten Violinen. Keine Streicher, kein Tamburin, '
      'kein Bordun. Gleiche Takte und gleiche Struktur in `zeiten.json` wie die übrigen Arabisch-Fassungen.\n')
    a('Quellen je Datei:\n')
    for sid, f in fassungen:
        if sid == 'spanisch':
            continue
        liz = sorted({v['lizenz'] + ' (' + v['quelle'].split(':')[0].strip() + ')' for v in f['quellen'].values()})
        a(f"- `{f['datei']}`: " + '; '.join(liz) + '.')
    a('')
    a('Sonatina (CC Sampling Plus 1.0) und VocalSet (CC BY 4.0) verlangen die Nennung; VSCO 2 CE und die Celesta von stamperadam sind CC0 '
      '(Nennung erbeten). Jede Datei wurde am Inhalt gegen die Quelle geprüft (`python3 -I klang/lizenz.py`, Bericht `lizenz-pruefung.json`).\n')
    a('**`zeiten.json`** enthält die bisherigen Einträge unverändert und für die neuen Dateien zusätzlich `ereignisse` (Melodie des '
      'ganzen Ausschnitts als Töne und Pausen mit Notenwert, Takt, Zählzeit und Zeit), `mittippen` (betonte Zählzeiten mit Zeit) und beim '
      'Chinesischen Tanz `spuren` (Fagotte auf eins und zwei, Kontrabass). Zeiten der Töne aus dem Renderer, an der dekodierten MP3 '
      'nachgemessen (`klang/berichte/zeiten.txt`); Zeiten der Pausen aus dem Zeitraster.\n')
    a('## 2. Nennungen für `CREDITS` (`data.js`)\n')
    cr = []
    for sid, f in fassungen:
        for c in f['credits']:
            if c not in cr:
                cr.append(c)
    for c in cr:
        a(f'- {c}')
    a('- Noten: Peter Tschaikowski, „Der Nussknacker“ op. 71 (1892), gemeinfrei; Spanischer Tanz und Schneeflockenwalzer: Bearbeitung nach dem '
      'Klavierauszug von S. I. Tanejew (P. Jurgenson, Moskau 1892; IMSLP30803), gemeinfrei.')
    a('')
    return '\n'.join(r)


def main():
    # nur das Eigene neu anlegen; fremde Dateien im Ordner (z. B. noten-schneeflocken.md) bleiben stehen
    for eigen in ('audio', 'noten'):
        if os.path.isdir(os.path.join(ZIEL, eigen)):
            shutil.rmtree(os.path.join(ZIEL, eigen))
    for eigen in ('noten.md', 'medien-ergaenzung.md'):
        if os.path.exists(os.path.join(ZIEL, eigen)):
            os.remove(os.path.join(ZIEL, eigen))
    os.makedirs(ZIEL, exist_ok=True)
    idx = lade(os.path.join(WURZEL, 'audio', 'stuecke', 'index.json'))
    fs = stuecke(idx)
    z, proj = zeiten(fs)
    sp, n = None, 0
    lag = L.tabelle()
    open(os.path.join(ZIEL, 'noten.md'), 'w', encoding='utf-8').write(noten_md(idx, lag))
    open(os.path.join(ZIEL, 'medien-ergaenzung.md'), 'w', encoding='utf-8').write(medien_md(fs, z, sp, n))
    n = 0
    gr = sum(os.path.getsize(os.path.join(d, f)) for d, _, ff in os.walk(ZIEL) for f in ff)
    nmp3 = sum(1 for d, _, ff in os.walk(ZIEL) for f in ff if f.endswith('.mp3'))
    print(f'{ZIEL}: {len(fs)} Stück-Dateien, {n} Dateien unter audio/spiel, {nmp3} MP3 gesamt, {gr / 1e6:.1f} MB; '
          f"zeiten.json {len(z['dateien'])} Einträge ({len(proj['dateien'])} aus dem Projekt unverändert)")


if __name__ == '__main__':
    main()
