# Aufnahmen

Erzeugt von `tools/inventar.js` (`npm run doku`), nicht von Hand ändern. Sätze zu den Bildern und Aufnahmen: `docs/inventar/beschreibungen.json`.

Musik und Töne unter `audio/`. Dauer aus dem MP3-Kopf (ungefähr, ohne Abhängigkeit gelesen). „Benutzt in“ wie bei den Bildern; `audio/vo/` (Sprache) nur als Zahlen. Herkunft und Lizenz: `docs/medien.md`; Takte stehen im Dateinamen (`<stück>-<fassung>-<von>-<bis>.mp3`).

## Musikstücke der Spielwelt (`audio/stuecke/`, 35 Dateien)

Fassungen: orchester, klavier, spieluhr, summen (gesummt), drehorgel und je Stück besondere Fassungen. Zeiten je Note und Takt: `audio/stuecke/zeiten.json` (nicht jede Zeile hier).

| Datei | Dauer | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `audio/stuecke/arabisch/arabisch-klarinette-5-32.mp3` | 35,6 s | 418 | Arabischer Tanz, Takte 5 bis 32: Ortsfassung: nur eine Klarinette. | `KATALOG.melodien.arabisch.klang.klarinette`, `KATALOG.melodien.arabisch.ausschnitt` |
| `audio/stuecke/arabisch/arabisch-klavier-5-32.mp3` | 36,2 s | 424 | Arabischer Tanz, Takte 5 bis 32: Klavierfassung. | `KATALOG.melodien.arabisch.klang.klavier` |
| `audio/stuecke/arabisch/arabisch-orchester-5-32.mp3` | 38,1 s | 447 | Arabischer Tanz, Takte 5 bis 32: Orchesterfassung (selbst gerendert nach der Partitur). | `KATALOG.melodien.arabisch.klang.orchester` |
| `audio/stuecke/arabisch/arabisch-summen-5-32.mp3` | 37,3 s | 437 | Arabischer Tanz, Takte 5 bis 32: gesummte Melodie (Summen-Fassung). | `KATALOG.melodien.arabisch.summen`, `KATALOG.melodien.arabisch.klang.summen` |
| `audio/stuecke/chinesisch/chinesisch-floete-2-16.mp3` | 30,1 s | 353 | Chinesischer Tanz, Takte 2 bis 16: Ortsfassung: nur eine Flöte. | `KATALOG.melodien.chinesisch.klang.floete`, `KATALOG.melodien.chinesisch.ausschnitt` |
| `audio/stuecke/chinesisch/chinesisch-klavier-1-16.mp3` | 33,1 s | 389 | Chinesischer Tanz, Takte 1 bis 16: Klavierfassung. | `KATALOG.melodien.chinesisch.klang.klavier` |
| `audio/stuecke/chinesisch/chinesisch-orchester-1-16.mp3` | 33,8 s | 397 | Chinesischer Tanz, Takte 1 bis 16: Orchesterfassung (selbst gerendert nach der Partitur). | `KATALOG.melodien.chinesisch.klang.orchester` |
| `audio/stuecke/chinesisch/chinesisch-summen-2-16.mp3` | 31,2 s | 366 | Chinesischer Tanz, Takte 2 bis 16: gesummte Melodie (Summen-Fassung). | `KATALOG.melodien.chinesisch.summen`, `KATALOG.melodien.chinesisch.klang.summen` |
| `audio/stuecke/marsch/marsch-drehorgel-1-16.mp3` | 30,9 s | 362 | Marsch, Takte 1 bis 16: Drehorgelfassung (Flöte, Klarinette, Fagott, mechanisch). | `KATALOG.melodien.marsch.klang.drehorgel`, `KATALOG.melodien.marsch.ausschnitt` |
| `audio/stuecke/marsch/marsch-klavier-1-16.mp3` | 31,6 s | 370 | Marsch, Takte 1 bis 16: Klavierfassung. | `KATALOG.melodien.marsch.klang.klavier` |
| `audio/stuecke/marsch/marsch-orchester-1-16.mp3` | 32,9 s | 386 | Marsch, Takte 1 bis 16: Orchesterfassung (selbst gerendert nach der Partitur). | `KATALOG.melodien.marsch.klang.orchester` |
| `audio/stuecke/marsch/marsch-spieluhr-1-16.mp3` | 34,0 s | 399 | Marsch, Takte 1 bis 16: Spieluhrfassung. | `KATALOG.melodien.marsch.klang.spieluhr` |
| `audio/stuecke/marsch/marsch-summen-1-16.mp3` | 32,8 s | 384 | Marsch, Takte 1 bis 16: gesummte Melodie (Summen-Fassung). | `KATALOG.melodien.marsch.summen`, `KATALOG.melodien.marsch.klang.summen` |
| `audio/stuecke/ouverture/ouverture-klavier-1-32.mp3` | 34,6 s | 406 | Ouvertüre, Takte 1 bis 32: Klavierfassung. | `KATALOG.melodien.ouverture.klang.klavier` |
| `audio/stuecke/ouverture/ouverture-orchester-1-32.mp3` | 35,1 s | 412 | Ouvertüre, Takte 1 bis 32: Orchesterfassung (selbst gerendert nach der Partitur). | `KATALOG.melodien.ouverture.klang.orchester` |
| `audio/stuecke/ouverture/ouverture-streicher-1-32.mp3` | 35,1 s | 411 | Ouvertüre, Takte 1 bis 32: Ortsfassung: die Streicher der Probe allein. | `KATALOG.melodien.ouverture.ausschnitt`, `KATALOG.melodien.ouverture.klang.streicher` |
| `audio/stuecke/ouverture/ouverture-summen-1-32.mp3` | 36,2 s | 425 | Ouvertüre, Takte 1 bis 32: gesummte Melodie (Summen-Fassung). | `KATALOG.melodien.ouverture.summen`, `KATALOG.melodien.ouverture.klang.summen` |
| `audio/stuecke/rohrfloeten/rohrfloeten-floeten-3-18.mp3` | 28,5 s | 335 | Tanz der Rohrflöten, Takte 3 bis 18: Ortsfassung: die drei Flöten allein. | `KATALOG.melodien.rohrfloeten.ausschnitt`, `KATALOG.melodien.rohrfloeten.klang.floeten` |
| `audio/stuecke/rohrfloeten/rohrfloeten-klavier-1-18.mp3` | 31,4 s | 369 | Tanz der Rohrflöten, Takte 1 bis 18: Klavierfassung. | `KATALOG.melodien.rohrfloeten.klang.klavier` |
| `audio/stuecke/rohrfloeten/rohrfloeten-orchester-1-18.mp3` | 31,9 s | 375 | Tanz der Rohrflöten, Takte 1 bis 18: Orchesterfassung (selbst gerendert nach der Partitur). | `KATALOG.melodien.rohrfloeten.klang.orchester` |
| `audio/stuecke/rohrfloeten/rohrfloeten-summen-3-18.mp3` | 29,4 s | 345 | Tanz der Rohrflöten, Takte 3 bis 18: gesummte Melodie (Summen-Fassung). | `KATALOG.melodien.rohrfloeten.summen`, `KATALOG.melodien.rohrfloeten.klang.summen` |
| `audio/stuecke/spanisch/spanisch-hafen-5-28.mp3` | 27,2 s | 319 | Spanischer Tanz, Takte 5 bis 28: Ortsfassung für den Matrosen im Hafen: ein Zupfinstrument (Gitarre). | `KATALOG.melodien.spanisch.klang.hafen`, `KATALOG.melodien.spanisch.ausschnitt` |
| `audio/stuecke/spanisch/spanisch-klavier-1-28.mp3` | 30,4 s | 356 | Spanischer Tanz, Takte 1 bis 28: Klavierfassung. | `KATALOG.melodien.spanisch.klang.klavier` |
| `audio/stuecke/trepak/trepak-drehorgel-1-48.mp3` | 38,4 s | 451 | Trepak, Takte 1 bis 48: Drehorgelfassung (Flöte, Klarinette, Fagott, mechanisch). | `KATALOG.melodien.trepak.klang.drehorgel`, `KATALOG.melodien.trepak.ausschnitt` |
| `audio/stuecke/trepak/trepak-klavier-1-48.mp3` | 39,3 s | 460 | Trepak, Takte 1 bis 48: Klavierfassung. | `KATALOG.melodien.trepak.klang.klavier` |
| `audio/stuecke/trepak/trepak-orchester-1-48.mp3` | 40,3 s | 473 | Trepak, Takte 1 bis 48: Orchesterfassung (selbst gerendert nach der Partitur). | `KATALOG.melodien.trepak.klang.orchester` |
| `audio/stuecke/trepak/trepak-summen-1-48.mp3` | 41,2 s | 483 | Trepak, Takte 1 bis 48: gesummte Melodie (Summen-Fassung). | `KATALOG.melodien.trepak.summen`, `KATALOG.melodien.trepak.klang.summen` |
| `audio/stuecke/walzer/walzer-klavier-34-60.mp3` | 31,5 s | 369 | Blumenwalzer, Takte 34 bis 60: Klavierfassung. | `KATALOG.melodien.walzer.klang.klavier` |
| `audio/stuecke/walzer/walzer-orchester-34-60.mp3` | 32,3 s | 379 | Blumenwalzer, Takte 34 bis 60: Orchesterfassung (selbst gerendert nach der Partitur). | `KATALOG.melodien.walzer.klang.orchester` |
| `audio/stuecke/walzer/walzer-spieluhr-38-60.mp3` | 29,4 s | 344 | Blumenwalzer, Takte 38 bis 60: Spieluhrfassung. | `KATALOG.melodien.walzer.klang.spieluhr`, `KATALOG.melodien.walzer.ausschnitt` |
| `audio/stuecke/walzer/walzer-summen-38-60.mp3` | 28,7 s | 337 | Blumenwalzer, Takte 38 bis 60: gesummte Melodie (Summen-Fassung). | `KATALOG.melodien.walzer.summen`, `KATALOG.melodien.walzer.klang.summen` |
| `audio/stuecke/zuckerfee/zuckerfee-klavier-1-16.mp3` | 31,0 s | 364 | Tanz der Zuckerfee, Takte 1 bis 16: Klavierfassung. | `KATALOG.melodien.zuckerfee.klang.klavier` |
| `audio/stuecke/zuckerfee/zuckerfee-orchester-1-16.mp3` | 31,1 s | 365 | Tanz der Zuckerfee, Takte 1 bis 16: Orchesterfassung (selbst gerendert nach der Partitur). | `KATALOG.melodien.zuckerfee.klang.orchester` |
| `audio/stuecke/zuckerfee/zuckerfee-spieluhr-5-16.mp3` | 25,4 s | 298 | Tanz der Zuckerfee, Takte 5 bis 16: Spieluhrfassung. | `KATALOG.melodien.zuckerfee.klang.spieluhr`, `KATALOG.melodien.zuckerfee.ausschnitt` |
| `audio/stuecke/zuckerfee/zuckerfee-summen-5-16.mp3` | 23,9 s | 281 | Tanz der Zuckerfee, Takte 5 bis 16: gesummte Melodie (Summen-Fassung). | `KATALOG.melodien.zuckerfee.summen`, `KATALOG.melodien.zuckerfee.klang.summen` |

