"use strict";
/* Sprechfassung: der Text, den eine Stimme spricht, nach docs/vertonung/sprechfassung-regeln.md.
   Die Wörter bleiben, wie sie angezeigt werden. Erlaubt: Regieanweisungen in eckigen Klammern, Lautschrift (IPA) für schwierige Wörter,
   Groß- und Kleinschreibung, Satzzeichen, Zahlen als Wörter, weggelassene Lautmalerei (Geräusche spielt das Spiel selbst).
   Automatisch: Lautmalerei weglassen, Zählsätze (EINS – zwei – drei), Zahlen und Jahre als Wörter, Aussprachewörterbuch.
   Von Hand: docs/vertonung/sprechfassungen.json (Hash → Text), sie ersetzt die automatische Fassung. */
const path=require('path');
const{liesJson,hash}=require('./gemeinsam.js');
const B=require('./besetzung.js');

const ZAHLEN=['eins','zwei','drei','vier','fünf','sechs','sieben','acht'];
const ANWEISUNG_ZAEHLEN='[zählt rhythmisch, die Eins stark betont]',ANWEISUNG_NORMAL='[normal]';
const ESC=s=>s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&');
const BUCH='\\p{L}\\p{N}';

/* ---------- Zahlen als Wörter ---------- */
const E=['null','ein','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn'];
const Z=['','','zwanzig','dreißig','vierzig','fünfzig','sechzig','siebzig','achtzig','neunzig'];
function zahlWort(n){
  if(n<20)return n===1?'eins':E[n];
  const z=Math.floor(n/10),e=n%10;
  return e?(e===1?'ein':E[e])+'und'+Z[z]:Z[z]}
function jahrWort(n){
  const h=Math.floor(n/100),r=n%100;
  return (E[h]||'')+'hundert'+(r?zahlWort(r):'')}
/* Ziffern im Text: vierstellige Jahre 1100 bis 1999 und Zahlen bis 99; Rest meldet der Aufrufer als „prüfen“ */
function ziffernZuWorten(text){
  const offen=[];
  const t=text.replace(/(?<![\p{L}\p{N}.,])(\d{1,4})(\.?)(?![\p{L}\p{N}])/gu,(m,z,punkt)=>{
    const n=+z;
    if(punkt){offen.push(m+' (Ordnungszahl: Fall prüfen)');return m}
    if(z.length===4&&n>=1100&&n<=1999)return jahrWort(n);
    if(z.length<=2&&n>=1&&n<=99)return zahlWort(n);
    offen.push(m);return m});
  return{text:t,offen}}

/* ---------- Daten laden ---------- */
function lade(p,katalog){
  const aussprache=liesJson(p.aussprache,{eintraege:{},nurHinweis:[]}),lm=liesJson(p.lautmalerei,{entfernen:[],bleiben:[]}),
    hand=liesJson(p.sprechfassungen,{saetze:{}}),zs=liesJson(p.zaehlstellen,{stellen:{}});
  const woerter=Object.keys(aussprache.eintraege).sort((a,b)=>b.length-a.length||a.localeCompare(b));
  const reWort=woerter.length?new RegExp('(?<![\\p{L}\\p{N}])('+woerter.map(ESC).join('|')+')(?![\\p{L}\\p{N}])','gu'):null;
  const ipaZuWort=new Map(),umschriftZuWort=new Map();
  woerter.forEach((w,i)=>{const e=aussprache.eintraege[w];if(e.ipa)ipaZuWort.set(e.ipa,i);if(e.umschrift)umschriftZuWort.set(e.umschrift,i)});
  const lautHinweise=[];
  for(const h of aussprache.nurHinweis||[])for(const w of h.woerter||[])lautHinweise.push({wort:w,hinweis:h.hinweis});
  const reLaut=lautHinweise.length?new RegExp('(?<![\\p{L}\\p{N}])('+lautHinweise.map(x=>ESC(x.wort)).join('|')+')(?![\\p{L}\\p{N}])','gu'):null;
  const reLm=lm.entfernen.length?new RegExp('(^|[.!?…:]\\s+)('+lm.entfernen.map(ESC).join('|')+')[!.?…]+(?=\\s|$)','gu'):null;
  return{aussprache,woerter,reWort,ipaZuWort,umschriftZuWort,lm,reLm,reLaut,lautHinweise,hand:hand.saetze||{},zaehlstellen:zs.stellen||{},katalog:katalog||{melodien:{}}}}

/* ---------- Lautmalerei ---------- */
function lautmaleriePruefen(text,ctx){
  if(!ctx.reLm)return{text,entfernt:[]};
  const entfernt=[];
  let t=text.replace(ctx.reLm,(m,vor,w)=>{entfernt.push(w);return vor});
  if(!entfernt.length)return{text,entfernt};
  t=t.replace(/\s{2,}/g,' ').trim().replace(/\s+([.!?…])/g,'$1').replace(/[:,;]$/,'.');
  return{text:t,entfernt}}

