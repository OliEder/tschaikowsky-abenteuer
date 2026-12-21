"use strict";
/* Kontraste von Text (1.4.3 AA: 4,5:1, großer Text 3:1; 1.4.6 AAA: 7:1, großer Text 4,5:1) in jedem Zustand, gemessen am Bildschirmfoto:
   1. Alle Texte werden unsichtbar geschaltet (color und fill transparent), das Bild der Seite wird aufgenommen: So zeigt sich der wirkliche Hintergrund (Farbe, Verlauf, Bild, Überlagerung).
   2. Für jeden sichtbaren Text (Textknoten, Rahmen aus Range.getBoundingClientRect) wird die berechnete Textfarbe (mit Deckkraft der Vorfahren) gegen jeden Bildpunkt im Rahmen gerechnet.
   Bewertet wird der schlechteste Wert unter den besten 95 % der Bildpunkte (p5), dazu das Minimum. Texte unter einem Fenster (inert) werden nicht gemessen.
   Außerdem 1.4.11: Rahmen, Füllung und Fokus der Bedienelemente ohne Text (nur Symbol) gegen ihren Hintergrund. */
const { ueberZustaende } = require('../lauf');

const SAMMELN = () => {
  const aus = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const gr = (cs) => { const px = parseFloat(cs.fontSize), fett = +cs.fontWeight >= 700; return px >= 24 || (fett && px >= 18.66); };
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!t || !/[\p{L}\p{N}]/u.test(t)) continue; // reine Symbole und Emoji sind Grafiken (1.4.11), kein Text
    const e = n.parentElement; if (!e || e.closest('[inert],[hidden],script,style,noscript,defs') || !window.__bf.sichtbar(e.closest('svg') ? e.closest('svg') : e)) continue;
    const cs = getComputedStyle(e);
    if (e.closest('svg') && cs.visibility === 'hidden') continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    const r = rg.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) continue;
    const svg = !!e.closest('svg');
    let c = window.__bf.farbe(svg ? cs.fill : cs.color); if (!c) continue;
    let a = c[3]; for (let p = e; p; p = p.parentElement) { const o = +getComputedStyle(p).opacity; if (o < 1) a *= o; }
    if (a <= 0.01) continue;
    // verdeckt? (Mitte des Rahmens gehört nicht zum Element oder zu dessen Nachbarschaft)
    const cx = Math.min(innerWidth - 1, Math.max(0, r.x + r.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, r.y + r.height / 2));
    const top = document.elementFromPoint(cx, cy);
    if (top && !(e.contains(top) || top.contains(e))) continue;
    const kontur = svg && cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0 ? window.__bf.farbe(cs.stroke) : null;
    aus.push({ t: t.slice(0, 50), sel: window.__bf.sel(e), x: r.x, y: r.y, w: r.width, h: r.height, fg: [c[0], c[1], c[2]], a, gross: gr(cs), px: parseFloat(cs.fontSize), svg, kontur: kontur ? [kontur[0], kontur[1], kontur[2]] : null });
  }
  return aus;
};

const RECHNEN = async ([bild, liste, dpr]) => {
  const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + bild)).blob());
  const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0);
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const erg = [];
  for (const l of liste) {
    const px0 = Math.max(0, Math.floor(l.x * dpr)), py0 = Math.max(0, Math.floor(l.y * dpr)), w = Math.max(1, Math.min(bm.width - px0, Math.ceil(l.w * dpr))), h = Math.max(1, Math.min(bm.height - py0, Math.ceil(l.h * dpr)));
    const d = x.getImageData(px0, py0, w, h).data, k = [];
    for (let i = 0; i < d.length; i += 4) {
      const r = l.fg[0] * l.a + d[i] * (1 - l.a), g = l.fg[1] * l.a + d[i + 1] * (1 - l.a), b = l.fg[2] * l.a + d[i + 2] * (1 - l.a);
      const A = lum(r, g, b) + 0.05, B = lum(d[i], d[i + 1], d[i + 2]) + 0.05;
      k.push(Math.max(A, B) / Math.min(A, B));
    }
    k.sort((p, q) => p - q);
    let kontur = null;
    if (l.kontur) { const A = lum(...l.fg) + 0.05, B = lum(...l.kontur) + 0.05; kontur = Math.max(A, B) / Math.min(A, B); }
    const p5 = k[Math.floor(k.length * 0.05)], mitte = k[Math.floor(k.length / 2)];
    const bg = (() => { const m = Math.floor(d.length / 8) * 4; return [d[m], d[m + 1], d[m + 2]]; })();
    erg.push({ ...l, p5: +p5.toFixed(2), min: +k[0].toFixed(2), median: +mitte.toFixed(2), kontur: kontur ? +kontur.toFixed(2) : null, bg });
  }
  return erg;
};

module.exports = async function (browser) {
  return ueberZustaende(browser, async (page) => {
    const liste = await page.evaluate(SAMMELN);
    await page.addStyleTag({ content: '*{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important}text,tspan{fill:transparent!important;stroke:transparent!important}input::placeholder{color:transparent!important}' });
    await page.waitForTimeout(150);
    const bild = (await page.screenshot()).toString('base64');
    const m = await page.evaluate(RECHNEN, [bild, liste, 1]);
    const bewertet = m.map(t => {
      const wert = t.kontur ? Math.max(t.p5, t.kontur) : t.p5;
      return { text: t.t, sel: t.sel, px: t.px, gross: t.gross, svg: t.svg, p5: t.p5, min: t.min, kontur: t.kontur, wert, aa: wert >= (t.gross ? 3 : 4.5), aaa: wert >= (t.gross ? 4.5 : 7), fg: t.fg.map(Math.round).join(','), bg: t.bg.join(',') };
    });
    const gruppe = (l) => { const m = new Map(); for (const t of l) { const k = [t.sel, t.px, t.fg, t.bg, t.wert].join('|'); if (!m.has(k)) m.set(k, { ...t, anzahl: 0, beispiele: [] }); const g = m.get(k); g.anzahl++; if (g.beispiele.length < 3) g.beispiele.push(t.text); } return [...m.values()].map(({ text, ...r }) => r).sort((a, b) => a.wert - b.wert); };
    const schlecht = gruppe(bewertet.filter(t => !t.aa));
    const nurAAA = gruppe(bewertet.filter(t => t.aa && !t.aaa));
    return { texte: bewertet.length, unterAA: bewertet.filter(t => !t.aa).length, unterAAA: bewertet.filter(t => !t.aaa).length, schlechtesteAA: schlecht.slice(0, 12), schlechtesteAAA: nurAAA.slice(0, 8) };
  });
};
