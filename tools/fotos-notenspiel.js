#!/usr/bin/env node
/* Fotos vom Notenspiel (zum Ansehen, kein Test): node tools/fotos-notenspiel.js <Ordner für die Bilder> [Port, Standard 8010] [ansage]
   Ohne dritte Angabe: Flöte Stufe 1 bis 4 mit gehaltener Note, Stufe 2 beim Marsch (drei Knöpfe) und beim Trepak (fünf Knöpfe), Stufe 2 bei 844×390 und 568×320,
   das Ergebnis mit dem Angebot der nächsten Stufe, die Harfe, das Tamburin mit dem Treffer-Wort über dem oberen Kreis und die Werkstatt mit der Stufenwahl.
   Mit „toene2“: die Folgefotos zu den Tonhöhen-Stufen (Flöte, Harfe, Klavier; Umgebungsvariablen NUR (Teil des Dateinamens), VORFOTO und NACH: Skripte, die vor dem Drücken bzw. vor dem Foto in der Seite laufen (zum Suchen von Fehlern)).
   Mit „einstimmen“: Einstimmen und Kennenlernen der Werkstatt (Angebot, frei ausprobieren, „Spiel mir das …“, Einstimmen mitten im Ablauf, Frage nach einer Minute (hier 3 Sekunden), Zustand vor „Los“) für Harfe Stufe 2 und Triangel bei 844×390 und 1440×900.
   Mit „drehorgel“: die Drehorgel der Werkstatt (Kurbeln im Takt): Menü, Stufe 1 auf der Eins und auf der Drei, Stufe 3, beide Anordnungen der Knöpfe (Vier Ecken, Kreuz), Ring statt Punkt, Kennenlernen, Einkurbeln, Ergebnis, bei 844×390 und 1440×900 (Umgebungsvariable NUR: Teil des Dateinamens).
   Mit „profi“: Fassungen (einfach, Profi): je eine laufende Runde Marsch Profi (Triole), Rohrflöten Profi (Sechzehntel und Zweiunddreißigstel), Zuckerfee Profi (Pause), Trepak einfach lang, dazu die Wahl der Fassung im Startblatt und in den Einstellungen, bei 844×390 und 1440×900 (die Fassungen kommen von der Seite werkstatt/fassungen/, bis der Katalog sie hat).
   Mit „ansage“: das Tamburin im Kreis, bis die Ansage zum schnelleren Durchgang in der Leiste steht (früherer Stand der Fotos).
   Der Server (python3 -m http.server <Port>) muss im Ordner des Projekts laufen. */
const { chromium } = require('@playwright/test');
const path = require('node:path');
const fs = require('node:fs');
const { ANFANG, klickSchutzVorbei, mitStand, stand } = require('../tests/e2e/hilfen/basis');
const { spieleRunde, stimmeEin, kurbeln, planAus, fassungenEinsetzen } = require('../tests/e2e/hilfen/notenspiel');

const [ziel, port = '8010', modus = 'toene'] = process.argv.slice(2);
const WACHE = setTimeout(() => { console.error('Zeitgrenze erreicht, Abbruch'); process.exit(3); }, Number(process.env.GRENZE || 600000));   // kein Lauf bleibt hängen
if (!ziel) { console.error('Aufruf: node tools/fotos-notenspiel.js <Ordner> [Port] [ansage]'); process.exit(1); }
fs.mkdirSync(ziel, { recursive: true });
const BASIS = `http://127.0.0.1:${port}`;
const GEFUNDEN = {};
for (const i of ['floete', 'harfe', 'klavier', 'triangel', 'tamburin', 'kleinetrommel', 'becken']) GEFUNDEN['instrument:' + i] = true;
for (const m of ['marsch', 'walzer', 'zuckerfee', 'trepak', 'rohrfloeten', 'chinesisch']) { GEFUNDEN['gehoert:' + m] = true; GEFUNDEN['kennt:' + m] = true; }

