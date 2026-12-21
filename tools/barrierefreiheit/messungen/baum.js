"use strict";
/* Zugänglichkeitsbaum (ARIA-Schnappschuss von Playwright) jedes Zustands: Das ist die Sicht eines Vorlesegeräts (Rollen, Namen, Werte, Zustände, Überschriften, Orientierungspunkte).
   Zusätzlich: Sprache der Seite (3.1.1), Seitentitel (2.4.2), Überschriften, Orientierungspunkte, Zahl der Bilder ohne alt, doppelte ids (4.1.1 entfällt in WCAG 2.2, hier nur als Hinweis). */
const { ueberZustaende } = require('../lauf');
/* Der Baum, wie der Browser ihn den Hilfsmitteln gibt (Chrome DevTools Protocol, Accessibility.getFullAXTree): ausgeblendete, gesperrte (inert) und ignorierte Knoten fehlen. */
async function axBaum(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Accessibility.enable');
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const byId = new Map(nodes.map(n => [n.nodeId, n]));
  const zeilen = [];
  const eig = (n) => { const o = {}; for (const p of n.properties || []) o[p.name] = p.value.value; return o; };
  const geh = (n, tiefe) => {
    const rolle = n.role && n.role.value, name = n.name && n.name.value, e = eig(n);
    const stumm = n.ignored || ['none', 'generic', 'InlineTextBox', 'LineBreak', 'RootWebArea', 'StaticText', 'paragraph'].includes(rolle) && !(name && ['StaticText'].includes(rolle));
    let t = tiefe;
    if (!n.ignored && rolle === 'StaticText') { zeilen.push('  '.repeat(tiefe) + 'text: ' + String(name).replace(/\s+/g, ' ').slice(0, 90)); }
    else if (!stumm || (!n.ignored && name && rolle !== 'generic' && rolle !== 'none')) {
      const flags = ['focused', 'pressed', 'checked', 'expanded', 'selected', 'disabled', 'modal', 'level', 'valuetext'].filter(k => e[k] !== undefined && e[k] !== false).map(k => k + (e[k] === true ? '' : '=' + e[k])).join(' ');
      zeilen.push('  '.repeat(tiefe) + rolle + (name ? ' "' + String(name).replace(/\s+/g, ' ').slice(0, 80) + '"' : '') + (flags ? ' [' + flags + ']' : '')); t = tiefe + 1;
    }
    if (rolle !== 'StaticText') for (const c of n.childIds || []) geh(byId.get(c), t);
  };
  geh(nodes[0], 0);
  await cdp.detach();
  return zeilen.join('\n');
}
module.exports = async function (browser) {
  return ueberZustaende(browser, async (page) => {
    await page.waitForTimeout(300);
    const baum = await axBaum(page), playwrightBaum = await page.locator('body').ariaSnapshot();
    const fakten = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map(e => e.id), dop = ids.filter((x, i) => ids.indexOf(x) !== i);
      return {
        sprache: document.documentElement.lang || null, titel: document.title,
        ueberschriften: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].filter(window.__bf.sichtbar).map(h => (h.tagName.toLowerCase() + ': ' + h.textContent.trim().slice(0, 40))),
        landmarks: [...document.querySelectorAll('main,nav,header,footer,aside,[role=main],[role=navigation],[role=banner],[role=region],[role=complementary],form[aria-label]')].filter(window.__bf.sichtbar).map(e => e.tagName.toLowerCase() + (e.getAttribute('role') ? '[' + e.getAttribute('role') + ']' : '') + (e.getAttribute('aria-label') ? ' "' + e.getAttribute('aria-label') + '"' : '')),
        bilderOhneAlt: [...document.querySelectorAll('img')].filter(i => !i.hasAttribute('alt') && window.__bf.sichtbar(i)).length,
        bilderMitLeeremAlt: [...document.querySelectorAll('img[alt=""]')].filter(window.__bf.sichtbar).length,
        bilderMitAlt: [...document.querySelectorAll('img[alt]:not([alt=""])')].filter(window.__bf.sichtbar).length,
        liveRegionen: [...document.querySelectorAll('[aria-live],[role=status],[role=alert],[role=log]')].map(e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]) + ' ' + (e.getAttribute('aria-live') || e.getAttribute('role'))),
        doppelteIds: [...new Set(dop)].slice(0, 10),
      };
    });
    return { ...fakten, baum: baum.slice(0, 7000), baumZeilen: baum.split('\n').length, playwrightZeilen: playwrightBaum.split('\n').length };
  });
};
