"use strict";
/* Prüfung der Spielwelt-Daten und Suchlauf auf Lösbarkeit. Nur für Tests in Node, wird nicht im Browser geladen.
   Reihenfolge: zuerst pruefen (Form, Typen, Verweise), dann loesbar (setzt fehlerfreie Daten voraus).
   Große Welten werden je Akt mit eigenem Start und Ziel geprüft, damit der Suchlauf unter der Grenze max bleibt. */
const WELT=require('./welt.js');

const ARTEN=['ansehen','gegenstand','figur','raetsel','ausgang'];
const DARSTELLUNGEN=['platz','tuer','karte'];
const RAETSEL=['code','choice','hear','order','pairs','game'];
const SPIELE=['mice','catch','conduct','melody','sort','klang','orchestra','memory','duel']; // spiegelt GAMES in app.js; art fehlt mit Absicht: in app.js ein eigener Schritt, ansicht.js startet nur GAMES
const ZEILE=/^[ETPK]\|\S/; // Sprecher E Erzählerin, T Tschaikowski, P Pip, K Mäusekönig, dann "|" und Text
const BREITE=160,HOEHE=100; // Bereich der Koordinaten in einem Raum

const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=s=>typeof s==='string'&&s.trim()!=='';
const zahl=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max;
const hat=(o,k)=>obj(o)&&Object.hasOwn(o,k);
const paar=p=>Array.isArray(p)&&p.length===2&&p.every(text);
const punkt=p=>Array.isArray(p)&&p.length===2&&zahl(p[0],BREITE)&&zahl(p[1],HOEHE);
const orteOk=r=>obj(r)&&Array.isArray(r.orte); // mehr setzen Quellen und Ortprüfung nicht voraus: ein Formfehler im Raum erzeugt keine Folgefehler
const name=(rid,o,i)=>WELT.key(rid,obj(o)&&text(o.id)?o.id:'#'+(i+1));
const alle=R=>Object.entries(R).flatMap(([rid,r])=>orteOk(r)?r.orte.flatMap((o,i)=>obj(o)?[[rid,o,name(rid,o,i)]]:[]):[]); // [Raum, Ort, "raum.ort"]
/* Rohe Zeilen aus Listenfeldern (ein Feld, das keine Liste ist, wird über fe gemeldet) und ihre Prüfung */
const sammle=(o,namen,fe)=>namen.flatMap(n=>o[n]===undefined?[]:Array.isArray(o[n])?o[n]:(fe(n+' muss eine Liste sein'),[]));
const zeilen=(zl,fe)=>{for(const z of zl)if(!(typeof z==='string'&&ZEILE.test(z)))fe('Zeile ohne gültigen Sprecher: '+z)};

/* Aufbau eines Rätsels: genau eine Art, dazu ihre Pflichtfelder */
function pruefeRaetsel(q,fe){
  const arten=RAETSEL.filter(a=>q[a]!==undefined),a=arten[0];
  if(arten.length!==1)return fe('Rätsel braucht genau eine Art von '+RAETSEL.join(', ')+', hat aber '+(arten.join(', ')||'keine'));
  if(a==='game'){if(!SPIELE.includes(q.game))fe('unbekanntes Spiel '+q.game)}
  else if(!text(q[a]))fe(''+a+' braucht einen Fragetext');
  if(a==='code'&&!(typeof q.ans==='string'&&/^\d{4}$/.test(q.ans)))fe('ans muss ein String aus genau vier Ziffern sein');
  if((a==='choice'||a==='hear')&&!(Array.isArray(q.a)&&q.a.length>=2&&q.a.every(text)&&new Set(q.a).size===q.a.length))fe('a braucht mindestens zwei verschiedene Antworten (die richtige zuerst)');
  if(a==='hear'&&!text(q.clip))fe('hear braucht clip');
  if(a==='order'&&!(Array.isArray(q.items)&&q.items.length>=2&&q.items.every(text)))fe('order braucht items mit mindestens zwei Einträgen');
  if(a==='pairs'&&!(Array.isArray(q.p)&&q.p.length&&q.p.every(paar)))fe('pairs braucht p als Liste von Paaren [links, rechts]')}

/* Ein Raum für sich: Form, Laufbahn, Eingänge */
function pruefeRaum(rid,r){
  if(!obj(r))return[rid+': Raum ist kein Objekt'];
  const f=[],fe=m=>f.push(rid+': '+m);
  if(!Array.isArray(r.orte))fe('orte muss eine Liste sein');
  if(!obj(r.eingaenge))fe('eingaenge muss ein Objekt sein');
  else for(const[n,p]of Object.entries(r.eingaenge))if(!punkt(p))fe('Eingang '+n+' muss [x,y] im Bereich sein');
  if(!Array.isArray(r.weg))fe('weg muss eine Liste sein');
  else{if(r.weg.length<2)fe('Laufbahn braucht mindestens 2 Punkte');
    r.weg.forEach((p,i)=>{if(!punkt(p))fe('weg-Punkt '+(i+1)+' muss [x,y] im Bereich sein')})}
  return f}

