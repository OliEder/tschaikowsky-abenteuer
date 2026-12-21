/* Inhalt des Abspanns am Spielende (Akt 4). Nur Daten: Text, kein HTML. Die Ansicht (ansicht.js, abspannZeilen) baut daraus die laufenden Endtitel.
   titel: der Name des Spiels, hier an einer einzigen Stelle (Arbeitstitel, der endgültige Name kommt vom Auftraggeber).
   abschnitte: je ein Abschnitt mit Überschrift (Kapitälchen) und Zeilen; ein Abschnitt ohne Zeilen wird nicht gezeigt (so bleiben die Felder des Auftraggebers
   leer, bis er sie füllt). Die Lizenzangaben der Aufnahmen entsprechen CREDITS in data.js (tests/abspann.test.js prüft, dass keine fehlt). */
const ABSPANN={
 titel:'Tschaikowski und der Nussknacker',
 untertitel:'Ein Musik-Abenteuer für die 4. Klasse',
 jahr:2026,
 schluss:'Danke fürs Spielen!',
 abschnitte:[
  {ueberschrift:'Idee, Leitung und Texte',zeilen:[]}, // vom Auftraggeber zu füllen
  {ueberschrift:'Musik',zeilen:[
   'Pjotr Iljitsch Tschaikowski: Der Nussknacker (1892)',
   'Selbst aus den Noten gesetzt und gerendert',
   'Eigene Abschrift nach der Erstausgabe',
   'Nussknacker-Ausschnitte der ersten Reise: National Symphony Orchestra of London, Stanford Robinson (Decca), gemeinfreie Aufnahme von Wikimedia Commons']},
  {ueberschrift:'Frei lizenzierte Aufnahmen',zeilen:[
   'Cello: Bach, Cellosuite Nr. 1, gemeinfrei',
   'Querflöte: Scott Goff, Bach Partita, CC BY-SA 2.0',
   'Oboe: Albinoni, Oboenkonzert (Musopen), CC0',
   'Klarinette: Mozart, Klarinettenkonzert, CC BY 2.5',
   'Fagott: Mozart, Fagottkonzert, gemeinfrei',
   'Trompete: Real Filharmonía de Galicia, Haydn, CC BY 3.0',
   'Horn: Siegfrieds Hornruf, gemeinfrei',
   'Pauke: DrTrumpet, Paukenwirbel, CC BY-SA 4.0',
   'Triangel: Freddythehat, Latin Triangle, gemeinfrei',
   'Tamburin: Freddythehat, Tambourine, gemeinfrei',
   'Becken: aradlaw, Cymbal sounds, gemeinfrei',
   'Celesta: Läufe aus dem Tanz der Zuckerfee, gemeinfrei']},
  {ueberschrift:'Einzeltöne und Noten',zeilen:[
   'Musik im neuen Abenteuer (Samples): VSCO 2 Community Edition, Versilian Studios, CC0',
   'Musik im neuen Abenteuer (Bassklarinette): Sonatina Symphonic Orchestra, Mattias Westlund (bearbeitet), CC Sampling Plus 1.0',
   'Musik im neuen Abenteuer (Celesta): stamperadam, freesound.org, CC0',
   'Summen: VocalSet, Wilkins, Seetharaman, Wahl, Pardo 2018 (Einzeltöne ausgeschnitten und bearbeitet), CC BY 4.0',
   'Noten (Abgleich der eigenen Abschrift): Nussknacker-Suite, Notensatz von Daniel Rosen bei IMSLP, CC BY-NC-SA 4.0',
   'Notenschrift im Notenbild (Bravura, Umrisse eingebettet): Steinberg Media Technologies GmbH, Bravura 1.482 (SMuFL), SIL Open Font License 1.1',
   'Geräusche (Wind, Gemurmel, Glocke, Schlittenglöckchen, Kutsche): erzeugt mit ElevenLabs (Text-zu-Geräusch), 20.12.2026, KI-erzeugt, kommerzielle Nutzung im Tarif Starter',
   'Stimmen der Figuren: erzeugt mit Artlist (Eleven v3) und ElevenLabs (eleven_v4), Dezember 2026, KI-erzeugt, kommerzielle Nutzung im jeweiligen Tarif',
   'Vorläufige Stimmen im dritten und vierten Teil: erzeugt mit Qwen3-TTS auf dem eigenen Rechner, Dezember 2026, KI-erzeugt, Modell unter Apache-2.0']},
  {ueberschrift:'Nach der Erzählung',zeilen:[
   'E. T. A. Hoffmann: „Nussknacker und Mausekönig“ (1816)']},
  {ueberschrift:'Bilder',zeilen:[
   'Mit KI erzeugt (Artlist, Modell „Nano Banana 2“; Bewegung der Figuren: SpriteCook)',
   'Von Hand ausgewählt und bearbeitet']},
  {ueberschrift:'Stimmen',zeilen:[
   'Gesprochene Texte: mit KI erzeugt']},
  {ueberschrift:'Erste Tester',zeilen:[]}, // vom Auftraggeber zu füllen
  {ueberschrift:'Entwickelt mit',zeilen:[
   'Claude (Anthropic), mit Claude Code',
   'Artlist und SpriteCook für Bilder und Bewegung']},
  {ueberschrift:'Was wahr ist und was wir erfunden haben',zeilen:[
   'Wahr: Der Nussknacker wurde am 18. Dezember 1892 im Mariinski-Theater in Sankt Petersburg zum ersten Mal aufgeführt.',
   'Erfunden: das Kind, die Maus Pip und die Suche nach den Notenblättern.']}
 ]};
if(typeof module!=='undefined')module.exports={ABSPANN};
