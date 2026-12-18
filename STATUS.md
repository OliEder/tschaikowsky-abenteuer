# Tschaikowsky-Abenteuer – Stand

Lern-App zu Tschaikowskis „Nussknacker“ und den Orchesterinstrumenten für den Musikunterricht der 4. Klasse an einer bayerischen Grundschule.

<!-- stand:anfang -->
<!-- Erzeugt mit `npm run doku` (tools/stand.js). Nicht von Hand ändern, nach einem Merge neu erzeugen. -->
**Stand dieses Branches:** Version 0.22.1-alpha vom 18.12.2026 · 24 Räume der Spielwelt · freigegeben: Akt 1 „Ankunft und Auftrag“, Akt 2 „Durch den Schnee ins Süßigkeitenreich“, Akt 3 „Im Reich der Süßigkeiten“, Akt 4 „Orchester und Uraufführung“ · noch gesperrt: keine
<!-- stand:ende -->

## Karte
- Spielen: https://olieder.github.io/tschaikowsky-abenteuer/ (GitHub Pages, Branch `main`, Wurzelordner).
- `data.js` – Inhalt: Kapitel `CH[]` mit Schritten, Instrumente `INSTR`, Tänze `STUECKE`, Fragen `QUIZ`. Koordinaten 160×100.
- `app.js` – Ablauf, Rätsel, Spiele (`GAMES`), Seiten. `index.html` – Gerüst und CSS; die Skripte der Seite stehen in `skripte.json` (Ladereihenfolge); daraus erzeugt `npm run doku` den Skript-Block in `index.html` (`tools/skripte.js`, nie von Hand). Neues Skript anlegen: Datei schreiben (Kopfkommentar: was sie enthält, was sie braucht; auf oberster Ebene nur benutzen, was in der Liste davor steht), in `skripte.json` an der richtigen Stelle eintragen, `npm run doku` und `npm run paket`; das Offline-Paket nimmt alles aus `skripte.json` von selbst auf. `tools/lade.js` lädt dieselbe Liste für Node (`const{RAEUME}=lade(['RAEUME'])`, Tests und Werkzeuge). Die Darstellung liegt in 31 Teilen unter `ansicht/` (Karte unten; Entwurf und Erfahrungen `docs/superpowers/specs/2026-12-17-modularisierung-design.md`).
- Versionsanzeige und Versionierung: Startseite (unten) und Info zeigen „Version <Version> vom <Datum>“. Die Version steht am Link des Stylesheets in `index.html` (`welt.css?v=…`, die einzige Stelle, die man beim Veröffentlichen ändert; `npm run doku` setzt sie in den Skript-Block ein, `tests/check.js` prüft, dass alle `?v=` gleich sind), das Datum steht in `<meta name="stand">`. **Semantische Versionierung seit dem 16.12.2026 (Entscheidung des Auftraggebers): `0.x.y`, bis alle vier Akte fertig sind, dann `1.0.0`.** Neues für die Spielenden (Blatt, Akt, Bedienung): mittlere Zahl hoch, letzte auf 0. Nur Korrekturen: letzte Zahl hoch. **Vorabversionen** tragen den Zusatz `-alpha` (z. B. `0.17.0-alpha`): Etwas Neues ist veröffentlicht, aber noch nicht durchgeprüft (fehlender Durchspiel-Test, fehlende unabhängige Prüfung); ist es geprüft, erscheint dieselbe Zahl ohne Zusatz. Die früheren Versionen 12 bis 15 gelten als 0.12.0 bis 0.15.0; die nächste ist 0.16.0. **Bei jeder Veröffentlichung Version und Datum setzen und in `neuigkeiten.js` oben einen Eintrag schreiben** (neu, besser, bekannt; für Kinder und Eltern formuliert: Die Startseite zeigt ihn nach einem Update einmal als Karte, „Info“ zeigt alle; die Versionszeile führt dorthin), danach den Stand mit `git tag -a v<Version>` kennzeichnen und den Tag mit pushen; `tests/check.js` prüft Form, Gleichheit und Datum. Außerhalb von GitHub Pages (Testserver) hängt die Anzeige „· Entwicklungsstand (Port …)“ an. Testserver im WLAN, solange die Integrationssitzung läuft: Port 8100 liefert den Ordner `.worktrees/integration` (Stand der nächsten Version), Port 8002 den Ordner `.worktrees/ansicht` (neueste Darstellung, kann mitten im Umbau kurz kaputt sein); der Ordner von kern ist allein nicht spielbar. Offline-Paket: `tools/paket.js` nimmt `audio/vo`, `audio/instr`, `audio/nk`, `audio/stuecke`, `audio/spiel` und `img` ins Grundpaket.
- `audio/vo/` eine Datei je Text, Name = Hash (`hash()` in app.js). `audio/instr/`, `audio/nk/` Ausschnitte. Binär, nicht lesen.
- `img/` KI-erzeugte Hintergründe und Porträt, `harfe.svg`.
- `img/fig/` Figuren (KI, Grün freigestellt), `CREDITS` am Ende von `data.js`.
- `tests/check.js`, Entwurf (ARC42, Tests) in `docs/superpowers/specs/`, Medienherkunft in `docs/medien.md`.
- Spielwelt (Umbau zum Adventure): Regeln `welt.js`, Datenprüfung und Lösbarkeitssuche `pruefung.js` (nur Tests), Inhalt `raeume/` (Karte der Dateien unten; `raeume.js` ist nur der Einstieg für Node), Darstellung `ansicht/` (31 Teile, Karte unten; `ansicht.js` ist nur der Einstieg für Node) und `welt.css`, Offline `offline.js`, `sw.js`, `tools/paket.js`, `paket.json` (erzeugt mit `npm run paket`). Regeln für mehrere Sitzungen in `AGENTS.md`, Fahrplan in `ROADMAP.md`, Pläne (Verlauf) in `docs/superpowers/plans/`, Stand je Strang in `docs/arbeit/`.
- Darstellung (`ansicht/`, Strang `ansicht`; Schritt 1 der Modularisierung, 17.12.2026): Wer an einem Bereich arbeitet, liest nur dessen Datei; die große Datei gibt es nicht mehr (`ansicht.js` ist nur der Einstieg für Node, steht nicht in `skripte.json`, wird vom Browser nicht geladen und liegt nicht im Offline-Paket). Jede Datei beginnt mit einem Kopfkommentar (Inhalt, Namen, was beim Laden läuft). Reihenfolge = Ladereihenfolge in `skripte.json`.

