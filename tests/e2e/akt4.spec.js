/* Akt 4 im Browser: Durchspiel vom Ende von Akt 3 bis zum Spielende, aus den Daten, nach dem Muster von akt3.spec.js.
   Akt 4 ist in den Daten noch gesperrt (AKTE[3].freigegeben:false) und läuft nur mit ?akt=4 an der Adresse (lokal, nie auf github.io).
   Der Stand am Anfang ist ein echter Stand: einer der Zustände, die der Suchlauf von Akt 3 am Ende erreicht (akt3_ende). Der Test liest Räume, Orte, Rätsel und
   Wege aus den Daten; er kennt keinen Wortlaut. Bleibt etwas stehen, bricht er mit Raum, Ort und dem Bild auf dem Schirm ab. */
const { test, expect } = require('@playwright/test');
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
const PRUEFUNG = require('../../pruefung.js');
const { RAEUME, KOMBI, KARTE, START, ZIEL, AKTE } = require('../../raeume.js');

const REIHE = ['orchestergraben', 'ballettsaal', 'probebuehne', 'kulissenlager', 'loge'];
const AKT4_RAEUME = ['probebuehne', 'kulissenlager', 'loge'];
/* Orte, deren Anker im Bild von einer Figur verdeckt ist: der Test löst sie dann mit der Tastatur aus und meldet jeden anderen verdeckten Ort als Fehler. */
const BEKANNT_VERDECKT = ['ballettsaal.warja_ueben']; // Wunsch an kern: der Anker liegt unter der Figur kolja_bank (Karte: docs/arbeit/ansicht.md)

let startCache = null;
/* Ein echter Stand am Ende von Akt 3: der Suchlauf von Akt 3 (vom Ende von Akt 2 aus), Zustand mit akt3_ende; unter den passenden der mit dem meisten Vorwissen
   (fest gewählt, nicht zufällig). */
function standNachAkt3() {
  if (startCache) return startCache;
  const l2 = PRUEFUNG.loesbar(RAEUME, KOMBI, START, ZIEL, { karte: KARTE, max: 50000, alle: true, halt: z => !!z.flaggen.akt2_ende });
  const z2 = l2.alle.filter(z => z.flaggen.akt2_ende && z.raum === 'arbeitszimmer' && !z.flaggen.auftrag3).sort((a, b) => Object.keys(b.flaggen).length - Object.keys(a.flaggen).length || JSON.stringify(a).localeCompare(JSON.stringify(b)))[0];
  const lauf = PRUEFUNG.loesbar(RAEUME, KOMBI, z2, z => !!z.flaggen.akt3_ende, { karte: KARTE, max: 50000, alle: true, halt: z => !!z.flaggen.akt3_ende });
  const da = lauf.alle.filter(z => z.flaggen.akt3_ende && !z.flaggen.auftrag4);
  if (!da.length) throw new Error('der Suchlauf kennt keinen Stand am Ende von Akt 3');
  da.sort((a, b) => Object.keys(b.flaggen).length - Object.keys(a.flaggen).length || JSON.stringify(a).localeCompare(JSON.stringify(b)));
  startCache = { ...da[0], spieler: 'maedchen' };
  return startCache;
}

const IST_PROG = id => /^prog\d+$/.test(id);
const ort = (page, id) => page.locator(`#sc [data-id="${id}"]`);
const titel = page => page.locator('.hud b');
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

async function starte(page, stand, zusatz = '') {
  await page.goto('/index.html' + zusatz);
  await page.evaluate(w => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true, tastenGezeigt: true, welt: w })); }, stand);
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('#sc').waitFor();
}

