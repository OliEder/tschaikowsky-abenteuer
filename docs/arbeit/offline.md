# Strang offline

Stand: Aufgaben O1 bis O5 sind erledigt. Paketliste (`tools/paket.js`), Service Worker (`sw.js`), Seite (`offline.js`) und Musikpaket sind fertig. 14 Unit-Tests und 2 Browser-Tests sind grün. Der Weg über das Musikpaket wurde bei der Prüfung mit Testdateien in Chromium gespielt (Laden, Abbruch, Fortsetzen, Teilantworten ohne Netz). Safari und ein echtes iPad sind noch nicht geprüft.
Plan: `docs/superpowers/plans/2026-12-13-spielwelt-04-offline.md`. Meine Dateien: Tabelle in `AGENTS.md`.

## Nächster Schritt
Warten auf die Zusammenführung durch den Auftraggeber. Danach auf einem iPad prüfen: Offline-Speicher nach einigen Tagen, Home-Bildschirm, Teilantworten für Audio in Safari.

## Blockiert durch
Nichts.

## Wünsche an andere Stränge
Strang medien: ganze Stücke als `audio/nk/ganz/<id>.mp3` ablegen (gleiche Namen wie die Ausschnitte in `audio/nk/`). Danach `npm run paket`.
Auftraggeber: Beim Zusammenführen die `?v=`-Zahlen der Skripte in `index.html` hochzählen und `npm run paket` ausführen.

## Notizen
- `paket.json` und die erste Zeile von `sw.js` sind erzeugt. Nach jeder Änderung an Code, Bildern oder Aufnahmen `npm run paket`, nach einem Merge neu erzeugen statt Konflikte aufzulösen. Auf `localhost` ist der Service Worker aus, mit `?sw=1` an.
- Bekannt und bewusst offen: Die einmalige Frage nach den ganzen Stücken hat keinen Fokus und kein Escape; `?sw=0` zum Ausschalten auf localhost fehlt; scheitert das Musikpaket schon bei der ersten Datei, erscheint kein Hinweistext.
- Eine neue Version wird erst beim nächsten Start aktiv (kein `skipWaiting`). Die Seite zeigt dazu unter „Info" einen Hinweis.
