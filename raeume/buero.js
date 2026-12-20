"use strict";
/* Raum buero („Theaterbüro“). Gehört zu Akt 1. */
RAEUME.buero={titel:'Theaterbüro',bild:'img/szenen/buero.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, im Büro.','Lass uns ins Theaterbüro gehen und uns dort noch einmal genau umsehen.'),massstab:1.7,
  weg:[[20,92],[69,92],[144,92]],
  eingaenge:{strasse:[115,92],tuer:[116,92]}, // Kind und Pip (massstab 1.7) stehen rechts der Kommode, nicht vor Papierkorb, Schublade oder Türen
  orte:[
   {id:'kalender',art:'ansehen',x:112,y:24,cap:'Kalender',
    reaktionen:[{id:'jahr',wissen:'jahr1892',
      verweis:['P|Hast du dir dazu nicht etwas aufgeschrieben? Vielleicht steht im Notizbuch die Lösung.'],
      lines:['E|Ein Wandkalender. Oben steht das Jahr: 1892.','P|Das merken wir uns!']}],
    sonst:[['E|Die Tage sind mit Bleistift durchgestrichen.'],['E|Ein ganz normaler Wandkalender.']]},
   {id:'bild',art:'ansehen',x:55,y:22,cap:'Gemälde',
    reaktionen:[{id:'zar',wissen:'zar',lines:['E|Ein Gemälde: ein ernster Mann in Uniform, mit Bart und vielen Orden.','P|Das ist der Zar! Er herrscht über ganz Russland.']}],
    sonst:[['E|Der Zar schaut streng.'],['E|Die Orden auf seiner Uniform glänzen im Lampenlicht.']]},
   {id:'schublade',art:'raetsel',x:72,y:61,cap:'Schublade',gibt:'schluessel',klaert:['jahr1892'],
    raetsel:{code:'Das Zahlenschloss hat vier Stellen. Welche Zahl öffnet es?',ans:'1892',why:'P|Schau dir die Dinge im Raum genau an.'},
    nach:['E|Klick! In der Schublade liegt ein kleiner Schlüssel.'],
    hinweise:['P|Ein Zahlenschloss mit vier Stellen … wem gehört wohl diese Schublade?','P|Vielleicht steht die Zahl ja irgendwo hier im Raum.','P|Frag mal auf dem Markt, wer hier so alles zum Theater kommt.'], // Stufe 3: der Drehorgelspieler und sein Tipp
    irre:{text:'P|Ich wette, die Zahl steht auf dem Gemälde an der Wand!',ort:'bild',gestaendnis:'P|Äh … da war keine Zahl. Das war nur ein kleiner Scherz. Fast.'}},
   {id:'spieluhr',art:'hoeren',melodie:'walzer',fassung:'spieluhr',nennt:true,flagge:'hat_gehoert',x:44,y:53,cap:'Spieluhr',e:'🎶',lines:[
     'E|Auf dem Regal steht eine Spieluhr. Du ziehst sie auf, und eine Melodie zum Drehen erklingt.',
     'E|Auf dem Deckel steht auf einem kleinen Schild: Blumenwalzer.']},
   {id:'papierkorb',art:'gegenstand',x:28,y:78,cap:'Papierkorb',gibt:'blatt_b',nachFund:[{nicht:['tasche_erklaert'],setzt:['tasche_erklaert'],lines:['P|Das stecken wir in deine Tasche. Willst du etwas benutzen, nimm es in die Hand und tipp dann dorthin, wo es helfen soll.']},{hat:['blatt_a'],lines:['P|Moment! Das sieht aus wie ein Gegenstück zu deinem anderen Stück. Ob die beiden zusammenpassen?']}],lines:['E|Im Papierkorb liegt ein zerrissenes Stück Notenpapier: eine halbe Seite!'],
    hinweise:['P|Manchmal landet etwas Wichtiges, wo man es nicht erwartet.','P|Ein zerrissenes Blatt will doch keiner mehr haben, oder?','P|Was macht man im Büro mit Papier, das keiner mehr will? Schau dort nach, wo es landet.']},
   nuss(130,46,{art:'wissen',id:'spieluhr'},['E|Am oberen Rand eines Plakats sitzt ein winziger Nussknacker. Er verrät: In einer Spieluhr zupfen kleine Stifte an einem Kamm aus Metall.','P|Steht jetzt im Notizbuch. Weiter, die Notenblätter warten!']),
   {id:'tuer',art:'ausgang',x:154,y:52,cap:'Tür',darstellung:'tuer',ziel:['arbeitszimmer','tuer'],mit:'schluessel',nimmt:true,fuehrt:'Arbeitszimmer',flaeche:[[148,14,160,85]],
    sperrgrund:'P|Die Tür zu Tschaikowskis Arbeitszimmer ist abgeschlossen. Wir brauchen einen Schlüssel!',
    hinweise:['P|Hinter dieser Tür arbeitet Tschaikowski. Aber sie ist abgeschlossen.','P|Eine abgeschlossene Tür wartet auf etwas aus deiner Tasche.','P|Erinnerst du dich, was in der Schublade lag? Nimm es in die Hand und tipp dann auf die Tür.']}, // der Schlüssel bleibt danach in der Tür (nimmt)
   {id:'strasse',art:'ausgang',x:8,y:50,cap:'Ins Foyer',darstellung:'tuer',ziel:['foyer','buero'],fuehrt:'Foyer',flaeche:[[0,6,17,88]]}]};
