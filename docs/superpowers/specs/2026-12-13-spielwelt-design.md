# Spielwelt: Räume, Schlüssel, Musik und Offline

Teil 1 von 4 beim Umbau zum Adventure. Entstanden im Gespräch am 13.12.2026.

## Ziel
Aus der Kapitelliste wird ein Point-and-Click-Abenteuer. Ein Kind der Theaterschule geht im Sankt Petersburg von 1892 durch Räume. Wege sind gesperrt, und die Geschichte sagt immer, warum: Es fehlt ein Schlüssel, ein Gegenstand oder Wissen. Kernwissen und die Musik des Nussknackers lernt man durch Spielen, Zusatzwissen ist freiwillig. Das Spiel läuft ohne Internet.

## Teilprojekte
1. **Spielwelt** (dieses Dokument): Räume, Ausgänge, Gegenstände, Laufen, Hinweise, Musik, Offline.
2. **Drehbuch:** Raumplan aller Akte mit Schlüsseln, Rätseln, neuen Texten und Aufnahmen; Auswahl der Stücke, die ganz vorkommen. Texte, die die Zeitreise nennen (Pips Satz in Kapitel 0, „Info", README), werden angepasst.
3. **Figuren und Bilder:** Hauptfigur, Kulissen mit erkennbaren Petersburger Wahrzeichen aus der Zeit vor 1892, einheitlicher Stil nach dem Vorbild von Studio Ghibli (in Bildanfragen die Merkmale beschreiben, den Studionamen nicht nennen), mehrfach antippbare Figuren.
4. **Wissensschicht:** Fotos echter Instrumente und i-Icons „Wissen für Neugierige". Fotos brauchen eine freie Lizenz, liegen im Projekt, Urheber stehen unter „Info".

Reihenfolge: 1, dann 2; danach 3 und 4, Teil 4 teils parallel.

## Entscheidungen
1. **Rahmen:** Alles spielt 1892 in Sankt Petersburg und im Mariinski-Theater, ohne Zeitreise. Das Märchen wird auf der Bühne geprobt und von Tschaikowski erzählt.
2. **Hauptfigur:** ein Kind der Theaterschule, ohne Stimme und ohne Namen, damit die „du"-Texte und Aufnahmen weitgehend bleiben. Pip begleitet es, Tschaikowski ist Mentor.
3. **Anfang:** der Weihnachtsmarkt, jetzt in Sankt Petersburg, mit Nussknacker-Hebel und Pip.
4. **Ausgänge** sind ein Prinzip in drei Darstellungen: Platz im Raum, Tür, Punkt auf einer Karte. Jede Sperre hat einen Grund in der Geschichte.
5. **Gegenstände und Wissen:** gefundene Gegenstände liegen in einer Leiste. Benutzen: Gegenstand antippen, dann das Ziel. Kombinieren: zwei Gegenstände nacheinander antippen, der neue Gegenstand ersetzt beide. Rätsel und Minispiele öffnen weiterhin Wege.
6. **Struktur:** drei bis vier Akte. In einem Akt sind zwei bis drei Räume gleichzeitig offen, die Reihenfolge ist frei. Manche Räume sind kettenweise gesperrt. Ein Akt endet, wenn seine Notenblätter gefunden sind. Die Notenblätter sind Gegenstände in Räumen.
7. **Laufen:** Die Figur ist sichtbar und geht per Antippen entlang einer Laufbahn im Raum, gleitend mit leichtem Auf und Ab, in zwei Blickrichtungen. Pip folgt. Am Ausgang wechselt der Raum.
8. **Hinweise:** Pip tippt man beliebig oft an. Jedes Antippen gibt für die aktuelle Sperre die nächste von drei Stufen (Richtung, Ort, Lösung).
9. **Lernen:** Kernwissen steht nur im Spielpfad. i-Icons sind Zusatz. Duell und Quiz fragen nur, was im Spielpfad vorkommt.
10. **Musik:** ganze Stücke hören und Musik als Schlüssel (siehe unten).
11. **Offline:** Grundpaket und Musikpaket (siehe unten).

## Ansätze
1. Schrittweise im bestehenden Code: geringes Risiko, aber `app.js` wächst und zwei Systeme laufen lange nebeneinander.
2. **Neuer Kern in eigenen Dateien, Prototyp zuerst (gewählt):** Spielwelt als neue Module, Dialoge, Rätsel und Minispiele als Bausteine weiterverwendet. Das Kapitelsystem läuft, bis der Prototyp überzeugt.
3. Spiele-Framework (z. B. Phaser): verworfen, Text läge auf einer Zeichenfläche statt im HTML, Vorlesehilfe und Tastaturbedienung wären schwer zu erhalten, alle Rätsel müssten neu gebaut werden.

## Aufbau (ARC42)
**Randbedingungen:** statische Seite auf GitHub Pages, keine fremden Anfragen, kein Build-Werkzeug, Querformat, Spielen ohne Internet. Der Schalter „Alle Kapitel freischalten" unter „Info" wird zu „Alle Wege offen".

**Bausteine**
- `welt.js`: Regeln und Zustand der Spielwelt (Bedingungen, Tasche, Kombinieren, Raumwechsel, Hinweisstufen), ohne DOM, damit es in Node testbar ist.
- `pruefung.js`: Datenprüfung und Suchlauf auf Lösbarkeit, nur für Tests, wird im Browser nicht geladen.
- `raeume.js`: Inhalt als Daten (Räume, Orte, Gegenstände, Kombinationen).
- `ansicht.js`: Zeichnen des Raums, Laufen der Figur, Leiste, Karte.
- `sw.js` im Wurzelordner: Service Worker für Offline. `offline.js`: Anmeldung, Status, Musikpaket. `tools/paket.js` erzeugt `paket.json` und trägt die Version in `sw.js` ein.
- `app.js` behält zunächst Dialog, Rätsel und Minispiele. Aufteilen ist nicht Teil dieses Entwurfs.

**Datenmodell (Beispiel, Koordinaten 160×100 wie bisher)**
```js
// Raum
{id:'buero', bild:'img/szene2.jpg', titel:'Theaterbüro',
 weg:[[12,88],[80,80],[148,86]],               // Laufbahn
 eingaenge:{markt:[20,86], tuer:[140,86]},      // wo die Figur ankommt
 orte:[ /* Orte: Beispiel folgt */ ]}
// Ort: art = ansehen | gegenstand | figur | raetsel | ausgang
{id:'tuer', art:'ausgang', x:140, y:60, cap:'Tür', darstellung:'tuer', // platz | tuer | karte
 ziel:['arbeitszimmer','tuer'],
 mit:'schluessel',                               // Gegenstand, der in der Leiste angetippt und benutzt werden muss
 braucht:['flagge'],                              // Flaggen, die gesetzt sein müssen (gelöstes Rätsel, Gespräch)
 sperrgrund:'P|Die Tür ist zu. Der Schlüssel hängt bestimmt beim Hausmeister.',
 hinweise:['P|Hast du dich im Büro schon umgesehen?', 'P|Schau dir den Schreibtisch an.', 'P|Der Schlüssel liegt unter den Schriftrollen.']} // drei Stufen
// Wirkungen eines Orts: gibt (Gegenstand), flagge, blatt (Notenblatt)
```
Zustand: `{raum, pos, tasche:[], flaggen:{}, erledigt:{}, blaetter:[], stufe:{}}` (der Akt kommt mit dem Drehbuch dazu). Er liegt im bestehenden `localStorage`-Eintrag `nuss-v2` unter `welt`, neben Sternen und Einstellungen. Das Kind kann mitten im Akt aufhören.

**Laufzeitsicht**
- Tippen auf einen Ort: Figur geht über die Laufbahn hin, dann wird der Ort ausgelöst. Fehlt etwas, spricht eine Figur den `sperrgrund`.
- Ausgang: Überblendung in den Zielraum (bei `karte` über das Kartenbild mit Pfad, auf dem die Figur zum Ziel läuft).
- Gegenstand: wandert in die Leiste. Gegenstände verbrauchen sich nicht und gehen nicht verloren, nur eine Kombination ersetzt zwei durch einen neuen. Eine einmal aufgeschlossene Sperre bleibt offen.
- Rätsel-Orte öffnen die vorhandenen Rätsel und Minispiele, ein gelöstes Rätsel setzt eine Flagge.
- Figuren-Orte (Pip, Tschaikowski) sind beliebig oft antippbar. Bei Pip zählt die Hinweisstufe, bei einer neuen Sperre beginnt sie wieder bei 1.
- „Reduzierte Bewegung": Die Figur springt zum Ziel, statt zu gleiten.

**Musik**
- Jedes Stück gibt es als **Ausschnitt** (`audio/nk/<id>.mp3`, 26 bis 30 Sekunden, im Grundpaket) und als **ganzes Stück** (`audio/nk/ganz/<id>.mp3`, im Musikpaket).
- Ein **Musikort** ist ein Rätsel-Ort mit einem Hörrätsel (`hear`, wie heute in Kapitel 5), das ein Schloss öffnet. Rätsel brauchen nur Ausschnitte, damit das Spiel nie an fehlender Musik hängt.
- Das **Finale** ist ein Konzert der Uraufführung: Die Stücke laufen ganz, dazu zeigen die Figuren die Geschichte. Ohne Musikpaket und ohne Internet spielt das Konzert die Ausschnitte als Kurzfassung.
- Welche Stücke ganz vorkommen, legt das Drehbuch fest. Ob die Commons-Aufnahme auch Ouvertüre und Tanz der Rohrflöten enthält, ist zu prüfen. Schneeflockenwalzer, Spanischer Tanz und Pas de deux gehören nicht zur Suite und brauchen andere freie Aufnahmen oder entfallen. Die Rechte werden je Aufnahme geprüft.

**Offline**
- **Grundpaket** (rund 13 MB im Stand vom 13.12.2026: Code, Bilder, Figuren, alle Sprachaufnahmen, Instrumente, Ausschnitte) wird beim ersten Besuch automatisch geladen, mit Fortschrittsanzeige und dem Vermerk „Bereit ohne Internet ✓".
- Eine neue Version wird erst beim nächsten Start aktiv (kein `skipWaiting`), die Seite zeigt einen Hinweis. Ist der Speicher leer, lädt „Jetzt laden" das Grundpaket neu.
- **Musikpaket** (ganze Stücke, grob 10 bis 15 MB, geschätzt) wird erst nach einer Frage mit Größe und WLAN-Hinweis geladen. Unter „Info" lässt es sich nachholen und löschen.
- Die Dateiliste des Grundpakets erzeugt ein Skript aus `data.js`, `raeume.js` und dem Ordnerinhalt. Ein Test prüft, dass sie vollständig ist.
- Der Abgleich im Zwischenspeicher ignoriert `?v=`, weil die App dies an Dateien hängt. Die Versionsnummer des Service Workers löst bei neuen Dateien eine Aktualisierung aus.
- **Risiken:** Safari kann Offline-Speicher laut den Quellen (2019/2020) nach sieben Tagen ohne Nutzung löschen. Für Seiten auf dem Home-Bildschirm gilt das laut den Quellen nicht. Beim Start prüft das Spiel, ob das Paket noch da ist, und bietet es sonst neu an; die Anleitung nennt „Zum Home-Bildschirm hinzufügen". Safari verlangt bei Audio Teilantworten (Range); der Service Worker muss sie aus dem Zwischenspeicher bedienen. Beides auf einem echten iPad testen.
- Zum Entwickeln reicht `python3 -m http.server`. Mit `file://` läuft kein Service Worker. Auf `localhost` ist der Service Worker aus, mit `?sw=1` an der Adresse an, damit beim Entwickeln keine alten Dateien erscheinen.

**Querschnitt:** HTML nur über `setHTML`. Orte sind per Tastatur erreichbar (`Tab`, `Enter`) und beschriftet, die Leiste ebenso. Die Karte bietet zusätzlich eine Textliste der Ziele. Hörrätsel bleiben ohne Gehör nicht lösbar.

## Prototyp
Zuerst entsteht ein kleiner spielbarer Ausschnitt mit vorhandenen Bildern: Markt (`szene0`), Theaterbüro (`szene2`), Arbeitszimmer (`szene1`). Er zeigt: alle drei Darstellungen von Ausgängen, einen Gegenstand, ein Schloss mit Sperrgrund, eine Kombination aus zwei Gegenständen, ein Wissensschloss (vorhandenes Zahlenschloss), einen Musikort (vorhandenes Hörrätsel), ein Notenblatt als Fundstück, Pip-Hinweise in drei Stufen, die Karte und das Grundpaket offline. Die Hauptfigur ist bis Teil 3 eine einfache Silhouette. Texte des Prototyps laufen ohne Aufnahme über die Lesezeit und werden erst nach Freigabe vertont; Räume tragen dafür das Feld `fertig:true`, und `tests/vertonung.test.js` prüft die Vertonung nur bei diesen. Das Drehbuch aller Akte beginnt erst, wenn der Prototyp mit Kindern getestet ist.

## Tests
- **Unit:** Die Tests laufen mit `node --test`, ohne weiteres Testframework. `welt.js`, `raeume.js` und `ansicht.js` haben dafür eine Export-Zeile, die der Browser ignoriert. Geprüft wird: jeder Raum ist erreichbar; jeder Schlüssel liegt vor seinem Schloss und ist erreichbar; kein Weg endet in einer Sackgasse; kein Ausgangsgegenstand einer Kombination wird später einzeln gebraucht; jeder Sperrgrund und jeder Hinweis ist in freigegebenen Räumen vertont; jede Musikdatei existiert; die Dateiliste des Grundpakets ist vollständig.
- **Lösbarkeit:** ein Suchlauf über Zustände (Raum, Tasche, Flaggen) beweist, dass jeder Akt vom Start bis zum Ende lösbar ist.
- **E2E:** ein Playwright-Test für den Prototyp (Markt bis Arbeitszimmer), der die offene Lücke aus `STATUS.md` schließt.
- **Offline:** Seite laden, Flugmodus, neu laden, spielen; auf einem echten iPad zusätzlich mit Musikpaket und nach einigen Tagen.
- **WCAG 2.1 AA:** wie bisher, dazu Tastaturbedienung von Leiste und Karte. Eine vollständige Prüfung fehlt weiterhin.

## Annahmen
Diese Punkte wurden im Gespräch vorgeschlagen und nicht ausdrücklich bestätigt:
- Das Grundpaket (rund 13 MB) wird automatisch geladen, nur das Musikpaket wird gefragt.
- Prototyp-Texte bleiben bis zur Freigabe ungesprochen (`fertig`).
- Der Playwright-Test gehört zu diesem Teil.
- Der Weltzustand liegt im bisherigen Eintrag `nuss-v2`.
- „Die wichtigsten Themen" heißt: nicht jede Nummer der Suite kommt ganz vor.
