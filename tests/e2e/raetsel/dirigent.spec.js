/* Rätselarten Dirigent, Ordnen (Klangstäbe) und Auswahl mit Klängen */
const { test, expect } = require('@playwright/test');
const { ANFANG, aufraeumen, klickSchutzVorbei, ordneKarten, ort, spricht, stand, talk, zeileText } = require('../hilfen/basis');

/* ---------- Akt 2 (A24b, A24c): Dirigentenpult, Auswahl mit Klängen ---------- */
test.describe('Akt 2: Dirigentenpult und Auswahl mit Klängen (A24b, A24c)', () => {
  const AKT2 = { ...ANFANG, zehn_uhr: true, akt1_ende: true, auftrag2: true };
  async function inRaum(page, raum, flaggen, mute = true) {
    await page.goto('/index.html');
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await page.evaluate(([w, m]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: m, welt: w })); }, [stand({ raum, pos, tasche: ['karte'], flaggen }), mute]);
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await aufraeumen(page);
  }
  const finde = (page, pruef) => page.evaluate(p => { const f = new Function('o', 'return ' + p); for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) if (!(o.akt >= 3) && !AKTE.slice(2).some(a => a.raeume.includes(raum)) && f(o)) return { raum, id: o.id, q: o.raetsel, braucht: o.braucht || [], wenn: (o.zeige && o.zeige.wenn) || [] }; }, pruef);
  /* setzt den Regler wie ein Kind mit der Tastatur (Pfeile) */
  async function regler(page, art, ziel) {
    const r = page.locator('#dr-' + art);
    await r.focus();
    for (let i = 0; i < 8 && +(await r.inputValue()) !== ziel; i++) await page.keyboard.press(+(await r.inputValue()) < ziel ? 'ArrowRight' : 'ArrowLeft');
    expect(+(await r.inputValue())).toBe(ziel);
  }

  test('Dirigentenpult: Auftrag, zwei Regler mit Wörtern aus den Daten, Rückmeldung je Abweichung, zwei Durchgänge, dann der Lohn', async ({ page }) => {
    await page.goto('/index.html');
    const d = await finde(page, 'o.raetsel && o.raetsel.dirigieren');
    expect(d).toBeTruthy();
    await inRaum(page, d.raum, { ...AKT2, ...Object.fromEntries([...d.braucht, ...d.wenn].map(f => [f, true])) });
    await ort(page, d.id).click();
    const f = page.locator('.ov2.dirigieren');
    await expect(f).toBeVisible();
    await expect(f).toHaveAttribute('role', 'dialog');
    await expect(f.locator('#dfrage')).toContainText(zeileText(d.q.durchgaenge[0].auftrag[0]));
    for (const art of ['tempo', 'laut']) {
      await expect(f.locator('#dr-' + art)).toHaveAttribute('aria-valuetext', d.q.regler[art][d.q.start[art]]);
      await expect(f.locator(`.dregler[data-r="${art}"] .dstufen span`)).toHaveCount(d.q.regler[art].length);
    }
    // falsch: die Rückmeldung zum Tempo (zu langsam), das Fenster bleibt
    const z0 = d.q.durchgaenge[0].ziel;
    await regler(page, 'tempo', 0); await regler(page, 'laut', z0.laut[0]);
    await f.locator('#dpruef').click();
    await expect(f.locator('#dfrage')).toContainText(zeileText(d.q.rueckmeldung.tempo.zu_langsam[0]));
    await expect(f.locator('.dregler[data-r="laut"]')).toHaveClass(/passt/);
    await expect(f.locator('.dregler[data-r="tempo"]')).not.toHaveClass(/passt/);
    // richtig: nächster Durchgang
    await regler(page, 'tempo', z0.tempo[0]);
    await f.locator('#dpruef').click();
    await expect(f.locator('#dfrage')).toContainText(zeileText(d.q.durchgaenge[1].auftrag[0]));
    await expect(f.locator('#ddurch')).toContainText('2');
    const z1 = d.q.durchgaenge[1].ziel;
    await regler(page, 'tempo', z1.tempo[0]); await regler(page, 'laut', z1.laut[0]);
    await f.locator('#dpruef').click();
    await expect(f).toHaveCount(0);
    await talk(page).waitFor();
    await spricht(page);
    expect(await page.evaluate(i => !!W.z.erledigt[W.z.raum + '.' + i], d.id)).toBe(true);
  });

  test('Dirigentenpult: „Spielen“ lässt die Probe klingen, Tempo und Lautstärke ändern sich beim Schieben, „Spielen“ wird zum Stopp; 44 px im Telefon quer', async ({ page }) => {
    await page.setViewportSize({ width: 750, height: 342 });
    await page.goto('/index.html');
    const d = await finde(page, 'o.raetsel && o.raetsel.dirigieren');
    await inRaum(page, d.raum, { ...AKT2, ...Object.fromEntries([...d.braucht, ...d.wenn].map(f => [f, true])) }, false);
    await ort(page, d.id).click();
    const f = page.locator('.ov2.dirigieren');
    await f.locator('#dspiel').click();
    await expect.poll(() => page.evaluate(() => !mu.paused && /stuecke/.test(decodeURI(mu.src)))).toBe(true);
    await expect(f.locator('#dspiel')).toHaveClass(/stoppt/);
    await regler(page, 'tempo', d.q.regler.tempo.length - 1);
    await regler(page, 'laut', 0);
    const m = await page.evaluate(() => ({ rate: mu.playbackRate, vol: mu.volume }));
    expect(m.rate).toBeGreaterThan(1); expect(m.vol).toBeLessThan(0.5);
    for (const b of await f.locator('button, input').all()) { const r = await b.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); expect(r.y).toBeGreaterThanOrEqual(0); expect(r.y + r.height).toBeLessThanOrEqual(342 + 0.5); }
    await f.locator('#dspiel').click();
    await expect.poll(() => page.evaluate(() => mu.paused)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(f).toHaveCount(0);
    expect(await page.evaluate(() => [mu.playbackRate, mu.volume])).toEqual([1, 1]);
  });

  test('Klangstäbe ordnen: Stäbe nach ihrer Länge, Antippen spielt den Ton des Stabs (Einzelton), in der richtigen Reihenfolge gelöst', async ({ page }) => {
    await page.goto('/index.html');
    const k = await finde(page, 'o.raetsel && o.raetsel.reihenfolge && o.raetsel.karten.some(c => c.klang)');
    expect(k).toBeTruthy();
    await inRaum(page, k.raum, { ...AKT2, ...Object.fromEntries([...k.braucht, ...k.wenn].map(f => [f, true])) });
    await ort(page, k.id).click();
    const f = page.locator('.ov2.reihe');
    await expect(f).toBeVisible();
    await expect(f.locator('.karte svg.stab')).toHaveCount(k.q.karten.length);
    // Länge: der Stab mit der größten Länge ist am breitesten gezeichnet
    const breiten = await f.locator('.karte').evaluateAll(l => l.map(b => ({ t: b.getAttribute('aria-label'), w: +b.querySelector('svg.stab rect').getAttribute('width') })));
    const laengster = k.q.karten.reduce((a, b) => (b.laenge > a.laenge ? b : a));
    expect(breiten.find(b => b.t.endsWith(': ' + laengster.text)).w).toBe(Math.max(...breiten.map(b => b.w)));
    // Antippen spielt den Ton des Stabs
    await page.evaluate(() => { window.__toene = []; });
    const erste = breiten[0].t.split(': ').slice(1).join(': ');
    await f.locator('.karte[data-i="0"]').click();
    await expect.poll(() => page.evaluate(() => window.__toene.slice())).toEqual([k.q.karten.find(c => c.text === erste).klang.replace(/^audio\/spiel\//, '')]);
    await f.locator('.karte[data-i="0"]').click(); // Auswahl wieder lösen
    await ordneKarten(page, { raetsel: k.q });
    await talk(page).waitFor();
    await spricht(page);
    expect(await page.evaluate(i => !!W.z.erledigt[W.z.raum + '.' + i], k.id)).toBe(true);
  });

  test('Auswahl mit klaenge: die Klänge der Daten spielen nacheinander, „Noch einmal hören“ ist der Stopp, die richtige Antwort löst', async ({ page }) => {
    await page.goto('/index.html');
    const c = await finde(page, 'o.raetsel && Array.isArray(o.raetsel.klaenge) && o.raetsel.choice');
    expect(c).toBeTruthy();
    await inRaum(page, c.raum, { ...AKT2, ...Object.fromEntries([...c.braucht, ...c.wenn].map(f => [f, true])) }, false);
    await page.evaluate(() => { window.__srcs = []; const o = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src'); Object.defineProperty(mu, 'src', { get() { return o.get.call(this); }, set(v) { if (!/^data:/.test(v)) window.__srcs.push(decodeURI(v)); o.set.call(this, v); } }); });
    await ort(page, c.id).click();
    const nochmal = page.locator('#knochmal');
    await expect(nochmal).toBeVisible();
    const erst = await page.evaluate(k => klangQuellen(KATALOG.melodien[k[0].melodie], k[0].fassung)[0], c.q.klaenge);
    await expect.poll(() => page.evaluate(() => window.__srcs.slice(-1)[0] || '')).toContain(erst);
    await expect(nochmal).toHaveClass(/stoppt/);
    // ans Ende des ersten Klangs springen: der zweite folgt
    await page.evaluate(() => mu.dispatchEvent(new Event('ended')));
    const zweit = await page.evaluate(k => klangQuellen(KATALOG.melodien[k[1].melodie], k[1].fassung)[0], c.q.klaenge);
    await expect.poll(() => page.evaluate(() => window.__srcs.slice(-1)[0] || '')).toContain(zweit);
    await nochmal.click(); // Stopp
    await expect.poll(() => page.evaluate(() => mu.paused)).toBe(true);
    await expect(nochmal).not.toHaveClass(/stoppt/);
    await page.locator('.opt').filter({ hasText: c.q.a[0] }).click(); // in den Daten ist a[0] die richtige (die Knöpfe sind gemischt)
    await page.locator('#nx').click(); // „Richtig!“ und weiter
    await talk(page).waitFor();
    await spricht(page);
    expect(await page.evaluate(i => !!W.z.erledigt[W.z.raum + '.' + i], c.id)).toBe(true);
  });
});
