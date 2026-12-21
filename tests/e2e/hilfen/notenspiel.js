/* Hilfe für die Browser-Tests des Notenspiels (Werkstattseite und Fenster im Spiel): spielt die laufende Runde mit synthetischen Eingaben genau auf den Noten.
   Sie liest den Prüfhaken window.__takt des Kerns (ansicht/notenspiel/kern.js): jetzt() ist die Spielzeit, noten die Noten der Runde, runde.versatz der Ausgleich des Geräts.
   art 'tastatur' drückt Leertaste (ein Knopf), F und J (Tamburin) bzw. die Taste des Tonknopfs (Flöte mit Tonhöhen) auf dem Dokument, art 'zeiger' löst pointerdown und pointerup auf den Knöpfen des Instruments aus.
   Köpfe ohne Druck (n.nur: Lauf, Haltebogen) werden übergangen.
   falsch: Liste von Notennummern, bei denen ein falscher Knopf gedrückt wird (Tonhöhen-Stufen: der nächsthöhere, beim höchsten der nächsttiefere).
   Rückgabe, sobald die Runde zu Ende ist (der Kern hat sie beendet) oder nach grenze Millisekunden. */
async function spieleRunde(page, { art = 'tastatur', grenze = 120000, auslassen = 0, falsch = [] } = {}) {
  return page.evaluate(({ art, grenze, auslassen, falsch }) => new Promise((fertig) => {
    const T = window.__takt, offen = new Map(), erledigt = new Set(), t0 = performance.now();
    const knoepfe = () => [...document.querySelectorAll('.ns-knopf')];
    const knopfVon = (n) => {
      if (!T.runde.th || !falsch.includes(n.i)) return n.knopf;
      const z = T.runde.th.knoepfe.length; return n.knopf < z - 1 ? n.knopf + 1 : n.knopf - 1;
    };
    const tasten = (n) => (T.runde.th ? T.runde.th.knoepfe[knopfVon(n)].taste : T.runde.inst === 'tamburin' ? (n.knopf ? 'KeyJ' : 'KeyF') : 'Space');
    const runter = (n, i) => {
      if (art === 'tastatur') document.dispatchEvent(new KeyboardEvent('keydown', { code: tasten(n), bubbles: true }));
      else knoepfe()[knopfVon(n)].dispatchEvent(new PointerEvent('pointerdown', { pointerId: 100 + i, bubbles: true, button: 0, isPrimary: true }));
    };
    const hoch = (n, i) => {
      if (art === 'tastatur') document.dispatchEvent(new KeyboardEvent('keyup', { code: tasten(n), bubbles: true }));
      else knoepfe()[knopfVon(n)].dispatchEvent(new PointerEvent('pointerup', { pointerId: 100 + i, bubbles: true, button: 0, isPrimary: true }));
    };
    const schritt = () => {
      if (T.phase === 'ruhe' || performance.now() - t0 > grenze) { for (const [i, n] of offen) hoch(n, i); return fertig(T.phase); }
      if (T.phase === 'lauf') {
        const g = T.jetzt(), v = (T.runde.versatz || 0) / 1000, noten = T.noten;
        noten.forEach((n, i) => {
          if (erledigt.has(i) || n.nur) return; // Töne eines Laufs und zweite Köpfe gebundener Töne verlangen keinen Druck
          if (!offen.has(i) && g >= n.t + v) { if (auslassen && i % auslassen === 0) { erledigt.add(i); return; } runter(n, i); offen.set(i, n); }
        });
        for (const [i, n] of offen) if (g >= n.t + v + (n.kurz ? 0.07 : Math.max(0.08, n.d * 0.9))) { hoch(n, i); offen.delete(i); erledigt.add(i); }
      }
      requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  }), { art, grenze, auslassen, falsch });
}
module.exports = { spieleRunde };

/* Einstimmen mit synthetischen Drücken (Werkstatt, Kern mit Einstimmen): wartet, bis das Einstimmen läuft, und drückt auf jeden Platz zur Zeit des Schlags
   plus der künstlichen Verzögerung (verz, ms) plus der Abweichung aus abweichung (ms, reihum). falsch: Nummern der Plätze (ab 0), auf denen ein falscher Knopf gedrückt wird;
   auslassen: Nummern der Plätze, auf denen nichts gedrückt wird. Rückgabe, sobald das Einstimmen vorbei ist (der Kern wechselt zu „Bereit“) oder nach grenze Millisekunden. */
async function stimmeEin(page, { verz = 0, abweichung = [0], falsch = [], auslassen = [], grenze = 60000 } = {}) {
  return page.evaluate(({ verz, abweichung, falsch, auslassen, grenze }) => new Promise((fertig) => {
    const T = window.__takt, t0 = performance.now(); let platzNr = 0, letzter = null, gestartet = false;
    const taste = (U, k) => (U.th ? U.th.knoepfe[k].taste : U.inst === 'tamburin' ? (k ? 'KeyJ' : 'KeyF') : 'Space');
    const druecke = (U, k) => {
      const code = taste(U, k);
      document.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
      setTimeout(() => document.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })), 60);
    };
    const schritt = () => {
      const U = T.uebung;
      if (performance.now() - t0 > grenze) return fertig('grenze');
      if (U && U.art === 'einstimmen') gestartet = true;
      if (gestartet && (!U || U.art !== 'einstimmen')) return fertig('vorbei');
      if (U && U.art === 'einstimmen' && U.z2 && !U.z2.fertig) {
        const z = U.z2, schluessel = z.pos + '/' + z.b0;
        if (schluessel !== letzter) { letzter = schluessel; platzNr = z.pos + z.verpasst; }
        const nr = platzNr, ziel = U.T0 + (z.b0 + 1) * z.schlag + verz / 1000 + abweichung[z.pos % abweichung.length] / 1000;
        if (T.uhr() >= ziel && !U.gedrueckteStelle?.[schluessel]) {
          U.gedrueckteStelle = Object.assign(U.gedrueckteStelle || {}, { [schluessel]: true });
          if (auslassen.includes(nr)) { /* nichts drücken */ }
          else { const soll = z.reihe[z.pos], n = U.liste.length; druecke(U, falsch.includes(nr) ? (soll + 1) % Math.max(2, n) : soll); }
        }
      }
      requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  }), { verz, abweichung, falsch, auslassen, grenze });
}
module.exports.stimmeEin = stimmeEin;

