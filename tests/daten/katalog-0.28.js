"use strict";
/* EINGEFROREN: der Katalog der Version 0.28.0-alpha (Commit a103a46) vor der Umstellung auf echte Taktarten und lange Fassungen (K43), unverändert kopiert. Er dient nur den Tests der alten Form (Noten ohne takte, Zeitmarken je Note) im Kern des Notenspiels; das Spiel liest ihn nicht. */
/* Katalog: Melodien (Noten als [Ton, Dauer in Achteln], füllen ganze Takte), Wissen für das Notizbuch, offene Fragen.
   Noten: Tonhöhen an den früheren Schellack-Ausschnitten (audio/nk/<id>.mp3, bleiben für die alte Reise) gemessen (Spektrum, Einsätze) und mit der Partitur verglichen
   (IMSLP, Jurgenson-Partitur und Klavierauszug Tanejew). Das Format kennt keine Pausen, Sechzehntel und Triolen, daher vereinfacht:
   - marsch: aus der Aufnahme und der Partitur belegt (G-Dur, Takt 1–2, Oberstimme; Ausschnitt 2,3–5,6 s). Achtel mit Achtelpause
     als Viertel, die Achteltriole d-d-d als ein Viertel d. Seit K24 vier Takte (Blatt 2 hat drei Stücke): Takt 3–4 wiederholen in der Melodiestimme
     (Klarinette 1, Trompete 1) Takt 1–2 (Abschrift der Klangwerkstatt, klang/stuecke/marsch.json, Form A Thema Bläser Takt 1–4); der letzte Ton (1,75 Viertel) als Halbe.
   - walzer: aus der Aufnahme und der Partitur belegt (D-Dur, Hornthema nach der Harfenkadenz; Ausschnitt 27,4–30 s, danach endet er).
     Klingt eine Oktave tiefer (a3 d4 fis4 | g4 | fis4), hier eine Oktave höher notiert; die Sechzehntel fis vor Takt 3 auf die Eins gelegt.
   - zuckerfee: aus der Aufnahme und der Partitur belegt (e-Moll, Celesta, Takt 5–6; Ausschnitt 4,7–8,4 s). Klingt eine Oktave höher,
     hier eine Oktave tiefer notiert. Original 2/4 mit Sechzehnteln, hier mit doppelten Notenwerten als 2/2; die Achtelpause am
     Taktanfang fehlt, die drei d (Sechzehntel, Sechzehntel, Achtel) stehen als ein d, das als Schlusston um die fehlende Pause
     länger gehalten wird.
   Klänge (seit K22): ausschnitt und summen zeigen auf die Fassungen der Klangwerkstatt (audio/stuecke/, eigene Abschrift derselben Partitur, Takte im Dateinamen,
   Herkunft in docs/medien.md); die gemessenen Takte liegen in diesen Takten. Die Tests prüfen, dass ausschnitt die gehörte (gehoertAls) und summen die Summen-Fassung ist
   und jede genannte Datei vorhanden ist. Walzer (Orchester, Klavier) und Zuckerfee (Orchester, Klavier) beginnen mit vier Takten Einleitung, Spieluhr und Summen sofort. */
/* Klangfassungen einer Melodie (klang): orchester, klavier, spieluhr, summen mit ihren Takten im Dateinamen, unter audio/stuecke/<melodie>/.
   Ein Hören-Ort spielt klang[fassung] (Standard orchester), das Notenpult summen und klavier.
   Ganze Stücke nur im Finale, das Orchester nur bei Proben, Klänge gehören an ihren Ort (Entwurf Klangwerkstatt, Auftraggeber 16.12.2026): Die Orchesterfassung
   bleibt in klang, in Akt 1 spielt sie kein Ort. gehoertAls ist die Fassung des Hören-Orts, an dem das Kind die Melodie hört; ausschnitt ist ihr Weg (ohne audio/
   und .mp3, aus klang abgeleitet) und dient der Ansicht nur als Rückfallklang, wenn eine Datei nicht lädt. Das Notizbuch gibt ausschnitt nicht weiter: dort
   gibt es nur das Summen und die gesammelten Melodieinstrumente. */
