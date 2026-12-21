"use strict";
/* Ende eines Akts, Spielende: Tafel „Ende“, Abspann, Schlussbild. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   aktEnde, abspannZeilen und Rechnung des Abspanns, Tafel (tafelSvg, tafelBildLage, tafelBildLaden, tafelSchwuenge), endszene, pruefeEnde.
   Enthält auf oberster Ebene: aktEnde, abspannZeilen, abspannLaenge, abspannTempo, abspannDauer, abspannOrnament, abspannHtml, TAFEL_ECKE, TAFEL_BILD, tafelBildLage, tafelSvg, tafelBildP, tafelBildLaden, tafelSchwuenge, endszene, pruefeEnde.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* Ziel des Prototyps: das erste Notenblatt. Ist die Antwort zu Ende (busy aus), bekommt ein Ort den Fokus. */
/* Abschluss eines Akts (A22, K24): eine kleine Szene in einem Fenster, nach den Zeilen des Orts (dem Ausblick). Was gezeigt wird, kommt aus den Daten:
   die geretteten Notenblätter (WELT.notenblaetter, benannt, mit Notenbild und Namen), was das Kind gelernt hat (WELT.notizbuch), gefundene Nussknacker und
   Instrumente. Danach bleibt das Spiel offen. Die Gesamtzahl der Blätter (acht) steht noch nicht in den Daten (Wunsch an kern). */
function aktEnde(n,weiter,opt){
  /* Der letzte Akt endet mit dem Spielende: Tafel „Ende“, Abspann, dann das ruhige Schlussbild (dieses Fenster mit opt.schluss) */
  if(!opt&&typeof AKTE!=='undefined'&&Array.isArray(AKTE)&&AKTE.length&&n===Math.max(...AKTE.map(a=>a.akt))){
    const lauf=start=>endszene(()=>aktEnde(n,weiter,{schluss:true,nochmal:()=>lauf('abspann')}),start);
    return lauf('tafel')}
  const schluss=!!(opt&&opt.schluss),z=W.z,nb=WELT.notizbuch(z,KATALOG,RAEUME),bl=WELT.notenblaetter(z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE).filter(b=>b.benannt);
  const A=typeof AKTE!=='undefined'&&Array.isArray(AKTE)?AKTE.find(a=>a.akt===n):null,gesamt=typeof BLAETTER_GESAMT==='number'?BLAETTER_GESAMT:null;
  const ZAHL=['null','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn'],zahl=k=>k===1?'ein':ZAHL[k]||String(k);
  let nochmal=false;
  const f=fenster('aktende'+(schluss?' schluss':''),'Ende von Akt '+n,()=>{if(nochmal)return opt.nochmal();W.busy=false;if(weiter)weiter()});
  const nk=nb.nussknacker,ins=(nb.instrumente||[]);
  setHTML(f.ov,`<div class="mbox"><div class="q" id="aktende-titel">${schluss?'🎭 Das Abenteuer ist geschafft':`🎭 Ende von Akt ${n}${A&&A.titel?`: ${esc(A.titel)}`:''}`}</div>
<div class="aeblock"><h3>📜 ${gesamt?`${zahl(bl.length)[0].toUpperCase()+zahl(bl.length).slice(1)} von ${zahl(gesamt)} Notenblättern gerettet`:`${bl.length} ${bl.length===1?'Notenblatt':'Notenblätter'} gerettet`}</h3><div class="aeblaetter">${bl.map(b=>`<div class="aeblatt"><b>${esc(KATALOG.melodien[b.melodie]?KATALOG.melodien[b.melodie].name:'Notenblatt')}</b>${b.noten?notenbildVon(b.noten):''}</div>`).join('')}</div></div>
<div class="aeblock"><h3>📖 Das hast du gelernt</h3><ul class="gel">${nb.gelernt.slice(0,4).map(x=>`<li>${esc(x.text)}</li>`).join('')}</ul>${nb.gelernt.length>4?`<p class="note">… und noch ${nb.gelernt.length-4} mehr im Notizbuch.</p>`:''}</div>
${schluss&&typeof uebernommenText==='function'&&uebernommenText()?`<p class="note spueb">${esc(uebernommenText())}</p>`:''}
<div class="aeblock aeklein">${nk&&nk.gesamt?`<span>🥜 Nussknacker ${nk.gefunden} von ${nk.gesamt}</span>`:''}${ins.length?`<span>🎻 Instrumente: ${ins.map(i=>esc(i.name)).join(', ')}</span>`:''}</div>
${A&&Array.isArray(A.ausblick)&&A.ausblick.length?`<div class="aeblock aeausblick">${A.ausblick.map(l=>{const[w,t]=split(l);return bubble(w,t)}).join('')}</div>`:''}
<div class="row2"><button class="btn gold" id="aeweiter">Weiter spielen</button>${schluss?'<button class="btn alt" id="aeabspann">🎬 Abspann noch einmal</button>':''}</div></div>`);
  /* der Ausblick wird nacheinander vorgelesen, solange das Fenster offen ist */
  const vor=(L,i)=>{if(i>=L.length||!f.offen())return;const[w,t]=split(L[i]);speak(t,()=>vor(L,i+1),w)};
  if(A&&Array.isArray(A.ausblick))later(()=>vor(A.ausblick,0),300);
  f.ov.querySelector('#aeweiter').onclick=()=>f.zu();
  if(schluss)f.ov.querySelector('#aeabspann').onclick=()=>{nochmal=true;f.zu()};
  f.ov.querySelector('#aeweiter').focus()}
