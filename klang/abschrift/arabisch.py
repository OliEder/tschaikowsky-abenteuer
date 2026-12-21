"""Arabischer Tanz: die Notenliste der Fassung B (klang/quellen/arabischer-tanz-noten.json, früher craft-out/arabischer-tanz/noten.json, erzeugt von noten.py)
verlustfrei in das Notentext-Format umwandeln. Jedes Ereignis bleibt erhalten (Stimme, Instrument, Tonhöhe, Beginn,
Dauer, Anschlag, Artikulation); neu sind die Rollen und die Aufführungsangaben, die vorher im Renderer standen
(Pegel je Stimme, Agogik, Hüllkurven, Dämpfer).

Aufruf: python3 -I abschrift/arabisch.py <alte noten.json> [<ziel.json>]
"""
import sys, os, json

ROLLE = {
    'Ostinato Celli': 'bass', 'Celli Akkorde': 'bass', 'Kontrabässe': 'bass',
    'Ostinato Bratschen': 'begleitung', '2. Violinen Nachschläge': 'begleitung',
    'Violinen 1 Melodie': 'melodie', 'Violinen 2 Melodie': 'gegenstimme', 'Bratschen Melodie': 'gegenstimme',
    'Klarinette 1': 'melodie', 'Klarinette 2': 'gegenstimme', 'Englischhorn': 'gegenstimme',
    'Fagott 1': 'melodie', 'Fagott 2': 'gegenstimme',
    'Oboe Solo': 'melodie', 'Englischhorn Solo': 'melodie', 'Klarinette 1 Coda': 'melodie',
    'Oboe': 'begleitung', 'Oboe 2': 'begleitung', 'Bassklarinette': 'begleitung',
    'Flöte 1': 'begleitung', 'Flöte 2': 'begleitung', 'Flöte 3': 'begleitung', 'Tamburin': 'schlag',
}


def rolle_ereignis(stimme, takt):
    """Abweichungen von der Stimmrolle (die Melodie wandert zwischen den Stimmen)."""
    if stimme in ('Klarinette 1', 'Klarinette 2') and 14 <= takt <= 33:
        return 'begleitung'                       # Liegetöne unter der Violinmelodie
    if stimme in ('Klarinette 1', 'Klarinette 2', 'Englischhorn') and takt in (76, 77, 84, 85):
        return 'begleitung'                       # Holzbläser-Kaskaden
    if stimme == 'Fagott 1' and takt >= 42:
        return 'gegenstimme' if takt <= 60 else 'begleitung'
    if stimme == 'Fagott 2' and takt >= 42:
        return 'begleitung'
    if stimme == 'Violinen 1 Melodie' and 70 <= takt <= 85:
        return 'gegenstimme'                      # Oboen-/Englischhorn-Solo führt, Violinen eine Oktave tiefer
    if stimme in ('Violinen 1 Melodie', 'Violinen 2 Melodie') and takt >= 86:
        return 'begleitung'                       # Coda: Liegeklang
    return None


