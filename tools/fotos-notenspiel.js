#!/usr/bin/env node
/* Fotos vom Notenspiel (zum Ansehen, kein Test): node tools/fotos-notenspiel.js <Ordner für die Bilder> [Port, Standard 8010]
   Tamburin, „Selbst spielen“, bis die Ansage zum schnelleren Durchgang in der Leiste steht, dann mit einem Treffer zur selben Zeit; groß, 844×390, 568×320 und in der Werkstatt.
   Der Server (python3 -m http.server <Port>) muss im Ordner des Projekts laufen. */
const { chromium } = require('@playwright/test');
const path = require('node:path');
const fs = require('node:fs');
const { ANFANG, klickSchutzVorbei, mitStand, stand } = require('../tests/e2e/hilfen/basis');
const { spieleRunde } = require('../tests/e2e/hilfen/notenspiel');

const [ziel, port = '8010'] = process.argv.slice(2);
if (!ziel) { console.error('Aufruf: node tools/fotos-notenspiel.js <Ordner> [Port]'); process.exit(1); }
fs.mkdirSync(ziel, { recursive: true });
const BASIS = `http://127.0.0.1:${port}`;
const GEFUNDEN = {};
for (const i of ['floete', 'triangel', 'tamburin', 'kleinetrommel', 'becken']) GEFUNDEN['instrument:' + i] = true;
for (const m of ['marsch', 'walzer', 'zuckerfee']) { GEFUNDEN['gehoert:' + m] = true; GEFUNDEN['kennt:' + m] = true; }

/* Die Runde läuft mit, bis die Ansage zum schnelleren Durchgang in der Leiste steht; dann ein Trefferwort dazu und das Foto */
async function augenblick(page, datei) {
  const spiel = spieleRunde(page, { art: 'zeiger', grenze: 90000 });
  await page.waitForFunction(() => { const i = document.querySelector('.ns-info'); return i && i.classList.contains('ansage') && /schneller/.test(i.textContent); }, null, { timeout: 80000 });
  await page.evaluate(() => { const S = window.__takt.runde; S.worte.push({ text: 'Genau!', t: performance.now() - 120, farbe: '#a8420a' }); });
  await page.waitForTimeout(60);
  await page.screenshot({ path: path.join(ziel, datei) });
  await page.evaluate(() => document.querySelector('.ns-stopp').click());
  await spiel.catch(() => {});
}

(async () => {
  const browser = await chromium.launch();
  for (const [name, w, h] of [['gross', 1000, 560], ['844x390', 844, 390], ['568x320', 568, 320]]) {
    const ctx = await browser.newContext({ baseURL: BASIS, viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.goto('/index.html');
    const pos = await page.evaluate(() => Object.values(RAEUME.markt.eingaenge)[0]);
    await mitStand(page, stand({ raum: 'markt', pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...GEFUNDEN } }));
    await page.evaluate(() => { localStorage.removeItem('nuss-werkstatt-takt'); const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await page.locator('#nbbtn').click();
    const knopf = page.locator('.ov2.notizbuch [data-tipp="tamburin"][data-mel="zuckerfee"]');
    for (let i = 0; i < 25 && !(await knopf.count()); i++) await page.locator('#nbvor').click();
    await knopf.click();
    await page.locator('.ov2.notenspiel .nsblatt [data-a="los"]').click();
    await page.waitForFunction(() => window.__takt.stufe === 'selbst');
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 20000 });
    await augenblick(page, `ansage-${name}.png`);
    await ctx.close();
  }
  const ctx = await browser.newContext({ baseURL: BASIS, viewport: { width: 1000, height: 600 } });
  const page = await ctx.newPage();
  await page.goto('/werkstatt/takt/index.html');
  await page.locator('#w-inst .chip', { hasText: 'Tamburin' }).click();
  await page.locator('#w-stufe .chip', { hasText: 'Selbst' }).click();
  await page.locator('#start').click();
  await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 20000 });
  await augenblick(page, 'ansage-werkstatt.png');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
