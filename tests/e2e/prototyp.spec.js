/* Prototyp der Spielwelt im Browser: Markt → Theaterbüro → Arbeitszimmer bis zum ersten Notenblatt. */
const { test, expect } = require('@playwright/test');

const ort = (page, id) => page.locator(`#sc [data-id="${id}"]`);
const titel = page => page.locator('.hud b');
const wahlfenster = page => page.locator('.spielerwahl');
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
  await page.locator('[data-sp="maedchen"]').click();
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
const stand = (zusatz = {}) => ({ spieler: 'maedchen', raum: 'buero', pos: [24, 88], tasche: [], flaggen: {}, erledigt: {}, blaetter: [], stufe: {}, ...zusatz });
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
    await page.locator('[data-sp="maedchen"]').click();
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
      await page.locator('[data-sp="maedchen"]').click();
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

test.describe('Tastatur und Fokus', () => {
  test('Enter und Leertaste schalten ein laufendes Gespräch weiter, auch wenn der Fokus auf einem Ort liegt', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'hebel').focus();
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    const zeile1 = await page.locator('#p .say').textContent();
    await ort(page, 'stand').focus(); // wie ein Tab zu einem anderen Ort
    await page.keyboard.press('Enter');
    await expect(page.locator('#p .say')).not.toHaveText(zeile1);
    const zeile2 = await page.locator('#p .say').textContent();
    await ort(page, 'stand').focus();
    await page.keyboard.press(' ');
    await expect(page.locator('#p .say')).not.toHaveText(zeile2);
    await expect(page.locator('#inv .slot')).toHaveCount(0); // der Marktstand wurde dabei nicht ausgelöst
  });

  test('eine gehaltene Taste löst einen Ort nicht immer wieder aus', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'hebel').focus(); // drei Gesprächszeilen
    // Enter gehalten: Autorepeat ist ein keydown mit repeat, ohne dazwischen liegendes keyup
    for (let i = 0; i < 7; i++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    // Das Gespräch ist einmal durchgelaufen (1 Auslösen + 3 Zeilen weiter) und beginnt nicht von vorn
    await expect(talk(page)).toHaveCount(0);
    await expect(page.locator('#p .say')).toHaveCount(0);
    await expect(ort(page, 'hebel')).toBeFocused();
  });

  test('nach dem Gespräch ist der angetippte Ort wieder im Fokus', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'hebel').focus();
    await page.keyboard.press('Enter');
    await spricht(page);
    await expect(ort(page, 'hebel')).toBeFocused();
  });

  test('ist der angetippte Ort weg, bekommt der erste Ort den Fokus', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'stand').click();
    await spricht(page);
    await expect(ort(page, 'stand')).toHaveCount(0);
    await expect(page.locator('#spl [data-id]').first()).toBeFocused();
  });

  test('nach einem Raumwechsel hat der erste Ort den Fokus', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'zum_theater').click();
    await page.locator('#kgo').click();
    await expect(titel(page)).toContainText('Theaterbüro');
    await expect(page.locator('#spl [data-id]').first()).toBeFocused();
  });

  test('nach dem Zurück aus einem Rätsel ist das Rätsel wieder im Fokus', async ({ page }) => {
    await mitStand(page, stand());
    await page.locator('#weltgo').click();
    await ort(page, 'schublade').click();
    await page.locator('#zurueck').click();
    await expect(ort(page, 'schublade')).toBeFocused();
  });

  test('die Leiste behält den Fokus beim Auswählen', async ({ page }) => {
    await mitStand(page, stand({ tasche: ['blatt_a', 'blatt_b'] }));
    await page.locator('#weltgo').click();
    await page.locator('#inv [data-g="blatt_b"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#inv [data-g="blatt_b"]')).toBeFocused();
    await expect(page.locator('#inv [data-g="blatt_b"]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('der Fokusring ist auf hellem Hintergrund sichtbar (weiß mit dunklem Schatten)', async ({ page }) => {
    await neuesSpiel(page);
    // wie ein Tastaturnutzer: mit Tab bis zu einem Ort
    for (let i = 0; i < 14 && !(await page.evaluate(() => document.activeElement && document.activeElement.matches('#sc [data-id]'))); i++) await page.keyboard.press('Tab');
    const ring = await page.evaluate(() => {
      const h = document.activeElement.querySelector('.halo'), s = getComputedStyle(h);
      return { stroke: s.stroke, breite: parseFloat(s.strokeWidth), filter: s.filter, fokusSichtbar: document.activeElement.matches(':focus-visible') };
    });
    expect(ring.fokusSichtbar).toBe(true);
    expect(ring.stroke).toBe('rgb(255, 255, 255)');
    expect(ring.breite).toBeGreaterThanOrEqual(1.5);
    expect(ring.filter).toContain('drop-shadow');
  });
});

