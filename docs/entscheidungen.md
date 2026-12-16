# Entscheidungen und Arbeitsweise (Logbuch)

Hier steht in Kürze, was der Auftraggeber entschieden hat und wie wir arbeiten, mit Datum und dem Ort, an dem es ausführlich steht. Zweck: am Ende nachlesen können, was sich bewährt hat (die Lehren für künftige Projekte sammelt `01-vibe-coding/agent-project-setup/LESSONS.md`). Neue Einträge oben anfügen; eine überholte Entscheidung wird nicht gelöscht, sondern mit „ersetzt durch“ versehen. Pflege: die Integrationssitzung, im selben Commit wie die Änderung, die die Entscheidung umsetzt.

## Arbeitsweise
| Datum | Regel | Warum | Steht ausführlich in |
|---|---|---|---|
| 16.12.2026 | **Rangfolge:** Zuerst die Akte nach und nach spielbar machen, auf dem Weg rundschleifen. Befunde in drei Stufen: 1 blockiert oder ist sachlich falsch (sofort), 2 stört die Kinder (nächste Version, neben dem Akt), 3 Rundschleifen (gesammelt, in Paketen). | Das Spiel soll vor allem weiterkommen; Schönheit darf den nächsten Akt nicht aufhalten. | `STATUS.md`, „Befunde aus den Spieltests“ |
| 16.12.2026 | **Bilder bleiben stimmig:** Eine Variante eines vorhandenen Bildes mit kleinem Unterschied (derselbe Ort in anderem Zustand, z. B. loses Plakat, leere Plakatwand) wird nicht neu erzeugt, sondern direkt bearbeitet oder als Ebene über das Bild gelegt. Eigenständige neue Dinge (Tasche, Notizbuch, das Plakat selbst, neue Räume und Figuren) dürfen erzeugt werden, mit vorhandener Kunst als Stilvorlage. **Schrift wird nie erzeugt, sondern gesetzt** (echter Text über dem Bild oder Satz mit DesignCraft). | Beim Neu-Erzeugen desselben Orts stimmen Einzelheiten nicht mehr überein, und das Nachbessern kostet mehr als die direkte Bearbeitung; Bildmodelle setzen Schrift unzuverlässig. | `docs/medien.md` (Verfahren je Datei) |
| 16.12.2026 | **Emojis nur als Platzhalter** für fehlende Icons; welche noch zu ersetzen sind, steht in einer Liste. | Eigene Icons im Stil des Spiels; nichts bleibt versehentlich Platzhalter. | `STATUS.md`, „Icons, die noch Emojis sind“ |
| 16.12.2026 | **Semantische Versionierung** `0.x.y`, bis alle vier Akte fertig sind (Neues: mittlere Zahl, Korrektur: letzte). | Testende und Auftraggeber sehen, welchen Stand sie spielen und wie groß der Schritt war. | `STATUS.md` (Karte), `AGENTS.md` Regel 13 |
| 16.12.2026 | **Testserver direkt aus den Arbeitsordnern** (8100 Integration, 8002 ansicht), Anzeige „Entwicklungsstand (Port)“. Die Arbeitsordner bleiben (mehrere Agenten gleichzeitig), kein Wechsel auf einen einzigen Ordner. | Der Auftraggeber will aktuelle Stände testen, ohne auf Kopien oder Pushes zu warten. | `STATUS.md` (Karte) |
| 16.12.2026 | **Dauerfreigabe:** Jede Version, die Neues bietet und deren ganzes Tor grün ist, wird veröffentlicht. Neue Akte zuerst auf dem Testserver, bis der Auftraggeber sie gespielt hat. | Kein Warten auf Einzelfreigaben; neue Aufgabentypen sollen erst an echten Kindern gesehen werden. | `AGENTS.md` Regel 4, `STATUS.md` |
| 16.12.2026 | **Nutzungslimit einteilen:** höchstens zwei bis drei Agenten gleichzeitig, in der Reihenfolge der Prioritäten; Agenten ohne Auftrag stoppen; lange Agenten rechtzeitig an frische übergeben. | Vier Agenten parallel haben ein Fünf-Stunden-Limit in unter zwei Stunden verbraucht. | dieses Logbuch |
| 16.12.2026 | **Drehbuch-Test entkoppelt:** hart nur „bricht nicht ab, keine Zeile fehlt“; die Strenge (`pruefe:drehbuch:streng`) nur vor der Veröffentlichung. | Ein neues Datenfeld in einem Strang hat zweimal einen anderen Strang blockiert. | `STATUS.md` (Karte) |
| 15.12.2026 | **Nur belegte Klangquellen** (VSCO 2 CE, VCSL, stamperadam, Sonatina mit Nennung, VocalSet mit Nennung), Herkunft je Datei. | Öffentliches Repository; ungeklärte Samples mussten nachträglich ersetzt werden. | `docs/medien.md` |
| 14.12.2026 | **Stränge mit eigenem Branch, Arbeitsordner und Dateiliste; Umsetzer plus unabhängige Prüfung auf einem Export; der Entwurf gilt, Änderungen in eigenem Commit.** | Parallel arbeiten ohne Überschreiben; Fehler finden, die die Erbauer nicht sehen. | `AGENTS.md` |

## Inhalt und Gestaltung
| Datum | Entscheidung | Steht ausführlich in |
|---|---|---|
| 16.12.2026 | Instrumente kommen in die **Tasche**, nicht ins Notizbuch (Umsetzung offen, siehe Befunde). | `STATUS.md`, Befund 1 |
| 16.12.2026 | Im **Ballettsaal nur Klavier**; das Orchester probt im Orchestergraben (blau-gold, hinter dem Zuschauerraum). | `docs/superpowers/specs/2026-12-16-akt2-ablauf.md` |
| 16.12.2026 | Kulissenmusik: Schneeflockenwalzer (Wald), Zuckerfee (Schloss), Rohrflöten (Fest), Blumenwalzer (Garten). | wie oben |
| 16.12.2026 | Akt 3 freigegeben (Kaffeehaus mit Teestube, Kolja fällt aus, das zuletzt besuchte Ersatzkind trifft den Takt, Pausen im Notenbild, Harfe vom Instrumentenbauer, Spanischer Tanz am Hafen). | `docs/superpowers/specs/2026-12-16-akt3-ablauf.md` |
| 16.12.2026 | Akt 4: Der **Mäusekönig** hat ein Teil der Celesta gestohlen und gibt es erst her, wenn alle seine Rätsel gelöst sind (ganzes Wissen des Spiels). | `docs/superpowers/specs/2026-12-14-drehbuch-geruest.md` |
| 16.12.2026 | Jedes Stück lässt sich **anhalten** (Stopp-Knopf, Esc). Die jetzigen Klangfassungen bleiben. | `docs/superpowers/specs/2026-12-15-klangwerkstatt-design.md` |
| 16.12.2026 | **Acht Blätter** im ganzen Spiel (die acht Nummern der Suite), nach Blatt 8 die Wendung; je Akt eine Katastrophe; Melodieinstrumente nur von Menschen; Klänge gehören an ihren Ort; Orchester nur bei Proben und im Finale; im Notizbuch nur Summen und eigenes Spiel. | Gerüst und Klangwerkstatt-Entwurf |
