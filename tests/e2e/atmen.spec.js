/* Atmen im Code (erster Aufschlag, welt.css „Atmen im Code“): Figuren in den Räumen dehnen sich um den Fuß um höchstens ein halbes Prozent, ohne „Bewegung reduzieren“;
   mit der Einstellung des Geräts (alle Browser-Tests der Darstellung laufen so) steht alles still. Die Füße bleiben auf ihrer Linie. */
const { test, expect } = require('@playwright/test');
const { ANFANG, klickSchutzVorbei, mitStand, ohneFehler, stand } = require('./hilfen/basis');

async function imBuchladen(page) {
  await page.goto('/index.html');
  const pos = await page.evaluate(() => Object.values(RAEUME.buchladen.eingaenge)[0]);
  await mitStand(page, stand({ raum: 'buchladen', pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } }));
  await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
}
const figuren = page => page.locator('#spl .sp.fig:not(.fort) image');

test.describe('Atmen im Code', () => {
  test('mit „Bewegung reduzieren“ (Voreinstellung der Tests) steht die Figur still: keine Animation', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imBuchladen(page);
    expect(await figuren(page).count()).toBeGreaterThan(0);
    expect(await figuren(page).first().evaluate(e => getComputedStyle(e).animationName)).toBe('none');
    expect(fehler).toEqual([]);
  });
  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('die Figur dehnt sich um höchstens ein halbes Prozent in der Höhe, die Fußlinie bleibt, die Tippfläche bleibt', async ({ page }) => {
      const fehler = ohneFehler(page);
      await imBuchladen(page);
      const f = figuren(page).first();
      expect(await f.evaluate(e => getComputedStyle(e).animationName)).toBe('atmen');
      const mess = () => f.evaluate(e => { const r = e.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(e).transform); return { unten: r.bottom, h: r.height, sy: m.d }; });
      const proben = [];
      for (let i = 0; i < 8; i++) { proben.push(await mess()); await page.waitForTimeout(450); }
      const unten = proben.map(p => p.unten), sy = proben.map(p => p.sy);
      expect(Math.max(...unten) - Math.min(...unten), 'die Füße bleiben auf ihrer Linie').toBeLessThan(.05);
      expect(Math.max(...sy)).toBeLessThanOrEqual(1.0051); expect(Math.min(...sy)).toBeGreaterThanOrEqual(.9999);
      expect(Math.max(...sy) - Math.min(...sy), 'es bewegt sich').toBeGreaterThan(.0005);
      expect(await f.evaluate(e => getComputedStyle(e).pointerEvents)).toBe('none');
      expect(fehler).toEqual([]);
    });
  });
});
