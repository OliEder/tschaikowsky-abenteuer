/* Szene: Proportionen, Tippstellen, Leerklicks, Maßstab je Raum, Raumbild je Zustand */
const { test, expect } = require('@playwright/test');
const { ANFANG, aktEndeOrt, ansehenG, aufraeumen, blase, ganzNeu, gespeichert, karte, klickSchutzVorbei, leereStelle, marktStand, mitStand, neuesSpiel, ohneFehler, ort, sagt, spricht, stand, szenenOrt, talk, titel, zeileText } = require('./hilfen/basis');

test.describe('Proportionen, Tippstellen und Leerklicks (A13b)', () => {
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
  }
  const stil = (page, sel, prop) => page.locator(sel).first().evaluate((e, p) => getComputedStyle(e)[p], prop);

  test('Standard: keine Ringe, Symbole, Häkchen oder Beschriftungen sichtbar, nur unsichtbare Tippflächen mit Zeiger', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ erledigt: { 'buero.schublade': true } }));
    for (const s of ['.halo', '.em', '.ck', '.ring', '.sym']) await expect(page.locator('#spl ' + s), s).toHaveCount(0);
    const n = await page.locator('#spl .sp').count();
    expect(n).toBeGreaterThan(3);
    await expect(page.locator('#spl .sp .treffer')).toHaveCount(n);
    expect(await stil(page, '#spl .sp:not(.fig) .treffer', 'fill')).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    expect(await stil(page, '#spl .sp:not(.fig) .cap', 'opacity')).toBe('0');
    expect(await stil(page, '#spl .sp', 'cursor')).toBe('pointer');
    // Pip und Notizbuch bleiben sichtbar
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('#nbbtn')).toBeVisible();
    // jede Tippfläche ist auch im niedrigen Querformat mindestens 44 px groß
    await page.setViewportSize({ width: 568, height: 320 });
    for (const b of await page.locator('#spl .sp .treffer').all()) { const r = await b.boundingBox(); expect(r.width).toBeGreaterThanOrEqual(44); expect(r.height).toBeGreaterThanOrEqual(44); }
    expect(fehler).toEqual([]);
  });

  test('Tastatur: Fokusring und Beschriftung erscheinen nur im Fokus', async ({ page }) => {
    await starte(page, stand());
    let id = null;
    for (let i = 0; i < 25 && !id; i++) { await page.keyboard.press('Tab'); id = await page.evaluate(() => { const a = document.activeElement.closest('#spl .sp:not(.fig):not(.versteck)'); return a && a.dataset.id; }); }
    expect(id).toBeTruthy();
    const g = `#spl [data-id="${id}"]`;
    expect(await stil(page, g + ' .cap', 'opacity')).toBe('1');
    expect(await stil(page, g + ' .treffer', 'stroke')).toBe('rgb(255, 255, 255)');
    const anderer = await page.evaluate(i => [...document.querySelectorAll('#spl .sp:not(.fig):not(.versteck)')].find(e => e.dataset.id !== i).dataset.id, id);
    expect(await stil(page, `#spl [data-id="${anderer}"] .cap`, 'opacity')).toBe('0');
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => W.busy || !!document.querySelector('.ov2'))).toBe(true);
  });

  test('Schalter „Tippstellen zeigen“: Auge im Kopf, aria-pressed, blendet Ringe und Beschriftungen ein und wird gespeichert', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ erledigt: { 'buero.schublade': true } }));
    const s = page.locator('#tipps');
    await expect(s).toBeVisible();
    await expect(s).toHaveAccessibleName('Tippstellen zeigen');
    await expect(s).toHaveAttribute('aria-pressed', 'false');
    const b = await s.boundingBox();
    expect(b.height).toBeGreaterThanOrEqual(44);
    await s.click();
    await expect(s).toHaveAttribute('aria-pressed', 'true');
    await expect(s).toBeFocused();
    const n = await page.locator('#spl .sp:not(.fig):not(.versteck)').count(); // der versteckte Nussknacker bleibt ohne Ring
    await expect(page.locator('#spl .halo')).toHaveCount(n);
    await expect(page.locator('#spl .em')).toHaveCount(n);
    await expect(page.locator('#spl .ck')).toHaveCount(1); // die gelöste Schublade
    expect(await stil(page, '#spl .sp:not(.fig) .cap', 'opacity')).toBe('1');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nuss-v2')).tippstellen)).toBe(true);
    // bleibt nach dem Neuladen und in einem anderen Raum
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await expect(page.locator('#tipps')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#spl .halo').first()).toBeVisible();
    await page.locator('#tipps').click();
    await expect(page.locator('#tipps')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#spl .halo')).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nuss-v2')).tippstellen)).toBe(false);
    await expect(page.locator('#tipps')).toHaveCount(1); // nie doppelt
    expect(fehler).toEqual([]);
  });

  test('Antippen gibt eine kurze Rückmeldung an der Stelle (Schimmer), die wieder verschwindet', async ({ page }) => {
    await starte(page, stand());
    await page.evaluate(() => { window.schimmerGesehen = []; new MutationObserver(() => { const c = document.querySelector('#fx .schimmer'); if (c) window.schimmerGesehen.push([+c.getAttribute('cx'), +c.getAttribute('cy')]); }).observe(document.querySelector('#sc'), { childList: true, subtree: true }); });
    await ort(page, 'kalender').click();
    await expect.poll(() => page.evaluate(() => window.schimmerGesehen.length)).toBeGreaterThan(0);
    const k = await page.evaluate(() => RAEUME.buero.orte.find(o => o.id === 'kalender'));
    expect(await page.evaluate(() => window.schimmerGesehen[0])).toEqual([k.x, k.y]);
    await expect(page.locator('#fx .schimmer')).toHaveCount(0, { timeout: 2000 });
  });

  test('Leerklick: kleine Sprechblase an der Stelle mit einer Antwort aus dem Vorrat, die Figur läuft nicht, gespeichert, nie zweimal dieselbe hintereinander', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, marktStand());
    await expect(page.locator('#leer')).toHaveAttribute('role', 'status'); // feste Live-Region, vor dem ersten Klick
    const vorrat = await page.evaluate(() => [...LEER.allgemein, ...LEER.markt].map(l => l.map(z => z.slice(z.indexOf('|') + 1)).join(' ')));
    const p = await leereStelle(page);
    expect(p).toBeTruthy();
    const pos = await page.evaluate(() => W.z.pos.slice());
    let vorher = null;
    for (let i = 0; i < 6; i++) {
      await page.mouse.click(p.x, p.y);
      await expect(blase(page)).toBeVisible();
      const t = (await blase(page).locator('.say').evaluateAll(l => l.map(e => e.lastChild.textContent))).join(' ');
      expect(vorrat).toContain(t);
      expect(t, 'zweimal hintereinander').not.toBe(vorher);
      vorher = t;
      expect(await page.evaluate(() => W.busy)).toBe(false);
    }
    expect(await page.evaluate(() => W.z.pos)).toEqual(pos); // keine Bewegung
    await expect(talk(page)).toHaveCount(0);
    const s = await gespeichert(page);
    expect(Number.isInteger(s.zaehler.zuletzt.leer)).toBe(true);
    // die Blase liegt bei der Stelle und im Bild
    const b = await blase(page).boundingBox(), vp = page.viewportSize();
    expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
    expect(b.y).toBeGreaterThanOrEqual(0); expect(b.y + b.height).toBeLessThanOrEqual(vp.height);
    expect(Math.abs(b.x + b.width / 2 - p.x) < b.width / 2 + 10).toBe(true);
    // sie fängt keine Klicks: ein Ort darunter oder daneben bleibt erreichbar, und Antippen räumt sie weg
    expect(await stil(page, '#leer .leerblase', 'pointerEvents')).toBe('none');
    await ort(page, 'hebel').click();
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
    await talk(page).waitFor();
    expect(fehler).toEqual([]);
  });

  test('Leerklick verschwindet von selbst und bei einem Raumwechsel', async ({ page }) => {
    await starte(page, stand());
    const p = await leereStelle(page);
    await page.mouse.click(p.x, p.y);
    await expect(blase(page)).toBeVisible();
    await expect(blase(page)).toHaveCount(0, { timeout: 15000 });
    await page.mouse.click(p.x, p.y);
    await expect(blase(page)).toBeVisible();
    await page.evaluate(() => { W.z.raum = 'markt'; zeigeRaum(); });
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
  });

  test('kein Leerklick auf Knöpfe, Leiste, Fenster, im Gespräch und im Rätsel; vor pip_da spricht Pip nicht', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ tasche: ['karte', 'blatt_a'] }));
    const p = await leereStelle(page);
    await ansehenG(page, 'blatt_a'); // öffnet seit A20 über die Tasche die Ansicht
    await expect(page.locator('.ov2.ansicht')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('#tipps').click();
    await page.locator('#tipps').click();
    await page.locator('#nbbtn').click();
    await page.locator('.ov2.notizbuch .buchbild').click({ position: { x: 3, y: 3 } });
    await page.mouse.click(5, 5);
    await page.keyboard.press('Escape');
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
    // im Gespräch (busy)
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    await page.mouse.click(p.x, p.y);
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
    await spricht(page);
    // im Rätsel
    await ort(page, 'schublade').click();
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    await page.mouse.click(p.x, p.y);
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
    await page.locator('#zurueck').click();
    expect(fehler).toEqual([]);
  });

  test('vor pip_da kommen nur Antworten ohne Pip', async ({ page }) => {
    // die Anfangsszene ist geführt (kein Beenden, Leerklicks warten): ein freies Spiel, in dem pip_da noch fehlt
    await neuesSpiel(page);
    await page.evaluate(() => { delete W.z.flaggen.pip_da; });
    await klickSchutzVorbei(page);
    const pip = await page.evaluate(() => WHO.P[1]);
    const p = await leereStelle(page);
    for (let i = 0; i < 8; i++) {
      await page.mouse.click(p.x, p.y);
      await expect(blase(page)).toBeVisible();
      await expect(blase(page).locator('.who')).not.toHaveText(pip);
    }
  });

  test('Doppelklick auf „Zurück“ der Karte: der zweite Klick wird kein Leerklick', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).waitFor();
    await karte(page).locator('#kzu').dblclick();
    await expect(karte(page)).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
    await expect(talk(page)).toHaveCount(0);
  });

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('die Blase erscheint mit kleiner Animation, die Figur läuft nicht', async ({ page }) => {
      await starte(page, stand());
      const p = await leereStelle(page);
      const t = await page.locator('#held').getAttribute('transform');
      await page.mouse.click(p.x, p.y);
      await expect(blase(page)).toHaveClass(/auf/);
      await page.waitForTimeout(400);
      expect(await page.locator('#held').getAttribute('transform')).toBe(t);
    });
  });
  test('bei reduzierter Bewegung erscheint die Blase ohne Animation', async ({ page }) => {
    await starte(page, stand());
    const p = await leereStelle(page);
    await page.mouse.click(p.x, p.y);
    await expect(blase(page)).toBeVisible();
    await expect(blase(page)).not.toHaveClass(/auf/);
  });

  test('Proportionen: das Kind ist kleiner als Tschaikowski, größer als Pip, vorn größer als weiter hinten', async ({ page }) => {
    await ganzNeu(page);
    await talk(page).waitFor();
    const id = await szenenOrt(page);
    const hoehe = sel => page.locator(sel).evaluate(e => e.getBoundingClientRect().height);
    const kind = await hoehe('#heldk image:not(#heldpip)'), tsch = await hoehe(`#spl [data-id="${id}"] image`);
    expect(kind).toBeLessThan(tsch);
    expect(kind).toBeGreaterThan(tsch * .7);
    await page.evaluate(() => { W.pipSzene = true; knoepfe(); });
    expect(await hoehe('#heldpip')).toBeLessThan(kind * .6);
    // vorn größer als hinten
    const groesse = async y => { await page.evaluate(y => { W.z.pos = [80, y]; zeigeRaum(); }, y); return hoehe('#heldk image:not(#heldpip)'); };
    const vorn = await groesse(92), hinten = await groesse(66);
    expect(vorn).toBeGreaterThan(hinten * 1.2);
    // die Figur ist deutlich größer als früher (20 Einheiten): im Szenenmaß
    const einheit = await page.evaluate(() => document.querySelector('#sc').getScreenCTM().d);
    expect(vorn / einheit).toBeGreaterThanOrEqual(28);
  });

  test.describe('mit Bewegung (Gang)', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('beim Gehen behält die Figur ihre Größe nach der Tiefe', async ({ page }) => {
      await starte(page, stand());
      await ort(page, 'kalender').click();
      await page.waitForTimeout(250);
      const t = await page.locator('#held').getAttribute('transform');
      const f = +t.match(/scale\(([\d.]+)\)/)[1], y = +t.match(/translate\([\d.-]+ ([\d.-]+)\)/)[1];
      expect(f).toBeGreaterThan(1); // größer als das gezeichnete Grundmaß
      expect(f).toBeCloseTo(await page.evaluate(y => skala(y, RAEUME[W.z.raum].massstab) / PROPORTION.HELD_BASIS, y), 1);
    });
  });
});