/* ---------- Zählsätze ---------- */
const reZahl=new RegExp('(?<![\\p{L}\\p{N}])('+ZAHLEN.join('|')+')(?![\\p{L}\\p{N}])','giu');
const TRENN=/^\s*(?:[,–—-]|\.\.\.|…)?\s*$/;
/* Folgen wie „eins, zwei, drei“: ab „eins“ aufsteigend, danach wieder bei „eins“; mindestens zwei Wörter */
function zaehlFolgen(text){
  const tok=[...text.matchAll(reZahl)].map(m=>({i:m.index,ende:m.index+m[0].length,n:ZAHLEN.indexOf(m[1].toLowerCase())+1}));
  const gruppen=[];let g=null;
  for(const t of tok){
    const letzter=g&&g[g.length-1];
    const passt=letzter&&TRENN.test(text.slice(letzter.ende,t.i))&&(t.n===letzter.n+1||t.n===1);
    if(passt)g.push(t);
    else{if(g&&g.length>=2)gruppen.push(g);g=t.n===1?[t]:null}}
  if(g&&g.length>=2)gruppen.push(g);
  return gruppen}
/* Länge eines Takts aus einer Folge: die größte Zahl eines Durchgangs (erster Durchgang, bei nur einem unvollständigen auch der) */
const taktLaenge=g=>{let m=0;for(const t of g){if(t.n===1&&m>0)break;m=Math.max(m,t.n)}return m};

const TAKTWOERTER={zweier:2,dreier:3,vierer:4};
function stueckFinden(text,kennungen,ctx){
  for(const k of kennungen){const s=ctx.zaehlstellen[k];if(s&&s.stueck)return{id:s.stueck,quelle:'zaehlstellen.json'}}
  const mel=ctx.katalog.melodien||{};
  for(const[id,m]of Object.entries(mel)){
    const alias=[m.name];
    const w=(m.name||'').split(' ')[0];
    if(w&&w.length>5&&!/^Tanz$/.test(w)){alias.push(w);if(/er$/.test(w))alias.push(w.slice(0,-2))}
    if(id==='walzer')alias.push('Walzer');
    if(alias.some(a=>a&&new RegExp('(?<![\\p{L}])'+ESC(a),'u').test(text)))return{id,quelle:'Text'}}
  return null}
function erwarteteLaenge(stueck,text,ctx){
  if(stueck){const m=(ctx.katalog.melodien||{})[stueck.id],t=m&&/^(\d+)\/(\d+)$/.exec(m.takt||'');if(t)return{n:+t[1],takt:m.takt,name:m.name}}
  const w=/(Zweier|Dreier|Vierer)takt/i.exec(text);
  if(w)return{n:TAKTWOERTER[w[1].toLowerCase()],takt:w[0],name:null};
  return null}

function zaehlsatz(text,dienst,kennungen,ctx){
  const gruppen=zaehlFolgen(text);
  if(!gruppen.length)return null;
  const befunde=[];
  let aus='',pos=0;
  const stueck=stueckFinden(text,kennungen,ctx),erw=erwarteteLaenge(stueck,text,ctx);
  if(!erw)befunde.push('Taktart prüfen: kein Stück genannt, das der Katalog kennt');
  const hinweise=kennungen.map(k=>(ctx.zaehlstellen[k]||{}).hinweis).filter(Boolean);
  for(const h of hinweise)befunde.push('Zählstelle: '+h);
  for(const g of gruppen){
    const von=g[0].i,bis=g[g.length-1].ende,len=taktLaenge(g);
    if(erw&&erw.n!==len)befunde.push('Zählweise passt nicht zur Taktart: gezählt bis '+len+(erw.name?', '+erw.name+' hat '+erw.takt:' ('+erw.takt+')'));
    const folge=g.map(t=>t.n===1?'EINS':ZAHLEN[t.n-1]).join(' – ');
    aus+=text.slice(pos,von);
    if(dienst==='elevenlabs'){
      let rest=bis,nach='';
      const p=/^[.!?…]/.exec(text.slice(bis));if(p){nach=p[0];rest=bis+1}
      aus+=ANWEISUNG_ZAEHLEN+' '+folge+nach+' '+ANWEISUNG_NORMAL;pos=rest}
    else{aus+=folge;pos=bis}}
  aus+=text.slice(pos);
  return{text:aus.replace(/\s{2,}/g,' ').replace(/\s+([,.!?…])/g,'$1'),befunde,gruppen:gruppen.length,stueck:stueck&&stueck.id}}

/* ---------- Aussprache ---------- */
function aussprache(text,dienst,ctx){
  const befunde=[],aender=[];
  const teile=text.split(/(\[[^\]]*\])/);
  const aus=teile.map(teil=>{
    if(/^\[/.test(teil)||!ctx.reWort)return teil;
    return teil.replace(ctx.reWort,(w)=>{
      const e=ctx.aussprache.eintraege[w];
      if(e.pruefen){befunde.push('Aussprache prüfen: '+w);return w}
      if(e.ipa&&(e.einsetzen||[]).includes(dienst)){aender.push(w+' → /'+e.ipa+'/');return'/'+e.ipa+'/'}
      if(e.umschrift){aender.push(w+' → '+e.umschrift);return e.umschrift}
      return w})}).join('');
  if(ctx.reLaut){let m;const re=new RegExp(ctx.reLaut.source,'gu');const gesehen=new Set();
    while((m=re.exec(text))){if(!gesehen.has(m[1])){gesehen.add(m[1]);const h=ctx.lautHinweise.find(x=>x.wort===m[1]);befunde.push('Laut „'+m[1]+'“: '+(h?h.hinweis:'als Laut sprechen'))}}}
  return{text:aus,befunde,aender}}

