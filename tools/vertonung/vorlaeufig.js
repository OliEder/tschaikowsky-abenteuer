"use strict";
/* Befehl „vorlaeufig“: legt lokal erzeugte Platzhalter (zum Beispiel Qwen3-TTS) nach audio/vo, damit man Räume ganz hören kann, bevor ihre Stimmen gewählt und ihre Aufnahmen erzeugt sind
   (Entscheidung vom 21.12.2026). Nur für Zeilen ohne Aufnahme; im Nachweis steht „vorlaeufig“, der Stand heißt „vorläufig“, der Auftrag bestellt die Zeile weiter, und „uebernehmen“ ersetzt den Platzhalter.
   Aufruf: npm run vertonung -- vorlaeufig --quelle <Ordner mit <name>.mp3> --zeilen <Datei.json: [{sprecher,text,hash: Dateiname ohne Endung,rolle}]> --modell "<Modell>" [--akt 3] [--neu] */
const fs=require('fs'),path=require('path');
const L=require('./liste.js'),A=require('./audio.js');
const G=require('./gemeinsam.js'),{liesJson,stelle,tag}=G;
const{schreibeAufnahmen}=require('./uebernehmen.js');

function lauf(p,args){
  for(const k of['quelle','zeilen','modell'])if(!args[k]||args[k]===true)throw new Error('--'+k+' fehlt (Aufruf im Kopf von tools/vertonung/vorlaeufig.js).');
  const quelle=path.resolve(args.quelle),liste=liesJson(path.resolve(args.zeilen));
  const a=L.aufbauen(p,{auchUnfertige:true,mitLeer:true,akt:args.akt!==undefined?+args.akt:undefined});
  const jeHash=new Map(a.zeilen.map(z=>[z.hash,z]));
  const nachweis=liesJson(p.aufnahmen,{aufnahmen:[]}).aufnahmen||[];
  const ziel=A.zielwerte(p,false),bericht={abgelegt:0,uebersprungen:{}};
  const weg=grund=>{bericht.uebersprungen[grund]=(bericht.uebersprungen[grund]||0)+1};
  stelle(p.vo);
  for(const q of liste){
    const hash=G.schluessel(q.sprecher,q.text),z=jeHash.get(hash),mp3=path.join(quelle,q.hash+'.mp3');
    if(!z){weg('kein Satz im Spiel mit diesem Sprecher und Text (geändert oder anderer Akt)');continue}
    if(!fs.existsSync(mp3)){weg('Datei fehlt in der Quelle');continue}
    if(z.fassung.nurGeraeusch){weg('nur Geräusch');continue}
    if(z.stand!=='keine'&&!(z.stand==='vorläufig'&&args.neu)){weg('hat schon eine Aufnahme (Stand '+z.stand+')');continue}
    const log=A.bearbeite(mp3,path.join(p.vo,hash+'.mp3'),{},ziel);
    const stimme={name:'Platzhalterstimme '+(q.rolle||z.sprecher),art:'lokal'},ein={dienst:'lokal',stimme:stimme.name,stimmeName:stimme.name,modell:args.modell,nachbearbeitung:{}};
    const eintrag={hash,sprecher:z.sprecher,kennungen:z.kennungen,vorlaeufig:true,stimme,dienst:'lokal',modell:args.modell,nachbearbeitung:{},einstellung:ein,
      datum:tag(),sprechfassung:z.text,erzeugung:{erzeugt:true,dienst:'lokal',modell:args.modell,credits:0},bearbeitung:log,befund:'ungeprüft'};
    const i=nachweis.findIndex(x=>x.hash===hash);if(i>=0)nachweis[i]=eintrag;else nachweis.push(eintrag);
    bericht.abgelegt++}
  schreibeAufnahmen(p.aufnahmen,nachweis);
  console.log(bericht.abgelegt+' vorläufige Aufnahmen nach '+G.zeigPfad(p.wurzel,p.vo)+' gelegt (Nachweis: vorlaeufig).');
  for(const[g,n]of Object.entries(bericht.uebersprungen))console.log('Übersprungen ('+n+'): '+g);
  if(bericht.abgelegt)console.log('Nächste Schritte: npm run paket && npm run doku, dann npm test.');
  return bericht}

module.exports={lauf};
