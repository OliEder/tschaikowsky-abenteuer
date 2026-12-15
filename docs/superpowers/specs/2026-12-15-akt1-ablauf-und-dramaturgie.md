# Akt 1: Ablauf und Dramaturgie (Entwurf zur Freigabe)

Anlass: Der Auftraggeber hat den ersten Abschnitt gespielt (15.12.2026) und bemängelt, dass Texte Wissen voraussetzen, das das Kind noch nicht haben kann (Pip erklärt vor der Vorstellung, der Buchhändler fragt nach Tschaikowski, bevor man von ihm weiß, es fehlt eine Einleitung). Dieser Entwurf legt fest, **was das Kind wann erfährt**, damit die Texte in beliebiger Reihenfolge der Orte stimmig bleiben. Er enthält die Gliederung, keine fertigen Sätze (die schreibt K16 als Entwurfstexte, wie bisher ohne Aufnahme).

## Grundsatz
1. **Jede Zeile darf nur voraussetzen, was das Kind an dieser Stelle wissen kann.** Das Wissen steht als Flagge (siehe Tabelle). Wo die Reihenfolge der Orte frei ist, hat der Text Varianten: `wenn`/`nicht` an Reaktionen, Gesprächsstart und Antworten (Mittel gibt es, siehe `welt.js`).
2. **Das Intro legt den Rahmen**, damit spätere Texte ihn nicht erklären müssen: Ort, Zeit, Ballett, Komponist, das Problem.
3. **Menschen stehen als Figuren in der Szene** und werden angetippt, um zu sprechen. Gegenstände zeigen keine Ringe und keine Beschriftung (A13).
4. **Das Notizbuch erscheint erst, wenn Pip es einführt.**

## Das Intro (neu, einmal, nach der Spielerwahl)
Standbild des Theaters im Schnee (`aussen-theater.jpg`), Erzählerin, drei bis vier kurze Sätze, ohne Sprecherwechsel:
- Sankt Petersburg, kurz vor Weihnachten. Im Mariinski-Theater übt man ein neues Ballett: „Der Nussknacker“, die Musik schrieb Peter Tschaikowski.
- Du tanzt in der Kindergruppe mit. Doch heute Nacht sind die Notenblätter verschwunden, ohne sie kann die Probe nicht weitergehen.
- Du gehst auf den Weihnachtsmarkt, um den Kopf freizubekommen (Überblendung zum Markt).
Die Jahreszahl steht nur im Kalender des Büros, nicht im Intro (sonst wäre der Schlosscode verraten).

## Wissensflaggen (Vorwissen des Kindes)
| Flagge | gesetzt durch | Bedeutung |
|---|---|---|
| `intro_gesehen` | Intro | Ort, Ballett, Komponist, Problem sind bekannt |
| `pip_da` | Nussknacker-Hebel am Markt | Pip hat sich vorgestellt |
| `blatt_geklaut` | Pips Erklärung | Mäusekönig hat Blätter gestohlen, das Kind soll helfen |
| `nb_da` | Pip führt das Notizbuch ein | der Notizbuch-Knopf erscheint |
| `kennt_ballett` | Plakat am Theater, Buchhändler oder Tschaikowski | der Nussknacker ist ein Ballett |
| `kennt_tsch` | Gespräch mit Tschaikowski | Tschaikowski als Mensch kennengelernt |

Der Name „Tschaikowski“ fällt im Intro; kennenlernen als Mensch kann man ihn erst im Arbeitszimmer.

## Ablauf je Raum
**Markt.** Das Kind steht allein, ohne Pip. Alle Gegenstände antworten nur kurz (Erzählerin, Humor bei Nichtigkeiten). Der große Nussknacker am Stand (Hebel) ist die einzige auffällige Einladung. Beim ersten Hebeldruck springt Pip heraus: (1) Vorstellung mit Namen, (2) was passiert ist, (3) die Bitte um Hilfe, (4) Hinweis auf das Notizbuch (der Knopf erscheint). Vorher spricht Pip nie. Der Marktstand gibt das halbe Notenblatt auch vor Pips Auftritt (Erzählerin allein), Pips Kommentar dazu kommt nachträglich, wenn `pip_da` gilt. Die Drehorgel ist eine Figur (Drehorgelspieler): Antippen, er spielt und sagt, das sei die Weise aus dem neuen Ballett, die man jetzt überall hört.
**Theater außen.** Plakat (`kennt_ballett`: Plakate mit Tänzerinnen, „Der Nussknacker“ nennt die Erzählerin), Tür zum Foyer.
**Foyer.** Verteiler. Garderobe, Hausplan, Türen. Keine Handlung hängt hier.
**Büro.** Kalender, Gemälde, Schublade, Spieluhr, Papierkorb. Ablauf wie bisher (Schloss, Schlüssel, zweite Blatthälfte).
**Arbeitszimmer.** Tschaikowski steht als Figur beim Schreibtisch. Er begrüßt das Kind als Tänzerin oder Tänzer der Kindergruppe, spricht über sein Missgeschick (Blätter fort), und je nach Vorwissen: war das Kind schon im Buchladen, kennt es Hoffmann (Variante); hat es Melodien gehört, kann es sie nennen. Das Gespräch löst das Klavier-Rätsel aus.
**Buchladen außen und innen.** Der Buchhändler kennt das neue Ballett, weil die Stadt davon redet. Er sagt es von sich aus („Das Ballett im Theater erzählt genau diese Geschichte“). Die Frage „Was hat das mit Tschaikowski zu tun?“ entfällt: Der Name ist aus dem Intro bekannt, das Kind fragt „Und die Musik dazu?“, und der Buchhändler antwortet, dass Tschaikowski sie schrieb und dass er im Theater arbeitet.

## Pip als Schelm (unverändert)
Selten, harmlos, mit Geständnis. Pips Hinweise bleiben subtil, sein Auftritt ist ab `pip_da`.

## Humorvolle Antworten auf leere Klicks (neu)
Klick auf eine Stelle ohne Ort: eine kurze, freundliche Antwort der Erzählerin oder Pips (ab `pip_da`) aus einem Vorrat je Raum und einem allgemeinen Vorrat, nie zweimal hintereinander dieselbe („Hier gibt es nichts. Nicht mal Mäuse.“). Sie verraten nichts.

## Technik (Umsetzung)
- `kern` (K16): Intro als `INTRO` in `raeume.js` (Zeilen, Bild, Folgeraum) mit Prüfung und `zeilenVon`; Flaggen (`pip_da`, `nb_da`, `kennt_ballett`, …) und die Texte aller Orte und Gespräche mit Varianten; Leerklick-Vorrat (`LEER`); Figuren als `gespraech`-Orte mit `figur:'<bild>'` (Bild `img/fig/<id>.webp`).
- `ansicht` (A13): Intro zeigen; Figuren im Raum (Sprite, antippbar); Notizbuch-Knopf erst bei `nb_da`; Held und Pip größer mit Tiefenskalierung; Ringe und Beschriftungen weg, Schalter „Tippstellen zeigen“; Leerklick-Antworten.
