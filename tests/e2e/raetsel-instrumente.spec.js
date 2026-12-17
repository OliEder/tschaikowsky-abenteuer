/* Rätselarten Instrumente und Mittippen (liegt neben, nicht in raetsel/, weil der Test seine Daten über __dirname sucht) */
const { test, expect } = require('@playwright/test');
const { ANFANG, S, aufraeumen, imAbschnitt, klickSchutzVorbei, mitStand, ort, sagt, spricht, stand, talk, zeileText } = require('./hilfen/basis');
const klingt = page => page.evaluate(() => !!mu.src && !/^data:/.test(mu.src) && !mu.paused && !mu.ended);

test.describe('Instrumente spielen (A23)', () => {
  const SPIEL = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../audio/spiel/index.json'), 'utf8')).instrumente;
  const midi = n => { const m = /^([a-h])(#|b)?(\d)$/.exec(n), pc = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11, h: 11 }; return 12 * (+m[3] + 1) + pc[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const datei = (ins, n, lage) => Object.values(SPIEL[ins].toene).find(t => t.midi === midi(n) + 12 * lage).datei;
  async function mitInstrumenten(page, raum, flaggen) {
    await page.goto('/index.html');
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...flaggen } }));
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  }
  const GEFUNDEN = { 'instrument:floete': true, 'instrument:triangel': true, 'gehoert:marsch': true, 'kennt:marsch': true, 'gehoert:walzer': true, 'kennt:walzer': true };

  test('Notizbuch: „Spielen“ und „Mittippen“ nur mit gesammelten Instrumenten und benannten Melodien (Daten); ohne Instrument nichts davon', async ({ page }) => {
    await mitInstrumenten(page, 'markt', { 'gehoert:marsch': true, 'kennt:marsch': true });
    await page.locator('#nbbtn').click();
    expect(await imAbschnitt(page, '[data-spiel], [data-tipp]')).toBe(0);
    await page.keyboard.press('Escape');
    await mitInstrumenten(page, 'markt', GEFUNDEN);
    await page.locator('#nbbtn').click();
    const soll = await page.evaluate(() => WELT.notizbuch(W.z, KATALOG, RAEUME).melodien.reduce((n, m) => n + (m.spielbarMit || []).length + (m.mittippenMit || []).length, 0));
    expect(soll).toBeGreaterThan(0);
    expect(await imAbschnitt(page, '[data-spiel], [data-tipp]')).toBe(soll);
  });

  test('Melodie mit der Flöte, geführt: jede Note leuchtet nacheinander, ein Tipp (oder die Leertaste) spielt den Ton der Flöte (Note plus Lage); danach „Anhören“', async ({ page }) => {
    await mitInstrumenten(page, 'markt', GEFUNDEN);
    const m = await page.evaluate(() => ({ noten: KATALOG.melodien.marsch.noten, lage: KATALOG.instrumente.floete.lage }));
    await page.locator('#nbbtn').click();
    await page.locator('[data-spiel="floete"][data-mel="marsch"]').click();
    const f = page.locator('.ov2.spielen');
    await expect(f).toBeVisible();
    await expect(f.locator('#sptipp')).toBeFocused();
    for (let i = 0; i < m.noten.length; i++) {
      await expect(f.locator('svg.noten ellipse.n').nth(i)).toHaveClass(/klingt/);
      if (i % 2) await page.keyboard.press(' '); else await f.locator('#sptipp').click();
    }
    const gespielt = await page.evaluate(() => window.__toene);
    expect(gespielt).toEqual(m.noten.map(([n]) => datei('floete', n, m.lage)));
    await expect(f.locator('[data-a="nochmal"]')).toBeVisible();
    await f.locator('[data-a="nochmal"]').click();
    await expect.poll(() => page.evaluate(() => window.__toene.length), { timeout: 10000 }).toBe(2 * m.noten.length);
    // die Töne werden wirklich geladen
    expect(await page.evaluate(f => fetch('audio/spiel/' + f).then(r => r.ok), gespielt[0])).toBe(true);
  });

  test('Melodie frei: Tasten von tief nach hoch, die nächste richtige leuchtet; ein falscher Ton klingt, zählt aber nicht', async ({ page }) => {
    await mitInstrumenten(page, 'markt', GEFUNDEN);
    const noten = await page.evaluate(() => KATALOG.melodien.walzer.noten);
    await page.locator('#nbbtn').click();
    for (let i = 0; i < 20 && !(await page.locator('[data-spiel="floete"][data-mel="walzer"]').count()); i++) await page.locator('#nbvor').click(); // das Buch blättert bis zum Walzer
    await page.locator('[data-spiel="floete"][data-mel="walzer"]').click();
    const f = page.locator('.ov2.spielen');
    await f.locator('[data-m="frei"]').click();
    const tasten = await f.locator('.sptaste').evaluateAll(l => l.map(b => +b.dataset.midi));
    expect(tasten).toEqual([...tasten].sort((a, b) => a - b));
    expect(tasten.length).toBe(new Set(noten.map(([n]) => midi(n))).size);
    const falsch = tasten.find(t => t !== midi(noten[0][0]));
    await f.locator(`.sptaste[data-midi="${falsch}"]`).click();
    await expect(f.locator('svg.noten ellipse.n').first()).toHaveClass(/klingt/);
    for (const [n] of noten) {
      await expect(f.locator(`.sptaste[data-midi="${midi(n)}"]`)).toHaveClass(/naechste/);
      await f.locator(`.sptaste[data-midi="${midi(n)}"]`).click();
    }
    await expect(f.locator('[data-a="nochmal"]')).toBeVisible();
    expect(await page.evaluate(() => window.__toene.length)).toBe(noten.length + 1);
    // Telefon quer: Tasten und Knöpfe ganz im Bild, mindestens 44 px
    await page.setViewportSize({ width: 750, height: 342 });
    await page.locator('.ov2.spielen [data-a="zu"]').click();
    await page.locator('#nbbtn').click();
    for (let i = 0; i < 20 && !(await page.locator('[data-spiel="floete"][data-mel="walzer"]').count()); i++) await page.locator('#nbvor').click(); // das Buch blättert bis zum Walzer
    await page.locator('[data-spiel="floete"][data-mel="walzer"]').click();
    await page.locator('.ov2.spielen [data-m="frei"]').click();
    const m = await page.evaluate(() => [...document.querySelectorAll('.ov2.spielen button:not([hidden])')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return { u: r.bottom, h: Math.min(r.width, r.height) }; }));
    for (const b of m) { expect(b.u).toBeLessThanOrEqual(342.5); expect(b.h).toBeGreaterThanOrEqual(44 - .5); }
  });

  /* Mittippen mit Zielkreis (B18): geprüft über die Zustandsvariablen (window.__takt, window.__klicks), kein Hörtest */
  async function mittippenOeffnen(page, ins = 'triangel') {
    await mitInstrumenten(page, 'markt', GEFUNDEN);
    await page.locator('#nbbtn').click();
    await page.locator(`[data-tipp="${ins}"][data-mel="marsch"]`).click();
    const f = page.locator('.ov2.spielen');
    await expect(f.locator('.tz-kreis')).toBeVisible();
    await page.waitForFunction(() => window.__takt && window.__takt.plan);
    return f;
  }

  test('Mittippen (B18): erst die Erklärung, nichts läuft von selbst; „Wie geht das?“ ruft sie wieder auf', async ({ page }) => {
    const f = await mittippenOeffnen(page);
    await expect(f.locator('.tz-erkl')).toBeVisible();
    await expect(f.locator('.tz-erkl')).toContainText('Kreis');
    expect(await page.evaluate(() => window.__takt.phase)).toBe('bereit');
    expect(await klingt(page)).toBe(false);
    await expect(f.locator('[data-tzm="eins"]')).toHaveAttribute('aria-pressed', 'true'); // der Anfang: nur die Eins
    await f.locator('[data-tz="los"]').click();
    await expect(f.locator('.tz-erkl')).toBeHidden();
    await f.locator('[data-tz="hilfe"]').click();
    await expect(f.locator('.tz-erkl')).toBeVisible();
    expect(await page.evaluate(() => window.__takt.aktiv)).toBe(false);
  });

  test('Mittippen (B18): Einzählen dauert einen ganzen Takt (Klicks im Tempo des Stücks), erst danach setzt die Musik ein', async ({ page }) => {
    const f = await mittippenOeffnen(page);
    const plan = await page.evaluate(() => ({ z: window.__takt.plan.z, p: window.__takt.plan.p }));
    await page.evaluate(() => { window.__klicks = []; window.__t0 = performance.now(); });
    await f.locator('[data-tz="los"]').click();
    await expect.poll(() => page.evaluate(() => window.__takt.phase)).toBe('einzaehlen');
    expect(await klingt(page)).toBe(false); // beim Einzählen schweigt die Musik
    await expect(f.locator('.tz-zahl')).not.toBeEmpty(); // große Zahlen
    await page.waitForFunction(() => window.__takt.phase === 'spielt', null, { timeout: 8000 });
    const dauer = await page.evaluate(() => (performance.now() - window.__t0) / 1000);
    expect(dauer).toBeGreaterThan(plan.z * plan.p - 0.25); expect(dauer).toBeLessThan(plan.z * plan.p + 1.2);
    expect((await page.evaluate(() => window.__klicks)).length).toBe(plan.z); // ein Klick je Zählzeit, die Eins anders
    expect((await page.evaluate(() => window.__klicks))[0]).not.toBe((await page.evaluate(() => window.__klicks))[1]);
    await expect.poll(() => klingt(page)).toBe(true);
    expect(await page.evaluate(() => decodeURI(mu.src))).toContain(S('marsch'));
  });

  test('Mittippen (B18): so viele Punkte wie Zählzeiten in den Daten, die Eins größer; „Alle Zählzeiten“ macht die übrigen zu Zielen', async ({ page }) => {
    const f = await mittippenOeffnen(page);
    const d = await page.evaluate(async () => { const z = (await (await fetch('audio/stuecke/zeiten.json')).json()).dateien[zeitenSchluessel(klangQuellen(KATALOG.melodien.marsch, 'summen')[0])]; const ersterTakt = z.zaehlzeiten[0][0]; return { n: z.zaehlzeiten.filter(x => x[0] < ersterTakt + 4).length, eins: z.zaehlzeiten.filter(x => x[0] < ersterTakt + 4 && x[1] === 1).length }; });
    expect(await f.locator('.tz-p').count()).toBe(d.n);
    expect(await f.locator('.tz-p.stark').count()).toBe(d.eins);
    const gr = await f.locator('.tz-p').evaluateAll(l => l.map(e => ({ k: e.className.split(' ')[1], w: parseFloat(getComputedStyle(e).width) })));
    expect(gr.find(x => x.k === 'stark').w).toBeGreaterThan(gr.find(x => x.k === 'leicht').w);
    expect(await f.locator('.tz-p.nebenher').count()).toBe(d.n - d.eins); // nur die Eins: die anderen laufen blass mit
    await f.locator('[data-tzm="alle"]').click();
    await expect(f.locator('[data-tzm="alle"]')).toHaveAttribute('aria-pressed', 'true');
    expect(await f.locator('.tz-p.nebenher').count()).toBe(0);
  });

  test('Mittippen (B18): ein Tipp, wenn der Punkt in der Mitte liegt, färbt genau diesen Punkt und lässt den Kreis leuchten; ein verpasster Punkt läuft blass hindurch; am Rundenende steht ein freundlicher Satz', async ({ page }) => {
    const f = await mittippenOeffnen(page);
    await f.locator('[data-tz="los"]').click();
    await page.waitForFunction(() => window.__takt.phase === 'spielt', null, { timeout: 8000 });
    // die zweite Eins: genau dann tippen, wenn die Musik dort ist
    const idx = await page.evaluate(() => window.__takt.plan.beats.findIndex((b, i) => b.gewicht === 'stark' && i > 0));
    await page.waitForFunction(i => { const S = window.__takt, b = S.plan.beats[i]; if (Math.abs(b.t - mu.currentTime) > 0.03) return false; document.querySelector('#sptipp').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); return true; }, idx, { timeout: 8000, polling: 'raf' });
    await expect(f.locator('.tz-p.genau')).toHaveCount(1);
    expect(await f.locator('.tz-p').nth(idx).getAttribute('class')).toContain('genau');
    await expect(f.locator('.tz-kreis')).toHaveClass(/genau/);
    expect(await page.evaluate(() => window.__takt.genau)).toBe(1);
    // keinen weiteren Tipp: die übrigen Einsen laufen blass durch, danach kommt das Fazit
    await page.waitForFunction(() => window.__takt.phase === 'pause', null, { timeout: 15000 });
    const n = await page.evaluate(() => window.__takt.plan.beats.filter(b => b.gewicht === 'stark').length);
    expect(await page.evaluate(() => window.__takt.verpasst)).toBe(n - 1);
    expect(await f.locator('.tz-p.verpasst').count()).toBe(n - 1);
    await expect(f.locator('#spstand')).toContainText(`1 von ${n} getroffen`);
    await expect(f.locator('#spstand')).not.toContainText(/falsch|Fehler|schade/i); // ohne Tadel
    // die Schleife: nach der Pause eine zweite Runde mit neuem Einzählen
    await page.waitForFunction(() => window.__takt.runde === 2 && window.__takt.phase === 'einzaehlen', null, { timeout: 8000 });
  });

  test('Mittippen (B18): die Leertaste tippt wie der Kreis; Stopp beendet die Schleife und fasst zusammen', async ({ page }) => {
    const f = await mittippenOeffnen(page);
    await f.locator('[data-tz="los"]').click();
    await page.waitForFunction(() => window.__takt.phase === 'einzaehlen');
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');
    expect(await page.evaluate(() => window.__takt.tipps)).toBe(2);
    const n = await page.evaluate(() => window.__toene.length);
    expect(n).toBe(2); // die Tipps klingen mit dem Instrument
    await f.locator('[data-tz="los"]').click(); // der Knopf ist jetzt „Stopp“
    expect(await page.evaluate(() => window.__takt.aktiv)).toBe(false);
    await expect(f.locator('#spstand')).toContainText(/Runde.*geübt/);
    expect(await klingt(page)).toBe(false);
  });

  test('Mittippen (B18): „Bewegung reduzieren“: die Punkte rücken in Stufen vor, die Zählzeiten bleiben bedienbar', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const f = await mittippenOeffnen(page);
    await f.locator('[data-tz="los"]').click();
    await page.waitForFunction(() => window.__takt.phase === 'spielt', null, { timeout: 8000 });
    const lage = () => f.locator('.tz-p:not([hidden])').evaluateAll(l => l.map(e => e.style.transform).join('|'));
    let gleich = 0, a = await lage();
    for (let i = 0; i < 10; i++) { await page.waitForTimeout(40); const b = await lage(); if (a && b === a) gleich++; a = b; }
    expect(gleich).toBeGreaterThanOrEqual(5); // ohne Stufen änderte sich die Lage in jedem Bild
  });

  test('Mittippen (B18): Zielkreis mindestens 64 Pixel, Fenster ohne Scrollen auf dem Telefon quer (vor und nach „Los“)', async ({ page }) => {
    for (const [w, h] of [[750, 342], [568, 320]]) {
      await page.setViewportSize({ width: w, height: h });
      const f = await mittippenOeffnen(page);
      for (const phase of ['vorher', 'nachher']) {
        if (phase === 'nachher') { await f.locator('[data-tz="los"]').click(); await page.waitForFunction(() => window.__takt.phase === 'einzaehlen'); }
        const m = await page.evaluate(() => { const b = document.querySelector('.ov2.spielen .mbox'), k = document.querySelector('.ov2.spielen .tz-kreis').getBoundingClientRect(); return { zu: b.scrollHeight <= b.clientHeight + 1, kreis: Math.min(k.width, k.height), knoepfe: [...document.querySelectorAll('.ov2.spielen button')].filter(x => x.offsetParent).map(x => { const r = x.getBoundingClientRect(); return { u: r.bottom, h: Math.min(r.width, r.height) }; }) }; });
        await page.screenshot({ path: `/private/tmp/claude-501/-Users-oliver-marcuseder-01-vibe-coding-tschaikowsky-abenteuer/15f85f9b-ed3d-4709-b001-5738ae4b2cc1/scratchpad/ansicht3/mittippen-${w}x${h}-${phase}.png` });
        expect(m.zu, `${w}x${h} ${phase}: scrollt`).toBe(true);
        expect(m.kreis).toBeGreaterThanOrEqual(64);
        for (const k of m.knoepfe) { expect(k.u).toBeLessThanOrEqual(h + .5); expect(k.h).toBeGreaterThanOrEqual(44 - .5); }
      }
      await page.screenshot({ path: `/private/tmp/claude-501/-Users-oliver-marcuseder-01-vibe-coding-tschaikowsky-abenteuer/15f85f9b-ed3d-4709-b001-5738ae4b2cc1/scratchpad/ansicht3/mittippen-${w}x${h}.png` });
    }
  });

  test('Mittippen (B18): fehlen für ein Stück die Zählzeiten, sagt der Kreis es und bietet nichts an', async ({ page }) => {
    await mitInstrumenten(page, 'markt', GEFUNDEN);
    await page.evaluate(() => { const d = document.createElement('div'); d.id = 'probe'; document.body.appendChild(d); window.__probe = taktSpiel(d, { quelle: 'audio/stuecke/x/y.mp3', schluessel: 'x/y.mp3', takt: '4/4', kreisId: 'probekreis', stand: null }); });
    await expect.poll(() => page.evaluate(() => window.__takt.phase)).toBe('fehlt');
    await expect(page.locator('#probe .tz-erkl')).toContainText('keine Zählzeiten');
  });

  test('Klavier bei Tschaikowski: nach seiner Antwort „Selbst spielen?“ mit den gesammelten Melodien; zu Ende gespielt sagt er seinen Satz (Daten), „Nein, danke“ gibt das Spiel frei', async ({ page }) => {
    await mitInstrumenten(page, 'arbeitszimmer', { ...GEFUNDEN, tsch_blatt1: true, blatt1_benannt: true });
    const k = await page.evaluate(() => { const o = RAEUME.arbeitszimmer.orte.find(x => x.spielbar); return { id: o.id, ins: o.spielbar, saetze: o.spielsaetze, melodien: WELT.spielen(W.z, RAEUME, o.id, KATALOG).melodien.map(m => m.id) }; });
    expect(k.melodien.length).toBeGreaterThan(0);
    await aufraeumen(page); // beim Betreten beginnt Tschaikowski nach Blatt 1 von selbst ein Gespräch (K24)
    await klickSchutzVorbei(page);
    await ort(page, k.id).click();
    await spricht(page);
    const wahl = page.locator('.ov2.spielwahl');
    await expect(wahl).toBeVisible();
    expect(await wahl.locator('[data-mel]').evaluateAll(l => l.map(b => b.dataset.mel))).toEqual(k.melodien);
    await wahl.locator('[data-a="nein"]').click();
    await expect.poll(() => page.evaluate(() => W.busy)).toBe(false);
    // noch einmal, jetzt zu Ende spielen
    await klickSchutzVorbei(page);
    await ort(page, k.id).click();
    await spricht(page);
    const mel = k.melodien[0];
    await wahl.locator(`[data-mel="${mel}"]`).click();
    const n = await page.evaluate(m => KATALOG.melodien[m].noten.length, mel);
    for (let i = 0; i < n; i++) await page.locator('.ov2.spielen #sptipp').click();
    expect(await page.evaluate(() => window.__toene.every(x => x.startsWith('klavier/')))).toBe(true);
    await page.locator('.ov2.spielen [data-a="zu"]').click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(zeileText(k.saetze[mel][0]));
  });

  test('Drehorgel (B18): beim Knoten mit takt der Zielkreis „Im Takt drehen“ mit Erklärung, Einzählen und Punkten, ohne Scheitern; er geht mit dem Gespräch', async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 }); // Telefon quer
    await mitInstrumenten(page, 'markt', { 'gehoert:marsch': true, 'notiert:marsch': true });
    const t = await page.evaluate(() => { for (const r of Object.values(RAEUME)) for (const o of r.orte) for (const [k, n] of Object.entries(o.knoten || {})) if (n.takt) return { ort: o.id, knoten: k }; });
    await page.evaluate(([o, k]) => { W.busy = true; gespraech({ art: 'gespraech', ort: o, knoten: k }); }, [t.ort, t.knoten]);
    await talk(page).waitFor();
    await expect(page.locator('#taktspiel')).toBeVisible();
    await expect(page.locator('#taktspiel .tz-kreis')).toBeHidden(); // Telefon quer: erst nur der Knopf, das Gespräch bleibt frei
    await page.locator('#taktoeffne').click();
    await expect(page.locator('#taktspiel .tz-erkl')).toBeVisible();
    const k = await page.locator('#taktknopf').boundingBox();
    expect(Math.min(k.width, k.height)).toBeGreaterThanOrEqual(64);
    await page.waitForFunction(() => window.__takt && window.__takt.plan);
    expect(await klingt(page)).toBe(false); // ohne „Los“ läuft nichts von selbst
    await page.locator('#taktspiel [data-tz="los"]').click();
    await page.waitForFunction(() => window.__takt.phase === 'spielt', null, { timeout: 8000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: '/private/tmp/claude-501/-Users-oliver-marcuseder-01-vibe-coding-tschaikowsky-abenteuer/15f85f9b-ed3d-4709-b001-5738ae4b2cc1/scratchpad/ansicht3/drehorgel-568x320.png' });
    await page.locator('#taktknopf').click();
    await expect(page.locator('#taktanz')).not.toBeEmpty();
    expect(await page.evaluate(() => window.__takt.tipps)).toBe(1);
    await page.screenshot({ path: '/private/tmp/claude-501/-Users-oliver-marcuseder-01-vibe-coding-tschaikowsky-abenteuer/15f85f9b-ed3d-4709-b001-5738ae4b2cc1/scratchpad/ansicht3/drehorgel-568x320-offen.png' });
    await page.locator('[data-tz="zurueck"]').click(); // das Gespräch ist wieder frei
    expect(await page.evaluate(() => window.__takt.aktiv)).toBe(false);
    expect(await klingt(page)).toBe(false);
    await page.waitForFunction(() => document.querySelector('#p .antw .opt') || document.querySelector('#nx'));
    while (await page.locator('#nx').count()) { await page.locator('#nx').click(); await page.waitForTimeout(40); }
    await page.locator('#gend').click();
    await expect.poll(() => page.evaluate(() => !!document.querySelector('#taktspiel')), { timeout: 5000 }).toBe(false);
    expect(await page.evaluate(() => window.__takt.aktiv)).toBe(false);
  });
});