async function oeffnen(browser, w, h, { ins, mel, schwer = 1 }) {
  const ctx = await browser.newContext({ baseURL: BASIS, viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('SEITE', e.stack));
  await page.goto('/index.html');
  const pos = await page.evaluate(() => Object.values(RAEUME.markt.eingaenge)[0]);
  await mitStand(page, stand({ raum: 'markt', pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...GEFUNDEN } }));
  await page.evaluate(([i, s]) => {
    localStorage.setItem('nuss-werkstatt-takt', JSON.stringify({ erklaert: true, erklaertToene: true, schwerWahl: { [i]: s } }));
    const j = JSON.parse(localStorage.getItem('nuss-v2')); j.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(j));
  }, [ins, schwer]);
  await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  if (ins === 'klavier') { await page.evaluate((m) => notenspielFenster({ mel: m, ins: 'klavier' }), mel); return { ctx, page }; }   // das Notizbuch bietet das Klavier nicht an (es spielt bei Tschaikowski)
  await page.locator('#nbbtn').click();
  const knopf = page.locator(`.ov2.notizbuch [data-tipp="${ins}"][data-mel="${mel}"]`);
  for (let i = 0; i < 25 && !(await knopf.count()); i++) await page.locator('#nbvor').click();
  await knopf.click();
  return { ctx, page };
}
const starte = async (page) => {
  await page.locator('.ov2.notenspiel .nsblatt [data-a="los"]').click({ timeout: 8000 }).catch(async (e) => { await page.screenshot({ path: '/private/tmp/claude-501/-Users-oliver-marcuseder-01-vibe-coding-tschaikowsky-abenteuer/2c83ea42-17c5-4174-9fdd-d72e1f9d0bc5/scratchpad/fehler.png' }); throw e; });
  await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 60000 });
};
/* eine lange Note drücken und halten (Zeigerereignis), kurz warten, Foto, loslassen */
async function haltenFoto(page, datei, lang = true) {
  await page.evaluate((lang) => new Promise((res) => {
    const T = window.__takt, ks = () => [...document.querySelectorAll('.ns-knopf')];
    const i = T.noten.findIndex((n, k) => k >= 2 && (lang ? n.d > .25 && !n.kurz : true));
    const n = T.noten[i], v = (T.runde.versatz || 0) / 1000;
    const t = setInterval(() => { if (T.jetzt() >= n.t + v + .02) { clearInterval(t); ks()[n.knopf].dispatchEvent(new PointerEvent('pointerdown', { pointerId: 55, bubbles: true, button: 0 })); res(i); } }, 5);
  }), lang);
  await page.waitForTimeout(260);
  if (process.env.NACH) console.log(JSON.stringify(await page.evaluate(process.env.NACH)));
  await page.screenshot({ path: path.join(ziel, datei) });
  await page.evaluate(() => document.querySelector('.ns-knopf') && [...document.querySelectorAll('.ns-knopf')].forEach((b) => b.dispatchEvent(new PointerEvent('pointerup', { pointerId: 55, bubbles: true, button: 0 }))));
}
const ende = async (page) => { await page.keyboard.press('Escape'); };

async function ansageFotos(browser) {
  for (const [name, w, h] of [['gross', 1000, 560], ['844x390', 844, 390], ['568x320', 568, 320]]) {
    const { ctx, page } = await oeffnen(browser, w, h, { ins: 'tamburin', mel: 'zuckerfee' });
    await starte(page);
    const spiel = spieleRunde(page, { art: 'zeiger', grenze: 90000 });
    await page.waitForFunction(() => { const i = document.querySelector('.ns-info'); return i && i.classList.contains('ansage') && /schneller/.test(i.textContent); }, null, { timeout: 80000 });
    await page.evaluate(() => { window.__takt.runde.worte.push({ text: 'Genau!', t: performance.now() - 120, farbe: '#a8420a' }); });
    await page.waitForTimeout(60);
    await page.screenshot({ path: path.join(ziel, `ansage-${name}.png`) });
    await page.evaluate(() => document.querySelector('.ns-stopp').click());
    await spiel.catch(() => {});
    await ctx.close();
  }
}

