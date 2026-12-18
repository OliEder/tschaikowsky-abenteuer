/* Spielstand mitnehmen und einfügen (spielstand.js): Schranke, Mitnehmen im einen, Einfügen in einem zweiten, frischen Browser-Kontext (eigener Speicher wie die App
   auf dem Home-Bildschirm), Fehler lassen den Stand unberührt, Rückfrage, Weg ohne Zwischenablage, Karte in der leeren App, Telefon hoch und quer. */
const { test, expect } = require('@playwright/test');
const { ANFANG } = require('./hilfen/basis');

const WELT = { spieler: 'junge', raum: 'buehnenbau', pos: [40, 80], tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, 'kennt:walzer': true, 'nuss:foyer': true, 'nuss:markt': true }, erledigt: { 'markt.stand': true }, blaetter: ['b1', 'b2', 'b3', 'b4'], stufe: {} };
const P_AKT2 = { st: 3, done: {}, open: false, mute: true, auto: false, slow: false, welt: WELT };
const TAKT = { versatz: 123, tempoWahl: { triangel: 'ruhig' }, best: { 'walzer|triangel|ruhig': 88 } };
const ERLAUBT = ['clipboard-read', 'clipboard-write'];

async function mitSpeicher(page, v2, takt) {
  await page.goto('/index.html');
  await page.evaluate(([a, b]) => { localStorage.clear(); if (a) localStorage.setItem('nuss-v2', JSON.stringify(a)); if (b) localStorage.setItem('nuss-werkstatt-takt', JSON.stringify(b)); }, [v2, takt]);
  await page.reload();
}
const zuInfo = page => page.locator('#nav button[data-v="info"]').click();
const speicher = (page, k) => page.evaluate(k2 => localStorage.getItem(k2), k);
async function schrankeLoesen(page) {
  await page.locator('#spauf').click();
  if (!await page.locator('#spform').count()) { await expect(page.locator('#spmit')).toBeVisible(); return; } // die Schranke ist in dieser Sitzung schon offen
  const l = await page.locator('#spform label').allTextContents();
  const antw = l.map(t => { const m = /(\d+) × (\d+) ([+−]) (\d+)/.exec(t); return String(m[3] === '+' ? m[1] * m[2] + +m[4] : m[1] * m[2] - m[4]); });
  for (let i = 0; i < 3; i++) await page.locator('#spa' + i).fill(antw[i]);
  await page.locator('#spform [type=submit]').click();
  await expect(page.locator('#spmit')).toBeVisible();
}
const fehlerSammeln = page => { const f = []; page.on('pageerror', e => f.push(e.message)); page.on('console', m => { if (m.type() === 'error') f.push(m.text()); }); return f; };
async function neuerKontext(browser, baseURL, opt = {}) {
  const ctx = await browser.newContext({ baseURL, permissions: ERLAUBT, reducedMotion: 'reduce', viewport: { width: 1000, height: 700 }, ...opt });
  return { ctx, page: await ctx.newPage() };
}
async function codeHolen(page) {
  await page.locator('#spkop').click();
  await expect(page.locator('#spmsg')).toContainText('Kopiert. Öffne jetzt das Spiel dort');
  return page.evaluate(() => navigator.clipboard.readText());
}

