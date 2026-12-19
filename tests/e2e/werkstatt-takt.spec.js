/* Werkstatt-Seite des Notenspiels (werkstatt/takt/): lädt nach dem Schnitt in Kern und Schale ohne Konsolenfehler, eine Runde lässt sich spielen, das Ergebnis erscheint. */
const { test, expect } = require('@playwright/test');
const { spieleRunde, stimmeEin } = require('./hilfen/notenspiel');

const ohneFehler = (page) => { const f = []; page.on('pageerror', (e) => f.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') f.push(m.text()); }); return f; };

/* Jede gestartete Tonquelle mit der Verstärkung des Verstärkers, an dem sie hängt */
const SPION = () => {
  const st = AudioBufferSourceNode.prototype.start, verb = new WeakMap(), con = AudioNode.prototype.connect;
  window.__quellen = [];
  AudioNode.prototype.connect = function (n, ...r) { if (this instanceof AudioBufferSourceNode && n instanceof GainNode) verb.set(this, n); return con.call(this, n, ...r); };
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer) window.__quellen.push({ dauer: this.buffer.duration, gain: verb.get(this) ? verb.get(this).gain.value : null }); return st.apply(this, a); };
};
const MINDESTABSTAND = Math.pow(10, -5 / 20);   // Begleitung mindestens 5 dB unter den eigenen Tönen (eingestellt sind 9 dB, „mittel“ 5 dB)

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
    expect(await page.locator('.ns-knopf.th').evaluateAll(l => l.map(b => b.dataset.ton))).toEqual(['a4', 'c5', 'd5', 'e5', 'f#5']);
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
      expect(await page.locator('.ns-knopf.th').evaluateAll(l => l.map(b => b.dataset.ton))).toEqual(['a4', 'c5', 'd5', 'e5', 'f#5']);
      await spieleRunde(page, { art: 'tastatur' });
      await expect(page.locator('#ergebnis')).toBeVisible();
      const erg = await page.evaluate(() => window.__takt.ergebnis);
      expect(erg.getroffen).toBe(erg.gesamt);
      const toene = await page.evaluate(() => window.__takt.toene); // neben den Tönen des Instruments klingt nichts anderes (das Tippen im Takt kommt aus dem Browser, nicht aus den Tönen)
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
    await page.locator('summary', { hasText: 'Einstellungen' }).click();
    await page.locator('#e-plaetze').selectOption('6');   // sechs Drücke, wie die Abweichungen unten (der Marsch hat jetzt fünf Knöpfe)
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
    expect(e.abw).toHaveLength(5);   // jeder der fünf Töne (a, c, d, e, fis) kam am Ende doch einmal dran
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
    expect(gesehen).toEqual([0, 1, 2, 3, 4]);
  });

  test('Kennenlernen: frei ausprobieren, dann „Spiel mir das …“ wartet auf den richtigen Knopf, ein anderer klingt und zeigt seine Note, es geht endlos weiter', async ({ page }) => {
    const fehler = ohneFehler(page);
    await oeffne(page);
    await page.locator('#start').click();
    await aktion(page, 'kennenlernen').click();
    await expect(aktion(page, 'gleich')).toHaveCount(0);   // die Knöpfe des Angebots sind weg
    await expect(page.locator('.ns-info')).toHaveText('Probier die Knöpfe aus: Jeder hat seine Note.');
    expect(await page.evaluate(() => window.__takt.phase)).toBe('ruhe');   // ohne Tempo
    for (const [i, c] of ['KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ'].entries()) { await taste(page, c); expect(await page.evaluate(() => window.__takt.uebung.hell[0] > 0)).toBe(true); expect(await page.evaluate((i) => window.__takt.uebung.hell[i] > 0, i)).toBe(true); }
    await expect(page.locator('.ns-info')).toContainText('Spiel mir das', { timeout: 5000 });
    const toene = await page.evaluate(() => window.__takt.toene.length);
    const ziel0 = await page.evaluate(() => window.__takt.uebung.kennen.ziel.knopf);
    const falsch = (ziel0 + 1) % 5, codes = ['KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ'];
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
    expect(new Set(gesehen).size).toBeGreaterThanOrEqual(3);   // sieben Töne, fünf Knöpfe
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


/* ---------- Drehorgel: Kurbeln im Takt (Werkstatt) ---------- */
const { kurbeln, planAus, kurbelnFest } = require('./hilfen/notenspiel');
const KB = { ohne: '?ohne=1&instrument=drehorgel' };
/* Seite der Drehorgel öffnen: stufe und Einstellungen der Kurbel (Schlüssel kurbel im Speicher) vorgeben, optional Länge der Runde in Takten */
async function kurbelSeite(page, { stufe = 1, kurbel = {}, takte = 4, mitUebung = false, tempo = 'marsch' } = {}) {
  await page.goto('/werkstatt/takt/index.html' + (mitUebung ? '?instrument=drehorgel' : KB.ohne));
  await page.evaluate(([k, j]) => localStorage.setItem(k, JSON.stringify(j)), [SP, Object.assign({ schwerWahl: { drehorgel: stufe }, kurbel: Object.assign({ toleranz: .35 }, kurbel) }, tempo ? { tempoWahl: { drehorgel: tempo } } : {})]);
  await page.reload();
  await page.locator('summary', { hasText: 'Einstellungen' }).click();
  await page.locator('#e-takte').selectOption(String(takte));
  await page.locator('summary', { hasText: 'Einstellungen' }).click();
}
const kurbelLos = async (page) => { await page.locator('#start').click(); await page.waitForFunction(() => window.__takt.kurbel && window.__takt.kurbel.L, null, { timeout: 15000 }); };
const kz = (page, f) => page.evaluate(f);
const tippe = (page, code) => taste(page, code, 30);

test.describe('Werkstatt: Drehorgel, Kurbeln im Takt', () => {
  test('Aufbau: die Drehorgel zeigt ihre Einstellungen, vier Knöpfe mit Pfeiltasten, Lichter; das Menü der Noten ist weg; keine Konsolenfehler', async ({ page }) => {
    const fehler = ohneFehler(page);
    await kurbelSeite(page, { tempo: null });
    await expect(page.locator('#w-tempo .chip[aria-pressed="true"]')).toHaveText('Spaziergang 80 %');   // ruhig anfangen
    await expect(page.locator('#kurbel-zeilen')).toBeVisible();
    await expect(page.locator('#zeile-spielen')).toBeHidden();
    await expect(page.locator('#erw-kurbel')).toBeVisible();
    await expect(page.locator('#w-schwer .chip')).toHaveText(['1 Mit Zählhilfe', '2 Nur die Eins', '3 Nur die Musik', '4 Schneller']);
    await expect(page.locator('#k-art .chip[aria-pressed="true"]')).toHaveText('Musik folgt dem Kurbeln');
    await expect(page.locator('#k-richtung .chip[aria-pressed="true"]')).toHaveText('oben, links, unten, rechts');
    await expect(page.locator('#k-anordnung .chip[aria-pressed="true"]')).toHaveText('Vier Ecken');
    await expect(page.locator('#zeile-trepak')).toBeHidden();
    await page.locator('#k-stueck .chip', { hasText: 'Trepak' }).click();
    await expect(page.locator('#zeile-trepak')).toBeVisible();
    await page.locator('#k-stueck .chip', { hasText: 'Marsch' }).click();
    await kurbelLos(page);
    await expect(page.locator('.ns-kb')).toHaveCount(4);
    await expect(page.locator('.ns-kb .ns-kappe')).toHaveText(['↑', '←', '↓', '→']);
    await expect(page.locator('.ns-kb-zahl')).toHaveText(['EINS', '2', '3', '4']);
    await expect(page.locator('.ns-kb.eins')).toHaveCount(1);
    await expect(page.locator('.ns-licht')).toHaveCount(4);
    const lab = await page.locator('.ns-kb').evaluateAll(l => l.map(b => b.getAttribute('aria-label')));
    expect(lab[0]).toContain('oben'); expect(lab[0]).toContain('Zählzeit 1'); expect(lab[1]).toContain('links'); expect(lab[3]).toContain('rechts');
    await expect(page.locator('.ns-info')).toContainText('Drück oben, das ist die EINS');
    expect(await kz(page, () => window.__takt.kurbel.plan.proTakt)).toBe(4);
    await page.keyboard.press('Escape');
    await expect(page.locator('#menue')).toBeVisible();
    expect(await kz(page, () => window.__takt.kurbel)).toBeNull();
    expect(fehler).toEqual([]);
  });

  test('gleichmäßig im Takt kurbeln: die Musik spielt im Tempo der Aufnahme, saubere Takte leuchten, nach vier Takten das Ergebnis', async ({ page }) => {
    const fehler = ohneFehler(page);
    await kurbelSeite(page);
    await kurbelLos(page);
    const I = await kz(page, () => window.__takt.kurbel.I);
    const r = await kurbeln(page, { plan: planAus(Array(16).fill(I)), abtast: 100, nachher: 2500 });
    expect(r.spur.map(s => s.knopf)).toEqual([0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3]);
    const raten = r.verlauf.map(v => v.rate).filter(x => x > 0);
    expect(r.ende.spruenge).toBe(0); expect(Math.max(...raten)).toBeLessThan(1.15); expect(Math.min(...raten.slice(5, 60))).toBeGreaterThan(.85);   // gleichmäßig: um 1, ohne Leiern
    await expect(page.locator('#ergebnis')).toBeVisible({ timeout: 6000 });
    const erg = await kz(page, () => window.__takt.ergebnis);
    expect(erg.takte).toBe(4); expect(erg.sauber).toBeGreaterThanOrEqual(3); expect(erg.beste).toBeGreaterThanOrEqual(3);
    await expect(page.locator('#ergebnis')).toContainText('Takte am Stück im Takt');
    await expect(page.locator('#ergebnis')).not.toContainText(/falsch|Fehler|verpasst|leider/i);
    expect(await kz(page, () => window.__takt.toene.includes('kurbel-musik'))).toBe(true);
    const sp = await speicher(page); expect(Object.keys(sp).some(k => k.startsWith('kurbel|marsch|folgt|') && k.endsWith('|s1'))).toBe(true);
    expect(await kz(page, () => window.__takt.kurbel)).toBeNull();
    expect(fehler).toEqual([]);
  });

  test('ein ausgelassener Schlag bricht nichts ab: die Orgel ruckt, mit der nächsten Eins geht es weiter und die Reihe der Lichter wächst wieder', async ({ page }) => {
    const fehler = ohneFehler(page);
    await kurbelSeite(page, { takte: 8 });
    await kurbelLos(page);
    const I = await kz(page, () => window.__takt.kurbel.I);
    /* Takt 1 sauber, im zweiten Takt fehlt der Druck auf Schlag 5 (links); das Kind drückt weiter wie die Uhr (unten, rechts) und findet mit der Eins (oben) wieder hinein */
    const plan = planAus(Array(32).fill(I)).filter((p, i) => i !== 5);
    plan[5].warte = I * 2; plan[5].schlag = 6;   // eine Lücke von zwei Abständen vor Schlag 6
    const r = await kurbeln(page, { plan, abtast: 100, nachher: 400 });
    expect(r.ende.art).toBe('lauf');
    expect(r.ende.k).toBeGreaterThanOrEqual(26);
    const dann = await kz(page, () => ({ serie: window.__takt.kurbel.L.s.serie, sauber: window.__takt.kurbel.L.s.sauber, takte: window.__takt.kurbel.L.s.takte, ruck: window.__takt.kurbel.ruckT }));
    expect(dann.ruck).toBeGreaterThan(0);                // die Orgel hat geruckt
    expect(dann.sauber).toBeGreaterThanOrEqual(5);       // die Takte vor der Lücke und die nach dem Wiedereinstieg sind sauber
    expect(dann.serie).toBeGreaterThanOrEqual(3);        // die Reihe wächst nach dem Wiedereinstieg wieder
    expect(r.verlauf.every(v => v.rate !== null)).toBe(true);
    await expect(page.locator('.ns-info')).not.toContainText(/falsch|Fehler|verpasst|leider/i);
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
  });

  test('ein falscher Knopf: die Kurbel ruckt, der Zähler bleibt, kein Text; der richtige Knopf danach geht weiter', async ({ page }) => {
    const fehler = ohneFehler(page);
    await kurbelSeite(page);
    await kurbelLos(page);
    await tippe(page, 'ArrowUp');                                             // Eins
    expect(await kz(page, () => window.__takt.kurbel.L.k)).toBe(1);
    const w0 = await kz(page, () => window.__takt.kurbel.winkelZiel);
    await tippe(page, 'ArrowRight');                                          // erwartet war links
    expect(await kz(page, () => window.__takt.kurbel.L.k)).toBe(1);
    expect(await kz(page, () => window.__takt.kurbel.winkelZiel)).toBe(w0);   // die Kurbel springt nicht weiter
    expect(await kz(page, () => window.__takt.kurbel.ruckT)).toBeGreaterThan(0);
    await tippe(page, 'ArrowLeft');
    expect(await kz(page, () => window.__takt.kurbel.L.k)).toBe(2);
    expect(await kz(page, () => window.__takt.kurbel.winkelZiel)).toBe(w0 - 90);   // gegen den Uhrzeigersinn: oben -> links
    await expect(page.locator('.ns-info')).not.toContainText(/falsch|Fehler/i);
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
  });

  test('Pfeiltasten und Knöpfe machen dasselbe; die Drehrichtung ist umschaltbar', async ({ page }) => {
    await kurbelSeite(page, { kurbel: { richtung: 'mit' } });
    await kurbelLos(page);
    expect(await kz(page, () => window.__takt.kurbel.c.richtung)).toBe('mit');
    expect(await page.locator('.ns-kb-zahl').evaluateAll(l => l.map(b => b.textContent))).toEqual(['EINS', '4', '3', '2']);   // oben, links, unten, rechts: rechts ist jetzt die 2
    await tippe(page, 'ArrowUp');
    await page.locator('.ns-kb.kb3').dispatchEvent('pointerdown', { pointerId: 9, bubbles: true, button: 0, isPrimary: true });
    await page.locator('.ns-kb.kb3').dispatchEvent('pointerup', { pointerId: 9, bubbles: true, button: 0, isPrimary: true });
    expect(await kz(page, () => window.__takt.kurbel.L.k)).toBe(2);           // rechts war der zweite Schlag
    await page.keyboard.press('Escape');
  });

  test('Stufe 1 zeigt Zahlen und zählt mit Tippen, Stufe 2 nur die Eins, Stufe 3 gar nichts (nur die Musik)', async ({ page }) => {
    const ergebnisse = {};
    for (const stufe of [1, 2, 3]) {
      await kurbelSeite(page, { stufe });
      await kurbelLos(page);
      const I = await kz(page, () => window.__takt.kurbel.I);
      const zahlen = await page.locator('.ns-kb-zahl').evaluateAll(l => l.map(b => b.textContent));
      await kurbeln(page, { plan: planAus(Array(8).fill(I)), nachher: 100 });
      await page.waitForTimeout(300);
      const klicks = await kz(page, () => window.__takt.klicks.slice(0));   // das Tippen im Takt (kein Triangel-Schlag und kein Tamburin mehr): Leitschlag neben der Musik
      const triangel = klicks.filter(k => k.stark).length, tamburin = klicks.filter(k => !k.stark).length;
      expect(klicks.every(k => k.art === 'leit' && k.klang === 'weich' && k.gain > 0 && k.gain < 1), 'Leitschlag, weiche Variante').toBe(true);
      ergebnisse[stufe] = { zahlen, triangel, tamburin, licht: await kz(page, () => window.__takt.kurbel.anz.licht), eins: await page.locator('.ns-kb.eins').count() };
      await page.keyboard.press('Escape');
    }
    expect(ergebnisse[1].zahlen).toEqual(['EINS', '2', '3', '4']); expect(ergebnisse[1].licht).toBe(true);
    expect(ergebnisse[2].zahlen).toEqual(['EINS', '', '', '']); expect(ergebnisse[2].licht).toBe(false); expect(ergebnisse[2].eins).toBe(1);
    expect(ergebnisse[3].zahlen).toEqual(['', '', '', '']); expect(ergebnisse[3].licht).toBe(false); expect(ergebnisse[3].eins).toBe(0);
    /* Tippen im Takt: Stufe 1 jeder Schlag (triangel = die Eins, tamburin = die übrigen), Stufe 2 nur die Eins, Stufe 3 keiner */
    expect(ergebnisse[1].tamburin).toBeGreaterThan(ergebnisse[2].tamburin); expect(ergebnisse[1].triangel).toBeGreaterThan(0);
    expect(ergebnisse[2].triangel).toBeGreaterThan(0); expect(ergebnisse[2].tamburin).toBe(0);
    expect(ergebnisse[3].triangel).toBe(0); expect(ergebnisse[3].tamburin).toBe(0);
  });

  test('Art „folgt“: schnelleres Kurbeln macht die Musik schneller, langsameres langsamer; Aufhören lässt sie auslaufen, Weiterkurbeln setzt an derselben Stelle wieder ein', async ({ page }) => {
    const fehler = ohneFehler(page);
    await kurbelSeite(page, { takte: 16, kurbel: { leiern: 1 } });
    await kurbelLos(page);
    const I = await kz(page, () => window.__takt.kurbel.I);
    const a = await kurbeln(page, { plan: planAus([...Array(8).fill(I), ...Array(8).fill(I * .7), ...Array(8).fill(I * 1.4)]), abtast: 80, nachher: 0 });
    const rateBei = (lo, hi) => { const l = a.spur.slice(lo, hi).map(s => s.rate); return l.reduce((x, y) => x + y, 0) / l.length; };
    const gleich = rateBei(4, 8), schnell = rateBei(13, 16), langsam = rateBei(22, 24);
    expect(gleich).toBeGreaterThan(.9); expect(gleich).toBeLessThan(1.1);
    expect(schnell).toBeGreaterThan(gleich * 1.2);
    expect(langsam).toBeLessThan(gleich * .85);
    const ts = await kz(page, () => ({ q: !!window.__takt.kurbel.L.q, laeuft: window.__takt.kurbel.L.laeuft }));
    expect(ts.laeuft).toBe(true); expect(ts.q).toBe(true);
    /* aufhören: die Musik läuft binnen etwa zweier Abstände aus (Rate sinkt bis 0) */
    const k0 = await kz(page, () => window.__takt.kurbel.L.k);
    const t0 = Date.now();
    await page.waitForFunction(() => !window.__takt.kurbel.L.laeuft, null, { timeout: 8000 });
    const dauer = (Date.now() - t0) / 1000;
    expect(dauer).toBeLessThan(I * 1.4 * 2.3 + .5);
    expect(await kz(page, () => window.__takt.kurbel.L.q)).toBeNull();
    const aus = await kz(page, () => ({ k: window.__takt.kurbel.L.k, pos: window.__takt.kurbel.L.pos, rate: window.__takt.kurbel.L.zr }));
    expect(aus.k).toBe(k0);
    /* weiterkurbeln: der erwartete Knopf, die Musik beginnt bei diesem Schlag der Aufnahme */
    await page.waitForTimeout(600);
    const kn = await kz(page, () => window.__takt.api.kurbelKnopf(window.__takt.kurbel.L.k, window.__takt.kurbel.plan, window.__takt.kurbel.c.richtung));
    await tippe(page, ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'][kn]);
    const wieder = await kz(page, () => { const K = window.__takt.kurbel; return { laeuft: K.L.laeuft, k: K.L.k, pos: K.L.pos, bt: K.bt[K.L.k - 1], q: !!K.L.q }; });
    expect(wieder.laeuft).toBe(true); expect(wieder.q).toBe(true); expect(wieder.k).toBe(aus.k + 1);
    expect(Math.abs(wieder.pos - wieder.bt)).toBeLessThan(.08);   // an der Stelle des Schlags, an dem die Kurbel steht
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
  });

  test('Art „fest“: die Musik läuft im festen Tempo, Drücke im Takt zählen, ein ausgelassener Schlag und ein falscher Knopf brechen nichts ab', async ({ page }) => {
    const fehler = ohneFehler(page);
    await kurbelSeite(page, { kurbel: { art: 'fest' } });
    await kurbelLos(page);
    const lauf = await kz(page, () => ({ art: window.__takt.kurbel.c.art, laeuft: window.__takt.kurbel.L.laeuft, beats: window.__takt.kurbel.L.fz.beats.length, q: !!window.__takt.kurbel.L.q }));
    expect(lauf.art).toBe('fest'); expect(lauf.beats).toBe(16); expect(lauf.q).toBe(true);
    /* Schlag 5 ausgelassen (zweiter Takt), Schlag 10 mit falschem Knopf (dritter Takt): Takt 1 und 4 sauber */
    await kurbelnFest(page, { aus: [5], falsch: { 10: 3 }, abweichung: 15 });
    await expect(page.locator('#ergebnis')).toBeVisible({ timeout: 10000 });
    const erg = await kz(page, () => window.__takt.ergebnis);
    expect(erg.takte).toBe(4); expect(erg.sauber).toBe(2); expect(erg.beste).toBe(1);
    expect(fehler).toEqual([]);
  });

  test('Art „fest“: alle Schläge im Takt, vier saubere Takte am Stück; wer nur zu spät kommt, wird nicht gestoppt', async ({ page }) => {
    await kurbelSeite(page, { kurbel: { art: 'fest' }, stufe: 3 });
    await kurbelLos(page);
    await kurbelnFest(page, { abweichung: -10 });
    await expect(page.locator('#ergebnis')).toBeVisible({ timeout: 10000 });
    const erg = await kz(page, () => window.__takt.ergebnis);
    expect(erg.sauber).toBe(4); expect(erg.beste).toBe(4);
    await page.locator('#nochmal').click();
    await page.waitForFunction(() => window.__takt.kurbel && window.__takt.kurbel.L, null, { timeout: 10000 });
    await kurbelnFest(page, { abweichung: 350, nur: 16 });                           // alles zu spät: nichts bricht ab, es zählt nur nichts
    await expect(page.locator('#ergebnis')).toBeVisible({ timeout: 10000 });
    expect((await kz(page, () => window.__takt.ergebnis)).sauber).toBe(0);
    await expect(page.locator('#ergebnis')).toContainText('Die Drehorgel hat gespielt.');
  });

  test('Trepak: zwei Schläge je Takt, halbe Umdrehung je Schlag (oben, unten) oder zwei Takte je Umdrehung', async ({ page }) => {
    const fehler = ohneFehler(page);
    for (const modus of ['halb', 'zwei']) {
      await kurbelSeite(page, { kurbel: { melodie: 'trepak', trepak: modus } });
      await kurbelLos(page);
      expect(await kz(page, () => window.__takt.kurbel.plan.proTakt)).toBe(2);
      expect(await kz(page, () => window.__takt.kurbel.st.datei)).toBe('trepak/trepak-drehorgel-1-48.mp3');
      const zahlen = await page.locator('.ns-kb-zahl').evaluateAll(l => l.map(b => b.textContent));
      expect(zahlen).toEqual(modus === 'halb' ? ['EINS', '', '2', ''] : ['EINS', '2', 'EINS', '2']);
      const I = await kz(page, () => window.__takt.kurbel.I);
      const r = await kurbeln(page, { plan: planAus(Array(8).fill(I)), nachher: 100 });
      expect(r.spur.map(s => s.knopf)).toEqual(modus === 'halb' ? [0, 2, 0, 2, 0, 2, 0, 2] : [0, 1, 2, 3, 0, 1, 2, 3]);
      expect(r.ende.sauber).toBeGreaterThanOrEqual(3);
      await page.keyboard.press('Escape');
    }
    expect(fehler).toEqual([]);
  });

  test('Anordnungen: vier Ecken und Kreuz bei 844×390, alle vier Knöpfe groß und im Bild, die Kurbel in der Mitte frei', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    for (const anordnung of ['ecken', 'kreuz']) {
      await kurbelSeite(page, { kurbel: { anordnung } });
      await kurbelLos(page);
      const boxen = await page.locator('.ns-kb').evaluateAll(l => l.map(b => { const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }));
      const mitte = await page.locator('.ns-kb-mitte').evaluate(b => { const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
      for (const b of boxen) { expect(b.w).toBeGreaterThanOrEqual(anordnung === 'ecken' ? 120 : 100); expect(b.h).toBeGreaterThanOrEqual(anordnung === 'ecken' ? 90 : 64); expect(b.x).toBeGreaterThanOrEqual(0); expect(b.y).toBeGreaterThanOrEqual(0); expect(b.x + b.w).toBeLessThanOrEqual(844); expect(b.y + b.h).toBeLessThanOrEqual(390); }
      expect(Math.min(mitte.w, mitte.h)).toBeGreaterThanOrEqual(120);
      for (const b of boxen) { const ueber = !(b.x + b.w <= mitte.x || mitte.x + mitte.w <= b.x || b.y + b.h <= mitte.y || mitte.y + mitte.h <= b.y); expect(ueber).toBe(false); }
      if (anordnung === 'ecken') { expect(boxen[0].x).toBeLessThan(mitte.x); expect(boxen[1].x).toBeLessThan(mitte.x); expect(boxen[2].x).toBeGreaterThan(mitte.x); expect(boxen[3].x).toBeGreaterThan(mitte.x); expect(boxen[0].y).toBeLessThan(boxen[1].y); expect(boxen[3].y).toBeLessThan(boxen[2].y); }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth && document.documentElement.scrollHeight <= window.innerHeight + 1)).toBe(true);
      await page.keyboard.press('Escape');
    }
  });

  test('Kennenlernen und Einkurbeln: die Orgel zeigt eine Umdrehung, das Kind kurbelt sie nach, acht Schläge im Takt messen die Verzögerung, dann Los', async ({ page }) => {
    const fehler = ohneFehler(page);
    await kurbelSeite(page, { mitUebung: true });
    await page.locator('#start').click();
    await expect(page.locator('.ns-info')).toHaveText('Möchtest du die Drehorgel erst kennenlernen?');
    await aktion(page, 'kennenlernen').click();
    await expect(page.locator('.ns-info')).toContainText('Ich dreh die Kurbel einmal rundherum');
    await expect(page.locator('.ns-kb-zahl')).toHaveText(['EINS', '2', '3', '4']);
    await expect(page.locator('.ns-info')).toContainText('Jetzt du!', { timeout: 8000 });
    expect(await kz(page, () => window.__takt.kurbel.kennen.schritt)).toBe(4);
    for (const c of ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']) await tippe(page, c);
    await expect(page.locator('.ns-info')).toContainText('Fein! Einmal rundherum');
    await expect(aktion(page, 'los')).toBeVisible({ timeout: 4000 });
    await aktion(page, 'los').click();
    await expect(page.locator('.ns-info')).toContainText('Vor dem Konzert kurbelt sich die Drehorgel ein');
    await page.waitForFunction(() => window.__takt.kurbel.ein && window.__takt.kurbel.ein.T0, null, { timeout: 10000 });
    /* acht Schläge, je 60 ms nach dem Tippen (das Gerät ist „60 ms spät“) */
    await page.evaluate(() => new Promise((fertig) => {
      const T = window.__takt, K = T.kurbel, E = K.ein, CODES = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], getan = new Set();
      const s = () => { if (!T.kurbel || T.kurbel.art !== 'einkurbeln') return fertig(); const tr = T.uhr() - E.T0; for (let k = 0; k < 8; k++) if (!getan.has(k) && tr >= k * E.z.schlag + .06) { getan.add(k); const c = CODES[T.api.kurbelKnopf(k, K.plan, K.c.richtung)]; document.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })); setTimeout(() => document.dispatchEvent(new KeyboardEvent('keyup', { code: c, bubbles: true })), 30); } requestAnimationFrame(s); };
      requestAnimationFrame(s);
    }));
    await expect(page.locator('.ns-info')).toContainText('Alles bereit', { timeout: 8000 });
    const ein = await kz(page, () => window.__takt.einstimmen);
    expect(ein.abw.length).toBe(8); expect(ein.ergebnis.uebernommen).toBe(true); expect(Math.abs(ein.ergebnis.wert - 60)).toBeLessThan(25);
    expect((await speicher(page)).versatz).toBe(ein.ergebnis.wert);
    await expect(aktion(page, 'los')).toBeVisible();
    await aktion(page, 'los').click();
    await page.waitForFunction(() => window.__takt.kurbel && window.__takt.kurbel.L, null, { timeout: 10000 });
    expect(await kz(page, () => window.__takt.kurbel.art)).toBe('lauf');
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
  });

  test('mit Bewegung (nicht reduziert) läuft alles ohne Fehler; mit Zeigern auf den Knöpfen; „Kurbeln im Takt“ aus: die Drehorgel spielt wie bisher Noten', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await kurbelSeite(page, { kurbel: { hilfe: 'ring' } });
    await kurbelLos(page);
    const I = await kz(page, () => window.__takt.kurbel.I);
    const r = await kurbeln(page, { plan: planAus(Array(8).fill(I)), art: 'zeiger', nachher: 200 });
    expect(r.spur.length).toBe(8); expect(r.ende.sauber).toBeGreaterThanOrEqual(1);
    await page.keyboard.press('Escape');
    await page.locator('#k-an').click();
    await expect(page.locator('#kurbel-zeilen')).toBeHidden(); await expect(page.locator('#zeile-spielen')).toBeVisible();
    await page.locator('#start').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 15000 });
    expect(await kz(page, () => window.__takt.kurbel)).toBeNull();
    await expect(page.locator('.ns-kb')).toHaveCount(0);
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
  });
});