/* Drehorgel (Kurbeln im Takt, Werkstatt): kurbelt mit synthetischen Drücken der Pfeiltasten (oder auf den Knöpfen, art 'zeiger').
   Jeder Druck steht in plan: {warte (s seit dem vorigen Druck), knopf (Nummer der Stellung, Standard: der Knopf, den die Uhr dieses Schlags verlangt), schlag (Nummer des Schlags der Uhr des Tests, Standard: der nächste)}.
   Schlag nummeriert die Uhr des Tests (nicht der Zähler der Orgel), so wie ein Kind weiterzählt, auch wenn es einmal nichts gedrückt hat.
   Rückgabe: Liste {i, t (ms), rate (Abspielrate der Orgel unmittelbar vor dem Druck), k (Zähler der Orgel vor dem Druck), laeuft} und zum Schluss der Zustand.
   Hat die Liste ein Feld abtast (ms), wird die Rate zusätzlich alle abtast Millisekunden gelesen (Verlauf in verlauf). */
async function kurbeln(page, { plan, art = 'tastatur', abtast = 0, nachher = 0 }) {
  return page.evaluate(({ plan, art, abtast, nachher }) => new Promise((fertig) => {
    const T = window.__takt, Ta = T.api, CODES = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], spur = [], verlauf = [], t0 = performance.now();
    const K = () => T.kurbel, rate = () => { const k = K(); return k && k.L ? k.L.zr : null; };
    let i = 0, schlag = 0;
    const abtasten = abtast ? setInterval(() => verlauf.push({ t: Math.round(performance.now() - t0), rate: rate(), laeuft: K() && K().L ? K().L.laeuft : null, pos: K() && K().L ? K().L.pos : null }), abtast) : null;
    const drueck = () => {
      const k = K();
      if (!k || i >= plan.length) { setTimeout(() => { if (abtasten) clearInterval(abtasten); fertig({ spur, verlauf, ende: k ? { art: k.art, k: k.L && k.L.k, serie: k.L && (k.L.s ? k.L.s.serie : 0), sauber: k.L && k.L.s && k.L.s.sauber, spruenge: k.L && k.L.spruenge } : null }); }, nachher); return; }
      const p = plan[i]; if (p.schlag !== undefined) schlag = p.schlag; const kn = p.knopf !== undefined ? p.knopf : Ta.kurbelKnopf(schlag, k.plan, k.c.richtung);
      spur.push({ i, t: Math.round(performance.now() - t0), rate: rate(), k: k.L ? k.L.k : null, laeuft: k.L ? k.L.laeuft : null, knopf: kn });
      if (art === 'tastatur') { document.dispatchEvent(new KeyboardEvent('keydown', { code: CODES[kn], bubbles: true })); setTimeout(() => document.dispatchEvent(new KeyboardEvent('keyup', { code: CODES[kn], bubbles: true })), 40); }
      else { const b = document.querySelectorAll('.ns-kb')[kn]; b.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 200 + i, bubbles: true, button: 0, isPrimary: true })); setTimeout(() => b.dispatchEvent(new PointerEvent('pointerup', { pointerId: 200 + i, bubbles: true, button: 0, isPrimary: true })), 40); }
      i++; schlag++;
      const n = plan[i]; setTimeout(drueck, n ? n.warte * 1000 : 0);
    };
    setTimeout(drueck, plan[0].warte * 1000);
  }), { plan, art, abtast, nachher });
}
/* Plan aus Abständen (Sekunden), der erste Druck zur Zeit 0: gleich viele Drücke wie Abstände */
const planAus = (abstaende) => abstaende.map((a, i) => ({ warte: i === 0 ? 0 : a }));
module.exports.kurbeln = kurbeln;
module.exports.planAus = planAus;

