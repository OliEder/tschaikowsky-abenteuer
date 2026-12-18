/* Spielstand mitnehmen und einfügen: ein Code zum Kopieren, vom Browser in die App auf dem Home-Bildschirm (eigener, leerer Speicher), auf ein anderes Gerät oder als Sicherung.
   Zwei Teile. Oben der reine Teil (SPIELSTAND, auch für Node: tests/spielstand.test.js): packe, entpacke, vorschau, markiere, schranke. Darunter die Seite unter „Info“ (spielstandKarte,
   Einhängestelle für app.js) und der Hinweis in der leeren App (spielstandHinweis). Kein Netz, keine fremde Anfrage.
   Form des Codes: NUSS1.<Form><Daten>.<Prüfsumme>. Form: z = JSON mit „deflate“ verdichtet (CompressionStream), r = JSON unverdichtet (Browser ohne Verdichtung). Daten: Base64 mit - und _ statt + und /,
   ohne Füllzeichen. Prüfsumme: CRC32 (acht Hexziffern) über Form und Daten, mit einer festen Kennung des Spiels vorweg.
   EHRLICH: Das ist KEIN Schloss. Die Prüfsumme erkennt Tippfehler, Abschneiden und beiläufiges Verändern; wer den Code dieser Seite liest, kann sie neu berechnen und einen Spielstand
   nach Belieben bauen. Der Schutz ist die Hürde (Info, Schranke für Erwachsene, nicht lesbar, Prüfsumme) und die dauerhafte Kennzeichnung „übernommen“, die ein Lehrer sieht.
   Gerätebindung: Mit geht nuss-v2 (das Objekt P der App samt P.welt) und nuss-werkstatt-takt (Bestwerte, Tempo, „erklärt“) OHNE das Einmessen (versatz: das gehört zum Gerät).
   Nicht mit gehen nuss-sw (Service Worker) und nuss-offline-frage (Frage zum Offline-Paket). Die Kennzeichnung liegt in P.uebernommen (Liste von Daten), neben P.welt:
   WELT.migriere und weltZustand lesen nur P.welt, die Kennzeichnung bleibt davon unberührt. */
