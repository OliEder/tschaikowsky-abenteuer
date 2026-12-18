/* Notenpult und mitlaufende Noten */
const { test, expect } = require('@playwright/test');
const { ANFANG, S, bisAntworten, fehltDatei, gespeichert, inTasche, klickSchutzVorbei, mitStand, notiz, ohneFehler, ort, pult, pultDaten, pultTippen, pultWeiter, spricht, stand, talk, waehleAntwort, zeileText } = require('./hilfen/basis');
const { anfangVon } = require('./hilfen/notenspiel');
const TaktRein = require('../../ansicht/notenspiel/rein.js'), { KATALOG: KATALOG_NEU } = require('../../raeume.js');
const pultSchritt = page => pult(page).getAttribute('data-schritt');
const pultText = page => page.locator('#pfeld .say').evaluate(e => e.lastChild.textContent);

test.describe('Notenpult (A17a)', () => {
  /* im Raum des Pults, mit dem ganzen Blatt, Tschaikowski hat es gesehen (die Flaggen aus braucht und leitet.wenn) */
  async function amPult(page, flaggen = {}, ton = false) {
    await page.goto('/index.html');
    const d = await pultDaten(page);
    const f = { ...ANFANG, zehn_uhr: true, ...Object.fromEntries([...d.braucht, ...((d.leitet && d.leitet.wenn) || [])].map(x => [x, true])), ...flaggen };
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], d.raum);
    await page.evaluate(([w, m]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: m, welt: w })); }, [stand({ raum: d.raum, pos, tasche: ['karte', 'notenblatt'], flaggen: f }), !ton]);
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await klickSchutzVorbei(page);
    return d;
  }
  async function oeffnen(page, d) { await pultTippen(page, d); await pult(page).waitFor(); }
  const quellenEnden = (page, pfad) => expect.poll(() => page.evaluate(() => decodeURI(mu.src))).toContain(pfad);

  test('mit dem ganzen Blatt, bevor Tschaikowski es gesehen hat, führt das Pult in sein Gespräch; die Figur geht zu ihm', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/index.html');
    const d = await pultDaten(page);
    expect(d.leitet).toBeTruthy();
    await mitStand(page, stand({ raum: d.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], d.raum), tasche: ['karte', 'notenblatt'], flaggen: { ...ANFANG, zehn_uhr: true, ...Object.fromEntries(d.leitet.wenn.map(x => [x, true])) } }));
    await page.evaluate(() => { const w = JSON.parse(localStorage.getItem('nuss-v2')); for (const f of ['tsch_blatt1']) delete w.welt.flaggen[f]; localStorage.setItem('nuss-v2', JSON.stringify(w)); });
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    if (await page.evaluate(n => (n || []).some(f => W.z.flaggen[f]), d.leitet.nicht)) test.skip(true, 'migriere setzt die Flagge schon');
    await ort(page, d.id).click();
    await talk(page).waitFor();
    expect(await page.evaluate(() => [W.gespraech.ort, W.gespraech.knoten])).toEqual([d.leitet.ort, d.leitet.knoten]);
    const ziel = await page.evaluate(i => { const o = RAEUME[W.z.raum].orte.find(x => x.id === i); return { x: o.x, abstand: abstandZu(o) }; }, d.leitet.ort);
    expect(Math.abs(Math.abs((await page.evaluate(() => W.z.pos))[0] - ziel.x) - ziel.abstand)).toBeLessThan(0.6); // die Figur steht neben dem Gesprächspartner (A18)
    await bisAntworten(page);
    await waehleAntwort(page);
    await expect.poll(() => page.evaluate(() => !W.busy)).toBe(true);
    await oeffnen(page, d); // jetzt öffnet das Pult den Ablauf
    expect(fehler).toEqual([]);
  });

  test('Ablauf: Summen, Vorspielen, Frage mit den bekannten Namen, „noch einmal“ und „weiß ich noch nicht“; Notenbild groß und ohne Namen', async ({ page }) => {
    const fehler = ohneFehler(page);
    const d = await amPult(page, { 'kennt:marsch': true, 'gehoert:marsch': true });
    await oeffnen(page, d);
    await expect(page.locator('.world')).toHaveClass(/raetsel/);
    expect(await pultSchritt(page)).toBe('summen');
    expect(await pultText(page)).toBe(zeileText(d.q.summen[0]));
    const bild = pult(page).locator('.pblatt svg.noten');
    await expect(bild).toHaveCount(1);
    expect(await bild.getAttribute('aria-label')).not.toContain(d.mel[d.q.benennen].name);
    expect((await bild.boundingBox()).height).toBeGreaterThanOrEqual(100);
    await pultWeiter(page);
    await expect(page.locator('[data-p="summen"]')).toBeVisible();
    await page.locator('[data-p="weiter"]').click();
    expect(await pultSchritt(page)).toBe('vorspielen');
    await pultWeiter(page);
    await page.locator('#pknoepfe [data-p]').first().click();
    expect(await pultSchritt(page)).toBe('frage');
    await pultWeiter(page);
    const p = await page.evaluate(id => WELT.pult(W.z, RAEUME, id, KATALOG), d.id);
    await expect(page.locator('#pknoepfe [data-p]')).toHaveCount(p.frage.optionen.length);
    for (const [i, o] of p.frage.optionen.entries()) await expect(page.locator('#pknoepfe [data-p]').nth(i)).toHaveText(`${i + 1}. ${o.text}`);
    expect(p.frage.optionen.map(o => o.id)).not.toContain(d.q.benennen); // der gesuchte Name ist noch unbekannt
    await page.locator('[data-p="nochmal"]').click();
    expect(await pultText(page)).toBe(zeileText(d.q.nochmal.lines[0]));
    await pultWeiter(page);
    await expect(page.locator('#pknoepfe [data-p]')).toHaveCount(p.frage.optionen.length); // die Frage wieder
    await page.locator('[data-p="spaeter"]').click();
    expect(await pultText(page)).toBe(zeileText(d.q.spaeter.lines[0]));
    await pultWeiter(page);
    await expect(pult(page)).toHaveCount(0);
    await expect(page.locator('.world')).not.toHaveClass(/raetsel/);
    const s = await gespeichert(page);
    expect(s.blaetter).not.toContain(d.blatt);
    expect(s.erledigt[d.raum + '.' + d.id]).toBeFalsy();
    await oeffnen(page, d); // der nächste Tipp beginnt wieder beim Summen
    expect(await pultSchritt(page)).toBe('summen');
    expect(fehler).toEqual([]);
  });

  test('falsche Antwort: das genannte Stück zum Vergleich, ohne Tadel, dann wieder die Frage; nichts gelöst', async ({ page }) => {
    const d = await amPult(page, { 'kennt:marsch': true, 'gehoert:marsch': true }, true);
    const anders = await page.evaluate(m => Object.keys(KATALOG.melodien).find(x => x !== m && W.z.flaggen['kennt:' + x]), d.q.benennen);
    expect(anders).toBeTruthy();
    await oeffnen(page, d);
    await pultWeiter(page); await page.locator('[data-p="weiter"]').click(); await pultWeiter(page); await page.locator('#pknoepfe [data-p]').first().click(); await pultWeiter(page);
    await page.locator(`[data-p="${anders}"]`).click();
    const erwartet = d.q.vergleich && d.q.vergleich[anders] ? d.q.vergleich[anders] : d.q.falsch;
    expect(await pultText(page)).toBe(zeileText(erwartet[0]));
    await pultWeiter(page);
    await quellenEnden(page, d.mel[anders].klang.klavier); // der Vergleichsklang ist die Klavier-Fassung des genannten Stücks
    await page.locator('#pknoepfe [data-p]').first().click(); // Weiter zur Frage
    await pultWeiter(page);
    await expect(page.locator(`[data-p="${anders}"]`)).toBeVisible();
    expect((await gespeichert(page)).blaetter).not.toContain(d.blatt);
  });

  test('richtige Antwort: Lob, Wissen notiert, das Blatt liegt sichtbar auf dem Pult, das Ziel ist erreicht', async ({ page }) => {
    const fehler = ohneFehler(page);
    const d = await amPult(page, { ['kennt:' + 'walzer']: true });
    await page.evaluate(m => { W.z.flaggen['kennt:' + m] = true; }, d.q.benennen);
    await oeffnen(page, d);
    await pultWeiter(page); await page.locator('[data-p="weiter"]').click(); await pultWeiter(page); await page.locator('#pknoepfe [data-p]').first().click(); await pultWeiter(page);
    await page.locator(`[data-p="${d.q.benennen}"]`).click();
    expect(await pultText(page)).toBe(zeileText(d.nach[0]));
    await pultWeiter(page);
    await expect(pult(page)).toHaveCount(0);
    await expect(notiz(page)).toContainText(await page.evaluate(w => KATALOG.wissen[w].text, d.q.wissen));
    await expect(page.locator(`#spl .aufpult[data-blatt="${d.blatt}"]`)).toHaveCount(1); // seit K24 am Pult-Ort, auch wenn dort jetzt das nächste Pult steht
    await expect.poll(() => page.evaluate(() => W.busy)).toBe(false);
    const s = await gespeichert(page);
    expect(s.blaetter).toContain(d.blatt);
    expect(s.flaggen['gelernt:' + d.q.wissen]).toBe(true);
    // seit K24 endet Akt 1 erst nach dem letzten Blatt an der Tür zum Probensaal (akt_ende), nicht mit dem ersten Blatt
    expect(await page.evaluate(() => ZIEL(W.z))).toBe(false);
    expect(fehler).toEqual([]);
  });

  test('Abbruch in jedem Schritt (Escape oder „Zurück zum Raum“): nichts geht verloren, das Spiel ist frei', async ({ page }) => {
    const d = await amPult(page, { 'kennt:marsch': true });
    // seit K23 legt der erste Tipp mit dem Blatt in der Hand es aufs Pult (abgelegt); danach darf kein Abbruch mehr etwas ändern
    await oeffnen(page, d); await page.keyboard.press('Escape'); await expect(pult(page)).toHaveCount(0);
    expect(await inTasche(page, d.mit)).toBe(false);
    const vorher = await page.evaluate(() => JSON.stringify({ f: W.z.flaggen, b: W.z.blaetter, e: W.z.erledigt, t: W.z.tasche }));
    const bis = async n => { await oeffnen(page, d); if (n >= 1) { await pultWeiter(page); await page.locator('[data-p="weiter"]').click(); } if (n >= 2) { await pultWeiter(page); await page.locator('#pknoepfe [data-p]').first().click(); await pultWeiter(page); } };
    for (const n of [0, 1, 2]) for (const wie of ['escape', 'zurueck']) {
      await bis(n);
      if (wie === 'escape') await page.keyboard.press('Escape'); else await page.locator('#zurueck').click();
      await expect(pult(page), `${n} ${wie}`).toHaveCount(0);
      await expect(page.locator('.world')).not.toHaveClass(/raetsel/);
      expect(await page.evaluate(() => W.busy)).toBe(false);
      expect(await page.evaluate(() => JSON.stringify({ f: W.z.flaggen, b: W.z.blaetter, e: W.z.erledigt, t: W.z.tasche }))).toBe(vorher);
    }
  });

  test('Klänge: Summen und Klavier fordern ihre Fassung beim Server an; fehlt sie, kommt ohne Hänger der Ausschnitt', async ({ page }) => {
    const d = await amPult(page, {}, true);
    const m = d.mel[d.q.benennen];
    const geladen = [];
    page.on('response', r => { if (/\/audio\//.test(r.url())) geladen.push([decodeURI(new URL(r.url()).pathname).slice(1), r.status()]); });
    await oeffnen(page, d);
    await pultWeiter(page);
    await page.locator('[data-p="summen"]').click();
    await quellenEnden(page, m.klang.summen);
    await page.locator('[data-p="weiter"]').click(); await pultWeiter(page);
    await quellenEnden(page, m.klang.klavier);
    await expect.poll(() => geladen.filter(([p, st]) => (p === m.klang.summen || p === m.klang.klavier) && st < 300).map(([p]) => p).sort()).toEqual([m.klang.klavier, m.klang.summen].sort());
    // jetzt fehlen die beiden Fassungen: der Ausschnitt
    await fehltDatei(page, m.klang.summen); await fehltDatei(page, m.klang.klavier);
    await page.locator('#zurueck').click();
    await oeffnen(page, d); await pultWeiter(page);
    await page.locator('[data-p="summen"]').click();
    await quellenEnden(page, 'audio/' + m.ausschnitt + '.mp3');
    await page.locator('[data-p="weiter"]').click(); await pultWeiter(page);
    await quellenEnden(page, 'audio/' + m.ausschnitt + '.mp3');
  });

  test('Ton aus: kein Klang, ein dezenter Hinweis auf den Ton-Knopf, das Notenbild bleibt', async ({ page }) => {
    const d = await amPult(page);
    const vorher = await page.evaluate(() => mu.src);
    await oeffnen(page, d);
    await expect(pult(page).locator('.pton')).toBeVisible();
    await pultWeiter(page);
    await page.locator('[data-p="summen"]').click();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => mu.src)).toBe(vorher);
    await expect(pult(page)).not.toHaveClass(/klingt/);
  });

  test('Nachhören: während der Frage öffnet das Notizbuch, dort kann das Kind die gehörten Melodien summen', async ({ page }) => {
    const d = await amPult(page, { 'kennt:marsch': true, 'gehoert:marsch': true });
    expect(d.q.nachhoeren).toBe(true);
    await oeffnen(page, d);
    await pultWeiter(page); await page.locator('[data-p="weiter"]').click(); await pultWeiter(page); await page.locator('#pknoepfe [data-p]').first().click(); await pultWeiter(page);
    await page.locator('#nbbtn').click();
    await expect(page.locator('.ov2.notizbuch')).toBeVisible();
    await expect(page.locator(`.ov2.notizbuch [data-clip="${S('marsch')}"]`)).toHaveCount(1);
  });

  test('Klavier: vor der Lösung verweist es aufs Pult (ohne Klang), nach der Lösung spielt es die Melodie noch einmal', async ({ page }) => {
    const d = await amPult(page, {}, true);
    const k = await page.evaluate(() => RAEUME.arbeitszimmer.orte.find(o => o.id === 'klavier'));
    const spielt = k.reaktionen.find(r => r.spielt);
    const vorher = await page.evaluate(() => mu.src);
    await ort(page, 'klavier').click();
    await spricht(page);
    expect(await page.evaluate(() => mu.src)).toBe(vorher);
    await page.evaluate(w => { for (const f of w) W.z.flaggen[f] = true; }, spielt.wenn);
    await ort(page, 'klavier').click();
    await spricht(page);
    await quellenEnden(page, d.mel[spielt.spielt].klang.klavier);
  });

  for (const [b, h] of [[1100, 700], [750, 342], [390, 664], [320, 568], [667, 375]]) {
    test(`Darstellung ${b}×${h}: in jedem Schritt alles im Bild, Knöpfe mindestens 44 px, das Notenbild lesbar`, async ({ page }) => {
      await page.setViewportSize({ width: b, height: h });
      const d = await amPult(page, { 'kennt:marsch': true, 'gehoert:marsch': true });
      if (await page.locator('#anyway').isVisible()) await page.click('#anyway');
      await oeffnen(page, d);
      const pruefe = async wann => {
        const m = await page.evaluate(() => {
          const r = e => e.getBoundingClientRect(), p = document.querySelector('#p');
          return { doc: document.documentElement.scrollHeight - document.documentElement.clientHeight, p: r(p),
            k: [...document.querySelectorAll('#p button')].filter(x => x.offsetParent).map(x => ({ t: x.textContent.slice(0, 20), ...JSON.parse(JSON.stringify(r(x))) })),
            bild: r(document.querySelector('.pblatt svg')) };
        });
        expect(m.doc, wann).toBeLessThanOrEqual(0);
        for (const k of m.k) { expect(k.height, `${wann}: ${k.t}`).toBeGreaterThanOrEqual(44); expect(k.right, `${wann}: ${k.t}`).toBeLessThanOrEqual(b + .5); }
        expect(m.bild.height, wann).toBeGreaterThanOrEqual(60);
        // alles erreichbar: im Feld sichtbar oder durch Rollen im Feld
        const unten = await page.evaluate(() => { const p = document.querySelector('#p'); p.scrollTop = p.scrollHeight; const l = [...p.querySelectorAll('button')].filter(x => x.offsetParent).pop(); return l ? l.getBoundingClientRect().bottom - p.getBoundingClientRect().bottom : 0; });
        expect(unten, wann).toBeLessThanOrEqual(1);
      };
      await pruefe('summen');
      await pultWeiter(page); await pruefe('summen-knoepfe');
      await page.locator('[data-p="weiter"]').click(); await pultWeiter(page); await pruefe('vorspielen');
      await page.locator('#pknoepfe [data-p]').first().click(); await pultWeiter(page); await pruefe('frage');
    });
  }
});

