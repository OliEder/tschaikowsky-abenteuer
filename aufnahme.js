"use strict";
/* Wie das Spiel eine Sprachaufnahme findet: audio/vo/<Schlüssel>.mp3, der Schlüssel ist die Prüfzahl aus Sprecherkürzel und Text („E|Du tanzt …“).
   Sagen zwei Figuren denselben Satz, haben sie je eine Datei; ändert sich ein Text, passt keine alte Aufnahme mehr (Entscheidung vom 21.12.2026).
   Die EINZIGE Stelle, die diese Zahl rechnet: das Spiel (app.js, ansicht/), die Prüfungen (tests/) und die Werkzeuge (tools/) laden diese Datei
   (skripte.json im Browser, require in Node). Eine Zeile ohne Sprecher (Rätselfragen, Sätze der bisherigen Reise ohne Kürzel) spricht die Erzählerin. */
const AUFNAHME_ERZAEHLERIN='E';
function aufnahmeSchluessel(sprecher,text){
  const s=(sprecher||AUFNAHME_ERZAEHLERIN)+'|'+text;
  let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;
  return h.toString(16).padStart(8,'0')}
const aufnahmePfad=(sprecher,text)=>'audio/vo/'+aufnahmeSchluessel(sprecher,text)+'.mp3';
if(typeof module!=='undefined')module.exports={aufnahmeSchluessel,aufnahmePfad,AUFNAHME_ERZAEHLERIN};
