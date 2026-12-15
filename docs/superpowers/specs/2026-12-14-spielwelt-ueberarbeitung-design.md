# Spielwelt, Überarbeitung nach dem ersten Test

Teil A und B der Überarbeitung. Entstanden im Gespräch am 14.12.2026 nach dem ersten manuellen Test des Auftraggebers (Rückmeldung in `STATUS.md`, „Offen“). Dieser Entwurf ergänzt `2026-12-13-spielwelt-design.md`. Wo beide sich widersprechen, gilt dieser. Er ist noch nicht freigegeben und wird vom Auftraggeber geprüft (`AGENTS.md`, Regel 12).

## Ziel
Der Prototyp ist zu leicht, zu linear und erklärt zu viel von oben. Die Kinder sollen mehr entdecken, von Menschen im Spiel lernen und sich auf ihr eigenes Notizbuch verlassen. Rätsel verlangen Erkennen und Zuhören statt Ankreuzen. Hilfen sagen nicht sofort, was zu tun ist.

## Zerlegung
- **A und B (dieser Entwurf):** Rätsel, Hilfen, Gespräche, Lernen, Notizbuch, Karte, Instrumente und Celesta, Klang.
- **C (eigener Entwurf, später):** Spieler im Anime-Stil und Wahl des Geschlechts am Anfang. Bildarbeit im Strang `medien`. Bis dahin gilt: Texte nennen den Spieler nicht „Tänzer“ oder „Tänzerin“, damit keine Variante eine eigene Aufnahme braucht.
- Das Drehbuch (M2) legt fest, welche Stationen, Personen, Stücke und Rätselarten in welchem Akt vorkommen.

## Abweichungen vom Entwurf vom 13.12.
| Stelle | Vorher | Jetzt |
|---|---|---|
| Entscheidung 2 | Hauptfigur ohne Namen und Stimme | bleibt, dazu Geschlechtswahl (Entwurf C). Die gewählte Zeile des Kindes erscheint nur als Text. |
| Entscheidung 5 | Gegenstände gehen nicht verloren | Ein Gegenstand kann zeitweise weg sein (ein Notenblatt weht davon). Er liegt dann an einem Ort und kann dort wieder aufgenommen werden. |
| Entscheidung 6 | zwei bis drei Räume offen | zusätzlich: Von fast jedem Zustand aus gibt es mindestens zwei Schritte, die weiterführen (Maß für „nicht linear“). |
| Entscheidung 8 | Hinweise: Richtung, Ort, Lösung | Stufen leiser: laut denken, Richtung, Ort (nie die Lösung). Pip kann sich beim Vorgehen irren. |
| Entscheidung 9 | Kernwissen nur im Spielpfad | Wissen kommt zuerst von Menschen im Spiel und steht im Notizbuch. Zusatzwissen ist freiwillig. |
| Teil 3 | Stil nach Vorbild Studio Ghibli | Spieler im Anime-Stil (Entwurf C). Die Karte passt zum Stil des Spiels. |
| Teil 4 | i-Icons „Wissen für Neugierige“ | Zusatzwissen kommt zum großen Teil über Personen und Dinge. i-Icons bleiben möglich. |

## Entscheidungen
1. **Entdecken statt anweisen.** Keine Aufgabenliste. Pip sagt am Anfang einmal, worum es geht (die gestohlenen Notenblätter). Danach leiten offene Fragen im Notizbuch: Sie sind Neugier und kein Befehl und verschwinden, sobald sie beantwortet sind.
2. **Das Notizbuch** ist immer erreichbar, auch in Rätseln, Gesprächen und auf der Karte. Das Kind schreibt nichts selbst, die Einträge kommen aus Katalogen. Reiter: Melodien, Gelernt, Orchester, Fragen.
3. **Orte und Personen merken sich** den Zustand (siehe Regeln unten).
4. **Menschen erklären, nicht Pip und die Erzählerin.** Gespräche haben immer Auswahl und nie Monologe.
5. **Pip ist Begleiter und Schelm.** Er hilft meist, kann beim Vorgehen in die Irre führen, nie bei Fakten, und gesteht es dann.
6. **Die Karte ist die Stadt.** Alle Stationen sind von Anfang an zu sehen und betretbar. Gesperrt sind nur innere Teile.
7. **Rätsel verlangen Hören.** Zwei Arten, dazu das Zusammensetzen der Celesta.
8. **Instrumente sind eine Sammlung** mit eigener Melodie je Instrument.
9. **Klang wird vorab gerendert** und als Dateien ausgeliefert.

