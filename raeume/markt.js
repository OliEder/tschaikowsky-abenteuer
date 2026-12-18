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

    /* Der Drehorgelspieler heißt Grischa (Entscheidung 18.12.2026). Stufen:
       1. Erster Kontakt (bis er die Flöte geschenkt hat, also bis das Kind für ihn gekurbelt hat): seine Bitte. Hat das Kind die Drehorgel schon selbst gedreht (kennt:marsch), erkennt er das.
          „Später“ ist möglich; das nächste Gespräch beginnt wieder mit der Bitte.
       2. Kurbeln (Knoten mit takt; das Taktspiel kommt aus der Ansicht), Dank, Flöte, er stellt sich vor (Name, Jahre auf dem Markt, Leute vom Theater kaufen Mandeln, auf Wunsch die Scharmanka).
          Das Kurbeln für ihn nennt den Namen des Marschs nicht und setzt weder kennt:marsch noch gehoert:marsch noch hat_gehoert: Die Namen erfährt das Kind nur an den Hören-Orten (Regel, getestet).
          Der Ort drehorgel bleibt darum der einzige Weg zum Namen; er ist immer da (zeige nicht auftrag3) und das Kind dreht dort selbst. Wer zuerst den Mann antippt, versäumt nichts, hört den Marsch aber erst dort.
          Wunsch an welt.js: eine Antwort, die einen Hören-Ort auslöst (dann könnte „Ja, gern!“ gleich zum Hören mit Namen führen).
       3. Danach (jeder Besuch): ein Gruß je nach Stand des Abenteuers (wieder1 bis wieder4), das Kind grüßt ihn mit Namen. Fragen und Erlebnisse stehen in zwei Sammelknoten (hub, erlebt).
          Gestellte Fragen und besprochene Erlebnisse verschwinden von selbst (welt.js: ein Knoten gilt als gehört, seine Antworten sind ausgeschöpft); gleichbleibend ist nur „Wie geht es Ihnen?“ (immer:true),
          damit der Sammelknoten nie eine schon gestellte Frage „der Form halber“ wiederholt. Keine Flagge für ein Erlebnis: Der Zeitraum steht in braucht und nicht (Flaggen der Akte).
       Nichts davon ist Voraussetzung für den Fortschritt; der Tipp zum Schloss (wissen:'tipp_gehilfe') ist Hilfe, die Flagge gelernt:tipp_gehilfe steht in keiner Bedingung.
       Die Frage nach dem Blatt steht erst im Knoten gehilfe (die Frage nach den Leuten vom Theater kommt zuerst) und verschwindet, sobald das Blatt vom Markt gefunden ist (zehn_uhr).
       Bewusst ohne eigene Flaggen (g_…): jede neue Flagge in einer Bedingung vergrößert den Suchlauf (mit g_theater 15666 statt 9686 Zustände). */
    start:[{wenn:['kennt:marsch'],nicht:['instrument:floete'],knoten:'bitte_orgel'},{nicht:['instrument:floete'],knoten:'bitte'},
      {wenn:['akt3_ende'],knoten:'wieder4'},{wenn:['akt2_ende'],knoten:'wieder3'},{wenn:['akt1_ende'],knoten:'wieder2'},{knoten:'wieder1'}],
    knoten:{
     bitte:{lines:['D|Hallo, du! Meine Finger sind vor Kälte ganz steif.','D|Kannst du für mich ein wenig an der Drehorgel kurbeln, schön gleichmäßig? Dann wärme ich mir die Hände.'],optionen:[
       {text:'Ja, gern!',weiter:'drehen'},
       {text:'Später vielleicht.',weiter:'spaeter'}]},
     bitte_orgel:{lines:['D|Du kannst ja schon die Kurbel drehen! Mir sind vor Kälte die Finger ganz steif.','D|Drehst du kurz für mich, schön gleichmäßig? Dann wärme ich mir die Hände.'],optionen:[
       {text:'Ja, gern!',weiter:'drehen'},
       {text:'Später vielleicht.',weiter:'spaeter'}]},
     spaeter:{lines:['D|Das ist in Ordnung. Ich puste mir so lange in die Hände.'],optionen:[
       {text:'Bis bald!',ende:true}]},
     drehen:{takt:{melodie:'marsch',fassung:'drehorgel'},lines:['E|Du drehst die Kurbel, ganz gleichmäßig: eins, zwei, drei, vier. Eine schwungvolle Melodie klingt über den Markt.','D|Genau im Takt! Jetzt sind meine Finger wieder warm.'],optionen:[
       {text:'Gern geschehen!',setzt:['instrument:floete'],gibt:'floete',weiter:'geschenk'}]},
     geschenk:{zeigt:'tasche',lines:['D|Zum Dank schenke ich dir meine alte Flöte. Die habe ich als Junge gespielt, sie klingt hell wie ein Vogel.','P|Eine Flöte! Sie steckt in deiner Tasche: Nimm sie in die Hand, dann kannst du deine Melodien spielen.'],optionen:[
       {text:'Vielen Dank!',weiter:'vorstellung'}]},
     vorstellung:{lines:['D|Ich heiße übrigens Grischa, und ich stehe schon viele Jahre auf diesem Markt.','D|Viele Leute vom Theater kaufen bei mir Mandeln.'],optionen:[
       {text:'Freut mich, Grischa!',weiter:'hub'},
       {text:'Wie heißt Ihre Drehorgel, Grischa?',weiter:'scharmanka'}]},
     scharmanka:{lines:['D|Das ist eine Scharmanka. So heißt die Drehorgel bei uns in Russland.','D|Das Wort kommt von einem alten deutschen Lied, „Scharmante Katharine“.'],optionen:[ // Herkunft: Fasmer (russisches Wörterbuch) und ru.wikipedia.org/wiki/Шарманка
       {text:'Und die Melodie, Grischa?',weiter:'walze'},
       {text:'Danke, Grischa!',weiter:'hub'}]},
     walze:{lines:['D|Die Walze mit der Ballettmelodie ist ganz neu.','D|Die Stadt kennt sie seit dem Konzert im Frühjahr.'],optionen:[
       {text:'Danke, Grischa!',weiter:'hub'}]},
     wieder1:{lines:['D|Da bist du ja wieder! Kalt heute, was?'],optionen:[{text:'Guten Tag, Grischa!',weiter:'hub'},{text:'Bis bald, Grischa!',ende:true}]},
     wieder2:{lines:['D|Na, wen haben wir denn da? Schön, dich zu sehen!'],optionen:[{text:'Guten Tag, Grischa!',weiter:'hub'},{text:'Bis bald, Grischa!',ende:true}]},
     wieder3:{lines:['D|Guten Tag! Du siehst heute aus, als hättest du viel erlebt.'],optionen:[{text:'Guten Tag, Grischa!',weiter:'hub'},{text:'Bis bald, Grischa!',ende:true}]},
     wieder4:{lines:['D|Guten Tag! In der ganzen Stadt liegt etwas in der Luft.'],optionen:[{text:'Guten Tag, Grischa!',weiter:'hub'},{text:'Bis bald, Grischa!',ende:true}]},
     hub:{lines:['D|Was gibt es denn?'],optionen:[
       {text:'Kennen Sie jemanden vom Theater, Grischa?',weiter:'gehilfe'},
       {text:'Ich habe etwas erlebt, Grischa.',braucht:['tsch_blatt1'],weiter:'erlebt'},
       {text:'Wie geht es Ihnen, Grischa?',immer:true,weiter:'sonst'}]},
     gehilfe:{lines:['D|Tschaikowskis Gehilfe kauft bei mir oft Mandeln. Er klagt, dass er sich keine Zahlen merken kann.','D|Darum nimmt er für seine Schlösser Zahlen, die er vor Augen hat. Zu Hause die Hausnummer, im Büro eine, die man sieht, sobald man hereinkommt.'],wissen:'tipp_gehilfe', // der Tipp zum Schloss ist Hilfe, keine Voraussetzung
       verweis:['D|Den Gehilfen kennst du schon von mir. Steht bestimmt in deinem Notizbuch!'],optionen:[
       {text:'Haben Sie hier auch Papier gesehen, Grischa?',nicht:['zehn_uhr'],weiter:'blatt'},
       {text:'Danke für den Tipp!',ende:true},
       {text:'Noch etwas, Grischa.',weiter:'hub'}]},
     blatt:{lines:['D|Papier? Heute Morgen flog ein Blatt über den Platz.','D|Es blieb bei einem Stand mit Laternen hängen.'],optionen:[ // eine Richtung, nicht die Stelle (Pips dritte Stufe am Marktstand verweist hierher)
       {text:'Danke, Grischa!',ende:true},
       {text:'Noch etwas, Grischa.',weiter:'hub'}]},
     sonst:{lines:['D|Danke, gut! Solange ich die Kurbel drehen kann, ist mir warm.'],optionen:[
       {text:'Bis bald, Grischa!',ende:true},
       {text:'Noch etwas, Grischa.',weiter:'hub'}]},
     erlebt:{lines:['D|Erzähl! Was hast du denn erlebt?'],optionen:[ // Zeiträume nach den Flaggen der Akte; jedes Erlebnis wird einmal besprochen (gehört), keine Flagge
       {text:'Ich war bei Tschaikowski, Grischa.',braucht:['tsch_blatt1'],nicht:['akt2_ende'],weiter:'t_tsch'},
       {text:'Haben Sie eine neue Walze, Grischa?',braucht:['auftrag3'],nicht:['akt3_ende'],weiter:'t_walze'},
       {text:'Bald ist die große Aufführung, Grischa.',braucht:['auftrag4'],nicht:['akt4_ende'],weiter:'t_auffuehrung'},
       {text:'Ach, nichts Besonderes.',ende:true}]},
     t_tsch:{lines:['D|Beim großen Tschaikowski! Und, war er freundlich zu dir?'],optionen:[
       {text:'Sehr freundlich!',weiter:'t_tsch_r'},
       {text:'Er hatte viel zu tun.',weiter:'t_tsch_r'}]},
     t_tsch_r:{lines:['D|Große Künstler sind oft mit den Gedanken woanders. Aber ihre Musik wärmt uns alle.'],optionen:[
       {text:'Danke, Grischa!',ende:true}]},
     t_walze:{lines:['D|Ja, die Walze mit dem Trepak! Kennst du den Tanz schon?'],optionen:[
       {text:'Ja, aus dem Ballettsaal!',weiter:'t_walze_r'},
       {text:'Noch nicht richtig.',weiter:'t_walze_r'}]},
     t_walze_r:{lines:['D|Dann hör ihn dir an der Drehorgel an! Bei diesem Tanz möchte man gleich mitstampfen.'],optionen:[
       {text:'Danke, Grischa!',ende:true}]},
     t_auffuehrung:{lines:['D|Ich weiß, die ganze Stadt spricht davon! Wirst du dabei sein?'],optionen:[
       {text:'Ich hoffe es sehr!',weiter:'t_auffuehrung_r'},
       {text:'Ich helfe hinter der Bühne.',weiter:'t_auffuehrung_r'}]},
     t_auffuehrung_r:{lines:['D|Dann wird es ein großer Abend für dich. Ich wünsche dir viel Freude!'],optionen:[
       {text:'Danke, Grischa!',ende:true}]}}},
   nuss(31,59,{art:'wissen',id:'iolanta'},['E|Zwischen den Waren eines Standes steht ein winziger Nussknacker. Er flüstert: Vor dem Ballett spielt man die Oper „Iolanta“.','P|Ein Fund für dein Notizbuch! Und jetzt weiter mit den Notenblättern.']),
   /* Fläche: die beiden Schilder und der Pfahl des Wegweisers, die Gasse zwischen den Buden in die Stadt hinein, das Pflaster am unteren Bildrand */
   {id:'wegweiser',art:'ausgang',x:81,y:25,cap:'Wegweiser',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[70,13,92,30],[79,30,86,76],[6,91,66,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Der Markt ist schön, aber hier finden wir nicht alles.','P|Der Wegweiser zeigt in zwei Richtungen. Und die Stadt ist größer als dieser Platz.','P|Denk an den Stadtplan von Tschaikowski! Am Wegweiser kannst du ihn aufschlagen.']}]};
