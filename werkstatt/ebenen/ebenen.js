"use strict";
/* Schale der Seite „Bildebenen mit Tiefe“ (Werkstatt). Rechnen steht in rein.js, Daten in daten.js und stuecke-daten.js.
   Aufbau der Bühne (alles in Einheiten 160 x 100, als Anteil der Bühne positioniert):
   Hintergrundbild, darauf (nur für ausgeblendete Stücke) die Flecken „Loch“ oder „aufgefüllt“, darüber Stücke und Figuren in der Reihenfolge von Ebenen.ordnen,
   ganz oben die Linien. Keine Eingaben in HTML-Text: alles mit createElement und textContent. */
(()=>{
const E=Ebenen,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const NS='http://www.w3.org/2000/svg';
const el=(tag,cls,parent)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(parent)parent.appendChild(e);return e};
const pct=(v,gesamt)=>(v/gesamt*100).toFixed(4)+'%';

/* ---------- Figuren (Daten in daten.js: EBENEN_FIGUREN) ---------- */
const F=EBENEN_FIGUREN;
const BILDER=8;

/* ---------- Zustand ---------- */
const REGLER_ALLE={};for(const s of E.SZENEN_IDS)for(const r of EBENEN_DATEN[s].regler)REGLER_ALLE[r.id]=r;
let W=E.werteLesen(location.search,REGLER_ALLE);
let S=EBENEN_DATEN[W.szene],buehne=$('#buehne');
let kind,pip,haendler,stuecke=[],figEl={},linienEl={},zielEl=null;
const keys=new Set();
const fussWert=id=>W.f[id]!==undefined?W.f[id]:REGLER_ALLE[id].vor;
const wertAus=id=>W.aus.includes(id);

/* ---------- Aufbau einer Szene ---------- */
function aufbauen(){
  S=EBENEN_DATEN[W.szene];
  buehne.replaceChildren();stuecke=[];figEl={};linienEl={};
  const bg=el('img','bg',buehne);bg.src=S.bild;bg.alt='';bg.draggable=false;
  for(const st of S.stuecke){
    const r=E.rechteck(st.px),pos=`left:${pct(r.x,160)};top:${pct(r.y,100)};width:${pct(r.b,160)};height:${pct(r.h,100)}`;
    const patch=el('div','patch',buehne);patch.style.cssText=pos;patch.style.zIndex=1;
    const bild=el('img','stueck',buehne);bild.src=st.bild;bild.alt='';bild.draggable=false;bild.style.cssText=pos;
    stuecke.push({...st,r,patch,bild});
  }
  const mk=id=>{const f=el('div','fig',buehne);const sp=el('div','sp',f);el('div','schatten',f);figEl[id]={f,sp};return f};
  mk('kind');mk('pip');if(S.haendler)mk('haendler');
  zielEl=el('div','ziel',buehne);zielEl.hidden=true;
  /* Linien-Ebene */
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('class','linien');svg.setAttribute('viewBox','0 0 160 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');buehne.appendChild(svg);
  const linie=(cls,id)=>{const g=document.createElementNS(NS,'g'),l=document.createElementNS(NS,'line'),t=document.createElementNS(NS,'text');l.setAttribute('class',cls);g.append(l,t);svg.appendChild(g);linienEl[id]={g,l,t}};
  for(const r of S.regler)linie('fl','r:'+r.id);
  for(const id of ['kind','pip'].concat(S.haendler?['haendler']:[]))linie('fg','f:'+id);
  svg.style.display=W.linien?'block':'none';buehne.svg=svg;
  /* Figuren auf ihre Plätze */
  kind={x:S.start.x,y:S.start.y,ziel:null,tastatur:false,ansicht:'vorn',seite:'rechts',lauf:0,geht:false,dir:1};
  pip={x:S.pipStart.x,y:S.pipStart.y,ansicht:'vorn',lauf:0,geht:false};
  haendler=S.haendler?{x:S.haendler.platz.x,y:S.haendler.platz.y,weg:[],i:0,pause:0}:null;
  layout();zeichne();
}

/* ---------- Größe der Bühne ---------- */
function layout(){
  const schau=$('#schau'),hoch=matchMedia('(max-aspect-ratio:1/1)').matches;
  if(hoch)schau.style.height=Math.round(schau.parentElement.clientWidth*.625)+'px';else schau.style.height='';
  const cw=schau.clientWidth,ch=schau.clientHeight;if(!cw||!ch)return;
  const u=Math.min(cw/160,ch/100);buehne.style.width=Math.floor(160*u)+'px';buehne.style.height=Math.floor(100*u)+'px';
}

/* ---------- Zeichnen ---------- */
const hKind=()=>E.hoeheKind(kind.y,S.massstab);
function spriteSetzen(fig,def,pos,h){
  const sp=figEl[fig].sp,f=figEl[fig].f;let w;
  if(pos.geht){
    const l=def.lauf[pos.ansicht],n=BILDER;w=h*l.b/640;
    const nr=E.bildNr(pos.lauf,def.schritt,n);
    sp.style.backgroundImage=`url(${l.datei})`;sp.style.backgroundSize=`${n*100}% 100%`;sp.style.backgroundPosition=`${(nr/(n-1)*100).toFixed(3)}% 0`;sp.style.transform='';
  }else{
    const hinten=pos.ansicht==='hinten',st=def.stand[hinten?'hinten':'vorn'];w=h*st.b/def.hoehe;
    sp.style.backgroundImage=`url(${st.bild})`;sp.style.backgroundSize='100% 100%';sp.style.backgroundPosition='0 0';
    sp.style.transform=!hinten&&pos.seite==='links'?'scaleX(-1)':''}
  f.style.width=pct(w,160);f.style.height=pct(h,100);f.style.left=pct(pos.x,160);f.style.top=pct(pos.y,100);
}
function zeichne(){
  if(!kind)return;
  const m=S.massstab;
  const hP=E.hoehePip(pip.y,m);
  spriteSetzen('kind',F[W.kind],kind,hKind());
  spriteSetzen('pip',F.pip,pip,hP);
  let bhHinter=null;
  if(haendler){
    const h=E.hoeheErwachsen(haendler.y,m),f=figEl.haendler.f,sp=figEl.haendler.sp,H=S.haendler;
    sp.style.backgroundImage=`url(${H.bild})`;sp.style.backgroundSize='100% 100%';
    f.style.width=pct(h*H.b/H.h,160);f.style.height=pct(h,100);f.style.left=pct(haendler.x,160);f.style.top=pct(haendler.y,100);
    /* aus („wie heute“): hinter dem Tresen wird er bei y 71 abgeschnitten (figurBei … bis) */
    const tresen=S.stuecke[0],hinterTresen=haendler.y<fussWert(tresen.regler);
    if(!W.sort&&hinterTresen&&Number.isFinite(H.bis)&&H.bis<haendler.y){f.style.clipPath=`inset(0 0 ${Math.max(0,(haendler.y-H.bis)/h*100).toFixed(2)}% 0)`;f.querySelector('.schatten').style.display='none'}
    else{f.style.clipPath='';f.querySelector('.schatten').style.display=''}
  }
  /* Stücke: sichtbar oder ausgeblendet (dann der Fleck dahinter) */
  const dinge=[];
  for(const st of stuecke){
    const aus=wertAus(st.regler);
    st.bild.style.display=aus?'none':'block';
    st.patch.style.display=aus&&W.hinter!=='ganz'?'block':'none';
    if(aus&&W.hinter!=='ganz'){
      if(W.hinter==='loch'){st.patch.className='patch loch';st.patch.style.webkitMaskImage=st.patch.style.maskImage=`url(${st.bild.getAttribute('src')})`;st.patch.replaceChildren()}
      else{st.patch.className='patch';st.patch.style.webkitMaskImage=st.patch.style.maskImage='';if(!st.patch.firstChild){const i=el('img','',st.patch);i.src=st.fuell;i.alt=''}}}
    if(!aus)dinge.push({id:'s:'+st.id,art:'stueck',fuss:fussWert(st.regler),el:st.bild});
  }
  dinge.push({id:'kind',art:'figur',fuss:kind.y,el:figEl.kind.f},{id:'pip',art:'figur',fuss:pip.y+.01,el:figEl.pip.f});
  if(haendler)dinge.push({id:'haendler',art:'figur',fuss:haendler.y,el:figEl.haendler.f});
  const reihe=E.ordnen(dinge,W.sort);
  reihe.forEach((id,i)=>{dinge.find(d=>d.id===id).el.style.zIndex=10+i});
  /* Linien */
  buehne.svg.style.display=W.linien?'block':'none';
  if(W.linien){
    for(const r of S.regler){
      const L=linienEl['r:'+r.id],mine=stuecke.filter(s=>s.regler===r.id),v=fussWert(r.id);
      const x0=Math.min(...mine.map(s=>s.r.x))-2,x1=Math.max(...mine.map(s=>s.r.x+s.r.b))+2;
      L.l.setAttribute('x1',x0);L.l.setAttribute('x2',x1);L.l.setAttribute('y1',v);L.l.setAttribute('y2',v);
      L.t.setAttribute('x',Math.max(1,x0));L.t.setAttribute('y',v-.8);L.t.textContent=r.name+' '+E.komma(v);L.g.style.opacity=wertAus(r.id)?.35:1}
    const fig=(id,name,p,w)=>{const L=linienEl['f:'+id];if(!L)return;L.l.setAttribute('x1',p.x-w/2);L.l.setAttribute('x2',p.x+w/2);L.l.setAttribute('y1',p.y);L.l.setAttribute('y2',p.y);
      L.t.setAttribute('x',p.x+w/2+.6);L.t.setAttribute('y',p.y+1);L.t.textContent=name+' '+E.komma(p.y)};
    fig('kind','Kind',kind,hKind()*F[W.kind].stand.vorn.b/F[W.kind].hoehe);fig('pip','Pip',pip,hP*F.pip.stand.vorn.b/F.pip.hoehe);
    if(haendler)fig('haendler','Buchhändler',haendler,E.hoeheErwachsen(haendler.y,S.massstab)*S.haendler.b/S.haendler.h);
  }
  if(kind.ziel&&!kind.tastatur){zielEl.hidden=false;zielEl.style.left=pct(kind.ziel.x,160);zielEl.style.top=pct(kind.ziel.y,100)}else zielEl.hidden=true;
  /* Fußzeile: wer steht wo vor oder hinter welchem Stück */
  const sichtbar=stuecke.filter(s=>!wertAus(s.regler)).map(s=>({id:s.regler,name:S.regler.find(r=>r.id===s.regler).name,fuss:fussWert(s.regler)}));
  const einzig=[...new Map(sichtbar.map(s=>[s.id,s])).values()];
  const wo=(p)=>{const v=einzig.filter(s=>p.y>s.fuss).map(s=>s.name),h=einzig.filter(s=>p.y<s.fuss).map(s=>s.name);
    return(W.sort?'vor: '+(v.join(', ')||'nichts')+' · hinter: '+(h.join(', ')||'nichts'):'immer vorn (Tiefe aus)')};
  $('#fuss').textContent='Kind y '+E.komma(kind.y)+', Höhe '+E.komma(hKind())+' · '+wo(kind)+(haendler?' || Buchhändler y '+E.komma(haendler.y)+' · '+wo(haendler):'');
}

/* ---------- Bewegung ---------- */
const grenzen=()=>S.boden;
function lauf(f,ziel,dt,h,schritt){
  const r=E.gehen(f,ziel,dt,h,grenzen());
  if(Math.abs(r.dx)>1e-9||Math.abs(r.dy)>1e-9){f.ansicht=E.ansicht(r.dx,r.dy,f.ansicht);f.lauf+=r.boden;f.geht=!r.da;
    if(f.ansicht==='links'||f.ansicht==='rechts')f.seite=f.ansicht}
  f.x=r.x;f.y=r.y;
  if(r.da){f.geht=false}
  return r}
let letzt=0;
function schritt(t){
  requestAnimationFrame(schritt);
  const dt=Math.min(.1,Math.max(0,(t-letzt)/1000));letzt=t;
  if(!kind||!dt)return;
  const m=S.massstab;
  /* Kind: Tastatur gibt ein Ziel in Gehrichtung, sonst das angetippte Ziel */
  let dx=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0),dy=(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0);
  if(dx||dy){const n=Math.hypot(dx,dy);kind.ziel={x:kind.x+dx/n*30,y:kind.y+dy/n*30};kind.tastatur=true}
  else if(kind.tastatur){kind.ziel=null;kind.tastatur=false;kind.geht=false}
  if(kind.ziel){
    const r=lauf(kind,kind.ziel,dt,hKind(),F[W.kind].schritt);
    if(dx)kind.dir=dx>0?1:-1;else if(r.dx)kind.dir=r.dx>0?1:-1;
    if(r.da&&!kind.tastatur)kind.ziel=null;
    if(r.da&&kind.tastatur){kind.geht=false}
  }
  /* Pip folgt */
  const z=E.pipZiel({x:kind.x,y:kind.y+.5},kind.dir,hKind());
  const dp=Math.hypot(z.x-pip.x,z.y-pip.y);
  if(dp>(kind.geht?1.2:.8)){lauf(pip,{x:z.x,y:z.y},dt*1.3,E.hoeheKind(pip.y,m),F.pip.schritt);pip.geht=true}else pip.geht=false;
  /* Buchhändler */
  if(haendler&&haendler.i<haendler.weg.length){
    const p=haendler.weg[haendler.i];
    if(p.pause){haendler.pause+=dt*1000;if(haendler.pause>=p.pause){haendler.i++;haendler.pause=0}}
    else{const r=E.gehen(haendler,p,dt,E.hoeheErwachsen(haendler.y,m),grenzen());haendler.x=r.x;haendler.y=r.y;if(r.da){haendler.i++}}
  }
  zeichne();
}

