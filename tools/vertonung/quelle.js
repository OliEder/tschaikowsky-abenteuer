"use strict";
/* Alle gesprochenen Zeilen des Spiels, aus derselben Quelle wie das Drehbuch (tools/drehbuch.js, erzeuge):
   Kennung, Sprecher, angezeigter Text, Schlüssel der Aufnahme (hash: Prüfzahl aus Sprecher und Text), Raum, Akt, Reihenfolge. Dazu die Rätselfragen (kein Sprecherkürzel, sie spricht die Erzählerin)
   und die gesprochenen Sätze der Bedienung (ansicht/). Gleiche Texte desselben Sprechers erscheinen einmal (Kennungen gesammelt). */
const path=require('path');
const{schluessel}=require('./gemeinsam.js');

const AKT_UEBERGREIFEND=0;
const RAUM_BEDIENUNG='bedienung',RAUM_UEBERGREIFEND='uebergreifend';

function rauemeUndAkte(D){
  const raeume={},akte=[];
  for(const a of D.AKTE||[]){
    akte.push({akt:a.akt,titel:a.titel,raeume:a.raeume});
    a.raeume.forEach((r,i)=>{raeume[r]={akt:a.akt,reihe:i,fertig:!!(D.RAEUME[r]&&D.RAEUME[r].fertig)}})}
  for(const r of Object.keys(D.RAEUME))if(!raeume[r])raeume[r]={akt:AKT_UEBERGREIFEND,reihe:999,fertig:!!D.RAEUME[r].fertig};
  return{raeume,akte}}

/* Raum und Akt aus dem Pfad der Stelle in den Daten */
function ortVonPfad(pfad,ctx){
  let m=/^RAEUME\.([a-z0-9_]+)\./.exec(pfad);
  if(m)return{raum:m[1],art:'zeile'};
  m=/^LEER\.([a-z0-9_]+)/.exec(pfad);
  if(m)return{raum:m[1],art:'leer'};
  m=/^AKTE\[(\d+)\]/.exec(pfad);
  if(m){const a=ctx.akte[+m[1]];return{raum:RAUM_UEBERGREIFEND,akt:a?a.akt:AKT_UEBERGREIFEND,art:'ausblick'}}
  return{raum:RAUM_UEBERGREIFEND,art:'zeile'}}

function zeilen(wurzel,opt={}){
  const DB=require(path.join(wurzel,'tools','drehbuch.js'));
  const D=opt.daten||require(path.join(wurzel,'raeume.js'));
  const e=DB.erzeuge({quelle:wurzel,stand:'x',daten:opt.daten});
  const{raeume,akte}=rauemeUndAkte(D);
  const ctx={akte:D.AKTE||[]};
  const aktFertig={};for(const[r,v]of Object.entries(raeume))if(v.fertig)aktFertig[v.akt]=true;
  const irgendeinFertig=Object.values(raeume).some(r=>r.fertig);
  const roh=[];
  e.zeilen.forEach((z,i)=>{
    const o=ortVonPfad(z.pfad||'',ctx),r=raeume[o.raum];
    const akt=o.akt!==undefined?o.akt:(r?r.akt:AKT_UEBERGREIFEND);
    const fertig=r&&o.raum!==RAUM_UEBERGREIFEND?r.fertig:(o.art==='ausblick'?!!aktFertig[akt]:irgendeinFertig);
    roh.push({kennung:z.id,sprecher:z.sp,text:z.tx,raum:o.raum,akt,fertig,art:o.art,pfad:z.pfad||'',reihe:i,raumReihe:r?r.reihe:999})});
  /* Rätselfragen: ohne Kürzel, gesprochen mit der Stimme der Erzählerin (app.js choice() und code() sprechen den Text) */
  const P=require(path.join(wurzel,'pruefung.js'));
  let n=0;
  for(const[rid,r]of Object.entries(D.RAEUME)){
    for(const o of r.orte||[]){
      const q=o.raetsel,frage=q&&(q.code||q.choice||q.hear||q.order||q.pairs);
      if(typeof frage==='string'&&frage&&!/^[A-Z]\|/.test(frage)){
        const rr=raeume[rid];
        roh.push({kennung:'FRAGE-'+rid+'-'+(o.id||n),sprecher:'E',text:frage,raum:rid,akt:rr.akt,fertig:rr.fertig,art:'frage',pfad:'RAEUME.'+rid+'.'+(o.id||'?')+'.raetsel',reihe:1e6+n++,raumReihe:rr.reihe,hinweis:'Rätselfrage ohne Sprecherkürzel (Erzählerin)'})}}}
  /* Gesprochene Sätze der Bedienung (ansicht/) */
  try{
    const T=DB.bedienTexte(DB.ansichtQuellen(null,wurzel));
    T.gesprochen.forEach((g,i)=>roh.push({kennung:'BED-'+String(i+1).padStart(2,'0'),sprecher:g.sp,text:g.tx,raum:RAUM_BEDIENUNG,akt:AKT_UEBERGREIFEND,fertig:irgendeinFertig,art:'bedienung',pfad:g.wo,reihe:2e6+i,raumReihe:999}))}
  catch(err){/* ohne ansicht/ nur ohne Bedienung */}
  return{roh,raeume,akte,daten:D}}

/* Filter und Zusammenfassen: gleiche Texte desselben Sprechers einmal. Reihenfolge des Spiels: Akt, Raum im Akt, Stelle. */
function waehle(q,opt={}){
  const{akt,raum,sprecher,auchUnfertige,mitLeer}=opt;
  const sortiert=[...q.roh].sort((a,b)=>(a.akt||99)-(b.akt||99)||a.raumReihe-b.raumReihe||a.reihe-b.reihe);
  const je=new Map(),aus=[];
  for(const z of sortiert){
    if(z.art==='leer'&&!mitLeer)continue;                         // Stimmungssätze LEER-… fallen weg (Entscheidung 19.12.)
    if(/^LEER-/.test(z.kennung)&&!mitLeer)continue;
    if(!auchUnfertige&&!z.fertig)continue;                        // neue Texte bleiben ungesprochen, solange ihr Raum fertig:false hat
    if(akt!==undefined&&akt!==null&&String(z.akt)!==String(akt))continue;
    if(raum&&z.raum!==raum)continue;
    if(sprecher&&z.sprecher!==sprecher)continue;
    const k=z.sprecher+'|'+z.text;
    if(je.has(k)){const v=je.get(k);v.kennungen.push(z.kennung);if(!v.orte.includes(z.raum))v.orte.push(z.raum);continue}
    const v={kennung:z.kennung,kennungen:[z.kennung],sprecher:z.sprecher,text:z.text,hash:schluessel(z.sprecher,z.text),raum:z.raum,orte:[z.raum],akt:z.akt,fertig:z.fertig,art:z.art,pfad:z.pfad,zeichen:[...z.text].length,hinweis:z.hinweis||null};
    je.set(k,v);aus.push(v)}
  /* Gleicher Text bei anderem Sprecher: nur eine Auskunft (kollision), keine Sperre mehr; der Schlüssel enthält den Sprecher, jeder hat seine Datei */
  const jeText=new Map();for(const v of aus){if(!jeText.has(v.text))jeText.set(v.text,[]);jeText.get(v.text).push(v)}
  for(const l of jeText.values())if(new Set(l.map(v=>v.sprecher)).size>1)for(const v of l)v.kollision=[...new Set(l.map(x=>x.sprecher))];
  return aus}

module.exports={zeilen,waehle,AKT_UEBERGREIFEND,RAUM_BEDIENUNG,RAUM_UEBERGREIFEND};
