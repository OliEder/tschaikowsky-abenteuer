# Spielwelt, Strang offline: Paket, Service Worker, Musikpaket

> **Umsetzungsstand:** Dieser Plan wurde am 13. und 14.12.2026 mit Subagenten ausgeführt. Der Code in den Blöcken ist die erste Fassung. Nach Prüfungen wurde er gehärtet und erweitert (Randfälle, Fehlermeldungen, Tests). Maßgeblich ist der Code im Repository; den Verlauf zeigt `git log` der Stränge. Abweichungen und Zahlen: Abschnitt „Umsetzungsstand" in `2026-12-13-spielwelt-00-uebersicht.md`.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Das Spiel ohne Internet spielbar machen: ein Grundpaket wird beim ersten Besuch automatisch gespeichert, ganze Stücke kommen als Musikpaket erst nach einer Frage.

**Architecture:** `tools/paket.js` erzeugt `paket.json` (Dateilisten, Größen) und trägt eine Inhaltsversion in `sw.js` ein. `sw.js` legt das Grundpaket beim Installieren in den Speicher und bedient danach alles von dort, auch Teilantworten (Range) für Audio. `offline.js` meldet den Service Worker an, zeigt den Zustand unter „Info" und lädt das Musikpaket auf Wunsch. Einhängepunkt ist `offlineKarte(container)`. Verträge: `2026-12-13-spielwelt-00-uebersicht.md`.

**Tech Stack:** Service Worker, Cache API, Node (`node:fs`, `node:crypto`), `node:test`, Playwright.

**Dateien (Strang offline):** `tools/paket.js`, `sw.js`, `offline.js`, `paket.json`, `tests/paket.test.js`, `tests/offline.test.js`, `tests/e2e/offline.spec.js`, `docs/arbeit/offline.md`.

---

### Aufgabe O0: Arbeitsordner

- [ ] **Schritt 1: Arbeitsordner und Branch anlegen**

```sh
cd "$(git rev-parse --path-format=absolute --git-common-dir)/.."
git worktree add .worktrees/offline -b strang/offline design/spielwelt
cd .worktrees/offline && npm install
npm test
```
Erwartet: `OK: 171 Texte vertont, alle Dateien vorhanden` und `# tests 0`. Existiert `.worktrees/offline` schon, arbeitest du darin weiter und überspringst diese Aufgabe.

### Aufgabe O1: Paketliste und Version

**Dateien:** Create `tests/paket.test.js`, `tools/paket.js`.

- [ ] **Schritt 1: Tests schreiben**

Sie bauen in einem Wegwerf-Ordner ein kleines Projekt und prüfen: ganze Stücke gehören nicht ins Grundpaket, versteckte Dateien fehlen, die Version folgt dem Inhalt, `paket.json` und `sw.js` werden geschrieben und als veraltet erkannt.

Datei `tests/paket.test.js`:

```js
/* Tests für tools/paket.js: Dateilisten, Version, paket.json und die Versionszeile in sw.js. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const{baue,schreibe,aktuell}=require('../tools/paket.js');

function werkstatt(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'paket-'));
  const datei=(rel,inhalt)=>{fs.mkdirSync(path.dirname(path.join(root,rel)),{recursive:true});fs.writeFileSync(path.join(root,rel),inhalt)};
  for(const f of['index.html','app.js','data.js'])datei(f,'x');
  datei('sw.js',"const VERSION='dev';\n// Rest\n");
  datei('audio/vo/a.mp3','aaaa');datei('audio/nk/marsch.mp3','mm');datei('audio/nk/ganz/marsch.mp3','MMMMMM');
  datei('img/szene0.jpg','jj');datei('img/fig/pip.webp','pp');datei('img/.DS_Store','müll');
  return{root,datei}}

test('baue: Grundpaket ohne ganze Stücke und ohne versteckte Dateien, Musikpaket getrennt',()=>{
  const{root}=werkstatt(),p=baue(root);
  assert.deepEqual(p.grund,['index.html','app.js','data.js','audio/vo/a.mp3','audio/nk/marsch.mp3','img/fig/pip.webp','img/szene0.jpg']);
  assert.deepEqual(p.musik,['audio/nk/ganz/marsch.mp3']);
  assert.equal(p.bytes.musik,6);
});

test('baue: Version ändert sich mit dem Inhalt, nicht ohne',()=>{
  const{root,datei}=werkstatt(),v1=baue(root).version;
  assert.equal(baue(root).version,v1);
  datei('audio/vo/a.mp3','verändert');
  assert.notEqual(baue(root).version,v1);
});

test('schreibe: paket.json und Versionszeile in sw.js, danach aktuell; Änderung macht es veraltet',()=>{
  const{root,datei}=werkstatt();
  assert.equal(aktuell(root),false);
  const p=schreibe(root);
  assert.equal(aktuell(root),true);
  assert.ok(fs.readFileSync(path.join(root,'sw.js'),'utf8').startsWith(`const VERSION='${p.version}';\n// Rest`));
  datei('img/szene0.jpg','neu');
  assert.equal(aktuell(root),false);
  schreibe(root);assert.equal(aktuell(root),true);
});

