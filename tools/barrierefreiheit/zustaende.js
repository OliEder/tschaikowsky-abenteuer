"use strict";
/* Die Zustände des Spiels, die die Prüfung der Barrierefreiheit ansteuert (axe, Messungen). Jeder Zustand hat einen Namen, einen Satz, was er ist, und eine Funktion,
   die eine frische Seite (page) in genau diesen Zustand bringt. Gebaut auf den Hilfen der Browser-Tests (tests/e2e/hilfen/); das Spiel selbst wird nicht verändert.
   Aufruf nur aus tools/barrierefreiheit/pruefe.js und messen.js. */
const path = require('node:path');
const WURZEL = path.join(__dirname, '..', '..');
const H = require(path.join(WURZEL, 'tests/e2e/hilfen/basis.js'));
const { ANFANG, stand, klickSchutzVorbei, bisAntworten, aufraeumen } = H;
const AKT2 = { ...ANFANG, zehn_uhr: true, akt1_ende: true, auftrag2: true };
const GEFUNDEN = {};
for (const i of ['floete', 'triangel', 'tamburin', 'kleinetrommel', 'becken']) GEFUNDEN['instrument:' + i] = true;
for (const m of ['marsch', 'walzer', 'zuckerfee']) { GEFUNDEN['gehoert:' + m] = true; GEFUNDEN['kennt:' + m] = true; }

/* Die Seite zur Startseite bringen (leerer Speicher, Ton aus) */
async function startseite(page, extra = {}) {
  await page.goto('/index.html');
  await page.evaluate(e => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, tastenGezeigt: true, ...e })); }, extra);
  await page.reload();
  await page.locator('#weltgo').waitFor();
}
/* In einen Raum mit gesetzten Flaggen und Dingen in der Tasche; Gespräch am Eingang wird weggeklickt */
async function imRaum(page, raum, flaggen = {}, { tasche = ['karte'], mute = true, extra = {}, stufe = {}, erledigt = {}, aufraeumenJa = true } = {}) {
  await page.goto('/index.html');
  const pos = await page.evaluate(r => Object.values(RAEUME[r].eingaenge)[0], raum);
  await page.evaluate(([w, m, e]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: m, tastenGezeigt: true, ...e, welt: w })); },
    [stand({ raum, pos, tasche, flaggen: { ...ANFANG, ...flaggen }, stufe, erledigt }), mute, extra]);
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('#sc').waitFor();
  await klickSchutzVorbei(page);
  if (aufraeumenJa) await aufraeumen(page);
  await klickSchutzVorbei(page);
}
/* Sucht einen Ort mit einem Rätsel der Art (zuordnen, karten, dirigieren) in Akt 1 und 2; gibt Raum, id, Rätsel und nötige Flaggen zurück */
const findeOrt = (page, art) => page.evaluate(a => {
  for (const [raum, r] of Object.entries(RAEUME)) for (const o of r.orte) if (!(o.akt >= 3) && !AKTE.slice(2).some(x => x.raeume.includes(raum)) && o.raetsel && o.raetsel[a]) return { raum, id: o.id, q: o.raetsel, bed: [...(o.braucht || []), ...((o.zeige && o.zeige.wenn) || [])] };
}, art);
const flaggenVon = bed => Object.fromEntries(bed.map(f => [f, true]));
async function raetselOrt(page, art, auf) {
  await page.goto('/index.html');
  const z = await findeOrt(page, art);
  if (!z) throw new Error('kein Ort für ' + art);
  await imRaum(page, z.raum, { ...AKT2, ...flaggenVon(z.bed) }, { mute: false });
  await H.ort(page, z.id).click();
  await page.locator(auf).first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(500);
}
async function notenspielIm(page, ins, { uebung = false } = {}) {
  await imRaum(page, 'markt', { zehn_uhr: true, ...GEFUNDEN }, { mute: false });
  const M = require(path.join(WURZEL, 'tests/e2e/hilfen/notenspiel.js'));
  if (uebung) await M.merkeUebung(page); else await page.evaluate(() => { localStorage.removeItem('nuss-werkstatt-takt'); });
  await page.evaluate(i => notenspielFenster({ mel: 'marsch', ins: i }), ins);
  await page.locator('.ov2.notenspiel').waitFor();
  await klickSchutzVorbei(page);
  return M;
}

