/* Durchspiel von Akt 1 und alle Räume */
const { test, expect } = require('@playwright/test');
const { stimmeHarfe } = require('./hilfen/harfe');
const { spieleKurbelFenster } = require('./hilfen/notenspiel');
const { ANFANG, R, aktEndeOrt, anfangsszeneDurchspielen, aufraeumen, ganzNeu, gespeichert, karte, legeZusammen, mitStand, neuesSpiel, nimm, ohneFehler, ordneKarten, ort, pultWeiter, sagt, stand, talk, text, titel } = require('./hilfen/basis');
/* ---------- Durchspiel von Akt 1, alle Räume, Ersatz der alten Prototyp-Tests (A10) ----------
   Das Durchspiel kennt keine Texte und keine Knotennamen: Es liest Orte, Ausgänge, Rätsel und Kombinationen aus den Daten (RAEUME, KOMBI, KARTE, KATALOG)
   und tippt die Orte jedes Raums in der Reihenfolge der Daten an, wie ein Kind, das alles ausprobiert. Die Reihenfolge der Räume ist die eines Kindes,
   das Tschaikowskis Bitte folgt: erst der Markt, dann der Buchladen, dann das Büro und das Arbeitszimmer (im Entwurf öffnet sich das Büro erst nach dem Markt). */
/* Fehler im Browser sammeln: Konsole und fehlende Dateien. Ausgenommen sind die Summen-Töne (audio/mel, kommen mit dem Strang medien; die Ansicht prüft
   sie mit einer Anfrage und zeigt ohne sie keinen Knopf) und die Aufnahmen der Texte (audio/vo, erst wenn ein Raum fertig ist; ohne sie wird gelesen). */