const SPIELSTAND=(()=>{
  const KOPF='NUSS1.',VERSION=1,MAX_CODE=400000,MAX_DATEN=4000000,SALZ='nussknacker-spielstand-1|';
  const FEHLER={leer:'leer',fremd:'fremd',beschaedigt:'beschaedigt',zuNeu:'zu_neu',zuGross:'zu_gross'};
  const SCHLUESSEL={spiel:'nuss-v2',takt:'nuss-werkstatt-takt'};
  const einfach=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
  const kopie=o=>JSON.parse(JSON.stringify(o)); // Wert ohne Verweise; undefined-Felder fallen weg
  const GEFAHR=new Set(['__proto__','constructor','prototype']);
  const parse=s=>JSON.parse(s,(k,v)=>GEFAHR.has(k)?undefined:v); // beim Lesen aus fremdem Text: gefährliche Schlüssel entfernen

  let tabelle=null;
  function crc32(s){
    if(!tabelle){tabelle=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;tabelle[n]=c>>>0}}
    const b=new TextEncoder().encode(SALZ+s);let c=0xFFFFFFFF;for(const x of b)c=tabelle[(c^x)&255]^(c>>>8);
    return((c^0xFFFFFFFF)>>>0).toString(16).padStart(8,'0')}
  const zuB64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  const vonB64=t=>{const s=atob(t.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-t.length%4)%4)),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b};
  const kannVerdichten=()=>typeof CompressionStream==='function'&&typeof DecompressionStream==='function'&&typeof Blob==='function';
  async function strom(bytes,S,grenze){
    const r=new Blob([bytes]).stream().pipeThrough(new S('deflate')).getReader(),teile=[];let n=0;
    for(;;){const{done,value}=await r.read();if(done)break;n+=value.length;if(n>grenze){try{r.cancel()}catch(e){}throw new RangeError('zu groß')}teile.push(value)}
    const aus=new Uint8Array(n);let o=0;for(const t of teile){aus.set(t,o);o+=t.length}return aus}

  /* daten (Objekt) → Code. opt.verdichten:false erzwingt die unverdichtete Form. */
  async function packe(daten,opt={}){
    const bytes=new TextEncoder().encode(JSON.stringify(daten));
    let form='r',nutz=bytes;
    if(opt.verdichten!==false&&kannVerdichten()){try{nutz=await strom(bytes,CompressionStream,MAX_DATEN);form='z'}catch(e){nutz=bytes;form='r'}}
    const rumpf=form+zuB64(nutz);
    return KOPF+rumpf+'.'+crc32(rumpf)}

  const SAUBER=/[\s​-‍⁠﻿"'„“”‚‘’«»<>`]/g; // Leerzeichen, Umbrüche, Anführungszeichen, unsichtbare Zeichen: beim Einfügen entfernt
  function formOk(d){
    if(!einfach(d)||!einfach(d.p))return false;
    if(d.takt!==undefined&&!einfach(d.takt))return false;
    const p=d.p;
    if(p.st!==undefined&&!Number.isFinite(p.st))return false;
    if(p.done!==undefined&&!einfach(p.done))return false;
    if(p.welt!==undefined&&p.welt!==null&&!einfach(p.welt))return false;
    return true}
  /* Code (Text) → {ok:true,daten} oder {ok:false,fehler,text}. Nichts wird verändert. */
  async function entpacke(code){
    const aus=f=>({ok:false,fehler:f});
    if(typeof code!=='string')return aus(FEHLER.leer);
    const t=code.replace(SAUBER,'');
    if(!t)return aus(FEHLER.leer);
    const kopf=/^NUSS(\d+)\./.exec(t);
    if(!kopf)return aus(FEHLER.fremd);
    if(t.length>MAX_CODE)return aus(FEHLER.zuGross);
    if(+kopf[1]>VERSION)return aus(FEHLER.zuNeu);
    const m=/^NUSS1\.([rz])([A-Za-z0-9_-]*)\.([0-9a-f]{8})$/.exec(t);
    if(!m||m[3]!==crc32(m[1]+m[2]))return aus(FEHLER.beschaedigt);
    let daten;
    try{
      let b=vonB64(m[2]);
      if(m[1]==='z'){if(!kannVerdichten())return aus(FEHLER.beschaedigt);b=await strom(b,DecompressionStream,MAX_DATEN)}
      daten=parse(new TextDecoder('utf-8',{fatal:true}).decode(b))}
    catch(e){return e instanceof RangeError?aus(FEHLER.zuGross):aus(FEHLER.beschaedigt)}
    if(einfach(daten)&&Number.isFinite(daten.v)&&daten.v>VERSION)return aus(FEHLER.zuNeu);
    if(!formOk(daten))return aus(FEHLER.beschaedigt);
    return{ok:true,daten}}

  const ohneEinmessen=t=>{const k=einfach(t)?kopie(t):{};delete k.versatz;return k};
  /* Die Daten für den Code aus dem Objekt P der App und dem Speicher des Notenspiels; das Einmessen bleibt auf dem Gerät. */
  const fuerCode=(p,takt,jetzt=new Date())=>({v:VERSION,erstellt:jetzt.toISOString(),p:kopie(p),takt:ohneEinmessen(takt)});
  /* Aus den rohen Texten des Speichers (Schlüssel → Text): nur nuss-v2 und nuss-werkstatt-takt, nichts sonst. p ist null, wenn nuss-v2 fehlt. */
  function fuerGeraet(roh,jetzt){
    const lies=k=>{const s=roh&&roh[k];if(typeof s!=='string')return null;try{const o=parse(s);return einfach(o)?o:{}}catch(e){return{}}};
    return fuerCode(lies(SCHLUESSEL.spiel),lies(SCHLUESSEL.takt),jetzt)}

  const tag=d=>String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear();
  const DATUM=/^\d\d\.\d\d\.\d{4}$/;
  /* Kennzeichnung „übernommen“: Kopie von p mit dem heutigen Datum am Ende von p.uebernommen (höchstens zehn, nur gültige Daten bleiben). */
  function markiere(p,heute=new Date()){
    const k=einfach(p)?kopie(p):{},alt=Array.isArray(k.uebernommen)?k.uebernommen.filter(x=>typeof x==='string'&&DATUM.test(x)):[];
    k.uebernommen=[...alt,tag(heute)].slice(-10);return k}
  function uebernommenText(p){
    const l=einfach(p)&&Array.isArray(p.uebernommen)?p.uebernommen.filter(x=>typeof x==='string'&&DATUM.test(x)):[];
    if(!l.length)return'';
    return'Spielstand übernommen am '+(l.length===1?l[0]:l.slice(0,-1).join(', ')+' und '+l[l.length-1])}

  const FIGUR={maedchen:'Mädchen',junge:'Junge'};
  /* Was die Vorschau zeigt. akte: AKTE (raeume/akte.js), um den Akt aus dem Raum und den erledigten Orten zu bestimmen. */
  function vorschau(d,akte){
    const p=einfach(d&&d.p)?d.p:{},z=einfach(p.welt)?p.welt:null,A=Array.isArray(akte)?akte:[];
    const aktVon=r=>{const a=A.find(x=>Array.isArray(x.raeume)&&x.raeume.includes(r));return a?a.akt:0};
    let akt=0;
    if(z){akt=aktVon(z.raum);for(const k of Object.keys(einfach(z.erledigt)?z.erledigt:{}))akt=Math.max(akt,aktVon(k.split('.')[0]));if(!akt)akt=1}
    const flaggen=z&&einfach(z.flaggen)?z.flaggen:{},bl=z&&Array.isArray(z.blaetter)?z.blaetter.length:0;
    const e=d&&typeof d.erstellt==='string'?new Date(d.erstellt):null;
    const kap=einfach(p.done)?Object.keys(p.done).filter(k=>p.done[k]).length:0;
    return{leer:!z&&!kap&&!p.st,figur:z&&Object.prototype.hasOwnProperty.call(FIGUR,z.spieler)?FIGUR[z.spieler]:'',akt,
      blaetter:bl,blaetterGesamt:8,nussknacker:Object.keys(flaggen).filter(k=>k.startsWith('nuss:')&&flaggen[k]).length,kapitel:kap,
      erstellt:e&&!isNaN(e)?tag(e):'',uebernommen:uebernommenText(p)}}

  /* Die Schranke für Erwachsene: drei Rechenaufgaben, 12 bis 19 mal 12 bis 19, plus oder minus eine Zahl bis 99. Hält neugierige Kinder kurz auf, mehr nicht. */
  function schranke(zufall=Math.random){
    const zahl=(a,b)=>a+Math.floor(zufall()*(b-a+1));
    return[1,2,3].map(i=>{
      const a=zahl(12,19),b=zahl(12,19),c=zahl(11,99),minus=i===2,antwort=minus?a*b-c:a*b+c;
      return{frage:`Was ist ${a} × ${b} ${minus?'−':'+'} ${c}?`,antwort,stimmt:x=>typeof x==='string'&&/^\d{1,6}$/.test(x.trim())&&Number(x.trim())===antwort}})}

  return{packe,entpacke,vorschau,fuerCode,fuerGeraet,markiere,uebernommenText,schranke,FEHLER,KOPF,SCHLUESSEL,VERSION}
})();