const ZUSTAENDE = [
  { id: 'start', titel: 'Startseite', seite: async (page) => { await startseite(page); } },
  { id: 'start-neuigkeiten', titel: 'Startseite, „Was ist neu?“ geöffnet', seite: async (page) => {
    await startseite(page);
    await page.locator('button.vers').click();
    await page.waitForTimeout(400);
  } },
  { id: 'info', titel: 'Info (Hinweise der Startseite)', seite: async (page) => {
    await startseite(page);
    await page.locator('#nav [data-v="info"]').click();
    await page.waitForTimeout(400);
  } },
  { id: 'spielstand-schranke', titel: 'Info, „Spielstand mitnehmen“: Schranke „Nur für Erwachsene“ (drei Rechenaufgaben)', seite: async (page) => {
    await startseite(page);
    await page.locator('#nav [data-v="info"]').click();
    await page.locator('#spauf').click();
    await page.locator('#spform').waitFor();
  } },
  { id: 'ueben', titel: 'Üben (alte Reise, Übungsseite)', seite: async (page) => {
    await startseite(page);
    await page.locator('#nav [data-v="train"]').click();
    await page.waitForTimeout(400);
  } },
  { id: 'notenmappe', titel: 'Notenmappe (alte Reise)', seite: async (page) => {
    await startseite(page);
    await page.locator('#nav [data-v="sheets"]').click();
    await page.waitForTimeout(400);
  } },
  { id: 'spielerwahl', titel: 'Spielerwahl (neues Spiel)', seite: async (page) => {
    await startseite(page);
    await page.locator('#weltgo').click();
    await page.locator('[data-sp="maedchen"]').waitFor();
  } },
  { id: 'foyer-anfang', titel: 'Foyer, Anfangsszene (Sprechblase)', seite: async (page) => {
    await startseite(page);
    await page.locator('#weltgo').click();
    await page.locator('[data-sp="maedchen"]').click();
    await page.locator('#sc').waitFor();
    await page.locator('.play[data-mode="talk"]').waitFor({ timeout: 15000 });
    await page.waitForTimeout(600);
  } },
  { id: 'gespraech-antworten', titel: 'Laufendes Gespräch mit Antworten (Anfangsszene)', seite: async (page) => {
    await startseite(page);
    await page.locator('#weltgo').click();
    await page.locator('[data-sp="maedchen"]').click();
    await page.locator('#sc').waitFor();
    if (!(await bisAntworten(page))) throw new Error('keine Antworten');
    await page.waitForTimeout(500);
  } },
  { id: 'foyer', titel: 'Raum Foyer (frei)', seite: async (page) => { await imRaum(page, 'foyer', { pip_da: true }); } },
  { id: 'markt', titel: 'Raum Markt (frei)', seite: async (page) => { await imRaum(page, 'markt', { zehn_uhr: true }); } },
  { id: 'ballettsaal', titel: 'Raum Ballettsaal (frei)', seite: async (page) => { await imRaum(page, 'ballettsaal', AKT2); } },
  { id: 'markt-tippstellen', titel: 'Raum Markt mit „Tippstellen zeigen“', seite: async (page) => { await imRaum(page, 'markt', { zehn_uhr: true }, { extra: { tippstellen: true } }); } },
  { id: 'tasche', titel: 'Tasche geöffnet (drei Gegenstände)', seite: async (page) => {
    await imRaum(page, 'markt', { zehn_uhr: true }, { tasche: ['karte', 'blatt_a', 'triangel'] });
    await page.locator('#tasche').click();
    await page.locator('.ov2.tasche').waitFor();
    await page.waitForTimeout(500);
  } },
  { id: 'gegenstand', titel: 'Ansicht eines Gegenstands', seite: async (page) => {
    await imRaum(page, 'markt', { zehn_uhr: true }, { tasche: ['karte', 'blatt_a', 'triangel'] });
    await H.ansehenG(page, 'blatt_a');
  } },
  { id: 'notizbuch', titel: 'Notizbuch (erster Reiter)', seite: async (page) => {
    await imRaum(page, 'markt', { zehn_uhr: true, ...GEFUNDEN });
    await page.locator('#nbbtn').click();
    await page.locator('.ov2.notizbuch').waitFor();
    await page.waitForTimeout(600);
  } },
  { id: 'karte', titel: 'Karte (Stadtplan)', seite: async (page) => {
    await imRaum(page, 'markt', { zehn_uhr: true }, { tasche: ['karte'] });
    await page.locator('#inv .slot.plan').click();
    await page.locator('.ov2.karte').waitFor();
    await page.waitForTimeout(500);
  } },
  { id: 'raetsel-zuordnen', titel: 'Rätsel Zuordnen', seite: async (page) => raetselOrt(page, 'zuordnen', '.ov2.zuordnen') },
  { id: 'raetsel-ordnen', titel: 'Rätsel Ordnen (Klangstäbe oder Bilder)', seite: async (page) => raetselOrt(page, 'karten', '.ov2.reihe') },
  { id: 'raetsel-dirigent', titel: 'Rätsel Dirigieren (Regler)', seite: async (page) => raetselOrt(page, 'dirigieren', '.ov2.dirigieren') },
  { id: 'raetsel-puzzle', titel: 'Notenblatt-Puzzle (Tisch)', seite: async (page) => {
    await page.goto('/index.html');
    const k = await page.evaluate(() => KOMBI.find(x => x.id === 'b2'));
    await page.evaluate(([w]) => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, tastenGezeigt: true, welt: w })); }, [stand({ tasche: ['karte', ...k.stuecke.map(s => s.gegenstand)], flaggen: { ...ANFANG } })]);
    await page.reload();
    await page.locator('#weltgo').click();
    await page.locator('#sc').waitFor();
    await klickSchutzVorbei(page);
    await H.ansehenG(page, k.stuecke[0].gegenstand);
    await page.locator('.ov2.ansicht [data-a="legen"]').click();
    await page.locator('.ov2.legen').waitFor();
    await page.waitForTimeout(1500);
  } },
  { id: 'raetsel-harfe', titel: 'Harfe stimmen (Instrumentenbauer)', seite: async (page) => {
    await imRaum(page, 'instrumentenbauer', { blatt5_benannt: true });
    await page.evaluate(() => { W.busy = true; reihenfolge('saiten'); });
    await page.locator('.ov2.harfe').waitFor();
    await page.locator('.ov2.harfe #harfe g.saite').first().waitFor();
    await page.waitForTimeout(800);
  } },
  { id: 'notenspiel-start', titel: 'Notenspiel Tamburin: Startbild (Fragen, „Los geht’s“)', seite: async (page) => {
    await notenspielIm(page, 'tamburin');
    await page.waitForTimeout(600);
  } },
  { id: 'notenspiel-angebot', titel: 'Notenspiel Flöte: Angebot (Kennenlernen)', seite: async (page) => {
    await notenspielIm(page, 'floete');
    await page.locator('.ov2.notenspiel .nsblatt [data-a="los"]').click();
    await page.waitForTimeout(800);
  } },
  { id: 'notenspiel-einstimmen', titel: 'Notenspiel Tamburin: Einstimmen', seite: async (page) => {
    await notenspielIm(page, 'tamburin');
    await page.locator('.ov2.notenspiel .nsblatt [data-a="los"]').click();
    await page.waitForTimeout(600);
    const g = page.locator('.ov2.notenspiel [data-aktion="gleich"]');
    if (await g.count()) await g.click();
    await page.waitForFunction(() => window.__takt && window.__takt.uebung && window.__takt.uebung.art === 'einstimmen', null, { timeout: 15000 });
    await page.waitForTimeout(800);
  } },
  { id: 'notenspiel-runde', titel: 'Notenspiel Triangel: Runde läuft', seite: async (page) => {
    const M = await notenspielIm(page, 'triangel', { uebung: true });
    await page.locator('.ov2.notenspiel .nsblatt [data-a="los"]').click();
    await klickSchutzVorbei(page);
    await M.ueberUebung(page);
    await page.waitForTimeout(1500);
  } },
  { id: 'notenspiel-ergebnis', titel: 'Notenspiel Triangel: Ergebnis', seite: async (page) => {
    const M = await notenspielIm(page, 'triangel', { uebung: true });
    await page.locator('.ov2.notenspiel .nsblatt [data-a="los"]').click();
    await klickSchutzVorbei(page);
    await M.ueberUebung(page);
    await M.spieleRunde(page, { art: 'tastatur' });
    await page.waitForTimeout(1500);
    await page.locator('.ov2.notenspiel .nsblatt [data-a="nochmal"], .ov2.notenspiel .nsblatt [data-a="zu"]').first().waitFor({ timeout: 15000 });
  } },
  { id: 'notenspiel-kurbeln', titel: 'Kurbeln im Takt (Drehorgel): Angebot', seite: async (page) => {
    await notenspielIm(page, 'drehorgel');
    await page.waitForTimeout(800);
  } },
  { id: 'plakat', titel: 'Plakat-Rätsel (Plakatwand)', seite: async (page) => {
    await imRaum(page, 'plakatwand', { zehn_uhr: true, akt1_ende: true, blatt2_suche: true });
    await page.locator('#sc [data-id="plakat"]').click();
    await page.waitForTimeout(2500);
  } },
  { id: 'aktende', titel: 'Ende von Akt 1 (Fenster)', seite: async (page) => {
    await imRaum(page, 'markt', { zehn_uhr: true });
    await page.evaluate(() => { W.busy = true; aktEnde(1, () => { window.__weiter = true; }); });
    await page.locator('.ov2').first().waitFor();
    await page.waitForTimeout(1200);
  } },
  { id: 'ende-tafel', titel: 'Ende des Spiels: Tafel „Ende“', seite: async (page) => {
    await imRaum(page, 'markt', { zehn_uhr: true });
    await page.evaluate(() => { W.busy = true; aktEnde(4, () => { window.__weiter = true; }); });
    await page.locator('.ov2.spielende').waitFor();
    await page.waitForTimeout(1500);
  } },
  { id: 'abspann', titel: 'Abspann', seite: async (page) => {
    await imRaum(page, 'markt', { zehn_uhr: true });
    await page.evaluate(() => { W.busy = true; aktEnde(4, () => { window.__weiter = true; }); });
    await page.locator('.ov2.spielende .et').waitFor();
    await page.waitForTimeout(1200);
    await page.keyboard.press('x');
    await page.locator('.ov2.spielende .ab').waitFor();
    await page.waitForTimeout(1500);
  } },
  { id: 'reise-kapitel', titel: 'Alte Reise: Prolog', seite: async (page) => {
    await startseite(page);
    await page.locator('.chap:not([disabled])').first().click();
    await page.waitForTimeout(1500);
  } },
  { id: 'rechtliches', titel: 'rechtliches.html', seite: async (page) => { await page.goto('/rechtliches.html'); } },
  { id: 'werkstatt-leistung', titel: 'werkstatt/leistung/index.html', seite: async (page) => { await page.goto('/werkstatt/leistung/index.html'); await page.waitForTimeout(800); } },
];
module.exports = { ZUSTAENDE, startseite, imRaum, findeOrt, raetselOrt, notenspielIm, AKT2, GEFUNDEN, WURZEL };
