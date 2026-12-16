/* Smartphone im Hoch- und Querformat, Drehen während des Spiels (A15). Grundlage: der Vorschlag aus dem Test auf iPhone und iPad.
   Fängt: Figur im Dialog verdeckt oder weg (auch während der Antworten), ein zweites scharfes Raumbild hinter der Szene,
   Tippflächen nicht über ihrem Soll-Punkt nach dem Drehen, zu kleine Tippflächen, „Gespräch beenden“ außerhalb des Bilds.
   Läuft mit Chromium (Standard) und ebenso mit WebKit: npx playwright test tests/e2e/mobil.spec.js --browser=webkit
   (ein WebKit-Projekt in playwright.config.js ist ein Wunsch an die Integration). */
const { test, expect } = require('@playwright/test');

const ANFANG = { kennt_tsch: true, hat_karte: true, pip_da: true, nb_da: true, blatt_geklaut: true, kennt_ballett: true };
const STAND = (raum, pos, flaggen = {}) => ({ auto: false, mute: true, welt: { raum, pos, tasche: ['karte'], flaggen: { ...ANFANG, ...flaggen }, erledigt: {}, blaetter: [], stufe: {}, spieler: 'maedchen' } });
const GROESSEN = { 'iPhone SE hoch': [320, 568], 'iPhone 13 hoch': [390, 664], 'iPhone 13 quer': [750, 342], 'iPhone SE quer': [568, 320] };

async function starte(page, [w, h], stand) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto('/index.html');
  await page.evaluate(s => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify(s)); }, stand);
  await page.reload();
  await page.click('#weltgo');
  if (await page.locator('#anyway').isVisible()) await page.click('#anyway');
  await page.waitForSelector('#spl [data-id]');
  // Sprecher B und D fehlen noch in app.js und data.js (Wunsch an die Integration)
  await page.evaluate(() => { if (!FIG.B) { FIG.B = ['buch', 'l']; WHO.B = ['📚', 'Buchhändler']; } if (!FIG.D) { FIG.D = ['drehorgel', 'l']; WHO.D = ['🎶', 'Drehorgelspieler']; } });
  await page.waitForTimeout(450); // Doppelklick-Schutz (400 ms, 24 px): sonst verwirft er den ersten Tipp, wenn „Weiter spielen“ an fast derselben Stelle lag
}
/* Soll-Mitte jeder Tippfläche aus den Daten und ihrer Form (viewBox 160×100, meet) gegen die gezeichnete Mitte; elementFromPoint muss den Ort treffen */
const pruefeOrte = page => page.evaluate(() => {
  const r = document.querySelector('#sc').getBoundingClientRect(), s = Math.min(r.width / 160, r.height / 100);
  /* Ausrichtung aus dem Attribut der Szene (A18: Telefon quer links, hoch oben, sonst mittig) */
  const par = document.querySelector('#sc').getAttribute('preserveAspectRatio') || 'xMidYMid meet', anteil = a => a === 'Min' ? 0 : a === 'Max' ? 1 : 0.5;
  const ox = (r.width - 160 * s) * anteil(par.slice(1, 4)), oy = (r.height - 100 * s) * anteil(par.slice(5, 8));
  return RAEUME[W.z.raum].orte.filter(o => document.querySelector(`#spl [data-id="${o.id}"]:not(.fort)`)).map(o => {
    const t = document.querySelector(`#spl [data-id="${o.id}"] .treffer`), b = t.getBBox(), h = t.getBoundingClientRect();
    const x = r.left + ox + (o.x + b.x + b.width / 2) * s, y = r.top + oy + (o.y + b.y + b.height / 2) * s, el = document.elementFromPoint(x, y);
    return { id: o.id, abw: Math.hypot(h.left + h.width / 2 - x, h.top + h.height / 2 - y), trifft: el && el.closest('[data-id]') && el.closest('[data-id]').dataset.id, b: h.width, h: h.height };
  });
});
/* Wer spricht (A18): keine große Figur (#cast unsichtbar), das runde Sprecherbild im Feld ist sichtbar und mindestens 40 px groß */
const sprecher = page => page.evaluate(() => {
  const c = document.querySelector('#cast'), cr = c.getBoundingClientRect();
  const castSichtbar = getComputedStyle(c).display !== 'none' && cr.width > 0 && cr.height > 0 && c.querySelectorAll('img').length > 0;
  const a = [...document.querySelectorAll('#p .av')].find(e => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0);
  return { castSichtbar, bild: a ? Math.round(a.getBoundingClientRect().width) : 0, spricht: [...document.querySelectorAll('#spl .spricht')].map(e => e.dataset.id), pip: !!document.querySelector('#heldpip.spricht') };
});
const figurBereit = page => page.waitForFunction(() => [...document.querySelectorAll('#p .av')].every(i => i.complete));

