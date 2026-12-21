"use strict";
/* Befehl „abnahme“: erzeugt eine Abnahmeseite (eine HTML-Datei, nicht im Git, in vertonung-arbeit/abnahme/) für einen Akt oder Raum:
   je Zeile in der Reihenfolge des Spiels Kennung, Sprecher mit Bild, angezeigter Text, Sprechfassung, Befund, Player je Kandidat (bei Zählsätzen mindestens zwei),
   Wahl „diese nehmen“ / „neu erzeugen“ mit Grund; Filter; „alle eines Raums nacheinander anhören“; Entscheidungen im Speicher des Browsers und als JSON kopierbar.
   Die Seite baut ihr DOM nur mit createElement und textContent, fragt nichts im Netz an und bittet Suchmaschinen, sie zu übergehen. */
const fs=require('fs'),path=require('path');
const L=require('./liste.js'),Bz=require('./besetzung.js'),V=require('./verlauf.js');
const{stelle,tag,liesJson}=require('./gemeinsam.js');
const{urteileUmschreiben}=require('./umschreiben.js');

const rel=(von,nach)=>path.relative(von,nach).split(path.sep).join('/');

function daten(p,opt,pfadAbnahme){
  const a=L.aufbauen(p,opt),dirHtml=path.dirname(pfadAbnahme),verlauf=V.lies(p);
  const zu=(o,datei)=>rel(dirHtml,path.join(o,datei));
  const bilder=rel(dirHtml,path.join(p.wurzel,'img','fig'));
  const zeilen=a.zeilen.map(z=>{
    const e=Bz.eintrag(a.b,z.sprecher)||{},kands=[];
    for(const k of (a.inv.kandidaten.get(z.hash)||[]).sort((x,y)=>x.k-y.k)){
      const pr=k.pruefung||null,veraltet=k.sprechfassung!==z.sprechfassung,tk=((verlauf.saetze[z.hash]||{}).takes||[]).find(t=>t.kandidat===z.hash+'-'+k.k)||null;
      kands.push({urteil:tk&&tk.urteil||null,urteilGrund:tk&&tk.grund||null,urteilDatum:tk&&tk.datum||null,outtake:!!(tk&&tk.outtake),sprechfassung:k.sprechfassung!==z.text?k.sprechfassung:null,id:z.hash+'-'+k.k,datei:zu(p.kandidaten,k.datei),dauer:k.dauer,befund:veraltet?'veraltet':pr?pr.befund:'ungeprüft',
        gruende:veraltet?['Sprechfassung seitdem geändert']:pr?pr.gruende:[],mitschrift:pr&&pr.mitschrift||null,wpm:pr?pr.woerterJeMinute:null,lufs:pr?pr.lufs:null,zaehlen:pr&&pr.zaehlen||null})}
    return{hash:z.hash,kennungen:z.kennungen,raum:z.raum,akt:z.akt,sprecher:z.sprecher,rolle:e.rolle||z.sprecher,bild:e.bild?bilder+'/'+e.bild+'.webp':null,
      text:z.text,sprechfassung:z.sprechfassung!==z.text?z.sprechfassung:null,stand:z.stand,standGruende:z.standGruende,befunde:z.fassung.befunde,zaehlsatz:z.fassung.zaehlsatz,
      aktuell:a.inv.vo.has(z.hash)?zu(p.vo,z.hash+'.mp3'):null,kandidaten:kands,
      eingebaut:(a.inv.jeHash.get(z.hash)||{}).kandidat||null,abgenommenAm:(a.inv.jeHash.get(z.hash)||{}).abgenommen||null,
      auffaellig:z.fassung.befunde.length>0||kands.some(k=>k.befund==='auffällig')}});
  /* Zuordnung alt → Sprecher → neu für die Zeilen dieser Seite (mit allen Sprechern, die den alten Schlüssel teilten), damit die Seite gespeicherte Urteile umschreiben kann */
  const zuordnung=liesJson(path.join(p.doku,'umstellung-2026-12-21.json'),{umstellung:[]}).umstellung||[],neuHier=new Set(zeilen.map(z=>z.hash)),altHier=new Set(zuordnung.filter(x=>neuHier.has(x.neu)).map(x=>x.alt)),umstellung={};
  for(const x of zuordnung)if(altHier.has(x.alt)){(umstellung[x.alt]||(umstellung[x.alt]={}))[x.sprecher]=x.neu}
  return{zeilen,umstellung,sprecher:[...new Set(zeilen.map(z=>z.sprecher))],raeume:[...new Set(zeilen.map(z=>z.raum))]}}