/* ---------- Maßstab je Raum (A16c) ---------- */
test.describe('Maßstab je Raum (A16c)', () => {
  /* gezeichnete Höhe in Einheiten der Szene */
  const hoehe = (page, sel) => page.evaluate(s => document.querySelector(s).getBoundingClientRect().height / document.querySelector('#sc').getScreenCTM().d, sel);
  test('in jedem Raum ist das Kind so groß wie skala(y) mal Maßstab, Pip halb so groß; Erwachsene ohne eigene Höhe ebenso im Maßstab', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitStand(page, null);
    const raeume = await page.evaluate(() => Object.keys(RAEUME));
    for (const raum of raeume) {
      const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
      await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: ANFANG }));
      await page.locator('#weltgo').click();
      await page.locator('#sc').waitFor();
      const soll = await page.evaluate(() => ({ kind: skala(W.z.pos[1], RAEUME[W.z.raum].massstab), m: RAEUME[W.z.raum].massstab === undefined ? 1 : RAEUME[W.z.raum].massstab }));
      if (await page.evaluate(() => RAEUME[W.z.raum].nah === true)) expect(await page.locator('#held').count(), raum + ': Nahansicht ohne Kind und Pip').toBe(0);
      else {
        expect(await hoehe(page, '#heldk image:not(#heldpip)'), raum).toBeCloseTo(soll.kind, 0);
        expect(await hoehe(page, '#heldpip'), raum).toBeCloseTo(soll.kind * .5, 0);
      }
      for (const f of await page.evaluate(() => RAEUME[W.z.raum].orte.filter(o => o.figur && WELT.sichtbar(W.z, o) && document.querySelector(`#spl [data-id="${o.id}"] image`)).map(o => ({ id: o.id, h: figurHoehe(o, RAEUME[W.z.raum].massstab) }))))
        expect(await page.locator(`#spl [data-id="${f.id}"] image`).evaluate(e => +e.getAttribute('height')), `${raum}.${f.id}`).toBeCloseTo(f.h, 1);
    }
    expect(fehler).toEqual([]);
  });

  test('im Raum mit dem größten Maßstab (laut Daten) ist das Kind größer als ohne Maßstab, im kleinsten kleiner', async ({ page }) => {
    await mitStand(page, null);
    const [gross, klein] = await page.evaluate(() => { const r = Object.keys(RAEUME).sort((a, b) => (RAEUME[a].massstab || 1) - (RAEUME[b].massstab || 1)); return [r[r.length - 1], r[0]]; });
    for (const [raum, mehr] of [[gross, true], [klein, false]]) {
      const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
      await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: ANFANG }));
      await page.locator('#weltgo').click();
      await page.locator('#sc').waitFor();
      const ohne = await page.evaluate(() => skala(W.z.pos[1]));
      const ist = await hoehe(page, '#heldk image:not(#heldpip)');
      if (mehr) expect(ist, raum).toBeGreaterThan(ohne * 1.1); else expect(ist, raum).toBeLessThan(ohne * .95);
    }
  });
});

