/* Akt-1-Ausschnitt im Browser: Spielerwahl (A0), Karte als Mittelpunkt (A8), Orte mit Zustand, Wissen und Hören-Orte (A5). Weitere Abschnitte folgen mit A9 und A10. */
const { test, expect } = require('@playwright/test');
/* Klänge laut Katalog (raeume.js), statt fester Pfade: seit K22a liegen sie unter audio/stuecke/ */
const KAT = require('../../raeume.js').KATALOG;
const A = m => KAT.melodien[m].ausschnitt;
const klingt = page => page.evaluate(() => !!mu.src && !/^data:/.test(mu.src) && !mu.paused && !mu.ended);
const S = m => KAT.melodien[m].summen; // seit K26 im Notizbuch nur noch Summen (Klänge gehören an ihren Ort)
const R = require('../../raeume.js').RAEUME; // Raumtitel aus den Daten statt Wortlaut
/* Notizbuch als Buch (A19): Anzahl der Treffer über alle Seiten des aktuellen Abschnitts (blättert mit „Seite weiter“ und zurück an den Anfang) */
async function imAbschnitt(page, sel) {
  const ab = await page.locator('.ov2.notizbuch [aria-selected="true"]').getAttribute('data-t');
  await page.locator(`.ov2.notizbuch [data-t="${ab}"]`).click();
  let n = 0;
  for (let i = 0; i < 20; i++) {
    n += await page.locator('.ov2.notizbuch #nbp').locator(sel).count();
    const vor = page.locator('.ov2.notizbuch #nbvor');
    if (await vor.isDisabled()) break;
    await vor.click();
    if (await page.locator('.ov2.notizbuch [aria-selected="true"]').getAttribute('data-t') !== ab) break;
  }
  await page.locator(`.ov2.notizbuch [data-t="${ab}"]`).click();
  return n;
}
const MEL_CLIPS = Object.values(KAT.melodien).map(m => `[data-clip="${m.ausschnitt}"]`).join(', ');
/* Doppelklick-Schutz (ansicht.js, klickDurchgeklickt): Ein Tipp kurz nach einem Klick an fast derselben Stelle wird verworfen. Statt 450 ms zu warten,
   wird der Bezugspunkt zurückgesetzt, wie nach einer echten Pause; die Tests des Schutzes selbst warten weiter echt. */
const klickSchutzVorbei = page => page.evaluate(() => { letzterKlick = null; });

const ort = (page, id) => page.locator(`#sc [data-id="${id}"]`);
const titel = page => page.locator('.hud b');
const karte = page => page.locator('.ov2.karte');

/* Vorwissen der Anfangsszene (wie ANFANG in welt.js): Pip, Notizbuch und Stadtplan sind da */
const ANFANG = { kennt_tsch: true, hat_karte: true, pip_da: true, nb_da: true, blatt_geklaut: true, kennt_ballett: true };
/* Ein Spiel nach der Anfangsszene auf dem Markt, ohne gewählte Figur: Die Spielerwahl erscheint, das Mädchen wird gewählt.
   (Ein ganz neues Spiel beginnt im Foyer mit der Anfangsszene, siehe ganzNeu und den Abschnitt „Anfangsszene“.) */
async function neuesSpiel(page) {
  await page.goto('/index.html');
  await page.evaluate(a => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: { raum: 'markt', pos: [60, 88], tasche: ['karte'], flaggen: a, erledigt: {}, blaetter: [], stufe: {} } })); }, ANFANG);
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('[data-sp="maedchen"]').click();
  await page.locator('#sc').waitFor();
}
/* Ganz neues Spiel: Spielerwahl, dann beginnt im Foyer die Anfangsszene */
async function ganzNeu(page, wer = 'maedchen') {
  await page.goto('/index.html');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true })); });
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator(`[data-sp="${wer}"]`).click();
  await page.locator('#sc').waitFor();
}
/* Startet mit einem vorgegebenen Spielstand (nuss-v2.welt) und bleibt auf der Übersicht. */
async function mitStand(page, welt) {
  await page.goto('/index.html');
  await page.evaluate(w => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, welt);
  await page.reload();
}
const stand = (zusatz = {}) => ({ spieler: 'maedchen', raum: 'buero', pos: [24, 88], tasche: [], flaggen: {}, erledigt: {}, blaetter: [], stufe: {}, ...zusatz });
const gespeichert = page => page.evaluate(() => JSON.parse(localStorage.getItem('nuss-v2')).welt);
/* eine Klangdatei gezielt ausfallen lassen (404), um den Rückfall zu prüfen */
const fehltDatei = (page, pfad) => page.route(u => decodeURI(u.pathname).endsWith('/' + pfad), r => r.fulfill({ status: 404, body: '' }));
/* Ausschnitt einer Melodie laut Katalog (seit K22a die Orchesterfassung unter audio/stuecke/) */
const aus = (page, m) => page.evaluate(x => KATALOG.melodien[x].ausschnitt, m);

test.describe('Karte als Mittelpunkt', () => {
  test('der Wegweiser öffnet die Karte mit drei Zielen, die aktuelle Station trägt 📍', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await expect(karte(page)).toBeVisible();
    const sichtbar = await page.evaluate(() => { const k = sichtbareKarte(KARTE, WELT.stationen(W.z, KARTE), 'markt'); return { st: Object.keys(k.stationen).length, wege: k.wege.length }; }); // seit K29 nur sichtbare Stationen
    await expect(karte(page).locator('button[data-st]')).toHaveCount(sichtbar.st);
    await expect(karte(page).locator('button[data-st="markt"]')).toContainText('📍');
    await expect(karte(page).locator('button[data-st="theater"]')).not.toContainText('📍');
    await expect(karte(page).locator('button[data-st="markt"]')).toHaveAccessibleName(/Weihnachtsmarkt \(hier\)/);
    // Kartenbild als erstes Kind der Zeichnung, Wege und Pins darüber
    await expect(karte(page).locator('svg.kartesvg > image').first()).toHaveAttribute('href', 'img/karte.jpg');
    await expect(karte(page).locator('svg.kartesvg polyline.kpfad')).toHaveCount(sichtbar.wege);
    await expect(karte(page).locator('svg.kartesvg g.pin')).toHaveCount(sichtbar.st);
    await expect(karte(page).locator('svg.kartesvg g.pin.hier')).toHaveAttribute('data-st', 'markt');
    expect(fehler).toEqual([]);
  });

  test('Klick auf Theater führt vor das Theater, dort liegt der Rückweg zur Karte', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).locator('button[data-st="theater"]').click();
    await expect(titel(page)).toContainText(R.theater_aussen.titel);
    await expect(karte(page)).toHaveCount(0);
    await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    const s = await gespeichert(page);
    expect(s.raum).toBe('theater_aussen');
    // Im Außenraum ist die Station Theater die aktuelle
    await ort(page, 'strasse').click();
    await expect(karte(page).locator('button[data-st="theater"]')).toContainText('📍');
    await expect(karte(page).locator('button[data-st="markt"]')).not.toContainText('📍');
    // weiter zum Buchladen: Außenraum des Buchladens
    await karte(page).locator('button[data-st="buchladen"]').click();
    await expect(titel(page)).toContainText(R.buchladen_aussen.titel);
    expect((await gespeichert(page)).raum).toBe('buchladen_aussen');
  });

  test('Antippen eines Pins auf der Zeichnung fährt ebenfalls', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).locator('svg.kartesvg g.pin[data-st="buchladen"] circle.treffer').click();
    await expect(titel(page)).toContainText(R.buchladen_aussen.titel);
  });

  test('Escape und Zurück schließen die Karte, die Seite dahinter ist wieder frei', async ({ page }) => {
    await neuesSpiel(page);
    for (const wie of ['escape', 'zurueck', 'hier']) {
      await ort(page, 'wegweiser').click();
      await karte(page).waitFor();
      if (wie === 'escape') await page.keyboard.press('Escape');
      else if (wie === 'zurueck') await karte(page).locator('#kzu').click();
      else await karte(page).locator('button[data-st="markt"]').click(); // Fahrt in die aktuelle Station: bleibt
      await expect(karte(page), wie).toHaveCount(0);
      await expect(page.locator('.play'), wie).not.toHaveAttribute('inert', '');
      await expect(titel(page), wie).toContainText(R.markt.titel);
      // Der Fokus liegt wieder auf einem Ort im Raum, und Orte lassen sich bedienen
      expect(await page.evaluate(() => !!document.activeElement.closest('#spl')), wie).toBe(true);
    }
  });

  test('Tastatur: Fokus bleibt in der Karte, Enter auf einem Ziel fährt', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).waitFor();
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    await expect(karte(page)).toHaveAttribute('aria-modal', 'true');
    await expect(karte(page)).toHaveAttribute('aria-label', 'Karte');
    // Der Fokus beginnt auf dem ersten Ziel, das nicht die aktuelle Station ist
    await expect(page.locator(':focus')).toHaveAttribute('data-st', 'theater');
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement.closest('.ov2.karte')), 'Tab ' + (i + 1)).toBe(true);
    }
    await page.locator('button[data-st="buchladen"]').focus();
    await page.keyboard.press('Enter');
    await expect(titel(page)).toContainText(R.buchladen_aussen.titel);
  });

  test('der Wegweiser selbst ist per Tastatur erreichbar', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').focus();
    await page.keyboard.press('Enter');
    await expect(karte(page)).toBeVisible();
  });

  test('die Karte räumt sich weg, wenn das Spiel verlassen wird', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).waitFor();
    await page.evaluate(() => draw()); // wie die Zurück-Taste im Kopf
    await expect(karte(page)).toHaveCount(0, { timeout: 2000 });
    await expect(page.locator('#weltgo')).toBeVisible();
  });

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('die Marke läuft sichtbar, währenddessen sind Knöpfe gesperrt und Escape wirkt nicht', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      const start = await page.locator('#kmarke').getAttribute('transform');
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(500);
      const mitte = await page.locator('#kmarke').getAttribute('transform');
      expect(mitte).not.toBe(start);
      await expect(karte(page).locator('button[data-st="buchladen"]')).toBeDisabled();
      await page.keyboard.press('Escape');
      await expect(karte(page)).toHaveCount(1);
      await expect(titel(page)).toContainText(R.theater_aussen.titel, { timeout: 15000 });
      await expect(karte(page)).toHaveCount(0);
    });

    test('Zurück während der Fahrt (Spiel verlassen) räumt die Karte weg', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(300);
      await page.evaluate(() => draw());
      await expect(karte(page)).toHaveCount(0, { timeout: 2000 });
      await expect(page.locator('#weltgo')).toBeVisible();
    });
  });

  for (const [b, h] of [[1100, 700], [667, 375], [568, 320]]) {
    test.describe(`${b}×${h}`, () => {
      test.use({ viewport: { width: b, height: h } });
      test('Karte, Ziele und Zurück passen ohne Scrollen', async ({ page }) => {
        await neuesSpiel(page);
        await klickSchutzVorbei(page);
        await ort(page, 'wegweiser').click();
        await karte(page).waitFor();
        const m = await page.evaluate(() => {
          const o = document.querySelector('.ov2.karte'), r = s => document.querySelector(s).getBoundingClientRect();
          return { ueberstand: o.scrollHeight - o.clientHeight, titelOben: r('.mbox .q').top, zuruckUnten: r('#kzu').bottom, hoehe: innerHeight, kartenBreite: r('.kartesvg').width, boxBreite: r('.mbox').width };
        });
        expect(m.ueberstand, 'Karte scrollt').toBeLessThanOrEqual(1);
        expect(m.titelOben).toBeGreaterThanOrEqual(0);
        expect(m.zuruckUnten).toBeLessThanOrEqual(m.hoehe);
        expect(m.kartenBreite).toBeLessThanOrEqual(m.boxBreite);
      });
    });
  }
});

/* ---------- Spielerwahl (A0, A0b) ---------- */
test.describe('Spielerwahl', () => {
  const wahl = page => page.locator('.spielerwahl');
  const imFenster = page => page.evaluate(() => !!document.activeElement.closest('.spielerwahl'));

  test('ohne Wahl erscheint das Fenster, Escape und Tab lassen es offen, die Wahl bleibt im Spielstand', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await mitStand(page, null);
    await page.locator('#weltgo').click();
    await expect(wahl(page)).toBeVisible();
    await expect(page.locator('#sc')).toHaveCount(0);
    await expect(wahl(page)).toHaveAttribute('role', 'dialog');
    await expect(wahl(page)).toHaveAttribute('aria-modal', 'true');
    // der zugängliche Name ist die sichtbare Frage
    await expect(wahl(page)).toHaveAccessibleName('Wer tanzt am Theater?');
    await expect(wahl(page).locator('.q')).toHaveText('Wer tanzt am Theater?');
    await expect(page.getByRole('button', { name: 'Mädchen' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(wahl(page)).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Junge' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Mädchen' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Junge' })).toBeFocused();
    await page.keyboard.press('Enter');
    await page.locator('#sc').waitFor();
    await expect(wahl(page)).toHaveCount(0);
    await expect(page.locator('#heldk image[href="img/spieler/junge.webp"]')).toHaveCount(1);
    expect((await gespeichert(page)).spieler).toBe('junge');
    // nach dem Neuladen wird nicht noch einmal gefragt
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await expect(wahl(page)).toHaveCount(0);
    await expect(page.locator('#heldk image[href="img/spieler/junge.webp"]')).toHaveCount(1);
    expect(fehler).toEqual([]);
  });

  test('die Porträts sind Schmuck (alt leer), der Name steht auf der Schaltfläche', async ({ page }) => {
    await mitStand(page, null);
    await page.locator('#weltgo').click();
    const imgs = wahl(page).locator('button[data-sp] img');
    await expect(imgs).toHaveCount(2);
    for (let i = 0; i < 2; i++) expect(await imgs.nth(i).getAttribute('alt')).toBe('');
  });

  test('Klick auf den Hintergrund, dann Shift+Tab und Tab: der Fokus bleibt im Fenster, die Seite dahinter ist gesperrt', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await mitStand(page, null);
    await page.locator('#weltgo').click();
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    await wahl(page).locator('.q').click(); // freie Stelle im Fenster, der Fokus wandert auf die Seite
    for (const taste of ['Shift+Tab', 'Shift+Tab', 'Tab', 'Tab', 'Tab']) {
      await page.keyboard.press(taste);
      expect(await imFenster(page), taste).toBe(true);
    }
    // die Leiste hinter dem Fenster ist nicht zu erreichen, auch nicht mit der Maus
    await expect(page.locator('#sbk')).not.toBeFocused();
    await page.locator('[data-sp="maedchen"]').click();
    await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    expect(fehler).toEqual([]);
  });

  test('nach der Wahl hat ein Ort im Raum den Fokus', async ({ page }) => {
    await mitStand(page, { raum: 'markt', pos: [60, 88], tasche: ['karte'], flaggen: ANFANG, erledigt: {}, blaetter: [], stufe: {} }); // ohne Anfangsszene (die setzt den Fokus selbst)
    await page.locator('#weltgo').click();
    await page.locator('[data-sp="junge"]').click();
    await page.locator('#sc').waitFor();
    expect(await page.evaluate(() => !!document.activeElement.closest('#spl [data-id]'))).toBe(true);
  });

  test('wird das Spiel bei offenem Fenster verlassen, räumt sich das Fenster weg', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await mitStand(page, null);
    await page.locator('#weltgo').click();
    await expect(wahl(page)).toBeVisible();
    await page.evaluate(() => draw()); // wie die Zurück-Taste im Kopf
    await expect(wahl(page)).toHaveCount(0, { timeout: 2000 });
    await expect(page.locator('#weltgo')).toBeVisible();
    expect(fehler).toEqual([]);
  });

  test.describe('sehr schmaler Bildschirm (300×568)', () => {
    test.use({ viewport: { width: 300, height: 568 } });
    test('beide Schaltflächen liegen im Kasten', async ({ page }) => {
      await mitStand(page, null);
      await page.locator('#weltgo').click();
      const m = await page.evaluate(() => {
        const box = document.querySelector('.spielerwahl .mbox').getBoundingClientRect();
        return [...document.querySelectorAll('.spielerwahl [data-sp]')].map(b => { const r = b.getBoundingClientRect(); return { l: r.left - box.left, r: box.right - r.right, b: r.bottom, w: r.width }; });
      });
      for (const b of m) { expect(b.l).toBeGreaterThanOrEqual(0); expect(b.r).toBeGreaterThanOrEqual(0); }
    });
  });

  test('Mädchen: das Bild liegt im Raum', async ({ page }) => {
    await neuesSpiel(page);
    await expect(page.locator('#heldk image[href="img/spieler/maedchen.webp"]')).toHaveCount(1);
    await expect(page.locator('#heldk image[href="img/held.svg"]')).toHaveCount(0);
    expect((await gespeichert(page)).spieler).toBe('maedchen');
  });

  const ohneWahl = { 'alter Stand ohne Wahl': undefined, 'unbekannte Wahl': 'constructor', 'Wahl ist kein Text': 7 };
  for (const [name, wert] of Object.entries(ohneWahl)) {
    test('Spielstand (' + name + '): es wird gefragt, der Fortschritt bleibt', async ({ page }) => {
      const fehler = [];
      page.on('pageerror', e => fehler.push(e.message));
      await mitStand(page, stand({ spieler: wert, tasche: ['schluessel'] }));
      await expect(page.locator('#weltgo')).toContainText('Weiter');
      await page.locator('#weltgo').click();
      await expect(wahl(page)).toBeVisible();
      await page.locator('[data-sp="junge"]').click();
      await expect(titel(page)).toContainText(R.buero.titel);
      expect(await inTasche(page, 'schluessel')).toBe(true);
      await expect(page.locator('#heldk image[href="img/spieler/junge.webp"]')).toHaveCount(1);
      expect(fehler).toEqual([]);
    });
  }
});

/* ---------- Orte mit Zustand, Wissen und Hören-Orte (A5) ---------- */
const talk = page => page.locator('.play[data-mode="talk"]');
/* Klickt Sprechblasen weg, solange eine offen ist */
async function spricht(page) {
  await talk(page).waitFor({ timeout: 15000 });
  for (let i = 0; i < 12 && (await talk(page).count()); i++) {
    await page.locator('#nx').click();
    await page.waitForTimeout(60);
  }
}
const notiz = page => page.locator('.welt .notiz');
const sagt = page => page.locator('#p .say');
const ohneFehler = page => { const f = []; page.on('pageerror', e => f.push(e.message)); return f; };
/* Spielstand mit Ton an, damit Melodien spielen */
async function mitTon(page, welt, mute) {
  await page.goto('/index.html');
  await page.evaluate(([w, m]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: m, welt: w })); }, [welt, mute]);
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('#sc').waitFor();
}

/* Seit K20 hat das Klavier kein Rätsel „Welches Stück passt?“ mehr; die Art bleibt erlaubt und die Ansicht dafür bestehen.
   Diese Tests legen die alte Fassung des Klaviers als Testdaten an (wie bis K19). */
const altesKlavier = page => page.evaluate(() => {
  const o = RAEUME.arbeitszimmer.orte, i = o.findIndex(x => x.id === 'klavier');
  o[i] = { id: 'klavier', art: 'raetsel', x: o[i].x, y: o[i].y, cap: 'Klavier', mit: 'notenblatt', flagge: 'klavier_gespielt', braucht: ['gehoert:marsch', 'gehoert:walzer', 'gehoert:zuckerfee'],
    sperrgrund: 'T|Ich würde dir gern etwas vorspielen. Aber noch ist die Zeit dafür nicht reif.',
    raetsel: { passt: 'walzer', optionen: ['marsch', 'walzer', 'zuckerfee'], why: 'P|Vergleiche die Noten mit dem Klang. Summ die Melodie noch einmal und zähl mit, wie viele Schläge ein Takt hat!' },
    nach: ['T|Richtig, das war der Blumenwalzer! Nun gehört das Blatt auf das Notenpult.'] };
  zeigeRaum();
});
/* einen Gegenstand in die Hand nehmen (wählen): seit A17 öffnet ein Tipp in der Leiste die Ansicht, dort „In die Hand nehmen“ */
/* Tasche und Hand (A20, K23): Tasche öffnen, einen Gegenstand ansehen, in die Hand nehmen; Inhalt laut Zustand */
async function tascheAuf(page) { await page.locator('#tasche').click(); await page.locator('.ov2.tasche').waitFor(); }
async function ansehenG(page, g) { await tascheAuf(page); await page.locator(`.ov2.tasche .ding[data-g="${g}"]`).click(); await page.locator('.ov2.ansicht').waitFor(); await page.waitForTimeout(450); /* Doppelklick-Schutz: die Knöpfe der Ansicht liegen nah am Tipp auf den Gegenstand */ }
const inTasche = (page, g) => page.evaluate(g => W.z.tasche.includes(g), g);
async function nimm(page, g) {
  if (await page.evaluate(g => W.z.hand === g, g)) return;
  await ansehenG(page, g);
  await page.locator('.ov2.ansicht [data-a="nehmen"]').click();
  await expect.poll(() => page.evaluate(() => W.z.hand)).toBe(g);
  await expect(page.locator('#hand')).toHaveAttribute('aria-label', /^In der Hand: /);
}
/* Ein Blatt aus Stücken zusammensetzen (A17c): Ansicht eines Stücks öffnen, „Zusammensetzen“, dann mit der Tastatur in die Lage der Lösung bringen (WELT.loesung) */
async function legeZusammen(page, blatt) {
  const g = await page.evaluate(id => KOMBI.find(k => k.id === id).stuecke.map(s => s.gegenstand).find(x => W.z.tasche.includes(x)), blatt);
  await ansehenG(page, g);
  await page.locator('.ov2.ansicht [data-a="legen"]').click();
  await page.locator('.ov2.legen').waitFor();
  const ziel = await page.evaluate(id => WELT.loesung(KOMBI, id), blatt);
  for (let i = 0; i < ziel.length && (await page.locator('.ov2.legen').count()); i++) {
    // das Stück, das an Platz i gehört, mit Pfeil links dorthin schieben
    for (let n = 0; n < ziel.length; n++) {
      const da = await page.locator('.ov2.legen .stueck').evaluateAll(l => l.map(b => b.getAttribute('aria-label')));
      const name = await page.evaluate(g => GEGENSTAENDE[g].name, ziel[i].gegenstand);
      const j = da.findIndex(t => t.startsWith(name + ','));
      if (j <= i) break;
      await page.locator(`.ov2.legen .stueck[data-i="${j}"]`).focus();
      await page.keyboard.press('ArrowLeft');
    }
  }
  for (let i = 0; i < ziel.length && (await page.locator('.ov2.legen').count()); i++) {
    const b = page.locator(`.ov2.legen .stueck[data-i="${i}"]`);
    if (await b.count() && (await b.getAttribute('data-dreh')) !== '0') { await b.focus(); await page.keyboard.press('r'); }
  }
  await expect(page.locator('.ov2.legen')).toHaveCount(0, { timeout: 5000 });
}
const marktStand = (zusatz = {}) => stand({ raum: 'markt', pos: [60, 88], ...zusatz });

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

test.describe('Orte: Tastatur und Beschriftung', () => {
  test('alle Tippstellen sind Schaltflächen mit Beschriftung, die Drehorgel lässt sich mit Enter spielen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitTon(page, marktStand(), true);
    const orte = page.locator('#spl [data-id]');
    const n = await orte.count();
    expect(n).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < n; i++) {
      await expect(orte.nth(i)).toHaveAttribute('role', 'button');
      const verborgen = await orte.nth(i).evaluate(g => WELT.versteckt(WELT.ort(RAEUME, W.z.raum, g.dataset.id)) && !g.classList.contains('gefunden'));
      await expect(orte.nth(i)).toHaveAttribute('tabindex', verborgen ? '-1' : '0'); // B8: Verstecke nicht in der Tab-Folge
      expect((await orte.nth(i).getAttribute('aria-label')).length).toBeGreaterThan(2);
    }
    await ort(page, 'drehorgel').focus();
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    await spricht(page);
    await expect(notiz(page)).toContainText(await page.evaluate(() => KATALOG.melodien.marsch.fundort)); // seit K20 mit dem Namen, den die Drehorgel nennt
    // nach der Antwort liegt der Fokus wieder auf einem Ort
    expect(await page.evaluate(() => !!document.activeElement.closest('#spl [data-id]'))).toBe(true);
    expect(fehler).toEqual([]);
  });
});

/* ---------- Karte: Tastatur, Fahrt, Beschriftung (A8b) ---------- */
test.describe('Karte nachgebessert', () => {
  const oeffne = async page => { await ort(page, 'wegweiser').click(); await karte(page).waitFor(); };
  const imFenster = page => page.evaluate(() => !!document.activeElement.closest('.ov2.karte'));
  const marke = async page => (await page.locator('#kmarke').getAttribute('transform')).match(/-?[\d.]+/g).map(Number);

  test('Escape schließt auch nach einem Mausklick auf den Titel oder neben die Box', async ({ page }) => {
    await neuesSpiel(page);
    for (const wo of ['titel', 'rand']) {
      await oeffne(page);
      if (wo === 'titel') await karte(page).locator('.mbox .q').click();
      else await karte(page).click({ position: { x: 3, y: 3 } });
      expect(await page.evaluate(() => document.activeElement.matches('button')), wo).toBe(false);
      await page.keyboard.press('Escape');
      await expect(karte(page), wo).toHaveCount(0);
      await expect(page.locator('.play'), wo).not.toHaveAttribute('inert', '');
    }
  });

  test('Tab und Shift+Tab laufen im Kreis, auch wenn der Fokus auf body liegt', async ({ page }) => {
    await neuesSpiel(page);
    await oeffne(page);
    await page.evaluate(() => document.activeElement.blur());
    expect(await page.evaluate(() => document.activeElement.tagName)).toBe('BODY');
    await page.keyboard.press('Tab');
    expect(await imFenster(page)).toBe(true);
    await expect(page.locator(':focus')).toHaveAttribute('data-st', 'markt'); // erste Schaltfläche in der Reihenfolge
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator(':focus')).toHaveAttribute('id', 'kzu'); // letzte Schaltfläche
  });

  test('die aktuelle Station im Außenraum zu wählen, lässt Raum und Standort unverändert', async ({ page }) => {
    await mitStand(page, stand({ raum: 'theater_aussen', pos: [60, 90] }));
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await ort(page, 'strasse').click();
    await karte(page).waitFor();
    const vorher = await gespeichert(page);
    expect(vorher.pos).not.toEqual([20, 90]); // der Einstieg von „Theater“ wäre ein anderer Punkt
    await karte(page).locator('button[data-st="theater"]').click();
    await expect(karte(page)).toHaveCount(0);
    const nachher = await gespeichert(page);
    expect(nachher.raum).toBe('theater_aussen');
    expect(nachher.pos).toEqual(vorher.pos);
    expect(await page.evaluate(() => document.activeElement.dataset.id)).toBe('strasse');
  });

  test('Pins und Beschriftungen stehen so im Markup, wie karteGeometrie sie liefert', async ({ page }) => {
    await neuesSpiel(page);
    await oeffne(page);
    const m = await page.evaluate(() => {
      const geo = karteGeometrie(sichtbareKarte(KARTE, WELT.stationen(W.z, KARTE), 'markt'), 'markt');
      return geo.pins.map(p => {
        const g = document.querySelector(`.kartesvg g.pin[data-st="${p.id}"]`), t = g.querySelector('text');
        return { id: p.id, soll: p, transform: g.getAttribute('transform'), y: +t.getAttribute('y'), x: +(t.getAttribute('x') || 0), anker: t.getAttribute('text-anchor'), hier: g.classList.contains('hier') };
      });
    });
    expect(m).toHaveLength(await page.evaluate(() => WELT.stationen(W.z, KARTE).length));
    for (const e of m) {
      expect(e.transform, e.id).toBe(`translate(${e.soll.x} ${e.soll.y})`);
      expect(e.y, e.id).toBeCloseTo(e.soll.ly - e.soll.y, 1);
      expect(e.x, e.id).toBeCloseTo(e.soll.lx - e.soll.x, 1);
      expect(e.anker, e.id).toBe(e.soll.anker);
      expect(e.hier, e.id).toBe(e.id === 'markt');
    }
  });

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });

    test('die Marke startet an der aktuellen Station und läuft zum Ziel', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      const s = await page.evaluate(() => KARTE.stationen);
      expect(await marke(page)).toEqual([s.markt.x, s.markt.y]);
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(500);
      const mitte = await marke(page), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const ziel = [s.theater.x, s.theater.y], start = [s.markt.x, s.markt.y];
      expect(d(mitte, start)).toBeGreaterThan(5);
      expect(d(mitte, ziel)).toBeLessThan(d(start, ziel));
      await expect(titel(page)).toContainText(R.theater_aussen.titel, { timeout: 6000 });
    });

    test('die längste Fahrt dauert höchstens 2,5 Sekunden', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      // Zeit im Browser messen: vom Klick auf das Ziel bis die Karte aus dem Dokument verschwindet
      const dauer = await page.evaluate(() => new Promise(res => {
        const b = document.querySelector('.ov2.karte button[data-st="theater"]'), t0 = performance.now();
        const w = setInterval(() => { if (!document.querySelector('.ov2.karte')) { clearInterval(w); res(performance.now() - t0); } }, 20);
        b.click();
      }));
      expect(dauer).toBeGreaterThan(800); // man sieht die Fahrt
      expect(dauer).toBeLessThan(2500);
    });

    test('ein Pin mitten in der Fahrt startet keine zweite Fahrt', async ({ page }) => {
      await neuesSpiel(page);
      await page.evaluate(() => { window.__reisen = 0; const o = WELT.reise; WELT.reise = (...a) => { window.__reisen++; return o(...a); }; });
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(300);
      await karte(page).locator('svg.kartesvg g.pin[data-st="buchladen"] circle.treffer').click({ force: true });
      await expect(karte(page)).toHaveCount(0, { timeout: 6000 });
      await page.waitForTimeout(500);
      await expect(titel(page)).toContainText(R.theater_aussen.titel);
      expect(await page.evaluate(() => window.__reisen)).toBe(1);
      expect((await gespeichert(page)).raum).toBe('theater_aussen');
    });

    test('Escape mit dem Fokus auf der Karte selbst schließt sie mitten in der Fahrt nicht', async ({ page }) => {
      await neuesSpiel(page);
      await ort(page, 'wegweiser').dispatchEvent('click');
      await karte(page).waitFor();
      await karte(page).locator('button[data-st="theater"]').click();
      await page.waitForTimeout(300);
      expect(await imFenster(page)).toBe(true); // der gesperrte Knopf nimmt den Fokus nicht mit auf die Seite
      await page.evaluate(() => document.querySelector('.ov2.karte').focus());
      await page.keyboard.press('Escape');
      await page.keyboard.press('Tab');
      await expect(karte(page)).toHaveCount(1);
      await expect(page.locator('.play')).toHaveAttribute('inert', '');
      await expect(titel(page)).toContainText(R.theater_aussen.titel, { timeout: 6000 });
    });
  });
});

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
    await expect(inh.locator('svg.noten ellipse')).toHaveCount(KAT.melodien.marsch.noten.length);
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

