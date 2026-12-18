#!/usr/bin/env python3
"""Holt die Umrisse der gebrauchten Zeichen aus der Notenschrift Bravura (SMuFL) und schreibt sie als Daten für ansicht/notenbild.js.

Aufruf (aus dem Hauptordner des Projekts):
    python3 -m venv /tmp/schrift-venv && /tmp/schrift-venv/bin/pip install fonttools      # einmalig
    /tmp/schrift-venv/bin/python docs/medien-quellen/notenschrift/glyphen.py --einsetzen   # schreibt den Block in ansicht/notenbild.js
    /tmp/schrift-venv/bin/python docs/medien-quellen/notenschrift/glyphen.py               # nur ausgeben

Die Schrift selbst (Bravura.otf, 889 KB) bleibt nicht im Projekt: Das Skript lädt sie bei Bedarf von der festgehaltenen Fassung
(Commit unten) herunter und prüft ihre Prüfsumme. Nur die Umrisse der unten genannten Zeichen kommen als SVG-Pfade ins Spiel.
Lizenz: SIL Open Font License 1.1, Text und Urhebervermerk liegen neben diesem Skript (OFL.txt, LICENSE.txt, FONTLOG.txt, HERKUNFT.md).

Maße nach SMuFL: 1 Einheit = 1 Notenlinienabstand (staff space) = 250 Schrifteinheiten (die Schrift hat 1000 Einheiten je Geviert, ein Geviert ist 4 Linienabstände).
Die Pfade bleiben in Schrifteinheiten, y nach oben; notenbild.js setzt sie mit transform="translate(x y) scale(s -s)", s = Linienabstand/250.
"""
import hashlib, json, os, re, sys, urllib.request

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.abspath(os.path.join(HIER, '..', '..', '..'))
COMMIT = '37b194378b710cc40e406ab6c4b07608bb9548ae'   # steinbergmedia/bravura, Bravura 1.482, 24.08.2026
BASIS = 'https://raw.githubusercontent.com/steinbergmedia/bravura/' + COMMIT + '/redist/'
SHA_OTF = 'cdf0f893ee1fdb64b7f6713d71ee0dcfc349c0ac01429a8e451b01a9e79f5f3b'
CACHE = os.environ.get('NOTENSCHRIFT_CACHE', os.path.join(os.path.expanduser('~'), '.cache', 'notenschrift'))

# SMuFL-Name -> Codepunkt (SMuFL 1.2, Bravura führt keine Glyphennamen in der Datei)
GLYPHEN = {
    'gClef': 0xE050,
    'noteheadWhole': 0xE0A2, 'noteheadHalf': 0xE0A3, 'noteheadBlack': 0xE0A4,
    'flag8thUp': 0xE240, 'flag8thDown': 0xE241, 'flag16thUp': 0xE242, 'flag16thDown': 0xE243,
    'flag32ndUp': 0xE244, 'flag32ndDown': 0xE245,
    'accidentalFlat': 0xE260, 'accidentalNatural': 0xE261, 'accidentalSharp': 0xE262,
    'augmentationDot': 0xE1E7,
    'restWhole': 0xE4E3, 'restHalf': 0xE4E4, 'restQuarter': 0xE4E5, 'rest8th': 0xE4E6, 'rest16th': 0xE4E7, 'rest32nd': 0xE4E8,
    'articStaccatoAbove': 0xE4A2, 'articStaccatoBelow': 0xE4A3,
    'tuplet3': 0xE883,
}
for i in range(10):
    GLYPHEN['timeSig%d' % i] = 0xE080 + i
# Ankerpunkte (SMuFL-Metadaten, Einheit Linienabstand), die der Satz braucht
ANKER = {
    'noteheadBlack': ['stemUpSE', 'stemDownNW'], 'noteheadHalf': ['stemUpSE', 'stemDownNW'],
    'flag8thUp': ['stemUpNW'], 'flag16thUp': ['stemUpNW'], 'flag32ndUp': ['stemUpNW'],
    'flag8thDown': ['stemDownSW'], 'flag16thDown': ['stemDownSW'], 'flag32ndDown': ['stemDownSW'],
}
ENGRAVING = ['staffLineThickness', 'stemThickness', 'thinBarlineThickness', 'thickBarlineThickness', 'barlineSeparation', 'legerLineThickness', 'legerLineExtension', 'tupletBracketThickness']
ANFANG, ENDE = '/* notenschrift:anfang', '/* notenschrift:ende */'


