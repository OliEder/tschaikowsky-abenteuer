# Drehbuch-Gerüst: vier Akte entlang der acht Lehreinheiten

Erste Stufe des Drehbuchs (M2 in `ROADMAP.md`). Entstanden im Gespräch am 14.12.2026, aufbauend auf `2026-12-14-spielwelt-ueberarbeitung-design.md`. Es legt fest, **was wo vorkommt**: Akte, Stationen, Menschen, Musik, Wissen, Rätsel, Notenblätter und Instrumente. Es enthält **keine Texte, keine Dialoge und keine Aufnahmen**. Das fertige Drehbuch mit allen Sätzen (zweite Stufe) beginnt erst nach dem Test von Prototyp 2 mit Kindern, weil jede Zeile eine Aufnahme kostet und die Mechaniken (Notizbuch, Gespräche, Karte, Rätselarten) noch kein Kind gespielt hat. Das Gerüst ist noch nicht freigegeben.

## Grundlage
- **Acht Lehreinheiten der Klasse.** Die Titel stehen im claude.ai-Doc „Konzept: Tschaikowsky und der Nussknacker – Musik-Abenteuer“ (https://claude.ai/artifact/E1nSJYShQnGeDt8wWhGMib). Der Text dort nennt sieben, die Tabelle acht; bestätigt am 14.12.2026: **acht**.
- **Lehrplan:** LehrplanPLUS Musik 3/4 (ISB). Laut Konzept verlangt er, Werke wiederzuerkennen, Titel und Komponist zu nennen, Instrumentenfamilien zu kennen und eine Tanzaufführung zu erleben.
- **Die Arbeitsblätter der Klasse fehlen.** Testfragen richten sich daher nach den Titeln und dem Lehrplan. Liegen die Blätter vor, wird das Gerüst gegen sie geprüft.
- **Fakten und Quellen** stehen im Konzept-Doc (Klexikon, Bachtrack, History.com, EBSCO) und für die Celesta zusätzlich im Planet-Schule-Arbeitsblatt „Der Nussknacker“ (WDR 2023). Das Drehbuch prüft jede Angabe vor dem Schreiben.
- Die Rahmenhandlung ist erfunden und wird als Abenteuer gekennzeichnet. Jede Station bekommt einen Infotext, der trennt, was historisch ist und was dazugedichtet wurde (Zusatzwissen im Notizbuch).

## Die acht Stunden und der Bogen
| Stunde | Titel | Akt | Szene im Spiel | Lernziel |
|---|---|---|---|---|
| 1 | Wir lernen Tschaikowski kennen | 1 | Arbeitszimmer | wer er war, Ballette, Lebenslauf in Reihenfolge |
| 2 | Der Nussknacker – Komponist Tschaikowski | 1 | Theater, Buchladen | was ein Ballett ist, woher die Geschichte kommt, Titel und Komponist |
| 3 | Die Reise durch den Schnee | 2 | Probensaal, Schneeflocken-Szene | Musik beschreiben: Tempo, Lautstärke, Stimmung |
| 4 | Der Weg ins Süßigkeitenreich | 2 | Süßwarengeschäft, Bühnenbauer | zweite Hälfte der Handlung, Stimmungswechsel |
| 5 | Im Reich der Süßigkeiten – Tänze | 3 | Probensaal der Tanzgruppen | Tänze hören, benennen, zuordnen, Takt |
| 6 | Harfe fertig und Celesta | 3 | Hafen, Werkstatt, Probebühne | Klangfarben, die Celesta als neues Tasteninstrument |
| 7 | Instrumente eines Orchesters | 4 | Orchestergraben | Familien, Aufbau, Dirigent |
| 8 | Das ganze Werk hören und ein Kunstwerk bauen | 4 | Uraufführung, Kulissenlager | das Werk als Ganzes erleben, eigene Antwort auf die Musik |

Je Stunde gibt es ein **Notenblatt**, zusammen **acht** (der Prototyp sagt „von sieben“, das ändert sich; der Raum hat `fertig:false`). Ein Akt endet, wenn seine beiden Blätter gefunden sind.

## Querschnitt für alle Akte
- **Die Karte** zeigt von Anfang an alle Stationen aller Akte. Betretbar ist jede, gesperrt sind nur innere Teile. Jeder gefundene Hauptfortschritt öffnet mindestens ein Nebenziel.
- **Parallel statt linear.** In jedem Akt sind mindestens zwei Stationen gleichzeitig sinnvoll, die Reihenfolge ist frei. Verbindlich sind nur die **Engpässe**: das Ende des Akts (beide Blätter) und jeder Ort, an dem ein Wissen Voraussetzung eines Rätsels ist. Sie werden im Drehbuch mit `engpass` markiert.
- **Wissen kommt von Menschen,** nicht von Pip. Jede Wissensquelle ist ein Gespräch mit Auswahl oder ein Ort, der sich erinnert (Reaktionen mit Zustand).
- **Jedes Rätsel setzt Gehörtes voraus.** Die Stücke dazu hört das Kind vorher an einem Hören-Ort und erfährt ihren Namen in einem Gespräch.
- **Pip als Schelm.** Pro Akt sind ein bis zwei harmlose Irrwege eingeplant, die zu Nebenorten oder Zusatzwissen führen, nie zu Fehlwissen.
- **Instrumente** sind Funde, alle optional. Verteilung nach Familien: Akt 1 kleines Schlagwerk (Triangel, Tamburin, Glockenspiel), Akt 2 Holzbläser (Flöte, Piccolo, Klarinette, Oboe, Fagott), Akt 3 Harfe, Celesta und kleine Trommel, Akt 4 Streicher, Blechbläser und großes Schlagwerk im Orchestergraben. Die genaue Zuordnung legt das Drehbuch fest.
  - **Geändert am 16.12.2026 (Auftraggeber): In jedem Akt findet das Kind mindestens ein Instrument, auf dem man Melodien spielen kann.** Akt 1: die **Flöte** (neben Triangel und Tamburin; dazu das Klavier bei Tschaikowski, das an seinem Ort bleibt). Akt 2: ein weiterer Holzbläser als Melodieinstrument (Klarinette oder Oboe; das Piccolo als Zugabe), die Flöte der Süßwarenhändlerin entfällt oder wird zu einem anderen Geschenk. Akt 3: Harfe oder Celesta (nach der Probebühne) und die kleine Trommel. Akt 4: Geige und Trompete, dazu das große Schlagwerk. Mit jedem Melodieinstrument kann das Kind die gesammelten Stücke im Notizbuch spielen (siehe „Gefundene Instrumente spielen“).
  - **Melodieinstrumente bekommt das Kind von Menschen (Auftraggeber, 16.12.2026).** Jedes Instrument, auf dem man Melodien spielen kann, kommt aus einer Begegnung: Jemand schenkt oder leiht es für eine kleine Gefälligkeit oder nach einem Gespräch, und sagt etwas dazu (woher er es hat, wie es klingt). Versteckte Nussknacker schenken weiterhin kleines Schlagwerk, Tipps und Zusatzwissen. In Akt 1 schenkt der Drehorgelspieler die Flöte: Das Kind dreht für ihn die Kurbel, gleichmäßig im Takt, während er sich die Finger wärmt (später mit dem Mittippen als kleines Taktspiel). Für die weiteren Akte legt das Drehbuch die Menschen fest (Vorschlag: Akt 3 der Instrumentenbauer, Akt 4 der Dirigent und Musiker im Orchestergraben).
  - **Akt 2: der Kontrabass des Bühnenbauers (Idee des Auftraggebers, 16.12.2026).** In der Werkstatt steht ein alter Kontrabass herum, mit dem den Bühnenbauer eine Hassliebe verbindet (ein Augenzwinkern für Erwachsene, die Patrick Süskinds „Der Kontrabass“ kennen; im Spiel wird das Stück nicht genannt und nichts daraus zitiert). Er hat früher selbst gespielt, das Instrument steht ihm überall im Weg, er schimpft liebevoll darüber und ist froh, es dem Kind zu überlassen, wenn es ihm bei seiner Katastrophe mit dem Bühnenbild geholfen hat. Der Kontrabass ist das Melodieinstrument von Akt 2: Die gesammelten Melodien klingen auf ihm sehr tief und ein wenig brummig, gezupft oder gestrichen. Das trägt das Lernziel der Stunde 3 (hoch und tief, Musik beschreiben): Flöte und Kontrabass spielen dieselbe Melodie, einmal ganz oben, einmal ganz unten. Humor: Er ist größer als das Kind und passt nicht in die Tasche (er bleibt an seinem Platz stehen oder Pip beschwert sich über das Schleppen; im Notizbuch steht er als Instrument zum Spielen). Die Flöte der Süßwarenhändlerin entfällt.
  - **Akt 2: das Glockenspiel der Süßwarenhändlerin (Idee des Auftraggebers, 16.12.2026).** Die Händlerin schenkt dem Kind ein kleines Glockenspiel (nach einer Gefälligkeit oder einem Gespräch, neben den Requisiten für das Reich der Süßigkeiten). Es passt in ihren Laden (hell, süß, glitzernd) und klingt ähnlich wie eine Celesta: So hat das Kind den Klang schon im Ohr, bevor in Akt 3 die Celesta ankommt, und kann später beide vergleichen (Klangfarben-Detektiv; Metallplättchen, die angeschlagen werden, hier mit Schlägeln, dort über Tasten und Hämmerchen). Zusammen mit dem Kontrabass hat Akt 2 damit ein sehr hohes und ein sehr tiefes Melodieinstrument.

## Akt 1: Ankunft und Auftrag (Stunden 1 und 2)
**Stationen**
- **Weihnachtsmarkt** (Start). Nussknacker-Hebel, Pip, Marktstand mit der ersten Blatthälfte. **Drehorgel** (Hören: Marsch). Pip weist auf das Notizbuch hin, die ersten Einträge werden groß gezeigt.
- **Theater, Büro.** Kalender 1892 und Schublade (Wissensschloss), Papierkorb mit der zweiten Hälfte, **Spieluhr** (Hören: Blumenwalzer). Die Tür zum Arbeitszimmer ist zu.
- **Theater, Arbeitszimmer.** Tschaikowski (Gespräch), Klavier (spielt die Zuckerfee), Notenpult.
- **Buchladen.** Buchhändler (Gespräch). Er hat Hoffmanns „Nussknacker und Mausekönig“ (1816).

**Menschen:** Pip, Tschaikowski, Drehorgelspieler, Buchhändler.
**Hören-Orte:** Drehorgel, Spieluhr, Klavier. Damit sind vor dem ersten Rätsel drei Stücke gehört.
**Wissen (Notizbuch):** Lebenslauf (Wotkinsk 1840, mechanisches Klavier, Rubinstein, Moskau), Ballett heißt Tanz mit Orchestermusik, Auftrag 1891 vom Mariinski-Theater, Hoffmanns Märchen und Dumas’ Fassung, Beginn der Handlung. Zusatzwissen: Nussknacker aus dem Erzgebirge, die Kinderrollen tanzten Kinder der Theaterschule.
**Rätsel:** Klavier „Welches Stück passt?“ (Art 1, Blatt 1), Lebenslauf als Bilderfolge ordnen, Handlung der ersten Hälfte ordnen (Blatt 2).
**Wege:** Markt und Buchladen sind gleichzeitig offen. Das Büro führt über Kalender und Schlüssel ins Arbeitszimmer. Das Gespräch mit dem Buchhändler und das mit Tschaikowski dürfen in beliebiger Reihenfolge stattfinden.
**Nebenziele:** Instrumentenfunde (Triangel, Tamburin) auf dem Markt, Zusatzwissen im Buchladen.
**Engpässe:** Blatt 1 und Blatt 2.

## Akt 2: Durch den Schnee ins Süßigkeitenreich (Stunden 3 und 4)
**Stationen**
- **Probensaal.** Die Schneeflocken-Szene. Hören-Ort mit der Schneemusik. Das Kind beschreibt sie (leicht, wirbelnd, hell) und stellt am Dirigenten-Pult Tempo und Lautstärke ein.
- **Süßwarengeschäft.** Die Händlerin gibt Requisiten für das Reich der Süßigkeiten und eine Flöte. Aus dem Märchen: Klara reist ins Reich der Zuckerfee.
- **Werkstatt des Bühnenbauers.** Winterwald und Schloss entstehen. Er erzählt die zweite Hälfte der Handlung und die Stimmungswechsel der Musik.

**Menschen:** Bühnenbauer, Süßwarenhändlerin, Pip.
**Wissen:** Musik beschreiben (schnell oder langsam, laut oder leise, hoch oder tief), Handlung der zweiten Hälfte, Stimmungswechsel.
**Rätsel:** Dirigenten-Pult, „Die andere Hälfte“ (Art 2, erstmals, Blatt 3), Handlung der zweiten Hälfte ordnen (Blatt 4).
**Wege:** Probensaal und Süßwarengeschäft sind gleichzeitig offen, die Werkstatt öffnet, sobald Requisiten da sind.
**Nebenziele:** Flöte, Piccolo, Klarinette, Zusatzwissen über Schneeflocken-Kostüme und Bühnenbild.
**Klanglücke:** Der Schneeflockenwalzer gehört nicht zur Suite. Es braucht eine freie Aufnahme, sonst wird eine andere Musik beschrieben.
**Engpässe:** Blatt 3 und Blatt 4.

## Akt 3: Im Reich der Süßigkeiten (Stunden 5 und 6)
**Stationen**
- **Probensaal der Tanzgruppen.** Ballettmeister Iwanow, denn Petipa ist krank. Das Kind schlägt vor, welche Bewegung zu welcher Musik passt. Hören-Orte für Trepak, Arabischen, Chinesischen Tanz und Tanz der Rohrflöten.
- **Hafen.** Eine Kiste aus Paris wartet: die Celesta. Tschaikowski will, dass andere Komponisten sie nicht vor ihm benutzen. Die Quellen sagen es unterschiedlich, das Drehbuch formuliert vorsichtig („hatte Angst, andere kämen ihm zuvor“).
- **Werkstatt des Instrumentenbauers.** Er stimmt die Harfe und erklärt die Celesta: Tasten, Hämmerchen, Stahlplättchen über Holzresonatoren. Lange Plättchen klingen tiefer. Er gibt die kleine Trommel.
- **Probebühne.** Die Celesta ist von der Reise beschädigt: ein Hämmerchen fehlt, Klangplättchen liegen falsch. Das Kind setzt sie zusammen. Danach spielt sie die Zuckerfee.

**Menschen:** Ballettmeister Iwanow, Hafenarbeiter, Instrumentenbauer, Tschaikowski.
**Wissen:** Tänze und ihre Länder (Trepak Russland, Arabischer und Chinesischer Tanz), Taktgefühl beim Marsch, Klang von Harfe und Celesta, die Celesta ist ein neues Tasteninstrument.
**Rätsel:** Tänze den Ländern zuordnen, Takt-Tipper zum Marsch, „Die andere Hälfte“ (Art 2 mit ähnlichen Tänzen, Blatt 5), **Klangfarben-Detektiv (Harfe oder Celesta heraushören, Blatt 6)**. Die Celesta wird hier erklärt und gehört; ihre Reparatur ist seit dem 16.12.2026 die Wendung am Schluss (siehe „Der große Bogen“).
**Wege:** Probensaal und Hafen sind gleichzeitig offen. Die Werkstatt braucht die Kiste, die Probebühne braucht das Wissen aus der Werkstatt (Notizbuch-Verweis, falls es fehlt).
**Nebenziele:** Harfe stimmen, kleine Trommel, Zusatzwissen zu Iwanow und Petipa.
**Klanglücken:** Tanz der Rohrflöten und Spanischer Tanz (kommt in Schulmaterial vor, gehört nicht zur Suite).
**Engpässe:** Blatt 5, Blatt 6, die Celesta-Aufgabe.

**Ideen des Auftraggebers für Akt 3 (16.12.2026): die Tänze dort entdecken, wo ihre Süßigkeit herkommt.** Jeder Tanz steht im Ballett für eine Köstlichkeit; das Kind hört ihn zuerst an einem Ort der Stadt, der dazu passt, und erfährt dort Namen und Herkunft:
- **Arabischer Tanz (Kaffee): ein Kaffeehaus.** Geschichtlich stimmig: In Sankt Petersburg gab es seit 1841 das Café „Dominique“ am Newski-Prospekt 24, das als erstes Café-Restaurant Russlands gilt und bis nach 1900 bestand; ein Stück weiter (Newski 18) lag die Konditorei Wolff und Béranger, die 1834 sogar ein „Café chinois“ bekam. Ein Kaffeehaus als neue Station ist also möglich (ob mit dem echten Namen oder erfunden, entscheidet der Auftraggeber; Quellen im Drehbuch nennen und Einzelheiten vor dem Schreiben prüfen).
- **Spanischer Tanz (Schokolade): der Hafen.** An einem Schiff werden Säcke mit Kakaobohnen ausgeladen; die Hafenarbeiter oder Matrosen pfeifen oder spielen den Tanz. Der Hafen ist ohnehin Station von Akt 3 (die Kiste mit der Celesta aus Paris). Der Spanische Tanz steht nicht in der Suite: Er bekommt kein Notenblatt (die acht Blätter sind die acht Stücke der Suite), ist aber ein Hören-Ort und Zusatzwissen; seine Noten müssten aus der Ballettpartitur abgeschrieben werden (Klanglücke, Aufwand vorher schätzen).
- **Chinesischer Tanz (Tee):** ein Teehändler oder ein Teesalon (das „Café chinois“ bietet sich an). **Trepak (Russischer Tanz):** auf dem Weihnachtsmarkt oder bei den Tänzern im Probensaal. **Tanz der Rohrflöten (Marzipan):** im Süßwarengeschäft (schon in Akt 2).
So wird die Stadt zur Landkarte der Tänze, und das Rätsel „Tänze den Ländern und Süßigkeiten zuordnen“ ergibt sich aus dem, was das Kind unterwegs gehört hat.

## Akt 4: Orchester und Uraufführung (Stunden 7 und 8)
**Stationen**
- **Orchestergraben im Mariinski-Theater.** Dirigent. Instrumente am Klang erkennen, in Familien sortieren, den Sitzplan legen (Streicher vorn beim Dirigenten, dahinter die Bläser).
- **Kulissenlager.** Bühnenbauer, Kunstwerk-Baukasten (Schnee, Tannen, Schloss, Süßigkeiten zu einem Bild).
- **Zuschauerraum.** Die Uraufführung am 18. Dezember 1892. Das ganze Werk hören.

**Menschen:** Dirigent, Bühnenbauer, Tschaikowski, Pip.
**Wissen:** Instrumentenfamilien, Aufbau des Orchesters, Aufgabe des Dirigenten, das Ballett als Ganzes.
**Rätsel:** Orchester-Sitzplan, Instrumenten-Sortierer, Instrumente am Klang erkennen (Blatt 7), Kunstwerk bauen (Blatt 8).
**Finale (ergänzt am 16.12.2026):** Erst hier, wenn alles geschafft ist, erklingen die **ganzen** Stücke in der Orchesterfassung, im Zuschauerraum, je Stück mit einem Sinnbild aus seinem Teil des Balletts (Einzelheiten im Entwurf der Klangwerkstatt). Konzert der Uraufführung. Die ganzen Stücke laufen mit dem Musikpaket, ohne Paket als Kurzfassung der Ausschnitte (M5). Unvollständige Instrumentensammlungen werden freundlich gezeigt, nie bestraft.
**Nebenziele:** die restlichen Instrumente, Zusatzwissen (die Uraufführung kam bei den Kritikern schlecht an, zum Weihnachtsklassiker wurde das Ballett später).
**Engpässe:** Blatt 7, Blatt 8, das Finale.

## Der große Bogen und die Wendung am Schluss (Auftraggeber, 16.12.2026)
- **Acht Notenblätter über das ganze Spiel.** Das Kind muss alle acht finden, damit die Vorstellung beginnen kann. Jeder Akt bringt zwei; „das erste von acht“ bleibt die Zählung, auch wenn ein Akt oder ein Ausschnitt endet.
- **Die Wendung:** Als alle acht Blätter auf dem Pult liegen und alle denken, jetzt könne es losgehen, **ist die Celesta kaputt**. Die Reparatur ist die letzte Aufgabe vor der Uraufführung, nicht mehr der Weg zu Blatt 6.
- **Folge für die Akte:** Akt 3 bereitet die Wendung vor: Die Celesta kommt im Hafen an, der Instrumentenbauer erklärt, wie sie gebaut ist (Tasten, Hämmerchen, Klangplättchen über Resonatoren, lange Plättchen klingen tiefer), das Kind hört sie auf der Probebühne. Blatt 6 gibt es für den Klangfarben-Detektiv (Harfe oder Celesta heraushören). In Akt 4 folgt nach Blatt 8 die Generalprobe: Der Tanz der Zuckerfee soll beginnen, die Celesta bleibt stumm oder klingt falsch. Mit dem Wissen aus Akt 3 setzt das Kind sie instand (Hämmerchen, vertauschte Plättchen: die beiden Rätselbilder liegen vor), danach erklingt die Zuckerfee, und die Uraufführung beginnt.
- **Je Akt eine Katastrophe (Auftraggeber, 16.12.2026).** Zwischen den Blättern geht immer wieder etwas schief, das die Aufführung gefährdet und das das Kind mit dem Gelernten überwindet. So hat jeder Akt einen eigenen Spannungsbogen, und die Wendung am Schluss ist die letzte in einer Reihe:
  - **Akt 1: Die Noten sind weg** (der Ausgangspunkt).
  - **Akt 2: Das Bühnenbild.** In der Werkstatt des Bühnenbauers ist etwas schiefgegangen (Vorschlag: Die Kulissen für Winterwald und Süßigkeitenreich sind durcheinandergeraten oder beschädigt, der Bühnenbauer verzweifelt). Das Kind bringt sie in Ordnung, indem es sie der Handlung der zweiten Hälfte und der Stimmung der Musik zuordnet (wirbelnder Schnee zum Winterwald, festlich zum Schloss). Das trägt die Lernziele der Stunden 3 und 4 (Musik beschreiben, Stimmungswechsel, zweite Hälfte der Handlung) und führt zu Blatt 4.
  - **Akt 3: Ein Kind fällt aus.** Im Probensaal hat sich ein Kind der Tanzgruppe das Bein gebrochen und kann nicht tanzen. Ballettmeister Iwanow braucht Ersatz. Das Kind sucht in der Stadt ein anderes Kind, das einspringen kann (zwei bis drei Kinder an bekannten Orten, jedes mit eigener Art), und findet heraus, wer zum Tanz passt: Es klatscht oder tippt mit ihnen den Takt und ordnet Tanz und Musik zu. Das trägt die Lernziele der Stunde 5 (Tänze hören, benennen, zuordnen, Takt) und führt zu Blatt 5. Das verletzte Kind bleibt dabei und hilft von der Bank aus (niemand wird ausgeschlossen).
  - **Akt 4: Die Celesta ist kaputt** (die Wendung nach dem achten Blatt, siehe oben).
  - Regeln dafür: Jede Katastrophe ist lösbar und nie Schuld des Kindes; sie macht niemanden lächerlich; sie braucht Wissen oder Hören aus dem Akt, nicht Glück; Pips Hilfe und Tschaikowskis Rat kennen sie. Für Akt 3 braucht es zwei bis drei neue Kinderfiguren (Strang medien).
- **Offen:** Warum ist sie kaputt (Schaden von der Reise, der erst jetzt auffällt; ein letzter Streich des Mäusekönigs; ein Missgeschick von Pips Familie)? Vorschlag: der Mäusekönig als letzter Streich, mit versöhnlichem Ende, weil er den Fehler selbst zeigt; der Auftraggeber entscheidet beim Drehbuch von Akt 4.

## Klanglücken (zusammengefasst)
Vorhanden sind Ausschnitte für Marsch, Zuckerfee, Trepak, Arabisch, Chinesisch und Blumenwalzer. Es fehlen: Tanz der Rohrflöten, Miniatur-Ouvertüre, Spanischer Tanz, Schneeflockenwalzer. Für alle gilt: nur freie Aufnahmen mit geprüfter Lizenz (`AGENTS.md`, Regel 11), je Aufnahme prüfen, ob sie als Ausschnitt und ganz zur Verfügung steht.

## Offene Punkte und Annahmen
- **Prüfmodus und Lernzettel.** Das Konzept sah einen Schnelldurchgang („Nur das Wichtigste“, etwa 20 Minuten) und einen Prüfmodus mit Notenmappe als Lernzettel vor. Ob das Notizbuch (ausdruckbar?) diese Rolle übernimmt, ist offen.
- **Testfragen** folgen den Arbeitsblättern der Klasse, sobald sie vorliegen.
- **Die bisherige Reise** (Kapitel in `data.js` und `app.js`) bleibt spielbar, bis die Spielwelt überzeugt (`AGENTS.md`). Der Kurztest der Klasse liegt vor jeder neuen Fassung, dafür ist die bisherige Reise da.
- **Nicht ausdrücklich bestätigt:** acht Blätter statt sieben, die beschädigte Celesta aus dem Hafen, die Verteilung der Instrumente nach Familien auf die Akte, Ort und Namen der Nebenfiguren, Zahl der Stationen je Akt (drei bis vier).
- **Stimmen für Nebenfiguren** sind offen (Buchhändler, Instrumentenbauer, Bühnenbauer, Ballettmeister, Dirigent, Händlerin, Hafenarbeiter, Drehorgelspieler). Jede Stimme und jeder Satz kostet eine Aufnahme. Vorschlag für die zweite Stufe: Kernpersonen mit eigener Stimme, übrige mit Erzählerin oder als Text.
- **Der Spieler im Anime-Stil mit Geschlechtswahl** (Entwurf C) ist nicht Teil dieses Gerüsts. Texte bleiben geschlechtsneutral.
- Der Entwurf vom 13.12. nennt „drei bis vier Akte“ und „sieben Notenblätter“. Dieses Gerüst bestätigt vier Akte und ändert die Zahl der Blätter auf acht.

## Akt 4: Wer hat die Celesta beschädigt? (Entscheidung des Auftraggebers, 16.12.2026)
- **Der Mäusekönig war es.** Nach Blatt 8, als alle glauben, es könne losgehen, fehlt in der Celesta ein Teil (ein Klangplättchen oder ein Hämmerchen): Er hat es gestohlen.
- **Das Kind fordert ihn noch einmal heraus.** Er gibt das Teil erst her, wenn alle seine Rätsel gelöst sind. Dafür braucht das Kind sein ganzes Wissen aus dem Spiel (Instrumente und ihre Familien, die Tänze, hoch und tief, schnell und langsam, die Geschichte, wie die Celesta gebaut ist), ähnlich wie im Finale der ersten Fassung (Kapitelreise).
- Ohne Scheitern: Wer eine Antwort nicht weiß, darf nachsehen (Notizbuch) und es wieder versuchen; der Mäusekönig ist ein Angeber, kein Schrecken.
- Mit dem Teil setzt das Kind die Celesta instand (lange Plättchen klingen tiefer), dann beginnt die Aufführung.
