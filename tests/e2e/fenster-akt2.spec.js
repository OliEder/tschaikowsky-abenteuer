/* Fenster von Akt 2 in allen Größen */
const { test, expect } = require('@playwright/test');
const { RAEUME, starte } = require('./hilfen/akt2');
const { ort } = require('./hilfen/basis');
/* ---------- Fenster von Akt 2 in allen Größen (A24e) ----------
   Jedes Fenster und jede Frage von Akt 2 am Rechner (1000×560), am Telefon quer (750×342, 568×320) und hoch (390×664): Alle Bedienelemente liegen ganz im
   Bild (kein Scrollen nötig), sind mindestens 44 Pixel groß, überlappen sich nicht und sind nicht von etwas anderem verdeckt. Die Stände sind gesetzt
   (Flaggen aus den Daten der Räume), nicht erspielt: Das Durchspiel oben prüft den Weg, dieser Abschnitt die Maße. */
const GROESSEN = [[1000, 560], [750, 342], [568, 320], [390, 664]];
const ANFANG = { kennt_tsch: true, hat_karte: true, pip_da: true, nb_da: true, blatt_geklaut: true, kennt_ballett: true, zehn_uhr: true };
const inRaum = (raum, flaggen = {}, extra = {}) => ({ spieler: 'maedchen', raum, pos: Object.values(RAEUME[raum].eingaenge)[0], tasche: ['karte'], flaggen: { ...ANFANG, ...flaggen }, erledigt: {}, blaetter: [], stufe: {}, ...extra });
/* Flaggen, mit denen ein Ort sichtbar und offen ist (zeige.wenn, braucht), dazu das Vorwissen von Akt 2 */
const AKT2 = { akt1_ende: true, auftrag2: true, blatt1_benannt: true, blatt2_benannt: true, ...Object.fromEntries(['marsch', 'walzer', 'zuckerfee', 'ouverture'].flatMap(m => [['kennt:' + m, true], ['gehoert:' + m, true]])) };
const offenFuer = (raum, id) => { const o = RAEUME[raum].orte.find(x => x.id === id); return { ...AKT2, ...Object.fromEntries([...((o.zeige || {}).wenn || []), ...(o.braucht || [])].map(f => [f, true])) }; };
/* Vermisst die Bedienelemente in sel: was zu klein ist, aus dem Bild ragt, sich überlappt oder verdeckt ist */
const vermiss = (page, sel) => page.evaluate(sel => {
  const ov = [...document.querySelectorAll(sel)].pop();
  const B = [...ov.querySelectorAll('button, input, select, [role="button"], [tabindex="0"]')].filter(b => b.getBoundingClientRect().width > 0 && !b.closest('[data-ohne-mass]'));   // die gerissenen Teile des Puzzles sind keine Knöpfe: ihre Größe und Lage prüft raetsel/notenblatt.spec.js
  const k = B.map(b => { const r = b.getBoundingClientRect(); return { t: (b.getAttribute('aria-label') || b.textContent || b.id || b.tagName).trim().slice(0, 30), x: r.x, y: r.y, w: r.width, h: r.height }; });
  const aus = [];
  k.forEach((b, i) => {
    if (b.w < 43.5 || b.h < 43.5) aus.push(`zu klein: ${b.t} ${Math.round(b.w)}×${Math.round(b.h)}`);
    if (b.x < -1 || b.y < -1 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) return aus.push(`nicht im Bild: ${b.t} bei ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.w)}×${Math.round(b.h)}`);
    const e = document.elementFromPoint(b.x + b.w / 2, b.y + b.h / 2);
    if (!(e && (e === B[i] || B[i].contains(e) || e.contains(B[i])))) aus.push(`verdeckt: ${b.t} von ${e ? (e.id || e.className || e.tagName) : '?'}`);
    for (let j = i + 1; j < k.length; j++) { const c = k[j], dx = Math.min(b.x + b.w, c.x + c.w) - Math.max(b.x, c.x), dy = Math.min(b.y + b.h, c.y + c.h) - Math.max(b.y, c.y); if (dx > 2 && dy > 2 && !B[i].contains(B[j]) && !B[j].contains(B[i])) aus.push(`überlappt: ${b.t} / ${c.t}`); }
  });
  return aus;
}, sel);
async function pultBisFrage(page) {
  const bis = async () => { for (let i = 0; i < 60; i++) { if (await page.locator('#pnx').count()) await page.locator('#pnx').click({ timeout: 2000 }).catch(() => {}); else if (await page.locator('#pknoepfe [data-p]').count()) return; await page.waitForTimeout(40); } };
  await bis(); await page.locator('[data-p="summen"]').click(); await page.locator('[data-p="weiter"]').click();
  await bis(); await page.locator('#pknoepfe [data-p]').first().click(); await bis();
}
const stadtplanAuf = async page => { await page.keyboard.press('m'); await page.locator('.ov2.karte').waitFor(); };
const FENSTER = [
  ['Stadtplan mit den Stationen von Akt 2', '.ov2.karte', () => inRaum('theater_aussen', AKT2), stadtplanAuf],
  ['Stadtplan nach Akt 2 (gesperrte Stationen von Akt 3)', '.ov2.karte', () => inRaum('theater_aussen', { ...AKT2, akt2_ende: true }), stadtplanAuf],
  ['Dirigentenpult', '.ov2.dirigieren', () => inRaum('orchestergraben', offenFuer('orchestergraben', 'pult')), 'pult'],
  ['Klangstäbe ordnen', '.ov2.reihe', () => inRaum('suesswaren', offenFuer('suesswaren', 'ladentisch')), 'ladentisch'],
  ['Kulissen ordnen', '.ov2.reihe', () => inRaum('buehnenbau', offenFuer('buehnenbau', 'modell_ordnen')), 'modell_ordnen'],
  ['Stimmung zuordnen', '.ov2.zuordnen', () => inRaum('buehnenbau', offenFuer('buehnenbau', 'stimmung')), 'stimmung'],
  ['Hörfrage bei der Probe mit Bühnenbild', '#p', () => inRaum('zuschauerraum', { ...offenFuer('zuschauerraum', 'probe2'), 'gehoert:rohrfloeten': true }), 'probe2'],
  ['Frage an der Marzipanschachtel', '#p', () => inRaum('suesswaren', offenFuer('suesswaren', 'schachtel')), 'schachtel'],
  ['Notenpult mit vier Blättern: die Frage mit allen Namen', '#p', () => inRaum('arbeitszimmer', { ...offenFuer('arbeitszimmer', 'notenpult4'), 'kennt:rohrfloeten': true, 'gehoert:rohrfloeten': true }, { tasche: ['karte', 'notenblatt4'], hand: 'notenblatt4', blaetter: ['b1', 'b2', 'b3'] }), 'notenpult4', pultBisFrage],
  ['Tasche mit fünf Gegenständen', '.ov2.tasche', () => inRaum('buehnenbau_aussen', AKT2, { tasche: ['karte', 'requisiten', 'blatt3_a', 'blatt3_b', 'blatt4_c'] }), async page => { await page.locator('#tasche').click(); }],
  ['Blatt aus drei Stücken zusammensetzen', '.ov2.legen', () => inRaum('buehnenbau', AKT2, { tasche: ['karte', 'blatt3_a', 'blatt3_b', 'blatt3_c'] }), async page => { await page.locator('#tasche').click(); await page.locator('.ov2.tasche .ding[data-g="blatt3_a"]').click(); await page.locator('.ov2.ansicht [data-a="legen"]').click(); }],
  ['Ende von Akt 2', '.ov2.aktende', () => inRaum('arbeitszimmer', { ...AKT2, blatt3_benannt: true, blatt4_benannt: true, 'instrument:glockenspiel': true, 'instrument:kontrabass': true }, { blaetter: ['b1', 'b2', 'b3', 'b4'] }), async page => { await page.evaluate(() => aktEnde(2, () => {})); }],
];

