"use strict";
/* Funktionen, die im Browser (page.evaluate) laufen: Bedienelemente einsammeln, Namen und Rollen näherungsweise bestimmen, Farben mischen und Kontraste rechnen.
   Sie ändern nichts am Spiel. Eingesetzt von den Messungen in tools/barrierefreiheit/messungen/. */

/* Ein Skript (als Zeichenkette), das window.__bf anlegt; wird mit page.addScriptTag({content}) eingefügt. */
const BF = String.raw`
window.__bf = (() => {
  const SEL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=radio],[role=checkbox],[role=slider],[role=link],[role=switch],[role=menuitem],[tabindex]:not([tabindex="-1"])';
  const sichtbar = (e) => {
    if (e.closest('[inert]') || e.closest('[hidden]')) return false;
    const dt = e.closest('details:not([open])'); if (dt && !(e.tagName === 'SUMMARY' && e.parentElement === dt)) return false;   // Inhalt eines geschlossenen details-Bereichs ist nicht sichtbar und nicht bedienbar
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    for (let p = e.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return false; }
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const text = (e) => (e.textContent || '').replace(/\s+/g, ' ').trim();
  const name = (e) => {
    const al = e.getAttribute('aria-label'); if (al) return al;
    const lb = e.getAttribute('aria-labelledby'); if (lb) { const t = lb.split(/\s+/).map(i => { const x = document.getElementById(i); return x ? text(x) : ''; }).join(' ').trim(); if (t) return t; }
    if (e.id) { const l = document.querySelector('label[for="' + CSS.escape(e.id) + '"]'); if (l) return text(l); }
    const w = e.closest('label'); if (w) return text(w);
    const im = e.querySelector && e.querySelector('img[alt]');
    const t = text(e); if (t) return t;
    if (im && im.alt) return im.alt;
    return e.getAttribute('title') || e.getAttribute('alt') || e.getAttribute('placeholder') || '';
  };
  const rolle = (e) => e.getAttribute('role') || ({ A: 'link', BUTTON: 'button', SELECT: 'combobox', TEXTAREA: 'textbox', SUMMARY: 'summary', INPUT: ({ range: 'slider', checkbox: 'checkbox', radio: 'radio', text: 'textbox' })[e.type] || 'input' })[e.tagName] || e.tagName.toLowerCase();
  const sel = (e) => { if (e.id) return '#' + e.id; let s = e.tagName.toLowerCase(); if (e.classList && e.classList.length) s += '.' + [...e.classList].slice(0, 2).join('.'); const d = e.getAttribute('data-id') || e.getAttribute('data-a') || e.getAttribute('data-g') || e.getAttribute('data-t') || e.getAttribute('data-aktion') || e.getAttribute('data-sp'); if (d) s += '[' + d + ']'; return s; };
  /* die Fläche, auf die man tippt: bei Orten im SVG der Kreis .treffer, sonst der Rahmen des Elements */
  const flaeche = (e) => { const t = e.querySelector && e.querySelector(':scope > circle.treffer'); return (t || e).getBoundingClientRect(); };
  const ziele = () => {
    const alle = [...document.querySelectorAll(SEL)].filter(sichtbar);
    return alle.map((e) => { const r = flaeche(e); return { sel: sel(e), rolle: rolle(e), name: name(e).slice(0, 60), x: r.x, y: r.y, w: r.width, h: r.height }; });
  };
  /* Kontrast */
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const farbe = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const mische = (v, h) => [v[0] * v[3] + h[0] * (1 - v[3]), v[1] * v[3] + h[1] * (1 - v[3]), v[2] * v[3] + h[2] * (1 - v[3]), 1];
  /* Hintergrund eines Elements: Farbe über die Vorfahren gemischt; hatBild, wenn dabei ein Bild oder Verlauf im Spiel ist */
  const hintergrund = (e) => {
    const lagen = []; let bild = false;
    for (let p = e; p; p = p.parentElement) {
      const cs = getComputedStyle(p), c = farbe(cs.backgroundColor);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') bild = true;
      if (c && c[3] > 0) { lagen.push(c); if (c[3] >= 1) break; }
      if (+cs.opacity < 1) bild = true;
    }
    let b = [255, 255, 255, 1]; for (let i = lagen.length - 1; i >= 0; i--) b = mische(lagen[i], b);
    return { farbe: b, bild };
  };
  const gross = (cs) => { const px = parseFloat(cs.fontSize), fett = +cs.fontWeight >= 700; return px >= 24 || (fett && px >= 18.66); };
  return { SEL, sichtbar, name, rolle, sel, ziele, kontrast, farbe, mische, hintergrund, gross, text, flaeche };
})();
`;
module.exports = { BF };
