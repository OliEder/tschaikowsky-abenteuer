/* Figuren: Pip, Sprecher, Blickrichtung, Abstand, Fortschritt */
const { test, expect } = require('@playwright/test');
const { ANFANG, R, anfangsszeneDurchspielen, blase, fehltDatei, ganzNeu, gespeichert, karte, klickSchutzVorbei, leereStelle, legeZusammen, marktStand, mitStand, neuesSpiel, notiz, ohneFehler, ort, pultDaten, pultTippen, sagt, spricht, stand, talk, text, titel } = require('./hilfen/basis');

/* ---------- Pips Hilfe mit Aufwand, Tipps im Notizbuch, versteckte Nussknacker (A13c, A12) ---------- */
test.describe('Pip, Notizbuch und versteckte Nussknacker (A13c)', () => {
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
  }
  const sagtText = page => sagt(page).evaluate(e => e.lastChild.textContent);
  const nuss = page => page.locator('#spl .sp.versteck');
  const nbk = page => page.locator('#nbbtn');
  const nbInhalt = page => page.locator('.ov2.notizbuch [role="tabpanel"]');

  test('Pip: erste Stufe sofort; ohne neue Handlung nur ein Stupser (die Stufe bleibt); nach einer neuen Handlung die nächste Stufe; alles gespeichert', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, marktStand());
    const d = await page.evaluate(() => { const o = RAEUME.markt.orte.find(x => x.hinweise && WELT.sichtbar(W.z, x)); return { id: o.id, h: o.hinweise.map(t => t.slice(t.indexOf('|') + 1)), warte: PIP_WARTE.map(t => t.slice(t.indexOf('|') + 1)) }; });
    await page.locator('#pip').click();
    await talk(page).waitFor();
    expect(await sagtText(page)).toBe(d.h[0]);
    await spricht(page);
    let s = await gespeichert(page);
    expect(s.stufe['h:markt.' + d.id]).toBe(1);
    // ohne neue Handlung: ein Satz aus PIP_WARTE, nie zweimal derselbe, die Stufe bleibt
    let vorher = null;
    for (let i = 0; i < 3; i++) {
      await page.locator('#pip').click();
      await talk(page).waitFor();
      const t = await sagtText(page);
      expect(d.warte).toContain(t);
      expect(t).not.toBe(vorher);
      vorher = t;
      await spricht(page);
      s = await gespeichert(page);
      expect(s.stufe['h:markt.' + d.id]).toBe(1);
      expect(Number.isInteger(s.zaehler.zuletzt.warte)).toBe(true);
    }
    // eine neue Handlung (ein noch nie angetippter Ort), dann steigt die Hilfe
    const f0 = s.zaehler.fortschritt || 0;
    await ort(page, 'hebel').click();
    await spricht(page);
    expect((await gespeichert(page)).zaehler.fortschritt).toBeGreaterThan(f0);
    await page.locator('#pip').click();
    await talk(page).waitFor();
    expect(await sagtText(page)).toBe(d.h[1]);
    await spricht(page);
    expect((await gespeichert(page)).stufe['h:markt.' + d.id]).toBe(2);
    expect(fehler).toEqual([]);
  });

  test('der Fortschritt wird bei jeder Handlung gespeichert: Ort, Wissen, Raumwechsel, Gespräch, Kombination, Reise', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ tasche: ['karte', 'blatt_a', 'blatt_b'] }));
    const fs = async () => ((await gespeichert(page)).zaehler || {}).fortschritt || 0;
    let f = await fs();
    const steigt = async was => { await expect.poll(fs, was).toBeGreaterThan(f); f = await fs(); };
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    await steigt('Ort angetippt');
    await spricht(page);
    await steigt('Wissen gelesen');
    await legeZusammen(page, await page.evaluate(() => KOMBI.find(k => k.stuecke).id));
    await spricht(page);
    await steigt('Zusammensetzen');
    await ort(page, 'strasse').click();
    await expect(titel(page)).toContainText(R.foyer.titel);
    await steigt('Raumwechsel');
    const tuer = await page.evaluate(() => RAEUME.foyer.orte.find(o => o.art === 'ausgang' && o.ziel[0] === 'theater_aussen').id);
    await ort(page, tuer).click();
    await expect(titel(page)).toContainText(R.theater_aussen.titel);
    await ort(page, 'strasse').click();
    await karte(page).locator('button[data-st="markt"]').click();
    await expect(titel(page)).toContainText(R.markt.titel);
    await steigt('Reise');
    await page.evaluate(() => { if (!FIG.D) { FIG.D = ['drehorgel', 'l']; WHO.D = ['🎶', 'Drehorgelspieler']; } });
    await ort(page, 'spieler').click();
    await talk(page).waitFor();
    await steigt('Gespräch begonnen');
    expect(fehler).toEqual([]);
  });

  test('Notizbuch „Gelernt“: Tipps und Zusatzwissen sind gekennzeichnet, oben Nussknacker n von N und die gefundenen Instrumente', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ flaggen: { 'gelernt:tipp_fragen': true, 'gelernt:zar': true, 'gelernt:jahr1892': true, 'nuss:foyer': true, 'nuss:markt': true, 'instrument:triangel': true } }));
    const gesamt = await page.evaluate(() => WELT.nussknacker(W.z, RAEUME).gesamt);
    expect(gesamt).toBeGreaterThanOrEqual(7);
    await nbk(page).click();
    await page.locator('.ov2.notizbuch [data-t="gelernt"]').click();
    await expect(nbInhalt(page).locator('.nzahl')).toHaveText(`Nussknacker 2 von ${gesamt}`);
    const tipp = nbInhalt(page).locator('li').filter({ hasText: 'Menschen wissen oft mehr' });
    await expect(tipp.getByRole('img', { name: 'Tipp' })).toHaveCount(1);
    await expect(nbInhalt(page).locator('li').filter({ hasText: 'Zaren' }).getByRole('img', { name: 'Zusatz' })).toHaveCount(1);
    await expect(nbInhalt(page).locator('li').filter({ hasText: '1892' }).locator('.marke')).toHaveCount(0);
    // die Instrumente haben ihre eigene Seite (A19)
    await page.locator('.ov2.notizbuch [data-t="instrumente"]').click();
    await expect(nbInhalt(page).locator('.ins').filter({ hasText: 'Triangel' }).locator('img')).toHaveAttribute('src', 'img/instrumente/triangel.webp');
    expect(fehler).toEqual([]);
  });

  test('Notizbuch ohne Fund: „Nussknacker 0 von N“, keine Instrumente', async ({ page }) => {
    await starte(page, stand());
    await nbk(page).click();
    await page.locator('.ov2.notizbuch [data-t="gelernt"]').click();
    await expect(nbInhalt(page).locator('.nzahl')).toContainText('Nussknacker 0 von');
    await page.locator('.ov2.notizbuch [data-t="instrumente"]').click();
    await expect(nbInhalt(page).locator('.ins')).toHaveCount(0);
  });

  test('versteckter Nussknacker (Wissen): kleine Figur ohne Ring und Etikett, Fund mit Zähler und Notiz, danach mit Häkchen; das zweite Antippen belohnt nicht noch einmal', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand());
    const o = await page.evaluate(() => RAEUME.buero.orte.find(x => x.art === 'versteck'));
    const gesamt = await page.evaluate(() => WELT.nussknacker(W.z, RAEUME).gesamt);
    await expect(nuss(page)).toHaveCount(1);
    await expect(nuss(page)).toHaveAccessibleName('Versteckter Nussknacker');
    await expect(nuss(page)).toHaveAttribute('role', 'button');
    await expect(nuss(page).locator('image')).toHaveAttribute('href', 'img/fig/nuss.webp');
    expect(await nuss(page).locator('image').getAttribute('height')).toBe('5');
    await expect(nuss(page).locator('.schatten')).toHaveCount(1);
    await expect(nuss(page).locator('.cap, .halo, .em, .nck')).toHaveCount(0);
    await page.locator('#tipps').click(); // auch mit „Tippstellen zeigen“ bleibt er versteckt
    await expect(nuss(page).locator('.cap, .halo, .em')).toHaveCount(0);
    await page.locator('#tipps').click();
    await nuss(page).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(o.lines[0]));
    await spricht(page);
    await expect(notiz(page)).toContainText(`Nussknacker gefunden: 1 von ${gesamt}`);
    await expect(notiz(page)).toContainText(await page.evaluate(w => KATALOG.wissen[w].text, o.lohn.id));
    let s = await gespeichert(page);
    expect(s.flaggen['nuss:buero']).toBe(true);
    expect(s.flaggen['gelernt:' + o.lohn.id]).toBe(true);
    await expect(notiz(page)).toHaveCount(0, { timeout: 7000 });
    await expect(nuss(page), 'nach dem Fund ist er am Fundort fort (B15); gesammelt zeigt ihn das Aufgabenbuch').toHaveCount(0);
    s = await gespeichert(page);
    expect(Object.keys(s.flaggen).filter(f => f.startsWith('nuss:'))).toEqual(['nuss:buero']);
    await nbk(page).click();
    await page.locator('.ov2.notizbuch [data-t="gelernt"]').click();
    await expect(nbInhalt(page).locator('.nzahl')).toHaveText(`Nussknacker 1 von ${gesamt}`);
    await expect(nbInhalt(page).locator('li').filter({ hasText: await page.evaluate(w => KATALOG.wissen[w].text.slice(0, 20), o.lohn.id) }).getByRole('img', { name: 'Zusatz' })).toHaveCount(1);
    expect(fehler).toEqual([]);
  });

  test('versteckter Nussknacker (Instrument): „Neues Instrument“ mit Bild, im Notizbuch unter den Instrumenten', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ raum: 'buchladen_aussen', pos: [101, 92] }));
    const o = await page.evaluate(() => RAEUME.buchladen_aussen.orte.find(x => x.art === 'versteck'));
    const i = await page.evaluate(id => KATALOG.instrumente[id], o.lohn.id);
    await nuss(page).click();
    await spricht(page);
    await expect(notiz(page)).toContainText('Nussknacker gefunden: 1 von');
    await expect(notiz(page)).toContainText('Neues Instrument: ' + i.name);
    await expect(notiz(page).locator('img')).toHaveAttribute('src', i.bild);
    await expect(notiz(page).locator('img')).toHaveAttribute('alt', '');
    expect((await gespeichert(page)).flaggen['instrument:' + o.lohn.id]).toBe(true);
    // das Instrument steckt in der Tasche (K33c, zeigt:'tasche'): der Taschen-Knopf leuchtet; im Notizbuch steht es auf der Seite Instrumente
    await expect(page.locator('#tasche')).toHaveClass(/leuchtet/);
    await nbk(page).click();
    await page.locator('.ov2.notizbuch [data-t="instrumente"]').click();
    await expect(page.locator('.ov2.notizbuch [data-t="instrumente"]')).toHaveAttribute('aria-selected', 'true');
    await expect(nbInhalt(page).locator('.ins').filter({ hasText: i.name })).toHaveCount(1);
    // dort spielt das Instrument seinen Klang
    await nbInhalt(page).locator('.ins').filter({ hasText: i.name }).locator('[data-clip]').click();
    expect(await page.evaluate(() => decodeURI(mu.src))).toContain(await page.evaluate(id => WELT.notizbuch(W.z, KATALOG, RAEUME).instrumente.find(x => x.id === id || x.name).klang, o.lohn.id));
    expect(fehler).toEqual([]);
  });

  test('Abbruch beim Lesen: der Fund zählt, das Wissen kommt beim nächsten Antippen als Notiz nach, ohne zweiten Fund', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand());
    const o = await page.evaluate(() => RAEUME.buero.orte.find(x => x.art === 'versteck'));
    await nuss(page).click();
    await talk(page).waitFor();
    await page.evaluate(() => draw());
    let s = await gespeichert(page);
    expect(s.flaggen['nuss:buero']).toBe(true);
    expect(s.flaggen['gelernt:' + o.lohn.id]).toBeUndefined();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await nuss(page).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(o.lines[0]));
    await spricht(page);
    await expect(notiz(page)).toContainText('Notiert');
    await expect(notiz(page)).not.toContainText('gefunden');
    expect((await gespeichert(page)).flaggen['gelernt:' + o.lohn.id]).toBe(true);
    expect(fehler).toEqual([]);
  });

  test('Tastatur und Querformat (B8): Tab verrät das Versteck nicht; wer darauf steht, findet es mit E; Tippfläche mindestens 44 px', async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await starte(page, stand());
    const r = await nuss(page).locator('.treffer').boundingBox();
    expect(r.width).toBeGreaterThanOrEqual(44);
    expect(r.height).toBeGreaterThanOrEqual(44);
    let da = false;
    for (let i = 0; i < 30 && !da; i++) { await page.keyboard.press('Tab'); da = await page.evaluate(() => !!document.activeElement.closest('#spl .versteck')); }
    expect(da).toBe(false);
    await page.evaluate(() => { const o = RAEUME[W.z.raum].orte.find(o => o.art === 'versteck'); W.z.pos = [o.x, W.z.pos[1]]; document.activeElement && document.activeElement.blur(); });
    await page.keyboard.press('e');
    await talk(page).waitFor();
    await spricht(page);
    await expect(notiz(page)).toContainText('Nussknacker gefunden');
    const m = await page.evaluate(() => ({ doc: document.documentElement.scrollHeight - document.documentElement.clientHeight, n: document.querySelector('.welt .notiz').getBoundingClientRect() }));
    expect(m.doc).toBeLessThanOrEqual(0);
    expect(m.n.bottom).toBeLessThanOrEqual(320);
  });

  test('im Startraum ist der Nussknacker erst nach der Anfangsszene da', async ({ page }) => {
    await ganzNeu(page);
    await expect(nuss(page)).toHaveCount(0);
    await anfangsszeneDurchspielen(page);
    const daten = await page.evaluate(() => RAEUME[START.raum].orte.some(o => o.art === 'versteck'));
    await expect(nuss(page)).toHaveCount(daten ? 1 : 0);
  });
});

