"use strict";
/* Raum plakatwand („An der Plakattafel“). Gehört zu Akt 1. */
 /* Nahansicht der Plakattafel vor dem Theater (B11). nah:true: ein Raum ohne Figuren und ohne Laufen, die Ansicht zeigt nur das Bild und die Orte; der Ausgang
    führt zurück. Bild 1280×714: das Papier liegt bei x 440 bis 839, y 146 bis 656, die abstehende Ecke unten rechts. */
RAEUME.plakatwand={nah:true,titel:'An der Plakattafel',bild:'img/szenen/plakatwand.jpg',bilder:[{wenn:['plakat_ab'],bild:'img/szenen/plakatwand-leer.jpg'}],fertig:false,snow:18,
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
    hinweise:['P|Was stand noch gleich auf dem Plakat?','P|Sieh dir das Plakat in deiner Tasche noch einmal an.','P|Drei der Ballette nennt das Plakat selbst. Auch Tschaikowski und der Buchhändler haben von ihnen erzählt.']}]};