/* Folgefotos zu den Tonhöhen-Stufen: derselbe Augenblick wie früher (Trepak, Flöte, Stufe 2), tiefe Noten, Harfe, Klavier, dichte Noten in Stufe 1, Werkstatt mit Harfe */
async function toene2Fotos(browser) {
  const foto = async (name, w, h, o, lang = true) => { if (process.env.NUR && !name.includes(process.env.NUR)) return; const { ctx, page } = await oeffnen(browser, w, h, o); await starte(page); if (process.env.VORFOTO) await page.evaluate(process.env.VORFOTO); await haltenFoto(page, name + '.png', lang); await ende(page); await ctx.close(); };
  await foto('floete-stufe2-trepak', 1000, 560, { ins: 'floete', mel: 'trepak', schwer: 2 });
  await foto('floete-stufe2-rohrfloeten', 1000, 560, { ins: 'floete', mel: 'rohrfloeten', schwer: 2 });
  await foto('harfe-stufe2-marsch', 1000, 560, { ins: 'harfe', mel: 'marsch', schwer: 2 });
  await foto('harfe-stufe2-trepak', 1000, 560, { ins: 'harfe', mel: 'trepak', schwer: 2 });
  await foto('klavier-stufe2-trepak-844x390', 844, 390, { ins: 'klavier', mel: 'trepak', schwer: 2 });
  await foto('floete-stufe1-trepak', 1000, 560, { ins: 'floete', mel: 'trepak', schwer: 1 });
  await foto('floete-stufe1-zuckerfee', 1000, 560, { ins: 'floete', mel: 'zuckerfee', schwer: 1 });
  await foto('floete-stufe2-zuckerfee', 1000, 560, { ins: 'floete', mel: 'zuckerfee', schwer: 2 });
  await foto('tamburin-zuckerfee', 1000, 560, { ins: 'tamburin', mel: 'zuckerfee', schwer: 1 }, false);
  {
    const ctx = await browser.newContext({ baseURL: BASIS, viewport: { width: 1000, height: 600 } });
    const page = await ctx.newPage();
    await page.goto('/werkstatt/takt/index.html');
    await page.locator('#w-inst .chip', { hasText: 'Harfe' }).click();
    await page.locator('#w-schwer .chip', { hasText: 'Töne ohne Namen' }).click();
    await page.locator('#w-stufe .chip', { hasText: 'Selbst' }).click();
    await page.locator('#start').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 60000 });
    await haltenFoto(page, 'werkstatt-harfe-stufe3.png'); await ctx.close();
  }
}

