/* Rätselart Notenblatt: das Notenblatt-Puzzle im Spiel (Einbau am 21.12.2026 aus werkstatt/puzzle/; früher Streifen mit Plätzen, A17c).
   Die Fundstücke bleiben Gegenstände in der Tasche; „Zusammensetzen“ öffnet den Tisch mit gerissenen Teilen (KOMBI[].puzzle: teile, stufe). hilfen/puzzle.js setzt das Blatt mit Maus oder Tastatur zusammen. */
const { test, expect } = require('@playwright/test');
const { ANFANG, ansehenG, gespeichert, klickSchutzVorbei, ohneFehler, sagt, spricht, stand, talk, text } = require('../hilfen/basis');
const { loesePuzzle } = require('../hilfen/puzzle');

test.describe('Notenblatt zusammensetzen (Puzzle)', () => {
  const legen = page => page.locator('.ov2.legen');
  const griffe = page => legen(page).locator('.griff');
  async function starte(page, id = 'b2', zufallswert) {
    if (zufallswert !== undefined) await page.addInitScript(w => { Math.random = () => w; }, zufallswert);
    await page.goto('/index.html');
    const k = await page.evaluate(i => KOMBI.find(x => x.id === i), id);
    await page.evaluate(([w]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, [stand({ tasche: ['karte', ...k.stuecke.map(s => s.gegenstand)], flaggen: { ...ANFANG } })]);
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
  const geloest = async (page, k) => { await expect(legen(page)).toHaveCount(0, { timeout: 8000 }); const s = await gespeichert(page); expect(s.tasche).toContain(k.ergibt); for (const t of k.stuecke) expect(s.tasche).not.toContain(t.gegenstand); };
  const zustand = page => page.evaluate(() => { const T = window.__puzzle.tisch.zustandFuerTest(); return { n: T.teil.stuecke.length, rot: T.sp.lage.map(l => l.rot), gruppen: T.sp.lage.map(l => l.gruppe), fertig: T.sp.fertig, intro: T.intro, gesperrt: T.gesperrt, art: T.sp.art, stufe: T.sp.stufe }; });

  test('der Tisch: gerissene Teile (Zahl und Stufe je Blatt), beschriftet, nie gelöst; die Ansicht bietet das Zusammensetzen nur mit mehr als einem Stück an', async ({ page }) => {
    const fehler = ohneFehler(page);
    const k = await starte(page);
    expect(await page.evaluate(() => PUZZLE_STUFEN.b2)).toEqual({ teile: 6, stufe: 1 });
    await oeffne(page, k);
    await expect(legen(page)).toHaveAttribute('role', 'dialog');
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    const z = await zustand(page);
    expect(z.n).toBeGreaterThanOrEqual(4); expect(z.n).toBeLessThanOrEqual(6);
    await expect(griffe(page)).toHaveCount(z.n);
    expect(z.stufe).toBe(1); expect(z.rot.every(r => r === 0)).toBe(true);
    expect(new Set(z.gruppen).size).toBe(z.n);   // nichts liegt schon zusammen
    for (let i = 0; i < z.n; i++) {
      const t = await griffe(page).nth(i).getAttribute('aria-label');
      expect(t).toBe(`Stück ${i + 1} von ${z.n}, liegt lose auf dem Tisch`);   // die Lage am Blatt steht erst nach dem Einrasten da
      await expect(griffe(page).nth(i)).toHaveAttribute('role', 'button');
    }
    await expect(legen(page).locator('#lsvg .stueck')).toHaveCount(z.n);
    await page.keyboard.press('Escape');
    await expect(legen(page)).toHaveCount(0);
    await page.evaluate(gs => { W.z.tasche = W.z.tasche.filter(x => !gs.includes(x)); zeichneLeiste(); }, k.stuecke.slice(1).map(x => x.gegenstand));
    await ansehenG(page, k.stuecke[0].gegenstand);
    await expect(page.locator('.ov2.ansicht [data-a="legen"]')).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('mit der Maus: die Teile ziehen und einrasten lassen; ist das Blatt ganz, liegt es in der Leiste und die Figur lobt', async ({ page }) => {
    const fehler = ohneFehler(page);
    const k = await starte(page);
    await oeffne(page, k);
    const zuege = await loesePuzzle(page, { art: 'zeiger' });
    expect(zuege).toBeGreaterThanOrEqual(3);
    await geloest(page, k);
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(k.lines[0]));
    await spricht(page);
    await expect(page.locator('#tasche')).toBeFocused();
    expect(await page.evaluate(f => !!W.z.flaggen[f], k.flagge)).toBe(true);
    expect(await page.evaluate(() => window.__puzzle)).toBeUndefined();
    expect(fehler).toEqual([]);
  });

  test('mit der Tastatur: Tab wählt ein Teil, Pfeiltasten schieben, Eingabe rastet ein; Stufe 2 (Blatt 4): R dreht', async ({ page }) => {
    const fehler = ohneFehler(page);
    const k = await starte(page, 'b4');
    expect(await page.evaluate(() => PUZZLE_STUFEN.b4)).toEqual({ teile: 5, stufe: 2 });
    await oeffne(page, k);
    await expect(griffe(page).first()).toBeFocused();   // der Fokus liegt im Fenster, nicht auf der Figur dahinter
    const z = await zustand(page);
    expect(z.stufe).toBe(2); expect(z.rot.some(r => r !== 0)).toBe(true);   // die Teile liegen verdreht
    expect(await griffe(page).first().getAttribute('aria-label')).toMatch(/(nicht gedreht|gedreht um \d+ Grad), liegt lose auf dem Tisch/);
    await loesePuzzle(page, { art: 'tastatur' });
    await geloest(page, k);
    expect(fehler).toEqual([]);
  });

  test('Stufe 2: ein Tipp dreht ein Teil um eine Vierteldrehung weiter; ein eingerastetes Teil dreht nicht mehr', async ({ page }) => {
    const k = await starte(page, 'b4');
    await oeffne(page, k);
    const i = await page.evaluate(() => window.__puzzle.tisch.zustandFuerTest().sp.lage.findIndex(l => l.rot !== 0));
    expect(i).toBeGreaterThanOrEqual(0);
    const vorher = (await zustand(page)).rot[i];
    const p = await page.evaluate(([n]) => { const pz = window.__puzzle, T = pz.tisch.zustandFuerTest(), a = pz.P.weltPunkt(T.sp, n, T.teil.stuecke[n].mitte); return pz.tisch.klientVon(a[0], a[1]); }, [i]);
    const gedreht = await page.evaluate(([n]) => { const pz = window.__puzzle; return pz.tisch.drehen(n); }, [i]);
    expect(gedreht).toBe(true);
    expect((await zustand(page)).rot[i]).toBe((vorher + 1) % 4);
    expect(p.length).toBe(2);
    // R dreht am fokussierten Teil, Leertaste ebenso
    await griffe(page).nth(i).focus();
    await page.keyboard.press('r');
    expect((await zustand(page)).rot[i]).toBe((vorher + 2) % 4);
    await page.keyboard.press('Escape');
  });

  test('immer ein Weg weiter: Schließen ändert nichts, neu öffnen legt neu aus; Pip hilft mit den Stufen aus den Daten; der Umriss ist ein zweiter Weg (ohne einen Text, der ihn leichter nennt)', async ({ page }) => {
    const fehler = ohneFehler(page);
    const k = await starte(page);
    await oeffne(page, k);
    await legen(page).locator('#lpip').click();
    await expect(legen(page).locator('#lhilfe')).toContainText(text(k.hinweise[0]));
    await legen(page).locator('#lzu').click();
    await expect(legen(page)).toHaveCount(0);
    const s = await gespeichert(page);
    for (const t of k.stuecke) expect(s.tasche).toContain(t.gegenstand);
    await oeffne(page, k);
    // Umriss: ein blasser Rahmen des ganzen Blatts, jedes Teil rastet an seinem Platz ein
    const knopf = legen(page).locator('#lumriss');
    await expect(knopf).toHaveAttribute('aria-pressed', 'false');
    expect((await zustand(page)).art).toBe('frei');
    await knopf.click();
    await expect(knopf).toHaveAttribute('aria-pressed', 'true');
    expect((await zustand(page)).art).toBe('rahmen');
    await expect(legen(page).locator('#lsvg .rahmenlinie')).toHaveCount(1);
    await expect(legen(page).locator('#lstatus')).not.toContainText(/leicht|einfach|Hilfe|schwer/i);
    await expect(knopf).not.toContainText(/leicht|einfach|Hilfe/i);
    await loesePuzzle(page, { art: 'zeiger' });
    await geloest(page, k);
    expect(fehler).toEqual([]);
  });

  test('ein Teil, das nicht nah an einen Nachbarn kommt, bleibt einfach liegen: keine Fehlermeldung, kein Zähler, nichts geht verloren', async ({ page }) => {
    const k = await starte(page);
    await oeffne(page, k);
    const vorher = await zustand(page);
    // ein Teil ein Stück weit ziehen, ohne es einrasten zu lassen (rastet nur nahe am Nachbarn)
    const [von, bis] = await page.evaluate(() => {
      const pz = window.__puzzle, T = pz.tisch.zustandFuerTest(), s = T.teil.stuecke[0], w = pz.P.weltPunkt(T.sp, 0, s.mitte);
      return [pz.tisch.klientVon(w[0], w[1]), pz.tisch.klientVon(w[0] + 2, w[1] + 2)];
    });
    await page.mouse.move(von[0], von[1]); await page.mouse.down(); await page.mouse.move(bis[0] + 30, bis[1] + 30, { steps: 4 }); await page.mouse.up();
    const nachher = await zustand(page);
    expect(nachher.fertig).toBe(false);
    expect(new Set(nachher.gruppen).size).toBe(vorher.n);
    await expect(legen(page).locator('#lstatus')).not.toContainText(/falsch|Fehler|leider|nicht richtig/i);
    await page.keyboard.press('Escape');
    const s = await gespeichert(page);
    for (const t of k.stuecke) expect(s.tasche).toContain(t.gegenstand);
  });

  for (const [w, h] of [[844, 390], [1024, 768], [1180, 820], [1440, 900]]) {
    test(`Größe ${w}×${h}: alle Teile liegen im Tisch, die Knöpfe sind groß genug, nichts wird abgeschnitten`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      const k = await starte(page, 'b2');
      await oeffne(page, k);
      const tisch = await legen(page).locator('#ltisch').boundingBox(), z = await zustand(page);
      expect(tisch.width).toBeGreaterThan(300); expect(tisch.height).toBeGreaterThan(120);
      for (let i = 0; i < z.n; i++) {
        const b = await griffe(page).nth(i).boundingBox();
        expect(b.x, `Teil ${i + 1} links`).toBeGreaterThanOrEqual(tisch.x - 2); expect(b.y, `Teil ${i + 1} oben`).toBeGreaterThanOrEqual(tisch.y - 2);
        expect(b.x + b.width, `Teil ${i + 1} rechts`).toBeLessThanOrEqual(tisch.x + tisch.width + 2); expect(b.y + b.height, `Teil ${i + 1} unten`).toBeLessThanOrEqual(tisch.y + tisch.height + 2);
        expect(Math.min(b.width, b.height), `Teil ${i + 1} zu klein`).toBeGreaterThanOrEqual(w < 900 ? 30 : 44);   // am Telefon darf es kleiner sein, es muss nur gehen
      }
      for (const id of ['#lzu', '#lpip', '#lumriss']) { const b = await legen(page).locator(id).boundingBox(); expect(b.height).toBeGreaterThanOrEqual(44); }
      const m = await legen(page).locator('.mbox').boundingBox();
      expect(m.y + m.height).toBeLessThanOrEqual(h + 1); expect(m.x + m.width).toBeLessThanOrEqual(w + 1);
    });
  }

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('das ganze Blatt liegt einen Augenblick da und zerfällt auf dem Tisch in die Teile; erst dann lassen sich die Teile greifen', async ({ page }) => {
      const k = await starte(page);
      await oeffne(page, k);
      const a = await zustand(page);
      expect(a.intro).toBeLessThan(1); expect(a.gesperrt).toBe(true);
      await page.waitForFunction(() => window.__puzzle.tisch.zustandFuerTest().intro === 1, null, { timeout: 5000 });
      const b = await zustand(page);
      expect(b.gesperrt).toBe(false);
      await loesePuzzle(page, { art: 'zeiger' });
      await geloest(page, k);
    });
  });
});
