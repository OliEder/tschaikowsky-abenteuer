"use strict";
/* Raum instrumentenbauer_aussen („Vor der Werkstatt des Instrumentenbauers“). Gehört zu Akt 3. */
RAEUME.instrumentenbauer_aussen={titel:'Vor der Werkstatt des Instrumentenbauers',bild:'img/szenen/aussen-instrumentenbauer.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Instrumentenbauer weiter, draußen vor der Tür.','Lass uns vor die Werkstatt des Instrumentenbauers gehen und uns dort noch einmal genau umsehen.'),massstab:0.9,snow:18,
  weg:[[12,92],[80,92],[148,92]],
  eingaenge:{strasse:[50,92],tuer:[120,92]},
  orte:[
   {id:'schaufenster',art:'ansehen',x:44,y:56,cap:'Schaufenster',flaeche:[[18,34,70,72]],
    reaktionen:[{id:'instrumente',lines:['E|Im Schaufenster liegen Geigen, eine Harfe, ein Horn und eine Flöte.','P|So viele Instrumente!']}],
    sonst:[['E|Die Geigen glänzen im Lampenlicht.'],['E|Auf der Harfe liegt ein bisschen Staub.']]},
   {id:'tuer',art:'ausgang',x:103,y:58,cap:'Tür zur Werkstatt',darstellung:'tuer',ziel:['instrumentenbauer','tuer'],fuehrt:'Werkstatt',flaeche:[[94,40,112,82]]},
   nuss(86,40,{art:'wissen',id:'harfe_saiten'},['E|Neben der Glocke sitzt ein winziger Nussknacker. Er flüstert: Eine große Konzertharfe hat 47 Saiten.','P|So viele! Da verzupft man sich leicht. Jetzt weiter!']),
   {id:'strasse',art:'ausgang',x:8,y:90,cap:'Zurück in die Stadt',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[0,84,24,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Die Stadt ist groß.','P|Mit dem Stadtplan kommen wir überall hin.','P|Tipp links unten auf die Straße, dann öffnet sich der Stadtplan.']}]};
