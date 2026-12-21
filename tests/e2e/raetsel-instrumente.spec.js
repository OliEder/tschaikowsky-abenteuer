/* Rätselarten Instrumente und Mittippen (liegt neben, nicht in raetsel/, weil der Test seine Daten über __dirname sucht) */
const { test, expect } = require('@playwright/test');
const { ANFANG, S, aufraeumen, imAbschnitt, klickSchutzVorbei, mitStand, ort, sagt, spricht, stand, talk, zeileText } = require('./hilfen/basis');
const { merkeUebung, ueberUebung } = require('./hilfen/notenspiel');


test.describe('Instrumente spielen (A23)', () => {
  const SPIEL = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../audio/spiel/index.json'), 'utf8')).instrumente;
  const midi = n => { const m = /^([a-h])(#|b)?(\d)$/.exec(n), pc = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11, h: 11 }; return 12 * (+m[3] + 1) + pc[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const datei = (ins, n, lage) => Object.values(SPIEL[ins].toene).find(t => t.midi === midi(n) + 12 * lage).datei;
  async function mitInstrumenten(page, raum, flaggen) {
    await page.goto('/index.html');
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...flaggen } }));
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  }
  const GEFUNDEN = { 'instrument:floete': true, 'instrument:triangel': true, 'gehoert:marsch': true, 'kennt:marsch': true, 'gehoert:walzer': true, 'kennt:walzer': true };

  test('Notizbuch: „Mitspielen“ nur mit gesammelten Instrumenten und benannten Melodien (Daten), für Melodieinstrumente und Schlagwerk gleich; ohne Instrument nichts davon', async ({ page }) => {
    await mitInstrumenten(page, 'markt', { 'gehoert:marsch': true, 'kennt:marsch': true });
    await page.locator('#nbbtn').click();
    expect(await imAbschnitt(page, '[data-tipp]')).toBe(0);
    await page.keyboard.press('Escape');
    await mitInstrumenten(page, 'markt', GEFUNDEN);
    await page.locator('#nbbtn').click();
    const soll = await page.evaluate(() => WELT.notizbuch(W.z, KATALOG, RAEUME).melodien.reduce((n, m) => n + (m.spielbarMit || []).length + (m.mittippenMit || []).length, 0));
    expect(soll).toBeGreaterThan(0);
    expect(await imAbschnitt(page, '[data-tipp]')).toBe(soll);
    expect(await imAbschnitt(page, '[data-spiel]')).toBe(0);
    const texte = await page.locator('.ov2.notizbuch #nbp [data-tipp]').allInnerTexts();
    expect(texte.length).toBeGreaterThan(0);
    for (const t of texte) expect(t).toMatch(/Mitspielen: /);
  });

  test('Klavier bei Tschaikowski: nach seiner Antwort „Selbst spielen?“ mit den gesammelten Melodien; nach dem Spielen sagt er seinen Satz (Daten), „Nein, danke“ gibt das Spiel frei', async ({ page }) => {
    await mitInstrumenten(page, 'arbeitszimmer', { ...GEFUNDEN, tsch_blatt1: true, blatt1_benannt: true });
    const k = await page.evaluate(() => { const o = RAEUME.arbeitszimmer.orte.find(x => x.spielbar); return { id: o.id, ins: o.spielbar, saetze: o.spielsaetze, melodien: WELT.spielen(W.z, RAEUME, o.id, KATALOG).melodien.map(m => m.id) }; });
    expect(k.melodien.length).toBeGreaterThan(0);
    await aufraeumen(page); // beim Betreten beginnt Tschaikowski nach Blatt 1 von selbst ein Gespräch (K24)
    await klickSchutzVorbei(page);
    await ort(page, k.id).click();
    await spricht(page);
    const wahl = page.locator('.ov2.spielwahl');
    await expect(wahl).toBeVisible();
    expect(await wahl.locator('[data-mel]').evaluateAll(l => l.map(b => b.dataset.mel))).toEqual(k.melodien);
    await wahl.locator('[data-a="nein"]').click();
    await expect.poll(() => page.evaluate(() => W.busy)).toBe(false);
    // noch einmal, jetzt zu Ende spielen
    await klickSchutzVorbei(page);
    await ort(page, k.id).click();
    await spricht(page);
    const mel = k.melodien[0];
    await wahl.locator(`[data-mel="${mel}"]`).click();
    // das Notenspiel öffnet mit dem Klavier; ein Druck genügt, der Satz kommt nach dem Schließen (kein Merkzeichen, kein Scheitern)
    const nf = page.locator('.ov2.notenspiel');
    await expect(nf).toBeVisible();
    await expect(page.locator('#notenspiel-titel')).toContainText('Klavier');
    await merkeUebung(page);   // das Kind kennt das Einstimmen schon: „Gleich spielen“, „Schon eingestimmt“, „Los“
    await nf.locator('.nsblatt [data-a="los"]').click();
    await ueberUebung(page);
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.querySelector('.ov2.notenspiel .ns-knopf'); b.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, bubbles: true, button: 0 })); b.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, bubbles: true, button: 0 })); });
    expect(await page.evaluate(() => window.__takt.toene.some(x => x.startsWith('klavier/')))).toBe(true);
    await nf.locator('[data-a="zu"]').first().click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(zeileText(k.saetze[mel][0]));
  });

});
