/* Kleine Beispielwelt für die Tests, unabhängig vom Inhalt in raeume.js. Keine eigene Testdatei (endet nicht auf .test.js). */
const welt=()=>({
 a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50],von_b:[95,50]},orte:[
  {id:'dose',art:'gegenstand',x:10,y:50,cap:'Dose',gibt:'schluessel',lines:['E|Eine Dose.'],hinweise:['P|d1','P|d2','P|d3']},
  {id:'tuer',art:'ausgang',x:90,y:50,cap:'Tür',ziel:['b','tuer'],mit:'schluessel',sperrgrund:'P|Zu.',hinweise:['P|t1','P|t2','P|t3']}]},
 b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{tuer:[5,50]},orte:[
  {id:'zurueck',art:'ausgang',x:5,y:50,cap:'Zurück',darstellung:'platz',ziel:['a','von_b']},
  {id:'raetsel',art:'raetsel',x:50,y:50,cap:'Rätsel',raetsel:{code:'?',ans:'1234'},flagge:'offen',gibt:'stein',nach:['E|Klick.']},
  {id:'hans',art:'figur',x:70,y:50,cap:'Hans',reaktionen:[['T|Eins'],['T|Zwei']]},
  {id:'tor',art:'ausgang',x:90,y:50,cap:'Tor',darstellung:'karte',ziel:['a','von_b'],braucht:['offen'],sperrgrund:'P|Noch zu.'}]}
});
const KOMBI=[{a:'stein',b:'schluessel',ergibt:'zauberstein',lines:['E|Zusammen.'],hinweise:['P|k1','P|k2','P|k3']}];
const START={raum:'a',eingang:'start'};
module.exports={welt,KOMBI,START};
/* K20: Welt mit Notenpult (Rätselart benennen), Umleitung ins Gespräch (leitet), Hören-Orten, die den Namen nennen, und Klavier mit immer-Reaktionen */
const katPult=()=>({
 melodien:{
  marsch:{name:'Marsch',fundort:'vom Markt',ausschnitt:'nk/marsch',summen:'mel/marsch-summen',takt:'4/4',noten:[['c5',2],['e5',2],['g5',2],['e5',2]],aehnlich:[],klang:{klavier:'audio/stuecke/marsch/marsch-klavier.mp3'}},
  walzer:{name:'Blumenwalzer',fundort:'aus der Spieluhr',ausschnitt:'nk/walzer',summen:'mel/walzer-summen',takt:'3/4',noten:[['g4',2],['a4',2],['b4',2],['d5',6],['c5',6]],aehnlich:[],klang:{summen:'audio/stuecke/walzer/walzer-summen.mp3',klavier:'audio/stuecke/walzer/walzer-klavier.mp3'}},
  polka:{name:'Polka',fundort:'vom Hof',ausschnitt:'nk/polka',summen:'mel/polka-summen',takt:'2/4',noten:[['c5',2],['d5',2],['e5',2],['c5',2]],aehnlich:[]}},
 wissen:{w:{text:'Auf dem Blatt steht der Walzer.'}},fragen:[]});
const pultWelt=()=>{
 const R=welt();R.a.orte[0].flagge='ganz'; // die Dose gibt hier auch das ganze Blatt
 for(const m of['marsch','walzer','polka'])R.a.orte.push({id:'h_'+m,art:'hoeren',x:1,y:1,cap:m,melodie:m,nennt:true,lines:['E|Musik: '+m+'.']});
 R.b.orte.push(
  {id:'tsch',art:'gespraech',x:20,y:80,cap:'T',start:[{knoten:'hallo'}],knoten:{
   hallo:{lines:['T|Hallo.'],optionen:[{text:'Fund!',braucht:['ganz'],nicht:['gezeigt'],weiter:'fund'},{text:'Tschüs.',ende:true}]},
   fund:{lines:['T|Leg es aufs Pult.'],optionen:[{text:'Gern!',setzt:['gezeigt'],ende:true}]}}},
  {id:'pult',art:'raetsel',x:30,y:20,cap:'Pult',braucht:['gezeigt'],blatt:'p1',flagge:'benannt',sperrgrund:'E|Auf das Pult gehört ein ganzes Blatt.',
   leitet:{wenn:['ganz'],nicht:['gezeigt'],ort:'tsch',knoten:'fund'},
   raetsel:{benennen:'walzer',nachhoeren:true,wissen:'w',summen:['T|Summ.'],vorspielen:['T|Hör zu.'],frage:['T|Wie heißt es?'],
    nochmal:{text:'Noch einmal.',lines:['T|Gern.']},spaeter:{text:'Weiß nicht.',lines:['T|Hör dich um.']},vergleich:{marsch:['T|Das war der Marsch.']},falsch:['T|Das klingt anders.']},
   nach:['T|Richtig!'],hinweise:['P|p1','P|p2','P|p3']},
  {id:'klavier',art:'ansehen',x:40,y:80,cap:'Klavier',reaktionen:[
   {id:'nochmal',wenn:['benannt'],immer:true,spielt:'walzer',lines:['T|Noch einmal!']},
   {id:'pult',nicht:['benannt'],immer:true,lines:['T|Leg dein Blatt aufs Pult.']}]});
 return R};
