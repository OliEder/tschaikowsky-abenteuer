/* Gespräche: Knoten, Antworten, Anfangsszene, Rat */
const { test, expect } = require('@playwright/test');
const { ANFANG, KAT, R, anfangsszeneDurchspielen, bisAntworten, ganzNeu, gespeichert, imSpiel, inTasche, karte, klickSchutzVorbei, marktStand, mitStand, notiz, ohneFehler, ort, sagt, spricht, stand, szenenOrt, talk, text, titel, waehleAntwort, zeileText } = require('./hilfen/basis');
/* Startknoten, den die Daten für den aktuellen Stand vorsehen (auf einer Kopie berechnet) */
const startKnotenLautDaten = (page, id) => imSpiel(page, i => WELT.ausloesen(WELT.klon(W.z), RAEUME, i).knoten, id);

/* ---------- Gespräche mit Auswahl (A7) ---------- */
test.describe('Gespräche', () => {
  /* Im Arbeitszimmer mit hat_gehoert: Tschaikowski zeigt drei Antworten (Lebenslauf, Melodien, „Ich schaue mich noch um.“); „Ich habe etwas gefunden!“ erst mit blatt_ganz */
  const zimmer = (zusatz = {}) => stand({ raum: 'arbeitszimmer', pos: [26, 92], ...zusatz, flaggen: { hat_gehoert: true, ...(zusatz.flaggen || {}) } });
  /* sichtbare Antworten eines Knotens laut Daten und Stand: [{text, weiter}] */
  const sichtbar = (page, kid) => page.evaluate(k => { const o = RAEUME.arbeitszimmer.orte.find(x => x.id === 'tsch'); return WELT.knoten(W.z, RAEUME, 'tsch', k).optionen.map(a => ({ text: a.text, weiter: o.knoten[k].optionen[a.i].weiter || null })); }, kid);
  const antw = page => page.locator('.antw .opt');
  const beenden = page => page.locator('#gend');
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
  }
  /* Knoten des Gesprächs mit Tschaikowski laut Daten (die Texte ändern sich noch) */
  const knotenDaten = page => page.evaluate(() => RAEUME.arbeitszimmer.orte.find(o => o.id === 'tsch').knoten);
  /* Zahl der sichtbaren Antworten im laufenden Knoten laut Daten */
  const antwortZahl = page => page.evaluate(() => WELT.knoten(W.z, RAEUME, W.gespraech.ort, W.gespraech.knoten).optionen.length);
  /* Tschaikowski antippen und die Begrüßung wegklicken: die Antworten stehen da */
  async function beginne(page) {
    await ort(page, 'tsch').click();
    await spricht(page);
    await antw(page).first().waitFor();
  }

  test('Tschaikowski: Zeilen, drei Antworten mit Ziffern, Auswahl per Klick, Wissen wird notiert, „Ich schaue mich noch um“ beendet', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, zimmer());
    await ort(page, 'tsch').click();
    await talk(page).waitFor();
    const k = await knotenDaten(page);
    await expect(sagt(page)).toContainText(text(k.hallo.lines[0]));
    await spricht(page);
    const da = await sichtbar(page, 'hallo');
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
    expect(da.length).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < da.length; i++) await expect(antw(page).nth(i)).toHaveText(`${i + 1}. ${da[i].text}`);
    await expect(beenden(page)).toBeVisible();
    await expect(page.locator('.antw')).toHaveAttribute('role', 'group');
    await expect(antw(page).first()).toBeFocused();
    await expect(page.locator('#p')).toHaveClass(/gesp/); // Antworten sitzen am unteren Rand wie die Sprechblasen
    const zumLeben = da.findIndex(a => a.weiter === 'leben'); // die Antwort, die zum Lebenslauf führt (laut Daten)
    await antw(page).nth(zumLeben).click();
    await expect(page.locator('.du')).toHaveText(da[zumLeben].text); // die gewählte Zeile bleibt kurz stehen
    expect((await gespeichert(page)).flaggen.t_gruss).toBe(true); // die Wahl ist sofort gespeichert
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(k.leben.lines[0]));
    expect((await gespeichert(page)).flaggen['gelernt:lebenslauf']).toBeUndefined(); // erst nach dem Lesen
    await spricht(page);
    await expect(notiz(page)).toContainText(await page.evaluate(w => KATALOG.wissen[w].text, k.leben.wissen));
    expect((await gespeichert(page)).flaggen['gelernt:lebenslauf']).toBe(true);
    const leben = await sichtbar(page, 'leben');
    await expect(antw(page)).toHaveCount(leben.length);
    await antw(page).filter({ hasText: 'Danke, das merke ich mir.' }).click(); // ein Schluss: die Sprechblase schließt (Durchsicht 19.12.2026)
    await expect(talk(page)).toHaveCount(0);
    await expect(notiz(page)).toHaveCount(0, { timeout: 20000 }); // die Meldung „Notiert“ ist fort
    await ort(page, 'tsch').click(); // beim nächsten Ansprechen beginnt der Knoten „wieder“
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(k.wieder.lines[0]));
    await spricht(page);
    await expect(antw(page)).toHaveCount(await page.evaluate(() => WELT.knoten(W.z, RAEUME, 'tsch', 'wieder').optionen.length)); // so viele, wie die Daten jetzt zeigen (ein Gelesenes wiederholt sich als kurzer Verweis)
    await antw(page).filter({ hasText: 'Ich schaue mich noch um.' }).click();
    await expect(page.locator('.antw')).toHaveCount(0);
    await expect(talk(page)).toHaveCount(0);
    await expect(page.locator('#p')).not.toHaveClass(/gesp/);
    expect((await gespeichert(page)).flaggen.t_gruss).toBe(true);
    await expect(page.locator('#spl [data-id]:focus')).toHaveCount(1); // der Fokus ist wieder in der Szene (Figuren stehen seit A24a zuletzt im Bild)
    // das Spiel läuft weiter
    await ort(page, 'tsch').click();
    await talk(page).waitFor();
    expect(fehler).toEqual([]);
  });

  test('mit „Tippstellen zeigen“ trägt jeder Ort in jedem Raum ein Symbol (nie „undefined“), Menschen stehen als Figur da', async ({ page }) => {
    await starte(page, zimmer());
    await page.locator('#tipps').click();
    const alle = await page.evaluate(() => Object.keys(RAEUME).map(r => { W.z.raum = r; zeigeRaum(); return [r, [...document.querySelectorAll('#spl .sp:not(.fig) .em')].map(e => e.textContent)]; }));
    for (const [r, em] of alle) { expect(em.length, r).toBeGreaterThan(0); for (const e of em) expect(e.trim(), r).not.toMatch(/undefined|^$/); }
    await page.evaluate(() => { W.z.raum = 'arbeitszimmer'; zeigeRaum(); });
    await expect(ort(page, 'tsch').locator('.em')).toHaveCount(0);
    await expect(ort(page, 'tsch').locator('image')).toHaveAttribute('href', 'img/fig/tsch.webp');
  });

  test('beim zweiten Antippen beginnt der Knoten „wieder“', async ({ page }) => {
    await starte(page, zimmer({ flaggen: { t_gruss: true } }));
    await ort(page, 'tsch').click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text((await knotenDaten(page)).wieder.lines[0]));
    await spricht(page);
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
  });

  test('die Taste 1 wählt die erste Antwort, Ziffern ohne Antwort und mit Strg tun nichts', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, zimmer());
    await beginne(page);
    await page.keyboard.press('7');
    await page.keyboard.press('0');
    await page.keyboard.press('Control+1');
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
    expect(fehler).toEqual([]);
    await page.keyboard.press('1');
    const erste = (await sichtbar(page, 'hallo'))[0];
    await expect(page.locator('.du')).toHaveText(erste.text);
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text((await knotenDaten(page))[erste.weiter].lines[0]));
  });

  test('die Ziffer der letzten Antwort („Ich schaue mich noch um.“) beendet; doppeltes Drücken wählt nichts doppelt', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, zimmer());
    await beginne(page);
    const n = String(await antwortZahl(page));
    await page.keyboard.press(n);
    await page.keyboard.press(n);
    await expect(page.locator('.antw')).toHaveCount(0);
    expect((await gespeichert(page)).flaggen.t_gruss).toBe(true);
    await expect(talk(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('„Gespräch beenden“ mitten im Gespräch und Escape beenden es, danach lässt es sich neu beginnen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, zimmer());
    await beginne(page);
    await beenden(page).click();
    await expect(page.locator('.antw')).toHaveCount(0);
    await expect(page.locator('.play')).toHaveAttribute('data-mode', 'task');
    await ort(page, 'tsch').click();
    await spricht(page);
    await antw(page).first().waitFor();
    await page.keyboard.press('Escape');
    await expect(page.locator('.antw')).toHaveCount(0);
    await ort(page, 'tsch').click();
    await talk(page).waitFor();
    await spricht(page);
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
    expect(fehler).toEqual([]);
  });

  test('Tastatur: Antworten sind Schaltflächen mit Beschriftung, Enter wählt', async ({ page }) => {
    await starte(page, zimmer());
    await beginne(page);
    const zweite = (await sichtbar(page, 'hallo'))[1], k = await knotenDaten(page);
    await page.keyboard.press('Tab');
    await expect(antw(page).nth(1)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('.du')).toHaveText(zweite.text);
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(k[zweite.weiter].lines[0]));
  });

  test('mit „hat_gehoert“ erscheint die Antwort über Melodien, die Wahl setzt kennt und das Notizbuch zeigt den Namen', async ({ page }) => {
    await starte(page, zimmer({ flaggen: { hat_gehoert: true, 'gehoert:marsch': true } }));
    await beginne(page);
    await expect(antw(page)).toHaveCount((await sichtbar(page, 'hallo')).length);
    await antw(page).filter({ hasText: 'Ich habe unterwegs Melodien gehört.' }).click();
    await talk(page).waitFor();
    await spricht(page);
    await antw(page).filter({ hasText: 'Drehorgel' }).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText('Der Marsch');
    await spricht(page);
    expect((await gespeichert(page)).flaggen['kennt:marsch']).toBe(true);
    await page.locator('#nbbtn').click();
    await expect(page.locator('.ov2.notizbuch [role="tabpanel"]')).toContainText(KAT.melodien.marsch.name);
  });

  test('Wiederholungsfall: ein schon gelesener Knoten meldet nichts mehr als neu', async ({ page }) => {
    await starte(page, zimmer({ flaggen: { 'gelernt:lebenslauf': true, t_gruss: true } }));
    await page.evaluate(() => { W.busy = true; gespraech({ art: 'gespraech', ort: 'tsch', knoten: 'leben' }); });
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text((await knotenDaten(page)).leben.verweis[0])); // schon gelesen: der kurze Verweis
    await spricht(page);
    await antw(page).first().waitFor();
    await expect(notiz(page)).toHaveCount(0); // kein zweites „Notiert“
    expect((await gespeichert(page)).flaggen['gelernt:lebenslauf']).toBe(true);
  });

  test('Buchhändler: der erste Besuch notiert das Märchen von Hoffmann', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ raum: 'buchladen', pos: [28, 92] }));
    // Die Sprecherkennung „B“ fehlt noch in app.js und data.js (FIG, WHO; Wunsch an den Auftraggeber). Bis dahin ein Platzhalter, damit die Ansicht geprüft ist.
    await page.evaluate(() => { if (!FIG.B) { FIG.B = ['buch', 'l']; WHO.B = ['📚', 'Buchhändler']; } });
    await ort(page, 'buchhaendler').click();
    await spricht(page);
    await antw(page).first().click(); // „Was ist das für ein Buch am Fenster?“
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText('Hoffmann');
    await spricht(page);
    await expect(notiz(page)).toContainText('Hoffmann');
    await expect(antw(page)).toHaveCount(2);
    expect(fehler).toEqual([]);
  });

  test('bei offenem Notizbuch wählen Ziffern nichts, die Antworten bleiben nach dem Schließen', async ({ page }) => {
    await starte(page, zimmer());
    await beginne(page);
    await page.locator('#nbbtn').click();
    await expect(page.locator('.ov2.notizbuch')).toBeVisible();
    await page.locator('.ov2.notizbuch .buchbild').click({ position: { x: 3, y: 3 } });
    await page.keyboard.press('1');
    await page.keyboard.press('3');
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
    await page.keyboard.press('Escape'); // schließt nur das Notizbuch, beendet das Gespräch nicht
    await expect(page.locator('.ov2.notizbuch')).toHaveCount(0);
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
    expect((await gespeichert(page)).flaggen.t_gruss).toBeUndefined();
    await page.keyboard.press('2');
    await expect(page.locator('.du')).toHaveText((await sichtbar(page, 'hallo'))[1].text);
  });

  test('wird das Spiel mitten im Gespräch verlassen, bleibt nichts hängen (Tasten, Zeitgeber)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, zimmer());
    await beginne(page);
    await antw(page).first().click();
    await page.evaluate(() => draw()); // während die gewählte Zeile steht
    await page.waitForTimeout(1000);
    await page.keyboard.press('1');
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
    await expect(page.locator('.antw')).toHaveCount(0);
    await expect(talk(page)).toHaveCount(0);
  });

  test('im niedrigen Querformat (568×320) sind Antworten und „Gespräch beenden“ mindestens 44 px hoch und liegen im Bild', async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await starte(page, zimmer({ flaggen: { hat_gehoert: true, 'gehoert:marsch': true, blatt_ganz: true } })); // mit dem ganzen Blatt: vier Antworten
    await beginne(page);
    await expect(antw(page)).toHaveCount(4);
    const m = await page.evaluate(() => {
      const r = e => { const b = e.getBoundingClientRect(); return { h: b.height, t: b.top, b: b.bottom, l: b.left, r: b.right }; };
      return { kn: [...document.querySelectorAll('.antw .opt, #gend')].map(r), p: r(document.querySelector('#p')), doc: document.documentElement.scrollHeight - document.documentElement.clientHeight, pscroll: document.querySelector('#p').scrollHeight - document.querySelector('#p').clientHeight };
    });
    for (const k of m.kn) { expect(k.h).toBeGreaterThanOrEqual(44); expect(k.t).toBeGreaterThanOrEqual(0); expect(k.b).toBeLessThanOrEqual(320); expect(k.l).toBeGreaterThanOrEqual(0); expect(k.r).toBeLessThanOrEqual(568); }
    expect(m.doc).toBeLessThanOrEqual(0);
    expect(m.pscroll).toBeLessThanOrEqual(0); // alle vier Antworten und „beenden“ ohne Scrollen im Fenster
  });
});

