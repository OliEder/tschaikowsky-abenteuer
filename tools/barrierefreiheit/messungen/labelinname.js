"use strict";
/* Beschriftung im Namen (2.5.3 Label in Name, Stufe A): Enthält der zugängliche Name (aria-label, aria-labelledby) eines Bedienelements den sichtbaren Text? Sprachsteuerung sagt, was sie sieht.
   Verglichen wird ohne Symbole und Satzzeichen, ohne Groß- und Kleinschreibung. Nur Elemente mit sichtbaren Buchstaben und einem abweichenden Namen werden gemeldet.
   Dazu 3.2.4 (gleiche Funktion, gleiche Bezeichnung): alle Namen gleicher Elemente (id, data-a) über die Zustände zusammengetragen, wo ein Name abweicht. */
const { ueberZustaende } = require('../lauf');
module.exports = async function (browser) {
  const erg = await ueberZustaende(browser, async (page) => {
    return page.evaluate(() => {
      const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
      const aus = [], alle = [];
      for (const e of document.querySelectorAll(window.__bf.SEL)) {
        if (!window.__bf.sichtbar(e) || e.closest('svg')) continue;
        const sichtbarText = norm([...e.childNodes].map(n => n.nodeType === 3 ? n.nodeValue : (n.nodeType === 1 && !n.closest('[aria-hidden=true]') && !n.matches('img,svg') ? n.textContent : '')).join(' '));
        const name = norm(window.__bf.name(e));
        const hatAria = e.hasAttribute('aria-label') || e.hasAttribute('aria-labelledby');
        const key = e.id ? '#' + e.id : (e.dataset && (e.dataset.a || e.dataset.aktion)) ? '[' + (e.dataset.a || e.dataset.aktion) + ']' : null;
        if (key) alle.push({ key, name: window.__bf.name(e).slice(0, 60) });
        if (hatAria && /\p{L}/u.test(sichtbarText) && !name.includes(sichtbarText)) aus.push({ sel: window.__bf.sel(e), sichtbar: sichtbarText.slice(0, 40), name: window.__bf.name(e).slice(0, 80) });
      }
      return { abweichend: aus, bezeichnungen: alle };
    });
  });
  // gleiche Funktion, verschiedene Namen
  const m = new Map();
  for (const z of Object.values(erg)) for (const b of z.bezeichnungen || []) { const s = m.get(b.key) || new Set(); s.add(b.name); m.set(b.key, s); }
  for (const z of Object.values(erg)) delete z.bezeichnungen;
  erg.__gleicheKennungVerschiedeneNamen = [...m.entries()].filter(([, s]) => s.size > 1).map(([k, s]) => ({ kennung: k, namen: [...s].slice(0, 6) }));
  return erg;
};
