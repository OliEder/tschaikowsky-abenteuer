/* Prototyp der Spielwelt im Browser: Markt → Theaterbüro → Arbeitszimmer bis zum ersten Notenblatt. */
const { test, expect } = require('@playwright/test');

const ort = (page, id) => page.locator(`#sc [data-id="${id}"]`);
const titel = page => page.locator('.hud b');
const talk = page => page.locator('.play[data-mode="talk"]');

/* Klickt Sprechblasen weg, solange eine offen ist. Folgt direkt ein zweites Gespräch, wird es mit weggeklickt. */
async function spricht(page) {
  await talk(page).waitFor({ timeout: 15000 });
  for (let i = 0; i < 12 && (await talk(page).count()); i++) {
    await page.locator('#nx').click();
    await page.waitForTimeout(60);
  }
}

async function neuesSpiel(page) {
  await page.goto('/index.html');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true })); });
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('#sc').waitFor();
}

test('Prototyp: vom Markt bis zum ersten Notenblatt', async ({ page }) => {
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));

  await neuesSpiel(page);
  await expect(titel(page)).toContainText('Weihnachtsmarkt');

  await ort(page, 'hebel').click(); await spricht(page);
  await ort(page, 'stand').click(); await spricht(page);
  await expect(page.locator('#inv .slot')).toHaveCount(1);

  // Karte: zum Theater
  await ort(page, 'zum_theater').click();
  await page.locator('#kgo').click();
  await expect(titel(page)).toContainText('Theaterbüro');

  // Tür ist gesperrt und sagt warum; Pip gibt drei Stufen, die sich unterscheiden
  await ort(page, 'tuer').click();
  await talk(page).waitFor();
  await expect(page.locator('#p .say')).toContainText('abgeschlossen');
  await spricht(page);
  const hinweise = [];
  for (let i = 0; i < 2; i++) {
    await page.locator('#pip').click();
    await talk(page).waitFor();
    hinweise.push(await page.locator('#p .say').innerText());
    await spricht(page);
  }
  expect(hinweise[0]).not.toBe(hinweise[1]);

  // Wissensschloss: Jahr vom Kalender
  await ort(page, 'kalender').click(); await spricht(page);
  await ort(page, 'schublade').click();
  for (const k of ['1', '8', '9', '2']) await page.locator(`.keys [data-k="${k}"]`).click();
  await page.locator('#nx').click();
  await spricht(page);
  await expect(page.locator('#inv [data-g="schluessel"]')).toHaveCount(1);

  // zweite Papierhälfte, beide kombinieren
  await ort(page, 'papierkorb').click(); await spricht(page);
  await expect(page.locator('#inv .slot')).toHaveCount(3);
  await page.locator('#inv [data-g="blatt_a"]').click();
  await page.locator('#inv [data-g="blatt_b"]').click();
  await spricht(page);
  await expect(page.locator('#inv [data-g="notenblatt"]')).toHaveCount(1);
  await expect(page.locator('#inv .slot')).toHaveCount(2);

  // Schlüssel benutzen: erst antippen, dann die Tür
  await page.locator('#inv [data-g="schluessel"]').click();
  await ort(page, 'tuer').click();
  await expect(titel(page)).toContainText('Arbeitszimmer');

  // Notenpult ist noch leer, solange das Klavier nicht gespielt wurde
  await page.locator('#inv [data-g="notenblatt"]').click();
  await ort(page, 'notenpult').click();
  await talk(page).waitFor();
  await expect(page.locator('#p .say')).toContainText('leer');
  await spricht(page);

  // Musikort: Hörrätsel
  await ort(page, 'klavier').click();
  await page.locator('.opt', { hasText: 'Marsch' }).first().click();
  await page.locator('#nx').click();
  await spricht(page);

  // Notenblatt auf das Pult: Ziel erreicht
  await page.locator('#inv [data-g="notenblatt"]').click();
  await ort(page, 'notenpult').click();
  await spricht(page);
  const welt = await page.evaluate(() => JSON.parse(localStorage.getItem('nuss-v2')).welt);
  expect(welt.blaetter).toEqual(['b1']);

  // Spielstand bleibt nach dem Neuladen
  await page.reload();
  await expect(page.locator('#weltgo')).toContainText('Weiter');
  await page.locator('#weltgo').click();
  await expect(titel(page)).toContainText('Arbeitszimmer');

  expect(fehler).toEqual([]);
});

