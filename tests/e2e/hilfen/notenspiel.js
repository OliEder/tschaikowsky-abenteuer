/* Hilfe für die Browser-Tests des Notenspiels (Werkstattseite und Fenster im Spiel): spielt die laufende Runde mit synthetischen Eingaben genau auf den Noten.
   Sie liest den Prüfhaken window.__takt des Kerns (ansicht/notenspiel/kern.js): jetzt() ist die Spielzeit, noten die Noten der Runde, runde.versatz der Ausgleich des Geräts.
   art 'tastatur' drückt Leertaste (ein Knopf), F und J (Tamburin) bzw. die Taste des Tonknopfs (Flöte mit Tonhöhen) auf dem Dokument, art 'zeiger' löst pointerdown und pointerup auf den Knöpfen des Instruments aus.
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
          if (erledigt.has(i)) return;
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
