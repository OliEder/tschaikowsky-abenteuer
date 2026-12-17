# Integration und Koordination: Übergabe

Stand: 17.12.2026 abends (Systemdatum des Macs: `date`). Diese Datei übergibt die Arbeit der Koordinations- und Integrationssitzung an eine neue Sitzung. Zuerst lesen: `AGENTS.md`, `STATUS.md` (Karte, „Befunde aus den Spieltests“), `docs/entscheidungen.md`, dann diese Datei. Die Strangdateien `docs/arbeit/kern.md` und `docs/arbeit/ansicht.md` auf ihren Branches sagen, wo die Stränge stehen.

## Wer du bist
Du koordinierst: Du sprichst mit dem Auftraggeber (Vater, testet mit zwei Söhnen), vergibst Aufträge an Agenten je Strang, führst in `.worktrees/integration` (Branch `integration/prototyp`) zusammen, änderst die gemeinsamen Dateien und veröffentlichst. Du schreibst selbst keinen Code der Stränge.

## Veröffentlicht
- `main` = `origin/main` = Tag `v0.19.1-alpha` (Mittippen mit Erklärung, Einzählen und Zielkreis; Stabilität; Ballettsaal: Kinder stehen nicht mehr vor der Bank): Akt 1 und Akt 2 spielbar (Akt 2 als Vorabversion: einmal automatisch durchgespielt, aber nicht unabhängig geprüft), „Was ist neu?“, Update-Hinweis, vorläufiges App-Icon. Live: https://olieder.github.io/tschaikowsky-abenteuer/
- Alle Arbeitszweige liegen als Sicherung auf GitHub (`git push origin <branch>` nach jedem Bericht).

## So veröffentlichst du (Dauerfreigabe des Auftraggebers: jede Version, die Neues bietet und grün ist)
1. In `.worktrees/integration`: `git merge strang/ansicht` (enthält kern und medien, soweit die Darstellung sie eingemischt hat), bei Bedarf `strang/medien`, `design/ueberarbeitung`.
2. Version an allen `?v=` in `index.html` und `<meta name="stand">` setzen (semantisch `0.x.y`, Neues: mittlere Zahl; nur Korrekturen: letzte; `-alpha`, solange etwas nicht durchgeprüft ist), oben in `neuigkeiten.js` einen Eintrag schreiben (für Kinder und Eltern), in `STATUS.md` den Abschnitt „Stand der Spielwelt“ nachführen (was enthalten ist, was ungeprüft ist), `docs/entscheidungen.md` nachführen.
3. `npm run doku`, `npm run paket`, `npm test`, `npm run pruefe:paket`, `npm run pruefe:drehbuch:streng` (ist die strenge Prüfung rot, kennt der Generator ein neues Feld nicht: `tools/drehbuch.js` nachziehen lassen).
4. Browser-Tests in Dritteln als Hintergrundläufe: `npm run test:e2e -- --shard=1/3` (rund 300 Tests, etwa zehn Minuten), dann `2/3` und `3/3` (das erste Drittel enthält `akt1.spec.js` mit rund 310 Tests, das zweite ist leer, das dritte hat rund 90; ein Hintergrundlauf darf länger als zehn Minuten dauern); die Ausgabe in eine Datei leiten und nur die Zusammenfassung lesen. An das letzte Drittel den Push hängen: wenn grün und der Ordner sauber ist, im Hauptordner `git merge --ff-only integration/prototyp`, `git tag -a v<Version>`, `git push origin main v<Version> integration/prototyp`.
5. Warten, bis Pages die neue Version ausliefert (`curl …/index.html | grep 'app.js?v='`), die Seite kurz anspielen, dem Auftraggeber sagen, was neu und was ungeprüft ist.
Abgekoppelte Prozesse (`nohup … &`) überleben in dieser Umgebung nicht; lange Läufe immer als Hintergrundlauf des Werkzeugs starten.