async function toeneFotos(browser) {
  // Flöte, Stufen 1 bis 4 beim Marsch (drei Knöpfe), je mit einer gehaltenen Note
  for (const s of [1, 2, 3, 4]) {
    const { ctx, page } = await oeffnen(browser, 1000, 560, { ins: 'floete', mel: 'marsch', schwer: s });
    await starte(page); await haltenFoto(page, `floete-stufe${s}-marsch.png`); await ende(page); await ctx.close();
  }
  // Stufe 2 bis 4 beim Trepak (fünf Knöpfe)
  for (const s of [2, 3, 4]) {
    const { ctx, page } = await oeffnen(browser, 1000, 560, { ins: 'floete', mel: 'trepak', schwer: s });
    await starte(page); await haltenFoto(page, `floete-stufe${s}-trepak.png`); await ende(page); await ctx.close();
  }
  // tiefe Noten mit Hals nach oben (Rohrflöten) und Chinesisch (zwei b)
  for (const m of ['rohrfloeten', 'chinesisch']) {
    const { ctx, page } = await oeffnen(browser, 1000, 560, { ins: 'floete', mel: m, schwer: 2 });
    await starte(page); await haltenFoto(page, `floete-stufe2-${m}.png`); await ende(page); await ctx.close();
  }
  // Telefon quer
  for (const [w, h] of [[844, 390], [568, 320]]) {
    const { ctx, page } = await oeffnen(browser, w, h, { ins: 'floete', mel: 'trepak', schwer: 2 });
    await starte(page); await haltenFoto(page, `floete-stufe2-trepak-${w}x${h}.png`); await ende(page); await ctx.close();
  }
  // Ergebnis mit dem Angebot der nächsten Stufe
  {
    const { ctx, page } = await oeffnen(browser, 1000, 560, { ins: 'floete', mel: 'marsch', schwer: 1 });
    await starte(page); await spieleRunde(page, { art: 'zeiger' });
    await page.locator('.nsblatt .nsstufe').waitFor(); await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(ziel, 'ergebnis-angebot-stufe.png') }); await ctx.close();
  }
  // Harfe
  {
    const { ctx, page } = await oeffnen(browser, 1000, 560, { ins: 'harfe', mel: 'marsch' });
    await starte(page); await haltenFoto(page, 'harfe-marsch.png'); await ende(page); await ctx.close();
  }
  // Tamburin: das Treffer-Wort über dem oberen Kreis
  for (const [w, h] of [[1000, 560], [568, 320]]) {
    const { ctx, page } = await oeffnen(browser, w, h, { ins: 'tamburin', mel: 'zuckerfee' });
    await starte(page);
    const spiel = spieleRunde(page, { art: 'zeiger', grenze: 25000 });
    await page.waitForFunction(() => window.__takt.runde && window.__takt.runde.runde.zustand.some((s) => s.fertig && s.druck != null), null, { timeout: 20000 });
    await page.evaluate(() => { window.__takt.runde.worte.push({ text: 'Genau!', t: performance.now() - 120, farbe: '#a8420a' }); });
    await page.waitForTimeout(40);
    await page.screenshot({ path: path.join(ziel, `tamburin-wort-${w}x${h}.png`) });
    await page.evaluate(() => document.querySelector('.ns-stopp').click()); await spiel.catch(() => {}); await ctx.close();
  }
  // Werkstatt mit der Stufenwahl
  {
    const ctx = await browser.newContext({ baseURL: BASIS, viewport: { width: 1000, height: 600 } });
    const page = await ctx.newPage();
    await page.goto('/werkstatt/takt/index.html');
    await page.locator('#w-schwer .chip', { hasText: 'Töne mit Namen' }).click();
    await page.screenshot({ path: path.join(ziel, 'werkstatt-stufenwahl.png') });
    await page.locator('#w-stufe .chip', { hasText: 'Selbst' }).click();
    await page.locator('#start').click();
    await page.waitForFunction(() => window.__takt.phase === 'lauf', null, { timeout: 60000 });
    await haltenFoto(page, 'werkstatt-stufe2.png'); await ctx.close();
  }
}