/* ---------- Gespräche mit Auswahl (A7) ---------- */
test.describe('Gespräche', () => {
  /* Im Arbeitszimmer mit hat_gehoert: Tschaikowski zeigt drei Antworten (Lebenslauf, Melodien, „Ich schaue mich noch um.“); „Ich habe etwas gefunden!“ erst mit blatt_ganz */
  const zimmer = (zusatz = {}) => stand({ raum: 'arbeitszimmer', pos: [26, 92], ...zusatz, flaggen: { hat_gehoert: true, ...(zusatz.flaggen || {}) } });
  /* sichtbare Antworten eines Knotens laut Daten und Stand: [{text, weiter}] */
  const sichtbar = (page, kid) => page.evaluate(k => { const o = RAEUME.arbeitszimmer.orte.find(x => x.id === 'tsch'); return WELT.knoten(W.z, RAEUME, 'tsch', k).optionen.map(a => ({ text: a.text, weiter: o.knoten[k].optionen[a.i].weiter || null })); }, kid);
  const antw = page => page.locator('.antw .opt');
  const beenden = page => page.locator('#gend');
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
  }
  /* Knoten des Gesprächs mit Tschaikowski laut Daten (die Texte ändern sich noch) */
  const knotenDaten = page => page.evaluate(() => RAEUME.arbeitszimmer.orte.find(o => o.id === 'tsch').knoten);
  /* Zahl der sichtbaren Antworten im laufenden Knoten laut Daten */
  const antwortZahl = page => page.evaluate(() => WELT.knoten(W.z, RAEUME, W.gespraech.ort, W.gespraech.knoten).optionen.length);
  /* Tschaikowski antippen und die Begrüßung wegklicken: die Antworten stehen da */
  async function beginne(page) {
    await ort(page, 'tsch').click();
    await spricht(page);
    await antw(page).first().waitFor();
  }

  test('Tschaikowski: Zeilen, drei Antworten mit Ziffern, Auswahl per Klick, Wissen wird notiert, „Ich schaue mich noch um“ beendet', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, zimmer());
    await ort(page, 'tsch').click();
    await talk(page).waitFor();
    const k = await knotenDaten(page);
    await expect(sagt(page)).toContainText(text(k.hallo.lines[0]));
    await spricht(page);
    const da = await sichtbar(page, 'hallo');
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
    expect(da.length).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < da.length; i++) await expect(antw(page).nth(i)).toHaveText(`${i + 1}. ${da[i].text}`);
    await expect(beenden(page)).toBeVisible();
    await expect(page.locator('.antw')).toHaveAttribute('role', 'group');
    await expect(antw(page).first()).toBeFocused();
    await expect(page.locator('#p')).toHaveClass(/gesp/); // Antworten sitzen am unteren Rand wie die Sprechblasen
    const zumLeben = da.findIndex(a => a.weiter === 'leben'); // die Antwort, die zum Lebenslauf führt (laut Daten)
    await antw(page).nth(zumLeben).click();
    await expect(page.locator('.du')).toHaveText(da[zumLeben].text); // die gewählte Zeile bleibt kurz stehen
    expect((await gespeichert(page)).flaggen.t_gruss).toBe(true); // die Wahl ist sofort gespeichert
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(k.leben.lines[0]));
    expect((await gespeichert(page)).flaggen['gelernt:lebenslauf']).toBeUndefined(); // erst nach dem Lesen
    await spricht(page);
    await expect(notiz(page)).toContainText(await page.evaluate(w => KATALOG.wissen[w].text, k.leben.wissen));
    expect((await gespeichert(page)).flaggen['gelernt:lebenslauf']).toBe(true);
    const leben = await sichtbar(page, 'leben');
    await expect(antw(page)).toHaveCount(leben.length);
    await antw(page).filter({ hasText: leben.find(a => a.weiter === 'wieder').text }).click(); // „Danke, das merke ich mir.“
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(k.wieder.lines[0]));
    await spricht(page);
    await expect(antw(page)).toHaveCount(await page.evaluate(() => WELT.knoten(W.z, RAEUME, 'tsch', 'wieder').optionen.length)); // so viele, wie die Daten jetzt zeigen (ein Gelesenes wiederholt sich als kurzer Verweis)
    await antw(page).filter({ hasText: 'Ich schaue mich noch um.' }).click();
    await expect(page.locator('.antw')).toHaveCount(0);
    await expect(talk(page)).toHaveCount(0);
    await expect(page.locator('#p')).not.toHaveClass(/gesp/);
    expect((await gespeichert(page)).flaggen.t_gruss).toBe(true);
    await expect(page.locator('#spl [data-id]:focus')).toHaveCount(1); // der Fokus ist wieder in der Szene (Figuren stehen seit A24a zuletzt im Bild)
    // das Spiel läuft weiter
    await ort(page, 'tsch').click();
    await talk(page).waitFor();
    expect(fehler).toEqual([]);
  });

  test('mit „Tippstellen zeigen“ trägt jeder Ort in jedem Raum ein Symbol (nie „undefined“), Menschen stehen als Figur da', async ({ page }) => {
    await starte(page, zimmer());
    await page.locator('#tipps').click();
    const alle = await page.evaluate(() => Object.keys(RAEUME).map(r => { W.z.raum = r; zeigeRaum(); return [r, [...document.querySelectorAll('#spl .sp:not(.fig) .em')].map(e => e.textContent)]; }));
    for (const [r, em] of alle) { expect(em.length, r).toBeGreaterThan(0); for (const e of em) expect(e.trim(), r).not.toMatch(/undefined|^$/); }
    await page.evaluate(() => { W.z.raum = 'arbeitszimmer'; zeigeRaum(); });
    await expect(ort(page, 'tsch').locator('.em')).toHaveCount(0);
    await expect(ort(page, 'tsch').locator('image')).toHaveAttribute('href', 'img/fig/tsch.webp');
  });

  test('beim zweiten Antippen beginnt der Knoten „wieder“', async ({ page }) => {
    await starte(page, zimmer({ flaggen: { t_gruss: true } }));
    await ort(page, 'tsch').click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text((await knotenDaten(page)).wieder.lines[0]));
    await spricht(page);
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
  });

  test('die Taste 1 wählt die erste Antwort, Ziffern ohne Antwort und mit Strg tun nichts', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, zimmer());
    await beginne(page);
    await page.keyboard.press('7');
    await page.keyboard.press('0');
    await page.keyboard.press('Control+1');
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
    expect(fehler).toEqual([]);
    await page.keyboard.press('1');
    const erste = (await sichtbar(page, 'hallo'))[0];
    await expect(page.locator('.du')).toHaveText(erste.text);
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text((await knotenDaten(page))[erste.weiter].lines[0]));
  });

  test('die Ziffer der letzten Antwort („Ich schaue mich noch um.“) beendet; doppeltes Drücken wählt nichts doppelt', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, zimmer());
    await beginne(page);
    const n = String(await antwortZahl(page));
    await page.keyboard.press(n);
    await page.keyboard.press(n);
    await expect(page.locator('.antw')).toHaveCount(0);
    expect((await gespeichert(page)).flaggen.t_gruss).toBe(true);
    await expect(talk(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('„Gespräch beenden“ mitten im Gespräch und Escape beenden es, danach lässt es sich neu beginnen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, zimmer());
    await beginne(page);
    await beenden(page).click();
    await expect(page.locator('.antw')).toHaveCount(0);
    await expect(page.locator('.play')).toHaveAttribute('data-mode', 'task');
    await ort(page, 'tsch').click();
    await spricht(page);
    await antw(page).first().waitFor();
    await page.keyboard.press('Escape');
    await expect(page.locator('.antw')).toHaveCount(0);
    await ort(page, 'tsch').click();
    await talk(page).waitFor();
    await spricht(page);
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
    expect(fehler).toEqual([]);
  });

  test('Tastatur: Antworten sind Schaltflächen mit Beschriftung, Enter wählt', async ({ page }) => {
    await starte(page, zimmer());
    await beginne(page);
    const zweite = (await sichtbar(page, 'hallo'))[1], k = await knotenDaten(page);
    await page.keyboard.press('Tab');
    await expect(antw(page).nth(1)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('.du')).toHaveText(zweite.text);
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(k[zweite.weiter].lines[0]));
  });

  test('mit „hat_gehoert“ erscheint die Antwort über Melodien, die Wahl setzt kennt und das Notizbuch zeigt den Namen', async ({ page }) => {
    await starte(page, zimmer({ flaggen: { hat_gehoert: true, 'gehoert:marsch': true } }));
    await beginne(page);
    await expect(antw(page)).toHaveCount((await sichtbar(page, 'hallo')).length);
    await antw(page).filter({ hasText: 'Ich habe unterwegs Melodien gehört.' }).click();
    await talk(page).waitFor();
    await spricht(page);
    await antw(page).filter({ hasText: 'Drehorgel' }).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText('Der Marsch');
    await spricht(page);
    expect((await gespeichert(page)).flaggen['kennt:marsch']).toBe(true);
    await page.locator('#nbbtn').click();
    await expect(page.locator('.ov2.notizbuch [role="tabpanel"]')).toContainText(KAT.melodien.marsch.name);
  });

  test('Wiederholungsfall: ein schon gelesener Knoten meldet nichts mehr als neu', async ({ page }) => {
    await starte(page, zimmer({ flaggen: { 'gelernt:lebenslauf': true, t_gruss: true } }));
    await page.evaluate(() => { W.busy = true; gespraech({ art: 'gespraech', ort: 'tsch', knoten: 'leben' }); });
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text((await knotenDaten(page)).leben.verweis[0])); // schon gelesen: der kurze Verweis
    await spricht(page);
    await antw(page).first().waitFor();
    await expect(notiz(page)).toHaveCount(0); // kein zweites „Notiert“
    expect((await gespeichert(page)).flaggen['gelernt:lebenslauf']).toBe(true);
  });

  test('Buchhändler: der erste Besuch notiert das Märchen von Hoffmann', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ raum: 'buchladen', pos: [28, 92] }));
    // Die Sprecherkennung „B“ fehlt noch in app.js und data.js (FIG, WHO; Wunsch an den Auftraggeber). Bis dahin ein Platzhalter, damit die Ansicht geprüft ist.
    await page.evaluate(() => { if (!FIG.B) { FIG.B = ['buch', 'l']; WHO.B = ['📚', 'Buchhändler']; } });
    await ort(page, 'buchhaendler').click();
    await spricht(page);
    await antw(page).first().click(); // „Was ist das für ein Buch am Fenster?“
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText('Hoffmann');
    await spricht(page);
    await expect(notiz(page)).toContainText('Hoffmann');
    await expect(antw(page)).toHaveCount(2);
    expect(fehler).toEqual([]);
  });

  test('bei offenem Notizbuch wählen Ziffern nichts, die Antworten bleiben nach dem Schließen', async ({ page }) => {
    await starte(page, zimmer());
    await beginne(page);
    await page.locator('#nbbtn').click();
    await expect(page.locator('.ov2.notizbuch')).toBeVisible();
    await page.locator('.ov2.notizbuch .buchbild').click({ position: { x: 3, y: 3 } });
    await page.keyboard.press('1');
    await page.keyboard.press('3');
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
    await page.keyboard.press('Escape'); // schließt nur das Notizbuch, beendet das Gespräch nicht
    await expect(page.locator('.ov2.notizbuch')).toHaveCount(0);
    await expect(antw(page)).toHaveCount(await antwortZahl(page));
    expect((await gespeichert(page)).flaggen.t_gruss).toBeUndefined();
    await page.keyboard.press('2');
    await expect(page.locator('.du')).toHaveText((await sichtbar(page, 'hallo'))[1].text);
  });

  test('wird das Spiel mitten im Gespräch verlassen, bleibt nichts hängen (Tasten, Zeitgeber)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, zimmer());
    await beginne(page);
    await antw(page).first().click();
    await page.evaluate(() => draw()); // während die gewählte Zeile steht
    await page.waitForTimeout(1000);
    await page.keyboard.press('1');
    await page.keyboard.press('Escape');
    expect(fehler).toEqual([]);
    await expect(page.locator('.antw')).toHaveCount(0);
    await expect(talk(page)).toHaveCount(0);
  });

  test('im niedrigen Querformat (568×320) sind Antworten und „Gespräch beenden“ mindestens 44 px hoch und liegen im Bild', async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await starte(page, zimmer({ flaggen: { hat_gehoert: true, 'gehoert:marsch': true, blatt_ganz: true } })); // mit dem ganzen Blatt: vier Antworten
    await beginne(page);
    await expect(antw(page)).toHaveCount(4);
    const m = await page.evaluate(() => {
      const r = e => { const b = e.getBoundingClientRect(); return { h: b.height, t: b.top, b: b.bottom, l: b.left, r: b.right }; };
      return { kn: [...document.querySelectorAll('.antw .opt, #gend')].map(r), p: r(document.querySelector('#p')), doc: document.documentElement.scrollHeight - document.documentElement.clientHeight, pscroll: document.querySelector('#p').scrollHeight - document.querySelector('#p').clientHeight };
    });
    for (const k of m.kn) { expect(k.h).toBeGreaterThanOrEqual(44); expect(k.t).toBeGreaterThanOrEqual(0); expect(k.b).toBeLessThanOrEqual(320); expect(k.l).toBeGreaterThanOrEqual(0); expect(k.r).toBeLessThanOrEqual(568); }
    expect(m.doc).toBeLessThanOrEqual(0);
    expect(m.pscroll).toBeLessThanOrEqual(0); // alle vier Antworten und „beenden“ ohne Scrollen im Fenster
  });
});