## Einzeltöne zum Selberspielen (`audio/spiel/`, 229 Töne in 9 Instrumenten)

Index: `audio/spiel/index.json` (Ton, midi, Vorlauf, Quelle). Je Instrument nur Zahl und Umfang, nicht jede Datei.

| Ordner | Art | Töne | Umfang | Benutzt in | Beschreibung |
|---|---|---|---|---|---|
| `audio/spiel/celesta/` | melodie | 25 | c5 bis c7 | 25 Töne über audio/spiel/index.json | Einzeltöne der Celesta (Plättchenrätsel). |
| `audio/spiel/floete/` | melodie | 30 | g4 bis c7 | 30 Töne über audio/spiel/index.json | Einzeltöne der Querflöte ohne Vibrato (Notenspiel, Vorspiel). |
| `audio/spiel/glockenspiel/` | melodie | 25 | c5 bis c7 | 25 Töne über audio/spiel/index.json | Einzeltöne des Glockenspiels (Klangstäbe, Notenspiel). |
| `audio/spiel/harfe/` | melodie | 42 | g3 bis c7 | 42 Töne über audio/spiel/index.json | Einzeltöne der Harfe. |
| `audio/spiel/klavier/` | melodie | 37 | c3 bis c6 | 37 Töne über audio/spiel/index.json | Einzeltöne des Klaviers (Upright), jeder Ton einzeln gesampelt. |
| `audio/spiel/kontrabass-gestrichen/` | melodie | 33 | e1 bis c4 | 33 Töne über audio/spiel/index.json | Einzeltöne des Kontrabasses, gestrichen. |
| `audio/spiel/kontrabass-gezupft/` | melodie | 33 | e1 bis c4 | 33 Töne über audio/spiel/index.json | Einzeltöne des Kontrabasses, gezupft. |
| `audio/spiel/tamburin/` | schlag | 2 | Schläge, keine Tonhöhen | 2 Töne über audio/spiel/index.json | Schläge des Tamburins (Schlag, Schüttler). |
| `audio/spiel/triangel/` | schlag | 2 | Schläge, keine Tonhöhen | 2 Töne über audio/spiel/index.json | Schläge der Triangel (offen, gedämpft). |

