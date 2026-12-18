/* Spielerwahl: Fenster, Fokus, Wahl, Verlassen */
const { test, expect } = require('@playwright/test');
const { ANFANG, R, gespeichert, inTasche, mitStand, neuesSpiel, stand, titel } = require('./hilfen/basis');

/* ---------- Spielerwahl (A0, A0b) ---------- */
test.describe('Spielerwahl', () => {
  const wahl = page => page.locator('.spielerwahl');
  const imFenster = page => page.evaluate(() => !!document.activeElement.closest('.spielerwahl'));

  test('ohne Wahl erscheint das Fenster, Escape und Tab lassen es offen, die Wahl bleibt im Spielstand', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await mitStand(page, null);
    await page.locator('#weltgo').click();
    await expect(wahl(page)).toBeVisible();
    await expect(page.locator('#sc')).toHaveCount(0);
    await expect(wahl(page)).toHaveAttribute('role', 'dialog');
    await expect(wahl(page)).toHaveAttribute('aria-modal', 'true');
    // der zugängliche Name ist die sichtbare Frage
    await expect(wahl(page)).toHaveAccessibleName('Wer tanzt am Theater?');
    await expect(wahl(page).locator('.q')).toHaveText('Wer tanzt am Theater?');
    await expect(page.getByRole('button', { name: 'Mädchen' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(wahl(page)).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Junge' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Mädchen' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Junge' })).toBeFocused();
    await page.keyboard.press('Enter');
    await page.locator('#sc').waitFor();
    await expect(wahl(page)).toHaveCount(0);
    await expect(page.locator('#heldk image[href="img/spieler/junge.webp"]')).toHaveCount(1);
    expect((await gespeichert(page)).spieler).toBe('junge');
    // nach dem Neuladen wird nicht noch einmal gefragt
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await expect(wahl(page)).toHaveCount(0);
    await expect(page.locator('#heldk image[href="img/spieler/junge.webp"]')).toHaveCount(1);
    expect(fehler).toEqual([]);
  });

  test('die Porträts sind Schmuck (alt leer), der Name steht auf der Schaltfläche', async ({ page }) => {
    await mitStand(page, null);
    await page.locator('#weltgo').click();
    const imgs = wahl(page).locator('button[data-sp] img');
    await expect(imgs).toHaveCount(2);
    for (let i = 0; i < 2; i++) expect(await imgs.nth(i).getAttribute('alt')).toBe('');
  });

  test('Klick auf den Hintergrund, dann Shift+Tab und Tab: der Fokus bleibt im Fenster, die Seite dahinter ist gesperrt', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await mitStand(page, null);
    await page.locator('#weltgo').click();
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    await wahl(page).locator('.q').click(); // freie Stelle im Fenster, der Fokus wandert auf die Seite
    for (const taste of ['Shift+Tab', 'Shift+Tab', 'Tab', 'Tab', 'Tab']) {
      await page.keyboard.press(taste);
      expect(await imFenster(page), taste).toBe(true);
    }
    // die Leiste hinter dem Fenster ist nicht zu erreichen, auch nicht mit der Maus
    await expect(page.locator('#sbk')).not.toBeFocused();
    await page.locator('[data-sp="maedchen"]').click();
    await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    expect(fehler).toEqual([]);
  });

  test('nach der Wahl hat ein Ort im Raum den Fokus', async ({ page }) => {
    await mitStand(page, { raum: 'markt', pos: [60, 88], tasche: ['karte'], flaggen: ANFANG, erledigt: {}, blaetter: [], stufe: {} }); // ohne Anfangsszene (die setzt den Fokus selbst)
    await page.locator('#weltgo').click();
    await page.locator('[data-sp="junge"]').click();
    await page.locator('#sc').waitFor();
    expect(await page.evaluate(() => !!document.activeElement.closest('#spl [data-id]'))).toBe(true);
  });

  test('wird das Spiel bei offenem Fenster verlassen, räumt sich das Fenster weg', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await mitStand(page, null);
    await page.locator('#weltgo').click();
    await expect(wahl(page)).toBeVisible();
    await page.evaluate(() => draw()); // wie die Zurück-Taste im Kopf
    await expect(wahl(page)).toHaveCount(0, { timeout: 2000 });
    await expect(page.locator('#weltgo')).toBeVisible();
    expect(fehler).toEqual([]);
  });

  test.describe('sehr schmaler Bildschirm (300×568)', () => {
    test.use({ viewport: { width: 300, height: 568 } });
    test('beide Schaltflächen liegen im Kasten', async ({ page }) => {
      await mitStand(page, null);
      await page.locator('#weltgo').click();
      const m = await page.evaluate(() => {
        const box = document.querySelector('.spielerwahl .mbox').getBoundingClientRect();
        return [...document.querySelectorAll('.spielerwahl [data-sp]')].map(b => { const r = b.getBoundingClientRect(); return { l: r.left - box.left, r: box.right - r.right, b: r.bottom, w: r.width }; });
      });
      for (const b of m) { expect(b.l).toBeGreaterThanOrEqual(0); expect(b.r).toBeGreaterThanOrEqual(0); }
    });
  });

  test('Mädchen: das Bild liegt im Raum', async ({ page }) => {
    await neuesSpiel(page);
    await expect(page.locator('#heldk image[href="img/spieler/maedchen.webp"]')).toHaveCount(1);
    await expect(page.locator('#heldk image[href="img/held.svg"]')).toHaveCount(0);
    expect((await gespeichert(page)).spieler).toBe('maedchen');
  });

  const ohneWahl = { 'alter Stand ohne Wahl': undefined, 'unbekannte Wahl': 'constructor', 'Wahl ist kein Text': 7 };
  for (const [name, wert] of Object.entries(ohneWahl)) {
    test('Spielstand (' + name + '): es wird gefragt, der Fortschritt bleibt', async ({ page }) => {
      const fehler = [];
      page.on('pageerror', e => fehler.push(e.message));
      await mitStand(page, stand({ spieler: wert, tasche: ['schluessel'] }));
      await expect(page.locator('#weltgo')).toContainText('Weiter');
      await page.locator('#weltgo').click();
      await expect(wahl(page)).toBeVisible();
      await page.locator('[data-sp="junge"]').click();
      await expect(titel(page)).toContainText(R.buero.titel);
      expect(await inTasche(page, 'schluessel')).toBe(true);
      await expect(page.locator('#heldk image[href="img/spieler/junge.webp"]')).toHaveCount(1);
      expect(fehler).toEqual([]);
    });
  }
});