| Bereich, Aufgabe | Datei | KB |
|---|---|---|
| Geometrie, Tiefe, Flächen, Karte (rein, in Node getestet) | `ansicht/rein.js` | 10 |
| Notenbild (rein) | `ansicht/notenbild.js` | 6 |
| Doppelklick-Schutz, „Welches Stück passt?“ (rein), Reiter, Raster der Tasche, Seiten des Notizbuchs (rein) | `ansicht/rein_bedienung.js` | 7 |
| gemeinsamer Zustand `W`, Spielstand, `startWelt`, `weltKnopf` | `ansicht/zustand.js` | 7 |
| Tastatur am Rechner | `ansicht/tastatur.js` | 9 |
| Raum betreten und zeigen, Sprecher, Beschriftung, Figuren zeichnen | `ansicht/szene.js` | 16 |
| Plakatstrecke, Bildfolgen | `ansicht/raum/plakat.js` | 15 |
| Loge: Bühnenfeld, Programmzettel | `ansicht/raum/loge.js` | 9 |
| Orte zeichnen, Szene ausrichten | `ansicht/orte.js` | 7 |
| Leiste, Bilder der Gegenstände | `ansicht/leiste.js` | 4 |
| Tasche, Gegenstand ansehen | `ansicht/tasche.js` | 8 |
| Rätsel: Instrumente, Takt-Rechnung, Einzeltöne | `ansicht/raetsel/instrumente.js` | 6 |
| Rätsel: Notenspiel als Fenster im Spiel (ersetzt das Mittippen mit Zielkreis) | `ansicht/raetsel/mittippen.js` | 16 |
| Notenspiel, Kern für Spiel und Werkstatt (reine Teile `Takt`; Uhr, Töne, Zeichnen, Runde `Notenspiel`) | `ansicht/notenspiel/rein.js`, `ansicht/notenspiel/kern.js` | |
| Rätsel: ordnen, auswahl (mit Vorspiel), zuordnen, dirigent, notenblatt, stueck, loese (Verteiler) | `ansicht/raetsel/<art>.js` | 3 bis 7 |
| Fokus, Sprechblasen, Meldungen („Notiert“) | `ansicht/meldungen.js` | 4 |
| Notizbuch | `ansicht/notizbuch.js` | 15 |
| Klänge mit Rückfall, Stopp | `ansicht/klang.js` | 6 |
| Mitlaufende Noten | `ansicht/noten.js` | 8 |
| Hören-Orte, Gespräche | `ansicht/gespraech.js` | 7 |
| Laufen, Pip, Blickrichtung (Laufanimationen) | `ansicht/figuren.js` | 5 |
| Tippen auf Orte, Antworten | `ansicht/tippen.js` | 10 |
| Notenpult | `ansicht/notenpult.js` | 6 |
| Raumwechsel, Karte, Aufleuchten, Pip fragt | `ansicht/karte.js` | 7 |
| Ende eines Akts, Tafel „Ende“, Abspann | `ansicht/ende.js` | 19 |
| Klick-Schutz (zuletzt geladen) | `ansicht/klickschutz.js` | 2 |

