# Textstudio: Texte bearbeiten, freigeben, vertonen (Entwurf zur Freigabe)

Anlass (Auftraggeber, 15.12.2026): Das Drehbuch soll fester Bestandteil des Projekts sein und mehr als ein Lesetext. Man soll Texte direkt anpassen und freigeben können, daraus sollen die Sprachaufnahmen entstehen, möglichst von dort angestoßen. Stimmen sollen vor dem Einsatz freigegeben werden (die österreichische Färbung der Erzählerin „Susi“ gefällt nicht), einzelne Sätze sollen sich neu erzeugen lassen (Beispiel: die Erzählerin spricht „Obö“ statt „O-bo-e“). Für weitere Spiele wünscht er ein **Charakterstudio** (Aussehen und Stimme entwickeln).

## Entscheidungen des Auftraggebers
1. **Texte liegen in einer eigenen Datei mit festen Nummern** (`texte.js`). `raeume.js` verweist nur noch auf die Nummern.
2. **Vertonung: Aufträge plus Claude-Befehl.** Das Tool schreibt eine Auftragsliste (mit Kostenschätzung); in Claude Code erzeugt ein Befehl (`/vertonen`) die Aufnahmen mit Artlist, weil die Stimmen nur über Claude erreichbar sind, nicht direkt aus einer Webseite.
3. **Stimmen werden freigegeben**, bevor sie benutzt werden, und **einzelne Zeilen lassen sich neu erzeugen**.

## Bausteine
### 1. Textdatei `texte.js` (Strang `kern`, Aufgabe K17)
- Eine Zeile = ein Eintrag: `{id:'FOY-ANF-07', s:'T', t:'Text …', status:'entwurf'|'freigegeben', notiz:'…'}` (der Sprecher steht im Eintrag, nicht mehr als Präfix `T|` im Text; die Ansicht bekommt weiterhin `T|Text`).
- `raeume.js` und `KATALOG` verweisen mit der Nummer (`'@FOY-ANF-07'`); beim Laden (`raeume.js` baut `RAEUME` aus den Daten) werden die Nummern durch `S|Text` ersetzt, die Schnittstelle zur Ansicht bleibt gleich. Tests: jede Nummer ist definiert, jede Zeile wird benutzt (keine Waisen), Nummern sind eindeutig, Sprecher gültig.
- Die Nummern entstehen einmalig durch eine automatische Umstellung (Raum-Kürzel, Ort, Laufnummer) und bleiben danach unverändert. Änderungen am Text ändern die Nummer nie.
- Ein Eintrag hat einen **Aufnahmestand**: gesprochener Text (nach Aussprache-Ersetzung) → Hash → `audio/vo/<hash>.mp3` vorhanden oder nicht. Das Tool zeigt: *Entwurf*, *Freigegeben, ohne Aufnahme*, *Freigegeben und vertont*, *Geändert, Aufnahme veraltet*.

### 2. Textstudio (Werkzeug `tools/textstudio.js`, neuer Strang `texte`)
Ein kleiner lokaler Server (Node, ohne Pakete, nur `127.0.0.1`, keine Anfragen nach außen, Regel 11) mit einer Seite, die das Drehbuch (Lesemodus, siehe `tools/drehbuch.js`) um Bearbeiten ergänzt:
- Ansicht wie das Drehbuch (Räume, Orte, Gespräche als Baum mit Bedingungen in Worten), jede Zeile mit Nummer, Sprecher, Text.
- **Bearbeiten:** Klick auf eine Zeile öffnet ein Eingabefeld (Länge, Warnung bei mehr als zwei Zeilen je Gesprächsknoten, Wortliste „schwer für Klasse 4“ als Hinweis, Vorschlag zur Aussprache). Speichern schreibt `texte.js` und prüft sofort mit `PRUEFUNG` (Sprecher, Form, Wissensreihenfolge); Fehler stehen an der Zeile.
- **Freigeben:** je Zeile, je Ort oder Gespräch und je Raum („Raum freigeben“ setzt `fertig:true` erst, wenn alle Zeilen des Raums freigegeben sind; nur der Auftraggeber löst das aus, Regel 8).
- **Kommentare** je Zeile (Notiz) für Rückfragen; Verlauf der Änderungen je Zeile (alt → neu, Zeitpunkt) in `texte.verlauf.json`.
- **Vorhören:** Ist eine Aufnahme zum aktuellen Text vorhanden, spielt ein Knopf sie ab.
- **Vertonung beauftragen:** Zeilen anwählen (oder „alle freigegebenen ohne Aufnahme“), das Tool schreibt `vertonung/auftraege.json` (Zeilen mit Nummer, Sprecher, gesprochener Text, Stimme, geschätzte Kosten, Grund: neu, geändert, neu erzeugen) und zeigt die Summe.
- **Neu erzeugen** (einzelne Zeile): erzwingt eine neue Aufnahme auch bei gleichem Text (zum Beispiel wegen schlechter Betonung); die alte Datei bleibt, bis die neue freigegeben ist.
- Die Seite ist in Alltagssprache, mit Tastaturbedienung, und läuft auf Mac und iPad (Netz im Haus: nur auf ausdrücklichen Wunsch freigeben).

