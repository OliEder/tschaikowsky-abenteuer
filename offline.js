"use strict";
/* Offline: Service Worker anmelden, Zustand zeigen, Musikpaket auf Wunsch laden.
   Einhängepunkt für app.js: offlineKarte(container) hängt eine Karte an die Seite „Info".
   Auf localhost wird der Service Worker nur mit ?sw=1 an der Adresse angemeldet, sonst zeigt der Browser beim Entwickeln alte Dateien. */
const OFF={status:'pruefe',n:0,von:0,paket:null,musik:'keine',fehler:''};
const OFF_MUSIK='nuss-musik';
const offLokal=()=>['localhost','127.0.0.1'].includes(location.hostname);
const offMoeglich=()=>typeof navigator!=='undefined'&&'serviceWorker' in navigator&&typeof caches!=='undefined'&&(location.protocol==='https:'||offLokal());
const offMB=b=>(b/1e6).toFixed(1).replace('.',',')+' MB';

/* rein: Zustand aus der Paketliste und der Anzahl Dateien im Speicher (Grundpaket: Liste plus paket.json) */
function zustandAus(paket,grundN,musikN){
  const grund=grundN>=paket.grund.length+1?'bereit':'unvollstaendig';
  const musik=!paket.musik.length?'keine':musikN>=paket.musik.length?'bereit':musikN>0?'teilweise':'nicht';
  return{grund,musik}}

function offText(){
  switch(OFF.status){
    case 'bereit':return 'Bereit ohne Internet ✓ ('+offMB(OFF.paket.bytes.grund)+' im Speicher)';
    case 'laedt':return 'Wird geladen: '+OFF.n+' von '+OFF.von+' Dateien …';
    case 'unvollstaendig':return 'Noch nicht vollständig im Speicher. Mit Internet auf „Jetzt laden" tippen.';
    case 'fehler':return 'Das Laden hat nicht geklappt. Bitte später mit Internet noch einmal versuchen.';
    case 'aus':return 'Hier ist das Speichern für offline ausgeschaltet (Entwicklung). Mit ?sw=1 an der Adresse einschalten.';
    case 'nicht-moeglich':return 'Dieser Zugang erlaubt kein Spielen ohne Internet. Es braucht eine https-Adresse.';
    default:return 'Prüfe …'}}

async function offMusikLaden(fortschritt){
  const c=await caches.open(OFF_MUSIK),L=OFF.paket.musik;let n=0;
  for(const f of L){
    if(!(await c.match(f))){const r=await fetch(f,{cache:'reload'});if(!r.ok)throw new Error(f+' ('+r.status+')');await c.put(f,r)}
    n++;fortschritt(n,L.length)}}

function offKnoepfe(box){
  const p=OFF.paket,h=[];
  if(OFF.status==='unvollstaendig'||OFF.status==='fehler')h.push('<button class="btn alt" id="offneu">Jetzt laden</button>');
  if(p&&p.musik.length&&OFF.status==='bereit'){
    if(OFF.musik==='bereit')h.push('<div class="note">Die ganzen Stücke sind im Speicher.</div><button class="btn alt" id="offmweg">Ganze Stücke löschen</button>');
    else h.push(`<div class="note">Die ganzen Stücke (${offMB(p.bytes.musik)}) sind nicht im Speicher. Ohne sie spielt das Konzert nur Ausschnitte.</div><button class="btn alt" id="offmlade">Ganze Stücke laden (${offMB(p.bytes.musik)}, am besten mit WLAN)</button>`)}
  setHTML(box,h.join(''));
  const neu=document.getElementById('offneu'),lade=document.getElementById('offmlade'),weg=document.getElementById('offmweg');
  if(neu)neu.onclick=async()=>{
    OFF.status='laedt';OFF.n=0;OFF.von=0;offZeigen();
    const r=await navigator.serviceWorker.getRegistration();if(r)await r.unregister();
    await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;offPruefen()};
  if(lade)lade.onclick=()=>{
    lade.disabled=true;
    offMusikLaden((n,von)=>{lade.textContent='Wird geladen: '+n+' von '+von+' …'}).then(offPruefen).catch(()=>{OFF.status='fehler';offZeigen()})};
  if(weg)weg.onclick=()=>caches.delete(OFF_MUSIK).then(offPruefen)}

