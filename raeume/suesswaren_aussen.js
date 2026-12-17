"use strict";
/* Raum suesswaren_aussen („Vor dem Süßwarengeschäft“). Gehört zu Akt 2. */
RAEUME.suesswaren_aussen={titel:'Vor dem Süßwarengeschäft',bild:'img/szenen/aussen-suesswaren.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Süßwarenladen weiter, draußen vor der Tür.','Lass uns vor den Süßwarenladen gehen und uns dort noch einmal genau umsehen.'),massstab:1.15,snow:18,
  weg:[[13,93],[80,93],[147,93]],
  eingaenge:{strasse:[136,93],tuer:[110,93]}, // neben Tür und Straße, nicht davor
  orte:[
   {id:'schaufenster',art:'ansehen',x:44,y:58,cap:'Schaufenster',flaeche:[[18,33,70,74]],
    reaktionen:[{id:'torte',lines:['E|Im Schaufenster stehen Lebkuchen, Zuckerstangen und eine Torte aus Marzipanfrüchten.','P|Mir läuft das Wasser im Mund zusammen!']}],
    sonst:[['E|Ein Lebkuchenmann lächelt dich durch die Scheibe an.'],['P|Wenn ich groß bin, wohne ich in einem Schaufenster.']]},
   {id:'tuer',art:'ausgang',x:96,y:48,cap:'Tür zum Süßwarenladen',darstellung:'tuer',ziel:['suesswaren','tuer'],braucht:['auftrag2'],fuehrt:'Süßwarenladen',flaeche:[[90,32,102,82]],
    sperrgrund:'E|Hier geht es in den Süßwarenladen. An der Tür hängt ein Schild: Heute erst ab der Probe im Theater geöffnet.',
    hinweise:['P|Der Laden hat heute noch zu.','P|Auf dem Schild steht, wann er aufmacht.','P|Erst wenn im Theater geprobt wird, geht der Laden auf. Bring zuerst Tschaikowski seine Blätter!']},
   nuss(114,28,{art:'wissen',id:'marzipan'},['E|Oben auf dem Ladenschild sitzt ein winziger Nussknacker. Er flüstert: Marzipan macht man aus Mandeln und Zucker.','P|Lecker! Und jetzt weiter.']),
   {id:'strasse',art:'ausgang',x:152,y:76,cap:'Zurück in die Stadt',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[122,66,160,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Die Stadt ist groß.','P|Mit dem Stadtplan kommen wir überall hin.','P|Tipp rechts auf die Straße, dann öffnet sich der Stadtplan.']}]};
