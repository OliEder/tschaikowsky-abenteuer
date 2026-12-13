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