test.describe('Rätsel „Welches Stück passt?“', () => {
  const nbk = page => page.locator('#nbbtn');
  const nb = page => page.locator('.ov2.notizbuch');
  const gehoert = (...ids) => Object.fromEntries(ids.map(i => ['gehoert:' + i, true]));
  const ALLE = gehoert('marsch', 'walzer', 'zuckerfee');
  const passt = page => page.locator('#p .passt');
  const spielKnoepfe = page => passt(page).locator('.kl [data-clip]');
  const waehlKnoepfe = page => passt(page).locator('.kl .opt');
  const mp3 = c => `audio/${c}.mp3`;
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await altesKlavier(page);
  }
  const klavierStand = (zusatz = {}) => stand({ raum: 'arbeitszimmer', pos: [26, 92], tasche: ['notenblatt'], flaggen: ALLE, ...zusatz });
  /* das Notenblatt in der Leiste wählen und das Klavier antippen */
  async function amKlavier(page, welt = klavierStand()) {
    await starte(page, welt);
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
  }
  /* die Reihenfolge der Klänge als Dateinamen, so wie sie in den Knöpfen 1 bis n stehen */
  const reihe = page => spielKnoepfe(page).evaluateAll(l => l.map(b => b.dataset.clip));
  const aktuellerKlang = page => page.evaluate(() => mu.src);
  /* Reihenfolge fest vorgeben: Math.random liefert immer denselben Wert */
  const zufall = (page, wert) => page.addInitScript(w => { Math.random = () => w; }, wert);
  const richtigerKnopf = async page => (await reihe(page)).indexOf(A('walzer'));

  test('das Klavier mit gewähltem Notenblatt zeigt Notenbild, drei Klänge ohne Namen und die Frage', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    await expect(page.locator('#p .q')).toContainText('Welcher Klang passt zu den Noten?');
    const bild = passt(page).locator('svg.noten');
    await expect(bild).toHaveCount(1);
    await expect(bild).toHaveAttribute('aria-label', 'Notenbild im 3/4-Takt, 5 Noten'); // das Blatt des Blumenwalzers
    await expect(bild.locator('ellipse')).toHaveCount(5);
    const sv = await bild.boundingBox();
    expect(sv.height).toBeGreaterThanOrEqual(80);
    expect(sv.width).toBeGreaterThanOrEqual(150);
    await expect(spielKnoepfe(page)).toHaveCount(3);
    await expect(waehlKnoepfe(page)).toHaveCount(3);
    expect([...(await reihe(page))].sort()).toEqual([A('marsch'), A('walzer'), A('zuckerfee')]);
    for (let n = 0; n < 3; n++) {
      await expect(spielKnoepfe(page).nth(n)).toHaveAccessibleName(`Klang ${n + 1} anhören`);
      await expect(waehlKnoepfe(page).nth(n)).toHaveAccessibleName(`Das ist Klang ${n + 1}`);
      for (const k of [spielKnoepfe(page).nth(n), waehlKnoepfe(page).nth(n)]) {
        const b = await k.boundingBox();
        expect(b.width, `Knopf ${n + 1} breit`).toBeGreaterThanOrEqual(44);
        expect(b.height, `Knopf ${n + 1} hoch`).toBeGreaterThanOrEqual(44);
      }
    }
    // die Namen der Stücke stehen nirgends zu lesen oder in einer Beschriftung
    const sichtbar = await page.locator('#p').evaluate(p => p.innerText + ' ' + [...p.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' '));
    for (const name of ['Marsch', 'Blumenwalzer', 'Walzer', 'Zuckerfee']) expect(sichtbar, name).not.toContain(name);
    // Notizbuch-Knopf und Zurück liegen oben rechts und überdecken nichts
    await expect(nbk(page)).toBeVisible();
    await expect(page.locator('#zurueck')).toBeVisible();
    const a = await nbk(page).boundingBox(), z = await page.locator('#zurueck').boundingBox(), pz = await passt(page).boundingBox();
    expect(a.x + a.width <= z.x || z.x + z.width <= a.x).toBe(true);
    expect(pz.y).toBeGreaterThanOrEqual(Math.max(a.y + a.height, z.y + z.height) - 1);
    expect(fehler).toEqual([]);
  });

  test('ohne Notenblatt in der Hand und ohne alle drei Melodien öffnet sich das Rätsel nicht', async ({ page }) => {
    await starte(page, klavierStand());
    await ort(page, 'klavier').click(); // Notenblatt nicht gewählt
    await spricht(page);
    await expect(passt(page)).toHaveCount(0);
    await expect(page.locator('.world.raetsel')).toHaveCount(0);
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await altesKlavier(page);
    // mit Blatt, aber eine Melodie fehlt: das tut der Kern, die Ansicht öffnet das Rätsel nicht von selbst
    await page.evaluate(() => { W.z.flaggen = { 'gehoert:marsch': true }; });
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await spricht(page);
    await expect(passt(page)).toHaveCount(0);
  });

  test('Knopf n spielt den n-ten Klang, ein anderer Knopf löst ihn ab', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    const dateien = await reihe(page);
    for (const n of [2, 0, 1]) {
      await spielKnoepfe(page).nth(n).click();
      expect(await aktuellerKlang(page)).toContain(mp3(dateien[n]));
    }
    // Hören ist kein Raten: es verändert nichts am Rätsel
    await expect(passt(page).locator('.opt.bad, .opt.ok')).toHaveCount(0);
    await expect(page.locator('#nx')).toHaveCount(0);
    expect((await gespeichert(page)).flaggen.klavier_gespielt).toBeUndefined();
    expect(fehler).toEqual([]);
  });

  test('falsche Wahl: freundlicher Hinweis ohne Verraten, der Knopf ist markiert, das Rätsel bleibt offen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    const r = await richtigerKnopf(page), falsch = r === 0 ? 1 : 0;
    await spielKnoepfe(page).nth(r).click(); // ein Klang läuft
    await page.evaluate(() => { window.__pausen = 0; const o = mu.pause.bind(mu); mu.pause = () => { window.__pausen++; return o(); }; });
    await waehlKnoepfe(page).nth(falsch).click();
    expect(await page.evaluate(() => window.__pausen)).toBeGreaterThanOrEqual(1); // die Wahl hält den Klang an
    await expect(waehlKnoepfe(page).nth(falsch)).toHaveClass(/shake/);
    await expect(waehlKnoepfe(page).nth(falsch)).toHaveClass(/bad/);
    await expect(waehlKnoepfe(page).nth(falsch)).toBeDisabled();
    await expect(waehlKnoepfe(page).nth(falsch)).toHaveAccessibleName(`Klang ${falsch + 1}: nicht richtig`);
    await expect(waehlKnoepfe(page).nth(r)).not.toHaveClass(/ok|bad/);
    await expect(waehlKnoepfe(page).nth(r)).toBeEnabled();
    await expect(page.locator('#fb')).toContainText('Vergleiche die Noten mit dem Klang');
    for (const verrat of ['Walzer', 'Marsch', 'Zuckerfee', 'richtig ist']) await expect(page.locator('#fb')).not.toContainText(verrat);
    await expect(page.locator('#nx')).toHaveCount(0);
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    const s = await gespeichert(page);
    expect(s.flaggen.klavier_gespielt).toBeUndefined();
    expect(s.erledigt['arbeitszimmer.klavier']).toBeUndefined();
    expect(s.tasche).toContain('notenblatt');
    // der Klang lässt sich weiter anhören, auch beim abgelehnten Knopf
    await spielKnoepfe(page).nth(falsch).click();
    expect(await aktuellerKlang(page)).toContain(mp3((await reihe(page))[falsch]));
    // ein Klick auf den schon abgelehnten Knopf ändert nichts
    await waehlKnoepfe(page).nth(falsch).click({ force: true });
    await expect(page.locator('#nx')).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('bei reduzierter Bewegung wackelt der falsche Knopf nicht', async ({ page }) => {
    await amKlavier(page);
    const falsch = (await richtigerKnopf(page)) === 0 ? 1 : 0;
    await waehlKnoepfe(page).nth(falsch).click();
    expect(await waehlKnoepfe(page).nth(falsch).evaluate(b => getComputedStyle(b).animationName)).toBe('none');
  });

  test('richtige Wahl: Knopf grün, alle Wahl-Knöpfe gesperrt, erst dann zählt das Rätsel; Weiter bringt die Erzählung und erledigt das Klavier', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    const r = await richtigerKnopf(page);
    await waehlKnoepfe(page).nth(r).click();
    await expect(waehlKnoepfe(page).nth(r)).toHaveClass(/ok/);
    await expect(waehlKnoepfe(page).nth(r)).toHaveAccessibleName(`Klang ${r + 1}: richtig`);
    for (let n = 0; n < 3; n++) await expect(waehlKnoepfe(page).nth(n)).toBeDisabled();
    await expect(passt(page).locator('.opt.bad')).toHaveCount(0);
    await expect(page.locator('#p .fb')).toContainText('Richtig!');
    await expect(page.locator('#nx')).toBeVisible();
    await expect(page.locator('#nx')).toBeFocused(); // der Fokus geht nicht verloren
    await expect(page.locator('#zurueck')).toBeHidden();
    // Hören bleibt möglich
    await spielKnoepfe(page).nth(0).click();
    await page.locator('#nx').click();
    await expect(talk(page)).toBeVisible();
    await expect(sagt(page)).toContainText(KAT.melodien.walzer.name);
    await spricht(page);
    await expect(page.locator('.world.raetsel')).toHaveCount(0);
    await expect(passt(page)).toHaveCount(0);
    await expect(ort(page, 'klavier')).toHaveClass(/done/);
    const s = await gespeichert(page);
    expect(s.flaggen.klavier_gespielt).toBe(true);
    expect(s.erledigt['arbeitszimmer.klavier']).toBe(true);
    expect(fehler).toEqual([]); // das Notenpult hat seit K20 einen eigenen Ablauf (Tests „Notenpult (A17a)“)
  });

  test('erst falsch, dann richtig, und beim ersten Versuch richtig: beide lösen, jeweils genau einmal', async ({ page }) => {
    await amKlavier(page);
    const r = await richtigerKnopf(page), falsche = [0, 1, 2].filter(n => n !== r);
    for (const f of falsche) {
      await waehlKnoepfe(page).nth(f).click();
      await expect(waehlKnoepfe(page).nth(f)).toHaveClass(/bad/);
    }
    await expect(page.locator('#nx')).toHaveCount(0);
    await waehlKnoepfe(page).nth(r).click();
    await expect(page.locator('#nx')).toHaveCount(1);
    // der Hinweis ist nach dem Lösen weg
    await expect(page.locator('#fb .bub')).toHaveCount(0);
    // die Sterne stiegen einmal: kein zweites Lösen durch doppelte Klicks
    const st = await page.evaluate(() => P.st);
    await waehlKnoepfe(page).nth(r).click({ force: true });
    await waehlKnoepfe(page).nth(falsche[0]).click({ force: true });
    expect(await page.evaluate(() => P.st)).toBe(st);
    await expect(page.locator('#p .fb')).toHaveCount(1);
    await expect(page.locator('#nx')).toHaveCount(1);
  });

  test('die Reihenfolge hängt vom Zufall ab, bleibt aber nach „Zurück zum Raum“ gleich', async ({ page }) => {
    await zufall(page, 0.99);
    await amKlavier(page);
    expect(await reihe(page)).toEqual([A('walzer'), A('zuckerfee'), A('marsch')]); // ähnliches Stück gleich hinter dem richtigen: nur im festen Zufall
    // Zurück in den Raum und wieder hinein: gleiche Nummern, auch wenn der Zufall jetzt anders wäre
    await page.evaluate(() => { Math.random = () => 0; });
    for (let i = 0; i < 3; i++) {
      await page.locator('#zurueck').click();
      await expect(passt(page)).toHaveCount(0);
      await nimm(page, 'notenblatt');
      await ort(page, 'klavier').click();
      await passt(page).waitFor();
      expect(await reihe(page), `Durchgang ${i}`).toEqual([A('walzer'), A('zuckerfee'), A('marsch')]);
    }
    // eine falsche Wahl und das Notizbuch ändern die Reihenfolge ebenfalls nicht
    await waehlKnoepfe(page).nth(1).click();
    await nbk(page).click();
    await page.keyboard.press('Escape');
    expect(await reihe(page)).toEqual([A('walzer'), A('zuckerfee'), A('marsch')]);
  });

  test('anderer Zufall, andere Reihenfolge: die richtige Antwort steht nicht immer an derselben Stelle', async ({ page }) => {
    await zufall(page, 0);
    await amKlavier(page);
    expect(await reihe(page)).toEqual([A('zuckerfee'), A('marsch'), A('walzer')]);
  });

  test('Zurück zum Raum: Leiste und Klavier sind wieder frei, nichts ist gelöst', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    await page.locator('#zurueck').click();
    await expect(passt(page)).toHaveCount(0);
    await expect(page.locator('.world.raetsel')).toHaveCount(0);
    expect(await inTasche(page, 'notenblatt')).toBe(true);
    await expect(ort(page, 'klavier')).not.toHaveClass(/done/);
    expect((await gespeichert(page)).flaggen.klavier_gespielt).toBeUndefined();
    expect(fehler).toEqual([]);
  });

  test('Tastatur: Ziffer n spielt Klang n und stellt den Fokus auf „Das ist Klang n“, Enter wählt; fremde Ziffern tun nichts', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    const dateien = await reihe(page);
    for (const n of [2, 1, 3]) {
      await page.keyboard.press(String(n));
      expect(await aktuellerKlang(page), `Ziffer ${n}`).toContain(mp3(dateien[n - 1]));
      await expect(waehlKnoepfe(page).nth(n - 1)).toBeFocused();
    }
    const vorher = await aktuellerKlang(page);
    await page.evaluate(() => { window.__plays = 0; const o = mu.play.bind(mu); mu.play = () => { window.__plays++; return o(); }; });
    for (const k of ['4', '0', '9', 'a']) await page.keyboard.press(k);
    for (const k of ['Control+1', 'Alt+2', 'Meta+3', 'Shift+1']) await page.keyboard.press(k);
    expect(await page.evaluate(() => window.__plays)).toBe(0); // weder fremde Ziffern noch Tasten mit Umschalter
    expect(await aktuellerKlang(page)).toBe(vorher);
    await expect(waehlKnoepfe(page).nth(2)).toBeFocused();
    // Ziffer, dann Enter wählt genau diesen Klang
    const r = await richtigerKnopf(page);
    await page.keyboard.press(String(r + 1));
    await page.keyboard.press('Enter');
    await expect(waehlKnoepfe(page).nth(r)).toHaveClass(/ok/);
    await expect(page.locator('#nx')).toBeFocused();
    expect(fehler).toEqual([]);
  });

  test('Tastatur: nach einer falschen Wahl landet der Fokus nicht im Leeren, Ziffer auf den abgelehnten Klang spielt ihn', async ({ page }) => {
    await amKlavier(page);
    const r = await richtigerKnopf(page), f = r === 0 ? 1 : 0;
    await page.keyboard.press(String(f + 1));
    await page.keyboard.press('Enter');
    await expect(waehlKnoepfe(page).nth(f)).toHaveClass(/bad/);
    expect(await page.evaluate(() => document.activeElement !== document.body && !!document.activeElement.closest('#p'))).toBe(true);
    await page.locator('#zurueck').focus(); // der Fokus liegt woanders: die Ziffer holt ihn auf den Hör-Knopf des abgelehnten Klangs
    await page.keyboard.press(String(f + 1));
    expect(await aktuellerKlang(page)).toContain(mp3((await reihe(page))[f]));
    await expect(spielKnoepfe(page).nth(f)).toBeFocused();
  });

  test('Tastatur: Tab erreicht alle Knöpfe des Rätsels, auch Notizbuch und Zurück', async ({ page }) => {
    await amKlavier(page);
    const erreicht = new Set();
    await page.evaluate(() => document.activeElement.blur());
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      erreicht.add(await page.evaluate(() => { const e = document.activeElement; return e ? (e.id || e.getAttribute('aria-label') || e.className) : ''; }));
    }
    for (const n of [1, 2, 3]) { expect(erreicht, `Klang ${n}`).toContain(`Klang ${n} anhören`); expect(erreicht, `Wahl ${n}`).toContain(`Das ist Klang ${n}`); }
    expect(erreicht).toContain('zurueck');
    expect(erreicht).toContain('nbbtn');
  });

  test('Notizbuch im Rätsel: Seite dahinter gesperrt, Ziffern und Escape erreichen das Rätsel nicht, danach unverändert', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page, klavierStand({ flaggen: { ...ALLE, 'kennt:marsch': true } }));
    const reihe0 = await reihe(page), klang0 = await aktuellerKlang(page);
    await nbk(page).click();
    await expect(nb(page)).toBeVisible();
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    // die Titel so, wie das Notizbuch sie laut Daten zeigt (seit K20 kennt das Kind die Namen gehörter Melodien)
    const inh = nb(page).locator('[role="tabpanel"]');
    await expect(inh).toBeVisible();
    for (const t of await page.evaluate(() => WELT.notizbuch(W.z, KATALOG, RAEUME).melodien.map(m => m.titel))) expect(await imAbschnitt(page, `.mel > b:text-is("${t}")`), t).toBe(1);
    for (const k of ['1', '2', '3']) await page.keyboard.press(k);
    await page.locator('.ov2.notizbuch .buchbild').click({ position: { x: 3, y: 3 } });
    for (const k of ['1', '2', '3', 'Enter']) await page.keyboard.press(k);
    expect(await aktuellerKlang(page)).toBe(klang0); // kein Klang aus dem Rätsel
    await expect(passt(page).locator('.opt.bad, .opt.ok')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(nb(page)).toHaveCount(0);
    await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    await expect(nbk(page)).toBeFocused();
    await expect(passt(page)).toHaveCount(1);
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    expect(await reihe(page)).toEqual(reihe0);
    // und die Ziffern gehören dem Rätsel wieder
    await page.keyboard.press('2');
    expect(await aktuellerKlang(page)).toContain(mp3(reihe0[1]));
    expect(fehler).toEqual([]);
  });

  test('nach dem Rätsel reagieren Ziffern nirgends mehr, auch nicht nach „Zurück zum Raum“ und nach dem erneuten Öffnen nur einmal', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    await page.locator('#zurueck').click();
    const vorher = await aktuellerKlang(page);
    for (const k of ['1', '2', '3']) await page.keyboard.press(k);
    expect(await aktuellerKlang(page)).toBe(vorher);
    // erneut öffnen: eine Ziffer startet den Klang genau einmal (Zähler an Audio.play)
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
    await page.evaluate(() => { window.__plays = 0; const o = mu.play.bind(mu); mu.play = () => { window.__plays++; return o(); }; });
    await page.keyboard.press('1');
    expect(await page.evaluate(() => window.__plays)).toBe(1);
    expect(fehler).toEqual([]);
  });

  test('wird das Spiel im Rätsel verlassen, bleibt kein Tastenhörer zurück', async ({ page }) => {
    const fehler = ohneFehler(page);
    await amKlavier(page);
    await page.evaluate(() => { window.__plays = 0; const o = mu.play.bind(mu); mu.play = () => { window.__plays++; return o(); }; });
    await page.evaluate(() => draw()); // zurück zur Übersicht
    await expect(page.locator('#weltgo')).toBeVisible();
    for (const k of ['1', '2', '3']) await page.keyboard.press(k);
    expect(await page.evaluate(() => window.__plays)).toBe(0);
    expect(fehler).toEqual([]);
  });

  test('Summen: ohne Datei kein Knopf (das Spiel stockt nicht), mit Datei ein Knopf „Summen“, der spielt', async ({ page }) => {
    const summen = KAT.melodien.walzer.summen;
    await fehltDatei(page, 'audio/' + summen + '.mp3'); // die Summen-Datei fällt gezielt aus
    await amKlavier(page);
    await page.waitForTimeout(600);
    await expect(passt(page).locator(`[data-clip="${summen}"]`)).toHaveCount(0);
    await expect(spielKnoepfe(page)).toHaveCount(3);
    await page.unrouteAll(); // jetzt die echte Datei
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await altesKlavier(page);
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    const s = passt(page).locator(`.blatt [data-clip="${summen}"]`);
    await expect(s).toHaveCount(1);
    await expect(s).toHaveText(/summe/i);
    const b = await s.boundingBox();
    expect(b.height).toBeGreaterThanOrEqual(44);
    await s.click();
    expect(await aktuellerKlang(page)).toContain('audio/' + summen + '.mp3');
    // der Summen-Knopf zählt nicht als Klang-Knopf und beeinflusst die Nummern nicht
    await expect(spielKnoepfe(page)).toHaveCount(3);
  });

  test('ein beschädigtes Notenbild stört das Rätsel nicht: es bleibt lösbar', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, klavierStand());
    await page.evaluate(() => { KATALOG.melodien.walzer.takt = 'kaputt'; });
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
    await expect(passt(page).locator('svg.noten')).toHaveCount(0);
    await expect(spielKnoepfe(page)).toHaveCount(3);
    await waehlKnoepfe(page).nth(await richtigerKnopf(page)).click();
    await expect(page.locator('#nx')).toBeVisible();
    expect(fehler).toEqual([]);
  });

  test('Namen in den Beschriftungen kommen nur als Text an: Tags in Melodiedaten laufen nicht', async ({ page }) => {
    await starte(page, klavierStand());
    await page.evaluate(() => { KATALOG.melodien.marsch.ausschnitt = 'nk/marsch"><img src=x onerror="window.__xss=1">'; });
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    await expect(passt(page).locator('img')).toHaveCount(0);
  });

  test('„Neu beginnen“ mischt neu: die Reihenfolge gilt nur für ein Spielen', async ({ page }) => {
    await zufall(page, 0.99);
    await amKlavier(page);
    expect(await reihe(page)).toEqual([A('walzer'), A('zuckerfee'), A('marsch')]);
    await page.evaluate(() => { Math.random = () => 0; startWelt(); });
    await page.locator('#sc').waitFor();
    await altesKlavier(page);
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
    expect(await reihe(page)).toEqual([A('zuckerfee'), A('marsch'), A('walzer')]);
  });

  test('kaputte Daten (unbekanntes Stück): kein Absturz, die Geschichte geht weiter statt das Kind festzuhalten', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, klavierStand());
    await page.evaluate(() => { delete KATALOG.melodien.walzer; });
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await talk(page).waitFor();
    await expect(passt(page)).toHaveCount(0);
    await spricht(page);
    await expect(page.locator('.world.raetsel')).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  for (const [b, h] of [[1100, 700], [812, 375], [568, 320], [375, 667]]) {
    test(`Darstellung ${b}×${h}: nichts läuft über, Knöpfe mindestens 44 px, alles ohne Scrollen, auch mit Hinweis und nach dem Lösen`, async ({ page }) => {
      await page.setViewportSize({ width: b, height: h });
      // Hochformat ist nur mit „trotzdem spielen“ (body.anyway) bedienbar, sonst liegt die Drehen-Bitte darüber
      if (h > b) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.body.classList.add('anyway')));
      await amKlavier(page);
      const mass = () => page.evaluate(() => {
        const r = e => { const x = e.getBoundingClientRect(); return { n: e.getAttribute('aria-label') || e.id || e.className, h: x.height, w: x.width, t: x.top, b: x.bottom, l: x.left, r: x.right }; };
        const p = document.querySelector('#p');
        return {
          kn: [...p.querySelectorAll('button')].filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map(r),
          bild: r(p.querySelector('svg.noten')), p: r(p), fb: p.querySelector('#fb .bub') ? r(p.querySelector('#fb .bub')) : null,
          docH: document.documentElement.scrollHeight - document.documentElement.clientHeight,
          docW: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          pH: p.scrollHeight - p.clientHeight, pW: p.scrollWidth - p.clientWidth, nbk: r(document.querySelector('#nbbtn')), z: document.querySelector('#zurueck') ? r(document.querySelector('#zurueck')) : null };
      });
      const pruefe = async wann => {
        const m = await mass();
        for (const k of m.kn) {
          expect(k.h, `${wann}: ${k.n} hoch`).toBeGreaterThanOrEqual(43.5);
          expect(k.w, `${wann}: ${k.n} breit`).toBeGreaterThanOrEqual(43.5);
          expect(k.t, `${wann}: ${k.n} oben`).toBeGreaterThanOrEqual(-0.5);
          expect(k.b, `${wann}: ${k.n} unten`).toBeLessThanOrEqual(h + 0.5);
          expect(k.l, `${wann}: ${k.n} links`).toBeGreaterThanOrEqual(-0.5);
          expect(k.r, `${wann}: ${k.n} rechts`).toBeLessThanOrEqual(b + 0.5);
        }
        expect(m.docH, `${wann}: Seite scrollt`).toBeLessThanOrEqual(0);
        expect(m.docW, `${wann}: Seite scrollt seitwärts`).toBeLessThanOrEqual(0);
        expect(m.pH, `${wann}: Fenster scrollt`).toBeLessThanOrEqual(1);
        expect(m.pW, `${wann}: Fenster scrollt seitwärts`).toBeLessThanOrEqual(1);
        return m;
      };
      const m0 = await pruefe('Anfang');
      expect(m0.bild.h, 'Notenbild hoch genug').toBeGreaterThanOrEqual(h < 400 ? 60 : 80);
      // das Notenbild liegt unterhalb der Knöpfe oben rechts oder neben ihnen: nichts wird überdeckt
      const ueberdeckt = (a, c) => !(a.r <= c.l || c.r <= a.l || a.b <= c.t || c.b <= a.t);
      for (const k of m0.kn) { if (k.n !== 'zurueck' && k.n !== 'nbbtn') { expect(ueberdeckt(k, m0.nbk), `${k.n} unter Notizbuch-Knopf`).toBe(false); if (m0.z) expect(ueberdeckt(k, m0.z), `${k.n} unter Zurück`).toBe(false); } }
      expect(ueberdeckt(m0.bild, m0.nbk) || (m0.z && ueberdeckt(m0.bild, m0.z))).toBeFalsy();
      const r = await richtigerKnopf(page), f = r === 0 ? 1 : 0;
      await waehlKnoepfe(page).nth(f).click();
      await expect(page.locator('#fb .bub')).toBeVisible();
      await pruefe('falsche Wahl');
      await waehlKnoepfe(page).nth(r).click();
      await expect(page.locator('#nx')).toBeVisible();
      await pruefe('gelöst');
    });
  }
});

test.describe('Nachbesserung nach der Prüfung (A5b): Doppelklick, „Notiert“, Live-Region', () => {
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
  }
  /* Legt, sobald die Szene entsteht, ein unsichtbares Feld über sie, das jeden Klick auf der Bühne zu einem Ort macht, und merkt sich die Ort-Aufrufe.
     So trifft ein durchgeklickter zweiter Klick sicher einen Ort, egal wo der Knopf davor stand. */
  const falle = page => page.evaluate(() => {
    window.__tippe = [];
    const o = window.tippe;
    window.tippe = id => { window.__tippe.push(id); return o(id); };
    const setze = () => {
      const sc = document.querySelector('#sc');
      if (!sc || sc.querySelector('.falle')) return;
      const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      r.setAttribute('class', 'falle'); r.setAttribute('data-id', 'drehorgel');
      r.setAttribute('width', 160); r.setAttribute('height', 100); r.setAttribute('fill', 'transparent');
      sc.appendChild(r);
    };
    new MutationObserver(setze).observe(document.body, { childList: true, subtree: true });
    setze();
  });
  const keinOrt = async page => {
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.__tippe)).toEqual([]);
    expect(await page.evaluate(() => W.busy)).toBe(false);
    expect((await gespeichert(page)).flaggen['gehoert:marsch']).toBeUndefined();
  };

  test('Doppelklick auf eine Figur der Spielerwahl löst keinen Ort dahinter aus', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ spieler: null, raum: 'markt', pos: [60, 88] }));
    await page.locator('[data-sp="junge"]').waitFor();
    await falle(page);
    await page.locator('[data-sp="junge"]').dblclick();
    await page.locator('#sc').waitFor();
    await keinOrt(page);
    expect((await gespeichert(page)).spieler).toBe('junge');
    expect(fehler).toEqual([]);
  });

  for (const [name, auswahl] of [['den Pin „hier“', 'g.pin.hier circle.treffer'], ['den Zielknopf der aktuellen Station', 'button[data-st="markt"]'], ['„Zurück“', '#kzu']]) {
    test(`Doppelklick auf ${name} in der Karte löst keinen Ort dahinter aus`, async ({ page }) => {
      const fehler = ohneFehler(page);
      await starte(page, stand({ raum: 'markt', pos: [60, 88] }));
      await page.locator('#sc').waitFor();
      await ort(page, 'wegweiser').click();
      await karte(page).waitFor();
      await falle(page);
      const ziel = karte(page).locator(auswahl), b = await ziel.boundingBox();
      // beim Pin nicht genau in die Mitte: dort liegt die Marke „du bist hier“ über dem Pin
      await ziel.dblclick(auswahl.includes('treffer') ? { position: { x: b.width * 0.92, y: b.height / 2 } } : {});
      await expect(karte(page)).toHaveCount(0);
      await keinOrt(page);
      await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
      expect(fehler).toEqual([]);
    });
  }

  test('Doppelklick auf „Zurück zum Raum“ im Rätsel löst keinen Ort dahinter aus', async ({ page }) => {
    await starte(page, stand());
    await page.locator('#sc').waitFor();
    await ort(page, 'schublade').click();
    await page.locator('#zurueck').waitFor();
    await falle(page);
    await page.locator('#zurueck').dblclick();
    await expect(page.locator('.world.raetsel')).toHaveCount(0);
    await keinOrt(page);
  });

  test('ein einzelner Klick auf einen Ort nach dem Schließen der Karte geht durch: sofort an anderer Stelle und später auch an derselben', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).locator('#kzu').click();
    await ort(page, 'hebel').click(); // sofort, an anderer Stelle: wird ausgelöst
    await talk(page).waitFor();
    await spricht(page);
    await ort(page, 'wegweiser').click(); // nach mehr als 400 ms: normal
    await expect(karte(page)).toBeVisible();
  });

  test('die Live-Region #notizen liegt vor dem ersten Hinweis im Dokument; ein neuer Hinweis ersetzt den alten, sie stapeln sich nie', async ({ page }) => {
    await starte(page, stand());
    await page.locator('#sc').waitFor();
    const region = page.locator('#notizen');
    await expect(region).toHaveCount(1);
    await expect(region).toHaveAttribute('role', 'status');
    await expect(region).toHaveAttribute('aria-live', 'polite');
    await expect(region.locator('.notiz')).toHaveCount(0);
    await page.evaluate(() => { window.__region = document.querySelector('#notizen'); });
    await page.evaluate(() => { notiere('Erstens'); notiere('Zweitens'); notiere('Drittens'); });
    await expect(page.locator('.notiz')).toHaveCount(1);
    await expect(page.locator('.notiz')).toContainText('Drittens');
    await expect(page.locator('.notiz')).not.toContainText('Erstens');
    expect(await page.evaluate(() => window.__region === document.querySelector('#notizen') && window.__region.isConnected)).toBe(true);
    // ein Hinweis liegt auf dem Bild und nicht im Weg: er überlappt nichts anderes Gleiches
    const b = await page.locator('.notiz').boundingBox();
    expect(b.y).toBeGreaterThanOrEqual(0);
  });

  test('Kalender, Bild und Spieluhr kurz hintereinander: immer genau ein lesbarer Hinweis', async ({ page }) => {
    await starte(page, stand());
    await page.locator('#sc').waitFor();
    for (const id of ['kalender', 'bild', 'spieluhr']) {
      await ort(page, id).click();
      await spricht(page);
      expect(await page.locator('.notiz').count()).toBeLessThanOrEqual(1);
    }
    await expect(page.locator('.notiz')).toHaveCount(1);
  });

  test('der Hinweis „Notiert“ zählt den Eintrag und speichert ihn sofort (Neuladen direkt danach)', async ({ page }) => {
    await mitTon(page, marktStand(), true);
    await ort(page, 'drehorgel').click();
    await spricht(page);
    await expect(notiz(page)).toBeVisible();
    await page.reload(); // sofort: nichts anderes hat zwischendurch gespeichert
    const s = await gespeichert(page);
    expect(s.zaehler.eintraege).toBe(1);
    expect(s.flaggen['notiert:marsch']).toBe(true);
  });

  test('wird das Spiel mitten in der Erzählung verlassen, kommt „Notiert“ beim nächsten Antippen nach, danach nicht mehr', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitTon(page, marktStand(), true);
    await ort(page, 'drehorgel').click();
    await talk(page).waitFor();
    expect((await gespeichert(page)).flaggen['gehoert:marsch']).toBe(true);
    expect((await gespeichert(page)).flaggen['notiert:marsch']).toBeUndefined();
    await page.evaluate(() => draw()); // zurück zur Übersicht, mitten in der Erzählung
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await expect(notiz(page)).toHaveCount(0);
    await ort(page, 'drehorgel').click();
    await expect(notiz(page)).toBeVisible(); // nachgeholt, ohne erneute Erzählung
    await expect(notiz(page)).toContainText(KAT.melodien.marsch.fundort);
    await expect(talk(page)).toHaveCount(0);
    expect((await gespeichert(page)).flaggen['notiert:marsch']).toBe(true);
    expect((await gespeichert(page)).zaehler.eintraege).toBe(1);
    await expect(notiz(page)).toHaveCount(0, { timeout: 7000 });
    await ort(page, 'drehorgel').click();
    await page.waitForTimeout(400);
    expect(await notiz(page).count()).toBe(0);
    expect(fehler).toEqual([]);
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
      await expect(bilder.nth(0)).toHaveAttribute('aria-label', `Notenbild ${m.marsch.name} im ${m.marsch.takt}-Takt, ${m.marsch.noten.length} Noten`);
      await expect(bilder.nth(1)).toHaveAttribute('aria-label', `Notenbild im ${m.walzer.takt}-Takt, ${m.walzer.noten.length} Noten`);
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

test.describe('Rätsel, Notizbuch und Fokus nachgebessert nach der Prüfung (A9b)', () => {
  const nbk = page => page.locator('#nbbtn');
  const nb = page => page.locator('.ov2.notizbuch');
  const panelNb = page => page.locator('.ov2.notizbuch #nbp');
  const passt = page => page.locator('#p .passt');
  const GEHOERT = { 'gehoert:marsch': true, 'gehoert:walzer': true, 'gehoert:zuckerfee': true };
  const klavierStand = (zusatz = {}) => stand({ raum: 'arbeitszimmer', pos: [26, 92], tasche: ['notenblatt'], flaggen: GEHOERT, ...zusatz });
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await altesKlavier(page);
  }
  async function amKlavier(page, welt = klavierStand()) {
    await starte(page, welt);
    await nimm(page, 'notenblatt');
    await ort(page, 'klavier').click();
    await passt(page).waitFor();
  }
  const imFenster = (page, sel) => page.evaluate(s => !!document.activeElement.closest(s), sel);

  test.describe('Rätselstärke: kein Anhören im Notizbuch (seit K26 überhaupt nicht mehr)', () => {
    test('im Rätsel zeigt das Notizbuch Notenbild und Fundort, aber keinen Anhören-Knopf; außerhalb schon; nach der Lösung wieder', async ({ page }) => {
      const fehler = ohneFehler(page);
      await amKlavier(page);
      await nbk(page).click();
      await expect(nb(page)).toBeVisible();
      expect(await imAbschnitt(page, '.mel')).toBe(3);
      expect(await imAbschnitt(page, '.mel svg.noten')).toBe(3);
      await expect(panelNb(page).locator('.mel b').first()).toContainText(await page.evaluate(() => WELT.notizbuch(W.z, KATALOG, RAEUME).melodien[0].titel));
      await expect(panelNb(page).locator(MEL_CLIPS)).toHaveCount(0);
      await expect(panelNb(page)).not.toContainText('Anhören');
      await page.keyboard.press('Escape');
      await expect(nb(page)).toHaveCount(0);
      // zurück in den Raum: auch dort kein Anhören (K26), Summen bleibt
      await page.locator('#zurueck').click();
      await expect(page.locator('.world.raetsel')).toHaveCount(0);
      await nbk(page).click();
      expect(await imAbschnitt(page, MEL_CLIPS)).toBe(0);
      expect(await imAbschnitt(page, '.mel svg.noten')).toBe(3);
      await page.keyboard.press('Escape');
      // gelöst: auch dann wieder
      await nimm(page, 'notenblatt');
      await ort(page, 'klavier').click();
      await passt(page).waitFor();
      const reihe = await passt(page).locator('.kl [data-clip]').evaluateAll(l => l.map(b => b.dataset.clip));
      await passt(page).locator('.kl .opt').nth(reihe.indexOf(A('walzer'))).click();
      await page.locator('#nx').click();
      await expect(page.locator('.world.raetsel')).toHaveCount(0);
      await nbk(page).click();
      expect(await imAbschnitt(page, MEL_CLIPS)).toBe(0);
      expect(fehler).toEqual([]);
    });

    test('auch beim Zahlenschloss gibt es im Notizbuch kein Anhören', async ({ page }) => {
      await starte(page, stand({ flaggen: GEHOERT }));
      await nbk(page).click();
      expect(await imAbschnitt(page, MEL_CLIPS)).toBe(0);
      await page.keyboard.press('Escape');
      await ort(page, 'schublade').click();
      await page.locator('#p .lockd').waitFor();
      await nbk(page).click();
      expect(await imAbschnitt(page, '.mel')).toBe(3);
      await expect(panelNb(page).locator(MEL_CLIPS)).toHaveCount(0);
    });
  });

  test.describe('G3: das Rätsel bietet nur gehörte Stücke an', () => {
    test('ein ungehörtes Stück, das dem Walzer „ähnelt“, kommt auch beim Auffüllen nicht in die Klänge', async ({ page }) => {
      const fehler = ohneFehler(page);
      await starte(page, klavierStand({ flaggen: { ...GEHOERT, 'gehoert:extra': undefined } }));
      await page.evaluate(() => {
        KATALOG.melodien.extra = { name: 'Extra', ausschnitt: 'nk/extra', takt: '4/4', noten: [['e4', 2]], fundort: 'irgendwo', aehnlich: [] };
        KATALOG.melodien.walzer.aehnlich = ['extra'];
        RAEUME.arbeitszimmer.orte.find(o => o.id === 'klavier').raetsel.optionen = ['walzer'];
      });
      await nimm(page, 'notenblatt');
      await ort(page, 'klavier').click();
      await passt(page).waitFor();
      const reihe = await passt(page).locator('.kl [data-clip]').evaluateAll(l => l.map(b => b.dataset.clip));
      expect(reihe).not.toContain('nk/extra');
      expect(reihe).toContain(A('walzer'));
      expect(reihe.length).toBeGreaterThanOrEqual(2);
      expect(fehler).toEqual([]);
    });
  });

  test.describe('W1: Fokus im Rätsel', () => {
    test('das Rätsel „Welches Stück passt?“ setzt den Fokus auf ▶ 1; Tab führt zu „Das ist Klang 1“, nicht zu den Orten dahinter', async ({ page }) => {
      await amKlavier(page);
      const erster = passt(page).locator('.kl [data-clip]').first();
      await expect(erster).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(passt(page).locator('.kl .opt').first()).toBeFocused();
      expect(await imFenster(page, '#p')).toBe(true);
    });

    test('das Zahlenschloss setzt den Fokus in die Frage (erste Taste), nicht auf body', async ({ page }) => {
      await starte(page, stand());
      await ort(page, 'schublade').click();
      await page.locator('#p .lockd').waitFor();
      expect(await imFenster(page, '#p .keys')).toBe(true);
      await page.keyboard.press('Enter'); // die fokussierte Taste ist bedienbar
      await expect(page.locator('#d')).not.toHaveText('_ _ _ _');
      expect(await page.evaluate(() => document.activeElement.tagName)).toBe('BUTTON');
    });

    test('„Zurück zum Raum“ gibt den Fokus wieder an einen Ort', async ({ page }) => {
      await amKlavier(page);
      await page.locator('#zurueck').click();
      expect(await imFenster(page, '#spl')).toBe(true);
    });

    test('ein Rätsel mit Auswahl (choice) und das Hörrätsel bekommen ebenfalls den Fokus', async ({ page }) => {
      for (const q of [{ choice: 'Frage?', a: ['richtig', 'falsch'], why: 'P|Nein.' }, { hear: 'Welcher Klang?', clip: A('marsch'), a: ['Marsch', 'Walzer'], why: 'P|Nein.' }]) {
        await starte(page, stand());
        await page.evaluate(q => { RAEUME.buero.orte.find(o => o.id === 'schublade').raetsel = q; }, q);
        await ort(page, 'schublade').click();
        await page.locator('#p .opt').first().waitFor();
        expect(await imFenster(page, '#p'), JSON.stringify(q)).toBe(true);
      }
    });
  });

  test.describe('W2 und G5: Notizbuch im niedrigen Querformat (568×320)', () => {
    test.use({ viewport: { width: 568, height: 320 } });
    const tabWahl = page => page.locator('.ov2.notizbuch [role="tab"][aria-selected="true"]');

    for (const [name, anteil] of [['rechts', 0.9], ['links', 0.1], ['in der Mitte', 0.5]]) {
      test(`Doppeltipp ${name} auf den Notizbuch-Knopf der Karte öffnet das Notizbuch genau einmal (es bleibt offen, der Reiter bleibt „Melodien“)`, async ({ page }) => {
        const fehler = ohneFehler(page);
        await starte(page, marktStand({ flaggen: { ...GEHOERT } }));
        await ort(page, 'wegweiser').click();
        await karte(page).waitFor();
        await page.waitForTimeout(500); // der Klick auf den Wegweiser liegt weit zurück
        const b = await karte(page).locator('#knb').boundingBox();
        await page.mouse.dblclick(b.x + b.width * anteil, b.y + b.height / 2);
        await expect(nb(page)).toBeVisible();
        await page.waitForTimeout(600);
        await expect(nb(page)).toBeVisible();
        await expect(tabWahl(page)).toHaveAttribute('data-t', 'melodien');
        expect(fehler).toEqual([]);
      });
    }

    test('Doppeltipp auf den Notizbuch-Knopf oben rechts in der Welt öffnet das Notizbuch genau einmal', async ({ page }) => {
      await starte(page, marktStand({ flaggen: { ...GEHOERT } }));
      const b = await nbk(page).boundingBox();
      await page.mouse.dblclick(b.x + b.width * 0.9, b.y + b.height / 2);
      await expect(nb(page)).toBeVisible();
      await page.waitForTimeout(600);
      await expect(nb(page)).toBeVisible();
      await expect(tabWahl(page)).toHaveAttribute('data-t', 'melodien');
    });

    test('ein späterer Klick wird nicht verschluckt: nach dem Öffnen wechselt ein einzelner Klick auf „Fragen“ den Reiter', async ({ page }) => {
      await starte(page, marktStand());
      await ort(page, 'wegweiser').click();
      const b = await karte(page).locator('#knb').boundingBox();
      await page.mouse.click(b.x + b.width * 0.9, b.y + b.height / 2);
      await expect(nb(page)).toBeVisible();
      await page.waitForTimeout(600);
      await page.mouse.click(b.x + b.width * 0.9, b.y + b.height / 2); // dieselbe Stelle, aber später: trifft den Reiter oder „Schließen“, nie die Karte dahinter
      await expect(nb(page)).toBeAttached();
      await expect(karte(page)).toHaveCount(1);
    });

    test('„Schließen“ und der Notizbuch-Knopf der Karte überdecken sich nicht', async ({ page }) => {
      await starte(page, marktStand());
      await ort(page, 'wegweiser').click();
      const k = await karte(page).locator('#knb').boundingBox();
      await karte(page).locator('#knb').click();
      const z = await page.locator('#nbzu').boundingBox();
      expect(z.x + z.width <= k.x + 1 || k.x + k.width <= z.x + 1).toBe(true);
    });

    test('die Tab-Reihenfolge im Notizbuch folgt dem Bild: „Schließen“ steht links vor den Reitern', async ({ page }) => {
      await starte(page, marktStand({ flaggen: { ...GEHOERT } }));
      await nbk(page).click();
      const lage = await page.evaluate(() => [...document.querySelectorAll('.ov2.notizbuch .kopf button, .ov2.notizbuch .reiter button')].map(b => { const r = b.getBoundingClientRect(); return { id: b.id || b.dataset.t, x: r.x, y: r.y }; }));
      const tabs = await page.evaluate(() => [...document.querySelectorAll('.ov2.notizbuch [role="tab"]')].map(b => b.id));
      expect(lage.map(l => l.id)).toEqual(['nbzu', ...tabs]);
      for (let i = 1; i < lage.length; i++) expect(lage[i].x, lage[i].id).toBeGreaterThan(lage[i - 1].x);
      // Shift+Tab vom gewählten Reiter erreicht „Schließen“ (links), Tab geht über die Reiter zum Inhalt
      await expect(tabWahl(page)).toBeFocused();
      await page.locator('#' + tabs[0]).focus();
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator('#nbzu')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('#' + tabs[0])).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('#' + tabs[1])).toBeFocused();
    });
  });

  test.describe('G4: Live-Regionen bleiben für Vorlesegeräte im Dokument', () => {
    test('die leere Live-Region #du hat weder display:none noch visibility:hidden, nimmt aber keinen Platz', async ({ page }) => {
      await starte(page, stand({ raum: 'arbeitszimmer', pos: [26, 92], flaggen: { 'gehoert:marsch': true } }));
      await ort(page, 'tsch').click();
      await spricht(page);
      await page.locator('.antw .opt').first().waitFor();
      const m = await page.evaluate(() => { const e = document.querySelector('#du'), c = getComputedStyle(e); return { d: c.display, v: c.visibility, h: e.getBoundingClientRect().height, leer: e.textContent === '', pe: c.pointerEvents }; });
      expect(m.leer).toBe(true);
      expect(m.d).not.toBe('none');
      expect(m.v).toBe('visible');
      expect(m.h).toBeLessThanOrEqual(1);
      expect(m.pe).toBe('none');
    });

    test('das leere Panel #p (Live-Region) ist im Dokument, ohne Platz und ohne Klicks zu fangen; die Orte bleiben bedienbar', async ({ page }) => {
      await starte(page, marktStand());
      const m = await page.evaluate(() => { const e = document.querySelector('#p'), c = getComputedStyle(e), r = e.getBoundingClientRect(); return { leer: e.childNodes.length === 0, d: c.display, v: c.visibility, w: r.width, h: r.height, pe: c.pointerEvents, live: e.getAttribute('aria-live') }; });
      expect(m.leer).toBe(true);
      expect(m.live).toBe('polite');
      expect(m.d).not.toBe('none');
      expect(m.v).toBe('visible');
      expect(Math.max(m.w, m.h)).toBeLessThanOrEqual(1);
      expect(m.pe).toBe('none');
      await ort(page, 'wegweiser').click();
      await expect(karte(page)).toBeVisible();
    });
  });

  test.describe('Tastenhörer des Rätsels werden aufgeräumt', () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => {
        window.__kd = [];
        const cap = o => o === true || !!(o && o.capture);
        const a = document.addEventListener.bind(document), r = document.removeEventListener.bind(document);
        document.addEventListener = (t, f, o) => { if (t === 'keydown') window.__kd.push({ f, c: cap(o) }); return a(t, f, o); };
        document.removeEventListener = (t, f, o) => { if (t === 'keydown') { const i = window.__kd.findIndex(x => x.f === f && x.c === cap(o)); if (i >= 0) window.__kd.splice(i, 1); } return r(t, f, o); };
      });
    });
    const zahl = page => page.evaluate(() => window.__kd.length);
    const oeffne = async page => {
      await nimm(page, 'notenblatt');
      await ort(page, 'klavier').click();
      await passt(page).waitFor();
    };

    test('öffnen und „Zurück zum Raum“, mehrmals: nach jedem Schließen steht kein Hörer mehr da', async ({ page }) => {
      await starte(page, klavierStand());
      const basis = await zahl(page);
      for (let i = 0; i < 3; i++) {
        await oeffne(page);
        expect(await zahl(page), `offen ${i}`).toBe(basis + 1);
        await page.locator('#zurueck').click();
        expect(await zahl(page), `zu ${i}`).toBe(basis);
      }
    });

    test('Lösung und „Weiter“ räumen den Hörer auf', async ({ page }) => {
      await starte(page, klavierStand());
      const basis = await zahl(page);
      await oeffne(page);
      const reihe = await passt(page).locator('.kl [data-clip]').evaluateAll(l => l.map(b => b.dataset.clip));
      await passt(page).locator('.kl .opt').nth(reihe.indexOf(A('walzer'))).click();
      await page.locator('#nx').click();
      await expect(page.locator('.world.raetsel')).toHaveCount(0);
      expect(await zahl(page)).toBe(basis);
    });

    test('wird das Spiel im Rätsel verlassen, ist der Hörer nach dem Wächterintervall weg (ohne dass eine Taste fällt)', async ({ page }) => {
      await starte(page, klavierStand());
      const basis = await zahl(page);
      await oeffne(page);
      expect(await zahl(page)).toBe(basis + 1);
      await page.evaluate(() => draw());
      await expect(page.locator('#weltgo')).toBeVisible();
      await expect.poll(() => zahl(page), { timeout: 2000 }).toBe(basis);
    });
  });
});