test.describe('Karte im kleinen Querformat', () => {
  for (const [b, h] of [[667, 375], [568, 320], [1000, 560]]) {
    test(`Titel, Karte und Knopf passen ohne Scrollen auf ${b}×${h}`, async ({ page }) => {
      await page.setViewportSize({ width: b, height: h });
      await neuesSpiel(page);
      await ort(page, 'zum_theater').click();
      await page.locator('#kgo').waitFor();
      const m = await page.evaluate(() => {
        const o = document.querySelector('.ov2'), r = s => document.querySelector(s).getBoundingClientRect();
        return { ueberstand: o.scrollHeight - o.clientHeight, titelOben: r('.mbox .q').top, knopfUnten: r('#kgo').bottom, hoehe: innerHeight, kartenBreite: r('.kartesvg').width, boxBreite: r('.mbox').width };
      });
      expect(m.ueberstand, 'Seite scrollt').toBeLessThanOrEqual(0);
      expect(m.titelOben, 'Titel oben abgeschnitten').toBeGreaterThanOrEqual(0);
      expect(m.knopfUnten, 'Knopf unten abgeschnitten').toBeLessThanOrEqual(m.hoehe);
      expect(m.kartenBreite, 'Karte breiter als ihr Kasten').toBeLessThanOrEqual(m.boxBreite);
      await page.screenshot({ path: `test-results/karte-${b}x${h}.png` });
    });
  }
});

test.describe('Kleinigkeiten', () => {
  test('nach einem Rätsel bleibt kein Tastaturhandler zurück', async ({ page }) => {
    await mitStand(page, stand());
    await page.locator('#weltgo').click();
    // Rätsel an einem Ort ohne Nachtext: danach spricht niemand, der Handler bliebe sonst stehen
    await page.evaluate(() => { W.busy = true; loese({ code: 'Test?', ans: '1892', why: 'P|Nein.' }, 'kalender'); document.onkeydown = () => {}; });
    for (const k of ['1', '8', '9', '2']) await page.locator(`.keys [data-k="${k}"]`).click();
    await page.locator('#nx').click();
    await expect.poll(() => page.evaluate(() => document.onkeydown)).toBeNull();
    await expect(page.locator('#p')).toBeHidden();
  });

  test('Neu beginnen fragt vorher nach', async ({ page }) => {
    await mitStand(page, stand({ tasche: ['schluessel'] }));
    await expect(page.locator('#weltneu')).toBeVisible();
    let frage = null;
    page.once('dialog', d => { frage = d.message(); d.dismiss(); });
    await page.locator('#weltneu').click();
    expect(frage).toContain('Wirklich neu beginnen');
    await expect(page.locator('.play')).toHaveCount(0);
    expect((await gespeichert(page)).raum).toBe('buero');
    expect((await gespeichert(page)).tasche).toEqual(['schluessel']);
    page.once('dialog', d => d.accept());
    await page.locator('#weltneu').click();
    await expect(wahlfenster(page)).toBeVisible(); // ein neues Spiel fragt wieder nach der Figur
    await page.locator('[data-sp="maedchen"]').click();
    await expect(titel(page)).toContainText('Weihnachtsmarkt');
    await expect(page.locator('#inv .slot')).toHaveCount(0);
  });

  test('ein schon gelöstes Rätsel antwortet, dass es erledigt ist', async ({ page }) => {
    await mitStand(page, stand({ tasche: ['schluessel'], erledigt: { 'buero.schublade': true } }));
    await page.locator('#weltgo').click();
    await ort(page, 'schublade').click();
    await talk(page).waitFor({ timeout: 5000 });
    await expect(page.locator('#p .say')).toContainText('schon erledigt');
    await spricht(page);
    await expect(page.locator('#zurueck')).toHaveCount(0);
  });

  test('die Leiste ist als Gruppe beschriftet', async ({ page }) => {
    await neuesSpiel(page);
    await expect(page.locator('#inv')).toHaveAttribute('role', 'group');
    await expect(page.locator('#inv')).toHaveAttribute('aria-label', 'Tasche');
  });
});

