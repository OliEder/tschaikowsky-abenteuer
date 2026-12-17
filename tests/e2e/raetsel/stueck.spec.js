/* Rätselart „Welches Stück passt?“ (Stück) */
const { test, expect } = require('@playwright/test');
const { KAT, MEL_CLIPS, fehltDatei, gespeichert, imAbschnitt, inTasche, karte, marktStand, mitStand, nimm, ohneFehler, ort, sagt, spricht, stand, talk } = require('../hilfen/basis');
const A = m => KAT.melodien[m].ausschnitt;
/* Seit K20 hat das Klavier kein Rätsel „Welches Stück passt?“ mehr; die Art bleibt erlaubt und die Ansicht dafür bestehen.
   Diese Tests legen die alte Fassung des Klaviers als Testdaten an (wie bis K19). */
const altesKlavier = page => page.evaluate(() => {
  const o = RAEUME.arbeitszimmer.orte, i = o.findIndex(x => x.id === 'klavier');
  o[i] = { id: 'klavier', art: 'raetsel', x: o[i].x, y: o[i].y, cap: 'Klavier', mit: 'notenblatt', flagge: 'klavier_gespielt', braucht: ['gehoert:marsch', 'gehoert:walzer', 'gehoert:zuckerfee'],
    sperrgrund: 'T|Ich würde dir gern etwas vorspielen. Aber noch ist die Zeit dafür nicht reif.',
    raetsel: { passt: 'walzer', optionen: ['marsch', 'walzer', 'zuckerfee'], why: 'P|Vergleiche die Noten mit dem Klang. Summ die Melodie noch einmal und zähl mit, wie viele Schläge ein Takt hat!' },
    nach: ['T|Richtig, das war der Blumenwalzer! Nun gehört das Blatt auf das Notenpult.'] };
  zeigeRaum();
});