test.describe('Mitlaufende Noten (A19e)', () => {
  /* am Pult mit Ton; liefert Pultdaten und die Zeiten der Klangwerkstatt */
  async function amPultMitTon(page, mute = false) {
    await page.goto('/index.html');
    const d = await pultDaten(page);
    const f = { ...ANFANG, zehn_uhr: true, ...Object.fromEntries([...d.braucht, ...((d.leitet && d.leitet.wenn) || [])].map(x => [x, true])) };
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], d.raum);
    await page.evaluate(([w, m]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: m, welt: w })); }, [stand({ raum: d.raum, pos, tasche: ['karte', 'notenblatt'], flaggen: f }), mute]);
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await pultTippen(page, d); await pult(page).waitFor();
    await pultWeiter(page);
    return d;
  }
  const zeiten = page => page.evaluate(() => fetch('audio/stuecke/zeiten.json').then(r => r.json()));
  /* Zustand der Marke im Bild: leuchtende Note, Marke x, Notenpositionen, Klassen */
  const marke = (page, sel) => page.evaluate(s => {
    const svg = document.querySelector(s); if (!svg) return null;
    const n = [...svg.querySelectorAll('ellipse.n')], m = svg.querySelector('.marke');
    return { klingt: n.findIndex(e => e.classList.contains('klingt')), x: m ? +m.getAttribute('x1') : null, xs: n.map(e => +e.getAttribute('cx')), mit: svg.classList.contains('mitlesen'), weiter: svg.classList.contains('weiterhin') };
  }, sel);
  /* Der Testserver (python http.server) kann keine Bereiche liefern, also kein Springen in der Datei: Stattdessen wird die laufende Wiedergabe
     Bild für Bild beobachtet (currentTime, leuchtende Note, Marke) und gegen die Zeiten geprüft, mit Abstand zu den Grenzen (ein Bild Versatz) */
  const beobachte = (page, sel, sekunden) => page.evaluate(([s, sek]) => new Promise(res => {
    const out = [], t0 = performance.now();
    const f = () => { const svg = document.querySelector(s); if (svg) { const n = [...svg.querySelectorAll('ellipse.n')], m = svg.querySelector('.marke'); out.push({ t: mu.currentTime, paused: mu.paused, klingt: n.findIndex(e => e.classList.contains('klingt')), x: m ? +m.getAttribute('x1') : null, xs: n.map(e => +e.getAttribute('cx')), weiter: svg.classList.contains('weiterhin'), mit: svg.classList.contains('mitlesen') }); }
      if (performance.now() - t0 < sek * 1000) requestAnimationFrame(f); else res(out); };
    requestAnimationFrame(f);
  }), [sel, sekunden]);
  /* die Zeiten je Kopf des gezeigten Anfangs (seit K43 aus den Takten und den Taktzeiten, Takt.kopfZeiten) */
  const markenVon = async (page, d, e) => { const kat = KATALOG_NEU.melodien[d.q.benennen], n = await page.locator('#p .pult .pblatt svg.noten ellipse.n').count(); return TaktRein.kopfZeiten(e, { takt: kat.takt, noten: kat.noten, takte: kat.takte }).slice(0, n); };
  const RAND = 0.06; // Abstand zu den Notengrenzen (Bildwechsel)
  const sollBei = (mel, t) => { const j = mel.findIndex((x, k) => t >= x.t + RAND && t <= x.t + x.d - RAND); return j; };

  test('Pult, Summen: bei gestelltem currentTime leuchtet die Note laut zeiten.json, die Marke steht bei ihr; vor und nach der Melodie ruhig', async ({ page }) => {
    const fehler = ohneFehler(page);
    const d = await amPultMitTon(page);
    const Z = await zeiten(page), mel = d.mel[d.q.benennen];
    await page.locator('[data-p="summen"]').click();
    await expect.poll(() => page.evaluate(() => decodeURI(mu.src))).toContain(mel.klang.summen);
    await page.waitForFunction(() => mu.readyState >= 1 && !mu.paused);
    const e = Z.dateien[mel.klang.summen.replace('audio/stuecke/', '')];
    const sel = '#p .pult .pblatt svg.noten';
    /* seit K43: die Zeiten je Kopf kommen aus den Takten der Partitur und den Taktzeiten der Aufnahme (Takt.kopfZeiten), nicht aus melodie[i]; im Bild steht der Anfang (anfang Takte) */
    const nBild = await page.locator(sel + ' ellipse.n').count(), kat = KATALOG_NEU.melodien[d.q.benennen];
    expect(nBild).toBe(anfangVon(kat).toene);
    const marken = TaktRein.kopfZeiten(e, { takt: kat.takt, noten: kat.noten, takte: kat.takte }).slice(0, nBild);
    expect(marken.length).toBe(nBild);
    const proben = await beobachte(page, sel, marken.at(-1).t + marken.at(-1).d + 1);
    const gesehen = new Set();
    for (const p of proben) {
      if (p.paused) continue;
      const j = sollBei(marken, p.t);
      if (j >= 0) { expect(p.klingt, `bei ${p.t.toFixed(3)} s`).toBe(j); expect(p.mit).toBe(true); expect(p.x).toBeGreaterThanOrEqual(p.xs[j] - 0.01); if (j < p.xs.length - 1) expect(p.x).toBeLessThanOrEqual(p.xs[j + 1]); gesehen.add(j); }
      if (p.t < marken[0].t - RAND) { expect(p.klingt).toBe(-1); expect(p.x).toBeLessThan(p.xs[0]); }
      if (p.t > marken.at(-1).t + marken.at(-1).d + RAND) { expect(p.klingt).toBe(-1); expect(p.weiter).toBe(true); expect(p.x).toBeGreaterThan(p.xs.at(-1)); gesehen.add('nach'); }
    }
    expect(gesehen.size, 'jede Note und das Ende gesehen').toBe(marken.length + 1);
    let m;
    // Pause setzt zurück
    await page.evaluate(() => mu.pause());
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    m = await marke(page, sel);
    expect(m.mit).toBe(false); expect(m.klingt).toBe(-1);
    expect(fehler).toEqual([]);
  });

  test('Pult, Vorspielen: in der Einleitung (vor der ersten Note) steht die Marke am Anfang, keine Note leuchtet', async ({ page }) => {
    const d = await amPultMitTon(page);
    const Z = await zeiten(page), mel = d.mel[d.q.benennen], e = Z.dateien[mel.klang.klavier.replace('audio/stuecke/', '')];
    await page.locator('[data-p="weiter"]').click(); await pultWeiter(page);
    await expect.poll(() => page.evaluate(() => decodeURI(mu.src))).toContain(mel.klang.klavier);
    await page.waitForFunction(() => mu.readyState >= 1 && !mu.paused);
    if (e.melodie[0].t < 0.5) test.skip(true, 'diese Fassung hat keine Einleitung');
    const proben = (await beobachte(page, '#p .pult .pblatt svg.noten', Math.min(2, e.melodie[0].t - 0.3))).filter(p => !p.paused && p.t > 0.1);
    expect(proben.length).toBeGreaterThan(5);
    for (const p of proben) { expect(p.mit).toBe(true); expect(p.klingt).toBe(-1); expect(p.x).toBeLessThan(p.xs[0]); }
  });

  for (const [art, aendern] of [['mehr', m => [...m, ...m.map((x, j) => ({ ...x, i: m.length + j, t: x.t + 40 }))]], ['weniger', m => m.slice(0, 3)]]) {
    test(`zeiten.json mit ${art} Noten als das Bild: Zuordnung über den Index, nie eine Note außerhalb des Bilds, nach der letzten bekannten Note ruhig`, async ({ page }) => {
      const fehler = ohneFehler(page);
      const echt = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../audio/stuecke/zeiten.json'), 'utf8'));
      for (const k of Object.keys(echt.dateien)) { echt.dateien[k].melodie = aendern(echt.dateien[k].melodie); delete echt.dateien[k].takte; }   // ohne Taktzeiten gelten die Zeitmarken je Note (Rückfall der alten Form)
      await page.route(/zeiten\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(echt) }));
      const d = await amPultMitTon(page);
      const mel = d.mel[d.q.benennen], e = echt.dateien[mel.klang.summen.replace('audio/stuecke/', '')];
      await page.locator('[data-p="summen"]').click();
      await page.waitForFunction(() => mu.readyState >= 1 && !mu.paused);
      const bekannt = Math.min(e.melodie.length, await page.locator('#p .pult .pblatt svg.noten ellipse.n').count()), letzte = e.melodie[bekannt - 1];
      const proben = await beobachte(page, '#p .pult .pblatt svg.noten', letzte.t + letzte.d + 0.8);
      let nach = 0;
      for (const p of proben) {
        if (p.paused) continue;
        expect(p.klingt, `bei ${p.t}`).toBeLessThan(bekannt);
        const j = sollBei(e.melodie.slice(0, bekannt), p.t);
        if (j >= 0) expect(p.klingt).toBe(j);
        if (p.t > letzte.t + letzte.d + RAND) { expect(p.klingt).toBe(-1); expect(p.weiter).toBe(true); nach++; }
      }
      expect(nach).toBeGreaterThan(0);
      expect(fehler).toEqual([]);
    });
  }

  test('die Marke hängt an currentTime, nicht an einer eigenen Uhr (doppelt so schnell abgespielt)', async ({ page }) => {
    const d = await amPultMitTon(page);
    const Z = await zeiten(page), mel = d.mel[d.q.benennen], e = Z.dateien[mel.klang.summen.replace('audio/stuecke/', '')], marken = await markenVon(page, d, e);
    await page.locator('[data-p="summen"]').click();
    await page.waitForFunction(() => mu.readyState >= 1 && !mu.paused);
    await page.evaluate(() => { mu.playbackRate = 2; });
    const proben = await beobachte(page, '#p .pult .pblatt svg.noten', (marken.at(-1).t + marken.at(-1).d) / 2 + 0.5);
    let geprueft = 0;
    for (const p of proben) { if (p.paused) continue; const j = sollBei(marken, p.t); if (j >= 0) { expect(p.klingt, `bei ${p.t}`).toBe(j); geprueft++; } }
    expect(geprueft).toBeGreaterThan(3);
  });

  test('fehlt zeiten.json, läuft keine Marke und nichts bricht', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.route(/zeiten\.json/, r => r.fulfill({ status: 404, body: '' }));
    await amPultMitTon(page);
    await page.locator('[data-p="summen"]').click();
    await page.waitForFunction(() => !mu.paused);
    await page.waitForTimeout(400);
    const m = await marke(page, '#p .pult .pblatt svg.noten');
    expect(m.mit).toBe(false); expect(m.klingt).toBe(-1);
    expect(fehler).toEqual([]);
  });

  test('Ton aus: die Marke läuft stumm mit (ohne Klang), damit die Form sichtbar bleibt', async ({ page }) => {
    await amPultMitTon(page, true);
    const vorher = await page.evaluate(() => mu.src);
    await page.locator('[data-p="summen"]').click();
    await expect.poll(async () => (await marke(page, '#p .pult .pblatt svg.noten')).klingt, { timeout: 5000 }).toBeGreaterThanOrEqual(0);
    expect(await page.evaluate(() => mu.src)).toBe(vorher);
  });

  test('reduzierte Bewegung: die Marke springt von Note zu Note (steht genau auf der klingenden Note)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const d = await amPultMitTon(page);
    const Z = await zeiten(page), mel = d.mel[d.q.benennen], e = Z.dateien[mel.klang.summen.replace('audio/stuecke/', '')], marken = await markenVon(page, d, e);
    await page.locator('[data-p="summen"]').click();
    await page.waitForFunction(() => mu.readyState >= 1 && !mu.paused);
    const proben = await beobachte(page, '#p .pult .pblatt svg.noten', marken.at(-1).t + 0.3);
    const mitten = proben.filter(p => !p.paused && sollBei(marken, p.t) >= 0);
    expect(mitten.length).toBeGreaterThan(3);
    for (const p of mitten) expect(p.x).toBeCloseTo(p.xs[sollBei(marken, p.t)], 2);
  });

  test('Notizbuch „Ich summe es“, Ansicht „Summen“ und Hören-Ort mit Notenzeile: die Marke läuft im passenden Notenbild', async ({ page }) => {
    const fehler = ohneFehler(page);
    // Notizbuch
    await page.goto('/index.html');
    await mitStand(page, stand({ raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, 'gehoert:marsch': true, 'notiert:marsch': true } }));
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await page.locator('#nbbtn').click();
    await page.locator(`.ov2.notizbuch [data-clip="${S('marsch')}"]`).click();
    await expect.poll(async () => (await marke(page, '.ov2.notizbuch .mel svg.noten')).mit, { timeout: 5000 }).toBe(true);
    await page.keyboard.press('Escape'); // hält den Klang an (Stopp)
    await expect(page.locator('.ov2.notizbuch .mel svg.noten.mitlesen')).toHaveCount(0); // die Marke bleibt nicht stehen
    await page.keyboard.press('Escape'); // schließt das Notizbuch
    // Hören-Ort, schon notiert: kleine Notenzeile mit Marke
    await klickSchutzVorbei(page);
    await ort(page, 'drehorgel').click();
    await expect(page.locator('#notenzeile svg.noten')).toHaveCount(1);
    await expect.poll(async () => (await marke(page, '#notenzeile svg.noten')).mit, { timeout: 8000 }).toBe(true);
    expect(fehler).toEqual([]);
  });

  test('Hören-Ort beim ersten Mal: keine Notenzeile (das Kind kennt die Noten noch nicht)', async ({ page }) => {
    await mitStand(page, stand({ raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await ort(page, 'drehorgel').click();
    await talk(page).waitFor();
    await expect(page.locator('#notenzeile')).toHaveCount(0);
  });
});
