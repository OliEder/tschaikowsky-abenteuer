"use strict";
/* Raum kaffeehaus_aussen („Vor dem Kaffeehaus“). Gehört zu Akt 3. */
 /* ======== Akt 3: Im Reich der Süßigkeiten (Entwurf docs/superpowers/specs/2026-12-16-akt3-ablauf.md, freigegeben am 16.12.2026) ========
    Sprecher: I Iwanow, R Kaffeehauswirt, L Teedame, M Matrose, F Hafenarbeiter, C Instrumentenbauer, O Kaffeehausmusiker, J Schiffsjunge, U Wirtssohn, Y Tochter der Teedame.
    Das Kaffeehaus „Zur Silbernen Kanne“ ist erfunden (Vorbild: das Café Dominique am Newski-Prospekt, Zusatzwissen). Die Stationen öffnen mit dem Auftrag Iwanows (auftrag3). */
RAEUME.kaffeehaus_aussen={titel:'Vor dem Kaffeehaus',bild:'img/szenen/aussen-kaffeehaus.jpg',fertig:false,weiter:weiter('Ich glaube, es geht beim Kaffeehaus weiter, draußen vor der Tür.','Lass uns vor das Kaffeehaus gehen und uns dort noch einmal genau umsehen.'),massstab:0.9,snow:18,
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
    hinweise:['P|Die Stadt ist groß.','P|Mit dem Stadtplan kommen wir überall hin.','P|Tipp links unten auf die Straße, dann öffnet sich der Stadtplan.']}]};