### 3. Aussprache (`vertonung/aussprache.json`)
Wörter, die die Stimme falsch spricht, werden **nur für die Aufnahme** ersetzt, der angezeigte Text bleibt: zum Beispiel `Oboe → O-bo-e`, `Orchestrion → Orches-trion`, `Tschaikowski → Tschai-kofski`, `Celesta → Tschel-esta`. Der Hash der Aufnahme beruht auf dem ersetzten Text. Das Tool schlägt Ersetzungen vor, wenn der Auftraggeber „klingt falsch“ an einer Zeile markiert, und merkt sich Wort und Ersetzung für alle Zeilen. Änderung der Aussprache veraltet die betroffenen Aufnahmen (Auftrag nötig).

### 4. Vertonen (`/vertonen`, Claude-Befehl im Projekt, `.claude/skills/vertonen/SKILL.md`)
Der Befehl liest `vertonung/auftraege.json`, nennt zuerst **die Kosten** (Credits nach `get_generation_cost`) und wartet auf Zustimmung, erzeugt die Aufnahmen mit der Stimme je Sprecher (siehe `stimmen.json`), mehrere Sätze je Auftrag mit `<break time="2.0s" />` getrennt und an den Pausen geschnitten (wie in `STATUS.md`), benennt die Dateien nach Hash (`audio/vo/<hash>.mp3`, gleiches Hashverfahren wie `app.js`), prüft Länge und Pegel, schreibt den Stand zurück (Zeile → vertont), läuft `npm run paket` und `npm test` und meldet das Ergebnis. Fehler einzelner Zeilen stoppen nicht die anderen. Aufnahmen werden erst nach dem Vorhören im Textstudio als „abgenommen“ markiert.

### 5. Stimmenfreigabe (`vertonung/stimmen.json`, Tool „Stimmen“)
- Je Sprecher eine **Stimme** (Artlist-Stimme, Tempo, Einstellungen), eine **Stimmprobe** (ein Satz, den der Auftraggeber vorhören kann) und einen Status (*Vorschlag*, *freigegeben*).
- Neue Stimme einrichten: Claude erzeugt zu einem Sprecher mehrere Proben (mehrere deutsche Stimmen aus `list_voices`, bevorzugt ohne Dialektfärbung), der Auftraggeber hört und gibt eine frei. Erst dann werden Aufnahmen mit ihr erzeugt. Wechselt die Stimme eines Sprechers, sind alle seine Aufnahmen veraltet (Auftrag mit Kostenschätzung, nie ohne Zustimmung).
- Aktueller Stand: Erzählerin „Susi“ (österreichische Färbung, **soll ersetzt werden**), Pip „Curiosity“, Tschaikowski „Professor“, Mäusekönig „Keen“; für Buchhändler (B) und Drehorgelspieler (D) fehlen Stimmen.

### 6. Charakterstudio (später, eigenes Vorhaben)
Für weitere Spiele: Figuren entwickeln (Aussehen mit Artlist-Stilvorlage, Stimme mit Probe und Freigabe, Kurzbeschreibung, Aussprachelexikon) und für mehrere Spiele wiederverwenden. Ein eigener Entwurf, wenn der Textstudio-Ablauf steht. Datenformat von `stimmen.json` und Figurenliste so wählen, dass sie in ein Charakterstudio übernommen werden können (eine Datei je Figur, wiederverwendbar).

## Drehbuch im Projekt
`tools/drehbuch.js` (Generator, Lesemodus) kommt ins Projekt (Strang `texte`), `npm run drehbuch` erzeugt `docs/drehbuch.html` und `docs/drehbuch.md` (Stand der Daten); das Textstudio nutzt denselben Aufbau.

## Dateien und Zuständigkeit (Änderung in `AGENTS.md`, mit der Integration)
| Strang | Dateien |
|---|---|
| texte (neu) | `texte.js`, `tools/textstudio.js`, `tools/textstudio/**`, `tools/drehbuch.js`, `vertonung/**`, `.claude/skills/vertonen/SKILL.md`, `tests/texte.test.js`, `tests/textstudio.test.js`, `docs/drehbuch.*` |
| kern | `raeume.js` (Verweise auf Nummern, ohne Text) |
`audio/vo/**` bleibt beim Strang `medien`; die Aufnahmen erzeugt der Befehl `/vertonen` auf Anweisung des Auftraggebers (Regel 8: `fertig:true` setzt nur er).

## Reihenfolge
K17 (Textdatei) → Drehbuch ins Projekt → Textstudio (Lesen, Bearbeiten, Freigeben) → Aussprache und Neu-Erzeugen → Stimmenfreigabe und `/vertonen` → erste Vertonung (nach Freigabe der Texte und der Stimmen). Charakterstudio später.
