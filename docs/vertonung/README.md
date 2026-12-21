# Vertonung: Werkzeug und Ablauf

Alle gesprochenen Texte des Spiels werden vorgelesen. Das Werkzeug `tools/vertonung/` bereitet die Aufnahmen vor, sortiert sie ein, prüft sie und zeigt sie zur Abnahme. **Es erzeugt nichts selbst, braucht keinen Schlüssel und fragt kein Netz an.** Erzeugt wird von einer Agentensitzung mit den Werkzeugen von Artlist und ElevenLabs (MCP); das Werkzeug liefert ihr die Auftragsliste und nimmt die heruntergeladenen Dateien entgegen. Voraussetzung: `ffmpeg` und `ffprobe` im Pfad (das Werkzeug meldet es, wenn sie fehlen).

Aufruf: `npm run vertonung -- <befehl> [--akt 1] [--raum markt] [--sprecher T] [--auch-unfertige] [--json]` (`--akt 0` oder `--akt uebergreifend`: Sätze ohne Raum, `--mit-leer`: auch die Stimmungssätze `LEER-…`).

| Befehl | Was er tut |
|---|---|
| `liste` | alle gesprochenen Zeilen (Kennung, Raum, Akt, Sprecher, Text, Schlüssel, Zeichen, Stand), gleiche Texte desselben Sprechers einmal; Summen je Sprecher und Dienst mit geschätzten Credits; `--json`, `--nur-offen` |
| `auftrag` | schreibt `vertonung-arbeit/auftraege/auftrag-<name>.json` für die Agentensitzung (`--name`) |
| `einsortieren` | nimmt Dateien aus `vertonung-arbeit/eingang/` entgegen, bearbeitet nach, legt Kandidaten in `vertonung-arbeit/kandidaten/` ab |
| `pruefen` | misst und prüft jeden Kandidaten (mit Whisper, wenn da), schreibt den Befund neben den Kandidaten |
| `abnahme` | schreibt `vertonung-arbeit/abnahme/<name>.html` für einen Akt oder Raum (`--akt`, `--raum`) |
| `uebernehmen` | `--entscheidungen datei.json`: kopiert die gewählten Kandidaten nach `audio/vo/<Schlüssel>.mp3`, schreibt `docs/vertonung/aufnahmen.json` und vermerkt sie als **abgenommen**; mit `--vorab` (Einbau nach dem Befund der Prüfung, der Auftraggeber hat noch nicht gehört) bleiben sie **eingebaut**; `--ziel <Ordner>` für eine Probe |
| `vorlaeufig` | `--quelle <Ordner> --zeilen <Datei.json> --modell "<Modell>"`: legt lokal erzeugte Platzhalter (Qwen3-TTS) für Zeilen ohne Aufnahme nach `audio/vo` und vermerkt sie im Nachweis mit `vorlaeufig`; ersetzt nie eine vorhandene Aufnahme |

`vertonung-arbeit/` steht in `.gitignore`. Neue Texte bleiben ohne endgültige Aufnahme, solange ihr Raum `fertig:false` hat (`AGENTS.md`, Regel 8; seit dem 21.12.2026 dürfen dort vorläufige Platzhalter liegen); `liste` und `auftrag` zeigen ohne `--auch-unfertige` deshalb nur Räume mit `fertig:true`. Das Werkzeug setzt `fertig` nie.

## Schlüssel einer Aufnahme
Der Dateiname einer Aufnahme (`audio/vo/<Schlüssel>.mp3`, in diesem Dokument und im Werkzeug „Hash“ oder „Schlüssel“) ist die Prüfzahl der Zeile „Sprecher|Text“ (`aufnahmeSchluessel` in `aufnahme.js`; Zeilen ohne Kürzel spricht die Erzählerin `E`). Das Spiel, die Tests und das Werkzeug rechnen mit genau dieser Funktion. Sagen zwei Figuren denselben Satz, hat jede ihren Schlüssel und ihre Datei (der Stand „gleicher Text bei anderem Sprecher“ in `liste` ist nur eine Auskunft). Ändert sich ein Text oder der Sprecher einer Zeile, passt keine alte Aufnahme mehr: Die Zeile ist ohne Aufnahme (Schutz „Geschriebenes = Gehörtes“), die alte Datei steht dann unter „verwaist“ in `liste`. Bis zum 21.12.2026 hieß die Datei nach der Prüfzahl nur des Textes; die einmalige Umstellung (`tools/aufnahmen-umstellen.js`, Zuordnung in `docs/vertonung/umstellung-2026-12-21.json`) hat alle Dateien und Schlüssel umgeschrieben, die Abnahmeseite schreibt gespeicherte Urteile mit alten Schlüsseln beim Laden einmal um.

