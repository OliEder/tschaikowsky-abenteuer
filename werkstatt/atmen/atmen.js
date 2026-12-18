"use strict";
/* Schale der Seite „Atmen im Code“ (Werkstatt). Rechnen steht in rein.js, Daten je Figur in daten.js.
   Das Bild einer Figur wird in Bildschirmauflösung in ein Zwischenbild gezeichnet (mit Lidschlag), dann Zeile für Zeile stetig verschoben
   (bilinear, vormultipliziert) in ein Canvas geschrieben: ohne Nähte, ohne Streifen, jede Art mit demselben Weg. */
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const FIG_X=[22,52,77,104,136];          // Mitte der Figuren in Einheiten der Bühne (160 breit)
const BODEN=92;                          // Fußpunkt, wie das Kind im Spiel am vorderen Weg
const BASIS_U=6;                         // Bezug für die Messung: Bühne 960 x 600 Pixel, also 6 Pixel je Einheit
const SZENEN=[['foyer','Foyer'],['arbeitszimmer','Arbeitszimmer'],['ballettsaal','Ballettsaal'],['markt','Markt'],['teestube','Teestube'],['probebuehne','Probebühne']];
const reduziert=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=Atmen.werteLesen(location.search);
W.trotzdem=false;
let pausiert=false,eingefroren=null,t0=performance.now(),letzterLauf=0;
const zeit=()=>eingefroren!==null?eingefroren:(performance.now()-t0)/1000;
const aktiv=()=>!reduziert||W.trotzdem;

/* ---------- Figuren ---------- */
const ids=()=>['maedchen','junge','pip','tsch',W.extra];
let figs=[];
const laden=src=>new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src});
async function figurenBauen(){
  const buehne=$('#buehne');
  for(const f of figs){f.el.remove();f.schatten.remove()}
  figs=[];
  const liste=ids();
  for(let i=0;i<liste.length;i++){
    const id=liste[i],def=ATMEN_FIGUREN.eintrag(id);
    if(!def)continue;
    const img=await laden(def.bild);
    if(!img)continue;
    const lidImg=def.lid?await laden(def.lid.bild):null;
    const el=document.createElement('div');el.className='fig';el.dataset.id=id;
    const cv=document.createElement('canvas');
    const ruhe=document.createElement('div');ruhe.className='ruhe';
    const strip=document.createElement('div');strip.className='strip';ruhe.appendChild(strip);
    const l1=document.createElement('div');l1.className='linie';const l2=document.createElement('div');l2.className='linie';
    const nm=document.createElement('div');nm.className='name';nm.textContent=def.name;
    el.append(cv,ruhe,l1,l2,nm);
    const schatten=document.createElement('div');schatten.className='schatten';
    buehne.append(schatten,el);
    const f={id,def,idx:i,img,lidImg,el,cv,ctx:cv.getContext('2d'),ruhe,strip,l1,l2,schatten,nat:{b:img.naturalWidth,h:img.naturalHeight},
      zuf:Atmen.zufall(1234+i*77),blinkNext:0,blinkStart:-9,key:'',quelle:null,basis:null,aus:null,letzterD:0,letzterKopf:0,
      modus:W.fm[id]||W.modus};
    f.blinkNext=Atmen.naechstesBlinzeln(0,f.zuf()*.6);
    figs.push(f);
  }
  layout();
  tabelle();
}

const trenn=f=>{const w=W.tr[f.id]||(f.def.trenn)||{hals:22,hueft:55};const t=Atmen.trennung(w.hals/100,w.hueft/100);return t};
const dpr=()=>Math.min(3,window.devicePixelRatio||1);

