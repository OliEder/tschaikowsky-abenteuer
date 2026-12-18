/* Akt 4: Loge, Programmzettel, Kulissenlager, Update */
const { test, expect } = require('@playwright/test');
const { fehlerSammeln, starte, vermiss, ort } = require('./hilfen/basis');
const { KARTE, logeStand, standNachAkt3 } = require('./hilfen/akt4');
/* nach einem Stück: Sprechblasen weiterschalten, bis das Spiel wieder frei ist */
async function ausspielen(page) {
  for (let i = 0; i < 80; i++) {
    if (!(await page.evaluate(() => W.busy))) return;
    await page.locator('#nx').click({ timeout: 300 }).catch(() => {});
    await page.waitForTimeout(40);
  }
  throw new Error('das Stück endet nicht');
}
const feld = page => page.evaluate(() => [...document.querySelectorAll('#sc image.buehnenfeld:not(.weg)')].map(n => ({ m: n.getAttribute('data-m'), href: n.getAttribute('href'), x: +n.getAttribute('x'), y: +n.getAttribute('y'), w: +n.getAttribute('width'), h: +n.getAttribute('height') })));
const feldNamen = page => feld(page).then(l => l.map(x => x.m));
const zeigeZettel = async page => { await page.locator('#zettelbtn').click(); await page.locator('.ov2.zettelseite').waitFor(); };

