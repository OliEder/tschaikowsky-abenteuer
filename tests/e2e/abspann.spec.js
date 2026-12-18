/* Spielende: Tafel, Abspann, Schlussbild */
const { test, expect } = require('@playwright/test');
const { starte } = require('./hilfen/basis');
const { logeStand } = require('./hilfen/akt4');

test.describe('Spielende: Tafel „Ende“, Abspann, Schlussbild', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  const druecke = (loc) => loc.click();
  const ende = async (page, akt = 4, ruhig = false) => {
    await page.emulateMedia({ reducedMotion: ruhig ? 'reduce' : 'no-preference' });
    await starte(page, logeStand());
    await page.evaluate(a => { W.busy = true; aktEnde(a, () => { window.__weiter = true; }); }, akt);
  };
  test('Akt 4: Tafel statt Fenster; Taste, Überspringen, Escape, „Abspann noch einmal“, „Weiter spielen“', async ({ page }) => {
    await ende(page);
    await expect(page.locator('.ov2.spielende .et')).toHaveCount(1);
    await expect(page.locator('.ov2.aktende')).toHaveCount(0);
    await expect(page.locator('.ov2.spielende[role="dialog"] h1.nurlesen')).toHaveText('Ende. Das Abenteuer ist geschafft.');
    expect(await page.evaluate(() => W.busy)).toBe(true);
    await page.waitForTimeout(1200);
    await page.keyboard.press('x');
    await expect(page.locator('.ov2.spielende .ab')).toHaveCount(1);
    await expect(page.locator('.abtitel')).toHaveText(await page.evaluate(() => ABSPANN.titel));
    // Leertaste hält an und lässt weiterlaufen
    await page.waitForTimeout(700);
    const y = () => page.locator('.abband').evaluate(e => e.style.transform);
    await page.keyboard.press('Space'); await expect(page.locator('#abpause')).toHaveAttribute('aria-pressed', 'true');
    const a = await y(); await page.waitForTimeout(500); expect(await y()).toBe(a);
    await page.keyboard.press('ArrowDown'); expect(await y()).not.toBe(a);
    await page.keyboard.press('Space'); await expect(page.locator('#abpause')).toHaveAttribute('aria-pressed', 'false');
    await druecke(page.locator('#abskip'), 'Überspringen');
    await expect(page.locator('.ov2.aktende.schluss #aktende-titel')).toContainText('geschafft');
    await druecke(page.locator('#aeabspann'), 'Abspann noch einmal');
    await expect(page.locator('.ov2.spielende .ab')).toHaveCount(1);
    await page.waitForTimeout(700); await page.keyboard.press('Escape');
    await expect(page.locator('.ov2.aktende.schluss')).toHaveCount(1);
    expect(await page.evaluate(() => W.busy)).toBe(true);
    await druecke(page.locator('#aeweiter'), 'Weiter spielen');
    await expect(page.locator('.ov2')).toHaveCount(0);
    expect(await page.evaluate(() => [W.busy, window.__weiter])).toEqual([false, true]);
  });
  test('Tafel: der Schriftzug ist ein geladenes Bild im Rahmen und über dem Knopf; Fotos je Format', async ({ page }) => {
    const FOTOS = process.env.TAFEL_FOTOS;
    for (const [b, h, name] of [[1440, 900, 'gross'], [390, 844, 'hoch'], [844, 390, 'quer']]) {
      await page.setViewportSize({ width: b, height: h });
      await ende(page);
      await page.evaluate(() => document.body.classList.add('anyway')); // „Trotzdem spielen“ im Hochformat
      const bild = page.locator('.ov2.spielende .et-bild');
      await expect(bild).toHaveCount(1);
      await expect(page.locator('.ov2.spielende .et text')).toHaveCount(0);
      await expect(page.locator('#etweiter')).toBeVisible({ timeout: 4000 });
      const m = await page.evaluate(() => { const r = document.querySelector('.et-bild').getBoundingClientRect(), k = document.querySelector('#etweiter').getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, u: r.bottom, w: r.width, kopf: k.top }; });
      expect(m.x, 'Abstand links ' + name).toBeGreaterThan(40); expect(b - m.r, 'Abstand rechts ' + name).toBeGreaterThan(40);
      expect(m.y, 'Abstand oben ' + name).toBeGreaterThan(40); expect(m.u, 'über dem Knopf ' + name).toBeLessThan(m.kopf);
      if (b > h) expect(m.w / b).toBeGreaterThan(.35); else expect(m.w / b).toBeGreaterThan(.65);
      expect(await page.evaluate(() => { const i = new Image(); i.src = 'img/ui/ende-schriftzug.webp'; return i.decode().then(() => i.naturalWidth); }), 'Bild geladen').toBe(862);
      if (FOTOS) await page.screenshot({ path: `${FOTOS}/tafel-${name}.png` });
    }
  });
  test('Tafel: lädt das Bild nicht, steht das Wort als Text', async ({ page }) => {
    await page.route('**/img/ui/ende-schriftzug.webp', r => r.abort());
    await ende(page);
    await expect(page.locator('.ov2.spielende .et')).toHaveCount(1, { timeout: 6000 });
    await expect(page.locator('.ov2.spielende .et-bild')).toHaveCount(0);
    await expect(page.locator('.ov2.spielende .et-haupt')).toHaveText('Ende');
  });
  test('die Tafel geht von selbst weiter; Escape auf der Tafel führt zum Abspann', async ({ page }) => {
    await ende(page);
    await expect(page.locator('.ov2.spielende .ab')).toHaveCount(1, { timeout: 9000 });
    await page.evaluate(() => { document.querySelector('.ov2.spielende').remove(); });
    await ende(page);
    await page.waitForTimeout(1200); await page.keyboard.press('Escape');
    await expect(page.locator('.ov2.spielende .ab')).toHaveCount(1);
  });
  test('Bewegung reduzieren: die Tafel bleibt stehen, der Abspann ist eine Seite zum Blättern', async ({ page }) => {
    await ende(page, 4, true);
    await page.waitForTimeout(6500);
    await expect(page.locator('.ov2.spielende .et.ruhig')).toHaveCount(1);
    await expect(page.locator('#etweiter')).toBeVisible();
    await druecke(page.locator('#etweiter'), 'Weiter');
    await expect(page.locator('.ov2.spielende .ab.ruhig')).toHaveCount(1);
    await expect(page.locator('#abpause')).toHaveCount(0);
    await page.waitForTimeout(3000);
    expect(await page.locator('.abband').evaluate(e => e.style.transform)).toBe('');
    expect(await page.locator('#abfenster').evaluate(e => [e.scrollTop, e.scrollHeight > e.clientHeight])).toEqual([0, true]);
    await page.keyboard.press('Escape');
    await expect(page.locator('.ov2.aktende.schluss')).toHaveCount(1);
  });
  test('Akt 3 zeigt weiter das Fenster „Ende von Akt 3“', async ({ page }) => {
    await ende(page, 3);
    await expect(page.locator('.ov2.aktende #aktende-titel')).toContainText('Ende von Akt 3');
    await expect(page.locator('.ov2.spielende')).toHaveCount(0);
    await expect(page.locator('#aeabspann')).toHaveCount(0);
  });
});