test.describe('Wer spricht, wo das Kind hält (A18)', () => {
  /* Was das Bild über den Sprecher sagt: Bild im Feld, welche Raumfigur bzw. ob Pip leuchtet, ob eine große Figur steht; dazu das Soll aus den Daten
     (eine sichtbare Raumfigur mit demselben Bild, sonst Pip, sonst niemand, etwa die Erzählerin) */
  const sprecherLage = page => page.evaluate(() => {
    const av = document.querySelector('#p .bub .av, #p .wer .av'), m = av && /img\/fig\/([^/.]+)\.webp/.exec(av.getAttribute('src'));
    const bild = m ? m[1] : null, c = document.querySelector('#cast');
    const raumfigur = bild ? [...document.querySelectorAll('#spl .sp.fig:not(.fort)')].find(g => g.querySelector('image').getAttribute('href') === `img/fig/${bild}.webp`) : null;
    return {
      bild, cast: getComputedStyle(c).display !== 'none' && c.getBoundingClientRect().width > 0 && !!c.querySelector('img'),
      leuchtet: [...document.querySelectorAll('#spl .spricht')].map(e => e.dataset.id), pip: !!document.querySelector('#heldpip.spricht'),
      sollFigur: raumfigur ? raumfigur.dataset.id : null, sollPip: bild === FIG.P[0],
    };
  });
  const pruefeSprecher = (l, wo) => {
    expect(l.cast, `${wo}: keine große Figur`).toBe(false);
    expect(l.leuchtet, `${wo}: Raumfigur ${l.bild}`).toEqual(l.sollFigur ? [l.sollFigur] : []);
    expect(l.pip, `${wo}: Pip`).toBe(l.sollPip);
  };

  test('Anfangsszene: in jeder Zeile leuchtet genau der Sprecher (Raumfigur, Pip oder niemand), nie eine große Figur', async ({ page }) => {
    await ganzNeu(page);
    await expect(page.locator('#p .bub, #p .antw')).not.toHaveCount(0);
    const gesehen = new Set();
    /* Schritt für Schritt bis zum Ende der Szene (das Spiel ist frei); zwischen zwei Knoten läuft die Figur, dann ist das Feld kurz leer */
    const naechster = () => page.waitForFunction(() => document.querySelector('#nx, #p .antw .opt') || (!W.busy && !document.querySelector('#p .bub')));
    for (let n = 0; n < 80; n++) {
      await naechster();
      if (!(await page.locator('#nx, #p .antw .opt').count())) break;
      const l = await sprecherLage(page);
      if (l.bild) { pruefeSprecher(l, `Schritt ${n}`); gesehen.add(l.sollFigur ? 'figur' : l.sollPip ? 'pip' : 'ohne'); }
      if (await page.locator('#p .antw .opt').count()) await page.locator('#p .antw .opt').first().click();
      else await page.locator('#nx').click();
    }
    expect(await page.evaluate(() => W.busy), 'Szene zu Ende').toBe(false);
    // die Szene enthält eine sprechende Raumfigur und einen Sprecher ohne Figur (etwa die Erzählerin)
    expect([...gesehen]).toEqual(expect.arrayContaining(['figur', 'ohne']));
  });

  test('Pip spricht: Pip neben dem Kind leuchtet, sonst niemand; nach dem Satz leuchtet niemand', async ({ page }) => {
    await neuesSpiel(page);
    await klickSchutzVorbei(page);
    await page.locator('#pip').click();
    await expect(page.locator('#heldpip.spricht')).toHaveCount(1);
    pruefeSprecher(await sprecherLage(page), 'Pip');
    while (await page.locator('#nx').count()) { await page.locator('#nx').click(); await page.waitForTimeout(40); }
    await expect(page.locator('#spl .spricht, #heldpip.spricht')).toHaveCount(0);
  });

  test('das Kind hält neben der Figur (Abstand mal Maßstab, auf der Seite, von der es kommt), schaut zu ihr; Pip steht auf der anderen Seite', async ({ page }) => {
    const fehler = []; page.on('pageerror', e => fehler.push(e.message));
    await page.goto('/index.html');
    // alle Gesprächsfiguren der Räume, je von beiden Enden der Laufbahn
    const faelle = await page.evaluate(() => Object.entries(RAEUME).flatMap(([raum, r]) => r.orte.filter(o => o.figur && o.art === 'gespraech' && !o.gefuehrt && !o.zeige).flatMap(o => {
      const xs = r.weg.map(p => p[0]), links = r.weg[xs.indexOf(Math.min(...xs))], rechts = r.weg[xs.indexOf(Math.max(...xs))];
      return [links, rechts].map(pos => ({ raum, id: o.id, pos }));
    })));
    expect(faelle.length).toBeGreaterThanOrEqual(4);
    for (const f of faelle) {
      await page.evaluate(([w]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, [stand({ raum: f.raum, pos: f.pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } })]);
      await page.reload();
      await page.locator('#weltgo').click();
      await page.locator('#sc').waitFor();
      await klickSchutzVorbei(page);
      await ort(page, f.id).locator('.treffer').click();
      await expect(page.locator('#p .bub, #p .antw')).not.toHaveCount(0);
      const m = await page.evaluate(i => {
        const o = WELT.ort(RAEUME, W.z.raum, i), mass = massstab(RAEUME[W.z.raum].massstab || 1);
        const mitte = e => { const b = e.getBoundingClientRect(); return b.left + b.width / 2; };
        const kind = mitte(document.querySelector('#heldk image:not(#heldpip)')), pip = mitte(document.querySelector('#heldpip'));
        const sc = document.querySelector('#sc').getBoundingClientRect(), figurPx = sc.left + (o.x / 160) * sc.width; // nur die Seite zählt
        return { x: W.z.pos[0], fx: o.x, soll: abstandZu(o), gespiegelt: document.querySelector('#heldk').getAttribute('transform') === 'scale(-1 1)', kind, pip, figurPx };
      }, f.id);
      const wo = `${f.raum}.${f.id} von x=${f.pos[0]}`;
      const seiteVon = Math.sign(f.pos[0] - m.fx), seite = Math.sign(m.x - m.fx);
      expect(Math.abs(Math.abs(m.x - m.fx) - m.soll), `${wo}: Abstand`).toBeLessThan(0.6);
      if (Math.abs(f.pos[0] - m.fx) > m.soll + 6) expect(seite, `${wo}: Seite, von der es kommt`).toBe(seiteVon || seite);
      expect(m.gespiegelt, `${wo}: schaut zur Figur`).toBe(m.fx < m.x);
      // am Rand der Laufbahn hat Pip keinen Platz hinter dem Kind (B7, Pip läuft hinterher, kommt mit A25)
      const rand = await page.evaluate(() => { const xs = RAEUME[W.z.raum].weg.map(p => p[0]); return Math.min(W.z.pos[0] - Math.min(...xs), Math.max(...xs) - W.z.pos[0]); });
      if (rand > 8) expect(Math.sign(m.pip - m.kind), `${wo}: Pip auf der anderen Seite`).toBe(Math.sign(m.kind - m.figurPx));
    }
    expect(fehler).toEqual([]);
  });

  test('Hören-Orte spielen ihre Fassung aus den Daten (Spieluhr und Musikdose die Spieluhr-Fassung) und fordern sie beim Server an; fehlt sie, der Ausschnitt', async ({ page }) => {
    const fehler = []; page.on('pageerror', e => fehler.push(e.message));
    await page.goto('/index.html');
    const orte = await page.evaluate(() => Object.entries(RAEUME).flatMap(([raum, r]) => r.orte.filter(o => o.art === 'hoeren' && o.melodie && !o.probe && !(o.akt >= 3) && !AKTE.slice(2).some(a => a.raeume.includes(raum))).map(o => ({ raum, id: o.id, pos: Object.values(r.eingaenge)[0], zeige: o.zeige || null,
      soll: KATALOG.melodien[o.melodie].klang[o.fassung || 'orchester'], fassung: o.fassung || 'orchester', rueckfall: 'audio/' + KATALOG.melodien[o.melodie].ausschnitt + '.mp3' }))));
    expect(orte.filter(o => o.fassung === 'spieluhr').length, 'Spieluhr und Musikdose').toBeGreaterThanOrEqual(2);
    for (const fehlt of [false, true]) for (const o of orte) {
      if (fehlt) await fehltDatei(page, o.soll);
      await page.evaluate(([w]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: false, welt: w })); }, [stand({ raum: o.raum, pos: o.pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } })]);
      await page.reload();
      await page.locator('#weltgo').click();
      await page.locator('#sc').waitFor();
      await klickSchutzVorbei(page);
      if (!(await ort(page, o.id).count())) { await page.evaluate(i => { const x = WELT.ort(RAEUME, W.z.raum, i); delete x.zeige; zeichneOrte(); }, o.id); } // nur für die Prüfung sichtbar machen
      const antwort = fehlt ? null : page.waitForResponse(r => decodeURI(new URL(r.url()).pathname) === '/' + o.soll);
      await ort(page, o.id).click();
      await expect.poll(() => page.evaluate(() => decodeURI(mu.src)), `${o.raum}.${o.id}`).toContain(fehlt ? o.rueckfall : o.soll);
      if (antwort) expect((await antwort).status(), `${o.soll} beim Server`).toBeLessThan(300);
      if (fehlt) await page.unrouteAll();
    }
    expect(fehler).toEqual([]);
  });

  test('Gespräch mit Tschaikowski: er leuchtet in den Sätzen und solange die Antworten stehen', async ({ page }) => {
    await mitStand(page, stand({ raum: 'arbeitszimmer', pos: [26, 92], tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } }));
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await klickSchutzVorbei(page);
    const tsch = await page.evaluate(() => RAEUME.arbeitszimmer.orte.find(o => o.figur && o.art === 'gespraech').id);
    await ort(page, tsch).locator('.treffer').click();
    await expect(page.locator('#p .bub, #p .antw')).not.toHaveCount(0);
    for (let n = 0; n < 30 && !(await page.locator('#p .antw').count()); n++) {
      pruefeSprecher(await sprecherLage(page), `Satz ${n}`);
      await page.locator('#nx').click(); await page.waitForTimeout(40);
    }
    const l = await sprecherLage(page);
    pruefeSprecher(l, 'Antworten');
    expect(l.leuchtet).toEqual([tsch]);
    await page.locator('#gend').click();
    await expect(page.locator('#spl .spricht')).toHaveCount(0);
  });

  test('Kleinigkeiten (Punkt 6): 👁 hat einen title, die Leerklick-Blase liegt nicht über „Notiert“, Tab bleibt bei den Antworten, Kennungen kommen escaped an', async ({ page }) => {
    const fehler = []; page.on('pageerror', e => fehler.push(e.message));
    await neuesSpiel(page);
    await klickSchutzVorbei(page);
    const auge = page.locator('#tipps');
    await expect(auge).toHaveAttribute('title', await auge.getAttribute('aria-label'));
    // „Notiert“ steht oben; ein Leerklick dicht darunter legt die Blase unter den Hinweis
    await page.evaluate(() => notiere('Probe'));
    const nz = await page.locator('#notizen .notiz').boundingBox();
    const p = await leereStelle(page);
    await page.mouse.click(p.x, nz.y + nz.height + 30);
    await expect(blase(page)).toBeVisible();
    const b = await blase(page).boundingBox();
    expect(b.y >= nz.y + nz.height || b.y + b.height <= nz.y, 'Blase über „Notiert“').toBe(true);
    // Fokusfalle in den Antworten
    await page.waitForTimeout(500);
    const wer = await page.evaluate(() => RAEUME[W.z.raum].orte.find(o => o.art === 'gespraech' && WELT.sichtbar(W.z, o)).id);
    await ort(page, wer).locator('.treffer').click();
    while (!(await page.locator('#p .antw').count())) { await page.locator('#nx').click(); await page.waitForTimeout(40); }
    const n = await page.locator('#p button').count();
    for (let i = 0; i < 2 * (n + 3); i++) { // erst vorwärts über das Ende hinaus, dann rückwärts über den Anfang hinaus
      await page.keyboard.press(i < n + 3 ? 'Tab' : 'Shift+Tab');
      expect(await page.evaluate(() => !!document.activeElement.closest('#p') || document.activeElement.id === 'nbbtn'), `Tab ${i}`).toBe(true);
    }
    await page.locator('#gend').click();
    // Kennungen mit Anführungszeichen zerbrechen kein Attribut
    await page.evaluate(() => {
      const o = RAEUME[W.z.raum].orte.find(x => x.art === 'ansehen'); o.id = 'a"b<c'; zeichneOrte();
      GEGENSTAENDE['g"h'] = { name: 'Probe', e: '🧪' }; W.z.tasche.push('g"h'); zeichneLeiste();
    });
    expect(await page.evaluate(() => [...document.querySelectorAll('#spl [data-id]')].some(e => e.dataset.id === 'a"b<c'))).toBe(true);
    await page.locator('#tasche').click();
    expect(await page.evaluate(() => [...document.querySelectorAll('.ov2.tasche [data-g]')].some(e => e.dataset.g === 'g"h'))).toBe(true);
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
  });
});

