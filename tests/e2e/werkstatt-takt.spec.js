/* Werkstatt-Seite des Notenspiels (werkstatt/takt/): lädt nach dem Schnitt in Kern und Schale ohne Konsolenfehler, eine Runde lässt sich spielen, das Ergebnis erscheint. */
const { test, expect } = require('@playwright/test');
const { spieleRunde } = require('./hilfen/notenspiel');

const ohneFehler = (page) => { const f = []; page.on('pageerror', (e) => f.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') f.push(m.text()); }); return f; };

test.describe('Werkstatt: Notenspiel', () => {
  test('die Seite lädt, das Menü steht, die Knöpfe des Instruments sind da', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/werkstatt/takt/index.html');
    await expect(page.locator('#menue')).toBeVisible();
    await expect(page.locator('#w-inst .chip')).toHaveCount(11); // Flöte, Triangel, Tamburin, die Einknopf-Instrumente des Spiels und die Melodieinstrumente
    await expect(page.locator('.ns-knopf')).toHaveCount(1);
    await page.locator('#w-inst .chip', { hasText: 'Tamburin' }).click();
    await expect(page.locator('.ns-knopf')).toHaveCount(2);
    expect(fehler).toEqual([]);
  });

  test('Stufen der Flöte: die Wahl erscheint bei Flöte, Harfe und Klavier (nicht beim Glockenspiel), Stufe 2 ist mit den Tasten der Tonknöpfe spielbar, der Bestwert trägt die Stufe', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/werkstatt/takt/index.html');
    await page.evaluate(() => localStorage.removeItem('nuss-werkstatt-takt'));
    await page.reload();
    await expect(page.locator('#zeile-schwer')).toBeVisible();
    await expect(page.locator('#w-schwer .chip')).toHaveText(['1 Rhythmus', '2 Töne mit Namen', '3 Töne ohne Namen', '4 Vom Blatt']);
    await page.locator('#w-inst .chip', { hasText: 'Glockenspiel' }).click();
    await expect(page.locator('#zeile-schwer')).toBeHidden();
    await page.locator('#w-inst .chip', { hasText: 'Flöte' }).click();
    await page.locator('#w-schwer .chip', { hasText: 'Töne mit Namen' }).click();
    await page.locator('#w-stufe .chip', { hasText: 'Mitspielen' }).click();
    await page.locator('#start').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 15000 });
    expect(await page.evaluate(() => window.__takt.schwer)).toBe(2);
    expect(await page.locator('.ns-knopf.th').evaluateAll(l => l.map(b => b.dataset.ton))).toEqual(['d5', 'e5', 'f#5']);
    await spieleRunde(page, { art: 'tastatur' });
    await expect(page.locator('#ergebnis')).toBeVisible();
    const erg = await page.evaluate(() => window.__takt.ergebnis);
    expect(erg.getroffen).toBe(erg.gesamt);
    const sp = await page.evaluate(() => JSON.parse(localStorage.getItem('nuss-werkstatt-takt')));
    expect(Object.keys(sp).some(k => /^floete\|\w+\|s2$/.test(k))).toBe(true);
    expect(sp.schwerWahl.floete).toBe(2);
    await page.reload(); // die Stufe wird je Instrument gemerkt
    await expect(page.locator('#w-schwer .chip[aria-pressed="true"]')).toHaveText('2 Töne mit Namen');
    expect(fehler).toEqual([]);
  });

  for (const [name, schluessel] of [['Harfe', 'harfe'], ['Klavier', 'klavier']]) {
    test(`Stufen: ${name} in Stufe 2, eine Runde mit den Tonknöpfen; Stufe und Bestwert gehören zum Instrument`, async ({ page }) => {
      const fehler = ohneFehler(page);
      await page.goto('/werkstatt/takt/index.html');
      await page.evaluate(() => localStorage.removeItem('nuss-werkstatt-takt'));
      await page.reload();
      await page.locator('#w-inst .chip', { hasText: name }).click();
      await expect(page.locator('#zeile-schwer')).toBeVisible();
      await page.locator('#w-schwer .chip', { hasText: 'Töne mit Namen' }).click();
      await page.locator('#w-stufe .chip', { hasText: 'Mitspielen' }).click();
      await page.locator('#start').click();
      await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 15000 });
      expect(await page.evaluate(() => window.__takt.schwer)).toBe(2);
      expect(await page.locator('.ns-knopf.th').evaluateAll(l => l.map(b => b.dataset.ton))).toEqual(['d5', 'e5', 'f#5']);
      await spieleRunde(page, { art: 'tastatur' });
      await expect(page.locator('#ergebnis')).toBeVisible();
      const erg = await page.evaluate(() => window.__takt.ergebnis);
      expect(erg.getroffen).toBe(erg.gesamt);
      const toene = await page.evaluate(() => window.__takt.toene); // neben den Tönen des Instruments klingen nur Klick und Mitzählen
      expect(toene.some(d => d.startsWith(schluessel + '/'))).toBe(true); expect(toene.some(d => d.startsWith('floete/'))).toBe(false);
      const sp = await page.evaluate(() => JSON.parse(localStorage.getItem('nuss-werkstatt-takt')));
      expect(Object.keys(sp).some(k => new RegExp(`^${schluessel}\\|\\w+\\|s2$`).test(k))).toBe(true);
      expect(sp.schwerWahl[schluessel]).toBe(2); expect(sp.schwerWahl.floete).toBeUndefined();
      expect(fehler).toEqual([]);
    });
  }

  test('eine Runde mit der Tastatur: Einzählen, spielen, Ergebnis mit Punkten', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/werkstatt/takt/index.html');
    await page.locator('#w-inst .chip', { hasText: 'Triangel' }).click();
    await page.locator('summary').click();
    await page.locator('#e-takte').selectOption('4');
    await page.locator('#start').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 15000 });
    await spieleRunde(page, { art: 'tastatur' });
    await expect(page.locator('#ergebnis')).toBeVisible();
    const erg = await page.evaluate(() => window.__takt.ergebnis);
    expect(erg.gesamt).toBeGreaterThan(3);
    expect(erg.getroffen).toBe(erg.gesamt);
    expect(erg.geschafft).toBe(true);
    await page.locator('#nochmal').click();
    await page.waitForFunction(() => window.__takt.phase !== 'ruhe');
    await page.locator('.ns-stopp').click();
    await expect(page.locator('#menue')).toBeVisible();
    expect(fehler).toEqual([]);
  });
});