/* Der Spieler: bedient das Spiel mit Maus ('maus'), Finger ('tipp') oder nur mit der Tastatur ('tastatur'). */
function spieler(page, art) {
  const S = { log: [], verdeckt: [], befunde: [], gewaehlt: new Set(), versuche: new Map(), D: null };
  const tastatur = art === 'tastatur';
  const zustand = () => page.evaluate(() => ({ raum: W.z.raum, tasche: W.z.tasche.slice(), erledigt: { ...W.z.erledigt }, busy: W.busy, hand: W.z.hand }));
  const abdruck = () => page.evaluate(() => JSON.stringify([W.z.flaggen, W.z.tasche, W.z.erledigt, W.z.blaetter, W.z.gesehen || {}, W.z.hand || null]));
  /* Was gerade auf dem Schirm steht (für Entscheidungen und für die Abbruchmeldung) */
  const schirm = () => page.evaluate(() => {
    const t = s => { const e = document.querySelector(s); return e ? e.textContent.trim().slice(0, 120) : null; };
    const g = W.gespraech;
    return { raum: W.z.raum, fenster: [...document.querySelectorAll('.ov2')].map(o => o.className.replace('ov2 ', '')), sagt: t('#p .say'), weiter: !!document.querySelector('#nx'), antworten: [...document.querySelectorAll('.antw .opt')].map(b => b.textContent),
      raetsel: !!document.querySelector('.world.raetsel'), pult: !!document.querySelector('#p .pult'), busy: W.busy, gespraech: g ? (typeof g.ort === 'string' ? g.ort : g.ort.id) + ':' + g.knoten : null,
      fokus: (a => a ? (a.id || a.getAttribute('data-id') || a.getAttribute('aria-label') || a.tagName) : null)(document.activeElement) };
  });
  const abbruch = async was => { await page.screenshot({ path: `test-results/abbruch-${art}.png` }).catch(() => {}); throw new Error(`${was} | Bedienung ${art} | Schirm ${JSON.stringify(await schirm())} | Verlauf ${S.log.slice(-12).join(' ')}`); };

  /* Maße: jedes neue Fenster (und jede neue Frage im Bild) einmal je Größe vermessen: Bedienelemente im Bild, groß genug, nichts überlappt oder verdeckt,
     Texte nicht abgeschnitten */
  const gemessen = new Set();
  async function masse(s) {
    const sel = s.fenster.length ? '.ov2' : (s.antworten.length || s.raetsel) ? '#p' : null;
    if (!sel) return;
    const art = s.fenster.length ? s.fenster.join(',') : (s.raetsel ? 'raetsel' : 'gespraech'), k = art + '@' + s.raum + ':' + (s.antworten.length || 0);
    if (gemessen.has(k)) return; gemessen.add(k);
    await page.waitForTimeout(120);
    const aus = await vermiss(page, sel);
    for (const a of aus) S.befunde.push(`Maß ${art} (${s.raum}, ${page.viewportSize().width}×${page.viewportSize().height}): ${a}`);
  }

  /* Tastatur: mit Tab zu einem Bedienelement (wie ein Kind ohne Maus); Fehler, wenn Tab es nicht erreicht */
  async function tabZu(loc, was) {
    for (let i = 0; i < 90; i++) {
      if (await loc.evaluate(e => e === document.activeElement).catch(() => false)) return;
      await page.keyboard.press('Tab');
    }
    await abbruch('Tab erreicht nicht: ' + was);
  }
  /* einen Knopf drücken: Klick, Fingertipp oder Tab und Eingabe */
  async function druecke(loc, was) {
    if (tastatur) { await tabZu(loc, was); return page.keyboard.press('Enter'); }
    try { if (art === 'tipp') await loc.tap({ timeout: 4000 }); else await loc.click({ timeout: 4000 }); }
    catch (e) { await abbruch('nicht zu treffen: ' + was + ' (' + e.message.split('\n')[0] + ')'); }
  }
  /* Liegt über dem Anker eines Orts etwas anderes (eine Figur davor)? */
  const ankerFrei = id => page.evaluate(id => {
    const g = document.querySelector(`#sc [data-id="${id}"]`); if (!g) return 'Ort fehlt';
    const r = g.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !!e && g.contains(e) ? null : (e ? (e.id || (e.parentNode && (e.parentNode.id || e.parentNode.getAttribute('data-id'))) || e.tagName) : 'nichts') + ' bei ' + Math.round(r.x + r.width / 2) + ',' + Math.round(r.y + r.height / 2);
  }, id);
  /* Die Stücke der Loge stehen auf dem Programmzettel: öffnen (Knopf oder Tab und Eingabe), zur Seite mit dem Stück blättern, „Anhören“ */
  async function ueberZettel(id) {
    const z = await zustand(), k = z.raum + '.' + id;
    if (tastatur) { await tabZu(page.locator('#zettelbtn'), 'Programmzettel'); await page.keyboard.press('Enter'); }
    else await druecke(page.locator('#zettelbtn'), 'Programmzettel');
    await page.locator('.ov2.zettelseite').waitFor({ timeout: 4000 }).catch(() => abbruch('der Programmzettel öffnet sich nicht'));
    for (let i = 0; i < 6 && !(await page.locator(`.ov2.zettelseite [data-hoer="${id}"]`).count()); i++) await druecke(page.locator('.ov2.zettelseite #zvor'), 'Seite weiter');
    await druecke(page.locator(`.ov2.zettelseite [data-hoer="${id}"]`), 'Anhören ' + k);
    await expect(page.locator('.ov2.zettelseite')).toHaveCount(0);
  }
  async function tippeOrt(id) {
    if (IST_PROG(id)) return ueberZettel(id);
    const z = await zustand(), k = z.raum + '.' + id;
    if (tastatur) { await tabZu(ort(page, id), 'Ort ' + k); return page.keyboard.press('Enter'); }
    const von = await ankerFrei(id);
    if (von) { // verdeckt: ein Kind träfe die Figur davor
      if (!S.verdeckt.some(x => x.startsWith(k))) S.verdeckt.push(k + ' (verdeckt von ' + von + ')');
      await ort(page, id).focus(); return page.keyboard.press('Enter');
    }
    await page.evaluate(() => { letzterKlick = null; }); // Doppelklick-Schutz: wie nach einer echten Pause
    await druecke(ort(page, id), 'Ort ' + k);
  }
  /* Sprechblase weiter: Knopf, oder Eingabe. Schaltet die Eingabe nicht weiter (Fokus auf einem fremden Knopf), ist das ein Befund. */
  async function weiter() {
    if (!tastatur) return page.locator('#nx').click({ timeout: 2000 }).catch(() => {});
    const vorher = await page.evaluate(() => { const e = document.querySelector('#p .say'); return e ? e.textContent : null; });
    await page.keyboard.press('Enter');
    for (let i = 0; i < 12; i++) { await page.waitForTimeout(25); if ((await page.evaluate(() => { const e = document.querySelector('#p .say'); return e ? e.textContent : null; })) !== vorher) return; }
    const s = await schirm();
    if (!s.weiter) return;
    S.befunde.push(`Eingabe schaltet die Sprechblase nicht weiter (Fokus: ${s.fokus}, Raum ${s.raum})`);
    await tabZu(page.locator('#nx'), 'Weiter'); await page.keyboard.press('Enter');
  }

  async function pultWeiter() {
    for (let i = 0; i < 80; i++) {
      if (!(await page.locator('#p .pult').count())) return;
      const nx = page.locator('#pnx');
      if (await nx.count()) { if (tastatur) await page.keyboard.press('Enter'); else await nx.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(40); continue; }
      if (await page.locator('#pknoepfe [data-p]').count()) return;
      await page.waitForTimeout(40);
    }
    await abbruch('das Notenpult zeigt keine Knöpfe');
  }
  /* Am Notenpult: summen, vorspielen lassen, dann den Namen nennen, wenn das Kind ihn kennt; sonst „Ich weiß es noch nicht“ */
  async function amPult(id) {
    const q = S.D.R[(await zustand()).raum].orte.find(x => x.id === id).raetsel, p = n => page.locator(`#pknoepfe [data-p="${n}"]`);
    await pultWeiter();
    await druecke(p('summen'), 'Summen'); await druecke(p('weiter'), 'Weiter: vorspielen'); await pultWeiter();
    await druecke(page.locator('#pknoepfe [data-p]').first(), 'Weiter zur Frage'); await pultWeiter();
    const ids = await page.locator('#pknoepfe [data-p]').evaluateAll(l => l.map(b => b.dataset.p));
    const wahl = ids.includes(q.benennen) ? q.benennen : 'spaeter';
    await druecke(p(wahl), 'Antwort am Pult: ' + wahl); await pultWeiter();
    S.log.push('pult:' + id + ':' + (wahl === 'spaeter' ? 'spaeter' : 'richtig'));
    for (let i = 0; i < 50 && (await page.locator('#p .pult').count()); i++) await page.waitForTimeout(40);
  }
  /* Karten (Bilder, Klangstäbe) in die Reihenfolge der Daten: Finger und Maus tippen zwei Karten an (sie tauschen), die Tastatur schiebt mit den Pfeilen */
  async function ordneKarten(o) {
    const soll = o.raetsel.karten.map(k => k.text), karte = i => page.locator(`.ov2.reihe .karte[data-i="${i}"]`);
    for (let i = 0; i < soll.length; i++) for (let n = 0; n < soll.length; n++) {
      const da = await page.locator('.ov2.reihe .karte').evaluateAll(l => l.map(b => b.getAttribute('aria-label')));
      const j = da.findIndex(t => t.endsWith(': ' + soll[i]));
      if (j < 0) await abbruch('Karte fehlt: ' + soll[i]);
      if (j <= i) break;
      if (tastatur) { await tabZu(karte(j), 'Karte ' + (j + 1)); await page.keyboard.press('ArrowLeft'); }
      else { await druecke(karte(j), 'Karte ' + (j + 1)); await druecke(karte(i), 'Platz ' + (i + 1)); }
    }
    await druecke(page.locator('.ov2.reihe #rpruef'), 'So ist es richtig?');
    await expect(page.locator('.ov2.reihe')).toHaveCount(0);
    S.log.push('geordnet:' + o.id);
  }
  /* Dirigentenpult: je Durchgang die Regler auf das Ziel der Daten (Maus und Finger tippen auf die Stelle der Schiene, die Tastatur nimmt die Pfeile) */
  async function dirigiere() {
    for (let n = 0; n < 8 && (await page.locator('.ov2.dirigieren').count()); n++) {
      const d = await page.evaluate(() => { const o = RAEUME[W.z.raum].orte.find(o => o.raetsel && o.raetsel.dirigieren && WELT.sichtbar(W.z, o)); const x = WELT.dirigieren(W.z, RAEUME, o.id, KATALOG); return o.raetsel.durchgaenge[x.durchgang].ziel; });
      for (const was of ['tempo', 'laut']) {
        const r = page.locator('#dr-' + was), ziel = d[was][0];
        if (tastatur) await tabZu(r, 'Regler ' + was);
        else {
          const k = await r.boundingBox(), max = +(await r.getAttribute('max')), rand = 9; // der Griff ist etwa 18 Pixel breit
          const x = rand + (k.width - 2 * rand) * ziel / max, punkt = { position: { x, y: k.height / 2 } };
          if (art === 'tipp') await r.tap(punkt); else await r.click(punkt);
          if (+(await r.inputValue()) !== ziel) await r.focus();
        }
        for (let i = 0; i < 8 && +(await r.inputValue()) !== ziel; i++) await page.keyboard.press(+(await r.inputValue()) < ziel ? 'ArrowRight' : 'ArrowLeft');
      }
      await druecke(page.locator('#dpruef'), 'So dirigiere ich!');
      await page.waitForTimeout(200);
    }
    await expect(page.locator('.ov2.dirigieren')).toHaveCount(0);
    S.log.push('dirigiert');
  }
  /* Zuordnen: je Paar die passende Antwort der Daten wählen, dann „Passt das so?“ */
  async function ordneZu(ortId) {
    const paare = await page.evaluate(id => { const o = RAEUME[W.z.raum].orte.find(o => o.id === id && o.raetsel && o.raetsel.zuordnen); return o.raetsel.paare.map(p => [p.id, p.passt]); }, ortId);
    for (const [id, passt] of paare) { const s = page.locator('#zw-' + id); if (tastatur) await tabZu(s, 'Auswahl ' + id); await s.selectOption(passt); }
    await druecke(page.locator('#zpruef'), 'Passt das so?');
    await expect(page.locator('.ov2.zuordnen')).toHaveCount(0);
    S.log.push('zugeordnet');
  }
  async function tascheAuf() {
    if (tastatur) await page.keyboard.press('t'); else await druecke(page.locator('#tasche'), 'Tasche');
    await page.locator('.ov2.tasche').waitFor({ timeout: 4000 }).catch(() => abbruch('die Tasche öffnet sich nicht'));
  }
  async function ansehen(g) { await tascheAuf(); await druecke(page.locator(`.ov2.tasche .ding[data-g="${g}"]`), 'Gegenstand ' + g); await page.locator('.ov2.ansicht').waitFor(); }
  async function nimm(g) {
    if (await page.evaluate(g => W.z.hand === g, g)) return;
    await ansehen(g);
    await druecke(page.locator('.ov2.ansicht [data-a="nehmen"]'), 'In die Hand nehmen');
    await expect.poll(() => page.evaluate(() => W.z.hand)).toBe(g);
    S.log.push('hand:' + g);
  }
  /* Ein Blatt zusammensetzen: ein Stück ansehen, „Zusammensetzen“, dann die Stücke in die Lage der Lösung (WELT.loesung) bringen */
  async function legeZusammen(blatt) {
    const g = await page.evaluate(id => KOMBI.find(k => k.id === id).stuecke.map(s => s.gegenstand).find(x => W.z.tasche.includes(x)), blatt);
    await ansehen(g);
    await druecke(page.locator('.ov2.ansicht [data-a="legen"]'), 'Zusammensetzen');
    await page.locator('.ov2.legen').waitFor();
    const ziel = await page.evaluate(id => WELT.loesung(KOMBI, id), blatt), stueck = i => page.locator(`.ov2.legen .stueck[data-i="${i}"]`), offen = () => page.locator('.ov2.legen #tisch:not(.gefuegt)').count();
    for (let i = 0; i < ziel.length && (await offen()); i++) for (let n = 0; n < ziel.length; n++) {
      const da = await page.locator('.ov2.legen .stueck').evaluateAll(l => l.map(b => b.getAttribute('aria-label')));
      const name = await page.evaluate(g => GEGENSTAENDE[g].name, ziel[i].gegenstand);
      const j = da.findIndex(t => t.startsWith(name + ','));
      if (j <= i) break;
      if (tastatur) { await tabZu(stueck(j), 'Stück ' + (j + 1)); await page.keyboard.press('ArrowLeft'); }
      else { await druecke(stueck(j), 'Stück ' + (j + 1)); await druecke(stueck(i), 'Platz ' + (i + 1)); }
    }
    for (let i = 0; i < ziel.length && (await offen()); i++) {
      if ((await stueck(i).getAttribute('data-dreh')) === '0') continue;
      if (tastatur) { await tabZu(stueck(i), 'Stück ' + (i + 1)); await page.keyboard.press('r'); }
      else { await page.evaluate(() => { letzterKlick = null; }); await druecke(page.locator(`.ov2.legen .dreh[data-d="${i}"]`), 'Drehen ' + (i + 1)); }
    }
    await expect(page.locator('.ov2.legen'), 'das Blatt fügt sich zusammen').toHaveCount(0, { timeout: 5000 });
    S.log.push('zusammengesetzt:' + blatt);
  }
  async function kombiniere() {
    for (const k of S.D.K) {
      if (!k.stuecke) continue;
      const z = await zustand();
      if (!k.stuecke.every(s => z.tasche.includes(s.gegenstand))) continue;
      await legeZusammen(k.id);
      await spieleAus({ id: 'zusammensetzen:' + k.id });
      expect((await zustand()).tasche, 'Blatt ' + k.id).toContain(k.ergibt);
    }
  }

  /* Spielt zu Ende, was auf einen Tipp folgt: Sprechblasen, Gespräche (jede Antwort einmal, dann der Abschied), Rätsel und Fenster mit der Lösung der Daten.
     Steht der Schirm zu lange still, bricht es mit dem Bild auf dem Schirm ab. */
  async function spieleAus(o) {
    let letztes = '', still = 0;
    for (let i = 0; i < 900; i++) {
      const s = await schirm(), sig = JSON.stringify([s.fenster, s.sagt, s.antworten, s.pult, s.raetsel, s.busy]);
      if (sig === letztes) still++; else { still = 0; letztes = sig; }
      if (still > 150) await abbruch('das Spiel steht still nach ' + o.id);
      const hat = n => s.fenster.some(c => c.split(' ').includes(n));
      await masse(s);
      if (s.pult) { await amPult(o.id); continue; }
      if (hat('reihe')) { await ordneKarten(o); continue; }
      if (hat('spielwahl')) { await druecke(page.locator('.ov2.spielwahl [data-a="nein"]'), 'Nein, danke'); continue; } // freiwillig: selbst Klavier spielen
      if (hat('spielen')) { await druecke(page.locator('.ov2.spielen [data-a="zu"]'), 'Schließen'); continue; }
      if (hat('spielende')) { // Spielende: Tafel „Ende“, ein Tastendruck, Abspann, Überspringen
        if (await page.locator('.et').count()) { S.log.push('tafel'); await page.waitForTimeout(1200); await page.keyboard.press('Space'); await expect(page.locator('.ov2.spielende .ab')).toHaveCount(1); }
        else { S.log.push('abspann'); await page.waitForTimeout(700); await druecke(page.locator('#abskip'), 'Überspringen'); await expect(page.locator('.ov2.spielende')).toHaveCount(0); }
        continue;
      }
      if (hat('aktende') && hat('schluss')) { S.log.push('aktende:4'); await druecke(page.locator('.ov2.aktende #aeweiter'), 'Weiter spielen'); await expect(page.locator('.ov2.aktende')).toHaveCount(0); continue; }
      if (hat('aktende')) { S.log.push('aktende:' + (await page.locator('#aktende-titel').textContent()).replace(/\D+(\d+).*/, '$1')); await druecke(page.locator('.ov2.aktende #aeweiter'), 'Weiter spielen'); await expect(page.locator('.ov2.aktende')).toHaveCount(0); continue; }
      if (hat('dirigieren')) { await dirigiere(); continue; }
      if (hat('zuordnen')) { await ordneZu(o.id); continue; }
      if (hat('karte')) { await page.keyboard.press('Escape'); continue; }
      if (s.fenster.length) await abbruch('unbekanntes Fenster ' + s.fenster.join(','));
      if (s.raetsel) {
        if (s.weiter) { await druecke(page.locator('#nx'), 'Weiter nach dem Rätsel'); continue; } // nach „Richtig!“
        const q = o.raetsel;
        if (q && q.code) for (const k of String(q.ans)) await druecke(page.locator(`.keys [data-k="${k}"]`), 'Ziffer ' + k);
        else if (q && q.choice) await druecke(page.locator('#p .opt').filter({ hasText: q.a[0] }).first(), 'richtige Antwort'); // die erste Antwort der Daten ist die richtige
        else await abbruch('unbekanntes Rätsel an ' + o.id);
        await page.locator('#nx').waitFor({ timeout: 5000 }).catch(() => abbruch('nach der richtigen Antwort geht es nicht weiter an ' + o.id));
        S.log.push('raetsel:' + o.id);
        continue;
      }
      if (s.antworten.length) {
        const k = s.raum + '.' + s.gespraech, texte = s.antworten.map(ohneNummer);
        let n = texte.findIndex(t => !S.gewaehlt.has(k + ':' + t));
        if (n < 0) {
          // alles hier schon gewählt: eine Antwort, hinter der (laut Daten) noch eine neue wartet; sonst die letzte (der Abschied)
          n = await page.evaluate(([texte, schon]) => {
            const g = W.gespraech, o = WELT.ort(RAEUME, W.z.raum, g.ort), opt = WELT.knoten(WELT.klon(W.z), RAEUME, g.ort, g.knoten).optionen;
            for (let i = 0; i < opt.length; i++) {
              const w = o.knoten[g.knoten].optionen[opt[i].i].weiter; if (!w || !o.knoten[w]) continue;
              const pre = W.z.raum + '.' + g.ort + ':' + w + ':';
              if (WELT.knoten(WELT.klon(W.z), RAEUME, g.ort, w).optionen.some(x => !schon.includes(pre + x.text))) return texte.indexOf(opt[i].text);
            }
            return -1;
          }, [texte, [...S.gewaehlt]]);
          if (n < 0) n = texte.length - 1;
        }
        S.gewaehlt.add(k + ':' + texte[n]);
        if (tastatur) await page.keyboard.press(String(n + 1)); else await druecke(page.locator('.antw .opt').nth(n), 'Antwort ' + (n + 1));
        await expect(page.locator('.antw'), 'die Antworten verschwinden nach der Wahl').toHaveCount(0);
        continue;
      }
      if (s.weiter) { await weiter(); await page.waitForTimeout(25); continue; }
      if (!s.busy) return;
      await page.waitForTimeout(40);
    }
    await abbruch('die Antwort an ' + o.id + ' endet nicht');
  }

  /* Kürzester Weg durch die Räume: Türen (ziel [raum, eingang]) und die Karte (jeder Raum mit Kartenausgang zu jedem Einstieg einer Station) */
  function raumWeg(von, nach) {
    const D = S.D, kanten = r => D.R[r].orte.filter(o => o.art === 'ausgang').flatMap(o => o.ziel === 'karte'
      ? Object.entries(D.KARTE.stationen).filter(([, s]) => Array.isArray(s.einstieg)).map(([st, s]) => ({ nach: s.einstieg[0], ort: o.id, station: st, mit: o.mit }))
      : [{ nach: o.ziel[0], ort: o.id, mit: o.mit }]);
    const vor = new Map([[von, null]]), warte = [von];
    while (warte.length) { const r = warte.shift(); for (const k of kanten(r)) if (!vor.has(k.nach)) { vor.set(k.nach, { von: r, ...k }); warte.push(k.nach); } }
    if (!vor.has(nach)) throw new Error(`kein Weg von ${von} nach ${nach}`);
    const schritte = [];
    for (let r = nach; vor.get(r); r = vor.get(r).von) schritte.unshift(vor.get(r));
    return schritte;
  }
  /* Geht in den Raum ziel: Türen antippen (mit dem nötigen Gegenstand in der Hand), über den Stadtplan fahren. Gibt false zurück, wenn eine Tür oder
     Station noch zu ist (die Auskunft ist dann zu Ende gesprochen). */
  async function geheNach(ziel) {
    for (const s of raumWeg((await zustand()).raum, ziel)) {
      const z = await zustand();
      if (s.mit && z.tasche.includes(s.mit) && z.hand !== s.mit) await nimm(s.mit);
      if (!s.station && !(await ort(page, s.ort).count())) return false; // die Tür ist noch nicht zu sehen (zur_loge erst mit loge_frei)
      if (s.station) {
        if (tastatur) await page.keyboard.press('m'); else await tippeOrt(s.ort); // M öffnet den Stadtplan draußen
        await page.locator('.ov2.karte').waitFor({ timeout: 5000 }).catch(() => abbruch('der Stadtplan öffnet sich nicht in ' + z.raum));
        await druecke(page.locator(`.ov2.karte button[data-st="${s.station}"]`), 'Station ' + s.station);
        await expect(page.locator('.ov2.karte'), 'die Karte schließt nach der Wahl').toHaveCount(0, { timeout: 8000 });
      } else await tippeOrt(s.ort);
      await spieleAus({ id: 'weg:' + s.ort });
      if ((await zustand()).raum !== s.nach) return false;
      await expect(titel(page)).toContainText(S.D.R[s.nach].titel);
      S.log.push('raum:' + s.nach);
    }
    return true;
  }
  /* Was bringt nach den Regeln etwas Neues? Auf einer Kopie des Stands gefragt: ein offenes Rätsel, ein Fund, eine Melodie, die das Kind noch nicht gehört
     hat, ein Gespräch mit einer Antwort, die es noch nicht gewählt hat (alle von seinem Startknoten aus erreichbaren Antworten). Reihenfolge: REIHE, dann Daten. */
  async function lohnend() {
    const roh = await page.evaluate(() => {
      const aus = [];
      for (const [rid, r] of Object.entries(RAEUME)) for (const o of r.orte) {
        if (o.art === 'ausgang' || WELT.versteckt(o)) continue;
        const c = WELT.klon(W.z); c.raum = rid;
        if (!WELT.sichtbar(c, o)) continue;
        if (o.mit && c.tasche.includes(o.mit)) c.hand = o.mit;
        let e; try { e = WELT.ausloesen(c, RAEUME, o.id, undefined, Math.random, null); } catch (x) { continue; }
        if (e.art === 'raetsel' || e.art === 'gegenstand') aus.push({ raum: rid, id: o.id, art: e.art });
        else if (e.art === 'hoeren' && o.melodie && !W.z.flaggen['gehoert:' + o.melodie]) aus.push({ raum: rid, id: o.id, art: 'hoeren' });
        else if (e.art === 'gespraech' && e.knoten) {
          const gid = typeof e.ort === 'string' ? e.ort : o.id, keys = [], da = new Set(), warte = [[e.knoten, c]];
          while (warte.length) {
            const [kid, z] = warte.pop(); if (da.has(kid)) continue; da.add(kid);
            for (const a of WELT.knoten(z, RAEUME, gid, kid).optionen) {
              keys.push(rid + '.' + gid + ':' + kid + ':' + a.text);
              const z2 = WELT.klon(z), w = WELT.waehle(z2, RAEUME, gid, kid, a.i);
              if (w.ok && w.weiter && !w.ende) warte.push([w.weiter, z2]);
            }
          }
          aus.push({ raum: rid, id: o.id, art: 'gespraech', keys });
        }
      }
      return aus;
    });
    const rang = r => { const i = REIHE.indexOf(r); return i < 0 ? REIHE.length : i; };
    return roh.filter(x => x.art !== 'gespraech' || x.keys.some(k => !S.gewaehlt.has(k))).sort((a, b) => rang(a.raum) - rang(b.raum));
  }
  /* Einen Ort antippen (mit dem passenden Gegenstand in der Hand) und die Antwort ausspielen */
  async function tippeUndSpiele(o) {
    const z = await zustand(), k = z.raum + '.' + o.id;
    if (o.mit && z.tasche.includes(o.mit) && !z.erledigt[k] && z.hand !== o.mit) await nimm(o.mit);
    S.log.push('tipp:' + k);
    await tippeOrt(o.id);
    await spieleAus(o);
  }
  /* Beim ersten Besuch: jeden sichtbaren Ort des Raums einmal antippen (Ausgänge nicht), wie ein Kind, das alles ausprobiert */
  async function erkunde() {
    const raum = (await zustand()).raum;
    for (const o of S.D.R[raum].orte) {
      if (o.art === 'ausgang') continue;
      const z = await zustand();
      if (z.raum !== raum || !(await ort(page, o.id).count())) continue;
      if ((o.art === 'gegenstand' || o.art === 'raetsel') && z.erledigt[raum + '.' + o.id]) continue;
      await tippeUndSpiele(o);
    }
    await kombiniere();
  }
  /* Spielt, bis fertig() gilt: immer zum ersten lohnenden Ort (in der Reihenfolge der Geschichte). Ein Ort, der dreimal nichts ändert, gilt als festgefahren. */
  async function spieleBis(fertig, { alles = false } = {}) {
    const besucht = new Set(), zu = new Set();
    for (let schritt = 0; schritt < 120; schritt++) {
      if (await fertig()) return;
      const L = (await lohnend()).filter(x => !zu.has(x.raum + '.' + x.id) && (S.versuche.get(x.raum + '.' + x.id) || 0) < 3);
      if (!L.length) {
        if (zu.size) { zu.clear(); continue; } // nach einem Fortschritt anderswo kann eine Tür jetzt offen sein
        await abbruch('nichts Lohnendes mehr, aber das Ziel ist nicht erreicht');
      }
      const x = L[0], k = x.raum + '.' + x.id, vor = await abdruck();
      if (!(await geheNach(x.raum))) { zu.add(k); if (L.length === 1) await abbruch('kein Durchkommen zu ' + k); continue; }
      if (alles && !besucht.has(x.raum)) { besucht.add(x.raum); await erkunde(); }
      else if ((await ort(page, x.id).count()) || (IST_PROG(x.id) && (await page.locator('#zettelbtn').count()))) { await tippeUndSpiele(S.D.R[x.raum].orte.find(o => o.id === x.id)); await kombiniere(); }
      const nach = await abdruck();
      if (nach === vor) S.versuche.set(k, (S.versuche.get(k) || 0) + 1); else { S.versuche.clear(); zu.clear(); }
    }
    await abbruch('nach 120 Schritten nicht am Ziel');
  }
  return Object.assign(S, { zustand, schirm, tippeOrt, spieleAus, geheNach, erkunde, spieleBis, lohnend, kombiniere, druecke, tabZu, abbruch });
}