/* ============ Die Seite unter „Info“ (nur im Browser) ============
   Benutzt aus app.js: $, esc, setHTML, P, save, draw, info, view. Läuft erst nach dem Laden aller Skripte. */
let spstOffen=false; // die Schranke ist für diese Sitzung gelöst (nur im Arbeitsspeicher)
const SPST_TEXTE={
  leer:'Hier steht noch kein Code. Füge den Code ein, den du mit „Spielstand mitnehmen“ kopiert hast.',
  fremd:'Das sieht nicht nach einem Code dieses Spiels aus. Er beginnt mit NUSS1. Kopiere ihn noch einmal vollständig.',
  beschaedigt:'Der Code ist nicht ganz heil. Vielleicht wurde er beim Kopieren abgeschnitten oder verändert. Dein Spielstand auf diesem Gerät ist unverändert.',
  zu_neu:'Dieser Code stammt aus einer neueren Version des Spiels. Lade das Spiel neu (oder aktualisiere es unter Info) und versuche es dann noch einmal. Dein Spielstand ist unverändert.',
  zu_gross:'Dieser Code ist zu lang für das Spiel. Dein Spielstand auf diesem Gerät ist unverändert.'};
const spstStand=()=>!SPIELSTAND.vorschau(SPIELSTAND.fuerCode(P,{})).leer;
const spstSpeicher=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const spstCodeHier=()=>SPIELSTAND.packe(SPIELSTAND.fuerGeraet({[SPIELSTAND.SCHLUESSEL.spiel]:JSON.stringify(P),[SPIELSTAND.SCHLUESSEL.takt]:spstSpeicher(SPIELSTAND.SCHLUESSEL.takt)}));
const spstAkte=()=>typeof AKTE!=='undefined'?AKTE:[];
function spstVorschauHtml(v){
  if(v.leer)return'<p class="note">Auf diesem Gerät gibt es noch keinen Spielstand.</p>';
  return`<dl class="spvor">${v.figur?`<dt>Figur</dt><dd>${esc(v.figur)}</dd>`:''}${v.akt?`<dt>Weit gekommen</dt><dd>Akt ${v.akt}</dd>`:''}<dt>Notenblätter</dt><dd>${v.blaetter} von ${v.blaetterGesamt}</dd><dt>Nussknacker</dt><dd>${v.nussknacker}</dd>${v.erstellt?`<dt>Erstellt am</dt><dd>${esc(v.erstellt)}</dd>`:''}</dl>${v.uebernommen?`<p class="note">${esc(v.uebernommen)}</p>`:''}`}