## Regeln

### Zustandsabhängige Reaktionen
Jede Reaktion, die Wissen gibt, hat zwei Flaggen:
- **`gelernt:<wissen>`:** bis zum Ende gelesen, Eintrag im Notizbuch. Bei Abbruch kommt die Reaktion beim nächsten Antippen wieder.
- **`geklaert:<wissen>`:** das Rätsel, das das Wissen braucht, ist gelöst. Das setzt das Rätsel, nicht der Ort.

Beim Antippen wählt das Spiel:

| Zustand | Antwort |
|---|---|
| nicht `gelernt` | das Wissen (noch einmal) |
| `gelernt`, nicht `geklaert` | ein Verweis („Hast du dir dazu nicht etwas aufgeschrieben?“). Die ersten drei Verweise im ganzen Spiel kommen immer, danach bei etwa jedem zweiten Antippen, sonst eine allgemeine Antwort. |
| sonst | die nächste noch nicht gezeigte Reaktion, deren Bedingung stimmt, sonst eine allgemeine Antwort |

Allgemeine Antworten wählt das Spiel zufällig, nie dieselbe zweimal hintereinander. Sie kommen aus einem Pool je Ort und fehlt der, aus einem Pool je Art (Gegenstand, Ansehen, Person; Pip hat einen eigenen). Pools sind klein und gemeinsam, damit die Zahl der Aufnahmen nicht wächst. Der Zufall ist im Test festlegbar. Welche Reaktionen schon liefen, ist Spielstand und kommt nicht in den Suchlauf. Die Zahlen (drei, jedes zweite) sind Einstellungen.

### Notizbuch
- Fester Knopf in der Leiste, per Tastatur erreichbar und beschriftet. Er steht auch in Rätseln und öffnet das Buch darüber, die Eingabe im Rätsel bleibt erhalten.
- **Melodien:** notierte Noten, zuerst ohne Namen („Eine Melodie vom Markt“), bis ein Gespräch den Namen verrät. Dazu Summen-Knopf und der Ausschnitt zum Anhören.
- **Gelernt:** kurze Sätze aus übermitteltem Wissen. **Orchester:** gefundene und fehlende Instrumente. **Fragen:** offene Fragen, abgeleitet aus Katalog und Flaggen.
- Das Notizbuch ist eine Ansicht auf Flaggen und Kataloge, kein eigener Speicher. Dazu kommt ein Zähler für die Verweise.
- Die ersten Einträge werden deutlich gezeigt: Das Buch öffnet sich kurz, die Zeile schreibt sich, der Knopf pulsiert, Pip sagt auf dem Markt, man solle sich alles aufschreiben. Später genügt ein kleines Aufleuchten.

### Gespräche
- Ort-Art `gespraech`. Eine Person sagt ein bis zwei Sätze, dann hat das Kind zwei bis vier Antworten. Die Regel „höchstens zwei Sätze am Stück“ prüft `pruefung.js`.
- Antworten erscheinen nach Bedingungen (Flaggen, Gegenstand, Notizbucheintrag). So kann man das Notenblatt zeigen oder eine Melodie summen. Man kann jederzeit gehen. Keine Antwort straft.
- Eine Antwort kann eine Flagge setzen, Wissen übermitteln, einen Gegenstand geben, eine Station freischalten oder das Gespräch beenden.
- Eine schon gestellte Frage bleibt wählbar. Die Person antwortet kurz und verweist aufs Notizbuch (Regel oben).
- Die Zeile, die das Kind wählt, erscheint als Text ohne Aufnahme. Antworten sind beschriftete Schaltflächen mit Zifferntasten.