function offZeigen(){
  const t=document.getElementById('offtext');if(t)t.textContent=offText();
  const k=document.getElementById('offknoepfe');if(k&&typeof setHTML==='function')offKnoepfe(k);
  /* kleine Anzeige unten links: nur beim Laden und kurz danach */
  let b=document.getElementById('offbar');
  if(OFF.status==='laedt'||OFF.status==='bereit'&&OFF.neuGeladen){
    if(!b){b=document.createElement('div');b.id='offbar';b.setAttribute('role','status');
      b.style.cssText='position:fixed;left:8px;bottom:8px;z-index:30;background:#22346e;color:#f4f1e8;border:2px solid #f2c14e;border-radius:999px;padding:4px 12px;font-size:14px;pointer-events:none';
      document.body.appendChild(b)}
    b.textContent=OFF.status==='bereit'?'Bereit ohne Internet ✓':'Lade für offline … '+OFF.n+' / '+OFF.von;
    if(OFF.status==='bereit')setTimeout(()=>{const x=document.getElementById('offbar');if(x)x.remove();OFF.neuGeladen=false},3000)}
  else if(b)b.remove()}

/* Einmalige Frage nach den ganzen Stücken, sobald das Grundpaket bereit ist */
function offFrage(){
  const p=OFF.paket;
  if(!p||!p.musik.length||OFF.status!=='bereit'||OFF.musik==='bereit'||typeof setHTML!=='function')return;
  try{if(localStorage.getItem('nuss-offline-frage'))return;localStorage.setItem('nuss-offline-frage','1')}catch(e){return}
  const ov=document.createElement('div');
  ov.className='ov2';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Ganze Stücke laden?');
  setHTML(ov,`<div class="mbox"><div class="q">🎼 Ganze Stücke laden?</div><p>Damit du die Musik auch ohne Internet ganz hören kannst, müssen ${offMB(p.bytes.musik)} geladen werden. Am besten mit WLAN.</p><button class="btn" id="offja">Ja, jetzt laden</button><button class="btn alt" id="offspaeter">Später (unter „Info")</button></div>`);
  document.body.appendChild(ov);
  document.getElementById('offspaeter').onclick=()=>ov.remove();
  document.getElementById('offja').onclick=()=>{ov.remove();offMusikLaden(()=>{}).then(offPruefen).catch(()=>{OFF.status='fehler';offZeigen()})}}

async function offPruefen(){
  try{
    const p=await (await fetch('paket.json')).json();OFF.paket=p;
    const g=await caches.open('nuss-grund-'+p.version),m=await caches.open(OFF_MUSIK);
    const z=zustandAus(p,(await g.keys()).length,(await m.keys()).length);
    OFF.status=z.grund;OFF.musik=z.musik;
  }catch(e){OFF.status='unvollstaendig'}
  offZeigen();offFrage()}

function offStart(){
  if(!offMoeglich()){OFF.status='nicht-moeglich';return}
  const mit=/[?&]sw=1\b/.test(location.search);
  if(offLokal()){
    try{if(mit)localStorage.setItem('nuss-sw','1');if(localStorage.getItem('nuss-sw')!=='1'){OFF.status='aus';return}}catch(e){OFF.status='aus';return}}
  navigator.serviceWorker.addEventListener('message',e=>{
    const m=e.data||{};
    if(m.typ==='grund'){OFF.status='laedt';OFF.n=m.n;OFF.von=m.von;OFF.neuGeladen=true;offZeigen()}
    if(m.typ==='fehler'){OFF.status='fehler';OFF.fehler=m.text;offZeigen()}});
  navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(offPruefen)
    .catch(e=>{OFF.status='fehler';OFF.fehler=String(e);offZeigen()})}

/* Einhängepunkt für app.js: Karte auf der Seite „Info" */
function offlineKarte(box){
  addHTML(box,'<div class="card" id="offkarte"><b>📴 Ohne Internet spielen</b><div class="note" id="offtext"></div><div id="offknoepfe"></div></div>');
  offZeigen()}

if(typeof document!=='undefined')offStart();
if(typeof module!=='undefined')module.exports={zustandAus};