/* Der ganze Akt: vom Ende von Akt 3 bis zum Spielende, dann die Prüfungen */
async function durchspiel(page, art, opt = {}) {
  const fehler = fehlerSammeln(page), stand = standNachAkt3();
  await starte(page, stand, '?akt=4');
  const S = spieler(page, art);
  S.D = await page.evaluate(() => JSON.parse(JSON.stringify({ R: RAEUME, K: KOMBI, KARTE })));
  for (const r of REIHE) expect(S.D.R[r], 'Raum ' + r).toBeTruthy();
  await S.spieleAus({ id: 'start' });
  expect(await page.evaluate(() => aktFrei(4)), 'Akt 4 gilt mit ?akt=4 als freigegeben').toBe(true);
  const fertig = () => page.evaluate(() => { const a = AKTE.find(a => a.akt === 4); return a.ziel(W.z) && !!W.z.flaggen.spiel_ende && !W.busy && !document.querySelector('.ov2'); });
  if (opt.alles) { await S.geheNach(REIHE[0]); await S.erkunde(); }
  await S.spieleBis(fertig, opt);
  await S.spieleAus({ id: 'ende' });
  const L = S.log.join(' '), z = await page.evaluate(() => JSON.parse(JSON.stringify(W.z)));
  expect(await page.evaluate(() => AKTE.find(a => a.akt === 4).ziel(W.z)), L).toBe(true);
  for (const f of ['loge_frei', 'finale', 'akt4_ende', 'spiel_ende', 'celesta_repariert']) expect(z.flaggen[f], 'Merkzeichen ' + f + ' | ' + L).toBe(true);
  for (const b of ['b7', 'b8']) expect(z.blaetter, b).toContain(b);
  expect(S.log, 'Tafel, Abspann, Schlussbild').toEqual(expect.arrayContaining(['tafel', 'abspann', 'aktende:4']));
  expect(S.log.indexOf('tafel') < S.log.indexOf('abspann') && S.log.indexOf('abspann') < S.log.indexOf('aktende:4'), 'Reihenfolge').toBe(true);
  for (const r of AKT4_RAEUME) expect(S.log, 'betreten: ' + r).toContain('raum:' + r);
  expect(L, 'Zuordnen').toMatch(/zugeordnet/); expect(L, 'Reihenfolge').toMatch(/geordnet:/); expect(L, 'Auswahlfrage').toMatch(/raetsel:/);
  const stuecke = ['ouverture', 'marsch', 'arabisch', 'chinesisch', 'trepak', 'rohrfloeten', 'walzer', 'zuckerfee'];
  for (const m of stuecke) expect(z.flaggen['gehoert:' + m], 'gehört: ' + m).toBe(true);
  // das Spielende ist kein totes Ende: der Zettel ist offen für weitere Stücke, und es geht zur Karte oder durch die Tür zurück
  expect(await page.evaluate(() => W.busy)).toBe(false);
  expect(await page.locator('#zettelbtn').count(), 'Programmzettel nach dem Ende').toBe(1);
  expect(await page.evaluate(() => RAEUME[W.z.raum].orte.filter(o => o.art === 'ausgang' && WELT.sichtbar(W.z, o)).length), 'ein Ausgang nach dem Ende').toBeGreaterThan(0);
  expect(S.verdeckt.filter(k => !BEKANNT_VERDECKT.some(b => k.startsWith(b))), 'verdeckte Orte').toEqual([]);
  expect(S.befunde, 'Befunde der Bedienung und der Maße').toEqual([]);
  expect(fehler).toEqual([]);
  return S;
}



