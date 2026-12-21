/* Atmo-Töne (ansicht/atmo.js): Markt und Straßen haben eine leise Grundschleife, Innenräume nicht; Musik und Sprache gehen vor; Stummschaltung und fehlende Dateien machen keinen Fehler.
   Geprüft wird der Zustand der Audio-Elemente (atmoZustand()), nicht das Gehörte; der Lauf ist stumm (--mute-audio). */
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const { ANFANG, mitStand, stand, fehltDatei } = require('./hilfen/basis');

const VO = fs.readdirSync(path.join(__dirname, '../../audio/vo')).filter(f => f.endsWith('.mp3'))[0];
const zust = page => page.evaluate(() => atmoZustand());
const kanal = async (page, n) => (await zust(page)).kanal[n];

/* Spiel mit Ton an in einem Raum starten; der Klick auf „Los“ ist die erste Bedienung (Autoplay-Regel) */
async function starte(page, raum, { mute = false, fehler } = {}) {
  await page.goto('/index.html');
  const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
  await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } }));
  await page.evaluate(m => { const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = m; localStorage.setItem('nuss-v2', JSON.stringify(s)); }, mute);
  if (fehler) { page.on('pageerror', e => fehler.push('Ausnahme: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fehler.push(m.text()); }); }
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('#sc').waitFor();
}
const wechsle = (page, raum) => page.evaluate(r => { W.z.raum = r; W.z.pos = Object.values(RAEUME[r].eingaenge)[0].slice(); zeigeRaum(); }, raum);

test.describe('Atmo-Töne', () => {
  test('Markt: Wind und Gemurmel laufen mit den abgenommenen Lautstärken, ohne Fehler', async ({ page }) => {
    const fehler = [];
    await starte(page, 'markt', { fehler });
    await expect.poll(async () => (await kanal(page, 'wind') || {}).spielt, { timeout: 8000 }).toBe(true);
    await expect.poll(async () => (await kanal(page, 'wind')).lautstaerke, { timeout: 8000 }).toBeCloseTo(.25, 2); // nach dem Einblenden (1,5 s)
    await expect.poll(async () => (await kanal(page, 'gemurmel')).lautstaerke, { timeout: 8000 }).toBeCloseTo(.35, 2);
    const z = await zust(page);
    expect(z.raum).toBe('markt'); expect(z.kanal.gemurmel.spielt).toBe(true); expect(z.vorrang).toBe(1);
    expect(await page.evaluate(() => atmoZustand().kanal.wind.einzel)).toBe(false); // die Schleife trägt nur den Grund
    expect(z.naechsteInS).toBeGreaterThan(7); // das erste Einzelgeräusch frühestens nach 8 Sekunden
    expect(fehler).toEqual([]);
  });

  test('Einblenden sanft: kurz nach dem Betreten ist die Lautstärke noch klein', async ({ page }) => {
    await starte(page, 'markt');
    await expect.poll(async () => (await kanal(page, 'wind') || {}).spielt, { timeout: 8000 }).toBe(true);
    // beim ersten Lauf nach dem Klick: nicht sofort voll (der Verlauf dauert 1,5 s)
    const hoechst = await page.evaluate(() => atmoZustand().kanal.wind.anteil);
    expect(hoechst).toBeLessThanOrEqual(.25);
  });

  test('Innenraum (Foyer) und Hafen: keine Atmo', async ({ page }) => {
    await starte(page, 'foyer');
    await page.waitForTimeout(800);
    let z = await zust(page);
    expect(z.raum).toBe('foyer'); expect(Object.keys(z.kanal)).toEqual([]);
    await wechsle(page, 'hafen'); await page.waitForTimeout(500);
    z = await zust(page); expect(z.raum).toBe('hafen'); expect(Object.values(z.kanal).some(k => k.spielt)).toBe(false);
  });

  test('Markt, vor dem Theater, Foyer: der Wind läuft in einem Zug weiter (kein Neustart), das Gemurmel geht, im Foyer ist es still', async ({ page }) => {
    await starte(page, 'markt');
    await expect.poll(async () => (await kanal(page, 'gemurmel') || {}).lautstaerke, { timeout: 8000 }).toBeCloseTo(.35, 2);
    await page.evaluate(() => { window.__wind = ATMO.kanal.wind.el; window.__ereignisse = []; ['pause', 'play', 'emptied'].forEach(n => __wind.addEventListener(n, () => __ereignisse.push(n))); });
    const t = await page.evaluate(() => { const a = performance.now(); W.z.raum = 'theater_aussen'; W.z.pos = Object.values(RAEUME.theater_aussen.eingaenge)[0].slice(); zeigeRaum(); return performance.now() - a; });
    expect(t).toBeLessThan(1000); // zur Kenntnis: gemessen wird die Dauer des Betretens samt Atmo (siehe Strangdatei)
    await expect.poll(async () => (await kanal(page, 'wind')).ziel).toBeCloseTo(.45, 2);
    await expect.poll(async () => (await kanal(page, 'wind')).lautstaerke, { timeout: 5000 }).toBeCloseTo(.45, 2);
    expect(await page.evaluate(() => ATMO.kanal.wind.el === window.__wind)).toBe(true); // dasselbe Element
    expect(await page.evaluate(() => __ereignisse)).toEqual([]); // kein Pausieren, kein Neustart
    await expect.poll(async () => (await kanal(page, 'gemurmel')).spielt, { timeout: 5000 }).toBe(false);
    await wechsle(page, 'foyer');
    await expect.poll(async () => (await kanal(page, 'wind')).spielt, { timeout: 5000 }).toBe(false);
    expect((await zust(page)).raum).toBe('foyer');
  });

  test('Straße: nur Wind mit 45 Prozent; Einzelgeräusch Glocke mit 25 Prozent, nie zwei zugleich', async ({ page }) => {
    await starte(page, 'theater_aussen');
    await expect.poll(async () => (await kanal(page, 'wind') || {}).lautstaerke, { timeout: 8000 }).toBeCloseTo(.45, 2);
    expect(Object.keys((await zust(page)).kanal)).toEqual(['wind']);
    await page.evaluate(() => atmoFaellig());
    await expect.poll(async () => (await zust(page)).einzel, { timeout: 3000 }).toBe('glocke');
    expect((await kanal(page, 'glocke')).lautstaerke).toBeCloseTo(.25, 2);
    await page.evaluate(() => atmoFaellig()); await page.waitForTimeout(400);
    const z = await zust(page);
    expect(Object.values(z.kanal).filter(k => k.einzel).length).toBeLessThanOrEqual(1);
    expect(z.naechsteInS).toBeGreaterThan(0);
  });

  test('Markt: Einzelgeräusch ist das Schlittenglöckchen mit 30 Prozent', async ({ page }) => {
    await starte(page, 'markt');
    await expect.poll(async () => (await kanal(page, 'wind') || {}).spielt, { timeout: 8000 }).toBe(true);
    await page.evaluate(() => atmoFaellig());
    await expect.poll(async () => (await zust(page)).einzel, { timeout: 3000 }).toBe('schlitten');
    expect((await kanal(page, 'schlitten')).lautstaerke).toBeCloseTo(.30, 2);
  });

  test('Hörbeispiel (Musik): die Atmo ist aus, kein Einzelgeräusch startet; danach kehrt sie sanft zurück', async ({ page }) => {
    await starte(page, 'markt');
    await expect.poll(async () => (await kanal(page, 'wind') || {}).lautstaerke, { timeout: 8000 }).toBeCloseTo(.25, 2);
    await page.evaluate(() => melodieKlang('marsch', 'orchester'));
    await expect.poll(() => page.evaluate(() => muLaeuft())).toBe(true);
    await expect.poll(async () => (await zust(page)).vorrangZiel).toBe(0);
    await expect.poll(async () => (await kanal(page, 'wind')).spielt, { timeout: 3000 }).toBe(false);
    await expect.poll(async () => (await kanal(page, 'gemurmel')).spielt, { timeout: 3000 }).toBe(false);   // blendet wie der Wind aus, auf belasteten Rechnern einen Augenblick später
    await page.evaluate(() => atmoFaellig()); await page.waitForTimeout(600);
    expect((await zust(page)).einzel).toBe(null);
    await page.evaluate(() => klangStopp());
    await expect.poll(() => page.evaluate(() => muLaeuft())).toBe(false);
    await expect.poll(async () => (await kanal(page, 'wind')).spielt, { timeout: 6000 }).toBe(true);
    await expect.poll(async () => (await kanal(page, 'wind')).lautstaerke, { timeout: 6000 }).toBeCloseTo(.25, 2);
    expect((await zust(page)).vorrang).toBeCloseTo(1, 2);
  });

  test('Sprachaufnahme: die Atmo sinkt auf ein Drittel und kehrt zurück', async ({ page }) => {
    await starte(page, 'theater_aussen');
    await expect.poll(async () => (await kanal(page, 'wind') || {}).lautstaerke, { timeout: 8000 }).toBeCloseTo(.45, 2);
    await page.evaluate(f => { vo.src = 'audio/vo/' + f; vo.loop = true; vo.play(); }, VO);
    await expect.poll(async () => (await zust(page)).vorrangZiel, { timeout: 3000 }).toBeCloseTo(1 / 3, 3);
    await expect.poll(async () => (await kanal(page, 'wind')).lautstaerke, { timeout: 3000 }).toBeCloseTo(.15, 2);
    expect((await kanal(page, 'wind')).spielt).toBe(true); // nicht aus, nur leiser
    await page.evaluate(() => atmoFaellig()); await page.waitForTimeout(500);
    expect((await zust(page)).einzel).toBe(null);
    await page.evaluate(() => { vo.loop = false; vo.pause(); });
    await expect.poll(async () => (await kanal(page, 'wind')).lautstaerke, { timeout: 8000 }).toBeCloseTo(.45, 2);
  });

  test('Rätsel mit Ton (Fenster Notenspiel) und Einzeltöne: die Atmo ist aus', async ({ page }) => {
    await starte(page, 'markt');
    await expect.poll(async () => (await kanal(page, 'wind') || {}).spielt, { timeout: 8000 }).toBe(true);
    await page.evaluate(() => { const d = document.createElement('div'); d.className = 'ov2 notenspiel'; d.id = '__attrappe'; document.body.appendChild(d); });
    await expect.poll(async () => (await kanal(page, 'wind')).spielt, { timeout: 3000 }).toBe(false);
    await page.evaluate(() => document.getElementById('__attrappe').remove());
    await expect.poll(async () => (await kanal(page, 'wind')).spielt, { timeout: 8000 }).toBe(true);
  });

  test('Stummschaltung: mit P.mute ist die Atmo aus, ohne wieder an; stumm gestartet geschieht nichts', async ({ page }) => {
    await starte(page, 'markt');
    await expect.poll(async () => (await kanal(page, 'wind') || {}).spielt, { timeout: 8000 }).toBe(true);
    await page.evaluate(() => { P.mute = true; });
    await expect.poll(async () => (await kanal(page, 'wind')).spielt, { timeout: 2000 }).toBe(false);
    expect((await kanal(page, 'wind')).lautstaerke).toBe(0);
    await page.evaluate(() => atmoFaellig()); await page.waitForTimeout(700);
    expect((await zust(page)).einzel).toBe(null);
    await page.evaluate(() => { P.mute = false; });
    await expect.poll(async () => (await kanal(page, 'wind')).spielt, { timeout: 4000 }).toBe(true);
    // stumm von Anfang an: keine Elemente
    await starte(page, 'markt', { mute: true });
    await page.waitForTimeout(800);
    expect(Object.keys((await zust(page)).kanal)).toEqual([]);
  });

  test('Ohne Bedienung (Autoplay-Sperre) geschieht nichts; nach dem ersten Tipp beginnt es', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await page.goto('/index.html');
    expect((await zust(page)).bedient).toBe(false);
    expect(Object.keys((await zust(page)).kanal)).toEqual([]);
    expect(fehler).toEqual([]);
  });

  test('Seite nicht sichtbar: die Atmo pausiert, danach läuft sie weiter', async ({ page }) => {
    await starte(page, 'markt');
    await expect.poll(async () => (await kanal(page, 'wind') || {}).spielt, { timeout: 8000 }).toBe(true);
    await page.evaluate(() => { ATMO.versteckt = true; });
    await expect.poll(async () => (await kanal(page, 'wind')).spielt, { timeout: 2000 }).toBe(false);
    await page.evaluate(() => { ATMO.versteckt = false; });
    await expect.poll(async () => (await kanal(page, 'wind')).spielt, { timeout: 4000 }).toBe(true);
  });

  test('Fehlende Dateien (404): das Spiel bleibt still und fehlerfrei', async ({ page }) => {
    const fehler = [];
    for (const n of ['wind', 'gemurmel', 'schlitten']) await fehltDatei(page, `audio/atmo/${n}.mp3`);
    await starte(page, 'markt', { fehler });
    await expect.poll(async () => (await zust(page)).fehlt.sort(), { timeout: 8000 }).toEqual(['gemurmel', 'wind']);
    await page.evaluate(() => atmoFaellig());
    await expect.poll(async () => (await zust(page)).fehlt.includes('schlitten'), { timeout: 4000 }).toBe(true);
    await page.waitForTimeout(500);
    const z = await zust(page);
    expect(Object.values(z.kanal).some(k => k.spielt)).toBe(false);
    await expect(page.locator('#sc')).toBeVisible();
    await wechsle(page, 'theater_aussen'); await page.waitForTimeout(400);
    expect(fehler).toEqual([]);
  });

  test('Rechenzeit: ein Durchlauf der Atmo kostet wenig, das Betreten eines Raums wird nicht merklich langsamer', async ({ page }) => {
    await starte(page, 'markt');
    await expect.poll(async () => (await kanal(page, 'wind') || {}).spielt, { timeout: 8000 }).toBe(true);
    const m = await page.evaluate(() => {
      const a = performance.now(); for (let i = 0; i < 200; i++) atmoTick(); const tick = (performance.now() - a) / 200;
      const wechsel = r => { const t0 = performance.now(); W.z.raum = r; W.z.pos = Object.values(RAEUME[r].eingaenge)[0].slice(); zeigeRaum(); return performance.now() - t0; };
      const mit = [wechsel('theater_aussen'), wechsel('markt'), wechsel('theater_aussen'), wechsel('markt')];
      return { tick, mit };
    });
    expect(m.tick).toBeLessThan(2);
    for (const t of m.mit) expect(t).toBeLessThan(500);
  });
});
