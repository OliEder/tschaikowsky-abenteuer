/* Tests der Spielesammlung (werkstatt/spiele/): die Liste aus den Daten (liste.js), die Stände zum Starten (staende.json, erzeugt von erzeuge.js) und die Seite. Ohne Browser. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const WURZEL=path.join(__dirname,'..'),DIR=path.join(WURZEL,'werkstatt','spiele');
const D=require('../raeume.js'),Takt=require('../ansicht/notenspiel/rein.js'),WELT=require('../welt.js');
const S=require('../werkstatt/spiele/liste.js'),E=require('../werkstatt/spiele/erzeuge.js');
const daten=(R=D.RAEUME)=>({...D,RAEUME:R,Takt});
const LISTE=S.aufgaben(daten());
const STAENDE=JSON.parse(fs.readFileSync(path.join(DIR,'staende.json'),'utf8')).staende;
const ortRaetsel=Object.entries(D.RAEUME).flatMap(([rid,r])=>r.orte.filter(o=>o.art==='raetsel').map(o=>rid+'.'+o.id));
/* Muster, die ein Hook im Quelltext sperrt, aus Teilen gebaut */
const VERBOTEN=new RegExp(['inner'+'HTML','outer'+'HTML','insertAdjacent'+'HTML','document\\.'+'write'].join('|'));