test.describe('Akt 4: Durchspiel aus den Daten', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('mit der Maus (1440×900): vom Ende von Akt 3 bis zum Spielende; beim ersten Besuch wird jeder Ort angetippt', async ({ page }) => {
    test.setTimeout(600000);
    await durchspiel(page, 'maus', { alles: true });
  });
  test.describe('iPad (1180×820)', () => {
    test.use({ viewport: { width: 1180, height: 820 } });
    test('nur mit der Tastatur: Tab und Eingabe, Ziffern für Antworten, M, T; der Programmzettel mit Tab', async ({ page }) => {
      test.setTimeout(600000);
      await durchspiel(page, 'tastatur');
    });
  });
  test.describe('Telefon quer (750×342)', () => {
    test.use({ viewport: { width: 750, height: 342 }, hasTouch: true });
    test('mit dem Finger: der ganze Akt lässt sich antippen, der Programmzettel blättert', async ({ page }) => {
      test.setTimeout(600000);
      await durchspiel(page, 'tipp');
    });
  });
});

/* Loge und Lager an einem gesetzten Stand: alles Nötige da, das Kind sitzt in der Loge */
const STUECKE = ['ouverture', 'marsch', 'arabisch', 'chinesisch', 'trepak', 'rohrfloeten', 'walzer', 'zuckerfee'];
const logeStand = () => {
  const s = standNachAkt3(), f = { ...s.flaggen, auftrag4: true, buehnenbild_steht: true, loge_frei: true, finale: true };
  for (const m of STUECKE) { f['kennt:' + m] = true; delete f['prog_gehoert:' + m]; } // wie nach Akt 3: früher gehört (gehoert:), in der Loge noch nichts
  return { ...s, raum: 'loge', pos: [20, 90], flaggen: f };
};
/* nach einem Stück: Sprechblasen weiterschalten, bis das Spiel wieder frei ist */
async function ausspielen(page) {
  for (let i = 0; i < 80; i++) {
    if (!(await page.evaluate(() => W.busy))) return;
    await page.locator('#nx').click({ timeout: 300 }).catch(() => {});
    await page.waitForTimeout(40);
  }
  throw new Error('das Stück endet nicht');
}
const feld = page => page.evaluate(() => [...document.querySelectorAll('#sc image.buehnenfeld:not(.weg)')].map(n => ({ m: n.getAttribute('data-m'), href: n.getAttribute('href'), x: +n.getAttribute('x'), y: +n.getAttribute('y'), w: +n.getAttribute('width'), h: +n.getAttribute('height') })));
const feldNamen = page => feld(page).then(l => l.map(x => x.m));
const zeigeZettel = async page => { await page.locator('#zettelbtn').click(); await page.locator('.ov2.zettelseite').waitFor(); };

