"use strict";
/* Raum instrumentenbauer („Werkstatt des Instrumentenbauers“). Gehört zu Akt 3. */
RAEUME.instrumentenbauer={titel:'Werkstatt des Instrumentenbauers',bild:'img/szenen/instrumentenbauer.jpg',fertig:false,weiter:weiter('Ich glaube, es geht in der Werkstatt des Instrumentenbauers weiter.','Lass uns in die Werkstatt des Instrumentenbauers gehen und uns dort noch einmal genau umsehen.'),massstab:1.6,
  weg:[[16,94],[80,94],[144,94]],
  eingaenge:{tuer:[30,94]},
  orte:[
   {id:'tuer',art:'ausgang',x:8,y:52,cap:'Hinaus auf die Straße',darstellung:'tuer',fuehrt:'Straße',flaeche:[[0,10,17,95]],ziel:['instrumentenbauer_aussen','tuer']},
   {id:'instrumentenbauer',art:'gespraech',x:138,y:93,cap:'Instrumentenbauer',figur:'instrumentenbauer',
    start:[{wenn:['harfe_gestimmt'],nicht:['instrument:harfe'],knoten:'harfe_geschenk'},{wenn:['celesta_gezeigt'],knoten:'danach'},{wenn:['kiste_uebergeben','harfe_gestimmt'],nicht:['celesta_gezeigt'],knoten:'celesta'},{knoten:'hallo'}], // das Geschenk (instrument:harfe) lenkt im Suchlauf keinen Zug: sein Knoten führt darum auch zur Celesta und zum übrigen Gespräch
    knoten:{
     hallo:{lines:['C|Guten Tag! Vorsicht, die Harfe ist frisch gestimmt. Fast jedenfalls.','C|Hier baue und repariere ich Instrumente, von der Geige bis zum Klavier.'],verweis:['C|Ja, bitte? Was kann ich für dich tun?'],optionen:[
       {text:'Was machen Sie gerade?',weiter:'arbeit'},
       {text:'Auf Wiedersehen!',ende:true}]},
     /* K31d, Stück C von Blatt 6: Harfe stimmen (Rätsel saiten), die kleine Harfe als Geschenk, die Kiste aus Paris und die Celesta; setzt celesta_gezeigt erst die letzte Antwort */
     harfe_geschenk:{lines:['C|Wunderbar, jetzt klingt die große Harfe wieder sauber! Die lange Saite brummt tief, die kurze singt hell.','C|Für dich habe ich eine kleine Harfe. Nimm sie, sie soll bei dir weiterspielen!'],optionen:[
       {text:'Danke schön!',setzt:['instrument:harfe'],gibt:'harfe',weiter:'harfe2'}]},
     harfe2:{zeigt:'tasche',lines:['P|Eine Harfe! Sie steckt jetzt in deiner Tasche. Nimm sie in die Hand, dann kannst du spielen.'],optionen:[
       {text:'Ist die Kiste aus Paris schon da?',braucht:['kiste_uebergeben'],nicht:['celesta_gezeigt'],weiter:'celesta'},
       {text:'Toll!',ende:true}]},
     celesta:{lines:['C|Da ist sie, die Kiste aus Paris! Der Schiffsjunge hat sie hergetragen. Ich öffne sie vorsichtig.','C|Eine Celesta! Das ist ein ganz neues Instrument. Es sieht aus wie ein kleines Klavier, aber es klingt wie Glas.'],optionen:[
       {text:'Wie ist sie gebaut?',weiter:'celesta_bau'}]},
     celesta_bau:{lines:['C|Hier an diesem offenen Modell siehst du hinein: Drückst du eine Taste, schlägt ein Hämmerchen auf ein Klangplättchen aus Stahl. Jedes Plättchen liegt über einem Holzkästchen.','C|Lange Plättchen klingen tiefer, kurze höher, wie bei deinen Klangstäben. Probier sie am Instrument selbst aus!'],wissen:'celesta_bau',
       verweis:['C|Eine Taste drückt ein Hämmerchen, das auf ein Klangplättchen aus Stahl schlägt.'],optionen:[
       {text:'Danke, das ist spannend!',setzt:['celesta_gezeigt'],ende:true}]},
     danach:{lines:['C|Die Celesta ist wirklich ein Wunderwerk. Aber sag es niemandem: Herr Tschaikowski will sie erst zur Aufführung zeigen!'],verweis:['C|Ja, bitte? Und kein Wort über die Celesta!'],optionen:[
       {text:'Ich verrate nichts!',ende:true}]},
     arbeit:{lines:['C|Ich warte auf eine Kiste aus Paris. Herr Tschaikowski sagt, sie ist sehr wertvoll.','C|Mehr verrät er nicht. Geheimnisvoll, nicht wahr?'],optionen:[
       {text:'Danke!',ende:true}]}}},
   {id:'harfe',art:'ansehen',x:78,y:46,cap:'Große Harfe',flaeche:[[62,22,95,86]],zeige:{nicht:['blatt5_benannt']},
    reaktionen:[{id:'saiten',lines:['E|Eine große goldene Harfe mit vielen Saiten. Die langen Saiten klingen tief, die kurzen hoch.','P|Wie bei den Klangstäben im Süßwarenladen!']}],
    sonst:[['E|Eine Saite summt leise nach.'],['E|Am Fuß der Harfe liegt ein Stimmschlüssel.']]},
   {id:'saiten',art:'raetsel',x:78,y:46,cap:'Große Harfe',flaeche:[[62,22,95,86]],zeige:{wenn:['blatt5_benannt']},flagge:'harfe_gestimmt',
    sperrgrund:'P|Die große Harfe ist noch verstimmt.',
    raetsel:{reihenfolge:'saiten',instrument:'harfe',frage:['C|Meine Harfe ist verstimmt! Kannst du die Saiten von tief nach hoch legen? Tipp sie an, dann klingen sie.'],
     karten:[{id:'saite_g3',ton:'g3',klang:'audio/spiel/harfe/g3.mp3',laenge:14,text:'eine sehr lange Saite'},{id:'saite_c4',ton:'c4',klang:'audio/spiel/harfe/c4.mp3',laenge:11,text:'eine lange Saite'},
      {id:'saite_g4',ton:'g4',klang:'audio/spiel/harfe/g4.mp3',laenge:8,text:'eine kurze Saite'},{id:'saite_c5',ton:'c5',klang:'audio/spiel/harfe/c5.mp3',laenge:5.5,text:'eine sehr kurze Saite'}],
     falsch:['C|Hör noch einmal hin: Lange Saiten klingen tiefer als kurze.','C|Die längste Saite klingt am tiefsten. Sie kommt als Erste.','C|Die längste Saite kommt als Erste, die kürzeste als Letzte. Dazwischen hörst du die Reihenfolge selbst.']},
    nach:['C|Von tief nach hoch, wunderbar! Jetzt klingt sie wieder sauber.'],
    hinweise:['P|Die große Harfe hat viele Saiten.','P|Tipp die Saiten an. Welche klingt tief, welche hoch?','P|Die längste Saite klingt am tiefsten. Leg sie von der längsten bis zur kürzesten.']},
   {id:'werkbank',art:'ansehen',x:40,y:64,cap:'Werkbank',flaeche:[[20,56,60,82]],
    reaktionen:[{id:'geigen',lines:['E|Auf der Werkbank liegt eine halb fertige Geige. Darunter häufen sich Hobelspäne.','P|Das riecht nach Wald!']}],
    sonst:[['E|Ein Hobel liegt neben der Geige.'],['E|An der Wand hängen Geigen und andere Saiteninstrumente.']]},
   {id:'modell',art:'ansehen',x:108,y:50,cap:'Offenes Tasteninstrument',flaeche:[[100,40,146,72]],
    reaktionen:[{id:'innen',lines:['E|Ein Tasteninstrument ohne Deckel. Man sieht hinein: Hinter jeder Taste sitzt ein kleiner Hammer.','P|Wie ein Klavier von innen!']}],
    sonst:[['E|Die kleinen Hämmer sind mit Filz bezogen.'],['E|Eine Taste wackelt ein bisschen.']]},
   /* K31d: Die Celesta steht nach dem Öffnen der Kiste hier, nur zum Anhören und Spielen (nicht zum Mitnehmen); am Ende von Akt 3 kommt sie auf die Probebühne */
   {id:'celesta',art:'ansehen',x:153,y:66,cap:'Celesta',flaeche:[[147,52,160,76]],zeige:{wenn:['celesta_gezeigt'],nicht:['akt3_ende']},spielbar:'celesta',
    reaktionen:[{id:'da',lines:['E|Die Celesta steht auf einem Tischchen. Ihre Tasten glänzen, und in ihrem Holzkasten sitzen die Klangplättchen.','P|Tipp sie an, dann kannst du auf ihr spielen. Sie klingt wie Glas!']}],
    sonst:[['E|Die Celesta schimmert im Lampenlicht.'],['P|Psst, die Celesta ist ein Geheimnis!']],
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
     falsch:['C|Hör genau hin: Eines der drei klingt weich und lang, eines hell und klingend, eines zart, wie aus Glas.','C|Die Harfe klingt weich und schwingt lange nach.','C|Die Harfe klingt weich und schwingt lange nach, das Glockenspiel hell und klingend.']},
    nach:['C|Alle drei erkannt! Und schau: Unter einer wackelnden Taste im offenen Modell steckt ein Stück Notenpapier. Damit hat jemand sie unterlegt.'],
    hinweise:['P|Hinter dem Vorhang klingt es nach Musik.','P|Jedes Instrument hat seine eigene Klangfarbe. Hör genau hin.','P|Die Harfe klingt weich und lang, das Glockenspiel hell, die Celesta zart wie Glas.']},
   nuss(150,22,{art:'wissen',id:'geigenholz'},['X|Neben der Trommel wird mir nie langweilig! Geigen baut man oft aus Fichte und Ahorn.','P|Holz, das singt! Jetzt weiter.'])]};