## Stand einer Zeile
| Stand | Bedeutung |
|---|---|
| keine | keine Aufnahme, kein Kandidat |
| vorläufig | Platzhalter aus einer lokalen Erzeugung (Qwen3-TTS, eigene Platzhalterstimme je Figur, ohne Regie), liegt in `audio/vo` und läuft im Spiel, damit man alles hören kann (Entscheidung vom 21.12.2026); zählt als offen: `auftrag` bestellt die Zeile weiter, `uebernehmen` ersetzt den Platzhalter |
| Kandidat | erzeugt und einsortiert, noch nicht im Spiel |
| eingebaut | liegt in `audio/vo` und läuft im Spiel, der Auftraggeber hat sie noch nicht abgenommen (Entscheidung vom 20.12.2026: Einbau vor der Abnahme ist erlaubt) |
| abgenommen | der Auftraggeber hat sie auf der Abnahmeseite gehört und genommen; im Nachweis steht `abgenommen` mit Datum |
| veraltet | Text, Sprecher, Stimme oder Sprechfassung haben sich seit der Aufnahme geändert |
| alt | Aufnahme aus der Zeit vor dem Werkzeug, ohne Nachweis |

„Neu erzeugen“ nimmt einer eingebauten Aufnahme die Abnahme wieder; sie bleibt im Spiel, bis die neue übernommen ist.

## Takes und Verlauf
Jede Aufnahme eines Satzes ist ein Take (`<Schlüssel>-1`, `<Schlüssel>-2` …). `docs/vertonung/verlauf.json` (schreibt nur `uebernehmen`) hält je Satz alle Takes fest: Urteil (eingebaut, abgenommen, verworfen), Grund im Wortlaut des Auftraggebers, Datum, Sprechfassung des Takes, dazu unter `textwechsel` jeden Satz, dessen Text nach der Abnahme geändert wurde (alter Schlüssel, neuer Schlüssel, Grund). Die Abnahmeseite zeigt den Verlauf je Take.
- **Outtakes für den Bonus:** Auf der Abnahmeseite je Take „als Outtake für den Bonus vormerken“. `uebernehmen` legt die Datei dann nach `docs/medien-quellen/verworfen/<rolle>--<Schlüssel>-<k>.mp3`, schreibt die Zeile in die Liste dort und vermerkt `outtake` im Verlauf.
- **Alte Urteile:** Die Seite kopiert immer alle Urteile aus dem Browser. Ein „neu erzeugen“, dessen Take mit demselben Grund schon verworfen ist und zu dem es einen jüngeren Take gibt, räumt die Seite beim Laden weg, und `uebernehmen` überspringt es (keine doppelte Erzeugung).

## Dateien in `docs/vertonung/` (von Hand gepflegt, außer `aufnahmen.json`)
- `besetzung.json`: je Sprecherkürzel Rolle, Dienst (`artlist` oder `elevenlabs`), Stimme (Name, Kennung, Art: entworfen oder aus der Bibliothek), Modell, Nachbearbeitung (`tempo`, `formanten`, `halbtoene`), Stand (gewählt oder offen), Lizenzvermerk; dazu die Kostensätze je Dienst (Artlist rund 0,2, ElevenLabs `eleven_v4` rund 0,5 Credits je Zeichen der Sprechfassung). Ein Test prüft, dass jedes Kürzel des Spiels darin steht (nicht umgekehrt: Der kleine Nussknacker steht unter `nussknacker`, bis der Kern-Strang sein Kürzel anlegt).
- `aussprache.json`: Wort → Lautschrift (IPA). `pruefen:true` heißt: nicht sicher, wird nicht eingesetzt, die Stelle bekommt den Befund „Aussprache prüfen“. Eingesetzt wird nur bei ElevenLabs (als `/…/`); Artlist (Eleven v3) kennt keine Lautschrift.
- `lautmalerei.json`: Geräusche, die das Spiel selbst spielt (Ding, Ting, Knack, Klick …): Als eigener Satz am Anfang oder Ende fallen sie aus der Sprechfassung; Pips „Bumm!“ und „Hatschi!“ bleiben.
- `zaehlstellen.json`: Stellen mit Zählen (Liste B der Sprachdurchsicht) samt Stück, daraus folgt die Taktart aus `raeume/katalog.js`.
- `sprechfassungen.json`: Schlüssel (Sprecher und Text) → von Hand gesetzte Sprechfassung (ersetzt die automatische); sagen zwei Sprecher denselben Satz, braucht jeder seinen Eintrag.
- `aufnahmen.json`: Herkunftsnachweis, eine Zeile je Aufnahme in `audio/vo` (Schlüssel als `hash`, Sprecher, Stimme, Dienst, Modell, Datum, Sprechfassung, Kennung der Erzeugung). Schreibt nur `uebernehmen`.
- `sprechfassung-regeln.md`: die Regeln der Sprechfassung.