## Testserver für den Auftraggeber (laufen nur, solange die Sitzung läuft: neu starten)
- Port 8100: `cd .worktrees/integration && python3 -m http.server 8100 --bind 0.0.0.0` (Stand der nächsten Version), im WLAN `http://192.168.1.120:8100/`.
- Port 8002: dasselbe in `.worktrees/ansicht` (neueste Darstellung, kann mitten im Umbau kurz kaputt sein).
- Der Ordner von kern ist allein nicht spielbar (alte Darstellung).

## Wo die Stränge stehen (vor Gebrauch `git log` und `git status` im jeweiligen Ordner)
- **kern** (`.worktrees/kern`, Spitze e2a7993, sauber, 1337 Tests grün): Akt 3 in Arbeit. Fertig: K31a (Räume, Auftakt, Hören-Orte, Freigabe-Schnitt), B19 (Weg in die Tiefe im Zuschauerraum), K31b (Blatt 5), **K31c (Kolja fällt aus, drei Ersatzkinder: das zuletzt besuchte trifft den Takt, alle sechs Reihenfolgen getestet)**, Regel für Solofassungen, Klänge für Arabisch, Spanisch und Trepak eingetragen (der Chinesische Tanz ist `vorlaeufig`, bis `chinesisch-floete-…` da ist). Der genaue Plan für K31d und K31e steht in `docs/arbeit/kern.md`. Offen: K31d (Blatt 6: Frachtbrief, Harfe, Celesta, Klangfarben-Detektiv), K31e (Ende von Akt 3). Akt 3 wird nur mit Aufgabentypen gebaut, die die Darstellung schon kann; wo der Entwurf „Mittippen“ als Aufgabe vorsieht, steht vorerst eine Hörfrage. Akt 3 ist in `AKTE` nicht freigegeben.
- **ansicht** (`.worktrees/ansicht`, Spitze e8f148e, sauber): Stabilitätsbefunde (793b981) und B18, Mittippen mit Erklärung, Einzählen und Zielkreis (dc4361f), veröffentlicht mit 0.19.0-alpha; die Schwelle fürs Mittippen als Aufgabe fehlt noch (`taktFazit`); an der Drehorgel beginnt die Musik jetzt erst nach „Los“. `strang/kern` ist dort noch nicht eingemischt. Offen A25 (Befunde B15, B17, B5, B6, B7, B16 Aufgabenbuch, B1 Instrumente aus der Tasche, B11 Plakat, B2/B3 Icons, B19 Rückansichten) und danach das Einmischen und Prüfen von Akt 3 (Durchspiel-Test `tests/e2e/akt3.spec.js` nach dem Muster von `akt2.spec.js`).
- **medien** (`.worktrees/medien`): alles für Akt 2 und 3 liegt vor (Räume, Figuren, Plakat, Rückansichten, Icons, Klänge). Die Integration pflegt diesen Strang selbst (Bilder erzeugen bzw. bearbeiten, Lieferungen der Klangwerkstatt einchecken).
- **Klangwerkstatt** (außerhalb des Repositorys: `/Users/oliver-marcuseder/craft-out/klangwerkstatt/`): Die drei Solofassungen sind geliefert und liegen auf `strang/medien`: `chinesisch-floete-2-16` (nur Flöte), `arabisch-klarinette-5-32` (nur Klarinette), `spanisch-hafen-5-28` (Strumstick als Gitarre). **kern muss `git merge strang/medien` und `klang()` anpassen** (Chinesisch: `floete` mit Takten 2-16, dann `vorlaeufig` entfernen; Spanisch: `hafen` 5-28; `floete-pizzicato` gibt es nicht mehr). Der Auftraggeber soll die drei anhören (Flöte allein zu trocken oder zu hoch? Klarinette als durchgehende Stimme? Strumstick als Gitarre, gleicher Anschlag bei Tonwiederholungen?). Nicht solo und zu klären: `rohrfloeten-floeten-3-18` (Flöte mit Flötenchor; im Graben probt aber die Flötengruppe, das passt). Später: Schneeflocken-Stimmungsfassung, Klangfarben-Tonfolgen, die ganzen Stücke fürs Finale.
- **Entwürfe** (`.worktrees/ueberarbeitung`, Branch `design/ueberarbeitung`): Akt 1 bis 3 freigegeben; Akt 4 (`2026-12-16-akt4-ablauf.md`) mit den Fragen 1 bis 3 entschieden, 4 bis 6 gelten als Vorschlag.
- **Unabhängige Prüfung** der Darstellung (A16 bis A22) ist pausiert; ihr Zwischenstand mit zwölf Befunden lag im Scratchpad der alten Sitzung (`…/15f85f9b-ed3d-4709-b001-5738ae4b2cc1/scratchpad/pruef-a16-a22/STAND.md`). Geprüft wird künftig einmal je fertigem Akt.