/* Drehorgel, Art „fest“: drückt zu den Schlägen der laufenden Musik (Uhr des AudioContext, Schläge in kurbel.L.fz.beats) plus dem Versatz des Geräts und einer Abweichung (ms).
   aus: Nummern der Schläge ohne Druck; falsch: {Schlag: Knopf}; abweichung: ms (Zahl oder Funktion des Schlags). Rückgabe, sobald die Orgel fertig ist (kurbel ist null) oder nach grenze ms. */
async function kurbelnFest(page, { aus = [], falsch = {}, abweichung = 0, grenze = 60000, nur = null } = {}) {
  return page.evaluate(({ aus, falsch, abweichung, grenze, nur }) => new Promise((fertig) => {
    const T = window.__takt, CODES = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], t0 = performance.now(), getan = new Set(), spur = [];
    const schritt = () => {
      const K = T.kurbel;
      if (!K || performance.now() - t0 > grenze) return fertig({ spur, ende: !K });
      if (K.L && K.L.fz) {
        const now = T.uhr(), v = K.versatz / 1000, b = K.L.fz.beats;
        for (let k = 0; k < b.length; k++) {
          if (getan.has(k) || (nur !== null && k >= nur)) continue;
          const abw = (typeof abweichung === 'function' ? abweichung(k) : abweichung) / 1000;
          if (now >= b[k] + v + abw) {
            getan.add(k);
            if (!aus.includes(k)) {
              const kn = falsch[k] !== undefined ? falsch[k] : T.api.kurbelKnopf(k, K.plan, K.c.richtung);
              spur.push({ k, knopf: kn, t: now - b[k] });
              document.dispatchEvent(new KeyboardEvent('keydown', { code: CODES[kn], bubbles: true }));
              setTimeout(() => document.dispatchEvent(new KeyboardEvent('keyup', { code: CODES[kn], bubbles: true })), 40);
            }
          }
        }
      }
      requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  }), { aus, falsch, abweichung, grenze, nur });
}
module.exports.kurbelnFest = kurbelnFest;

/* Der Anfang einer Melodie, wie ihn die kleinen Ansichten zeigen (Notizbuch, Notenpult, „Welches Stück passt?“): die ersten m.anfang Takte (Takt.notenAnfang); ohne anfang die ganze Melodie.
   toene = Noten ohne Pausen (so viele Köpfe stehen im Bild), pausen = Pausen, beschriftung = aria-label des Notenbilds („Notenbild Marsch im 4/4-Takt, 14 Noten, 11 Pausen“). */
function anfangVon(m, mitName = true) {
  const T = require('../../../ansicht/notenspiel/rein.js'), l = T.notenAnfang(m.noten, m.takt, m.anfang);
  const toene = l.filter((n) => n[0] !== 'r').length, pausen = l.length - toene;
  return { noten: l, toene, pausen, beschriftung: `Notenbild ${mitName ? m.name + ' ' : ''}im ${m.takt}-Takt, ${toene} Noten${pausen ? `, ${pausen} ${pausen === 1 ? 'Pause' : 'Pausen'}` : ''}` };
}
module.exports.anfangVon = anfangVon;