Die Überschriften der alten Datei trafen den Inhalt nicht immer; maßgeblich ist der Kopfkommentar jeder Datei. Große Dateien sind nicht mehr ganz zu lesen: `welt.css` (57 KB, wird später geteilt) und `raeume/arbeitszimmer.js` (41 KB) öffnet man weiter gezielt per Suche.
- Browser-Tests (`tests/e2e/`, Playwright; Schritt 2 der Modularisierung, 18.12.2026): Je Bereich der Darstellung eine Datei, gelesen wird nur die des Bereichs. `karte` (Karte, Stadtplan in der Leiste; `ansicht/karte.js`), `spielerwahl`, `orte` (Orte, Tippflächen, Türen; `ansicht/orte.js`), `szene` (Proportionen, Leerklicks, Maßstab; `ansicht/szene.js`), `gespraech` (Gespräche, Anfangsszene; `ansicht/gespraech.js`), `figuren` (Pip, Sprecher, Blickrichtung; `ansicht/figuren.js`), `tastatur`, `notizbuch`, `leiste-tasche` (Tasche, Hand, Gegenstand ansehen; `ansicht/tasche.js`), `notenpult` (auch mitlaufende Noten), `klang` (Stopp), `klickschutz` (Doppelklick, Live-Region, Prüfbefunde), `ende` (Aktende, Bildkarten), `raetsel/{stueck,notenblatt,dirigent,zuordnen}` und `raetsel-instrumente` (Instrumente und Mittippen), Akt 2 bis 4: `fenster-akt2`, `freigabe-akt4`, `loge`, `abspann`; dazu die unveränderten `mobil` (Telefon), `plakat`, `prototyp`, `tasche-buch`, `offline`. Die langen Durchspiele (je ein Akt mit Maus, Tastatur, Finger) sind `durchspiel-akt1` bis `-akt4` und laufen als eigener Teil. Gemeinsame Hilfen: `tests/e2e/hilfen/basis.js` (Spielstand, Orte, Fenster, Daten), `akt2.js` bis `akt4.js` (nur die Dateien eines Akts), `zaehler.js` (Reporter: Zahl der Tests je Datei). Kein Test über 800 Zeilen je Datei, größte `raetsel/stueck.spec.js` (746). Befehle: `npm run test:e2e` (kurz, dann durchspiel, rund 8 Minuten), `npm run test:e2e:kurz` (423 Tests, rund 3 Minuten), `npm run test:e2e:durchspiel` (12 Tests, rund 5 Minuten), ein Bereich: `npx playwright test tests/e2e/raetsel/`. Zahlen und Gründe: `docs/superpowers/specs/2026-12-17-modularisierung-design.md`, „Erfahrungen aus Schritt 2“.
- Inhalt der Spielwelt (`raeume/`, Strang `kern`; Schritt 3 der Modularisierung, 17.12.2026): Je Raum eine Datei `raeume/<raum>.js` (trägt `RAEUME.<raum>` ein), gelesen wird nur die Datei des Raums, an dem man arbeitet. Akt 1: `foyer`, `theater_aussen`, `plakatwand`, `markt`, `buero`, `arbeitszimmer` (36 KB, auch Orte aus Akt 3 und 4), `buchladen_aussen`, `buchladen`. Akt 2: `ballettsaal` (auch Akt 3 und 4), `zuschauerraum`, `orchestergraben` (auch Akt 4), `suesswaren_aussen`, `suesswaren`, `buehnenbau_aussen`, `buehnenbau`. Akt 3: `kaffeehaus_aussen`, `kaffeehaus`, `teestube`, `hafen`, `instrumentenbauer_aussen`, `instrumentenbauer`. Akt 4: `probebuehne`, `kulissenlager`, `loge`. Dazu `_anfang.js` (Hilfen `nuss`, `weiter`, `ersatz`, leeres `RAEUME`), `gegenstaende.js` (`KOMBI`, `GEGENSTAENDE`), `saetze.js` (`PIP_WARTE`, `KARTE_DRINNEN`, `HAND_SAETZE`, `LEER`), `katalog.js` (`KATALOG`, 24 KB, steht für sich, die Werkstatt Takt lädt nur ihn), `karte.js` (`KARTE`), `akte.js` (`START`, Ziele, `AKTE`, `FIGUREN`). Die Ladereihenfolge steht in `skripte.json` (die Reihenfolge der Räume ist die der Schlüssel in `RAEUME`, nicht ändern ohne Grund: sie bestimmt das Drehbuch). Tests und Werkzeuge laden den Inhalt weiter mit `require('./raeume.js')` (kleine Datei, ruft `tools/lade.js` auf; der Browser lädt sie nicht, sie steht nicht im Offline-Paket). Nach Änderungen an einem Raum: `npm run doku`, `npm run paket`.
- Musik der Spielwelt: `audio/stuecke/<stück>/` (selbst gerenderte Fassungen orchester, klavier, spieluhr, summen; Herkunft und Lizenzen in `docs/medien.md`). `audio/nk/` nutzt nur noch die bisherige Reise. Binär, nicht lesen.
- Drehbuch: `docs/drehbuch.html` und `docs/drehbuch.md` (Bilder in `docs/drehbuch-bilder/`) sind die lesbare Fassung aller Texte und Abläufe, erzeugt aus den Daten in `raeume/` (über `raeume.js`) mit `npm run drehbuch` (`tools/drehbuch.js`). Verrät alle Lösungen (`noindex`). Nach jeder Änderung der Daten neu erzeugen; `npm run pruefe:drehbuch` meldet, ob es veraltet ist; `tests/drehbuch.test.js` sichert nur, dass der Generator nicht abbricht und keine Zeile verloren geht (ein neues Datenfeld macht keinen Strang rot, es wird als Warnung unter „Noch nicht beschrieben“ geführt). Vor jeder Veröffentlichung zusätzlich `npm run pruefe:drehbuch:streng` (null Warnungen, nichts unbeschrieben): Ist es rot, erst den Generator nachziehen. Beide Dateien sind groß und erzeugt: nicht lesen, nicht von Hand ändern. `npm run doku` erzeugt Drehbuch und Block „Stand“, `npm run stand` zeigt die Branches (`tools/stand.js`); Werkstatt für Mechaniken: `werkstatt/` (Regel 14 in `AGENTS.md`).
- Updates bei den Spielenden: Auf GitHub Pages bedient der Service Worker (`sw.js`) alles aus dem Speicher; eine neue Fassung lädt im Hintergrund und wartet. `offline.js` meldet das (`offUpdateMelden`), `app.js` zeigt unten auf der Startseite den Balken „Es gibt eine neue Version“ (`updateBereit`), „Jetzt aktualisieren“ lässt sie übernehmen (`skipWaiting`) und lädt neu. Wer noch eine Fassung vor 0.18.0-alpha im Speicher hat, bekommt die neue erst nach dem Schließen aller Reiter. App-Icon und `manifest.webmanifest` (vorläufig Tschaikowskis Porträt, `img/icon/`).
- Entscheidungen und Arbeitsweise mit Datum: `docs/entscheidungen.md` (Logbuch, bei jeder Entscheidung des Auftraggebers ergänzen).
- Entwürfe der Überarbeitung: `docs/superpowers/specs/2026-12-14-spielwelt-ueberarbeitung-design.md`, `2026-12-15-akt1-ablauf-und-dramaturgie.md` (Ablauf von Akt 1, Rückmeldungen aus den Spieltests), `…-textstudio-design.md`, `…-klangwerkstatt-design.md`; Stand je Strang in `docs/arbeit/<strang>.md`.
- Spielstand: localStorage `nuss-v2`.