module.exports.katPult=katPult;module.exports.pultWelt=pultWelt;
/* K20 Teil B: ein Blatt aus drei Stücken (Kombination mit stuecke) und Gegenstände zum Ansehen. Melodie walzer aus katPult: 3/4, drei Takte. */
const KOMBI_STUECKE=[{id:'bx',ergibt:'blatt_ganz_x',flagge:'ganz_x',melodie:'walzer',lines:['E|Passt!'],hinweise:['P|s1','P|s2','P|s3'],ohneAufwand:true,
 stuecke:[{gegenstand:'st1',takte:[1,1],schluessel:true,taktangabe:true},{gegenstand:'st2',takte:[2,2]},{gegenstand:'st3',takte:[3,3],schluss:true}]}];
const gegenstaende=()=>({
 st1:{name:'Stück eins',e:'📄',ansehen:['E|Vorn ein Schlüssel.']},st2:{name:'Stück zwei',e:'📄',ansehen:['E|Ein Stück.']},st3:{name:'Stück drei',e:'📄',ansehen:['E|Ein Doppelstrich.']},
 blatt_ganz_x:{name:'Ganzes Blatt',e:'📜',ansehen:['E|Ganz.','P|Schön!'],summen:{wenn:['gezeigt']}},
 schluessel:{name:'Schlüssel',e:'🔑',ansehen:['E|Ein Schlüssel.']},plan:{name:'Plan',e:'🗺️',knopf:'karte'}}); // wie der Stadtplan: eigener Knopf, keine Ansicht
module.exports.KOMBI_STUECKE=KOMBI_STUECKE;module.exports.gegenstaende=gegenstaende;
/* K24: Rätsel „Reihenfolge“ mit Bildkarten */
const reihenWelt=()=>{const R=welt(),r=R.b.orte[1];
 r.raetsel={reihenfolge:'tag',frage:['E|Leg die Bilder in die richtige Reihenfolge.'],
  karten:[{id:'morgen',bild:'img/karten/morgen.webp',text:'Morgen: aufstehen'},{id:'mittag',bild:'img/karten/mittag.webp',text:'Mittag: essen'},{id:'abend',bild:'img/karten/abend.webp',text:'Abend: schlafen'}],
  falsch:['E|Hör noch einmal: erst der Morgen, dann der Mittag, dann der Abend.']};
 return R};
