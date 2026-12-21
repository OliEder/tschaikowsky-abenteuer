/* Hilfe für die Browser-Tests des Notenblatt-Puzzles (Fenster „Zusammensetzen“, ansicht/raetsel/notenblatt.js und puzzle-tisch.js): setzt das Blatt wie ein Kind zusammen.
   Sie liest den Prüfzugang window.__puzzle (Spielstand der Teile, Umrechnung in Bildschirmpunkte), rechnet je Zug aus, welches Teil wohin gehört, und bedient es dann wirklich:
   art 'zeiger': Ziehen mit der Maus (page.mouse), Tippen dreht in Stufe 2; art 'tastatur': Fokus auf das Teil, Pfeiltasten (mit Umschalt 16 Einheiten, sonst 5), R dreht, Eingabe rastet ein.
   Rückgabe: Zahl der Züge. Das Fenster schließt sich nach dem Fertigwerden von selbst (nach rund zwei Sekunden). */
const { expect } = require('@playwright/test');

/* im Browser: der nächste Zug (oder {ende:true}); alles in Einheiten des Tischs, die Umrechnung auf den Bildschirm macht klientVon */
function naechsterZug() {
  const pz = window.__puzzle; if (!pz) return { ende: true };
  const T = pz.tisch.zustandFuerTest(), P = pz.P, sp = T.sp, st = T.teil.stuecke;
  if (sp.fertig) return { ende: true };
  if (T.gesperrt) return { warte: true };
  /* ein Punkt im Teil i, der nicht von einem anderen Teil verdeckt ist (sonst griffe man das falsche) */
  const griffPunkt = (i) => {
    const u = st[i].umriss, xs = u.map((q) => q[0]), ys = u.map((q) => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    let best = null;
    for (let gx = 0; gx <= 14; gx++) for (let gy = 0; gy <= 14; gy++) {
      const q = [x0 + (x1 - x0) * (gx + .5) / 15, y0 + (y1 - y0) * (gy + .5) / 15];
      if (!P.imPolygon(u, q[0], q[1])) continue;
      const w = P.weltPunkt(sp, i, q);
      if (P.treffer(sp, T.z, w, 0) !== i) continue;
      const d = P.abstandUmriss(u, q[0], q[1]);   // möglichst weit vom Rand
      if (!best || d > best.d) best = { d, w };
    }
    return best && best.w;
  };
  /* Stufe 2: zuerst alles richtig herum drehen */
  for (let i = 0; i < st.length; i++) if (sp.lage[i].rot !== 0) { const w = griffPunkt(i); if (w) return { drehe: i, von: pz.tisch.klientVon(w[0], w[1]) }; }
  let k = -1, dx = 0, dy = 0;
  if (sp.art === 'rahmen') {
    k = sp.lage.findIndex((l) => !l.fest); if (k >= 0) { dx = -sp.lage[k].x; dy = -sp.lage[k].y; }
  } else {
    const g0 = sp.lage[0].gruppe, drin = sp.lage.map((l) => l.gruppe === g0);
    /* zuerst das erste Teil samt Gruppe dorthin, wo das Blatt in der Mitte des Tischs läge (Lage 0, 0): so ist Platz für alle, auch für Teile links und oben davon */
    if (Math.abs(sp.lage[0].x) > 4 || Math.abs(sp.lage[0].y) > 4) { k = 0; dx = -sp.lage[0].x; dy = -sp.lage[0].y; }
    for (let i = 0; i < st.length && k < 0; i++) if (!drin[i] && st[i].nachbarn.some((j) => drin[j])) { k = i; dx = sp.lage[0].x - sp.lage[i].x; dy = sp.lage[0].y - sp.lage[i].y; }
  }
  if (k < 0) return { ende: true };
  const w = griffPunkt(k); if (!w) return { warte: true };
  return { zieh: k, dx, dy, von: pz.tisch.klientVon(w[0], w[1]), nach: pz.tisch.klientVon(w[0] + dx, w[1] + dy) };
}

async function loesePuzzle(page, { art = 'zeiger', grenze = 80 } = {}) {
  await page.locator('.ov2.legen #lsvg').waitFor();
  let zuege = 0;
  for (let n = 0; n < grenze; n++) {
    const z = await page.evaluate(naechsterZug);
    if (z.ende) break;
    if (z.warte) { await page.waitForTimeout(150); continue; }
    zuege++;
    if (z.drehe !== undefined) {
      if (art === 'zeiger') { await page.mouse.click(z.von[0], z.von[1]); }
      else { await page.locator(`.ov2.legen .griff[data-i="${z.drehe}"]`).focus(); await page.keyboard.press('r'); }
      await page.waitForTimeout(260);
      continue;
    }
    if (art === 'zeiger') {
      await page.mouse.move(z.von[0], z.von[1]); await page.mouse.down();
      for (let s = 1; s <= 6; s++) await page.mouse.move(z.von[0] + (z.nach[0] - z.von[0]) * s / 6, z.von[1] + (z.nach[1] - z.von[1]) * s / 6);
      await page.mouse.up();
    } else {
      await page.locator(`.ov2.legen .griff[data-i="${z.zieh}"]`).focus();
      let rx = z.dx, ry = z.dy;
      for (let t = 0; t < 80 && (Math.abs(rx) > 2.5 || Math.abs(ry) > 2.5); t++) {
        const gross = Math.max(Math.abs(rx), Math.abs(ry)) > 40, schritt = gross ? 16 : 5;
        const taste = Math.abs(rx) >= Math.abs(ry) ? (rx > 0 ? 'ArrowRight' : 'ArrowLeft') : (ry > 0 ? 'ArrowDown' : 'ArrowUp');
        if (taste === 'ArrowRight') rx -= schritt; else if (taste === 'ArrowLeft') rx += schritt; else if (taste === 'ArrowDown') ry -= schritt; else ry += schritt;
        await page.keyboard.press(gross ? 'Shift+' + taste : taste);
      }
      await page.keyboard.press('Enter');
    }
    await page.waitForTimeout(60);
  }
  await expect(page.locator('.ov2.legen')).toHaveCount(0, { timeout: 8000 });
  return zuege;
}
module.exports = { loesePuzzle, naechsterZug };