/* Das Gesprächsfeld verdeckt weder das Kind noch die Figur, mit der es spricht (höchstens 15 %), in den Sätzen und bei den Antworten (A18) */
async function pruefeVerdeckt(page, groesse) {
  const quer = groesse[0] > groesse[1];
  for (const [raum, wer] of [['buchladen', 'buchhaendler'], ['arbeitszimmer', 'tsch']]) {
    const pos = await page.goto('/index.html').then(() => page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum));
    await starte(page, groesse, STAND(raum, pos, { zehn_uhr: true }));
    const par = await page.locator('#sc').getAttribute('preserveAspectRatio');
    expect(par, 'Ausrichtung der Szene').toBe(quer && groesse[1] <= 430 ? 'xMinYMid meet' : !quer ? 'xMidYMin meet' : 'xMidYMid meet');
    await page.locator(`#spl [data-id="${wer}"] .treffer`).click();
    await expect(page.locator('#p .bub')).toHaveCount(1);
    const verdeckt = () => page.evaluate(w => {
      const p = document.querySelector('#p').getBoundingClientRect();
      const teil = b => { const ix = Math.max(0, Math.min(b.right, p.right) - Math.max(b.left, p.left)), iy = Math.max(0, Math.min(b.bottom, p.bottom) - Math.max(b.top, p.top)); return ix * iy / (b.width * b.height); };
      return { kind: teil(document.querySelector('#heldk image:not(#heldpip)').getBoundingClientRect()), figur: teil(document.querySelector(`#spl [data-id="${w}"] .treffer`).getBoundingClientRect()) };
    }, wer);
    let v = await verdeckt();
    expect(v.kind, `${raum}: Kind in den Sätzen`).toBeLessThanOrEqual(0.15);
    expect(v.figur, `${raum}: Figur in den Sätzen`).toBeLessThanOrEqual(0.15);
    while (!(await page.locator('#p .antw').count())) { await page.click('#nx'); await page.waitForTimeout(60); }
    v = await verdeckt();
    expect(v.kind, `${raum}: Kind bei den Antworten`).toBeLessThanOrEqual(0.15);
    expect(v.figur, `${raum}: Figur bei den Antworten`).toBeLessThanOrEqual(0.15);
    // alle Antworten und „Gespräch beenden“ liegen im Bild und sind mindestens 44 px hoch
    const k = await page.evaluate(() => [...document.querySelectorAll('#p .opt, #gend')].map(e => { const b = e.getBoundingClientRect(); return { h: b.height, t: b.top, b: b.bottom, l: b.left, r: b.right }; }));
    for (const b of k) { expect(b.h).toBeGreaterThanOrEqual(44 - 0.5); expect(b.l).toBeGreaterThanOrEqual(0); expect(b.r).toBeLessThanOrEqual(groesse[0]); expect(b.t).toBeGreaterThanOrEqual(0); }
  }
}