/* ---------- Anfangsszene, Figuren im Raum, alte Spielstände (A13a) ----------
   Die Texte und Knoten der Szene ändern sich noch (Strang kern). Die Tests prüfen deshalb keinen Wortlaut und keine Knotennamen,
   sondern Flaggen (W.z.flaggen), die Tasche und die Daten (RAEUME, START). Fest ist nur der Knoten stolpern: an ihm hängt AUFTRITT in ansicht.js. */
const imSpiel = (page, f, arg) => page.evaluate(f, arg);
/* Klickt Sprechblasen weg, bis Antworten dastehen (true) oder nichts mehr läuft (false) */
async function bisAntworten(page) {
  for (let i = 0; i < 500; i++) {
    if (await page.locator('.antw .opt').count()) return true;
    if (await page.locator('#nx').count()) await page.locator('#nx').click({ timeout: 2000 }).catch(() => {});
    else if (!(await imSpiel(page, () => W.busy))) return false;
    await page.waitForTimeout(40);
  }
  throw new Error('Das Gespräch hängt');
}
/* Wählt eine Antwort: ohne Ziffer die erste per Klick, mit Ziffer per Taste (höchstens die letzte vorhandene) */
async function waehleAntwort(page, ziffer) {
  const a = page.locator('.antw .opt');
  if (!ziffer) return a.first().click();
  await page.keyboard.press(String(Math.min(ziffer, await a.count())));
}
/* Spielt die Anfangsszene durch, bis sie endet (pip_da), ohne Wortlaut oder Knotennamen zu prüfen.
   wahl: Ziffern je Entscheidung (sonst die erste Antwort). beiKnoten(knoten) läuft, wenn die Antworten eines Knotens dastehen. Gibt die Knotenfolge zurück. */
async function anfangsszeneDurchspielen(page, wahl = [], beiKnoten = async () => {}) {
  const folge = [];
  for (let n = 0; n < 40 && (await bisAntworten(page)); n++) {
    const k = await imSpiel(page, () => W.gespraech && W.gespraech.knoten);
    folge.push(k);
    await beiKnoten(k);
    await waehleAntwort(page, wahl[n]);
    await expect(page.locator('.antw')).toHaveCount(0);
  }
  await expect.poll(() => imSpiel(page, () => !W.busy && !W.gespraech)).toBe(true);
  expect((await imSpiel(page, () => W.z.flaggen)).pip_da, 'Szene zu Ende').toBe(true);
  return folge;
}
/* Ort der Anfangsszene laut Daten: was eintritt in einem neuen Spiel auslöst */
const szenenOrt = page => imSpiel(page, () => WELT.eintritt(WELT.neu(RAEUME, START), RAEUME));
/* Startknoten, den die Daten für den aktuellen Stand vorsehen (auf einer Kopie berechnet) */
const startKnotenLautDaten = (page, id) => imSpiel(page, i => WELT.ausloesen(WELT.klon(W.z), RAEUME, i).knoten, id);
const text = zeile => zeile.slice(zeile.indexOf('|') + 1);

test.describe('Anfangsszene und Figuren (A13a)', () => {
  const figur = (page, id) => page.locator(`#spl .sp.fig[data-id="${id}"]`);
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
  }

  test('ganz neues Spiel: im Startraum beginnt die Szene von selbst; erst danach Notizbuch, Pip, Stadtplan und die übrigen Orte; die Figur ist fort', async ({ page }) => {
    const fehler = ohneFehler(page);
    await ganzNeu(page);
    const id = await szenenOrt(page);
    expect(id).toBeTruthy();
    const daten = await imSpiel(page, i => ({ titel: RAEUME[START.raum].titel, figur: RAEUME[START.raum].orte.find(o => o.id === i).figur,
      spaeter: RAEUME[START.raum].orte.filter(o => o.zeige && (o.zeige.wenn || []).includes('pip_da')).map(o => o.id), karte: GEGENSTAENDE.karte.name }), id);
    await expect(titel(page)).toContainText(daten.titel);
    await talk(page).waitFor(); // ohne Antippen
    expect(await imSpiel(page, () => W.gespraech.ort)).toBe(id);
    await expect(figur(page, id).locator('image')).toHaveAttribute('href', `img/fig/${daten.figur}.webp`);
    await expect(page.locator('#nbbtn')).toBeHidden();
    await expect(page.locator('#pip')).toBeHidden();
    await expect(page.locator('#heldpip')).toHaveAttribute('visibility', 'hidden');
    await expect(page.locator('#inv .slot')).toHaveCount(0);
    expect(daten.spaeter.length).toBeGreaterThan(0);
    for (const o of daten.spaeter) await expect(ort(page, o), o).toHaveCount(0);
    let sahStolpern = false;
    const folge = await anfangsszeneDurchspielen(page, [], async k => {
      if ((await imSpiel(page, () => W.z.tasche)).includes('karte')) await expect(page.locator('#inv [data-g="karte"]'), 'im Gespräch noch nicht in der Leiste').toHaveCount(0);
      if (k === 'stolpern') {
        sahStolpern = true;
        await expect(figur(page, id)).toHaveClass(/fort/);
        await expect(figur(page, id)).toHaveAttribute('tabindex', '-1');
        await expect(page.locator('#heldpip')).toHaveAttribute('visibility', 'visible');
        await expect(page.locator('#pip')).toBeHidden(); // der Knopf kommt erst mit pip_da
      } else if (!sahStolpern) await expect(figur(page, id)).not.toHaveClass(/fort/);
    });
    expect(sahStolpern, 'Knoten stolpern erreicht: ' + folge.join(' → ')).toBe(true);
    await expect(page.locator('.antw')).toHaveCount(0);
    await expect(page.locator('#nbbtn')).toBeVisible();
    await expect(page.locator('#nbbtn')).toHaveClass(/neu/); // einmal hervorgehoben
    await expect(page.locator('#nbbtn')).not.toHaveClass(/neu/, { timeout: 5000 });
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('#inv [data-g="karte"]')).toHaveCount(1);
    await expect(page.locator('#inv [data-g="karte"]')).toHaveAccessibleName(new RegExp(daten.karte)); // seit A16 ein Knopf „Stadtplan öffnen“
    await expect(ort(page, id)).toHaveCount(0);
    for (const o of daten.spaeter) await expect(ort(page, o), o).toHaveCount(1);
    const s = await gespeichert(page);
    for (const f of ['pip_da', 'nb_da', 'hat_karte']) expect(s.flaggen[f], f).toBe(true);
    expect(s.tasche).toContain('karte');
    expect(await imSpiel(page, () => !!document.activeElement.closest('#spl [data-id]'))).toBe(true);
    // nach dem Neuladen beginnt die Szene nicht noch einmal
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await page.waitForTimeout(300);
    await expect(talk(page)).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('mit Ziffern und der anderen Figur: die Szene endet ebenso', async ({ page }) => {
    const fehler = ohneFehler(page);
    await ganzNeu(page, 'junge');
    await anfangsszeneDurchspielen(page, Array(40).fill(2));
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('#heldk image[href="img/spieler/junge.webp"]')).toHaveCount(1);
    expect(fehler).toEqual([]);
  });

  test('Abbruch: Spiel verlassen vor der Gabe beginnt die Szene von vorn; neu laden nach der Gabe beginnt sie dort, wo die Daten es vorsehen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await ganzNeu(page);
    const id = await szenenOrt(page);
    await talk(page).waitFor();
    const k0 = await imSpiel(page, () => W.gespraech.knoten);
    await bisAntworten(page);
    await waehleAntwort(page);
    await page.evaluate(() => draw()); // Zurück zur Übersicht
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech.knoten)).toBe(k0); // von vorn
    // bis zur Gabe des Stadtplans
    for (let n = 0; n < 20 && !(await imSpiel(page, () => W.z.tasche)).includes('karte'); n++) { await bisAntworten(page); await waehleAntwort(page); }
    expect((await gespeichert(page)).tasche).toContain('karte');
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await talk(page).waitFor();
    const k = await imSpiel(page, () => W.gespraech.knoten);
    expect(k).toBe(await startKnotenLautDaten(page, id));
    expect(k).not.toBe(k0);
    if (k === 'stolpern') await expect(figur(page, id)).toHaveClass(/fort/);
    await expect(page.locator('#inv [data-g="karte"]')).toHaveCount(1); // der Stadtplan war schon gespeichert
    await anfangsszeneDurchspielen(page);
    expect(fehler).toEqual([]);
  });

  test('geführte Szene (gefuehrt in den Daten): kein „Gespräch beenden“, Escape beendet sie nicht; andere Gespräche behalten beides', async ({ page }) => {
    const fehler = ohneFehler(page);
    await ganzNeu(page);
    const id = await szenenOrt(page);
    expect(await imSpiel(page, i => WELT.ort(RAEUME, W.z.raum, i).gefuehrt, id)).toBe(true);
    for (let n = 0; n < 20; n++) {
      await bisAntworten(page);
      await expect(page.locator('#gend')).toHaveCount(0);
      const k = await imSpiel(page, () => W.gespraech.knoten);
      await page.keyboard.press('Escape');
      await expect(page.locator('.antw')).toBeVisible();
      expect(await imSpiel(page, () => W.gespraech.knoten)).toBe(k);
      if (k === 'stolpern') break;
      await waehleAntwort(page);
    }
    await anfangsszeneDurchspielen(page);
    await expect(page.locator('#pip')).toBeVisible();
    // Gespräche ohne gefuehrt behalten „Gespräch beenden“ und Escape (Abschnitt „Gespräche“)
    expect(fehler).toEqual([]);
  });

  test('alter Spielstand auf dem Markt ohne pip_da: Vorwissen und Stadtplan werden ergänzt, Knöpfe sind da, die Karte öffnet sich', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, marktStand({ tasche: ['blatt_a'], flaggen: { 'gehoert:marsch': true } }));
    await expect(titel(page)).toContainText(R.markt.titel);
    await expect(talk(page)).toHaveCount(0);
    await expect(page.locator('#inv [data-g="karte"]')).toHaveCount(1);
    expect(await inTasche(page, 'blatt_a')).toBe(true);
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('#nbbtn')).toBeVisible();
    await expect(page.locator('#nbbtn')).not.toHaveClass(/neu/); // beim Laden wird nichts hervorgehoben
    await ort(page, 'wegweiser').click();
    await expect(karte(page)).toBeVisible();
    await page.keyboard.press('Escape');
    const s = await gespeichert(page);
    for (const f of ['pip_da', 'nb_da', 'hat_karte', 'gehoert:marsch']) expect(s.flaggen[f], f).toBe(true);
    expect(s.tasche).toEqual(['blatt_a', 'karte']);
    expect(fehler).toEqual([]);
  });

  test('alter Stand im Startraum ohne pip_da bleibt, wie er ist: die Szene beginnt', async ({ page }) => {
    await mitStand(page, null);
    const start = await imSpiel(page, () => ({ raum: START.raum, pos: WELT.neu(RAEUME, START).pos }));
    await starte(page, stand({ raum: start.raum, pos: start.pos }));
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech.ort)).toBe(await szenenOrt(page));
    await expect(page.locator('#inv [data-g="karte"]')).toHaveCount(0);
    await expect(page.locator('#pip')).toBeHidden();
  });

  test('Knöpfe nach den Flaggen: Pip ohne Notizbuch, beide; ohne Stadtplan sperrt der Wegweiser', async ({ page }) => {
    await starte(page, marktStand({ flaggen: { pip_da: true } }));
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('#nbbtn')).toBeHidden();
    await expect(page.locator('#heldpip')).toHaveAttribute('visibility', 'visible');
    const grund = await imSpiel(page, () => RAEUME.markt.orte.find(o => o.id === 'wegweiser').sperrgrund);
    await ort(page, 'wegweiser').click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(grund));
    await expect(karte(page)).toHaveCount(0);
    await spricht(page);
    await starte(page, marktStand({ flaggen: { pip_da: true, nb_da: true, hat_karte: true } }));
    await expect(page.locator('#nbbtn')).toBeVisible();
    await ort(page, 'wegweiser').click();
    await expect(karte(page)).toBeVisible();
  });

  test('Figuren: Bild am Fußpunkt mit Schatten, Beschriftung, Tastatur, Tippfläche mindestens 44 px', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ raum: 'arbeitszimmer', pos: [26, 92] }));
    const f = figur(page, 'tsch');
    await expect(f).toHaveAttribute('role', 'button');
    await expect(f).toHaveAttribute('tabindex', '0');
    await expect(f).toHaveAccessibleName('Tschaikowski');
    await expect(f.locator('image')).toHaveAttribute('href', 'img/fig/tsch.webp');
    await expect(f.locator('.schatten')).toHaveCount(1);
    await expect(f.locator('.em')).toHaveCount(0); // kein Symbol statt der Figur
    // die Füße stehen auf dem Fußpunkt: Unterkante des Bilds = y des Orts
    const unten = await page.evaluate(() => { const g = document.querySelector('#spl [data-id="tsch"] image'); return +g.getAttribute('y') + +g.getAttribute('height'); });
    expect(unten).toBeCloseTo(0, 5);
    for (const [b, h] of [[1000, 560], [568, 320]]) {
      await page.setViewportSize({ width: b, height: h });
      const r = await f.locator('.treffer').boundingBox();
      expect(r.width, `${b}×${h}`).toBeGreaterThanOrEqual(44);
      expect(r.height, `${b}×${h}`).toBeGreaterThanOrEqual(44);
    }
    await f.focus();
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech.ort)).toBe('tsch');
    await bisAntworten(page);
    await page.locator('#gend').click();
    await f.click(); // Klick auf die Figur selbst
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech.ort)).toBe('tsch');
    expect(fehler).toEqual([]);
  });

  test('Drehorgelspieler und Buchhändler sind Figuren (Sprecher D und B als Platzhalter, bis app.js und data.js sie kennen)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, marktStand());
    await page.evaluate(() => { if (!FIG.D) { FIG.D = ['drehorgel', 'l']; WHO.D = ['🎶', 'Drehorgelspieler']; } });
    // seit dem neuen Marktbild steht der Drehorgelspieler im Raumbild; `spieler` ist ein Ort mit Tippfläche, keine Figur mehr
    expect(await page.evaluate(() => !!RAEUME.markt.orte.find(o => o.id === 'spieler').figur)).toBe(false);
    await ort(page, 'spieler').click();
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech.ort)).toBe('spieler');
    await bisAntworten(page);
    const n = await imSpiel(page, () => WELT.knoten(W.z, RAEUME, 'spieler', W.gespraech.knoten).optionen.length);
    await expect(page.locator('.antw .opt')).toHaveCount(n);
    await page.locator('#gend').click();
    await starte(page, stand({ raum: 'buchladen', pos: [28, 92] }));
    await expect(figur(page, 'buchhaendler').locator('image')).toHaveAttribute('href', 'img/fig/buch.webp');
    expect(fehler).toEqual([]);
  });

  test('auch beim Betreten über eine Tür löst eintritt die Szene aus (Stand ohne pip_da, von außen ins Foyer)', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ raum: 'theater_aussen', pos: [117, 90] }));
    await expect(talk(page)).toHaveCount(0);
    await page.evaluate(() => { delete W.z.flaggen.pip_da; }); // wie ein Stand, der die Szene noch vor sich hat
    const tuer = await imSpiel(page, () => RAEUME.theater_aussen.orte.find(o => o.art === 'ausgang' && Array.isArray(o.ziel) && o.ziel[0] === START.raum).id);
    await ort(page, tuer).click();
    await talk(page).waitFor();
    expect(await imSpiel(page, () => W.gespraech && W.gespraech.ort)).toBe(await szenenOrt(page));
    expect(fehler).toEqual([]);
  });

  test('ohne pip_da hilft Pip nicht, auch nicht über einen direkten Aufruf', async ({ page }) => {
    // die Anfangsszene ist geführt (kein Beenden): Pip fehlt, solange sie läuft, und ein direkter Aufruf ändert nichts an den Antworten
    await ganzNeu(page);
    await bisAntworten(page);
    await expect(page.locator('#pip')).toBeHidden();
    const vorher = await page.locator('#p').innerHTML();
    await page.evaluate(() => pipFragt());
    await page.waitForTimeout(300);
    expect(await page.locator('#p').innerHTML()).toBe(vorher);
    expect(await page.evaluate(() => W.z.flaggen.pip_da)).toBeFalsy();
  });

  test('unsichtbare Orte: nicht gezeichnet, nicht antippbar, ein Aufruf bleibt still', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitStand(page, null);
    const id = await szenenOrt(page), start = await imSpiel(page, () => ({ raum: START.raum, pos: WELT.neu(RAEUME, START).pos }));
    await starte(page, stand({ raum: start.raum, pos: start.pos, tasche: ['karte'], flaggen: ANFANG }));
    await expect(talk(page)).toHaveCount(0); // pip_da: keine Szene
    await expect(ort(page, id)).toHaveCount(0);
    const vorher = await gespeichert(page);
    await page.evaluate(i => tippe(i), id);
    await page.waitForTimeout(300);
    await expect(talk(page)).toHaveCount(0);
    expect(await imSpiel(page, () => W.busy)).toBe(false);
    expect((await gespeichert(page)).zaehler).toEqual(vorher.zaehler);
    const anderer = await imSpiel(page, () => RAEUME[W.z.raum].orte.find(o => o.art === 'ansehen' && WELT.sichtbar(W.z, o)).id);
    await ort(page, anderer).click(); // das Spiel läuft weiter
    await talk(page).waitFor();
    expect(fehler).toEqual([]);
  });
});

/* ---------- Proportionen, unaufdringliche Tippstellen und Leerklicks (A13b) ---------- */
/* Sucht eine Stelle in der Szene, an der kein Ort liegt (Bildschirmkoordinaten); vermeidet die Knöpfe oben und die Leiste */
const leereStelle = page => page.evaluate(() => {
  const sc = document.querySelector('#sc').getBoundingClientRect();
  for (const fy of [.55, .45, .65, .35, .75]) for (const fx of [.5, .3, .7, .2, .8, .4, .6]) {
    const x = sc.left + sc.width * fx, y = sc.top + sc.height * fy, e = document.elementFromPoint(x, y);
    if (e && e.closest('#sc') && !e.closest('[data-id]') && !e.closest('[data-fl]')) { // auch nicht in der Fläche eines Orts
      // auch ringsum (die Blase und kleine Bewegungen) kein Ort
      const frei = [[-20, 0], [20, 0], [0, -20], [0, 20]].every(([dx, dy]) => { const f = document.elementFromPoint(x + dx, y + dy); return f && f.closest('#sc') && !f.closest('[data-id]') && !f.closest('[data-fl]'); });
      if (frei) return { x, y };
    }
  }
  return null;
});
const blase = page => page.locator('#leer .leerblase');

