"""Tokenverbrauch aus den Sitzungsprotokollen von Claude Code zählen (nur die Zähler, keine Inhalte).
Aufruf: python3 tools/tokenzaehler.py <Projektordner unter ~/.claude/projects>  (Ergebnis nach docs/kosten.md übertragen)
Je Antwort der API steht in der Zeile ein Feld message.usage; dieselbe Antwort kann in mehreren Zeilen stehen (je Inhaltsblock eine): gezählt wird je message.id einmal, mit dem größten Ausgabewert."""
import sys, json, glob, os, collections
ordner = sys.argv[1]
je = {}   # (Datei-Art, message.id) -> (Tag, Modell, usage)
for pfad in glob.glob(os.path.join(ordner, '**', '*.jsonl'), recursive=True):
    art = 'Agenten' if os.sep + 'subagents' + os.sep in pfad else 'Koordination'
    sitzung = os.path.relpath(pfad, ordner).split(os.sep)[0].replace('.jsonl', '')[:8]
    with open(pfad, encoding='utf-8', errors='replace') as f:
        for zeile in f:
            if '"usage"' not in zeile: continue
            try: z = json.loads(zeile)
            except Exception: continue
            m = z.get('message') or {}
            u = m.get('usage'); mid = m.get('id')
            if not u or not mid or m.get('role') != 'assistant': continue
            tag = (z.get('timestamp') or '')[:10]
            alt = je.get((pfad, mid))
            if alt is None or (u.get('output_tokens') or 0) >= (alt[3].get('output_tokens') or 0):
                je[(pfad, mid)] = (tag, m.get('model') or '?', art, u, sitzung)
summe = collections.defaultdict(lambda: [0, 0, 0, 0, 0])
for tag, modell, art, u, sitzung in je.values():
    for schluessel in ((tag, art, modell), ('gesamt', art, modell), ('gesamt', 'alle', 'alle'), (tag, 'alle', 'alle')):
        s = summe[schluessel]
        s[0] += u.get('input_tokens') or 0
        s[1] += u.get('output_tokens') or 0
        s[2] += u.get('cache_creation_input_tokens') or 0
        s[3] += u.get('cache_read_input_tokens') or 0
        s[4] += 1
print('Tag        | Wer          | Modell                | Eingabe | Ausgabe | Cache geschrieben | Cache gelesen | Antworten')
for (tag, art, modell), s in sorted(summe.items()):
    print(f'{tag:10} | {art:12} | {modell:21} | {s[0]:>9,} | {s[1]:>10,} | {s[2]:>12,} | {s[3]:>14,} | {s[4]:>6,}'.replace(',', '.'))
