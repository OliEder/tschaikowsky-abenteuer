"use strict";
/* Raum foyer („Foyer des Theaters“). Gehört zu Akt 1. */
RAEUME.foyer={titel:'Foyer des Theaters',bild:'img/szenen/foyer.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, im Foyer.','Lass uns ins Foyer gehen und uns dort noch einmal genau umsehen.'),massstab:1.05,
  weg:[[10,88],[80,88],[150,88]],
  eingaenge:{eingang:[24,88],buero:[112,88],ballettsaal:[127,88],zuschauerraum:[140,88]}, // neben den Türen, nicht davor
  eintritt:[{nicht:['pip_da'],ort:'tsch_anfang'}],
  orte:[
   /* Anfangsszene: geführt, wenige Antworten. Die Gabe des Stadtplans setzt das Wissen über Tschaikowski, Ballett und Blätter; Pip setzt am Ende pip_da und nb_da.
      Die Szene ist geführt (gefuehrt:true): Die Ansicht bietet kein „Gespräch beenden“ und kein Escape, jeder Knoten führt ohne Bedingung zu einem Ende (pruefung.js).
      Wer die Seite neu lädt oder zurückgeht, beginnt beim nächsten Betreten (oder Antippen) neu, nach der Gabe bei Pip. */
   {id:'tsch_anfang',art:'gespraech',x:67,y:86,cap:'Tschaikowski',figur:'tsch',zeige:{nicht:['pip_da']},gefuehrt:true,
    start:[{wenn:['hat_karte'],knoten:'stolpern'},{knoten:'anfang'}],
    knoten:{
     anfang:{lines:['E|Sankt Petersburg, im Dezember. Im Foyer des Mariinski-Theaters ist es warm und hell.','E|Du tanzt in der Kindergruppe. Heute wird das neue Ballett „Der Nussknacker“ geprobt.'],optionen:[
       {text:'Wer kommt denn da so eilig?',weiter:'tsch'}]},
     tsch:{lines:['T|Ah, du bist aus der Kindergruppe! Ich bin Pjotr Iljitsch Tschaikowski, der Komponist.','T|Ich habe die Musik zum Nussknacker geschrieben. Und jetzt ist etwas Schlimmes passiert!'],optionen:[
       {text:'Was ist denn passiert?',weiter:'weg'}]},
     /* B12 (K32): Das Kind fragt gleich nach dem Mäusekönig (Pflichtfrage der geführten Szene); die Szene läuft nur einmal, danach lässt sich das nicht mehr fragen. */
     weg:{lines:['T|Meine Notenblätter sind verschwunden! Bald ist die Aufführung, und ohne Noten kann das Orchester nicht spielen.','T|Zuletzt hatte ich sie auf dem Christbaummarkt. Wenn du mich fragst: Das war der Mäusekönig.'],wissen:'christbaummarkt',optionen:[
       {text:'Der Mäusekönig?',weiter:'koenig'}]},
     koenig:{lines:['T|In der Geschichte vom Nussknacker will der Mäusekönig immer etwas haben, mal Zuckerwerk, mal Marzipan.','T|Warum also nicht meine Noten? Nun ja, vielleicht ist er auch unschuldig.'],optionen:[
       /* die einzige Antwort mit dem Stadtplan (jede gebende Antwort zählt im Suchlauf eigens); gibt hängt an Antworten, nicht an Knoten:
          die Ansicht zeigt den Stadtplan in der Leiste erst nach den Zeilen des Knotens karte */
       {text:'Kann ich Ihnen helfen?',setzt:['kennt_tsch','hat_karte','blatt_geklaut','kennt_ballett'],gibt:'karte',weiter:'karte'}]},
     karte:{lines:['T|Das wäre wunderbar! Fang auf dem Christbaummarkt an. Hier ist ein Stadtplan, damit du dich in Sankt Petersburg nicht verirrst.', // die Regel der Anlaufstelle hört jedes Kind mit dem Stadtplan
       'T|Komm zu mir, sobald du etwas Neues gefunden hast. Mein Arbeitszimmer ist gleich hinter dem Büro.'],optionen:[
       {text:'Bis bald!',weiter:'stolpern'}]},
     stolpern:{lines:['E|Tschaikowski eilt zur Probe. Du drehst dich um und stolperst fast über etwas Kleines, Braunes.','P|Hoppla! Vorsicht, hier unten wohne ich!'],optionen:[
       {text:'Eine Maus!',weiter:'pip'},
       {text:'Entschuldigung!',weiter:'pip'}]},
     pip:{lines:['P|Ich bin Pip, die Theatermaus. Ich habe alles gehört, und ich helfe dir suchen!','P|Wir leben von den Krümeln, die die Gäste nach der Vorstellung liegen lassen. Bleiben die Gäste weg, hat meine Familie nichts zu essen.'],optionen:[
       {text:'Erzähl mir von deiner Familie!',weiter:'reste'},
       {text:'Gern, Pip!',weiter:'notiz'}]},
     reste:{lines:['P|Wir sind elf Mäuse und wohnen unter der Bühne. Jeder hat sich dort einen schönen Schlafplatz gebaut. Aber den besten hat meine Oma: Sie schläft in einem alten Ballettschuh.','P|Wird das Ballett ein Erfolg, kommen viele Gäste. Und viele Gäste machen viele Krümel!'],optionen:[
       {text:'Dann suchen wir zusammen!',weiter:'notiz'}]},
     notiz:{lines:['P|Hier hast du mein Notizbuch. Schreib dir alles auf, dann vergisst du nichts.','P|Und wenn du nicht weiterweißt, tipp mich einfach an!'],wissen:'anfang',leuchtet:['pip'],optionen:[ // der Pip-Knopf leuchtet einmal auf
       {text:'Los geht’s!',setzt:['pip_da','nb_da'],ende:true}]}}},
   /* Türen des Foyers: ganz antippbar (flaeche über dem Türblatt); verschlossene sagen, wohin sie führen und wann man hindurch kann (fuehrt) */
   {id:'eingangstuer',art:'ausgang',x:8,y:59,cap:'Eingangstür',darstellung:'tuer',ziel:['theater_aussen','tuer'],braucht:['pip_da'],fuehrt:'Platz vor dem Theater',flaeche:[[0,26,18,85]],
    sperrgrund:'E|Diese Tür führt hinaus auf den Platz vor dem Theater. Aber hier im Foyer wartet noch jemand auf dich.',
    hinweise:['P|Die Notenblätter liegen bestimmt nicht alle hier im Foyer.','P|Mit dem Stadtplan kommen wir in die Stadt. Aber erst müssen wir hinaus.','P|Tschaikowski war zuletzt auf dem Christbaummarkt. Geh links durch die Eingangstür hinaus.']},
   {id:'garderobe',art:'ansehen',x:49,y:60,cap:'Garderobe',zeige:{wenn:['pip_da']},
    reaktionen:[{id:'mantel',wissen:'garderobe',lines:['P|Hier geben die Gäste im Winter ihre dicken Mäntel ab. In den Taschen finde ich manchmal Kekskrümel!','E|Auf dem Tresen steht eine kleine Glocke. Ding!']}],
    sonst:[['E|Ding! Die Glocke klingt hell durch das Foyer.'],['E|An den Haken hängt gerade kein einziger Mantel.']]},
   {id:'hausplan',art:'ansehen',x:78,y:50,cap:'Hausplan',zeige:{wenn:['pip_da']},
    reaktionen:[{id:'plan',lines:['E|Eine Skizze des Hauses, in einen Rahmen gehängt.','P|Siehst du die vielen Räume? Nicht alle kennen wir schon. Das Theater ist größer, als es von außen aussieht.']}],
    sonst:[['E|Zimmer neben Zimmer: Der Plan sieht aus wie ein Labyrinth.'],['P|Auf dem Plan finde ich jeden Weg, nur den zum Käse nicht.']]},
   /* Zehn-Uhr-Tor: der Sperrgrund passt vor und nach der Anfangsszene; die Hinweise passen vor und nach zehn Uhr (Stufe 3 führt zum Markt) */
   {id:'buerotuer',art:'ausgang',x:96,y:63,cap:'Tür zum Büro',darstellung:'tuer',ziel:['buero','strasse'],braucht:['pip_da','zehn_uhr'],fuehrt:'Büro',flaeche:[[90,49,101,77]],sperrgrund:'E|Das Büro ist noch zugesperrt. Die Verwaltung öffnet erst um zehn Uhr.',
    hinweise:['P|Im Theater gibt es mehr als dieses Foyer.','P|Hinter einer dieser Türen wird gearbeitet. Aber nicht vor zehn Uhr.','P|Die Tür in der Mitte führt ins Büro. Ist es noch nicht zehn Uhr, suchen wir erst auf dem Christbaummarkt.']},
   /* Ballettsaal: öffnet mit dem Auftrag des Dirigenten (Akt 2) */
   {id:'ballettsaal',art:'ausgang',x:116,y:46,cap:'Rundbogentür',zeige:{wenn:['pip_da']},darstellung:'tuer',fuehrt:'Ballettsaal',flaeche:[[108,38,124,77]],ziel:['ballettsaal','tuer'],braucht:['auftrag2'],
    sperrgrund:'P|Über der Rundbogentür hängen zwei Ballettschuhe. Das ist der Weg zum Ballettsaal, aber die Kinder üben heute noch ohne uns!',
    hinweise:['P|Hinter dieser Tür wird getanzt.','P|Erst braucht das Orchester deine Hilfe.','P|Wenn dir der Dirigent im Orchestergraben einen Auftrag gegeben hat, geht die Tür zum Ballettsaal auf.']},
   {id:'buehne',art:'ansehen',x:136,y:63,cap:'Schmale Tür',zeige:{wenn:['pip_da']},fuehrt:'Bühne',flaeche:[[133,49,140,77]],
    reaktionen:[{id:'tuer',wissen:'buehne',lines:['P|Die schmale Tür in der Seitenwand führt zur Bühne. Sie ist abgeschlossen.','P|Dahinter wird heute noch gebaut und gemalt. Komm später wieder!']}],
    sonst:[['E|Von der Bühne dringt ein dumpfes Hämmern herüber.'],['P|Die Tür zur Bühne geht heute nicht auf.']]},
   {...nuss(116,25,{art:'instrument',id:'triangel'},['X|Von hier oben über der Rundbogentür sehe ich alles! Nimm meine Triangel. Ting!','P|Sie steckt in deiner Tasche. Und weiter mit den Notenblättern!']),zeige:{wenn:['pip_da']}},
   /* Übergang in Akt 2: Mit akt1_ende geht die blau-goldene Tür auf (dahinter stimmt das Orchester); beim ersten Durchgehen zeigt die Ansicht den Abschluss von Akt 1 */
   {id:'zuschauerraum',art:'ausgang',x:155,y:45,cap:'Blaue Tür',zeige:{wenn:['pip_da']},darstellung:'tuer',fuehrt:'Zuschauerraum',flaeche:[[147,30,160,85]],ziel:['zuschauerraum','tuer'],braucht:['akt1_ende'],
    akt_ende:1,uebergang:['E|Zwei Blätter liegen wieder auf Tschaikowskis Pult. Der erste Akt ist geschafft!','P|Hörst du? Hinter der blau-goldenen Tür stimmt das Orchester. Komm, wir gehen hinein!'],
    sperrgrund:'P|Hinter der blau-goldenen Doppeltür liegt der Zuschauerraum. Sie geht erst auf, wenn Tschaikowski seine ersten Blätter zurückhat.',
    hinweise:['P|Hinter dieser Tür sitzen abends die Gäste.','P|Die Tür geht auf, wenn die erste Probe beginnt.','P|Bring Tschaikowski zwei ganze Blätter. Danach geht die blau-goldene Tür auf.']}]};
