/* Rätselarten Instrumente und Mittippen (liegt neben, nicht in raetsel/, weil der Test seine Daten über __dirname sucht) */
const { test, expect } = require('@playwright/test');
const { ANFANG, S, aufraeumen, imAbschnitt, klickSchutzVorbei, mitStand, ort, sagt, spricht, stand, talk, zeileText } = require('./hilfen/basis');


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

  test('Notizbuch: „Spielen“ und „Mittippen“ nur mit gesammelten Instrumenten und benannten Melodien (Daten); ohne Instrument nichts davon', async ({ page }) => {
    await mitInstrumenten(page, 'markt', { 'gehoert:marsch': true, 'kennt:marsch': true });
    await page.locator('#nbbtn').click();
    expect(await imAbschnitt(page, '[data-spiel], [data-tipp]')).toBe(0);
    await page.keyboard.press('Escape');
    await mitInstrumenten(page, 'markt', GEFUNDEN);
    await page.locator('#nbbtn').click();
    const soll = await page.evaluate(() => WELT.notizbuch(W.z, KATALOG, RAEUME).melodien.reduce((n, m) => n + (m.spielbarMit || []).length + (m.mittippenMit || []).length, 0));
    expect(soll).toBeGreaterThan(0);
    expect(await imAbschnitt(page, '[data-spiel], [data-tipp]')).toBe(soll);
  });

  test('Melodie mit der Flöte, geführt: jede Note leuchtet nacheinander, ein Tipp (oder die Leertaste) spielt den Ton der Flöte (Note plus Lage); danach „Anhören“', async ({ page }) => {
    await mitInstrumenten(page, 'markt', GEFUNDEN);
    const m = await page.evaluate(() => ({ noten: KATALOG.melodien.marsch.noten, lage: KATALOG.instrumente.floete.lage }));
    await page.locator('#nbbtn').click();
    await page.locator('[data-spiel="floete"][data-mel="marsch"]').click();
    const f = page.locator('.ov2.spielen');
    await expect(f).toBeVisible();
    await expect(f.locator('#sptipp')).toBeFocused();
    for (let i = 0; i < m.noten.length; i++) {
      await expect(f.locator('svg.noten ellipse.n').nth(i)).toHaveClass(/klingt/);
      if (i % 2) await page.keyboard.press(' '); else await f.locator('#sptipp').click();
    }
    const gespielt = await page.evaluate(() => window.__toene);
    expect(gespielt).toEqual(m.noten.map(([n]) => datei('floete', n, m.lage)));
    await expect(f.locator('[data-a="nochmal"]')).toBeVisible();
    await f.locator('[data-a="nochmal"]').click();
    await expect.poll(() => page.evaluate(() => window.__toene.length), { timeout: 10000 }).toBe(2 * m.noten.length);
    // die Töne werden wirklich geladen
    expect(await page.evaluate(f => fetch('audio/spiel/' + f).then(r => r.ok), gespielt[0])).toBe(true);
  });

  test('Melodie frei: Tasten von tief nach hoch, die nächste richtige leuchtet; ein falscher Ton klingt, zählt aber nicht', async ({ page }) => {
    await mitInstrumenten(page, 'markt', GEFUNDEN);
    const noten = await page.evaluate(() => KATALOG.melodien.walzer.noten);
    await page.locator('#nbbtn').click();
    for (let i = 0; i < 20 && !(await page.locator('[data-spiel="floete"][data-mel="walzer"]').count()); i++) await page.locator('#nbvor').click(); // das Buch blättert bis zum Walzer
    await page.locator('[data-spiel="floete"][data-mel="walzer"]').click();
    const f = page.locator('.ov2.spielen');
    await f.locator('[data-m="frei"]').click();
    const tasten = await f.locator('.sptaste').evaluateAll(l => l.map(b => +b.dataset.midi));
    expect(tasten).toEqual([...tasten].sort((a, b) => a - b));
    expect(tasten.length).toBe(new Set(noten.map(([n]) => midi(n))).size);
    const falsch = tasten.find(t => t !== midi(noten[0][0]));
    await f.locator(`.sptaste[data-midi="${falsch}"]`).click();
    await expect(f.locator('svg.noten ellipse.n').first()).toHaveClass(/klingt/);
    for (const [n] of noten) {
      await expect(f.locator(`.sptaste[data-midi="${midi(n)}"]`)).toHaveClass(/naechste/);
      await f.locator(`.sptaste[data-midi="${midi(n)}"]`).click();
    }
    await expect(f.locator('[data-a="nochmal"]')).toBeVisible();
    expect(await page.evaluate(() => window.__toene.length)).toBe(noten.length + 1);
    // Telefon quer: Tasten und Knöpfe ganz im Bild, mindestens 44 px
    await page.setViewportSize({ width: 750, height: 342 });
    await page.locator('.ov2.spielen [data-a="zu"]').click();
    await page.locator('#nbbtn').click();
    for (let i = 0; i < 20 && !(await page.locator('[data-spiel="floete"][data-mel="walzer"]').count()); i++) await page.locator('#nbvor').click(); // das Buch blättert bis zum Walzer
    await page.locator('[data-spiel="floete"][data-mel="walzer"]').click();
    await page.locator('.ov2.spielen [data-m="frei"]').click();
    const m = await page.evaluate(() => [...document.querySelectorAll('.ov2.spielen button:not([hidden])')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return { u: r.bottom, h: Math.min(r.width, r.height) }; }));
    for (const b of m) { expect(b.u).toBeLessThanOrEqual(342.5); expect(b.h).toBeGreaterThanOrEqual(44 - .5); }
  });

  /* Mittippen mit Zielkreis (B18): geprüft über die Zustandsvariablen (window.__takt, window.__klicks), kein Hörtest */
  async function mittippenOeffnen(page, ins = 'triangel') {
    await mitInstrumenten(page, 'markt', GEFUNDEN);
    await page.locator('#nbbtn').click();
    await page.locator(`[data-tipp="${ins}"][data-mel="marsch"]`).click();
    const f = page.locator('.ov2.spielen');
    await expect(f.locator('.tz-kreis')).toBeVisible();
    await page.waitForFunction(() => window.__takt && window.__takt.plan);
    return f;
  }

  test('Klavier bei Tschaikowski: nach seiner Antwort „Selbst spielen?“ mit den gesammelten Melodien; zu Ende gespielt sagt er seinen Satz (Daten), „Nein, danke“ gibt das Spiel frei', async ({ page }) => {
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
    const n = await page.evaluate(m => KATALOG.melodien[m].noten.length, mel);
    for (let i = 0; i < n; i++) await page.locator('.ov2.spielen #sptipp').click();
    expect(await page.evaluate(() => window.__toene.every(x => x.startsWith('klavier/')))).toBe(true);
    await page.locator('.ov2.spielen [data-a="zu"]').click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(zeileText(k.saetze[mel][0]));
  });

});
