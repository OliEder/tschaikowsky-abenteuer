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

## Stimmproben (`docs/medien-quellen/stimmproben/`, 4, nicht im Spiel)

| Figur | Name | Wahl | Beschreibung | Datei |
|---|---|---|---|---|
| erz | Lea |  | klar und weiblich, mittleres Alter; muttersprachlich deutsch | `docs/medien-quellen/stimmproben/erz--1-lea.mp3` |
| erz | Ava |  | jugendlich, freundlich; muttersprachlich deutsch | `docs/medien-quellen/stimmproben/erz--2-ava.mp3` |
| erz | Susi |  | die bisherige Stimme der alten Kapitelreise, hier mit Akzent „Deutsch“ | `docs/medien-quellen/stimmproben/erz--3-susi.mp3` |
| erz | Violetta | gewählt | hell, fröhlich, mittleres Alter, leichter russischer Akzent | `docs/medien-quellen/stimmproben/erz--4-violetta.mp3` |

## Sprachaufnahmen (`audio/vo/`, 1325 Dateien)

Dateiname = Schlüssel aus Sprecherkürzel und Text (`aufnahmeSchluessel` in `aufnahme.js`; Verfahren: `STATUS.md`, „Text ändern“). Zahl je Sprecher, soweit der Satz in den heutigen Daten steht:

| Sprecher | Aufnahmen |
|---|---|
| Pip, die Maus | 385 |
| Tschaikowski | 267 |
| Erzählerin | 147 |
| Dirigent | 65 |
| Text ohne Sprecherzeichen (Antwort, Frage, Karte) | 63 |
| Drehorgelspieler | 53 |
| ohne Text in den heutigen Daten (bisherige Reise oder früherer Wortlaut) | 53 |
| Mäusekönig | 47 |
| Bühnenbauer | 34 |
| Instrumentenbauer | 32 |
| Buchhändler | 24 |
| Iwanow | 24 |
| Kleiner Nussknacker | 22 |
| Süßwarenhändlerin | 20 |
| Hafenarbeiter | 13 |
| Teedame | 12 |
| Schiffsjunge | 11 |
| Sohn des Wirts | 11 |
| Tochter der Teedame | 11 |
| Kaffeehauswirt | 9 |
| Kolja | 9 |
| Warja | 6 |
| Sonja | 4 |
| Pianist | 2 |
| Matrose | 1 |
