/* Prototyp der Spielwelt im Browser: Tastatur, Fokus, Spielstand, Rätsel im Querformat.
   Seit A10 (Start im Foyer mit Anfangsszene, Karte mit Stationen) stehen das Durchspiel, die Karte und der Fokus nach dem Raumwechsel in akt1.spec.js
   (siehe docs/arbeit/ansicht.md, „Ersetzte Tests“). Ein Spiel beginnt hier nach der Anfangsszene auf dem Markt. */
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

/* Tasche und Hand (A20): Inhalt laut Zustand, die Tasche ist ein Knopf mit Zahl */
const inTasche = (page, g) => page.evaluate(g => W.z.tasche.includes(g), g);
const ANFANG = { kennt_tsch: true, hat_karte: true, pip_da: true, nb_da: true, blatt_geklaut: true, kennt_ballett: true };
/* Ein Spiel nach der Anfangsszene auf dem Markt, ohne gewählte Figur (die Spielerwahl erscheint) */
async function neuesSpiel(page) {
  await page.goto('/index.html');
  await page.evaluate(a => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: { raum: 'markt', pos: [60, 88], tasche: ['karte'], flaggen: a, erledigt: {}, blaetter: [], stufe: {} } })); }, ANFANG);
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('[data-sp="maedchen"]').click();
  await page.locator('#sc').waitFor();
}

/* „Prototyp: vom Markt bis zum ersten Notenblatt“ ist ersetzt durch das Durchspiel in akt1.spec.js (A10). */

test('Orte lassen sich per Tastatur bedienen', async ({ page }) => {
  await neuesSpiel(page);
  await ort(page, 'stand').focus();
  await page.keyboard.press('Enter');
  await talk(page).waitFor();
  expect(await page.evaluate(() => W.zuletzt)).toBe('stand');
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
    // der Schlüssel in der Tasche, der Stadtplan als eigener Knopf (ein alter Stand bekommt ihn mit WELT.migriere), der unbekannte fehlt
    await expect(page.locator('#tasche')).toHaveAttribute('aria-label', 'Tasche, 1 Gegenstand');
    await expect(page.locator('#inv .slot.plan')).toHaveCount(1);
    expect(await inTasche(page, 'schluessel')).toBe(true);
    expect(await inTasche(page, 'gibtsnicht')).toBe(false);
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    expect(fehler).toEqual([]);
  });

  test('ohne erledigt beginnt das Spiel neu im Startraum mit der Anfangsszene', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    const ohne = stand();
    delete ohne.erledigt;
    await mitStand(page, ohne);
    await expect(page.locator('#weltgo')).toContainText('Los geht');
    await expect(page.locator('#weltneu')).toHaveCount(0);
    await page.locator('#weltgo').click();
    await page.locator('[data-sp="maedchen"]').click();
    await expect(titel(page)).toContainText(await page.evaluate(() => RAEUME[START.raum].titel));
    await expect(page.locator('#inv .slot')).toHaveCount(0); // vor der Anfangsszene: weder Tasche noch Stadtplan
    await talk(page).waitFor(); // die Anfangsszene beginnt von selbst
    expect(fehler).toEqual([]);
  });

  /* Befund der unabhängigen Prüfung: Ein unbekannter Raum (oder eine kaputte Position) verwirft nicht mehr den ganzen Spielstand. Der Fortschritt bleibt,
     das Kind steht an einem sicheren Ort: im Startraum, wenn es den Raum nicht gibt, sonst am ersten Eingang seines Raums. */
  const FORTSCHRITT = { flaggen: { kennt_tsch: true, hat_karte: true, pip_da: true, nb_da: true, blatt_geklaut: true, kennt_ballett: true, zehn_uhr: true, 'gehoert:marsch': true, blatt_ganz: true }, blaetter: ['b1'], tasche: ['karte', 'schluessel'], erledigt: { 'markt.stand': true } };
  const versetzt = {
    'Raum ist ein geerbter Schlüssel': [stand({ ...FORTSCHRITT, raum: 'constructor' }), null],
    'Raum gibt es nicht': [stand({ ...FORTSCHRITT, raum: 'keller' }), null],
    'Raum ist ein alter Name ohne Umzug': [stand({ ...FORTSCHRITT, raum: 'dachboden', pos: [1] }), null],
    'Position mit nur einer Zahl': [stand({ ...FORTSCHRITT, pos: [24] }), 'buero'],
    'Position mit drei Zahlen': [stand({ ...FORTSCHRITT, pos: [24, 88, 5] }), 'buero'],
    'Position mit Text': [stand({ ...FORTSCHRITT, pos: ['a', 'b'] }), 'buero'],
    'Position mit null': [stand({ ...FORTSCHRITT, pos: [null, 88] }), 'buero'],
    'Position fehlt': [(() => { const s = stand({ ...FORTSCHRITT }); delete s.pos; return s; })(), 'buero'],
  };
  for (const [name, [welt, raum]] of Object.entries(versetzt)) {
    test('Spielstand mit Fehler am Ort (' + name + '): der Fortschritt bleibt, das Kind steht an einem sicheren Ort', async ({ page }) => {
      const fehler = [];
      page.on('pageerror', e => fehler.push(e.message));
      await mitStand(page, welt);
      await expect(page.locator('#weltgo')).toContainText('Weiter');
      await page.locator('#weltgo').click();
      await page.locator('#sc').waitFor();
      const soll = raum || await page.evaluate(() => START.raum);
      await expect(titel(page)).toContainText(await page.evaluate(r => RAEUME[r].titel, soll));
      const z = await page.evaluate(() => W.z);
      expect(z.raum).toBe(soll);
      expect(await page.evaluate(([r, p]) => Object.values(RAEUME[r].eingaenge).some(e => e[0] === p[0] && e[1] === p[1]), [soll, z.pos]), 'an einem Eingang des Raums').toBe(true);
      expect(z.blaetter).toEqual(['b1']);
      expect(z.flaggen['gehoert:marsch']).toBe(true);
      expect(z.erledigt['markt.stand']).toBe(true);
      expect(z.tasche).toContain('schluessel');
      expect(z.spieler).toBe('maedchen');
      expect(await page.evaluate(() => W.busy), 'keine Anfangsszene, das Spiel ist frei').toBe(false);
      await expect(page.locator('#held')).toHaveAttribute('transform', new RegExp('^translate\\(' + z.pos[0].toFixed(2).replace('.', '\\.') + ' '));
      expect(fehler).toEqual([]);
    });
  }

  const kaputt = {
    'Raum ist keine Zeichenkette': stand({ raum: 7 }),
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
      await expect(titel(page)).toContainText(await page.evaluate(() => RAEUME[START.raum].titel));
      await talk(page).waitFor(); // neues Spiel: die Anfangsszene beginnt
      expect(fehler).toEqual([]);
    });
  }
});

