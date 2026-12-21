"use strict";
/* Bewegung ohne Zutun des Kindes (2.2.2 Pausieren, Beenden, Ausblenden; 2.3.3 Bewegung durch Interaktion AAA; 2.3.1 Blitze; Systemeinstellung „Bewegung reduzieren“):
   Je Zustand mit prefers-reduced-motion „no-preference“ und „reduce“: (a) laufende CSS-Animationen und Übergänge (document.getAnimations) nach 1 s und nach 7 s, mit Dauer und Wiederholungen;
   (b) Bildschirmfotos nach 6 s und nach 9 s ohne jede Eingabe, Anteil der geänderten Bildpunkte (Wert > 0 heißt: etwas bewegt sich von selbst, auch per Skript, Canvas oder SVG);
   (c) schnelle Wiederholungen: Animationen mit Periode unter 0,34 s (mehr als drei Wechsel je Sekunde). Alle Zustände mit Ton aus. */
const { ueberZustaende } = require('../lauf');
const ANIM = () => document.getAnimations().map(a => {
  const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}, e = a.effect && a.effect.target;
  return { typ: a.constructor.name, name: a.animationName || a.transitionProperty || a.id || '', ziel: e ? (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.getAttribute && e.getAttribute('class') ? '.' + String(e.getAttribute('class')).split(' ')[0] : '')) : '', dauerMs: t.duration, wiederholungen: t.iterations === Infinity ? 'unendlich' : t.iterations, zustand: a.playState };
}).filter(a => a.zustand === 'running');
const DIFF = async ([a, b]) => {
  const lade = async (s) => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0); return x.getImageData(0, 0, bm.width, bm.height); };
  const A = await lade(a), B = await lade(b); let n = 0;
  for (let i = 0; i < A.data.length; i += 4) if (Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]) > 30) n++;
  return { geaendert: n, anteil: +(n / (A.data.length / 4)).toFixed(4) };
};
module.exports = async function (browser) {
  const aus = {};
  for (const rm of ['no-preference', 'reduce']) {
    console.log(' reducedMotion', rm);
    aus[rm] = await ueberZustaende(browser, async (page) => {
      await page.waitForTimeout(900);
      const a1 = await page.evaluate(ANIM);
      await page.waitForTimeout(5500);
      const b1 = (await page.screenshot()).toString('base64');
      await page.waitForTimeout(3000);
      const b2 = (await page.screenshot()).toString('base64');
      const a7 = await page.evaluate(ANIM);
      const d = await page.evaluate(DIFF, [b1, b2]);
      const gruppiert = (l) => { const m = new Map(); for (const x of l) { const k = [x.typ, x.name, x.ziel, x.wiederholungen].join('|'); const g = m.get(k) || { typ: x.typ, name: x.name, ziel: x.ziel, wiederholungen: x.wiederholungen, anzahl: 0, dauerMinMs: Infinity, dauerMaxMs: 0 }; g.anzahl++; g.dauerMinMs = Math.min(g.dauerMinMs, +x.dauerMs || 0); g.dauerMaxMs = Math.max(g.dauerMaxMs, +x.dauerMs || 0); m.set(k, g); } return [...m.values()]; };
      const lang = a7.filter(x => x.wiederholungen === 'unendlich' || (+x.dauerMs * +x.wiederholungen > 5000));
      const schnell = a7.concat(a1).filter(x => x.wiederholungen !== 1 && +x.dauerMs < 340 && x.typ === 'CSSAnimation');
      return { animationenNach1s: gruppiert(a1), animationenNach7s: gruppiert(a7), unendlichOderLaenger5s: gruppiert(lang), schnelleWiederholung: gruppiert(schnell), bildAenderungOhneEingabe: d };
    }, { kontext: { reducedMotion: rm } });
  }
  return aus;
};