test.describe('Werkstatt: Fassungen im Notenspiel (einfach, Profi)', () => {
  test('Takt-Werkstatt: die Wahl der Fassung (Einfach, Profi) mit Stück aus der Adresse; Profi mit Sechzehnteln und Zweiunddreißigsteln spielt eine ganze Runde mit künstlichen Drücken', async ({ page }) => {
    test.setTimeout(120000);
    const fehler = ohneFehler(page);
    await page.goto('/werkstatt/takt/index.html?ohne=1&stueck=rohrfloeten-klavier&fassung=profi&instrument=floete');
    await page.evaluate(() => localStorage.removeItem('nuss-werkstatt-takt'));
    await page.reload();
    await expect(page.locator('#zeile-fassung')).toBeVisible();
    await expect(page.locator('#w-fassung .chip')).toHaveText(['Einfach', 'Profi']);
    await expect(page.locator('#w-fassung .chip[aria-pressed="true"]')).toHaveText('Profi');
    await expect(page.locator('#fassung-hilfe')).toContainText('Wie in der Partitur, mit schnellen Noten');
    await page.locator('#w-fassung .chip', { hasText: 'Einfach' }).click();
    await expect(page.locator('#fassung-hilfe')).toContainText('Die Töne auf den Zählzeiten');
    await page.locator('#w-fassung .chip', { hasText: 'Profi' }).click();
    await page.locator('#w-tempo .chip', { hasText: 'Marsch' }).click();
    await page.locator('#start').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 20000 });
    const R = await page.evaluate(() => { const r = window.__takt.runde.R; return { werte: [...new Set(r.noten.map(n => Math.round(n.achtel * 1e6) / 1e6))], laeufe: r.laeufe.length, druck: r.noten.filter(n => !n.nur).length, takt0: r.takt0, takt1: r.takt1, ende: r.ende }; });
    expect(R.werte).toEqual(expect.arrayContaining([.25, .5, 1, 2]));
    expect(R.laeufe).toBeGreaterThan(0);
    expect([R.takt0, R.takt1]).toEqual([3, 10]);   // acht Takte der Fassung (Einstellung „Takte“ der Werkstatt: 8), nicht vier
    await spieleRunde(page, { art: 'tastatur', grenze: 60000 });
    await expect(page.locator('#ergebnis')).toBeVisible();
    const erg = await page.evaluate(() => window.__takt.ergebnis);
    expect(erg.gesamt).toBe(R.druck);
    expect(erg.getroffen).toBe(R.druck);
    expect(fehler).toEqual([]);
  });

  for (const [ins, stufe, stueck, tempo] of [['floete', 2, 'marsch-klavier', 'Marsch'], ['klavier', 3, 'trepak-klavier', 'Marsch'], ['harfe', 4, 'chinesisch-klavier', 'Spaziergang']]) {
    test(`Profi und Tonhöhen-Stufe ${stufe} (${ins}, ${stueck}): ein Ausschnitt mit höchstens fünf Tonknöpfen; die Töne eines Laufs brauchen keinen Knopf; ein Druck auf jeden anderen Ton trifft`, async ({ page }) => {
      test.setTimeout(120000);
      const fehler = ohneFehler(page);
      await page.goto(`/werkstatt/takt/index.html?ohne=1&stueck=${stueck}&fassung=profi&instrument=${ins}`);
      await page.evaluate(() => localStorage.removeItem('nuss-werkstatt-takt'));
      await page.reload();
      await page.locator('#w-schwer .chip').nth(stufe - 1).click();
      await page.locator('#w-tempo .chip', { hasText: tempo }).click();
      await page.locator('#start').click();
      await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 20000 });
      const k = await page.evaluate(() => { const r = window.__takt.runde.R, th = window.__takt.th; return { knoepfe: th.knoepfe.map(b => b.ton), druck: r.noten.filter(n => !n.nur).map(n => n.ton), laeufe: r.laeufe.length, takt1: r.takt1 - r.takt0 + 1 }; });
      expect(k.knoepfe.length).toBeGreaterThan(0); expect(k.knoepfe.length).toBeLessThanOrEqual(5);
      for (const t of k.druck) expect(k.knoepfe, 'zu jedem Druck gibt es einen Knopf').toContain(t);
      await spieleRunde(page, { art: 'tastatur', grenze: 90000 });
      const erg = await page.evaluate(() => window.__takt.ergebnis);
      expect(erg.getroffen).toBe(erg.gesamt);
      expect(erg.gesamt).toBe(k.druck.length);
      expect(fehler).toEqual([]);
    });
  }

  test('Profi mit Schlagwerk (Triangel, Mitspielen): die Runde endet am Ende der Fassung (Takt 8), nicht am Ende der Aufnahme (Takt 16); gezählt wird „eins, zwei, drei, vier“', async ({ page }) => {
    test.setTimeout(90000);
    const fehler = ohneFehler(page);
    await page.goto('/werkstatt/takt/index.html?ohne=1&stueck=marsch-klavier&fassung=profi&instrument=triangel');
    await page.evaluate(() => localStorage.removeItem('nuss-werkstatt-takt'));
    await page.reload();
    await page.locator('#w-tempo .chip', { hasText: 'Marsch' }).click();
    await page.locator('#start').click();
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen' || window.__takt.phase === 'lauf', null, { timeout: 20000 });
    const k = await page.evaluate(() => { const r = window.__takt.runde.R; return { takt0: r.takt0, takt1: r.takt1, vor: r.vorTicks.map(t => t.zahl), stark: r.vorTicks.map(t => t.stark), n: r.noten.length }; });
    expect([k.takt0, k.takt1]).toEqual([1, 8]);
    expect(k.vor).toEqual([1, 2, 3, 4, 1, 2, 3, 4]);
    expect(k.stark).toEqual([true, false, false, false, true, false, false, false]);   // die Eins ist betont
    expect(k.n).toBe(16);   // acht Takte, betont: die Eins und die Drei
    await page.waitForFunction(() => window.__takt.phase === 'lauf');
    await spieleRunde(page, { art: 'tastatur', grenze: 60000 });
    const erg = await page.evaluate(() => window.__takt.ergebnis);
    expect(erg.getroffen).toBe(erg.gesamt); expect(erg.gesamt).toBe(16);
    expect(fehler).toEqual([]);
  });

  test('Seite „Fassungen“: die Knöpfe „Im Notenspiel spielen“ sind frei, auch für das Original mit Triolen und Sechzehnteln; das Notenspiel startet mit den Noten der Fassung', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/werkstatt/fassungen/index.html');
    await page.waitForFunction(() => window.__fassungen && window.__fassungen.bereit, null, { timeout: 20000 });
    const alle = page.locator('button[data-aktion="allein"], button[data-aktion="mit"]');
    expect(await alle.count()).toBeGreaterThan(10);
    expect(await alle.evaluateAll(l => l.filter(b => b.disabled).length)).toBe(0);
    const marsch = page.locator('#k-marsch .fassung[data-art="original"]');
    await marsch.locator('button[data-aktion="allein"]').click();
    await page.waitForFunction(() => window.__takt && window.__takt.phase === 'einzaehlen' || window.__takt.phase === 'lauf', null, { timeout: 20000 });
    const k = await page.evaluate(() => { const r = window.__takt.runde.R; return { triolen: r.noten.filter(n => Math.abs(n.achtel - 2 / 3) < 1e-6).length, takt: r.takt, zaehler: r.zaehler }; });
    expect(k.triolen).toBe(6);
    expect(k.takt).toBe('4/4');
    expect(k.zaehler).toBe(4);   // „eins, zwei, drei, vier“
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
  });

  test('Begleitung in der Takt-Werkstatt: Zeile „Begleitung“ (leise, mittel, gemerkt) nur beim Mitspielen; die Aufnahme klingt nach der gemessenen Lautstärke mindestens 5 dB leiser als die eigenen Töne (nicht mehr geschätzt)', async ({ page }) => {
    test.setTimeout(120000);
    const fehler = ohneFehler(page);
    await page.addInitScript(SPION);
    await page.goto('/werkstatt/takt/index.html?ohne=1&stueck=marsch&fassung=einfach&instrument=floete&spielart=selbst');
    await page.evaluate(() => localStorage.removeItem('nuss-werkstatt-takt'));
    await page.reload();
    await page.locator('#w-tempo .chip', { hasText: 'Marsch' }).click();
    await expect(page.locator('#zeile-begleitung')).toBeHidden();   // selbst spielen: keine Begleitung
    await page.locator('#w-stufe .chip', { hasText: 'Mitspielen' }).click();
    await expect(page.locator('#zeile-begleitung')).toBeVisible();
    await expect(page.locator('#w-begleitung .chip')).toHaveText(['Leise', 'Mittel']);
    await page.locator('#w-begleitung .chip[data-begleitung="mittel"]').click();
    await page.locator('#start').click();
    await page.waitForFunction(() => window.__takt && (window.__takt.phase === 'einzaehlen' || window.__takt.phase === 'lauf'), null, { timeout: 20000 });
    await page.waitForFunction(() => window.__takt.phase === 'lauf');
    await page.keyboard.down('Space'); await page.waitForTimeout(120); await page.keyboard.up('Space'); await page.waitForTimeout(1000);
    const q = await page.evaluate(() => window.__quellen.slice());
    const aufn = q.filter(x => x.dauer > 4), eigen = q.filter(x => x.dauer < 4 && Math.abs(x.gain - 0.9) < 1e-6);
    expect(aufn.length).toBe(1); expect(eigen.length).toBeGreaterThan(0);
    const soll = await page.evaluate(() => Takt.begleitGain(window.__takt.einstellungen.stueck.datei, 'floete', 'mittel'));
    expect(aufn[0].gain).toBeCloseTo(soll, 5);
    expect(aufn[0].gain / eigen[0].gain).toBeLessThan(MINDESTABSTAND);
    expect(aufn[0].gain).toBeLessThan(0.5);   // nicht mehr das geschätzte 0,9 und nicht 0,3 für alles
    expect(JSON.parse(await page.evaluate(() => localStorage.getItem('nuss-werkstatt-takt') || '{}')).begleitungsstufe).toBe('mittel');
    expect(fehler).toEqual([]);
  });

  test('Seite „Fassungen“: „mit Orchester“ spielt die Aufnahme nach der gemessenen Lautstärke leise unter den eigenen Tönen', async ({ page }) => {
    test.setTimeout(90000);
    const fehler = ohneFehler(page);
    await page.addInitScript(SPION);
    await page.goto('/werkstatt/fassungen/index.html');
    await page.waitForFunction(() => window.__fassungen && window.__fassungen.bereit, null, { timeout: 20000 });
    await page.locator('#k-marsch .fassung[data-art="einfach"] button[data-aktion="mit"]').click();
    await page.waitForFunction(() => window.__takt && (window.__takt.phase === 'einzaehlen' || window.__takt.phase === 'lauf'), null, { timeout: 20000 });
    await page.waitForFunction(() => window.__takt.phase === 'lauf');
    await page.keyboard.down('Space'); await page.waitForTimeout(120); await page.keyboard.up('Space'); await page.waitForTimeout(1000);
    const q = await page.evaluate(() => window.__quellen.slice());
    const aufn = q.filter(x => x.dauer > 4), eigen = q.filter(x => x.dauer < 4 && Math.abs(x.gain - 0.9) < 1e-6);
    expect(aufn.length).toBe(1); expect(eigen.length).toBeGreaterThan(0);
    expect(aufn[0].gain / eigen[0].gain).toBeLessThan(MINDESTABSTAND);
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
  });
});


