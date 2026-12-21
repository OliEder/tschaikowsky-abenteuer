# Kosten: Credits und Tokens

Zweck: Zahlen zum Aufwand dieses Projekts festhalten, damit der Auftraggeber später belegen kann, was ein solches Lernspiel kostet (zum Beispiel für eine Bitte um Spenden). Hier steht nur, was gemessen oder vom Dienst gemeldet wurde. Was geschätzt ist oder fehlt, ist so gekennzeichnet. Geldbeträge stehen nur dort, wo der Preis belegt ist.

Pflege: Die Integration trägt nach jeder Sitzung, in der Bilder, Klänge oder Bildfolgen erzeugt oder Agenten eingesetzt wurden, eine Zeile je Dienst ein (Tabelle „Verlauf“). Einzelne Erzeugungen mit ihren Kennungen stehen weiter in `docs/medien.md`; hier steht die Summe.

## Dienste und Tarife
| Dienst | Wofür | Tarif (Stand 18.12.2026) | Preis (Angaben des Auftraggebers vom 18.12.2026) |
|---|---|---|---|
| Artlist | Bilder (Kulissen, Figuren, Plakat, Standbilder) | Pro-Abonnement („AI Suite 40K“), 40 000 Credits je Monat, Erneuerung am 23. des Monats | 47,59 Euro je Monat |
| SpriteCook | Bildfolgen (Bewegung von Figuren und Bildteilen) | Starter, 1 000 Credits je Monat; davor kostenloser Tarif mit 40 Credits | 12,99 Euro je Monat; dazu am 18.12.2026 eine Aufladung von 2 500 Credits für 27,07 Euro (rund 1,08 Cent je Credit) |
| Claude (Claude Code) | Koordination, Programmierung, Texte, Prüfung | Max-Abonnement des Auftraggebers (hochgestuft) mit Nutzungslimit | 150 Euro je Monat |
| Stimmen (Vertonung) | gesprochene Texte | siehe `STATUS.md`, Abschnitt „Text ändern“ | noch nicht erfasst |

**Laufende Kosten je Monat (Stand 18.12.2026):** Artlist 47,59 Euro, Claude 150 Euro, SpriteCook 12,99 Euro, zusammen 210,58 Euro; dazu einmalig 27,07 Euro für die Aufladung bei SpriteCook. Was davon in Euro auf einzelne Erzeugungen entfällt (aus den Preisen gerechnet): Artlist rund 0,12 Cent je Credit (47,59 Euro für 40 000), ein Bild zu 90 Credits also rund 11 Cent, zu 130 Credits rund 15 Cent; SpriteCook aus der Aufladung rund 1,08 Cent je Credit, eine Bildfolge zu 20 Credits also rund 22 Cent. Diese Umrechnung gilt nur, wenn das Monatsguthaben ganz verbraucht wird; ungenutzte Credits verfallen bei der Erneuerung.

Richtwerte je Erzeugung: Artlist, Modell „Nano Banana 2“, Bild-zu-Bild: 90 Credits (1K) oder 130 Credits (16:9, 2K). SpriteCook: Bildfolge mit 8 Bildern 20 Credits (26 mit dem genaueren Modell), Standbild 12 Credits.