test.describe('Loge: Bühnenfeld und Programmzettel', () => {
  test.describe('groß (1440×900)', () => {
    test.use({ viewport: { width: 1440, height: 900 } });
    test('vor dem ersten Stück das Raumbild; alle acht Stücke auf einer Seite; ein Stück wechselt das Feld, setzt das Merkzeichen, der Titel steht am Bühnenrand', async ({ page }) => {
      const fehler = fehlerSammeln(page);
      await starte(page, logeStand());
      expect(await feld(page), 'Raumbild vor dem ersten Stück').toEqual([]);
      expect(await page.locator('#sc [data-id^="prog"]').count(), 'die Stücke sind keine Tippstellen').toBe(0);
      await zeigeZettel(page);
      expect(await page.locator('.ov2.zettelseite .zzeile.gehoert').count(), 'nach Akt 3 noch keins in der Loge gehört').toBe(0);
      expect(await page.locator('.ov2.zettelseite .zgehoert').textContent()).toBe('0 von 8 gehört');
      expect(await page.locator('.ov2.zettelseite .zzeile').count()).toBe(8);
      expect(await page.locator('.ov2.zettelseite #zvor').count(), 'keine Seiten nötig').toBe(0);
      expect(await vermiss(page, '.ov2.zettelseite')).toEqual([]);
      expect(await page.locator('.ov2.zettelseite .ztitel').allTextContents()).toEqual(['Ouvertüre', 'Marsch', 'Arabischer Tanz', 'Chinesischer Tanz', 'Trepak', 'Tanz der Rohrflöten', 'Blumenwalzer', 'Tanz der Zuckerfee']);
      await page.locator('.ov2.zettelseite [data-hoer="prog5"]').click();
      await expect(page.locator('.ov2.zettelseite')).toHaveCount(0);
      await expect.poll(() => feldNamen(page)).toEqual(['trepak']);
      const l = (await feld(page))[0], P = await page.evaluate(() => { const L = Plakat.pxZuSzene([770, 290, 445, 285]); return [L.x, L.y, L.w, L.h]; });
      expect(l.href).toBe('img/szenen/loge-buehne/trepak.webp');
      [l.x, l.y, l.w, l.h].forEach((v, i) => expect(Math.abs(v - P[i])).toBeLessThan(0.01));
      await ausspielen(page);
      expect(await page.evaluate(() => W.z.flaggen['prog_gehoert:trepak'])).toBe(true);
      expect(await page.locator('#sc .buehnentitel').textContent()).toContain('Trepak');
      expect(await page.evaluate(() => document.activeElement.id), 'der Fokus kehrt zum Knopf zurück').toBe('zettelbtn');
      await zeigeZettel(page);
      expect(await page.locator('.ov2.zettelseite .zzeile.gehoert').count()).toBe(1);
      expect(await page.locator('.ov2.zettelseite .zgehoert').textContent()).toBe('1 von 8 gehört');
      await page.keyboard.press('Escape');
      await zeigeZettel(page);
      await page.locator('.ov2.zettelseite [data-hoer="prog7"]').click();
      await expect.poll(() => feldNamen(page)).toEqual(['walzer']);
      await ausspielen(page);
      expect(await page.locator('#sc .buehnentitel').textContent()).toContain('Blumenwalzer');
      await zeigeZettel(page); await page.keyboard.press('Escape'); await expect(page.locator('.ov2.zettelseite')).toHaveCount(0);
      await zeigeZettel(page); await page.locator('.ov2.zettelseite #zzu').click(); await expect(page.locator('.ov2.zettelseite')).toHaveCount(0);
      expect(await page.evaluate(() => W.busy)).toBe(false);
      expect(fehler).toEqual([]);
    });
    test('mit der Tastatur: Z öffnet den Zettel, Tab erreicht jedes Stück, Eingabe löst es aus; ohne Datei bleibt das Raumbild', async ({ page }) => {
      await starte(page, logeStand());
      await page.keyboard.press('z');
      await page.locator('.ov2.zettelseite').waitFor();
      const k = page.locator('.ov2.zettelseite [data-hoer="prog3"]');
      for (let i = 0; i < 20 && !(await k.evaluate(e => e === document.activeElement)); i++) await page.keyboard.press('Tab');
      expect(await k.evaluate(e => e === document.activeElement), 'Tab erreicht „Arabischer Tanz anhören“').toBe(true);
      expect(await k.getAttribute('aria-label')).toContain('Arabischer Tanz');
      await page.keyboard.press('Enter');
      await expect.poll(() => feldNamen(page)).toEqual(['arabisch']);
      await ausspielen(page);
      await page.route('**/loge-buehne/marsch.webp', r => r.fulfill({ status: 404, body: '' }));
      await page.keyboard.press('z'); await page.locator('.ov2.zettelseite').waitFor();
      await page.locator('.ov2.zettelseite [data-hoer="prog2"]').click(); await ausspielen(page);
      await expect.poll(() => feldNamen(page), 'ohne Datei kein Feld, das Raumbild bleibt').toEqual([]);
    });
  });
  test.describe('Telefon hoch (390×844)', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
    test('je Blatt drei Stücke, Knöpfe und Wischen, Seitenzahl sichtbar; ein Stück von Seite 3 wechselt die Bühne', async ({ page }) => {
      await starte(page, logeStand());
      await page.evaluate(() => document.body.classList.add('anyway')); // „Trotzdem spielen“ im Hochformat
      await page.locator('#zettelbtn').tap(); await page.locator('.ov2.zettelseite').waitFor();
      const nr = () => page.locator('.ov2.zettelseite .znr').allTextContents();
      expect(await nr()).toEqual(['1.', '2.', '3.']);
      expect(await page.locator('.zblatt').textContent()).toBe('Seite 1 von 3');
      expect(await page.locator('#zzurueck').isDisabled()).toBe(true);
      expect(await vermiss(page, '.ov2.zettelseite'), 'Seite 1').toEqual([]);
      await page.waitForTimeout(450); await page.locator('#zvor').tap(); expect(await nr()).toEqual(['4.', '5.', '6.']);
      expect(await vermiss(page, '.ov2.zettelseite'), 'Seite 2').toEqual([]);
      const wische = dx => page.waitForTimeout(450).then(() => page.evaluate(dx => { const b = document.querySelector('#zblatt'); b.dispatchEvent(new PointerEvent('pointerdown', { clientX: 200, clientY: 400, bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { clientX: 200 + dx, clientY: 410, bubbles: true })); }, dx));
      await wische(-120); expect(await nr()).toEqual(['7.', '8.']);
      expect(await page.locator('.zblatt').textContent()).toBe('Seite 3 von 3');
      expect(await vermiss(page, '.ov2.zettelseite'), 'Seite 3').toEqual([]);
      await wische(-120); expect(await nr(), 'hinter der letzten Seite bleibt es').toEqual(['7.', '8.']);
      await wische(120); expect(await nr()).toEqual(['4.', '5.', '6.']);
      await page.waitForTimeout(450); await page.locator('#zvor').tap();
      await page.locator('.ov2.zettelseite [data-hoer="prog8"]').tap();
      await expect.poll(() => feldNamen(page)).toEqual(['zuckerfee']);
      await ausspielen(page);
      expect(await page.evaluate(() => W.z.flaggen['gehoert:zuckerfee'])).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'kein Querscrollen').toBe(true);
    });
  });
  test.describe('Telefon quer (750×342)', () => {
    test.use({ viewport: { width: 750, height: 342 }, hasTouch: true });
    test('je Blatt zwei Stücke, alles im Bild und groß genug', async ({ page }) => {
      await starte(page, logeStand());
      await page.locator('#zettelbtn').tap(); await page.locator('.ov2.zettelseite').waitFor();
      for (let i = 1; i <= 4; i++) {
        expect(await page.locator('.zblatt').textContent()).toBe(`Seite ${i} von 4`);
        expect(await vermiss(page, '.ov2.zettelseite'), 'Seite ' + i).toEqual([]);
        if (i < 4) { await page.waitForTimeout(450); await page.locator('#zvor').tap(); }
      }
    });
  });
});

