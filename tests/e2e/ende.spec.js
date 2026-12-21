/* Aktende, Bildkarten und Hinweis */
const { test, expect } = require('@playwright/test');
const { ANFANG, aktEndeOrt, aufraeumen, gespeichert, imAbschnitt, klickSchutzVorbei, mitStand, ohneFehler, ordneKarten, ort, pultDaten, sagt, spricht, stand, talk, zeileText } = require('./hilfen/basis');

test.describe('Blatt 2, Bildkarten und Aktende (A22)', () => {
  const reiheOrt = page => page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) { const o = r.orte.find(x => x.raetsel && x.raetsel.reihenfolge); if (o) return { raum, id: o.id, braucht: o.braucht || [], zeige: (o.zeige && o.zeige.wenn) || [], karten: o.raetsel.karten, falsch: o.raetsel.falsch, nach: o.nach }; } });
  async function amAlbum(page, groesse) {
    if (groesse) await page.setViewportSize({ width: groesse[0], height: groesse[1] });
    await page.goto('/index.html');
    const o = await reiheOrt(page);
    const f = { ...ANFANG, zehn_uhr: true, ...Object.fromEntries([...o.braucht, ...o.zeige].map(x => [x, true])) };
    await mitStand(page, stand({ raum: o.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], o.raum), tasche: ['karte'], flaggen: f }));
    await page.locator('#weltgo').click();
    if (await page.locator('#anyway').isVisible()) await page.locator('#anyway').click();
    await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await ort(page, o.id).click();
    await page.locator('.ov2.reihe').waitFor();
    return o;
  }
  const lage = page => page.locator('.ov2.reihe .karte').evaluateAll(l => l.map(b => b.getAttribute('aria-label').replace(/^Platz \d+ von \d+: /, '')));

  test('Karten groß mit Bild und Kurztext als alt, gemischt (nie schon richtig); Prüfen mit Knopf: falsch spricht die Zeilen der Daten, die Karten bleiben; richtig gibt das Stück', async ({ page }) => {
    const fehler = ohneFehler(page);
    const o = await amAlbum(page);
    await expect(page.locator('.ov2.reihe')).toHaveAttribute('role', 'dialog');
    const imgs = await page.locator('.ov2.reihe .karte img').evaluateAll(l => l.map(i => ({ src: i.getAttribute('src'), alt: i.alt, w: i.getBoundingClientRect().width })));
    expect(imgs.length).toBe(o.karten.length);
    for (const i of imgs) { expect(o.karten.some(k => k.bild === i.src && k.text === i.alt)).toBe(true); expect(i.w).toBeGreaterThanOrEqual(120); }
    const vorher = await lage(page);
    expect(vorher).not.toEqual(o.karten.map(k => k.text));
    await page.locator('#rpruef').click();
    await expect(page.locator('.ov2.reihe .rfrage')).toContainText(zeileText(o.falsch[0]));
    expect(await lage(page)).toEqual(vorher); // die Karten bleiben liegen
    expect((await gespeichert(page)).erledigt[o.raum + '.' + o.id]).toBeFalsy();
    // ordnen mit der Tastatur, dann richtig
    await ordneKarten(page, { raetsel: { karten: o.karten } });
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(zeileText(o.nach[0]));
    await spricht(page);
    const s = await gespeichert(page);
    expect(s.erledigt[o.raum + '.' + o.id]).toBe(true);
    const gibt = await page.evaluate(([r, i]) => RAEUME[r].orte.find(x => x.id === i).gibt, [o.raum, o.id]);
    expect(s.tasche).toContain(gibt);
    expect(fehler).toEqual([]);
  });

  test('Antippen und Platz antippen tauscht, Ziehen tauscht; „Schließen“ ohne Wirkung; Telefon-Größen ohne Überlauf, Ziele mindestens 44 px', async ({ page }) => {
    for (const g of [[1100, 700], [750, 342], [390, 664], [320, 568]]) {
      const o = await amAlbum(page, g);
      const a = await lage(page);
      await page.locator('.ov2.reihe .karte[data-i="0"]').click();
      await expect(page.locator('.ov2.reihe .karte[data-i="0"]')).toHaveAttribute('aria-pressed', 'true');
      await page.locator('.ov2.reihe .karte[data-i="1"]').click();
      expect(await lage(page)).toEqual([a[1], a[0], ...a.slice(2)]);
      if (g[0] === 1100) {
        const b0 = await page.locator('.ov2.reihe .karte[data-i="0"]').boundingBox(), b2 = await page.locator('.ov2.reihe .kplatz[data-platz="2"]').boundingBox();
        await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await page.mouse.down();
        await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2, { steps: 8 }); await page.mouse.up();
        expect((await lage(page))[2]).toBe(a[1]);
      }
      const m = await page.evaluate(() => { const b = document.querySelector('.ov2.reihe .mbox').getBoundingClientRect(); return { r: b.right, u: b.bottom, vw: innerWidth, vh: innerHeight, doc: document.documentElement.scrollHeight - innerHeight, k: [...document.querySelectorAll('.ov2.reihe button')].map(x => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }) }; });
      expect(m.r).toBeLessThanOrEqual(m.vw + .5); expect(m.u).toBeLessThanOrEqual(m.vh + .5); expect(m.doc).toBeLessThanOrEqual(0);
      for (const k of m.k) expect(k, g.join('×')).toBeGreaterThanOrEqual(44 - .5);
      // Die Karten sind gemischt: Liegen sie nach dem Tauschen zufällig richtig, wäre „Prüfen“ die Lösung und das Fenster ginge zu (seltener Fehlschlag im Tor). Dann die ersten beiden noch einmal tauschen.
      const richtig = o.karten.map(k => k.text);
      expect(richtig, 'die Beschriftung der Karten ist ihr Kurztext').toEqual(expect.arrayContaining(await lage(page)));
      if ((await lage(page)).join('|') === richtig.join('|')) { await page.locator('.ov2.reihe .karte[data-i="0"]').click(); await page.locator('.ov2.reihe .karte[data-i="1"]').click(); }
      expect((await lage(page)).join('|')).not.toBe(richtig.join('|'));
      // nach „falsch“ (zwei Sätze) bleiben Karten und Knopf ganz im Bild
      await page.locator('#rpruef').click();
      await expect(page.locator('.ov2.reihe .rfrage .bub')).not.toHaveCount(0);
      const sicht = await page.evaluate(() => [...document.querySelectorAll('.ov2.reihe .karte, #rpruef')].every(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + .5; }));
      expect(sicht, g.join('×') + ': Karten und Knopf im Bild nach falsch').toBe(true);
      await page.locator('#rzu').click();
      await expect(page.locator('.ov2.reihe')).toHaveCount(0);
      expect((await gespeichert(page)).erledigt[o.raum + '.' + o.id]).toBeFalsy();
    }
  });

  test('mehrere Blätter: was WELT.notenblaetter auf dem Pult meldet, liegt sichtbar dort; das Notizbuch zeigt beide Blätter', async ({ page }) => {
    await page.goto('/index.html');
    const d = await pultDaten(page);
    const bl = await page.evaluate(() => KOMBI.filter(k => k.stuecke).map(k => k.id));
    expect(bl.length).toBeGreaterThanOrEqual(2);
    await mitStand(page, stand({ raum: d.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], d.raum), tasche: ['karte'], blaetter: bl, flaggen: { ...ANFANG, zehn_uhr: true, blatt_ganz: true, tsch_blatt1: true, blatt1_benannt: true } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor();
    const soll = await page.evaluate(() => WELT.notenblaetter(W.z, RAEUME, KOMBI, KATALOG, GEGENSTAENDE).filter(b => b.wo.art === 'pult' && b.wo.raum === W.z.raum).map(b => b.id));
    expect(soll.length).toBe(bl.length);
    expect(await page.locator('#spl .aufpult').evaluateAll(l => l.map(e => e.dataset.blatt))).toEqual(soll);
    await page.locator('#nbbtn').click();
    await page.locator('[data-t="notenblaetter"]').click();
    expect(await imAbschnitt(page, '.mel.blatt')).toBe(bl.length);
  });

  test('Aktende: der Ort mit akt_ende spricht seine Zeilen, dann der Abschluss mit den geretteten Blättern und dem Gelernten aus den Daten; danach bleibt das Spiel offen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/index.html');
    const e = await aktEndeOrt(page, 1);
    const bl = await page.evaluate(() => KOMBI.filter(k => k.stuecke).map(k => k.id));
    await mitStand(page, stand({ raum: e.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], e.raum), tasche: ['karte'], blaetter: bl, flaggen: { ...ANFANG, zehn_uhr: true, 'gelernt:lebenslauf': true, ...Object.fromEntries(e.wenn.map(f => [f, true])) } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await ort(page, e.id).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(zeileText(e.lines[0]));
    await spricht(page);
    const ae = page.locator('.ov2.aktende');
    await expect(ae).toBeVisible();
    await expect(ae).toHaveAttribute('role', 'dialog');
    await expect(ae.locator('.aeblatt')).toHaveCount(bl.length);
    const namen = await page.evaluate(b => b.map(id => KATALOG.melodien[KOMBI.find(k => k.id === id).melodie].name), bl);
    for (const n of namen) await expect(ae).toContainText(n);
    await expect(ae.locator('.gel li').first()).toContainText(await page.evaluate(() => WELT.notizbuch(W.z, KATALOG, RAEUME).gelernt[0].text.slice(0, 20)));
    await expect(page.locator('#aeweiter')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(ae).toHaveCount(0);
    // Ausschnitt (K28d): ist der nächste Akt nicht freigegeben, bleibt das Kind im Raum; sonst führt der Ausgang in den neuen Raum
    const frei = await page.evaluate(n => { const a = AKTE.find(a => a.akt === n + 1); return !a || a.freigegeben !== false; }, 1);
    if (e.ausgang && frei) { await expect.poll(() => page.evaluate(() => W.z.raum)).not.toBe(e.raum); await aufraeumen(page); }
    if (e.ausgang && !frei) expect(await page.evaluate(() => W.z.raum)).toBe(e.raum);
    await expect.poll(() => page.evaluate(() => W.busy)).toBe(false);
    // das Spiel bleibt offen: ein anderer Ort antwortet
    await klickSchutzVorbei(page);
    const anders = await page.evaluate(i => RAEUME[W.z.raum].orte.find(o => o.id !== i && o.art === 'ansehen' && WELT.sichtbar(W.z, o)).id, e.id);
    await ort(page, anders).click();
    await talk(page).waitFor();
    // kein alter Schlusssatz mehr in den Teilen von ansicht/
    const wurzel = require('path').join(__dirname, '../../');
    const teile = JSON.parse(require('fs').readFileSync(wurzel + 'skripte.json', 'utf8')).filter((f) => f.startsWith('ansicht/'));
    expect(teile.map((f) => require('fs').readFileSync(wurzel + f, 'utf8')).join('\n')).not.toContain('Das erste von acht');
    expect(fehler).toEqual([]);
  });

  test('Drehorgelspieler: der Knoten mit takt öffnet über „Im Takt drehen“ das Kurbeln im Takt mit der Melodie in seiner Fassung (Daten); das Geschenk (zeigt) lässt das Notizbuch leuchten', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/index.html');
    const t = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) for (const [k, n] of Object.entries(o.knoten || {})) if (n.takt) return { raum, ort: o.id, knoten: k, takt: n.takt, klang: KATALOG.melodien[n.takt.melodie].klang[n.takt.fassung] }; });
    expect(t).toBeTruthy();
    await mitStand(page, stand({ raum: t.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], t.raum), tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ['gehoert:' + t.takt.melodie]: true, ['notiert:' + t.takt.melodie]: true } }));
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    // direkt in den Knoten (die Antworten davor sind Sache von kern)
    await page.evaluate(([o, k]) => { W.busy = true; gespraech({ art: 'gespraech', ort: o, knoten: k }); }, [t.ort, t.knoten]);
    await talk(page).waitFor();
    await page.locator('#taktspiel #taktoeffne').click();
    await page.waitForFunction(() => window.__takt.kurbel, null, { timeout: 15000 });   // die Drehorgel kurbelt im Takt: Pip fragt zuerst nach dem Kennenlernen
    expect(await page.evaluate(() => window.__takt.kurbel.art)).toBe('angebot');
    expect(decodeURI(await page.evaluate(() => window.__takt.kurbel.e0.stueck.datei))).toBe(t.klang.replace('audio/stuecke/', ''));
    expect(fehler).toEqual([]);
  });
});