test.describe('Proportionen, Tippstellen und Leerklicks (A13b)', () => {
  async function starte(page, welt) {
    await mitStand(page, welt);
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
  }
  const stil = (page, sel, prop) => page.locator(sel).first().evaluate((e, p) => getComputedStyle(e)[p], prop);

  test('Standard: keine Ringe, Symbole, Häkchen oder Beschriftungen sichtbar, nur unsichtbare Tippflächen mit Zeiger', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ erledigt: { 'buero.schublade': true } }));
    for (const s of ['.halo', '.em', '.ck', '.ring', '.sym']) await expect(page.locator('#spl ' + s), s).toHaveCount(0);
    const n = await page.locator('#spl .sp').count();
    expect(n).toBeGreaterThan(3);
    await expect(page.locator('#spl .sp .treffer')).toHaveCount(n);
    expect(await stil(page, '#spl .sp:not(.fig) .treffer', 'fill')).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    expect(await stil(page, '#spl .sp:not(.fig) .cap', 'opacity')).toBe('0');
    expect(await stil(page, '#spl .sp', 'cursor')).toBe('pointer');
    // Pip und Notizbuch bleiben sichtbar
    await expect(page.locator('#pip')).toBeVisible();
    await expect(page.locator('#nbbtn')).toBeVisible();
    // jede Tippfläche ist auch im niedrigen Querformat mindestens 44 px groß
    await page.setViewportSize({ width: 568, height: 320 });
    for (const b of await page.locator('#spl .sp .treffer').all()) { const r = await b.boundingBox(); expect(r.width).toBeGreaterThanOrEqual(44); expect(r.height).toBeGreaterThanOrEqual(44); }
    expect(fehler).toEqual([]);
  });

  test('Tastatur: Fokusring und Beschriftung erscheinen nur im Fokus', async ({ page }) => {
    await starte(page, stand());
    let id = null;
    for (let i = 0; i < 25 && !id; i++) { await page.keyboard.press('Tab'); id = await page.evaluate(() => { const a = document.activeElement.closest('#spl .sp:not(.fig):not(.versteck)'); return a && a.dataset.id; }); }
    expect(id).toBeTruthy();
    const g = `#spl [data-id="${id}"]`;
    expect(await stil(page, g + ' .cap', 'opacity')).toBe('1');
    expect(await stil(page, g + ' .treffer', 'stroke')).toBe('rgb(255, 255, 255)');
    const anderer = await page.evaluate(i => [...document.querySelectorAll('#spl .sp:not(.fig):not(.versteck)')].find(e => e.dataset.id !== i).dataset.id, id);
    expect(await stil(page, `#spl [data-id="${anderer}"] .cap`, 'opacity')).toBe('0');
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => W.busy || !!document.querySelector('.ov2'))).toBe(true);
  });

  test('Schalter „Tippstellen zeigen“: Auge im Kopf, aria-pressed, blendet Ringe und Beschriftungen ein und wird gespeichert', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ erledigt: { 'buero.schublade': true } }));
    const s = page.locator('#tipps');
    await expect(s).toBeVisible();
    await expect(s).toHaveAccessibleName('Tippstellen zeigen');
    await expect(s).toHaveAttribute('aria-pressed', 'false');
    const b = await s.boundingBox();
    expect(b.height).toBeGreaterThanOrEqual(44);
    await s.click();
    await expect(s).toHaveAttribute('aria-pressed', 'true');
    await expect(s).toBeFocused();
    const n = await page.locator('#spl .sp:not(.fig):not(.versteck)').count(); // der versteckte Nussknacker bleibt ohne Ring
    await expect(page.locator('#spl .halo')).toHaveCount(n);
    await expect(page.locator('#spl .em')).toHaveCount(n);
    await expect(page.locator('#spl .ck')).toHaveCount(1); // die gelöste Schublade
    expect(await stil(page, '#spl .sp:not(.fig) .cap', 'opacity')).toBe('1');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nuss-v2')).tippstellen)).toBe(true);
    // bleibt nach dem Neuladen und in einem anderen Raum
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await expect(page.locator('#tipps')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#spl .halo').first()).toBeVisible();
    await page.locator('#tipps').click();
    await expect(page.locator('#tipps')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#spl .halo')).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nuss-v2')).tippstellen)).toBe(false);
    await expect(page.locator('#tipps')).toHaveCount(1); // nie doppelt
    expect(fehler).toEqual([]);
  });

  test('Antippen gibt eine kurze Rückmeldung an der Stelle (Schimmer), die wieder verschwindet', async ({ page }) => {
    await starte(page, stand());
    await page.evaluate(() => { window.schimmerGesehen = []; new MutationObserver(() => { const c = document.querySelector('#fx .schimmer'); if (c) window.schimmerGesehen.push([+c.getAttribute('cx'), +c.getAttribute('cy')]); }).observe(document.querySelector('#sc'), { childList: true, subtree: true }); });
    await ort(page, 'kalender').click();
    await expect.poll(() => page.evaluate(() => window.schimmerGesehen.length)).toBeGreaterThan(0);
    const k = await page.evaluate(() => RAEUME.buero.orte.find(o => o.id === 'kalender'));
    expect(await page.evaluate(() => window.schimmerGesehen[0])).toEqual([k.x, k.y]);
    await expect(page.locator('#fx .schimmer')).toHaveCount(0, { timeout: 2000 });
  });

  test('Leerklick: kleine Sprechblase an der Stelle mit einer Antwort aus dem Vorrat, die Figur läuft nicht, gespeichert, nie zweimal dieselbe hintereinander', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, marktStand());
    await expect(page.locator('#leer')).toHaveAttribute('role', 'status'); // feste Live-Region, vor dem ersten Klick
    const vorrat = await page.evaluate(() => [...LEER.allgemein, ...LEER.markt].map(l => l.map(z => z.slice(z.indexOf('|') + 1)).join(' ')));
    const p = await leereStelle(page);
    expect(p).toBeTruthy();
    const pos = await page.evaluate(() => W.z.pos.slice());
    let vorher = null;
    for (let i = 0; i < 6; i++) {
      await page.mouse.click(p.x, p.y);
      await expect(blase(page)).toBeVisible();
      const t = (await blase(page).locator('.say').evaluateAll(l => l.map(e => e.lastChild.textContent))).join(' ');
      expect(vorrat).toContain(t);
      expect(t, 'zweimal hintereinander').not.toBe(vorher);
      vorher = t;
      expect(await page.evaluate(() => W.busy)).toBe(false);
    }
    expect(await page.evaluate(() => W.z.pos)).toEqual(pos); // keine Bewegung
    await expect(talk(page)).toHaveCount(0);
    const s = await gespeichert(page);
    expect(Number.isInteger(s.zaehler.zuletzt.leer)).toBe(true);
    // die Blase liegt bei der Stelle und im Bild
    const b = await blase(page).boundingBox(), vp = page.viewportSize();
    expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
    expect(b.y).toBeGreaterThanOrEqual(0); expect(b.y + b.height).toBeLessThanOrEqual(vp.height);
    expect(Math.abs(b.x + b.width / 2 - p.x) < b.width / 2 + 10).toBe(true);
    // sie fängt keine Klicks: ein Ort darunter oder daneben bleibt erreichbar, und Antippen räumt sie weg
    expect(await stil(page, '#leer .leerblase', 'pointerEvents')).toBe('none');
    await ort(page, 'hebel').click();
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
    await talk(page).waitFor();
    expect(fehler).toEqual([]);
  });

  test('Leerklick verschwindet von selbst und bei einem Raumwechsel', async ({ page }) => {
    await starte(page, stand());
    const p = await leereStelle(page);
    await page.mouse.click(p.x, p.y);
    await expect(blase(page)).toBeVisible();
    await expect(blase(page)).toHaveCount(0, { timeout: 15000 });
    await page.mouse.click(p.x, p.y);
    await expect(blase(page)).toBeVisible();
    await page.evaluate(() => { W.z.raum = 'markt'; zeigeRaum(); });
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
  });

  test('kein Leerklick auf Knöpfe, Leiste, Fenster, im Gespräch und im Rätsel; vor pip_da spricht Pip nicht', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, stand({ tasche: ['karte', 'blatt_a'] }));
    const p = await leereStelle(page);
    await ansehenG(page, 'blatt_a'); // öffnet seit A20 über die Tasche die Ansicht
    await expect(page.locator('.ov2.ansicht')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('#tipps').click();
    await page.locator('#tipps').click();
    await page.locator('#nbbtn').click();
    await page.locator('.ov2.notizbuch .buchbild').click({ position: { x: 3, y: 3 } });
    await page.mouse.click(5, 5);
    await page.keyboard.press('Escape');
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
    // im Gespräch (busy)
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    await page.mouse.click(p.x, p.y);
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
    await spricht(page);
    // im Rätsel
    await ort(page, 'schublade').click();
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    await page.mouse.click(p.x, p.y);
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
    await page.locator('#zurueck').click();
    expect(fehler).toEqual([]);
  });

  test('vor pip_da kommen nur Antworten ohne Pip', async ({ page }) => {
    // die Anfangsszene ist geführt (kein Beenden, Leerklicks warten): ein freies Spiel, in dem pip_da noch fehlt
    await neuesSpiel(page);
    await page.evaluate(() => { delete W.z.flaggen.pip_da; });
    await klickSchutzVorbei(page);
    const pip = await page.evaluate(() => WHO.P[1]);
    const p = await leereStelle(page);
    for (let i = 0; i < 8; i++) {
      await page.mouse.click(p.x, p.y);
      await expect(blase(page)).toBeVisible();
      await expect(blase(page).locator('.who')).not.toHaveText(pip);
    }
  });

  test('Doppelklick auf „Zurück“ der Karte: der zweite Klick wird kein Leerklick', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).waitFor();
    await karte(page).locator('#kzu').dblclick();
    await expect(karte(page)).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(await blase(page).count(), 'sofort, nicht erst nach dem Verschwinden von selbst').toBe(0);
    await expect(talk(page)).toHaveCount(0);
  });

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('die Blase erscheint mit kleiner Animation, die Figur läuft nicht', async ({ page }) => {
      await starte(page, stand());
      const p = await leereStelle(page);
      const t = await page.locator('#held').getAttribute('transform');
      await page.mouse.click(p.x, p.y);
      await expect(blase(page)).toHaveClass(/auf/);
      await page.waitForTimeout(400);
      expect(await page.locator('#held').getAttribute('transform')).toBe(t);
    });
  });
  test('bei reduzierter Bewegung erscheint die Blase ohne Animation', async ({ page }) => {
    await starte(page, stand());
    const p = await leereStelle(page);
    await page.mouse.click(p.x, p.y);
    await expect(blase(page)).toBeVisible();
    await expect(blase(page)).not.toHaveClass(/auf/);
  });

  test('Proportionen: das Kind ist kleiner als Tschaikowski, größer als Pip, vorn größer als weiter hinten', async ({ page }) => {
    await ganzNeu(page);
    await talk(page).waitFor();
    const id = await szenenOrt(page);
    const hoehe = sel => page.locator(sel).evaluate(e => e.getBoundingClientRect().height);
    const kind = await hoehe('#heldk image:not(#heldpip)'), tsch = await hoehe(`#spl [data-id="${id}"] image`);
    expect(kind).toBeLessThan(tsch);
    expect(kind).toBeGreaterThan(tsch * .7);
    await page.evaluate(() => { W.pipSzene = true; knoepfe(); });
    expect(await hoehe('#heldpip')).toBeLessThan(kind * .6);
    // vorn größer als hinten
    const groesse = async y => { await page.evaluate(y => { W.z.pos = [80, y]; zeigeRaum(); }, y); return hoehe('#heldk image:not(#heldpip)'); };
    const vorn = await groesse(92), hinten = await groesse(66);
    expect(vorn).toBeGreaterThan(hinten * 1.2);
    // die Figur ist deutlich größer als früher (20 Einheiten): im Szenenmaß
    const einheit = await page.evaluate(() => document.querySelector('#sc').getScreenCTM().d);
    expect(vorn / einheit).toBeGreaterThanOrEqual(28);
  });

  test.describe('mit Bewegung (Gang)', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('beim Gehen behält die Figur ihre Größe nach der Tiefe', async ({ page }) => {
      await starte(page, stand());
      await ort(page, 'kalender').click();
      await page.waitForTimeout(250);
      const t = await page.locator('#held').getAttribute('transform');
      const f = +t.match(/scale\(([\d.]+)\)/)[1], y = +t.match(/translate\([\d.-]+ ([\d.-]+)\)/)[1];
      expect(f).toBeGreaterThan(1); // größer als das gezeichnete Grundmaß
      expect(f).toBeCloseTo(await page.evaluate(y => skala(y, RAEUME[W.z.raum].massstab) / PROPORTION.HELD_BASIS, y), 1);
    });
  });
});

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
/* Räumt alles weg, was gerade läuft: Sprechblasen weiter, Gespräch beenden, Rätsel zurück, Karte zu. Am Ende ist das Spiel frei. */
async function aufraeumen(page) {
  for (let i = 0; i < 300; i++) {
    if (await page.locator('.ov2.karte').count()) await page.keyboard.press('Escape');
    else if (await page.locator('#zurueck').count()) await page.locator('#zurueck').click();
    else if (await page.locator('.antw .opt').count()) { if (await page.locator('#gend').isVisible()) await page.locator('#gend').click(); else await page.locator('.antw .opt').first().click(); } // ein geführtes Gespräch hat kein Beenden
    else if (await page.locator('#nx').count()) await page.locator('#nx').click({ timeout: 2000 }).catch(() => {});
    else if (!(await page.evaluate(() => W.busy))) return;
    await page.waitForTimeout(40);
  }
  throw new Error('das Spiel wird nicht frei');
}
/* Spielt die Antwort auf ein Antippen zu Ende: Sprechblasen, Gespräche (jede Antwort einmal, zuletzt die letzte), Rätsel (Lösung aus den Daten) */
async function spieleAus(page, D, o, gewaehlt) {
  for (let i = 0; i < 400; i++) {
    if (await page.locator('#p .pult').count()) { await amPultSpielen(page, D, o.id); continue; }
    if (await page.locator('.ov2.reihe').count()) { await ordneKarten(page, o); if (D.log) D.log.push('geordnet:' + o.id); continue; }
    if (await page.locator('.ov2.spielwahl').count()) { if (D.log) D.log.push('spielwahl'); await page.locator('.ov2.spielwahl [data-a="nein"]').click(); continue; } // A23: Klavier selbst spielen (freiwillig)
    if (await page.locator('.ov2.spielen').count()) { await page.locator('.ov2.spielen [data-a="zu"]').click(); continue; }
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
/* Bildkarten in die Reihenfolge der Daten bringen (Tastatur: Pfeil links), dann „So ist es richtig?“ */
async function ordneKarten(page, o) {
  const soll = o.raetsel.karten.map(k => k.text);
  for (let i = 0; i < soll.length; i++) {
    for (let n = 0; n < soll.length; n++) {
      const da = await page.locator('.ov2.reihe .karte').evaluateAll(l => l.map(b => b.getAttribute('aria-label')));
      const j = da.findIndex(t => t.endsWith(': ' + soll[i]));
      if (j <= i) break;
      await page.locator(`.ov2.reihe .karte[data-i="${j}"]`).focus();
      await page.keyboard.press('ArrowLeft');
    }
  }
  await page.locator('.ov2.reihe #rpruef').click();
  await expect(page.locator('.ov2.reihe')).toHaveCount(0);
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

/* ---------- Stadtplan in der Leiste (A16b) ---------- */
test.describe('Stadtplan in der Leiste (A16b)', () => {
  const plan = page => page.locator('#inv [data-g="karte"]');
  async function starte(page, raum, flaggen = ANFANG, zusatz = {}) {
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum).catch(() => null);
    await mitStand(page, stand({ raum, pos: pos || [60, 88], tasche: ['karte'], flaggen, ...zusatz }));
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await klickSchutzVorbei(page);
  }
  /* Spielstand ohne die reinen Merker (zaehler: zuletzt gezeigte Antwort; ein leeres gesehen ergänzt WELT beim ersten Zugriff) */
  const zustand = page => page.evaluate(() => { const z = JSON.parse(JSON.stringify(W.z)); delete z.zaehler; if (z.gesehen && !Object.keys(z.gesehen).length) delete z.gesehen; return z; });
  /* Räume mit und ohne Ausgang zur Stadt laut Daten */
  const raeume = page => page.evaluate(() => { const da = [], drin = []; for (const r of Object.keys(RAEUME)) (WELT.karteHier(RAEUME, { raum: r, flaggen: { pip_da: true, nb_da: true, hat_karte: true } }) ? da : drin).push(r); return { da, drin }; });

  test('der Plan ist ein Knopf „Stadtplan öffnen“: beschriftet, mindestens 44 px, nicht wählbar, mit Kartenbild und Beschriftung im Fokus', async ({ page }) => {
    await starte(page, 'markt');
    await page.goto('/index.html'); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor();
    await expect(plan(page)).toHaveAccessibleName('Stadtplan öffnen');
    expect(await plan(page).getAttribute('aria-pressed')).toBeNull();
    const b = await plan(page).boundingBox();
    expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44);
    await expect(plan(page).locator('img.pz')).toHaveAttribute('src', 'img/gegenstaende/stadtplan.webp'); // das gezeichnete Bild des Stadtplans
    expect(await plan(page).locator('.plancap').evaluate(e => getComputedStyle(e).opacity)).toBe('0');
    let im = false;
    for (let i = 0; i < 20 && !im; i++) { await page.keyboard.press('Tab'); im = await page.evaluate(() => document.activeElement.dataset.g === 'karte'); }
    expect(im).toBe(true);
    expect(await plan(page).locator('.plancap').evaluate(e => getComputedStyle(e).opacity)).toBe('1');
    // die Karte steht in keiner Kombination
    expect(await page.evaluate(() => KOMBI.some(k => k.a === 'karte' || k.b === 'karte'))).toBe(false);
  });

  test('draußen: in jedem Raum mit Ausgang zur Stadt öffnet der Knopf sofort die Karte (ohne Laufen), Escape bringt den Fokus zurück auf den Knopf', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitStand(page, null);
    const { da } = await raeume(page);
    expect(da.length).toBeGreaterThanOrEqual(3);
    for (const raum of da) {
      await starte(page, raum);
      const vorher = await page.evaluate(() => W.z.pos.slice());
      await plan(page).click();
      if (await page.evaluate(r => RAEUME[r].nah === true, raum)) { // Nahansicht (Plakattafel): der Plan führt zuerst zurück vor das Theater (WELT.karteHier)
        await expect.poll(() => page.evaluate(() => W.z.raum), raum).not.toBe(raum);
        continue;
      }
      await expect(karte(page), raum).toBeVisible();
      const st = await page.evaluate(() => WELT.stationVon(KARTE, W.z.raum));
      await expect(karte(page).locator(`button[data-st="${st}"]`)).toContainText('📍');
      expect(await page.evaluate(() => W.z.pos), 'die Figur läuft nicht').toEqual(vorher);
      await page.keyboard.press('Escape');
      await expect(karte(page)).toHaveCount(0);
      await expect(plan(page)).toBeFocused();
    }
    expect(fehler).toEqual([]);
  });

  test('draußen derselbe Weg wie der Ausgang: Reise mit dem Knopf führt zur Station', async ({ page }) => {
    await starte(page, 'markt');
    await plan(page).click();
    await karte(page).locator('button[data-st="theater"]').click();
    await expect(titel(page)).toContainText(await page.evaluate(() => RAEUME[KARTE.stationen.theater.einstieg[0]].titel));
  });

  test('drinnen: keine Karte, eine Antwort aus dem Vorrat in der kleinen Sprechblase, nie zweimal dieselbe; der Spielstand bleibt gleich', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitStand(page, null);
    const { drin } = await raeume(page);
    expect(drin.length).toBeGreaterThanOrEqual(3);
    const vorrat = await page.evaluate(() => KARTE_DRINNEN.map(z => z.slice(z.indexOf('|') + 1)));
    for (const raum of drin.filter(r => r !== 'foyer').slice(0, 3)) {
      await starte(page, raum);
      const z0 = await zustand(page);
      let vorher = null;
      for (let i = 0; i < 3; i++) {
        await plan(page).click();
        await expect(blase(page), raum).toBeVisible();
        expect(await karte(page).count()).toBe(0);
        const t = await blase(page).locator('.say').evaluate(e => e.lastChild.textContent);
        expect(vorrat).toContain(t);
        expect(t).not.toBe(vorher);
        vorher = t;
      }
      expect(await zustand(page), 'Zustand unverändert').toEqual(z0);
      await expect(page.locator('#leer')).toHaveAttribute('role', 'status');
      await expect(plan(page)).toBeFocused();
    }
    expect(fehler).toEqual([]);
  });

  test('ohne hat_karte sperrt der Knopf draußen wie der Ausgang, mit dessen Sperrgrund', async ({ page }) => {
    await starte(page, 'markt', { pip_da: true, nb_da: true });
    const grund = await page.evaluate(() => WELT.karteHier(RAEUME, W.z).sperrgrund);
    await plan(page).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(text(grund));
    await expect(karte(page)).toHaveCount(0);
  });

  test('der Knopf tut nichts im Gespräch, im Rätsel und bei offenem Notizbuch; Doppeltipp öffnet die Karte nur einmal', async ({ page }) => {
    const fehler = ohneFehler(page);
    await starte(page, 'markt');
    await ort(page, 'hebel').click();
    await talk(page).waitFor();
    await plan(page).click();
    expect(await karte(page).count()).toBe(0);
    expect(await blase(page).count()).toBe(0);
    await spricht(page);
    await page.locator('#nbbtn').click();
    await page.evaluate(() => stadtplan());
    expect(await karte(page).count()).toBe(0);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    expect(await karte(page).count(), 'auch nicht nachträglich, wenn das Notizbuch zu ist').toBe(0);
    await starte(page, 'buero');
    await ort(page, 'schublade').click();
    await expect(page.locator('.world.raetsel')).toHaveCount(1);
    await page.evaluate(() => stadtplan());
    expect(await blase(page).count()).toBe(0);
    await page.locator('#zurueck').click();
    await starte(page, 'markt');
    await plan(page).dblclick();
    await expect(karte(page)).toHaveCount(1);
    await page.waitForTimeout(300);
    await expect(karte(page)).toHaveCount(1); // der zweite Tipp schließt und fährt nicht
    expect(fehler).toEqual([]);
  });

  test('der Stadtplan kombiniert nicht mit der Hand: die Karte öffnet sich, der Gegenstand bleibt in der Hand (draußen und drinnen)', async ({ page }) => {
    await starte(page, 'markt', ANFANG, { tasche: ['karte', 'schluessel'] });
    await nimm(page, 'schluessel');
    await plan(page).click();
    await expect(karte(page)).toBeVisible();
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => W.z.hand)).toBe('schluessel');
    await expect(talk(page)).toHaveCount(0); // kein „Das passt nicht“
    await starte(page, 'buero', ANFANG, { tasche: ['karte', 'schluessel'] });
    await nimm(page, 'schluessel');
    await plan(page).click();
    await expect(blase(page)).toBeVisible();
    expect(await page.evaluate(() => W.z.hand)).toBe('schluessel');
  });

  test('Tastatur: Enter auf dem Knopf öffnet die Karte, Escape schließt sie und der Fokus liegt wieder auf dem Knopf', async ({ page }) => {
    await starte(page, 'theater_aussen');
    await plan(page).focus();
    await page.keyboard.press('Enter');
    await expect(karte(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(plan(page)).toBeFocused();
  });
});

/* ---------- Maßstab je Raum (A16c) ---------- */
test.describe('Maßstab je Raum (A16c)', () => {
  /* gezeichnete Höhe in Einheiten der Szene */
  const hoehe = (page, sel) => page.evaluate(s => document.querySelector(s).getBoundingClientRect().height / document.querySelector('#sc').getScreenCTM().d, sel);
  test('in jedem Raum ist das Kind so groß wie skala(y) mal Maßstab, Pip halb so groß; Erwachsene ohne eigene Höhe ebenso im Maßstab', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitStand(page, null);
    const raeume = await page.evaluate(() => Object.keys(RAEUME));
    for (const raum of raeume) {
      const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
      await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: ANFANG }));
      await page.locator('#weltgo').click();
      await page.locator('#sc').waitFor();
      const soll = await page.evaluate(() => ({ kind: skala(W.z.pos[1], RAEUME[W.z.raum].massstab), m: RAEUME[W.z.raum].massstab === undefined ? 1 : RAEUME[W.z.raum].massstab }));
      expect(await hoehe(page, '#heldk image:not(#heldpip)'), raum).toBeCloseTo(soll.kind, 0);
      expect(await hoehe(page, '#heldpip'), raum).toBeCloseTo(soll.kind * .5, 0);
      for (const f of await page.evaluate(() => RAEUME[W.z.raum].orte.filter(o => o.figur && WELT.sichtbar(W.z, o) && document.querySelector(`#spl [data-id="${o.id}"] image`)).map(o => ({ id: o.id, h: figurHoehe(o, RAEUME[W.z.raum].massstab) }))))
        expect(await page.locator(`#spl [data-id="${f.id}"] image`).evaluate(e => +e.getAttribute('height')), `${raum}.${f.id}`).toBeCloseTo(f.h, 1);
    }
    expect(fehler).toEqual([]);
  });

  test('im Raum mit dem größten Maßstab (laut Daten) ist das Kind größer als ohne Maßstab, im kleinsten kleiner', async ({ page }) => {
    await mitStand(page, null);
    const [gross, klein] = await page.evaluate(() => { const r = Object.keys(RAEUME).sort((a, b) => (RAEUME[a].massstab || 1) - (RAEUME[b].massstab || 1)); return [r[r.length - 1], r[0]]; });
    for (const [raum, mehr] of [[gross, true], [klein, false]]) {
      const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
      await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: ANFANG }));
      await page.locator('#weltgo').click();
      await page.locator('#sc').waitFor();
      const ohne = await page.evaluate(() => skala(W.z.pos[1]));
      const ist = await hoehe(page, '#heldk image:not(#heldpip)');
      if (mehr) expect(ist, raum).toBeGreaterThan(ohne * 1.1); else expect(ist, raum).toBeLessThan(ohne * .95);
    }
  });
});

/* ---------- Notenpult: summen, vorspielen, benennen (A17a, K20) ----------
   Alles aus den Daten: der Pult-Ort ist der Ort mit einem Rätsel benennen, Sätze und Antworten aus WELT.pult und WELT.benenne, Klänge aus KATALOG.
   Die Klangdateien der Klangwerkstatt (audio/stuecke) fehlen noch im Projekt: die Wiedergabe fällt auf die bisherigen Klänge zurück. */
const pultDaten = page => page.evaluate(() => {
  const raum = Object.keys(RAEUME).find(r => RAEUME[r].orte.some(o => o.raetsel && o.raetsel.benennen));
  const o = RAEUME[raum].orte.find(x => x.raetsel && x.raetsel.benennen);
  return { raum, id: o.id, q: o.raetsel, nach: o.nach, blatt: o.blatt, braucht: o.braucht || [], leitet: o.leitet || null, mel: KATALOG.melodien, mit: o.mit || null };
});
/* Pult öffnen (seit K23 mit dem Blatt in der Hand, solange es noch in der Tasche liegt) */
async function pultTippen(page, d) {
  if (d.mit && await inTasche(page, d.mit)) await nimm(page, d.mit);
  await ort(page, d.id).click();
}
const pult = page => page.locator('#p .pult');
const pultSchritt = page => pult(page).getAttribute('data-schritt');
/* Sätze im Pultfeld wegklicken, bis die Knöpfe des Schritts dastehen (oder das Pult zu ist) */
async function pultWeiter(page) {
  for (let i = 0; i < 40; i++) {
    if (!(await pult(page).count())) return;
    const nx = page.locator('#pnx');
    if (await nx.count()) { await nx.click(); await page.waitForTimeout(40); continue; }
    if (await page.locator('#pknoepfe [data-p]').count()) return;
    await page.waitForTimeout(40);
  }
}
const pultText = page => page.locator('#pfeld .say').evaluate(e => e.lastChild.textContent);
const zeileText = l => l.slice(l.indexOf('|') + 1);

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

/* ---------- Gegenstände ansehen (A17b) ----------
   Alles aus den Daten: GEGENSTAENDE (Name, ansehen), WELT.gegenstand (Noten, Risskanten, Summen) und KOMBI (Stücke). */
