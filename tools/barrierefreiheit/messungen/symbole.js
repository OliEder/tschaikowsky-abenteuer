"use strict";
/* Bedienelemente ohne Wort (nur Symbol, Emoji, Pfeil, Bild): Erkennt man sie als Bedienelement? (1.4.11 Nicht-Text-Kontrast AA: 3:1 für Teile von Bedienelementen, die man zum Erkennen braucht.)
   Gemessen am Bildschirmfoto: Farbe des Randes (2 Pixel innen am Rahmen) und der Füllung (Mitte nahe dem Rand) gegen die Farbe 5 Pixel außerhalb, je an acht Stellen; das größere Verhältnis zählt.
   Das Symbol selbst (Emoji) lässt sich nicht als Farbpaar messen; es steht im Bericht als „nicht gemessen“. */
const { ueberZustaende } = require('../lauf');
const RECHNEN = async ([bild, liste]) => {
  const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + bild)).blob());
  const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0);
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const L = (p) => 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2]);
  const k = (a, b) => { const A = L(a) + 0.05, B = L(b) + 0.05; return Math.max(A, B) / Math.min(A, B); };
  const px = (X, Y) => { X = Math.max(0, Math.min(bm.width - 1, Math.round(X))); Y = Math.max(0, Math.min(bm.height - 1, Math.round(Y))); return x.getImageData(X, Y, 1, 1).data; };
  return liste.map(t => {
    const pts = [[.2, 0], [.5, 0], [.8, 0], [.2, 1], [.5, 1], [.8, 1], [0, .5], [1, .5]], rand = [], fuell = [];
    for (const [fx, fy] of pts) {
      const X = t.x + t.w * fx, Y = t.y + t.h * fy, ax = fx === 0 ? -5 : fx === 1 ? 5 : 0, ay = fy === 0 ? -5 : fy === 1 ? 5 : 0;
      const aussen = px(X + ax, Y + ay), innen = px(X - Math.sign(ax) * 2, Y - Math.sign(ay) * 2), mitte = px(X - Math.sign(ax) * 8, Y - Math.sign(ay) * 8);
      rand.push(k(innen, aussen)); fuell.push(k(mitte, aussen));
    }
    const med = (a) => a.sort((p, q) => p - q)[Math.floor(a.length / 2)];
    return { sel: t.sel, name: t.name, rand: +med(rand).toFixed(2), fuellung: +med(fuell).toFixed(2) };
  });
};
module.exports = async function (browser) {
  return ueberZustaende(browser, async (page) => {
    const liste = await page.evaluate(() => window.__bf.ziele().filter(t => !/[\p{L}\p{N}]/u.test(document.querySelector('*') ? '' : '') ).map(t => t));
    const symbole = await page.evaluate(() => [...document.querySelectorAll(window.__bf.SEL)].filter(window.__bf.sichtbar).filter(e => !/[\p{L}\p{N}]/u.test(e.textContent.trim().replace(/[✕▶⏭]/g, '')) && !e.closest('svg')).map(e => { const r = e.getBoundingClientRect(); return { sel: window.__bf.sel(e), name: window.__bf.name(e).slice(0, 40), x: r.x, y: r.y, w: r.width, h: r.height }; }));
    if (!symbole.length) return { symbole: [] };
    const bild = (await page.screenshot()).toString('base64');
    const m = await page.evaluate(RECHNEN, [bild, symbole]);
    return { symbole: m.map(s => ({ ...s, unter3: Math.max(s.rand, s.fuellung) < 3 })) };
  });
};
