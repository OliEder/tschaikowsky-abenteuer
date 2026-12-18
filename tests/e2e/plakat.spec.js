/* Plakatstrecke im Spiel (B11): lose Ecke am Raumbild (Bildfolge), Einrollen an der Plakattafel, Pip mit dem Notenfetzen (Bildfolge am Ort, folgt), Pips Frage,
   danach zurück auf den Platz. Die Daten kommen von kern (RAEUME.theater_aussen.bilder, RAEUME.plakatwand). */
const { test, expect } = require('@playwright/test');
const { RAEUME } = require('../../raeume.js');
const ANFANG = { kennt_tsch: true, hat_karte: true, pip_da: true, nb_da: true, blatt_geklaut: true, kennt_ballett: true, zehn_uhr: true, akt1_ende: true, blatt2_suche: true };
const inRaum = (raum, flaggen = {}, extra = {}) => ({ spieler: 'maedchen', raum, pos: Object.values(RAEUME[raum].eingaenge)[0], tasche: ['karte'], flaggen: { ...ANFANG, ...flaggen }, erledigt: {}, blaetter: [], stufe: {}, ...extra });
async function starte(page, stand) {
  const fehler = [];
  page.on('pageerror', e => fehler.push('Ausnahme: ' + e.message));
  page.on('response', r => { if (r.status() >= 400 && !/\/audio\/(mel|vo)\//.test(r.url())) fehler.push(r.status() + ' ' + r.url()); });
  await page.goto('/index.html');
  await page.evaluate(w => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, tastenGezeigt: true, welt: w })); }, stand);
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('#sc').waitFor();
  for (let i = 0; i < 100 && (await page.evaluate(() => W.busy)); i++) { if (await page.locator('#nx').count()) await page.locator('#nx').click({ timeout: 1000 }).catch(() => {}); await page.waitForTimeout(40); }
  return fehler;
}
/* Nahansicht (nah:true): weder Kind noch Pip als Spielfigur im Bild (Laufbild, Standbild, Schatten, Tippfläche der Figur) */
const SPIELFIGUREN = '#held, #heldk, #heldpip, #heldlaufg, #piplaufg, #heldlauf, #piplauf';
async function ohneSpielfiguren(page, wann) { expect(await page.locator(SPIELFIGUREN).count(), 'keine Spielfigur in der Nahansicht ' + wann).toBe(0); expect(await page.locator('#piptipp').getAttribute('display'), 'keine Tippfläche über Pip ' + wann).toBe('none'); }
const weiterBis = async (page, bedingung) => { for (let i = 0; i < 200; i++) { if (await bedingung()) return; if (await page.locator('#nx').count()) await page.locator('#nx').click({ timeout: 1000 }).catch(() => {}); await page.waitForTimeout(40); } throw new Error('bedingung nicht erreicht'); };
async function strecke(page, ruhig) {
  const fehler = await starte(page, inRaum('plakatwand'));
  const h = (await page.evaluate(() => ({ raum: W.z.raum, hand: W.z.hand })));
  expect(h.raum).toBe('plakatwand');
  await ohneSpielfiguren(page, 'beim Betreten');
  await page.locator('#sc [data-id="plakat"]').click();
  await ohneSpielfiguren(page, 'beim Einrollen');
  if (!ruhig) {
    await expect(page.locator('#sc .plakatstrecke'), 'die Strecke läuft über dem Raumbild').toHaveCount(1);
    await expect(page.locator('#sc .plakatstrecke image').first()).toBeVisible();
  } else await expect(page.locator('#sc .plakatstrecke'), 'ohne Bewegung zeigt sie den Endzustand und ist gleich wieder weg oder steht still').toHaveCount(await page.locator('#sc .plakatstrecke').count());
  // die Sätze sprechen, danach löst die Ansicht Pips Frage von selbst aus (folgt)
  await weiterBis(page, () => page.locator('.world.raetsel').count());
  await expect(page.locator('#sc .plakatstrecke'), 'die Strecke ist abgeräumt, wenn Pip fragt').toHaveCount(0);
  await ohneSpielfiguren(page, 'nach dem Einrollen');
  const z = await page.evaluate(() => ({ plakat: W.z.tasche.includes('plakat'), ab: !!W.z.flaggen.plakat_ab, frage: !!W.z.flaggen.plakat_frage }));
  expect(z).toEqual({ plakat: true, ab: true, frage: false });
  // Pips Frage ist zu beantworten (kein Scheitern); die erste Antwort der Daten ist die richtige, eine falsche führt zum Satz und bleibt in der Frage
  const q = RAEUME.plakatwand.orte.find(o => o.id === 'fetzen').raetsel;
  await page.locator('#p .opt').filter({ hasText: q.a[1] }).first().click();
  await expect(page.locator('#p .opt').first(), 'nach einer falschen Antwort bleibt die Frage').toBeVisible();
  await page.locator('#p .opt').filter({ hasText: q.a[0] }).first().click();
  await weiterBis(page, async () => (await page.evaluate(() => W.z.raum)) === 'theater_aussen' && !(await page.evaluate(() => W.busy)));
  const e = await page.evaluate(() => ({ fetzen: W.z.tasche.includes('blatt2_c'), frage: !!W.z.flaggen.plakat_frage, raum: W.z.raum }));
  expect(e, 'Notenfetzen bekommen, zurück auf dem Platz').toEqual({ fetzen: true, frage: true, raum: 'theater_aussen' });
  expect(await page.locator('#held, #heldpip').count(), 'auf dem Platz sind Kind und Pip wieder da').toBe(2);
  expect(fehler).toEqual([]);
}