/* ---------- Eingaben ---------- */
function buehnenPunkt(e){const r=buehne.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*160,y:(e.clientY-r.top)/r.height*100}}
buehne.addEventListener('pointerdown',e=>{
  const p=buehnenPunkt(e);kind.ziel={x:p.x,y:p.y};kind.tastatur=false;buehne.focus({preventScroll:true})});
const gehoertDemFeld=t=>t&&(t.tagName==='INPUT'||t.tagName==='SELECT'||t.tagName==='TEXTAREA');
const TASTEN=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'];
document.addEventListener('keydown',e=>{
  if(gehoertDemFeld(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key.length===1?e.key.toLowerCase():e.key;
  if(TASTEN.includes(k)){keys.add(k);e.preventDefault()}
  else if(S.haendler&&(k==='1'||k==='2'||k==='3')){haendlerWeg(['regal','fenster','platz'][+k-1])}});
document.addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys.delete(k)});
addEventListener('blur',()=>keys.clear());

/* Der Buchhändler geht vom Platz hinter dem Tresen: nach hinten zum Regal und zurück, hervor zum Fenster, zurück an den Platz. Steht er vorn, nimmt er den Spalt rechts vom Tresen. */
function haendlerWeg(name){
  if(!haendler)return;const H=S.haendler,vorn=haendler.y>=86.5;
  let weg;
  if(name==='regal')weg=(vorn?H.vorn:[]).concat(H.regal);
  else if(name==='fenster')weg=vorn?[H.fenster[H.fenster.length-1]]:H.fenster;
  else weg=vorn?H.vorn:[H.platz];
  haendler.weg=weg.map(p=>({...p}));haendler.i=0;haendler.pause=0;
  $$('#hgruppe .chip').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.weg===name)));
}