test('Orte lassen sich per Tastatur bedienen', async ({ page }) => {
  await neuesSpiel(page);
  await ort(page, 'stand').focus();
  await page.keyboard.press('Enter');
  await talk(page).waitFor();
  await expect(page.locator('#p .say')).toContainText('Notenblatt');
});

test.describe('mit Bewegung', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });
  test('die Figur läuft zum Ort, statt zu springen', async ({ page }) => {
    await neuesSpiel(page);
    const vorher = await page.locator('#held').getAttribute('transform');
    await ort(page, 'stand').dispatchEvent('click');
    await page.waitForTimeout(500);
    const unterwegs = await page.locator('#held').getAttribute('transform');
    expect(unterwegs).not.toBe(vorher);
    await talk(page).waitFor();
    const da = await page.locator('#held').getAttribute('transform');
    expect(da).not.toBe(unterwegs);
  });
});

/* ---------- Nachgeschärft nach der Browser-Prüfung der Darstellung ---------- */

/* Startet mit einem vorgegebenen Spielstand (nuss-v2.welt) und bleibt auf der Übersicht. */
async function mitStand(page, welt) {
  await page.goto('/index.html');
  await page.evaluate(w => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, welt);
  await page.reload();
}
const stand = (zusatz = {}) => ({ raum: 'buero', pos: [24, 88], tasche: [], flaggen: {}, erledigt: {}, blaetter: [], stufe: {}, ...zusatz });
const gespeichert = page => page.evaluate(() => JSON.parse(localStorage.getItem('nuss-v2')).welt);

test.describe('Spielstand aus dem Speicher', () => {
  test('ein unbekannter Gegenstand fliegt raus, der Fortschritt bleibt', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await mitStand(page, stand({ tasche: ['gibtsnicht', 'schluessel'] }));
    await expect(page.locator('#weltgo')).toContainText('Weiter');
    await page.locator('#weltgo').click();
    await expect(titel(page)).toContainText('Theaterbüro');
    await expect(page.locator('#inv .slot')).toHaveCount(1);
    await expect(page.locator('#inv [data-g="schluessel"]')).toHaveCount(1);
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    expect(fehler).toEqual([]);
  });

  test('ohne erledigt beginnt das Spiel neu im Markt', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    const ohne = stand();
    delete ohne.erledigt;
    await mitStand(page, ohne);
    await expect(page.locator('#weltgo')).toContainText('Los geht');
    await expect(page.locator('#weltneu')).toHaveCount(0);
    await page.locator('#weltgo').click();
    await expect(titel(page)).toContainText('Weihnachtsmarkt');
    await expect(page.locator('#inv .slot')).toHaveCount(0);
    await ort(page, 'hebel').click();
    await talk(page).waitFor();
    expect(fehler).toEqual([]);
  });

  const kaputt = {
    'Raum ist ein geerbter Schlüssel': stand({ raum: 'constructor' }),
    'Raum gibt es nicht': stand({ raum: 'keller' }),
    'Position mit nur einer Zahl': stand({ pos: [24] }),
    'Position mit drei Zahlen': stand({ pos: [24, 88, 5] }),
    'Position mit Text': stand({ pos: ['a', 'b'] }),
    'Position mit null': stand({ pos: [null, 88] }),
    'Tasche ist ein Objekt': stand({ tasche: {} }),
    'Blätter sind ein Text': stand({ blaetter: 'b1' }),
    'Flaggen sind ein Array': stand({ flaggen: [] }),
    'Stufe ist null': stand({ stufe: null }),
  };
  for (const [name, welt] of Object.entries(kaputt)) {
    test('beschädigter Spielstand (' + name + '): neues Spiel statt Absturz', async ({ page }) => {
      const fehler = [];
      page.on('pageerror', e => fehler.push(e.message));
      await mitStand(page, welt);
      await expect(page.locator('#weltgo')).toContainText('Los geht');
      await page.locator('#weltgo').click();
      await expect(titel(page)).toContainText('Weihnachtsmarkt');
      await ort(page, 'hebel').click();
      await talk(page).waitFor();
      expect(fehler).toEqual([]);
    });
  }
});

