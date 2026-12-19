/* Das Notenspiel im Spiel (B18, Auftrag B): Fenster aus dem Notizbuch und an der Drehorgel, Erklärung beim ersten Mal, Runde mit Tastatur und mit Zeigerereignissen bis zum Ergebnis,
   Einstellungen, kein Scheitern (null Punkte sperren nichts, Schließen vorher ändert nichts), Telefon quer. Die Runden werden mit synthetischen Eingaben genau auf den Noten gespielt
   (hilfen/notenspiel.js über den Prüfhaken window.__takt des Kerns). Der Kern selbst: tests/werkstatt-takt.test.js und tests/e2e/werkstatt-takt.spec.js. */
const { test, expect } = require('@playwright/test');
const { ANFANG, gespeichert, klickSchutzVorbei, mitStand, ohneFehler, stand, talk } = require('../hilfen/basis');
const { spieleRunde } = require('../hilfen/notenspiel');

const GEFUNDEN = {};
for (const i of ['floete', 'triangel', 'tamburin', 'kleinetrommel', 'becken']) GEFUNDEN['instrument:' + i] = true;
for (const m of ['marsch', 'walzer', 'zuckerfee']) { GEFUNDEN['gehoert:' + m] = true; GEFUNDEN['kennt:' + m] = true; }
const fenster = page => page.locator('.ov2.notenspiel');
const blatt = page => page.locator('.ov2.notenspiel .nsblatt');
const speicher = page => page.evaluate(() => JSON.parse(localStorage.getItem('nuss-werkstatt-takt') || '{}'));

async function imSpiel(page, raum = 'markt', flaggen = GEFUNDEN) {
  await page.goto('/index.html');
  const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
  await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...flaggen } }));
  await page.evaluate(() => { localStorage.removeItem('nuss-werkstatt-takt'); const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
  await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
}
/* aus dem Notizbuch: der Knopf „Mittippen: <Instrument>“ der Melodie */
async function ausNotizbuch(page, ins, mel, orchester = false) {
  await page.locator('#nbbtn').click();
  const knopf = page.locator(`.ov2.notizbuch [data-tipp="${ins}"][data-mel="${mel}"]`);
  for (let i = 0; i < 25 && !(await knopf.count()); i++) await page.locator('#nbvor').click();
  await knopf.click();
  await fenster(page).waitFor();
  if (orchester) await mitOrchester(page);
}
/* Melodieinstrumente spielen zuerst selbst (ohne Aufnahme, im Kreis); für eine Runde, die zu Ende geht, gilt „Mit Orchester“ (ausdrückliche Wahl in den Einstellungen) */
async function mitOrchester(page) {
  await fenster(page).locator('[data-a="einst"]').click();
  await blatt(page).locator('[data-a="b:leise"]').click();
  await blatt(page).locator('[data-a="fertig"]').click();
}
const los = page => blatt(page).locator('[data-a="los"]');
/* „Los“ drücken: gleich nach „Fertig“ (andere Ansicht an derselben Stelle) würde der Doppelklick-Schutz den Klick verwerfen, darum erst den Schutz zurücksetzen */
const klickLos = async page => { await klickSchutzVorbei(page); await los(page).click(); };
const phase = page => page.evaluate(() => window.__takt.phase);
const warteAufLauf = page => page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 20000 });

