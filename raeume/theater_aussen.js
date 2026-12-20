"use strict";
/* Raum theater_aussen („Vor dem Mariinski-Theater“). Gehört zu Akt 1. */
RAEUME.theater_aussen={titel:'Vor dem Mariinski-Theater',bild:'img/szenen/aussen-theater.jpg',fertig:false,weiter:weiter('Ich glaube, es geht vor dem Theater weiter.','Lass uns vor das Theater gehen und uns dort noch einmal genau umsehen.'),massstab:0.95,snow:18,
  weg:[[10,90],[80,90],[150,90]],
  bilder:[{wenn:['plakat_ab'],bild:'img/szenen/aussen-theater-ohne-plakat.jpg'},{wenn:['blatt2_suche'],nicht:['plakat_ab'],bild:'img/szenen/aussen-theater-plakat-lose.jpg',bildfolge:{bild:'img/anim/plakat-ecke-theater.webp',bilder:8,px:[750,451.67,44,44],folge:[0,1,0,1,0],takt:160,pause:2200}}], // B11: das lose Plakat links, danach die leere Tafel
  eingaenge:{strasse:[37,90],tuer:[136,90],plakat:[76,90]}, // vor der Treppe und rechts der Tür, nicht vor Tür und Straße; plakat: links neben der Tafel (Rückkehr aus der Nahansicht)
  orte:[
   {id:'plakat',art:'ansehen',x:150,y:55,cap:'Plakat',
    reaktionen:[{id:'mariinski',wissen:'mariinski',lines:[
      'E|Auf dem Plakat stehen der Nussknacker und Clara vor einem Weihnachtsbaum. Geschrieben steht dort: Der Nussknacker, ein Ballett in zwei Akten, mit Musik von Tschaikowski.',
      'P|Guck mal: ein Ballett! Das ist eine Geschichte, die getanzt wird, und das Orchester spielt dazu.',
      'P|Mein Zuhause, das Mariinski-Theater! Es wurde 1860 eröffnet.']}],
    sonst:[['E|Hinter Clara und dem Nussknacker auf dem Plakat leuchtet der Weihnachtsbaum.'],['E|Schnee fällt auf die Laternen vor dem Theater.']]},
   {id:'tuer',art:'ausgang',x:121,y:60,cap:'Tür zum Theater',darstellung:'tuer',ziel:['foyer','eingang'],fuehrt:'Foyer',flaeche:[[113,34,130,84]]},
   nuss(58,66,{art:'tipp',id:'tipp_fragen'},['X|Entdeckt! Von meiner Stufe aus höre ich allen zu: Menschen wissen oft mehr, als sie von selbst erzählen.','P|Fragen kostet nichts! Und jetzt weiter.']),
   /* Fläche: der Platz links mit der Straße zu den Kutschen und der Stadt im Hintergrund, bis an den linken und unteren Bildrand (vor der Treppe) */
   /* Stück C von Blatt 2 (B11): Das linke Plakat hängt lose (abstehende Ecke im Raumbild ab blatt2_suche). Antippen öffnet die Nahansicht (Raum plakatwand);
      dort rollt das Kind das Plakat ein, der Notenfetzen fällt heraus, Pip stellt seine Frage und gibt ihn her (plakat_frage). Danach ist die Tafel leer. */
   {id:'plakat_lose',art:'ausgang',x:95,y:53,cap:'Plakat mit loser Ecke',darstellung:'platz',fuehrt:'Plakattafel',zeige:{wenn:['blatt2_suche'],nicht:['plakat_frage']},flaeche:[[88,40,102,67]],ziel:['plakatwand','nah'],
    hinweise:['P|Das linke Plakat hängt ein bisschen schief.','P|An dem Plakat links steht unten eine Ecke ab.','P|Sieh dir das linke Plakat einmal ganz aus der Nähe an.']},
   {id:'tafel',art:'ansehen',x:95,y:53,cap:'Leere Plakattafel',zeige:{wenn:['plakat_frage']},flaeche:[[88,40,102,67]],
    reaktionen:[{id:'leer',lines:['E|Die Tafel ist leer. Das Plakat steckt eingerollt in deiner Tasche.']}],
    sonst:[['E|Am leeren Brett kleben noch Reste vom Kleister.'],['P|Ob hier bald ein neues Plakat hängt?']]},
   {id:'strasse',art:'ausgang',x:22,y:62,cap:'Zurück in die Stadt',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[0,60,33,100]],sperrgrund:'P|Ohne Stadtplan verlaufen wir uns in der großen Stadt.',
    hinweise:['P|Das Theater ist groß, aber die Stadt ist noch größer.','P|Mit dem Stadtplan kommen wir überall hin.','P|Tipp links auf die Straße, dann öffnet sich der Stadtplan.']}]};
