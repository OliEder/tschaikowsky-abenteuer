/* Rätselart „Harfe stimmen über die Spannung“ im Spiel (Einbau am 21.12.2026 aus werkstatt/harfe/): das Rätsel saiten beim Instrumentenbauer öffnet statt der Karten das Fenster mit der großen Harfe.
   Oberfläche und Bedienung sind die der Werkstatt (ansicht/harfe/seite.js); hier geprüft: Aufbau und Größen, Halten und Tippen, Bestätigen und Probe, Lösen des Rätsels, die Messlatte als Angebot (zweiter Weg),
   Tastatur, Schließen ohne Folgen. Der Prüfzugang window.__harfe.seite liefert den Zustand und setzt die Spannung (ohne Ohr). */
const { test, expect } = require('@playwright/test');
const { ANFANG, gespeichert, klickSchutzVorbei, mitStand, ohneFehler, stand } = require('../hilfen/basis');
const { stimmeHarfe } = require('../hilfen/harfe');

const fenster = page => page.locator('.ov2.harfe');
async function imInstrumentenbauer(page, flaggen = {}) {
  await page.goto('/index.html');
  const pos = await page.evaluate(() => Object.values(RAEUME.instrumentenbauer.eingaenge)[0]);
  await mitStand(page, stand({ raum: 'instrumentenbauer', pos, tasche: ['karte'], flaggen: { ...ANFANG, blatt5_benannt: true, ...flaggen } }));
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = true; localStorage.setItem('nuss-v2', JSON.stringify(s)); localStorage.removeItem('nuss-harfe-stufen'); localStorage.removeItem('nuss-harfe-wissen'); });
  await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
}
async function oeffne(page) {
  await page.evaluate(() => { W.busy = true; reihenfolge('saiten'); });
  await fenster(page).waitFor();
  await page.locator('.ov2.harfe #harfe g.saite').first().waitFor();
}
const seite = (page, f) => page.evaluate(f);