test.describe('Notenspiel im Spiel (B18)', () => {
  test('Notizbuch: „Mittippen: Triangel“ öffnet das Notenspiel mit Stück und Instrument; beim ersten Mal erklärt Pip, nichts läuft von selbst; Schließen vorher ändert nichts', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    const vorher = await gespeichert(page);
    await ausNotizbuch(page, 'triangel', 'marsch');
    await expect(page.locator('#notenspiel-titel')).toContainText('Marsch');
    await expect(page.locator('#notenspiel-titel')).toContainText('Triangel');
    await expect(blatt(page).locator('.nspip img')).toBeVisible();
    const text = await blatt(page).locator('.nsblase').innerText();
    expect(text).toBe(await page.evaluate(() => nsErklaerung('triangel', 'mitspielen')));
    expect(await phase(page)).toBe('ruhe');
    expect(await page.evaluate(() => window.__takt.toene.length)).toBe(0);
    await expect(los(page)).toBeFocused();
    await fenster(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
    expect(await gespeichert(page)).toEqual(vorher);
    expect((await speicher(page)).erklaert).toBeFalsy();
    await ausNotizbuch(page, 'triangel', 'marsch'); // noch nicht gespielt: die Erklärung steht wieder da
    await expect(blatt(page).locator('.nspip')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(fenster(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('eine Runde mit der Tastatur: Einzählen mit „Jetzt du“, Mitspielen zur Aufnahme, Ergebnis mit Punkten und Bestwert; „Noch einmal“; beim zweiten Mal ohne Erklärung', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await ausNotizbuch(page, 'triangel', 'walzer');
    await klickLos(page);
    await expect(blatt(page)).toBeHidden();
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    const k = await page.evaluate(() => ({ stufe: window.__takt.stufe, e: window.__takt.einstellungen }));
    expect(k.stufe).toBe('mitspielen');
    expect(k.e.balken).toBe(true);
    expect(k.e.o.takte).toBe(99);
    expect(k.e.stueck.datei).toMatch(/walzer.*\.mp3$/);
    await warteAufLauf(page);
    await spieleRunde(page, { art: 'tastatur' });
    await expect(blatt(page)).toBeVisible();
    await expect(blatt(page).locator('.nsueber')).toContainText('Geschafft');
    const erg = await page.evaluate(() => window.__takt.ergebnis);
    expect(erg.getroffen).toBe(erg.gesamt);
    expect(erg.gesamt).toBeGreaterThan(10);
    await expect(blatt(page).locator('.nspunkte b')).toHaveText(String(erg.wert));
    const sp = await speicher(page);
    expect(sp.erklaert).toBe(true);
    const schluessel = Object.keys(sp).find(s => /^walzer\|triangel\|/.test(s));
    expect(sp[schluessel]).toBe(erg.wert);
    await expect(blatt(page).locator('[data-a="nochmal"]')).toBeFocused();
    await expect(blatt(page).locator('[data-a="zu"]')).toHaveText('Weiter');
    await blatt(page).locator('[data-a="nochmal"]').click();
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    await fenster(page).locator('.ns-stopp').click(); // Stopp ohne Ergebnis: zurück zu „Los“
    await expect(los(page)).toBeVisible();
    await expect(blatt(page).locator('.nspip')).toHaveCount(0); // die Erklärung gab es schon
    await blatt(page).locator('[data-a="zu"]').count();
    await fenster(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('Tamburin mit zwei Knöpfen, „Selbst spielen“ im Kreis mit Zeigerereignissen: nach dem Stopp das Ergebnis der Durchgänge; „Weiter“ schließt', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await ausNotizbuch(page, 'tamburin', 'zuckerfee');
    await einst(page).click(); await waehle(page, 'b:aus'); await waehle(page, 'fertig');   // Zuckerfee hat eine Aufnahme: das Schlagwerk begleitet leise, hier spielt es allein
    await expect(blatt(page).locator('.nsblase')).not.toContainText('Rassel');
    await expect(page.locator('.ov2.notenspiel .ns-knopf')).toHaveCount(2);
    await klickLos(page);
    await page.waitForFunction(() => window.__takt.stufe === 'selbst');
    await warteAufLauf(page);
    test.setTimeout(150000);   // ein Durchgang der Zuckerfee-Fassung dauert jetzt bis 40 Sekunden
    await spieleRunde(page, { art: 'zeiger', grenze: 60000 });
    await fenster(page).locator('.ns-stopp').click();
    await expect(blatt(page).locator('.nsueber')).toBeVisible();
    await expect(blatt(page).locator('.nstext').first()).toContainText(/Durchgang|Durchgänge/);
    expect(await page.evaluate(() => window.__takt.durchgaenge.length)).toBeGreaterThanOrEqual(1);
    await blatt(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('Escape hält zuerst die Runde an (zurück zu „Los“), das zweite Escape schließt das Fenster', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await ausNotizbuch(page, 'triangel', 'marsch');
    await klickLos(page);
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    await page.keyboard.press('Escape');
    await expect(fenster(page)).toBeVisible();
    await expect(los(page)).toBeVisible();
    expect(await phase(page)).toBe('ruhe');
    await page.keyboard.press('Escape');
    await expect(fenster(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('kein Scheitern: eine Runde ohne einen Druck endet mit Ergebnis (null Punkte), „Noch einmal“ und „Weiter“ bleiben frei und das Spiel geht weiter', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    const vorher = await gespeichert(page);
    await ausNotizbuch(page, 'becken', 'zuckerfee');
    await klickLos(page);
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 20000 });
    await expect(blatt(page).locator('.nsueber')).toBeVisible({ timeout: 60000 }); // ohne Eingabe endet der Kreis nach einem Durchgang
    await expect(blatt(page).locator('.nspunkte b')).toHaveText('0');
    for (const a of ['nochmal', 'zu']) await expect(blatt(page).locator(`[data-a="${a}"]`)).toBeEnabled();
    await blatt(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
    expect((await gespeichert(page)).flaggen).toEqual(vorher.flaggen);
    await expect(page.locator('#nbbtn')).toBeEnabled();
    expect(fehler).toEqual([]);
  });

  test('alle Instrumente (Schlagwerk, Drehorgel, Melodieinstrumente): das Fenster öffnet, die Knöpfe stimmen (ein Knopf, das Tamburin zwei)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    for (const [ins, knoepfe] of [['triangel', 1], ['tamburin', 2], ['kleinetrommel', 1], ['becken', 1], ['drehorgel', 1], ['floete', 1], ['harfe', 1], ['klavier', 1], ['glockenspiel', 1], ['celesta', 1], ['kontrabass', 1]]) {
      await page.evaluate(i => notenspielFenster({ mel: 'marsch', ins: i }), ins);
      await fenster(page).waitFor();
      await expect(page.locator('.ov2.notenspiel .ns-knopf')).toHaveCount(knoepfe);
      await klickLos(page);
      await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
      for (let n = 0; n < knoepfe; n++) expect((await page.locator('.ov2.notenspiel .ns-knopf').nth(n).boundingBox()).height).toBeGreaterThanOrEqual(44);
      await fenster(page).locator('[data-a="zu"]').click();
      await expect(fenster(page)).toHaveCount(0);
    }
    expect(await page.evaluate(() => nsInstrument('nichts'))).toBeNull();
    expect(fehler).toEqual([]);
  });

  test('Einstellungen: Tempo, Spielart, Längenbalken, Tippen im Takt und Einmessen; sie gelten für die nächste Runde und stehen im Speicher des Notenspiels (gemeinsam mit der Werkstatt)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await ausNotizbuch(page, 'triangel', 'marsch');
    await fenster(page).locator('[data-a="einst"]').click();
    await expect(blatt(page).locator('.nsueber')).toHaveText('Einstellungen');
    await blatt(page).locator('[data-a="t:schnecke"]').click();
    await blatt(page).locator('[data-a="b:aus"]').click();
    await blatt(page).locator('[data-a="balken"]').click();
    await blatt(page).locator('[data-a="mitz"]').click();
    await expect(blatt(page).locator('[data-a="metro"]')).toHaveText('Tippen im Takt');
    await expect(blatt(page).locator('[data-a="metro"]')).toHaveAttribute('aria-pressed', 'false');   // Voreinstellung aus
    await expect(blatt(page).locator('[data-a="mitz"]')).toHaveText('Einmessen');
    await blatt(page).locator('[data-a="metro"]').click();
    await expect(blatt(page).locator('[data-a="metro"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(blatt(page).locator('[data-a="t:schnecke"]')).toHaveAttribute('aria-pressed', 'true');
    const sp = await speicher(page);
    expect(sp.tempoWahl.triangel).toBe('schnecke');
    expect(sp.balken).toBe(false);
    expect(sp.mitzaehlen).toBe(false);
    expect(sp.metronom).toBe(true);
    expect(sp.klick).toBeUndefined();
    await blatt(page).locator('[data-a="fertig"]').click();
    await klickLos(page);
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    const e = await page.evaluate(() => window.__takt.einstellungen);
    expect([e.tempo, e.stufe, e.balken, e.mitzaehlen, e.metronom]).toEqual(['schnecke', 'selbst', false, false, true]);
    await fenster(page).locator('[data-a="einst"]').click(); // mitten in der Runde: sie hält an, die Einstellungen stehen da
    await expect(blatt(page).locator('.nsueber')).toHaveText('Einstellungen');
    expect(await phase(page)).toBe('ruhe');
    await fenster(page).locator('[data-a="zu"]').click();
    expect(fehler).toEqual([]);
  });

  test('Drehorgel (B18): beim Knoten mit takt steht der Knopf „Im Takt drehen“; er öffnet das Notenspiel mit der Fassung der Drehorgel (ein Knopf); danach geht das Gespräch weiter', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page, 'markt', { 'gehoert:marsch': true, 'notiert:marsch': true });
    const t = await page.evaluate(() => { for (const r of Object.values(RAEUME)) for (const o of r.orte) for (const [k, n] of Object.entries(o.knoten || {})) if (n.takt) return { ort: o.id, knoten: k, takt: n.takt }; });
    await page.evaluate(([o, k]) => { W.busy = true; gespraech({ art: 'gespraech', ort: o, knoten: k }); }, [t.ort, t.knoten]);
    await talk(page).waitFor();
    const auf = page.locator('#taktspiel #taktoeffne');
    await expect(auf).toBeVisible();
    expect((await auf.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await auf.click();
    await expect(page.locator('#notenspiel-titel')).toContainText('Drehorgel');
    await expect(page.locator('.ov2.notenspiel .ns-knopf')).toHaveCount(1);
    expect(await phase(page)).toBe('ruhe'); // nichts läuft von selbst
    await klickLos(page);
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    expect(await page.evaluate(() => window.__takt.einstellungen.stueck.datei)).toContain('drehorgel');
    await fenster(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
    await page.waitForFunction(() => document.querySelector('#p .antw .opt') || document.querySelector('#nx'));
    while (await page.locator('#nx').count()) { await page.locator('#nx').click(); await page.waitForTimeout(40); }
    await page.locator('#gend').click();
    await expect.poll(() => page.evaluate(() => !!document.querySelector('#taktspiel')), { timeout: 5000 }).toBe(false);
    expect(fehler).toEqual([]);
  });

  test('Rätsel mit q.notenspiel (für Stellen in Akt 3 und 4): erst gelöst, wenn das Kind gespielt hat und das Fenster schließt; Schließen vorher ändert nichts', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await page.evaluate(() => { RAEUME.markt.orte.push({ id: 'probe_ns', art: 'raetsel', x: 40, y: 60, cap: 'Probe', flagge: 'ns_probe', raetsel: { notenspiel: { melodie: 'marsch', instrument: 'tamburin' } }, nach: ['P|Gut gespielt!'] }); zeigeRaum(); });
    const probe = page.locator('#sc [data-id="probe_ns"]');
    await probe.click();
    await expect(fenster(page)).toBeVisible();
    await expect(page.locator('.ov2.notenspiel .ns-knopf')).toHaveCount(2);
    await fenster(page).locator('[data-a="zu"]').click(); // vor dem Spielen
    await expect(fenster(page)).toHaveCount(0);
    expect(await page.evaluate(() => !!W.z.flaggen.ns_probe)).toBe(false);
    await expect.poll(() => page.evaluate(() => W.busy)).toBe(false);
    await klickSchutzVorbei(page);
    await probe.click();
    await klickLos(page);
    await warteAufLauf(page);
    await page.keyboard.press('F'); await page.waitForTimeout(80); await page.keyboard.up('F'); // ein Druck genügt
    await fenster(page).locator('[data-a="zu"]').click();
    await expect.poll(() => page.evaluate(() => !!W.z.flaggen.ns_probe)).toBe(true);
    expect(fehler).toEqual([]);
  });

  test('Knoten mit takt.instrument: der Knopf heißt „Im Takt mitspielen“ und öffnet das Notenspiel mit diesem Instrument (Tamburin, zwei Knöpfe)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page, 'markt', { 'gehoert:marsch': true, 'notiert:marsch': true });
    const t = await page.evaluate(() => { for (const r of Object.values(RAEUME)) for (const o of r.orte) for (const [k, n] of Object.entries(o.knoten || {})) if (n.takt) { n.takt.instrument = 'tamburin'; return { ort: o.id, knoten: k }; } });
    await page.evaluate(([o, k]) => { W.busy = true; gespraech({ art: 'gespraech', ort: o, knoten: k }); }, [t.ort, t.knoten]);
    await talk(page).waitFor();
    await expect(page.locator('#taktoeffne')).toHaveText('🥁 Im Takt mitspielen');
    await page.locator('#taktoeffne').click();
    await expect(page.locator('#notenspiel-titel')).toContainText('Tamburin');
    await expect(page.locator('.ov2.notenspiel .ns-knopf')).toHaveCount(2);
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
  });

  for (const [w, h] of [[844, 390], [568, 320], [1000, 560]]) {
    test(`Telefon quer ${w}×${h}: das Fenster scrollt nicht, Knöpfe mindestens 44 Pixel, vor und nach „Los“`, async ({ page }) => {
      const fehler = ohneFehler(page);
      await page.setViewportSize({ width: w, height: h });
      await imSpiel(page);
      await ausNotizbuch(page, 'tamburin', 'marsch');
      for (const wann of ['vorher', 'nachher']) {
        if (wann === 'nachher') { await klickLos(page); await page.waitForFunction(() => window.__takt.phase === 'einzaehlen'); }
        const m = await page.evaluate(() => {
          const b = document.querySelector('.ov2.notenspiel .mbox'), r = b.getBoundingClientRect();
          const knoepfe = [...document.querySelectorAll('.ov2.notenspiel button')].filter(x => x.offsetParent).map(x => { const q = x.getBoundingClientRect(); return { n: x.textContent.trim().slice(0, 14), h: q.height, w: q.width, u: q.bottom, r: q.right }; });
          return { zu: b.scrollHeight <= b.clientHeight + 1, quer: document.documentElement.scrollWidth <= innerWidth + 1, unten: r.bottom, knoepfe, bahn: document.querySelector('.ns-bahn').getBoundingClientRect().height };
        });
        expect(m.zu, `${w}×${h} ${wann}: das Fenster scrollt`).toBe(true);
        expect(m.quer).toBe(true);
        expect(m.unten).toBeLessThanOrEqual(h + .5);
        for (const k of m.knoepfe) { expect(k.h, `${k.n} Höhe`).toBeGreaterThanOrEqual(43.5); expect(k.u).toBeLessThanOrEqual(h + .5); expect(k.r).toBeLessThanOrEqual(w + .5); }
        expect(m.bahn).toBeGreaterThanOrEqual(h >= 390 ? 120 : 80);
      }
      expect(fehler).toEqual([]);
    });
  }

  test('zu einem Stück ohne Zeitmarken sagt das Fenster es und bietet nichts an', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await page.evaluate(() => { KATALOG.melodien.probe = { name: 'Probe', takt: '4/4', noten: [['c5', 2], ['d5', 2]], klang: {} }; notenspielFenster({ mel: 'probe', ins: 'triangel' }); });
    await fenster(page).waitFor();
    await expect(blatt(page)).toContainText('keine Zeitmarken');
    await expect(los(page)).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(fenster(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });
});

/* ---------- Alle Instrumente und die Stufen der Flöte (Auftrag B, Folge) ---------- */
test.describe('Notenspiel: Melodieinstrumente und Stufen der Flöte', () => {
  test.beforeEach(() => { test.setTimeout(240000); });   // die einfache Fassung des Marsch hat 16 Takte (bis 55 Sekunden je Runde, ganze Runden mit Tippen)
  const ALLE = { ...GEFUNDEN, 'instrument:harfe': true, 'instrument:glockenspiel': true, 'instrument:kontrabass': true };
  for (const m of ['trepak', 'rohrfloeten', 'ouverture', 'chinesisch', 'arabisch']) { ALLE['gehoert:' + m] = true; ALLE['kennt:' + m] = true; }
  const stufe = (page, n, ins = 'floete') => page.evaluate(([n, ins]) => { const j = JSON.parse(localStorage.getItem('nuss-werkstatt-takt') || '{}'); j.schwerWahl = { [ins]: n }; j.erklaert = true; j.erklaertToene = true; localStorage.setItem('nuss-werkstatt-takt', JSON.stringify(j)); }, [n, ins]);

  test('Harfe, Glockenspiel und Kontrabass öffnen im Notizbuch das Notenspiel mit ihrem Instrument (ein Knopf), die Knöpfe heißen „Mitspielen: …“', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page, 'markt', ALLE);
    for (const [ins, name] of [['harfe', 'Harfe'], ['glockenspiel', 'Glockenspiel'], ['kontrabass', 'Kontrabass'], ['floete', 'Flöte']]) {
      await ausNotizbuch(page, ins, 'marsch');
      await expect(page.locator('#notenspiel-titel')).toContainText(name);
      await expect(page.locator('.ov2.notenspiel .ns-knopf')).toHaveCount(1);
      await klickLos(page);
      await warteAufLauf(page);
      expect(await page.evaluate(() => window.__takt.einstellungen.instrument)).toBe(ins);
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
      await expect(fenster(page)).toHaveCount(0);
    }
    await page.locator('#nbbtn').click();
    expect(await page.locator('.ov2.notizbuch [data-tipp="harfe"]').first().innerText()).toBe('🎼 Mitspielen: Harfe');
    expect(fehler).toEqual([]);
  });

  test('Flöte, Stufe 1: ein Knopf, die Noten werden gehalten (Längenbalken), eine Runde mit gehaltenen Noten bis zum Ergebnis, der Ton klingt in der Länge des Haltens', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page, 'markt', ALLE);
    await ausNotizbuch(page, 'floete', 'marsch', true);
    await klickLos(page);
    await warteAufLauf(page);
    const k = await page.evaluate(() => ({ lang: window.__takt.noten.filter(n => n.d > .3 && !n.kurz).length, th: window.__takt.th, schwer: window.__takt.schwer }));
    expect(k.lang).toBeGreaterThan(2); expect(k.th).toBe(null); expect(k.schwer).toBe(1);
    const druck = await page.evaluate(() => window.__takt.noten.filter(n => !n.nur).length);
    await spieleRunde(page, { art: 'zeiger' });
    await expect(blatt(page).locator('.nsueber')).toContainText('Geschafft');
    const erg = await page.evaluate(() => window.__takt.ergebnis);
    expect(erg.getroffen).toBe(erg.gesamt); expect(erg.gesamt).toBe(druck);   // ein Druck je Kopf ohne Lauf und Haltebogen: die ganze lange Fassung
    expect(Object.keys(await speicher(page)).some(s => /^marsch\|floete\|\w+$/.test(s))).toBe(true);
    expect(await page.evaluate(() => window.__takt.toene.filter(t => t.startsWith('floete/')).length)).toBeGreaterThan(10);
    expect(fehler).toEqual([]);
  });

  test('Stufe 2 beim Marsch: fünf Knöpfe (a, c, d, e, fis; die lange einfache Fassung) von tief nach hoch, Namen über den Noten; die richtigen Tasten über eine ganze Runde geben die vollen Punkte', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page, 'markt', ALLE);
    await stufe(page, 2);
    await ausNotizbuch(page, 'floete', 'marsch', true);
    await klickLos(page);
    await warteAufLauf(page);
    const th = await page.evaluate(() => window.__takt.th);
    expect(th.knoepfe.map(k => k.name)).toEqual(['a', 'c', 'd', 'e', 'fis']);
    expect(th.knoepfe.map(k => k.kappe)).toEqual(['D', 'F', 'G', 'H', 'J']);
    expect(th.namenNoten).toBe(true); expect(th.farbigeBalken).toBe(true);
    await expect(page.locator('.ov2.notenspiel .ns-knopf')).toHaveCount(5);
    await expect(page.locator('.ov2.notenspiel .ns-knopf .ns-gross')).toHaveText(['a', 'c', 'd', 'e', 'fis']);
    const farben = await page.locator('.ov2.notenspiel .ns-knopf').evaluateAll(l => l.map(b => getComputedStyle(b).backgroundColor));
    expect(new Set(farben).size).toBe(5);
    await spieleRunde(page, { art: 'tastatur' });
    const erg = await page.evaluate(() => window.__takt.ergebnis);
    expect(erg.getroffen).toBe(erg.gesamt); expect(erg.wert).toBeGreaterThanOrEqual(95);
    await expect(blatt(page).locator('.nspunkte b')).toHaveText(String(erg.wert));
    expect(Object.keys(await speicher(page)).some(s => /^marsch\|floete\|\w+\|s2$/.test(s))).toBe(true);
    await expect(blatt(page).locator('.nsstufe')).toContainText('ohne die Namen'); // gute Runde: die nächste Stufe wird angeboten
    expect(fehler).toEqual([]);
  });

  for (const ins of ['harfe', 'klavier']) {
    test(`Stufe 2 mit ${ins === 'harfe' ? 'der Harfe' : 'dem Klavier'}: dieselben Knöpfe, Namen und Farben wie bei der Flöte; die Tasten über eine ganze Runde geben die vollen Punkte, Bestwert und Stufe gehören zum Instrument`, async ({ page }) => {
      const fehler = ohneFehler(page);
      await imSpiel(page, 'markt', ALLE);
      await stufe(page, 2, ins);
      if (ins === 'klavier') { await page.evaluate(() => notenspielFenster({ mel: 'marsch', ins: 'klavier' })); await fenster(page).waitFor(); await mitOrchester(page); } // das Klavier spielt das Kind bei Tschaikowski, im Notizbuch gibt es keinen Knopf
      else await ausNotizbuch(page, ins, 'marsch', true);
      await klickLos(page);
      await warteAufLauf(page);
      const th = await page.evaluate(() => window.__takt.th);
      expect(th.knoepfe.map(k => k.name)).toEqual(['a', 'c', 'd', 'e', 'fis']);
      expect(th.namenNoten).toBe(true); expect(th.farbigeBalken).toBe(true);
      const farben = await page.locator('.ov2.notenspiel .ns-knopf').evaluateAll(l => l.map(b => getComputedStyle(b).backgroundColor));
      expect(new Set(farben).size).toBe(5);
      await spieleRunde(page, { art: 'tastatur' });
      const erg = await page.evaluate(() => window.__takt.ergebnis);
      expect(erg.getroffen).toBe(erg.gesamt); expect(erg.wert).toBeGreaterThanOrEqual(95);
      const toene = await page.evaluate(() => window.__takt.toene);
      expect(toene.some(d => d.startsWith(ins + '/'))).toBe(true); expect(toene.some(d => d.startsWith('floete/'))).toBe(false); // es klingt das Instrument, nicht die Flöte (daneben nur Klick und Mitzählen)
      const sp = await speicher(page);
      expect(Object.keys(sp).some(k => new RegExp(`^marsch\\|${ins}\\|\\w+\\|s2$`).test(k))).toBe(true);
      expect(sp.schwerWahl[ins]).toBe(2); expect(sp.schwerWahl.floete).toBeUndefined();
      expect(fehler).toEqual([]);
    });
  }

  test('Stufe 2: ein bewusst falscher Knopf zählt weniger (40 Prozent), bricht nichts ab und sagt „Zu hoch“ bzw. „Zu tief“; es klingt der Ton des gedrückten Knopfs', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page, 'markt', ALLE);
    await stufe(page, 2);
    await ausNotizbuch(page, 'floete', 'marsch', true);
    await klickLos(page);
    await warteAufLauf(page);
    const wort = page.evaluate(() => new Promise(res => { const t = setInterval(() => { const w = window.__takt.runde && window.__takt.runde.worte.find(x => /^Zu /.test(x.text)); if (w) { clearInterval(t); res(w.text); } }, 20); }));
    await spieleRunde(page, { art: 'tastatur', falsch: [2] });
    expect(['Zu hoch', 'Zu tief']).toContain(await wort);
    await expect(blatt(page).locator('.nsueber')).toBeVisible();
    const z = await page.evaluate(() => { const L = window.__takt.letzte; return { zust: L.runde.zustand.map(s => ({ f: s.falsch, p: s.punkte })), erg: window.__takt.ergebnis }; });
    expect(z.zust[2].f).toBe('hoch'); expect(z.zust[2].p).toBeLessThanOrEqual(40); expect(z.zust[2].p).toBeGreaterThan(0);
    expect(z.zust.filter(s => s.f).length).toBe(1);
    expect(z.erg.gesamt).toBe(17); expect(z.erg.getroffen).toBe(16); // die falsche Note zählt nicht als Treffer; die Punkte (mit Kombo) sind von Stufe 1 unabhängig
    expect(await page.evaluate(() => window.__takt.toene.filter(t => t.startsWith('floete/')).length)).toBeGreaterThan(10);
    await expect(blatt(page).locator('[data-a="nochmal"]')).toBeVisible(); // kein Abbruch, es geht weiter
    expect(fehler).toEqual([]);
  });

  test('Stufen 3 und 4: Namen über den Noten weg (3), Balken einfarbig (4), die Knöpfe behalten Namen und Farbe', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page, 'markt', ALLE);
    for (const [n, namen, farbig] of [[3, false, true], [4, false, false]]) {
      await stufe(page, n);
      await ausNotizbuch(page, 'floete', 'marsch', true);
      await klickLos(page);
      await warteAufLauf(page);
      const th = await page.evaluate(() => window.__takt.th);
      expect(th.namenNoten).toBe(namen); expect(th.farbigeBalken).toBe(farbig); expect(th.namenKnoepfe).toBe(true);
      await expect(page.locator('.ov2.notenspiel .ns-knopf .ns-gross')).toHaveText(['a', 'c', 'd', 'e', 'fis']);
      const stufeNr = await page.evaluate(() => window.__takt.schwer); expect(stufeNr).toBe(n);
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
      await expect(fenster(page)).toHaveCount(0);
    }
    expect(fehler).toEqual([]);
  });

  test('Angebot nach einer guten Runde: „Schaffst du es auch mit Tönen?“ führt zu Stufe 2, die Stufe wird gemerkt; beim ersten Mal in Stufe 2 erklärt Pip die Knöpfe', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page, 'markt', ALLE);
    await ausNotizbuch(page, 'floete', 'marsch', true);
    await klickLos(page);
    await warteAufLauf(page);
    await spieleRunde(page, { art: 'zeiger' });
    await expect(blatt(page).locator('.nsstufe')).toHaveText('Schaffst du es auch mit Tönen?');
    await blatt(page).locator('[data-a="stufe"]').click();
    await expect(blatt(page).locator('.nsblase')).toContainText('eigenen Knopf');
    expect((await speicher(page)).schwerWahl.floete).toBe(2);
    await klickLos(page);
    await warteAufLauf(page);
    expect(await page.evaluate(() => window.__takt.schwer)).toBe(2);
    expect((await speicher(page)).erklaertToene).toBe(true);
    await page.keyboard.press('Escape');
    // Einstellungen: Stufenwahl mit vier Stufen, gemerkt
    await fenster(page).locator('[data-a="einst"]').click();
    await expect(blatt(page).locator('[data-a^="s:"]')).toHaveCount(4);
    await blatt(page).locator('[data-a="s:3"]').click();
    expect((await speicher(page)).schwerWahl.floete).toBe(3);
    expect(fehler).toEqual([]);
  });

  test('Bestwerte je Stufe: dieselbe Melodie in Stufe 1 und Stufe 2 hat zwei Bestwerte', async ({ page }) => {
    await imSpiel(page, 'markt', ALLE);
    await ausNotizbuch(page, 'floete', 'marsch', true);
    await klickLos(page); await warteAufLauf(page);
    await spieleRunde(page, { art: 'zeiger' });
    await stufe(page, 2);
    await fenster(page).locator('[data-a="zu"]').first().click();
    await ausNotizbuch(page, 'floete', 'marsch', true);
    await klickLos(page); await warteAufLauf(page);
    await spieleRunde(page, { art: 'tastatur' });
    const k = Object.keys(await speicher(page)).filter(s => /^marsch\|floete\|/.test(s));
    expect(k.length).toBe(2);
    expect(k.filter(s => /\|s2$/.test(s)).length).toBe(1);
  });

  for (const [w, h] of [[844, 390], [568, 320]]) {
    test(`Telefon quer ${w}×${h}: Stufe 2 mit fünf Knöpfen (Trepak) ohne Überlauf, jeder mindestens 44 Pixel hoch und breit`, async ({ page }) => {
      const fehler = ohneFehler(page);
      await page.setViewportSize({ width: w, height: h });
      await imSpiel(page, 'markt', ALLE);
      await stufe(page, 2);
      await ausNotizbuch(page, 'floete', 'trepak');
      await klickLos(page);
      await warteAufLauf(page);
      await expect(page.locator('.ov2.notenspiel .ns-knopf')).toHaveCount(5);
      const m = await page.evaluate(() => {
        const b = document.querySelector('.ov2.notenspiel .mbox'), r = b.getBoundingClientRect();
        const knoepfe = [...document.querySelectorAll('.ov2.notenspiel .ns-knopf')].map(x => { const q = x.getBoundingClientRect(); return { n: x.textContent.trim().slice(0, 6), h: q.height, w: q.width, u: q.bottom, r: q.right, l: q.left, uberlauf: x.scrollWidth > x.clientWidth + 1 }; });
        return { zu: b.scrollHeight <= b.clientHeight + 1, quer: document.documentElement.scrollWidth <= innerWidth + 1, unten: r.bottom, knoepfe, bahn: document.querySelector('.ns-bahn').getBoundingClientRect().height };
      });
      expect(m.zu).toBe(true); expect(m.quer).toBe(true); expect(m.unten).toBeLessThanOrEqual(h + .5);
      for (const k of m.knoepfe) { expect(k.h, `${k.n} Höhe`).toBeGreaterThanOrEqual(43.5); expect(k.w, `${k.n} Breite`).toBeGreaterThanOrEqual(43.5); expect(k.u).toBeLessThanOrEqual(h + .5); expect(k.r).toBeLessThanOrEqual(w + .5); expect(k.l).toBeGreaterThanOrEqual(-.5); expect(k.uberlauf).toBe(false); }
      for (let i = 1; i < m.knoepfe.length; i++) expect(m.knoepfe[i].l).toBeGreaterThanOrEqual(m.knoepfe[i - 1].r - .5); // keiner überdeckt den anderen
      expect(m.bahn).toBeGreaterThanOrEqual(h >= 390 ? 120 : 80);
      expect(fehler).toEqual([]);
    });
  }

  test('mehrere Finger: zwei Knöpfe zugleich gedrückt, einer losgelassen, bringen nichts durcheinander (jeder Zeiger hält seine eigene Note)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page, 'markt', ALLE);
    await stufe(page, 2);
    await ausNotizbuch(page, 'floete', 'marsch', true);
    await klickLos(page); await warteAufLauf(page);
    const r = await page.evaluate(() => new Promise(res => {
      const ks = [...document.querySelectorAll('.ov2.notenspiel .ns-knopf')], T = window.__takt;
      const ev = (b, art, id) => b.dispatchEvent(new PointerEvent(art, { pointerId: id, bubbles: true, button: 0 }));
      const i0 = T.noten.findIndex(n => n.d > .3), n0 = T.noten[i0];
      const t = setInterval(() => {
        if (T.jetzt() < n0.t) return; clearInterval(t);
        ev(ks[n0.knopf], 'pointerdown', 21); ev(ks[(n0.knopf + 1) % 3], 'pointerdown', 22);
        const beide = T.runde.halten.size;
        ev(ks[(n0.knopf + 1) % 3], 'pointerup', 22);
        res({ beide, danach: T.runde.halten.size, hat21: T.runde.halten.has('p21'), i0 });
      }, 10);
    }));
    expect(r.hat21).toBe(true); expect(r.danach).toBe(1); expect(r.beide).toBeGreaterThanOrEqual(1);
    expect(fehler).toEqual([]);
  });
});

