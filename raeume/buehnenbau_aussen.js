"use strict";
/* Raum buehnenbau_aussen („Vor der Werkstatt des Bühnenbauers“). Gehört zu Akt 2. */
RAEUME.buehnenbau_aussen={titel:'Vor der Werkstatt des Bühnenbauers',bild:'img/szenen/aussen-buehnenbau.jpg',fertig:false,weiter:weiter('Ich glaube, es geht bei der Werkstatt des Bühnenbauers weiter, draußen vor dem Tor.','Lass uns vor die Werkstatt gehen und uns dort noch einmal genau umsehen.'),massstab:1.05,snow:18,
  weg:[[10,93],[80,93],[150,93]],
  eingaenge:{strasse:[46,93],tor:[100,93]}, // neben Tor und Straße, nicht davor
  orte:[
   {id:'kulissen',art:'ansehen',x:36,y:62,cap:'Bemalte Wände',flaeche:[[25,48,54,70]],
    reaktionen:[{id:'wald',lines:['E|An der Wand lehnen bemalte Holzwände: ein dunkler Wald und ein Turm mit roten Dächern.','P|Die sind ja riesig! Und so echt gemalt.']}],
    sonst:[['E|Schnee liegt auf dem gemalten Wald. Echter Schnee auf falschen Bäumen.'],['P|Hinter dem Turm würde ich mich gern verstecken.']]},
   /* Botengang (Stück C von Blatt 3): das Tor geht nur mit den Requisiten der Händlerin auf; sie bleiben in der Werkstatt (nimmt) */
   {id:'tor',art:'ausgang',x:73,y:60,cap:'Tor der Werkstatt',darstellung:'tuer',ziel:['buehnenbau','tor'],braucht:['auftrag2'],mit:'requisiten',nimmt:true,fuehrt:'Werkstatt',flaeche:[[55,42,92,78]],
    sperrgrund:'E|Das Tor zur Werkstatt ist zu. Ein Zettel hängt daran: Heute nur für Lieferungen aus dem Theater!',
    hinweise:['P|Das Tor ist zu.','P|Auf dem Zettel steht, für wen es aufgeht.','P|Bring dem Bühnenbauer etwas für das Theater. Im Süßwarenladen wartet bestimmt etwas auf ihn.']},
   nuss(124,42,{art:'wissen',id:'kulissen'},['E|Auf der Laterne sitzt ein winziger Nussknacker. Er flüstert: Im Theater hängen viele Kulissen an Seilen über der Bühne.','P|Hoffentlich halten die Seile gut! Und jetzt weiter.']),
   {id:'strasse',art:'ausgang',x:8,y:78,cap:'Zurück in die Stadt',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[0,74,22,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Die Stadt ist groß.','P|Mit dem Stadtplan kommen wir überall hin.','P|Tipp links auf die Straße, dann öffnet sich der Stadtplan.']}]};
