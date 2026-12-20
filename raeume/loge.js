"use strict";
/* Raum loge („Loge“). Gehört zu Akt 4. */
RAEUME.loge={musik:'orchester',titel:'Loge',bild:'img/szenen/loge.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, in der Loge.','Lass uns im Zuschauerraum hinauf in die Loge gehen.'),massstab:1.2,zuschauen:{platz:[60,96]}, // Kind und Pip schauen von der Brüstung zu: kein Laufen, nur Rückenansicht (Ansicht: figuren.js)
  weg:[[14,93],[80,93],[146,93]], // geschätzt: der Boden liegt hinter der Brüstung
  eingaenge:{tuer:[70,93]},
  eintritt:[{wenn:['loge_frei'],nicht:['finale'],ort:'tsch_loge'}], // Akt 4: die Uraufführung beginnt
  orte:[
   {id:'tuer',art:'ausgang',x:12,y:92,cap:'Zurück in den Zuschauerraum',darstellung:'platz',fuehrt:'Zuschauerraum',flaeche:[[0,84,28,100]],ziel:['zuschauerraum','zur_loge']},
   {id:'tsch_loge',art:'gespraech',x:146,y:95,cap:'Tschaikowski',flaeche:[[130,82,160,100]],
    start:[{wenn:['akt4_ende'],knoten:'danach'},{wenn:['finale'],knoten:'zettel'},{knoten:'platz'}],
    knoten:{
     platz:{lines:['E|Die Uraufführung! Der Saal ist voll, die Lichter gehen aus. Du sitzt neben Tschaikowski in der Loge, Pip auf der Brüstung.','K|Psst! Ich sitze oben an der Kette des Kronleuchters. Von hier sieht man am besten!'],optionen:[
       {text:'Und was spielen sie?',weiter:'programm'}]},
     programm:{lines:['T|Hier ist der Programmzettel mit den acht Stücken, in der Reihenfolge des Balletts. Such dir aus, was du hören möchtest.','T|Auf der Bühne siehst du zu jedem Stück ein Zeichen. Tipp es an, dann spielt das Orchester.'],optionen:[
       {text:'Vorhang auf!',setzt:['finale'],ende:true}]},
     zettel:{lines:['T|Such dir ein Stück aus dem Programm aus. Alle acht Stücke gehören zu unserem Ballett.'],optionen:[
       {text:'Ich möchte noch etwas hören.',ende:true},
       {text:'Ist die Aufführung zu Ende?',weiter:'applaus'}]},
     applaus:{lines:['E|Der Vorhang fällt, und im Saal brandet Applaus auf. Tschaikowski steht auf und verbeugt sich.','T|Danke dir! Ohne dich gäbe es heute keine Musik. Acht Blätter, alle Tänze und eine heile Celesta!'],optionen:[
       {text:'Wie war es damals wirklich?',weiter:'echt'}]},
     echt:{lines:['T|Die wirkliche Uraufführung war im Dezember im Mariinski-Theater in Sankt Petersburg.','T|Heute führt man das Ballett vielerorts zur Weihnachtszeit auf.'],wissen:'urauffuehrung',
       verweis:['T|Die echte Uraufführung war im Dezember im Mariinski-Theater.'],optionen:[
       {text:'Ein schönes Ende!',weiter:'schluss'}]},
     schluss:{lines:['T|Jetzt ist das Abenteuer zu Ende, und du hast es möglich gemacht. Danke, dass du dabei warst!','P|Und das Notizbuch kann dir zeigen, was wir alles gefunden haben.'],wissen:'akt4',
       verweis:['T|Das Abenteuer ist zu Ende. Danke, dass du dabei warst!'],optionen:[
       {text:'Das war ein tolles Abenteuer!',setzt:['akt4_ende','spiel_ende'],akt_ende:4,ende:true}]},
     danach:{lines:['T|Schau dich ruhig noch einmal um. Du kannst alle Orte wieder besuchen und alle Stücke noch einmal hören.','T|Vielleicht findest du noch einen Nussknacker, den du bisher übersehen hast.'],optionen:[
       {text:'Das mache ich!',ende:true}]}}},
   /* Das Programm: acht Stücke in der Reihenfolge des Balletts (prog1 bis prog8), vorerst als Zeichen auf der Bühne; die Darstellung baut daraus später den Programmzettel */
   {id:'prog1',art:'hoeren',melodie:'ouverture',fassung:'orchester',flagge:'prog_gehoert:ouverture',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:104,y:44,cap:'1. Ouvertüre',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:ouverture']},lines:['E|Die Ouvertüre: Der Vorhang bleibt noch zu, und die Geigen wirbeln wie Schnee.']},
   {id:'prog2',art:'hoeren',melodie:'marsch',fassung:'orchester',flagge:'prog_gehoert:marsch',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:129,y:44,cap:'2. Marsch',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:marsch']},lines:['E|Der Marsch: Die Kinder marschieren auf der Weihnachtsfeier.']},
   {id:'prog3',art:'hoeren',melodie:'arabisch',fassung:'orchester',flagge:'prog_gehoert:arabisch',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:154,y:44,cap:'3. Arabischer Tanz',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:arabisch']},lines:['E|Der Arabische Tanz: langsam und geheimnisvoll, wie ein Schlaflied.']},
   {id:'prog4',art:'hoeren',melodie:'chinesisch',fassung:'orchester',flagge:'prog_gehoert:chinesisch',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:116,y:60,cap:'4. Chinesischer Tanz',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:chinesisch']},lines:['E|Der Chinesische Tanz: hoch und hüpfend.']},
   {id:'prog5',art:'hoeren',melodie:'trepak',fassung:'orchester',flagge:'prog_gehoert:trepak',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:141,y:60,cap:'5. Trepak',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:trepak']},lines:['E|Der Trepak: schnell, laut und stampfend, und am Schluss immer schneller.']},
   {id:'prog6',art:'hoeren',melodie:'rohrfloeten',fassung:'orchester',flagge:'prog_gehoert:rohrfloeten',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:104,y:76,cap:'6. Tanz der Rohrflöten',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:rohrfloeten']},lines:['E|Der Tanz der Rohrflöten: drei Flöten hüpfen wie kleine Vögel.']},
   {id:'prog7',art:'hoeren',melodie:'walzer',fassung:'orchester',flagge:'prog_gehoert:walzer',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:129,y:76,cap:'7. Blumenwalzer',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:walzer']},lines:['E|Der Blumenwalzer: eins, zwei, drei, weit und schwingend.']},
   {id:'prog8',art:'hoeren',melodie:'zuckerfee',fassung:'orchester',flagge:'prog_gehoert:zuckerfee',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:154,y:76,cap:'8. Tanz der Zuckerfee',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:zuckerfee']},lines:['E|Der Tanz der Zuckerfee: Die Celesta glitzert wie Zucker.']},
   {id:'kronleuchter_loge',art:'ansehen',x:73,y:12,cap:'Kronleuchter',flaeche:[[60,2,88,26]],
    reaktionen:[{id:'koenig',wenn:['koenig_eingeladen'],lines:['E|Oben an der Kette des Kronleuchters sitzt der Mäusekönig und winkt dir stolz zu.','K|Der Platz ist wirklich der beste! Danke für die Einladung.']},{id:'licht',lines:['E|Über dem Saal hängt ein riesiger Kronleuchter mit vielen Lampen.','P|Wer den wohl anzündet? Bestimmt jemand mit einer sehr langen Leiter.']}],
    sonst:[['E|Die Kristalle funkeln.']]}]};
