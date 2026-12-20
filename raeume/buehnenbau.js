"use strict";
/* Raum buehnenbau („Werkstatt des Bühnenbauers“). Gehört zu Akt 2. */
RAEUME.buehnenbau={titel:'Werkstatt des Bühnenbauers',bild:'img/szenen/buehnenbau.jpg',fertig:false,weiter:weiter('Ich glaube, es geht in der Werkstatt des Bühnenbauers weiter.','Lass uns in die Werkstatt des Bühnenbauers gehen und uns dort noch einmal genau umsehen.'),massstab:1.0,
  weg:[[14,94],[80,94],[138,94]],
  eingaenge:{tor:[130,94]},
  orte:[
   {id:'tor',art:'ausgang',x:150,y:52,cap:'Hinaus vor die Werkstatt',darstellung:'tuer',fuehrt:'Hof',flaeche:[[142,14,160,90]],ziel:['buehnenbau_aussen','tor']},
   {id:'buehnenbauer',art:'gespraech',x:100,y:93,cap:'Bühnenbauer',figur:'buehnenbauer',figurVorspiel:{kontrabass:'buehnenbauer-bass'},
    /* Die Katastrophe nach Blatt 3: ein Seil ist gerissen, die Kulissen der zweiten Hälfte liegen durcheinander. Danach schenkt er den Kontrabass. */
    start:[{wenn:['blatt3_benannt'],nicht:['gelernt:handlung2'],knoten:'unglueck'},{wenn:['buehnenbild_steht'],nicht:['instrument:kontrabass'],knoten:'bass'},{knoten:'hallo'}],
    knoten:{
     unglueck:{lines:['Z|Oh nein, oh nein! Ein Seil ist gerissen, und alle neuen Kulissen sind umgefallen.','Z|Jetzt weiß ich nicht mehr, was wohin gehört. Und heute Abend ist Probe mit Bühnenbild!'],optionen:[
       {text:'Ich helfe Ihnen! Wie geht die Geschichte weiter?',weiter:'handlung2a'}]},
     handlung2a:{lines:['Z|Danke! Nach dem Schneewald kommen Clara und der Prinz ins Reich der Süßigkeiten.','Z|Die Fee dieses Reichs empfängt sie in ihrem Schloss, und zu ihren Ehren gibt es ein großes Fest.'],optionen:[
       {text:'Und dann?',weiter:'handlung2b'}]},
     handlung2b:{lines:['Z|Süßigkeiten aus aller Welt tanzen, und zum Schluss tanzen die Blumen einen großen Walzer.','Z|Am Ende ist Clara wieder zu Hause.'],wissen:'handlung2',
       verweis:['Z|Erst der Schneewald, dann das Schloss mit dem Fest, zum Schluss tanzen die Blumen.'],optionen:[
       {text:'Dann stelle ich die Kulissen auf!',ende:true}]},
     bass:{lines:['Z|Du hast mich gerettet! Nimm zum Dank meinen alten Kontrabass. Den habe ich früher selbst gespielt.','Z|Seit zwanzig Jahren stolpere ich jeden Morgen über ihn. Ich werde ihn vermissen. Ein bisschen. Nein, gar nicht!'],optionen:[
       {text:'Vielen Dank!',setzt:['instrument:kontrabass'],weiter:'bass2'}]},
     bass2:{lines:['P|Ein Kontrabass! Der passt nie im Leben in die Tasche.','Z|Ich lasse ihn in den Orchestergraben bringen. Dort kannst du auf ihm spielen.'],optionen:[
       {text:'Toll!',ende:true}]},
     hallo:{lines:['Z|Herein, herein! Danke für die Requisiten. Pass auf die Farbe auf, die ist noch nass.','Z|Hier baue ich alles, was auf der Bühne steht: Wälder, Schlösser, Wolken.'],verweis:['Z|Ja? Was gibt es?'],optionen:[
       {text:'Was bauen Sie gerade?',weiter:'bauen'},
       {text:'Was brummen Sie da?',braucht:['gelernt:beschreiben'],weiter:'brummen'},
       {text:'Auf Wiedersehen!',ende:true}]},
     /* Stück C von Blatt 3: beschreiben, was er auf dem Kontrabass zupft (tief und langsam) */
     brummen:{vorspiel:{instrument:'kontrabass',melodie:'walzer'},lines:['Z|Ich brumme zu meinem alten Kontrabass. Hör mal zu!','Z|Na, wie klingt meine Musik? Wer sie beschreiben kann, bekommt etwas von mir.'],optionen:[
       {text:'Hoch und schnell',weiter:'nochmal'},
       {text:'Tief und langsam',gibt:'blatt3_c',weiter:'richtig'},
       {text:'Hoch und langsam',weiter:'nochmal'}]},
     nochmal:{lines:['Z|Hoch? Hör noch einmal genau hin. Das brummt doch wie ein Bär im Winterschlaf!'],optionen:[
       {text:'Noch einmal, bitte!',weiter:'brummen'}]},
     richtig:{lines:['Z|Genau, tief und langsam! Hier, das klebte an einem Farbtopf. Sieht aus wie Noten.'],optionen:[
       {text:'Danke!',ende:true}]},
     bauen:{lines:['Z|Den Winterwald und das Zuckerschloss, für die zweite Hälfte der Geschichte.','Z|Heute Abend wird mit dem Bühnenbild geprobt. Bis dahin muss alles fertig sein!'],optionen:[
       {text:'Viel Erfolg!',ende:true}]}}},
   /* Die Kulissen im Modelltheater ordnen (nach der Katastrophe), Bildkarten k_wald, k_schloss, k_fest, k_blumen */
   {id:'modell_ordnen',art:'raetsel',x:12,y:56,cap:'Modelltheater',flaeche:[[0,46,22,68]],zeige:{wenn:['blatt3_benannt']},braucht:['gelernt:handlung2'],flagge:'kulissen_geordnet',
    sperrgrund:'Z|Ach, mein Modelltheater! Erst muss ich dir erzählen, wie die Geschichte weitergeht.',
    raetsel:{reihenfolge:'kulissen',frage:['Z|Hilf mir, die Kulissen im Modelltheater so aufzustellen, wie die Geschichte weitergeht!'],
     karten:[{id:'k_wald',bild:'img/karten/k_wald.webp',text:'Ein verschneiter Tannenwald bei Nacht, über den Bäumen der Mond.'},
      {id:'k_schloss',bild:'img/karten/k_schloss.webp',text:'Ein Schloss aus Zuckerwerk mit gestreiften Säulen, einer Treppe und einer goldenen Brücke.'},
      {id:'k_fest',bild:'img/karten/k_fest.webp',text:'Ein Festsaal mit gedrehten Säulen, Girlanden, Kerzenleuchtern und einem Thron.'},
      {id:'k_blumen',bild:'img/karten/k_blumen.webp',text:'Ein Garten mit Bögen voller Rosen, in der Mitte ein Brunnen.'}],
     falsch:['Z|Hm, denk an die Geschichte: Wo beginnt die Reise von Clara und dem Prinzen?','Z|Denk an die Geschichte: Erst geht es durch den Schneewald, dann zum Schloss.','Z|Im Schloss feiern sie ein Fest, und zum Schluss tanzen die Blumen.']},
    nach:['Z|Genau so! Wald, Schloss, Fest und Blumen. Jetzt fehlt nur noch die richtige Stimmung.'],
    hinweise:['P|Im Modelltheater stehen die Kulissen durcheinander.','P|Die Kulissen gehören in die Reihenfolge der Geschichte.','P|Erst der Schneewald, dann das Schloss, dann das Fest und zum Schluss der Blumengarten.']},
   {id:'modell',art:'ansehen',x:12,y:56,cap:'Modelltheater',flaeche:[[0,46,22,68]],zeige:{nicht:['blatt3_benannt']},
    reaktionen:[{id:'klein',lines:['Z|Mein Modelltheater: ein Theater im Kleinen, mit Vorhang und winzigen Kulissen.','Z|Daran probiere ich aus, wie alles auf der großen Bühne aussieht.']}],
    sonst:[['E|Der kleine rote Vorhang ist halb offen.'],['P|Das ist genau meine Größe!']]},
   /* Stimmung zuordnen: zu jeder Kulisse die passende Musik (er zupft sie auf dem Kontrabass an) und ihre Beschreibung; Lohn: Stück A von Blatt 4 */
   {id:'stimmung',art:'raetsel',x:82,y:40,cap:'Umgestürzte Kulissen',flaeche:[[46,24,118,62]],zeige:{wenn:['blatt3_benannt']},braucht:['kulissen_geordnet'],gibt:'blatt4_a',flagge:'buehnenbild_steht',
    sperrgrund:'Z|Erst müssen die Kulissen in die richtige Reihenfolge. Das probieren wir am Modelltheater aus.',
    nachFund:[{hat:['blatt4_b'],ohne:['blatt4_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt4_c'],ohne:['blatt4_b'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt4_b','blatt4_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{zuordnen:'stimmung',frage:['Z|Zu jeder Kulisse gehört eine Musik. Ich zupfe sie dir vor, und du sagst mir, wie sie klingt!','Z|Im Wald zum Beispiel tanzen die Schneeflocken einen Walzer.'],
     paare:[{id:'k_wald',bild:'img/karten/k_wald.webp',text:'Der verschneite Wald',vorspiel:{instrument:'kontrabass',melodie:'schneeflocken',tempo:125},passt:'wirbelnd'},
      {id:'k_schloss',bild:'img/karten/k_schloss.webp',text:'Das Zuckerschloss',vorspiel:{instrument:'kontrabass',melodie:'zuckerfee'},passt:'zart'},
      {id:'k_fest',bild:'img/karten/k_fest.webp',text:'Der Festsaal',vorspiel:{instrument:'kontrabass',melodie:'rohrfloeten'},passt:'leicht'},
      {id:'k_blumen',bild:'img/karten/k_blumen.webp',text:'Der Blumengarten',vorspiel:{instrument:'kontrabass',melodie:'walzer'},passt:'schwingend'}],
     antworten:[{id:'wirbelnd',text:'wirbelnd und leise'},{id:'zart',text:'zart und geheimnisvoll'},{id:'leicht',text:'tänzerisch und leicht'},{id:'schwingend',text:'weit und schwingend'}],
     falsch:['Z|Hm, hör noch einmal hin. Im Wald wirbeln die Schneeflocken leise, im Festsaal hüpft die Musik tänzerisch und leicht.','Z|Im Schloss klingt es zart, und im Blumengarten schwingt ein großer Walzer.']},
    nach:['Z|Jetzt passt alles zusammen! Die Bühne ist gerettet.','Z|Und schau: Hinter der letzten Kulisse klebt ein Stück Notenpapier.'],
    hinweise:['P|Die Kulissen liegen kreuz und quer.','P|Zu jeder Kulisse gehört eine Stimmung. Hör genau hin, wie die Musik klingt.','P|Im Wald wirbelt es leise, im Schloss klingt es zart. Im Festsaal klingt es tänzerisch und leicht, im Blumengarten schwingt ein Walzer.']},
   {id:'kulissen',art:'ansehen',x:82,y:40,cap:'Kulissen',flaeche:[[46,24,118,62]],zeige:{nicht:['blatt3_benannt']},
    reaktionen:[{id:'wald',lines:['Z|Hier stehen zwei Kulissen fast fertig da: ein verschneiter Wald und ein Schloss.','P|Wie im Märchen!']}],
    sonst:[['E|Der gemalte Schnee glitzert im Licht der Lampen.'],['E|Am Schloss fehlt noch die Farbe.']]},
   nuss(34,35,{art:'wissen',id:'schneeflocken'},['X|Ich klettere so gern auf Leitern! Beim Tanz der Schneeflocken rieselt oft Papierschnee auf die Bühne.','P|Papierschnee! Den mag ich lieber als echten. Und jetzt weiter.'])]};