/* ---------- die Liste ---------- */
test('die Liste nennt jedes Rätsel der Räume, mit eindeutiger Kennung, Akt, Raum und Art',()=>{
  const ids=LISTE.map(a=>a.id);
  assert.equal(new Set(ids).size,ids.length,'Kennungen doppelt');
  for(const k of ortRaetsel)assert.ok(ids.includes(k),'Rätsel fehlt in der Liste: '+k);
  assert.ok(ortRaetsel.length>=40,'die Daten haben jetzt über 40 Rätsel');
  for(const a of LISTE){
    assert.ok(a.name&&a.satz&&a.artName,a.id+': Name, Satz und Art');
    assert.ok(Number.isInteger(a.akt)&&a.akt>=0&&a.akt<=D.AKTE.length,a.id+': Akt');
    assert.ok(S.ART[a.art],a.id+': Art '+a.art+' ist eingetragen');
    assert.equal(typeof a.startbar,'boolean',a.id);
    if(!a.startbar)assert.ok(a.grund,a.id+': eine nicht startbare Aufgabe nennt ihren Grund')}
});
test('jede Datei in ansicht/raetsel/ und ansicht/raum/ steht in ARTEN (sonst nennt der Test die Datei)',()=>{
  const bekannt=new Set([...Object.keys(S.OHNE_ART),...S.ARTEN.flatMap(a=>a.dateien)]);
  const fehlt=[];
  for(const d of['ansicht/raetsel','ansicht/raum'])for(const f of fs.readdirSync(path.join(WURZEL,d)).filter(f=>f.endsWith('.js')))if(!bekannt.has(d+'/'+f))fehlt.push(d+'/'+f);
  assert.deepEqual(fehlt,[],'Diese Dateien zeichnen eine Rätselart oder Szene, die die Spielesammlung nicht kennt: in werkstatt/spiele/liste.js eine Art eintragen (erkenne, satz, dateien) und in seite.js den Start ergänzen: '+fehlt.join(', '));
  for(const f of bekannt)assert.ok(fs.existsSync(path.join(WURZEL,f)),'eingetragene Datei gibt es nicht mehr: '+f)
});
test('jedes Rätselmerkmal, das der Verteiler (loese.js) kennt, erkennt eine Art',()=>{
  const q=fs.readFileSync(path.join(WURZEL,'ansicht/raetsel/loese.js'),'utf8');
  const merkmale=new Set([...q.matchAll(/\bq\.([a-z]+)\b/g)].map(m=>m[1]));
  const alleArten=['notenspiel','benennen','reihenfolge','dirigieren','zuordnen','code','choice','hear','passt','order','pairs','game'];
  for(const k of alleArten){
    assert.ok(merkmale.has(k),'der Verteiler kennt das Merkmal '+k+' nicht mehr: Liste im Test anpassen');
    const o={art:'raetsel',id:'x',raetsel:{[k]:k==='choice'||k==='hear'?'?':1}};
    assert.ok(S.ARTEN.some(a=>a.ort!==false&&a.erkenne&&a.erkenne(o,daten())),'keine Art erkennt das Rätselmerkmal '+k)}
  const neu=[...merkmale].filter(k=>!alleArten.includes(k)&&!['klaenge','a','why','intro','lines','clip'].includes(k));
  assert.deepEqual(neu,[],'loese.js verteilt auf ein Merkmal, das die Sammlung nicht kennt: '+neu.join(', ')+' (Art in liste.js eintragen, dann diese Liste ergänzen)')
});
test('eine Rätselart, die niemand kennt, steht als „noch nicht startbar“ in der Liste (nicht still weg)',()=>{
  const R=JSON.parse(JSON.stringify(D.RAEUME));
  R.markt.orte.push({id:'neu_x',art:'raetsel',x:1,y:1,cap:'Neues Rätsel',raetsel:{zauberwuerfel:{seiten:6}}});
  const l=S.aufgaben(daten(R)),n=l.find(a=>a.id==='markt.neu_x');
  assert.ok(n,'das neue Rätsel steht in der Liste');
  assert.equal(n.art,'unbekannt');assert.equal(n.startbar,false);assert.match(n.grund,/liste\.js/);
  assert.equal(S.zaehle(l).find(a=>a.id==='unbekannt').n,1);
  assert.equal(S.zaehle(LISTE).find(a=>a.id==='unbekannt').n,0,'heute ist keine Art unbekannt');
});
test('Arten, Zählung und Gliederung: jede Art hat eine Zahl (auch 0), die Summe stimmt, Akt und Raum gliedern lückenlos',()=>{
  const z=S.zaehle(LISTE);
  assert.deepEqual(z.map(a=>a.id),S.ARTEN.map(a=>a.id));
  assert.equal(z.reduce((s,a)=>s+a.n,0),LISTE.length);
  assert.equal(S.gliedern(LISTE).flatMap(a=>a.raeume.flatMap(r=>r.aufgaben)).length,LISTE.length);
  for(const id of['hoerfrage','auswahl','zuordnen','reihenfolge','reihenfolge_klang','benennen','dirigieren','code','einrollen','zusammensetzen','notenspiel','akt_ende','finale'])assert.ok(z.find(a=>a.id===id).n>0,'im Spiel kommt vor: '+id);
  assert.equal(LISTE.filter(a=>a.art==='akt_ende').length,D.AKTE.length);
  assert.equal(LISTE.filter(a=>a.art==='zusammensetzen').length,D.KOMBI.filter(k=>Array.isArray(k.stuecke)).length);
});
test('Celesta reparieren, Bühnenbild und die Notenspiele je Instrument und Stufe stehen drin',()=>{
  const c=LISTE.find(a=>a.id==='probebuehne.reparatur');
  assert.match(c.name,/Celesta reparieren/);assert.equal(c.art,'reihenfolge_klang');assert.equal(c.akt,4);assert.equal(c.start.typ,'ort');
  assert.ok(LISTE.some(a=>/Bühnenbild/.test(a.name)));
  for(const ins of Object.keys(Takt.INSTRUMENTE)){
    const n=LISTE.filter(a=>a.art==='notenspiel'&&a.start.instrument===ins);
    assert.equal(n.length,Takt.hatTonhoehen(ins)?Takt.STUFEN.length:1,ins)}
});
test('Suche: alle Wörter müssen vorkommen, Groß- und Kleinschreibung zählt nicht, auch die Art zählt',()=>{
  const f=s=>LISTE.filter(a=>S.trifft(a,s));
  assert.ok(f('celesta').some(a=>a.id==='probebuehne.reparatur'));
  assert.ok(f('CELESTA reparieren').some(a=>a.id==='probebuehne.reparatur'));
  assert.ok(f('CELESTA reparieren').length<f('celesta').length);
  assert.equal(f('').length,LISTE.length);
  assert.equal(f('xyzzy').length,0);
  assert.ok(f('hörfrage').length>0&&f('zuordnen').length>0);
});
test('jede startbare Aufgabe hat einen Stand; alles Nicht-Startbare (Werkstattseiten) nennt seinen Grund',()=>{
  const ohne=LISTE.filter(a=>a.startbar&&!STAENDE[a.id]).map(a=>a.id);
  assert.deepEqual(ohne,[],'kein Startstand für: '+ohne.join(', ')+'. Neu erzeugen: node werkstatt/spiele/erzeuge.js');
  const w=LISTE.filter(a=>!a.startbar);
  assert.ok(w.length>=2&&w.every(a=>a.grund&&a.grund.length>20));
  assert.ok(w.some(a=>/Einstimmen/.test(a.name))&&w.some(a=>/Kennenlernen/.test(a.name)));
});