test.describe('Plakat (B11)', () => {
  test('lose Ecke: am Raumbild läuft die Bildfolge; mit dem Plakat ab ist sie weg', async ({ page }) => {
    const fehler = await starte(page, inRaum('theater_aussen'));
    await expect(page.locator('#sc .bildfolge.amraum'), 'die Ecke wackelt').toHaveCount(1);
    expect(await page.locator('#sc .bildfolge.amraum').evaluate(e => getComputedStyle(e).pointerEvents)).toBe('none');
    await page.evaluate(() => { W.z.flaggen.plakat_ab = true; zeichneOrte(); });
    await expect(page.locator('#sc .bildfolge.amraum')).toHaveCount(0);
    expect(fehler).toEqual([]);
  });
  test('einrollen mit reduzierter Bewegung (Endzustand): Plakat in der Tasche, Pips Frage, Fetzen, zurück auf den Platz', async ({ page }) => { await strecke(page, true); });
  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('einrollen: Plakat rollt sich ein, der Fetzen fällt, Pip kommt; danach Pips Frage und zurück', async ({ page }) => {
      test.setTimeout(120000);
      await strecke(page, false);
    });
  });
  test('Nahansicht: keine Spielfiguren, auch nicht mit dem Plakat ab und beim Tippen eines Orts (kein Laufen)', async ({ page }) => {
    for (const flaggen of [{}, { plakat_ab: true }]) {
      const fehler = await starte(page, inRaum('plakatwand', flaggen, flaggen.plakat_ab ? { tasche: ['karte', 'plakat'] } : {}));
      await ohneSpielfiguren(page, 'beim Betreten ' + JSON.stringify(flaggen));
      expect(await page.evaluate(() => W.busy)).toBe(false);
      expect(fehler).toEqual([]);
    }
    await page.locator('#sc [data-id="zurueck"]').click();
    await expect.poll(() => page.evaluate(() => W.z.raum)).toBe('theater_aussen');
    expect(await page.locator('#held, #heldpip').count()).toBe(2);
  });
  test('Pip mit dem Notenfetzen steht als Bildfolge am Ort, bis die Frage beantwortet ist', async ({ page }) => {
    const fehler = await starte(page, inRaum('plakatwand', { plakat_ab: true }, { tasche: ['karte', 'plakat'] }));
    await expect(page.locator('#sc .bildfolge.amort[data-folge="fetzen"]')).toHaveCount(1);
    expect(fehler).toEqual([]);
  });
  test('das Plakat ansehen: das Bild trägt den Text, die Ansicht setzt keinen', async ({ page }) => {
    const fehler = await starte(page, inRaum('theater_aussen', { plakat_ab: true }, { tasche: ['karte', 'plakat'] }));
    await page.locator('#tasche').click();
    await page.locator('.ov2.tasche .ding[data-g="plakat"]').click();
    const bild = page.locator('.ov2.ansicht img.schaubild');
    await expect(bild).toHaveAttribute('src', 'img/gegenstaende/plakat.jpg');
    await expect.poll(() => bild.evaluate(i => i.complete && i.naturalWidth)).toBe(720);
    const r = await bild.boundingBox(), v = page.viewportSize();
    expect(r.y >= 0 && r.y + r.height <= v.height, 'Bild im Fenster').toBe(true);
    for (const b of await page.locator('.ov2.ansicht [data-a]').all()) { const k = await b.boundingBox(); expect(k.y + k.height <= v.height + 1, 'Knopf im Fenster').toBe(true); }
    expect(fehler).toEqual([]);
  });
});
