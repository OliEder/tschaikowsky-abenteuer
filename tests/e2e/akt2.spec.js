/* Akt 2 im Browser (A24e): Durchspiel vom Ende von Akt 1 bis zum Ende von Akt 2, aus den Daten.
   Der Stand am Anfang ist ein echter Stand: einer der Zustände, die der Suchlauf der Regeln (pruefung.js) vom Spielbeginn aus erreicht, mit erfülltem Ziel
   von Akt 1 und vor dem Schritt durch die Tür in Akt 2. Der Test liest Räume, Orte, Rätsel, Antworten und Wege aus RAEUME, KOMBI, KARTE und AKTE; er kennt
   keinen Wortlaut. Er spielt wie ein Kind, das dem Lauf der Geschichte folgt: Er tippt an, was nach den Regeln etwas Neues bringt (lohnend), in der
   Reihenfolge der Räume von Akt 2. Bleibt etwas stehen, bricht er mit Raum, Ort und dem Bild auf dem Schirm ab, statt bis zum Zeitlimit zu warten.
   Bedienung: Maus (1000×560, tippt beim ersten Besuch zusätzlich jeden Ort einmal an), Finger am Telefon quer (750×342) und nur Tastatur.
   Die Hilfen stehen hier und nicht in einer gemeinsamen Datei (die Strangliste nennt nur Spec-Dateien); sie sind die Fassung aus akt1.spec.js, um die
   Bedienung (Maus, Finger, Tastatur) und um die Abbruchmeldungen erweitert. */
const { test, expect } = require('@playwright/test');
const PRUEFUNG = require('../../pruefung.js');
const { RAEUME, KOMBI, KARTE, START, ZIEL_AKT1 } = require('../../raeume.js');

/* Räume von Akt 2 in der Reihenfolge der Geschichte (Entwurf 2026-12-16-akt2-ablauf.md); dazu Tschaikowskis Arbeitszimmer als Anlaufstelle */
const REIHE = ['zuschauerraum', 'orchestergraben', 'ballettsaal', 'suesswaren_aussen', 'suesswaren', 'buehnenbau_aussen', 'buehnenbau', 'arbeitszimmer'];
/* Orte, deren Anker im Bild von einer Figur verdeckt ist (Wunsch an kern, docs/arbeit/ansicht.md): Der Test löst sie dann mit der Tastatur aus und
   meldet jeden weiteren verdeckten Ort als Fehler. Ist der Wunsch erfüllt, bleibt die Liste einfach ungenutzt. */
const BEKANNT_VERDECKT = ['ballettsaal.bank'];

let startCache = null;
/* Ein echter Stand am Ende von Akt 1: Ziel von Akt 1 erreicht, Tschaikowski hat den Akt beendet (akt1_ende), das Kind steht im Foyer und ist noch nicht
   durch die Tür mit akt_ende gegangen. Unter den passenden Zuständen des Suchlaufs der mit dem meisten Vorwissen (fest gewählt, nicht zufällig). */
function standNachAkt1() {
  if (startCache) return startCache;
  const tuer = Object.entries(RAEUME).flatMap(([r, x]) => x.orte.filter(o => o.art === 'ausgang' && o.akt_ende === 1).map(o => [r, o]))[0];
  if (!tuer) throw new Error('kein Ausgang mit akt_ende:1 in den Daten');
  const lauf = PRUEFUNG.loesbar(RAEUME, KOMBI, START, ZIEL_AKT1, { karte: KARTE, max: 50000, alle: true });
  const da = lauf.alle.filter(z => ZIEL_AKT1(z) && (tuer[1].braucht || []).every(f => z.flaggen[f]) && !z.erledigt[tuer[0] + '.' + tuer[1].id] && z.raum === tuer[0]);
  if (!da.length) throw new Error('der Suchlauf kennt keinen Stand am Ende von Akt 1 im Raum ' + tuer[0]);
  da.sort((a, b) => Object.keys(b.flaggen).length - Object.keys(a.flaggen).length || JSON.stringify(a).localeCompare(JSON.stringify(b)));
  startCache = { stand: { ...da[0], spieler: 'maedchen' }, tuer: { raum: tuer[0], id: tuer[1].id, ziel: tuer[1].ziel[0] } };
  return startCache;
}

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

