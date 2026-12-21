"use strict";
/* Selbst gemessene Prüfungen der Barrierefreiheit (ergänzt pruefe.js, das axe laufen lässt).
   Aufruf: node tools/barrierefreiheit/messen.js <modul[,modul…]|alle> [--port 8140] [--nur zustand,zustand]
   Module liegen in tools/barrierefreiheit/messungen/<modul>.js; das Ergebnis jedes Moduls steht in docs/barrierefreiheit/messung-<modul>-2026-12-21.json.
   Der Server muss laufen (python3 -m http.server 8140 --bind 127.0.0.1 im Hauptordner). Kein Teil von npm test. */
const fs = require('node:fs');
const path = require('node:path');
const { starteBrowser } = require('./lauf');
const DIR = path.join(__dirname, 'messungen'), AUS = path.join(__dirname, '..', '..', 'docs', 'barrierefreiheit');
const alle = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3));
const wahl = (process.argv[2] || 'alle') === 'alle' ? alle : process.argv[2].split(',');
(async () => {
  const browser = await starteBrowser();
  fs.mkdirSync(AUS, { recursive: true });
  for (const m of wahl) {
    const t0 = Date.now();
    const erg = await require(path.join(DIR, m))(browser);
    const datei = path.join(AUS, `messung-${m}-2026-12-21.json`);
    if (process.argv.includes('--nur')) console.log(JSON.stringify(erg, null, 1).slice(0, 6000));
    else fs.writeFileSync(datei, JSON.stringify({ erzeugt: new Date().toISOString(), modul: m, daten: erg }, null, 1));
    console.log(`${m}: fertig in ${Math.round((Date.now() - t0) / 1000)} s` + (process.argv.includes('--nur') ? '' : ' -> ' + path.relative(process.cwd(), datei)));
  }
  await browser.close();
})();