test('schreibe: sw.js ohne Versionszeile ist ein Fehler',()=>{
  const{root,datei}=werkstatt();datei('sw.js','// keine Zeile\n');
  assert.throws(()=>schreibe(root),/VERSION/);
});
```

- [ ] **Schritt 2: Test laufen lassen, er muss fehlschlagen**

Run: `node --test tests/paket.test.js`
Erwartet: `# fail 1`, Fehler `Cannot find module '../tools/paket.js'`.

- [ ] **Schritt 3: Skript schreiben**

Datei `tools/paket.js`:

```js
#!/usr/bin/env node
/* Erzeugt paket.json (Dateilisten und Größen von Grund- und Musikpaket) und trägt die Version in sw.js ein.
   Aufruf: node tools/paket.js            schreibt paket.json und sw.js
           node tools/paket.js --pruefen  prüft nur, ob beides zum Ordnerinhalt passt (Exit 1 sonst)
   Nach jeder Änderung an Code, Bildern oder Aufnahmen neu ausführen. Nach einem Merge nie von Hand auflösen, sondern neu erzeugen. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');

const WURZEL=['index.html','app.js','data.js','raeume.js','welt.js','ansicht.js','offline.js','welt.css'];
const ORDNER=['audio/vo','audio/instr','audio/nk','img'];
const MUSIK='audio/nk/ganz'; // gehört zum Musikpaket, nicht zum Grundpaket

function dateien(root,ordner){
  const aus=[];
  const gehe=d=>{
    for(const e of fs.readdirSync(path.join(root,d),{withFileTypes:true})){
      const rel=d+'/'+e.name;
      if(e.isDirectory()){if(rel!==MUSIK)gehe(rel)}
      else if(!e.name.startsWith('.'))aus.push(rel)}};
  if(fs.existsSync(path.join(root,ordner)))gehe(ordner);
  return aus.sort()}

function baue(root){
  const grund=[...WURZEL.filter(f=>fs.existsSync(path.join(root,f))),...ORDNER.flatMap(o=>dateien(root,o))];
  const musik=dateien(root,MUSIK);
  const hash=crypto.createHash('sha1'),bytes=l=>l.reduce((s,f)=>s+fs.statSync(path.join(root,f)).size,0);
  for(const f of[...grund,...musik]){hash.update(f);hash.update(fs.readFileSync(path.join(root,f)))}
  return{version:hash.digest('hex').slice(0,12),grund,musik,bytes:{grund:bytes(grund),musik:bytes(musik)}}}

const text=p=>JSON.stringify(p,null,1)+'\n';
const versionsZeile=v=>`const VERSION='${v}';`;

function schreibe(root){
  const p=baue(root);
  fs.writeFileSync(path.join(root,'paket.json'),text(p));
  const sw=path.join(root,'sw.js'),s=fs.readFileSync(sw,'utf8');
  if(!/^const VERSION='[^']*';/m.test(s))throw new Error('sw.js: Zeile "const VERSION=\'…\';" fehlt');
  fs.writeFileSync(sw,s.replace(/^const VERSION='[^']*';/m,versionsZeile(p.version)));
  return p}

function aktuell(root){
  const p=baue(root),datei=path.join(root,'paket.json');
  return fs.existsSync(datei)&&fs.readFileSync(datei,'utf8')===text(p)
    &&fs.readFileSync(path.join(root,'sw.js'),'utf8').includes(versionsZeile(p.version))}

if(require.main===module){
  const root=path.join(__dirname,'..');
  if(process.argv.includes('--pruefen')){
    const ok=aktuell(root);
    console.log(ok?'paket.json und sw.js sind aktuell':'veraltet: node tools/paket.js ausführen');
    process.exit(ok?0:1)}
  const p=schreibe(root),mb=b=>(b/1e6).toFixed(1);
  console.log(`Version ${p.version}: Grundpaket ${p.grund.length} Dateien (${mb(p.bytes.grund)} MB), Musikpaket ${p.musik.length} Dateien (${mb(p.bytes.musik)} MB)`)}
module.exports={baue,schreibe,aktuell};
```

