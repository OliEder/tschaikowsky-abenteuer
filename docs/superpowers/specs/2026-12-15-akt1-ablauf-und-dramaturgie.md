# Akt 1: Ablauf und Dramaturgie (Entwurf zur Freigabe)

Anlass: Der Auftraggeber hat den ersten Abschnitt gespielt (15.12.2026) und bemängelt, dass Texte Wissen voraussetzen, das das Kind noch nicht haben kann (Pip erklärt vor der Vorstellung, der Buchhändler fragt nach Tschaikowski, bevor man von ihm weiß, es fehlt eine Einleitung). Dieser Entwurf legt fest, **was das Kind wann erfährt**, damit die Texte in beliebiger Reihenfolge der Orte stimmig bleiben. Er enthält die Gliederung, keine fertigen Sätze (die schreibt K16 als Entwurfstexte, wie bisher ohne Aufnahme).

## Grundsatz
1. **Jede Zeile darf nur voraussetzen, was das Kind an dieser Stelle wissen kann.** Das Wissen steht als Flagge (siehe Tabelle). Wo die Reihenfolge der Orte frei ist, hat der Text Varianten: `wenn`/`nicht` an Reaktionen, Gesprächsstart und Antworten (Mittel gibt es, siehe `welt.js`).
2. **Die Anfangsszene legt den Rahmen**, damit spätere Texte ihn nicht erklären müssen: Ort, Zeit, Ballett, Komponist, das Problem, Pip, Karte, Notizbuch.
3. **Menschen stehen als Figuren in der Szene** und werden angetippt, um zu sprechen. Gegenstände zeigen keine Ringe und keine Beschriftung (A13).
4. **Das Notizbuch erscheint erst, wenn Pip es einführt.**

## Die Anfangsszene (neu, ersetzt das Intro; Wunsch des Auftraggebers am 15.12.2026)
Das Spiel beginnt im **Foyer des Theaters** (`START` = Foyer), nach der Spielerwahl. Tschaikowski steht als Figur im Foyer, in Eile, mit Papieren. Die Szene läuft als kurzes, geführtes Gespräch ohne Auswahl, dann mit Auswahl (Gespräche mit Auswahl, siehe Entwurf):
1. **Vorstellung.** Erzählerin, zwei Sätze: Sankt Petersburg, kurz vor Weihnachten, das Mariinski-Theater. Das Kind tanzt in der Kindergruppe, heute ist Probe für das neue Ballett „Der Nussknacker“. Tschaikowski kommt auf das Kind zu (Name nennt er selbst: „Ich bin Peter Tschaikowski, der Komponist“).
2. **Die Bitte (geändert am 15.12.2026 nach Wunsch des Auftraggebers).** Er hat alle Hände voll zu tun, die Aufführung steht bevor, und die Notenblätter sind verschwunden (der Mäusekönig war es, sagt er halb im Scherz, mit einem Märchenton, den Kinder verstehen). **Er war zuletzt auf dem Weihnachtsmarkt, dort soll das Kind anfangen zu suchen.** Er gibt ihm **die Karte der Stadt**, „damit du dich in Sankt Petersburg nicht verirrst“ (Gegenstand „Karte“, erscheint in der Leiste; ohne sie öffnet sich keine Stadtkarte). Er sagt nicht mehr, als dass es dort losgeht. Und er verlangt: **„Komm zu mir, sobald du etwas Neues gefunden hast. Dann sehen wir es uns zusammen an.“** (Anlaufstelle, siehe unten.)
3. **Pip.** Beim Hinausgehen stolpert das Kind über Pip (kurzer, humorvoller Moment). Pip stellt sich vor und bietet seine Hilfe an: Es ist für ihn „total wichtig“, dass das Stück ein Erfolg wird, denn nach den Aufführungen bleiben im Theater leckere Reste von den Ballettgästen übrig, und davon ernährt er seine Familie. Er führt das Notizbuch ein („Schreib dir alles auf, dann vergisst du nichts“, der Knopf erscheint). Dann steht das Kind im Foyer, Tschaikowski ist fort (zurück zur Probe).
Danach ist das Foyer ein normaler Verteiler (Büro, Garderobe, Türen, Tür nach draußen). Mit der Karte kann das Kind vom Außenraum aus in die Stadt (Markt, Buchladen).
Die Jahreszahl steht in der Anfangsszene nicht (kein Verraten des Schlosscodes): „kurz vor Weihnachten“.

