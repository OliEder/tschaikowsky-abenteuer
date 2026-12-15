/* Akt-1-Ausschnitt im Browser: Spielerwahl (A0), Karte als Mittelpunkt (A8), Orte mit Zustand, Wissen und Hören-Orte (A5). Weitere Abschnitte folgen mit A9 und A10. */
const { test, expect } = require('@playwright/test');

const ort = (page, id) => page.locator(`#sc [data-id="${id}"]`);
const titel = page => page.locator('.hud b');
const karte = page => page.locator('.ov2.karte');

async function neuesSpiel(page) {
  await page.goto('/index.html');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true })); });
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('[data-sp="maedchen"]').click();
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

test.describe('Karte als Mittelpunkt', () => {
  test('der Wegweiser öffnet die Karte mit drei Zielen, die aktuelle Station trägt 📍', async ({ page }) => {
    const fehler = [];
    page.on('pageerror', e => fehler.push(e.message));
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await expect(karte(page)).toBeVisible();
    await expect(karte(page).locator('button[data-st]')).toHaveCount(3);
    await expect(karte(page).locator('button[data-st="markt"]')).toContainText('📍');
    await expect(karte(page).locator('button[data-st="theater"]')).not.toContainText('📍');
    await expect(karte(page).locator('button[data-st="markt"]')).toHaveAccessibleName(/Weihnachtsmarkt \(hier\)/);
    // Kartenbild als erstes Kind der Zeichnung, Wege und Pins darüber
    await expect(karte(page).locator('svg.kartesvg > image').first()).toHaveAttribute('href', 'img/karte.jpg');
    await expect(karte(page).locator('svg.kartesvg polyline.kpfad')).toHaveCount(3);
    await expect(karte(page).locator('svg.kartesvg g.pin')).toHaveCount(3);
    await expect(karte(page).locator('svg.kartesvg g.pin.hier')).toHaveAttribute('data-st', 'markt');
    expect(fehler).toEqual([]);
  });

  test('Klick auf Theater führt vor das Theater, dort liegt der Rückweg zur Karte', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).locator('button[data-st="theater"]').click();
    await expect(titel(page)).toContainText('Vor dem Mariinski-Theater');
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
    await expect(titel(page)).toContainText('Vor dem Buchladen');
    expect((await gespeichert(page)).raum).toBe('buchladen_aussen');
  });

  test('Antippen eines Pins auf der Zeichnung fährt ebenfalls', async ({ page }) => {
    await neuesSpiel(page);
    await ort(page, 'wegweiser').click();
    await karte(page).locator('svg.kartesvg g.pin[data-st="buchladen"] circle.treffer').click();
    await expect(titel(page)).toContainText('Vor dem Buchladen');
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
      await expect(titel(page), wie).toContainText('Weihnachtsmarkt');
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
    await expect(titel(page)).toContainText('Vor dem Buchladen');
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
      await expect(titel(page)).toContainText('Vor dem Mariinski-Theater', { timeout: 15000 });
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

  for (const [b, h] of [[1100, 700], [568, 320]]) {
    test.describe(`${b}×${h}`, () => {
      test.use({ viewport: { width: b, height: h } });
      test('Karte, Ziele und Zurück passen ohne Scrollen', async ({ page }) => {
        await neuesSpiel(page);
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
    await mitStand(page, null);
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
      await expect(titel(page)).toContainText('Theaterbüro');
      await expect(page.locator('#inv [data-g="schluessel"]')).toHaveCount(1);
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
const marktStand = (zusatz = {}) => stand({ raum: 'markt', pos: [60, 88], ...zusatz });

test.describe('Markt: Zustand, Wissen und Hören', () => {
  test('der Hebel am Nussknacker startet die Geschichte, danach kommen nur noch allgemeine Antworten', async ({ page }) => {
    const fehler = ohneFehler(page);
    await neuesSpiel(page);
    await ort(page, 'hebel').click();
    await talk(page).waitFor();
    await expect(sagt(page)).toContainText('Sankt Petersburg');
    await spricht(page);
    for (let i = 0; i < 3; i++) {
      await ort(page, 'hebel').click();
      await talk(page).waitFor();
      await expect(sagt(page)).not.toContainText('Sankt Petersburg');
      await expect(sagt(page)).toContainText(/Knack|Mandeln/);
      await spricht(page);
    }
    expect(fehler).toEqual([]);
  });

  test('die Drehorgel spielt die Melodie, beim ersten Mal erscheint „Notiert“, danach nicht mehr', async ({ page }) => {
    const fehler = ohneFehler(page);
    await mitTon(page, marktStand(), false);
    await ort(page, 'drehorgel').click();
    await talk(page).waitFor();
    expect(await page.evaluate(() => mu.src)).toContain('audio/nk/marsch.mp3');
    await expect(notiz(page)).toHaveCount(0); // erst nach dem Erzählen
    await spricht(page);
    await expect(notiz(page)).toBeVisible();
    await expect(notiz(page)).toContainText('Melodie');
    await expect(notiz(page)).toContainText('vom Weihnachtsmarkt');
    await expect(notiz(page)).toHaveAttribute('role', 'status');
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
    await expect(notiz(page)).toContainText('Melodie');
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
    await expect(page.locator('#inv [data-g="blatt_a"]')).toHaveCount(1);
    await expect(ort(page, 'stand')).toHaveCount(0);
    await expect(page.locator('#inv .slot')).toHaveCount(1);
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
      await expect(orte.nth(i)).toHaveAttribute('tabindex', '0');
      expect((await orte.nth(i).getAttribute('aria-label')).length).toBeGreaterThan(2);
    }
    await ort(page, 'drehorgel').focus();
    await page.keyboard.press('Enter');
    await talk(page).waitFor();
    await spricht(page);
    await expect(notiz(page)).toContainText('Melodie');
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
      const geo = karteGeometrie(KARTE, 'markt');
      return geo.pins.map(p => {
        const g = document.querySelector(`.kartesvg g.pin[data-st="${p.id}"]`), t = g.querySelector('text');
        return { id: p.id, soll: p, transform: g.getAttribute('transform'), y: +t.getAttribute('y'), x: +(t.getAttribute('x') || 0), anker: t.getAttribute('text-anchor'), hier: g.classList.contains('hier') };
      });
    });
    expect(m).toHaveLength(3);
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
      await expect(titel(page)).toContainText('Mariinski', { timeout: 6000 });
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
      await expect(titel(page)).toContainText('Mariinski');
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
      await expect(titel(page)).toContainText('Mariinski', { timeout: 6000 });
    });
  });
});
