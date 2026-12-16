/* Was ist neu: je veröffentlichter Version ein Eintrag, die neueste zuerst. Für Kinder, Eltern und Lehrkräfte geschrieben (kurz, ohne Fachwörter).
   Die Integrationssitzung ergänzt den Eintrag bei jeder Veröffentlichung; tests/check.js verlangt, dass der oberste Eintrag zur Version (?v=) und zum Stand (Datum) in index.html passt.
   neu: was es neu zu spielen oder zu bedienen gibt. besser: was berichtigt oder verbessert ist. bekannt: was noch fehlt oder noch nicht stimmt. */
const NEUIGKEITEN=[
 {version:'0.16.0',datum:'16.12.2026',
  neu:['Jedes Musikstück lässt sich anhalten: Der Startknopf wird zum Stopp-Knopf, und die Taste Esc hält die Musik an.',
   'Pip weiß jetzt immer weiter: Ist in einem Raum nichts mehr zu tun, sagt er dir, wohin es geht, und der Ort leuchtet.',
   'Am Ende von Akt 1 siehst du, wie viele der acht Notenblätter schon gerettet sind.',
   'Auf dem Stadtplan stehen jetzt auch die Läden, die erst später öffnen (mit einem Schloss).',
   'Diese Seite „Was ist neu?“. Nach einem Update zeigt die Startseite einmal, was dazugekommen ist.'],
  besser:['Der Violinschlüssel und die Vorzeichen sitzen jetzt auf jedem Gerät richtig im Notenbild.',
   'Versteckte Nussknacker verraten sich nicht mehr: kein Ring, auch nicht mit dem Auge oder der Tab-Taste.',
   'Fragen, die du schon gestellt hast, verschwinden aus der Auswahl. In der Anfangsszene fragst du Tschaikowski gleich nach dem Mäusekönig.',
   'Pip ist braun, und so sagt es jetzt auch die Erzählerin. Der Buchhändler steht beim zweiten Besuch hinter dem Tresen.',
   'Der Hinweis zu den Tasten am Rechner nennt jetzt alle Tasten (Pfeiltasten oder A und D, Eingabe, E oder W, M für den Stadtplan).',
   'Fünf Orchester-Aufnahmen sind neu erzeugt: Die Herkunft aller Einzeltöne ist jetzt Datei für Datei belegt.',
   'Die Versionen zählen ab jetzt 0.16.0, 0.17.0 und so weiter (bisher: Version 15).'],
  bekannt:['Akt 2 ist gebaut, aber noch gesperrt: Er wird gerade spielbar gemacht.',
   'Die Texte des neuen Abenteuers sind noch nicht eingesprochen.',
   'Gefundene Nussknacker bleiben noch mit einem Haken am Fundort stehen.']},
 {version:'0.15.0',datum:'16.12.2026',
  neu:['Gefundene Instrumente spielen: mit Flöte, Klavier oder Glockenspiel eine Melodie spielen, mit Triangel oder Tamburin im Takt mittippen.',
   'Bei Tschaikowski darfst du selbst ans Klavier, und an der Drehorgel kannst du im Takt drehen.']},
 {version:'0.14.0',datum:'16.12.2026',
  neu:['Das zweite Notenblatt: der Marsch, mit Bildkarten zum Ordnen.',
   'Tasche und Hand: Gegenstände in die Hand nehmen und benutzen; was du abgibst, ist nicht mehr in der Tasche.',
   'Das Notizbuch ist ein Buch zum Blättern; dort gibt es Notenbild und Summen.',
   'Die Noten laufen mit, wenn ein Stück spielt. Pip lässt sich antippen.',
   'Das Ende von Akt 1 ist eine eigene kleine Szene.',
   'Am Rechner lässt sich die Figur mit der Tastatur steuern.']},
 {version:'0.13.0',datum:'15.12.2026',
  neu:['Die Startseite zeigt, welche Version du spielst.'],
  besser:['An der Drehorgel klingt jetzt die Drehorgel.','Die neue Musik ist auch ohne Internet dabei.']},
 {version:'0.12.0',datum:'15.12.2026',
  neu:['Erste Fassung des neuen Abenteuers zum Ausprobieren: Akt 1 mit dem ersten Notenblatt.']}
];
if(typeof module!=='undefined')module.exports={NEUIGKEITEN};
