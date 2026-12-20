"use strict";
/* Offline: Service Worker anmelden, Zustand zeigen, Musikpaket auf Wunsch laden.
   Einhängepunkt für app.js: offlineKarte(container) hängt eine Karte an die Seite „Info".
   Auf localhost wird der Service Worker nur mit ?sw=1 an der Adresse angemeldet, sonst zeigt der Browser beim Entwickeln alte Dateien.
   OFF.status gehört allein dem Grundpaket; das Musikpaket hat OFF.musik, OFF.musikLaedt und OFF.mn/OFF.mvon. */
const OFF={status:'pruefe',n:0,von:0,paket:null,musik:'keine',fehler:'',neuGeladen:false,neueVersion:false,musikLaedt:false,mn:0,mvon:0};
const OFF_MUSIK='nuss-musik';
const offLokal=()=>['localhost','127.0.0.1'].includes(location.hostname);
const offMoeglich=()=>typeof navigator!=='undefined'&&'serviceWorker' in navigator&&typeof caches!=='undefined'&&(location.protocol==='https:'||offLokal());
const offMB=b=>(b/1e6).toFixed(1).replace('.',',')+' MB';
const offMusikText=()=>'Wird geladen: '+OFF.mn+' von '+OFF.mvon+' …';

/* rein: Zustand aus der Paketliste und der Anzahl Dateien im Speicher (Grundpaket: Liste plus paket.json) */
function zustandAus(paket,grundN,musikN){
  const grund=grundN>=paket.grund.length+1?'bereit':'unvollstaendig';
  const musik=!paket.musik.length?'keine':musikN>=paket.musik.length?'bereit':musikN>0?'teilweise':'nicht';
  return{grund,musik}}

function offText(){
  switch(OFF.status){
    case 'bereit':return 'Bereit ohne Internet ✓ ('+offMB(OFF.paket.bytes.grund)+' im Speicher)'+(OFF.neueVersion?' Eine neue Version ist geladen und wird beim nächsten Start aktiv.':'');
    case 'laedt':return 'Wird geladen: '+OFF.n+' von '+OFF.von+' Dateien …';
    case 'unvollstaendig':return 'Noch nicht vollständig im Speicher. Mit Internet auf „Jetzt laden" tippen.';
    case 'fehler':return 'Das Laden hat nicht geklappt. Bitte später mit Internet noch einmal versuchen.';
    case 'aus':return 'Hier ist das Speichern für offline ausgeschaltet (Entwicklung). Mit ?sw=1 an der Adresse einschalten.';
    case 'nicht-moeglich':return 'Dieser Zugang erlaubt kein Spielen ohne Internet. Es braucht eine https-Adresse.';
    default:return 'Prüfe …'}}

/* Speicher "name" mit den Dateien der Liste füllen; was schon darin liegt, wird übersprungen */
async function offLaden(name,liste,fortschritt){
  const c=await caches.open(name);let n=0;
  for(const f of liste){
    if(!(await c.match(f))){const r=await fetch(f,{cache:'reload'});if(!r.ok||r.redirected)throw new Error(f+' ('+(r.redirected?'umgeleitet':r.status)+')');await c.put(f,r)}
    n++;fortschritt(n,liste.length)}}

/* Musikpaket laden (Info-Knopf und Frage); ein zweiter Lauf wird verhindert, ein Abbruch lässt OFF.status unberührt */
function offMusikStart(){
  if(OFF.musikLaedt||!OFF.paket)return;
  OFF.musikLaedt=true;OFF.mn=0;OFF.mvon=OFF.paket.musik.length;offZeigen();
  offLaden(OFF_MUSIK,OFF.paket.musik,(n,von)=>{
    OFF.mn=n;OFF.mvon=von;
    const b=document.getElementById('offmlade');if(b)b.textContent=offMusikText()})
    .catch(()=>{}).then(()=>{OFF.musikLaedt=false;offPruefen()})}