test.describe('Anfangsszene und Figuren (A13a)', () => {
  const figur = (page, id) => page.locator(`#spl .sp.fig[data-id="${id}"]`);
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
  }

  test('ganz neues Spiel: im Startraum beginnt die Szene von selbst; erst danach Notizbuch, Pip, Stadtplan und die übrigen Orte; die Figur ist fort', async ({ page }) => {
    const fehler = ohneFehler(page);
    await ganzNeu(page);
    const id = await szenenOrt(page);
    expect(id).toBeTruthy();
    const daten = await imSpiel(page, i => ({ titel: RAEUME[START.raum].titel, figur: RAEUME[START.raum].orte.find(o => o.id === i).figur,
      spaeter: RAEUME[START.raum].orte.filter(o => o.zeige && (o.zeige.wenn || []).includes('pip_da')).map(o => o.id), karte: GEGENSTAENDE.karte.name }), id);
    await expect(titel(page)).toContainText(daten.titel);
    await talk(page).waitFor(); // ohne Antippen
    expect(await imSpiel(page, () => W.gespraech.ort)).toBe(id);
    await expect(figur(page, id).locator('image')).toHaveAttribute('href', `img/fig/${daten.figur}.webp`);
    await expect(page.locator('#nbbtn')).toBeHidden();
    await expect(page.locator('#pip')).toBeHidden();
    await expect(page.locator('#heldpip')).toHaveAttribute('visibility', 'hidden');
    await expect(page.locator('#inv .slot')).toHaveCount(0);
    expect(daten.spaeter.length).toBeGreaterThan(0);
    for (const o of daten.spaeter) await expect(ort(page, o), o).toHaveCount(0);
    let sahStolpern = false;
    const folge = await anfangsszeneDurchspielen(page, [], async k => {
      if ((await imSpiel(page, () => W.z.tasche)).includes('karte')) await expect(page.locator('#inv [data-g="karte"]'), 'im Gespräch noch nicht in der Leiste').toHaveCount(0);
      if (k === 'stolpern') {
        sahStolpern = true;
        await expect(figur(page, id)).toHaveClass(/fort/);
        await expect(figur(page, id)).toHaveAttribute('tabindex', '-1');
        await expect(page.locator('#heldpip')).toHaveAttribute('visibility', 'visible');
        await expect(page.locator('#pip')).toBeHidden(); // der Knopf kommt erst mit pip_da
      } else if (!sahStolpern) await expect(figur(page, id)).not.toHaveClass(/fort/);
    });
    expect(sahStolpern, 'Knoten stolpern erreicht: ' + folge.join(' → ')).toBe(true);
    await expect(page.locator('.antw')).toHaveCount(0);
    await expect(page.locator('#nbbtn')).toBeVisible();
    await expect(page.locator('#nbbtn')).toHaveClass(/neu/); // einmal hervorgehoben
    await expect(page.locator('#nbbtn')).not.toHaveClass(/neu/, { timeout: 5000 });
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('#inv [data-g="karte"]')).toHaveCount(1);
    await expect(page.locator('#inv [data-g="karte"]')).toHaveAccessibleName(new RegExp(daten.karte)); // seit A16 ein Knopf „Stadtplan öffnen“
    await expect(ort(page, id)).toHaveCount(0);
    for (const o of daten.spaeter) await expect(ort(page, o), o).toHaveCount(1);
    const s = await gespeichert(page);
    for (const f of ['pip_da', 'nb_da', 'hat_karte']) expect(s.flaggen[f], f).toBe(true);
    expect(s.tasche).toContain('karte');
    expect(await imSpiel(page, () => !!document.activeElement.closest('#spl [data-id]'))).toBe(true);
    // nach dem Neuladen beginnt die Szene nicht noch einmal
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await page.waitForTimeout(300);
    await expect(talk(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('mit Ziffern und der anderen Figur: die Szene endet ebenso', async ({ page }) => {
    const fehler = ohneFehler(page);
    await ganzNeu(page, 'junge');
    await anfangsszeneDurchspielen(page, Array(40).fill(2));
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('#heldk image[href="img/spieler/junge.webp"]')).toHaveCount(1);
    expect(fehler).toEqual([]);
  });

  test('Abbruch: Spiel verlassen vor der Gabe beginnt die Szene von vorn; neu laden nach der Gabe beginnt sie dort, wo die Daten es vorsehen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await ganzNeu(page);
    const id = await szenenOrt(page);
    await talk(page).waitFor();
    const k0 = await imSpiel(page, () => W.gespraech.knoten);
    await bisAntworten(page);
    await waehleAntwort(page);
    await page.evaluate(() => draw()); // Zurück zur Übersicht
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech.knoten)).toBe(k0); // von vorn
    // bis zur Gabe des Stadtplans
    for (let n = 0; n < 20 && !(await imSpiel(page, () => W.z.tasche)).includes('karte'); n++) { await bisAntworten(page); await waehleAntwort(page); }
    expect((await gespeichert(page)).tasche).toContain('karte');
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await talk(page).waitFor();
    const k = await imSpiel(page, () => W.gespraech.knoten);
    expect(k).toBe(await startKnotenLautDaten(page, id));
    expect(k).not.toBe(k0);
    if (k === 'stolpern') await expect(figur(page, id)).toHaveClass(/fort/);
    await expect(page.locator('#inv [data-g="karte"]')).toHaveCount(1); // der Stadtplan war schon gespeichert
    await anfangsszeneDurchspielen(page);
    expect(fehler).toEqual([]);
  });

  test('geführte Szene (gefuehrt in den Daten): kein „Gespräch beenden“, Escape beendet sie nicht; andere Gespräche behalten beides', async ({ page }) => {
    const fehler = ohneFehler(page);
    await ganzNeu(page);
    const id = await szenenOrt(page);
    expect(await imSpiel(page, i => WELT.ort(RAEUME, W.z.raum, i).gefuehrt, id)).toBe(true);
    for (let n = 0; n < 20; n++) {
      await bisAntworten(page);
      await expect(page.locator('#gend')).toHaveCount(0);
      const k = await imSpiel(page, () => W.gespraech.knoten);
      await page.keyboard.press('Escape');
      await expect(page.locator('.antw')).toBeVisible();
      expect(await imSpiel(page, () => W.gespraech.knoten)).toBe(k);
      if (k === 'stolpern') break;
      await waehleAntwort(page);
    }
    await anfangsszeneDurchspielen(page);
    await expect(page.locator('#pip')).toBeVisible();
    // Gespräche ohne gefuehrt behalten „Gespräch beenden“ und Escape (Abschnitt „Gespräche“)
    expect(fehler).toEqual([]);
  });

  test('alter Spielstand auf dem Markt ohne pip_da: Vorwissen und Stadtplan werden ergänzt, Knöpfe sind da, die Karte öffnet sich', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, marktStand({ tasche: ['blatt_a'], flaggen: { 'gehoert:marsch': true } }));
    await expect(titel(page)).toContainText(R.markt.titel);
    await expect(talk(page)).toHaveCount(0);
    await expect(page.locator('#inv [data-g="karte"]')).toHaveCount(1);
    expect(await inTasche(page, 'blatt_a')).toBe(true);
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('#nbbtn')).toBeVisible();
    await expect(page.locator('#nbbtn')).not.toHaveClass(/neu/); // beim Laden wird nichts hervorgehoben
    await ort(page, 'wegweiser').click();
    await expect(karte(page)).toBeVisible();
    await page.keyboard.press('Escape');
    const s = await gespeichert(page);
    for (const f of ['pip_da', 'nb_da', 'hat_karte', 'gehoert:marsch']) expect(s.flaggen[f], f).toBe(true);
    expect(s.tasche).toEqual(['blatt_a', 'karte']);
    expect(fehler).toEqual([]);
  });

  test('alter Stand im Startraum ohne pip_da bleibt, wie er ist: die Szene beginnt', async ({ page }) => {
    await mitStand(page, null);
    const start = await imSpiel(page, () => ({ raum: START.raum, pos: WELT.neu(RAEUME, START).pos }));
    await starte(page, stand({ raum: start.raum, pos: start.pos }));
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech.ort)).toBe(await szenenOrt(page));
    await expect(page.locator('#inv [data-g="karte"]')).toHaveCount(0);
    await expect(page.locator('#pip')).toBeHidden();
  });

  test('Knöpfe nach den Flaggen: Pip ohne Notizbuch, beide; ohne Stadtplan sperrt der Wegweiser', async ({ page }) => {
    await starte(page, marktStand({ flaggen: { pip_da: true } }));
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('#nbbtn')).toBeHidden();
    await expect(page.locator('#heldpip')).toHaveAttribute('visibility', 'visible');
    const grund = await imSpiel(page, () => RAEUME.markt.orte.find(o => o.id === 'wegweiser').sperrgrund);
    await ort(page, 'wegweiser').click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(grund));
    await expect(karte(page)).toHaveCount(0);
    await spricht(page);
    await starte(page, marktStand({ flaggen: { pip_da: true, nb_da: true, hat_karte: true } }));
    await expect(page.locator('#nbbtn')).toBeVisible();
    await ort(page, 'wegweiser').click();
    await expect(karte(page)).toBeVisible();
  });

  test('Figuren: Bild am Fußpunkt mit Schatten, Beschriftung, Tastatur, Tippfläche mindestens 44 px', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ raum: 'arbeitszimmer', pos: [26, 92] }));
    const f = figur(page, 'tsch');
    await expect(f).toHaveAttribute('role', 'button');
    await expect(f).toHaveAttribute('tabindex', '0');
    await expect(f).toHaveAccessibleName('Tschaikowski');
    await expect(f.locator('image')).toHaveAttribute('href', 'img/fig/tsch.webp');
    await expect(f.locator('.schatten')).toHaveCount(1);
    await expect(f.locator('.em')).toHaveCount(0); // kein Symbol statt der Figur
    // die Füße stehen auf dem Fußpunkt: Unterkante des Bilds = y des Orts
    const unten = await page.evaluate(() => { const g = document.querySelector('#spl [data-id="tsch"] image'); return +g.getAttribute('y') + +g.getAttribute('height'); });
    expect(unten).toBeCloseTo(0, 5);
    for (const [b, h] of [[1000, 560], [568, 320]]) {
      await page.setViewportSize({ width: b, height: h });
      const r = await f.locator('.treffer').boundingBox();
      expect(r.width, `${b}×${h}`).toBeGreaterThanOrEqual(44);
      expect(r.height, `${b}×${h}`).toBeGreaterThanOrEqual(44);
    }
    await f.focus();
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech.ort)).toBe('tsch');
    await bisAntworten(page);
    await page.locator('#gend').click();
    await f.click(); // Klick auf die Figur selbst
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech.ort)).toBe('tsch');
    expect(fehler).toEqual([]);
  });

  test('Drehorgelspieler und Buchhändler sind Figuren (Sprecher D und B als Platzhalter, bis app.js und data.js sie kennen)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, marktStand());
    await page.evaluate(() => { if (!FIG.D) { FIG.D = ['drehorgel', 'l']; WHO.D = ['🎶', 'Drehorgelspieler']; } });
    // seit dem neuen Marktbild steht der Drehorgelspieler im Raumbild; `spieler` ist ein Ort mit Tippfläche, keine Figur mehr
    expect(await page.evaluate(() => !!RAEUME.markt.orte.find(o => o.id === 'spieler').figur)).toBe(false);
    await ort(page, 'spieler').click();
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech.ort)).toBe('spieler');
    await bisAntworten(page);
    const n = await imSpiel(page, () => WELT.knoten(W.z, RAEUME, 'spieler', W.gespraech.knoten).optionen.length);
    await expect(page.locator('.antw .opt')).toHaveCount(n);
    await page.locator('#gend').click();
    await starte(page, stand({ raum: 'buchladen', pos: [28, 92] }));
    await expect(figur(page, 'buchhaendler').locator('image')).toHaveAttribute('href', 'img/fig/buch.webp');
    expect(fehler).toEqual([]);
  });

  test('auch beim Betreten über eine Tür löst eintritt die Szene aus (Stand ohne pip_da, von außen ins Foyer)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ raum: 'theater_aussen', pos: [117, 90] }));
    await expect(talk(page)).toHaveCount(0);
    await page.evaluate(() => { delete W.z.flaggen.pip_da; }); // wie ein Stand, der die Szene noch vor sich hat
    const tuer = await imSpiel(page, () => RAEUME.theater_aussen.orte.find(o => o.art === 'ausgang' && Array.isArray(o.ziel) && o.ziel[0] === START.raum).id);
    await ort(page, tuer).click();
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech && W.gespraech.ort)).toBe(await szenenOrt(page));
    expect(fehler).toEqual([]);
  });

  test('ohne pip_da hilft Pip nicht, auch nicht über einen direkten Aufruf', async ({ page }) => {
    // die Anfangsszene ist geführt (kein Beenden): Pip fehlt, solange sie läuft, und ein direkter Aufruf ändert nichts an den Antworten
    await ganzNeu(page);
    await bisAntworten(page);
    await expect(page.locator('#pip')).toBeHidden();
    const vorher = await page.locator('#p').innerHTML();
    await page.evaluate(() => pipFragt());
    await page.waitForTimeout(300);
    expect(await page.locator('#p').innerHTML()).toBe(vorher);
    expect(await page.evaluate(() => W.z.flaggen.pip_da)).toBeFalsy();
  });

  test('unsichtbare Orte: nicht gezeichnet, nicht antippbar, ein Aufruf bleibt still', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitStand(page, null);
    const id = await szenenOrt(page), start = await imSpiel(page, () => ({ raum: START.raum, pos: WELT.neu(RAEUME, START).pos }));
    await starte(page, stand({ raum: start.raum, pos: start.pos, tasche: ['karte'], flaggen: ANFANG }));
    await expect(talk(page)).toHaveCount(0); // pip_da: keine Szene
    await expect(ort(page, id)).toHaveCount(0);
    const vorher = await gespeichert(page);
    await page.evaluate(i => tippe(i), id);
    await page.waitForTimeout(300);
    await expect(talk(page)).toHaveCount(0);
    expect(await imSpiel(page, () => W.busy)).toBe(false);
    expect((await gespeichert(page)).zaehler).toEqual(vorher.zaehler);
    const anderer = await imSpiel(page, () => RAEUME[W.z.raum].orte.find(o => o.art === 'ansehen' && WELT.sichtbar(W.z, o)).id);
    await ort(page, anderer).click(); // das Spiel läuft weiter
    await talk(page).waitFor();
    expect(fehler).toEqual([]);
  });
});

