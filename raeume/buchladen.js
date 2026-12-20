"use strict";
/* Raum buchladen („Buchladen“). Gehört zu Akt 1. */
RAEUME.buchladen={titel:'Buchladen',bild:'img/szenen/buchladen.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Buchladen weiter.','Lass uns in den Buchladen gehen und uns dort noch einmal genau umsehen.'),massstab:0.8,
  weg:[[8,92],[69,92],[152,92]],
  eingaenge:{tuer:[28,92]}, // neben der Tür, nicht davor
  orte:[
   {id:'regal',art:'ansehen',x:52,y:30,cap:'Bücherregal',
    reaktionen:[{id:'nuss',lines:['E|Oben im Regal steht ein geschnitzter Nussknacker zwischen den Büchern.','B|Gefällt er dir? Sein Bruder steht draußen im Schaufenster.']}],
    sonst:[['E|Bücher über Bücher. Hier könntest du Stunden verbringen.'],['E|Es riecht nach altem Papier.']]},
   {id:'musikdose',art:'hoeren',melodie:'zuckerfee',fassung:'spieluhr',nennt:true,flagge:'hat_gehoert',x:151,y:24,cap:'Musikdose',e:'🎶',lines:[
     'B|Hör nur, meine Musikdose! Zart und geheimnisvoll, wie aus Glas.',
     'B|Das ist der Tanz der Zuckerfee aus dem neuen Ballett. Hübsch, nicht wahr?']},
   /* B14 (K32): Wenn er die Geschichte erzählt (ab blatt2_suche), steht er hinter dem Tresen; der Tresen verdeckt ihn unterhalb von bis. */
   {id:'buchhaendler',art:'gespraech',x:54,y:88,cap:'Buchhändler',figur:'buch',figurBei:[{wenn:['blatt2_suche'],x:84,y:84,bis:71}],
    start:[{wenn:['b_gruss'],knoten:'wieder'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['B|Willkommen in meinem Buchladen! Die ganze Stadt redet vom neuen Ballett im Theater.','B|Am Fenster liegt das Buch mit der Geschichte dazu.'],optionen:[ // er kennt das Ballett aus der Stadt und sagt es von sich aus
       {text:'Was ist das für ein Buch?',setzt:['b_gruss'],weiter:'hoffmann'},
       {text:'Ich schaue mich nur um.',setzt:['b_gruss'],ende:true}]},
     wieder:{lines:['B|Ja bitte? Was darf es sein?'],optionen:[
       {text:'Erzählen Sie mir von dem Buch am Fenster.',weiter:'hoffmann'},
       {text:'Und wie wird das Märchen zum Ballett?',braucht:['gelernt:hoffmann'],weiter:'ballett'},
       {text:'Und die Musik dazu?',braucht:['gelernt:ballett'],weiter:'musik'},
       {text:'Ich schaue mich nur um.',ende:true}]},
     hoffmann:{lines:['B|Das ist „Nussknacker und Mausekönig“ von E. T. A. Hoffmann, geschrieben 1816.','B|Ein Märchen über ein Mädchen, einen Nussknacker und einen Mäusekönig mit sieben Köpfen.'],wissen:'hoffmann',
       verweis:['B|Hoffmann hat es 1816 geschrieben, ein Märchen mit einem Nussknacker und einem Mäusekönig.'],optionen:[
       {text:'Und wie wird das Märchen zum Ballett?',weiter:'ballett'},
       {text:'Wie geht die Geschichte?',braucht:['blatt2_suche'],weiter:'geschichte1'}, // für Blatt 2
       {text:'Danke!',ende:true}]},
     geschichte1:{lines:['B|Es ist Weihnachtsabend. Die Kinder bekommen Geschenke, und der Pate Droßelmeier schenkt dem Mädchen einen Nussknacker.','B|Im Buch heißt das Mädchen Marie, im Ballett Clara.'],optionen:[
       {text:'Und dann?',weiter:'geschichte2'}]},
     geschichte2:{lines:['B|Um Mitternacht wird der Nussknacker lebendig und kämpft gegen den Mäusekönig.','B|Im Ballett wird er danach ein Prinz und reist mit Clara durch einen verschneiten Wald.'],wissen:'handlung1',
       verweis:['B|Um Mitternacht kämpft der Nussknacker gegen den Mäusekönig, danach wird er ein Prinz.'],optionen:[
       {text:'Danke!',ende:true}]},
     ballett:{lines:['B|Das Ballett im Theater erzählt diese Geschichte.','B|Und zwar so, wie sie der Franzose Alexandre Dumas nacherzählt hat.'],wissen:'ballett',
       verweis:['B|Für das Ballett hat der Franzose Alexandre Dumas das Märchen nacherzählt.'],optionen:[
       {text:'Und die Musik dazu?',weiter:'musik'},
       {text:'Danke!',ende:true}]},
     musik:{lines:['B|Hör dir die Musikdose dort auf dem Regal an.','B|Sie spielt ein Stück aus Herrn Tschaikowskis neuem Ballett!'],optionen:[ // ein Anlass für den Hören-Ort
       {text:'Danke!',ende:true}]}}},
   nuss(106,71,{art:'wissen',id:'hoffmann_vielseitig'},['X|Vorsicht, nicht ins Tintenfass fassen! Hoffmann war übrigens auch Richter, Komponist und Zeichner.','P|Ein Fund für dein Notizbuch. Weiter geht’s!']),
   /* Stück A von Blatt 2: das Buch am Fenster mit einem Notenstück als Lesezeichen; die Bilder der Geschichte ordnen (braucht die Erzählung des Buchhändlers) */
   {id:'buch',art:'raetsel',x:42,y:72,cap:'Buch am Fenster',zeige:{wenn:['blatt2_suche']},flaeche:[[27,69,44,78]],braucht:['gelernt:handlung1'],gibt:'blatt2_a',
    sperrgrund:'B|Das Buch erzählt die Geschichte vom Nussknacker. Frag mich zuerst, wie sie geht!',
    nachFund:[{hat:['blatt2_b'],ohne:['blatt2_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt2_c'],ohne:['blatt2_b'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt2_b','blatt2_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{reihenfolge:'geschichte',frage:['B|Das Lesezeichen gebe ich dir gern. Aber erst leg die Bilder so, wie die Geschichte geht!'],
     karten:[{id:'g_bescherung',bild:'img/karten/g_bescherung.webp',text:'Weihnachtsabend: Die Kinder bekommen Geschenke.'},
      {id:'g_nussknacker',bild:'img/karten/g_nussknacker.webp',text:'Der Pate Droßelmeier schenkt Clara einen Nussknacker.'},
      {id:'g_mitternacht',bild:'img/karten/g_mitternacht.webp',text:'Um Mitternacht kämpft der Nussknacker gegen den Mäusekönig.'},
      {id:'g_prinz',bild:'img/karten/g_prinz.webp',text:'Der Nussknacker wird ein Prinz und reist mit Clara durch den verschneiten Wald.'}],
     falsch:['B|Hör noch einmal: Die Geschichte beginnt am Weihnachtsabend, und die Kinder packen ihre Geschenke aus.','B|Zuerst packen die Kinder Geschenke aus, dann schenkt der Pate Droßelmeier Clara einen Nussknacker. Und danach?','B|Um Mitternacht kommt der Kampf, und ganz am Ende reist der Prinz mit Clara durch den Schnee.']},
    nach:['B|Genau so geht die Geschichte! Und hier, das Lesezeichen aus dem Buch.','P|Ein Lesezeichen aus Notenpapier! Das ist ein Notenstück.'],
    hinweise:['P|Im Buch am Fenster steckt etwas zwischen den Seiten.','P|Wer die Geschichte kennt, kann die Bilder ordnen.','P|Frag den Buchhändler, wie die Geschichte geht. Dann leg die Bilder in dieselbe Reihenfolge.']},
   {id:'tuer_raus',art:'ausgang',x:14,y:68,cap:'Hinaus auf die Straße',darstellung:'tuer',fuehrt:'Straße',flaeche:[[5,49,22,90]],ziel:['buchladen_aussen','tuer']}]};
