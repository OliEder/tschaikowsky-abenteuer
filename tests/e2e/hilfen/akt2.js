/* Hilfen der Browser-Tests von Akt 2 (Stand nach Akt 1, Start, Durchspiel-Bausteine). */
const { test, expect } = require('@playwright/test');
const { RAEUME, KOMBI, KARTE, START, ZIEL_AKT1 } = require('../../../raeume.js');
async function starte(page, stand) {
  await page.goto('/index.html');
  await page.evaluate(w => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, tastenGezeigt: true, welt: w })); }, stand);
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('#sc').waitFor();
}
module.exports = { RAEUME, KOMBI, KARTE, START, ZIEL_AKT1, starte };
