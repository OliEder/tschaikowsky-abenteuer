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

/* Die Fassungen aller Stücke in der Form, die der Katalog bekommt (takt, noten = einfach und lang, profi:{noten} = Original, lang, takte, tonart), bis der Katalog sie selbst hat:
   gebaut aus der Partitur wie auf der Seite werkstatt/fassungen/. fassungenEinsetzen schreibt sie im Browser in KATALOG.melodien (nur für diese Seite, nur im Speicher). */
function katalogFassungen() {
  const wurzel = require('node:path').join(__dirname, '../../..');
  const F = require(wurzel + '/werkstatt/fassungen/rein.js'), { KATALOG } = require(wurzel + '/raeume.js'), LANG = require(wurzel + '/werkstatt/puzzle/noten.js'),
    ZEITEN = require(wurzel + '/audio/stuecke/zeiten.json').dateien, aus = {};
  for (const def of F.STUECKE) {
    const b = F.bauen(def, { KATALOG, LANG, ZEITEN }, 'lang'), o = b.original, ein = b.einfach || o;
    aus[def.id] = { takt: o.takt, noten: ein.noten, profi: { noten: o.noten }, takte: o.takte, tonart: o.tonart, anfang: 2 };
  }
  return aus;
}
async function fassungenEinsetzen(page, ids) {
  const alle = katalogFassungen(), wahl = {};
  for (const id of ids || Object.keys(alle)) wahl[id] = alle[id];
  await page.evaluate((d) => { for (const [id, f] of Object.entries(d)) Object.assign(KATALOG.melodien[id], f); }, wahl);
  return wahl;
}
module.exports.katalogFassungen = katalogFassungen;
module.exports.fassungenEinsetzen = fassungenEinsetzen;