- [ ] **Schritt 4: Test laufen lassen**

Run: `node --test tests/paket.test.js`
Erwartet: `# tests 4`, `# pass 4`, `# fail 0`.

- [ ] **Schritt 5: Commit**

```sh
git add tools/paket.js tests/paket.test.js
git commit -m "offline: Paketliste und Version (tools/paket.js) mit Tests"
```

### Aufgabe O2: Service Worker und Seite

**Dateien:** Create `tests/offline.test.js`, `sw.js`. Replace `offline.js` (bisher leeres Gerüst).

- [ ] **Schritt 1: Test für die Zustandsfunktion schreiben**

Datei `tests/offline.test.js`:

```js
/* Test der reinen Zustandsfunktion aus offline.js. */
const test=require('node:test'),assert=require('node:assert/strict');
const{zustandAus}=require('../offline.js');

test('zustandAus: Grundpaket und Musikpaket',()=>{
  const p={grund:['a','b'],musik:['m1','m2']};
  assert.deepEqual(zustandAus(p,3,2),{grund:'bereit',musik:'bereit'});
  assert.deepEqual(zustandAus(p,2,1),{grund:'unvollstaendig',musik:'teilweise'});
  assert.deepEqual(zustandAus(p,3,0),{grund:'bereit',musik:'nicht'});
  assert.deepEqual(zustandAus({grund:['a'],musik:[]},2,0),{grund:'bereit',musik:'keine'});
});
```

- [ ] **Schritt 2: Test laufen lassen, er muss fehlschlagen**

Run: `node --test tests/offline.test.js`
Erwartet: `# fail 1`, Fehler `TypeError: zustandAus is not a function`.

- [ ] **Schritt 3: Service Worker schreiben**

Er installiert das Grundpaket Datei für Datei (Fortschritt per Nachricht an die Seite), löscht beim Aktivieren alte Pakete, ignoriert `?v=` beim Abgleich und schneidet Teilantworten für Audio aus dem Speicher. Die erste Zeile (`const VERSION='dev';`) ersetzt `tools/paket.js` später durch die Inhaltsversion; ändere sie nie von Hand.

Datei `sw.js`:

```js
const VERSION='dev';
/* Service Worker: legt das Grundpaket beim Installieren in den Speicher und bedient danach alles von dort.
   Das Musikpaket (Speicher "nuss-musik") füllt die Seite selbst (offline.js). Die Zeile VERSION trägt tools/paket.js ein. */
const GRUND='nuss-grund-'+VERSION,MUSIK='nuss-musik';
const melden=async m=>{for(const c of await self.clients.matchAll({includeUncontrolled:true}))c.postMessage(m)};

self.addEventListener('install',e=>e.waitUntil((async()=>{
  try{
    const p=await (await fetch('paket.json',{cache:'no-store'})).json();
    const c=await caches.open(GRUND),liste=[...p.grund,'paket.json'];
    let n=0;
    for(const f of liste){
      const r=await fetch(f,{cache:'reload'});
      if(!r.ok)throw new Error(f+' ('+r.status+')');
      await c.put(f,r);n++;
      if(n%10===0||n===liste.length)melden({typ:'grund',n,von:liste.length})}
  }catch(err){melden({typ:'fehler',text:String(err.message||err)});throw err}
})()));

self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('nuss-grund-')&&k!==GRUND)await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(bedienen(r))});

/* Adresse mit "/" am Ende ist die Startseite; ?v=… wird beim Abgleich ignoriert */
async function suche(r){
  const u=new URL(r.url),ziel=u.pathname.endsWith('/')?new Request(u.origin+u.pathname+'index.html'):r;
  for(const name of[GRUND,MUSIK]){
    const t=await (await caches.open(name)).match(ziel,{ignoreSearch:true});
    if(t)return t}
  return null}

/* Safari verlangt bei Audio Teilantworten (Range). Hier aus dem Speicher geschnitten. */
async function bedienen(r){
  const t=await suche(r);
  if(!t)return fetch(r).catch(()=>new Response('Offline: nicht im Speicher',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}}));
  const range=r.headers.get('range'),m=range&&range.match(/^bytes=(\d*)-(\d*)$/);
  if(!m||(!m[1]&&!m[2]))return t;
  const buf=await t.arrayBuffer(),L=buf.byteLength;
  const a=m[1]?+m[1]:Math.max(0,L-+m[2]),b=m[1]&&m[2]?Math.min(+m[2],L-1):L-1;
  if(a>=L)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+L}});
  return new Response(buf.slice(a,b+1),{status:206,statusText:'Partial Content',headers:{
    'Content-Type':t.headers.get('Content-Type')||'application/octet-stream',
    'Content-Range':`bytes ${a}-${b}/${L}`,'Content-Length':String(b-a+1)}})}
```

