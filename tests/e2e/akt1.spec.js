/* Akt-1-Ausschnitt im Browser: Spielerwahl (A0), Karte als Mittelpunkt (A8). Weitere Abschnitte folgen mit A9 und A10. */
const { test, expect } = require('@playwright/test');

const ort = (page, id) => page.locator(`#sc [data-id="${id}"]`);
const titel = page => page.locator('.hud b');
const karte = page => page.locator('.ov2.karte');

async function neuesSpiel(page) {
  await page.goto('/index.html');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true })); });
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('[data-sp="maedchen"]').click();
  await page.locator('#sc').waitFor();
}
/* Startet mit einem vorgegebenen Spielstand (nuss-v2.welt) und bleibt auf der Übersicht. */
async function mitStand(page, welt) {
  await page.goto('/index.html');
  await page.evaluate(w => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, welt);
  await page.reload();
}
const stand = (zusatz = {}) => ({ spieler: 'maedchen', raum: 'buero', pos: [24, 88], tasche: [], flaggen: {}, erledigt: {}, blaetter: [], stufe: {}, ...zusatz });
const gespeichert = page => page.evaluate(() => JSON.parse(localStorage.getItem('nuss-v2')).welt);

test.describe('Karte als Mittelpunkt', () => {
  test('der Wegweiser öffnet die Karte mit drei Zielen, die aktuelle Station trägt 📍', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await expect(karte(page)).toBeVisible();
    await expect(karte(page).locator('button[data-st]')).toHaveCount(3);
    await expect(karte(page).locator('button[data-st="markt"]')).toContainText('📍');
    await expect(karte(page).locator('button[data-st="theater"]')).not.toContainText('📍');
    await expect(karte(page).locator('button[data-st="markt"]')).toHaveAccessibleName(/Weihnachtsmarkt \(hier\)/);
    // Kartenbild als erstes Kind der Zeichnung, Wege und Pins darüber
    await expect(karte(page).locator('svg.kartesvg > image').first()).toHaveAttribute('href', 'img/karte.jpg');
    await expect(karte(page).locator('svg.kartesvg polyline.kpfad')).toHaveCount(3);
    await expect(karte(page).locator('svg.kartesvg g.pin')).toHaveCount(3);
    await expect(karte(page).locator('svg.kartesvg g.pin.hier')).toHaveAttribute('data-st', 'markt');
    expect(fehler).toEqual([]);
  });

  test('Klick auf Theater führt vor das Theater, dort liegt der Rückweg zur Karte', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).locator('button[data-st="theater"]').click();
    await expect(titel(page)).toContainText('Vor dem Mariinski-Theater');
    await expect(karte(page)).toHaveCount(0);
    await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    const s = await gespeichert(page);
    expect(s.raum).toBe('theater_aussen');
    // Im Außenraum ist die Station Theater die aktuelle
    await ort(page, 'strasse').click();
    await expect(karte(page).locator('button[data-st="theater"]')).toContainText('📍');
    await expect(karte(page).locator('button[data-st="markt"]')).not.toContainText('📍');
    // weiter zum Buchladen: Außenraum des Buchladens
    await karte(page).locator('button[data-st="buchladen"]').click();
    await expect(titel(page)).toContainText('Vor dem Buchladen');
    expect((await gespeichert(page)).raum).toBe('buchladen_aussen');
  });

  test('Antippen eines Pins auf der Zeichnung fährt ebenfalls', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).locator('svg.kartesvg g.pin[data-st="buchladen"] circle.treffer').click();
    await expect(titel(page)).toContainText('Vor dem Buchladen');
  });

  test('Escape und Zurück schließen die Karte, die Seite dahinter ist wieder frei', async ({ page }) => {
    await neuesSpiel(page);
    for (const wie of ['escape', 'zurueck', 'hier']) {
      await ort(page, 'wegweiser').click();
      await karte(page).waitFor();
      if (wie === 'escape') await page.keyboard.press('Escape');
      else if (wie === 'zurueck') await karte(page).locator('#kzu').click();
      else await karte(page).locator('button[data-st="markt"]').click(); // Fahrt in die aktuelle Station: bleibt
      await expect(karte(page), wie).toHaveCount(0);
      await expect(page.locator('.play'), wie).not.toHaveAttribute('inert', '');
      await expect(titel(page), wie).toContainText('Weihnachtsmarkt');
      // Der Fokus liegt wieder auf einem Ort im Raum, und Orte lassen sich bedienen
      expect(await page.evaluate(() => !!document.activeElement.closest('#spl')), wie).toBe(true);
    }
  });

  test('Tastatur: Fokus bleibt in der Karte, Enter auf einem Ziel fährt', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).waitFor();
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    await expect(karte(page)).toHaveAttribute('aria-modal', 'true');
    await expect(karte(page)).toHaveAttribute('aria-label', 'Karte');
    // Der Fokus beginnt auf dem ersten Ziel, das nicht die aktuelle Station ist
    await expect(page.locator(':focus')).toHaveAttribute('data-st', 'theater');
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement.closest('.ov2.karte')), 'Tab ' + (i + 1)).toBe(true);
    }
    await page.locator('button[data-st="buchladen"]').focus();
    await page.keyboard.press('Enter');
    await expect(titel(page)).toContainText('Vor dem Buchladen');
  });

  test('der Wegweiser selbst ist per Tastatur erreichbar', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').focus();
    await page.keyboard.press('Enter');
    await expect(karte(page)).toBeVisible();
  });

  test('die Karte räumt sich weg, wenn das Spiel verlassen wird', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).waitFor();
    await page.evaluate(() => draw()); // wie die Zurück-Taste im Kopf
    await expect(karte(page)).toHaveCount(0, { timeout: 2000 });
    await expect(page.locator('#weltgo')).toBeVisible();
  });

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('die Marke läuft sichtbar, währenddessen sind Knöpfe gesperrt und Escape wirkt nicht', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      const start = await page.locator('#kmarke').getAttribute('transform');
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(500);
      const mitte = await page.locator('#kmarke').getAttribute('transform');
      expect(mitte).not.toBe(start);
      await expect(karte(page).locator('button[data-st="buchladen"]')).toBeDisabled();
      await page.keyboard.press('Escape');
      await expect(karte(page)).toHaveCount(1);
      await expect(titel(page)).toContainText('Vor dem Mariinski-Theater', { timeout: 15000 });
      await expect(karte(page)).toHaveCount(0);
    });

    test('Zurück während der Fahrt (Spiel verlassen) räumt die Karte weg', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(300);
      await page.evaluate(() => draw());
      await expect(karte(page)).toHaveCount(0, { timeout: 2000 });
      await expect(page.locator('#weltgo')).toBeVisible();
    });
  });

  for (const [b, h] of [[1100, 700], [568, 320]]) {
    test.describe(`${b}×${h}`, () => {
      test.use({ viewport: { width: b, height: h } });
      test('Karte, Ziele und Zurück passen ohne Scrollen', async ({ page }) => {
        await neuesSpiel(page);
        await ort(page, 'wegweiser').click();
        await karte(page).waitFor();
        const m = await page.evaluate(() => {
          const o = document.querySelector('.ov2.karte'), r = s => document.querySelector(s).getBoundingClientRect();
          return { ueberstand: o.scrollHeight - o.clientHeight, titelOben: r('.mbox .q').top, zuruckUnten: r('#kzu').bottom, hoehe: innerHeight, kartenBreite: r('.kartesvg').width, boxBreite: r('.mbox').width };
        });
        expect(m.ueberstand, 'Karte scrollt').toBeLessThanOrEqual(1);
        expect(m.titelOben).toBeGreaterThanOrEqual(0);
        expect(m.zuruckUnten).toBeLessThanOrEqual(m.hoehe);
        expect(m.kartenBreite).toBeLessThanOrEqual(m.boxBreite);
      });
    });
  }
});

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
    await mitStand(page, null);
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
      await expect(titel(page)).toContainText('Theaterbüro');
      await expect(page.locator('#inv [data-g="schluessel"]')).toHaveCount(1);
      await expect(page.locator('#heldk image[href="img/spieler/junge.webp"]')).toHaveCount(1);
      expect(fehler).toEqual([]);
    });
  }
});
