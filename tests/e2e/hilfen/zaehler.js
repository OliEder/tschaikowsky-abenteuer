/* Berichtet am Ende des Laufs je Testdatei: Zahl der Tests, grün, rot, übersprungen und die Zeit (Summe der Tests, nicht die Wanduhr),
   damit die Integration je Bereich sieht, was rot ist. Wird in playwright.config.js als Reporter eingetragen. */
const path = require('path');
class Zaehler {
  constructor() { this.dateien = new Map(); this.start = Date.now(); }
  onBegin(config) { this.wurzel = config.rootDir; }
  onTestEnd(test, result) {
    const d = path.relative(this.wurzel, test.location.file);
    const z = this.dateien.get(d) || { n: 0, ok: 0, rot: 0, aus: 0, ms: 0 };
    this.dateien.set(d, z);
    z.n++; z.ms += result.duration;
    if (result.status === 'skipped') z.aus++;
    else if (result.status === test.expectedStatus) z.ok++;
    else z.rot++;
  }
  onEnd() {
    const zeilen = [...this.dateien.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1);
    const breit = Math.max(5, ...zeilen.map(([d]) => d.length));
    const f = (t, n) => String(t).padStart(n);
    const out = ['', `${'Datei'.padEnd(breit)}  Tests  grün   rot  aus   Zeit`];
    const s = { n: 0, ok: 0, rot: 0, aus: 0, ms: 0 };
    for (const [d, z] of zeilen) {
      out.push(`${d.padEnd(breit)}  ${f(z.n, 5)}  ${f(z.ok, 4)}  ${f(z.rot, 4)}  ${f(z.aus, 3)}  ${f(Math.round(z.ms / 1000), 4)} s${z.rot ? '   <-- ROT' : ''}`);
      for (const k of Object.keys(s)) s[k] += z[k];
    }
    out.push(`${'zusammen'.padEnd(breit)}  ${f(s.n, 5)}  ${f(s.ok, 4)}  ${f(s.rot, 4)}  ${f(s.aus, 3)}  ${f(Math.round(s.ms / 1000), 4)} s (Wanduhr ${Math.round((Date.now() - this.start) / 1000)} s)`);
    console.log(out.join('\n'));
  }
  printsToStdio() { return false; }
}
module.exports = Zaehler;