/* ---------- Akt 2 (A24a): neue Räume, Raumbild je Zustand, Proben, Aktübergang, B8, B14 ---------- */
test.describe('Akt 2: Räume und Übergang (A24a)', () => {
  const AKT1_FERTIG = { ...ANFANG, zehn_uhr: true, akt1_ende: true };
  async function inRaum(page, raum, flaggen = {}, url = '/index.html', extra = {}) {
    await page.goto(url);
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await page.evaluate(w => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, stand({ raum, pos, tasche: ['karte'], flaggen, ...extra }));
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  }
  const bild = page => page.locator('#sc image.raumbild:not(.weg)');

  test('Übergang: die Tür mit akt_ende führt nach Übergang und Abschluss in Akt 2, wenn Akt 2 freigegeben ist (Daten) oder ?akt=2 an der Adresse steht; sonst bleibt das Kind im Raum (Ausschnitt)', async ({ page }) => {
    await page.goto('/index.html');
    const e = await aktEndeOrt(page, 1);
    expect(e && e.ausgang, 'ein Ausgang mit akt_ende').toBeTruthy();
    const ziel = await page.evaluate(([r, i]) => WELT.ort(RAEUME, r, i).ziel[0], [e.raum, e.id]);
    const frei = await page.evaluate(() => AKTE.find(a => a.akt === 2).freigegeben !== false); // seit 0.17.0-alpha ist Akt 2 in den Daten freigegeben
    for (const [url, rein] of [['/index.html', frei], ['/index.html?akt=2', true]]) {
      await inRaum(page, e.raum, AKT1_FERTIG, url);
      await ort(page, e.id).click();
      await talk(page).waitFor();
      await expect(sagt(page)).toContainText(zeileText(e.lines[0]));
      await spricht(page);
      await expect(page.locator('.ov2.aktende')).toBeVisible();
      await page.locator('#aeweiter').click();
      await expect.poll(() => page.evaluate(() => W.z.raum)).toBe(rein ? ziel : e.raum);
      await expect(titel(page)).toContainText(await page.evaluate(r => RAEUME[r].titel, rein ? ziel : e.raum));
    }
  });

  test('Raumbild je Zustand aus WELT.raumBild, nach einer Handlung neu gefragt; der Wechsel blendet über', async ({ page }) => {
    const r = await (async () => { await page.goto('/index.html'); return page.evaluate(() => Object.entries(RAEUME).find(([, x]) => Array.isArray(x.bilder) && x.bilder.some(b => b.wenn && b.wenn.length))); })();
    const [raum, R] = r, b = R.bilder.find(b => b.wenn && b.wenn.length);
    await inRaum(page, raum, { ...AKT1_FERTIG, auftrag2: true, 'gehoert:ouverture': true });
    const vorher = await page.evaluate(() => WELT.raumBild(W.z, RAEUME));
    await expect(bild(page)).toHaveAttribute('href', vorher);
    await page.evaluate(w => { for (const f of w) W.z.flaggen[f] = true; zeichneOrte(); }, b.wenn);
    const nachher = await page.evaluate(() => WELT.raumBild(W.z, RAEUME));
    expect(nachher).not.toBe(vorher);
    await expect(bild(page)).toHaveAttribute('href', nachher);
    await expect(page.locator('#sc image.raumbild')).toHaveCount(1, { timeout: 3000 }); // das alte Bild ist nach dem Überblenden weg
  });

  test('Orchestergraben: die Eintritts-Kette spielt erst die Probe (Hören-Ort), dann das geführte Gespräch; eine Probe außerhalb ihrer Zeit sagt ihre Pause', async ({ page }) => {
    await page.goto('/index.html');
    const k = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) { if (raum !== 'orchestergraben') continue; const o = r.orte.find(o => o.art === 'hoeren' && o.probe && o.probe.pause); if (o) return { raum, id: o.id, pause: o.probe.pause }; } });
    await inRaum(page, k.raum, AKT1_FERTIG);
    const kette = await page.evaluate(([r, f]) => { const z = WELT.neu(RAEUME, { raum: r, eingang: Object.keys(RAEUME[r].eingaenge)[0] }), ids = []; Object.assign(z.flaggen, f); for (let i = 0; i < 3; i++) { const id = WELT.eintritt(z, RAEUME); if (!id || ids.includes(id)) break; ids.push(id); WELT.ausloesen(z, RAEUME, id); } return ids; }, [k.raum, AKT1_FERTIG]);
    expect(kette.length).toBeGreaterThanOrEqual(2);
    await expect(bild(page)).toHaveAttribute('href', await page.evaluate(() => WELT.raumBild(W.z, RAEUME)));
    // die Probe spricht zuerst: Sprechblasen weiter, bis das Gespräch seine Antworten zeigt
    for (let n = 0; n < 60 && !(await page.locator('.antw .opt').count()); n++) { if (await page.locator('#nx').count()) await page.locator('#nx').click().catch(() => {}); await page.waitForTimeout(250); }
    await expect(page.locator('.antw .opt').first()).toBeVisible();
    expect(await page.evaluate(() => { const o = W.gespraech.ort; return typeof o === "string" ? o : o.id; })).toBe(kette[1]);
    expect(await page.evaluate(i => !!W.z.flaggen['gehoert:' + WELT.ort(RAEUME, W.z.raum, i).melodie], kette[0]), 'die Probe lief').toBe(true);
    // Pause: außerhalb der Probe
    const nicht = await page.evaluate(([r, i]) => WELT.ort(RAEUME, r, i).probe.nicht || [], [k.raum, k.id]);
    await inRaum(page, k.raum, { ...AKT1_FERTIG, auftrag2: true, ...Object.fromEntries(nicht.map(f => [f, true])), ['gehoert:' + await page.evaluate(([r, i]) => WELT.ort(RAEUME, r, i).melodie, [k.raum, k.id])]: true });
    await aufraeumen(page);
    await ort(page, k.id).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(zeileText(k.pause[0]));
  });

  test('B8: versteckte Orte bleiben unsichtbar, auch mit „Tippstellen zeigen“, nicht in der Tab-Folge, nie „nächster Ort“; wer darauf steht, findet sie mit E', async ({ page }) => {
    await inRaum(page, 'markt', { ...ANFANG, zehn_uhr: true });
    const v = await page.evaluate(() => RAEUME.markt.orte.find(o => WELT.versteckt(o)));
    await page.locator('#tipps').click();
    const g = ort(page, v.id);
    await expect(g).toHaveAttribute('tabindex', '-1');
    expect(await g.locator('.halo, text.em').count()).toBe(0);
    expect(await page.locator(`#flaechen [data-fl="${v.id}"]`).count()).toBe(0);
    // laufen: der versteckte Ort wird nie „nah“
    await page.evaluate(x => { W.z.pos = RAEUME.markt.weg.reduce((b, p) => Math.abs(p[0] - x) < Math.abs(b[0] - x) ? p : b); zeigeRaum(); }, v.x);
    await page.locator('#sc').focus().catch(() => {});
    expect(await page.evaluate(() => nahZeigen())).not.toBe(v.id);
    await page.evaluate(x => { W.z.pos = [x, W.z.pos[1]]; }, v.x);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('e');
    await expect.poll(() => page.evaluate(i => !!W.z.erledigt['markt.' + i] || !!W.z.flaggen['nuss:markt'], v.id)).toBe(true);
  });

  test('B14: eine Figur steht je Zustand an ihrer Lage (WELT.figurLage); mit bis verdeckt der Tresen den unteren Teil', async ({ page }) => {
    await page.goto('/index.html');
    const f = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) if (Array.isArray(o.figurBei)) { const b = o.figurBei.find(b => Number.isFinite(b.bis)); if (b) return { raum, id: o.id, b }; } });
    expect(f).toBeTruthy();
    await inRaum(page, f.raum, { ...ANFANG, zehn_uhr: true, ...Object.fromEntries((f.b.wenn || []).map(x => [x, true])) });
    const g = ort(page, f.id);
    await expect(g).toHaveAttribute('transform', `translate(${f.b.x} ${f.b.y})`);
    await expect(g.locator('image')).toHaveAttribute('clip-path', /url\(#/);
    await inRaum(page, f.raum, { ...ANFANG, zehn_uhr: true });
    await expect(g.locator('image')).not.toHaveAttribute('clip-path', /url/);
  });

  test('Der Korrepetitor sitzt: seine Figur ist kleiner als ein stehender Erwachsener an derselben Stelle (FIGUR_FAKTOR)', async ({ page }) => {
    await page.goto('/index.html');
    const k = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) { const o = r.orte.find(o => o.figur === 'korrepetitor'); if (o) return { raum, id: o.id }; } });
    expect(k).toBeTruthy();
    await inRaum(page, k.raum, { ...AKT1_FERTIG, auftrag2: true });
    const h = await ort(page, k.id).locator('image').getAttribute('height');
    const stehend = await page.evaluate(i => { const o = WELT.ort(RAEUME, W.z.raum, i); return figurHoehe({ ...o, figur: 'x' }, raumMass()); }, k.id);
    expect(+h / stehend).toBeCloseTo(0.85, 2);
  });
});

