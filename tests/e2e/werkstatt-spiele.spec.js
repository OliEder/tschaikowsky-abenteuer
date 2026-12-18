/* Werkstatt-Seite „Spielesammlung“ (werkstatt/spiele/): die Liste, der Start jeder Art von Aufgabe im echten Spiel, die Celesta ganz durchgespielt,
   Merken, Noch einmal und Nächste, und: der echte Spielstand (nuss-v2) bleibt unberührt. Nur diese Datei laufen lassen:
   npx playwright test tests/e2e/werkstatt-spiele.spec.js */
const { test, expect } = require('@playwright/test');
const { ordneKarten, fehlerSammeln } = require('./hilfen/basis');
const S = require('../../werkstatt/spiele/liste.js');
const D = require('../../raeume.js');
const Takt = require('../../ansicht/notenspiel/rein.js');
const LISTE = S.aufgaben({ ...D, Takt });
const SEITE = '/werkstatt/spiele/';
const FOTOS = process.env.FOTOS || '';
const foto = async (page, name) => { if (FOTOS) await page.screenshot({ path: `${FOTOS}/${name}.png` }); };

/* ohne Ton, wie die Browser-Tests des Spiels (die Seite merkt sich die Wahl in ihrem eigenen Speicher) */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { if (!localStorage.getItem('nuss-spielesammlung')) localStorage.setItem('nuss-spielesammlung', JSON.stringify({ gesehen: {}, ton: false })); } catch (e) {} });
});
const spielRahmen = async page => (await page.locator('#spiel').elementHandle()).contentFrame();
/* ein Objekt, das sich für die Hilfen der Tests wie eine Seite verhält, aber im Rahmen des Spiels sucht */
const imRahmen = (page) => ({ locator: s => page.frameLocator('#spiel').locator(s), keyboard: page.keyboard, waitForTimeout: ms => page.waitForTimeout(ms) });
const starten = async (page, id) => {
  await page.goto('about:blank'); // frischer Start der Seite (ein bloßer Wechsel der Adresse hinter dem Doppelkreuz lädt nicht neu)
  await page.goto(SEITE + '#' + id);
  await expect(page.locator('#spieleransicht')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('#laden')).toBeHidden({ timeout: 30000 });
  return spielRahmen(page);
};

