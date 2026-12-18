/* Leiste, Tasche und Hand, Gegenstände ansehen */
const { test, expect } = require('@playwright/test');
const { ANFANG, R, ansehenG, inTasche, klickSchutzVorbei, mitStand, neuesSpiel, nimm, ohneFehler, ort, pult, pultDaten, sagt, spricht, stand, talk, tascheAuf, text, titel } = require('./hilfen/basis');

/* ---------- Gegenstände ansehen (A17b) ----------
   Alles aus den Daten: GEGENSTAENDE (Name, ansehen), WELT.gegenstand (Noten, Risskanten, Summen) und KOMBI (Stücke). */
test.describe('Gegenstände ansehen (A17b)', () => {
  const ansicht = page => page.locator('.ov2.ansicht');
  async function starte(page, tasche, flaggen = {}, raum = 'buero') {
    await page.goto('/index.html');
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await page.evaluate(([w]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, [stand({ raum, pos, tasche, flaggen: { ...ANFANG, zehn_uhr: true, ...flaggen } })]);
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await klickSchutzVorbei(page);
  }
  const daten = (page, g) => page.evaluate(g => ({ G: GEGENSTAENDE[g], a: WELT.gegenstand(W.z, GEGENSTAENDE, KOMBI, KATALOG, g) }), g);

  test('ein Stück eines Blatts: Name, Notenbild mit Schlüssel, Taktangabe und Risskante laut Daten, die Sätze; Escape schließt, der Fokus kehrt zurück', async ({ page }) => {
    const fehler = ohneFehler(page);
    const stuecke = await page.goto('/index.html').then(() => page.evaluate(() => KOMBI.find(k => k.stuecke).stuecke.map(s => s.gegenstand)));
    await starte(page, ['karte', ...stuecke]);
    for (const g of stuecke) {
      const { G, a } = await daten(page, g);
      await ansehenG(page, g);
      await expect(ansicht(page)).toBeVisible();
      await expect(ansicht(page)).toHaveAttribute('role', 'dialog');
      await expect(ansicht(page)).toHaveAccessibleName(G.name);
      await expect(page.locator('.play')).toHaveAttribute('inert', '');
      const bild = ansicht(page).locator('svg.noten');
      await expect(bild).toHaveCount(1);
      /* die Tasche zeigt den Anfang des Stücks (anfang Takte der Melodie), Pausen haben keine Ellipse */
      await expect(bild.locator('ellipse')).toHaveCount(await page.evaluate(n => notenAnfang(n.noten, n.takt, melodieAnfang({ id: n.melodie })).filter(x => x[0] !== 'r').length, a.noten));
      await expect(bild.locator('.sl')).toHaveCount(a.noten.schluessel ? 1 : 0);
      await expect(bild.locator('.tk')).toHaveCount(a.noten.taktangabe ? 2 : 0);
      await expect(bild.locator('.ss')).toHaveCount(a.noten.schluss ? 1 : 0);
      await expect(bild.locator('.riss')).toHaveCount((a.noten.riss.links ? 1 : 0) + (a.noten.riss.rechts ? 1 : 0));
      for (const l of G.ansehen) await expect(ansicht(page).locator('.ansaetze')).toContainText(text(l));
      await page.keyboard.press('Escape');
      await expect(ansicht(page)).toHaveCount(0);
      await expect(page.locator('#tasche')).toBeFocused();
      await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    }
    expect(fehler).toEqual([]);
  });

  test('ein Gegenstand ohne Noten zeigt sein Zeichen groß; „In die Hand nehmen“, „Zurück in die Tasche“, ein Tipp auf die volle Hand steckt zurück; Schließen mit Knopf und Tipp daneben', async ({ page }) => {
    await starte(page, ['karte', 'schluessel']);
    const { G } = await daten(page, 'schluessel');
    await ansehenG(page, 'schluessel');
    await expect(ansicht(page).locator('img.gz')).toHaveAttribute('alt', G.name); // jeder Gegenstand zeigt sein gezeichnetes Bild
    await ansicht(page).locator('[data-a="zu"]').click();
    await expect(ansicht(page)).toHaveCount(0);
    await ansehenG(page, 'schluessel');
    await page.mouse.click(5, 300); // neben den Kasten
    await expect(ansicht(page)).toHaveCount(0);
    await nimm(page, 'schluessel');
    await expect(page.locator('#handding')).toHaveText(G.e); // die Figur trägt den Schlüssel sichtbar, als gezeichnetes Bild
    await expect(page.locator('#handbild')).toHaveAttribute('visibility', 'visible');
    await expect(page.locator('#handding')).toHaveAttribute('visibility', 'hidden');
    await ansehenG(page, 'schluessel'); // in der Ansicht heißt es jetzt „Zurück in die Tasche“
    await expect(ansicht(page).locator('[data-a="nehmen"]')).toHaveCount(0);
    await ansicht(page).locator('[data-a="weglegen"]').click();
    expect(await page.evaluate(() => W.z.hand)).toBeNull();
    await expect(page.locator('#hand')).toHaveAttribute('aria-label', 'Hand: leer');
    await expect(page.locator('#handding')).toHaveAttribute('visibility', 'hidden');
    await nimm(page, 'schluessel');
    await page.locator('#hand').click(); // ein Tipp auf die volle Hand steckt zurück
    expect(await page.evaluate(() => W.z.hand)).toBeNull();
    await expect(ansicht(page)).toHaveCount(0);
    // in der Hand öffnet der Schlüssel die Tür (mit) und bleibt dort (abgelegt)
    const tuer = await page.evaluate(() => RAEUME.buero.orte.find(o => o.mit === 'schluessel').id);
    await nimm(page, 'schluessel');
    await ort(page, tuer).click();
    await expect(titel(page)).not.toContainText(await page.evaluate(() => RAEUME.buero.titel));
    expect(await page.evaluate(() => [W.z.hand, W.z.tasche.includes('schluessel')])).toEqual([null, false]);
  });

  test('das ganze Blatt: „Summen“ erst, wenn die Daten es melden (nach dem Zeigen bei Tschaikowski); der Knopf spielt den Klang mit Rückfall', async ({ page }) => {
    const ganz = await page.goto('/index.html').then(() => page.evaluate(() => KOMBI.find(k => k.stuecke).ergibt));
    await starte(page, ['karte', ganz], { blatt_ganz: true });
    await page.evaluate(() => { delete W.z.flaggen.tsch_blatt1; });
    expect((await daten(page, ganz)).a.summen).toBeNull();
    await ansehenG(page, ganz);
    await expect(ansicht(page).locator('[data-a="summen"]')).toHaveCount(0);
    await expect(ansicht(page).locator('svg.noten .riss')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.evaluate(() => { W.z.flaggen.tsch_blatt1 = true; P.mute = false; });
    const { a } = await daten(page, ganz);
    expect(a.summen).toBeTruthy();
    await ansehenG(page, ganz);
    await ansicht(page).locator('[data-a="summen"]').click();
    await expect.poll(() => page.evaluate(() => decodeURI(mu.src))).toContain(await page.evaluate(m => KATALOG.melodien[m].klang.summen, a.summen));
  });

  test('Tastatur: Tab bleibt im Fenster, Escape schließt; der Stadtplan öffnet keine Ansicht; im Gespräch tut ein Tipp nichts', async ({ page }) => {
    await starte(page, ['karte', 'schluessel']);
    await page.locator('#tasche').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.ov2.tasche')).toBeVisible();
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('.ov2.tasche'))).toBe(true); }
    await page.keyboard.press('Escape');
    await expect(page.locator('#tasche')).toBeFocused();
    await ansehenG(page, 'schluessel');
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('.ov2.ansicht'))).toBe(true); }
    await page.keyboard.press('Escape');
    await expect(page.locator('#tasche')).toBeFocused();
    await page.locator('#inv [data-g="karte"]').click();
    await expect(ansicht(page)).toHaveCount(0);
    await klickSchutzVorbei(page);
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    await page.locator('#tasche').click();
    await expect(page.locator('.ov2.tasche')).toHaveCount(0); // im Gespräch öffnet die Tasche nicht
  });
});