test.describe('Pip antippbar, Knöpfe leuchten (A19b)', () => {
  const pipFigur = page => page.locator('#piptipp');
  /* freies Spiel auf dem Markt an einer Stelle des Wegs, an der Pip frei liegt (kein Ort über ihm) */
  async function frei(page) {
    await mitStand(page, stand({ raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } }));
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    const ok = await page.evaluate(() => {
      const weg = RAEUME[W.z.raum].weg;
      for (let i = 0; i < weg.length - 1; i++) for (let t = 0; t <= 1; t += .1) {
        const x = weg[i][0] + (weg[i + 1][0] - weg[i][0]) * t, y = weg[i][1] + (weg[i + 1][1] - weg[i][1]) * t;
        W.z.pos = [x, y]; document.querySelector('#held').setAttribute('transform', heldTransform(x, y)); pipStellen(x, y, false);
        const b = document.querySelector('#piptipp .treffer').getBoundingClientRect(), e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        if (e && e.closest('#piptipp')) return true;
      }
      return false;
    });
    expect(ok, 'eine Stelle, an der Pip frei liegt').toBe(true);
    await klickSchutzVorbei(page);
  }
  const hinweisZaehlen = page => page.evaluate(() => { window.__hinweise = 0; const h = WELT.hinweis; WELT.hinweis = (...a) => { window.__hinweise++; return h(...a); }; });
  const hilfeStand = page => page.evaluate(() => { const w = JSON.parse(localStorage.getItem('nuss-v2')).welt; return JSON.stringify({ stufe: w.stufe, zaehler: w.zaehler }); });

  test('ein Tipp auf Pip gibt dieselbe Hilfe wie der Pip-Knopf (derselbe Weg, derselbe gespeicherte Stand)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.addInitScript(() => { Math.random = () => 0.3; });
    await frei(page);
    await page.locator('#pip').click();
    await talk(page).waitFor();
    const text1 = await sagt(page).textContent(), stand1 = await hilfeStand(page);
    await frei(page);
    await expect(pipFigur(page)).toBeVisible();
    await expect(pipFigur(page)).toHaveAttribute('aria-label', 'Pip um Hilfe bitten');
    await pipFigur(page).click();
    await talk(page).waitFor();
    expect(await sagt(page).textContent()).toBe(text1);
    expect(await hilfeStand(page)).toBe(stand1);
    // Pip leuchtet als Sprecher
    await expect(page.locator('#heldpip.spricht')).toHaveCount(1);
    expect(fehler).toEqual([]);
  });

  test('Pip ist per Tastatur erreichbar und mindestens 44 px groß; mit Enter hilft er', async ({ page }) => {
    await frei(page);
    const b = await pipFigur(page).locator('.treffer').boundingBox();
    expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44 - 0.5);
    await pipFigur(page).focus();
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    await expect(page.locator('#heldpip.spricht')).toHaveCount(1);
  });

  test('Pip liegt unter allen Orten und Flächen: an jedem Anker und in jeder Fläche trifft man den Ort, nicht Pip (alle Räume, beide Enden des Wegs)', async ({ page }) => {
    await mitStand(page, null);
    const faelle = await page.evaluate(() => Object.entries(RAEUME).flatMap(([raum, r]) => { const xs = r.weg.map(p => p[0]); return [r.weg[xs.indexOf(Math.min(...xs))], r.weg[xs.indexOf(Math.max(...xs))]].map(pos => ({ raum, pos })); }));
    for (const f of faelle) {
      await mitStand(page, stand({ raum: f.raum, pos: f.pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } }));
      await page.locator('#weltgo').click();
      await page.locator('#sc').waitFor();
      const r = await page.evaluate(() => [...document.querySelectorAll('#spl [data-id]:not(.fort)')].map(g => { const t = g.querySelector('.treffer').getBoundingClientRect(); const e = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2); return { id: g.dataset.id, trifft: e && e.closest('[data-id]') ? e.closest('[data-id]').dataset.id : e && e.closest('#piptipp') ? 'pip' : null }; }));
      // nie Pip; ein Anker hinter einer Figur darf die Figur treffen (Figuren stehen vor den Dingen; gemeldet an kern: ballettsaal.bank hinter Kolja)
      const figuren = await page.evaluate(() => RAEUME[W.z.raum].orte.filter(o => o.figur).map(o => o.id));
      for (const o of r) if (o.trifft !== null) { expect(o.trifft, `${f.raum}.${o.id}`).not.toBe('pip'); if (o.trifft !== o.id) expect(figuren, `${f.raum}.${o.id} verdeckt von ${o.trifft}`).toContain(o.trifft); }
      // auch die Flächen gehen vor: in der Mitte jedes Rechtecks nie Pip
      const fl = await page.evaluate(() => [...document.querySelectorAll('#flaechen .flaeche')].map(q => { const t = q.getBoundingClientRect(); const e = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2); return e && e.closest('#piptipp') ? q.dataset.fl : null; }));
      expect(fl.filter(Boolean), `${f.raum}: Pip über einer Fläche`).toEqual([]);
    }
  });

  test('im Gespräch, im Rätsel und während das Kind läuft tut ein Tipp auf Pip nichts', async ({ page }) => {
    await frei(page);
    await hinweisZaehlen(page);
    // im Gespräch
    const wer = await page.evaluate(() => RAEUME[W.z.raum].orte.find(o => o.art === 'gespraech' && WELT.sichtbar(W.z, o)).id);
    await ort(page, wer).locator('.treffer').click();
    await talk(page).waitFor();
    await pipFigur(page).dispatchEvent('click');
    await page.locator('#piptipp').evaluate(e => e.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(await page.evaluate(() => window.__hinweise)).toBe(0);
    // während des Laufens (ohne reduzierte Bewegung)
    await frei(page);
    await hinweisZaehlen(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const weit = await page.evaluate(() => { const r = RAEUME[W.z.raum]; const o = r.orte.filter(x => WELT.sichtbar(W.z, x) && !x.figur).sort((a, b) => Math.abs(b.x - W.z.pos[0]) - Math.abs(a.x - W.z.pos[0]))[0]; return o.id; });
    await ort(page, weit).locator('.treffer').click();
    expect(await page.evaluate(() => W.busy)).toBe(true);
    await page.locator('#piptipp').evaluate(e => e.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(await page.evaluate(() => window.__hinweise)).toBe(0);
    // im Rätsel (Notenpult) weicht Pip, und ein Tipp zählt nicht
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const d = await pultDaten(page);
    const f = { ...ANFANG, zehn_uhr: true, ...Object.fromEntries([...d.braucht, ...((d.leitet && d.leitet.wenn) || [])].map(x => [x, true])) };
    await mitStand(page, stand({ raum: d.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], d.raum), tasche: ['karte', 'notenblatt'], flaggen: f }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await pultTippen(page, d);
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    await hinweisZaehlen(page);
    await expect(page.locator('#piptipp')).toBeHidden();
    await page.locator('#piptipp').evaluate(e => e.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(await page.evaluate(() => window.__hinweise)).toBe(0);
    // Gegenprobe: im freien Spiel zählt derselbe Tipp
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await frei(page);
    await hinweisZaehlen(page);
    await page.locator('#piptipp').evaluate(e => e.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(await page.evaluate(() => window.__hinweise)).toBe(1);
  });

  test('Anfangsszene: am Knoten mit leuchtet (Daten) erscheint der Pip-Knopf und leuchtet einmal auf', async ({ page }) => {
    await ganzNeu(page);
    const { id, knoten } = await page.evaluate(() => { const o = RAEUME[W.z.raum].orte.find(x => x.gefuehrt); const k = Object.entries(o.knoten).find(([, n]) => Array.isArray(n.leuchtet) && n.leuchtet.includes('pip')); return { id: o.id, knoten: k && k[0] }; });
    expect(knoten, 'ein Knoten mit leuchtet pip').toBeTruthy();
    await expect(page.locator('#pip')).toBeHidden();
    for (let n = 0; n < 60; n++) {
      await page.waitForFunction(() => document.querySelector('#nx, #p .antw .opt') || !W.busy);
      if (await page.evaluate(() => W.gespraech && W.gespraech.knoten) === knoten) break;
      if (await page.locator('#p .antw .opt').count()) await page.locator('#p .antw .opt').first().click();
      else if (await page.locator('#nx').count()) await page.locator('#nx').click();
    }
    expect(await page.evaluate(() => W.gespraech.knoten)).toBe(knoten);
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('#pip')).toHaveClass(/leuchtet/);
    await expect(page.locator('#pip')).not.toHaveClass(/leuchtet/, { timeout: 5000 });
  });
});

test.describe('Blickrichtung und Abstand (A19d)', () => {
  /* Blick eines Bilds auf dem Bildschirm: Grundrichtung aus BLICK (ansicht.js), gespiegelt durch die eigene und die Transformation der Gruppe */
  const blick = (page, id) => page.evaluate(id => {
    const gesp = e => { let n = 0; for (let x = e; x && x.id !== 'sc'; x = x.parentElement) if ((x.getAttribute && x.getAttribute('transform') || '').includes('scale(-1')) n++; return n % 2 === 1; };
    const mitte = e => { const b = e.getBoundingClientRect(); return b.left + b.width / 2; };
    const dreh = (b, g) => b === 'vorn' ? 'vorn' : (b === 'rechts') !== g ? 'rechts' : 'links';
    const o = WELT.ort(RAEUME, W.z.raum, id), fig = document.querySelector(`#spl [data-id="${id}"]`), fi = fig.querySelector('image');
    const kind = document.querySelector('#heldk image:not(#heldpip)'), pip = document.querySelector('#heldpip');
    return {
      figur: dreh(blickVon(o.figur), gesp(fi)), kind: dreh('rechts', gesp(kind)), pip: dreh(blickVon('pip'), gesp(pip)),
      xf: mitte(fig.querySelector('.treffer')), xk: mitte(kind), xp: mitte(pip), dx: Math.abs(W.z.pos[0] - o.x), soll: abstandZu(o),
      koerper: .18 * (figurHoehe(o, raumMass()) + skala(o.y, raumMass())),
    };
  }, id);
  test('wer spricht, schaut zum Gegenüber: Figur zum Kind, Kind zur Figur, Pip zum Kind; kein Überlappen (alle Gesprächsfiguren, beide Seiten)', async ({ page }) => {
    await page.goto('/index.html');
    const faelle = await page.evaluate(() => Object.entries(RAEUME).flatMap(([raum, r]) => r.orte.filter(o => o.figur && o.art === 'gespraech' && !o.gefuehrt && !o.zeige).flatMap(o => {
      const xs = r.weg.map(p => p[0]); return [r.weg[xs.indexOf(Math.min(...xs))], r.weg[xs.indexOf(Math.max(...xs))]].map(pos => ({ raum, id: o.id, pos }));
    })));
    expect(faelle.length).toBeGreaterThanOrEqual(4);
    for (const f of faelle) {
      await page.evaluate(([w]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, [stand({ raum: f.raum, pos: f.pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } })]);
      await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
      await ort(page, f.id).locator('.treffer').click();
      await expect(page.locator('#p .bub, #p .antw')).not.toHaveCount(0);
      const b = await blick(page, f.id), wo = `${f.raum}.${f.id} von ${f.pos[0]}`;
      const zum = (von, nach) => nach > von ? 'rechts' : 'links';
      if (b.figur !== 'vorn') expect(b.figur, `${wo}: Figur`).toBe(zum(b.xf, b.xk));
      expect(b.kind, `${wo}: Kind`).toBe(zum(b.xk, b.xf));
      expect(b.pip, `${wo}: Pip`).toBe(zum(b.xp, b.xk));
      expect(b.dx, `${wo}: Abstand`).toBeGreaterThanOrEqual(Math.min(b.soll, b.koerper) - 0.6);
    }
  });
  test('Pip schaut auch dann zum Kind, wenn er rechts von ihm steht (am linken Rand)', async ({ page }) => {
    await page.goto('/index.html');
    const raum = 'markt', pos = await page.evaluate(r => { const xs = RAEUME[r].weg.map(p => p[0]); return RAEUME[r].weg[xs.indexOf(Math.min(...xs))]; }, raum);
    await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor();
    // links am Rand: Pip steht rechts vom Kind
    await page.evaluate(() => { const [x, y] = [4, W.z.pos[1]]; W.z.pos = [x, y]; document.querySelector('#held').setAttribute('transform', heldTransform(x, y)); pipStellen(x, y, false); });
    const b = await page.evaluate(() => { const gesp = e => { let n = 0; for (let x = e; x && x.id !== 'sc'; x = x.parentElement) if ((x.getAttribute && x.getAttribute('transform') || '').includes('scale(-1')) n++; return n % 2 === 1; };
      const mitte = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }; const p = document.querySelector('#heldpip'), k = document.querySelector('#heldk image:not(#heldpip)');
      return { rechts: mitte(p) > mitte(k), blicktLinks: gesp(p) }; });
    expect(b.rechts, 'Pip rechts vom Kind').toBe(true);
    expect(b.blicktLinks, 'Pip schaut nach links zum Kind').toBe(true);
  });

  test('nebenAbstand: mindestens die halben Körperbreiten, sonst 10 mal Maßstab; alle Bilder haben eine Blickrichtung', async ({ page }) => {
    await page.goto('/index.html');
    const r = await page.evaluate(() => ({ klein: nebenAbstand(26.7, 21, .8), gross: nebenAbstand(10, 10, 3), alle: ['buch', 'drehorgel', 'tsch', 'pip', 'nuss', 'maedchen', 'junge'].map(blickVon) }));
    expect(r.klein).toBeGreaterThan(8);
    expect(r.gross).toBe(30);
    for (const b of r.alle) expect(['rechts', 'links', 'vorn']).toContain(b);
  });
});

/* ---------- Laufen mit Bildfolge (Auftrag A) ---------- */
test.describe('Laufen mit Bildfolge', () => {
  /* Läuft ein Stück (gehe) und sammelt dabei, was zu sehen ist; die Voreinstellung der Tests ist „Bewegung reduzieren“, hier ist sie aus */
  async function laufeUndSammle(page, ziel) {
    await page.evaluate(z => { window.__fertig = false; gehe(z, () => { window.__fertig = true; }); }, ziel);
    const proben = [];
    for (let i = 0; i < 150; i++) {
      const p = await page.evaluate(() => {
        const sicht = id => { const e = document.getElementById(id); return e && e.getAttribute('display') !== 'none'; };
        const k = document.querySelector('#heldk image:not(#heldpip)');
        return { fertig: window.__fertig, kindFolge: sicht('heldlaufg'), pipFolge: sicht('piplaufg'), vb: document.getElementById('heldlauf').getAttribute('viewBox'), pvb: document.getElementById('piplauf').getAttribute('viewBox'),
          streifen: document.querySelector('#heldlauf image').getAttribute('href'), pstreifen: document.querySelector('#piplauf image').getAttribute('href'),
          standSichtbar: k.getAttribute('display') !== 'none', stand: k.getAttribute('href'), x: W.z.pos[0] };
      });
      proben.push(p);
      if (p.fertig) break;
      await page.waitForTimeout(25);
    }
    return proben;
  }
  async function starteMarkt(page, spieler) {
    await mitStand(page, marktStand({ spieler, flaggen: { ...ANFANG, zehn_uhr: true } }));
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await page.evaluate(() => { W.busy = false; });
    await page.waitForTimeout(300);
  }
  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });

    for (const sp of ['junge', 'maedchen']) {
    test(`${sp}: nach rechts und links läuft die Bildfolge der Richtung, die Bilder wechseln, danach steht er wieder mit dem Standbild`, async ({ page }) => {
      const fehler = ohneFehler(page);
      await starteMarkt(page, sp);
      expect(await page.locator('#heldk image:not(#heldpip)').getAttribute('href')).toBe(`img/spieler/${sp}.webp`);
      for (const [ziel, richtung] of [[[110, 88], 'rechts'], [[40, 88], 'links']]) {
        const proben = await laufeUndSammle(page, ziel);
        const laufend = proben.filter(p => p.kindFolge);
        expect(laufend.length, richtung).toBeGreaterThan(5);
        expect(new Set(laufend.map(p => p.vb)).size, richtung + ': die Bilder wechseln').toBeGreaterThanOrEqual(4);
        for (const p of laufend) { expect(p.streifen).toBe(`img/anim/spieler/${sp}-lauf-${richtung}.webp`); expect(p.standSichtbar).toBe(false); }
        for (const p of proben.filter(p => p.pipFolge)) expect(p.pstreifen).toBe(`img/anim/fig/pip-lauf-${richtung}.webp`);
        expect(proben.some(p => p.pipFolge)).toBe(true);
        await page.waitForTimeout(250);
        expect(await page.evaluate(() => [document.getElementById('heldlaufg').getAttribute('display'), document.getElementById('piplaufg').getAttribute('display')])).toEqual(['none', 'none']);
        expect(await page.locator('#heldk image:not(#heldpip)').getAttribute('href')).toBe(`img/spieler/${sp}.webp`);
        expect(await page.locator('#heldk image:not(#heldpip)').evaluate(e => e.getAttribute('display'))).toBeNull();
      }
      expect(fehler).toEqual([]);
    });

    test(`${sp}: Größe und Fußpunkt der Bildfolge passen zum Standbild (kein Springen beim Wechsel)`, async ({ page }) => {
      await starteMarkt(page, sp);
      const stand = await page.evaluate(() => { const r = document.querySelector('#heldk image:not(#heldpip)').getBoundingClientRect(); return { h: r.height, unten: r.bottom, mitte: r.left + r.width / 2 }; });
      await page.evaluate(() => { window.__fertig = false; gehe([110, 88], () => { window.__fertig = true; }); });
      await expect.poll(() => page.evaluate(() => document.getElementById('heldlaufg').getAttribute('display'))).toBe('inline');
      const lauf = await page.evaluate(() => { const r = document.getElementById('heldlauf').getBoundingClientRect(); return { h: r.height, unten: r.bottom, x: W.z.pos[0] }; });
      const einheit = await page.evaluate(() => document.querySelector('#sc').getScreenCTM().d);
      expect(lauf.h / stand.h).toBeCloseTo(1, 1); // gleiche gezeichnete Höhe (20 Einheiten mal Maßstab)
      expect(Math.abs((lauf.unten - stand.unten) - 0) / einheit).toBeLessThan(2.2); // die Füße stehen auf derselben Linie (bis auf das Hüpfen des Gleitens, hier keines)
    });
    }

    test('Figur ohne Streifen: gleitet mit dem Standbild (Pip läuft mit seiner Bildfolge), kein Fehler', async ({ page }) => {
      const fehler = ohneFehler(page);
      await starteMarkt(page, 'maedchen');
      await page.evaluate(() => { delete LAUF_STREIFEN.maedchen; }); // künstlich fehlender Eintrag
      const proben = await laufeUndSammle(page, [110, 88]);
      expect(proben.length).toBeGreaterThan(5);
      for (const p of proben) { expect(p.kindFolge).toBe(false); expect(p.standSichtbar).toBe(true); expect(p.stand).toBe('img/spieler/maedchen.webp'); }
      expect(proben.some(p => p.pipFolge)).toBe(true);
      expect(fehler).toEqual([]);
    });

    test('Richtungswechsel: Pip bleibt stehen, bis das Kind an ihm vorbei ist, dreht sich um und folgt (Markt, Weltlage von Pip)', async ({ page }) => {
      const fehler = ohneFehler(page);
      await starteMarkt(page, 'junge');
      const lauf = ziel => page.evaluate(ziel => new Promise(ok => {
        const proben = []; let fertig = false;
        gehe(ziel, () => { fertig = true; });
        const f = () => {
          const pw = document.getElementById('piplaufg'), pip = document.getElementById('heldpip');
          const sichtLauf = pw.getAttribute('display') !== 'none';
          const r = (sichtLauf ? pw : pip).getBoundingClientRect(), m = document.querySelector('#sc').getScreenCTM();
          const kr = document.getElementById('held').querySelector('.schatten').getBoundingClientRect();
          proben.push({ kind: ((kr.left + kr.right) / 2 - m.e) / m.a, pip: ((r.left + r.right) / 2 - m.e) / m.a, z: LAUF.pipZ, lauf: sichtLauf, ps: LAUF.pipS });
          if (fertig) ok(proben); else requestAnimationFrame(f);
        };
        requestAnimationFrame(f);
      }), ziel);
      const rechts = await lauf([120, 88]);
      expect(rechts.filter(p => p.lauf).every(p => p.z === 'folgt')).toBe(true);
      expect(rechts[rechts.length - 1].pip).toBeLessThan(rechts[rechts.length - 1].kind); // Pip steht links, hinter dem Kind
      const links = await lauf([30, 88]);
      const warten = links.filter(p => p.z === 'wartet'), folgen = links.filter(p => p.z === 'folgt' && p.lauf);
      expect(warten.length, 'Pip wartet nach der Umkehr').toBeGreaterThan(5);
      expect(folgen.length, 'und folgt danach mit Bildfolge').toBeGreaterThan(5);
      const px0 = warten[0].ps;
      for (const p of warten) { expect(p.ps).toBe(px0); expect(p.lauf).toBe(false); }
      expect(Math.max(...warten.map(p => p.pip)) - Math.min(...warten.map(p => p.pip))).toBeLessThan(.6); // sein Bild bewegt sich nicht (bis auf Rundung)
      expect(warten[warten.length - 1].kind).toBeLessThan(px0); // gewartet, bis das Kind an ihm vorbei war
      const ende = links[links.length - 1];
      expect(ende.pip).toBeGreaterThan(ende.kind); // jetzt steht Pip rechts, hinter dem nach links gehenden Kind
      expect(fehler).toEqual([]);
    });

    test('Die Streifen werden beim Betreten des Raums geladen (kein Aufblitzen)', async ({ page }) => {
      await starteMarkt(page, 'junge');
      const alle = await page.evaluate(() => Object.values(LAUF.geladen).map(i => i.complete && i.naturalWidth > 0));
      expect(alle.length).toBe(8);
      expect(alle.every(Boolean)).toBe(true);
    });
  });

  test('Bewegung reduzieren: keine Bildfolge, die Figur wird versetzt und steht mit dem Standbild', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starteMarkt(page, 'junge');
    const proben = await laufeUndSammle(page, [110, 88]);
    expect(proben.every(p => !p.kindFolge && !p.pipFolge)).toBe(true);
    expect(await page.evaluate(() => W.z.pos[0])).toBe(110);
    expect(await page.locator('#heldk image:not(#heldpip)').getAttribute('href')).toBe('img/spieler/junge.webp');
    expect(fehler).toEqual([]);
  });
});