test.describe('Werkstatt: Spielesammlung', () => {
  test('die Liste nennt mindestens so viele Aufgaben wie die Daten Rätsel haben, warnt oben und hat ein Suchfeld', async ({ page }) => {
    const fehler = fehlerSammeln(page);
    await page.goto(SEITE);
    await expect(page.locator('.warnung')).toContainText('Achtung, verrät Lösungen');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');
    await page.locator('.aufg').first().waitFor();
    const raetsel = Object.values(D.RAEUME).reduce((n, r) => n + r.orte.filter(o => o.art === 'raetsel').length, 0);
    expect(await page.locator('.aufg').count()).toBeGreaterThanOrEqual(raetsel);
    expect(await page.locator('.aufg').count()).toBe(LISTE.length);
    await expect(page.locator('#zahlen')).toContainText(`${LISTE.length} Aufgaben`);
    // jede Art mit Vorkommen hat einen Filterknopf mit der Zahl
    for (const a of S.zaehle(LISTE).filter(x => x.n > 0)) await expect(page.locator(`[data-art="${a.id}"]`)).toContainText(String(a.n));
    // nicht startbare Aufgaben nennen den Grund
    await expect(page.locator('.aufg.nein .grund').first()).toContainText('Nicht direkt startbar');
    // Gliederung nach Akt und Raum
    await expect(page.locator('h2')).toContainText(['Akt 1: Ankunft und Auftrag', 'Akt 2', 'Akt 3', 'Akt 4']);
    await foto(page, 'liste-' + (page.viewportSize().width));
    expect(fehler).toEqual([]);
  });

  test('Suche nach Text und Art, Filter nach Art, Tastatur: Enter auf „Starten“ öffnet die Aufgabe', async ({ page }) => {
    await page.goto(SEITE);
    await page.locator('.aufg').first().waitFor();
    await page.locator('#suche').fill('Celesta');
    await expect(page.locator('.aufg[data-id="probebuehne.reparatur"]')).toBeVisible();
    expect(await page.locator('.aufg').count()).toBeLessThan(15);
    await page.locator('#suche').fill('hörfrage');
    expect(await page.locator('.aufg').count()).toBe(LISTE.filter(a => a.art === 'hoerfrage').length);
    await page.locator('#suche').fill('xyzzy');
    await expect(page.locator('#nichts')).toBeVisible();
    await page.locator('#suche').fill('');
    await page.locator('[data-art="zuordnen"]').click();
    expect(await page.locator('.aufg').count()).toBe(LISTE.filter(a => a.art === 'zuordnen').length);
    await page.locator('[data-art="zuordnen"]').click();
    expect(await page.locator('.aufg').count()).toBe(LISTE.length);
    // Tastatur
    await page.locator('#suche').fill('Zahlenschloss');
    await page.locator('.aufg .start').first().focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#spieleransicht')).toBeVisible();
    await expect(page.locator('#titel')).toContainText('Zahlenschloss');
  });

  test('die Celesta lässt sich ganz durchspielen: starten, Plättchen ordnen, repariert', async ({ page }) => {
    const fehler = fehlerSammeln(page);
    const frame = await starten(page, 'probebuehne.reparatur');
    await foto(page, 'celesta-1-anfang');
    // das Plättchen lag in der Hand und ist beim Öffnen eingesetzt (abgelegt), die Celesta noch nicht repariert
    expect(await frame.evaluate(() => [W.z.raum, W.z.hand, !!W.z.flaggen['abgelegt:probebuehne.reparatur'], !!W.z.flaggen.celesta_kaputt, !!W.z.flaggen.celesta_repariert])).toEqual(['probebuehne', null, true, true, false]);
    const reihe = imRahmen(page);
    await expect(reihe.locator('.ov2.reihe')).toBeVisible();
    const q = D.RAEUME.probebuehne.orte.find(o => o.id === 'reparatur').raetsel;
    // ein Zug von Hand, dann richtig ordnen
    await reihe.locator('.ov2.reihe .karte').first().focus();
    await page.keyboard.press('ArrowRight');
    await foto(page, 'celesta-2-mittendrin');
    await ordneKarten(reihe, { raetsel: q });
    await expect(page.locator('#status')).toHaveText('erledigt', { timeout: 10000 });
    expect(await frame.evaluate(() => [!!W.z.flaggen.celesta_repariert, !!W.z.erledigt['probebuehne.reparatur']])).toEqual([true, true]);
    await foto(page, 'celesta-3-geloest');
    expect(fehler).toEqual([]);
  });

  test('je Art startet mindestens eine Aufgabe, ohne Fehler in der Konsole, und das Spiel zeigt sie', async ({ page }) => {
    test.setTimeout(240000);
    const fehler = fehlerSammeln(page);
    const arten = S.zaehle(LISTE).filter(a => a.startbar > 0);
    expect(arten.length).toBeGreaterThanOrEqual(13);
    for (const art of arten) {
      const a = LISTE.find(x => x.art === art.id && x.startbar);
      const frame = await starten(page, a.id);
      // das Spiel zeigt etwas: das Spiel ist beschäftigt (Antippen läuft) oder ein Fenster ist offen
      await expect.poll(() => frame.evaluate(() => !!(W && (W.busy || document.querySelector('.ov2')))), { message: art.id + ' / ' + a.id }).toBe(true);
      await foto(page, 'art-' + art.id);
      await page.goto('about:blank');
    }
    expect(fehler).toEqual([]);
  });

  test('der echte Spielstand bleibt unberührt: nuss-v2 und das Notenspiel-Merkbuch ändern sich nicht, die Sammlung schreibt nur in ihren eigenen Schlüssel', async ({ page }) => {
    await page.goto(SEITE);
    const echt = JSON.stringify({ auto: false, mute: true, welt: { raum: 'markt', pos: [60, 88], tasche: ['karte'], flaggen: { echt: true }, erledigt: {}, blaetter: [], stufe: {} } });
    await page.evaluate(e => { localStorage.setItem('nuss-v2', e); localStorage.setItem('nuss-werkstatt-takt', '{"echt":1}'); localStorage.removeItem('nuss-spielesammlung'); }, echt);
    for (const id of ['probebuehne.reparatur', 'notenspiel.floete.2', 'blatt.b1', 'aktende.1']) {
      const frame = await starten(page, id);
      // im Rahmen steht der Stand der Aufgabe, nicht der echte
      expect(await frame.evaluate(() => JSON.parse(localStorage.getItem('nuss-v2')).welt.flaggen.echt)).toBeUndefined();
      // das Spiel schreibt dort auch (speichert), ohne dass es den echten Speicher erreicht
      await frame.evaluate(() => { P.markiert = true; save(); });
      expect(await frame.evaluate(() => JSON.parse(localStorage.getItem('nuss-v2')).markiert)).toBe(true);
    }
    expect(await page.evaluate(() => [localStorage.getItem('nuss-v2'), localStorage.getItem('nuss-werkstatt-takt'), Object.keys(localStorage).sort()])).toEqual([echt, '{"echt":1}', ['nuss-spielesammlung', 'nuss-v2', 'nuss-werkstatt-takt']]);
    // auch nach der Rückkehr in die Liste
    await page.locator('#zurListe').click();
    await expect(page.locator('#listenansicht')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('nuss-v2'))).toBe(echt);
  });

  test('Noch einmal, Nächste, zurück zur Liste; die Liste merkt sich, was man angesehen hat (nur für die Sammlung)', async ({ page }) => {
    await starten(page, 'buero.schublade');
    await expect(page.locator('#titel')).toContainText('Zahlenschloss');
    // Noch einmal: das Spiel beginnt von vorn (neuer Rahmen, wieder nicht gelöst)
    await page.locator('#nochmal').click();
    await expect(page.locator('#laden')).toBeVisible();
    await expect(page.locator('#laden')).toBeHidden({ timeout: 30000 });
    const frame = await spielRahmen(page);
    await expect.poll(() => frame.evaluate(() => W.busy)).toBe(true);
    // Nächste: die nächste startbare Aufgabe der Liste
    const i = LISTE.findIndex(a => a.id === 'buero.schublade'), naechste = LISTE.slice(i + 1).find(a => a.startbar);
    await page.locator('#naechste').click();
    await expect(page.locator('#titel')).toHaveText(naechste.name);
    expect(await page.evaluate(() => location.hash)).toBe('#' + naechste.id);
    // zurück zur Liste: beide sind als angesehen markiert, die Liste zeigt wieder alles
    await page.locator('#zurListe').click();
    await expect(page.locator('#listenansicht')).toBeVisible();
    await expect(page.locator('#spieleransicht')).toBeHidden();
    await expect(page.locator('.aufg[data-id="buero.schublade"] .haken-gesehen')).toBeVisible();
    await expect(page.locator(`.aufg[data-id="${naechste.id}"] .haken-gesehen`)).toBeVisible();
    // nach dem Neuladen noch gemerkt; „Nur noch nicht angesehene“ blendet sie aus; „Gesehenes vergessen“ löscht es
    await page.reload();
    await expect(page.locator('.aufg[data-id="buero.schublade"] .haken-gesehen')).toBeVisible();
    await page.locator('#nurneu').check();
    await expect(page.locator('.aufg[data-id="buero.schublade"]')).toHaveCount(0);
    await page.locator('#nurneu').uncheck();
    await page.locator('#vergessen').click();
    await expect(page.locator('.haken-gesehen')).toHaveCount(0);
  });

  test('Telefon quer: Liste und Aufgabe sind bedienbar (Knöpfe mindestens 44 Punkt hoch, kein seitliches Scrollen)', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto(SEITE);
    await page.locator('.aufg').first().waitFor();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const klein = await page.evaluate(() => [...document.querySelectorAll('#listenansicht button, #listenansicht label.haken, #listenansicht .knopf')].filter(b => b.getBoundingClientRect().height && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 20)));
    expect(klein).toEqual([]);
    await starten(page, 'probebuehne.reparatur');
    const b = await page.locator('#spiel').boundingBox();
    expect(b.width).toBeGreaterThanOrEqual(840);
    expect(b.height).toBeGreaterThan(300);
    for (const id of ['zurListe', 'nochmal', 'naechste']) expect((await page.locator('#' + id).boundingBox()).height).toBeGreaterThanOrEqual(35);
    await foto(page, 'telefon-quer-aufgabe');
  });
});
