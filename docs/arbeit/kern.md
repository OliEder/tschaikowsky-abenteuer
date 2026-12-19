# Strang kern

**Wo der Inhalt liegt (seit Modularisierung Schritt 3, 17.12.2026):** Der Inhalt, der früher in `raeume.js` stand, liegt in `raeume/<raum>.js` (24 Räume, je eine Datei, Text und Reihenfolge unverändert), dazu `raeume/_anfang.js`, `gegenstaende.js`, `saetze.js`, `katalog.js`, `karte.js`, `akte.js`; Ladereihenfolge in `skripte.json`. `raeume.js` im Wurzelordner ist nur noch der Einstieg für Node (die Tests laden damit weiter). Wo dieses Dokument `raeume.js` nennt, sind die Dateien unter `raeume/` gemeint.

**K44 Teedame aus England (2026-12-19; Entscheidung 19.12.2026 „Die Teedame kommt aus England“, Texte als Vorschlag zur Abnahme, Raum bleibt `fertig:false`, alles ungesprochen).** `raeume/teestube.js`: Im Gespräch über den Tee sagt sie „Darum heißt er hier in Russland auch Karawanentee“ und „Ich komme aus England, wo der Tee mit Schiffen übers Meer kommt. Den Karawanentee habe ich erst hier lieben gelernt.“; die Nachfrage „Vermissen Sie England manchmal?“ führt zu `heimweh` (die Dose mit dem Tee von zu Hause, schwarz, kräftig, ein Schuss Milch; kein Earl Grey, kein englisches Wort, kein Name). Der Verweissatz ist gestrichen: „Woher kommt der Tee?“ hat `nicht:['gelernt:tee_herkunft']`, die Nachfrage `braucht` es und verschwindet, sobald `heimweh` gehört ist; damit welt.js die beantwortete Nachfrage nicht „der Form halber“ stehen lässt, gibt es als Antwort auf ihre Frage im Gruß „Gern, eine Tasse bitte!“ (`immer:true`, Knoten `tasse`, zwei Sätze, keine Gabe). Wissensfund `tee_herkunft` in `raeume/katalog.js` ersetzt (Russland über Land, England übers Meer, kein zweiter Fund). Rätsel, Hinweise, Flaggen und die Tochter (Y) unberührt; die Tochter widerspricht der Herkunft nicht. Tests: `tests/raeume-akt3.test.js`, sechs neue am Ende („Teedame aus England …“). Belege und Ablauf im Wortlaut: `fakten/teedame.md`, `fakten/teedame-gespraech.md` im Arbeitsverzeichnis der Sitzung. Offen für den Auftraggeber: Name der Teedame (Vorschläge Mrs. Whitmore, Mrs. Ashworth), Earl Grey ja oder nein; Verweissätze stehen noch bei Kaffeehauswirt (`kaffeehaus.js`), Hafenarbeiter (`hafen.js`, zweimal) und Instrumentenbauer (`instrumentenbauer.js`), Entscheidung 18.12.2026 verlangt sie weg.

**K43 Katalog: echte Taktarten, zwei lange Fassungen je Stück (2026-12-18; Entscheidungen „Takte und Zählweisen müssen stimmen“, „Vereinfachte Stücke“, „Fassungen der Stücke im Spiel“).** Jede Melodie in `KATALOG.melodien` hat `takt` (die der Partitur: Marsch 4/4, Walzer 3/4, Zuckerfee 2/4, Ouvertüre 2/4, Trepak 2/4, Chinesischer Tanz 4/4, Arabischer Tanz 3/8, Spanischer Tanz 3/4, Schneeflockenwalzer 3/4, Rohrflöten 2/4), `noten` (vereinfacht, lang: nur Achtel und länger, nur Töne der Partitur an ihrer Stelle im Takt, ganze Takte, Pausen als Ton `r`, Haltebogen `b`, Staccato `s`), `profi.noten` (das Original derselben Takte: Sechzehntel, Triolen, punktierte Werte) samt `profi.hinweise`, `takte:[von,bis]` (Takte der Partitur und der Aufnahmen, 8 bis 16), `anfang` (2 bis 4 Takte für kleine Ansichten), `tonart` (Vorzeichen der Partitur, zusätzlich zur Datenform) und, wo ein Ton höchstens eine Oktave außerhalb des Umfangs eines Melodieinstruments liegt (Walzer, Chinesischer Tanz, Rohrflöten), `ausserUmfang:true`. Erzeugt von `docs/medien-quellen/notenschrift/aus_musicxml.py --katalog` aus den MusicXML-Abschriften der Klangwerkstatt (Block `NOTEN_KATALOG` zwischen `/* noten:anfang` und `/* noten:ende */` in `raeume/katalog.js`; `--katalog --zeigen <stück>` zeigt ein Stück, `--katalog --pruefen` prüft, ob die Datei zum Skript passt, auch als Test, wenn die Quelle da ist). Die Regel des Vereinfachens ist ein Port von `Fassungen.vereinfache()` (`werkstatt/fassungen/rein.js`) nach Python, geprüft von `tests/raeume.test.js` (jeder Ton der vereinfachten Fassung steht in `profi.noten` an derselben Stelle mit derselben Tonhöhe). Regel je Stück: Marsch `zaehlzeit`, alle anderen `achtelraster`. Länge und Beginn je Stück: der erste Takt mit Melodie bis höchstens 16 Takte, höchstens das, was alle Aufnahmen des Stücks abdecken (Tabelle mit Noten und Entscheidungen: `fakten/katalog-neu.md` der Sitzung). Offene Stellen der Abschrift, so gelöst: Marsch (Takte 1–4 und 9–12 Klarinette 1, Takte 5–8 und 13–16 Violinen einstimmig; das Sechzehntel e der Violinen am Ende von Takt 4 und 12 steht im Original), Walzer (38–44 Horn 1, 45–53 Klarinette 1), Zuckerfee Takt 7 (cis cis cis | c c c nach dem Abgleich mit der Suite; die ältere Melodiedatei hatte ein d), Chinesischer Tanz (Läufe fehlen, der letzte Ton b eine Oktave unter dem Thema), Arabischer Tanz (ein Lauf in Takt 19 und 27 fehlt), Schneeflocken Takt 8 (b′ auf 4,75 Achtel abgerundet, die Quintolen-Reste fehlen), Spanischer Tanz Takt 20 (zweite Stimme verdoppelt nur). Umgestellt: `pruefung.js` (Töne a3 bis e6, Pausen, Zeichen, Dauern der beiden Fassungen, ganze Takte, keine Note über dem Taktstrich, gleiche Länge, `takte`, `anfang`, `tonart`, `ausserUmfang`, Umfangsprüfung auch für `profi`), `raeume/gegenstaende.js` (Takte der Stücke je Blatt: 7+9, 4+8+4, 5+6+5, 5+6+5, 5+5+4, 5+6+5, 8+8, 6+6; Sätze mit der Taktangabe: Rohrflöten, Chinesischer Tanz, Arabischer Tanz, Trepak, Zuckerfee), Tests. **Ansicht muss lesen:** `anfang` (Notizbuch `ansicht/notizbuch.js` `bild`, Tasche `ansicht/tasche.js` `notenbildVon`, „Welches Stück passt?“ `ansicht/raetsel/stueck.js`, Notenpult `ansicht/notenpult.js`, Gespräch `ansicht/gespraech.js` `notenzeile`, Vorspiel `ansicht/raetsel/auswahl.js` `vorspielen`), `profi.noten` (Profi-Stufe des Notenspiels `ansicht/notenspiel/rein.js`, `kern.js`), `takte` (Zeit je Note aus den Taktzeiten in `zeiten.json` statt `melodie[i]`). Ohne das: Notizbuch und Tasche zeigen 12 bis 16 Takte in einer Zeile, die Vorspiele spielen die ganze lange Fassung (bei den früher verdoppelten Stücken doppelt so schnell), und das Notenspiel kennt keine Pausen (`tonStufe('r')` wirft). `tools/drehbuch.js` Zeile 838 muss die neuen Felder (`tonart`, `takte`, `anfang`, `profi`, `ausserUmfang`) kennen (Wunsch an die Integration; sonst warnt `pruefe:drehbuch:streng`, und `tests/drehbuch.test.js` ist rot).

**Browser-Tests nach K41/K42 (2026-12-18, `npm run test:e2e:kurz` und `test:e2e:durchspiel`, nichts geändert):** kurz 499 grün, 2 rot: `tests/e2e/tastatur.spec.js:151` (Geschenk des Drehorgelspielers: Der Knoten `geschenk` endet nicht mehr mit der ersten Antwort, sondern geht in `vorstellung` weiter; der Test klickt einmal und erwartet das Ende; allein gelaufen: rot), `tests/e2e/figuren.spec.js:305` (Hören-Orte: „Ort fehlt: markt.spieluhr“; allein gelaufen: grün, unter Last unzuverlässig). Durchspiel 9 grün, 3 rot: `tests/e2e/durchspiel-akt2.spec.js:25` ruft `PRUEFUNG.loesbar(... ZIEL_AKT1 ..., {max: 50000})`; der Lauf über ganz Akt 1 hat durch `gelernt:tipp_gehilfe` in den Bedingungen von Grischas Gespräch 56286 statt 28144 Zustände (die Flagge verdoppelt ihn; `geklaert:jahr1892` kostet nichts). Abhilfe in der Ansicht: `max` auf mindestens 60000 (besser 100000) setzen. Oder die Flagge aus Grischas Gespräch nehmen (dann entfällt die Nachfrage zum Tipp, Zustände wie vorher): Entscheidung des Auftraggebers. `npm test` dauert 175 bis 185 s (vorher, vor Grischa, 88 s).

