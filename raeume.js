"use strict";
/* Prototyp der Spielwelt: Markt → Theaterbüro → Arbeitszimmer. Koordinaten 160×100.
   Die Texte laufen ohne Aufnahme (fertig:false), außer wo ein vorhandener Satz wiederverwendet wird.
   Sprecher wie in data.js: E Erzählerin, T Tschaikowski, P Pip, K Mäusekönig. */
const RAEUME={
 markt:{titel:'Weihnachtsmarkt',bild:'img/szene0.jpg',fertig:false,snow:18,
  weg:[[8,88],[80,84],[152,88]],
  eingaenge:{start:[60,86],zurueck:[30,86]},
  orte:[
   {id:'hebel',art:'ansehen',x:137,y:45,cap:'Nussknacker',lines:[
     'E|Sankt Petersburg, Dezember 1892. Auf dem Weihnachtsmarkt riecht es nach Zimt und Schnee.',
     'E|An einem Stand steht ein geschnitzter Nussknacker. Du drückst den Hebel in seinem Rücken. Knack!',
     'P|Hallo! Ich bin Pip, die Maus aus dem Theater. Der Mäusekönig hat die Notenblätter gestohlen. Hilfst du mir, sie zurückzuholen?']},
   {id:'stand',art:'gegenstand',x:116,y:70,cap:'Marktstand',gibt:'blatt_a',lines:[
     'E|Unter dem Stand liegt ein halbes Notenblatt. Es ist in der Mitte abgerissen.',
     'P|Das war bestimmt der Mäusekönig! Behalte es, die andere Hälfte finden wir sicher.'],
    hinweise:['P|Sieh dich am Marktstand um.','P|Unter dem Stand liegt etwas Weißes.','P|Tippe auf den Marktstand, dort liegt ein halbes Notenblatt.']},
   {id:'zum_theater',art:'ausgang',x:22,y:62,cap:'Zum Theater',darstellung:'karte',ziel:['buero','markt']}]},

 buero:{titel:'Theaterbüro',bild:'img/szene2.jpg',fertig:false,
  weg:[[10,90],[70,86],[140,90]],
  eingaenge:{markt:[24,88],tuer:[132,88]},
  orte:[
   {id:'kalender',art:'ansehen',x:119,y:32,cap:'Kalender',lines:['E|Ein Wandkalender. Oben steht das Jahr: 1892.']},
   {id:'schublade',art:'raetsel',x:96,y:62,cap:'Schublade',gibt:'schluessel',
    raetsel:{code:'Die Schublade hat ein Zahlenschloss mit vier Stellen. Welches Jahr steht auf dem Kalender?',ans:'1892',why:'P|Sieh dir den Kalender an der Wand an.'},
    nach:['E|Klick! In der Schublade liegt ein kleiner Schlüssel.'],
    hinweise:['P|Die Schublade hat ein Zahlenschloss. Wo steht hier eine Jahreszahl?','P|Schau dir den Kalender an der Wand an.','P|Auf dem Kalender steht 1892. Gib die Zahl am Schloss ein.']},
   {id:'papierkorb',art:'gegenstand',x:30,y:80,cap:'Papierkorb',gibt:'blatt_b',lines:['E|Im Papierkorb liegt die andere Hälfte des Notenblatts!'],
    hinweise:['P|Im Papierkorb liegt manchmal etwas Wichtiges.','P|Sieh in den Papierkorb unten links.','P|Tippe auf den Papierkorb, dort liegt die zweite Hälfte.']},
   {id:'tuer',art:'ausgang',x:148,y:58,cap:'Tür',darstellung:'tuer',ziel:['arbeitszimmer','tuer'],mit:'schluessel',
    sperrgrund:'P|Die Tür zu Tschaikowskis Arbeitszimmer ist abgeschlossen. Wir brauchen einen Schlüssel!',
    hinweise:['P|Such im Büro nach einem Schlüssel.','P|Die Schublade am Schreibtisch hat ein Zahlenschloss.','P|Tippe unten den Schlüssel an und dann die Tür.']},
   {id:'zum_markt',art:'ausgang',x:12,y:62,cap:'Zum Markt',darstellung:'karte',ziel:['markt','zurueck']}]},

 arbeitszimmer:{titel:'Tschaikowskis Arbeitszimmer',bild:'img/szene1.jpg',fertig:false,
  weg:[[10,92],[70,88],[150,92]],
  eingaenge:{tuer:[18,90]},
  orte:[
   {id:'tsch',art:'figur',x:82,y:68,cap:'Tschaikowski',reaktionen:[
     ['T|Schön, dass du da bist! Der Mäusekönig hat auch mein erstes Notenblatt zerrissen.'],
     ['T|Spiel mir erst den Marsch auf dem Klavier vor, dann lege das Blatt auf das Notenpult.'],
     ['T|Ein Komponist braucht Geduld, mein Gehilfe.']]},
   {id:'klavier',art:'raetsel',x:126,y:56,cap:'Klavier',flagge:'klavier_gespielt',
    raetsel:{hear:'Welches ist das?',clip:'nk/marsch',a:['Marsch','Blumenwalzer','Arabischer Tanz'],why:'T|Gleichmäßige Schritte: der Marsch.'},
    nach:['T|Richtig, das war der Marsch! So beginnt das Fest im Ballett.'],
    hinweise:['P|Das Klavier spielt dir etwas vor.','P|Tippe auf das Klavier und höre genau hin.','P|Gleichmäßig wie Schritte: Das ist der Marsch.']},
   {id:'notenpult',art:'ansehen',x:112,y:46,cap:'Notenpult',braucht:['klavier_gespielt'],mit:'notenblatt',blatt:'b1',
    sperrgrund:'P|Das Notenpult ist noch leer. Hier fehlt etwas zum Spielen.',
    lines:['E|Du legst das Notenblatt auf das Pult. Es passt genau!','T|Das erste Blatt von sieben! Danke, mein Gehilfe.'],
    hinweise:['P|Auf dem Markt und im Büro lagen zwei Papierhälften.','P|Die Hälften lassen sich zusammenfügen: Tippe eine an und dann die andere.','P|Tippe das ganze Blatt unten an und dann das Notenpult.']},
   {id:'treppe',art:'ausgang',x:20,y:72,cap:'Zurück ins Büro',darstellung:'platz',ziel:['buero','tuer']}]}
};