/* ---------- die Stände ---------- */
test('jeder Stand in staende.json trägt seine Aufgabe noch (nicht gesperrt, nicht gelöst, richtiger Raum, nichts beim Betreten); sonst neu erzeugen',()=>{
  const schlecht=[];
  for(const a of LISTE){
    if(!a.startbar)continue;
    const st=STAENDE[a.id];if(!st)continue;
    if(!E.tauglich(a,S.entpacke(st)))schlecht.push(a.id)}
  assert.deepEqual(schlecht,[],'Diese Stände passen nicht mehr zu den Daten: '+schlecht.join(', ')+'. Neu erzeugen: node werkstatt/spiele/erzeuge.js');
  const fremd=Object.keys(STAENDE).filter(k=>!LISTE.some(a=>a.id===k));
  assert.deepEqual(fremd,[],'Stände ohne Aufgabe: '+fremd.join(', '));
});
test('Stände sind echte Zustände der Welt: bekannte Räume und Gegenstände, Hand liegt in der Tasche, Celesta mit Plättchen in der Hand',()=>{
  for(const[id,st]of Object.entries(STAENDE)){
    const z=S.entpacke(st);
    assert.ok(D.RAEUME[z.raum],id+': Raum');
    assert.ok(Array.isArray(z.pos)&&z.pos.length===2&&z.pos.every(Number.isFinite),id+': Lage');
    for(const g of z.tasche)assert.ok(D.GEGENSTAENDE[g],id+': Gegenstand '+g);
    assert.ok(z.hand===null||z.tasche.includes(z.hand),id+': Hand in der Tasche');
    assert.deepEqual(S.packe(z),st,id+': packen und entpacken ist umkehrbar')}
  const c=S.entpacke(STAENDE['probebuehne.reparatur']);
  assert.equal(c.raum,'probebuehne');assert.equal(c.hand,'plaettchen');
  assert.ok(c.flaggen.celesta_kaputt&&c.flaggen.luecke_gefunden&&!c.flaggen.celesta_repariert);
});
test('der gespeicherte Stand lässt die Aufgabe zu: Rätsel am Ort liefert ein Rätsel, Ende des Akts hat sein Flag, Notenblatt hat alle Stücke',()=>{
  for(const a of LISTE){
    if(!a.startbar)continue;
    const z=S.entpacke(STAENDE[a.id]);
    if(a.start.typ==='ort'){const o=D.RAEUME[a.raum].orte.find(x=>x.id===a.ort),r=WELT.ausloesen(WELT.klon(z),D.RAEUME,o.id,z.hand,()=>.5);assert.notEqual(r.art,'gesperrt',a.id);assert.notEqual(r.art,'unsichtbar',a.id);if(o.art==='raetsel')assert.equal(r.art,'raetsel',a.id)}
    if(a.start.typ==='aktende')assert.ok(z.flaggen['akt'+a.start.akt+'_ende'],a.id);
    if(a.start.typ==='blatt'){const k=D.KOMBI.find(x=>x.id===a.start.blatt);for(const g of WELT.teile(k))assert.ok(z.tasche.includes(g),a.id+': '+g)}}
});

/* ---------- die Seite ---------- */
const ohneKommentar=t=>t.replace(/\/\*[\s\S]*?\*\//g,'').replace(/<!--[\s\S]*?-->/g,'');
test('die Seite ist nicht auffindbar, warnt oben vor Lösungen und lädt nur Dateien aus dem Projekt',()=>{
  const h=fs.readFileSync(path.join(DIR,'index.html'),'utf8');
  assert.match(h,/<meta name="robots" content="noindex, nofollow, noarchive">/);
  assert.match(h,/Achtung, verrät Lösungen/);
  assert.ok(h.indexOf('Achtung, verrät Lösungen')<h.indexOf('id="suche"'),'die Warnung steht über der Liste');
  assert.ok(!/(?:src|href)="https?:/i.test(h),'keine fremde Adresse');
  for(const f of['index.html','seite.js','liste.js','erzeuge.js','spiele.css']){
    const t=ohneKommentar(fs.readFileSync(path.join(DIR,f),'utf8'));
    assert.ok(!VERBOTEN.test(t),f+': kein HTML aus Text, kein Schreiben ins Dokument');
    assert.ok(!/https?:\/\//.test(t.replace(/<base href[^>]*>/g,'')),f+': keine fremde Adresse')}
});
test('die Seite berührt den echten Spielstand nie: sie greift nur auf ihren eigenen Schlüssel zu, nuss-v2 liegt nur im Speicher des Rahmens',()=>{
  const t=ohneKommentar(fs.readFileSync(path.join(DIR,'seite.js'),'utf8'));
  const zugriffe=[...t.matchAll(/localStorage\.(getItem|setItem|removeItem|clear)\(([^)]*)\)/g)].map(m=>m[2]);
  assert.ok(zugriffe.length>0&&zugriffe.every(a=>/^SCHLUESSEL/.test(a)),'nur der eigene Schlüssel: '+zugriffe.join(' | '));
  assert.match(t,/SCHLUESSEL='nuss-spielesammlung'/);
  assert.match(t,/defineProperty\(window,"localStorage"/);
  assert.match(t,/srcdoc/);
});
test('Verknüpfung: die Werkstatt verweist auf die Spielesammlung',()=>{
  assert.match(fs.readFileSync(path.join(WURZEL,'werkstatt','index.html'),'utf8'),/href="spiele\/"/);
});
