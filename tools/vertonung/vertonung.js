#!/usr/bin/env node
"use strict";
/* Vertonungswerkzeug: bereitet die Aufnahmen aller gesprochenen Texte vor, sortiert sie ein, prüft sie und zeigt sie zur Abnahme.
   Aufruf: npm run vertonung -- <befehl> [--akt 1] [--raum markt] [--sprecher T] [--auch-unfertige] [--json]
   Befehle: liste, auftrag, einsortieren, pruefen, abnahme, uebernehmen, vorlaeufig (siehe docs/vertonung/README.md).
   Das Werkzeug erzeugt nichts selbst und fragt kein Netz an: Erzeugt wird in einer Agentensitzung mit Artlist und ElevenLabs. */
const G=require('./gemeinsam.js');

function lies(argv){
  const a={_:[]};
  for(let i=0;i<argv.length;i++){
    const t=argv[i];
    if(t.startsWith('--')){
      const k=t.slice(2).replace(/-([a-z])/g,(m,c)=>c.toUpperCase());
      const n=argv[i+1];
      if(n!==undefined&&!n.startsWith('--')){a[k]=n;i++}else a[k]=true}
    else a._.push(t)}
  return a}

const waehlOpt=a=>({akt:a.akt!==undefined?(a.akt==='uebergreifend'?0:+a.akt):undefined,raum:a.raum,sprecher:a.sprecher,auchUnfertige:!!a.auchUnfertige,mitLeer:!!a.mitLeer});
const pfadOpt=a=>({wurzel:a.wurzel,arbeit:a.arbeit,doku:a.doku,vo:a.vo,aufnahmen:a.aufnahmen});

const BEFEHLE={
  liste:(p,a)=>require('./liste.js').ausgeben(p,waehlOpt(a),{json:!!a.json,nurOffen:!!a.nurOffen}),
  auftrag:(p,a)=>require('./auftrag.js').schreibe(p,waehlOpt(a),a),
  einsortieren:(p,a)=>require('./einsortieren.js').lauf(p,a),
  pruefen:(p,a)=>require('./pruefen.js').lauf(p,a),
  abnahme:(p,a)=>require('./abnahme.js').schreibe(p,waehlOpt(a),a),
  uebernehmen:(p,a)=>require('./uebernehmen.js').lauf(p,a),
  vorlaeufig:(p,a)=>require('./vorlaeufig.js').lauf(p,a)};

function haupt(argv){
  const a=lies(argv),befehl=a._[0];
  if(!befehl||a.hilfe||!BEFEHLE[befehl]){
    console.log('Aufruf: npm run vertonung -- <befehl> [--akt 1] [--raum <raum>] [--sprecher <Kürzel>] [--auch-unfertige] [--json]\nBefehle: '+Object.keys(BEFEHLE).join(', ')+'\nMehr: docs/vertonung/README.md');
    return befehl&&!BEFEHLE[befehl]?2:0}
  try{
    if(befehl!=='liste'&&befehl!=='auftrag'&&befehl!=='abnahme')G.prueft();
    BEFEHLE[befehl](G.pfade(pfadOpt(a)),a);return 0}
  catch(e){console.error('Vertonung: '+e.message);if(process.env.VERTONUNG_FEHLER)console.error(e.stack);return 1}}

if(require.main===module)process.exit(haupt(process.argv.slice(2)));
module.exports={haupt,lies};