test.describe('Gegenstände ansehen (A17b)', () => {
  const ansicht = page => page.locator('.ov2.ansicht');
  async function starte(page, tasche, flaggen = {}, raum = 'buero') {
    await page.goto('/index.html');
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await page.evaluate(([w]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, [stand({ raum, pos, tasche, flaggen: { ...ANFANG, zehn_uhr: true, ...flaggen } })]);
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await klickSchutzVorbei(page);
  }
  const daten = (page, g) => page.evaluate(g => ({ G: GEGENSTAENDE[g], a: WELT.gegenstand(W.z, GEGENSTAENDE, KOMBI, KATALOG, g) }), g);

  test('ein Stück eines Blatts: Name, Notenbild mit Schlüssel, Taktangabe und Risskante laut Daten, die Sätze; Escape schließt, der Fokus kehrt zurück', async ({ page }) => {
    const fehler = ohneFehler(page);
    const stuecke = await page.goto('/index.html').then(() => page.evaluate(() => KOMBI.find(k => k.stuecke).stuecke.map(s => s.gegenstand)));
    await starte(page, ['karte', ...stuecke]);
    for (const g of stuecke) {
      const { G, a } = await daten(page, g);
      await ansehenG(page, g);
      await expect(ansicht(page)).toBeVisible();
      await expect(ansicht(page)).toHaveAttribute('role', 'dialog');
      await expect(ansicht(page)).toHaveAccessibleName(G.name);
      await expect(page.locator('.play')).toHaveAttribute('inert', '');
      const bild = ansicht(page).locator('svg.noten');
      await expect(bild).toHaveCount(1);
      await expect(bild.locator('ellipse')).toHaveCount(a.noten.noten.length);
      await expect(bild.locator('.sl')).toHaveCount(a.noten.schluessel ? 1 : 0);
      await expect(bild.locator('.tk')).toHaveCount(a.noten.taktangabe ? 2 : 0);
      await expect(bild.locator('.ss')).toHaveCount(a.noten.schluss ? 1 : 0);
      await expect(bild.locator('.riss')).toHaveCount((a.noten.riss.links ? 1 : 0) + (a.noten.riss.rechts ? 1 : 0));
      for (const l of G.ansehen) await expect(ansicht(page).locator('.ansaetze')).toContainText(text(l));
      await page.keyboard.press('Escape');
      await expect(ansicht(page)).toHaveCount(0);
      await expect(page.locator('#tasche')).toBeFocused();
      await expect(page.locator('.play')).not.toHaveAttribute('inert', '');
    }
    expect(fehler).toEqual([]);
  });

  test('ein Gegenstand ohne Noten zeigt sein Zeichen groß; „In die Hand nehmen“, „Zurück in die Tasche“, ein Tipp auf die volle Hand steckt zurück; Schließen mit Knopf und Tipp daneben', async ({ page }) => {
    await starte(page, ['karte', 'schluessel']);
    const { G } = await daten(page, 'schluessel');
    await ansehenG(page, 'schluessel');
    await expect(ansicht(page).locator('img.gz')).toHaveAttribute('alt', G.name); // jeder Gegenstand zeigt sein gezeichnetes Bild
    await ansicht(page).locator('[data-a="zu"]').click();
    await expect(ansicht(page)).toHaveCount(0);
    await ansehenG(page, 'schluessel');
    await page.mouse.click(5, 300); // neben den Kasten
    await expect(ansicht(page)).toHaveCount(0);
    await nimm(page, 'schluessel');
    await expect(page.locator('#handding')).toHaveText(G.e); // die Figur trägt den Schlüssel sichtbar, als gezeichnetes Bild
    await expect(page.locator('#handbild')).toHaveAttribute('visibility', 'visible');
    await expect(page.locator('#handding')).toHaveAttribute('visibility', 'hidden');
    await ansehenG(page, 'schluessel'); // in der Ansicht heißt es jetzt „Zurück in die Tasche“
    await expect(ansicht(page).locator('[data-a="nehmen"]')).toHaveCount(0);
    await ansicht(page).locator('[data-a="weglegen"]').click();
    expect(await page.evaluate(() => W.z.hand)).toBeNull();
    await expect(page.locator('#hand')).toHaveAttribute('aria-label', 'Hand: leer');
    await expect(page.locator('#handding')).toHaveAttribute('visibility', 'hidden');
    await nimm(page, 'schluessel');
    await page.locator('#hand').click(); // ein Tipp auf die volle Hand steckt zurück
    expect(await page.evaluate(() => W.z.hand)).toBeNull();
    await expect(ansicht(page)).toHaveCount(0);
    // in der Hand öffnet der Schlüssel die Tür (mit) und bleibt dort (abgelegt)
    const tuer = await page.evaluate(() => RAEUME.buero.orte.find(o => o.mit === 'schluessel').id);
    await nimm(page, 'schluessel');
    await ort(page, tuer).click();
    await expect(titel(page)).not.toContainText(await page.evaluate(() => RAEUME.buero.titel));
    expect(await page.evaluate(() => [W.z.hand, W.z.tasche.includes('schluessel')])).toEqual([null, false]);
  });

  test('das ganze Blatt: „Summen“ erst, wenn die Daten es melden (nach dem Zeigen bei Tschaikowski); der Knopf spielt den Klang mit Rückfall', async ({ page }) => {
    const ganz = await page.goto('/index.html').then(() => page.evaluate(() => KOMBI.find(k => k.stuecke).ergibt));
    await starte(page, ['karte', ganz], { blatt_ganz: true });
    await page.evaluate(() => { delete W.z.flaggen.tsch_blatt1; });
    expect((await daten(page, ganz)).a.summen).toBeNull();
    await ansehenG(page, ganz);
    await expect(ansicht(page).locator('[data-a="summen"]')).toHaveCount(0);
    await expect(ansicht(page).locator('svg.noten .riss')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.evaluate(() => { W.z.flaggen.tsch_blatt1 = true; P.mute = false; });
    const { a } = await daten(page, ganz);
    expect(a.summen).toBeTruthy();
    await ansehenG(page, ganz);
    await ansicht(page).locator('[data-a="summen"]').click();
    await expect.poll(() => page.evaluate(() => decodeURI(mu.src))).toContain(await page.evaluate(m => KATALOG.melodien[m].klang.summen, a.summen));
  });

  test('Tastatur: Tab bleibt im Fenster, Escape schließt; der Stadtplan öffnet keine Ansicht; im Gespräch tut ein Tipp nichts', async ({ page }) => {
    await starte(page, ['karte', 'schluessel']);
    await page.locator('#tasche').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.ov2.tasche')).toBeVisible();
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('.ov2.tasche'))).toBe(true); }
    await page.keyboard.press('Escape');
    await expect(page.locator('#tasche')).toBeFocused();
    await ansehenG(page, 'schluessel');
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('.ov2.ansicht'))).toBe(true); }
    await page.keyboard.press('Escape');
    await expect(page.locator('#tasche')).toBeFocused();
    await page.locator('#inv [data-g="karte"]').click();
    await expect(ansicht(page)).toHaveCount(0);
    await klickSchutzVorbei(page);
    await ort(page, 'kalender').click();
    await talk(page).waitFor();
    await page.locator('#tasche').click();
    await expect(page.locator('.ov2.tasche')).toHaveCount(0); // im Gespräch öffnet die Tasche nicht
  });
});

/* ---------- Notenblatt zusammensetzen (A17c) ---------- */
test.describe('Notenblatt zusammensetzen (A17c)', () => {
  const legen = page => page.locator('.ov2.legen');
  const stuecke = page => legen(page).locator('.stueck');
  /* Lage aus dem Bild ablesen: Gegenstand (über den Namen in der Beschriftung) und Drehung je Platz */
  const lageImBild = page => page.evaluate(() => [...document.querySelectorAll('.ov2.legen .stueck')].map(b => ({ gegenstand: Object.keys(GEGENSTAENDE).find(g => b.getAttribute('aria-label').startsWith(GEGENSTAENDE[g].name + ',')), drehung: +b.dataset.dreh })));
  async function starte(page, zufallswert) {
    if (zufallswert !== undefined) await page.addInitScript(w => { Math.random = () => w; }, zufallswert);
    await page.goto('/index.html');
    const k = await page.evaluate(() => KOMBI.find(x => x.stuecke));
    await page.evaluate(([w]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, [stand({ tasche: ['karte', ...k.stuecke.map(s => s.gegenstand)], flaggen: { ...ANFANG, zehn_uhr: true } })]);
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await klickSchutzVorbei(page);
    return k;
  }
  async function oeffne(page, k) {
    await ansehenG(page, k.stuecke[0].gegenstand);
    await page.locator('.ov2.ansicht [data-a="legen"]').click();
    await legen(page).waitFor();
  }
  const geloest = async (page, k) => { await expect(legen(page)).toHaveCount(0, { timeout: 5000 }); const s = await gespeichert(page); expect(s.tasche).toContain(k.ergibt); for (const t of k.stuecke) expect(s.tasche).not.toContain(t.gegenstand); expect(s.flaggen[k.flagge]).toBe(true); };

  test('der Tisch: alle Stücke durcheinander (nie gelöst), beschriftet mit Platz und Lage, Notenbild je Stück; die Ansicht bietet es nur mit mehr als einem Stück an', async ({ page }) => {
    const fehler = ohneFehler(page);
    const k = await starte(page);
    await oeffne(page, k);
    await expect(legen(page)).toHaveAttribute('role', 'dialog');
    await expect(page.locator('.play')).toHaveAttribute('inert', '');
    await expect(stuecke(page)).toHaveCount(k.stuecke.length);
    const lage = await lageImBild(page);
    expect(await page.evaluate(([id, l]) => WELT.lageRichtig(KOMBI, id, l), [k.id, lage])).toBe(false);
    for (let i = 0; i < k.stuecke.length; i++) {
      const t = await stuecke(page).nth(i).getAttribute('aria-label');
      expect(t).toContain(`Platz ${i + 1} von ${k.stuecke.length}`);
      expect(t).toMatch(/steht (auf dem Kopf|richtig herum)/);
      await expect(stuecke(page).nth(i).locator('svg.noten')).toHaveCount(1);
      // alle Stücke im selben Maßstab: gleiche Höhe der Notenbilder (Notenlinien und Risskanten passen aneinander)
      const hs = await stuecke(page).evaluateAll(l => l.map(b => b.querySelector('svg').getBoundingClientRect().height));
      expect(Math.max(...hs) - Math.min(...hs)).toBeLessThanOrEqual(1);
      const b = await stuecke(page).nth(i).boundingBox(); expect(b.height).toBeGreaterThanOrEqual(44);
      const d = await legen(page).locator(`.dreh[data-d="${i}"]`).boundingBox(); expect(d.height).toBeGreaterThanOrEqual(44);
    }
    await page.keyboard.press('Escape');
    await expect(legen(page)).toHaveCount(0);
    // mit nur einem Stück kein „Zusammensetzen“
    await page.evaluate(g => { W.z.tasche = W.z.tasche.filter(x => x !== g); zeichneLeiste(); }, k.stuecke[1].gegenstand);
    await ansehenG(page, k.stuecke[0].gegenstand);
    await expect(page.locator('.ov2.ansicht [data-a="legen"]')).toHaveCount(0);
    expect(fehler).toEqual([]);
  });

  test('mit der Tastatur: Pfeile verschieben, R dreht; passt die Lage, fügen sich die Stücke zusammen und das ganze Blatt liegt in der Leiste', async ({ page }) => {
    const k = await starte(page);
    await oeffne(page, k);
    await expect(stuecke(page).first()).toBeFocused();
    await page.keyboard.press('Escape');
    await legeZusammen(page, k.id);
    await geloest(page, k);
    await talk(page).waitFor(); // das Lob
    await expect(sagt(page)).toContainText(text(k.lines[0]));
    await spricht(page);
    await expect(page.locator('#tasche')).toBeFocused();
  });

  test('mit Antippen: Stück wählen, dann den anderen Platz; Drehen mit dem Knopf', async ({ page }) => {
    const k = await starte(page, 0.1);
    await oeffne(page, k);
    const ziel = await page.evaluate(id => WELT.loesung(KOMBI, id), k.id);
    let lage = await lageImBild(page);
    if (lage[0].gegenstand !== ziel[0].gegenstand) {
      await stuecke(page).nth(0).click();
      await expect(stuecke(page).nth(0)).toHaveAttribute('aria-pressed', 'true');
      await stuecke(page).nth(1).click();
      lage = await lageImBild(page);
      expect(lage[0].gegenstand).toBe(ziel[0].gegenstand);
    }
    for (let i = 0; i < lage.length; i++) if (lage[i].drehung && (await legen(page).count())) await legen(page).locator(`.dreh[data-d="${i}"]`).click();
    await geloest(page, k);
  });

  test('mit Ziehen (Zeiger): ein Stück auf den anderen Platz ziehen tauscht beide', async ({ page }) => {
    const k = await starte(page, 0.1);
    await oeffne(page, k);
    const vorher = await lageImBild(page);
    const a = await stuecke(page).nth(0).boundingBox(), b = await legen(page).locator('.platz').nth(1).boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2, { steps: 3 });
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 5 });
    await page.mouse.up();
    const nachher = await lageImBild(page);
    if (await legen(page).count()) {
      expect(nachher[0]).toEqual(vorher[1]);
      expect(nachher[1]).toEqual(vorher[0]);
    } else await geloest(page, k); // der Tausch hat schon gelöst
  });

  test('alle acht Lagen: nur die richtige fügt zusammen, keine andere tut etwas', async ({ page }) => {
    for (const w of [0.1, 0.6, 0.9]) {
      const k = await starte(page, w);
      expect(k.stuecke.length).toBe(2); // Blatt 1 hat zwei Stücke: 2 Reihenfolgen × 4 Drehungen
      await oeffne(page, k);
      const gesehen = new Set();
      // Gray-Folge: abwechselnd Stück 1 drehen, Stück 2 drehen, tauschen; nach jedem Zug: offen, solange die Lage nicht richtig ist
      const zuege = ['d0', 'd1', 'd0', 't', 'd0', 'd1', 'd0', 't'];
      let geloestBei = -1;
      for (let z = 0; z <= zuege.length; z++) {
        if (!(await legen(page).count()) || await legen(page).locator('.tisch.gefuegt').count()) { geloestBei = z; break; } // gelöst: die Stücke fügen sich, dann schließt das Fenster
        const l = await lageImBild(page);
        gesehen.add(JSON.stringify(l));
        expect(await page.evaluate(([id, x]) => WELT.lageRichtig(KOMBI, id, x), [k.id, l]), JSON.stringify(l)).toBe(false);
        expect((await gespeichert(page)).tasche).not.toContain(k.ergibt);
        if (z === zuege.length) break;
        const m = zuege[z];
        if (m === 't') { await stuecke(page).nth(0).focus(); await page.keyboard.press('ArrowRight'); }
        else await legen(page).locator(`.dreh[data-d="${m[1]}"]`).click();
      }
      expect(geloestBei, 'irgendwann richtig').toBeGreaterThan(0);
      expect(gesehen.size).toBe(geloestBei); // jede Lage bis zur Lösung war neu und falsch
      await geloest(page, k);
    }
  });

  test('Pip hilft im Fenster mit den Stufen aus den Daten; Schließen und Wiederöffnen legt neu aus, nichts geht verloren', async ({ page }) => {
    const k = await starte(page);
    await oeffne(page, k);
    await legen(page).locator('#lpip').click();
    await expect(legen(page).locator('#lhilfe')).toContainText(text(k.hinweise[0]));
    await legen(page).locator('#lzu').click();
    await expect(legen(page)).toHaveCount(0);
    const s = await gespeichert(page);
    for (const t of k.stuecke) expect(s.tasche).toContain(t.gegenstand);
    await oeffne(page, k);
    expect(await page.evaluate(([id, l]) => WELT.lageRichtig(KOMBI, id, l), [k.id, await lageImBild(page)])).toBe(false);
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('.ov2.legen'))).toBe(true); }
  });

  test.describe('mit Bewegung', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });
    test('die Stücke fügen sich sichtbar zusammen (der Abstand schrumpft), dann schließt das Fenster', async ({ page }) => {
      const k = await starte(page);
      await oeffne(page, k);
      await page.keyboard.press('Escape');
      const p = legeZusammen(page, k.id);
      await expect(page.locator('.ov2.legen .tisch.gefuegt')).toHaveCount(1, { timeout: 5000 });
      await p;
      await geloest(page, k);
    });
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

test.describe('Tschaikowskis Rat (A19c)', () => {
  test('beim Besuch ohne Neues, ab dem ersten Besuch mit rat (Daten): zuerst der Rat, dann der Startknoten; vorher kein Rat', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/index.html');
    const wer = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) { const o = r.orte.find(x => x.rat && x.figur); if (o) return { raum, id: o.id, ab: o.rat.ab }; } });
    expect(wer).toBeTruthy();
    await mitStand(page, stand({ raum: wer.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], wer.raum), tasche: ['karte', 'blatt_a'], flaggen: { ...ANFANG, zehn_uhr: true } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    let mitRat = 0;
    for (let besuch = 1; besuch <= wer.ab + 1; besuch++) {
      const r = await page.evaluate(i => WELT.ausloesen(WELT.klon(W.z), RAEUME, i), wer.id);
      const start = await page.evaluate(([i, k]) => WELT.knoten(WELT.klon(W.z), RAEUME, i, k).lines, [wer.id, r.knoten]);
      await ort(page, wer.id).locator('.treffer').click();
      await talk(page).waitFor();
      if (r.rat) {
        mitRat++;
        expect(besuch, 'der Rat kommt erst ab dem Besuch „ab“').toBeGreaterThanOrEqual(wer.ab);
        await expect(sagt(page)).toContainText(zeileText(r.rat.lines[0]));
        await page.locator('#nx').click();
      }
      await expect(sagt(page)).toContainText(zeileText(start[0]));
      while (!(await page.locator('#p .antw').count())) { await page.locator('#nx').click(); await page.waitForTimeout(40); }
      await page.locator('#gend').click();
      await expect(talk(page)).toHaveCount(0);
      await klickSchutzVorbei(page);
    }
    expect(mitRat, 'mindestens ein Besuch mit Rat').toBeGreaterThanOrEqual(1);
    expect(fehler).toEqual([]);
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
    expect(e.melodie.length).toBe(mel.noten.length);
    const sel = '#p .pult .pblatt svg.noten';
    const proben = await beobachte(page, sel, e.melodie.at(-1).t + e.melodie.at(-1).d + 1);
    const gesehen = new Set();
    for (const p of proben) {
      if (p.paused) continue;
      const j = sollBei(e.melodie, p.t);
      if (j >= 0) { expect(p.klingt, `bei ${p.t.toFixed(3)} s`).toBe(j); expect(p.mit).toBe(true); expect(p.x).toBeGreaterThanOrEqual(p.xs[j] - 0.01); if (j < p.xs.length - 1) expect(p.x).toBeLessThanOrEqual(p.xs[j + 1]); gesehen.add(j); }
      if (p.t < e.melodie[0].t - RAND) { expect(p.klingt).toBe(-1); expect(p.x).toBeLessThan(p.xs[0]); }
      if (p.t > e.melodie.at(-1).t + e.melodie.at(-1).d + RAND) { expect(p.klingt).toBe(-1); expect(p.weiter).toBe(true); expect(p.x).toBeGreaterThan(p.xs.at(-1)); gesehen.add('nach'); }
    }
    expect(gesehen.size, 'jede Note und das Ende gesehen').toBe(e.melodie.length + 1);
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
      for (const k of Object.keys(echt.dateien)) echt.dateien[k].melodie = aendern(echt.dateien[k].melodie);
      await page.route(/zeiten\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(echt) }));
      const d = await amPultMitTon(page);
      const mel = d.mel[d.q.benennen], e = echt.dateien[mel.klang.summen.replace('audio/stuecke/', '')];
      await page.locator('[data-p="summen"]').click();
      await page.waitForFunction(() => mu.readyState >= 1 && !mu.paused);
      const bekannt = Math.min(e.melodie.length, mel.noten.length), letzte = e.melodie[bekannt - 1];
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
    const Z = await zeiten(page), mel = d.mel[d.q.benennen], e = Z.dateien[mel.klang.summen.replace('audio/stuecke/', '')];
    await page.locator('[data-p="summen"]').click();
    await page.waitForFunction(() => mu.readyState >= 1 && !mu.paused);
    await page.evaluate(() => { mu.playbackRate = 2; });
    const proben = await beobachte(page, '#p .pult .pblatt svg.noten', (e.melodie.at(-1).t + e.melodie.at(-1).d) / 2 + 0.5);
    let geprueft = 0;
    for (const p of proben) { if (p.paused) continue; const j = sollBei(e.melodie, p.t); if (j >= 0) { expect(p.klingt, `bei ${p.t}`).toBe(j); geprueft++; } }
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
    const Z = await zeiten(page), mel = d.mel[d.q.benennen], e = Z.dateien[mel.klang.summen.replace('audio/stuecke/', '')];
    await page.locator('[data-p="summen"]').click();
    await page.waitForFunction(() => mu.readyState >= 1 && !mu.paused);
    const proben = await beobachte(page, '#p .pult .pblatt svg.noten', e.melodie.at(-1).t + 0.3);
    const mitten = proben.filter(p => !p.paused && sollBei(e.melodie, p.t) >= 0);
    expect(mitten.length).toBeGreaterThan(3);
    for (const p of mitten) expect(p.x).toBeCloseTo(p.xs[sollBei(e.melodie, p.t)], 2);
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

