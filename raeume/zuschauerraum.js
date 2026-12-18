"use strict";
/* Raum zuschauerraum („Zuschauerraum“). Gehört zu Akt 2; enthält auch Orte aus Akt 4. */
RAEUME.zuschauerraum={musik:'orchester',titel:'Zuschauerraum',bild:'img/szenen/zuschauerraum.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, im Zuschauerraum.','Lass uns in den Zuschauerraum gehen und uns dort noch einmal genau umsehen.'),massstab:0.85,
  /* Probe mit Bühnenbild: solange die Kulissen stehen und Akt 2 läuft, ist der Vorhang offen (Festsaal auf der Bühne) */
  bilder:[{wenn:['buehnenbild_steht'],nicht:['akt2_ende'],bild:'img/szenen/zuschauerraum-probe.jpg'},{wenn:['finale'],bild:'img/szenen/zuschauerraum-probe.jpg'}], // Akt 4: im Finale ist der Vorhang auf (das Finale selbst spielt in der Loge)
  weg:[[68,95],[80,95],[80,80]], // auf dem Läufer: unten ein kurzes Stück quer (zur Tür), dann der Mittelgang hinauf zur Bühne (Läufer bei y 95 etwa x 62 bis 97, bei y 80 etwa x 71 bis 88); Pip folgt dem Kind schräg dahinter (ansicht/figuren.js)
  tiefe:{gang:[[80,95],[80,80]],yUnten:95,massUnten:0.85,yOben:80,massOben:0.6}, // B19: der Mittelgang führt von unten nach oben zur Bühne, dabei werden Kind und Pip kleiner (Rückansicht)
  eingaenge:{tuer:[80,95],graben:[80,95],buehne:[80,95],zur_loge:[80,95]},
  // links im Mittelgang, damit Kind und Pip den Graben vorn nicht verdecken
  orte:[
   {id:'tuer',art:'ausgang',x:12,y:92,cap:'Zurück ins Foyer',darstellung:'platz',fuehrt:'Foyer',flaeche:[[0,84,28,100]],ziel:['foyer','zuschauerraum']},
   {id:'graben',art:'ausgang',x:57,y:73,cap:'Hinunter in den Orchestergraben',darstellung:'platz',fuehrt:'Orchestergraben',flaeche:[[54,70,106,77]],ziel:['orchestergraben','treppe']},
   {id:'vorhang',art:'ansehen',x:80,y:52,cap:'Vorhang',flaeche:[[57,35,103,68]],zeige:{nicht:['buehnenbild_steht']},
    reaktionen:[{id:'zu',lines:['E|Der blaue Vorhang ist zu. Dahinter liegt die Bühne.','P|Wenn er aufgeht, beginnt das Ballett!']}],
    sonst:[['E|Goldene Fransen hängen am Vorhang.'],['P|Ich würde so gern einmal dahinter schauen.']]},
   /* Stück B von Blatt 4: die Probe mit Bühnenbild, zwei Ausschnitte nacheinander, den Wechsel beschreiben (der Dirigent schickt das Kind hier hinauf) */
   {id:'probe2',art:'raetsel',x:80,y:52,cap:'Bühne',flaeche:[[57,35,103,68]],zeige:{wenn:['buehnenbild_steht'],nicht:['akt3_ende']},braucht:['kennt:rohrfloeten','kennt:marsch'],gibt:'blatt4_b',
    sperrgrund:'E|Auf der Bühne steht schon das Bühnenbild, aber die Probe hat noch nicht begonnen. Unten im Orchestergraben proben erst die Flöten.',
    nachFund:[{hat:['blatt4_a'],ohne:['blatt4_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt4_c'],ohne:['blatt4_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt4_a','blatt4_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Das Orchester spielt erst ein Stück vom Weihnachtsfest, dann eins aus dem Reich der Süßigkeiten. Wie verändert sich die Musik?',
     a:['Erst laut und kräftig, dann leicht und hoch','Erst leicht und hoch, dann laut und kräftig','Sie bleibt gleich'],
     klaenge:[{melodie:'marsch',fassung:'orchester'},{melodie:'rohrfloeten',fassung:'orchester'}],
     why:'G|Hör noch einmal: Der Marsch stampft kräftig, dann hüpfen die Flöten leicht und hoch.'},
    nach:['G|Genau, ein richtiger Stimmungswechsel! Das ruft dir der Dirigent von unten zu.','G|Übrigens: Das hier lag in meinem falschen Notenstapel. Gehört es zu Tschaikowskis Blättern?'],
    hinweise:['P|Der Vorhang ist offen, jetzt wird mit dem Bühnenbild geprobt.','P|Erst klingt die Musik so, dann ganz anders. Wie genau?','P|Erst klingt es laut und kräftig, dann leicht und hoch. Sag das dem Dirigenten.']},
   /* Akt 4: zur Probebühne und zur Uraufführung */
   {id:'buehnentreppe',akt:4,art:'ausgang',x:140,y:72,cap:'Hinauf auf die Probebühne',darstellung:'platz',fuehrt:'Probebühne',flaeche:[[132,68,150,80]],zeige:{wenn:['akt3_ende']},ziel:['probebuehne','saal']},
   {id:'zur_loge',akt:4,art:'ausgang',x:132,y:50,cap:'Hinauf in die Loge',darstellung:'platz',fuehrt:'Loge',flaeche:[[122,40,146,66]],zeige:{wenn:['loge_frei']},ziel:['loge','tuer']},
   {id:'kronleuchter',art:'ansehen',x:80,y:12,cap:'Kronleuchter',flaeche:[[66,6,94,28]],
    reaktionen:[{id:'koenig',wenn:['koenig_eingeladen'],lines:['E|Oben an der Kette des Kronleuchters sitzt der Mäusekönig und winkt dir stolz zu.','K|Der Platz ist wirklich der beste! Danke für die Einladung.']},{id:'licht',lines:['E|Über dem Saal hängt ein riesiger Kronleuchter mit vielen Kerzen.','P|Wer den wohl anzündet? Bestimmt jemand mit einer sehr langen Leiter.']}],
    sonst:[['E|Die Kristalle funkeln.'],['E|Ganz still ist es im leeren Saal.']]},
   nuss(30,45,{art:'wissen',id:'raenge'},['E|Auf einem Rang sitzt ein winziger Nussknacker. Er flüstert: Die Plätze liegen in Rängen übereinander, damit alle auf die Bühne sehen.','P|Und ich sehe alles von ganz unten! Jetzt weiter.'])]};
