#!/usr/bin/env node
/* Pegel der Aufnahmen und der Einzeltöne messen und als Tabelle PEGEL in ansicht/notenspiel/rein.js schreiben (zwischen „pegel:anfang“ und „pegel:ende“, erzeugt, nicht von Hand ändern).
   Aufruf: node werkstatt/takt/pegel.js            schreibt die Tabelle
           node werkstatt/takt/pegel.js --pruefen   prüft, ob die Tabelle in rein.js zu den Dateien passt (Exit 1, wenn nicht); ohne ffmpeg und python3 mit numpy kein Lauf
   Messung (für Aufnahmen und Einzeltöne gleich): Die Datei wird mit ffmpeg zu Mono, 22,05 kHz, Gleitkomma entschlüsselt; in Fenstern von 50 ms wird die Leistung gemessen; „aktiv“ sind die Fenster,
   die höchstens 30 dB unter dem lautesten Fenster liegen (so zählt bei einem Einzelton der Klang, nicht das lange Ausklingen, bei einer Aufnahme die Musik, nicht die Stille am Anfang und Ende).
   Aufnahmen: Pegel = Effektivwert (RMS) der aktiven Fenster in dB gegen Vollaussteuerung (dBFS), Spitze = größter Betrag in dBFS (Musik zählt über ihre Dauer).
   Einzeltöne: Pegel = Momentanpegel, der Effektivwert des lautesten Stücks von 400 ms (ein Ton zählt, solange man ihn hört, nicht über sein langes Ausklingen; so ist auch die Lautheitsnormierung der Töne in audio/spiel/index.json
   gebildet), Spitze wie oben. Je Instrument (Ordner in audio/spiel/): Leistungsmittel der Einzeltöne, beim Schlagwerk (Tamburin, Triangel) zusätzlich je Einzelton (tamburin/schlag und so weiter). Auf 0,1 dB gerundet. */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const wurzel = path.join(__dirname, '../..'), ZIEL = path.join(wurzel, 'ansicht/notenspiel/rein.js');
const A = '/* pegel:anfang', E = '/* pegel:ende */';

const PY = `
import sys, numpy as np
x = np.frombuffer(sys.stdin.buffer.read(), dtype='<f4')
sr = 22050; w = int(sr * .05); n = len(x) // w
if n == 0: print('-120 -120 -120'); sys.exit()
f = x[:n * w].reshape(n, w); p = (f ** 2).mean(axis=1)
lim = p.max() * 10 ** (-30 / 10)
akt = p[p >= lim]
rms = 10 * np.log10(akt.mean()) if akt.size and akt.mean() > 0 else -120
sp = 20 * np.log10(max(np.abs(x).max(), 1e-9))
k = 8; mom = max(10 * np.log10(max(p[i:i + k].mean(), 1e-12)) for i in range(max(1, n - k + 1)))
print('%.4f %.4f %.4f' % (rms, sp, mom))
`;
function messe(datei) {
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', datei, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  const [rms, spitze, momentan] = execFileSync('python3', ['-I', '-c', PY], { input: pcm }).toString().trim().split(/\s+/).map(Number);
  return { rms, spitze, momentan };
}
const r1 = x => Math.round(x * 10) / 10;
const lies = (ordner) => fs.readdirSync(ordner, { withFileTypes: true }).flatMap(d => d.isDirectory() ? lies(path.join(ordner, d.name)) : d.name.endsWith('.mp3') ? [path.join(ordner, d.name)] : []);

function tabelle() {
  const aufn = {};
  for (const f of lies(path.join(wurzel, 'audio/stuecke')).sort()) {
    const m = messe(f); aufn[path.relative(path.join(wurzel, 'audio/stuecke'), f)] = [r1(m.rms), r1(m.spitze)];
  }
  const instr = {}, ein = {};
  for (const f of lies(path.join(wurzel, 'audio/spiel')).sort()) {
    const rel = path.relative(path.join(wurzel, 'audio/spiel'), f).split(path.sep), ordner = rel[0], ton = rel[1].replace('.mp3', '');
    const m = messe(f);
    (ein[ordner] = ein[ordner] || []).push({ ton, rms: m.momentan, spitze: m.spitze });
  }
  const mittel = l => 10 * Math.log10(l.reduce((a, x) => a + Math.pow(10, x.rms / 10), 0) / l.length);
  for (const [o, l] of Object.entries(ein)) {
    instr[o] = [r1(mittel(l)), r1(Math.max(...l.map(x => x.spitze)))];
    if (o === 'tamburin' || o === 'triangel') for (const x of l) instr[o + '/' + x.ton] = [r1(x.rms), r1(x.spitze)];   // Schlagwerk auch je Einzelton (Klick, Schlag, Schüttler)
  }
  return { aufnahmen: aufn, instrumente: instr };
}
const block = t => `${A} (erzeugt von werkstatt/takt/pegel.js, nicht von Hand ändern): [RMS der aktiven Fenster, Spitze] in dBFS */\nconst PEGEL=${JSON.stringify(t).replace(/\],"/g, '],\n  "').replace(/^\{"aufnahmen":\{/, '{aufnahmen:{\n  ').replace(/\},"instrumente":\{/, '},\n instrumente:{\n  ')};\n${E}`;
function schreibe(text) {
  const s = fs.readFileSync(ZIEL, 'utf8'), a = s.indexOf(A), b = s.indexOf(E);
  if (a < 0 || b < 0) throw new Error('Marken pegel:anfang und pegel:ende fehlen in ' + ZIEL);
  return s.slice(0, a) + text + s.slice(b + E.length);
}
if (require.main === module) {
  const t = tabelle();
  if (process.argv.includes('--pruefen')) {
    const alt = fs.readFileSync(ZIEL, 'utf8');
    if (schreibe(block(t)) !== alt) { console.error('Die Tabelle PEGEL in rein.js passt nicht zu den Dateien: node werkstatt/takt/pegel.js'); process.exit(1); }
    console.log('Die Tabelle PEGEL ist aktuell (' + Object.keys(t.aufnahmen).length + ' Aufnahmen, ' + Object.keys(t.instrumente).length + ' Einträge).');
  } else {
    fs.writeFileSync(ZIEL, schreibe(block(t)));
    console.log('Tabelle PEGEL geschrieben: ' + Object.keys(t.aufnahmen).length + ' Aufnahmen, ' + Object.keys(t.instrumente).length + ' Einträge der Instrumente.');
  }
}
module.exports = { messe, tabelle };