/* ---------- Tippen im Takt: Frage beim Üben, Abstand der Begleitung, Klangvarianten (Takt-Werkstatt) ---------- */
test.describe('Werkstatt: Metronom, Abstand der Begleitung, Klang des Tippens', () => {
  test('Frage im „Bereit“ des Einstimmens: „Soll beim Spielen ein leises Tippen den Takt mitzählen?“ mit zwei Knöpfen, „nur einzählen“ vorgewählt; die Antwort setzt die Einstellung (Chip „Dazu“ und Speicher); beim zweiten Mal keine Frage', async ({ page }) => {
    const fehler = ohneFehler(page);
    await oeffne(page, { sp: { kennen: { 'harfe|s2': true } } });
    await page.locator('#start').click();
    await taste(page, 'KeyF');
    await expect(aktion(page, 'schon')).toHaveText('Schon eingestimmt');
    await aktion(page, 'schon').click();
    await expect(page.locator('.ns-info')).toContainText('Alles bereit');
    await expect(page.locator('.ns-info')).toContainText('Soll beim Spielen ein leises Tippen den Takt mitzählen?');
    await expect(page.locator('.ns-aktion')).toHaveText(['Nein, nur einzählen', 'Ja, mitzählen', 'Los', 'Erst üben']);
    await expect(aktion(page, 'metro-nein')).toHaveAttribute('aria-pressed', 'true');
    await expect(aktion(page, 'metro-ja')).toHaveAttribute('aria-pressed', 'false');
    await expect(aktion(page, 'los')).toBeFocused();
    expect((await speicher(page)).metronom).toBeUndefined();   // ohne Antwort bleibt es aus
    await aktion(page, 'metro-ja').click();
    await expect(aktion(page, 'metro-ja')).toHaveAttribute('aria-pressed', 'true');
    await expect(aktion(page, 'metro-nein')).toHaveAttribute('aria-pressed', 'false');
    expect((await speicher(page)).metronom).toBe(true);
    await expect(page.locator('#w-dazu [data-dazu="metronom"]')).toHaveAttribute('aria-pressed', 'true');
    await aktion(page, 'los').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 20000 });
    expect(await page.evaluate(() => window.__takt.einstellungen.metronom)).toBe(true);
    await page.locator('.ns-stopp').click();
    await page.locator('#start').click();   // zweiter Start: keine Frage mehr
    await taste(page, 'KeyF'); await aktion(page, 'schon').click();
    await expect(page.locator('.ns-info')).toHaveText('Alles bereit. Wenn du magst, geht es los.');
    await expect(page.locator('.ns-aktion')).toHaveText(['Los', 'Erst üben']);
    expect(fehler).toEqual([]);
  });

  test('Metronom in der Werkstatt: Voreinstellung aus (alter Stand klick:true zählt nicht), der Chip schaltet es, der Wert steht in der Adresse', async ({ page }) => {
    await page.goto('/werkstatt/takt/index.html?ohne=1');
    await page.evaluate(([k, j]) => localStorage.setItem(k, JSON.stringify(j)), [SP, { klick: true }]);
    await page.reload();
    const chip = page.locator('#w-dazu [data-dazu="metronom"]');
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => location.search)).not.toContain('metronom');
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect((await speicher(page)).metronom).toBe(true);
    expect(await page.evaluate(() => location.search)).toContain('metronom=1');
    await page.goto('/werkstatt/takt/index.html?ohne=1&metronom=1');
    await expect(page.locator('#w-dazu [data-dazu="metronom"]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('Abstand der Begleitung in dB: Regler von 3 bis 15, zeigt den Wert, ersetzt nur hier die Stufe, steht in der Adresse und kommt beim Start im Kern an; ein Klick auf eine Stufe nimmt ihn zurück', async ({ page }) => {
    await page.goto('/werkstatt/takt/index.html?ohne=1&instrument=triangel');
    const r = page.locator('#e-abstand');
    await expect(page.locator('#zeile-abstand')).toBeVisible();
    expect(await r.getAttribute('min')).toBe('3'); expect(await r.getAttribute('max')).toBe('15');
    await expect(page.locator('#e-abstand-w')).toHaveText('9 dB (die Stufe)');
    await r.fill('13'); await r.dispatchEvent('input');
    await expect(page.locator('#e-abstand-w')).toHaveText('13 dB (statt der Stufe)');
    expect(await page.evaluate(() => location.search)).toContain('abstand=13');
    await page.locator('#start').click();
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen' || window.__takt.phase === 'lauf');
    expect(await page.evaluate(() => window.__takt.einstellungen.abstand)).toBe(13);
    await page.locator('.ns-stopp').click();
    await page.locator('#w-begleitung [data-begleitung="mittel"]').click();
    await expect(page.locator('#e-abstand-w')).toHaveText('5 dB (die Stufe)');
    expect(await page.evaluate(() => location.search)).not.toContain('abstand');
    await page.goto('/werkstatt/takt/index.html?ohne=1&instrument=triangel&abstand=7');
    await expect(page.locator('#e-abstand-w')).toHaveText('7 dB (statt der Stufe)');
    expect(await page.evaluate(() => Number(document.getElementById('e-abstand').value))).toBe(7);
  });

  test('Klang des Tippens: drei Varianten mit ihren Zahlen im Text, die Wahl steht in der Adresse, das Anhören spielt vier Schläge in dieser Variante (die Eins höher)', async ({ page }) => {
    await page.goto('/werkstatt/takt/index.html?ohne=1');
    await expect(page.locator('#w-klang .chip')).toHaveText(['Holz', 'Tippen', 'Weich']);
    await expect(page.locator('#w-klang [data-klang="weich"]')).toHaveAttribute('aria-pressed', 'true');   // Voreinstellung
    await expect(page.locator('#klang-hilfe')).toContainText('330 Hz (Eins 392 Hz), 30 ms');
    await page.locator('#w-klang [data-klang="holz"]').click();
    await expect(page.locator('#klang-hilfe')).toContainText('620 Hz (Eins 740 Hz), 30 ms');
    expect(await page.evaluate(() => location.search)).toContain('klang=holz');
    expect(await page.evaluate(() => window.__takt.klicks.map(k => [k.klang, k.art, k.stark]))).toEqual([['holz', 'metronom', true], ['holz', 'metronom', false], ['holz', 'metronom', false], ['holz', 'metronom', false]]);
    await page.locator('#w-klang [data-klang="tippen"]').click();
    await page.locator('#einzaehlen-hoeren').click();
    const k = await page.evaluate(() => window.__takt.klicks.slice(-4));
    expect(k.map(x => [x.klang, x.art])).toEqual(Array(4).fill(['tippen', 'vor']));
    expect(k[0].gain).toBeGreaterThan(k[1].gain);   // die Eins ist kräftiger
    expect(k[1].gain).toBeGreaterThan(await page.evaluate(() => window.__takt.klicks.filter(x => x.art === 'metronom').at(-1).gain) * 2.5);   // das Einzählen deutlich lauter als das Metronom
    await page.goto('/werkstatt/takt/index.html?ohne=1&klang=holz');
    await expect(page.locator('#w-klang [data-klang="holz"]')).toHaveAttribute('aria-pressed', 'true');
    await page.goto('/werkstatt/takt/index.html?ohne=1&klang=unsinn');
    await expect(page.locator('#w-klang [data-klang="weich"]')).toHaveAttribute('aria-pressed', 'true');
  });
});