/* ---------- Zuschauerraum: Gang in die Tiefe (Auftrag A) ---------- */
test.describe('Zuschauerraum: Kind und Pip gehen auf dem Läufer in die Tiefe', () => {
  /* Läufer im Raumbild (aus img/szenen/zuschauerraum.jpg gemessen, Einheiten der Szene): bei y 95 von x 62 bis 97, nach oben schmaler, bei y 80 von 71 bis 88 */
  const lauefer = y => [62 + (95 - y) * .6, 97 - (95 - y) * .6];
  async function starte(page, spieler) {
    await mitStand(page, stand({ spieler, raum: 'zuschauerraum', pos: [80, 95], tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } }));
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await page.evaluate(() => { W.busy = false; });
    await page.waitForTimeout(300);
  }
  /* Fußpunkte und Höhen von Kind und Pip in Einheiten der Szene (aus dem, was auf dem Bildschirm steht) */
  const lage = page => page.evaluate(() => {
    const sc = document.querySelector('#sc'), m = sc.getScreenCTM(), inv = m.inverse();
    const szene = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(inv); return [p.x, p.y]; };
    /* sichtbar ist beim Gehen die Bildfolge (ein verschachteltes svg: Fuß und Maße aus seinen Attributen, nicht aus dem Rahmen seines Inhalts), sonst das Standbild */
    const mass = (folge, stand) => {
      const g = document.getElementById(folge + 'g');
      if (g.getAttribute('display') === 'inline') {
        const s = document.getElementById(folge), x = +s.getAttribute('x'), y = +s.getAttribute('y'), w = +s.getAttribute('width'), h = +s.getAttribute('height'), t = g.getScreenCTM();
        const f = new DOMPoint(x + w / 2, y + h).matrixTransform(t);
        return { fuss: szene(f.x, f.y), h: h * t.d / m.d, b: w * t.a / m.d };
      }
      const r = stand.getBoundingClientRect();
      return { fuss: szene(r.left + r.width / 2, r.bottom), h: r.height / m.d, b: r.width / m.d };
    };
    const kind = mass('heldlauf', document.querySelector('#heldk image:not(#heldpip)')), pip = mass('piplauf', document.querySelector('#heldpip'));
    return { kind: kind.fuss, pip: pip.fuss, hk: kind.h, hp: pip.h, kb: kind.b, pb: pip.b, kh: document.querySelector('#heldk image:not(#heldpip)').getAttribute('href'), ph: document.querySelector('#heldpip').getAttribute('href') };
  });
  const amLaeufer = (l, wer) => {
    const [x, y] = l[wer], [a, b] = lauefer(y), halb = (wer === 'kind' ? l.kb : l.pb) / 2 * .5; // die Füße stehen in der Mitte der Figur: die halbe Breite des Körpers (grob die Hälfte) muss noch auf dem Läufer sein
    expect(x - halb, `${wer} links auf dem Läufer (y ${y.toFixed(1)}, x ${x.toFixed(1)})`).toBeGreaterThanOrEqual(a - .01);
    expect(x + halb, `${wer} rechts auf dem Läufer (y ${y.toFixed(1)}, x ${x.toFixed(1)})`).toBeLessThanOrEqual(b + .01);
  };
  const geheZu = (page, ziel) => page.evaluate(z => { window.__fertig = false; gehe(z, () => { window.__fertig = true; }); }, ziel);
  const fertig = page => expect.poll(() => page.evaluate(() => window.__fertig), { timeout: 8000 }).toBe(true);

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    for (const spieler of ['junge', 'maedchen']) {
      test(`${spieler}: Eintreten unten (Rückenansicht), hinauf kleiner werdend, Pip schräg dahinter und größer; zurück mit der Frontansicht, Pip schräg dahinter und kleiner; immer auf dem Läufer`, async ({ page }) => {
        const fehler = ohneFehler(page);
        await starte(page, spieler);
        const rueck = `img/spieler/${spieler === 'junge' ? 'junge' : 'maedchen'}-rueck.webp`, vorn = `img/spieler/${spieler}.webp`;
        let l = await lage(page);
        expect(l.kh).toBe(rueck); expect(l.ph).toBe('img/fig/pip-rueck.webp');
        const unten = l;
        amLaeufer(l, 'kind'); amLaeufer(l, 'pip');
        expect(l.pip[1], 'Pip beim Eintreten näher an der Kamera (tiefer im Bild)').toBeGreaterThan(l.kind[1]);
        expect(l.pip[0], 'seitlich versetzt').toBeGreaterThan(l.kind[0] + 1);
        // hinauf: Stichproben entlang des Gangs
        await geheZu(page, [80, 80]);
        const hoehen = [];
        for (let i = 0; i < 60; i++) {
          l = await lage(page);
          if (l.kind[1] < 94) { amLaeufer(l, 'kind'); amLaeufer(l, 'pip'); expect(l.kh).toBe(rueck); expect(l.pip[1], 'Pip hinter dem Kind (hinauf: tiefer im Bild)').toBeGreaterThanOrEqual(l.kind[1] - .2); expect(l.hp, 'Pip kleiner als das Kind').toBeLessThan(l.hk); hoehen.push(l.hk); }
          if (await page.evaluate(() => window.__fertig)) break;
          await page.waitForTimeout(40);
        }
        await fertig(page);
        expect(hoehen.length).toBeGreaterThan(4);
        for (let i = 1; i < hoehen.length; i++) expect(hoehen[i]).toBeLessThanOrEqual(hoehen[i - 1] + .4); // nach oben nur kleiner (das Hüpfen der gleitenden Figur ändert die Höhe um Bruchteile)
        await page.waitForTimeout(700);
        const oben = await lage(page);
        expect(oben.kh).toBe(rueck); expect(oben.ph).toBe('img/fig/pip-rueck.webp');
        expect(oben.hk, 'oben deutlich kleiner').toBeLessThan(unten.hk * .7);
        amLaeufer(oben, 'kind'); amLaeufer(oben, 'pip');
        expect(oben.pip[1]).toBeGreaterThan(oben.kind[1]); expect(oben.hp / oben.hk, 'Pip nah an der Kamera: größer als die Hälfte des Kindes').toBeGreaterThan(.5);
        // zurück: Kind zuerst, Pip folgt weiter oben im Bild und kleiner
        await geheZu(page, [80, 95]);
        let sah = false;
        for (let i = 0; i < 60; i++) {
          await page.waitForTimeout(40);
          l = await lage(page);
          if (l.kind[1] > 86 && l.kind[1] < 93) { amLaeufer(l, 'kind'); amLaeufer(l, 'pip'); if (l.pip[1] < l.kind[1] - .3) { sah = true; expect(l.hp / l.hk, 'Pip hinter dem Kind: höher im Bild, also kleiner als sein halbes Kind').toBeLessThan(.5); } }
          if (await page.evaluate(() => window.__fertig)) break;
        }
        await fertig(page);
        expect(sah, 'auf dem Rückweg steht Pip höher im Bild als das Kind').toBe(true);
        await page.waitForTimeout(800);
        l = await lage(page);
        expect(l.kh).toBe(vorn); expect(l.ph).toBe('img/fig/pip.webp');
        expect(l.hk).toBeCloseTo(unten.hk, 0);
        amLaeufer(l, 'kind'); amLaeufer(l, 'pip');
        expect(l.pip[1], 'unten nach dem Herunterkommen: Pip hinter dem Kind (höher im Bild)').toBeLessThan(l.kind[1]);
        expect(fehler).toEqual([]);
      });
    }

    for (const sp of ['junge', 'maedchen']) {
    test(`${sp} im Zuschauerraum: nach oben läuft die Folge „hinten“, nach unten „vorn“, zur Tür quer „links“ (je Richtung die passende Bildfolge, die Bilder wechseln)`, async ({ page }) => {
      await starte(page, sp);
      const sammle = async ziel => {
        await geheZu(page, ziel);
        const s = new Set(), vb = new Set();
        for (let i = 0; i < 120; i++) {
          const p = await page.evaluate(() => ({ f: window.__fertig, an: document.getElementById('heldlaufg').getAttribute('display') === 'inline', s: document.querySelector('#heldlauf image').getAttribute('href'), vb: document.getElementById('heldlauf').getAttribute('viewBox') }));
          if (p.an) { s.add(p.s); vb.add(p.vb); }
          if (p.f) break;
          await page.waitForTimeout(25);
        }
        return { s: [...s], n: vb.size };
      };
      let r = await sammle([80, 80]); expect(r.s).toEqual([`img/anim/spieler/${sp}-lauf-hinten.webp`]); expect(r.n).toBeGreaterThanOrEqual(4);
      r = await sammle([80, 95]); expect(r.s).toEqual([`img/anim/spieler/${sp}-lauf-vorn.webp`]); expect(r.n).toBeGreaterThanOrEqual(4);
      r = await sammle([68, 95]); expect(r.s).toEqual([`img/anim/spieler/${sp}-lauf-links.webp`]); expect(r.n).toBeGreaterThanOrEqual(4);
    });
    }

    test('Gespräch in jeder Tiefe: Pip leuchtet an seiner Stelle neben dem Kind, die Gesprächsseite folgt dem Kind', async ({ page }) => {
      await starte(page, 'junge');
      for (const y of [95, 88, 80]) {
        await page.evaluate(y => { W.z.pos = [80, y]; zeigeRaum(); }, y);
        await page.evaluate(() => sprecherZeigen('P'));
        const l = await lage(page);
        await expect(page.locator('#heldpip.spricht')).toHaveCount(1);
        const pip = await page.locator('#heldpip').boundingBox();
        expect(pip.width).toBeGreaterThan(5);
        expect(Math.abs(l.pip[0] - l.kind[0]), `y ${y}: Pip neben dem Kind`).toBeLessThan(l.hk * .5);
        expect(Math.abs(l.pip[1] - l.kind[1]), `y ${y}: Pip nahe am Kind`).toBeLessThan(l.hk * .3);
        amLaeufer(l, 'pip');
      }
    });
  });

  test('Bewegung reduzieren: Kind und Pip werden versetzt, keine Bildfolge, Standbild je nach Richtung', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, 'junge');
    await geheZu(page, [80, 80]);
    await fertig(page);
    let l = await lage(page);
    expect(await page.evaluate(() => [document.getElementById('heldlaufg').getAttribute('display'), document.getElementById('piplaufg').getAttribute('display')])).toEqual(['none', 'none']);
    expect(l.kh).toBe('img/spieler/junge-rueck.webp');
    amLaeufer(l, 'kind'); amLaeufer(l, 'pip');
    expect(l.pip[1]).toBeGreaterThan(l.kind[1]);
    await geheZu(page, [80, 95]);
    await fertig(page);
    l = await lage(page);
    expect(l.kh).toBe('img/spieler/junge.webp');
    expect(l.pip[1]).toBeLessThan(l.kind[1]);
    amLaeufer(l, 'kind'); amLaeufer(l, 'pip');
    expect(fehler).toEqual([]);
  });
});
