const { defineConfig } = require('@playwright/test');
const crypto = require('node:crypto');
/* Ende-zu-Ende-Tests im Browser.
   Der Port hängt vom Ordner ab, damit zwei Arbeitsordner (zwei Sitzungen) nie denselben Testserver teilen.
   Reduzierte Bewegung: Die Figur springt, Rahmen pulsieren nicht, Klicks sind stabil. */
const port = 8100 + (parseInt(crypto.createHash('md5').update(__dirname).digest('hex').slice(0, 4), 16) % 800);
module.exports = defineConfig({
  testDir: 'tests/e2e',
  timeout: 90000,
  use: { baseURL: `http://127.0.0.1:${port}`, viewport: { width: 1000, height: 560 }, contextOptions: { reducedMotion: 'reduce' } },
  webServer: { command: `python3 -m http.server ${port} --bind 127.0.0.1`, url: `http://127.0.0.1:${port}/index.html`, reuseExistingServer: false },
});
