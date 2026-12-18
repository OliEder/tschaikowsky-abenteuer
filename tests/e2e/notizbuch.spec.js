/* Notizbuch: Seiten, Reiter, Tastatur, Buch */
const { test, expect } = require('@playwright/test');
const { anfangVon } = require('./hilfen/notenspiel');
const { ANFANG, KAT, MEL_CLIPS, R, S, fehltDatei, imAbschnitt, karte, klickSchutzVorbei, marktStand, mitStand, mitTon, neuesSpiel, ohneFehler, ort, sagt, spricht, stand, talk, titel } = require('./hilfen/basis');

/* ---------- Notizbuch (A6b) ---------- */
test.describe('Notizbuch', () => {
  const nbk = page => page.locator('#nbbtn');
  const nb = page => page.locator('.ov2.notizbuch');
  const reiter = (page, id) => page.locator(`.ov2.notizbuch [data-t="${id}"]`);
  const imNotizbuch = page => page.evaluate(() => !!document.activeElement.closest('.ov2.notizbuch'));
  const gehoert = (...ids) => Object.fromEntries(ids.map(i => ['gehoert:' + i, true]));
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
  }

  test('der Knopf ist sichtbar, beschriftet, erreichbar und öffnet das Fenster mit seinen Lesezeichen (Reitern)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await neuesSpiel(page);
    await expect(nbk(page)).toBeVisible();
    await expect(nbk(page)).toHaveAccessibleName('Notizbuch öffnen');
    const b = await nbk(page).boundingBox();
    expect(b.width).toBeGreaterThanOrEqual(44);
    expect(b.height).toBeGreaterThanOrEqual(44);
    await expect(nb(page)).toHaveCount(0);
    await nbk(page).click();
    await expect(nb(page)).toBeVisible();
    await expect(nb(page)).toHaveAttribute('role', 'dialog');
    await expect(nb(page)).toHaveAttribute('aria-modal', 'true');
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    // Lesezeichen des Entwurfs: Gelernt, Melodien, Instrumente, (Notenblätter, sobald kern sie liefert), Fragen
    const ids = await nb(page).locator('[role="tablist"] [role="tab"]').evaluateAll(l => l.map(e => e.dataset.t));
    expect(ids.filter(x => x !== 'notenblaetter')).toEqual(['gelernt', 'melodien', 'instrumente', 'fragen']);
    await expect(reiter(page, 'melodien')).toHaveAttribute('aria-selected', 'true');
    await expect(reiter(page, 'gelernt')).toHaveAttribute('aria-selected', 'false');
    await expect(nb(page).locator('[role="tabpanel"]')).toContainText('Noch keine Melodie');
    expect(await imNotizbuch(page)).toBe(true);
    expect(fehler).toEqual([]);
  });

  test('der Knopf ist mit der Tastatur erreichbar (Enter öffnet)', async ({ page }) => {
    await neuesSpiel(page);
    await nbk(page).focus();
    await page.keyboard.press('Enter');
    await expect(nb(page)).toBeVisible();
  });

  test('nach der Drehorgel: Melodie ohne Namen mit Notenbild, Zähler am Reiter, Escape schließt und der Fokus kehrt zurück', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitTon(page, marktStand(), true);
    await ort(page, 'drehorgel').click();
    await spricht(page);
    await nbk(page).click();
    await expect(reiter(page, 'melodien')).toContainText('(1)');
    const inh = nb(page).locator('[role="tabpanel"]');
    // seit K20 nennt die Drehorgel den Namen selbst (nennt:true); ohne nennt stünde „Eine Melodie …“ ohne Namen
    const d = await page.evaluate(() => ({ nennt: RAEUME.markt.orte.find(o => o.id === 'drehorgel').nennt === true, m: KATALOG.melodien.marsch }));
    await expect(inh).toContainText(d.nennt ? d.m.name : 'Eine Melodie ' + d.m.fundort);
    await expect(inh.locator('svg.noten')).toHaveCount(1);
    await expect(inh.locator('svg.noten ellipse')).toHaveCount(anfangVon(KAT.melodien.marsch).toene);   // der Anfang der Melodie (anfang Takte), nicht die ganze lange Fassung
    // seit K26 gehören Klänge an ihren Ort: im Notizbuch kein Anhören einer Aufnahme, nur Summen
    await expect(inh.locator(MEL_CLIPS)).toHaveCount(0);
    const sv = await inh.locator('svg.noten').boundingBox();
    expect(sv.height).toBeGreaterThanOrEqual(80);
    await page.keyboard.press('Escape');
    await expect(nb(page)).toHaveCount(0);
    await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    await expect(nbk(page)).toBeFocused();
    expect(fehler).toEqual([]);
  });

  test('mit dem Namen (kennt) zeigt das Notizbuch den Namen', async ({ page }) => {
    await starte(page, marktStand({ flaggen: { ...gehoert('marsch'), 'kennt:marsch': true } }));
    await nbk(page).click();
    await expect(nb(page).locator('[role="tabpanel"]')).toContainText(KAT.melodien.marsch.name);
    await expect(nb(page).locator('[role="tabpanel"]')).not.toContainText('Eine Melodie');
  });

  test('kein Anhören einer Aufnahme (K26: Klänge gehören an ihren Ort); „Ich summe es“ spielt die Summen-Fassung', async ({ page }) => {
    await mitTon(page, marktStand({ flaggen: gehoert('marsch') }), false);
    await nbk(page).click();
    await expect(nb(page).locator(MEL_CLIPS)).toHaveCount(0);
    await expect(nb(page)).not.toContainText('Anhören');
    await nb(page).locator(`[data-clip="${S('marsch')}"]`).click();
    expect(decodeURI(await page.evaluate(() => mu.src))).toContain('audio/' + S('marsch') + '.mp3');
  });

  test('Summen: ohne Datei gibt es keinen Knopf, mit Datei erscheint er', async ({ page }) => {
    const summen = KAT.melodien.marsch.summen;
    await fehltDatei(page, 'audio/' + summen + '.mp3'); // die Summen-Datei fällt gezielt aus
    await starte(page, marktStand({ flaggen: gehoert('marsch') }));
    await nbk(page).click();
    await expect(nb(page).locator('.mel svg.noten')).toHaveCount(1);
    await page.waitForTimeout(600);
    await expect(nb(page).locator(`[data-clip="${summen}"]`)).toHaveCount(0);
    await page.keyboard.press('Escape');
    // jetzt liegt die Datei da (die echte Datei; neue Seite, damit nichts zwischengespeichert ist)
    await page.unrouteAll();
    await starte(page, marktStand({ flaggen: gehoert('marsch') }));
    await nbk(page).click();
    await expect(nb(page).locator(`[data-clip="${summen}"]`)).toHaveCount(1);
    await expect(nb(page).locator(`[data-clip="${summen}"]`)).toHaveText(/summe/i);
  });

  test('Gelernt und Fragen: nach dem Kalender steht der Satz unter Gelernt und die Schloss-Frage unter Fragen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand());
    await ort(page, 'kalender').click();
    await spricht(page);
    await nbk(page).click();
    await reiter(page, 'gelernt').click();
    await expect(reiter(page, 'gelernt')).toHaveAttribute('aria-selected', 'true');
    // vorher schon gelernt: was ein alter Stand mit WELT.migriere bekommt (seit K18 auch die Anfangsszene)
    const n = await page.evaluate(() => Object.keys(W.z.flaggen).filter(f => f.startsWith('gelernt:') && KATALOG.wissen[f.slice(8)]).length);
    expect(n).toBeGreaterThanOrEqual(1);
    await expect(reiter(page, 'gelernt')).toContainText(`(${n})`);
    await expect(nb(page).locator('[role="tabpanel"]')).toContainText('Kalender');
    await expect(nb(page).locator('[role="tabpanel"] li')).toHaveCount(n);
    await expect(nb(page).locator('[role="tabpanel"] li').filter({ hasText: 'Kalender' })).toHaveCount(1);
    await reiter(page, 'fragen').click();
    // seit K32 hat der Katalog keine festen Fragen mehr (KATALOG.fragen ist leer): Der Reiter sagt es; gäbe es welche, stünde die erste dort
    const frage = await page.evaluate(() => (KATALOG.fragen || []).map(q => q.text)[0] || null);
    await expect(nb(page).locator('[role="tabpanel"]')).toContainText(frage || 'Gerade keine offenen Fragen');
    await reiter(page, 'melodien').click();
    await expect(nb(page).locator('[role="tabpanel"]')).toContainText('Noch keine Melodie');
    expect(await imNotizbuch(page)).toBe(true); // der Fokus bleibt beim Wechsel im Fenster
    expect(fehler).toEqual([]);
  });

  test('Pfeiltasten wechseln die Reiter im Kreis, die Tabelle der Aria-Zustände stimmt', async ({ page }) => {
    await neuesSpiel(page);
    await nbk(page).click();
    await expect(reiter(page, 'melodien')).toBeFocused();
    const ids = await nb(page).locator('[role="tab"]').evaluateAll(l => l.map(e => e.dataset.t));
    const n = ids.length, start = ids.indexOf('melodien');
    for (let k = 1; k <= n; k++) {
      await page.keyboard.press('ArrowRight');
      const soll = ids[(start + k) % n];
      await expect(reiter(page, soll)).toBeFocused();
      await expect(reiter(page, soll)).toHaveAttribute('aria-selected', 'true');
      for (const x of ids) if (x !== soll) await expect(reiter(page, x)).toHaveAttribute('aria-selected', 'false');
    }
    await page.keyboard.press('ArrowLeft');
    await expect(reiter(page, ids[(start - 1 + n) % n])).toBeFocused();
    await page.keyboard.press('Home');
    await expect(reiter(page, ids[0])).toBeFocused();
    await page.keyboard.press('End');
    await expect(reiter(page, ids[n - 1])).toBeFocused();
  });

  test('Tab und Shift+Tab laufen im Kreis im Fenster, auch nach einem Klick ins Leere', async ({ page }) => {
    await neuesSpiel(page);
    await nbk(page).click();
    for (let i = 0; i < 7; i++) { await page.keyboard.press('Tab'); expect(await imNotizbuch(page)).toBe(true); }
    await page.locator('.ov2.notizbuch .buchbild').click({ position: { x: 3, y: 3 } });
    await page.keyboard.press('Shift+Tab');
    expect(await imNotizbuch(page)).toBe(true);
    await page.keyboard.press('Tab');
    expect(await imNotizbuch(page)).toBe(true);
    await expect(nb(page)).toHaveCount(1);
  });

  test('Schließen-Knopf schließt, ein zweites Notizbuch stapelt sich nie', async ({ page }) => {
    await neuesSpiel(page);
    await nbk(page).click();
    await page.evaluate(() => { notizbuch(); notizbuch('gelernt'); });
    await expect(nb(page)).toHaveCount(1);
    await expect(nb(page).locator('#nbzu')).toHaveAccessibleName('Notizbuch schließen');
    await nb(page).locator('#nbzu').click();
    await expect(nb(page)).toHaveCount(0);
    await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    await expect(nbk(page)).toBeFocused();
  });

  /* Das Klavier-Rätsel („Welches Stück passt?“) kommt erst mit A9; bis dahin dient die Schublade (Zahlenschloss) als Rätsel */
  test('im Rätsel ist der Knopf sichtbar, das Notizbuch öffnet und schließt, das Rätsel bleibt', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ flaggen: gehoert('marsch', 'walzer', 'zuckerfee') }));
    await ort(page, 'schublade').click();
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    await expect(page.locator('#pip')).toBeHidden();
    await expect(nbk(page)).toBeVisible();
    // der Knopf liegt nicht auf dem Zurück-Knopf
    const a = await nbk(page).boundingBox(), z = await page.locator('#zurueck').boundingBox();
    expect(a.x + a.width <= z.x || z.x + z.width <= a.x).toBe(true);
    await nbk(page).click();
    await expect(nb(page)).toBeVisible();
    await expect(reiter(page, 'melodien')).toContainText('(3)');
    await page.keyboard.press('Escape');
    await expect(nb(page)).toHaveCount(0);
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    await expect(page.locator('#zurueck')).toBeVisible();
    expect(fehler).toEqual([]);
  });

  test('im Zahlenschloss-Rätsel erreichen Tasten die Seite dahinter nicht', async ({ page }) => {
    await starte(page, stand());
    await ort(page, 'schublade').click();
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    await nbk(page).click();
    await page.keyboard.press('Escape');
    await expect(nb(page)).toHaveCount(0);
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
  });

  test('ein laufendes Gespräch wird angehalten und danach fortgesetzt, Tasten und Escape erreichen es nicht', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand());
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    const zeile = await sagt(page).textContent();
    await nbk(page).click();
    await expect(page.locator('#pz')).toHaveAttribute('aria-label', 'Fortsetzen');
    await page.locator('.ov2.notizbuch .buchbild').click({ position: { x: 3, y: 3 } }); // der Fokus liegt jetzt auf body-nahem Bereich
    await page.keyboard.press('Space');
    await page.keyboard.press('Enter');
    await expect(sagt(page)).toHaveText(zeile); // kein Weiterschalten
    await expect(talk(page)).toHaveCount(1);
    await page.keyboard.press('Escape'); // schließt nur das Notizbuch
    await expect(nb(page)).toHaveCount(0);
    await expect(page.locator('#pz')).toHaveAttribute('aria-label', 'Anhalten'); // läuft wieder
    await expect(talk(page)).toHaveCount(1);
    await spricht(page);
    expect(fehler).toEqual([]);
  });

  test('war das Gespräch schon angehalten, bleibt es nach dem Schließen angehalten', async ({ page }) => {
    await starte(page, stand());
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    await page.locator('#pz').click();
    await expect(page.locator('#pz')).toHaveAttribute('aria-label', 'Fortsetzen');
    await nbk(page).click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#pz')).toHaveAttribute('aria-label', 'Fortsetzen');
  });

  test('eine Sprechblase, die bei offenem Notizbuch beginnen würde, wartet bis zum Schließen', async ({ page }) => {
    await neuesSpiel(page);
    await nbk(page).click();
    await page.evaluate(() => { W.busy = true; sprich(['P|Hallo vom Test']); });
    await page.waitForTimeout(500);
    await expect(talk(page)).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(talk(page)).toHaveCount(1, { timeout: 3000 });
    await expect(sagt(page)).toContainText('Hallo vom Test');
  });

  test('wird das Spiel bei offenem Notizbuch verlassen, räumt sich das Fenster weg', async ({ page }) => {
    const fehler = ohneFehler(page);
    await neuesSpiel(page);
    await nbk(page).click();
    await page.evaluate(() => draw());
    await expect(nb(page)).toHaveCount(0, { timeout: 2000 });
    expect(fehler).toEqual([]);
  });

  test('im niedrigen Querformat (568×320) passt das Notizbuch ohne Scrollen der Seite, Ziele mindestens 44 px', async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await starte(page, marktStand({ flaggen: { ...gehoert('marsch', 'walzer', 'zuckerfee'), 'gelernt:jahr1892': true } }));
    await nbk(page).click();
    for (const id of ['melodien', 'gelernt', 'fragen']) {
      await reiter(page, id).click();
      const m = await page.evaluate(() => {
        const box = document.querySelector('.ov2.notizbuch .mbox').getBoundingClientRect(), ov = document.querySelector('.ov2.notizbuch');
        const kn = [...document.querySelectorAll('.ov2.notizbuch .kopf button, .ov2.notizbuch .reiter button')].map(b => { const r = b.getBoundingClientRect(); return { h: r.height, w: r.width, t: r.top, b: r.bottom, l: r.left, r: r.right }; });
        return { top: box.top, bottom: box.bottom, right: box.right, ovScroll: ov.scrollHeight - ov.clientHeight, docScroll: document.documentElement.scrollHeight - document.documentElement.clientHeight, kn };
      });
      expect(m.bottom, id).toBeLessThanOrEqual(320);
      expect(m.top, id).toBeGreaterThanOrEqual(0);
      expect(m.right, id).toBeLessThanOrEqual(568);
      expect(m.ovScroll, id).toBeLessThanOrEqual(0);
      expect(m.docScroll, id).toBeLessThanOrEqual(0);
      for (const k of m.kn) { expect(k.h, id).toBeGreaterThanOrEqual(44); expect(k.l, id).toBeGreaterThanOrEqual(0); expect(k.r, id).toBeLessThanOrEqual(568); }
    }
  });
});

