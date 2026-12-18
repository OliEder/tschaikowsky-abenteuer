"use strict";
/* Werkstatt „Notenblatt-Puzzle“: die Seite. Rechnen steht in rein.js (getestet), hier nur Zeichnen und Bedienen. Nur DOM-Methoden, kein HTML aus Text. */
(()=>{
const NS='http://www.w3.org/2000/svg',P=Puzzle,$=s=>document.querySelector(s);
const reduziert=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
let ruhig=reduziert;
const BLAETTER=KOMBI.filter(k=>Array.isArray(k.stuecke)&&KATALOG.melodien[k.melodie]&&NOTEN_LANG[k.melodie]).map((k,i)=>({id:k.id,melodie:k.melodie,name:'Blatt '+(i+1)+' ('+KATALOG.melodien[k.melodie].name+')',stuecke:k.stuecke.length}));
let W=P.werteLesen(location.search,BLAETTER.map(b=>b.id));
const el=(name,attr,eltern)=>{const e=document.createElementNS(NS,name);for(const k in attr||{})e.setAttribute(k,attr[k]);if(eltern)eltern.appendChild(e);return e};
const pfad=p=>'M'+p.map(q=>q[0].toFixed(2)+' '+q[1].toFixed(2)).join('L')+'Z';
const linie=p=>'M'+p.map(q=>q[0].toFixed(2)+' '+q[1].toFixed(2)).join('L');
const svg=$('#tisch'),blattCache={};
let blatt=null,teil=null,sp=null,z=[],winkel=[],eintraege=[],ansageText='',statusZeit=0,notiz='',sc=1,aktiv=null,summenLauf=null;

const blattFuer=id=>{
  if(blattCache[id])return blattCache[id];
  const b=BLAETTER.find(x=>x.id===id),lang=NOTEN_LANG[b.melodie],bl=P.blattBauen(lang,notenbild);
  bl.info=b;bl.melodie=KATALOG.melodien[b.melodie];bl.lang=lang;return blattCache[id]=bl};

/* ---------- Ansagen ---------- */
function ansage(text,art){
  ansageText=text;
  const a=$('#ansage');a.textContent='';setTimeout(()=>{a.textContent=text},30);
  const s=$('#status');s.textContent=text;s.className='da'+(art==='fertig'?' fertig':'');
  clearTimeout(statusZeit);statusZeit=setTimeout(()=>{if(art!=='fertig')s.className=''},art==='fertig'?60000:3200)}

/* ---------- Aufbau ---------- */
function aufbauen(){
  const fl=$('#tischflaeche'),cw=Math.max(200,fl.clientWidth),ch=Math.max(150,fl.clientHeight);
  blatt=blattFuer(W.blatt);
  let n=W.n;notiz='';
  do{teil=P.zerreisse(blatt.B,blatt.H,n,W.seed,{punkte:blatt.punkte});if(!teil.ohneTinte||n<=4)break;n--}while(true);
  if(n<W.n)notiz='Dieses Blatt hat zu wenig Noten für '+W.n+' Teile, ohne dass ein Stück leer bleibt: es sind '+n+' Teile.';
  const[WW,WH,s]=P.weltFuer(teil,cw,ch,W.art);sc=s;
  sp=P.neuesSpiel(teil,{stufe:W.stufe,art:W.art,fang:W.fang/100*blatt.H,welt:[WW,WH],seed:W.seed});
  z=teil.stuecke.map((_,i)=>i);winkel=sp.lage.map(l=>l.rot*90);
  zeichneAlles(WW,WH);beschrifte();rahmenInfo()}

function zeichneAlles(WW,WH){
  svg.replaceChildren();svg.classList.remove('ganz','zieht','tast');svg.setAttribute('viewBox',`0 0 ${WW.toFixed(2)} ${WH.toFixed(2)}`);svg.setAttribute('preserveAspectRatio','xMidYMid meet');
  svg.setAttribute('aria-label','Tisch mit '+teil.stuecke.length+' Stücken des Notenblatts');
  const defs=el('defs',{},svg),f=el('filter',{id:'unscharf',x:'-20%',y:'-20%',width:'140%',height:'140%'},defs);el('feGaussianBlur',{stdDeviation:'.9'},f);
  const inhalt=el('g',{id:'blattinhalt'},defs);
  const doc=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">'+blatt.inhalt+'</svg>','image/svg+xml');
  [...doc.documentElement.childNodes].forEach(k=>inhalt.appendChild(document.importNode(k,true)));
  teil.stuecke.forEach((s,i)=>{const c=el('clipPath',{id:'cp'+i},defs);el('path',{d:pfad(s.umriss)},c)});
  if(sp.art==='rahmen')el('rect',{class:'rahmenlinie',x:sp.ursprung[0],y:sp.ursprung[1],width:teil.B,height:teil.H,rx:1.5},svg);
  const ebene=el('g',{id:'ebene'},svg);
  eintraege=teil.stuecke.map((s,i)=>{
    const sch=el('g',{class:'sch'},ebene),sp1=el('g',{class:'pose'},sch);
    el('path',{class:'schatten',d:pfad(s.umriss),filter:'url(#unscharf)'},sp1);
    const g=el('g',{class:'stueck','data-i':i},ebene),pose=el('g',{class:'pose'},g);
    el('path',{class:'papier',d:pfad(s.umriss)},pose);
    const cg=el('g',{'clip-path':`url(#cp${i})`},pose);el('use',{href:'#blattinhalt'},cg);
    const runs=s.risse.map(linie).join('');
    if(runs){const rg=el('g',{'clip-path':`url(#cp${i})`},pose);el('path',{class:'weich',d:runs},rg);el('path',{class:'faser',d:runs},rg)}
    el('path',{class:'kante',d:pfad(s.umriss)},pose);
    if(runs)el('path',{class:'riss',d:runs},pose);
    el('path',{class:'leuchte',d:pfad(s.umriss)},pose);
    return{g,sch,posen:[sp1,pose],schg:sch}});
  const ganz=el('g',{class:'ganzesblatt',id:'ganzes'},svg);
  el('rect',{class:'bl',x:0,y:0,width:teil.B,height:teil.H,rx:1.5},ganz);el('use',{href:'#blattinhalt'},ganz);
  const griffe=el('g',{id:'griffe'},svg);
  teil.stuecke.forEach((s,i)=>{
    const g=el('g',{class:'griff',tabindex:'0',role:'button','data-i':i},griffe);el('path',{class:'ring',d:pfad(s.umriss)},g);
    eintraege[i].griff=g;
    g.addEventListener('keydown',e=>taste(e,i));g.addEventListener('focus',()=>{});});
  ordne();alle()}

const poseText=i=>{const s=teil.stuecke[i],l=sp.lage[i];return`translate(${(sp.ursprung[0]+s.mitte[0]+l.x).toFixed(2)} ${(sp.ursprung[1]+s.mitte[1]+l.y).toFixed(2)}) rotate(${winkel[i].toFixed(2)}) translate(${(-s.mitte[0]).toFixed(2)} ${(-s.mitte[1]).toFixed(2)})`};
function pose(i){
  const t=poseText(i),e=eintraege[i];e.posen.forEach(p=>p.setAttribute('transform',t));e.griff.setAttribute('transform',t);
  const hoch=aktiv&&aktiv.gruppe&&aktiv.gruppe.includes(i);e.sch.setAttribute('transform',hoch?'translate(3 4.4)':'translate(1.2 1.9)')}
const alle=()=>teil.stuecke.forEach((_,i)=>pose(i));
/* Reihenfolge im Bild: Gruppen nach ihrem obersten Stück; je Gruppe erst alle Schatten, dann alle Stücke (verbundene Stücke werfen keinen Schatten aufeinander) */
function ordne(){
  const ebene=$('#ebene'),gr=new Map();
  z.forEach((i,pos)=>{const k=sp.lage[i].gruppe;if(!gr.has(k))gr.set(k,{pos:0,m:[]});const e=gr.get(k);e.pos=pos;e.m.push(i)});
  [...gr.values()].sort((a,b)=>a.pos-b.pos).forEach(e=>{e.m.forEach(k=>ebene.appendChild(eintraege[k].sch));e.m.forEach(k=>ebene.appendChild(eintraege[k].g))})}
function nachVorn(i){const g=P.gruppeVon(sp,i);z=z.filter(k=>!g.includes(k)).concat(g.slice().sort((a,b)=>z.indexOf(a)-z.indexOf(b)));ordne()}
function zustandKlassen(){teil.stuecke.forEach((_,i)=>{const l=sp.lage[i],c=eintraege[i].g.classList;c.toggle('fest',sp.art==='rahmen'&&l.fest);c.toggle('zieht',!!aktiv&&aktiv.gruppe.includes(i))})}

/* Beschriftung: die Lage am Blatt wird erst nach dem Einrasten genannt */
function beschrifte(){
  teil.stuecke.forEach((_,i)=>{
    const l=sp.lage[i],mit=P.gruppeVon(sp,i).length>1,eingerastet=sp.art==='rahmen'?l.fest:mit;
    let t='Stück '+(i+1)+' von '+teil.stuecke.length;
    if(sp.stufe===2&&!eingerastet)t+=', '+(l.rot?'gedreht um '+l.rot*90+' Grad':'nicht gedreht');
    if(eingerastet)t+=', eingerastet, sitzt '+P.ortText(teil,i);
    else t+=', liegt lose auf dem Tisch';
    eintraege[i].griff.setAttribute('aria-label',t)});
  zustandKlassen()}

/* ---------- Zeigerbedienung ---------- */
const zuWelt=e=>{const m=svg.getScreenCTM().inverse(),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m);return[p.x,p.y]};
const klientVon=(wx,wy)=>{const p=new DOMPoint(wx,wy).matrixTransform(svg.getScreenCTM());return[p.x,p.y]};
svg.addEventListener('pointerdown',e=>{
  svg.classList.remove('tast');
  if(e.button>0||!sp||sp.fertig||aktiv)return;
  const w=zuWelt(e),i=P.treffer(sp,z,w,7/sc*1.2);
  if(i<0)return;
  e.preventDefault();
  aktiv={i,id:e.pointerId,letzte:w,x0:e.clientX,y0:e.clientY,t0:performance.now(),bewegt:false,gruppe:P.gruppeVon(sp,i)};
  try{svg.setPointerCapture(e.pointerId)}catch(_){}
  nachVorn(i);eintraege[i].griff.focus({preventScroll:true});zustandKlassen();alle()});
svg.addEventListener('pointermove',e=>{
  if(!aktiv||e.pointerId!==aktiv.id)return;
  if(!aktiv.bewegt){if(Math.hypot(e.clientX-aktiv.x0,e.clientY-aktiv.y0)<8)return;aktiv.bewegt=true;svg.classList.add('zieht')}
  const w=zuWelt(e);P.verschiebe(sp,aktiv.i,w[0]-aktiv.letzte[0],w[1]-aktiv.letzte[1]);aktiv.letzte=w;
  aktiv.gruppe.forEach(pose)});
const ende=e=>{
  if(!aktiv||e.pointerId!==aktiv.id)return;
  const a=aktiv;aktiv=null;svg.classList.remove('zieht');
  try{svg.releasePointerCapture(e.pointerId)}catch(_){}
  if(!a.bewegt&&e.type==='pointerup'&&performance.now()-a.t0<700)tippe(a.i);
  else if(a.bewegt&&e.type==='pointerup')ablegen(a.i);
  zustandKlassen();alle()};
svg.addEventListener('pointerup',ende);svg.addEventListener('pointercancel',ende);

/* Loslassen oder Eingabetaste: versucht einzurasten */
function ablegen(i,mitAnsage){
  const r=P.rastern(sp,i);
  const nr=i+1;
  if(r.gerastet){
    z=z.filter(k=>!r.neu.includes(k)).concat(r.neu.slice().sort((a,b)=>z.indexOf(a)-z.indexOf(b)));ordne();
    r.neu.forEach(k=>{pose(k);const c=eintraege[k].g.classList;c.add('rast');setTimeout(()=>c.remove('rast'),700)});
    beschrifte();
    if(r.fertig)return fertig();
    ansage(sp.art==='rahmen'?'Stück '+nr+' ist eingerastet: '+P.ortText(teil,i)+'.':'Stück '+nr+' ist eingerastet und hängt jetzt an '+(P.gruppeVon(sp,i).length-1)+' weiteren. Es sitzt '+P.ortText(teil,i)+'.')}
  else if(mitAnsage){
    ansage(r.grund==='drehung'?'Stück '+nr+' ist noch nicht eingerastet.':'Stück '+nr+' ist noch nicht eingerastet.')}
  beschrifte()}

function tippe(i){
  if(sp.stufe!==2){return}
  const l=sp.lage[i];
  if(l.fest||P.gruppeVon(sp,i).length>1){ansage('Dieses Stück sitzt schon richtig und lässt sich nicht mehr drehen.');return}
  drehen(i)}
function drehen(i){
  if(!P.drehe(sp,i))return false;
  const start=winkel[i],end=Math.round(start/90)*90+90,t0=performance.now(),dauer=ruhig?0:170;
  const schritt=now=>{const k=dauer?Math.min(1,(now-t0)/dauer):1,e=1-Math.pow(1-k,3);winkel[i]=start+(end-start)*e;pose(i);if(k<1)requestAnimationFrame(schritt);else{winkel[i]=((end%360)+360)%360;pose(i)}};
  requestAnimationFrame(schritt);
  beschrifte();return true}

function fertig(){
  const dx=sp.art==='rahmen'?0:sp.lage[0].x,dy=sp.art==='rahmen'?0:sp.lage[0].y;
  $('#ganzes').setAttribute('transform',`translate(${(sp.ursprung[0]+dx).toFixed(2)} ${(sp.ursprung[1]+dy).toFixed(2)})`);
  svg.classList.add('ganz');
  eintraege.forEach(e=>e.griff.setAttribute('tabindex','-1'));if(document.activeElement&&svg.contains(document.activeElement))document.activeElement.blur();
  ansage('Geschafft: Das Notenblatt ist wieder ganz. Die Noten laufen über die Risse hinweg.','fertig')}

/* ---------- Tastatur ---------- */
function taste(e,i){
  if(e.key.length>1||e.key===' '||e.key==='r'||e.key==='R')svg.classList.add('tast');
  if(sp.fertig||e.altKey||e.ctrlKey||e.metaKey)return;
  const schritt=(e.shiftKey?16:5),T={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(T){e.preventDefault();e.stopPropagation();
    if(sp.lage[i].fest){ansage('Dieses Stück sitzt schon.');return}
    nachVorn(i);P.verschiebe(sp,i,T[0]*schritt,T[1]*schritt);P.gruppeVon(sp,i).forEach(pose);eintraege[i].griff.focus({preventScroll:true});return}
  if(e.key==='r'||e.key==='R'||e.key===' '){e.preventDefault();
    if(sp.stufe!==2){ansage('In Stufe 1 liegen alle Stücke richtig herum.');return}
    if(sp.lage[i].fest||P.gruppeVon(sp,i).length>1){ansage('Dieses Stück sitzt schon richtig.');return}
    drehen(i);ansage('Stück '+(i+1)+' gedreht um '+sp.lage[i].rot*90+' Grad.');return}
  if(e.key==='Enter'){e.preventDefault();ablegen(i,true)}}

/* ---------- Zweiter Weg (Vorschlag): Pip summt, die Stücke leuchten in der Reihenfolge der Melodie ---------- */
async function summen(){
  if(summenLauf){summenLauf.stop();return}
  const S=blatt.lang.summen;if(!S){ansage('Zu diesem Blatt gibt es keine Summ-Aufnahme.');return}
  /* Einsätze der gezeigten Noten mit ihrer Zeit in der Aufnahme (noten.js, aus zeiten.json), und welches Stück die Note trägt */
  const folge=[];
  blatt.lang.noten.forEach((n,k)=>{const t=S.zeit[k],p=blatt.notenPunkte[k];if(t==null||!p)return;
    let b=-1,bd=Infinity;teil.stuecke.forEach((s,i)=>{if(P.imPolygon(s.umriss,p.x,p.y)){b=i;bd=0}else{const d=P.abstandUmriss(s.umriss,p.x,p.y);if(d<bd){bd=d;b=i}}});
    folge.push({t,stueck:b})});
  if(!folge.length)return;
  let au=null,stumm=false;
  try{au=new Audio('../../'+S.datei);await au.play()}catch(_){stumm=true;au=null}
  const t0=performance.now();let lauf=true;
  const aus=()=>eintraege.forEach(x=>x.g.classList.remove('leuchtet'));
  const ende=()=>{lauf=false;if(au)au.pause();aus();summenLauf=null;$('#summen').setAttribute('aria-pressed','false')};
  summenLauf={stop(){ende();ansage('Pip hört auf zu summen.')}};
  $('#summen').setAttribute('aria-pressed','true');ansage('Pip summt. Die Stücke leuchten in der Reihenfolge der Melodie.');
  const schritt=()=>{
    if(!lauf)return;
    const t=au&&!stumm?au.currentTime:(performance.now()-t0)/1000;
    let k=-1;for(let j=0;j<folge.length;j++)if(t>=folge[j].t&&t<folge[j].t+.9)k=j;
    eintraege.forEach((x,i)=>x.g.classList.toggle('leuchtet',k>=0&&folge[k].stueck===i));
    if(t>folge[folge.length-1].t+1.2||(au&&au.ended)){ende();return}
    requestAnimationFrame(schritt)};
  requestAnimationFrame(schritt)}

/* ---------- Einstellungen ---------- */
const adresse=()=>{const s=P.werteSchreiben(W);return location.pathname+(s?'?'+s:'')};
function schreibeWerte(){
  const text=P.werteText(W,blatt&&blatt.info);
  $('#werte').textContent=text+'\n'+location.origin+adresse();
  try{history.replaceState(null,'',adresse())}catch(_){}}
function anzeigen(){
  const b=BLAETTER.find(x=>x.id===W.blatt);
  $('#blatt').value=W.blatt;$('#n').value=W.n;$('#n-o').textContent=W.n;$('#fang').value=W.fang;$('#fang-o').textContent=W.fang+' %';$('#seed').value=W.seed;
  document.querySelectorAll('#z-stufe .chip').forEach(c=>c.setAttribute('aria-pressed',String(+c.dataset.stufe===W.stufe)));
  document.querySelectorAll('#z-art .chip').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.art===W.art)));
  $('#zw').setAttribute('aria-pressed',String(W.zw==='summen'));$('#summen').hidden=W.zw!=='summen';
  $('#blattinfo').textContent='';
  $('#kurz').textContent=W.stufe===2?'Stücke ziehen, ein Tipp dreht. Erklärung: „Einstellungen“.':'Stücke ziehen und zusammensetzen. Erklärung: „Einstellungen“.'}