**K42 Sachangaben berichtigt, Takte (2026-12-18; Entscheidungen: „Takte sollten stimmen“, „Gespieltes = Geschriebenes = Gehörtes, oder klar als Hintergrund getrennt“; „Funde berichtigen, eher vorsichtig“).** Geändert (mit geöffneten Quellen): (1) Pips Satz vor dem Zaren-Bild: „Das ist der Zar! Er herrscht über ganz Russland.“ statt „Bis 1917 regierte …“ (Zeitbruch; Alexander III. regierte 1881–1894: https://en.wikipedia.org/wiki/Alexander_III_of_Russia; der Notizbuchtext `zar` bleibt). (2) Foyer: „Sankt Petersburg, im Dezember.“ statt „kurz vor Weihnachten“ (Uraufführung 18.12.1892 = 6.12. alten Stils: https://en.wikipedia.org/wiki/The_Nutcracker; Kalender 12 Tage: https://en.wikipedia.org/wiki/Old_Style_and_New_Style_dates); **ohne „1892“, weil die Zahl die Lösung des Zahlenschlosses ist** (Test), Abweichung von der Entscheidung vom 18.12.2026. (3) Marsch: überall „eins, zwei, drei, vier“ (8 Sätze: `arbeitszimmer.js` 7, `katalog.js` `blatt2`), Partitur 4/4 (Klangwerkstatt `marsch.musicxml`, `stuecke/marsch.json`); kein Rätsel hängt an der Zählweise. **Nicht geändert, offen:** Celesta „niemand hat sie vor mir benutzt“ (Chausson 1888: https://en.wikipedia.org/wiki/Celesta; Tschaikowski 1891: https://en.tchaikovsky-research.net/pages/Letter_4459, https://en.tchaikovsky-research.net/pages/The_Voyevoda_(symphonic_ballad), https://en.tchaikovsky-research.net/pages/Letter_4863), das Geheimnis der Celesta (Handlung), „Herr Tschaikowski“, Lebkuchen/Zimt, „ausgedacht“ (Tafelrätsel), Kronleuchter (https://vaganov.elpub.ru/jour/article/download/1414/954: 1884 elektrische Lampen auf der alten Gaslampenkrone), Plakat, Hafen. Begründungen und Quellen: `fakten/berichtigungen.md` der Sitzung. Hafen-Bewertung: `fakten/hafen-oder-bahnhof.md` (Empfehlung: Hafen behalten, ein Satz „mit dem letzten Schiff vor dem Eis“; Bahn 1861/62 bis Eydtkuhnen: https://ru.wikipedia.org/wiki/Санкт-Петербурго-Варшавская_железная_дорога; Celesta kam über Jurgenson in Moskau). **Wunsch an die Integration:** `tools/drehbuch.js` Zeile 48, Abschnittstitel „Das Foyer, kurz vor Weihnachten“.

## Takte
Stand (18.12.2026): umgesetzt in K43 (siehe dort). Der frühere Plan (Bestandsaufnahme, sechs Stücke mit verdoppelten Notenwerten) ist erledigt; die Stücke stehen mit echter Taktart und echten Notenwerten im Katalog.

**K41 Grischa, dritte Runde (2026-12-18): keine Frage bleibt stehen, deren Antwort das Kind kennt.** `gehilfe` hat keinen `verweis` mehr; Grischa sagt nie, dass das Kind etwas schon weiß (Test über alle Zeilen, dazu ein Test über alle erreichbaren Gesprächszustände: keine Wahl führt zu schon Gehörtem). Die Theaterfrage hängt an `gelernt:tipp_gehilfe` und `geklaert:jahr1892` (Schloss im Büro, Rätsel `buero.schublade`) und steht nur in `eilig` (nach „Ich bin gerannt“), in `vorstellung` und im Gruß `wieder2` („Ich suche jemanden vom Theater“). Hat das Kind den Tipp gehört und das Schloss ist noch zu, gibt es eine Nachfrage in eigenen Worten (`tipp2`) und gleich danach eine weitere (`tipp3`), beide neu formuliert und nie deutlicher als Pips Stufe 2 am Schloss. Die Papierfrage hat die Nachfrage „Ich finde den Stand nicht“ (`blatt2`) direkt nach der Auskunft. `blatt2` und `tipp3` stehen als nie gewählte `start`-Einträge, damit welt.js die Frage davor nach der Auskunft als erledigt zählt. `wieder1` und `wieder2` gibt es in drei Fassungen `_a` (Tipp fehlt), `_b` (Tipp gehört, Schloss zu), `_c` (Schloss offen), gewählt über `start`; ab Akt 2 ist das Schloss in jedem erreichbaren Zustand offen (Test über den Hauptlauf), darum fehlen die Tipp-Wahlen in `wieder3` bis `wieder5`. Die Regeltests in `raeume.test.js` (Wissen mit Verweis, keine Antwort mit `nicht gelernt:`) lassen jetzt Ausnahmen zu, wenn jede Wahl zu dem Wissensknoten `nicht gelernt:<wissen>` trägt (dann kann der Knoten nie ein zweites Mal kommen). **Suchlauf:** vorher 9686, jetzt 19370 Zustände im Hauptlauf (Ende Akt 2); der Lauf über ganz Akt 1 (`ZIEL_AKT1` ohne `halt`) von 28144 auf rund 56000, darum `max:300000` in `lauf` (`raeume-hilfen.js`) und in den Läufen `ZIEL_AKT1` von `raeume-akt1/2`. Eine eigene Flagge „erste Nachfrage gestellt“ (so wäre die weitere Nachfrage bei einem späteren Besuch möglich) kostete 29054 Zustände im Hauptlauf, rund 140000 im Lauf über Akt 1 (`npm test` 400 statt 150 Sekunden) und braucht einen Eintrag in `tools/drehbuch.js` (Merkzeichen); nicht gebaut. Entscheidung des Auftraggebers: lieber mehr Zustände als eine Frage, deren Antwort das Kind kennt. Liste der gleichen Mängel bei anderen Figuren: `fakten/wiederholungen.md` im Arbeitsverzeichnis der Sitzung.

**K40 Grischa, Folgeauftrag (2026-12-18; Entscheidung „Anrede Erwachsener“: das Kind siezt Grischa mit Vornamen, er duzt das Kind, kein Du-Angebot):** Die Antworten des Kindes bei späteren Besuchen greifen seinen Begrüßungssatz auf (`wieder1` bis `wieder5`, je zwei Antworten, die ins Thema führen, dazu „Ich muss gleich weiter“ als `immer:true`; die Knoten `hub`, `erlebt`, `sonst` entfallen). Die Theaterfrage steht in `eilig` (nach „Ich bin gerannt“, mit der Papierfrage dahinter) und als Wahl bei `wieder2` bis `wieder4`. Beim Kurbeln trennt `drehen` (Aufforderung, Taktknopf) von `lob`. Fünfte Begrüßung nach der Aufführung (`akt4_ende`). Keine Flagge im Gespräch: Mit einer Flagge „Theaterfrage gestellt“ hat der Suchlauf 19370 statt 9686 Zustände und einzelne Läufe (ZIEL_AKT1 ohne `halt`) brechen bei 50000 ab; ohne sie ist die Zahl unverändert 9686. Randfall: Wer die Theaterfrage früher gestellt hat und das Blatt vom Markt gefunden hat, bevor er `eilig` zum ersten Mal sieht, bekommt dort die Theaterfrage noch einmal zu sehen (welt.js lässt „der Form halber“ eine Frage stehen, wenn keine andere übrig ist).

**K39 Grischa, Wissensfund, Durchsicht (2026-12-18, nach `integration/prototyp` c54ca9f; Entscheidungen 18.12.2026 „Gespräche: Reihenfolge und Verfügbarkeit“ und „Der Drehorgelspieler heißt Grischa“):** Der Drehorgelspieler (`raeume/markt.js`, Ort `spieler`) ist neu geordnet. Stufen: (1) erster Kontakt ist seine Bitte ums Kurbeln (`bitte`, mit `kennt:marsch` `bitte_orgel`, „Später vielleicht“ bleibt, die Bitte kommt wieder); (2) `drehen` (Taktknopf, „eins, zwei, drei, vier“, der Marsch steht im 4/4-Takt), Dank, Flöte, `vorstellung` (er heißt Grischa, viele Jahre auf dem Markt, Leute vom Theater kaufen Mandeln), auf Wunsch `scharmanka` und `walze`; (3) spätere Besuche: Gruß je nach Stand (`wieder1` bis `wieder4` nach `akt1_ende`, `akt2_ende`, `akt3_ende`), das Kind grüßt „Guten Tag, Grischa!“, dann `hub` (Theater, „Wie geht es Ihnen, Grischa?“ immer, Erlebnisse) und `erlebt` (Tschaikowski bis `akt2_ende`, die neue Walze von `auftrag3` bis `akt3_ende`, die Aufführung von `auftrag4` bis `akt4_ende`). Die Frage nach dem Blatt steht erst im Knoten `gehilfe` (nach der Theaterfrage) und gilt nur bis `zehn_uhr`. Erledigtes verschwindet über die vorhandene Regel „gehörter Knoten“ (welt.js `offeneAntworten`), ohne neue Flaggen: Jede neue Flagge in einer Bedingung hätte den Suchlauf vergrößert (mit einer Flagge für die Theaterfrage 15666 statt 9686 Zuständen; `raeume.test.js` hält 9686 fest). **Orgel und Mann:** Namen erfährt das Kind nur an Hören-Orten (Test in `raeume-akt1.test.js`), darum setzt das Kurbeln für Grischa kein `kennt:marsch`; der Ort `drehorgel` bleibt der einzige Weg zum Namen und zu `hat_gehoert`, er ist immer da (bis `auftrag3`). Kinder, die zuerst den Mann antippen, bekommen die Flöte und hören den Marsch über den Taktknopf, den Namen später an der Orgel. **Wissensfund:** `striezelmarkt` (Dresden 1434) ersetzt durch `iolanta` (Doppelabend mit Tschaikowskis Oper „Iolanta“); die id wechselt, alte Stände mit `nuss:markt` und `gelernt:striezelmarkt` sehen den kleinen Nussknacker am Markt noch einmal und bekommen das neue Wissen (kein Schaden). Die Durchsicht aller Sachangaben liegt als Liste beim Auftraggeber (`fakten/durchsicht.md` im Arbeitsverzeichnis der Sitzung); Trepak-`takt:'2/2'` geprüft und bewusst so (Test in `raeume-akt3.test.js`). Aufnahmen: Keine der alten Sätze des Drehorgelspielers hat eine Aufnahme (alle Marktsätze sind ungesprochen); es verwaist nichts.

Stand (2026-12-17, `npm test` 1431 Tests, alle grün; `pruefe:paket` und `pruefe:drehbuch:streng` sauber; `strang/kern` ist mit `integration/prototyp` a28998f zusammengeführt): K1 bis K36 erledigt. **K37 (Welle 17):** Zuschauerraum und Orchestergraben (neu gezeichnet, gleicher Bildaufbau) geprüft, kein Ort verschoben. Kulissenlager zeigt mit `celesta_kaputt` `kulissenlager-koenig.jpg` (König am Thron 150/92, Spiegel mit den Rätseln 157/46, Ausgang jetzt die Leiter 43/52, Eingang 80/93, `wand` verkleinert und nach 21/48). **Neuer Raum `loge`** (Akt 4, `loge.jpg`): Zugang über den Ausgang `zuschauerraum.zur_loge` (sichtbar mit `loge_frei`), Auftritt `tsch_loge` (Tschaikowski, ohne Figur), `prog1` bis `prog8` als Hören-Orte auf der Bühne im Bild (in Leserichtung 3+2+3, Reihenfolge des Balletts), `kronleuchter_loge`; Maße geschätzt. Suchlauf Akt 4: 1300 Zustände, keine Sackgasse, jeder Ort erreicht. Akt 1 und 2 freigegeben, Akt 3 und 4 nicht. Entwurf Akt 4: `docs/superpowers/specs/2026-12-16-akt4-ablauf.md`.

**K38 Lagen und Programmzettel (2026-12-17, nach `integration/prototyp` 4b8eb83):** Umrechnung wie K19d (Bildpixel des Raumbilds 1280x714: x = (Pixel - 640)/7,14 + 80, y = Pixel/7,14; auf dem 1440x900-Foto liegt ein Einheitsmaß bei etwa 8,48 Pixeln, Ursprung links oben unter der Leiste). (1) `kulissenlager`: Der König stand mit Fußpunkt 150/92 und Höhe 45,7 (Maßstab 1,2 mal 1,27) ganz rechts und verdeckte Thron und Spiegel, die Rätsel `k1` bis `k9` (157/46) lagen hinter ihm. Jetzt König 107/88 (links neben dem Thron aus Büchern, vor dem Tischende, Höhe etwa 44; eine eigene `hoehe` ist für Figuren verboten, darum kleinerer Fußpunkt-y statt `hoehe`), Rätsel 153/62 auf dem sichtbaren Spiegelglas (Bildpixel etwa 1170/443; Spiegel im Bild von x 146 bis 160, Anker 58 Pixel vom Rand), Laufweg `[[14,93],[80,93],[146,93]]` jetzt `[[14,93],[80,93],[84,93]]` (das Kind steht links vom König), Eingang `tuer` 80/93 unverändert. Der Spiegel liegt nicht zu weit am Rand, darum bleiben die Rätsel am Spiegel. (2) `zuschauerraum`: Eintritt vorher 58/95 (Sitzreihe, Pip auf der Lehne), Läufer bei y 95 etwa x 62 bis 102 (Mitte x 80). Jetzt Eingänge `tuer`, `graben`, `buehne`, `zur_loge` alle 96/95 (Kind 96, Pip steht 25 links, also auf dem Läufer; vorher 58, 62, 56, 118), Laufbahn `[[56,95],[80,95],[104,95],[130,95]]` jetzt `[[80,95],[88,95],[96,95]]` (`tiefe.gang` unverändert bei x 80). Dafür wanderte der Anker von `graben` von 80/73 nach 57/73 (Fläche 54/70 bis 106/77 unverändert), weil Kind und Pip ihn sonst verdeckt hätten (Test K19c). `zuschauerraum-probe.jpg` hat denselben Aufbau. Nur Lagen, keine Regeln. (3) `ballettsaal.warja_ueben`: Anker vorher 44/34 unter dem Kasten von `kolja_bank` (48/78, Höhe etwa 46, Kasten x 34 bis 62, y 32 bis 78; 0.19.1 hatte die Kinder schon von der Bank weggerückt, das bleibt), jetzt 68/28 über Warjas Kopf (72/92, Kopf etwa y 39) und rechts von Koljas Kasten; Bildpixel 554/200. (4) Programmzettel: Die acht Zeichen `loge.prog1` bis `prog8` setzen jetzt `prog_gehoert:<melodie>` statt `hat_gehoert` (`flagge`, nur beim wirklichen Anhören in der Loge, nicht in der Pause vor `finale`; `hat_gehoert` ist ab Akt 1 ohnehin gesetzt). Ein Satz, der bei allen acht anders endet, wurde gebaut und wieder verworfen: Als Start-Bedingung blähen acht Merkzeichen den Suchlauf auf (24760 statt 1300 Zustände), darum steht nur das Merkzeichen, und der Test sichert, dass das Ende der Aufführung (`zettel` und `applaus`) an keinem Merkzeichen hängt. (5) Faktenprüfung Akt 4 unten. Suchlauf Akt 2 (Hauptlauf) 9686 Zustände, Akt 3 2070, Akt 4 1300, alle lösbar.

**K36 Finale in Ballett-Reihenfolge (2026-12-17):** `loge.prog1` bis `prog8` jetzt Ouvertüre, Marsch, Arabisch, Chinesisch, Trepak, Rohrflöten, Blumenwalzer, Zuckerfee (Quelle: en.wikipedia.org/wiki/The_Nutcracker_Suite); Zeichen-Lage 3+2+3 unverändert. Unbelegt entfernt: „mein Geheimnis seit Paris“ (probebuehne, `celesta`-Knoten); Ränge-Zahl und Tagesdaten von Schwanensee/Dornröschen kommen nirgends vor. Recherche-Wunsch erledigt.

`npm test` (Stand K29): alle Tests grün, kein `todo`, Laufzeit etwa 19 Sekunden (die Raum-Tests laufen in drei Dateien parallel). Die Bildkarten liegen seit K25 im Projekt, die Klänge der Klangwerkstatt seit K22a. Suchlauf mit Ziel Akt 2 (vier Blätter): 8438 Zustände (K28: 10430; seit K29 sind Laden und Werkstatt bis zum Auftrag gesperrt).

## Erledigt
- **K5** Reaktionen mit Zustand (`reaktionen` als Objekte, `sonst`, `wissen`, `verweis`, `wenn`/`nicht`, `gelernt:`/`geklaert:`, `gelesen()`, Rätsel mit `klaert`).
- **K6** Gespräche (`gespraech` mit `start`, `knoten`, Antworten mit `braucht`, `nicht`, `setzt`, `gibt`, `weiter`/`ende`; `WELT.knoten`, `WELT.waehle`; Suchlauf durch Gespräche).
- **K7** Karte: Stationen, Wege, kürzester Weg (`karteWeg`), `reise`, `stationVon`, Ausgang `ziel:'karte'`.
- **K8** Suchlauf zählt nur Flaggen, die in einer Bedingung stehen (`wirksameFlaggen`), und nur das `erledigt` von Orten mit `gibt` oder `mit`.
- **K9** Hören-Orte (`gehoert:`, `kennt:`), Katalog (Melodien, Wissen, Fragen), `notizbuch`, `zaehle`.
- **K10** Pips Irrweg (`irre`) mit Geständnis beim nächsten Antippen.
- **K11** Rätselart `passt` mit Datenprüfung (nur gehörte und benannte Stücke, ein ähnliches dabei).
- **K12 bis K12d** Inhalt des Akt-1-Ausschnitts (Markt, Theater, Büro, Arbeitszimmer, Buchladen, Außenansichten), Noten der drei Melodien nach Tonhöhenanalyse und Partitur, Nachbesserungen nach zwei Prüfungen.
- **K14** Foyer als Verteiler, Ortsart `versteck` (sieben kleine Nussknacker mit Instrumenten, Zusatzwissen, Tipps), `nussknacker`, `KATALOG.instrumente`; K14b Nachbesserung.
- **K16a** Start im Foyer mit Anfangsszene (`eintritt`), Sichtbarkeit (`zeige`, `sichtbar`), Figuren im Raum (`figur`, `hoehe`), Leerklicks (`LEER`, `WELT.leer`), Stadtplan als Gabe (`hat_karte`).
- **K16b** Texte von Akt 1 in der Reihenfolge des Wissens (Test „Reihenfolge des Wissens“), Drehorgelspieler als Gesprächspartner (Sprecher D), Buchhändler (Sprecher B).
- **K16c** Hilfe kostet Aufwand: `zaehler.fortschritt` und `bekannt`, `hinweis(z,R,K,zufall,warte)` steigert nur nach neuer Handlung, sonst ein Satz aus `PIP_WARTE`; Pips dritte Stufen verweisen auf andere Orte und Menschen.
- **K16d** Hilfe blockiert nicht: Kombinationen mit `ohneAufwand:true` (die Hälften) und `WELT.neuesMoeglich(z,R)` (ist nichts Neues mehr möglich, steigert Pip trotzdem). `WELT.migriere(z)` für alte Stände. Merkflaggen `nicht:['gelernt:…']` an Gesprächsantworten durch `verweis` am Knoten ersetzt (ein Knoten-`verweis` braucht kein Rätsel mit `klaert`). Reihenfolge des Wissens prüft jetzt `Pip`, `Drehorgelspieler` (nur im Markt), die Anfangsszene Knoten für Knoten und `PIP_WARTE`.
- **K18** Anfang auf dem Markt, Zehn-Uhr-Tor und Anlaufstelle Tschaikowski (Entwurf 2026-12-15, Anfangsszene Punkt 2 und Abschnitt „Anlaufstelle“):
  Kombinationen dürfen eine `flagge` setzen (`kombinieren`, `pruefeKombi`, `pruefeVerweise`); die Hälften setzen `blatt_ganz`. Die Bürotür im Foyer braucht `zehn_uhr`,
  die der Fund am Marktstand setzt (Turmuhr). Das Klavier braucht `tsch_blatt1`, das Tschaikowski im Arbeitszimmer setzt, nachdem das Kind ihm das ganze Blatt gezeigt hat
  (Antwort „Ich habe etwas gefunden!“ in `hallo` und `wieder`, sichtbar mit `blatt_ganz` bis `tsch_blatt1`, Knoten `gefunden`). Anfangsszene: zuletzt auf dem Weihnachtsmarkt,
  Regel der Anlaufstelle im Knoten `karte`, Knoten `anfangen` entfällt (kürzester Weg weiter 7 Klicks). Die Frage nach dem Auftrag folgt jetzt auf Lebenslauf und Werke
  (höchstens vier Antworten je Knoten). `migriere`: alte Stände bekommen `zehn_uhr`, `gelernt:anfang`, bei ganzem Blatt oder gespieltem Klavier `blatt_ganz` und `tsch_blatt1`.
- **K19** Stadtplan und Figurengröße nach dem Spieltest (Entwurf 2026-12-15, Abschnitt „Karte öffnen“):
  K19a Ortsfeld `flaeche` (ein bis vier Rechtecke, Ankerpunkt darin; Ankerpunkte gehen vor Flächen; Flächen überdecken sich nicht und liegen nicht ganz unter
  fremden Tippkreisen, Radius 9). Die drei Ausgänge zur Stadt haben Flächen über Straße und Weg. K19b `WELT.karteHier`, `WELT.karteDrinnen`, Vorrat `KARTE_DRINNEN`
  (geprüft über `extra.drinnen`, `texteDrinnen`). K19c Raumfeld `massstab` (0.6 bis 2.2), gemessene Werte je Raum, Eingänge in Büro und Arbeitszimmer verschoben.
  K19d alle x-Werte von `raeume.js` (Orte, Flächen, Wege, Eingänge, Karte) auf den gezeigten Bildausschnitt umgerechnet, x = (Pixel − 640)/7,14 + 80
  (Entscheidung des Auftraggebers: die Abbildung der Ansicht mit `slice` gilt), jeder Ort an Kontrollbildern geprüft, Wege und Eingänge so, dass die Figur ganz im Bild steht.
- **K20** Nach dem Spieltest (Entwurf 2026-12-15, Abschnitte „Das Blatt bei Tschaikowski“ und „Gegenstände ansehen und Blätter selbst zusammensetzen“):
  Teil A: Notenpult als Rätselart `benennen` (summen, vorspielen, benennen; `WELT.pult`, `WELT.benenne`), Umleitung `leitet` (Pult mit ganzem Blatt führt in Tschaikowskis Knoten `gefunden`),
  `nennt` an Hören-Orten (die Namen kommen von Drehorgelspieler, Schildchen an der Spieluhr, Buchhändler), Klavier ohne Sperre (Reaktionen mit `immer`, `spielt`), `klang` im Katalog,
  `migriere` für gespieltes Klavier, Blatt auf dem Pult und gehörte Melodien. Teil B: Blatt aus Stücken (`stuecke` an einer Kombination, `zusammensetzen`, `auslage`, `lageRichtig`, `loesung`),
  Ansicht der Gegenstände (`GEGENSTAENDE[..].ansehen`, `WELT.gegenstand`).
- **K24** Blatt 2, der Marsch, Abschluss von Akt 1 (Entwurf d265146): K24a `nachFund` mit `ohne` und an Rätseln, `akt_ende` an Antworten und Reaktionen;
  K24b Rätselart `reihenfolge` (Bildkarten, `WELT.karten`, `WELT.lege`); K24c Blatt 2 (Auslöser `blatt2_suche`, Stück A Buch und Geschichte, Stück B Fotoalbum und
  Lebenslauf, Stück C loses Plakat mit Frage, drei Stücke, zweites Notenpult, Marsch vier Takte, Rat, ZIEL beide Blätter); K24d Ende von Akt 1 (`ende1`, `akt1_ende`, Probensaal).
- **K28a** Akt 2, Räume und Auftakt (Entwurf `2026-12-16-akt2-ablauf.md`): Probensaal, Süßwarengeschäft (außen, Laden), Werkstatt des Bühnenbauers (außen, Halle),
  Stationen `suesswaren` und `buehnenbau` mit Wegen; die Rundbogentür im Foyer ist der Übergang (Ausgang mit `braucht:['akt1_ende']`, `akt_ende:1`, `uebergang`);
  Laden und Werkstatt sind in Akt 1 zu (mit Auskunft). Auftakt: `eintritt` löst die Probe der Streicher aus (Hören-Ort `orchester` mit `probe`, nennt die Ouvertüre),
  danach den geführten Dirigenten (`dirigent_auftakt`: Auftrag `auftrag2`, Wissen `beschreiben` und `ouverture`). Kinder Warja, Kolja, Sonja; fünf neue Nussknacker.
  Katalog: Ouvertüre (Vorschlag der Klangwerkstatt, 8 Takte, 25 Noten, B-Dur mit `bb`/`eb`), Fassung `streicher`, kleine Trommel; Flöte jetzt `lage:0`, `umfang:['c4','c7']`.
- **K31a** Akt 3, Räume und Auftakt (Entwurf `2026-12-16-akt3-ablauf.md`): sechs Räume (Kaffeehaus außen und innen, Teestube, Hafen, Werkstatt des Instrumentenbauers außen und innen),
  drei Stationen mit `akt:3`, `spaeter`, `braucht:['auftrag3']`. Auftakt im Ballettsaal: `eintritt` löst die Probe des Pianisten (Trepak am Klavier, Hören-Ort `korrepetitor` mit `probe`)
  und danach den geführten Iwanow aus (Auftrag `auftrag3`, Wissen `petipa`, `taenze_laender`); danach steht Iwanow als Gesprächspartner da. Hören-Orte: Chinesischer Tanz (Teestube,
  Spieluhr), Arabischer Tanz (Kaffeehaus, Musiker mit Klarinette), Spanischer Tanz (Hafen, Matrose mit Gitarre), Trepak (neue Walze des Drehorgelspielers, `akt:3`). Die vier Melodien sind
  `vorlaeufig:true` (nur Name, Fundort, `ausschnitt:'nk/…'` als Rückfall auf den alten Klang). **Freigabe-Schnitt** (`z.frei`, `WELT.freigabe`): Akt 3 bleibt in `AKTE` nicht freigegeben;
  Ort, Station, Bedingung (`zeige`, `probe`, `eintritt`) mit `akt:n` gelten erst, wenn Akt n freigegeben ist. `PRUEFUNG.loesbar` mit `halt(z)` (der Hauptlauf hält am Ende von Akt 2,
  Akt 3 hat einen eigenen Suchlauf ab einem Stand am Ende von Akt 2). `tests/raeume-akt3.test.js`. Das Ende von Akt 2 schickt jetzt in den Ballettsaal statt zum Hafen (`ende2`).
- **K31b** Akt 3, Blatt 5 (Chinesischer Tanz; Commit 8f85397): Stück A `teekarte` (Teestube, Hörfrage mit der Spieluhr in `klaenge`, setzt `tee_gehoert`; das Mittippen mit Zielkreis kommt, wenn die Ansicht es kann),
  Stück B `tafel` im Ballettsaal (Rätsel `zuordnen`: vier Tänze, vier Länder; braucht `kennt:` aller vier Tänze, setzt `tanztafel`, Wissen `taenze_zugeordnet`), Stück C vorläufig bei Kolja
  (`braucht:['tee_gehoert','tanztafel']`; mit K31c kommt die Katastrophe davor). Notenpult 5 (`akt:3`, `benennen:'chinesisch'`; Pult 4 weicht mit `auftrag3`), Kombination `b5`, Tschaikowskis Reihen und `gefunden5`,
  Hauptaufgaben `b5_*`, Wissen `blatt5`. Der Chinesische Tanz hat Noten (vier Takte, 4/4, B-Dur, ohne Pausen), bleibt aber `vorlaeufig`; die Prüfung lässt bei einer vorläufigen Melodie jede Fassung in `klaenge` zu.
- **K31c** Akt 3, Kolja fällt aus und drei Ersatzkinder (nur vorhandene Mechaniken): Mit `tee_gehoert` und `tanztafel` (Stücke A und B) löst Iwanow beim Betreten aus (`eintritt` → `iwanow`, Knoten `unfall`, `tanz`, `hilfe`, setzt `kolja_aus`).
  Dann sitzt `kolja_bank` (Figur `kolja-bank`, `FIGUREN` 0.66) auf der Bank (die Bank mit den Schuhen ist dann zu, Kolja gesund ist weg). Die drei Kinder `wirtssohn` (Kaffeehaus), `teetochter` (Teestube), `schiffsjunge` (Hafen) kommen aus
  der Fabrik `ersatz(...)`: Nach dem Unfall lassen sie den Takt probieren (Knoten `fehl`/`trifft` mit `takt:{melodie:'chinesisch',fassung}`, Teestube `floete-pizzicato`, sonst `summen`); **das zuletzt besuchte der drei trifft ihn**
  (Start `treffer`, wenn die beiden anderen `probiert_<id>` haben), setzt `ersatz_gefunden` und `ersatz_<id>`; das gewählte Kind steht danach im Ballettsaal (`ersatz_<id>` an Koljas altem Platz, in seinem Raum weg), die anderen
  helfen anders (`nochmal`, `danach`). `probiert_<id>` setzt erst die letzte Antwort (sonst Sackgasse beim Abbrechen). Stück C (`blatt5_c`) gibt nur `kolja_bank` mit `ersatz_gefunden` (Knoten `lohn`, setzt `kolja_lohn`, eintritt löst ihn aus).
  Hauptaufgabe `ersatz`. Die Hören-Orte des Chinesischen Tanzes und des Spanischen Tanzes nennen jetzt die Fassungen `floete-pizzicato` und `hafen`; `klang()` nimmt beliebige Fassungen, `FASSUNGEN` kennt `floete-pizzicato` und `hafen`.
- **K31 Klänge** (Abgabe der Klangwerkstatt, `strang/medien` 4ecc012 eingemischt): Arabischer, Spanischer Tanz und Trepak sind nicht mehr `vorlaeufig` (`gehoert()` mit `gehoertAls` `klarinette`, `hafen`, `drehorgel`); **Chinesischer Tanz wieder `vorlaeufig`**, bis die Solofassung `floete` (nur die Flöte; Hörurteil 17.12.: wo eine Figur spielt, klingt nur ihr Instrument) im Projekt liegt, die Teestube nennt `floete` schon;
  **Regel `SOLO_FASSUNGEN`** in `pruefung.js` (Hören-Ort mit `figur` nutzt `floete`, `klarinette`, `hafen`, `klavier`, `spieluhr`, `drehorgel`, `summen` oder `celesta`, nie `orchester`, `streicher`, `floeten`, `floete-pizzicato`); die Dateien `arabisch-klarinette` und `spanisch-hafen` werden ersetzt (der Spanische Tanz bekommt andere Takte im Namen, dann `klang()` anpassen). Dateien und Zeiten geprüft in `raeume-akt3.test.js` ( Dateien und Zeiten geprüft in `raeume-akt3.test.js`, auch dass Note i zu `melodie[i]` in `zeiten.json` passt).
  Noten: Chinesisch **7 Töne in doppelten Notenwerten als 2/2** (nur der erste Durchgang hat Zeiten; 2/2 mit doppelten Werten gibt vier Takte, sonst hätte Blatt 5 nur zwei Takte für drei Stücke), Arabisch 14 (das gehaltene g4 ist auf Dauer 8 gekürzt, das Notenbild kennt nicht mehr: sieben Takte), Trepak 9 (Takte 1–2),
  Spanisch 13 (das erste f5 trägt die Pause des Auftakts, sonst ist der Takt nicht voll; kein Summen, kein Blatt). Klavier (Tschaikowski) und Kontrabass haben Sätze für Trepak, Chinesisch, Arabisch (`spielsaetze`).
- **K33d (B11)** Das lose Plakat (Entwurf „Befunde nach Version 15“): Vor dem Theater zeigt das Raumbild ab `blatt2_suche` die lose Ecke und nach dem Abnehmen
  die leere Tafel (`bilder`). `theater_aussen.plakat_lose` (Ausgang) führt in die **Nahansicht**, einen eigenen kleinen Raum `plakatwand` mit `nah:true`. Dort:
  `plakat` (Gegenstand, mit leerer Hand: gibt `plakat`, setzt `plakat_ab`, `folgt:'fetzen'`), dann `fetzen` (Pips Frage als `choice`, gibt `blatt2_c`, setzt
  `plakat_frage`, Wissen `delibes`, `folgt:'zurueck'`), `zurueck` (Ausgang auf den Platz, Eingang `plakat`). Danach steht vor dem Theater `tafel` (Ansehen, leer).
  Gegenstand `plakat` mit `bild` (Rolle) und `schau` (flaches Plakat mit gesetztem Text). `migriere` Regel 6 für Stände mit der alten Frage (`theater_aussen.plakat2`).
  Suchlauf 9738 Zustände (vorher 8770: drei Schritte statt einem), keine Sackgasse. Schnittstelle unten („K33d, für die Ansicht“), Belege unter „Notizen“.
- **K34** Kleine Wünsche der Darstellung (aus A24): Im Ballettsaal stehen Warja, Kolja, Sonja jetzt rechts der Bank vor dem Spiegel (x 74, 94, 114), keine Figur steht
  mehr vor einem Anker (Test über alle Räume). `vorspiel.tempo` (Millisekunden je Einheit, 60 bis 400; Vorgabe `WELT.VORSPIEL_TEMPO` 180, `WELT.vorspielTempo(v)`),
  der Schneeflockenwalzer 125. `FIGUREN` (Größe je Figurenbild gegen einen stehenden Erwachsenen). **B17:** `figurVorspiel` am Ort und `WELT.figurBild(o,v)`.
  Schnittstelle unten („K34, für die Ansicht“).
- **K36 Markt neu ordnen** (Welle 16 der Medien): `markt.spieler` hat keine `figur` mehr (gemalt), dafür `flaeche:[[40,55,52,83]]` und Anker 45/76; die Drehorgel (65/66) bleibt, Trepak-Walze ebenso. Die Fläche des Wegweisers verliert das Rechteck [35,57,51,64] (lag unter dem gemalten Spieler); Fundort Marktstand, Versteck und Hebel unverändert frei. Das Gesprächsbild des Spielers kommt aus dem Sprecher D (`FIG.D = drehorgel`), nicht aus `figur`; es ist die neue Figur ohne Orgel.
- **K35 Akt 4** (Entwurf 2026-12-16, Fragen 1 bis 3 entschieden, 4 bis 6 nach den Vorschlägen): zwei neue Räume `probebuehne` und `kulissenlager` (Bilder liegen vor, Maßstab 1.2 geschätzt), `AKTE[3]` (`ZIEL_AKT4` nicht exportiert, `AKTE[3].ziel`), `KARTE.raumStation` beide Theater. **Auftakt:** `eintritt` im Orchestergraben löst den Dirigenten aus (Knoten `stimmen`, `generalprobe`, `familien` mit Wissen `familien`, setzt `auftrag4`). **Blatt 7 (Trepak, zwei Stücke, weil der Trepak im Katalog nur zwei Takte hat):** Graben `koffer` (Familien, `zuordnen`) → `sitzplan` (`zuordnen`, braucht `gelernt:sitzordnung` vom Dirigenten, `hallo`→`sitzen`) → `solisten` („Wer spielt da?“, `zuordnen` mit Flöte, Kontrabass, Harfe, Glockenspiel, gibt `blatt7_a`); Ballettsaal `trepak_probe` (Hörfrage, zwei Schläge, gibt `blatt7_b`); Kombination `b7`, Pult 7, Tschaikowski `gefunden7`. **Blatt 8 (Zuckerfee, zwei Stücke):** Ballettsaal `warja_ueben` (Hörfrage hoch/tief, gibt `blatt8_a`), Probebühne `tsch_buehne` (Gespräch `celesta`, setzt `celesta_darf`) und `celesta_b` (`zuordnen` Klavier, Harfe, Celesta, gibt `blatt8_b`); `b8`, Pult 8, `gefunden8`, `ende4` (setzt `generalprobe`). **Wendung:** `eintritt` der Probebühne löst `tsch_buehne` aus (`generalprobe`, `oeffnen`, `zettel`, `neu`, setzt `celesta_kaputt`); `luecke` (Hörfrage nach der Länge der Nachbarn) → Luke `luke` ins Kulissenlager. **Mäusekönig:** `eintritt` löst `koenig` aus (`auftritt`, `bedingung`, setzt `k_start`); neun Rätsel `k1` bis `k9` an derselben Stelle (80/46), je eines sichtbar (Flaggen `k_r1` bis `k_r9`), Formen: Hörfrage Walzer, Reihenfolge der Geschichte, Hörfrage Ouvertüre, Zuordnen Süßigkeiten, Hörfrage Chinesisch, Hörfrage Arabisch (Klarinette), Zuordnen Sitzplan, Hörfrage Celesta, Hörfrage Ballette Tschaikowskis; danach `abgabe` (gibt `plaettchen`), `beleidigt` (freiwillige Einladung `koenig_eingeladen`). **Reparatur:** `reparatur` (`reihenfolge` mit fünf Celesta-Plättchen c5 bis g5, `mit:'plaettchen'`), dann `repariert` (setzt `loge_frei`). **Finale:** Zuschauerraum `loge` (Gespräch ohne Figur, `eintritt` bei `loge_frei`: `platz`, `programm`, setzt `finale`; `zettel`, `applaus`, `echt` mit Wissen `urauffuehrung`, `schluss` mit Wissen `akt4`, setzt `akt4_ende`, `spiel_ende`, `akt_ende:4`), acht Hören-Orte `prog1` bis `prog8` (Orchester, Reihenfolge des Balletts: Ouvertüre, Marsch, Zuckerfee, Trepak, Arabisch, Chinesisch, Rohrflöten, Walzer), `danach` hält das Spiel offen. Änderungen in alten Räumen: `floeten` und `probe2` weichen mit `akt3_ende`, Pult 6 weicht dem Pult 7, `kronleuchter` Anker y 12, `welt.js`: Stücke zählen im Aufgabenbuch im ersten Akt, in dem sie zu hören sind (Akt 4 spielt alle noch einmal). Tests: `tests/raeume-akt4.test.js` (13), Suchlauf von Akt 3 hält jetzt am Ende von Akt 3.
- **K33 Rest** (nach der Übergabe): (1) **Suchlauf wieder 8770 Zustände.** Ursache des Wachstums auf 9486: `zeige:{wenn:['instrument:kontrabass']}` am Spielort im
  Graben machte die Flagge wirksam; das Geschenk des Bühnenbauers ist freiwillig, also gab es alle Stände danach doppelt. Jetzt läuft das Instrument eines Spielorts
  **neben** dem Schlüssel mit (`PRUEFUNG.nebenFlaggen`, `mehrNeben`): Kommt ein Stand mit dem Instrument an einem schon bekannten Schlüssel an, wird der Schlüssel einmal
  mit ihm nachgesucht. So ist der Spielort weiter als erreichbar bewiesen (nicht in `nie`), ohne dass der Suchraum wächst; das gilt gleich für Harfe und Celesta.
  Ein Spielort darf nur sein eigenes Instrument lesen und nur in `zeige.wenn`. (2) **Prüfregel B1** in `pruefeVerweise`: Jedes Instrument, das das Kind bekommt
  (Versteck oder Antwort), ist klein und hat den Gegenstand gleichen Namens mit `instrument:<id>` (die Antwort trägt `gibt`), oder groß (`gross:true`) und hat einen
  Spielort (`spielbar`, `zeige.wenn` mit `instrument:<id>`), ohne `gibt`; ein Gegenstand mit `instrument` nennt ein kleines Instrument des Katalogs.
  (3) **Gegenversuche** zu K33 a bis c und zum Rest (Zahlen unter „Kosten und Messwerte“). Die Tests des Aufgabenbuchs hängen nicht mehr am Stand der Freigabe (`NUR_AKT1`).
- **K33c (B1)** Instrumente in der Tasche: kleine Instrumente sind Gegenstände gleichen Namens (`GEGENSTAENDE.<id>.instrument`), Verstecke und Geschenke legen sie in die
  Tasche (Flöte und Glockenspiel mit `gibt`), `WELT.spieleMit(z,KAT)` für das Instrument in der Hand, `WELT.migriere(z,KAT)` legt gesammelte kleine Instrumente in die Tasche,
  der Kontrabass ist ein Spielort im Orchestergraben (`orchestergraben.kontrabass`, sichtbar mit `instrument:kontrabass`), `zeigt:'tasche'`. Suchschlüssel ohne Instrumente in
  der Tasche, ein geschenktes Instrument ist kein wichtiger Zug; Zustände 9486 (vorher 8770; der neue Spielort; behoben im Rest von K33, siehe dort).
- **K33b (B16)** Aufgabenbuch statt der Seite „Fragen“: `KATALOG.aufgaben` (Muster je Blatt-Schritt, Gewichte, Hauptaufgaben in der Reihenfolge des Erfahrens), `WELT.aufgaben`,
  `AKTE[i].raeume` (jeder Raum in genau einem Akt), `KATALOG.fragen` ist leer (die Namensfragen sind die Schritte `b<n>_benennen`, das Schloss die Aufgabe `schloss`).
  `pruefung.js`: Form der Aufgaben, Flaggen, Notenpult je Blatt, Räume je Akt; `PRUEFUNG.pruefeAufgabenLauf`: jede Hauptaufgabe wird im Suchlauf erledigt, jede außer dem
  Auftrag (`ende:true`) ist erledigt, sobald das Ziel ihres Akts gilt.
- **K33a (B15)** Ein gefundener Nussknacker ist am Fundort fort: `WELT.sichtbar(z,o,raum=z.raum)` ist falsch, sobald `nuss:<raum>` gesetzt und das Instrument
  erhalten oder das Wissen gelesen ist (vorher bleibt er, damit ungelesenes Wissen nicht verloren geht); `ausloesen` meldet dann `{art:'unsichtbar'}`. Die Sätze für das zweite
  Antippen (`NUSS_SONST`, `sonst` am Versteck) entfallen, `pruefung.js` verbietet `sonst` am Versteck. Die Ansicht braucht nichts zu ändern (sie zeichnet nur sichtbare Orte).
- **K32** Befunde des Auftraggebers aus Version 15 (STATUS.md auf `integration/prototyp`): **B13** Pip ist in der Anfangsszene „etwas Kleines, Braunes“
  (Figur: braunes Fell, rotes Halstuch); Farbangaben aller Texte gegen `docs/medien.md` und die Bilder geprüft: „blaue Tür“ → „blau-goldene Tür“ (Übergang, Hinweis),
  „grauer Himmel“ vor dem Buchladen → „Abendhimmel“; stimmen: roter Teppich im Foyer, blauer Vorhang im Zuschauerraum, roter Vorhang am Modelltheater, rote Jacke des
  Nussknackers im Schaufenster, Turm mit roten Dächern, goldene Kuppeln. **B12** Pflichtfrage in der Anfangsszene („Was hat es mit dem Mäusekönig auf sich?“, einziger Weg
  von `weg`, danach erst der Stadtplan; die Szene läuft einmal, die Frage kommt nicht wieder; der kürzeste Weg hat jetzt 8 statt 7 Klicks). Tschaikowski, um die ganze
  Geschichte gebeten (`auftrag`, ab `blatt2_suche`), hat keine Zeit und schickt zum Buchhändler (`keine_zeit`). **B4** schon gestellte Fragen verschwinden (`WELT.knoten`,
  Regel unten). **B8** `WELT.versteckt(o)`, Feld `versteckt:true`, versteckte Orte ohne Fläche. **B14** `figurBei` und `WELT.figurLage`: der Buchhändler hinter dem Tresen.
- **K30** Entscheidung des Auftraggebers: Der Probensaal ist geteilt in **Ballettsaal** (Rundbogentür, öffnet mit `auftrag2`; Kinder, Bank, Klavier,
  Nussknacker mit Wissen `kolophonium`), **Zuschauerraum** (blau-goldene Tür, Übergang mit `akt_ende:1`; Probe mit Bühnenbild `probe2` auf der Bühne, Nussknacker `raenge`)
  und **Orchestergraben** (Treppe aus dem Zuschauerraum; Probe der Streicher, Dirigent mit Auftrag, Dirigentenpult, Probe der Flöten, Pauken, Bühnenkante mit
  `orchestergraben`, Nussknacker mit der kleinen Trommel). Bild je Zustand (`bilder` am Raum, `WELT.raumBild`): Graben mit Musikern während der Proben, Zuschauerraum mit
  offenem Vorhang, solange die Kulissen stehen und Akt 2 läuft. `migriere` hängt Dev-Stände aus K28 um. Kulissen-Musik: Wald Schneeflockenwalzer (neue Melodie
  `schneeflocken`, `vorlaeufig:true`, `ohneBlatt:true`, Noten von der Klangwerkstatt offen), Schloss Zuckerfee, Festsaal Rohrflöten „tänzerisch und leicht“,
  Blumengarten Blumenwalzer.
  Nachtrag K30 (Entscheidung vom 16.12., Entwurf b0b6699): Im Ballettsaal steht nur ein Klavier. Räume tragen `musik`: `'klavier'` (Ballettsaal) oder `'orchester'`
  (Orchestergraben, Zuschauerraum). `pruefung.js`: Fassungen `orchester`, `streicher`, `floeten` (auch eine Probe ohne `fassung`) nur in Räumen mit `musik:'orchester'`;
  in einem Raum mit `musik:'klavier'` jede Fassung (Hören-Ort, `klaenge`, `dirigieren`, `takt`) nur `klavier`, jedes `vorspiel` nur auf dem Klavier, ein Hören-Ort nennt
  `fassung` ausdrücklich. Der Pianist (`ballettsaal.korrepetitor`, `art:'figur'`, Bild `img/fig/korrepetitor.webp`) sitzt stumm links vor dem Klavier; `figur`-Bilder
  sind jetzt auch an `art:'figur'` erlaubt. Ganz alte Stände mit angetippter blau-goldener Tür bekommen den Übergang (Test zur Mutante).
  Wald fertig: `schneeflocken` mit Noten der Klangwerkstatt (Abgabe `craft-out/klangwerkstatt/abgabe-akt3/noten-schneeflocken.md`): leggiero-Thema, Takte 37 bis 44 der
  Nr. 9 „Valse des flocons de neige“, Klavierauszug von S. I. Tanejew (P. Jurgenson, gemeinfrei, IMSLP30803), S. 77, e-Moll, 3/4, hier in doppelten Notenwerten als 3/2,
  34 Töne (Pausen dem Ton davor zugeschlagen), kein Ton unsicher; auf dem gezupften Kontrabass mit `lage:-2` (e2 bis g3). `pruefung.js`: Eine Melodie mit `ohneBlatt:true`
  braucht weder `ausschnitt` noch `summen` noch einen Klaviersatz bei Tschaikowski und darf als einzige die Dauer 12 (punktierte Ganze im 3/2) haben, denn sie hat kein Notenbild.
- **K29** Auflagen der Prüfung: Freigabe-Schnitt (Stationen Süßwaren und Bühnenbau mit `braucht:['auftrag2']` und `sperrgrund`, Ladentür und Werkstatttor ebenso),
  Pips Weg-Hinweis (`weiter` je Raum, `WELT.hinweis` nie leer), Sachtests statt Zustandszahl, Raum-Tests in drei Dateien mit `raeume-hilfen.js`, `loesbar` mit
  `alle:true` und Spielstand als Start, Belege K28 nachgetragen, `AKTE` mit `titel` und `ausblick`, `BLAETTER_GESAMT`, kleine Korrekturen (Kontrabass, Kommentar).
- **K28c** Katastrophe und Blatt 4 (Tanz der Rohrflöten): Seil gerissen, der Bühnenbauer erzählt die zweite Hälfte (`handlung2`), Kulissen ordnen
  (`reihenfolge` mit `k_wald`, `k_schloss`, `k_fest`, `k_blumen`), Stimmung zuordnen (neue Rätselart `zuordnen`, je Kulisse ein `vorspiel` auf dem Kontrabass),
  Lohn Stück A und der Kontrabass (`gross:true`); Flötenprobe im Probensaal (`floeten`, nennt den Tanz), Probe mit Bühnenbild (Auswahl mit `klaenge`: Marsch, dann
  Rohrflöten, Stück B), Marzipanschachtel im Laden (Stück C nach dem Gespräch über die Süßigkeiten der Tänze), `notenpult4`, Rat-Reihen und `unglueck`.
  Rohrflöten im Katalog: Takte 3 bis 6, 19 Noten, 2/2 mit doppelten Notenwerten, eine Oktave tiefer notiert. Glockenspiel jetzt `umfang:['c5','c7']`.
- **K28b** Blatt 3, die Ouvertüre: Dirigentenpult (Rätselart `dirigieren`, zwei Durchgänge, Rückmeldung je Abweichung), Klangstäbe des Glockenspiels
  (`reihenfolge` mit Ton, Klang, Länge; c6, e6, g6, c7), Glockenspiel als Geschenk der Händlerin, Botengang (Requisiten, Tor mit `mit` und `nimmt`), Beschreibungsfrage
  beim Bühnenbauer (Knoten mit `vorspiel` auf dem Kontrabass), drei Stücke, `notenpult3`, Tschaikowski erkennt ein ganzes Blatt per start-Eintrag (statt `fund2`).
- **K27** Melodieinstrumente bekommt das Kind von Menschen (Drehbuch-Gerüst, Auftraggeber): Der Drehorgelspieler bittet nach dem Hören der Drehorgel
  (`kennt:marsch`) ums Drehen (`bitte`, `drehen` mit `takt`, `geschenk` mit `zeigt`) und schenkt die Flöte (`instrument:floete`); der Markt-Nussknacker gibt wieder das
  Striezelmarkt-Wissen, die `migriere`-Regel aus K26 entfällt. `pruefung.js`: kein Melodieinstrument aus einem Versteck, verschenkte Instrumente gibt es und sie
  stehen nicht an einem Ort, `instrument:<id>` nur im `nicht` eines start-Eintrags (dort nicht im Zustand), `takt` und `zeigt` an Knoten.
- **K26** Klänge gehören an ihren Ort (Entwurf af98fbf, cbd4ae3, 0dc1b5f): Das Notizbuch liefert je Melodie nur Notenbild und `summen`, keinen `ausschnitt`
  (der Anhören-Knopf der Ansicht verschwindet ohne Änderung); `gehoertAls` je Melodie (Fassung des Hören-Orts), `ausschnitt` daraus abgeleitet (nur noch Rückfallklang);
  Orchester nur bei einer Probe (`pruefung.js`); Hören-Ort als Probe (`probe:{wenn,nicht,pause}`, `{art:'pause'}`); Instrumente mit `art` (`schlag`, `melodie`), Melodieinstrumente
  mit `lage` und `umfang`; `spielbarMit` und `mittippenMit` im Notizbuch; Klavier bei Tschaikowski zum Selbstspielen (`spielbar`, `spielsaetze`, `WELT.spielen`);
  die Querflöte als Melodieinstrument (ihr Fundort seit K27 beim Drehorgelspieler).
- **K25** Bildkarten aus medien (31aedf5) und Zeiten des Marschs mit 14 Noten (dac77a3) übernommen; der `todo`-Test ist ein echter Test (acht Karten, jede als WebP da).
  Kurztexte gegen die Bilder geprüft, kein Widerspruch. Geändert: Hinweisstufe 2 des Albums verbindet Schwan und Schloss mit Schwanensee und Dornröschen;
  die erste Falsch-Zeile der Geschichte ordnet die beiden Weihnachtskarten (erst Geschenke, dann der Nussknacker).
- **K23** Tasche und Hand (Entwurf bfc52f3): `z.hand`, `WELT.nimm`, `WELT.zurueck`, `ausloesen` benutzt die Hand, `passt_nicht` und Hinweis auf die Tasche
  (`HAND_SAETZE`), `nimmt:true` (Pult behält das Notenblatt beim Ablegen, Bürotür den Schlüssel), Pips Einführung beim ersten Fund, `taschenInhalt`, `notenblaetter`,
  `migriere`; Drehorgel-Fassung des Marschs.
- **K22** Klänge und Rückmeldungen aus der Beobachtung eines Kindes (Entwurf f2f411e, Punkte 1, 2, 3, 4, 6, 9): K22a Katalog und Hören-Orte auf die Fassungen
  der Klangwerkstatt (`klang` mit orchester, `fassung` am Hören-Ort); K22b Türen mit `fuehrt` und Fläche über dem Türblatt, Sperrtexte sagen wohin und wann;
  K22c Nussknacker kürzer mit Pip zurück zur Aufgabe, Instrument zeigt das Notizbuch (`zeigt`), Instrumente mit Klang, Pip-Knopf leuchtet in der Szene (`leuchtet`),
  Tschaikowskis Rat bei Besuchen ohne Neues (`rat`), Zeile beim zweiten Stück (`nachFund`), Pjotr Iljitsch Tschaikowski.
- **K21** Nach der Prüfung von K18: Pips Stufe 2 an der Bürotür nur andeutend (alle Hinweisreihen geprüft, sonst keine zu deutlich); Tschaikowski ohne Vorwissen
  über das zerrissene Blatt, Zwischenknoten `fund` mit Antwort für ein Stück (`stueck`); Ortsangabe in der Regel der Anlaufstelle; `gefuehrt:true` an der Anfangsszene
  mit Prüfung; Eingänge so, dass weder Kind noch Pip einen Ort mit Fund, Rätsel oder Ausgang verdecken.
- **K16e** Texte nach der Dramaturgie-Prüfung (D1 bis D10, Pips Motiv in der Szene): Tipps ohne „Wand“, Tipps im Notizbuch mit Quelle, Hälften in jeder Reihenfolge stimmig, Anfangsszene ohne Durchlaufknoten `bitte`, vier bis fünf Leerklicks je Raum, neun raumneutrale Sätze für Pips Warten. Alle neuen Texte sind Entwürfe ohne Aufnahme (`fertig:false`).

## Kosten und Messwerte
- Zustände des Hauptlaufs: K12 rund 3100; jede Antwort mit `nicht:['gelernt:…']` verdoppelte ungefähr (mit `lebenslauf` rund 9800). K16a (Start im Foyer) 20010; mit zwei Antworten, die den Stadtplan geben, waren es 40019. K16b 40018 (Merkflagge `gelernt:tipp_gehilfe`). K16d 7326. K18 5378 (das Zehn-Uhr-Tor schließt Reihenfolgen aus; `zehn_uhr` hängt am Marktstand, `blatt_ganz` am Notenblatt, nur `tsch_blatt1` ist ein neues Bit). K20 3250 (das Pult braucht keine drei Melodien mehr, `kennt:` hängt an `gehoert:`, das Zusammensetzen ist ein Zug wie die Kombination). Grenze im Test: unter 25000 (`loesbar` bricht bei 50000 ab).
- Zustände K30: 8770 (Hauptlauf, unverändert durch die Regel zur Musik je Raum und die Noten des Walds). Tests K30 (Abschluss): 1132 grün, kein `todo`. Mutationen K30: 10 an den Räumen (zwei überlebten zuerst: Vorhang immer offen, Übergang nur für K28-Stände; Tests dazu), 10 an der Regel zur Musik je Raum (alle getötet), 10 am Schneeflockenwalzer und an `ohneBlatt` (eine überlebte zuerst: ais′ statt a′; Test der neun Töne dazu).
- K32: Zustände unverändert 8770; Mutationen 19 (eine überlebte zuerst: der Weg zurück zu einem Startknoten zählte beim Ausschöpfen mit; Test dazu).
- Laufzeit `npm test`: K29 etwa 19 Sekunden (K28 etwa 55, darum K29 die Teilung der Raum-Tests und Fragen an den Hauptlauf statt eigener Läufe); K16c etwa 22,6 Sekunden, K16d und K16e etwa 4,5 Sekunden, K18 etwa 4 bis 4,5 Sekunden (der Hauptlauf allein etwa 1 Sekunde). Die Nebenläufe in `tests/raeume.test.js` rechnen auf `ohneGespraeche` (Anfangsszene und nur die Anlaufstelle Tschaikowskis; mit `false` ohne sie).
- Testzahlen: K16c 668 grün; K16d 689; K16e 699; K18 715; K19 757; K19d 759 (je dazu 1 `todo`); K20 839, K21 849 (je dazu 2 `todo`); K22 889 (ohne `todo`); K23 915; K24 944 (dazu 1 `todo`); K25 946 (ohne `todo`); K26 1006; K27 1018; K28 1097 (Zustände: Ende Etappe a 8522, b 9434, c 10382, d mit Ziel Akt 2 10430; Mutationen K28 a 20, b 20, c 21, d 15, je Überlebende durch Tests getötet). Zustände K26 und K27 unverändert 6498 (K27: mit instrument:floete im Schlüssel wären es 9774, ebenfalls lösbar ohne Sackgasse; die Flagge lenkt keinen Zug außer dem Geschenk) (Instrumente, Klavierspiel und Probe ändern keinen Zug des Hauptwegs). Zustände K21 und K22 unverändert 3250, K23 3698 (das Ablegen am Pult ist ein eigener Zug vor der Frage). K24 6498: Blatt 2 folgt auf Blatt 1, darum wächst der Suchraum nur additiv; gekürzt ist die Erzählung des Buchhändlers (erst nach `blatt2_suche`), sonst wäre `gelernt:handlung1` schon in der Zeit von Blatt 1 wirksam. Zustände K19 unverändert 5378 (`flaeche`, `massstab` und der Stadtplan in der Leiste ändern keine Regel).
- Mutationen (Kopie im Scratchpad, Befehl wie `npm test`, vorher ein Kontrolllauf ohne Mutation): K16d 27 von 27 getötet (eine überlebte zuerst, „nie betretener Raum“; dafür kam der Test „auch der Startraum zählt als nie betreten“ dazu), K16e 19 von 19 getötet, K18 27 von 27 getötet, K19 23 von 23 getötet (Flächen, Stadtplan drinnen, Maßstab, Eingänge; eine Mutante passte zuerst nicht auf den Quelltext und lief mit richtigem Text nach)), K19d 12 von 13 (überlebt: Tschaikowski im Arbeitszimmer bei x 64 statt 68, eine Feinlage vor Fenster und Schreibtisch ohne festen Maßstab; der Plakat-Test wurde nach einem ersten Überleben verschärft)), K20 27 von 27 (zwei überlebten zuerst: eine Flagge, die nur `leitet` liest, und eine Zufallsfolge, die ohne Schutz die gelöste Lage würfelt; für beide kamen Tests dazu), K21 5 von 5, K22 (Teil B) 18 von 18, K23 22 von 22 (zwei überlebten zuerst: Abgeben trotz Sperre, Zusammensetzen mit einem Stück; Tests dazu), K24 27 von 27 (eine überlebte zuerst: eine Lage mit einer Karte zu viel; Test dazu).

