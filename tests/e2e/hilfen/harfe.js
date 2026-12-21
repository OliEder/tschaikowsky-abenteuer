/* Hilfe für die Browser-Tests der großen Harfe im Spiel (Fenster „Harfe stimmen“, ansicht/raetsel/harfe.js, Oberfläche ansicht/harfe/seite.js).
   stimmeHarfe stimmt alle Saiten wie ein Kind, das die Lösung kennt: je Saite wählen, die Spannung auf den Sollwert setzen (der Prüfzugang window.__harfe.seite.setze; das Halten der Knöpfe
   prüft harfe.spec.js eigens), „Die Saite stimmt!“ drücken und die Probe (der Papier-Reiter) abwarten. Danach beantwortet sie die Frage nach „nach Gehör“ mit „Später vielleicht“, falls sie kommt,
   und wartet, bis das Fenster zu ist. */
const { expect } = require('@playwright/test');
async function stimmeHarfe(page, { grenze = 30000 } = {}) {
  await page.locator('.ov2.harfe #harfe g.saite').first().waitFor();
  const n = await page.evaluate(() => window.__harfe.seite.stand().saiten.length);
  for (let i = 0; i < n; i++) {
    await page.evaluate((k) => { const h = window.__harfe.seite; h.waehle(k); h.setze(k, 1); }, i);
    await page.locator('.ov2.harfe #bestaetigen').click();
    await page.waitForFunction((k) => window.__harfe.seite.stand().saiten[k].ok, i, { timeout: 8000 });
  }
  const t0 = Date.now();
  while (Date.now() - t0 < grenze && (await page.locator('.ov2.harfe').count())) {
    const nein = page.locator('.ov2.harfe #angebotNein');
    if (await nein.isVisible().catch(() => false)) await nein.click().catch(() => {});
    await page.waitForTimeout(150);
  }
  await expect(page.locator('.ov2.harfe')).toHaveCount(0);
}
module.exports = { stimmeHarfe };
