/* Orte: Zustand, Wissen, Hören, Tippflächen, Türen und Beschriftung */
const { test, expect } = require('@playwright/test');
const { ANFANG, KAT, blase, gespeichert, inTasche, karte, klickSchutzVorbei, marktStand, mitStand, mitTon, neuesSpiel, notiz, ohneFehler, ort, sagt, spricht, stand, talk, text } = require('./hilfen/basis');
/* ---------- Orte mit Tippfläche (A16a) ----------
   Mit Testdaten: Der Ausgang zur Stadt vor dem Theater bekommt eine Fläche, wie sie kern (K19) für die Ausgänge zur Stadt liefert. */
/* Punkt der Szene (Einheiten 160×100) in Bildschirmkoordinaten */
const bildschirm = (page, [x, y]) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#sc').getScreenCTM()); return { x: p.x, y: p.y }; }, [x, y]);
/* Ausgang zur Stadt im aktuellen Raum laut Daten (bis K19 aus RAEUME bestimmt) */
const stadtAusgang = page => page.evaluate(() => { const o = RAEUME[W.z.raum].orte.find(x => x.art === 'ausgang' && x.ziel === 'karte' && WELT.sichtbar(W.z, x)); return o ? o.id : null; });
async function mitFlaeche(page, raum, flaeche) {
  await page.evaluate(([r, f]) => { const o = RAEUME[r].orte.find(x => x.art === 'ausgang' && x.ziel === 'karte'); o.flaeche = f; zeigeRaum(); }, [raum, flaeche]);
}
const AUSSEN = { theater_aussen: [20, 90], markt: [60, 88], buchladen_aussen: [136, 92] };

test.describe('Markt: Zustand, Wissen und Hören', () => {
  test('der Hebel am Nussknacker: erst seine Reaktion, danach nur noch allgemeine Antworten', async ({ page }) => {
    const fehler = ohneFehler(page);
    await neuesSpiel(page);
    const h = await page.evaluate(() => RAEUME.markt.orte.find(o => o.id === 'hebel'));
    const erste = text(h.reaktionen[0].lines[0]), sonst = h.sonst.map(l => text(l[0]));
    await ort(page, 'hebel').click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(erste);
    await spricht(page);
    for (let i = 0; i < 3; i++) {
      await ort(page, 'hebel').click();
      await talk(page).waitFor();
      expect(sonst).toContain(await sagt(page).locator('xpath=.').evaluate(e => e.lastChild.textContent));
      await spricht(page);
    }
    expect(fehler).toEqual([]);
  });

  test('die Drehorgel spielt die Melodie, beim ersten Mal erscheint „Notiert“, danach nicht mehr', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitTon(page, marktStand(), false);
    await ort(page, 'drehorgel').click();
    await talk(page).waitFor();
    // die Drehorgel spielt ihre Fassung aus den Daten (seit K23 die Drehorgel-Fassung des Marschs)
    expect(await page.evaluate(() => mu.src)).toContain(await page.evaluate(() => { const o = RAEUME.markt.orte.find(x => x.id === 'drehorgel'); return KATALOG.melodien[o.melodie].klang[o.fassung || 'orchester']; }));
    await expect(notiz(page)).toHaveCount(0); // erst nach dem Erzählen
    await spricht(page);
    await expect(notiz(page)).toBeVisible();
    await expect(notiz(page)).toContainText(await page.evaluate(() => KATALOG.melodien.marsch.fundort)); // seit K20 mit dem Namen, den die Drehorgel nennt
    await expect(notiz(page)).toContainText(KAT.melodien.marsch.fundort);
    await expect(page.locator('#notizen')).toHaveAttribute('role', 'status'); // die Live-Region ist fest, nicht der Hinweis
    await expect(notiz(page)).toHaveClass(/gross/);
    expect((await gespeichert(page)).flaggen['gehoert:marsch']).toBe(true);
    // zweites Mal: Melodie spielt wieder, keine Erzählung, kein Hinweis, das Spiel hängt nicht
    await expect(notiz(page)).toHaveCount(0, { timeout: 7000 });
    await ort(page, 'drehorgel').click();
    await expect(talk(page)).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(await notiz(page).count()).toBe(0); // sofort prüfen: ein erneutes Warten würde einen kurzen Hinweis übersehen
    await ort(page, 'hebel').click(); // das Spiel läuft weiter (busy ist zurückgesetzt)
    await talk(page).waitFor();
    expect(fehler).toEqual([]);
  });

  test('bei ausgeschaltetem Ton spielt die Drehorgel nicht von selbst, der Hinweis kommt trotzdem', async ({ page }) => {
    await mitTon(page, marktStand(), true);
    const vorher = await page.evaluate(() => mu.src);
    await ort(page, 'drehorgel').click();
    await spricht(page);
    expect(await page.evaluate(() => mu.src)).toBe(vorher);
    await expect(notiz(page)).toContainText(await page.evaluate(() => KATALOG.melodien.marsch.fundort)); // seit K20 mit dem Namen, den die Drehorgel nennt
  });

  test('wird das Spiel mitten in der Erzählung verlassen, bleibt der Hörstand gespeichert und nichts stürzt ab', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitTon(page, marktStand(), false);
    await ort(page, 'drehorgel').click();
    await talk(page).waitFor();
    await page.evaluate(() => draw());
    await page.waitForTimeout(500);
    await expect(notiz(page)).toHaveCount(0);
    expect((await gespeichert(page)).flaggen['gehoert:marsch']).toBe(true);
    expect(fehler).toEqual([]);
  });

  test('der Marktstand gibt das Blatt einmal, danach ist der Ort weg', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'stand').click();
    await spricht(page);
    expect(await inTasche(page, 'blatt_a')).toBe(true);
    await expect(ort(page, 'stand')).toHaveCount(0);
    await expect(page.locator('#tasche')).toHaveAttribute('aria-label', 'Tasche, 1 Gegenstand'); // der Stadtplan hat seinen eigenen Knopf
  });
});

