"use strict";
/* Fenstergrößen und Ausrichtung in jedem Zustand: Reflow bei 320 CSS-Pixel Breite (1.4.10; ein Fenster von 1280 Pixel bei 400 % Zoom ist 320 × 256 groß), Zoom auf 200 % (1.4.4; 1180 × 820 wird 590 × 410),
   Hochformat am Tablet (820 × 1180) und am Telefon (390 × 844), Telefon quer (844 × 390) (1.3.4). Gemessen werden: waagrechtes Blättern der Seite, Bedienelemente, die auch nach scrollIntoView nicht ganz im Fenster liegen,
   der Hinweis „Bitte das Gerät drehen“ (#rot) und Fenster (.ov2), deren Inhalt abgeschnitten wird. Je Profil ein Bildschirmfoto der Zustände in BILDER (nur wenn --bilder angegeben). */
const { ueberZustaende } = require('../lauf');
const PROFILE = {
  reflow_320: { viewport: { width: 320, height: 256 } },
  zoom_200: { viewport: { width: 590, height: 410 } },
  tablet_hoch: { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true },
  telefon_hoch: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  telefon_quer: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
};
const MESS = () => {
  const de = document.documentElement, vw = innerWidth, vh = innerHeight;
  const rot = document.getElementById('rot'), rotSichtbar = !!rot && getComputedStyle(rot).display !== 'none';
  const ziele = [...document.querySelectorAll(window.__bf.SEL)].filter(window.__bf.sichtbar);
  let abgeschnitten = [], unerreichbar = [];
  for (const e of ziele) {
    e.scrollIntoView({ block: 'center', inline: 'center' });
    const r = window.__bf.flaeche(e);
    const aussen = r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1;
    const ganzAussen = r.right < 0 || r.bottom < 0 || r.left > vw || r.top > vh;
    const m = { sel: window.__bf.sel(e), name: window.__bf.name(e).slice(0, 40), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    if (ganzAussen) unerreichbar.push(m); else if (aussen && r.width <= vw && r.height <= vh) abgeschnitten.push(m);
  }
  window.scrollTo(0, 0);
  const fenster = [...document.querySelectorAll('.ov2')].map(o => {
    const kasten = o.querySelector('.mbox,.et,.ab,.buch') || o;
    const cs = getComputedStyle(kasten), b = kasten.getBoundingClientRect();
    const blaettert = /auto|scroll/.test(getComputedStyle(o).overflowY) && o.scrollHeight > o.clientHeight + 1;   // das Fenster (Überlagerung) lässt sich senkrecht blättern: Inhalt unten ist erreichbar
    let verdeckt = 0; for (const k of kasten.querySelectorAll('button,[tabindex]')) { if (!window.__bf.sichtbar(k)) continue; const r = k.getBoundingClientRect(); if (r.bottom > vh + 1 || r.right > vw + 1 || r.top < -1 || r.left < -1) verdeckt++; }
    return { klasse: o.className.slice(0, 40), fensterBlaettert: blaettert, scrollbar: kasten.scrollHeight > kasten.clientHeight + 1 && /auto|scroll/.test(cs.overflowY), abgeschnittenOhneScroll: !blaettert && kasten.scrollHeight > kasten.clientHeight + 1 && !/auto|scroll/.test(cs.overflowY), ausserhalbDesFensters: blaettert ? 0 : Math.round(Math.max(0, b.bottom - vh) + Math.max(0, -b.top)), bedienelementeAusserhalb: blaettert ? 0 : verdeckt };
  });
  return { dokumentBreit: Math.max(0, de.scrollWidth - vw), dokumentHoch: Math.max(0, de.scrollHeight - vh), hinweisDrehen: rotSichtbar, anzahlZiele: ziele.length, abgeschnitten: abgeschnitten.slice(0, 8), abgeschnittenZahl: abgeschnitten.length, unerreichbar: unerreichbar.slice(0, 8), unerreichbarZahl: unerreichbar.length, fenster };
};
module.exports = async function (browser) {
  const aus = {};
  for (const [pn, kontext] of Object.entries(PROFILE)) {
    console.log(' Profil', pn);
    aus[pn] = await ueberZustaende(browser, async (page) => {
      await page.waitForTimeout(400);
      await page.evaluate(() => { const s = document.getElementById('bfrot'); if (s) s.remove(); });   // der Hinweis „Bitte das Gerät drehen“ wirkt jetzt wie für ein Kind
      await page.waitForTimeout(200);
      const m = await page.evaluate(MESS);
      // „Trotzdem spielen“ drücken, wenn der Hinweis da ist, und noch einmal messen
      if (m.hinweisDrehen) {
        await page.locator('#anyway').click().catch(() => {});
        await page.waitForTimeout(400);
        m.nachTrotzdem = await page.evaluate(MESS);
      }
      return m;
    }, { kontext, vorher: (ctx) => ctx.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.id = 'bfrot'; s.textContent = '#rot{display:none!important}'; document.head.appendChild(s); }); }) });
  }
  return aus;
};