### Karte
- Stationen sind Orte der Stadt mit einem oder mehreren Räumen. Man verlässt eine Station nach draußen und wählt auf der Karte die nächste. Kein Knopf springt aus einem Innenraum auf die Karte.
- Die Figur läuft auf dem kürzesten Weg zwischen Stationen, bei „reduzierter Bewegung“ springt sie.
- Jede Station ist betretbar. Geschlossene Teile (die Werkstatt hinter der Ladentür) haben einen Sperrgrund. Davor kann man erkunden, Aushänge lesen und mit Leuten sprechen.
- **Jede Station hat eine Außenansicht** (Fassade, Hof, Kai), in der man ankommt (Einstieg der Station, Wunsch des Auftraggebers am 14.12.2026). Die Innenräume liegen hinter der Tür. Ist ein Innenraum noch geschlossen, bleibt die Außenansicht der Ort für Schaufenster, Aushang und Gespräche, die Tür trägt den Sperrgrund. Die Außenansicht ist ein eigener Raum der Station (`<station>_aussen`) mit Bild `img/szenen/aussen-<station>.jpg`. Das Theater hat ein gemeinsames Außenbild für Büro, Arbeitszimmer, Probensaal, Probebühne, Orchestergraben, Kulissenlager und Zuschauerraum. Der Markt ist selbst draußen.
- Jeder Fortschritt öffnet mindestens ein Nebenziel, eine Regel für das Drehbuch, die `pruefung.js` prüft.
- Eine Station kann durch ein Ereignis neu erscheinen (die Gasse, in die das Blatt wehte).
- Nebenstationen (Instrumente, Zeitwissen) sind „optional“ und bleiben aus dem Suchlauf heraus.
- **Foyer als Verteiler (Wunsch des Auftraggebers am 15.12.2026).** Das Theater hat einen Eingangsraum `foyer` (Bild `img/szenen/foyer.jpg`). Von außen führt die Tür ins Foyer, vom Foyer aus gehen die Türen: Büro (Akt 1, dort das Arbeitszimmer), Probensaal (Akt 2 und 3), schmale Tür zur Bühne mit Probebühne und dahinter dem Kulissenlager (Akt 3 und 4), blaugoldene Doppeltür zum Zuschauerraum und von dort zum Orchestergraben (Akt 4). Nicht erreichbare Türen tragen einen Sperrgrund. Das Foyer hat einen Ausgang nach draußen, kein Raum im Haus springt auf die Stadtkarte. Ein Hausplan (gerahmt an der Foyerwand) kommt als zweiter Schritt mit Akt 2: antippen öffnet eine kleine Hauskarte wie die Stadtkarte, aber nur für die Räume des Theaters.

### Versteckte Nussknacker
- **In jedem Raum steckt ein kleiner Nussknacker** (Idee des Sohnes des Auftraggebers). Das Bild des Raums bleibt unverändert; die Ansicht legt eine kleine Nussknacker-Figur (`img/fig/nuss.webp`, etwa 4 bis 6 Spieleinheiten hoch) an eine Stelle, wo sie im Bild plausibel steht (Regal, Fensterbrett, Gesims, Tisch) und die nicht zum Hauptweg gehört. Antippen gibt eine Belohnung, je Raum nur eine, abwechselnd drei Arten: ein **Instrument** (Fund für die Sammlung, zum Beispiel im Foyer), ein **zusätzlicher Hinweis** (Pip verrät eine Stufe seiner Hilfe für einen noch offenen Rätselort) oder **Nerd-Wissen** (Zusatzwissen zum Raum, im Notizbuch als „Zusatz“ markiert).
- Gefundene Nussknacker zählt das Notizbuch („Nussknacker: 3 von 7“, später je Akt). Wer ihn zum zweiten Mal antippt, bekommt eine freundliche Antwort („Den hast du schon gefunden“) und keine zweite Belohnung. Das Sammeln ist freiwillig: kein Hauptweg und kein Rätsel hängt davon ab (Orte mit `optional:true`, aus dem Suchlauf heraus, aber geprüft auf Erreichbarkeit und gültige Belohnung).
- Der Nussknacker ist kein Hinweis für das Hauptziel: Der zusätzliche Hinweis ist eine Hilfestufe, nie die Lösung. Für Kinder mit Leseschwäche trägt die Figur eine Beschriftung für Screenreader („Versteckter Nussknacker“) und ist per Tastatur erreichbar.