**Wunsch an kern:** Sobald die erste Mechanik nach Regel 15 von `AGENTS.md` entsteht, zeigt der Suchlauf (`PRUEFUNG.loesbar`) für jede Mechanik mit Geschick, dass das Ziel des Akts auch ohne ihr Gelingen erreichbar ist.

**Seit 17.12.2026:** Stufen, erzeugte Dokumente (`npm run doku`, Prüfung in `npm test`, Hook), `npm run stand`, Werkstatt (`werkstatt/`) und die Regeln 14 bis 16 stehen in `AGENTS.md`; Entwurf und Plan: `docs/superpowers/specs/2026-12-17-stufen-doku-mechaniken-design.md`, `docs/superpowers/plans/2026-12-17-stufen-doku-mechaniken.md`. Die Stränge müssen `main` einmischen und danach `npm run doku` und `npm run paket` ausführen. Probe mit SpriteCook (Laufanimation des Mädchens von vorn und hinten, Asset-Ids in der Gesprächsnotiz des Gedächtnisses): Der Auftraggeber findet die Qualität ausreichend und will den Tarif Starter buchen; danach Satz für beide Spieler erzeugen und zuerst in der Werkstatt zeigen.

**Hinweis zum nächsten Merge von `strang/kern`:** In 0.19.1-alpha hat die Integration in `raeume.js` die Plätze von Warja, Kolja und Sonja im Ballettsaal von Hand auf die Werte von kern gesetzt (72/92, 88/80, 104/92), weil am Telefon die Bank mit den Ballettschuhen verdeckt war. Bei einem Konflikt an diesen Zeilen gilt die Fassung von kern.

## Stand am 17.12.2026 abends (das Neueste, gilt vor allem Älteren in dieser Datei)
- **Veröffentlicht:** `main` = Tag `v0.20.1-alpha` (05e49cd): Korrekturen an Akt 1 bis 3; Akt 4 ist in Daten und Darstellung gebaut (Loge mit Bühnenfeld, Programmzettel, Lager, Tafel „Ende“, Abspann aus `abspann.js`) und gesperrt. Tor: 1436 Unit-Tests, 421 Browser-Tests (309 + 112).
- **Vor der Freigabe von Akt 4:** (1) ansicht: Schriftzug `img/ui/ende-schriftzug.webp` statt der Geräteschrift in der Tafel, Programmzettel liest `prog_gehoert:<melodie>` (Auftrag läuft); (2) acht offene Fakten in `docs/arbeit/kern.md`, „Faktenprüfung Akt 4“; (3) leere Felder im Abspann (Idee/Leitung/Texte, Erste Tester) füllt der Auftraggeber; (4) ganzes Tor.
- **Reihenfolge danach (Auftraggeber, `docs/entscheidungen.md`):** Modularisierung (Entwurf freigegeben), dann Einbau von Notenspiel (`strang/werkstatt`, eb5df2b und später, noch nicht in integration) und Laufanimationen, dann „Spielstand übernehmen“, dazu Hinweise am iPhone (Home-Bildschirm, Telefon drehen) und die Runde zur Oberfläche (Startmenü).
- **Strang werkstatt** ist seit dem 17.12. der fünfte Strang (Ordner `.worktrees/werkstatt`, Port 8005).