/* Einstimmen und Kennenlernen in der Werkstatt: je Instrument und Größe sechs Zustände */
async function einstimmenFotos(browser) {
  for (const [name, chip, schluessel, stufe] of [['harfe2', 'Harfe', 'harfe', 2], ['triangel', 'Triangel', 'triangel', 1]]) {
    for (const [w, h] of [[844, 390], [1440, 900]]) {
      const ctx = await browser.newContext({ baseURL: BASIS, viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.error('SEITE', e.stack));
      const foto = (n) => page.screenshot({ path: path.join(ziel, `${name}-${w}x${h}-${n}.png`) });
      const taste = async (code, halten = 40) => { await page.keyboard.down(code); await page.waitForTimeout(halten); await page.keyboard.up(code); };
      await page.goto('/werkstatt/takt/index.html');
      await page.evaluate(([j]) => localStorage.setItem('nuss-werkstatt-takt', JSON.stringify(j)), [{ schwerWahl: { [schluessel]: stufe } }]);
      await page.reload();
      await page.locator('#w-inst .chip', { hasText: chip }).click();
      await page.locator('summary', { hasText: 'Einstellungen' }).click();
      await page.locator('#e-frage').evaluate((el) => { el.add(new Option('3 Sekunden', '3')); el.value = '3'; });
      await page.locator('#start').click();
      await page.waitForTimeout(300); await foto('1-angebot');
      await page.locator('[data-aktion="kennenlernen"]').click();
      const codes = await page.evaluate(() => { const U = window.__takt.uebung; return U.th ? U.th.knoepfe.map((k) => k.taste) : U.inst === 'tamburin' ? ['KeyF', 'KeyJ'] : ['Space']; });
      await taste(codes[0], 60); await page.waitForTimeout(120); await foto('2-frei');
      for (let i = 0; i < 3; i++) for (const c of codes) await taste(c, 80);
      await page.waitForFunction(() => window.__takt.uebung.kennen.teil === 'ziel', null, { timeout: 8000 });
      await page.waitForTimeout(250); await foto('3-spiel-mir');
      await page.waitForFunction(() => window.__takt.uebung.frage.offen, null, { timeout: 12000 });
      await page.waitForTimeout(250); await foto('5-frage');
      await page.locator('[data-aktion="los"]').click();
      const spiel = stimmeEin(page, { abweichung: [10, -15, 20, 0, -10], grenze: 60000 });
      await page.waitForFunction(() => { const U = window.__takt.uebung; return U && U.z2 && U.z2.pos === 1 && U.anz && U.anz.blinkt; }, null, { timeout: 40000 });
      await page.waitForTimeout(150); await foto('4-einstimmen');
      await spiel;
      await page.waitForTimeout(400); await foto('6-vor-los');
      await ctx.close();
    }
  }
}


/* Die Drehorgel der Werkstatt: Kurbeln im Takt */
async function drehorgelFotos(browser) {
  const nur = (n) => !process.env.NUR || n.includes(process.env.NUR);
  for (const [w, h] of [[844, 390], [1440, 900]]) {
    const oeffneKurbel = async ({ stufe = 1, kurbel = {}, ohne = true, takte = 4 } = {}) => {
      const ctx = await browser.newContext({ baseURL: BASIS, viewport: { width: w, height: h }, reducedMotion: 'no-preference' });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.error('SEITE', e.stack));
      await page.goto('/werkstatt/takt/index.html?instrument=drehorgel' + (ohne ? '&ohne=1' : ''));
      await page.evaluate(([j]) => localStorage.setItem('nuss-werkstatt-takt', JSON.stringify(j)), [{ schwerWahl: { drehorgel: stufe }, kurbel }]);
      await page.reload();
      await page.locator('summary', { hasText: 'Einstellungen' }).click(); await page.locator('#e-takte').selectOption(String(takte)); await page.locator('summary', { hasText: 'Einstellungen' }).click();
      return { ctx, page };
    };
    const los = async (page) => { await page.locator('#start').click(); await page.waitForFunction(() => window.__takt.kurbel && window.__takt.kurbel.L, null, { timeout: 15000 }); };
    const foto = (page, n) => page.screenshot({ path: path.join(ziel, `drehorgel-${n}-${w}x${h}.png`) });
    if (nur('menue')) { const { ctx, page } = await oeffneKurbel(); await foto(page, 'menue'); await page.locator('#w-schwer').scrollIntoViewIfNeeded(); await page.evaluate(() => { document.querySelector('#menue').scrollTop = 400; }); await foto(page, 'menue-unten'); await ctx.close(); }
    for (const anordnung of ['ecken', 'kreuz']) {
      for (const stufe of [1, 3]) {
        if (!nur(`${anordnung}-stufe${stufe}`)) continue;
        const { ctx, page } = await oeffneKurbel({ stufe, kurbel: { anordnung } });
        await los(page);
        const I = await page.evaluate(() => window.__takt.kurbel.I);
        await foto(page, `${anordnung}-stufe${stufe}-start`);
        await kurbeln(page, { plan: planAus([I]), nachher: 90 }); await foto(page, `${anordnung}-stufe${stufe}-eins`);
        await kurbeln(page, { plan: [{ warte: I }, { warte: I }].map((p, i) => Object.assign(p, { schlag: i + 1 })), nachher: 0 });
        await page.waitForTimeout(I * 1000 * 0.45); await foto(page, `${anordnung}-stufe${stufe}-drei`);
        await page.keyboard.press('Escape'); await ctx.close();
      }
    }
    if (nur('ring')) { const { ctx, page } = await oeffneKurbel({ stufe: 1, kurbel: { hilfe: 'ring' } }); await los(page); const I = await page.evaluate(() => window.__takt.kurbel.I); await kurbeln(page, { plan: planAus([I, I]), nachher: 0 }); await page.waitForTimeout(I * 1000 * 0.4); await foto(page, 'ring-stufe1-drei'); await page.keyboard.press('Escape'); await ctx.close(); }
    if (nur('fest')) { const { ctx, page } = await oeffneKurbel({ stufe: 1, kurbel: { art: 'fest' } }); await los(page); await page.waitForTimeout(500); await foto(page, 'fest-vorzaehlen'); await page.waitForFunction(() => window.__takt.uhr() > window.__takt.kurbel.L.T0 + 2.2 * window.__takt.kurbel.I, null, { timeout: 20000 }); await foto(page, 'fest-lauf'); await page.keyboard.press('Escape'); await ctx.close(); }
    if (nur('trepak')) { const { ctx, page } = await oeffneKurbel({ stufe: 1, kurbel: { melodie: 'trepak', trepak: 'halb' } }); await los(page); const I = await page.evaluate(() => window.__takt.kurbel.I); await kurbeln(page, { plan: planAus([I, I, I]), nachher: 0 }); await page.waitForTimeout(I * 1000 * 0.4); await foto(page, 'trepak-halb'); await page.keyboard.press('Escape'); await ctx.close(); }
    if (nur('kennen')) {
      const { ctx, page } = await oeffneKurbel({ ohne: false });
      await page.locator('#start').click(); await page.waitForTimeout(300); await foto(page, 'angebot');
      await page.locator('[data-aktion="kennenlernen"]').click(); await page.waitForTimeout(2300); await foto(page, 'kennen-zeigt');
      await page.waitForFunction(() => window.__takt.kurbel.kennen.teil === 'frei', null, { timeout: 8000 });
      for (const c of ['ArrowUp', 'ArrowLeft']) { await page.keyboard.down(c); await page.waitForTimeout(60); await page.keyboard.up(c); await page.waitForTimeout(100); }
      await foto(page, 'kennen-frei');
      for (const c of ['ArrowDown', 'ArrowRight']) { await page.keyboard.down(c); await page.waitForTimeout(60); await page.keyboard.up(c); await page.waitForTimeout(100); }
      await page.waitForTimeout(1600); await foto(page, 'kennen-fein');
      await page.locator('[data-aktion="los"]').click();
      await page.waitForFunction(() => window.__takt.kurbel.ein && window.__takt.kurbel.ein.T0 && window.__takt.kurbel.ein.anz && window.__takt.kurbel.ein.anz.vor === 0 && window.__takt.kurbel.ein.z.pos !== 0, null, { timeout: 15000 }).catch(() => {});
      await page.waitForFunction(() => { const E = window.__takt.kurbel.ein; return E && E.T0 && window.__takt.uhr() > E.T0 + 1.5 * E.z.schlag; }, null, { timeout: 20000 });
      await foto(page, 'einkurbeln');
      await ctx.close();
    }
    if (nur('ergebnis')) {
      const { ctx, page } = await oeffneKurbel({ stufe: 1, takte: 4 }); await los(page);
      const I = await page.evaluate(() => window.__takt.kurbel.I);
      await kurbeln(page, { plan: planAus(Array(16).fill(I)), nachher: 2600 });
      await page.locator('#ergebnis').waitFor({ timeout: 8000 }); await foto(page, 'ergebnis'); await ctx.close();
    }
  }
}