## Nächster Schritt
0. **Akt 4:** drittes Stück für Blatt 7 nach der Lieferung des längeren Trepak aus der Klangwerkstatt; Walzentausch nach Entwurf; Stück C mit Notenspiel und Klangfarben-Detektiv erst nach Freigabe. Die Loge hat bewusst keinen Nussknacker (Tests nehmen sie aus).
1. **Akt 3 (K31) ist als Entwurf vollständig** (K31a bis K31e, Stand 17.12.2026). Offen: `AKTE[2].freigegeben` bleibt `false`; die Integration gibt Akt 3 nach dem Durchspielen in der Darstellung frei. Suchlauf von Akt 3 bis `akt3_ende`: 2127 Zustände, keine Sackgasse. Die Hörfrage ersetzt das Mittippen (Teekarte, Kaffeesäcke), bis die Darstellung es als Aufgabe kann.
   - **K31d (Blatt 6):** Stück A `kaffeesaecke` (Kaffeehaus, Hörfrage Arabisch gegen Chinesisch), Stück B Botengang (Hafenarbeiter `kiste` setzt `kiste_gefragt`; `arbeitszimmer.frachtbrief` gibt den Brief; `hafen.kiste_offen` mit `mit:'frachtbrief'`, `nimmt:true`, gibt `blatt6_b`, setzt `kiste_uebergeben`), Stück C Werkstatt (`saiten` Reihenfolge mit der Harfe, `harfe_geschenk` gibt die kleine Harfe, `celesta` und `celesta_bau` zeigen die Celesta (Wissen `celesta_bau`, setzt `celesta_gezeigt`), Ort `celesta` spielbar, `vorhang` Klangfarben-Detektiv als `zuordnen` mit `vorspiel` auf Harfe, Glockenspiel, Celesta). Pult 6 (`notenpult6`, `benennen:'arabisch'`), Kombination `b6` (Takte 1-2, 3-5, 6-7), Tschaikowskis Reihen `b6_*` und `gefunden6`, Katalog: Instrumente `harfe` und `celesta`, `arabisch.aehnlich:['chinesisch']`, Wissen `blatt6`, `celesta_bau`, `akt3`.
   - **K31e (Ende):** Tschaikowski `ende3` und `ende3b` (Celesta heil, Geheimnis, die Fee des Zuckerreichs auf dem Klavier, Orchestergraben; setzt `akt3_ende`, `akt_ende:3`), Hauptaufgabe `auftrag3`, Hauptaufgabe `b6`; die Celesta in der Werkstatt `zeige nicht akt3_ende`. Ein Commit für K31d und K31e zusammen (die Teile greifen ineinander).
   - **Besonderheit der Suchlauf-Regel:** `instrument:<id>` im `nicht` eines start-Eintrags lenkt keinen Zug; der Geschenkknoten `harfe_geschenk` steht darum vor `danach` und `celesta`, und `harfe2` führt über eine Antwort weiter zur Celesta.