test.describe('Kleines aus A19 (A19g)', () => {
  test('die Fassung steht klein im Kopf der Spielwelt (versionText aus app.js)', async ({ page }) => {
    await neuesSpiel(page);
    const v = await page.evaluate(() => typeof versionText === 'function' ? versionText() : '');
    expect(v).toBeTruthy();
    await expect(page.locator('.play.welt .hud .fassung')).toHaveText(v);
    await expect(page.locator('.play.welt .hud .fassung')).toHaveAttribute('aria-label', 'Fassung: ' + v);
  });
  test('Weiter mit Wort; „Zusammensetzen“ ist in der Ansicht eines Stücks der größte Knopf', async ({ page }) => {
    await page.goto('/index.html');
    const k = await page.evaluate(() => KOMBI.find(x => x.stuecke));
    await mitStand(page, stand({ tasche: ['karte', ...k.stuecke.map(s => s.gegenstand)], flaggen: { ...ANFANG, zehn_uhr: true } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await ansehenG(page, k.stuecke[0].gegenstand);
    const groessen = await page.locator('.ov2.ansicht [data-a]').evaluateAll(l => l.map(b => ({ a: b.dataset.a, h: b.getBoundingClientRect().height, f: parseFloat(getComputedStyle(b).fontSize) })));
    const legen = groessen.find(g => g.a === 'legen');
    expect(legen).toBeTruthy();
    for (const g of groessen) if (g.a !== 'legen') { expect(legen.h).toBeGreaterThan(g.h); expect(legen.f).toBeGreaterThan(g.f); }
    await page.keyboard.press('Escape');
    // Weiter mit Wort im Gespräch
    await page.locator('#pip').click();
    await expect(page.locator('#nx')).toBeVisible();
    expect(await page.locator('#nx').evaluate(e => getComputedStyle(e, '::after').content)).toContain('Weiter');
    await expect(page.locator('#nx')).toHaveAttribute('aria-label', 'Weiter');
  });
});


test.describe('Tasche und Hand (A20)', () => {
  const H = require('../../raeume.js').HAND_SAETZE;
  const zeile = l => l.slice(l.indexOf('|') + 1);
  async function im(page, raum, zusatz = {}) {
    await page.goto('/index.html');
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await mitStand(page, stand({ raum, pos, tasche: ['karte'], ...zusatz, flaggen: { ...ANFANG, zehn_uhr: true, ...(zusatz.flaggen || {}) } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  }

  test('Leiste: Stadtplan, Tasche mit Zahl und Hand; kommt etwas hinein, wackelt die Tasche (bei reduzierter Bewegung nur der Rahmen)', async ({ page }) => {
    await im(page, 'markt');
    await expect(page.locator('#tasche')).toHaveAttribute('aria-label', 'Tasche, 0 Gegenstände');
    await expect(page.locator('#hand')).toHaveAttribute('aria-label', 'Hand: leer');
    await expect(page.locator('#inv .slot.plan')).toHaveCount(1);
    // ein Fund (Marktstand) kommt in die Tasche
    const fund = await page.evaluate(() => RAEUME.markt.orte.find(o => o.gibt || (o.reaktionen || []).some(r => r.gibt)).id);
    await ort(page, fund).click();
    await expect(page.locator('#tasche.neu')).toHaveCount(1);
    await expect(page.locator('#tasche')).toHaveAttribute('aria-label', /^Tasche, [1-9]/);
    expect(await page.locator('#tasche').evaluate(e => getComputedStyle(e).animationName)).toBe('none'); // reduzierte Bewegung (Test-Standard): nur der Rahmen
  });

  test('Tasche: Gegenstände groß aus taschenInhalt, Tipp öffnet die Ansicht mit den gemeldeten Aktionen; „Zusammensetzen“ erst mit zwei Stücken', async ({ page }) => {
    const k = await page.goto('/index.html').then(() => page.evaluate(() => KOMBI.find(x => x.stuecke)));
    await im(page, 'buero', { tasche: ['karte', 'schluessel', k.stuecke[0].gegenstand] });
    await tascheAuf(page);
    const soll = await page.evaluate(() => WELT.taschenInhalt(W.z, GEGENSTAENDE, KOMBI, KATALOG).gegenstaende.map(x => x.id));
    expect(await page.locator('.ov2.tasche .ding').evaluateAll(l => l.map(b => b.dataset.g))).toEqual(soll);
    expect(soll).not.toContain('karte');
    for (const b of await page.locator('.ov2.tasche .ding').all()) { const r = await b.boundingBox(); expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(80); }
    await page.locator(`.ov2.tasche .ding[data-g="${k.stuecke[0].gegenstand}"]`).click();
    await expect(page.locator('.ov2.ansicht [data-a="legen"]')).toHaveCount(0); // nur ein Stück
    await expect(page.locator('.ov2.ansicht [data-a="nehmen"]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await page.evaluate(t => { W.z.tasche.push(t); zeichneLeiste(); }, k.stuecke[1].gegenstand);
    await ansehenG(page, k.stuecke[0].gegenstand);
    await expect(page.locator('.ov2.ansicht [data-a="legen"]')).toHaveCount(1);
  });

  test('falscher Gegenstand in der Hand: ein Satz aus HAND_SAETZE.passt, der Gegenstand bleibt in der Hand', async ({ page }) => {
    await im(page, 'buero', { tasche: ['karte', 'blatt_b'] });
    await nimm(page, 'blatt_b');
    // ein Ort, der keine Tür und kein Gespräch ist (dort zählt die Hand nicht) und das Stück nicht braucht
    const wo = await page.evaluate(() => RAEUME.buero.orte.find(o => !['ausgang', 'gespraech'].includes(o.art) && o.mit !== 'blatt_b' && WELT.sichtbar(W.z, o) && document.querySelector(`#spl [data-id="${o.id}"]`)).id);
    await ort(page, wo).click();
    await talk(page).waitFor();
    const t = await sagt(page).textContent();
    expect(H.passt.map(zeile).some(z => t.includes(z)), t).toBe(true);
    await spricht(page);
    expect(await page.evaluate(() => W.z.hand)).toBe('blatt_b');
    await expect(titel(page)).toHaveText(new RegExp(R.buero.titel));
  });

  test('richtiger Gegenstand nur in der Tasche: ein Satz aus HAND_SAETZE.tasche statt des Sperrgrunds, die Tasche wackelt, nichts wird von selbst benutzt', async ({ page }) => {
    await im(page, 'buero', { tasche: ['karte', 'schluessel'] });
    const tuer = await page.evaluate(() => RAEUME.buero.orte.find(o => o.mit === 'schluessel').id);
    await ort(page, tuer).click();
    await talk(page).waitFor();
    const t = await sagt(page).textContent();
    expect(H.tasche.map(zeile).some(z => t.includes(z)), t).toBe(true);
    await expect(page.locator('#tasche.neu')).toHaveCount(1);
    await spricht(page);
    expect(await inTasche(page, 'schluessel')).toBe(true);
    await expect(titel(page)).toHaveText(new RegExp(R.buero.titel));
  });

  test('am Pult: das Blatt kommt mit der Hand aufs Pult (abgelegt), verlässt Tasche und Hand und liegt sichtbar auf dem Pult; später ohne Hand', async ({ page }) => {
    const d = await page.goto('/index.html').then(() => pultDaten(page));
    await im(page, d.raum, { tasche: ['karte', d.mit], flaggen: Object.fromEntries([...d.braucht, ...((d.leitet && d.leitet.wenn) || [])].map(x => [x, true])) });
    await nimm(page, d.mit);
    await expect(page.locator('#handding')).not.toHaveText('');
    await ort(page, d.id).click();
    await pult(page).waitFor();
    expect(await page.evaluate(() => [W.z.hand, W.z.tasche])).toEqual([null, ['karte']]);
    await expect(page.locator('#hand')).toHaveAttribute('aria-label', 'Hand: leer');
    await page.keyboard.press('Escape');
    await expect(page.locator(`#spl .aufpult[data-blatt="${d.blatt}"]`)).toHaveCount(1); // liegt sichtbar auf dem Pult
    await klickSchutzVorbei(page);
    await ort(page, d.id).click(); // ohne Hand weiter
    await pult(page).waitFor();
  });

  test('Notizbuch, Seite Notenblätter aus WELT.notenblaetter: Stücke, Tasche, Pult; Notenbild und Summen erst für das ganze Blatt', async ({ page }) => {
    const k = await page.goto('/index.html').then(() => page.evaluate(() => KOMBI.find(x => x.stuecke)));
    const wo = async () => { await page.locator('#nbbtn').click(); await page.locator('[data-t="notenblaetter"]').click(); const t = await page.locator('#nbp .wo').allTextContents(); const n = await page.locator('#nbp svg.noten').count(); const s = await page.locator('#nbp [data-nbsummen]').count(); await page.keyboard.press('Escape'); return { t, n, s }; };
    await im(page, 'buero', { tasche: ['karte', k.stuecke[0].gegenstand] });
    let w = await wo();
    expect(w.t[0]).toMatch(new RegExp(`1 von ${k.stuecke.length}`)); expect(w.n).toBe(0);
    await im(page, 'buero', { tasche: ['karte', k.ergibt], flaggen: { blatt_ganz: true, tsch_blatt1: true } });
    w = await wo();
    expect(w.t[0]).toMatch(/Tasche/); expect(w.n).toBe(1); expect(w.s).toBe(1);
    const d = await pultDaten(page);
    await im(page, d.raum, { tasche: ['karte'], blaetter: [d.blatt], flaggen: { blatt_ganz: true, tsch_blatt1: true, [d.q.flagge || 'blatt1_benannt']: true } });
    w = await wo();
    expect(w.t[0]).toMatch(/Notenpult/); expect(w.n).toBe(1);
  });

  test('alte Spielstände (migriere): Blatt in der Tasche und schon benannt; mitten im Ablauf mit Hand', async ({ page }) => {
    const fehler = ohneFehler(page);
    const d = await page.goto('/index.html').then(() => pultDaten(page));
    // schon benannt, das Blatt liegt noch in der Tasche (Stand vor K23)
    await im(page, d.raum, { tasche: ['karte', d.mit], blaetter: [d.blatt], flaggen: { blatt_ganz: true, tsch_blatt1: true, blatt1_benannt: true } });
    const z = await page.evaluate(() => ({ t: W.z.tasche, h: W.z.hand }));
    expect(z.h ?? null).toBeNull();
    await expect(page.locator('#tasche')).toHaveAttribute('aria-label', new RegExp(`Tasche, ${(z.t.filter(x => x !== 'karte')).length} `));
    // das Blatt liegt auf dem Pult; sichtbar ist jetzt das Pult für das nächste Blatt (K24)
    await expect(page.locator(`#spl .aufpult[data-blatt="${d.blatt}"]`)).toHaveCount(1);
    const sichtbar = await page.evaluate(() => RAEUME[W.z.raum].orte.filter(o => o.raetsel && o.raetsel.benennen && WELT.sichtbar(W.z, o)).map(o => o.id));
    if (sichtbar.length) { await ort(page, sichtbar[0]).click(); await expect(page.locator('#p, .play[data-mode="talk"]')).not.toHaveCount(0); }
    // mitten im Ablauf: das Blatt in der Hand, Tschaikowski hat es gesehen
    await im(page, d.raum, { tasche: ['karte', d.mit], hand: d.mit, flaggen: { blatt_ganz: true, tsch_blatt1: true } });
    await expect(page.locator('#hand')).toHaveAttribute('aria-label', /In der Hand:/);
    await ort(page, d.id).click();
    await pult(page).waitFor();
    expect(fehler).toEqual([]);
  });

  test('Telefon: Tasche und Ansicht passen (750×342, 390×664, 320×568), Ziele mindestens 44 px; Drehen mit offener Tasche', async ({ page }) => {
    for (const [w, h] of [[750, 342], [390, 664], [320, 568]]) {
      await page.setViewportSize({ width: w, height: h });
      await im(page, 'buero', { tasche: ['karte', 'schluessel', 'blatt_a', 'blatt_b'] });
      if (await page.locator('#anyway').isVisible()) await page.locator('#anyway').click();
      for (const sel of ['#tasche', '#hand']) { const r = await page.locator(sel).boundingBox(); expect(Math.min(r.width, r.height), sel).toBeGreaterThanOrEqual(44 - .5); }
      await tascheAuf(page);
      const m = await page.evaluate(() => { const b = document.querySelector('.ov2.tasche .mbox').getBoundingClientRect(); return { b, vw: innerWidth, vh: innerHeight, doc: document.documentElement.scrollHeight - innerHeight, k: [...document.querySelectorAll('.ov2.tasche button')].map(x => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }) }; });
      expect(m.b.right).toBeLessThanOrEqual(m.vw + .5); expect(m.b.bottom).toBeLessThanOrEqual(m.vh + .5); expect(m.doc).toBeLessThanOrEqual(0);
      for (const k of m.k) expect(k).toBeGreaterThanOrEqual(44 - .5);
      await page.setViewportSize({ width: h, height: w }); // drehen mit offener Tasche
      await expect(page.locator('.ov2.tasche')).toBeVisible();
      const n = await page.evaluate(() => { const b = document.querySelector('.ov2.tasche .mbox').getBoundingClientRect(); return { r: b.right, u: b.bottom, vw: innerWidth, vh: innerHeight }; });
      expect(n.r).toBeLessThanOrEqual(n.vw + .5); expect(n.u).toBeLessThanOrEqual(n.vh + .5);
      await page.keyboard.press('Escape');
    }
  });
});

/* Der Ort, an dem Akt n endet: ein Ausgang mit akt_ende (Zeilen: uebergang, Bedingung: braucht) oder eine Reaktion mit akt_ende (Zeilen, wenn) */
async function aktEndeOrt(page, n) {
  return page.evaluate(n => {
    for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) {
      if (o.art === 'ausgang' && o.akt_ende === n) return { raum, id: o.id, wenn: [...(o.braucht || []), ...((o.zeige && o.zeige.wenn) || [])], lines: o.uebergang || [], ausgang: true };
      const x = (o.reaktionen || []).find(x => x.akt_ende === n); if (x) return { raum, id: o.id, wenn: x.wenn || [], lines: x.lines };
    }
  }, n);
}

test.describe('Blatt 2, Bildkarten und Aktende (A22)', () => {
  const reiheOrt = page => page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) { const o = r.orte.find(x => x.raetsel && x.raetsel.reihenfolge); if (o) return { raum, id: o.id, braucht: o.braucht || [], zeige: (o.zeige && o.zeige.wenn) || [], karten: o.raetsel.karten, falsch: o.raetsel.falsch, nach: o.nach }; } });
  async function amAlbum(page, groesse) {
    if (groesse) await page.setViewportSize({ width: groesse[0], height: groesse[1] });
    await page.goto('/index.html');
    const o = await reiheOrt(page);
    const f = { ...ANFANG, zehn_uhr: true, ...Object.fromEntries([...o.braucht, ...o.zeige].map(x => [x, true])) };
    await mitStand(page, stand({ raum: o.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], o.raum), tasche: ['karte'], flaggen: f }));
    await page.locator('#weltgo').click();
    if (await page.locator('#anyway').isVisible()) await page.locator('#anyway').click();
    await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await ort(page, o.id).click();
    await page.locator('.ov2.reihe').waitFor();
    return o;
  }
  const lage = page => page.locator('.ov2.reihe .karte').evaluateAll(l => l.map(b => b.getAttribute('aria-label').replace(/^Platz \d+ von \d+: /, '')));

  test('Karten groß mit Bild und Kurztext als alt, gemischt (nie schon richtig); Prüfen mit Knopf: falsch spricht die Zeilen der Daten, die Karten bleiben; richtig gibt das Stück', async ({ page }) => {
    const fehler = ohneFehler(page);
    const o = await amAlbum(page);
    await expect(page.locator('.ov2.reihe')).toHaveAttribute('role', 'dialog');
    const imgs = await page.locator('.ov2.reihe .karte img').evaluateAll(l => l.map(i => ({ src: i.getAttribute('src'), alt: i.alt, w: i.getBoundingClientRect().width })));
    expect(imgs.length).toBe(o.karten.length);
    for (const i of imgs) { expect(o.karten.some(k => k.bild === i.src && k.text === i.alt)).toBe(true); expect(i.w).toBeGreaterThanOrEqual(120); }
    const vorher = await lage(page);
    expect(vorher).not.toEqual(o.karten.map(k => k.text));
    await page.locator('#rpruef').click();
    await expect(page.locator('.ov2.reihe .rfrage')).toContainText(zeileText(o.falsch[0]));
    expect(await lage(page)).toEqual(vorher); // die Karten bleiben liegen
    expect((await gespeichert(page)).erledigt[o.raum + '.' + o.id]).toBeFalsy();
    // ordnen mit der Tastatur, dann richtig
    await ordneKarten(page, { raetsel: { karten: o.karten } });
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(zeileText(o.nach[0]));
    await spricht(page);
    const s = await gespeichert(page);
    expect(s.erledigt[o.raum + '.' + o.id]).toBe(true);
    const gibt = await page.evaluate(([r, i]) => RAEUME[r].orte.find(x => x.id === i).gibt, [o.raum, o.id]);
    expect(s.tasche).toContain(gibt);
    expect(fehler).toEqual([]);
  });

  test('Antippen und Platz antippen tauscht, Ziehen tauscht; „Schließen“ ohne Wirkung; Telefon-Größen ohne Überlauf, Ziele mindestens 44 px', async ({ page }) => {
    for (const g of [[1100, 700], [750, 342], [390, 664], [320, 568]]) {
      const o = await amAlbum(page, g);
      const a = await lage(page);
      await page.locator('.ov2.reihe .karte[data-i="0"]').click();
      await expect(page.locator('.ov2.reihe .karte[data-i="0"]')).toHaveAttribute('aria-pressed', 'true');
      await page.locator('.ov2.reihe .karte[data-i="1"]').click();
      expect(await lage(page)).toEqual([a[1], a[0], ...a.slice(2)]);
      if (g[0] === 1100) {
        const b0 = await page.locator('.ov2.reihe .karte[data-i="0"]').boundingBox(), b2 = await page.locator('.ov2.reihe .kplatz[data-platz="2"]').boundingBox();
        await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await page.mouse.down();
        await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2, { steps: 8 }); await page.mouse.up();
        expect((await lage(page))[2]).toBe(a[1]);
      }
      const m = await page.evaluate(() => { const b = document.querySelector('.ov2.reihe .mbox').getBoundingClientRect(); return { r: b.right, u: b.bottom, vw: innerWidth, vh: innerHeight, doc: document.documentElement.scrollHeight - innerHeight, k: [...document.querySelectorAll('.ov2.reihe button')].map(x => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }) }; });
      expect(m.r).toBeLessThanOrEqual(m.vw + .5); expect(m.u).toBeLessThanOrEqual(m.vh + .5); expect(m.doc).toBeLessThanOrEqual(0);
      for (const k of m.k) expect(k, g.join('×')).toBeGreaterThanOrEqual(44 - .5);
      // Die Karten sind gemischt: Liegen sie nach dem Tauschen zufällig richtig, wäre „Prüfen“ die Lösung und das Fenster ginge zu (seltener Fehlschlag im Tor). Dann die ersten beiden noch einmal tauschen.
      const richtig = o.karten.map(k => k.text);
      expect(richtig, 'die Beschriftung der Karten ist ihr Kurztext').toEqual(expect.arrayContaining(await lage(page)));
      if ((await lage(page)).join('|') === richtig.join('|')) { await page.locator('.ov2.reihe .karte[data-i="0"]').click(); await page.locator('.ov2.reihe .karte[data-i="1"]').click(); }
      expect((await lage(page)).join('|')).not.toBe(richtig.join('|'));
      // nach „falsch“ (zwei Sätze) bleiben Karten und Knopf ganz im Bild
      await page.locator('#rpruef').click();
      await expect(page.locator('.ov2.reihe .rfrage .bub')).not.toHaveCount(0);
      const sicht = await page.evaluate(() => [...document.querySelectorAll('.ov2.reihe .karte, #rpruef')].every(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + .5; }));
      expect(sicht, g.join('×') + ': Karten und Knopf im Bild nach falsch').toBe(true);
      await page.locator('#rzu').click();
      await expect(page.locator('.ov2.reihe')).toHaveCount(0);
      expect((await gespeichert(page)).erledigt[o.raum + '.' + o.id]).toBeFalsy();
    }
  });

  test('mehrere Blätter: was WELT.notenblaetter auf dem Pult meldet, liegt sichtbar dort; das Notizbuch zeigt beide Blätter', async ({ page }) => {
    await page.goto('/index.html');
    const d = await pultDaten(page);
    const bl = await page.evaluate(() => KOMBI.filter(k => k.stuecke).map(k => k.id));
    expect(bl.length).toBeGreaterThanOrEqual(2);
    await mitStand(page, stand({ raum: d.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], d.raum), tasche: ['karte'], blaetter: bl, flaggen: { ...ANFANG, zehn_uhr: true, blatt_ganz: true, tsch_blatt1: true, blatt1_benannt: true } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor();
    const soll = await page.evaluate(() => WELT.notenblaetter(W.z, RAEUME, KOMBI, KATALOG, GEGENSTAENDE).filter(b => b.wo.art === 'pult' && b.wo.raum === W.z.raum).map(b => b.id));
    expect(soll.length).toBe(bl.length);
    expect(await page.locator('#spl .aufpult').evaluateAll(l => l.map(e => e.dataset.blatt))).toEqual(soll);
    await page.locator('#nbbtn').click();
    await page.locator('[data-t="notenblaetter"]').click();
    expect(await imAbschnitt(page, '.mel.blatt')).toBe(bl.length);
  });

  test('Aktende: der Ort mit akt_ende spricht seine Zeilen, dann der Abschluss mit den geretteten Blättern und dem Gelernten aus den Daten; danach bleibt das Spiel offen', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/index.html');
    const e = await aktEndeOrt(page, 1);
    const bl = await page.evaluate(() => KOMBI.filter(k => k.stuecke).map(k => k.id));
    await mitStand(page, stand({ raum: e.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], e.raum), tasche: ['karte'], blaetter: bl, flaggen: { ...ANFANG, zehn_uhr: true, 'gelernt:lebenslauf': true, ...Object.fromEntries(e.wenn.map(f => [f, true])) } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await ort(page, e.id).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(zeileText(e.lines[0]));
    await spricht(page);
    const ae = page.locator('.ov2.aktende');
    await expect(ae).toBeVisible();
    await expect(ae).toHaveAttribute('role', 'dialog');
    await expect(ae.locator('.aeblatt')).toHaveCount(bl.length);
    const namen = await page.evaluate(b => b.map(id => KATALOG.melodien[KOMBI.find(k => k.id === id).melodie].name), bl);
    for (const n of namen) await expect(ae).toContainText(n);
    await expect(ae.locator('.gel li').first()).toContainText(await page.evaluate(() => WELT.notizbuch(W.z, KATALOG, RAEUME).gelernt[0].text.slice(0, 20)));
    await expect(page.locator('#aeweiter')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(ae).toHaveCount(0);
    // Ausschnitt (K28d): ist der nächste Akt nicht freigegeben, bleibt das Kind im Raum; sonst führt der Ausgang in den neuen Raum
    const frei = await page.evaluate(n => { const a = AKTE.find(a => a.akt === n + 1); return !a || a.freigegeben !== false; }, 1);
    if (e.ausgang && frei) { await expect.poll(() => page.evaluate(() => W.z.raum)).not.toBe(e.raum); await aufraeumen(page); }
    if (e.ausgang && !frei) expect(await page.evaluate(() => W.z.raum)).toBe(e.raum);
    await expect.poll(() => page.evaluate(() => W.busy)).toBe(false);
    // das Spiel bleibt offen: ein anderer Ort antwortet
    await klickSchutzVorbei(page);
    const anders = await page.evaluate(i => RAEUME[W.z.raum].orte.find(o => o.id !== i && o.art === 'ansehen' && WELT.sichtbar(W.z, o)).id, e.id);
    await ort(page, anders).click();
    await talk(page).waitFor();
    // kein alter Schlusssatz mehr in den Teilen von ansicht/
    const wurzel = require('path').join(__dirname, '../../');
    const teile = JSON.parse(require('fs').readFileSync(wurzel + 'skripte.json', 'utf8')).filter((f) => f.startsWith('ansicht/'));
    expect(teile.map((f) => require('fs').readFileSync(wurzel + f, 'utf8')).join('\n')).not.toContain('Das erste von acht');
    expect(fehler).toEqual([]);
  });

  test('Drehorgelspieler: der Knoten mit takt spielt die Melodie in seiner Fassung (Daten) nach dem Einzählen (B18: „Los“ am Zielkreis); das Geschenk (zeigt) lässt das Notizbuch leuchten', async ({ page }) => {
    const fehler = ohneFehler(page);
    await page.goto('/index.html');
    const t = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) for (const [k, n] of Object.entries(o.knoten || {})) if (n.takt) return { raum, ort: o.id, knoten: k, takt: n.takt, klang: KATALOG.melodien[n.takt.melodie].klang[n.takt.fassung] }; });
    expect(t).toBeTruthy();
    await mitStand(page, stand({ raum: t.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], t.raum), tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ['gehoert:' + t.takt.melodie]: true, ['notiert:' + t.takt.melodie]: true } }));
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    // direkt in den Knoten (die Antworten davor sind Sache von kern)
    await page.evaluate(([o, k]) => { W.busy = true; gespraech({ art: 'gespraech', ort: o, knoten: k }); }, [t.ort, t.knoten]);
    await talk(page).waitFor();
    await page.locator('#taktspiel [data-tz="los"]').click();
    await expect.poll(() => page.evaluate(() => decodeURI(mu.src)), { timeout: 15000 }).toContain(t.klang);
    expect(fehler).toEqual([]);
  });
});

test.describe('Steuerung mit der Tastatur (A21)', () => {
  async function im(page, raum, pos, zusatz = {}) {
    await page.goto('/index.html');
    const p0 = pos || await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await mitStand(page, stand({ raum, pos: p0, tasche: ['karte'], ...zusatz, flaggen: { ...ANFANG, zehn_uhr: true, ...(zusatz.flaggen || {}) } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
  }
  const x = page => page.evaluate(() => W.z.pos[0]);
  const halte = async (page, taste, ms) => { await page.keyboard.down(taste); await page.waitForTimeout(ms); await page.keyboard.up(taste); };

  test('Pfeile und A/D laufen den Weg entlang (halten läuft weiter, loslassen hält an), der nächste Ort leuchtet, die Seite rollt nicht', async ({ page }) => {
    await im(page, 'markt');
    // ob die Taste der Seite entzogen wird (sonst rollte sie in einem längeren Dokument): am Fenster nachsehen, nach der Ansicht
    await page.evaluate(() => { window.__verhindert = []; window.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') window.__verhindert.push(e.defaultPrevented); }); });
    const x0 = await x(page);
    await halte(page, 'ArrowRight', 500);
    const x1 = await x(page);
    expect(x1).toBeGreaterThan(x0 + 3);
    await page.waitForTimeout(200);
    expect(await x(page), 'losgelassen hält an').toBeCloseTo(x1, 3);
    await halte(page, 'a', 300);
    expect(await x(page)).toBeLessThan(x1);
    expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
    expect(await page.evaluate(() => window.__verhindert.length && window.__verhindert.every(Boolean))).toBe(true);
    const nah = await page.evaluate(() => { const g = document.querySelector('#spl .nah'); return g && g.dataset.id; });
    expect(nah, 'ein Ort leuchtet').toBeTruthy();
    // der leuchtende Ort ist laut Daten in Reichweite
    expect(await page.evaluate(i => Math.abs(WELT.ort(RAEUME, W.z.raum, i).x - W.z.pos[0]) <= 18 * raumMass(), nah)).toBe(true);
    const xe = await x(page);
    await expect.poll(async () => (await gespeichert(page)).pos[0]).toBeCloseTo(xe, 3); // nach dem Anhalten gespeichert
  });

  test('E, Eingabe, Leertaste, Pfeil hoch und W benutzen den leuchtenden Ort', async ({ page }) => {
    for (const taste of ['e', 'Enter', ' ', 'ArrowUp', 'w']) {
      await im(page, 'buero');
      await halte(page, 'ArrowRight', 150);
      const nah = await page.evaluate(() => { const g = document.querySelector('#spl .nah'); return g && g.dataset.id; });
      expect(nah, taste).toBeTruthy();
      // steht das Kind genau auf einem Versteck, findet es das (B8); sonst der leuchtende Ort
      const soll = await page.evaluate(n => { const v = RAEUME[W.z.raum].orte.find(o => WELT.versteckt(o) && WELT.sichtbar(W.z, o) && Math.abs(o.x - W.z.pos[0]) <= VERSTECK_NAH * raumMass()); return v ? v.id : n; }, nah);
      await page.keyboard.press(taste);
      await expect.poll(() => page.evaluate(() => W.zuletzt), { timeout: 5000 }).toBe(soll);
    }
  });

  test('N Notizbuch, T Tasche, H und P Pip, M Stadtplan nur draußen; im Fenster gelten dessen Tasten (Pfeile blättern, das Kind läuft nicht)', async ({ page }) => {
    await im(page, 'markt');
    await page.keyboard.press('n'); await expect(page.locator('.ov2.notizbuch')).toBeVisible();
    const x0 = await x(page);
    await halte(page, 'ArrowRight', 300);
    expect(await x(page)).toBe(x0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('t'); await expect(page.locator('.ov2.tasche')).toBeVisible();
    // in der offenen Tasche läuft das Kind nicht, und N öffnet nicht das Notizbuch darüber
    await halte(page, 'ArrowRight', 300);
    await page.keyboard.press('n');
    expect(await x(page)).toBe(x0);
    await expect(page.locator('.ov2.notizbuch')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('h'); await talk(page).waitFor(); await expect(page.locator('#heldpip.spricht')).toHaveCount(1); await spricht(page);
    await page.keyboard.press('m'); await expect(karte(page)).toBeVisible(); await page.keyboard.press('Escape');
    await im(page, 'buero');
    await page.keyboard.press('m'); await page.waitForTimeout(300);
    await expect(karte(page)).toHaveCount(0);
  });

  test('keine Übernahme: in einem Eingabefeld, mit Strg, und Eingabe auf einem Knopf gehört dem Knopf; im Gespräch nur dessen Tasten', async ({ page }) => {
    await im(page, 'buero', null, { tasche: ['karte', 'schluessel'] });
    await page.evaluate(() => { const i = document.createElement('input'); i.id = 'probe'; document.body.appendChild(i); i.focus(); });
    const x0 = await x(page);
    await halte(page, 'ArrowRight', 300);
    await page.keyboard.press('n');
    expect(await x(page)).toBe(x0);
    await expect(page.locator('.ov2.notizbuch')).toHaveCount(0);
    await page.evaluate(() => document.querySelector('#probe').remove());
    await page.keyboard.press('Control+n');
    await expect(page.locator('.ov2.notizbuch')).toHaveCount(0);
    // Eingabe auf dem Taschen-Knopf öffnet die Tasche, nicht den nächsten Ort
    await page.locator('#tasche').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.ov2.tasche')).toBeVisible();
    expect(await page.evaluate(() => W.zuletzt)).toBeNull();
    await page.keyboard.press('Escape');
    // im Gespräch laufen die Pfeile nicht
    const wer = await page.evaluate(() => RAEUME[W.z.raum].orte.find(o => o.art === 'ansehen' && WELT.sichtbar(W.z, o)).id);
    await ort(page, wer).click(); await talk(page).waitFor();
    const x1 = await x(page);
    await halte(page, 'ArrowLeft', 300);
    expect(await x(page)).toBe(x1);
  });

  test('beim Fensterwechsel (blur) hält das Kind an; Tastenwiederholung läuft gleichmäßig weiter', async ({ page }) => {
    await im(page, 'markt');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(200);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    const x1 = await x(page);
    await page.waitForTimeout(300);
    expect(await x(page)).toBeCloseTo(x1, 2);
    await page.keyboard.up('ArrowRight');
  });

  test('einmaliger Hinweis am Rechner; nicht wieder nach dem Neuladen; nicht auf Touch-Geräten', async ({ page, browser }) => {
    await page.goto('/index.html');
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: { spieler: 'maedchen', raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { kennt_tsch: true, hat_karte: true, pip_da: true, nb_da: true, blatt_geklaut: true, kennt_ballett: true, zehn_uhr: true }, erledigt: {}, blaetter: [], stufe: {} } })); });
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor();
    await expect(page.locator('#tasthinweis')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#tasthinweis')).toHaveCount(0);
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await page.waitForTimeout(900);
    await expect(page.locator('#tasthinweis')).toHaveCount(0);
    const touch = await (await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 750, height: 342 } })).newPage();
    await touch.goto(page.url().replace(/[^/]*$/, 'index.html'));
    await touch.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: { spieler: 'maedchen', raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { kennt_tsch: true, hat_karte: true, pip_da: true, nb_da: true, blatt_geklaut: true, kennt_ballett: true, zehn_uhr: true }, erledigt: {}, blaetter: [], stufe: {} } })); });
    await touch.reload(); await touch.locator('#weltgo').click();
    if (await touch.locator('#anyway').isVisible()) await touch.locator('#anyway').click();
    await touch.locator('#sc').waitFor(); await touch.waitForTimeout(900);
    await expect(touch.locator('#tasthinweis')).toHaveCount(0);
    await touch.context().close();
  });

  test('Geschenk des Drehorgelspielers (zeigt:tasche): der Taschen-Knopf leuchtet, die Flöte liegt danach in der Tasche', async ({ page }) => {
    await im(page, 'markt');
    const g = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) for (const [k, n] of Object.entries(o.knoten || {})) if (n.zeigt === 'tasche' && o.id === 'spieler') return { raum, ort: o.id, knoten: k }; });
    expect(g).toBeTruthy();
    await page.evaluate(([o, k]) => { W.busy = true; gespraech({ art: 'gespraech', ort: o, knoten: k }); }, [g.ort, g.knoten]);
    await expect(page.locator('#tasche.leuchtet')).toHaveCount(1);
    await page.waitForFunction(() => document.querySelector('#p .antw .opt') || document.querySelector('#nx'));
    while (await page.locator('#nx').count()) { await page.locator('#nx').click(); await page.waitForTimeout(40); }
    await page.locator('#gend, #p .antw .opt').first().click();
    await expect.poll(() => page.evaluate(() => W.busy)).toBe(false);
  });
});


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

test.describe('Hinweis, Aktende und Stadtplan nach K29', () => {
  async function draussen(page, flaggen = {}) {
    await mitStand(page, stand({ raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...flaggen } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  }
  test('Pip fragt WELT.hinweis mit dem Stadtplan (sechstes Argument); nennt er bei der dritten Stufe ein Ziel, leuchtet die Stelle, bis das Kind sie antippt, und die Station auf dem Stadtplan', async ({ page }) => {
    await draussen(page);
    const ziel = await page.evaluate(() => RAEUME.markt.orte.find(o => o.art === 'ansehen' && WELT.sichtbar(W.z, o)).id);
    await page.evaluate(z => { window.__args = null; const h = WELT.hinweis; WELT.hinweis = (...a) => { window.__args = a.length; window.__karte = a[5] === KARTE; return { text: 'P|Probe', stufe: 2, weiter: { raum: 'markt', ort: z } }; }; }, ziel);
    await page.locator('#pip').click();
    expect(await page.evaluate(() => [window.__args, window.__karte])).toEqual([6, true]);
    await expect(ort(page, ziel)).toHaveClass(/zielort/);
    await spricht(page);
    // auf dem Stadtplan leuchtet die Station des Zielraums
    await page.locator('#inv .slot.plan').click();
    await expect(page.locator(`.ov2.karte .pin.ziel[data-st="${await page.evaluate(() => WELT.stationVon(KARTE, 'markt'))}"]`)).toHaveCount(1);
    await page.keyboard.press('Escape');
    await klickSchutzVorbei(page);
    await ort(page, ziel).click();
    await expect(ort(page, ziel)).not.toHaveClass(/zielort/);
  });

  test('Stadtplan: nur sichtbare Stationen (WELT.stationen); eine gesperrte zeigt ein Schloss und gibt ihre Auskunft, statt hinzufahren', async ({ page }) => {
    await draussen(page);
    const st = await page.evaluate(() => WELT.stationen(W.z, KARTE));
    const alle = await page.evaluate(() => Object.keys(KARTE.stationen));
    const gesperrt = st.find(s => s.gesperrt), versteckt = alle.filter(id => !st.some(s => s.id === id));
    expect(gesperrt, 'eine gesperrte Station').toBeTruthy();
    await page.locator('#inv .slot.plan').click();
    for (const id of versteckt) await expect(page.locator(`.ov2.karte [data-st="${id}"]`)).toHaveCount(0);
    await expect(page.locator(`.ov2.karte .pin.gesperrt[data-st="${gesperrt.id}"]`)).toHaveCount(1);
    await expect(page.locator(`.ov2.karte button[data-st="${gesperrt.id}"]`)).toHaveAttribute('aria-label', /noch zu/);
    await page.locator(`.ov2.karte button[data-st="${gesperrt.id}"]`).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(zeileText(gesperrt.lines[0]));
    expect(await page.evaluate(() => W.z.raum)).toBe('markt');
  });

  test('Aktende mit Titel, „zwei von acht“ und Ausblick aus den Daten (AKTE, BLAETTER_GESAMT)', async ({ page }) => {
    await page.goto('/index.html');
    const e = await aktEndeOrt(page, 1);
    const a = await page.evaluate(() => ({ titel: AKTE.find(x => x.akt === 1).titel, ausblick: AKTE.find(x => x.akt === 1).ausblick, gesamt: BLAETTER_GESAMT, bl: KOMBI.filter(k => k.stuecke).map(k => k.id) }));
    await mitStand(page, stand({ raum: e.raum, pos: await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], e.raum), tasche: ['karte'], blaetter: a.bl, flaggen: { ...ANFANG, zehn_uhr: true, ...Object.fromEntries(e.wenn.map(f => [f, true])) } }));
    await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await ort(page, e.id).click(); await spricht(page);
    const ae = page.locator('.ov2.aktende');
    await expect(ae.locator('#aktende-titel')).toContainText(a.titel);
    const zahl = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'];
    await expect(ae.locator('h3').first()).toContainText(new RegExp(`${zahl[a.bl.length]} von ${zahl[a.gesamt]} Notenblättern`, 'i'));
    for (const l of a.ausblick) await expect(ae.locator('.aeausblick')).toContainText(zeileText(l));
  });
});

