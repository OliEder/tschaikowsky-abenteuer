"use strict";
/* Karte (KARTE): Bild, Stationen und Ausgänge der Stadt. Gilt für alle vier Akte. */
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
