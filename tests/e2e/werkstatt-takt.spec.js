/* Werkstatt-Seite des Notenspiels (werkstatt/takt/): lädt nach dem Schnitt in Kern und Schale ohne Konsolenfehler, eine Runde lässt sich spielen, das Ergebnis erscheint. */
const { test, expect } = require('@playwright/test');
const { spieleRunde, stimmeEin } = require('./hilfen/notenspiel');

const ohneFehler = (page) => { const f = []; page.on('pageerror', (e) => f.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') f.push(m.text()); }); return f; };

test.describe('Werkstatt: Notenspiel', () => {
  test('die Seite lädt, das Menü steht, die Knöpfe des Instruments sind da', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/werkstatt/takt/index.html?ohne=1');
    await expect(page.locator('#menue')).toBeVisible();
    await expect(page.locator('#w-inst .chip')).toHaveCount(11); // Flöte, Triangel, Tamburin, die Einknopf-Instrumente des Spiels und die Melodieinstrumente
    await expect(page.locator('.ns-knopf')).toHaveCount(1);
    await page.locator('#w-inst .chip', { hasText: 'Tamburin' }).click();
    await expect(page.locator('.ns-knopf')).toHaveCount(2);
    expect(fehler).toEqual([]);
  });

  test('Stufen der Flöte: die Wahl erscheint bei Flöte, Harfe und Klavier (nicht beim Glockenspiel), Stufe 2 ist mit den Tasten der Tonknöpfe spielbar, der Bestwert trägt die Stufe', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/werkstatt/takt/index.html?ohne=1');
    await page.evaluate(() => localStorage.removeItem('nuss-werkstatt-takt'));
    await page.reload();
    await expect(page.locator('#zeile-schwer')).toBeVisible();
    await expect(page.locator('#w-schwer .chip')).toHaveText(['1 Rhythmus', '2 Töne mit Namen', '3 Töne ohne Namen', '4 Vom Blatt']);
    await page.locator('#w-inst .chip', { hasText: 'Glockenspiel' }).click();
    await expect(page.locator('#zeile-schwer')).toBeHidden();
    await page.locator('#w-inst .chip', { hasText: 'Flöte' }).click();
    await page.locator('#w-schwer .chip', { hasText: 'Töne mit Namen' }).click();
    await page.locator('#w-stufe .chip', { hasText: 'Mitspielen' }).click();
    await page.locator('#start').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 15000 });
    expect(await page.evaluate(() => window.__takt.schwer)).toBe(2);
    expect(await page.locator('.ns-knopf.th').evaluateAll(l => l.map(b => b.dataset.ton))).toEqual(['d5', 'e5', 'f#5']);
    await spieleRunde(page, { art: 'tastatur' });
    await expect(page.locator('#ergebnis')).toBeVisible();
    const erg = await page.evaluate(() => window.__takt.ergebnis);
    expect(erg.getroffen).toBe(erg.gesamt);
    const sp = await page.evaluate(() => JSON.parse(localStorage.getItem('nuss-werkstatt-takt')));
    expect(Object.keys(sp).some(k => /^floete\|\w+\|s2$/.test(k))).toBe(true);
    expect(sp.schwerWahl.floete).toBe(2);
    await page.reload(); // die Stufe wird je Instrument gemerkt
    await expect(page.locator('#w-schwer .chip[aria-pressed="true"]')).toHaveText('2 Töne mit Namen');
    expect(fehler).toEqual([]);
  });

  for (const [name, schluessel] of [['Harfe', 'harfe'], ['Klavier', 'klavier']]) {
    test(`Stufen: ${name} in Stufe 2, eine Runde mit den Tonknöpfen; Stufe und Bestwert gehören zum Instrument`, async ({ page }) => {
      const fehler = ohneFehler(page);
      await page.goto('/werkstatt/takt/index.html?ohne=1');
      await page.evaluate(() => localStorage.removeItem('nuss-werkstatt-takt'));
      await page.reload();
      await page.locator('#w-inst .chip', { hasText: name }).click();
      await expect(page.locator('#zeile-schwer')).toBeVisible();
      await page.locator('#w-schwer .chip', { hasText: 'Töne mit Namen' }).click();
      await page.locator('#w-stufe .chip', { hasText: 'Mitspielen' }).click();
      await page.locator('#start').click();
      await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 15000 });
      expect(await page.evaluate(() => window.__takt.schwer)).toBe(2);
      expect(await page.locator('.ns-knopf.th').evaluateAll(l => l.map(b => b.dataset.ton))).toEqual(['d5', 'e5', 'f#5']);
      await spieleRunde(page, { art: 'tastatur' });
      await expect(page.locator('#ergebnis')).toBeVisible();
      const erg = await page.evaluate(() => window.__takt.ergebnis);
      expect(erg.getroffen).toBe(erg.gesamt);
      const toene = await page.evaluate(() => window.__takt.toene); // neben den Tönen des Instruments klingen nur Klick und Mitzählen
      expect(toene.some(d => d.startsWith(schluessel + '/'))).toBe(true); expect(toene.some(d => d.startsWith('floete/'))).toBe(false);
      const sp = await page.evaluate(() => JSON.parse(localStorage.getItem('nuss-werkstatt-takt')));
      expect(Object.keys(sp).some(k => new RegExp(`^${schluessel}\\|\\w+\\|s2$`).test(k))).toBe(true);
      expect(sp.schwerWahl[schluessel]).toBe(2); expect(sp.schwerWahl.floete).toBeUndefined();
      expect(fehler).toEqual([]);
    });
  }

  test('eine Runde mit der Tastatur: Einzählen, spielen, Ergebnis mit Punkten', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/werkstatt/takt/index.html?ohne=1');
    await page.locator('#w-inst .chip', { hasText: 'Triangel' }).click();
    await page.locator('summary', { hasText: 'Einstellungen' }).click();
    await page.locator('#e-takte').selectOption('4');
    await page.locator('#start').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 15000 });
    await spieleRunde(page, { art: 'tastatur' });
    await expect(page.locator('#ergebnis')).toBeVisible();
    const erg = await page.evaluate(() => window.__takt.ergebnis);
    expect(erg.gesamt).toBeGreaterThan(3);
    expect(erg.getroffen).toBe(erg.gesamt);
    expect(erg.geschafft).toBe(true);
    await page.locator('#nochmal').click();
    await page.waitForFunction(() => window.__takt.phase !== 'ruhe');
    await page.locator('.ns-stopp').click();
    await expect(page.locator('#menue')).toBeVisible();
    expect(fehler).toEqual([]);
  });
});