async function starte(page, stand) {
  await page.goto('/index.html');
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
  const abbruch = async was => { throw new Error(`${was} | Bedienung ${art} | Schirm ${JSON.stringify(await schirm())} | Verlauf ${S.log.slice(-12).join(' ')}`); };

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
    const g = document.querySelector(`#sc [data-id="${id}"]`); if (!g) return false;
    const r = g.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !!e && g.contains(e);
  }, id);
  async function tippeOrt(id) {
    const z = await zustand(), k = z.raum + '.' + id;
    if (tastatur) { await tabZu(ort(page, id), 'Ort ' + k); return page.keyboard.press('Enter'); }
    if (!(await ankerFrei(id))) { // verdeckt: ein Kind träfe die Figur davor
      if (!S.verdeckt.includes(k)) S.verdeckt.push(k);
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
  async function ordneZu() {
    const paare = await page.evaluate(() => { const o = RAEUME[W.z.raum].orte.find(o => o.raetsel && o.raetsel.zuordnen && WELT.sichtbar(W.z, o)); return o.raetsel.paare.map(p => [p.id, p.passt]); });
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
      if (s.pult) { await amPult(o.id); continue; }
      if (hat('reihe')) { await ordneKarten(o); continue; }
      if (hat('spielwahl')) { await druecke(page.locator('.ov2.spielwahl [data-a="nein"]'), 'Nein, danke'); continue; } // freiwillig: selbst Klavier spielen
      if (hat('spielen')) { await druecke(page.locator('.ov2.spielen [data-a="zu"]'), 'Schließen'); continue; }
      if (hat('aktende')) { S.log.push('aktende:' + (await page.locator('#aktende-titel').textContent()).replace(/\D+(\d+).*/, '$1')); await druecke(page.locator('.ov2.aktende #aeweiter'), 'Weiter spielen'); await expect(page.locator('.ov2.aktende')).toHaveCount(0); continue; }
      if (hat('dirigieren')) { await dirigiere(); continue; }
      if (hat('zuordnen')) { await ordneZu(); continue; }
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
      else if (await ort(page, x.id).count()) { await tippeUndSpiele(S.D.R[x.raum].orte.find(o => o.id === x.id)); await kombiniere(); }
      const nach = await abdruck();
      if (nach === vor) S.versuche.set(k, (S.versuche.get(k) || 0) + 1); else { S.versuche.clear(); zu.clear(); }
    }
    await abbruch('nach 120 Schritten nicht am Ziel');
  }
  return Object.assign(S, { zustand, schirm, tippeOrt, spieleAus, geheNach, erkunde, spieleBis, lohnend, kombiniere, druecke, tabZu, abbruch });
}

