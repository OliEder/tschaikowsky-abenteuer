/* Hilfen der Browser-Tests von Akt 4 (Stand nach Akt 3, Start, Loge). */
const { test, expect } = require('@playwright/test');
const { PRUEFUNG } = require('./basis');
const { RAEUME, KOMBI, KARTE, START, ZIEL, AKTE } = require('../../../raeume.js');
let startCache = null;
/* Ein echter Stand am Ende von Akt 3: der Suchlauf von Akt 3 (vom Ende von Akt 2 aus), Zustand mit akt3_ende; unter den passenden der mit dem meisten Vorwissen
   (fest gewählt, nicht zufällig). */
function standNachAkt3() {
  if (startCache) return startCache;
  const l2 = PRUEFUNG.loesbar(RAEUME, KOMBI, START, ZIEL, { karte: KARTE, max: 50000, alle: true, halt: z => !!z.flaggen.akt2_ende });
  const z2 = l2.alle.filter(z => z.flaggen.akt2_ende && z.raum === 'arbeitszimmer' && !z.flaggen.auftrag3).sort((a, b) => Object.keys(b.flaggen).length - Object.keys(a.flaggen).length || JSON.stringify(a).localeCompare(JSON.stringify(b)))[0];
  const lauf = PRUEFUNG.loesbar(RAEUME, KOMBI, z2, z => !!z.flaggen.akt3_ende, { karte: KARTE, max: 50000, alle: true, halt: z => !!z.flaggen.akt3_ende });
  const da = lauf.alle.filter(z => z.flaggen.akt3_ende && !z.flaggen.auftrag4);
  if (!da.length) throw new Error('der Suchlauf kennt keinen Stand am Ende von Akt 3');
  da.sort((a, b) => Object.keys(b.flaggen).length - Object.keys(a.flaggen).length || JSON.stringify(a).localeCompare(JSON.stringify(b)));
  startCache = { ...da[0], spieler: 'maedchen' };
  return startCache;
}
/* Loge und Lager an einem gesetzten Stand: alles Nötige da, das Kind sitzt in der Loge */
const STUECKE = ['ouverture', 'marsch', 'arabisch', 'chinesisch', 'trepak', 'rohrfloeten', 'walzer', 'zuckerfee'];
const logeStand = () => {
  const s = standNachAkt3(), f = { ...s.flaggen, auftrag4: true, buehnenbild_steht: true, loge_frei: true, finale: true };
  for (const m of STUECKE) { f['kennt:' + m] = true; delete f['prog_gehoert:' + m]; } // wie nach Akt 3: früher gehört (gehoert:), in der Loge noch nichts
  return { ...s, raum: 'loge', pos: [20, 90], flaggen: f };
};
module.exports = { RAEUME, KOMBI, KARTE, START, ZIEL, AKTE, startCache, standNachAkt3, STUECKE, logeStand };