test.describe('Büro: Wissen und Verweis', () => {
  test('der Kalender gibt Wissen („Notiert“, Flagge erst nach dem Lesen), das zweite Antippen verweist aufs Notizbuch', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitStand(page, stand());
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText('1892');
    expect((await gespeichert(page)).flaggen['gelernt:jahr1892']).toBeUndefined(); // noch nicht zu Ende gelesen
    await spricht(page);
    await expect(notiz(page)).toContainText('Kalender');
    expect((await gespeichert(page)).flaggen['gelernt:jahr1892']).toBe(true);
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText('Notizbuch');
    await spricht(page);
    expect(fehler).toEqual([]);
  });

  test('wird mitten im Lesen abgebrochen, gilt das Wissen nicht als gelesen', async ({ page }) => {
    await mitStand(page, stand());
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    await page.evaluate(() => draw());
    await page.waitForTimeout(400);
    const s = await gespeichert(page);
    expect(s.flaggen['gelernt:jahr1892']).toBeUndefined();
    await expect(notiz(page)).toHaveCount(0);
  });

  test('Orte mit nur allgemeinen Antworten stürzen nie ab, auch bei vielen Antippen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitStand(page, stand());
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    for (const id of ['bild', 'bild', 'bild', 'bild', 'kalender', 'kalender', 'kalender', 'kalender', 'kalender']) {
      await ort(page, id).click();
      await talk(page).waitFor();
      await expect(sagt(page)).not.toBeEmpty();
      await spricht(page);
    }
    expect(fehler).toEqual([]);
  });

  test('die ersten drei Einträge sind groß, ab dem vierten kurz', async ({ page }) => {
    await mitStand(page, stand({ zaehler: { verweise: 0, zuletzt: {}, eintraege: 2 } }));
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await ort(page, 'kalender').click();
    await spricht(page);
    await expect(notiz(page)).toHaveClass(/gross/); // der dritte Eintrag
    await expect(notiz(page)).toHaveCount(0, { timeout: 7000 });
    await ort(page, 'bild').click();
    await spricht(page);
    await expect(notiz(page)).toBeVisible();
    await expect(notiz(page)).not.toHaveClass(/gross/); // der vierte
  });
});

