"use strict";
/* Oberfläche der Werkstatt „Harfe stimmen über die Spannung“. Reine Teile: rein.js, Klang: ton.js. Kein HTML als Text: alles über createElement(NS) und textContent. */
const HarfeSeite=(()=>{
  const H=Harfe, NS='http://www.w3.org/2000/svg';
  const $=id=>document.getElementById(id);
  const sv=(n,a,p,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);if(t!=null)e.textContent=t;return e};
  const ht=(n,a,p,t)=>{const e=document.createElement(n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);if(t!=null)e.textContent=t;return e};
  const svg=$('harfe'), T=HarfeTon.neu(null);
  const mq=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  const ruhig=()=>mq.matches;
  /* Speicher der Werkstatt (nur dieser Browser): erreichte Stufen und zuletzt gewählte Stufe; Einführung und Wissenssatz einmal gesehen */
  const KEY='nuss-harfe-stufen', KEY_INTRO='nuss-harfe-intro', KEY_WISSEN='nuss-harfe-wissen';
  const sp={lies:k=>{try{return localStorage.getItem(k)}catch(e){return null}},schreib:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},loesch:k=>{try{localStorage.removeItem(k)}catch(e){}}};
  let stand=H.standLesen(sp.lies(KEY));
  const roh=new URLSearchParams(location.search);let introAus=roh.get('intro')==='0';
  if(!roh.has('stufe')&&stand.zuletzt)roh.set('stufe',String(stand.zuletzt));
  let w=H.werteLesen('?'+roh.toString());
  if(!H.stufeFrei(w.stufe,stand,w))w=H.werteLesen('?stufe=1');
  let S=[], sel=0, halt=null, fertig=false, refVoice=null, refT=0, refArt='gabel', rafId=0, letzt=0, sprechNr=0, warnAn=false;
  let intro=null, wissenAn=false, neuFrei=false, namen={}, zielMitte=0, skalaZeiger=null, skalaZone=null, skalaNote=null, wellenG=null;
  const TAU_VIS=1800;                                  // Abklingen der sichtbaren Schwingung (ms)
  const A0=9;                                          // sichtbare Schwingweite bei s = 1 (Einheiten der Zeichnung)
  const BOGEN=[[16,40],[210,16],[384,100]];            // Hals der Harfe (quadratische Bézierkurve)
  const Y_UNTEN=214;

  /* ---- Zeichnung: Rahmen ---- */
  const halsTab=[];for(let i=0;i<=400;i++){const t=i/400,u=1-t;halsTab.push([u*u*BOGEN[0][0]+2*u*t*BOGEN[1][0]+t*t*BOGEN[2][0],u*u*BOGEN[0][1]+2*u*t*BOGEN[1][1]+t*t*BOGEN[2][1]])}
  const halsY=x=>{for(let i=1;i<halsTab.length;i++)if(halsTab[i][0]>=x){const a=halsTab[i-1],b=halsTab[i];return a[1]+(b[1]-a[1])*(x-a[0])/((b[0]-a[0])||1)}return halsTab[halsTab.length-1][1]};
  const halsWinkel=x=>{const a=halsY(x-2),b=halsY(x+2);return Math.atan2(b-a,4)*180/Math.PI};

  function zeichneRahmen(){
    const d=sv('defs',{},svg);
    const hg=sv('linearGradient',{id:'holz',x1:0,y1:0,x2:0,y2:1},d);sv('stop',{offset:0,'stop-color':'#b8803c'},hg);sv('stop',{offset:1,'stop-color':'#7a4b1f'},hg);
    const gg=sv('radialGradient',{id:'gold',cx:.35,cy:.3,r:.8},d);sv('stop',{offset:0,'stop-color':'#fff1b0'},gg);sv('stop',{offset:1,'stop-color':'#c58a1c'},gg);
    const r=sv('g',{id:'rahmen'},svg);
    sv('rect',{x:8,y:36,width:16,height:224-0,rx:5,fill:'url(#holz)',stroke:'#e0a82e','stroke-width':1.6},r);                 // Schallkasten links
    sv('rect',{x:374,y:90,width:20,height:170,rx:5,fill:'url(#holz)',stroke:'#e0a82e','stroke-width':1.6},r);                  // Säule rechts
    sv('rect',{x:8,y:Y_UNTEN,width:386,height:36,rx:8,fill:'url(#holz)',stroke:'#e0a82e','stroke-width':1.6},r);               // Resonanzboden
    sv('path',{d:'M'+BOGEN[0]+' Q'+BOGEN[1]+' '+BOGEN[2],fill:'none',stroke:'#7a4b1f','stroke-width':26,'stroke-linecap':'round'},r); // Hals
    sv('path',{d:'M'+BOGEN[0]+' Q'+BOGEN[1]+' '+BOGEN[2],fill:'none',stroke:'url(#holz)','stroke-width':22,'stroke-linecap':'round'},r);
    sv('path',{d:'M'+BOGEN[0]+' Q'+BOGEN[1]+' '+BOGEN[2],fill:'none',stroke:'#e0a82e','stroke-width':1.5,'stroke-linecap':'round',transform:'translate(0 -9)'},r);
    for(let k=0;k<7;k++)sv('circle',{cx:24+k*52,cy:Y_UNTEN+18,r:3,fill:'#e0a82e',opacity:.8},r);                              // Zierpunkte am Boden
    // Wellenfenster im Resonanzboden: Welle der Saite (gold) über der Welle der Stimmgabel (blau)
    wellenG=sv('g',{id:'wellen'},svg);
    wellenG.rahmen=sv('rect',{x:56,y:219,width:296,height:30,rx:6,fill:'#1b0f08',stroke:'#e0a82e','stroke-width':1.4},wellenG);
    wellenG.gabel=sv('path',{fill:'none',stroke:'#8fd4ff','stroke-width':3.4,'stroke-linejoin':'round'},wellenG);
    wellenG.saite=sv('path',{fill:'none',stroke:'#ffd36b','stroke-width':2.2,'stroke-linejoin':'round'},wellenG);
    sv('text',{x:12,y:231,'font-size':8.5,'font-weight':700,fill:'#ffd36b',stroke:'#1b0f08','stroke-width':2,'paint-order':'stroke'},wellenG,'Saite');
    sv('text',{x:12,y:243,'font-size':8.5,'font-weight':700,fill:'#8fd4ff',stroke:'#1b0f08','stroke-width':2,'paint-order':'stroke'},wellenG,'Gabel');
  }
  function zeichneWellen(){
    if(!wellenG)return;
    wellenG.setAttribute('display',w.wellen?'':'none');
    const sa=S[sel];if(!w.wellen||!sa)return;
    const ziel=H.imZiel(H.cent(sa.s),w.tol), N=H.WELLEN_N, per=ziel?N:H.wellenPerioden(sa.s);
    const x0=62,x1=346,ym=234,amp=8,P=96;
    const pf=p=>{let d='';for(let k=0;k<=P;k++){const t=k/P;d+=(k?'L':'M')+(x0+(x1-x0)*t).toFixed(1)+' '+(ym-amp*Math.sin(2*Math.PI*p*t)).toFixed(1)}return d};
    wellenG.saite.setAttribute('d',pf(per));
    wellenG.gabel.setAttribute('d',pf(N));
    wellenG.gabel.setAttribute('display',ziel?'none':'');
    wellenG.saite.setAttribute('stroke',ziel?'#fff1a8':'#ffd36b');wellenG.saite.setAttribute('stroke-width',ziel?3.6:2.2);
    wellenG.rahmen.setAttribute('stroke',ziel?'#fff1a8':'#e0a82e');
  }

  /* ---- Saiten und Wirbel ---- */
  const XS={2:[130,270],3:[100,200,300],4:[80,165,250,335]};
  function baue(){
    while(svg.lastChild)svg.removeChild(svg.lastChild);
    zeichneRahmen();
    const liste=H.saiten(w.n,w.kammer), start=H.startSpannungen(w.start,liste.length,w.max,!!(w.skala||w.bauer));
    namen=H.notenNamen(liste.map(e=>e.id));
    const xs=XS[liste.length];
    const dicke={g3:4,c4:3.4,g4:2.9,c5:2.5}, farbe={g3:'#d99a4a',c4:'#f1d9a0',g4:'#f1d9a0',c5:'#f1d9a0'};
    S=liste.map((e,i)=>{
      const x=xs[i], yT=halsY(x)+11;
      const g=sv('g',{class:'saite',role:'radio',tabindex:0,'aria-checked':'false'},svg);
      const sa={i,id:e.id,midi:e.midi,f0:e.f0,s:start[i],ok:false,x,yT,yB:Y_UNTEN,g,amp:0,tPluck:0,ph:0,zph:0,wAnz:H.winkel(start[i]),voice:null,warnte:false,glow:0,scheinPh:0};
      sa.rahmen=sv('rect',{class:'rahmen',x:x-22,y:yT-4,width:44,height:Y_UNTEN-yT+8,rx:8,fill:'#ffe08a','fill-opacity':0,stroke:'#ffe08a','stroke-width':2,opacity:0},g);
      sa.ghostA=sv('path',{fill:'none',stroke:farbe[e.id],'stroke-width':1.4,opacity:.4,display:'none'},g);
      sa.ghostB=sv('path',{fill:'none',stroke:farbe[e.id],'stroke-width':1.4,opacity:.4,display:'none'},g);
      sa.schein=sv('path',{fill:'none',stroke:'#fff3c0','stroke-width':20,'stroke-linecap':'round',opacity:0,filter:'url(#weich)'},g);
      sa.pfad=sv('path',{fill:'none',stroke:farbe[e.id],'stroke-width':dicke[e.id]||2,'stroke-linecap':'round','stroke-linejoin':'round'},g);
      sv('rect',{x:x-26,y:yT-14,width:52,height:Y_UNTEN-yT+24,fill:'transparent'},g);       // Trefferfläche (breit, auch für Finger)
      sv('circle',{cx:x,cy:Y_UNTEN+4,r:3,fill:'#2b1a08'},g);
      // Wirbel mit Schlitz
      const wy=halsY(x);
      sa.wirbel=sv('g',{transform:'translate('+x+' '+wy+')'},g);
      sa.wGlanz=sv('circle',{r:15,fill:'#ffe08a',opacity:0,filter:'url(#weichRund)'},sa.wirbel);
      sv('circle',{r:9,fill:'url(#gold)',stroke:'#7a4b1f','stroke-width':1.5},sa.wirbel);
      sa.wDreh=sv('g',{},sa.wirbel);sv('rect',{x:-7,y:-1.6,width:14,height:3.2,rx:1.4,fill:'#4a2d10'},sa.wDreh);sv('circle',{cx:6,cy:0,r:1.4,fill:'#fff1b0'},sa.wDreh);
      sa.stern=sv('path',{d:'M0 -6.2 L1.6 -2 L6 -1.8 L2.4 1 L3.6 5.4 L0 2.8 L-3.6 5.4 L-2.4 1 L-6 -1.8 L-1.6 -2Z',fill:'#fff6c8',stroke:'#c58a1c','stroke-width':.8,transform:'translate(0 -22)',display:'none'},sa.wirbel);
      sa.name=sv('text',{x:x+14,y:wy+4,'font-size':12,'font-weight':700,fill:'#fff1b0',stroke:'#2b1a08','stroke-width':3,'paint-order':'stroke','pointer-events':'none',display:'none'},g,namen[e.id]);
      g.addEventListener('pointerdown',ev=>{ev.preventDefault();waehle(i,true);g.focus({preventScroll:true});zupfen(i)});
      g.addEventListener('focus',()=>waehle(i,false));
      return sa;
    });
    // Stimmschlüssel: steckt auf dem Wirbel der gewählten Saite, dreht mit der Spannung
    sv('g',{id:'schluessel','pointer-events':'none'},svg);
    const k=$('schluessel');
    sv('rect',{x:4,y:-4,width:52,height:8,rx:3,fill:'#c9cfd6',stroke:'#59616b','stroke-width':1.2},k);
    sv('rect',{x:50,y:-13,width:9,height:26,rx:4,fill:'#d7dce2',stroke:'#59616b','stroke-width':1.2},k);
    sv('rect',{x:-9,y:-9,width:18,height:18,rx:4,fill:'#b6bdc5',stroke:'#59616b','stroke-width':1.2},k);
    sv('rect',{x:-4,y:-4,width:8,height:8,rx:1.5,fill:'#6b737c'},k);
    sel=H.klemme(sel,0,S.length-1);
    S.forEach(a=>{a.wAnz=H.winkel(a.s);aktualisiereAria(a)});
    waehle(sel,false);zeichneAlles(0);layout();
  }

  const hellDb=s=>14*H.schrill(s)-8*H.durchhang(s);
  const freq=sa=>H.frequenz(sa.f0,sa.s);
  const jetztMs=()=>performance.now();

  function zeichneSaite(sa,dt){
    const s=sa.s, N=16;
    const rv=ruhig();
    sa.amp=sa.tPluck?Math.exp(-(jetztMs()-sa.tPluck)/TAU_VIS):0;if(sa.amp<.02)sa.amp=0;
    if(!rv&&sa.amp>0)sa.ph+=2*Math.PI*H.schwingFrequenz(s)*dt;
    if(!rv&&H.zittern(s)>0)sa.zph+=2*Math.PI*21*dt;
    const sag=H.durchhang(s)*15, ampPx=sa.amp*A0*H.schwingAmplitude(s), zit=H.zittern(s)*2.6;
    const zc=rv?1:Math.cos(sa.zph), vc=rv?0:Math.cos(sa.ph);
    const pt=(u,vib)=>{const e=Math.sin(Math.PI*u);return[sa.x+sag*(e+.25*Math.sin(2*Math.PI*u))+vib*e+zit*Math.sin(2*Math.PI*6*u)*zc,sa.yT+u*(sa.yB-sa.yT)]};
    const bau=(vib)=>{let d='';for(let k=0;k<=N;k++){const p=pt(k/N,vib);d+=(k?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)}return d};
    const d=bau(ampPx*vc);
    sa.pfad.setAttribute('d',d);sa.schein.setAttribute('d',bau(0));
    if(rv&&ampPx>.3){sa.ghostA.setAttribute('d',bau(ampPx));sa.ghostB.setAttribute('d',bau(-ampPx));sa.ghostA.setAttribute('display','');sa.ghostB.setAttribute('display','')}
    else{sa.ghostA.setAttribute('display','none');sa.ghostB.setAttribute('display','none')}
    // Wirbel
    const ziel=H.winkel(s);
    if(rv||Math.abs(sa.wAnz-ziel)<.05)sa.wAnz=ziel;else sa.wAnz+=(ziel-sa.wAnz)*Math.min(1,dt*14);
    sa.wDreh.setAttribute('transform','rotate('+sa.wAnz.toFixed(1)+')');
    const live=w.skala&&sa.i===sel&&H.imZiel(H.cent(s),w.tol);
    sa.wGlanz.setAttribute('opacity',sa.ok||live?.85:0);sa.name.setAttribute('display',w.zahlen?'':'none');sa.stern.setAttribute('display',sa.ok?'':'none');
    sa.g.setAttribute('aria-checked',sa.i===sel?'true':'false');
    const naechst=intro&&intro.schritt===2&&sa.i===(sel+1)%S.length;
    sa.rahmen.setAttribute('opacity',sa.i===sel||naechst?1:0);sa.rahmen.setAttribute('fill-opacity',sa.i===sel?.16:0);
    sa.rahmen.setAttribute('stroke',naechst?'#7fb4ff':'#ffe08a');sa.rahmen.setAttribute('stroke-width',naechst?4:2);
  }

  /* Schein an der Saite: nur wenn Saite und Vergleichston zugleich klingen. */
  const pegel=(v,tau)=>{if(!v||!T.ctx)return 0;const t=T.jetzt();if(t>=v.ende)return 0;return Math.exp(-Math.max(0,t-v.t0)/tau)};
  const tauVon=v=>!v?1:v.art==='gabel'?2.2:v.art==='harfe'?7:v.klang==='sample'?.5:2.4;
  function schein(sa,dt){
    if(!w.schein){sa.schein.setAttribute('opacity',0);sa.scheinArt='aus';sa.glow=0;return false}
    const gl=sa.i===sel?Math.sqrt(pegel(sa.voice,tauVon(sa.voice))*pegel(refVoice,tauVon(refVoice))):0;
    sa.glow=gl;
    let o=0;
    if(gl>.03){
      const art=H.scheinArt(freq(sa),sa.f0,w.tol), delta=H.schwebung(freq(sa),sa.f0);
      if(art==='puls'&&!ruhig()){sa.scheinPh+=2*Math.PI*delta*dt;o=gl*(.3+.6*H.scheinWert(sa.scheinPh))}
      else if(art==='ruhig')o=gl*.55;
      else o=gl*.4;
      sa.scheinArt=art;
    }else sa.scheinArt='aus';
    sa.schein.setAttribute('opacity',o.toFixed(3));
    return gl>.03;
  }

  function zeichneAlles(dt){
    let aktiv=false;
    for(const sa of S){
      zeichneSaite(sa,dt);const sch=schein(sa,dt);
      if(sa.amp>0||sch||H.zittern(sa.s)>0&&!ruhig()||Math.abs(sa.wAnz-H.winkel(sa.s))>.05)aktiv=true;
    }
    const sa=S[sel];
    if(sa){const wy=halsY(sa.x);$('schluessel').setAttribute('transform','translate('+sa.x+' '+wy+') rotate('+sa.wAnz.toFixed(1)+')')}
    zeichneSkala();zeichneWellen();zahlenAktualisieren();
    if(halt)aktiv=true;
    return aktiv;
  }
  function schleife(now){
    rafId=0;const dt=letzt?Math.min(.1,(now-letzt)/1000):.016;letzt=now;
    if(halt){
      const sa=S[halt.i],el=(jetztMs()-halt.t0)/1000;
      if(el>=H.HALTE_SCHWELLE){
        const s=H.haltenSchritt(sa.s,halt.r,halt.tLast-H.HALTE_SCHWELLE,el-halt.tLast,w);halt.tLast=el;
        if(s!==sa.s){sa.s=s;aenderung(sa)}
        if(w.auto&&!halt.geklungen){halt.geklungen=true;zupfen(halt.i,w.auto===2?'gabel':null,true)}   // der Ton steigt mit dem Drehen
      }
    }
    const aktiv=zeichneAlles(dt);
    messwerte();
    if(aktiv)anstossen();else if(!rafId)letzt=0;
  }
  const anstossen=()=>{if(!rafId)rafId=requestAnimationFrame(schleife)};

  /* ---- Bedienung ---- */
  function waehle(i,sage){
    if(wissenAn){wissenAn=false}
    sel=i;S.forEach(a=>{a.g.setAttribute('aria-checked',a.i===i?'true':'false')});
    if(sage)meldung(ansageText(S[i]));
    if(intro&&intro.schritt===2&&i!==0)introEnde();
    pruefeWarnung();zeichneAlles(0);anstossen();messwerte();sprechAktualisieren();
  }
  function ansageText(sa){return H.ansage(sa.i+1,S.length,sa.ok,w,sa.s)}
  function aktualisiereAria(sa){sa.g.setAttribute('aria-label',ansageText(sa))}
  function meldung(t){$('ansage').textContent=t}
  function pruefeWarnung(){
    const sa=S[sel],an=!!sa&&H.zustand(sa.s)==='zu_straff';
    if(an!==warnAn){warnAn=an;$('warn').textContent=an?H.TEXTE.warnung:''}
  }
  function aenderung(sa){
    if(sa.voice&&T.ctx&&T.jetzt()<sa.voice.ende){sa.voice.setzeF(freq(sa));sa.voice.setzeHell(hellDb(sa.s))}
    if(sa.i===sel){pruefeWarnung();sprechAktualisieren()}
    anstossen();
  }
  function pruefe(i,immer){
    const sa=S[i],ok=H.gestimmt(sa.s,w.tol),war=sa.ok;
    sa.ok=ok;aktualisiereAria(sa);
    if(ok!==war||immer)meldung(ansageText(sa));
    if(ok&&!war&&intro&&intro.schritt===1&&i===sel)introSchritt(2);
    if(ok&&!war&&w.zahlen&&!intro&&sp.lies(KEY_WISSEN)!=='1'){sp.schreib(KEY_WISSEN,'1');setTimeout(()=>{wissenAn=true;sprechAktualisieren()},2200)}
    const alle=S.every(a=>a.ok);
    if(alle&&!fertig){fertig=true;stufeGeschafft();zeigeSchluss()}
    else if(!alle&&fertig){fertig=false;neuFrei=false;sprechAktualisieren()}
    zeichneAlles(0);anstossen();sprechAktualisieren();
  }
  function zupfen(i,mitRef,ohnePruefen){
    const sa=S[i];T.entsperren();T.laden();
    if(sa.voice)sa.voice.halt();
    const t0=T.ctx?T.ctx.currentTime+.03:undefined;
    sa.voice=T.saite(freq(sa),{klang:w.klang,hellDb:hellDb(sa.s),t0});
    sa.tPluck=jetztMs();
    if(mitRef)referenz(i,mitRef,t0);
    if(!ohnePruefen)pruefe(i,false);
  }
  function referenz(i,art,t0){
    const sa=S[i];T.entsperren();
    if(refVoice)refVoice.halt();
    if(t0==null&&T.ctx)t0=T.ctx.currentTime+.03;
    refVoice=art==='harfe'?T.kleineHarfe(sa.f0,{t0}):T.gabel(sa.f0,{t0});refArt=art;refT=jetztMs();
    const knopf=$(art==='harfe'?'b-harfe':'b-gabel');if(knopf){knopf.classList.add('klingt');setTimeout(()=>knopf.classList.remove('klingt'),art==='harfe'?3000:2500)}
    anstossen();
  }
  const beide=(i,art)=>{zupfen(i,art)};

  function haltStart(r,quelle){
    if(halt)return;T.entsperren();T.laden();
    wissenAn=false;
    halt={r,t0:jetztMs(),s0:S[sel].s,i:sel,quelle,tLast:H.HALTE_SCHWELLE,geklungen:false};
    $(r>0?'straffer':'lockerer').classList.add('gedrueckt');
    anstossen();sprechAktualisieren();
  }
  function haltEnde(){
    if(!halt)return;
    const h=halt;halt=null;const sa=S[h.i],el=(jetztMs()-h.t0)/1000;
    if(el<H.HALTE_SCHWELLE)sa.s=H.klemme(h.s0+h.r*w.fein,H.S_MIN,H.S_MAX);                                // Tipp: ein kleiner Schritt
    else sa.s=H.haltenSchritt(sa.s,h.r,h.tLast-H.HALTE_SCHWELLE,Math.max(0,el-h.tLast),w);
    $('straffer').classList.remove('gedrueckt');$('lockerer').classList.remove('gedrueckt');
    aenderung(sa);
    if(el>=H.HALTE_SCHWELLE&&intro&&intro.schritt===0&&h.i===sel){introSchritt(H.gestimmt(sa.s,w.tol)?2:1)}
    if(w.auto)zupfen(h.i,w.auto===2?'gabel':null);else pruefe(h.i,false);
    messwerte();anstossen();
  }

  /* ---- Schluss, Stufen, Freischaltung ---- */
  function zeigeSchluss(){
    meldung(neuFrei?H.FREISCHALT_SATZ:H.TEXTE.schluss);
    sprechAktualisieren();
    // ruhiger Lauf über die Saiten, von tief nach hoch
    T.entsperren();
    const reihe=[...S].sort((a,b)=>a.f0-b.f0), t0=T.ctx?T.ctx.currentTime+.4:undefined;
    reihe.forEach((sa,k)=>{
      const dt=.34*k;
      if(T.ctx)T.saite(sa.f0,{klang:w.klang,t0:t0+dt});
      setTimeout(()=>{sa.tPluck=jetztMs();anstossen()},400+dt*1000);
    });
  }
  /* Eine Stufe ganz gestimmt: merken; Stufe 3 geht auf, wenn Stufe 2 zum ersten Mal ganz gestimmt ist (Stufe 2 nach Stufe 1, wenn der Schalter an ist). */
  function stufeGeschafft(){
    const vor=[2,3].map(st=>H.stufeFrei(st,stand,{...w,frei:0}));
    stand=H.standFertig(stand,w.stufe);sp.schreib(KEY,JSON.stringify(stand));
    const nach=[2,3].map(st=>H.stufeFrei(st,stand,{...w,frei:0}));
    neuFrei=(vor[0]!==nach[0]&&w.stufe===1)||(vor[1]!==nach[1]&&w.stufe===2);
    baueStufen();
  }
  function baueStufen(){
    const c=$('stufenchips');while(c.firstChild)c.removeChild(c.firstChild);
    const hinweise=[];
    for(const st of [1,2,3]){
      const frei=H.stufeFrei(st,stand,w);
      const b=ht('button',{type:'button',class:'chip',id:'stufe-'+st,'aria-pressed':String(w.stufe===st)},c);
      b.appendChild(document.createTextNode('Stufe '+st+': '+H.STUFEN[st].name));
      if(!frei){
        b.setAttribute('aria-disabled','true');b.setAttribute('aria-describedby','stufenhinweis');
        const l=sv('svg',{viewBox:'0 0 14 16',width:12,height:14,'aria-hidden':'true',style:'margin-left:5px;vertical-align:-2px'},b);
        sv('rect',{x:2,y:7,width:10,height:8,rx:1.5,fill:'currentColor'},l);sv('path',{d:'M4.5 7V5a2.5 2.5 0 0 1 5 0v2',fill:'none',stroke:'currentColor','stroke-width':1.6},l);
        hinweise.push(H.SPERRSATZ[st]);
      }
      if(neuFrei&&frei&&((st===3&&w.stufe===2)||(st===2&&w.stufe===1)))b.classList.add('neu');
      b.addEventListener('click',()=>{if(!frei){meldung(H.SPERRSATZ[st]);return}setzeStufe(st)});
    }
    $('stufenhinweis').textContent=hinweise.join(' ');
  }
  function setzeStufe(st){
    if(!H.stufeFrei(st,stand,w))return;
    const a=w;
    w={...H.GRUND(st),tempo:a.tempo,fein:a.fein,klang:a.klang,kammer:a.kammer,weg2:a.weg2,start:a.start,sperre2:a.sperre2,frei:a.frei};
    stand=H.standWahl(stand,st);sp.schreib(KEY,JSON.stringify(stand));
    sel=0;fertig=false;neuFrei=false;wissenAn=false;
    schreibe();baue();einstellungen();baueStufen();layout();
    introStart();
    sprechAktualisieren();
  }
  function layout(){
    $('links').classList.toggle('mitskala',!!w.skala);
    $('zahlenS').hidden=!(w.skala&&w.zahlen);$('zahlen2').hidden=!(!w.skala&&w.zahlen);
    $('bauerbild').hidden=!w.bauer;
    zeichneAlles(0);
  }

  /* ---- Sprechfeld: Einführung, Worte des Instrumentenbauers, Schluss ---- */
  function sprechAktualisieren(){
    const sa=S[sel];if(!sa)return;
    let text,zeigeWeiter=false,zeigeNeu=false,naechste=null,skip=false;
    $('bauerbild').hidden=!w.bauer;
    if(fertig){
      text=neuFrei?H.FREISCHALT_SATZ:H.TEXTE.schluss;zeigeNeu=true;
      const nx=w.stufe+1;
      if(neuFrei&&nx<=3&&H.stufeFrei(nx,stand,w))naechste={st:nx,text:nx===3?'Nach Gehör versuchen':'Mit Lichtschein versuchen'};
    }else if(intro){
      const k=intro.schritt;
      const loser=sa.s>=1;
      text='Schritt '+(k+1)+' von 3: '+(k===0?(loser?H.TEXTE.intro0Locker:H.TEXTE.intro[0]):H.TEXTE.intro[k]);
      skip=sp.lies(KEY_INTRO)==='1';
    }else if(wissenAn&&w.zahlen){
      text=H.WISSEN_HZ;
    }else if(w.bauer){
      text=H.richtungsWort(H.cent(sa.s),w.tol).text;
    }else{
      text=H.TEXTE.einfuehrung[sprechNr];zeigeWeiter=true;
    }
    if($('satz').textContent!==text)$('satz').textContent=text;
    $('weiter').hidden=!zeigeWeiter;$('neu').hidden=!zeigeNeu;$('ueberspringen').hidden=!skip;
    const nb=$('naechste');nb.hidden=!naechste;if(naechste){nb.textContent=naechste.text;nb.dataset.stufe=naechste.st}
    $('sprech').classList.toggle('schluss',fertig);
    hilfeZeigen();hervorAnwenden();
  }
  function introStart(){
    intro=null;
    if(w.stufe===1&&w.skala&&!introAus)intro={schritt:0};
  }
  function introSchritt(k){if(intro){intro.schritt=Math.max(intro.schritt,k);sprechAktualisieren()}}
  function introEnde(){if(!intro)return;intro=null;sp.schreib(KEY_INTRO,'1');sprechAktualisieren()}
  function hervorAnwenden(){
    for(const e of document.querySelectorAll('.hervor'))e.classList.remove('hervor');
    S.forEach(a=>a.rahmen.classList.remove('hervorSvg'));
    if(!intro)return;
    const sa=S[sel];
    if(intro.schritt===0)$(sa.s>=1?'lockerer':'straffer').classList.add('hervor');
    else if(intro.schritt===1)$('skalabox').classList.add('hervor');
    else zeichneAlles(0);
  }

  /* ---- Skala der Hilfe ---- */
  const SK_MID=120, SK_HALB=98;
  function baueSkala(){
    const k=$('skala');while(k.lastChild)k.removeChild(k.lastChild);
    sv('rect',{x:40,y:SK_MID-SK_HALB,width:14,height:2*SK_HALB,rx:7,fill:'#2b1a08',stroke:'#f3dc9c','stroke-width':1.6},k);
    skalaZone=sv('rect',{id:'sk-zone',x:35,rx:5,width:24,fill:'#3fbf6a',stroke:'#fff','stroke-width':2},k);
    sv('text',{x:47,y:15,'text-anchor':'middle','font-size':16,'font-weight':800,fill:'#fff'},k,'straff');
    sv('text',{x:47,y:238,'text-anchor':'middle','font-size':16,'font-weight':800,fill:'#fff'},k,'locker');
    sv('path',{d:'M47 18l-5 -6h10z',fill:'#fff',transform:'translate(0 3)'},k);
    skalaNote=sv('text',{x:64,'font-size':26,'font-weight':800,fill:'#fff',stroke:'#2b1a08','stroke-width':3,'paint-order':'stroke'},k,'');
    skalaZeiger=sv('g',{id:'sk-zeiger'},k);
    sv('rect',{x:34,y:-1.6,width:26,height:3.2,rx:1.6,fill:'#fff'},skalaZeiger);
    skalaZeiger.dreieck=sv('path',{d:'M3 -11 L31 0 L3 11Z',fill:'#fff',stroke:'#2b1a08','stroke-width':2,'stroke-linejoin':'round'},skalaZeiger);
  }
  function zeichneSkala(){
    if(!skalaZeiger||!w.skala)return;
    const sa=S[sel];if(!sa)return;
    const c=H.cent(sa.s), y=SK_MID-H.skalaPos(c)*SK_HALB, z=H.skalaPos(w.tol)*SK_HALB, im=H.imZiel(c,w.tol);
    skalaZone.setAttribute('y',(SK_MID-z).toFixed(1));skalaZone.setAttribute('height',(2*z).toFixed(1));
    skalaZone.setAttribute('stroke',im?'#ffd24a':'#fff');skalaZone.setAttribute('stroke-width',im?4:2);
    skalaZeiger.setAttribute('transform','translate(0 '+y.toFixed(1)+')');
    skalaZeiger.dreieck.setAttribute('fill',im?'#ffd24a':'#fff');
    skalaNote.setAttribute('y',(SK_MID+6).toFixed(1));skalaNote.textContent=w.zahlen?namen[sa.id]:'';
    skalaZone.setAttribute('data-im-ziel',im?'1':'0');
  }
  /* Zahlen als Zusatzwissen: Notenname, Ziel und jetzige Frequenz */
  function zahlenAktualisieren(){
    if(!w.zahlen)return;
    const sa=S[sel];if(!sa)return;
    const z=H.anzeigeZahlen(sa,sa.s,namen), a='Ziel: '+z.ziel+' Hz', b='jetzt: '+z.jetzt+' Hz';
    const el=$('zahlenS'),e2=$('zahlen2');
    if(w.skala){const t=a+'\n'+b;if(el.textContent!==t)el.textContent=t;el.style.whiteSpace='pre'}
    else{const t='Saite '+z.note+' · '+a+' · '+b;if(e2.textContent!==t)e2.textContent=t}
  }

  /* ---- Bedienelemente aufbauen ---- */
  function pfeilIcon(rechts){
    const a=sv('svg',{viewBox:'0 0 36 36','aria-hidden':'true'});
    sv('path',{d:rechts?'M9 18a9 9 0 1 1 3 6.7':'M27 18a9 9 0 1 0 -3 6.7',fill:'none',stroke:'#2b1a08','stroke-width':3.4,'stroke-linecap':'round'},a);
    sv('path',{d:rechts?'M5 22 l7.2 3 l1.8 -7.6':'M31 22 l-7.2 3 l-1.8 -7.6',fill:'none',stroke:'#2b1a08','stroke-width':3.4,'stroke-linecap':'round','stroke-linejoin':'round'},a);
    return a;
  }
  function grosserPfeil(auf){
    const a=sv('svg',{viewBox:'0 0 44 44',class:'pfeil','aria-hidden':'true'});
    sv('path',{d:auf?'M22 6L6 24h9v14h14V24h9z':'M22 38L6 20h9V6h14v14h9z',fill:'#2b1a08'},a);
    return a;
  }
  function gabelIcon(){const a=sv('svg',{viewBox:'0 0 26 26','aria-hidden':'true'});sv('path',{d:'M8 3v9a5 5 0 0 0 10 0V3M13 17v7',fill:'none',stroke:'#f3dc9c','stroke-width':2.4,'stroke-linecap':'round'},a);return a}
  function kleineHarfeIcon(){const a=sv('svg',{viewBox:'0 0 26 26','aria-hidden':'true'});sv('path',{d:'M5 23V5M5 5Q15 0 21 10L8 23M10 20V9M14 16V7M18 13V9',fill:'none',stroke:'#f3dc9c','stroke-width':2,'stroke-linecap':'round'},a);return a}
  function zupfIcon(){const a=sv('svg',{viewBox:'0 0 26 26','aria-hidden':'true'});sv('path',{d:'M13 2v22M13 8q5 2 0 6t0 8',fill:'none',stroke:'#f3dc9c','stroke-width':2,'stroke-linecap':'round'},a);return a}

  function baueSteuerung(){
    const l=$('lockerer'),s=$('straffer');
    for(const [b,r,t] of [[l,-1,'lockerer'],[s,1,'straffer']]){
      const di=pfeilIcon(r>0);di.setAttribute('class','dreh');b.appendChild(di);b.appendChild(grosserPfeil(r>0));b.appendChild(document.createTextNode(t));
      b.addEventListener('pointerdown',ev=>{ev.preventDefault();try{b.setPointerCapture(ev.pointerId)}catch(e){}haltStart(r,'zeiger')});
      b.addEventListener('keydown',ev=>{if(ev.key===' '||ev.key==='Enter'){ev.preventDefault();if(!ev.repeat)haltStart(r,'taste:'+ev.key)}});
      b.addEventListener('keyup',ev=>{if(ev.key===' '||ev.key==='Enter'){ev.preventDefault();haltEnde()}});
      b.addEventListener('click',ev=>ev.preventDefault());
      b.addEventListener('blur',haltEnde);
    }
    addEventListener('pointerup',haltEnde);addEventListener('pointercancel',haltEnde);addEventListener('blur',haltEnde);
    document.addEventListener('contextmenu',ev=>{if($('links').contains(ev.target))ev.preventDefault()});
    const a=$('aktion');
    const kn=(id,text,icon,fn)=>{const b=ht('button',{id,type:'button'},a);b.appendChild(icon);b.appendChild(document.createTextNode(text));b.addEventListener('click',fn);return b};
    kn('b-zupf','Zupfen',zupfIcon(),()=>zupfen(sel));
    kn('b-gabel','Stimmgabel',gabelIcon(),()=>referenz(sel,'gabel'));
    kn('b-beide','Beide zusammen',gabelIcon(),()=>beide(sel,'gabel'));
    kn('b-harfe','Kleine Harfe',kleineHarfeIcon(),()=>referenz(sel,'harfe'));
    kn('b-beide-harfe','Saite und kleine Harfe',kleineHarfeIcon(),()=>beide(sel,'harfe'));
    $('b-harfe').hidden=$('b-beide-harfe').hidden=!w.weg2;
    $('weiter').addEventListener('click',sprich);
    $('neu').addEventListener('click',()=>{w.start=w.start%9999+1;fertig=false;neuFrei=false;schreibe();baue();einstellungen();sprechAktualisieren()});
    $('naechste').addEventListener('click',()=>setzeStufe(Number($('naechste').dataset.stufe)));
    $('ueberspringen').addEventListener('click',()=>introEnde());
    document.addEventListener('keydown',tasten);document.addEventListener('keyup',tastenHoch);
  }
  const sprich=()=>{const t=H.TEXTE.einfuehrung;sprechNr=(sprechNr+1)%t.length;sprechAktualisieren()};
  const inEingabe=ev=>ev.target&&/^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName);
  const aufKnopf=ev=>ev.target&&ev.target.tagName==='BUTTON';
  function tasten(ev){
    if(ev.ctrlKey||ev.metaKey||ev.altKey||inEingabe(ev))return;
    const k=ev.key;
    if(k==='ArrowUp'||k==='ArrowDown'){ev.preventDefault();if(!ev.repeat)haltStart(k==='ArrowUp'?1:-1,'pfeil:'+k)}
    else if(k==='ArrowLeft'||k==='ArrowRight'){ev.preventDefault();S[H.klemme(sel+(k==='ArrowRight'?1:-1),0,S.length-1)].g.focus()}
    else if((k===' '||k==='Enter')&&!aufKnopf(ev)){ev.preventDefault();if(ev.repeat)return;if(k===' ')zupfen(sel);else pruefe(sel,true)}
    else if(k==='g'||k==='G'){if(!ev.repeat)referenz(sel,'gabel')}
    else if(k==='b'||k==='B'){if(!ev.repeat)beide(sel,'gabel')}
  }
  function tastenHoch(ev){
    if((ev.key==='ArrowUp'||ev.key==='ArrowDown')&&halt&&String(halt.quelle).startsWith('pfeil'))haltEnde();
  }

  /* ---- Einstellungen, Adresse, Messwerte ---- */
  function schreibe(){
    const q=H.werteSchreiben(w);
    try{history.replaceState(null,'',location.pathname+(q?'?'+q:''))}catch(e){}
    $('kopie').textContent=H.werteText(w)+'\nAdresse: '+location.href;
  }
  function einstellungen(){
    const e=$('einst');while(e.firstChild)e.removeChild(e.firstChild);
    const regler=(name,text,k,min,max,step,fmt,wirkt)=>{
      const z=ht('div',{class:'sl'},e);ht('label',{for:'r-'+k},z,text);
      const i=ht('input',{type:'range',id:'r-'+k,min,max,step,value:w[k]},z);const o=ht('output',{for:'r-'+k},z,fmt(w[k]));
      i.addEventListener('input',()=>{w[k]=Number(i.value);o.textContent=fmt(w[k]);schreibe();wirkt&&wirkt()});
    };
    const waehler=(text,k,opts,wirkt)=>{
      const z=ht('div',{class:'zeile'},e);ht('b',{},z,text);
      opts.forEach(([v,t])=>{const c=ht('button',{type:'button',class:'chip','aria-pressed':String(w[k]===v)},z,t);
        c.addEventListener('click',()=>{w[k]=v;[...z.querySelectorAll('.chip')].forEach(x=>x.setAttribute('aria-pressed','false'));c.setAttribute('aria-pressed','true');schreibe();wirkt&&wirkt()})});
    };
    const an=[[0,'aus'],[1,'an']], wirk=()=>{layout();sprechAktualisieren()};
    ht('h2',{},e,'Hilfen (Stufe 1: alle an)');
    waehler('Zahlen zeigen','zahlen',an,wirk);
    waehler('Skala','skala',an,wirk);
    waehler('Instrumentenbauer','bauer',an,wirk);
    waehler('Wellenbild','wellen',an,wirk);
    waehler('Feiner am Ziel','nah',an);
    waehler('Klang beim Loslassen','auto',[[0,'aus'],[1,'Saite'],[2,'Saite und Gabel']]);
    waehler('Lichtschein','schein',an);
    waehler('Richtung zeigen','hilfe',an,()=>{S.forEach(aktualisiereAria);hilfeZeigen()});
    ht('h2',{},e,'Aufgabe');
    const z0=ht('div',{class:'zeile'},e);ht('b',{},z0,'Saiten');
    const sl=ht('select',{id:'s-n','aria-label':'Zahl der Saiten'},z0);[2,3,4].forEach(n=>{const o=ht('option',{value:n},sl,String(n));if(n===w.n)o.selected=true});
    sl.addEventListener('change',()=>{w.n=Number(sl.value);schreibe();sel=0;baue();pruefeAlle()});
    regler('tol','Toleranz','tol',2,30,1,v=>'±'+v+' Cent',()=>{S.forEach(a=>{a.ok=false});pruefeAlle(true)});
    regler('max','Verstimmung','max',100,400,25,v=>'bis '+v+' Cent',()=>{baue();pruefeAlle()});
    regler('tempo','Tempo','tempo',.05,.5,.01,v=>v.toFixed(2)+'/s');
    regler('fein','Feinschritt','fein',.001,.02,.001,v=>v.toFixed(3));
    waehler('Klang','klang',[['synth','Saite (Web Audio)'],['sample','Harfentöne des Spiels']],()=>{if(w.klang==='sample'){T.entsperren();T.laden()}});
    waehler('Kammerton','kammer',[[440,'a¹ = 440 Hz'],[435,'a¹ = 435 Hz']],()=>{T.setzeKammer(w.kammer);baue();pruefeAlle()});
    waehler('Zweiter Weg','weg2',[[0,'aus'],[1,'kleine Harfe']],()=>{$('b-harfe').hidden=$('b-beide-harfe').hidden=!w.weg2});
    const z1=ht('div',{class:'zeile'},e);ht('label',{for:'startzahl'},z1,'Startzahl');
    const st=ht('input',{type:'number',id:'startzahl',min:1,max:9999,value:w.start,style:'width:5.5rem'},z1);
    st.addEventListener('change',()=>{w.start=Math.round(H.klemme(Number(st.value)||1,1,9999));st.value=w.start;schreibe();baue();pruefeAlle()});
    ht('h2',{},e,'Stufen und Freischaltung');
    waehler('Stufe 2','sperre2',[[0,'von Anfang an'],[1,'erst nach Stufe 1']],()=>baueStufen());
    const z2=ht('div',{class:'zeile'},e);
    const b1=ht('button',{type:'button',class:'knopf',id:'intro-neu'},z2,'Einführung noch einmal');
    b1.addEventListener('click',()=>{sp.loesch(KEY_INTRO);sp.loesch(KEY_WISSEN);if(w.skala){sel=0;introAus=false;intro={schritt:0};sprechAktualisieren()}});
    const b2=ht('button',{type:'button',class:'knopf',id:'frei-zurueck'},z2,'Freischaltung zurücksetzen');
    b2.addEventListener('click',()=>{sp.loesch(KEY);stand=H.standLesen(null);neuFrei=false;if(!H.stufeFrei(w.stufe,stand,w))setzeStufe(1);else baueStufen();sprechAktualisieren()});
    ht('p',{class:'klein'},e,'Stufe 3 geht auf, wenn Stufe 2 einmal ganz gestimmt ist. Mit „frei=1“ in der Adresse ist alles frei (dann bleibt der Speicher unberührt).');
    schreibe();
  }
  function hilfeZeigen(){
    for(const id of['straffer','lockerer'])$(id).classList.remove('tipp','puls');
    const sa=S[sel];if(!sa||!(w.hilfe||w.bauer))return;
    const r=H.richtung(sa.s,w.tol);
    if(r){$(r).classList.add('tipp');if(w.bauer)$(r).classList.add('puls')}
  }
  function pruefeAlle(still){S.forEach(a=>{const ok=H.gestimmt(a.s,w.tol);if(ok!==a.ok){a.ok=ok;aktualisiereAria(a)}});fertig=false;if(S.length&&S.every(a=>a.ok)){fertig=true;stufeGeschafft();zeigeSchluss()}zeichneAlles(0);anstossen();sprechAktualisieren()}
  let messT=-1e9;
  function messwerte(){
    const n=jetztMs();if(n-messT<200)return;messT=n;
    $('mess').textContent=S.map(a=>'Saite '+(a.i+1)+' ('+a.id+'): Spannung '+a.s.toFixed(3)+', '+H.cent(a.s).toFixed(1)+' Cent, '+freq(a).toFixed(2)+' Hz (Soll '+a.f0.toFixed(2)+'), Schwebung '+H.schwebung(freq(a),a.f0).toFixed(2)+'/s, '+H.zustand(a.s)+(a.ok?', gestimmt':'')).join('\n');
  }

  /* ---- Start ---- */
  function start(){
    const t=$('texte');
    for(const x of H.TEXTE.einfuehrung)ht('p',{},t,'„'+x+'“');
    ht('p',{},t,'Stufe 1, Einführung: '+H.TEXTE.intro.map((x,i)=>(i+1)+'. „'+x+'“').join(' '));
    ht('p',{},t,'Instrumentenbauer, Stufe 1: '+Object.values(H.TEXTE.bauer).map(x=>'„'+x+'“').join(' '));
    ht('p',{},t,'Zu straff: „'+H.TEXTE.warnung+'“');ht('p',{},t,'Zum Schluss: „'+H.TEXTE.schluss+'“');
    ht('p',{},t,'Stufe 3 gesperrt: „'+H.SPERRSATZ[3]+'“ (Stufe 2, falls gesperrt: „'+H.SPERRSATZ[2]+'“) Freigeschaltet: „'+H.FREISCHALT_SATZ+'“');
    ht('p',{},t,'Wissen zu den Zahlen: „'+H.WISSEN_HZ+'“');
    baueSkala();baueSteuerung();einstellungen();baue();baueStufen();layout();
    const o2=$('oben2');for(const c of $('oben').childNodes)o2.appendChild(c.cloneNode(true));o2.open=false;
    if(innerHeight<500)$('oben').open=false;
    T.setzeKammer(w.kammer);
    introStart();sprechAktualisieren();
    $('kopieren').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('kopie').textContent);$('kopieren').textContent='Kopiert'}catch(e){const r=document.createRange();r.selectNodeContents($('kopie'));const s=getSelection();s.removeAllRanges();s.addRange(r);$('kopieren').textContent='Markiert, bitte kopieren'}});
    for(const e of ['pointerup','touchend','click','keydown'])document.addEventListener(e,()=>T.entsperren(),{passive:true});   // iOS schaltet Audio erst bei Loslassen oder Klick frei
    mq.addEventListener&&mq.addEventListener('change',()=>{zeichneAlles(0)});
  }
  start();
  /* Zugriff für die Browser-Tests (ohne Ohr) und für die Fotos */
  return{
    stand:()=>({sel,w:{...w},fertig,intro:intro?intro.schritt:null,speicher:{...stand},neuFrei,saiten:S.map(a=>({id:a.id,s:a.s,f0:a.f0,f:freq(a),cent:H.cent(a.s),ok:a.ok,zustand:H.zustand(a.s),schein:a.scheinArt||'aus',glow:a.glow,amp:a.amp}))}),
    setze:(i,s)=>{S[i].s=H.klemme(s,H.S_MIN,H.S_MAX);S[i].wAnz=H.winkel(S[i].s);aenderung(S[i]);zeichneAlles(0);anstossen();messwerte()},
    waehle:i=>S[i].g.focus(),pruefe:i=>pruefe(i,true),zupfen,referenz,beide,T,protokoll:T.protokoll,
    zeitlupe:()=>zeichneAlles(0)};
})();