/* ---------- Fassungen (einfach, Profi), Läufe, Pausen und was man hört (Entscheidung vom 18.12.2026 „Fassungen der Stücke im Spiel“) ---------- */
/* Der Katalog hat die Fassungen (einfach, Profi). Lange Tonquellen (Aufnahmen) werden mitgezählt:
   ein Puffer über 4 Sekunden, der startet, oder ein Audio-Element, das spielt. */
const SPION = () => {
  window.__lang = []; window.__medien = [];
  const st = AudioBufferSourceNode.prototype.start, verb = new WeakMap(), con = AudioNode.prototype.connect;
  window.__quellen = [];   // jede gestartete Tonquelle mit ihrer Verstärkung (dem Wert des Verstärkers, an dem sie hängt)
  AudioNode.prototype.connect = function (n, ...r) { if (this instanceof AudioBufferSourceNode && n instanceof GainNode) verb.set(this, n); return con.call(this, n, ...r); };
  AudioBufferSourceNode.prototype.start = function (...a) {
    if (this.buffer) window.__quellen.push({ dauer: Math.round(this.buffer.duration * 10) / 10, gain: verb.get(this) ? verb.get(this).gain.value : null });
    if (this.buffer && this.buffer.duration > 4) window.__lang.push(Math.round(this.buffer.duration)); return st.apply(this, a); };
  const pl = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) { window.__medien.push(this.currentSrc || this.src); return pl.apply(this, a); };
};
const oeffne = (page, mel, ins, extra = {}) => page.evaluate(([m, i, x]) => notenspielFenster(Object.assign({ mel: m, ins: i }, x)), [mel, ins, extra]).then(() => fenster(page).waitFor());
const einst = page => fenster(page).locator('[data-a="einst"]');
const waehle = async (page, a) => { await blatt(page).locator(`[data-a="${a}"]`).click(); };
const lange = page => page.evaluate(() => window.__lang.length);
const nurMelodie = page => page.evaluate(() => window.__medien.filter(x => /audio\/stuecke\//.test(x)).length);

test.describe('Notenspiel im Spiel: Fassungen, Läufe, Pausen und Orchester', () => {
  test('Wahl der Fassung: einfach zuerst, Profi mit dem Satz „wie in der Partitur, mit schnellen Noten“, je Stück gemerkt; ohne Profi-Fassung im Katalog keine Wahl; Pip erklärt die Bögen in einem Satz', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await oeffne(page, 'marsch', 'floete');
    const chips = blatt(page).locator('.nsfassung [data-a^="f:"]');
    await expect(chips).toHaveText(['Einfach', 'Profi']);
    await expect(blatt(page).locator('[data-a="f:einfach"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(blatt(page).locator('[data-a="f:profi"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(blatt(page).locator('[data-hinweis="fassung"]')).toContainText('Einfach');
    await expect(blatt(page).locator('.nslauf')).toHaveCount(0);
    expect((await blatt(page).innerText())).not.toMatch(/leicht|schwer/i);
    await waehle(page, 'f:profi');
    await expect(blatt(page).locator('[data-a="f:profi"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(blatt(page).locator('[data-hinweis="fassung"]')).toContainText(/Profi: Wie in der Partitur, mit schnellen Noten/i);
    expect((await speicher(page)).fassungWahl).toEqual({ marsch: 'profi' });
    /* Einstellungen zeigen dieselbe Wahl; im Marsch-Tempo gibt es Läufe, und Pip sagt in einem Satz, was ein Bogen heißt */
    await einst(page).click();
    await expect(blatt(page).locator('[data-a="f:profi"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(blatt(page).locator('[data-a="b:aus"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(blatt(page).locator('.nszeile [data-a^="b:"]')).toHaveText(['Aus', 'Leise', 'Mittel']);   // kein „laut“
    await waehle(page, 't:marsch'); await waehle(page, 'fertig');
    await expect(blatt(page).locator('.nslauf .nsblase')).toHaveText(await page.evaluate(() => Takt.PIP_LAUF));
    await waehle(page, 'f:einfach');
    await expect(blatt(page).locator('.nslauf')).toHaveCount(0);
    await waehle(page, 'f:profi');
    await fenster(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
    await oeffne(page, 'marsch', 'floete');   // gemerkt je Stück
    await expect(blatt(page).locator('[data-a="f:profi"]')).toHaveAttribute('aria-pressed', 'true');
    expect((await page.evaluate(() => window.__takt.api.fassungWahl({}, 'walzer', KATALOG.melodien.walzer)))).toBe('einfach');
    await klickSchutzVorbei(page);
    await fenster(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
    await page.evaluate(() => { delete KATALOG.melodien.zuckerfee.profi; });   // eine Melodie ohne Profi-Fassung (Form des Katalogs bis K42): keine Wahl, alles wie bisher
    await oeffne(page, 'zuckerfee', 'floete');
    await expect(blatt(page).locator('.nsfassung')).toHaveCount(0);
    await einst(page).click();
    await expect(blatt(page).locator('.nsfassung')).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('einfache Fassung: „Selbst spielen“ startet keine Aufnahme (nur die eigenen Töne); „Mit Orchester“ startet genau eine lange Quelle, leiser, mit dem Satz „Das Orchester spielt das Original dazu“', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.addInitScript(SPION);
    await imSpiel(page);
    await oeffne(page, 'marsch', 'floete');
    await klickLos(page); await warteAufLauf(page);
    await page.waitForTimeout(2500);
    expect(await page.evaluate(() => ({ stufe: window.__takt.stufe, art: window.__takt.zeitgeber, fas: window.__takt.einstellungen.fassung }))).toEqual({ stufe: 'selbst', art: 'kontext', fas: 'einfach' });
    expect(await lange(page)).toBe(0);
    expect(await nurMelodie(page)).toBe(0);
    await fenster(page).locator('.ns-stopp').click();
    await einst(page).click();
    await expect(blatt(page).locator('[data-hinweis="orchester"]')).toHaveText('Nur deine Töne.');
    await waehle(page, 'b:leise');
    await expect(blatt(page).locator('[data-hinweis="orchester"]')).toHaveText('Das Orchester spielt das Original leise im Hintergrund dazu.');
    await waehle(page, 'fertig'); await klickLos(page); await warteAufLauf(page);
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => ({ stufe: window.__takt.stufe, b: window.__takt.einstellungen.begleitung }))).toEqual({ stufe: 'mitspielen', b: 'leise' });
    expect(await lange(page) + await nurMelodie(page)).toBe(1);   // genau eine lange Quelle: der Puffer der Aufnahme
    await fenster(page).locator('.ns-stopp').click();
    /* Profi: derselbe Satz ohne „das Original“ */
    await einst(page).click(); await waehle(page, 'f:profi'); await expect(blatt(page).locator('[data-hinweis="orchester"]')).toHaveText('Das Orchester spielt leise im Hintergrund mit.');
    expect(fehler).toEqual([]);
  });

  test('Begleitung: aus, leise, mittel (kein „laut“), gemerkt; mit Begleitung ist die Verstärkung der Aufnahme um mindestens 5 dB kleiner als die der eigenen Töne (leise 9, mittel 5 dB), nach dem Pegel der Aufnahme (Tabelle PEGEL); beim Schlagwerk gilt dasselbe; das Metronom (wenn eingeschaltet) liegt unter beiden', async ({ page }) => {
    test.setTimeout(120000);
    const fehler = ohneFehler(page);
    await page.addInitScript(SPION);
    await imSpiel(page);
    await oeffne(page, 'marsch', 'floete');
    await einst(page).click();
    await expect(blatt(page).locator('.nszeile [data-a^="b:"]')).toHaveText(['Aus', 'Leise', 'Mittel']);
    await expect(blatt(page).locator('[data-a="b:aus"]')).toHaveAttribute('aria-pressed', 'true');
    await waehle(page, 'metro');   // das Tippen im Takt einschalten: es soll unter der Begleitung liegen
    const ergebnisse = {};
    await waehle(page, 't:marsch');   // im vollen Tempo läuft die Aufnahme als Puffer (Verstärker lesbar); langsamer über ein Audio-Element mit volume
    for (const stufe of ['leise', 'mittel']) {
      await waehle(page, 'b:' + stufe);
      await expect(blatt(page).locator('[data-a="b:' + stufe + '"]')).toHaveAttribute('aria-pressed', 'true');
      expect((await speicher(page)).begleitungsstufe).toBe(stufe);
      await waehle(page, 'fertig'); await klickLos(page); await warteAufLauf(page);
      const vorher = await page.evaluate(() => window.__quellen.length);
      await page.keyboard.down('Space'); await page.waitForTimeout(150); await page.keyboard.up('Space');
      await page.waitForTimeout(1200);
      const alle = await page.evaluate(() => window.__quellen.slice()), q = alle.slice(vorher);   // q: was seit dem Druck startete
      const aufn = [alle.filter(x => x.dauer > 4).at(-1)].filter(Boolean), eigen = q.filter(x => x.dauer < 4 && Math.abs(x.gain - 0.9) < 1e-6);
      expect(aufn.length, stufe + ': eine Aufnahme').toBe(1); expect(eigen.length, stufe + ': eigene Töne mit der Verstärkung 0,9').toBeGreaterThan(0);
      const soll = await page.evaluate(([d, s]) => Takt.begleitGain(d, 'floete', s), [await page.evaluate(() => window.__takt.einstellungen.stueck.datei), stufe]);
      expect(aufn[0].gain).toBeCloseTo(soll, 5);   // Float32 im Verstärker
      expect(aufn[0].gain / eigen[0].gain, stufe).toBeLessThan(Math.pow(10, -5 / 20));   // mindestens 5 dB kleiner
      ergebnisse[stufe] = aufn[0].gain;
      /* das Metronom (Tippen im Takt, hier eingeschaltet) liegt deutlich unter den eigenen Tönen und unter der Begleitung (Pegel nach Verstärkung) */
      const m = await page.evaluate(([d, g]) => {
        const T = Takt, P = T.PEGEL, db = x => 20 * Math.log10(x), k = window.__takt.klicks.filter(x => x.art === 'metronom');
        const be = P.aufnahmen[d][0] + db(g), eigen = T.eigenPegel('floete') + db(T.EIGEN_GAIN);
        return { n: k.length, werte: k.map(x => ({ stark: x.stark, pegel: T.klickPegel(T.klickForm(x.klang, x.stark)) + db(x.gain) })), be, eigen };
      }, [await page.evaluate(() => window.__takt.einstellungen.stueck.datei), aufn[0].gain]);
      expect(m.n, stufe + ': das Metronom klickt, weil es eingeschaltet ist').toBeGreaterThan(0);
      for (const k of m.werte) { expect(m.eigen - k.pegel, stufe + ': mindestens 10 dB unter den eigenen Tönen').toBeGreaterThan(9.9); expect(m.be - k.pegel, stufe + ': unter der Begleitung').toBeGreaterThan(0); }
      await fenster(page).locator('.ns-stopp').click(); await einst(page).click();
    }
    expect(ergebnisse.mittel).toBeGreaterThan(ergebnisse.leise * 1.3);
    await waehle(page, 'b:aus'); await waehle(page, 'fertig'); await klickLos(page); await warteAufLauf(page);
    await page.waitForTimeout(800);
    expect(await lange(page) + await nurMelodie(page), 'aus: keine Aufnahme').toBe(2);   // die beiden Runden davor; in dieser keine neue
    expect(await page.evaluate(() => window.__takt.stufe)).toBe('selbst');
    await fenster(page).locator('.ns-stopp').click();
    /* Schlagwerk: Voreinstellung leise Begleitung, ebenfalls um mindestens 5 dB unter den eigenen Schlägen */
    await fenster(page).locator('[data-a="zu"]').first().click(); await expect(fenster(page)).toHaveCount(0);
    const n0 = await page.evaluate(() => window.__quellen.length);
    await oeffne(page, 'marsch', 'triangel');
    await einst(page).click(); await waehle(page, 't:marsch'); await waehle(page, 'fertig');
    await klickLos(page); await warteAufLauf(page);
    await page.keyboard.down('Space'); await page.waitForTimeout(100); await page.keyboard.up('Space'); await page.waitForTimeout(1200);
    const t = (await page.evaluate(() => window.__quellen.slice())).slice(n0), a2 = t.filter(x => x.dauer > 4), e2 = t.filter(x => x.dauer < 4 && Math.abs(x.gain - 0.9) < 1e-6);
    expect(a2.length).toBe(1); expect(e2.length).toBeGreaterThan(0);
    expect(a2[0].gain / e2[0].gain).toBeLessThan(Math.pow(10, -5 / 20));
    expect(fehler).toEqual([]);
  });

  test('Frage beim ersten Start: „Soll beim Spielen ein leises Tippen den Takt mitzählen?“, zwei Knöpfe, „Nein, nur einzählen“ vorgewählt; die Antwort setzt die Einstellung, sie bleibt in den Einstellungen änderbar; nach dem ersten Start kommt die Frage nicht wieder', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await oeffne(page, 'marsch', 'triangel');
    await expect(blatt(page).locator('.nsmetro .nstext')).toHaveText('Soll beim Spielen ein leises Tippen den Takt mitzählen?');
    await expect(blatt(page).locator('.nsmetro [data-a^="m:"]')).toHaveText(['Nein, nur einzählen', 'Ja, mitzählen']);
    await expect(blatt(page).locator('[data-a="m:aus"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(blatt(page).locator('[data-a="m:an"]')).toHaveAttribute('aria-pressed', 'false');
    expect((await speicher(page)).metronom).toBeUndefined();   // ohne Antwort ändert sich nichts
    await waehle(page, 'm:an');
    await expect(blatt(page).locator('[data-a="m:an"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(blatt(page).locator('[data-a="m:an"]')).toBeFocused();
    expect((await speicher(page)).metronom).toBe(true);
    await waehle(page, 'm:aus');
    expect((await speicher(page)).metronom).toBe(false);
    await waehle(page, 'm:an');
    await einst(page).click();
    await expect(blatt(page).locator('[data-a="metro"]')).toHaveAttribute('aria-pressed', 'true');   // die Antwort steht in den Einstellungen
    await waehle(page, 'metro');
    expect((await speicher(page)).metronom).toBe(false);
    await waehle(page, 'fertig');
    await klickLos(page); await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    expect(await page.evaluate(() => window.__takt.einstellungen.metronom)).toBe(false);
    await fenster(page).locator('.ns-stopp').click();
    await expect(los(page)).toBeVisible();
    await expect(blatt(page).locator('.nsmetro')).toHaveCount(0);   // die Erklärung (mit der Frage) gab es schon
    expect(fehler).toEqual([]);
  });

  test('Metronom: Voreinstellung aus (auch ein alter Stand mit klick:true), das Einzählen klickt immer, während der Runde kein Tippen; eingeschaltet je Zählzeit eines, die Eins betont; gilt auch beim Schlagwerk', async ({ page }) => {
    test.setTimeout(120000);
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await page.evaluate(() => localStorage.setItem('nuss-werkstatt-takt', JSON.stringify({ klick: true, erklaert: true, tempoWahl: { floete: 'marsch', triangel: 'marsch' } })));   // alter Stand: klick:true war die Voreinstellung
    for (const ins of ['floete', 'triangel']) {
      await oeffne(page, 'marsch', ins);
      await einst(page).click();
      await expect(blatt(page).locator('[data-a="metro"]')).toHaveAttribute('aria-pressed', 'false');
      await waehle(page, 't:marsch'); await waehle(page, 'fertig');
      if (ins === 'floete') { await einst(page).click(); await waehle(page, 'b:aus'); await waehle(page, 'fertig'); }
      await page.evaluate(() => { window.__takt.klicks.length = 0; });
      await klickLos(page); await warteAufLauf(page);
      expect(await page.evaluate(() => window.__takt.einstellungen.metronom), ins).toBe(false);
      const vor = await page.evaluate(() => ({ n: window.__takt.runde.R.vorTicks.length, k: window.__takt.klicks.filter(x => x.art === 'vor').map(x => x.stark) }));
      expect(vor.n).toBe(8); expect(vor.k, ins + ': das Einzählen klickt, die Eins betont').toEqual([true, false, false, false, true, false, false, false]);
      await page.waitForTimeout(2800);
      expect(await page.evaluate(() => window.__takt.klicks.filter(x => x.art === 'metronom').length), ins + ': während der Runde kein Tippen').toBe(0);
      await fenster(page).locator('.ns-stopp').click();
      /* eingeschaltet: je Zählzeit ein Tippen, die Eins betont */
      await einst(page).click(); await waehle(page, 'metro'); expect((await speicher(page)).metronom).toBe(true); await waehle(page, 'fertig');
      await page.evaluate(() => { window.__takt.klicks.length = 0; });
      await klickLos(page); await warteAufLauf(page);
      await page.waitForTimeout(2800);
      const m = await page.evaluate(() => { const g = window.__takt.jetzt(), R = window.__takt.runde.R; return { zaehler: R.zaehler, k: window.__takt.klicks.filter(x => x.art === 'metronom').map(x => x.stark), soll: R.ticks.filter(t => t.t <= g + .2).map(t => t.stark) }; });
      expect(m.k.length, ins + ': mindestens vier Zählzeiten').toBeGreaterThanOrEqual(4);
      expect(Math.abs(m.k.length - m.soll.length), ins + ': je Zählzeit eines').toBeLessThanOrEqual(1);
      expect(m.zaehler, ins + ': der Marsch hat vier Schläge je Takt (nach der Taktart, wie das Einzählen)').toBe(4);
      expect(m.k.slice(0, 4), ins + ': vier Klicks im ersten Takt, der erste betont').toEqual([true, false, false, false]);
      expect(m.k.slice(0, 4)).toEqual(m.soll.slice(0, 4));
      await fenster(page).locator('.ns-stopp').click();
      await einst(page).click(); await waehle(page, 'metro'); await waehle(page, 'fertig');   // wieder aus für den nächsten Durchgang
      await fenster(page).locator('[data-a="zu"]').first().click(); await expect(fenster(page)).toHaveCount(0);
    }
    expect(fehler).toEqual([]);
  });

  test('Klavier bei Tschaikowski: Selbst spielen läuft ohne Aufnahme, auch beim Marsch und beim Walzer (früher lief dort Musik mit); „Mit Orchester“ ist eine ausdrückliche Wahl', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.addInitScript(SPION);
    await imSpiel(page, 'arbeitszimmer', { ...GEFUNDEN, 'instrument:klavier': true, tsch_blatt1: true, blatt1_benannt: true });
    const o = await page.evaluate(() => RAEUME.arbeitszimmer.orte.find(x => x.spielbar));
    for (const mel of ['marsch', 'walzer']) {
      await page.evaluate(([id, m]) => { window.__weiter = false; selbstSpielenAnbieten(id, () => { window.__weiter = true; }); }, [o.id, mel]);
      await page.locator(`.ov2.spielwahl [data-mel="${mel}"]`).click();
      await fenster(page).waitFor();
      await expect(page.locator('#notenspiel-titel')).toContainText('Klavier');
      await klickLos(page); await warteAufLauf(page);
      await page.waitForTimeout(1800);
      expect(await page.evaluate(() => ({ stufe: window.__takt.stufe, art: window.__takt.zeitgeber }))).toEqual({ stufe: 'selbst', art: 'kontext' });
      expect(await lange(page), mel + ': keine lange Tonquelle').toBe(0);
      expect(await nurMelodie(page), mel + ': auch kein Audio-Element mit einem Stück').toBe(0);
      await fenster(page).locator('[data-a="zu"]').first().click();
      await page.waitForFunction(() => window.__weiter === true, null, { timeout: 15000 });   // ohne einen Druck sagt Tschaikowski nichts, das Spiel geht weiter
      await expect(fenster(page)).toHaveCount(0);
    }
    /* ausdrücklich gewählt: genau eine lange Quelle */
    await page.evaluate(([id]) => selbstSpielenAnbieten(id, () => {}), [o.id]);
    await page.locator('.ov2.spielwahl [data-mel="marsch"]').click();
    await fenster(page).waitFor();
    await einst(page).click(); await waehle(page, 'b:leise'); await waehle(page, 'fertig'); await klickLos(page); await warteAufLauf(page);
    await page.waitForTimeout(1200);
    expect(await lange(page) + await nurMelodie(page)).toBe(1);   // im Schneckentempo spielt die Aufnahme über ein Audio-Element, im vollen Tempo über einen Puffer: genau eine
    expect(fehler).toEqual([]);
  });

  for (const [titel, mel, ins, tempo, pruefe] of [
    ['Marsch, Profi: Triolen, punktierte Achtel, Sechzehntel und Pausen; Läufe im Marsch-Tempo', 'marsch', 'floete', 'marsch', async T => { expect(T.triolen).toBe(12); expect(T.achtelWerte).toContain(3); expect(T.achtelWerte).toContain(.5); expect(T.laeufe).toBeGreaterThan(0); expect(T.pausen).toBeGreaterThan(0); }],
    ['Tanz der Rohrflöten, Profi: Sechzehntel und Zweiunddreißigstel', 'rohrfloeten', 'floete', 'marsch', async T => { expect(T.achtelWerte).toContain(.5); expect(T.achtelWerte).toContain(.25); expect(T.laeufe).toBeGreaterThan(0); }],
    ['Tanz der Zuckerfee, Profi: Pausen zwischen den Noten', 'zuckerfee', 'klavier', 'spaziergang', async T => { expect(T.pausen).toBeGreaterThan(3); }],
  ]) {
    test(`${titel}: eine Runde mit künstlichen Drücken läuft bis zum Ende und wertet; Pausen und Läufe verlangen keinen Druck`, async ({ page }) => {
      test.setTimeout(150000);
      const fehler = ohneFehler(page);
      await imSpiel(page);
      await oeffne(page, mel, ins);
      await waehle(page, 'f:profi');
      await einst(page).click(); await waehle(page, 't:' + tempo); await waehle(page, 'b:leise'); await waehle(page, 'fertig');
      await klickLos(page); await warteAufLauf(page);
      const T = await page.evaluate(() => { const R = window.__takt.runde.R, n = R.noten; return { achtelWerte: [...new Set(n.map(x => Math.round(x.achtel * 1e6) / 1e6))], triolen: n.filter(x => Math.abs(x.achtel - 2 / 3) < 1e-6).length, laeufe: R.laeufe.length, pausen: R.pausen.length, koepfe: n.length, druck: n.filter(x => !x.nur).length, toene: n.filter(x => x.nur !== 'bindung').length, fassung: window.__takt.einstellungen.fassung, ende: R.ende, takt0: R.takt0, takt1: R.takt1 }; });
      expect(T.fassung).toBe('profi');
      await pruefe(T);
      expect(T.ende).toBeLessThan(40);   // eine lange Runde bleibt unter vierzig Sekunden
      await spieleRunde(page, { art: 'tastatur', grenze: 90000 });
      await expect(blatt(page).locator('.nsueber')).toContainText('Geschafft');
      const erg = await page.evaluate(() => ({ e: window.__takt.ergebnis, gedrueckt: window.__takt.letzte.gedrueckt, toene: window.__takt.toene.filter(x => x.startsWith(window.__takt.letzte.inst + '/')).length }));
      expect(erg.e.gesamt).toBe(T.druck);
      expect(erg.e.getroffen).toBe(T.druck);
      expect(erg.gedrueckt).toBe(T.druck);          // kein Druck auf Pausen, Läufe und zweite Köpfe
      expect(erg.toene).toBe(T.toene);              // aber jeder Ton klingt: auch die Läufe spielen sich selbst
      expect(fehler).toEqual([]);
    });
  }
});
