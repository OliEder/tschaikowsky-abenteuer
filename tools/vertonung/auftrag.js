"use strict";
/* Befehl „auftrag“: schreibt für die gewählten Zeilen eine Auftragsdatei (JSON) für die Agentensitzung, die erzeugt.
   Je Aufnahme: Dienst, Stimme, Modell, Sprechfassung, Zieldatei, geschätzte Credits; gruppiert nach Dienst und Sprecher, mit Summen.
   Nie doppelt: Was schon erzeugt (Protokoll im Eingang), einsortiert (Kandidat) oder abgenommen ist, steht nicht noch einmal darin. */
const fs=require('fs'),path=require('path');
const L=require('./liste.js'),Bz=require('./besetzung.js');
const G=require('./gemeinsam.js'),{liesJson,schreibeJson,stelle,tag,deZahl}=G;

const STAPEL=20; // Aufnahmen je Stapel: vor jedem Stapel den Kontostand abfragen

/* Welche Nummern k einer Zeile schon vergeben sind (Eingang, erledigt, Kandidaten) */
function vergeben(p,hash){
  const k=new Set();
  const re=new RegExp('^'+hash+'-(\\d+)\\.(mp3|json)$');
  for(const ordner of[p.eingang,path.join(p.eingang,'erledigt'),p.kandidaten])
    if(fs.existsSync(ordner))for(const f of fs.readdirSync(ordner)){const m=re.exec(f);if(m)k.add(+m[1])}
  return k}

function plane(p,opt){
  const a=L.aufbauen(p,opt),neu=liesJson(p.neu,{}),warn=[],eintraege=[];
  for(const z of a.zeilen){
    const f=z.fassung,e=Bz.eintrag(a.b,z.sprecher);
    if(f.nurGeraeusch)continue;
    if(z.kollision){warn.push(z.kennung+': gleicher Text bei mehreren Sprechern ('+z.kollision.join(', ')+'), eine Datei: übersprungen');continue}
    if(!e||!e.dienst||!e.stimme||!e.stimme.kennung){warn.push(z.kennung+': Stimme der Rolle '+z.sprecher+' noch offen oder ohne Kennung: übersprungen');continue}
    if(!z.grundregel.ok){warn.push(z.kennung+': Sprechfassung verletzt die Grundregel ('+z.grundregel.grund+'): übersprungen');continue}
    if(z.stand==='abgenommen'||z.stand==='eingebaut'||z.stand==='alt')continue;
    const benutzt=vergeben(p,z.hash),n=f.anzahl,wunsch=neu[z.hash];
    const wollen=[];
    if(wunsch&&wunsch.offen){for(let i=0;i<(wunsch.anzahl||1);i++)wollen.push(Math.max(0,...benutzt,...wollen)+1)}
    else for(let k=1;k<=n;k++)if(!benutzt.has(k))wollen.push(k);
    for(const k of wollen)eintraege.push({id:z.hash+'-'+k,hash:z.hash,k,kennungen:z.kennungen,raum:z.raum,akt:z.akt,sprecher:z.sprecher,
      text:z.text,sprechfassung:f.text,zeichen:[...f.text].length,credits:Math.round([...f.text].length*Bz.kostenJeZeichen(a.b,z.sprecher)*10)/10,
      zaehlsatz:f.zaehlsatz,befunde:f.befunde,anmerkung:wunsch&&wunsch.offen?wunsch.grund||null:null,
      ziel:'eingang/'+z.hash+'-'+k+'.mp3',protokoll:'eingang/'+z.hash+'-'+k+'.json'})}
  return{a,eintraege,warn}}

