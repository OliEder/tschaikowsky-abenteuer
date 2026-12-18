/* Werkstatt-Seite des Notenspiels (werkstatt/takt/): lädt nach dem Schnitt in Kern und Schale ohne Konsolenfehler, eine Runde lässt sich spielen, das Ergebnis erscheint. */
const { test, expect } = require('@playwright/test');
const { spieleRunde } = require('./hilfen/notenspiel');

const ohneFehler = (page) => { const f = []; page.on('pageerror', (e) => f.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') f.push(m.text()); }); return f; };

test.describe('Werkstatt: Notenspiel', () => {
  test('die Seite lädt, das Menü steht, die Knöpfe des Instruments sind da', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/werkstatt/takt/index.html');
    await expect(page.locator('#menue')).toBeVisible();
    await expect(page.locator('#w-inst .chip')).toHaveCount(3 + 2); // Flöte, Triangel, Tamburin und die zwei Einknopf-Instrumente des Spiels
    await expect(page.locator('.ns-knopf')).toHaveCount(1);
    await page.locator('#w-inst .chip', { hasText: 'Tamburin' }).click();
    await expect(page.locator('.ns-knopf')).toHaveCount(2);
    expect(fehler).toEqual([]);
  });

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
