"use strict";
/* Spielesammlung: erzeugt staende.json, je Aufgabe einen Spielstand, in dem sie genau so beginnt wie im Spiel.
   Aufruf:  node werkstatt/spiele/erzeuge.js          (schreibt werkstatt/spiele/staende.json)
   Wie die Stände entstehen: Die Suchläufe der Tests (pruefung.js, loesbar mit alle:true) spielen die Welt durch, Akt 1 und 2 vom Anfang, Akt 3 vom Ende von Akt 2, Akt 4
   vom Ende von Akt 3 (so wie tests/raeume-akt3.test.js und -akt4.test.js). Sie liefern jeden erreichbaren Zustand. Für eine Aufgabe gilt der Zustand mit den wenigsten Flaggen,
   in dem sie sich auslösen lässt (WELT.ausloesen: nicht gesperrt, nicht unsichtbar, nicht schon gelöst), das Kind im richtigen Raum steht und beim Betreten nichts ausgelöst würde
   (WELT.eintritt). Braucht der Ort einen Gegenstand (mit), liegt er in der Hand. Nichts wird von Hand gesetzt.
   Veraltet die Datei (Daten geändert), nennt tests/werkstatt-spiele.test.js die Aufgaben, deren Stand nicht mehr trägt oder fehlt: dann dieses Skript neu laufen lassen. */
const fs=require('node:fs'),path=require('node:path');
const WURZEL=path.join(__dirname,'..','..');
const PRUEFUNG=require(path.join(WURZEL,'pruefung.js')),WELT=require(path.join(WURZEL,'welt.js'));
const D=require(path.join(WURZEL,'raeume.js'));
const Takt=require(path.join(WURZEL,'ansicht','notenspiel','rein.js'));
const L=require('./liste.js');
const{RAEUME,KOMBI,KARTE,START,ZIEL,AKTE}=D;
const DATEI=path.join(__dirname,'staende.json');

/* alle erreichbaren Zustände der vier Akte (je Suchlauf der Tests) */
function zustaende(){
  const l2=PRUEFUNG.loesbar(RAEUME,KOMBI,START,ZIEL,{karte:KARTE,max:50000,alle:true,halt:z=>!!z.flaggen.akt2_ende});
  const e2=WELT.klon(l2.alle.find(z=>z.flaggen.akt2_ende));
  const l3=PRUEFUNG.loesbar(RAEUME,KOMBI,e2,z=>!!z.flaggen.akt3_ende,{karte:KARTE,max:50000,alle:true,halt:z=>!!z.flaggen.akt3_ende});
  const e3=WELT.klon(l3.alle.find(z=>z.flaggen.akt3_ende));
  const l4=PRUEFUNG.loesbar(RAEUME,KOMBI,e3,z=>!!z.flaggen.akt4_ende&&AKTE[3].ziel(z),{karte:KARTE,max:50000,alle:true});
  const alle=[...l2.alle,...l3.alle,...l4.alle];
  const seen=new Set(),aus=[];
  for(const z of alle){const k=JSON.stringify([z.raum,z.tasche,Object.keys(z.flaggen).sort(),Object.keys(z.erledigt).sort(),z.blaetter]);if(!seen.has(k)){seen.add(k);aus.push(z)}}
  return aus.map(z=>({z,n:Object.keys(z.flaggen).length})).sort((a,b)=>a.n-b.n||JSON.stringify(a.z).localeCompare(JSON.stringify(b.z))).map(x=>x.z)}

const ohneWirkung=['gesperrt','unsichtbar','leer','passt_nicht'];
/* Trägt der Zustand z die Aufgabe a? Gibt den Zustand zurück, wie er in staende.json stehen soll (mit der richtigen Hand), oder null.
   Gilt für jeden Fund der Suche und für jeden gespeicherten Stand (der Test prüft damit, ob staende.json noch zu den Daten passt). */
function tauglich(a,z){
  const t=a.start,frei=!WELT.eintritt(z,RAEUME); // beim Betreten des Raums darf nichts von selbst anfangen
  if(!frei)return null;
  const mit=hand=>Object.assign(WELT.klon(z),{hand});
  if(t.typ==='ort'){
    const o=RAEUME[t.raum].orte.find(x=>x.id===t.ort);
    if(z.raum!==t.raum||!WELT.sichtbar(z,o)||z.erledigt[t.raum+'.'+o.id])return null;
    const hand=o.mit&&z.tasche.includes(o.mit)?o.mit:null,c=WELT.klon(z);c.hand=hand;
    const r=WELT.ausloesen(c,RAEUME,o.id,hand,()=>.5);
    if(ohneWirkung.includes(r.art)||(o.art==='raetsel'&&r.art!=='raetsel'))return null;
    if(typeof o.spielbar==='string'&&WELT.spielen(c,RAEUME,o.id,D.KATALOG).melodien.length===0)return null; // das große Instrument bietet „Selbst spielen“ erst an, wenn ein Stück bekannt ist
    return mit(hand)}
  if(t.typ==='blatt'){const k=KOMBI.find(x=>x.id===t.blatt);return WELT.teile(k).every(g=>z.tasche.includes(g))&&!z.flaggen[k.flagge]?mit(null):null}
  if(t.typ==='notenspiel')return z.flaggen['gehoert:marsch']&&z.flaggen['kennt:marsch']?mit(null):null;
  if(t.typ==='aktende')return z.flaggen['akt'+t.akt+'_ende']&&!z.flaggen['akt'+(t.akt+1)+'_ende']&&!z.flaggen['auftrag'+(t.akt+1)]&&AKTE[t.akt-1].ziel(z)?mit(null):null; // der Akt ist zu Ende, der nächste noch nicht begonnen
  if(t.typ==='finale'){
    if(z.raum!=='loge'||!z.flaggen.finale||z.flaggen.akt4_ende)return null;
    return RAEUME.loge.orte.some(o=>/^prog\d+$/.test(o.id)&&WELT.sichtbar(z,o))?mit(null):null}
  return null}

function bauen(){
  const Z=zustaende();
  const liste=L.aufgaben({...D,Takt});
  const staende={},ohne=[];
  for(const a of liste){
    if(!a.startbar)continue;
    /* Wenigste Flaggen zuerst (Z ist so sortiert); am Ende eines Akts der Stand mit dem meisten Fortschritt (das Fenster zeigt, was das Kind geschafft hat) */
    const folge=a.start.typ==='aktende'?[...Z].reverse():Z;
    let s=null;for(const z of folge){s=tauglich(a,z);if(s)break}
    if(s)staende[a.id]=L.packe(s);else ohne.push(a.id)}
  return{staende,ohne,anzahl:liste.length,zustaende:Z.length}}

if(require.main===module){
  const e=bauen();
  const ausgabe=JSON.stringify({hinweis:'Erzeugt mit node werkstatt/spiele/erzeuge.js, nicht von Hand ändern.',staende:e.staende},null,0)+'\n';
  fs.writeFileSync(DATEI,ausgabe);
  console.log(`staende.json: ${Object.keys(e.staende).length} Stände für ${e.anzahl} Aufgaben (${e.zustaende} Zustände durchsucht), ${(ausgabe.length/1024).toFixed(0)} KB`);
  if(e.ohne.length){console.log('OHNE Stand: '+e.ohne.join(', '));process.exitCode=1}}
module.exports={zustaende,tauglich,bauen,DATEI};