function layout(){
  const schau=$('#schau'),buehne=$('#buehne');
  const cw=schau.clientWidth,ch=schau.clientHeight;
  if(!cw||!ch)return;
  const u=Math.min(cw/160,ch/100),z=W.mass;
  U=u*z;
  buehne.style.width=Math.round(160*U)+'px';buehne.style.height=Math.round(100*U)+'px';
  const d=dpr();
  for(const f of figs){
    const Hc=f.def.hoehe*U,Wc=Hc*f.nat.b/f.nat.h;
    f.Hc=Hc;f.Wc=Wc;
    const x=FIG_X[f.idx]*U;
    f.el.style.left=x+'px';f.el.style.bottom=((100-BODEN)*U)+'px';f.el.style.width=Wc+'px';f.el.style.height=Hc+'px';
    f.schatten.style.left=x+'px';f.schatten.style.width=(Wc*1.1)+'px';f.schatten.style.bottom=((100-BODEN)*U-Hc*.02)+'px';f.schatten.style.height=(Hc*.06)+'px';
    // Zwischenbild in Bildschirmauflösung
    const Wp=Math.max(8,Math.round(Wc*d)),Hp=Math.max(8,Math.round(Hc*d));
    f.Wp=Wp;f.Hp=Hp;f.ps=Math.ceil(3*d);f.pt=Math.ceil(Hp*.025)+3;
    f.cw=Wp+2*f.ps;f.chh=Hp+f.pt;
    f.cv.width=f.cw;f.cv.height=f.chh;
    f.cv.style.width=(f.cw/d)+'px';f.cv.style.height=(f.chh/d)+'px';f.cv.style.left=(-f.ps/d)+'px';
    f.zw=document.createElement('canvas');f.zw.width=Wp;f.zw.height=Hp;
    f.zctx=f.zw.getContext('2d',{willReadFrequently:true});
    f.zctx.imageSmoothingEnabled=true;f.zctx.imageSmoothingQuality='high';
    f.basis=quelleZeichnen(f,0);
    f.aus=f.ctx.createImageData(f.cw,f.chh);
    f.key='';
    // Ruhe-Folge: Bild der Folge hat 640 Höhe, Rahmenbreite aus der Datei
    const rb=f.def.ruheB||0;
    f.ruhe.style.height=Hc+'px';f.ruhe.style.width=(rb?Hc*rb/640:Wc)+'px';f.ruhe.style.left='50%';f.ruhe.style.marginLeft=(-(rb?Hc*rb/640:Wc)/2)+'px';
    ruheSetzen(f);
    const t=trenn(f);
    f.l1.style.top=(t.hals*100)+'%';f.l2.style.top=(t.hueft*100)+'%';
  }
    fuss();
}
let U=6;

function ruheSetzen(f){
  const art=f.modus==='neu'&&f.def.neu?f.def.neu:f.def.ruhe;
  const url='url("'+art+'")';
  if(f.strip.dataset.src!==art){f.strip.dataset.src=art;f.strip.style.backgroundImage=url;
    if(!f.def.ruheB){const i=new Image();i.onload=()=>{f.def.ruheB=Math.round(i.naturalWidth/8);layout()};i.src=art}}
}

/* Zwischenbild: Standbild in Bildschirmauflösung, c = Schließgrad des Lids */
function quelleZeichnen(f,c){
  const ctx=f.zctx,s=f.Wp/f.nat.b;
  ctx.clearRect(0,0,f.Wp,f.Hp);
  ctx.drawImage(f.img,0,0,f.Wp,f.Hp);
  if(c>0&&W.lid==='i'&&f.lidImg&&f.def.lid){
    const l=f.def.lid;ctx.save();ctx.globalAlpha=Math.min(1,c*1.5);ctx.drawImage(f.lidImg,l.x*s,l.y*s,l.b*s,l.h*s);ctx.restore()}
  else if(c>0&&W.lid==='ii'&&f.def.augen){
    for(const e of f.def.augen){
      const x=e.x*s,y=e.y*s,w=e.w*s,h=e.h*s,top=y-h/2;
      ctx.save();ctx.beginPath();ctx.ellipse(x,y,w/2*1.04,h/2*1.04,0,0,Math.PI*2);ctx.clip();
      ctx.fillStyle=f.def.haut;ctx.fillRect(x-w,top-h*.05,w*2,c*h*1.05+h*.05);ctx.restore();
      if(c>.2){ctx.save();ctx.strokeStyle=f.def.strich;ctx.lineWidth=Math.max(1,w*.09);ctx.lineCap='round';
        const yl=top+c*h*.82;ctx.beginPath();ctx.moveTo(x-w*.4,yl-h*.04);ctx.quadraticCurveTo(x,yl+h*.2*c,x+w*.4,yl-h*.04);ctx.stroke();ctx.restore()}}}
  return ctx.getImageData(0,0,f.Wp,f.Hp).data;
}