- [ ] **Schritt 4: Seite schreiben**

`offline.js` meldet den Service Worker an (auf `localhost` nur mit `?sw=1`), zeigt den Zustand als Karte unter „Info" und als kleine Anzeige beim ersten Laden, lädt und löscht das Musikpaket und stellt einmalig die Frage nach den ganzen Stücken, sobald es welche gibt.

Datei `offline.js` (ersetzt das Gerüst):

```js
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
```

- [ ] **Schritt 5: Tests laufen lassen**

Run: `node --test "tests/*.test.js"`
Erwartet: `# pass 5`, `# fail 0` (4 Paket-Tests und 1 Zustands-Test, plus alles, was durch Einmischen anderer Stränge dazukommt).

- [ ] **Schritt 6: Commit**

```sh
git add sw.js offline.js tests/offline.test.js
git commit -m "offline: Service Worker, Zustand unter Info, Musikpaket"
```

### Aufgabe O3: Paket erzeugen und im Browser prüfen

**Dateien:** Create `paket.json` (erzeugt), Modify `sw.js` (Versionszeile, erzeugt), Create `tests/e2e/offline.spec.js`.

- [ ] **Schritt 1: Paket erzeugen**

Run: `npm run paket`
Erwartet: eine Zeile wie `Version <12 Zeichen>: Grundpaket 227 Dateien (12.5 MB), Musikpaket 0 Dateien (0.0 MB)`. Die Dateizahl hängt davon ab, welche Stränge schon eingemischt sind.

Run: `npm run pruefe:paket`
Erwartet: `paket.json und sw.js sind aktuell`.

- [ ] **Schritt 2: Browser-Test schreiben**

Er lädt die Seite mit `?sw=1`, wartet unter „Info" auf „Bereit ohne Internet", schaltet das Netz ab, lädt neu, fordert eine Teilantwort für Audio an (`Range`) und startet das Spiel.

Datei `tests/e2e/offline.spec.js`:

```js
/* Offline: Grundpaket im Speicher, Seite und Spiel laufen ohne Netz, Audio bekommt Teilantworten (Range). */
const { test, expect } = require('@playwright/test');

test('ohne Internet: Seite lädt aus dem Speicher, Spiel startet, Audio mit Teilantwort', async ({ page, context }) => {
  test.setTimeout(120000);
  await page.goto('/index.html?sw=1');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.locator('#nav [data-v="info"]').click();
  await expect(page.locator('#offtext')).toContainText('Bereit ohne Internet', { timeout: 90000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.chap').first()).toBeVisible(); // die Seite kam aus dem Speicher

  const r = await page.evaluate(async () => {
    const x = await fetch('audio/nk/marsch.mp3?v=2', { headers: { Range: 'bytes=0-99' } });
    return { status: x.status, laenge: (await x.arrayBuffer()).byteLength, bereich: x.headers.get('Content-Range') };
  });
  expect(r.status).toBe(206);
  expect(r.laenge).toBe(100);
  expect(r.bereich).toMatch(/^bytes 0-99\//);

  await page.locator('.chap').first().click();
  await expect(page.locator('.hud b')).toContainText('Prolog');
});
```

