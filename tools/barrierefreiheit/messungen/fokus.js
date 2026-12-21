"use strict";
/* Fokus mit der Tab-Taste in jedem Zustand: Reihenfolge, Zahl der Stationen, Namen, sichtbarer Fokus (2.4.7), Aussehen des Fokus (2.4.13: Fläche und Kontrast gemessen aus Bildschirmfotos
   vor und nach dem Fokus), verdeckter Fokus (2.4.11), Fokusfalle (2.1.2: verlässt der Fokus ein offenes Fenster?), Escape (schließt es?).
   Gemessen wird mit echten Tastendrücken (page.keyboard). Zahlen in CSS-Pixeln. */
const { ueberZustaende } = require('../lauf');

/* zwei PNG-Bilder (base64) im Browser vergleichen: Zahl der geänderten Bildpunkte, mittleres und kleinstes Kontrastverhältnis der geänderten Punkte (Fokus an gegen Fokus aus) */
const DIFF = async ([a, b, skala]) => {
  const lade = async (s) => { const bl = await (await fetch('data:image/png;base64,' + s)).blob(); const bm = await createImageBitmap(bl); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d'); x.drawImage(bm, 0, 0); return x.getImageData(0, 0, bm.width, bm.height); };
  const A = await lade(a), B = await lade(b);
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
  let n = 0, n3 = 0; const k = [];
  for (let i = 0; i < A.data.length; i += 4) {
    const d = Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]);
    if (d > 24) { n++; const x = lum(A.data, i), y = lum(B.data, i); const q = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); k.push(q); if (q >= 3) n3++; }
  }
  k.sort((p, q) => p - q);
  return { geaendert: Math.round(n / (skala * skala)), geaendert3zu1: Math.round(n3 / (skala * skala)), kontrastMedian: k.length ? +k[Math.floor(k.length / 2)].toFixed(2) : 0, kontrastP90: k.length ? +k[Math.floor(k.length * 0.9)].toFixed(2) : 0, kontrastMax: k.length ? +k[k.length - 1].toFixed(2) : 0 };
};

