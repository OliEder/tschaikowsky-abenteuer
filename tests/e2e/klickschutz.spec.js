/* Doppelklick-Schutz, Live-Regionen und Stabilität nach den Prüfungen */
const { test, expect } = require('@playwright/test');
const { KAT, gespeichert, karte, marktStand, mitStand, mitTon, neuesSpiel, notiz, ohneFehler, ort, spricht, stand, talk } = require('./hilfen/basis');

test.describe('Nachbesserung nach der Prüfung (A5b): Doppelklick, „Notiert“, Live-Region', () => {
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
  }
  /* Legt, sobald die Szene entsteht, ein unsichtbares Feld über sie, das jeden Klick auf der Bühne zu einem Ort macht, und merkt sich die Ort-Aufrufe.
     So trifft ein durchgeklickter zweiter Klick sicher einen Ort, egal wo der Knopf davor stand. */
  const falle = page => page.evaluate(() => {
    window.__tippe = [];
    const o = window.tippe;
    window.tippe = id => { window.__tippe.push(id); return o(id); };
    const setze = () => {
      const sc = document.querySelector('#sc');
      if (!sc || sc.querySelector('.falle')) return;
      const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      r.setAttribute('class', 'falle'); r.setAttribute('data-id', 'drehorgel');
      r.setAttribute('width', 160); r.setAttribute('height', 100); r.setAttribute('fill', 'transparent');
      sc.appendChild(r);
    };
    new MutationObserver(setze).observe(document.body, { childList: true, subtree: true });
    setze();
  });
  const keinOrt = async page => {
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.__tippe)).toEqual([]);
    expect(await page.evaluate(() => W.busy)).toBe(false);
    expect((await gespeichert(page)).flaggen['gehoert:marsch']).toBeUndefined();
  };

  test('Doppelklick auf eine Figur der Spielerwahl löst keinen Ort dahinter aus', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ spieler: null, raum: 'markt', pos: [60, 88] }));
    await page.locator('[data-sp="junge"]').waitFor();
    await falle(page);
    await page.locator('[data-sp="junge"]').dblclick();
    await page.locator('#sc').waitFor();
    await keinOrt(page);
    expect((await gespeichert(page)).spieler).toBe('junge');
    expect(fehler).toEqual([]);
  });

  for (const [name, auswahl] of [['den Pin „hier“', 'g.pin.hier circle.treffer'], ['den Zielknopf der aktuellen Station', 'button[data-st="markt"]'], ['„Zurück“', '#kzu']]) {
    test(`Doppelklick auf ${name} in der Karte löst keinen Ort dahinter aus`, async ({ page }) => {
      const fehler = ohneFehler(page);
      await starte(page, stand({ raum: 'markt', pos: [60, 88] }));
      await page.locator('#sc').waitFor();
      await ort(page, 'wegweiser').click();
      await karte(page).waitFor();
      await falle(page);
      const ziel = karte(page).locator(auswahl), b = await ziel.boundingBox();
      // beim Pin nicht genau in die Mitte: dort liegt die Marke „du bist hier“ über dem Pin
      await ziel.dblclick(auswahl.includes('treffer') ? { position: { x: b.width * 0.92, y: b.height / 2 } } : {});
      await expect(karte(page)).toHaveCount(0);
      await keinOrt(page);
      await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
      expect(fehler).toEqual([]);
    });
  }

  test('Doppelklick auf „Zurück zum Raum“ im Rätsel löst keinen Ort dahinter aus', async ({ page }) => {
    await starte(page, stand());
    await page.locator('#sc').waitFor();
    await ort(page, 'schublade').click();
    await page.locator('#zurueck').waitFor();
    await falle(page);
    await page.locator('#zurueck').dblclick();
    await expect(page.locator('.world.raetsel')).toHaveCount(0);
    await keinOrt(page);
  });

  test('ein einzelner Klick auf einen Ort nach dem Schließen der Karte geht durch: sofort an anderer Stelle und später auch an derselben', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).locator('#kzu').click();
    await ort(page, 'hebel').click(); // sofort, an anderer Stelle: wird ausgelöst
    await talk(page).waitFor();
    await spricht(page);
    await ort(page, 'wegweiser').click(); // nach mehr als 400 ms: normal
    await expect(karte(page)).toBeVisible();
  });

  test('die Live-Region #notizen liegt vor dem ersten Hinweis im Dokument; ein neuer Hinweis ersetzt den alten, sie stapeln sich nie', async ({ page }) => {
    await starte(page, stand());
    await page.locator('#sc').waitFor();
    const region = page.locator('#notizen');
    await expect(region).toHaveCount(1);
    await expect(region).toHaveAttribute('role', 'status');
    await expect(region).toHaveAttribute('aria-live', 'polite');
    await expect(region.locator('.notiz')).toHaveCount(0);
    await page.evaluate(() => { window.__region = document.querySelector('#notizen'); });
    await page.evaluate(() => { notiere('Erstens'); notiere('Zweitens'); notiere('Drittens'); });
    await expect(page.locator('.notiz')).toHaveCount(1);
    await expect(page.locator('.notiz')).toContainText('Drittens');
    await expect(page.locator('.notiz')).not.toContainText('Erstens');
    expect(await page.evaluate(() => window.__region === document.querySelector('#notizen') && window.__region.isConnected)).toBe(true);
    // ein Hinweis liegt auf dem Bild und nicht im Weg: er überlappt nichts anderes Gleiches
    const b = await page.locator('.notiz').boundingBox();
    expect(b.y).toBeGreaterThanOrEqual(0);
  });

  test('Kalender, Bild und Spieluhr kurz hintereinander: immer genau ein lesbarer Hinweis', async ({ page }) => {
    await starte(page, stand());
    await page.locator('#sc').waitFor();
    for (const id of ['kalender', 'bild', 'spieluhr']) {
      await ort(page, id).click();
      await spricht(page);
      expect(await page.locator('.notiz').count()).toBeLessThanOrEqual(1);
    }
    await expect(page.locator('.notiz')).toHaveCount(1);
  });

  test('der Hinweis „Notiert“ zählt den Eintrag und speichert ihn sofort (Neuladen direkt danach)', async ({ page }) => {
    await mitTon(page, marktStand(), true);
    await ort(page, 'drehorgel').click();
    await spricht(page);
    await expect(notiz(page)).toBeVisible();
    await page.reload(); // sofort: nichts anderes hat zwischendurch gespeichert
    const s = await gespeichert(page);
    expect(s.zaehler.eintraege).toBe(1);
    expect(s.flaggen['notiert:marsch']).toBe(true);
  });

  test('wird das Spiel mitten in der Erzählung verlassen, kommt „Notiert“ beim nächsten Antippen nach, danach nicht mehr', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitTon(page, marktStand(), true);
    await ort(page, 'drehorgel').click();
    await talk(page).waitFor();
    expect((await gespeichert(page)).flaggen['gehoert:marsch']).toBe(true);
    expect((await gespeichert(page)).flaggen['notiert:marsch']).toBeUndefined();
    await page.evaluate(() => draw()); // zurück zur Übersicht, mitten in der Erzählung
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await expect(notiz(page)).toHaveCount(0);
    await ort(page, 'drehorgel').click();
    await expect(notiz(page)).toBeVisible(); // nachgeholt, ohne erneute Erzählung
    await expect(notiz(page)).toContainText(KAT.melodien.marsch.fundort);
    await expect(talk(page)).toHaveCount(0);
    expect((await gespeichert(page)).flaggen['notiert:marsch']).toBe(true);
    expect((await gespeichert(page)).zaehler.eintraege).toBe(1);
    await expect(notiz(page)).toHaveCount(0, { timeout: 7000 });
    await ort(page, 'drehorgel').click();
    await page.waitForTimeout(400);
    expect(await notiz(page).count()).toBe(0);
    expect(fehler).toEqual([]);
  });
});