const SEITE=`<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow, noarchive">
<title>Aufnahmen abnehmen · Tschaikowsky-Abenteuer</title>
<style>
:root{color-scheme:light dark;--bg:#fbfaf7;--fg:#222;--mut:#5f5f5f;--lin:#e2ddd2;--acc:#7a2d1e;--kart:#fff;--gut:#2e7d4f;--warn:#a85a00;--neu:#7a2d1e}
@media (prefers-color-scheme:dark){:root{--bg:#15171b;--fg:#e8e6e1;--mut:#a7adb4;--lin:#30343b;--acc:#ffb199;--kart:#1c1f24;--gut:#6fcf97;--warn:#f0b35c;--neu:#ffb199}}
*{box-sizing:border-box}html{touch-action:manipulation}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:76rem;margin:0 auto;padding:1rem 1rem 6rem}
h1{font-size:1.5rem;margin:.6rem 0 .2rem}p{color:var(--mut);margin:.2rem 0}
.werkzeug{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--lin);padding:.5rem 0;display:flex;gap:.6rem;flex-wrap:wrap;align-items:center}
.werkzeug label{display:flex;gap:.3rem;align-items:center;font-size:.95rem}
select,button,textarea,input[type=text]{font:inherit;color:inherit}
select,input[type=text]{border:1px solid var(--lin);border-radius:8px;padding:.25rem .4rem;background:var(--kart)}
button{padding:.4rem .8rem;border-radius:8px;border:1px solid var(--acc);background:var(--acc);color:#fff;cursor:pointer}
@media (prefers-color-scheme:dark){button{color:#15171b}}
button.alt{background:transparent;color:var(--acc)}
.zeilen{display:grid;gap:.7rem;margin-top:.8rem}
.zeile{background:var(--kart);border:1px solid var(--lin);border-radius:12px;padding:.7rem;display:grid;grid-template-columns:5.5rem 1fr;gap:.8rem}
.zeile.nehmen{border:2px solid var(--gut)}.zeile.neu{border:2px solid var(--neu)}.zeile.auffaellig{border-left:6px solid var(--warn)}
.zeile img{width:5.5rem;height:8rem;object-fit:contain;background:#d9d3c5;border-radius:8px}
.kopf{display:flex;flex-wrap:wrap;gap:.2rem .7rem;align-items:baseline}.kopf b{font-size:1.05rem}
.klein{font-size:.85rem;color:var(--mut)}.text{font-size:1.1rem;margin:.25rem 0}
.fassung{font:14px/1.4 ui-monospace,Menlo,monospace;background:color-mix(in srgb,var(--acc) 7%,transparent);border-radius:6px;padding:.3rem .5rem;margin:.2rem 0;white-space:pre-wrap}
.befund{color:var(--warn);font-size:.9rem;margin:.1rem 0}
.marke{display:inline-block;font-size:.8rem;border-radius:999px;padding:.05rem .6rem;border:1px solid var(--lin)}
.marke.abgenommen{background:var(--gut);border-color:var(--gut);color:#fff}.marke.eingebaut{border-color:var(--warn);color:var(--warn)}
.kand{display:block;border:1px solid var(--lin);border-radius:8px;padding:.3rem .5rem;margin:.35rem 0}
.kand:has(input:checked){border-color:var(--gut);background:color-mix(in srgb,var(--gut) 8%,transparent)}
.hoer{margin-top:.25rem;padding:.2rem .7rem}.hoer.laeuft{background:var(--gut);border-color:var(--gut)}
.unten audio{height:2rem;flex:1;min-width:14rem}
.leer{color:var(--mut);font-style:italic}
.wahl{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-top:.4rem}.wahl input[type=text]{flex:1;min-width:12rem}
.unten{position:fixed;left:0;right:0;bottom:0;background:var(--bg);border-top:1px solid var(--lin);padding:.5rem 1rem;display:flex;gap:.6rem;flex-wrap:wrap;align-items:center}
textarea{width:100%;min-height:8rem;font:13px/1.4 ui-monospace,Menlo,monospace;border:1px solid var(--lin);border-radius:8px;padding:.5rem;background:var(--kart)}
@media (max-width:640px){.zeile{grid-template-columns:1fr}.zeile img{width:4rem;height:6rem}}
</style></head>
<body><main>
<h1 id="titel"></h1>
<p id="unter"></p>
<div class="werkzeug">
 <label>Sprecher <select id="fSprecher"></select></label>
 <label>Raum <select id="fRaum"></select></label>
 <label><input type="checkbox" id="fAuffaellig"> nur Auffällige</label>
 <label><input type="checkbox" id="fOffen"> nur noch nicht Abgenommene</label>
 <label><input type="checkbox" id="fKand"> nur mit Aufnahme</label>
 <button id="alle">Alle sichtbaren nacheinander anhören</button><button class="alt" id="stopp">Stopp</button>
 <span class="klein" id="stand"></span>
</div>
<div class="zeilen" id="zeilen"></div>
<h2>Entscheidungen</h2>
<p>Die Auswahl liegt nur im Speicher dieses Browsers. Kopiere sie als Text und gib sie dem Werkzeug: <code>npm run vertonung -- uebernehmen --entscheidungen datei.json</code></p>
<textarea id="json" readonly aria-label="Entscheidungen als JSON"></textarea>
</main>
<div class="unten"><audio id="spieler" controls preload="none" aria-label="Gemeinsamer Player"></audio><button id="kopieren">Entscheidungen kopieren</button><button class="alt" id="loeschen">Alle Entscheidungen löschen</button><span class="klein" id="zaehler"></span></div>
<script type="application/json" id="daten">__DATEN__</script>
<script>
"use strict";
const D=JSON.parse(document.getElementById('daten').textContent);
const SCHLUESSEL='nuss-vertonung-'+D.name;
const el=(tag,eig={},...kinder)=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(eig)){if(k==='text')e.textContent=v;else if(k==='class')e.className=v;else e.setAttribute(k,v)}e.append(...kinder);return e};
let ent={};try{ent=JSON.parse(localStorage.getItem(SCHLUESSEL)||'{}')}catch(e){ent={}}
const merke=()=>{try{localStorage.setItem(SCHLUESSEL,JSON.stringify(ent))}catch(e){}};
/* Umstellung vom 21.12.2026: Urteile, die unter dem alten Schlüssel (Prüfzahl nur aus dem Text) gespeichert sind, werden einmal auf den neuen (Sprecher und Text) umgeschrieben */
__UMSCHREIBEN__
{const u=urteileUmschreiben(ent,D.umstellung||{});if(u.anders){ent=u.ent;merke()}}
/* Aufräumen: Ein „neu erzeugen“ aus einer früheren Runde ist erledigt, wenn der Take damit schon verworfen wurde und ein jüngerer da ist; Urteile zu Sätzen, die es nicht mehr gibt, fallen weg */
{const nr=id=>+String(id).split('-')[1]||0,je=new Map(D.zeilen.map(z=>[z.hash,z]));let anders=false;
 for(const[h,e]of Object.entries(ent)){const z=je.get(h);
  if(!z){delete ent[h];anders=true;continue}
  if(e.urteil!=='neu')continue;
  const alt=z.kandidaten.filter(k=>k.urteil==='verworfen'&&k.urteilGrund===String(e.grund||'').trim()).map(k=>nr(k.id));
  if(alt.length&&z.kandidaten.some(k=>nr(k.id)>Math.max(...alt))){delete ent[h];anders=true}}
 if(anders)merke()}
document.getElementById('titel').textContent='Aufnahmen abnehmen: '+D.titel;
document.getElementById('unter').textContent=D.zeilen.length+' Sätze in der Reihenfolge des Spiels. Erzeugt am '+D.erstellt+'. Pro Satz eine Aufnahme wählen („diese nehmen“, das ist die Abnahme) oder „neu erzeugen“ mit Grund. „Eingebaut“ heißt: Die Aufnahme läuft schon im Spiel, du hast sie aber noch nicht abgenommen.';
const sel=(id,werte,alle)=>{const s=document.getElementById(id);s.append(el('option',{value:'',text:alle}));for(const w of werte)s.append(el('option',{value:w,text:w}));s.addEventListener('change',zeige)};
sel('fSprecher',D.sprecher,'alle');sel('fRaum',D.raeume,'alle');
for(const id of['fAuffaellig','fOffen','fKand'])document.getElementById(id).addEventListener('change',zeige);
const sichtbar=z=>{
  if(document.getElementById('fSprecher').value&&z.sprecher!==document.getElementById('fSprecher').value)return false;
  if(document.getElementById('fRaum').value&&z.raum!==document.getElementById('fRaum').value)return false;
  if(document.getElementById('fAuffaellig').checked&&!z.auffaellig)return false;
  if(document.getElementById('fOffen').checked&&(z.stand==='abgenommen'||(ent[z.hash]&&ent[z.hash].urteil)))return false;
  if(document.getElementById('fKand').checked&&!z.kandidaten.length)return false;
  return true};
/* Ein gemeinsamer Player statt eines Audio-Elements je Aufnahme: Hunderte Player auf einer Seite lasten den Browser aus. */
const spieler=document.getElementById('spieler');
const hoer=(hash,k,src)=>el('button',{class:'alt hoer',type:'button','data-z':hash,'data-k':k,'data-src':src,text:'▶ anhören'});
function spiele(b){for(const x of document.querySelectorAll('.hoer.laeuft'))x.classList.remove('laeuft');b.classList.add('laeuft');spieler.src=b.dataset.src;return spieler.play()}
function zeile(z){
  const e=ent[z.hash]||{},wurzel=el('div',{class:'zeile'+(z.auffaellig?' auffaellig':'')+(e.urteil?' '+e.urteil:''),id:'z-'+z.hash});
  const rechts=el('div');
  const bildBox=z.bild?el('img',{src:z.bild,alt:z.rolle,loading:'lazy'}):el('div');
  rechts.append(el('div',{class:'kopf'},el('b',{text:z.rolle}),el('span',{class:'klein',text:z.kennungen.join(', ')}),el('span',{class:'klein',text:'Raum '+z.raum+' · Akt '+z.akt}),el('span',{class:'marke '+z.stand,text:z.stand==='abgenommen'?'✓ abgenommen'+(z.abgenommenAm?' am '+z.abgenommenAm:''):z.stand==='eingebaut'?'im Spiel eingebaut, noch nicht abgenommen':z.stand==='vorläufig'?'vorläufig: Platzhalter, lokal erzeugt':z.stand}),z.zaehlsatz?el('span',{class:'befund',text:'Zählsatz: zwei Aufnahmen zur Wahl'}):el('span')));
  rechts.append(el('div',{class:'text',text:z.text}));
  if(z.sprechfassung)rechts.append(el('div',{class:'fassung',text:z.sprechfassung}));
  for(const b of z.befunde)rechts.append(el('div',{class:'befund',text:'Sprechfassung: '+b}));
  for(const g of z.standGruende)if(z.stand==='veraltet')rechts.append(el('div',{class:'befund',text:'Veraltet: '+g}));
  if(z.aktuell){rechts.append(el('div',{class:'klein',text:'Aufnahme in audio/vo (heutiger Stand):'}),hoer(z.hash,'aktuell',z.aktuell))}
  if(!z.kandidaten.length)rechts.append(el('div',{class:'leer',text:'Noch kein Kandidat.'}));
  for(const k of z.kandidaten){
    const radio=el('input',{type:'radio',name:'k-'+z.hash,value:k.id});radio.checked=e.kandidat===k.id;
    radio.addEventListener('change',()=>{ent[z.hash]=Object.assign({},ent[z.hash],{urteil:'nehmen',kandidat:k.id,sprecher:z.sprecher,kennung:z.kennungen[0]});merke();markiere(z)});
    const kopf=el('div',{},radio,' ',el('b',{text:'Aufnahme '+k.id.split('-')[1]+(z.eingebaut===k.id?' (im Spiel)':'')}),el('span',{class:'klein',text:'  '+(k.dauer||'?')+' s'+(k.wpm?' · '+k.wpm+' W/min':'')+(k.lufs!==null&&k.lufs!==undefined?' · '+k.lufs+' LUFS':'')+' · '+k.befund}));
    const box=el('label',{class:'kand'},kopf);
    for(const g of k.gruende)box.append(el('div',{class:'befund',text:g}));
    if(k.zaehlen)box.append(el('div',{class:'klein',text:'Zählen: Abstände '+(k.zaehlen.abstaende||[]).join(', ')+' s, Eins '+(k.zaehlen.einsLauterDb===null?'?':k.zaehlen.einsLauterDb+' dB')+' lauter'}));
    if(k.mitschrift)box.append(el('div',{class:'klein',text:'Mitschrift: '+k.mitschrift}));
    if(k.sprechfassung&&k.sprechfassung!==z.sprechfassung)box.append(el('div',{class:'klein',text:'Sprechfassung dieses Takes: '+k.sprechfassung}));
    if(k.urteil)box.append(el('div',{class:k.urteil==='verworfen'?'befund':'klein',text:'Verlauf: '+k.urteil+(k.urteilDatum?' am '+k.urteilDatum:'')+(k.urteilGrund?' („'+k.urteilGrund+'“)':'')}));
    const aus=el('input',{type:'checkbox','aria-label':'Outtake'});aus.checked=k.outtake||((e.outtake||[]).includes(k.id));aus.disabled=k.outtake;
    aus.addEventListener('change',()=>{const jetzt=ent[z.hash]=Object.assign({},ent[z.hash],{sprecher:z.sprecher,kennung:z.kennungen[0]});const s=new Set(jetzt.outtake||[]);if(aus.checked)s.add(k.id);else s.delete(k.id);jetzt.outtake=[...s];if(!jetzt.outtake.length)delete jetzt.outtake;merke();zaehle()});
    box.append(el('div',{class:'klein'},aus,k.outtake?' als Outtake für den Bonus vorgemerkt':' als Outtake für den Bonus vormerken'));
    box.append(hoer(z.hash,k.id,k.datei));
    rechts.append(box)}
  const grund=el('input',{type:'text',placeholder:'Grund (bei „neu erzeugen“ nötig)',value:e.grund||'','aria-label':'Grund'});
  grund.addEventListener('input',()=>{ent[z.hash]=Object.assign({},ent[z.hash],{grund:grund.value,sprecher:z.sprecher,kennung:z.kennungen[0]});merke();zaehle()});
  const neu=el('button',{class:'alt',type:'button',text:'neu erzeugen'});
  neu.addEventListener('click',()=>{ent[z.hash]=Object.assign({},ent[z.hash],{urteil:'neu',grund:grund.value,sprecher:z.sprecher,kennung:z.kennungen[0]});delete ent[z.hash].kandidat;merke();markiere(z);for(const r of wurzel.querySelectorAll('input[type=radio]'))r.checked=false});
  const weg=el('button',{class:'alt',type:'button',text:'zurücksetzen'});
  weg.addEventListener('click',()=>{delete ent[z.hash];merke();wurzel.replaceWith(zeile(z));zaehle()});
  rechts.append(el('div',{class:'wahl'},neu,grund,weg));
  wurzel.append(bildBox,rechts);return wurzel}
function markiere(z){const w=document.getElementById('z-'+z.hash),e=ent[z.hash]||{};w.classList.remove('nehmen','neu');if(e.urteil)w.classList.add(e.urteil);zaehle()}
function zaehle(){
  const n=Object.values(ent).filter(x=>x.urteil==='nehmen').length,m=Object.values(ent).filter(x=>x.urteil==='neu').length;
  document.getElementById('zaehler').textContent=n+' genommen, '+m+' neu erzeugen, '+(D.zeilen.length-n-m)+' offen';
  document.getElementById('json').value=JSON.stringify({version:1,seite:D.name,erstellt:D.erstellt,entscheidungen:ent},null,1)}
function zeige(){
  const box=document.getElementById('zeilen');box.replaceChildren();
  const liste=D.zeilen.filter(sichtbar);
  for(const z of liste)box.append(zeile(z));
  const je=s=>D.zeilen.filter(z=>z.stand===s).length;
  document.getElementById('stand').textContent=liste.length+' von '+D.zeilen.length+' sichtbar · Stand beim Erzeugen der Seite: '+je('abgenommen')+' abgenommen, '+je('eingebaut')+' eingebaut und noch nicht abgenommen, '+(D.zeilen.length-je('abgenommen')-je('eingebaut'))+' ohne Aufnahme im Spiel';
  zaehle()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.hoer');if(!b)return;e.preventDefault();reihe=null;spieler.onended=null;spiele(b).catch(()=>{})});
let reihe=null;
document.getElementById('alle').addEventListener('click',()=>{
  const liste=D.zeilen.filter(sichtbar).map(z=>{const e=ent[z.hash],k=(e&&e.kandidat)||(z.kandidaten[0]&&z.kandidaten[0].id)||'aktuell';return[...document.querySelectorAll('.hoer')].find(a=>a.dataset.z===z.hash&&a.dataset.k===k)}).filter(Boolean);let i=0;
  const weiter=()=>{if(reihe!==weiter||i>=liste.length){reihe=null;spieler.onended=null;return}const b=liste[i++];spieler.onended=weiter;b.scrollIntoView({block:'center',behavior:'smooth'});spiele(b).catch(weiter)};
  reihe=weiter;weiter()});
document.getElementById('stopp').addEventListener('click',()=>{reihe=null;spieler.onended=null;spieler.pause()});
document.getElementById('kopieren').addEventListener('click',()=>{const t=document.getElementById('json');t.select();try{navigator.clipboard.writeText(t.value)}catch(e){document.execCommand('copy')}});
document.getElementById('loeschen').addEventListener('click',()=>{if(confirm('Alle Entscheidungen dieser Seite löschen?')){ent={};merke();zeige()}});
zeige();
</script>
</body></html>
`;

