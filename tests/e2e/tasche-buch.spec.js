/* Tasche und Notizbuch mit ihren gezeichneten Bildern: Knöpfe der Leiste, offene Tasche mit den Bildern der Instrumente, aufgeschlagenes Buch mit Blättern,
   dazu Telefon hochkant (390×844) und quer (844×390) ohne waagrechtes Scrollen und mit erreichbarem „Schließen“. */
const { test, expect } = require('@playwright/test');
const { ANFANG } = require('./hilfen/basis');
const ZEHN = ['karte', 'triangel', 'tamburin', 'kleinetrommel', 'glockenspiel', 'becken', 'floete', 'harfe', 'schluessel', 'blatt_a', 'frachtbrief'];
async function starte(page, [w, h], tasche = ZEHN, opt = {}) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto('/index.html');
  const flaggen = { ...ANFANG, 'gehoert:marsch': true, 'kennt:marsch': true, 'gehoert:walzer': true, 'kennt:walzer': true, 'gehoert:zuckerfee': true, 'gehoert:trepak': true, 'gehoert:chinesisch': true, 'instrument:triangel': true, 'instrument:harfe': true };
  await page.evaluate(([t, f, o]) => {
    const w = { raum: 'markt', pos: RAEUME.markt.eingaenge ? Object.values(RAEUME.markt.eingaenge)[0] : [80, 90], tasche: t, flaggen: f, erledigt: {}, blaetter: [], stufe: {}, spieler: 'maedchen' };
    for (const x of Object.keys(KATALOG.wissen).slice(0, o.wissen ? 999 : 12)) w.flaggen['gelernt:' + x] = true;
    if (o.instrumente) for (const k of Object.keys(KATALOG.instrumente)) w.flaggen['instrument:' + k] = true;
    localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w }));
  }, [tasche, flaggen, opt]);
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
    await expect.poll(() => t.evaluate(i => i.complete && i.naturalWidth > 0), 'das Bild ist geladen').toBe(true);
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
  /* Seiten eines Reiters (Ansichten, je zwei Seiten nebeneinander), durchgeblättert */
  async function ansichten(page, id) {
    await page.locator(`[data-t="${id}"]`).click();
    let n = 1;
    while (!(await page.locator('#nbvor').isDisabled())) {
      await page.locator('#nbvor').click();
      if ((await page.locator('#nbp').getAttribute('aria-labelledby')) !== 'nbt-' + id) break;
      n++;
    }
    await page.locator(`[data-t="${id}"]`).click();
    return n;
  }

  test('Gegenstand ansehen im Stil der Tasche: Leder, grünes Futter mit großem Bild, Papierschild, Schildchen; alles per Tastatur', async ({ page }) => {
    await starte(page, [1280, 800]);
    await page.locator('#tasche').click();
    await page.locator('.ov2.tasche .ding[data-g="kleinetrommel"]').click();
    const box = page.locator('.ov2.ansicht .mbox.ansbox');
    await expect(box).toBeVisible();
    expect(await box.evaluate(e => getComputedStyle(e).backgroundImage)).toContain('gradient'); // Leder, nicht die blaue Karte
    const bild = page.locator('.ov2.ansicht .anfutter img.gbild');
    await expect(bild).toHaveAttribute('alt', 'Kleine Trommel');
    await expect.poll(() => bild.evaluate(i => i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().height >= 150), 'das Bild ist geladen und groß').toBe(true);
    await expect(page.locator('.ov2.ansicht .anschild #ansicht-titel')).toHaveText('Kleine Trommel');
    expect(await page.locator('.ov2.ansicht .anschild').evaluate(e => getComputedStyle(e).color)).toBe('rgb(43, 33, 24)'); // dunkle Tinte
    await expect(page.locator('.ov2.ansicht .anknoepfe [data-a="nehmen"]')).toBeVisible();
    await expect(page.locator('.ov2.ansicht .anknoepfe [data-a="zu"]')).toBeVisible();
    // Fokus im Fenster, Tab läuft im Kreis, Eingabe wirkt
    expect(await page.evaluate(() => !!document.activeElement.closest('.ov2.ansicht'))).toBe(true);
    for (let i = 0; i < 5; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('.ov2.ansicht'))).toBe(true); }
    await page.locator('.ov2.ansicht [data-a="nehmen"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.ov2.ansicht')).toHaveCount(0);
    await expect(page.locator('#hand img.hz')).toHaveAttribute('src', 'img/instrumente/kleine-trommel.webp');
    // Notenstück: das Notenbild auf dem Futter, Escape schließt, der Fokus kehrt zur Tasche zurück
    await page.locator('#tasche').click();
    await page.locator('.ov2.tasche .ding[data-g="blatt_a"]').click();
    await expect(page.locator('.ov2.ansicht .anfutter .anbild svg.noten')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.ov2.ansicht')).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement.id)).toBe('tasche');
  });

  test('Ansehen am Telefon hochkant: Bild, Schild und Schildchen im Fenster', async ({ page }) => {
    await starte(page, [390, 844]);
    await page.locator('#tasche').click();
    await page.locator('.ov2.tasche .ding[data-g="blatt_a"]').click();
    expect(await keinSeitwaerts(page)).toBe(true);
    for (const sel of ['.ov2.ansicht .anbild svg.noten', '.ov2.ansicht .anschild', '.ov2.ansicht [data-a="zu"]']) {
      const r = await page.locator(sel).boundingBox();
      expect(r.x, sel).toBeGreaterThanOrEqual(0); expect(r.x + r.width, sel).toBeLessThanOrEqual(390.5); expect(r.y + r.height, sel).toBeLessThanOrEqual(844.5);
    }
  });

  test('Notizbuch „Instrumente“: mit mehreren Einträgen füllen beide Seiten der Doppelseite, je zur Hälfte', async ({ page }) => {
    await starte(page, [1280, 800]); // zwei Instrumente gefunden (Triangel, Harfe)
    await page.locator('#nbbtn').click();
    await page.locator('[data-t="instrumente"]').click();
    const je = () => page.locator('#nbp .seite').evaluateAll(l => l.map(s => s.querySelectorAll('.ins').length));
    expect(await je()).toEqual([1, 1]);
    await page.locator('#nbzu').click();
    await starte(page, [1280, 800], ZEHN, { instrumente: true });
    await page.locator('#nbbtn').click();
    await page.locator('[data-t="instrumente"]').click();
    const n = await je();
    expect(n[0]).toBeGreaterThanOrEqual(3); expect(n[1]).toBeGreaterThanOrEqual(3);
    expect(Math.abs(n[0] - n[1])).toBeLessThanOrEqual(1);
  });

  /* alte Zahlen (vor der Änderung, mit allen Wissenskarten und allen Instrumenten): Gelernt 17 Ansichten bei 667×375, 14 bei 844×390; die Obergrenzen sind etwa die Hälfte.
     Seit 0.35.0 gibt es eine Wissenskarte mehr (Christbaummarkt): bei 667×375 eine Doppelseite mehr, die Grenze ist deshalb 10 */
  for (const [groesse, grenze, alt] of [[[667, 375], 10, 17], [[844, 390], 8, 14]]) {
    test(`Telefon quer ${groesse.join('×')}: „Gelernt“ braucht höchstens ${grenze} statt ${alt} Doppelseiten, die Schrift bleibt bei 14 px`, async ({ page }) => {
      await starte(page, groesse, ZEHN, { wissen: true, instrumente: true });
      await page.locator('#nbbtn').click();
      expect(await ansichten(page, 'gelernt')).toBeLessThanOrEqual(grenze);
      expect(await page.locator('#nbp .seite').first().evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(14);
      for (const s of await page.locator('#nbp .seite').all()) expect(await s.evaluate(e => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1)).toBe(true); // nichts ragt aus der Seite
      await page.locator('[data-t="gelernt"]').click();
    });
  }

  test('Karte: der Notizbuch-Knopf zeigt das Bild wie die Leiste, kein Emoji', async ({ page }) => {
    await starte(page, [1280, 800]);
    await page.locator('#inv .slot.plan').click();
    const knb = page.locator('.ov2.karte #knb');
    await expect(knb).toBeVisible();
    await expect(knb.locator('img[src="img/ui/notizbuch-icon.webp"]')).toBeVisible();
    expect(await knb.innerText()).not.toContain('📒');
    expect(await knb.getAttribute('aria-label')).toBe('Notizbuch öffnen');
  });
});