/* ---------- Spielende: Tafel „Ende“, Abspann, Schlussbild ----------
   Am Schluss des letzten Akts (aktEnde) blendet das Bild in eine Tafel wie ein Zwischentitel im Stummfilm (alles als SVG und CSS gezeichnet, keine Datei, keine Schrift
   von außen). Nach einigen Sekunden oder einem Tipp laufen die Endtitel; der Inhalt steht in abspann.js (ABSPANN). Danach das Schlussbild: das Fenster des Aktendes
   mit „Weiter spielen“ und „Abspann noch einmal“. Bei „Bewegung reduzieren“ steht die Tafel still, und der Abspann ist eine Seite zum Blättern. */
/* rein: die Zeilen der Endtitel aus ABSPANN. Ein Abschnitt ohne Überschrift oder ohne Zeilen fällt weg (so bleiben leere Felder unsichtbar). */
function abspannZeilen(A){
  const t=x=>typeof x==='string'?x.trim():'',out=[];
  if(!A)return out;
  out.push({art:'titel',text:t(A.titel)});
  if(t(A.untertitel))out.push({art:'untertitel',text:t(A.untertitel)});
  for(const a of Array.isArray(A.abschnitte)?A.abschnitte:[]){
    const z=(Array.isArray(a&&a.zeilen)?a.zeilen:[]).map(t).filter(Boolean);
    if(!z.length||!t(a.ueberschrift))continue;
    out.push({art:'ornament'},{art:'ueberschrift',text:t(a.ueberschrift)},...z.map(text=>({art:'zeile',text})))}
  out.push({art:'ornament'});
  if(t(A.schluss))out.push({art:'schluss',text:t(A.schluss)});
  if(A.jahr)out.push({art:'jahr',text:String(A.jahr)});
  return out}
/* rein: Länge des Weges in Pixel (das Band beginnt unter dem Bild und endet, wenn sein Ende die Bildmitte erreicht) und Dauer in Sekunden; Tempo in Pixel je Sekunde */
const abspannLaenge=(hoehe,sicht)=>Math.max(0,hoehe+sicht/2);
const abspannTempo=sicht=>Math.max(30,Math.round(sicht*.045));
const abspannDauer=(hoehe,sicht,tempo=abspannTempo(sicht))=>abspannLaenge(hoehe,sicht)/tempo;
const abspannOrnament='<svg class="abornament" viewBox="0 0 120 24" aria-hidden="true" focusable="false"><path d="M6 12H44M76 12H114" /><path d="M60 3L67 12L60 21L53 12Z" /><path d="M44 12C48 4 52 4 53 12M76 12C72 20 68 20 67 12" /></svg>';
const abspannHtml=zeilen=>zeilen.map(z=>{
  const e=esc(z.text||'');
  switch(z.art){
    case'titel':return`<h2 class="abtitel">${e}</h2>`;
    case'untertitel':return`<p class="abuntertitel">${e}</p>`;
    case'ueberschrift':return`<h3 class="abueber">${e}</h3>`;
    case'ornament':return abspannOrnament;
    case'schluss':return`<p class="abschluss">${e}</p>`;
    case'jahr':return`<p class="abjahr">${e}</p>`;
    default:return`<p class="abzeile">${e}</p>`}}).join('');

