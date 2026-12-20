"use strict";
/* Raum markt („Christbaummarkt“). Gehört zu Akt 1; enthält auch Orte aus Akt 3. */
RAEUME.markt={titel:'Christbaummarkt',bild:'img/szenen/markt.jpg',fertig:false,weiter:weiter('Ich glaube, es geht auf dem Christbaummarkt weiter.','Lass uns zum Christbaummarkt gehen und uns dort noch einmal genau umsehen.'),massstab:1.1,snow:18,
  weg:[[10,88],[80,88],[150,88]],
  eingaenge:{start:[58,88]},
  orte:[
   {id:'hebel',art:'ansehen',x:134,y:63,cap:'Nussknacker',
    reaktionen:[{id:'knack',lines:[ // ein Spaß ohne Fortschritt: Pip stellt sich in der Anfangsszene vor
      'E|Neben einem Stand steht ein großer, geschnitzter Nussknacker. Du drückst den Hebel in seinem Rücken. Knack!',
      'P|Huch! Mit dem lege ich mich lieber nicht an. Der knackt sogar Mäuse!']}],
    sonst:[['E|Knack! Der Nussknacker beißt auf eine Nuss, die gar nicht da ist.'],['E|Der Nussknacker schaut grimmig. Das gehört zu seinem Beruf.']]},
   {id:'stand',art:'gegenstand',x:104,y:69,cap:'Marktstand',gibt:'blatt_a',flagge:'zehn_uhr',nachFund:[{nicht:['tasche_erklaert'],setzt:['tasche_erklaert'],lines:['P|Das stecken wir in deine Tasche. Willst du etwas benutzen, nimm es in die Hand und tipp dann dorthin, wo es helfen soll.']},{hat:['blatt_b'],lines:['P|Moment! Das sieht aus wie ein Gegenstück zu deinem anderen Stück. Ob die beiden zusammenpassen?']},{wenn:['pip_da'],lines:['E|Irgendwo schlägt die Turmuhr zehn.','P|Zehn Uhr! Jetzt ist das Büro im Theater offen.']}],lines:[ // zehn_uhr öffnet die Bürotür im Foyer; Turmuhr und Zehn Uhr kommen zuletzt (G7)
     'E|Unter dem Stand liegt ein halbes Notenblatt. Es ist in der Mitte abgerissen.',
     'P|Das war bestimmt der Mäusekönig!'],
    hinweise:['P|Hier gibt es viel zu sehen. Was fällt dir an den Ständen auf?','P|Unter einem der Stände liegt etwas, das nicht dorthin gehört.','P|Der Drehorgelspieler sieht den ganzen Tag, was auf dem Markt passiert. Frag ihn doch mal!']},
   {id:'drehorgel',art:'hoeren',melodie:'marsch',fassung:'drehorgel',nennt:true,flagge:'hat_gehoert',x:65,y:66,zeige:{nicht:['auftrag3']},cap:'Drehorgel',e:'🎶',lines:[ // nennt: hier erfährt das Kind den Namen (kennt:marsch); Grischa spricht selbst und lädt zum Gespräch ein (Entscheidung 20.12.2026, Nr. 4)
     'D|Na, du? Das ist der Marsch aus dem neuen Ballett! Schreib dir die Noten ruhig auf.',
     'D|Und komm danach gern auf ein Wort zu mir!']},
   /* Akt 3: eine neue Walze, der Trepak (Blatt 7 in Akt 4; hier nur zum Hören) */
   {id:'drehorgel_trepak',akt:3,art:'hoeren',melodie:'trepak',fassung:'drehorgel',nennt:true,flagge:'hat_gehoert',x:65,y:66,zeige:{wenn:['auftrag3']},cap:'Drehorgel',e:'🎶',lines:[
     'D|Ich habe eine neue Walze eingelegt! Hör, wie wild und schnell die Melodie ist.',
     'D|Der Trepak, ein russischer Tanz! Bei uns tanzt man ihn schnell und kräftig.']},
   {id:'spieler',art:'gespraech',x:45,y:76,cap:'Drehorgelspieler',flaeche:[[40,55,52,83]], // er ist ins Marktbild gemalt (links an der Orgel), keine eigene Figur im Raum; die Fläche liegt über ihm

    /* Der Drehorgelspieler heißt Grischa (Entscheidungen 18.12.2026). Er duzt das Kind, das Kind siezt ihn und nennt ihn beim Vornamen (nicht in jeder Antwort).
       Stufen:
       1. Erster Kontakt (bis er die Flöte geschenkt hat, also bis das Kind für ihn gekurbelt hat): seine Bitte. Hat das Kind die Drehorgel schon selbst gedreht (kennt:marsch), erkennt er das.
          „Später“ ist möglich; das nächste Gespräch beginnt wieder mit der Bitte.
       2. Kurbeln: Knoten drehen (Aufforderung mit dem Taktknopf der Ansicht, takt), erst danach lob (sein Lob) und geschenk (Flöte), dann vorstellung (Name, Jahre auf dem Markt, Leute vom Theater kaufen Mandeln),
          auf Wunsch scharmanka und walze. Das Kurbeln für ihn nennt den Namen des Marschs nicht und setzt weder kennt:marsch noch gehoert:marsch noch hat_gehoert: Die Namen erfährt das Kind nur an den Hören-Orten
          (Regel, getestet). Der Ort drehorgel bleibt der einzige Weg zum Namen; er ist immer da (zeige nicht auftrag3). Wunsch an welt.js: eine Antwort, die einen Hören-Ort auslöst.
       3. Spätere Besuche: Er grüßt je nach Stand (wieder1 bis wieder5: vor dem ersten ganzen Blatt, ab blatt_ganz, ab akt2_ende, ab akt3_ende, ab akt4_ende). Die Antworten des Kindes greifen genau seinen Satz auf
          und führen ins Thema; jede Begrüßung hat „Ich muss gleich weiter“ (immer:true, ersetzt die frühere Dauerfrage und verhindert, dass der Knoten eine schon gestellte Frage „der Form halber“ wiederholt).
          Besprochene Themen verschwinden von selbst (welt.js: ein Knoten gilt als gehört, seine Antworten sind ausgeschöpft).
          Die Frage nach den Leuten vom Theater (Tipp zum Gehilfen) gibt es nur, solange der Tipp nicht gehört ist (nicht gelernt:tipp_gehilfe) und das Schloss im Büro nicht offen ist (nicht geklaert:jahr1892):
          aus „Wohin so eilig?“ (eilig), aus der Vorstellung und als Antwort auf den Satz jeder späteren Begrüßung („Ich suche jemanden vom Theater“). Der Knoten gehilfe hat keinen verweis: Die Wahl ist nach dem
          Tipp weg, der Verweis könnte nie erscheinen, und Grischa sagt dem Kind nie, dass es etwas schon weiß. Die Frage nach dem Papier steht in der Vorstellung, in der ersten Begrüßung (wieder1) und in eilig (Auftraggeber 21.12.2026: Man muss ihn direkt fragen können, Pips dritter Hinweis am Marktstand schickt das Kind zu ihm), nur solange das Blatt vom Markt nicht gefunden ist (nicht zehn_uhr),
          und verschwindet, sobald sie einmal beantwortet ist.
          Zustände im Suchlauf: gelernt:tipp_gehilfe und geklaert:jahr1892 stehen jetzt in Bedingungen (Entscheidung 18.12.2026: lieber mehr Zustände als eine Frage, deren Antwort das Kind kennt): 9686 auf 19370. Eine eigene Flagge für die erste Nachfrage (g_nachfrage) brächte 29054 und braucht einen Eintrag in tools/drehbuch.js (Merkzeichen).
       Nichts davon ist Voraussetzung für den Fortschritt; der Tipp zum Schloss (wissen:'tipp_gehilfe') ist Hilfe. */
    start:[{wenn:['kennt:marsch'],nicht:['instrument:floete'],knoten:'bitte_orgel'},
      {nicht:['instrument:floete'],knoten:'bitte'},
      {wenn:['zehn_uhr'],nicht:['zehn_uhr'],knoten:'blatt2'},
      {wenn:['zehn_uhr'],nicht:['zehn_uhr'],knoten:'tipp3'}, // blatt2 und tipp3 sind nie gewählte start-Einträge: welt.js zählt einen Start-Knoten als ausgeschöpft, darum verschwinden die Papierfrage und die erste Nachfrage zum Schloss nach der Auskunft; die weitere Nachfrage gibt es nur unmittelbar danach
      {wenn:['akt4_ende'],knoten:'wieder5'},
      {wenn:['akt3_ende'],knoten:'wieder4'},
      {wenn:['akt2_ende'],knoten:'wieder3'},
      {wenn:['blatt_ganz','gelernt:tipp_gehilfe'],nicht:['geklaert:jahr1892'],knoten:'wieder2_b'},
      {wenn:['blatt_ganz'],nicht:['gelernt:tipp_gehilfe','geklaert:jahr1892'],knoten:'wieder2_a'},
      {wenn:['blatt_ganz'],knoten:'wieder2_c'},
      {wenn:['gelernt:tipp_gehilfe'],nicht:['geklaert:jahr1892'],knoten:'wieder1_b'},
      {nicht:['gelernt:tipp_gehilfe','geklaert:jahr1892'],knoten:'wieder1_a'},
      {knoten:'wieder1_c'}],
    knoten:{
     bitte:{lines:['D|Hallo, du! Meine Finger sind vor Kälte ganz steif.','D|Kannst du für mich ein wenig an der Drehorgel kurbeln, schön gleichmäßig? Dann wärme ich mir die Hände.'],optionen:[
       {text:'Ja, gern!',weiter:'drehen'},
       {text:'Später vielleicht.',weiter:'spaeter'}]},
     bitte_orgel:{lines:['D|Du kannst ja schon die Kurbel drehen! Mir sind vor Kälte die Finger ganz steif.','D|Drehst du kurz für mich, schön gleichmäßig? Dann wärme ich mir die Hände.'],optionen:[
       {text:'Ja, gern!',weiter:'drehen'},
       {text:'Später vielleicht.',weiter:'spaeter'}]},
     spaeter:{lines:['D|Das ist in Ordnung. Ich puste mir so lange in die Hände.'],optionen:[
       {text:'Bis bald!',ende:true}]},
     drehen:{takt:{melodie:'marsch',fassung:'drehorgel'},lines:['D|Nimm die Kurbel in die Hand und dreh ganz gleichmäßig. Ich zähle mit: eins, zwei, drei, vier!','D|Ha, so klingt der Markt gleich fröhlicher!'],optionen:[ // der Taktknopf der Ansicht gehört zu diesem Knoten: erst kurbeln, danach das Lob
       {text:'Geschafft!',weiter:'lob'}]},
     lob:{lines:['D|Genau im Takt! Jetzt sind meine Finger wieder warm.'],optionen:[
       {text:'Gern geschehen!',setzt:['instrument:floete'],gibt:'floete',weiter:'geschenk'}]},
     geschenk:{zeigt:'tasche',lines:['D|Zum Dank schenke ich dir meine alte Flöte. Die habe ich als Junge gespielt, sie klingt hell wie ein Vogel.','P|Eine Flöte! Sie steckt in deiner Tasche: Nimm sie in die Hand, dann kannst du deine Melodien spielen.'],optionen:[
       {text:'Vielen Dank!',weiter:'vorstellung'}]},
     vorstellung:{lines:['D|Ich heiße übrigens Grischa, und ich stehe schon viele Jahre auf diesem Markt.','D|Viele Leute vom Theater kaufen bei mir Mandeln.'],optionen:[
       {text:'Kennen Sie jemanden vom Theater, Grischa?',nicht:['gelernt:tipp_gehilfe','geklaert:jahr1892'],weiter:'gehilfe'},
       {text:'Haben Sie hier Papier gesehen, Grischa?',nicht:['zehn_uhr'],weiter:'blatt'},
       {text:'Wie heißt Ihre Drehorgel?',weiter:'scharmanka'},
       {text:'Freut mich, Grischa!',ende:true}]},
     scharmanka:{lines:['D|Das ist eine Scharmanka. So heißt die Drehorgel bei uns in Russland.','D|Das Wort kommt von einem alten deutschen Lied, „Scharmante Katharine“.'],optionen:[ // Herkunft: Fasmer (russisches Wörterbuch) und ru.wikipedia.org/wiki/Шарманка
       {text:'Und die Melodie, Grischa?',weiter:'walze'},
       {text:'Danke, Grischa!',ende:true}]},
     walze:{lines:['D|In meiner Drehorgel steckt eine Walze mit kleinen Stiften, die spielt die Melodie.','D|Diese Walze mit der Ballettmelodie ist ganz neu.'],optionen:[
       {text:'Danke, Grischa!',ende:true}]},
     /* Spätere Besuche: Grüße und die Antworten des Kindes, die seinen Satz aufgreifen. Grüße vor und nach dem Schloss: wieder1 und wieder2 gibt es in vier Fassungen nach dem Zustand von Tipp und Schloss
        (a: Tipp fehlt, Schloss zu; b: Tipp gehört, Schloss zu; c: Schloss offen). Ab Akt 2 ist das Schloss immer offen (geprüft), dort gibt es nur eine Fassung. */
     wieder1_a:{lines:['D|Da bist du ja wieder! Kalt heute, was?'],optionen:[
       {text:'Und wie! Sind Ihre Finger wieder warm, Grischa?',weiter:'finger'},
       {text:'Mir ist warm, ich bin den ganzen Weg gerannt.',weiter:'eilig_a'},
       {text:'Haben Sie hier Papier gesehen, Grischa?',nicht:['zehn_uhr'],weiter:'blatt'},
       {text:'Ich muss gleich weiter. Bleiben Sie schön warm, Grischa!',immer:true,weiter:'weiter1'}]},
     wieder1_b:{lines:['D|Da bist du ja wieder! Kalt heute, was?'],optionen:[
       {text:'Und wie! Sind Ihre Finger wieder warm, Grischa?',weiter:'finger'},
       {text:'Mir ist warm, ich bin den ganzen Weg gerannt.',weiter:'eilig_b'},
       {text:'Haben Sie hier Papier gesehen, Grischa?',nicht:['zehn_uhr'],weiter:'blatt'},
       {text:'Ich muss gleich weiter. Bleiben Sie schön warm, Grischa!',immer:true,weiter:'weiter1'}]},
     wieder1_c:{lines:['D|Da bist du ja wieder! Kalt heute, was?'],optionen:[
       {text:'Und wie! Sind Ihre Finger wieder warm, Grischa?',weiter:'finger'},
       {text:'Mir ist warm, ich bin den ganzen Weg gerannt.',weiter:'eilig_c'},
       {text:'Haben Sie hier Papier gesehen, Grischa?',nicht:['zehn_uhr'],weiter:'blatt'},
       {text:'Ich muss gleich weiter. Bleiben Sie schön warm, Grischa!',immer:true,weiter:'weiter1'}]},
     wieder2_a:{lines:['D|Na, wen haben wir denn da? Du strahlst ja richtig!'],optionen:[
       {text:'Ich war bei Tschaikowski!',braucht:['tsch_blatt1'],weiter:'t_tsch'},
       {text:'Ich habe ein ganzes Notenblatt gefunden.',braucht:['blatt_ganz'],weiter:'ganzes'},
       {text:'Kaufen auch Leute vom Theater bei Ihnen ein, Grischa?',nicht:['gelernt:tipp_gehilfe','geklaert:jahr1892'],weiter:'gehilfe'},
       {text:'Ich muss gleich weiter, Grischa!',immer:true,weiter:'weiter2'}]},
     wieder2_b:{lines:['D|Na, wen haben wir denn da? Du strahlst ja richtig!'],optionen:[
       {text:'Ich war bei Tschaikowski!',braucht:['tsch_blatt1'],weiter:'t_tsch'},
       {text:'Ich habe ein ganzes Notenblatt gefunden.',braucht:['blatt_ganz'],weiter:'ganzes'},
       {text:'Nur halb: Das Zahlenschloss im Büro klemmt noch.',nicht:['geklaert:jahr1892'],weiter:'tipp2'},
       {text:'Ich muss gleich weiter, Grischa!',immer:true,weiter:'weiter2'}]},
     wieder2_c:{lines:['D|Na, wen haben wir denn da? Du strahlst ja richtig!'],optionen:[
       {text:'Ich war bei Tschaikowski!',braucht:['tsch_blatt1'],weiter:'t_tsch'},
       {text:'Ich habe ein ganzes Notenblatt gefunden.',braucht:['blatt_ganz'],weiter:'ganzes'},
       {text:'Ich muss gleich weiter, Grischa!',immer:true,weiter:'weiter2'}]},
     wieder3:{lines:['D|Guten Tag! Du siehst aus, als hättest du viel erlebt.'],optionen:[
       {text:'Stimmt! Im Theater wird schon getanzt.',braucht:['akt2_ende'],weiter:'getanzt'},
       {text:'Woran sehen Sie das?',weiter:'schuhe'},
       {text:'Haben Sie eine neue Walze, Grischa?',braucht:['auftrag3'],weiter:'t_walze'},
       {text:'Ich muss gleich weiter, Grischa!',immer:true,weiter:'weiter3'}]},
     wieder4:{lines:['D|In der ganzen Stadt liegt heute etwas in der Luft.'],optionen:[
       {text:'Das ist die Aufführung! Bald ist es so weit.',nicht:['akt4_ende'],weiter:'t_auffuehrung'},
       {text:'Ich rieche nur Ihre Mandeln.',weiter:'mandeln'},
       {text:'Ich muss gleich weiter, Grischa!',immer:true,weiter:'weiter4'}]},
     wieder5:{lines:['D|Hörst du das? Die ganze Stadt summt jetzt die Melodien aus dem Ballett!'],optionen:[
       {text:'Ich habe die Aufführung gesehen, Grischa!',braucht:['akt4_ende'],weiter:'nachher'},
       {text:'Ich muss gleich weiter, Grischa!',immer:true,weiter:'weiter5'}]},
     weiter1:{lines:['D|Mach ich! Die Kurbel hält mich auf Trab, da friere ich nicht.'],optionen:[{text:'Bis bald, Grischa!',ende:true}]},
     weiter2:{lines:['D|Dann lauf! Und nimm dein Strahlen mit.'],optionen:[{text:'Bis bald, Grischa!',ende:true}]},
     weiter3:{lines:['D|Dann geh nur! Wer so viel erlebt, hat viel zu tun.'],optionen:[{text:'Bis bald, Grischa!',ende:true}]},
     weiter4:{lines:['D|Dann lauf, es liegt ja etwas in der Luft! Pass auf dich auf.'],optionen:[{text:'Bis bald, Grischa!',ende:true}]},
     weiter5:{lines:['D|Komm bald wieder! Mit dir plaudere ich immer gern.'],optionen:[{text:'Bis bald, Grischa!',ende:true}]},
     finger:{lines:['D|Ha, und wie! Dank dir kann ich wieder selbst kurbeln.'],optionen:[{text:'Das freut mich!',ende:true}]},
     /* Der Tipp zum Schloss: Erstauskunft (gehilfe), erste Nachfrage (tipp2) und weitere Nachfrage (tipp3), jeweils neu formuliert und nie deutlicher als Pips Stufen am Schloss (Stufe 2: „Vielleicht steht die Zahl ja irgendwo hier im Raum.“) */
     gehilfe:{lines:['D|Tschaikowskis Gehilfe kauft bei mir oft Mandeln. Er klagt, dass er sich keine Zahlen merken kann.','D|Darum nimmt er für seine Schlösser Zahlen, die er vor Augen hat. Zu Hause die Hausnummer, im Büro eine, die man sieht, sobald man hereinkommt.'],wissen:'tipp_gehilfe', // der Tipp zum Schloss ist Hilfe, keine Voraussetzung; kein verweis: Die Wahl ist nach dem Tipp weg
       optionen:[
       {text:'Danke für den Tipp, Grischa!',ende:true}]},
     tipp2:{lines:['D|Ein Schloss im Büro, ja? Der Gehilfe nimmt Zahlen, die ihm ständig vor Augen sind.','D|Schau dich dort in Ruhe um, ob dir irgendwo eine Zahl auffällt.'],optionen:[
       {text:'Das hilft mir noch nicht weiter, Grischa.',nicht:['geklaert:jahr1892'],weiter:'tipp3'},
       {text:'Danke, Grischa!',ende:true}]},
     tipp3:{lines:['D|Nicht aufgeben! Im Büro steht die Zahl bestimmt dort, wo jeder sie sieht.','D|Lass den Blick durch den Raum wandern, bis dir etwas mit Zahlen darauf auffällt.'],optionen:[
       {text:'Danke, Grischa!',ende:true}]},
     blatt:{lines:['D|Papier? Heute Morgen flog ein Blatt über den Platz.','D|Es blieb bei einem Stand mit Laternen hängen.'],optionen:[ // eine Richtung, nicht die Stelle (Pips dritte Stufe am Marktstand verweist hierher)
       {text:'Ich finde den Stand nicht, Grischa.',nicht:['zehn_uhr'],weiter:'blatt2'},
       {text:'Danke, Grischa!',ende:true}]},
     blatt2:{lines:['D|Der Wind war heute früh ziemlich frech. Such die Stände noch einmal ab, auch dicht über dem Boden.','D|Ein Blatt, das dort nicht hingehört, fällt dir bestimmt auf.'],optionen:[ // nie deutlicher als Pips Stufe 2 am Marktstand
       {text:'Danke, Grischa!',ende:true}]},
     eilig_a:{lines:['D|Gerannt? Und wohin so eilig, wenn ich fragen darf?'],optionen:[
       {text:'Kennen Sie jemanden vom Theater, Grischa?',nicht:['gelernt:tipp_gehilfe','geklaert:jahr1892'],weiter:'gehilfe'},
       {text:'Haben Sie hier Papier gesehen?',nicht:['zehn_uhr'],weiter:'blatt'},
       {text:'Das verrate ich nicht!',ende:true}]},
     eilig_b:{lines:['D|Gerannt? Und wohin so eilig, wenn ich fragen darf?'],optionen:[
       {text:'Ich komme beim Schloss im Büro nicht weiter, Grischa.',nicht:['geklaert:jahr1892'],weiter:'tipp2'},
       {text:'Haben Sie hier Papier gesehen?',nicht:['zehn_uhr'],weiter:'blatt'},
       {text:'Das verrate ich nicht!',ende:true}]},
     eilig_c:{lines:['D|Gerannt? Und wohin so eilig, wenn ich fragen darf?'],optionen:[
       {text:'Haben Sie hier Papier gesehen?',nicht:['zehn_uhr'],weiter:'blatt'},
       {text:'Das verrate ich nicht!',ende:true}]},
     t_tsch:{lines:['D|Beim großen Tschaikowski! Und, war er freundlich zu dir?'],optionen:[
       {text:'Sehr freundlich!',weiter:'t_tsch_r'},
       {text:'Er hatte viel zu tun.',weiter:'t_tsch_r'}]},
     t_tsch_r:{lines:['D|Ein großer Künstler, ja! Und seine Musik wärmt uns alle.'],optionen:[
       {text:'Das stimmt, Grischa!',ende:true}]},
     ganzes:{lines:['D|Ein ganzes Blatt! Dann hat sich das Suchen gelohnt.'],optionen:[
       {text:'Das finde ich auch!',ende:true}]},
     getanzt:{lines:['D|Getanzt, schau an! Das muss schön aussehen.'],optionen:[
       {text:'Ja, und wie!',ende:true}]},
     schuhe:{lines:['D|An deinen Schuhen! Wer so viel Schnee daran hat, war überall.'],optionen:[
       {text:'Ha, stimmt!',ende:true}]},
     mandeln:{lines:['D|Ha! Dann nimm dir eine Handvoll für den Weg.','E|Du knabberst im Gehen. Die Handvoll schmeckt süß und warm.'],optionen:[
       {text:'Danke, Grischa!',ende:true}]},
     t_walze:{lines:['D|Ja, die Walze mit dem Trepak! Kennst du den Tanz schon?'],optionen:[
       {text:'Ja, aus dem Ballettsaal!',weiter:'t_walze_r'},
       {text:'Noch nicht richtig.',weiter:'t_walze_r'}]},
     t_walze_r:{lines:['D|Dann hör ihn dir an der Drehorgel an! Bei diesem Tanz möchte man gleich mitstampfen.'],optionen:[
       {text:'Mache ich, Grischa!',ende:true}]},
     t_auffuehrung:{lines:['D|Ich weiß, die ganze Stadt spricht davon! Wirst du dabei sein?'],optionen:[
       {text:'Ich hoffe es sehr!',weiter:'t_auffuehrung_r'},
       {text:'Ich helfe hinter der Bühne.',weiter:'t_auffuehrung_r'}]},
     t_auffuehrung_r:{lines:['D|Dann wird es ein großer Abend für dich. Ich wünsche dir viel Freude!'],optionen:[
       {text:'Danke, Grischa!',ende:true}]},
     nachher:{lines:['D|Dann hast du es selbst gehört! Welcher Tanz hat dir am besten gefallen?'],optionen:[
       {text:'Der Trepak!',weiter:'nachher_r'},
       {text:'Der Tanz der Zuckerfee.',weiter:'nachher_r'}]},
     nachher_r:{lines:['D|Eine gute Wahl! Die Melodie summe ich heute noch auf dem ganzen Heimweg.'],optionen:[
       {text:'Bis bald, Grischa!',ende:true}]}}},
   nuss(31,59,{art:'wissen',id:'iolanta'},['X|Na so was, zwischen all den Waren gefunden! Vor dem Ballett spielt man übrigens die Oper „Iolanta“.','P|Ein Fund für dein Notizbuch! Und jetzt weiter mit den Notenblättern.']),
   /* Fläche: die beiden Schilder und der Pfahl des Wegweisers, die Gasse zwischen den Buden in die Stadt hinein, das Pflaster am unteren Bildrand */
   {id:'wegweiser',art:'ausgang',x:81,y:25,cap:'Wegweiser',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[70,13,92,30],[79,30,86,76],[6,91,66,100]],sperrgrund:'P|Ohne Stadtplan verlaufen wir uns in der großen Stadt.',
    hinweise:['P|Der Markt ist schön, aber hier finden wir nicht alles.','P|Der Wegweiser zeigt in zwei Richtungen. Und die Stadt ist größer als dieser Platz.','P|Denk an den Stadtplan von Tschaikowski! Am Wegweiser kannst du ihn aufschlagen.']}]};
