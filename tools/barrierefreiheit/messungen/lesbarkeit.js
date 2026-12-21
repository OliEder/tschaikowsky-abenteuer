"use strict";
/* Lesbarkeit der gesprochenen und gezeigten Sätze (3.1.5 Leseniveau AAA; Zielgruppe: Klasse 4, rund 9 bis 10 Jahre) aus docs/drehbuch.md (alle Zeilen des Spiels mit Sprecher).
   Gemessen: Wörter je Satz, Anteil langer Wörter (über 6 Buchstaben), Anteil Wörter mit drei und mehr Silben (Silben genähert über Vokalgruppen) und die 1. Wiener Sachtextformel
   WSTF = 0,1935·MS + 0,1672·SL + 0,1297·IW − 0,0327·ES − 0,875 (MS: % Wörter mit ≥ 3 Silben, SL: mittlere Satzlänge in Wörtern, IW: % Wörter mit > 6 Buchstaben, ES: % einsilbige Wörter;
   Formel nach Bamberger/Vanecek 1984, hier ungeprüft aus dem Gedächtnis angewandt; der Wert ist grob mit einer Schulstufe vergleichbar, das Silbenzählen ist genähert).
   Das ist ein Stichprobenwert, kein Urteil über Verständlichkeit; die Prüfung mit Kindern ersetzt er nicht. */
const fs = require('node:fs');
const path = require('node:path');
module.exports = async function () {
  const md = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'docs', 'drehbuch.md'), 'utf8');
  const zeilen = [];
  for (const l of md.split('\n')) { const m = l.match(/^\s*- `([A-Z]{3}-[^`]+)` \*\*([^*]+):\*\* (.+?)(?: _\(Aufnahme\)_)?\s*$/); if (m) zeilen.push({ id: m[1], wer: m[2], text: m[3] }); }
  const silben = (w) => Math.max(1, (w.toLowerCase().replace(/[^a-zäöüß]/g, '').match(/[aeiouyäöü]+/g) || []).length);
  const woerter = (t) => (t.match(/[A-Za-zÄÖÜäöüß]+/g) || []);
  const saetze = (t) => t.split(/(?<=[.!?…])\s+/).filter(s => woerter(s).length);
  const stat = (arr) => { const a = [...arr].sort((x, y) => x - y); return { mittel: +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(1), median: a[Math.floor(a.length / 2)], p90: a[Math.floor(a.length * 0.9)], max: a[a.length - 1] }; };
  const alleW = []; const satzLaengen = [];
  for (const z of zeilen) for (const s of saetze(z.text)) { const w = woerter(s); satzLaengen.push(w.length); alleW.push(...w); }
  const n = alleW.length, MS = 100 * alleW.filter(w => silben(w) >= 3).length / n, IW = 100 * alleW.filter(w => w.length > 6).length / n, ES = 100 * alleW.filter(w => silben(w) === 1).length / n, SL = satzLaengen.reduce((s, x) => s + x, 0) / satzLaengen.length;
  const wstf = 0.1935 * MS + 0.1672 * SL + 0.1297 * IW - 0.0327 * ES - 0.875;
  const lang = zeilen.filter(z => saetze(z.text).some(s => woerter(s).length > 25)).length;
  const langeWoerter = new Map(); for (const w of alleW) if (w.length >= 14) langeWoerter.set(w, (langeWoerter.get(w) || 0) + 1);
  // Stichprobe: jede 60. Zeile, fest, damit die Prüfung wiederholbar ist
  const probe = zeilen.filter((_, i) => i % 60 === 0).map(z => ({ id: z.id, wer: z.wer, woerterJeSatz: saetze(z.text).map(s => woerter(s).length), text: z.text.slice(0, 220) }));
  const fach = ['Ouvertüre', 'Celesta', 'Divertissement', 'Pizzicato', 'Dissonanz', 'Taktart', 'Synkope', 'Uraufführung', 'Komponist', 'Kontrabass', 'Staccato', 'Legato', 'Crescendo', 'Orchestergraben', 'Dirigent', 'Notenschlüssel'].map(w => ({ wort: w, zeilen: zeilen.filter(z => z.text.includes(w)).length }));
  return { zeilen: zeilen.length, woerter: n, saetze: satzLaengen.length, woerterJeSatz: stat(satzLaengen), anteilLangeWoerterProzent: +IW.toFixed(1), anteilDreiSilbenProzent: +MS.toFixed(1), anteilEinsilbigProzent: +ES.toFixed(1), wienerSachtextformel1: +wstf.toFixed(1), zeilenMitSatzUeber25Woertern: lang, wörterAb14Buchstaben: [...langeWoerter.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15), fachwoerterImText: fach, stichprobe: probe };
};