function rahmenInfo(){
  const lang=blatt.lang,b0=BLAETTER.find(x=>x.id===W.blatt);
  $('#blattinfo').textContent='Längere Fassung aus der Partitur: Takte '+lang.von+' bis '+(lang.von+blatt.takte-1)+' von '+lang.von+' bis '+lang.bis+', '+blatt.noten+' Noten (im Spiel heute: '+KATALOG.melodien[b0.melodie].noten.length+'); im Spiel hat das Blatt '+b0.stuecke+' Stücke.';
  const n=$('#notiz');n.hidden=!notiz;n.textContent=notiz;
  const px=W.fang/100*blatt.H*sc;$('#fangpx').textContent='Etwa '+Math.round(px)+' Pixel auf diesem Bildschirm.';
  $('#teilinfo').textContent=teil.stuecke.length+' Teile, kleinstes Stück '+(teil.kleinste*sc).toFixed(0)+' Pixel dick (Ziel am Telefon: '+P.MIN_PX+'), '+teil.ohneTinte+' ohne Noteninhalt.'}
function neu(){
  if(summenLauf)summenLauf.stop();
  anzeigen();aufbauen();anzeigen();rahmenInfo();schreibeWerte();
  const s=$('#status');s.className='';}
const setze=(k,v)=>{W[k]=v;neu()};