for (const [name, groesse] of Object.entries(GROESSEN)) {
  test(`${name}: wer spricht, ist einmal zu sehen: die Raumfigur leuchtet, im Feld das runde Bild, keine große Figur (auch während der Antworten)`, async ({ page }) => {
    const fehler = []; page.on('pageerror', e => fehler.push(e.message));
    await starte(page, groesse, STAND('buchladen', [28, 92]));
    await page.locator('#spl [data-id="buchhaendler"] .treffer').click();
    await expect(page.locator('.play')).toHaveAttribute('data-mode', 'talk');
    await figurBereit(page);
    let s = await sprecher(page);
    expect(s.castSichtbar, 'große Figur neben der Raumfigur').toBe(false);
    expect(s.bild, 'Sprecherbild im Feld').toBeGreaterThanOrEqual(40);
    expect(s.spricht).toEqual(['buchhaendler']);
    while (!(await page.locator('#p .antw').count())) { await page.click('#nx'); await page.waitForTimeout(60); }
    await figurBereit(page);
    s = await sprecher(page);
    expect(s.castSichtbar).toBe(false);
    expect(s.bild).toBeGreaterThanOrEqual(40);
    expect(s.spricht).toEqual(['buchhaendler']);
    // nach dem Gespräch leuchtet niemand mehr
    await page.locator('#gend').click();
    await expect(page.locator('#spl .spricht, #heldpip.spricht')).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test(`${name}: kein Doppeltipp-Zoom und kein Scrollen beim Tippen (touch-action berechnet), im Hochformat nie eine große Figur`, async ({ page }) => {
    await starte(page, groesse, STAND('buchladen', [28, 92]));
    /* touch-action erbt sich nicht, der Browser nimmt die Schnittmenge über alle Vorfahren: Es zählt, dass auf dem Weg zum Element
       ein berechnetes manipulation (oder none) steht und nichts davon Zoom wieder erlaubt ('auto' erlaubt nichts zusätzlich) */
    const ta = sel => page.evaluate(x => [...document.querySelectorAll(x)].map(e => { const k = []; for (let n = e; n && n.nodeType === 1; n = n.parentElement) k.push(getComputedStyle(n).touchAction); return k; }), sel);
    for (const sel of ['.play', '#sc', '#inv button', '.hud .hb']) {
      const ketten = await ta(sel);
      expect(ketten.length, sel).toBeGreaterThan(0);
      for (const k of ketten) expect(k.some(w => w === 'manipulation' || w === 'none'), `${sel}: ${k.join(' < ')}`).toBe(true);
    }
    expect((await ta('.play'))[0][0], '.play selbst').toBe('manipulation');
    await page.locator('#spl [data-id="buchhaendler"] .treffer').click();
    await expect(page.locator('#p .bub, #p .antw')).not.toHaveCount(0);
    expect((await ta('#p .opt, #p #nx')).every(k => k.some(w => w === 'manipulation' || w === 'none')), 'Gesprächsfeld').toBe(true);
    if (groesse[1] > groesse[0]) {
      const c = await page.evaluate(() => { const e = document.querySelector('#cast'), r = e.getBoundingClientRect(); return { display: getComputedStyle(e).display, flaeche: r.width * r.height }; });
      expect(c.display === 'none' || c.flaeche === 0, 'große Figur im Hochformat').toBe(true);
    }
  });

  test(`${name}: das Gesprächsfeld verdeckt weder das Kind noch die Figur, mit der es spricht (höchstens 15 %), in den Sätzen und bei den Antworten`, async ({ page }) => {
    await pruefeVerdeckt(page, groesse);
  });

  test(`${name}: kein zweites, scharfes Raumbild hinter der Szene`, async ({ page }) => {
    await starte(page, groesse, STAND('markt', [60, 88]));
    const bg = await page.evaluate(() => {
      const w = document.querySelector('.world'), a = getComputedStyle(w), b = getComputedStyle(w, '::before');
      return { eigenes: a.backgroundImage, vorher: b.backgroundImage, filter: b.filter };
    });
    expect(bg.eigenes, '.world zeigt das Raumbild nicht selbst (Safari blendet es nicht weich)').toBe('none');
    expect(bg.vorher).toContain('img/szenen/markt.jpg');
    expect(bg.filter).toMatch(/blur\((1[2-9]|[2-9]\d)px\)/);
  });

  test(`${name}: jede Tippfläche mindestens 44 px und über ihrem Ort`, async ({ page }) => {
    for (const [raum, pos] of [['markt', [60, 88]], ['foyer', [24, 88]], ['buero', [28, 92]]]) {
      await starte(page, groesse, STAND(raum, pos));
      for (const o of await pruefeOrte(page)) {
        expect(Math.min(o.b, o.h), `${raum}.${o.id}`).toBeGreaterThanOrEqual(44 - 0.5);
        expect(o.abw, `${raum}.${o.id}`).toBeLessThan(1.5);
        expect(o.trifft, `${raum}.${o.id}`).toBe(o.id);
      }
    }
  });
}

test('iPhone SE hoch: vier Antworten, „Gespräch beenden“ bleibt sichtbar, nur die Antworten rollen', async ({ page }) => {
  await starte(page, [320, 568], STAND('arbeitszimmer', [26, 92], { hat_gehoert: true, 'gehoert:marsch': true, blatt_ganz: true }));
  await page.locator('#spl [data-id="tsch"] .treffer').click();
  while (!(await page.locator('#p .antw').count())) { await page.click('#nx'); await page.waitForTimeout(60); }
  await expect(page.locator('#p .antw .opt')).toHaveCount(4);
  await expect(page.locator('#p .wer')).toBeVisible();
  const m = await page.evaluate(() => {
    const r = e => e.getBoundingClientRect(), p = r(document.querySelector('#p')), g = r(document.querySelector('#gend'));
    return { p, g, vh: innerHeight, opt: [...document.querySelectorAll('#p .antw .opt')].map(e => r(e).height) };
  });
  expect(m.g.bottom).toBeLessThanOrEqual(m.p.bottom + 0.5);
  expect(m.g.top).toBeGreaterThanOrEqual(m.p.top);
  expect(m.g.bottom).toBeLessThanOrEqual(m.vh);
  expect(m.g.height).toBeGreaterThanOrEqual(44);
  for (const h of m.opt) expect(h).toBeGreaterThanOrEqual(44);
  // die letzte Antwort ist erreichbar (Rollen im Antwortfeld) und wählbar
  await page.locator('#p .antw .opt').last().scrollIntoViewIfNeeded();
  await page.locator('#p .antw .opt').last().click();
  await expect(page.locator('#p .antw')).toHaveCount(0);
});

test('Drehen: Tippflächen bleiben über ihrem Soll-Punkt und mindestens 44 px (hoch → quer → hoch, Adressleiste)', async ({ page }) => {
  await starte(page, [390, 664], STAND('buchladen', [28, 92]));
  for (const [w, h] of [[750, 342], [750, 390], [390, 664], [390, 744], [320, 568]]) {
    await page.setViewportSize({ width: w, height: h });
    if (await page.locator('#anyway').isVisible()) await page.click('#anyway');
    await page.waitForTimeout(250); // das Maß der Tippflächen folgt der Größe (resize, 120 ms)
    for (const o of await pruefeOrte(page)) {
      expect(o.abw, `${o.id} bei ${w}×${h}`).toBeLessThan(1.5);
      expect(o.trifft, `${o.id} bei ${w}×${h}`).toBe(o.id);
      expect(Math.min(o.b, o.h), `${o.id} bei ${w}×${h}`).toBeGreaterThanOrEqual(44 - 0.5);
    }
  }
});

test('Drehen behält den Fokus auf dem Ort', async ({ page }) => {
  await starte(page, [750, 342], STAND('markt', [60, 88]));
  await page.evaluate(() => document.body.classList.add('anyway')); // „Trotzdem spielen“ schon gewählt (der Knopf nähme sonst den Fokus)
  await page.locator('#spl [data-id="hebel"]').focus();
  await page.setViewportSize({ width: 390, height: 664 });
  await page.waitForTimeout(250);
  expect(await page.evaluate(() => document.activeElement.closest('[data-id]') && document.activeElement.closest('[data-id]').dataset.id)).toBe('hebel');
});

for (const [w, h] of [[320, 568], [390, 664]]) {
  test(`Kopf bei ${w}×${h}: alle Knöpfe im Bild und mindestens 44 px, auch im Gespräch`, async ({ page }) => {
    await starte(page, [w, h], STAND('arbeitszimmer', [26, 92])); // der längste Raumtitel
    const pruefe = async wann => {
      const k = await page.evaluate(() => [...document.querySelectorAll('.hud .hb')].filter(b => !b.hidden).map(b => { const r = b.getBoundingClientRect(); return { id: b.id, l: r.left, r: r.right, b: r.width, h: r.height }; }));
      for (const b of k) { expect(b.r, `${wann}: ${b.id}`).toBeLessThanOrEqual(w); expect(b.l).toBeGreaterThanOrEqual(0); expect(Math.min(b.b, b.h), `${wann}: ${b.id}`).toBeGreaterThanOrEqual(44); }
    };
    await pruefe('Raum');
    await page.locator('#spl [data-id="tsch"] .treffer').click();
    await expect(page.locator('#pz')).toBeVisible();
    await pruefe('Gespräch');
  });
}

test('iPhone SE hoch, sehr viele Antworten: nur die Antworten rollen, „Gespräch beenden“ bleibt im Bild', async ({ page }) => {
  await starte(page, [320, 568], STAND('arbeitszimmer', [26, 92]));
  // mehr Antworten, als je in den Daten stehen: die Darstellung muss trotzdem halten
  await page.evaluate(() => { const k = RAEUME.arbeitszimmer.orte.find(o => o.id === 'tsch').knoten.hallo.optionen; for (let i = 1; i <= 6; i++) k.splice(k.length - 1, 0, { text: 'Eine sehr lange Testantwort Nummer ' + i + ', die zwei Zeilen braucht', ende: true }); });
  await page.locator('#spl [data-id="tsch"] .treffer').click();
  while (!(await page.locator('#p .antw').count())) { await page.click('#nx'); await page.waitForTimeout(60); }
  const m = await page.evaluate(() => {
    const r = e => e.getBoundingClientRect(), p = r(document.querySelector('#p')), g = r(document.querySelector('#gend')), a = document.querySelector('#p .antw');
    return { p, g, vh: innerHeight, rollt: a.scrollHeight > a.clientHeight + 1 };
  });
  expect(m.rollt, 'die Antworten rollen').toBe(true);
  expect(m.g.bottom).toBeLessThanOrEqual(Math.min(m.p.bottom, m.vh) + 0.5);
  expect(m.g.top).toBeGreaterThanOrEqual(m.p.top);
  await page.locator('#gend').click();
  await expect(page.locator('#p .antw')).toHaveCount(0);
});

/* Stadtplan-Knopf und Fläche des Ausgangs zur Stadt (A16) auf allen Größen */
for (const [name, groesse] of Object.entries({ 'groß': [1100, 700], ...GROESSEN })) {
  test(`${name}: der Knopf „Stadtplan öffnen“ ist mindestens 44 px groß und öffnet draußen die Karte; die Fläche der Straße auch`, async ({ page }) => {
    await starte(page, groesse, STAND('theater_aussen', [20, 90]));
    const k = page.locator('#inv [data-g="karte"]');
    const b = await k.boundingBox();
    expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44);
    expect(b.x + b.width).toBeLessThanOrEqual(groesse[0]);
    await k.click();
    await expect(page.locator('.ov2.karte')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(450);
    // Mitte jedes Rechtecks der Fläche, sofern dort kein anderer Ort liegt
    const ziele = await page.evaluate(() => {
      const o = WELT.karteHier(RAEUME, W.z), m = document.querySelector('#sc').getScreenCTM();
      return (o.flaeche || []).map(([a, b, c, d]) => { const p = new DOMPoint((a + c) / 2, (b + d) / 2).matrixTransform(m); const e = document.elementFromPoint(p.x, p.y); return { x: p.x, y: p.y, frei: !!(e && e.closest('[data-fl]')) }; });
    });
    expect(ziele.length).toBeGreaterThan(0);
    let n = 0;
    for (const z of ziele.filter(z => z.frei)) {
      await page.mouse.click(z.x, z.y);
      await expect(page.locator('.ov2.karte')).toBeVisible();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(450);
      n++;
    }
    expect(n).toBeGreaterThan(0);
  });
}

/* Notenpult, Ansicht und Zusammensetzen (A17) auf dem Telefon: nichts verdeckt oder abgeschnitten, Ziele ab 44 px, Notenbild ganz im Bild */
const allesImBild = (page, sel) => page.evaluate(([s, w, h]) => {
  const r = e => e.getBoundingClientRect(), root = document.querySelector(s);
  const knoepfe = [...root.querySelectorAll('button')].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
  return { knoepfe: knoepfe.map(b => ({ t: (b.getAttribute('aria-label') || b.textContent).slice(0, 24), ...JSON.parse(JSON.stringify(r(b))) })),
    bilder: [...root.querySelectorAll('svg.noten')].map(x => JSON.parse(JSON.stringify(r(x)))), scrollDoc: document.documentElement.scrollHeight - innerHeight, w, h };
}, [sel, page.viewportSize().width, page.viewportSize().height]);
for (const [name, groesse] of Object.entries({ 'iPhone 13 quer': [750, 342], 'iPhone 13 hoch': [390, 664], 'iPhone SE hoch': [320, 568] })) {
  test(`${name}: Notenpult, Ansicht und Zusammensetzen passen, Ziele mindestens 44 px`, async ({ page }) => {
    const fehler = []; page.on('pageerror', e => fehler.push(e.message));
    await page.setViewportSize({ width: groesse[0], height: groesse[1] });
    await page.goto('/index.html');
    const k = await page.evaluate(() => KOMBI.find(x => x.stuecke));
    await starte(page, groesse, STAND('arbeitszimmer', [30, 92], { blatt_ganz: true, tsch_blatt1: true, zehn_uhr: true, 'kennt:marsch': true, 'gehoert:marsch': true }));
    await page.evaluate(t => { W.z.tasche = [...W.z.tasche, ...t]; zeichneLeiste(); }, ['notenblatt', ...k.stuecke.map(s => s.gegenstand)]);
    const pruefe = async (sel, wann) => {
      const m = await allesImBild(page, sel);
      expect(m.scrollDoc, wann).toBeLessThanOrEqual(0);
      for (const b of m.knoepfe) { expect(Math.min(b.width, b.height), `${wann}: ${b.t}`).toBeGreaterThanOrEqual(44); expect(b.right, `${wann}: ${b.t}`).toBeLessThanOrEqual(m.w + .5); expect(b.left).toBeGreaterThanOrEqual(-.5); }
      for (const x of m.bilder) { expect(x.left, wann).toBeGreaterThanOrEqual(-.5); expect(x.right, wann).toBeLessThanOrEqual(m.w + .5); expect(x.height, wann).toBeGreaterThanOrEqual(40); }
    };
    // Pult
    await page.evaluate(() => { W.z.hand = 'notenblatt'; zeichneLeiste(); }); // seit K23 kommt das Blatt mit der Hand aufs Pult
    await page.locator('#spl [data-id="notenpult"] .treffer').click();
    await page.locator('#p .pult').waitFor();
    await pruefe('#p', 'Pult');
    await page.locator('#zurueck').click();
    // Ansicht eines Stücks
    await page.waitForTimeout(450);
    await page.locator('#tasche').click(); await page.locator(`.ov2.tasche .ding[data-g="${k.stuecke[0].gegenstand}"]`).click();
    await page.locator('.ov2.ansicht').waitFor();
    await pruefe('.ov2.ansicht', 'Ansicht');
    // Zusammensetzen
    await page.locator('.ov2.ansicht [data-a="legen"]').click();
    await page.locator('.ov2.legen').waitFor();
    await pruefe('.ov2.legen', 'Zusammensetzen');
    const box = await page.locator('.ov2.legen .mbox').boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(groesse[1] + 1);
    expect(fehler).toEqual([]);
  });
}

for (const groesse of [[1100, 700], [1000, 560], [1366, 768]]) {
  test(`großer Bildschirm ${groesse.join('×')}: das Gesprächsfeld verdeckt weder das Kind noch die Figur, mit der es spricht`, async ({ page }) => {
    await pruefeVerdeckt(page, groesse);
  });
}

/* Befund der unabhängigen Prüfung: Im Hochformat verdeckte „Zurück zum Raum“ die Frage des Zahlenschlosses (und quetschte lange Fragen zu einer Wortspalte).
   Jetzt steht der Knopf in einer eigenen Zeile über der Frage. Ort und Flaggen aus den Daten (der erste Ort mit einem Zahlenschloss). */
for (const [name, groesse] of Object.entries({ 'iPhone 13 hoch': [390, 664], 'iPhone SE hoch': [320, 568] })) {
  test(`${name}: Zahlenschloss, „Zurück zum Raum“ verdeckt die Frage nicht und lässt ihr die ganze Breite`, async ({ page }) => {
    await page.setViewportSize({ width: groesse[0], height: groesse[1] });
    await page.goto('/index.html');
    const c = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) if (o.raetsel && o.raetsel.code) return { raum, id: o.id, pos: Object.values(r.eingaenge)[0], flaggen: Object.fromEntries([...((o.zeige || {}).wenn || []), ...(o.braucht || [])].map(f => [f, true])) }; });
    expect(c, 'ein Ort mit Zahlenschloss').toBeTruthy();
    await starte(page, groesse, STAND(c.raum, c.pos, { zehn_uhr: true, ...c.flaggen }));
    await page.locator(`#spl [data-id="${c.id}"]`).click();
    await page.locator('.world.raetsel #p .keys').waitFor();
    const m = await page.evaluate(() => {
      const q = document.querySelector('#p > .q'), z = document.querySelector('#zurueck').getBoundingClientRect(), p = document.querySelector('#p').getBoundingClientRect();
      const r = document.createRange(); r.selectNodeContents(q);
      const zeilen = [...r.getClientRects()].filter(x => x.width > 0);
      return { zeilen: zeilen.map(x => ({ l: x.left, r: x.right, t: x.top, b: x.bottom })), z: { l: z.left, r: z.right, t: z.top, b: z.bottom }, breite: Math.max(...zeilen.map(x => x.right)) - Math.min(...zeilen.map(x => x.left)), p: p.width, text: q.textContent.length };
    });
    for (const x of m.zeilen) expect(x.r <= m.z.l || m.z.r <= x.l || x.b <= m.z.t || m.z.b <= x.t, 'eine Zeile der Frage liegt unter dem Knopf').toBe(true);
    if (m.text > 30) expect(m.breite, 'die Frage nutzt die Breite des Felds').toBeGreaterThan(m.p * 0.6);
    for (const k of await page.locator('#p .keys .opt').evaluateAll(l => l.map(b => { const r = b.getBoundingClientRect(); return [r.width, r.height]; }))) { expect(k[0]).toBeGreaterThanOrEqual(43.5); expect(k[1]).toBeGreaterThanOrEqual(39.5); }
  });
}