## Text ändern
Jeder geänderte Text braucht eine neue Sprachaufnahme. Stimmen (Artlist): Erzählerin „Susi“, Pip „Curiosity“, Tschaikowski „Professor“, Mäusekönig „Keen“ (nachträglich tiefer: `asetrate=44100*0.9,atempo=1.08`). Mehrere Sätze in einem Auftrag mit `<break time="2.0s" />` trennen und an den Pausen schneiden (ffmpeg `silencedetect`, -35 dB).

## Stand der Spielwelt (Version und freigegebene Akte: Block oben)
**Veröffentlicht (18.12.2026):** 0.22.1-alpha mit allen vier Akten: Nachbesserungen an Tasche und Notizbuch, Modularisierung abgeschlossen (Schritte 0 bis 4: Skriptliste, `ansicht/`, `raeume/`, Browser-Tests nach Bereichen mit den Läufen `kurz` und `durchspiel`, Arbeitsregel mit Prüfung der Überschneidung). Stand von 0.22.0-alpha: Neu gegenüber 0.21.0-alpha: Tasche als offene Ledertasche, Bilder aller Gegenstände, Notizbuch als aufgeschlagenes Buch; Modularisierung Schritt 0 (Skriptliste, erzeugter Skript-Block, `tools/lade.js`) und Schritt 3 (Inhalt in `raeume/<raum>.js`). Stand von 0.21.0-alpha: mit allen vier Akten. Neu: Akt 4 (Generalprobe mit Blatt 7 und 8, die Celesta geht kaputt, Lager mit dem Mäusekönig und neun Rätseln, Loge mit Programmzettel und Bühnenfeld je Stück, Tafel „Ende“ und Abspann), Drehorgelspieler auf dem Markt wieder scharf, Neuigkeiten. Ungeprüft: kein Mensch hat Akt 4 gespielt (nur automatisch durchgespielt, daher `-alpha`); kein echtes iPhone oder iPad; alle neuen Texte ungesprochen (Räume `fertig:false`); für Blatt 7 erst zwei Stücke, einige Solostellen mit Ersatzinstrumenten. Nächste Arbeiten (`docs/entscheidungen.md`): Modularisierung, Einbau von Notenspiel (`strang/werkstatt`) und Laufanimationen, „Spielstand übernehmen“. Davor 0.20.1-alpha (Korrekturen an Akt 1 bis 3: Eingang im Zuschauerraum auf dem Läufer, verdeckter Ort im Ballettsaal, Satz zur Schokolade berichtigt, kein Zoom beim Doppeltipp, Vollbild auch auf dem iPad). Stand von 0.20.0-alpha: Neu: Akt 3 (Kolja fällt aus, Kaffeehaus, Teestube, Hafen und Werkstatt des Instrumentenbauers, Blätter 5 und 6), das Plakat vor dem Theater mit dem Einrollen, der Drehorgelspieler an der großen Orgel, Zuschauerraum und Orchestergraben nach dem Mariinski-Theater, Telefon-Korrekturen am Takt-Knopf, Nussknacker verschwinden sofort und der Taschen-Knopf leuchtet. Ungeprüft: Akt 2 und 3 sind automatisch durchgespielt, aber nicht unabhängig geprüft (daher `-alpha`); kein echtes iPhone oder iPad; alle neuen Texte ungesprochen (Räume `fertig:false`); in Akt 3 steht statt des Mittippens vorerst eine Hörfrage. Wo die Stränge stehen und was als Nächstes kommt: `docs/arbeit/integration.md`. Die folgenden Absätze beschreiben ältere Stände:

**Akt 2 ist seit 0.17.0-alpha auf ausdrückliche Anweisung des Auftraggebers veröffentlicht, obwohl der Durchspiel-Test über den ganzen Akt (A24e) noch fehlt und die Darstellung nicht unabhängig geprüft ist: Die Testkinder sollen weiterkommen und Fehler finden. Offen danach: A24e, die Befunde unten, K33 in der Darstellung.** Der folgende Absatz beschreibt den Stand von Version 15:
Akt 1 der überarbeiteten Spielwelt ist mit zwei Notenblättern spielbar („Neues Abenteuer (Prototyp)“ auf der Startseite): geführte Anfangsszene, Markt zuerst (Zehn-Uhr-Tor), Blatt 1 (Blumenwalzer) und Blatt 2 (Marsch, mit Bildkarten zum Ordnen), Tschaikowski als Anlaufstelle mit Rat, Notenpult für mehrere Blätter, Tasche und Hand, Notizbuch als Buch (dort nur Notenbild und Summen), mitlaufende Noten, Klänge an ihrem Ort (Drehorgel nur am Markt), die Flöte vom Drehorgelspieler, Ende von Akt 1 als eigene Szene, Steuerung mit der Tastatur am Rechner. Neu in Version 15: gefundene Instrumente spielen (A23). Enthalten: kern bis K27, ansicht bis A23, medien mit Bildkarten, Stücken und Einzeltönen (`audio/spiel/`, noch ungenutzt). Auf den Strängen fertig oder in Arbeit, aber noch nicht hier: kern K28 bis K30 (Akt 2 in Regeln und Texten, Auflagen der Prüfung, Ballettsaal und Orchestergraben), ansicht A23 (Instrumente spielen, Stopp-Knopf) und A24 (Darstellung von Akt 2); Akt 3 ist entworfen und freigegeben (`docs/superpowers/specs/2026-12-16-akt3-ablauf.md` auf `design/ueberarbeitung`). Unabhängig geprüft: kern bis K28 (Auflagen in K29 erledigt); ansicht A16 bis A22 wird geprüft, Befunde fließen in die nächste Version. Alle neuen Texte sind Entwürfe ohne Aufnahme (Räume `fertig:false`).
**Veröffentlichen:** Der Auftraggeber hat am 16.12.2026 eine Dauerfreigabe gegeben: Jede Version, die Neues bietet und deren Qualitätstor grün ist (`npm test`, `npm run pruefe:paket`, `npm run pruefe:drehbuch:streng`, `npm run test:e2e`), wird von der Integrationssitzung veröffentlicht (`integration/prototyp` → `main` per Fast-Forward → `git push origin main`), danach die Seite prüfen.

