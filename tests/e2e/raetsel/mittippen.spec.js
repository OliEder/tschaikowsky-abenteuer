/* Das Notenspiel im Spiel (B18, Auftrag B): Fenster aus dem Notizbuch und an der Drehorgel, Erklärung beim ersten Mal, Runde mit Tastatur und mit Zeigerereignissen bis zum Ergebnis,
   Einstellungen, kein Scheitern (null Punkte sperren nichts, Schließen vorher ändert nichts), Telefon quer. Die Runden werden mit synthetischen Eingaben genau auf den Noten gespielt
   (hilfen/notenspiel.js über den Prüfhaken window.__takt des Kerns). Der Kern selbst: tests/werkstatt-takt.test.js und tests/e2e/werkstatt-takt.spec.js. */
const { test, expect } = require('@playwright/test');
const { ANFANG, gespeichert, klickSchutzVorbei, mitStand, ohneFehler, stand, talk } = require('../hilfen/basis');
const { spieleRunde } = require('../hilfen/notenspiel');

const FOTOS = process.env.NS_FOTOS || '';
const foto = (page, name) => FOTOS ? page.screenshot({ path: `${FOTOS}/${name}.png` }) : Promise.resolve();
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
async function ausNotizbuch(page, ins, mel) {
  await page.locator('#nbbtn').click();
  const knopf = page.locator(`.ov2.notizbuch [data-tipp="${ins}"][data-mel="${mel}"]`);
  for (let i = 0; i < 25 && !(await knopf.count()); i++) await page.locator('#nbvor').click();
  await knopf.click();
  await fenster(page).waitFor();
}
const los = page => blatt(page).locator('[data-a="los"]');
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
    await foto(page, 'drehorgel-vor-dem-start-notizbuch');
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
    await los(page).click();
    await expect(blatt(page)).toBeHidden();
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    const k = await page.evaluate(() => ({ stufe: window.__takt.stufe, e: window.__takt.einstellungen }));
    expect(k.stufe).toBe('mitspielen');
    expect(k.e.balken).toBe(true);
    expect(k.e.o.takte).toBe(99);
    expect(k.e.stueck.datei).toMatch(/walzer.*\.mp3$/);
    await foto(page, 'einzaehlen-jetzt-du');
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
    await foto(page, 'ergebnis');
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
    await expect(blatt(page).locator('.nsblase')).not.toContainText('Rassel');
    await expect(page.locator('.ov2.notenspiel .ns-knopf')).toHaveCount(2);
    await los(page).click();
    await page.waitForFunction(() => window.__takt.stufe === 'selbst');
    await warteAufLauf(page);
    await spieleRunde(page, { art: 'zeiger', grenze: 16000 });
    await foto(page, 'tamburin-zwei-knoepfe-im-kreis');
    await fenster(page).locator('.ns-stopp').click();
    await expect(blatt(page).locator('.nsueber')).toBeVisible();
    await expect(blatt(page).locator('.nstext').first()).toContainText(/Durchgang|Durchgänge/);
    expect(await page.evaluate(() => window.__takt.durchgaenge.length)).toBeGreaterThanOrEqual(1);
    await foto(page, 'tamburin-ergebnis');
    await blatt(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('Escape hält zuerst die Runde an (zurück zu „Los“), das zweite Escape schließt das Fenster', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await ausNotizbuch(page, 'triangel', 'marsch');
    await los(page).click();
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    await page.keyboard.press('Escape');
    await expect(fenster(page)).toBeVisible();
    await expect(los(page)).toBeVisible();
    expect(await phase(page)).toBe('ruhe');
    await page.keyboard.press('Escape');
    await expect(fenster(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('Fotos (nur mit NS_FOTOS): eine gehaltene Note mit Längenbalken in der Mitte der Runde (Flöte, die das Spiel noch an keiner Stelle als Notenspiel anbietet)', async ({ page }) => {
    test.skip(!FOTOS, 'nur zum Ansehen');
    await imSpiel(page);
    await page.evaluate(() => notenspielFenster({ mel: 'marsch', ins: 'floete' }));
    await los(page).click();
    await warteAufLauf(page);
    // bei der ersten langen Note die Taste halten und fotografieren
    await page.waitForFunction(() => { const T = window.__takt, g = T.jetzt(), n = T.noten.find(x => !x.kurz && x.t > g); return n && n.t - g < 0.05; });
    await page.keyboard.down('Space');
    await page.waitForTimeout(400);
    await foto(page, 'runde-mitten-drin-gehaltene-note');
    await page.keyboard.up('Space');
    await fenster(page).locator('.ns-stopp').click();
  });

  test('kein Scheitern: eine Runde ohne einen Druck endet mit Ergebnis (null Punkte), „Noch einmal“ und „Weiter“ bleiben frei und das Spiel geht weiter', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    const vorher = await gespeichert(page);
    await ausNotizbuch(page, 'becken', 'zuckerfee');
    await los(page).click();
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

  test('alle Schlaginstrumente des Notizbuchs und die Drehorgel: das Fenster öffnet, die Knöpfe stimmen (ein Knopf, das Tamburin zwei)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    for (const [ins, knoepfe] of [['triangel', 1], ['tamburin', 2], ['kleinetrommel', 1], ['becken', 1], ['drehorgel', 1]]) {
      await page.evaluate(i => notenspielFenster({ mel: 'marsch', ins: i }), ins);
      await fenster(page).waitFor();
      await expect(page.locator('.ov2.notenspiel .ns-knopf')).toHaveCount(knoepfe);
      await los(page).click();
      await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
      for (let n = 0; n < knoepfe; n++) expect((await page.locator('.ov2.notenspiel .ns-knopf').nth(n).boundingBox()).height).toBeGreaterThanOrEqual(44);
      await fenster(page).locator('[data-a="zu"]').click();
      await expect(fenster(page)).toHaveCount(0);
    }
    expect(await page.evaluate(() => nsInstrument('klavier'))).toBeNull();
    expect(fehler).toEqual([]);
  });

  test('Einstellungen: Tempo, Spielart, Längenbalken und Mitzählen; sie gelten für die nächste Runde und stehen im Speicher des Notenspiels (gemeinsam mit der Werkstatt)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await ausNotizbuch(page, 'triangel', 'marsch');
    await fenster(page).locator('[data-a="einst"]').click();
    await expect(blatt(page).locator('.nsueber')).toHaveText('Einstellungen');
    await foto(page, 'einstellungen');
    await blatt(page).locator('[data-a="t:schnecke"]').click();
    await blatt(page).locator('[data-a="m:selbst"]').click();
    await blatt(page).locator('[data-a="balken"]').click();
    await blatt(page).locator('[data-a="mitz"]').click();
    await expect(blatt(page).locator('[data-a="t:schnecke"]')).toHaveAttribute('aria-pressed', 'true');
    const sp = await speicher(page);
    expect(sp.tempoWahl.triangel).toBe('schnecke');
    expect(sp.balken).toBe(false);
    expect(sp.mitzaehlen).toBe(false);
    await blatt(page).locator('[data-a="fertig"]').click();
    await los(page).click();
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    const e = await page.evaluate(() => window.__takt.einstellungen);
    expect([e.tempo, e.stufe, e.balken, e.mitzaehlen]).toEqual(['schnecke', 'selbst', false, false]);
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
    await foto(page, 'drehorgel-vor-dem-start');
    await los(page).click();
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    expect(await page.evaluate(() => window.__takt.einstellungen.stueck.datei)).toContain('drehorgel');
    await foto(page, 'drehorgel-einzaehlen');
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
    await los(page).click();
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
        if (wann === 'nachher') { await los(page).click(); await page.waitForFunction(() => window.__takt.phase === 'einzaehlen'); }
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
        await foto(page, `telefon-${w}x${h}-${wann}`);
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