/* Einhängestelle für app.js (Info): die Karte mit dem Zugang, unter der ersten Karte der Seite */
function spielstandKarte(box){
  const ue=SPIELSTAND.uebernommenText(P),k=document.createElement('div');k.className='card';k.id='spst';
  setHTML(k,`<b>Spielstand mitnehmen (für Erwachsene)</b><p class="note">So lässt sich der Spielstand in die App auf dem Home-Bildschirm bringen, auf ein anderes Gerät oder als Sicherung aufheben: ein Code zum Kopieren und Einfügen.</p>${ue?`<p class="note" id="spue">${esc(ue)}</p>`:''}<button class="btn alt" id="spauf">Spielstand mitnehmen oder einfügen</button>`);
  const erste=box.querySelector('.card');if(erste)erste.after(k);else box.append(k);
  $('#spauf').onclick=()=>spstAuf()}
const spstAuf=()=>spstOffen?spstSeite():spstSchranke();

function spstSchranke(){
  const a=SPIELSTAND.schranke();
  setHTML($('#app'),`<div class="card spst"><button class="btn sm alt" id="spzu" type="button">← Zurück zu Info</button><b>Nur für Erwachsene</b><p class="note">Dieser Bereich ist für Erwachsene. Bitte löse diese drei Aufgaben. Das hält neugierige Kinder kurz auf.</p>
<form id="spform" novalidate>${a.map((x,i)=>`<label for="spa${i}">${esc(x.frage)}</label><input id="spa${i}" inputmode="numeric" autocomplete="off" enterkeyhint="${i===2?'go':'next'}" type="text">`).join('')}<button class="btn" type="submit">Prüfen</button></form><p id="spfehl" role="alert" class="note"></p></div>`);
  $('#spzu').onclick=()=>info();
  $('#spform').onsubmit=e=>{e.preventDefault();
    if(a.every((x,i)=>x.stimmt($('#spa'+i).value))){spstOffen=true;spstSeite();return}
    spstSchranke();$('#spfehl').textContent='Das stimmt nicht ganz. Hier sind neue Aufgaben.';$('#spa0').focus()};
  $('#spa0').focus()}

/* Zwischenablage: Schreiben mit navigator.clipboard, sonst steht der Code ausgewählt in einem Textfeld */
async function spstKopiere(code,feld,meldung,text){
  try{await navigator.clipboard.writeText(code);meldung.textContent=text;feld.hidden=true;return true}
  catch(e){feld.hidden=false;feld.value=code;feld.focus();feld.select();meldung.textContent='Das Kopieren ging nicht von selbst. Der Code steht markiert im Feld: Wähle im Menü des Geräts „Kopieren“.';return false}}

