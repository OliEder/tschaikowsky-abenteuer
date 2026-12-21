"use strict";
/* Verlauf der Takes: docs/vertonung/verlauf.json hält je Satz (Sprecher und Text) fest, welche Aufnahmen (Takes) es gab, was aus ihnen wurde
   (eingebaut, abgenommen, verworfen mit Grund) und welche als Outtake für den Bonus vorgemerkt sind; dazu Textwechsel (alter Hash → neuer Hash mit Grund).
   So bleibt nachvollziehbar, was geändert wurde und warum, auch wenn die Kandidaten selbst nicht im Git liegen. Schreibt nur „uebernehmen“. */
const fs=require('fs'),path=require('path');
const{liesJson,stelle}=require('./gemeinsam.js');

const pfad=p=>path.join(path.dirname(p.aufnahmen),'verlauf.json');
const nr=id=>+String(id).split('-')[1]||0;
const lies=p=>{const d=liesJson(pfad(p),{});return{saetze:d.saetze||{},textwechsel:d.textwechsel||[]}};
function schreibe(p,v){
  stelle(path.dirname(pfad(p)));
  const zeilen=Object.keys(v.saetze).sort().map(h=>JSON.stringify(h)+':'+JSON.stringify(v.saetze[h]));
  fs.writeFileSync(pfad(p),'{"hinweis":"Verlauf der Takes je Satz (Schlüssel: Prüfzahl aus Sprecher und Text, aufnahme.js; vor dem 21.12.2026 nur aus dem Text, Zuordnung in umstellung-2026-12-21.json), geschrieben von tools/vertonung (uebernehmen). Nicht von Hand ändern.",\n"textwechsel":'+JSON.stringify(v.textwechsel)+',\n"saetze":{\n'+zeilen.join(',\n')+'\n}}\n')}
function satz(v,z){
  return v.saetze[z.hash]||(v.saetze[z.hash]={kennung:z.kennung||(z.kennungen&&z.kennungen[0])||null,sprecher:z.sprecher,text:z.text,takes:[]})}
/* einen Take anlegen oder ergänzen */
function take(v,z,kandidat,felder){
  const s=satz(v,z);let t=s.takes.find(x=>x.kandidat===kandidat);
  if(!t){t={kandidat};s.takes.push(t);s.takes.sort((a,b)=>nr(a.kandidat)-nr(b.kandidat))}
  return Object.assign(t,felder)}
/* rein: „neu erzeugen“ mit diesem Grund ist schon erledigt, wenn ein Take damit verworfen wurde und es einen jüngeren Kandidaten gibt */
function schonErledigt(v,hash,grund,nummern){
  const s=v.saetze[hash];if(!s)return false;
  const alt=s.takes.filter(t=>t.urteil==='verworfen'&&t.grund===grund).map(t=>nr(t.kandidat));
  return alt.length>0&&nummern.some(k=>k>Math.max(...alt))}

module.exports={pfad,lies,schreibe,satz,take,schonErledigt,nr};