## Instrumentenproben (`audio/instr/`, 22 Dateien)

| Datei | Dauer | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `audio/instr/becken.mp3` | 8,0 s | 95 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | `KATALOG.instrumente.becken.klang` |
| `audio/instr/bratsche.mp3` | 4,5 s | 54 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |
| `audio/instr/celesta.mp3` | 8,8 s | 103 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | `KATALOG.instrumente.celesta.klang` |
| `audio/instr/cello.mp3` | 10,0 s | 118 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |
| `audio/instr/fagott.mp3` | 9,0 s | 106 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |
| `audio/instr/floete.mp3` | 9,0 s | 106 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | `KATALOG.instrumente.floete.klang` |
| `audio/instr/glockenspiel.mp3` | 4,5 s | 54 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | `KATALOG.instrumente.glockenspiel.klang` |
| `audio/instr/grossetrommel.mp3` | 4,5 s | 54 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |
| `audio/instr/harfe.mp3` | 2,7 s | 27 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | `KATALOG.instrumente.harfe.klang`, `CH[6].steps[1].explore[0].snd`, `CH[6].steps[5].clip` |
| `audio/instr/horn.mp3` | 7,5 s | 89 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |
| `audio/instr/klarinette.mp3` | 10,0 s | 118 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |
| `audio/instr/kleinetrommel.mp3` | 4,5 s | 54 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | `KATALOG.instrumente.kleinetrommel.klang` |
| `audio/instr/kontrabass.mp3` | 4,5 s | 54 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | `KATALOG.instrumente.kontrabass.klang` |
| `audio/instr/oboe.mp3` | 10,0 s | 118 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** (nur Doku: `docs/arbeit/ansicht.md`) |
| `audio/instr/pauke.mp3` | 7,0 s | 83 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |
| `audio/instr/piccolo.mp3` | 4,5 s | 54 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |
| `audio/instr/posaune.mp3` | 4,5 s | 54 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |
| `audio/instr/tamburin.mp3` | 6,0 s | 71 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | `KATALOG.instrumente.tamburin.klang` |
| `audio/instr/triangel.mp3` | 6,0 s | 71 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | `KATALOG.instrumente.triangel.klang` |
| `audio/instr/trompete.mp3` | 9,0 s | 106 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |
| `audio/instr/tuba.mp3` | 4,5 s | 54 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |
| `audio/instr/violine.mp3` | 4,5 s | 54 | Klangprobe des Instruments (4 bis 10 Sekunden) für die Instrumentenkunde. | **unbenutzt** |

## Bisherige Kapitelreise (`audio/nk/`, 6 Dateien)

| Datei | Dauer | KB | Beschreibung | Benutzt in |
|---|---|---|---|---|
| `audio/nk/arabisch.mp3` | 28,0 s | 274 | Alte Aufnahme (Schellack) für die Kapitel der bisherigen Reise. | `CH[5].steps[1].explore[2].snd`, `CH[5].steps[5].clip` |
| `audio/nk/chinesisch.mp3` | 28,0 s | 274 | Alte Aufnahme (Schellack) für die Kapitel der bisherigen Reise. | `CH[5].steps[1].explore[3].snd`, `CH[5].steps[8].clip` |
| `audio/nk/marsch.mp3` | 26,0 s | 255 | Alte Aufnahme (Schellack) für die Kapitel der bisherigen Reise. | `CH[5].steps[1].explore[0].snd`, `CH[5].steps[6].clip` |
| `audio/nk/trepak.mp3` | 26,0 s | 255 | Alte Aufnahme (Schellack) für die Kapitel der bisherigen Reise. | `CH[5].steps[1].explore[1].snd`, `CH[5].steps[3].clip` |
| `audio/nk/walzer.mp3` | 30,0 s | 294 | Alte Aufnahme (Schellack) für die Kapitel der bisherigen Reise. | `CH[5].steps[1].explore[5].snd`, `CH[5].steps[7].clip` |
| `audio/nk/zuckerfee.mp3` | 28,0 s | 274 | Alte Aufnahme (Schellack) für die Kapitel der bisherigen Reise. | `CH[5].steps[1].explore[4].snd`, `CH[5].steps[4].clip` |

## Stimmproben (`docs/medien-quellen/stimmproben/`, 111, nicht im Spiel)

