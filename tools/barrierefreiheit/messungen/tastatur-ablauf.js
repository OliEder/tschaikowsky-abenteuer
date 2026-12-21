"use strict";
/* Lässt sich der Anfang von Akt 1 nur mit der Tastatur spielen? Ein Ablauf mit echten Tastendrücken (page.keyboard), ohne Maus:
   Startseite → „Los geht’s“ → Spielerwahl → Anfangsszene (Sprechblasen mit Enter, Antworten mit Ziffer oder Tab) → freier Raum: einen Ort per Tab erreichen und ansprechen → Gespräch →
   Tasche (Taste T), Fenster mit Escape schließen (wohin geht der Fokus?) → Notizbuch (N) mit Reitern (Pfeile) → Karte. Danach je Rätselart ein Lauf mit der Tastatur (Hilfen der Browser-Tests).
   Gezählt wird, wie oft Tab nötig war, wo der Fokus landet und ob ein Schritt scheitert. */
const { neuerKontext } = require('../lauf');
const { startseite, imRaum, raetselOrt, notenspielIm } = require('../zustaende');
const H = require('../../../tests/e2e/hilfen/basis');
const FOKUS = () => { const e = document.activeElement; if (!e || e === document.body) return 'body'; const n = e.getAttribute('aria-label') || (e.textContent || '').trim().slice(0, 40) || e.id || e.tagName; return (e.closest('[role=dialog]') ? '[Fenster] ' : '') + e.tagName.toLowerCase() + ' „' + n + '“'; };
async function tabZu(page, regex, max = 40) {
  for (let i = 1; i <= max; i++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(30);
    const f = await page.evaluate(FOKUS);
    if (regex.test(f)) return { tabs: i, fokus: f };
  }
  return { tabs: null, fokus: await page.evaluate(FOKUS) };
}
module.exports = async function (browser) {
  const ablauf = [];
  const log = (schritt, ok, text) => { ablauf.push({ schritt, ok, ergebnis: text }); };
  const ctx = await neuerKontext(browser, {}); const page = await ctx.newPage();
  const fehler = []; page.on('pageerror', e => fehler.push(e.message));
  try {
    await startseite(page, { auto: false });
    let r = await tabZu(page, /Los geht/); log('Startseite: Tab bis „Los geht’s“', !!r.tabs, `${r.tabs} Mal Tab; Fokus: ${r.fokus}`);
    await page.keyboard.press('Enter'); await page.waitForTimeout(600);
    log('Spielerwahl: Fokus nach dem Öffnen', /Fenster/.test(await page.evaluate(FOKUS)), await page.evaluate(FOKUS));
    r = await tabZu(page, /Mädchen/, 6); log('Spielerwahl: Tab zu „Mädchen“', !!r.tabs, `${r.tabs} Mal Tab`);
    await page.keyboard.press('Enter'); await page.waitForTimeout(800);
    log('Anfangsszene: Fokus nach Wahl', true, await page.evaluate(FOKUS));
    // Sätze weiter mit Enter
    let n = 0; const folge = [];
    for (; n < 30; n++) { if (await page.locator('.antw .opt').count()) break; folge.push(await page.evaluate(FOKUS)); await page.keyboard.press('Enter'); await page.waitForTimeout(250); }
    log('Anfangsszene: Sätze mit Enter weiter', await page.locator('.antw .opt').count() > 0, `${n} Mal Enter bis zu den Antworten; Fokus in den Schritten: ${[...new Set(folge)].join(' | ')}`);
    log('Antworten: Fokus beim Erscheinen', /opt|Antwort|1\./.test(await page.evaluate(FOKUS)), await page.evaluate(FOKUS));
    // bis die Szene zu Ende ist: Antwort mit Ziffer 1, sonst Enter
    for (let k = 0; k < 60; k++) {
      const busy = await page.evaluate(() => W.busy || !!W.gespraech);
      if (!busy) break;
      if (await page.locator('.antw .opt').count()) await page.keyboard.press('1'); else await page.keyboard.press('Enter');
      await page.waitForTimeout(250);
    }
    log('Anfangsszene bis zum Ende nur mit Tastatur', await page.evaluate(() => !W.busy && !W.gespraech && W.z.flaggen.pip_da), 'Flagge pip_da: ' + await page.evaluate(() => !!W.z.flaggen.pip_da) + '; Fokus: ' + await page.evaluate(FOKUS));
    log('Freier Raum: Fokus nach der Szene', true, await page.evaluate(FOKUS));
    // einen Ort per Tab erreichen und ansprechen (Raum „Foyer“: Tschaikowski)
    r = await tabZu(page, /Hausplan|Büro/, 40); log('Raum: Tab bis zu einem Ort („Hausplan“ oder „Tür zum Büro“)', !!r.tabs, `${r.tabs} Mal Tab`);
    await page.keyboard.press('Enter'); await page.waitForTimeout(800);
    log('Ort angesprochen (Enter): beginnt ein Gespräch', await page.evaluate(() => W.busy || !!W.gespraech), 'Fokus: ' + await page.evaluate(FOKUS));
    for (let k = 0; k < 80 && await page.evaluate(() => W.busy || !!W.gespraech); k++) { if (await page.locator('.antw .opt').count()) await page.keyboard.press('1'); else await page.keyboard.press('Enter'); await page.waitForTimeout(200); }
    log('Gespräch zu Ende, Fokus danach', true, await page.evaluate(FOKUS));
    // Tasche
    const hat = await page.evaluate(() => !!document.getElementById('tasche'));
    if (hat) {
      await page.keyboard.press('t'); await page.waitForTimeout(500);
      log('Tasche mit Taste T geöffnet', await page.locator('.ov2.tasche').count() > 0, 'Fokus: ' + await page.evaluate(FOKUS));
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      log('Escape schließt die Tasche, Fokus danach', await page.locator('.ov2.tasche').count() === 0, await page.evaluate(FOKUS));
    } else log('Tasche', false, 'noch keine Tasche in der Leiste');
    // Notizbuch
    await page.keyboard.press('n'); await page.waitForTimeout(600);
    const offen = await page.locator('.ov2.notizbuch').count() > 0;
    log('Notizbuch mit Taste N geöffnet', offen, 'Fokus: ' + await page.evaluate(FOKUS));
    if (offen) {
      const reiter = [];
      for (let k = 0; k < 6; k++) { reiter.push(await page.evaluate(() => (document.querySelector('.ov2.notizbuch [aria-selected="true"]') || {}).textContent)); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); }
      log('Notizbuch: Reiter mit Pfeil rechts', new Set(reiter).size >= 3, [...new Set(reiter)].map(x => (x || '').trim()).join(' → '));
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      log('Escape schließt das Notizbuch, Fokus danach', await page.locator('.ov2.notizbuch').count() === 0, await page.evaluate(FOKUS));
    }
  } catch (e) { log('Abbruch', false, e.message.split('\n')[0]); }
  await ctx.close();
  // Rätselarten nur mit der Tastatur
  const raetsel = {};
  const puzzle = require('../../../tests/e2e/hilfen/puzzle'), harfe = require('../../../tests/e2e/hilfen/harfe'), NS = require('../../../tests/e2e/hilfen/notenspiel');
  const lauf = async (name, fn) => { const c = await neuerKontext(browser, {}), p = await c.newPage(); const t0 = Date.now(); try { raetsel[name] = { ok: true, ...(await fn(p)), sekunden: Math.round((Date.now() - t0) / 1000) }; } catch (e) { raetsel[name] = { ok: false, fehler: e.message.split('\n')[0] }; } await c.close(); };
  await lauf('Notenblatt-Puzzle: nur Tastatur (Pfeile, R, Enter)', async (p) => { const { stand, ANFANG, ansehenG, klickSchutzVorbei } = H; await p.goto('/index.html'); const k = await p.evaluate(() => KOMBI.find(x => x.id === 'b2')); await p.evaluate(([w]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, [stand({ tasche: ['karte', ...k.stuecke.map(s => s.gegenstand)], flaggen: { ...ANFANG } })]); await p.reload(); await p.locator('#weltgo').click(); await p.locator('#sc').waitFor(); await klickSchutzVorbei(p); await ansehenG(p, k.stuecke[0].gegenstand); await p.locator('.ov2.ansicht [data-a="legen"]').click(); await p.locator('.ov2.legen').waitFor(); const z = await puzzle.loesePuzzle(p, { art: 'tastatur' }); return { zuege: z }; });
  await lauf('Notenspiel Triangel: Runde mit Leertaste', async (p) => { const M = await notenspielIm(p, 'triangel', { uebung: true }); await p.locator('.ov2.notenspiel .nsblatt [data-a="los"]').click(); await H.klickSchutzVorbei(p); await NS.ueberUebung(p); const ph = await NS.spieleRunde(p, { art: 'tastatur' }); return { phaseAmEnde: ph }; });
  await lauf('Ordnen: Karten mit Pfeiltasten', async (p) => { await raetselOrt(p, 'karten', '.ov2.reihe'); const o = await p.evaluate(() => { for (const r of Object.values(RAEUME)) for (const x of r.orte) if (!(x.akt >= 3) && x.raetsel && x.raetsel.karten) return x; }); await H.ordneKarten(p, o); return {}; });
  await lauf('Harfe stimmen: Auswahl und Knöpfe mit Tastatur erreichbar', async (p) => { await imRaum(p, 'instrumentenbauer', { blatt5_benannt: true }); await p.evaluate(() => { W.busy = true; reihenfolge('saiten'); }); await p.locator('.ov2.harfe').waitFor(); await p.locator('.ov2.harfe #harfe g.saite').first().waitFor(); const stationen = []; for (let i = 0; i < 25; i++) { await p.keyboard.press('Tab'); stationen.push(await p.evaluate(FOKUS)); } return { stationen: [...new Set(stationen)] }; });
  await lauf('Kurbeln im Takt: vier Pfeiltasten', async (p) => { await notenspielIm(p, 'drehorgel', { uebung: true }); const M = NS; await M.merkeKurbel(p); await M.kurbelBisLauf(p); const [I, nT] = await p.evaluate(() => [window.__takt.kurbel.I, window.__takt.kurbel.nT]); await M.kurbeln(p, { plan: M.planAus(Array(nT).fill(I)), nachher: 3500 }); return { takte: nT }; });
  return { ablauf, raetsel, seitenfehler: fehler };
};
