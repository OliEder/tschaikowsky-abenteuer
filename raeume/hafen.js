"use strict";
/* Raum hafen („Hafen“). Gehört zu Akt 3. */
RAEUME.hafen={titel:'Hafen',bild:'img/szenen/aussen-hafen.jpg',fertig:false,weiter:weiter('Ich glaube, es geht am Hafen weiter.','Lass uns zum Hafen gehen und uns dort noch einmal genau umsehen.'),massstab:0.85,snow:18,
  weg:[[12,92],[80,92],[148,92]],
  eingaenge:{strasse:[40,92]},
  orte:[
   {id:'wegweiser',art:'ausgang',x:34,y:44,cap:'Wegweiser',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[26,30,42,82],[26,82,42,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Der Hafen liegt am Rand der Stadt.','P|Der Wegweiser zeigt in die Stadt.','P|Am Wegweiser kannst du den Stadtplan aufschlagen.']},
   {id:'hafenarbeiter',art:'gespraech',x:58,y:92,cap:'Hafenarbeiter',figur:'hafenarbeiter',
    start:[{wenn:['kiste_uebergeben'],knoten:'danach'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['F|Brr! Das da drüben ist das letzte Schiff vor dem Eis. Bald friert die Newa zu.','F|Die Matrosen laden noch schnell aus. Danach liegt das Schiff fest bis zum Frühling.'],wissen:'newa_eis',
       verweis:['F|Das mit dem Eis steht schon in deinem Notizbuch. Schnell, schnell!'],optionen:[
       {text:'Was ist in den Säcken?',weiter:'kakao'},
       {text:'Wartet hier eine Kiste aus Paris?',braucht:['blatt5_benannt'],nicht:['kiste_gefragt'],weiter:'kiste'},
       {text:'Auf Wiedersehen!',ende:true}]},
     /* K31d, Stück B von Blatt 6: Botengang. Die Kiste geht nur gegen Tschaikowskis Frachtbrief heraus; kiste_gefragt setzt erst die letzte Antwort */
     kiste:{lines:['F|Die Kiste aus Paris? Die kam mit dem letzten Schiff vor dem Eis und steht dort drüben. Ich gebe sie nur gegen einen Frachtbrief heraus, den Herr Tschaikowski selbst unterschrieben hat.','F|Hol ihn bei ihm im Arbeitszimmer im Theater und bring ihn mir.'],optionen:[
       {text:'Ich hole den Brief!',setzt:['kiste_gefragt'],ende:true}]},
     danach:{lines:['F|Die Kiste ist beim Instrumentenbauer gut angekommen. Gut, dass der Brief stimmte!','F|Jetzt muss ich schnell weiter, das Schiff liegt bald fest.'],optionen:[
       {text:'Auf Wiedersehen!',ende:true}]},
     kakao:{lines:['F|Kakaobohnen! Daraus macht man Schokolade.','F|Die Bohnen wachsen weit weg in warmen Ländern. Das Schiff kommt über Spanien.'],wissen:'kakao',
       verweis:['F|Kakao für Schokolade, das steht schon in deinem Notizbuch.'],optionen:[
       {text:'Danke!',weiter:'hallo'}]}}},
   {id:'matrose',art:'hoeren',melodie:'spanisch',fassung:'hafen',nennt:true,flagge:'hat_gehoert',x:118,y:92,cap:'Matrose',figur:'matrose',lines:[
     'E|Ein Matrose sitzt auf einem Sack und zupft seine Gitarre, damit ihm warm wird. Dazu klappern Kastagnetten und eine Trompete spielt feurig mit.',
     'M|Das ist der Spanische Tanz! Im Ballett tanzt dazu die Schokolade.']},
   {id:'kiste',art:'ansehen',x:74,y:70,cap:'Große Kiste',flaeche:[[64,62,84,79]],zeige:{nicht:['kiste_gefragt']},
    reaktionen:[{id:'paris',lines:['E|Eine große Holzkiste mit Seilgriffen. Ein Zettel daran sagt: Paris.','P|Was da wohl drin ist? Sie ist größer als ich!']}],
    sonst:[['E|Die Kiste ist fest verschlossen.'],['P|Ich höre nichts darin. Gar nichts.']]},
   {id:'kiste_offen',art:'raetsel',x:74,y:70,cap:'Kiste aus Paris',flaeche:[[64,62,84,79]],zeige:{wenn:['kiste_gefragt']},mit:'frachtbrief',nimmt:true,gibt:'blatt6_b',flagge:'kiste_uebergeben',
    sperrgrund:'P|Der Hafenarbeiter gibt die Kiste nur gegen einen Frachtbrief heraus. Den hat Herr Tschaikowski im Arbeitszimmer.',
    nachFund:[{hat:['blatt6_a'],ohne:['blatt6_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt6_c'],ohne:['blatt6_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt6_a','blatt6_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Der Hafenarbeiter prüft den Frachtbrief und fragt: Woher kommt diese Kiste?',a:['Aus Paris','Aus China','Aus Spanien'],
     why:'F|Auf dem Zettel an der Kiste steht der Name der Stadt.'},
    nach:['F|Stimmt, aus Paris! Der Brief ist in Ordnung. Und schau: In den Ritzen der Kiste klemmt ein Stück Notenpapier.','F|Der Schiffsjunge und ich bringen die Kiste gleich zum Instrumentenbauer.'],
    hinweise:['P|Die große Kiste hat einen Zettel.','P|Der Hafenarbeiter will wissen, woher die Kiste kommt.','P|Lies den Zettel an der Kiste noch einmal. Dort steht die Stadt.']},
   {id:'kakaosaecke',art:'ansehen',x:142,y:80,cap:'Kakaosäcke',flaeche:[[128,72,160,92]],
    reaktionen:[{id:'bohnen',lines:['E|Aus einem offenen Sack schauen braune Bohnen hervor.','P|Die riechen ein bisschen nach Schokolade!']}],
    sonst:[['E|Die Säcke sind schwer und nass vom Schnee.'],['E|Eine Bohne ist herausgekullert.']]},
   ersatz('schiffsjunge','Schiffsjunge',96,92,'wirtssohn','teetochter',{fassung:'summen',
    hallo:['J|Ahoi! Ich bin der Schiffsjunge. Ich putze das Deck und hole die Taue ein.','J|Der Wind pfeift, da muss man gut festhalten.'],
    frage:['J|Tanzen? Auf dem Schiff tanzen wir bei Seegang, das zählt bestimmt!','J|Du gibst den Takt an, ich mache mit. Ahoi!'],
    fehl:['E|Der Chinesische Tanz klingt, du tippst den Takt, und der Schiffsjunge schaukelt dazu wie auf Wellen, mal zu früh, mal zu spät.','J|Hoppla, bei mir wackelt der Boden immer! Ich brauche mehr Übung.'],
    trifft:['E|Der Chinesische Tanz klingt, du tippst den Takt, und der Schiffsjunge hüpft dazu. Er trifft jede betonte Zählzeit.','J|Ahoi, ich hab ihn! Eins, zwei, drei, vier!'],
    nochmal:['J|Ich übe an Deck weiter, bis der Takt sitzt.','J|Und wenn du jemanden zum Tragen brauchst: Kisten schleppe ich gern.'],
    danach:['J|Jemand anderes tanzt für Kolja? Dann helfe ich dem Hafenarbeiter, die Kiste aus Paris zu tragen!']}),
   nuss(100,40,{art:'wissen',id:'schiff'},['E|Auf der Laterne sitzt ein winziger Nussknacker. Er flüstert: Segelschiffe brauchten Wind, darum waren sie oft wochenlang unterwegs.','P|Wochenlang? Da würde ich seekrank. Jetzt weiter!'])]};