function konsoleUndDateien(page, fehler) {
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fehler.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400 && !/\/audio\/(mel|vo)\//.test(r.url())) fehler.push(r.status() + ' ' + r.url()); });
}
const platzhalterSprecher = page => page.evaluate(() => {
  // B und D fehlen noch in FIG (app.js) und WHO (data.js): Wunsch an die Integration
  if (!FIG.B) { FIG.B = ['buch', 'l']; WHO.B = ['📚', 'Buchhändler']; }
  if (!FIG.D) { FIG.D = ['drehorgel', 'l']; WHO.D = ['🎶', 'Drehorgelspieler']; }
});
const spielDaten = page => page.evaluate(() => JSON.parse(JSON.stringify({ R: RAEUME, K: KOMBI, KARTE, mel: KATALOG.melodien })));
const zustand = page => page.evaluate(() => ({ raum: W.z.raum, tasche: W.z.tasche.slice(), erledigt: { ...W.z.erledigt }, busy: W.busy, hand: W.z.hand }));
/* Kürzester Weg durch die Räume: Türen (ziel [raum, eingang]) und die Karte (jeder Raum mit Kartenausgang zu jedem Einstieg einer Station) */
function raumWeg(D, von, nach) {
  const kanten = r => D.R[r].orte.filter(o => o.art === 'ausgang').flatMap(o => o.ziel === 'karte'
    ? Object.entries(D.KARTE.stationen).filter(([, s]) => Array.isArray(s.einstieg)).map(([st, s]) => ({ nach: s.einstieg[0], ort: o.id, station: st, mit: o.mit }))
    : [{ nach: o.ziel[0], ort: o.id, mit: o.mit }]);
  const vor = new Map([[von, null]]), warte = [von];
  while (warte.length) { const r = warte.shift(); for (const k of kanten(r)) if (!vor.has(k.nach)) { vor.set(k.nach, { von: r, ...k }); warte.push(k.nach); } }
  if (!vor.has(nach)) throw new Error(`kein Weg von ${von} nach ${nach}`);
  const schritte = [];
  for (let r = nach; vor.get(r); r = vor.get(r).von) schritte.unshift(vor.get(r));
  return schritte;
}
/* Spielt die Antwort auf ein Antippen zu Ende: Sprechblasen, Gespräche (jede Antwort einmal, zuletzt die letzte), Rätsel (Lösung aus den Daten) */
async function spieleAus(page, D, o, gewaehlt) {
  for (let i = 0; i < 400; i++) {
    if (await page.locator('#p .pult').count()) { await amPultSpielen(page, D, o.id); continue; }
    if (await page.locator('.ov2.reihe').count()) { await ordneKarten(page, o); if (D.log) D.log.push('geordnet:' + o.id); continue; }
    if (await page.locator('.ov2.harfe').count()) { await stimmeHarfe(page); if (D.log) D.log.push('harfe gestimmt:' + o.id); continue; }
    if (await page.locator('.ov2.spielwahl').count()) { if (D.log) D.log.push('spielwahl'); await page.locator('.ov2.spielwahl [data-a="nein"]').click(); continue; } // A23: Klavier selbst spielen (freiwillig)
    if (await page.locator('#taktoeffne').count() && !D.gekurbelt) {   // Grischas Bitte: „Im Takt drehen“ öffnet die Kurbel der Drehorgel; das Kind kurbelt einmal ganz durch
      D.gekurbelt = true; await page.locator('#taktoeffne').click(); await page.locator('.ov2.notenspiel').waitFor();
      await spieleKurbelFenster(page); if (D.log) D.log.push('gekurbelt'); continue;
    }
    if (await page.locator('.ov2.notenspiel').count()) { await page.locator('.ov2.notenspiel [data-a="zu"]').first().click(); continue; }
    if (await page.locator('.ov2.aktende').count()) { if (D.log) D.log.push('aktende'); await page.locator('.ov2.aktende #aeweiter').click(); continue; }
    if (await page.locator('.ov2.dirigieren').count()) { await dirigiereAus(page, D); if (D.log) D.log.push('dirigiert'); continue; } // A24b
    if (await page.locator('.ov2.zuordnen').count()) { await ordneZuAus(page, D); if (D.log) D.log.push('zugeordnet'); continue; } // A24d
    if (await page.locator('.world.raetsel').count()) {
      const q = o.raetsel || (typeof o.folgt === 'string' ? await page.evaluate(f => { const x = RAEUME[W.z.raum].orte.find(t => t.id === f); return x && x.raetsel; }, o.folgt) : undefined); // folgt: Pips Frage nach dem Plakat
      if (await page.locator('#nx').count()) { await page.locator('#nx').click(); continue; } // nach „Richtig!“
      if (q && q.code) for (const k of String(q.ans)) await page.locator(`.keys [data-k="${k}"]`).click();
      else if (q && q.choice) await page.locator('#p .opt').filter({ hasText: q.a[0] }).first().click(); // die erste Antwort der Daten ist die richtige
      else if (q && q.passt) {
        const clips = await page.locator('.passt .kl [data-clip]').evaluateAll(l => l.map(b => b.dataset.clip));
        const n = clips.indexOf(D.mel[q.passt].ausschnitt);
        expect(n, 'der richtige Klang ist dabei').toBeGreaterThanOrEqual(0);
        await page.locator('.passt .kl .opt').nth(n).click();
      } else throw new Error('unbekanntes Rätsel an ' + o.id);
      await page.locator('#nx').waitFor();
      continue;
    }
    if (await page.locator('.ov2.karte').count()) { await page.keyboard.press('Escape'); continue; }
    const a = page.locator('.antw .opt');
    if (await a.count()) {
      const k = await page.evaluate(() => W.gespraech ? W.z.raum + '.' + W.gespraech.ort + ':' + W.gespraech.knoten : '');
      const texte = await a.allTextContents();
      let n = texte.findIndex(t => !gewaehlt.has(k + ':' + t));
      if (n < 0) {
        // alles hier schon gewählt: eine Antwort, hinter der (laut Daten) noch eine neue Antwort wartet; sonst die letzte
        n = await page.evaluate(([texte, schon]) => {
          const g = W.gespraech, o = WELT.ort(RAEUME, W.z.raum, g.ort), opt = WELT.knoten(WELT.klon(W.z), RAEUME, g.ort, g.knoten).optionen;
          for (let i = 0; i < opt.length; i++) {
            const w = o.knoten[g.knoten].optionen[opt[i].i].weiter; if (!w || !o.knoten[w]) continue;
            const pre = W.z.raum + '.' + g.ort + ':' + w + ':'; // die gewählten Texte tragen die Nummer der Antwort („1. …“)
            const neu = WELT.knoten(WELT.klon(W.z), RAEUME, g.ort, w).optionen.some(x => !schon.some(t => t.startsWith(pre) && t.endsWith(x.text)));
            if (neu) return texte.findIndex(t => t.endsWith(opt[i].text));
          }
          return -1;
        }, [texte, [...gewaehlt]]);
        if (n < 0) n = texte.length - 1;
      }
      gewaehlt.add(k + ':' + texte[n]);
      await a.nth(n).click();
      await expect(page.locator('.antw')).toHaveCount(0);
      continue;
    }
    if (await page.locator('#nx').count()) { await page.locator('#nx').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(30); continue; }
    if (!(await page.evaluate(() => W.busy))) return;
    await page.waitForTimeout(40);
  }
  throw new Error('die Antwort an ' + o.id + ' endet nicht');
}
/* Dirigentenpult wie ein Kind mit der Tastatur: je Durchgang die Regler auf das Ziel der Daten, dann „So dirigiere ich!“ (A24b) */
async function dirigiereAus(page, D) {
  for (let n = 0; n < 6 && (await page.locator('.ov2.dirigieren').count()); n++) {
    const d = await page.evaluate(() => { const o = RAEUME[W.z.raum].orte.find(o => o.raetsel && o.raetsel.dirigieren && WELT.sichtbar(W.z, o)); const x = WELT.dirigieren(W.z, RAEUME, o.id, KATALOG); return o.raetsel.durchgaenge[x.durchgang].ziel; });
    for (const art of ['tempo', 'laut']) {
      const r = page.locator('#dr-' + art); await r.focus();
      for (let i = 0; i < 8 && +(await r.inputValue()) !== d[art][0]; i++) await page.keyboard.press(+(await r.inputValue()) < d[art][0] ? 'ArrowRight' : 'ArrowLeft');
    }
    await page.locator('#dpruef').click();
    await page.waitForTimeout(150);
  }
  await expect(page.locator('.ov2.dirigieren')).toHaveCount(0);
}
/* Zuordnen aus den Daten (passt je Paar), dann „Passt das so?“ (A24d) */
async function ordneZuAus(page, D) {
  const paare = await page.evaluate(() => { const o = RAEUME[W.z.raum].orte.find(o => o.raetsel && o.raetsel.zuordnen && WELT.sichtbar(W.z, o)); return o.raetsel.paare.map(p => [p.id, p.passt]); });
  for (const [id, passt] of paare) await page.locator('#zw-' + id).selectOption(passt);
  await page.locator('#zpruef').click();
  await expect(page.locator('.ov2.zuordnen')).toHaveCount(0);
}
/* Geht in den Raum ziel: Türen antippen (mit dem nötigen Gegenstand), über die Karte fahren */
async function geheNach(page, D, ziel) {
  for (const s of raumWeg(D, (await zustand(page)).raum, ziel)) {
    const z = await zustand(page);
    if (s.mit && z.tasche.includes(s.mit) && z.hand !== s.mit) { await nimm(page, s.mit); if (D.log) D.log.push('hand:' + s.mit); }
    await ort(page, s.ort).click();
    if (s.station) {
      await karte(page).waitFor();
      await karte(page).locator(`button[data-st="${s.station}"]`).click();
    }
    await expect(titel(page), `${z.raum} → ${s.nach}`).toContainText(D.R[s.nach].titel);
    await aufraeumen(page);
  }
}
/* Tippt jeden sichtbaren Ort des Raums in der Reihenfolge der Daten an (Ausgänge nicht), mit dem passenden Gegenstand, und spielt die Antwort aus */
async function erkunde(page, D, gewaehlt) {
  const raum = (await zustand(page)).raum;
  for (const o of D.R[raum].orte) {
    if (o.art === 'ausgang') continue;
    const z = await zustand(page), k = raum + '.' + o.id;
    if (z.raum !== raum || !(await ort(page, o.id).count())) continue;
    if ((o.art === 'gegenstand' || o.art === 'raetsel') && z.erledigt[k]) continue;
    if (D.ueberspringe === k) continue; // dieser Ort kommt erst später (Durchspiel: erst „Ich weiß es noch nicht“ am Pult)
    if (o.mit && z.tasche.includes(o.mit) && !z.erledigt[k] && z.hand !== o.mit) { await nimm(page, o.mit); if (D.log) D.log.push('hand:' + o.mit); }
    await ort(page, o.id).click();
    await spieleAus(page, D, o, gewaehlt);
  }
}
/* Fügt zusammen, was laut KOMBI zusammengehört und in der Tasche liegt */
async function kombiniere(page, D) {
  for (const k of D.K) {
    const z = await zustand(page), teile = k.stuecke ? k.stuecke.map(s => s.gegenstand) : [k.a, k.b];
    if (!teile.every(t => z.tasche.includes(t))) continue;
    if (k.stuecke) await legeZusammen(page, k.id); // ansehen, zusammensetzen
    else continue; // Kombinationen zweier Gegenstände gibt es seit K23 nicht mehr in der Leiste
    await aufraeumen(page);
    expect((await zustand(page)).tasche, 'Kombination ' + teile.join('+')).toContain(k.ergibt);
    if (D.log) D.log.push('zusammengesetzt');
  }
}
/* Am Notenpult wie ein Kind: summen, vorspielen lassen, dann die Frage. Kennt es den Namen, nennt es ihn; sonst einmal ein anderes bekanntes Stück
   (Vergleich), dann „Ich weiß es noch nicht“. Alles aus den Daten (WELT.pult). */
