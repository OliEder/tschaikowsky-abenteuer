"use strict";
/* Ton (1.4.2 Audiosteuerung, 1.4.7 AAA, 1.2.x Text zu Sprache): Was klingt von selbst, und lässt es sich abstellen?
   Der Ton ist hier EIN Schalter („Ton an oder aus“, #mute, im Kopf jeder Seite des Spiels). Gemessen wird mit einem Haken auf HTMLMediaElement.play und AudioBufferSourceNode.start:
   (1) Startseite ohne Bedienung: klingt etwas? (2) Markt mit Ton an, nach „Los“ und 14 s ohne weitere Bedienung: was klingt (Atmo)? (3) danach #mute gedrückt: was klingt in den nächsten 6 s noch?
   (4) Erster Satz der Anfangsszene mit Ton an: Sprachaufnahme startet von selbst (ja/nein), Text steht gleichzeitig sichtbar da (ja/nein). Alles stumm (--mute-audio), gezählt wird nur, was das Spiel zu spielen versucht. */
const { neuerKontext } = require('../lauf');
const { startseite, imRaum } = require('../zustaende');
const HAKEN = () => {
  window.__ton = [];
  const orig = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { window.__ton.push({ t: Math.round(performance.now()), quelle: String(this.currentSrc || this.src || '').replace(location.origin + '/', '').slice(0, 60), volume: this.volume, loop: this.loop, art: 'audio' }); return orig.apply(this, arguments); };
  const AS = window.AudioBufferSourceNode; if (AS) { const s = AS.prototype.start; AS.prototype.start = function () { window.__ton.push({ t: Math.round(performance.now()), quelle: '(Web Audio: Puffer)', art: 'webaudio' }); return s.apply(this, arguments); }; }
  const OS = window.OscillatorNode; if (OS) { const s = OS.prototype.start; OS.prototype.start = function () { window.__ton.push({ t: Math.round(performance.now()), quelle: '(Web Audio: Ton)', art: 'webaudio' }); return s.apply(this, arguments); }; }
};
module.exports = async function (browser) {
  const aus = {};
  const neu = async () => { const ctx = await neuerKontext(browser, {}); await ctx.addInitScript(HAKEN); return [ctx, await ctx.newPage()]; };
  let [ctx, page] = await neu();
  await page.goto('/index.html'); await page.evaluate(() => { localStorage.clear(); }); await page.reload(); await page.waitForTimeout(6000);
  aus.startseite_ohneBedienung = await page.evaluate(() => window.__ton);
  await ctx.close();
  // Anfangsszene mit Ton an
  [ctx, page] = await neu();
  await page.goto('/index.html'); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: true, mute: false, tastenGezeigt: true })); }); await page.reload();
  await page.locator('#weltgo').click(); await page.locator('[data-sp="maedchen"]').click(); await page.locator('#sc').waitFor();
  await page.locator('.play[data-mode="talk"]').waitFor({ timeout: 15000 }); await page.waitForTimeout(1500);
  aus.anfangsszene_ersterSatz = { sprachaufnahmen: await page.evaluate(() => window.__ton.filter(x => /audio\/vo\//.test(x.quelle)).slice(0, 3)), textSichtbar: await page.evaluate(() => (document.querySelector('#p .say') || {}).textContent || null), muteKnopf: await page.evaluate(() => { const b = document.getElementById('mute'); return b ? { name: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed'), text: b.textContent } : null; }) };
  await ctx.close();
  // Markt mit Ton an
  [ctx, page] = await neu();
  await imRaum(page, 'markt', { zehn_uhr: true }, { mute: false, extra: { auto: false } });
  await page.mouse.click(5, 5); await page.waitForTimeout(14000);
  aus.markt_nach14s = { gestartet: await page.evaluate(() => window.__ton), atmo: await page.evaluate(() => typeof atmoZustand === 'function' ? atmoZustand() : null) };
  const vor = await page.evaluate(() => window.__ton.length);
  await page.locator('#mute').click(); await page.waitForTimeout(6000);
  aus.markt_nachMute = { neuGestartet: (await page.evaluate(() => window.__ton)).length - vor, atmo: await page.evaluate(() => typeof atmoZustand === 'function' ? atmoZustand() : null), muteKnopf: await page.evaluate(() => { const b = document.getElementById('mute'); return { name: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed'), text: b.textContent }; }) };
  await ctx.close();
  return aus;
};