- [ ] **Schritt 3: Test laufen lassen**

Run: `npm run test:e2e`
Erwartet: `ohne Internet: Seite lädt aus dem Speicher, Spiel startet, Audio mit Teilantwort` ist grün. Der Test braucht keinen anderen Strang: Er startet nach dem Neuladen ohne Netz das Kapitel „Prolog" der bisherigen Reise.

- [ ] **Schritt 4: Commit**

```sh
git add paket.json sw.js tests/e2e/offline.spec.js
git commit -m "offline: Paket erzeugt, Browser-Test ohne Internet"
```

### Aufgabe O4: Musikpaket von Hand prüfen

Es gibt noch keine ganzen Stücke. Mit einer Testdatei lässt sich der Weg trotzdem prüfen.

- [ ] **Schritt 1: Testdatei anlegen und Paket erzeugen**

```sh
mkdir -p audio/nk/ganz && cp audio/nk/marsch.mp3 audio/nk/ganz/marsch.mp3
npm run paket
python3 -m http.server 8003
```
Öffne in einem frischen Browserprofil (oder lösche vorher Website-Daten für `127.0.0.1`) `http://127.0.0.1:8003/index.html?sw=1`.

- [ ] **Schritt 2: Ablauf prüfen**

Erwartet der Reihe nach:
1. Unten links erscheint kurz „Lade für offline … n / 228", dann „Bereit ohne Internet ✓".
2. Ein Fenster fragt „Ganze Stücke laden?" mit der Größe (hier 0,3 MB). „Ja, jetzt laden" lädt, „Später" schließt. Die Frage kommt nur einmal.
3. Unter „Info" steht „Bereit ohne Internet ✓ (12,5 MB im Speicher)" und je nach Zustand „Ganze Stücke laden (…)" oder „Die ganzen Stücke sind im Speicher." mit „Ganze Stücke löschen".

- [ ] **Schritt 3: Aufräumen**

```sh
rm -rf audio/nk/ganz
npm run paket
npm run pruefe:paket
git status --short
```
Erwartet: `paket.json und sw.js sind aktuell` und keine Änderung an `audio/`.

### Aufgabe O5: Abschluss

**Dateien:** Modify `docs/arbeit/offline.md`.

- [ ] **Schritt 1: Alles zusammen laufen lassen**

Run: `npm test && npm run pruefe:paket`
Erwartet: alle Tests grün (5 aus diesem Strang) und `paket.json und sw.js sind aktuell`.

- [ ] **Schritt 2: Strangdatei aktualisieren**

Datei `docs/arbeit/offline.md` komplett ersetzen:

```markdown
# Strang offline

Stand: Aufgaben O1 bis O5 sind erledigt. Paketliste (`tools/paket.js`), Service Worker (`sw.js`), Seite (`offline.js`) und Musikpaket sind fertig, 5 Unit-Tests und 1 Browser-Test sind grün. Der Musikpaket-Weg wurde mit einer Testdatei von Hand geprüft.
Plan: `docs/superpowers/plans/2026-12-13-spielwelt-04-offline.md`. Meine Dateien: Tabelle in `AGENTS.md`.

## Nächster Schritt
Warten auf die Zusammenführung durch den Auftraggeber. Danach auf einem iPad prüfen: Offline-Speicher nach einigen Tagen, Home-Bildschirm, Teilantworten für Audio in Safari.

## Blockiert durch
Nichts.

## Wünsche an andere Stränge
Strang medien: ganze Stücke als `audio/nk/ganz/<id>.mp3` ablegen (gleiche Namen wie die Ausschnitte in `audio/nk/`). Danach `npm run paket`.

## Notizen
`paket.json` und die erste Zeile von `sw.js` sind erzeugt: nach jeder Änderung an Code, Bildern oder Aufnahmen `npm run paket`, nach einem Merge neu erzeugen. Auf `localhost` ist der Service Worker aus, mit `?sw=1` an.
```

- [ ] **Schritt 3: Commit**

```sh
git add docs/arbeit/offline.md
git commit -m "offline: Strangdatei aktualisiert"
```