/* Reaktionen als Objekte und sonst eines Orts mit Zustand. Gibt die Zeilen zurück, die noch auf ihren Sprecher zu prüfen sind. */
function pruefeZustand(o,fe){
  const zl=[],re=o.reaktionen===undefined?[]:o.reaktionen;
  if(!Array.isArray(re))fe('reaktionen muss eine Liste sein');
  else if(!re.every(obj))fe('Reaktionen: entweder Listen von Listen oder Objekte');
  else{
    const ids=new Set();
    re.forEach((r,i)=>{
      const m=t=>fe('Reaktion '+(text(r.id)?r.id:'Nr. '+(i+1))+': '+t);
      if(!text(r.id))m('id fehlt');else{if(ids.has(r.id))fe('doppelte Reaktions-id '+r.id);ids.add(r.id)}
      if(Array.isArray(r.lines)&&r.lines.length)zl.push(...r.lines);else m('lines fehlt (Liste nichtleerer Zeilen)');
      if(r.wissen!==undefined&&!text(r.wissen))m('wissen muss ein Text sein');
      for(const n of['wenn','nicht'])if(r[n]!==undefined&&!(Array.isArray(r[n])&&r[n].every(text)))m(n+' muss eine Liste von Flaggen sein');
      if(r.verweis!==undefined){
        if(!text(r.wissen))m('verweis braucht wissen');
        if(Array.isArray(r.verweis)&&r.verweis.length)zl.push(...r.verweis);else m('verweis muss eine nichtleere Liste sein')}})}
  if(o.sonst!==undefined){
    if(Array.isArray(o.sonst)&&o.sonst.every(l=>Array.isArray(l)&&l.length))zl.push(...o.sonst.flat());else fe('sonst muss eine Liste nichtleerer Listen sein')}
  return zl}

/* Ein Ort für sich: Pflichtfelder, Typen, Bereiche, Zeilen. Verweise auf anderes prüft pruefeVerweise. */
function pruefeOrt(k,o){
  if(!obj(o))return[k+': Ort ist kein Objekt'];
  const f=[],fe=m=>f.push(k+': '+m),zl=sammle(o,['lines','nach','hinweise'],fe);
  if(!text(o.id))fe('id fehlt');
  if(!text(o.cap))fe('cap fehlt');
  for(const[n,max]of[['x',BREITE],['y',HOEHE]])if(!zahl(o[n],max))fe(n+' muss eine Zahl von 0 bis '+max+' sein');
  if(!ARTEN.includes(o.art))fe('unbekannte Art '+o.art);
  for(const n of['gibt','flagge','blatt','mit'])if(o[n]!==undefined&&!text(o[n]))fe(n+' muss ein Text sein');
  if(o.braucht!==undefined&&!(Array.isArray(o.braucht)&&o.braucht.every(text)))fe('braucht muss eine Liste von Flaggen sein');
  if(Array.isArray(o.hinweise)&&o.hinweise.length!==3)fe('Hinweise brauchen genau 3 Stufen');
  if((o.mit||(o.braucht&&o.braucht.length))&&o.sperrgrund===undefined)fe('braucht einen sperrgrund, weil er mit/braucht hat');
  if(o.sperrgrund!==undefined)zl.push(o.sperrgrund);
  const mitZustand=['ansehen','figur'].includes(o.art)&&WELT.zustand(o);
  if(mitZustand)zl.push(...pruefeZustand(o,fe));
  if(['ansehen','gegenstand'].includes(o.art)&&!mitZustand&&!(Array.isArray(o.lines)&&o.lines.length))fe('lines fehlt (Pflicht bei ansehen und gegenstand)');
  if(o.art==='figur'&&!mitZustand){const re=o.reaktionen;
    if(Array.isArray(re)&&re.length&&re.every(l=>Array.isArray(l)&&l.length))zl.push(...re.flat());else fe('Figur ohne Reaktionen (Liste nichtleerer Listen)')}
  if(o.art==='ausgang'){
    if(!paar(o.ziel))fe('ziel fehlt oder ist kein Paar [Raum, Eingang]');
    if(o.darstellung!==undefined&&!DARSTELLUNGEN.includes(o.darstellung))fe('unbekannte darstellung '+o.darstellung)}
  if(o.art==='raetsel'){
    if(!obj(o.raetsel))fe('Rätsel fehlt');
    else{pruefeRaetsel(o.raetsel,fe);zl.push(...[o.raetsel.why,o.raetsel.intro].filter(x=>x!==undefined))}}
  zeilen(zl,fe);
  return f}