/* die Zierecke (Ursprung = Ecke des Rahmens, nach rechts und unten): Bogen, Ranken mit Einrollung, Blätter und Perlen; gespiegelt für die vier Ecken */
const TAFEL_ECKE='<path class="et-d" d="M20 150C20 74 74 20 150 20"/><path class="et-d" d="M34 120C34 76 76 34 120 34"/>'
 +'<path class="et-d" d="M150 20C188 20 196 52 232 48C262 44 270 14 300 20C318 24 318 46 302 48C292 50 288 38 296 36"/>'
 +'<path class="et-d" d="M20 150C20 188 52 196 48 232C44 262 14 270 20 300C24 318 46 318 48 302C50 292 38 288 36 296"/>'
 +'<path class="et-d" d="M62 62C62 40 86 36 94 52C102 68 84 82 70 76C60 71 62 58 72 58"/>'
 +'<path class="et-f" d="M196 50C204 30 226 26 240 34C228 52 210 58 196 50Z"/><path class="et-f" d="M50 196C30 204 26 226 34 240C52 228 58 210 50 196Z"/>'
 +'<path class="et-f" d="M120 76C124 60 142 54 152 60C146 74 132 82 120 76Z"/><path class="et-f" d="M76 120C60 124 54 142 60 152C74 146 82 132 76 120Z"/>'
 +'<circle class="et-f" cx="262" cy="30" r="4"/><circle class="et-f" cx="30" cy="262" r="4"/><circle class="et-f" cx="110" cy="110" r="5"/>';
/* rein: die Tafel als SVG für ein Bild der Größe b×h (Pixel). Der Rahmen folgt dem Format (Querformat, Hochformat, Telefon). */
/* bild: das Bild des Schriftzugs (Pfad) oder leer; ohne Bild steht das Wort als Text (Rückfall) */
const TAFEL_BILD='img/ui/ende-schriftzug.webp',TAFEL_BILD_MASS=[862,507];
/* rein: Lage des Schriftzugs für ein Bild b×h: Querformat etwa die halbe Breite, Hochformat drei Viertel, Platz zwischen den Rahmenlinien und dem Knopf „Weiter“ */
function tafelBildLage(b,h){
  const m=Math.min(b,h),c=Math.max(.42,Math.min(1.25,m/860)),r3=Math.round(56*c),v=TAFEL_BILD_MASS[0]/TAFEL_BILD_MASS[1];
  const oben=r3+Math.round(26*c),unten=h-(h<430?122:132),platz=Math.max(40,unten-oben),hoch=h>b;
  let w=b*(hoch?.78:.5),ht=w/v;
  const maxH=platz*(hoch?.5:.86);if(ht>maxH){ht=maxH;w=ht*v}
  const mx=(oben+unten)/2,y=Math.round(mx-ht/2);
  return{x:Math.round((b-w)/2),y,w:Math.round(w),h:Math.round(ht),oben,unten,hoch}}
