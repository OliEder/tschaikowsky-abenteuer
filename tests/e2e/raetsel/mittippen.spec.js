/* Das Notenspiel im Spiel (B18, Auftrag B): Fenster aus dem Notizbuch und an der Drehorgel, Erklärung beim ersten Mal, Runde mit Tastatur und mit Zeigerereignissen bis zum Ergebnis,
   Einstellungen, kein Scheitern (null Punkte sperren nichts, Schließen vorher ändert nichts), Telefon quer. Die Runden werden mit synthetischen Eingaben genau auf den Noten gespielt
   (hilfen/notenspiel.js über den Prüfhaken window.__takt des Kerns). Der Kern selbst: tests/werkstatt-takt.test.js und tests/e2e/werkstatt-takt.spec.js. */
const { test, expect } = require('@playwright/test');
const { ANFANG, gespeichert, klickSchutzVorbei, mitStand, ohneFehler, stand, talk } = require('../hilfen/basis');
const { spieleRunde, messeBahn, spionTexte, gelesenTexte, kurbeln, planAus, merkeKurbel, kurbelBisLauf, merkeUebung, ueberUebung, stimmeEin } = require('../hilfen/notenspiel');

const GEFUNDEN = {};
for (const i of ['floete', 'triangel', 'tamburin', 'kleinetrommel', 'becken']) GEFUNDEN['instrument:' + i] = true;
for (const m of ['marsch', 'walzer', 'zuckerfee']) { GEFUNDEN['gehoert:' + m] = true; GEFUNDEN['kennt:' + m] = true; }
const fenster = page => page.locator('.ov2.notenspiel');
const blatt = page => page.locator('.ov2.notenspiel .nsblatt');
const speicher = page => page.evaluate(() => JSON.parse(localStorage.getItem('nuss-werkstatt-takt') || '{}'));

