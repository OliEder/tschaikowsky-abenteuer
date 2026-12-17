"use strict";
/* Akt-1-Ausschnitt der Spielwelt (Prototyp 2): Markt, Theater (Außenansicht, Foyer als Verteiler, Büro, Arbeitszimmer), Buchladen (Außenansicht, Laden). Koordinaten 160×100.
   Die Lagen der Orte, Wege und Stationen sind aus den Bildern unter img/szenen/ und img/karte.jpg gelesen. Die Ansicht zeigt jedes Bild (1280×714) unverzerrt und
   seitlich beschnitten (image 160×100, preserveAspectRatio xMidYMid slice): y = Pixel/7,14 und x = (Pixel − 640)/7,14 + 80; sichtbar sind die Pixel 69 bis 1211.
   Was links oder rechts davon liegt, gibt es im Spiel nicht (abgeschnitten sind die rechte Tür im Büro zur Hälfte, die linke Tür im Arbeitszimmer fast ganz,
   die blaue Tür im Foyer zur Hälfte). Wege und Eingänge liegen so, dass die Figur mit dem Maßstab des Raums ganz im Bild steht.
   Die Texte laufen ohne Aufnahme (fertig:false). Sprecher wie in data.js: E Erzählerin, T Tschaikowski, P Pip, K Mäusekönig, B Buchhändler, D Drehorgelspieler;
   seit Akt 2 G Dirigent, H Händlerin, Z Bühnenbauer, W Warja, N Kolja, S Sonja; seit Akt 3 I Iwanow, R Wirt, L Teedame, M Matrose, F Hafenarbeiter, C Instrumentenbauer,
   O Kaffeehausmusiker, J Schiffsjunge, U Wirtssohn, Y Tochter der Teedame.
   Das Spiel beginnt im Foyer mit der Anfangsszene (foyer.tsch_anfang, ausgelöst durch eintritt beim Betreten, bis pip_da). Sie setzt das Vorwissen
   (kennt_tsch, hat_karte, pip_da, nb_da, blatt_geklaut, kennt_ballett) und gibt den Stadtplan; erst danach öffnen sich die Türen des Foyers.
   Alle Texte außerhalb des Foyers dürfen dieses Wissen voraussetzen (Entwurf 2026-12-15-akt1-ablauf-und-dramaturgie.md).
   Zehn-Uhr-Tor: Die Bürotür im Foyer braucht zehn_uhr; die Flagge setzt der Fund am Marktstand (die Turmuhr schlägt). Büro und Arbeitszimmer erreicht man nur durch diese Tür.
   Anlaufstelle: Das Klavier braucht tsch_blatt1. Die Flagge setzt Tschaikowski im Arbeitszimmer, nachdem das Kind ihm das ganze Blatt gezeigt hat
   (Antwort „Ich habe etwas gefunden!“, sichtbar mit blatt_ganz, das die Kombination der Hälften setzt, und bis tsch_blatt1). Je Notenblatt eine solche Flagge.
   Figuren (figur:'<name>', Bild img/fig/<name>.webp) stehen mit dem Fußpunkt x,y auf dem Boden.
   massstab je Raum (Standard 1, erlaubt 0.6 bis 2.2): Faktor für die Größe aller Figuren des Raums; die Ansicht zeichnet das Kind vorn (y 92) mit 30, hinten (y 64)
   mit 22 Einheiten mal massstab, Erwachsene ohne hoehe als Vielfaches davon. Bestimmt aus dem Bild: Pixel je Meter am Laufweg aus mindestens zwei Bezugsgrößen
   neben dem Weg (Türklinke 1,05 m, Zimmertür 2,1 m, Tisch 0,75 m, Kommode 0,95 m, Hocker 0,5 m, Theke 0,95 m); wo sich der Horizont bestimmen lässt
   (Fluchtpunkt von Türkanten, zwei gleiche Laternen), auf die Tiefe des Laufwegs umgerechnet. Sollhöhe des Kindes = 1,375 m mal Pixel je Meter durch 7,14
   (Pixel je Einheit, das Bild füllt die Szenenhöhe); massstab = Sollhöhe durch die Höhe des Kindes am Laufweg, auf 0,05 gerundet (Messwerte in docs/arbeit/kern.md).
   Die Ausgänge zur Stadt (ziel:'karte') haben eine große Tippfläche (flaeche) über Straße oder Weg aus dem Bild; andere Orte darin gehen vor. */
/* Versteckter Nussknacker: nach dem Fund ist er am Fundort fort (B15), gesammelt zeigt ihn das Aufgabenbuch */
const nuss=(x,y,lohn,lines)=>({id:'nuss',art:'versteck',x,y,cap:'Versteckter Nussknacker',lohn,lines});
/* Pips Weg-Hinweis zu einem Raum (WELT.hinweis, wenn im aktuellen Raum nichts offen ist): Stufe 1 fertig hier, Stufe 2 die Richtung, Stufe 3 der Raum. */
const weiter=(richtung,raum)=>['P|Hier bist du fertig. Schau einmal auf den Stadtplan.','P|'+richtung,'P|'+raum];
/* K31c: Die drei Kinder, aus denen das Kind einen Ersatz für Kolja wählt (Entwurf Akt 3, Entscheidung 3): Das zuletzt besuchte der drei trifft den Takt.
   Jedes Kind steht in seinem Raum; nach Koljas Unfall (kolja_aus) lässt es das Kind den Takt des Chinesischen Tanzes probieren (Knoten mit takt, die Ansicht spielt die Melodie
   und zeigt das Mittippen) und setzt am Ende probiert_<id> (erst mit der letzten Antwort, damit ein Abbruch mitten im Knoten keine Sackgasse macht). Sind die beiden anderen schon probiert, trifft dieses den Takt (ersatz_gefunden, ersatz_<id>) und steht danach im Ballettsaal.
   Niemand scheitert: Wer den Takt nicht trifft, hilft später anders. a und b sind die beiden anderen Kinder, t die Texte. */
const ersatz=(id,cap,x,y,a,b,t)=>{const p='probiert_'+id,pa='probiert_'+a,pb='probiert_'+b,takt={melodie:'chinesisch',fassung:t.fassung};
  return{id,art:'gespraech',x,y,cap,figur:id,zeige:{nicht:['ersatz_'+id]},
   start:[{wenn:['ersatz_gefunden'],knoten:'danach'},{wenn:['kolja_aus',pa,pb],nicht:[p],knoten:'treffer'},{wenn:['kolja_aus'],nicht:[p],knoten:'frage'},{wenn:['kolja_aus',p],knoten:'nochmal'},{knoten:'hallo'}],
   knoten:{
    hallo:{lines:t.hallo,optionen:[{text:'Bis bald!',ende:true}]},
    frage:{lines:t.frage,optionen:[{text:'Probieren wir den Takt!',weiter:'fehl'},{text:'Später vielleicht.',ende:true}]},
    fehl:{takt,lines:t.fehl,optionen:[{text:'Das üben wir noch!',setzt:[p],ende:true}]},
    treffer:{lines:t.frage,optionen:[{text:'Probieren wir den Takt!',weiter:'trifft'},{text:'Später vielleicht.',ende:true}]},
    trifft:{takt,lines:t.trifft,optionen:[{text:'Komm mit in den Ballettsaal!',setzt:['ersatz_gefunden','ersatz_'+id,p],ende:true}]},
    nochmal:{lines:t.nochmal,optionen:[{text:'Bis bald!',ende:true}]},
    danach:{lines:t.danach,optionen:[{text:'Danke!',ende:true}]}}}};