test.describe('Loge: Bühnenfeld und Programmzettel', () => {
  test.describe('groß (1440×900)', () => {
    test.use({ viewport: { width: 1440, height: 900 } });
    test('vor dem ersten Stück das Raumbild; alle acht Stücke auf einer Seite; ein Stück wechselt das Feld, setzt das Merkzeichen, der Titel steht am Bühnenrand', async ({ page }) => {
      const fehler = fehlerSammeln(page);
      await starte(page, logeStand(), '?akt=4');
      expect(await feld(page), 'Raumbild vor dem ersten Stück').toEqual([]);
      expect(await page.locator('#sc [data-id^="prog"]').count(), 'die Stücke sind keine Tippstellen').toBe(0);
      await zeigeZettel(page);
      expect(await page.locator('.ov2.zettelseite .zzeile.gehoert').count(), 'nach Akt 3 noch keins in der Loge gehört').toBe(0);
      expect(await page.locator('.ov2.zettelseite .zgehoert').textContent()).toBe('0 von 8 gehört');
      expect(await page.locator('.ov2.zettelseite .zzeile').count()).toBe(8);
      expect(await page.locator('.ov2.zettelseite #zvor').count(), 'keine Seiten nötig').toBe(0);
      expect(await vermiss(page, '.ov2.zettelseite')).toEqual([]);
      expect(await page.locator('.ov2.zettelseite .ztitel').allTextContents()).toEqual(['Ouvertüre', 'Marsch', 'Arabischer Tanz', 'Chinesischer Tanz', 'Trepak', 'Tanz der Rohrflöten', 'Blumenwalzer', 'Tanz der Zuckerfee']);
      await page.locator('.ov2.zettelseite [data-hoer="prog5"]').click();
      await expect(page.locator('.ov2.zettelseite')).toHaveCount(0);
      await expect.poll(() => feldNamen(page)).toEqual(['trepak']);
      const l = (await feld(page))[0], P = await page.evaluate(() => { const L = Plakat.pxZuSzene([770, 290, 445, 285]); return [L.x, L.y, L.w, L.h]; });
      expect(l.href).toBe('img/szenen/loge-buehne/trepak.webp');
      [l.x, l.y, l.w, l.h].forEach((v, i) => expect(Math.abs(v - P[i])).toBeLessThan(0.01));
      await ausspielen(page);
      expect(await page.evaluate(() => W.z.flaggen['prog_gehoert:trepak'])).toBe(true);
      expect(await page.locator('#sc .buehnentitel').textContent()).toContain('Trepak');
      expect(await page.evaluate(() => document.activeElement.id), 'der Fokus kehrt zum Knopf zurück').toBe('zettelbtn');
      await zeigeZettel(page);
      expect(await page.locator('.ov2.zettelseite .zzeile.gehoert').count()).toBe(1);
      expect(await page.locator('.ov2.zettelseite .zgehoert').textContent()).toBe('1 von 8 gehört');
      await page.keyboard.press('Escape');
      await zeigeZettel(page);
      await page.locator('.ov2.zettelseite [data-hoer="prog7"]').click();
      await expect.poll(() => feldNamen(page)).toEqual(['walzer']);
      await ausspielen(page);
      expect(await page.locator('#sc .buehnentitel').textContent()).toContain('Blumenwalzer');
      await zeigeZettel(page); await page.keyboard.press('Escape'); await expect(page.locator('.ov2.zettelseite')).toHaveCount(0);
      await zeigeZettel(page); await page.locator('.ov2.zettelseite #zzu').click(); await expect(page.locator('.ov2.zettelseite')).toHaveCount(0);
      expect(await page.evaluate(() => W.busy)).toBe(false);
      expect(fehler).toEqual([]);
    });
    test('mit der Tastatur: Z öffnet den Zettel, Tab erreicht jedes Stück, Eingabe löst es aus; ohne Datei bleibt das Raumbild', async ({ page }) => {
      await starte(page, logeStand(), '?akt=4');
      await page.keyboard.press('z');
      await page.locator('.ov2.zettelseite').waitFor();
      const k = page.locator('.ov2.zettelseite [data-hoer="prog3"]');
      for (let i = 0; i < 20 && !(await k.evaluate(e => e === document.activeElement)); i++) await page.keyboard.press('Tab');
      expect(await k.evaluate(e => e === document.activeElement), 'Tab erreicht „Arabischer Tanz anhören“').toBe(true);
      expect(await k.getAttribute('aria-label')).toContain('Arabischer Tanz');
      await page.keyboard.press('Enter');
      await expect.poll(() => feldNamen(page)).toEqual(['arabisch']);
      await ausspielen(page);
      await page.route('**/loge-buehne/marsch.webp', r => r.fulfill({ status: 404, body: '' }));
      await page.keyboard.press('z'); await page.locator('.ov2.zettelseite').waitFor();
      await page.locator('.ov2.zettelseite [data-hoer="prog2"]').click(); await ausspielen(page);
      await expect.poll(() => feldNamen(page), 'ohne Datei kein Feld, das Raumbild bleibt').toEqual([]);
    });
  });
  test.describe('Telefon hoch (390×844)', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
    test('je Blatt drei Stücke, Knöpfe und Wischen, Seitenzahl sichtbar; ein Stück von Seite 3 wechselt die Bühne', async ({ page }) => {
      await starte(page, logeStand(), '?akt=4');
      await page.evaluate(() => document.body.classList.add('anyway')); // „Trotzdem spielen“ im Hochformat
      await page.locator('#zettelbtn').tap(); await page.locator('.ov2.zettelseite').waitFor();
      const nr = () => page.locator('.ov2.zettelseite .znr').allTextContents();
      expect(await nr()).toEqual(['1.', '2.', '3.']);
      expect(await page.locator('.zblatt').textContent()).toBe('Seite 1 von 3');
      expect(await page.locator('#zzurueck').isDisabled()).toBe(true);
      expect(await vermiss(page, '.ov2.zettelseite'), 'Seite 1').toEqual([]);
      await page.waitForTimeout(450); await page.locator('#zvor').tap(); expect(await nr()).toEqual(['4.', '5.', '6.']);
      expect(await vermiss(page, '.ov2.zettelseite'), 'Seite 2').toEqual([]);
      const wische = dx => page.waitForTimeout(450).then(() => page.evaluate(dx => { const b = document.querySelector('#zblatt'); b.dispatchEvent(new PointerEvent('pointerdown', { clientX: 200, clientY: 400, bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { clientX: 200 + dx, clientY: 410, bubbles: true })); }, dx));
      await wische(-120); expect(await nr()).toEqual(['7.', '8.']);
      expect(await page.locator('.zblatt').textContent()).toBe('Seite 3 von 3');
      expect(await vermiss(page, '.ov2.zettelseite'), 'Seite 3').toEqual([]);
      await wische(-120); expect(await nr(), 'hinter der letzten Seite bleibt es').toEqual(['7.', '8.']);
      await wische(120); expect(await nr()).toEqual(['4.', '5.', '6.']);
      await page.waitForTimeout(450); await page.locator('#zvor').tap();
      await page.locator('.ov2.zettelseite [data-hoer="prog8"]').tap();
      await expect.poll(() => feldNamen(page)).toEqual(['zuckerfee']);
      await ausspielen(page);
      expect(await page.evaluate(() => W.z.flaggen['gehoert:zuckerfee'])).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'kein Querscrollen').toBe(true);
    });
  });
  test.describe('Telefon quer (750×342)', () => {
    test.use({ viewport: { width: 750, height: 342 }, hasTouch: true });
    test('je Blatt zwei Stücke, alles im Bild und groß genug', async ({ page }) => {
      await starte(page, logeStand(), '?akt=4');
      await page.locator('#zettelbtn').tap(); await page.locator('.ov2.zettelseite').waitFor();
      for (let i = 1; i <= 4; i++) {
        expect(await page.locator('.zblatt').textContent()).toBe(`Seite ${i} von 4`);
        expect(await vermiss(page, '.ov2.zettelseite'), 'Seite ' + i).toEqual([]);
        if (i < 4) { await page.waitForTimeout(450); await page.locator('#zvor').tap(); }
      }
    });
  });
});