function verdrahte(){
  const sel=$('#blatt');BLAETTER.forEach(b=>{const o=document.createElement('option');o.value=b.id;o.textContent=b.name;sel.appendChild(o)});
  sel.addEventListener('change',()=>setze('blatt',sel.value));
  $('#n').addEventListener('input',e=>setze('n',+e.target.value));
  $('#fang').addEventListener('input',e=>{W.fang=+e.target.value;if(sp){sp.fang=W.fang/100*blatt.H}$('#fang-o').textContent=W.fang+' %';rahmenInfo();schreibeWerte()});
  document.querySelectorAll('#z-stufe .chip').forEach(c=>c.addEventListener('click',()=>setze('stufe',+c.dataset.stufe)));
  document.querySelectorAll('#z-art .chip').forEach(c=>c.addEventListener('click',()=>setze('art',c.dataset.art)));
  $('#zw').addEventListener('click',()=>{W.zw=W.zw==='summen'?'aus':'summen';anzeigen();schreibeWerte()});
  $('#seed').addEventListener('change',e=>setze('seed',Math.max(0,Math.min(999999,parseInt(e.target.value,10)||0))));
  $('#seedplus').addEventListener('click',()=>setze('seed',W.seed+1));
  $('#mischen').addEventListener('click',()=>setze('seed',W.seed+1));
  $('#summen').addEventListener('click',summen);
  const kopieren=async text=>{try{await navigator.clipboard.writeText(text)}catch(_){const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(__){}ta.remove()}$('#kopiert').textContent='Kopiert.';setTimeout(()=>{$('#kopiert').textContent=''},2000)};
  $('#kopieren').addEventListener('click',()=>kopieren($('#werte').textContent));
  $('#linkkop').addEventListener('click',()=>kopieren(location.origin+adresse()));
  const app=$('#app'),pk=$('#panelknopf'),umschalten=zu=>{app.classList.toggle('panelzu',zu);pk.setAttribute('aria-pressed',String(!zu))};
  pk.addEventListener('click',()=>umschalten(!app.classList.contains('panelzu')));
  $('#zu').addEventListener('click',()=>umschalten(true));
  document.addEventListener('keydown',e=>{if(e.key==='Tab')svg.classList.add('tast')});
  if(innerWidth<=1000)umschalten(true);
  if(reduziert){$('#hinweis').hidden=false}
  let breite=0,hoehe=0,spaeter=0;
  const ro=new ResizeObserver(()=>{
    const f=$('#tischflaeche'),b=f.clientWidth,h=f.clientHeight;if(!breite){breite=b;hoehe=h;return}
    if(Math.abs(b/h-breite/hoehe)/(breite/hoehe)>.25){breite=b;hoehe=h;clearTimeout(spaeter);spaeter=setTimeout(neu,200)}});
  ro.observe($('#tischflaeche'))}

verdrahte();
neu();
/* Prüfzugang für die Fotoskripte (kein Teil der Bedienung) */
window.__p={nachVorn:i=>nachVorn(i),get sp(){return sp},get z(){return z},get teil(){return teil},get blatt(){return blatt},get sc(){return sc},klient:klientVon,welt:zuWelt,ansage:()=>ansageText};
})();