/* ---------- Befunde der unabhängigen Prüfung: Stabilität ---------- */
test.describe('Befunde der unabhängigen Prüfung: Stabilität', () => {
  /* zählt, wie oft ein Ort wirklich ausgelöst wird (tippe läuft nur an, wenn das Spiel frei ist) */
  const zaehleTipps = page => page.evaluate(() => { window.__tipps = []; const t = tippe; tippe = function (id, ...a) { if (!W.busy) window.__tipps.push(id); return t.call(this, id, ...a); }; });
  const tipps = page => page.evaluate(() => window.__tipps.slice());
  const frei = page => expect.poll(() => page.evaluate(() => !W.busy && !document.querySelector('#nx'))).toBe(true);

  test('Eingabe am Ende einer Sprechblase löst den Ort nicht gleich wieder aus: schnelles Drücken ergibt keine Schleife', async ({ page }) => {
    await neuesSpiel(page);
    const o = await page.evaluate(() => RAEUME[W.z.raum].orte.find(o => o.art === 'ansehen' && WELT.sichtbar(W.z, o) && !WELT.versteckt(o)).id);
    await zaehleTipps(page);
    await ort(page, o).focus();
    for (let i = 0; i < 40; i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(50); } // ein Kind, das die Eingabetaste hämmert
    expect(await tipps(page), 'einmal ausgelöst, nicht wieder und wieder').toEqual([o]);
    await frei(page);
    await expect(ort(page, o)).toBeFocused();
    // dasselbe mit der Leertaste und mit E (benutzen): weiter keine Auslösung, solange gehämmert wird
    for (const taste of [' ', 'e']) for (let i = 0; i < 8; i++) { await page.keyboard.press(taste); await page.waitForTimeout(50); }
    expect(await tipps(page)).toEqual([o]);
    // nach einer kurzen Pause geht derselbe Ort wieder
    await page.waitForTimeout(800);
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    expect(await tipps(page)).toEqual([o, o]);
  });

  test('eine andere Taste hebt die Sperre auf: nach dem Gespräch mit Tab zum nächsten Ort und sofort Eingabe; auch zurück zum selben Ort', async ({ page }) => {
    await neuesSpiel(page);
    const o = await page.evaluate(() => RAEUME[W.z.raum].orte.find(o => o.art === 'ansehen' && WELT.sichtbar(W.z, o) && !WELT.versteckt(o)).id);
    await zaehleTipps(page);
    await ort(page, o).focus();
    await page.keyboard.press('Enter');
    for (let i = 0; i < 20 && (await page.evaluate(() => W.busy)); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(40); }
    await frei(page);
    // Tab und zurück: wieder derselbe Ort, aber mit einer neuen Taste dazwischen
    await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
    await expect(ort(page, o)).toBeFocused();
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    expect(await tipps(page)).toEqual([o, o]);
    // mit der Maus weitergeklickt gibt es keine Sperre: Eingabe gleich danach löst aus
    await spricht(page);
    await frei(page);
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    expect((await tipps(page)).length).toBe(3);
  });

  test.describe('Telefon quer (750×342)', () => {
    test.use({ viewport: { width: 750, height: 342 }, hasTouch: true });
    test('Spielerwahl gleich nach „Los geht’s“ an derselben Stelle: Der Tipp geht nicht verloren, die Figur wird vorgemerkt (kein versehentlicher Doppeltipp wählt), der nächste Tipp wählt', async ({ page }) => {
      const neu = async () => { await page.goto('/index.html'); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true })); }); await page.reload(); };
      const mitte = async sel => { const k = await page.locator(sel).boundingBox(); return [k.x + k.width / 2, k.y + k.height / 2]; };
      // erst messen, wo die erste Figur liegen wird; dann die Startseite so rollen, dass „Los geht’s“ genau dort liegt (wie beim Befund)
      await neu();
      await page.locator('#weltgo').click();
      const erste = await page.evaluate(() => document.querySelector('.spielerwahl [data-sp]').dataset.sp), andere = await page.evaluate(() => document.querySelectorAll('.spielerwahl [data-sp]')[1].dataset.sp);
      const [fx, fy] = await mitte(`[data-sp="${erste}"]`);
      await neu();
      const [, gy0] = await mitte('#weltgo');
      await page.evaluate(d => scrollBy(0, d), gy0 - fy);
      const [gx, gy] = await mitte('#weltgo');
      expect(Math.hypot(gx - fx, gy - fy), '„Los geht’s“ liegt über der ersten Figur').toBeLessThan(20);
      await page.touchscreen.tap(gx, gy);
      await page.locator('.spielerwahl').waitFor();
      await page.touchscreen.tap(fx, fy); // sofort, an fast derselben Stelle
      const b = page.locator(`.spielerwahl [data-sp="${erste}"]`);
      await expect(b).toHaveClass(/vorgemerkt/);
      await expect(b).toBeFocused();
      expect(await page.evaluate(() => W.z.spieler), 'noch nicht gewählt').toBeUndefined();
      await expect(page.locator('.spielerwahl')).toHaveCount(1);
      // der nächste Tipp wählt, auch sofort
      await page.touchscreen.tap(fx, fy);
      await expect(page.locator('.spielerwahl')).toHaveCount(0);
      expect(await page.evaluate(() => W.z.spieler)).toBe(erste);
      // und: vorgemerkt ist nicht gewählt, die andere Figur lässt sich nehmen
      await neu();
      await page.evaluate(d => scrollBy(0, d), gy0 - fy);
      await page.touchscreen.tap(gx, gy);
      await page.locator('.spielerwahl').waitFor();
      await page.touchscreen.tap(fx, fy);
      await expect(b).toHaveClass(/vorgemerkt/);
      await page.locator(`.spielerwahl [data-sp="${andere}"]`).tap();
      expect(await page.evaluate(() => W.z.spieler)).toBe(andere);
    });
  });
});