test.describe('Kulissenlager: Raumbild je Zustand', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  const lager = kaputt => { const s = standNachAkt3(), f = { ...s.flaggen, auftrag4: true, ...(kaputt ? { generalprobe: true, celesta_kaputt: true } : {}) }; return { ...s, raum: 'kulissenlager', pos: [80, 93], flaggen: f }; };
  for (const [name, kaputt, bild] of [['mit kaputter Celesta zeigt es den König am Thron', true, 'kulissenlager-koenig.jpg'], ['sonst das leere Lager', false, 'kulissenlager.jpg']])
    test(name, async ({ page }) => {
      await starte(page, lager(kaputt), '?akt=4');
      expect(await page.locator('#sc image.raumbild:not(.weg)').getAttribute('href')).toBe('img/szenen/' + bild);
    });
});

test.describe('Freigabe-Schnitt (Akt 4 ist gesperrt)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('ohne ?akt=4 ist nichts von Akt 4 zu sehen: keine Orte, kein Zettel, kein Bühnenfeld, die Stationen bleiben zu', async ({ page }) => {
    const s = logeStand();
    await starte(page, { ...s, raum: 'zuschauerraum', flaggen: { ...s.flaggen, akt4_ende: true } });
    expect(await page.evaluate(() => aktFrei(3) && !aktFrei(4))).toBe(true);
    expect(await page.evaluate(() => Object.entries(RAEUME).flatMap(([r, x]) => x.orte.filter(o => o.akt >= 4 && WELT.sichtbar({ ...W.z, raum: r }, o)).map(o => r + '.' + o.id)))).toEqual([]);
    expect(await page.locator('#zettelbtn').count()).toBe(0);
    expect(await page.locator('#sc image.buehnenfeld').count()).toBe(0);
    expect(await page.evaluate(() => WELT.stationen(W.z, KARTE).filter(t => t.akt >= 4 && !t.gesperrt).map(t => t.id))).toEqual([]);
  });
});