module.exports.reihenWelt=reihenWelt;
/* K26: gehoertAls (Fassung des Hören-Orts, ausschnitt daraus abgeleitet: Rückfallklang für Orte und Pult), Instrumente mit Art, Selbst spielen am Klavier; Hören-Ort als Probe */
const katGehoert=()=>{const K=katPult(),w=K.melodien.walzer;
 w.klang.spieluhr='audio/stuecke/walzer/walzer-spieluhr.mp3';w.klang.orchester='audio/stuecke/walzer/walzer-orchester.mp3';
 w.gehoertAls='spieluhr';w.ausschnitt='stuecke/walzer/walzer-spieluhr';
 K.instrumente={triangel:{name:'Triangel',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/triangel.webp',text:'Ein Dreieck aus Stahl.'},
  glockenspiel:{name:'Glockenspiel',familie:'Schlagwerk',art:'melodie',lage:1,umfang:['g5','c8'],bild:'img/instrumente/glockenspiel.webp',text:'Metallplatten mit Tönen.'},
  klavier:{name:'Klavier',familie:'Tasteninstrumente',art:'melodie',lage:0,umfang:['a0','c8'],ort:'b.klavier',text:'Das Klavier bleibt an seinem Ort.'}};
 return K};
const SPIELSAETZE={marsch:['T|Eins, zwei, eins, zwei!'],walzer:['T|Eins, zwei, drei!'],polka:['T|Wie lustig!']};
const gehoertWelt=()=>{const R=pultWelt();R.a.orte.find(o=>o.id==='h_walzer').fassung='spieluhr';
 Object.assign(R.b.orte.find(o=>o.id==='klavier'),{spielbar:'klavier',spielsaetze:JSON.parse(JSON.stringify(SPIELSAETZE))});return R};
const PAUSE=['E|Die Musiker stimmen gerade. Komm später wieder.'];
const probeWelt=(wenn=['ganz'])=>{const R=pultWelt();R.a.orte.find(o=>o.id==='h_walzer').probe={wenn,pause:PAUSE.slice()};R.a.musik='orchester';return R}; // eine Probe spielt ihre Fassung (ohne Angabe orchester), also in einem Orchester-Raum
module.exports.SPIELSAETZE=SPIELSAETZE;module.exports.katGehoert=katGehoert;module.exports.gehoertWelt=gehoertWelt;module.exports.probeWelt=probeWelt;module.exports.PAUSE=PAUSE;
/* K28: Tür, die einen Akt beendet (akt_ende, uebergang), Probe beim Betreten mit anschließendem Gespräch (eintritt-Kette) */
const aktWelt=()=>{const R=welt();
 Object.assign(R.a.orte[1],{akt_ende:1,uebergang:['E|Der erste Akt ist geschafft.','P|Weiter geht’s!']});
 R.b.eintritt=[{nicht:['gehoert:marsch'],ort:'probe'},{nicht:['auftrag'],ort:'chef'}];R.b.musik='orchester';
 R.b.orte.push({id:'probe',art:'hoeren',x:20,y:20,cap:'Orchester',melodie:'marsch',nennt:true,probe:{nicht:['auftrag'],pause:['E|Die Musiker stimmen.']},lines:['E|Das Orchester probt.']},
  {id:'chef',art:'gespraech',x:40,y:20,cap:'Dirigent',zeige:{nicht:['auftrag']},gefuehrt:true,start:[{knoten:'a'}],knoten:{a:{lines:['T|Halt!'],optionen:[{text:'Gern!',setzt:['auftrag'],ende:true}]}}});
 return R};
module.exports.aktWelt=aktWelt;
/* K28b: Dirigentenpult, Klangstäbe (Reihenfolge mit Tönen), Knoten mit vorspiel */
const DIRIGIEREN=()=>({dirigieren:'walzer',fassung:'klavier',regler:{tempo:['langsam','mittel','schnell'],laut:['leise','mittel','laut']},start:{tempo:1,laut:1},
 durchgaenge:[{auftrag:['T|Leise und schnell!'],ziel:{tempo:[2,2],laut:[0,0]},geschafft:['T|Genau so!']},{auftrag:['T|Jetzt langsam und laut!'],ziel:{tempo:[0,0],laut:[2,2]},geschafft:['T|Bravo!']}],
 rueckmeldung:{tempo:{zu_langsam:['T|Schneller!'],zu_schnell:['T|Langsamer!']},laut:{zu_leise:['T|Lauter!'],zu_laut:['T|Leiser!']}}});
const dirigentWelt=()=>{const R=welt();R.b.orte.push({id:'dir',art:'raetsel',x:130,y:30,cap:'Pult',gibt:'stueckchen',raetsel:DIRIGIEREN(),nach:['T|Hier, für dich.']});return R};
const STAEBE=()=>({reihenfolge:'staebe',instrument:'glockenspiel',frage:['E|Leg die Stäbe von tief nach hoch.'],falsch:['E|Lange Stäbe klingen tief.'],
 karten:[{id:'s1',ton:'c6',klang:'audio/spiel/glockenspiel/c6.mp3',laenge:10,text:'langer Stab'},{id:'s2',ton:'f#6',klang:'audio/spiel/glockenspiel/fis6.mp3',laenge:8,text:'mittlerer Stab'},{id:'s3',ton:'c7',klang:'audio/spiel/glockenspiel/c7.mp3',laenge:7,text:'kurzer Stab'}]});
const stabWelt=()=>{const R=welt();R.b.orte[1].raetsel=STAEBE();return R};
module.exports.dirigentWelt=dirigentWelt;module.exports.stabWelt=stabWelt;
/* K28c: Rätsel „Zuordnen“ (Kulisse und Stimmung) */
const ZUORDNEN=()=>({zuordnen:'stimmung',frage:['E|Welche Musik passt wozu?'],falsch:['E|Hör noch einmal.'],
 paare:[{id:'wald',text:'Wald',vorspiel:{instrument:'glockenspiel',melodie:'walzer'},passt:'leise'},{id:'fest',text:'Fest',passt:'laut'},{id:'garten',text:'Garten',passt:'schwingend'}],
 antworten:[{id:'leise',text:'leise und wirbelnd'},{id:'laut',text:'laut und festlich'},{id:'schwingend',text:'weit und schwingend'}]});
const zuordWelt=()=>{const R=gehoertWelt();R.b.orte.push({id:'zu',art:'raetsel',x:130,y:30,cap:'Kulissen',gibt:'stueckchen',flagge:'steht',raetsel:ZUORDNEN(),nach:['E|Alles passt.']});return R};
module.exports.zuordWelt=zuordWelt;
