/* Kennenlernen und Einstimmen im Notenspiel des Spiels (Entscheidung vom 18.12.2026, Einbau am 21.12.2026): vor der ersten Runde je Instrument und Stufe das Angebot „Kennenlernen“,
   dann das Einstimmen (mindestens sechs Drücke auf Schläge, daraus die Verzögerung des Geräts), dann „Bereit“ mit „Los“ und „Erst üben“. Beim zweiten Mal „Schon eingestimmt“;
   nach einer gespielten Runde beginnen „Noch einmal“ und „Schneller“ gleich. Kein Scheitern (Regel 15): Nichts verlangt einen Treffer, ohne Druck geht es nach der Zeit weiter,
   „Stopp“ und Schließen sind immer da. Die Runden selbst: mittippen.spec.js (dort sind die Merkzeichen des Einstimmens gesetzt, damit sie gleich spielen). */
const { test, expect } = require('@playwright/test');
const { ANFANG, klickSchutzVorbei, mitStand, ohneFehler, stand } = require('../hilfen/basis');
const { spieleRunde, stimmeEin, merkeUebung, ueberUebung } = require('../hilfen/notenspiel');

const GEFUNDEN = {};
for (const i of ['floete', 'triangel', 'tamburin', 'kleinetrommel', 'becken']) GEFUNDEN['instrument:' + i] = true;
for (const m of ['marsch', 'walzer', 'zuckerfee']) { GEFUNDEN['gehoert:' + m] = true; GEFUNDEN['kennt:' + m] = true; }
const fenster = page => page.locator('.ov2.notenspiel');
const blatt = page => page.locator('.ov2.notenspiel .nsblatt');
const aktion = (page, id) => page.locator(`.ov2.notenspiel [data-aktion="${id}"]`);
const info = page => page.locator('.ov2.notenspiel .ns-info');
const speicher = page => page.evaluate(() => JSON.parse(localStorage.getItem('nuss-werkstatt-takt') || '{}'));
const uebungArt = page => page.evaluate(() => (window.__takt.uebung ? window.__takt.uebung.art : null));