/* ---------- die Sprechfassung einer Zeile ---------- */
/* zeile: {text,sprecher,hash,kennungen}; Ergebnis: {text,dienst,anzahl,zaehlsatz,befunde,handgesetzt,nurGeraeusch,aenderungen} */
function sprechfassung(zeile,b,ctx){
  const dienst=B.dienstVon(b,zeile.sprecher),befunde=[],aender=[];
  const dienstEff=dienst||'offen';
  if(!B.eintrag(b,zeile.sprecher))befunde.push('Sprecher '+zeile.sprecher+' fehlt in der Besetzung');
  else if(!dienst)befunde.push('Stimme der Rolle noch offen');
  const h=ctx.hand[zeile.hash];
  if(h!==undefined){
    const t=typeof h==='string'?h:(h[dienstEff]||h.elevenlabs||h.artlist||'');
    const anzahl=typeof h==='object'&&h.anzahl?h.anzahl:1;
    return{text:t,dienst,anzahl,zaehlsatz:anzahl>1,befunde,handgesetzt:true,nurGeraeusch:false,aenderungen:['von Hand gesetzt']}}
  let t=zeile.text,anzahl=1,zs=false;
  const lm=lautmaleriePruefen(t,ctx);
  if(lm.entfernt.length){t=lm.text;aender.push('Lautmalerei weggelassen: '+lm.entfernt.join(', '))}
  if(!t.trim()||!/[\p{L}\p{N}]/u.test(t))return{text:'',dienst,anzahl:0,zaehlsatz:false,befunde,handgesetzt:false,nurGeraeusch:true,aenderungen:aender};
  const zi=ziffernZuWorten(t);
  if(zi.text!==t){aender.push('Zahlen als Wörter');t=zi.text}
  for(const o of zi.offen)befunde.push('Zahl prüfen: '+o);
  const z=zaehlsatz(t,dienstEff,zeile.kennungen||[zeile.kennung],ctx);
  if(z){t=z.text;anzahl=2;zs=true;aender.push('Zählsatz ('+z.gruppen+' Folge'+(z.gruppen>1?'n':'')+')');befunde.push(...z.befunde)}
  const au=aussprache(t,dienstEff,ctx);
  t=au.text;aender.push(...au.aender);befunde.push(...au.befunde);
  return{text:t,dienst,anzahl,zaehlsatz:zs,befunde,handgesetzt:false,nurGeraeusch:false,aenderungen:aender}}

/* ---------- Grundregel ---------- */
function normalisiere(text,ctx,seite){
  let t=text.replace(/\[[^\]]*\]/g,' ');
  if(seite==='sprech'){
    t=t.replace(/\/([^\/\n]+)\//g,(m,ipa)=>ctx.ipaZuWort.has(ipa)?' §'+ctx.ipaZuWort.get(ipa)+'§ ':m);
    for(const[u,i]of ctx.umschriftZuWort)t=t.split(u).join(' §'+i+'§ ')}
  if(ctx.reWort)t=t.replace(ctx.reWort,w=>' §'+ctx.woerter.indexOf(w)+'§ ');
  t=ziffernZuWorten(t).text;
  return t.toLowerCase().replace(/[^\p{L}\p{N}§]+/gu,' ').trim().split(' ').filter(Boolean)}
/* Gleiche Wörter in gleicher Reihenfolge; übersprungen werden darf nur Lautmalerei. { ok, grund } */
function grundregel(angezeigt,sprech,ctx){
  const A=normalisiere(angezeigt,ctx,'anzeige'),Bw=normalisiere(sprech,ctx,'sprech');
  const laut=new Set((ctx.lm.entfernen||[]).map(w=>w.toLowerCase()));
  let i=0,j=0;
  while(i<A.length||j<Bw.length){
    if(i<A.length&&j<Bw.length&&A[i]===Bw[j]){i++;j++;continue}
    if(i<A.length&&laut.has(A[i])){i++;continue}
    return{ok:false,grund:'Wort weicht ab: angezeigt „'+(A[i]||'(Ende)')+'“, gesprochen „'+(Bw[j]||'(Ende)')+'“'}}
  return{ok:true,grund:''}}

module.exports={lade,sprechfassung,grundregel,normalisiere,zaehlFolgen,taktLaenge,zahlWort,jahrWort,ziffernZuWorten,lautmaleriePruefen,zaehlsatz,ANWEISUNG_ZAEHLEN,ANWEISUNG_NORMAL};
