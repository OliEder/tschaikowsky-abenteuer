/* Steuerung mit der Tastatur */
const { test, expect } = require('@playwright/test');
const { ANFANG, gespeichert, karte, klickSchutzVorbei, marktStand, mitStand, mitTon, notiz, ohneFehler, ort, spricht, stand, talk } = require('./hilfen/basis');

test.describe('Orte: Tastatur und Beschriftung', () => {
  test('alle Tippstellen sind Schaltflächen mit Beschriftung, die Drehorgel lässt sich mit Enter spielen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitTon(page, marktStand(), true);
    const orte = page.locator('#spl [data-id]');
    const n = await orte.count();
    expect(n).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < n; i++) {
      await expect(orte.nth(i)).toHaveAttribute('role', 'button');
      const verborgen = await orte.nth(i).evaluate(g => WELT.versteckt(WELT.ort(RAEUME, W.z.raum, g.dataset.id)) && !g.classList.contains('gefunden'));
      await expect(orte.nth(i)).toHaveAttribute('tabindex', verborgen ? '-1' : '0'); // B8: Verstecke nicht in der Tab-Folge
      expect((await orte.nth(i).getAttribute('aria-label')).length).toBeGreaterThan(2);
    }
    await ort(page, 'drehorgel').focus();
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    await spricht(page);
    await expect(notiz(page)).toContainText(await page.evaluate(() => KATALOG.melodien.marsch.fundort)); // seit K20 mit dem Namen, den die Drehorgel nennt
    // nach der Antwort liegt der Fokus wieder auf einem Ort
    expect(await page.evaluate(() => !!document.activeElement.closest('#spl [data-id]'))).toBe(true);
    expect(fehler).toEqual([]);
  });
});

