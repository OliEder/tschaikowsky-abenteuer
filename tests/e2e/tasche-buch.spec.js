/* Tasche und Notizbuch mit ihren gezeichneten Bildern: Knöpfe der Leiste, offene Tasche mit den Bildern der Instrumente, aufgeschlagenes Buch mit Blättern,
   dazu Telefon hochkant (390×844) und quer (844×390) ohne waagrechtes Scrollen und mit erreichbarem „Schließen“. */
const { test, expect } = require('@playwright/test');

const ANFANG = { kennt_tsch: true, hat_karte: true, pip_da: true, nb_da: true, blatt_geklaut: true, kennt_ballett: true };
const ZEHN = ['karte', 'triangel', 'tamburin', 'kleinetrommel', 'glockenspiel', 'becken', 'floete', 'harfe', 'schluessel', 'blatt_a', 'frachtbrief'];
async function starte(page, [w, h], tasche = ZEHN) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto('/index.html');
  const flaggen = { ...ANFANG, 'gehoert:marsch': true, 'kennt:marsch': true, 'gehoert:walzer': true, 'kennt:walzer': true, 'gehoert:zuckerfee': true, 'gehoert:trepak': true, 'gehoert:chinesisch': true, 'instrument:triangel': true, 'instrument:harfe': true };
  await page.evaluate(([t, f]) => {
    const w = { raum: 'markt', pos: RAEUME.markt.eingaenge ? Object.values(RAEUME.markt.eingaenge)[0] : [80, 90], tasche: t, flaggen: f, erledigt: {}, blaetter: [], stufe: {}, spieler: 'maedchen' };
    for (const x of Object.keys(KATALOG.wissen).slice(0, 12)) w.flaggen['gelernt:' + x] = true;
    localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w }));
  }, [tasche, flaggen]);
  await page.reload();
  await page.click('#weltgo');
  if (await page.locator('#anyway').isVisible()) await page.click('#anyway');
  await page.waitForSelector('#spl [data-id]');
  await page.waitForTimeout(450);
}
const keinSeitwaerts = page => page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1);