/* Die Bahn im Lauf messen (Breite nach der kürzesten Note, Auftrag „Platz und Zählen“): liest die Lage der Zeichenfläche (window.__takt.lage: A, xk, pps, Takte voraus) und die Köpfe der laufenden Runde.
   Rückgabe {A, pps, taktBreite, takteVoraus, kreis (Radius in Pixeln), druck (Zahl der Köpfe, die man drückt), kleinsterAbstand (Pixel zwischen zwei Drücken), amMeisten (die größte Zahl von Drücken, deren Mitte
   zugleich im Kreis liegt, über den ganzen Lauf in Schritten von 5 ms), beruehrt (größte Zahl zugleich den Kreis berührender Köpfe), beruehrtMs (Zeit, die ein Kopf den Kreis berührt, in Millisekunden), ueberschneidungen (Prüfung der Zeichenkästen)}. */
async function messeBahn(page) {
  return page.evaluate(() => {
    const T = window.__takt, S = T.runde, R = S.R, L = T.lage, druck = R.noten.filter((n) => !n.nur), rr = L.A * Takt.kreisRadiusA(1), hw = Takt.KOPF_SK * 1.18 / 2 * L.A;
    let amMeisten = 0, beruehrt = 0;
    for (let g = -2 * R.vor; g <= R.ende + 1; g += 0.005) {
      let c = 0, b = 0;
      for (const n of druck) { const d = Math.abs(n.t - g) * L.pps; if (d < rr) c++; if (d < rr + hw) b++; }
      if (c > amMeisten) amMeisten = c; if (b > beruehrt) beruehrt = b;
    }
    let klein = Infinity; for (let i = 1; i < druck.length; i++) klein = Math.min(klein, (druck[i].t - druck[i - 1].t) * L.pps);
    const o = { w: L.w, h: L.h, G: NOTENSCHRIFT.glyphen, perk: false, knoepfe: 1, namen: null, silben: L.zaehlen ? R.vorSilben.concat(R.silben) : null, p: L.ppsA, cyA: L.cyA, hA: L.hA };
    const P = Takt.bahnPruefung(R, o);
    return { A: L.A, pps: L.pps, taktBreite: L.pps * R.vor, takteVoraus: L.bahn.takteVoraus, zaehlzeitenVoraus: L.bahn.zaehlzeitenVoraus, kreis: rr, druck: druck.length, kleinsterAbstand: klein, amMeisten, beruehrt, beruehrtMs: Math.round(2 * (rr + hw) / L.pps * 1000), ueberschneidungen: P.ueberschneidungen.map((u) => u.a.art + '+' + u.b.art) };
  });
}
module.exports.messeBahn = messeBahn;
/* Welche Texte die Zeichenfläche des Notenspiels schreibt (fillText): Spion vor der Runde setzen, später die Texte seit dem letzten Löschen lesen */
const spionTexte = (page) => page.evaluate(() => {
  if (window.__texte) { window.__texte.clear(); return; }
  window.__texte = new Set(); const f = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { window.__texte.add(String(t)); return f.call(this, t, ...a); };
});
const gelesenTexte = (page) => page.evaluate(() => [...window.__texte]);
module.exports.spionTexte = spionTexte;
module.exports.gelesenTexte = gelesenTexte;

/* Drehorgel im Spiel (Fenster mit Kurbeln im Takt): geht durch Angebot, Einkurbeln und Bereit bis zum Lauf. Das Einkurbeln ist beim ersten Mal nicht zu überspringen (acht Schläge, rund 12 Sekunden);
   wer die Merkzeichen vorher setzt (merkeKurbel), sieht „Schon eingekurbelt“ und ist sofort durch. Rückgabe, sobald der Lauf bereit ist (window.__takt.kurbel.L).
   Voraussetzung: das Fenster ist offen. */
async function merkeKurbel(page, { kennen = true, einstimmen = 1 } = {}) {
  await page.evaluate(({ kennen, einstimmen }) => {
    const k = 'nuss-werkstatt-takt', s = JSON.parse(localStorage.getItem(k) || '{}');
    if (kennen) Takt.kennenMerken(s, 'drehorgel', 1);
    if (einstimmen) s.einstimmen = Object.assign(s.einstimmen || {}, { drehorgel: einstimmen });
    localStorage.setItem(k, JSON.stringify(s));
  }, { kennen, einstimmen });
}
async function kurbelBisLauf(page, { grenze = 30000 } = {}) {
  const aktion = (id) => page.locator(`.ov2.notenspiel [data-aktion="${id}"]`);
  await page.waitForFunction(() => window.__takt && window.__takt.kurbel, null, { timeout: grenze });
  const art = () => page.evaluate(() => (window.__takt.kurbel ? window.__takt.kurbel.art : null));
  for (let i = 0; i < 80; i++) {
    const a = await art();
    if (a === 'lauf') break;
    if (a === 'angebot') await aktion('gleich').click();
    else if (a === 'einkurbeln' && (await aktion('schon').count())) await aktion('schon').click();
    else if (a === 'bereit') await aktion('los').click();
    await page.waitForTimeout(250);
  }
  await page.waitForFunction(() => window.__takt.kurbel && window.__takt.kurbel.L, null, { timeout: grenze });
}
module.exports.merkeKurbel = merkeKurbel;
module.exports.kurbelBisLauf = kurbelBisLauf;

