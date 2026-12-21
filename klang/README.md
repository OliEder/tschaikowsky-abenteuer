# Klangwerkstatt

Ein Notentext je Stück, viele Klangfassungen. Aus `klang/stuecke/<id>.json` (unsere Abschrift gemeinfreier Partituren)
und `klang/profile/<name>.json` rendert `klang/render.py` mit einem eigenen Sampler (Python + NumPy) WAV und MP3 nach
`audio/stuecke/<id>/`. Entwurf: `docs/superpowers/specs/2026-12-15-klangwerkstatt-design.md`.

Stand 15.12.2026 (Phase 1). **Alle Fassungen sind technisch geprüft, aber nicht gehört.** Ob sie gut klingen,
entscheidet der Auftraggeber beim Hören.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `klang/stuecke/<id>.json` | Notentext: Kopf (Quelle, Tonart, Takt, Tempo, Form, Phrasen, Katalog-Melodie), alle Stimmen mit Ereignissen, `unsicher[]`, `auffuehrung` (Pegel, Agogik, Hall) |
| `klang/abschrift/<id>.py` | Abschrift als Programm (lesbarer als JSON; erzeugt den Notentext). `arabisch.py` wandelt die frühere Notenliste um |
| `klang/profile/<name>.json` | Fassungen: `orchester`, `spieluhr`, `summen`, `summen-chor`, `klavier`, `celesta`, `drehorgel` |
| `klang/render.py` | Renderer (Aufruf unten), schreibt WAV, MP3, `audio/stuecke/index.json`, `klang/berichte/<datei>-dateiwahl.txt` |
| `klang/sampler.py` | Sampler: Zonen aus Decent-Sampler-Presets und VSCO-Ordnern, gemessene Tonhöhe je Datei, Velocity-Schichten, Round Robin, Schleifen, Hüllkurven, Humanisierung, Raumhall, Filter, MP3 |
| `klang/instrumente.py` | Instrumente (Name → Sample-Dateien, Spielparameter, Lizenz) |
| `klang/notentext.py`, `klang/fassungen.py` | Notentext laden/prüfen/Zeitachse; Profil anwenden |
| `klang/pruefe.py` | Technische Prüfung je Datei (Bericht `klang/berichte/<datei>.json`, Übersicht `uebersicht.txt`) |
| `klang/reduktion.py` | spielbarer Satz aus Begleitstimmen (Celesta, Klavier, Spieluhr) und Spielbarkeitsprüfung |
| `klang/stimme_zonen.py` | Einzeltöne der Solostimme aus VocalSet schneiden (Summen A) |
| `klang/vergleich.py` | vorher/nachher: Messungen und Spektrogramme (`klang/berichte/vergleich/`) |
| `klang/pdfnoten.py` | liest die mit LilyPond gesetzte Partitur (PDF, Vektoren): Glyphen, Notenlinien, Taktstriche, Schlüssel, Vorzeichen, Beschriftungen, Bögen, Gabeln → klingende Tonhöhen je Takt und Zeile |
| `klang/abgleich.py` | Abgleich Notentext ↔ gesetzte Partitur je Takt und Stimmgruppe (Bericht `klang/berichte/abgleich-<id>.json`) |
| `klang/angaben.py` | Vortragsangaben aus der gesetzten Partitur in den Notentext (Format 2; Bericht `klang/berichte/angaben-<id>.json`) |
| `klang/musicxml.py` | MusicXML-Ausgabe, eigener Leser und Prüfungen (`klang/noten/<id>.musicxml`, `<id>-melodie.musicxml`) |
| `klang/erzeugen.sh` | Notentexte neu erzeugen: Abschriften, dann Angaben, dann Abgleich |
| `klang/stimmung.py`, `klang/stimmgabel.py` | Stimmung prüfen (Zonen, Einzelstimmen, Mischung) und Prüfdateien mit Sinuston (`audio/pruef/`) |
| `klang/zeiten.py` | Zeiten der Melodie in jeder fertigen Datei (`audio/stuecke/zeiten.json`, je Fassung `zeiten` in `index.json`) und ihre Messung (`klang/berichte/zeiten.txt`) |
| `klang/test_klang.py` | Tests (`python3 -I -m unittest discover -s klang -p 'test_*.py'`) |
| `klang/config.json` | **lokale Pfade** (Samples, Partitur-PDFs, Ordner für Rohdateien; steht in `klang/.gitignore`), Vorlage `klang/config.beispiel.json`; gelesen von `klang/pfade.py`, das alle Skripte benutzen. Fehlt ein Eintrag, melden die Skripte ihn mit Namen, die betroffenen Tests werden übersprungen |
| `klang/pfade.py` | Pfade an einer Stelle (Projektwurzel, `config.json`, Arbeitsordner `arbeit/`) |
| `klang/pruefe_noten.py` | Prüfungen eines Notentexts ohne Samples und PDF: Struktur, Umfang je Instrument, Tonart, Abdeckung; `--vergleich` und `pruefsumme()` belegen, dass Takte unverändert blieben |
| `klang/quellen/` | kleine Textquellen eigener Arbeit (`arabischer-tanz-noten.json`, die frühere Notenliste, aus der `abschrift/arabisch.py` umwandelt) |
| `klang/arbeit/` | Vorgabe für erzeugte Rohdateien (`audio/stuecke`, `audio/spiel`, `abgabe-*`), nicht eingecheckt; das Projekt-`audio/` wird von keinem Skript beschrieben |
| `klang/tonhoehen.json` | gemessene Tonhöhe jeder benutzten Sample-Datei (Cache, Schlüssel relativ zur Bibliothek) |
| `klang/phase1.sh` | alle Fassungen der Phase 1 rendern und prüfen (~15 min) |
| `audio/stuecke/<id>/<id>-<profil>[-<von>-<bis>].mp3` | Fassungen (Mono, 44,1 kHz, 96 kbit/s, −18 LUFS); `.wav` daneben = Master (24 bit, Stereo, Spitze −3 dBFS; nicht fürs Offline-Paket) |
| `audio/stuecke/index.json` | Katalog: je Stück Quelle der Noten, je Fassung Datei, Dauer, Takte, Tempo, Oktave der Melodie, Balance, unsichere Takte, Sample-Quellen, Nennungen; oben `credits` (alle nötigen Nennungen) |

Python nur mit `python3 -I`, nur NumPy; ffmpeg/ffprobe für Dateien. Pfade außerhalb des Repositorys stehen nur in `klang/config.json` (siehe `pfade.py`);
erzeugte Rohdateien (`audio/stuecke/`, `audio/spiel/`, WAV) liegen im Ordner „arbeit“ der Konfiguration (Vorgabe `klang/arbeit/`), nie im Projekt-`audio/`; die fertigen MP3 übernimmt `medien`. In den älteren Abschnitten unten steht `audio/…` für diesen Arbeitsordner, `../dl/…` für den Ordner „dl“ der Konfiguration.

## Aufruf

```sh
python3 -I klang/render.py marsch orchester 1 16 --mp3        # Ausschnitt Takte 1–16
python3 -I klang/render.py arabisch orchester --mp3           # ganzes Stück (nur bei "vollstaendig": true)
python3 -I klang/render.py walzer summen 34 60 --tempo 150    # Tempo in der Einheit des Notentexts
python3 -I klang/pruefe.py zuckerfee celesta 1 16             # Prüfung einer Fassung
python3 -I klang/pruefe.py --alle                             # alle Fassungen aus index.json
python3 -I -m unittest discover -s klang -p 'test_*.py'       # Tests
```
Dateiname: `<id>-<profil>.mp3` für ein vollständiges Stück, sonst `<id>-<profil>-<von>-<bis>.mp3`.
Ausschnitte beginnen auf der Eins des ersten Taktes und enden am Taktstrich (Töne werden dort beendet, der Hall klingt
aus, dann 0,5 s Ausblenden).

## Notentext-Format (Version 2; Version 1 bleibt lesbar)