/* Der ganze Akt: Tür im Foyer (Übergang, Abschluss von Akt 1), dann spielen bis zum Ende von Akt 2, dann die Prüfungen */
async function durchspiel(page, art, opt = {}) {
  const fehler = fehlerSammeln(page), { stand, tuer } = standNachAkt1();
  await starte(page, stand);
  const S = spieler(page, art);
  S.D = await page.evaluate(() => JSON.parse(JSON.stringify({ R: RAEUME, K: KOMBI, KARTE })));
  for (const r of REIHE) expect(S.D.R[r], 'Raum ' + r).toBeTruthy();
  await S.spieleAus({ id: 'start' });
  expect((await S.zustand()).raum).toBe(tuer.raum);
  // der Übergang: die Tür mit akt_ende:1 zeigt den Abschluss von Akt 1 und führt in den ersten Raum von Akt 2
  await S.tippeOrt(tuer.id);
  await S.spieleAus({ id: tuer.id });
  expect(S.log, 'Abschluss von Akt 1').toContain('aktende:1');
  expect((await S.zustand()).raum, 'nach dem Übergang').toBe(tuer.ziel);
  const fertig = () => page.evaluate(() => { const a = AKTE.find(a => a.akt === 2); return a.ziel(W.z) && !!W.z.flaggen.akt2_ende && !W.busy && !document.querySelector('.ov2'); });
  if (opt.alles) await S.erkunde(); // der Raum nach dem Übergang ist schon betreten
  await S.spieleBis(fertig, opt);
  await S.spieleAus({ id: 'ende' });

  const L = S.log.join(' '), z = await page.evaluate(() => JSON.parse(JSON.stringify(W.z)));
  // Ziel und Aktende (Daten: AKTE)
  expect(await page.evaluate(() => AKTE.find(a => a.akt === 2).ziel(W.z)), L).toBe(true);
  expect(S.log, 'Abschluss von Akt 2').toContain('aktende:2');
  // jeder Ort der Räume von Akt 2, der ein Stück gibt oder eine Flagge setzt, ist erledigt (Dirigentenpult, Klangstäbe, Kulissen, Stimmung, Hörfrage, Schachtel)
  const pflicht = REIHE.flatMap(r => S.D.R[r].orte.filter(o => o.art === 'raetsel' && !(o.akt >= 3) && (o.gibt || o.flagge) && !(o.zeige && (o.zeige.nicht || []).some(f => z.flaggen[f]))).map(o => r + '.' + o.id));
  expect(pflicht.length).toBeGreaterThanOrEqual(8);
  for (const k of pflicht) expect(z.erledigt[k], 'erledigt: ' + k + ' | ' + L).toBe(true);
  // die neuen Aufgabenarten kamen wirklich vor
  for (const [was, muster] of [['Dirigentenpult', /dirigiert/], ['Zuordnen', /zugeordnet/], ['Karten ordnen', /geordnet:\S+.*geordnet:/], ['Auswahlfrage', /raetsel:/]]) expect(L, was).toMatch(muster);
  // beide Blätter von Akt 2: zusammengesetzt, am Pult benannt (der Name kam aus der Probe), in der Reihenfolge der Daten
  const blaetter2 = await page.evaluate(() => { const alle = KOMBI.filter(k => k.stuecke).map(k => k.id), Z1 = AKTE.find(a => a.akt === 1).ziel, Z2 = AKTE.find(a => a.akt === 2).ziel; return alle.filter(b => { const z = { ...W.z, blaetter: alle.filter(x => x !== b) }; return Z1(z) && !Z2(z); }); }); // die Blätter, die erst Akt 2 verlangt (nicht die von Akt 1, nicht die von Akt 3)
  expect(blaetter2.length).toBe(2);
  for (const b of blaetter2) { expect(z.blaetter, b).toContain(b); expect(S.log, 'zusammengesetzt: ' + b).toContain('zusammengesetzt:' + b); }
  expect(S.log.filter(x => /^pult:.*:richtig$/.test(x)).length, 'zwei Blätter am Pult benannt').toBe(2);
  // Botengang: mindestens ein Gegenstand ging über die Hand an eine Tür von Akt 2
  const tuerenMit = REIHE.flatMap(r => S.D.R[r].orte.filter(o => o.art === 'ausgang' && o.mit).map(o => o.mit));
  expect(tuerenMit.length).toBeGreaterThan(0);
  for (const g of tuerenMit) expect(S.log, 'in die Hand: ' + g).toContain('hand:' + g);
  // die Proben: jede Melodie eines Hören-Orts in den Räumen von Akt 2 ist gehört
  for (const m of [...new Set(REIHE.flatMap(r => S.D.R[r].orte.filter(o => o.art === 'hoeren' && o.probe && o.melodie && !['trepak', 'chinesisch', 'arabisch', 'spanisch'].includes(o.melodie)).map(o => o.melodie)))]) expect(z.flaggen['gehoert:' + m], 'Probe gehört: ' + m).toBe(true);
  // danach bleibt das Spiel offen, und der Stadtplan zeigt die Stationen des nächsten Akts als gesperrt
  expect(await page.evaluate(() => W.busy)).toBe(false);
  const neu = await page.evaluate(() => WELT.stationen(W.z, KARTE).filter(s => s.gesperrt).map(s => s.id));
  expect(neu.length, 'gesperrte Stationen von Akt 3').toBeGreaterThan(0);
  // nichts verdeckt außer dem Bekannten, keine Befunde der Bedienung, keine Fehler im Browser
  expect(S.verdeckt.filter(k => !BEKANNT_VERDECKT.includes(k)), 'verdeckte Orte').toEqual([]);
  expect(S.befunde, 'Befunde der Bedienung').toEqual([]);
  expect(fehler).toEqual([]);
  return S;
}

test.describe('Akt 2: Durchspiel aus den Daten (A24e)', () => {
  test('mit der Maus: vom Ende von Akt 1 durch die blau-goldene Tür bis zum Ende von Akt 2; beim ersten Besuch wird jeder Ort angetippt', async ({ page }) => {
    test.setTimeout(420000);
    const S = await durchspiel(page, 'maus', { alles: true });
    // jeder Raum von Akt 2 wurde betreten
    for (const r of REIHE) expect(S.log, 'betreten: ' + r).toContain('raum:' + r);
  });

  test('nur mit der Tastatur: Tab und Eingabe für Orte und Knöpfe, Ziffern für Antworten, Pfeile für Regler und Karten, M für den Stadtplan, T für die Tasche', async ({ page }) => {
    test.setTimeout(420000);
    await durchspiel(page, 'tastatur');
  });

  test.describe('Telefon quer (750×342)', () => {
    test.use({ viewport: { width: 750, height: 342 }, hasTouch: true });
    test('mit dem Finger: der ganze Akt lässt sich antippen', async ({ page }) => {
      test.setTimeout(420000);
      await durchspiel(page, 'tipp');
    });
  });
});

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
  const B = [...ov.querySelectorAll('button, input, select, [role="button"], [tabindex="0"]')].filter(b => b.getBoundingClientRect().width > 0);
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
