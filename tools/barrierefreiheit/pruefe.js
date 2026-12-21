"use strict";
/* Automatische Prüfung der Barrierefreiheit mit axe-core (über @axe-core/playwright) an den wichtigen Zuständen des Spiels.
   Aufruf: node tools/barrierefreiheit/pruefe.js [--port 8140] [--nur id,id [--ergaenzen]] [--aus docs/barrierefreiheit/axe-2026-12-21.json]
   Der Server muss laufen (python3 -m http.server 8140 --bind 127.0.0.1 im Hauptordner); der Aufruf startet ihn nicht. Kein Teil von npm test.
   Tags: wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, wcag2aaa, best-practice. Je Zustand: Verstöße (violations) mit Regel, Auswirkung, Zahl der Knoten und den ersten Selektoren,
   dazu „incomplete“ (axe konnte nicht entscheiden: braucht einen Menschen). Fenster 1180×820, Chromium stumm (--mute-audio). */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { ZUSTAENDE, WURZEL } = require('./zustaende');
const version = (n) => JSON.parse(fs.readFileSync(path.join(WURZEL, 'node_modules', n, 'package.json'), 'utf8')).version;

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const PORT = arg('port', '8140');
const NUR = arg('nur', '') ? arg('nur').split(',') : null;
const ERG = process.argv.includes('--ergaenzen');
const AUS = path.resolve(WURZEL, arg('aus', 'docs/barrierefreiheit/axe-2026-12-21.json'));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'wcag2aaa', 'best-practice'];

const kurz = (r) => r.map(v => ({
  regel: v.id, auswirkung: v.impact, hilfe: v.help, tags: v.tags.filter(t => /^wcag\d+[a]+$|^best-practice$|^wcag\d{3,4}$/.test(t)),
  knoten: v.nodes.length,
  beispiele: v.nodes.slice(0, 4).map(n => ({ ziel: n.target.join(' >> ').slice(0, 160), html: n.html.slice(0, 200), grund: (n.failureSummary || '').replace(/\s+/g, ' ').slice(0, 300) })),
}));

(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const ergebnis = { erzeugt: new Date().toISOString(), axe: version('axe-core'), werkzeug: '@axe-core/playwright ' + version('@axe-core/playwright'), tags: TAGS, fenster: '1180x820', zustaende: {} };
  for (const z of ZUSTAENDE) {
    if (NUR && !NUR.includes(z.id)) continue;
    const ctx = await browser.newContext({ baseURL: `http://127.0.0.1:${PORT}`, viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    try {
      await z.seite(page);
      const kontrolle = await page.evaluate(() => ({ titel: document.title, dialoge: [...document.querySelectorAll('[role=dialog]')].map(d => d.getAttribute('aria-label') || (d.getAttribute('aria-labelledby') && document.getElementById(d.getAttribute('aria-labelledby')) && document.getElementById(d.getAttribute('aria-labelledby')).textContent.trim()) || '(ohne Namen)'), fokus: document.activeElement ? document.activeElement.tagName.toLowerCase() + (document.activeElement.id ? '#' + document.activeElement.id : '') : null }));
      const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      ergebnis.zustaende[z.id] = { titel: z.titel, kontrolle, url: page.url().replace(/^http:\/\/127\.0\.0\.1:\d+/, ''), verstoesse: kurz(r.violations), unklar: r.incomplete.map(v => ({ regel: v.id, auswirkung: v.impact, knoten: v.nodes.length, hilfe: v.help })), bestanden: r.passes.length, seitenfehler: fehler };
      const n = r.violations.reduce((s, v) => s + v.nodes.length, 0);
      console.log(`${z.id.padEnd(24)} Regeln ${String(r.violations.length).padStart(2)}  Knoten ${String(n).padStart(3)}  unklar ${r.incomplete.length}  Fenster: ${kontrolle.dialoge.join('; ') || '-'}  Fokus: ${kontrolle.fokus}`);
      if (NUR) for (const v of r.violations) console.log('    ', v.id, v.impact, v.nodes.length, v.nodes[0].target.join('>>').slice(0, 100));
    } catch (e) {
      ergebnis.zustaende[z.id] = { titel: z.titel, fehler: String(e.message).split('\n')[0] };
      console.log(`${z.id.padEnd(24)} FEHLER ${String(e.message).split('\n')[0]}`);
    }
    await ctx.close();
  }
  await browser.close();
  if (!NUR || ERG) { fs.mkdirSync(path.dirname(AUS), { recursive: true }); if (ERG) { const alt = JSON.parse(fs.readFileSync(AUS, 'utf8')); alt.zustaende = { ...alt.zustaende, ...ergebnis.zustaende }; ergebnis.zustaende = alt.zustaende; } fs.writeFileSync(AUS, JSON.stringify(ergebnis, null, 1)); console.log('geschrieben:', path.relative(WURZEL, AUS)); }
})();