test.describe('Kleines aus A19 (A19g)', () => {
  test('die Fassung steht klein im Kopf der Spielwelt (versionText aus app.js)', async ({ page }) => {
    await neuesSpiel(page);
    const v = await page.evaluate(() => typeof versionText === 'function' ? versionText() : '');
    expect(v).toBeTruthy();
    await expect(page.locator('.play.welt .hud .fassung')).toHaveText(v);
    await expect(page.locator('.play.welt .hud .fassung')).toHaveAttribute('aria-label', 'Fassung: ' + v);
  });
  test('Weiter mit Wort; „Zusammensetzen“ ist in der Ansicht eines Stücks der größte Knopf', async ({ page }) => {
    await page.goto('/index.html');
    const k = await page.evaluate(() => KOMBI.find(x => x.stuecke));
    await mitStand(page, stand({ tasche: ['karte', ...k.stuecke.map(s => s.gegenstand)], flaggen: { ...ANFANG, zehn_uhr: true } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await ansehenG(page, k.stuecke[0].gegenstand);
    const groessen = await page.locator('.ov2.ansicht [data-a]').evaluateAll(l => l.map(b => ({ a: b.dataset.a, h: b.getBoundingClientRect().height, f: parseFloat(getComputedStyle(b).fontSize) })));
    const legen = groessen.find(g => g.a === 'legen');
    expect(legen).toBeTruthy();
    for (const g of groessen) if (g.a !== 'legen') { expect(legen.h).toBeGreaterThan(g.h); expect(legen.f).toBeGreaterThan(g.f); }
    await page.keyboard.press('Escape');
    // Weiter mit Wort im Gespräch
    await page.locator('#pip').click();
    await expect(page.locator('#nx')).toBeVisible();
    expect(await page.locator('#nx').evaluate(e => getComputedStyle(e, '::after').content)).toContain('Weiter');
    await expect(page.locator('#nx')).toHaveAttribute('aria-label', 'Weiter');
  });
});

test.describe('Tasche und Hand (A20)', () => {
  const H = require('../../raeume.js').HAND_SAETZE;
  const zeile = l => l.slice(l.indexOf('|') + 1);
  async function im(page, raum, zusatz = {}) {
    await page.goto('/index.html');
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await mitStand(page, stand({ raum, pos, tasche: ['karte'], ...zusatz, flaggen: { ...ANFANG, zehn_uhr: true, ...(zusatz.flaggen || {}) } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  }

  test('Leiste: Stadtplan, Tasche mit Zahl und Hand; kommt etwas hinein, wackelt die Tasche (bei reduzierter Bewegung nur der Rahmen)', async ({ page }) => {
    await im(page, 'markt');
    await expect(page.locator('#tasche')).toHaveAttribute('aria-label', 'Tasche, 0 Gegenstände');
    await expect(page.locator('#hand')).toHaveAttribute('aria-label', 'Hand: leer');
    await expect(page.locator('#inv .slot.plan')).toHaveCount(1);
    // ein Fund (Marktstand) kommt in die Tasche
    const fund = await page.evaluate(() => RAEUME.markt.orte.find(o => o.gibt || (o.reaktionen || []).some(r => r.gibt)).id);
    await ort(page, fund).click();
    await expect(page.locator('#tasche.neu')).toHaveCount(1);
    await expect(page.locator('#tasche')).toHaveAttribute('aria-label', /^Tasche, [1-9]/);
    expect(await page.locator('#tasche').evaluate(e => getComputedStyle(e).animationName)).toBe('none'); // reduzierte Bewegung (Test-Standard): nur der Rahmen
  });

  test('Tasche: Gegenstände groß aus taschenInhalt, Tipp öffnet die Ansicht mit den gemeldeten Aktionen; „Zusammensetzen“ erst mit zwei Stücken', async ({ page }) => {
    const k = await page.goto('/index.html').then(() => page.evaluate(() => KOMBI.find(x => x.stuecke)));
    await im(page, 'buero', { tasche: ['karte', 'schluessel', k.stuecke[0].gegenstand] });
    await tascheAuf(page);
    const soll = await page.evaluate(() => WELT.taschenInhalt(W.z, GEGENSTAENDE, KOMBI, KATALOG).gegenstaende.map(x => x.id));
    expect(await page.locator('.ov2.tasche .ding').evaluateAll(l => l.map(b => b.dataset.g))).toEqual(soll);
    expect(soll).not.toContain('karte');
    for (const b of await page.locator('.ov2.tasche .ding').all()) { const r = await b.boundingBox(); expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(80); }
    await page.locator(`.ov2.tasche .ding[data-g="${k.stuecke[0].gegenstand}"]`).click();
    await expect(page.locator('.ov2.ansicht [data-a="legen"]')).toHaveCount(0); // nur ein Stück
    await expect(page.locator('.ov2.ansicht [data-a="nehmen"]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await page.evaluate(t => { W.z.tasche.push(t); zeichneLeiste(); }, k.stuecke[1].gegenstand);
    await ansehenG(page, k.stuecke[0].gegenstand);
    await expect(page.locator('.ov2.ansicht [data-a="legen"]')).toHaveCount(1);
  });

  test('falscher Gegenstand in der Hand: ein Satz aus HAND_SAETZE.passt, der Gegenstand bleibt in der Hand', async ({ page }) => {
    await im(page, 'buero', { tasche: ['karte', 'blatt_b'] });
    await nimm(page, 'blatt_b');
    // ein Ort, der keine Tür und kein Gespräch ist (dort zählt die Hand nicht) und das Stück nicht braucht
    const wo = await page.evaluate(() => RAEUME.buero.orte.find(o => !['ausgang', 'gespraech'].includes(o.art) && o.mit !== 'blatt_b' && WELT.sichtbar(W.z, o) && document.querySelector(`#spl [data-id="${o.id}"]`)).id);
    await ort(page, wo).click();
    await talk(page).waitFor();
    const t = await sagt(page).textContent();
    expect(H.passt.map(zeile).some(z => t.includes(z)), t).toBe(true);
    await spricht(page);
    expect(await page.evaluate(() => W.z.hand)).toBe('blatt_b');
    await expect(titel(page)).toHaveText(new RegExp(R.buero.titel));
  });

  test('richtiger Gegenstand nur in der Tasche: ein Satz aus HAND_SAETZE.tasche statt des Sperrgrunds, die Tasche wackelt, nichts wird von selbst benutzt', async ({ page }) => {
    await im(page, 'buero', { tasche: ['karte', 'schluessel'] });
    const tuer = await page.evaluate(() => RAEUME.buero.orte.find(o => o.mit === 'schluessel').id);
    await ort(page, tuer).click();
    await talk(page).waitFor();
    const t = await sagt(page).textContent();
    expect(H.tasche.map(zeile).some(z => t.includes(z)), t).toBe(true);
    await expect(page.locator('#tasche.neu')).toHaveCount(1);
    await spricht(page);
    expect(await inTasche(page, 'schluessel')).toBe(true);
    await expect(titel(page)).toHaveText(new RegExp(R.buero.titel));
  });

  test('am Pult: das Blatt kommt mit der Hand aufs Pult (abgelegt), verlässt Tasche und Hand und liegt sichtbar auf dem Pult; später ohne Hand', async ({ page }) => {
    const d = await page.goto('/index.html').then(() => pultDaten(page));
    await im(page, d.raum, { tasche: ['karte', d.mit], flaggen: Object.fromEntries([...d.braucht, ...((d.leitet && d.leitet.wenn) || [])].map(x => [x, true])) });
    await nimm(page, d.mit);
    await expect(page.locator('#handding')).not.toHaveText('');
    await ort(page, d.id).click();
    await pult(page).waitFor();
    expect(await page.evaluate(() => [W.z.hand, W.z.tasche])).toEqual([null, ['karte']]);
    await expect(page.locator('#hand')).toHaveAttribute('aria-label', 'Hand: leer');
    await page.keyboard.press('Escape');
    await expect(page.locator(`#spl .aufpult[data-blatt="${d.blatt}"]`)).toHaveCount(1); // liegt sichtbar auf dem Pult
    await klickSchutzVorbei(page);
    await ort(page, d.id).click(); // ohne Hand weiter
    await pult(page).waitFor();
  });

  test('Notizbuch, Seite Notenblätter aus WELT.notenblaetter: Stücke, Tasche, Pult; Notenbild und Summen erst für das ganze Blatt', async ({ page }) => {
    const k = await page.goto('/index.html').then(() => page.evaluate(() => KOMBI.find(x => x.stuecke)));
    const wo = async () => { await page.locator('#nbbtn').click(); await page.locator('[data-t="notenblaetter"]').click(); const t = await page.locator('#nbp .wo').allTextContents(); const n = await page.locator('#nbp svg.noten').count(); const s = await page.locator('#nbp [data-nbsummen]').count(); await page.keyboard.press('Escape'); return { t, n, s }; };
    await im(page, 'buero', { tasche: ['karte', k.stuecke[0].gegenstand] });
    let w = await wo();
    expect(w.t[0]).toMatch(new RegExp(`1 von ${k.stuecke.length}`)); expect(w.n).toBe(0);
    await im(page, 'buero', { tasche: ['karte', k.ergibt], flaggen: { blatt_ganz: true, tsch_blatt1: true } });
    w = await wo();
    expect(w.t[0]).toMatch(/Tasche/); expect(w.n).toBe(1); expect(w.s).toBe(1);
    const d = await pultDaten(page);
    await im(page, d.raum, { tasche: ['karte'], blaetter: [d.blatt], flaggen: { blatt_ganz: true, tsch_blatt1: true, [d.q.flagge || 'blatt1_benannt']: true } });
    w = await wo();
    expect(w.t[0]).toMatch(/Notenpult/); expect(w.n).toBe(1);
  });

  test('alte Spielstände (migriere): Blatt in der Tasche und schon benannt; mitten im Ablauf mit Hand', async ({ page }) => {
    const fehler = ohneFehler(page);
    const d = await page.goto('/index.html').then(() => pultDaten(page));
    // schon benannt, das Blatt liegt noch in der Tasche (Stand vor K23)
    await im(page, d.raum, { tasche: ['karte', d.mit], blaetter: [d.blatt], flaggen: { blatt_ganz: true, tsch_blatt1: true, blatt1_benannt: true } });
    const z = await page.evaluate(() => ({ t: W.z.tasche, h: W.z.hand }));
    expect(z.h ?? null).toBeNull();
    await expect(page.locator('#tasche')).toHaveAttribute('aria-label', new RegExp(`Tasche, ${(z.t.filter(x => x !== 'karte')).length} `));
    // das Blatt liegt auf dem Pult; sichtbar ist jetzt das Pult für das nächste Blatt (K24)
    await expect(page.locator(`#spl .aufpult[data-blatt="${d.blatt}"]`)).toHaveCount(1);
    const sichtbar = await page.evaluate(() => RAEUME[W.z.raum].orte.filter(o => o.raetsel && o.raetsel.benennen && WELT.sichtbar(W.z, o)).map(o => o.id));
    if (sichtbar.length) { await ort(page, sichtbar[0]).click(); await expect(page.locator('#p, .play[data-mode="talk"]')).not.toHaveCount(0); }
    // mitten im Ablauf: das Blatt in der Hand, Tschaikowski hat es gesehen
    await im(page, d.raum, { tasche: ['karte', d.mit], hand: d.mit, flaggen: { blatt_ganz: true, tsch_blatt1: true } });
    await expect(page.locator('#hand')).toHaveAttribute('aria-label', /In der Hand:/);
    await ort(page, d.id).click();
    await pult(page).waitFor();
    expect(fehler).toEqual([]);
  });

  test('Telefon: Tasche und Ansicht passen (750×342, 390×664, 320×568), Ziele mindestens 44 px; Drehen mit offener Tasche', async ({ page }) => {
    for (const [w, h] of [[750, 342], [390, 664], [320, 568]]) {
      await page.setViewportSize({ width: w, height: h });
      await im(page, 'buero', { tasche: ['karte', 'schluessel', 'blatt_a', 'blatt_b'] });
      if (await page.locator('#anyway').isVisible()) await page.locator('#anyway').click();
      for (const sel of ['#tasche', '#hand']) { const r = await page.locator(sel).boundingBox(); expect(Math.min(r.width, r.height), sel).toBeGreaterThanOrEqual(44 - .5); }
      await tascheAuf(page);
      const m = await page.evaluate(() => { const b = document.querySelector('.ov2.tasche .mbox').getBoundingClientRect(); return { b, vw: innerWidth, vh: innerHeight, doc: document.documentElement.scrollHeight - innerHeight, k: [...document.querySelectorAll('.ov2.tasche button')].map(x => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }) }; });
      expect(m.b.right).toBeLessThanOrEqual(m.vw + .5); expect(m.b.bottom).toBeLessThanOrEqual(m.vh + .5); expect(m.doc).toBeLessThanOrEqual(0);
      for (const k of m.k) expect(k).toBeGreaterThanOrEqual(44 - .5);
      await page.setViewportSize({ width: h, height: w }); // drehen mit offener Tasche
      await expect(page.locator('.ov2.tasche')).toBeVisible();
      const n = await page.evaluate(() => { const b = document.querySelector('.ov2.tasche .mbox').getBoundingClientRect(); return { r: b.right, u: b.bottom, vw: innerWidth, vh: innerHeight }; });
      expect(n.r).toBeLessThanOrEqual(n.vw + .5); expect(n.u).toBeLessThanOrEqual(n.vh + .5);
      await page.keyboard.press('Escape');
    }
  });
});