/* Zeilenweises stetiges Verschieben, bilinear mit vormultiplizierter Deckkraft */
function warpen(f,q,art,d,g){
  const Wq=f.Wp,Hq=f.Hp,cw=f.cw,chh=f.chh,ps=f.ps,pt=f.pt,out=f.aus.data;
  const ax=g.anker*Wq;
  for(let yc=0;yc<chh;yc++){
    const y=yc-pt+.5,z=Atmen.zeile(y,art,d,g),o=yc*cw*4;
    const ys=z.src-.5;
    if(ys<-1||ys>Hq){out.fill(0,o,o+cw*4);continue}
    if(Math.abs(z.src-y)<1e-6&&z.sx===1&&z.shift===0){
      out.fill(0,o,o+cw*4);
      const yi=Math.round(y-.5);
      if(yi>=0&&yi<Hq)out.set(q.subarray(yi*Wq*4,(yi+1)*Wq*4),o+ps*4);
      continue}
    const y0=Math.floor(ys),fy=ys-y0;
    const ra=y0>=0&&y0<Hq?y0*Wq*4:-1,rb=y0+1>=0&&y0+1<Hq?(y0+1)*Wq*4:-1;
    const wa=1-fy,wb=fy;
    for(let xc=0;xc<cw;xc++){
      const xs=ax+((xc-ps+.5)-ax)/z.sx-z.shift-.5;
      const x0=Math.floor(xs),fx=xs-x0;
      let R=0,G=0,B=0,A=0;
      for(let k=0;k<4;k++){
        const xx=x0+(k&1),row=k<2?ra:rb;
        if(row<0||xx<0||xx>=Wq)continue;
        const w=(k<2?wa:wb)*((k&1)?fx:1-fx);
        const p=row+xx*4,al=q[p+3]*w;
        if(al===0)continue;
        R+=q[p]*al;G+=q[p+1]*al;B+=q[p+2]*al;A+=al}
      const po=o+xc*4;
      if(A<=0.5){out[po]=0;out[po+1]=0;out[po+2]=0;out[po+3]=0}
      else{out[po]=R/A;out[po+1]=G/A;out[po+2]=B/A;out[po+3]=A}}}
  f.ctx.putImageData(f.aus,0,0);
}

function zeichne(f,t){
  const imAtmen=f.modus==='atmen'&&aktiv();
  if(f.modus!=='atmen'&&f.modus!=='stand')return;
  const vers=W.vs?Atmen.versatzAnteil(f.idx)*W.da:0;
  const d=imAtmen?Atmen.dehnung(t,{staerke:W.st/100,dauer:W.da,verlauf:W.ve,versatz:vers}):0;
  const kipp=imAtmen&&W.kopf?W.kopf*Math.sin(2*Math.PI*(t+vers*1.3)/(W.da*1.7))*Math.PI/180:0;
  // Lidschlag
  let c=0;
  if(imAtmen&&W.lid!=='aus'){
    if(W.lidTest!=null)c=W.lidTest;
    else{
      if(t>=f.blinkNext){f.blinkStart=f.blinkNext;f.blinkNext=Atmen.naechstesBlinzeln(f.blinkStart,f.zuf())}
      c=Atmen.lidWert(t-f.blinkStart)}}
  const cq=Math.round(c*8)/8;
  const tr=trenn(f);
  const key=[f.modus,W.art,d.toFixed(6),kipp.toFixed(6),cq,W.lid,tr.hals,tr.hueft].join('|');
  if(key===f.key)return;
  f.key=key;
  let q=f.basis;
  if(cq>0){q=quelleZeichnen(f,cq)}
  const g={H:f.Hp,hals:tr.hals,hueft:tr.hueft,anker:.35,kipp};
  warpen(f,q,W.art,d,g);
  f.letzterD=d;f.letzterKopf=Atmen.hub(W.art,d,g);
}