## Stand am 17.12.2026 nachmittags (das Neueste, gilt vor allem Älteren in dieser Datei)
- **Veröffentlicht:** `main` = `origin/main` = Tag `v0.20.0-alpha` (Commit 0a4fc27): Akt 3 freigegeben, Plakatstrecke, Drehorgelspieler an der großen Orgel, Innenräume nach dem Mariinski-Theater. Tor: 1422 Unit-Tests, Paket, Drehbuch streng, 407 Browser-Tests (Drittel 1: 309, Drittel 3: 98; Drittel 2 ist bei dieser Aufteilung leer). Die beiden langen Durchspiele „mit der Maus“ (Akt 2, Akt 3) laufen in die Zeitgrenze von 420 s, wenn nebenher etwas anderes den Rechner belastet: die Drittel nacheinander und allein laufen lassen.
- **`integration/prototyp` danach:** kern 5988f6d (Finale in der Reihenfolge des Balletts, Zuckerfee zuletzt; Loge als eigener Raum; Lager des Mäusekönigs), medien d10fc07 (acht Bühnenfelder `img/szenen/loge-buehne/<melodie>.webp`, Lage `px:[770,290,445,285]` im Bild der Loge), ansicht 5d489eb (Notenspiel mit Längenbalken). 1428 Unit-Tests grün. Noch nicht veröffentlicht (nur Werkstatt und gesperrter Akt 4 betroffen).
- **Nächster Schritt Hauptgeschichte:** ansicht stellt Akt 4 dar (Loge mit wechselndem Bühnenfeld je Stück, Programmzettel als eigene Seite mit Umblättern am Telefon, Lager mit Spiegel, neue Rätselarten, Finale, Spielende) und spielt ihn durch (`tests/e2e/akt4.spec.js`). Danach Faktenprüfung, Freigabe, 0.21.0-alpha.
- **Offen bei Bildern für Akt 4:** drei Musiker (Geigerin, Hornist, Pauker), Becken-Nussknacker, Celesta von innen (zeichnen). Blumenwalzer-Feld: Girlande hängt vor den Vorhängen (vom Auftraggeber noch nicht beurteilt).
- **Entwürfe, noch nicht gebaut:** Lexikon und Bonusspiele (`docs/superpowers/specs/2026-12-17-lexikon-und-bonusspiele-design.md`, Recherche in `docs/recherche/`). Notenspiel: Tonhöhen-Stufen für die Flöte (Wunsch vom 17.12.; geeignete Stücke nach Zahl der Töne: Marsch 3, Walzer 4, Arabisch, Trepak, Zuckerfee, Chinesisch je 5; Rohrflöten 10, ungeeignet).
- **Nächster Auftrag an ansicht nach Akt 4 (Wunsch des Auftraggebers vom 17.12.2026):** Laufanimationen einbauen. Vorhanden als Bildstreifen (640 hoch, Bilder nebeneinander): Junge `img/anim/spieler/junge-lauf-{vorn,hinten,links,rechts}.webp`, Pip `img/anim/fig/pip-lauf-{vorn,hinten,links,rechts}.webp` (Pip von vorn trippelt nur und ist nicht streng frontal). Es fehlt das Mädchen ganz (SpriteCook, Guthaben 6 Credits, Aufladung durch den Auftraggeber offen); bis dahin gleitet das Mädchen wie bisher. `img/anim/spieler` und `img/anim/fig` stehen in `tools/paket.js` unter `NICHT_IM_PAKET`: beim Einbau nur die benutzten Laufstreifen ins Paket nehmen. Strang werkstatt (Notenspiel) steht bei eb5df2b: eine Uhr, selbst spielen im Kreis, Mitzählen, Starttempo; noch nicht in integration gemergt, wartet auf das Urteil des Auftraggebers.
- **Auffälligkeit:** Im Zuschauerraum stehen Kind und Pip am Eingang vorn links zwischen den Sitzreihen (Foto mit gesetztem Stand); bei der Arbeit an Akt 4 prüfen.