test.describe('Stopp: jedes Stück lässt sich beenden', () => {
  async function laut(page, raum, extra = {}) {
    await page.goto('/index.html');
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await mitStand(page, stand({ raum, pos, tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true, ...(extra.flaggen || {}) }, ...(extra.blaetter ? { blaetter: extra.blaetter } : {}) }));
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nuss-v2')); s.mute = false; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  }
  const klingt = page => page.evaluate(() => !!mu.src && !/^data:/.test(mu.src) && !mu.paused && !mu.ended);

  test('Notenblatt im Notizbuch: „Summen“ wird zum Stopp, ein Tipp hält an und der Knopf heißt wieder wie vorher; ein zweites Summen hält das erste an (nie zwei Klänge)', async ({ page }) => {
    const bl = await (async () => { await page.goto('/index.html'); return page.evaluate(() => KOMBI.filter(k => k.stuecke).slice(0, 2).map(k => k.id)); })();
    await laut(page, 'markt', { blaetter: bl });
    await page.locator('#nbbtn').click();
    await page.locator('.ov2.notizbuch [data-t="notenblaetter"]').click();
    const knoepfe = page.locator('.ov2.notizbuch #nbp [data-nbsummen]');
    expect(await knoepfe.count()).toBeGreaterThanOrEqual(1);
    const a = knoepfe.first(), vorher = await a.innerHTML();
    await a.click();
    await expect.poll(() => klingt(page)).toBe(true);
    await expect(a).toHaveClass(/stoppt/);
    await expect(a).toHaveAttribute('aria-label', /anhalten/i);
    await expect(page.locator('.stoppt')).toHaveCount(1);
    // ein zweiter Klang: der erste Knopf ist wieder der alte, nur einer stoppt
    if (await knoepfe.count() > 1) {
      const b = knoepfe.nth(1);
      await b.click();
      await expect(b).toHaveClass(/stoppt/);
      expect(await a.innerHTML()).toBe(vorher);
      await expect(page.locator('.stoppt')).toHaveCount(1);
      await b.click();
    } else await a.click();
    await expect.poll(() => klingt(page)).toBe(false);
    expect(await page.evaluate(() => mu.paused)).toBe(true);
    await expect(page.locator('.stoppt')).toHaveCount(0);
    expect(await a.innerHTML()).toBe(vorher);
    await expect(page.locator('.ov2.notizbuch')).toHaveCount(1); // Stopp schließt nichts
  });

  test('Hören-Ort: ein eigener Stopp-Knopf in der Kopfleiste; Esc hält zuerst den Klang an (die Sprechblase bleibt), die Marke der Notenzeile verschwindet', async ({ page }) => {
    await page.goto('/index.html');
    const h = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) { if (!['markt', 'buchladen', 'arbeitszimmer'].includes(raum)) continue; const o = r.orte.find(o => o.art === 'hoeren' && !o.zeige && !o.braucht && !o.probe); if (o) return { raum, id: o.id, melodie: o.melodie }; } });
    expect(h, 'ein Hören-Ort').toBeTruthy();
    await laut(page, h.raum, { flaggen: { ['gehoert:' + h.melodie]: true, ['notiert:' + h.melodie]: true } });
    await ort(page, h.id).click();
    await expect.poll(() => klingt(page)).toBe(true);
    const st = page.locator('.hud #klangstopp'); // in der Kopfleiste, dort verdeckt er keinen Ort
    await expect(st).toBeVisible();
    const box = await st.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44);
    await page.keyboard.press('Escape');
    await expect.poll(() => klingt(page)).toBe(false);
    await expect(st).toHaveCount(0);
    await expect(page.locator('#notenzeile svg.mitlesen')).toHaveCount(0);
    // noch einmal hin und mit dem Knopf anhalten
    if (await talk(page).count()) await spricht(page);
    await expect.poll(() => page.evaluate(() => W.busy)).toBe(false); await klickSchutzVorbei(page);
    await ort(page, h.id).click();
    await expect.poll(() => klingt(page)).toBe(true);
    await st.click();
    await expect.poll(() => klingt(page)).toBe(false);
    await expect(st).toHaveCount(0);
  });

  test('Mittippen: der eigene Stopp-Knopf steht im Fenster; Esc hält zuerst den Klang an, das zweite Esc schließt das Fenster', async ({ page }) => {
    await laut(page, 'markt', { flaggen: { 'instrument:triangel': true, 'gehoert:marsch': true, 'kennt:marsch': true } });
    await page.locator('#nbbtn').click();
    const t = page.locator('.ov2.notizbuch [data-tipp]').first();
    for (let i = 0; i < 20 && !(await t.isVisible()); i++) await page.locator('.ov2.notizbuch #nbvor').click();
    await t.click();
    const f = page.locator('.ov2.spielen');
    await expect(f).toBeVisible();
    await f.locator('[data-tz="los"]').click(); // erst die Erklärung, dann „Los“ (B18): ein Takt Einzählen, dann die Musik
    await expect.poll(() => klingt(page), { timeout: 8000 }).toBe(true);
    await expect(f.locator('[data-tz="los"]')).toHaveClass(/stoppt/); // der Startknopf ist jetzt der Stopp-Knopf
    await page.keyboard.press('Escape');
    await expect.poll(() => klingt(page)).toBe(false);
    await expect(f).toBeVisible();
    await expect(f.locator('[data-tz="los"]')).not.toHaveClass(/stoppt/);
    await page.keyboard.press('Escape');
    await expect(f).toHaveCount(0);
  });

  test('Nachspielen: „Anhören“ (Einzeltöne) wird zum Stopp; danach kommen keine Töne mehr', async ({ page }) => {
    await laut(page, 'markt', { flaggen: { 'instrument:floete': true, 'gehoert:marsch': true, 'kennt:marsch': true } });
    const n = await page.evaluate(() => KATALOG.melodien.marsch.noten.length);
    await page.locator('#nbbtn').click();
    const s = page.locator('.ov2.notizbuch [data-spiel="floete"][data-mel="marsch"]');
    for (let i = 0; i < 20 && !(await s.isVisible()); i++) await page.locator('.ov2.notizbuch #nbvor').click();
    await s.click();
    const f = page.locator('.ov2.spielen');
    for (let i = 0; i < n; i++) await f.locator('#sptipp').click();
    const an = f.locator('[data-a="nochmal"]'), vorher = await an.innerHTML();
    await page.evaluate(() => { window.__toene = []; });
    await an.click();
    await expect(an).toHaveClass(/stoppt/);
    await expect.poll(() => page.evaluate(() => window.__toene.length)).toBeGreaterThan(0);
    await an.click();
    const bis = await page.evaluate(() => window.__toene.length);
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.__toene.length)).toBe(bis);
    expect(bis).toBeLessThan(n);
    expect(await an.innerHTML()).toBe(vorher);
    await expect(f).toBeVisible();
  });
});

test('Tastenhinweis nennt alle Tasten zum Laufen und Benutzen (aus TASTEN) und M für den Stadtplan', async ({ page }) => {
  await page.goto('/index.html');
  await mitStand(page, stand({ raum: 'markt', pos: [58, 88], tasche: ['karte'], flaggen: { ...ANFANG, zehn_uhr: true } }));
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nuss-v2')); delete s.tastenGezeigt; localStorage.setItem('nuss-v2', JSON.stringify(s)); });
  await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor();
  const h = page.locator('#tasthinweis');
  await expect(h).toBeVisible();
  const kbd = (await h.locator('kbd').allTextContents()).map(t => t.trim().toUpperCase());
  const buchstaben = await page.evaluate(() => [...TASTEN.links, ...TASTEN.rechts, ...TASTEN.benutzen].filter(k => /^[a-z]$/i.test(k)).map(k => k.toUpperCase()));
  for (const b of new Set(buchstaben)) expect(kbd, b).toContain(b);
  for (const b of ['M', 'N', 'T', 'H']) expect(kbd, b).toContain(b);
});

/* ---------- Akt 2 (A24a): neue Räume, Raumbild je Zustand, Proben, Aktübergang, B8, B14 ---------- */
test.describe('Akt 2: Räume und Übergang (A24a)', () => {
  const AKT1_FERTIG = { ...ANFANG, zehn_uhr: true, akt1_ende: true };
  async function inRaum(page, raum, flaggen = {}, url = '/index.html', extra = {}) {
    await page.goto(url);
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await page.evaluate(w => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, welt: w })); }, stand({ raum, pos, tasche: ['karte'], flaggen, ...extra }));
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
  }
  const bild = page => page.locator('#sc image.raumbild:not(.weg)');

  test('Übergang: die Tür mit akt_ende führt nach Übergang und Abschluss in Akt 2, wenn Akt 2 freigegeben ist (Daten) oder ?akt=2 an der Adresse steht; sonst bleibt das Kind im Raum (Ausschnitt)', async ({ page }) => {
    await page.goto('/index.html');
    const e = await aktEndeOrt(page, 1);
    expect(e && e.ausgang, 'ein Ausgang mit akt_ende').toBeTruthy();
    const ziel = await page.evaluate(([r, i]) => WELT.ort(RAEUME, r, i).ziel[0], [e.raum, e.id]);
    const frei = await page.evaluate(() => AKTE.find(a => a.akt === 2).freigegeben !== false); // seit 0.17.0-alpha ist Akt 2 in den Daten freigegeben
    for (const [url, rein] of [['/index.html', frei], ['/index.html?akt=2', true]]) {
      await inRaum(page, e.raum, AKT1_FERTIG, url);
      await ort(page, e.id).click();
      await talk(page).waitFor();
      await expect(sagt(page)).toContainText(zeileText(e.lines[0]));
      await spricht(page);
      await expect(page.locator('.ov2.aktende')).toBeVisible();
      await page.locator('#aeweiter').click();
      await expect.poll(() => page.evaluate(() => W.z.raum)).toBe(rein ? ziel : e.raum);
      await expect(titel(page)).toContainText(await page.evaluate(r => RAEUME[r].titel, rein ? ziel : e.raum));
    }
  });

  test('Raumbild je Zustand aus WELT.raumBild, nach einer Handlung neu gefragt; der Wechsel blendet über', async ({ page }) => {
    const r = await (async () => { await page.goto('/index.html'); return page.evaluate(() => Object.entries(RAEUME).find(([, x]) => Array.isArray(x.bilder) && x.bilder.some(b => b.wenn && b.wenn.length))); })();
    const [raum, R] = r, b = R.bilder.find(b => b.wenn && b.wenn.length);
    await inRaum(page, raum, { ...AKT1_FERTIG, auftrag2: true, 'gehoert:ouverture': true });
    const vorher = await page.evaluate(() => WELT.raumBild(W.z, RAEUME));
    await expect(bild(page)).toHaveAttribute('href', vorher);
    await page.evaluate(w => { for (const f of w) W.z.flaggen[f] = true; zeichneOrte(); }, b.wenn);
    const nachher = await page.evaluate(() => WELT.raumBild(W.z, RAEUME));
    expect(nachher).not.toBe(vorher);
    await expect(bild(page)).toHaveAttribute('href', nachher);
    await expect(page.locator('#sc image.raumbild')).toHaveCount(1, { timeout: 3000 }); // das alte Bild ist nach dem Überblenden weg
  });

  test('Orchestergraben: die Eintritts-Kette spielt erst die Probe (Hören-Ort), dann das geführte Gespräch; eine Probe außerhalb ihrer Zeit sagt ihre Pause', async ({ page }) => {
    await page.goto('/index.html');
    const k = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) { if (raum !== 'orchestergraben') continue; const o = r.orte.find(o => o.art === 'hoeren' && o.probe && o.probe.pause); if (o) return { raum, id: o.id, pause: o.probe.pause }; } });
    await inRaum(page, k.raum, AKT1_FERTIG);
    const kette = await page.evaluate(([r, f]) => { const z = WELT.neu(RAEUME, { raum: r, eingang: Object.keys(RAEUME[r].eingaenge)[0] }), ids = []; Object.assign(z.flaggen, f); for (let i = 0; i < 3; i++) { const id = WELT.eintritt(z, RAEUME); if (!id || ids.includes(id)) break; ids.push(id); WELT.ausloesen(z, RAEUME, id); } return ids; }, [k.raum, AKT1_FERTIG]);
    expect(kette.length).toBeGreaterThanOrEqual(2);
    await expect(bild(page)).toHaveAttribute('href', await page.evaluate(() => WELT.raumBild(W.z, RAEUME)));
    // die Probe spricht zuerst: Sprechblasen weiter, bis das Gespräch seine Antworten zeigt
    for (let n = 0; n < 60 && !(await page.locator('.antw .opt').count()); n++) { if (await page.locator('#nx').count()) await page.locator('#nx').click().catch(() => {}); await page.waitForTimeout(250); }
    await expect(page.locator('.antw .opt').first()).toBeVisible();
    expect(await page.evaluate(() => { const o = W.gespraech.ort; return typeof o === "string" ? o : o.id; })).toBe(kette[1]);
    expect(await page.evaluate(i => !!W.z.flaggen['gehoert:' + WELT.ort(RAEUME, W.z.raum, i).melodie], kette[0]), 'die Probe lief').toBe(true);
    // Pause: außerhalb der Probe
    const nicht = await page.evaluate(([r, i]) => WELT.ort(RAEUME, r, i).probe.nicht || [], [k.raum, k.id]);
    await inRaum(page, k.raum, { ...AKT1_FERTIG, auftrag2: true, ...Object.fromEntries(nicht.map(f => [f, true])), ['gehoert:' + await page.evaluate(([r, i]) => WELT.ort(RAEUME, r, i).melodie, [k.raum, k.id])]: true });
    await aufraeumen(page);
    await ort(page, k.id).click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText(zeileText(k.pause[0]));
  });

  test('B8: versteckte Orte bleiben unsichtbar, auch mit „Tippstellen zeigen“, nicht in der Tab-Folge, nie „nächster Ort“; wer darauf steht, findet sie mit E', async ({ page }) => {
    await inRaum(page, 'markt', { ...ANFANG, zehn_uhr: true });
    const v = await page.evaluate(() => RAEUME.markt.orte.find(o => WELT.versteckt(o)));
    await page.locator('#tipps').click();
    const g = ort(page, v.id);
    await expect(g).toHaveAttribute('tabindex', '-1');
    expect(await g.locator('.halo, text.em').count()).toBe(0);
    expect(await page.locator(`#flaechen [data-fl="${v.id}"]`).count()).toBe(0);
    // laufen: der versteckte Ort wird nie „nah“
    await page.evaluate(x => { W.z.pos = RAEUME.markt.weg.reduce((b, p) => Math.abs(p[0] - x) < Math.abs(b[0] - x) ? p : b); zeigeRaum(); }, v.x);
    await page.locator('#sc').focus().catch(() => {});
    expect(await page.evaluate(() => nahZeigen())).not.toBe(v.id);
    await page.evaluate(x => { W.z.pos = [x, W.z.pos[1]]; }, v.x);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('e');
    await expect.poll(() => page.evaluate(i => !!W.z.erledigt['markt.' + i] || !!W.z.flaggen['nuss:markt'], v.id)).toBe(true);
  });

  test('B14: eine Figur steht je Zustand an ihrer Lage (WELT.figurLage); mit bis verdeckt der Tresen den unteren Teil', async ({ page }) => {
    await page.goto('/index.html');
    const f = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) if (Array.isArray(o.figurBei)) { const b = o.figurBei.find(b => Number.isFinite(b.bis)); if (b) return { raum, id: o.id, b }; } });
    expect(f).toBeTruthy();
    await inRaum(page, f.raum, { ...ANFANG, zehn_uhr: true, ...Object.fromEntries((f.b.wenn || []).map(x => [x, true])) });
    const g = ort(page, f.id);
    await expect(g).toHaveAttribute('transform', `translate(${f.b.x} ${f.b.y})`);
    await expect(g.locator('image')).toHaveAttribute('clip-path', /url\(#/);
    await inRaum(page, f.raum, { ...ANFANG, zehn_uhr: true });
    await expect(g.locator('image')).not.toHaveAttribute('clip-path', /url/);
  });

  test('Der Korrepetitor sitzt: seine Figur ist kleiner als ein stehender Erwachsener an derselben Stelle (FIGUR_FAKTOR)', async ({ page }) => {
    await page.goto('/index.html');
    const k = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) { const o = r.orte.find(o => o.figur === 'korrepetitor'); if (o) return { raum, id: o.id }; } });
    expect(k).toBeTruthy();
    await inRaum(page, k.raum, { ...AKT1_FERTIG, auftrag2: true });
    const h = await ort(page, k.id).locator('image').getAttribute('height');
    const stehend = await page.evaluate(i => { const o = WELT.ort(RAEUME, W.z.raum, i); return figurHoehe({ ...o, figur: 'x' }, raumMass()); }, k.id);
    expect(+h / stehend).toBeCloseTo(0.85, 2);
  });
});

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

/* ---------- Akt 2 (A24d): Zuordnen mit Vorspiel, Vorspiel im Gespräch ---------- */
test.describe('Akt 2: Zuordnen und Vorspiel (A24d)', () => {
  const AKT2 = { ...ANFANG, zehn_uhr: true, akt1_ende: true, auftrag2: true };
  async function inRaum(page, raum, flaggen, mute = true) {
    await page.goto('/index.html');
    const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
    await page.evaluate(([w, m]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: m, welt: w })); }, [stand({ raum, pos, tasche: ['karte'], flaggen }), mute]);
    await page.reload(); await page.locator('#weltgo').click(); await page.locator('#sc').waitFor(); await klickSchutzVorbei(page);
    await aufraeumen(page);
  }
  const zuordOrt = page => page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) if (o.raetsel && o.raetsel.zuordnen && !(o.akt >= 3) && !AKTE.slice(2).some(a => a.raeume.includes(raum))) return { raum, id: o.id, q: o.raetsel, bed: [...(o.braucht || []), ...((o.zeige && o.zeige.wenn) || [])] }; });

  test('Zuordnen: je Kulisse Bild, Text, „Vorspielen“ (Einzeltöne des Instruments) und eine Auswahl; falsch markiert je Paar, richtig löst', async ({ page }) => {
    await page.goto('/index.html');
    const z = await zuordOrt(page);
    expect(z).toBeTruthy();
    await inRaum(page, z.raum, { ...AKT2, ...Object.fromEntries(z.bed.map(f => [f, true])) }, false);
    await ort(page, z.id).click();
    const f = page.locator('.ov2.zuordnen');
    await expect(f).toBeVisible();
    await expect(f.locator('.zpaar')).toHaveCount(z.q.paare.length);
    for (const p of z.q.paare) await expect(f.locator(`.zpaar[data-p="${p.id}"]`)).toContainText(p.text);
    // Vorspielen: die Töne der Melodie auf dem Instrument (Lage aus dem Katalog), der Knopf wird zum Stopp
    const p0 = z.q.paare.find(p => p.vorspiel);
    const soll = await page.evaluate(v => spielIndex().then(I => { const m = KATALOG.melodien[v.melodie], K = KATALOG.instrumente[v.instrument]; return m.noten.slice(0, 2).map(([n]) => tonFuer(spielInstrument(I, v.instrument, 'gezupft'), n, K.lage || 0).datei); }), p0.vorspiel);
    await page.evaluate(() => { window.__toene = []; });
    const hoer = f.locator(`.zhoer[data-v="${p0.id}"]`);
    await hoer.click();
    await expect(hoer).toHaveClass(/stoppt/);
    await expect.poll(() => page.evaluate(() => window.__toene.slice(0, 2)), { timeout: 5000 }).toEqual(soll);
    await hoer.click(); // Stopp
    const n = await page.evaluate(() => window.__toene.length);
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => window.__toene.length)).toBe(n);
    // falsch: alle auf die erste Antwort
    const ids = z.q.antworten.map(a => a.id);
    for (const p of z.q.paare) await f.locator(`#zw-${p.id}`).selectOption(ids[0]);
    await f.locator('#zpruef').click();
    await expect(f.locator('.zpaar.stimmtnicht')).not.toHaveCount(0);
    await expect(f.locator('#zfrage')).toContainText(zeileText(z.q.falsch[0]));
    // richtig
    for (const p of z.q.paare) await f.locator(`#zw-${p.id}`).selectOption(p.passt);
    await f.locator('#zpruef').click();
    await expect(f).toHaveCount(0);
    await talk(page).waitFor();
    await spricht(page);
    expect(await page.evaluate(i => !!W.z.erledigt[W.z.raum + '.' + i], z.id)).toBe(true);
  });

  test('Zuordnen im Telefon quer: alle Knöpfe und Auswahlen im Bild und mindestens 44 px hoch', async ({ page }) => {
    await page.setViewportSize({ width: 750, height: 342 });
    await page.goto('/index.html');
    const z = await zuordOrt(page);
    await inRaum(page, z.raum, { ...AKT2, ...Object.fromEntries(z.bed.map(f => [f, true])) });
    await ort(page, z.id).click();
    const f = page.locator('.ov2.zuordnen');
    await expect(f).toBeVisible();
    const m = await f.evaluate(ov => ({ sh: ov.querySelector('.mbox').scrollHeight - ov.querySelector('.mbox').clientHeight, k: [...ov.querySelectorAll('button, select')].map(b => { const r = b.getBoundingClientRect(); return { h: r.height, t: r.top, b: r.bottom }; }) }));
    for (const k of m.k) { expect(k.h).toBeGreaterThanOrEqual(44); expect(k.t).toBeGreaterThanOrEqual(0); expect(k.b).toBeLessThanOrEqual(342.5); }
  });

  test('Gesprächsknoten mit vorspiel: der Bühnenbauer zupft die Melodie (Einzeltöne des Instruments), ein eigener Stopp-Knopf hält an', async ({ page }) => {
    await page.goto('/index.html');
    const k = await page.evaluate(() => { for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) for (const [kid, n] of Object.entries(o.knoten || {})) if (n.vorspiel) return { raum, ort: o.id, knoten: kid, v: n.vorspiel }; });
    expect(k).toBeTruthy();
    await inRaum(page, k.raum, { ...AKT2, 'gelernt:beschreiben': true }, false);
    await page.evaluate(() => { window.__toene = []; });
    await page.evaluate(([o, kid]) => gespraech({ art: 'gespraech', ort: o, knoten: kid }), [k.ort, k.knoten]);
    const erster = await page.evaluate(v => spielIndex().then(I => tonFuer(spielInstrument(I, v.instrument, 'gezupft'), KATALOG.melodien[v.melodie].noten[0][0], KATALOG.instrumente[v.instrument].lage || 0).datei), k.v);
    await expect.poll(() => page.evaluate(() => window.__toene[0]), { timeout: 5000 }).toBe(erster);
    await expect(page.locator('#klangstopp')).toBeVisible();
    await page.locator('#klangstopp').click();
    await expect(page.locator('#klangstopp')).toHaveCount(0);
  });
});

/* ---------- Befunde der unabhängigen Prüfung: Stabilität ---------- */
test.describe('Befunde der unabhängigen Prüfung: Stabilität', () => {
  /* zählt, wie oft ein Ort wirklich ausgelöst wird (tippe läuft nur an, wenn das Spiel frei ist) */
  const zaehleTipps = page => page.evaluate(() => { window.__tipps = []; const t = tippe; tippe = function (id, ...a) { if (!W.busy) window.__tipps.push(id); return t.call(this, id, ...a); }; });
  const tipps = page => page.evaluate(() => window.__tipps.slice());
  const frei = page => expect.poll(() => page.evaluate(() => !W.busy && !document.querySelector('#nx'))).toBe(true);

  test('Eingabe am Ende einer Sprechblase löst den Ort nicht gleich wieder aus: schnelles Drücken ergibt keine Schleife', async ({ page }) => {
    await neuesSpiel(page);
    const o = await page.evaluate(() => RAEUME[W.z.raum].orte.find(o => o.art === 'ansehen' && WELT.sichtbar(W.z, o) && !WELT.versteckt(o)).id);
    await zaehleTipps(page);
    await ort(page, o).focus();
    for (let i = 0; i < 40; i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(50); } // ein Kind, das die Eingabetaste hämmert
    expect(await tipps(page), 'einmal ausgelöst, nicht wieder und wieder').toEqual([o]);
    await frei(page);
    await expect(ort(page, o)).toBeFocused();
    // dasselbe mit der Leertaste und mit E (benutzen): weiter keine Auslösung, solange gehämmert wird
    for (const taste of [' ', 'e']) for (let i = 0; i < 8; i++) { await page.keyboard.press(taste); await page.waitForTimeout(50); }
    expect(await tipps(page)).toEqual([o]);
    // nach einer kurzen Pause geht derselbe Ort wieder
    await page.waitForTimeout(800);
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    expect(await tipps(page)).toEqual([o, o]);
  });

  test('eine andere Taste hebt die Sperre auf: nach dem Gespräch mit Tab zum nächsten Ort und sofort Eingabe; auch zurück zum selben Ort', async ({ page }) => {
    await neuesSpiel(page);
    const o = await page.evaluate(() => RAEUME[W.z.raum].orte.find(o => o.art === 'ansehen' && WELT.sichtbar(W.z, o) && !WELT.versteckt(o)).id);
    await zaehleTipps(page);
    await ort(page, o).focus();
    await page.keyboard.press('Enter');
    for (let i = 0; i < 20 && (await page.evaluate(() => W.busy)); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(40); }
    await frei(page);
    // Tab und zurück: wieder derselbe Ort, aber mit einer neuen Taste dazwischen
    await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
    await expect(ort(page, o)).toBeFocused();
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    expect(await tipps(page)).toEqual([o, o]);
    // mit der Maus weitergeklickt gibt es keine Sperre: Eingabe gleich danach löst aus
    await spricht(page);
    await frei(page);
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    expect((await tipps(page)).length).toBe(3);
  });

  test.describe('Telefon quer (750×342)', () => {
    test.use({ viewport: { width: 750, height: 342 }, hasTouch: true });
    test('Spielerwahl gleich nach „Los geht’s“ an derselben Stelle: Der Tipp geht nicht verloren, die Figur wird vorgemerkt (kein versehentlicher Doppeltipp wählt), der nächste Tipp wählt', async ({ page }) => {
      const neu = async () => { await page.goto('/index.html'); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true })); }); await page.reload(); };
      const mitte = async sel => { const k = await page.locator(sel).boundingBox(); return [k.x + k.width / 2, k.y + k.height / 2]; };
      // erst messen, wo die erste Figur liegen wird; dann die Startseite so rollen, dass „Los geht’s“ genau dort liegt (wie beim Befund)
      await neu();
      await page.locator('#weltgo').click();
      const erste = await page.evaluate(() => document.querySelector('.spielerwahl [data-sp]').dataset.sp), andere = await page.evaluate(() => document.querySelectorAll('.spielerwahl [data-sp]')[1].dataset.sp);
      const [fx, fy] = await mitte(`[data-sp="${erste}"]`);
      await neu();
      const [, gy0] = await mitte('#weltgo');
      await page.evaluate(d => scrollBy(0, d), gy0 - fy);
      const [gx, gy] = await mitte('#weltgo');
      expect(Math.hypot(gx - fx, gy - fy), '„Los geht’s“ liegt über der ersten Figur').toBeLessThan(20);
      await page.touchscreen.tap(gx, gy);
      await page.locator('.spielerwahl').waitFor();
      await page.touchscreen.tap(fx, fy); // sofort, an fast derselben Stelle
      const b = page.locator(`.spielerwahl [data-sp="${erste}"]`);
      await expect(b).toHaveClass(/vorgemerkt/);
      await expect(b).toBeFocused();
      expect(await page.evaluate(() => W.z.spieler), 'noch nicht gewählt').toBeUndefined();
      await expect(page.locator('.spielerwahl')).toHaveCount(1);
      // der nächste Tipp wählt, auch sofort
      await page.touchscreen.tap(fx, fy);
      await expect(page.locator('.spielerwahl')).toHaveCount(0);
      expect(await page.evaluate(() => W.z.spieler)).toBe(erste);
      // und: vorgemerkt ist nicht gewählt, die andere Figur lässt sich nehmen
      await neu();
      await page.evaluate(d => scrollBy(0, d), gy0 - fy);
      await page.touchscreen.tap(gx, gy);
      await page.locator('.spielerwahl').waitFor();
      await page.touchscreen.tap(fx, fy);
      await expect(b).toHaveClass(/vorgemerkt/);
      await page.locator(`.spielerwahl [data-sp="${andere}"]`).tap();
      expect(await page.evaluate(() => W.z.spieler)).toBe(andere);
    });
  });
});