2. **Akt 4 (K35) ist als Entwurf vollständig**; Freigabe: `AKTE[3].freigegeben`, nach dem Durchspielen in der Darstellung durch die Integration. Offen im Entwurf: drei ansprechbare Musiker (Geigerin, Hornist, Pauker) und der Becken-Nussknacker (Figuren und Klänge fehlen), das Notenspiel als Aufgabe (Mittippen bleibt Hörfrage), Sinnbilder fürs Finale, die ganzen Stücke vom Orchester (Finale spielt die Ausschnitte). Danach folgen K15 (Hausplan), Textstudio und die Fragen unten.
3. **K15 Hausplan:** Bühne und Zuschauerraum im Foyer werden Ausgänge, sobald ihre Räume stehen (die Rundbogentür zum Probensaal ist seit K28 ein Ausgang); Hausplan als
   eigene `KARTE`-Instanz „haus“.
4. **Textstudio:** alle gesprochenen Texte in eine Textdatei `texte.js` (Schlüssel je Zeile), damit Auftraggeber und Sprecher sie ohne Code lesen und ändern können.
5. Offene Frage an den Auftraggeber: Das Zahlenschloss ist eher zu leicht (Prüfung D11, nicht geändert).
6. Muster je Blatt (K20, umgesetzt für Blatt 1 bis 4): Kombination mit `stuecke`, Flagge `tsch_blatt<n>` aus einem start-Eintrag Tschaikowskis (`gefunden<n>`),
   je Blatt ein Notenpult-Ort an derselben Stelle (`zeige` mit den Flaggen der vorigen Blätter, nie zugleich sichtbar), ein Hören-Ort mit `nennt:true`, Rat-Reihen.

## Blockiert durch
- **Drei Tests des Strangs ansicht** (`tests/ansicht.test.js`, mit `integration/prototyp` eingemischt) passen nicht zum Inhalt seit K28/K30: Kartenbeschriftung
  „Süßwaren“ auf einem Weg, `passtOptionen` mit der Ouvertüre, `klangQuellen` für den Schneeflockenwalzer (eine Melodie ohne Blatt hat kein `summen` und kein `klavier`).
  Nicht meine Dateien; die Ansicht passt sie mit A24 an. Alle Tests des Strangs kern sind grün.
- **Sprecher G, H, Z, W, N, S** (Akt 2) fehlen noch in `WHO` (`data.js`) und `FIG` (`app.js`); B und D stehen dort seit Version 13. Trägt die Integration ein.
- **Aufnahmen:** Alle Texte von Akt 1 sind Entwürfe ohne Aufnahme. Erst wenn der Auftraggeber einen Raum auf `fertig:true` setzt, braucht jeder seiner Sätze (samt Leerklicks und `PIP_WARTE`) eine Aufnahme (`tests/vertonung.test.js`).

## Wünsche an andere Stränge
**K39 Grischa, an welt.js (Wünsche, nichts gebaut):** (1) Eine Antwort darf einen Hören-Ort auslösen (zum Beispiel `ausloesen:'drehorgel'` an „Ja, gern!“): Dann hörte das Kind den Marsch mit seinem Namen schon beim Kurbeln für Grischa, auch wenn es zuerst ihn antippt; heute ist das ausgeschlossen, weil Namen nur Hören-Orte nennen dürfen. (2) Start-Einträge nach Besuchszahl (`besuch:n` oder `ab:n`, gezählt in `zaehler` außerhalb des Zustandsschlüssels, wie `rat`): Dann könnte die Bitte nach „Später“ kürzer und anders lauten und der Gruß bei „nichts Neues“ wechseln, ohne eine Flagge im Suchlauf. (3) Eine Antwort mit `immer:true` und mehreren Texten, die reihum laufen („Wie geht es Ihnen, Grischa?“ hat immer dieselbe Antwort). (4) `ausgeschoepft` könnte eine Frage auch dann weglassen, wenn nur eine tiefer liegende, noch offene Frage übrig ist, die schon an anderer Stelle erreichbar ist (heute kann die Theaterfrage noch einmal erscheinen, wenn das Kind den Tipp liest und die Papierfrage nicht stellt).
**K39, an die Integration (`tools/drehbuch.js`):** Die Überschrift des Wissens `striezelmarkt` („Der Dresdner Striezelmarkt“) im Titelverzeichnis ist übrig, `iolanta` fehlt dort („Iolanta, die Oper“); `npm run pruefe:drehbuch:streng` zeigt die Zahl der neuen ungesprochenen Zeilen. Rückfrage an den Auftraggeber: Trepak-`takt` bleibt `2/2` (siehe oben).
**K39, an die Ansicht:** `tests/e2e/durchspiel-akt1.spec.js` (3 Tests) läuft grün mit dem neuen Gespräch. Nicht gelaufen und möglicherweise betroffen (sie sprechen den Drehorgelspieler an): `tests/e2e/gespraech.spec.js` (Zeile 439 bis 450, Knotenzahl der Antworten), `tests/e2e/ende.spec.js` (Zeile 133, Knoten mit `takt`: jetzt `drehen` hinter der Bitte `bitte`), `tests/e2e/figuren.spec.js` (Zeile 78, 79). Neu: Die Bitte kommt auch ohne Drehorgel; Antworten „Ja, gern!“, „Gern geschehen!“, „Vielen Dank!“; der alte Knoten `hallo` gibt es nicht mehr: Hinter dem Gruß `wieder1` bis `wieder5` stehen gleich die Antworten des Kindes; beim Kurbeln: Knoten `drehen` (mit Taktknopf, Antwort „Geschafft!“), dann `lob`.
**K38 an die Ansicht (Programmzettel):** Lies für „gehört / noch nicht“ und „n von 8 gehört“ das Merkzeichen `prog_gehoert:<melodie>` mit `ouverture`, `marsch`, `arabisch`, `chinesisch`, `trepak`, `rohrfloeten`, `walzer`, `zuckerfee` (je Ort `loge.prog1` bis `prog8` genau eines, in dieser Reihenfolge). `welt.js` setzt es mit der `flagge` des Hören-Orts, also nur wenn das Kind in der Loge ein Stück wirklich anhört (nicht in der Pause vor `finale`, nicht in anderen Räumen); `gehoert:<melodie>` bleibt zusätzlich gesetzt (schon nach Akt 3 für alle acht). Das Ende der Aufführung hängt nicht davon ab (Tschaikowskis `zettel` bietet „Ist die Aufführung zu Ende?“ immer an), die Zählung ist nur Anzeige. Der Programmzettel zeigt nur dann einen eigenen Schlusssatz, wenn die Ansicht ihn selbst setzt; in den Daten gibt es keinen.
**K35 Akt 4, an die Ansicht:** (1) `markt`: Raumbild je Tätigkeit: beim Hören an der Drehorgel `img/szenen/markt-spielt.jpg`, im Gespräch mit dem Spieler `img/szenen/markt-schaut.jpg` (Standard `markt.jpg`); die Daten kennen `bilder` nur je Flagge. Vorschlag für Feldnamen: am Ort `raumBild:'img/szenen/markt-spielt.jpg'` (gilt, solange der Ort spielt oder das Gespräch läuft). (2) `orchestergraben`: Familien beim Hören aufleuchten lassen (Probe `orchester_trepak`, Programm des Finales); (3) Loge (Raum `loge`): `prog1` bis `prog8` stehen als Zeichen auf der Bühne im Bild (zeige `finale`), die Reihenfolge der Daten ist die des Balletts; der Programmzettel soll eine eigene Seite werden; (4) `tsch_loge` ist ein Gespräch ohne Figur (Stühle unten rechts), Pip auf der Brüstung und der Mäusekönig am Kronleuchter sind nur im Text; (5) Probebühne: die Celesta (Tippkreis 86/62) soll bei `celesta_b`, `luecke`, `reparatur` ihre Plättchen zeigen (Nahansicht wäre möglich); (6) `k1` bis `k9` teilen den Anker 157/46 am Spiegel, nur eines ist sichtbar.
**K35 Akt 4, an medien (fehlt):** `img/szenen/loge.jpg` (Zuschauerraum aus der Loge, Vorhang auf; bis dahin `zuschauerraum-probe.jpg`), `img/szenen/celesta-innen.jpg` (Nahansicht der Celesta mit Plättchen, Längen stimmen: c5 12, d5 11, e5 10, f5 9,2, g5 8,5 relativ), Thron und Spiegel im Kulissenlager (Variante von `kulissenlager.jpg`), acht Sinnbilder für die Bühne im Finale (`img/szenen/sinnbild-<stueck>.webp`), Figuren `geigerin`, `hornist`, `pauker` (Musiker; bis dahin gibt es nur `musiker.webp`), Becken-Nussknacker, Bilder zu den Karten (vorhanden). `FIGUREN`-Größen für `koenig` und `tsch` auf der Probebühne ungemessen, Maßstab von `probebuehne` und `kulissenlager` (1.2) geschätzt.
**K35 Akt 4, an die Klangwerkstatt (fehlt):** Solostellen je Instrument für „Wer spielt da?“ (Geige, Trompete, Pauke, Horn; gebaut mit Flöte, Kontrabass, Harfe, Glockenspiel aus `audio/spiel`), Celesta-Tonleiter mit Lücke (Töne c5 bis g5 liegen vor), Abschnitte der Zuckerfee zum Ordnen, die acht ganzen Stücke fürs Finale (Ausschnitte `orchester` spielen bis dahin), Trepak für Orchester und Klavier ganz.
**K35 Akt 4, an die Integration (`tools/drehbuch.js`):** `npm run pruefe:drehbuch:streng` meldet 27 Warnungen, alle „Merkzeichen ohne Beschreibung“: `auftrag4`, `familien_sortiert`, `sitzplan_gelegt`, `klaenge_erkannt`, `trepak_getippt`, `warja_geholfen`, `klangvergleich`, `celesta_darf`, `generalprobe`, `celesta_kaputt`, `luecke_gefunden`, `plaettchen_da`, `celesta_repariert`, `k_start`, `k_r1` bis `k_r9`, `koenig_eingeladen`, `loge_frei`, `finale`, `spiel_ende`. Dadurch sind `tests/drehbuch.test.js` Nr. 93 und 97 rot (sonst kein roter Test). Neue Felder gibt es nicht.
**K35 Akt 4, offene Fragen an den Auftraggeber:** (1) Blatt 7 hat nur zwei Stücke (der Trepak hat im Katalog nur zwei Takte, die Prüfung verlangt lückenlose Takte): einverstanden, oder soll die Klangwerkstatt einen längeren Ausschnitt liefern? (2) Soll das Mittippen der Trepak-Probe (Stück C) das neue Notenspiel werden, sobald es steht? (3) Das Kind sitzt in der Loge (Vorschlag), die Loge ist ein Gespräch ohne Figur: Soll sie ein eigener Raum mit eigenem Bild werden? (4) Reicht ein Programmzettel aus acht Tippstellen, oder soll die Ansicht eine Auswahlseite bauen? (5) Fakten siehe Bericht „Fakten prüfen“.
**Plakat (Auftrag vom 17.12.2026), an die Ansicht, Feldnamen in `raeume.js`:** (1) `RAEUME.theater_aussen.bilder[i].bildfolge` am Raumzustand des losen Plakats (`wenn blatt2_suche`, `nicht plakat_ab`): `{bild:'img/anim/plakat-ecke-theater.webp',bilder:8,px:[750,451.67,44,44],folge:[0,1,0,1,0],takt:160,pause:2200}`; `px` sind Pixel des Raumbilds 1280×714 (links, oben, Breite, Höhe), `takt` Millisekunden je Bild, `pause` Millisekunden nach der Folge. (2) `plakatwand.plakat.einrollen:{px:[440,146,400,510],fetzen:[645,408]}`: Fläche des Papiers und Stelle des Notenstücks dahinter (Bildpixel); das Einrollen setzt `plakat_ab`, das Stück fällt, Pip hebt es auf. (3) `plakatwand.fetzen.bildfolge:{bild:'img/anim/pip-fetzen.webp',bilder:8,folge:[0,1,2,3,4,5,6,7],takt:125,pause:0}`: Pip mit dem Stück am Ort `fetzen` (ohne `px`); Pip gibt das Stück erst nach der richtigen Antwort. `GEGENSTAENDE.plakat.schau` hat nur noch `bild` (der Text steht im Bild). Die Datenprüfung kennt die Felder (`pruefeBildfolge`, `einrollen` nur an einem Gegenstand, `fetzen` innerhalb von `px`).
**Plakat, an die Integration:** `tools/drehbuch.js` kennt `bildfolge` und `einrollen` nicht (Meldung „Unbekanntes Feld: RAEUME.theater_aussen.bilder[1].bildfolge“ im Drehbuchtest und in `pruefe:drehbuch:streng`); ebenso Sprecherkürzel R, F, C in `sperrgrund` (darum sprechen dort Pip).
**K31e, an die Ansicht:** `ende3b` hat `vorspiel` auf dem Klavier und endet mit `akt_ende:3`; Akt 3 ist nicht freigegeben (Abschluss zeigen, nicht eintreten). Die Celesta (`instrumentenbauer.celesta`, `spielbar`) ist nur zum Anhören und Spielen; `instrumentenbauer.vorhang` nutzt `vorspiel` mit `instrument:'celesta'` und `'harfe'`.
**K28 (Akt 2), an medien:** (1) Musiker im Probensaal: Das Orchester sitzt links vor dem Bild; eine kleine Gruppe Musiker (Geigen, Flöten) als Figur oder im Raumbild
macht die Hören-Orte `orchester` und `floeten` sichtbar (bis dahin ein Zeichen). (2) Der Kontrabass des Bühnenbauers steht nicht im Bild der Halle; ein großer, alter
Kontrabass an der Wand (oder als Gegenstand neben der Tasche) wäre schön. (3) Kleine Bilder für die Requisiten (Zuckerstangen aus Holz, Bonbons aus Papier) und die
Notenstücke von Blatt 3 und 4 (Leiste). (4) Kinderfiguren Warja, Kolja, Sonja und die Kulissenkarten sind geliefert, danke.
**K28, an die Klangwerkstatt:** `zeiten.json` der Rohrflöten auf die 19 Katalognoten (Takte 3 bis 6) zuschneiden (zugesagt); Einzeltöne des Kontrabasses für `vorspiel`
(Lage zwei Oktaven unter dem Katalog, die Melodien liegen dann von cis2 bis b3); Schneeflockenwalzer bleibt offen.
**K28, an die Integration:** Sprecher G (Dirigent), H (Händlerin), Z (Bühnenbauer), W (Warja), N (Kolja), S (Sonja) in `WHO`/`FIG`.
**Strang ansicht (A13), Schnittstellen aus `welt.js`:**
- Beim Laden eines Spielstands zuerst `z=WELT.migriere(z)` (gibt ein neues Objekt zurück, ändert den alten Stand nicht). Alte Stände außerhalb des Foyers ohne `pip_da` bekommen so Vorwissen und Stadtplan, sonst kämen sie nie aus ihrem Raum; seit K18 auch `zehn_uhr` und die Flaggen der Anlaufstelle (gleicher Aufruf, keine neue Schnittstelle).
- **K18, neue Flaggen (reine Daten, keine neue Schnittstelle):** `zehn_uhr` (Fund am Marktstand, öffnet die Bürotür im Foyer), `blatt_ganz` (gesetzt von `WELT.kombinieren` beim Zusammensetzen der Hälften), `tsch_blatt1` (Gespräch im Arbeitszimmer, öffnet das Klavier). Die Ansicht muss nichts davon lesen. Der Browser-Durchlauf (`tests/e2e/prototyp.spec.js`) braucht die neue Reihenfolge: Anfangsszene im Foyer, Stadtplan, Markt (Marktstand), zurück ins Foyer, Büro (Kalender, Schublade, Papierkorb), Hälften kombinieren, Arbeitszimmer, Tschaikowski „Ich habe etwas gefunden!“ und „Ich höre mich um!“, alle drei Melodien gehört (Drehorgel, Spieluhr, Musikdose), dann Klavier (passt: Blumenwalzer) und Notenpult. Die Bürotür im Foyer ist vor dem Marktstand gesperrt (Sperrgrund der Erzählerin).
- Beim Betreten eines Raums und nach dem Laden `WELT.eintritt(z,R)` aufrufen; liefert es eine Ort-id, diesen Ort sofort auslösen (im Foyer die Anfangsszene, solange `pip_da` fehlt).
- Orte nur zeigen, wenn `WELT.sichtbar(z,o)` gilt (Tschaikowski im Foyer verschwindet nach der Szene, die übrigen Orte des Foyers erscheinen erst danach). `pip_da` kommt erst mit der letzten Antwort der Szene; die Figur Tschaikowskis blendet die Ansicht aber schon aus, sobald das Gespräch den Knoten `stolpern` erreicht (er eilt davon, Pip erscheint).
- Figuren: Orte mit `figur:'<name>'` zeigen das Bild `img/fig/<name>.webp`, mit dem Fußpunkt `x,y` auf dem Boden, Höhe `hoehe` (falls gesetzt), antippbar wie ein Ort.
- Klick ohne Ort: `WELT.leer(z,LEER)` (`{art:'leerklick',lines}`), Pip spricht dort erst ab `pip_da`.
- Pip-Knopf: `WELT.hinweis(z,R,KOMBI,Math.random,PIP_WARTE)` genau einmal je Antippen. Ergebnis mit `wartet:true`: Pip stupst nur (keine höhere Stufe). Den Pip-Knopf erst zeigen, wenn `pip_da` gesetzt ist; den Notizbuch-Knopf erst mit `nb_da`; den Stadtplan (Kartenzugang) erst mit `hat_karte`.
- Stadtplan in der Leiste: Der Gegenstand `karte` kommt mit der Antwort „Kann ich Ihnen helfen?“ in die Tasche, also vor den Zeilen „Hier ist ein Stadtplan“. Die Datenstruktur kennt `gibt` nur an Antworten, nicht an Knoten. Die Ansicht zeigt den Stadtplan in der Leiste deshalb erst, wenn die Zeilen des Knotens `karte` gelesen sind.
- Notizbuch: Einträge mit `tipp:true` (aus `WELT.notizbuch`, Feld `tipp`) sichtbar als „Tipp“ kennzeichnen; ihr Text beginnt mit der Quelle („Der Drehorgelspieler hat erzählt: …“).
- Gesprächsknoten mit gelesenem Wissen liefern `wiederholt:true` und den kurzen `verweis` statt der vollen Zeilen; die Antworten bleiben gleich.
- Bestehend: Ergebnis von `ausloesen` bei Orten mit Zustand `{art, lines, reaktion, wissen, verweis}`; mit `wissen` nach der letzten Zeile `WELT.gelesen(z, wissen)` (bei Abbruch nicht). Gespräche: `WELT.knoten`, `WELT.waehle`, nach jeder Antwort speichern. Karte: `art:'karte'` (`von`), `WELT.karteWeg`, `WELT.reise`, `WELT.stationVon`. Hören: `art:'hoeren'` (`melodie`, `erstmals`, `lines`). Versteck: `art:'versteck'` (`lohn`, `wissen`, `wiederholt`), `WELT.nussknacker`. Nach jedem Antippen den Zustand `z` auswerten (`tasche`, `blaetter`, `erledigt`), nicht nur das Ergebnis.

