"use strict";
/* Fokusreihenfolge der Orte im Raum (2.4.3 Fokusreihenfolge, 1.3.2 Sinnvolle Reihenfolge): In welcher Reihenfolge erreicht die Tab-Taste die Orte, und wie passt das zur Lage im Bild?
   Gemessen: Mitte jedes Orts (x, y) in Tab-Reihenfolge; Anteil der Paare, die gegen die Richtung links → rechts laufen (0 % = ganz von links nach rechts, 50 % = beliebig). */
const { neuerKontext } = require('../lauf');
const { imRaum, AKT2 } = require('../zustaende');
const { BF } = require('../seite-hilfen');
module.exports = async function (browser) {
  const aus = {};
  for (const [raum, flaggen] of [['foyer', { pip_da: true, zehn_uhr: true }], ['markt', { zehn_uhr: true }], ['ballettsaal', AKT2], ['buchladen', { zehn_uhr: true }], ['arbeitszimmer', { zehn_uhr: true }], ['zuschauerraum', AKT2], ['teestube', { ...AKT2 }], ['hafen', AKT2]]) {
    const ctx = await neuerKontext(browser, {}), page = await ctx.newPage();
    try {
      await imRaum(page, raum, flaggen); await page.addScriptTag({ content: BF });
      const orte = await page.evaluate(() => [...document.querySelectorAll('#spl [data-id]')].filter(e => e.getAttribute('tabindex') !== '-1' && window.__bf.sichtbar(e)).map(e => { const r = window.__bf.flaeche(e); return { name: e.getAttribute('aria-label'), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; }));
      let gegen = 0, paare = 0; for (let i = 0; i < orte.length; i++) for (let j = i + 1; j < orte.length; j++) { paare++; if (orte[i].x > orte[j].x) gegen++; }
      aus[raum] = { anzahl: orte.length, gegenDieRichtungProzent: paare ? Math.round(100 * gegen / paare) : 0, reihenfolge: orte.map(o => `${o.name} (x=${o.x})`) };
    } catch (e) { aus[raum] = { fehler: e.message.split('\n')[0] }; }
    await ctx.close();
  }
  return aus;
};
