/* Sprachaufnahmen: Das Spiel fragt die Datei nach Sprecher und Text ab (aufnahme.js, speak() in app.js), für jede gesprochene Zeile dieselbe, die das Werkzeug kennt. */
const { test, expect } = require('@playwright/test');
const { anfangsszeneDurchspielen } = require('./hilfen/basis.js');
const { aufnahmeSchluessel } = require('../../aufnahme.js');
const WELT_DATEN = require('../../raeume.js');

/* alle Zeilen „X|Text“ der Spielwelt → Schlüssel → Sprecher */
const zeilen = new Map();
(function sammle(x) {
  if (typeof x === 'string') { const m = x.match(/^([A-Z][A-Z0-9]?)\|([\s\S]+)$/); if (m) zeilen.set(aufnahmeSchluessel(m[1], m[2]), m[1]); }
  else if (Array.isArray(x)) x.forEach(sammle);
  else if (x && typeof x === 'object') Object.values(x).forEach(sammle);
})(WELT_DATEN);

/* mit Ton (die Tests sind stumm: --mute-audio), ganz neues Spiel */
async function mitTonNeu(page) {
  await page.goto('/index.html');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: false })); });
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('[data-sp="maedchen"]').click();
  await page.locator('#sc').waitFor();
}

test.describe('Sprachaufnahmen nach Sprecher und Text', () => {
  test('speak() setzt die Datei aus Sprecher und Text; ohne Sprecher spricht die Erzählerin', async ({ page }) => {
    await mitTonNeu(page);
    const src = (text, sprecher) => page.evaluate(([t, s]) => { speak(t, null, s); return vo.src; }, [text, sprecher]);
    const t = 'Um Mitternacht kommt der Kampf, und ganz am Ende reist der Prinz mit Clara durch den Schnee.';
    expect(await src(t, 'B')).toMatch(new RegExp('/' + aufnahmeSchluessel('B', t) + '\\.mp3$'));
    expect(await src(t, 'K')).toMatch(new RegExp('/' + aufnahmeSchluessel('K', t) + '\\.mp3$'));
    expect(aufnahmeSchluessel('B', t)).not.toBe(aufnahmeSchluessel('K', t));
    expect(await src(t)).toMatch(new RegExp('/' + aufnahmeSchluessel('E', t) + '\\.mp3$'));
    /* wiederholen („nochmal hören“) behält den Sprecher */
    await page.evaluate(([t]) => { speak(t, null, 'P'); voText = t; }, [t]);
    await page.evaluate(() => { vo.removeAttribute('src'); const f = voText, s = voSp; speak(f, undefined, s); });
    expect(await page.evaluate(() => vo.src)).toMatch(new RegExp('/' + aufnahmeSchluessel('P', t) + '\\.mp3$'));
  });

  test('die Anfangsszene fragt für jede Zeile die Aufnahme mit Sprecher und Text ab, und die Dateien sind da', async ({ page }) => {
    const angefragt = [], antworten = new Map();
    page.on('request', r => { const m = r.url().match(/audio\/vo\/([0-9a-f]{8})\.mp3/); if (m) angefragt.push(m[1]); });
    page.on('response', r => { const m = r.url().match(/audio\/vo\/([0-9a-f]{8})\.mp3/); if (m) antworten.set(m[1], r.status()); });
    await mitTonNeu(page);
    await anfangsszeneDurchspielen(page);
    expect(angefragt.length).toBeGreaterThan(10);
    const sprecher = new Set();
    for (const k of new Set(angefragt)) {
      expect(zeilen.has(k), 'Schlüssel ' + k + ' gehört zu keiner Zeile der Spielwelt (Sprecher vergessen?)').toBe(true);
      sprecher.add(zeilen.get(k));
      expect([200, 206], 'Aufnahme ' + k + ' (' + zeilen.get(k) + ')').toContain(antworten.get(k));
    }
    expect(sprecher.size, 'in der Anfangsszene sprechen mehrere Figuren').toBeGreaterThan(1);
  });
});