/* ---------- Platz je kürzester Note, Zählen anzeigen (Entscheidung vom 19.12.2026 „Notenspiel, Platz und Zählen“) ---------- */
test.describe('Werkstatt: Notenspiel, Platz und Zählen', () => {
  const lauf = async (page) => { await page.locator('#start').click(); await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 30000 }); };
  test('Regler „Platz je kürzester Note“ (0,8 bis 2 Kreisdurchmesser): zeigt den Standard, steht in der Adresse, kommt im Kern an und macht die Bahn breiter oder enger; „Standard“ nimmt ihn zurück', async ({ page }) => {
    test.setTimeout(120000);
    const fehler = ohneFehler(page);
    await page.setViewportSize({ width: 1100, height: 700 });
    await page.goto('/werkstatt/takt/index.html?ohne=1&stueck=zuckerfee-klavier&fassung=profi&spielart=selbst');   // beim Tanz der Zuckerfee bestimmt der Abstand der Drücke die Breite
    const r = page.locator('#e-platz');
    expect(await r.getAttribute('min')).toBe('0.8'); expect(await r.getAttribute('max')).toBe('2');
    await expect(page.locator('#e-platz-w')).toHaveText('1,13 Kreisdurchmesser (Standard)');
    await lauf(page);
    const std = await page.evaluate(() => ({ pps: window.__takt.lage.pps, ppsA: window.__takt.lage.ppsA, A: window.__takt.lage.A }));
    await page.locator('.ns-stopp').click();
    await r.fill('2'); await r.dispatchEvent('input');
    await expect(page.locator('#e-platz-w')).toHaveText('2 Kreisdurchmesser');
    expect(await page.evaluate(() => location.search)).toContain('platz=2');
    await lauf(page);
    expect(await page.evaluate(() => window.__takt.einstellungen.platz)).toBe(2);
    const weit = await page.evaluate(() => ({ ppsA: window.__takt.lage.ppsA }));
    expect(weit.ppsA).toBeGreaterThan(std.ppsA * 1.5);     // 2 statt 1,13 Kreisdurchmesser: fast doppelt so viel Platz je kürzester Note
    await page.locator('.ns-stopp').click();
    await r.fill('0.8'); await r.dispatchEvent('input');
    await lauf(page);
    const eng = await page.evaluate(() => ({ ppsA: window.__takt.lage.ppsA, A: window.__takt.lage.A }));
    expect(eng.ppsA).toBeLessThan(std.ppsA);
    await page.locator('.ns-stopp').click();
    await page.locator('#e-platz-std').click();
    await expect(page.locator('#e-platz-w')).toHaveText('1,13 Kreisdurchmesser (Standard)');
    expect(await page.evaluate(() => location.search)).not.toContain('platz');
    await page.goto('/werkstatt/takt/index.html?ohne=1&platz=1.5');
    await expect(page.locator('#e-platz-w')).toHaveText('1,5 Kreisdurchmesser');
    await page.goto('/werkstatt/takt/index.html?ohne=1&platz=9');
    await expect(page.locator('#e-platz-w')).toHaveText('2 Kreisdurchmesser');   // außerhalb: auf 0,8 bis 2 begrenzt
    expect(fehler).toEqual([]);
  });

  test('Zählen anzeigen: in der Profi-Fassung an (Silben te, und, tri, o), in der einfachen aus; der Schalter wirkt sofort auf die Zeile über den Noten; der Satz sagt, wie gezählt wird', async ({ page }) => {
    test.setTimeout(120000);
    const fehler = ohneFehler(page);
    await page.goto('/werkstatt/takt/index.html?ohne=1&stueck=marsch-klavier&spielart=selbst');
    const chip = page.locator('#w-zaehlen [data-zaehlen="an"]');
    await expect(chip).toHaveText('Zählen anzeigen');
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#zaehlen-hilfe')).toHaveText('Aus: nur die Hauptzählzeiten, wie bisher.');
    await page.locator('#w-fassung [data-fassung="profi"]').click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#zaehlen-hilfe')).toContainText('eins te und te, zwei te und te');
    await expect(page.locator('#zaehlen-hilfe')).toContainText('eins tri o');
    await page.evaluate(() => { window.__texte = new Set(); const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { window.__texte.add(String(t)); return f.call(this, t, ...a); }; });
    await lauf(page);
    await page.waitForFunction(() => ['te', 'tri', '2'].every((w) => window.__texte.has(w)), null, { timeout: 60000 });
    let t = await page.evaluate(() => [...window.__texte]);
    for (const w of ['te', 'tri', 'o', '1', '2']) expect(t).toContain(w);
    await page.locator('.ns-stopp').click();
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => location.search)).toContain('zaehlen=0');
    await page.evaluate(() => window.__texte.clear());
    await lauf(page);
    await page.waitForTimeout(1200);
    t = await page.evaluate(() => [...window.__texte]);
    expect(t).not.toContain('te'); expect(t).not.toContain('und'); expect(t).toContain('1');
    await page.goto('/werkstatt/takt/index.html?ohne=1&stueck=marsch-klavier&fassung=profi&zaehlen=1');
    await expect(page.locator('#w-zaehlen [data-zaehlen="an"]')).toHaveAttribute('aria-pressed', 'true');
    await page.goto('/werkstatt/takt/index.html?ohne=1&instrument=drehorgel');
    await expect(page.locator('#zeile-zaehlen')).toBeHidden();   // Kurbeln im Takt: kein Notenzeile, keine Zählhilfe der Silben
    expect(fehler).toEqual([]);
  });
});