async function spstSeite(){
  const v=SPIELSTAND.vorschau(SPIELSTAND.fuerCode(P,{}),spstAkte()),hat=!v.leer;
  setHTML($('#app'),`<div class="card spst"><button class="btn sm alt" id="spzu" type="button">← Zurück zu Info</button><b>Spielstand mitnehmen und einfügen</b></div>
<div class="card spst" id="spmit"><b>Mitnehmen</b><p class="note">Das ist auf diesem Gerät gespeichert:</p>${spstVorschauHtml(v)}${hat?`<button class="btn" id="spkop" type="button">Code kopieren</button><label for="spcode" class="spl" id="spcodel" hidden>Code (markiert, zum Kopieren)</label><textarea id="spcode" readonly hidden rows="5" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>`:'<p>Spiele zuerst ein Stück weiter, dann gibt es etwas zum Mitnehmen.</p>'}<p id="spmsg" role="status"></p></div>
<div class="card spst" id="spein"><b>Einfügen</b><p class="note">Füge hier den Code ein, den du auf dem anderen Gerät mit „Code kopieren“ kopiert hast.</p><label for="spin">Code einfügen</label><textarea id="spin" rows="5" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="NUSS1.…"></textarea>${navigator.clipboard&&navigator.clipboard.readText?'<button class="btn alt" id="spzwi" type="button">Aus der Zwischenablage einfügen</button>':''}<button class="btn" id="sppruef" type="button">Code prüfen</button><div id="spvor" role="status" aria-live="polite"></div></div>`);
  $('#spzu').onclick=()=>info();
  const feld=$('#spcode'),msg=$('#spmsg');
  if(hat){
    let code='';try{code=await spstCodeHier()}catch(e){}
    $('#spkop').onclick=async()=>{
      const ok=await spstKopiere(code,feld,msg,'Kopiert. Öffne jetzt das Spiel dort, wo es weitergehen soll, und füge den Code unter Info ein.');
      $('#spcodel').hidden=feld.hidden}}
  const pruefe=()=>spstPruefe($('#spin').value);
  $('#sppruef').onclick=pruefe;
  $('#spin').addEventListener('paste',()=>setTimeout(pruefe,0));
  const zw=$('#spzwi');if(zw)zw.onclick=async()=>{try{$('#spin').value=await navigator.clipboard.readText();pruefe()}catch(e){$('#spvor').textContent='Der Browser lässt das Einfügen nicht zu. Halte im Feld den Finger gedrückt (oder drücke Strg+V) und wähle „Einfügen“.'}}}

async function spstPruefe(text){
  const vor=$('#spvor'),zeig=(t,alarm)=>{setHTML(vor,`<p class="spfehl"${alarm?' role="alert"':''}>${esc(t)}</p>`)};
  const r=await SPIELSTAND.entpacke(text);
  if(!r.ok)return zeig(SPST_TEXTE[r.fehler]||SPST_TEXTE.beschaedigt,true);
  /* der Spielstand der Welt muss die Prüfung des normalen Starts bestehen (weltZustand: Form, Raum, Gegenstände) */
  if(typeof weltZustand==='function'&&r.daten.p.welt){const alt=P.welt;P.welt=r.daten.p.welt;let ok;try{ok=weltZustand()}finally{P.welt=alt}if(!ok)return zeig(SPST_TEXTE.beschaedigt,true)}
  const v=SPIELSTAND.vorschau(r.daten,spstAkte()),hier=spstStand();
  if(v.leer)return zeig('In diesem Code steckt noch kein Spielstand. Es gibt nichts zu übernehmen.',true);
  setHTML(vor,`<div class="fb"><b>Das steckt im Code:</b>${spstVorschauHtml(v)}<p><b>${hier?'Das ersetzt den Spielstand auf diesem Gerät.':'Auf diesem Gerät gibt es noch keinen Spielstand.'}</b> Möchtest du ihn übernehmen?</p>${hier?'<button class="btn alt" id="spvorher" type="button">Vorher den jetzigen Stand kopieren</button><label for="spcode2" class="spl" id="spcode2l" hidden>Jetziger Stand (markiert, zum Kopieren)</label><textarea id="spcode2" readonly hidden rows="4" spellcheck="false"></textarea>':''}<button class="btn" id="spja" type="button">Ja, Spielstand übernehmen</button><button class="btn alt" id="spnein" type="button">Abbrechen</button><p id="spmsg2" role="status"></p></div>`);
  const ja=$('#spja');ja.focus();
  const vorher=$('#spvorher');if(vorher)vorher.onclick=async()=>{let code='';try{code=await spstCodeHier()}catch(e){}
    await spstKopiere(code,$('#spcode2'),$('#spmsg2'),'Kopiert. Hebe den Code zum Beispiel in einer Notiz auf.');$('#spcode2l').hidden=$('#spcode2').hidden};
  $('#spnein').onclick=()=>{setHTML(vor,'');$('#spin').focus()};
  ja.onclick=()=>spstUebernimm(r.daten)}