```json
{ "format": 1, "id": "marsch", "titel": "Marsch", "komponist": "…", "werk": "Der Nussknacker op. 71, Nr. 2 (Marche)",
  "quelle": {"partitur": {"datei": "IMSLP03433 …", "seiten": "48–49", "takte": "1–8"}, "klavierauszug": {…}, "abschrift": "…"},
  "tonart": "G-Dur", "takt": "4/4", "viertel_je_takt": 4,
  "tempo": {"bezeichnung": "Tempo di marcia viva", "einheit": "viertel", "wert": 144, "quelle": "…", "render": 126},
  "taktzahl": 16, "erster_takt": 1, "letzter_takt": 16, "vollstaendig": false,
  "form": [{"name": "A Thema", "von": 1, "bis": 4}, …],
  "phrasen": [8.0, 16.0, …],                     // Phrasenenden in Vierteln (Atempausen beim Summen)
  "ausschnitte": [{"von": 1, "bis": 16, "grund": "…"}],
  "katalog": {"id": "marsch", "noten": [["d5",2], …], "viertel_je_einheit": 0.5, "beginn": 0.0, "oktave_klingend": 0},
  "unsicher": [{"von": 9, "bis": 12, "stimmen": ["alle"], "grund": "…"}],
  "auffuehrung": {"pegel": {"Klarinette 1": 1.0, …}, "agogik": {"13": 1.04}, "hall": {…}, "seed": 1892, "vorlauf_s": 0.06},
  "stimmen": [{"id": "Klarinette 1", "instrument": "Klarinette 1", "rolle": "melodie",
               "ereignisse": [{"takt": 1, "beginn": 0.0, "laenge": 0.5, "midi": 74, "dynamik": 50, "art": "leg", "rolle": "…"}]}] }
```
- **Zeit in Vierteln**: `beginn = (takt − 1) · viertel_je_takt + Position im Takt`, auch in Ausschnitten (Takt 34 des Walzers beginnt bei 99).
  3/8-Takt: `viertel_je_takt` 1,5. `laenge` in Vierteln, Haltebögen zusammengefasst.
- `midi`: **klingende** Tonhöhe, a′ = 440 Hz = 69 (Klarinetten/Trompeten in A, Hörner in F, Bassklarinette in B, Celesta, Kontrabass umgerechnet).
- `dynamik` 1–127: ppppp 14, pppp 20, ppp 27, pp 38, p 50, mp 62, mf 76, f 92, ff 106. `art`: `''`, `leg`, `stacc`, `akz`, `schlag`, `wirbel`.
- `rolle` je Stimme ∈ {melodie, gegenstimme, begleitung, bass, schlag}; ein Ereignis darf sie überschreiben (die Melodie wandert).
  Gleichzeitige Melodie-Verdopplungen (Klarinette + Trompete) sind erlaubt; Profile nehmen je Einsatz den höchsten Ton.
- `instrument` je Stimme (Name aus `instrumente.py`); ein Ereignis darf es überschreiben (Tutti-Akkord).
- `katalog`: die Kindermelodie aus `raeume.js` (`KATALOG.melodien`), wo sie im Stück beginnt und wie sie zur klingenden Partitur liegt.
- `unsicher[]`: nicht sicher gelesene Takte; `pruefe.py` und `index.json` melden sie je Ausschnitt.
- **Format 2** (optional, von `angaben.py` gefüllt): an Ereignissen `artikulation: ["staccato"|"staccatissimo"|"akzent"|"marcato"|
  "tenuto"|"fermate"|"triller"|…]`, `bogen: [{"id": 7, "typ": "anfang"|"ende"}]` (Binde-/Phrasierungsbogen; Haltebögen stecken
  in `laenge`), `vorschlag: true` (Vorschlagsnote, klingt kurz vor der Hauptnote), `ntole: {"n": 5, "in": 4}`; je Stimme
  `angaben: [{"art": "dynamik", "wert": "mf", "takt": 14, "zz": 0.0}, {"art": "gabel", "typ": "cresc"|"dim", "takt": …, "zz": …,
  "bis_takt": …, "bis_zz": …}, {"art": "text", "wert": "pizz."}]`, im Stück `angaben` mit `tempo`, `probe`, `wiederholung`,
  `volta`. `zz` = Zählzeit in Vierteln ab Taktanfang. Jede Angabe darf `"unsicher": true` tragen; was nicht sicher
  zuzuordnen war, fehlt und steht im Bericht. `pruefe()` prüft das Schema; Notentexte mit `format: 1` bleiben gültig.
- `auffuehrung` (nur Profil `orchester`): feste Pegel je Stimme (`feste_pegel: true` schaltet den Abgleich ab), Pegelregeln,
  Hüllkurven, Spiccato-Stimmen, Filter je Bus, Agogik (Taktdauer-Faktoren), Hall, Zufallssamen.

## Profile