test.describe('Karte', () => {
  test('die Karte sperrt die Seite dahinter und gibt sie danach wieder frei', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'zum_theater').click();
    await page.locator('#kgo').waitFor();
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    await expect(page.locator('.ov2')).toHaveAttribute('aria-modal', 'true');
    // Der Fokus kommt nicht hinter die Karte (dort liegen Zurück-Pfeil, Vorlesen, Orte)
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement.closest('.play')), 'Tab ' + (i + 1)).toBe(false);
    }
    await expect(page.locator('.ov2')).toHaveCount(1);
    // Weiter zum Theater
    await page.locator('#kgo').click();
    await expect(titel(page)).toContainText('Theaterbüro');
    await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    await expect(page.locator('.ov2')).toHaveCount(0);
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
  });

  test('die Karte räumt sich weg, wenn das Spiel verlassen wird', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'zum_theater').click();
    await page.locator('#kgo').waitFor();
    await page.evaluate(() => draw()); // wie die Zurück-Taste im Kopf
    await expect(page.locator('.ov2')).toHaveCount(0, { timeout: 2000 });
    await expect(page.locator('#weltgo')).toBeVisible();
    // Der Spielstand wurde schon beim Antippen des Ausgangs gespeichert: es geht im Theaterbüro weiter.
    await page.locator('#weltgo').click();
    await expect(titel(page)).toContainText('Theaterbüro');
    await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
  });

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('auch mitten in der Fahrt: Zurück räumt die Karte weg', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'zum_theater').dispatchEvent('click');
      await page.locator('#kgo').waitFor();
      await page.locator('#kgo').click();
      await page.waitForTimeout(300);
      await page.evaluate(() => draw());
      await expect(page.locator('.ov2')).toHaveCount(0, { timeout: 2000 });
      await expect(page.locator('#weltgo')).toBeVisible();
    });
  });
});

test.describe('Rätsel im kleinen Querformat', () => {
  test.use({ viewport: { width: 667, height: 375 } });

  test('Leiste und Pip weichen der Frage, ein Knopf führt zurück in den Raum', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await mitStand(page, stand({ tasche: ['blatt_a'], erledigt: { 'markt.stand': true } }));
    await page.locator('#weltgo').click();
    await expect(page.locator('#inv')).toBeVisible();
    await expect(page.locator('#pip')).toBeVisible();

    await ort(page, 'schublade').click();
    await expect(page.locator('.keys')).toBeVisible();
    await expect(page.locator('#inv')).toBeHidden();
    await expect(page.locator('#pip')).toBeHidden();
    await expect(page.locator('#zurueck')).toBeVisible();

    // Zurück in den Raum: Panel weg, Leiste und Pip wieder da, der Raum lässt sich bedienen
    await page.locator('#zurueck').click();
    await expect(page.locator('#p')).toBeHidden();
    await expect(page.locator('#inv')).toBeVisible();
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('.world')).not.toHaveClass(/raetsel/);
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    await spricht(page);

    // Das Rätsel lässt sich danach noch lösen. Während "Richtig!" steht, gibt es keinen Weg zurück mehr.
    await ort(page, 'schublade').click();
    for (const k of ['1', '8', '9', '2']) await page.locator(`.keys [data-k="${k}"]`).click();
    await expect(page.locator('#nx')).toBeVisible();
    await expect(page.locator('#zurueck')).toBeHidden();
    await page.locator('#nx').click();
    await spricht(page);
    await expect(page.locator('#inv [data-g="schluessel"]')).toHaveCount(1);
    await expect(page.locator('#inv')).toBeVisible();
    await expect(page.locator('.world')).not.toHaveClass(/raetsel/);
    const welt = await gespeichert(page);
    expect(welt.tasche).toContain('schluessel');
    expect(welt.erledigt['buero.schublade']).toBe(true);
    expect(fehler).toEqual([]);
  });

  test('auch das Hörrätsel hat einen Weg zurück', async ({ page }) => {
    await mitStand(page, stand({ raum: 'arbeitszimmer', pos: [36, 90], tasche: ['schluessel'], erledigt: { 'buero.schublade': true } }));
    await page.locator('#weltgo').click();
    await ort(page, 'klavier').click();
    await expect(page.locator('.opt').first()).toBeVisible();
    await expect(page.locator('#inv')).toBeHidden();
    await expect(page.locator('#pip')).toBeHidden();
    await page.locator('#zurueck').click();
    await expect(page.locator('#p')).toBeHidden();
    await expect(page.locator('#inv')).toBeVisible();
    await ort(page, 'tsch').click();
    await talk(page).waitFor();
  });
});
