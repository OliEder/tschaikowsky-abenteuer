"use strict";
/* Textabstände (1.4.12 AA): Zeilenhöhe 1,5, Absatzabstand 2, Buchstabenabstand 0,12, Wortabstand 0,16 (je mal Schriftgröße), mit !important über alles gelegt, wie das übliche Stylesheet des W3C.
   Gemessen vor und nach dem Anlegen: Textknoten, die aus einem abschneidenden Vorfahren (overflow nicht visible) herausragen (abgeschnittener Text), und Bedienelemente, deren Text aus dem Rahmen ragt oder überlappt.
   Nur NEU abgeschnittene Texte zählen als Befund. Fenster 1180 × 820 und Telefon quer 844 × 390. */
const { ueberZustaende } = require('../lauf');
const STIL = '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p,.note,li{margin-bottom:2em!important}';
const MESS = () => {
  const aus = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!t || !/[\p{L}\p{N}]/u.test(t)) continue;
    const e = n.parentElement; if (!e || e.closest('[inert],[hidden],script,style,defs') || !window.__bf.sichtbar(e.closest('svg') ? e.closest('svg') : e)) continue;
    if (e.closest('svg')) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width < 1) continue;
    let weg = 0;
    for (let p = e; p && p !== document.documentElement; p = p.parentElement) {
      const cs = getComputedStyle(p); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const b = p.getBoundingClientRect();
      const ueber = Math.max(0, b.left - r.left) + Math.max(0, r.right - b.right) + Math.max(0, b.top - r.top) + Math.max(0, r.bottom - b.bottom);
      if (ueber > 2 && !/auto|scroll/.test(cs.overflowY + cs.overflowX)) { weg = Math.max(weg, ueber); }
    }
    if (weg) aus.push({ text: t.slice(0, 40), sel: window.__bf.sel(e), px: Math.round(weg) });
  }
  // Bedienelemente: Text ragt über den eigenen Rahmen
  const knoepfe = [...document.querySelectorAll('button,a,summary,.opt')].filter(window.__bf.sichtbar).filter(b => b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2).map(b => ({ sel: window.__bf.sel(b), name: window.__bf.name(b).slice(0, 40), ueberstand: [b.scrollWidth - b.clientWidth, b.scrollHeight - b.clientHeight] }));
  return { abgeschnitten: aus, knopfTextZuGross: knoepfe };
};
module.exports = async function (browser) {
  const aus = {};
  for (const [pn, kontext] of Object.entries({ tablet: { viewport: { width: 1180, height: 820 } }, telefon_quer: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } })) {
    aus[pn] = await ueberZustaende(browser, async (page) => {
      const vor = await page.evaluate(MESS);
      await page.addStyleTag({ content: STIL }); await page.waitForTimeout(300);
      const nach = await page.evaluate(MESS);
      const kennung = (x) => x.sel + '|' + x.text;
      const alt = new Set(vor.abgeschnitten.map(kennung)), altK = new Set(vor.knopfTextZuGross.map(x => x.sel + x.name));
      return { vorher: vor.abgeschnitten.length, nachher: nach.abgeschnitten.length, neuAbgeschnitten: nach.abgeschnitten.filter(x => !alt.has(kennung(x))).slice(0, 10), knopfTextNeu: nach.knopfTextZuGross.filter(x => !altK.has(x.sel + x.name)).slice(0, 10) };
    }, { kontext });
  }
  return aus;
};