const KOMBI=[
 {a:'blatt_a',b:'blatt_b',ergibt:'notenblatt',lines:['E|Die beiden Hälften passen genau zusammen: ein ganzes Notenblatt!'],
  hinweise:['P|Du hast zwei Papierhälften. Passen sie zusammen?','P|Tippe die eine Hälfte unten an und dann die andere.','P|Tippe das halbe Blatt an und danach die andere Hälfte.']}
];

const GEGENSTAENDE={
 blatt_a:{name:'Halbes Notenblatt (oben)',e:'📄'},
 blatt_b:{name:'Halbes Notenblatt (unten)',e:'📃'},
 notenblatt:{name:'Notenblatt',e:'📜'},
 schluessel:{name:'Schlüssel',e:'🔑'}
};

/* Karte für Ausgänge mit darstellung:'karte': Punkte (x, y, Name), Pfad dazwischen, Raum → Punkt */
const KARTE={
 punkte:{markt:[28,74,'Weihnachtsmarkt'],theater:[124,28,'Mariinski-Theater']},
 pfad:[[28,74],[58,68],[88,52],[124,28]],
 raumPunkt:{markt:'markt',buero:'theater',arbeitszimmer:'theater'}
};

const START={raum:'markt',eingang:'start'};
const ZIEL=z=>z.blaetter.includes('b1');
if(typeof module!=='undefined')module.exports={RAEUME,KOMBI,GEGENSTAENDE,KARTE,START,ZIEL};