/* ---------- Schleife ---------- */
function schleife(now){
  requestAnimationFrame(schleife);
  if(pausiert&&eingefroren===null)return;
  if(now-letzterLauf<(W.mass===3?33:16))return;
  letzterLauf=now;
  const t=zeit(),sr=$('#schau').getBoundingClientRect();
  const k=aktiv()?Math.floor(t/.2)%8:0;                      // Ruhe-Folge: 8 Bilder in 1,6 s, wie bisher geplant
  for(const f of figs){
    if((f.modus==='ruhe'||f.modus==='neu')&&f.folgeBild!==k){f.folgeBild=k;f.strip.style.backgroundPosition=(k/7*100)+'% 0'}
    const r=f.el.getBoundingClientRect();
    if(r.right<sr.left||r.left>sr.right||r.bottom<sr.top||r.top>sr.bottom)continue;
    zeichne(f,t)}
}

/* ---------- Oberfläche ---------- */
const komma=x=>String(x).replace('.',',');
function chips(sel,attr,wert){for(const b of $$(sel+' [data-'+attr+']'))b.setAttribute('aria-pressed',String(b.dataset[attr]===String(wert)))}
function modusKnoepfe(){
  const alle=[...new Set(figs.map(f=>f.modus))];
  for(const b of $$('#z-modus [data-modus]'))b.setAttribute('aria-pressed',String(alle.length===1&&alle[0]===b.dataset.modus));
}
function tabelle(){
  const tb=$('#tab tbody');tb.textContent='';
  for(const f of figs){
    const tr=document.createElement('tr');
    const th=document.createElement('th');th.scope='row';th.textContent=f.def.name;
    const td=document.createElement('td');
    const sel=document.createElement('select');sel.setAttribute('aria-label','Darstellung von '+f.def.name);
    for(const m of Atmen.MODI){
      if(m==='neu'&&!f.def.neu)continue;
      const o=document.createElement('option');o.value=m;o.textContent={stand:'Standbild',atmen:'Atmen im Code',ruhe:'bisherige Folge',neu:'Test-Folge (ruhiger)'}[m];sel.appendChild(o)}
    sel.value=f.modus;
    sel.addEventListener('change',()=>{setzeModus(f,sel.value);aenderung()});
    f.sel=sel;
    td.appendChild(sel);tr.append(th,td);tb.appendChild(tr)}
}
function setzeModus(f,m){
  if(m==='neu'&&!f.def.neu)m='ruhe';
  f.modus=m;f.key='';f.folgeBild=-1;
  f.el.classList.remove('m-stand','m-atmen','m-ruhe','m-neu');f.el.classList.add('m-'+m);
  ruheSetzen(f);
  if(f.sel)f.sel.value=m;
}

function messtext(){
  const zeilen=['Kopfhub zwischen Aus- und Einatmen bei Stärke '+komma(W.st)+' Prozent, Bühne 960 x 600 (Spielgröße, 6 Pixel je Einheit):'];
  for(const f of figs){
    const t=trenn(f),H=f.def.hoehe*BASIS_U;
    const px=Atmen.kopfHub(W.art,W.st/100,{H,hals:t.hals,hueft:t.hueft});
    const pxg=px*3;
    zeilen.push(f.def.name.padEnd(14)+' '+px.toFixed(2).replace('.',',')+' px (groß: '+pxg.toFixed(1).replace('.',',')+' px)')}
  return zeilen.join('\n');
}
function fuss(){
  const k=figs.find(f=>f.id==='maedchen');
  $('#fuss').textContent='Maßstab '+(W.mass===3?'groß (3fach)':'Spielgröße')+(k?': Kind '+Math.round(k.Hc)+' Pixel hoch':'')+(W.mass===3?'. Mit Wischen oder Pfeiltasten verschieben.':'.')+(aktiv()?'':' Bewegung reduzieren: alles steht.');
}
function lidHinweis(){
  const n=$('#lidnote');
  if(W.lid==='aus')n.textContent='Aus: kein Lidschlag.';
  else if(W.lid==='i')n.textContent='Weg i: Ausschnitt mit geschlossenem Auge aus der Ruhe-Folge. Geht nur bei Pip; bei den anderen Figuren gibt es in der Folge kein sauberes Bild mit geschlossenen Augen.';
  else n.textContent='Weg ii: Augen mit einem Hautfleck und einem Lidstrich abgedeckt (Lage je Figur als Daten). Geht bei den vier Hauptfiguren; bei den weiteren fehlen die Augendaten.';
}
const EMPFEHLUNG='Meine Empfehlung: Art b (Oberkörper), Stärke 1,2 Prozent, Atemzug 3,5 Sekunden, Verlauf „ein schneller als aus“, Figuren versetzt, Lidschlag Weg ii (Strich), Kopf kippt 0. Der Kopf hebt sich dann bei Spielgröße um etwa 0,7 Pixel (Mädchen), 0,9 (Tschaikowski), 0,3 (Pip); die Füße bleiben stehen. Art a braucht für dieselbe Brustbewegung das Dreifache an Kopfhub und wippt eher; verträgt höchstens 0,5 Prozent.';

