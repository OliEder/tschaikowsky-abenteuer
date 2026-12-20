"use strict";
/* Raum suesswaren („Süßwarenladen“). Gehört zu Akt 2. */
RAEUME.suesswaren={titel:'Süßwarenladen',bild:'img/szenen/suesswaren.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Süßwarenladen weiter.','Lass uns in den Süßwarenladen gehen und uns dort noch einmal genau umsehen.'),massstab:1.2,
  weg:[[12,93],[80,93],[144,93]],
  eingaenge:{tuer:[138,93]},
  orte:[
   {id:'tuer',art:'ausgang',x:155,y:56,cap:'Hinaus auf die Straße',darstellung:'tuer',fuehrt:'Straße',flaeche:[[150,22,160,88]],ziel:['suesswaren_aussen','tuer']},
   /* Die Händlerin schenkt das Glockenspiel, sobald die Klangstäbe geordnet sind (Melodieinstrumente kommen von Menschen); sie gibt die Requisiten für den Botengang. */
   {id:'haendlerin',art:'gespraech',x:62,y:92,cap:'Händlerin',figur:'haendlerin',
    start:[{wenn:['staebe_geordnet'],nicht:['instrument:glockenspiel'],knoten:'glocken'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['H|Willkommen! Heute ist viel los, das ganze Theater will Süßes für die Weihnachtsfeier.','H|Tanzt du nicht mit meiner Warja in der Kindergruppe?'],verweis:['H|Ja, bitte? Womit kann ich dienen?'],optionen:[
       {text:'Was verkaufen Sie?',weiter:'laden'},
       {text:'Brauchen Sie Hilfe?',braucht:['auftrag2'],nicht:['abgelegt:buehnenbau_aussen.tor'],weiter:'hilfe'},
       {text:'Was hat Süßes mit dem Ballett zu tun?',braucht:['blatt3_benannt'],weiter:'taenze'},
       {text:'Auf Wiedersehen!',ende:true}]},
     taenze:{lines:['H|Im Reich der Süßigkeiten tanzen Schokolade, Kaffee und Tee, jeder einen Tanz aus einem fernen Land.','H|Und beim Tanz der Rohrflöten tanzt das Marzipan. In meiner Marzipanschachtel habe ich etwas gesehen …'],wissen:'suessigkeiten',
       verweis:['H|Jede Süßigkeit hat ihren Tanz, und in der Marzipanschachtel steckt etwas.'],optionen:[
       {text:'Ich schaue nach!',ende:true}]},
     hilfe:{lines:['H|Oh ja! Diese Requisiten müssen in die Werkstatt des Bühnenbauers: Zuckerstangen aus Holz und Bonbons aus Papier.','H|Er macht das Tor nur auf, wenn jemand etwas bringt. Nimmst du sie mit?'],optionen:[
       {text:'Mach ich!',gibt:'requisiten',ende:true},
       {text:'Vielleicht später.',ende:true}]},
     glocken:{lines:['H|Danke, dass du meine Klangstäbe sortiert hast! Das Glockenspiel habe ich als Mädchen auf dem Jahrmarkt gewonnen.','H|Es klingt hell und glitzernd, wie Zucker im Lampenlicht. Nimm es, es soll wieder spielen!'],optionen:[
       {text:'Danke schön!',setzt:['instrument:glockenspiel'],gibt:'glockenspiel',weiter:'glocken2'}]},
     glocken2:{zeigt:'tasche',lines:['P|Ein Glockenspiel! Es steckt in deiner Tasche. Nimm es in die Hand, dann kannst du deine Melodien spielen.'],optionen:[
       {text:'Was hat Süßes mit dem Ballett zu tun?',braucht:['blatt3_benannt'],weiter:'taenze'},
       {text:'Brauchen Sie Hilfe?',braucht:['auftrag2'],nicht:['abgelegt:buehnenbau_aussen.tor'],weiter:'hilfe'},
       {text:'Toll!',ende:true}]},
     laden:{lines:['H|Lebkuchen, Zuckerstangen, Marzipan und Zuckerpflaumen.','H|Und für das Theater mache ich Requisiten, Süßigkeiten aus Holz und Papier für die Bühne.'],optionen:[
       {text:'Danke!',ende:true}]}}},
   /* Stück B von Blatt 3: Klangstäbe des Glockenspiels von tief nach hoch (hoch und tief; lange Stäbe klingen tiefer) */
   {id:'ladentisch',art:'raetsel',x:82,y:61,cap:'Klangstäbe',flaeche:[[70,56,92,66]],braucht:['gelernt:beschreiben'],gibt:'blatt3_b',flagge:'staebe_geordnet',
    sperrgrund:'H|Ach, mein kleines Glockenspiel ist in Stücke gefallen. Ich weiß gar nicht mehr, welcher Stab wohin gehört.',
    nachFund:[{hat:['blatt3_a'],ohne:['blatt3_c'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt3_c'],ohne:['blatt3_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt3_a','blatt3_c'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{reihenfolge:'klangstaebe',instrument:'glockenspiel',frage:['H|Mein Glockenspiel ist auseinandergefallen! Kannst du die Stäbe von tief nach hoch legen? Tipp sie an, dann klingen sie.'],
     karten:[{id:'stab_c6',ton:'c6',klang:'audio/spiel/glockenspiel/c6.mp3',laenge:12,text:'ein sehr langer Stab'},{id:'stab_e6',ton:'e6',klang:'audio/spiel/glockenspiel/e6.mp3',laenge:10.7,text:'ein langer Stab'},
      {id:'stab_g6',ton:'g6',klang:'audio/spiel/glockenspiel/g6.mp3',laenge:9.8,text:'ein kurzer Stab'},{id:'stab_c7',ton:'c7',klang:'audio/spiel/glockenspiel/c7.mp3',laenge:8.5,text:'ein sehr kurzer Stab'}],
     falsch:['H|Hör noch einmal hin: Lange Stäbe klingen tiefer als kurze.','H|Der längste Stab klingt am tiefsten. Er kommt als Erster.','H|Der längste Stab kommt als Erster, der kürzeste als Letzter. Dazwischen hörst du die Reihenfolge selbst.']},
    nach:['H|Von tief nach hoch, wunderbar! Und schau: Dieses Notenpapier hatte ich zu einer Bonbontüte gefaltet. Gehört es dir?'],
    hinweise:['P|Auf dem Ladentisch liegen kleine Metallstäbe.','P|Tipp die Stäbe an. Welcher klingt tief, welcher hoch?','P|Der längste Stab klingt am tiefsten. Leg sie vom längsten bis zum kürzesten.']},
   /* Stück C von Blatt 4: in der Marzipanschachtel (welche Süßigkeit tanzt beim Tanz der Rohrflöten?) */
   {id:'schachtel',art:'raetsel',x:120,y:55,cap:'Marzipanschachtel',flaeche:[[114,51,138,64]],zeige:{wenn:['blatt3_benannt']},braucht:['gelernt:suessigkeiten'],gibt:'blatt4_c',
    sperrgrund:'H|Das sind meine Geschenkschachteln. Frag mich ruhig, was Süßes mit dem Ballett zu tun hat!',
    nachFund:[{hat:['blatt4_a'],ohne:['blatt4_b'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt4_b'],ohne:['blatt4_a'],lines:['P|Noch ein Notenstück! Ob die zusammengehören?']},{hat:['blatt4_a','blatt4_b'],lines:['P|Jetzt hast du drei Stücke. Setz sie doch einmal zusammen!']}],
    raetsel:{choice:'Welche Süßigkeit tanzt beim Tanz der Rohrflöten?',a:['Marzipan','Schokolade','Tee'],
     why:'H|Schokolade, Kaffee und Tee haben schon ihre eigenen Tänze. Welche Süßigkeit bleibt übrig?'},
    nach:['H|Marzipan, genau! Und schau: In der Marzipanschachtel liegt tatsächlich ein Notenstück.'],
    hinweise:['P|Auf dem Ladentisch stehen Geschenkschachteln.','P|Die Händlerin weiß, welche Süßigkeit zu welchem Tanz gehört.','P|Frag die Händlerin, was Süßes mit dem Ballett zu tun hat. Dann öffne die Schachtel mit dem Marzipan.']},
   {id:'regal',art:'ansehen',x:110,y:36,cap:'Regal mit Dosen',flaeche:[[98,22,124,50]],
    reaktionen:[{id:'dosen',lines:['E|Bunte Dosen voller Bonbons stehen im Regal, eine schöner als die andere.']}],
    sonst:[['E|Auf einer Dose ist eine tanzende Fee gemalt.'],['P|Wenn ich nur an das oberste Brett käme!']]},
   nuss(30,40,{art:'tipp',id:'tipp_beschreiben'},['X|Gefunden, zwischen all den Bonbongläsern! Mein Tipp: Sag in Gedanken, wie die Musik klingt, schnell oder langsam, laut oder leise.','P|Schnell oder langsam, laut oder leise: Das merken wir uns! Und jetzt weiter.'])]};