async function imSpiel(page) {
  await page.goto('/index.html');
  const pos = await page.evaluate(() => Object.values(RAEUME.markt.eingaenge)[0]);
  await mitStand(page, stand({ raum: 'markt', pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...GEFUNDEN } }));
  await page.evaluate(() => { localStorage.removeItem('nuss-werkstatt-takt'); const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
  await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
}
async function oeffne(page, ins) {
  await page.evaluate(i => notenspielFenster({ mel: 'marsch', ins: i }), ins);
  await fenster(page).waitFor();
  await klickSchutzVorbei(page);
  await blatt(page).locator('[data-a="los"]').click();
}

test.describe('Notenspiel im Spiel: Kennenlernen und Einstimmen', () => {
  test('erstes Mal (Flöte): Pip bietet das Kennenlernen an, „Gleich spielen“ führt zum Einstimmen mit mindestens sechs Plätzen, danach „Bereit“ mit „Los“ und „Erst üben“; die Runde beginnt erst mit „Los“', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await oeffne(page, 'floete');
    expect(await uebungArt(page)).toBe('angebot');
    await expect(info(page)).toHaveText('Möchtest du die Flöte erst kennenlernen?');
    await expect(aktion(page, 'kennenlernen')).toBeVisible();
    await expect(aktion(page, 'gleich')).toBeVisible();
    expect(await page.evaluate(() => window.__takt.phase)).toBe('ruhe');   // nichts läuft von selbst
    await aktion(page, 'gleich').click();
    await page.waitForFunction(() => window.__takt.uebung && window.__takt.uebung.art === 'einstimmen');
    await expect(aktion(page, 'schon')).toHaveCount(0);   // beim ersten Mal ist das Einstimmen nicht zu überspringen (acht Sekunden)
    await page.waitForFunction(() => window.__takt.einstimmen && window.__takt.einstimmen.reihe);
    expect(await page.evaluate(() => window.__takt.einstimmen.reihe.length)).toBeGreaterThanOrEqual(6);   // Entscheidung: mindestens sechs Drücke
    const r = await stimmeEin(page, { verz: 40 });
    expect(r).toBe('vorbei');
    const e = await page.evaluate(() => window.__takt.einstimmen.ergebnis);
    expect(e.uebernommen).toBe(true);
    expect(Math.abs(e.wert - 40)).toBeLessThan(40);   // die Verzögerung des Geräts ist eingemessen (künstlich 40 ms)
    expect((await speicher(page)).versatz).toBe(e.wert);
    await page.waitForFunction(() => window.__takt.uebung && window.__takt.uebung.art === 'bereit');
    await expect(aktion(page, 'los')).toBeVisible();
    await expect(aktion(page, 'ueben')).toBeVisible();
    expect(await page.evaluate(() => window.__takt.phase)).toBe('ruhe');
    await aktion(page, 'los').click();
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    const sp = await speicher(page);
    expect(sp.kennen['floete|s1']).toBe(true);
    expect(sp.einstimmen.floete).toBe(1);
    expect(sp.metronomGefragt).toBe(true);
    expect(fehler).toEqual([]);
  });

  test('Kennenlernen (Flöte): ohne Tempo und Punkte, jeder Druck klingt, Pip führt; „Stopp“ bringt zurück zu „Los geht’s“ und nichts ist verloren', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await oeffne(page, 'floete');
    await aktion(page, 'kennenlernen').click();
    await page.waitForFunction(() => window.__takt.uebung && window.__takt.uebung.art === 'kennen');
    await expect(info(page)).toHaveText('Probier die Knöpfe aus: Jeder hat seine Note.');
    for (let i = 0; i < 3; i++) { await page.keyboard.down('Space'); await page.waitForTimeout(120); await page.keyboard.up('Space'); await page.waitForTimeout(80); }
    await expect(info(page)).toHaveText(/Drück ihn kurz|Halte den Knopf lang/, { timeout: 8000 });   // das Kind wird gebeten, kurz und lang zu spielen
    await fenster(page).locator('.ns-stopp').click();
    await expect(blatt(page).locator('[data-a="los"]')).toBeVisible();
    expect(await uebungArt(page)).toBeNull();
    await blatt(page).locator('[data-a="los"]').click();
    await page.waitForFunction(() => window.__takt.uebung);   // wieder von vorn, ohne Angebot (das Merkzeichen steht)
    expect(await uebungArt(page)).toBe('einstimmen');
    expect(fehler).toEqual([]);
  });

  test('Einstimmen ohne einen einzigen Druck (Regel 15): nach zwei verpassten Plätzen erscheint „Schon eingespielt“ (kein Treffer ist verlangt), die Runde läuft; „Erst üben“ führt zurück zum Kennenlernen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await oeffne(page, 'triangel');
    await aktion(page, 'gleich').click();
    await page.waitForFunction(() => window.__takt.uebung && window.__takt.uebung.art === 'einstimmen');
    await expect(aktion(page, 'schon')).toHaveCount(0);
    await expect(aktion(page, 'schon')).toBeVisible({ timeout: 45000 });   // beim ersten Mal erst nach zwei verpassten Plätzen oder dem ersten Druck
    await aktion(page, 'schon').click();
    await page.waitForFunction(() => window.__takt.uebung && window.__takt.uebung.art === 'bereit');
    const e = await page.evaluate(() => window.__takt.einstimmen.ergebnis);
    expect(e.uebernommen).toBe(false);   // nichts eingemessen, der Startwert des Geräts gilt
    expect((await speicher(page)).versatz).toBeUndefined();
    await aktion(page, 'ueben').click();
    await page.waitForFunction(() => window.__takt.uebung && window.__takt.uebung.art === 'kennen');
    await expect(info(page)).toHaveText('Probier den Knopf aus.');
    await fenster(page).locator('.ns-stopp').click();
    await expect(blatt(page).locator('[data-a="los"]')).toBeVisible();
    expect(fehler).toEqual([]);
  });

  test('zweites Mal: „Schon eingestimmt“ steht sofort da; nach einer gespielten Runde beginnt „Noch einmal“ gleich mit der Runde; die Flöte hat ihr eigenes Merkzeichen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await merkeUebung(page);
    await oeffne(page, 'triangel');
    await page.waitForFunction(() => window.__takt.uebung && window.__takt.uebung.art === 'einstimmen');
    await expect(aktion(page, 'schon')).toHaveText('Schon eingespielt');   // Schlagwerk: „eingespielt“, sonst „eingestimmt“
    await aktion(page, 'schon').click();
    await page.waitForFunction(() => window.__takt.uebung && window.__takt.uebung.art === 'bereit');
    await aktion(page, 'los').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 30000 });
    await spieleRunde(page, { art: 'tastatur' });
    await expect(blatt(page).locator('.nsueber')).toBeVisible();
    await blatt(page).locator('[data-a="nochmal"]').click();
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');   // gleich die Runde, ohne Angebot und Einstimmen
    expect(await uebungArt(page)).toBeNull();
    await fenster(page).locator('[data-a="zu"]').click();
    // Flöte: neue Stufe, neues Kennenlernen
    await klickSchutzVorbei(page);
    await oeffne(page, 'floete');
    await page.waitForFunction(() => window.__takt.uebung);
    await aktion(page, 'schon').click();
    await aktion(page, 'los').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 30000 });
    expect(fehler).toEqual([]);
  });

  test('Tamburin (zwei Knöpfe): Kennenlernen mit beiden Knöpfen („Rassel mal!“, „Schlag zu!“), beide Knöpfe groß genug', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await oeffne(page, 'tamburin');
    await aktion(page, 'kennenlernen').click();
    await page.waitForFunction(() => window.__takt.uebung && window.__takt.uebung.art === 'kennen');
    await expect(info(page)).toHaveText('Probier beide Knöpfe aus.');
    await page.keyboard.press('KeyF'); await page.waitForTimeout(100); await page.keyboard.press('KeyJ'); await page.waitForTimeout(100); await page.keyboard.press('KeyF');
    await expect(info(page)).toHaveText(/Rassel mal!|Schlag zu!/, { timeout: 8000 });
    for (const b of await page.locator('.ov2.notenspiel .ns-knopf').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await fenster(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });
});