function aktualisiereUI(){
  chips('#z-art','art',W.art);chips('#z-ve','ve',W.ve);chips('#z-lid','lid',W.lid);chips('#z-mass','mass',W.mass);
  $('#st').value=W.st;$('#st-o').textContent=komma(W.st)+' %';
  $('#da').value=W.da;$('#da-o').textContent=komma(W.da)+' s';
  $('#kopf').value=W.kopf;$('#kopf-o').textContent=komma(W.kopf)+'°';
  $('#vs').setAttribute('aria-pressed',String(!!W.vs));
  modusKnoepfe();lidHinweis();
  const f=figs.find(x=>x.id===$('#trfig').value)||figs[0];
  if(f){const t=trenn(f);$('#hals').value=Math.round(t.hals*100);$('#hueft').value=Math.round(t.hueft*100);
    $('#hals-o').textContent=Math.round(t.hals*100)+' %';$('#hueft-o').textContent=Math.round(t.hueft*100)+' %'}
  $('#messung').textContent=messtext();
  W.modus=W.modus;
  const w={...W,fm:Object.fromEntries(figs.map(f=>[f.id,f.modus]))};
  $('#werte').textContent=Atmen.werteText({...w,modus:alleModus()});
  $('#hinweis').hidden=!reduziert;
  $('#trotzdem').setAttribute('aria-pressed',String(!!W.trotzdem));
  $('#empfehlung').textContent=EMPFEHLUNG;
}
function alleModus(){const a=[...new Set(figs.map(f=>f.modus))];return a.length===1?a[0]:'atmen'}
function adresse(){
  const w={...W,modus:alleModus(),fm:Object.fromEntries(figs.map(f=>[f.id,f.modus])),tr:{}};
  // nur geänderte Trennhöhen
  for(const f of figs){const t=trenn(f),v=f.def.trenn||{hals:22,hueft:55};if(Math.round(t.hals*100)!==v.hals||Math.round(t.hueft*100)!==v.hueft)w.tr[f.id]={hals:Math.round(t.hals*100),hueft:Math.round(t.hueft*100)}}
  const s=Atmen.werteSchreiben(w);
  return location.pathname+(s?'?'+s:'');
}
function aenderung(){
  aktualisiereUI();
  try{history.replaceState(null,'',adresse())}catch(e){}
  for(const f of figs)f.key='';
  fuss();
}

