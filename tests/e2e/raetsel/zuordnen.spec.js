/* Rätselart Zuordnen */
const { test, expect } = require('@playwright/test');
const { ANFANG, aufraeumen, klickSchutzVorbei, ort, spricht, stand, talk, zeileText } = require('../hilfen/basis');

/* ---------- Akt 2 (A24d): Zuordnen mit Vorspiel, Vorspiel im Gespräch ---------- */
test.describe('Akt 2: Zuordnen und Vorspiel (A24d)', () => {
  const AKT2 = { ...ANFANG, zehn_uhr: true, akt1_ende: true, auftrag2: true };
  async function inRaum(page, raum, flaggen, mute = true) {
    await page.goto('/index.html');
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await page.evaluate(([w, m]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: m, welt: w })); }, [stand({ raum, pos, tasche: ['karte'], flaggen }), mute]);
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await aufraeumen(page);
  }
  const zuordOrt = page => page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) if (o.raetsel && o.raetsel.zuordnen && !(o.akt >= 3) && !AKTE.slice(2).some(a => a.raeume.includes(raum))) return { raum, id: o.id, q: o.raetsel, bed: [...(o.braucht || []), ...((o.zeige && o.zeige.wenn) || [])] }; });

  test('Zuordnen: je Kulisse Bild, Text, „Vorspielen“ (Einzeltöne des Instruments) und eine Auswahl; falsch markiert je Paar, richtig löst', async ({ page }) => {
    await page.goto('/index.html');
    const z = await zuordOrt(page);
    expect(z).toBeTruthy();
    await inRaum(page, z.raum, { ...AKT2, ...Object.fromEntries(z.bed.map(f => [f, true])) }, false);
    await ort(page, z.id).click();
    const f = page.locator('.ov2.zuordnen');
    await expect(f).toBeVisible();
    await expect(f.locator('.zpaar')).toHaveCount(z.q.paare.length);
    for (const p of z.q.paare) await expect(f.locator(`.zpaar[data-p="${p.id}"]`)).toContainText(p.text);
    // Vorspielen: die Töne der Melodie auf dem Instrument (Lage aus dem Katalog), der Knopf wird zum Stopp
    const p0 = z.q.paare.find(p => p.vorspiel);
    const soll = await page.evaluate(v => spielIndex().then(I => { const m = KATALOG.melodien[v.melodie], K = KATALOG.instrumente[v.instrument]; return m.noten.slice(0, 2).map(([n]) => tonFuer(spielInstrument(I, v.instrument, 'gezupft'), n, K.lage || 0).datei); }), p0.vorspiel);
    await page.evaluate(() => { window.__toene = []; });
    const hoer = f.locator(`.zhoer[data-v="${p0.id}"]`);
    await hoer.click();
    await expect(hoer).toHaveClass(/stoppt/);
    await expect.poll(() => page.evaluate(() => window.__toene.slice(0, 2)), { timeout: 5000 }).toEqual(soll);
    await hoer.click(); // Stopp
    const n = await page.evaluate(() => window.__toene.length);
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => window.__toene.length)).toBe(n);
    // falsch: alle auf die erste Antwort
    const ids = z.q.antworten.map(a => a.id);
    for (const p of z.q.paare) await f.locator(`#zw-${p.id}`).selectOption(ids[0]);
    await f.locator('#zpruef').click();
    await expect(f.locator('.zpaar.stimmtnicht')).not.toHaveCount(0);
    await expect(f.locator('#zfrage')).toContainText(zeileText(z.q.falsch[0]));
    // richtig
    for (const p of z.q.paare) await f.locator(`#zw-${p.id}`).selectOption(p.passt);
    await f.locator('#zpruef').click();
    await expect(f).toHaveCount(0);
    await talk(page).waitFor();
    await spricht(page);
    expect(await page.evaluate(i => !!W.z.erledigt[W.z.raum + '.' + i], z.id)).toBe(true);
  });

  test('Zuordnen im Telefon quer: alle Knöpfe und Auswahlen im Bild und mindestens 44 px hoch', async ({ page }) => {
    await page.setViewportSize({ width: 750, height: 342 });
    await page.goto('/index.html');
    const z = await zuordOrt(page);
    await inRaum(page, z.raum, { ...AKT2, ...Object.fromEntries(z.bed.map(f => [f, true])) });
    await ort(page, z.id).click();
    const f = page.locator('.ov2.zuordnen');
    await expect(f).toBeVisible();
    const m = await f.evaluate(ov => ({ sh: ov.querySelector('.mbox').scrollHeight - ov.querySelector('.mbox').clientHeight, k: [...ov.querySelectorAll('button, select')].map(b => { const r = b.getBoundingClientRect(); return { h: r.height, t: r.top, b: r.bottom }; }) }));
    for (const k of m.k) { expect(k.h).toBeGreaterThanOrEqual(44); expect(k.t).toBeGreaterThanOrEqual(0); expect(k.b).toBeLessThanOrEqual(342.5); }
  });

  test('Gesprächsknoten mit vorspiel: der Bühnenbauer zupft die Melodie (Einzeltöne des Instruments), ein eigener Stopp-Knopf hält an', async ({ page }) => {
    await page.goto('/index.html');
    const k = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) for (const [kid, n] of Object.entries(o.knoten || {})) if (n.vorspiel) return { raum, ort: o.id, knoten: kid, v: n.vorspiel }; });
    expect(k).toBeTruthy();
    await inRaum(page, k.raum, { ...AKT2, 'gelernt:beschreiben': true }, false);
    await page.evaluate(() => { window.__toene = []; });
    await page.evaluate(([o, kid]) => gespraech({ art: 'gespraech', ort: o, knoten: kid }), [k.ort, k.knoten]);
    const erster = await page.evaluate(v => spielIndex().then(I => tonFuer(spielInstrument(I, v.instrument, 'gezupft'), KATALOG.melodien[v.melodie].noten.find(n => n[0] !== 'r')[0], KATALOG.instrumente[v.instrument].lage || 0).datei), k.v);
    await expect.poll(() => page.evaluate(() => window.__toene[0]), { timeout: 5000 }).toBe(erster);
    await expect(page.locator('#klangstopp')).toBeVisible();
    await page.locator('#klangstopp').click();
    await expect(page.locator('#klangstopp')).toHaveCount(0);
  });
});
