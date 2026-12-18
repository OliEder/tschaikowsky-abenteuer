# Tschaikowski und der Nussknacker – Musik-Abenteuer

Ein Point-and-Click-Lernspiel für den Musikunterricht der 4. Klasse an einer bayerischen Grundschule.

**Spielen:** https://olieder.github.io/tschaikowsky-abenteuer/

<!-- stand:anfang -->
<!-- Erzeugt mit `npm run doku` (tools/stand.js). Nicht von Hand ändern, nach einem Merge neu erzeugen. -->
**Stand dieses Branches:** Version 0.23.0-alpha vom 18.12.2026 · 24 Räume der Spielwelt · freigegeben: Akt 1 „Ankunft und Auftrag“, Akt 2 „Durch den Schnee ins Süßigkeitenreich“, Akt 3 „Im Reich der Süßigkeiten“, Akt 4 „Orchester und Uraufführung“ · noch gesperrt: keine
<!-- stand:ende -->

- Die Rahmenhandlung mit Zeitreise und Maus ist erfunden. Quellen zu den Fakten stehen in der App unter „Info“.
- Eine Geschichte mit Rätseln und kleinen Spielen, alle Texte vertont (KI-Stimmen). Unter „Üben“ gibt es alles auch ohne Geschichte.
- Musik: kurze Ausschnitte der gemeinfreien Aufnahme der Nussknacker-Suite (National Symphony Orchestra of London, Stanford Robinson, Decca), [Wikimedia Commons](https://commons.wikimedia.org/).
- Instrumente: Ausschnitte von Wikimedia Commons und Einzeltöne aus [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (CC0). Urheber und Lizenzen stehen in `data.js` (`CREDITS`) und in der App unter „Info“. Ausschnitte aus CC-BY-SA-Aufnahmen stehen unter derselben Lizenz.
- Gespielt wird im Querformat. Hochkant erscheint ein Hinweis mit dem Ausweg „Trotzdem spielen“.
- Dialoge laufen von selbst weiter. Tippen überspringt, ⏸ hält an, 🔁 wiederholt. Unter „Info“ lässt sich das Weiterlaufen abschalten und „Spiele langsamer“ einschalten.
- Barrierefreiheit ist noch nicht vollständig geprüft; die Hörspiele sind ohne Gehör nicht lösbar.
- Die Illustrationen und Figuren sind KI-erzeugt.
- Keine Anmeldung, kein Tracking, keine Cookies. Der Spielstand bleibt auf dem Gerät.

## Entwickeln

`npm install` (einmal), `npm test`, dann `python3 -m http.server` im Ordner starten. Browser-Tests: `npm run test:e2e`. Stand in `STATUS.md`, Aufbau und Tests in `docs/superpowers/specs/`, Herkunft und Zuschnitt der Medien in `docs/medien.md`.
