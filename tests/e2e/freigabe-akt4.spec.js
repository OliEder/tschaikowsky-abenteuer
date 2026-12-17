/* Freigabe von Akt 4 (Stand aus Akt 3) */
const { test, expect } = require('@playwright/test');
const { RAEUME, standNachAkt2 } = require('./hilfen/akt3');
const { starte } = require('./hilfen/basis');

test.describe('Freigabe von Akt 4 (seit 0.21.0-alpha)', () => {
  const sichtbar = page => page.evaluate(() => Object.entries(RAEUME).flatMap(([r, x]) => x.orte.filter(o => o.akt >= 4 && WELT.sichtbar({ ...W.z, raum: r }, o)).map(o => o.akt + ':' + r + '.' + o.id)));
  const stand = () => ({ ...standNachAkt2(), flaggen: { ...standNachAkt2().flaggen, auftrag3: true, akt3_ende: true, auftrag4: true, akt4_ende: true } });
  test('ohne Zusatz an der Adresse gilt Akt 4 als freigegeben: seine Orte sind da, auch mit ?akt=4 ändert sich nichts', async ({ page }) => {
    await starte(page, stand());
    expect(await page.evaluate(() => W.z.frei)).toBe(4);
    const v = await sichtbar(page);
    expect(v.some(x => x.startsWith('4:')), 'Orte von Akt 4 sind da').toBe(true);
    expect(await page.evaluate(() => aktFrei(3) && aktFrei(4))).toBe(true);
    await starte(page, stand(), '?akt=4');
    expect(await sichtbar(page)).toEqual(v);
  });
  test('Spielstand vom Ende von Akt 2 (wie 0.19.1 ihn hinterlässt, frei:2) kommt nach dem Update in Akt 3 weiter', async ({ page }) => {
    await starte(page, { ...standNachAkt2(), frei: 2 });
    expect(await page.evaluate(() => W.z.frei)).toBe(4);
    await page.evaluate(() => { W.z.raum = 'ballettsaal'; });
    expect(await page.evaluate(() => WELT.sichtbar({ ...W.z, raum: 'ballettsaal' }, RAEUME.ballettsaal.orte.find(o => o.id === 'iwanow_auftakt')))).toBe(true);
  });
});