async function imSpiel(page, raum = 'markt', flaggen = GEFUNDEN, { uebung = true } = {}) {
  await page.goto('/index.html');
  const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
  await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...flaggen } }));
  await page.evaluate(() => { localStorage.removeItem('nuss-werkstatt-takt'); const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
  await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  if (uebung) await merkeUebung(page);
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
const klickLos = async page => { await klickSchutzVorbei(page); await los(page).click(); await ueberUebung(page); };   // dazu: Angebot „Gleich spielen“, „Schon eingestimmt“, „Los“ (die Merkzeichen setzt imSpiel; Tests zum ersten Mal: ohne)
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
      await page.evaluate(i => notenspielFenster({ mel: 'marsch', ins: i, kurbel: false }), ins);   // die Drehorgel mit einem Knopf: der Weg ohne Kurbeln (o.kurbel false)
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

  test('Einstellungen: Tempo, Spielart, Längenbalken, Tippen im Takt; sie gelten für die nächste Runde und stehen im Speicher des Notenspiels (gemeinsam mit der Werkstatt)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await ausNotizbuch(page, 'triangel', 'marsch');
    await fenster(page).locator('[data-a="einst"]').click();
    await expect(blatt(page).locator('.nsueber')).toHaveText('Einstellungen');
    await blatt(page).locator('[data-a="t:schnecke"]').click();
    await blatt(page).locator('[data-a="b:aus"]').click();
    await blatt(page).locator('[data-a="balken"]').click();
    await expect(blatt(page).locator('[data-a="metro"]')).toHaveText('Tippen im Takt');
    await expect(blatt(page).locator('[data-a="metro"]')).toHaveAttribute('aria-pressed', 'false');   // Voreinstellung aus
    await expect(blatt(page).locator('[data-a="mitz"]')).toHaveCount(0);   // das Einmessen macht das Einstimmen (immer), ein Schalter dafür entfällt
    await blatt(page).locator('[data-a="metro"]').click();
    await expect(blatt(page).locator('[data-a="metro"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(blatt(page).locator('[data-a="t:schnecke"]')).toHaveAttribute('aria-pressed', 'true');
    const sp = await speicher(page);
    expect(sp.tempoWahl.triangel).toBe('schnecke');
    expect(sp.balken).toBe(false);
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

  /* Gespräch mit Grischa: direkt in den Knoten mit takt, dann der Knopf „Im Takt drehen“ */
  async function amTaktKnopf(page) {
    await imSpiel(page, 'markt', { 'gehoert:marsch': true, 'notiert:marsch': true }, { uebung: false });
    const t = await page.evaluate(() => { for (const r of Object.values(RAEUME)) for (const o of r.orte) for (const [k, n] of Object.entries(o.knoten || {})) if (n.takt) return { ort: o.id, knoten: k, takt: n.takt }; });
    await page.evaluate(([o, k]) => { W.busy = true; gespraech({ art: 'gespraech', ort: o, knoten: k }); }, [t.ort, t.knoten]);
    await talk(page).waitFor();
    return page.locator('#taktspiel #taktoeffne');
  }

  test('Drehorgel, Kurbeln im Takt: „Im Takt drehen“ öffnet das Fenster mit vier Kurbelknöpfen (Pfeiltasten), nichts läuft von selbst; Pip bietet das Kennenlernen an; Schließen lässt das Gespräch weitergehen', async ({ page }) => {
    const fehler = ohneFehler(page);
    const auf = await amTaktKnopf(page);
    await expect(auf).toBeVisible();
    expect((await auf.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await auf.click();
    await expect(page.locator('#notenspiel-titel')).toContainText('Drehorgel');
    await expect(page.locator('.ov2.notenspiel .ns-kb')).toHaveCount(4);
    await expect(page.locator('.ov2.notenspiel .ns-kurbel.mitbild')).toHaveCount(1);   // die Orgelwand (img/szenen/drehorgel-nah.jpg) liegt hinter der Kurbel
    await expect(page.locator('.ov2.notenspiel .ns-kb .ns-kappe')).toHaveText(['↑', '←', '↓', '→']);
    await expect(page.locator('.ov2.notenspiel .ns-knopf')).toBeHidden();   // der eine Knopf der anderen Instrumente ist nicht zu sehen
    await expect(page.locator('.ov2.notenspiel .ns-info')).toContainText('kennenlernen');
    expect(await page.evaluate(() => window.__takt.kurbel.art)).toBe('angebot');
    for (const b of await page.locator('.ov2.notenspiel .ns-kb').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => window.__takt.toene.length)).toBe(0);   // nichts läuft von selbst
    await expect(page.locator('.ov2.notenspiel [data-aktion="kennenlernen"]')).toBeFocused();
    await fenster(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
    await page.waitForFunction(() => document.querySelector('#p .antw .opt') || document.querySelector('#nx'));
    while (await page.locator('#nx').count()) { await page.locator('#nx').click(); await page.waitForTimeout(40); }
    await page.locator('#gend').click();
    await expect.poll(() => page.evaluate(() => !!document.querySelector('#taktspiel')), { timeout: 5000 }).toBe(false);
    expect(fehler).toEqual([]);
  });

  test('Drehorgel: Gleich spielen, Einkurbeln, Los, mit Pfeiltasten im Takt kurbeln bis zum Ergebnis (nur Gutes: Lichter, Takte am Stück); „Noch einmal“ und das Tempo als zweiter Weg', async ({ page }) => {
    const fehler = ohneFehler(page);
    const auf = await amTaktKnopf(page);
    await auf.click();
    await merkeKurbel(page);
    await kurbelBisLauf(page);
    expect(await page.evaluate(() => window.__takt.kurbel.e0.tempo)).toBe('spaziergang');   // ruhig anfangen
    await expect(page.locator('.ov2.notenspiel .ns-licht')).toHaveCount(4);   // vier Takte, vier Lichter
    const I = await page.evaluate(() => window.__takt.kurbel.I);
    const r = await kurbeln(page, { plan: planAus(Array(16).fill(I)), nachher: 3500 });
    expect(r.spur.map(x => x.knopf)).toEqual([0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3]);
    await expect(blatt(page).locator('.nsueber')).toContainText('Geschafft', { timeout: 8000 });
    await expect(blatt(page).locator('[data-ns="kurbel-satz"]')).toContainText('am Stück im Takt');
    await expect(blatt(page)).not.toContainText(/falsch|Fehler|verpasst|leider/i);
    await expect(blatt(page).locator('.nslichter .ns-licht')).toHaveCount(4);
    // der zweite Weg: ein anderes Tempo am Ende (kein Text nennt es leichter)
    await expect(blatt(page).locator('[data-a="langsamer"]')).toHaveText('🐌 Schnecke');
    await expect(blatt(page).locator('[data-a="schneller"]')).toHaveText('⏩ Marsch');
    await blatt(page).locator('[data-a="langsamer"]').click();
    await expect.poll(() => page.evaluate(() => window.__takt.kurbel && window.__takt.kurbel.e0.tempo)).toBe('schnecke');
    expect((await speicher(page)).tempoWahl.drehorgel).toBe('schnecke');
    await fenster(page).locator('[data-a="zu"]').click();
    expect(fehler).toEqual([]);
  });

  test('Drehorgel: Einstellungen (Tempo, Hilfe) und Zeiger-Bedienung; wer die Kurbel nicht schafft, kann beim Schließen nichts verlieren', async ({ page }) => {
    const fehler = ohneFehler(page);
    const auf = await amTaktKnopf(page);
    await auf.click();
    await merkeKurbel(page);
    await fenster(page).locator('[data-a="einst"]').click();
    await expect(blatt(page).locator('.nsueber')).toHaveText('Einstellungen');
    await expect(blatt(page).locator('[data-a^="t:"]')).toHaveText(['Schnecke 60 %', 'Spaziergang 80 %', 'Marsch 100 %']);
    await expect(blatt(page).locator('[data-a^="s:"]')).toHaveText(['1 Mit Zählhilfe', '2 Nur die Eins', '3 Nur die Musik', '4 Schneller']);
    await blatt(page).locator('[data-a="s:2"]').click();
    await expect(blatt(page).locator('[data-a="s:2"]')).toHaveAttribute('aria-pressed', 'true');
    await blatt(page).locator('[data-a="t:schnecke"]').click();
    const sp = await speicher(page);
    expect(sp.schwerWahl.drehorgel).toBe(2); expect(sp.tempoWahl.drehorgel).toBe('schnecke');
    await blatt(page).locator('[data-a="fertig"]').click();
    await kurbelBisLauf(page);
    expect(await page.evaluate(() => [window.__takt.kurbel.e0.tempo, window.__takt.kurbel.c.stufe])).toEqual(['schnecke', 2]);
    const I = await page.evaluate(() => window.__takt.kurbel.I);
    await kurbeln(page, { plan: planAus(Array(4).fill(I)), art: 'zeiger', nachher: 200 });
    expect(await page.evaluate(() => window.__takt.kurbel.L.k)).toBe(4);
    await page.keyboard.press('Escape');   // erst die Runde anhalten, dann zeigt das Fenster „Los geht’s“
    await expect(blatt(page).locator('[data-a="los"]')).toBeVisible();
    await fenster(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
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


/* ---------- Breite der Bahn nach der kürzesten Note, Zählen mit Unterteilung (Entscheidung vom 19.12.2026 „Notenspiel, Platz und Zählen“) ---------- */
test.describe('Notenspiel im Spiel: Platz je kürzester Note und Zählen mit Unterteilung', () => {
  const profi = async (page, mel, ins, tempo) => {
    await oeffne(page, mel, ins);
    await waehle(page, 'f:profi');
    await einst(page).click(); await waehle(page, 't:' + tempo); await waehle(page, 'fertig');
  };
  for (const [titel, mel, ins, tempo] of [['Tanz der Rohrflöten (Sechzehntel)', 'rohrfloeten', 'floete', 'schnecke'], ['Marsch (Triolen und Pausen)', 'marsch', 'floete', 'schnecke'], ['Marsch im vollen Tempo (Läufe)', 'marsch', 'floete', 'marsch']]) {
    for (const [breite, hoehe] of [[1180, 820], [1024, 768], [1440, 900], [844, 390]]) {   // Tablet quer und Rechner zuerst; das Telefon (844×390) muss funktionieren, darf aber kleiner und enger sein
      test(`${titel}, Profi, ${breite}×${hoehe}: zu keinem Zeitpunkt liegen zwei zu drückende Köpfe zugleich im Kreis; mindestens ein Takt voraus; keine Überschneidung der Zeichen; die Pausen werden gezeichnet`, async ({ page }) => {
        test.setTimeout(120000);
        const fehler = ohneFehler(page);
        await page.setViewportSize({ width: breite, height: hoehe });
        await imSpiel(page);
        await profi(page, mel, ins, tempo);
        await klickLos(page); await warteAufLauf(page);
        const M = await messeBahn(page);
        expect(M.amMeisten, 'Drücke, deren Mitte zugleich im Kreis liegt').toBeLessThanOrEqual(1);
        expect(M.kleinsterAbstand).toBeGreaterThanOrEqual(2 * M.kreis * (1 + 0.4 / 3.1) - 1e-6);   // Kreisdurchmesser plus Rand (0,4 A)
        const telefon = hoehe < 500;
        expect(M.zaehlzeitenVoraus).toBeGreaterThanOrEqual(1.97);                 // mindestens zwei Zählzeiten voraus
        expect(M.takteVoraus).toBeGreaterThanOrEqual(telefon ? 0.98 : 0.5);        // Tablet und Rechner: die Noten bleiben groß, der Vorausblick darf bis auf einen halben Takt sinken
        expect(M.ueberschneidungen).toEqual([]);
        expect(M.A).toBeGreaterThanOrEqual(telefon ? 9 : 19.5);                    // Tablet und Rechner: Kreis (3,1 A) mindestens 60 Pixel, Kopf mindestens 30 Pixel breit
        if (!telefon && mel === 'rohrfloeten') expect(M.takteVoraus).toBeGreaterThanOrEqual(0.98);
        /* gleich im Lauf: dieselbe Zählung an den Köpfen, wie sie die Bahn wirklich zeigt (Zeit der Runde, Pixel je Sekunde aus der Lage) */
        const live = await page.evaluate(() => new Promise((fertig) => {
          const T = window.__takt, t0 = performance.now(); let meist = 0, bilder = 0;
          const schritt = () => {
            const R = T.runde && T.runde.R, L = T.lage; if (!R || !L) return fertig({ meist, bilder });
            const g = T.jetzt(), rr = L.A * Takt.kreisRadiusA(1); let c = 0;
            for (const n of R.noten) if (!n.nur && Math.abs(n.t - g) * L.pps < rr) c++;
            meist = Math.max(meist, c); bilder++;
            if (performance.now() - t0 > 3500) return fertig({ meist, bilder });
            requestAnimationFrame(schritt);
          }; requestAnimationFrame(schritt);
        }));
        expect(live.bilder).toBeGreaterThan(20);
        expect(live.meist).toBeLessThanOrEqual(1);
        /* Pausen: die Zeichen stehen auf der Fläche (dunkle Punkte im Kasten der Pause), sobald die Pause im Bild ist */
        const pausen = await page.evaluate(() => window.__takt.runde.R.pausen.filter((p) => !p.ganz).length);
        if (mel === 'marsch') {
          expect(pausen).toBeGreaterThan(3);
          await page.evaluate(() => { const T = window.__takt; T.__ziel = T.runde.R.pausen.find((p) => p.t > T.jetzt() + 1.2 && !p.ganz); });
          await page.waitForFunction(() => { const T = window.__takt; return T.jetzt() >= T.__ziel.t - 0.45 * (T.runde.R.vor / 2); }, null, { timeout: 40000 });
          const dunkel = await page.evaluate(() => {
            const T = window.__takt, L = T.lage, S = T.runde, p = T.__ziel, k = S.R.pausen.indexOf(p), q = L.pausen[k], c = document.querySelector('.ns-wurzel canvas'), d = window.devicePixelRatio || 1;
            const R = S.R, ticks = R.vorTicks.concat(R.ticks); let g = T.jetzt();
            if (matchMedia('(prefers-reduced-motion: reduce)').matches) { g = ticks[0].t; for (const k of ticks) if (k.t <= T.jetzt()) g = k.t; }   // bei reduzierter Bewegung springt die Bahn von Zählzeit zu Zählzeit (ruhig)
            const cx = (L.xk + (q.ta - g) * L.pps + q.ox * L.A), cy = L.cy + q.py * L.A;
            const x0 = Math.max(0, Math.round((cx - 0.5 * L.A) * d)), y0 = Math.round((cy - 1.2 * L.A) * d), w = Math.round(L.A * d), h = Math.round(2.4 * L.A * d);
            const im = c.getContext('2d').getImageData(x0, y0, w, h).data; let n = 0;
            for (let i = 0; i < im.length; i += 4) if (im[i + 3] > 200 && im[i] < 90 && im[i + 1] < 80 && im[i + 2] < 70) n++;
            return { n, cx };
          });
          expect(dunkel.cx).toBeGreaterThan(0);
          expect(dunkel.n, 'dunkle Punkte im Kasten der Pause').toBeGreaterThan(10);
        }
        expect(fehler).toEqual([]);
      });
    }
  }

  test('Zählen mit Unterteilung: die Silben passen zur Fassung (Marsch Profi: te, und, tri, o; einfach: nur die Hauptzählzeiten, auf Wunsch „und“); „Zählen anzeigen“ in den Einstellungen schaltet um und wird je Fassung gemerkt; die Zeile steht über den Noten', async ({ page }) => {
    test.setTimeout(120000);
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await oeffne(page, 'marsch', 'floete');
    await expect(blatt(page).locator('[data-hinweis="zaehlen"]')).toHaveCount(0);   // einfach: wie bisher nur die Hauptzählzeiten
    await waehle(page, 'f:profi');
    const satz = await page.evaluate(() => Takt.zaehlSatz(Takt.katalogFassung(KATALOG.melodien.marsch, 'profi')).text);
    await expect(blatt(page).locator('[data-hinweis="zaehlen"]')).toHaveText(satz);
    expect(satz).toMatch(/eins te und te, zwei te und te/);
    expect(satz).toMatch(/tri o/);
    await einst(page).click();
    await expect(blatt(page).locator('[data-a="zaehl"]')).toHaveText('Zählen anzeigen');
    await expect(blatt(page).locator('[data-a="zaehl"]')).toHaveAttribute('aria-pressed', 'true');   // Profi: an
    await waehle(page, 'f:einfach');
    await expect(blatt(page).locator('[data-a="zaehl"]')).toHaveAttribute('aria-pressed', 'false'); // einfach: aus
    await waehle(page, 'f:profi'); await waehle(page, 'fertig');
    await spionTexte(page);
    await klickLos(page); await warteAufLauf(page);
    await page.waitForFunction(() => ['te', 'tri', 'o', '4'].every((w) => window.__texte.has(w)), null, { timeout: 60000 });   // die Silben stehen nur über Noten: es dauert, bis alle einmal im Bild waren (im Marsch stehen die Sechzehntel auf „te“, nie auf „und“)
    let t = await gelesenTexte(page);
    for (const w of ['te', 'tri', 'o', '1', '2', '3', '4']) expect(t, w).toContain(w);
    /* die Zeile mit Zahlen und Silben steht über den Notenlinien (Höhe vor den Noten) und ist nicht höher als die Fläche */
    const zeile = await page.evaluate(() => { const L = window.__takt.lage; return { yn: L.yn, oben: L.cy - 2 * L.A, h: L.h }; });
    expect(zeile.yn).toBeLessThan(zeile.oben);
    expect(zeile.yn).toBeGreaterThan(0);
    t = await gelesenTexte(page);
    expect(t).toContain('tri'); expect(t).toContain('o');
    expect(t).not.toContain('und');   // über den Pausen und den Achteln auf den Zählzeiten steht nichts
    /* abschalten: keine Silben mehr, die Zahlen bleiben */
    await fenster(page).locator('[data-a="zu"]').click();
    await expect(fenster(page)).toHaveCount(0);
    await oeffne(page, 'marsch', 'floete');
    await einst(page).click(); await waehle(page, 'zaehl');
    await expect(blatt(page).locator('[data-a="zaehl"]')).toHaveAttribute('aria-pressed', 'false');
    expect((await speicher(page)).zaehlenWahl).toEqual({ profi: false });
    await waehle(page, 'fertig');
    await expect(blatt(page).locator('[data-hinweis="zaehlen"]')).toHaveCount(0);
    await spionTexte(page);
    await klickLos(page); await warteAufLauf(page);
    await page.waitForTimeout(1500);
    t = await gelesenTexte(page);
    expect(t).not.toContain('te'); expect(t).not.toContain('und');
    for (const w of ['1', '2', '3', '4']) expect(t).toContain(w);
    /* einfach auf Wunsch: Marsch einfach hat Achtel nur auf den Zählzeiten und Pausen dazwischen: nur Zahlen, nie eine Silbe über einer Pause; die Wahl gilt nur für die Fassung, in der sie gemacht wurde */
    await fenster(page).locator('[data-a="zu"]').click();
    await oeffne(page, 'marsch', 'floete');
    await waehle(page, 'f:einfach');
    await einst(page).click(); await waehle(page, 'zaehl'); await waehle(page, 'fertig');
    expect((await speicher(page)).zaehlenWahl).toEqual({ profi: false, einfach: true });
    await spionTexte(page);
    await klickLos(page); await warteAufLauf(page);
    await page.waitForTimeout(1500);
    t = await gelesenTexte(page);
    expect(t).not.toContain('und'); expect(t).not.toContain('te'); expect(t).not.toContain('tri'); expect(t).toContain('3');
    expect(await page.evaluate(() => window.__takt.runde.R.silben.every((s) => s.gross))).toBe(true);
    expect(fehler).toEqual([]);
  });

  test('Tippen im Takt und Einzählen klicken nur die Hauptzählzeiten, nie die Silben der Unterteilung (Marsch, Profi mit Sechzehnteln)', async ({ page }) => {
    test.setTimeout(120000);
    const fehler = ohneFehler(page);
    await imSpiel(page);
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nuss-werkstatt-takt') || '{}'); s.metronom = true; s.erklaert = true; s.metronomGefragt = true; localStorage.setItem('nuss-werkstatt-takt', JSON.stringify(s)); });
    await oeffne(page, 'marsch', 'floete');
    await waehle(page, 'f:profi');
    await klickLos(page); await warteAufLauf(page);
    await page.waitForFunction(() => { const T = window.__takt; return T.jetzt() > T.runde.R.vor * 1.2; }, null, { timeout: 30000 });
    const k = await page.evaluate(() => {
      const T = window.__takt, R = T.runde.R, g = T.jetzt(), vor = T.klicks.filter((x) => x.art === 'vor'), met = T.klicks.filter((x) => x.art === 'metronom');
      return { vor: vor.length, met: met.length, zaehler: R.zaehler, silben: R.silben.length, ticksBisJetzt: R.ticks.filter((x) => x.t <= g + 0.2).length, starkVor: vor.filter((x) => x.stark).length, starkMet: met.filter((x) => x.stark).length };
    });
    expect(k.vor).toBe(2 * k.zaehler);       // zwei Takte, ein Klick je Hauptzählzeit
    expect(k.starkVor).toBe(2);
    expect(k.met).toBeLessThanOrEqual(k.ticksBisJetzt);
    expect(k.met).toBeGreaterThanOrEqual(k.ticksBisJetzt - 1);
    expect(k.silben).toBeGreaterThan(k.ticksBisJetzt * 2);   // es gäbe viel mehr Silben als Klicks
    expect(fehler).toEqual([]);
  });
});