def holen(name):
    pfad = os.path.join(CACHE, COMMIT[:8], name.replace('/', '_'))
    if not os.path.exists(pfad):
        os.makedirs(os.path.dirname(pfad), exist_ok=True)
        print('lade', BASIS + name, file=sys.stderr)
        with urllib.request.urlopen(BASIS + name, timeout=120) as r:
            daten = r.read()
        with open(pfad, 'wb') as f:
            f.write(daten)
    return pfad


def zahl(x):
    s = ('%.3f' % x).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def main():
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    otf = holen('otf/Bravura.otf')
    sha = hashlib.sha256(open(otf, 'rb').read()).hexdigest()
    if sha != SHA_OTF:
        sys.exit('Prüfsumme der Schrift stimmt nicht: ' + sha)
    meta = json.load(open(holen('Bravura.json'), encoding='utf-8'))
    font = TTFont(otf)
    cmap = font.getBestCmap()
    gs = font.getGlyphSet()
    upem = font['head'].unitsPerEm
    assert upem == 1000
    out = {}
    for name, cp in GLYPHEN.items():
        g = cmap.get(cp)
        if g is None:
            sys.exit('Codepunkt fehlt: %s U+%X' % (name, cp))
        pen = SVGPathPen(gs, ntos=lambda v: zahl(v))
        gs[g].draw(pen)
        d = pen.getCommands()
        # Prüfung gegen die Metadaten: Umrisskasten
        bb = meta['glyphBBoxes'][name]
        from fontTools.pens.boundsPen import BoundsPen
        bp = BoundsPen(gs); gs[g].draw(bp)
        x0, y0, x1, y1 = [v / 250.0 for v in bp.bounds]
        soll = [bb['bBoxSW'][0], bb['bBoxSW'][1], bb['bBoxNE'][0], bb['bBoxNE'][1]]
        if max(abs(a - b) for a, b in zip([x0, y0, x1, y1], soll)) > 0.02:
            sys.exit('Umrisskasten von %s weicht von den Metadaten ab: %s gegen %s' % (name, [x0, y0, x1, y1], soll))
        eintrag = {'d': d, 'b': [round(v, 3) for v in soll], 'w': meta['glyphAdvanceWidths'][name]}
        if name in ANKER:
            anker = meta['glyphsWithAnchors'].get(name, {})
            eintrag['a'] = {k: anker[k] for k in ANKER[name]}
        out[name] = eintrag
    gravur = {k: meta['engravingDefaults'][k] for k in ENGRAVING if k in meta['engravingDefaults']}
    daten = {'quelle': 'Bravura %s (SMuFL), Steinberg Media Technologies GmbH, SIL Open Font License 1.1' % meta['fontVersion'],
             'einheit': 250, 'gravur': gravur, 'glyphen': out}
    text = json.dumps(daten, ensure_ascii=False, separators=(',', ':'))
    block = ANFANG + ' (erzeugt von docs/medien-quellen/notenschrift/glyphen.py, nicht von Hand ändern) */\n' \
            '/* Notenschrift Bravura 1.482 (SMuFL), © Steinberg Media Technologies GmbH, SIL Open Font License 1.1; Lizenztext: docs/medien-quellen/notenschrift/OFL.txt. */\n' \
            'const NOTENSCHRIFT=' + text + ';\n' + ENDE
    if '--einsetzen' in sys.argv:
        ziel = os.path.join(WURZEL, 'ansicht', 'notenbild.js')
        quelle = open(ziel, encoding='utf-8').read()
        m = re.search(re.escape(ANFANG) + r'.*?' + re.escape(ENDE), quelle, re.S)
        if not m:
            sys.exit('Marke fehlt in ansicht/notenbild.js: ' + ANFANG)
        open(ziel, 'w', encoding='utf-8').write(quelle[:m.start()] + block + quelle[m.end():])
        print('geschrieben: %s (%d Bytes Daten)' % (ziel, len(text.encode('utf-8'))), file=sys.stderr)
    else:
        print(block)
    print('%d Zeichen, %d Bytes' % (len(out), len(text.encode('utf-8'))), file=sys.stderr)


if __name__ == '__main__':
    main()