## Wissensflaggen (Vorwissen des Kindes)
| Flagge | gesetzt durch | Bedeutung |
|---|---|---|
| `kennt_tsch` | Anfangsszene | Tschaikowski ist der Komponist und bittet um Hilfe |
| `hat_karte` | Anfangsszene (Gabe) | die Stadtkarte öffnet sich, Ausgänge `ziel:'karte'` gehen auf |
| `pip_da` | Anfangsszene (Pip) | Pip hat sich vorgestellt und hilft |
| `nb_da` | Anfangsszene (Pip) | der Notizbuch-Knopf erscheint |
| `blatt_geklaut` | Anfangsszene | die Notenblätter sind weg, das Kind soll sie suchen |
| `kennt_ballett` | Anfangsszene | der Nussknacker ist ein Ballett |

Alles Vorwissen entsteht in der Anfangsszene, in beliebiger Reihenfolge der Orte danach gilt es. Die späteren Gespräche mit Tschaikowski (Arbeitszimmer) setzen die Bekanntschaft voraus („Schön, dass du vorbeischaust, hast du schon Spuren?“) und erzählen Tiefe (Lebenslauf, Auftrag, Melodien), nicht die Vorstellung.

## Anlaufstelle Tschaikowski und das Zehn-Uhr-Tor (neu, 15.12.2026)
Zwei Regeln verhindern, dass das Kind am Anfang fast alles im Theater löst und später mit einem Stapel Blätter vor Tschaikowski steht, der dann ein Lied nach dem anderen hören und raten lässt:
1. **Zehn-Uhr-Tor.** Das Kind beginnt auf dem Markt. Die Tür vom Foyer zum Büro ist beim Start verschlossen („Das Büro ist noch zu, die Verwaltung öffnet erst um zehn Uhr“, Pip oder die Erzählerin). Sie öffnet sich durch ein Ereignis auf dem Markt: Sobald das Kind das **halbe Notenblatt am Marktstand** gefunden hat, schlägt die Turmuhr zehn (Erzählerin am Marktstand: „Irgendwo schlägt die Turmuhr zehn.“, Flagge `zehn_uhr`). Danach stehen Büro und Arbeitszimmer offen. Der Weg Markt und Buchladen bleibt frei in beliebiger Reihenfolge. Die Flagge ist nur für die Bürotür (und Pips Hinweise) wirksam.
2. **Anlaufstelle.** Neues zeigt das Kind Tschaikowski: Ein Rätsel am Klavier ist erst offen, wenn Tschaikowski das Neue im Gespräch gesehen hat (Antwort „Ich habe etwas gefunden“ im Arbeitszimmer, erscheint erst, wenn es etwas Neues gibt: zum Beispiel das zusammengesetzte Notenblatt; er bewertet es, sagt, was noch fehlt, und schaltet **ein** Rätsel frei: Flagge je Notenblatt, zum Beispiel `tsch_blatt1`). Das Klavier braucht diese Flagge. So gibt es je Blatt ein Rätsel nach dem Besuch bei ihm, nicht alle auf einmal. Dasselbe Muster gilt für die späteren Akte (je Blatt ein Besuch, ein Rätsel). Pips Hilfe verweist darauf („Zeig es mal Tschaikowski.“).

## Karte öffnen (geändert am 15.12.2026 nach dem Spieltest des Auftraggebers)
Der Punkt für die Karte vor dem Theater war schwer zu finden, und der Auftraggeber hat intuitiv auf die Karte in der Leiste getippt. Darum:
1. **Ein Tipp auf den Stadtplan in der Leiste öffnet die Karte, aber nur draußen** (Entscheidung des Auftraggebers): in jedem Raum, der einen Ausgang zur Stadt hat (`ziel:'karte'`: Markt, vor dem Theater, vor dem Buchladen, später die anderen Außenansichten), sobald das Kind den Plan hat (`hat_karte`) und gerade kein Gespräch, keine geführte Szene und kein Rätsel läuft. In einem Innenraum öffnet sich die Karte nicht; es kommt eine kurze, freundliche Antwort (Vorrat `KARTE_DRINNEN`, zum Beispiel „Den Stadtplan brauchst du draußen. Geh erst vor die Tür.“), die den Weg nach draußen andeutet. Die Spielregeln ändern sich dadurch nicht: Der Tipp auf den Plan tut dasselbe wie der Ausgang zur Stadt in diesem Raum.
2. **Die Ausgänge zur Stadt haben eine große Tippfläche:** Ein Ort kann eine Fläche haben (`flaeche:[[x1,y1,x2,y2],…]`, Rechtecke in Szeneneinheiten 160×100). Bei den Ausgängen `ziel:'karte'` deckt sie die Straße bzw. den Weg im Bild ab. Andere Orte, die in dieser Fläche liegen, gehen vor.
Technik: K19 (kern: Feld `flaeche` mit Prüfung und Flächen der drei Ausgänge, Vorrat `KARTE_DRINNEN`), A16 (ansicht: Tippfläche zeichnen, Stadtplan in der Leiste als Knopf „Stadtplan öffnen“, drinnen die Antwort).

