"use strict";
/* Raum teestube („Teestube“). Gehört zu Akt 3. */
RAEUME.teestube={titel:'Teestube',bild:'img/szenen/teestube.jpg',fertig:false,weiter:weiter('Ich glaube, es geht in der Teestube weiter, hinter dem Kaffeehaus.','Lass uns in die Teestube gehen und uns dort noch einmal genau umsehen.'),massstab:1.15,
  weg:[[14,93],[80,93],[146,93]],
  eingaenge:{bogen:[28,93]},
  orte:[
   {id:'bogen',art:'ausgang',x:10,y:48,cap:'Zurück ins Kaffeehaus',darstellung:'tuer',fuehrt:'Kaffeehaus',flaeche:[[0,15,20,85]],ziel:['kaffeehaus','vorhang']},
   {id:'teedame',art:'gespraech',x:80,y:92,cap:'Teedame',figur:'teedame',
    start:[{knoten:'hallo'}],
    knoten:{
     /* Die Teedame kommt aus England (Entscheidung 19.12.2026) und hat in Sankt Petersburg den Karawanentee lieben gelernt. Sie spricht von sich nur kurz im Satz über den Tee;
        mehr (das Heimweh, die Dose mit dem Tee von zu Hause) erzählt sie nur, wenn das Kind nachfragt. Kein Verweissatz: Wer die Herkunft des Tees gehört hat, bekommt die Frage nicht mehr
        angeboten (nicht gelernt:tee_herkunft), dafür die Nachfrage nach England (braucht gelernt:tee_herkunft), bis auch sie beantwortet ist.
        Die Antwort auf ihre Frage „Möchtest du eine Tasse Tee?“ (immer:true) hält zugleich welt.js davon ab, die beantwortete Nachfrage „der Form halber“ stehen zu lassen, wenn keine Frage übrig ist.
        Nichts davon hängt am Rätsel oder am Fortschritt. */
     hallo:{lines:['L|Willkommen in meiner kleinen Teestube. Möchtest du eine Tasse Tee?','L|Der Samowar hält das Wasser den ganzen Tag heiß.'],verweis:['L|Ja, bitte? Was darf es sein?'],optionen:[
       {text:'Woher kommt der Tee?',nicht:['gelernt:tee_herkunft'],weiter:'tee'},
       {text:'Vermissen Sie England manchmal?',braucht:['gelernt:tee_herkunft'],weiter:'heimweh'},
       {text:'Gern, eine Tasse bitte!',immer:true,weiter:'tasse'},
       {text:'Auf Wiedersehen!',ende:true}]},
     tee:{lines:['L|Mein Tee kommt aus China, auf einem langen Weg über Land, mit Kamelkarawanen. Darum heißt er hier in Russland auch Karawanentee.','L|Ich komme aus England, wo der Tee mit Schiffen übers Meer kommt. Den Karawanentee habe ich erst hier lieben gelernt.'],wissen:'tee_herkunft',optionen:[
       {text:'Vermissen Sie England manchmal?',weiter:'heimweh'},
       {text:'Danke!',ende:true}]},
     heimweh:{lines:['L|Manchmal, ja. An solchen Tagen hole ich die Dose mit dem Tee von zu Hause hervor.','L|Er ist schwarz und kräftig, mit einem Schuss Milch. Eine Tasse davon, und ich bin kurz wieder zu Hause.'],optionen:[
       {text:'Das klingt gemütlich!',ende:true}]},
     tasse:{lines:['L|Sehr gern! Hier, bitte schön.','L|Aber Vorsicht, die Tasse ist heiß!'],optionen:[
       {text:'Danke schön!',ende:true}]}}},
   {id:'spieluhr',art:'hoeren',melodie:'chinesisch',fassung:'floete',nennt:true,flagge:'hat_gehoert',x:122,y:58,cap:'Spieluhr',e:'🎶',flaeche:[[114,48,130,66]],lines:[
     'E|Auf dem Tischchen steht ein Flötenspieler aus Holz, den die Teedame aufgezogen hat. Er spielt eine hohe, hüpfende Melodie, nur mit seiner Flöte.',
     'L|Das ist der Chinesische Tanz. Im Ballett steht er für den Tee.']},
   /* Stück A von Blatt 5: die Teekarte auf dem Tresen. Statt des Taktmittippens (später mit Zielkreis, Entwurf Akt 3) vorerst eine Hörfrage mit der Flötenfassung. */
   {id:'teekarte',art:'raetsel',x:102,y:68,cap:'Teekarte',flaeche:[[92,62,110,78]],braucht:['kennt:chinesisch'],gibt:'blatt5_a',flagge:'tee_gehoert',
    sperrgrund:'P|Das ist die Teekarte der Teedame. Hast du schon die Spieluhr gehört? Dann frag die Teedame nach dem Tanz.',
    nachFund:[{hat:['blatt5_b'],ohne:['blatt5_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt5_c'],ohne:['blatt5_b'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt5_b','blatt5_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Die Teedame lässt die Spieluhr noch einmal spielen. Wie klingt der Chinesische Tanz?',
     a:['Hoch und hüpfend','Tief und schwer','Langsam und ruhig'],
     klaenge:[{melodie:'chinesisch',fassung:'floete'}],
     why:'L|Hör noch einmal: Die Melodie springt hoch hinauf und hüpft, fast wie ein kleiner Vogel.'},
    nach:['L|Hoch und hüpfend, genau! Und schau: In meiner Teekarte steckt ein Lesezeichen.','P|Das ist ein Notenstück!'],
    hinweise:['P|Auf dem Tresen liegt die Teekarte der Teedame.','P|Die Teedame lässt eine Spieluhr spielen. Hör genau hin, wie der Tanz klingt.','P|Wenn du den Tanz gehört hast, sag der Teedame, wie er klingt: hoch und hüpfend oder tief und schwer?']},
   {id:'teekisten',art:'ansehen',x:32,y:62,cap:'Teekisten',flaeche:[[22,48,44,80]],
    reaktionen:[{id:'kisten',lines:['E|Bemalte Teekisten stehen übereinander. Es duftet nach Blüten und Rauch.','P|Ob da auch Kekse drin sind?']}],
    sonst:[['E|Auf einer Kiste ist ein Vogel gemalt.'],['E|Die Kisten sind schwer und alt.']]},
   ersatz('teetochter','Tochter der Teedame',52,92,'wirtssohn','schiffsjunge',{fassung:'floete',
    hallo:['Y|Guten Tag! Ich helfe meiner Mutter in der Teestube. Ich gieße Tee ein und sticke zwischendurch.','Y|Zur Spieluhr tanze ich manchmal in der Küche, wenn Mutter nicht hinschaut.'],
    frage:['Y|Kolja hat sich verletzt? Das tut mir leid! Auf einer Bühne stand ich noch nie.','Y|Aber zum Tanz der Spieluhr kenne ich die Schritte. Soll ich es probieren?'],
    fehl:['E|Der Chinesische Tanz klingt, du tippst den Takt, und die Tochter der Teedame dreht sich dazu. Mitten im Lauf verliert sie den Takt.','Y|Oje, jetzt weiß ich nicht mehr, wo die Eins ist. Ich schaue zu viel auf meine Füße!'],
    trifft:['E|Der Chinesische Tanz klingt, du tippst den Takt, und die Tochter der Teedame dreht sich dazu. Ihre Schritte fallen genau auf die betonten Zählzeiten.','Y|Eins, zwei, drei, vier: Ich habe ihn!'],
    nochmal:['Y|Ich zähle zu Hause weiter mit, bis ich den Takt nicht mehr verliere.','Y|Und fürs Ballett kann ich Kostüme nähen. Ich sticke gern Sterne auf Jacken.'],
    danach:['Y|Jemand anderes tanzt für Kolja? Gut! Dann nähe ich dem Tanzkind ein Kostüm mit Sternen.']}),
   nuss(40,8,{art:'wissen',id:'samowar'},['E|Auf einer Papierlaterne sitzt ein winziger Nussknacker. Er flüstert: Im Samowar wird Wasser für den Tee heiß gehalten, den ganzen Tag lang.','P|Heiß! Ich bleibe lieber auf Abstand. Jetzt weiter!'])]};