# ---------------------------------------------------------------------------------------------------------------
# Korrekturen nach dem Abgleich mit der gesetzten Suite (IMSLP #263374, Ausgabe Daniel Rosen, LilyPond; Seiten 63–69),
# gegengeprüft am Scan der Jurgenson-Suite (IMSLP03208, S. 68). Klingende Tonhöhen (MIDI).
# TON: (Takt, Stimme, alte Folge der in diesem Takt beginnenden Töne, neue Folge, Beleg)
TON = [
    (19, 'Violinen 2 Melodie', [67, 66, 67, 66, 67, 66, 62], [67, 66, 67, 66, 67, 66, 67], 'S. 64: Schlusston g′ statt d′ (bis T. 20 gehalten)'),
    (31, 'Violinen 2 Melodie', [62], [67], 'S. 65: g′'),
    (46, 'Violinen 2 Melodie', [75, 75], [75, 74], 'S. 65: es″–d″'),
    (47, 'Fagott 1', [59, 60], [61, 60], 'S. 66: des′–c′ (Tenorschlüssel)'),
    (47, 'Fagott 2', [55, 55], [59, 67], 'S. 66: h–g′'),
    (48, 'Fagott 1', [60, 59, 60], [60, 61, 60], 'S. 66: c′–des′–c′'),
    (48, 'Fagott 2', [55, 55, 55], [67, 59, 67], 'S. 66: g′–h–g′'),
    (49, 'Fagott 1', [62], [67], 'S. 66: g′'),
    (49, 'Fagott 2', [55], [62], 'S. 66: d′'),
    (50, 'Fagott 1', [62, 61], [58, 57], 'S. 66: b–a'),
    (50, 'Fagott 2', [58, 57], [62, 61], 'S. 66: d′–cis′'),
    (51, 'Fagott 1', [58], [55], 'S. 66: g (bis T. 52)'),
    (51, 'Fagott 2', [55], [58], 'S. 66: b (bis T. 52)'),
    (54, 'Fagott 1', [58, 57, 57], [58, 57, 58], 'S. 66: b–a–b'),
    (54, 'Fagott 2', [55, 54, 54], [55, 54, 55], 'S. 66: g–fis–g'),
    (54, 'Violinen 2 Melodie', [72, 72], [72, 70], 'S. 66: c″–b′'),
    (55, 'Fagott 1', [55, 57], [61, 60], 'S. 66: cis′–c′'),
    (55, 'Fagott 2', [52, 54], [57, 63], 'S. 66: a–es′ (Wechsel in den Tenorschlüssel)'),
    (55, 'Violinen 1 Melodie', [73, 74, 73, 74, 73, 75], [73, 74, 73, 74, 73, 72], 'S. 66: Quintole, dann c″'),
    (55, 'Violinen 2 Melodie', [69, 70, 69, 70, 69, 72], [69, 70, 69, 70, 69, 68], 'S. 66: Quintole, dann as′'),
    (56, 'Violinen 1 Melodie', [75, 74, 72], [72, 73, 72], 'S. 66: c″–cis″–c″'),
    (56, 'Violinen 2 Melodie', [72, 72, 69], [68, 69, 68], 'S. 66: as′–a′–as′'),
    (57, 'Fagott 2', [55], [62], 'S. 66: d′ (Tenorschlüssel, bis T. 60)'),
    (73, 'Oboe Solo', [75, 77, 75, 72], [75, 77, 75, 70], 'S. 67: Schlusston b′'),
    (75, 'Bratschen Melodie', [55, 54, 55, 54, 55, 54, 50], [55, 54, 55, 54, 55, 54, 55], 'S. 67: g, gehalten bis T. 77'),
    (76, 'Flöte 2', [86, 82], [84, 82], 'S. 67: c‴–b″'),
    (76, 'Flöte 3', [82, 79], [81, 79], 'S. 67: a″–g″'),
    (77, 'Klarinette 1', [62, 58], [67, 62], 'S. 67: g′–d′ (klingend)'),
    (77, 'Klarinette 2', [58, 55], [60, 58], 'S. 67: c′–b (klingend)'),
    (77, 'Bassklarinette', [55, 50], [57, 55], 'S. 67: a–g (klingend)'),
    (81, 'Englischhorn Solo', [63, 65, 63, 60], [63, 65, 63, 58], 'S. 68: Schlusston b (klingend)'),
    (83, 'Bratschen Melodie', [55, 54, 55, 54, 55, 54, 50], [55, 54, 55, 54, 55, 54, 55], 'S. 68: g, gehalten bis T. 85'),
    (84, 'Englischhorn', [70, 67], [72, 70], 'S. 68: c″–b′ (klingend)'),
    (84, 'Oboe', [74, 70], [69, 67], 'S. 68: a′–g′'),
]
# Rhythmus- oder Lagenänderungen: (Takt, Stimme, Beginn im Takt, neue Länge oder None = löschen, neue Tonhöhe oder None)
AENDERN = [
    (55, 'Fagott 1', 0.5, 1.5, None, 'S. 66: c′ übergebunden in T. 56'),
    (55, 'Fagott 2', 0.5, 1.5, None, 'S. 66: es′ übergebunden in T. 56'),
    (55, 'Violinen 1 Melodie', 0.5, 1.5, None, 'S. 66: c″ übergebunden'),
    (55, 'Violinen 2 Melodie', 0.5, 1.5, None, 'S. 66: as′ übergebunden'),
    (56, 'Violinen 1 Melodie', 0.0, None, None, 'Haltebogen aus T. 55'),
    (56, 'Violinen 2 Melodie', 0.0, None, None, 'Haltebogen aus T. 55'),
    (56, 'Fagott 1', 0.0, None, None, 'S. 66: drei Achtel statt punktierter Viertel'),
    (56, 'Fagott 2', 0.0, None, None, 'S. 66: drei Achtel statt punktierter Viertel'),
    (57, 'Violinen 1 Melodie', 0.0, 2.875, None, 'S. 66: h′ bis T. 58, dann b′'),
    (75, 'Bratschen Melodie', 1.0, 2.5, None, 'S. 67: gehalten wie Violinen 1'),
    (83, 'Bratschen Melodie', 1.0, 2.5, None, 'S. 68: gehalten wie Violinen 1'),
    (76, 'Oboe', 1.0, 0.5, 79, 'S. 67: g″, dann d″ in T. 77'),
    (76, 'Oboe 2', 1.0, 0.5, 69, 'S. 67: a′, dann g′ in T. 77'),
    (76, 'Englischhorn', 1.0, 0.5, 72, 'S. 67: c″, dann b′ in T. 77 (klingend)'),
    (84, 'Klarinette 1', 1.0, 0.5, 67, 'S. 68: g′, dann d′ in T. 85 (klingend)'),
    (84, 'Klarinette 2', 1.0, 0.5, 60, 'S. 68: c′, dann b in T. 85 (klingend)'),
    (84, 'Bassklarinette', 1.0, 0.5, 57, 'S. 68: a, dann g, c, B in T. 85 (klingend)'),
    (85, 'Bassklarinette', 0.5, None, None, 'ersetzt'), (85, 'Bassklarinette', 0.75, None, None, 'ersetzt'),
    (85, 'Fagott 1', 0.5, None, None, 'ersetzt'), (85, 'Fagott 1', 0.75, None, None, 'ersetzt'),
    (85, 'Fagott 2', 0.5, None, None, 'ersetzt'), (85, 'Fagott 2', 0.75, None, None, 'ersetzt'),
]
# Neue Töne: (Takt, Stimme, Beginn im Takt, Länge, MIDI, Dynamik oder None = wie Nachbar, Beleg)
NEU = [
    (56, 'Fagott 1', 0.5, 0.5, 61, None, 'S. 66'), (56, 'Fagott 1', 1.0, 0.5, 60, None, 'S. 66'),
    (56, 'Fagott 2', 0.5, 0.5, 57, None, 'S. 66'), (56, 'Fagott 2', 1.0, 0.5, 63, None, 'S. 66'),
    (58, 'Violinen 1 Melodie', 1.375, 3.125, 70, None, 'S. 66: b′ (Zweiunddreißigstel), bis T. 60 gehalten'),
    (77, 'Oboe', 0.0, 0.5, 74, None, 'S. 67'), (77, 'Oboe 2', 0.0, 0.5, 67, None, 'S. 67'),
    (77, 'Englischhorn', 0.0, 0.5, 70, None, 'S. 67'),
    (85, 'Klarinette 1', 0.0, 0.5, 62, None, 'S. 68'), (85, 'Klarinette 2', 0.0, 0.5, 58, None, 'S. 68'),
    (85, 'Bassklarinette', 0.0, 0.5, 55, None, 'S. 68'), (85, 'Bassklarinette', 0.5, 0.5, 48, None, 'S. 68'),
    (85, 'Bassklarinette', 1.0, 0.5, 46, None, 'S. 68'),
    (85, 'Fagott 1', 0.5, 0.5, 55, None, 'S. 68'), (85, 'Fagott 1', 1.0, 0.5, 50, None, 'S. 68'),
    (85, 'Fagott 2', 0.5, 0.5, 45, None, 'S. 68'), (85, 'Fagott 2', 1.0, 0.5, 43, None, 'S. 68'),
]
# Coda (S. 68–69, Scan S. 68): Tonhöhen-Tausch ab einem Takt, (Stimme, von, bis, {alt: neu}, Beleg)
TAUSCH = [
    ('Klarinette 1 Coda', 86, 97, {55: 53, 53: 51}, 'S. 68–69: klingend f–d bzw. f–es (notiert g–e, Klarinette in B)'),
    ('Violinen 1 Melodie', 88, 101, {69: 67}, 'S. 68–69: g′ statt a′'),
    ('Fagott 1', 88, 101, {73: 70, 72: 71}, 'S. 68–69: ais′–h′ (Tenorschlüssel), Schlussklang G-Dur'),
    ('Fagott 2', 88, 101, {61: 58}, 'S. 68–69: ais–h'),
    ('Ostinato Bratschen', 86, 101, {62: 50}, 'S. 68–69, Scan S. 68: Bratschen wiederholen d, ohne Oktavsprung'),
]
C_TAKTE = (87, 91, 94, 96)        # Bratschen c c c c d d, Kontrabässe G+c, dann d (S. 68–69)