## Das Blatt bei Tschaikowski: vorspielen, wiedererkennen, benennen (Vorschlag nach dem Spieltest vom 15.12.2026, ersetzt das Klavier-Rätsel „Welches Stück passt?“)
Befund des Auftraggebers: Mit dem fertigen Blatt kam er im Arbeitszimmer nicht weiter. Er konnte es Tschaikowski nur zeigen, das Notenpult nahm es nicht an, und das Klavier blieb zu, bis alle drei Melodien der Stadt gehört waren („Noch ist die Zeit nicht reif“ sagt nicht, was fehlt). Den richtigen Ort suchen zu müssen, nur um das Stück zu hören, ist frustrierend. Neuer Ablauf (verbindet seine beiden Ideen: summen und vorspielen lassen, den Namen unterwegs erfahren und nennen):
1. **Das Blatt gehört aufs Notenpult, sofort.** Im Gespräch („Ich habe etwas gefunden!“) sagt Tschaikowski: „Leg es auf das Notenpult, dann spiele ich es dir vor.“ Ein Tipp auf das Notenpult mit dem ganzen Blatt in der Tasche führt in dasselbe Gespräch, auch ohne ihn vorher anzusprechen (beide Wege sind richtig). Das Klavier ist kein eigener Ort mit Sperre mehr; ein Tipp darauf verweist freundlich auf das Pult.
2. **Summen, dann Vorspielen.** Das Kind versucht, die Noten zu summen (Summen-Fassung, wenige Takte), Tschaikowski setzt sich ans Klavier und spielt das Stück vom Blatt (Klavier-Fassung, etwa 15 bis 20 Sekunden), das Notenbild ist dabei zu sehen. Das geht immer, ohne Vorbedingung in der Stadt: Das Blatt erwacht zum Klingen, das ist die Belohnung für den Fund. „Noch einmal vorspielen“ ist beliebig oft möglich.
3. **Benennen.** Tschaikowski fragt: „Hast du diese Melodie in der Stadt schon gehört? Weißt du, wie das Stück heißt?“ Zur Wahl stehen die Namen der Stücke, die das Kind unterwegs **gehört und beim Namen erfahren** hat, dazu „Bitte noch einmal vorspielen“ und „Ich weiß es noch nicht“. Den Namen erfährt das Kind am Hören-Ort selbst (der Drehorgelspieler nennt den Marsch, an der Spieluhr im Büro steht „Blumenwalzer“, der Buchhändler nennt den Tanz der Zuckerfee), nicht mehr erst von Tschaikowski.
   - Richtig: Lob mit dem Lernkern des Stücks (beim Walzer: „eins, zwei, drei“), das Blatt bleibt auf dem Pult (Blatt 1 von acht), Eintrag im Notizbuch.
   - Falsch: Kein Tadel. Tschaikowski spielt das genannte Stück zum Vergleich („Der Marsch geht so … Hörst du den Unterschied? Zähl mit!“) und fragt erneut.
   - „Ich weiß es noch nicht“: „Dann hör dich um. Irgendwo in der Stadt spielt jemand genau diese Melodie.“ Das Blatt bleibt auf dem Pult, das Kind kann jederzeit wiederkommen und antworten.
