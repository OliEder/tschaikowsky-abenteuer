"use strict";
/* Befehl „einsortieren“: nimmt die heruntergeladenen Dateien aus dem Eingang (vertonung-arbeit/eingang/<hash>-<k>.mp3 mit Protokoll <hash>-<k>.json),
   ordnet sie über das Protokoll ihrer Zeile zu, bearbeitet sie nach (Tempo, Formanten laut Besetzung, Stille kürzen, Lautheit angleichen, Format der vorhandenen Dateien)
   und legt sie als Kandidat in vertonung-arbeit/kandidaten/ ab. Nach audio/vo kommt nichts: Das tut erst „uebernehmen“ nach der Abnahme. */
const fs=require('fs'),path=require('path');
const L=require('./liste.js'),A=require('./audio.js'),Bz=require('./besetzung.js');
const G=require('./gemeinsam.js'),{liesJson,schreibeJson,stelle,ffprobe,tag}=G;

function lauf(p,args){
  if(!fs.existsSync(p.eingang)){console.log('Kein Eingang: '+p.eingang+' (dort liegen die heruntergeladenen Dateien als <hash>-<k>.mp3 mit <hash>-<k>.json).');return{einsortiert:0}}
  const dateien=fs.readdirSync(p.eingang).filter(f=>/^[0-9a-f]{8}-\d+\.mp3$/.test(f)).sort();
  if(!dateien.length){console.log('Der Eingang ist leer.');return{einsortiert:0}}
  const a=L.aufbauen(p,{auchUnfertige:true,mitLeer:true});
  const jeHash=new Map(a.zeilen.map(z=>[z.hash,z]));
  const ziel=A.zielwerte(p,!!args.lautheitNeu);
  console.log('Zielpegel '+ziel.lufs+' LUFS (Mittel der '+ziel.gemessen+' vorhandenen Aufnahmen), Format '+ziel.format.kbit+' kbit/s, '+ziel.format.hz+' Hz, '+(ziel.format.kanaele===1?'mono':'stereo')+'.');
  stelle(p.kandidaten);stelle(path.join(p.eingang,'erledigt'));
  const bericht={einsortiert:0,uebersprungen:[]};
  for(const f of dateien){
    const id=f.slice(0,-4),[hash,k]=id.split('-'),z=jeHash.get(hash);
    const prot=liesJson(path.join(p.eingang,id+'.json'),null);
    if(!z){bericht.uebersprungen.push(f+': kein Satz im Spiel mit diesem Hash (Text geändert?)');continue}
    if(!prot&&!args.ohneProtokoll){bericht.uebersprungen.push(f+': ohne Protokoll '+id+'.json (erzeugt ja/nein, Kennung der Erzeugung, Credits)');continue}
    if(prot&&prot.erzeugt===false){bericht.uebersprungen.push(f+': Protokoll sagt erzeugt:false');continue}
    const e=Bz.eintrag(a.b,z.sprecher);
    if(!e||!e.dienst){bericht.uebersprungen.push(f+': Stimme der Rolle '+z.sprecher+' offen');continue}
    const aus=path.join(p.kandidaten,id+'.mp3');
    if(fs.existsSync(aus)&&!args.neu){bericht.uebersprungen.push(f+': Kandidat liegt schon vor (--neu zum Ersetzen)');continue}
    let log;
    try{log=A.bearbeite(path.join(p.eingang,f),aus,e.nachbearbeitung,ziel)}
    catch(err){bericht.uebersprungen.push(f+': '+err.message);continue}
    const info=ffprobe(aus);
    schreibeJson(path.join(p.kandidaten,id+'.json'),{hash,k:+k,sprecher:z.sprecher,kennungen:z.kennungen,text:z.text,sprechfassung:z.sprechfassung,
      einstellung:Bz.einstellung(a.b,z.sprecher),erzeugung:prot||null,bearbeitung:log,dauer:Math.round(info.dauer*100)/100,erstellt:tag()});
    fs.renameSync(path.join(p.eingang,f),path.join(p.eingang,'erledigt',f));
    if(prot)fs.renameSync(path.join(p.eingang,id+'.json'),path.join(p.eingang,'erledigt',id+'.json'));
    bericht.einsortiert++;
    console.log('  '+id+'  '+z.sprecher+'  '+info.dauer.toFixed(1)+' s  Verstärkung '+(log.gain>=0?'+':'')+log.gain+' dB'+(log.tempo?', Tempo '+log.tempo:'')+(log.formanten?', Formanten '+log.formanten:''))}
  console.log(bericht.einsortiert+' Kandidaten abgelegt in '+G.zeigPfad(p.wurzel,p.kandidaten)+'.');
  for(const u of bericht.uebersprungen)console.log('Übersprungen: '+u);
  if(bericht.einsortiert)console.log('Weiter: npm run vertonung -- pruefen');
  return bericht}

module.exports={lauf};
