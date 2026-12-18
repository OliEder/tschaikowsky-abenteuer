"use strict";
/* Werkstatt „Fassungen der Stücke“, die Seite: Karten je Stück, Notenbild mit Zählzeiten, Anhören (eigene Wiedergabe aus den Einzeltönen des Spiels), Orchester, Notenspiel (Kern ansicht/notenspiel/), Auswahl.
   Alles Rechnen steht in rein.js (Fassungen). Hier gibt es kein innerHTML: Knoten entstehen mit createElement, das Notenbild (SVG-Text aus ansicht/notenbild.js) wird als SVG geparst und eingehängt.
   Zum Prüfen: window.__fassungen (toene: gestartete Einzeltöne {datei,t,i}, klicks, lang: gestartete lange Aufnahmen, plan: letzter Plan, laeuft). */
(function(){
const F=window.Fassungen,Takt=window.Takt;
const WEG='../../',WEG_HIER='';
const $=id=>document.getElementById(id);
const knoten=(tag,attr,...kinder)=>{const k=document.createElement(tag);for(const[a,v]of Object.entries(attr||{})){if(v===false||v==null)continue;if(a==='text')k.textContent=v;else k.setAttribute(a,v===true?'':v)}k.append(...kinder);return k};
const PARAM=(()=>{try{return new URLSearchParams(location.search)}catch(e){return new URLSearchParams()}})();
const RATEN={schnecke:.6,spaziergang:.8,original:1};
const Z={laenge:'spiel',klang:'klavier',tempo:'original',klick:true,orchester:false,spielInst:'floete',auswahl:F.wahlLesen(PARAM.get('w'))};
const INST_NAME={floete:'Flöte',klavier:'Klavier',triangel:'Triangel'};
let daten=null;
const T={toene:[],klicks:[],lang:[],plan:null,laeuft:false,kern:null};
window.__fassungen=T;

/* ---------- Wiedergabe: Einzeltöne des Spiels, Klick, Aufnahme ---------- */
const Klang=(()=>{
  let ctx=null,spiel=null;const puffer=new Map();
  const kontext=()=>{try{if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ctx=new A()}if(ctx.state==='suspended')ctx.resume();return ctx}catch(e){return null}};
  async function index(){if(!spiel){const r=await fetch(WEG+'audio/spiel/index.json');spiel=(await r.json()).instrumente}return spiel}
  function holen(url){
    if(puffer.has(url))return puffer.get(url);const c=kontext();
    const p=fetch(url).then(r=>r.ok?r.arrayBuffer():null).then(b=>b?new Promise(res=>{try{const q=c.decodeAudioData(b,res,()=>res(null));if(q&&q.catch)q.catch(()=>res(null))}catch(e){res(null)}}):null).catch(()=>null);
    puffer.set(url,p);p.then(b=>{if(!b)puffer.delete(url)});return p}
  let aktuell=null;
  function stoppen(){if(aktuell){const a=aktuell;aktuell=null;a.stop()}}
  /* plan: {toene:[{i,t,d,midi}], klicks:[{t,stark,zahl}], orchester:{url,offset,dauer,gain}|null, dauer}; opt: {instrument, beiTon(i,an), beiKlick(k,an), beiEnde()} */
  async function spielen(plan,opt){
    stoppen();
    const c=kontext();if(!c)throw new Error('Kein Ton möglich (Web Audio fehlt).');
    const S=await index(),I=S[opt.instrument];if(plan.toene.length&&!I)throw new Error('Instrument fehlt: '+opt.instrument);
    plan.toene.forEach(n=>{n.sample=Takt.tonWaehlen(I.toene,n.midi)});
    const klickAus=S.tamburin.toene.schuettler,klickStark=S.triangel.toene.gedaempft;
    const dateien=new Set(plan.toene.map(n=>WEG+'audio/spiel/'+n.sample.datei));
    if(plan.klicks.length){dateien.add(WEG+'audio/spiel/'+klickAus.datei);dateien.add(WEG+'audio/spiel/'+klickStark.datei)}
    if(plan.orchester)dateien.add(plan.orchester.url);
    if(plan.gerendert)dateien.add(plan.gerendert.url);
    const geholt=await Promise.all([...dateien].map(u=>holen(u).then(b=>[u,b])));
    const buf=new Map(geholt);
    for(const[u,b]of buf)if(!b)throw new Error('Konnte nicht geladen werden: '+u);
    if(aktuell)aktuell.stop();   // ein zweiter Start während des Ladens
    const T0=c.currentTime+.35,quellen=[],lauf={stop:null,T0,ende:null};
    const starte=(b,wann,offset,gain,stopp,art)=>{
      const q=c.createBufferSource(),g=c.createGain();q.buffer=b;g.gain.value=gain;q.connect(g);g.connect(c.destination);
      q.start(wann,Math.max(0,offset||0));if(stopp!==undefined){g.gain.setTargetAtTime(0,stopp,.03);try{q.stop(stopp+.2)}catch(e){}}
      quellen.push(q);return q};
    plan.toene.forEach(n=>{
      starte(buf.get(WEG+'audio/spiel/'+n.sample.datei),T0+n.t,(n.sample.vorlauf_ms||0)/1000,.9,T0+n.t+Math.max(.08,n.d),'ton');
      T.toene.push({datei:n.sample.datei,t:n.t,d:n.d,i:n.i,wann:T0+n.t});window.__toene.push(n.sample.datei)});
    plan.klicks.forEach(k=>{const s=k.stark?klickStark:klickAus;
      starte(buf.get(WEG+'audio/spiel/'+s.datei),T0+k.t,(s.vorlauf_ms||0)/1000,k.stark?.6:.4,undefined,'klick');T.klicks.push({datei:s.datei,t:k.t,zahl:k.zahl,wann:T0+k.t})});
    if(plan.orchester){const o=plan.orchester;
      starte(buf.get(o.url),T0,o.offset,o.gain,T0+o.dauer+.2,'lang');T.lang.push({url:o.url,offset:o.offset,dauer:o.dauer,wann:T0})}
    if(plan.gerendert){const g=plan.gerendert;
      starte(buf.get(g.url),T0,g.offset,g.gain,T0+g.dauer+.2,'lang');T.lang.push({url:g.url,offset:g.offset,dauer:g.dauer,wann:T0,art:'gerendert'})}
    T.plan=plan;T.laeuft=true;
    let rahmen=0,fertig=false;const an=new Set();
    const ende=T0+plan.dauer+.4;
    const schleife=()=>{
      rahmen=0;if(fertig)return;
      const jetzt=c.currentTime-T0;
      plan.toene.forEach(n=>{const drin=jetzt>=n.t-.01&&jetzt<n.t+Math.max(.14,n.d);
        if(drin&&!an.has(n)){an.add(n);if(opt.beiTon)opt.beiTon(n,true)}
        else if(!drin&&an.has(n)){an.delete(n);if(opt.beiTon)opt.beiTon(n,false)}});
      if(c.currentTime>=ende){beenden(true);return}
      rahmen=requestAnimationFrame(schleife)};
    const beenden=(natuerlich)=>{
      if(fertig)return;fertig=true;cancelAnimationFrame(rahmen);
      for(const q of quellen){try{q.stop()}catch(e){}}
      an.forEach(n=>{if(opt.beiTon)opt.beiTon(n,false)});an.clear();
      T.laeuft=false;if(aktuell===lauf)aktuell=null;if(opt.beiEnde)opt.beiEnde(natuerlich)};
    lauf.stop=()=>beenden(false);aktuell=lauf;rahmen=requestAnimationFrame(schleife);
    return lauf}
  return{kontext,spielen,stoppen,index,holen}})();

/* ---------- Plan zum Anhören ---------- */
function hoerPlan(f,opt){
  const m=F.zeitMarken(f),rate=opt.rate,plan={rate,dauer:m.dauer/rate,toene:[],klicks:[],orchester:null,gerendert:null};
  if(opt.gerendert){const g=F.gerendertAusschnitt(f,opt.gerendert.zeiten);if(!g)throw new Error('Die gerenderte Aufnahme deckt diese Takte nicht.');
    plan.gerendert={url:opt.gerendert.url,offset:g.offset,dauer:g.dauer,gain:.9};plan.dauer=g.dauer;
    if(opt.klick)F.zaehlzeitenPlan(f).forEach(z=>plan.klicks.push({t:(z.t-m.von)/rate,stark:z.stark,zahl:z.zahl}))}
  else if(!opt.nurOrchester){
    F.toeneKlingend(f.noten).forEach(x=>{
      const t=(m.t[x.i]-m.von)/rate;let d=(m.ende[x.indizes[x.indizes.length-1]]-m.t[x.i])/rate;if(x.zeichen.includes('s'))d*=.5;
      plan.toene.push({i:x.i,indizes:x.indizes,t,d,midi:F.midiVon(x.ton),ton:x.ton})});
    if(opt.klick)F.zaehlzeitenPlan(f).forEach(z=>plan.klicks.push({t:(z.t-m.von)/rate,stark:z.stark,zahl:z.zahl}))}
  if(opt.orchester&&f.aufnahme)plan.orchester={url:WEG+'audio/stuecke/'+f.aufnahme,offset:m.von,dauer:m.dauer,gain:opt.nurOrchester?1:.3};
  return plan}

/* ---------- Notenbild mit Zählzeiten ---------- */
const SCALE=3.1;   // Pixel je SVG-Einheit (drei Einheiten sind ein Linienabstand)
function systemeBauen(f,breitePx){
  const maxSp=Math.max(26,Math.floor((breitePx-4)/(SCALE*3)));
  return F.zeilenTeilen(f,maxSp,notenbildPruefung).map(t=>{
    const teil=f.noten.slice(t.a,t.b+1),svg=notenbild(teil,f.takt,null,t.opt),mess=notenbildPruefung(teil,f.takt,t.opt);
    return{a:t.a,b:t.b,svg,breite:mess.breite,anteil:Math.min(1,mess.breite/t.W),kaesten:mess.kaesten,ueberschneidungen:mess.ueberschneidungen.length}})}
function svgKnoten(text){
  const doc=new DOMParser().parseFromString(text.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '),'image/svg+xml');
  return document.importNode(doc.documentElement,true)}
/* baut das Bild einer Fassung in `ziel`; Rückgabe {leuchte(i,an), systeme, ueberschneidungen} */
function bildBauen(f,ziel,breitePx){
  ziel.replaceChildren();
  const systeme=systemeBauen(f,breitePx),ev=F.ereignisse(f.noten),labels=F.zaehlBeschriftung(f.noten,f.takt);
  const koepfe=new Array(f.noten.length).fill(null),ells=new Array(f.noten.length).fill(null),sprans=new Array(f.noten.length).fill(null);
  let ueber=0;
  for(const s of systeme){
    ueber+=s.ueberschneidungen;
    const wrap=knoten('div',{class:'sys',style:`width:${(s.anteil*100).toFixed(2)}%`}),svg=svgKnoten(s.svg);
    wrap.append(svg);
    const zz=knoten('div',{class:'zz','aria-hidden':'true'});
    zz.append(knoten('i',{class:'zk',text:'Zählen'}));
    const idx=[];for(let i=s.a;i<=s.b;i++)if(!ev[i].pause)idx.push(i);
    const el=[...svg.querySelectorAll('ellipse.n')],kp=[...svg.querySelectorAll('path.kopf')];
    idx.forEach((gi,k)=>{ells[gi]=el[k]||null;koepfe[gi]=kp[k]||null});
    const mitte=new Map();
    for(const k of s.kaesten)if(k.art==='kopf'||k.art==='pause')mitte.set(k.i,(k.x0+k.x1)/2);
    const breiteSp=s.breite/3;
    for(let i=s.a;i<=s.b;i++){
      const x=mitte.get(i-s.a);if(x===undefined)continue;
      const L=labels[i],klasse=(L.eins?'eins':L.auf?'auf':'neben')+(ev[i].pause?' pau':'');
      const sp=knoten('span',{class:klasse,style:`left:${(x/breiteSp*100).toFixed(2)}%`,text:L.text});
      zz.append(sp);sprans[i]=sp}
    wrap.append(zz);ziel.append(wrap)}
  const leuchte=(i,an)=>{[ells[i],koepfe[i]].forEach(e=>{if(e)e.classList.toggle('klingt',an)});if(sprans[i])sprans[i].classList.toggle('jetzt',an)};
  return{leuchte,systeme,ueberschneidungen:ueber}}

/* ---------- Karten ---------- */
let karten=[];    // je Karte {def, fassungen:{art:{f,bild,dom}}, ...}
let stopp=()=>{};  // beendet die laufende Wiedergabe und setzt ihren Knopf zurück
const melde=t=>{const m=$('leiste-hinweis');m.textContent=t||''};
const rateJetzt=()=>RATEN[Z.tempo];

function maxAbweichung(f){try{const a=F.abweichung(f);return a.length?Math.round(Math.max(...a.map(x=>Math.abs(x.ms)))):null}catch(e){return null}}
function marke(text,art){return knoten('span',{class:'marke '+art,text})}

function fassungKnoten(def,b,art,spielB){
  const f=b[art],tg=f?F.takteGruppen(f.noten,f.takt):null;
  const titel=art==='heute'?'Wie heute im Spiel':art==='original'?'Original nach Partitur':'Vereinfacht, aber stimmig';
  const sek=knoten('section',{class:'fassung','data-art':art,'aria-label':`${def.name}: ${titel}`});
  const h=knoten('h3',{text:titel});sek.append(h);
  /* entfällt: keine vereinfachte Fassung, oder gleiche Noten wie das Original */
  if(art==='einfach'&&!f)return{sek:null,f:null};   // Vergleichskarte: nichts zu vereinfachen
  if(art==='einfach'&&spielB.einfach.gleichWieOriginal&&Z.laenge==='spiel'){
    sek.classList.add('leer');
    sek.append(knoten('p',{text:'Entfällt: Im Ausschnitt des Spiels stehen nur Achtel, Viertel und Halbe; eine vereinfachte Fassung hätte genau die Noten des Originals.'}));
    if(def.einfachText)sek.append(knoten('p',{class:'klein',text:def.einfachText}));
    return{sek,f:null}}
  const toene=f.noten.filter(n=>n[0]!=='r').length,pausen=f.noten.length-toene;
  if(art==='heute')h.append(marke(f.takt===def.partiturTakt?`${f.takt} ✓ wie die Partitur`:`${f.takt} ✗ Partitur: ${def.partiturTakt}`,f.takt===def.partiturTakt?'gut':'schlecht'));
  else h.append(marke(`${f.takt} ✓ wie die Partitur`,'gut'));
  sek.append(knoten('p',{class:'meta',text:`${f.takt}-Takt · ${toene} ${toene===1?'Ton':'Töne'}${pausen?`, ${pausen} ${pausen===1?'Pause':'Pausen'}`:''} · Takte ${f.takte[0]} bis ${f.takte[1]} der Partitur`}));
  const bild=knoten('div',{class:'bild'});sek.append(bild);
  const hin=[];
  if(art==='heute'){
    if(def.skala===2)hin.push('Alle Werte sind doppelt so lang wie in der Partitur (die Achtel der Partitur steht hier als Viertel).');
    if(tg&&!tg.ok)hin.push('Notenwerte je Takt: '+tg.fehler[0]+'; der Taktstrich fehlt dort im Notenbild.');
    if(def.id==='chinesisch')hin.push('Der letzte Ton steht eine Oktave höher als in der Partitur (b nach c4 statt tiefem b), damit ihn die Flöte spielen kann.');
    if(def.id==='zuckerfee')hin.push('Die Pause am Anfang fehlt; die drei Töne am Ende fassen den ganzen Rest des Takts zusammen.');
    if(def.id==='marsch'||def.id==='ouverture')hin.push('Pausen zwischen den Tönen stehen nicht da: Jede Note füllt ihre ganze Zählzeit.')}
  if(art==='original'){for(const t of f.hinweise)hin.push('In der Abschrift vereinfacht: '+t+'.')}
  if(art==='einfach')hin.push(def.einfachText);
  const ab=maxAbweichung(f);
  if(ab!==null)hin.push(art==='heute'?`Gegen das Orchester: Die Töne liegen bis zu ${ab} Millisekunden neben den Einsätzen der Aufnahme (gerechnet aus den Taktzeiten der Aufnahme und den Notenwerten dieser Fassung).`:
    `Gegen das Orchester: gerechnet aus den Taktzeiten der Aufnahme liegen die Töne bis zu ${ab} Millisekunden neben den Einsätzen der Aufnahme.`);
  const g=F.GERENDERT[def.id+'/'+art],rendDa=!!(g&&daten.gerendert&&daten.gerendert[def.id+'/'+art]);
  if(rendDa)hin.push('Die Aufnahme „Melodie vereinfacht“ gibt genau diese Töne wieder ('+g.instrument+', in der Klangwerkstatt gerendert, mit der Zeitachse der Orchesteraufnahme). '+g.nennung);
  if(hin.length){const ul=knoten('ul',{class:'hinweise'});hin.forEach(t=>ul.append(knoten('li',{text:t})));sek.append(ul)}
  const kn=knoten('div',{class:'knoepfe'});
  const name=`${def.name}, ${titel}`;
  const hoeren=knoten('button',{type:'button',class:'knopf haupt','data-aktion':'hoeren','aria-label':`${name}: Diese Noten anhören`},'▶ Diese Noten anhören');
  const orch=knoten('button',{type:'button',class:'knopf','data-aktion':'orchester','aria-label':`${name}: So klingt es im Orchester`,disabled:!f.aufnahme},'So klingt es im Orchester');
  const allein=knoten('button',{type:'button',class:'knopf','data-aktion':'allein','aria-label':`${name}: Im Notenspiel spielen, allein`},'Im Notenspiel spielen: allein');
  const mit=knoten('button',{type:'button',class:'knopf','data-aktion':'mit','aria-label':`${name}: Im Notenspiel spielen, mit Orchester`},'… mit Orchester');
  kn.append(hoeren,orch,allein,mit);
  let rend=null;
  if(rendDa){
    rend=knoten('button',{type:'button',class:'knopf','data-aktion':'gerendert','data-inst':g.instrument,'aria-label':`${name}: gerenderte Aufnahme (${g.instrument}) anhören`},`Gerenderte Aufnahme (${g.instrument})`);
    kn.append(rend)}
  sek.append(kn);
  const grund=knoten('p',{class:'grund','data-grund':''});sek.append(grund);
  const status=knoten('p',{class:'status','aria-live':'polite'});sek.append(status);
  return{sek,f,bild,hoeren,orch,rend,allein,mit,grund,status}}

function kartenAufbau(){
  const box=$('karten');box.replaceChildren();karten=[];
  for(const def of F.STUECKE){
    const spielB=F.bauen(def,daten,'spiel'),b=Z.laenge==='lang'?F.bauen(def,daten,'lang'):spielB;
    const art=knoten('article',{class:'karte',id:'k-'+def.id,'aria-labelledby':'k-'+def.id+'-h'});
    const kopf=knoten('header',{},knoten('h2',{id:'k-'+def.id+'-h',text:def.name}),
      knoten('p',{class:'takte',text:`Taktart im Katalog ${def.katalogTakt}, in der Partitur ${def.partiturTakt}`}));
    art.append(kopf,knoten('p',{class:'befund',text:def.befund}));
    art.append(knoten('p',{class:'plan'},knoten('b',{text:'Empfehlung aus dem Plan: '}),knoten('span',{text:def.empfehlung})));
    const fas=knoten('div',{class:'fassungen'});art.append(fas);
    const k={def,spielB,b,teile:{}};
    for(const a of['heute','original','einfach']){
      const t=fassungKnoten(def,b,a,spielB);k.teile[a]=t;if(t.sek)fas.append(t.sek)}
    /* Auswahl */
    const fs=knoten('fieldset',{class:'wahl'},knoten('legend',{text:`${def.name}: Wie soll es ins Spiel kommen?`}));
    if(def.vergleich)fs.append(knoten('p',{class:'klein',text:'Nur zum Vergleich: Dieses Stück stimmt schon, es gibt nichts zu entscheiden.'}));
    else{
      const moeglich={original:true,einfach:!!def.regel&&!spielB.einfach.gleichWieOriginal,beides:!!def.regel&&!spielB.einfach.gleichWieOriginal};
      for(const[wert,text]of Object.entries(F.WAHL)){
        const id=`w-${def.id}-${wert}`,ok=moeglich[wert];
        const inp=knoten('input',{type:'radio',name:'w-'+def.id,id,value:wert,disabled:!ok,checked:Z.auswahl[def.id]===wert&&ok});
        inp.addEventListener('change',()=>{Z.auswahl[def.id]=wert;auswahlZeigen()});
        const lab=knoten('label',{for:id,class:ok?'':'nein'},inp,knoten('span',{},text,wert===def.nach&&ok?knoten('span',{class:'empf',text:'(Plan)'}):''));
        fs.append(lab)}
      if(!(!!def.regel&&!spielB.einfach.gleichWieOriginal))fs.append(knoten('p',{class:'klein',text:'Eine vereinfachte Fassung entfällt hier (siehe oben), darum bleibt nur das Original.'}))}
    art.append(fs);box.append(art);karten.push(k)}
  /* die Bilder erst, wenn die Karten im Dokument stehen (die Breite ist bekannt) */
  for(const k of karten)for(const a of['heute','original','einfach']){
    const t=k.teile[a];if(!t.f)continue;
    t.bildObj=bildBauen(t.f,t.bild,t.bild.clientWidth||340);
    knoepfeBinden(k,a,t)}
  auswahlZeigen();spielGrenzen()}

/* ---------- Knöpfe ---------- */
function knopfZurueck(t){
  t.hoeren.textContent='▶ Diese Noten anhören';t.hoeren.classList.remove('laeuft');
  t.orch.textContent='So klingt es im Orchester';t.orch.classList.remove('laeuft');
  if(t.rend){t.rend.textContent=`Gerenderte Aufnahme (${t.rend.dataset.inst})`;t.rend.classList.remove('laeuft')}}
/* wie: 'ton' (die Noten aus den Einzeltönen), 'orchester' (die Aufnahme allein), 'gerendert' (die gerenderte Aufnahme der vereinfachten Fassung) */
async function wiedergabe(t,f,art,wie){
  if(stopp){stopp()}
  const nurOrchester=wie==='orchester',knopf=wie==='orchester'?t.orch:wie==='gerendert'?t.rend:t.hoeren;
  const gz=F.GERENDERT[f.stueck+'/'+art];
  const plan=hoerPlan(f,{rate:wie==='ton'?rateJetzt():1,klick:Z.klick&&!nurOrchester,orchester:nurOrchester||Z.orchester,nurOrchester,
    gerendert:wie==='gerendert'?{url:WEG_HIER+gz.datei,zeiten:daten.gerendert[f.stueck+'/'+art]}:null});
  t.status.className='status';t.status.textContent='Lädt …';
  knopf.classList.add('laeuft');knopf.textContent='■ Anhalten';
  let lauf=null,aus=false;
  stopp=()=>{aus=true;knopfZurueck(t);t.status.textContent='';if(lauf)lauf.stop();stopp=()=>{}};
  try{
    lauf=await Klang.spielen(plan,{instrument:Z.klang,
      beiTon:(n,an)=>{for(const i of n.indizes)t.bildObj.leuchte(i,an)},
      beiEnde:natuerlich=>{if(aus)return;aus=true;knopfZurueck(t);t.status.textContent=natuerlich?'Fertig.':'';stopp=()=>{}}});
    if(aus){lauf.stop();return}
    t.status.textContent=nurOrchester?`Orchester, ${Math.round(plan.dauer*10)/10} Sekunden.`:wie==='gerendert'?`Gerenderte Aufnahme (${gz.instrument}), ${Math.round(plan.dauer*10)/10} Sekunden${Z.klick?', mit Klick auf die Zählzeiten':''}${plan.orchester?', Orchester leise dazu':''}.`:
      `Spielt ${plan.toene.length} ${plan.toene.length===1?'Ton':'Töne'} auf ${INST_NAME[Z.klang]}${Z.klick?', mit Klick auf die Zählzeiten':''}${plan.orchester?', Orchester leise dazu':''} (${Math.round(rateJetzt()*100)} Prozent).`
  }catch(e){
    aus=true;knopfZurueck(t);t.status.className='status fehler';t.status.textContent='Das ging nicht: '+(e&&e.message||e);stopp=()=>{}}}

function knoepfeBinden(k,art,t){
  t.hoeren.addEventListener('click',()=>{if(t.hoeren.classList.contains('laeuft')){stopp();return}wiedergabe(t,t.f,art,'ton')});
  t.orch.addEventListener('click',()=>{if(t.orch.classList.contains('laeuft')){stopp();return}wiedergabe(t,t.f,art,'orchester')});
  if(t.rend)t.rend.addEventListener('click',()=>{if(t.rend.classList.contains('laeuft')){stopp();return}wiedergabe(t,t.f,art,'gerendert')});
  t.allein.addEventListener('click',()=>notenspiel(k,art,t,'allein'));
  t.mit.addEventListener('click',()=>notenspiel(k,art,t,'mit'))}

/* ---------- Das Notenspiel (Kern ansicht/notenspiel/) ---------- */
let kern=null,kernBereit=null;
function kernHolen(){
  if(kern)return kernBereit;
  kern=Notenspiel.erzeuge({host:$('kernhost'),wegSpiel:WEG+'audio/spiel/',wegStueck:WEG+'audio/stuecke/',instrument:Z.spielInst,kontext:()=>Klang.kontext(),
    beiEnde:e=>ergebnisZeigen(e),beiAbbruch:()=>spielZu(),beiVersatz:()=>{},einstimmen:()=>false,verzoegerung:()=>0,frageSekunden:()=>60,drueckeMin:()=>0});
  T.kern=kern;
  kernBereit=kern.laden();return kernBereit}
let letzterStart=null;
/* Kann das Notenspiel diese Fassung mit diesem Instrument? Rückgabe {ok, grund, e (Eintrag)} */
function kernWahl(f,name,inst){
  const schlag=inst==='triangel',ke=F.kernEintrag(f,name);
  if(ke.kern.ok)return{ok:true,ke};
  if(schlag)return{ok:true,ke:F.schlagEintrag(f,name),schlag:true};
  return{ok:false,grund:ke.kern.grund}}
function spielGrenzen(){
  /* Knöpfe sperren, wo das Notenspiel die Fassung nicht zeichnen kann, und sagen, warum */
  for(const k of karten)for(const a of['heute','original','einfach']){
    const t=k.teile[a];if(!t.f)continue;
    const w=kernWahl(t.f,k.def.id+'-'+a+'-'+Z.laenge,Z.spielInst);
    for(const b of[t.allein,t.mit])b.disabled=!w.ok;
    t.grund.textContent=w.ok?(w.schlag?'Die Triangel zählt nur die Zählzeiten der Taktart; die Noten zeichnet sie nicht.':a!=='heute'&&Z.laenge==='spiel'&&k.def.id==='marsch'&&a==='einfach'?'Im Notenspiel zählt die Pause zur Note davor; es spielt dasselbe wie „heute“.':''):`Im Notenspiel noch nicht spielbar: ${w.grund} Mit der Triangel geht es (sie zählt nur).`}}
async function notenspiel(k,art,t,wie){
  Klang.kontext();   // der Tonkontext muss in der Geste entstehen (iOS), bevor etwas geladen wird
  if(stopp)stopp();
  const f=t.f,name=k.def.id+'-'+art+'-'+Z.laenge,inst=Z.spielInst;
  const w=kernWahl(f,name,inst);if(!w.ok)return;
  t.status.className='status';t.status.textContent='Das Notenspiel wird vorbereitet …';
  try{
    await kernHolen();
    const ke=w.ke,zeiten=kern.zeiten();
    if(ke.eigen)zeiten[ke.schluessel]=ke.eintrag;
    const nBars=f.takte[1]-f.takte[0]+1,kreuze=Math.max(0,f.tonart);
    const rate=Z.tempo==='original'?'marsch':Z.tempo;
    kern.kontext();kern.knoepfeBauen(inst);
    $('spiel').hidden=false;$('spiel-ergebnis').hidden=true;hintergrund(true);
    $('spiel-titel').textContent=`${k.def.name}, ${f.titel}, ${INST_NAME[inst]}, ${wie==='allein'?'allein':'mit Orchester'}`;
    document.body.style.overflow='hidden';
    letzterStart={k,art,t,wie};
    kern.starten({stufe:wie==='allein'?'selbst':'mitspielen',schwer:1,tempo:rate,instrument:inst,stueck:{datei:ke.schluessel,katalog:ke.katalog,kreuze},balken:true,klick:Z.klick,halten:false,mitzaehlen:false,uebung:false,
      o:{fenster:.3,schwelle:100,schritt:.1,takte:nBars}},false);
    t.status.textContent='';
    $('spiel-zu').focus()}
  catch(e){t.status.className='status fehler';t.status.textContent='Das Notenspiel ging nicht: '+(e&&e.message||e);spielZu()}}
/* Während das Notenspiel offen ist, bleibt die Seite dahinter für Tastatur und Vorlesen unerreichbar */
function hintergrund(zu){for(const e of document.querySelectorAll('body>header,body>main'))e.inert=zu}
function spielZu(){
  if(kern&&kern.laeuft())kern.abbrechen();
  $('spiel').hidden=true;$('spiel-ergebnis').hidden=true;document.body.style.overflow='';hintergrund(false);
  const l=letzterStart;if(l&&l.t&&l.t.allein)l.t.allein.focus()}
function ergebnisZeigen(e){
  const box=$('spiel-ergebnis');box.replaceChildren();box.hidden=false;
  let satz;
  if(e.art==='kreis')satz=`${e.liste.length} ${e.liste.length===1?'Durchgang':'Durchgänge'} gespielt.`;
  else{const erg=e.erg;satz=`${erg.getroffen} von ${erg.gesamt} Noten getroffen, ${erg.wert} Punkte.`}
  box.append(knoten('h2',{text:'Runde zu Ende'}),knoten('p',{class:'satz',text:satz}));
  const nochmal=knoten('button',{type:'button',class:'knopf haupt',id:'nochmal',text:'Noch einmal'}),zu=knoten('button',{type:'button',class:'knopf',text:'Schließen'});
  nochmal.addEventListener('click',()=>{const l=letzterStart;box.hidden=true;if(l)notenspiel(l.k,l.art,l.t,l.wie)});
  zu.addEventListener('click',spielZu);
  box.append(knoten('div',{class:'reihe'},nochmal,zu));nochmal.focus()}

/* ---------- Einstellungen und Auswahl ---------- */
function leisteBinden(){
  for(const b of document.querySelectorAll('#leiste [data-wahl]')){
    b.addEventListener('click',()=>{
      const feld=b.dataset.wahl,wert=b.dataset.wert;if(Z[feld]===wert)return;
      stopp();Z[feld]=wert;
      for(const x of document.querySelectorAll(`#leiste [data-wahl="${feld}"]`))x.setAttribute('aria-pressed',String(x===b));
      if(feld==='laenge'){kartenAufbau();return}
      if(feld==='tempo'){
        if(wert!=='original'&&Z.orchester){Z.orchester=false;schalterZeigen();melde('Das Orchester läuft nur im Originaltempo; „Orchester leise dazu“ ist aus.')}else melde('')}
      if(feld==='spielInst')spielGrenzen()})}
  for(const b of document.querySelectorAll('#leiste [data-schalter]')){
    b.addEventListener('click',()=>{
      const s=b.dataset.schalter;Z[s]=!Z[s];
      if(s==='orchester'&&Z.orchester&&Z.tempo!=='original'){Z.tempo='original';for(const x of document.querySelectorAll('#leiste [data-wahl="tempo"]'))x.setAttribute('aria-pressed',String(x.dataset.wert==='original'));melde('Das Orchester läuft nur im Originaltempo; das Tempo steht jetzt auf „Original“.')}
      else melde('');
      schalterZeigen();stopp()})}}
function schalterZeigen(){for(const b of document.querySelectorAll('#leiste [data-schalter]'))b.setAttribute('aria-pressed',String(!!Z[b.dataset.schalter]))}
function auswahlZeigen(){
  const text=F.wahlText(Z.auswahl),w=F.wahlSchreiben(Z.auswahl);
  $('ausw-text').value=text;
  const url=new URL(location.href);url.search=w?'?w='+w:'';url.hash='';
  $('ausw-adresse').textContent=url.toString();
  try{history.replaceState(null,'',w?'?w='+w:location.pathname)}catch(e){}}
async function kopieren(text,ziel,meldung){
  try{await navigator.clipboard.writeText(text);$('kopiert').textContent=meldung}
  catch(e){ziel.focus();if(ziel.select)ziel.select();$('kopiert').textContent='Bitte mit Strg+C (am Telefon: markieren und kopieren) übernehmen.'}}
$('kopieren').addEventListener('click',()=>kopieren($('ausw-text').value,$('ausw-text'),'Text kopiert.'));
$('kopieren-adresse').addEventListener('click',()=>kopieren($('ausw-adresse').textContent,$('ausw-text'),'Adresse kopiert.'));
$('ausw-text').addEventListener('focus',e=>e.target.select());
$('spiel-zu').addEventListener('click',spielZu);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('spiel').hidden)spielZu()});