/* ---------- Bedienfelder ---------- */
function adresse(){return location.pathname+E.werteSchreiben(W)}
function werteAnzeigen(){
  const liste=S.regler.map(r=>({id:r.id,name:r.name,vor:r.vor}));
  $('#werte').textContent=E.werteText(W,S.name,liste);
  try{history.replaceState(null,'',adresse())}catch(e){}
}
function reglerBauen(){
  const box=$('#regler');box.replaceChildren();
  for(const r of S.regler){
    const l=el('label','',box);l.textContent=r.name;l.htmlFor='rg-'+r.id;
    const i=el('input','',box);i.type='range';i.id='rg-'+r.id;i.min=r.min;i.max=r.max;i.step=.5;i.value=fussWert(r.id);
    const o=el('output','',box);o.id='o-'+r.id;o.textContent=E.komma(fussWert(r.id));
    i.addEventListener('input',()=>{W.f[r.id]=Number(i.value);o.textContent=E.komma(W.f[r.id]);werteAnzeigen();zeichne()});
  }
  const aus=$('#ausblenden');aus.replaceChildren();
  for(const r of S.regler){
    const b=el('button','chip',aus);b.type='button';b.textContent=r.name+' ausblenden';b.dataset.aus=r.id;b.setAttribute('aria-pressed',String(wertAus(r.id)));
    b.addEventListener('click',()=>{const a=wertAus(r.id);W.aus=a?W.aus.filter(x=>x!==r.id):W.aus.concat(r.id);b.setAttribute('aria-pressed',String(!a));werteAnzeigen();zeichne()});
  }
  const bf=$('#befund');bf.replaceChildren();for(const t of S.befund){const li=el('li','',bf);li.textContent=t}
}
function knoepfeStand(){
  $$('[data-szene]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.szene===W.szene)));
  $$('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===W.kind)));
  $$('[data-sort]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.sort==='an')===W.sort)));
  $$('[data-hinter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hinter===W.hinter)));
  $('#linien').setAttribute('aria-pressed',String(W.linien));$('#linien2').setAttribute('aria-pressed',String(W.linien));
  $('#hgruppe').hidden=!EBENEN_DATEN[W.szene].haendler;
}
$$('[data-szene]').forEach(b=>b.addEventListener('click',()=>{W.szene=b.dataset.szene;W.aus=[];W.f={};reglerNeu();}));
$$('[data-kind]').forEach(b=>b.addEventListener('click',()=>{W.kind=b.dataset.kind;knoepfeStand();werteAnzeigen();zeichne()}));
$$('[data-sort]').forEach(b=>b.addEventListener('click',()=>{W.sort=b.dataset.sort==='an';knoepfeStand();werteAnzeigen();zeichne()}));
$$('[data-hinter]').forEach(b=>b.addEventListener('click',()=>{W.hinter=b.dataset.hinter;knoepfeStand();werteAnzeigen();zeichne()}));
const linienUm=()=>{W.linien=!W.linien;knoepfeStand();werteAnzeigen();zeichne()};
$('#linien').addEventListener('click',linienUm);$('#linien2').addEventListener('click',linienUm);
$$('[data-weg]').forEach(b=>b.addEventListener('click',()=>haendlerWeg(b.dataset.weg)));
const kopieren=async text=>{
  try{await navigator.clipboard.writeText(text)}catch(e){const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(_){}ta.remove()}
  $('#kopiert').textContent='Kopiert.';setTimeout(()=>{$('#kopiert').textContent=''},2000)};
$('#kopieren').addEventListener('click',()=>kopieren($('#werte').textContent+'\n'+location.origin+adresse()));
$('#linkkop').addEventListener('click',()=>kopieren(location.origin+adresse()));
function reglerNeu(){aufbauen();reglerBauen();knoepfeStand();werteAnzeigen()}
addEventListener('resize',()=>{layout();zeichne()});
if(typeof ResizeObserver==='function')new ResizeObserver(()=>layout()).observe($('#schau'));

/* ---------- Hilfen für die Prüfung im Browser (Playwright): Figuren sofort setzen ---------- */
window.EBENEN_PROBE={
  setze(o){
    if(o.kind){kind.x=o.kind[0];kind.y=o.kind[1];kind.ziel=null;kind.geht=false;if(o.ansicht)kind.ansicht=o.ansicht}
    if(o.pip){pip.x=o.pip[0];pip.y=o.pip[1];pip.geht=false}
    if(o.haendler&&haendler){haendler.x=o.haendler[0];haendler.y=o.haendler[1];haendler.weg=[];haendler.i=0}
    zeichne()},
  zustand:()=>({kind:{x:kind.x,y:kind.y,geht:kind.geht,ansicht:kind.ansicht,lauf:kind.lauf},pip:{x:pip.x,y:pip.y},haendler:haendler&&{x:haendler.x,y:haendler.y,i:haendler.i,n:haendler.weg.length},
    z:Object.fromEntries([...buehne.querySelectorAll('.stueck,.fig')].map(e=>[e.className.includes('stueck')?e.getAttribute('src').replace(/.*\//,''):e.className,Number(e.style.zIndex)]))}),
  gehe:(x,y)=>{kind.ziel={x,y};kind.tastatur=false}
};

reglerNeu();
requestAnimationFrame(schritt);
})();