function schreibe(p,opt,args){
  const{a,eintraege,warn}=plane(p,opt);
  const gruppen=[];
  for(const e of eintraege){
    let g=gruppen.find(x=>x.sprecher===e.sprecher);
    if(!g){const b=Bz.eintrag(a.b,e.sprecher),d=a.b.dienste[b.dienst];
      g={dienst:b.dienst,sprecher:e.sprecher,rolle:b.rolle,stimme:b.stimme,modell:b.modell||d.modell,nachbearbeitung:b.nachbearbeitung,kostenJeZeichen:Bz.kostenJeZeichen(a.b,e.sprecher),
        aufnahmen:[],zeichen:0,credits:0};gruppen.push(g)}
    g.aufnahmen.push(e);g.zeichen+=e.zeichen;g.credits=Math.round((g.credits+e.credits)*10)/10}
  gruppen.sort((x,y)=>x.dienst.localeCompare(y.dienst)||y.credits-x.credits);
  /* Stapel je Dienst in der Reihenfolge des Spiels */
  const stapel=[];
  for(const dienst of[...new Set(gruppen.map(g=>g.dienst))]){
    let akt=[],cr=0;
    const alle=gruppen.filter(g=>g.dienst===dienst).flatMap(g=>g.aufnahmen).sort((x,y)=>x.sprecher.localeCompare(y.sprecher));
    for(const e of alle){akt.push(e.id);cr+=e.credits;if(akt.length===STAPEL){stapel.push({dienst,aufnahmen:akt,credits:Math.round(cr*10)/10});akt=[];cr=0}}
    if(akt.length)stapel.push({dienst,aufnahmen:akt,credits:Math.round(cr*10)/10})}
  stapel.forEach((s,i)=>s.nr=i+1);
  const summe={aufnahmen:eintraege.length,zeichen:eintraege.reduce((n,e)=>n+e.zeichen,0),credits:Math.round(eintraege.reduce((n,e)=>n+e.credits,0)*10)/10,
    nachDienst:Object.fromEntries([...new Set(gruppen.map(g=>g.dienst))].map(d=>[d,{aufnahmen:gruppen.filter(g=>g.dienst===d).reduce((n,g)=>n+g.aufnahmen.length,0),credits:Math.round(gruppen.filter(g=>g.dienst===d).reduce((n,g)=>n+g.credits,0)*10)/10}]))};
  const name=args.name||('akt'+(opt.akt===undefined?'alle':opt.akt)+(opt.raum?'-'+opt.raum:'')+(opt.sprecher?'-'+opt.sprecher:''));
  const datei=path.join(p.auftraege,'auftrag-'+name+'.json');
  stelle(p.auftraege);
  const dok={erstellt:tag(),hinweis:'Von tools/vertonung erzeugt. Abarbeiten nach docs/vertonung/README.md: Kontostand je Stapel prüfen, nie doppelt erzeugen, je Aufnahme ein Protokoll an der Stelle „protokoll“.',
    arbeitsordner:p.arbeit,filter:{akt:opt.akt,raum:opt.raum||null,sprecher:opt.sprecher||null,auchUnfertige:!!opt.auchUnfertige},summe,stapel,gruppen,warnungen:warn};
  schreibeJson(datei,dok,1);
  console.log('Auftrag geschrieben: '+G.zeigPfad(p.wurzel,datei));
  console.log(summe.aufnahmen+' Aufnahmen, '+summe.zeichen+' Zeichen, rund '+deZahl(summe.credits,0)+' Credits; '+stapel.length+' Stapel zu je höchstens '+STAPEL+'.');
  for(const[d,s]of Object.entries(summe.nachDienst))console.log('  '+d+': '+s.aufnahmen+' Aufnahmen, rund '+deZahl(s.credits,0)+' Credits');
  for(const g of gruppen)console.log('  '+g.dienst+' / '+g.sprecher+' '+g.rolle+': '+g.aufnahmen.length+' Aufnahmen, '+g.zeichen+' Zeichen, rund '+deZahl(g.credits,0)+' Credits');
  for(const w of warn)console.log('Hinweis: '+w);
  if(!eintraege.length)console.log('Nichts zu erzeugen (alles schon erzeugt, einsortiert oder abgenommen, oder keine Zeile gewählt).');
  return dok}

module.exports={schreibe,plane,vergeben,STAPEL};