### Hinweise und Pip
- **Hilfe ist subtil und kostet Aufwand (Auftraggeber, 15.12.2026).** Damit Kinder nicht einfach so lange herumtippen, bis die Hilfe kommt:
  1. Pips Stufen werden feiner: Stufe 1 Stimmung, Stufe 2 Richtung, Stufe 3 ein **Verweis auf einen anderen Ort oder Menschen** („Hast du auf dem Markt mal gefragt …?“), nie die Lösung.
  2. **Pip steigert die Stufe nur, wenn das Kind seit der letzten Hilfe etwas Neues getan hat** (einen neuen Ort angetippt, mit jemandem gesprochen, einen neuen Raum betreten, ein neues Wissen). Sonst gibt er einen freundlichen, humorvollen Satz („Ich glaube, du hast dich noch nicht überall umgesehen.“) und die Stufe bleibt. Eine Zeit-Hilfe („nach zwei Minuten kommt ein Hinweis“) gibt es nicht.
  3. **Die stärkste Hilfe liegt in der Welt, nicht bei Pip:** Menschen und versteckte Nussknacker geben Tipps (`tipp:true` im Katalog), Pip stupst nur dorthin. Wer neugierig ist, andere anspricht und Dinge antippt, wird belohnt.
- Drei Stufen: laut denken, Richtung, Ort. Nie die Lösung. Bei Musikrätseln heißt die letzte Stufe „Hast du dir die Melodie nicht aufgeschrieben?“.
- Irreführende Hinweise tragen `irre:true`. Sie sind selten (etwa jeder fünfte), nie die letzte Stufe, nie bei Fakten, führen zu einem Ort mit Reaktion oder Zusatzwissen, und Pip gesteht beim nächsten Antippen.
- Offen, nicht in dieser Fassung: Pip irrt bei Fakten und ein Mensch stellt es sofort mit Humor richtig. Das wird nur gebaut, wenn die Richtigstellung gelingt und nicht belehrend wirkt.

### Melodien und Rätsel
- Der Katalog der Melodien beschreibt je Stück: Name, Ausschnitt, Taktart, Noten (als Daten, aus ihnen entstehen Notenbild und Klang), Hälften, ähnliche Stücke, Instrument, Geschichte.
- **Hören-Ort** (z. B. Drehorgel, Spieluhr): spielt ein Stück, setzt `gehoert:<id>` und schreibt die Noten ohne Namen ins Notizbuch. Der Name kommt aus einem Gespräch (`kennt:<id>`).
- **Beim Finden von Notenblatthälften** summt der Tänzer, was darauf steht. Die ganze Melodie summt er erst beim vollständigen Blatt.
- **Art 1, „Welches Stück passt?“:** Das Blatt mit Summen-Knopf liegt neben dem Klavier. Drei bis vier Ausschnitte erscheinen als Knöpfe Nr. 1 bis 4 ohne Namen, die Reihenfolge ist gemischt. Nur gehörte Stücke kommen vor, mindestens drei, davon mindestens eines dem richtigen ähnlich. Nach der Lösung nennt Tschaikowski den Namen.
- **Art 2, „Die andere Hälfte“:** Tschaikowski spielt den Anfang einer Melodie. Mehrere Hälften liegen verstreut, auch von ähnlichen Stücken. Das Kind legt eine an, und der Tänzer summt sie direkt nach dem Anfang weiter. Eine falsche Hälfte klingt anders, die richtige fügt sich zum Blatt. Zusätzlich hat das Blatt etwas Sichtbares (Taktangabe, Notenbild), damit man es notfalls auch mit den Augen entscheiden kann.
- Die Schwierigkeit steigt über die Akte. Das Drehbuch wählt die Art je Akt.

### Instrumente und Celesta
- 22 Instrumente liegen als Aufnahmen vor. Jedes ist ein Fund (Gespräch, Laden, hinter einer Tür) mit Eintrag unter „Orchester“. Volle Punkte gibt es nur mit allen. Alle Funde sind optional.
- Jedes Instrument spielt seine eigene Melodie (die Celesta die Zuckerfee, die Flöte das Rohrflötenmotiv, die Trompete den Marsch). So braucht es nur etwa ein Dutzend gerenderte Dateien und nicht jede Melodie auf jedem Instrument.
- **Instrumentenbauer** (Station): erklärt die Celesta und gibt die kleine Trommel. **Süßwarengeschäft:** Requisiten für das Zuckerland und eine Flöte. Der Buchladen mit „Nussknacker und Mausekönig“ (1816) und einem Buchhändler, der von E.T.A. Hoffmann erzählt (er starb 1822). Namen, Jahre und Fakten prüft das Drehbuch.
- **Celesta-Aufgabe (Hauptpfad).** Die Celesta im Theater ist kaputt: ein Hämmerchen fehlt, Klangplättchen liegen falsch. Das Kind setzt sie richtig ein. Lange Plättchen klingen tiefer, kurze höher. Das Wissen dazu hat es vom Instrumentenbauer, im Notizbuch steht es. Danach spielt die Celesta die Zuckerfee, die es erst danach gibt. Dafür braucht es die neue Rätselart „zusammensetzen“ mit Teilen und Plätzen.