const FOKUSINFO = () => {
  const e = document.activeElement;
  if (!e || e === document.body || e === document.documentElement) return { kein: true };
  const cs = getComputedStyle(e), r = (e.querySelector && e.querySelector(':scope > circle.treffer') || e).getBoundingClientRect();
  const dlg = [...document.querySelectorAll('[role=dialog],.ov2')].filter(d => d.getBoundingClientRect().width > 0 && getComputedStyle(d).display !== 'none' && d.id !== 'rot');
  const oben = dlg.length ? dlg[dlg.length - 1] : null;
  const m = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  const f = (a, b) => [r.x + r.width * a, r.y + r.height * b], svgForm = !!e.closest('svg') && !e.querySelector(':scope > circle.treffer'), punkte = (svgForm ? [[m.x, m.y]] : [f(.25, .25), f(.75, .25), f(.25, .75), f(.75, .75), [m.x, m.y]]).filter(p => p[0] >= 0 && p[1] >= 0 && p[0] < innerWidth && p[1] < innerHeight);
  const verdeckt = punkte.filter(p => { const t = document.elementFromPoint(p[0], p[1]); return t && !(e.contains(t) || t.contains(e)); }).length;
  return {
    sel: window.__bf.sel(e), rolle: window.__bf.rolle(e), name: window.__bf.name(e).slice(0, 60),
    rect: { x: r.x, y: r.y, w: r.width, h: r.height },
    ausserhalbFenster: r.right < 0 || r.bottom < 0 || r.x > innerWidth || r.y > innerHeight,
    outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor} +${cs.outlineOffset}`, schatten: cs.boxShadow === 'none' ? '' : cs.boxShadow.slice(0, 80),
    imDialog: oben ? oben.contains(e) : null, dialog: oben ? (oben.getAttribute('aria-label') || oben.className).slice(0, 40) : null,
    verdecktePunkte: verdeckt, punkte: punkte.length,
    focusVisible: e.matches(':focus-visible'),
  };
};

module.exports = async function (browser) {
  return ueberZustaende(browser, async (page) => {
    const GRENZE = 70, stationen = [];
    await page.evaluate(() => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
    const anfang = await page.evaluate(FOKUSINFO);
    let erster = null, fallenfrei = true, verlassen = 0, gleich = 0, haengt = null;
    for (let i = 0; i < GRENZE; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(40);
      const f = await page.evaluate(FOKUSINFO);
      if (f.kein) { stationen.push({ kein: true }); if (i > 0) break; continue; }
      const schluessel = f.sel + '|' + f.name;
      if (erster === null) erster = schluessel; else if (schluessel === erster) { stationen.push({ wiederholung: true }); break; }
      if (f.imDialog === false) { fallenfrei = false; verlassen++; }
      const vor = stationen[stationen.length - 1];
      if (vor && vor.sel === f.sel && vor.name === f.name) { gleich++; if (gleich >= 3) { haengt = f.sel + ' ' + f.name; stationen.push({ ...f, haengt: true }); break; } } else gleich = 0;
      // Aussehen des Fokus aus Bildschirmfotos (nur die ersten 20 Stationen)
      if (stationen.length < 20 && !f.ausserhalbFenster && f.rect.w > 0) {
        const pad = 14, vp = page.viewportSize();
        const x = Math.max(0, Math.floor(f.rect.x - pad)), y = Math.max(0, Math.floor(f.rect.y - pad));
        const clip = { x, y, width: Math.min(vp.width - x, Math.ceil(Math.min(f.rect.w, 380) + 2 * pad)), height: Math.min(vp.height - y, Math.ceil(Math.min(f.rect.h, 380) + 2 * pad)) };
        if (clip.width > 4 && clip.height > 4) {
          const an = (await page.screenshot({ clip })).toString('base64');
          await page.evaluate(() => { window.__bfLetzter = document.activeElement; document.activeElement.blur(); });
          await page.waitForTimeout(30);
          const aus = (await page.screenshot({ clip })).toString('base64');
          f.diff = await page.evaluate(DIFF, [an, aus, 1]);
          f.umfang = Math.round(2 * (Math.min(f.rect.w, 380) + Math.min(f.rect.h, 380)));
          f.mindestflaeche24313 = 2 * f.umfang; // 2.4.13: Fläche mindestens 2 CSS-Pixel dick um das Element
          await page.evaluate(() => { if (window.__bfLetzter) window.__bfLetzter.focus(); });
        }
      }
      stationen.push(f);
    }
    // Umschalt+Tab vom ersten Element: erreicht man das Ende?
    let rueckwaerts = null;
    await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(40);
    rueckwaerts = await page.evaluate(FOKUSINFO);
    // Escape
    const vorher = await page.evaluate(() => [...document.querySelectorAll('.ov2')].length);
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    const nachher = await page.evaluate(() => [...document.querySelectorAll('.ov2')].length);
    const nachEsc = await page.evaluate(FOKUSINFO);
    const echt = stationen.filter(s => s.sel);
    return {
      anfangsfokus: anfang.kein ? null : anfang.name, stationenGezaehlt: echt.length, hatFokusAufBody: stationen.some(s => s.kein),
      tabHaengtAn: haengt, // Tab bewegt den Fokus nicht mehr weiter (drei Mal dasselbe Element), obwohl noch Bedienelemente folgen
      fokusfalle: !fallenfrei ? { verlassenDasFenster: verlassen } : null,
      ohneSichtbarenFokus: echt.filter(s => !s.focusVisible || (s.diff && s.diff.geaendert === 0)).map(s => s.sel + ' ' + s.name),
      verdeckt: echt.filter(s => s.verdecktePunkte > 0).map(s => ({ ziel: s.sel + ' ' + s.name, verdeckt: s.verdecktePunkte + ' von ' + s.punkte })),
      fokusFlaecheZuKlein: echt.filter(s => s.diff && s.diff.geaendert3zu1 < s.mindestflaeche24313).map(s => ({ ziel: s.sel + ' ' + s.name, geaendertePx: s.diff.geaendert, davonKontrast3zu1: s.diff.geaendert3zu1, noetigPx: s.mindestflaeche24313 })),
      fokusKontrastUnter3: echt.filter(s => s.diff && s.diff.geaendert > 0 && s.diff.geaendert3zu1 === 0).map(s => ({ ziel: s.sel + ' ' + s.name, kontrastMax: s.diff.kontrastMax })),
      escape: { fensterVorher: vorher, fensterNachher: nachher, schliesst: vorher > nachher, fokusDanach: nachEsc.kein ? 'body' : nachEsc.sel + ' ' + nachEsc.name },
      umschaltTabVomEnde: rueckwaerts.kein ? 'body' : rueckwaerts.sel + ' ' + rueckwaerts.name,
      stationen: echt.map(s => `${s.rolle}: ${s.name} [${s.sel}]` + (s.diff ? ` Δ${s.diff.geaendert}px (davon ≥3:1 ${s.diff.geaendert3zu1})` : '') + (s.verdecktePunkte ? ' VERDECKT' : '')),
    };
  });
};