test.describe('Orte mit Tippfläche (A16a)', () => {
  async function starte(page, raum, flaggen = ANFANG) {
    await mitStand(page, stand({ raum, pos: AUSSEN[raum], tasche: ['karte'], flaggen }));
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await klickSchutzVorbei(page);
  }
  const FL = [[0, 62, 50, 100], [100, 92, 160, 100]];

  test('die Fläche liegt unter allen Orten, ist kein Fokusziel und an jedem Punkt (auch am Rand) ein Tipp auf den Ausgang', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, 'theater_aussen');
    await mitFlaeche(page, 'theater_aussen', FL);
    const id = await stadtAusgang(page);
    await expect(page.locator(`#flaechen [data-fl="${id}"]`)).toHaveCount(2);
    await expect(page.locator('#flaechen')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('#flaechen [tabindex]')).toHaveCount(0);
    expect(await page.evaluate(() => { const f = document.querySelector('#flaechen'), s = document.querySelector('#spl'); return !!(f.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING); })).toBe(true);
    const punkte = [[25, 81], [0.4, 62.4], [49.6, 99.6], [0.4, 99.6], [49.6, 62.4], [130, 96], [159.6, 99.6], [100.4, 92.4]];
    for (const p of punkte) {
      const s = await bildschirm(page, p);
      const was = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && (e.closest('[data-id]') ? 'ort:' + e.closest('[data-id]').dataset.id : e.closest('[data-fl]') ? 'fl:' + e.closest('[data-fl]').dataset.fl : e.tagName); }, [s.x, s.y]);
      if (was !== 'fl:' + id && was !== 'ort:' + id) continue; // dort liegt ein anderer Ort darüber (er geht vor)
      await page.mouse.click(s.x, s.y);
      await expect(karte(page), String(p)).toBeVisible();
      expect(await blase(page).count(), 'kein Leerklick in der Fläche').toBe(0);
      await page.keyboard.press('Escape');
      await expect(karte(page)).toHaveCount(0);
      await klickSchutzVorbei(page);
    }
    expect(fehler).toEqual([]);
  });

  test('andere Orte in der Fläche gehen vor: an jedem Anker trifft man den Ort, nicht die Fläche', async ({ page }) => {
    await starte(page, 'theater_aussen');
    await mitFlaeche(page, 'theater_aussen', [[0, 0, 160, 100]]); // das ganze Bild
    const anker = await page.evaluate(() => [...document.querySelectorAll('#spl [data-id]')].map(g => { const t = g.querySelector('.treffer').getBoundingClientRect(); return { id: g.dataset.id, x: t.left + t.width / 2, y: t.top + t.height / 2 }; }));
    expect(anker.length).toBeGreaterThan(2);
    for (const a of anker) expect(await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && e.closest('[data-id]') && e.closest('[data-id]').dataset.id; }, [a.x, a.y]), a.id).toBe(a.id);
    // ein anderer Ort in der Fläche löst sich selbst aus, nicht den Ausgang
    const plakat = anker.find(a => a.id !== (anker.find(b => b.id === 'strasse') || {}).id && a.id === 'plakat') || anker.find(a => a.id !== 'strasse');
    await page.mouse.click(plakat.x, plakat.y);
    await expect.poll(() => page.evaluate(() => W.zuletzt)).toBe(plakat.id);
    await expect(karte(page)).toHaveCount(0);
  });

  test('die Figur geht zu der Stelle ihres Wegs, die dem Tipp am nächsten liegt; Tastatur und Anker gehen zum Anker', async ({ page }) => {
    await starte(page, 'theater_aussen');
    await mitFlaeche(page, 'theater_aussen', FL);
    const weg = await page.evaluate(() => RAEUME.theater_aussen.weg);
    const wegY = weg[0][1];
    for (const p of [[5, 80], [45, 70], [150, 96]]) {
      const s = await bildschirm(page, p);
      await page.mouse.click(s.x, s.y);
      await karte(page).waitFor();
      const pos = await page.evaluate(() => W.z.pos);
      expect(pos[0], String(p)).toBeCloseTo(Math.max(weg[0][0], Math.min(weg[weg.length - 1][0], p[0])), 0); // der Tipp ist auf ganze Pixel gerundet
      expect(pos[1]).toBeCloseTo(wegY, 1);
      await page.keyboard.press('Escape');
      await klickSchutzVorbei(page);
    }
    const id = await stadtAusgang(page), o = await page.evaluate(i => RAEUME.theater_aussen.orte.find(x => x.id === i), id);
    await ort(page, id).focus();
    await page.keyboard.press('Enter');
    await karte(page).waitFor();
    expect((await page.evaluate(() => W.z.pos))[0]).toBeCloseTo(Math.max(weg[0][0], Math.min(weg[weg.length - 1][0], o.x)), 1);
  });

  test('ohne Stadtplan sperrt auch die Fläche, mit dem Sperrgrund des Ausgangs', async ({ page }) => {
    await starte(page, 'theater_aussen', { pip_da: true, nb_da: true });
    await mitFlaeche(page, 'theater_aussen', FL);
    const id = await stadtAusgang(page), grund = await page.evaluate(i => RAEUME.theater_aussen.orte.find(x => x.id === i).sperrgrund, id);
    const s = await bildschirm(page, [25, 81]);
    await page.mouse.click(s.x, s.y);
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(grund));
    await expect(karte(page)).toHaveCount(0);
  });

  test('„Tippstellen zeigen“ zeigt die Fläche als zarte Umrandung, sonst ist sie unsichtbar', async ({ page }) => {
    await starte(page, 'theater_aussen');
    await mitFlaeche(page, 'theater_aussen', FL);
    const strich = () => page.locator('#flaechen .flaeche').first().evaluate(e => getComputedStyle(e).stroke);
    expect(await strich()).toBe('none');
    await page.locator('#tipps').click();
    expect(await strich()).not.toBe('none');
    // je Rechteck eines sichtbaren Orts eine Fläche (seit K22 haben auch die Türen Flächen)
    const soll = await page.evaluate(() => RAEUME[W.z.raum].orte.filter(o => WELT.sichtbar(W.z, o)).reduce((n, o) => n + (Array.isArray(o.flaeche) ? o.flaeche.length : 0), 0));
    await expect(page.locator('#flaechen .flaeche')).toHaveCount(soll);
  });
});