## Verlauf
| Datum | Dienst | Verbrauch | Wofür | Beleg |
|---|---|---|---|---|
| 17.12.2026 | Artlist | 4 490 Credits (Guthaben 23 366 → rund 18 880; darin 810 für die acht Bühnenfelder des Finales, neun Erzeugungen zu 90; darin 1 170 für die Innenräume nach dem Mariinski-Theater, die Loge in vier Versuchen und das Lager des Mäusekönigs; bei 21 246 vom Dienst abgefragt, danach 3 Bilder zu je 130 gezählt, darunter 2 in einem Auftrag) | Nussknacker-Plakat (4 Entwürfe, 520), frontale Standbilder Junge, Mädchen, Pip (450, davon 270 für Versuche, die nicht frontal wurden oder verworfen sind), Drehorgelspieler und Orgel (1 540: 11 Bilder bis zur endgültigen Anordnung in der Szene, davon 3 übernommen: er steht, er dreht die Kurbel, er dreht sich zu uns) | Guthaben vom Dienst abgefragt vor und nach der Sitzung |
| 17.12.2026 | SpriteCook | 40 Credits (kostenloser Tarif) und 994 von 1 000 Credits (Starter), Rest 6 | Proben (Mädchen läuft, Plakat), Pip mit Notenfetzen, lose Plakatecke (2 Versuche), Ruhebewegung für 31 Figuren (692, davon 60 für verworfene Versuche), Laufen Junge und Pip (164) | Guthaben vom Dienst gemeldet |
| 17.12.2026 | Claude, Agenten (Modell Sonnet) | rund 1,29 Millionen Tokens in 6 Aufträgen: kern 314 444, medien 347 570, ansicht Notenspiel 253 816, Drehbuch-Werkzeug 207 354, ansicht Plakat 127 560, Recherche 36 136 | Plakat-Texte und Akt 3 bis zum Ende, Bildfolgen der Figuren, Notenspiel in zwei Fassungen, Drehbuch-Werkzeug, Plakat-Bausteine, Tarife von SpriteCook | Meldung des Werkzeugs je Auftrag |
| 17.12.2026 | Claude, Agenten (Sonnet), Nachmittag | rund 0,88 Millionen Tokens in 3 Aufträgen: kern (Markt, Akt 4) 469 829, ansicht (Akt 3, Plakat; läuft weiter) 299 063, Drehbuch-Werkzeug Akt 4 110 253 | Akt 4 in Regeln und Texten, Akt 3 in der Darstellung mit Durchspiel-Test, Plakatstrecke im Spiel | Meldung des Werkzeugs je Auftrag |
| 17.12.2026 | Claude, Hauptsitzung (Koordination) | nicht gemessen | Zusammenführen, Veröffentlichung 0.19.1-alpha, Umbau der Arbeitsregeln, Bildarbeit, Gespräch | aus der Sitzung heraus nicht ablesbar; der Auftraggeber sieht den Verbrauch in seiner Nutzungsübersicht |
| 17.12.2026 abends | Artlist | 90 Credits | Schriftzug „Ende“ für die Schlusstafel (erster Versuch) | Antwort des Werkzeugs |
| 18.12.2026 | Artlist | 130 Credits (Guthaben danach rund 18 660) | ein Blatt mit zehn Gegenständen für die Tasche (erster Versuch) | Antwort des Werkzeugs |
| 18.12.2026 | SpriteCook | Aufladung um 2 500 Credits durch den Auftraggeber für 27,07 Euro; verbraucht 92 (Guthaben 2 506 → 2 414) | Mädchen von der Seite (Standbild, 12), Laufen des Mädchens von vorn, von hinten und von der Seite (je 20), Pip von vorn (20) | Antworten des Werkzeugs |
| 20.12.2026 nachts | ElevenLabs (Starter, 38 608 Credits im Monat) | rund 8 760 Credits für 201 Aufnahmen (Tschaikowski 194, kleiner Nussknacker 7), dazu Stimmentwürfe und Geräusche; Stand danach 11 741 von 38 608 verbraucht, keine Mehrkosten | Vertonung Akt 1 | Berichte der Agenten, `account_get_usage` |
| 20.12.2026 nachts | Artlist | 3 046 Credits für 230 Aufnahmen (Pip 148, Grischa 54, Buchhändler 25, Erzählerin 3); Guthaben danach 7 262 | Vertonung Akt 1 | Bericht des Agenten, `get_balance` |
| 20.12.2026 mittags | Artlist | 562 Credits für 44 Aufnahmen (Erzählerin 37, Pip 7); Guthaben 7 262 → 6 700 | Rest der Erzählerin, neue und neu betonte Sätze von Pip nach der Abnahme | Bericht des Agenten |
| 20.12.2026 mittags | ElevenLabs | 91 Credits für 2 Aufnahmen (Tschaikowski, Betonung) | Abnahme der ersten 17 Sätze | Einzelpreise der Erzeugungen |
| 20.12.2026 mittags | Claude, Agent (Sonnet) | rund 0,26 Millionen Tokens | 46 Aufnahmen erzeugen, einsortieren, prüfen | Meldung des Werkzeugs |
| 20.12.2026 abends | Artlist | 92 Credits für 6 Aufnahmen (Pip); Guthaben 6 700 → 6 608 | Christbaummarkt statt Weihnachtsmarkt | Bericht des Agenten |
| 20.12.2026 abends | ElevenLabs | 365,5 Credits für 7 Aufnahmen (Tschaikowski), keine Mehrkosten | Christbaummarkt statt Weihnachtsmarkt | Einzelpreise der Erzeugungen |
| 20.12.2026 abends | Claude, Agenten (Sonnet) | rund 0,26 Millionen Tokens (Aufnahmen 0,17; Aufsatz lesen 0,09) | 13 Aufnahmen; Beleg zum Christbaummarkt | Meldung des Werkzeugs |
| 20.12.2026 nachts | Artlist | 2 114 Credits für 166 Aufnahmen (Akt 2: Pip 104, Erzählerin 33, Kolja 10, Warja 7, Sonja 5, Sohn des Wirts 3, Schiffsjunge 2; Akt 1: Pip 2); Guthaben 6 608 → 4 494 | Vertonung Akt 2 | Bericht des Agenten, Summe der Protokolle |
| 20.12.2026 nachts | ElevenLabs | 7 459 Credits für 164 Aufnahmen (Dirigent 67, Bühnenbauer 34, Iwanow 29, Händlerin 21, kleiner Nussknacker 7, Tochter der Teedame 2, Pianist 2, Mäusekönig 1, Tschaikowski 1); Zähler 12 293 → 19 751 von 38 608, keine Mehrkosten; davon rund 500 für Regieanweisungen | Vertonung Akt 2 | Bericht des Agenten |
| 20.12.2026 nachts | Claude, Agenten (Sonnet) | rund 1,65 Millionen Tokens (Regie 0,16; Artlist 0,59; ElevenLabs 0,90) | Vertonung Akt 2 | Meldung des Werkzeugs |
| 20.12.2026 nachts | eigener Rechner | keine Dienstkosten: Qwen3-TTS und Fish Audio S2 lokal (Proben, 381 Sätze Akt 3 und 4 zum Probehören) | Probehören vor der Erzeugung | Laufprotokoll |
| 21.12.2026 | Claude, Agent (Sonnet) | rund 0,43 Millionen Tokens | Umbau: Aufnahmen über Sprecher und Text | Meldung des Werkzeugs |
| 21.12.2026 | eigener Rechner | keine Dienstkosten: 370 der Qwen3-TTS-Aufnahmen als vorläufige Stimmen für Akt 3 und 4 ins Spiel gelegt | alles hörbar vor der endgültigen Vertonung | Ausgabe von `vertonung -- vorlaeufig` |
| 21.12.2026 | Claude, Agent (Sonnet) | rund 0,91 Millionen Tokens | Mechaniken aus der Werkstatt ins Spiel (Kurbel, Einstimmen, Puzzle, Harfe, Atmen) | Meldung des Werkzeugs |