test.describe('Notizbuch nachgebessert nach der Prüfung (A6c)', () => {
  const nbk = page => page.locator('#nbbtn');
  const nb = page => page.locator('.ov2.notizbuch');
  const panelNb = page => page.locator('.ov2.notizbuch #nbp');
  const knb = page => karte(page).locator('#knb');
  const alles = { ...Object.fromEntries(['marsch', 'walzer', 'zuckerfee'].flatMap(m => [['gehoert:' + m, true], ['kennt:' + m, true]])), ...Object.fromEntries(['lebenslauf', 'auftrag', 'hoffmann', 'ballett', 'mariinski', 'jahr1892', 'zar'].map(w => ['gelernt:' + w, true])) };
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
  }
  const imNotizbuch = page => page.evaluate(() => !!document.activeElement.closest('.ov2.notizbuch'));

  test.describe('Tastatur und Platz im Querformat', () => {
    test.use({ viewport: { width: 568, height: 320 } });
    test('das Tabpanel „Gelernt“ ist mit Tab erreichbar und beschriftet; Pfeil rechts und Bild ab blättern weiter, jede Seite hat Platz, alle Einträge kommen vor', async ({ page }) => {
      const fehler = ohneFehler(page);
      await starte(page, marktStand({ flaggen: alles }));
      await nbk(page).click();
      await page.locator('[data-t="gelernt"]').click();
      const p = panelNb(page);
      await expect(p).toHaveAttribute('tabindex', '0');
      await expect(p).toHaveAttribute('role', 'tabpanel');
      await expect(p).toHaveAttribute('aria-labelledby', 'nbt-gelernt');
      // Tab läuft durch Reiter und Schließen bis zum Inhalt
      let da = false;
      for (let i = 0; i < 10 && !da; i++) { await page.keyboard.press('Tab'); da = await p.evaluate(e => e === document.activeElement); }
      expect(da).toBe(true);
      const soll = await page.evaluate(() => WELT.notizbuch(W.z, KATALOG, RAEUME).gelernt.map(x => x.text));
      const gesehen = new Set(), stuecke = []; // lange Einträge laufen im niedrigen Querformat über den Seitenwechsel: die Teile werden der Reihe nach zusammengesetzt
      for (let k = 0; k < 20; k++) {
        const s2 = await p.evaluate(e => ({ sh: e.scrollHeight, ch: e.clientHeight, abschnitt: document.querySelector('.ov2.notizbuch [aria-selected="true"]').dataset.t, li: [...e.querySelectorAll('li')].map(l => l.firstChild.textContent.trim()) }));
        if (s2.abschnitt !== 'gelernt') break;
        expect(s2.sh, `Seite ${k} ohne Überlauf`).toBeLessThanOrEqual(s2.ch + 2);
        s2.li.forEach(t => { gesehen.add(t); stuecke.push(t); });
        await page.keyboard.press(k % 2 ? 'PageDown' : 'ArrowRight');
      }
      const gesamt = stuecke.join(' ');
      for (const t of soll) expect(gesehen.has(t) || gesamt.includes(t), t).toBe(true);
      expect(await imNotizbuch(page)).toBe(true);
      expect(fehler).toEqual([]);
    });

    test('Melodien: alle drei über die Seiten verteilt, keine Seite läuft über; Bild ab blättert zur nächsten', async ({ page }) => {
      await starte(page, marktStand({ flaggen: alles }));
      await nbk(page).click();
      expect(await imAbschnitt(page, '.mel')).toBe(3);
      const p = panelNb(page);
      expect(await p.evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
      await p.focus();
      const vorher = await page.locator('.seitenzahl').textContent();
      await page.keyboard.press('PageDown');
      expect(await page.locator('.seitenzahl').textContent()).not.toBe(vorher);
    });

    test('„Zurück zum Raum“ im Rätsel ist im niedrigen Querformat 44 px hoch', async ({ page }) => {
      await starte(page, stand());
      await ort(page, 'schublade').click();
      const b = await page.locator('#zurueck').boundingBox();
      expect(b.height).toBeGreaterThanOrEqual(44);
      expect(b.y).toBeGreaterThanOrEqual(0);
      // die Frage läuft nicht unter den Knopf
      const q = await page.locator('#p > .q').evaluate(e => { const r = e.getBoundingClientRect(); return { rechts: r.right - parseFloat(getComputedStyle(e).paddingRight) }; });
      expect(q.rechts).toBeLessThanOrEqual(b.x + 1);
    });
  });

  test.describe('Notizbuch auf der Karte', () => {
    test('die Karte hat einen Notizbuch-Knopf (beschriftet, 44 px); das Notizbuch öffnet darüber, Escape schließt nur es, die Karte bleibt, der Fokus kehrt auf den Knopf zurück', async ({ page }) => {
      const fehler = ohneFehler(page);
      await starte(page, marktStand({ flaggen: alles }));
      await ort(page, 'wegweiser').click();
      await karte(page).waitFor();
      await expect(knb(page)).toHaveAccessibleName('Notizbuch öffnen');
      const b = await knb(page).boundingBox();
      expect(b.height).toBeGreaterThanOrEqual(44);
      expect(b.width).toBeGreaterThanOrEqual(44);
      await knb(page).focus();
      await page.keyboard.press('Enter');
      await expect(nb(page)).toBeVisible();
      await expect(karte(page)).toHaveCount(1);
      await expect(karte(page)).toHaveAttribute('inert', ''); // das Fenster darunter ist gesperrt
      await expect(page.locator('.play')).toHaveAttribute('inert', '');
      expect(await imNotizbuch(page)).toBe(true);
      // Tab bleibt im Notizbuch, Escape und Tasten erreichen die Karte nicht
      for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); expect(await imNotizbuch(page), `Tab ${i}`).toBe(true); }
      await page.keyboard.press('Escape');
      await expect(nb(page)).toHaveCount(0);
      await expect(karte(page)).toHaveCount(1);
      await expect(karte(page)).not.toHaveAttribute('inert', '');
      await expect(page.locator('.play')).toHaveAttribute('inert', ''); // die Seite bleibt gesperrt, solange die Karte offen ist
      await expect(knb(page)).toBeFocused();
      // zweites Mal mit der Maus und „Schließen“
      await knb(page).click();
      await nb(page).locator('#nbzu').click();
      await expect(nb(page)).toHaveCount(0);
      await expect(knb(page)).toBeFocused();
      await expect(karte(page)).toHaveCount(1);
      // erst jetzt schließt Escape die Karte, und die Seite ist frei
      await page.keyboard.press('Escape');
      await expect(karte(page)).toHaveCount(0);
      await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
      expect(fehler).toEqual([]);
    });

    test('Zielknopf der Karte funktioniert nach dem Notizbuch weiter', async ({ page }) => {
      await starte(page, marktStand({ flaggen: alles }));
      await ort(page, 'wegweiser').click();
      await knb(page).click();
      await page.keyboard.press('Escape');
      await karte(page).locator('button[data-st="theater"]').click();
      await expect(titel(page)).toContainText(R.theater_aussen.titel);
      await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    });

    test('im niedrigen Querformat passt die Karte mit dem Knopf ohne Scrollen, alle Knöpfe mindestens 44 px', async ({ page }) => {
      await page.setViewportSize({ width: 568, height: 320 });
      await starte(page, marktStand());
      await ort(page, 'wegweiser').click();
      await karte(page).waitFor();
      const m = await page.evaluate(() => {
        const ov = document.querySelector('.ov2.karte');
        return { sh: ov.scrollHeight - ov.clientHeight, kn: [...ov.querySelectorAll('button')].map(b => { const r = b.getBoundingClientRect(); return { n: b.id || b.dataset.st, h: r.height, b: r.bottom, r: r.right, l: r.left }; }) };
      });
      expect(m.sh).toBeLessThanOrEqual(0);
      for (const k of m.kn) { expect(k.h, k.n).toBeGreaterThanOrEqual(43.5); expect(k.b, k.n).toBeLessThanOrEqual(320); expect(k.r, k.n).toBeLessThanOrEqual(568); expect(k.l, k.n).toBeGreaterThanOrEqual(0); }
    });

    test.describe('mit Bewegung', () => {
      test.use({ contextOptions: { reducedMotion: 'no-preference' } });
      test('während der Fahrt ist der Notizbuch-Knopf der Karte gesperrt und öffnet nichts', async ({ page }) => {
        await starte(page, marktStand());
        await ort(page, 'wegweiser').dispatchEvent('click');
        await karte(page).waitFor();
        await karte(page).locator('button[data-st="theater"]').click();
        await page.waitForTimeout(300);
        await expect(knb(page)).toBeDisabled();
        await knb(page).dispatchEvent('click');
        await expect(nb(page)).toHaveCount(0);
        await expect(titel(page)).toContainText(R.theater_aussen.titel, { timeout: 15000 });
      });
    });
  });

  test.describe('Testlücken', () => {
    test.describe('mit Bewegung', () => {
      test.use({ contextOptions: { reducedMotion: 'no-preference' } });
      test('öffnet man das Notizbuch, während die Figur läuft, erscheint die Antwort erst nach dem Schließen', async ({ page }) => {
        const fehler = ohneFehler(page);
        await starte(page, stand());
        await ort(page, 'kalender').dispatchEvent('click');
        await page.waitForTimeout(150); // die Figur läuft
        expect(await page.evaluate(() => W.busy)).toBe(true);
        await nbk(page).click();
        await expect(nb(page)).toBeVisible();
        await page.waitForTimeout(3500); // länger als der Weg
        await expect(talk(page)).toHaveCount(0);
        await expect(nb(page)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(nb(page)).toHaveCount(0);
        await talk(page).waitFor();
        await expect(sagt(page)).toContainText('1892');
        expect(fehler).toEqual([]);
      });
    });

    test.describe('mit Bewegung (Rätsel)', () => {
      test.use({ contextOptions: { reducedMotion: 'no-preference' } });
      test('auch ein Rätsel öffnet sich erst, wenn das Notizbuch zu ist (Figur läuft, Notizbuch auf)', async ({ page }) => {
        await starte(page, stand());
        await ort(page, 'schublade').dispatchEvent('click');
        await page.waitForTimeout(150);
        expect(await page.evaluate(() => W.busy)).toBe(true);
        await nbk(page).click();
        await page.waitForTimeout(3500);
        await expect(page.locator('.world.raetsel')).toHaveCount(0);
        await expect(page.locator('#p .lockd')).toHaveCount(0);
        await page.keyboard.press('Escape');
        await expect(page.locator('.world.raetsel')).toHaveCount(1);
        await expect(page.locator('#p .lockd')).toHaveCount(1);
      });
    });

    test('nach einem Klang im Notizbuch beginnt dieselbe Zeile des Gesprächs von vorn (nicht die nächste)', async ({ page }) => {
      await starte(page, stand({ raum: 'arbeitszimmer', pos: [26, 92], flaggen: { 'gehoert:marsch': true } }));
      await ort(page, 'tsch').click();
      await talk(page).waitFor();
      const zeile = await sagt(page).textContent();
      await expect(page.locator('#pz')).toHaveAttribute('aria-label', 'Anhalten');
      await nbk(page).click();
      await expect(page.locator('#pz')).toHaveAttribute('aria-label', 'Fortsetzen');
      await nb(page).locator(`[data-clip="${S('marsch')}"]`).click(); // ein Klang im Notizbuch (Summen)
      await page.keyboard.press('Escape'); // hält zuerst den Klang an (Stopp), falls er läuft
      if (await nb(page).count()) await page.keyboard.press('Escape');
      await expect(nb(page)).toHaveCount(0);
      await expect(sagt(page)).toHaveText(zeile);
      await expect(page.locator('#pz')).toHaveAttribute('aria-label', 'Anhalten'); // läuft wieder
      await page.waitForTimeout(400);
      await expect(sagt(page)).toHaveText(zeile);
    });

    test('kaputte Noten: das Notizbuch bleibt offen und nutzbar, die anderen Melodien erscheinen', async ({ page }) => {
      const fehler = ohneFehler(page);
      await starte(page, marktStand({ flaggen: alles }));
      await page.evaluate(() => { KATALOG.melodien.marsch.noten = [['x9', 1]]; });
      await nbk(page).click();
      await expect(nb(page)).toBeVisible();
      expect(await imAbschnitt(page, '.mel')).toBe(3);
      expect(await imAbschnitt(page, 'svg.noten')).toBe(2); // nur das Bild des kaputten Stücks fehlt
      await expect(panelNb(page).locator('.mel').first()).toContainText(KAT.melodien.marsch.name);
      await expect(panelNb(page).locator('.mel').first().locator(`[data-clip="${S('marsch')}"]`)).toHaveCount(1); // Summen bleibt
      await page.locator('[data-t="gelernt"]').click();
      await expect(panelNb(page)).toContainText('Kalender');
      await page.keyboard.press('Escape');
      await expect(nb(page)).toHaveCount(0);
      await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
      expect(fehler).toEqual([]);
    });
  });

  test.describe('Kleinigkeiten', () => {
    const zimmer = (zusatz = {}) => stand({ raum: 'arbeitszimmer', pos: [26, 92], ...zusatz });
    const antw = page => page.locator('.antw .opt');
    test('Notenbild: der Name steht in der Beschriftung, wenn er bekannt ist, sonst nicht', async ({ page }) => {
      await starte(page, marktStand({ flaggen: { ...alles, 'kennt:walzer': undefined, 'kennt:zuckerfee': undefined } }));
      await page.evaluate(() => { delete W.z.flaggen['kennt:walzer']; delete W.z.flaggen['kennt:zuckerfee']; }); // migriere ergänzt kennt zu jedem gehört; hier der Fall ohne Namen
      await nbk(page).click();
      const bilder = panelNb(page).locator('svg.noten');
      const m = KAT.melodien;
      await expect(bilder.nth(0)).toHaveAttribute('aria-label', anfangVon(m.marsch).beschriftung);
      await expect(bilder.nth(1)).toHaveAttribute('aria-label', anfangVon(m.walzer, false).beschriftung);
    });

    test('Gespräch: die Frage bleibt als Beschriftung der Antworten, „Du“ wechselt nur den Inhalt einer festen Live-Region', async ({ page }) => {
      await starte(page, zimmer());
      await page.evaluate(() => { const o = window.sprich; window.sprich = (l, d) => { window.__zeilen = l; return o(l, d); }; });
      await ort(page, 'tsch').click();
      await spricht(page);
      await antw(page).first().waitFor();
      const label = await page.locator('.antw').getAttribute('aria-label');
      expect(label).toMatch(/^Antworten auf Tschaikowski: „.+“$/);
      const letzte = await page.evaluate(() => { const l = window.__zeilen; return l[l.length - 1].slice(l[l.length - 1].indexOf('|') + 1); });
      expect(label).toBe(`Antworten auf Tschaikowski: „${letzte}“`);
      const du = page.locator('#du');
      await expect(du).toHaveCount(1);
      await expect(du).toHaveAttribute('aria-live', 'polite');
      await expect(du).toHaveText('');
      await page.evaluate(() => { window.__du = document.querySelector('#du'); });
      await antw(page).first().click();
      await expect(du).not.toHaveText('');
      expect(await page.evaluate(() => window.__du === document.querySelector('#du'))).toBe(true); // dasselbe Element, nur der Inhalt wechselte
      await expect(page.locator('.antw')).toHaveCount(0);
    });
  });
});