/* "Jetzt laden": die Seite füllt den Speicher selbst; ist noch kein Service Worker angemeldet, wird er danach angemeldet */
async function offNeuLaden(){
  OFF.status='laedt';OFF.n=0;OFF.von=0;OFF.neuGeladen=true;offZeigen();
  try{
    const p=await (await fetch('paket.json',{cache:'no-store'})).json();OFF.paket=p;
    await offLaden('nuss-grund-'+p.version,[...p.grund,'paket.json'],(n,von)=>{OFF.n=n;OFF.von=von;offZeigen()});
    if(!(await navigator.serviceWorker.getRegistration())){await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready}
  }catch(e){OFF.status='fehler';OFF.fehler=String(e);offZeigen();return}
  offPruefen()}

function offKnoepfe(box){
  const p=OFF.paket,h=[];
  if(OFF.status==='unvollstaendig'||OFF.status==='fehler')h.push('<button class="btn alt" id="offneu">Jetzt laden</button>');
  if(p&&p.musik.length&&OFF.status==='bereit'){
    if(OFF.musik==='bereit'&&!OFF.musikLaedt)h.push('<div class="note">Die ganzen Stücke sind im Speicher.</div><button class="btn alt" id="offmweg">Ganze Stücke löschen</button>');
    else{
      const hinweis=OFF.musik==='teilweise'&&!OFF.musikLaedt?'Nicht ganz geladen, bitte noch einmal versuchen.':`Die ganzen Stücke (${offMB(p.bytes.musik)}) sind nicht im Speicher. Ohne sie spielt das Konzert nur Ausschnitte.`;
      h.push(`<div class="note">${hinweis}</div><button class="btn alt" id="offmlade">${OFF.musikLaedt?offMusikText():`Ganze Stücke laden (${offMB(p.bytes.musik)}, am besten mit WLAN)`}</button>`)}}
  setHTML(box,h.join(''));
  const neu=document.getElementById('offneu'),lade=document.getElementById('offmlade'),weg=document.getElementById('offmweg');
  if(neu)neu.onclick=offNeuLaden;
  if(lade){lade.onclick=offMusikStart;if(OFF.musikLaedt)lade.disabled=true}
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
  if(!p||!p.musik.length||OFF.status!=='bereit'||OFF.musik==='bereit'||OFF.musikLaedt||typeof setHTML!=='function')return;
  try{if(localStorage.getItem('nuss-offline-frage'))return;localStorage.setItem('nuss-offline-frage','1')}catch(e){return}
  const ov=document.createElement('div');
  ov.className='ov2';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Ganze Stücke laden?');
  setHTML(ov,`<div class="mbox"><div class="q">🎼 Ganze Stücke laden?</div><p>Damit du die Musik auch ohne Internet ganz hören kannst, müssen ${offMB(p.bytes.musik)} geladen werden. Am besten mit WLAN.</p><button class="btn" id="offja">Ja, jetzt laden</button><button class="btn alt" id="offspaeter">Später (unter „Info")</button></div>`);
  document.body.appendChild(ov);
  document.getElementById('offspaeter').onclick=()=>ov.remove();
  document.getElementById('offja').onclick=()=>{ov.remove();offMusikStart()}}

/* Anzahl Dateien in einem Speicher; legt keinen leeren Speicher an */
const offAnzahl=async name=>(await caches.has(name))?(await (await caches.open(name)).keys()).length:0;

async function offPruefen(){
  try{
    const p=await (await fetch('paket.json')).json();OFF.paket=p;
    const z=zustandAus(p,await offAnzahl('nuss-grund-'+p.version),await offAnzahl(OFF_MUSIK));
    OFF.status=z.grund;OFF.musik=z.musik;
  }catch(e){OFF.status='unvollstaendig'}
  offZeigen();offFrage()}

/* Update: Wartet eine fertig geladene neue Fassung, bietet die Seite an, sofort zu wechseln (updateBereit in app.js zeigt den Hinweis).
   Beim allerersten Laden (noch keine Fassung aktiv) gibt es nichts zu melden. */
let offWartend=null;
function offUpdateMelden(reg){
  if(!reg||!reg.waiting||!navigator.serviceWorker.controller)return;
  offWartend=reg.waiting;OFF.neueVersion=true;if(typeof updateBereit==='function')updateBereit()}
