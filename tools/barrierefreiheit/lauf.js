"use strict";
/* Gemeinsamer Lauf der Messungen: je Zustand ein frischer Browserkontext, Zustand ansteuern, Hilfen einfügen, Messfunktion ausführen. */
const { chromium } = require('@playwright/test');
const { ZUSTAENDE } = require('./zustaende');
const { BF } = require('./seite-hilfen');

const PORT = () => { const i = process.argv.indexOf('--port'); return i > 0 ? process.argv[i + 1] : '8140'; };
const NURIDS = () => { const i = process.argv.indexOf('--nur'); return i > 0 ? process.argv[i + 1].split(',') : null; };
async function neuerKontext(browser, opt = {}) {
  return browser.newContext({ baseURL: `http://127.0.0.1:${PORT()}`, viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce', ...opt });
}
/* Läuft über alle Zustände (oder die mit --nur gewählten); fn(page, zustand) liefert die Messdaten */
async function ueberZustaende(browser, fn, { kontext = {}, ausser = [], vorher = null } = {}) {
  const nur = NURIDS(), erg = {};
  for (const z of ZUSTAENDE) {
    if (nur && !nur.includes(z.id)) continue;
    if (ausser.includes(z.id)) continue;
    const ctx = await neuerKontext(browser, kontext); if (vorher) await vorher(ctx); const page = await ctx.newPage();
    try {
      await z.seite(page);
      await page.addScriptTag({ content: BF });
      erg[z.id] = { titel: z.titel, ...(await fn(page, z)) };
    } catch (e) { erg[z.id] = { titel: z.titel, fehler: String(e.message).split('\n')[0] }; console.log('  FEHLER', z.id, String(e.message).split('\n')[0]); }
    await ctx.close();
  }
  return erg;
}
async function starteBrowser() { return chromium.launch({ args: ['--mute-audio'] }); }
module.exports = { ueberZustaende, neuerKontext, starteBrowser, PORT, NURIDS };