**K19, Schnittstellen für A16 (reine Daten und zwei Funktionen, keine Regeländerung):**
- `o.flaeche` (optional, an Orten): Liste von Rechtecken `[x1,y1,x2,y2]` in Szeneneinheiten; als zusätzliche Tippfläche des Orts zeichnen (unsichtbar, beim Schalter „Tippstellen zeigen“ sichtbar). Regel: **andere Orte gehen vor** (ihre Tippstellen liegen über der Fläche). `x,y` bleiben Laufziel und Ankerpunkt.
- Stadtplan in der Leiste (`hat_karte`, kein Gespräch, keine Szene, kein Rätsel): `const o=WELT.karteHier(RAEUME,W.z)`; ist es ein Ort, genau wie ein Tipp auf diesen Ort behandeln (`ausloesen` mit `o.id`, Laufen und Karte wie beim Ausgang); ist es `null`, `WELT.karteDrinnen(W.z,KARTE_DRINNEN)` sprechen (`{art:'drinnen',lines}`, Pip erst ab `pip_da`) und speichern. `karteDrinnen` nimmt den Vorrat als Argument wie `WELT.leer(z,LEER)`.
- `RAEUME[raum].massstab` (Standard 1): Faktor für alle Figuren des Raums (Kind, Pip, Erwachsene ohne `hoehe`), also `skala(y)*massstab`. Kein Ort trägt mehr `hoehe`.
- Erwachsene: `PROPORTION.ERWACHSEN` (1.22) in `ansicht.js` ist das einzige Verhältnis Erwachsener zu Kind; real sind es etwa 1,75 m zu 1,375 m = 1,27. Wunsch: 1.27.
- Bildausschnitt (K19d): Es gilt die Abbildung der Ansicht (`slice`, x = (Pixel − 640)/7,14 + 80). Alle Lagen in `raeume.js` sind darauf umgerechnet. Geänderte Eingänge:
  Markt `start` 60 → 58; Büro `strasse` 100 → 102, `tuer` 112 → 116; Arbeitszimmer `tuer` 40 → 35; Buchladen `tuer` 28 → 22; Foyer `eingang` 24 → 17, `buero` 96 → 98;
  vor dem Theater `strasse` 20 → 13, `tuer` 117 → 121; vor dem Buchladen `strasse` 136 → 143, `tuer` 101 → 104 (y jeweils gleich). Die Wege enden jetzt bei 8 bis 20 und 144 bis 152.

**K30, für die Ansicht:**
- Raumbild: `WELT.raumBild(z,RAEUME,raum)` statt `RAEUME[raum].bild` (erste passende Zeile aus `bilder`, sonst `bild`); nach jeder Handlung neu fragen, denn eine Probe
  beginnt oder endet mit einer Flagge. Orchestergraben: `orchestergraben-probe.jpg` während der Proben (bis `auftrag2`; mit `buehnenbild_steht` bis `blatt4_benannt`),
  Zuschauerraum: `zuschauerraum-probe.jpg` mit `buehnenbild_steht` bis `akt2_ende`.
- Übergang in Akt 2 jetzt an der blau-goldenen Tür (`foyer.zuschauerraum`, `akt_ende:1`); die Rundbogentür `foyer.ballettsaal` öffnet mit `auftrag2`.
- Eine Melodie mit `vorlaeufig:true` hat noch keine Noten und Klänge (derzeit keine; der Schneeflockenwalzer hat seit dem Nachtrag K30 Noten).

**B19, für die Ansicht (Weg in die Tiefe, `zuschauerraum`; Wunsch 2 von K31, Satz zur Bühne ist schon angeglichen, Test in `raeume-akt2.test.js`):**
- Raumfeld `tiefe:{gang:[[80,95],[80,80]],yUnten:95,massUnten:1.2,yOben:80,massOben:0.6}`. `gang`: Punktfolge von unten nach oben (y wird kleiner), der erste Punkt liegt auf dem `weg` des Raums.
  Dort tritt die Figur vom Weg in den Gang und geht ihn hinauf (Rückansicht `img/spieler/maedchen-rueck.webp`, `junge-rueck.webp`, `img/fig/pip-rueck.webp`; die Dateien liegen in den Zweigen `ansicht` und `medien`, noch nicht in `kern`).
  `WELT.massstabBei(R,raum,y)` liefert den Maßstab auf der Höhe y (linear zwischen `massUnten` bei `yUnten` und `massOben` bei `yOben`, außerhalb begrenzt; ohne `tiefe` der `massstab` des Raums, Standard 1).
  Prüfung: `massUnten` ist der `massstab` des Raums, `massOben` kleiner (Grenzen 0.6 bis 2.2, darum endet der Gang bei 0.6), keine Nahansicht. Kein anderer Raum hat eine `tiefe`.

**K31a, für die Ansicht (Akt 3, Freigabe-Schnitt):**
- `WELT.freigabe(z,AKTE,{entwurf})` setzt `z.frei` (letzter lückenlos freigegebener Akt) und gehört nach `WELT.neu`/`migriere` beim Laden; mit `entwurf:true` fällt die Grenze weg. Ohne `z.frei` gilt alles (Tests, Suchlauf).
  Ort, Station und Bedingungen (`zeige`, `probe`, `eintritt`) mit `akt:n` gibt es erst bei `z.frei>=n`. Eine Station mit `akt` und `spaeter` ist gesperrt mit dieser Auskunft (`WELT.stationen`, `reise`).
- `WELT.knoten(...).optionen[i].akt_ende`: die Ansicht prüft vor dem Wählen, ob der nächste Akt freigegeben ist.
- Neue Figurenbilder (liegen vor): `iwanow`, `wirt`, `teedame`, `matrose`, `hafenarbeiter`, `instrumentenbauer`, `musiker`, `schiffsjunge`, `wirtssohn`, `teetochter` (siehe `FIGUREN` und `docs/medien.md`).
- Neue Klangfassungen: `klarinette`, `gitarre` (Menschen am Ort); noch keine Dateien, die Ansicht fällt auf `ausschnitt` zurück.

**K31c und Klänge, für die Ansicht (Akt 3):**
- Orte im Ballettsaal wechseln mit Flaggen: `kolja` (gesund) und `bank` (Bank mit Schuhen) sind ab `kolja_aus` weg, dafür `kolja_bank` (Figur `kolja-bank`, `FIGUREN` 0.66, sitzt auf der Bank) und das gewählte Kind `ersatz_wirtssohn`, `ersatz_teetochter` oder `ersatz_schiffsjunge` (Figuren `wirtssohn`, `teetochter`, `schiffsjunge`, 0.82; an Koljas altem Platz). `WELT.sichtbar` und `WELT.raumBild` nach jeder Handlung neu fragen, `WELT.eintritt` löst Iwanow (Unfall) und Kolja (Stück C) beim Betreten aus.
- Die Ersatzkinder in Kaffeehaus, Teestube und Hafen sind Gesprächspartner; ihre Knoten `fehl` und `trifft` tragen `takt:{melodie:'chinesisch',fassung}` (Teestube `floete`, sonst `summen`): die Ansicht spielt die Melodie und zeigt das Mittippen mit den Zählzeiten (Zielkreis, sobald es ihn gibt); bewertet wird nicht, die Entscheidung (das zuletzt besuchte Kind trifft) steht in den Daten (`probiert_<id>`, `ersatz_gefunden`).
- Fassungen mit neuen Namen: `floete`, `floete-pizzicato`, `klarinette`, `hafen`, `celesta` (zusätzlich zu den alten). Wo eine einzelne Figur spielt (Hören-Ort mit `figur`), steht nur eine Solofassung; die Ansicht fällt auf `ausschnitt` zurück, solange eine Datei fehlt (Chinesischer Tanz: `vorlaeufig`, Rückfall `nk/chinesisch`).
- Chinesischer Tanz: 7 Noten als 2/2 in doppelten Notenwerten (Blatt 5 zeigt vier Takte, die Marke läuft an `zeiten.json` entlang, Eintrag i gehört zur Note i); Arabisch 14 Noten (7 Takte 3/4), Spanisch 13 Noten (kein Blatt).

**K33d, für die Ansicht (B11, das lose Plakat; betrifft auch `tests/e2e/akt1.spec.js`: der Weg zu Stück C von Blatt 2 hat sich geändert):**
- **Nahansicht:** `RAEUME[raum].nah===true` (heute nur `plakatwand`) ist ein Raum wie jeder andere (Raumbild über `WELT.raumBild`, Orte, Flächen, `ausloesen`,
  Pip-Knopf, Leerklicks), aber **ohne Figuren und ohne Laufen**: Kind und Pip nicht zeichnen, ein Tipp löst den Ort sofort aus, kein Maßstab (`massstab` fehlt).
  Betreten und Verlassen sind gewöhnliche Ausgänge (`theater_aussen.plakat_lose` hinein, `plakatwand.zurueck` hinaus zum Eingang `plakat`); die Ansicht darf das als
  Heranholen statt als Raumwechsel zeigen (erkennbar an `RAEUME[r.raum].nah`). `WELT.karteHier` liefert in einer Nahansicht deren Ausgang (der Stadtplan führt erst zurück).
- **Ablauf:** Tipp auf `plakat` mit leerer Hand: `{art:'gegenstand',gibt:'plakat',lines,folgt:'fetzen'}` (mit einem Gegenstand in der Hand wie überall `passt_nicht`).
  **`folgt`** (neu, an Gegenständen und an Rätseln mit `choice`, `code`, `hear`; bei Rätseln im Ergebnis von `WELT.geloest`): Nach den Zeilen löst die Ansicht den
  genannten Ort desselben Raums aus, als hätte das Kind ihn angetippt (wie die Kette bei `eintritt`). Hier: nach dem Einrollen Pips Frage (`fetzen`, Rätsel `choice`
  mit vier Antworten, die richtige zuerst in den Daten, `why` bei einer falschen), nach der Lösung `folgt:'zurueck'`, also zurück auf den Platz. Ohne `folgt` in der
  Ansicht bleibt alles spielbar (das Kind tippt den Ort selbst an). Raumbild danach neu fragen: Tafel leer (`plakatwand-leer.jpg`, `aussen-theater-ohne-plakat.jpg`).
- **Plakat ansehen:** `WELT.gegenstand(...,'plakat')` trägt zusätzlich `schau:{bild,oben:[…],unten:[…]}`: das flache Plakat (`img/gegenstaende/plakat.jpg`, 720×922) groß zeigen
  und die Zeilen in das leere Band oben (y 0 bis etwa 80 von 922) und unten (ab etwa 842) setzen, die erste Zeile jeweils größer. `taschenInhalt` liefert `bild`
  (`img/gegenstaende/plakat-rolle.webp`) für das Zeichen in der Tasche; andere Gegenstände haben weiter nur `e`.
- **Laden:** wie bisher `WELT.migriere(z,KATALOG)`; Stände mit der alten Frage bekommen das Plakat und die neuen Merker (kein zweites Stück C).

**K34, für die Ansicht (ersetzt `VORSPIEL_MS` und `FIGUR_FAKTOR` in `ansicht.js`):**
- **Tempo eines Vorspiels:** `WELT.vorspielTempo(v)` liefert die Millisekunden je Einheit der Katalognoten (`v.tempo`, sonst 180); `v` ist das `vorspiel` aus
  `WELT.knoten(...)` oder aus einem Paar von `WELT.zuordnung(...)`. Der Schneeflockenwalzer (Kulisse Wald) trägt `tempo:125`.
- **Größe der Figuren:** `FIGUREN` aus `raeume.js` (`{<figur>:{groesse}}`, Faktor gegen einen stehenden Erwachsenen, ohne Eintrag 1): Höhe einer Figur =
  `skala(y,massstab)*PROPORTION.ERWACHSEN*((FIGUREN[name]||{}).groesse||1)`, `name` aus `WELT.figurBild`. Die Größe hängt am Bild, nicht am Ort (die Bilder sind alle
  620 Pixel hoch, die Menschen darauf nicht): `korrepetitor` 0.85 (sitzt), `warja`, `kolja`, `sonja` 0.82 (so groß wie das Spielkind, 1/1,22; **bisher zeichnet die
  Ansicht sie so groß wie Erwachsene**), `buehnenbauer-bass` 1.07 (die Schnecke ragt über den Kopf); mit Akt 3 kommen `kolja-bank` (0,8 eines stehenden Kindes) und die
  Ersatzkinder dazu. Das alte Feld `hoehe` am Ort (feste Höhe in Einheiten) bleibt erlaubt, kein Ort nutzt es.
- **B17, Figur beim Vorspielen:** `WELT.figurBild(o,v)` gibt den Namen des Bilds (`img/fig/<name>.webp`): ohne `v` die gewöhnliche Figur `o.figur`; mit einem laufenden
  Vorspiel `v` die Figur aus `o.figurVorspiel[v.instrument]`, wenn der Ort eine hat. Regel für die Ansicht: Solange in einem Raum ein Vorspiel klingt (Knoten mit `vorspiel`
  oder das Hören eines Paars am Rätsel `zuordnen`), jede Figur des Raums mit `WELT.figurBild(o,v)` zeichnen, danach wieder mit `WELT.figurBild(o)`. Heute:
  `buehnenbau.buehnenbauer` mit `figurVorspiel:{kontrabass:'buehnenbauer-bass'}` (Knoten `brummen` und die vier Kulissen an `buehnenbau.stimmung`). Fußpunkt und Lage
  bleiben (`WELT.figurLage`). `pruefung.js`: nur mit `figur`, das Instrument ist ein Melodieinstrument, und im selben Raum spielt jemand darauf vor.
- **Ballettsaal:** neue Lagen der Kinder (Warja 74/90, Kolja 94/88, Sonja 114/90); die Bank (Anker 48/66) ist frei.

**K33, für die Ansicht:**
- **B1, Übergang:** Die alten Felder bleiben eine Version lang: `notizbuch().melodien[].spielbarMit`/`mittippenMit` und `notizbuch().instrumente` (künftig nur Instrumentenkunde).
  Umstellen muss die Ansicht: beim Laden `WELT.migriere(z,KATALOG)` (mit Katalog), Instrumente aus der Tasche in die Hand nehmen und `WELT.spieleMit(z,KATALOG)` spielen
  (`{art:'spielen',instrument,spielart:'melodie'|'mittippen',melodien:[{id,name|null,takt,noten}]}`, sonst `{art:'ungueltig'}`), `zeigt:'tasche'` öffnet die Tasche, der
  Kontrabass im Orchestergraben ist ein Spielort wie das Klavier (`WELT.spielen`). Danach entfallen `spielbarMit` und `mittippenMit`.
- **B15:** keine Änderung nötig. Ein gefundener Nussknacker ist nicht mehr `WELT.sichtbar` (wie jeder unsichtbare Ort nicht zeichnen); `ausloesen` meldet `{art:'unsichtbar'}`.
- **B16, Aufgabenbuch** (statt der Seite „Fragen“): `WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE,{entwurf})` liefert
  `{haupt:[{id,akt,text,status:'offen'|'erledigt',teil?:{hat,von},ende?}], neben:{nussknacker,instrumente,stuecke}, fortschritt:{anteil,haupt:{erledigt,gesamt},gewichte}}`.
  `haupt` steht in der Reihenfolge, in der das Kind davon erfährt; nur Bekanntes, Erledigtes bleibt stehen. `teil` gibt es beim Schritt „Stücke finden“: die Ansicht hängt
  „(hat von von)“ an den Text. `ende:true` ist der Auftrag des Akts (erst mit dem Aktende erledigt; z. B. als Überschrift zeigen). Je Nebenaufgabe
  `{gefunden,vorhanden,je:{<akt>:{gefunden,vorhanden}},liste}`: Nussknacker `liste:[{raum,fundort,akt}]` (fundort ist der Raumtitel), Instrumente `[{id,name,akt}]`,
  Stücke `[{id,name|null,akt}]` (Name erst, wenn das Kind ihn kennt). `fortschritt.anteil` (0 bis 1, auf drei Stellen): 0,7 Hauptaufgaben (erledigte durch alle der Akte, auch
  noch unbekannte, damit der Anteil nie zurückgeht) und je 0,1 Nussknacker, Instrumente, Stücke (gefunden durch vorhanden); ob Zahlen oder nur der Anteil gezeigt werden,
  entscheidet der Auftraggeber. Nur freigegebene Akte; `{entwurf:true}` zeigt auch Akt 2 (Entwicklungsstand). `notizbuch().fragen` bleibt als leere Liste bis zur Umstellung.

