"use strict";
/* Stand jeder Zeile: keine Aufnahme / vorläufig (Platzhalter aus einer lokalen Erzeugung, Feld „vorlaeufig“ im Nachweis: liegt in audio/vo, damit man das Spiel ganz hören kann, und wird durch die gewählte Stimme ersetzt) / Kandidat liegt vor / eingebaut (liegt in audio/vo, vom Auftraggeber noch nicht gehört) / abgenommen (er hat sie gehört und genommen; Feld „abgenommen“ im Nachweis) / veraltet (Text, Sprecher, Stimme, Einstellung oder Sprechfassung geändert),
   dazu „alt“ für Aufnahmen aus der Zeit vor dem Werkzeug (Datei in audio/vo ohne Eintrag in aufnahmen.json, Stimme der Rolle unverändert). */
const fs=require('fs'),path=require('path');
const{liesJson}=require('./gemeinsam.js');
const B=require('./besetzung.js');

/* Was auf der Platte liegt: Herkunftsnachweis, Dateien in audio/vo, Kandidaten */
function inventar(p){
  const nachweis=liesJson(p.aufnahmen,{aufnahmen:[]}).aufnahmen||[];
  const jeHash=new Map();for(const a of nachweis)jeHash.set(a.hash,a);
  const vo=new Set(fs.existsSync(p.vo)?fs.readdirSync(p.vo).filter(f=>/^[0-9a-f]{8}\.mp3$/.test(f)).map(f=>f.slice(0,8)):[]);
  const kandidaten=new Map();
  if(fs.existsSync(p.kandidaten))for(const f of fs.readdirSync(p.kandidaten).sort()){
    const m=/^([0-9a-f]{8})-(\d+)\.json$/.exec(f);if(!m)continue;
    let meta;try{meta=JSON.parse(fs.readFileSync(path.join(p.kandidaten,f),'utf8'))}catch(e){continue}
    if(!fs.existsSync(path.join(p.kandidaten,m[1]+'-'+m[2]+'.mp3')))continue;
    if(!kandidaten.has(m[1]))kandidaten.set(m[1],[]);
    kandidaten.get(m[1]).push(Object.assign({k:+m[2],datei:m[1]+'-'+m[2]+'.mp3'},meta))}
  return{nachweis,jeHash,vo,kandidaten}}

function standVon(z,fassung,b,inv){
  const e=inv.jeHash.get(z.hash),ein=B.einstellung(b,z.sprecher),gruende=[];
  const kand=(inv.kandidaten.get(z.hash)||[]).filter(k=>k.sprechfassung===fassung.text&&B.gleicheEinstellung(k.einstellung,ein));
  const kandAlt=(inv.kandidaten.get(z.hash)||[]).length-kand.length;
  let art='keine';
  if(fassung.nurGeraeusch)return{art:'kein Sprechtext',gruende:['nur Geräusch (Lautmalerei)'],kandidaten:0,kandidatenAlt:0};
  if(e&&e.vorlaeufig){
    if(e.sprecher!==z.sprecher)gruende.push('Sprecher geändert ('+e.sprecher+' → '+z.sprecher+')');
    if(!inv.vo.has(z.hash))gruende.push('Datei fehlt in audio/vo');
    if(gruende.length)art='veraltet';
    else{art='vorläufig';gruende.push('Platzhalter, lokal erzeugt ('+(e.modell||'?')+'); wird durch die Stimme der Rolle ersetzt')}}
  else if(e){
    if(e.sprecher!==z.sprecher)gruende.push('Sprecher geändert ('+e.sprecher+' → '+z.sprecher+')');
    if(ein&&!B.gleicheEinstellung(e.einstellung,ein))gruende.push('Stimme oder Einstellung der Rolle geändert');
    if(e.sprechfassung!==fassung.text)gruende.push('Sprechfassung geändert');
    if(!inv.vo.has(z.hash))gruende.push('Datei fehlt in audio/vo');
    art=gruende.length?'veraltet':e.abgenommen?'abgenommen':'eingebaut'}
  else if(inv.vo.has(z.hash)){
    const r=b.sprecher[z.sprecher];
    if(r&&r.bisherigeStimme&&r.stimme&&r.stimme.name&&r.stimme.name!==r.bisherigeStimme){gruende.push('Stimme der Rolle geändert (alt: '+r.bisherigeStimme+', jetzt: '+r.stimme.name+')');art='veraltet'}
    else if(r&&r.stand==='offen'){gruende.push('Stimme der Rolle noch offen, alte Aufnahme ohne Nachweis');art='alt'}
    else{gruende.push('Aufnahme aus der Zeit vor dem Werkzeug, ohne Nachweis');art='alt'}}
  if(art!=='abgenommen'&&art!=='eingebaut'&&kand.length)art='Kandidat';
  return{art,gruende,kandidaten:kand.length,kandidatenAlt:kandAlt}}

/* Aufnahmen, zu denen es keine Zeile mehr gibt (Text geändert): verwaist */
function verwaist(alleZeilen,inv){
  const hashes=new Set(alleZeilen.map(z=>z.hash));
  return{nachweis:inv.nachweis.filter(a=>!hashes.has(a.hash)).map(a=>a.hash),dateien:[...inv.vo].filter(h=>!hashes.has(h)&&!inv.jeHash.has(h)).sort()}}

module.exports={inventar,standVon,verwaist};