test.describe('Hinweis, Aktende und Stadtplan nach K29', () => {
  async function draussen(page, flaggen = {}) {
    await mitStand(page, stand({ raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...flaggen } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  }
  test('Pip fragt WELT.hinweis mit dem Stadtplan (sechstes Argument); nennt er bei der dritten Stufe ein Ziel, leuchtet die Stelle, bis das Kind sie antippt, und die Station auf dem Stadtplan', async ({ page }) => {
    await draussen(page);
    const ziel = await page.evaluate(() => RAEUME.markt.orte.find(o => o.art === 'ansehen' && WELT.sichtbar(W.z, o)).id);
    await page.evaluate(z => { window.__args = null; const h = WELT.hinweis; WELT.hinweis = (...a) => { window.__args = a.length; window.__karte = a[5] === KARTE; return { text: 'P|Probe', stufe: 2, weiter: { raum: 'markt', ort: z } }; }; }, ziel);
    await page.locator('#pip').click();
    expect(await page.evaluate(() => [window.__args, window.__karte])).toEqual([6, true]);
    await expect(ort(page, ziel)).toHaveClass(/zielort/);
    await spricht(page);
    // auf dem Stadtplan leuchtet die Station des Zielraums
    await page.locator('#inv .slot.plan').click();
    await expect(page.locator(`.ov2.karte .pin.ziel[data-st="${await page.evaluate(() => WELT.stationVon(KARTE, 'markt'))}"]`)).toHaveCount(1);
    await page.keyboard.press('Escape');
    await klickSchutzVorbei(page);
    await ort(page, ziel).click();
    await expect(ort(page, ziel)).not.toHaveClass(/zielort/);
  });

  test('Stadtplan: nur sichtbare Stationen (WELT.stationen); eine gesperrte zeigt ein Schloss und gibt ihre Auskunft, statt hinzufahren', async ({ page }) => {
    await draussen(page);
    const st = await page.evaluate(() => WELT.stationen(W.z, KARTE));
    const alle = await page.evaluate(() => Object.keys(KARTE.stationen));
    const gesperrt = st.find(s => s.gesperrt), versteckt = alle.filter(id => !st.some(s => s.id === id));
    expect(gesperrt, 'eine gesperrte Station').toBeTruthy();
    await page.locator('#inv .slot.plan').click();
    for (const id of versteckt) await expect(page.locator(`.ov2.karte [data-st="${id}"]`)).toHaveCount(0);
    await expect(page.locator(`.ov2.karte .pin.gesperrt[data-st="${gesperrt.id}"]`)).toHaveCount(1);
    await expect(page.locator(`.ov2.karte button[data-st="${gesperrt.id}"]`)).toHaveAttribute('aria-label', /noch zu/);
    await page.locator(`.ov2.karte button[data-st="${gesperrt.id}"]`).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(zeileText(gesperrt.lines[0]));
    expect(await page.evaluate(() => W.z.raum)).toBe('markt');
  });

  test('Aktende mit Titel, „zwei von acht“ und Ausblick aus den Daten (AKTE, BLAETTER_GESAMT)', async ({ page }) => {
    await page.goto('/index.html');
    const e = await aktEndeOrt(page, 1);
    const a = await page.evaluate(() => ({ titel: AKTE.find(x => x.akt === 1).titel, ausblick: AKTE.find(x => x.akt === 1).ausblick, gesamt: BLAETTER_GESAMT, bl: KOMBI.filter(k => k.stuecke).map(k => k.id) }));
    await mitStand(page, stand({ raum: e.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], e.raum), tasche: ['karte'], blaetter: a.bl, flaggen: { ...ANFANG, zehn_uhr: true, ...Object.fromEntries(e.wenn.map(f => [f, true])) } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await ort(page, e.id).click(); await spricht(page);
    const ae = page.locator('.ov2.aktende');
    await expect(ae.locator('#aktende-titel')).toContainText(a.titel);
    const zahl = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'];
    await expect(ae.locator('h3').first()).toContainText(new RegExp(`${zahl[a.bl.length]} von ${zahl[a.gesamt]} Notenblättern`, 'i'));
    for (const l of a.ausblick) await expect(ae.locator('.aeausblick')).toContainText(zeileText(l));
  });
});
