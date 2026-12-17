/* Karte und Stadtplan: Öffnen, Ziele, Tastatur, Marke, Stadtplan-Knopf in der Leiste */
const { test, expect } = require('@playwright/test');
const { ANFANG, R, blase, gespeichert, karte, klickSchutzVorbei, mitStand, neuesSpiel, nimm, ohneFehler, ort, sagt, spricht, stand, talk, text, titel } = require('./hilfen/basis');

test.describe('Karte als Mittelpunkt', () => {
  test('der Wegweiser öffnet die Karte mit drei Zielen, die aktuelle Station trägt 📍', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await expect(karte(page)).toBeVisible();
    const sichtbar = await page.evaluate(() => { const k = sichtbareKarte(KARTE, WELT.stationen(W.z, KARTE), 'markt'); return { st: Object.keys(k.stationen).length, wege: k.wege.length }; }); // seit K29 nur sichtbare Stationen
    await expect(karte(page).locator('button[data-st]')).toHaveCount(sichtbar.st);
    await expect(karte(page).locator('button[data-st="markt"]')).toContainText('📍');
    await expect(karte(page).locator('button[data-st="theater"]')).not.toContainText('📍');
    await expect(karte(page).locator('button[data-st="markt"]')).toHaveAccessibleName(/Weihnachtsmarkt \(hier\)/);
    // Kartenbild als erstes Kind der Zeichnung, Wege und Pins darüber
    await expect(karte(page).locator('svg.kartesvg > image').first()).toHaveAttribute('href', 'img/karte.jpg');
    await expect(karte(page).locator('svg.kartesvg polyline.kpfad')).toHaveCount(sichtbar.wege);
    await expect(karte(page).locator('svg.kartesvg g.pin')).toHaveCount(sichtbar.st);
    await expect(karte(page).locator('svg.kartesvg g.pin.hier')).toHaveAttribute('data-st', 'markt');
    expect(fehler).toEqual([]);
  });

  test('Klick auf Theater führt vor das Theater, dort liegt der Rückweg zur Karte', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).locator('button[data-st="theater"]').click();
    await expect(titel(page)).toContainText(R.theater_aussen.titel);
    await expect(karte(page)).toHaveCount(0);
    await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    const s = await gespeichert(page);
    expect(s.raum).toBe('theater_aussen');
    // Im Außenraum ist die Station Theater die aktuelle
    await ort(page, 'strasse').click();
    await expect(karte(page).locator('button[data-st="theater"]')).toContainText('📍');
    await expect(karte(page).locator('button[data-st="markt"]')).not.toContainText('📍');
    // weiter zum Buchladen: Außenraum des Buchladens
    await karte(page).locator('button[data-st="buchladen"]').click();
    await expect(titel(page)).toContainText(R.buchladen_aussen.titel);
    expect((await gespeichert(page)).raum).toBe('buchladen_aussen');
  });

  test('Antippen eines Pins auf der Zeichnung fährt ebenfalls', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).locator('svg.kartesvg g.pin[data-st="buchladen"] circle.treffer').click();
    await expect(titel(page)).toContainText(R.buchladen_aussen.titel);
  });

  test('Escape und Zurück schließen die Karte, die Seite dahinter ist wieder frei', async ({ page }) => {
    await neuesSpiel(page);
    for (const wie of ['escape', 'zurueck', 'hier']) {
      await ort(page, 'wegweiser').click();
      await karte(page).waitFor();
      if (wie === 'escape') await page.keyboard.press('Escape');
      else if (wie === 'zurueck') await karte(page).locator('#kzu').click();
      else await karte(page).locator('button[data-st="markt"]').click(); // Fahrt in die aktuelle Station: bleibt
      await expect(karte(page), wie).toHaveCount(0);
      await expect(page.locator('.play'), wie).not.toHaveAttribute('inert', '');
      await expect(titel(page), wie).toContainText(R.markt.titel);
      // Der Fokus liegt wieder auf einem Ort im Raum, und Orte lassen sich bedienen
      expect(await page.evaluate(() => !!document.activeElement.closest('#spl')), wie).toBe(true);
    }
  });

  test('Tastatur: Fokus bleibt in der Karte, Enter auf einem Ziel fährt', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).waitFor();
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    await expect(karte(page)).toHaveAttribute('aria-modal', 'true');
    await expect(karte(page)).toHaveAttribute('aria-label', 'Karte');
    // Der Fokus beginnt auf dem ersten Ziel, das nicht die aktuelle Station ist
    await expect(page.locator(':focus')).toHaveAttribute('data-st', 'theater');
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement.closest('.ov2.karte')), 'Tab ' + (i + 1)).toBe(true);
    }
    await page.locator('button[data-st="buchladen"]').focus();
    await page.keyboard.press('Enter');
    await expect(titel(page)).toContainText(R.buchladen_aussen.titel);
  });

  test('der Wegweiser selbst ist per Tastatur erreichbar', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').focus();
    await page.keyboard.press('Enter');
    await expect(karte(page)).toBeVisible();
  });

  test('die Karte räumt sich weg, wenn das Spiel verlassen wird', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).waitFor();
    await page.evaluate(() => draw()); // wie die Zurück-Taste im Kopf
    await expect(karte(page)).toHaveCount(0, { timeout: 2000 });
    await expect(page.locator('#weltgo')).toBeVisible();
  });

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('die Marke läuft sichtbar, währenddessen sind Knöpfe gesperrt und Escape wirkt nicht', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      const start = await page.locator('#kmarke').getAttribute('transform');
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(500);
      const mitte = await page.locator('#kmarke').getAttribute('transform');
      expect(mitte).not.toBe(start);
      await expect(karte(page).locator('button[data-st="buchladen"]')).toBeDisabled();
      await page.keyboard.press('Escape');
      await expect(karte(page)).toHaveCount(1);
      await expect(titel(page)).toContainText(R.theater_aussen.titel, { timeout: 15000 });
      await expect(karte(page)).toHaveCount(0);
    });

    test('Zurück während der Fahrt (Spiel verlassen) räumt die Karte weg', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(300);
      await page.evaluate(() => draw());
      await expect(karte(page)).toHaveCount(0, { timeout: 2000 });
      await expect(page.locator('#weltgo')).toBeVisible();
    });
  });

  for (const [b, h] of [[1100, 700], [667, 375], [568, 320]]) {
    test.describe(`${b}×${h}`, () => {
      test.use({ viewport: { width: b, height: h } });
      test('Karte, Ziele und Zurück passen ohne Scrollen', async ({ page }) => {
        await neuesSpiel(page);
        await klickSchutzVorbei(page);
        await ort(page, 'wegweiser').click();
        await karte(page).waitFor();
        const m = await page.evaluate(() => {
          const o = document.querySelector('.ov2.karte'), r = s => document.querySelector(s).getBoundingClientRect();
          return { ueberstand: o.scrollHeight - o.clientHeight, titelOben: r('.mbox .q').top, zuruckUnten: r('#kzu').bottom, hoehe: innerHeight, kartenBreite: r('.kartesvg').width, boxBreite: r('.mbox').width };
        });
        expect(m.ueberstand, 'Karte scrollt').toBeLessThanOrEqual(1);
        expect(m.titelOben).toBeGreaterThanOrEqual(0);
        expect(m.zuruckUnten).toBeLessThanOrEqual(m.hoehe);
        expect(m.kartenBreite).toBeLessThanOrEqual(m.boxBreite);
      });
    });
  }
});

