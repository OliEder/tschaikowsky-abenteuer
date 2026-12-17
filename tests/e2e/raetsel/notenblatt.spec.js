/* Rätselart Notenblatt */
const { test, expect } = require('@playwright/test');
const { ANFANG, ansehenG, gespeichert, klickSchutzVorbei, legeZusammen, ohneFehler, sagt, spricht, stand, talk, text } = require('../hilfen/basis');

/* ---------- Notenblatt zusammensetzen (A17c) ---------- */
test.describe('Notenblatt zusammensetzen (A17c)', () => {
  const legen = page => page.locator('.ov2.legen');
  const stuecke = page => legen(page).locator('.stueck');
  /* Lage aus dem Bild ablesen: Gegenstand (über den Namen in der Beschriftung) und Drehung je Platz */
  const lageImBild = page => page.evaluate(() => [...document.querySelectorAll('.ov2.legen .stueck')].map(b => ({ gegenstand: Object.keys(GEGENSTAENDE).find(g => b.getAttribute('aria-label').startsWith(GEGENSTAENDE[g].name + ',')), drehung: +b.dataset.dreh })));
  async function starte(page, zufallswert) {
    if (zufallswert !== undefined) await page.addInitScript(w => { Math.random = () => w; }, zufallswert);
    await page.goto('/index.html');
    const k = await page.evaluate(() => KOMBI.find(x => x.stuecke));
    await page.evaluate(([w]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, [stand({ tasche: ['karte', ...k.stuecke.map(s => s.gegenstand)], flaggen: { ...ANFANG, zehn_uhr: true } })]);
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await klickSchutzVorbei(page);
    return k;
  }
  async function oeffne(page, k) {
    await ansehenG(page, k.stuecke[0].gegenstand);
    await page.locator('.ov2.ansicht [data-a="legen"]').click();
    await legen(page).waitFor();
  }
  const geloest = async (page, k) => { await expect(legen(page)).toHaveCount(0, { timeout: 5000 }); const s = await gespeichert(page); expect(s.tasche).toContain(k.ergibt); for (const t of k.stuecke) expect(s.tasche).not.toContain(t.gegenstand); expect(s.flaggen[k.flagge]).toBe(true); };

  test('der Tisch: alle Stücke durcheinander (nie gelöst), beschriftet mit Platz und Lage, Notenbild je Stück; die Ansicht bietet es nur mit mehr als einem Stück an', async ({ page }) => {
    const fehler = ohneFehler(page);
    const k = await starte(page);
    await oeffne(page, k);
    await expect(legen(page)).toHaveAttribute('role', 'dialog');
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    await expect(stuecke(page)).toHaveCount(k.stuecke.length);
    const lage = await lageImBild(page);
    expect(await page.evaluate(([id, l]) => WELT.lageRichtig(KOMBI, id, l), [k.id, lage])).toBe(false);
    for (let i = 0; i < k.stuecke.length; i++) {
      const t = await stuecke(page).nth(i).getAttribute('aria-label');
      expect(t).toContain(`Platz ${i + 1} von ${k.stuecke.length}`);
      expect(t).toMatch(/steht (auf dem Kopf|richtig herum)/);
      await expect(stuecke(page).nth(i).locator('svg.noten')).toHaveCount(1);
      // alle Stücke im selben Maßstab: gleiche Höhe der Notenbilder (Notenlinien und Risskanten passen aneinander)
      const hs = await stuecke(page).evaluateAll(l => l.map(b => b.querySelector('svg').getBoundingClientRect().height));
      expect(Math.max(...hs) - Math.min(...hs)).toBeLessThanOrEqual(1);
      const b = await stuecke(page).nth(i).boundingBox(); expect(b.height).toBeGreaterThanOrEqual(44);
      const d = await legen(page).locator(`.dreh[data-d="${i}"]`).boundingBox(); expect(d.height).toBeGreaterThanOrEqual(44);
    }
    await page.keyboard.press('Escape');
    await expect(legen(page)).toHaveCount(0);
    // mit nur einem Stück kein „Zusammensetzen“
    await page.evaluate(g => { W.z.tasche = W.z.tasche.filter(x => x !== g); zeichneLeiste(); }, k.stuecke[1].gegenstand);
    await ansehenG(page, k.stuecke[0].gegenstand);
    await expect(page.locator('.ov2.ansicht [data-a="legen"]')).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('mit der Tastatur: Pfeile verschieben, R dreht; passt die Lage, fügen sich die Stücke zusammen und das ganze Blatt liegt in der Leiste', async ({ page }) => {
    const k = await starte(page);
    await oeffne(page, k);
    await expect(stuecke(page).first()).toBeFocused();
    await page.keyboard.press('Escape');
    await legeZusammen(page, k.id);
    await geloest(page, k);
    await talk(page).waitFor(); // das Lob
    await expect(sagt(page)).toContainText(text(k.lines[0]));
    await spricht(page);
    await expect(page.locator('#tasche')).toBeFocused();
  });

  test('mit Antippen: Stück wählen, dann den anderen Platz; Drehen mit dem Knopf', async ({ page }) => {
    const k = await starte(page, 0.1);
    await oeffne(page, k);
    const ziel = await page.evaluate(id => WELT.loesung(KOMBI, id), k.id);
    let lage = await lageImBild(page);
    if (lage[0].gegenstand !== ziel[0].gegenstand) {
      await stuecke(page).nth(0).click();
      await expect(stuecke(page).nth(0)).toHaveAttribute('aria-pressed', 'true');
      await stuecke(page).nth(1).click();
      lage = await lageImBild(page);
      expect(lage[0].gegenstand).toBe(ziel[0].gegenstand);
    }
    for (let i = 0; i < lage.length; i++) if (lage[i].drehung && (await legen(page).count())) await legen(page).locator(`.dreh[data-d="${i}"]`).click();
    await geloest(page, k);
  });

  test('mit Ziehen (Zeiger): ein Stück auf den anderen Platz ziehen tauscht beide', async ({ page }) => {
    const k = await starte(page, 0.1);
    await oeffne(page, k);
    const vorher = await lageImBild(page);
    const a = await stuecke(page).nth(0).boundingBox(), b = await legen(page).locator('.platz').nth(1).boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2, { steps: 3 });
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 5 });
    await page.mouse.up();
    const nachher = await lageImBild(page);
    if (await legen(page).count()) {
      expect(nachher[0]).toEqual(vorher[1]);
      expect(nachher[1]).toEqual(vorher[0]);
    } else await geloest(page, k); // der Tausch hat schon gelöst
  });

  test('alle acht Lagen: nur die richtige fügt zusammen, keine andere tut etwas', async ({ page }) => {
    for (const w of [0.1, 0.6, 0.9]) {
      const k = await starte(page, w);
      expect(k.stuecke.length).toBe(2); // Blatt 1 hat zwei Stücke: 2 Reihenfolgen × 4 Drehungen
      await oeffne(page, k);
      const gesehen = new Set();
      // Gray-Folge: abwechselnd Stück 1 drehen, Stück 2 drehen, tauschen; nach jedem Zug: offen, solange die Lage nicht richtig ist
      const zuege = ['d0', 'd1', 'd0', 't', 'd0', 'd1', 'd0', 't'];
      let geloestBei = -1;
      for (let z = 0; z <= zuege.length; z++) {
        if (!(await legen(page).count()) || await legen(page).locator('.tisch.gefuegt').count()) { geloestBei = z; break; } // gelöst: die Stücke fügen sich, dann schließt das Fenster
        const l = await lageImBild(page);
        gesehen.add(JSON.stringify(l));
        expect(await page.evaluate(([id, x]) => WELT.lageRichtig(KOMBI, id, x), [k.id, l]), JSON.stringify(l)).toBe(false);
        expect((await gespeichert(page)).tasche).not.toContain(k.ergibt);
        if (z === zuege.length) break;
        const m = zuege[z];
        if (m === 't') { await stuecke(page).nth(0).focus(); await page.keyboard.press('ArrowRight'); }
        else await legen(page).locator(`.dreh[data-d="${m[1]}"]`).click();
      }
      expect(geloestBei, 'irgendwann richtig').toBeGreaterThan(0);
      expect(gesehen.size).toBe(geloestBei); // jede Lage bis zur Lösung war neu und falsch
      await geloest(page, k);
    }
  });

  test('Pip hilft im Fenster mit den Stufen aus den Daten; Schließen und Wiederöffnen legt neu aus, nichts geht verloren', async ({ page }) => {
    const k = await starte(page);
    await oeffne(page, k);
    await legen(page).locator('#lpip').click();
    await expect(legen(page).locator('#lhilfe')).toContainText(text(k.hinweise[0]));
    await legen(page).locator('#lzu').click();
    await expect(legen(page)).toHaveCount(0);
    const s = await gespeichert(page);
    for (const t of k.stuecke) expect(s.tasche).toContain(t.gegenstand);
    await oeffne(page, k);
    expect(await page.evaluate(([id, l]) => WELT.lageRichtig(KOMBI, id, l), [k.id, await lageImBild(page)])).toBe(false);
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('.ov2.legen'))).toBe(true); }
  });

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('die Stücke fügen sich sichtbar zusammen (der Abstand schrumpft), dann schließt das Fenster', async ({ page }) => {
      const k = await starte(page);
      await oeffne(page, k);
      await page.keyboard.press('Escape');
      const p = legeZusammen(page, k.id);
      await expect(page.locator('.ov2.legen .tisch.gefuegt')).toHaveCount(1, { timeout: 5000 });
      await p;
      await geloest(page, k);
    });
  });
});