/* ---------- Flächen der echten Daten (K19) ---------- */
test.describe('Flächen der Ausgänge zur Stadt (A16a mit K19)', () => {
  test('in jedem Raum mit Fläche: Mitte und Ränder jedes Rechtecks öffnen die Karte, andere Orte an ihrem Anker bleiben treffbar', async ({ page }) => {
    test.setTimeout(180000);
    const fehler = ohneFehler(page);
    await mitStand(page, null);
    // die Ausgänge zur Stadt (ziel karte); Türen mit Fläche prüft der Abschnitt A19
    const raeume = await page.evaluate(() => Object.keys(RAEUME).filter(r => RAEUME[r].orte.some(o => Array.isArray(o.flaeche) && o.ziel === 'karte')));
    expect(raeume.length, 'Räume mit Fläche').toBeGreaterThanOrEqual(3);
    for (const raum of raeume) {
      const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
      await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: ANFANG }));
      await page.locator('#weltgo').click();
      await page.locator('#sc').waitFor();
      await klickSchutzVorbei(page);
      const { id, rechtecke } = await page.evaluate(() => { const o = RAEUME[W.z.raum].orte.find(x => Array.isArray(x.flaeche) && x.ziel === 'karte'); return { id: o.id, rechtecke: o.flaeche }; });
      // andere Orte gehen vor
      const anker = await page.evaluate(i => [...document.querySelectorAll('#spl [data-id]')].filter(g => g.dataset.id !== i).map(g => { const t = g.querySelector('.treffer').getBoundingClientRect(); return { id: g.dataset.id, x: t.left + t.width / 2, y: t.top + t.height / 2 }; }), id);
      for (const a of anker) expect(await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && e.closest('[data-id]') && e.closest('[data-id]').dataset.id; }, [a.x, a.y]), `${raum}.${a.id}`).toBe(a.id);
      let getroffen = 0;
      for (const [x1, y1, x2, y2] of rechtecke) {
        const lx = Math.min(x1, x2) + .5, rx = Math.max(x1, x2) - .5, oy = Math.min(y1, y2) + .5, uy = Math.max(y1, y2) - .5;
        for (const p of [[(lx + rx) / 2, (oy + uy) / 2], [lx, oy], [rx, oy], [lx, uy], [rx, uy]]) {
          if (p[0] < 0.5 || p[0] > 159.5 || p[1] < 0.5 || p[1] > 99.5) continue;
          const s = await bildschirm(page, p);
          const was = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && (e.closest('[data-fl]') ? 'fl:' + e.closest('[data-fl]').dataset.fl : e.closest('[data-id]') ? 'ort:' + e.closest('[data-id]').dataset.id : e.closest('#sc') ? 'bild' : 'aussen'); }, [s.x, s.y]);
          if (was.startsWith('ort:') && was !== 'ort:' + id) continue; // ein anderer Ort liegt darüber und geht vor
          if (was === 'aussen') continue; // im Querformat außerhalb des sichtbaren Bilds (z. B. unter einem Knopf)
          expect(was, `${raum} ${p}`).toMatch(new RegExp(`^(fl|ort):${id}$`));
          await page.mouse.click(s.x, s.y);
          await expect(karte(page), `${raum} ${p}`).toBeVisible();
          await page.keyboard.press('Escape');
          await expect(karte(page)).toHaveCount(0);
          await klickSchutzVorbei(page);
          getroffen++;
        }
      }
      expect(getroffen, raum).toBeGreaterThanOrEqual(3);
    }
    expect(fehler).toEqual([]);
  });
});