/* ---------- Karte: Tastatur, Fahrt, Beschriftung (A8b) ---------- */
test.describe('Karte nachgebessert', () => {
  const oeffne = async page => { await ort(page, 'wegweiser').click(); await karte(page).waitFor(); };
  const imFenster = page => page.evaluate(() => !!document.activeElement.closest('.ov2.karte'));
  const marke = async page => (await page.locator('#kmarke').getAttribute('transform')).match(/-?[\d.]+/g).map(Number);

  test('Escape schließt auch nach einem Mausklick auf den Titel oder neben die Box', async ({ page }) => {
    await neuesSpiel(page);
    for (const wo of ['titel', 'rand']) {
      await oeffne(page);
      if (wo === 'titel') await karte(page).locator('.mbox .q').click();
      else await karte(page).click({ position: { x: 3, y: 3 } });
      expect(await page.evaluate(() => document.activeElement.matches('button')), wo).toBe(false);
      await page.keyboard.press('Escape');
      await expect(karte(page), wo).toHaveCount(0);
      await expect(page.locator('.play'), wo).not.toHaveAttribute('inert', '');
    }
  });

  test('Tab und Shift+Tab laufen im Kreis, auch wenn der Fokus auf body liegt', async ({ page }) => {
    await neuesSpiel(page);
    await oeffne(page);
    await page.evaluate(() => document.activeElement.blur());
    expect(await page.evaluate(() => document.activeElement.tagName)).toBe('BODY');
    await page.keyboard.press('Tab');
    expect(await imFenster(page)).toBe(true);
    await expect(page.locator(':focus')).toHaveAttribute('data-st', 'markt'); // erste Schaltfläche in der Reihenfolge
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator(':focus')).toHaveAttribute('id', 'kzu'); // letzte Schaltfläche
  });

  test('die aktuelle Station im Außenraum zu wählen, lässt Raum und Standort unverändert', async ({ page }) => {
    await mitStand(page, stand({ raum: 'theater_aussen', pos: [60, 90] }));
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await ort(page, 'strasse').click();
    await karte(page).waitFor();
    const vorher = await gespeichert(page);
    expect(vorher.pos).not.toEqual([20, 90]); // der Einstieg von „Theater“ wäre ein anderer Punkt
    await karte(page).locator('button[data-st="theater"]').click();
    await expect(karte(page)).toHaveCount(0);
    const nachher = await gespeichert(page);
    expect(nachher.raum).toBe('theater_aussen');
    expect(nachher.pos).toEqual(vorher.pos);
    expect(await page.evaluate(() => document.activeElement.dataset.id)).toBe('strasse');
  });

  test('Pins und Beschriftungen stehen so im Markup, wie karteGeometrie sie liefert', async ({ page }) => {
    await neuesSpiel(page);
    await oeffne(page);
    const m = await page.evaluate(() => {
      const geo = karteGeometrie(sichtbareKarte(KARTE, WELT.stationen(W.z, KARTE), 'markt'), 'markt');
      return geo.pins.map(p => {
        const g = document.querySelector(`.kartesvg g.pin[data-st="${p.id}"]`), t = g.querySelector('text');
        return { id: p.id, soll: p, transform: g.getAttribute('transform'), y: +t.getAttribute('y'), x: +(t.getAttribute('x') || 0), anker: t.getAttribute('text-anchor'), hier: g.classList.contains('hier') };
      });
    });
    expect(m).toHaveLength(await page.evaluate(() => WELT.stationen(W.z, KARTE).length));
    for (const e of m) {
      expect(e.transform, e.id).toBe(`translate(${e.soll.x} ${e.soll.y})`);
      expect(e.y, e.id).toBeCloseTo(e.soll.ly - e.soll.y, 1);
      expect(e.x, e.id).toBeCloseTo(e.soll.lx - e.soll.x, 1);
      expect(e.anker, e.id).toBe(e.soll.anker);
      expect(e.hier, e.id).toBe(e.id === 'markt');
    }
  });

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });

    test('die Marke startet an der aktuellen Station und läuft zum Ziel', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      const s = await page.evaluate(() => KARTE.stationen);
      expect(await marke(page)).toEqual([s.markt.x, s.markt.y]);
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(500);
      const mitte = await marke(page), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const ziel = [s.theater.x, s.theater.y], start = [s.markt.x, s.markt.y];
      expect(d(mitte, start)).toBeGreaterThan(5);
      expect(d(mitte, ziel)).toBeLessThan(d(start, ziel));
      await expect(titel(page)).toContainText(R.theater_aussen.titel, { timeout: 6000 });
    });

    test('die längste Fahrt dauert höchstens 2,5 Sekunden', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      // Zeit im Browser messen: vom Klick auf das Ziel bis die Karte aus dem Dokument verschwindet
      const dauer = await page.evaluate(() => new Promise(res => {
        const b = document.querySelector('.ov2.karte button[data-st="theater"]'), t0 = performance.now();
        const w = setInterval(() => { if (!document.querySelector('.ov2.karte')) { clearInterval(w); res(performance.now() - t0); } }, 20);
        b.click();
      }));
      expect(dauer).toBeGreaterThan(800); // man sieht die Fahrt
      expect(dauer).toBeLessThan(2500);
    });

    test('ein Pin mitten in der Fahrt startet keine zweite Fahrt', async ({ page }) => {
      await neuesSpiel(page);
      await page.evaluate(() => { window.__reisen = 0; const o = WELT.reise; WELT.reise = (...a) => { window.__reisen++; return o(...a); }; });
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(300);
      await karte(page).locator('svg.kartesvg g.pin[data-st="buchladen"] circle.treffer').click({ force: true });
      await expect(karte(page)).toHaveCount(0, { timeout: 6000 });
      await page.waitForTimeout(500);
      await expect(titel(page)).toContainText(R.theater_aussen.titel);
      expect(await page.evaluate(() => window.__reisen)).toBe(1);
      expect((await gespeichert(page)).raum).toBe('theater_aussen');
    });

    test('Escape mit dem Fokus auf der Karte selbst schließt sie mitten in der Fahrt nicht', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(300);
      expect(await imFenster(page)).toBe(true); // der gesperrte Knopf nimmt den Fokus nicht mit auf die Seite
      await page.evaluate(() => document.querySelector('.ov2.karte').focus());
      await page.keyboard.press('Escape');
      await page.keyboard.press('Tab');
      await expect(karte(page)).toHaveCount(1);
      await expect(page.locator('.play')).toHaveAttribute('inert', '');
      await expect(titel(page)).toContainText(R.theater_aussen.titel, { timeout: 6000 });
    });
  });
});