| Figur | Name | Wahl | Beschreibung | Datei |
|---|---|---|---|---|
| erz | Lea |  | klar und weiblich, mittleres Alter; muttersprachlich deutsch | `docs/medien-quellen/stimmproben/erz--1-lea.mp3` |
| erz | Ava |  | jugendlich, freundlich; muttersprachlich deutsch | `docs/medien-quellen/stimmproben/erz--2-ava.mp3` |
| erz | Susi |  | die bisherige Stimme der alten Kapitelreise, hier mit Akzent „Deutsch“ | `docs/medien-quellen/stimmproben/erz--3-susi.mp3` |
| erz | Violetta | gewählt | hell, fröhlich, mittleres Alter, leichter russischer Akzent | `docs/medien-quellen/stimmproben/erz--4-violetta.mp3` |
| pip | Geplapper (Tattle) (deutsch, Satz aus dem Spiel) | gewählt | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (British) unverändert; keck und flink, jugendliche Mädchenstimme. | `docs/medien-quellen/stimmproben/pip--de-geplapper.mp3` |
| pip | Funkeln (Twinkle) (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (American) unverändert; singende Wärme, junge Frau. | `docs/medien-quellen/stimmproben/pip--de-funkeln.mp3` |
| pip | Geplapper (Tattle) (deutsch, leichter russischer Akzent) |  | Wie die Probe ohne Akzent, aber mit der Regieanweisung „[speaking German with a very slight Russian accent]“ am Textanfang (Eleven v3 liest sie nicht vor; ob und wie stark der Akzent wirkt, ist nicht geprüft). | `docs/medien-quellen/stimmproben/pip--de-geplapper-akzent.mp3` |
| pip | Funkeln (Twinkle) (deutsch, leichter russischer Akzent) |  | Wie die Probe ohne Akzent, aber mit der Regieanweisung „[speaking German with a very slight Russian accent]“ am Textanfang (ob und wie stark der Akzent wirkt, ist nicht geprüft). | `docs/medien-quellen/stimmproben/pip--de-funkeln-akzent.mp3` |
| pip | Geplapper (Tattle) |  | Mädchenstimme (Jugendliche), keck, flink und schelmisch mit britischem Einschlag; Demo auf Englisch; keck und flink wie eine kleine Maus. | `docs/medien-quellen/stimmproben/pip--1-geplapper.mp3` |
| pip | Funkeln (Twinkle) |  | Junge Frau, singende Wärme, die Kinder neugierig macht; Demo auf Englisch; singend und freundlich, für Kinder gemacht. | `docs/medien-quellen/stimmproben/pip--2-funkeln.mp3` |
| pip | Sonnig (Sunny) |  | Junge Frau, süß, hell und sprudelnd; Demo auf Englisch; sprudelnd und hell, passt zur Zuversicht von Pip. | `docs/medien-quellen/stimmproben/pip--3-sonnig.mp3` |
| pip | Quest |  | Jungenstimme (Jugendlicher), witzig und neugierig; Demo auf Englisch; wenn Pip ein Mäuserich sein soll: witzig und neugierig. | `docs/medien-quellen/stimmproben/pip--4-quest.mp3` |
| pip | Ava - Youthful, Authentic and Friendly |  | Junge Frau, frisch und freundlich, muttersprachlich deutsch; Demo auf Deutsch und Englisch; deutsche Muttersprachlerin, die Aussprache wäre sicher. | `docs/medien-quellen/stimmproben/pip--5-ava.mp3` |
| tsch | Weihnachtsmann (Santa) (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (British) unverändert; alter Mann, voll und warm. Gemessen: 10.8 s, 106 Wörter je Minute; Whisper-Übereinstimmung 79 Prozent („Ich bin Piotr Ilyich Tchaikovsky, der Komponist. Hier ist ei…“). | `docs/medien-quellen/stimmproben/tsch--de-weihnachtsmann.mp3` |
| tsch | Father Christmas - Magical Storyteller (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (British) unverändert; alter britischer Märchenerzähler. Gemessen: 9.2 s, 129 Wörter je Minute; Whisper-Übereinstimmung 77 Prozent („Ich bin Pierre-Tere Ehrgeitz Tchaikovsky, der Komponist. Hie…“). | `docs/medien-quellen/stimmproben/tsch--de-father-christmas.mp3` |
| tsch | Gelehrter (Professor) (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (British) unverändert; alter Mann, vertrauenerweckend und weise. Gemessen: 9.3 s, 124 Wörter je Minute; Whisper-Übereinstimmung 79 Prozent („Ich bin Piotr Ilyich Tchaikovsky, der Komponist. Hier ist ei…“). | `docs/medien-quellen/stimmproben/tsch--de-gelehrter.mp3` |
| tsch | Weihnachtsmann (Santa) |  | Alter Mann, voll und tragend, warm und staunend; Demo auf Englisch; warm und vertraut, ein gütiger Komponist. | `docs/medien-quellen/stimmproben/tsch--1-weihnachtsmann.mp3` |
| tsch | Father Christmas - Magical Storyteller |  | Alter Mann, festlicher Märchenerzähler, britisch (RP); Demo auf Englisch; gütiger Erzähler, etwas weltfremd und zerstreut denkbar. | `docs/medien-quellen/stimmproben/tsch--2-father-christmas.mp3` |
| tsch | Otto - Casual and Normal |  | Mann mittleren Alters, ruhig, klar und natürlich, muttersprachlich deutsch; Demo auf Deutsch und Englisch; ruhiger Mann, Demo auf Deutsch, die Aussprache ist hörbar. | `docs/medien-quellen/stimmproben/tsch--3-otto.mp3` |
| tsch | Wertschätzung (Esteem) |  | Mann, warm und weise, erzählend; Demo auf Englisch; warm und weise, ein Komponist, der von seiner Musik erzählt. | `docs/medien-quellen/stimmproben/tsch--4-wertschaetzung.mp3` |
| dirigent | Alphatier (Alpha) |  | Mann mittleren Alters, dröhnend und charismatisch; Demo auf Englisch; dröhnend und mit Autorität, ein Dirigent, der den Saal füllt. | `docs/medien-quellen/stimmproben/dirigent--1-alphatier.mp3` |
| dirigent | Horizont (Horizon) |  | Mann, vertrauenerweckend mit Autorität; Demo auf Englisch; ruhige Autorität, vertrauenerweckend bei der Probe. | `docs/medien-quellen/stimmproben/dirigent--2-horizont.mp3` |
| dirigent | Tiefgang (Gravity) |  | Mann mittleren Alters, tief und seelenvoll, leicht rau; Demo auf Englisch; tief und beseelt, passend zu Musik und Ernst der Probe. | `docs/medien-quellen/stimmproben/dirigent--3-tiefgang.mp3` |
| dirigent | Eifrig (Keen) |  | Mann mittleren Alters, zuversichtlich und sachlich; Demo auf Englisch; sachlich und zuversichtlich, ein Dirigent bei der Arbeit. | `docs/medien-quellen/stimmproben/dirigent--4-eifrig.mp3` |
| drehorgel | Weihnachtsmann (Santa) (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (British) unverändert; alter Mann, voll und warm. Gemessen: 12.4 s, 108 Wörter je Minute; Whisper-Übereinstimmung 95 Prozent („Das ist eine Scharmanker, so heißt die Drehorgel bei uns in …“). | `docs/medien-quellen/stimmproben/drehorgel--de-weihnachtsmann.mp3` |
| drehorgel | Father Christmas - Magical Storyteller (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (British) unverändert; alter britischer Märchenerzähler. Gemessen: 10.8 s, 125 Wörter je Minute; Whisper-Übereinstimmung 91 Prozent („Das ist eine Schamanka. So heißt die Drehorgel bei uns in Ru…“). | `docs/medien-quellen/stimmproben/drehorgel--de-father-christmas.mp3` |
| drehorgel | Gelehrter (Professor) (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (British) unverändert; alter Mann, vertrauenerweckend und weise. Gemessen: 9.6 s, 139 Wörter je Minute; Whisper-Übereinstimmung 91 Prozent („Das ist eine Scharmanker. So heißt die Drehorgel bei uns in …“). | `docs/medien-quellen/stimmproben/drehorgel--de-gelehrter.mp3` |
| drehorgel | Weihnachtsmann (Santa) |  | Alter Mann, voll und tragend, warm und staunend; Demo auf Englisch; alter Mann, warm; das Verschmitzte müsste die Regie bringen. | `docs/medien-quellen/stimmproben/drehorgel--1-weihnachtsmann.mp3` |
| drehorgel | Father Christmas - Magical Storyteller |  | Alter Mann, festlicher Märchenerzähler, britisch (RP); Demo auf Englisch; alter Märchenerzähler, passt zu Grischas Geschichten. | `docs/medien-quellen/stimmproben/drehorgel--2-father-christmas.mp3` |
| drehorgel | Ländlich (Rural) |  | Mann mittleren Alters, rau mit gedehntem Südstaaten-Klang; Demo auf Englisch; rau und bodenständig, ein Straßenmusikant. | `docs/medien-quellen/stimmproben/drehorgel--3-laendlich.mp3` |
| drehorgel | Aufrufe (Views) |  | Mann, körnig und handwerklich, ein wenig stoisch; Demo auf Englisch; körnig und handwerklich, ein Mann mit Drehorgel und steifen Fingern. | `docs/medien-quellen/stimmproben/drehorgel--4-aufrufe.mp3` |
| koenig | Schatten (Shadow) |  | Mann mittleren Alters, rau und heiser; Demo auf Englisch; rau und heiser, der dunkle Ton als Gegenpol. | `docs/medien-quellen/stimmproben/koenig--4-schatten.mp3` |
| koenig | Boss |  | Mann, kernig und drohend, mit Straßenautorität; Demo auf Englisch; der Bösewicht mit Biss (für Kinder vielleicht schon an der Grenze zu hart). | `docs/medien-quellen/stimmproben/koenig--5-boss.mp3` |
| koenig | Edward - British, Dark, Seductive, Low |  | Mann mittleren Alters, tief, dunkel und samtig, britisch; Demo auf Englisch (nur 4 s); der gefährlich-höfliche Schurke, eitel und selbstgefällig. | `docs/medien-quellen/stimmproben/koenig--6-edward.mp3` |
| koenig | Ernstfall (Showtime) |  | Mann, tief und filmisch, für epische Geschichten; Demo auf Englisch; der große Auftritt des Königs, polternd und theatralisch. | `docs/medien-quellen/stimmproben/koenig--7-ernstfall.mp3` |
| koenig | Declan Sage - Wise and Captivating |  | Mann mittleren Alters, tief, resonant und etwas rau, amerikanisch; Demo auf Englisch; gewichtig und bedrohlich ruhig. | `docs/medien-quellen/stimmproben/koenig--8-declan-sage.mp3` |
| koenig | Ian Cartwell - Suspense and Mystery |  | Mann mittleren Alters, amerikanisch, Ton eines Spannungsromans; Demo auf Englisch; düster erzählend, ein Gegenspieler mit Geheimnis. | `docs/medien-quellen/stimmproben/koenig--9-ian-cartwell.mp3` |
| koenig | Tiefgang (Gravity) |  | Mann mittleren Alters, tief und seelenvoll, leicht rau; Demo auf Englisch; dunkel, aber nicht gruselig. | `docs/medien-quellen/stimmproben/koenig--10-tiefgang.mp3` |
| koenig | Liga (League) |  | Mann mittleren Alters, donnernd, britisch gefärbt, hochdramatisch; Demo auf Englisch; donnernd und eitel, polternd ohne zu gruseln. | `docs/medien-quellen/stimmproben/koenig--1-liga.mp3` |
| koenig | Lustig (Wit) |  | Mann mittleren Alters, keck mit einer Spur Sarkasmus; Demo auf Englisch; keck mit Sarkasmus, der eitle Gegenspieler. | `docs/medien-quellen/stimmproben/koenig--2-lustig.mp3` |
| koenig | Volltreffer (Jackpot) |  | Mann mittleren Alters, begeistert wie ein Marktschreier; Demo auf Englisch; begeistert und angeberisch wie ein Marktschreier. | `docs/medien-quellen/stimmproben/koenig--3-volltreffer.mp3` |
| koenig | Ryan Kurk - Pleasant and Smooth (nach dem Sieg) |  | Junger Mann, sehr angenehm und freundlich; Demo auf Englisch; die liebe Stimme nach dem Sieg, ein netter Kerl. | `docs/medien-quellen/stimmproben/koenig--11-sieg-ryan-kurk.mp3` |
| koenig | Vertraut (Suburb) (nach dem Sieg) |  | Mann, verlässlich, freundlich und nahbar wie ein Nachbar; Demo auf Englisch; die liebe Stimme nach dem Sieg. | `docs/medien-quellen/stimmproben/koenig--12-sieg-vertraut.mp3` |
| koenig | Jon - Warm & Grounded Storyteller (nach dem Sieg) |  | Mann mittleren Alters, warm und erdig, amerikanisch; Demo auf Englisch; die liebe Stimme nach dem Sieg, ruhig und etwas verlegen denkbar. | `docs/medien-quellen/stimmproben/koenig--13-sieg-jon.mp3` |
| koenig | Jarnathan - Confident and Versatile (dunkel und nach dem Sieg) |  | Mann mittleren Alters, warm und glatt, mit sehr großem Ausdrucksumfang von leise bis brüllend; Demo auf Indonesisch (nicht Englisch, nur auf 15 s gekürzt); könnte als einzige Stimme beide Fassungen tragen: dunkel verstellt, dann normal. | `docs/medien-quellen/stimmproben/koenig--14-sieg-jarnathan.mp3` |
| buch | Weihnachtsmann (Santa) (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (British) unverändert; alter Mann, voll und warm. Gemessen: 15.7 s, 92 Wörter je Minute; Whisper-Übereinstimmung 100 Prozent („Willkommen in meinem Buchladen. Die ganze Stadt redet vom ne…“). | `docs/medien-quellen/stimmproben/buch--de-weihnachtsmann.mp3` |
| buch | Father Christmas - Magical Storyteller (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (British) unverändert; alter britischer Märchenerzähler. Gemessen: 12.0 s, 121 Wörter je Minute; Whisper-Übereinstimmung 100 Prozent („Willkommen in meinem Buchladen! Die ganze Stadt redet vom ne…“). | `docs/medien-quellen/stimmproben/buch--de-father-christmas.mp3` |
| buch | Gelehrter (Professor) (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (British) unverändert; alter Mann, vertrauenerweckend und weise. Gemessen: 12.5 s, 116 Wörter je Minute; Whisper-Übereinstimmung 100 Prozent („Willkommen in meinem Buchladen. Die ganze Stadt redet vom ne…“). | `docs/medien-quellen/stimmproben/buch--de-gelehrter.mp3` |
| buch | Gelehrter (Professor) |  | Alter Mann, vertrauenerweckend und weise; Demo auf Englisch; alter Herr, vertrauenerweckend wie ein Gelehrter. | `docs/medien-quellen/stimmproben/buch--1-gelehrter.mp3` |
| buch | Weihnachtsmann (Santa) |  | Alter Mann, voll und tragend, warm und staunend; Demo auf Englisch; alter Herr, warm und freundlich. | `docs/medien-quellen/stimmproben/buch--2-weihnachtsmann.mp3` |
| buch | Father Christmas - Magical Storyteller |  | Alter Mann, festlicher Märchenerzähler, britisch (RP); Demo auf Englisch; alter Erzähler, passt zu einem Mann, der Bücher liebt. | `docs/medien-quellen/stimmproben/buch--3-father-christmas.mp3` |
| buch | Christopher - Gentle and Trustworthy |  | Mann mittleren Alters, britisch, sanft und vertrauenswürdig; Demo auf Englisch; sanfter, vertrauenswürdiger Vorleser. | `docs/medien-quellen/stimmproben/buch--4-christopher.mp3` |
| buch | Otto - Casual and Normal |  | Mann mittleren Alters, ruhig, klar und natürlich, muttersprachlich deutsch; Demo auf Deutsch und Englisch; ruhiger Mann, Demo auf Deutsch, die Aussprache ist hörbar. | `docs/medien-quellen/stimmproben/buch--5-otto.mp3` |
| buehnenbauer | Aufrufe (Views) |  | Mann, körnig und handwerklich, ein wenig stoisch; Demo auf Englisch; körnig und handwerklich, brummiger Handwerker. | `docs/medien-quellen/stimmproben/buehnenbauer--1-aufrufe.mp3` |
| buehnenbauer | Anker (Anchor) |  | Mann, stetig und kräftig, leise abenteuerlustig; Demo auf Englisch; stetig und kräftig, ein Mann, der anpackt. | `docs/medien-quellen/stimmproben/buehnenbauer--2-anker.mp3` |
| buehnenbauer | Vertraut (Suburb) |  | Mann, verlässlich, freundlich und nahbar; Demo auf Englisch; verlässlich und freundlich, ein Mann wie ein Nachbar. | `docs/medien-quellen/stimmproben/buehnenbauer--3-vertraut.mp3` |
| iwanow | Motivator (Mentor) |  | Mann mittleren Alters, ermutigend und stärkend; Demo auf Englisch; ermutigend und energisch, ein Ballettmeister bei der Probe. | `docs/medien-quellen/stimmproben/iwanow--1-motivator.mp3` |
| iwanow | Fokus (Focus) |  | Mann mittleren Alters, geerdet und zielstrebig; Demo auf Englisch; zielstrebig und geerdet, ein Lehrer mit Plan. | `docs/medien-quellen/stimmproben/iwanow--2-fokus.mp3` |
| iwanow | Engagement (Initiative) |  | Mann, hell und voller Energie; Demo auf Englisch; hell und voller Energie, zählt Takte mit Schwung. | `docs/medien-quellen/stimmproben/iwanow--3-engagement.mp3` |
| instrumentenbauer | Entdecken (Explore) |  | Mann, weckt Neugier, erklärend und unterhaltsam; Demo auf Englisch; weckt Neugier und erklärt gern, ein Instrumentenbauer. | `docs/medien-quellen/stimmproben/instrumentenbauer--1-entdecken.mp3` |
| instrumentenbauer | Balance |  | Mann, ruhig und besonnen; Demo auf Englisch; ruhig und besonnen, ein sorgfältiger Handwerker. | `docs/medien-quellen/stimmproben/instrumentenbauer--2-balance.mp3` |
| instrumentenbauer | Pfad (Trail) |  | Mann, gleichmäßig und begleitend; Demo auf Englisch; gleichmäßig und begleitend, erklärt Schritt für Schritt. | `docs/medien-quellen/stimmproben/instrumentenbauer--3-pfad.mp3` |
| haendlerin | Schwungvoll (Pep) |  | Frau, mühelos fröhlich, spaßig und einladend; Demo auf Englisch; fröhlich und einladend, eine Verkäuferin voller Zuckerwerk. | `docs/medien-quellen/stimmproben/haendlerin--1-schwungvoll.mp3` |
| haendlerin | Mitteilung (Bulletin) |  | Frau, erzählt mit Wärme; Demo auf Englisch; erzählt mit Wärme, eine freundliche Händlerin. | `docs/medien-quellen/stimmproben/haendlerin--2-mitteilung.mp3` |
| haendlerin | Lea - Clear and Feminine |  | Frau mittleren Alters, klar, muttersprachlich deutsch; Demo auf Deutsch und Englisch; klare Frau, Demo auf Deutsch, die Aussprache ist hörbar. | `docs/medien-quellen/stimmproben/haendlerin--3-lea.mp3` |
| hafenarbeiter | Grenze (Edge) |  | Mann, roh und ungeschliffen; Demo auf Englisch; roh und ungeschliffen, ein Mann vom Kai. | `docs/medien-quellen/stimmproben/hafenarbeiter--1-grenze.mp3` |
| hafenarbeiter | Adam - American, Dark and Tough |  | Mann mittleren Alters, hart und wettergegerbt, amerikanisch; Demo auf Englisch; hart und wettergegerbt (die Demo ist nur drei Sekunden lang). | `docs/medien-quellen/stimmproben/hafenarbeiter--2-adam.mp3` |
| hafenarbeiter | Volltreffer (Jackpot) |  | Mann mittleren Alters, begeistert wie ein Marktschreier; Demo auf Englisch; laut und begeistert, eine Spur Marktschreier am Hafen. | `docs/medien-quellen/stimmproben/hafenarbeiter--3-volltreffer.mp3` |
| teetochter | Aufrichtig (Candid) |  | Mädchenstimme (Jugendliche), ungekünstelt und vertraut; Demo auf Englisch; ein Mädchen, ungekünstelt und ein wenig aufgeregt. | `docs/medien-quellen/stimmproben/teetochter--1-aufrichtig.mp3` |
| teetochter | Geplapper (Tattle) |  | Mädchenstimme (Jugendliche), keck, flink und schelmisch mit britischem Einschlag; Demo auf Englisch; keck und lebhaft. | `docs/medien-quellen/stimmproben/teetochter--2-geplapper.mp3` |
| teetochter | Technik (Pixel) |  | Junge Frau, jung und energisch; Demo auf Englisch; jung und energisch, etwas älter klingend. | `docs/medien-quellen/stimmproben/teetochter--3-technik.mp3` |
| wirtssohn | Vibes |  | Jungenstimme (Jugendlicher), cool, energisch und optimistisch; Demo auf Englisch; ein Junge, energisch und aufgeweckt. | `docs/medien-quellen/stimmproben/wirtssohn--1-vibes.mp3` |
| wirtssohn | Quest |  | Jungenstimme (Jugendlicher), witzig und neugierig; Demo auf Englisch; ein Junge, witzig und neugierig. | `docs/medien-quellen/stimmproben/wirtssohn--2-quest.mp3` |
| wirtssohn | Neugier (Curiosity) |  | Jungenstimme (Kind), neugierig und abenteuerlustig; Demo auf Englisch; ein kleiner Junge, neugierig. | `docs/medien-quellen/stimmproben/wirtssohn--3-neugier.mp3` |
| schiffsjunge | Quest |  | Jungenstimme (Jugendlicher), witzig und neugierig; Demo auf Englisch; ein Junge, witzig und abenteuerlustig, passt zur Seefahrt. | `docs/medien-quellen/stimmproben/schiffsjunge--1-quest.mp3` |
| schiffsjunge | Vibes | gewählt | Jungenstimme (Jugendlicher), cool, energisch und optimistisch; Demo auf Englisch; ein Junge, cool und optimistisch. | `docs/medien-quellen/stimmproben/schiffsjunge--2-vibes.mp3` |
| schiffsjunge | Neugier (Curiosity) |  | Jungenstimme (Kind), neugierig und abenteuerlustig; Demo auf Englisch; ein kleiner Junge, neugierig und abenteuerlustig. | `docs/medien-quellen/stimmproben/schiffsjunge--3-neugier.mp3` |
| kolja | Vibes |  | Jungenstimme (Jugendlicher), cool, energisch und optimistisch; Demo auf Englisch; ein Junge, cool und energisch, ein Tänzer. | `docs/medien-quellen/stimmproben/kolja--1-vibes.mp3` |
| kolja | Quest |  | Jungenstimme (Jugendlicher), witzig und neugierig; Demo auf Englisch; ein Junge, witzig, der auch mit dem Fehltritt gelassen umgeht. | `docs/medien-quellen/stimmproben/kolja--2-quest.mp3` |
| kolja | Leichtigkeit (Mild) |  | Junger Mann, klar und unkompliziert; Demo auf Englisch; ein junger Mann, klar und unkompliziert (klingt älter als neun). | `docs/medien-quellen/stimmproben/kolja--3-leichtigkeit.mp3` |
| kolja | Neugier (Curiosity) |  | Jungenstimme (Kind), neugierig und abenteuerlustig; Demo auf Englisch; ein kleiner Junge, neugierig (klingt jünger als Kolja). | `docs/medien-quellen/stimmproben/kolja--4-neugier.mp3` |
| wirt | Fröhlich (Chipper) |  | Mann, freundlich und begeistert; Demo auf Englisch; freundlich und begeistert, ein Gastgeber. | `docs/medien-quellen/stimmproben/wirt--1-froehlich.mp3` |
| wirt | Vertraut (Suburb) |  | Mann, verlässlich, freundlich und nahbar; Demo auf Englisch; verlässlich und freundlich, ein Wirt wie ein Nachbar. | `docs/medien-quellen/stimmproben/wirt--2-vertraut.mp3` |
| wirt | Geschmeidig (Sleek) | gewählt | Mann, charismatisch und glatt; Demo auf Englisch; charismatisch und glatt, ein redseliger Wirt. | `docs/medien-quellen/stimmproben/wirt--3-geschmeidig.mp3` |
| teedame | Lea (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent „German“ (die Vorgabe American wäre bei einer deutschen Stimme unpassend); klare Frau, muttersprachlich deutsch. | `docs/medien-quellen/stimmproben/teedame--de-lea.mp3` |
| teedame | Wegweiser (Path) (deutsch, Satz aus dem Spiel) |  | Erzeugt mit Eleven v3, Sprache Deutsch, Akzent der Stimme (American; bei dieser Stimme gibt es nur englische Akzente) unverändert; klug und seelenvoll, englische Stimme. | `docs/medien-quellen/stimmproben/teedame--de-wegweiser.mp3` |
| teedame | Wegweiser (Path), ½ Halbton höher |  | Die deutsche Probe von Wegweiser, nachbearbeitet: Tonhöhe 0,5 Halbtöne höher bei gleichem Tempo (Wunsch des Auftraggebers: „einen Tick höher“; docs/medien-quellen/stimmen_varianten.py); keine Credits. | `docs/medien-quellen/stimmproben/teedame--de-wegweiser-plus05.mp3` |
| teedame | Wegweiser (Path), 1 Halbton höher |  | Die deutsche Probe von Wegweiser, nachbearbeitet: Tonhöhe 1 Halbtöne höher bei gleichem Tempo (Wunsch des Auftraggebers: „einen Tick höher“; docs/medien-quellen/stimmen_varianten.py); keine Credits. | `docs/medien-quellen/stimmproben/teedame--de-wegweiser-plus1.mp3` |
| teedame | Wegweiser (Path), 1½ Halbtöne höher |  | Die deutsche Probe von Wegweiser, nachbearbeitet: Tonhöhe 1,5 Halbtöne höher bei gleichem Tempo (Wunsch des Auftraggebers: „einen Tick höher“; docs/medien-quellen/stimmen_varianten.py); keine Credits. | `docs/medien-quellen/stimmproben/teedame--de-wegweiser-plus15.mp3` |
| teedame | Nähren (Nourish) |  | Frau, anmutig, ruhig und selbstsicher; Demo auf Englisch; anmutig und gelassen, eine Dame bei Tisch. | `docs/medien-quellen/stimmproben/teedame--1-naehren.mp3` |
| teedame | Präzision (Precision) |  | Frau, klar und elegant; Demo auf Englisch; klar und elegant, eine feine Teedame. | `docs/medien-quellen/stimmproben/teedame--2-praezision.mp3` |
| teedame | Wegweiser (Path) |  | Frau, klug und artikuliert, mit seelenvoller Tiefe; Demo auf Englisch; klug und seelenvoll, eine Teedame mit Tiefe. | `docs/medien-quellen/stimmproben/teedame--3-wegweiser.mp3` |
| teedame | Lea - Clear and Feminine |  | Frau mittleren Alters, klar, muttersprachlich deutsch; Demo auf Deutsch und Englisch; klare Frau, Demo auf Deutsch, die Aussprache ist hörbar. | `docs/medien-quellen/stimmproben/teedame--4-lea.mp3` |
| warja | Törtchen (Cupcake) |  | Mädchenstimme (Kind), süß und unschuldig; Demo auf Englisch; ein kleines Mädchen, süß und unschuldig (sechs Jahre). | `docs/medien-quellen/stimmproben/warja--1-toertchen.mp3` |
| warja | Geplapper (Tattle) |  | Mädchenstimme (Jugendliche), keck, flink und schelmisch mit britischem Einschlag; Demo auf Englisch; ein keckes Mädchen, klingt älter als sechs. | `docs/medien-quellen/stimmproben/warja--2-geplapper.mp3` |
| warja | Funkeln (Twinkle) |  | Junge Frau, singende Wärme, die Kinder neugierig macht; Demo auf Englisch; singend und freundlich, klingt wie für kleine Kinder erzählt. | `docs/medien-quellen/stimmproben/warja--3-funkeln.mp3` |
| sonja | Törtchen (Cupcake) | gewählt | Mädchenstimme (Kind), süß und unschuldig; Demo auf Englisch; ein kleines Mädchen, süß und unschuldig (vier Jahre). Gewählt; etwas tiefer als die Vorschau (siehe die Proben mit 1 und 2 Halbtönen tiefer). | `docs/medien-quellen/stimmproben/sonja--1-toertchen.mp3` |
| sonja | Törtchen (Cupcake), 1 Halbton tiefer |  | Dieselbe Vorschau von Törtchen, nachbearbeitet: Tonhöhe 1 Halbton tiefer bei gleichem Tempo (ffmpeg: asetrate, aresample, atempo); Demo auf Englisch; keine Credits. | `docs/medien-quellen/stimmproben/sonja--toertchen-minus1.mp3` |
| sonja | Törtchen (Cupcake), 2 Halbtone tiefer |  | Dieselbe Vorschau von Törtchen, nachbearbeitet: Tonhöhe 2 Halbtone tiefer bei gleichem Tempo (ffmpeg: asetrate, aresample, atempo); Demo auf Englisch; keine Credits. | `docs/medien-quellen/stimmproben/sonja--toertchen-minus2.mp3` |
| sonja | Funkeln (Twinkle) |  | Junge Frau, singende Wärme, die Kinder neugierig macht; Demo auf Englisch; singend und freundlich, klingt wie für kleine Kinder erzählt. | `docs/medien-quellen/stimmproben/sonja--2-funkeln.mp3` |
| sonja | Aufrichtig (Candid) |  | Mädchenstimme (Jugendliche), ungekünstelt und vertraut; Demo auf Englisch; ein Mädchen, ungekünstelt, klingt älter als vier. | `docs/medien-quellen/stimmproben/sonja--3-aufrichtig.mp3` |
| matrose | Adam - American, Dark and Tough | gewählt | Mann mittleren Alters, hart und wettergegerbt, amerikanisch; Demo auf Englisch; hart und wettergegerbt, ein Seemann (nur drei Sekunden Demo). | `docs/medien-quellen/stimmproben/matrose--1-adam.mp3` |
| matrose | Ländlich (Rural) |  | Mann mittleren Alters, rau mit gedehntem Südstaaten-Klang; Demo auf Englisch; rau und bodenständig, ein Seemann mit Dehnung. | `docs/medien-quellen/stimmproben/matrose--2-laendlich.mp3` |
| maedchen | Törtchen (Cupcake) |  | Mädchenstimme (Kind), süß und unschuldig; Demo auf Englisch; ein Kind, süß und unschuldig, für die Antworten des Kindes. | `docs/medien-quellen/stimmproben/maedchen--1-toertchen.mp3` |
| maedchen | Aufrichtig (Candid) |  | Mädchenstimme (Jugendliche), ungekünstelt und vertraut; Demo auf Englisch; ein Mädchen, ungekünstelt. | `docs/medien-quellen/stimmproben/maedchen--2-aufrichtig.mp3` |
| maedchen | Neutral |  | Neutrale Stimme (weder Mann noch Frau), weich, ruhig und zurückhaltend; Demo auf Englisch; neutral, weder Junge noch Mädchen: dieselbe Stimme für beide Spielfiguren. | `docs/medien-quellen/stimmproben/maedchen--3-neutral.mp3` |
| maedchen | Neugier (Curiosity) |  | Jungenstimme (Kind), neugierig und abenteuerlustig; Demo auf Englisch; ein Kind (Junge), neugierig; als gemeinsame Kinderstimme denkbar. | `docs/medien-quellen/stimmproben/maedchen--4-neugier.mp3` |
| junge | Neugier (Curiosity) |  | Jungenstimme (Kind), neugierig und abenteuerlustig; Demo auf Englisch; ein Kind, neugierig, für die Antworten des Kindes. | `docs/medien-quellen/stimmproben/junge--1-neugier.mp3` |
| junge | Quest |  | Jungenstimme (Jugendlicher), witzig und neugierig; Demo auf Englisch; ein Junge, witzig und neugierig. | `docs/medien-quellen/stimmproben/junge--2-quest.mp3` |
| junge | Vibes |  | Jungenstimme (Jugendlicher), cool, energisch und optimistisch; Demo auf Englisch; ein Junge, cool und optimistisch. | `docs/medien-quellen/stimmproben/junge--3-vibes.mp3` |
| junge | Neutral |  | Neutrale Stimme (weder Mann noch Frau), weich, ruhig und zurückhaltend; Demo auf Englisch; neutral, weder Junge noch Mädchen: dieselbe Stimme für beide Spielfiguren. | `docs/medien-quellen/stimmproben/junge--4-neutral.mp3` |

## Sprachaufnahmen (`audio/vo/`, 172 Dateien)

Dateiname = Hash des Satzes (Verfahren: `STATUS.md`, „Text ändern“). Zahl je Sprecher, soweit der Satz in den heutigen Daten steht:

| Sprecher | Aufnahmen |
|---|---|
| Tschaikowski | 54 |
| Text ohne Sprecherzeichen (Antwort, Frage, Karte) | 47 |
| ohne Text in den heutigen Daten (bisherige Reise oder früherer Wortlaut) | 27 |
| Pip, die Maus | 21 |
| Erzählerin | 15 |
| Mäusekönig | 8 |