/* Kennenlernen und Einstimmen im Spiel (Fenster des Notenspiels): Die Tests der Runden wollen gleich spielen. merkeUebung setzt die Merkzeichen, die ein Kind nach dem ersten Mal hat
   (kennen je Instrument und Stufe, einstimmen je Instrument, die Frage nach dem Tippen im Takt gestellt): dann bietet der Kern kein Kennenlernen an, das Einstimmen hat „Schon eingestimmt“.
   ueberUebung geht von „Los“ im Fenster bis zur laufenden Runde: Angebot „Gleich spielen“, Einstimmen „Schon eingestimmt“, Bereit „Los“. Rückgabe: die Phase der Runde. */
async function merkeUebung(page) {
  await page.evaluate(() => {
    const k = 'nuss-werkstatt-takt', s = JSON.parse(localStorage.getItem(k) || '{}');
    for (const ins of Object.keys(Takt.INSTRUMENTE)) for (const st of [1, 2, 3, 4]) Takt.kennenMerken(s, ins, st);
    s.einstimmen = Object.assign({}, s.einstimmen, ...Object.keys(Takt.INSTRUMENTE).map((i) => ({ [i]: 1 })));
    s.metronomGefragt = true;
    s.oboe = true;   // das a der Oboe (Ersatz: Flöte a4) kommt nur beim allerersten Einstimmen
    localStorage.setItem(k, JSON.stringify(s));
  });
}
async function ueberUebung(page, { grenze = 30000 } = {}) {
  const t0 = Date.now(), aktion = (id) => page.locator(`.ov2.notenspiel [data-aktion="${id}"]`);
  while (Date.now() - t0 < grenze) {
    const z = await page.evaluate(() => ({ u: window.__takt && window.__takt.uebung ? window.__takt.uebung.art : null, p: window.__takt ? window.__takt.phase : 'ruhe' }));
    if (!z.u && z.p !== 'ruhe') return z.p;
    if (z.u === 'angebot' && (await aktion('gleich').count())) await aktion('gleich').click();
    else if (z.u === 'einstimmen' && (await aktion('schon').count())) await aktion('schon').click();
    else if (z.u === 'bereit' && (await aktion('los').count())) {
      // die Töne und Klicks des Kennenlernens und Einstimmens sollen nicht in die Zählungen der Runde geraten (window.__takt.toene und klicks zählen vom Erzeugen des Kerns an)
      await page.evaluate(() => { window.__takt.toene.length = 0; window.__takt.klicks.length = 0; });
      await aktion('los').click();
    }
    await page.waitForTimeout(120);
  }
  throw new Error('die Runde beginnt nicht: ' + JSON.stringify(await page.evaluate(() => window.__takt && window.__takt.uebung ? window.__takt.uebung.art : 'keine Übung')));
}
module.exports.merkeUebung = merkeUebung;
module.exports.ueberUebung = ueberUebung;

/* Drehorgel im Fenster (Durchspiel): die Merkzeichen setzen, durch Angebot, Einkurbeln und Bereit bis zum Lauf, alle Takte gleichmäßig kurbeln, das Ergebnis abwarten und das Fenster schließen */
async function spieleKurbelFenster(page) {
  await merkeKurbel(page);
  await kurbelBisLauf(page);
  const [I, n] = await page.evaluate(() => [window.__takt.kurbel.I, window.__takt.kurbel.nT]);
  await kurbeln(page, { plan: planAus(Array(n).fill(I)), nachher: 3500 });
  const zu = page.locator('.ov2.notenspiel .nsblatt [data-a="zu"]');
  await zu.first().waitFor({ timeout: 10000 });
  await zu.first().click();
}
module.exports.spieleKurbelFenster = spieleKurbelFenster;