test.describe('Rätsel „Welches Stück passt?“', () => {
  const nbk = page => page.locator('#nbbtn');
  const nb = page => page.locator('.ov2.notizbuch');
  const gehoert = (...ids) => Object.fromEntries(ids.map(i => ['gehoert:' + i, true]));
  const ALLE = gehoert('marsch', 'walzer', 'zuckerfee');
  const passt = page => page.locator('#p .passt');
  const spielKnoepfe = page => passt(page).locator('.kl [data-clip]');
  const waehlKnoepfe = page => passt(page).locator('.kl .opt');
  const mp3 = c => `audio/${c}.mp3`;
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await altesKlavier(page);
  }
  const klavierStand = (zusatz = {}) => stand({ raum: 'arbeitszimmer', pos: [26, 92], tasche: ['notenblatt'], flaggen: ALLE, ...zusatz });
  /* das Notenblatt in der Leiste wählen und das Klavier antippen */
  async function amKlavier(page, welt = klavierStand()) {
    await starte(page, welt);
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
  }
  /* die Reihenfolge der Klänge als Dateinamen, so wie sie in den Knöpfen 1 bis n stehen */
  const reihe = page => spielKnoepfe(page).evaluateAll(l => l.map(b => b.dataset.clip));
  const aktuellerKlang = page => page.evaluate(() => mu.src);
  /* Reihenfolge fest vorgeben: Math.random liefert immer denselben Wert */
  const zufall = (page, wert) => page.addInitScript(w => { Math.random = () => w; }, wert);
  const richtigerKnopf = async page => (await reihe(page)).indexOf(A('walzer'));

  test('das Klavier mit gewähltem Notenblatt zeigt Notenbild, drei Klänge ohne Namen und die Frage', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    await expect(page.locator('#p .q')).toContainText('Welcher Klang passt zu den Noten?');
    const bild = passt(page).locator('svg.noten');
    await expect(bild).toHaveCount(1);
    await expect(bild).toHaveAttribute('aria-label', 'Notenbild im 3/4-Takt, 5 Noten'); // das Blatt des Blumenwalzers
    await expect(bild.locator('ellipse')).toHaveCount(5);
    const sv = await bild.boundingBox();
    expect(sv.height).toBeGreaterThanOrEqual(80);
    expect(sv.width).toBeGreaterThanOrEqual(150);
    await expect(spielKnoepfe(page)).toHaveCount(3);
    await expect(waehlKnoepfe(page)).toHaveCount(3);
    expect([...(await reihe(page))].sort()).toEqual([A('marsch'), A('walzer'), A('zuckerfee')]);
    for (let n = 0; n < 3; n++) {
      await expect(spielKnoepfe(page).nth(n)).toHaveAccessibleName(`Klang ${n + 1} anhören`);
      await expect(waehlKnoepfe(page).nth(n)).toHaveAccessibleName(`Das ist Klang ${n + 1}`);
      for (const k of [spielKnoepfe(page).nth(n), waehlKnoepfe(page).nth(n)]) {
        const b = await k.boundingBox();
        expect(b.width, `Knopf ${n + 1} breit`).toBeGreaterThanOrEqual(44);
        expect(b.height, `Knopf ${n + 1} hoch`).toBeGreaterThanOrEqual(44);
      }
    }
    // die Namen der Stücke stehen nirgends zu lesen oder in einer Beschriftung
    const sichtbar = await page.locator('#p').evaluate(p => p.innerText + ' ' + [...p.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' '));
    for (const name of ['Marsch', 'Blumenwalzer', 'Walzer', 'Zuckerfee']) expect(sichtbar, name).not.toContain(name);
    // Notizbuch-Knopf und Zurück liegen oben rechts und überdecken nichts
    await expect(nbk(page)).toBeVisible();
    await expect(page.locator('#zurueck')).toBeVisible();
    const a = await nbk(page).boundingBox(), z = await page.locator('#zurueck').boundingBox(), pz = await passt(page).boundingBox();
    expect(a.x + a.width <= z.x || z.x + z.width <= a.x).toBe(true);
    expect(pz.y).toBeGreaterThanOrEqual(Math.max(a.y + a.height, z.y + z.height) - 1);
    expect(fehler).toEqual([]);
  });

  test('ohne Notenblatt in der Hand und ohne alle drei Melodien öffnet sich das Rätsel nicht', async ({ page }) => {
    await starte(page, klavierStand());
    await ort(page, 'klavier').click(); // Notenblatt nicht gewählt
    await spricht(page);
    await expect(passt(page)).toHaveCount(0);
    await expect(page.locator('.world.raetsel')).toHaveCount(0);
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await altesKlavier(page);
    // mit Blatt, aber eine Melodie fehlt: das tut der Kern, die Ansicht öffnet das Rätsel nicht von selbst
    await page.evaluate(() => { W.z.flaggen = { 'gehoert:marsch': true }; });
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await spricht(page);
    await expect(passt(page)).toHaveCount(0);
  });

  test('Knopf n spielt den n-ten Klang, ein anderer Knopf löst ihn ab', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    const dateien = await reihe(page);
    for (const n of [2, 0, 1]) {
      await spielKnoepfe(page).nth(n).click();
      expect(await aktuellerKlang(page)).toContain(mp3(dateien[n]));
    }
    // Hören ist kein Raten: es verändert nichts am Rätsel
    await expect(passt(page).locator('.opt.bad, .opt.ok')).toHaveCount(0);
    await expect(page.locator('#nx')).toHaveCount(0);
    expect((await gespeichert(page)).flaggen.klavier_gespielt).toBeUndefined();
    expect(fehler).toEqual([]);
  });

  test('falsche Wahl: freundlicher Hinweis ohne Verraten, der Knopf ist markiert, das Rätsel bleibt offen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    const r = await richtigerKnopf(page), falsch = r === 0 ? 1 : 0;
    await spielKnoepfe(page).nth(r).click(); // ein Klang läuft
    await page.evaluate(() => { window.__pausen = 0; const o = mu.pause.bind(mu); mu.pause = () => { window.__pausen++; return o(); }; });
    await waehlKnoepfe(page).nth(falsch).click();
    expect(await page.evaluate(() => window.__pausen)).toBeGreaterThanOrEqual(1); // die Wahl hält den Klang an
    await expect(waehlKnoepfe(page).nth(falsch)).toHaveClass(/shake/);
    await expect(waehlKnoepfe(page).nth(falsch)).toHaveClass(/bad/);
    await expect(waehlKnoepfe(page).nth(falsch)).toBeDisabled();
    await expect(waehlKnoepfe(page).nth(falsch)).toHaveAccessibleName(`Klang ${falsch + 1}: nicht richtig`);
    await expect(waehlKnoepfe(page).nth(r)).not.toHaveClass(/ok|bad/);
    await expect(waehlKnoepfe(page).nth(r)).toBeEnabled();
    await expect(page.locator('#fb')).toContainText('Vergleiche die Noten mit dem Klang');
    for (const verrat of ['Walzer', 'Marsch', 'Zuckerfee', 'richtig ist']) await expect(page.locator('#fb')).not.toContainText(verrat);
    await expect(page.locator('#nx')).toHaveCount(0);
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    const s = await gespeichert(page);
    expect(s.flaggen.klavier_gespielt).toBeUndefined();
    expect(s.erledigt['arbeitszimmer.klavier']).toBeUndefined();
    expect(s.tasche).toContain('notenblatt');
    // der Klang lässt sich weiter anhören, auch beim abgelehnten Knopf
    await spielKnoepfe(page).nth(falsch).click();
    expect(await aktuellerKlang(page)).toContain(mp3((await reihe(page))[falsch]));
    // ein Klick auf den schon abgelehnten Knopf ändert nichts
    await waehlKnoepfe(page).nth(falsch).click({ force: true });
    await expect(page.locator('#nx')).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('bei reduzierter Bewegung wackelt der falsche Knopf nicht', async ({ page }) => {
    await amKlavier(page);
    const falsch = (await richtigerKnopf(page)) === 0 ? 1 : 0;
    await waehlKnoepfe(page).nth(falsch).click();
    expect(await waehlKnoepfe(page).nth(falsch).evaluate(b => getComputedStyle(b).animationName)).toBe('none');
  });

  test('richtige Wahl: Knopf grün, alle Wahl-Knöpfe gesperrt, erst dann zählt das Rätsel; Weiter bringt die Erzählung und erledigt das Klavier', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    const r = await richtigerKnopf(page);
    await waehlKnoepfe(page).nth(r).click();
    await expect(waehlKnoepfe(page).nth(r)).toHaveClass(/ok/);
    await expect(waehlKnoepfe(page).nth(r)).toHaveAccessibleName(`Klang ${r + 1}: richtig`);
    for (let n = 0; n < 3; n++) await expect(waehlKnoepfe(page).nth(n)).toBeDisabled();
    await expect(passt(page).locator('.opt.bad')).toHaveCount(0);
    await expect(page.locator('#p .fb')).toContainText('Richtig!');
    await expect(page.locator('#nx')).toBeVisible();
    await expect(page.locator('#nx')).toBeFocused(); // der Fokus geht nicht verloren
    await expect(page.locator('#zurueck')).toBeHidden();
    // Hören bleibt möglich
    await spielKnoepfe(page).nth(0).click();
    await page.locator('#nx').click();
    await expect(talk(page)).toBeVisible();
    await expect(sagt(page)).toContainText(KAT.melodien.walzer.name);
    await spricht(page);
    await expect(page.locator('.world.raetsel')).toHaveCount(0);
    await expect(passt(page)).toHaveCount(0);
    await expect(ort(page, 'klavier')).toHaveClass(/done/);
    const s = await gespeichert(page);
    expect(s.flaggen.klavier_gespielt).toBe(true);
    expect(s.erledigt['arbeitszimmer.klavier']).toBe(true);
    expect(fehler).toEqual([]); // das Notenpult hat seit K20 einen eigenen Ablauf (Tests „Notenpult (A17a)“)
  });

  test('erst falsch, dann richtig, und beim ersten Versuch richtig: beide lösen, jeweils genau einmal', async ({ page }) => {
    await amKlavier(page);
    const r = await richtigerKnopf(page), falsche = [0, 1, 2].filter(n => n !== r);
    for (const f of falsche) {
      await waehlKnoepfe(page).nth(f).click();
      await expect(waehlKnoepfe(page).nth(f)).toHaveClass(/bad/);
    }
    await expect(page.locator('#nx')).toHaveCount(0);
    await waehlKnoepfe(page).nth(r).click();
    await expect(page.locator('#nx')).toHaveCount(1);
    // der Hinweis ist nach dem Lösen weg
    await expect(page.locator('#fb .bub')).toHaveCount(0);
    // die Sterne stiegen einmal: kein zweites Lösen durch doppelte Klicks
    const st = await page.evaluate(() => P.st);
    await waehlKnoepfe(page).nth(r).click({ force: true });
    await waehlKnoepfe(page).nth(falsche[0]).click({ force: true });
    expect(await page.evaluate(() => P.st)).toBe(st);
    await expect(page.locator('#p .fb')).toHaveCount(1);
    await expect(page.locator('#nx')).toHaveCount(1);
  });

  test('die Reihenfolge hängt vom Zufall ab, bleibt aber nach „Zurück zum Raum“ gleich', async ({ page }) => {
    await zufall(page, 0.99);
    await amKlavier(page);
    expect(await reihe(page)).toEqual([A('walzer'), A('zuckerfee'), A('marsch')]); // ähnliches Stück gleich hinter dem richtigen: nur im festen Zufall
    // Zurück in den Raum und wieder hinein: gleiche Nummern, auch wenn der Zufall jetzt anders wäre
    await page.evaluate(() => { Math.random = () => 0; });
    for (let i = 0; i < 3; i++) {
      await page.locator('#zurueck').click();
      await expect(passt(page)).toHaveCount(0);
      await nimm(page, 'notenblatt');
      await ort(page, 'klavier').click();
      await passt(page).waitFor();
      expect(await reihe(page), `Durchgang ${i}`).toEqual([A('walzer'), A('zuckerfee'), A('marsch')]);
    }
    // eine falsche Wahl und das Notizbuch ändern die Reihenfolge ebenfalls nicht
    await waehlKnoepfe(page).nth(1).click();
    await nbk(page).click();
    await page.keyboard.press('Escape');
    expect(await reihe(page)).toEqual([A('walzer'), A('zuckerfee'), A('marsch')]);
  });

  test('anderer Zufall, andere Reihenfolge: die richtige Antwort steht nicht immer an derselben Stelle', async ({ page }) => {
    await zufall(page, 0);
    await amKlavier(page);
    expect(await reihe(page)).toEqual([A('zuckerfee'), A('marsch'), A('walzer')]);
  });

  test('Zurück zum Raum: Leiste und Klavier sind wieder frei, nichts ist gelöst', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    await page.locator('#zurueck').click();
    await expect(passt(page)).toHaveCount(0);
    await expect(page.locator('.world.raetsel')).toHaveCount(0);
    expect(await inTasche(page, 'notenblatt')).toBe(true);
    await expect(ort(page, 'klavier')).not.toHaveClass(/done/);
    expect((await gespeichert(page)).flaggen.klavier_gespielt).toBeUndefined();
    expect(fehler).toEqual([]);
  });

  test('Tastatur: Ziffer n spielt Klang n und stellt den Fokus auf „Das ist Klang n“, Enter wählt; fremde Ziffern tun nichts', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    const dateien = await reihe(page);
    for (const n of [2, 1, 3]) {
      await page.keyboard.press(String(n));
      expect(await aktuellerKlang(page), `Ziffer ${n}`).toContain(mp3(dateien[n - 1]));
      await expect(waehlKnoepfe(page).nth(n - 1)).toBeFocused();
    }
    const vorher = await aktuellerKlang(page);
    await page.evaluate(() => { window.__plays = 0; const o = mu.play.bind(mu); mu.play = () => { window.__plays++; return o(); }; });
    for (const k of ['4', '0', '9', 'a']) await page.keyboard.press(k);
    for (const k of ['Control+1', 'Alt+2', 'Meta+3', 'Shift+1']) await page.keyboard.press(k);
    expect(await page.evaluate(() => window.__plays)).toBe(0); // weder fremde Ziffern noch Tasten mit Umschalter
    expect(await aktuellerKlang(page)).toBe(vorher);
    await expect(waehlKnoepfe(page).nth(2)).toBeFocused();
    // Ziffer, dann Enter wählt genau diesen Klang
    const r = await richtigerKnopf(page);
    await page.keyboard.press(String(r + 1));
    await page.keyboard.press('Enter');
    await expect(waehlKnoepfe(page).nth(r)).toHaveClass(/ok/);
    await expect(page.locator('#nx')).toBeFocused();
    expect(fehler).toEqual([]);
  });

  test('Tastatur: nach einer falschen Wahl landet der Fokus nicht im Leeren, Ziffer auf den abgelehnten Klang spielt ihn', async ({ page }) => {
    await amKlavier(page);
    const r = await richtigerKnopf(page), f = r === 0 ? 1 : 0;
    await page.keyboard.press(String(f + 1));
    await page.keyboard.press('Enter');
    await expect(waehlKnoepfe(page).nth(f)).toHaveClass(/bad/);
    expect(await page.evaluate(() => document.activeElement !== document.body && !!document.activeElement.closest('#p'))).toBe(true);
    await page.locator('#zurueck').focus(); // der Fokus liegt woanders: die Ziffer holt ihn auf den Hör-Knopf des abgelehnten Klangs
    await page.keyboard.press(String(f + 1));
    expect(await aktuellerKlang(page)).toContain(mp3((await reihe(page))[f]));
    await expect(spielKnoepfe(page).nth(f)).toBeFocused();
  });

  test('Tastatur: Tab erreicht alle Knöpfe des Rätsels, auch Notizbuch und Zurück', async ({ page }) => {
    await amKlavier(page);
    const erreicht = new Set();
    await page.evaluate(() => document.activeElement.blur());
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      erreicht.add(await page.evaluate(() => { const e = document.activeElement; return e ? (e.id || e.getAttribute('aria-label') || e.className) : ''; }));
    }
    for (const n of [1, 2, 3]) { expect(erreicht, `Klang ${n}`).toContain(`Klang ${n} anhören`); expect(erreicht, `Wahl ${n}`).toContain(`Das ist Klang ${n}`); }
    expect(erreicht).toContain('zurueck');
    expect(erreicht).toContain('nbbtn');
  });

  test('Notizbuch im Rätsel: Seite dahinter gesperrt, Ziffern und Escape erreichen das Rätsel nicht, danach unverändert', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page, klavierStand({ flaggen: { ...ALLE, 'kennt:marsch': true } }));
    const reihe0 = await reihe(page), klang0 = await aktuellerKlang(page);
    await nbk(page).click();
    await expect(nb(page)).toBeVisible();
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    // die Titel so, wie das Notizbuch sie laut Daten zeigt (seit K20 kennt das Kind die Namen gehörter Melodien)
    const inh = nb(page).locator('[role="tabpanel"]');
    await expect(inh).toBeVisible();
    for (const t of await page.evaluate(() => WELT.notizbuch(W.z, KATALOG, RAEUME).melodien.map(m => m.titel))) expect(await imAbschnitt(page, `.mel > b:text-is("${t}")`), t).toBe(1);
    for (const k of ['1', '2', '3']) await page.keyboard.press(k);
    await page.locator('.ov2.notizbuch .buchbild').click({ position: { x: 3, y: 3 } });
    for (const k of ['1', '2', '3', 'Enter']) await page.keyboard.press(k);
    expect(await aktuellerKlang(page)).toBe(klang0); // kein Klang aus dem Rätsel
    await expect(passt(page).locator('.opt.bad, .opt.ok')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(nb(page)).toHaveCount(0);
    await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    await expect(nbk(page)).toBeFocused();
    await expect(passt(page)).toHaveCount(1);
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    expect(await reihe(page)).toEqual(reihe0);
    // und die Ziffern gehören dem Rätsel wieder
    await page.keyboard.press('2');
    expect(await aktuellerKlang(page)).toContain(mp3(reihe0[1]));
    expect(fehler).toEqual([]);
  });

  test('nach dem Rätsel reagieren Ziffern nirgends mehr, auch nicht nach „Zurück zum Raum“ und nach dem erneuten Öffnen nur einmal', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    await page.locator('#zurueck').click();
    const vorher = await aktuellerKlang(page);
    for (const k of ['1', '2', '3']) await page.keyboard.press(k);
    expect(await aktuellerKlang(page)).toBe(vorher);
    // erneut öffnen: eine Ziffer startet den Klang genau einmal (Zähler an Audio.play)
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
    await page.evaluate(() => { window.__plays = 0; const o = mu.play.bind(mu); mu.play = () => { window.__plays++; return o(); }; });
    await page.keyboard.press('1');
    expect(await page.evaluate(() => window.__plays)).toBe(1);
    expect(fehler).toEqual([]);
  });

  test('wird das Spiel im Rätsel verlassen, bleibt kein Tastenhörer zurück', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    await page.evaluate(() => { window.__plays = 0; const o = mu.play.bind(mu); mu.play = () => { window.__plays++; return o(); }; });
    await page.evaluate(() => draw()); // zurück zur Übersicht
    await expect(page.locator('#weltgo')).toBeVisible();
    for (const k of ['1', '2', '3']) await page.keyboard.press(k);
    expect(await page.evaluate(() => window.__plays)).toBe(0);
    expect(fehler).toEqual([]);
  });

  test('Summen: ohne Datei kein Knopf (das Spiel stockt nicht), mit Datei ein Knopf „Summen“, der spielt', async ({ page }) => {
    const summen = KAT.melodien.walzer.summen;
    await fehltDatei(page, 'audio/' + summen + '.mp3'); // die Summen-Datei fällt gezielt aus
    await amKlavier(page);
    await page.waitForTimeout(600);
    await expect(passt(page).locator(`[data-clip="${summen}"]`)).toHaveCount(0);
    await expect(spielKnoepfe(page)).toHaveCount(3);
    await page.unrouteAll(); // jetzt die echte Datei
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await altesKlavier(page);
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    const s = passt(page).locator(`.blatt [data-clip="${summen}"]`);
    await expect(s).toHaveCount(1);
    await expect(s).toHaveText(/summe/i);
    const b = await s.boundingBox();
    expect(b.height).toBeGreaterThanOrEqual(44);
    await s.click();
    expect(await aktuellerKlang(page)).toContain('audio/' + summen + '.mp3');
    // der Summen-Knopf zählt nicht als Klang-Knopf und beeinflusst die Nummern nicht
    await expect(spielKnoepfe(page)).toHaveCount(3);
  });

  test('ein beschädigtes Notenbild stört das Rätsel nicht: es bleibt lösbar', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, klavierStand());
    await page.evaluate(() => { KATALOG.melodien.walzer.takt = 'kaputt'; });
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
    await expect(passt(page).locator('svg.noten')).toHaveCount(0);
    await expect(spielKnoepfe(page)).toHaveCount(3);
    await waehlKnoepfe(page).nth(await richtigerKnopf(page)).click();
    await expect(page.locator('#nx')).toBeVisible();
    expect(fehler).toEqual([]);
  });

  test('Namen in den Beschriftungen kommen nur als Text an: Tags in Melodiedaten laufen nicht', async ({ page }) => {
    await starte(page, klavierStand());
    await page.evaluate(() => { KATALOG.melodien.marsch.ausschnitt = 'nk/marsch"><img src=x onerror="window.__xss=1">'; });
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    await expect(passt(page).locator('img')).toHaveCount(0);
  });

  test('„Neu beginnen“ mischt neu: die Reihenfolge gilt nur für ein Spielen', async ({ page }) => {
    await zufall(page, 0.99);
    await amKlavier(page);
    expect(await reihe(page)).toEqual([A('walzer'), A('zuckerfee'), A('marsch')]);
    await page.evaluate(() => { Math.random = () => 0; startWelt(); });
    await page.locator('#sc').waitFor();
    await altesKlavier(page);
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
    expect(await reihe(page)).toEqual([A('zuckerfee'), A('marsch'), A('walzer')]);
  });

  test('kaputte Daten (unbekanntes Stück): kein Absturz, die Geschichte geht weiter statt das Kind festzuhalten', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, klavierStand());
    await page.evaluate(() => { delete KATALOG.melodien.walzer; });
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await talk(page).waitFor();
    await expect(passt(page)).toHaveCount(0);
    await spricht(page);
    await expect(page.locator('.world.raetsel')).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  for (const [b, h] of [[1100, 700], [812, 375], [568, 320], [375, 667]]) {
    test(`Darstellung ${b}×${h}: nichts läuft über, Knöpfe mindestens 44 px, alles ohne Scrollen, auch mit Hinweis und nach dem Lösen`, async ({ page }) => {
      await page.setViewportSize({ width: b, height: h });
      // Hochformat ist nur mit „trotzdem spielen“ (body.anyway) bedienbar, sonst liegt die Drehen-Bitte darüber
      if (h > b) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.body.classList.add('anyway')));
      await amKlavier(page);
      const mass = () => page.evaluate(() => {
        const r = e => { const x = e.getBoundingClientRect(); return { n: e.getAttribute('aria-label') || e.id || e.className, h: x.height, w: x.width, t: x.top, b: x.bottom, l: x.left, r: x.right }; };
        const p = document.querySelector('#p');
        return {
          kn: [...p.querySelectorAll('button')].filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map(r),
          bild: r(p.querySelector('svg.noten')), p: r(p), fb: p.querySelector('#fb .bub') ? r(p.querySelector('#fb .bub')) : null,
          docH: document.documentElement.scrollHeight - document.documentElement.clientHeight,
          docW: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          pH: p.scrollHeight - p.clientHeight, pW: p.scrollWidth - p.clientWidth, nbk: r(document.querySelector('#nbbtn')), z: document.querySelector('#zurueck') ? r(document.querySelector('#zurueck')) : null };
      });
      const pruefe = async wann => {
        const m = await mass();
        for (const k of m.kn) {
          expect(k.h, `${wann}: ${k.n} hoch`).toBeGreaterThanOrEqual(43.5);
          expect(k.w, `${wann}: ${k.n} breit`).toBeGreaterThanOrEqual(43.5);
          expect(k.t, `${wann}: ${k.n} oben`).toBeGreaterThanOrEqual(-0.5);
          expect(k.b, `${wann}: ${k.n} unten`).toBeLessThanOrEqual(h + 0.5);
          expect(k.l, `${wann}: ${k.n} links`).toBeGreaterThanOrEqual(-0.5);
          expect(k.r, `${wann}: ${k.n} rechts`).toBeLessThanOrEqual(b + 0.5);
        }
        expect(m.docH, `${wann}: Seite scrollt`).toBeLessThanOrEqual(0);
        expect(m.docW, `${wann}: Seite scrollt seitwärts`).toBeLessThanOrEqual(0);
        expect(m.pH, `${wann}: Fenster scrollt`).toBeLessThanOrEqual(1);
        expect(m.pW, `${wann}: Fenster scrollt seitwärts`).toBeLessThanOrEqual(1);
        return m;
      };
      const m0 = await pruefe('Anfang');
      expect(m0.bild.h, 'Notenbild hoch genug').toBeGreaterThanOrEqual(h < 400 ? 60 : 80);
      // das Notenbild liegt unterhalb der Knöpfe oben rechts oder neben ihnen: nichts wird überdeckt
      const ueberdeckt = (a, c) => !(a.r <= c.l || c.r <= a.l || a.b <= c.t || c.b <= a.t);
      for (const k of m0.kn) { if (k.n !== 'zurueck' && k.n !== 'nbbtn') { expect(ueberdeckt(k, m0.nbk), `${k.n} unter Notizbuch-Knopf`).toBe(false); if (m0.z) expect(ueberdeckt(k, m0.z), `${k.n} unter Zurück`).toBe(false); } }
      expect(ueberdeckt(m0.bild, m0.nbk) || (m0.z && ueberdeckt(m0.bild, m0.z))).toBeFalsy();
      const r = await richtigerKnopf(page), f = r === 0 ? 1 : 0;
      await waehlKnoepfe(page).nth(f).click();
      await expect(page.locator('#fb .bub')).toBeVisible();
      await pruefe('falsche Wahl');
      await waehlKnoepfe(page).nth(r).click();
      await expect(page.locator('#nx')).toBeVisible();
      await pruefe('gelöst');
    });
  }
});

