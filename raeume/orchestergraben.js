"use strict";
/* Raum orchestergraben („Orchestergraben“). Gehört zu Akt 2; enthält auch Orte aus Akt 4. */
RAEUME.orchestergraben={musik:'orchester',titel:'Orchestergraben',bild:'img/szenen/orchestergraben.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, im Orchestergraben.','Lass uns hinunter in den Orchestergraben gehen und uns dort noch einmal genau umsehen.'),massstab:1.3,
  /* Während einer Probe sitzen die Musiker im Bild (die Probe der Streicher bis zum Auftrag, die der Flöten nach den Kulissen bis Blatt 4), sonst liegen die Instrumente auf den Stühlen */
  bilder:[{nicht:['auftrag2'],bild:'img/szenen/orchestergraben-probe.jpg'},{wenn:['buehnenbild_steht'],nicht:['blatt4_benannt'],bild:'img/szenen/orchestergraben-probe.jpg'},{wenn:['akt3_ende'],bild:'img/szenen/orchestergraben-probe.jpg'}], // Akt 4: voll besetzt
  weg:[[14,93],[80,93],[146,93]],
  eingaenge:{treppe:[24,93]},
  /* Auftakt: beim ersten Betreten probt das Orchester (Streicher), dann bricht der Dirigent ab und gibt den Auftrag (geführt); nach den Kulissen proben die Flöten. */
  eintritt:[{nicht:['gehoert:ouverture'],ort:'orchester'},{nicht:['auftrag2'],ort:'dirigent_auftakt'},{wenn:['buehnenbild_steht'],nicht:['gehoert:rohrfloeten'],ort:'floeten'},{akt:4,wenn:['akt3_ende'],nicht:['auftrag4'],ort:'dirigent'}],
  orte:[
   {id:'treppe',art:'ausgang',x:4,y:52,cap:'Hinauf in den Zuschauerraum',darstellung:'tuer',fuehrt:'Zuschauerraum',flaeche:[[0,32,8,72]],ziel:['zuschauerraum','graben']},
   /* Die Musiker sitzen auf den Stühlen links und in der Mitte; geprobt wird nur, wenn die Geschichte es vorsieht (probe), dazwischen stimmen sie. */
   {id:'orchester',art:'hoeren',melodie:'ouverture',fassung:'streicher',nennt:true,flagge:'hat_gehoert',x:40,y:58,cap:'Orchester',e:'🎻',flaeche:[[24,42,62,70]],zeige:{nicht:['buehnenbild_steht']},
    probe:{nicht:['auftrag2'],pause:['P|Psst, die Musiker stimmen noch ihre Instrumente. Gleich wird weitergeprobt!']},
    lines:['P|Psst! Das ist die Ouvertüre, und die Geigen spielen schnell und leicht, hell wie Schneeflocken im Wind.']},
   /* Nach der Katastrophe: Die Kulissen stehen, die drei Flöten proben (Ortsfassung floeten), der Dirigent nennt den Tanz der Rohrflöten. */
   {id:'floeten',art:'hoeren',melodie:'rohrfloeten',fassung:'floeten',nennt:true,flagge:'hat_gehoert',x:40,y:58,cap:'Flöten',e:'🎶',flaeche:[[24,42,62,70]],zeige:{wenn:['buehnenbild_steht'],nicht:['akt3_ende']},
    probe:{nicht:['blatt4_benannt'],pause:['P|Die Flötenspieler machen gerade Pause und putzen ihre Flöten.']},
    lines:['G|Drei Flöten spielen jetzt für uns, hell und hüpfend wie kleine Vögel. Flöten sind Holzbläser, genau wie das tiefe Fagott.','G|Schön! Geh hinauf in den Zuschauerraum: Gleich geht der Vorhang auf, und wir proben den Tanz der Rohrflöten mit Bühnenbild.']},
   {id:'dirigent_auftakt',art:'gespraech',x:100,y:92,cap:'Dirigent',figur:'dirigent',zeige:{wenn:['kennt:ouverture'],nicht:['auftrag2']},gefuehrt:true,
    start:[{knoten:'abbruch'}],
    knoten:{
     abbruch:{lines:['G|Halt, halt, kurze Pause! Die Ouvertüre klappt schon gut, nur noch etwas leichter.','G|Ach, du bist das Kind aus der Kindergruppe, das Tschaikowskis Notenblätter sucht?'],optionen:[
       {text:'Ja! Zwei habe ich schon gefunden.',weiter:'auftrag'}]},
     auftrag:{lines:['G|Wunderbar! Ohne die übrigen Blätter kann ich die nächsten Stücke nämlich nicht proben.','G|Bring Tschaikowski noch zwei, bevor wir mit dem Bühnenbild proben. Ballettmeister Iwanow wartet schon auf die Noten.'],optionen:[
       {text:'Das mache ich!',weiter:'woerter'}]},
     woerter:{lines:['G|Eins noch: Wer Musik macht, muss sagen können, wie sie klingt. Ist sie schnell oder langsam? Laut oder leise? Hoch oder tief?','G|Mit diesen drei Wortpaaren kannst du jede Musik beschreiben.'],wissen:'beschreiben',
       verweis:['G|Schnell oder langsam, laut oder leise, hoch oder tief: So beschreibt man Musik.'],optionen:[
       {text:'Verstanden!',weiter:'frage'}]},
     frage:{lines:['G|Dann sag du mir: Wie war die Ouvertüre eben?'],optionen:[
       {text:'Schnell und leise',weiter:'richtig'},
       {text:'Langsam und laut',weiter:'anders'},
       {text:'Langsam und leise',weiter:'anders'}]},
     anders:{lines:['G|Hör noch einmal hin: Die Geigen sind gelaufen, nicht geschritten, also schnell. Und laut wurde es nie.','G|Schnell und eher leise. Dazu klang sie hoch und hell.'],optionen:[
       {text:'Und warum hell?',weiter:'hell'}]},
     richtig:{lines:['G|Genau! Schnell und eher leise. Dazu klang sie hoch und hell.'],optionen:[
       {text:'Und warum hell?',weiter:'hell'}]},
     hell:{lines:['G|Streicher sind die Instrumente mit Saiten, die man streicht oder zupft. In der Ouvertüre haben die tiefsten von ihnen Pause: die Celli und die Kontrabässe.','G|Darum klingt sie so leicht. Und jetzt: Viel Glück bei der Suche!'],wissen:'ouverture',
       verweis:['G|Hell klingt sie, weil die Celli und die Kontrabässe Pause haben. Viel Glück bei der Suche!'],optionen:[
       {text:'Ich helfe Ihnen!',setzt:['auftrag2'],ende:true}]}}},
   {id:'dirigent',art:'gespraech',x:100,y:92,cap:'Dirigent',figur:'dirigent',zeige:{wenn:['auftrag2']},
    start:[{wenn:['akt3_ende'],nicht:['auftrag4'],knoten:'stimmen'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['G|Na, wie geht die Suche? Ich brauche bald neue Noten für die Probe.'],verweis:['G|Ja, was gibt es?'],optionen:[
       {text:'Wie beschreibt man Musik?',weiter:'woerter'},
       {text:'Wer ist Iwanow?',weiter:'iwanow'},
       {text:'Wie sitzt ein Orchester?',braucht:['auftrag4'],weiter:'sitzen'},
       {text:'Bis später!',ende:true}]},
     /* Akt 4, Auftakt: stimmen, der Auftrag und die vier Familien (Stunde 7) */
     stimmen:{lines:['G|Da bist du ja! Hör einmal: Gleich stimmen sich alle Musiker. Die Oboe spielt den Ton A, und danach richtet sich das ganze Orchester.','G|Die Oboe gibt den Ton an, und alle stimmen ihre Instrumente danach, bis alles zusammenklingt.'],optionen:[
       {text:'Und was passiert jetzt?',weiter:'generalprobe'}]},
     generalprobe:{lines:['G|Morgen ist Generalprobe. Für zwei Tänze fehlen mir aber noch die Noten: für einen schnellen, stampfenden und für einen ganz zarten.','G|Tschaikowski hat sechs Blätter auf seinem Pult. Hilf ihm, die letzten beiden zu finden!'],optionen:[
       {text:'Wer sitzt hier eigentlich alles?',weiter:'familien'}]},
     familien:{lines:['G|Ein Orchester besteht aus vier Familien: den Streichern, den Holzbläsern, den Blechbläsern und dem Schlagwerk.','G|Bei den Streichern streicht oder zupft man die Saiten, bei den Holz- und Blechbläsern bläst man hinein, und das Schlagwerk schlägt man. Dazu kommen Instrumente wie die Harfe und die Celesta.'],wissen:'familien',
       verweis:['G|Streicher, Holzbläser, Blechbläser und Schlagwerk: Das sind die vier Familien.'],optionen:[
       {text:'Ich helfe Ihnen!',setzt:['auftrag4'],ende:true}]},
     sitzen:{lines:['G|Jede Familie hat meistens ihren Platz. Vorn bei mir sitzen die Streicher, dahinter die Holzbläser, dahinter die Blechbläser, und ganz hinten das Schlagwerk.','G|Warum? Die leisen Instrumente sitzen vorn und die lauten hinten, damit sie die leisen nicht übertönen.'],wissen:'sitzordnung',
       verweis:['G|Vorn sitzen die leisen Streicher, ganz hinten das laute Schlagwerk.'],optionen:[
       {text:'Danke!',ende:true}]},
     woerter:{lines:['G|Schnell oder langsam, laut oder leise, hoch oder tief.','G|Mit diesen drei Wortpaaren kannst du jede Musik beschreiben.'],wissen:'beschreiben',
       verweis:['G|Wie klingt die Musik? Schnell oder langsam, laut oder leise, hoch oder tief.'],optionen:[
       {text:'Danke!',ende:true}]},
     iwanow:{lines:['G|Lew Iwanow ist unser Ballettmeister. Er denkt sich die Tänze aus und übt sie mit euch Kindern.','G|Bald probt er die Tänze aus dem Reich der Süßigkeiten.'],optionen:[
       {text:'Danke!',ende:true}]}}},
   /* Stück A von Blatt 3: das Dirigentenpult (schnell und langsam, laut und leise), zwei Durchgänge, kein Scheitern; das Orchester probt dabei */
   {id:'pult',art:'raetsel',x:80,y:56,cap:'Dirigentenpult',flaeche:[[70,50,92,80]],braucht:['auftrag2'],gibt:'blatt3_a',
    sperrgrund:'G|Das Pult brauche ich gleich selbst. Einen Moment noch!',
    nachFund:[{hat:['blatt3_b'],ohne:['blatt3_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt3_c'],ohne:['blatt3_b'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt3_b','blatt3_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{dirigieren:'ouverture',fassung:'orchester',regler:{tempo:['sehr langsam','langsam','mittel','schnell','sehr schnell'],laut:['sehr leise','leise','mittel','laut','sehr laut']},start:{tempo:2,laut:2},
     durchgaenge:[{auftrag:['G|Du darfst ans Pult! Stell dir Schnee vor, der leise und schnell durch die Luft wirbelt. Dirigiere so!'],ziel:{tempo:[3,4],laut:[0,1]},geschafft:['G|Genau so! Leise und schnell, wie Schneeflocken.']},
      {auftrag:['G|Und jetzt ein Riese, der durch den Schnee stapft: langsam und ganz laut!'],ziel:{tempo:[0,1],laut:[3,4]},geschafft:['G|Bravo! Langsam und laut, da wackeln die Fenster.']}],
     rueckmeldung:{tempo:{zu_langsam:['G|Das schleicht ja! Etwas schneller.'],zu_schnell:['G|Das war eher ein Schneesturm! Etwas langsamer.']},laut:{zu_leise:['G|Ich höre fast nichts. Etwas lauter!'],zu_laut:['G|Das ist ja ein Donnerwetter! Etwas leiser.']}}},
    nach:['G|Du dirigierst, als hättest du nie etwas anderes gemacht! Hier, das lag in meiner Mappe. Es gehört bestimmt zu Tschaikowskis Blättern.'],
    hinweise:['P|Am Pult liegt ein Taktstock.','P|Der Dirigent sagt genau, wie die Musik klingen soll: schnell oder langsam, laut oder leise.','P|Erst leise und schnell, dann langsam und laut. Stell die Regler so ein, wie der Dirigent es sagt.']},
   /* Akt 4: das ganze Orchester probt, sobald die Noten da sind (Trepak nach Blatt 7, Zuckerfee nach Blatt 8); sonst stimmen die Musiker */
   {id:'orchester_trepak',akt:4,art:'hoeren',melodie:'trepak',fassung:'orchester',flagge:'hat_gehoert',x:40,y:58,cap:'Orchester',e:'🎻',flaeche:[[24,42,62,70]],zeige:{wenn:['akt3_ende','buehnenbild_steht'],nicht:['blatt8_benannt']},
    probe:{wenn:['blatt7_benannt'],pause:['E|Die Musiker stimmen ihre Instrumente. Für den Trepak fehlen dem Orchester noch die Noten.']},
    lines:['E|Das ganze Orchester spielt den Trepak, schnell, laut und stampfend.','G|Am Schluss wird der Tanz immer schneller, und am Ende fliegt alles davon!']},
   {id:'orchester_zuckerfee',akt:4,art:'hoeren',melodie:'zuckerfee',fassung:'orchester',flagge:'hat_gehoert',x:40,y:58,cap:'Orchester',e:'🎻',flaeche:[[24,42,62,70]],zeige:{wenn:['akt3_ende','buehnenbild_steht','blatt8_benannt','kennt:zuckerfee']},
    probe:{wenn:['blatt8_benannt'],pause:['E|Die Musiker stimmen ihre Instrumente.']},
    lines:['E|Das ganze Orchester spielt den Tanz der Zuckerfee, ganz zart und leise.','G|Hörst du die Lücke für die Celesta? Die brauchen wir morgen unbedingt.']},
   /* Blatt 7, Stück B: die Koffer sind umgefallen (Familien sortieren), dann der Sitzplan; erst danach lässt der Dirigent einzelne Musiker spielen (Stück A) */
   {id:'koffer',akt:4,art:'raetsel',x:132,y:92,cap:'Umgefallene Koffer',flaeche:[[122,84,146,98]],zeige:{wenn:['auftrag4']},braucht:['gelernt:familien'],flagge:'familien_sortiert',
    sperrgrund:'P|Hier ist ein Stapel Instrumentenkoffer umgefallen. Frag erst den Dirigenten nach den Familien im Orchester!',
    raetsel:{zuordnen:'familien',frage:['G|Vor der Probe ist ein Stapel Instrumentenkoffer umgefallen, und die Schilder sind abgegangen. Sortiere die Instrumente in ihre Familien!','G|Frag dich bei jedem: Wie macht es seinen Ton?'],
     paare:[{id:'i_geige',text:'Die Geige',passt:'streicher'},{id:'i_klarinette',text:'Die Klarinette',passt:'holz'},{id:'i_trompete',text:'Die Trompete',passt:'blech'},{id:'i_pauke',text:'Die Pauke',passt:'schlag'}],
     antworten:[{id:'streicher',text:'Streicher: mit dem Bogen gestrichen oder gezupft'},{id:'holz',text:'Holzbläser: geblasen, früher alle aus Holz'},{id:'blech',text:'Blechbläser: aus Metall, geblasen'},{id:'schlag',text:'Schlagwerk: geschlagen'}],
     falsch:['G|Hm, überleg: Wie macht jedes Instrument seinen Ton? Man streicht, bläst oder schlägt es.','G|Die Geige streicht man mit dem Bogen, in die Klarinette bläst man.','G|Die Trompete ist aus Blech, und die Pauke schlägt man.']},
    nach:['G|Jeder Koffer steht bei seiner Familie. Jetzt weißt du, wer zu wem gehört!'],
    hinweise:['P|Die Koffer sind durcheinander gefallen.','P|Frag dich, wie jedes Instrument seinen Ton macht: streichen, blasen oder schlagen.','P|Die Geige gehört zu denen mit dem Bogen, die Klarinette zum Holz, die Trompete zum Blech und die Pauke zum Schlagwerk.']},
   {id:'sitzplan',akt:4,art:'raetsel',x:66,y:86,cap:'Sitzplan',flaeche:[[56,81,78,92]],zeige:{wenn:['auftrag4']},braucht:['familien_sortiert','gelernt:sitzordnung'],flagge:'sitzplan_gelegt',
    sperrgrund:'P|Das ist der Sitzplan des Orchesters. Sortiere erst die Koffer, und frag den Dirigenten, wie das Orchester sitzt!',
    raetsel:{zuordnen:'sitzplan',frage:['G|Das ist mein Sitzplan, aber die Schilder sind durcheinander. Setz jede Familie an ihren Platz!','G|Denk daran: Die Leisen sitzen vorn, die Lauten hinten.'],
     paare:[{id:'s_streicher',text:'Die Streicher',passt:'vorn'},{id:'s_holz',text:'Die Holzbläser',passt:'zweite'},{id:'s_blech',text:'Die Blechbläser',passt:'dritte'},{id:'s_schlag',text:'Das Schlagwerk',passt:'hinten'}],
     antworten:[{id:'vorn',text:'Ganz vorn, beim Dirigenten'},{id:'zweite',text:'Dahinter, in der zweiten Reihe'},{id:'dritte',text:'Dahinter, in der dritten Reihe'},{id:'hinten',text:'Ganz hinten'}],
     falsch:['G|Nicht ganz. Überleg, wie laut die Familien sind: Wer ist leise, wer ist laut?','G|Die Streicher sind leise und sitzen deshalb vorn bei mir. Ganz hinten sitzt das laute Schlagwerk.','G|Dahinter kommen die Holzbläser, und erst danach die lauteren Blechbläser.']},
    nach:['G|Alles am richtigen Platz! Jetzt darfst du hören, wer was spielt.'],
    hinweise:['P|Der Sitzplan hat vier Reihen.','P|Die leisen Instrumente sitzen vorn, die lauten hinten.','P|Vorn die Streicher, dahinter die Holzbläser, dahinter die Blechbläser, ganz hinten das Schlagwerk.']},
   {id:'solisten',akt:4,art:'raetsel',x:130,y:70,cap:'Wer spielt da?',flaeche:[[120,62,142,80]],zeige:{wenn:['auftrag4']},braucht:['sitzplan_gelegt'],gibt:'blatt7_a',flagge:'klaenge_erkannt',
    sperrgrund:'P|Der Dirigent lässt erst einzelne Musiker spielen, wenn das Orchester auf seinen Plätzen sitzt. Leg erst den Sitzplan!',
    nachFund:[{hat:['blatt7_b'],lines:['P|Jetzt hast du beide Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{zuordnen:'solisten',frage:['G|Jetzt lasse ich einzelne Musiker eine kurze Stelle spielen. Wer spielt da? Du kannst jeden Klang so oft hören, wie du willst.'],
     paare:[{id:'w_eins',text:'Der erste Klang',vorspiel:{instrument:'floete',melodie:'rohrfloeten'},passt:'floete'},{id:'w_zwei',text:'Der zweite Klang',vorspiel:{instrument:'kontrabass',melodie:'trepak'},passt:'kontrabass'},
      {id:'w_drei',text:'Der dritte Klang',vorspiel:{instrument:'harfe',melodie:'walzer'},passt:'harfe'},{id:'w_vier',text:'Der vierte Klang',vorspiel:{instrument:'glockenspiel',melodie:'marsch'},passt:'glockenspiel'}],
     antworten:[{id:'floete',text:'Die Flöte: hell und luftig'},{id:'kontrabass',text:'Der Kontrabass: tief und brummig'},{id:'harfe',text:'Die Harfe: weich, mit langem Nachklang'},{id:'glockenspiel',text:'Das Glockenspiel: hell und klingend'}],
     falsch:['G|Hör noch einmal hin: Zwei Klänge sind hell, einer ist tief und einer weich.','G|Die Flöte klingt hell und luftig, der Kontrabass tief und brummig.','G|Die Harfe klingt weich, das Glockenspiel wie kleine Glocken.']},
    nach:['G|Alle vier erkannt! Der Paukenspieler hat zugehört. Unter dem Kästchen für seine Schlägel lag ein Notenstück.'],
    hinweise:['P|Der Dirigent will wissen, wer da spielt.','P|Tipp jeden Klang an. Ist er tief oder hoch, weich oder hell?','P|Der Kontrabass klingt tief, die Flöte hell und luftig, die Harfe weich und das Glockenspiel wie kleine Glocken.']},
   {id:'buehnenkante',art:'ansehen',x:80,y:13,cap:'Rand der Bühne',flaeche:[[30,8,130,20]],
    reaktionen:[{id:'graben',wissen:'orchestergraben',lines:['G|Siehst du dort oben den Rand der Bühne? Wir Musiker sitzen tiefer, hier im Orchestergraben.','P|So sehen die Gäste die Tänzer und hören trotzdem jeden Ton.']}],
    sonst:[['E|Die Lampen am Bühnenrand leuchten warm.'],['P|Da oben tanzen sie. Hier unten spielt die Musik.']]},
   {id:'pauken',art:'ansehen',x:130,y:40,cap:'Pauken',flaeche:[[114,32,150,48]],
    reaktionen:[{id:'bumm',lines:['G|Hinten stehen unsere Kesselpauken. Man kann sie stimmen wie eine Geige, und schlägt man fest, klingen sie wie Donner.','P|Bumm! Ich habe nur ganz leise geklopft.']}],
    sonst:[['E|Die Felle der Pauken glänzen.'],['E|Neben den Pauken lehnen Kontrabässe.']]},
   /* B1: Der Kontrabass des Bühnenbauers steht nach dem Geschenk hier bei den anderen Bässen und ist spielbar (WELT.spielen) */
   {id:'kontrabass',art:'ansehen',x:155,y:66,cap:'Kontrabass',flaeche:[[151,49,160,74]],zeige:{wenn:['instrument:kontrabass']},spielbar:'kontrabass',
    reaktionen:[{id:'da',lines:['E|Rechts bei den anderen Bässen lehnt jetzt der Kontrabass des Bühnenbauers.','P|Tipp ihn an, dann kannst du auf ihm spielen.']}],
    sonst:[['G|Der Kontrabass ist das größte Streichinstrument im Orchester, sogar größer als du.'],['E|Seine dicken Saiten brummen leise.']],
    spielsaetze:{walzer:['P|Ein Walzer, ganz tief gebrummt!'],marsch:['P|Ein Marsch für Riesen!'],zuckerfee:['P|Die Zuckerfee, aber ganz tief. Lustig!'],
     ouverture:['P|Die Ouvertüre klingt jetzt wie ein Bär.'],rohrfloeten:['P|Rohrflöten auf dem Kontrabass? Das brummt!'],
     trepak:['P|Der Trepak auf dem Kontrabass? Da stolpert der Bär!'],chinesisch:['P|Der Chinesische Tanz, ganz tief. Wie ein hüpfender Bär!'],arabisch:['P|Der Arabische Tanz klingt auf dem Kontrabass wie ein Brummen im Schlaf.']}},
   nuss(150,30,{art:'instrument',id:'kleinetrommel'},['X|Erwischt, gleich neben den Pauken! Nimm meine kleine Trommel und trommle schön.','P|Sie steckt in deiner Tasche. Und weiter mit den Notenblättern!'])]};
