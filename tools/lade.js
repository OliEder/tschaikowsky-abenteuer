"use strict";
/* Lader: führt die Skripte der Seite (skripte.json) in Node so aus, wie der Browser klassische Skripte lädt:
   in Ladereihenfolge, in EINEM gemeinsamen Kontext; was ein Skript auf oberster Ebene mit const, let, function oder class deklariert,
   sehen die folgenden Skripte. Rückgabe: ein Objekt mit den verlangten Namen.
   Aufruf:  const{massstab,RAEUME}=lade(['massstab','RAEUME']);
            lade(['naechster'],{bis:'ansicht/rein.js'})   nur die Skripte bis einschließlich dieser Datei (Präfix der Liste)
            lade(['abspannZeilen'],{nur:['ansicht/ende.js']})  nur diese Skripte, in der Reihenfolge der Liste
            lade([],{root:Ordner,isoliert:true})       Skripte eines anderen Ordners, in einem frischen Kontext
   Ohne bis und nur werden alle Skripte außer denen in NUR_BROWSER geladen (siehe dort).
   Zwei Arten des Kontexts:
   - Standard: der Kontext dieses Prozesses (vm.runInThisContext). Jedes Skript wird je Prozess höchstens einmal ausgeführt, ein zweiter
     Aufruf ergänzt nur, was fehlt. Vorteil: Arrays und Objekte stammen aus demselben „Realm“ wie die der Tests, assert.deepEqual vergleicht sie richtig.
   - isoliert:true: ein frischer Kontext (vm.createContext) für diesen einen Aufruf; sauber getrennt, aber Arrays und Objekte haben andere Prototypen,
     deshalb vergleicht assert.deepEqual sie nicht mit Literalen der Tests (JSON-Umweg oder deepEqual auf Teile).
   Nicht möglich: Skripte, die beim Laden den Browser brauchen (document, window, localStorage, Audio auf oberster Ebene). Heute nur app.js; es steht
   deshalb in NUR_BROWSER und fehlt im Standard. Platzhalter gibt es nur im isolierten Kontext (opt.platzhalter, Name → Wert); im Standardkontext
   (dem Kontext dieses Prozesses) wäre ein Platzhalter eine Änderung der globalen Umgebung des Prozesses, die dieses Werkzeug nicht macht.
   Die anderen Skripte (auch ansicht.js, offline.js) laden in Node ohne Platzhalter, weil sie vor dem Zugriff auf den Browser mit typeof prüfen.
   Ein Fehler beim Laden nennt Datei und Zeile. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

const NUR_BROWSER=['app.js']; // greift beim Laden auf document und localStorage zu
const WURZEL=path.join(__dirname,'..');
const geladen=new Set(); // Standardkontext: absolute Pfade der Skripte, die dieser Prozess schon ausgeführt hat

function liste(root){
  const datei=path.join(root,'skripte.json');
  let l;
  try{l=JSON.parse(fs.readFileSync(datei,'utf8'))}catch(e){throw new Error('skripte.json nicht lesbar ('+datei+'): '+e.message)}
  if(!Array.isArray(l)||!l.every(s=>typeof s==='string'))throw new Error('skripte.json: eine Liste von Dateinamen erwartet');
  return l}

function wahl(alle,opt){
  if(opt.nur){
    const fehl=opt.nur.filter(f=>!alle.includes(f));
    if(fehl.length)throw new Error('nicht in skripte.json: '+fehl.join(', '));
    return alle.filter(f=>opt.nur.includes(f))}
  if(opt.bis){
    const i=alle.indexOf(opt.bis);
    if(i<0)throw new Error('nicht in skripte.json: '+opt.bis);
    return alle.slice(0,i+1)}
  return alle.filter(f=>!NUR_BROWSER.includes(f))}

function fuehreAus(root,rel,ctx){
  const abs=path.join(root,rel);
  let text;
  try{text=fs.readFileSync(abs,'utf8')}catch(e){throw new Error(rel+': Datei nicht lesbar ('+e.message+')')}
  try{
    const s=new vm.Script(text,{filename:abs});
    return ctx?s.runInContext(ctx):s.runInThisContext()}
  catch(e){
    const m=String(e&&e.stack||'').match(new RegExp(abs.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+':(\\d+)'));
    const x=new Error(rel+(m?', Zeile '+m[1]:'')+': '+(e&&e.name?e.name+': ':'')+(e&&e.message||e));
    x.cause=e;throw x}}

function lade(namen=[],opt={}){
  const root=opt.root?path.resolve(opt.root):WURZEL,dateien=wahl(liste(root),opt);
  const ctx=opt.isoliert?vm.createContext({console,...(opt.platzhalter||{})}):null;
  for(const rel of dateien){
    if(ctx){fuehreAus(root,rel,ctx);continue}
    const abs=path.join(root,rel);
    if(geladen.has(abs))continue;
    fuehreAus(root,rel,null);geladen.add(abs)}
  const frage=js=>ctx?vm.runInContext(js,ctx):vm.runInThisContext(js);
  const aus={};
  for(const n of namen){
    if(!/^[A-Za-z_$][\w$]*$/.test(n))throw new Error('ungültiger Name: '+n);
    if(frage('typeof '+n)==='undefined')throw new Error('unbekannter Name: '+n+' (in keinem der geladenen Skripte: '+dateien.join(', ')+')');
    aus[n]=frage(n)}
  return aus}

module.exports={lade,liste,NUR_BROWSER};