function bind(){
  for(const b of $$('#z-art [data-art]'))b.addEventListener('click',()=>{W.art=b.dataset.art;aenderung()});
  for(const b of $$('#z-ve [data-ve]'))b.addEventListener('click',()=>{W.ve=b.dataset.ve;aenderung()});
  for(const b of $$('#z-lid [data-lid]'))b.addEventListener('click',()=>{W.lid=b.dataset.lid;aenderung()});
  for(const b of $$('#z-mass [data-mass]'))b.addEventListener('click',()=>{W.mass=Number(b.dataset.mass);layout();aenderung();zurFigur(figs[0])});
  for(const b of $$('#z-modus [data-modus]'))b.addEventListener('click',()=>{for(const f of figs)setzeModus(f,b.dataset.modus);W.modus=b.dataset.modus;aenderung()});
  $('#st').addEventListener('input',e=>{W.st=Number(e.target.value);aenderung()});
  $('#da').addEventListener('input',e=>{W.da=Number(e.target.value);aenderung()});
  $('#kopf').addEventListener('input',e=>{W.kopf=Number(e.target.value);aenderung()});
  $('#empf').addEventListener('click',()=>{Object.assign(W,{art:'rumpf',st:1.2,da:3.5,ve:'ein',vs:1,lid:'ii',kopf:0});aenderung()});
  $('#vs').addEventListener('click',()=>{W.vs=W.vs?0:1;aenderung()});
  $('#trotzdem').addEventListener('click',()=>{W.trotzdem=!W.trotzdem;aenderung()});
  $('#pause').addEventListener('click',()=>{pausiert=!pausiert;$('#pause').setAttribute('aria-pressed',String(pausiert));$('#pause').textContent=pausiert?'Weiter':'Anhalten'});
  $('#namen').addEventListener('click',()=>{const a=$('#namen').getAttribute('aria-pressed')!=='true';$('#namen').setAttribute('aria-pressed',String(a));$('#buehne').classList.toggle('mitnamen',a)});
  $('#linien').addEventListener('click',()=>{const a=$('#linien').getAttribute('aria-pressed')!=='true';$('#linien').setAttribute('aria-pressed',String(a));$('#buehne').classList.toggle('mitlinien',a)});
  const trAend=()=>{const f=figs.find(x=>x.id===$('#trfig').value);if(!f)return;
    const t=Atmen.trennung(Number($('#hals').value)/100,Number($('#hueft').value)/100);
    W.tr[f.id]={hals:Math.round(t.hals*100),hueft:Math.round(t.hueft*100)};
    f.l1.style.top=(t.hals*100)+'%';f.l2.style.top=(t.hueft*100)+'%';aenderung()};
  $('#hals').addEventListener('input',trAend);$('#hueft').addEventListener('input',trAend);
  $('#trfig').addEventListener('change',()=>{const f=figs.find(x=>x.id===$('#trfig').value);if(f)zurFigur(f);aktualisiereUI()});
  $('#szene').addEventListener('change',()=>{W.szene=$('#szene').value;$('#bg').src='../../img/szenen/'+W.szene+'.jpg';aenderung()});
  $('#extra').addEventListener('change',async()=>{W.extra=$('#extra').value;await figurenBauen();for(const f of figs)setzeModus(f,f.modus);trfigFuellen();aenderung()});
  const kopieren=async(text)=>{
    try{await navigator.clipboard.writeText(text)}catch(e){const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(_){}ta.remove()}
    $('#kopiert').textContent='Kopiert.';setTimeout(()=>{$('#kopiert').textContent=''},2500)};
  $('#kopieren').addEventListener('click',()=>kopieren($('#werte').textContent+'\n'+location.origin+adresse()));
  $('#linkkop').addEventListener('click',()=>kopieren(location.origin+adresse()));
  if(typeof ResizeObserver==='function'){let w=0;new ResizeObserver(()=>{if(w)return;w=requestAnimationFrame(()=>{w=0;layout();for(const f of figs)f.key=''})}).observe($('#schau'))}
  window.addEventListener('resize',()=>{layout();for(const f of figs)f.key=''});
}
/* In der großen Darstellung zur Figur schieben: waagrecht mittig, senkrecht am Boden (dort stehen die Füße) */
function zurFigur(f){
  const sc=$('#schau');
  if(W.mass!==3||!f){sc.scrollLeft=0;sc.scrollTop=0;return}
  sc.scrollLeft=Math.max(0,f.el.offsetLeft-sc.clientWidth/2);sc.scrollTop=sc.scrollHeight}
/* In der großen Darstellung zur Figur schieben: waagrecht mittig, senkrecht am Boden (dort stehen die Füße) */
function zurFigur(f){
  const sc=$('#schau');
  if(W.mass!==3||!f){sc.scrollLeft=0;sc.scrollTop=0;return}
  sc.scrollLeft=Math.max(0,f.el.offsetLeft-sc.clientWidth/2);sc.scrollTop=sc.scrollHeight}