### Klang
- Melodien, Hälften und das Summen werden **vorab gerendert** und als MP3 im Grundpaket ausgeliefert. Kein Synthesizer im Browser.
- Quelle: echte Mehrfach-Samples einer freien Bibliothek, bevorzugt VSCO 2 CE (wir nutzen sie schon; die Lizenz bei Download prüfen). GarageBand ist eine Rückfalloption: Dort würden die Katalog-Noten als MIDI-Datei geöffnet, mit Apple-Instrumenten gerendert und exportiert. Vor der Verwendung ist die Lizenz der Apple-Klangbibliothek zu prüfen (`AGENTS.md`, Regel 11: freie Lizenz, Urheber in `CREDITS`).
- Werkzeug: SoundCraft (MIDI, Sampler, Hall, Bounce) und `ffmpeg` für die MP3 mit denselben Zuschnitt- und Lautheitswerten wie in `docs/medien.md`.
- Menschlicher: kleine Abweichungen bei Einsatz und Lautstärke, gebundene Töne, Phrasierung, Raumhall.
- Spieluhr und Celesta sind der leichte Fall und lassen sich auch synthetisch gut machen. Das Summen ist der schwere Fall. Hörbar soll eine weiche Flöte oder ein Chor-„Oh“ sein, sichtbar summt der Tänzer (Notenzeichen steigen auf, Zeilen leuchten).
- **Klangprobe vor der Entscheidung:** dieselben vier Takte des Marschs als Apple-MIDI (Vergleich), als Sampler mit Mehrfach-Samples plus Hall und menschlichem Spiel, und als Synthesizer für Spieluhr und Celesta. Der Auftraggeber hört und entscheidet.

## Aufbau (Änderungen)
**Neue Daten**
```js
// Ort mit Zuständen
{id:'kalender', art:'ansehen', ...,
 reaktionen:[
  {id:'jahr', wissen:'jahr1892', lines:['E|...']},          // setzt gelernt:jahr1892 nach dem Lesen
  {id:'spaeter', wenn:['gelernt:jahr1892'], lines:['E|...']}],
 sonst:[['P|...'],['P|...']]}                                // allgemeine Antworten, zufällig
// Gespräch
{id:'buchhaendler', art:'gespraech', ...,
 start:[{wenn:['kennt:marsch'], knoten:'wieder'}, {knoten:'hallo'}],
 knoten:{hallo:{lines:['B|...'], optionen:[
   {text:'...', weiter:'hoffmann'},
   {text:'...', braucht:['gehoert:marsch'], weiter:'melodie'},
   {text:'...', ende:true}]}}}
// Hören-Ort
{id:'drehorgel', art:'hoeren', melodie:'marsch', ...}
// Katalog (Formbeispiel, nicht die Melodie)
const MELODIEN={marsch:{name:'Marsch', ausschnitt:'nk/marsch', takt:'4/4',
  noten:[['c5',2],['e5',1],...], haelften:['marsch_a','marsch_b'], aehnlich:['trepak'], instrument:'trompete'}};
```
Weitere Kataloge: `WISSEN` (id, Text, Reiter, optional), `FRAGEN` (Auslöser-Flagge, Antwort-Flagge, Text). Sprecher von Nebenfiguren bekommen eigene Kürzel neben E, T, P, K.

**Karte:** `KARTE.stationen` mit Name, Lage, Räumen und Wegen. Ein Ausgang mit `darstellung:'karte'` öffnet die Karte und hat kein festes Ziel mehr. Die Karte zeichnet ein Bild im Stil des Spiels (`img/karte.jpg`, Strang `medien`) mit SVG-Markierungen darüber.