/* Fassungen: je ein Foto im Augenblick, in dem die Besonderheit der Fassung (Triole, Sechzehntel, Pause) gerade rechts vom Zielkreis läuft; dazu die Wahl der Fassung */
async function profiFotos(browser) {
  const KONFIG = [   // Name, Stück, Instrument, Fassung, Tempo, was gezeigt wird
    ['marsch-profi-triole', 'marsch', 'floete', 'profi', 'marsch', n => Math.abs(n.achtel - 2 / 3) < 1e-6],
    ['rohrfloeten-profi-sechzehntel', 'rohrfloeten', 'floete', 'profi', 'marsch', n => Math.abs(n.achtel - .25) < 1e-6],
    ['zuckerfee-profi-pause', 'zuckerfee', 'klavier', 'profi', 'spaziergang', null],
    ['trepak-einfach-lang', 'trepak', 'floete', 'einfach', 'schnecke', n => n.takt >= 3],
  ];
  for (const [w, h] of [[844, 390], [1440, 900]]) {
    for (const [name, mel, ins, fas, tempo, wo] of KONFIG) {
      if (process.env.NUR && !name.includes(process.env.NUR)) continue;
      const ctx = await browser.newContext({ baseURL: BASIS, viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.error('SEITE', e.stack));
      await page.goto('/index.html');
      const pos = await page.evaluate(() => Object.values(RAEUME.markt.eingaenge)[0]);
      await mitStand(page, stand({ raum: 'markt', pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...GEFUNDEN } }));
      await page.evaluate(() => { localStorage.setItem('nuss-werkstatt-takt', JSON.stringify({ erklaert: true, erklaertToene: true })); const j = JSON.parse(localStorage.getItem('nuss-v2')); j.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(j)); });
      await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
      await fassungenEinsetzen(page, [mel]);
      await page.evaluate(([m, i]) => notenspielFenster({ mel: m, ins: i }), [mel, ins]);
      await page.locator('.ov2.notenspiel').waitFor();
      if (name.startsWith('marsch') && w === 844 || name.startsWith('marsch') && w === 1440) {   // die Wahl der Fassung: Startblatt (einfach, dann Profi mit Satz) und Einstellungen
        await page.screenshot({ path: path.join(ziel, `wahl-startblatt-einfach-${w}.png`) });
        await page.locator('.nsblatt [data-a="f:profi"]').click();
        await page.screenshot({ path: path.join(ziel, `wahl-startblatt-profi-${w}.png`) });
        await page.locator('[data-a="einst"]').click();
        await page.screenshot({ path: path.join(ziel, `wahl-einstellungen-${w}.png`) });
        await page.locator('.nsblatt [data-a="fertig"]').click();
      } else if (fas === 'profi') await page.locator('.nsblatt [data-a="f:profi"]').click();
      await page.locator('[data-a="einst"]').click();
      await page.locator(`.nsblatt [data-a="t:${tempo}"]`).click();
      await page.locator('.nsblatt [data-a="fertig"]').click();
      if (name.startsWith('marsch') && w === 844) await page.screenshot({ path: path.join(ziel, `wahl-startblatt-profi-marschtempo-${w}.png`) });
      await starte(page);
      const t = await page.evaluate(([name]) => {
        const T = window.__takt, R = T.runde.R;
        if (name.includes('pause')) { const p = R.pausen[3] || R.pausen[R.pausen.length - 1]; return p.t; }
        return 0;
      }, [name]);
      const ziel_t = await page.evaluate(([wo, t]) => {
        const T = window.__takt, R = T.runde.R, n = wo ? R.noten.find(eval('(' + wo + ')')) : null;
        return n ? n.t : t;
      }, [wo ? wo.toString() : null, t]);
      await page.waitForFunction((g) => window.__takt.jetzt() >= g, ziel_t - (w > 1000 ? 1.6 : 1.0), { timeout: 60000 });
      await page.screenshot({ path: path.join(ziel, `${name}-${w}.png`) });
      await page.waitForFunction((g) => window.__takt.jetzt() >= g, ziel_t, { timeout: 60000 });
      await page.screenshot({ path: path.join(ziel, `${name}-${w}-b.png`) });
      await ctx.close();
    }
  }
}

(async () => {
  const browser = await chromium.launch();
  if (modus === 'profi') await profiFotos(browser); else if (modus === 'einstimmen') await einstimmenFotos(browser); else if (modus === 'ansage') await ansageFotos(browser); else if (modus === 'toene2') await toene2Fotos(browser); else if (modus === 'drehorgel') await drehorgelFotos(browser); else await toeneFotos(browser);
  await browser.close(); clearTimeout(WACHE);
})().catch((e) => { console.error(e); process.exit(1); });
