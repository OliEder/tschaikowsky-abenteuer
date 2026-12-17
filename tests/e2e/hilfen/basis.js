/* Gemeinsame Hilfen der Browser-Tests: Spielstand bauen und setzen, Ort antippen, Notizbuch und Tasche bedienen, Daten des Spiels lesen. Eine Fassung je Hilfe; Hilfen, die in einem Akt leicht anders sind, stehen im Modul des Akts (akt2.js bis akt4.js). */
const { test, expect } = require('@playwright/test');
/* Klänge laut Katalog (raeume.js), statt fester Pfade: seit K22a liegen sie unter audio/stuecke/ */
const KAT = require('../../../raeume.js').KATALOG;
const S = m => KAT.melodien[m].summen; // seit K26 im Notizbuch nur noch Summen (Klänge gehören an ihren Ort)
const R = require('../../../raeume.js').RAEUME; // Raumtitel aus den Daten statt Wortlaut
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
const text = zeile => zeile.slice(zeile.indexOf('|') + 1);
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
const zeileText = l => l.slice(l.indexOf('|') + 1);
/* Der Ort, an dem Akt n endet: ein Ausgang mit akt_ende (Zeilen: uebergang, Bedingung: braucht) oder eine Reaktion mit akt_ende (Zeilen, wenn) */
async function aktEndeOrt(page, n) {
  return page.evaluate(n => {
    for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) {
      if (o.art === 'ausgang' && o.akt_ende === n) return { raum, id: o.id, wenn: [...(o.braucht || []), ...((o.zeige && o.zeige.wenn) || [])], lines: o.uebergang || [], ausgang: true };
      const x = (o.reaktionen || []).find(x => x.akt_ende === n); if (x) return { raum, id: o.id, wenn: x.wenn || [], lines: x.lines };
    }
  }, n);
}
const PRUEFUNG = require('../../../pruefung.js');
const ohneNummer = t => t.replace(/^\d+\.\s*/, '');
/* Fehler im Browser sammeln: Ausnahmen, Konsole, fehlende Dateien. Ausgenommen sind Summen-Töne (audio/mel) und Aufnahmen der Texte (audio/vo, erst wenn
   ein Raum fertig ist; ohne sie wird gelesen). */
function fehlerSammeln(page) {
  const fehler = [];
  page.on('pageerror', e => fehler.push('Ausnahme: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fehler.push('Konsole: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400 && !/\/audio\/(mel|vo)\//.test(r.url())) fehler.push(r.status() + ' ' + r.url()); });
  return fehler;
}
/* Vermisst die Bedienelemente in sel (das letzte Element dieser Art): zu klein, aus dem Bild, verdeckt, überlappt, Text abgeschnitten */
const vermiss = (page, sel) => page.evaluate(sel => {
  const ov = [...document.querySelectorAll(sel)].pop();
  if (!ov) return [];
  const B = [...ov.querySelectorAll('button, input, select, [role="button"], [tabindex="0"]')].filter(b => b.getBoundingClientRect().width > 0 && !b.closest('[aria-hidden="true"]'));
  const k = B.map(b => { const r = b.getBoundingClientRect(); return { t: (b.getAttribute('aria-label') || b.textContent || b.id || b.tagName).trim().slice(0, 30), x: r.x, y: r.y, w: r.width, h: r.height }; });
  const aus = [];
  k.forEach((b, i) => {
    if (b.w < 43.5 || b.h < 43.5) aus.push(`zu klein: ${b.t} ${Math.round(b.w)}×${Math.round(b.h)}`);
    if (b.x < -1 || b.y < -1 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) return aus.push(`nicht im Bild: ${b.t} bei ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.w)}×${Math.round(b.h)}`);
    const e = document.elementFromPoint(b.x + b.w / 2, b.y + b.h / 2);
    if (!(e && (e === B[i] || B[i].contains(e) || e.contains(B[i])))) aus.push(`verdeckt: ${b.t} von ${e ? (e.id || e.className || e.tagName) : '?'}`);
    for (let j = i + 1; j < k.length; j++) { const c = k[j], dx = Math.min(b.x + b.w, c.x + c.w) - Math.max(b.x, c.x), dy = Math.min(b.y + b.h, c.y + c.h) - Math.max(b.y, c.y); if (dx > 2 && dy > 2 && !B[i].contains(B[j]) && !B[j].contains(B[i])) aus.push(`überlappt: ${b.t} / ${c.t}`); }
  });
  // abgeschnittene Texte: ein Element mit verstecktem Überlauf, dessen Inhalt größer ist als es selbst
  for (const e of ov.querySelectorAll('*')) {
    const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    if (!r.width || !r.height || cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (!(e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))) continue;
    if ((cs.overflowX === 'hidden' && e.scrollWidth > e.clientWidth + 2) || (cs.overflowY === 'hidden' && e.scrollHeight > e.clientHeight + 2) || cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 2) aus.push(`Text abgeschnitten: ${(e.id || e.className || e.tagName).toString().slice(0, 30)} "${e.textContent.trim().slice(0, 25)}"`);
  }
  return aus;
}, sel);
async function starte(page, stand, zusatz = '') {
  await page.goto('/index.html' + zusatz);
  await page.evaluate(w => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, tastenGezeigt: true, welt: w })); }, stand);
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('#sc').waitFor();
}
module.exports = { KAT, S, R, imAbschnitt, MEL_CLIPS, klickSchutzVorbei, ort, titel, karte, ANFANG, neuesSpiel, ganzNeu, mitStand, stand, gespeichert, fehltDatei, aus, talk, spricht, notiz, sagt, ohneFehler, mitTon, tascheAuf, ansehenG, inTasche, nimm, legeZusammen, marktStand, imSpiel, bisAntworten, waehleAntwort, anfangsszeneDurchspielen, szenenOrt, text, leereStelle, blase, aufraeumen, ordneKarten, pultDaten, pultTippen, pult, pultWeiter, zeileText, aktEndeOrt, PRUEFUNG, ohneNummer, fehlerSammeln, vermiss, starte };