## Sprechfassung (automatisch)
Die Wörter bleiben, wie sie angezeigt werden; ein Test (`tests/vertonung-werkzeug.test.js`) prüft die Grundregel für jede Zeile des Spiels. Erlaubt sind Regieanweisungen in `[…]`, Lautschrift, Groß- und Kleinschreibung, Satzzeichen, Zahlen und Jahre als Wörter (1892 → achtzehnhundertzweiundneunzig) und weggelassene Lautmalerei. Zählsätze („eins, zwei, drei“) werden erkannt: ElevenLabs bekommt `[zählt rhythmisch, die Eins stark betont] EINS – zwei – drei [normal]`, Artlist nur `EINS – zwei – drei`; sie brauchen **zwei Aufnahmen** (der Auftraggeber wählt). Die Taktart je Stelle kommt aus dem Katalog, wo die Zeile ein Stück nennt oder `zaehlstellen.json` es sagt; sonst oder bei falscher Zählweise steht „Taktart prüfen“ im Befund.

## Ablauf in der Agentensitzung
1. `npm run vertonung -- liste --akt 1 --auch-unfertige`, dann `npm run vertonung -- auftrag --akt 1 --auch-unfertige --name akt1`. Der Auftrag nennt je Aufnahme `id` (`<Schlüssel>-<k>`), Stimme, Modell, Sprechfassung (genau dieser Text, nichts ergänzen), `ziel` und `protokoll`; die Aufnahmen sind in Stapel zu je 20 geteilt.
2. **Vor jedem Stapel den Kontostand abfragen** (Artlist: `get_balance`; ElevenLabs: `account_get_usage`) und mit `credits` des Stapels vergleichen. Reicht es nicht oder weicht die Rechnung stark ab: anhalten und fragen.
3. **Nie doppelt erzeugen** (jede Erzeugung kostet, ein Wiederholen bei Fehlern ebenso): Vor jeder Aufnahme prüfen, dass `ziel` und `protokoll` nicht schon im Arbeitsordner liegen (auch nicht in `eingang/erledigt/` oder `kandidaten/`). Nach jeder Erzeugung **sofort** das Protokoll schreiben, auch bei Fehlschlag (`erzeugt:false`).
   - Artlist: `generate_voiceover` mit `voiceId` (die Kennung aus dem Auftrag ist die Zahl), `text` = Sprechfassung, Sprache Deutsch (Einstellungen mit `get_model_config` ansehen, Voreinstellungen lassen; Tempo und Klangfarbe macht das Werkzeug später). Dann `get_generation_status` bis fertig, `download_generation`.
   - ElevenLabs: `creative_generate_speech` mit `voice_id` aus dem Auftrag, `model_id` `eleven_v4`, `text` = Sprechfassung (eine Erzeugung, kein Wiederholen); fertige Datei über die Links der Erzeugung laden.
4. Die Datei als `vertonung-arbeit/eingang/<Schlüssel>-<k>.mp3` ablegen und daneben `<Schlüssel>-<k>.json`:
   `{"erzeugt":true,"dienst":"artlist","kennung":"<Kennung der Erzeugung>","credits":<tatsächlich berechnet>,"stimme":"<Kennung>","modell":"…","zeit":"<ISO-Zeit>"}`
5. `npm run vertonung -- einsortieren`, `… pruefen`, `… abnahme --akt 1 --auch-unfertige`, die Seite über einen lokalen Server im Hauptordner des Arbeitsordners öffnen (`python3 -m http.server <Port>`, Pfad `/vertonung-arbeit/abnahme/akt1.html`). Der Auftraggeber hört, wählt „diese nehmen“ oder „neu erzeugen“ mit Grund und kopiert die Entscheidungen.
6. Entscheidungen in eine Datei legen, `npm run vertonung -- uebernehmen --entscheidungen datei.json`, dann `npm run paket`, `npm run doku`, `npm test`. „Neu erzeugen“ erscheint beim nächsten `auftrag` mit dem Grund als neue Aufnahme (`<Schlüssel>-<k+1>`).
7. Nach dem Lauf: Verbrauch in `docs/kosten.md` (durch die Integration).

Was `einsortieren` tut: Nachbearbeitung laut Besetzung (Tempo mit `atempo`, Formanten mit `tools/vertonung/formanten.py`), Stille vorn auf rund 90 ms, hinten auf rund 150 ms kürzen, Lautheit auf den Mittelwert der vorhandenen Aufnahmen unter `audio/vo/` bringen (gemessen, gemerkt in `vertonung-arbeit/ziel-lautheit.json`; heute rund −18 LUFS), Format wie die vorhandenen Dateien (MP3, 64 kbit/s, 44,1 kHz, mono).

## Prüfung mit Whisper (optional)
`pruefen` misst immer Dauer, Wörter je Minute, Lautheit, Spitze und Stille in der Mitte. Mit Python, `faster-whisper` und dem Modell `small` im lokalen Zwischenspeicher kommt die Mitschrift dazu (Wortfehler, mitgesprochene Regieanweisung, bei Zählsätzen Abstände und ob die Eins lauter ist). Python wählt die Umgebungsvariable `VERTONUNG_PYTHON` (sonst `python3`); fehlt Whisper, steht „nicht mitgeschrieben“ im Ergebnis, nichts bricht ab. Es werden keine Modelle geladen (`local_files_only`). Die Formanten-Verschiebung der Teedame braucht außerdem `numpy`, `soundfile` und `pyworld`.