test.describe('Türen und Beschriftung (A19a)', () => {
  /* alle Räume, im Foyer nach der Szene (pip_da), mit allen Vorwissen-Flaggen, damit die Türen sichtbar sind */
  async function imRaum(page, raum) {
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } }));
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await klickSchutzVorbei(page);
  }
  test('jede Tür und jeder Ausgang mit fuehrt: aria-label und Beschriftung nennen, wohin; mit „Tippstellen zeigen“ sichtbar', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitStand(page, null);
    const raeume = await page.evaluate(() => Object.keys(RAEUME).filter(r => RAEUME[r].orte.some(o => o.fuehrt)));
    expect(raeume.length).toBeGreaterThanOrEqual(5);
    let geprueft = 0;
    for (const raum of raeume) {
      await imRaum(page, raum);
      const orte = await page.evaluate(() => RAEUME[W.z.raum].orte.filter(o => o.fuehrt && WELT.sichtbar(W.z, o)).map(o => ({ id: o.id, fuehrt: o.fuehrt, soll: beschriftung(o) })));
      for (const o of orte) {
        const g = ort(page, o.id);
        await expect(g).toHaveAttribute('aria-label', o.soll);
        expect(o.soll, `${raum}.${o.id}`).toContain(o.fuehrt);
        expect(o.soll).toMatch(/^(Tür|Weg) (zum|zur) /);
        expect(await g.locator('.cap tspan').evaluateAll(t => t.map(x => x.textContent).join(' ')), `${raum}.${o.id}`).toBe(o.soll);
        geprueft++;
      }
      // mit dem Schalter sind die Beschriftungen zu sehen
      await page.locator('#tipps').click();
      for (const o of orte) {
        expect(await ort(page, o.id).locator('.cap').evaluate(e => +getComputedStyle(e).opacity), `${raum}.${o.id}`).toBeGreaterThan(0.5);
        // die Beschriftung liegt ganz im Bild (umbrochen und zur Mitte gerückt)
        const b = await ort(page, o.id).locator('.cap').evaluate(e => { const r = e.getBoundingClientRect(), sc = document.querySelector('#sc image').getBoundingClientRect(); return { l: r.left - sc.left, r: sc.right - r.right, w: r.width }; });
        expect(b.w, `${raum}.${o.id} sichtbar`).toBeGreaterThan(0);
        expect(Math.min(b.l, b.r), `${raum}.${o.id} im Bild`).toBeGreaterThanOrEqual(-2);
      }
      await page.locator('#tipps').click();
    }
    expect(geprueft).toBeGreaterThanOrEqual(10);
    expect(fehler).toEqual([]);
  });

  test('die Fläche einer Tür löst die Tür aus (andere Orte gehen vor), in jedem Raum', async ({ page }) => {
    test.setTimeout(120000);
    await mitStand(page, null);
    const raeume = await page.evaluate(() => Object.keys(RAEUME).filter(r => RAEUME[r].orte.some(o => o.fuehrt && Array.isArray(o.flaeche))));
    let getroffen = 0;
    for (const raum of raeume) {
      await imRaum(page, raum);
      await page.evaluate(() => { window.__tipps = []; window.tippe = (id, laufen, stelle) => { window.__tipps.push(id); }; });
      const tueren = await page.evaluate(() => RAEUME[W.z.raum].orte.filter(o => o.fuehrt && Array.isArray(o.flaeche) && WELT.sichtbar(W.z, o)).map(o => ({ id: o.id, flaeche: o.flaeche })));
      for (const t of tueren) for (const [x1, y1, x2, y2] of t.flaeche) {
        const s = await bildschirm(page, [(x1 + x2) / 2, (y1 + y2) / 2]);
        const was = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && (e.closest('[data-fl]') ? e.closest('[data-fl]').dataset.fl : e.closest('[data-id]') ? e.closest('[data-id]').dataset.id : null); }, [s.x, s.y]);
        if (was !== t.id) continue; // ein anderer Ort liegt darüber und geht vor, oder die Stelle liegt außerhalb des Bilds
        await page.mouse.click(s.x, s.y);
        expect(await page.evaluate(() => window.__tipps.at(-1)), `${raum}.${t.id}`).toBe(t.id);
        await klickSchutzVorbei(page);
        getroffen++;
      }
    }
    expect(getroffen).toBeGreaterThanOrEqual(10);
  });
});