test.describe('Ziffernblock im niedrigen Querformat', () => {
  for (const [b, h] of [[667, 375], [568, 320]]) {
    test(`alle elf Tasten liegen ohne Scrollen im Panel und das Schloss lässt sich mit der Maus öffnen (${b}×${h})`, async ({ page }) => {
      await page.setViewportSize({ width: b, height: h });
      await mitStand(page, stand());
      await page.locator('#weltgo').click();
      await ort(page, 'schublade').click();
      await expect(page.locator('.welt .keys')).toBeVisible();

      const p = await page.locator('#p').boundingBox();
      const ueberlauf = await page.locator('#p').evaluate(e => e.scrollHeight - e.clientHeight);
      expect(ueberlauf, 'Panel scrollt').toBeLessThanOrEqual(1);
      const mitte = {};
      for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '⌫']) {
        const r = await page.locator(`.keys [data-k="${k}"]`).boundingBox();
        expect(r, 'Taste ' + k + ' vorhanden').not.toBeNull();
        expect(r.x, 'Taste ' + k + ' links').toBeGreaterThanOrEqual(p.x);
        expect(r.x + r.width, 'Taste ' + k + ' rechts').toBeLessThanOrEqual(p.x + p.width);
        expect(r.y, 'Taste ' + k + ' oben').toBeGreaterThanOrEqual(p.y);
        expect(r.y + r.height, 'Taste ' + k + ' unten').toBeLessThanOrEqual(p.y + p.height);
        mitte[k] = [r.x + r.width / 2, r.y + r.height / 2];
      }
      await expect(page.locator('#zurueck')).toBeVisible();
      const z = await page.locator('#zurueck').boundingBox();
      expect(z.y).toBeGreaterThanOrEqual(p.y);
      expect(z.x + z.width).toBeLessThanOrEqual(p.x + p.width);

      // Lösen nur mit Mausklicks auf die Tastenmitte, ohne dass etwas scrollt
      for (const k of ['1', '8', '9', '2']) await page.mouse.click(...mitte[k]);
      await expect(page.locator('#d')).toHaveText('🔓 1892');
      await expect(page.locator('#nx')).toHaveCount(1);
    });
  }
});

/* ---------- Spielerwahl (A0) ---------- */
test.describe('Spielerwahl', () => {
  const wahl = wahlfenster;

  test('ohne Wahl erscheint das Fenster, Escape und Tab lassen es offen, die Wahl bleibt im Spielstand', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await mitStand(page, null);
    await page.locator('#weltgo').click();
    await expect(wahl(page)).toBeVisible();
    await expect(page.locator('#sc')).toHaveCount(0);
    await expect(wahl(page)).toHaveAttribute('role', 'dialog');
    await expect(wahl(page)).toHaveAttribute('aria-label', 'Wer bist du?');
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