test.describe('Akt 2: Fenster in allen Größen (A24e)', () => {
  for (const [name, sel, stand, ...schritte] of FENSTER) test(`${name}: alle Bedienelemente im Bild, groß genug, nichts überlappt (Rechner, Telefon quer und hoch)`, async ({ page }) => {
    await starte(page, stand());
    await page.evaluate(() => document.body.classList.add('anyway')); // „Trotzdem spielen“ im Hochformat schon gewählt
    for (let i = 0; i < 200 && (await page.evaluate(() => W.busy)); i++) { if (await page.locator('#gend').count()) await page.locator('#gend').click(); else if (await page.locator('.antw .opt').count()) await page.locator('.antw .opt').first().click(); else if (await page.locator('#nx').count()) await page.locator('#nx').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(40); }
    await page.evaluate(() => { letzterKlick = null; });
    for (const s of schritte) { if (typeof s === 'string') await ort(page, s).click(); else await s(page); }
    await page.locator(sel).first().waitFor();
    for (const [b, h] of GROESSEN) {
      await page.setViewportSize({ width: b, height: h });
      await page.waitForTimeout(250);
      await expect.poll(() => page.evaluate(sel => [...document.querySelectorAll(sel + ' img')].every(i => i.complete), sel)).toBe(true);
      expect(await vermiss(page, sel), `${name} bei ${b}×${h}`).toEqual([]);
    }
  });
});
