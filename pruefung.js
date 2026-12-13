"use strict";
/* Prüfung der Spielwelt-Daten und Suchlauf auf Lösbarkeit. Nur für Tests in Node, wird nicht im Browser geladen. */
const WELT=require('./welt.js');

const ARTEN=['ansehen','gegenstand','figur','raetsel','ausgang'];
const ZEILE=/^[ETPK]\|\S/; // Sprecher E Erzählerin, T Tschaikowski, P Pip, K Mäusekönig, dann "|" und Text

/* Strukturfehler in den Daten, als Liste von Sätzen. Leer heißt: in Ordnung. */
function pruefen(R,K,start){
  const f=[],gibt=new Set(),flaggen=new Set();
  for(const[rid,r]of Object.entries(R)){
    if(!r.weg||r.weg.length<2)f.push(rid+': Laufbahn braucht mindestens 2 Punkte');
    const ids=new Set();
    for(const o of r.orte){
      const k=WELT.key(rid,o.id);
      if(ids.has(o.id))f.push(k+': doppelte Ort-ID');ids.add(o.id);
      if(!ARTEN.includes(o.art))f.push(k+': unbekannte Art '+o.art);
      if(o.gibt)gibt.add(o.gibt);if(o.flagge)flaggen.add(o.flagge);
      if(o.hinweise&&o.hinweise.length!==3)f.push(k+': Hinweise brauchen genau 3 Stufen');
      if((o.mit||(o.braucht&&o.braucht.length))&&!o.sperrgrund)f.push(k+': braucht einen sperrgrund, weil er mit/braucht hat');
      if(o.art==='ausgang'){const[zr,ze]=o.ziel||[];
        if(!R[zr])f.push(k+': Zielraum fehlt: '+zr);else if(!R[zr].eingaenge[ze])f.push(k+': Eingang fehlt: '+zr+'.'+ze)}
      if(o.art==='raetsel'&&!o.raetsel)f.push(k+': Rätsel fehlt');
      if(o.art==='figur'&&!(o.reaktionen&&o.reaktionen.length))f.push(k+': Figur ohne Reaktionen');
      for(const z of WELT.zeilenVon(o))if(!ZEILE.test(z))f.push(k+': Zeile ohne gültigen Sprecher: '+z)}}
  for(const k of K)gibt.add(k.ergibt);
  for(const[rid,r]of Object.entries(R))for(const o of r.orte){
    for(const n of o.braucht||[])if(!flaggen.has(n))f.push(WELT.key(rid,o.id)+': unbekannte Flagge '+n);
    if(o.mit&&!gibt.has(o.mit))f.push(WELT.key(rid,o.id)+': unbekannter Gegenstand '+o.mit)}
  for(const k of K){
    if(!gibt.has(k.a)||!gibt.has(k.b))f.push('Kombination '+k.a+'+'+k.b+': unbekannter Gegenstand');
    if(k.hinweise&&k.hinweise.length!==3)f.push('Kombination '+k.a+'+'+k.b+': Hinweise brauchen genau 3 Stufen');
    for(const z of WELT.zeilenKombi(k))if(!ZEILE.test(z))f.push('Kombination '+k.a+'+'+k.b+': Zeile ohne gültigen Sprecher: '+z)}
  if(!R[start.raum]||!R[start.raum].eingaenge[start.eingang])f.push('Start fehlt');
  return f}

/* Alle Texte eines Raums, die gesprochen werden (ohne Sprecherkürzel), samt Rätselfragen */
function texte(r){
  const aus=[];
  for(const o of r.orte){
    for(const z of WELT.zeilenVon(o))aus.push(z.slice(z.indexOf('|')+1));
    const q=o.raetsel,frage=q&&(q.code||q.choice||q.hear||q.order||q.pairs);
    if(frage)aus.push(frage)}
  return aus}

/* Suchlauf über alle Zustände. Ein Zustand ohne Weg zum Ziel ist eine Sackgasse. */
const zk=z=>[z.raum,[...z.tasche].sort(),Object.keys(z.flaggen).sort(),Object.keys(z.erledigt).sort(),[...z.blaetter].sort()].map(x=>JSON.stringify(x)).join('|');
function schritte(z,R,K){
  const aus=[];
  const probiere=f=>{const c=WELT.klon(z);f(c);if(zk(c)!==zk(z))aus.push(c)};
  for(const o of R[z.raum].orte)
    for(const b of[null,...(o.mit&&z.tasche.includes(o.mit)?[o.mit]:[])])
      probiere(c=>{const r=WELT.ausloesen(c,R,o.id,b);if(r.art==='raetsel')WELT.geloest(c,R,o.id)});
  for(const a of z.tasche)for(const b of z.tasche)if(a<b)probiere(c=>WELT.kombinieren(c,K,a,b));
  return aus}
function loesbar(R,K,start,ziel){
  const z0=WELT.neu(R,start),k0=zk(z0),zust=new Map([[k0,z0]]),kanten=new Map(),warte=[z0];
  while(warte.length){
    const z=warte.pop(),nach=new Set();
    for(const c of schritte(z,R,K)){const kc=zk(c);nach.add(kc);if(!zust.has(kc)){zust.set(kc,c);warte.push(c)}}
    kanten.set(zk(z),nach)}
  const gut=new Set([...zust].filter(([,z])=>ziel(z)).map(([k])=>k));
  for(let neuer=true;neuer;){neuer=false;
    for(const[k,nach]of kanten)if(!gut.has(k)&&[...nach].some(n=>gut.has(n))){gut.add(k);neuer=true}}
  return{
    loesbar:gut.has(k0),zustaende:zust.size,
    sackgassen:[...zust].filter(([k])=>!gut.has(k)).map(([,z])=>({raum:z.raum,tasche:z.tasche.slice(),flaggen:Object.keys(z.flaggen)})),
    raeume:[...new Set([...zust.values()].map(z=>z.raum))]}}

module.exports={pruefen,texte,loesbar};