## Stand am 17.12.2026 mittags (der Auftraggeber ist abwesend, Auftrag: Akt 3 und Akt 4 so weit wie möglich bauen und veröffentlichen; das Notenspiel wird später fertig)
- `integration/prototyp` enthält: Umbau der Arbeitsregeln (Stufen, erzeugte Dokumente, Regeln 14 bis 16, Werkstatt), `docs/kosten.md`, kern bis c0e6ee9 (Plakat-Daten, Solofassungen, Akt 3 bis zum Ende, nicht freigegeben), Drehbuch-Werkzeug für Akt 3, medien bis ddd5d29 (Plakat, Bildfolgen, Laufen, Drehorgelspieler an der großen Orgel). `main` steht noch auf 0.19.1-alpha.
- **Achtung Markt:** Das neue `img/szenen/markt.jpg` zeigt den Drehorgelspieler an der Orgel. Bis kern den Ort des Spielers umgestellt hat (Aufgabe A), steht er im Spiel doppelt. Nicht veröffentlichen, bevor das zusammengeführt und angesehen ist.
- Laufende Aufträge (Agenten auf Sonnet, Berichte kommen in der Sitzung an; maßgeblich ist, was committet ist): **ansicht** (Plakatstrecke ans Spiel, Akt 3 darstellen, `tests/e2e/akt3.spec.js`), **kern** (Aufgabe A Markt neu ordnen, Aufgabe B Akt 4 nach dem Entwurf mit den Vorschlägen zu den Fragen 4 bis 6).
- Danach durch die Integration: kern in ansicht einmischen lassen (Markt, Akt 4), `strang/ansicht` einmischen, Akt 3 in `AKTE` freigeben (der Auftraggeber hat die Veröffentlichung von Akt 3 und 4 am 17.12. angeordnet), Version 0.20.0-alpha, Neuigkeiten, ganzes Tor, veröffentlichen. Akt 4 erst, wenn er in der Darstellung durchgespielt ist; fehlende Bilder für Akt 4 NICHT ohne den Auftraggeber erzeugen (Kosten), Liste sammeln.
- Werkstatt: `werkstatt/plakat/` und `werkstatt/takt/` (Notenspiel, zweite Fassung mit Notensystem; offen: Urteil des Auftraggebers, längere Runden brauchen die Notenwerte der ganzen Ausschnitte aus der Klangwerkstatt).
- Server für den Auftraggeber: Port 8002 im Ordner `.worktrees/ansicht` (läuft nur, solange die Sitzung läuft).
- Offen beim Auftraggeber: Ruhebewegungen der Figuren ruhiger neu erzeugen oder so lassen; SpriteCook aufladen (Liste des Bedarfs: Mädchen laufen, Pip von vorn, Kurbeln, Plakatecke, rund 210 Credits); Walzentausch als Aufgabe und Anstoß zum Instrumentenbauer; Klangfarben-Detektiv „erst zwei, dann drei“; Quelle für die Längen der Harfensaiten; Preise von Artlist und Claude-Abo für `docs/kosten.md`; Branches `design/spielwelt` und `strang/offline` löschen.