/* Verweise zwischen den Daten: Ziele, Flaggen, Gegenstände. Räume ohne orte-Liste und Orte, die kein Objekt sind, fehlen hier (siehe pruefeRaum, pruefeOrt). */
function pruefeVerweise(R,K){
  const f=[],orte=alle(R),ks=K.filter(obj),liste=x=>Array.isArray(x)?x:[],reaktionen=o=>liste(o.reaktionen).filter(obj);
  const wissen=new Set(orte.flatMap(([,o])=>reaktionen(o).map(r=>r.wissen).filter(text))),klaert=new Set(orte.flatMap(([,o])=>liste(o.klaert).filter(text)));
  /* gelernt:<wissen> setzt gelesen() nach einer Reaktion mit wissen, geklaert:<wissen> ein Rätsel mit klaert */
  const gibt=new Set([...orte.map(([,o])=>o.gibt),...ks.map(c=>c.ergibt)].filter(Boolean)),
    flaggen=new Set([...orte.map(([,o])=>o.flagge).filter(Boolean),...[...wissen].map(w=>'gelernt:'+w),...[...klaert].map(w=>'geklaert:'+w)]);
  for(const[,o,k]of orte){
    if(o.art==='ausgang'&&paar(o.ziel)){const[zr,ze]=o.ziel;
      if(!hat(R,zr))f.push(k+': Zielraum fehlt: '+zr);else if(!hat((R[zr]||{}).eingaenge,ze))f.push(k+': Eingang fehlt: '+zr+'.'+ze)}
    for(const n of[...liste(o.braucht),...reaktionen(o).flatMap(r=>[...liste(r.wenn),...liste(r.nicht)])])if(!flaggen.has(n))f.push(k+': unbekannte Flagge '+n);
    if(o.klaert!==undefined){
      if(!(Array.isArray(o.klaert)&&o.klaert.every(text)))f.push(k+': klaert muss eine Liste von Texten sein');
      else for(const w of o.klaert)if(!wissen.has(w))f.push(k+': klaert nennt unbekanntes Wissen '+w)}
    for(const r of reaktionen(o))if(r.verweis!==undefined&&text(r.wissen)&&!klaert.has(r.wissen))f.push(k+': Reaktion '+r.id+': verweis, aber kein Rätsel mit klaert '+r.wissen);
    if(o.mit&&!gibt.has(o.mit))f.push(k+': unbekannter Gegenstand '+o.mit)}
  for(const c of ks)if(!gibt.has(c.a)||!gibt.has(c.b))f.push('Kombination '+c.a+'+'+c.b+': unbekannter Gegenstand');
  return f}

/* Die Kombinationen für sich: Felder, Paare (auch vertauscht nur einmal), Zeilen */
function pruefeKombi(K){
  const f=[],paare=new Set();
  K.forEach((c,i)=>{
    if(!obj(c))return f.push('Kombination Nr. '+(i+1)+': kein Objekt');
    const fe=m=>f.push('Kombination '+c.a+'+'+c.b+': '+m),zl=sammle(c,['lines','hinweise'],fe),p=[c.a,c.b].map(String).sort().join('|');
    if(!text(c.a)||!text(c.b)||!text(c.ergibt))fe('a, b und ergibt müssen Texte sein');
    if(c.a===c.b)fe('a und b müssen verschieden sein');
    if(paare.has(p))fe('doppeltes Paar');paare.add(p);
    if(Array.isArray(c.hinweise)&&c.hinweise.length!==3)fe('Hinweise brauchen genau 3 Stufen');
    zeilen(zl,fe)});
  return f}

/* Strukturfehler in den Daten, als Liste von Sätzen. Leer heißt: in Ordnung. */
function pruefen(R,K,start){
  if(!obj(R))return['Räume fehlen (R muss ein Objekt sein)'];
  const f=[];
  if(!Array.isArray(K)){f.push('Kombinationen fehlen (K muss eine Liste sein)');K=[]}
  for(const[rid,r]of Object.entries(R)){
    f.push(...pruefeRaum(rid,r));
    if(!orteOk(r))continue;
    const ids=new Set(); // Array.from macht Lücken ([a,,b]) sichtbar, forEach würde sie überspringen
    Array.from(r.orte).forEach((o,i)=>{const k=name(rid,o,i);f.push(...pruefeOrt(k,o));
      if(obj(o)&&text(o.id)){if(ids.has(o.id))f.push(k+': doppelte Ort-ID');ids.add(o.id)}})}
  f.push(...pruefeVerweise(R,K),...pruefeKombi(K));
  if(!(obj(start)&&hat(R,start.raum)&&hat((R[start.raum]||{}).eingaenge,start.eingang)))f.push('Start fehlt');
  return f}