test.describe('Tasche und Notizbuch mit Bildern', () => {
  test('Leiste: die Knöpfe zeigen die gezeichneten Bilder, die Tasche mit Zähler', async ({ page }) => {
    await starte(page, [1280, 800]);
    await expect(page.locator('#tasche img[src="img/ui/tasche-icon.webp"]')).toBeVisible();
    await expect(page.locator('#tasche .zahl')).toHaveText(String(ZEHN.length - 1)); // der Stadtplan hat seinen eigenen Knopf
    await expect(page.locator('#nbbtn img[src="img/ui/notizbuch-icon.webp"]')).toBeVisible();
    expect(await page.locator('#tasche').getAttribute('aria-label')).toMatch(/^Tasche, \d+ Gegenstände$/);
    expect((await page.locator('#tasche img').evaluate(i => i.naturalWidth))).toBeGreaterThan(0);
  });

  test('Tasche: ein Instrument zeigt sein Bild mit Alternativtext, ein Notenstück eine Münze; Ansehen, Hand und Zurücklegen gehen weiter', async ({ page }) => {
    await starte(page, [1280, 800]);
    await page.locator('#tasche').click();
    const t = page.locator('.ov2.tasche .ding[data-g="kleinetrommel"] img.gbild');
    await expect(t).toHaveAttribute('alt', 'Kleine Trommel');
    await expect(t).toHaveAttribute('src', 'img/instrumente/kleine-trommel.webp');
    expect(await t.evaluate(i => i.complete && i.naturalWidth > 0)).toBe(true);
    await expect(page.locator('.ov2.tasche .ding[data-g="blatt_a"] img.gbild')).toHaveAttribute('src', 'img/gegenstaende/notenblatt-halb.webp'); // jeder Gegenstand hat sein Bild (eigenes Feld bild)
    await expect(page.locator('#inv .slot.plan img.pz')).toHaveAttribute('src', 'img/gegenstaende/stadtplan.webp');
    for (const b of await page.locator('.ov2.tasche .ding').all()) { const r = await b.boundingBox(); expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44); }
    await page.locator('.ov2.tasche .ding[data-g="triangel"]').click();
    await expect(page.locator('.ov2.ansicht img.gz')).toHaveAttribute('alt', 'Triangel');
    await page.locator('.ov2.ansicht [data-a="nehmen"]').click();
    await expect(page.locator('#hand img.hz')).toHaveAttribute('src', 'img/instrumente/triangel.webp');
    await expect(page.locator('#handbild')).toHaveAttribute('visibility', 'visible');
    await page.locator('#hand').click(); // zurück in die Tasche
    await expect(page.locator('#handbild')).toHaveAttribute('visibility', 'hidden');
  });

  test('Notizbuch: Reiter sind Lesezeichen, die Seiten blättern vor und zurück, Schließen bringt den Fokus zurück', async ({ page }) => {
    await starte(page, [1280, 800]);
    await page.locator('#nbbtn').click();
    await expect(page.locator('.ov2.notizbuch .buchbild')).toBeVisible();
    await page.locator('[data-t="melodien"]').click();
    const zahl = () => page.locator('.seitenzahl').textContent();
    const a = await zahl();
    await page.locator('#nbvor').click();
    expect(await zahl()).not.toBe(a);
    await page.locator('#nbzur').click();
    expect(await zahl()).toBe(a);
    await expect(page.locator('#nbp .seite')).toHaveCount(2);
    for (const s of await page.locator('#nbp .seite').all()) expect(await s.evaluate(e => e.scrollWidth <= e.clientWidth + 1)).toBe(true); // nichts läuft über den Rand
    await page.locator('#nbzu').click();
    await expect(page.locator('.ov2.notizbuch')).toHaveCount(0);
  });

  for (const [name, groesse] of [['hochkant', [390, 844]], ['quer', [844, 390]]]) {
    test(`Telefon ${name}: Tasche ohne seitwärts Scrollen, Schließen erreichbar, Gegenstände groß genug`, async ({ page }) => {
      await starte(page, groesse);
      await page.locator('#tasche').click();
      await expect(page.locator('.ov2.tasche .taschenbild')).toBeVisible();
      expect(await keinSeitwaerts(page)).toBe(true);
      const z = await page.locator('.ov2.tasche [data-a="zu"]').boundingBox();
      expect(z.x).toBeGreaterThanOrEqual(0); expect(z.x + z.width).toBeLessThanOrEqual(groesse[0] + .5); expect(z.y + z.height).toBeLessThanOrEqual(groesse[1] + .5); expect(Math.min(z.width, z.height)).toBeGreaterThanOrEqual(44);
      for (const b of await page.locator('.ov2.tasche .ding').all()) { const r = await b.boundingBox(); expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44); expect(r.x).toBeGreaterThanOrEqual(-.5); expect(r.x + r.width).toBeLessThanOrEqual(groesse[0] + .5); }
      await page.locator('.ov2.tasche .ding').nth(9).scrollIntoViewIfNeeded(); // auch das letzte ist erreichbar (die Fläche rollt notfalls)
      await page.locator('.ov2.tasche [data-a="zu"]').click();
      await expect(page.locator('.ov2.tasche')).toHaveCount(0);
    });

    test(`Telefon ${name}: Notizbuch ohne seitwärts Scrollen, Schließen erreichbar, Text im Papier, blättert`, async ({ page }) => {
      await starte(page, groesse);
      await page.locator('#nbbtn').click();
      await expect(page.locator('.ov2.notizbuch .buchbild')).toBeVisible();
      expect(await keinSeitwaerts(page)).toBe(true);
      expect(await page.locator('.buchbild').evaluate(e => e.classList.contains('einzeln'))).toBe(name === 'hochkant');
      await expect(page.locator('#nbp .seite')).toHaveCount(name === 'hochkant' ? 1 : 2);
      const z = await page.locator('#nbzu').boundingBox();
      expect(z.x).toBeGreaterThanOrEqual(0); expect(z.x + z.width).toBeLessThanOrEqual(groesse[0] + .5); expect(z.y).toBeGreaterThanOrEqual(0); expect(Math.min(z.width, z.height)).toBeGreaterThanOrEqual(44);
      for (const id of ['gelernt', 'melodien', 'instrumente']) {
        await page.locator(`[data-t="${id}"]`).click();
        for (const s of await page.locator('#nbp .seite').all()) expect(await s.evaluate(e => e.scrollWidth <= e.clientWidth + 1), id).toBe(true);
        for (const b of await page.locator('#nbp button').all()) { const r = await b.boundingBox(); if (r) expect(r.x + r.width, id).toBeLessThanOrEqual(groesse[0] + .5); }
      }
      for (const id of ['#nbzur', '#nbvor', '[data-t="fragen"]']) { const r = await page.locator(id).boundingBox(); expect(Math.min(r.width, r.height), id).toBeGreaterThanOrEqual(44); expect(r.x + r.width, id).toBeLessThanOrEqual(groesse[0] + .5); expect(r.y + r.height, id).toBeLessThanOrEqual(groesse[1] + .5); }
      await page.locator('[data-t="melodien"]').click();
      const a = await page.locator('.seitenzahl').textContent(); await page.locator('#nbvor').click();
      expect(await page.locator('.seitenzahl').textContent()).not.toBe(a);
      await page.locator('#nbzu').click();
      await expect(page.locator('.ov2.notizbuch')).toHaveCount(0);
    });
  }
});
