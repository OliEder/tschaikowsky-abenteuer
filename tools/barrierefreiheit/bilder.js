"use strict";
/* Belegbilder für den Bericht (docs/barrierefreiheit/bilder/*.jpg, je unter 200 KB): sparsam, nur dort, wo ein Bild den Befund besser zeigt als eine Zahl.
   Aufruf: node tools/barrierefreiheit/bilder.js [--port 8140]. Der Server muss laufen. */
const fs = require('node:fs');
const path = require('node:path');
const { starteBrowser, neuerKontext } = require('./lauf');
const { ZUSTAENDE, imRaum, startseite } = require('./zustaende');
const AUS = path.join(__dirname, '..', '..', 'docs', 'barrierefreiheit', 'bilder');
const jpg = async (page, name, opt = {}) => { fs.mkdirSync(AUS, { recursive: true }); const p = path.join(AUS, name); await page.screenshot({ path: p, type: 'jpeg', quality: 72, ...opt }); console.log(name, Math.round(fs.statSync(p).size / 1024), 'KB'); };
(async () => {
  const b = await starteBrowser();
  const lauf = async (name, kontext, fn) => { const ctx = await neuerKontext(b, kontext), page = await ctx.newPage(); try { await fn(page); } catch (e) { console.log(name, 'FEHLER', e.message.split('\n')[0]); } await ctx.close(); };
  // 1. Fokus auf einem Ort (Markt, dritter Tab-Halt im Raum)
  await lauf('fokus', {}, async (page) => {
    await imRaum(page, 'markt', { zehn_uhr: true });
    for (let i = 0; i < 8; i++) await page.keyboard.press('Tab');
    await page.waitForTimeout(300); await jpg(page, 'fokus-markt-ort.jpg');
  });
  // 2. Symbolknöpfe im Kopf (Rand 1,9:1) – Ausschnitt oben, doppelte Dichte
  await lauf('hud', { deviceScaleFactor: 2 }, async (page) => {
    await imRaum(page, 'markt', { zehn_uhr: true });
    await jpg(page, 'kopfleiste-symbolknoepfe.jpg', { clip: { x: 0, y: 0, width: 1180, height: 70 } });
  });
  // 3. Hochformat am Tablet: Hinweis „Bitte dreh dein Gerät quer“
  await lauf('hoch', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }, async (page) => {
    await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.id = 'bfrot'; s.textContent = '#rot{display:none!important}'; document.head.appendChild(s); }); });
    await imRaum(page, 'markt', { zehn_uhr: true });
    await page.evaluate(() => document.getElementById('bfrot').remove()); await page.waitForTimeout(300);
    await jpg(page, 'hochformat-tablet-hinweis.jpg', { scale: 'css' });
  });
  // 4. Reflow 320 × 256: Notenspiel
  await lauf('reflow', { viewport: { width: 320, height: 256 } }, async (page) => {
    const z = ZUSTAENDE.find(x => x.id === 'notenspiel-start'); await z.seite(page).catch(() => {});
    await page.waitForTimeout(400); await jpg(page, 'reflow-320-notenspiel.jpg', { scale: 'css' });
  });
  // 4b. Reflow 320 × 256: Zuordnen (Fenster größer als das Fenster des Browsers, kein Scrollen)
  await lauf('reflow2', { viewport: { width: 320, height: 256 } }, async (page) => {
    const z = ZUSTAENDE.find(x => x.id === 'raetsel-zuordnen'); await z.seite(page);
    await page.waitForTimeout(400); await jpg(page, 'reflow-320-zuordnen.jpg', { scale: 'css' });
    const m = await page.evaluate(() => { const o = document.querySelector('.ov2'); const b = o.querySelector('.mbox') || o; return { overlay: getComputedStyle(o).overflowY, box: b.getBoundingClientRect().height, vh: innerHeight, scrollTop0: (o.scrollTop = 999, o.scrollTop) }; });
    console.log('zuordnen 320x256', JSON.stringify(m));
  });
  // 5. Zoom 200 % (590 × 410): Markt
  await lauf('zoom', { viewport: { width: 590, height: 410 } }, async (page) => {
    await imRaum(page, 'markt', { zehn_uhr: true }); await jpg(page, 'zoom200-markt.jpg', { scale: 'css' });
  });
  await b.close();
})();