## Tokens, gemessen aus den Sitzungsprotokollen (Stand 18.12.2026, 9 Uhr)

Quelle: die Protokolle von Claude Code auf dem Rechner des Auftraggebers (`~/.claude/projects/<Projekt>/*.jsonl` und `…/subagents/*.jsonl`); jede Antwort der Schnittstelle trägt dort ihre Zähler. Gezählt mit `tools/tokenzaehler.py <Projektordner>` (liest nur die Zähler, je Antwort einmal). Tage nach koordinierter Weltzeit (UTC): Was in Deutschland nach Mitternacht bis 1 Uhr geschah, zählt zum Vortag. „Koordination“ ist die Hauptsitzung, „Agenten“ sind die beauftragten Sitzungen.

**Vier Zahlen je Zeile:** Eingabe (neu gelesener Text ohne Zwischenspeicher), Ausgabe (geschriebener Text einschließlich des Nachdenkens), Zwischenspeicher geschrieben, Zwischenspeicher gelesen. Der gelesene Zwischenspeicher ist bei Weitem der größte Posten: Bei jedem Schritt liest das Modell den bisherigen Verlauf erneut, und das wird aus dem Zwischenspeicher bedient (und deutlich günstiger gerechnet als neue Eingabe).

| Tag (UTC) | Eingabe | Ausgabe | Zwischenspeicher geschrieben | Zwischenspeicher gelesen | Antworten |
|---|---|---|---|---|---|
| 13.12.2026 (alter Ordner) | 1 442 | 1 326 286 | 4 462 965 | 149 403 256 | 660 |
| 14.12.2026 (alter und neuer Ordner) | 2 182 | 1 858 301 | 7 104 336 | 227 836 620 | 1 008 |
| 15.12.2026 | 8 604 | 5 206 036 | 28 140 997 | 1 560 238 326 | 4 061 |
| 16.12.2026 | 5 272 | 2 897 967 | 28 246 060 | 1 111 769 553 | 2 468 |
| 17.12.2026 | 4 622 | 2 345 008 | 7 882 780 | 578 258 644 | 2 175 |
| 18.12.2026 (bis 9 Uhr) | 1 114 | 617 665 | 2 235 273 | 199 438 138 | 542 |
| **Summe** | **23 236** | **14 251 263** | **78 072 411** | **3 826 944 537** | **10 914** |