**Befund aus der Recherche vom 17.12.2026 (`docs/recherche/2026-12-17-lexikon-klexikon-bilder-fakten.md`), an kern:** Die acht Stücke im Finale (`loge.prog1` bis `prog8`) stehen in der Reihenfolge der Suite, sind aber als Reihenfolge im Ballett ausgegeben. Im Ballett lautet sie: Ouvertüre, Marsch, Arabischer Tanz, Chinesischer Tanz, Trepak, Tanz der Rohrflöten, Blumenwalzer, Tanz der Zuckerfee (Quelle in der Recherche). Vor der Freigabe von Akt 4 berichtigen, auch die Zähler in den Beschriftungen und Rätsel, die die Reihenfolge abfragen. Nicht belegt und deshalb nicht als Tatsache ins Spiel: Zahl der Ränge im Mariinski-Theater, Aussehen der Theaterzettel von 1892, Tschaikowskis Begegnung mit der Celesta in Paris (nur in Suchtexten gesehen). Widersprüchliche Daten (Dornröschen 5. oder 15. Januar 1890; Schwanensee 1876 Entstehung, 1877 Uraufführung) im Spiel nur als Jahr nennen.

## Auftrag „Plakat“ vom 17.12.2026 (der Auftraggeber: „baue es ein“)
Vorlage zum Ansehen: die Vorschauseiten der Sitzung (`plakat.html`, `theaterplatz.html`, im Scratchpad unter `plakat-neu/`, überleben keinen Neustart) und `docs/medien.md`, Abschnitt „Das Nussknacker-Plakat und erste Bildfolgen“. Die Bilder liegen auf `strang/medien` (43a66f6). Festgelegt: Das Nussknacker-Plakat hängt **von Anfang an**; neu ist später nur, dass es lose ist. Es wird also kein Satz „das neue Plakat wurde aufgehängt“ gebraucht.

**kern** (`raeume.js`, Tests):
1. Alle Texte durchsehen, die das Plakat beschreiben (Pips Hinweise, Ansehen, Erzählerin, Bildkarten): keine Ballerina mehr, sondern der Nussknacker mit Clara vor dem Weihnachtsbaum. Der Wortlaut auf dem Plakat bleibt.
2. `GEGENSTAENDE.plakat.schau`: `oben` und `unten` entfallen, der Text steht im Bild `img/gegenstaende/plakat.jpg` (720×964).
3. Ablauf am losen Plakat: Beim Einrollen fällt das Notenstück zu Boden, Pip hebt es auf und gibt es erst her, wenn seine Frage beantwortet ist. Prüfen, ob Texte und Zustände dazu passen (wer hat das Stück wann); das Rätsel ist „unabdingbar“ im Sinn von Regel 15 (kein Scheitern, keine fühlbare Sonderhilfe).
4. Daten für die Darstellung: am Ort des losen Plakats in der Totale eine Bildfolge (`img/anim/plakat-ecke-theater.webp`, Feld 44×44 an Szenenpixel 750/451.67, Folge 0,1,0,1,0 mit Pause), am Plakat der Nahansicht „einrollen“, bei Pip mit dem Stück `img/anim/pip-fetzen.webp`. Feldnamen mit `ansicht` abstimmen (Wünsche in den Strangdateien).
5. Später, mit Quelle: Hinweis im Spiel, dass Bildplakate in Sankt Petersburg erst 1897 gezeigt wurden (erste internationale Plakatausstellung). Der Halbsatz „1892 hatten Plakate nur Text“ ist noch nicht belegt.

**ansicht** (`ansicht.js`, `welt.css`, Tests, `werkstatt/`):
1. Bildfolgen abspielen: Streifen aus gleich großen Einzelbildern, Folge und Pause als Daten, Schleife oder einmal; bei `prefers-reduced-motion` steht das erste Bild.
2. Einrollen gerechnet (nicht erzeugt): Das Plakat wird von unten nach oben abgedeckt, an der Kante wandert eine Papierrolle mit, die dicker wird; Motiv und Schrift stehen still. Danach liegt das leere Brett frei (`plakatwand-leer.jpg`) und die Rolle wandert als `plakat-rolle.webp` in die Tasche.
3. Der Notenfetzen löst sich, wenn die Rolle ihn freigibt, trudelt nach unten aus dem Bild; danach kommt Pip von unten ins Bild und winkt mit dem Stück (Bildfolge), dann beginnt seine Frage.
4. Die Strecke zuerst als Seite `werkstatt/plakat/` (Regel 14), dann Einbau; Durchspiel-Test dazu.
5. Der Plakattext wird nicht mehr von der Ansicht gesetzt (Befund B11 ändert sich entsprechend).