/* ---------- Start ---------- */
let breite0=0,neuZeichnen=0;
window.addEventListener('resize',()=>{
  clearTimeout(neuZeichnen);
  neuZeichnen=setTimeout(()=>{const b=$('karten').clientWidth;if(daten&&Math.abs(b-breite0)>30&&!T.laeuft&&$('spiel').hidden){breite0=b;kartenAufbau()}},250)});
async function los(){
  try{
    window.__toene=window.__toene||[];
    const z=await fetch(WEG+'audio/stuecke/zeiten.json').then(r=>{if(!r.ok)throw new Error('zeiten.json: '+r.status);return r.json()});
    daten={KATALOG,LANG:NOTEN_LANG,ZEITEN:z.dateien,gerendert:{}};T.daten=daten;
    for(const[k,g]of Object.entries(F.GERENDERT)){try{const r=await fetch(g.zeiten);if(r.ok)daten.gerendert[k]=await r.json()}catch(e){}}
    leisteBinden();$('laden').hidden=true;breite0=$('karten').clientWidth;kartenAufbau();
    T.bereit=true;window.dispatchEvent(new Event('fassungen-bereit'))}
  catch(e){$('laden').hidden=true;const m=$('fehler');m.hidden=false;m.textContent='Die Daten konnten nicht geladen werden: '+(e&&e.message||e);console.error(e)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',los);else los();
})();
