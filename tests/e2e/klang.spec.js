/* Klang: jedes Stück lässt sich beenden */
const { test, expect } = require('@playwright/test');
const { ANFANG, klickSchutzVorbei, mitStand, ort, spricht, stand, talk } = require('./hilfen/basis');

test.describe('Stopp: jedes Stück lässt sich beenden', () => {
  async function laut(page, raum, extra = {}) {
    await page.goto('/index.html');
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...(extra.flaggen || {}) }, ...(extra.blaetter ? { blaetter: extra.blaetter } : {}) }));
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  }
  const klingt = page => page.evaluate(() => !!mu.src && !/^data:/.test(mu.src) && !mu.paused && !mu.ended);

  test('Notenblatt im Notizbuch: „Summen“ wird zum Stopp, ein Tipp hält an und der Knopf heißt wieder wie vorher; ein zweites Summen hält das erste an (nie zwei Klänge)', async ({ page }) => {
    const bl = await (async () => { await page.goto('/index.html'); return page.evaluate(() => KOMBI.filter(k => k.stuecke).slice(0, 2).map(k => k.id)); })();
    await laut(page, 'markt', { blaetter: bl });
    await page.locator('#nbbtn').click();
    await page.locator('.ov2.notizbuch [data-t="notenblaetter"]').click();
    const knoepfe = page.locator('.ov2.notizbuch #nbp [data-nbsummen]');
    expect(await knoepfe.count()).toBeGreaterThanOrEqual(1);
    const a = knoepfe.first(), vorher = await a.innerHTML();
    await a.click();
    await expect.poll(() => klingt(page)).toBe(true);
    await expect(a).toHaveClass(/stoppt/);
    await expect(a).toHaveAttribute('aria-label', /anhalten/i);
    await expect(page.locator('.stoppt')).toHaveCount(1);
    // ein zweiter Klang: der erste Knopf ist wieder der alte, nur einer stoppt
    if (await knoepfe.count() > 1) {
      const b = knoepfe.nth(1);
      await b.click();
      await expect(b).toHaveClass(/stoppt/);
      expect(await a.innerHTML()).toBe(vorher);
      await expect(page.locator('.stoppt')).toHaveCount(1);
      await b.click();
    } else await a.click();
    await expect.poll(() => klingt(page)).toBe(false);
    expect(await page.evaluate(() => mu.paused)).toBe(true);
    await expect(page.locator('.stoppt')).toHaveCount(0);
    expect(await a.innerHTML()).toBe(vorher);
    await expect(page.locator('.ov2.notizbuch')).toHaveCount(1); // Stopp schließt nichts
  });

  test('Hören-Ort: ein eigener Stopp-Knopf in der Kopfleiste; Esc hält zuerst den Klang an (die Sprechblase bleibt), die Marke der Notenzeile verschwindet', async ({ page }) => {
    await page.goto('/index.html');
    const h = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) { if (!['markt', 'buchladen', 'arbeitszimmer'].includes(raum)) continue; const o = r.orte.find(o => o.art === 'hoeren' && !o.zeige && !o.braucht && !o.probe); if (o) return { raum, id: o.id, melodie: o.melodie }; } });
    expect(h, 'ein Hören-Ort').toBeTruthy();
    await laut(page, h.raum, { flaggen: { ['gehoert:' + h.melodie]: true, ['notiert:' + h.melodie]: true } });
    await ort(page, h.id).click();
    await expect.poll(() => klingt(page)).toBe(true);
    const st = page.locator('.hud #klangstopp'); // in der Kopfleiste, dort verdeckt er keinen Ort
    await expect(st).toBeVisible();
    const box = await st.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44);
    await page.keyboard.press('Escape');
    await expect.poll(() => klingt(page)).toBe(false);
    await expect(st).toHaveCount(0);
    await expect(page.locator('#notenzeile svg.mitlesen')).toHaveCount(0);
    // noch einmal hin und mit dem Knopf anhalten
    if (await talk(page).count()) await spricht(page);
    await expect.poll(() => page.evaluate(() => W.busy)).toBe(false); await klickSchutzVorbei(page);
    await ort(page, h.id).click();
    await expect.poll(() => klingt(page)).toBe(true);
    await st.click();
    await expect.poll(() => klingt(page)).toBe(false);
    await expect(st).toHaveCount(0);
  });

  test('Mittippen: der eigene Stopp-Knopf steht im Fenster; Esc hält zuerst den Klang an, das zweite Esc schließt das Fenster', async ({ page }) => {
    await laut(page, 'markt', { flaggen: { 'instrument:triangel': true, 'gehoert:marsch': true, 'kennt:marsch': true } });
    await page.locator('#nbbtn').click();
    const t = page.locator('.ov2.notizbuch [data-tipp]').first();
    for (let i = 0; i < 20 && !(await t.isVisible()); i++) await page.locator('.ov2.notizbuch #nbvor').click();
    await t.click();
    const f = page.locator('.ov2.spielen');
    await expect(f).toBeVisible();
    await f.locator('[data-tz="los"]').click(); // erst die Erklärung, dann „Los“ (B18): ein Takt Einzählen, dann die Musik
    await expect.poll(() => klingt(page), { timeout: 8000 }).toBe(true);
    await expect(f.locator('[data-tz="los"]')).toHaveClass(/stoppt/); // der Startknopf ist jetzt der Stopp-Knopf
    await page.keyboard.press('Escape');
    await expect.poll(() => klingt(page)).toBe(false);
    await expect(f).toBeVisible();
    await expect(f.locator('[data-tz="los"]')).not.toHaveClass(/stoppt/);
    await page.keyboard.press('Escape');
    await expect(f).toHaveCount(0);
  });

  test('Nachspielen: „Anhören“ (Einzeltöne) wird zum Stopp; danach kommen keine Töne mehr', async ({ page }) => {
    await laut(page, 'markt', { flaggen: { 'instrument:floete': true, 'gehoert:marsch': true, 'kennt:marsch': true } });
    const n = await page.evaluate(() => KATALOG.melodien.marsch.noten.length);
    await page.locator('#nbbtn').click();
    const s = page.locator('.ov2.notizbuch [data-spiel="floete"][data-mel="marsch"]');
    for (let i = 0; i < 20 && !(await s.isVisible()); i++) await page.locator('.ov2.notizbuch #nbvor').click();
    await s.click();
    const f = page.locator('.ov2.spielen');
    for (let i = 0; i < n; i++) await f.locator('#sptipp').click();
    const an = f.locator('[data-a="nochmal"]'), vorher = await an.innerHTML();
    await page.evaluate(() => { window.__toene = []; });
    await an.click();
    await expect(an).toHaveClass(/stoppt/);
    await expect.poll(() => page.evaluate(() => window.__toene.length)).toBeGreaterThan(0);
    await an.click();
    const bis = await page.evaluate(() => window.__toene.length);
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.__toene.length)).toBe(bis);
    expect(bis).toBeLessThan(n);
    expect(await an.innerHTML()).toBe(vorher);
    await expect(f).toBeVisible();
  });
});