## Befunde aus den Spieltests (Auftraggeber, 16.12.2026, nach Version 15)
Rangfolge: Zuerst die Akte spielbar machen; Stufe 1 sofort, Stufe 2 in die nächste Version neben dem Akt, Stufe 3 gesammelt. Entscheidungen und Regeln dazu: `docs/entscheidungen.md`. Erledigtes hier abhaken und die Version nennen.
**Stufe 1 (sachlich falsch oder blockiert):**
- [ ] B9 Der Violinschlüssel sitzt im Notenbild falsch (er kommt als Schriftzeichen des Geräts): als eigene Zeichnung setzen, die Schnecke um die g-Linie. *ansicht*
- [ ] B13 Die Erzählerin sagt in der Anfangsszene „etwas kleines Graues“, Pip ist braun. *kern: erledigt in K32 (9c152a4), noch nicht veröffentlicht*
**Stufe 2 (stört die Kinder):**
- [ ] B8 Versteckte Orte (Nussknacker) dürfen nie angezeigt werden: nicht beim Laufen mit der Tastatur, nicht mit dem Auge („Tippstellen zeigen“). Beim Laufen mit den Pfeiltasten keine Tippstellen einblenden. *ansicht, Kennzeichen aus kern*
- [ ] B4 Schon gestellte Fragen nicht noch einmal anbieten; nur wenn sonst nichts zu fragen wäre, bleibt eine Frage der Form halber. *kern*
- [ ] B12 Anfangsszene: Das Kind fragt Tschaikowski gleich nach dem Mäusekönig; danach lässt sich das nicht mehr fragen. Später nach der Geschichte gefragt, wiegelt er ab (er muss gleich weg). *kern*
- [ ] B5 In jeder Sprechblase das Bild des Sprechers; bei der Auswahl der Antworten und danach ist der Angesprochene zu sehen, nicht das Kind. *ansicht*
- [ ] B6 Die gewählte Antwort nicht noch einmal als Text zeigen, wenn die Auswahl schon klar zu sehen war. *ansicht*
- [ ] B7 Pip springt und läuft zum Teil rückwärts (z. B. nach einer Tür links): Das Kind geht immer an Pip vorbei, Pip läuft hinterher. *ansicht*
- [ ] B18 **Mittippen verständlich machen** (hoher Rang, wird in Akt 3 und 4 zur Aufgabe): Erklärung vor dem ersten Mal, Einzählen über einen Takt mit großen Zahlen, fester Zielkreis wie in Rhythmusspielen (Punkte laufen darauf zu, je näher an der Mitte, desto besser), erst nur die Eins, Schleife bis Stopp. *ansicht*
- [ ] B17 Der Bühnenbauer ist beim Vorspielen mit dem Kontrabass zu sehen (`img/fig/buehnenbauer-bass.webp` liegt auf `strang/medien`): Figur je Zustand bzw. während des Vorspiels. *kern (Datenform), ansicht*
- [ ] B15 Gefundene Nussknacker verschwinden vom Fundort; kein grüner Haken dort. *kern, ansicht*
- [ ] B16 Die Seite „Fragen“ im Notizbuch wird ein Aufgabenbuch (bekannte und erledigte Aufgaben, abgehakt; Nebenaufgaben mit den gefundenen Nussknackern). Offen beim Auftraggeber: Zahlen je Nebenaufgabe oder nur ein Gesamtfortschritt. *Entwurf, kern, ansicht*
- [ ] B1 Instrumente in die Tasche statt ins Notizbuch (kleine Instrumente als Gegenstände, in die Hand nehmen und spielen; große bleiben an ihrem Ort, der Kontrabass im Orchestergraben; im Notizbuch nur noch Instrumentenkunde). Vom Auftraggeber bestätigt am 16.12.2026. *kern, ansicht*
**Stufe 3 (Rundschleifen):**
- [ ] B14 Buchladen, zweiter Besuch („Wie geht die Geschichte?“): Der Buchhändler steht hinter dem Tresen. *kern, ansicht*
- [ ] B11 Das lose Plakat (hängt vor dem Theater): erkennbar (abstehende Ecke); eigene Nahansicht, in der man es mit der Hand einrollt und in die Tasche steckt, dabei fällt der Notenfetzen heraus, Pip hebt ihn auf; danach ist die Plakatwand leer. Das Plakat bleibt ansehbar (Hinweis: vom Komponisten von Schwanensee und Dornröschen) und kann später gebraucht werden (jemandem geben oder ein neues aufhängen). *Entwurf, medien (zwei bis drei Bilder), kern, ansicht*
- [ ] B2 Icon und Hintergrund für die Tasche (Ledertasche wie die Umhängetasche der Spielfigur). *medien, ansicht*
- [ ] B3 Schöneres Icon und passender Hintergrund für das Notizbuch. *medien, ansicht*
- [ ] B10 Emojis sind nur Platzhalter; die Liste der noch zu ersetzenden Icons führt *ansicht* hier:

### Icons, die noch Emojis sind
Stand 16.12.2026 (Strang ansicht, 4bb94de). Motive: im Stil der Raumbilder, ohne Schrift; fertig sind bisher `img/ui/tasche-icon.webp`, `tasche.webp`, `notizbuch-icon.webp` (noch nicht eingebaut). Ersetztes hier streichen.
- **Tippkreise im Raum:** 🔍 ansehen, ✨ Gegenstand, 💬 Figur und Gespräch, 🎵 Hören, ❓ Rätsel, 🚪 Tür, ⬅️ Weg, 🗺️ Karte.
- **Leiste:** 🎒 Tasche (Bild liegt vor), ✋ Hand, ❔ unbekannter Gegenstand in der Hand, 📒 Notizbuch (Bild liegt vor).
- **Kopfleiste:** 👁 Tippstellen, 🔁 Vorlesen, 🔇/🔊 Ton, ⏸ Anhalten, ⛶ Vollbild, ← Zurück, ⏹ Stopp.
- **Knöpfe:** ⏭ Weiter, ✕ Schließen, ↩ Zurück, ➜ Weiter am Pult, ✔ Prüfen, ✅/✓ Haken.
- **Notizbuch:** 📖 Gelernt, 🎵 Melodien, 🎻 Instrumente, 📜 Notenblätter, 💡 Tipp, 📝 Notiert.
- **Gegenstand und Pult:** 🧩 Zusammensetzen, 🎶 Ich summe es, 🔊 Anhören, ♪ am Pult.
- **Spielen:** 🎼 Spielen, 🥁 Mittippen, 👆 Nächste Note bzw. Im Takt tippen, 🎹 Selbst spielen, 🔄 Im Takt drehen.
- **Stadtplan und Aktende:** 📍 hier, 🔒 gesperrt, 🎭 Aktende, 🥜 Nussknacker-Zähler, 🖼️ Bilder ordnen, 🧭 Startkarte.
- **Sprecher in `WHO` (`data.js`, bisherige Reise und Namensschilder):** 📖 🐭 👑 📚 🎶 🎼 🍬 🔨 🩰: durch die Porträts der Figuren ersetzen (Befund B5).
- **Noten:** Violinschlüssel, ♯ und ♭ werden mit B9 zu eigenen Zeichnungen.

## Erledigt
- Geschichte mit Schlüsselrätseln, Vertonung, sieben Minispiele, Orchesterkunde mit Klang, Üben-Bereich.
- Umbau nach dem ersten Test: Spielansicht im Querformat, Figuren beim Sprechen, selbstlaufende Dialoge, größere Mäuse mit Schild, „Spiele langsamer“, echte Instrumentenaufnahmen.
- Nach dem Umbau alle Kapitel per Skript durchgespielt (Geschicklichkeitsspiele übersprungen, Mäusejagd einzeln gewonnen).
- Spielwelt-Prototyp in drei Strängen gebaut und geprüft, am 2026-12-14 lokal nach `main` übernommen (Fast-Forward von `integration/prototyp`; die Strang-Branches enthalten nichts Eigenes mehr): 152 Unit-Tests und 39 Browser-Tests (Chromium) grün, Lösbarkeit des Prototyps bewiesen (53 Zustände, keine Sackgasse), Paket für Offline erzeugt und geprüft.
- Erster manueller Test durch den Auftraggeber am 2026-12-14; die Rückmeldung steht unter „Offen“ und verlangt eine Überarbeitung des Entwurfs.
- Uraufführung geklärt: 18.12.1892 (heutiger Kalender), nach dem damals in Russland geltenden julianischen Kalender der 6.12. (Wikipedia, Bachtrack). Das 17.12. bei EBSCO nennt keinen Kalender und passt zu keinem von beiden; im Text bleibt der 18.

