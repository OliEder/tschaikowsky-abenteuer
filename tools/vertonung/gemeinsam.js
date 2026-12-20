"use strict";
/* Gemeinsame Helfer des Vertonungswerkzeugs: Hash wie im Spiel, JSON lesen und schreiben, Pfade, Ausführen von ffmpeg. */
const fs=require('fs'),path=require('path'),cp=require('child_process');

/* wie hash() in app.js: Dateiname der Aufnahme eines Textes (ohne Sprecherkürzel) */
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(16).padStart(8,'0')};

const standardWurzel=()=>path.resolve(__dirname,'..','..');
/* Alle Pfade eines Laufs; für Tests und die Probe lassen sie sich einzeln umlenken. */
function pfade(opt={}){
  const wurzel=path.resolve(opt.wurzel||standardWurzel());
  const arbeit=path.resolve(opt.arbeit||path.join(wurzel,'vertonung-arbeit'));
  const doku=path.resolve(opt.doku||path.join(wurzel,'docs','vertonung'));
  return{wurzel,arbeit,doku,
    vo:path.resolve(opt.vo||path.join(wurzel,'audio','vo')),
    besetzung:path.join(doku,'besetzung.json'),aussprache:path.join(doku,'aussprache.json'),
    sprechfassungen:path.join(doku,'sprechfassungen.json'),lautmalerei:path.join(doku,'lautmalerei.json'),
    zaehlstellen:path.join(doku,'zaehlstellen.json'),
    aufnahmen:path.resolve(opt.aufnahmen||path.join(doku,'aufnahmen.json')),
    eingang:path.join(arbeit,'eingang'),kandidaten:path.join(arbeit,'kandidaten'),auftraege:path.join(arbeit,'auftraege'),
    abnahme:path.join(arbeit,'abnahme'),alt:path.join(arbeit,'alt'),neu:path.join(arbeit,'neu.json'),
    ziel:path.join(arbeit,'ziel-lautheit.json')}}

const liesJson=(datei,standard)=>{
  if(!fs.existsSync(datei)){if(standard!==undefined)return standard;throw new Error('fehlt: '+datei)}
  try{return JSON.parse(fs.readFileSync(datei,'utf8'))}catch(e){throw new Error(datei+': '+e.message)}};
const schreibeJson=(datei,wert,eingerueckt=1)=>{fs.mkdirSync(path.dirname(datei),{recursive:true});fs.writeFileSync(datei,JSON.stringify(wert,null,eingerueckt)+'\n')};
const stelle=ordner=>fs.mkdirSync(ordner,{recursive:true});

/* ffmpeg und ffprobe: vorausgesetzt, mit klarer Meldung, wenn sie fehlen */
function werkzeug(name){
  const r=cp.spawnSync(name,['-version'],{encoding:'utf8'});
  if(r.error||r.status!==0)throw new Error(name+' fehlt oder läuft nicht. Dieses Werkzeug braucht ffmpeg und ffprobe im Pfad (macOS: brew install ffmpeg).');
  return true}
const prueft=()=>{werkzeug('ffmpeg');werkzeug('ffprobe')};
function ffmpeg(args,opt={}){
  const r=cp.spawnSync('ffmpeg',['-hide_banner','-nostdin','-y',...args],{encoding:opt.binaer?'buffer':'utf8',maxBuffer:1<<28});
  if(r.error)throw r.error;
  if(r.status!==0&&!opt.fehlerOk)throw new Error('ffmpeg: '+String(r.stderr).split('\n').slice(-6).join('\n'));
  return r}
function ffprobe(datei){
  const r=cp.spawnSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',datei],{encoding:'utf8'});
  if(r.error)throw r.error;
  if(r.status!==0)throw new Error('ffprobe: '+datei+': '+r.stderr.trim());
  const j=JSON.parse(r.stdout),s=(j.streams||[]).find(x=>x.codec_type==='audio')||{};
  return{dauer:+(j.format&&j.format.duration)||+s.duration||0,kbit:Math.round((+(j.format&&j.format.bit_rate)||+s.bit_rate||0)/1000),
    hz:+s.sample_rate||0,kanaele:s.channels||0,codec:s.codec_name||''}}

/* Pfad für die Ausgabe: relativ zum Projekt, wenn er darin liegt, sonst absolut */
const zeigPfad=(wurzel,pfad)=>{const r=path.relative(wurzel,pfad);return r.startsWith('..')?pfad:r};
const deZahl=(n,stellen=1)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:stellen,maximumFractionDigits:stellen});
const tag=()=>new Date().toISOString().slice(0,10);

module.exports={hash,pfade,liesJson,schreibeJson,stelle,prueft,werkzeug,ffmpeg,ffprobe,deZahl,zeigPfad,tag,standardWurzel};