Nach Rolle und Modell (nur der heutige Projektordner, ab 14.12.2026):

| Wer | Modell | Eingabe | Ausgabe | Zwischenspeicher geschrieben | Zwischenspeicher gelesen | Antworten |
|---|---|---|---|---|---|---|
| Koordination | claude-fable-5-2 | 3 342 | 1 658 787 | 10 514 016 | 707 307 151 | 1 315 |
| Koordination | claude-sonnet-5-5 | 1 044 | 974 712 | 3 691 523 | 218 785 719 | 405 |
| Agenten | claude-opus-5-5 | 8 180 | 4 919 384 | 36 292 998 | 1 807 203 054 | 3 969 |
| Agenten | claude-sonnet-5-5 | 7 968 | 4 492 093 | 18 300 864 | 758 910 588 | 3 929 |
| Agenten | claude-fable-5-2 | 864 | 634 159 | 2 628 300 | 143 551 601 | 416 |
| Agenten | claude-haiku-5-5 | 36 | 19 045 | 248 670 | 93 462 | 18 |

Dazu aus dem alten Ordner (13. und 14.12.2026, vor dem Umzug des Projekts), nicht nach Modell aufgeschlüsselt: Eingabe 1 802, Ausgabe 1 553 083, Zwischenspeicher geschrieben 6 396 040, gelesen 191 092 962.

Einordnung:
- Die Zahlen sind Zähler der Schnittstelle, keine Rechnung. Die Arbeit lief über das Max-Abonnement (150 Euro je Monat, siehe oben); einen Preis je Token setzt diese Datei deshalb nicht an. Wer es in Listenpreise umrechnen will, braucht die Preise je Modell für die vier Spalten.
- Die früheren Zeilen dieser Datei („rund 1,29 Millionen Tokens in 6 Aufträgen“) stammen aus den Abschlussmeldungen der Agenten und nennen eine andere Größe (die dort gemeldete Gesamtzahl je Auftrag). Für Vergleiche gelten die gemessenen Zahlen dieser Tabelle.
- Sitzungen vor dem 13.12.2026 und Arbeit außerhalb von Claude Code (Gespräche in claude.ai) sind nicht erfasst.
- Nachführen: den Befehl erneut ausführen und die Tabelle ersetzen.

## Ausblick: Vertonung
Gemessen am 17.12.2026: 1 243 verschiedene gesprochene Zeilen, rund 88 000 Zeichen (Pip 24 500, Erzählerin 22 000, Tschaikowski 16 700, alle übrigen zusammen 24 800). Artlist rechnet für die Stimme der Erzählerin 0,2 Credits je Zeichen (Preisabfrage für 17 und für 916 Zeichen). Alle heutigen Texte einmal zu vertonen kostet damit rund 17 600 Credits; mit einem Fünftel Wiederholungen (Aussprache, Betonung) rund 21 000. Das ist mehr als die Hälfte eines Monats im Tarif mit 40 000 Credits. Die Texte von Akt 3 und 4 sind noch Entwürfe und ändern sich.

## Noch nicht erfasst
- **Frühere Sitzungen (13. bis 16.12.2026):** Die Credits je Erzeugung stehen einzeln in `docs/medien.md` (dort 29 Zeilen mit „Credits“), sind aber noch nicht zusammengezählt. Artlist stand am 16.12. bei etwa 26 500 Credits, am 17.12. früh bei 23 366.
- **Tokens** stehen jetzt gemessen im Abschnitt „Tokens, gemessen aus den Sitzungsprotokollen“; nicht erfasst sind Sitzungen vor dem 13.12.2026 und Gespräche außerhalb von Claude Code.
- **Klangwerkstatt:** eigene Arbeit auf dem Rechner mit freien Samples, keine Dienstkosten; der Zeitaufwand ist nicht erfasst.
- **Arbeitszeit des Auftraggebers** (Testen mit den Kindern, Entscheidungen): nicht erfasst.

## Lehre für die Kostenschätzung
Ein großer Teil der Credits geht in Versuche, die verworfen werden (heute bei Artlist grob die Hälfte). Bildteile, die sich berühren oder in eine Kulisse passen müssen (Hand an der Kurbel, Orgel im Schnee), gelingen selten beim ersten Mal. Für eine Schätzung je fertigem Bild ist deshalb mit dem Zwei- bis Dreifachen des Einzelpreises zu rechnen.
