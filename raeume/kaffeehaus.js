"use strict";
/* Raum kaffeehaus („Kaffeehaus „Zur Silbernen Kanne““). Gehört zu Akt 3. */
RAEUME.kaffeehaus={titel:'Kaffeehaus „Zur Silbernen Kanne“',bild:'img/szenen/kaffeehaus.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Kaffeehaus weiter.','Lass uns ins Kaffeehaus gehen und uns dort noch einmal genau umsehen.'),massstab:1.3,
  weg:[[12,93],[80,93],[148,93]],
  eingaenge:{tuer:[22,93],vorhang:[100,93]},
  orte:[
   {id:'tuer',art:'ausgang',x:6,y:50,cap:'Hinaus auf die Straße',darstellung:'tuer',fuehrt:'Straße',flaeche:[[0,15,14,95]],ziel:['kaffeehaus_aussen','tuer']},
   {id:'vorhang',art:'ausgang',x:112,y:36,cap:'Durchgang zur Teestube',darstellung:'tuer',fuehrt:'Teestube',flaeche:[[103,22,122,72]],ziel:['teestube','bogen']},
   {id:'wirt',art:'gespraech',x:78,y:92,cap:'Wirt',figur:'wirt',
    start:[{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['R|Willkommen in der Silbernen Kanne! Riechst du das? Ich röste gerade Kaffee.','R|Die Bohnen kommen von weit her, mit dem Schiff.'],verweis:['R|Ja, bitte? Was darf es sein?'],optionen:[
       {text:'Woher kommt der Kaffee?',weiter:'kaffee'},
       {text:'Auf Wiedersehen!',ende:true}]},
     kaffee:{lines:['R|Ursprünglich aus Arabien und Afrika. Heute wächst er in vielen warmen Ländern.','R|In Arabien trinkt man ihn seit sehr langer Zeit, stark und süß.'],wissen:'kaffee_herkunft',
       verweis:['R|Der Kaffee kommt aus Arabien und Afrika, und in Arabien trinkt man ihn süß.'],optionen:[
       {text:'Danke!',ende:true}]}}},
   {id:'musiker',art:'hoeren',melodie:'arabisch',fassung:'klarinette',nennt:true,flagge:'hat_gehoert',x:124,y:93,cap:'Musiker',figur:'musiker',lines:[
     'E|In der Ecke spielt ein alter Musiker auf seiner Klarinette. Die Melodie ist langsam und geheimnisvoll.',
     'R|Das ist der Arabische Tanz aus dem neuen Ballett. Er spielt ihn jeden Abend für meine Gäste.']},
   /* K31d, Stück A von Blatt 6: Kaffeesäcke; Musik beschreiben und den Arabischen Tanz vom Chinesischen unterscheiden (statt des späteren Vergleichs mit Wörtern eine Hörfrage mit beiden Fassungen) */
   {id:'kaffeesaecke',art:'raetsel',x:60,y:78,cap:'Kaffeesäcke',flaeche:[[50,70,70,86]],zeige:{wenn:['blatt5_benannt']},braucht:['kennt:arabisch','kennt:chinesisch'],gibt:'blatt6_a',flagge:'kaffee_beschrieben',
    sperrgrund:'P|Das sind die Kaffeesäcke des Wirts. Hast du den Musiker in der Ecke schon gehört? Und die Spieluhr in der Teestube?',
    nachFund:[{hat:['blatt6_b'],ohne:['blatt6_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt6_c'],ohne:['blatt6_b'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt6_b','blatt6_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Der Wirt lässt den Musiker und die Spieluhr noch einmal spielen. Wie klingt der Arabische Tanz im Vergleich zum Chinesischen Tanz?',
     a:['Langsamer, leiser und dunkler, fast wie ein Schlaflied','Schneller, lauter und heller, fast wie ein Marsch','Ganz genauso hoch und hüpfend'],
     klaenge:[{melodie:'arabisch',fassung:'klarinette'},{melodie:'chinesisch',fassung:'floete'}],
     why:'R|Der Arabische Tanz wiegt sich langsam und leise, der Chinesische Tanz hüpft hoch und hell.'},
    nach:['R|Genau, fast wie ein Schlaflied! Und schau: Zwischen den Kaffeesäcken steckt ein Stück Notenpapier.'],
    hinweise:['P|Im Kaffeehaus stapeln sich Säcke.','P|Der Wirt wüsste gern, wie die Musik des Musikers klingt, im Vergleich zur Spieluhr.','P|Der Arabische Tanz ist langsam, leise und dunkel. Der Chinesische hüpft hoch und hell.']},
   {id:'ofen',art:'ansehen',x:45,y:40,cap:'Kachelofen',flaeche:[[34,20,56,70]],
    reaktionen:[{id:'warm',lines:['E|Der weiße Kachelofen strahlt Wärme in den ganzen Raum.','P|Hier bleibe ich. Mir ist so schön warm!']}],
    sonst:[['E|Im Ofen knistert das Holz.'],['P|Noch fünf Minuten am Ofen, bitte!']]},
   {id:'schach',art:'ansehen',x:142,y:72,cap:'Schachbrett',flaeche:[[134,66,154,78]],
    reaktionen:[{id:'spiel',lines:['E|Auf einem Marmortisch steht ein Schachbrett. Jemand hat mitten im Spiel aufgehört.','P|Der Springer hüpft wie ich!']}],
    sonst:[['E|Neben dem Schachbrett liegt eine Zeitung.'],['E|Die Figuren warten auf den nächsten Zug.']]},
   ersatz('wirtssohn','Sohn des Wirts',100,93,'teetochter','schiffsjunge',{fassung:'summen',
    hallo:['U|Hallo! Ich bringe die Tabletts zu den Gästen. Heute ist es voll.','U|Wenn niemand zuschaut, tanze ich manchmal zwischen den Tischen.'],
    frage:['U|Kolja hat sich das Bein verletzt? Das tut mir leid! Tanzen habe ich nie gelernt, aber Takt halten kann ich bestimmt.','U|Wollen wir es probieren? Du gibst den Takt an, ich hüpfe dazu.'],
    fehl:['E|Der Chinesische Tanz klingt, du tippst den Takt, und der Sohn des Wirts hüpft dazu. Er ist immer ein bisschen zu früh dran.','U|Huch, das war zu schnell! Ich muss noch lernen zu warten.'],
    trifft:['E|Der Chinesische Tanz klingt, du tippst den Takt, und der Sohn des Wirts hüpft dazu. Seine Füße landen genau auf den betonten Zählzeiten.','U|Eins, zwei, drei, vier! Es klappt, es klappt wirklich!'],
    nochmal:['U|Ich übe weiter, bis ich nicht mehr zu früh komme.','U|Und vielleicht kann ich auf andere Art helfen: Ich bringe den Tänzern heißen Kaffee.'],
    danach:['U|Ein anderes Kind tanzt jetzt für Kolja? Dann bringe ich den Tänzern heißen Kaffee ins Theater!']}),
   nuss(88,30,{art:'instrument',id:'becken'},['E|Zwischen den Tassen im Regal steht ein winziger Nussknacker mit zwei kleinen Becken. Er schenkt sie dir.','P|Sie liegen jetzt in deiner Tasche. Und jetzt weiter mit den Notenblättern!'])]};