const gehoert=m=>({...m,ausschnitt:m.klang[m.gehoertAls].slice('audio/'.length,-'.mp3'.length)});
const klang=(m,fassungen)=>Object.fromEntries(Object.entries(fassungen).map(([f,takte])=>[f,'audio/stuecke/'+m+'/'+m+'-'+f+'-'+takte+'.mp3'])); // {Fassung:'Takte'} → audio/stuecke/<melodie>/<melodie>-<fassung>-<takte>.mp3; die Fassungen eines Stücks sind verschieden (Akt 3: floete-pizzicato, klarinette, hafen)
const KATALOG={
 melodien:{
  marsch:gehoert({name:'Marsch',fundort:'vom Weihnachtsmarkt',gehoertAls:'drehorgel',summen:'stuecke/marsch/marsch-summen-1-16',klang:klang('marsch',{orchester:'1-16',klavier:'1-16',spieluhr:'1-16',summen:'1-16',drehorgel:'1-16'}),takt:'4/4',noten:[['d5',2],['d5',2],['e5',2],['e5',2],['f#5',2],['d5',2],['e5',4],['d5',2],['d5',2],['e5',2],['e5',2],['f#5',2],['d5',2],['e5',4]],aehnlich:[]}),
  walzer:gehoert({name:'Blumenwalzer',fundort:'aus der Spieluhr',gehoertAls:'spieluhr',summen:'stuecke/walzer/walzer-summen-38-60',klang:klang('walzer',{orchester:'34-60',klavier:'34-60',spieluhr:'38-60',summen:'38-60'}),takt:'3/4',noten:[['a4',2],['d5',2],['f#5',2],['g5',6],['f#5',6]],aehnlich:['zuckerfee']}),
  zuckerfee:gehoert({name:'Tanz der Zuckerfee',fundort:'aus der Musikdose',gehoertAls:'spieluhr',summen:'stuecke/zuckerfee/zuckerfee-summen-5-16',klang:klang('zuckerfee',{orchester:'1-16',klavier:'1-16',spieluhr:'5-16',summen:'5-16'}),takt:'2/2',noten:[['g5',1],['e5',1],['g5',2],['f#5',2],['d#5',2],['e5',2],['d5',6]],aehnlich:['walzer']}),
  /* Akt 2. Ouvertüre: Vorschlag der Klangwerkstatt, Violinen I, Takte 1–8, 2/4, B-Dur, Dauern in Achteln; gehört nur bei der Probe (keine Ortsfassung außerhalb
     einer Probe, darum kein gehoertAls); ausschnitt (Rückfall) ist die Probe der Streicher. */
  ouverture:{name:'Ouvertüre',fundort:'aus dem Orchestergraben',ausschnitt:'stuecke/ouverture/ouverture-streicher-1-32',summen:'stuecke/ouverture/ouverture-summen-1-32',
   klang:klang('ouverture',{orchester:'1-32',klavier:'1-32',summen:'1-32',streicher:'1-32'}),takt:'2/4',
   noten:[['bb4',2],['eb5',2],['c5',1],['g5',1],['f5',1],['bb4',1],['eb5',1],['d5',1],['c5',1],['bb4',1],['d5',2],['c5',2],['bb4',2],['eb5',2],['c5',1],['g5',1],['f5',1],['bb5',1],['g5',1],['f5',1],['eb5',1],['d5',1],['c5',1],['d5',1],['bb4',2]],aehnlich:[]},
  /* Tanz der Rohrflöten: Vorschlag der Klangwerkstatt (Flöten-Oberstimme), davon die Takte 3–6 der Partitur; wie bei der Zuckerfee mit doppelten Notenwerten als 2/2
     und eine Oktave tiefer notiert, als es klingt (so bleibt das Notenbild bis c6, und Glockenspiel und Kontrabass liegen in ihrem Umfang). Gehört nur bei der Probe. */
  /* Akt 3: Noten und Klänge der Klangwerkstatt (Abgabe Akt 3, Dateien unter audio/stuecke/<melodie>/, Zeiten in zeiten.json). Alle Töne klingend, keine Pausen (der Note davor
     zugeschlagen); Note i gehört zum Eintrag melodie[i] jeder Datei in zeiten.json (Mittippen, mitlaufende Marke).
     Chinesischer Tanz (Blatt 5): Flöte 1, Takte 3–4 (B-Dur, im Stück 4/4), sieben Töne, in doppelten Notenwerten als 2/2 notiert (wie die Zuckerfee; so füllen sie vier Takte und tragen drei Stücke von Blatt 5; die betonten Zählzeiten 1 und 3 sind die Taktanfänge): nur der erste Durchgang hat Zeiten (die Melodie kommt im Stück viermal; eine zweite Hälfte
     hätte keine mitlaufende Marke). Auftaktlauf (Septole) und Quintolen-Abgang weggelassen, die Pause nach dem g dem Ton zugeschlagen; die ersten sechs Töne stehen eine Oktave tiefer
     (bb5 bis f5), damit das Notenbild bis c6 reicht. Ortsfassung der Teestube ist die Solofassung floete (nur die Flöte; die Mischung floete-pizzicato spielt dort nicht, wo eine einzelne Figur spielt). Hörurteil des Auftraggebers: Wo eine Figur spielt, klingt nur ihr Instrument (SOLO_FASSUNGEN in pruefung.js).
     Arabischer Tanz (Blatt 6): Violinen I, Takte 14–21 der Suite (g-Moll, 3/4 in doppelten Notenwerten statt 3/8), 14 Töne; das g4 ist über die Takte 19–21 gebunden (die Katalogdauer kennt höchstens 8, darum ist es auf 8 gekürzt: sieben Takte statt acht). Gehört beim Musiker mit der Klarinette.
     Trepak (Blatt 7 in Akt 4, hier nur Hören-Ort): Violinen I, Takte 1–2 (G-Dur, 2/2 in doppelten Notenwerten statt 2/4 mit Sechzehnteln), 9 Töne; die Walze der Drehorgel spielt ihn, der Pianist am Klavier.
     Spanischer Tanz (Schokolade, kein Blatt): Thema, Klavierauszug Tanejew S. 112, Takte 5–8 (Es-Dur, 3/4, 13 Töne); im Stück setzt das Thema erst in Takt 5 des Ausschnitts ein (Takte 1–4 der Fassungen:
     Begleitung, Melodie in zeiten.json ab etwa 4,5 s). Das erste f5 trägt die Pause des Auftakts (der Takt ist sonst nicht voll). hafen = Trompete, gezupfte Begleitung, Kastagnetten (der Matrose hat im Bild eine Gitarre);
     klavier für den Ballettsaal. Kein Summen. */
  trepak:gehoert({name:'Trepak',fundort:'vom Weihnachtsmarkt',gehoertAls:'drehorgel',summen:'stuecke/trepak/trepak-summen-1-48',
   klang:klang('trepak',{drehorgel:'1-48',klavier:'1-48',orchester:'1-48',summen:'1-48'}),takt:'2/2',
   noten:[['g5',2],['g5',1],['f#5',1],['g5',2],['g5',2],['e5',2],['d5',2],['c5',2],['e5',2]],aehnlich:[]}),
  chinesisch:gehoert({name:'Chinesischer Tanz',fundort:'aus der Teestube',gehoertAls:'floete',summen:'stuecke/chinesisch/chinesisch-summen-2-16',
   klang:klang('chinesisch',{floete:'2-16',klavier:'1-16',orchester:'1-16',summen:'2-16'}),takt:'2/2',
   noten:[['bb5',4],['a5',2],['g5',2],['f5',8],['g5',4],['f5',8],['bb4',4]],aehnlich:['rohrfloeten']}),
  arabisch:gehoert({name:'Arabischer Tanz',fundort:'aus dem Kaffeehaus',gehoertAls:'klarinette',summen:'stuecke/arabisch/arabisch-summen-5-32',
   klang:klang('arabisch',{klavier:'5-32',orchester:'5-32',summen:'5-32',klarinette:'5-32'}),takt:'3/4',
   noten:[['bb4',4],['c5',2],['d5',2],['d5',4],['d5',3],['c5',1],['d5',2],['c5',2],['bb4',4],['c5',4],['d5',2],['bb4',2],['a4',2],['g4',8]],aehnlich:['chinesisch']}),
  spanisch:gehoert({name:'Spanischer Tanz',fundort:'vom Hafen',gehoertAls:'hafen',ohneBlatt:true,
   klang:klang('spanisch',{hafen:'5-28',klavier:'1-28'}),takt:'3/4',
   noten:[['f5',8],['eb5',1],['d5',1],['c#5',1],['d5',1],['eb5',2],['g5',3],['eb5',1],['bb4',2],['g4',1],['g4',1],['g4',1],['bb4',1]],aehnlich:[]}),
  /* Schneeflockenwalzer: kein Blatt, nur Stimmung (der Bühnenbauer zupft ihn zum verschneiten Wald). leggiero-Thema, Klavierauszug Tanejew
     S. 77, Takte 37–44 der Nr. 9, e-Moll; in doppelten Notenwerten als 3/2 notiert (im Original 3/4 mit Sechzehnteln). Kontrabass: lage -2 (e2 bis g3).
     Pausen sind dem Ton davor zugeschlagen. Kein Klang und kein Ausschnitt: nur das Vorspiel aus Einzeltönen. */
  schneeflocken:{name:'Schneeflockenwalzer',fundort:'aus der Werkstatt des Bühnenbauers',ohneBlatt:true,takt:'3/2',
   noten:[['g5',2],['g5',1],['e5',1],['g5',6],['f#5',1],['c#5',1],['f#5',6],['e5',1],['c5',1],['e5',6],['e5',1],['b4',1],['e5',6],['c5',1],['a#4',1],['c5',6],['b4',1],['g4',1],['b4',6],['g4',1],['e4',1],['g4',6],['g4',1],['e4',1],['g4',6],['g4',1],['e4',1],['g4',6],['g4',1],['e4',1],['g4',6],['g4',1],['e4',1],['b4',12]],aehnlich:[]},
  rohrfloeten:{name:'Tanz der Rohrflöten',fundort:'aus dem Orchestergraben',ausschnitt:'stuecke/rohrfloeten/rohrfloeten-floeten-3-18',summen:'stuecke/rohrfloeten/rohrfloeten-summen-3-18',
   klang:klang('rohrfloeten',{orchester:'1-18',klavier:'1-18',summen:'3-18',floeten:'3-18'}),takt:'2/2',
   noten:[['d4',1],['c#4',1],['d4',1],['c#4',1],['d4',2],['c#4',2],['e4',2],['d4',2],['f#5',4],['g5',1],['f#5',1],['g5',1],['f#5',1],['e5',1],['d5',1],['a4',1],['f#4',1],['d4',4],['c#5',4]],aehnlich:[]}},
 instrumente:{
  triangel:{name:'Triangel',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/triangel.webp',klang:'audio/instr/triangel.mp3',text:'Die Triangel ist ein Stahlstab, der zu einem Dreieck gebogen ist. Man schlägt sie mit einem kleinen Metallstab an, dann klingt sie hell und lang.'},
  tamburin:{name:'Tamburin',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/tamburin.webp',klang:'audio/instr/tamburin.mp3',text:'Das Tamburin ist ein Rahmen mit einem Fell und kleinen Metallplättchen, den Schellen. Man schüttelt es oder schlägt mit der Hand darauf.'},
  kleinetrommel:{name:'Kleine Trommel',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/kleine-trommel.webp',klang:'audio/instr/kleinetrommel.mp3',text:'Die kleine Trommel hat zwei Felle. Unten liegen Drahtsaiten, die beim Schlagen mitrasseln. Darum klingt sie hell und knackig.'},
  becken:{name:'Becken',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/becken.webp',klang:'audio/instr/becken.mp3',text:'Becken sind zwei runde Metallscheiben. Schlägt man sie gegeneinander, klingt es hell und zischend.'},
  /* Melodieinstrumente: lage ist der Oktavversatz gegen die Noten des Katalogs (a4 bis g5), umfang der Tonraum, den das Spiel nutzt.
     Querflöte (schenkt der Drehorgelspieler): c4 bis c7, im Spiel wie notiert (Vorschlag der Klangwerkstatt). Klavier: 88 Tasten, a0 bis c8; es bleibt bei Tschaikowski (ort). */
  glockenspiel:{name:'Glockenspiel',familie:'Schlagwerk',art:'melodie',lage:1,umfang:['c5','c7'],bild:'img/instrumente/glockenspiel.webp',klang:'audio/instr/glockenspiel.mp3',text:'Das Glockenspiel hat Metallplatten in einer Reihe. Man schlägt sie mit kleinen Schlägeln an. Lange Platten klingen tief, kurze hoch.'},
  kontrabass:{name:'Kontrabass',familie:'Streicher',art:'melodie',lage:-2,umfang:['e1','c4'],gross:true,bild:'img/instrumente/kontrabass.webp',klang:'audio/instr/kontrabass.mp3',text:'Der Kontrabass ist das größte Streichinstrument im Orchester. Er ist etwa so groß wie ein Erwachsener und klingt sehr tief.'},
  floete:{name:'Querflöte',familie:'Holzbläser',art:'melodie',lage:0,umfang:['c4','c7'],bild:'img/instrumente/floete.webp',klang:'audio/instr/floete.mp3',text:'Die Querflöte hält man quer vor den Mund und bläst über ein Loch, wie über den Rand einer Flasche. Sie ist heute meist aus Metall, gehört aber zu den Holzbläsern. Sie klingt hell und weich.'},
  harfe:{name:'Harfe',familie:'Streicher',art:'melodie',lage:0,umfang:['g3','c7'],bild:'img/instrumente/harfe.webp',klang:'audio/instr/harfe.mp3',text:'Die Harfe hat viele Saiten, die man mit den Fingern zupft. Lange Saiten klingen tief, kurze hoch. Ihr Klang ist weich und schwingt lange nach.'},
  celesta:{name:'Celesta',familie:'Tasteninstrumente',art:'melodie',lage:1,umfang:['c5','c7'],ort:'instrumentenbauer.celesta',bild:'img/instrumente/celesta.webp',klang:'audio/instr/celesta.mp3',text:'Die Celesta sieht aus wie ein kleines Klavier. Hämmerchen schlagen auf Klangplättchen aus Stahl, darum klingt sie zart wie Glas.'},
  klavier:{name:'Klavier',familie:'Tasteninstrumente',art:'melodie',lage:0,umfang:['a0','c8'],ort:'arbeitszimmer.klavier',text:'Das Klavier hat 88 Tasten. Drückt man eine Taste, schlägt ein kleiner Hammer auf eine Saite.'}},
 wissen:{
  anfang:{text:'Pjotr Iljitsch Tschaikowski hat die Musik zum Ballett Der Nussknacker geschrieben. Im Deutschen sagt man oft Peter Tschaikowski. Kurz vor der ersten Aufführung sind seine Notenblätter verschwunden. Zuletzt hatte er sie auf dem Weihnachtsmarkt. Alles Neue, das du findest, zeigst du ihm.'},
  jahr1892:{text:'Im Theaterbüro hängt ein Kalender. Es ist das Jahr 1892.'},
  lebenslauf:{text:'Pjotr Iljitsch Tschaikowski (im Deutschen oft Peter) wurde 1840 in Wotkinsk geboren. Er ist ein russischer Komponist. Als Kind hörte er ein Orchestrion, eine große mechanische Orgel. Er schrieb die Ballette Schwanensee und Dornröschen.'},
  hoffmann:{text:'Das Märchen „Nussknacker und Mausekönig“ schrieb E. T. A. Hoffmann im Jahr 1816.'},
  ballett:{text:'Das Ballett Der Nussknacker erzählt Hoffmanns Märchen so, wie der Franzose Alexandre Dumas es nacherzählt hat.'},
  delibes:{zusatz:true,text:'„Coppélia“ ist ein Ballett des französischen Komponisten Léo Delibes. In Sankt Petersburg wurde es seit 1884 getanzt. Tschaikowski schätzte die Ballettmusik von Delibes sehr: Über dessen Ballett „Sylvia“ schrieb er 1877 begeistert an einen Freund.'},
  mariinski:{text:'Das Mariinski-Theater in Sankt Petersburg wurde 1860 eröffnet. Dort wird der Nussknacker zum ersten Mal aufgeführt, ein Ballett in zwei Akten mit Musik von Tschaikowski. Ein Ballett ist eine Geschichte, die getanzt wird, zur Musik eines Orchesters.'},
  auftrag:{text:'Der Leiter der kaiserlichen Theater in Sankt Petersburg bat Tschaikowski um das Ballett Der Nussknacker. 1891 begann Tschaikowski mit der Musik. Das Ballett wird im Mariinski-Theater aufgeführt.'},
  garderobe:{text:'Im Theater geben die Gäste ihre Mäntel an der Garderobe ab. So müssen sie die dicken Wintersachen nicht mit auf ihren Platz nehmen.',zusatz:true},
  spitzenschuhe:{text:'Ballerinas tanzen auf den Zehenspitzen. Dafür ist die Spitze ihrer Schuhe innen hart: Sie besteht aus Schichten von Stoff, Papier und Leim.',zusatz:true},
  buehne:{text:'Hinter der Bühne arbeiten viele Menschen, die das Publikum nie sieht, zum Beispiel Bühnenbauer und Menschen für Licht und Kostüme.',zusatz:true},
  orchestergraben:{text:'Das Orchester sitzt im Theater nicht auf der Bühne, sondern in einem tiefer liegenden Raum davor, dem Orchestergraben.',zusatz:true},
  beschreiben:{text:'Musik beschreibt man mit drei Wortpaaren: schnell oder langsam, laut oder leise, hoch oder tief.'},
  ouverture:{text:'Die Ouvertüre ist das Stück ganz am Anfang des Balletts, bevor der Vorhang aufgeht. Sie klingt hell und leicht, denn die tiefsten Streicher, die Celli und die Kontrabässe, haben Pause.'},
  marzipan:{text:'Marzipan macht man aus gemahlenen Mandeln und Zucker. Man kann es formen und bemalen wie Knete.',zusatz:true},
  tipp_beschreiben:{text:'Ein Nussknacker im Süßwarenladen hat verraten: Sag in Gedanken, was du hörst, schnell oder langsam, laut oder leise, hoch oder tief.',tipp:true},
  kulissen:{text:'Im Theater hängen viele Kulissen an Seilen über der Bühne. So kann man sie schnell herablassen und wieder hochziehen.',zusatz:true},
  petipa:{text:'Die Tänze im Nussknacker hat Lew Iwanow einstudiert, weil Ballettmeister Marius Petipa krank war. So steht es in vielen Berichten; manche zweifeln daran.',zusatz:true},
  blatt6:{text:'Auf dem sechsten Notenblatt steht der Arabische Tanz. Er ist langsam und geheimnisvoll: Die Streicher spielen gedämpft, darüber seufzen die Holzbläser. Im Ballett steht er für den Kaffee.'},
  familien:{text:'Ein Orchester besteht aus vier Familien: den Streichern, den Holzbläsern, den Blechbläsern und dem Schlagwerk. Streicher streicht oder zupft man, Holz- und Blechbläser bläst man, das Schlagwerk schlägt man. Dazu kommen Instrumente wie die Harfe und die Celesta.'},
  sitzordnung:{text:'Im Orchester hat jede Familie meistens ihren Platz: Die Streicher sitzen vorn beim Dirigenten, dahinter die Holzbläser, dahinter die Blechbläser, und ganz hinten das Schlagwerk. Die leisen Instrumente sitzen vorn, die lauten hinten, damit sie die leisen nicht übertönen.'},
  blatt7:{text:'Auf dem siebten Notenblatt steht der Trepak, ein russischer Tanz. Er ist schnell, laut und stampfend, und am Schluss wird er immer schneller. In vielen Aufführungen tanzen dazu Zuckerstangen.'},
  blatt8:{text:'Auf dem achten Notenblatt steht der Tanz der Zuckerfee. Er klingt zart und geheimnisvoll, wie kleine Glöckchen, denn die Celesta spielt die Melodie.'},
  probebuehne:{text:'Auf einer Probebühne üben die Künstler, bevor sie auf der großen Bühne stehen. Dort steht oft schon das Bühnenbild, damit alle den Platz kennen.',zusatz:true},
  lager:{text:'Im Kulissenlager warten die alten Kulissen eines Theaters, bis man sie wieder braucht. Sie hängen oft an Seilen und lassen sich schnell wechseln.',zusatz:true},
  urauffuehrung:{text:'Der Nussknacker wurde am 18. Dezember 1892 im Mariinski-Theater in Sankt Petersburg zum ersten Mal aufgeführt. Heute führt man es vielerorts zur Weihnachtszeit auf.'},
  akt4:{text:'Akt 4 ist geschafft: Alle acht Blätter lagen auf Tschaikowskis Pult, die Celesta klingt wieder, und der Nussknacker wurde aufgeführt. Du kennst die Familien des Orchesters und ihre Plätze und hast viele Tänze, Instrumente und Geschichten kennengelernt.'},
  celesta_bau:{text:'Die Celesta sieht aus wie ein kleines Klavier. Drückt man eine Taste, schlägt ein Hämmerchen auf ein Klangplättchen aus Stahl, das über einem Holzkästchen liegt. Lange Plättchen klingen tiefer, kurze höher. So klingt sie zart wie Glas.'},
  akt3:{text:'Akt 3 ist geschafft: Sechs Blätter liegen auf Tschaikowskis Pult. Du kennst die Tänze aus fernen Ländern, kannst Klangfarben unterscheiden und weißt, wie die Celesta gebaut ist. Die Celesta bleibt bis zur Aufführung ein Geheimnis.'},
  blatt5:{text:'Auf dem fünften Notenblatt steht der Chinesische Tanz. Hoch und hüpfend spielen die Flöten die Melodie, und unten tupfen die Fagotte immer dasselbe Muster.'},
  taenze_zugeordnet:{text:'Jeder Tanz im Reich der Süßigkeiten steht für ein Land: Der Trepak für Russland, der Chinesische Tanz für China, der Arabische Tanz für Arabien und der Spanische Tanz für Spanien.'},
  taenze_laender:{text:'Im Reich der Süßigkeiten steht jeder Tanz für eine Köstlichkeit aus einem fernen Land. Diese Länder hat sich Tschaikowski in seiner Musik ausgedacht, wie in einem Märchen.'},
  kaffee_herkunft:{text:'Kaffee kommt ursprünglich aus Afrika und Arabien. Im Ballett steht der Arabische Tanz für den Kaffee.'},
  tee_herkunft:{text:'Tee kam aus China auf einem langen Weg über Land, mit Karawanen. Im Ballett steht der Chinesische Tanz für den Tee.'},
  kakao:{text:'Aus Kakaobohnen macht man Schokolade. Im Ballett steht der Spanische Tanz für die Schokolade.'},
  newa_eis:{text:'Die Newa in Sankt Petersburg friert jeden Winter zu, etwa von Anfang Dezember bis Anfang April. Dann kann kein Schiff mehr fahren.',zusatz:true},
  cafe_dominique:{text:'Das Café Dominique am Newski-Prospekt gab es seit 1841. Dort trafen sich die Schachspieler der Stadt.',zusatz:true},
  samowar:{text:'Im Samowar, einem großen Kessel aus Metall, wird Wasser für den Tee den ganzen Tag heiß gehalten.',zusatz:true},
  schiff:{text:'Segelschiffe brauchten Wind. Darum waren sie oft wochenlang unterwegs, bis sie ihren Hafen erreichten.',zusatz:true},
  harfe_saiten:{text:'Eine große Konzertharfe hat 47 Saiten. Lange Saiten klingen tief, kurze hoch.',zusatz:true},
  geigenholz:{text:'Geigen baut man oft aus zwei Hölzern: Fichte für die Decke und Ahorn für Boden und Zargen.',zusatz:true},
  kolophonium:{text:'Kolophonium ist ein Harz. Tänzerinnen und Tänzer reiben ihre Schuhsohlen damit ein, dann rutschen sie auf dem glatten Boden nicht.',zusatz:true},
  raenge:{text:'Im Zuschauerraum liegen die Plätze in mehreren Rängen übereinander, damit alle Gäste gut auf die Bühne sehen.',zusatz:true},
  schneeflocken:{text:'In vielen Aufführungen rieselt beim Tanz der Schneeflocken Schnee aus Papier auf die Bühne.',zusatz:true},
  iolanta:{text:'Der Nussknacker wird nicht allein aufgeführt: Am selben Abend spielt man davor Tschaikowskis Oper „Iolanta“, danach folgt das Ballett.',zusatz:true},
  spieluhr:{text:'In einer Spieluhr dreht sich eine Walze mit kleinen Stiften. Die Stifte zupfen die dünnen Metallzinken eines Kamms, und so entsteht die Melodie.',zusatz:true},
  hoffmann_vielseitig:{text:'E. T. A. Hoffmann war nicht nur Schriftsteller. Er arbeitete als Richter, hat Musik komponiert und gezeichnet.',zusatz:true},
  tipp_fragen:{text:'Ein kleiner Nussknacker vor dem Theater hat verraten: Menschen wissen oft mehr, als sie von selbst erzählen.',tipp:true},
  tipp_musik:{text:'Ein kleiner Nussknacker im Arbeitszimmer hat verraten: Wer Musik gut erkennen will, muss sie vorher gehört haben.',tipp:true},
  tipp_gehilfe:{text:'Der Drehorgelspieler hat erzählt: Tschaikowskis Gehilfe kann sich keine Zahlen merken. Für seine Schlösser nimmt er Zahlen, die er im Raum vor Augen hat.',tipp:true},
  handlung1:{text:'Die Geschichte, erster Teil: Am Weihnachtsabend schenkt der Pate Droßelmeier dem Mädchen einen Nussknacker. Um Mitternacht kämpft der Nussknacker gegen den Mäusekönig. Im Ballett wird er danach ein Prinz und reist mit dem Mädchen durch einen verschneiten Wald. Bei Hoffmann heißt das Mädchen Marie, im Ballett Clara.'},
  akt1:{text:'Akt 1 geschafft! Der Nussknacker ist ein Ballett in zwei Akten mit Musik von Tschaikowski, nach dem Märchen von E. T. A. Hoffmann. Auf dem Pult liegen wieder zwei Blätter: der Blumenwalzer und der Marsch.'},
  akt2:{text:'Akt 2 ist geschafft: Vier Blätter liegen auf Tschaikowskis Pult. Musik beschreibt man mit schnell oder langsam, laut oder leise, hoch oder tief, und du kennst die ganze Geschichte des Balletts. Im Hafen wird eine Kiste aus Paris erwartet.'},
  blatt4:{text:'Auf dem vierten Notenblatt steht der Tanz der Rohrflöten. Drei Flöten spielen die Melodie, hell und hüpfend.'},
  handlung2:{text:'Die zweite Hälfte der Geschichte: Nach dem Schneewald kommen Clara und der Prinz ins Reich der Süßigkeiten. Die Fee empfängt sie in ihrem Schloss, es gibt ein Fest mit Tänzen aus aller Welt, und zum Schluss tanzen die Blumen einen Walzer. Am Ende ist Clara wieder zu Hause; jede Aufführung zeigt das ein wenig anders.'},
  suessigkeiten:{text:'Im Reich der Süßigkeiten tanzen Schokolade (spanischer Tanz), Kaffee (arabischer Tanz) und Tee (chinesischer Tanz). Beim Tanz der Rohrflöten tanzt in vielen Aufführungen Marzipan.'},
  blatt3:{text:'Auf dem dritten Notenblatt steht die Ouvertüre, das Stück ganz am Anfang, bevor der Vorhang aufgeht. Sie klingt hell und leicht, weil die tiefen Streicher Pause haben.'},
  blatt2:{text:'Auf dem zweiten Notenblatt steht der Marsch. Man zählt ihn: eins, zwei, drei, vier, wie Schritte. Auf der Weihnachtsfeier im Ballett marschieren die Kinder dazu.'},
  blatt1:{text:'Auf dem ersten Notenblatt steht der Blumenwalzer. Einen Walzer zählt man so: eins, zwei, drei, eins, zwei, drei.'},
  zar:{text:'Bis 1917 wurde Russland von einem Zaren regiert.',zusatz:true},
  erzgebirge:{text:'Geschnitzte Nussknacker aus dem Erzgebirge sind weltberühmt.',zusatz:true}},
 fragen:[], // B16: die offenen Fragen („Wie heißt das Stück …?“, das Schloss) sind Aufgaben im Aufgabenbuch (aufgaben)
 /* Aufgabenbuch (B16, WELT.aufgaben): Hauptaufgaben in der Reihenfolge, in der das Kind von ihnen erfährt. Ein Eintrag mit blatt ergibt vier Schritte nach den Mustern
    (Stücke finden, zusammensetzen, Tschaikowski zeigen, aufs Pult legen und benennen); {akk} und {gen} sind „das zweite Notenblatt“ und „des zweiten Notenblatts“,
    sobald das Blatt benannt ist, „das Notenblatt „Marsch““. Die Aufgaben mit ende:true sind der Auftrag des Akts; sie sind erst mit dem Ende des Akts erledigt.
    gewichte: Anteil der Haupt- und der drei Nebenaufgaben am Fortschritt (Summe 1). */
 aufgaben:{
  muster:{finden:'Finde die Stücke {gen}.',zusammen:'Setze {akk} zusammen.',zeigen:'Zeig {akk} Tschaikowski.',benennen:'Leg {akk} auf das Notenpult und finde heraus, wie das Stück heißt.'},
  gewichte:{haupt:0.7,nussknacker:0.1,instrumente:0.1,stuecke:0.1},
  haupt:[
   {id:'auftrag1',akt:1,ende:true,text:'Hilf Tschaikowski, seine verschwundenen Notenblätter wiederzufinden.',bekannt:['blatt_geklaut'],erledigt:['akt1_ende']},
   {blatt:'b1',akt:1,ordnung:'erste',bekannt:['blatt_geklaut']},
   {id:'schloss',akt:1,text:'Finde heraus, welche Zahl das Schloss der Schublade öffnet.',bekannt:['gelernt:jahr1892'],erledigt:['geklaert:jahr1892']},
   {blatt:'b2',akt:1,ordnung:'zweite',bekannt:['blatt2_suche']},
   {id:'auftrag2',akt:2,ende:true,text:'Hilf dem Dirigenten: Für die Proben braucht er die übrigen Notenblätter.',bekannt:['auftrag2'],erledigt:['akt2_ende']},
   {blatt:'b3',akt:2,ordnung:'dritte',bekannt:['auftrag2']},
   {id:'kulissen',akt:2,text:'Hilf dem Bühnenbauer, die Kulissen wieder aufzustellen.',bekannt:['gelernt:handlung2'],erledigt:['buehnenbild_steht']},
   {blatt:'b4',akt:2,ordnung:'vierte',bekannt:['blatt3_benannt']},
   {id:'auftrag3',akt:3,ende:true,text:'Hilf Iwanow: Für die Tänze der Süßigkeiten fehlen die Noten.',bekannt:['auftrag3'],erledigt:['akt3_ende']},
   {blatt:'b5',akt:3,ordnung:'fünfte',bekannt:['auftrag3']},
   {id:'ersatz',akt:3,text:'Finde ein Kind, das im Chinesischen Tanz für Kolja tanzen kann.',bekannt:['kolja_aus'],erledigt:['ersatz_gefunden']},
   {blatt:'b6',akt:3,ordnung:'sechste',bekannt:['blatt5_benannt']},
   {id:'auftrag4',akt:4,ende:true,text:'Hilf dem Orchester: Für die Generalprobe fehlen die Noten des Trepak und der Zuckerfee.',bekannt:['auftrag4'],erledigt:['akt4_ende']},
   {blatt:'b7',akt:4,ordnung:'siebte',bekannt:['auftrag4']},
   {blatt:'b8',akt:4,ordnung:'achte',bekannt:['blatt7_benannt']},
   {id:'plaettchen',akt:4,text:'Hol das Klangplättchen der Celesta vom Mäusekönig zurück.',bekannt:['celesta_kaputt'],erledigt:['celesta_repariert']}]}
};