**K32, für die Ansicht (Befunde aus Version 15):**
- **B4, schon gestellte Fragen:** keine neue Schnittstelle. `WELT.knoten(z,R,id,kid).optionen` lässt Fragen weg, deren Antwort das Kind schon ganz gehört hat; die Ansicht
  zeigt wie bisher genau diese Liste (mit `i` für `WELT.waehle`). Gehört ist ein Knoten, sobald das Kind darin eine Antwort wählt (`WELT.waehle` merkt es in
  `z.gesehen['<raum.ort>']` als `'k:<knoten>'`; also nach jeder Antwort speichern, wie bisher). Regel: Eine Antwort mit `weiter` verschwindet, wenn sie nichts Neues setzt
  oder gibt, keinen Akt beendet, nicht `immer:true` trägt (Wiederhol-Wunsch) und ihr Zielknoten gehört ist, sein Wissen gelesen, ohne `takt`/`vorspiel`, und jede seiner
  Antworten wieder verschwinden würde. Nie verschwinden: Abschiede (`ende`), der Weg zurück zu einem Startknoten, die letzte Antwort eines Knotens; bliebe keine Frage
  übrig, bleibt die erste der Form halber. Gespräche, Suchlauf (8770 Zustände) und alte Stände ändern sich dadurch nicht.
- **B8, versteckte Orte:** `WELT.versteckt(o)` ist wahr für jeden Nussknacker (`art:'versteck'`) und jeden Ort mit `versteckt:true` (derzeit nur die Nussknacker).
  Solche Orte nie anzeigen: kein Tippkreis, keine Fläche bei „Tippstellen zeigen“, nicht in der Tastaturfolge, nicht beim Laufen mit den Pfeiltasten. Antippen geht weiter.
  `pruefung.js`: `versteckt` ist `true` oder fehlt, ein versteckter Ort hat keine `flaeche`.
- **B14, Lage der Figur je Zustand:** `WELT.figurLage(z,o)` gibt `{x,y}` oder `{x,y,bis}` (erste passende Zeile aus `o.figurBei:[{wenn,nicht,x,y,bis}]`, sonst `x,y` des Orts).
  Die Figur steht mit dem Fußpunkt bei `x,y`; mit `bis` zeichnet die Ansicht sie nur oberhalb von `bis` (darunter verdeckt sie der Tresen) und läuft zum Sprechen an die
  Lage aus `figurLage`. Buchhändler: ab `blatt2_suche` bei (84, 84), `bis:71`, sonst vorn bei (54, 88).

**K30, vollständige Schnittstellen für A24 (Darstellung von Akt 2):**
- **Raum-Ids:** `probensaal` gibt es nicht mehr. Akt 2 spielt in `ballettsaal` (Bild `ballettsaal.jpg`, Maßstab 1.4, Eingang `tuer` [46,92]), `zuschauerraum`
  (`zuschauerraum.jpg`, 1.2, Eingänge `tuer` [58,95], `graben` [62,95]) und `orchestergraben` (`orchestergraben.jpg`, 1.3, Eingang `treppe` [24,93]); dazu wie in K28
  `suesswaren_aussen`, `suesswaren`, `buehnenbau_aussen`, `buehnenbau`. Alle drei Theaterräume gehören zur Station `theater` (`KARTE.raumStation`).
- **Wege:** Foyer → `foyer.zuschauerraum` (blau-goldene Tür, Ausgang mit `braucht:['akt1_ende']`, `akt_ende:1`, `uebergang`) → Zuschauerraum → `zuschauerraum.graben`
  (Ausgang zur Treppe) → Orchestergraben; zurück über `orchestergraben.treppe` und `zuschauerraum.tuer`. Foyer → `foyer.ballettsaal` (Rundbogentür, öffnet mit `auftrag2`).
- **Raumbild je Zustand:** immer `WELT.raumBild(z,RAEUME)` (oder mit drittem Argument `raum`), nie `RAEUME[raum].bild`; nach jeder Handlung neu fragen.
- **Eintritt:** Im Orchestergraben löst `WELT.eintritt` nacheinander `orchester` (Probe der Streicher), `dirigent_auftakt` (geführt, `gefuehrt:true`, kein Beenden)
  und nach den Kulissen `floeten` aus.
- **Musik je Raum:** `RAEUME[raum].musik` ist `'orchester'`, `'klavier'` oder fehlt. Die Ansicht muss nichts davon lesen (die Prüfung sichert die Daten); sie darf es für
  Geräusche oder ein Symbol nutzen.
- **Figuren:** `ballettsaal.korrepetitor` ist `art:'figur'` mit `figur:'korrepetitor'` (bisher hatten nur Gespräche und Hören-Orte ein Figurenbild). Die Ansicht zeichnet
  `o.figur` schon unabhängig von der Art (ansicht.js `figurSvg`). Er sitzt im Profil nach rechts auf einem Hocker, etwa 0,85 der Höhe eines stehenden Erwachsenen:
  Wunsch an die Ansicht, sitzende Figuren kleiner zu zeichnen (z. B. eine Tabelle Figur → Höhenfaktor), sonst ist er so groß wie ein Stehender. Antippen: `reaktionen`.
- **Hören-Orte als Probe:** `probe:{wenn,nicht,pause}`; außerhalb der Bedingung liefert `ausloesen` `{art:'pause',lines}`.
- **Kulissen:** `buehnenbau.stimmung` (Rätselart `zuordnen`) spielt je Paar ein `vorspiel` auf dem Kontrabass (Einzeltöne, `lage` des Instruments); der Wald (`k_wald`)
  spielt `schneeflocken` (34 Töne, `takt:'3/2'`, letzte Dauer 12 = punktierte Ganze; die Melodie hat kein Blatt, kein `ausschnitt`, kein `klang`).
  **Wunsch Tempo:** Im Originaltempo dauert eine Einheit (Sechzehntel des Originals) nur 69 ms, gezupft verwischt das. `vorspiel` kennt kein Tempo; bitte den Schneeflockenwalzer
  langsamer zupfen, etwa 125 ms je Einheit (Viertel des Originals = 120, wie die Hörprobe der Klangwerkstatt, Abschnitt 1). Gilt das Tempo der Ansicht für alle Vorspiele, genügt
  eine Ausnahme für `schneeflocken`; sonst kann `vorspiel` ein Feld `tempo` bekommen (Wunsch an kern).
- **Gegenüber K28/K29 geändert:** Raum `probensaal` → `ballettsaal`, `zuschauerraum`, `orchestergraben` (Orte: `orchester`, `floeten`, `dirigent_auftakt`, `dirigent`,
  `pult` im Graben, `probe2` im Zuschauerraum); Übergang in Akt 2 an `foyer.zuschauerraum` statt an `foyer.probensaal`; neue Felder `bilder` und `musik` am Raum;
  `WELT.raumBild`; `vorlaeufig`/`ohneBlatt` an Melodien. `WELT.migriere` hängt alte Stände um (Raum, `erledigt`, `nuss:probensaal`, Position).

**K29, für die Ansicht:**
- Pips Hilfe: `WELT.hinweis(z,RAEUME,KOMBI,Math.random,PIP_WARTE,KARTE)`, neues sechstes Argument `KARTE` (optional; ohne sie gilt jeder Raum mit Kartenausgang als
  erreichbar, dann kann der Weg-Hinweis eine gesperrte Station nennen). Gibt es im Raum nichts mehr zu tun, ist das Ergebnis wie bisher `{text,stufe}` mit den Zeilen
  `weiter` des Zielraums (Stufe 1 „Hier bist du fertig. Schau einmal auf den Stadtplan.“, Stufe 2 die Richtung, Stufe 3 der Raum) und zusätzlich `weiter:{raum,ort}`
  (die Ansicht darf den Ort auf der Karte oder im Raum zeigen). Nie mehr `null` vor dem Ziel; „Hier gibt es gerade nichts mehr zu tun“ entfällt.
- Stationen mit `braucht` und `sperrgrund` (Süßwaren, Bühnenbau bis `auftrag2`): `WELT.stationen` meldet sie `gesperrt` mit `lines`, `WELT.reise` wie bei Hafen.
- Szene „Ende von Akt n“: `AKTE[n-1]` hat `titel` und `ausblick` (ein bis zwei Zeilen), `BLAETTER_GESAMT` (8) aus `raeume.js`: „zwei von acht Notenblättern“.
  Die Zeilen von `ausblick` und `weiter` sind Entwürfe ohne Aufnahme (die von `weiter` zählen zu den Texten ihres Raums).

**K28d, für A24 (Ende von Akt 2, Stationen von Akt 3, Ausschnitt):**
- Ende von Akt 2: Mit vier Blättern beginnt Tschaikowskis Gespräch mit `ende2` (Wissen `akt2`); die Antwort „Auf zum Hafen!“ setzt `akt2_ende` und meldet in
  `WELT.waehle` `akt_ende:2` (Abschluss von Akt 2 zeigen).
- Stationen: `WELT.stationen(z,KARTE)` liefert die sichtbaren Stationen `{id,name,x,y,gesperrt,lines}`. Hafen und Instrumentenbauer erscheinen mit `akt2_ende` und sind
  gesperrt; `WELT.reise` zu ihnen meldet `{ok:false,gesperrt:true,lines}` (die Auskunft sprechen, auf der Karte bleiben). Die Karte zeichnet nur, was `stationen` liefert.
- Ausschnitt: `AKTE` aus `raeume.js` (`[{akt,titel,ziel,freigegeben,ausblick}]`). Tippt das Kind einen Ausgang mit `akt_ende:n` und ist der Akt n+1 nicht freigegeben, ruft die
  Ansicht `ausloesen` nicht auf, sondern zeigt nur den Abschluss von Akt n (`uebergang`) und bleibt im Raum. Heute: Akt 2 ist nicht freigegeben, der veröffentlichte
  Ausschnitt endet also wie bisher nach Akt 1 an der Rundbogentür. `ZIEL` ist jetzt das Ziel von Akt 2 (vier Blätter), `ZIEL_AKT1` das von Akt 1.

**K28c, für A24 (Zuordnen, Probe mit Klängen):**
- Zuordnen: Tippen liefert `{art:'raetsel',raetsel}` mit `raetsel.zuordnen`. `WELT.zuordnung(z,RAEUME,id,Math.random)` → `{frage,paare:[{id,text,bild,vorspiel}],antworten:[{id,text}]}`
  (Antworten gemischt); `WELT.ordneZu(z,RAEUME,id,{paarId:antwortId})` → `falsch` mit `stimmt` je Paar (ändert nichts) oder `richtig` (wie `geloest`). Bei der Stimmung
  spielt die Ansicht je Kulisse ihr `vorspiel` (Kontrabass, Einzeltöne) und zeigt die Bildkarte.
- Auswahlfrage mit `klaenge:[{melodie,fassung}]`: die Ansicht spielt die Klänge nacheinander (Probe mit Bühnenbild: Marsch, dann Rohrflöten im Orchester) und zeigt dann die Auswahl.
- Probe beim Betreten nach der Katastrophe: `eintritt` löst die Flötenprobe aus (Hören-Ort `floeten`, Fassung `floeten`).

**K28b, für A24 (Dirigentenpult, Klangstäbe, vorspiel):**
- Dirigentenpult: Tippen liefert `{art:'raetsel',raetsel}` mit `raetsel.dirigieren`. `WELT.dirigieren(z,RAEUME,id,KATALOG)` → `{melodie,fassung,klang,regler:{tempo,laut},start,
  durchgang,durchgaenge,auftrag,geloest}`; die Ansicht zeigt zwei Regler (Stufen als Wörter), spielt `klang` (Orchester, Probe) und ändert dabei Tempo und Lautstärke,
  dann `WELT.dirigiere(z,RAEUME,id,{tempo,laut})` → `noch` (Zeilen je Abweichung, `passt`), `weiter` (nächster Auftrag) oder `richtig` (Lohn wie `geloest`). Kein Scheitern.
- Klangstäbe: `WELT.karten` liefert je Karte `ton`, `klang` (`audio/spiel/glockenspiel/<ton>.mp3`) und `laenge` statt `bild`; die Ansicht zeichnet Stäbe nach Länge,
  spielt beim Antippen den Ton und legt mit `WELT.lege` wie bei den Bildkarten.
- `WELT.knoten` meldet `vorspiel:{instrument,melodie}`: jemand spielt die Melodie auf diesem Instrument (Einzeltöne, Lage des Instruments); beim Bühnenbauer der Kontrabass.
- Großes Instrument: `KATALOG.instrumente.kontrabass.gross:true` (passt nicht in die Tasche; im Notizbuch normal spielbar).

**K28a, für A24 (Akt 2: Übergang, Probe beim Betreten, neue Räume):**
- Aktübergang: Die Rundbogentür im Foyer ist ein Ausgang. Beim ersten Durchgehen trägt das Ergebnis von `ausloesen` `akt_ende:1` und `lines` (Übergang): Abschluss von
  Akt 1 zeigen, die Zeilen sprechen, dann den Probensaal betreten. Danach ist es eine gewöhnliche Tür.
- Kette beim Betreten: `eintritt` kann jetzt auch einen Hören-Ort nennen. Nach einem ausgelösten Ort, der kein Gespräch ist, fragt die Ansicht `WELT.eintritt` noch
  einmal und löst den nächsten aus (im Probensaal: erst die Probe `orchester`, dann der geführte `dirigent_auftakt`). Nur ein anderer Ort als zuvor, sonst Schluss.
- Probe: `{art:'pause',ort,melodie,lines}` in der Pause; sonst wie jeder Hören-Ort, mit `fassung` (hier `streicher`, die Probe der Streicher).
- Neue Sprecherkürzel (Strang Integration, `WHO`/`FIG`): G Dirigent (`dirigent`), H Händlerin (`haendlerin`), Z Bühnenbauer (`buehnenbauer`), W Warja (`warja`),
  N Kolja (`kolja`), S Sonja (`sonja`). Kolja fällt in Akt 3 aus (vorgemerkt: er träumt beim Tanzen und stolpert fast).
- Ausschnitt bis Akt 1: `AKTE` (Etappe d) sagt, welche Akte freigegeben sind; ist Akt 2 nicht freigegeben, zeigt die Ansicht an der Rundbogentür nur den Abschluss.

**K27, für A23 (Geschenk und Taktspiel):**
- Gespräch mit dem Drehorgelspieler: `WELT.knoten(z,RAEUME,'spieler','drehen')` trägt `takt:{melodie:'marsch',fassung:'drehorgel'}`. Die Ansicht spielt beim Knoten den Marsch
  in dieser Fassung (`KATALOG.melodien.marsch.klang.drehorgel`) und zeigt, sobald es das gibt, dort das Mittippen als kleines Taktspiel (Zählzeiten aus `zeiten.json`), ohne
  Scheitern: Die Antwort „Gern geschehen!“ steht immer da und schenkt die Flöte. Danach trägt der Knoten `geschenk` `zeigt:'notizbuch:instrumente'` (wie das Versteck mit
  einem Instrument): Notizbuch auf der Seite der Instrumente öffnen oder den Knopf leuchten lassen.

**K26, für A22 und A23 (Klänge an ihrem Ort, Instrumente, Klavier, Probe):**
- Notizbuch: `WELT.notizbuch(z,KATALOG,RAEUME).melodien[i]` = `{id,name,titel,summen,takt,noten,spielbarMit,mittippenMit}`. Kein `ausschnitt` mehr, darum zeigt
  `zeigtAnhoeren` keinen Anhören-Knopf; Summen wie bisher über `summen` (`audio/<summen>.mp3`). Im Notizbuch gibt es keinen Klang eines Orts (Drehorgel, Spieluhr,
  Klavier, Orchester). `spielbarMit` (Melodieinstrumente, `art:'melodie'`) und `mittippenMit` (Schlagwerk, `art:'schlag'`) je `[{id,name}]`, nur gesammelte
  (`instrument:<id>`) und nur bei benannten Melodien; in Akt 1 die Querflöte bzw. Triangel und Tamburin. `instrumente[i]` trägt jetzt `art`.
- Melodieinstrumente im Katalog: `lage` (Oktavversatz gegen die Katalognoten; Flöte +1, Klavier 0) und `umfang` ([tief, hoch]; Flöte c5 bis c7). Die Ansicht spielt Note `n`
  als `n` plus `12·lage` Halbtöne; `pruefung.js` sichert, dass jede Katalogmelodie dann im Umfang liegt. Ein Instrument mit `ort` (das Klavier, `arbeitszimmer.klavier`)
  bleibt dort, hat kein Bild und erscheint nie im Notizbuch.
- Klavier bei Tschaikowski: Der Ort `klavier` trägt `spielbar:'klavier'`. Beim Tippen zuerst wie bisher `ausloesen` (Reaktion: vor Blatt 1 der Verweis aufs Pult,
  danach „Noch einmal …? Gern!“ mit `spielt`), danach bietet die Ansicht „Selbst spielen“ an, sobald `WELT.spielen(z,RAEUME,'klavier',KATALOG).melodien` nicht leer ist.
  `spielen` liefert `{art:'spielen',ort,instrument:'klavier',melodien:[{id,name,takt,noten,lines}]}` (alle gehörten und benannten Melodien in Katalogreihenfolge), `lines`
  spricht Tschaikowski nach dem Spielen. `spielen` ändert nichts (kein Fortschritt, im Suchlauf ohne Wirkung). Das Vorspielen bleibt auf die Blätter am Pult beschränkt.
- Hören-Ort als Probe (ab Akt 2, in Akt 1 noch keiner): `ausloesen` liefert in der Pause `{art:'pause',ort,melodie,lines}` (nur die Zeilen sprechen, keine Musik, nichts wird
  gehört); sonst wie jeder Hören-Ort `{art:'hoeren',…}` mit der Fassung des Orts (dort darf es `orchester` sein).
- Rückfallklang: `KATALOG.melodien[m].ausschnitt` zeigt jetzt auf die Fassung des Hören-Orts (`gehoertAls`), nicht mehr aufs Orchester; `klangQuellen` bleibt unverändert richtig.

**K24, für A22 (Blatt 2, Rätsel „Reihenfolge“, Aktende):**
- Rätsel „Reihenfolge“: `ausloesen` auf den Ort liefert wie jedes Rätsel `{art:'raetsel',raetsel,ort}` mit `raetsel.reihenfolge`. Dann `WELT.karten(z,RAEUME,id,Math.random)` →
  `{art:'reihenfolge',ort,frage,karten:[{id,bild,text}],geloest}` (gemischt, nie schon richtig; `bild` unter `img/karten/`, fehlt es, eine Platzhalterkarte mit `text`).
  Das Kind legt die Karten (Ziehen, Antippen und Platz wählen, Tastatur); „Fertig“ ruft `WELT.lege(z,RAEUME,id,[ids von links nach rechts])`:
  `{art:'falsch',lines,stimmt:[…]}` (Zeilen sprechen, kein Tadel, die Karten bleiben liegen; `stimmt` je Platz, wenn die Ansicht richtige Plätze zeigen will),
  `{art:'richtig',lines,gibt,blatt,wissen}` (wie `geloest`: sprechen, dann `WELT.gelesen` bei `wissen`), sonst `ungueltig`, `gesperrt` oder `leer`. Speichern.
  Die alte Art `order` (Texte, `app.js`) bleibt für die bisherige Reise.
- Rätsel `choice` am losen Plakat (`theater_aussen.plakat2`) wie bisher über `choice` aus `app.js` (falsch: `why`).
- Mehrere Blätter: Je Blatt ein Notenpult-Ort an derselben Stelle (`notenpult` für Blatt 1, `notenpult2` für Blatt 2), nie zugleich sichtbar (`zeige`); die Ansicht zeichnet
  wie bisher nur sichtbare Orte und tippt den sichtbaren an (Schnittstelle von K20 und K23 unverändert). Welche Blätter auf dem Pult liegen, sagt `WELT.notenblaetter`
  (`wo.art==='pult'`): dort sichtbar zeichnen, auch wenn ihr eigener Pult-Ort unsichtbar ist. Neu in `KOMBI`: `b2` mit drei Stücken (Zusammensetzen wie K20).
- Tschaikowski: Nach Blatt 1 beginnt sein Gespräch mit `blatt2` (auch beim Betreten des Arbeitszimmers über `WELT.eintritt`), nach Blatt 2 mit `ende1`.
  „Ich habe etwas gefunden!“ führt in `fund` mit je Blatt einer Antwort „Ein ganzes Notenblatt!“ (Blatt 2: `gefunden2`).
- Aktende: Die Tür zum Probensaal (`foyer.probensaal`) liefert nach `akt1_ende` eine Reaktion mit `akt_ende:1`: Zeilen sprechen, danach den Abschluss von Akt 1 zeigen
  (Ausblick, das Spiel bleibt offen). `WELT.waehle` kann ebenfalls `akt_ende` melden (heute an keiner Antwort genutzt).

**K23, Tasche und Hand (für A20). Alles DOM-frei in `welt.js`; `HAND_SAETZE` aus `raeume.js`:**
- Zustand: `z.hand` (eine id aus `z.tasche` oder `null`). `WELT.nimm(z,id,GEGENSTAENDE)` → `{ok:true,hand}` oder `{ok:false}` (nicht in der Tasche oder mit `knopf`, der Stadtplan);
  `WELT.zurueck(z)` leert die Hand. Die Hand wird von selbst leer, wenn ihr Gegenstand verbraucht oder abgegeben ist. Danach speichern.
