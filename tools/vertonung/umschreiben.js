"use strict";
/* Gespeicherte Urteile der Abnahmeseite auf die neuen Schlüssel umschreiben (Umstellung vom 21.12.2026, tools/aufnahmen-umstellen.js).
   Die Seite legt ihre Urteile im localStorage ihres Browsers ab, Schlüssel 'nuss-vertonung-<name>': { <Schlüssel der Zeile>: { urteil, kandidat, sprecher, grund, outtake, … } },
   bis zur Umstellung mit der Prüfzahl nur aus dem Text. Die Seite trägt die Zuordnung (Schlüssel alt → Sprecher → Schlüssel neu) und schreibt beim Laden einmal um, ohne Verlust.
   Die Funktion steht hier, damit ein Test sie prüft, und wird mit toString() in die Seite gesetzt: Sie darf nichts aus ihrer Umgebung brauchen. */
function urteileUmschreiben(ent,um){
  const aus={},ersetzt=[];let anders=false;
  const einziger=o=>{const k=Object.keys(o);return k.length===1?o[k[0]]:null};
  for(const h of Object.keys(ent)){
    const e=ent[h],zu=um&&um[h]&&typeof um[h]==='object'?um[h]:null;
    /* mit Sprecher im Urteil entscheidet er; ohne Sprecher nur ein eindeutiger alter Schlüssel */
    const neu=zu?(e&&e.sprecher?zu[e.sprecher]:einziger(zu)):null;
    if(!neu||neu===h){if(!(h in aus))aus[h]=e;continue}
    ersetzt.push([h,neu,e])}
  for(const[h,neu,e]of ersetzt){
    if(neu in ent||neu in aus){anders=true;continue} // schon unter dem neuen Schlüssel gespeichert (später entschieden): das Neuere bleibt
    const c=Object.assign({},e),uml=id=>typeof id==='string'&&id.startsWith(h+'-')?neu+id.slice(h.length):id;
    if(c.kandidat!==undefined)c.kandidat=uml(c.kandidat);
    if(Array.isArray(c.outtake))c.outtake=c.outtake.map(uml);
    aus[neu]=c;anders=true}
  return{ent:aus,anders}}
module.exports={urteileUmschreiben};