| Profil | Stimmen | Klang | Lage der Melodie | Hall |
|---|---|---|---|---|
| `orchester` | alle, Instrumente des Notentexts | Samples je Instrument | wie Partitur | aus dem Notentext, sonst RT60 1,8 s |
| `spieluhr` | Melodie + dünne Reduktion | gedämpftes Glockenspiel (VSCO, CC0) mit Glanz ±7/−6 Cent, −13 dB, 11 ms verzögert; Reduktion „duenn“: Basston auf der Eins, ein Akkordton auf der Taktmitte, gedämpfte Celesta; **beginnt mit dem Takt der Melodie**; Tempo × 0,92 | Median in G5–A6 | Kammer, RT60 0,9 s |
| `summen` | nur Melodie (Variante A) | **Solostimme** VocalSet (Mezzosopran, „u“, piano; CC BY 4.0), Vibrato ±14 Cent verzögert, Ansatz von unten / Gleiten, Intonation ±6 Cent, Drift, Atempausen mit Einatmen, Filter „mm“ | Katalog-Lage | Raum RT60 1,2 s |
| `summen-chor` | nur Melodie (Variante B) | kleiner Frauenchor (SSO) „oo“, gleiche Vermenschlichung, Schleifen-Überblendung 300 ms, Filter „oo“ | Katalog-Lage | Raum RT60 1,5 s |
| `klavier` | Melodie rechts, Reduktion links | Flügel-Preset (= VSCO Upright Piano, CC0); linke Hand aus `reduktion` (Bass G1–D3, enger Akkord D3–G4, Muster wie Partitur), Pedal als lange Ausklingzeit | Median in G4–D6 | Raum RT60 1,3 s |
| `celesta` | **nur Celesta**: Melodie rechts, Reduktion links | Celesta (CC0); linke Hand aus `reduktion` (Bass C4–B4, Akkord D#4–C6 unter der Melodie; Walzer B-A-A, Marsch B-A-B-A, Zuckerfee Pizzicato-Akkorde, Arabischer Tanz B-A-A in Achteln); Tonumfang C4–C8 | Median in C5–G6 | Raum RT60 1,5 s |

Profil-Felder: `rollen.<rolle>` = `null` (stumm) oder `{instrument, oktave ({lage:[lo,hi]} | {modus:"katalog"}), lage (Faltung in einen Bereich),
ausduennen ("takt" | "schlaege" | Raster in Vierteln), rhythmisieren ("schlag" | "takt" | Viertel), akkord_max, akkord_oben, art, pegel_db}`,
dazu `glanz`, `atem`, `weich`, `tempo_faktor`, `unter_melodie` (Halbtöne Abstand), `balance_db` (Ziel Melodie über Begleitung; der Renderer
misst trocken und gleicht die Begleitung an, höchstens ±12 dB), `filter` (`alle` oder je Bus), `hall`.

## Rezept: neues Stück hinzufügen

1. Partitur auf IMSLP suchen (Jurgenson-Partitur, Broude-Nachdruck B.B. 47) und den Klavierauszug Tanejew (IMSLP30803) dazu;
   Seiten als Bilder rendern (`pdftoppm -r 400 -f N -l N -png -gray`). Takte zählen (Partitur ist maßgeblich).
2. Ausschnitt wählen (30–45 s, an Taktgrenzen, Melodie früh), Tempo aus Partitur/Klavierauszug notieren.
3. `klang/abschrift/<id>.py` nach dem Muster von `marsch.py` schreiben: Kopf (Quelle mit Seiten und Takten, Tonart, Takt,
   `viertel_je_takt`, Tempo, Form, Phrasen, Katalog falls vorhanden, `unsicher[]`), dann alle Stimmen klingend notieren
   (`S.n(stimme, takt, pos, dauer, 'F#4', 'p', 'leg')`). Lesehilfe: einzelne Systeme mit eingezeichneten Linienhöhen
   vergrößern; unsicher Gelesenes sofort in `unsicher[]` eintragen.
4. `python3 -I klang/abschrift/<id>.py` erzeugt `klang/stuecke/<id>.json`; `python3 -I -m unittest discover -s klang -p 'test_*.py'`.
5. Fehlt ein Instrument: in `instrumente.py` eintragen (Zonen aus `.dspreset` oder VSCO-Ordner, Lizenzgruppe), CC0 bevorzugen.
6. Rendern (`render.py <id> <profil> <von> <bis> --mp3`) für alle Profile, dann `pruefe.py <id> <profil> <von> <bis>`:
   Töne je Stimme, Chroma je Takt (beste Verschiebung 0), Balance, Klicks, Stille, Spitze.
7. Hören lassen (Auftraggeber). Erst danach ins Spiel übernehmen.

## Samples

`klang/config.json`: `stimme` = Ordner mit den Einzeltönen aus VocalSet (von `stimme_zonen.py` erzeugt), `bibliothek` = DS Orchestra Complete (Decent Sampler, Shovan Das), `vsco` = Klon von VSCO 2 CE
(github.com/sgossner/VSCO-2-CE, Commit 440300901dfe) mit Sparse-Checkout:
`Brass/F Horn/sus`, `Brass/Trumpet/{sus,stac}`, `Brass/Tenor Trombone/sus`, `Woodwinds/{Oboe/Sus,Clarinet/susLong,Flute/susNV,Bassoon/sus}`,
`Strings/Violin Section/{susVib,Spic,Pizz}`, `Strings/Viola Section/pizz`, `Strings/Cello Section/{susvib,pizzT}`,
`Percussion/{Glock,cymbal-crash1_*}`. Die Sample-Dateien gehören nicht ins Repository.

Gemessene Tonhöhen statt Preset-Grundtönen: viele DS-Presets stehen eine Oktave zu hoch; VSCO-Dateinamen liegen eine Oktave
unter der wissenschaftlichen Schreibweise (Glockenspiel: Name + 1 Oktave). Tiefe Pizzicati haben eine Unteroktave im Spektrum
(Korpus); `pruefe.py` wertet den hörbaren Grundton (ungerade Teiltöne) aus.

## Lizenzen und Nennungen

| Quelle | benutzt für | Lizenz | Nennung |
|---|---|---|---|
| VSCO 2 Community Edition (Versilian Studios) | Hörner, Trompeten, Posaunen, Oboe, Klarinetten, Flöten, Fagotte (neu), Violinen (neu), Bratschen, Celli, Pizzicati (Violinen, Bratschen, Celli), Glockenspiel, Becken, Tamburin, Klavier (DS „Grand Piano“ = VSCO Upright Piano) | CC0 1.0 | erbeten: „VSCO 2 CE, Versilian Studios (Sam Gossner, Simon Dalzell), CC0“ |
| Celesta: stamperadam (Freesound-Pack 6166, über VPO/DS) | Celesta, Spieluhr-Bass | CC0 1.0 | höflich: „Celesta: stamperadam (freesound.org), CC0“ |
| Sonatina Symphonic Orchestra (über VPO/DS) | Violinen 1/2 und Kontrabässe im Arabischen Tanz, Fagotte (Arabischer Tanz), Bassklarinette, Kontrabass-Pizzicato, Frauenchor (Summen) | CC Sampling Plus 1.0 | **nötig**: „Samples: Sonatina Symphonic Orchestra (Mattias Westlund / Peter Eastman), CC Sampling Plus 1.0, https://creativecommons.org/licenses/sampling+/1.0/ – bearbeitet“ |
| VocalSet 1.1 (Wilkins, Seetharaman, Wahl, Pardo 2018, zenodo.org/records/1442513) | Summen A (Solostimme, female5, „u“) | CC BY 4.0 | **nötig**: „Summen: VocalSet, J. Wilkins, P. Seetharaman, A. Wahl, B. Pardo (2018), CC BY 4.0 – Einzeltöne ausgeschnitten und bearbeitet“ |
| Englischhorn (DS/VPO) | nur Arabischer Tanz, Fassung orchester | **unklar** (Ursprung nicht belegt) | vor Veröffentlichung klären oder durch Oboe ersetzen |

Welche Fassung welche Quellen braucht, steht in `audio/stuecke/index.json` (`quellen`, `credits`); `credits` oben im Katalog
sammelt alle Nennungen für `CREDITS` in `data.js` und `docs/medien.md`. Die Notentexte selbst sind Abschriften gemeinfreier
Werke (Tschaikowski † 1893; Jurgenson-Ausgabe 1892).

## Phase 1: Fassungen und Prüfung (Stand nach den Hörrückmeldungen, 15.12.2026)

| Stück | Takte | Tempo (gerendert) | Fassungen |
|---|---|---|---|
| Marsch (Nr. 2) | 1–16 | ♩ = 126 (Klavierauszug ♩ = 144) | orchester, spieluhr, summen, summen-chor, klavier, celesta |
| Blumenwalzer (Nr. 13) | 34–60 (spieluhr/summen ab 38, Einsatz der Melodie) | ♩ = 160 | dto. |
| Zuckerfee (Nr. 14 Var. II) | 1–16 (spieluhr/summen ab 5) | ♩ = 64 (Klavierauszug ♩ = 80) | dto. |
| Arabischer Tanz (Nr. 12b) | ganz (orchester) und 5–32 | ♪ = 144 | orchester ganz; 5–32 alle sechs |

Ergebnis von `pruefe.py --alle` (`klang/berichte/uebersicht.txt`, je Datei `klang/berichte/<datei>.json`):
- WAV-Spitze −3,00 dBFS, MP3 −18,2 … −18,9 LUFS, MP3-Spitze −5,1 … −9,1 dBFS, keine Klicks (Einzelspitzen 0).
- Erster hörbarer Ton nach 6–29 ms in allen 25 Dateien (Regel ≤ 50 ms erfüllt).
- Katalog-Tonfolge in allen 18 Fassungen von Marsch, Walzer, Zuckerfee gleich `KATALOG.melodien`.
- Celesta: nur `Celesta`/`Celesta tief`, alle Töne in C4–C8; Klavier, Celesta, Spieluhr: 0 Verstöße gegen die
  Spielbarkeit (Spanne linke Hand höchstens 10 Halbtöne, höchstens 3 Töne).
- Tonhöhen je Stimme 95–100 % (Summen: Abweichungen um 0,5 Halbtöne sind die gewollte Intonation/Ansätze).
- Balance nach Abgleich 9 dB (orchester, klavier, celesta); Arabischer Tanz orchester mit festen Pegeln wie bisher.
- Arabischer Tanz, Profil orchester, ganz: abtastgenau gleich der früheren Fassung B, wenn mit dem damaligen Vorlauf
  von 150 ms gerendert (Test `ArabischWieVorher`); neu beginnt er nach 12 ms.
- Vorher/nachher-Messungen: `klang/berichte/vergleich/` (Spektrogramme `*.png`, Werte `*.json`, Einzeltöne `ton-*.wav`).

## Änderungen nach dem ersten Hören (15.12.2026, Rückmeldungen des Auftraggebers)

Die Fassungen vor diesen Änderungen liegen als `audio/stuecke/<id>/alt/<datei>-alt.mp3` (nicht im Katalog).

1. **Summen klang synthetisch.** Bibliothek durchsucht: alle Chor-Presets 01–07 (Male/Female/Mixed Choir = SSO über VPO;
   Choral Aahhs, Florestan Ahh, Irie Choir, FS1R Spacy Aah: Herkunft/Lizenz unbelegt bzw. Synthesizer), VCSL (keine Stimmen),
   VSCO 2 CE (keine Stimmen); Freesound (Downloads nur angemeldet, keine CC0-Summ-Sammlung gefunden). Gefunden: **VocalSet**
   (20 Sänger, CC BY 4.0). `klang/stimme_zonen.py` schneidet aus „u“-Tonleitern, -Arpeggien und langen Tönen einer
   Mezzosopranistin (female5) 27 Einzeltöne C4–G5 (Tonhöhe je 10 ms gemessen, stabile Abschnitte). Dazu menschlicher gemacht
   (gilt für beide Varianten): weicher Einsatz, Ansatz von unten bzw. Gleiten vom vorigen Ton, Vibrato/Intonation/Drift je Note,
   Atempause mit synthetischem Einatmen (Rauschen 300–4000 Hz) an Phrasenenden, Formantfilter „mm“ bzw. „oo“.
   Zwei Varianten: `summen` (A, Solostimme) und `summen-chor` (B, kleiner Chor „oo“).
2. **Spieluhr startete mit Pause.** Regel im Renderer (`startpunkt`): jede Fassung beginnt beim ersten Einsatz des Ausschnitts
   (Taktanfang oder Auftakt), Vorlauf 12 ms; `beginn: "melodie"` (Spieluhr) setzt den Ausschnitt an den Takt, in dem die
   Melodie einsetzt, und die Reduktion spielt dort sofort den Basston. `pruefe.py` misst den ersten hörbaren Ton (Spitze −40 dB,
   Grenze 50 ms) und meldet Takt/Auftakt des Beginns.
3. **Celesta nur Celesta.** `klang/reduktion.py`: aus Begleitung, Bass und Gegenstimmen an jedem Punkt eines Musters
   Basston + enger Akkord (≤ 3 Töne, unter der Melodie, Hand ≤ Dezime). Genutzt von `celesta`, `klavier`, `spieluhr`
   (Muster `duenn`). `pruefe.py` prüft Spielbarkeit (Spanne, Töne je Hand) und Tonumfang/Instrumente der Celesta.
4. **Streicher (Marsch, Walzer) zu synthetisch.** Ursachen gemessen (Einzelton-A/B in `klang/berichte/vergleich/`): Schleifen
   der Sustain-Samples hörbar periodisch (Celli: Autokorrelation der Hüllkurve 0,55), lange gehaltene „Pa-pa“-Begleitung aus
   Sustain-Samples, je Ton nur eine Datei, statische Spektren, kein Bogengeräusch. Geändert: Begleitung und Marsch-Violinen
   als kurze Spielart (`art: spic`, Spiccato-Samples), Streichersektion mit Kreuzblende 250 ms, zwei Samples je Ton
   (andere Dynamikstufe, ±2,5 Cent, 9 ms versetzt), Anstrichgeräusch (Rauschen 1,5–7 kHz, −24 dB, 50 ms), An-/Abschwellen
   langer Töne mit leicht schwankendem Bogendruck, Phrasierung (Bogen über die Phrase, ±4…9 Anschlag), Intonation ±2 Cent,
   Verschiebung höchstens 2 Halbtöne, Raum aus Spiegelquellen (frühe Reflexionen bis 3. Ordnung) + Nachhall.

## Phase 3: Abgleich mit der gesetzten Suite (15.12.2026)

**Quelle.** IMSLP #263374, *The Nutcracker Suite* op. 71a, neu gesetzt von **Daniel Rosen** mit LilyPond 2.19.33
(hochgeladen 2016 von „Skiasaurus“), Vorlage: Erstausgabe Jurgenson. Lizenz der Ausgabe: **Creative Commons
Namensnennung – nicht kommerziell – Weitergabe unter gleichen Bedingungen 4.0** (CC BY-NC-SA 4.0). Quelldateien
(.ly, MusicXML, MIDI) sind auf IMSLP nicht hinterlegt (Reiter „Source Files“ leer), bei Mutopia und GitHub nicht gefunden.
Wir übernehmen nur Noten und Angaben des gemeinfreien Werks (Tatsachen), nicht den Satz und keine Dateien; eine Nennung
ist rechtlich nicht nötig, aber angemessen und steht in `quelle.abgleich` jedes Notentexts und im MusicXML-Kopf.
Gegenprobe: IMSLP03208 (Jurgenson-Suite, Scan) und `komplette-partitur-original.pdf`.

**Verfahren.** `pdfnoten.py` liest die Seiten als Vektoren (Emmentaler-Glyphen aus den Inhaltsströmen: Notenköpfe,
Schlüssel, Vorzeichen, Pausen, Skripte; Linien; Texte; Bézier-Bögen), ordnet sie den Notenzeilen zu, rechnet klingend
(Klarinetten in A/B, Hörner und Englischhorn in F, Bassklarinette je Schlüssel, Kontrabass, Celesta) und zählt Takte nach
den gedruckten Taktzahlen. `abgleich.py` vergleicht je Takt und Stimmgruppe die Tonhöhenfolge. Grenzen des Lesers:
Vorzeichen eines übergebundenen Tons im nächsten Takt gehen verloren (Rest der Abweichungen), Rhythmus wird nicht gelesen
(am Bild geprüft), Schlüsselwechsel neben fremden Zeilen können einzelne Köpfe verfälschen.

| Stück | Seiten | gleich nach Korrektur | Rest |
|---|---|---|---|
| Marsch 1–16 | 22–25 | 89/95 | Leser (Schlüsselwechsel T. 8, Vorschläge) |
| Walzer 34–60 | 85–88 | 128/130 | Haltebogen-Vorzeichen |
| Zuckerfee 1–16 | 46–48 | 100/101 | T. 16 Streicher auf S. 48 nicht lesbar, am Bild = T. 8 |
| Arabischer Tanz 1–102 | 63–69 | 570/588 | alle 18 Haltebogen-Vorzeichen (geprüft) |

**Korrekturen** (Takt, Stimme, alt → neu, Seite):
- Marsch: Hn II T. 1/3/9/11 Zz. 3–4 g′ → e′; Hn III/IV ergänzt (wie I/II); Pos T. 2/4/10/12 H+fis → h; Vl II 4–8 und
  12–16 unisono mit Vl I; Fg T. 7 c′ a h g → c′ fis h h; T. 13–16 untere Linie Klarinetten statt Fagotte, T. 16 c″ → cis″;
  Bass T. 14 letztes Achtel c → d; T. 8/16 Zz. 4 Tutti-Schlag mit Vorschlägen der Flöten, Becken (S. 22–25).
- Walzer (S. 87–88): Hn II Zz. 1 von 38/42/54/58 fis → d, 39/55 Sechzehntel fis → d′; Hn III/IV ausgeschrieben; Hn II
  43/59 a → b; Kb 45–49 mit den Celli, 50–53 Oktave tiefer; Kl II 51–52 e; Kl I 46 d′ → dis′; Vl I 52 e′ → d′,
  Vl II 53 a → a′, Va 52 d′ → gis.
- Zuckerfee (S. 46–48): Celesta T. 5–12 vollständige Akkorde beider Hände (klingend notiert, Melodie g‴ unverändert);
  T. 9 Begleitung c′ g e / dis′ c′ fis, T. 10–12 neu gelesen (Vl I g/cis′, Vl II h/b, Va e/fis, Vc/Kb T. 11 fis/Fis);
  Streicher T. 8 Achtel h′ c″ h′ / g′ fis′ g′ / h a h, Vc e′, Kb e; Bassklarinette T. 13–16 liegendes E bis T. 16, kein Lauf.
- Arabischer Tanz: Liste `TON`, `AENDERN`, `NEU`, `TAUSCH` in `abschrift/arabisch.py` (mit Seitenangaben), u. a.
  Fagotte T. 47–57 (vertauschte Lagen, des′/c′, g′/h, d′ …), Violinen T. 55–60 (c″/as′, cis″, h′ → b′ T. 58–60),
  Holzbläser-Kaskaden T. 76–77 und 84–85 (g–d / c–b / a–g in jeder Gruppe), Bratschen T. 75/83 g gehalten,
  Coda: Klarinette f–d bzw. f–es–… (klingend), Bratschen nur d (c in 87/91/94/96), Kontrabass G+c → d in diesen Takten,
  Vl I g′ statt a′, Fagotte ais–h (Schlussklang G-Dur), Vl II T. 19/31 g′. 161 Ereignisse der Fassung B geändert oder
  entfernt, 176 neu oder geändert (1877 → 1892 Ereignisse). Ohne Korrekturen bleibt die Umwandlung verlustfrei
  (Test `test_arabisch_verlustfrei`, Test `ArabischWieVorher` rendert die unkorrigierte Fassung abtastgenau wie früher).

**Pauke**: In der Suite hat der Marsch keine Pauke; im Walzer pausiert sie in 34–60. Kein Paukensample nötig.
**Katalog**: Alle Katalogmelodien stimmen weiter (Test `Katalog`); die Partitur widerspricht ihnen nicht.

## Vortragsangaben (Format 2)

`angaben.py <id>` liest aus der gesetzten Suite Dynamik, Gabeln, Artikulation, Bögen, Spielanweisungen, Vortragstexte,
Probenbuchstaben und Tempotexte und ordnet sie über den Spaltenabgleich (Tonhöhenmengen, difflib) den Einsätzen des
Notentexts zu. Dynamik und Gabeln gehören zur Zeile darüber (LilyPond setzt sie unter die Zeile), Texte zur Zeile
darunter. Haltebögen werden nicht als Bindebögen übernommen. Was keiner Spalte zugeordnet werden kann, wird weggelassen
und im Bericht `berichte/angaben-<id>.json` gezählt. N-tolen ergeben sich aus den Längen.

**Renderer** (nur wo die Partitur etwas sagt, sonst die bisherige Regel): Staccato → `stacc` (kürzer), Akzent/Marcato →
+8 Anschlag, Tenuto → volle Länge, Töne unter einem Bogen → `leg` mit weichem Ansatz der Folgetöne auch bei Achteln,
Bogenende leicht abgesetzt, Gabeln und cresc./dim. → ±4 dB über die Strecke, pizz./arco → Instrumentwahl.
Summen: Atem an den Bogenenden der Melodie statt an festen Phrasenenden (Zuckerfee hat in der Melodie keine Bögen und
behält die festen Enden). Die vorigen Dateien liegen in `audio/stuecke/<id>/alt2/<datei>-alt2.mp3`.

## MusicXML

`python3 -I klang/musicxml.py <id>|--alle` schreibt `klang/noten/<id>.musicxml` (MusicXML 4.0, score-partwise,
unkomprimiert, klingend notiert) und `klang/noten/<id>-melodie.musicxml` (Katalogmelodie in Katalog-Lage, ein Teil,
Violinschlüssel; der Arabische Tanz hat keinen Katalogeintrag, dort die Hauptstimme des Notentexts) und prüft sie:
wohlgeformt; jeder Takt jeder `<voice>` genau so lang wie die Taktart; Rundreise mit dem eigenen Leser `lies()` gegen den
Notentext (Einsatz, notierte Länge, Tonhöhe, Artikulation, Bögen, Vorschläge, Dynamik, Gabeln, Texte); Melodiedatei =
`KATALOG.melodien`. Je Stimme ein `<part>`, Schlüssel nach Lage (Violin/Bass, Schlagzeug), Tonart, Takt, Tempo
(Wort + Metronom), Taktnummern wie in der Partitur, Haltebögen über Taktstriche, Akkorde, Pausen, `<voice>`/`<backup>`
für überlappende Töne, `<dynamics>`, `<wedge>`, `<words>` (pizz./arco mit `<sound pizzicato>`), `<articulations>`,
`<fermata>`, `<ornaments>`, `<slur>`, `<grace>`, `<time-modification>`/`<tuplet>`, `<rehearsal>`, `<repeat>`, `<ending>`.
Kopf: Titel, Komponist, Werknummer, Quelle (IMSLP-Dateien, Seiten), „Abschrift für das Lernspiel, unsichere Takte: …“,
Rechte (Werk gemeinfrei, Abschrift eigene Arbeit).

Grenzen: Tonnamen nach Tonart (keine gelesene Enharmonik); die Anschlagstärken der Ereignisse werden nicht als Zeichen
ausgegeben (nur die Dynamik der Partitur); im Arabischen Tanz sind manche Längen der Fassung B klingend gekürzt
(z. B. 0,675 statt 0,75) und werden für die Notation auf Zweiunddreißigstel aufgerundet; Kurzvorschläge ohne eigene
Dauer im Notentext; keine Stichnoten, keine Balkengruppierung, keine Halsrichtung, keine Seitengestaltung.
Geprüft nur mit dem eigenen Leser (MuseScore oder ein anderes Notenprogramm ist auf diesem Mac nicht vorhanden).

## Zeiten für die mitlaufende Marke (`zeiten.json`)

`python3 -I klang/zeiten.py [marsch walzer zuckerfee]` schreibt `audio/stuecke/zeiten.json` und dasselbe je Fassung unter
`zeiten` in `index.json`:

```json
"walzer/walzer-klavier-34-60.mp3": {"dauer": 31.449, "takt": "3/4", "tempo": {"einheit": "viertel", "wert": 160.0},
  "erster_takt": 34, "letzter_takt": 60, "takte": [[34, 0.012], [35, 1.137], …], "zaehlzeiten": [[34, 1, 0.012], [34, 2, 0.387], …],
  "melodie": [{"i": 0, "t": 4.513, "d": 0.393, "midi": 69, "takt": 38, "zz": 0}, …],
  "stimme": [{"t": …, "d": …, "midi": …, "takt": …, "zz": …}, …],
  "kodierversatz_s": 0.0, "kodierversatz_roh_s": 0.0251}
```
- `melodie`: je Note von `KATALOG.melodien[id].noten` (Reihenfolge `i`) der Melodieton der Fassung (gleiche Tonklasse,
  nächster Einsatz); `t` = hörbarer Einsatz in Sekunden ab Beginn der dekodierten MP3, `d` = klingende Länge, `midi` =
  klingende Höhe in dieser Fassung (Spieluhr/Celesta oktaviert). `stimme`: alle Melodietöne des Ausschnitts (die
  Katalogmelodie ist überall nur der Anfang). `takte`/`zaehlzeiten`: Taktanfänge und Schläge; beginnt eine Fassung mit
  einem Auftakt (Zuckerfee summen/spieluhr), ist der Taktanfang davor negativ.
- **Woher die Zeiten kommen**: aus dem Renderer selbst (`rendern(..., nur_zeiten=True)` mit Protokoll): dieselben
  Ereignisse und dieselbe Zufallsfolge der Humanisierung wie beim Rendern, also Vorlauf 12 ms, Beginn der Fassung,
  Tempo je Profil, Humanisierung, Legato- und Staccato-Längen, Atempausen, Kurbelverzögerung der Drehorgel. Hörbarer
  Einsatz = Notenbeginn + halbe Einblendzeit (sin², beim Chor „oo“ 120 ms, sonst 4–30 ms).
- **Kodierverzögerung**: per Kreuzkorrelation WAV ↔ dekodierte MP3 gemessen. Mit Auswertung des LAME-Gapless-Kopfs
  (ffmpeg; Chrome und Firefox tun das auch) **0,0 ms** in allen Dateien; ohne Auswertung (`-flags2 +skip_manual`)
  **25,1 ms** (= 1105 Abtastwerte LAME-Vorlauf + Decoder). Für einen Decoder ohne Gapless-Auswertung `kodierversatz_roh_s`
  addieren.
- **Prüfung** (`klang/berichte/zeiten.txt`, Test `Zeiten`): Einsätze an der dekodierten MP3 gemessen (steilster
  Energieanstieg in den Bändern der ersten drei Teiltöne, ohne Teiltöne, die mit dem vorigen Ton zusammenfallen;
  Suchfenster bis zur Mitte der Nachbartöne). Wo Hall oder Begleitung das verwischen (max > 80 ms), wird an der
  hallfreien Einzelstimme nachgemessen: dieselbe Fassung, alle Ereignisse laufen mit (gleiche Zufallsfolge), nur die
  Melodie klingt; der Versatz zur MP3 ist der gemessene Kodierversatz. Ergebnis: Median 1,7–15,3 ms in allen 21 Dateien,
  Maximum ≤ 80 ms in 19 Dateien; Ausnahme Chor „oo“: Walzer 5 von 67 Tönen über 80 ms (max 109 ms), Zuckerfee 2 von 59
  (max 83 ms): gebundene Halbtonschritte mit Vibrato und Tonwiederholungen sind dort nicht eindeutig messbar
  (Abweichungen in beide Richtungen).

## Drehorgel

Profil `drehorgel` (Marsch 1–16, Walzer 34–60, Zuckerfee 1–16): nur CC0-Samples aus VSCO 2 CE. **Berichtigung
(16.12.):** Die Orgel `NT5_Man3Quiet…` aus „DS Orchestra Complete“ stammt aus VSCO 2 CE (`Keys/Organ/Quiet` und `Loud`,
gleiche Dateinamen und Längen; gesampelt von Simon Dalzell, Ivy Audio; im CC0-Repository, Nennung erbeten) und wäre
nutzbar gewesen; die frühere Aussage „Herkunft nicht belegt“ war falsch (nicht gegen den vollständigen Baum geprüft).
Drawbar und Church Organ aus DS bleiben ungeklärt. Melodie Querflöte ohne Vibrato (Flötenregister) + Klarinette im Einklang, +5 Cent, −7 dB (Zungenregister,
Schwebung); Begleitung aus der Reduktion als kurzes Hm-ta auf Fagott (Bass Eins, Akkord leichte Zeiten, 55 % Länge);
mechanisch (keine Humanisierung von Zeit/Länge, gleicher Anschlag, keine Agogik); `S.kurbel`: gemeinsame
Tonhöhenschwankung aller Pfeifen ±7–10 Cent bei 0,75 Hz mit Zufallsdrift (variable Verzögerung, im Mittel 4 ms, in
den Zeiten berücksichtigt) und Balg ±0,8 dB; Filter `drehorgel` (unter 90 Hz abgesenkt, Präsenz um 2–3 kHz), fast
trocken (RT60 0,35 s, 7 % Raum). Prüfung: −18,3/−18,4 LUFS, 0 Klicks, Katalog gleich; Melodietöne alle richtig;
Basstöne an der Einzelstimme 27/27 (Walzer) und 18/20 (Marsch). **Grenzen**: Eine echte Drehorgel hat gedackte
Pfeifen mit Anblasgeräusch, ein eigenes Zungen- und Trompetenregister, Schlagwerk und eine Walze mit typischen
Verzierungen; hier klingen Orchesterflöte, -klarinette und -fagott ohne Vibrato. Die Mechanik (Takt, Dynamik,
Kurbel, Balg, Schwebung) ist nachgebildet, die Klangfarbe nur angenähert. Nicht gehört.

## Stimmung (Prüfung nach „ein Tick zu hoch“, 15.12.2026)

`stimmung.py zonen <instrument…>` misst jede Sample-Zone genau nach (lange FFT, leistungsgewichtete Teiltonfrequenzen,
bei Celesta/Glockenspiel nur der Grundton) und vergleicht mit der beim Abspielen angenommenen Tonhöhe;
`stimmung.py fassung <stück> <profil> <von> <bis>` rendert jede Stimme einzeln ohne Hall (gleiche Zufallsfolge) und misst
jeden ausgehaltenen Ton, dazu die Melodie in der fertigen Mischung und den Anteil über 4 kHz;
`stimmung.py korrigieren <instrument…>` berichtigt `tonhoehen.json` dort, wo die genaue Messung näher am Preset liegt als
die gespeicherte (Autokorrelation bei sehr tiefen und sehr hohen Tönen ungenau). `stimmgabel.py` schreibt Prüfdateien
nach `audio/pruef/` (erste 8 s, Sinuston auf dem Grundton bei a′ = 440 Hz, dann beides zusammen).

Ergebnis: **Keine Fassung ist zu hoch gestimmt.** Melodie in der Mischung (Cent gegen 440): Marsch-Orchester −1,7,
Zuckerfee-Orchester 0,0, Walzer-Orchester −0,1, Klavier −0,2/−0,5, Celesta −0,4/+0,2. Einzelstimmen: Holz, Blech,
Celesta, Glockenspiel, Klavier innerhalb ±6 Cent (Streicher eher −4, Celli pizz +5). Zonen: Flöten, Glockenspiel,
Celesta, Klarinetten, Fagotte, Violinen alle innerhalb ±8 Cent; berichtigt wurden 3 tiefe Hornzonen (G1, bis +37 Cent),
4 Trompeten-Staccato-Zonen (bis +10) und 7 Klavierzonen in den äußersten Lagen (bis ±38): keine davon wurde in einer
Fassung benutzt (Dateiwahl-Berichte), daher keine Änderung an den Aufnahmen. Die Tonhöhenkorrektur rechnet in die richtige
Richtung (Abspielrate 2^((Soll − Grundton)/12)); das Schichten der Streicher (±2,5 Cent) ist symmetrisch. Der Glanz der
Drehorgel lag nur nach oben (+5 Cent, −7 dB): Melodie und Glanz werden jetzt gegenläufig verschoben, sodass der
pegelgewichtete Mittelwert die Nenntonhöhe trifft (Drehorgel-Mischung vorher +2,4 Cent, jetzt etwa +0,8); bei der Spieluhr
(+7/−6 Cent) ist der Versatz unter 0,5 Cent und bleibt.

Was als „zu hoch“ gehört werden kann, ist Geschmack und bleibt unverändert; Hörvarianten in `audio/varianten/` (nicht im
Spiel): `marsch-orchester-dunkel` und `zuckerfee-orchester-dunkel` (Höhen über 3 kHz −6 dB; Anteil über 4 kHz Marsch
−21,8 → −26,0 dB, Zuckerfee −26,4 → −31,5 dB; Klavier zum Vergleich −50/−54 dB; die Höhen des Marschs kommen zu 55 % aus
den Violinen, 22 % Becken), `zuckerfee-orchester-celesta-tiefer` (Celesta eine Oktave tiefer, also wie notiert statt wie
sie klingt: nicht partiturgetreu), `zuckerfee-drehorgel-tief` (Melodie C4–G5), `marsch-orchester-tempo116` (♩ = 116 statt 126).

## Einzeltöne zum Selberspielen (`audio/spiel/`)

`python3 -I klang/spiel.py akt1 --probe` (später `spaeter` bzw. `alle`) schreibt je Ton eine MP3 nach
`audio/spiel/<instrument>/<ton>.mp3` und `audio/spiel/index.json` (je Instrument Art `schlag`/`melodie`, Töne mit Datei,
MIDI, Stimmung in Cent, Vorlauf, Dauer, Größe, Lautheit, Spitze; Tonumfang, Quelle, Lizenz, Nennung).
- Akt 1: Flöte g4–c7 (VSCO 2 CE Querflöte ohne Vibrato, je Ton etwa 1,15 s mit weichem Ausklang, Tonhöhenschwankung
  höchstens 2,6 Cent), Klavier c3–c6 (VSCO 2 CE Upright Piano, 568 KB), Glockenspiel c5–c7 chromatisch (klingend; Sampler-Instrument „Glockenspiel“, VSCO 2 CE, CC0), Triangel
  `offen`/`gedaempft` (VSCO 2 CE Percussion/temp Triangle3-Hit, Triangle6-HitM), Tamburin `schlag`/`schuettler`
  (VSCO 2 CE Tamb1-Hit, Tamb1-Shake). Dafür wurde der Sparse-Checkout von `klangbibliothek/VSCO-2-CE` um
  `/Percussion/temp/Triangle*` und `/Percussion/Tamb1-*` erweitert.
- Schnitt 2 ms vor dem Einsatz (−30 dB unter der Spitze); dekodiert mit Gapless-Auswertung 0–1,5 ms Vorlauf, ohne
  (Safari älter, manche Decoder) 22–27 ms (LAME-Vorlauf). Ausklingen natürlich, letztes Drittel (höchstens 0,4 s) weich
  ausgeblendet. Lautheit: höchste Momentan-Lautheit −20 LUFS (Melodie), −21 LUFS (Schlag), Triangel −24 LUFS; die
  Stücke haben −18 LUFS integriert. Bitrate 48 kbit/s (Glockenspiel), 56 (Tamburin), 96 (Triangel: hohe Anteile).
- Glockenspiel: ein echtes Instrument klingt erst ab g5; c5–f#5 sind aus dem tiefsten Sample bis 7 Halbtöne tiefer
  gerechnet (dumpfer, länger). Stimmung gemessen −0,9 … +0,1 Cent.
- Proben: `probe-glockenspiel.mp3` (Walzer-Katalogmelodie eine Oktave über der Katalog-Lage aus den Einzeltönen),
  `probe-schlagwerk.mp3` (Marsch-Orchester mit Triangel auf eins und Tamburin auf zwei, nach `zeiten.json`).

## VSCO 2 CE: Inhalt und Nutzung (gegen den vollständigen Baum geprüft, 16.12.2026)

Lokal ist nur ein Sparse-Checkout ausgecheckt; `git -C klangbibliothek/VSCO-2-CE ls-tree -r --name-only HEAD` zeigt alles.
Lizenz des Repositorys: CC0 1.0. Inhalt (Ordner/Spielart, Anzahl WAV), **fett** = genutzt:
- Holz: **Flute/susNV** 19, Flute/expvib 14, stac 48, susvib 13; **Piccolo/Sus** 5, Piccolo/Stac 5; **Oboe/Sus** 18, Stacc 51,
  Vib 18; **Clarinet/susLong** 33, stac 64; **Bassoon/sus** 25, stac 46, vib 21. Kein Englischhorn, keine Bassklarinette,
  kein Kontrafagott.
- Blech: **Trumpet/sus** 20, **stac** 66, susvib 22, straightM-sus 16, harmonM-sus 16; **F Horn/sus** 29, stac 54, mute 17;
  Tenor Trombone sus 31, stac 56, vib 12; OldTrombone (5 Spielarten); **Tuba** sus 23, stac 64.
- Streicher: **Violin Section** susVib 22, **Pizz** 44, **Spic** 44, Trem 21; **Viola Section** susvib 26, pizz 46, spic 48,
  trem 24; **Cello Section** susvib 27, pizzT 52, spic 52, trem 25; Solo Violin (Arco Vib, Pizz, spic, Trem); Solo
  Contrabass (SusNV, SusVib, Pizz, Spic, Trem); **Harp** 23 (eine Lage).
- Tasten: **Upright Piano** (Player_dyn1–3), Upright Nr1, **Organ** Loud/Quiet je 32 (Ivy Audio).
- Schlagwerk: **Glock** 6, Xylo 8, Marimba 10, **Timpani** 5 Kessel mit je einer Tonhöhe (Hits, Rolls), **Tamb1** (Hit,
  Shake, Roll), **Triangle3/Triangle6** (Hit, HitM, HitFM, Roll), **Snare2**, **cymbal-crash1**, susCymb1, bassdrum/
  BDrumNewhit, Sleighbells, Gong, BellTree, Claves, Cowbell, Guiro, LogDrum, Ratchet u. a.; dazu VSCO 1 Percussion und
  Miscellania. Keine Röhrenglocken, keine Celesta, kein Chor.
- **Ersatz für Stimmen aus Sonatina (SSO, Nennung nötig) oder ungeklärter Herkunft**: Fagott 1/2 → VSCO Bassoon (CC0);
  Violinen 1/2 → VSCO Violin Section; Kontrabässe → nur Solo Contrabass in VSCO (Sektion müsste geschichtet werden);
  Englischhorn (ungeklärt) → kein Original in VSCO, Ersatz: VSCO Oboe eine Quinte tiefer gerechnet; Bassklarinette und
  Chor → kein VSCO-Ersatz (SSO mit Nennung bzw. VocalSet CC BY 4.0).
- Piccolo-Proben aus DS („PiccoloStac Samples“) haben dieselben Namen und Längen wie VSCO `Woodwinds/Piccolo/Stac`,
  der Inhalt ist bearbeitet (Korrelation 0,86); wir nehmen die VSCO-Dateien direkt.

## Maschinelle Abschrift und Ausschnitte für Akt 2 und 3 (16.12.2026)

`abschrift/auto.py` setzt aus der gesetzten Suite (Tonhöhen `pdfnoten.py`, Rhythmus `rhythmus.py`) einen Notentext für
einen Taktbereich zusammen; je Stück eine Konfiguration (`abschrift/ouverture.py`, `rohrfloeten.py`, `chinesisch.py`,
`trepak.py`: Seiten, Reihenfolge der Zeilen, Schlüssel, Stimme/Instrument/Rolle/Transposition je Zeile, Rollenwechsel,
Katalogvorschlag). `auto.fertig(CFG)` = lesen, Notentext, Rollen, Vortragsangaben (`angaben.py`), Anschlag aus der
Dynamik. Zeilen ohne lesbare Beschriftung werden über die Reihenfolge und den Schlüssel zugeordnet. Takte, deren Werte die
Taktart nicht füllen, stehen in `unsicher[]` (der Rest des Takts wird verworfen, nichts ragt über den Taktstrich).
Leser: zwei Stimmen auf einer Zeile (versetzte Köpfe = ein Akkord, Ganztaktpause der schweigenden Stimme verworfen),
N-tolen 3/5/6/7/9 (Taktzahlen ausgeschlossen, nicht passende Gruppen auf die Taktlänge skaliert), Haltebögen.

| Stück | Ausschnitt | Fassungen | unsicher |
|---|---|---|---|
| Ouverture miniature | 1–32 (♩ = 116, 35 s) | orchester, klavier, summen, streicher | – |
| Tanz der Rohrflöten | 1–18 (♩ = 72, 32 s) | orchester, klavier, summen, floeten | – |
| Chinesischer Tanz | 1–16 (♩ = 120, 34 s) | orchester, klavier, summen, floete-pizzicato | – |
| Trepak | 1–48 (♩ = 152, 40 s) | orchester, klavier, summen, drehorgel | 7 Takte Innenstimmen (Flöten II/III, Hörner, Kb) |

Ortsfassungen sind Profile mit `nur_instrumente` und `nur_fuer` (gelten nur für ihr Stück). Neue Instrumente:
Triangel, Tuba, Pauke (VSCO-Kessel mit gemessenem Grundton, auf den geforderten Ton verschoben), Piccolo,
Englischhorn SSO. Katalogvorschläge stehen im Notentext unter `katalog` (Quelle „Vorschlag der Klangwerkstatt“).

## Akt 3: Bearbeitungen nach dem Klavierauszug, Noten mit Pausen, Harfe, Detektiv (16.12.2026)

**Stand: `berichte/akt3-stand.md`.** Geliefert ist bisher nur die Katalogmelodie des Schneeflockenwalzers (`../abgabe-akt3/noten-schneeflocken.md`); alles Übrige in diesem Abschnitt ist geschrieben oder als Entwurf gerendert, aber noch nicht abgeschlossen (Stimmungsfassung, Spanischer Tanz, `ereignisse.py` auf `zeiten.json`, Harfe bis c7, Detektiv, Abgabe-Ordner).

| Pfad | Inhalt |
|---|---|
| `abschrift/schneeflocken.py`, `profile/stimmung.json` | Schneeflockenwalzer (Nr. 9), **Bearbeitung nach dem Klavierauszug von S. I. Tanejew** (keine Orchesterabschrift): T 1–8 = KA 37–44 (leggiero-Thema, Flöte), T 9–16 = KA 53–60 (Oktave höher), T 17–48 = KA 117–148 (Chor, gesummt von der Solostimme aus VocalSet; Wirbelfigur der Flöte, in der zweiten Periode Harfe in Achteln). Flöte = `Flöten` (VSCO susNV), Harfe, Celli pizz. ♩ = 216 wie im Klavierauszug, 43 s. |
| `abschrift/spanisch.py`, `profile/hafen.json` | Spanischer Tanz (Nr. 12a), **Bearbeitung nach dem Klavierauszug** S. 112, T 1–28: Trompete, Harfe, Celli pizz, Tamburin (VSCO direkt), Kastagnetten (Sonatina, `dl/sso/kastagnetten`). ♩ = 174 (Klavierauszug 207). Dazu die Fassung `klavier` (Ballettsaal: dort wird immer mit Klavier geprobt). |
| `abschrift/lupe2.py`, `streifen.py`, `taktstriche.py` | Lesehilfen für gescannte Seiten (kleine Systeme, Taktstriche zählen). Der Klavierauszug liegt in `../dl/partituren/taneyev.pdf`, Seitenbilder in `../dl/partituren/seiten/`. |
| `ereignisse.py` | Melodie mit Pausen: je Stück `berichte/ereignisse-<id>.json`, je Fassung `ereignisse`, `mittippen`, `spuren` in `audio/stuecke/zeiten.json`. Prüft, dass die Werte jeden Takt füllen. `KATALOG_ZUSATZ`: Katalogvorschlag für den Arabischen Tanz (dessen Notentext bleibt unverändert). |
| `lagen.py` | Tabelle Melodie × Instrument: Oktavlage, in der alle Töne als Einzelton vorhanden sind (`berichte/lagen.md`). |
| `akt3.py` | Harfe um c#6–c7 ergänzt (Lage 0 für alle Melodien), Hörproben, Rätsel „Klangfarben-Detektiv“ (`audio/spiel/detektiv/`, Eintrag `detektiv` im Index). |
| `abgabe.py` | baut `../abgabe-akt3/` mit den Pfaden des Projekts, zusammengeführter `zeiten.json` und `index.json`, `noten.md`, `medien-ergaenzung.md`. |

- **Katalog mit Pausen:** `katalog.noten` bleibt wie bisher (nur Töne, Dauer = Abstand zum nächsten Einsatz); neu `katalog.ereignisse`
  (je Takt `[ton, dauer]`, `'p'` = Pause). Vorschlag für `raeume.js`: Feld `takte` neben `noten` (siehe `abgabe-akt3/noten.md`).
- **Lizenzregel:** Neue Fassungen nutzen nur VSCO 2 CE direkt, VocalSet, Sonatina direkt und die belegten DS-Presets Cello
  Pizzicato und Grand Piano (Test `Akt3.test_nur_belegte_samples`). `Flöte 1` (DS „Flute Solo – Sustain 1“) und `Tamburin` (DS
  „Percussion Set 2“) enthalten Dateien ohne Beleg und werden in neuen Stücken nicht benutzt: stattdessen `Flöten` und
  `Tamburin VSCO`. Die zwei fraglichen Flötendateien (C3, E3) korrelieren mit den VSCO-Originalen mit 0,42 und 0,31
  (Gegenprobe 0,01): sehr wahrscheinlich bearbeitete VSCO-Dateien, betroffen sind `trepak-orchester`, `rohrfloeten-orchester`
  und `rohrfloeten-floeten` (Entscheidung beim Auftraggeber).
- **Tests:** Klasse `Akt3` in `test_klang.py` (Taktsummen, Katalog mit Pausen, Umfang und Lagen, Dateien, Lautheit, Stille vorn,
  nur belegte Samples, Zeiten der Ereignisse, Detektiv, Abgabe-Ordner).

## Lizenzprüfung am Inhalt (16.12.2026)

`python3 -I klang/lizenz.py [fassung …]` vergleicht jede Datei aus „DS Orchestra Complete“, die eine im Projekt liegende
Fassung (oder eine genannte) benutzt, mit der Datei der Quelle: VSCO 2 CE und Sonatina von GitHub (`../dl/vsco/`,
`../dl/sso/vergleich/`), Celesta mit den Vorschau-Dateien des Freesound-Pakets 6166 (`../dl/freesound-6166/`). Maßstab:
Kreuzkorrelation eines Stücks von 1,5 s mindestens 0,98, oder gleiche Abtastzahl und Korrelation über die ganze Datei
mindestens 0,95 (Klavier: 16 bit, verstärkt). Ergebnis `berichte/lizenz-pruefung.json`, `lizenz-celesta.json`.

Nicht deckungsgleich waren (von Virtual Playing Orchestra gekürzt, geschleift oder nachgestimmt): drei Flötendateien
(`LDFlute_susvib_C3`, `E3`, `C4_v1_2`), drei Bratschendateien (`ViolaEns_susvib_D2`, `F3`, `Violas_spic_C2`), eine
Cello-Spiccato-Datei, sechs Dateien der Bassklarinette. **Deshalb nehmen `Flöte 1–3`, `Bratschen`, `Bratschen (Sektion)`,
das Spiccato von `Celli`/`Celli (Sektion)` und `Bassklarinette` jetzt die Originaldateien der Quelle** (`instrumente._original`:
Zonenplan des DS-Presets, Datei aus der Quelle, Tonhöhe am Original gemessen). Neu gerendert mit unveränderten Noten:
`rohrfloeten-orchester-1-18`, `rohrfloeten-floeten-3-18`, `zuckerfee-orchester-1-16`, `ouverture-orchester-1-32`,
`ouverture-streicher-1-32`, `trepak-orchester-1-48`; die vorigen Dateien liegen in `audio/stuecke/<id>/alt-ds/`.
`python3 -I klang/lizenz_abgabe.py` schreibt `../abgabe-lizenz/` (Dateien mit Projektpfaden, `bericht.md` mit dem Vergleich alt
gegen neu und der Liste aller Projektdateien). Belegt und unverändert: Celli pizz, Kontrabässe pizz, Klavier, Celesta,
Tamburin (DS-Dateien deckungsgleich mit der Quelle). Fassungen, die nur in der Klangwerkstatt liegen (Arabischer Tanz u. a.),
sind noch nicht am Inhalt geprüft.

## Integration ins Repository

Erledigt am 21.12.2026: `klang/` liegt im Repository (Strang `klang`), `klang/.gitignore` hält Konfiguration, Rohdateien und Zwischenstände heraus; `klang/config.json` auf die lokalen Ordner stellen. In das Offline-Paket gehören nur die MP3.
Die Summen-Dateien sind die Vorlage für `audio/mel/<id>-summen.mp3`. `CREDITS`/`docs/medien.md` aus `audio/stuecke/index.json` (`credits`).

## Solofassungen (Regel vom 16.12.2026 abends)
Wo im Spiel eine einzelne Figur spielt, klingt nur ihr Instrument. Neu: `chinesisch-floete-2-16` (nur Flöte 1, Profil `floete`), `arabisch-klarinette-5-32` (nur Klarinette, Profil `klarinette`, Stimmen Klarinette 1 Takte 5–13 und Violinen 1 ab Takt 14 über `nur_stimmen`), `spanisch-hafen-5-28` (Gitarre = Strumstick aus VCSL, CC0, `dl/vcsl/strumstick`, Profil `hafen`; die erste Hafenfassung mit Trompete liegt in `audio/stuecke/spanisch/alt-trompete/`, Profil `hafen-trompete`). Profilfeld `nur_stimmen` = {Stimme: [von, bis]}. Die Zeiten der Gitarre sind an der MP3 nicht überall messbar (gleiche Töne im Abstand von 0,17 s klingen aus, bis 10 % über 80 ms erlaubt wie beim Chor).