- Tippen auf einen Ort: `WELT.ausloesen(z,RAEUME,id,undefined,Math.random,HAND_SAETZE)` (kein `benutzt` mehr übergeben: die Hand gilt). Neue Ergebnisse:
  `{art:'passt_nicht',gegenstand,lines}` (Gegenstand bleibt in der Hand, sprechen, nichts sonst; Ausgänge ohne `mit` und Gespräche verhalten sich mit voller Hand wie sonst);
  `{art:'gesperrt',…,hatGegenstand:true,lines}` (ein Gegenstand der Tasche würde helfen: statt des Sperrgrunds `lines` sprechen und die Tasche wackeln lassen);
  ein erfolgreiches Ergebnis mit `abgelegt:<id>` (der Gegenstand ist abgegeben: aus Tasche und Hand verschwunden, zum Beispiel das Blatt liegt jetzt auf dem Pult).
- Fenster der Tasche: `WELT.taschenInhalt(z,GEGENSTAENDE,KOMBI,KATALOG)` → `{anzahl,hand,gegenstaende:[{id,name,e,bild,inHand,aktionen}]}`; `aktionen` aus
  `{art:'ansehen'}` (→ `WELT.gegenstand`), `{art:'hand'}`/`{art:'zurueck'}` (→ `nimm`/`zurueck`), `{art:'zusammensetzen',blatt,vollstaendig}` (→ Zusammensetzen wie K20),
  `{art:'summen',melodie}` (Summen-Fassung `KATALOG.melodien[melodie].klang.summen`). `anzahl` für den Knopf („Tasche, 2 Gegenstände“); der Stadtplan ist nicht darin.
- Notizbuch, Seite „Notenblätter“: `WELT.notenblaetter(z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE)` → `[{id,melodie,wo,noten,summen,benannt}]`, `wo` ist
  `{art:'stuecke',anzahl,gesamt}`, `{art:'tasche'}` oder `{art:'pult',raum,ort}`; `noten` und `summen` wie bei `WELT.gegenstand` (Summen auch, wenn das Blatt auf dem Pult liegt).
- Pult: Nach dem Gespräch legt das Kind das Blatt mit der Hand aufs Pult (erster Tipp mit dem Blatt in der Hand: `{art:'raetsel',…,abgelegt:'notenblatt'}`), danach
  läuft der Ablauf wie in K20 (`WELT.pult`, `WELT.benenne`), auch bei späteren Tipps ohne Hand.
- Beispiel: Schublade lösen → Schlüssel in der Tasche (Pip hat beim ersten Fund die Tasche erklärt) → Tipp auf die Tür: `gesperrt`, `hatGegenstand`, „Vielleicht hilft etwas aus
  deiner Tasche.“ → Tasche öffnen, Schlüssel „In die Hand nehmen“ (`nimm`) → Tipp auf die Tür: `ausgang`, `abgelegt:'schluessel'`, Hand leer, man steht im Arbeitszimmer.
  Blatt zusammensetzen, Tschaikowski zeigen („Gern!“) → Blatt in die Hand → Tipp aufs Pult: `raetsel`, `abgelegt:'notenblatt'` → summen, vorspielen, benennen.
- Klangzeiten (zur Kenntnis aus medien ed0016c): `audio/stuecke/zeiten.json`, Schlüssel ist der Pfad relativ zu `audio/stuecke/`, also
  `KATALOG.melodien[m].klang[fassung]` ohne das Präfix `audio/stuecke/`. Die Drehorgel spielt jetzt `klang.drehorgel` (`fassung:'drehorgel'`).

**K22b und K22c, für die Ansicht (A19):**
- Türen: Jeder Ausgang und jede verschlossene Tür des Foyers hat `fuehrt` (wohin, kurz, zum Beispiel „Büro“, „Probensaal“, „Stadt“); als Beschriftung nutzbar.
  Türen haben `flaeche` über dem Türblatt (Regel wie bei K19: andere Orte gehen vor). Sperrtexte nennen `fuehrt` und wann es geht (prüft `pruefung.js`).
- Versteck mit Instrument: Ergebnis trägt `zeigt:'notizbuch:instrumente'` (Notizbuch auf der Seite Instrumente öffnen oder den Knopf aufleuchten lassen);
  `WELT.notizbuch(..).instrumente[i].klang` ist der Klang (`audio/instr/<id>.mp3`).
- Gesprächsknoten mit `leuchtet:['pip']` (heute `tsch_anfang.notiz`, Pip sagt „tipp mich einfach an“): den Pip-Knopf einmal aufleuchten lassen; `WELT.knoten` meldet `leuchtet`.
  Ein Tipp auf die Pip-Figur ruft dieselbe Hilfe wie der Knopf (`WELT.hinweis`).
- Tschaikowskis Rat: Das Ergebnis von `WELT.ausloesen` auf sein Gespräch kann `rat:{reihe,stufe,lines}` tragen; dann zuerst `rat.lines` sprechen, danach wie gewohnt den Startknoten.
  Nach jedem Gespräch speichern (Zähler in `zaehler`).
- Zweites Stück: Die Zeile steht schon in `lines` des Funds (nichts zu tun).

**K22a, Klänge (für die Ansicht):**
- Am Hören-Ort `KATALOG.melodien[o.melodie].klang[o.fassung||'orchester']` spielen, bei fehlender Datei Rückfall auf `audio/<ausschnitt>.mp3`. Spieluhr und Musikdose haben
  `fassung:'spieluhr'`, die Drehorgel seit K23 `drehorgel`. `ausschnitt` (seit K26 nur Rückfall, nicht im Notizbuch) ist die Fassung des Hören-Orts, `summen` die Summen-Fassung, beide unter `audio/stuecke/`;
  die Ansicht baut wie bisher `audio/<pfad>.mp3`. Am Pult `pult().summen.klang` und `pult().vorspielen.klang` (unverändert). `audio/nk/` nutzt nur noch die alte Reise.
- Walzer und Zuckerfee beginnen in `orchester` und `klavier` mit vier Takten Einleitung, in `spieluhr` und `summen` sofort (gewollt).

**K21, für die Ansicht:**
- `o.gefuehrt===true` an einem Gespräch (heute nur `foyer.tsch_anfang`): kein „Gespräch beenden“ und kein Escape anbieten. Jeder Knoten führt ohne Bedingung zu einem Ende
  (prüft `pruefung.js`). Wiedereinstieg nach Neuladen oder Zurück wie bisher über `WELT.eintritt`.
- Geänderte Eingänge (y gleich): Büro `strasse` 102 → 115; Arbeitszimmer `tuer` 35 → 30 (Pip rechts); Buchladen `tuer` 22 → 28; Foyer `eingang` 17 → 24, `buero` 98 → 112;
  vor dem Theater `strasse` 13 → 37, `tuer` 121 → 136; vor dem Buchladen `strasse` 143 → 133, `tuer` 104 → 120. Der Test „verdecken weder Kind noch Pip“ nimmt die Maße
  aus `ansicht.js` (`PROPORTION.HELD_BASIS`, Pip 7,9 bis 14 neben der Mitte, `pipLinks`); ändert die Ansicht diese Maße, bitte melden.
- Tschaikowski im Arbeitszimmer: „Ich habe etwas gefunden!“ führt jetzt in den Knoten `fund` (Browser-Durchlauf: dort „Ein ganzes Notenblatt!“ wählen, dann „Gern!“).

**K20, Schnittstellen für A17 (Ablauf am Notenpult, Ansicht der Gegenstände, Zusammensetzen). Alles DOM-frei in `welt.js`, `KAT` ist `KATALOG`:**
- **Pult, Einstieg:** Tipp aufs Notenpult wie bisher mit `WELT.ausloesen(z,R,'notenpult')`. Ergebnis:
  `{art:'gespraech',ort:'tsch',knoten:'gefunden',von:'notenpult'}` (ganzes Blatt, noch nicht gezeigt: das Gespräch mit dem Ort `r.ort` führen, Tschaikowski steht ja im Raum),
  `{art:'gesperrt',sperrgrund}` (kein ganzes Blatt) oder `{art:'raetsel',raetsel,ort:'notenpult'}` (gezeigt) oder `{art:'leer'}` (schon benannt).
- **Pult, Schritte:** `const p=WELT.pult(z,R,'notenpult',KAT)` liefert
  `{art:'pult',ort,melodie,nachhoeren,geloest,summen:{lines,klang},vorspielen:{lines,klang},frage:{lines,optionen:[{id,text}]},noten:{takt,noten}}`.
  Ablauf: `summen.lines` sprechen, `summen.klang` abspielen (Summen-Fassung; `null`: bisheriger Klang `audio/<summen>.mp3`), Notenbild aus `noten` zeigen;
  dann `vorspielen.lines`, `vorspielen.klang` (Klavier-Fassung; `null`: `audio/<ausschnitt>.mp3`); dann `frage.lines` und die Knöpfe `frage.optionen`
  (Namen, die das Kind kennt, in Katalogreihenfolge, dann `nochmal`, `spaeter`). `nachhoeren:true`: Das Notizbuch darf während der Frage Melodien abspielen.
- **Pult, Antwort:** `WELT.benenne(z,R,'notenpult',KAT,id)` liefert
  `{art:'nochmal',lines,klang}` (sprechen, Klavier-Fassung noch einmal, Frage wieder zeigen),
  `{art:'spaeter',lines}` (sprechen, Ablauf schließen; das Blatt bleibt auf dem Pult, nächster Tipp beginnt wieder mit `pult`),
  `{art:'falsch',vergleich,klang,lines}` (die Klavier-Fassung des genannten Stücks spielen, `lines` sprechen, Frage wieder zeigen, kein Tadel),
  `{art:'richtig',lines,blatt,wissen}` (sprechen, danach `WELT.gelesen(z,wissen)`; Blatt `b1` liegt jetzt in `z.blaetter`, Ziel erreicht),
  `{art:'ungueltig'}`, `{art:'gesperrt'}` oder `{art:'leer'}` (nichts tun). Nach jeder Antwort speichern.
- **Klavier:** Tipp wie ein Ort mit Reaktionen; trägt das Ergebnis `spielt:'walzer'`, nach den Zeilen `KAT.melodien.walzer.klang.klavier` spielen.
- **Klänge:** `KAT.melodien[id].klang` mit `summen`, `klavier`, `spieluhr` (Pfade unter `audio/stuecke/`, liefert medien). Fehlt eine Datei, den bisherigen Klang nehmen.
- **Gegenstand ansehen:** `WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KAT,id)` liefert `null` (Stadtplan: draußen die Karte, sonst `karteDrinnen`) oder
  `{art:'gegenstand',id,name,e,lines,noten,summen}`; `noten` ist `null` oder `{melodie,takt,takte:[von,bis],noten,schluessel,taktangabe,schluss,riss:{links,rechts}}`
  (Notenbild mit Schlüssel, Taktangabe, Schlussstrich und Risskanten); `summen` ist die Melodie-id, sobald der Knopf „Summen“ erscheinen soll (sonst `null`).
- **Zusammensetzen:** Tippt das Kind zwei Stücke an, liefert `WELT.kombinieren` `{ok:false,zusammensetzen:'b1',vollstaendig}`; bei `vollstaendig:true` das Rätsel öffnen
  (sonst sagen, dass noch ein Stück fehlt). `WELT.auslage(KOMBI,'b1',Math.random)` gibt die Ausgangslage `[{gegenstand,drehung}]` von links nach rechts (nie gelöst),
  `WELT.teile(k)` die Stücke, `GEGENSTAENDE`/`WELT.gegenstand` je Stück das Notenbild. Das Kind ordnet und dreht (0 oder 180); bei jeder Änderung
  `WELT.lageRichtig(KOMBI,'b1',lage)` prüfen, bei `true` `WELT.zusammensetzen(z,KOMBI,'b1',lage)` (`{ok:true,ergibt,lines}`: sprechen, speichern). Die Lage nicht speichern.
  Pips Hilfe kommt wie bisher über `WELT.hinweis` (die Reihe der Kombination, sobald alle Stücke in der Tasche sind).
- **Beispiel:** Blatt zusammengesetzt → Tipp aufs Pult → Gespräch `tsch.gefunden` („Leg es auf das Notenpult …“, Antwort „Gern!“ setzt `tsch_blatt1`) → Tipp aufs Pult →
  `pult`: summen, vorspielen, Frage [Marsch, Bitte noch einmal vorspielen., Ich weiß es noch nicht.] → „Marsch“ → `falsch` (Marsch zum Vergleich) → „Ich weiß es noch nicht.“ →
  `spaeter` → Spieluhr im Büro („Blumenwalzer“, `kennt:walzer`) → zurück, Tipp aufs Pult → Frage [Marsch, Blumenwalzer, …] → „Blumenwalzer“ → `richtig` (Lob, `blatt1`, Blatt 1 auf dem Pult).
- **Weggefallen:** Rätsel `passt` am Klavier (die Art bleibt in `pruefung.js` erlaubt), `klavier_gespielt` (nur noch in `migriere`), Kombinieren der Hälften durch Antippen.

**Klangwerkstatt (künftiger Strang klang):** Drehorgel-Fassung des Marschs geliefert (ed0016c, seit K23 im Katalog).

**Strang medien (K24, erledigt mit 31aedf5): acht Bildkarten** `img/karten/<id>.webp` im Stil der Spielwelt (quer oder quadratisch, einheitlich), Vorlage je Karte:
- `g_bescherung`: Weihnachtsabend in einer Wohnstube um 1890, ein geschmückter Tannenbaum mit Kerzen, Kinder packen Geschenke aus.
- `g_nussknacker`: Der Pate Droßelmeier, ein älterer Herr mit schwarzer Augenklappe und Umhang, überreicht einem Mädchen (Clara) einen hölzernen Nussknacker.
- `g_mitternacht`: Nachts unter dem Weihnachtsbaum, eine Uhr zeigt Mitternacht: Der Nussknacker mit Säbel kämpft gegen den Mäusekönig mit Krone.
- `g_prinz`: Ein junger Prinz und Clara gehen Hand in Hand durch einen verschneiten Tannenwald, Schneeflocken tanzen.
- `l_wotkinsk`: Ein kleiner Junge lauscht staunend einem großen Orchestrion (einer mechanischen Orgel) in einem Wohnhaus in Wotkinsk.
- `l_rubinstein`: Ein junger Mann am Klavier im Unterricht, sein Lehrer Anton Rubinstein mit wilder Haarmähne zeigt auf die Noten.
- `l_ballette`: Tschaikowski als Erwachsener am Schreibtisch mit Notenblättern, darüber kleine Bilder eines Schwans und eines schlafenden Schlosses (Schwanensee, Dornröschen).
- `l_auftrag`: Ein vornehmer Herr im Frack (der Leiter der Theater) überreicht Tschaikowski einen Brief, auf dem Tisch steht ein Nussknacker.
Der Kurztext der Karte (`text`) bleibt Bildbeschreibung für Screenreader und Platzhalter; ein Test prüft, dass jede Datei da ist.

**Klangwerkstatt (K24, Zeiten erledigt mit dac77a3):** Die Katalogmelodie des Marschs hat jetzt vier Takte (14 Noten: Takt 3 und 4 wiederholen Takt 1 und 2). `audio/stuecke/zeiten.json` muss für alle
Marsch-Dateien (`orchester`, `klavier`, `spieluhr`, `summen`, `drehorgel`) die Einträge `melodie` für 14 statt 7 Katalognoten liefern. Die Zuckerfee hat im Katalog
zwei Takte: genug für ein Blatt aus zwei Stücken, für drei oder vier Stücke muss sie verlängert werden (Abschrift der Klangwerkstatt). Der Walzer hat drei Takte (Blatt 1, zwei Stücke).

**Strang medien (K20, erledigt mit 0538ae0):** Klangfassungen aus der Klangwerkstatt nach `audio/stuecke/<melodie>/`: `marsch-summen-1-16.mp3`, `marsch-klavier-1-16.mp3`, `marsch-spieluhr-1-16.mp3`,
`walzer-summen-38-60.mp3`, `walzer-klavier-34-60.mp3`, `walzer-spieluhr-38-60.mp3`, `zuckerfee-summen-5-16.mp3`, `zuckerfee-klavier-1-16.mp3`, `zuckerfee-spieluhr-5-16.mp3`
(Quelle `craft-out/klangwerkstatt/audio/stuecke/`, Herkunft und Lizenzen der Klänge in `index.json` dort; bis dahin steht der Test auf `todo`).

**Strang medien (K19d):** Im gezeigten Ausschnitt abgeschnitten: die rechte Tür im Büro (etwa zur Hälfte, Klinke sichtbar, reicht zum Tippen), die linke Tür im Arbeitszimmer samt Treppe (nur etwa 6 Einheiten sichtbar; der Ausgang liegt auf der Stufe, Wunsch: Bild so beschneiden oder neu erzeugen, dass Tür und Stufe sichtbar sind), die blaue Tür rechts im Foyer (etwa zur Hälfte, reicht vorerst).

**Strang medien:** (Summen-Dateien geliefert, seit K22a unter `audio/stuecke/`.) Szenenbilder müssen zeigen, was die Tippstellen versprechen (Tür im Büro rechts, Papierkorb unten links, Notenpult am Klavier, Musikdose auf dem Regal im Buchladen). Aufnahmen der Texte erst nach Freigabe (`fertig:true`).

**Auftraggeber (Integration Z):** `strang/kern` mit `strang/ansicht` (A13) zusammenführen; Sprecher G, H, Z, W, N, S in `FIG` (`app.js`) und `WHO` (`data.js`) eintragen (B und D stehen dort seit Version 13); `?v=` von `welt.js` und `raeume.js` in `index.html` hochzählen; `npm run paket` (`paket.json` und `sw.js` nicht von Hand mischen); danach `npm run pruefe:paket` und `npm run test:e2e`.

## Faktenprüfung Akt 4

Stand 2026-12-17, gegen `docs/recherche/2026-12-17-lexikon-klexikon-bilder-fakten.md` (R = Recherche; „Instrumentenkunde“ = Allgemeinwissen, in der Recherche nicht belegt, bleibt stehen). Räume: Orchestergraben (ORG), Zuschauerraum (ZUS), Arbeitszimmer (ARB), Ballettsaal (BAL), Probebühne (PRO), Kulissenlager (KUL), Loge (LOG), Wissen im Katalog (KAT).

