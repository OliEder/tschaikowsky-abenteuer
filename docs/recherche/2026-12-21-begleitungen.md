# Begleitfiguren aus der Partitur für das Notenspiel (Recherche, 21.12.2026)

Frage: Welche einfache, echte Begleitfigur steht in den gespielten Takten jedes Stücks, die ein Kind im Notenspiel statt der Melodie spielen könnte, während das Orchester die Melodie spielt? Nichts davon ist im Spiel gebaut oder geändert; dies ist eine reine Lesearbeit.

Stand der Belege: Alle Notenfolgen stammen aus einem Skriptlauf über die MusicXML-Abschriften (Hilfsskripte `lies.py`, `ana.py`, `metrik.py`, nicht im Repository, im Arbeitsordner der Sitzung). Wo ich etwas nur vermute, steht „vermutet“; was ich nicht prüfen konnte, steht in Abschnitt 7.

## 1. Ergebnis

- **Drei Stücke haben eine einfache, in der Partitur wirklich vorhandene Begleitfigur, die sich in den gespielten Takten kaum ändert:** der Chinesische Tanz (Kontrabässe, ein Ton, Zählzeit 1 und 3, in allen 14 Takten gleich), der Tanz der Zuckerfee (Celli und Kontrabässe, ein Ton, Zählzeit 1 und 2, in 9 von 12 Takten gleich) und der Blumenwalzer (Bratschen auf 2 und 3 plus Kontrabass auf 1, in 15 von 16 Takten gleich). Der Arabische Tanz hat ein vollkommen gleichmäßiges Ostinato (16 von 16 Takten gleich, zwei Töne), aber mit sechs Sechzehnteln je Takt ist es schnell.
- **Keine brauchbare Begleitung** haben der Marsch (die tiefen Streicher laufen in Achteln durch 19 verschiedene Töne, die Hörner wiederholen den Rhythmus der Melodie), die Ouvertüre (die Begleitung folgt dem Melodierhythmus, später acht Sechzehntel je Takt; Celli und Kontrabässe fehlen im Stück) und der Trepak (nur Gegenschläge, 10 von 16 Takten weichen vom Muster ab).
- **Der Rhythmus allein ist in vielen Fällen schon durch das vorhandene Schlagwerk abgedeckt**, weil die einfachsten Begleitungen eben auf dem Grundschlag liegen: Triangel, Becken und Kleine Trommel spielen heute in 4/4 die Zählzeiten 1 und 3, sonst nur die 1; das Tamburin schlägt die 1 und rasselt auf den übrigen Zählzeiten (`ansicht/notenspiel/rein.js`, Abschnitt der Zählzeiten; `audio/stuecke/zeiten.json`, Feld `betont`). Neu wäre bei einer Begleitfigur der Klang des echten Instruments, die Tonhöhe (Stufe 2 bis 4 des Notenspiels) und die Aufgabe „Begleiten statt Melodie“. Rhythmisch neu sind nur die Gegenschläge (Trepak, Rohrflöten-Bratschen, Zuckerfee-Violinen), der durchlaufende Achtelwechsel der Fagotte im Chinesischen Tanz und das Ostinato im Arabischen Tanz.
- **Einen Teil gibt es schon als Daten:** `audio/stuecke/zeiten.json` führt für den Chinesischen Tanz zwei „Spuren“ (`fagotte`: f und B im Wechsel; `kontrabass`: „gezupft auf eins und drei“, Ton bb1) mit Einsatzzeiten je Aufnahme. Die Ansicht liest `spuren` heute nicht (Suche in `ansicht/`, `raeume/`, `werkstatt/`, `tests/`: kein Treffer).

### Übersichtstabelle

Tonnamen wie im Katalog (`raeume/katalog.js`): c4 = eingestrichenes c, `b` = H, `bb` = B. Zählzeit „1+“ = das „und“ nach der 1. Anschläge/s im Mittel der geregelten Takte beim Tempo der Aufnahme (`zeiten.json`); bei „Schnecke“ (Faktor 0,6, `TEMPI` in `rein.js`) rund 0,6-mal so viel. „Töne“ = verschiedene Tonhöhen im gespielten Bereich (bei Akkorden der unterste Ton).