/* Die Karte (sperrt die Seite, räumt sich weg, auch mitten in der Fahrt) prüft akt1.spec.js, „Karte als Mittelpunkt“ und „Karte nachgebessert“. */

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
    expect(await inTasche(page, 'schluessel')).toBe(true);
    await expect(page.locator('#tasche')).toHaveAttribute('aria-label', /^Tasche, \d+ Gegenst/);
    await expect(page.locator('#inv')).toBeVisible();
    await expect(page.locator('.world')).not.toHaveClass(/raetsel/);
    const welt = await gespeichert(page);
    expect(welt.tasche).toContain('schluessel');
    expect(welt.erledigt['buero.schublade']).toBe(true);
    expect(fehler).toEqual([]);
  });

  /* „auch das Hörrätsel hat einen Weg zurück“: ersetzt durch „Welches Stück passt?“ im kleinen Querformat in akt1.spec.js (A10) */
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
    const zeilen = await page.evaluate(() => RAEUME.markt.orte.find(o => o.id === 'hebel').reaktionen[0].lines.length);
    await ort(page, 'stand').focus();
    await page.keyboard.press(' ');
    if (zeilen > 2) await expect(page.locator('#p .say')).not.toHaveText(zeile2);
    else await expect(talk(page)).toHaveCount(0); // zwei Zeilen: die Leertaste beendet die Erzählung
    expect(await inTasche(page, 'blatt_a')).toBe(false); // der Marktstand wurde dabei nicht ausgelöst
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

  /* „nach einem Raumwechsel hat der erste Ort den Fokus“: in akt1.spec.js (A10), mit Tür und Reise */

  test('nach dem Zurück aus einem Rätsel ist das Rätsel wieder im Fokus', async ({ page }) => {
    await mitStand(page, stand());
    await page.locator('#weltgo').click();
    await ort(page, 'schublade').click();
    await page.locator('#zurueck').click();
    await expect(ort(page, 'schublade')).toBeFocused();
  });

  test('mit der Tastatur: Enter auf der Tasche öffnet sie, Enter auf dem Gegenstand die Ansicht, „In die Hand nehmen“, der Fokus landet auf der Hand', async ({ page }) => {
    await mitStand(page, stand({ tasche: ['schluessel', 'blatt_b'] }));
    await page.locator('#weltgo').click();
    await page.locator('#tasche').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.ov2.tasche')).toBeVisible();
    await page.locator('.ov2.tasche .ding[data-g="schluessel"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.ov2.ansicht')).toBeVisible();
    await page.locator('.ov2.ansicht [data-a="nehmen"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#hand')).toBeFocused();
    await expect(page.locator('#hand')).toHaveAttribute('aria-label', /In der Hand: /);
    expect(await page.evaluate(() => W.z.hand)).toBe('schluessel');
  });

  test('der Fokusring ist auf hellem Hintergrund sichtbar (weiß mit dunklem Schatten)', async ({ page }) => {
    await neuesSpiel(page);
    await page.evaluate(() => document.activeElement.blur()); // nach der Wahl liegt der Fokus schon auf einem Ort (per Maus gesetzt, ohne Ring)
    // wie ein Tastaturnutzer: mit Tab bis zu einem Ort
    for (let i = 0; i < 14 && !(await page.evaluate(() => document.activeElement && document.activeElement.matches('#sc [data-id]'))); i++) await page.keyboard.press('Tab');
    const ring = await page.evaluate(() => {
      const h = document.activeElement.querySelector('.treffer'), s = getComputedStyle(h); // seit A13b: unsichtbare Tippfläche, im Fokus mit Ring
      return { stroke: s.stroke, breite: parseFloat(s.strokeWidth), filter: s.filter, fokusSichtbar: document.activeElement.matches(':focus-visible') };
    });
    expect(ring.fokusSichtbar).toBe(true);
    expect(ring.stroke).toBe('rgb(255, 255, 255)');
    expect(ring.breite).toBeGreaterThanOrEqual(1);
    expect(ring.filter).toContain('drop-shadow');
  });
});

/* „Karte im kleinen Querformat“: akt1.spec.js prüft die Karte bei 1100×700, 667×375 und 568×320 */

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
    await expect(titel(page)).toContainText(await page.evaluate(() => RAEUME[START.raum].titel));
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
    await expect(page.locator('#inv')).toHaveAttribute('aria-label', 'Leiste');
    await expect(page.locator('#tasche')).toHaveAttribute('aria-label', /^Tasche, \d+ Gegenst/);
    await expect(page.locator('#hand')).toHaveAttribute('aria-label', 'Hand: leer');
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