| Raum | Aussage | Einordnung | Quelle |
|---|---|---|---|
| LOG, KAT `urauffuehrung` | Uraufführung am 18. Dezember 1892 im Mariinski-Theater in Sankt Petersburg („im Dezember“) | belegt (EBSCO nennt den 17. Dezember: Widerspruch um einen Tag) | R, belegte Aussagen, 1. Punkt |
| LOG, KAT `urauffuehrung` | „Zuerst gefiel das Ballett nicht allen.“ | unbelegt, entfernt | R: nichts dazu |
| LOG, KAT `urauffuehrung` | „Heute spielt man es jedes Jahr zu Weihnachten auf der ganzen Welt.“ | unbelegt, entschärft zu „Heute führt man es vielerorts zur Weihnachtszeit auf.“ | offen |
| LOG | acht Stücke in der Reihenfolge Ouvertüre, Marsch, Arabisch, Chinesisch, Trepak, Rohrflöten, Blumenwalzer, Zuckerfee („in der Reihenfolge des Balletts“) | belegt | R, Reihenfolge im Ballett (en.wikipedia The_Nutcracker_Suite) |
| LOG | Tschaikowski verbeugt sich, Applaus, Mäusekönig am Kronleuchter, „Du sitzt neben Tschaikowski“ | Spielhandlung (erfunden, nicht als Tatsache gesagt) | - |
| ARB 7, BAL, KAT `blatt7` | Der Trepak ist ein russischer Tanz | belegt (Suite: „Russischer Tanz (Trepak)“) | R, acht Sätze der Suite |
| ARB 7, KAT `blatt7` | Trepak schnell, laut, stampfend, wird immer schneller | Musikbeschreibung, nicht in R belegt | offen |
| ARB 7, KAT `blatt7` | „In vielen Aufführungen tanzen dazu Zuckerstangen.“ | nicht in R belegt, schon mit „in vielen Aufführungen“ gedämpft, unverändert | offen |
| KUL k4 | „Marzipan tanzt in vielen Aufführungen beim Tanz der Rohrflöten“ | nicht in R belegt, gedämpft, unverändert | offen |
| KUL k4 | „Die Schokolade aus Spanien“ als Herkunft | ungenau (Kakao kam über Spanien, der Spanische Tanz gehört zur Schokolade), geändert zu „zur Schokolade gehört der Spanische Tanz“ (falsch und Hinweis). Gleicher Satz im Ballettsaal (BAL tafel, Akt 2, veröffentlicht) bleibt, Hinweis an den Auftraggeber | offen |
| KUL k4 | Tee aus China, Kaffee aus Arabien | Allgemeinwissen, nicht in R belegt | offen |
| KUL k2, ARB | Handlung: Weihnachtsabend, Pate Droßelmeier schenkt Clara den Nussknacker, Kampf um Mitternacht, Prinz und Reise durch den Wald | Vorlage belegt (Hoffmann 1816, Dumas 1844, Petipas Libretto); Einzelheiten der Handlung nicht in R | R, belegte Aussagen, 3. Punkt |
| KUL k9, KAT | Vor dem Nussknacker schrieb Tschaikowski Schwanensee und Dornröschen | belegt (Schwanensee 1877, Dornröschen 1890; Klexikon nennt nur „zwei Ballette“, Nussknacker und Schwanensee) | R, Schwanensee, Dornröschen, Tschaikowski |
| KUL k3, ORG dirigent_auftakt | In der Ouvertüre pausieren Celli und Kontrabässe | Instrumentenkunde, nicht in der Recherche belegt | - |
| ORG dirigent | Die Oboe spielt ein a, danach stimmt sich das Orchester | belegt | R, Zusatzfrage b (en.wikipedia Oboe) |
| ORG dirigent, `sitzen`, KAT `sitzordnung`, KUL k7 | Streicher vorn beim Dirigenten, dahinter Holz, Blech, ganz hinten Schlagwerk | belegt für Streicher vorn und Bläser dahinter (Klexikon), Blech und Schlagwerk hinten nur Suchtext; Sitzordnung ist Brauch, nicht fest | R, Zusatzfrage c |
| ORG `sitzen`, KAT `sitzordnung` | „Jede Familie hat ihren festen Platz“ / „hat jede Familie ihren Platz“ | widerspricht R („Brauch, nicht fest“), geändert zu „meistens“ | R, Zusatzfrage c |
| ORG `sitzen`, KAT `sitzordnung` | Leise Instrumente vorn, laute hinten, damit sie die leisen nicht übertönen | Instrumentenkunde, nicht in der Recherche belegt | - |
| ORG dirigent, KAT `familien` | Vier Familien: Streicher, Holzbläser, Blechbläser, Schlagwerk; Harfe und Celesta kommen dazu | Instrumentenkunde, nicht in der Recherche belegt | - |
| ORG koffer, solisten | Geige gestrichen, Klarinette Holz, Trompete Blech, Pauke geschlagen; Flöte hell, Kontrabass tief, Harfe weich, Glockenspiel hell | Instrumentenkunde, nicht in der Recherche belegt | - |
| ORG dirigent | Iwanow ist Ballettmeister und denkt die Tänze aus, übt mit den Kindern | Choreografie durch Iwanow belegt (er vollendete sie), „Ballettmeister“ und Proben mit Kindern nicht in R | R, Petipa und Iwanow (teils) |
| ORG orchester_trepak | „Ein Instrument nach dem anderen setzt ein.“ | Beschreibung der eigenen Aufnahme, nicht der Quelle | offen |
| PRO, KAT `celesta_bau`, KUL k8, celesta | Celesta: Tasten, Hämmerchen, Klangplättchen aus Stahl über Holzkästchen, lange tiefer, kurze höher, klingt zart wie Glas | Instrumentenkunde, nicht in der Recherche belegt | - |
| PRO, BAL warja | Celesta im Tanz der Zuckerfee; Zuckerfee zart, Celesta „spielt die Melodie“ | belegt (Celesta in der Variation der Zuckerfee) | R, Celesta |
| PRO, KUL | Celesta aus Paris, Kiste aus Paris | Spielhandlung; Paris belegt als Ort der Erfindung (Mustel 1886), Entdeckung durch Tschaikowski 1891 nur im Suchtext | R, Celesta |
| PRO `neu` | „Der Instrumentenbauer könnte ein neues gießen“ (Stahlplättchen) | unbelegt, ungenau, geändert zu „anfertigen“ | - |
| PRO | Instrumentenbauer nahm die Frontplatte ab, Hämmerchen und Metallstreifen auf dem Tuch | Spielhandlung / Instrumentenkunde | - |
| PRO, KAT `probebuehne`, KAT `lager` | Auf der Probebühne üben Künstler, im Kulissenlager warten Kulissen an Seilen | Theaterkunde, nicht in der Recherche belegt | - |
| KAT `orchestergraben` | Orchester sitzt in einem tieferen Raum vor der Bühne | Theaterkunde, nicht in der Recherche belegt | - |
| LOG prog1 bis prog8 | Kurzbeschreibungen (Geigen wie Schnee, Marsch, Arabisch wie Schlaflied, Chinesisch hoch und hüpfend, Rohrflöten wie Vögel, Walzer, Zuckerfee glitzert) | Musikbeschreibung, nicht in der Recherche belegt | - |
| KUL k6, ARB 8, BAL | Arabischer Tanz mit Klarinette (Aufnahme `klarinette`) | Instrumentenkunde, die genaue Besetzung ist nicht in R | offen |
| ORG, ZUS, KUL | Orte, Titel, Kronleuchter, Kristalle, Mäusekönig und Kinder | Spielwelt | - |

Zahlen: belegt 9 Zeilen, Instrumentenkunde/Theaterkunde (nicht belegt, bleibt) 11, entfernt oder geändert 5 (Satz „Zuerst gefiel …“, „jedes Jahr … auf der ganzen Welt“, „festen Platz“ in zwei Texten, „gießen“, „Schokolade aus Spanien“), offen 8.

## Notizen
- K33d, Belege (abgerufen 16.12.2026):
  - „Coppélia“ in Sankt Petersburg vor Dezember 1892: The Marius Petipa Society, https://petipasociety.com/coppelia/ : Petipas Fassung hatte am 7. Dezember 1884
    (25. November nach altem Kalender) im Kaiserlichen Bolschoi-Kamenny-Theater Premiere, zur Benefizvorstellung von Warwara Nikitina (Swanilda), mit Pawel Gerdt
    und Timofei Stukolkin; 1894 wurde sie an den Kaiserlichen Theatern wieder aufgenommen. Dasselbe Datum und Haus nennt das Mariinski-Theater,
    https://www.mariinsky.ru/en/news1/2024/july/10 . Uraufführung in Paris am 25. Mai 1870, Petipas Fassung 1884: https://en.wikipedia.org/wiki/Coppélia .
    **Nicht belegt** ist, dass das Stück zwischen 1886 und 1892 im Mariinski-Theater selbst lief (das Ballett zog erst 1886 dorthin). Pip sagt darum nur
    „In Sankt Petersburg wurde es auch getanzt“, nicht „hier im Theater“ und nicht „so oft gehört“; das Zusatzwissen sagt „seit 1884“.
  - Tschaikowski und Delibes: Tchaikovsky Research, https://en.tchaikovsky-research.net/pages/Delibes : Brief 681 an Sergei Tanejew vom 7./19. Dezember 1877 über
    „Sylvia“ („What charm, what gracefulness, what melodic, rhythmic, and harmonic richness!“; hätte er die Musik früher gekannt, hätte er den Schwanensee nicht
    geschrieben); Brief 724 vom 11./23. Januar 1878: „I don't know Coppélia“; Brief 4298 von 1891: Delibes sei sein Liebling unter den französischen Komponisten.
    Im Spiel darum nur: Er schätzte die Ballettmusik von Delibes und schrieb 1877 begeistert über „Sylvia“ an einen Freund. Keine Aussage, er habe „Coppélia“ gespielt.
  - Text des Plakats: Titel und „Ballett in zwei Akten“ wie am großen Plakat (Wissen `mariinski`); Mariinski-Theater, 18. Dezember 1892 (heutiger Kalender, wie im
    ganzen Spiel; nach altem Kalender der 6. Dezember, `STATUS.md`). Die Zeile „Musik vom Komponisten von Schwanensee und Dornröschen“ ist ein erfundener Werbesatz
    (Schwanensee 1877 in Moskau, Dornröschen 1890 im Mariinski-Theater), kein Zitat eines echten Plakats.
- K33d, Entscheidungen im Ablauf (dem Auftraggeber vorzulegen): (1) Reihenfolge wie im Entwurf: erst einrollen, dann fällt der Fetzen, Pip hebt ihn auf, liest das
  Plakat und fragt; **er gibt den Fetzen erst nach der Antwort her** (die Frage ist also kein Tor vor dem Einrollen, aber auch nicht zu überspringen; ohne Scheitern).
  (2) Die Nahansicht ist ein eigener Raum mit `nah:true`, keine neue Datenform am Ort: Die Ansicht zeichnet ihn mit allem, was sie hat, und lässt nur die Figuren weg.
  (3) Verlässt das Kind die Nahansicht zwischen Einrollen und Antwort, bleibt der Weg hinein offen, bis Pip den Fetzen hergegeben hat.
- K28, Belege (nachgetragen in K29):
  - Ouvertüre ohne Celli und Kontrabässe: IMSLP 263374 (PMLP03607), „The Nutcracker Suite, Op. 71a“, LilyPond-Satz von 2016 (`klangbibliothek/IMSLP263374-PMLP03607-The_Nutcracker_Suite.pdf`
    im Hauptordner). PDF-Seite 1, „I. Overture miniature“: Besetzung Flute I und II, Piccolo, Oboe I und II, Clarinet I und II in B, Bassoon I und II, Horn I und II in F,
    Triangle, Violin I, Violin II, Viola; auf den Seiten 1 bis 21 (die ganze Ouvertüre) steht kein Violoncello und kein Kontrabass, die tiefsten Streicher sind die Bratschen
    (Vla.); ab Seite 22 („II. Characteristic Dances“, der Marsch) erscheint der Kontrabass (Cb.). Die Abschrift der Klangwerkstatt
    (`craft-out/klangwerkstatt/klang/stuecke/ouverture.json`, Takte 1 bis 32) hat die Stimmen Violinen I und II, Bratschen, Flöten, Oboen, Klarinetten, ebenfalls ohne
    Celli und Kontrabässe. Der Satz „die tiefsten Streicher haben Pause“ stimmt also; Fagotte spielen mit, darum heißt es nicht „keine tiefen Instrumente“.
  - Rohrflöten und Marzipan: en.wikipedia.org/wiki/The_Nutcracker (abgerufen 16.12.2026): Rollen im zweiten Akt „French mirliton players (Marzipan)“, im Verzeichnis der
    Nummern der russische Titel „Танец пастушков (Датский марципан)“; flutetunes.com/tunes.php?id=283 nennt als andere Titel „Dance of the Reed-Flutes“ und „Marzipan“.
    Die Seite des Hollywood Bowl (theford.com/musicdb/pieces/4951) nennt nur „Dance of the Mirlitons, also known as the Dance of the Reed Pipes“, kein Marzipan; sie taugt
    nicht als Beleg. Darum vorsichtig: „in vielen Aufführungen tanzt Marzipan“.
  - Schokolade, Kaffee, Tee: Programm des Kaiserlichen Balletts 1892 (Wikipedia, ebenda): „Chocolat – Danse espagnole“, „Café – Danse arabe“, „Thé – Danse chinoise“,
    „Danse des mirlitons“.
- K29, Abweichung vom Entwurf (dem Auftraggeber vorzulegen): An den Klangstäben des Glockenspiels ordnet das Kind nur; das Nachspielen einer kurzen Tonfolge (Entwurf Akt 2,
  Stück B) entfällt vorerst (so mit dem Koordinator abgesprochen).
- K29, B2 vorbereitet (nur Aufwand, keine Daten geändert): Ein `vorspiel` mit eigener Tonfolge statt einer Katalogmelodie, zum Beispiel
  `vorspiel:{instrument:'kontrabass',noten:[['d4',2],['a3',2],…],takt:'3/4'}`, braucht in `welt.js` nichts (die Knoten und Paare geben `vorspiel` unverändert weiter),
  in `pruefung.js` eine Prüfung der Noten (Ton, Dauer, ganze Takte, im Umfang des Instruments mit seiner Lage; die Prüfungen gibt es schon für den Katalog) und in der
  Ansicht dieselbe Abspielfunktion wie für eine Katalogmelodie (Einzeltöne des Instruments). Etwa eine Stunde in kern samt Tests, in der Ansicht wenig.
- Flöte (K27, Entscheidung des Auftraggebers): der Drehorgelspieler schenkt sie für das Drehen der Kurbel. Seine Bitte kommt beim nächsten Gespräch, sobald das Kind die Drehorgel
  gehört hat (`kennt:marsch`, setzt die Drehorgel selbst), also schon vor dem Fund am Marktstand; „Später vielleicht.“ führt zu den übrigen Fragen. Spielen und Mittippen
  sind freiwillig, kein Zug hängt an einem Instrument.
- Neue Texte bleiben ungesprochen, solange der Raum `fertig:false` hat. Hinweise (`hinweise`) haben genau drei Stufen.
- `loesbar(R,K,start,ziel,{karte,max})` bricht über `max` Zuständen mit einem Fehler ab. Große Welten je Akt mit eigenem Start und Ziel prüfen, zuerst `pruefen`, dann `loesbar`.
- Zustandszahl klein halten: Merkflaggen (`nicht:['gelernt:…']`) an Antworten vermeiden, stattdessen `verweis` am Knoten. Jede Antwort mit `gibt` zählt im Suchlauf eigens; den Stadtplan gibt genau eine Antwort.
- Pip gibt Hinweise in der Reihenfolge der `orte` eines Raums. Hinweise so schreiben, dass sie zum Zeitpunkt ihrer Anzeige stimmen. Stufe 3 verweist auf einen anderen Ort oder Menschen, nie auf die Lösung.
- Reaktionen mit Zustand: Ein Ort zählt dazu, wenn er `sonst` hat oder Reaktionen als Objekte (`WELT.zustand`). Verweise an Reaktionen zählen im ganzen Spiel (`VERWEIS_IMMER`, `VERWEIS_CHANCE` oben in `welt.js`) und brauchen ein Rätsel mit `klaert`; Verweise an Gesprächsknoten nicht.
- Gespräche: Der Ort liefert nur den Startknoten, die Ansicht hält den Stand des Gesprächs. Ein `gibt` einer Antwort kommt je Antwort nur einmal in die Tasche. Sprecherkürzel in `ZEILE` (`pruefung.js`): E, T, P, K, B, D.
- `ANFANG`, `TOR` und `BLATT1` (oben in `welt.js`, nicht ausgegeben) nennen für `migriere` Raum, Flaggen, Wissen und Gabe der Anfangsszene, den Fund des Zehn-Uhr-Tors und die Flaggen des ersten Blatts; `tests/raeume.test.js` prüft sie gegen den Inhalt. Ändert sich der Inhalt, beides nachziehen. Jede Regel in `migriere` erkennt einen alten Stand an einem Zustand, den die heutigen Regeln nicht erzeugen (zum Beispiel Notenblatt ohne `blatt_ganz`), damit ein neuer Stand beim Laden nichts umgeht.
- Maßstab K19c (Bild 1280×714, 1 Einheit = 7,14 px in der Höhe; Pixel je Meter am Laufweg, Sollhöhe des Kindes 1,375 m):
  Büro (Weg y 92 = 657 px, Horizont 394 aus der linken Tür): Klinke links 282 px bei Boden 680 → 247 px/m am Weg, Klinke rechts 215 px bei 600 → 262, Kommode 239 px bei 632 (0,95 m) → 278; Median 262 → Kind 360 px = 50,4 E → 1.7. Die rechte Tür (515 px) ist eine hohe Theatertür, nicht die Bezugsgröße.
  Arbeitszimmer (Weg 657 px, Horizont nicht sicher bestimmbar): Schreibtisch 160 px (0,77 m) bei 578 → 208, Hocker 113 px (0,5 m) bei 625 → 226, Tastatur 160 px (0,73 m) bei 615 → 219, Klinke 190 px bei 565 → 181; nächste am Weg (Hocker, Schreibtisch) → 226 → Kind 311 px = 43,5 E → 1.45.
  Foyer (Weg y 88 = 628 px, Kind 28,9 E): Seitentüren vorn, Klinke 140 px bei 605 → 133 und 155 px bei 620 → 148, Flügel 425 und 405 px (2,6 m) → 163 und 156; auf 628 hochgerechnet etwa 155 → 29,9 E → 1.05.
  Vor dem Theater (Weg y 90 = 643 px, Kind 29,4 E, Horizont 431 aus zwei gleichen Laternen 595 px bei 655 und 210 px bei 510): Klinke 118 px bei 590 → 150 am Weg, Flügel 278 px (2,6 m) → 143, Laterne (4 m) → 141; Median 143 → 27,5 E → 0.95.
  Markt (Weg 628 px, Kind 28,9 E): Tisch am Stand 135 px (0,85 m) bei 610 → 159, Drehorgel 170 px (1,3 m) → 131 weiter hinten; am Stand neben dem Weg etwa 162 → 31,2 E → 1.1.
  Vor dem Buchladen (Weg 657 px): Tür 300 px (2,1 m) → 143, Klinke 198 px über dem Boden → 189, Aufsteller 210 px (1,1 m) → 191. Klinke und Aufsteller sind groß gezeichnet; die Tür neben dem Weg entscheidet mit (Kind etwa zwei Drittel der Tür): 1.05.
  Buchladen (Weg 657 px): Theke 110 px (0,95 m) → 116, Tür 285 px (2,1 m) → 136, Klinke 120 px → 114; Mittel 122 → 23,5 E → 0.8.
- Lagen K19d: Kontrollbilder je Raum und Karte im Scratchpad (`k19d/<raum>-vorher.jpg`, `-umgerechnet.jpg`, `-nachher.jpg`, Skript `bild.py`, Umrechnung `umrechnen.py`). Bei neuen Orten erst das Kontrollbild ansehen, dann eintragen.
- K24, Belege der neuen Sachaussagen: Hoffmann, „Nussknacker und Mausekönig“ (1816): das Mädchen heißt Marie (Stahlbaum), Pate Droßelmeier schenkt den Nussknacker
  am Weihnachtsabend, die Schlacht gegen den Mäusekönig beginnt um Mitternacht. Im Ballett (Petipa und Iwanow 1892, nach der Nacherzählung von Dumas) heißt das Mädchen
  Clara, der Nussknacker wird nach der Schlacht ein Prinz und reist mit ihr durch den verschneiten Wald (Ende des ersten Akts); das Ballett hat zwei Akte. Spätere
  Fassungen nennen das Mädchen auch Mascha oder Marie; die Texte sagen darum „im Ballett Clara“ nur für dieses Ballett. Zum Marsch (Nr. 2, erster Akt) marschieren
  auf der Weihnachtsfeier die Kinder; die Texte sagen das vorsichtig („marschieren die Kinder dazu“). Lebenslauf: aus dem vorhandenen Wissen (Wotkinsk 1840,
  Orchestrion, Anton Rubinstein, Schwanensee, Dornröschen, Auftrag, 1891 Beginn der Musik). Ein Ballett als „Geschichte, die getanzt wird, zur Musik eines Orchesters“.
- K24: Mehrere Blätter: je Blatt eine Kombination mit `stuecke`, Flaggen `blatt<n>_ganz`, `tsch_blatt<n>`, `blatt<n>_benannt`, ein Pult-Ort an derselben Stelle mit `zeige`
  (nie zugleich mit dem vorigen sichtbar), eine Antwort im Knoten `fund` (höchstens vier: für Akt 2 einen eigenen Zwischenknoten anlegen), `rat`-Reihen vor denen
  des vorigen Blatts, ein Auslöser-Knoten am Anfang von `start`. Der Test „Tippstellen 20 Einheiten“ erlaubt Orte, die nie zugleich sichtbar sind (`nieZugleich`).
- K23: Die Hand zählt nicht zum Zustandsschlüssel: Der Suchlauf übergibt den benutzten Gegenstand selbst (`benutzt`), die Hand wählt ihn in der Ansicht nur aus.
  Neu wirksam ist `abgelegt:<raum.ort>` an Orten mit `nimmt` (fehlt liest es). Ein Gegenstand, den ein späterer Ort noch braucht, darf kein `nimmt` bekommen:
  Der Hauptlauf (ohne Sackgasse) und der Test „niemand braucht den Schlüssel danach“ sichern das ab. `PASST_NICHT` bei Gesprächen und Ausgängen ohne `mit` bewusst nicht.
- K22: Der Rat (`rat`) zählt Besuche in `zaehler['besuch:<raum.ort>']` und Stufen in `zaehler['rat:<raum.ort>:<reihe>']`, nicht in `stufe` (Pip) und nicht im
  Zustandsschlüssel; seine Bedingungen sind darum nicht in `wirksameFlaggen` (er ändert nur Zeilen). Für Blatt 2 bis 8 kommen Reihen dazu (vor den Reihen von Blatt 1).
- K22, offen aus dem Entwurf (nicht kern): Blickrichtung der Figuren (5), mitlaufende Noten mit `zeiten.json` der Klangwerkstatt (7), Notizbuch als Buch (8). Für 7 sagt
  Tschaikowski am Pult schon „Hast du diese Melodie in der Stadt schon gehört?“; ein eigener Satz „Welche Melodie aus der Stadt ist das?“ wäre eine kleine Textänderung.
- K21, offen: Pips Satz am Marktstand „Zehn Uhr! Jetzt ist das Büro im Theater offen.“ kommt auch bei alten Ständen, deren Tor schon offen war (nur Stände von vor
  der Anfangsszene, `migriere`). Eine bedingte Zeile an einem Gegenstand-Ort bräuchte neue Mechanik (Reaktionen an `gegenstand`); gelassen.
- K20: Wer `kennt:` an einen Gesprächszweig hängt, macht die Antwort am Pult zu einem Gesprächsergebnis; die Namen gehören an die Hören-Orte (`nennt`). Ein neues Rätsel `benennen` braucht einen Hören-Ort mit `nennt` für seine Lösung (prüft `pruefung.js`).
- Mutationsläufe mit genau dem Befehl aus `package.json` (`node tests/check.js && node --test "tests/*.test.js"`) und einem Kontrolllauf ohne Mutation: `node --test tests/` scheitert in dieser Node-Version an sich und zählte jede Mutation als getötet.
- Die Spieleliste `SPIELE` in `pruefung.js` wird gegen `GAMES` in `app.js` getestet. `art` fehlt mit Absicht.