function tafelSvg(b,h,bild){
  const m=Math.min(b,h),c=Math.max(.42,Math.min(1.25,m/860)),r=Math.round(26*c),r2=Math.round(44*c),r3=Math.round(56*c),cx=b/2,cy=h/2;
  const ecke=(x,y,sx,sy)=>`<g transform="translate(${x} ${y}) scale(${sx*c} ${sy*c})" class="et-ecke">${TAFEL_ECKE}</g>`;
  const fs=Math.round(Math.min(h*.36,b*.25)),zl=Math.min(b*.34,fs*1.6);
  const raute=(x,y,k)=>`<path class="et-f" d="M${x} ${y-9*k}L${x+6*k} ${y}L${x} ${y+9*k}L${x-6*k} ${y}Z"/>`;
  const L=bild?tafelBildLage(b,h):null;
  const zier=(y)=>{const w=Math.min(b*.3,150*c+60);return`<g class="et-mitte"><path class="et-d" d="M${cx-w} ${y}H${cx-14*c}M${cx+14*c} ${y}H${cx+w}"/>${raute(cx,y,c*1.3)}</g>`};
  const wort=L?`<image class="et-bild" href="${bild}" x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" preserveAspectRatio="xMidYMid meet"/>${L.hoch?zier(Math.max(L.oben-4,L.y-Math.round(L.h*.32)))+zier(Math.min(L.unten+4,L.y+L.h+Math.round(L.h*.32))):''}`
  :`<g class="et-schrift" transform="translate(${cx} ${cy+fs*.12})">
<text class="et-wort et-schatten" x="${fs*.05}" y="${fs*.05}" text-anchor="middle" font-size="${fs}">Ende</text>
<text class="et-wort et-haupt" x="0" y="0" text-anchor="middle" font-size="${fs}">Ende</text>
<text class="et-wort et-linie" x="0" y="0" text-anchor="middle" font-size="${fs}">Ende</text>
<g class="et-schwung" transform="translate(0 ${fs*.2})"><path class="et-d et-dick" d="M${-zl} 0C${-zl*.6} ${fs*.12} ${-zl*.3} ${-fs*.08} 0 ${fs*.02}C${zl*.3} ${fs*.12} ${zl*.6} ${-fs*.06} ${zl} ${fs*.02}"/><path class="et-d" d="M${-zl*.78} ${fs*.07}C${-zl*.4} ${fs*.17} ${zl*.4} ${fs*.17} ${zl*.78} ${fs*.07}"/>${raute(0,fs*.1,c*1.3)}</g>
</g>`;
  return`<svg class="etsvg" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}" aria-hidden="true" focusable="false">
<rect class="et-d et-dick" x="${r}" y="${r}" width="${b-2*r}" height="${h-2*r}"/>
<rect class="et-d" x="${r2}" y="${r2}" width="${b-2*r2}" height="${h-2*r2}"/>
<rect class="et-d et-punkt" x="${r3}" y="${r3}" width="${b-2*r3}" height="${h-2*r3}"/>
${ecke(r,r,1,1)}${ecke(b-r,r,-1,1)}${ecke(r,h-r,1,-1)}${ecke(b-r,h-r,-1,-1)}
${[[cx,r2],[cx,h-r2]].map(([x,y])=>`<g class="et-mitte">${raute(x,y,c*1.6)}<path class="et-d" d="M${x-70*c} ${y}H${x-14*c}M${x+14*c} ${y}H${x+70*c}"/></g>`).join('')}
${[[r2,cy],[b-r2,cy]].map(([x,y])=>`<g class="et-mitte">${raute(x,y,c*1.6)}<path class="et-d" d="M${x} ${y-70*c}V${y-14*c}M${x} ${y+14*c}V${y+70*c}"/></g>`).join('')}
${wort}</svg>`}
/* Das Bild des Schriftzugs vorab laden (beim Betreten der Loge und beim Start der Szene); gibt wahr zurück, wenn es lädt, sonst falsch (dann gilt der Text) */
let tafelBildP=null;
function tafelBildLaden(){
  if(tafelBildP)return tafelBildP;
  tafelBildP=new Promise(ok=>{
    if(typeof Image==='undefined'){ok(false);return}
    const i=new Image();i.onload=()=>ok(true);i.onerror=()=>{tafelBildP=null;ok(false)};i.src=TAFEL_BILD;
    setTimeout(()=>ok(false),4000)});
  return tafelBildP}
/* Feinschliff nach dem Einsetzen: Die Schwünge am E und am e gehören an die gemessenen Ränder des Worts (die Schrift der Geräte misst verschieden) */
function tafelSchwuenge(box){
  const t=box.querySelector('.et-haupt'),g=box.querySelector('.et-schrift');if(!t||!g)return;
  let bb;try{bb=t.getBBox()}catch(e){return}
  if(!bb||!bb.width)return;
  const fs=parseFloat(t.getAttribute('font-size'))||bb.height,k=fs/100,NS='http://www.w3.org/2000/svg';
  const sw=(x,dir)=>{const p=document.createElementNS(NS,'path');p.setAttribute('class','et-d et-schwung2');
    p.setAttribute('d',`M${x} ${-fs*.16}C${x+dir*14*k} ${-fs*.32} ${x+dir*34*k} ${-fs*.2} ${x+dir*30*k} ${-fs*.08}C${x+dir*27*k} ${fs*.02} ${x+dir*12*k} ${-fs*.02} ${x+dir*14*k} ${-fs*.1}`);
    g.appendChild(p)};
  g.querySelectorAll('.et-schwung2').forEach(x=>x.remove());
  sw(bb.x-fs*.07,-1);sw(bb.x+bb.width+fs*.07,1)}

