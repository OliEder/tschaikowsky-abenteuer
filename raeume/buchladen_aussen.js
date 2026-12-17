"use strict";
/* Raum buchladen_aussen („Vor dem Buchladen“). Gehört zu Akt 1. */
RAEUME.buchladen_aussen={titel:'Vor dem Buchladen',bild:'img/szenen/aussen-buchladen.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Buchladen weiter, draußen vor der Tür.','Lass uns vor den Buchladen gehen und uns dort noch einmal genau umsehen.'),massstab:1.05,snow:18,
  weg:[[10,92],[80,92],[150,92]],
  eingaenge:{strasse:[133,92],tuer:[120,92]}, // neben Tür und Straße, nicht davor
  orte:[
   {id:'schaufenster',art:'ansehen',x:58,y:58,cap:'Schaufenster',
    reaktionen:[{id:'nuss',wissen:'erzgebirge',lines:[
      'E|Im Schaufenster stehen Bücher, und mittendrin ein geschnitzter Nussknacker mit roter Jacke.',
      'E|Solche Figuren kommen aus dem Erzgebirge und sind weltberühmt.']}],
    sonst:[['E|Im Fenster liegen Bücher über Bücher.'],['E|Der kleine Nussknacker schaut dich streng an.']]},
   {id:'tuer',art:'ausgang',x:104,y:62,cap:'Tür zum Buchladen',darstellung:'tuer',ziel:['buchladen','tuer'],fuehrt:'Buchladen',flaeche:[[95,42,113,84]]},
   nuss(82,73,{art:'instrument',id:'tamburin'},['E|Auf der Fensterbank steht ein winziger Nussknacker mit einem Tamburin. Er schenkt es dir.','P|Es steckt jetzt in deiner Tasche. Und jetzt weiter!']),
   /* Fläche: die Straße rechts neben dem Haus zur Stadt mit den Kuppeln, bis an den rechten Bildrand, dazu der Gehweg unter dem Aufsteller */
   {id:'strasse',art:'ausgang',x:149,y:72,cap:'Zurück in die Stadt',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[145,56,160,100],[116,91,145,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Hier draußen ist es kalt. Hinein oder weiter?','P|Der Laden hat offen, und die Stadt hat noch mehr Ecken.','P|Tipp rechts auf die Straße, dann öffnet sich der Stadtplan.']}]};
