/* Hilfen der Browser-Tests von Akt 3 (Stand nach Akt 2, Start, Bausteine). */
const { test, expect } = require('@playwright/test');
const { PRUEFUNG } = require('./basis');
const { RAEUME, KOMBI, KARTE, START, ZIEL, ZIEL_AKT3 } = require('../../../raeume.js');
let startCache = null;
/* Ein echter Stand am Ende von Akt 2: Ziel von Akt 2 erreicht, akt2_ende gesetzt, das Kind im Arbeitszimmer (dort endet der Hauptlauf); unter den
   passenden Zuständen der mit dem meisten Vorwissen (fest gewählt, nicht zufällig). */
function standNachAkt2() {
  if (startCache) return startCache;
  const lauf = PRUEFUNG.loesbar(RAEUME, KOMBI, START, ZIEL, { karte: KARTE, max: 50000, alle: true, halt: z => !!z.flaggen.akt2_ende });
  const da = lauf.alle.filter(z => z.flaggen.akt2_ende && z.raum === 'arbeitszimmer' && !z.flaggen.auftrag3);
  if (!da.length) throw new Error('der Suchlauf kennt keinen Stand am Ende von Akt 2');
  da.sort((a, b) => Object.keys(b.flaggen).length - Object.keys(a.flaggen).length || JSON.stringify(a).localeCompare(JSON.stringify(b)));
  startCache = { ...da[0], spieler: 'maedchen' };
  return startCache;
}
module.exports = { RAEUME, KOMBI, KARTE, START, ZIEL, ZIEL_AKT3, startCache, standNachAkt2 };