4. **Nötig ist nur der eine richtige Ort** (für Blatt 1 die Spieluhr im Büro nebenan), nicht alle drei. Die anderen Hören-Orte bereichern die Auswahl und das Notizbuch. Pips Hilfe steigert wie bisher: erst allgemein („In der Stadt spielt überall Musik“), zuletzt in der Welt verankert („Im Büro nebenan klimpert etwas“).
5. **Notizbuch:** Gehörte Melodien stehen dort mit Name, Notenbild und Klang; das Nachhören ist auch während der offenen Frage erlaubt (Vergleichen nach Gehör ist das Lernziel).
6. **Muster für alle Blätter:** Fund zeigen, aufs Pult, summen und vorspielen, benennen. Je Blatt ein Besuch.
Technik: K20 (kern: Gespräch, Pult, Namen an den Hören-Orten, Vergleichsspiel, Suchlauf, alte Stände), A17 (ansicht: Ablauf am Pult mit Summen, Vorspielen, Notenbild und Namenswahl), Klang: Klavier- und Summen-Fassungen aus der Klangwerkstatt (bis zur Hörfreigabe die vorhandenen Aufnahmen).

## Ablauf je Raum
**Markt.** Erreichbar über die Karte. Pip ist dabei (seit der Anfangsszene) und kommentiert sparsam. Der große Nussknacker am Stand (Hebel) ist ein Spaß ohne Fortschritt (neue Texte, kein „Hallo, ich bin Pip“ mehr). Der Marktstand gibt das halbe Notenblatt. Die Drehorgel ist eine Figur (Drehorgelspieler): Antippen, er spielt und sagt, das sei die Weise aus dem neuen Ballett, die man jetzt überall hört.
**Theater außen.** Plakat (`kennt_ballett`: Plakate mit Tänzerinnen, „Der Nussknacker“ nennt die Erzählerin), Tür zum Foyer.
**Foyer.** Verteiler. Garderobe, Hausplan, Türen. Keine Handlung hängt hier.
**Büro.** Kalender, Gemälde, Schublade, Spieluhr, Papierkorb. Ablauf wie bisher (Schloss, Schlüssel, zweite Blatthälfte).
**Arbeitszimmer.** Tschaikowski steht als Figur beim Schreibtisch. Er begrüßt das Kind als Tänzerin oder Tänzer der Kindergruppe, spricht über sein Missgeschick (Blätter fort), und je nach Vorwissen: war das Kind schon im Buchladen, kennt es Hoffmann (Variante); hat es Melodien gehört, kann es sie nennen. Das Gespräch löst das Klavier-Rätsel aus.
**Buchladen außen und innen.** Der Buchhändler kennt das neue Ballett, weil die Stadt davon redet. Er sagt es von sich aus („Das Ballett im Theater erzählt genau diese Geschichte“). Die Frage „Was hat das mit Tschaikowski zu tun?“ entfällt: Der Name ist aus der Anfangsszene bekannt, das Kind fragt „Und die Musik dazu?“, und der Buchhändler antwortet, dass Tschaikowski sie schrieb und dass er im Theater arbeitet.

## Pip als Schelm (unverändert)
Selten, harmlos, mit Geständnis. Pips Hinweise bleiben subtil, sein Auftritt ist ab `pip_da`.

## Humorvolle Antworten auf leere Klicks (neu)
Klick auf eine Stelle ohne Ort: eine kurze, freundliche Antwort der Erzählerin oder Pips (ab `pip_da`) aus einem Vorrat je Raum und einem allgemeinen Vorrat, nie zweimal hintereinander dieselbe („Hier gibt es nichts. Nicht mal Mäuse.“). Sie verraten nichts.

## Technik (Umsetzung)
- `kern` (K16): `START` ist das Foyer; die Anfangsszene als geführtes Gespräch mit Tschaikowski (Figur im Foyer, nur bis `pip_da`) und Pip, mit Gabe der Karte (`hat_karte`, Gegenstand `karte`); Flaggen (`kennt_tsch`, `hat_karte`, `pip_da`, `nb_da`, `blatt_geklaut`, `kennt_ballett`) und die Texte aller Orte und Gespräche mit Varianten; Leerklick-Vorrat (`LEER`); Figuren als `gespraech`-Orte mit `figur:'<bild>'` (Bild `img/fig/<id>.webp`).
- `ansicht` (A13): Anfangsszene (Gespräch im Foyer, Stolpern über Pip); Figuren im Raum (Sprite, antippbar); Notizbuch-Knopf erst bei `nb_da`, Kartenzugang erst bei `hat_karte`; Held und Pip größer mit Tiefenskalierung; Ringe und Beschriftungen weg, Schalter „Tippstellen zeigen“; Leerklick-Antworten.