# Instrumente mit belegter Lizenz (Entscheidung 16.12.2026): Fagotte und Violinen aus VSCO 2 CE (CC0), Englischhorn aus
# Sonatina (Cor Anglais, CC Sampling Plus, Nennung) statt der VPO-Bearbeitung ungeklärter Herkunft.
INSTRUMENT_NEU = {'Fagott 1': 'Fagotte', 'Fagott 2': 'Fagotte', 'Violinen 1': 'Violinen', 'Violinen 2': 'Violinen II',
                  'Englischhorn': 'Englischhorn SSO'}


def korrigieren(stimmen, V=1.5):
    eps = 1e-6
    def im_takt(sid, t):
        return sorted((e for e in stimmen[sid]['ereignisse'] if e['takt'] == t), key=lambda e: e['beginn'])
    for t, sid, alt, neu, _ in TON:
        ev = im_takt(sid, t)
        assert [e['midi'] for e in ev] == alt, (t, sid, [e['midi'] for e in ev], alt)
        for e, m in zip(ev, neu):
            e['midi'] = m
    for t, sid, pos, laenge, midi, _ in AENDERN:
        ev = [e for e in im_takt(sid, t) if abs(e['beginn'] - ((t - 1) * V + pos)) < eps]
        assert len(ev) == 1, (t, sid, pos)
        if laenge is None:
            stimmen[sid]['ereignisse'].remove(ev[0])
            continue
        ev[0]['laenge'] = laenge
        if midi is not None:
            ev[0]['midi'] = midi
    for t, sid, pos, laenge, midi, dyn, _ in NEU:
        s = stimmen[sid]
        vor = [e for e in s['ereignisse'] if e['beginn'] <= (t - 1) * V + pos + eps]
        muster = max(vor, key=lambda e: e['beginn']) if vor else s['ereignisse'][0]
        n = {'takt': t, 'beginn': round((t - 1) * V + pos, 6), 'laenge': laenge, 'midi': midi,
             'dynamik': dyn or muster['dynamik']}
        for k in ('art', 'instrument', 'rolle'):
            if k in muster:
                n[k] = muster[k]
        s['ereignisse'].append(n)
    for sid, von, bis, tab, _ in TAUSCH:
        for e in stimmen[sid]['ereignisse']:
            if von <= e['takt'] <= bis and e['midi'] in tab:
                e['midi'] = tab[e['midi']]
    for t in C_TAKTE:
        for e in im_takt('Ostinato Bratschen', t)[:4]:
            e['midi'] = 48
    kb = stimmen['Kontrabässe']['ereignisse']
    lang = [e for e in kb if e['midi'] == 38 and e['laenge'] > 30][0]
    ende = lang['beginn'] + lang['laenge']
    stuecke, a = [], lang['beginn']
    for t in C_TAKTE:
        b = (t - 1) * V
        stuecke.append((a, b - a, 38)); stuecke.append((b, 1.0, 36)); a = b + 1.0
    stuecke.append((a, ende - a, 38))
    kb.remove(lang)
    for beg, l, m in stuecke:
        n = dict(lang); n.update(beginn=round(beg, 6), laenge=round(l, 6), midi=m, takt=int(beg // V) + 1)
        kb.append(n)
    for s in stimmen.values():
        s['ereignisse'].sort(key=lambda e: (e['beginn'], e['midi']))
        s['instrument'] = INSTRUMENT_NEU.get(s['instrument'], s['instrument'])
        for e in s['ereignisse']:
            if 'instrument' in e:
                e['instrument'] = INSTRUMENT_NEU.get(e['instrument'], e['instrument'])


def korrekturliste():
    """Für Bericht und README: Takt, Stimme, alt → neu, Beleg."""
    z = []
    for t, sid, alt, neu, b in TON:
        z.append((t, sid, ' '.join(map(str, alt)) + ' → ' + ' '.join(map(str, neu)), b))
    for sid, von, bis, tab, b in TAUSCH:
        z.append((f'{von}–{bis}', sid, ', '.join(f'{a}→{n}' for a, n in tab.items()), b))
    z.append((', '.join(map(str, C_TAKTE)), 'Ostinato Bratschen / Kontrabässe', 'd→c (erste vier Sechzehntel) / Orgelpunkt d→c', 'S. 68–69'))
    return z


def main(quelle, ziel, korrektur=True):
    ev = json.load(open(quelle, encoding='utf-8'))
    stimmen = {}
    for e in ev:
        s = stimmen.setdefault(e['stimme'], {'id': e['stimme'], 'instrument': e['inst'], 'rolle': ROLLE[e['stimme']],
                                             'ereignisse': []})
        n = {'takt': e['takt'], 'beginn': e['beginn'], 'laenge': e['dauer'], 'midi': e['midi'], 'dynamik': e['dyn']}
        if e['art']:
            n['art'] = e['art']
        if e['inst'] != s['instrument']:
            n['instrument'] = e['inst']
        r = rolle_ereignis(e['stimme'], e['takt'])
        if r and r != s['rolle']:
            n['rolle'] = r
        s['ereignisse'].append(n)
    if korrektur:
        korrigieren(stimmen)
    st = {
        'format': 1,
        'id': 'arabisch',
        'titel': 'Arabischer Tanz (Le café)',
        'komponist': 'Peter Tschaikowski',
        'werk': 'Der Nussknacker op. 71, Nr. 12b (Divertissement: Le café, Danse arabe)',
        'quelle': {
            'partitur': {'datei': 'IMSLP03570 (Nutcracker - 13, to pg. 384), P. Jurgenson 1892, Nachdruck Broude Brothers B.B. 47',
                         'seiten': 'Partiturseiten 331–336 (PDF-Seiten 10–15)', 'takte': '1–102'},
            'klavierauszug': {'datei': 'IMSLP30803 (Klavierauszug S. Tanejew, Jurgenson)', 'seiten': 'PDF-Seiten 115–118'},
            'abschrift': 'craft-out/arabischer-tanz/skripte/noten.py (15.12.2026), umgewandelt mit klang/abschrift/arabisch.py, nach Abgleich korrigiert (Liste TON/AENDERN/NEU/TAUSCH)',
            'abgleich': {'datei': 'IMSLP #263374 (Suite op. 71a, gesetzt von Daniel Rosen mit LilyPond 2.19.33, 2016; CC BY-NC-SA 4.0)',
                         'seiten': '63–69', 'takte': '1–102', 'verfahren': 'Tonhöhen je Takt und Stimme aus der PDF gelesen (pdfnoten.py, abgleich.py), Rhythmus am Bild',
                         'gegenprobe': 'IMSLP03208 (Jurgenson-Suite, Scan) S. 68: Coda (Bratschen, Kontrabässe, Klarinette)'},
        },
        'tonart': 'g-Moll', 'takt': '3/8', 'viertel_je_takt': 1.5,
        'tempo': {'bezeichnung': 'Commodo', 'einheit': 'achtel', 'wert': 144, 'quelle': 'Partitur (♪ = 144); Klavierauszug: Allegro ♪ = 152'},
        'taktzahl': 102, 'erster_takt': 1, 'letzter_takt': 102, 'vollstaendig': True,
        'form': [
            {'name': 'Einleitung (Ostinato)', 'von': 1, 'bis': 4}, {'name': 'A Seufzer (Klarinetten, Englischhorn)', 'von': 5, 'bis': 13},
            {'name': 'B Violinmelodie', 'von': 14, 'bis': 21}, {'name': "B'", 'von': 22, 'bis': 32},
            {'name': "A' (Fagotte)", 'von': 33, 'bis': 41}, {'name': 'Durchführung', 'von': 42, 'bis': 60},
            {'name': 'A″ (neue Begleitung)', 'von': 61, 'bis': 68}, {'name': 'D Oboen-Solo', 'von': 69, 'bis': 77},
            {'name': "D' Englischhorn-Solo", 'von': 78, 'bis': 85}, {'name': 'Coda', 'von': 86, 'bis': 102},
        ],
        'phrasen': [round((t) * 1.5, 5) for t in (8, 13, 17, 21, 25, 32)],
        'ausschnitte': [{'von': 5, 'bis': 32, 'grund': 'Bläser-Seufzer und Violinmelodie, etwa 35 s'}],
        'unsicher': ([
            {'von': 58, 'bis': 58, 'stimmen': ['Violinen 1 Melodie'], 'grund': 'Rhythmus der Wendung h′–b′ (punktiertes Sechzehntel + Zweiunddreißigstel) am Bild bei 150 dpi gelesen'},
        ] if korrektur else []),
        'auffuehrung': {
            'hinweis': 'Aus rendern_ar.py übernommen; gilt für das Profil orchester (feste Pegel, kein automatischer Abgleich).',
            'feste_pegel': True,
            'vorlauf_s': 0.012,
            'seed': 1892,
            'pegel': {
                'Ostinato Bratschen': -13.0, 'Ostinato Celli': -10.0,
                'Celli Akkorde': -9.0, '2. Violinen Nachschläge': -7.0, 'Kontrabässe': -6.0,
                'Violinen 1 Melodie': 2.0, 'Violinen 2 Melodie': 1.0, 'Bratschen Melodie': -3.0,
                'Klarinette 1': 1.0, 'Klarinette 2': -1.0, 'Englischhorn': 3.0, 'Fagott 1': 1.0, 'Fagott 2': -1.0,
                'Oboe Solo': 6.0, 'Englischhorn Solo': 4.0, 'Klarinette 1 Coda': 2.0,
                'Flöte 1': 0.0, 'Flöte 2': -1.0, 'Flöte 3': -1.0, 'Oboe': 0.0, 'Oboe 2': -1.0, 'Bassklarinette': 0.0,
                'Tamburin': -8.0,
            },
            'pegel_regeln': [
                {'stimmen': {'Klarinette 1': -8.0, 'Klarinette 2': -10.0}, 'von': 14, 'bis': 33, 'grund': 'Liegetöne unter der Melodie'},
                {'stimmen': {'Fagott 1': -5.0, 'Fagott 2': -5.0}, 'von': 42, 'bis': 60, 'grund': 'Durchführung: Fagotte begleiten'},
            ],
            'huellen': [
                {'min_laenge_takte': 4, 'toleranz': 0.99, 'ab_takt': 97, 'db': [0.0, -14.0], 'grund': 'morendo 97–101'},
                {'min_laenge_takte': 4, 'toleranz': 0.99, 'takt': 57, 'db': [0.0, -8.0], 'grund': '57–60 p → pp'},
                {'instrument': 'Kontrabässe', 'laenge_ueber': 30, 'db': [0.0, -2.0], 'grund': 'Orgelpunkt 61–101'},
            ],
            'spiccato_stimmen': ['Ostinato Bratschen', 'Ostinato Celli'],
            'filter': {'streicher': 'sordino'},
            'hall': {'rt60': 1.9, 'trocken': 0.86, 'nass': 0.42},
            'agogik': {'13': 1.04, '21': 1.03, '32': 1.04, '41': 1.03, '60': 1.05, '68': 1.03, '85': 1.03, '99': 1.04,
                       '100': 1.08, '101': 1.12, '102': 1.15},
        },
        'stimmen': list(stimmen.values()),
    }
    json.dump(st, open(ziel, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    n = sum(len(s['ereignisse']) for s in st['stimmen'])
    print(f'{ziel}: {len(st["stimmen"])} Stimmen, {n} Ereignisse (Quelle {len(ev)})')


if __name__ == '__main__':
    q = sys.argv[1]
    z = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'stuecke', 'arabisch.json')
    main(q, z)