function schreibe(p,opt,args){
  const name=args.name||(opt.raum?'raum-'+opt.raum:opt.akt!==undefined?'akt'+opt.akt:'alle')+(opt.sprecher?'-'+opt.sprecher:'');
  const datei=path.join(p.abnahme,name+'.html');
  stelle(p.abnahme);
  const d=daten(p,opt,datei);
  const titel=(opt.raum?'Raum '+opt.raum:opt.akt!==undefined?(opt.akt===0?'übergreifende Sätze':'Akt '+opt.akt):'alle Sätze')+(opt.sprecher?', Sprecher '+opt.sprecher:'');
  const nutz={name,titel,erstellt:tag(),zeilen:d.zeilen,umstellung:d.umstellung,sprecher:d.sprecher,raeume:d.raeume};
  const json=JSON.stringify(nutz).replace(/</g,'\\u003c').split(String.fromCharCode(0x2028)).join('\\u2028').split(String.fromCharCode(0x2029)).join('\\u2029');
  fs.writeFileSync(datei,SEITE.replace('__UMSCHREIBEN__',()=>urteileUmschreiben.toString()).replace('__DATEN__',()=>json));
  const mit=d.zeilen.filter(z=>z.kandidaten.length).length;
  console.log('Abnahmeseite geschrieben: '+datei);
  console.log(d.zeilen.length+' Sätze, davon '+mit+' mit Kandidat. Öffnen über einen lokalen Server im Ordner '+p.wurzel+' (python3 -m http.server <Port>), Pfad /'+rel(p.wurzel,datei)+(rel(p.wurzel,datei).startsWith('..')?' (liegt außerhalb des Projekts: --arbeit weglassen oder einen Ordner im Projekt nehmen, damit die Bilder gefunden werden)':''));
  return{datei,zeilen:d.zeilen.length}}

module.exports={schreibe,daten};
