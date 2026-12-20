"use strict";
/* Raum probebuehne („Probebühne“). Gehört zu Akt 4. */
 /* Akt 4: die Probebühne (die Celesta steht hier bis zur Aufführung, Bild liegt vor) */
RAEUME.probebuehne={titel:'Probebühne',bild:'img/szenen/probebuehne.jpg',fertig:false,weiter:weiter('Ich glaube, es geht auf der Probebühne weiter.','Lass uns auf die Probebühne gehen und uns dort noch einmal genau umsehen.'),massstab:1.2,
  weg:[[14,93],[80,93],[146,93]],
  eingaenge:{saal:[112,93],luke:[24,93]},
  eintritt:[{wenn:['generalprobe'],nicht:['celesta_kaputt'],ort:'tsch_buehne'}], // die Wendung: die Celesta klingt falsch
  orte:[
   {id:'saal',art:'ausgang',x:66,y:97,cap:'Hinunter in den Zuschauerraum',darstellung:'platz',fuehrt:'Zuschauerraum',flaeche:[[40,94,120,100]],ziel:['zuschauerraum','buehne']},
   {id:'luke',art:'ausgang',x:8,y:52,cap:'Hinunter ins Kulissenlager',darstellung:'tuer',fuehrt:'Kulissenlager',flaeche:[[0,14,13,86]],braucht:['celesta_kaputt'],ziel:['kulissenlager','tuer'],
    sperrgrund:'P|Unter der Bühne liegt das Kulissenlager. Ohne Grund gehen wir dort nicht hinunter.',
    hinweise:['P|Am linken Rand der Bühne führt etwas nach unten.','P|Erst muss etwas passieren, das uns einen Grund gibt, hinunterzugehen.','P|Wenn die Celesta nicht klingt, kenne ich den Weg zum Mäusekönig: durch die Luke am linken Rand.']},
   {id:'tsch_buehne',art:'gespraech',x:132,y:90,cap:'Tschaikowski',figur:'tsch',zeige:{wenn:['akt3_ende'],nicht:['loge_frei']},
    start:[{wenn:['celesta_repariert','kennt:zuckerfee'],nicht:['loge_frei'],knoten:'repariert'},{wenn:['generalprobe','kennt:zuckerfee'],nicht:['celesta_kaputt'],knoten:'generalprobe'},{wenn:['celesta_kaputt'],knoten:'hilfe'},{wenn:['blatt7_benannt'],nicht:['celesta_darf'],knoten:'celesta'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['T|Hier auf der Probebühne steht die Celesta, unser Geheimnis. Der Instrumentenbauer hat die Frontplatte abgenommen, damit sie sich ans Theater gewöhnt.'],optionen:[
       {text:'Bis später!',ende:true}]},
     celesta:{lines:['T|Jetzt darfst du es wissen: Das hier ist die Celesta, mein Geheimnis. Ich spiele dir den Anfang eines Tanzes darauf vor.','T|Hör genau hin, wie zart sie klingt.'],vorspiel:{instrument:'celesta',melodie:'zuckerfee'},optionen:[
       {text:'Wie schön!',weiter:'vergleich'}]},
     vergleich:{lines:['T|Gleich spiele ich dieselbe Melodie auf Klavier, Harfe und Celesta. Tipp die Celesta an, dann geht es los!'],optionen:[
       {text:'Das mache ich!',setzt:['celesta_darf'],ende:true}]},
     generalprobe:{lines:['E|Alle acht Blätter liegen auf dem Pult, und die Generalprobe beginnt. Das Orchester spielt den Tanz der Zuckerfee, und alle warten auf die Celesta.','E|Doch statt des zarten Glitzerns kommt nur ein dumpfes Klopfen.'],optionen:[
       {text:'Was ist passiert?',weiter:'oeffnen'}]},
     oeffnen:{lines:['T|Das klingt ja schrecklich! Ich schaue nach.','E|Tschaikowski öffnet die Celesta. Im Kasten liegen ein Käsekrümel und ein Zettel mit einer Krone.'],optionen:[
       {text:'Was steht auf dem Zettel?',weiter:'zettel'}]},
     zettel:{lines:['P|Da steht: „Das Plättchen gehört jetzt mir! Der Mäusekönig.“ Das ist seine Schrift!'],optionen:[
       {text:'Können wir ein neues bauen lassen?',weiter:'neu'}]},
     neu:{lines:['T|Der Instrumentenbauer könnte ein neues anfertigen, aber das dauert Tage. So lange können wir nicht warten.','P|Dann holen wir das Plättchen zurück! Ich kenne den Weg durch das Kulissenlager unter der Bühne.'],optionen:[
       {text:'Dann los!',setzt:['celesta_kaputt'],ende:true}]},
     hilfe:{lines:['T|Ohne das Klangplättchen kann die Celesta nicht spielen. Der Mäusekönig sitzt im Kulissenlager, die Luke dorthin ist am linken Bühnenrand.'],optionen:[
       {text:'Ich hole es zurück!',ende:true}]},
     repariert:{lines:['T|Hör nur, die Zuckerfee klingt wieder! Du hast es geschafft.','T|Jetzt kann es beginnen. Komm in den Zuschauerraum, die Uraufführung wartet, die allererste Aufführung!'],vorspiel:{instrument:'celesta',melodie:'zuckerfee'},optionen:[
       {text:'Auf zur Uraufführung!',setzt:['loge_frei'],ende:true}]}}},
   /* Blatt 8 Stück B (Entwurf: Klavier oder Celesta?; gebaut als Zuordnen Klavier, Harfe, Celesta mit demselben Anfang) */
   {id:'celesta_b',art:'raetsel',x:86,y:62,cap:'Celesta',zeige:{wenn:['akt3_ende'],nicht:['generalprobe']},braucht:['celesta_darf'],gibt:'blatt8_b',flagge:'klangvergleich',
    sperrgrund:'P|Das ist die Celesta, aber Tschaikowski hat sie dir noch nicht gezeigt. Sprich erst mit ihm!',
    nachFund:[{hat:['blatt8_a'],lines:['P|Jetzt hast du beide Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{zuordnen:'klangvergleich',frage:['T|Ich spiele dir dieselbe Melodie auf drei Instrumenten vor, auf dem Klavier, auf der Harfe und auf der Celesta. Welcher Klang gehört zu welchem Instrument?','T|Du kannst sie so oft hören, wie du willst.'],
     paare:[{id:'v_eins',text:'Der erste Klang',vorspiel:{instrument:'klavier',melodie:'zuckerfee'},passt:'klavier'},{id:'v_zwei',text:'Der zweite Klang',vorspiel:{instrument:'harfe',melodie:'zuckerfee'},passt:'harfe'},{id:'v_drei',text:'Der dritte Klang',vorspiel:{instrument:'celesta',melodie:'zuckerfee'},passt:'celesta'}],
     antworten:[{id:'klavier',text:'Das Klavier: voll und rund'},{id:'harfe',text:'Die Harfe: weich, mit langem Nachklang'},{id:'celesta',text:'Die Celesta: zart, wie aus Glas'}],
     falsch:['T|Hör genau hin: Das Klavier klingt voll und rund.','T|Die Harfe klingt weich und schwingt lange nach.','T|Die Celesta klingt zart und geheimnisvoll, wie aus Glas. Die Harfe schwingt lange nach.']},
    nach:['T|Alle drei erkannt! Und sieh nur: Im Notenkasten der Celesta lag die ganze Zeit ein Notenstück.'],
    hinweise:['P|Tschaikowski spielt dieselbe Melodie auf drei Instrumenten.','P|Jedes Instrument hat seine eigene Klangfarbe.','P|Die Harfe klingt weich und lang, das Klavier voll und rund, die Celesta zart wie Glas.']},
   {id:'luecke',art:'raetsel',x:86,y:62,cap:'Celesta',zeige:{wenn:['generalprobe','celesta_kaputt'],nicht:['luecke_gefunden']},flagge:'luecke_gefunden',
    raetsel:{choice:'Tschaikowski spielt die Plättchen von unten nach oben. Beim dritten klingt es nur dumpf: Da fehlt eins! Es lag zwischen einem längeren und einem kürzeren Nachbarn. Wie lang muss das fehlende sein?',
     a:['Kürzer als das zweite und länger als das vierte','Länger als alle anderen Plättchen','Kürzer als alle anderen Plättchen'],
     why:'T|Denk an die Reihe: Je kürzer ein Plättchen, desto höher klingt es. Das fehlende klingt zwischen dem zweiten und dem vierten.'},
    nach:['T|Genau! Das fehlende Plättchen ist mittellang. Wir brauchen es zurück, damit die Tonleiter wieder stimmt.'],
    hinweise:['P|Die Tonleiter hat eine Lücke.','P|Lange Plättchen klingen tief, kurze hoch. Wo liegt die Lücke?','P|Die Lücke liegt zwischen dem zweiten und dem vierten Plättchen. Das fehlende muss also kürzer als das zweite und länger als das vierte sein.']},
   {id:'reparatur',art:'raetsel',x:86,y:62,cap:'Celesta',zeige:{wenn:['generalprobe','luecke_gefunden'],nicht:['celesta_repariert']},braucht:['plaettchen_da'],mit:'plaettchen',nimmt:true,flagge:'celesta_repariert',
    sperrgrund:'P|Hier fehlt das Plättchen. Das hat der Mäusekönig im Kulissenlager.',
    raetsel:{reihenfolge:'plaettchen',instrument:'celesta',frage:['T|Setz das Plättchen in die Reihe und stimm die Tonleiter ab! Tipp die Plättchen an, dann klingen sie. Die langen liegen links, die kurzen rechts.'],
     karten:[{id:'p_c5',ton:'c5',klang:'audio/spiel/celesta/c5.mp3',laenge:12,text:'ein sehr langes Plättchen'},{id:'p_d5',ton:'d5',klang:'audio/spiel/celesta/d5.mp3',laenge:11,text:'ein langes Plättchen'},{id:'p_e5',ton:'e5',klang:'audio/spiel/celesta/e5.mp3',laenge:10,text:'ein mittellanges Plättchen'},
      {id:'p_f5',ton:'f5',klang:'audio/spiel/celesta/f5.mp3',laenge:9.2,text:'ein kurzes Plättchen'},{id:'p_g5',ton:'g5',klang:'audio/spiel/celesta/g5.mp3',laenge:8.5,text:'ein sehr kurzes Plättchen'}],
     falsch:['T|Hör genau hin: Lange Plättchen klingen tiefer als kurze.','T|Das längste Plättchen klingt am tiefsten. Es kommt als Erstes.','T|Das längste Plättchen kommt als Erstes, das kürzeste als Letztes. Dazwischen hörst du die Reihenfolge selbst.']},
    nach:['T|Von tief nach hoch, und jetzt stimmt jeder Ton! Die Celesta ist wieder heil.'],
    hinweise:['P|Das Plättchen passt in die Lücke der Tonleiter.','P|Tipp die Plättchen an. Welches klingt tief, welches hoch?','P|Das längste Plättchen klingt am tiefsten. Leg sie von der längsten bis zur kürzesten.']},
   {id:'celesta_fertig',art:'ansehen',x:86,y:62,cap:'Celesta',zeige:{wenn:['generalprobe','luecke_gefunden','celesta_repariert']},
    reaktionen:[{id:'heil',lines:['E|Die Celesta ist wieder heil. Jedes Plättchen sitzt an seinem Platz.','P|Hör nur, wie sie glitzert!']}],
    sonst:[['E|Die Celesta schimmert im Lampenlicht.'],['P|Psst, sie ist unser Geheimnis!']]},
   {id:'kiste',art:'ansehen',x:42,y:72,cap:'Kiste mit Stroh',flaeche:[[26,62,58,80]],
    reaktionen:[{id:'schiff',lines:['E|Eine Holzkiste voller Stroh. Auf dem Schild ist ein Segelschiff gemalt.','P|Das ist die Kiste aus Paris! Das Stroh hat die Celesta auf der langen Reise geschützt.']}],
    sonst:[['E|Im Stroh raschelt es. Es war nur ein Strohhalm.'],['P|Weiches Stroh! Fast zu schade für Kisten.']]},
   nuss(40,28,{art:'wissen',id:'probebuehne'},['X|Ich übe hier oben schon für meinen großen Auftritt! Auf der Probebühne üben die Künstler, bevor sie auf der großen Bühne stehen.','P|Ein Übungsraum! Da liegen bestimmt Krümel. Und jetzt weiter.']),
   {id:'tuch',art:'ansehen',x:114,y:80,cap:'Tuch mit Werkzeug',flaeche:[[96,74,134,86]],
    reaktionen:[{id:'werkzeug',lines:['E|Auf einem dunklen Tuch liegen ein Hämmerchen und ein paar glänzende Metallstreifen.','P|Daraus macht der Instrumentenbauer die Klangplättchen. Fass sie lieber nicht an!']}],
    sonst:[['E|Das Hämmerchen ist ganz klein, wie für eine Puppe.'],['E|Die Plättchen glänzen im Licht.']]}]};
