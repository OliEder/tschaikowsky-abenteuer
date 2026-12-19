const { defineConfig } = require('@playwright/test');
const crypto = require('node:crypto');
/* Ende-zu-Ende-Tests im Browser.
   Der Port hängt vom Ordner ab, damit zwei Arbeitsordner (zwei Sitzungen) nie denselben Testserver teilen.
   Reduzierte Bewegung: Die Figur springt, Rahmen pulsieren nicht, Klicks sind stabil. */
const port = 8100 + (parseInt(crypto.createHash('md5').update(__dirname).digest('hex').slice(0, 4), 16) % 800);
module.exports = defineConfig({
  testDir: 'tests/e2e',
  timeout: 90000,
  /* Die Zahl der Tests je Datei steht am Ende des Laufs (tests/e2e/hilfen/zaehler.js). */
  reporter: [['list'], ['./tests/e2e/hilfen/zaehler.js']],
  /* Stumm: Die Tests laufen auf dem Rechner des Auftraggebers; ohne --mute-audio kämen Musik und Klicks der Tests aus seinen Lautsprechern. */
  use: { baseURL: `http://127.0.0.1:${port}`, viewport: { width: 1000, height: 560 }, contextOptions: { reducedMotion: 'reduce' }, launchOptions: { args: ['--mute-audio'] } },
  /* Zwei Teile: „kurz“ (alle Dateien außer den langen Durchspielen) und „durchspiel“ (durchspiel-akt1 bis -akt4: je ein ganzer Akt mit Maus, Tastatur und Finger, Zeitgrenze bis 600 s).
     Getrennt, damit die Durchspiele nicht mit den vielen kurzen Tests um die Zeit streiten; Aufruf: npm run test:e2e:kurz, test:e2e:durchspiel. */
  projects: [
    { name: 'kurz', testIgnore: /durchspiel-akt\d\.spec\.js$/ },
    { name: 'durchspiel', testMatch: /durchspiel-akt\d\.spec\.js$/ },
  ],
  webServer: { command: `python3 -m http.server ${port} --bind 127.0.0.1`, url: `http://127.0.0.1:${port}/index.html`, reuseExistingServer: false },
});
