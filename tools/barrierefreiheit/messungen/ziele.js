"use strict";
/* Zielgrößen (WCAG 2.5.8 AA: 24 × 24 CSS-Pixel, 2.5.5 AAA: 44 × 44) aller sichtbaren Bedienelemente in allen Zuständen, bei zwei Fenstergrößen.
   Ausnahme „Abstand“ (2.5.8): Ein Ziel unter 24 px gilt als erfüllt, wenn ein Kreis von 24 px Durchmesser um seine Mitte kein anderes Ziel berührt (hier genähert mit den Rahmen der anderen Ziele). */
const { ueberZustaende } = require('../lauf');
const PROFILE = { tablet: { viewport: { width: 1180, height: 820 } }, telefon_quer: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } };
module.exports = async function (browser) {
  const ausgabe = {};
  for (const [pn, kontext] of Object.entries(PROFILE)) {
    ausgabe[pn] = await ueberZustaende(browser, async (page) => {
      const z = await page.evaluate(() => window.__bf.ziele());
      const d = 24, ausserhalb = (a, b) => { // Kreis (Mitte a, Radius 12) trifft Rahmen b?
        const cx = a.x + a.w / 2, cy = a.y + a.h / 2, nx = Math.max(b.x, Math.min(cx, b.x + b.w)), ny = Math.max(b.y, Math.min(cy, b.y + b.h));
        return Math.hypot(cx - nx, cy - ny) >= d / 2;
      };
      const klein = z.filter(t => t.w < 24 || t.h < 24).map(t => ({ ...t, abstandAusnahme: z.every(o => o === t || ausserhalb(t, o)) }));
      const mittel = z.filter(t => (t.w < 44 || t.h < 44) && !(t.w < 24 || t.h < 24));
      const r = (t) => ({ sel: t.sel, rolle: t.rolle, name: t.name, w: Math.round(t.w * 10) / 10, h: Math.round(t.h * 10) / 10, ...(t.abstandAusnahme !== undefined ? { abstandAusnahme: t.abstandAusnahme } : {}) });
      return { anzahl: z.length, unter24: klein.map(r), von24bis44: mittel.map(r), min: z.length ? Math.round(Math.min(...z.map(t => Math.min(t.w, t.h))) * 10) / 10 : null };
    }, { kontext });
  }
  return ausgabe;
};