**medien** (Integration): `plakatwand-leer.jpg` glätten (Abdruck des alten Plakats), `plakat-rolle.webp` ohne rosa Ballerina, eine gezeichnete Papierrolle für das Einrollen, Notenfetzen als Bild passend zu den übrigen Notenstücken; Laufanimationen der Spieler (Proben liegen vor, Seitenansichten fehlen).

## Als Nächstes, in dieser Reihenfolge
1. Berichte der drei zuletzt laufenden Agenten einsammeln: Sie gehören zur alten Sitzung und melden sich dort; in der neuen Sitzung zählt, was committet ist und in den Strangdateien steht. Nicht committete Arbeit in den Ordnern ansehen, fertig machen oder als Diff sichern.
2. Die neuen Solofassungen sind auf `strang/medien`; kern trägt sie ein (siehe oben).
3. kern: K31c bis e. Danach Akt 3 in die Darstellung einmischen, durchspielen, als `-alpha` veröffentlichen (Etappen sind erlaubt, wenn ein ganzes Blatt spielbar ist).
4. ansicht: A25 (Befunde), dabei B18 dem Auftraggeber zeigen.
5. Akt 4: offene Fragen 4 bis 6 klären, dann bauen.
6. Unabhängige Prüfung von Akt 2 und 3, dann `-alpha` streichen.

## Arbeitsweise, die sich bewährt hat
- Höchstens zwei bis drei Agenten gleichzeitig, **auf Sonnet** (`model: sonnet`), solange das Nutzungslimit knapp ist; kurze Aufträge mit „sparsam arbeiten“, Zwischenmeldungen von höchstens zehn Zeilen. Agenten mit langem Verlauf durch frische ersetzen (sie lesen `AGENTS.md`, `STATUS.md` und ihre Strangdatei).
- Jede Entscheidung des Auftraggebers sofort festhalten: Entwurf (eigener Commit auf `design/ueberarbeitung`), `docs/entscheidungen.md`, bei Befunden `STATUS.md`.
- Bilder: Varianten eines vorhandenen Bildes direkt bearbeiten, Eigenständiges erzeugen (Artlist, Modell „Nano Banana 2“, Bild-zu-Bild mit vorhandener Kunst als Vorlage, 16:9 2K = 130 Credits, Kosten nennen), Schrift nie erzeugen. Figuren vor Magenta (Pip vor Grün) erzeugen und freistellen. Herkunft je Datei in `docs/medien.md`. Geometrie und „Sankt Petersburg 1892“ prüfen.
- Klang: nur am Inhalt belegte Quellen; wo eine einzelne Figur spielt, klingt nur ihr Instrument; im Ballettsaal nur Klavier; Orchester nur bei Proben und im Finale.
- Die Festplatte des Macs war am 17.12. voll (nur noch einige GB frei): keine großen Kopien anlegen, Arbeitskopien löschen.

## Offen beim Auftraggeber
- Akt 4, Fragen 4 bis 6 (Geige als Melodieinstrument im Graben; Finale zuerst mit Ausschnitten; das Kind sitzt in der Loge).
- Plakat: Pips Frage ist nicht überspringbar (ohne Scheitern); der Werbesatz auf dem Plakat ist erfunden. Beides einverstanden?
- Akt 3: Hörfrage statt Mittippen, bis das neue Mittippen eingebaut ist: einverstanden?
- Hörurteil zu den neuen Solofassungen (Flöte, Klarinette, Hafen), sobald sie da sind.
- Speicherplatz auf dem Mac.