test.describe('Spielstand mitnehmen und einfügen', () => {
  test.use({ permissions: ERLAUBT });
  test('Schranke: falsche Antwort lässt nicht durch (neue Aufgaben), richtige öffnet, bleibt für die Sitzung offen; mit der Tastatur bedienbar', async ({ page }) => {
    const fehler = fehlerSammeln(page);
    await mitSpeicher(page, P_AKT2, TAKT);
    await zuInfo(page);
    await expect(page.locator('#spst')).toContainText('Spielstand mitnehmen (für Erwachsene)');
    await page.locator('#spauf').focus(); await page.keyboard.press('Enter');
    await expect(page.locator('#spform label')).toHaveCount(3);
    const vorher = await page.locator('#spform label').allTextContents();
    await page.locator('#spa0').fill('1'); await page.locator('#spa1').fill('2'); await page.locator('#spa2').fill('3');
    await page.locator('#spa2').press('Enter');
    await expect(page.locator('#spfehl')).toContainText('Das stimmt nicht ganz');
    await expect(page.locator('#spmit')).toHaveCount(0);
    expect(await page.locator('#spform label').allTextContents()).not.toEqual(vorher);
    expect(await page.evaluate(() => document.activeElement.id)).toBe('spa0');
    // richtig, nur mit der Tastatur: Tab von Feld zu Feld, Enter im letzten
    const l = await page.locator('#spform label').allTextContents();
    const antw = l.map(t => { const m = /(\d+) × (\d+) ([+−]) (\d+)/.exec(t); return String(m[3] === '+' ? m[1] * m[2] + +m[4] : m[1] * m[2] - m[4]); });
    await page.keyboard.type(antw[0]); await page.keyboard.press('Tab'); await page.keyboard.type(antw[1]); await page.keyboard.press('Tab'); await page.keyboard.type(antw[2]); await page.keyboard.press('Enter');
    await expect(page.locator('#spmit')).toBeVisible();
    await page.locator('#spzu').click();
    await page.locator('#spauf').click();
    await expect(page.locator('#spmit')).toBeVisible(); // offen für die Sitzung: keine zweite Schranke
    expect(fehler).toEqual([]);
  });

  test('Mitnehmen im einen, Einfügen in einem zweiten, frischen Kontext: derselbe Stand, richtiger Raum, gleiche Melodien, Kennzeichnung; Einmessen bleibt Sache des Geräts', async ({ page, browser, baseURL }) => {
    const fehler = fehlerSammeln(page);
    await mitSpeicher(page, P_AKT2, TAKT);
    await zuInfo(page); await schrankeLoesen(page);
    await expect(page.locator('#spmit')).toContainText('Akt 2');
    await expect(page.locator('#spmit')).toContainText('Junge');
    await expect(page.locator('#spmit')).toContainText('4 von 8');
    const code = await codeHolen(page);
    expect(code.startsWith('NUSS1.')).toBe(true);
    const melodien1 = await page.evaluate(() => { const z = weltZustand(); return JSON.stringify(WELT.notizbuch(z, KATALOG, RAEUME).melodien); });
    const a = await neuerKontext(browser, baseURL);
    const fehlerB = fehlerSammeln(a.page);
    await mitSpeicher(a.page, { st: 0, done: {}, open: false, mute: true, auto: false, slow: false }, { versatz: 55 }); // die App hat ihr eigenes Einmessen
    await zuInfo(a.page); await schrankeLoesen(a.page);
    await a.page.locator('#spin').fill(code);
    await a.page.locator('#sppruef').click();
    await expect(a.page.locator('#spvor')).toContainText('Das steckt im Code');
    await expect(a.page.locator('#spvor')).toContainText('Junge');
    await a.page.locator('#spja').click();
    await expect(a.page.getByText('Übernommen. Viel Spaß beim Weiterspielen!')).toBeVisible();
    const gespeichert = JSON.parse(await speicher(a.page, 'nuss-v2'));
    expect(gespeichert.welt).toEqual(WELT);
    expect(gespeichert.st).toBe(3);
    expect(gespeichert.uebernommen).toHaveLength(1);
    const takt = JSON.parse(await speicher(a.page, 'nuss-werkstatt-takt'));
    expect(takt.versatz).toBe(55);
    expect(takt.tempoWahl).toEqual({ triangel: 'ruhig' });
    expect(takt.best).toEqual(TAKT.best);
    await a.page.locator('#spstart').click();
    await a.page.locator('#weltgo').click();
    await a.page.locator('#sc').waitFor();
    expect(await a.page.evaluate(() => W.z.raum)).toBe('buehnenbau');
    expect(await a.page.evaluate(() => JSON.stringify(WELT.notizbuch(W.z, KATALOG, RAEUME).melodien))).toBe(melodien1);
    await a.page.locator('#nbbtn').click();
    await expect(a.page.locator('.ov2.notizbuch')).toBeVisible();
    await a.page.keyboard.press('Escape');
    // Kennzeichnung unter Info
    await a.page.locator('#sbk').click();
    await zuInfo(a.page);
    await expect(a.page.locator('#spue')).toContainText('Spielstand übernommen am ' + new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }));
    // erneut mitnehmen: die Kennzeichnung wandert mit, und die Übernahme in einem dritten Kontext ergänzt sie
    await schrankeLoesen(a.page);
    const code2 = await codeHolen(a.page);
    const b = await neuerKontext(browser, baseURL);
    await mitSpeicher(b.page, null, null);
    await zuInfo(b.page); await schrankeLoesen(b.page);
    await b.page.locator('#spin').fill(code2); await b.page.locator('#sppruef').click();
    await expect(b.page.locator('#spvor')).toContainText('Auf diesem Gerät gibt es noch keinen Spielstand');
    await b.page.locator('#spja').click();
    const g2 = JSON.parse(await speicher(b.page, 'nuss-v2'));
    expect(g2.uebernommen).toHaveLength(2);
    expect(JSON.parse(await speicher(b.page, 'nuss-werkstatt-takt')).versatz).toBeUndefined();
    await a.ctx.close(); await b.ctx.close();
    expect(fehler).toEqual([]); expect(fehlerB).toEqual([]);
  });

  test('Schlussbild nach dem Abspann trägt die Zeile „Spielstand übernommen am …“, nur wenn übernommen', async ({ page }) => {
    const fehler = fehlerSammeln(page);
    for (const ue of [['18.12.2026'], undefined]) {
      await mitSpeicher(page, { ...P_AKT2, uebernommen: ue }, null);
      await page.locator('#weltgo').click();
      await page.locator('#sc').waitFor();
      await page.evaluate(() => { aktEnde(4, () => {}, { schluss: true }); });
      await expect(page.locator('.ov2.aktende.schluss')).toBeVisible();
      if (ue) await expect(page.locator('.ov2.aktende .spueb')).toHaveText('Spielstand übernommen am 18.12.2026');
      else await expect(page.locator('.ov2.aktende .spueb')).toHaveCount(0);
    }
    expect(fehler).toEqual([]);
  });

  test('beschädigter und fremder Code: freundliche Meldung, der vorhandene Stand bleibt unberührt', async ({ page }) => {
    await mitSpeicher(page, P_AKT2, TAKT);
    await zuInfo(page); await schrankeLoesen(page);
    const code = await codeHolen(page);
    const v2 = await speicher(page, 'nuss-v2'), tk = await speicher(page, 'nuss-werkstatt-takt');
    const kaputt = code.slice(0, 20) + (code[20] === 'A' ? 'B' : 'A') + code.slice(21);
    for (const [text, erwartet] of [[kaputt, 'nicht ganz heil'], [code.slice(0, -10), 'nicht ganz heil'], ['Hallo Welt', 'nicht nach einem Code dieses Spiels'], ['NUSS2.' + code.slice(6), 'neueren Version'], ['', 'noch kein Code']]) {
      await page.locator('#spin').fill(text);
      await page.locator('#sppruef').click();
      await expect(page.locator('#spvor [role=alert]')).toContainText(erwartet);
      await expect(page.locator('#spja')).toHaveCount(0);
    }
    expect(await speicher(page, 'nuss-v2')).toBe(v2);
    expect(await speicher(page, 'nuss-werkstatt-takt')).toBe(tk);
  });

  test('Rückfrage: „ersetzt den Spielstand“, Abbrechen lässt alles; „Vorher den jetzigen Stand kopieren“ legt den jetzigen Stand in die Zwischenablage', async ({ page, browser, baseURL }) => {
    const a = await neuerKontext(browser, baseURL);
    await mitSpeicher(a.page, P_AKT2, TAKT);
    await zuInfo(a.page); await schrankeLoesen(a.page);
    const fremd = await codeHolen(a.page);
    await a.ctx.close();
    const eigen = { ...P_AKT2, st: 9, welt: { ...WELT, spieler: 'maedchen', blaetter: ['b1'] } };
    await mitSpeicher(page, eigen, null);
    await zuInfo(page); await schrankeLoesen(page);
    await page.locator('#spin').fill(fremd); await page.locator('#sppruef').click();
    await expect(page.locator('#spvor')).toContainText('Das ersetzt den Spielstand auf diesem Gerät');
    await page.locator('#spvorher').click();
    await expect(page.locator('#spmsg2')).toContainText('Kopiert');
    const gesichert = await page.evaluate(() => navigator.clipboard.readText());
    await page.locator('#spnein').click();
    expect(JSON.parse(await speicher(page, 'nuss-v2')).st).toBe(9);
    await expect(page.locator('#spvor')).toBeEmpty();
    // der gesicherte Code bringt den eigenen Stand zurück
    await page.locator('#spin').fill(gesichert); await page.locator('#sppruef').click();
    await expect(page.locator('#spvor')).toContainText('1 von 8');
    await page.locator('#spnein').click();
    await page.locator('#spin').fill(fremd); await page.locator('#sppruef').click();
    await page.locator('#spja').click();
    expect(JSON.parse(await speicher(page, 'nuss-v2')).st).toBe(3);
  });

  test('Zwischenablage-Knopf liest ein; ohne Zwischenablage steht der Code markiert im Feld und das Einfügen geht über das Feld', async ({ page, browser, baseURL }) => {
    await mitSpeicher(page, P_AKT2, TAKT);
    await zuInfo(page); await schrankeLoesen(page);
    const code = await codeHolen(page);
    await page.locator('#spin').fill('');
    await page.locator('#spzwi').click();
    await expect(page.locator('#spvor')).toContainText('Das steckt im Code');
    // ohne Zwischenablage (zum Beispiel kein sicherer Kontext): beide Wege über das Textfeld
    const o = await neuerKontext(browser, baseURL, { permissions: [] });
    await o.ctx.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }); });
    await mitSpeicher(o.page, P_AKT2, TAKT);
    await zuInfo(o.page); await schrankeLoesen(o.page);
    await expect(o.page.locator('#spzwi')).toHaveCount(0);
    await o.page.locator('#spkop').click();
    await expect(o.page.locator('#spcode')).toBeVisible();
    await expect(o.page.locator('#spmsg')).toContainText('im Menü des Geräts „Kopieren“');
    const markiert = await o.page.evaluate(() => { const t = document.getElementById('spcode'); return { gleich: t.value.slice(t.selectionStart, t.selectionEnd) === t.value, fokus: document.activeElement === t, anfang: t.value.slice(0, 6) }; });
    expect(markiert).toEqual({ gleich: true, fokus: true, anfang: 'NUSS1.' });
    await o.page.locator('#spin').fill(code); await o.page.locator('#sppruef').click();
    await expect(o.page.locator('#spvor')).toContainText('Das steckt im Code');
    await o.ctx.close();
    // Zwischenablage verweigert (Schreiben und Lesen schlagen fehl)
    const v = await neuerKontext(browser, baseURL, { permissions: [] });
    await v.ctx.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('verweigert')), readText: () => Promise.reject(new Error('verweigert')) }, configurable: true }); });
    await mitSpeicher(v.page, P_AKT2, TAKT);
    await zuInfo(v.page); await schrankeLoesen(v.page);
    await v.page.locator('#spkop').click();
    await expect(v.page.locator('#spcode')).toBeVisible();
    await v.page.locator('#spzwi').click();
    await expect(v.page.locator('#spvor')).toContainText('Der Browser lässt das Einfügen nicht zu');
    await v.ctx.close();
  });

  test('Speicher voll beim Übernehmen: Meldung, der alte Stand ist wiederhergestellt', async ({ page, browser, baseURL }) => {
    const a = await neuerKontext(browser, baseURL);
    await mitSpeicher(a.page, P_AKT2, TAKT);
    await zuInfo(a.page); await schrankeLoesen(a.page);
    const fremd = await codeHolen(a.page);
    await a.ctx.close();
    const eigen = { ...P_AKT2, st: 9 }, eigenTakt = { versatz: 7 };
    await mitSpeicher(page, eigen, eigenTakt);
    await zuInfo(page); await schrankeLoesen(page);
    await page.locator('#spin').fill(fremd); await page.locator('#sppruef').click();
    await page.evaluate(() => { const alt = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'nuss-werkstatt-takt' && v.includes('tempoWahl')) throw new Error('voll'); return alt.call(this, k, v); }; });
    await page.locator('#spja').click();
    await expect(page.locator('#spvor [role=alert]')).toContainText('Das Speichern hat nicht geklappt');
    expect(JSON.parse(await speicher(page, 'nuss-v2')).st).toBe(9);
    expect(JSON.parse(await speicher(page, 'nuss-werkstatt-takt'))).toEqual(eigenTakt);
  });

  test('Karte in der leeren App: nur im Standalone-Modus ohne Spielstand, wegklickbar, einmal; „Zu Info“ führt zur Funktion', async ({ browser, baseURL }) => {
    const standalone = () => { const alt = window.matchMedia.bind(window); window.matchMedia = q => /display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : alt(q); };
    const s = await neuerKontext(browser, baseURL); await s.ctx.addInitScript(standalone);
    const fehler = fehlerSammeln(s.page);
    await mitSpeicher(s.page, null, null);
    await expect(s.page.locator('#sphinweis b')).toHaveText('Schon im Browser gespielt?');
    await expect(s.page.locator('#sphinweis .note')).toHaveText('Ein Erwachsener kann den Spielstand unter Info herüberholen.');
    await s.page.locator('#spinfo').click();
    await expect(s.page.locator('#spst')).toBeVisible();
    await s.page.locator('#nav button[data-v="map"]').click();
    await s.page.locator('#spweg').click();
    await expect(s.page.locator('#sphinweis')).toHaveCount(0);
    await s.page.reload();
    await expect(s.page.locator('#sphinweis')).toHaveCount(0); // einmal
    await s.ctx.close();
    // Standalone, aber mit Spielstand: keine Karte
    const m = await neuerKontext(browser, baseURL); await m.ctx.addInitScript(standalone);
    await mitSpeicher(m.page, P_AKT2, null);
    await expect(m.page.locator('#weltgo')).toBeVisible();
    await expect(m.page.locator('#sphinweis')).toHaveCount(0);
    await m.ctx.close();
    // im Browser (nicht Standalone), ohne Spielstand: keine Karte, und in der Spielwelt nirgends ein Hinweis
    const b = await neuerKontext(browser, baseURL);
    await mitSpeicher(b.page, null, null);
    await expect(b.page.locator('#weltgo')).toBeVisible();
    await expect(b.page.locator('#sphinweis')).toHaveCount(0);
    await b.page.locator('#weltgo').click();
    await b.page.locator('[data-sp="maedchen"]').click();
    await b.page.locator('#sc').waitFor();
    expect(await b.page.locator('body').innerText()).not.toMatch(/Spielstand/);
    await b.ctx.close();
    expect(fehler).toEqual([]);
  });

  for (const [name, w, h] of [['hochkant', 390, 844], ['quer', 844, 390]]) {
    test(`Telefon ${name}: kein Überlauf, Knöpfe mindestens 44 px, keine Konsolenfehler`, async ({ browser, baseURL }) => {
      const t = await neuerKontext(browser, baseURL, { viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
      await t.ctx.addInitScript(() => { window.matchMedia = (alt => q => /display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : alt(q))(window.matchMedia.bind(window)); });
      const fehler = fehlerSammeln(t.page);
      const pruefe = async was => {
        const r = await t.page.evaluate(() => ({ ueber: document.documentElement.scrollWidth - document.documentElement.clientWidth, klein: [...document.querySelectorAll('#app .spst .btn, #spst .btn, #sphinweis .btn, #app .spst input, #app .spst textarea:not([hidden])')].filter(e => e.offsetParent).map(e => ({ id: e.id, h: Math.round(e.getBoundingClientRect().height) })).filter(x => x.h < 44) }));
        expect(r.ueber, was + ' Überlauf').toBeLessThanOrEqual(0);
        expect(r.klein, was + ' zu kleine Knöpfe').toEqual([]);
      };
      const a = await neuerKontext(browser, baseURL); await mitSpeicher(a.page, P_AKT2, TAKT); await zuInfo(a.page); await schrankeLoesen(a.page);
      const code = await codeHolen(a.page); await a.ctx.close();
      await mitSpeicher(t.page, null, null);
      await pruefe('Start mit Hinweis');
      await t.page.locator('#spinfo').click();
      await pruefe('Info'); await t.page.locator('#spauf').scrollIntoViewIfNeeded();
      await t.page.locator('#spauf').click(); await pruefe('Schranke');
      const l = await t.page.locator('#spform label').allTextContents();
      const antw = l.map(x => { const m = /(\d+) × (\d+) ([+−]) (\d+)/.exec(x); return String(m[3] === '+' ? m[1] * m[2] + +m[4] : m[1] * m[2] - m[4]); });
      for (let i = 0; i < 3; i++) await t.page.locator('#spa' + i).fill(antw[i]);
      await t.page.locator('#spform [type=submit]').click();
      await expect(t.page.locator('#spein')).toBeVisible(); await pruefe('Seite ohne Stand');
      await t.page.locator('#spin').fill(code); await t.page.locator('#sppruef').click();
      await expect(t.page.locator('#spja')).toBeVisible(); await pruefe('Vorschau und Rückfrage');
      await t.page.locator('#spin').fill(code.slice(0, 30)); await t.page.locator('#sppruef').click();
      await expect(t.page.locator('#spvor [role=alert]')).toBeVisible(); await pruefe('Fehler');
      await t.page.locator('#spin').fill(code); await t.page.locator('#sppruef').click(); await t.page.locator('#spja').click();
      await expect(t.page.locator('#spstart')).toBeVisible(); await pruefe('Bestätigung');
      await t.page.locator('#spstart').click(); await t.page.locator('#nav button[data-v="info"]').click(); await t.page.locator('#spauf').click();
      await expect(t.page.locator('#spkop')).toBeVisible(); await pruefe('Mitnehmen mit Stand');
      await t.ctx.close();
      expect(fehler).toEqual([]);
    });
  }
});
