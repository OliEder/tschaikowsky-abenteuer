"use strict";
/* Werkstatt „Fassungen der Stücke“: die reinen Rechenteile (laufen in Node und im Browser; getestet in tests/werkstatt-fassungen.test.js).
   Eine Fassung ist eine Notenliste in der Form des Spiels [Ton, Dauer in Achteln, Zeichen] (Ton 'r' ist eine Pause, Zeichen b = Haltebogen, s = Staccato) mit ihrer Taktart.
   Drei Fassungen je Stück:
     heute      die Noten des Katalogs (raeume/katalog.js) mit der Taktangabe des Katalogs. Die Werte sind bei sechs Stücken verdoppelt (skala 2): ein Katalogwert 2 ist eine echte Achtel.
     original   dieselben Takte aus der Partitur (werkstatt/puzzle/noten.js, erzeugt aus der MusicXML-Abschrift der Klangwerkstatt), echte Taktart und echte Werte.
     einfach    vereinfacht, aber stimmig: echte Taktart, jede Note ein Ton der Partitur an derselben Stelle im Takt (Regeln vereinfache()).
   Zeiten: Eine Fassung hat keine eigenen Zeitmarken. Jede Stelle (Achtel ab dem Anfang des ersten Takts) wird aus den Taktzeiten der Aufnahme (audio/stuecke/zeiten.json, `takte`)
   gerechnet: Der Takt wird gleichmäßig geteilt. Die Abweichung gegen die tatsächlichen Einsätze der Aufnahme (`stimme`, `melodie`) misst abweichung().
   Auf oberster Ebene steht nur der Name Fassungen (im Browser window.Fassungen, in Node module.exports). */
