"use strict";
/* Statusmeldungen (4.1.3 AA): Was erfährt ein Vorlesegerät, wenn etwas geschieht? Ein MutationObserver schreibt jede Änderung innerhalb von aria-live-Bereichen und role=status/alert mit.
   Abläufe: (1) Anfangsszene: die ersten sechs Sätze mit „Weiter“ (Enter), dann Antworten; (2) Tasche öffnen und schließen; (3) ein Rätsel lösen (Zuordnen, Ordnen mit Tastatur) bis „gelöst“;
   (4) Notiz („Notiert“) nach einem Fund. Aufgezeichnet wird auch, ob wichtige Änderungen (neue Sprechblase, Fenster, Ergebnis) NICHT in einem Live-Bereich landen. */
const { neuerKontext } = require('../lauf');
const { startseite, imRaum, raetselOrt } = require('../zustaende');
const H = require('../../../tests/e2e/hilfen/basis');
const HAKEN = () => {
  window.__live = [];
  const lr = (n) => { const e = n.nodeType === 1 ? n : n.parentElement; return e && e.closest && e.closest('[aria-live]:not([aria-live=off]),[role=status],[role=alert],[role=log]'); };
  const nm = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]) + '[' + (e.getAttribute('aria-live') || e.getAttribute('role')) + ']';
  new MutationObserver((ml) => { for (const m of ml) { const e = lr(m.target); if (!e) continue; const t = (e.textContent || '').replace(/\s+/g, ' ').trim(); if (t) window.__live.push({ region: nm(e), text: t.slice(0, 90), t: Math.round(performance.now()) }); } })
    .observe(document, { subtree: true, childList: true, characterData: true, attributes: false });
  window.__bildschirm = () => ({ sprechblase: (document.querySelector('#p .say') || {}).textContent || null, fenster: [...document.querySelectorAll('.ov2')].map(o => o.getAttribute('aria-label') || o.className) });
};
const einzig = (l) => { const m = new Map(); for (const x of l) m.set(x.region + '|' + x.text, x); return [...m.values()].map(x => `${x.region}: ${x.text}`); };
module.exports = async function (browser) {
  const aus = {};
  const neu = async () => { const ctx = await neuerKontext(browser, {}); await ctx.addInitScript(HAKEN); return [ctx, await ctx.newPage()]; };
  // 1) Anfangsszene
  let [ctx, page] = await neu();
  await startseite(page, { auto: false });
  await page.locator('#weltgo').click(); await page.locator('[data-sp="maedchen"]').click(); await page.locator('#sc').waitFor();
  await page.locator('.play[data-mode="talk"]').waitFor({ timeout: 15000 });
  const saetze = [];
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(300); const s = await page.evaluate(() => ({ b: window.__bildschirm(), live: window.__live.length })); saetze.push(s); if (await page.locator('#nx').count()) await page.keyboard.press('Enter').catch(() => {}); if (await page.locator('.antw .opt').count()) break; }
  aus.anfangsszene = { liveEintraege: einzig(await page.evaluate(() => window.__live)), sprechblasenSichtbar: saetze.map(s => (s.b.sprechblase || '').slice(0, 70)), liveVerlauf: saetze.map(s => s.live) };
  await ctx.close();
  // 2) Tasche
  [ctx, page] = await neu();
  await imRaum(page, 'markt', { zehn_uhr: true }, { tasche: ['karte', 'blatt_a', 'triangel'] });
  await page.evaluate(() => { window.__live.length = 0; });
  await page.locator('#tasche').click(); await page.waitForTimeout(600);
  const offen = { live: einzig(await page.evaluate(() => window.__live)), fokus: await page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim().slice(0, 30))) };
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  aus.tasche = { beimOeffnen: offen, nachEscapeFokus: await page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.id)) };
  await ctx.close();
  // 3) Zuordnen: eine falsche Antwort wählen und prüfen
  [ctx, page] = await neu();
  try {
    await raetselOrt(page, 'zuordnen', '.ov2.zuordnen');
    await page.evaluate(() => { window.__live.length = 0; });
    const sel = page.locator('.ov2.zuordnen select.zwahl'); const n = await sel.count();
    for (let i = 0; i < n; i++) await sel.nth(i).selectOption({ index: 1 });
    await page.locator('.ov2.zuordnen #zpruef').click();
    await page.waitForTimeout(1500);
    aus.zuordnen_falsch = { live: einzig(await page.evaluate(() => window.__live)), zeilen: await page.evaluate(() => [...document.querySelectorAll('.ov2.zuordnen .zpaar')].map(r => ({ klasse: r.className, zok: getComputedStyle(r.querySelector('.zok'), '::after').content, zokText: r.querySelector('.zok').textContent, rahmen: getComputedStyle(r).borderColor }))) };
  } catch (e) { aus.zuordnen_falsch = { fehler: e.message.split('\n')[0] }; }
  await ctx.close();
  // 4) Ordnen mit der Tastatur bis gelöst
  [ctx, page] = await neu();
  try {
    await raetselOrt(page, 'karten', '.ov2.reihe');
    await page.evaluate(() => { window.__live.length = 0; });
    const o = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const x of r.orte) if (!(x.akt >= 3) && x.raetsel && x.raetsel.karten) return x; });
    await H.ordneKarten(page, o);
    await page.waitForTimeout(1500);
    aus.ordnen_geloest = { live: einzig(await page.evaluate(() => window.__live)), fenster: await page.evaluate(() => window.__bildschirm()) };
  } catch (e) { aus.ordnen_geloest = { fehler: e.message.split('\n')[0] }; }
  await ctx.close();
  // 5) Raumwechsel durch eine Tür: was hört ein Vorlesegerät?
  [ctx, page] = await neu();
  try {
    await imRaum(page, 'foyer', { pip_da: true, zehn_uhr: true });
    await page.evaluate(() => { window.__live.length = 0; });
    const vorTitel = await page.evaluate(() => document.querySelector('.hud b').textContent);
    await page.locator('#sc [data-id]', { hasText: '' }).first().waitFor();
    const tuer = await page.evaluate(() => { const o = RAEUME.foyer.orte.find(x => x.art === 'ausgang'); return o && o.id; });
    await H.ort(page, tuer).click();
    await page.waitForFunction(() => W.z.raum !== 'foyer', null, { timeout: 15000 });
    await page.waitForTimeout(2500);
    aus.raumwechsel = { vorher: vorTitel, nachher: await page.evaluate(() => document.querySelector('.hud b').textContent), live: einzig(await page.evaluate(() => window.__live)), fokus: await page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.tagName)), dokumentTitel: await page.title() };
  } catch (e) { aus.raumwechsel = { fehler: e.message.split('\n')[0] }; }
  await ctx.close();
  return aus;
};