const RAEUME={
 markt:{titel:'Weihnachtsmarkt',bild:'img/szenen/markt.jpg',fertig:false,weiter:weiter('Ich glaube, es geht auf dem Weihnachtsmarkt weiter.','Lass uns zum Weihnachtsmarkt gehen und uns dort noch einmal genau umsehen.'),massstab:1.1,snow:18,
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
    
    /* Melodieinstrumente bekommt das Kind von Menschen: Hat es die Drehorgel gehört, bittet er ums Drehen und schenkt danach die Flöte (freiwillig, früh,
       unabhängig vom Zehn-Uhr-Tor und vom Tipp zum Schloss). takt: hier darf die Ansicht später das Taktspiel zeigen, bis dahin spielt sie den Marsch. */
    start:[{wenn:['kennt:marsch'],nicht:['instrument:floete'],knoten:'bitte'},{knoten:'hallo'}],
    knoten:{ // der Tipp zum Schloss ist Hilfe, keine Voraussetzung: gelernt:tipp_gehilfe steht in keiner Bedingung
     bitte:{lines:['D|Du kannst ja schon die Kurbel drehen! Mir sind vor Kälte die Finger ganz steif.','D|Drehst du kurz für mich, schön gleichmäßig? Dann wärme ich mir die Hände.'],optionen:[
       {text:'Ja, gern!',weiter:'drehen'},
       {text:'Später vielleicht.',weiter:'hallo'}]},
     drehen:{takt:{melodie:'marsch',fassung:'drehorgel'},lines:['E|Du drehst die Kurbel, ganz gleichmäßig: eins, zwei, eins, zwei. Der Marsch klingt über den Markt.','D|Genau im Takt! Jetzt sind meine Finger wieder warm.'],optionen:[
       {text:'Gern geschehen!',setzt:['instrument:floete'],gibt:'floete',weiter:'geschenk'}]},
     geschenk:{zeigt:'tasche',lines:['D|Zum Dank schenke ich dir meine alte Flöte. Die habe ich als Junge gespielt, sie klingt hell wie ein Vogel.','P|Eine Flöte! Sie steckt in deiner Tasche. Nimm sie in die Hand, dann kannst du deine Melodien spielen.'],optionen:[
       {text:'Vielen Dank!',ende:true}]},
     hallo:{lines:['D|Guten Tag! Kalt heute, was? Da helfen nur Musik und gebrannte Mandeln.'],optionen:[
       {text:'Spielen Sie etwas?',weiter:'spielen'},
       {text:'Haben Sie hier Papier gesehen?',weiter:'blatt'},
       {text:'Kennen Sie jemanden vom Theater?',weiter:'gehilfe'},
       {text:'Frohe Weihnachten!',ende:true}]},
     spielen:{lines:['D|Dreh ruhig selbst an der Kurbel! Die Melodie stammt aus dem neuen Ballett.','D|Im Frühjahr hat man sie schon im Konzert gespielt. Jetzt summt sie die halbe Stadt.'],optionen:[
       {text:'Danke!',ende:true}]},
     blatt:{lines:['D|Papier? Heute Morgen flog ein Blatt über den Platz.','D|Es blieb bei einem Stand mit Laternen hängen.'],optionen:[ // eine Richtung, nicht die Stelle (Pips dritte Stufe am Marktstand verweist hierher)
       {text:'Danke!',ende:true}]},
     gehilfe:{lines:['D|Tschaikowskis Gehilfe kauft bei mir oft Mandeln. Er klagt, dass er sich keine Zahlen merken kann.','D|Darum nimmt er für seine Schlösser Zahlen, die er vor Augen hat. Zu Hause die Hausnummer, im Büro eine, die man sieht, sobald man hereinkommt.'],wissen:'tipp_gehilfe',
       verweis:['D|Den Gehilfen? Von dem habe ich dir schon erzählt. Steht bestimmt in deinem Notizbuch!'],optionen:[
       {text:'Danke für den Tipp!',ende:true}]}}},
   nuss(31,59,{art:'wissen',id:'striezelmarkt'},['E|Zwischen den Waren eines Standes steht ein winziger Nussknacker. Er flüstert: Den Dresdner Striezelmarkt gab es schon 1434.','P|Ein Fund für dein Notizbuch! Und jetzt weiter mit den Notenblättern.']),
   /* Fläche: die beiden Schilder und der Pfahl des Wegweisers, die Gasse zwischen den Buden in die Stadt hinein, das Pflaster am unteren Bildrand */
   {id:'wegweiser',art:'ausgang',x:81,y:25,cap:'Wegweiser',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[70,13,92,30],[79,30,86,76],[6,91,66,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Der Markt ist schön, aber hier finden wir nicht alles.','P|Der Wegweiser zeigt in zwei Richtungen. Und die Stadt ist größer als dieser Platz.','P|Denk an den Stadtplan von Tschaikowski! Am Wegweiser kannst du ihn aufschlagen.']}]},

 buero:{titel:'Theaterbüro',bild:'img/szenen/buero.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, im Büro.','Lass uns ins Theaterbüro gehen und uns dort noch einmal genau umsehen.'),massstab:1.7,
  weg:[[20,92],[69,92],[144,92]],
  eingaenge:{strasse:[115,92],tuer:[116,92]}, // Kind und Pip (massstab 1.7) stehen rechts der Kommode, nicht vor Papierkorb, Schublade oder Türen
  orte:[
   {id:'kalender',art:'ansehen',x:112,y:24,cap:'Kalender',
    reaktionen:[{id:'jahr',wissen:'jahr1892',
      verweis:['P|Hast du dir dazu nicht etwas aufgeschrieben? Vielleicht steht im Notizbuch die Lösung.'],
      lines:['E|Ein Wandkalender. Oben steht das Jahr: 1892.','P|Das merken wir uns!']}],
    sonst:[['E|Die Tage sind mit Bleistift durchgestrichen.'],['E|Ein ganz normaler Wandkalender.']]},
   {id:'bild',art:'ansehen',x:55,y:22,cap:'Gemälde',
    reaktionen:[{id:'zar',wissen:'zar',lines:['E|Ein Gemälde: ein ernster Mann in Uniform, mit Bart und vielen Orden.','P|Das ist der Zar! Bis 1917 regierte in Russland ein Zar.']}],
    sonst:[['E|Der Zar schaut streng.'],['E|Die Orden auf seiner Uniform glänzen im Lampenlicht.']]},
   {id:'schublade',art:'raetsel',x:72,y:61,cap:'Schublade',gibt:'schluessel',klaert:['jahr1892'],
    raetsel:{code:'Das Zahlenschloss hat vier Stellen. Welche Zahl öffnet es?',ans:'1892',why:'P|Schau dir die Dinge im Raum genau an.'},
    nach:['E|Klick! In der Schublade liegt ein kleiner Schlüssel.'],
    hinweise:['P|Ein Zahlenschloss mit vier Stellen … wer sperrt so etwas ab?','P|Vielleicht steht die Zahl ja irgendwo hier im Raum.','P|Frag mal auf dem Markt, wer hier so alles zum Theater kommt.'], // Stufe 3: der Drehorgelspieler und sein Tipp
    irre:{text:'P|Ich wette, die Zahl steht auf dem Gemälde an der Wand!',ort:'bild',gestaendnis:'P|Äh … da war keine Zahl. Das war nur ein kleiner Scherz. Fast.'}},
   {id:'spieluhr',art:'hoeren',melodie:'walzer',fassung:'spieluhr',nennt:true,flagge:'hat_gehoert',x:44,y:53,cap:'Spieluhr',e:'🎶',lines:[
     'E|Auf dem Regal steht eine Spieluhr. Du ziehst sie auf, und eine Melodie zum Drehen erklingt.',
     'E|Auf dem Deckel ist ein Schildchen eingraviert: Blumenwalzer.']},
   {id:'papierkorb',art:'gegenstand',x:28,y:78,cap:'Papierkorb',gibt:'blatt_b',nachFund:[{nicht:['tasche_erklaert'],setzt:['tasche_erklaert'],lines:['P|Das stecken wir in deine Tasche. Willst du etwas benutzen, nimm es in die Hand und tipp dann dorthin, wo es helfen soll.']},{hat:['blatt_a'],lines:['P|Moment! Das sieht aus wie ein Gegenstück zu deinem anderen Stück. Ob die beiden zusammenpassen?']}],lines:['E|Im Papierkorb liegt ein zerrissenes Stück Notenpapier: eine halbe Seite!'],
    hinweise:['P|Manchmal landet etwas Wichtiges, wo man es nicht erwartet.','P|Ein zerrissenes Blatt will doch keiner mehr haben, oder?','P|Was macht man im Büro mit Papier, das keiner mehr will? Schau dort nach, wo es landet.']},
   nuss(130,46,{art:'wissen',id:'spieluhr'},['E|Am oberen Rand eines Plakats sitzt ein winziger Nussknacker. Er verrät: In einer Spieluhr zupfen kleine Stifte feine Metallzinken.','P|Steht jetzt im Notizbuch. Weiter, die Notenblätter warten!']),
   {id:'tuer',art:'ausgang',x:154,y:52,cap:'Tür',darstellung:'tuer',ziel:['arbeitszimmer','tuer'],mit:'schluessel',nimmt:true,fuehrt:'Arbeitszimmer',flaeche:[[148,14,160,85]],
    sperrgrund:'P|Die Tür zu Tschaikowskis Arbeitszimmer ist abgeschlossen. Wir brauchen einen Schlüssel!',
    hinweise:['P|Hinter dieser Tür arbeitet Tschaikowski. Aber sie ist abgeschlossen.','P|Eine abgeschlossene Tür wartet auf etwas aus deiner Tasche.','P|Erinnerst du dich, was in der Schublade lag? Nimm es in die Hand und tipp dann auf die Tür.']}, // der Schlüssel bleibt danach in der Tür (nimmt)
   {id:'strasse',art:'ausgang',x:8,y:50,cap:'Ins Foyer',darstellung:'tuer',ziel:['foyer','buero'],fuehrt:'Foyer',flaeche:[[0,6,17,88]]}]},

 arbeitszimmer:{titel:'Tschaikowskis Arbeitszimmer',bild:'img/szenen/arbeitszimmer.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, bei Tschaikowski.','Lass uns zu Tschaikowski ins Arbeitszimmer gehen. Erzähl ihm, was du gefunden hast.'),massstab:1.45,
  weg:[[15,92],[69,92],[134,92]],
  eingaenge:{tuer:[30,92]}, // Pip steht rechts (links ragte er aus dem Bild), nicht vor „Zurück ins Büro“ (massstab 1.45)
  eintritt:[{wenn:['blatt1_benannt'],nicht:['blatt2_suche'],ort:'tsch'}], // nach Blatt 1 spricht Tschaikowski das Kind an (auch alte Stände beim nächsten Besuch)
  orte:[
   /* rat: Kommt das Kind zum dritten Mal ohne Neues, gibt Tschaikowski von sich aus einen Hinweis (zerstreuter Lehrer, erst allgemein, dann genauer),
      passend zum Stand; die erste passende Reihe zählt. Für spätere Blätter kommen Reihen dazu. */
   {id:'tsch',art:'gespraech',x:68,y:86,cap:'Tschaikowski',figur:'tsch',
    rat:{ab:3,reihen:[ // das jüngste Blatt zuerst: seine Reihen gelten erst nach dem vorigen
     {id:'b8_nennen',wenn:['tsch_blatt8','kennt:zuckerfee'],nicht:['blatt8_benannt'],hinweise:['T|Mein achtes Blatt … klingt es nicht zart und geheimnisvoll, wie kleine Glöckchen?','T|Diese Melodie hast du schon einmal gehört, in einem Laden voller Bücher. Sag mir am Pult, wie sie heißt!']},
     {id:'b8_zeigen',wenn:['blatt8_ganz'],nicht:['tsch_blatt8'],hinweise:['T|Das letzte Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b8_zusammen',hat:['blatt8_a','blatt8_b'],nicht:['blatt8_ganz'],hinweise:['T|Zwei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Schlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b8_suchen',wenn:['blatt7_benannt'],nicht:['blatt8_ganz'],hinweise:['T|Das letzte Blatt? Im Ballettsaal übt Warja einen zarten Tanz am Klavier.','T|Und ich wollte dir etwas auf der Probebühne zeigen. Dort steht unser Geheimnis, die Celesta.']},
     {id:'b7_nennen',wenn:['tsch_blatt7','kennt:trepak'],nicht:['blatt7_benannt'],hinweise:['T|Mein siebtes Blatt … ist die Melodie nicht schnell und stampfend, wie ein wilder Tanz?','T|Diese Melodie hast du auf dem Weihnachtsmarkt und im Ballettsaal gehört. Sag mir am Pult, wie sie heißt!']},
     {id:'b7_zeigen',wenn:['blatt7_ganz'],nicht:['tsch_blatt7'],hinweise:['T|Schon wieder ein ganzes Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b7_zusammen',hat:['blatt7_a','blatt7_b'],nicht:['blatt7_ganz'],hinweise:['T|Zwei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Schlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b7_suchen',wenn:['auftrag4'],nicht:['blatt7_ganz'],hinweise:['T|Das siebte Blatt? Der Dirigent braucht den Trepak für das Orchester.','T|Im Orchestergraben und im Ballettsaal wird gerade dafür geübt.']},
     {id:'b6_nennen',wenn:['tsch_blatt6','kennt:arabisch'],nicht:['blatt6_benannt'],hinweise:['T|Mein sechstes Blatt … ist die Melodie nicht langsam und geheimnisvoll, fast wie ein Schlaflied?','T|Diese Melodie hast du im Kaffeehaus gehört. Sag mir am Pult, wie sie heißt!']},
     {id:'b6_zeigen',wenn:['blatt6_ganz'],nicht:['tsch_blatt6'],hinweise:['T|Schon wieder ein ganzes Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b6_zusammen',hat:['blatt6_a','blatt6_b','blatt6_c'],nicht:['blatt6_ganz'],hinweise:['T|Drei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Schlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b6_suchen',wenn:['blatt5_benannt'],nicht:['blatt6_ganz'],hinweise:['T|Das sechste Blatt? Im Kaffeehaus, im Hafen und beim Instrumentenbauer liegt bestimmt noch etwas.','T|Meine Kiste aus Paris wartet im Hafen. Frag den Hafenarbeiter danach!']},
     {id:'b5_nennen',wenn:['tsch_blatt5','kennt:chinesisch'],nicht:['blatt5_benannt'],hinweise:['T|Mein fünftes Blatt … klingt es nicht hoch und hüpfend, und unten tupft immer dasselbe Muster?','T|Diese Melodie hast du in der Stadt gehört. Sag mir am Pult, wie sie heißt!']},
     {id:'b5_zeigen',wenn:['blatt5_ganz'],nicht:['tsch_blatt5'],hinweise:['T|Hast du etwa schon wieder ein ganzes Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b5_zusammen',hat:['blatt5_a','blatt5_b','blatt5_c'],nicht:['blatt5_ganz'],hinweise:['T|Drei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Schlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b5_suchen',wenn:['auftrag3'],nicht:['blatt5_ganz'],hinweise:['T|Das nächste Blatt? Iwanow sucht Noten für Tänze aus fernen Ländern.','T|Hör dich dort um, wo Tee und Kaffee zu Hause sind, und frag im Ballettsaal nach.']},
     {id:'b4_nennen',wenn:['tsch_blatt4','kennt:rohrfloeten'],nicht:['blatt4_benannt'],hinweise:['T|Mein viertes Blatt … hüpft es nicht wie kleine Flöten?','T|Diese Melodie hast du bei einer Probe gehört. Sag mir am Pult, wie sie heißt!']},
     {id:'b4_zeigen',wenn:['blatt4_ganz'],nicht:['tsch_blatt4'],hinweise:['T|Hast du etwa schon wieder ein ganzes Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b4_zusammen',hat:['blatt4_a','blatt4_b','blatt4_c'],nicht:['blatt4_ganz'],hinweise:['T|Drei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Schlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'unglueck',wenn:['blatt3_benannt'],nicht:['buehnenbild_steht'],hinweise:['T|Ich habe gehört, in der Werkstatt ist etwas passiert. Der Bühnenbauer ist ganz verzweifelt.','T|Hilf ihm, die Kulissen so aufzustellen, wie die Geschichte weitergeht, und jeder ihre Stimmung zu geben.']},
     {id:'b4_suchen',wenn:['blatt3_benannt'],nicht:['blatt4_ganz'],hinweise:['T|Das nächste Blatt? Vielleicht bei der Probe mit dem Bühnenbild, oder dort, wo es nach Marzipan duftet.','T|Frag den Dirigenten nach der Probe und die Händlerin nach ihren Süßigkeiten.']},
     {id:'b3_nennen',wenn:['tsch_blatt3','kennt:ouverture'],nicht:['blatt3_benannt'],hinweise:['T|Mein drittes Blatt … klingt es nicht wie ein Wirbel aus Schnee?','T|Diese Musik hast du bei einer Probe gehört. Sag mir am Pult, wie sie heißt!']},
     {id:'b3_zeigen',wenn:['blatt3_ganz'],nicht:['tsch_blatt3'],hinweise:['T|Hast du etwa schon wieder ein ganzes Blatt? Zeig her!','T|Leg es aufs Notenpult. Dann spiele ich es dir vor.']},
     {id:'b3_zusammen',hat:['blatt3_a','blatt3_b','blatt3_c'],nicht:['blatt3_ganz'],hinweise:['T|Drei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Schlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b3_suchen',wenn:['auftrag2'],nicht:['blatt3_ganz'],hinweise:['T|Der Dirigent wartet auf das nächste Blatt? Dann sprich mit allen, die heute für die Probe arbeiten.','T|Im Orchestergraben, im Süßwarenladen und in der Werkstatt wird für die Probe gearbeitet. Überall dort kannst du helfen.']},
     {id:'b2_nennen',wenn:['tsch_blatt2','kennt:marsch'],nicht:['blatt2_benannt'],hinweise:['T|Mein zweites Blatt auf dem Pult … klingt es nicht nach Schritten?','T|Diese Melodie hast du schon gehört, da bin ich sicher. Sag mir am Pult, wie sie heißt!']},
     {id:'b2_hoeren',wenn:['tsch_blatt2'],nicht:['blatt2_benannt','kennt:marsch'],hinweise:['T|Eins, zwei, eins, zwei … Wo habe ich diese Melodie nur gehört? Irgendwo draußen.','T|Jetzt weiß ich es wieder: Auf dem Weihnachtsmarkt dreht jemand eine Kurbel!']},
     {id:'b2_zeigen',wenn:['blatt2_ganz'],nicht:['tsch_blatt2'],hinweise:['T|Du schaust schon wieder so geheimnisvoll drein. Hast du etwas für mich?','T|Noch ein ganzes Notenblatt? Dann leg es doch aufs Notenpult. Oder zeig es mir!']},
     {id:'b2_zusammen',hat:['blatt2_a','blatt2_b','blatt2_c'],nicht:['blatt2_ganz'],hinweise:['T|Drei Stücke Papier … Ob sie zusammenpassen?','T|Das Stück mit dem Schlüssel steht am Anfang, das mit dem Doppelstrich am Ende.']},
     {id:'b2_suchen',wenn:['blatt2_suche'],nicht:['blatt2_ganz'],hinweise:['T|Das nächste Blatt … es gehört zum Anfang der Geschichte. Wer sie kennt, findet es vielleicht.','T|Frag im Buchladen nach der Geschichte, schau in mein Fotoalbum, und lies das Plakat vor dem Theater!']},
     {id:'nennen',wenn:['tsch_blatt1','kennt:walzer'],nicht:['blatt1_benannt'],hinweise:['T|Hm, wo war ich? Ach ja, mein Blatt auf dem Pult. Kam dir die Melodie nicht bekannt vor?','T|Ich bin sicher, du hast diese Melodie schon gehört. Sag mir am Pult, wie sie heißt!']},
     {id:'hoeren',wenn:['tsch_blatt1'],nicht:['blatt1_benannt','kennt:walzer'],hinweise:['T|Hm, mein Blatt auf dem Pult … Wo habe ich diese Melodie nur zuletzt gehört? Ganz in der Nähe, glaube ich.','T|Jetzt fällt es mir ein! Im Büro nebenan klimpert etwas genau so. Hör es dir an!']},
     {id:'zeigen',wenn:['blatt_ganz'],nicht:['tsch_blatt1'],hinweise:['T|Du schaust so geheimnisvoll drein. Hast du nicht etwas für mich?','T|Ein ganzes Notenblatt? Dann leg es doch aufs Notenpult. Oder zeig es mir!']},
     {id:'zusammen',hat:['blatt_a','blatt_b'],nicht:['blatt_ganz'],hinweise:['T|Zwei Stücke Papier … Wie ein Rätsel, nicht wahr? Vielleicht passen sie ja zusammen.','T|Leg die Stücke nebeneinander, bis die Notenlinien passen. Der Schlüssel steht immer am Anfang.']},
     {id:'stueck_a',hat:['blatt_a'],ohne:['blatt_b'],nicht:['blatt_ganz'],hinweise:['T|Ein halbes Blatt … Wo mag das andere Stück sein? Papier fliegt ja nicht weit.','T|Im Büro nebenan liegt so viel Papier herum. Hast du dort schon überall nachgesehen?']},
     {id:'stueck_b',hat:['blatt_b'],ohne:['blatt_a'],nicht:['blatt_ganz'],hinweise:['T|Ein halbes Blatt … Wo mag das andere Stück sein?','T|Ich war zuletzt auf dem Weihnachtsmarkt. Vielleicht liegt dort noch etwas?']},
     {id:'kein',ohne:['blatt_a','blatt_b'],nicht:['blatt_ganz'],hinweise:['T|Meine Notenblätter, meine Notenblätter … Wo hatte ich sie nur zuletzt?','T|Auf dem Weihnachtsmarkt! Da war ich zuletzt. Such dort einmal ganz genau.']}]},
    start:[{wenn:['blatt8_benannt'],nicht:['generalprobe'],knoten:'ende4'},{wenn:['blatt8_ganz'],nicht:['tsch_blatt8'],knoten:'gefunden8'},{wenn:['blatt7_ganz'],nicht:['tsch_blatt7'],knoten:'gefunden7'},{wenn:['blatt2_benannt'],nicht:['akt1_ende'],knoten:'ende1'},{wenn:['blatt1_benannt'],nicht:['blatt2_suche'],knoten:'blatt2'},{wenn:['blatt4_benannt'],nicht:['akt2_ende'],knoten:'ende2'},{wenn:['blatt6_benannt'],nicht:['akt3_ende'],knoten:'ende3'},{wenn:['blatt3_ganz'],nicht:['tsch_blatt3'],knoten:'gefunden3'},{wenn:['blatt4_ganz'],nicht:['tsch_blatt4'],knoten:'gefunden4'},{wenn:['blatt5_ganz'],nicht:['tsch_blatt5'],knoten:'gefunden5'},{wenn:['blatt6_ganz'],nicht:['tsch_blatt6'],knoten:'gefunden6'},{wenn:['t_gruss'],knoten:'wieder'},{knoten:'hallo'}], // nach Blatt 1 zuerst der Auslöser für Blatt 2
    knoten:{ // man kennt sich aus der Anfangsszene: keine Vorstellung, sondern Tiefe (Lebenslauf, Auftrag, Melodien); er ist die Anlaufstelle für jeden Fund
     hallo:{lines:['T|Schön, dass du vorbeischaust! Hast du schon etwas gefunden?'],optionen:[
       {text:'Ich habe etwas gefunden!',nicht:['blatt2_benannt'],setzt:['t_gruss'],weiter:'fund'}, // Anlaufstelle: ein ganzes Blatt oder ein Stück (Zwischenknoten fund, höchstens vier Antworten)
       {text:'Wie sind Sie Komponist geworden?',setzt:['t_gruss'],weiter:'leben'}, // der Auftrag folgt auf Lebenslauf und Werke (höchstens vier Antworten)
       {text:'Ich habe unterwegs Melodien gehört.',braucht:['hat_gehoert'],setzt:['t_gruss'],weiter:'melodien'},
       {text:'Ich schaue mich noch um.',setzt:['t_gruss'],ende:true}]},
     wieder:{lines:['T|Da bist du ja wieder! Hast du etwas Neues gefunden?'],optionen:[
       {text:'Ich habe etwas gefunden!',nicht:['blatt2_benannt'],weiter:'fund'},
       {text:'Wie sind Sie Komponist geworden?',weiter:'leben'},
       {text:'Ich habe unterwegs Melodien gehört.',braucht:['hat_gehoert'],weiter:'melodien'},
       {text:'Ich schaue mich noch um.',ende:true}]},
     fund:{lines:['T|Zeig her! Was hast du denn?'],optionen:[
       {text:'Ein ganzes Notenblatt!',braucht:['blatt_ganz'],nicht:['tsch_blatt1'],weiter:'gefunden'}, // je Blatt eine Antwort (höchstens vier: Blatt 1, Blatt 2, Stück, nichts)
       {text:'Ein ganzes Notenblatt!',braucht:['blatt2_ganz'],nicht:['tsch_blatt2'],weiter:'gefunden2'},
       {text:'Ein zerrissenes Stück Notenblatt.',weiter:'stueck'},
       {text:'Ach, doch noch nichts.',ende:true}]},
     stueck:{lines:['T|Ein zerrissenes Notenblatt! Wo ein Stück ist, sind die anderen nicht weit.','T|Such alle Stücke und setz sie zusammen. Dann zeig mir das ganze Blatt!'],optionen:[
       {text:'Mach ich!',ende:true}]}, // verrät nicht, wo die Stücke liegen
     blatt2:{lines:['T|Danke dir! Ich fürchte, meine anderen Blätter liegen auch zerrissen irgendwo in der Stadt.','T|Das nächste gehört zum Anfang der Geschichte, zur Weihnachtsfeier. Wer die Geschichte kennt, findet es vielleicht.'],optionen:[
       {text:'Ich suche es!',setzt:['blatt2_suche','t_gruss'],ende:true}]}, // Auslöser für Blatt 2
     ende1:{lines:['T|Zwei Blätter liegen wieder auf meinem Pult! Jetzt kennst du den Nussknacker: ein Ballett in zwei Akten, nach einem alten Märchen, mit meiner Musik.','T|Gleich beginnt im Orchestergraben die Probe. Die übrigen Blätter suchen wir danach. Danke dir!'],wissen:'akt1',
       verweis:['T|Was wir zusammen geschafft haben, steht in deinem Notizbuch.'],optionen:[ // Ende von Akt 1
       {text:'Auf zur Probe!',setzt:['akt1_ende'],ende:true}]},
     ende2:{lines:['T|Vier Blätter liegen auf meinem Pult, die Hälfte ist geschafft! Jetzt kannst du Musik beschreiben, und du kennst die ganze Geschichte.','T|Im Ballettsaal proben schon die Tänze aus dem Reich der Süßigkeiten. Und im Hafen wird eine geheimnisvolle Kiste aus Paris erwartet!'],wissen:'akt2',
       verweis:['T|Was wir in diesem Akt geschafft haben, steht in deinem Notizbuch.'],optionen:[ // Ende von Akt 2
       {text:'Auf in den Ballettsaal!',setzt:['akt2_ende'],akt_ende:2,ende:true}]},
     /* K31e: Ende von Akt 3 (wie ende2): Die Celesta ist heil und bleibt Tschaikowskis Geheimnis; die Antwort meldet akt_ende 3 (die Ansicht prüft die Freigabe vorher) */
     ende3:{lines:['T|Sechs Blätter liegen auf meinem Pult! Und die Celesta ist heil angekommen, niemand hat sie vor mir benutzt.','T|Sie steht jetzt auf der Probebühne und bleibt bis zur Aufführung unser Geheimnis.'],optionen:[
       {text:'Wie klingt sie denn?',weiter:'ende3b'}]},
     ende3b:{lines:['T|Hör einmal, so ähnlich klingt der Tanz der Fee im Reich der Süßigkeiten, nur wie aus Glas.','T|Als Nächstes probt das Orchester im Orchestergraben. Komm mit!'],vorspiel:{instrument:'klavier',melodie:'zuckerfee'},wissen:'akt3',
       verweis:['T|Alles, was wir in diesem Akt entdeckt haben, steht in deinem Notizbuch.'],optionen:[
       {text:'Auf zum Orchestergraben!',setzt:['akt3_ende'],akt_ende:3,ende:true}]},
     /* Akt 4: Blatt 7 und 8, dann die Generalprobe */
     gefunden8:{lines:['T|Das letzte Blatt! Jetzt sind es alle acht.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt8'],ende:true}]},
     gefunden7:{lines:['T|Das siebte Blatt! Jetzt fehlt nur noch eins.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt7'],ende:true}]},
     ende4:{lines:['T|Acht Blätter liegen auf meinem Pult! Du hast die ganze Stadt abgelaufen und das ganze Orchester kennengelernt.','T|Jetzt kann die Generalprobe beginnen. Komm mit auf die Probebühne, dort steht die Celesta!'],optionen:[
       {text:'Auf zur Generalprobe!',setzt:['generalprobe'],ende:true}]},
     gefunden6:{lines:['T|Das sechste Blatt! Jetzt fehlen nur noch zwei.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt6'],ende:true}]},
     gefunden5:{lines:['T|Das fünfte Blatt! Ein Tanz aus dem Reich der Süßigkeiten, jetzt fehlt nur noch ein Blatt, bevor es richtig losgeht.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt5'],ende:true}]},
     gefunden4:{lines:['T|Das vierte Blatt! Jetzt fehlen nur noch vier.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt4'],ende:true}]},
     gefunden3:{lines:['T|Das dritte Blatt! Da wird sich der Dirigent aber freuen.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[ // Akt 2: Tschaikowski erkennt ein ganzes Blatt sofort (start), statt eines Zwischenknotens
       {text:'Gern!',setzt:['tsch_blatt3'],ende:true}]},
     gefunden2:{lines:['T|Wunderbar, das zweite Blatt! Wieder ein Stück aus meinem Ballett.','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[
       {text:'Gern!',setzt:['tsch_blatt2'],ende:true}]},
     gefunden:{lines:['T|Zeig her! Das ist ein Stück aus meinem Ballett!','T|Leg es auf das Notenpult, dann spiele ich es dir vor.'],optionen:[ // auch das Notenpult führt hierher (leitet)
       {text:'Gern!',setzt:['tsch_blatt1'],ende:true}]}, // schaltet genau ein Rätsel frei: das Notenpult (je Blatt eine Flagge)
     maerchen:{lines:['T|Ah, du warst im Buchladen! Ja, Hoffmanns Märchen ist der Anfang von allem.','T|Im Ballett tanzt ihr die Geschichte, und das Orchester erzählt sie mit Musik.'],optionen:[
       {text:'Danke!',weiter:'wieder'}]},
     leben:{lines:['T|Ich wurde 1840 in Wotkinsk geboren, einer kleinen Stadt weit weg von hier.','T|Als Kind hörte ich ein Orchestrion, eine große mechanische Orgel. Später lernte ich bei Anton Rubinstein.'],wissen:'lebenslauf',
       verweis:['T|Meine Kindheit in Wotkinsk? Davon habe ich dir schon erzählt. Schau in dein Notizbuch!'],optionen:[
       {text:'Und was haben Sie komponiert?',weiter:'werke'},
       {text:'Wie kam der Nussknacker zu Ihnen?',weiter:'auftrag'},
       {text:'Danke, das merke ich mir.',weiter:'wieder'}]},
     werke:{lines:['T|Ich schrieb Schwanensee und Dornröschen. Jetzt wird der Nussknacker einstudiert.'],optionen:[
       {text:'Wie kam der Nussknacker zu Ihnen?',weiter:'auftrag'},
       {text:'Danke!',weiter:'wieder'}]},
     auftrag:{lines:['T|Der Leiter der Theater in Sankt Petersburg bat mich um ein neues Ballett. Es erzählt vom Nussknacker.','T|1891 begann ich mit der Musik. Bald wird im Mariinski-Theater dazu getanzt.'],wissen:'auftrag',
       verweis:['T|Den Auftrag für das Ballett kennst du schon. Er steht in deinem Notizbuch.'],optionen:[
       {text:'Das Märchen kenne ich aus dem Buchladen!',braucht:['gelernt:hoffmann'],weiter:'maerchen'}, // Variante, wer schon im Buchladen war
       {text:'Erzählen Sie mir die ganze Geschichte?',braucht:['blatt2_suche'],weiter:'keine_zeit'}, // B12: er hat keine Zeit und schickt zum Buchhändler
       {text:'Danke, das merke ich mir.',weiter:'wieder'}]},
     keine_zeit:{lines:['T|Ach, das würde ich gern! Aber gleich beginnt die Probe, und auf meinem Pult wartet so viel Arbeit.','T|Frag den Buchhändler. Er hat Zeit, und er kennt das Märchen ganz genau.'],optionen:[
       {text:'Das mache ich!',weiter:'wieder'}]},
     melodien:{lines:['T|Melodien? Die liebe ich! Welche ist dir im Kopf geblieben?'],optionen:[
       {text:'Den Marsch von der Drehorgel.',braucht:['kennt:marsch'],weiter:'marsch'}, // die Namen kennt das Kind von den Hören-Orten
       {text:'Den Blumenwalzer aus der Spieluhr.',braucht:['kennt:walzer'],weiter:'walzer'},
       {text:'Den Tanz der Zuckerfee aus der Musikdose.',braucht:['kennt:zuckerfee'],weiter:'zuckerfee'},
       {text:'Ich überlege noch.',ende:true}]},
     marsch:{lines:['T|Der Marsch! So beginnt im Ballett die Weihnachtsfeier der Kinder. Hör den gleichmäßigen Schritt.'],optionen:[{text:'Danke!',weiter:'melodien'}]},
     walzer:{lines:['T|Der Blumenwalzer! Im Ballett tanzen dazu die Blumen.'],optionen:[{text:'Danke!',weiter:'melodien'}]}, // der Lernkern (eins, zwei, drei) kommt erst am Pult
     zuckerfee:{lines:['T|Der Tanz der Zuckerfee! Es klingt, als würden kleine Glöckchen tanzen.'],optionen:[{text:'Danke!',weiter:'melodien'}]}}},
   /* Das Klavier ist keine Sperre: vorher verweist Tschaikowski aufs Pult, nach der Lösung spielt er den Walzer noch einmal (spielt, immer) */
   /* Klavier: erst die Reaktion (Verweis aufs Pult oder noch einmal vorspielen), dann bietet die Ansicht Selbst spielen an (spielbar, WELT.spielen);
      Tschaikowskis Satz danach nennt nie das Blatt, auch nicht, solange die Frage am Pult offen ist. */
   {id:'klavier',art:'ansehen',x:136,y:66,cap:'Klavier',spielbar:'klavier',spielsaetze:{
     marsch:['T|Bravo! Eins, zwei, eins, zwei: Bei dir marschiert die Musik richtig los.'],
     walzer:['T|Wunderbar! Eins, zwei, drei, eins, zwei, drei: Da möchte man sich gleich im Kreis drehen.'],
     zuckerfee:['T|Wie zart das klingt! Ganz leise und geheimnisvoll, wie ein Glitzern in der Nacht.'],
     ouverture:['T|Schnell und leicht, ganz ohne tiefe Töne. So wirbelt der Schnee!'],
     rohrfloeten:['T|Wie das hüpft! Hell und leicht, wie drei kleine Flöten.'],
     trepak:['T|Das ist der Trepak! Schnell und wild, so tanzen die Russen.'],
     chinesisch:['T|Hoch und hüpfend, und unten tupfen die Fagotte immer dasselbe Muster. Der Tee tanzt!'],
     arabisch:['T|Langsam und geheimnisvoll, fast wie ein Schlaflied. So duftet der Kaffee.']},reaktionen:[
     {id:'rohr',wenn:['blatt4_benannt','kennt:rohrfloeten'],immer:true,spielt:'rohrfloeten',lines:['T|Noch einmal der Tanz der Rohrflöten? Gern!']},
     {id:'ouv',wenn:['blatt3_benannt','kennt:ouverture'],immer:true,spielt:'ouverture',lines:['T|Noch einmal die Ouvertüre? Gern!']},
     {id:'marsch',wenn:['blatt2_benannt','kennt:marsch'],immer:true,spielt:'marsch',lines:['T|Noch einmal den Marsch? Gern!']},
     {id:'nochmal',wenn:['blatt1_benannt','kennt:walzer'],immer:true,spielt:'walzer',lines:['T|Noch einmal der Blumenwalzer? Gern!']},
     {id:'pult',nicht:['blatt1_benannt'],immer:true,lines:['T|Am Klavier spiele ich dir gern vor. Leg dein Notenblatt auf das Pult daneben!']}]},
   /* Notenpult (Rätsel benennen): mit dem ganzen Blatt und vor dem Besuch bei Tschaikowski führt es in sein Gespräch (leitet), danach summen, vorspielen, benennen.
      Nötig ist nur der Name des Blumenwalzers (Spieluhr im Büro); summen und vorspielen gehen ohne einen einzigen Hören-Ort. Je Blatt dasselbe Muster. */
   {id:'notenpult',art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{nicht:['blatt1_benannt']},braucht:['tsch_blatt1'],mit:'notenblatt',nimmt:true,blatt:'b1',flagge:'blatt1_benannt', // ein offenes Blatt zur Zeit (danach steht hier notenpult2); nimmt: das Blatt bleibt beim Ablegen auf dem Pult
    leitet:{wenn:['blatt_ganz'],nicht:['tsch_blatt1'],ort:'tsch',knoten:'gefunden'},
    sperrgrund:'E|Auf das Notenpult gehört ein ganzes Notenblatt. Noch hast du keins.',
    raetsel:{benennen:'walzer',nachhoeren:true,wissen:'blatt1',
     summen:['T|Summ doch erst einmal, was auf dem Blatt steht.'],
     vorspielen:['T|Jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Hast du diese Melodie in der Stadt schon gehört? Weißt du, wie das Stück heißt?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich um. Irgendwo in der Stadt spielt jemand genau diese Melodie.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{marsch:['T|So klingt der Marsch. Zähl mit: eins, zwei, eins, zwei. Und jetzt hör noch einmal mein Blatt!'],
      zuckerfee:['T|So klingt der Tanz der Zuckerfee, wie kleine Glöckchen. Hörst du den Unterschied zu meinem Blatt?']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Blumenwalzer! Hör nur: eins, zwei, drei, eins, zwei, drei. So zählt man den Walzer.','T|Das Blatt bleibt hier auf dem Pult. Das erste von acht! Komm, ich muss dir noch etwas sagen.'],
    hinweise:['P|In der Stadt spielt überall Musik. Hast du gut hingehört?','P|Jede Melodie hat einen Namen. Manchmal steht er sogar dabei.','P|Im Büro nebenan klimpert etwas. Hör doch mal hin!']},
   /* Notenpult für Blatt 2: dieselbe Stelle, sichtbar nach Blatt 1 (Blatt 1 liegt weiter darauf, WELT.notenblaetter). Lösung: der Marsch (Name vom Drehorgelspieler). */
   {id:'notenpult2',art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt'],nicht:['blatt2_benannt']},braucht:['tsch_blatt2'],mit:'notenblatt2',nimmt:true,blatt:'b2',flagge:'blatt2_benannt',
    leitet:{wenn:['blatt2_ganz'],nicht:['tsch_blatt2'],ort:'tsch',knoten:'gefunden2'},
    sperrgrund:'E|Auf dem Pult liegt das erste Blatt. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'marsch',nachhoeren:true,wissen:'blatt2',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Kennst du diese Melodie aus der Stadt? Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich in der Stadt um. Irgendwo spielt jemand genau diese Melodie.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei. Mein Blatt geht anders, hör noch einmal!'],
      zuckerfee:['T|So klingt der Tanz der Zuckerfee, wie kleine Glöckchen. Hörst du den Unterschied zu meinem Blatt?']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Marsch! Hör nur: eins, zwei, eins, zwei, wie Schritte.','T|Auf der Weihnachtsfeier im Ballett marschieren die Kinder dazu. Das zweite Blatt liegt auf dem Pult!'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir unterwegs eine Melodie vorgespielt und ihren Namen gesagt?','P|Auf dem Weihnachtsmarkt dreht sich eine Kurbel. Hör noch einmal hin!']},
   /* Notenpult für Blatt 3: dieselbe Stelle, sichtbar nach Blatt 2 (die Blätter darauf meldet WELT.notenblaetter). Lösung: die Ouvertüre (Name vom Dirigenten). */
   {id:'notenpult3',art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt'],nicht:['blatt3_benannt']},braucht:['tsch_blatt3'],mit:'notenblatt3',nimmt:true,blatt:'b3',flagge:'blatt3_benannt',
    leitet:{wenn:['blatt3_ganz'],nicht:['tsch_blatt3'],ort:'tsch',knoten:'gefunden3'},
    sperrgrund:'E|Auf dem Pult liegen schon zwei Blätter. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'ouverture',nachhoeren:true,wissen:'blatt3',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Musik hast du bestimmt schon gehört. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich um, wo geprobt wird. Dort spielt man genau diese Musik.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{marsch:['T|So klingt der Marsch: eins, zwei, wie Schritte. Mein Blatt wirbelt viel leichter, hör noch einmal!'],
      walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei. Mein Blatt hüpft im Zweiertakt. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, die Ouvertüre! Sie ist das Stück ganz am Anfang, bevor der Vorhang aufgeht.','T|Hörst du, wie hell sie klingt? Die tiefen Streicher haben Pause. Das dritte Blatt liegt auf dem Pult!'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Musik hat einen Namen.','P|Wer hat dir den Namen dieser Musik gesagt? Jemand, der probt.','P|Denk an die Probe im Orchestergraben. Wie hat der Dirigent das Stück genannt?']},
   /* Notenpult für Blatt 4: dieselbe Stelle, sichtbar nach Blatt 3. Lösung: der Tanz der Rohrflöten (Name vom Dirigenten bei der Flötenprobe). */
   {id:'notenpult4',art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt','blatt3_benannt'],nicht:['auftrag3']},braucht:['tsch_blatt4'],mit:'notenblatt4',nimmt:true,blatt:'b4',flagge:'blatt4_benannt',
    leitet:{wenn:['blatt4_ganz'],nicht:['tsch_blatt4'],ort:'tsch',knoten:'gefunden4'},
    sperrgrund:'E|Auf dem Pult liegen schon drei Blätter. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'rohrfloeten',nachhoeren:true,wissen:'blatt4',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Melodie hüpft ganz schön. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich bei der Probe um. Dort spielt man genau diese Melodie.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{ouverture:['T|So klingt die Ouvertüre: Sie wirbelt wie Schnee. Mein Blatt hüpft eher wie ein kleiner Vogel. Hör noch einmal!'],
      walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei. Mein Blatt geht im Zweiertakt. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Tanz der Rohrflöten! Drei Flöten spielen die Melodie, hell und hüpfend.','T|Wenn du eine Flöte hast, nimm sie aus der Tasche und spiel es nach! Das vierte Blatt liegt auf dem Pult.'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir den Namen dieser Melodie gesagt? Jemand, der probt.','P|Denk an die Flöten im Orchestergnsaal. Wie hat der Dirigent das Stück genannt?']},
   {id:'notenpult5',akt:3,art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt','blatt3_benannt','blatt4_benannt','auftrag3'],nicht:['blatt5_benannt']},braucht:['tsch_blatt5'],mit:'notenblatt5',nimmt:true,blatt:'b5',flagge:'blatt5_benannt',
    leitet:{wenn:['blatt5_ganz'],nicht:['tsch_blatt5'],ort:'tsch',knoten:'gefunden5'},
    sperrgrund:'E|Auf dem Pult liegen schon vier Blätter. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'chinesisch',nachhoeren:true,wissen:'blatt5',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Melodie ist hoch und hüpft ganz leicht. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich in der Stadt um, wo Tee und Kaffee herkommen.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{rohrfloeten:['T|So klingen die Rohrflöten: Sie hüpfen auch, aber ohne das tupfende Muster darunter. Hör noch einmal!'],
      walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei. Mein Blatt geht im Vierertakt. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Chinesische Tanz! Die Flöten spielen hoch und hüpfend, darunter tupfen die Fagotte immer dasselbe Muster.','T|Im Ballett steht er für den Tee. Das fünfte Blatt liegt auf dem Pult.'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir den Namen dieser Melodie gesagt? Jemand, der Tee ausschenkt.','P|Denk an die Spieluhr in der Teestube. Wie hat die Teedame das Stück genannt?']},
   /* Stück B von Blatt 2: Tschaikowskis Fotoalbum auf dem Klavier, Bilder seines Lebens ordnen (braucht sein Gespräch über den Lebenslauf) */
   {id:'notenpult6',akt:3,art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt','blatt3_benannt','blatt4_benannt','auftrag3','blatt5_benannt'],nicht:['blatt6_benannt']},braucht:['tsch_blatt6'],mit:'notenblatt6',nimmt:true,blatt:'b6',flagge:'blatt6_benannt',
    leitet:{wenn:['blatt6_ganz'],nicht:['tsch_blatt6'],ort:'tsch',knoten:'gefunden6'},
    sperrgrund:'E|Auf dem Pult liegen schon fünf Blätter. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'arabisch',nachhoeren:true,wissen:'blatt6',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Melodie ist langsam und geheimnisvoll, fast wie ein Schlaflied. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich noch einmal dort um, wo der Kaffee herkommt.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{chinesisch:['T|So klingt der Chinesische Tanz: hoch und hüpfend. Mein Blatt ist langsamer und dunkler. Hör noch einmal!'],
      walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei, schwingend und weit. Mein Blatt klingt leiser und geheimnisvoller. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Arabische Tanz! Die Streicher spielen gedämpft, und darüber seufzen die Holzbläser.','T|Im Ballett steht er für den Kaffee. Das sechste Blatt liegt auf dem Pult.'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir den Namen dieser Melodie gesagt? Jemand, der Kaffee ausschenkt.','P|Denk an den Musiker im Kaffeehaus. Wie hat der Wirt das Stück genannt?']},
   /* Akt 4: Pult 7 (Trepak, Name vom Drehorgelspieler und vom Pianisten) und Pult 8 (Tanz der Zuckerfee, Name von der Musikdose im Buchladen) */
   {id:'notenpult7',akt:4,art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt','blatt3_benannt','blatt4_benannt','blatt5_benannt','blatt6_benannt','auftrag3','akt3_ende'],nicht:['blatt7_benannt']},braucht:['tsch_blatt7'],mit:'notenblatt7',nimmt:true,blatt:'b7',flagge:'blatt7_benannt',
    leitet:{wenn:['blatt7_ganz'],nicht:['tsch_blatt7'],ort:'tsch',knoten:'gefunden7'},
    sperrgrund:'E|Auf dem Pult liegen schon sechs Blätter. Für das nächste brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'trepak',nachhoeren:true,wissen:'blatt7',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Melodie ist schnell und stampfend. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich noch einmal um, wo man eine Kurbel dreht und wo geübt wird.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{marsch:['T|So klingt der Marsch: eins, zwei, wie Schritte. Mein Blatt ist viel wilder und schneller. Hör noch einmal!'],
      chinesisch:['T|So klingt der Chinesische Tanz: hoch und hüpfend. Mein Blatt stampft. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Trepak! Ein russischer Tanz, schnell, laut und stampfend, und am Schluss wird er immer schneller.','T|In vielen Aufführungen tanzen dazu Zuckerstangen. Das siebte Blatt liegt auf dem Pult!'],
    hinweise:['P|Auf dem Pult ist Platz für das nächste Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir den Namen dieser Melodie gesagt? Jemand, der eine Kurbel dreht, oder jemand am Klavier.','P|Denk an den Weihnachtsmarkt und an den Ballettsaal. Wie wurde das Stück dort genannt?']},
   {id:'notenpult8',akt:4,art:'raetsel',x:104,y:49,cap:'Notenpult',zeige:{wenn:['blatt1_benannt','blatt2_benannt','blatt3_benannt','blatt4_benannt','blatt5_benannt','blatt6_benannt','blatt7_benannt','auftrag3','akt3_ende'],nicht:['blatt8_benannt']},braucht:['tsch_blatt8'],mit:'notenblatt8',nimmt:true,blatt:'b8',flagge:'blatt8_benannt',
    leitet:{wenn:['blatt8_ganz'],nicht:['tsch_blatt8'],ort:'tsch',knoten:'gefunden8'},
    sperrgrund:'E|Auf dem Pult liegen schon sieben Blätter. Für das letzte brauchst du wieder ein ganzes Notenblatt.',
    raetsel:{benennen:'zuckerfee',nachhoeren:true,wissen:'blatt8',
     summen:['T|Summ erst einmal, was auf diesem Blatt steht.'],
     vorspielen:['T|Und jetzt spiele ich es dir vor. Hör gut zu!'],
     frage:['T|Diese Melodie ist zart und geheimnisvoll, wie kleine Glöckchen. Wie heißt das Stück?'],
     nochmal:{text:'Bitte noch einmal vorspielen.',lines:['T|Gern! Hör noch einmal genau hin.']},
     spaeter:{text:'Ich weiß es noch nicht.',lines:['T|Dann hör dich noch einmal dort um, wo Bücher stehen und eine Musikdose spielt.','T|Das Blatt bleibt so lange hier auf dem Pult.']},
     vergleich:{walzer:['T|So klingt der Blumenwalzer: eins, zwei, drei, weit und schwingend. Mein Blatt glitzert leiser und zarter. Hör noch einmal!'],
      trepak:['T|So klingt der Trepak: schnell und stampfend. Mein Blatt ist ganz zart. Hör noch einmal!']},
     falsch:['T|Hm, das klingt anders. Hör noch einmal genau hin!']},
    nach:['T|Richtig, der Tanz der Zuckerfee! Es klingt, als würden kleine Glöckchen tanzen.','T|Alle acht Blätter liegen jetzt auf dem Pult!'],
    hinweise:['P|Auf dem Pult ist Platz für das letzte Blatt. Und jede Melodie hat einen Namen.','P|Wer hat dir den Namen dieser Melodie gesagt? Jemand, der Bücher verkauft.','P|Denk an die Musikdose im Buchladen. Wie hat der Buchhändler das Stück genannt?']},
   /* K31d, Stück B von Blatt 6: Tschaikowskis Frachtbrief für die Kiste aus Paris; er liegt erst da, wenn der Hafenarbeiter nach ihm gefragt hat (kiste_gefragt) */
   {id:'frachtbrief',akt:3,art:'gegenstand',x:90,y:66,cap:'Frachtbrief',zeige:{wenn:['kiste_gefragt']},gibt:'frachtbrief',flagge:'frachtbrief_da',
    lines:['E|Auf dem Schreibtisch liegt ein Zettel mit Stempel und Unterschrift: der Frachtbrief für die Kiste aus Paris.','T|Ach, du holst meine Kiste? Hier ist der Frachtbrief, ich habe ihn schon unterschrieben. Aber verrate niemandem, was darin ist!'],
    hinweise:['P|Tschaikowski hat etwas auf den Schreibtisch gelegt.','P|Der Hafenarbeiter hat nach einem Brief verlangt.','P|Nimm den Frachtbrief vom Schreibtisch mit, dann gibt der Hafenarbeiter die Kiste heraus.']},
   {id:'album',art:'raetsel',x:126,y:39,cap:'Fotoalbum',zeige:{wenn:['blatt2_suche']},flaeche:[[120,34,146,42]],braucht:['gelernt:lebenslauf'],gibt:'blatt2_b',
    sperrgrund:'P|Das ist Tschaikowskis Fotoalbum. Frag ihn doch erst, wie er Komponist geworden ist!',
    nachFund:[{hat:['blatt2_a'],ohne:['blatt2_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt2_c'],ohne:['blatt2_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt2_a','blatt2_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{reihenfolge:'lebenslauf',frage:['T|Oh, mein Album! Die Bilder sind herausgefallen. Weißt du noch, wie mein Leben verlaufen ist?'],
     karten:[{id:'l_wotkinsk',bild:'img/karten/l_wotkinsk.webp',text:'Ein Junge in Wotkinsk hört ein Orchestrion.'},
      {id:'l_rubinstein',bild:'img/karten/l_rubinstein.webp',text:'Der junge Tschaikowski lernt bei Anton Rubinstein.'},
      {id:'l_ballette',bild:'img/karten/l_ballette.webp',text:'Tschaikowski schreibt Schwanensee und Dornröschen.'},
      {id:'l_auftrag',bild:'img/karten/l_auftrag.webp',text:'Der Leiter der Theater bittet ihn um den Nussknacker.'}],
     falsch:['T|Hm, lass mich nachdenken. Zuerst war ich ein Kind in Wotkinsk, dann lernte ich bei Anton Rubinstein.','T|Danach kamen meine Ballette, und zuletzt der Auftrag für den Nussknacker.']},
    nach:['T|Genau so war es! Und sieh mal: Im Album liegt ein Notenstück.'],
    hinweise:['P|Auf dem Klavier liegt ein dickes Album.','P|Die Bilder erzählen ein Leben, von klein bis groß. Der Schwan gehört zu Schwanensee, das Schloss mit den Rosen zu Dornröschen.','P|Leg die Bilder so, wie Tschaikowski dir sein Leben erzählt hat. Es steht auch in deinem Notizbuch.']},
   nuss(46,28,{art:'tipp',id:'tipp_musik'},['E|Auf einem Regalbrett steht ein winziger Nussknacker. Sein Tipp: Wer Musik gut erkennen will, muss sie vorher gehört haben.','P|Merk dir das! Und jetzt weiter.']),
   {id:'treppe',art:'ausgang',x:6,y:80,cap:'Zurück ins Büro',darstellung:'platz',ziel:['buero','tuer'],fuehrt:'Büro',flaeche:[[0,18,6,76],[0,76,14,90]]}]}, // Tür und Stufe links, im Ausschnitt nur schmal zu sehen

 buchladen:{titel:'Buchladen',bild:'img/szenen/buchladen.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Buchladen weiter.','Lass uns in den Buchladen gehen und uns dort noch einmal genau umsehen.'),massstab:0.8,
  weg:[[8,92],[69,92],[152,92]],
  eingaenge:{tuer:[28,92]}, // neben der Tür, nicht davor
  orte:[
   {id:'regal',art:'ansehen',x:52,y:30,cap:'Bücherregal',
    reaktionen:[{id:'nuss',lines:['E|Oben im Regal steht ein geschnitzter Nussknacker zwischen den Büchern.','E|Ein zweiter Nussknacker steht draußen im Schaufenster.']}],
    sonst:[['E|Bücher über Bücher. Hier könntest du Stunden verbringen.'],['E|Es riecht nach altem Papier.']]},
   {id:'musikdose',art:'hoeren',melodie:'zuckerfee',fassung:'spieluhr',nennt:true,flagge:'hat_gehoert',x:151,y:24,cap:'Musikdose',e:'🎶',lines:[
     'E|Auf dem Regal steht eine Musikdose. Du drehst an der Kurbel, und kleine Glöckchen spielen eine zarte Melodie.',
     'B|Das ist der Tanz der Zuckerfee aus dem neuen Ballett. Hübsch, nicht wahr?']},
   /* B14 (K32): Wenn er die Geschichte erzählt (ab blatt2_suche), steht er hinter dem Tresen; der Tresen verdeckt ihn unterhalb von bis. */
   {id:'buchhaendler',art:'gespraech',x:54,y:88,cap:'Buchhändler',figur:'buch',figurBei:[{wenn:['blatt2_suche'],x:84,y:84,bis:71}],
    start:[{wenn:['b_gruss'],knoten:'wieder'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['B|Willkommen in meinem Buchladen! Die ganze Stadt redet vom neuen Ballett im Theater.','B|Am Fenster liegt das Buch mit der Geschichte dazu.'],optionen:[ // er kennt das Ballett aus der Stadt und sagt es von sich aus
       {text:'Was ist das für ein Buch?',setzt:['b_gruss'],weiter:'hoffmann'},
       {text:'Ich schaue mich nur um.',setzt:['b_gruss'],ende:true}]},
     wieder:{lines:['B|Schön, dass du wiederkommst! Was darf es sein?'],optionen:[
       {text:'Erzählen Sie mir von dem Buch am Fenster.',weiter:'hoffmann'},
       {text:'Und wie wird das Märchen zum Ballett?',braucht:['gelernt:hoffmann'],weiter:'ballett'},
       {text:'Und die Musik dazu?',braucht:['gelernt:ballett'],weiter:'musik'},
       {text:'Ich schaue mich nur um.',ende:true}]},
     hoffmann:{lines:['B|Das ist „Nussknacker und Mausekönig“ von E. T. A. Hoffmann, geschrieben 1816.','B|Ein Märchen über ein Mädchen, einen Nussknacker und einen Mäusekönig mit sieben Köpfen.'],wissen:'hoffmann',
       verweis:['B|Das Buch am Fenster? Das hast du dir doch schon aufgeschrieben. Schau in dein Notizbuch!'],optionen:[
       {text:'Und wie wird das Märchen zum Ballett?',weiter:'ballett'},
       {text:'Wie geht die Geschichte?',braucht:['blatt2_suche'],weiter:'geschichte1'}, // für Blatt 2
       {text:'Danke!',weiter:'wieder'}]},
     geschichte1:{lines:['B|Es ist Weihnachtsabend. Die Kinder bekommen Geschenke, und der Pate Droßelmeier schenkt dem Mädchen einen Nussknacker.','B|Im Buch heißt das Mädchen Marie, im Ballett Clara.'],optionen:[
       {text:'Und dann?',weiter:'geschichte2'}]},
     geschichte2:{lines:['B|Um Mitternacht wird der Nussknacker lebendig und kämpft gegen den Mäusekönig.','B|Im Ballett wird er danach ein Prinz und reist mit Clara durch einen verschneiten Wald.'],wissen:'handlung1',
       verweis:['B|Die Geschichte habe ich dir schon erzählt. Sie steht in deinem Notizbuch.'],optionen:[
       {text:'Danke!',weiter:'wieder'}]},
     ballett:{lines:['B|Das Ballett im Theater erzählt diese Geschichte.','B|Und zwar so, wie sie der Franzose Alexandre Dumas nacherzählt hat.'],wissen:'ballett',
       verweis:['B|Wie das Märchen zum Ballett wird? Das weißt du schon, es steht in deinem Notizbuch.'],optionen:[
       {text:'Und die Musik dazu?',weiter:'musik'},
       {text:'Danke!',weiter:'wieder'}]},
     musik:{lines:['B|Hör dir die Musikdose dort auf dem Regal an.','B|Sie spielt ein Stück aus Herrn Tschaikowskis neuem Ballett!'],optionen:[ // ein Anlass für den Hören-Ort
       {text:'Danke!',weiter:'wieder'}]}}},
   nuss(106,71,{art:'wissen',id:'hoffmann_vielseitig'},['E|Gleich neben dem Tintenfass steht ein winziger Nussknacker. Er flüstert: Hoffmann war auch Richter, Komponist und Zeichner.','P|Ein Fund für dein Notizbuch. Weiter geht’s!']),
   /* Stück A von Blatt 2: das Buch am Fenster mit einem Notenstück als Lesezeichen; die Bilder der Geschichte ordnen (braucht die Erzählung des Buchhändlers) */
   {id:'buch',art:'raetsel',x:42,y:72,cap:'Buch am Fenster',zeige:{wenn:['blatt2_suche']},flaeche:[[27,69,44,78]],braucht:['gelernt:handlung1'],gibt:'blatt2_a',
    sperrgrund:'B|Das Buch erzählt die Geschichte vom Nussknacker. Frag mich zuerst, wie sie geht!',
    nachFund:[{hat:['blatt2_b'],ohne:['blatt2_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt2_c'],ohne:['blatt2_b'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt2_b','blatt2_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{reihenfolge:'geschichte',frage:['B|Das Lesezeichen gebe ich dir gern. Aber erst leg die Bilder so, wie die Geschichte geht!'],
     karten:[{id:'g_bescherung',bild:'img/karten/g_bescherung.webp',text:'Weihnachtsabend: Die Kinder bekommen Geschenke.'},
      {id:'g_nussknacker',bild:'img/karten/g_nussknacker.webp',text:'Der Pate Droßelmeier schenkt Clara einen Nussknacker.'},
      {id:'g_mitternacht',bild:'img/karten/g_mitternacht.webp',text:'Um Mitternacht kämpft der Nussknacker gegen den Mäusekönig.'},
      {id:'g_prinz',bild:'img/karten/g_prinz.webp',text:'Der Nussknacker wird ein Prinz und reist mit Clara durch den verschneiten Wald.'}],
     falsch:['B|Hör noch einmal: Zuerst packen die Kinder Geschenke aus. Dann schenkt Droßelmeier Clara den Nussknacker.','B|Um Mitternacht kommt der Kampf, und danach reist der Prinz mit Clara durch den Schnee.']},
    nach:['B|Genau so geht die Geschichte! Und hier, das Lesezeichen aus dem Buch.'],
    hinweise:['P|Im Buch am Fenster steckt etwas zwischen den Seiten.','P|Wer die Geschichte kennt, kann die Bilder ordnen.','P|Frag den Buchhändler, wie die Geschichte geht. Dann leg die Bilder in dieselbe Reihenfolge.']},
   {id:'tuer_raus',art:'ausgang',x:14,y:68,cap:'Hinaus auf die Straße',darstellung:'tuer',fuehrt:'Straße',flaeche:[[5,49,22,90]],ziel:['buchladen_aussen','tuer']}]},

 foyer:{titel:'Foyer des Theaters',bild:'img/szenen/foyer.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, im Foyer.','Lass uns ins Foyer gehen und uns dort noch einmal genau umsehen.'),massstab:1.05,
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
     anfang:{lines:['E|Sankt Petersburg, kurz vor Weihnachten. Im Foyer des Mariinski-Theaters ist es warm und hell.','E|Du tanzt in der Kindergruppe. Heute wird das neue Ballett „Der Nussknacker“ geprobt.'],optionen:[
       {text:'Wer kommt denn da so eilig?',weiter:'tsch'}]},
     tsch:{lines:['T|Ah, du bist aus der Kindergruppe! Ich bin Pjotr Iljitsch Tschaikowski, der Komponist.','T|Ich habe die Musik zum Nussknacker geschrieben. Und jetzt ist etwas Schlimmes passiert!'],optionen:[
       {text:'Was ist denn passiert?',weiter:'weg'}]},
     /* B12 (K32): Das Kind fragt gleich nach dem Mäusekönig (Pflichtfrage der geführten Szene); die Szene läuft nur einmal, danach lässt sich das nicht mehr fragen. */
     weg:{lines:['T|Meine Notenblätter sind verschwunden! Bald ist die Aufführung, und ohne Noten kann das Orchester nicht spielen.','T|Zuletzt hatte ich sie auf dem Weihnachtsmarkt. Wenn du mich fragst: Das war der Mäusekönig.'],optionen:[
       {text:'Was hat es mit dem Mäusekönig auf sich?',weiter:'koenig'}]},
     koenig:{lines:['T|In der Geschichte vom Nussknacker will der Mäusekönig immer etwas haben, mal Zuckerwerk, mal Marzipan.','T|Warum also nicht meine Noten? Nun ja, vielleicht ist er auch unschuldig.'],optionen:[
       /* die einzige Antwort mit dem Stadtplan (jede gebende Antwort zählt im Suchlauf eigens); gibt hängt an Antworten, nicht an Knoten:
          die Ansicht zeigt den Stadtplan in der Leiste erst nach den Zeilen des Knotens karte */
       {text:'Kann ich Ihnen helfen?',setzt:['kennt_tsch','hat_karte','blatt_geklaut','kennt_ballett'],gibt:'karte',weiter:'karte'}]},
     karte:{lines:['T|Das wäre wunderbar! Fang auf dem Weihnachtsmarkt an. Hier ist ein Stadtplan, damit du dich in Sankt Petersburg nicht verirrst.', // die Regel der Anlaufstelle hört jedes Kind mit dem Stadtplan
       'T|Komm zu mir, sobald du etwas Neues gefunden hast. Mein Arbeitszimmer ist gleich hinter dem Büro.'],optionen:[
       {text:'Bis bald!',weiter:'stolpern'}]},
     stolpern:{lines:['E|Tschaikowski eilt zur Probe. Du drehst dich um und stolperst fast über etwas Kleines, Braunes.','P|Hoppla! Vorsicht, hier unten wohne ich!'],optionen:[
       {text:'Eine Maus!',weiter:'pip'},
       {text:'Entschuldigung!',weiter:'pip'}]},
     pip:{lines:['P|Ich bin Pip, die Theatermaus. Ich habe alles gehört, und ich helfe dir suchen!','P|Nach jeder Vorstellung finde ich Krümel von den Gästen. Davon wird meine ganze Familie satt!'],optionen:[
       {text:'Erzähl mir von deiner Familie!',weiter:'reste'},
       {text:'Gern, Pip!',weiter:'notiz'}]},
     reste:{lines:['P|Wir sind elf Mäuse und wohnen unter der Bühne. Meine Oma schläft in einem alten Ballettschuh.','P|Wird das Ballett ein Erfolg, kommen viele Gäste. Und viele Gäste machen viele Krümel!'],optionen:[
       {text:'Dann suchen wir zusammen!',weiter:'notiz'}]},
     notiz:{lines:['P|Hier ist dein Notizbuch. Schreib dir alles auf, dann vergisst du nichts.','P|Und wenn du nicht weiterweißt, tipp mich einfach an!'],wissen:'anfang',leuchtet:['pip'],optionen:[ // der Pip-Knopf leuchtet einmal auf
       {text:'Los geht’s!',setzt:['pip_da','nb_da'],ende:true}]}}},
   /* Türen des Foyers: ganz antippbar (flaeche über dem Türblatt); verschlossene sagen, wohin sie führen und wann man hindurch kann (fuehrt) */
   {id:'eingangstuer',art:'ausgang',x:8,y:59,cap:'Eingangstür',darstellung:'tuer',ziel:['theater_aussen','tuer'],braucht:['pip_da'],fuehrt:'Platz vor dem Theater',flaeche:[[0,26,18,85]],
    sperrgrund:'E|Diese Tür führt hinaus auf den Platz vor dem Theater. Aber hier im Foyer wartet noch jemand auf dich.',
    hinweise:['P|Die Notenblätter liegen bestimmt nicht alle hier im Foyer.','P|Mit dem Stadtplan kommen wir in die Stadt. Aber erst müssen wir hinaus.','P|Tschaikowski war zuletzt auf dem Weihnachtsmarkt. Geh links durch die Eingangstür hinaus.']},
   {id:'garderobe',art:'ansehen',x:49,y:60,cap:'Garderobe',zeige:{wenn:['pip_da']},
    reaktionen:[{id:'mantel',wissen:'garderobe',lines:['E|Am Garderobentresen geben die Gäste im Winter ihre dicken Mäntel ab.','E|Auf dem Tresen steht eine kleine Glocke. Ding!']}],
    sonst:[['E|Ding! Die Glocke klingt hell durch das Foyer.'],['E|An den Haken hängt gerade kein einziger Mantel.']]},
   {id:'hausplan',art:'ansehen',x:78,y:50,cap:'Hausplan',zeige:{wenn:['pip_da']},
    reaktionen:[{id:'plan',lines:['E|Eine Skizze des Hauses, in einen Rahmen gehängt.','P|Siehst du die vielen Räume? Nicht alle kennen wir schon. Das Theater ist größer, als es von außen aussieht.']}],
    sonst:[['E|Zimmer neben Zimmer: Der Plan sieht aus wie ein Labyrinth.'],['P|Auf dem Plan finde ich jeden Weg, nur den zum Käse nicht.']]},
   /* Zehn-Uhr-Tor: der Sperrgrund passt vor und nach der Anfangsszene; die Hinweise passen vor und nach zehn Uhr (Stufe 3 führt zum Markt) */
   {id:'buerotuer',art:'ausgang',x:96,y:63,cap:'Tür zum Büro',darstellung:'tuer',ziel:['buero','strasse'],braucht:['pip_da','zehn_uhr'],fuehrt:'Büro',flaeche:[[90,49,101,77]],sperrgrund:'E|Das Büro ist noch zugesperrt. Die Verwaltung öffnet erst um zehn Uhr.',
    hinweise:['P|Im Theater gibt es mehr als dieses Foyer.','P|Hinter einer dieser Türen wird gearbeitet. Aber nicht vor zehn Uhr.','P|Die Tür in der Mitte führt ins Büro. Ist es noch nicht zehn Uhr, suchen wir erst auf dem Weihnachtsmarkt.']},
   /* Ballettsaal: öffnet mit dem Auftrag des Dirigenten (Akt 2) */
   {id:'ballettsaal',art:'ausgang',x:116,y:46,cap:'Rundbogentür',zeige:{wenn:['pip_da']},darstellung:'tuer',fuehrt:'Ballettsaal',flaeche:[[108,38,124,77]],ziel:['ballettsaal','tuer'],braucht:['auftrag2'],
    sperrgrund:'E|Über der Rundbogentür hängen zwei geschnitzte Ballettschuhe. Hier geht es zum Ballettsaal, aber heute üben die Kinder noch ohne dich.',
    hinweise:['P|Hinter dieser Tür wird getanzt.','P|Erst braucht das Orchester deine Hilfe.','P|Wenn dir der Dirigent im Orchestergraben einen Auftrag gegeben hat, geht die Tür zum Ballettsaal auf.']},
   {id:'buehne',art:'ansehen',x:136,y:63,cap:'Schmale Tür',zeige:{wenn:['pip_da']},fuehrt:'Bühne',flaeche:[[133,49,140,77]],
    reaktionen:[{id:'tuer',wissen:'buehne',lines:['E|Die schmale Tür in der Seitenwand führt zur Bühne. Sie ist verschlossen.','P|Dahinter wird heute noch gebaut und gemalt. Komm später wieder!']}],
    sonst:[['E|Von der Bühne dringt ein dumpfes Hämmern herüber.'],['P|Die Tür zur Bühne geht heute nicht auf.']]},
   {...nuss(116,25,{art:'instrument',id:'triangel'},['E|Hoch über der Rundbogentür steht ein winziger Nussknacker mit einer Triangel. Ting! Er schenkt sie dir.','P|Sie steckt jetzt in deiner Tasche. Und jetzt weiter mit den Notenblättern!']),zeige:{wenn:['pip_da']}},
   /* Übergang in Akt 2: Mit akt1_ende geht die blau-goldene Tür auf (dahinter stimmt das Orchester); beim ersten Durchgehen zeigt die Ansicht den Abschluss von Akt 1 */
   {id:'zuschauerraum',art:'ausgang',x:155,y:45,cap:'Blaue Tür',zeige:{wenn:['pip_da']},darstellung:'tuer',fuehrt:'Zuschauerraum',flaeche:[[147,30,160,85]],ziel:['zuschauerraum','tuer'],braucht:['akt1_ende'],
    akt_ende:1,uebergang:['E|Zwei Blätter liegen wieder auf Tschaikowskis Pult. Der erste Akt ist geschafft!','P|Hörst du? Hinter der blau-goldenen Tür stimmt das Orchester. Komm, wir gehen hinein!'],
    sperrgrund:'E|Hier geht es in den Zuschauerraum. Die blau-goldene Doppeltür öffnet erst, wenn Tschaikowski seine ersten Blätter zurückhat.',
    hinweise:['P|Hinter dieser Tür sitzen abends die Gäste.','P|Die Tür geht auf, wenn die erste Probe beginnt.','P|Bring Tschaikowski zwei ganze Blätter. Danach geht die blau-goldene Tür auf.']}]},

 theater_aussen:{titel:'Vor dem Mariinski-Theater',bild:'img/szenen/aussen-theater.jpg',fertig:false,weiter:weiter('Ich glaube, es geht vor dem Theater weiter.','Lass uns vor das Theater gehen und uns dort noch einmal genau umsehen.'),massstab:0.95,snow:18,
  weg:[[10,90],[80,90],[150,90]],
  bilder:[{wenn:['plakat_ab'],bild:'img/szenen/aussen-theater-ohne-plakat.jpg'},{wenn:['blatt2_suche'],nicht:['plakat_ab'],bild:'img/szenen/aussen-theater-plakat-lose.jpg',bildfolge:{bild:'img/anim/plakat-ecke-theater.webp',bilder:8,px:[750,451.67,44,44],folge:[0,1,0,1,0],takt:160,pause:2200}}], // B11: das lose Plakat links, danach die leere Tafel
  eingaenge:{strasse:[37,90],tuer:[136,90],plakat:[76,90]}, // vor der Treppe und rechts der Tür, nicht vor Tür und Straße; plakat: links neben der Tafel (Rückkehr aus der Nahansicht)
  orte:[
   {id:'plakat',art:'ansehen',x:150,y:55,cap:'Plakat',
    reaktionen:[{id:'mariinski',wissen:'mariinski',lines:[
      'E|Auf dem Plakat stehen der Nussknacker und Clara vor einem Weihnachtsbaum. Dazu steht dort: Der Nussknacker. Ballett in zwei Akten. Musik: P. Tschaikowski.',
      'E|Ein Ballett ist eine Geschichte, die getanzt wird, zur Musik eines Orchesters.',
      'P|Mein Zuhause, das Mariinski-Theater! Es wurde 1860 eröffnet.']}],
    sonst:[['E|Hinter Clara und dem Nussknacker auf dem Plakat leuchtet der Weihnachtsbaum.'],['E|Schnee fällt auf die Laternen vor dem Theater.']]},
   {id:'tuer',art:'ausgang',x:121,y:60,cap:'Tür zum Theater',darstellung:'tuer',ziel:['foyer','eingang'],fuehrt:'Foyer',flaeche:[[113,34,130,84]]},
   nuss(58,66,{art:'tipp',id:'tipp_fragen'},['E|Auf einer Stufe der Treppe steht ein winziger Nussknacker. Sein Tipp: Menschen wissen oft mehr, als sie von selbst erzählen.','P|Gut zu wissen! Und jetzt weiter.']),
   /* Fläche: der Platz links mit der Straße zu den Kutschen und der Stadt im Hintergrund, bis an den linken und unteren Bildrand (vor der Treppe) */
   /* Stück C von Blatt 2 (B11): Das linke Plakat hängt lose (abstehende Ecke im Raumbild ab blatt2_suche). Antippen öffnet die Nahansicht (Raum plakatwand);
      dort rollt das Kind das Plakat ein, der Notenfetzen fällt heraus, Pip stellt seine Frage und gibt ihn her (plakat_frage). Danach ist die Tafel leer. */
   {id:'plakat_lose',art:'ausgang',x:95,y:53,cap:'Plakat mit loser Ecke',darstellung:'platz',fuehrt:'Plakattafel',zeige:{wenn:['blatt2_suche'],nicht:['plakat_frage']},flaeche:[[88,40,102,67]],ziel:['plakatwand','nah'],
    hinweise:['P|Das linke Plakat hängt ein bisschen schief.','P|An dem Plakat links steht unten eine Ecke ab.','P|Sieh dir das linke Plakat einmal ganz aus der Nähe an.']},
   {id:'tafel',art:'ansehen',x:95,y:53,cap:'Leere Plakattafel',zeige:{wenn:['plakat_frage']},flaeche:[[88,40,102,67]],
    reaktionen:[{id:'leer',lines:['E|Die Tafel ist leer. Das Plakat steckt eingerollt in deiner Tasche.']}],
    sonst:[['E|Am leeren Brett kleben noch Reste vom Kleister.'],['P|Ob hier bald ein neues Plakat hängt?']]},
   {id:'strasse',art:'ausgang',x:22,y:62,cap:'Zurück in die Stadt',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[0,60,33,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Das Theater ist groß, aber die Stadt ist noch größer.','P|Mit dem Stadtplan kommen wir überall hin.','P|Tipp links auf die Straße, dann öffnet sich der Stadtplan.']}]},

 /* Nahansicht der Plakattafel vor dem Theater (B11). nah:true: ein Raum ohne Figuren und ohne Laufen, die Ansicht zeigt nur das Bild und die Orte; der Ausgang
    führt zurück. Bild 1280×714: das Papier liegt bei x 440 bis 839, y 146 bis 656, die abstehende Ecke unten rechts. */
 plakatwand:{nah:true,titel:'An der Plakattafel',bild:'img/szenen/plakatwand.jpg',bilder:[{wenn:['plakat_ab'],bild:'img/szenen/plakatwand-leer.jpg'}],fertig:false,snow:18,
  weiter:weiter('Ich glaube, es geht vor dem Theater weiter, an der Plakattafel.','Lass uns vor das Theater gehen und die Plakattafel links noch einmal aus der Nähe ansehen.'),
  weg:[[70,96],[90,96]],
  eingaenge:{nah:[80,96]},
  orte:[
   {id:'zurueck',art:'ausgang',x:16,y:80,cap:'Zurück auf den Platz',darstellung:'platz',fuehrt:'Theaterplatz',flaeche:[[0,0,34,100]],ziel:['theater_aussen','plakat']},
   {id:'plakat',art:'gegenstand',x:98,y:82,cap:'Loses Plakat',zeige:{nicht:['plakat_ab']},flaeche:[[53,21,107,92]],gibt:'plakat',flagge:'plakat_ab',folgt:'fetzen',einrollen:{px:[440,146,400,510],fetzen:[645,408]},
    lines:['E|Du rollst das Plakat vorsichtig ein und steckst es in deine Tasche. Dabei löst sich ein Fetzen Papier und fällt zu Boden.','P|Den hebe ich auf! Was stand da denn? „Vom Komponisten von Schwanensee und Dornröschen“ … Hm.'],
    hinweise:['P|Sieh mal, unten rechts!','P|Die Ecke steht ab. Das Plakat hält kaum noch.','P|Mit leeren Händen kannst du es einrollen und mitnehmen.']},
   /* Pips Frage (Entwurf, 16.12.2026): Er hat das Plakat gelesen und grübelt. Die drei Ballette Tschaikowskis nennt das Plakat (GEGENSTAENDE.plakat.schau), das vierte
      ist von Léo Delibes. Ohne Scheitern (Regel 15): Auf eine falsche Antwort folgt für alle derselbe Satz (why), kein Zähler, keine Sonderhilfe. Pip hat das Stück aufgehoben und gibt es nach der richtigen Antwort. */
   {id:'fetzen',art:'raetsel',x:80,y:86,cap:'Pip mit dem Notenfetzen',zeige:{wenn:['plakat_ab']},flaeche:[[60,76,100,96]],gibt:'blatt2_c',flagge:'plakat_frage',folgt:'zurueck',bildfolge:{bild:'img/anim/pip-fetzen.webp',bilder:8,folge:[0,1,2,3,4,5,6,7],takt:125,pause:0},
    nachFund:[{hat:['blatt2_a'],ohne:['blatt2_b'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt2_b'],ohne:['blatt2_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt2_a','blatt2_b'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Pip grübelt: Welches dieser Ballette war gleich noch einmal nicht von Tschaikowski?',a:['Coppélia','Schwanensee','Dornröschen','Der Nussknacker'],wissen:'delibes',
     why:'P|Auf dem Plakat steht: vom Komponisten von Schwanensee und Dornröschen. Und der Nussknacker ist sein neues Ballett.'},
    nach:['P|Genau, „Coppélia“! Das hat der Franzose Léo Delibes geschrieben. In Sankt Petersburg wurde es auch getanzt, darum bringe ich es immer durcheinander.','P|Ach ja, dein Notenfetzen! Hier, bitte.'],
    hinweise:['P|Was stand noch gleich auf dem Plakat?','P|Sieh dir das Plakat in deiner Tasche noch einmal an.','P|Drei der Ballette nennt das Plakat selbst. Auch Tschaikowski und der Buchhändler haben von ihnen erzählt.']}]},

 buchladen_aussen:{titel:'Vor dem Buchladen',bild:'img/szenen/aussen-buchladen.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Buchladen weiter, draußen vor der Tür.','Lass uns vor den Buchladen gehen und uns dort noch einmal genau umsehen.'),massstab:1.05,snow:18,
  weg:[[10,92],[80,92],[150,92]],
  eingaenge:{strasse:[133,92],tuer:[120,92]}, // neben Tür und Straße, nicht davor
  orte:[
   {id:'schaufenster',art:'ansehen',x:58,y:58,cap:'Schaufenster',
    reaktionen:[{id:'nuss',wissen:'erzgebirge',lines:[
      'E|Im Schaufenster stehen Bücher, und mittendrin ein geschnitzter Nussknacker mit roter Jacke.',
      'E|Solche Figuren kommen aus dem Erzgebirge und sind weltberühmt.']}],
    sonst:[['E|Im Fenster liegen Bücher über Bücher.'],['E|Der kleine Nussknacker schaut dich streng an.']]},
   {id:'tuer',art:'ausgang',x:104,y:62,cap:'Tür zum Buchladen',darstellung:'tuer',ziel:['buchladen','tuer'],fuehrt:'Buchladen',flaeche:[[95,42,113,84]]},
   nuss(82,73,{art:'instrument',id:'tamburin'},['E|Auf der Fensterbank steht ein winziger Nussknacker mit einem Tamburin. Er schenkt es dir.','P|Es steckt jetzt in deiner Tasche. Und jetzt weiter!']),
   /* Fläche: die Straße rechts neben dem Haus zur Stadt mit den Kuppeln, bis an den rechten Bildrand, dazu der Gehweg unter dem Aufsteller */
   {id:'strasse',art:'ausgang',x:149,y:72,cap:'Zurück in die Stadt',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[145,56,160,100],[116,91,145,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Hier draußen ist es kalt. Hinein oder weiter?','P|Der Laden hat offen, und die Stadt hat noch mehr Ecken.','P|Tipp rechts auf die Straße, dann öffnet sich der Stadtplan.']}]},

 /* ======== Akt 2: Durch den Schnee ins Süßigkeitenreich (Entwurf docs/superpowers/specs/2026-12-16-akt2-ablauf.md, Änderungen vom 16.12.2026) ========
    Sprecher: G Dirigent, H Händlerin, Z Bühnenbauer, Kinder der Tanzgruppe W Warja, N Kolja (Nikolai), S Sonja. Kolja fällt in Akt 3 aus.
    Ballettsaal (hinter der Rundbogentür): Hier üben die Kinder, am Klavier begleitet; er öffnet mit dem Auftrag des Dirigenten (auftrag2). Das Orchester probt im
    Orchestergraben unter dem Zuschauerraum (hinter der blau-goldenen Tür, dem Übergang von Akt 1 zu Akt 2). */
 ballettsaal:{musik:'klavier',titel:'Ballettsaal',bild:'img/szenen/ballettsaal.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, im Ballettsaal.','Lass uns in den Ballettsaal gehen und uns dort noch einmal genau umsehen.'),massstab:1.4,
  weg:[[14,92],[80,92],[146,92]],
  eingaenge:{tuer:[46,92]},
  /* Akt 3: Beim ersten Betreten nach dem Ende von Akt 2 probt Ballettmeister Iwanow mit den Kindern (der Pianist spielt den Trepak), dann gibt er den Auftrag (geführt).
     Im Ballettsaal steht nur ein Klavier (musik:'klavier'): Jede Musik hier spielt der Pianist am Klavier. */
  eintritt:[{akt:3,wenn:['akt2_ende'],nicht:['gehoert:trepak'],ort:'korrepetitor'},{akt:3,wenn:['akt2_ende'],nicht:['auftrag3'],ort:'iwanow_auftakt'},
   {akt:3,wenn:['tee_gehoert','tanztafel'],nicht:['kolja_aus'],ort:'iwanow'}, // Koljas Unfall, sobald die Stücke A und B gefunden sind
   {akt:3,wenn:['ersatz_gefunden'],nicht:['kolja_lohn'],ort:'kolja_bank'}],
  orte:[
   {id:'tuer',art:'ausgang',x:5,y:74,cap:'Zurück ins Foyer',darstellung:'platz',fuehrt:'Foyer',flaeche:[[0,68,12,100]],ziel:['foyer','ballettsaal']},
   {id:'korrepetitor',art:'hoeren',melodie:'trepak',fassung:'klavier',nennt:true,flagge:'hat_gehoert',x:139,y:87,cap:'Pianist',figur:'korrepetitor',
    probe:{akt:3,wenn:['akt2_ende'],nicht:['auftrag3'],pause:['E|Der Pianist blättert in seinen Noten. Bei jeder Probe spielt er die Musik auf dem Klavier.']},
    lines:['E|Am Klavier spielt ein Pianist einen wilden, schnellen Tanz. Die Kinder springen dazu in die Luft.','I|Halt! Das war der Trepak, ein russischer Tanz. Noch einmal, und leichter!']},
   {id:'iwanow_auftakt',akt:3,art:'gespraech',x:120,y:78,cap:'Iwanow',figur:'iwanow',zeige:{wenn:['akt2_ende'],nicht:['auftrag3']},gefuehrt:true,
    start:[{knoten:'probe'}],
    knoten:{
     probe:{lines:['I|Eins, zwei, drei, und hopp! Ah, da bist du ja. Ich bin Lew Iwanow, der Ballettmeister.','I|Ballettmeister Petipa ist krank, darum probe ich heute die Tänze aus dem Reich der Süßigkeiten.'],wissen:'petipa',
       verweis:['I|Wer ich bin, steht in deinem Notizbuch. Heute proben wir die Tänze aus dem Reich der Süßigkeiten.'],optionen:[
       {text:'Welche Tänze sind das?',weiter:'taenze'}]},
     taenze:{lines:['I|Jeder Tanz steht für eine Köstlichkeit aus einem fernen Land: Schokolade, Kaffee, Tee und noch mehr.','I|Diese Länder hat sich Tschaikowski in seiner Musik ausgedacht, wie in einem Märchen.'],wissen:'taenze_laender',
       verweis:['I|Welche Köstlichkeit zu welchem Tanz gehört, steht in deinem Notizbuch.'],optionen:[
       {text:'Und was fehlt Ihnen?',weiter:'auftrag'}]},
     auftrag:{lines:['I|Für zwei Tänze fehlen mir die Noten, und keiner weiß mehr genau, wie sie klingen.','I|Hör dich in der Stadt um, wo Kaffee und Tee herkommen. Vielleicht spielt dort jemand diese Musik.'],optionen:[
       {text:'Ich höre mich um!',setzt:['auftrag3'],ende:true}]}}},
   {id:'iwanow',akt:3,art:'gespraech',x:120,y:78,cap:'Iwanow',figur:'iwanow',zeige:{wenn:['auftrag3']},
    start:[{wenn:['tee_gehoert','tanztafel'],nicht:['kolja_aus'],knoten:'unfall'},{wenn:['ersatz_gefunden'],knoten:'ersatz_da'},{wenn:['kolja_aus'],knoten:'suche'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['I|Na, was hast du in der Stadt gehört? Kaffee, Tee, Schokolade?'],optionen:[
       {text:'Welche Tänze gibt es noch einmal?',weiter:'taenze'},
       {text:'Bis später!',ende:true}]},
     taenze:{lines:['I|Jeder Tanz steht für eine Köstlichkeit aus einem fernen Land: Schokolade, Kaffee, Tee und noch mehr.','I|Diese Länder hat sich Tschaikowski in seiner Musik ausgedacht, wie in einem Märchen.'],wissen:'taenze_laender',
       verweis:['I|Das habe ich dir schon erzählt. Schau in dein Notizbuch!'],optionen:[
       {text:'Danke!',weiter:'hallo'}]},
     /* K31c, die Katastrophe: Kolja kommt bei einem Sprung unglücklich auf (niemand ist schuld), er tanzt im Chinesischen Tanz, in zwei Tagen ist Hauptprobe */
     unfall:{lines:['I|Halt, halt, halt! Das ist ein Unglück: Kolja ist bei einem Sprung unglücklich aufgekommen.','I|Sein Bein steckt in einer Schiene. Schuld ist niemand, so etwas passiert.'],optionen:[
       {text:'Was bedeutet das für den Tanz?',weiter:'tanz'}]},
     tanz:{lines:['I|Kolja tanzt im Chinesischen Tanz, und in zwei Tagen ist Hauptprobe!','I|Wer soll nur für ihn springen?'],optionen:[
       {text:'Kann ich helfen?',weiter:'hilfe'}]},
     hilfe:{lines:['I|Such in der Stadt ein Kind, das den Takt des Chinesischen Tanzes trifft. Der Sohn des Kaffeehauswirts, die Tochter der Teedame und der Schiffsjunge kommen in Frage.','I|Probier mit jedem den Takt. Du hörst und siehst, wer ihn trifft: Die betonten Zählzeiten leuchten.'],optionen:[
       {text:'Ich suche Ersatz!',setzt:['kolja_aus'],ende:true}]},
     suche:{lines:['I|Hast du schon jemanden gefunden? Probier den Takt mit dem Sohn des Kaffeehauswirts, mit der Tochter der Teedame und mit dem Schiffsjungen.'],optionen:[
       {text:'Ich suche weiter!',ende:true}]},
     ersatz_da:{lines:['I|Du hast ein Kind gefunden, das den Takt trifft! Wunderbar. Kolja zeigt ihm von der Bank aus die Schritte.','I|Die anderen beiden helfen auf ihre Art. Hier ist niemand schlecht, jeder hat seine Aufgabe.'],optionen:[
       {text:'Gern geschehen!',ende:true}]}}},
   /* Stück B von Blatt 5: Iwanows Tafel mit den Tänzen, vier Tänze den Ländern zuordnen (nur wer alle vier gehört und benannt bekam). Entwurf: Die Tafel soll im Lauf des Akts wachsen. */
   {id:'tafel',akt:3,art:'raetsel',x:14,y:26,cap:'Tafel mit den Tänzen',flaeche:[[4,8,23,40]],zeige:{wenn:['auftrag3']},braucht:['kennt:trepak','kennt:chinesisch','kennt:arabisch','kennt:spanisch'],gibt:'blatt5_b',flagge:'tanztafel',
    sperrgrund:'P|Iwanows Tafel ist ganz durcheinander. Hör dich erst nach allen vier Tänzen um: Trepak, Chinesischer, Arabischer und Spanischer Tanz.',
    nachFund:[{hat:['blatt5_a'],ohne:['blatt5_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt5_c'],ohne:['blatt5_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt5_a','blatt5_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{zuordnen:'taenze',frage:['I|Jeder Tanz steht für ein Land, das sich Tschaikowski ausgedacht hat. Ordne sie mir zu!','I|Du hast sie alle schon gehört.'],
     paare:[{id:'t_trepak',text:'Der Trepak',passt:'russland'},{id:'t_chinesisch',text:'Der Chinesische Tanz',passt:'china'},{id:'t_arabisch',text:'Der Arabische Tanz',passt:'arabien'},{id:'t_spanisch',text:'Der Spanische Tanz',passt:'spanien'}],
     antworten:[{id:'russland',text:'Russland'},{id:'china',text:'China'},{id:'arabien',text:'Arabien'},{id:'spanien',text:'Spanien'}],
     falsch:['I|Hm, denk an die Orte: Der Tee kam aus China, der Kaffee aus Arabien, und zur Schokolade gehört der Spanische Tanz.','I|Und der Trepak ist ein russischer Tanz.'],wissen:'taenze_zugeordnet'},
    nach:['I|Alles am richtigen Platz! Und schau: Hinter der Tafel steckt ein Notenstück.'],
    hinweise:['P|An der Wand hängt Iwanows Tafel.','P|Zu jedem Tanz gehört ein Land. Hast du schon alle vier Tänze gehört?','P|Der Tee kam aus China, der Kaffee aus Arabien, zur Schokolade gehört der Spanische Tanz, und der Trepak ist russisch.']},
   /* Kinder der Tanzgruppe: Warja (lebhaft, vorlaut, herzlich), Kolja (verträumt), Sonja (ernst, fleißig, tanzt die Clara) */
   {id:'warja',art:'gespraech',x:72,y:92,cap:'Warja',figur:'warja',
    start:[{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['W|Hallo! Ich bin Warja. Du bist doch die mit den Notenblättern, oder?','W|Meine Tante hat den Süßwarenladen in der Stadt. Da gibt es Marzipan in allen Farben!'],optionen:[
       {text:'Was tanzt du?',weiter:'tanz'},
       {text:'Bis später!',ende:true}]},
     tanz:{lines:['W|Ich bin eine Schneeflocke! Wir wirbeln über die Bühne, so schnell wir können.','W|Iwanow ruft dann immer: Leichter, Warja, leichter!'],optionen:[
       {text:'Viel Spaß!',ende:true}]}}},
   {id:'kolja',art:'gespraech',x:88,y:80,cap:'Kolja',figur:'kolja',zeige:{nicht:['kolja_aus']},
    start:[{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['N|Oh, hallo. Entschuldige, ich habe gerade geträumt.','N|Ich bin Kolja. Ich tanze einen Zinnsoldaten in der Schlacht gegen die Mäuse.'],optionen:[
       {text:'Wovon hast du geträumt?',weiter:'traum'},
       {text:'Bis später!',ende:true}]},
     traum:{lines:['N|Von Schiffen! Im Hafen liegen Schiffe aus aller Welt.','N|Beim Tanzen denke ich manchmal auch daran. Dann stolpere ich fast über meine eigenen Füße.'],optionen:[
       {text:'Pass gut auf dich auf!',ende:true}]}}},
   {id:'sonja',art:'gespraech',x:104,y:92,cap:'Sonja',figur:'sonja',
    start:[{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['S|Psst, ich übe gerade. Ich bin Sonja und tanze die Clara.','S|Clara ist das Mädchen, das den Nussknacker geschenkt bekommt.'],optionen:[
       {text:'Bist du aufgeregt?',weiter:'zaehlen'},
       {text:'Bis später!',ende:true}]},
     zaehlen:{lines:['S|Ein bisschen. Darum zähle ich immer leise mit: eins, zwei, drei.','S|Wer gut zuhört, verpasst keinen Einsatz.'],optionen:[
       {text:'Das merke ich mir!',ende:true}]}}},
   /* K31c: nach dem Unfall sitzt Kolja mit geschientem Bein auf der Bank; mit dem Ersatzkind gibt er Stück C von Blatt 5 aus seinem Schuhbeutel */
   {id:'kolja_bank',akt:3,art:'gespraech',x:48,y:78,cap:'Kolja auf der Bank',figur:'kolja-bank',zeige:{wenn:['kolja_aus']},
    start:[{wenn:['kolja_lohn'],knoten:'danach'},{wenn:['ersatz_gefunden'],knoten:'lohn'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['N|Autsch! Ich bin bei einem Sprung unglücklich aufgekommen. Niemand ist schuld, so etwas passiert.','N|Jetzt sitze ich mit meiner Schiene auf der Bank und schaue nur zu. Dabei tanze ich im Chinesischen Tanz!'],optionen:[
       {text:'Gute Besserung!',ende:true}]},
     lohn:{lines:['N|Du hast jemanden gefunden, der den Takt trifft! Ich zeige ihm von der Bank aus alle Schritte.','N|Warte, in meinem Schuhbeutel steckt noch ein Notenstück. Ich hatte es zum Glück nicht verloren. Nimm es!'],optionen:[
       {text:'Danke, Kolja!',gibt:'blatt5_c',setzt:['kolja_lohn'],ende:true}]},
     danach:{lines:['N|Es geht schon ein bisschen besser. Von der Bank aus zähle ich die Schritte mit: eins, zwei, drei, vier.'],optionen:[
       {text:'Weiter so!',ende:true}]}}},
   {id:'ersatz_wirtssohn',akt:3,art:'gespraech',x:88,y:80,cap:'Sohn des Wirts',figur:'wirtssohn',zeige:{wenn:['kolja_aus','ersatz_wirtssohn'],nicht:['ersatz_teetochter','ersatz_schiffsjunge']},
    start:[{knoten:'hallo'}],knoten:{hallo:{lines:['U|Kolja zeigt mir die Schritte von der Bank aus. Eins, zwei, drei, vier, und hopp!','U|Ich bin ein bisschen aufgeregt, aber es macht Spaß. Mein Vater bringt den Tänzern heißen Kaffee.'],optionen:[{text:'Viel Erfolg!',ende:true}]}}},
   {id:'ersatz_teetochter',akt:3,art:'gespraech',x:88,y:80,cap:'Tochter der Teedame',figur:'teetochter',zeige:{wenn:['kolja_aus','ersatz_teetochter'],nicht:['ersatz_wirtssohn','ersatz_schiffsjunge']},
    start:[{knoten:'hallo'}],knoten:{hallo:{lines:['Y|Kolja zeigt mir die Schritte von der Bank aus. Ich zähle laut mit, dann verliere ich den Takt nicht.','Y|Ich bin ein bisschen aufgeregt, aber es macht Spaß. Meine Mutter schickt Tee für alle.'],optionen:[{text:'Viel Erfolg!',ende:true}]}}},
   {id:'ersatz_schiffsjunge',akt:3,art:'gespraech',x:88,y:80,cap:'Schiffsjunge',figur:'schiffsjunge',zeige:{wenn:['kolja_aus','ersatz_schiffsjunge'],nicht:['ersatz_wirtssohn','ersatz_teetochter']},
    start:[{knoten:'hallo'}],knoten:{hallo:{lines:['J|Kolja zeigt mir die Schritte von der Bank aus. Hier schaukelt zum Glück nichts!','J|Ich bin ein bisschen aufgeregt, aber es macht Spaß. Aufs Tanzen freue ich mich mehr als auf jede Seefahrt.'],optionen:[{text:'Viel Erfolg!',ende:true}]}}},
   /* Akt 4, Blatt 7 Stück C (Entwurf: den Takt mittippen; gebaut als Hörfrage, das Notenspiel ist noch in der Werkstatt) */
   {id:'trepak_probe',akt:4,art:'raetsel',x:100,y:32,cap:'Trepak-Probe',zeige:{wenn:['auftrag4']},braucht:['kennt:trepak'],gibt:'blatt7_b',flagge:'trepak_getippt',
    sperrgrund:'P|Iwanow probt mit den Kindern einen wilden Tanz. Hast du ihn schon richtig gehört? Hör dich noch einmal um!',
    nachFund:[{hat:['blatt7_a'],lines:['P|Jetzt hast du beide Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Iwanow lässt den Trepak am Klavier spielen, und die Kinder stampfen im Takt. Wie viele Schläge zählt er in jedem Takt?',a:['Zwei, schnell und kräftig','Drei, schwingend wie bei einem Walzer','Vier, ruhig und langsam'],
     klaenge:[{melodie:'trepak',fassung:'klavier'}],
     why:'I|Hör genau hin und stampf mit: Der Trepak geht eins, zwei, eins, zwei, schnell und kräftig.'},
    nach:['I|Zwei Schläge, genau! Und seht nur: Auf dem Klavier lag ein Notenstück, das der Pianist vergessen hat.'],
    hinweise:['P|Iwanow probt den Trepak mit den Kindern.','P|Hör genau hin und stampf mit. Wie viele Schläge gehören zusammen?','P|Der Trepak geht eins, zwei, eins, zwei: zwei Schläge in jedem Takt.']},
   /* Akt 4, Blatt 8 Stück A (Entwurf: vier Abschnitte der Melodie nach Gehör ordnen; gebaut als Hörfrage hoch und tief) */
   {id:'warja_ueben',akt:4,art:'raetsel',x:68,y:28,cap:'Warja am Klavier',zeige:{wenn:['blatt7_benannt']},braucht:['kennt:zuckerfee'],gibt:'blatt8_a',flagge:'warja_geholfen',
    sperrgrund:'P|Warja übt einen zarten Tanz am Klavier. Kennst du die Melodie schon? Hör dich in einem Laden voller Bücher um.',
    nachFund:[{hat:['blatt8_b'],lines:['P|Jetzt hast du beide Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Warja übt den Tanz der Zuckerfee am Klavier und kommt immer an derselben Stelle heraus. Hör gut zu: Klingt die Melodie am Ende höher oder tiefer als am Anfang?',a:['Tiefer: Am Schluss sinkt sie nach unten und bleibt lange liegen','Höher: Am Schluss steigt sie immer weiter nach oben','Gleich hoch: Sie bleibt immer auf demselben Ton'],
     klaenge:[{melodie:'zuckerfee',fassung:'klavier'}],
     why:'W|Hör auf den Schluss: Die letzten Töne sinken nach unten, und der allerletzte klingt lange.'},
    nach:['W|Genau, tiefer! Jetzt weiß ich, wo ich herauskomme. Danke! Hier, das lag in meinem Notenheft.'],
    hinweise:['P|Warja übt am Klavier.','P|Vergleiche den Anfang mit dem Schluss: Wo klingt es höher, wo tiefer?','P|Die Melodie beginnt hoch und sinkt am Schluss nach unten.']},
   {id:'bank',art:'ansehen',x:48,y:66,cap:'Bank mit Ballettschuhen',zeige:{nicht:['kolja_aus']}, // nach dem Unfall sitzt Kolja dort (kolja_bank)
    flaeche:[[35,60,62,76]],
    reaktionen:[{id:'schuhe',wissen:'spitzenschuhe',lines:['E|Auf der Bank liegen Ballettschuhe. Bei einigen ist die Spitze ganz hart.','P|Damit tanzen die großen Ballerinas auf den Zehenspitzen!']}],
    sonst:[['E|Ein Paar Schuhe ist mit Bändern zusammengeknotet.'],['P|Wie die wohl riechen? Lieber nicht schnuppern.']]},
   /* Im Ballettsaal steht nur ein Klavier (musik:'klavier'): Jede Probe hier spielt der Pianist am Klavier, nie das Orchester. */
   {id:'klavier',art:'ansehen',x:150,y:70,cap:'Klavier',flaeche:[[146,48,160,88]],
    reaktionen:[{id:'still',lines:['E|Im Ballettsaal steht nur ein Klavier. Zu jeder Probe spielt der Pianist darauf die Musik.','P|Pst, das Klavier macht gerade Pause.']}],
    sonst:[['E|Auf dem Notenständer des Klaviers liegt ein Blatt mit Tanzschritten.'],['E|Eine Taste klemmt ein bisschen.']]},
   nuss(150,40,{art:'wissen',id:'kolophonium'},['E|Auf dem Klavier sitzt ein winziger Nussknacker. Er flüstert: Tänzer reiben ihre Schuhsohlen mit Kolophonium ein, dann rutschen sie nicht.','P|Gut zu wissen! Und jetzt weiter.'])]},

 zuschauerraum:{musik:'orchester',titel:'Zuschauerraum',bild:'img/szenen/zuschauerraum.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, im Zuschauerraum.','Lass uns in den Zuschauerraum gehen und uns dort noch einmal genau umsehen.'),massstab:1.2,
  /* Probe mit Bühnenbild: solange die Kulissen stehen und Akt 2 läuft, ist der Vorhang offen (Festsaal auf der Bühne) */
  bilder:[{wenn:['buehnenbild_steht'],nicht:['akt2_ende'],bild:'img/szenen/zuschauerraum-probe.jpg'},{wenn:['finale'],bild:'img/szenen/zuschauerraum-probe.jpg'}], // Akt 4: im Finale ist der Vorhang auf (das Finale selbst spielt in der Loge)
  weg:[[80,95],[88,95],[96,95]], // auf dem Läufer im Mittelgang (Läufer bei y 95 etwa x 62 bis 102, Pip steht 25 links vom Kind)
  tiefe:{gang:[[80,95],[80,80]],yUnten:95,massUnten:1.2,yOben:80,massOben:0.6}, // B19: der Mittelgang führt von unten nach oben zur Bühne, dabei werden Kind und Pip kleiner (Rückansicht)
  eingaenge:{tuer:[96,95],graben:[96,95],buehne:[96,95],zur_loge:[96,95]},
  // links im Mittelgang, damit Kind und Pip den Graben vorn nicht verdecken
  orte:[
   {id:'tuer',art:'ausgang',x:12,y:92,cap:'Zurück ins Foyer',darstellung:'platz',fuehrt:'Foyer',flaeche:[[0,84,28,100]],ziel:['foyer','zuschauerraum']},
   {id:'graben',art:'ausgang',x:57,y:73,cap:'Hinunter in den Orchestergraben',darstellung:'platz',fuehrt:'Orchestergraben',flaeche:[[54,70,106,77]],ziel:['orchestergraben','treppe']},
   {id:'vorhang',art:'ansehen',x:80,y:52,cap:'Vorhang',flaeche:[[57,35,103,68]],zeige:{nicht:['buehnenbild_steht']},
    reaktionen:[{id:'zu',lines:['E|Der blaue Vorhang ist zu. Dahinter liegt die Bühne.','P|Wenn er aufgeht, beginnt das Ballett!']}],
    sonst:[['E|Goldene Fransen hängen am Vorhang.'],['P|Ich würde so gern einmal dahinter schauen.']]},
   /* Stück B von Blatt 4: die Probe mit Bühnenbild, zwei Ausschnitte nacheinander, den Wechsel beschreiben (der Dirigent schickt das Kind hier hinauf) */
   {id:'probe2',art:'raetsel',x:80,y:52,cap:'Bühne',flaeche:[[57,35,103,68]],zeige:{wenn:['buehnenbild_steht'],nicht:['akt3_ende']},braucht:['kennt:rohrfloeten','kennt:marsch'],gibt:'blatt4_b',
    sperrgrund:'E|Auf der Bühne steht schon das Bühnenbild, aber die Probe hat noch nicht begonnen. Unten im Orchestergraben proben erst die Flöten.',
    nachFund:[{hat:['blatt4_a'],ohne:['blatt4_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt4_c'],ohne:['blatt4_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt4_a','blatt4_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Das Orchester spielt erst ein Stück vom Weihnachtsfest, dann eins aus dem Reich der Süßigkeiten. Wie verändert sich die Musik?',
     a:['Erst laut und kräftig, dann leicht und hoch','Erst leicht und hoch, dann laut und kräftig','Sie bleibt gleich'],
     klaenge:[{melodie:'marsch',fassung:'orchester'},{melodie:'rohrfloeten',fassung:'orchester'}],
     why:'G|Hör noch einmal: Der Marsch stampft kräftig, dann hüpfen die Flöten leicht und hoch.'},
    nach:['G|Genau, ein richtiger Stimmungswechsel! Das ruft dir der Dirigent von unten zu.','G|Übrigens: Das hier lag in meinem falschen Notenstapel. Gehört es zu Tschaikowskis Blättern?'],
    hinweise:['P|Der Vorhang ist offen, jetzt wird mit dem Bühnenbild geprobt.','P|Erst klingt die Musik so, dann ganz anders. Wie genau?','P|Erst klingt es laut und kräftig, dann leicht und hoch. Sag das dem Dirigenten.']},
   /* Akt 4: zur Probebühne und zur Uraufführung */
   {id:'buehnentreppe',akt:4,art:'ausgang',x:140,y:72,cap:'Hinauf auf die Probebühne',darstellung:'platz',fuehrt:'Probebühne',flaeche:[[132,68,150,80]],zeige:{wenn:['akt3_ende']},ziel:['probebuehne','saal']},
   {id:'zur_loge',akt:4,art:'ausgang',x:132,y:50,cap:'Hinauf in die Loge',darstellung:'platz',fuehrt:'Loge',flaeche:[[122,40,146,66]],zeige:{wenn:['loge_frei']},ziel:['loge','tuer']},
   {id:'kronleuchter',art:'ansehen',x:80,y:12,cap:'Kronleuchter',flaeche:[[66,6,94,28]],
    reaktionen:[{id:'koenig',wenn:['koenig_eingeladen'],lines:['E|Oben an der Kette des Kronleuchters sitzt der Mäusekönig und winkt dir stolz zu.','K|Der Platz ist wirklich der beste! Danke für die Einladung.']},{id:'licht',lines:['E|Über dem Saal hängt ein riesiger Kronleuchter mit vielen Kerzen.','P|Wer den wohl anzündet? Bestimmt jemand mit einer sehr langen Leiter.']}],
    sonst:[['E|Die Kristalle funkeln.'],['E|Ganz still ist es im leeren Saal.']]},
   nuss(30,45,{art:'wissen',id:'raenge'},['E|Auf einem Rang sitzt ein winziger Nussknacker. Er flüstert: Die Plätze liegen in Rängen übereinander, damit alle auf die Bühne sehen.','P|Und ich sehe alles von ganz unten! Jetzt weiter.'])]},

 loge:{musik:'orchester',titel:'Loge',bild:'img/szenen/loge.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, in der Loge.','Lass uns im Zuschauerraum hinauf in die Loge gehen.'),massstab:1.2,
  weg:[[14,93],[80,93],[146,93]], // geschätzt: der Boden liegt hinter der Brüstung
  eingaenge:{tuer:[70,93]},
  eintritt:[{wenn:['loge_frei'],nicht:['finale'],ort:'tsch_loge'}], // Akt 4: die Uraufführung beginnt
  orte:[
   {id:'tuer',art:'ausgang',x:12,y:92,cap:'Zurück in den Zuschauerraum',darstellung:'platz',fuehrt:'Zuschauerraum',flaeche:[[0,84,28,100]],ziel:['zuschauerraum','zur_loge']},
   {id:'tsch_loge',art:'gespraech',x:146,y:95,cap:'Tschaikowski',flaeche:[[130,82,160,100]],
    start:[{wenn:['akt4_ende'],knoten:'danach'},{wenn:['finale'],knoten:'zettel'},{knoten:'platz'}],
    knoten:{
     platz:{lines:['E|Die Uraufführung! Der Saal ist voll, die Lichter gehen aus. Du sitzt neben Tschaikowski in der Loge, Pip auf der Brüstung.','K|Pst! Ich sitze oben an der Kette des Kronleuchters. Von hier sieht man am besten!'],optionen:[
       {text:'Und was spielen sie?',weiter:'programm'}]},
     programm:{lines:['T|Hier ist der Programmzettel mit den acht Stücken, in der Reihenfolge des Balletts. Such dir aus, was du hören möchtest.','T|Auf der Bühne siehst du zu jedem Stück ein Zeichen. Tipp es an, dann spielt das Orchester.'],optionen:[
       {text:'Vorhang auf!',setzt:['finale'],ende:true}]},
     zettel:{lines:['T|Such dir ein Stück aus dem Programm aus. Alle acht Stücke gehören zu unserem Ballett.'],optionen:[
       {text:'Ich möchte noch etwas hören.',ende:true},
       {text:'Ist die Aufführung zu Ende?',weiter:'applaus'}]},
     applaus:{lines:['E|Der Vorhang fällt, und im Saal brandet Applaus auf. Tschaikowski steht auf und verbeugt sich.','T|Danke dir! Ohne dich gäbe es heute keine Musik. Acht Blätter, alle Tänze und eine heile Celesta!'],optionen:[
       {text:'Wie war es damals wirklich?',weiter:'echt'}]},
     echt:{lines:['T|Die wirkliche Uraufführung war im Dezember im Mariinski-Theater in Sankt Petersburg.','T|Heute führt man es vielerorts zur Weihnachtszeit auf.'],wissen:'urauffuehrung',
       verweis:['T|Die wirkliche Uraufführung steht in deinem Notizbuch.'],optionen:[
       {text:'Ein schönes Ende!',weiter:'schluss'}]},
     schluss:{lines:['T|Jetzt ist das Abenteuer zu Ende, und du hast es möglich gemacht. Danke, dass du dabei warst!','P|Und das Notizbuch kann dir zeigen, was wir alles gefunden haben.'],wissen:'akt4',
       verweis:['T|Was wir in diesem Akt entdeckt haben, steht in deinem Notizbuch.'],optionen:[
       {text:'Das war ein tolles Abenteuer!',setzt:['akt4_ende','spiel_ende'],akt_ende:4,ende:true}]},
     danach:{lines:['T|Schau dich ruhig noch einmal um. Du kannst alle Orte wieder besuchen und alle Stücke noch einmal hören.','T|Vielleicht findest du noch einen Nussknacker, den du bisher übersehen hast.'],optionen:[
       {text:'Das mache ich!',ende:true}]}}},
   /* Das Programm: acht Stücke in der Reihenfolge des Balletts (prog1 bis prog8), vorerst als Zeichen auf der Bühne; die Darstellung baut daraus später den Programmzettel */
   {id:'prog1',art:'hoeren',melodie:'ouverture',fassung:'orchester',flagge:'prog_gehoert:ouverture',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:104,y:44,cap:'1. Ouvertüre',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:ouverture']},lines:['E|Die Ouvertüre: Der Vorhang bleibt noch zu, und die Geigen wirbeln wie Schnee.']},
   {id:'prog2',art:'hoeren',melodie:'marsch',fassung:'orchester',flagge:'prog_gehoert:marsch',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:129,y:44,cap:'2. Marsch',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:marsch']},lines:['E|Der Marsch: Die Kinder marschieren auf der Weihnachtsfeier.']},
   {id:'prog3',art:'hoeren',melodie:'arabisch',fassung:'orchester',flagge:'prog_gehoert:arabisch',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:154,y:44,cap:'3. Arabischer Tanz',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:arabisch']},lines:['E|Der Arabische Tanz: langsam und geheimnisvoll, wie ein Schlaflied.']},
   {id:'prog4',art:'hoeren',melodie:'chinesisch',fassung:'orchester',flagge:'prog_gehoert:chinesisch',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:116,y:60,cap:'4. Chinesischer Tanz',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:chinesisch']},lines:['E|Der Chinesische Tanz: hoch und hüpfend.']},
   {id:'prog5',art:'hoeren',melodie:'trepak',fassung:'orchester',flagge:'prog_gehoert:trepak',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:141,y:60,cap:'5. Trepak',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:trepak']},lines:['E|Der Trepak: schnell, laut und stampfend, und am Schluss immer schneller.']},
   {id:'prog6',art:'hoeren',melodie:'rohrfloeten',fassung:'orchester',flagge:'prog_gehoert:rohrfloeten',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:104,y:76,cap:'6. Tanz der Rohrflöten',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:rohrfloeten']},lines:['E|Der Tanz der Rohrflöten: drei Flöten hüpfen wie kleine Vögel.']},
   {id:'prog7',art:'hoeren',melodie:'walzer',fassung:'orchester',flagge:'prog_gehoert:walzer',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:129,y:76,cap:'7. Blumenwalzer',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:walzer']},lines:['E|Der Blumenwalzer: eins, zwei, drei, weit und schwingend.']},
   {id:'prog8',art:'hoeren',melodie:'zuckerfee',fassung:'orchester',flagge:'prog_gehoert:zuckerfee',probe:{wenn:['finale'],pause:['E|Der Vorhang ist noch zu. Die Aufführung beginnt gleich.']},x:154,y:76,cap:'8. Tanz der Zuckerfee',e:'🎶',zeige:{wenn:['akt3_ende','buehnenbild_steht','finale','kennt:zuckerfee']},lines:['E|Der Tanz der Zuckerfee: Die Celesta glitzert wie Zucker.']},
   {id:'kronleuchter_loge',art:'ansehen',x:73,y:12,cap:'Kronleuchter',flaeche:[[60,2,88,26]],
    reaktionen:[{id:'koenig',wenn:['koenig_eingeladen'],lines:['E|Oben an der Kette des Kronleuchters sitzt der Mäusekönig und winkt dir stolz zu.','K|Der Platz ist wirklich der beste! Danke für die Einladung.']},{id:'licht',lines:['E|Über dem Saal hängt ein riesiger Kronleuchter mit vielen Kerzen.','P|Wer den wohl anzündet? Bestimmt jemand mit einer sehr langen Leiter.']}],
    sonst:[['E|Die Kristalle funkeln.']]}]},

 orchestergraben:{musik:'orchester',titel:'Orchestergraben',bild:'img/szenen/orchestergraben.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Theater weiter, im Orchestergraben.','Lass uns hinunter in den Orchestergraben gehen und uns dort noch einmal genau umsehen.'),massstab:1.3,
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
    probe:{nicht:['auftrag2'],pause:['E|Die Musiker stimmen gerade ihre Instrumente. Gleich wird weitergeprobt.']},
    lines:['E|Im Orchestergraben proben die Streicher. Die Geigen spielen eine schnelle, leichte Musik. Sie klingt hell, fast wie Schneeflocken im Wind.','G|Halt, halt! Noch einmal die Ouvertüre, und leichter, bitte!']},
   /* Nach der Katastrophe: Die Kulissen stehen, die drei Flöten proben (Ortsfassung floeten), der Dirigent nennt den Tanz der Rohrflöten. */
   {id:'floeten',art:'hoeren',melodie:'rohrfloeten',fassung:'floeten',nennt:true,flagge:'hat_gehoert',x:40,y:58,cap:'Flöten',e:'🎶',flaeche:[[24,42,62,70]],zeige:{wenn:['buehnenbild_steht'],nicht:['akt3_ende']},
    probe:{nicht:['blatt4_benannt'],pause:['E|Die Flötenspieler machen gerade Pause und putzen ihre Flöten.']},
    lines:['E|Drei Flöten spielen eine helle, hüpfende Melodie, wie kleine Vögel.','G|Schön! Geh hinauf in den Zuschauerraum: Gleich geht der Vorhang auf, und wir proben den Tanz der Rohrflöten mit Bühnenbild.']},
   {id:'dirigent_auftakt',art:'gespraech',x:100,y:92,cap:'Dirigent',figur:'dirigent',zeige:{wenn:['kennt:ouverture'],nicht:['auftrag2']},gefuehrt:true,
    start:[{knoten:'abbruch'}],
    knoten:{
     abbruch:{lines:['G|Danke, kurze Pause! Die Ouvertüre klappt schon gut.','G|Ach, du bist das Kind aus der Tanzgruppe, das Tschaikowskis Notenblätter sucht?'],optionen:[
       {text:'Ja! Zwei habe ich schon gefunden.',weiter:'auftrag'}]},
     auftrag:{lines:['G|Wunderbar! Ohne die übrigen Blätter kann ich die nächsten Stücke nämlich nicht proben.','G|Bring Tschaikowski noch zwei, bevor wir mit dem Bühnenbild proben. Ballettmeister Iwanow wartet schon darauf.'],optionen:[
       {text:'Das mache ich!',weiter:'woerter'}]},
     woerter:{lines:['G|Eins noch: Wer Musik macht, muss sagen können, wie sie klingt. Ist sie schnell oder langsam? Laut oder leise? Hoch oder tief?','G|Mit diesen drei Wortpaaren kannst du jede Musik beschreiben.'],wissen:'beschreiben',
       verweis:['G|Die drei Wortpaare kennst du ja schon. Sie stehen in deinem Notizbuch.'],optionen:[
       {text:'Verstanden!',weiter:'frage'}]},
     frage:{lines:['G|Dann sag du mir: Wie war die Ouvertüre eben?'],optionen:[
       {text:'Schnell und leise',weiter:'richtig'},
       {text:'Langsam und laut',weiter:'anders'},
       {text:'Langsam und leise',weiter:'anders'}]},
     anders:{lines:['G|Fast! Die Geigen sind gelaufen, nicht geschritten, also schnell. Und laut wurde es nie.','G|Schnell und eher leise. Dazu klang sie hoch und hell.'],optionen:[
       {text:'Und warum hell?',weiter:'hell'}]},
     richtig:{lines:['G|Genau! Schnell und eher leise. Dazu klang sie hoch und hell.'],optionen:[
       {text:'Und warum hell?',weiter:'hell'}]},
     hell:{lines:['G|In der Ouvertüre haben die tiefsten Streicher Pause, die Celli und die Kontrabässe.','G|Darum klingt sie so leicht. Und jetzt: Viel Glück bei der Suche!'],wissen:'ouverture',
       verweis:['G|Warum die Ouvertüre so hell klingt, steht in deinem Notizbuch. Viel Glück bei der Suche!'],optionen:[
       {text:'Ich helfe Ihnen!',setzt:['auftrag2'],ende:true}]}}},
   {id:'dirigent',art:'gespraech',x:100,y:92,cap:'Dirigent',figur:'dirigent',zeige:{wenn:['auftrag2']},
    start:[{wenn:['akt3_ende'],nicht:['auftrag4'],knoten:'stimmen'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['G|Na, wie geht die Suche? Ich brauche bald neue Noten für die Probe.'],optionen:[
       {text:'Wie beschreibt man Musik?',weiter:'woerter'},
       {text:'Wer ist Iwanow?',weiter:'iwanow'},
       {text:'Wie sitzt ein Orchester?',braucht:['auftrag4'],weiter:'sitzen'},
       {text:'Bis später!',ende:true}]},
     /* Akt 4, Auftakt: stimmen, der Auftrag und die vier Familien (Stunde 7) */
     stimmen:{lines:['G|Da bist du ja! Hör einmal: Gleich stimmen sich alle Musiker. Die Oboe spielt ein einziges a, und danach richtet sich das ganze Orchester.','G|Die Oboe gibt den Ton an, und alle stimmen ihre Instrumente danach, bis alles zusammenklingt.'],optionen:[
       {text:'Und was passiert jetzt?',weiter:'generalprobe'}]},
     generalprobe:{lines:['G|Morgen ist Generalprobe. Für zwei Tänze fehlen mir aber noch die Noten: für einen schnellen, stampfenden und für einen ganz zarten.','G|Tschaikowski hat sechs Blätter auf seinem Pult. Hilf ihm, die letzten beiden zu finden!'],optionen:[
       {text:'Wer sitzt hier eigentlich alles?',weiter:'familien'}]},
     familien:{lines:['G|Ein Orchester besteht aus vier Familien: den Streichern, den Holzbläsern, den Blechbläsern und dem Schlagwerk.','G|Streicher streicht oder zupft man, Holz- und Blechbläser bläst man, und das Schlagwerk schlägt man. Dazu kommen Instrumente wie die Harfe und die Celesta.'],wissen:'familien',
       verweis:['G|Die vier Familien stehen in deinem Notizbuch.'],optionen:[
       {text:'Ich helfe Ihnen!',setzt:['auftrag4'],ende:true}]},
     sitzen:{lines:['G|Jede Familie hat meistens ihren Platz. Vorn bei mir sitzen die Streicher, dahinter die Holzbläser, dahinter die Blechbläser, und ganz hinten das Schlagwerk.','G|Warum? Die leisen Instrumente sitzen vorn und die lauten hinten, damit sie die leisen nicht übertönen.'],wissen:'sitzordnung',
       verweis:['G|Wer wo sitzt, steht in deinem Notizbuch.'],optionen:[
       {text:'Danke!',weiter:'hallo'}]},
     woerter:{lines:['G|Schnell oder langsam, laut oder leise, hoch oder tief.','G|Mit diesen drei Wortpaaren kannst du jede Musik beschreiben.'],wissen:'beschreiben',
       verweis:['G|Die drei Wortpaare? Die stehen in deinem Notizbuch.'],optionen:[
       {text:'Danke!',weiter:'hallo'}]},
     iwanow:{lines:['G|Lew Iwanow ist unser Ballettmeister. Er denkt sich die Tänze aus und übt sie mit euch Kindern.','G|Heute probt er mit den Tänzern aus dem Reich der Süßigkeiten.'],optionen:[
       {text:'Danke!',weiter:'hallo'}]}}},
   /* Stück A von Blatt 3: das Dirigentenpult (schnell und langsam, laut und leise), zwei Durchgänge, kein Scheitern; das Orchester probt dabei */
   {id:'pult',art:'raetsel',x:80,y:56,cap:'Dirigentenpult',flaeche:[[70,50,92,80]],braucht:['auftrag2'],gibt:'blatt3_a',
    sperrgrund:'G|Das Pult brauche ich gleich selbst. Einen Moment noch!',
    nachFund:[{hat:['blatt3_b'],ohne:['blatt3_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt3_c'],ohne:['blatt3_b'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt3_b','blatt3_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{dirigieren:'ouverture',fassung:'orchester',regler:{tempo:['sehr langsam','langsam','mittel','schnell','sehr schnell'],laut:['sehr leise','leise','mittel','laut','sehr laut']},start:{tempo:2,laut:2},
     durchgaenge:[{auftrag:['G|Du darfst ans Pult! Stell dir Schnee vor, der leise und schnell durch die Luft wirbelt. Dirigiere so!'],ziel:{tempo:[3,4],laut:[0,1]},geschafft:['G|Genau so! Leise und schnell, wie Schneeflocken.']},
      {auftrag:['G|Und jetzt ein Riese, der durch den Schnee stapft: langsam und ganz laut!'],ziel:{tempo:[0,1],laut:[3,4]},geschafft:['G|Bravo! Langsam und laut, da wackeln die Fenster.']}],
     rueckmeldung:{tempo:{zu_langsam:['G|Das schleicht ja! Etwas schneller.'],zu_schnell:['G|Das war eher ein Schneesturm! Etwas langsamer.']},laut:{zu_leise:['G|Ich höre fast nichts. Etwas lauter!'],zu_laut:['G|Das ist ja ein Donnerwetter! Etwas leiser.']}}},
    nach:['G|Du bist ein geborener Dirigent! Hier, das lag in meiner Mappe. Es gehört bestimmt zu Tschaikowskis Blättern.'],
    hinweise:['P|Am Pult liegt ein Taktstock.','P|Der Dirigent sagt genau, wie die Musik klingen soll: schnell oder langsam, laut oder leise.','P|Erst leise und schnell, dann langsam und laut. Stell die Regler so ein, wie der Dirigent es sagt.']},
   /* Akt 4: das ganze Orchester probt, sobald die Noten da sind (Trepak nach Blatt 7, Zuckerfee nach Blatt 8); sonst stimmen die Musiker */
   {id:'orchester_trepak',akt:4,art:'hoeren',melodie:'trepak',fassung:'orchester',flagge:'hat_gehoert',x:40,y:58,cap:'Orchester',e:'🎻',flaeche:[[24,42,62,70]],zeige:{wenn:['akt3_ende','buehnenbild_steht'],nicht:['blatt8_benannt']},
    probe:{wenn:['blatt7_benannt'],pause:['E|Die Musiker stimmen ihre Instrumente. Für den Trepak fehlen dem Orchester noch die Noten.']},
    lines:['E|Das ganze Orchester spielt den Trepak, schnell, laut und stampfend.','G|Am Schluss wird der Tanz immer schneller, und am Ende fliegt alles davon!']},
   {id:'orchester_zuckerfee',akt:4,art:'hoeren',melodie:'zuckerfee',fassung:'orchester',flagge:'hat_gehoert',x:40,y:58,cap:'Orchester',e:'🎻',flaeche:[[24,42,62,70]],zeige:{wenn:['akt3_ende','buehnenbild_steht','blatt8_benannt','kennt:zuckerfee']},
    probe:{wenn:['blatt8_benannt'],pause:['E|Die Musiker stimmen ihre Instrumente.']},
    lines:['E|Das ganze Orchester spielt den Tanz der Zuckerfee, ganz zart und leise.','G|Hört ihr die Lücke für die Celesta? Die brauchen wir morgen unbedingt.']},
   /* Blatt 7, Stück B: die Koffer sind umgefallen (Familien sortieren), dann der Sitzplan; erst danach lässt der Dirigent einzelne Musiker spielen (Stück A) */
   {id:'koffer',akt:4,art:'raetsel',x:132,y:92,cap:'Umgefallene Koffer',flaeche:[[122,84,146,98]],zeige:{wenn:['auftrag4']},braucht:['gelernt:familien'],flagge:'familien_sortiert',
    sperrgrund:'P|Hier ist ein Stapel Instrumentenkoffer umgefallen. Frag erst den Dirigenten nach den Familien im Orchester!',
    raetsel:{zuordnen:'familien',frage:['G|Vor der Probe ist ein Stapel Instrumentenkoffer umgefallen, und die Schilder sind abgegangen. Sortiere die Instrumente in ihre Familien!','G|Frag dich bei jedem: Wie macht es seinen Ton?'],
     paare:[{id:'i_geige',text:'Die Geige',passt:'streicher'},{id:'i_klarinette',text:'Die Klarinette',passt:'holz'},{id:'i_trompete',text:'Die Trompete',passt:'blech'},{id:'i_pauke',text:'Die Pauke',passt:'schlag'}],
     antworten:[{id:'streicher',text:'Streicher: mit dem Bogen gestrichen oder gezupft'},{id:'holz',text:'Holzbläser: aus Holz, geblasen'},{id:'blech',text:'Blechbläser: aus Metall, geblasen'},{id:'schlag',text:'Schlagwerk: geschlagen'}],
     falsch:['G|Hm, überleg: Die Geige streicht man mit dem Bogen. In die Klarinette, ein Holzrohr, bläst man. Die Trompete ist aus Blech, und die Pauke schlägt man.']},
    nach:['G|Jeder Koffer steht bei seiner Familie. Jetzt weißt du, wer zu wem gehört!'],
    hinweise:['P|Die Koffer sind durcheinander gefallen.','P|Frag dich, wie jedes Instrument seinen Ton macht: streichen, blasen oder schlagen.','P|Die Geige gehört zu denen mit dem Bogen, die Klarinette zum Holz, die Trompete zum Blech und die Pauke zum Schlagwerk.']},
   {id:'sitzplan',akt:4,art:'raetsel',x:66,y:86,cap:'Sitzplan',flaeche:[[56,81,78,92]],zeige:{wenn:['auftrag4']},braucht:['familien_sortiert','gelernt:sitzordnung'],flagge:'sitzplan_gelegt',
    sperrgrund:'P|Das ist der Sitzplan des Orchesters. Sortiere erst die Koffer, und frag den Dirigenten, wie das Orchester sitzt!',
    raetsel:{zuordnen:'sitzplan',frage:['G|Das ist mein Sitzplan, aber die Schilder sind durcheinander. Setz jede Familie an ihren Platz!','G|Denk daran: Die Leisen sitzen vorn, die Lauten hinten.'],
     paare:[{id:'s_streicher',text:'Die Streicher',passt:'vorn'},{id:'s_holz',text:'Die Holzbläser',passt:'zweite'},{id:'s_blech',text:'Die Blechbläser',passt:'dritte'},{id:'s_schlag',text:'Das Schlagwerk',passt:'hinten'}],
     antworten:[{id:'vorn',text:'Ganz vorn, beim Dirigenten'},{id:'zweite',text:'Dahinter, in der zweiten Reihe'},{id:'dritte',text:'Dahinter, in der dritten Reihe'},{id:'hinten',text:'Ganz hinten'}],
     falsch:['G|Hm, die Streicher sind leise und sitzen deshalb vorn bei mir. Dahinter kommen die Holzbläser, dann die Blechbläser, und ganz hinten das laute Schlagwerk.']},
    nach:['G|Alles am richtigen Platz! Jetzt darfst du hören, wer was spielt.'],
    hinweise:['P|Der Sitzplan hat vier Reihen.','P|Die leisen Instrumente sitzen vorn, die lauten hinten.','P|Vorn die Streicher, dahinter die Holzbläser, dahinter die Blechbläser, ganz hinten das Schlagwerk.']},
   {id:'solisten',akt:4,art:'raetsel',x:130,y:70,cap:'Wer spielt da?',flaeche:[[120,62,142,80]],zeige:{wenn:['auftrag4']},braucht:['sitzplan_gelegt'],gibt:'blatt7_a',flagge:'klaenge_erkannt',
    sperrgrund:'P|Der Dirigent lässt erst einzelne Musiker spielen, wenn das Orchester auf seinen Plätzen sitzt. Leg erst den Sitzplan!',
    nachFund:[{hat:['blatt7_b'],lines:['P|Jetzt hast du beide Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{zuordnen:'solisten',frage:['G|Jetzt lasse ich einzelne Musiker eine kurze Stelle spielen. Wer spielt da? Du kannst jeden Klang so oft hören, wie du willst.'],
     paare:[{id:'w_eins',text:'Der erste Klang',vorspiel:{instrument:'floete',melodie:'rohrfloeten'},passt:'floete'},{id:'w_zwei',text:'Der zweite Klang',vorspiel:{instrument:'kontrabass',melodie:'trepak'},passt:'kontrabass'},
      {id:'w_drei',text:'Der dritte Klang',vorspiel:{instrument:'harfe',melodie:'walzer'},passt:'harfe'},{id:'w_vier',text:'Der vierte Klang',vorspiel:{instrument:'glockenspiel',melodie:'marsch'},passt:'glockenspiel'}],
     antworten:[{id:'floete',text:'Die Flöte: hell und luftig'},{id:'kontrabass',text:'Der Kontrabass: tief und brummig'},{id:'harfe',text:'Die Harfe: weich, mit langem Nachklang'},{id:'glockenspiel',text:'Das Glockenspiel: hell und klingend'}],
     falsch:['G|Hör genau hin: Die Flöte klingt hell und luftig, der Kontrabass tief und brummig, die Harfe weich und das Glockenspiel hell wie kleine Glocken.']},
    nach:['G|Alle vier erkannt! Der Pauker hat zugehört. Unter seinem Etui für die Schlägel hat er ein Notenstück gefunden.'],
    hinweise:['P|Der Dirigent will wissen, wer da spielt.','P|Tipp jeden Klang an. Ist er tief oder hoch, weich oder hell?','P|Der Kontrabass klingt tief, die Flöte hell und luftig, die Harfe weich und das Glockenspiel wie kleine Glocken.']},
   {id:'buehnenkante',art:'ansehen',x:80,y:13,cap:'Rand der Bühne',flaeche:[[30,8,130,20]],
    reaktionen:[{id:'graben',wissen:'orchestergraben',lines:['E|Über dir ist der Rand der Bühne mit seinen Lampen. Das Orchester sitzt tiefer, im Orchestergraben.','P|So sehen die Gäste die Tänzer und hören trotzdem jeden Ton.']}],
    sonst:[['E|Die Lampen am Bühnenrand leuchten warm.'],['P|Da oben tanzen sie. Hier unten spielt die Musik.']]},
   {id:'pauken',art:'ansehen',x:130,y:40,cap:'Pauken',flaeche:[[114,32,150,48]],
    reaktionen:[{id:'bumm',lines:['E|Hinten stehen große Kesselpauken. Man stimmt sie, dann klingen sie wie tiefer Donner.','P|Bumm! Ich habe nur ganz leise geklopft.']}],
    sonst:[['E|Die Felle der Pauken glänzen.'],['E|Neben den Pauken lehnen Kontrabässe.']]},
   /* B1: Der Kontrabass des Bühnenbauers steht nach dem Geschenk hier bei den anderen Bässen und ist spielbar (WELT.spielen) */
   {id:'kontrabass',art:'ansehen',x:155,y:66,cap:'Kontrabass',flaeche:[[151,49,160,74]],zeige:{wenn:['instrument:kontrabass']},spielbar:'kontrabass',
    reaktionen:[{id:'da',lines:['E|Rechts bei den anderen Bässen lehnt jetzt der Kontrabass des Bühnenbauers.','P|Tipp ihn an, dann kannst du auf ihm spielen.']}],
    sonst:[['E|Der Kontrabass ist größer als du.'],['E|Seine dicken Saiten brummen leise.']],
    spielsaetze:{walzer:['P|Ein Walzer, ganz tief gebrummt!'],marsch:['P|Ein Marsch für Riesen!'],zuckerfee:['P|Die Zuckerfee, aber ganz tief. Lustig!'],
     ouverture:['P|Die Ouvertüre klingt jetzt wie ein Bär.'],rohrfloeten:['P|Rohrflöten auf dem Kontrabass? Das brummt!'],
     trepak:['P|Der Trepak auf dem Kontrabass? Da stolpert der Bär!'],chinesisch:['P|Der Chinesische Tanz, ganz tief. Wie ein hüpfender Bär!'],arabisch:['P|Der Arabische Tanz klingt auf dem Kontrabass wie ein Brummen im Schlaf.']}},
   nuss(150,30,{art:'instrument',id:'kleinetrommel'},['E|Neben den Pauken steht ein winziger Nussknacker mit einer kleinen Trommel. Er schenkt sie dir.','P|Sie steckt jetzt in deiner Tasche. Und jetzt weiter mit den Notenblättern!'])]},

 suesswaren_aussen:{titel:'Vor dem Süßwarengeschäft',bild:'img/szenen/aussen-suesswaren.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Süßwarenladen weiter, draußen vor der Tür.','Lass uns vor den Süßwarenladen gehen und uns dort noch einmal genau umsehen.'),massstab:1.15,snow:18,
  weg:[[13,93],[80,93],[147,93]],
  eingaenge:{strasse:[136,93],tuer:[110,93]}, // neben Tür und Straße, nicht davor
  orte:[
   {id:'schaufenster',art:'ansehen',x:44,y:58,cap:'Schaufenster',flaeche:[[18,33,70,74]],
    reaktionen:[{id:'torte',lines:['E|Im Schaufenster stehen Lebkuchen, Zuckerstangen und eine Torte aus Marzipanfrüchten.','P|Mir läuft das Wasser im Mund zusammen!']}],
    sonst:[['E|Ein Lebkuchenmann lächelt dich durch die Scheibe an.'],['P|Wenn ich groß bin, wohne ich in einem Schaufenster.']]},
   {id:'tuer',art:'ausgang',x:96,y:48,cap:'Tür zum Süßwarenladen',darstellung:'tuer',ziel:['suesswaren','tuer'],braucht:['auftrag2'],fuehrt:'Süßwarenladen',flaeche:[[90,32,102,82]],
    sperrgrund:'E|Hier geht es in den Süßwarenladen. An der Tür hängt ein Schild: Heute erst ab der Probe im Theater geöffnet.',
    hinweise:['P|Der Laden hat heute noch zu.','P|Auf dem Schild steht, wann er aufmacht.','P|Erst wenn im Theater geprobt wird, geht der Laden auf. Bring zuerst Tschaikowski seine Blätter!']},
   nuss(114,28,{art:'wissen',id:'marzipan'},['E|Oben auf dem Ladenschild sitzt ein winziger Nussknacker. Er flüstert: Marzipan macht man aus Mandeln und Zucker.','P|Lecker! Und jetzt weiter.']),
   {id:'strasse',art:'ausgang',x:152,y:76,cap:'Zurück in die Stadt',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[122,66,160,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Die Stadt ist groß.','P|Mit dem Stadtplan kommen wir überall hin.','P|Tipp rechts auf die Straße, dann öffnet sich der Stadtplan.']}]},

 suesswaren:{titel:'Süßwarenladen',bild:'img/szenen/suesswaren.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Süßwarenladen weiter.','Lass uns in den Süßwarenladen gehen und uns dort noch einmal genau umsehen.'),massstab:1.2,
  weg:[[12,93],[80,93],[144,93]],
  eingaenge:{tuer:[138,93]},
  orte:[
   {id:'tuer',art:'ausgang',x:155,y:56,cap:'Hinaus auf die Straße',darstellung:'tuer',fuehrt:'Straße',flaeche:[[150,22,160,88]],ziel:['suesswaren_aussen','tuer']},
   /* Die Händlerin schenkt das Glockenspiel, sobald die Klangstäbe geordnet sind (Melodieinstrumente kommen von Menschen); sie gibt die Requisiten für den Botengang. */
   {id:'haendlerin',art:'gespraech',x:62,y:92,cap:'Händlerin',figur:'haendlerin',
    start:[{wenn:['staebe_geordnet'],nicht:['instrument:glockenspiel'],knoten:'glocken'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['H|Willkommen! Heute ist viel los, das ganze Theater will Süßes für die Weihnachtsfeier.','H|Du bist doch eine Freundin von meiner Warja aus der Tanzgruppe?'],optionen:[
       {text:'Was verkaufen Sie?',weiter:'laden'},
       {text:'Brauchen Sie Hilfe?',braucht:['auftrag2'],nicht:['abgelegt:buehnenbau_aussen.tor'],weiter:'hilfe'},
       {text:'Was hat Süßes mit dem Ballett zu tun?',braucht:['blatt3_benannt'],weiter:'taenze'},
       {text:'Auf Wiedersehen!',ende:true}]},
     taenze:{lines:['H|Im Reich der Süßigkeiten tanzen Schokolade, Kaffee und Tee, jeder einen Tanz aus einem fernen Land.','H|Und beim Tanz der Rohrflöten tanzt in vielen Aufführungen Marzipan. In meiner Marzipanschachtel habe ich etwas gesehen …'],wissen:'suessigkeiten',
       verweis:['H|Welche Süßigkeit wozu tanzt, steht in deinem Notizbuch.'],optionen:[
       {text:'Ich schaue nach!',weiter:'hallo'}]},
     hilfe:{lines:['H|Oh ja! Diese Requisiten müssen in die Werkstatt des Bühnenbauers: Zuckerstangen aus Holz und Bonbons aus Papier.','H|Er macht das Tor nur auf, wenn jemand etwas bringt. Nimmst du sie mit?'],optionen:[
       {text:'Mach ich!',gibt:'requisiten',ende:true},
       {text:'Vielleicht später.',ende:true}]},
     glocken:{lines:['H|Danke, dass du meine Klangstäbe sortiert hast! Das Glockenspiel habe ich als Mädchen auf dem Jahrmarkt gewonnen.','H|Es klingt hell und glitzernd, wie Zucker im Lampenlicht. Nimm es, es soll wieder spielen!'],optionen:[
       {text:'Danke schön!',setzt:['instrument:glockenspiel'],gibt:'glockenspiel',weiter:'glocken2'}]},
     glocken2:{zeigt:'tasche',lines:['P|Ein Glockenspiel! Es steckt in deiner Tasche. Nimm es in die Hand, dann kannst du deine Melodien spielen.'],optionen:[
       {text:'Toll!',weiter:'hallo'}]},
     laden:{lines:['H|Lebkuchen, Zuckerstangen, Marzipan und Zuckerpflaumen.','H|Und für das Theater mache ich Requisiten, Süßigkeiten aus Holz und Papier für die Bühne.'],optionen:[
       {text:'Danke!',weiter:'hallo'}]}}},
   /* Stück B von Blatt 3: Klangstäbe des Glockenspiels von tief nach hoch (hoch und tief; lange Stäbe klingen tiefer) */
   {id:'ladentisch',art:'raetsel',x:82,y:61,cap:'Klangstäbe',flaeche:[[70,56,92,66]],braucht:['gelernt:beschreiben'],gibt:'blatt3_b',flagge:'staebe_geordnet',
    sperrgrund:'H|Ach, mein kleines Glockenspiel ist in Stücke gefallen. Ich weiß gar nicht mehr, welcher Stab wohin gehört.',
    nachFund:[{hat:['blatt3_a'],ohne:['blatt3_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt3_c'],ohne:['blatt3_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt3_a','blatt3_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{reihenfolge:'klangstaebe',instrument:'glockenspiel',frage:['H|Mein Glockenspiel ist auseinandergefallen! Kannst du die Stäbe von tief nach hoch legen? Tipp sie an, dann klingen sie.'],
     karten:[{id:'stab_c6',ton:'c6',klang:'audio/spiel/glockenspiel/c6.mp3',laenge:12,text:'ein sehr langer Stab'},{id:'stab_e6',ton:'e6',klang:'audio/spiel/glockenspiel/e6.mp3',laenge:10.7,text:'ein langer Stab'},
      {id:'stab_g6',ton:'g6',klang:'audio/spiel/glockenspiel/g6.mp3',laenge:9.8,text:'ein kurzer Stab'},{id:'stab_c7',ton:'c7',klang:'audio/spiel/glockenspiel/c7.mp3',laenge:8.5,text:'ein sehr kurzer Stab'}],
     falsch:['H|Hör noch einmal hin: Der längste Stab klingt am tiefsten, der kürzeste am höchsten.']},
    nach:['H|Von tief nach hoch, wunderbar! Und schau: Dieses Notenpapier hatte ich zu einer Bonbontüte gefaltet. Gehört es dir?'],
    hinweise:['P|Auf dem Ladentisch liegen kleine Metallstäbe.','P|Tipp die Stäbe an. Welcher klingt tief, welcher hoch?','P|Der längste Stab klingt am tiefsten. Leg sie vom längsten bis zum kürzesten.']},
   /* Stück C von Blatt 4: in der Marzipanschachtel (welche Süßigkeit tanzt beim Tanz der Rohrflöten?) */
   {id:'schachtel',art:'raetsel',x:120,y:55,cap:'Marzipanschachtel',flaeche:[[114,51,138,64]],zeige:{wenn:['blatt3_benannt']},braucht:['gelernt:suessigkeiten'],gibt:'blatt4_c',
    sperrgrund:'H|Das sind meine Geschenkschachteln. Frag mich ruhig, was Süßes mit dem Ballett zu tun hat!',
    nachFund:[{hat:['blatt4_a'],ohne:['blatt4_b'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt4_b'],ohne:['blatt4_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt4_a','blatt4_b'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Welche Süßigkeit tanzt in vielen Aufführungen beim Tanz der Rohrflöten?',a:['Marzipan','Schokolade','Tee'],
     why:'H|Denk an das, was ich dir erzählt habe. Schokolade, Kaffee und Tee tanzen andere Tänze.'},
    nach:['H|Marzipan, genau! Und schau: In der Marzipanschachtel liegt tatsächlich ein Notenstück.'],
    hinweise:['P|Auf dem Ladentisch stehen Geschenkschachteln.','P|Die Händlerin weiß, welche Süßigkeit zu welchem Tanz gehört.','P|Frag die Händlerin, was Süßes mit dem Ballett zu tun hat. Dann öffne die Schachtel mit dem Marzipan.']},
   {id:'regal',art:'ansehen',x:110,y:36,cap:'Regal mit Dosen',flaeche:[[98,22,124,50]],
    reaktionen:[{id:'dosen',lines:['E|Bunte Dosen voller Bonbons stehen im Regal, eine schöner als die andere.']}],
    sonst:[['E|Auf einer Dose ist eine tanzende Fee gemalt.'],['P|Wenn ich nur an das oberste Brett käme!']]},
   nuss(30,40,{art:'tipp',id:'tipp_beschreiben'},['E|Zwischen zwei Gläsern steht ein winziger Nussknacker. Sein Tipp: Sag in Gedanken, wie die Musik klingt, schnell oder langsam, laut oder leise.','P|Gut zu wissen! Und jetzt weiter.'])]},

 buehnenbau_aussen:{titel:'Vor der Werkstatt des Bühnenbauers',bild:'img/szenen/aussen-buehnenbau.jpg',fertig:false,weiter:weiter('Ich glaube, es geht bei der Werkstatt des Bühnenbauers weiter, draußen vor dem Tor.','Lass uns vor die Werkstatt gehen und uns dort noch einmal genau umsehen.'),massstab:1.05,snow:18,
  weg:[[10,93],[80,93],[150,93]],
  eingaenge:{strasse:[46,93],tor:[100,93]}, // neben Tor und Straße, nicht davor
  orte:[
   {id:'kulissen',art:'ansehen',x:36,y:62,cap:'Bemalte Wände',flaeche:[[25,48,54,70]],
    reaktionen:[{id:'wald',lines:['E|An der Wand lehnen bemalte Holzwände: ein dunkler Wald und ein Turm mit roten Dächern.','P|Die sind ja riesig! Und so echt gemalt.']}],
    sonst:[['E|Schnee liegt auf dem gemalten Wald. Echter Schnee auf falschen Bäumen.'],['P|Hinter dem Turm würde ich mich gern verstecken.']]},
   /* Botengang (Stück C von Blatt 3): das Tor geht nur mit den Requisiten der Händlerin auf; sie bleiben in der Werkstatt (nimmt) */
   {id:'tor',art:'ausgang',x:73,y:60,cap:'Tor der Werkstatt',darstellung:'tuer',ziel:['buehnenbau','tor'],braucht:['auftrag2'],mit:'requisiten',nimmt:true,fuehrt:'Werkstatt',flaeche:[[55,42,92,78]],
    sperrgrund:'E|Das Tor zur Werkstatt ist zu. Ein Zettel hängt daran: Heute nur für Lieferungen aus dem Theater!',
    hinweise:['P|Das Tor ist zu.','P|Auf dem Zettel steht, für wen es aufgeht.','P|Bring dem Bühnenbauer etwas für das Theater. Im Süßwarenladen wartet bestimmt etwas auf ihn.']},
   nuss(124,42,{art:'wissen',id:'kulissen'},['E|Auf der Laterne sitzt ein winziger Nussknacker. Er flüstert: Im Theater hängen viele Kulissen an Seilen über der Bühne.','P|Hoffentlich halten die Seile gut! Und jetzt weiter.']),
   {id:'strasse',art:'ausgang',x:8,y:78,cap:'Zurück in die Stadt',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[0,74,22,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Die Stadt ist groß.','P|Mit dem Stadtplan kommen wir überall hin.','P|Tipp links auf die Straße, dann öffnet sich der Stadtplan.']}]},

 buehnenbau:{titel:'Werkstatt des Bühnenbauers',bild:'img/szenen/buehnenbau.jpg',fertig:false,weiter:weiter('Ich glaube, es geht in der Werkstatt des Bühnenbauers weiter.','Lass uns in die Werkstatt des Bühnenbauers gehen und uns dort noch einmal genau umsehen.'),massstab:1.0,
  weg:[[14,94],[80,94],[138,94]],
  eingaenge:{tor:[130,94]},
  orte:[
   {id:'tor',art:'ausgang',x:150,y:52,cap:'Hinaus vor die Werkstatt',darstellung:'tuer',fuehrt:'Hof',flaeche:[[142,14,160,90]],ziel:['buehnenbau_aussen','tor']},
   {id:'buehnenbauer',art:'gespraech',x:100,y:93,cap:'Bühnenbauer',figur:'buehnenbauer',figurVorspiel:{kontrabass:'buehnenbauer-bass'},
    /* Die Katastrophe nach Blatt 3: ein Seil ist gerissen, die Kulissen der zweiten Hälfte liegen durcheinander. Danach schenkt er den Kontrabass. */
    start:[{wenn:['blatt3_benannt'],nicht:['gelernt:handlung2'],knoten:'unglueck'},{wenn:['buehnenbild_steht'],nicht:['instrument:kontrabass'],knoten:'bass'},{knoten:'hallo'}],
    knoten:{
     unglueck:{lines:['Z|Oh nein, oh nein! Ein Seil ist gerissen, und alle Kulissen für den zweiten Akt sind umgefallen.','Z|Jetzt weiß ich nicht mehr, was wohin gehört. Und heute Abend ist Probe mit Bühnenbild!'],optionen:[
       {text:'Ich helfe Ihnen! Wie geht die Geschichte weiter?',weiter:'handlung2a'}]},
     handlung2a:{lines:['Z|Danke! Nach dem Schneewald kommen Clara und der Prinz ins Reich der Süßigkeiten.','Z|Die Fee dieses Reichs empfängt sie in ihrem Schloss, und zu ihren Ehren gibt es ein großes Fest.'],optionen:[
       {text:'Und dann?',weiter:'handlung2b'}]},
     handlung2b:{lines:['Z|Süßigkeiten aus aller Welt tanzen, und zum Schluss tanzen die Blumen einen großen Walzer.','Z|Am Ende ist Clara wieder zu Hause. Wie genau, das zeigt jede Aufführung ein bisschen anders.'],wissen:'handlung2',
       verweis:['Z|Die zweite Hälfte der Geschichte steht in deinem Notizbuch.'],optionen:[
       {text:'Dann stelle ich die Kulissen auf!',ende:true}]},
     bass:{lines:['Z|Du hast mich gerettet! Nimm zum Dank meinen alten Kontrabass. Den habe ich früher selbst gespielt.','Z|Seit zwanzig Jahren stolpere ich jeden Morgen über ihn. Ich werde ihn vermissen. Ein bisschen. Nein, gar nicht!'],optionen:[
       {text:'Vielen Dank!',setzt:['instrument:kontrabass'],weiter:'bass2'}]},
     bass2:{lines:['P|Ein Kontrabass! Der passt nie im Leben in die Tasche.','Z|Ich lasse ihn in den Orchestergraben bringen. Dort kannst du auf ihm spielen.'],optionen:[
       {text:'Toll!',weiter:'hallo'}]},
     hallo:{lines:['Z|Herein, herein! Danke für die Requisiten. Pass auf die Farbe auf, die ist noch nass.','Z|Hier baue ich alles, was auf der Bühne steht: Wälder, Schlösser, Wolken.'],optionen:[
       {text:'Was bauen Sie gerade?',weiter:'bauen'},
       {text:'Was brummen Sie da?',braucht:['gelernt:beschreiben'],weiter:'brummen'},
       {text:'Auf Wiedersehen!',ende:true}]},
     /* Stück C von Blatt 3: beschreiben, was er auf dem Kontrabass zupft (tief und langsam) */
     brummen:{vorspiel:{instrument:'kontrabass',melodie:'walzer'},lines:['E|Der Bühnenbauer zupft auf einem alten Kontrabass und brummt dazu.','Z|Na, wie klingt meine Musik? Wer sie beschreiben kann, bekommt etwas von mir.'],optionen:[
       {text:'Hoch und schnell',weiter:'nochmal'},
       {text:'Tief und langsam',gibt:'blatt3_c',weiter:'richtig'},
       {text:'Hoch und langsam',weiter:'nochmal'}]},
     nochmal:{lines:['Z|Hoch? Hör noch einmal genau hin. Das brummt doch wie ein Bär im Winterschlaf!'],optionen:[
       {text:'Noch einmal, bitte!',weiter:'brummen'}]},
     richtig:{lines:['Z|Genau, tief und langsam! Hier, das klebte an einem Farbtopf. Sieht aus wie Noten.'],optionen:[
       {text:'Danke!',weiter:'hallo'}]},
     bauen:{lines:['Z|Den Winterwald und das Zuckerschloss für den zweiten Akt.','Z|Heute Abend wird mit dem Bühnenbild geprobt. Bis dahin muss alles fertig sein!'],optionen:[
       {text:'Viel Erfolg!',weiter:'hallo'}]}}},
   /* Die Kulissen im Modelltheater ordnen (nach der Katastrophe), Bildkarten k_wald, k_schloss, k_fest, k_blumen */
   {id:'modell_ordnen',art:'raetsel',x:12,y:56,cap:'Modelltheater',flaeche:[[0,46,22,68]],zeige:{wenn:['blatt3_benannt']},braucht:['gelernt:handlung2'],flagge:'kulissen_geordnet',
    sperrgrund:'Z|Ach, mein Modelltheater! Erst muss ich dir erzählen, wie die Geschichte weitergeht.',
    raetsel:{reihenfolge:'kulissen',frage:['Z|Hilf mir, die Kulissen im Modelltheater so aufzustellen, wie die Geschichte weitergeht!'],
     karten:[{id:'k_wald',bild:'img/karten/k_wald.webp',text:'Ein verschneiter Tannenwald bei Nacht, über den Bäumen der Mond.'},
      {id:'k_schloss',bild:'img/karten/k_schloss.webp',text:'Ein Schloss aus Zuckerwerk mit gestreiften Säulen, einer Treppe und einer goldenen Brücke.'},
      {id:'k_fest',bild:'img/karten/k_fest.webp',text:'Ein Festsaal mit gedrehten Säulen, Girlanden, Kerzenleuchtern und einem Thron.'},
      {id:'k_blumen',bild:'img/karten/k_blumen.webp',text:'Ein Garten mit Bögen voller Rosen, in der Mitte ein Brunnen.'}],
     falsch:['Z|Denk an die Geschichte: Erst geht es durch den Schneewald, dann zum Schloss.','Z|Im Schloss feiern sie ein Fest, und zum Schluss tanzen die Blumen.']},
    nach:['Z|Genau so! Wald, Schloss, Fest und Blumen. Jetzt fehlt nur noch die richtige Stimmung.'],
    hinweise:['P|Im Modelltheater stehen die Kulissen durcheinander.','P|Die Kulissen gehören in die Reihenfolge der Geschichte.','P|Erst der Schneewald, dann das Schloss, dann das Fest und zum Schluss der Blumengarten.']},
   {id:'modell',art:'ansehen',x:12,y:56,cap:'Modelltheater',flaeche:[[0,46,22,68]],zeige:{nicht:['blatt3_benannt']},
    reaktionen:[{id:'klein',lines:['E|Ein Theater im Kleinen, mit Vorhang und winzigen Kulissen.','Z|Daran probiere ich aus, wie alles auf der großen Bühne aussieht.']}],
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
    hinweise:['P|Die Kulissen liegen kreuz und quer.','P|Zu jeder Kulisse gehört eine Stimmung. Hör genau hin, wie die Musik klingt.','P|Im Wald wirbelt es leise, im Schloss klingt es zart, im Festsaal tänzerisch und leicht, im Blumengarten schwingt ein Walzer.']},
   {id:'kulissen',art:'ansehen',x:82,y:40,cap:'Kulissen',flaeche:[[46,24,118,62]],zeige:{nicht:['blatt3_benannt']},
    reaktionen:[{id:'wald',lines:['E|Zwei große Kulissen stehen fast fertig da: ein verschneiter Wald und ein Schloss.','P|Wie im Märchen!']}],
    sonst:[['E|Der gemalte Schnee glitzert im Licht der Lampen.'],['E|Am Schloss fehlt noch die Farbe.']]},
   nuss(34,35,{art:'wissen',id:'schneeflocken'},['E|Auf der Leiter sitzt ein winziger Nussknacker. Er flüstert: Beim Tanz der Schneeflocken rieselt oft Papierschnee auf die Bühne.','P|Papierschnee! Den mag ich lieber als echten. Und jetzt weiter.'])]},
 /* ======== Akt 3: Im Reich der Süßigkeiten (Entwurf docs/superpowers/specs/2026-12-16-akt3-ablauf.md, freigegeben am 16.12.2026) ========
    Sprecher: I Iwanow, R Kaffeehauswirt, L Teedame, M Matrose, F Hafenarbeiter, C Instrumentenbauer, O Kaffeehausmusiker, J Schiffsjunge, U Wirtssohn, Y Tochter der Teedame.
    Das Kaffeehaus „Zur Silbernen Kanne“ ist erfunden (Vorbild: das Café Dominique am Newski-Prospekt, Zusatzwissen). Die Stationen öffnen mit dem Auftrag Iwanows (auftrag3). */
 kaffeehaus_aussen:{titel:'Vor dem Kaffeehaus',bild:'img/szenen/aussen-kaffeehaus.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Kaffeehaus weiter, draußen vor der Tür.','Lass uns vor das Kaffeehaus gehen und uns dort noch einmal genau umsehen.'),massstab:0.9,snow:18,
  weg:[[12,95],[80,95],[148,95]],
  eingaenge:{strasse:[52,95],tuer:[104,95]},
  orte:[
   {id:'fenster',art:'ansehen',x:30,y:52,cap:'Bogenfenster',flaeche:[[20,24,48,74]],
    reaktionen:[{id:'tische',lines:['E|Hinter dem großen Fenster stehen Marmortischchen. Auf einem dampft eine Kanne Kaffee.','P|Das duftet bis hier heraus!']}],
    sonst:[['E|Am Fenster ist es warm und hell.'],['E|Drinnen liest jemand Zeitung.']]},
   {id:'tuer',art:'ausgang',x:78,y:46,cap:'Tür zum Kaffeehaus',darstellung:'tuer',ziel:['kaffeehaus','tuer'],fuehrt:'Kaffeehaus',flaeche:[[68,30,90,80]]},
   {id:'schild',art:'ansehen',x:106,y:24,cap:'Hängeschild',flaeche:[[100,18,114,32]],
    reaktionen:[{id:'kanne',lines:['E|Auf dem Schild sind eine Kaffeetasse und eine Teekanne gemalt. Das Kaffeehaus heißt „Zur Silbernen Kanne“.','P|Kaffee und Tee unter einem Dach!']}],
    sonst:[['E|Das Schild schaukelt leise im Wind.'],['E|Schnee liegt auf dem Schild.']]},
   nuss(130,30,{art:'wissen',id:'cafe_dominique'},['E|Auf dem Fenstersims sitzt ein winziger Nussknacker. Er flüstert: Im echten Café Dominique am Newski-Prospekt spielten berühmte Schachspieler.','P|Schach? Ich spiele lieber Verstecken. Jetzt weiter!']),
   {id:'strasse',art:'ausgang',x:8,y:92,cap:'Zurück in die Stadt',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[0,86,24,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Die Stadt ist groß.','P|Mit dem Stadtplan kommen wir überall hin.','P|Tipp links unten auf die Straße, dann öffnet sich der Stadtplan.']}]},

 kaffeehaus:{titel:'Kaffeehaus „Zur Silbernen Kanne“',bild:'img/szenen/kaffeehaus.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Kaffeehaus weiter.','Lass uns ins Kaffeehaus gehen und uns dort noch einmal genau umsehen.'),massstab:1.3,
  weg:[[12,93],[80,93],[148,93]],
  eingaenge:{tuer:[22,93],vorhang:[100,93]},
  orte:[
   {id:'tuer',art:'ausgang',x:6,y:50,cap:'Hinaus auf die Straße',darstellung:'tuer',fuehrt:'Straße',flaeche:[[0,15,14,95]],ziel:['kaffeehaus_aussen','tuer']},
   {id:'vorhang',art:'ausgang',x:112,y:36,cap:'Durchgang zur Teestube',darstellung:'tuer',fuehrt:'Teestube',flaeche:[[103,22,122,72]],ziel:['teestube','bogen']},
   {id:'wirt',art:'gespraech',x:78,y:92,cap:'Wirt',figur:'wirt',
    start:[{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['R|Willkommen in der Silbernen Kanne! Riechst du das? Ich röste gerade Kaffee.','R|Die Bohnen kommen von weit her, mit dem Schiff.'],optionen:[
       {text:'Woher kommt der Kaffee?',weiter:'kaffee'},
       {text:'Auf Wiedersehen!',ende:true}]},
     kaffee:{lines:['R|Ursprünglich aus Arabien und Afrika. Heute wächst er in vielen warmen Ländern.','R|In Arabien trinkt man ihn seit sehr langer Zeit, stark und süß.'],wissen:'kaffee_herkunft',
       verweis:['R|Woher der Kaffee kommt, habe ich dir schon erzählt. Steht bestimmt in deinem Notizbuch!'],optionen:[
       {text:'Danke!',weiter:'hallo'}]}}},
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
   nuss(88,30,{art:'instrument',id:'becken'},['E|Zwischen den Tassen im Regal steht ein winziger Nussknacker mit zwei kleinen Becken. Er schenkt sie dir.','P|Sie liegen jetzt in deiner Tasche. Und jetzt weiter mit den Notenblättern!'])]},

 teestube:{titel:'Teestube',bild:'img/szenen/teestube.jpg',fertig:false,weiter:weiter('Ich glaube, es geht in der Teestube weiter, hinter dem Kaffeehaus.','Lass uns in die Teestube gehen und uns dort noch einmal genau umsehen.'),massstab:1.15,
  weg:[[14,93],[80,93],[146,93]],
  eingaenge:{bogen:[28,93]},
  orte:[
   {id:'bogen',art:'ausgang',x:10,y:48,cap:'Zurück ins Kaffeehaus',darstellung:'tuer',fuehrt:'Kaffeehaus',flaeche:[[0,15,20,85]],ziel:['kaffeehaus','vorhang']},
   {id:'teedame',art:'gespraech',x:80,y:92,cap:'Teedame',figur:'teedame',
    start:[{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['L|Willkommen in meiner kleinen Teestube. Möchtest du eine Tasse Tee?','L|Der Samowar hält das Wasser den ganzen Tag heiß.'],optionen:[
       {text:'Woher kommt der Tee?',weiter:'tee'},
       {text:'Auf Wiedersehen!',ende:true}]},
     tee:{lines:['L|Mein Tee kommt aus China, auf einem langen Weg über Land, mit Kamelkarawanen.','L|Darum heißt er bei uns auch Karawanentee.'],wissen:'tee_herkunft',
       verweis:['L|Woher der Tee kommt, steht in deinem Notizbuch.'],optionen:[
       {text:'Danke!',weiter:'hallo'}]}}},
   {id:'spieluhr',art:'hoeren',melodie:'chinesisch',fassung:'floete',nennt:true,flagge:'hat_gehoert',x:122,y:58,cap:'Spieluhr',e:'🎶',flaeche:[[114,48,130,66]],lines:[
     'E|Auf dem Tischchen steht ein Flötenspieler aus Holz, den die Teedame aufgezogen hat. Er spielt eine hohe, hüpfende Melodie, nur mit seiner Flöte.',
     'L|Das ist der Chinesische Tanz. Im Ballett steht er für den Tee.']},
   /* Stück A von Blatt 5: die Teekarte auf dem Tresen. Statt des Taktmittippens (später mit Zielkreis, Entwurf Akt 3) vorerst eine Hörfrage mit der Flötenfassung. */
   {id:'teekarte',art:'raetsel',x:102,y:68,cap:'Teekarte',flaeche:[[92,62,110,78]],braucht:['kennt:chinesisch'],gibt:'blatt5_a',flagge:'tee_gehoert',
    sperrgrund:'P|Das ist die Teekarte der Teedame. Hast du schon die Spieluhr gehört? Dann frag sie doch nach dem Tanz.',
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
   nuss(40,8,{art:'wissen',id:'samowar'},['E|Auf einer Papierlaterne sitzt ein winziger Nussknacker. Er flüstert: Im Samowar wird Wasser für den Tee heiß gehalten, den ganzen Tag lang.','P|Heiß! Ich bleibe lieber auf Abstand. Jetzt weiter!'])]},

 hafen:{titel:'Hafen',bild:'img/szenen/aussen-hafen.jpg',fertig:false,weiter:weiter('Ich glaube, es geht am Hafen weiter.','Lass uns zum Hafen gehen und uns dort noch einmal genau umsehen.'),massstab:0.85,snow:18,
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
     kiste:{lines:['F|Die Kiste aus Paris? Die steht dort drüben. Ich gebe sie nur gegen einen Frachtbrief heraus, den Herr Tschaikowski selbst unterschrieben hat.','F|Hol ihn bei ihm im Arbeitszimmer im Theater und bring ihn mir.'],optionen:[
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
   nuss(100,40,{art:'wissen',id:'schiff'},['E|Auf der Laterne sitzt ein winziger Nussknacker. Er flüstert: Segelschiffe brauchten Wind, darum waren sie oft wochenlang unterwegs.','P|Wochenlang? Da würde ich seekrank. Jetzt weiter!'])]},

 instrumentenbauer_aussen:{titel:'Vor der Werkstatt des Instrumentenbauers',bild:'img/szenen/aussen-instrumentenbauer.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Instrumentenbauer weiter, draußen vor der Tür.','Lass uns vor die Werkstatt des Instrumentenbauers gehen und uns dort noch einmal genau umsehen.'),massstab:0.9,snow:18,
  weg:[[12,92],[80,92],[148,92]],
  eingaenge:{strasse:[50,92],tuer:[120,92]},
  orte:[
   {id:'schaufenster',art:'ansehen',x:44,y:56,cap:'Schaufenster',flaeche:[[18,34,70,72]],
    reaktionen:[{id:'instrumente',lines:['E|Im Schaufenster liegen Geigen, eine Harfe, ein Horn und eine Flöte.','P|So viele Instrumente!']}],
    sonst:[['E|Die Geigen glänzen im Lampenlicht.'],['E|Auf der Harfe liegt ein bisschen Staub.']]},
   {id:'tuer',art:'ausgang',x:103,y:58,cap:'Tür zur Werkstatt',darstellung:'tuer',ziel:['instrumentenbauer','tuer'],fuehrt:'Werkstatt',flaeche:[[94,40,112,82]]},
   nuss(86,40,{art:'wissen',id:'harfe_saiten'},['E|Neben der Glocke sitzt ein winziger Nussknacker. Er flüstert: Eine große Konzertharfe hat 47 Saiten.','P|So viele! Da verzupft man sich leicht. Jetzt weiter!']),
   {id:'strasse',art:'ausgang',x:8,y:90,cap:'Zurück in die Stadt',darstellung:'karte',ziel:'karte',braucht:['hat_karte'],fuehrt:'Stadt',flaeche:[[0,84,24,100]],sperrgrund:'E|Ohne Stadtplan verläufst du dich in der großen Stadt.',
    hinweise:['P|Die Stadt ist groß.','P|Mit dem Stadtplan kommen wir überall hin.','P|Tipp links unten auf die Straße, dann öffnet sich der Stadtplan.']}]},

 instrumentenbauer:{titel:'Werkstatt des Instrumentenbauers',bild:'img/szenen/instrumentenbauer.jpg',fertig:false,weiter:weiter('Ich glaube, es geht in der Werkstatt des Instrumentenbauers weiter.','Lass uns in die Werkstatt des Instrumentenbauers gehen und uns dort noch einmal genau umsehen.'),massstab:1.6,
  weg:[[16,94],[80,94],[144,94]],
  eingaenge:{tuer:[30,94]},
  orte:[
   {id:'tuer',art:'ausgang',x:8,y:52,cap:'Hinaus auf die Straße',darstellung:'tuer',fuehrt:'Straße',flaeche:[[0,10,17,95]],ziel:['instrumentenbauer_aussen','tuer']},
   {id:'instrumentenbauer',art:'gespraech',x:138,y:93,cap:'Instrumentenbauer',figur:'instrumentenbauer',
    start:[{wenn:['harfe_gestimmt'],nicht:['instrument:harfe'],knoten:'harfe_geschenk'},{wenn:['celesta_gezeigt'],knoten:'danach'},{wenn:['kiste_uebergeben','harfe_gestimmt'],nicht:['celesta_gezeigt'],knoten:'celesta'},{knoten:'hallo'}], // das Geschenk (instrument:harfe) lenkt im Suchlauf keinen Zug: sein Knoten führt darum auch zur Celesta und zum übrigen Gespräch
    knoten:{
     hallo:{lines:['C|Guten Tag! Vorsicht, die Harfe ist frisch gestimmt. Fast jedenfalls.','C|Hier baue und repariere ich Instrumente, von der Geige bis zum Klavier.'],optionen:[
       {text:'Was machen Sie gerade?',weiter:'arbeit'},
       {text:'Auf Wiedersehen!',ende:true}]},
     /* K31d, Stück C von Blatt 6: Harfe stimmen (Rätsel saiten), die kleine Harfe als Geschenk, die Kiste aus Paris und die Celesta; setzt celesta_gezeigt erst die letzte Antwort */
     harfe_geschenk:{lines:['C|Wunderbar, jetzt klingt die große Harfe wieder rein! Die lange Saite brummt tief, die kurze singt hell.','C|Für dich habe ich eine kleine Harfe. Nimm sie, sie soll bei dir weiterspielen!'],optionen:[
       {text:'Danke schön!',setzt:['instrument:harfe'],gibt:'harfe',weiter:'harfe2'}]},
     harfe2:{zeigt:'tasche',lines:['C|Sie steckt jetzt in deiner Tasche. Nimm sie in die Hand, dann kannst du deine Melodien spielen.'],optionen:[
       {text:'Ist die Kiste aus Paris schon da?',braucht:['kiste_uebergeben'],nicht:['celesta_gezeigt'],weiter:'celesta'},
       {text:'Toll!',weiter:'hallo'}]},
     celesta:{lines:['C|Da ist sie, die Kiste aus Paris! Der Schiffsjunge hat sie hergetragen. Ich öffne sie vorsichtig.','C|Eine Celesta! Das ist ein ganz neues Instrument. Es sieht aus wie ein kleines Klavier, aber es klingt wie Glas.'],optionen:[
       {text:'Wie ist sie gebaut?',weiter:'celesta_bau'}]},
     celesta_bau:{lines:['C|Hier am Schnittmodell siehst du es: Drückst du eine Taste, schlägt ein Hämmerchen auf ein Klangplättchen aus Stahl. Jedes Plättchen liegt über einem Holzkästchen.','C|Lange Plättchen klingen tiefer, kurze höher, wie bei deinen Klangstäben. Probier sie am Instrument selbst aus!'],wissen:'celesta_bau',
       verweis:['C|Wie die Celesta gebaut ist, steht schon in deinem Notizbuch.'],optionen:[
       {text:'Danke, das ist spannend!',setzt:['celesta_gezeigt'],weiter:'hallo'}]},
     danach:{lines:['C|Die Celesta ist wirklich ein Wunderwerk. Aber sag es niemandem: Herr Tschaikowski will sie erst zur Aufführung zeigen!'],optionen:[
       {text:'Mein Mund ist verschlossen!',weiter:'hallo'}]},
     arbeit:{lines:['C|Ich warte auf eine Kiste aus Paris. Herr Tschaikowski sagt, sie ist sehr wertvoll.','C|Mehr verrät er nicht. Geheimnisvoll, nicht wahr?'],optionen:[
       {text:'Danke!',weiter:'hallo'}]}}},
   {id:'harfe',art:'ansehen',x:78,y:46,cap:'Große Harfe',flaeche:[[62,22,95,86]],zeige:{nicht:['blatt5_benannt']},
    reaktionen:[{id:'saiten',lines:['E|Eine große goldene Harfe mit vielen Saiten. Die langen Saiten klingen tief, die kurzen hoch.','P|Wie bei den Klangstäben im Süßwarenladen!']}],
    sonst:[['E|Eine Saite summt leise nach.'],['E|Am Fuß der Harfe liegt ein Stimmschlüssel.']]},
   {id:'saiten',art:'raetsel',x:78,y:46,cap:'Große Harfe',flaeche:[[62,22,95,86]],zeige:{wenn:['blatt5_benannt']},flagge:'harfe_gestimmt',
    sperrgrund:'P|Die große Harfe ist noch verstimmt.',
    raetsel:{reihenfolge:'saiten',instrument:'harfe',frage:['C|Meine Harfe ist verstimmt! Kannst du die Saiten von tief nach hoch legen? Tipp sie an, dann klingen sie.'],
     karten:[{id:'saite_g3',ton:'g3',klang:'audio/spiel/harfe/g3.mp3',laenge:14,text:'eine sehr lange Saite'},{id:'saite_c4',ton:'c4',klang:'audio/spiel/harfe/c4.mp3',laenge:11,text:'eine lange Saite'},
      {id:'saite_g4',ton:'g4',klang:'audio/spiel/harfe/g4.mp3',laenge:8,text:'eine kurze Saite'},{id:'saite_c5',ton:'c5',klang:'audio/spiel/harfe/c5.mp3',laenge:5.5,text:'eine sehr kurze Saite'}],
     falsch:['C|Hör noch einmal hin: Die längste Saite klingt am tiefsten, die kürzeste am höchsten.']},
    nach:['C|Von tief nach hoch, wunderbar! Jetzt klingt sie wieder rein.'],
    hinweise:['P|Die große Harfe hat viele Saiten.','P|Tipp die Saiten an. Welche klingt tief, welche hoch?','P|Die längste Saite klingt am tiefsten. Leg sie von der längsten bis zur kürzesten.']},
   {id:'werkbank',art:'ansehen',x:40,y:64,cap:'Werkbank',flaeche:[[20,56,60,82]],
    reaktionen:[{id:'geigen',lines:['E|Auf der Werkbank liegt eine halb fertige Geige. Darunter häufen sich Hobelspäne.','P|Das riecht nach Wald!']}],
    sonst:[['E|Ein Hobel liegt neben der Geige.'],['E|An der Wand hängen Geigen und Lauten.']]},
   {id:'modell',art:'ansehen',x:108,y:50,cap:'Offenes Tasteninstrument',flaeche:[[100,40,146,72]],
    reaktionen:[{id:'innen',lines:['E|Ein Tasteninstrument ohne Deckel. Man sieht hinein: Hinter jeder Taste sitzt ein kleiner Hammer.','P|Wie ein Klavier von innen!']}],
    sonst:[['E|Die kleinen Hämmer sind mit Filz bezogen.'],['E|Eine Taste wackelt ein bisschen.']]},
   /* K31d: Die Celesta steht nach dem Öffnen der Kiste hier, nur zum Anhören und Spielen (nicht zum Mitnehmen); am Ende von Akt 3 kommt sie auf die Probebühne */
   {id:'celesta',art:'ansehen',x:153,y:66,cap:'Celesta',flaeche:[[147,52,160,76]],zeige:{wenn:['celesta_gezeigt'],nicht:['akt3_ende']},spielbar:'celesta',
    reaktionen:[{id:'da',lines:['E|Die Celesta steht auf einem Tischchen. Ihre Tasten glänzen, und in ihrem Holzkasten sitzen die Klangplättchen.','P|Tipp sie an, dann kannst du auf ihr spielen. Sie klingt wie Glas!']}],
    sonst:[['E|Die Celesta schimmert im Lampenlicht.'],['P|Pst, die Celesta ist ein Geheimnis!']],
    spielsaetze:{marsch:['C|Ein Marsch auf Glas! Das klingt, als marschierten Zinnsoldaten aus Eis.'],walzer:['C|Der Walzer klingt auf der Celesta ganz zart, wie Schneeflocken.'],
     zuckerfee:['C|Die Zuckerfee! Auf der Celesta glitzert sie wie Zucker.'],ouverture:['C|Die Ouvertüre klingt auf der Celesta wie ein Windspiel.'],
     rohrfloeten:['C|Die Rohrflöten auf Glas, das klingt lustig!'],trepak:['C|Der Trepak ganz leise gespielt, fast wie ein Schlittenglöckchen.'],
     chinesisch:['C|Der Chinesische Tanz klingt auf der Celesta fast wie eine Spieluhr.'],arabisch:['C|Der Arabische Tanz klingt auf der Celesta wie ein Schlaflied aus Glas.']}},
   {id:'vorhang',art:'raetsel',x:38,y:30,cap:'Vorhang',flaeche:[[18,10,60,50]],braucht:['celesta_gezeigt'],gibt:'blatt6_c',flagge:'klangfarben_erkannt',
    sperrgrund:'P|Hinter dem Vorhang wird etwas vorbereitet. Der Instrumentenbauer wollte dir erst noch die Kiste aus Paris zeigen.',
    nachFund:[{hat:['blatt6_a'],ohne:['blatt6_b'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt6_b'],ohne:['blatt6_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt6_a','blatt6_b'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{zuordnen:'klangfarben',frage:['C|Ich spiele dir hinter dem Vorhang drei kurze Tonfolgen vor, auf der Harfe, auf dem Glockenspiel und auf der Celesta.','C|Hör genau hin, welcher Klang zu welchem Instrument gehört. Du kannst sie so oft hören, wie du willst.'],
     paare:[{id:'f_eins',text:'Der erste Klang',vorspiel:{instrument:'harfe',melodie:'walzer'},passt:'harfe'},{id:'f_zwei',text:'Der zweite Klang',vorspiel:{instrument:'glockenspiel',melodie:'marsch'},passt:'glockenspiel'},
      {id:'f_drei',text:'Der dritte Klang',vorspiel:{instrument:'celesta',melodie:'zuckerfee'},passt:'celesta'}],
     antworten:[{id:'harfe',text:'Die Harfe: weich, mit langem Nachklang'},{id:'glockenspiel',text:'Das Glockenspiel: hell, wie kleine Glöckchen'},{id:'celesta',text:'Die Celesta: zart, wie aus Glas'}],
     falsch:['C|Die Harfe klingt weich und schwingt lange nach, das Glockenspiel hell und klingend, die Celesta zart wie Glas.']},
    nach:['C|Alle drei erkannt! Und schau: Unter einer wackelnden Taste im Schnittmodell steckt ein Stück Notenpapier. Damit hat jemand sie unterlegt.'],
    hinweise:['P|Hinter dem Vorhang klingt es nach Musik.','P|Jedes Instrument hat seine eigene Klangfarbe. Hör genau hin.','P|Die Harfe klingt weich und lang, das Glockenspiel hell, die Celesta zart wie Glas.']},
   nuss(150,22,{art:'wissen',id:'geigenholz'},['E|Auf dem Wandbrett neben der Trommel sitzt ein winziger Nussknacker. Er flüstert: Geigen baut man oft aus Fichte und Ahorn.','P|Holz, das singt! Jetzt weiter.'])]},
 /* Akt 4: die Probebühne (die Celesta steht hier bis zur Aufführung, Bild liegt vor) */
 probebuehne:{titel:'Probebühne',bild:'img/szenen/probebuehne.jpg',fertig:false,weiter:weiter('Ich glaube, es geht auf der Probebühne weiter.','Lass uns auf die Probebühne gehen und uns dort noch einmal genau umsehen.'),massstab:1.2,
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
     vergleich:{lines:['T|Und jetzt vergleiche selbst: Klingt es wie ein Klavier, wie eine Harfe oder wie die Celesta? Tipp die Celesta an, dann probierst du es aus.'],optionen:[
       {text:'Das mache ich!',setzt:['celesta_darf'],ende:true}]},
     generalprobe:{lines:['E|Alle acht Blätter liegen auf dem Pult, und die Generalprobe beginnt. Das Orchester spielt den Tanz der Zuckerfee, und alle warten auf die Celesta.','E|Doch statt des zarten Glitzerns kommt nur ein dumpfes Klopfen.'],optionen:[
       {text:'Was ist passiert?',weiter:'oeffnen'}]},
     oeffnen:{lines:['T|Das klingt ja schrecklich! Ich schaue nach.','E|Tschaikowski öffnet die Celesta. Im Kasten liegen ein Käsekrümel und ein Zettel mit einer Krone.'],optionen:[
       {text:'Was steht auf dem Zettel?',weiter:'zettel'}]},
     zettel:{lines:['P|Das ist die Schrift des Mäusekönigs! Er hat ein Klangplättchen mitgenommen.'],optionen:[
       {text:'Können wir ein neues bauen lassen?',weiter:'neu'}]},
     neu:{lines:['T|Der Instrumentenbauer könnte ein neues anfertigen, aber das dauert Tage. So lange können wir nicht warten.','P|Dann holen wir das Plättchen zurück! Ich kenne den Weg durch das Kulissenlager unter der Bühne.'],optionen:[
       {text:'Dann los!',setzt:['celesta_kaputt'],ende:true}]},
     hilfe:{lines:['T|Ohne das Klangplättchen kann die Celesta nicht spielen. Der Mäusekönig sitzt im Kulissenlager, die Luke dorthin ist am linken Bühnenrand.'],optionen:[
       {text:'Ich hole es zurück!',ende:true}]},
     repariert:{lines:['T|Hör nur, die Zuckerfee klingt wieder! Du hast es geschafft.','T|Jetzt kann es beginnen. Komm in den Zuschauerraum, die Uraufführung wartet!'],vorspiel:{instrument:'celesta',melodie:'zuckerfee'},optionen:[
       {text:'Auf zur Uraufführung!',setzt:['loge_frei'],ende:true}]}}},
   /* Blatt 8 Stück B (Entwurf: Klavier oder Celesta?; gebaut als Zuordnen Klavier, Harfe, Celesta mit demselben Anfang) */
   {id:'celesta_b',art:'raetsel',x:86,y:62,cap:'Celesta',zeige:{wenn:['akt3_ende'],nicht:['generalprobe']},braucht:['celesta_darf'],gibt:'blatt8_b',flagge:'klangvergleich',
    sperrgrund:'P|Das ist die Celesta, aber Tschaikowski hat sie dir noch nicht gezeigt. Sprich erst mit ihm!',
    nachFund:[{hat:['blatt8_a'],lines:['P|Jetzt hast du beide Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{zuordnen:'klangvergleich',frage:['T|Ich spiele dir dieselbe Melodie auf drei Instrumenten vor, auf dem Klavier, auf der Harfe und auf der Celesta. Welcher Klang gehört zu welchem Instrument?','T|Du kannst sie so oft hören, wie du willst.'],
     paare:[{id:'v_eins',text:'Der erste Klang',vorspiel:{instrument:'klavier',melodie:'zuckerfee'},passt:'klavier'},{id:'v_zwei',text:'Der zweite Klang',vorspiel:{instrument:'harfe',melodie:'zuckerfee'},passt:'harfe'},{id:'v_drei',text:'Der dritte Klang',vorspiel:{instrument:'celesta',melodie:'zuckerfee'},passt:'celesta'}],
     antworten:[{id:'klavier',text:'Das Klavier: voll und rund'},{id:'harfe',text:'Die Harfe: weich, mit langem Nachklang'},{id:'celesta',text:'Die Celesta: zart, wie aus Glas'}],
     falsch:['T|Hör genau hin: Das Klavier klingt voll, die Harfe weich und lang, und die Celesta zart wie Glas.']},
    nach:['T|Alle drei erkannt! Und sieh nur: Im Notenkasten der Celesta lag die ganze Zeit ein Notenstück.'],
    hinweise:['P|Tschaikowski spielt dieselbe Melodie auf drei Instrumenten.','P|Jedes Instrument hat seine eigene Klangfarbe.','P|Die Harfe klingt weich und lang, das Klavier voll und rund, die Celesta zart wie Glas.']},
   {id:'luecke',art:'raetsel',x:86,y:62,cap:'Celesta',zeige:{wenn:['generalprobe','celesta_kaputt'],nicht:['luecke_gefunden']},flagge:'luecke_gefunden',
    raetsel:{choice:'Tschaikowski spielt die Tonleiter auf der Celesta, von unten nach oben: c, d, … dumpf, f, g. Das dritte Plättchen fehlt, es lag zwischen einem längeren und einem kürzeren Nachbarn. Wie lang muss das fehlende sein?',
     a:['Kürzer als das vom d und länger als das vom f','Länger als alle anderen Plättchen','Kürzer als alle anderen Plättchen'],
     why:'T|Denk an die Reihe: Je kürzer ein Plättchen, desto höher klingt es. Das fehlende klingt zwischen dem d und dem f.'},
    nach:['T|Genau! Das fehlende Plättchen ist mittellang. Wir brauchen es zurück, damit die Tonleiter wieder stimmt.'],
    hinweise:['P|Die Tonleiter hat eine Lücke.','P|Lange Plättchen klingen tief, kurze hoch. Wo liegt die Lücke?','P|Die Lücke liegt zwischen d und f. Das Plättchen muss also kürzer als das d und länger als das f sein.']},
   {id:'reparatur',art:'raetsel',x:86,y:62,cap:'Celesta',zeige:{wenn:['generalprobe','luecke_gefunden'],nicht:['celesta_repariert']},braucht:['plaettchen_da'],mit:'plaettchen',nimmt:true,flagge:'celesta_repariert',
    sperrgrund:'P|Hier fehlt das Plättchen. Das hat der Mäusekönig im Kulissenlager.',
    raetsel:{reihenfolge:'plaettchen',instrument:'celesta',frage:['T|Setz das Plättchen in die Reihe und stimm die Tonleiter ab! Tipp die Plättchen an, dann klingen sie. Die langen liegen links, die kurzen rechts.'],
     karten:[{id:'p_c5',ton:'c5',klang:'audio/spiel/celesta/c5.mp3',laenge:12,text:'ein sehr langes Plättchen'},{id:'p_d5',ton:'d5',klang:'audio/spiel/celesta/d5.mp3',laenge:11,text:'ein langes Plättchen'},{id:'p_e5',ton:'e5',klang:'audio/spiel/celesta/e5.mp3',laenge:10,text:'ein mittellanges Plättchen'},
      {id:'p_f5',ton:'f5',klang:'audio/spiel/celesta/f5.mp3',laenge:9.2,text:'ein kurzes Plättchen'},{id:'p_g5',ton:'g5',klang:'audio/spiel/celesta/g5.mp3',laenge:8.5,text:'ein sehr kurzes Plättchen'}],
     falsch:['T|Hör genau hin: Das längste Plättchen klingt am tiefsten, das kürzeste am höchsten.']},
    nach:['T|Von tief nach hoch, und jetzt stimmt jeder Ton! Die Celesta ist wieder heil.'],
    hinweise:['P|Das Plättchen passt in die Lücke der Tonleiter.','P|Tipp die Plättchen an. Welches klingt tief, welches hoch?','P|Das längste Plättchen klingt am tiefsten. Leg sie von der längsten bis zur kürzesten.']},
   {id:'celesta_fertig',art:'ansehen',x:86,y:62,cap:'Celesta',zeige:{wenn:['generalprobe','luecke_gefunden','celesta_repariert']},
    reaktionen:[{id:'heil',lines:['E|Die Celesta ist wieder heil. Jedes Plättchen sitzt an seinem Platz.','P|Hör nur, wie sie glitzert!']}],
    sonst:[['E|Die Celesta schimmert im Lampenlicht.'],['P|Pst, sie ist unser Geheimnis!']]},
   {id:'kiste',art:'ansehen',x:42,y:72,cap:'Kiste mit Stroh',flaeche:[[26,62,58,80]],
    reaktionen:[{id:'schiff',lines:['E|Eine Holzkiste voller Stroh. Auf dem Schild ist ein Segelschiff gemalt.','P|Das ist die Kiste aus Paris! Das Stroh hat die Celesta auf der langen Reise geschützt.']}],
    sonst:[['E|Im Stroh raschelt es. Es war nur ein Strohhalm.'],['P|Weiches Stroh! Fast zu schade für Kisten.']]},
   nuss(40,28,{art:'wissen',id:'probebuehne'},['E|Auf einem Vorhangzipfel sitzt ein winziger Nussknacker. Er flüstert: Auf der Probebühne üben die Künstler, bevor sie auf der großen Bühne stehen.','P|Gut zu wissen! Und jetzt weiter.']),
   {id:'tuch',art:'ansehen',x:114,y:80,cap:'Tuch mit Werkzeug',flaeche:[[96,74,134,86]],
    reaktionen:[{id:'werkzeug',lines:['E|Auf einem dunklen Tuch liegen ein Hämmerchen und ein paar glänzende Metallstreifen.','P|Daraus macht der Instrumentenbauer die Klangplättchen. Fass sie lieber nicht an!']}],
    sonst:[['E|Das Hämmerchen ist ganz klein, wie für eine Puppe.'],['E|Die Plättchen glänzen im Licht.']]}]},

 /* Akt 4: das Kulissenlager unter der Bühne, das Reich des Mäusekönigs (Bild liegt vor; sein Thron aus Programmheften und der Spiegel an der Wand folgen) */
 kulissenlager:{titel:'Kulissenlager unter der Bühne',bild:'img/szenen/kulissenlager.jpg',fertig:false,weiter:weiter('Ich glaube, es geht im Kulissenlager unter der Bühne weiter.','Lass uns zur Probebühne gehen und von dort hinunter ins Kulissenlager steigen.'),massstab:1.2,
  bilder:[{wenn:['celesta_kaputt'],bild:'img/szenen/kulissenlager-koenig.jpg'}], // der Mäusekönig sitzt auf seinem Thron, rechts der Spiegel mit den Rätseln (die Tür ist verdeckt, die Leiter führt hinauf)
  weg:[[14,93],[80,93],[94,93]],
  eingaenge:{tuer:[80,93]},
  eintritt:[{wenn:['celesta_kaputt'],nicht:['k_start'],ort:'koenig'}],
  orte:[
   {id:'tuer',art:'ausgang',x:43,y:52,cap:'Auf der Leiter hinauf zur Probebühne',darstellung:'tuer',fuehrt:'Probebühne',flaeche:[[36,30,52,72]],ziel:['probebuehne','luke']},
   {id:'koenig',art:'gespraech',x:107,y:88,cap:'Mäusekönig',figur:'koenig',
    start:[{wenn:['koenig_eingeladen'],knoten:'danach'},{wenn:['plaettchen_da'],knoten:'beleidigt'},{wenn:['k_r9'],knoten:'abgabe'},{wenn:['k_start'],knoten:'weiter'},{knoten:'auftritt'}],
    knoten:{
     auftritt:{lines:['K|Ho ho! Wer wagt sich in mein Reich? Ich bin der Mäusekönig, und das hier ist mein Thron aus alten Programmheften!','K|Das glänzende Plättchen? Das ist mein Spiegel, und ich gebe ihn nicht her. Es sei denn …'],optionen:[
       {text:'Es sei denn?',weiter:'bedingung'}]},
     bedingung:{lines:['K|Es sei denn, du löst alle meine Rätsel! Du hast die ganze Stadt abgelaufen. Mal sehen, was hängen geblieben ist!','P|Er ist gar nicht so schrecklich, glaube ich. Er will nur, dass jemand mit ihm spielt. Und im Notizbuch kannst du jederzeit nachsehen!'],optionen:[
       {text:'Gut, ich spiele mit!',setzt:['k_start'],ende:true}]},
     weiter:{lines:['K|Na, wie weit bist du? Die Rätsel hängen an meinem Spiegel an der Wand!'],optionen:[
       {text:'Ich komme gleich wieder.',ende:true}]},
     abgabe:{lines:['K|Du hast alle gelöst! Das ist ja noch nie passiert. Na gut, dann gehört das Plättchen dir.','K|Nimm es, ich will es gar nicht mehr sehen. Ich … ich habe ja niemanden zum Spielen.'],optionen:[
       {text:'Danke!',gibt:'plaettchen',setzt:['plaettchen_da'],weiter:'beleidigt'}]},
     beleidigt:{lines:['K|Du kannst jetzt gehen. Ich bin beleidigt.','P|Er ist so allein. Ob wir ihm etwas anbieten sollen?'],optionen:[
       {text:'Komm doch zur Uraufführung!',setzt:['koenig_eingeladen'],weiter:'froh'},
       {text:'Tschüss!',ende:true}]},
     froh:{lines:['K|Ich? Zur Uraufführung? Von der Kette des Kronleuchters aus kann man bestimmt alles sehen!','K|Das war noch nie jemand nett zu mir. Ich komme!'],optionen:[
       {text:'Bis nachher!',ende:true}]},
     danach:{lines:['K|Ich übe schon mal das Zuschauen. Von oben, an der Kette, ganz vornehm.'],optionen:[
       {text:'Bis gleich!',ende:true}]}}},
   {id:'k1',art:'raetsel',x:153,y:62,cap:'Spiegel: erstes Rätsel',zeige:{wenn:['k_start'],nicht:['k_r1']},flagge:'k_r1',
    raetsel:{choice:'Erstens! Der Blumenwalzer. Hör hin und zähl mit: Wie viele Schläge gehören in diesem Tanz zusammen?',a:['Drei: eins, zwei, drei','Zwei: eins, zwei','Vier: eins, zwei, drei, vier'],klaenge:[{melodie:'walzer',fassung:'klavier'}],
     why:'K|Zähl beim Hören mit! Ein Walzer geht eins, zwei, drei, eins, zwei, drei.'},
    nach:['K|Hm, richtig. Das war nur zum Aufwärmen!'],
    hinweise:['P|Ein Walzer ist ein Tanz, den man zählt.','P|Zähl beim Hören leise mit. Wie viele Schläge gehören zusammen?','P|Beim Walzer zählt man eins, zwei, drei. Im Notizbuch steht es auch.']},
   {id:'k2',art:'raetsel',x:153,y:62,cap:'Spiegel: zweites Rätsel',zeige:{wenn:['k_start','k_r1'],nicht:['k_r2']},flagge:'k_r2',
    raetsel:{reihenfolge:'geschichte2',frage:['K|Zweitens! Der Marsch gehört zur Weihnachtsfeier im Ballett. Dann bring die Geschichte in Ordnung!'],
     karten:[{id:'g_bescherung',bild:'img/karten/g_bescherung.webp',text:'Weihnachtsabend: Die Kinder bekommen Geschenke.'},
      {id:'g_nussknacker',bild:'img/karten/g_nussknacker.webp',text:'Der Pate Droßelmeier schenkt Clara einen Nussknacker.'},
      {id:'g_mitternacht',bild:'img/karten/g_mitternacht.webp',text:'Um Mitternacht kämpft der Nussknacker gegen den Mäusekönig.'},
      {id:'g_prinz',bild:'img/karten/g_prinz.webp',text:'Der Nussknacker wird ein Prinz und reist mit Clara durch den verschneiten Wald.'}],
     falsch:['K|Das stimmt nicht ganz. Zuerst packen die Kinder Geschenke aus, dann schenkt Droßelmeier Clara den Nussknacker.','K|Um Mitternacht kommt der Kampf, und danach reist der Prinz mit Clara durch den Schnee.']},
    nach:['K|Na gut, so geht die Geschichte. Ich kam darin ja auch vor!'],
    hinweise:['P|Wer die Geschichte kennt, kann die Bilder ordnen.','P|Es beginnt mit dem Weihnachtsabend, und der Mäusekönig kommt um Mitternacht.','P|Zuerst Geschenke, dann der Nussknacker, dann der Kampf, zuletzt die Reise durch den Wald. Es steht auch im Notizbuch.']},
   {id:'k3',art:'raetsel',x:153,y:62,cap:'Spiegel: drittes Rätsel',zeige:{wenn:['k_start','k_r1','k_r2','kennt:ouverture'],nicht:['k_r3']},flagge:'k_r3',
    raetsel:{choice:'Drittens! Die Ouvertüre klang so hell und leicht. Welche Instrumente haben darin Pause?',a:['Die Celli und die Kontrabässe','Die Geigen und die Flöten','Die Pauken und die Trompeten'],klaenge:[{melodie:'ouverture',fassung:'klavier'}],
     why:'K|Denk an den Dirigenten! In der Ouvertüre schweigen die tiefsten Streicher.'},
    nach:['K|Hmpf. Die Tiefen haben Pause, so ist es.'],
    hinweise:['P|Die Ouvertüre klang hell und leicht.','P|Hell klingt es, wenn die tiefen Instrumente fehlen. Welche sind das?','P|Die tiefsten Streicher haben Pause, die Celli und die Kontrabässe. Das steht in deinem Notizbuch.']},
   {id:'k4',art:'raetsel',x:153,y:62,cap:'Spiegel: viertes Rätsel',zeige:{wenn:['k_start','k_r1','k_r2','k_r3','kennt:rohrfloeten'],nicht:['k_r4']},flagge:'k_r4',
    raetsel:{zuordnen:'suessigkeiten2',frage:['K|Viertens! Im Reich der Süßigkeiten tanzt jede Köstlichkeit ihren eigenen Tanz. Welche gehört zu welchem?'],
     paare:[{id:'s_marzipan',text:'Marzipan',passt:'rohrfloeten'},{id:'s_tee',text:'Tee',passt:'chinesisch'},{id:'s_kaffee',text:'Kaffee',passt:'arabisch'},{id:'s_schokolade',text:'Schokolade',passt:'spanisch'}],
     antworten:[{id:'rohrfloeten',text:'Der Tanz der Rohrflöten'},{id:'chinesisch',text:'Der Chinesische Tanz'},{id:'arabisch',text:'Der Arabische Tanz'},{id:'spanisch',text:'Der Spanische Tanz'}],
     falsch:['K|Nicht ganz. Der Tee kam aus China, der Kaffee aus Arabien, zur Schokolade gehört der Spanische Tanz.','K|Und Marzipan tanzt in vielen Aufführungen beim Tanz der Rohrflöten.']},
    nach:['K|Du kennst dich aus. Ich werde ganz kleinlaut …'],
    hinweise:['P|Vier Köstlichkeiten, vier Tänze.','P|Die Händlerin und Iwanow haben dir erzählt, welche Köstlichkeit zu welchem Land gehört.','P|Der Tee kam aus China, der Kaffee aus Arabien, zur Schokolade gehört der Spanische Tanz. Das Marzipan tanzt bei den Rohrflöten.']},
   {id:'k5',art:'raetsel',x:153,y:62,cap:'Spiegel: fünftes Rätsel',zeige:{wenn:['k_start','k_r1','k_r2','k_r3','k_r4'],nicht:['k_r5']},flagge:'k_r5',
    raetsel:{choice:'Fünftens! Der Chinesische Tanz. Hör gut hin: Wie klingt er?',a:['Hoch und hüpfend','Tief und schwer','Laut und stampfend'],klaenge:[{melodie:'chinesisch',fassung:'floete'}],
     why:'K|Hör genau hin: Eine Flöte hüpft ganz hoch und leicht.'},
    nach:['K|Das hatte ich fast erwartet. Aber nur fast.'],
    hinweise:['P|Der Chinesische Tanz kommt aus der Teestube.','P|Ist die Melodie hoch oder tief? Springt sie, oder stampft sie?','P|Eine Flöte spielt hoch und hüpfend. Es steht in deinem Notizbuch.']},
   {id:'k6',art:'raetsel',x:153,y:62,cap:'Spiegel: sechstes Rätsel',zeige:{wenn:['k_start','k_r1','k_r2','k_r3','k_r4','k_r5'],nicht:['k_r6']},flagge:'k_r6',
    raetsel:{choice:'Sechstens! Der Arabische Tanz. Welches Instrument spielt die Melodie im Kaffeehaus?',a:['Eine Klarinette','Eine Trompete','Eine Triangel'],klaenge:[{melodie:'arabisch',fassung:'klarinette'}],
     why:'K|Hör auf die Klangfarbe: weich und dunkel, wie ein Holzrohr mit Klappen.'},
    nach:['K|Ach, ich dachte, die erkennst du nie.'],
    hinweise:['P|Der Arabische Tanz kommt aus dem Kaffeehaus.','P|Der Musiker dort hat ein Blasinstrument aus Holz.','P|Es war die Klarinette. Im Notizbuch steht, wer sie gespielt hat.']},
   {id:'k7',art:'raetsel',x:153,y:62,cap:'Spiegel: siebtes Rätsel',zeige:{wenn:['k_start','k_r1','k_r2','k_r3','k_r4','k_r5','k_r6'],nicht:['k_r7']},flagge:'k_r7',
    raetsel:{zuordnen:'sitzplan2',frage:['K|Siebtens! Der Trepak ist laut und stampfend. Wer sitzt im Orchester wo?'],
     paare:[{id:'o_streicher',text:'Die Streicher',passt:'vorn'},{id:'o_blech',text:'Die Blechbläser',passt:'dritte'},{id:'o_schlag',text:'Das Schlagwerk',passt:'hinten'}],
     antworten:[{id:'vorn',text:'Ganz vorn, beim Dirigenten'},{id:'dritte',text:'In der dritten Reihe'},{id:'hinten',text:'Ganz hinten'}],
     falsch:['K|Die Leisen sitzen vorn, die Lauten hinten. Die Streicher sind vorn, ganz hinten ist das Schlagwerk.']},
    nach:['K|Streicher vorn, Schlagwerk hinten. Das wusste ich auch, ehrlich!'],
    hinweise:['P|Die leisen Instrumente sitzen vorn, die lauten hinten.','P|Wer ist laut genug, um hinten zu sitzen?','P|Vorn die Streicher, in der dritten Reihe das Blech, ganz hinten das Schlagwerk. Es steht im Notizbuch.']},
   {id:'k8',art:'raetsel',x:153,y:62,cap:'Spiegel: achtes Rätsel',zeige:{wenn:['k_start','k_r1','k_r2','k_r3','k_r4','k_r5','k_r6','k_r7'],nicht:['k_r8']},flagge:'k_r8',
    raetsel:{choice:'Achtens! Das neue Instrument aus der Kiste aus Paris klingt wie Glas. Wie heißt es, und welche Plättchen klingen tiefer?',a:['Celesta: Die langen Plättchen klingen tiefer','Celesta: Die kurzen Plättchen klingen tiefer','Glockenspiel: Die langen Plättchen klingen tiefer'],
     why:'K|Frag das Notizbuch! Das Instrument aus der Kiste aus Paris hat Plättchen über Holzkästchen. Lange Plättchen klingen tiefer.'},
    nach:['K|Die Celesta … ach, ich hätte sie so gern behalten.'],
    hinweise:['P|Das Instrument kam in einer Kiste aus Paris.','P|Es sieht aus wie ein kleines Klavier und hat Klangplättchen.','P|Es ist die Celesta, und die langen Plättchen klingen tiefer. Das steht im Notizbuch.']},
   {id:'k9',art:'raetsel',x:153,y:62,cap:'Spiegel: letztes Rätsel',zeige:{wenn:['k_start','k_r1','k_r2','k_r3','k_r4','k_r5','k_r6','k_r7','k_r8'],nicht:['k_r9']},flagge:'k_r9',
    raetsel:{choice:'Zum Schluss! Welche Ballette hat Tschaikowski vor dem Nussknacker noch geschrieben?',a:['Schwanensee und Dornröschen','Giselle und Coppélia','Der Feuervogel und Petruschka'],
     why:'K|Frag das Notizbuch nach seinem Lebenslauf! Dort stehen zwei berühmte Ballette von ihm.'},
    nach:['K|Ach … du hast alle meine Rätsel gelöst. Das ist ja noch nie passiert!'],
    hinweise:['P|Das ist eine Frage zu Tschaikowski selbst.','P|Sein Lebenslauf steht in deinem Notizbuch. Er hat vorher schon Ballette geschrieben.','P|Ein Schwan und ein Schloss mit Rosen: Schwanensee und Dornröschen.']},
   nuss(130,30,{art:'wissen',id:'lager'},['E|Auf einem Seilrad sitzt ein winziger Nussknacker. Er flüstert: Im Kulissenlager warten alte Kulissen, bis man sie wieder braucht.','P|Ein kluger Nussknacker! Und jetzt weiter.']),
   {id:'wand',art:'ansehen',x:21,y:48,cap:'Kulissen an der Wand',flaeche:[[8,28,36,70]],
    reaktionen:[{id:'kulissen',lines:['E|An der Wand lehnen alte Kulissen: ein verschneiter Wald, ein Schloss, ein Haus aus Lebkuchen.','P|Hier liegt die ganze Märchenwelt des Balletts!']}],
    sonst:[['E|Von einer Kulisse blättert die Farbe.'],['E|Ein Pinsel liegt im Staub.']]}]},

};

/* Kombinationen. Blatt 1 setzt das Kind selbst zusammen (stuecke von links nach rechts, mit den Takten der Katalog-Melodie): Antippen zweier Stücke öffnet das Rätsel,
   WELT.zusammensetzen prüft Reihenfolge und Drehung. Erfolg setzt blatt_ganz (Tschaikowskis Antwort „Ich habe etwas gefunden!“). */
const KOMBI=[
 {id:'b1',ergibt:'notenblatt',flagge:'blatt_ganz',melodie:'walzer',lines:['E|Die beiden Hälften passen genau zusammen: ein ganzes Notenblatt!'],
  stuecke:[{gegenstand:'blatt_b',takte:[1,2],schluessel:true,taktangabe:true},{gegenstand:'blatt_a',takte:[3,3],schluss:true}],
  hinweise:['P|Wo fängt man beim Lesen an?','P|Notenhälse und Schlüssel zeigen, wo oben ist.','P|Such das Stück mit dem geschwungenen Schlüssel. Damit fängt das Blatt an.'],
  ohneAufwand:true}, // ein kleines Rätsel an Ort und Stelle: Pip steigert hier auch ohne neue Handlung in der Welt
 {id:'b2',ergibt:'notenblatt2',flagge:'blatt2_ganz',melodie:'marsch',lines:['E|Die drei Stücke passen genau zusammen: ein ganzes Notenblatt!'],
  stuecke:[{gegenstand:'blatt2_a',takte:[1,1],schluessel:true,taktangabe:true},{gegenstand:'blatt2_b',takte:[2,3]},{gegenstand:'blatt2_c',takte:[4,4],schluss:true}],
  hinweise:['P|Drei Stücke Papier … wo fängt das Blatt an?','P|Das Stück mit dem Schlüssel gehört nach vorn, der Doppelstrich ans Ende.','P|Leg das Stück mit dem Schlüssel nach vorn, das mit dem Doppelstrich ans Ende und das dritte in die Mitte.'],
  ohneAufwand:true},
 {id:'b3',ergibt:'notenblatt3',flagge:'blatt3_ganz',melodie:'ouverture',lines:['E|Die drei Stücke passen genau zusammen: ein ganzes Notenblatt!'],
  stuecke:[{gegenstand:'blatt3_a',takte:[1,2],schluessel:true,taktangabe:true},{gegenstand:'blatt3_b',takte:[3,5]},{gegenstand:'blatt3_c',takte:[6,8],schluss:true}],
  hinweise:['P|Drei Stücke Papier … wo fängt das Blatt an?','P|Das Stück mit dem Schlüssel gehört nach vorn, der Doppelstrich ans Ende.','P|Leg das Stück mit dem Schlüssel nach vorn, das mit dem Doppelstrich ans Ende und das dritte in die Mitte.'],
  ohneAufwand:true},
 {id:'b4',ergibt:'notenblatt4',flagge:'blatt4_ganz',melodie:'rohrfloeten',lines:['E|Die drei Stücke passen genau zusammen: ein ganzes Notenblatt!'],
  stuecke:[{gegenstand:'blatt4_a',takte:[1,1],schluessel:true,taktangabe:true},{gegenstand:'blatt4_b',takte:[2,3]},{gegenstand:'blatt4_c',takte:[4,4],schluss:true}],
  hinweise:['P|Drei Stücke Papier … wo fängt das Blatt an?','P|Das Stück mit dem Schlüssel gehört nach vorn, der Doppelstrich ans Ende.','P|Leg das Stück mit dem Schlüssel nach vorn, das mit dem Doppelstrich ans Ende und das dritte in die Mitte.'],
  ohneAufwand:true},
 {id:'b5',ergibt:'notenblatt5',flagge:'blatt5_ganz',melodie:'chinesisch',lines:['E|Die drei Stücke passen genau zusammen: ein ganzes Notenblatt!'],
  stuecke:[{gegenstand:'blatt5_a',takte:[1,1],schluessel:true,taktangabe:true},{gegenstand:'blatt5_b',takte:[2,3]},{gegenstand:'blatt5_c',takte:[4,4],schluss:true}],
  hinweise:['P|Drei Stücke Papier … wo fängt das Blatt an?','P|Das Stück mit dem Schlüssel gehört nach vorn, der Doppelstrich ans Ende.','P|Leg das Stück mit dem Schlüssel nach vorn, das mit dem Doppelstrich ans Ende und das dritte in die Mitte.'],
  ohneAufwand:true},
 {id:'b6',ergibt:'notenblatt6',flagge:'blatt6_ganz',melodie:'arabisch',lines:['E|Die drei Stücke passen genau zusammen: ein ganzes Notenblatt!'],
  stuecke:[{gegenstand:'blatt6_a',takte:[1,2],schluessel:true,taktangabe:true},{gegenstand:'blatt6_b',takte:[3,5]},{gegenstand:'blatt6_c',takte:[6,7],schluss:true}],
  hinweise:['P|Drei Stücke Papier … wo fängt das Blatt an?','P|Das Stück mit dem Schlüssel gehört nach vorn, der Doppelstrich ans Ende.','P|Leg das Stück mit dem Schlüssel nach vorn, das mit dem Doppelstrich ans Ende und das dritte in die Mitte.'],
  ohneAufwand:true},
 /* Akt 4: Trepak und Zuckerfee haben im Katalog nur zwei Takte, darum tragen zwei Stücke je ein Blatt */
 {id:'b7',ergibt:'notenblatt7',flagge:'blatt7_ganz',melodie:'trepak',lines:['E|Die beiden Stücke passen genau zusammen: ein ganzes Notenblatt!'],
  stuecke:[{gegenstand:'blatt7_a',takte:[1,1],schluessel:true,taktangabe:true},{gegenstand:'blatt7_b',takte:[2,2],schluss:true}],
  hinweise:['P|Wo fängt man beim Lesen an?','P|Notenhälse und Schlüssel zeigen, wo oben ist.','P|Such das Stück mit dem geschwungenen Schlüssel. Damit fängt das Blatt an.'],
  ohneAufwand:true},
 {id:'b8',ergibt:'notenblatt8',flagge:'blatt8_ganz',melodie:'zuckerfee',lines:['E|Die beiden Stücke passen genau zusammen: ein ganzes Notenblatt!'],
  stuecke:[{gegenstand:'blatt8_a',takte:[1,1],schluessel:true,taktangabe:true},{gegenstand:'blatt8_b',takte:[2,2],schluss:true}],
  hinweise:['P|Wo fängt man beim Lesen an?','P|Notenhälse und Schlüssel zeigen, wo oben ist.','P|Such das Stück mit dem geschwungenen Schlüssel. Damit fängt das Blatt an.'],
  ohneAufwand:true}
];

/* Gegenstände der Leiste: Name, Zeichen und die Sätze, wenn das Kind ihn groß ansieht (ansehen). Der Stadtplan hat keine Ansicht, er öffnet draußen die Karte.
   Stücke und das ganze Blatt zeigen dazu ihre Noten (WELT.gegenstand); summen: ab wann das ganze Blatt einen Knopf zum Summen zeigt. */
const GEGENSTAENDE={
 /* B1: kleine Instrumente sind Gegenstände gleichen Namens (instrument); in die Hand nehmen und spielen (WELT.spieleMit) */
 triangel:{name:'Triangel',e:'🔺',instrument:'triangel',ansehen:['E|Eine kleine Triangel aus Stahl. Tipp sie an, und sie klingt hell: Ting!']},
 tamburin:{name:'Tamburin',e:'🪘',instrument:'tamburin',ansehen:['E|Ein Tamburin mit Schellen am Rand. Es rasselt bei jeder Bewegung.']},
 kleinetrommel:{name:'Kleine Trommel',e:'🥁',instrument:'kleinetrommel',ansehen:['E|Eine kleine Trommel mit zwei Stöcken. Sie klingt kurz und trocken.']},
 glockenspiel:{name:'Glockenspiel',e:'🎼',instrument:'glockenspiel',ansehen:['E|Das Glockenspiel der Händlerin. Die kurzen Stäbe klingen hoch, die langen tief.']},
 becken:{name:'Becken',e:'🥏',instrument:'becken',ansehen:['E|Zwei kleine Becken aus Messing. Schlägst du sie zusammen, zischt und klingt es hell.']},
 floete:{name:'Querflöte',e:'🎶',instrument:'floete',ansehen:['E|Eine alte Querflöte aus Holz. Sie klingt hell wie ein Vogel.']},
 blatt_a:{name:'Halbes Notenblatt vom Markt',e:'📄',bild:'img/gegenstaende/notenblatt-halb.webp',ansehen:['E|Ein halbes Notenblatt vom Markt. Ein paar Noten, dann ein dicker Doppelstrich.']},
 blatt_b:{name:'Halbes Notenblatt aus dem Büro',e:'📃',bild:'img/gegenstaende/notenblatt-halb.webp',ansehen:['E|Ein halbes Notenblatt aus dem Büro. Vorn steht ein geschwungener Schlüssel, daneben eine Drei über einer Vier.']},
 blatt2_a:{name:'Notenstück aus dem Buch',e:'📄',bild:'img/gegenstaende/notenstueck-a.webp',ansehen:['E|Das Lesezeichen aus dem Buch: Vorn steht ein geschwungener Schlüssel, daneben eine Vier über einer Vier.']},
 blatt2_b:{name:'Notenstück aus dem Album',e:'📃',bild:'img/gegenstaende/notenstueck-b.webp',ansehen:['E|Ein Notenstück aus dem Fotoalbum. An beiden Seiten ist es abgerissen.']},
 blatt2_c:{name:'Notenfetzen aus dem Plakat',e:'📄',bild:'img/gegenstaende/notenstueck-c.webp',ansehen:['E|Der Notenfetzen, der aus dem Plakat gefallen ist. Ein paar Noten, dann ein dicker Doppelstrich.']},
 /* B11: das eingerollte Plakat. bild: das Zeichen in der Tasche; schau: das flache Plakat zum Ansehen, der Text steht im Bild (Wortlaut: Der Nussknacker, Ballett in zwei Akten, Musik vom Komponisten von „Schwanensee“ und „Dornröschen“, Mariinski-Theater, Sankt Petersburg, 18. Dezember 1892)
    (Uraufführung am 18. Dezember 1892 nach heutigem Kalender im Mariinski-Theater; die Zeile zum Komponisten ist ein erfundener Werbesatz, Belege in docs/arbeit/kern.md) */
 plakat:{name:'Plakat',e:'📜',bild:'img/gegenstaende/plakat-rolle.webp',ansehen:['E|Ein Theaterplakat: der Nussknacker und Clara vor dem Weihnachtsbaum. Es kündigt das neue Ballett an.','P|Heb es gut auf! Vielleicht will es jemand wieder aufhängen.'],
  schau:{bild:'img/gegenstaende/plakat.jpg'}},
 requisiten:{name:'Requisiten',e:'🍭',bild:'img/gegenstaende/requisiten.webp',ansehen:['E|Zuckerstangen aus Holz und Bonbons aus Papier, bunt bemalt.','P|Sehen fast echt aus. Aber nur fast!']},
 blatt3_a:{name:'Notenstück aus der Mappe',e:'📄',bild:'img/gegenstaende/notenstueck-a.webp',ansehen:['E|Ein Notenstück aus der Mappe des Dirigenten. Vorn steht ein Schlüssel, daneben eine Zwei über einer Vier.']},
 blatt3_b:{name:'Notenstück aus der Bonbontüte',e:'📃',bild:'img/gegenstaende/notenstueck-b.webp',ansehen:['E|Ein Notenstück, gefaltet wie eine Bonbontüte. Es riecht nach Zucker.']},
 blatt3_c:{name:'Notenstück vom Farbtopf',e:'📄',bild:'img/gegenstaende/notenstueck-c.webp',ansehen:['E|Ein Notenstück mit einem Farbklecks. Am Ende steht ein dicker Doppelstrich.']},
 notenblatt3:{name:'Drittes Notenblatt',e:'📜',bild:'img/gegenstaende/notenblatt.webp',ansehen:['E|Das dritte Notenblatt, aus drei Stücken zusammengesetzt.','P|Schon das dritte! Wir sind richtig gut.'],summen:{wenn:['tsch_blatt3']}},
 blatt4_a:{name:'Notenstück hinter der Kulisse',e:'📄',bild:'img/gegenstaende/notenstueck-a.webp',ansehen:['E|Ein Notenstück mit einem Klecks Leim. Vorn steht ein Schlüssel, daneben eine Zwei über einer Zwei.']},
 blatt4_b:{name:'Notenstück aus dem Notenstapel',e:'📃',bild:'img/gegenstaende/notenstueck-b.webp',ansehen:['E|Ein Notenstück aus dem Stapel des Dirigenten. An beiden Seiten ist es abgerissen.']},
 blatt4_c:{name:'Notenstück aus der Marzipanschachtel',e:'📄',bild:'img/gegenstaende/notenstueck-c.webp',ansehen:['E|Ein Notenstück, ein bisschen klebrig. Am Ende steht ein dicker Doppelstrich.']},
 blatt5_a:{name:'Notenstück aus der Teekarte',e:'📄',bild:'img/gegenstaende/notenstueck-a.webp',ansehen:['E|Ein Notenstück aus der Teekarte. Vorn steht ein Schlüssel, daneben eine Zwei über einer Zwei.']},
 blatt5_b:{name:'Notenstück von der Tanztafel',e:'📃',bild:'img/gegenstaende/notenstueck-b.webp',ansehen:['E|Ein Notenstück, hinter der Tafel mit den Tänzen eingeklemmt. An beiden Seiten ist es abgerissen.']},
 blatt5_c:{name:'Notenstück aus dem Schuhbeutel',e:'📄',bild:'img/gegenstaende/notenstueck-c.webp',ansehen:['E|Ein Notenstück, zerknittert vom Beutel. Am Ende steht ein dicker Doppelstrich.']},
 blatt6_a:{name:'Notenstück von den Kaffeesäcken',e:'📄',bild:'img/gegenstaende/notenstueck-a.webp',ansehen:['E|Ein Notenstück, das zwischen den Kaffeesäcken steckte. Vorn steht ein Schlüssel, daneben eine Drei über einer Vier.']},
 blatt6_b:{name:'Notenstück aus der Kiste',e:'📃',bild:'img/gegenstaende/notenstueck-b.webp',ansehen:['E|Ein Notenstück, in den Ritzen der Kiste aus Paris eingeklemmt. An beiden Seiten ist es abgerissen.']},
 blatt6_c:{name:'Notenstück aus dem Schnittmodell',e:'📄',bild:'img/gegenstaende/notenstueck-c.webp',ansehen:['E|Ein Notenstück, mit dem jemand eine wackelnde Taste unterlegt hatte. Am Ende steht ein dicker Doppelstrich.']},
 frachtbrief:{name:'Frachtbrief',e:'📨',bild:'img/gegenstaende/frachtbrief.webp',ansehen:['E|Ein Frachtbrief mit Stempel und der Unterschrift von Herrn Tschaikowski.','P|Damit gibt der Hafenarbeiter die Kiste heraus!']},
 harfe:{name:'Harfe',e:'🪕',instrument:'harfe',ansehen:['E|Eine kleine Harfe, die der Instrumentenbauer dir geliehen hat. Lange Saiten klingen tief, kurze hoch.']},
 blatt7_a:{name:'Notenstück vom Schlägel-Etui',e:'📄',bild:'img/gegenstaende/notenstueck-a.webp',ansehen:['E|Ein Notenstück, unter einem Etui hervorgezogen. Vorn steht ein Schlüssel, daneben eine Zwei über einer Zwei.']},
 blatt7_b:{name:'Notenstück vom Klavier',e:'📄',bild:'img/gegenstaende/notenstueck-b.webp',ansehen:['E|Ein Notenstück, das auf einem Klavier lag. Am Ende steht ein dicker Doppelstrich.']},
 blatt8_a:{name:'Notenstück von Warja',e:'📄',bild:'img/gegenstaende/notenstueck-a.webp',ansehen:['E|Ein Notenstück aus Warjas Heft. Vorn steht ein Schlüssel, daneben eine Zwei über einer Zwei.']},
 blatt8_b:{name:'Notenstück aus dem Notenkasten',e:'📄',bild:'img/gegenstaende/notenstueck-b.webp',ansehen:['E|Ein Notenstück aus dem Notenkasten eines Instruments. Am Ende steht ein dicker Doppelstrich.']},
 plaettchen:{name:'Klangplättchen',e:'🔩',bild:'img/gegenstaende/klangplaettchen.webp',ansehen:['E|Ein kleines Plättchen aus Stahl, das glänzt wie ein Spiegel. Es gehört in die Celesta.','P|Das ist das fehlende Klangplättchen! Pass gut darauf auf.']},
 notenblatt8:{name:'Achtes Notenblatt',e:'📜',bild:'img/gegenstaende/notenblatt.webp',ansehen:['E|Das achte Notenblatt, aus zwei Stücken zusammengesetzt.','P|Alle acht Blätter! Jetzt kann es losgehen.'],summen:{wenn:['tsch_blatt8']}},
 notenblatt7:{name:'Siebtes Notenblatt',e:'📜',bild:'img/gegenstaende/notenblatt.webp',ansehen:['E|Das siebte Notenblatt, aus zwei Stücken zusammengesetzt.','P|Sieben von acht! Es fehlt nur noch eins.'],summen:{wenn:['tsch_blatt7']}},
 notenblatt6:{name:'Sechstes Notenblatt',e:'📜',bild:'img/gegenstaende/notenblatt.webp',ansehen:['E|Das sechste Notenblatt, aus drei Stücken zusammengesetzt.','P|Sechs von acht! Es fehlen nur noch zwei.'],summen:{wenn:['tsch_blatt6']}},
 notenblatt5:{name:'Fünftes Notenblatt',e:'📜',bild:'img/gegenstaende/notenblatt.webp',ansehen:['E|Das fünfte Notenblatt, aus drei Stücken zusammengesetzt.','P|Schon das fünfte! Es fehlen nur noch drei.'],summen:{wenn:['tsch_blatt5']}},
 notenblatt4:{name:'Viertes Notenblatt',e:'📜',bild:'img/gegenstaende/notenblatt.webp',ansehen:['E|Das vierte Notenblatt, aus drei Stücken zusammengesetzt.','P|Vier Blätter! Die Hälfte ist geschafft.'],summen:{wenn:['tsch_blatt4']}},
 notenblatt2:{name:'Zweites Notenblatt',e:'📜',bild:'img/gegenstaende/notenblatt.webp',ansehen:['E|Das zweite Notenblatt, aus drei Stücken zusammengesetzt.','P|Drei Stücke, ein Blatt. Gut gemacht!'],summen:{wenn:['tsch_blatt2']}},
 notenblatt:{name:'Notenblatt',e:'📜',bild:'img/gegenstaende/notenblatt.webp',ansehen:['E|Das ganze Notenblatt. Die Noten laufen über die Risskante hinweg.','P|Wie das wohl klingt?'],summen:{wenn:['tsch_blatt1']}},
 schluessel:{name:'Schlüssel',e:'🔑',bild:'img/gegenstaende/schluessel.webp',ansehen:['E|Ein kleiner Schlüssel aus Messing. Er lag in der Schublade im Büro.']},
 karte:{name:'Stadtplan',e:'🗺️',bild:'img/gegenstaende/stadtplan.webp',knopf:'karte'} // eigener Knopf: nicht in der Tasche, nicht in der Hand
};

/* Pip ohne neue Handlung des Kindes: Er steigert die Hilfe nicht, sondern stupst freundlich. WELT.hinweis wählt, nie denselben zweimal hintereinander. */
const PIP_WARTE=['P|Ich glaube, du hast dich noch nicht überall umgesehen.','P|Mein Schnurrhaar sagt: Schau dich erst noch ein bisschen um.',
 'P|Ich denke noch nach. Tipp doch inzwischen mal etwas Neues an!','P|Hmm. Mir fällt erst wieder etwas ein, wenn du etwas Neues entdeckt hast.','P|Mäuse denken besser mit vollem Bauch. Und Kinder mit offenen Augen!',
 'P|Wer viel fragt, erfährt viel. Das sagt meine Oma immer.','P|Vielleicht hilft ein Blick in dein Notizbuch?','P|Mein Kopf ist gerade so leer wie meine Käsedose. Entdeck erst noch etwas!',
 'P|Manchmal hilft ein zweiter Blick. Oder ein ganz neuer Ort.']; // raumneutral: kein Satz setzt Menschen im Raum voraus

/* Tipp auf den Stadtplan in der Leiste in einem Raum ohne Ausgang zur Stadt (WELT.karteHier liefert null): Die Karte öffnet sich nur draußen.
   WELT.karteDrinnen wählt, nie denselben zweimal hintereinander; Pip spricht erst ab pip_da. Raumneutral, braucht eine Aufnahme, sobald ein Raum fertig ist. */
/* Sätze der Hand (WELT.ausloesen mit HAND_SAETZE): passt, wenn der Gegenstand in der Hand hier nicht passt; tasche, wenn ein Gegenstand aus der Tasche
   helfen würde, aber nicht in der Hand liegt (er wird nie von selbst benutzt). Nie derselbe zweimal hintereinander, Pip erst ab pip_da; nennen keinen Gegenstand. */
const HAND_SAETZE={
 passt:['E|Das passt hier nicht.','P|Damit kommen wir hier nicht weiter.','E|Hier hilft das nicht.','P|Hm, das gehört bestimmt woanders hin.'],
 tasche:['E|Vielleicht hilft etwas aus deiner Tasche.','P|Schau mal in deine Tasche. Da ist etwas, das hier helfen könnte.']};
const KARTE_DRINNEN=['E|Den Stadtplan brauchst du draußen. Geh erst vor die Tür.','P|Hier drinnen verlaufen wir uns nicht. Den Stadtplan brauchen wir erst draußen!',
 'E|Drinnen hilft der Stadtplan nicht weiter. Draußen auf der Straße schon.','P|Erst hinaus, dann aufklappen! So macht man das mit Stadtplänen.'];

/* Antworten auf einen Klick ohne Ort: kurz, freundlich, verraten nichts. WELT.leer wählt aus allgemein und dem Vorrat des Raums,
   nie dieselbe zweimal hintereinander; Pip spricht erst ab pip_da. Jede Zeile braucht eine Aufnahme, sobald ihr Raum fertig ist. */
const LEER={
 allgemein:[['E|Hier gibt es nichts. Nicht mal Mäuse.'],['P|Da ist nichts. Ich habe extra geschnuppert.'],['E|Du schaust ganz genau hin. Da ist wirklich nichts.'],
  ['P|Leer. Nicht mal ein Krümel.'],['E|Nur Luft. Sehr schöne Luft, aber eben nur Luft.'],['P|Wäre da etwas, hätte ich es längst gefressen. Äh, gefunden!']],
 markt:[['E|Eine Schneeflocke landet auf deiner Nase.'],['P|Hier duftet es nach Zimt und Zucker. Mein Magen knurrt!'],['E|In der Ferne klingeln die Glöckchen eines Schlittens.'],
  ['E|Ein Hund schnuppert an deinem Schuh und trottet weiter.'],['P|So viele Leute! Pass auf, dass dir keiner auf den Schwanz tritt. Äh, auf die Füße!']],
 foyer:[['E|Über dir funkelt der Kronleuchter.'],['P|Im Theater flüstert man. Ich flüstere sogar beim Niesen.'],['E|Der rote Teppich ist ganz weich.'],
  ['E|Deine Schritte hallen leise durch das Foyer.'],['P|Hier habe ich mal einen ganzen Keks gefunden. Heute leider nicht.']],
 buero:[['E|Papier, Papier und noch mehr Papier.'],['P|Hier riecht es nach Tinte und Staub. Hatschi!'],['E|Ein Stuhl knarrt, obwohl niemand darauf sitzt. Seltsam.'],
  ['P|Ordnung ist hier wohl ein Fremdwort. Gefällt mir!']],
 arbeitszimmer:[['E|Die Dielen knarren leise unter deinen Füßen.'],['P|Still, hier wird komponiert!'],['E|Es riecht nach Tinte und ein bisschen nach Tee.'],
  ['P|Hier klingt sogar die Stille ein bisschen nach Musik.']],
 buchladen:[['E|Irgendwo raschelt eine Buchseite.'],['P|So viele Bücher! Eins davon würde ich gern anknabbern.'],['E|Staub tanzt im Licht der Lampe.'],
  ['P|Ich dachte kurz, da sitzt eine Katze. Zum Glück war es nur ein Schatten!']],
 plakatwand:[['E|An der Hauswand glitzert der Reif.'],['P|Die Laterne ist schön warm. Hier bleibe ich stehen.'],['E|Der geschnitzte Rahmen trägt eine kleine Haube aus Schnee.'],['E|Die Bretter der Wand sind blassgrün gestrichen.']],
 theater_aussen:[['E|Die Laternen werfen gelbes Licht auf den Schnee.'],['P|Brr, ist das kalt! Meine Pfoten frieren.'],['E|Eine Kutsche rattert über das Pflaster.'],
  ['P|Ich baue mir eine Schneemaus. Na ja, eine sehr kleine.']],
 ballettsaal:[['E|Die Papierschneeflocken drehen sich leise an ihren Fäden.'],['P|Im Spiegel sehe ich zwei Pips. Einer reicht eigentlich!'],['E|Es riecht nach Kolophonium, dem Harz für die Schuhsohlen.'],
  ['E|Der Boden ist glatt getanzt.']],
 zuschauerraum:[['E|Die leeren Sitze warten auf die Gäste.'],['P|Hier ist es so still, ich höre mein eigenes Herz.'],['E|Der Teppich im Mittelgang dämpft jeden Schritt.'],
  ['E|Goldene Verzierungen glänzen an den Rängen.']],
 orchestergraben:[['E|Ein Notenständer quietscht leise.'],['P|So viele Stühle! Und keiner ist für eine Maus.'],['E|Über dir leuchten die Lampen am Rand der Bühne.'],
  ['E|Es riecht nach Holz und Kolophonium für die Geigenbögen.']],
 kaffeehaus_aussen:[['E|Aus der Tür duftet es nach gerösteten Bohnen.'],['P|Mein Bauch knurrt schon wieder.'],['E|Ein Schlitten fährt vorbei.'],['E|Die Laterne wirft gelbes Licht in den Schnee.']],
 kaffeehaus:[['E|Tassen klirren leise.'],['P|Kaffee ist nichts für Mäuse. Aber die Kekse dazu!'],['E|Jemand blättert in einer Zeitung.'],['E|Der Kaffeeröster brummt.']],
 teestube:[['E|Die Papierlaternen schaukeln sacht.'],['P|Hier ist es so still, ich flüstere lieber.'],['E|Der Samowar summt leise.'],['E|Auf dem Paravent fliegen gemalte Vögel.']],
 hafen:[['E|Der Wind pfeift über den Kai.'],['P|Meine Schnurrhaare sind ganz steif vor Kälte.'],['E|Eisschollen treiben auf dem Wasser.'],['E|Eine Möwe schreit.']],
 instrumentenbauer_aussen:[['E|Die Glocke über der Tür klingelt im Wind.'],['P|Hier wohnt bestimmt jemand Musikalisches.'],['E|Schnee fällt auf die Fensterläden.'],['E|Drinnen klingt eine Saite.']],
 probebuehne:[['E|Die Lampen am Bühnenrand werfen warmes Licht auf die Bretter.'],['P|So viel Stroh! Da könnte ich glatt ein Nickerchen machen.'],['E|Ein Vorhang aus rotem Samt bewegt sich leise.'],['E|Auf dem Boden liegen zerknüllte Papierkugeln.']],
 loge:[['E|Die Gäste unten im Parkett tuscheln leise.'],['P|Von hier oben sieht man die ganze Bühne.'],['E|Der türkisblaue Samt der Brüstung ist ganz weich.'],['E|Die Lichter der Ränge glitzern wie Sterne.']],
 kulissenlager:[['E|Von der Decke hängen Seile mit Rollen.'],['P|Hier riecht es nach Farbe und alten Kulissen.'],['E|Irgendwo knarrt eine Leiter.'],['E|Staub tanzt im Licht der Lampen.']],
 instrumentenbauer:[['E|Es riecht nach Holz und Leim.'],['P|Hobelspäne! Daraus baue ich mir ein Bett.'],['E|Eine Saite schwingt leise nach.'],['E|Die Lampen werfen warmes Licht auf die Geigen.']],
 suesswaren_aussen:[['E|Die Glocke über der Tür bimmelt im Wind.'],['P|Hier riecht sogar der Schnee nach Zucker.'],['E|Ein Junge drückt die Nase an die Scheibe.'],
  ['E|Die Kuppeln der Kirche glänzen golden.']],
 suesswaren:[['E|Bonbongläser glitzern in allen Farben.'],['P|Nur ein Krümel, bitte! Nur ein ganz kleiner!'],['E|Die Waage auf dem Ladentisch wippt ein wenig.'],
  ['E|Über dir schaukeln Papiersterne.']],
 buehnenbau_aussen:[['E|Frischer Schnee knirscht unter deinen Schuhen.'],['P|Hier riecht es nach Holz und Farbe.'],['E|Aus der Werkstatt klingt leises Klopfen.'],
  ['E|Ein Pinsel ist im Farbeimer eingefroren.']],
 buehnenbau:[['E|Sägespäne liegen auf dem Boden.'],['P|Vorsicht, nasse Farbe! Meine Pfoten sind schon grün.'],['E|Eine Lampe schaukelt leise an ihrer Kette.'],
  ['E|Es riecht nach Leim und frischem Holz.']],
 buchladen_aussen:[['E|Der Schnee knirscht unter deinen Schuhen.'],['P|Meine Schnurrhaare sind steif gefroren. Wie kleine Eiszapfen!'],['E|Ein Kind zieht einen Schlitten vorbei und winkt dir zu.'],
  ['E|Aus einem Schornstein steigt Rauch in den Abendhimmel.']]
};

/* Katalog: Melodien (Noten als [Ton, Dauer in Achteln], füllen ganze Takte), Wissen für das Notizbuch, offene Fragen.
   Noten: Tonhöhen an den früheren Schellack-Ausschnitten (audio/nk/<id>.mp3, bleiben für die alte Reise) gemessen (Spektrum, Einsätze) und mit der Partitur verglichen
   (IMSLP, Jurgenson-Partitur und Klavierauszug Tanejew). Das Format kennt keine Pausen, Sechzehntel und Triolen, daher vereinfacht:
   - marsch: aus der Aufnahme und der Partitur belegt (G-Dur, Takt 1–2, Oberstimme; Ausschnitt 2,3–5,6 s). Achtel mit Achtelpause
     als Viertel, die Achteltriole d-d-d als ein Viertel d. Seit K24 vier Takte (Blatt 2 hat drei Stücke): Takt 3–4 wiederholen in der Melodiestimme
     (Klarinette 1, Trompete 1) Takt 1–2 (Abschrift der Klangwerkstatt, klang/stuecke/marsch.json, Form A Thema Bläser Takt 1–4); der letzte Ton (1,75 Viertel) als Halbe.
   - walzer: aus der Aufnahme und der Partitur belegt (D-Dur, Hornthema nach der Harfenkadenz; Ausschnitt 27,4–30 s, danach endet er).
     Klingt eine Oktave tiefer (a3 d4 fis4 | g4 | fis4), hier eine Oktave höher notiert; die Sechzehntel fis vor Takt 3 auf die Eins gelegt.
   - zuckerfee: aus der Aufnahme und der Partitur belegt (e-Moll, Celesta, Takt 5–6; Ausschnitt 4,7–8,4 s). Klingt eine Oktave höher,
     hier eine Oktave tiefer notiert. Original 2/4 mit Sechzehnteln, hier mit doppelten Notenwerten als 2/2; die Achtelpause am
     Taktanfang fehlt, die drei d (Sechzehntel, Sechzehntel, Achtel) stehen als ein d, das als Schlusston um die fehlende Pause
     länger gehalten wird.
   Klänge (seit K22): ausschnitt und summen zeigen auf die Fassungen der Klangwerkstatt (audio/stuecke/, eigene Abschrift derselben Partitur, Takte im Dateinamen,
   Herkunft in docs/medien.md); die gemessenen Takte liegen in diesen Takten. Die Tests prüfen, dass ausschnitt die gehörte (gehoertAls) und summen die Summen-Fassung ist
   und jede genannte Datei vorhanden ist. Walzer (Orchester, Klavier) und Zuckerfee (Orchester, Klavier) beginnen mit vier Takten Einleitung, Spieluhr und Summen sofort. */
/* Klangfassungen einer Melodie (klang): orchester, klavier, spieluhr, summen mit ihren Takten im Dateinamen, unter audio/stuecke/<melodie>/.
   Ein Hören-Ort spielt klang[fassung] (Standard orchester), das Notenpult summen und klavier.
   Ganze Stücke nur im Finale, das Orchester nur bei Proben, Klänge gehören an ihren Ort (Entwurf Klangwerkstatt, Auftraggeber 16.12.2026): Die Orchesterfassung
   bleibt in klang, in Akt 1 spielt sie kein Ort. gehoertAls ist die Fassung des Hören-Orts, an dem das Kind die Melodie hört; ausschnitt ist ihr Weg (ohne audio/
   und .mp3, aus klang abgeleitet) und dient der Ansicht nur als Rückfallklang, wenn eine Datei nicht lädt. Das Notizbuch gibt ausschnitt nicht weiter: dort
   gibt es nur das Summen und die gesammelten Melodieinstrumente. */
const gehoert=m=>({...m,ausschnitt:m.klang[m.gehoertAls].slice('audio/'.length,-'.mp3'.length)});
const klang=(m,fassungen)=>Object.fromEntries(Object.entries(fassungen).map(([f,takte])=>[f,'audio/stuecke/'+m+'/'+m+'-'+f+'-'+takte+'.mp3'])); // {Fassung:'Takte'} → audio/stuecke/<melodie>/<melodie>-<fassung>-<takte>.mp3; die Fassungen eines Stücks sind verschieden (Akt 3: floete-pizzicato, klarinette, hafen)
const KATALOG={
 melodien:{
  marsch:gehoert({name:'Marsch',fundort:'vom Weihnachtsmarkt',gehoertAls:'drehorgel',summen:'stuecke/marsch/marsch-summen-1-16',klang:klang('marsch',{orchester:'1-16',klavier:'1-16',spieluhr:'1-16',summen:'1-16',drehorgel:'1-16'}),takt:'4/4',noten:[['d5',2],['d5',2],['e5',2],['e5',2],['f#5',2],['d5',2],['e5',4],['d5',2],['d5',2],['e5',2],['e5',2],['f#5',2],['d5',2],['e5',4]],aehnlich:[]}),
  walzer:gehoert({name:'Blumenwalzer',fundort:'aus der Spieluhr',gehoertAls:'spieluhr',summen:'stuecke/walzer/walzer-summen-38-60',klang:klang('walzer',{orchester:'34-60',klavier:'34-60',spieluhr:'38-60',summen:'38-60'}),takt:'3/4',noten:[['a4',2],['d5',2],['f#5',2],['g5',6],['f#5',6]],aehnlich:['zuckerfee']}),
  zuckerfee:gehoert({name:'Tanz der Zuckerfee',fundort:'aus der Musikdose',gehoertAls:'spieluhr',summen:'stuecke/zuckerfee/zuckerfee-summen-5-16',klang:klang('zuckerfee',{orchester:'1-16',klavier:'1-16',spieluhr:'5-16',summen:'5-16'}),takt:'2/2',noten:[['g5',1],['e5',1],['g5',2],['f#5',2],['d#5',2],['e5',2],['d5',6]],aehnlich:['walzer']}),
  /* Akt 2. Ouvertüre: Vorschlag der Klangwerkstatt, Violinen I, Takte 1–8, 2/4, B-Dur, Dauern in Achteln; gehört nur bei der Probe (keine Ortsfassung außerhalb
     einer Probe, darum kein gehoertAls); ausschnitt (Rückfall) ist die Probe der Streicher. */
  ouverture:{name:'Ouvertüre',fundort:'aus dem Orchestergraben',ausschnitt:'stuecke/ouverture/ouverture-streicher-1-32',summen:'stuecke/ouverture/ouverture-summen-1-32',
   klang:klang('ouverture',{orchester:'1-32',klavier:'1-32',summen:'1-32',streicher:'1-32'}),takt:'2/4',
   noten:[['bb4',2],['eb5',2],['c5',1],['g5',1],['f5',1],['bb4',1],['eb5',1],['d5',1],['c5',1],['bb4',1],['d5',2],['c5',2],['bb4',2],['eb5',2],['c5',1],['g5',1],['f5',1],['bb5',1],['g5',1],['f5',1],['eb5',1],['d5',1],['c5',1],['d5',1],['bb4',2]],aehnlich:[]},
  /* Tanz der Rohrflöten: Vorschlag der Klangwerkstatt (Flöten-Oberstimme), davon die Takte 3–6 der Partitur; wie bei der Zuckerfee mit doppelten Notenwerten als 2/2
     und eine Oktave tiefer notiert, als es klingt (so bleibt das Notenbild bis c6, und Glockenspiel und Kontrabass liegen in ihrem Umfang). Gehört nur bei der Probe. */
  /* Akt 3: Noten und Klänge der Klangwerkstatt (Abgabe Akt 3, Dateien unter audio/stuecke/<melodie>/, Zeiten in zeiten.json). Alle Töne klingend, keine Pausen (der Note davor
     zugeschlagen); Note i gehört zum Eintrag melodie[i] jeder Datei in zeiten.json (Mittippen, mitlaufende Marke).
     Chinesischer Tanz (Blatt 5): Flöte 1, Takte 3–4 (B-Dur, im Stück 4/4), sieben Töne, in doppelten Notenwerten als 2/2 notiert (wie die Zuckerfee; so füllen sie vier Takte und tragen drei Stücke von Blatt 5; die betonten Zählzeiten 1 und 3 sind die Taktanfänge): nur der erste Durchgang hat Zeiten (die Melodie kommt im Stück viermal; eine zweite Hälfte
     hätte keine mitlaufende Marke). Auftaktlauf (Septole) und Quintolen-Abgang weggelassen, die Pause nach dem g dem Ton zugeschlagen; die ersten sechs Töne stehen eine Oktave tiefer
     (bb5 bis f5), damit das Notenbild bis c6 reicht. Ortsfassung der Teestube ist die Solofassung floete (nur die Flöte; die Mischung floete-pizzicato spielt dort nicht, wo eine einzelne Figur spielt). Hörurteil des Auftraggebers: Wo eine Figur spielt, klingt nur ihr Instrument (SOLO_FASSUNGEN in pruefung.js).
     Arabischer Tanz (Blatt 6): Violinen I, Takte 14–21 der Suite (g-Moll, 3/4 in doppelten Notenwerten statt 3/8), 14 Töne; das g4 ist über die Takte 19–21 gebunden (die Katalogdauer kennt höchstens 8, darum ist es auf 8 gekürzt: sieben Takte statt acht). Gehört beim Musiker mit der Klarinette.
     Trepak (Blatt 7 in Akt 4, hier nur Hören-Ort): Violinen I, Takte 1–2 (G-Dur, 2/2 in doppelten Notenwerten statt 2/4 mit Sechzehnteln), 9 Töne; die Walze der Drehorgel spielt ihn, der Pianist am Klavier.
     Spanischer Tanz (Schokolade, kein Blatt): Thema, Klavierauszug Tanejew S. 112, Takte 5–8 (Es-Dur, 3/4, 13 Töne); im Stück setzt das Thema erst in Takt 5 des Ausschnitts ein (Takte 1–4 der Fassungen:
     Begleitung, Melodie in zeiten.json ab etwa 4,5 s). Das erste f5 trägt die Pause des Auftakts (der Takt ist sonst nicht voll). hafen = Trompete, gezupfte Begleitung, Kastagnetten (der Matrose hat im Bild eine Gitarre);
     klavier für den Ballettsaal. Kein Summen. */
  trepak:gehoert({name:'Trepak',fundort:'vom Weihnachtsmarkt',gehoertAls:'drehorgel',summen:'stuecke/trepak/trepak-summen-1-48',
   klang:klang('trepak',{drehorgel:'1-48',klavier:'1-48',orchester:'1-48',summen:'1-48'}),takt:'2/2',
   noten:[['g5',2],['g5',1],['f#5',1],['g5',2],['g5',2],['e5',2],['d5',2],['c5',2],['e5',2]],aehnlich:[]}),
  chinesisch:gehoert({name:'Chinesischer Tanz',fundort:'aus der Teestube',gehoertAls:'floete',summen:'stuecke/chinesisch/chinesisch-summen-2-16',
   klang:klang('chinesisch',{floete:'2-16',klavier:'1-16',orchester:'1-16',summen:'2-16'}),takt:'2/2',
   noten:[['bb5',4],['a5',2],['g5',2],['f5',8],['g5',4],['f5',8],['bb4',4]],aehnlich:['rohrfloeten']}),
  arabisch:gehoert({name:'Arabischer Tanz',fundort:'aus dem Kaffeehaus',gehoertAls:'klarinette',summen:'stuecke/arabisch/arabisch-summen-5-32',
   klang:klang('arabisch',{klavier:'5-32',orchester:'5-32',summen:'5-32',klarinette:'5-32'}),takt:'3/4',
   noten:[['bb4',4],['c5',2],['d5',2],['d5',4],['d5',3],['c5',1],['d5',2],['c5',2],['bb4',4],['c5',4],['d5',2],['bb4',2],['a4',2],['g4',8]],aehnlich:['chinesisch']}),
  spanisch:gehoert({name:'Spanischer Tanz',fundort:'vom Hafen',gehoertAls:'hafen',ohneBlatt:true,
   klang:klang('spanisch',{hafen:'5-28',klavier:'1-28'}),takt:'3/4',
   noten:[['f5',8],['eb5',1],['d5',1],['c#5',1],['d5',1],['eb5',2],['g5',3],['eb5',1],['bb4',2],['g4',1],['g4',1],['g4',1],['bb4',1]],aehnlich:[]}),
  /* Schneeflockenwalzer: kein Blatt, nur Stimmung (der Bühnenbauer zupft ihn zum verschneiten Wald). leggiero-Thema, Klavierauszug Tanejew
     S. 77, Takte 37–44 der Nr. 9, e-Moll; in doppelten Notenwerten als 3/2 notiert (im Original 3/4 mit Sechzehnteln). Kontrabass: lage -2 (e2 bis g3).
     Pausen sind dem Ton davor zugeschlagen. Kein Klang und kein Ausschnitt: nur das Vorspiel aus Einzeltönen. */
  schneeflocken:{name:'Schneeflockenwalzer',fundort:'aus der Werkstatt des Bühnenbauers',ohneBlatt:true,takt:'3/2',
   noten:[['g5',2],['g5',1],['e5',1],['g5',6],['f#5',1],['c#5',1],['f#5',6],['e5',1],['c5',1],['e5',6],['e5',1],['b4',1],['e5',6],['c5',1],['a#4',1],['c5',6],['b4',1],['g4',1],['b4',6],['g4',1],['e4',1],['g4',6],['g4',1],['e4',1],['g4',6],['g4',1],['e4',1],['g4',6],['g4',1],['e4',1],['g4',6],['g4',1],['e4',1],['b4',12]],aehnlich:[]},
  rohrfloeten:{name:'Tanz der Rohrflöten',fundort:'aus dem Orchestergraben',ausschnitt:'stuecke/rohrfloeten/rohrfloeten-floeten-3-18',summen:'stuecke/rohrfloeten/rohrfloeten-summen-3-18',
   klang:klang('rohrfloeten',{orchester:'1-18',klavier:'1-18',summen:'3-18',floeten:'3-18'}),takt:'2/2',
   noten:[['d4',1],['c#4',1],['d4',1],['c#4',1],['d4',2],['c#4',2],['e4',2],['d4',2],['f#5',4],['g5',1],['f#5',1],['g5',1],['f#5',1],['e5',1],['d5',1],['a4',1],['f#4',1],['d4',4],['c#5',4]],aehnlich:[]}},
 instrumente:{
  triangel:{name:'Triangel',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/triangel.webp',klang:'audio/instr/triangel.mp3',text:'Die Triangel ist ein Stahlstab, der zu einem Dreieck gebogen ist. Man schlägt sie mit einem kleinen Metallstab an, dann klingt sie hell und lang.'},
  tamburin:{name:'Tamburin',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/tamburin.webp',klang:'audio/instr/tamburin.mp3',text:'Das Tamburin ist ein Rahmen mit einem Fell und kleinen Metallplättchen, den Schellen. Man schüttelt es oder schlägt mit der Hand darauf.'},
  kleinetrommel:{name:'Kleine Trommel',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/kleine-trommel.webp',klang:'audio/instr/kleinetrommel.mp3',text:'Die kleine Trommel hat zwei Felle. Unten liegen Drahtsaiten, die beim Schlagen mitrasseln. Darum klingt sie hell und knackig.'},
  becken:{name:'Becken',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/becken.webp',klang:'audio/instr/becken.mp3',text:'Becken sind zwei runde Metallscheiben. Schlägt man sie gegeneinander, klingt es hell und zischend.'},
  /* Melodieinstrumente: lage ist der Oktavversatz gegen die Noten des Katalogs (a4 bis g5), umfang der Tonraum, den das Spiel nutzt.
     Querflöte (schenkt der Drehorgelspieler): c4 bis c7, im Spiel wie notiert (Vorschlag der Klangwerkstatt). Klavier: 88 Tasten, a0 bis c8; es bleibt bei Tschaikowski (ort). */
  glockenspiel:{name:'Glockenspiel',familie:'Schlagwerk',art:'melodie',lage:1,umfang:['c5','c7'],bild:'img/instrumente/glockenspiel.webp',klang:'audio/instr/glockenspiel.mp3',text:'Das Glockenspiel hat Metallplatten in einer Reihe. Man schlägt sie mit kleinen Schlägeln an. Lange Platten klingen tief, kurze hoch.'},
  kontrabass:{name:'Kontrabass',familie:'Streicher',art:'melodie',lage:-2,umfang:['e1','c4'],gross:true,bild:'img/instrumente/kontrabass.webp',klang:'audio/instr/kontrabass.mp3',text:'Der Kontrabass ist das größte Streichinstrument im Orchester. Er ist etwa so groß wie ein Erwachsener und klingt sehr tief.'},
  floete:{name:'Querflöte',familie:'Holzbläser',art:'melodie',lage:0,umfang:['c4','c7'],bild:'img/instrumente/floete.webp',klang:'audio/instr/floete.mp3',text:'Die Querflöte hält man quer vor den Mund und bläst über ein Loch, wie über den Rand einer Flasche. Sie ist heute meist aus Metall, gehört aber zu den Holzbläsern. Sie klingt hell und weich.'},
  harfe:{name:'Harfe',familie:'Streicher',art:'melodie',lage:0,umfang:['g3','c7'],bild:'img/instrumente/harfe.webp',klang:'audio/instr/harfe.mp3',text:'Die Harfe hat viele Saiten, die man mit den Fingern zupft. Lange Saiten klingen tief, kurze hoch. Ihr Klang ist weich und schwingt lange nach.'},
  celesta:{name:'Celesta',familie:'Tasteninstrumente',art:'melodie',lage:1,umfang:['c5','c7'],ort:'instrumentenbauer.celesta',bild:'img/instrumente/celesta.webp',klang:'audio/instr/celesta.mp3',text:'Die Celesta sieht aus wie ein kleines Klavier. Hämmerchen schlagen auf Klangplättchen aus Stahl, darum klingt sie zart wie Glas.'},
  klavier:{name:'Klavier',familie:'Tasteninstrumente',art:'melodie',lage:0,umfang:['a0','c8'],ort:'arbeitszimmer.klavier',text:'Das Klavier hat 88 Tasten. Drückt man eine Taste, schlägt ein kleiner Hammer auf eine Saite.'}},
 wissen:{
  anfang:{text:'Pjotr Iljitsch Tschaikowski hat die Musik zum Ballett Der Nussknacker geschrieben. Im Deutschen sagt man oft Peter Tschaikowski. Kurz vor der ersten Aufführung sind seine Notenblätter verschwunden. Zuletzt hatte er sie auf dem Weihnachtsmarkt. Alles Neue, das du findest, zeigst du ihm.'},
  jahr1892:{text:'Im Theaterbüro hängt ein Kalender. Es ist das Jahr 1892.'},
  lebenslauf:{text:'Pjotr Iljitsch Tschaikowski (im Deutschen oft Peter) wurde 1840 in Wotkinsk geboren. Er ist ein russischer Komponist. Als Kind hörte er ein Orchestrion, eine große mechanische Orgel. Er schrieb die Ballette Schwanensee und Dornröschen.'},
  hoffmann:{text:'Das Märchen „Nussknacker und Mausekönig“ schrieb E. T. A. Hoffmann im Jahr 1816.'},
  ballett:{text:'Das Ballett Der Nussknacker erzählt Hoffmanns Märchen so, wie der Franzose Alexandre Dumas es nacherzählt hat.'},
  delibes:{zusatz:true,text:'„Coppélia“ ist ein Ballett des französischen Komponisten Léo Delibes. In Sankt Petersburg wurde es seit 1884 getanzt. Tschaikowski schätzte die Ballettmusik von Delibes sehr: Über dessen Ballett „Sylvia“ schrieb er 1877 begeistert an einen Freund.'},
  mariinski:{text:'Das Mariinski-Theater in Sankt Petersburg wurde 1860 eröffnet. Dort wird der Nussknacker zum ersten Mal aufgeführt, ein Ballett in zwei Akten mit Musik von Tschaikowski. Ein Ballett ist eine Geschichte, die getanzt wird, zur Musik eines Orchesters.'},
  auftrag:{text:'Der Leiter der kaiserlichen Theater in Sankt Petersburg bat Tschaikowski um das Ballett Der Nussknacker. 1891 begann Tschaikowski mit der Musik. Das Ballett wird im Mariinski-Theater aufgeführt.'},
  garderobe:{text:'Im Theater geben die Gäste ihre Mäntel an der Garderobe ab. So müssen sie die dicken Wintersachen nicht mit auf ihren Platz nehmen.',zusatz:true},
  spitzenschuhe:{text:'Ballerinas tanzen auf den Zehenspitzen. Dafür ist die Spitze ihrer Schuhe innen hart: Sie besteht aus Schichten von Stoff, Papier und Leim.',zusatz:true},
  buehne:{text:'Hinter der Bühne arbeiten viele Menschen, die das Publikum nie sieht, zum Beispiel Bühnenbauer und Menschen für Licht und Kostüme.',zusatz:true},
  orchestergraben:{text:'Das Orchester sitzt im Theater nicht auf der Bühne, sondern in einem tiefer liegenden Raum davor, dem Orchestergraben.',zusatz:true},
  beschreiben:{text:'Musik beschreibt man mit drei Wortpaaren: schnell oder langsam, laut oder leise, hoch oder tief.'},
  ouverture:{text:'Die Ouvertüre ist das Stück ganz am Anfang des Balletts, bevor der Vorhang aufgeht. Sie klingt hell und leicht, denn die tiefsten Streicher, die Celli und die Kontrabässe, haben Pause.'},
  marzipan:{text:'Marzipan macht man aus gemahlenen Mandeln und Zucker. Man kann es formen und bemalen wie Knete.',zusatz:true},
  tipp_beschreiben:{text:'Ein Nussknacker im Süßwarenladen hat verraten: Sag in Gedanken, was du hörst, schnell oder langsam, laut oder leise, hoch oder tief.',tipp:true},
  kulissen:{text:'Im Theater hängen viele Kulissen an Seilen über der Bühne. So kann man sie schnell herablassen und wieder hochziehen.',zusatz:true},
  petipa:{text:'Die Tänze im Nussknacker hat Lew Iwanow einstudiert, weil Ballettmeister Marius Petipa krank war. So steht es in vielen Berichten; manche zweifeln daran.',zusatz:true},
  blatt6:{text:'Auf dem sechsten Notenblatt steht der Arabische Tanz. Er ist langsam und geheimnisvoll: Die Streicher spielen gedämpft, darüber seufzen die Holzbläser. Im Ballett steht er für den Kaffee.'},
  familien:{text:'Ein Orchester besteht aus vier Familien: den Streichern, den Holzbläsern, den Blechbläsern und dem Schlagwerk. Streicher streicht oder zupft man, Holz- und Blechbläser bläst man, das Schlagwerk schlägt man. Dazu kommen Instrumente wie die Harfe und die Celesta.'},
  sitzordnung:{text:'Im Orchester hat jede Familie meistens ihren Platz: Die Streicher sitzen vorn beim Dirigenten, dahinter die Holzbläser, dahinter die Blechbläser, und ganz hinten das Schlagwerk. Die leisen Instrumente sitzen vorn, die lauten hinten, damit sie die leisen nicht übertönen.'},
  blatt7:{text:'Auf dem siebten Notenblatt steht der Trepak, ein russischer Tanz. Er ist schnell, laut und stampfend, und am Schluss wird er immer schneller. In vielen Aufführungen tanzen dazu Zuckerstangen.'},
  blatt8:{text:'Auf dem achten Notenblatt steht der Tanz der Zuckerfee. Er klingt zart und geheimnisvoll, wie kleine Glöckchen, denn die Celesta spielt die Melodie.'},
  probebuehne:{text:'Auf einer Probebühne üben die Künstler, bevor sie auf der großen Bühne stehen. Dort steht oft schon das Bühnenbild, damit alle den Platz kennen.',zusatz:true},
  lager:{text:'Im Kulissenlager warten die alten Kulissen eines Theaters, bis man sie wieder braucht. Sie hängen oft an Seilen und lassen sich schnell wechseln.',zusatz:true},
  urauffuehrung:{text:'Der Nussknacker wurde am 18. Dezember 1892 im Mariinski-Theater in Sankt Petersburg zum ersten Mal aufgeführt. Heute führt man es vielerorts zur Weihnachtszeit auf.'},
  akt4:{text:'Akt 4 ist geschafft: Alle acht Blätter lagen auf Tschaikowskis Pult, die Celesta klingt wieder, und der Nussknacker wurde aufgeführt. Du kennst die Familien des Orchesters und ihre Plätze und hast viele Tänze, Instrumente und Geschichten kennengelernt.'},
  celesta_bau:{text:'Die Celesta sieht aus wie ein kleines Klavier. Drückt man eine Taste, schlägt ein Hämmerchen auf ein Klangplättchen aus Stahl, das über einem Holzkästchen liegt. Lange Plättchen klingen tiefer, kurze höher. So klingt sie zart wie Glas.'},
  akt3:{text:'Akt 3 ist geschafft: Sechs Blätter liegen auf Tschaikowskis Pult. Du kennst die Tänze aus fernen Ländern, kannst Klangfarben unterscheiden und weißt, wie die Celesta gebaut ist. Die Celesta bleibt bis zur Aufführung ein Geheimnis.'},
  blatt5:{text:'Auf dem fünften Notenblatt steht der Chinesische Tanz. Hoch und hüpfend spielen die Flöten die Melodie, und unten tupfen die Fagotte immer dasselbe Muster.'},
  taenze_zugeordnet:{text:'Jeder Tanz im Reich der Süßigkeiten steht für ein Land: Der Trepak für Russland, der Chinesische Tanz für China, der Arabische Tanz für Arabien und der Spanische Tanz für Spanien.'},
  taenze_laender:{text:'Im Reich der Süßigkeiten steht jeder Tanz für eine Köstlichkeit aus einem fernen Land. Diese Länder hat sich Tschaikowski in seiner Musik ausgedacht, wie in einem Märchen.'},
  kaffee_herkunft:{text:'Kaffee kommt ursprünglich aus Afrika und Arabien. Im Ballett steht der Arabische Tanz für den Kaffee.'},
  tee_herkunft:{text:'Tee kam aus China auf einem langen Weg über Land, mit Karawanen. Im Ballett steht der Chinesische Tanz für den Tee.'},
  kakao:{text:'Aus Kakaobohnen macht man Schokolade. Im Ballett steht der Spanische Tanz für die Schokolade.'},
  newa_eis:{text:'Die Newa in Sankt Petersburg friert jeden Winter zu, etwa von Anfang Dezember bis Anfang April. Dann kann kein Schiff mehr fahren.',zusatz:true},
  cafe_dominique:{text:'Das Café Dominique am Newski-Prospekt gab es seit 1841. Dort trafen sich die Schachspieler der Stadt.',zusatz:true},
  samowar:{text:'Im Samowar, einem großen Kessel aus Metall, wird Wasser für den Tee den ganzen Tag heiß gehalten.',zusatz:true},
  schiff:{text:'Segelschiffe brauchten Wind. Darum waren sie oft wochenlang unterwegs, bis sie ihren Hafen erreichten.',zusatz:true},
  harfe_saiten:{text:'Eine große Konzertharfe hat 47 Saiten. Lange Saiten klingen tief, kurze hoch.',zusatz:true},
  geigenholz:{text:'Geigen baut man oft aus zwei Hölzern: Fichte für die Decke und Ahorn für Boden und Zargen.',zusatz:true},
  kolophonium:{text:'Kolophonium ist ein Harz. Tänzerinnen und Tänzer reiben ihre Schuhsohlen damit ein, dann rutschen sie auf dem glatten Boden nicht.',zusatz:true},
  raenge:{text:'Im Zuschauerraum liegen die Plätze in mehreren Rängen übereinander, damit alle Gäste gut auf die Bühne sehen.',zusatz:true},
  schneeflocken:{text:'In vielen Aufführungen rieselt beim Tanz der Schneeflocken Schnee aus Papier auf die Bühne.',zusatz:true},
  striezelmarkt:{text:'Der Dresdner Striezelmarkt ist einer der ältesten Weihnachtsmärkte in Deutschland. Schon im Jahr 1434 wird er in alten Schriften erwähnt.',zusatz:true},
  spieluhr:{text:'In einer Spieluhr dreht sich eine Walze mit kleinen Stiften. Die Stifte zupfen die dünnen Metallzinken eines Kamms, und so entsteht die Melodie.',zusatz:true},
  hoffmann_vielseitig:{text:'E. T. A. Hoffmann war nicht nur Schriftsteller. Er arbeitete als Richter, hat Musik komponiert und gezeichnet.',zusatz:true},
  tipp_fragen:{text:'Ein kleiner Nussknacker vor dem Theater hat verraten: Menschen wissen oft mehr, als sie von selbst erzählen.',tipp:true},
  tipp_musik:{text:'Ein kleiner Nussknacker im Arbeitszimmer hat verraten: Wer Musik gut erkennen will, muss sie vorher gehört haben.',tipp:true},
  tipp_gehilfe:{text:'Der Drehorgelspieler hat erzählt: Tschaikowskis Gehilfe kann sich keine Zahlen merken. Für seine Schlösser nimmt er Zahlen, die er im Raum vor Augen hat.',tipp:true},
  handlung1:{text:'Die Geschichte, erster Teil: Am Weihnachtsabend schenkt der Pate Droßelmeier dem Mädchen einen Nussknacker. Um Mitternacht kämpft der Nussknacker gegen den Mäusekönig. Im Ballett wird er danach ein Prinz und reist mit dem Mädchen durch einen verschneiten Wald. Bei Hoffmann heißt das Mädchen Marie, im Ballett Clara.'},
  akt1:{text:'Akt 1 geschafft! Der Nussknacker ist ein Ballett in zwei Akten mit Musik von Tschaikowski, nach dem Märchen von E. T. A. Hoffmann. Auf dem Pult liegen wieder zwei Blätter: der Blumenwalzer und der Marsch.'},
  akt2:{text:'Akt 2 ist geschafft: Vier Blätter liegen auf Tschaikowskis Pult. Musik beschreibt man mit schnell oder langsam, laut oder leise, hoch oder tief, und du kennst die ganze Geschichte des Balletts. Im Hafen wird eine Kiste aus Paris erwartet.'},
  blatt4:{text:'Auf dem vierten Notenblatt steht der Tanz der Rohrflöten. Drei Flöten spielen die Melodie, hell und hüpfend.'},
  handlung2:{text:'Die zweite Hälfte der Geschichte: Nach dem Schneewald kommen Clara und der Prinz ins Reich der Süßigkeiten. Die Fee empfängt sie in ihrem Schloss, es gibt ein Fest mit Tänzen aus aller Welt, und zum Schluss tanzen die Blumen einen Walzer. Am Ende ist Clara wieder zu Hause; jede Aufführung zeigt das ein wenig anders.'},
  suessigkeiten:{text:'Im Reich der Süßigkeiten tanzen Schokolade (spanischer Tanz), Kaffee (arabischer Tanz) und Tee (chinesischer Tanz). Beim Tanz der Rohrflöten tanzt in vielen Aufführungen Marzipan.'},
  blatt3:{text:'Auf dem dritten Notenblatt steht die Ouvertüre, das Stück ganz am Anfang, bevor der Vorhang aufgeht. Sie klingt hell und leicht, weil die tiefen Streicher Pause haben.'},
  blatt2:{text:'Auf dem zweiten Notenblatt steht der Marsch. Man zählt ihn: eins, zwei, eins, zwei, wie Schritte. Auf der Weihnachtsfeier im Ballett marschieren die Kinder dazu.'},
  blatt1:{text:'Auf dem ersten Notenblatt steht der Blumenwalzer. Einen Walzer zählt man so: eins, zwei, drei, eins, zwei, drei.'},
  zar:{text:'Bis 1917 wurde Russland von einem Zaren regiert.',zusatz:true},
  erzgebirge:{text:'Geschnitzte Nussknacker aus dem Erzgebirge sind weltberühmt.',zusatz:true}},
 fragen:[], // B16: die offenen Fragen („Wie heißt das Stück …?“, das Schloss) sind Aufgaben im Aufgabenbuch (aufgaben)
 /* Aufgabenbuch (B16, WELT.aufgaben): Hauptaufgaben in der Reihenfolge, in der das Kind von ihnen erfährt. Ein Eintrag mit blatt ergibt vier Schritte nach den Mustern
    (Stücke finden, zusammensetzen, Tschaikowski zeigen, aufs Pult legen und benennen); {akk} und {gen} sind „das zweite Notenblatt“ und „des zweiten Notenblatts“,
    sobald das Blatt benannt ist, „das Notenblatt „Marsch““. Die Aufgaben mit ende:true sind der Auftrag des Akts; sie sind erst mit dem Ende des Akts erledigt.
    gewichte: Anteil der Haupt- und der drei Nebenaufgaben am Fortschritt (Summe 1). */
 aufgaben:{
  muster:{finden:'Finde die Stücke {gen}.',zusammen:'Setze {akk} zusammen.',zeigen:'Zeig {akk} Tschaikowski.',benennen:'Leg {akk} auf das Notenpult und finde heraus, wie das Stück heißt.'},
  gewichte:{haupt:0.7,nussknacker:0.1,instrumente:0.1,stuecke:0.1},
  haupt:[
   {id:'auftrag1',akt:1,ende:true,text:'Hilf Tschaikowski, seine verschwundenen Notenblätter wiederzufinden.',bekannt:['blatt_geklaut'],erledigt:['akt1_ende']},
   {blatt:'b1',akt:1,ordnung:'erste',bekannt:['blatt_geklaut']},
   {id:'schloss',akt:1,text:'Finde heraus, welche Zahl das Schloss der Schublade öffnet.',bekannt:['gelernt:jahr1892'],erledigt:['geklaert:jahr1892']},
   {blatt:'b2',akt:1,ordnung:'zweite',bekannt:['blatt2_suche']},
   {id:'auftrag2',akt:2,ende:true,text:'Hilf dem Dirigenten: Für die Proben braucht er die übrigen Notenblätter.',bekannt:['auftrag2'],erledigt:['akt2_ende']},
   {blatt:'b3',akt:2,ordnung:'dritte',bekannt:['auftrag2']},
   {id:'kulissen',akt:2,text:'Hilf dem Bühnenbauer, die Kulissen wieder aufzustellen.',bekannt:['gelernt:handlung2'],erledigt:['buehnenbild_steht']},
   {blatt:'b4',akt:2,ordnung:'vierte',bekannt:['blatt3_benannt']},
   {id:'auftrag3',akt:3,ende:true,text:'Hilf Iwanow: Für die Tänze der Süßigkeiten fehlen die Noten.',bekannt:['auftrag3'],erledigt:['akt3_ende']},
   {blatt:'b5',akt:3,ordnung:'fünfte',bekannt:['auftrag3']},
   {id:'ersatz',akt:3,text:'Finde ein Kind, das im Chinesischen Tanz für Kolja tanzen kann.',bekannt:['kolja_aus'],erledigt:['ersatz_gefunden']},
   {blatt:'b6',akt:3,ordnung:'sechste',bekannt:['blatt5_benannt']},
   {id:'auftrag4',akt:4,ende:true,text:'Hilf dem Orchester: Für die Generalprobe fehlen die Noten des Trepak und der Zuckerfee.',bekannt:['auftrag4'],erledigt:['akt4_ende']},
   {blatt:'b7',akt:4,ordnung:'siebte',bekannt:['auftrag4']},
   {blatt:'b8',akt:4,ordnung:'achte',bekannt:['blatt7_benannt']},
   {id:'plaettchen',akt:4,text:'Hol das Klangplättchen der Celesta vom Mäusekönig zurück.',bekannt:['celesta_kaputt'],erledigt:['celesta_repariert']}]}
};

/* Karte (Bild img/karte.jpg, 1280×714, in der Kartenansicht ebenso mit slice gezeigt, also dieselbe Umrechnung wie bei den Räumen): Stationen auf den gezeichneten Wahrzeichen, Wege mit Wegpunkten entlang der Straßen, Raum → Station.
   Alle Stationen sind von Anfang an sichtbar und betretbar; Theater und Buchladen betritt man von draußen. */
const KARTE={
 stationen:{
  markt:{name:'Weihnachtsmarkt',x:28,y:73,einstieg:['markt','start']},
  theater:{name:'Mariinski-Theater',x:136,y:29,einstieg:['theater_aussen','strasse']},
  buchladen:{name:'Buchladen',x:80,y:75,einstieg:['buchladen_aussen','strasse']},
  /* Akt 2: sichtbar von Anfang an, gesperrt mit Auskunft, bis der Dirigent den Auftrag gibt (Freigabe-Schnitt nach Akt 1) */
  suesswaren:{name:'Süßwarengeschäft',x:83,y:52,einstieg:['suesswaren_aussen','strasse'],braucht:['auftrag2'],sperrgrund:'E|Der Süßwarenladen hat heute erst ab der Probe im Theater geöffnet.'},
  buehnenbau:{name:'Werkstatt des Bühnenbauers',x:97,y:28,einstieg:['buehnenbau_aussen','strasse'],braucht:['auftrag2'],sperrgrund:'E|In der Werkstatt des Bühnenbauers wird erst nach der Probe im Theater gearbeitet.'},
  /* Akt 3: erscheinen nach dem Ende von Akt 2, gesperrt mit Auskunft, bis Akt 3 gebaut ist */
  hafen:{name:'Hafen',x:48,y:30,akt:3,spaeter:'E|Im Hafen wird bald eine geheimnisvolle Kiste aus Paris erwartet. Dieser Teil des Abenteuers kommt noch.',zeige:{wenn:['akt2_ende']},einstieg:['hafen','strasse'],braucht:['auftrag3'],sperrgrund:'E|Im Hafen wird eine geheimnisvolle Kiste aus Paris erwartet. Erst braucht Ballettmeister Iwanow deine Hilfe.'},
  instrumentenbauer:{name:'Instrumentenbauer',x:126,y:56,akt:3,spaeter:'E|Beim Instrumentenbauer wird gehämmert und gestimmt. Dieser Teil des Abenteuers kommt noch.',zeige:{wenn:['akt2_ende']},einstieg:['instrumentenbauer_aussen','strasse'],braucht:['auftrag3'],sperrgrund:'E|Beim Instrumentenbauer wird gehämmert und gestimmt. Erst braucht Ballettmeister Iwanow deine Hilfe.'},
  kaffeehaus:{name:'Kaffeehaus',x:60,y:40,akt:3,spaeter:'E|Im Kaffeehaus wird Kaffee geröstet. Dieser Teil des Abenteuers kommt noch.',zeige:{wenn:['akt2_ende']},einstieg:['kaffeehaus_aussen','strasse'],braucht:['auftrag3'],sperrgrund:'E|Im Kaffeehaus wird Kaffee geröstet. Erst braucht Ballettmeister Iwanow deine Hilfe.'}},
 wege:[['markt','theater',[[40,63],[53,56],[65,51],[76,55],[95,55],[104,50],[106,43],[115,36]]],['markt','buchladen',[[43,84],[60,89],[73,88]]],['buchladen','theater',[[95,81],[97,70],[98,62],[102,56],[105,49],[107,43],[116,36]]],
  ['markt','suesswaren',[[40,63],[53,56],[65,51],[76,55]]],['suesswaren','theater',[[90,55],[95,55],[104,50],[106,43],[115,36]]],
  ['suesswaren','buehnenbau',[[90,47],[96,40],[99,33]]],
  ['markt','hafen',[[36,62],[44,52],[50,42],[50,35]]],['markt','kaffeehaus',[[40,63],[50,52],[57,45]]],['kaffeehaus','suesswaren',[[66,44],[76,52]]],['theater','instrumentenbauer',[[128,40],[124,47],[125,52]]],['buehnenbau','theater',[[104,31],[110,34],[116,36]]]],
 raumStation:{markt:'markt',buero:'theater',arbeitszimmer:'theater',theater_aussen:'theater',plakatwand:'theater',foyer:'theater',buchladen:'buchladen',buchladen_aussen:'buchladen',
  ballettsaal:'theater',zuschauerraum:'theater',loge:'theater',orchestergraben:'theater',probebuehne:'theater',kulissenlager:'theater',suesswaren_aussen:'suesswaren',suesswaren:'suesswaren',buehnenbau_aussen:'buehnenbau',buehnenbau:'buehnenbau',
  kaffeehaus_aussen:'kaffeehaus',kaffeehaus:'kaffeehaus',teestube:'kaffeehaus',hafen:'hafen',instrumentenbauer_aussen:'instrumentenbauer',instrumentenbauer:'instrumentenbauer'}
};

const START={raum:'foyer',eingang:'eingang'};
/* Die Akte: je ein Ziel (die Blätter auf dem Pult) und ob der Akt im Spiel freigegeben ist. Ein Ausgang mit akt_ende:n führt in Akt n+1;
   ist Akt n+1 nicht freigegeben, zeigt die Ansicht dort nur den Abschluss von Akt n und tritt nicht ein (der veröffentlichte Ausschnitt endet nach Akt n). */
const ZIEL_AKT1=z=>z.blaetter.includes('b1')&&z.blaetter.includes('b2');
const ZIEL=z=>['b1','b2','b3','b4'].every(b=>z.blaetter.includes(b)); // Akt 2: vier Blätter benannt (Ziel des Hauptlaufs, der am Ende von Akt 2 hält)
const ZIEL_AKT3=z=>['b1','b2','b3','b4','b5','b6'].every(b=>z.blaetter.includes(b)); // Akt 3: sechs Blätter benannt (eigener Suchlauf ab dem Ende von Akt 2)
/* Szene „Ende von Akt n“: titel und ausblick je Akt (der Ausblick verspricht nichts, was noch nicht freigegeben ist), BLAETTER_GESAMT für „zwei von acht Notenblättern“ */
const ZIEL_AKT4=z=>['b1','b2','b3','b4','b5','b6','b7','b8'].every(b=>z.blaetter.includes(b)); // Akt 4: alle acht Blätter benannt (eigener Suchlauf ab dem Ende von Akt 3)
const BLAETTER_GESAMT=8;
const AKTE=[
 {akt:1,titel:'Ankunft und Auftrag',raeume:['foyer','theater_aussen','plakatwand','markt','buero','arbeitszimmer','buchladen_aussen','buchladen'],ziel:ZIEL_AKT1,freigegeben:true,ausblick:['E|Zwei von Tschaikowskis Notenblättern liegen wieder auf seinem Pult. Die übrigen sind noch irgendwo in der Stadt verstreut.']},
 {akt:2,titel:'Durch den Schnee ins Süßigkeitenreich',raeume:['ballettsaal','zuschauerraum','orchestergraben','suesswaren_aussen','suesswaren','buehnenbau_aussen','buehnenbau'],ziel:ZIEL,freigegeben:true,ausblick:['E|Vier Notenblätter sind gefunden. Im Hafen wird eine geheimnisvolle Kiste aus Paris erwartet.']},
 {akt:3,titel:'Im Reich der Süßigkeiten',raeume:['kaffeehaus_aussen','kaffeehaus','teestube','hafen','instrumentenbauer_aussen','instrumentenbauer'],ziel:ZIEL_AKT3,freigegeben:true,ausblick:['E|Sechs Notenblätter liegen auf dem Pult, und die Celesta ist heil angekommen.']},
 {akt:4,titel:'Orchester und Uraufführung',raeume:['probebuehne','kulissenlager','loge'],ziel:ZIEL_AKT4,freigegeben:true,ausblick:['E|Alle acht Notenblätter liegen auf dem Pult, die Celesta klingt wieder, und der Nussknacker ist uraufgeführt.']}];
/* Größe der Figuren gegen einen stehenden Erwachsenen (die Bilder in img/fig sind alle gleich hoch, die Menschen darauf nicht): der Pianist sitzt, die Kinder der
   Tanzgruppe sind so groß wie das Spielkind (1/1,22), am Kontrabass ragt die Schnecke über den Kopf des Bühnenbauers. Ohne Eintrag gilt 1. */
const FIGUREN={'kolja-bank':{groesse:0.66},wirtssohn:{groesse:0.82},teetochter:{groesse:0.82},schiffsjunge:{groesse:0.82},korrepetitor:{groesse:0.85},warja:{groesse:0.82},kolja:{groesse:0.82},sonja:{groesse:0.82},'buehnenbauer-bass':{groesse:1.07}};
if(typeof module!=='undefined')module.exports={RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,LEER,PIP_WARTE,KARTE_DRINNEN,HAND_SAETZE,START,ZIEL,ZIEL_AKT1,ZIEL_AKT3,AKTE,BLAETTER_GESAMT,FIGUREN};
