# Kosten: Credits und Tokens

Zweck: Zahlen zum Aufwand dieses Projekts festhalten, damit der Auftraggeber später belegen kann, was ein solches Lernspiel kostet (zum Beispiel für eine Bitte um Spenden). Hier steht nur, was gemessen oder vom Dienst gemeldet wurde. Was geschätzt ist oder fehlt, ist so gekennzeichnet. Geldbeträge stehen nur dort, wo der Preis belegt ist.

Pflege: Die Integration trägt nach jeder Sitzung, in der Bilder, Klänge oder Bildfolgen erzeugt oder Agenten eingesetzt wurden, eine Zeile je Dienst ein (Tabelle „Verlauf“). Einzelne Erzeugungen mit ihren Kennungen stehen weiter in `docs/medien.md`; hier steht die Summe.

## Dienste und Tarife
| Dienst | Wofür | Tarif (Stand 17.12.2026) | Preis |
|---|---|---|---|
| Artlist | Bilder (Kulissen, Figuren, Plakat, Standbilder) | „AI Suite 40K“, 40 000 Credits je Monat, Erneuerung am 23. des Monats | nicht belegt (beim Auftraggeber erfragen) |
| SpriteCook | Bildfolgen (Bewegung von Figuren und Bildteilen) | Starter, 1 000 Credits je Monat; davor kostenloser Tarif mit 40 Credits | 12 US-Dollar je Monat ohne Mehrwertsteuer (Preisseite vom 17.12.2026); Aufladung im Abo 5 US-Dollar je 500 Credits |
| Claude (Claude Code) | Koordination, Programmierung, Texte, Prüfung | Abonnement des Auftraggebers mit Nutzungslimit | nicht belegt |
| Stimmen (Vertonung) | gesprochene Texte | siehe `STATUS.md`, Abschnitt „Text ändern“ | noch nicht erfasst |

Richtwerte je Erzeugung: Artlist, Modell „Nano Banana 2“, Bild-zu-Bild: 90 Credits (1K) oder 130 Credits (16:9, 2K). SpriteCook: Bildfolge mit 8 Bildern 20 Credits (26 mit dem genaueren Modell), Standbild 12 Credits.

## Verlauf
| Datum | Dienst | Verbrauch | Wofür | Beleg |
|---|---|---|---|---|
| 17.12.2026 | Artlist | 4 490 Credits (Guthaben 23 366 → rund 18 880; darin 810 für die acht Bühnenfelder des Finales, neun Erzeugungen zu 90; darin 1 170 für die Innenräume nach dem Mariinski-Theater, die Loge in vier Versuchen und das Lager des Mäusekönigs; bei 21 246 vom Dienst abgefragt, danach 3 Bilder zu je 130 gezählt, darunter 2 in einem Auftrag) | Nussknacker-Plakat (4 Entwürfe, 520), frontale Standbilder Junge, Mädchen, Pip (450, davon 270 für Versuche, die nicht frontal wurden oder verworfen sind), Drehorgelspieler und Orgel (1 540: 11 Bilder bis zur endgültigen Anordnung in der Szene, davon 3 übernommen: er steht, er dreht die Kurbel, er dreht sich zu uns) | Guthaben vom Dienst abgefragt vor und nach der Sitzung |
| 17.12.2026 | SpriteCook | 40 Credits (kostenloser Tarif) und 994 von 1 000 Credits (Starter), Rest 6 | Proben (Mädchen läuft, Plakat), Pip mit Notenfetzen, lose Plakatecke (2 Versuche), Ruhebewegung für 31 Figuren (692, davon 60 für verworfene Versuche), Laufen Junge und Pip (164) | Guthaben vom Dienst gemeldet |
| 17.12.2026 | Claude, Agenten (Modell Sonnet) | rund 1,29 Millionen Tokens in 6 Aufträgen: kern 314 444, medien 347 570, ansicht Notenspiel 253 816, Drehbuch-Werkzeug 207 354, ansicht Plakat 127 560, Recherche 36 136 | Plakat-Texte und Akt 3 bis zum Ende, Bildfolgen der Figuren, Notenspiel in zwei Fassungen, Drehbuch-Werkzeug, Plakat-Bausteine, Tarife von SpriteCook | Meldung des Werkzeugs je Auftrag |
| 17.12.2026 | Claude, Agenten (Sonnet), Nachmittag | rund 0,88 Millionen Tokens in 3 Aufträgen: kern (Markt, Akt 4) 469 829, ansicht (Akt 3, Plakat; läuft weiter) 299 063, Drehbuch-Werkzeug Akt 4 110 253 | Akt 4 in Regeln und Texten, Akt 3 in der Darstellung mit Durchspiel-Test, Plakatstrecke im Spiel | Meldung des Werkzeugs je Auftrag |
| 17.12.2026 | Claude, Hauptsitzung (Koordination) | nicht gemessen | Zusammenführen, Veröffentlichung 0.19.1-alpha, Umbau der Arbeitsregeln, Bildarbeit, Gespräch | aus der Sitzung heraus nicht ablesbar; der Auftraggeber sieht den Verbrauch in seiner Nutzungsübersicht |

## Ausblick: Vertonung
Gemessen am 17.12.2026: 1 243 verschiedene gesprochene Zeilen, rund 88 000 Zeichen (Pip 24 500, Erzählerin 22 000, Tschaikowski 16 700, alle übrigen zusammen 24 800). Artlist rechnet für die Stimme der Erzählerin 0,2 Credits je Zeichen (Preisabfrage für 17 und für 916 Zeichen). Alle heutigen Texte einmal zu vertonen kostet damit rund 17 600 Credits; mit einem Fünftel Wiederholungen (Aussprache, Betonung) rund 21 000. Das ist mehr als die Hälfte eines Monats im Tarif mit 40 000 Credits. Die Texte von Akt 3 und 4 sind noch Entwürfe und ändern sich.

## Noch nicht erfasst
- **Frühere Sitzungen (13. bis 16.12.2026):** Die Credits je Erzeugung stehen einzeln in `docs/medien.md` (dort 29 Zeilen mit „Credits“), sind aber noch nicht zusammengezählt. Artlist stand am 16.12. bei etwa 26 500 Credits, am 17.12. früh bei 23 366.
- **Tokens früherer Sitzungen** und der Hauptsitzungen: nicht aufgezeichnet.
- **Klangwerkstatt:** eigene Arbeit auf dem Rechner mit freien Samples, keine Dienstkosten; der Zeitaufwand ist nicht erfasst.
- **Arbeitszeit des Auftraggebers** (Testen mit den Kindern, Entscheidungen): nicht erfasst.

## Lehre für die Kostenschätzung
Ein großer Teil der Credits geht in Versuche, die verworfen werden (heute bei Artlist grob die Hälfte). Bildteile, die sich berühren oder in eine Kulisse passen müssen (Hand an der Kurbel, Orgel im Schnee), gelingen selten beim ersten Mal. Für eine Schätzung je fertigem Bild ist deshalb mit dem Zwei- bis Dreifachen des Einzelpreises zu rechnen.