**Zustand:** `welt` wird um `gesehen` (gezeigte Reaktionen), `zaehler` (Verweise) und die Flaggen erweitert. Ein alter Stand von `nuss-v2` lädt weiter, fehlende Felder werden ergänzt.

**Dateien (Vorschlag, die Tabelle in `AGENTS.md` wird im Plan angepasst):** Kataloge und Regeln im Strang `kern` (`welt.js`, `pruefung.js`, `raeume.js`, neu `katalog.js`), Notizbuch, Gespräche, Karte und Rätselansichten im Strang `ansicht`, `audio/mel/**` und `img/karte.jpg` im Strang `medien`, Paket im Strang `offline`.

## Vorschlag für die erste Umsetzung (Prototyp 2)
Nur das, was die neuen Ideen zeigt: Karte mit drei Stationen (Markt, Theater, Instrumentenbauer), Hören-Ort auf dem Markt, Notizbuch (Melodien, Gelernt, Fragen), zustandsabhängige Reaktionen, Gespräche mit Tschaikowski und dem Instrumentenbauer (Celesta erklärt, kleine Trommel), Rätsel Art 1 mit drei bis vier Stücken, Summen mit gerenderten Dateien. Später: Art 2, Celesta-Aufgabe, verwehtes Blatt, Buchladen, Spieler im Anime-Stil.

## Tests
- **Unit (`node --test`):**
  - Reaktionen: festgelegter Zufall, nie derselbe Satz zweimal hintereinander, die ersten drei Verweise immer.
  - Gespräche: höchstens zwei Sätze am Stück, jeder Knoten erreichbar und mit Ausgang, jede Antwort führt weiter oder beendet.
  - Wissen: Jedes Rätsel hat vorher eine Quelle für „gehört“ und „benannt“, mindestens drei Optionen, mindestens eine ähnliche.
  - Hinweise: drei Stufen, letzte nie `irre`, jede Irreführung führt zu einem Ort mit Reaktion.
  - Karte: jede Station erreichbar, jeder Fortschritt öffnet ein Nebenziel.
  - Verwehtes Blatt: liegt wieder aufnehmbar da.
  - Noten: gültige Töne, Hälften ergeben ganze Takte, alle Audiodateien vorhanden, Dateiliste des Grundpakets vollständig.
  - Vertonung nur für Räume mit `fertig:true`, einschließlich der Pools, dazu eine Wortprüfung auf „Tänzer“ und „Tänzerin“ in Zeilen.
- **Suchlauf:** zählt nur Fortschrittsflaggen. Optionale Orte prüft ein eigener Lauf auf Erreichbarkeit. Maß für „nicht linear“: in den meisten Zuständen mindestens zwei weiterführende Schritte, Ausnahmen markiert das Drehbuch als `engpass`.
- **E2E (Playwright):** Notizbuch immer erreichbar, erster Eintrag deutlich sichtbar, Gespräch per Tastatur, Reise zwischen drei Stationen, beide Rätselarten, Spielstand nach Neuladen, anderer Satz beim Wiederbesuch.
- **Von Hand:** Klangprobe, dann zwei bis drei Kinder (Hören sie falsche Hälften heraus? Merken sie Pips Irrtum?), iPad, Barrierefreiheit von Gesprächsantworten und Notizbuch mit Fokus.

## Annahmen
Diese Punkte wurden im Gespräch vorgeschlagen und nicht ausdrücklich bestätigt:
- Die Zahlen für die Verweise (die ersten drei immer, danach etwa jeder zweite) und für Pips Irrtümer (etwa jeder fünfte Hinweis).
- Reisen nur über den Ausgang einer Station, kein Kartenknopf aus Innenräumen.
- Die Zeile, die das Kind wählt, erscheint nur als Text, ohne Aufnahme.
- Neue Nebenfiguren sprechen mit eigenen Stimmen oder als Text. Das legt das Drehbuch fest, weil jede Aufnahme Kosten hat.
- Pro Instrument eine eigene Melodie statt jeder Melodie auf jedem Instrument.
- Die Erklärung der Celesta (Tasten, Hämmerchen, Stahlplättchen über Holzresonatoren) prüft das Drehbuch.
- Ob das Finale (M5) etwas daraus macht, welche Instrumente man gefunden hat, ist offen.