function offUpdateJetzt(){
  let neu=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!neu){neu=true;location.reload()}});
  if(offWartend)offWartend.postMessage({typ:'jetzt'});else location.reload()}
function offUpdateBeobachten(reg){
  offUpdateMelden(reg);
  reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed')offUpdateMelden(reg)})});
  /* kommt die Seite wieder nach vorn (iPad, lange offener Reiter), nach einer neuen Fassung sehen */
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{})})}

function offStart(){
  if(!offMoeglich()){OFF.status='nicht-moeglich';return}
  const mit=/[?&]sw=1\b/.test(location.search);
  if(offLokal()){
    try{if(mit)localStorage.setItem('nuss-sw','1');if(localStorage.getItem('nuss-sw')!=='1'){OFF.status='aus';return}}catch(e){OFF.status='aus';return}}
  /* Ist schon ein Service Worker aktiv (controller), ist das ein Update im Hintergrund: keine Anzeige, nur am Ende der Hinweis */
  navigator.serviceWorker.addEventListener('message',e=>{
    const m=e.data||{},update=!!navigator.serviceWorker.controller;
    if(m.typ==='grund'){
      if(update){if(m.n===m.von){OFF.neueVersion=true;offPruefen()}}
      else{OFF.status='laedt';OFF.n=m.n;OFF.von=m.von;OFF.neuGeladen=true;offZeigen();if(m.n===m.von)offPruefen()}}
    if(m.typ==='fehler'&&!update){OFF.status='fehler';OFF.fehler=m.text;offZeigen()}});
  navigator.serviceWorker.register('sw.js').then(reg=>{reg.update().catch(()=>{});offUpdateBeobachten(reg);return navigator.serviceWorker.ready}).then(offPruefen)
    .catch(e=>{OFF.status='fehler';OFF.fehler=String(e);offZeigen()})}

/* Versteckt: fünfmal schnell (innerhalb von drei Sekunden) auf die Zeile „Fassung“ der Seite „Info“ tippen lädt alle gespeicherten Dateien neu.
   Gedacht für getauschte Bilder und Aufnahmen, auch in der installierten App, die keine Adresszeile und keine Browser-Einstellungen hat. Der Spielstand bleibt.
   rein: offZaehler() liefert eine Funktion, die je Tipp die Zeit bekommt und beim fünften Tipp in drei Sekunden true meldet. */
const offZaehler=(anzahl=5,frist=3000)=>{let z=[];return jetzt=>{z=z.filter(t=>jetzt-t<frist);z.push(jetzt);if(z.length<anzahl)return false;z=[];return true}};
async function offAllesNeu(){
  if(navigator.onLine===false){alert('Ohne Internet geht das nicht: Die Dateien müssten neu geladen werden.');return}
  if(!confirm('Alle gespeicherten Dateien des Spiels neu laden? Dein Spielstand bleibt erhalten.'))return;
  /* HEAD geht am Service Worker vorbei (der bedient nur GET): So ist sicher, dass der Server erreichbar ist, bevor etwas gelöscht wird */
  try{const r=await fetch('paket.json',{method:'HEAD',cache:'no-store'});if(!r.ok)throw new Error(String(r.status))}
  catch(e){alert('Der Server ist gerade nicht erreichbar. Es wurde nichts gelöscht.');return}
  try{for(const k of await caches.keys())if(k.startsWith('nuss-'))await caches.delete(k)}catch(e){}
  try{for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister()}catch(e){}
  location.reload()}

/* Einhängepunkt für app.js: Karte auf der Seite „Info" */
function offlineKarte(box){
  addHTML(box,'<div class="card" id="offkarte"><b>📴 Ohne Internet spielen</b><div class="note" id="offtext"></div><div id="offknoepfe"></div></div>');
  const vers=document.getElementById('vers');
  if(vers){const tipp=offZaehler();vers.addEventListener('click',()=>{if(tipp(Date.now()))offAllesNeu()})}
  offZeigen()}

if(typeof document!=='undefined')offStart();
if(typeof module!=='undefined')module.exports={zustandAus,offZaehler};