function trfigFuellen(){
  const s=$('#trfig'),alt=s.value;s.textContent='';
  for(const f of figs){const o=document.createElement('option');o.value=f.id;o.textContent=f.def.name;s.appendChild(o)}
  if(figs.some(f=>f.id===alt))s.value=alt;
}

async function start(){
  for(const [id,name] of SZENEN){const o=document.createElement('option');o.value=id;o.textContent=name;$('#szene').appendChild(o)}
  $('#szene').value=W.szene;$('#bg').src='../../img/szenen/'+W.szene+'.jpg';
  for(const id of Object.keys(ATMEN_FIGUREN.weitere)){const o=document.createElement('option');o.value=id;o.textContent=ATMEN_FIGUREN.weitere[id][1];$('#extra').appendChild(o)}
  if(!ATMEN_FIGUREN.weitere[W.extra])W.extra='clara';
  $('#extra').value=W.extra;
  bind();
  await figurenBauen();
  for(const f of figs)setzeModus(f,f.modus);
  trfigFuellen();
  aktualisiereUI();
  zurFigur(figs[0]);
  requestAnimationFrame(schleife);
  window.AtmenSeite={
    einfrieren:t=>{eingefroren=t;for(const f of figs)f.key='';for(const f of figs)zeichne(f,t)},
    frei:()=>{eingefroren=null;t0=performance.now()},
    figuren:()=>figs.map(f=>({id:f.id,hc:f.Hc,wc:f.Wc,hub:f.letzterKopf,d:f.letzterD})),
    setze:(k,v)=>{W[k]=v;if(k==='mass')layout();aenderung()},
    setzeModus:(id,m)=>{const f=figs.find(x=>x.id===id);if(f){setzeModus(f,m);aenderung()}},
    /* Schwerpunkt (Pixel nach Bildschirm, nach oben positiv) der Deckkraft im Kopfteil (oberhalb des Halses) einer Figur, aus dem gezeichneten Canvas */
    kopfSchwerpunkt:id=>{
      const f=figs.find(x=>x.id===id);if(!f)return null;
      const tr=trenn(f),d=dpr(),o=f.aus.data;let sa=0,sy=0;
      const bis=Math.min(f.chh,Math.round(f.pt+tr.hals*f.Hp));
      for(let y=0;y<bis;y++)for(let x=0;x<f.cw;x++){const a=o[(y*f.cw+x)*4+3];sa+=a;sy+=a*(y+.5)}
      return{y:sy/sa/d,masse:sa,css:1/d}},
    /* Deckkraft je Zeile (Summe) des gezeichneten Canvas, dazu Lage der Zeile des Halses und Scheitels; für die Messung der Kopfbewegung */
    bild:id=>{const f=figs.find(x=>x.id===id);return f?f.cv.toDataURL('image/png'):null},
    profil:id=>{
      const f=figs.find(x=>x.id===id);if(!f)return null;const o=f.aus.data,tr=trenn(f),r=[];
      for(let y=0;y<f.chh;y++){let s=0;for(let x=0;x<f.cw;x++)s+=o[(y*f.cw+x)*4+3];r.push(s/255)}
      return{r,hals:f.pt+tr.hals*f.Hp,hueft:f.pt+tr.hueft*f.Hp,d:dpr()}},
    fussSchwerpunkt:id=>{
      const f=figs.find(x=>x.id===id);if(!f)return null;
      const tr=trenn(f),d=dpr(),o=f.aus.data;let sa=0,sy=0;
      const von=Math.round(f.pt+(tr.hueft+.1)*f.Hp);
      for(let y=von;y<f.chh;y++)for(let x=0;x<f.cw;x++){const a=o[(y*f.cw+x)*4+3];sa+=a;sy+=a*(y+.5)}
      return{y:sy/sa/d}},
    /* unterste Zeile mit deckenden Pixeln (Füße) in CSS-Pixeln von der Canvasoberkante */
    fussZeile:id=>{
      const f=figs.find(x=>x.id===id);if(!f)return null;const d=dpr(),o=f.aus.data;
      for(let y=f.chh-1;y>=0;y--){let s=0;for(let x=0;x<f.cw;x++)s+=o[(y*f.cw+x)*4+3];if(s>255*2)return(y+1)/d}return null}
  };
}
start();
})();
