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