/* Alle Texte eines Raums, die gesprochen werden (ohne Sprecherkürzel), samt Rätselfragen.
   Die hear-Frage zählt mit, obwohl app.js nur den Klang abspielt (entspricht tests/check.js). */
function texte(r){
  const aus=[];
  for(const o of r.orte){
    for(const z of WELT.zeilenVon(o))aus.push(z.slice(z.indexOf('|')+1));
    const q=o.raetsel,frage=q&&(q.code||q.choice||q.hear||q.order||q.pairs);
    if(frage)aus.push(frage)}
  return aus}

/* Suchlauf über alle Zustände. Ein Zustand ohne Weg zum Ziel ist eine Sackgasse.
   Zustandsschlüssel: erledigt zählt nur für Orte mit gibt oder mit (wichtig), nur diese lesen es in welt.js;
   so verdoppelt ein bloß angesehener Ort die Zustände nicht. */
const zk=(z,wichtig)=>JSON.stringify([z.raum,[...z.tasche].sort(),Object.keys(z.flaggen).sort(),Object.keys(z.erledigt).filter(k=>wichtig.has(k)).sort(),[...z.blaetter].sort()]);
/* Alle Folgezustände von z (Schlüssel kz) als Map Schlüssel -> Zustand. erreicht sammelt die Orte, die sich auslösen ließen (nicht gesperrt).
   Wissen aus einer Reaktion gilt als bis zum Ende gelesen; gesehen und zaehler zählen nicht zum Zustandsschlüssel. */
function schritte(z,kz,R,K,wichtig,erreicht){
  const aus=new Map();
  const probiere=f=>{const c=WELT.klon(z);f(c);const k=zk(c,wichtig);if(k!==kz)aus.set(k,c)};
  for(const o of R[z.raum].orte)
    for(const b of[null,...(o.mit&&z.tasche.includes(o.mit)?[o.mit]:[])])
      probiere(c=>{const r=WELT.ausloesen(c,R,o.id,b);if(r.art!=='gesperrt')erreicht.add(WELT.key(z.raum,o.id));if(r.art==='raetsel')WELT.geloest(c,R,o.id);if(r.wissen)WELT.gelesen(c,r.wissen)});
  for(const a of z.tasche)for(const b of z.tasche)if(a<b)probiere(c=>WELT.kombinieren(c,K,a,b));
  return aus}
/* Setzt voraus, dass pruefen keine Fehler meldet (zuerst pruefen, dann loesbar).
   Mehr als max Zustände: Fehler, nie ein Ergebnis. nie: Orte, die in keinem erreichten Zustand auslösbar waren. */
function loesbar(R,K,start,ziel,max=50000){
  const orte=Object.entries(R).flatMap(([rid,r])=>r.orte.map(o=>[WELT.key(rid,o.id),o]));
  const wichtig=new Set(orte.filter(([,o])=>o.gibt||o.mit).map(([k])=>k)),erreicht=new Set();
  const z0=WELT.neu(R,start),k0=zk(z0,wichtig),zust=new Map([[k0,z0]]),vor=new Map(),warte=[[k0,z0]];
  while(warte.length){
    const[kz,z]=warte.pop();
    for(const[kc,c]of schritte(z,kz,R,K,wichtig,erreicht)){
      if(!vor.has(kc))vor.set(kc,[]);vor.get(kc).push(kz);
      if(!zust.has(kc)){
        if(zust.size>=max)throw new Error('Suchlauf abgebrochen: mehr als '+max+' Zustände');
        zust.set(kc,c);warte.push([kc,c])}}}
  const gut=new Set(),stapel=[...zust].filter(([,z])=>ziel(z)).map(([k])=>k);
  while(stapel.length){const k=stapel.pop();if(gut.has(k))continue;gut.add(k);for(const v of vor.get(k)||[])stapel.push(v)}
  const sack=new Map();
  for(const[k,z]of zust)if(!gut.has(k)){const t=[...z.tasche].sort(),fl=Object.keys(z.flaggen).sort();sack.set(JSON.stringify([z.raum,t,fl]),{raum:z.raum,tasche:t,flaggen:fl})}
  return{
    loesbar:gut.has(k0),zustaende:zust.size,sackgassen:[...sack.values()],
    raeume:[...new Set([...zust.values()].map(z=>z.raum))],
    nie:orte.map(([k])=>k).filter(k=>!erreicht.has(k))}}

module.exports={pruefen,texte,loesbar,SPIELE};
