"use strict";
/* Raum markt („Weihnachtsmarkt“). Gehört zu Akt 1; enthält auch Orte aus Akt 3. */
RAEUME.markt={titel:'Weihnachtsmarkt',bild:'img/szenen/markt.jpg',fertig:false,weiter:weiter('Ich glaube, es geht auf dem Weihnachtsmarkt weiter.','Lass uns zum Weihnachtsmarkt gehen und uns dort noch einmal genau umsehen.'),massstab:1.1,snow:18,
  weg:[[10,88],[80,88],[150,88]],
  eingaenge:{start:[58,88]},
  orte:[
   {id:'hebel',art:'ansehen',x:134,y:63,cap:'Nussknacker',
    reaktionen:[{id:'knack',lines:[ // ein Spaß ohne Fortschritt: Pip stellt sich in der Anfangsszene vor
      'E|Neben einem Stand steht ein großer, geschnitzter Nussknacker. Du drückst den Hebel in seinem Rücken. Knack!',
      'P|Huch! Mit dem lege ich mich lieber nicht an. Der knackt sogar Mäuse!']}],
    sonst:[['E|Knack! Der Nussknacker beißt auf eine Nuss, die gar nicht da ist.'],['E|Der Nussknacker schaut grimmig. Das gehört zu seinem Beruf.']]},
   {id:'stand',art:'gegenstand',x:104,y:69,cap:'Marktstand',gibt:'blatt_a',flagge:'zehn_uhr',nachFund:[{nicht:['tasche_erklaert'],setzt:['tasche_erklaert'],lines:['P|Das stecken wir in deine Tasche. Willst du etwas benutzen, nimm es in die Hand und tipp dann dorthin, wo es helfen soll.']},{hat:['blatt_b'],lines:['P|Moment! Das sieht aus wie ein Gegenstück zu deinem anderen Stück. Ob die beiden zusammenpassen?']}],lines:[ // zehn_uhr öffnet die Bürotür im Foyer
     'E|Unter dem Stand liegt ein halbes Notenblatt. Es ist in der Mitte abgerissen.',
     'P|Das war bestimmt der Mäusekönig! Heb es gut auf, jedes Stück zählt.',
     'E|Irgendwo schlägt die Turmuhr zehn.',
     'P|Zehn Uhr! Jetzt ist das Büro im Theater offen.'],
    hinweise:['P|Hier gibt es viel zu sehen. Was fällt dir an den Ständen auf?','P|Unter einem der Stände liegt etwas, das nicht dorthin gehört.','P|Der Drehorgelspieler sieht den ganzen Tag, was auf dem Markt passiert. Frag ihn doch mal!']},
   {id:'drehorgel',art:'hoeren',melodie:'marsch',fassung:'drehorgel',nennt:true,flagge:'hat_gehoert',x:65,y:66,zeige:{nicht:['auftrag3']},cap:'Drehorgel',e:'🎶',lines:[ // nennt: hier erfährt das Kind den Namen (kennt:marsch)
     'E|Du drehst die Kurbel der Drehorgel. Eine schwungvolle Melodie klingt über den Markt.',
     'D|Das ist der Marsch aus dem neuen Ballett! Schreib dir die Noten ruhig auf.']},
   /* Akt 3: eine neue Walze, der Trepak (Blatt 7 in Akt 4; hier nur zum Hören) */
   {id:'drehorgel_trepak',akt:3,art:'hoeren',melodie:'trepak',fassung:'drehorgel',nennt:true,flagge:'hat_gehoert',x:65,y:66,zeige:{wenn:['auftrag3']},cap:'Drehorgel',e:'🎶',lines:[
     'E|Der Drehorgelspieler hat eine neue Walze eingelegt. Den wilden, schnellen Tanz kennst du schon aus dem Ballettsaal.',
     'D|Der Trepak, ein russischer Tanz! In vielen Aufführungen tanzen dazu die Zuckerstangen.']},
   {id:'spieler',art:'gespraech',x:45,y:76,cap:'Drehorgelspieler',flaeche:[[40,55,52,83]], // er ist ins Marktbild gemalt (links an der Orgel), keine eigene Figur im Raum; die Fläche liegt über ihm
    
    /* Melodieinstrumente bekommt das Kind von Menschen: Hat es die Drehorgel gehört, bittet er ums Drehen und schenkt danach die Flöte (freiwillig, früh,
       unabhängig vom Zehn-Uhr-Tor und vom Tipp zum Schloss). takt: hier darf die Ansicht später das Taktspiel zeigen, bis dahin spielt sie den Marsch. */
    start:[{wenn:['kennt:marsch'],nicht:['instrument:floete'],knoten:'bitte'},{knoten:'hallo'}],
    knoten:{ // der Tipp zum Schloss ist Hilfe, keine Voraussetzung: gelernt:tipp_gehilfe steht in keiner Bedingung
     bitte:{lines:['D|Du kannst ja schon die Kurbel drehen! Mir sind vor Kälte die Finger ganz steif.','D|Drehst du kurz für mich, schön gleichmäßig? Dann wärme ich mir die Hände.'],optionen:[
       {text:'Ja, gern!',weiter:'drehen'},
       {text:'Später vielleicht.',weiter:'hallo'}]},
     drehen:{takt:{melodie:'marsch',fassung:'drehorgel'},lines:['E|Du drehst die Kurbel, ganz gleichmäßig: eins, zwei, eins, zwei. Der Marsch klingt über den Markt.','D|Genau im Takt! Jetzt sind meine Finger wieder warm.'],optionen:[
       {text:'Gern geschehen!',setzt:['instrument:floete'],gibt:'floete',weiter:'geschenk'}]},
     geschenk:{zeigt:'tasche',lines:['D|Zum Dank schenke ich dir meine alte Flöte. Die habe ich als Junge gespielt, sie klingt hell wie ein Vogel.','P|Eine Flöte! Sie steckt in deiner Tasche. Nimm sie in die Hand, dann kannst du deine Melodien spielen.'],optionen:[
       {text:'Vielen Dank!',ende:true}]},
     hallo:{lines:['D|Guten Tag! Kalt heute, was? Da helfen nur Musik und gebrannte Mandeln.'],optionen:[
       {text:'Spielen Sie etwas?',weiter:'spielen'},
       {text:'Haben Sie hier Papier gesehen?',weiter:'blatt'},
       {text:'Kennen Sie jemanden vom Theater?',weiter:'gehilfe'},
       {text:'Frohe Weihnachten!',ende:true}]},
     spielen:{lines:['D|Dreh ruhig selbst an der Kurbel! Die Melodie stammt aus dem neuen Ballett.','D|Im Frühjahr hat man sie schon im Konzert gespielt. Jetzt summt sie die halbe Stadt.'],optionen:[
       {text:'Danke!',ende:true}]},
     blatt:{lines:['D|Papier? Heute Morgen flog ein Blatt über den Platz.','D|Es blieb bei einem Stand mit Laternen hängen.'],optionen:[ // eine Richtung, nicht die Stelle (Pips dritte Stufe am Marktstand verweist hierher)
       {text:'Danke!',ende:true}]},
     gehilfe:{lines:['D|Tschaikowskis Gehilfe kauft bei mir oft Mandeln. Er klagt, dass er sich keine Zahlen merken kann.','D|Darum nimmt er für seine Schlösser Zahlen, die er vor Augen hat. Zu Hause die Hausnummer, im Büro eine, die man sieht, sobald man hereinkommt.'],wissen:'tipp_gehilfe',
       verweis:['D|Den Gehilfen? Von dem habe ich dir schon erzählt. Steht bestimmt in deinem Notizbuch!'],optionen:[
       {text:'Danke für den Tipp!',ende:true}]}}},
   nuss(31,59,{art:'wissen',id:'striezelmarkt'},['E|Zwischen den Waren eines Standes steht ein winziger Nussknacker. Er flüstert: Den Dresdner Striezelmarkt gab es schon 1434.','P|Ein Fund für dein Notizbuch! Und jetzt weiter mit den Notenblättern.']),
   /* Fläche: die beiden Schilder und der Pfahl des Wegweisers, die Gasse zwischen den Buden in die Stadt hinein, das Pflaster am unteren Bildrand */
   {id:'wegweiser',art:'ausgang',x:81,y:25,cap:'Wegweiser',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[70,13,92,30],[79,30,86,76],[6,91,66,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Der Markt ist schön, aber hier finden wir nicht alles.','P|Der Wegweiser zeigt in zwei Richtungen. Und die Stadt ist größer als dieser Platz.','P|Denk an den Stadtplan von Tschaikowski! Am Wegweiser kannst du ihn aufschlagen.']}]};