test.describe('Notizbuch als Buch (A19f)', () => {
  const ALLES = { ...Object.fromEntries(['marsch', 'walzer', 'zuckerfee'].flatMap(m => [['gehoert:' + m, true], ['kennt:' + m, true]])), ...Object.fromEntries(['lebenslauf', 'auftrag', 'hoffmann', 'ballett', 'mariinski', 'jahr1892', 'zar'].map(w => ['gelernt:' + w, true])), 'instrument:triangel': true };
  async function offen(page, groesse) {
    if (groesse) await page.setViewportSize({ width: groesse[0], height: groesse[1] });
    await mitStand(page, stand({ raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...ALLES } }));
    await page.locator('#weltgo').click();
    if (await page.locator('#anyway').isVisible()) await page.locator('#anyway').click();
    await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await page.locator('#nbbtn').click();
    await page.locator('.ov2.notizbuch #nbp .seite').first().waitFor();
  }
  /* alle Einträge aller Abschnitte, Seite für Seite mit „Seite weiter“: jede Seite ohne Überlauf, nichts geht verloren */
  async function durchblaettern(page, weiter) {
    const texte = new Set(); let n = 0;
    await page.locator('[data-t="gelernt"]').click();
    for (; n < 40; n++) {
      const s = await page.evaluate(() => { const p = document.querySelector('#nbp'); return { ueber: [...p.querySelectorAll('.seite')].map(x => x.scrollHeight - x.clientHeight), p: p.scrollHeight - p.clientHeight, t: [...p.querySelectorAll('li, .mel > b, .ins > b')].map(e => (e.firstChild ? e.firstChild.textContent : e.textContent).trim()), zahl: document.querySelector('.seitenzahl').textContent, letzte: document.querySelector('#nbvor').disabled }; });
      expect(s.p, `${s.zahl}: Buch läuft über`).toBeLessThanOrEqual(1);
      for (const u of s.ueber) expect(u, `${s.zahl}: Seite läuft über`).toBeLessThanOrEqual(1);
      s.t.forEach(t => texte.add(t));
      if (s.letzte) break;
      await weiter();
    }
    return { texte, n };
  }
  const sollTexte = page => page.evaluate(() => { const nb = WELT.notizbuch(W.z, KATALOG, RAEUME); return [...nb.gelernt.map(x => x.text), ...nb.melodien.map(m => m.titel), ...(nb.instrumente || []).map(i => i.name), ...nb.fragen.map(q => q.text)]; });

  for (const g of [[1100, 700], [750, 342], [568, 320], [390, 664], [320, 568]]) {
    test(`${g.join('×')}: ${g[0] > g[1] ? 'Doppelseite' : 'eine Seite'}, alle Einträge über die Seiten verteilt, keine Seite läuft über; Knöpfe mindestens 44 px`, async ({ page }) => {
      const fehler = ohneFehler(page);
      await offen(page, g);
      const soll = await sollTexte(page);
      const zahl = await page.locator('#nbp .seite').count();
      expect(zahl, 'Seiten in der Ansicht').toBe(g[0] > g[1] ? 2 : 1);
      const { texte } = await durchblaettern(page, () => page.locator('#nbvor').click());
      for (const t of soll) expect([...texte].some(x => t.startsWith(x) || x.startsWith(t.slice(0, 20))), t).toBe(true);
      for (const sel of ['#nbvor', '#nbzur', '#nbzu', '[data-t]']) for (const b of await page.locator('.ov2.notizbuch ' + sel).all()) { const r = await b.boundingBox(); expect(Math.min(r.width, r.height), sel).toBeGreaterThanOrEqual(44 - 0.5); }
      expect(fehler).toEqual([]);
    });
  }

  test('Blättern mit Tastatur (rechts, links, Bild ab), Wischen und Lesezeichen; die Lesezeichen zeigen den Abschnitt der Seite', async ({ page }) => {
    await offen(page, [568, 320]);
    await page.locator('[data-t="gelernt"]').click();
    await page.locator('#nbp').focus();
    const zahl = () => page.locator('.seitenzahl').textContent();
    const a = await zahl();
    await page.keyboard.press('ArrowRight');
    const b = await zahl(); expect(b).not.toBe(a);
    await page.keyboard.press('ArrowLeft');
    expect(await zahl()).toBe(a);
    await page.keyboard.press('PageDown');
    expect(await zahl()).toBe(b);
    // Wischen nach links blättert weiter
    const p = await page.locator('#nbp').boundingBox();
    await page.mouse.move(p.x + p.width * .8, p.y + p.height / 2); await page.mouse.down(); await page.mouse.move(p.x + p.width * .2, p.y + p.height / 2, { steps: 5 }); await page.mouse.up();
    expect(await zahl()).not.toBe(b);
    // bis ans Ende: das Lesezeichen folgt dem Abschnitt der Seite
    for (let i = 0; i < 30 && !(await page.locator('#nbvor').isDisabled()); i++) await page.locator('#nbvor').click();
    const ids = await page.locator('[role="tab"]').evaluateAll(l => l.map(e => e.dataset.t));
    await expect(page.locator(`[data-t="${ids.at(-1)}"]`)).toHaveAttribute('aria-selected', 'true');
    // Lesezeichen springt an den Anfang seines Abschnitts
    await page.locator('[data-t="melodien"]').click();
    await expect(page.locator('#nbp')).toHaveAttribute('aria-labelledby', 'nbt-melodien');
    await expect(page.locator('#nbp .abschnitt')).toHaveCount(1);
  });

  test('reduzierte Bewegung: Blättern ohne Bewegung; sonst eine kurze Bewegung', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await offen(page);
    await page.locator('[data-t="gelernt"]').click();
    await page.locator('#nbvor').click();
    await expect(page.locator('#nbp')).not.toHaveClass(/vor|zurueck/);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.locator('#nbzur').click();
    await expect(page.locator('#nbp')).toHaveClass(/zurueck/);
  });

  test('Drehen behält den Abschnitt: hoch eine Seite, quer eine Doppelseite', async ({ page }) => {
    await offen(page, [750, 342]);
    await page.locator('[data-t="melodien"]').click();
    await expect(page.locator('#nbp .seite')).toHaveCount(2);
    await page.setViewportSize({ width: 390, height: 664 });
    await expect(page.locator('#nbp .seite')).toHaveCount(1);
    await expect(page.locator('[data-t="melodien"]')).toHaveAttribute('aria-selected', 'true');
  });
});