## Offen
- **Rückmeldung aus dem ersten manuellen Test (Auftraggeber, 2026-12-14).** Noch nicht im Entwurf. Eine Abweichung vom Entwurf entscheidet der Auftraggeber (`AGENTS.md`, Regel 12), Änderungen am Entwurf stehen in einem eigenen Commit. Berührt sind die Entscheidungen 2 (Hauptfigur ohne Namen und Stimme), 6 (Struktur), 8 (Hinweise in drei Stufen) und 9 (Lernen) sowie Teil 3 (Stil).
  - Zu leicht: Fragt Tschaikowski „Welcher Marsch?“ und die Auswahl enthält nur einen Marsch (`raeume/`, Klavier), ist das Rätsel geschenkt. Die Auswahl braucht mehrere ähnliche Stücke.
  - Vorher gehört: Die Kinder müssen die Stücke vor dem Rätsel gehört haben, sonst können sie sie nicht erkennen.
  - Notenblatt und Summen: Der Spieler ist Tänzer im Theater und kann sicher auch singen. Findet er Teile des Notenblatts, summt er vielleicht das Stück an. Das Rätsel: Ausschnitte aus den Stücken hören und sagen, welches zu den Noten passt. Als Hilfe das Notenblatt noch einmal ansehen und es summen.
  - Hilfen subtiler: Schon der erste Tipp darf nicht verraten, was zu tun ist.
  - Das Lehrende fehlt: Pip erzählt auf dem Weg vom Markt zum Theater etwas über Tschaikowski, oder man muss sich im klassischen Point-and-Click-Stil mit ihm unterhalten, um die nötigen Informationen zu bekommen.
  - Spieler im Anime-Stil, und am Anfang wählt man das Geschlecht des Spielers (schon früher erwähnt).
  - Mehr Entdecken statt klarer Anweisung. Ein so linearer Ablauf wird schnell langweilig.
  - Entwurf zur Überarbeitung (Teile A und B, vom Auftraggeber bestätigt am 2026-12-14, Branch `design/ueberarbeitung`, noch nicht in `main`): `docs/superpowers/specs/2026-12-14-spielwelt-ueberarbeitung-design.md`. Der Anime-Spieler mit Geschlechtswahl (Teil C) folgt als eigener Entwurf.
  - Umsetzung: Strang `kern` (Branch `strang/kern`) hat Reaktionen mit Zustand (K5) und Gespräche (K6) fertig, weitere Aufgaben stehen in `docs/arbeit/kern.md`. Plan für Prototyp 2 (Akt-1-Ausschnitt, Entwurf zur Prüfung): `docs/superpowers/plans/2026-12-14-ueberarbeitung-00-uebersicht.md` mit je einer Datei für `kern` (K7 bis K12), `ansicht` (A5 bis A10) und `medien` (M1, M2). Noch nicht begonnen: Notizbuch, Gespräche und Karte in der Ansicht (Strang `ansicht`), Klangprobe und Rendern der Melodien (Strang `medien`, braucht die Zustimmung des Auftraggebers zum Download der Klangbibliothek).
- Auf einem echten Handy testen: Ton, Drehen, Vollbild, Tempo der Dialoge.
- Sprachaufnahmen und Klangausschnitte anhören (bisher nur technisch geprüft), besonders die Einsatzstellen von Oboe, Fagott, Trompete (nach Spektrogramm gewählt).
- Bessere Aufnahmen für Violine, Bratsche, Kontrabass, Harfe, Piccolo, Posaune, Tuba, Trommeln, Glockenspiel.
- Noten fangen, Dirigieren und Melodie nach dem Umbau einzeln durchspielen.
- Spielwelt-Prototyp (Markt bis erstes Notenblatt): auf einem iPad ohne Internet spielen (Safari, Home-Bildschirm, Offline-Speicher nach einigen Tagen, Teilantworten für Audio) und mit zwei bis drei Kindern ausprobieren (ROADMAP M1). Danach das Drehbuch (M2).
- Einsprechen der neuen Prototyp-Texte, sobald sie freigegeben sind (Räume haben `fertig:false`).
- Vollständige Barrierefreiheitsprüfung.
- Lizenzbedingungen von Artlist für die Weitergabe der KI-Stimmen und -Bilder prüfen.
- Inhalte mit den Arbeitsblättern der Klasse abgleichen (liegen nicht vor). Die Titel der acht Lehreinheiten, Lernziele und die Faktenrecherche stehen im claude.ai-Doc „Konzept: Tschaikowsky und der Nussknacker – Musik-Abenteuer“ (https://claude.ai/artifact/E1nSJYShQnGeDt8wWhGMib) und sind in `docs/superpowers/specs/2026-12-14-drehbuch-geruest.md` übernommen.
- Das private claude.ai-Artifact hat den Stand vor der Geschichte.

## Testen
`npm test` (prüft `tests/check.js` und alle `tests/*.test.js`), `npm run pruefe:paket` (Offline-Paket aktuell?), `npm run test:e2e` (Browser, einmal `npm install`; Teile: `test:e2e:kurz`, `test:e2e:durchspiel`), dann `python3 -m http.server` im Ordner und im Browser spielen. Auf `localhost` ist der Service Worker aus, mit `?sw=1` an der Adresse an und bleibt dann an, bis die Website-Daten gelöscht werden.