test.describe('Spielende: Tafel „Ende“, Abspann, Schlussbild', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  const druecke = (loc) => loc.click();
  const ende = async (page, akt = 4, ruhig = false) => {
    await page.emulateMedia({ reducedMotion: ruhig ? 'reduce' : 'no-preference' });
    await starte(page, logeStand(), '?akt=4');
    await page.evaluate(a => { W.busy = true; aktEnde(a, () => { window.__weiter = true; }); }, akt);
  };
  test('Akt 4: Tafel statt Fenster; Taste, Überspringen, Escape, „Abspann noch einmal“, „Weiter spielen“', async ({ page }) => {
    await ende(page);
    await expect(page.locator('.ov2.spielende .et')).toHaveCount(1);
    await expect(page.locator('.ov2.aktende')).toHaveCount(0);
    await expect(page.locator('.ov2.spielende[role="dialog"] h1.nurlesen')).toHaveText('Ende. Das Abenteuer ist geschafft.');
    expect(await page.evaluate(() => W.busy)).toBe(true);
    await page.waitForTimeout(1200);
    await page.keyboard.press('x');
    await expect(page.locator('.ov2.spielende .ab')).toHaveCount(1);
    await expect(page.locator('.abtitel')).toHaveText(await page.evaluate(() => ABSPANN.titel));
    // Leertaste hält an und lässt weiterlaufen
    await page.waitForTimeout(700);
    const y = () => page.locator('.abband').evaluate(e => e.style.transform);
    await page.keyboard.press('Space'); await expect(page.locator('#abpause')).toHaveAttribute('aria-pressed', 'true');
    const a = await y(); await page.waitForTimeout(500); expect(await y()).toBe(a);
    await page.keyboard.press('ArrowDown'); expect(await y()).not.toBe(a);
    await page.keyboard.press('Space'); await expect(page.locator('#abpause')).toHaveAttribute('aria-pressed', 'false');
    await druecke(page.locator('#abskip'), 'Überspringen');
    await expect(page.locator('.ov2.aktende.schluss #aktende-titel')).toContainText('geschafft');
    await druecke(page.locator('#aeabspann'), 'Abspann noch einmal');
    await expect(page.locator('.ov2.spielende .ab')).toHaveCount(1);
    await page.waitForTimeout(700); await page.keyboard.press('Escape');
    await expect(page.locator('.ov2.aktende.schluss')).toHaveCount(1);
    expect(await page.evaluate(() => W.busy)).toBe(true);
    await druecke(page.locator('#aeweiter'), 'Weiter spielen');
    await expect(page.locator('.ov2')).toHaveCount(0);
    expect(await page.evaluate(() => [W.busy, window.__weiter])).toEqual([false, true]);
  });
  test('Tafel: der Schriftzug ist ein geladenes Bild im Rahmen und über dem Knopf; Fotos je Format', async ({ page }) => {
    const FOTOS = process.env.TAFEL_FOTOS;
    for (const [b, h, name] of [[1440, 900, 'gross'], [390, 844, 'hoch'], [844, 390, 'quer']]) {
      await page.setViewportSize({ width: b, height: h });
      await ende(page);
      await page.evaluate(() => document.body.classList.add('anyway')); // „Trotzdem spielen“ im Hochformat
      const bild = page.locator('.ov2.spielende .et-bild');
      await expect(bild).toHaveCount(1);
      await expect(page.locator('.ov2.spielende .et text')).toHaveCount(0);
      await expect(page.locator('#etweiter')).toBeVisible({ timeout: 4000 });
      const m = await page.evaluate(() => { const r = document.querySelector('.et-bild').getBoundingClientRect(), k = document.querySelector('#etweiter').getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, u: r.bottom, w: r.width, kopf: k.top }; });
      expect(m.x, 'Abstand links ' + name).toBeGreaterThan(40); expect(b - m.r, 'Abstand rechts ' + name).toBeGreaterThan(40);
      expect(m.y, 'Abstand oben ' + name).toBeGreaterThan(40); expect(m.u, 'über dem Knopf ' + name).toBeLessThan(m.kopf);
      if (b > h) expect(m.w / b).toBeGreaterThan(.35); else expect(m.w / b).toBeGreaterThan(.65);
      expect(await page.evaluate(() => { const i = new Image(); i.src = 'img/ui/ende-schriftzug.webp'; return i.decode().then(() => i.naturalWidth); }), 'Bild geladen').toBe(862);
      if (FOTOS) await page.screenshot({ path: `${FOTOS}/tafel-${name}.png` });
    }
  });
  test('Tafel: lädt das Bild nicht, steht das Wort als Text', async ({ page }) => {
    await page.route('**/img/ui/ende-schriftzug.webp', r => r.abort());
    await ende(page);
    await expect(page.locator('.ov2.spielende .et')).toHaveCount(1, { timeout: 6000 });
    await expect(page.locator('.ov2.spielende .et-bild')).toHaveCount(0);
    await expect(page.locator('.ov2.spielende .et-haupt')).toHaveText('Ende');
  });
  test('die Tafel geht von selbst weiter; Escape auf der Tafel führt zum Abspann', async ({ page }) => {
    await ende(page);
    await expect(page.locator('.ov2.spielende .ab')).toHaveCount(1, { timeout: 9000 });
    await page.evaluate(() => { document.querySelector('.ov2.spielende').remove(); });
    await ende(page);
    await page.waitForTimeout(1200); await page.keyboard.press('Escape');
    await expect(page.locator('.ov2.spielende .ab')).toHaveCount(1);
  });
  test('Bewegung reduzieren: die Tafel bleibt stehen, der Abspann ist eine Seite zum Blättern', async ({ page }) => {
    await ende(page, 4, true);
    await page.waitForTimeout(6500);
    await expect(page.locator('.ov2.spielende .et.ruhig')).toHaveCount(1);
    await expect(page.locator('#etweiter')).toBeVisible();
    await druecke(page.locator('#etweiter'), 'Weiter');
    await expect(page.locator('.ov2.spielende .ab.ruhig')).toHaveCount(1);
    await expect(page.locator('#abpause')).toHaveCount(0);
    await page.waitForTimeout(3000);
    expect(await page.locator('.abband').evaluate(e => e.style.transform)).toBe('');
    expect(await page.locator('#abfenster').evaluate(e => [e.scrollTop, e.scrollHeight > e.clientHeight])).toEqual([0, true]);
    await page.keyboard.press('Escape');
    await expect(page.locator('.ov2.aktende.schluss')).toHaveCount(1);
  });
  test('Akt 3 zeigt weiter das Fenster „Ende von Akt 3“', async ({ page }) => {
    await ende(page, 3);
    await expect(page.locator('.ov2.aktende #aktende-titel')).toContainText('Ende von Akt 3');
    await expect(page.locator('.ov2.spielende')).toHaveCount(0);
    await expect(page.locator('#aeabspann')).toHaveCount(0);
  });
});