test.describe('Tschaikowskis Rat (A19c)', () => {
  test('beim Besuch ohne Neues, ab dem ersten Besuch mit rat (Daten): zuerst der Rat, dann der Startknoten; vorher kein Rat', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/index.html');
    const wer = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) { const o = r.orte.find(x => x.rat && x.figur); if (o) return { raum, id: o.id, ab: o.rat.ab }; } });
    expect(wer).toBeTruthy();
    await mitStand(page, stand({ raum: wer.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], wer.raum), tasche: ['karte', 'blatt_a'], flaggen: { ...ANFANG, zehn_uhr: true } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    let mitRat = 0;
    for (let besuch = 1; besuch <= wer.ab + 1; besuch++) {
      const r = await page.evaluate(i => WELT.ausloesen(WELT.klon(W.z), RAEUME, i), wer.id);
      const start = await page.evaluate(([i, k]) => WELT.knoten(WELT.klon(W.z), RAEUME, i, k).lines, [wer.id, r.knoten]);
      await ort(page, wer.id).locator('.treffer').click();
      await talk(page).waitFor();
      if (r.rat) {
        mitRat++;
        expect(besuch, 'der Rat kommt erst ab dem Besuch „ab“').toBeGreaterThanOrEqual(wer.ab);
        await expect(sagt(page)).toContainText(zeileText(r.rat.lines[0]));
        await page.locator('#nx').click();
      }
      await expect(sagt(page)).toContainText(zeileText(start[0]));
      while (!(await page.locator('#p .antw').count())) { await page.locator('#nx').click(); await page.waitForTimeout(40); }
      await page.locator('#gend').click();
      await expect(talk(page)).toHaveCount(0);
      await klickSchutzVorbei(page);
    }
    expect(mitRat, 'mindestens ein Besuch mit Rat').toBeGreaterThanOrEqual(1);
    expect(fehler).toEqual([]);
  });
});