test.describe('Steuerung mit der Tastatur (A21)', () => {
  async function im(page, raum, pos, zusatz = {}) {
    await page.goto('/index.html');
    const p0 = pos || await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await mitStand(page, stand({ raum, pos: p0, tasche: ['karte'], ...zusatz, flaggen: { ...ANFANG, zehn_uhr: true, ...(zusatz.flaggen || {}) } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
  }
  const x = page => page.evaluate(() => W.z.pos[0]);
  const halte = async (page, taste, ms) => { await page.keyboard.down(taste); await page.waitForTimeout(ms); await page.keyboard.up(taste); };

  test('Pfeile und A/D laufen den Weg entlang (halten läuft weiter, loslassen hält an), der nächste Ort leuchtet, die Seite rollt nicht', async ({ page }) => {
    await im(page, 'markt');
    // ob die Taste der Seite entzogen wird (sonst rollte sie in einem längeren Dokument): am Fenster nachsehen, nach der Ansicht
    await page.evaluate(() => { window.__verhindert = []; window.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') window.__verhindert.push(e.defaultPrevented); }); });
    const x0 = await x(page);
    await halte(page, 'ArrowRight', 500);
    const x1 = await x(page);
    expect(x1).toBeGreaterThan(x0 + 3);
    await page.waitForTimeout(200);
    expect(await x(page), 'losgelassen hält an').toBeCloseTo(x1, 3);
    await halte(page, 'a', 300);
    expect(await x(page)).toBeLessThan(x1);
    expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
    expect(await page.evaluate(() => window.__verhindert.length && window.__verhindert.every(Boolean))).toBe(true);
    const nah = await page.evaluate(() => { const g = document.querySelector('#spl .nah'); return g && g.dataset.id; });
    expect(nah, 'ein Ort leuchtet').toBeTruthy();
    // der leuchtende Ort ist laut Daten in Reichweite
    expect(await page.evaluate(i => Math.abs(WELT.ort(RAEUME, W.z.raum, i).x - W.z.pos[0]) <= 18 * raumMass(), nah)).toBe(true);
    const xe = await x(page);
    await expect.poll(async () => (await gespeichert(page)).pos[0]).toBeCloseTo(xe, 3); // nach dem Anhalten gespeichert
  });

  test('E, Eingabe, Leertaste, Pfeil hoch und W benutzen den leuchtenden Ort', async ({ page }) => {
    for (const taste of ['e', 'Enter', ' ', 'ArrowUp', 'w']) {
      await im(page, 'buero');
      await halte(page, 'ArrowRight', 150);
      const nah = await page.evaluate(() => { const g = document.querySelector('#spl .nah'); return g && g.dataset.id; });
      expect(nah, taste).toBeTruthy();
      // steht das Kind genau auf einem Versteck, findet es das (B8); sonst der leuchtende Ort
      const soll = await page.evaluate(n => { const v = RAEUME[W.z.raum].orte.find(o => WELT.versteckt(o) && WELT.sichtbar(W.z, o) && Math.abs(o.x - W.z.pos[0]) <= VERSTECK_NAH * raumMass()); return v ? v.id : n; }, nah);
      await page.keyboard.press(taste);
      await expect.poll(() => page.evaluate(() => W.zuletzt), { timeout: 5000 }).toBe(soll);
    }
  });

  test('N Notizbuch, T Tasche, H und P Pip, M Stadtplan nur draußen; im Fenster gelten dessen Tasten (Pfeile blättern, das Kind läuft nicht)', async ({ page }) => {
    await im(page, 'markt');
    await page.keyboard.press('n'); await expect(page.locator('.ov2.notizbuch')).toBeVisible();
    const x0 = await x(page);
    await halte(page, 'ArrowRight', 300);
    expect(await x(page)).toBe(x0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('t'); await expect(page.locator('.ov2.tasche')).toBeVisible();
    // in der offenen Tasche läuft das Kind nicht, und N öffnet nicht das Notizbuch darüber
    await halte(page, 'ArrowRight', 300);
    await page.keyboard.press('n');
    expect(await x(page)).toBe(x0);
    await expect(page.locator('.ov2.notizbuch')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('h'); await talk(page).waitFor(); await expect(page.locator('#heldpip.spricht')).toHaveCount(1); await spricht(page);
    await page.keyboard.press('m'); await expect(karte(page)).toBeVisible(); await page.keyboard.press('Escape');
    await im(page, 'buero');
    await page.keyboard.press('m'); await page.waitForTimeout(300);
    await expect(karte(page)).toHaveCount(0);
  });

  test('keine Übernahme: in einem Eingabefeld, mit Strg, und Eingabe auf einem Knopf gehört dem Knopf; im Gespräch nur dessen Tasten', async ({ page }) => {
    await im(page, 'buero', null, { tasche: ['karte', 'schluessel'] });
    await page.evaluate(() => { const i = document.createElement('input'); i.id = 'probe'; document.body.appendChild(i); i.focus(); });
    const x0 = await x(page);
    await halte(page, 'ArrowRight', 300);
    await page.keyboard.press('n');
    expect(await x(page)).toBe(x0);
    await expect(page.locator('.ov2.notizbuch')).toHaveCount(0);
    await page.evaluate(() => document.querySelector('#probe').remove());
    await page.keyboard.press('Control+n');
    await expect(page.locator('.ov2.notizbuch')).toHaveCount(0);
    // Eingabe auf dem Taschen-Knopf öffnet die Tasche, nicht den nächsten Ort
    await page.locator('#tasche').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.ov2.tasche')).toBeVisible();
    expect(await page.evaluate(() => W.zuletzt)).toBeNull();
    await page.keyboard.press('Escape');
    // im Gespräch laufen die Pfeile nicht
    const wer = await page.evaluate(() => RAEUME[W.z.raum].orte.find(o => o.art === 'ansehen' && WELT.sichtbar(W.z, o)).id);
    await ort(page, wer).click(); await talk(page).waitFor();
    const x1 = await x(page);
    await halte(page, 'ArrowLeft', 300);
    expect(await x(page)).toBe(x1);
  });

  test('beim Fensterwechsel (blur) hält das Kind an; Tastenwiederholung läuft gleichmäßig weiter', async ({ page }) => {
    await im(page, 'markt');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(200);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    const x1 = await x(page);
    await page.waitForTimeout(300);
    expect(await x(page)).toBeCloseTo(x1, 2);
    await page.keyboard.up('ArrowRight');
  });

  test('einmaliger Hinweis am Rechner; nicht wieder nach dem Neuladen; nicht auf Touch-Geräten', async ({ page, browser }) => {
    await page.goto('/index.html');
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: { spieler: 'maedchen', raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { kennt_tsch: true, hat_karte: true, pip_da: true, nb_da: true, blatt_geklaut: true, kennt_ballett: true, zehn_uhr: true }, erledigt: {}, blaetter: [], stufe: {} } })); });
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor();
    await expect(page.locator('#tasthinweis')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#tasthinweis')).toHaveCount(0);
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await page.waitForTimeout(900);
    await expect(page.locator('#tasthinweis')).toHaveCount(0);
    const touch = await (await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 750, height: 342 } })).newPage();
    await touch.goto(page.url().replace(/[^/]*$/, 'index.html'));
    await touch.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: { spieler: 'maedchen', raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { kennt_tsch: true, hat_karte: true, pip_da: true, nb_da: true, blatt_geklaut: true, kennt_ballett: true, zehn_uhr: true }, erledigt: {}, blaetter: [], stufe: {} } })); });
    await touch.reload(); await touch.locator('#weltgo').click();
    if (await touch.locator('#anyway').isVisible()) await touch.locator('#anyway').click();
    await touch.locator('#sc').waitFor(); await touch.waitForTimeout(900);
    await expect(touch.locator('#tasthinweis')).toHaveCount(0);
    await touch.context().close();
  });

  test('Geschenk des Drehorgelspielers (zeigt:tasche): der Taschen-Knopf leuchtet, die Flöte liegt danach in der Tasche', async ({ page }) => {
    await im(page, 'markt');
    const g = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) for (const [k, n] of Object.entries(o.knoten || {})) if (n.zeigt === 'tasche' && o.id === 'spieler') return { raum, ort: o.id, knoten: k }; });
    expect(g).toBeTruthy();
    await page.evaluate(([o, k]) => { W.busy = true; gespraech({ art: 'gespraech', ort: o, knoten: k }); }, [g.ort, g.knoten]);
    await expect(page.locator('#tasche.leuchtet')).toHaveCount(1);
    await page.waitForFunction(() => document.querySelector('#p .antw .opt') || document.querySelector('#nx'));
    while (await page.locator('#nx').count()) { await page.locator('#nx').click(); await page.waitForTimeout(40); }
    // Das Geschenk endet nicht mit der ersten Antwort: „Vielen Dank!“ führt zur Vorstellung („Ich heiße übrigens Grischa“), erst dort kann das Gespräch enden.
    await page.locator('#p .antw .opt', { hasText: 'Vielen Dank!' }).click();
    await expect(page.locator('#p')).toContainText('Grischa');
    expect(await page.evaluate(() => W.busy)).toBe(true);
    await page.waitForFunction(() => document.querySelector('#p .antw .opt') || document.querySelector('#nx'));
    while (await page.locator('#nx').count()) { await page.locator('#nx').click(); await page.waitForTimeout(40); }
    await page.locator('#p .antw .opt', { hasText: 'Freut mich, Grischa!' }).click();
    await expect.poll(() => page.evaluate(() => W.busy)).toBe(false);
  });
});

test('Tastenhinweis nennt alle Tasten zum Laufen und Benutzen (aus TASTEN) und M für den Stadtplan', async ({ page }) => {
  await page.goto('/index.html');
  await mitStand(page, stand({ raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } }));
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nuss-v2')); delete s.tastenGezeigt; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
  await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor();
  const h = page.locator('#tasthinweis');
  await expect(h).toBeVisible();
  const kbd = (await h.locator('kbd').allTextContents()).map(t => t.trim().toUpperCase());
  const buchstaben = await page.evaluate(() => [...TASTEN.links, ...TASTEN.rechts, ...TASTEN.benutzen].filter(k => /^[a-z]$/i.test(k)).map(k => k.toUpperCase()));
  for (const b of new Set(buchstaben)) expect(kbd, b).toContain(b);
  for (const b of ['M', 'N', 'T', 'H']) expect(kbd, b).toContain(b);
});