test.describe('Loge: Kind und Pip schauen zu (kein Laufen, nur Rückenansicht)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  const lage = page => page.evaluate(() => ({ held: document.querySelector('#held').getAttribute('transform'), pos: W.z.pos.slice(), kind: document.querySelector('#heldk image:not(#heldpip)').getAttribute('href'), pip: document.querySelector('#heldpip').getAttribute('href'), flip: document.querySelector('#heldk').getAttribute('transform') || '', streifen: document.querySelector('#heldlaufg').getAttribute('display') }));
  for (const kind of ['junge', 'maedchen']) {
    test(`${kind}: steht am festen Platz von hinten; ein Stück, Pfeiltasten, Tipp auf den Boden und auf Tschaikowski ändern die Lage nicht; die Tür führt hinaus`, async ({ page }) => {
      const fehler = fehlerSammeln(page);
      await starte(page, { ...logeStand(), spieler: kind });
      const platz = await page.evaluate(() => RAEUME.loge.zuschauen.platz);
      const a = await lage(page);
      expect(a.pos, 'der gespeicherte Stand (pos 20,90) wird auf den Platz gesetzt').toEqual(platz);
      expect(a.kind).toBe(`img/spieler/${kind}-rueck.webp`);
      expect(a.pip).toBe('img/fig/pip-rueck.webp');
      expect(a.streifen, 'keine Laufbilder').toBe('none');
      // ein Stück vom Programmzettel
      await zeigeZettel(page);
      await page.locator('.ov2.zettelseite [data-hoer="prog5"]').click();
      await expect.poll(() => feldNamen(page)).toEqual(['trepak']);
      await ausspielen(page);
      expect(await lage(page)).toEqual(a);
      // Pfeiltasten und A/D
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      for (const t of ['ArrowRight', 'ArrowLeft', 'd', 'a']) { await page.keyboard.down(t); await page.waitForTimeout(250); await page.keyboard.up(t); }
      await page.waitForTimeout(150);
      expect(await lage(page)).toEqual(a);
      // Tipp auf den Boden (leer): keine Bewegung
      const sz = await page.locator('#sc').boundingBox();
      await page.mouse.click(sz.x + sz.width * .15, sz.y + sz.height * .6);
      await page.waitForTimeout(200);
      expect(await lage(page)).toEqual(a);
      // Tipp auf Tschaikowski: das Gespräch beginnt sofort, das Kind bleibt
      await page.locator('#sc [data-fl="tsch_loge"], #sc [data-id="tsch_loge"]').first().click({ force: true });
      await page.waitForFunction(() => W.busy);
      expect(await lage(page)).toEqual(a);
      await page.evaluate(() => { gen++; W.busy = false; });
      // die Tür führt in den Zuschauerraum, ohne Laufweg
      await page.evaluate(() => { document.querySelectorAll('.ov2,#panel .gesp').forEach(n => n.remove()); });
      await ort(page, 'tuer').click({ force: true });
      await expect.poll(() => page.evaluate(() => W.z.raum), { timeout: 8000 }).toBe('zuschauerraum');
      expect(fehler).toEqual([]);
    });
  }
  test('in einem anderen Raum läuft das Kind wie bisher (Front, Pfeiltasten bewegen)', async ({ page }) => {
    const s = standNachAkt3();
    await starte(page, { ...s, raum: 'kulissenlager', pos: [80, 93], flaggen: { ...s.flaggen, auftrag4: true } });
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    const a = await lage(page);
    expect(a.kind).toBe('img/spieler/maedchen.webp');
    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(400); await page.keyboard.up('ArrowRight');
    expect((await lage(page)).pos[0]).toBeGreaterThan(a.pos[0] + 3);
  });
});

test.describe('Kulissenlager: Raumbild je Zustand', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  const lager = kaputt => { const s = standNachAkt3(), f = { ...s.flaggen, auftrag4: true, ...(kaputt ? { generalprobe: true, celesta_kaputt: true } : {}) }; return { ...s, raum: 'kulissenlager', pos: [80, 93], flaggen: f }; };
  for (const [name, kaputt, bild] of [['mit kaputter Celesta zeigt es den König am Thron', true, 'kulissenlager-koenig.jpg'], ['sonst das leere Lager', false, 'kulissenlager.jpg']])
    test(name, async ({ page }) => {
      await starte(page, lager(kaputt));
      expect(await page.locator('#sc image.raumbild:not(.weg)').getAttribute('href')).toBe('img/szenen/' + bild);
    });
});

test.describe('Update auf 0.21.0-alpha', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('ein gespeicherter Stand vom Ende von Akt 3 (wie 0.20.1 ihn hinterlässt, frei:3) bekommt Akt 4: frei 4, die Orte von Akt 4 sind da, keine Station ist gesperrt', async ({ page }) => {
    const s = logeStand();
    await starte(page, { ...s, frei: 3 });
    expect(await page.evaluate(() => W.z.frei)).toBe(4);
    expect(await page.evaluate(() => aktFrei(3) && aktFrei(4))).toBe(true);
    expect(await page.evaluate(() => WELT.stationen(W.z, KARTE).filter(t => t.akt >= 4 && t.gesperrt).map(t => t.id))).toEqual([]);
  });
});
