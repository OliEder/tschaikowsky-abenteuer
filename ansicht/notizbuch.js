"use strict";
/* Notizbuch. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   notizbuch (das aufgeschlagene Buch mit den Seiten).
   Enthält auf oberster Ebene: notizbuch.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Notizbuch ----------
   Aufgeschlagenes Buch (img/ui/notizbuch-offen.jpg): Der Inhalt steht auf den beiden Seiten (querformat) oder auf einer (hochkant), die Reiter sind Lesezeichen
   am Buchrand, vor und zurück blättert. Fenster über dem Spiel mit den Reitern Melodien, Gelernt, Fragen. Immer erreichbar, auch im Rätsel und im Gespräch.
   Die Seite dahinter ist gesperrt (inert), ein laufendes Gespräch wird angehalten, Escape schließt (und geht nie an die Seite weiter),
   die Pfeiltasten wechseln die Reiter, Tab läuft im Kreis. Wird das Spiel verlassen, räumt ein Wächter das Fenster weg. */
function notizbuch(tab='melodien'){
  if($('.ov2.notizbuch'))return;

  const g=gen,nb=WELT.notizbuch(W.z,KATALOG,RAEUME),play=$('.play'),t=talk,pz=$('#pz');
  const pausiert=!!t&&!(pz&&pz.getAttribute('aria-label')==='Fortsetzen'); // eine schon angehaltene Sprechblase bleibt auch danach angehalten
  if(pausiert)t.pause();
  const ov=document.createElement('div');
  ov.className='ov2 notizbuch';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Notizbuch');ov.tabIndex=-1;
  /* Anhören und Summen im Notizbuch: die Marke läuft im Notenbild der Melodie mit (der Klang selbst kommt aus clip in app.js) */
  ov.addEventListener('click',e=>{const b=e.target.closest('[data-clip]'),m=b&&b.closest('.mel');if(m)mitlesen(m.querySelector('svg.noten'),'audio/'+b.dataset.clip+'.mp3')});
  const nbl=typeof WELT.notenblaetter==='function'?(()=>{try{return WELT.notenblaetter(W.z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE)||[]}catch(e){console.error(e);return[]}})():null;
  nb.notenblaetter=nbl||[];if(!Array.isArray(nb.instrumente))nb.instrumente=[];
  const REITER=[['gelernt','📖','Gelernt'],['melodien','🎵','Melodien'],['instrumente','🎻','Instrumente'],...(nbl?[['notenblaetter','📜','Notenblätter']]:[]),['fragen','❓','Fragen']],IDS=REITER.map(r=>r[0]);
  const imRaetsel=!!$('.world.raetsel:not(.nachhoeren)'); // solange ein Rätsel offen ist, gibt es bei den Melodien kein Anhören (Notenbild, Fundort und Summen bleiben); am Notenpult schon (nachhoeren)
  const bild=m=>{try{return notenbild(m.noten,m.takt,m.name)}catch(e){console.error(e);return ''}}; // ein beschädigter Eintrag darf das Notizbuch nicht lahmlegen
  /* Kopf des Reiters „Gelernt“: versteckte Nussknacker (n von N) und die gefundenen Instrumente als kleine Bilder (der Reiter „Orchester“ kommt später) */
  const sammlung=()=>{
    const n=nb.nussknacker;
    return n&&n.gesamt?`<div class="sammlung"><span class="nzahl"><img src="img/fig/nuss.webp" alt="">Nussknacker ${n.gefunden} von ${n.gesamt}</span></div>`:''};
  /* Listeneinträge (Gelernt, Fragen) als Teile mit Marke; ein langer Eintrag darf im niedrigen Querformat über den Seitenwechsel laufen (liHtml: weiter = Fortsetzung ohne Punkt, letzt = trägt die Marke) */
  const LISTEN={gelernt:()=>nb.gelernt.map(x=>({text:x.text,marke:x.tipp?'tipp':x.zusatz?'zusatz':''})),fragen:()=>nb.fragen.map(q=>({text:q.text,marke:''}))};
  const liHtml=(x,text,weiter,letzt)=>`<li${weiter?' class="weiter"':''}>${esc(text)}${letzt&&x.marke==='tipp'?' <small class="marke tipp" role="img" aria-label="Tipp">💡 Tipp</small>':letzt&&x.marke==='zusatz'?' <small class="marke" role="img" aria-label="Zusatz">Zusatz</small>':''}</li>`;
  const eng=()=>typeof matchMedia==='function'&&matchMedia('(max-height:620px) and (orientation:landscape)').matches;
  /* Einträge je Abschnitt (jeder ein Stück HTML) und wie viele auf eine Seite passen; ein leerer Abschnitt hat eine Seite mit einem Satz */
  const eintraege={
    /* K26: Klänge gehören an ihren Ort; im Notizbuch je Melodie nur Notenbild und „Ich summe es“. „Spielen mit …“ (spielbarMit, mittippenMit) zeigt die
       Ansicht erst mit A23, wenn es auch klingt: eine stumme Anzeige verwirrte ein Kind mehr, als sie hilft. */
    melodien:()=>nb.melodien.map(m=>`<div class="mel"><b>${esc(m.titel)}</b><div class="zeile">${bild(m)}<div class="row2">${m.summen?`<span data-summen="${esc(m.summen)}"><span class="btn sm alt platzhalter" aria-hidden="true">🎶 Ich summe es</span></span>`:''}${(m.spielbarMit||[]).map(x=>`<button class="btn sm alt" data-spiel="${esc(x.id)}" data-mel="${esc(m.id)}">🎼 Spielen: ${esc(x.name)}</button>`).join('')}${(m.mittippenMit||[]).map(x=>`<button class="btn sm alt" data-tipp="${esc(x.id)}" data-mel="${esc(m.id)}">🥁 Mittippen: ${esc(x.name)}</button>`).join('')}</div></div></div>`),
    gelernt:()=>LISTEN.gelernt().map(x=>liHtml(x,x.text,false,true)),
    instrumente:()=>nb.instrumente.map(x=>`<div class="ins"><img src="${esc(x.bild)}" alt=""><b>${esc(x.name)}</b>${typeof x.klang==='string'&&/^audio\/.+\.mp3$/.test(x.klang)?`<button class="btn sm alt" data-clip="${esc(x.klang.slice(6,-4))}" aria-label="${esc(x.name)} anhören">🔊 Anhören</button>`:''}</div>`),
    notenblaetter:()=>nb.notenblaetter.map(x=>`<div class="mel blatt" data-blatt="${esc(x.id)}"><b>${esc(x.benannt&&KATALOG.melodien[x.melodie]?KATALOG.melodien[x.melodie].name:'Notenblatt')}</b><div class="zeile">${x.noten?notenbildVon(x.noten):''}<div class="row2">${x.summen?`<button class="btn sm alt" data-nbsummen="${esc(x.summen)}">🎶 Ich summe es</button>`:''}</div></div><p class="note wo">${esc(woText(x.wo))}</p></div>`),
    fragen:()=>LISTEN.fragen().map(x=>liHtml(x,x.text,false,true))};
  const LEER={melodien:'Noch keine Melodie notiert. Hör dich in der Stadt um!',gelernt:'Noch nichts notiert.',instrumente:'Noch kein Instrument gefunden. Vielleicht versteckt sich irgendwo ein Nussknacker?',notenblaetter:'Noch kein Notenblatt gefunden.',fragen:'Gerade keine offenen Fragen. Schau dich weiter um!'};
  const LISTE={gelernt:'gel',fragen:'gel'};
  const kopfVon=id=>`<h3 class="abschnitt">${esc(REITER.find(r=>r[0]===id)[2])}</h3>`;
  /* Seiten nach Maß: Die Einträge eines Abschnitts füllen eine Seite, bis sie voll ist (gemessen an einer unsichtbaren Seite in der Größe der echten);
     die erste Seite trägt die Überschrift, bei Gelernt dazu den Nussknacker-Zähler. Ein Eintrag, der allein zu groß ist, bekommt eine eigene Seite. */
  const seiten=messer=>{const out=[];
    const seite=(id,erste,teile)=>(erste?kopfVon(id)+(id==='gelernt'?sammlung():''):'')+(LISTE[id]?`<ul class="${LISTE[id]}">${teile.join('')}</ul>`:teile.join(''));
    const passt=html=>{if(!messer)return true;setHTML(messer,html);return messer.scrollHeight<=messer.clientHeight+1};
    /* Gelernt und Fragen im niedrigen Querformat: Text fließt wie im Buch, ein Eintrag, der unten nicht mehr ganz passt, läuft auf der nächsten Seite weiter */
    const fliessend=id=>{
      const P=[];let cur=[];
      for(const x of LISTEN[id]()){
        let w=x.text.split(' '),weiter=false;
        while(w.length){
          const erste=P.length===0,ganz=liHtml(x,w.join(' '),weiter,true);
          if(passt(seite(id,erste,[...cur,ganz]))){cur.push(ganz);break}
          let k=teilWorte(w.length-1,n=>passt(seite(id,erste,[...cur,liHtml(x,w.slice(0,n).join(' '),weiter,false)])));
          if(w.length-k===1&&k>3)k--; // kein einzelnes Wort allein auf der nächsten Seite
          if(k<3&&cur.length){P.push(cur);cur=[];continue}
          k=Math.max(k,1);
          cur.push(liHtml(x,w.slice(0,k).join(' '),weiter,false));P.push(cur);cur=[];w=w.slice(k);weiter=true}}
      if(cur.length)P.push(cur);
      return P};
    for(const id of IDS){const e=eintraege[id]();
      if(!e.length){out.push({id,html:seite(id,true,[])+`<p class="note">${LEER[id]}</p>`});continue}
      let P;
      if(messer&&LISTEN[id]&&eng())P=fliessend(id);
      else{
        const kopfAllein=!passt(seite(id,true,[e[0]])); // schon der erste Eintrag passt nicht unter die Überschrift: sie bekommt eine eigene Seite
        P=seitenAufteilen(e,(teile,erste)=>passt(seite(id,erste&&!kopfAllein,teile)));
        if(kopfAllein)P=[[],...P]}
      if(doppel())P=seitenAusgleichen(P,(teile,i)=>passt(seite(id,i===0,teile)));
      P.forEach((teile,i)=>out.push({id,html:seite(id,i===0,teile)}))}
    if(messer)setHTML(messer,'');
    return out};
  /* Ansichten: im Querformat eine Doppelseite (zwei Seiten desselben Abschnitts), im Hochformat eine Seite */
  const doppel=()=>!(typeof matchMedia==='function'&&matchMedia('(orientation:portrait)').matches);
  const ansichtenAus=S=>{const d=doppel()?2:1,out=[];for(const id of IDS){const a=S.filter(x=>x.id===id);for(let k=0;k<a.length;k+=d)out.push({id,seiten:a.slice(k,k+d)})}return out};
  /* Über der Karte: ihr Knopf #knb hat das Fenster geöffnet, das Fenster darunter ist gesperrt, solange das Notizbuch offen ist */
  const unten=[...document.querySelectorAll('.ov2')],knb=document.querySelector('.ov2.karte #knb'),warInert=!!(play&&play.inert);
  unten.forEach(x=>x.inert=true);
  let wache=0,ab=()=>{},spielte=false;
  const zu=()=>{
    clearInterval(wache);ab();document.removeEventListener('keydown',taste,true);removeEventListener('resize',drehen);ov.remove();
    unten.forEach(x=>x.inert=false);if(play)play.inert=warInert;
    if(g!==gen)return; // das Spiel wurde verlassen: nichts mehr anfassen
    stopClip();
    if(pausiert&&talk===t)spielte?t.replay():t.toggle(); // nach einem Klang im Fenster ist die Stimme weg: die Zeile beginnt neu
    const b=knb&&knb.isConnected?knb:$('#nbbtn');if(b)b.focus()};
  let A=[],pos=0,SEITEN=null;
  /* Spielen und Mittippen mit gesammelten Instrumenten (A23): das Notizbuch schließt, das Spielfenster (Melodie) bzw. das Notenspiel (Schlagwerk) öffnet */
  ov.addEventListener('click',e=>{const b=e.target.closest('[data-spiel],[data-tipp]');if(!b)return;const ins=b.dataset.spiel||b.dataset.tipp,mel=b.dataset.mel;zu();if(b.dataset.spiel)spielFenster('melodie',ins,mel);else notenspielFenster({mel,ins})});
  /* Summen eines Notenblatts: die Summen-Fassung, die Marke läuft im Notenbild des Blatts mit */
  ov.addEventListener('click',e=>{const b=e.target.closest('[data-nbsummen]');if(!b)return;spielte=true;const m=b.dataset.nbsummen;melodieKlang(m,'summen',b);mitlesen(b.closest('.mel').querySelector('svg.noten'),klangQuellen(KATALOG.melodien[m],'summen')[0])});
  /* Rahmen (Kopf, Lesezeichen, Blättern) nur einmal; danach wechseln nur Seiten und Zustände. So bleiben die Knöpfe dieselben Elemente, und ein schneller
     zweiter Tipp auf „Seite weiter“ zählt (der Doppelklick-Schutz verwirft sonst Tipps auf eben ersetzte Knöpfe). */
  const zeichne=(n,richtung=0,neuPos=null)=>{
    A=ansichtenAus(SEITEN||seiten(null));pos=neuPos!=null?Math.max(0,Math.min(A.length-1,neuPos)):Math.max(0,A.findIndex(a=>a.id===n));
    const a=A[pos],akt=a.id;
    if(!ov.querySelector('.mbox.buch')){
      setHTML(ov,`<div class="mbox buch"><div class="kopf"><div class="q">Notizbuch</div><button class="btn sm alt stempel" id="nbzu" aria-label="Notizbuch schließen">✕ Schließen</button></div><div class="reiter lesezeichen" role="tablist" aria-label="Teile des Notizbuchs">${REITER.map(([id,e,name])=>`<button class="btn sm lz alt" role="tab" id="nbt-${id}" aria-selected="false" aria-controls="nbp" data-t="${id}"><span aria-hidden="true">${e}</span> <span class="lzname">${name}</span>${nb[id]&&nb[id].length?' ('+nb[id].length+')':''}</button>`).join('')}</div><div class="buchbild"><div class="nbinhalt seiten" role="tabpanel" id="nbp" tabindex="0"></div></div><div class="blaettern"><button class="btn sm alt" id="nbzur" aria-label="Seite zurück">◀</button><span class="seitenzahl" aria-live="polite"></span><button class="btn sm alt" id="nbvor" aria-label="Seite weiter">▶</button></div></div>`);
      ov.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>wechsle(b.dataset.t));
      ov.querySelector('#nbzu').onclick=zu;
      ov.querySelector('#nbzur').onclick=()=>blaettere(-1);
      ov.querySelector('#nbvor').onclick=()=>blaettere(1);
      const p=ov.querySelector('#nbp');let x0=null;
      p.onpointerdown=e=>{x0=e.target.closest('button')?null:e.clientX};
      p.onpointerup=e=>{if(x0==null)return;const dx=e.clientX-x0;x0=null;if(Math.abs(dx)>50)blaettere(dx<0?1:-1)}}
    ov.querySelectorAll('[data-t]').forEach(b=>{const an=b.dataset.t===akt;b.setAttribute('aria-selected',String(an));b.classList.toggle('alt',!an)});
    ov.querySelector('.buchbild').classList.toggle('einzeln',!doppel());
    const p=ov.querySelector('#nbp');
    p.className=`nbinhalt seiten${doppel()?' doppel':''}`;void p.offsetWidth;
    if(richtung&&!ruhig())p.classList.add(richtung>0?'vor':'zurueck');
    p.setAttribute('aria-labelledby','nbt-'+akt);
    setHTML(p,a.seiten.map(x=>`<div class="seite">${x.html}</div>`).join(''));
    ov.querySelector('.seitenzahl').textContent=`Seite ${pos+1} von ${A.length}`;
    ov.querySelector('#nbzur').disabled=pos===0;ov.querySelector('#nbvor').disabled=pos>=A.length-1;
    summenZeigen(ov);
    /* Beim ersten Zeichnen (und nach dem Drehen) die Seiten nach Maß legen: an einer unsichtbaren Seite messen und neu zeichnen */
    if(!SEITEN){const sp=ov.querySelector('#nbp'),s0=sp.querySelector('.seite');
      if(s0&&sp.clientHeight>40){const m=document.createElement('div');m.className='seite messen';m.setAttribute('aria-hidden','true');
        m.style.cssText=`position:absolute;visibility:hidden;left:0;top:0;width:${(doppel()?sp.clientWidth/2-2:sp.clientWidth)}px;height:${Math.min(sp.clientHeight,s0.getBoundingClientRect().height)}px;overflow:hidden`;
        sp.appendChild(m);SEITEN=seiten(m);m.remove();const id=A[pos].id;zeichne(id,0)}}};
  const wechsle=n=>{zeichne(n);ov.querySelector('[data-t="'+n+'"]').focus()};
  /* Umblättern: Pfeile, Wischen, Tastatur (links, rechts, Bild auf und ab); der Fokus bleibt auf dem Knopf oder springt auf die Seite */
  const blaettere=d=>{const ziel=pos+d;if(ziel<0||ziel>=A.length)return;const f=document.activeElement&&document.activeElement.id;zeichne(null,d,ziel);
    const b=f&&ov.querySelector('#'+f);(b&&!b.disabled?b:ov.querySelector('#nbp')).focus()};
  /* Während das Fenster offen ist, erreicht keine Taste die Seite dahinter (Gespräch, Rätsel, Spiele hören auf document.onkeydown); die Pfeiltasten gehören den Reitern */
  function taste(e){
    if(e.key==='Tab'||e.key==='Escape')return; // das macht tabFalle
    const r=e.target.closest&&e.target.closest('[role="tab"]'),n=r&&reiterWeiter(IDS,r.dataset.t,e.key);
    if(n){e.preventDefault();wechsle(n)}
    else if(!r&&(e.key==='ArrowRight'||e.key==='PageDown')){e.preventDefault();blaettere(1)}
    else if(!r&&(e.key==='ArrowLeft'||e.key==='PageUp')){e.preventDefault();blaettere(-1)}
    e.stopPropagation()}
  /* Drehen: die Seiten neu legen (Querformat doppelt, Hochformat einzeln), der Abschnitt bleibt */
  const drehen=()=>{if(ov.isConnected&&A[pos]){SEITEN=null;zeichne(A[pos].id)}};addEventListener('resize',drehen);
  ov.addEventListener('click',e=>{if(e.target.closest('[data-clip]'))spielte=true});
  ab=tabFalle(ov,zu);
  document.addEventListener('keydown',taste,true); // nach tabFalle angemeldet: Tab und Escape sind dort schon erledigt
  if(play)play.inert=true;
  document.body.appendChild(ov);
  wache=setInterval(()=>{if(g!==gen||!ov.isConnected)zu()},250);
  zeichne(IDS.includes(tab)?tab:'melodien');
  ov.querySelector('[aria-selected="true"]').focus()}