/* Erst geprüft (oben), dann in einem Schritt geschrieben; schlägt das Schreiben fehl, wird der alte Stand wiederhergestellt. Das Einmessen des Notenspiels bleibt das des Geräts. */
function spstSchreibe(daten){
  const S=SPIELSTAND.SCHLUESSEL,alt={[S.spiel]:spstSpeicher(S.spiel),[S.takt]:spstSpeicher(S.takt)};
  let eigenes;try{eigenes=JSON.parse(alt[S.takt]||'{}').versatz}catch(e){}
  const p=SPIELSTAND.markiere(daten.p),takt=SPIELSTAND.fuerCode({},daten.takt).takt;
  if(Number.isFinite(eigenes))takt.versatz=eigenes;
  try{localStorage.setItem(S.spiel,JSON.stringify(p));localStorage.setItem(S.takt,JSON.stringify(takt));return p}
  catch(e){for(const k of Object.keys(alt)){try{if(alt[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,alt[k])}catch(x){}}return null}}
function spstUebernimm(daten){
  const p=spstSchreibe(daten);
  if(!p){setHTML($('#spvor'),`<p class="spfehl" role="alert">${esc('Das Speichern hat nicht geklappt, vielleicht ist der Speicher voll. Dein Spielstand auf diesem Gerät ist unverändert.')}</p>`);return}
  for(const k of Object.keys(P))delete P[k];
  Object.assign(P,{st:0,done:{},open:false,mute:false,auto:true,slow:false},p);save();
  setHTML($('#app'),`<div class="card spst"><b>Übernommen. Viel Spaß beim Weiterspielen!</b><p class="note" role="status">${esc(SPIELSTAND.uebernommenText(P))}</p><button class="btn" id="spstart" type="button">Zur Startseite</button></div>`);
  $('#spstart').onclick=()=>{view='map';draw()};$('#spstart').focus();scrollTo(0,0)}

/* Kennzeichnung im Schlussbild und unter Info (ansicht/ende.js ruft sie) */
const uebernommenText=()=>SPIELSTAND.uebernommenText(P);

/* Hinweis auf der Startseite: nur in der App vom Home-Bildschirm und nur, solange es noch keinen Spielstand gibt (einmal, wegklickbar) */
function spielstandHinweis(){
  const alsApp=typeof matchMedia==='function'&&matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if(!alsApp||P.appHinweis||P.welt||P.st||Object.keys(P.done||{}).length)return;
  const k=document.createElement('div');k.className='card spst';k.id='sphinweis';
  setHTML(k,`<b>Schon im Browser gespielt?</b><p class="note">Ein Erwachsener kann den Spielstand unter Info herüberholen.</p><button class="btn" id="spinfo" type="button">Zu Info</button><button class="btn alt" id="spweg" type="button">Nein danke</button>`);
  const start=$('#weltgo'),anker=start&&start.closest('.card');if(anker)anker.after(k);else $('#app').prepend(k);
  $('#spinfo').onclick=()=>{view='info';draw()};
  $('#spweg').onclick=()=>{P.appHinweis=true;save();k.remove()}}
if(typeof module!=='undefined')module.exports=SPIELSTAND;