async function amPultSpielen(page, D, id) {
  const q = D.R[(await zustand(page)).raum].orte.find(x => x.id === id).raetsel;
  await pultWeiter(page);
  await page.locator('[data-p="summen"]').click(); D.log.push('summen');
  await page.locator('[data-p="weiter"]').click(); await pultWeiter(page); D.log.push('vorspielen');
  await page.locator('#pknoepfe [data-p]').first().click(); await pultWeiter(page);
  const ids = await page.locator('#pknoepfe [data-p]').evaluateAll(l => l.map(b => b.dataset.p));
  if (ids.includes(q.benennen)) { await page.locator(`[data-p="${q.benennen}"]`).click(); D.log.push('richtig'); await pultWeiter(page); return; }
  const anders = ids.find(x => x !== 'nochmal' && x !== 'spaeter');
  if (anders && !D.log.includes('falsch')) { await page.locator(`[data-p="${anders}"]`).click(); D.log.push('falsch'); await pultWeiter(page); await page.locator('#pknoepfe [data-p]').first().click(); await pultWeiter(page); }
  await page.locator('[data-p="spaeter"]').click(); D.log.push('spaeter'); await pultWeiter(page);
  await expect(page.locator('#p .pult')).toHaveCount(0);
}

test.describe('Durchspiel und alle Räume (A10)', () => {
  test('Akt 1 vom Start über beide Notenblätter bis zum Aktende, wie ein Kind (Daten statt Texte)', async ({ page }) => {
    test.setTimeout(600000);
    const fehler = ohneFehler(page);
    konsoleUndDateien(page, fehler);
    await ganzNeu(page);
    await platzhalterSprecher(page);
    await anfangsszeneDurchspielen(page);
    // Zehn-Uhr-Tor (K18): nach der Anfangsszene ist die Tür zum Büro noch zu, erst der Markt öffnet sie
    const tor = await page.evaluate(() => { const o = RAEUME[W.z.raum].orte.find(x => x.art === 'ausgang' && Array.isArray(x.ziel) && x.ziel[0] === 'buero'); return o ? WELT.ausloesen(WELT.klon(W.z), RAEUME, o.id).art : null; });
    if (tor) expect(tor, 'Büro vor dem Markt').toBe('gesperrt');
    const D = await spielDaten(page), gewaehlt = new Set(), besucht = [];
    D.log = [];
    // der Ort, an dem das Kind den Namen des Stücks auf dem Pult erfährt (nennt), kommt erst nach „Ich weiß es noch nicht“
    const pultMel = Object.values(D.R).flatMap(r => r.orte).find(o => o.raetsel && o.raetsel.benennen).raetsel.benennen;
    const namensOrt = Object.entries(D.R).flatMap(([r, x]) => x.orte.map(o => [r, o])).find(([, o]) => o.art === 'hoeren' && o.nennt && o.melodie === pultMel);
    D.ueberspringe = namensOrt[0] + '.' + namensOrt[1].id;
    const reihe = ['markt', 'buchladen_aussen', 'buchladen', 'theater_aussen', 'foyer', 'buero', 'arbeitszimmer'];
    for (const r of reihe) expect(D.R[r], r).toBeTruthy();
    for (let runde = 0; runde < 6 && !(await page.evaluate(() => AKTE.find(a => a.akt === 1).ziel(W.z))); runde++) {
      await erkunde(page, D, gewaehlt); // auch der Startraum nach der Anfangsszene
      for (const r of reihe) {
        if (await page.evaluate(() => AKTE.find(a => a.akt === 1).ziel(W.z))) break;
        await geheNach(page, D, r);
        besucht.push(r);
        await erkunde(page, D, gewaehlt);
        await kombiniere(page, D);
      }
      // das lose Plakat (B11): erst mit der Suche nach Blatt 2; Einrollen, Pips Frage (folgt) und zurück auf den Platz spielt erkunde aus
      if (!(await page.evaluate(() => AKTE.find(a => a.akt === 1).ziel(W.z))) && await page.evaluate(() => W.z.flaggen.blatt2_suche && !W.z.flaggen.plakat_frage)) {
        await geheNach(page, D, 'theater_aussen');
        if (await ort(page, 'plakat_lose').count()) { await geheNach(page, D, 'plakatwand'); besucht.push('plakatwand'); await erkunde(page, D, gewaehlt); await kombiniere(page, D); }
      }
      if (D.log.includes('spaeter')) D.ueberspringe = null; // jetzt darf das Kind den Namen erfahren
    }
    expect(await page.evaluate(() => AKTE.find(a => a.akt === 1).ziel(W.z)), 'Ziel erreicht; ' + D.log.join(' ') + ' | ' + JSON.stringify(await page.evaluate(() => ({ t: W.z.tasche, h: W.z.hand, f: Object.keys(W.z.flaggen).filter(k => /blatt|buch|album|plakat|suche|ende/.test(k)), e: Object.keys(W.z.erledigt) })))).toBe(true);
    await aufraeumen(page);
    // Aktende (K24): der Ort mit akt_ende (Daten) zeigt den Abschluss von Akt 1; danach bleibt das Spiel offen
    const ende = await aktEndeOrt(page, 1); // ein Ausgang oder eine Reaktion mit akt_ende (Daten)
    expect(ende, 'ein Ort mit akt_ende').toBeTruthy();
    // die Bedingung des Aktendes (Daten, etwa Tschaikowskis Dank nach dem letzten Blatt) erspielen: weiter erkunden, bis sie gilt
    for (let runde = 0; runde < 2 && !(await page.evaluate(w => w.every(f => W.z.flaggen[f]), ende.wenn)); runde++)
      for (const r of reihe) { if (await page.evaluate(w => w.every(f => W.z.flaggen[f]), ende.wenn)) break; await geheNach(page, D, r); await erkunde(page, D, gewaehlt); }
    expect(await page.evaluate(w => w.every(f => W.z.flaggen[f]), ende.wenn), 'Bedingung des Aktendes').toBe(true);
    await geheNach(page, D, ende.raum);
    await ort(page, ende.id).click();
    await spieleAus(page, D, D.R[ende.raum].orte.find(o => o.id === ende.id), gewaehlt);
    expect(D.log, 'Abschluss gezeigt').toContain('aktende');
    expect(D.log, 'Grischas Bitte: die Drehorgel gekurbelt').toContain('gekurbelt');
    expect(await page.evaluate(() => W.busy)).toBe(false);
    const s = await gespeichert(page);
    // die Blätter, ohne die das Ziel von Akt 1 nicht gilt (seit Akt 2 gibt es mehr Blätter in KOMBI)
    const akt1Blaetter = await page.evaluate(() => { const alle = KOMBI.filter(k => k.stuecke).map(k => k.id), Z = AKTE.find(a => a.akt === 1).ziel; return alle.filter(b => !Z({ ...W.z, blaetter: alle.filter(x => x !== b) })); });
    expect(akt1Blaetter.length).toBeGreaterThan(0);
    for (const b of akt1Blaetter) expect(s.blaetter, b).toContain(b);
    for (const k of reihe.flatMap(r => D.R[r].orte.filter(o => o.raetsel && o.raetsel.reihenfolge).map(o => o.id))) expect(D.log, 'geordnet: ' + k).toContain('geordnet:' + k); // die Reihenfolge-Rätsel in den Räumen von Akt 1
    // die Melodien der Hören-Orte in den Räumen von Akt 1 (Akt 2 bringt weitere in den Katalog)
    const akt1Mel = [...new Set(reihe.flatMap(r => D.R[r].orte.filter(o => o.art === 'hoeren' && o.melodie && !(o.akt >= 3)).map(o => o.melodie)))];
    expect(akt1Mel.length).toBeGreaterThan(0);
    for (const m of akt1Mel) expect(s.flaggen['gehoert:' + m], m).toBe(true);
    expect(besucht.indexOf('markt')).toBeLessThan(besucht.indexOf('buero'));
    // der neue Weg (K20, A17): zusammensetzen, am Pult summen und vorspielen, erst „noch nicht“ (mit Vergleich), dann richtig
    const L = D.log.join(' ');
    expect(L, L).toMatch(/zusammengesetzt.*summen.*vorspielen.*falsch.*spaeter.*summen.*vorspielen.*richtig/);
    // Tasche und Hand (A20): der Schlüssel und das Blatt kamen über die Hand an ihren Ort, aus den Daten (mit)
    // die erledigten Orte mit mit und nimmt (Akt 2 hat weitere in denselben Räumen, etwa ein drittes Pult)
    const erl = await page.evaluate(() => Object.keys(W.z.erledigt));
    const mits = [...new Set(reihe.flatMap(r => D.R[r].orte.filter(o => o.mit && o.nimmt && erl.includes(r + '.' + o.id))).map(o => o.mit))];
    expect(mits.length).toBeGreaterThanOrEqual(2);
    for (const m of mits) expect(L, 'in die Hand: ' + m).toContain('hand:' + m);
    expect(L.indexOf('hand:' + (await page.evaluate(() => KOMBI.find(k => k.stuecke).ergibt))), 'das Blatt nach dem Zusammensetzen').toBeGreaterThan(L.indexOf('zusammengesetzt'));
    expect(fehler).toEqual([]);
  });

  test('alle sieben Räume: jeder Ort lässt sich antippen, ohne Fehler im Browser; gesperrte Orte nennen ihren eigenen Sperrgrund', async ({ page }) => {
    test.setTimeout(300000);
    const fehler = ohneFehler(page);
    konsoleUndDateien(page, fehler);
    await mitStand(page, null);
    const D = await spielDaten(page);
    expect(Object.keys(D.R).length).toBeGreaterThanOrEqual(7);
    const allgemein = 'Das geht noch nicht.';
    let gesperrt = 0, orte = 0;
    const AKT1 = ['markt', 'buchladen_aussen', 'buchladen', 'theater_aussen', 'foyer', 'buero', 'arbeitszimmer']; // die Räume von Akt 2 prüft der Durchspiel-Test von A24
    for (const raum of AKT1) {
      const eingang = Object.values(D.R[raum].eingaenge)[0];
      const neu = async () => {
        await mitStand(page, stand({ raum, pos: eingang, tasche: ['karte'], flaggen: ANFANG }));
        await page.locator('#weltgo').click();
        await page.locator('#sc').waitFor();
        await platzhalterSprecher(page);
        await aufraeumen(page);
      };
      await neu();
      const ids = await page.locator('#spl [data-id]').evaluateAll(l => l.map(e => e.dataset.id));
      expect(ids.length, raum).toBeGreaterThan(0);
      for (const id of ids) {
        if ((await zustand(page)).raum !== raum) await neu();
        if (!(await ort(page, id).count())) continue;
        const o = D.R[raum].orte.find(x => x.id === id);
        const art = await page.evaluate(i => WELT.ausloesen(WELT.klon(W.z), RAEUME, i, undefined, Math.random, HAND_SAETZE).art, id);
        await ort(page, id).click();
        orte++;
        if (art === 'gesperrt') {
          gesperrt++;
          await talk(page).waitFor();
          expect(o.sperrgrund, `${raum}.${id} hat einen eigenen Sperrgrund`).toBeTruthy();
          await expect(sagt(page), `${raum}.${id}`).toContainText(text(o.sperrgrund));
          await expect(sagt(page)).not.toContainText(allgemein);
        }
        await aufraeumen(page);
      }
    }
    expect(orte).toBeGreaterThan(30);
    expect(gesperrt).toBeGreaterThan(0);
    expect(fehler).toEqual([]);
  });

  /* übernommen aus prototyp.spec.js, an die neue Welt angepasst */
  test('nach einem Raumwechsel durch eine Tür und nach der Reise hat der erste Ort den Fokus', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).locator('button[data-st="theater"]').click();
    await expect(titel(page)).toContainText(R.theater_aussen.titel);
    await expect(page.locator('#spl [data-id]').first()).toBeFocused();
    const tuer = await page.evaluate(() => RAEUME.theater_aussen.orte.find(o => o.art === 'ausgang' && Array.isArray(o.ziel)).id);
    await ort(page, tuer).click();
    await expect(titel(page)).not.toContainText(R.theater_aussen.titel);
    await expect(page.locator('#spl [data-id]').first()).toBeFocused();
  });

  /* „Welches Stück passt?“ im kleinen Querformat: seit K20 ersetzt durch den Ablauf am Notenpult im Querformat (Tests „Notenpult (A17a)“) */

});