const Fassungen=(()=>{
  const EPS=1e-6;
  const nah=(a,b)=>Math.abs(a-b)<EPS;
  const rd=x=>Math.round(x*1e6)/1e6;
  /* Werte, die das Notenbild des Spiels zeichnet (ansicht/notenbild.js, DAUERN): ohne Triolen die einfachen Werte */
  const EINFACH=[.25,.5,.75,1,1.5,2,3,4,6,8];
  /* Werte, die das Notenspiel zeichnen kann (ansicht/notenspiel/rein.js, NOTENFORM): Achtel, Viertel, punktierte Viertel, Halbe, punktierte Halbe, Ganze, punktierte Ganze */
  const KERN_WERTE=[1,2,3,4,6,8,12];
  const PAUSEN=[8,6,4,3,2,1.5,1,.75,.5,.25];
  const gueltigEinfach=d=>EINFACH.some(x=>nah(x,d));
  const imKern=d=>KERN_WERTE.some(x=>nah(x,d));

  /* ---------- Grundlagen ---------- */
  function taktInfo(takt){
    const m=String(takt).match(/^(\d{1,2})\/(\d{1,2})$/);if(!m)throw new Error('Ungültiger Takt: '+takt);
    const zaehler=+m[1],nenner=+m[2];
    return{zaehler,nenner,achtel:zaehler*8/nenner,zaehlzeit:8/nenner}}   // zaehlzeit: Länge einer Zählzeit in Achteln (2/4: 2, 4/4: 2, 3/8: 1, 2/2: 4)
  const PC={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
  function midiVon(ton){const m=String(ton).match(/^([a-g])(#|b)?(-?\d)$/);if(!m)throw new Error('Ungültiger Ton: '+ton);return 12*(+m[3]+1)+PC[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)}
  const summe=noten=>noten.reduce((a,n)=>a+n[1],0);
  const flags=n=>typeof n[2]==='string'?n[2]:'';
  /* Ereignisse mit Stelle: pos in Achteln ab dem Anfang der Liste */
  function ereignisse(noten){let p=0;return noten.map((n,i)=>{const e={i,ton:n[0],wert:n[1],zeichen:flags(n),pos:rd(p),pause:n[0]==='r'};p+=n[1];return e})}
  /* Taktprüfung: Jeder Takt füllt genau seine Länge, keine Note überschreitet einen Taktstrich. Rückgabe {ok,takte,fehler:[Text]} */
  function takteGruppen(noten,takt){
    const be=taktInfo(takt).achtel,g=[],fehler=[];let p=0,akt=[];
    noten.forEach((n,i)=>{
      akt.push(i);p+=n[1];
      if(nah(p,be)){g.push(akt);akt=[];p=0}
      else if(p>be+EPS){fehler.push(`Note ${i+1} (${n[0]}, ${n[1]}) überschreitet den Taktstrich im Takt ${g.length+1}`);g.push(akt);akt=[];p=0}});
    if(akt.length)fehler.push(`Der letzte Takt ist nicht voll (${rd(p)} von ${be} Achteln)`);
    return{ok:!fehler.length,takte:g,fehler}}
  /* Zählzeit unter jedem Ereignis: Zahl auf der Zählzeit, „+“ auf dem halben Schlag, „·“ sonst. Rückgabe je Ereignis {i, text, eins, auf (liegt auf der Zählzeit)} */
  function zaehlBeschriftung(noten,takt){
    const ti=taktInfo(takt);
    return ereignisse(noten).map(e=>{
      const im=((e.pos%ti.achtel)+ti.achtel)%ti.achtel,q=im/ti.zaehlzeit;
      if(nah(q,Math.round(q)))return{i:e.i,text:String(Math.round(q)+1),eins:Math.round(q)===0,auf:true};
      if(nah(q*2,Math.round(q*2)))return{i:e.i,text:'+',eins:false,auf:false};
      return{i:e.i,text:'·',eins:false,auf:false}})}
  /* Pausenwerte, die eine Lücke füllen: nie über einen Taktstrich, größte zuerst */
  function pausenFuellen(von,bis,be){
    const l=[];let p=von;
    while(bis-p>EPS){
      const imTakt=be-(((p%be)+be)%be),rest=Math.min(bis-p,imTakt>EPS?imTakt:be);
      const w=PAUSEN.find(x=>x<=rest+EPS);if(w===undefined)throw new Error('Lücke nicht zu füllen: '+rest);
      l.push(['r',w]);p+=w}
    return l}

  /* ---------- Ausschnitt aus der Partitur ---------- */
  /* lang: Eintrag aus werkstatt/puzzle/noten.js (NOTEN_LANG[id]); Takte von bis (Nummern der Partitur, einschließlich). Der letzte Haltebogen entfällt (die Note, an die er bände, fehlt). */
  function schneide(lang,von,bis){
    const g=takteGruppen(lang.noten,lang.takt);
    if(!g.ok)throw new Error('Partitur: '+g.fehler[0]);
    const a=von-lang.von,b=bis-lang.von;
    if(a<0||b>=g.takte.length||a>b)throw new Error(`Takte ${von} bis ${bis} liegen nicht in der Partitur (${lang.von} bis ${lang.von+g.takte.length-1})`);
    const idx=g.takte.slice(a,b+1).flat(),noten=idx.map(i=>lang.noten[i].slice());
    const l=noten[noten.length-1];
    if(l.length>2&&typeof l[2]==='string'){l[2]=l[2].replace('b','');if(l[2]==='')l.length=2}
    return noten}
  /* Hinweise der Abschrift (ausgelassene Läufe) für die Takte von bis */
  function hinweiseDerAbschrift(lang,von,bis){
    return(lang.vereinfacht||[]).map(t=>({takt:+((t.match(/^Takt (\d+)/)||[])[1]),text:t})).filter(h=>h.takt>=von&&h.takt<=bis).map(h=>h.text.replace(/ \([^)]*\)/g,''))}

  /* ---------- Vereinfachen ---------- */
  /* Regeln. Gemeinsam: Die Noten werden in Fenster geteilt (Zählzeit oder Achtel, vom Taktanfang an). In jedem Fenster bleibt nur der erste Ton; er behält seinen Platz im Takt
     (dieselbe Stelle wie in der Partitur, dieselbe Tonhöhe). Töne, die ohne Pause an ihn anschließen und im Fenster oder in seiner eigenen Länge beginnen, werden mit ihm zusammengefasst
     (aus drei Triolen wird eine Viertel, aus zwei Sechzehnteln ein Achtel). Alle anderen Töne des Fensters entfallen; was frei wird, füllen Pausen. Ein Haltebogen bleibt nur, wenn die Note, an die er bindet, bleibt.
       'zaehlzeit'     Fenster = eine Zählzeit; der Ton behält die Länge, die er hat (oder die der zusammengefassten Töne); ein Ton, der nicht am Fensteranfang beginnt, bleibt an seinem Platz.
       'achtelraster'  Fenster = ein Achtel; nur ein Ton, der am Fensteranfang beginnt, bleibt; seine Länge wird auf ganze Achtel gerundet (ab ein halbes Achtel aufwärts). So steht nichts Kürzeres als ein Achtel im Notenbild.
   Rückgabe: neue Notenliste (gleiche Taktart, gleiche Gesamtlänge). */
  function vereinfache(noten,takt,regel){
    if(regel!=='zaehlzeit'&&regel!=='achtelraster')throw new Error('Unbekannte Regel: '+regel);
    const ti=taktInfo(takt),be=ti.achtel,ev=ereignisse(noten),gesamt=summe(noten);
    const fenster=regel==='zaehlzeit'?ti.zaehlzeit:1;
    const aus=[];let cursor=0;                                  // cursor: Ende des zuletzt behaltenen Tons
    const bei=pos=>ev.find(e=>nah(e.pos,pos));
    const abrunden=w=>{const k=EINFACH.filter(x=>x<=w+EPS);return k[k.length-1]||1};
    for(let w=0;w*fenster<gesamt-EPS;w++){
      const ws=w*fenster,we=ws+fenster;
      const erster=ev.find(e=>e.pos>=ws-EPS&&e.pos<we-EPS&&!e.pause);
      if(!erster)continue;
      if(erster.pos<cursor-EPS)continue;                         // der vorige Ton klingt noch
      if(regel==='achtelraster'&&!nah(erster.pos,ws))continue;   // nur Töne auf dem Raster
      const taktEnde=(Math.floor(erster.pos/be+EPS)+1)*be;
      let ende=erster.pos+erster.wert;
      const lim=Math.max(we,ende);
      let letzter=erster;
      for(let n=bei(ende);n&&!n.pause&&n.pos<taktEnde-EPS&&(n.pos<lim-EPS||(letzter.zeichen.includes('b')&&n.ton===letzter.ton));n=bei(ende)){ende=n.pos+n.wert;letzter=n}   // anschließende Töne ohne Pause zusammenfassen, auch einen Ton, an den ein Haltebogen bindet (nie über den Taktstrich)
      let wert=ende-erster.pos;
      if(regel==='achtelraster')wert=Math.max(1,Math.floor(wert+.5+EPS));
      wert=rd(Math.min(wert,taktEnde-erster.pos));
      if(!gueltigEinfach(wert))wert=abrunden(wert);
      aus.push({ton:erster.ton,pos:erster.pos,wert,zeichen:erster.zeichen});
      cursor=Math.max(erster.pos+wert,ende)}
    /* Haltebogen: nur wo die nächste Note dieselbe Tonhöhe hat und ohne Lücke anschließt (so wie in der Partitur) */
    aus.forEach((a,i)=>{const n=aus[i+1];a.zeichen=a.zeichen.replace('b','');
      const o=ev.find(e=>nah(e.pos,a.pos));if(o&&o.zeichen.includes('b')&&n&&n.ton===a.ton&&nah(a.pos+a.wert,n.pos))a.zeichen+='b'});
    const neu=[];let p=0;
    for(const a of aus){
      if(a.pos>p+EPS)pausenFuellen(p,a.pos,be).forEach(x=>neu.push(x));
      neu.push(a.zeichen?[a.ton,a.wert,a.zeichen]:[a.ton,a.wert]);p=a.pos+a.wert}
    if(gesamt>p+EPS)pausenFuellen(p,gesamt,be).forEach(x=>neu.push(x));
    return neu}

  /* Die Töne, die man hört: ein Haltebogen zwischen zwei Noten derselben Tonhöhe ohne Lücke macht einen Ton. Rückgabe [{i (erste Note), indizes, ton, pos, wert, zeichen}] */
  function toeneKlingend(noten){
    const out=[];
    ereignisse(noten).forEach(e=>{
      if(e.pause)return;
      const v=out[out.length-1];
      if(v&&v.bindung&&v.ton===e.ton&&nah(v.pos+v.wert,e.pos)){v.wert=rd(v.wert+e.wert);v.bindung=e.zeichen.includes('b');v.indizes.push(e.i);return}
      out.push({i:e.i,indizes:[e.i],ton:e.ton,pos:e.pos,wert:e.wert,zeichen:e.zeichen,bindung:e.zeichen.includes('b')})});
    return out}

  /* ---------- Notenbild: Zeilen ---------- */
  /* Verteilt die Takte einer Fassung auf Zeilen, die höchstens maxSp Linienabstände breit sind (nie mitten im Takt umgebrochen, ein Haltebogen über den Umbruch bekommt kurze Bögen),
     die Zeilen füllen alle dieselbe Breite (nur eine sehr kurze letzte bleibt, wie sie ist). messe(noten,takt,opt) liefert {breiteSp,breite} (notenbildPruefung in ansicht/notenbild.js).
     Rückgabe je Zeile {a,b (Index der ersten und letzten Note), opt (für notenbild und notenbildPruefung), nat (natürliche Breite), W (gemeinsame Breite)} */
  function zeilenTeilen(f,maxSp,messe){
    const n=f.noten,be=taktInfo(f.takt).achtel,enden=[];let p=0;
    n.forEach((x,i)=>{p+=x[1];const q=p/be;if(nah(q,Math.round(q)))enden.push(i)});
    if(!enden.length||enden[enden.length-1]!==n.length-1)enden.push(n.length-1);
    const opt=(a,erste,letzte,extra)=>Object.assign({schluessel:true,taktangabe:erste,tonart:f.tonartAnzeigen?f.tonart:0,taktstriche:true,schluss:letzte,vorBindung:a>0&&flags(n[a-1]).includes('b')},extra||{});
    const mess=(a,b)=>messe(n.slice(a,b+1),f.takt,opt(a,a===0,b===n.length-1));
    const teile=[];let a=0,k=0;
    while(a<n.length){
      let best=k;
      for(let t=k;t<enden.length;t++){const w=mess(a,enden[t]).breiteSp;if(w<=maxSp||t===k)best=t;else break}
      teile.push({a,b:enden[best]});a=enden[best]+1;k=best+1}
    const nat=teile.map(t=>mess(t.a,t.b).breite),W=Math.max(...(teile.length>1?nat.slice(0,-1):nat));
    return teile.map((t,s)=>{
      const letzte=s===teile.length-1,dehnen=!letzte||nat[s]>=.5*W;
      return{a:t.a,b:t.b,opt:opt(t.a,s===0,letzte,dehnen?{breite:W}:{}),nat:nat[s],W}})}

  /* ---------- Das Notenspiel kann nicht alles ---------- */
  /* Form für den Kern des Notenspiels (ansicht/notenspiel/): nur Töne, eine Pause zählt zur Note davor (der Kern kennt keine Pausen zwischen Noten), eine Pause am Anfang
     fällt weg (die Runde beginnt am Taktanfang; die Lage des ersten Tons steht in vorlauf). Der Kern zeichnet nur Werte aus KERN_WERTE.
     Rückgabe {ok, noten:[[Ton,Wert]], index:[Index in der Fassung], vorlauf (Achtel vor dem ersten Ton), schlecht:[{i,ton,wert}] (Werte, die er nicht zeichnet), grund} */
  function kernForm(noten){
    const ev=ereignisse(noten),tone=ev.filter(e=>!e.pause),out=[],schlecht=[],gesamt=summe(noten);
    tone.forEach((e,k)=>{
      const ende=k+1<tone.length?tone[k+1].pos:gesamt,wert=rd(ende-e.pos);
      out.push([e.ton,wert]);if(!imKern(wert))schlecht.push({i:e.i,ton:e.ton,wert})});
    const werte=[...new Set(schlecht.map(s=>wertName(s.wert)))];
    return{ok:!schlecht.length&&out.length>0,noten:out,index:tone.map(e=>e.i),vorlauf:tone.length?tone[0].pos:0,schlecht,
      grund:schlecht.length?`Das Notenspiel zeichnet noch keine ${werte.join(', ')} (${schlecht.length} von ${out.length} Noten); es kennt nur Achtel, Viertel, Halbe, Ganze und deren Punktierte.`:''}}
  const WERTNAMEN={'0.25':'Zweiunddreißigstel','0.5':'Sechzehntel','0.75':'punktierten Sechzehntel','1.5':'punktierten Achtel','0.333':'Sechzehntel-Triolen','0.667':'Achtel-Triolen','1.333':'Viertel-Triolen'};
  /* Name eines Werts (in Achteln) für Meldungen; was keinen Namen hat, steht als Zahl */
  function wertName(w){const k=String(+Number(w).toFixed(3));return WERTNAMEN[k]||(k.replace('.',',')+' Achtel')}

  /* ---------- Aufbau der Fassungen eines Stücks ---------- */
  /* def: Eintrag aus STUECKE (unten); daten: {KATALOG, LANG (NOTEN_LANG), ZEITEN (dateien aus zeiten.json)}. */
  function orchesterEintrag(def,daten){
    const m=daten.KATALOG.melodien[def.katalog];
    const pfad=m.klang&&m.klang.orchester;if(!pfad)return null;
    const datei=pfad.replace(/^audio\/stuecke\//,'');
    return{datei,e:daten.ZEITEN[datei],pfad}}
  /* Takte, die der Katalog im Spiel füllt: vom Takt der ersten Katalognote bis zum Takt, in dem die letzte endet (Länge des Katalogs durch skala, dazu die Lage der ersten Note im Takt) */
  function katalogTakte(def,daten){
    const m=daten.KATALOG.melodien[def.katalog],o=orchesterEintrag(def,daten),L=daten.LANG[def.katalog];
    const mel=o.e.melodie,takt0=mel[0].takt,lage=Math.round(mel[0].zz*2),be=taktInfo(L.takt).achtel;
    const lang=summe(m.noten)/def.skala,bars=Math.max(1,Math.ceil((lage+lang)/be-EPS));
    return{von:takt0,bis:takt0+bars-1,lage}}
  const taktZahl=lang=>takteGruppen(lang.noten,lang.takt).takte.length;
  /* bauen(def,daten,laenge): laenge 'spiel' (die Takte, die der Katalog im Spiel füllt) oder 'lang' (die ganze längere Fassung der Partitur ab Takt `von`) */
  function bauen(def,daten,laenge){
    const L=daten.LANG[def.katalog],K=daten.KATALOG.melodien[def.katalog],o=orchesterEintrag(def,daten);
    const kt=katalogTakte(def,daten);
    const von=kt.von,bis=laenge==='lang'?L.von+taktZahl(L)-1:kt.bis;
    const tonart=L.tonart||0,real=taktInfo(L.takt);
    const original=schneide(L,von,bis);
    const grund={stueck:def.id,tonart,aufnahme:o?o.datei:null,eintrag:o?o.e:null,real:L.takt,realAchtel:real.achtel};
    const heute=Object.assign({},grund,{art:'heute',titel:'Wie heute im Spiel',takt:K.takt,noten:K.noten.map(n=>n.slice()),skala:def.skala,start:{takt:kt.von,achtel:kt.lage},takte:[kt.von,kt.bis],tonartAnzeigen:false,hinweise:[]});
    const orig=Object.assign({},grund,{art:'original',titel:'Original nach Partitur',takt:L.takt,noten:original,skala:1,start:{takt:von,achtel:0},takte:[von,bis],tonartAnzeigen:true,hinweise:hinweiseDerAbschrift(L,von,bis)});
    let einfach=null;
    if(def.regel){
      const ein=vereinfache(original,L.takt,def.regel);
      einfach=Object.assign({},grund,{art:'einfach',titel:'Vereinfacht, aber stimmig',takt:L.takt,noten:ein,skala:1,start:{takt:von,achtel:0},takte:[von,bis],tonartAnzeigen:true,hinweise:[],gleichWieOriginal:JSON.stringify(ein)===JSON.stringify(original)})}
    return{def,heute,original:orig,einfach}}

  /* ---------- Zeiten ---------- */
  /* Beginn eines Takts in der Aufnahme (Sekunden); über das Ende der Liste hinaus mit der Länge des letzten Takts fortgesetzt */
  function taktZeit(e,b){
    const t=e.takte,last=t[t.length-1],prev=t[t.length-2];
    const hit=t.find(x=>x[0]===b);if(hit)return hit[1];
    if(b>last[0])return rd(last[1]+(b-last[0])*(last[1]-prev[1]));
    throw new Error('Takt '+b+' liegt vor der Aufnahme')}
  /* Zeit in der Aufnahme (Sekunden) für die Stelle p (Achtel der Fassung ab ihrem Anfang; bei skala 2 sind zwei Achtel der Fassung ein echtes Achtel) */
  function zeitBei(f,p){
    const e=f.eintrag,be=f.realAchtel,r=f.start.achtel+p/f.skala,k=Math.floor(r/be+EPS),im=r-k*be,b=f.start.takt+k;
    const t0=taktZeit(e,b),t1=taktZeit(e,b+1);
    return rd(t0+(im/be)*(t1-t0))}
  /* Zeitmarken (nach Fassung): {t[i] je Ereignis (Pausen mit der Zeit, zu der sie beginnen), ende[i], von, bis (Ausschnitt der Aufnahme), dauer} */
  function zeitMarken(f){
    const ev=ereignisse(f.noten),t=ev.map(e=>zeitBei(f,e.pos)),ende=ev.map(e=>zeitBei(f,e.pos+e.wert));
    const von=taktZeit(f.eintrag,f.takte[0]),bis=Math.min(taktZeit(f.eintrag,f.takte[1]+1),f.eintrag.dauer);
    return{t,ende,von,bis,dauer:rd(bis-von)}}
  /* Zählzeiten der Fassung in der Aufnahme: {t,stark,zahl} vom Anfang des ersten Takts bis zum Ende des letzten; gezählt nach der Taktangabe der Fassung
     (so zählt das Spiel mit der Taktangabe von heute „1 2 1 2“, wo die Partitur „1 2 3 4“ hat) */
  function zaehlzeitenPlan(f){
    const ti=taktInfo(f.takt),real=taktInfo(f.real).achtel,e=f.eintrag,l=[];
    const jeTakt=ti.zaehler*(real*f.skala/ti.achtel),bars=f.takte[1]-f.takte[0]+1,n=Math.round(bars*jeTakt);
    for(let k=0;k<n;k++){
      const r=k*(real/jeTakt),q=Math.floor(r/real+EPS),b=f.takte[0]+q,im=r-q*real;
      const t0=taktZeit(e,b),t1=taktZeit(e,b+1);
      l.push({t:rd(t0+(im/real)*(t1-t0)),zahl:(k%ti.zaehler)+1,stark:k%ti.zaehler===0})}
    return l}
  /* Wie weit liegen die gerechneten Einsätze von den Einsätzen der Aufnahme? Je Ton {i,ton,gerechnet,aufnahme,ms} (bei heute die Katalognoten gegen `melodie`,
     bei den anderen die Töne der Stimme an derselben Stelle im Takt; ein Ton ohne Gegenstück in der Aufnahme fehlt in der Liste) */
  function abweichung(f){
    const m=zeitMarken(f),ev=ereignisse(f.noten),e=f.eintrag,aus=[];
    if(f.art==='heute'){
      ev.forEach((x,k)=>{const a=e.melodie[k];if(a)aus.push({i:x.i,ton:x.ton,gerechnet:m.t[x.i],aufnahme:a.t,ms:rd((m.t[x.i]-a.t)*1000)})});return aus}
    const stimme=e.stimme||e.melodie,real=taktInfo(f.real).achtel;
    ev.filter(x=>!x.pause).forEach(x=>{
      const r=f.start.achtel+x.pos,k=Math.floor(r/real+EPS),im=(r-k*real)/2,b=f.start.takt+k;
      const hit=stimme.find(s=>s.takt===b&&Math.abs(s.zz-im)<.02);
      if(hit)aus.push({i:x.i,ton:x.ton,gerechnet:m.t[x.i],aufnahme:hit.t,ms:rd((m.t[x.i]-hit.t)*1000)})});
    return aus}

  /* ---------- Eintrag für den Kern des Notenspiels ---------- */
  /* Der Kern holt Zeiten aus ZEITEN[st.datei] (audio/stuecke/zeiten.json). Für eine Fassung ohne eigene Zeiten gibt es einen Eintrag nach dem Muster der Aufnahme
     (takte, zaehlzeiten, betont, tempo) mit der melodie der Fassung: je Ton {i,t,d,midi,takt,zz}. Der Schlüssel hängt „?f=<name>“ an den Pfad der Aufnahme: der Server ignoriert es.
     Rückgabe {schluessel, eintrag, katalog:{takt,noten}, kern (Ergebnis von kernForm), eigen}; ist kern.ok falsch, kann das Notenspiel die Fassung nicht zeichnen. */
  function kernEintrag(f,name){
    if(f.art==='heute')return{schluessel:f.aufnahme,eintrag:f.eintrag,katalog:{takt:f.takt,noten:f.noten},kern:{ok:true,noten:f.noten,vorlauf:0,schlecht:[],grund:''},eigen:false};
    const k=kernForm(f.noten);if(!k.ok)return{schluessel:null,eintrag:null,katalog:null,kern:k,eigen:true};
    const ev=ereignisse(f.noten),real=taktInfo(f.real).achtel,e=f.eintrag;
    const mel=k.index.map((idx,i)=>{
      const x=ev[idx],r=f.start.achtel+x.pos,kk=Math.floor(r/real+EPS),im=r-kk*real;
      const t=zeitBei(f,x.pos),d=rd(zeitBei(f,x.pos+k.noten[i][1])-t);
      return{i,t,d,midi:midiVon(x.ton),takt:f.start.takt+kk,zz:rd(im/2)}});
    const eintrag=Object.assign({},e,{melodie:mel,stimme:mel,erster_takt:f.takte[0],letzter_takt:Math.min(e.letzter_takt,f.takte[1])});
    return{schluessel:f.aufnahme+'?f='+name,eintrag,katalog:{takt:f.takt,noten:k.noten},kern:k,eigen:true}}

  /* Für das Schlagwerk (Triangel): Es spielt nur die Zählzeiten der Taktart, die Noten der Fassung zeichnet es nicht. Ein Eintrag mit einem einzigen langen Ton genügt dem Kern,
     damit Taktart, Länge und Aufnahme stimmen; so lässt sich auch eine Fassung zählen, die das Notenspiel sonst nicht zeichnen kann. */
  function schlagEintrag(f,name){
    const ev=ereignisse(f.noten),ton=ev.find(e=>!e.pause),real=taktInfo(f.real).achtel,e=f.eintrag,gesamt=summe(f.noten);
    const r=f.start.achtel+ton.pos,kk=Math.floor(r/real+EPS),t=zeitBei(f,ton.pos);
    const mel=[{i:0,t,d:rd(zeitBei(f,gesamt)-t),midi:midiVon(ton.ton),takt:f.start.takt+kk,zz:rd((r-kk*real)/2)}];
    return{schluessel:f.aufnahme+'?f='+name+'-schlag',eintrag:Object.assign({},e,{melodie:mel,stimme:mel,erster_takt:f.takte[0],letzter_takt:Math.min(e.letzter_takt,f.takte[1])}),
      katalog:{takt:f.takt,noten:[[ton.ton,rd(gesamt-ton.pos)]]},kern:{ok:true,noten:[[ton.ton,rd(gesamt-ton.pos)]],vorlauf:ton.pos,schlecht:[],grund:''},eigen:true}}

  /* ---------- Gerenderte Aufnahme einer vereinfachten Fassung (Beispiel) ---------- */
  /* Aus der Klangwerkstatt gerendert (werkstatt/fassungen/pruefen/notentext.js erzeugt den Notentext, klang/render.py das MP3); die Datei neben medien/ nennt ihre Taktzeiten. */
  const GERENDERT={'marsch/einfach':{datei:'medien/marsch-einfach-floete-1-8.mp3',zeiten:'medien/marsch-einfach-floete-1-8.json',instrument:'Flöte',
    nennung:'Flöte: VSCO 2 CE, Versilian Studios (Sam Gossner, Simon Dalzell), CC0; gerendert mit der Klangwerkstatt.'}};
  /* Ausschnitt der gerenderten Aufnahme für die Takte der Fassung: {offset, dauer} in Sekunden; null, wenn die Aufnahme die Takte nicht deckt */
  function gerendertAusschnitt(f,z){
    const t=z&&z.takte;if(!t)return null;
    const a=t.find(x=>x[0]===f.takte[0]),b=t.find(x=>x[0]===f.takte[1]+1)||(f.takte[1]===z.takte_bis?[f.takte[1]+1,z.dauer]:null);
    if(!a||!b||f.takte[1]>z.takte_bis)return null;
    return{offset:a[1],dauer:rd(b[1]-a[1])}}

  /* ---------- Die Stücke ---------- */
  /* plan: Empfehlung aus dem Plan zu den Takten (docs/arbeit/kern.md, Abschnitt Takte: A = auf die Partitur umstellen, B = vereinfachte Fassung samt passender Aufnahme,
     C = vereinfachtes Notenbild klar benannt und das Original getrennt hören); nach: die Wahl, die dem Plan entspricht; skala: um wie viel die Katalogwerte gegen die Partitur
     verdoppelt sind; regel: wie vereinfacht wird (null: keine vereinfachte Fassung). */
  const STUECKE=[
    {id:'marsch',name:'Marsch',katalog:'marsch',skala:1,regel:'zaehlzeit',plan:'C',nach:'beides',katalogTakt:'4/4',partiturTakt:'4/4',
      befund:'Die Taktart stimmt. Der Katalog schreibt aber nur ein Viertel je Zählzeit; im Original steht auf der Eins ein kurzer Ton mit Pause, auf der Zwei eine Triole (drei Töne), und im Orchester klingt es kurz abgesetzt.',
      empfehlung:'C: das vereinfachte Notenbild klar benennen, das Original als Hörbeispiel getrennt daneben.',
      einfachText:'Ein Ton je Zählzeit mit den Längen des Originals (kurzer Ton, Pause); die Triole wird zu einem Viertel. Jeder Ton steht an derselben Stelle wie in der Partitur. Das Notenspiel kennt keine Pausen zwischen Noten: dort zählt die Pause zur Note davor, es spielt dasselbe wie „heute“.'},
    {id:'rohrfloeten',name:'Tanz der Rohrflöten',katalog:'rohrfloeten',skala:2,regel:'achtelraster',plan:'A',nach:'original',katalogTakt:'2/2',partiturTakt:'2/4',
      befund:'Der Katalog schreibt 2/2 mit doppelten Werten: Aus Sechzehnteln werden Achtel, aus Zweiunddreißigsteln Sechzehntel. Taktart und Zählweise stimmen nicht mit der Partitur (2/4) überein.',
      empfehlung:'A: auf die Partitur umstellen (Werte halbieren, 2/4). Falls die Sechzehntel zu schwer sind: B, eine vereinfachte Aufnahme aus der Klangwerkstatt.',
      einfachText:'Von je zwei Sechzehnteln bleibt das erste, es wird ein Achtel; aus dem Lauf aus vier Zweiunddreißigsteln wird ein Achtel. Es entstehen keine neuen Töne, aber Töne fallen weg (aus d–cis–d–cis wird d–d).'},
    {id:'trepak',name:'Trepak',katalog:'trepak',skala:2,regel:'achtelraster',plan:'A',nach:'original',katalogTakt:'2/2',partiturTakt:'2/4',
      befund:'2/2 mit doppelten Werten statt 2/4: Aus Achteln werden Viertel, aus Sechzehnteln Achtel.',
      empfehlung:'A: auf die Partitur umstellen (Werte halbieren, 2/4).',
      einfachText:'Nur Achtel: Von je zwei Sechzehnteln bleibt das erste. (Der Plan sieht A vor; diese Fassung ist nur zum Vergleich da.)'},
    {id:'zuckerfee',name:'Tanz der Zuckerfee',katalog:'zuckerfee',skala:2,regel:'achtelraster',plan:'A',nach:'original',katalogTakt:'2/2',partiturTakt:'2/4',
      befund:'2/2 mit doppelten Werten statt 2/4. Der Katalog lässt die Pause am Anfang weg und fasst die drei Töne am Ende des zweiten Takts zu einem langen Ton zusammen.',
      empfehlung:'A: auf die Partitur umstellen (Werte halbieren, 2/4).',
      einfachText:'Nur Achtel und länger: Von je zwei Sechzehnteln bleibt das erste. (Der Plan sieht A vor; diese Fassung ist nur zum Vergleich da.)'},
    {id:'chinesisch',name:'Chinesischer Tanz',katalog:'chinesisch',skala:2,regel:'achtelraster',plan:'A',nach:'original',katalogTakt:'2/2',partiturTakt:'4/4',
      befund:'2/2 mit doppelten Werten statt 4/4: Ein Takt der Partitur sind im Katalog zwei Takte, gezählt wird „1 2 1 2“ statt „1 2 3 4“.',
      empfehlung:'A: auf die Partitur umstellen (Werte halbieren, 4/4, die Zahl der Takte halbiert sich).',
      einfachText:'In der längeren Fassung (bis Takt 12) kommen Triolen und Läufe dazu; dort vereinfacht dieselbe Regel (nur ganze Achtel).'},
    {id:'arabisch',name:'Arabischer Tanz',katalog:'arabisch',skala:2,regel:'achtelraster',plan:'A',nach:'original',katalogTakt:'3/4',partiturTakt:'3/8',
      befund:'3/4 mit doppelten Werten statt 3/8: Aus Achteln werden Viertel; gezählt wird „1 2 3“ in Vierteln statt in Achteln.',
      empfehlung:'A: auf die Partitur umstellen (Werte halbieren, 3/8).',
      einfachText:'Nur ganze Achtel: Das punktierte Achtel mit angehängtem Sechzehntel wird zu einem Viertel. (Der Plan sieht A vor; diese Fassung ist nur zum Vergleich da.)'},
    {id:'walzer',name:'Blumenwalzer',katalog:'walzer',skala:1,regel:null,plan:null,vergleich:true,nach:'original',katalogTakt:'3/4',partiturTakt:'3/4',
      befund:'Stimmt schon: Taktart und Werte sind die der Partitur; der Katalog fasst nur die Töne der Takte 39 und 40 zu langen Tönen zusammen.',
      empfehlung:'Keine Änderung nötig (Vergleich).',einfachText:''},
    {id:'ouverture',name:'Ouvertüre',katalog:'ouverture',skala:1,regel:null,plan:null,vergleich:true,nach:'original',katalogTakt:'2/4',partiturTakt:'2/4',
      befund:'Stimmt schon: Taktart und Zählweise sind die der Partitur; der Katalog schreibt die abgesetzten Töne (kurzer Ton, Pause) als ganze Viertel.',
      empfehlung:'Keine Änderung nötig (Vergleich).',einfachText:''}];
  const STUECK=Object.fromEntries(STUECKE.map(s=>[s.id,s]));

  /* ---------- Auswahl des Auftraggebers ---------- */
  const WAHL={original:'Original (A)',einfach:'vereinfacht (B)',beides:'beides (C): vereinfacht spielen, Original getrennt hören'};
  /* Adresse: ?w=marsch:beides,trepak:original */
  function wahlSchreiben(auswahl){return STUECKE.filter(s=>WAHL[auswahl[s.id]]).map(s=>s.id+':'+auswahl[s.id]).join(',')}
  function wahlLesen(text){
    const a={};String(text||'').split(',').forEach(x=>{const[s,w]=x.split(':');if(STUECK[s]&&WAHL[w])a[s]=w});return a}
  /* Text zum Weiterschicken */
  function wahlText(auswahl){
    const z=STUECKE.filter(s=>!s.vergleich).map(s=>{const w=auswahl[s.id];return `${s.name}: ${w?WAHL[w]:'noch nicht gewählt'} (Plan: ${s.plan})`});
    return 'Fassungen der Stücke, meine Auswahl:\n'+z.join('\n')}

  return{EPS,EINFACH,KERN_WERTE,STUECKE,STUECK,WAHL,taktInfo,midiVon,summe,ereignisse,toeneKlingend,wertName,zeilenTeilen,takteGruppen,taktZahl,zaehlBeschriftung,pausenFuellen,schneide,hinweiseDerAbschrift,vereinfache,kernForm,
    orchesterEintrag,katalogTakte,bauen,taktZeit,zeitBei,zeitMarken,zaehlzeitenPlan,abweichung,kernEintrag,schlagEintrag,GERENDERT,gerendertAusschnitt,wahlSchreiben,wahlLesen,wahlText,gueltigEinfach,imKern}})();
if(typeof module!=='undefined'&&module.exports)module.exports=Fassungen;else if(typeof window!=='undefined')window.Fassungen=Fassungen;