/* ---------- Kennenlernen und Einstimmen (Werkstatt, ohne „?ohne=1“) ---------- */
const SP = 'nuss-werkstatt-takt';
const speicher = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), SP);
/* Seite mit vorgegebenem Speicher öffnen, Instrument wählen */
async function oeffne(page, { inst = 'Harfe', schluessel = 'harfe', stufe = 2, sp = {} } = {}) {
  await page.goto('/werkstatt/takt/index.html');
  await page.evaluate(([k, j]) => localStorage.setItem(k, JSON.stringify(j)), [SP, Object.assign({ schwerWahl: { [schluessel]: stufe } }, sp)]);
  await page.reload();
  await page.locator('#w-inst .chip', { hasText: inst }).click();
}
const aktion = (page, id) => page.locator(`[data-aktion="${id}"]`);
const taste = async (page, code, halten = 40) => { await page.keyboard.down(code); await page.waitForTimeout(halten); await page.keyboard.up(code); };

test.describe('Werkstatt: Kennenlernen und Einstimmen', () => {
  test('erster Start fragt, ob man die Harfe kennenlernen möchte, der zweite nicht; „Schon eingestimmt“ erst nach dem ersten Ton, später gleich', async ({ page }) => {
    const fehler = ohneFehler(page);
    await oeffne(page);
    await page.locator('#start').click();
    await expect(page.locator('.ns-info')).toHaveText('Möchtest du die Harfe erst kennenlernen?');
    await expect(page.locator('.ns-aktion')).toHaveText(['Kennenlernen', 'Gleich spielen']);
    expect((await speicher(page)).kennen['harfe|s2']).toBe(true);
    await aktion(page, 'gleich').click();
    await expect(page.locator('.ns-info')).toContainText('Die Oboe gibt den Ton a an');
    await expect(aktion(page, 'schon')).toHaveCount(0);   // beim ersten Mal erst nach dem ersten Ton
    await taste(page, 'KeyF');
    await expect(aktion(page, 'schon')).toHaveText('Schon eingestimmt');
    await aktion(page, 'schon').click();
    await expect(aktion(page, 'los')).toBeVisible();
    await expect(aktion(page, 'ueben')).toHaveText('Erst üben');
    expect(await page.evaluate(() => window.__takt.phase)).toBe('ruhe');   // das Stück beginnt nie von selbst
    await page.locator('.ns-stopp').click();
    await page.locator('#start').click();   // zweiter Start: kein Angebot, „Schon eingestimmt“ sofort
    await expect(aktion(page, 'kennenlernen')).toHaveCount(0);
    await expect(aktion(page, 'schon')).toBeVisible();
    await expect(page.locator('.ns-info')).toContainText('Wir stimmen uns ein');
    expect((await speicher(page)).einstimmen.harfe).toBe(2);
    await page.locator('.ns-stopp').click();
    // eine neue Stufe bekommt wieder das Angebot
    await page.locator('#w-schwer .chip', { hasText: 'Töne ohne Namen' }).click();
    await page.locator('#start').click();
    await expect(page.locator('.ns-info')).toHaveText('Möchtest du die Harfe erst kennenlernen?');
    await page.locator('.ns-stopp').click();
    // „Alles vergessen“ bringt den ersten Start zurück
    await page.locator('summary', { hasText: 'Einstellungen' }).click();
    await page.locator('#e-vergessen').click();
    expect((await speicher(page)).kennen).toBeUndefined();
    await page.locator('#w-schwer .chip', { hasText: 'Töne mit Namen' }).click();
    await page.locator('#start').click();
    await expect(page.locator('.ns-info')).toHaveText('Möchtest du die Harfe erst kennenlernen?');
    expect(fehler).toEqual([]);
  });

  test('Schlagwerk heißt „Einspielen“, Triangel: vier Schläge auf einen Knopf', async ({ page }) => {
    await oeffne(page, { inst: 'Triangel', schluessel: 'triangel', sp: { kennen: { 'triangel|s1': true } } });
    await page.locator('#start').click();
    await expect(page.locator('.ns-info')).toContainText('spielt sich das Schlagwerk ein');
    const reihe = await page.evaluate(() => new Promise((r) => { const w = setInterval(() => { const U = window.__takt.uebung; if (U && U.einst) { clearInterval(w); r(U.einst.reihe); } }, 20); }));
    expect(reihe).toEqual([0, 0, 0, 0]);
    await taste(page, 'Space');
    await expect(aktion(page, 'schon')).toHaveText('Schon eingespielt');
  });

  for (const verz of [0, 60, 120, 200]) {
    test(`Einstimmen misst die Verzögerung: Gerät ist ${verz} ms spät, die Drücke kommen mit kleiner Streuung`, async ({ page }) => {
      const fehler = ohneFehler(page);
      await oeffne(page, { sp: { kennen: { 'harfe|s2': true }, einstimmen: { harfe: 1 }, oboe: true } });
      await page.locator('summary', { hasText: 'Einstellungen' }).click();
      await page.locator('#e-verz').selectOption(String(verz));
      await page.locator('#e-plaetze').selectOption('6');
      await page.locator('#start').click();
      expect(await stimmeEin(page, { verz, abweichung: [-20, 15, -10, 25, 0, -15] })).toBe('vorbei');
      const e = await page.evaluate(() => window.__takt.einstimmen);
      expect(e.abw).toHaveLength(6);
      expect(e.ergebnis.uebernommen).toBe(true);
      expect(Math.abs(e.ergebnis.wert - verz)).toBeLessThanOrEqual(25);
      expect((await speicher(page)).versatz).toBe(e.ergebnis.wert);
      await expect(aktion(page, 'los')).toBeVisible();
      expect(await page.evaluate(() => window.__takt.phase)).toBe('ruhe');
      expect(fehler).toEqual([]);
    });
  }

  test('unruhige Drücke lassen die alte Verzögerung, kein Text nennt einen Fehler', async ({ page }) => {
    await oeffne(page, { sp: { kennen: { 'harfe|s2': true }, einstimmen: { harfe: 1 }, oboe: true, versatz: 55 } });
    await page.locator('#start').click();
    expect(await stimmeEin(page, { abweichung: [-190, 200, -150, 190, -180, 160] })).toBe('vorbei');
    const e = await page.evaluate(() => window.__takt.einstimmen);
    expect(e.ergebnis.uebernommen).toBe(false);
    expect(e.ergebnis.wert).toBe(55);
    expect((await speicher(page)).versatz).toBe(55);
    await expect(aktion(page, 'los')).toBeVisible();
  });

  test('ein verpasster Schlag und ein falscher Knopf: ein Takt Pause, derselbe Ton noch einmal, kein Fehlerton und kein Text dazu', async ({ page }) => {
    await oeffne(page, { sp: { kennen: { 'harfe|s2': true }, einstimmen: { harfe: 1 }, oboe: true } });
    await page.locator('#start').click();
    const texte = [];
    await page.exposeFunction('merke', (t) => texte.push(t));
    await page.evaluate(() => setInterval(() => window.merke(document.querySelector('.ns-info').textContent), 200));
    expect(await stimmeEin(page, { falsch: [0], auslassen: [2], abweichung: [0] })).toBe('vorbei');
    const e = await page.evaluate(() => window.__takt.einstimmen);
    expect(e.verpasst).toBe(2);
    expect(e.abw).toHaveLength(3);   // jeder der drei Töne kam am Ende doch einmal dran
    for (const t of new Set(texte)) expect(t).not.toMatch(/falsch|Fehler|nochmal|leider|nicht/i);
  });

  test('Überspringen behält den alten Wert', async ({ page }) => {
    await oeffne(page, { sp: { kennen: { 'harfe|s2': true }, einstimmen: { harfe: 1 }, oboe: true, versatz: 40 } });
    await page.locator('#start').click();
    await aktion(page, 'schon').click();
    await expect(aktion(page, 'los')).toBeVisible();
    expect((await speicher(page)).versatz).toBe(40);
    expect((await page.evaluate(() => window.__takt.einstimmen)).ergebnis.uebernommen).toBe(false);
  });

  test('der Knopf des Platzes blinkt einen Schlag vor dem Druck, in der Reihenfolge von tief nach hoch', async ({ page }) => {
    await oeffne(page, { sp: { kennen: { 'harfe|s2': true }, einstimmen: { harfe: 1 }, oboe: true } });
    await page.locator('#start').click();
    const gesehen = await page.evaluate(() => new Promise((res) => {
      const l = []; const w = setInterval(() => {
        const b = [...document.querySelectorAll('.ns-knopf')].findIndex((k) => k.classList.contains('blinkt'));
        if (b >= 0 && l[l.length - 1] !== b) l.push(b);
        const U = window.__takt.uebung; if (U && U.z2 && U.z2.fertig) { clearInterval(w); res(l); }
      }, 15);
      const T = window.__takt; let letzter = null;
      const s = () => { const U = T.uebung; if (!U) return; if (U.art === 'einstimmen' && U.z2 && !U.z2.fertig) { const z = U.z2, k = z.pos + '/' + z.b0; if (T.uhr() >= U.T0 + (z.b0 + 1) * z.schlag && k !== letzter) { letzter = k; const code = U.th.knoepfe[z.reihe[z.pos]].taste; document.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); setTimeout(() => document.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })), 50); } } requestAnimationFrame(s); };
      requestAnimationFrame(s);
    }));
    expect(gesehen).toEqual([0, 1, 2]);
  });

  test('Kennenlernen: frei ausprobieren, dann „Spiel mir das …“ wartet auf den richtigen Knopf, ein anderer klingt und zeigt seine Note, es geht endlos weiter', async ({ page }) => {
    const fehler = ohneFehler(page);
    await oeffne(page);
    await page.locator('#start').click();
    await aktion(page, 'kennenlernen').click();
    await expect(aktion(page, 'gleich')).toHaveCount(0);   // die Knöpfe des Angebots sind weg
    await expect(page.locator('.ns-info')).toHaveText('Probier die Knöpfe aus: Jeder hat seine Note.');
    expect(await page.evaluate(() => window.__takt.phase)).toBe('ruhe');   // ohne Tempo
    for (const [i, c] of ['KeyF', 'KeyG', 'KeyH'].entries()) { await taste(page, c); expect(await page.evaluate(() => window.__takt.uebung.hell[0] > 0)).toBe(true); expect(await page.evaluate((i) => window.__takt.uebung.hell[i] > 0, i)).toBe(true); }
    await expect(page.locator('.ns-info')).toContainText('Spiel mir das', { timeout: 5000 });
    const toene = await page.evaluate(() => window.__takt.toene.length);
    const ziel0 = await page.evaluate(() => window.__takt.uebung.kennen.ziel.knopf);
    const falsch = (ziel0 + 1) % 3, codes = ['KeyF', 'KeyG', 'KeyH'];
    await taste(page, codes[falsch]);
    expect(await page.evaluate(() => window.__takt.toene.length)).toBeGreaterThan(toene);   // der andere Knopf klingt trotzdem
    expect(await page.evaluate(() => !!window.__takt.uebung.kennen.ghost)).toBe(true);        // und zeigt seine Note
    expect(await page.evaluate(() => window.__takt.uebung.kennen.erfolgT)).toBe(0);           // der Kreis wartet weiter
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.__takt.uebung.kennen.ziel.knopf)).toBe(ziel0);    // von allein wechselt nichts
    // viele Töne richtig: endlos, jeder Ton kommt, nie zweimal derselbe hintereinander
    const gesehen = [];
    for (let k = 0; k < 7; k++) {
      const z = await page.evaluate(() => window.__takt.uebung.kennen.ziel.knopf); gesehen.push(z);
      await taste(page, codes[z]);
      await page.waitForFunction((z) => window.__takt.uebung.kennen.ziel.knopf !== z || window.__takt.uebung.kennen.erfolgT === 0, z, { timeout: 4000 });
    }
    expect(new Set(gesehen).size).toBe(3);
    for (let i = 1; i < gesehen.length; i++) expect(gesehen[i]).not.toBe(gesehen[i - 1]);
    expect(fehler).toEqual([]);
  });

  test('Kennenlernen mit einem Knopf (Flöte, Stufe 1): kurz drücken und lang halten, die Note bleibt stehen, bis lang genug gehalten ist', async ({ page }) => {
    await oeffne(page, { inst: 'Flöte', schluessel: 'floete', stufe: 1 });
    await page.locator('#start').click();
    await aktion(page, 'kennenlernen').click();
    for (let i = 0; i < 3; i++) await taste(page, 'Space', 120);
    await expect(page.locator('.ns-info')).toHaveText(/Drück ihn kurz|Halte den Knopf lang/, { timeout: 5000 });
    for (let k = 0; k < 2; k++) {
      const art = await page.evaluate(() => window.__takt.uebung.kennen.ziel.art);
      if (art === 'kurz') { await taste(page, 'Space', 900); expect(await page.evaluate(() => window.__takt.uebung.kennen.erfolgT)).toBe(0); await taste(page, 'Space', 120); }
      else { await taste(page, 'Space', 300); expect(await page.evaluate(() => window.__takt.uebung.kennen.erfolgT)).toBe(0); await taste(page, 'Space', 1150); }
      expect(await page.evaluate(() => window.__takt.uebung.kennen.erfolgT)).toBeGreaterThan(0);
      await page.waitForFunction(() => window.__takt.uebung.kennen.erfolgT === 0, null, { timeout: 4000 });
    }
  });

  test('die Frage nach einer Minute (hier 3 Sekunden): „Noch üben“ fragt noch einmal, danach nicht mehr; „Los“ führt zum Einstimmen und zu „Los“, das Stück beginnt erst dann', async ({ page }) => {
    await oeffne(page, { sp: { einstimmen: { harfe: 1 }, oboe: true } });
    await page.locator('summary', { hasText: 'Einstellungen' }).click();
    await page.locator('#e-frage').evaluate((el) => { el.add(new Option('3 Sekunden', '3')); el.value = '3'; });
    await page.locator('#start').click();
    await aktion(page, 'kennenlernen').click();
    await expect(page.locator('.ns-info')).toHaveText('Das klappt schon gut. Wollen wir es mit der Musik versuchen?', { timeout: 8000 });
    await expect(page.locator('.ns-aktion')).toHaveText(['Los', 'Noch üben']);
    await aktion(page, 'noch').click();
    await expect(page.locator('.ns-info')).not.toHaveText(/Wollen wir/);
    await expect(page.locator('.ns-info')).toHaveText(/Wollen wir es mit der Musik/, { timeout: 8000 });   // eine weitere Frage
    await aktion(page, 'noch').click();
    await page.waitForTimeout(4500);
    await expect(page.locator('.ns-info')).not.toHaveText(/Wollen wir/);   // nicht öfter
    expect(await page.evaluate(() => window.__takt.uebung.frage.gefragt)).toBe(2);
    expect(await page.evaluate(() => window.__takt.phase)).toBe('ruhe');
  });

  test('nach Kennenlernen und Einstimmen steht „Los“, bis dahin sind Knöpfe und Noten anspielbar; „Erst üben“ führt zurück; das Stück beginnt erst mit „Los“', async ({ page }) => {
    const fehler = ohneFehler(page);
    await oeffne(page, { sp: { kennen: { 'harfe|s2': true }, einstimmen: { harfe: 1 }, oboe: true } });
    await page.locator('#start').click();
    await aktion(page, 'schon').click();
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.__takt.phase)).toBe('ruhe');
    const n = await page.evaluate(() => window.__takt.toene.length);
    await taste(page, 'KeyF');
    expect(await page.evaluate(() => window.__takt.toene.length)).toBeGreaterThan(n);
    await aktion(page, 'ueben').click();
    await expect(page.locator('.ns-info')).toHaveText('Probier die Knöpfe aus: Jeder hat seine Note.');
    await page.locator('.ns-stopp').click();
    await expect(page.locator('#menue')).toBeVisible();
    await page.locator('#start').click();
    await aktion(page, 'schon').click();
    await aktion(page, 'los').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 20000 });
    expect(await page.evaluate(() => window.__takt.uebung)).toBeNull();
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
  });

  test('am Telefon quer (844×390) passt alles ohne Rollen, in jedem Schritt', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await oeffne(page, { sp: { einstimmen: { harfe: 1 }, oboe: true } });
    await page.locator('#start').click();
    const passt = () => page.evaluate(() => { const d = document.scrollingElement, w = document.querySelector('.ns-wurzel').getBoundingClientRect(); return d.scrollHeight <= innerHeight && d.scrollWidth <= innerWidth && w.bottom <= innerHeight + 1 && [...document.querySelectorAll('.ns-aktion,.ns-stopp')].every((b) => { const r = b.getBoundingClientRect(); return r.right <= innerWidth && r.bottom <= innerHeight; }); });
    expect(await passt()).toBe(true);
    await aktion(page, 'kennenlernen').click();
    expect(await passt()).toBe(true);
    await page.evaluate(() => window.__takt.uebung.kennen.weiterAb = 1);
    await expect(page.locator('.ns-info')).toContainText('Spiel mir das');
    expect(await passt()).toBe(true);
    await page.locator('.ns-stopp').click();
    await page.locator('#start').click();
    await expect(aktion(page, 'schon')).toBeVisible();
    expect(await passt()).toBe(true);
  });
});