/* ---------- Stadtplan in der Leiste (A16b) ---------- */
test.describe('Stadtplan in der Leiste (A16b)', () => {
  const plan = page => page.locator('#inv [data-g="karte"]');
  async function starte(page, raum, flaggen = ANFANG, zusatz = {}) {
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum).catch(() => null);
    await mitStand(page, stand({ raum, pos: pos || [60, 88], tasche: ['karte'], flaggen, ...zusatz }));
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await klickSchutzVorbei(page);
  }
  /* Spielstand ohne die reinen Merker (zaehler: zuletzt gezeigte Antwort; ein leeres gesehen ergänzt WELT beim ersten Zugriff) */
  const zustand = page => page.evaluate(() => { const z = JSON.parse(JSON.stringify(W.z)); delete z.zaehler; if (z.gesehen && !Object.keys(z.gesehen).length) delete z.gesehen; return z; });
  /* Räume mit und ohne Ausgang zur Stadt laut Daten */
  const raeume = page => page.evaluate(() => { const da = [], drin = []; for (const r of Object.keys(RAEUME)) (WELT.karteHier(RAEUME, { raum: r, flaggen: { pip_da: true, nb_da: true, hat_karte: true } }) ? da : drin).push(r); return { da, drin }; });

  test('der Plan ist ein Knopf „Stadtplan öffnen“: beschriftet, mindestens 44 px, nicht wählbar, mit Kartenbild und Beschriftung im Fokus', async ({ page }) => {
    await starte(page, 'markt');
    await page.goto('/index.html'); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor();
    await expect(plan(page)).toHaveAccessibleName('Stadtplan öffnen');
    expect(await plan(page).getAttribute('aria-pressed')).toBeNull();
    const b = await plan(page).boundingBox();
    expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44);
    await expect(plan(page).locator('img.pz')).toHaveAttribute('src', 'img/gegenstaende/stadtplan.webp'); // das gezeichnete Bild des Stadtplans
    expect(await plan(page).locator('.plancap').evaluate(e => getComputedStyle(e).opacity)).toBe('0');
    let im = false;
    for (let i = 0; i < 20 && !im; i++) { await page.keyboard.press('Tab'); im = await page.evaluate(() => document.activeElement.dataset.g === 'karte'); }
    expect(im).toBe(true);
    expect(await plan(page).locator('.plancap').evaluate(e => getComputedStyle(e).opacity)).toBe('1');
    // die Karte steht in keiner Kombination
    expect(await page.evaluate(() => KOMBI.some(k => k.a === 'karte' || k.b === 'karte'))).toBe(false);
  });

  test('draußen: in jedem Raum mit Ausgang zur Stadt öffnet der Knopf sofort die Karte (ohne Laufen), Escape bringt den Fokus zurück auf den Knopf', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitStand(page, null);
    const { da } = await raeume(page);
    expect(da.length).toBeGreaterThanOrEqual(3);
    for (const raum of da) {
      await starte(page, raum);
      const vorher = await page.evaluate(() => W.z.pos.slice());
      await plan(page).click();
      if (await page.evaluate(r => RAEUME[r].nah === true, raum)) { // Nahansicht (Plakattafel): der Plan führt zuerst zurück vor das Theater (WELT.karteHier)
        await expect.poll(() => page.evaluate(() => W.z.raum), raum).not.toBe(raum);
        continue;
      }
      await expect(karte(page), raum).toBeVisible();
      const st = await page.evaluate(() => WELT.stationVon(KARTE, W.z.raum));
      await expect(karte(page).locator(`button[data-st="${st}"]`)).toContainText('📍');
      expect(await page.evaluate(() => W.z.pos), 'die Figur läuft nicht').toEqual(vorher);
      await page.keyboard.press('Escape');
      await expect(karte(page)).toHaveCount(0);
      await expect(plan(page)).toBeFocused();
    }
    expect(fehler).toEqual([]);
  });

  test('draußen derselbe Weg wie der Ausgang: Reise mit dem Knopf führt zur Station', async ({ page }) => {
    await starte(page, 'markt');
    await plan(page).click();
    await karte(page).locator('button[data-st="theater"]').click();
    await expect(titel(page)).toContainText(await page.evaluate(() => RAEUME[KARTE.stationen.theater.einstieg[0]].titel));
  });

  test('drinnen: keine Karte, eine Antwort aus dem Vorrat in der kleinen Sprechblase, nie zweimal dieselbe; der Spielstand bleibt gleich', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitStand(page, null);
    const { drin } = await raeume(page);
    expect(drin.length).toBeGreaterThanOrEqual(3);
    const vorrat = await page.evaluate(() => KARTE_DRINNEN.map(z => z.slice(z.indexOf('|') + 1)));
    for (const raum of drin.filter(r => r !== 'foyer').slice(0, 3)) {
      await starte(page, raum);
      const z0 = await zustand(page);
      let vorher = null;
      for (let i = 0; i < 3; i++) {
        await plan(page).click();
        await expect(blase(page), raum).toBeVisible();
        expect(await karte(page).count()).toBe(0);
        const t = await blase(page).locator('.say').evaluate(e => e.lastChild.textContent);
        expect(vorrat).toContain(t);
        expect(t).not.toBe(vorher);
        vorher = t;
      }
      expect(await zustand(page), 'Zustand unverändert').toEqual(z0);
      await expect(page.locator('#leer')).toHaveAttribute('role', 'status');
      await expect(plan(page)).toBeFocused();
    }
    expect(fehler).toEqual([]);
  });

  test('ohne hat_karte sperrt der Knopf draußen wie der Ausgang, mit dessen Sperrgrund', async ({ page }) => {
    await starte(page, 'markt', { pip_da: true, nb_da: true });
    const grund = await page.evaluate(() => WELT.karteHier(RAEUME, W.z).sperrgrund);
    await plan(page).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(grund));
    await expect(karte(page)).toHaveCount(0);
  });

  test('der Knopf tut nichts im Gespräch, im Rätsel und bei offenem Notizbuch; Doppeltipp öffnet die Karte nur einmal', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, 'markt');
    await ort(page, 'hebel').click();
    await talk(page).waitFor();
    await plan(page).click();
    expect(await karte(page).count()).toBe(0);
    expect(await blase(page).count()).toBe(0);
    await spricht(page);
    await page.locator('#nbbtn').click();
    await page.evaluate(() => stadtplan());
    expect(await karte(page).count()).toBe(0);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    expect(await karte(page).count(), 'auch nicht nachträglich, wenn das Notizbuch zu ist').toBe(0);
    await starte(page, 'buero');
    await ort(page, 'schublade').click();
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    await page.evaluate(() => stadtplan());
    expect(await blase(page).count()).toBe(0);
    await page.locator('#zurueck').click();
    await starte(page, 'markt');
    await plan(page).dblclick();
    await expect(karte(page)).toHaveCount(1);
    await page.waitForTimeout(300);
    await expect(karte(page)).toHaveCount(1); // der zweite Tipp schließt und fährt nicht
    expect(fehler).toEqual([]);
  });

  test('der Stadtplan kombiniert nicht mit der Hand: die Karte öffnet sich, der Gegenstand bleibt in der Hand (draußen und drinnen)', async ({ page }) => {
    await starte(page, 'markt', ANFANG, { tasche: ['karte', 'schluessel'] });
    await nimm(page, 'schluessel');
    await plan(page).click();
    await expect(karte(page)).toBeVisible();
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => W.z.hand)).toBe('schluessel');
    await expect(talk(page)).toHaveCount(0); // kein „Das passt nicht“
    await starte(page, 'buero', ANFANG, { tasche: ['karte', 'schluessel'] });
    await nimm(page, 'schluessel');
    await plan(page).click();
    await expect(blase(page)).toBeVisible();
    expect(await page.evaluate(() => W.z.hand)).toBe('schluessel');
  });

  test('Tastatur: Enter auf dem Knopf öffnet die Karte, Escape schließt sie und der Fokus liegt wieder auf dem Knopf', async ({ page }) => {
    await starte(page, 'theater_aussen');
    await plan(page).focus();
    await page.keyboard.press('Enter');
    await expect(karte(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(plan(page)).toBeFocused();
  });
});