| Stück (Takt, Aufnahme) | Takte | Stimme (Instrument) | Figur kurz | Anschläge je Takt (gesamt) | Töne | Regelmäßigkeit | Klang im Spiel? | Eignung |
|---|---|---|---|---|---|---|---|---|
| Chinesischer Tanz (4/4, ♩ = 120) | 3–16 | Kontrabässe, gezupft | bb1, Achtel auf 1 und 3, sonst Pause | 2 (28), 1,0/s | 1 | 14 von 14 Takten gleich | Kontrabass gezupft ja (e1–c4) | **gut** |
| Chinesischer Tanz | 3–16 | Fagott 1 | f2 auf den Schlägen, bb1 auf den „und“, 8 Achtel | 8 (112), 4,0/s | 2 | 14 von 14 | Fagott nein; Töne durch Kontrabass abgedeckt | bedingt (schnell) |
| Chinesischer Tanz | 3–16 | Fagott 2 | d2, 8 Achtel (in 5 Takten d#2/c2 im Wechsel) | 8 (112), 4,0/s | 3 | Rhythmus 14 von 14; Ton d2 in 9 Takten | wie Fagott 1 | bedingt (schnell) |
| Tanz der Zuckerfee (2/4, ♩ = 64) | 5–16 | Kontrabässe pizz. (und Celli pizz., eine Oktave höher) | e2, Achtel auf 1 und 2 | 2 (27), 1,1/s | 1 in 6 Takten, 9 im ganzen Bereich | Rhythmus 9 von 12; Ton e2 in 6 von 12; Abweichung T8, T12, T16 | Kontrabass gezupft ja; Celli nein (e4 über c4) | **gut** |
| Blumenwalzer (3/4, ♩ = 160) | 38–53 | Bratschen | Viertel auf 2 und 3, Pause auf 1 | 2 (31), 1,8/s | 4 | Rhythmus 15 von 16 (T53 weicht ab) | Klavier ja (c3–c6); Bratsche nein | **gut** |
| Blumenwalzer | 38–53 | Kontrabässe pizz. | Viertel auf 1 | 1 (16), 0,9/s | 10 (T38–44: d2) | Rhythmus 16 von 16 | Kontrabass gezupft ja | gut (wie Triangel) |
| Arabischer Tanz (3/8, ♩ = 144 Achtel) | 14–29 | Ostinato Bratschen (Celli eine Quinte tiefer) | d3 d4 d4 d3 d3 d4, sechs Sechzehntel | 6 (96), 4,8/s | 2 | 16 von 16, auch im Ton | Celli-Ton g2/g3: Kontrabass ja; Bratschen-Ton d3/d4: Klavier ja | bedingt (ausgedünnt 2,4/s) |
| Spanischer Tanz (3/4, ♩ = 174; Bearbeitung nach Klavierauszug) | 5–20 | Celli pizz. | Viertel auf 1 (d3 oder d#3) und auf 3 (bb2), Pause auf 2 | 2 (32), 1,9/s | 3 | Rhythmus 16 von 16; d3/d#3 wechseln alle 2 Takte | Kontrabass gezupft ja (Lage); Cello nein | bedingt (keine Orchesteraufnahme) |
| Tanz der Rohrflöten (2/4, ♩ = 72) | 3–18 | Kontrabässe pizz. | Achtel auf 1 und 2 | 2 (31), 1,2/s | 10 (T3–5, 11–13: d2 und a1) | Rhythmus 15 von 16 (T10) | Kontrabass gezupft ja | bedingt (viele Töne) |
| Schneeflockenwalzer (3/4, ♩ = 216; Bearbeitung nach Klavierauszug) | 1–8 | Celli pizz. | Zählzeit 2, im Wechsel mit 1 und 3 | 1 bis 2 (11), 1,6/s | 2 | Zweitaktmuster, T8 anders | Kontrabass gezupft ja; **keine Aufnahme und keine Zeiten im Spiel** | bedingt (nicht nutzbar, bis Aufnahme da ist) |
| Trepak (2/4, ♩ = 152) | 1–16 | Kontrabässe / Fagotte (Celli, Bratschen) | Gegenschläge auf dem „und“ | 0 bis 2 (22), 1,7/s | 3 | 6 von 16 gleich, 10 abweichend | Kontrabass gestrichen ja | **ungeeignet** |
| Marsch (4/4, ♩ = 126) | 1–16 | Celli und Kontrabässe pizz. | 8 Achtel, laufende Linie | 0 oder 8 (59), 1,9/s | 19 | 3 Muster; nur T5–7 und T13–15 gleich im Rhythmus | Kontrabass ja | **ungeeignet** |
| Marsch | 8, 16 | Becken | ein Schlag auf Zählzeit 4 | 1 in 2 Takten | – | alle 8 Takte | Becken: Ersatzklang (Triangel) | bedingt (zu selten) |
| Ouvertüre (2/4, ♩ = 116) | 1–16 | Bratschen | folgen dem Melodierhythmus, ab T9 acht Sechzehntel | 2 bis 8 (88), 5,3/s | 14 | 6 Rhythmen | Klavier ja | **ungeeignet** |

Die Aufnahmen im Spiel (Tempo, Taktdauer) stehen in `audio/stuecke/zeiten.json`. Für den Schneeflockenwalzer gibt es dort keinen Eintrag; sein Tempo (♩ = 216) steht nur in der MusicXML (`sound tempo`).

## 2. Lesehilfe und Verfahren

- **Quelle:** `/Users/oliver-marcuseder/craft-out/klangwerkstatt/klang/noten/<stück>.musicxml` (inhaltsgleich mit `klang/noten/` im Arbeitsordner der Integration; per `cmp` geprüft). „Klingend notiert“ laut Kopf der Dateien.
- **Anschlag** = ein Notenanfang (Akkord = ein Anschlag; Fortsetzung eines Haltebogens zählt nicht; Pausen zählen nicht).
- **Zählzeit** (1-basiert) nach der Taktart: in 4/4, 3/4, 2/4 ist die Zählzeit ein Viertel, „1+“ das Achtel danach; in 3/8 ist sie ein Achtel.
- **Vergleichswert Melodie:** Die vereinfachte Melodie des Katalogs (Feld `noten`, `raeume/katalog.js`) hat in den gespielten Takten je Sekunde (Anschläge ohne Pausen, Taktdauer aus `zeiten.json`): Marsch 1,9, Walzer 3,1, Zuckerfee 1,9, Ouvertüre 3,1, Trepak 5,0, Chinesisch 1,3, Arabisch 1,7, Spanisch 3,8, Schneeflocken 3,5, Rohrflöten 2,2. Die Anschläge je Sekunde allein sagen wenig: Eine Begleitfigur wiederholt sich, die Melodie nicht. Deshalb steht bei jeder Figur auch, in wie vielen Takten sie gleich ist.
- **Stufen im Spiel** (`STUFEN` in `rein.js`): 1 Rhythmus mit einem Knopf, 2 bis 4 ein Knopf je Tonhöhe, **höchstens fünf Tonhöhen** (`tonKnoepfe`, `ausschnittFuenf`). Meine Stufen (a) bis (c) unten entsprechen: (a) = Stufe 1, (b) = Stufe 2 und 3, (c) = wie notiert.
- **Ausdünnungsregeln**, wo ich sie brauche: **Regel A** „bei Akkorden der unterste Ton“; **Regel B** „von den Sechzehnteln nur die auf dem Achtel“ (nur Arabischer Tanz).
- **Schwierigkeit:** Die Einstufung für Neunjährige ist meine Begründung aus Zahlen (Anschläge/s, Gleichmäßigkeit, Gegenschläge, Töne), nicht an Kindern erprobt.
- **Abgleich mit der Partitur:** Für Marsch, Walzer, Zuckerfee und Arabischen Tanz liegt ein Tonhöhenabgleich der Abschrift mit der gesetzten Ausgabe von Daniel Rosen (IMSLP #263374) vor (`klang/berichte/abgleich-<stück>.json`); er meldet für die hier genannten Begleitstimmen in den gespielten Takten durchweg „gleich“ (Ausnahmen betreffen nur Hörner im Walzer T41 und T57, Violinen im Arabischen Tanz T46, 48, 56, 58, Fagotte T44/45, die Celesta im Zuckerfee T11). Der Abgleich vergleicht Tonfolgen, nicht Rhythmen; die Rhythmusprüfung (`berichte/rhythmus-pruefung.json`) fand z. B. beim Walzer 104 von 118 sicheren Taktgruppen mit gleichen Einsätzen. Für Chinesischen Tanz, Trepak, Rohrflöten und Ouvertüre (maschinell abgeschrieben) gibt es keinen Abgleichsbericht; ich habe die Seiten 70/71 (Chinesisch T1–15), 47 (Zuckerfee, etwa T8–15) und 54 (Trepak, T5–7 und Umgebung) der Rosen-Ausgabe als Bild angesehen: Die hier beschriebenen Figuren stehen dort so (Fagotte und Kontrabass im Chinesischen Tanz, Celli und Kontrabass im Zuckerfee, Fagotte, Celli, Kontrabass im Trepak als Achtel auf dem „und“).

## 3. Je Stück

### 3.1 Marsch (Nr. 2), 4/4, ♩ = 126, Takt 1,905 s, gespielte Takte 1–16

Datei `marsch.musicxml`, 17 Stimmen.

1. **Wer begleitet:**
   - T1–4 und T9–12: Horn 1 und Horn 3 wiederholen b4 im Rhythmus der Melodie (b4 Achtel auf 1, Pause, drei Achteltriolen auf 2, Achtel auf 3, Achtel auf 4); Horn 2/4 spielen e4 auf 3 und 4 (T1, T3, T9, T11) und d4 auf 1, e4 auf 3 (T2, T4, T10, T12). Das ist der Melodierhythmus auf einem Ton, keine eigene Figur.
   - T5–8 und T13–16: Celli pizz. und Kontrabässe pizz. (Oktave tiefer): acht Achtel je Takt, z. B. T5 Celli `a2 g#2 a2 b2 c3 c#3 d3 f#2`, T6 `g2 f#2 g2 a2 bb2 b2 c3 e2`, T7 `a2 bb2 b2 c3 c#3 d#3 e3 g3`, T8 `a3 b3 c4 c#4 d4` plus Pause. Die Violinen spielen darüber die Melodie in Achteln mit Sechzehntelauftakten.
   - Becken: ein Schlag auf Zählzeit 4 in T8 und T16 (Stimme „Becken“, Notenkopf x, Achtel).
2. **Regelmäßigkeit:** Celli/Kontrabässe: 59 Anschläge, 19 verschiedene Töne, Rhythmus in T5–7 und T13–15 gleich (8 Achtel), T8 fünf Achtel, T16 sechs Anschläge. Keine Figur, die sich wiederholt (Beleg: `marsch.musicxml`, Stimmen „Celli pizz“ und „Kontrabässe pizz“, T5–16).
3. **Einfachste Fassung:** (a) Achtel durchlaufend (8 je Takt, 4,2/s) mit Regel A nicht nötig; (b) und (c) wegen 19 Töne nicht sinnvoll. Becken: ein Knopf, zwei Schläge in 16 Takten, vorher 7 Takte Pause zählen.
4. **Schwierigkeit:** Celli/Kb 4,2 Anschläge/s ohne Wiederholung: zu schwer. Becken: 0,07 Anschläge/s, keine Synkope, aber 15 s Warten. Nachschläge nein.
5. **Instrument/Klang:** Celli und Kontrabässe im Orchester; Kontrabass gezupft im Spiel (e1–c4) deckt die Kb-Töne e1–d3 ab. Becken: Eintrag `becken` in `rein.js` nutzt den Triangel-Ton als Ersatz („solange es keine eigenen Aufnahmen gibt“).
6. **Eignung:** ungeeignet. Das Becken wäre allenfalls eine kurze Sonderaufgabe („Pausen zählen“), kein Begleitrhythmus.
7. **Schlagwerk heute:** Triangel, Becken, Kleine Trommel auf 1 und 3 in jedem Takt; die echten Beckenschläge (T8, T16) werden nicht gespielt.

### 3.2 Blumenwalzer (Nr. 13), 3/4, ♩ = 160, Takt 1,125 s, gespielte Takte 38–53

Datei `walzer.musicxml`, 11 Stimmen, Takte 34–60. Die Melodie spielen die vier Hörner (T38 ff.).

1. **Wer begleitet** (Beleg `walzer.musicxml`):
   - **Bratschen** T38–52: Pause auf 1, Viertel auf 2 und 3 mit gleichem Ton oder Akkord. T38, 40–42, 44, 45: f#3; T39, 43, 47–49: e3+g3 (T46: e3); T50–51: g3+e4; T52: g#3. T53: nur g3 als Achtel auf 1.
   - **Celli** T38–44: d3 auf 1, auf 2 und 3 der Akkord d3+a3 (T39 und T43: d3+bb3); T45–52: punktierte Halbe auf 1 (d3, c#3, c3, b2, g2, e3, b2, bb2); T53: a2 Achtel.
   - **Kontrabässe pizz.** T38–44: d2 Viertel auf 1, dann Halbepause; T45–53: eine Basslinie, ein Viertel auf 1: d3, c#3, c3, b2, g2, e2, b1, bb1, a1 (T53 als Achtel).
   - Violinen II T45–52: Viertel auf 2 und 3 (a3, bb3, b3, g4, g#4).
2. **Regelmäßigkeit:** Bratschen 15 von 16 Takten im Rhythmus gleich; verschiedene Töne (unterste) e3, f#3, g3, g#3, also 4, in sechs verschiedenen Akkordkombinationen. Kb: Rhythmus 16 von 16, 10 verschiedene Töne (T38–44 nur d2). Celli: 7 Takte Dreierfigur, 9 Takte eine punktierte Halbe.
3. **Einfachste Fassung:**
   - (a) Bratschen: ein Knopf, Anschlag auf 2 und 3 (31 Anschläge in 16 Takten). Oder Kb: ein Knopf, Anschlag auf 1.
   - (b) Bratschen mit Regel A: vier Tonhöhen (e3, f#3, g3, g#3), alle in 16 Takten. Kb: für T38–48 höchstens fünf Töne (11 Takte).
   - (c) Bratschen wie notiert mit Akkorden (nur auf dem Klavier sinnvoll).
4. **Schwierigkeit:** Bratschen 1,8 Anschläge/s, Abstand 0,375 s zwischen 2 und 3, 0,75 s über den Taktstrich. Pause auf Zählzeit 1: Nachschlag im Walzersinn (Schläge auf den Zählzeiten 2 und 3, nicht dazwischen); für Kinder oft schwieriger als „1“, aber für den Walzer „der“ Rhythmus. Kb: 0,9/s, nur die 1, die leichteste Figur.
5. **Instrument/Klang:** Bratschen: kein Streicherklang im Spiel; Klavier c3–c6 deckt e3 bis e4 ab (Harfe ab g3: f#3 und e3 fehlen). Kb: Kontrabass gezupft ja (d2 bis d3 in e1–c4). Kb-Oktavlage: T45–49 stehen die Kb-Töne in derselben Oktave wie die Celli (T45 d3, T49 g2), ab T50 eine Oktave tiefer (T50 e2); der Abgleich mit der Rosen-Ausgabe bestätigt die Tonnamen, ob dort klingend oder in Griffschrift notiert ist, habe ich nicht geprüft.
6. **Eignung:** gut für die Bratschenfigur als „Um-pa-pa“ der Taktart 3/4. **Doppelt zum Schlagwerk:** Das Tamburin spielt im Walzer schon „schlagen auf 1, rasseln auf 2 und 3“, also denselben Rhythmus wie Kb plus Bratschen; neu wären nur Töne und Klang.

### 3.3 Tanz der Zuckerfee (Nr. 14), 2/4, ♩ = 64, Takt 1,875 s, gespielte Takte 5–16

Datei `zuckerfee.musicxml`, 8 Stimmen, Takte 1–16. Die Melodie spielt die Celesta.

1. **Wer begleitet** (Beleg `zuckerfee.musicxml`, alle „pizz.“):
   - **Kontrabässe** und **Celli** (Kb eine Oktave tiefer): Achtel auf 1 und Achtel auf 2, dazwischen Pausen. T5–7 und T13–15: Celli e3, Kb e2 (je zwei Anschläge). T8 und T16: drei Achtel auf 1, 1+ und 2 (Celli e4, Kb e3). T9 Celli `bb2 a2`, T10 `g2 f#2`, T11 `f#3 f#2`, Kb `bb1 a1`, `g1 f#1`, `f#2 f#1`. T12: zwei Sechzehntel und ein Achtel (Celli `b2 c3 b2`, Kb `b1 c2 b1`), danach Pause.
   - **Violinen pizz.** und **Bratschen pizz.** auf dem „und“ (Gegenschläge): Pause auf 1, Anschlag auf 1+, Pause, Anschlag auf 2+ (T5–7, 9–11, 13–15 im Rhythmus gleich, 9 beziehungsweise 7 verschiedene Töne).
2. **Regelmäßigkeit:** Kb/Celli: 27 Anschläge in 12 Takten; Rhythmus „1, 2“ in T5–7, 9–11, 13–15 (9 Takte), Abweichung T8, T12, T16; derselbe Ton e (je Oktave) nur in 6 Takten, im ganzen Bereich 9 verschiedene Töne (Kb f#1 bis e3). Kleinster Notenwert in T12 das Sechzehntel.
3. **Einfachste Fassung:** (a) ein Knopf, Anschlag auf 1 und 2 (mit den drei Ausnahmetakten T8, T12, T16 als „Achtung, jetzt anders“); (b) Töne: bis T9 vier verschiedene (e2, e3, bb1, a1), im ganzen Bereich 9 (mehr als fünf Knöpfe); als Ausschnitt T5–9 oder nur T5–7 und T13–15 mit einem Ton; (c) wie notiert.
4. **Schwierigkeit:** 1,07 Anschläge/s in den gleichmäßigen Takten (zwei Anschläge je 1,9 s), Zählzeiten betont, keine Nachschläge, Pausen nur das „und“ zwischen den Schlägen. Das ist die langsamste Figur der Liste. Die Ausnahmetakte T8, T12, T16 enthalten eine schnellere Gruppe (Sechzehntel im Abstand 0,23 s).
5. **Instrument/Klang:** Celli und Kontrabässe pizz. Kontrabass gezupft im Spiel (e1–c4) deckt alle Kb-Töne ab (f#1 bis e3); die Celli-Töne reichen mit e4 (T8, T16) über c4 hinaus, ein Cello ist nicht im Spiel.
6. **Eignung:** gut. **Doppelt zum Schlagwerk:** Der Rhythmus entspricht dem Tamburin (schlagen auf 1, rasseln auf 2); neu ist der Zupfklang, der Ton und die Ausnahmetakte. Die Gegenschläge der Violinen/Bratschen wären rhythmisch neu, aber schwerer.

### 3.4 Ouvertüre miniature, 2/4, ♩ = 116, Takt 1,034 s, gespielte Takte 1–16

Datei `ouverture.musicxml`, 12 Stimmen, Takte 1–32. Laut Rosen-Ausgabe (Seiten 1–6, Zeilenbeschriftungen) hat die Ouvertüre keine Celli und Kontrabässe; das passt zur Datei.

1. **Wer begleitet:** Bratschen T1–8: im Rhythmus der Melodie auf wechselnden Tönen (T1: `bb3 Pause bb3 Pause bb3(16tel)`); T9–15: acht Sechzehntel je Takt (T9 `d4 d4 c4 bb3 g4 g4 f#4 f4`); Violinen II geteilt: zwei Achtel `c5 d5` auf 1+ und 2 in T2, 6, 10, 14.
2. **Regelmäßigkeit:** Bratschen 88 Anschläge, 6 verschiedene Rhythmen, 14 Töne; nur Violinen II geteilt wiederholt sich (alle vier Takte, 2 Anschläge).
3. **Einfachste Fassung:** nur Violinen II geteilt: 8 Anschläge in 16 Takten (c5, d5), Gegenschlag (Achtel auf 1+ und 2) alle vier Takte. Das ist zu selten, um Begleitung zu sein.
4. **Schwierigkeit:** Bratschen ab T9 7,7 Anschläge/s (Abstand 0,13 s): zu schwer.
5. **Klang:** Bratsche fehlt; Klavier deckt g3 bis bb4.
6. **Eignung:** ungeeignet.

### 3.5 Trepak (Nr. 7), 2/4, ♩ = 152, Takt 0,789 s, gespielte Takte 1–16

Datei `trepak.musicxml`, 20 Stimmen, Takte 1–48. Die Melodie spielen Flöten, Oboen, Violinen.

1. **Wer begleitet** (Beleg `trepak.musicxml`): Fagotte, Celli, Bratschen und Kontrabässe (Kb „arco“) spielen kurze Achtel auf dem „und“. Fagotte (Akkord g2+d3): T1 und T3 auf 1; T2 keine; T4 auf 2+; **T5–7 und T13–15: Pause auf 1, g2+d3 auf 1+ und auf 2+**; T8 und T16 auf 1+ und 2; T9–12 wie T1–4. Kb: dieselben Stellen, g2 (T1, 3, 9, 11) und g1 (T4, 5–8, 12–15), T16 `c2 g1`. Pauke und Tamburin schweigen in T1–16 (Einsatz T17).
2. **Regelmäßigkeit:** 22 Anschläge (Kb, Fagotte); das Muster „1+, 2+“ gilt in 6 von 16 Takten, 4 weitere Muster in den übrigen 10 (je Takt 0, 1 oder 2 Anschläge). Töne (Kb) g1, c2, g2.
3. **Einfachste Fassung:** (a) T5–7 und T13–15: zwei Gegenschläge je Takt; für alle 16 Takte müsste ein Kind fünf wechselnde Muster lernen. (b) Kb mit drei Tönen ist möglich (Stufe 2).
4. **Schwierigkeit:** Abstand der Gegenschläge 0,395 s (2,5/s bei den gleichmäßigen Takten), alle auf dem „und“ (Nachschläge ja), dazu Takte mit Pause: für Neunjährige zu schwer. Im Tempo „Schnecke“ immer noch Gegenschläge.
5. **Klang:** Kontrabass gestrichen ja (g1 bis g2 liegen in e1–c4); Fagott nein.
6. **Eignung:** ungeeignet (die gut wiederholbaren Takte sind nur 6 von 16, und es sind Gegenschläge).

### 3.6 Chinesischer Tanz (Nr. 12e), 4/4, ♩ = 120, Takt 2,0 s, gespielte Takte 3–16

Datei `chinesisch.musicxml`, 9 Stimmen, Takte 1–16. Die Melodie spielen Flöte, Piccolo, Pizzicato-Streicher.

1. **Wer begleitet** (Beleg `chinesisch.musicxml`, T1–16):
   - **Kontrabässe, pizz.:** in jedem Takt `bb1` Achtel auf 1, Pause, `bb1` Achtel auf 3, Pause (T1–16 ohne Ausnahme).
   - **Fagott 1:** in jedem Takt acht Achtel `f2 bb1 f2 bb1 f2 bb1 f2 bb1` (f2 auf den Zählzeiten, bb1 auf dem „und“), Staccato.
   - **Fagott 2:** acht Achtel `d2` (T1–4, 6–8, 10, 12, 14, 16); in T5, 9, 11, 13, 15 `d#2 c2 d#2 c2 d#2 c2 d#2 c2`. „sempre stacc.“ ab T3.
   - Violinen, Bratschen, Celli (pizz., „sempre pizz.“ ab T4/T8) spielen Akkordtöne auf dem „und“ (T5, 6, 9, 10, 13, 14), unregelmäßig.
2. **Regelmäßigkeit:** Kb 14 von 14 Takten gleich (28 Anschläge, 1 Ton). Fagott 1 14 von 14 (112 Anschläge, 2 Töne). Fagott 2 Rhythmus 14 von 14, Töne c2, d2, d#2. Im Spiel gespielter Bereich T3–16 ohne Abweichung.
3. **Einfachste Fassung:** (a) Kontrabass: ein Knopf, Zählzeit 1 und 3; (b) derselbe Ton bb1, also kein Tonwechsel, Stufe 2 bringt nichts Neues; **Fagott 1 mit zwei Knöpfen** (f2 auf der Zählzeit, bb1 auf dem „und“) wäre die Stufe (b); (c) Fagott 1 wie notiert.
4. **Schwierigkeit:** Kb 1,0 Anschläge/s, Abstand genau 1,0 s, nur auf den betonten Zählzeiten 1 und 3 („stark“, „mittel“ in `zeiten.json`), keine Synkope, zwischen den Schlägen jeweils drei Achtel Pause. Die leichteste Figur der ganzen Recherche. Fagott 1: 4 Anschläge/s, vollkommen gleichmäßig, im Wechsel zwischen zwei Tönen; bei „Schnecke“ 2,4/s.
5. **Instrument/Klang:** Kb: Kontrabass gezupft ja (bb1 = Ton 34, im Umfang e1–c4). Fagott: nicht im Spiel; Kontrabass deckt die Töne f2, bb1, c2, d2, d#2 ab. Klavier (ab c3) und Harfe (ab g3) reichen nicht hinunter. **Die Spuren `fagotte` und `kontrabass` für diesen Tanz liegen schon in `zeiten.json` (128 und 32 Einsätze je Aufnahme).**
6. **Eignung:** Kontrabass **gut**; Fagott 1 bedingt (schnell, aber gleichmäßig). **Doppelt zum Schlagwerk:** Der Kb-Rhythmus (1 und 3) ist derselbe wie bei Triangel, Becken und Kleiner Trommel; neu: Ton bb1 und Zupfklang.

### 3.7 Arabischer Tanz (Nr. 12d), 3/8, ♩ = 144 Achtel, Takt 1,253 s, gespielte Takte 14–29

Datei `arabisch.musicxml`, 23 Stimmen, Takte 1–102 (ganz). Die Melodie spielen Violinen (mit sordini).

1. **Wer begleitet** (Beleg `arabisch.musicxml`, Stimmen „Ostinato Bratschen“ und „Ostinato Celli“, beide „con sordini“): in jedem Takt sechs Sechzehntel, Bratschen `d3 d4 d4 d3 d3 d4`, Celli `g2 g3 g3 g2 g2 g3` (T12–32 ohne Abweichung; T10 und T11 weichen ab). Außerdem Klarinette 1 mit einem Haltepunkt d4 ab T14 (Bogen bis T32) und Klarinette 2 g3 ab T15; Tamburin T20–21: vier Zweiunddreißigstel auf 2 und ein Achtel auf 3.
2. **Regelmäßigkeit:** 96 Anschläge je Stimme in 16 Takten, 16 von 16 gleich, auch im Ton; 2 Töne je Stimme (Oktavsprung).
3. **Einfachste Fassung:** (c) alle sechs Sechzehntel; (a) und (b) mit **Regel B** (nur die Sechzehntel auf dem Achtel, also Zählzeit 1, 2, 3): drei Anschläge je Takt, Bratschen `d3 d4 d3`, Celli `g2 g3 g2` (48 Anschläge, Abstand 0,42 s). Ausgedünnt ist das ein Achtelpuls, den das Tamburin schon spielt (schlagen 1, rasseln 2 und 3); die Töne sind neu.
4. **Schwierigkeit:** 4,8 Anschläge/s (Abstand 0,21 s), bei „Schnecke“ 2,9/s; ausgedünnt 2,4/s (1,4/s bei „Schnecke“). Keine Pausen, keine Nachschläge; 3/8 ist ungewohnt (drei Achtel zählen, `zaehlPlan`).
5. **Instrument/Klang:** Bratschen und Celli. Celli-Töne g2/g3: Kontrabass (gestrichen oder gezupft, e1–c4) ja; Bratschen-Töne d3/d4: Klavier ja (d4 liegt über c4, also kein Kontrabass).
6. **Eignung:** bedingt: Das Ostinato ist die gleichmäßigste Stimme überhaupt und im Stück prägend, aber so schnell, dass ohne Ausdünnung und langes Tempo nur gute Spielerinnen und Spieler es schaffen.

### 3.8 Spanischer Tanz (Nr. 12a), 3/4, ♩ = 174, Takt 1,034 s, gespielte Takte 5–20

Datei `spanisch.musicxml`, 5 Stimmen, Takte 1–28, **Bearbeitung nach dem Klavierauszug von Tanejew, keine Orchesterpartitur.** Die Zuordnung der Stimmen zu Instrumenten (Harfe, Celli pizz.) hat die Klangwerkstatt vorgenommen; „Tamburin“ und „Kastagnetten“ sind laut Kopf der Datei „eigene Zutat“ und im Klavierauszug nicht notiert.

1. **Wer begleitet:** Celli pizz.: Viertel auf 1 (T5–6, 9–10, 13–14, 17–18 d3; T7–8, 11–12, 15–16, 19–20 d#3), Pause auf 2, Viertel `bb2` auf 3. Harfe: Pause auf 1, ein Akkord auf 2 (Halbe, klingt über die 3): T5–6, 9–10, 13–14, 17–18 `f3+g#3+bb3`, T7–8, 11–12, 15–16, 19–20 `g3+bb3+d#4`.
2. **Regelmäßigkeit:** Celli Rhythmus 16 von 16 Takten gleich (32 Anschläge, 3 Töne, d3/d#3 wechseln alle zwei Takte); Harfe Rhythmus 16 von 16 (16 Akkorde, 2 Akkordarten im Zweitaktwechsel).
3. **Einfachste Fassung:** (a) Celli: zwei Schläge, 1 und 3, Pause auf 2; (b) Celli mit drei Tönen (bb2, d3, d#3, Stufe 2); Harfe: ein Schlag auf 2 mit Regel A (f3 oder g3, nur zwei Töne).
4. **Schwierigkeit:** Celli 1,9 Anschläge/s, ungleiche Abstände (zwei Viertel, dann ein Viertel); die Pause auf 2 muss gehalten werden. Harfe: 0,97/s, ein Nachschlag je Takt auf Zählzeit 2.
5. **Klang:** Celli: Kontrabass gezupft deckt bb2 bis d#3 ab (klingt eine Oktave tiefer, wenn man die Lage nicht angleicht); Harfe ab g3, also ist `f3` (T5–6 usw.) nicht abgedeckt, Klavier ja. **Aufnahmen: nur `spanisch-klavier-1-28` und `spanisch-hafen-5-28` (Gitarre); keine Orchesteraufnahme im Spiel.** Im Klavier sind Celli und Harfe schon in der Aufnahme mitgespielt, bei „hafen“ nicht.
6. **Eignung:** bedingt: in sich regelmäßig und leicht, aber Bearbeitung statt Partitur, und die Aufnahme „hat“ die Begleitung nicht als Orchester.

### 3.9 Schneeflockenwalzer (Nr. 9), 3/4, ♩ = 216, Takt 0,83 s, gespielte Takte 1–8

Datei `schneeflocken.musicxml`, 4 Stimmen, Takte 1–48, **Bearbeitung nach dem Klavierauszug** (T1–8 = Klavierauszug 37–44).

1. **Wer begleitet:** Celli pizz.: T1, 3, 5, 7 ein Viertel auf 2 (T1 und T3 e3, T5 und T7 e2); T2, 4, 6 Viertel auf 1 und 3 (e3, e3, e2); T8 e2 auf 1. Harfe: Akkord auf 1 und 3 (T1, 3, 5, 7), Akkord auf 2 (T2, 4, 6), T8 Akkord auf 1 und sechs Achteltriolen (`e3 g3 b3 e4 g4 b4`); die Mittelstimmen der Akkorde sind in T5–7 laut Kopf der Datei „nicht sicher lesbar“.
2. **Regelmäßigkeit:** Celli: Zweitaktmuster (Zählzeit 2 | Zählzeit 1 und 3), 11 Anschläge, 2 Töne; Harfe 18 Anschläge, 18 Töne (alle Töne der Akkorde).
3. **Einfachste Fassung:** Celli (a) ein Knopf, (b) e3/e2 (zwei Töne).
4. **Schwierigkeit:** 1,6 Anschläge/s, der Wechsel von „2“ zu „1 und 3“ ist ein Nachschlag in jedem zweiten Takt.
5. **Klang:** Kontrabass gezupft ja; Harfe nur oberhalb g3 (viele Akkordtöne darunter).
6. **Eignung:** bedingt, für jetzt nicht nutzbar: Im Spiel gibt es **keine Aufnahme und keine Zeiten** (`audio/stuecke/schneeflocken/` fehlt, `zeiten.json` ohne Eintrag, kein Eintrag in `STUECKE`).

### 3.10 Tanz der Rohrflöten (Nr. 12c), 2/4, ♩ = 72, Takt 1,667 s, gespielte Takte 3–18

Datei `rohrfloeten.musicxml`, 8 Stimmen, Takte 1–18. Die Melodie spielen drei Flöten.

1. **Wer begleitet** (Beleg `rohrfloeten.musicxml`, „pizz.“ ab T1):
   - **Kontrabässe:** Achtel auf 1 und 2. T3–5 und T11–13 `d2 a1`; T6 `e2 a1`; T7 `c#2 d2`; T8 `e2 f#2`; T9 `g2 g#2`; T10 `a2` nur auf 1; T14 `e2 a1`; T15 `c#2 d2`; T16 `f2 f#2`; T17 `g#2 a2`; T18 `b2 a2`.
   - **Bratschen:** Gegenschläge auf 1+ und 2+ (T3–5, 11–13 `a3 a3`; sonst wechselnde Töne bis b4).
   - **Celli:** vier Achtel (T3–5, 11–13 `d3 a2 a2 a2`; sonst Paare gleicher Töne).
2. **Regelmäßigkeit:** Kb Rhythmus 15 von 16 Takten (T10 nur ein Anschlag), aber 10 verschiedene Töne; je gleiche Tonpaare nur T3–5 und T11–13.
3. **Einfachste Fassung:** (a) Kb: Anschlag auf 1 und 2 (jede Zählzeit); (b) nur sinnvoll für Ausschnitte (T3–8: sechs Takte mit 5 Tönen).
4. **Schwierigkeit:** 1,2 Anschläge/s, auf jeder Zählzeit; keine Nachschläge (Kb); Bratschen Gegenschläge (schwerer).
5. **Klang:** Kontrabass gezupft ja (a1 bis b2); Bratschen: Harfe (ab g3) und Klavier decken a3 bis b4.
6. **Eignung:** bedingt: Rhythmus leicht, doppelt zum Tamburin (1 schlagen, 2 rasseln); Töne zu wechselhaft für Stufe 2 über den ganzen Bereich.

## 4. Vollständigkeit der MusicXML-Dateien

Stimmenzahl und Taktumfang stammen aus den Dateien (`<part-name>`, `measure number`). Die Zeilenbeschriftung der Rosen-Ausgabe (IMSLP #263374, `klangbibliothek/IMSLP263374-PMLP03607-The_Nutcracker_Suite.pdf`, Textebene der PDF) zeigt die Stimmen des Orchesters, aber nicht, ob eine Stimme im Ausschnitt spielt oder pausiert; ein Fehlen in der Datei ist deshalb nur ein Hinweis. „nicht geprüft“ heißt: keine Aussage möglich.

| Stück | Stimmen | Takte | Gegenüber der Rosen-Ausgabe erkennbar |
|---|---|---|---|
| Marsch | 17 | 1–16 | Seite 22 führt außerdem Bratschen, Tuba, Bass-Posaune (die Datei hat eine Stimme „Posaunen“, Zuordnung nicht geprüft). Der Abgleich nennt keine Bratschentakte, vermutlich schweigen sie, nicht geprüft |
| Walzer | 11 | 34–60 | Die Systemköpfe S. 87–88 nennen für T34–60 nur Hörner, Klarinetten, Violinen, Bratschen, Celli, Kontrabässe; Harfe, Pauke, Triangel stehen nur auf S. 85–87 vor T34. Datei stimmt damit überein |
| Zuckerfee | 8 | 1–16 | S. 46 führt Flöten, Oboen, Englischhorn, Klarinetten, Fagotte, Hörner; auf S. 47 (etwa T8–15) sind sie als Ganztaktpausen zu sehen. T1–7 nicht angesehen |
| Ouvertüre | 12 | 1–32 | S. 1 führt außerdem Piccolo, Fagotte, Hörner, Triangel (Piccolo und Triangel haben ab dem System bei T25 eine eigene Zeile, S. 3), keine Celli und Kontrabässe; ob diese Stimmen in T1–32 Töne haben, nicht geprüft |
| Trepak | 20 | 1–48 | Zeilen S. 53 stimmen mit den 20 Stimmen überein; laut Kopf „7 Takte Innenstimmen unsicher“ (T9, 16, 20, 24, 28, 32, 48: Rhythmus nicht gefüllt) |
| Chinesisch | 9 | 1–16 | Bild S. 70/71 (T1–15): Piccolo, Flöte 1, Fagotte, Violinen I/II, Bratschen, Celli, Kontrabässe haben Noten, alle anderen Zeilen (Flöte 2, Klarinetten, Bassklarinette, Horn II, Glockenspiel) pausieren, wie in der Datei. T16 nicht angesehen |
| Arabisch | 23 | 1–102 | Zeilen stimmen mit S. 63 überein (Flöten, Oboen, Englischhorn, Klarinetten, Bassklarinette, Fagotte, Tamburin, Streicher); Stimmen sind nach Rolle geteilt (Ostinato, Melodie, Nachschläge). Abgleich: 562 von 588 Gruppen „gleich“, 8 „gleich (Bögen)“, 18 Abweichungen (Fagotte T44/45, T93–102, Violinen) |
| Spanisch | 5 | 1–28 | Keine Orchesterpartitur (Klavierauszug Tanejew), Vergleich nicht möglich; Stimmen sind eine Zuordnung der Klangwerkstatt |
| Schneeflocken | 4 | 1–48 | wie Spanisch; T33–48 „eigene Begleitung“ laut Kopf; Mittelstimmen der Harfe T5–7 nicht sicher |
| Rohrflöten | 8 | 1–18 | S. 76 führt zusätzlich Oboen, Englischhorn, Klarinetten, Bassklarinette, Hörner, Trompete, Tuba, Pauke, Becken; ob sie in T1–18 spielen, nicht geprüft |

Weiteres: Die Ausschnitte sind nach dem Stand der Klangwerkstatt vom 21.12.2026 „Ausschnitte; ob je Ausschnitt alle Orchesterstimmen stehen, ist nicht geprüft“ (`docs/arbeit/klang.md`). Der Auftrag, alle Stücke vollständig (ganze Länge, alle Stimmen) abzuschreiben, ist dort als nächster Schritt vermerkt.

## 5. Klänge im Spiel (Umfang geprüft in `audio/spiel/index.json`)

| Klang | Umfang | im Notenspiel als Instrument |
|---|---|---|
| Kontrabass gezupft | e1–c4 (33 Töne) | nur im Tonindex und im Pegel (`rein.js`); kein Eintrag in `INSTRUMENTE` |
| Kontrabass gestrichen | e1–c4 | ja, `kontrabass` (Lage −2 gegen den Katalog) |
| Klavier | c3–c6 | ja |
| Harfe | g3–c7 | ja |
| Flöte | g4–c7 | ja |
| Glockenspiel, Celesta | c5–c7 | ja |
| Tamburin (schlag, schuettler), Triangel (offen, gedaempft) | Schläge | ja; Kleine Trommel und Drehorgel nutzen Tamburinschläge, Becken den Triangelton als Ersatz |

Es fehlen: Fagott, Cello, Bratsche, Violine, Pauke, ein Becken- und ein Trommelklang. Für die Figuren der Liste genügen Kontrabass gezupft (Chinesisch, Zuckerfee, Walzer-Kb, Spanisch, Rohrflöten), Kontrabass gestrichen (Trepak, Arabisch-Celli) und das Klavier (Walzer-Bratschen, Arabisch-Bratschen).

### Schlagwerk heute im Spiel (damit nichts doppelt vorgeschlagen wird)

Quelle: `rein.js` (Zählzeiten-Zweig der Notenerzeugung) und `zeiten.json`.

| Instrument | spielt | Taktarten |
|---|---|---|
| Triangel, Becken, Kleine Trommel, Drehorgel | nur die betonten Zählzeiten | 4/4: Zählzeit 1 und 3; 2/4, 3/4, 3/8: nur 1 |
| Tamburin | schlagen auf den betonten, rasseln auf den übrigen Zählzeiten | 4/4: schlagen 1, 3; rasseln 2, 4. 2/4: schlagen 1, rasseln 2. 3/4 und 3/8: schlagen 1, rasseln 2, 3 |

Nur diese Muster, aus der Taktart abgeleitet, nicht aus der Partitur. Echte Schlagwerkstimmen in den gespielten Takten: Marsch Becken (T8, T16), Arabisch Tamburin (T20–21, Wirbel), Spanisch Tamburin und Kastagnetten (eigene Zutat), Trepak Pauke und Tamburin (erst ab T17).

## 6. Vorschlag für die Werkstatt und offene Fragen

**Zuerst erproben (drei Stücke, drei Taktarten):**

1. **Chinesischer Tanz (4/4)**: Kontrabass (ein Ton, 1 und 3), danach Fagott 1 mit zwei Knöpfen. Gründe: Figur in allen 14 Takten gleich, langsamste Figur im Verhältnis zum Gewinn, Kontrabass gezupft vorhanden, Spuren schon in `zeiten.json`.
2. **Tanz der Zuckerfee (2/4)**: Kontrabässe mit den drei Ausnahmetakten T8, T12, T16. Gründe: zwei Anschläge je Takt, Ton e gleich, die Ausnahmetakte machen es zu einer Aufgabe zum Aufpassen.
3. **Blumenwalzer (3/4)**: Bratschen auf 2 und 3 (Klavierklang), ergänzend Kb auf 1. Gründe: die bekannteste Begleitfigur der Musikgeschichte, 15 von 16 Takten gleich, Nachschlag-Pause auf 1.

Als vierte Probe für Geübte der Arabische Tanz (ausgedünnt nach Regel B). Marsch, Ouvertüre und Trepak sollten nicht erprobt werden. Nach Regel 14 in `AGENTS.md` gehört die Mechanik zuerst in `werkstatt/<name>/`.

**Offene Fragen an den Auftraggeber (je mit Empfehlung):**

1. *Was soll an der Begleitung neu sein, wenn der Rhythmus oft schon vom Schlagwerk gespielt wird?* (A) Töne und Klang des echten Instruments (Stufe 2 und 3), Rhythmus nur als Einstieg [Empfehlung]. (B) Nur Rhythmus mit einem Knopf, ohne Töne. (C) Die Begleitfigur ersetzt in den drei Stücken die allgemeinen Schlagwerk-Muster.
2. *Darf ausgedünnt werden?* (A) Nein, nur wie notiert; zu schnelle Figuren (Arabisch) nur im Tempo „Schnecke“. (B) Ja bei Akkorden (Regel A) und beim Arabischen Ostinato (Regel B), jeweils im Notenbild vermerkt [Empfehlung]. (C) Ja ohne Vermerk (verstößt gegen „Geschriebenes = Gespieltes“, nicht empfohlen).
3. *Was erklingt dazu?* (A) Die vorhandene Orchesteraufnahme; die gespielte Stimme klingt darin mit [Empfehlung für die Werkstatt, kein neues Audio]. (B) Eine neu gerenderte Aufnahme ohne die gespielte Stimme (Kind ist „der Kontrabass“; Klangwerkstatt, pro Stück eine Datei). (C) Klavierfassung (hat die Stimmen schon, aber `stumm` in den Spuren).
4. *Wo im Spiel?* (A) Als erste, leichtere Stufe vor der Melodie im selben Notenspiel [Empfehlung, weil schon die vereinfachte Melodie als Einstieg zu schwer war]. (B) Als zweiter Weg nach Regel 15, der etwas Eigenes bringt (z. B. „Kontrabass gezupft“). (C) Nur in der Werkstatt, ohne Einbau.

## 7. Was ich nicht prüfen konnte

- **Keine Hörprobe, kein Kindertest:** Die Einstufung der Schwierigkeit beruht auf Zahlen, nicht auf Spielversuchen. Klänge habe ich nur über Umfang und Dateiliste in `audio/spiel/index.json` geprüft, nicht angehört.
- **Notation der Kontrabässe:** ob die Rosen-Ausgabe die Kb in klingender Höhe oder (wie üblich) eine Oktave höher notiert, habe ich nicht geprüft; im Walzer T45–49 stehen die Kb-Töne in der Oktave der Celli (siehe 3.2).
- **Rosen-Ausgabe nur stellenweise angesehen** (Seiten 22–25, 46–48, 53–58, 85–88 als Beschriftungen; Bilder nur S. 47, 54, 70, 71). Die Erstausgabe von Jurgenson (IMSLP03433) habe ich nicht herangezogen.
- **Spanisch und Schneeflocken:** Die Zuordnung der Stimmen zu Orchesterinstrumenten (Celli, Harfe) ist eine Annahme der Klangwerkstatt; ob die Orchesterpartitur dort wirklich Celli pizz. und Harfe so setzt, ist nicht belegt (der Klavierauszug nennt keine Instrumente).
- **Eignung im Spielcode:** Ob das Notenspiel (`ansicht/notenspiel/`) Begleitstimmen ohne Umbau aufnehmen kann (Notenlisten je Stimme, Zeiten, Stufen), habe ich nicht untersucht; es gibt dafür bisher nur die ungenutzten `spuren` im Chinesischen Tanz.
- **Chinesisch T16, Zuckerfee T1–7, Ouvertüre, Rohrflöten:** keine Bildprüfung der Seiten; Ergebnis gilt nur nach der Datei.
- **Marsch-Stimme „Posaunen“** und **Walzer-Kb-Oktave:** siehe oben.