test.describe('Harfe stimmen über die Spannung (Instrumentenbauer)', () => {
  test('Tippen auf die große Harfe öffnet das Stimmen (nicht die Karten): vier Saiten, Lichtzeichner, straffer, lockerer, „Die Saite stimmt!“; keine doppelten ids, keine Konsolenfehler', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imInstrumentenbauer(page);
    await page.locator('#sc [data-id="saiten"]').click();
    await fenster(page).waitFor();
    await expect(page.locator('.ov2.reihe')).toHaveCount(0);
    await expect(fenster(page)).toHaveAttribute('role', 'dialog');
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    await expect(fenster(page).locator('#harfe g.saite')).toHaveCount(4);
    await expect(fenster(page).locator('#harfe g.saite').first()).toHaveAttribute('role', 'radio');
    for (const id of ['#licht', '#straffer', '#lockerer', '#bestaetigen', '#hzu']) await expect(fenster(page).locator(id)).toBeVisible();
    await expect(fenster(page).locator('#bestaetigen')).toHaveText('Die Saite stimmt!');
    await expect(fenster(page).locator('#satz')).toContainText('Lichtzeichner');   // der Instrumentenbauer beginnt mit dem Lichtzeichner
    expect(await page.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map(e => e.id), d = ids.filter((x, i) => ids.indexOf(x) !== i); return d; })).toEqual([]);
    const st = await seite(page, () => window.__harfe.seite.stand());
    expect(st.saiten.length).toBe(4); expect(st.fertig).toBe(false); expect(st.w.modus).toBe('licht');
    expect(st.saiten.every(s => Math.abs(s.cent) > 5)).toBe(true);   // alle Saiten sind verstimmt
    expect(fehler).toEqual([]);
  });

  test('Halten von „straffer“ dreht den Stimmschlüssel weiter (die Spannung steigt), „lockerer“ senkt sie, ein kurzer Tipp stimmt fein; die Pfeiltasten tun dasselbe; es gibt vor der Bestätigung kein Zeichen für „getroffen“', async ({ page }) => {
    await imInstrumentenbauer(page);
    await oeffne(page);
    const s0 = await seite(page, () => window.__harfe.seite.stand().saiten[0].s);
    const b = await fenster(page).locator('#straffer').boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up();
    const s1 = await seite(page, () => window.__harfe.seite.stand().saiten[0].s);
    expect(s1).toBeGreaterThan(s0 + .01);
    await fenster(page).locator('#lockerer').dispatchEvent('pointerdown', { pointerId: 5, isPrimary: true, button: 0 }); await page.waitForTimeout(900);
    await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 5 })));
    const s2 = await seite(page, () => window.__harfe.seite.stand().saiten[0].s);
    expect(s2).toBeLessThan(s1);
    // Tastatur: Pfeil hoch halten
    await page.locator('.ov2.harfe #harfe g.saite').nth(1).focus();
    expect(await seite(page, () => window.__harfe.seite.stand().sel)).toBe(1);
    const t0 = await seite(page, () => window.__harfe.seite.stand().saiten[1].s);
    await page.keyboard.down('ArrowUp'); await page.waitForTimeout(800); await page.keyboard.up('ArrowUp');
    expect(await seite(page, () => window.__harfe.seite.stand().saiten[1].s)).toBeGreaterThan(t0 + .01);
    const st = await seite(page, () => window.__harfe.seite.stand());
    expect(st.saiten.every(s => !s.ok)).toBe(true);   // nichts gilt als gestimmt, bevor das Kind bestätigt
    await expect(fenster(page).locator('#harfe .gruen, #harfe [data-ok]')).toHaveCount(0);
  });

  test('Lösen: jede Saite einstellen und „Die Saite stimmt!“ drücken; der Papier-Reiter hüpft (Probe); sind alle gestimmt, ist das Rätsel gelöst (Flagge, Fund) und das Spiel geht weiter', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imInstrumentenbauer(page);
    await oeffne(page);
    expect(await page.evaluate(() => !!W.z.flaggen.harfe_gestimmt)).toBe(false);
    // zuerst ein Versuch daneben: die Bestätigung stimmt nicht, nichts passiert (kein Zähler, kein Tadel, die Saite bleibt offen)
    await fenster(page).locator('#bestaetigen').click();
    await page.waitForTimeout(2200);
    const daneben = await seite(page, () => window.__harfe.seite.stand());
    expect(daneben.saiten[0].ok).toBe(false);
    await expect(fenster(page).locator('#satz')).not.toContainText(/falsch|Fehler|leider|zu straff|zu locker|höher|tiefer/i);
    await stimmeHarfe(page);
    const s = await gespeichert(page);
    expect(s.flaggen.harfe_gestimmt).toBe(true);
    await expect.poll(() => page.evaluate(() => W.busy), { timeout: 15000 }).toBe(false);
    expect(await page.evaluate(() => window.__harfe)).toBeUndefined();
    expect(fehler).toEqual([]);
  });

  test('immer ein Weg weiter: Schließen vorher ändert nichts und das Rätsel bleibt offen; wer lange probiert, bekommt die Messlatte angeboten (nur ein Angebot ohne Zwang, nichts nennt sie leichter)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imInstrumentenbauer(page);
    await oeffne(page);
    await fenster(page).locator('#hzu').click();
    await expect(fenster(page)).toHaveCount(0);
    expect(await page.evaluate(() => !!W.z.flaggen.harfe_gestimmt)).toBe(false);
    await expect.poll(() => page.evaluate(() => W.busy)).toBe(false);
    await klickSchutzVorbei(page);
    await oeffne(page);
    // erst bedienen, dann viel Zeit: die Messlatte wird angeboten
    const b = await fenster(page).locator('#straffer').boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(400); await page.mouse.up();
    await seite(page, () => window.__harfe.seite.uhrVor(45000));
    await expect(fenster(page).locator('#satz')).toHaveText('Soll ich dir meine Messlatte danebenstellen?', { timeout: 5000 });
    await expect(fenster(page).locator('#angebotJa')).toHaveText('Ja, gern');
    await expect(fenster(page).locator('#angebotNein')).toHaveText('Ich probiere noch');
    await expect(fenster(page).locator('#satz')).not.toContainText(/leichter|einfacher|schwer/i);
    await fenster(page).locator('#angebotJa').click();
    expect((await seite(page, () => window.__harfe.seite.stand())).latte).toBe(true);
    await expect(fenster(page).locator('#skalabox')).toBeVisible();
    await fenster(page).locator('#hzu').click();
    expect(await page.evaluate(() => !!W.z.flaggen.harfe_gestimmt)).toBe(false);
    expect(fehler).toEqual([]);
  });

  test('Ton aus (Spielstand stumm): kein Klang, nichts bricht; der Hinweis steht unter dem Bild', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imInstrumentenbauer(page);
    await oeffne(page);
    await expect(fenster(page).locator('#hfton')).toContainText(/Ton einschalten/);
    await fenster(page).locator('#b-zupf').click();
    expect(fehler).toEqual([]);
  });

  for (const [w, h] of [[844, 390], [750, 342], [568, 320], [1024, 768], [1180, 820], [1440, 900]]) {
    test(`Größe ${w}×${h}: Panel, Knöpfe und Bild liegen im Fenster, nichts überdeckt sich, die Knöpfe sind groß genug`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await imInstrumentenbauer(page);
      await oeffne(page);
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => {
        const r = id => { const e = document.querySelector('.ov2.harfe #' + id), q = e.getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; };
        return { str: r('straffer'), loc: r('lockerer'), bes: r('bestaetigen'), lr: r('lichtrahmen'), bild: r('bildrahmen'), buehne: r('buehne'), aktion: r('aktion'), zu: r('hzu'), mbox: (() => { const q = document.querySelector('.ov2.harfe .mbox').getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; })(), vw: innerWidth, vh: innerHeight };
      });
      const unten = e => e.y + e.h, rechts = e => e.x + e.w;
      for (const [n, e] of Object.entries({ straffer: m.str, lockerer: m.loc, bestaetigen: m.bes, bild: m.bild })) { expect(rechts(e), n + ' rechts').toBeLessThanOrEqual(m.vw + 1); expect(unten(e), n + ' unten').toBeLessThanOrEqual(m.vh + 1); expect(e.x, n + ' links').toBeGreaterThanOrEqual(-1); }
      expect(m.mbox.y + m.mbox.h).toBeLessThanOrEqual(m.vh + 1);
      expect(unten(m.str), 'straffer über lockerer').toBeLessThanOrEqual(m.loc.y + 1);
      expect(unten(m.loc), 'lockerer über „Die Saite stimmt!“').toBeLessThanOrEqual(m.bes.y + 1);
      if (h <= 480) expect(rechts(m.lr), 'Telefon quer: der Lichtzeichner liegt links neben den Knöpfen').toBeLessThanOrEqual(m.str.x + 1);
      else expect(unten(m.lr), 'Lichtzeichner über straffer').toBeLessThanOrEqual(m.str.y + 1);
      const min = 44;   // auch am Telefon quer: die Knöpfe mindestens 44 Punkt (die Saiten und die Stimmgabel sind Flächen im Bild)
      for (const [n, e] of Object.entries({ straffer: m.str, lockerer: m.loc, bestaetigen: m.bes, schliessen: m.zu })) expect(e.h, n + ' Höhe').toBeGreaterThanOrEqual(min);
    });
  }
});