/* Die Szene: Tafel, dann Abspann; fertig() läuft nach dem Schließen (ruft das Schlussbild). start: 'tafel' oder 'abspann'. */
function endszene(fertig,start){
  const g=gen,ruhe=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  let bildDa=false,stufe='',aus=false,bereit=false,lauf=0,wechsel=0,rafId=0,taste=null,musik=false,pos=0,pausiert=false,halt=0,sicht=0,hoehe=0,tempo=0;
  const fx=fenster('spielende','Ende. Das Abenteuer ist geschafft.',null,{esc:()=>naechste(),randZu:false});
  const ov=fx.ov,$o=s=>ov.querySelector(s);
  const aufraeumen=()=>{
    if(aus)return;aus=true;cancelAnimationFrame(rafId);clearTimeout(wechsel);removeEventListener('resize',beiGroesse);
    if(taste)document.removeEventListener('keydown',taste,true);
    if(musik){mu.loop=false;stopClip();stoppZurueck()}};
  const schliesse=()=>{aufraeumen();fx.zu();if(g===gen)fertig()};
  const beiGroesse=()=>{
    if(stufe==='tafel'){const box=$o('.etbild');if(box){setHTML(box,tafelSvg(innerWidth,innerHeight,bildDa?TAFEL_BILD:''));tafelSchwuenge(box)}}
    else if(stufe==='abspann')messen()};
  addEventListener('resize',beiGroesse);
  const naechste=()=>{if(!bereit)return;if(stufe==='tafel')zumAbspann();else if(stufe==='abspann')schliesse()};
  const sperre=ms=>{bereit=false;setTimeout(()=>{bereit=true},ms)};
  /* ---- Tafel ---- */
  const zurTafel=()=>{
    stufe='tafel';sperre(ruhe?200:1000);
    setHTML(ov,`<div class="et${ruhe?' ruhig':''}"><h1 id="spielende-titel" class="nurlesen">Ende. Das Abenteuer ist geschafft.</h1>
<div class="etkorn" aria-hidden="true"></div><div class="etbild" aria-hidden="true"></div><div class="etkratz k1" aria-hidden="true"></div><div class="etkratz k2" aria-hidden="true"></div>
<button class="etweiter" id="etweiter" type="button"${ruhe?'':' hidden'}>Weiter</button></div>`);
    const box=$o('.etbild');setHTML(box,tafelSvg(innerWidth,innerHeight,bildDa?TAFEL_BILD:''));tafelSchwuenge(box);
    ov.onclick=e=>{if(stufe==='tafel')naechste()};
    if(!ruhe){later(()=>{const b=$o('#etweiter');if(b&&stufe==='tafel')b.hidden=false},2200);wechsel=setTimeout(()=>{if(g===gen&&stufe==='tafel')zumAbspann()},5400)}
    ov.focus()};
  /* ---- Abspann ---- */
  const messen=()=>{
    const fe=$o('.abfenster'),band=$o('.abband');if(!fe||!band)return;
    sicht=fe.clientHeight;hoehe=band.offsetHeight;tempo=abspannTempo(sicht)};
  const setze=p=>{
    const max=abspannLaenge(hoehe,sicht);pos=Math.max(0,Math.min(max,p));
    const band=$o('.abband');if(band&&!ruhe)band.style.transform=`translate3d(0,${Math.round((sicht-pos)*10)/10}px,0)`;
    return pos>=max};
  const zumAbspann=()=>{
    clearTimeout(wechsel);stufe='abspann';sperre(ruhe?200:500);
    const zeilen=abspannZeilen(typeof ABSPANN!=='undefined'?ABSPANN:null);
    setHTML(ov,`<div class="ab${ruhe?' ruhig':''}"><h1 id="spielende-titel" class="nurlesen">Abspann</h1>
<div class="abfenster" id="abfenster" ${ruhe?'tabindex="0" role="region" aria-label="Abspann, mit den Pfeiltasten blättern"':''}><div class="abband" id="abband">${abspannHtml(zeilen)}</div></div>
<div class="ableiste">${ruhe?'':'<button class="btn sm alt" id="abpause" type="button" aria-pressed="false"><span aria-hidden="true">⏸</span> Anhalten</button>'}<span class="abmusik"></span><button class="btn sm gold" id="abskip" type="button">Überspringen</button></div></div>`);
    ov.onclick=null;
    const pk=$o('#abpause'),pause=an=>{pausiert=an;if(pk){setHTML(pk,an?'<span aria-hidden="true">▶</span> Weiter laufen':'<span aria-hidden="true">⏸</span> Anhalten');pk.setAttribute('aria-pressed',String(an))}};
    if(pk)pk.onclick=()=>pause(!pausiert);
    $o('#abskip').onclick=()=>{bereit=true;naechste()};
    messen();setze(0);
    if(!ruhe){
      const fe=$o('.abfenster');let y0=0,p0=0,bewegt=false,zeiger=null;
      fe.addEventListener('wheel',e=>{e.preventDefault();halt=0;setze(pos+e.deltaY)},{passive:false});
      fe.addEventListener('pointerdown',e=>{zeiger=e.pointerId;y0=e.clientY;p0=pos;bewegt=false;try{fe.setPointerCapture(e.pointerId)}catch(x){}});
      fe.addEventListener('pointermove',e=>{if(e.pointerId!==zeiger)return;if(Math.abs(e.clientY-y0)>8)bewegt=true;if(bewegt){halt=0;setze(p0+(y0-e.clientY))}});
      fe.addEventListener('pointerup',e=>{if(e.pointerId!==zeiger)return;zeiger=null;if(!bewegt)pause(!pausiert)}); // ein Tipp hält an und lässt weiterlaufen
      fe.addEventListener('pointercancel',()=>{zeiger=null});
      let t0=0;const schritt=t=>{
        if(aus||!fx.offen()||g!==gen){aufraeumen();return}
        const dt=t0?Math.min(.1,(t-t0)/1000):0;t0=t;
        if(!pausiert&&setze(pos+tempo*dt)){halt+=dt;if(halt>=3.5&&bereit){schliesse();return}}else if(pos<abspannLaenge(hoehe,sicht))halt=0;
        rafId=requestAnimationFrame(schritt)};
      rafId=requestAnimationFrame(schritt);
      /* Musik: nur bei eingeschaltetem Ton, ein vorhandenes Stück (Blumenwalzer, Orchesterfassung), mit dem vorhandenen Stopp-Knopf */
      if(!P.mute&&KATALOG.melodien.walzer){musik=true;mu.loop=true;spieleKlang(klangQuellen(KATALOG.melodien.walzer,'orchester'),$o('.abmusik'))}
    }
    (ruhe?$o('#abfenster'):ov).focus()};
  /* ---- Tasten: jede Taste auf der Tafel geht weiter; im Abspann Leertaste = Anhalten, Pfeile und Bild-Tasten blättern. Eine Taste auf einem Knopf bleibt dem Knopf. ---- */
  taste=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||['Shift','Control','Alt','Meta','Tab','Escape'].includes(e.key)||e.repeat&&stufe==='tafel')return;
    if(e.target&&e.target.tagName==='BUTTON'&&(e.key==='Enter'||e.key===' '))return;
    if(stufe==='tafel'){e.preventDefault();naechste();return}
    if(stufe!=='abspann'||ruhe)return;
    const k=e.key,s=Math.max(60,sicht*.8);
    if(k===' '){e.preventDefault();const pk=$o('#abpause');if(pk)pk.click()}
    else if(k==='ArrowDown'){e.preventDefault();halt=0;setze(pos+60)}
    else if(k==='ArrowUp'){e.preventDefault();halt=0;setze(pos-60)}
    else if(k==='PageDown'){e.preventDefault();halt=0;setze(pos+s)}
    else if(k==='PageUp'){e.preventDefault();halt=0;setze(pos-s)}
    else if(k==='Home'){e.preventDefault();halt=0;setze(0)}
    else if(k==='End'){e.preventDefault();setze(abspannLaenge(hoehe,sicht))}};
  document.addEventListener('keydown',taste,true);
  if(start==='abspann')zumAbspann();else tafelBildLaden().then(ok=>{bildDa=ok;if(!aus&&g===gen)zurTafel()})}
function pruefeEnde(){
  const z=W.z;
  /* Das Ende eines Akts meldet seit K24 der Ort (akt_ende), nicht mehr diese Stelle: hier nur der Fokus */
  fokus()}