test.describe('Rätsel, Notizbuch und Fokus nachgebessert nach der Prüfung (A9b)', () => {
  const nbk = page => page.locator('#nbbtn');
  const nb = page => page.locator('.ov2.notizbuch');
  const panelNb = page => page.locator('.ov2.notizbuch #nbp');
  const passt = page => page.locator('#p .passt');
  const GEHOERT = { 'gehoert:marsch': true, 'gehoert:walzer': true, 'gehoert:zuckerfee': true };
  const klavierStand = (zusatz = {}) => stand({ raum: 'arbeitszimmer', pos: [26, 92], tasche: ['notenblatt'], flaggen: GEHOERT, ...zusatz });
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await altesKlavier(page);
  }
  async function amKlavier(page, welt = klavierStand()) {
    await starte(page, welt);
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
  }
  const imFenster = (page, sel) => page.evaluate(s => !!document.activeElement.closest(s), sel);

  test.describe('Rätselstärke: kein Anhören im Notizbuch (seit K26 überhaupt nicht mehr)', () => {
    test('im Rätsel zeigt das Notizbuch Notenbild und Fundort, aber keinen Anhören-Knopf; außerhalb schon; nach der Lösung wieder', async ({ page }) => {
      const fehler = ohneFehler(page);
      await amKlavier(page);
      await nbk(page).click();
      await expect(nb(page)).toBeVisible();
      expect(await imAbschnitt(page, '.mel')).toBe(3);
      expect(await imAbschnitt(page, '.mel svg.noten')).toBe(3);
      await expect(panelNb(page).locator('.mel b').first()).toContainText(await page.evaluate(() => WELT.notizbuch(W.z, KATALOG, RAEUME).melodien[0].titel));
      await expect(panelNb(page).locator(MEL_CLIPS)).toHaveCount(0);
      await expect(panelNb(page)).not.toContainText('Anhören');
      await page.keyboard.press('Escape');
      await expect(nb(page)).toHaveCount(0);
      // zurück in den Raum: auch dort kein Anhören (K26), Summen bleibt
      await page.locator('#zurueck').click();
      await expect(page.locator('.world.raetsel')).toHaveCount(0);
      await nbk(page).click();
      expect(await imAbschnitt(page, MEL_CLIPS)).toBe(0);
      expect(await imAbschnitt(page, '.mel svg.noten')).toBe(3);
      await page.keyboard.press('Escape');
      // gelöst: auch dann wieder
      await nimm(page, 'notenblatt');
      await ort(page, 'klavier').click();
      await passt(page).waitFor();
      const reihe = await passt(page).locator('.kl [data-clip]').evaluateAll(l => l.map(b => b.dataset.clip));
      await passt(page).locator('.kl .opt').nth(reihe.indexOf(A('walzer'))).click();
      await page.locator('#nx').click();
      await expect(page.locator('.world.raetsel')).toHaveCount(0);
      await nbk(page).click();
      expect(await imAbschnitt(page, MEL_CLIPS)).toBe(0);
      expect(fehler).toEqual([]);
    });

    test('auch beim Zahlenschloss gibt es im Notizbuch kein Anhören', async ({ page }) => {
      await starte(page, stand({ flaggen: GEHOERT }));
      await nbk(page).click();
      expect(await imAbschnitt(page, MEL_CLIPS)).toBe(0);
      await page.keyboard.press('Escape');
      await ort(page, 'schublade').click();
      await page.locator('#p .lockd').waitFor();
      await nbk(page).click();
      expect(await imAbschnitt(page, '.mel')).toBe(3);
      await expect(panelNb(page).locator(MEL_CLIPS)).toHaveCount(0);
    });
  });

  test.describe('G3: das Rätsel bietet nur gehörte Stücke an', () => {
    test('ein ungehörtes Stück, das dem Walzer „ähnelt“, kommt auch beim Auffüllen nicht in die Klänge', async ({ page }) => {
      const fehler = ohneFehler(page);
      await starte(page, klavierStand({ flaggen: { ...GEHOERT, 'gehoert:extra': undefined } }));
      await page.evaluate(() => {
        KATALOG.melodien.extra = { name: 'Extra', ausschnitt: 'nk/extra', takt: '4/4', noten: [['e4', 2]], fundort: 'irgendwo', aehnlich: [] };
        KATALOG.melodien.walzer.aehnlich = ['extra'];
        RAEUME.arbeitszimmer.orte.find(o => o.id === 'klavier').raetsel.optionen = ['walzer'];
      });
      await nimm(page, 'notenblatt');
      await ort(page, 'klavier').click();
      await passt(page).waitFor();
      const reihe = await passt(page).locator('.kl [data-clip]').evaluateAll(l => l.map(b => b.dataset.clip));
      expect(reihe).not.toContain('nk/extra');
      expect(reihe).toContain(A('walzer'));
      expect(reihe.length).toBeGreaterThanOrEqual(2);
      expect(fehler).toEqual([]);
    });
  });

  test.describe('W1: Fokus im Rätsel', () => {
    test('das Rätsel „Welches Stück passt?“ setzt den Fokus auf ▶ 1; Tab führt zu „Das ist Klang 1“, nicht zu den Orten dahinter', async ({ page }) => {
      await amKlavier(page);
      const erster = passt(page).locator('.kl [data-clip]').first();
      await expect(erster).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(passt(page).locator('.kl .opt').first()).toBeFocused();
      expect(await imFenster(page, '#p')).toBe(true);
    });

    test('das Zahlenschloss setzt den Fokus in die Frage (erste Taste), nicht auf body', async ({ page }) => {
      await starte(page, stand());
      await ort(page, 'schublade').click();
      await page.locator('#p .lockd').waitFor();
      expect(await imFenster(page, '#p .keys')).toBe(true);
      await page.keyboard.press('Enter'); // die fokussierte Taste ist bedienbar
      await expect(page.locator('#d')).not.toHaveText('_ _ _ _');
      expect(await page.evaluate(() => document.activeElement.tagName)).toBe('BUTTON');
    });

    test('„Zurück zum Raum“ gibt den Fokus wieder an einen Ort', async ({ page }) => {
      await amKlavier(page);
      await page.locator('#zurueck').click();
      expect(await imFenster(page, '#spl')).toBe(true);
    });

    test('ein Rätsel mit Auswahl (choice) und das Hörrätsel bekommen ebenfalls den Fokus', async ({ page }) => {
      for (const q of [{ choice: 'Frage?', a: ['richtig', 'falsch'], why: 'P|Nein.' }, { hear: 'Welcher Klang?', clip: A('marsch'), a: ['Marsch', 'Walzer'], why: 'P|Nein.' }]) {
        await starte(page, stand());
        await page.evaluate(q => { RAEUME.buero.orte.find(o => o.id === 'schublade').raetsel = q; }, q);
        await ort(page, 'schublade').click();
        await page.locator('#p .opt').first().waitFor();
        expect(await imFenster(page, '#p'), JSON.stringify(q)).toBe(true);
      }
    });
  });

  test.describe('W2 und G5: Notizbuch im niedrigen Querformat (568×320)', () => {
    test.use({ viewport: { width: 568, height: 320 } });
    const tabWahl = page => page.locator('.ov2.notizbuch [role="tab"][aria-selected="true"]');

    for (const [name, anteil] of [['rechts', 0.9], ['links', 0.1], ['in der Mitte', 0.5]]) {
      test(`Doppeltipp ${name} auf den Notizbuch-Knopf der Karte öffnet das Notizbuch genau einmal (es bleibt offen, der Reiter bleibt „Melodien“)`, async ({ page }) => {
        const fehler = ohneFehler(page);
        await starte(page, marktStand({ flaggen: { ...GEHOERT } }));
        await ort(page, 'wegweiser').click();
        await karte(page).waitFor();
        await page.waitForTimeout(500); // der Klick auf den Wegweiser liegt weit zurück
        const b = await karte(page).locator('#knb').boundingBox();
        await page.mouse.dblclick(b.x + b.width * anteil, b.y + b.height / 2);
        await expect(nb(page)).toBeVisible();
        await page.waitForTimeout(600);
        await expect(nb(page)).toBeVisible();
        await expect(tabWahl(page)).toHaveAttribute('data-t', 'melodien');
        expect(fehler).toEqual([]);
      });
    }

    test('Doppeltipp auf den Notizbuch-Knopf oben rechts in der Welt öffnet das Notizbuch genau einmal', async ({ page }) => {
      await starte(page, marktStand({ flaggen: { ...GEHOERT } }));
      const b = await nbk(page).boundingBox();
      await page.mouse.dblclick(b.x + b.width * 0.9, b.y + b.height / 2);
      await expect(nb(page)).toBeVisible();
      await page.waitForTimeout(600);
      await expect(nb(page)).toBeVisible();
      await expect(tabWahl(page)).toHaveAttribute('data-t', 'melodien');
    });

    test('ein späterer Klick wird nicht verschluckt: nach dem Öffnen wechselt ein einzelner Klick auf „Fragen“ den Reiter', async ({ page }) => {
      await starte(page, marktStand());
      await ort(page, 'wegweiser').click();
      const b = await karte(page).locator('#knb').boundingBox();
      await page.mouse.click(b.x + b.width * 0.9, b.y + b.height / 2);
      await expect(nb(page)).toBeVisible();
      await page.waitForTimeout(600);
      await page.mouse.click(b.x + b.width * 0.9, b.y + b.height / 2); // dieselbe Stelle, aber später: trifft den Reiter oder „Schließen“, nie die Karte dahinter
      await expect(nb(page)).toBeAttached();
      await expect(karte(page)).toHaveCount(1);
    });

    test('„Schließen“ und der Notizbuch-Knopf der Karte überdecken sich nicht', async ({ page }) => {
      await starte(page, marktStand());
      await ort(page, 'wegweiser').click();
      const k = await karte(page).locator('#knb').boundingBox();
      await karte(page).locator('#knb').click();
      const z = await page.locator('#nbzu').boundingBox();
      expect(z.x + z.width <= k.x + 1 || k.x + k.width <= z.x + 1).toBe(true);
    });

    test('die Tab-Reihenfolge im Notizbuch folgt dem Bild: „Schließen“ steht links vor den Reitern', async ({ page }) => {
      await starte(page, marktStand({ flaggen: { ...GEHOERT } }));
      await nbk(page).click();
      const lage = await page.evaluate(() => [...document.querySelectorAll('.ov2.notizbuch .kopf button, .ov2.notizbuch .reiter button')].map(b => { const r = b.getBoundingClientRect(); return { id: b.id || b.dataset.t, x: r.x, y: r.y }; }));
      const tabs = await page.evaluate(() => [...document.querySelectorAll('.ov2.notizbuch [role="tab"]')].map(b => b.id));
      expect(lage.map(l => l.id)).toEqual(['nbzu', ...tabs]);
      for (let i = 1; i < lage.length; i++) expect(lage[i].x, lage[i].id).toBeGreaterThan(lage[i - 1].x);
      // Shift+Tab vom gewählten Reiter erreicht „Schließen“ (links), Tab geht über die Reiter zum Inhalt
      await expect(tabWahl(page)).toBeFocused();
      await page.locator('#' + tabs[0]).focus();
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator('#nbzu')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('#' + tabs[0])).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('#' + tabs[1])).toBeFocused();
    });
  });

  test.describe('G4: Live-Regionen bleiben für Vorlesegeräte im Dokument', () => {
    test('die leere Live-Region #du hat weder display:none noch visibility:hidden, nimmt aber keinen Platz', async ({ page }) => {
      await starte(page, stand({ raum: 'arbeitszimmer', pos: [26, 92], flaggen: { 'gehoert:marsch': true } }));
      await ort(page, 'tsch').click();
      await spricht(page);
      await page.locator('.antw .opt').first().waitFor();
      const m = await page.evaluate(() => { const e = document.querySelector('#du'), c = getComputedStyle(e); return { d: c.display, v: c.visibility, h: e.getBoundingClientRect().height, leer: e.textContent === '', pe: c.pointerEvents }; });
      expect(m.leer).toBe(true);
      expect(m.d).not.toBe('none');
      expect(m.v).toBe('visible');
      expect(m.h).toBeLessThanOrEqual(1);
      expect(m.pe).toBe('none');
    });

    test('das leere Panel #p (Live-Region) ist im Dokument, ohne Platz und ohne Klicks zu fangen; die Orte bleiben bedienbar', async ({ page }) => {
      await starte(page, marktStand());
      const m = await page.evaluate(() => { const e = document.querySelector('#p'), c = getComputedStyle(e), r = e.getBoundingClientRect(); return { leer: e.childNodes.length === 0, d: c.display, v: c.visibility, w: r.width, h: r.height, pe: c.pointerEvents, live: e.getAttribute('aria-live') }; });
      expect(m.leer).toBe(true);
      expect(m.live).toBe('polite');
      expect(m.d).not.toBe('none');
      expect(m.v).toBe('visible');
      expect(Math.max(m.w, m.h)).toBeLessThanOrEqual(1);
      expect(m.pe).toBe('none');
      await ort(page, 'wegweiser').click();
      await expect(karte(page)).toBeVisible();
    });
  });

  test.describe('Tastenhörer des Rätsels werden aufgeräumt', () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => {
        window.__kd = [];
        const cap = o => o === true || !!(o && o.capture);
        const a = document.addEventListener.bind(document), r = document.removeEventListener.bind(document);
        document.addEventListener = (t, f, o) => { if (t === 'keydown') window.__kd.push({ f, c: cap(o) }); return a(t, f, o); };
        document.removeEventListener = (t, f, o) => { if (t === 'keydown') { const i = window.__kd.findIndex(x => x.f === f && x.c === cap(o)); if (i >= 0) window.__kd.splice(i, 1); } return r(t, f, o); };
      });
    });
    const zahl = page => page.evaluate(() => window.__kd.length);
    const oeffne = async page => {
      await nimm(page, 'notenblatt');
      await ort(page, 'klavier').click();
      await passt(page).waitFor();
    };

    test('öffnen und „Zurück zum Raum“, mehrmals: nach jedem Schließen steht kein Hörer mehr da', async ({ page }) => {
      await starte(page, klavierStand());
      const basis = await zahl(page);
      for (let i = 0; i < 3; i++) {
        await oeffne(page);
        expect(await zahl(page), `offen ${i}`).toBe(basis + 1);
        await page.locator('#zurueck').click();
        expect(await zahl(page), `zu ${i}`).toBe(basis);
      }
    });

    test('Lösung und „Weiter“ räumen den Hörer auf', async ({ page }) => {
      await starte(page, klavierStand());
      const basis = await zahl(page);
      await oeffne(page);
      const reihe = await passt(page).locator('.kl [data-clip]').evaluateAll(l => l.map(b => b.dataset.clip));
      await passt(page).locator('.kl .opt').nth(reihe.indexOf(A('walzer'))).click();
      await page.locator('#nx').click();
      await expect(page.locator('.world.raetsel')).toHaveCount(0);
      expect(await zahl(page)).toBe(basis);
    });

    test('wird das Spiel im Rätsel verlassen, ist der Hörer nach dem Wächterintervall weg (ohne dass eine Taste fällt)', async ({ page }) => {
      await starte(page, klavierStand());
      const basis = await zahl(page);
      await oeffne(page);
      expect(await zahl(page)).toBe(basis + 1);
      await page.evaluate(() => draw());
      await expect(page.locator('#weltgo')).toBeVisible();
      await expect.poll(() => zahl(page), { timeout: 2000 }).toBe(basis);
    });
  });
});
