# Spielwelt, Strang kern: Regeln, Prüfung, Prototyp-Inhalt

> **Umsetzungsstand:** Dieser Plan wurde am 13. und 14.12.2026 mit Subagenten ausgeführt. Der Code in den Blöcken ist die erste Fassung. Nach Prüfungen wurde er gehärtet und erweitert (Randfälle, Fehlermeldungen, Tests). Maßgeblich ist der Code im Repository; den Verlauf zeigt `git log` der Stränge. Abweichungen und Zahlen: Abschnitt „Umsetzungsstand" in `2026-12-13-spielwelt-00-uebersicht.md`.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Regeln der Spielwelt, ihre Datenprüfung samt Lösbarkeits-Suchlauf und den Inhalt des Prototyps (drei Räume) so bauen, dass alles in Node getestet ist.

**Architecture:** `welt.js` enthält die Regeln als reine Funktionen auf einem Zustandsobjekt (kein DOM). `pruefung.js` prüft Daten und sucht über alle Zustände nach Sackgassen und wird nur in Tests geladen. `raeume.js` ist reiner Inhalt. Verträge: `2026-12-13-spielwelt-00-uebersicht.md`.

**Tech Stack:** JavaScript, `node:test`, `node:assert`.

**Dateien (Strang kern):** `welt.js`, `pruefung.js`, `raeume.js`, `tests/beispielwelt.js`, `tests/welt.test.js`, `tests/pruefung.test.js`, `tests/raeume.test.js`, `tests/vertonung.test.js`, `docs/arbeit/kern.md`.

---

### Aufgabe K0: Arbeitsordner

- [ ] **Schritt 1: Arbeitsordner und Branch anlegen**

```sh
cd "$(git rev-parse --path-format=absolute --git-common-dir)/.."
git worktree add .worktrees/kern -b strang/kern design/spielwelt
cd .worktrees/kern && npm install
npm test
```
Erwartet: `OK: 171 Texte vertont, alle Dateien vorhanden` und `# tests 0`. Existiert `.worktrees/kern` schon, arbeitest du darin weiter und überspringst diese Aufgabe.

### Aufgabe K1: Regeln der Spielwelt

**Dateien:** Create `tests/beispielwelt.js`, `tests/welt.test.js`. Replace `welt.js` (bisher leeres Gerüst).

- [ ] **Schritt 1: Beispielwelt für die Tests anlegen**

Eine kleine eigene Welt mit zwei Räumen, unabhängig vom Prototyp-Inhalt. Sie hat jede Art von Ort, eine Tür mit Schlüssel und ein Rätsel, das eine Flagge setzt.

Datei `tests/beispielwelt.js`:

```js
/* Kleine Beispielwelt für die Tests, unabhängig vom Inhalt in raeume.js. Keine eigene Testdatei (endet nicht auf .test.js). */
const welt=()=>({
 a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50],von_b:[95,50]},orte:[
  {id:'dose',art:'gegenstand',x:10,y:50,cap:'Dose',gibt:'schluessel',lines:['E|Eine Dose.'],hinweise:['P|d1','P|d2','P|d3']},
  {id:'tuer',art:'ausgang',x:90,y:50,cap:'Tür',ziel:['b','tuer'],mit:'schluessel',sperrgrund:'P|Zu.',hinweise:['P|t1','P|t2','P|t3']}]},
 b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{tuer:[5,50]},orte:[
  {id:'zurueck',art:'ausgang',x:5,y:50,cap:'Zurück',darstellung:'platz',ziel:['a','von_b']},
  {id:'raetsel',art:'raetsel',x:50,y:50,cap:'Rätsel',raetsel:{code:'?',ans:'1'},flagge:'offen',gibt:'stein',nach:['E|Klick.']},
  {id:'hans',art:'figur',x:70,y:50,cap:'Hans',reaktionen:[['T|Eins'],['T|Zwei']]},
  {id:'tor',art:'ausgang',x:90,y:50,cap:'Tor',ziel:['a','von_b'],braucht:['offen']}]}
});
const KOMBI=[{a:'stein',b:'schluessel',ergibt:'zauberstein',lines:['E|Zusammen.'],hinweise:['P|k1','P|k2','P|k3']}];
const START={raum:'a',eingang:'start'};
module.exports={welt,KOMBI,START};
```

- [ ] **Schritt 2: Tests schreiben**

Datei `tests/welt.test.js`:

```js
/* Tests der Spielwelt-Regeln mit einer kleinen eigenen Beispielwelt (unabhängig vom Inhalt in raeume.js). */
const test=require('node:test'),assert=require('node:assert/strict');
const WELT=require('../welt.js');

const{welt,KOMBI,START}=require('./beispielwelt.js');
const spiel=()=>{const R=welt();return{R,z:WELT.neu(R,START)}};

test('neu: Startraum, Position als Kopie, leere Tasche',()=>{
  const{R,z}=spiel();
  assert.equal(z.raum,'a');assert.deepEqual(z.pos,[5,50]);assert.deepEqual(z.tasche,[]);
  z.pos[0]=99;assert.deepEqual(R.a.eingaenge.start,[5,50]);
});

test('Gegenstand wandert in die Tasche und ist danach leer',()=>{
  const{R,z}=spiel();
  const r=WELT.ausloesen(z,R,'dose');
  assert.equal(r.art,'gegenstand');assert.equal(r.gibt,'schluessel');assert.deepEqual(r.lines,['E|Eine Dose.']);
  assert.deepEqual(z.tasche,['schluessel']);
  assert.equal(WELT.ausloesen(z,R,'dose').art,'leer');
  assert.deepEqual(z.tasche,['schluessel']);
});

test('Tür ohne Schlüssel ist gesperrt und nennt den Grund',()=>{
  const{R,z}=spiel();
  const r=WELT.ausloesen(z,R,'tuer');
  assert.equal(r.art,'gesperrt');assert.equal(r.sperrgrund,'P|Zu.');assert.deepEqual(r.fehlt,['schluessel']);
  assert.equal(r.hatGegenstand,false);assert.equal(z.raum,'a');
});

test('Schlüssel in der Tasche, aber nicht benutzt: gesperrt mit Hinweis auf das Benutzen',()=>{
  const{R,z}=spiel();WELT.ausloesen(z,R,'dose');
  const r=WELT.ausloesen(z,R,'tuer');
  assert.equal(r.art,'gesperrt');assert.equal(r.hatGegenstand,true);
  assert.equal(WELT.ausloesen(z,R,'tuer','stein').art,'gesperrt');
});

test('Schlüssel benutzt: Raumwechsel, Position am Eingang, Schlüssel bleibt',()=>{
  const{R,z}=spiel();WELT.ausloesen(z,R,'dose');
  const r=WELT.ausloesen(z,R,'tuer','schluessel');
  assert.deepEqual(r,{art:'ausgang',raum:'b',eingang:'tuer',darstellung:'platz'});
  assert.equal(z.raum,'b');assert.deepEqual(z.pos,[5,50]);assert.deepEqual(z.tasche,['schluessel']);
});

test('Rätsel: erst auslösen, dann lösen setzt Flagge und gibt Gegenstand; danach leer',()=>{
  const{R,z}=spiel();z.raum='b';
  assert.equal(WELT.ausloesen(z,R,'tor').art,'gesperrt');
  const r=WELT.ausloesen(z,R,'raetsel');
  assert.equal(r.art,'raetsel');assert.equal(r.raetsel.ans,'1');assert.equal(z.flaggen.offen,undefined);
  const g=WELT.geloest(z,R,'raetsel');
  assert.deepEqual(g.lines,['E|Klick.']);assert.equal(z.flaggen.offen,true);assert.deepEqual(z.tasche,['stein']);
  assert.equal(WELT.ausloesen(z,R,'raetsel').art,'leer');
  assert.equal(WELT.ausloesen(z,R,'tor').art,'ausgang');
});

test('Figur: Reaktionen wechseln reihum',()=>{
  const{R,z}=spiel();z.raum='b';
  const t=()=>WELT.ausloesen(z,R,'hans').lines[0];
  assert.deepEqual([t(),t(),t()],['T|Eins','T|Zwei','T|Eins']);
});

test('Kombinieren: beide Reihenfolgen, ersetzt beide, sonst nichts',()=>{
  const z=WELT.neu(welt(),START);z.tasche=['stein','schluessel'];
  assert.equal(WELT.kombinieren(z,KOMBI,'stein','stein').ok,false);
  assert.equal(WELT.kombinieren(z,KOMBI,'stein','fehlt').ok,false);
  const r=WELT.kombinieren(z,KOMBI,'schluessel','stein');
  assert.deepEqual(r,{ok:true,ergibt:'zauberstein',lines:['E|Zusammen.']});
  assert.deepEqual(z.tasche,['zauberstein']);
  z.tasche=['x','y'];assert.equal(WELT.kombinieren(z,KOMBI,'x','y').ok,false);assert.deepEqual(z.tasche,['x','y']);
});

test('Hinweise: drei Stufen je Sperre, bleibt auf der letzten, nächste Sperre beginnt neu',()=>{
  const{R,z}=spiel();
  const h=()=>WELT.hinweis(z,R,[]);
  assert.deepEqual([h().text,h().text,h().text,h().text],['P|d1','P|d2','P|d3','P|d3']);
  WELT.ausloesen(z,R,'dose');
  assert.deepEqual([h().text,h().stufe],['P|t1',1]);
  WELT.ausloesen(z,R,'tuer','schluessel');
  assert.equal(h(),null);
});

test('Hinweise: eine mögliche Kombination hat Vorrang',()=>{
  const{R,z}=spiel();z.tasche=['stein','schluessel'];
  assert.equal(WELT.hinweis(z,R,KOMBI).text,'P|k1');
  assert.equal(WELT.hinweis(z,R,[]).text,'P|d1');
});
```

- [ ] **Schritt 3: Tests laufen lassen, sie müssen fehlschlagen**

Run: `node --test tests/welt.test.js`
Erwartet: `# tests 10`, `# fail 10`, Fehler wie `TypeError: WELT.neu is not a function`.

- [ ] **Schritt 4: Regeln schreiben**

Datei `welt.js` (ersetzt das Gerüst):

```js
"use strict";
/* Regeln der Spielwelt, ohne DOM, damit alles in Node testbar ist.
   Daten (R = Räume, K = Kombinationen) kommen aus raeume.js.
   Zustand z: {raum, pos, tasche, flaggen, erledigt, blaetter, stufe}
   Ort-Arten: ansehen | gegenstand | figur | raetsel | ausgang
   braucht: Flaggen, die gesetzt sein müssen. mit: Gegenstand, der angetippt und benutzt werden muss.
   Prüfung der Daten und Suchlauf stehen in pruefung.js (nur für Tests, nicht im Browser). */
const WELT=(()=>{
  const key=(raum,id)=>raum+'.'+id;
  const klon=z=>JSON.parse(JSON.stringify(z));
  const neu=(R,start)=>({raum:start.raum,pos:R[start.raum].eingaenge[start.eingang].slice(),tasche:[],flaggen:{},erledigt:{},blaetter:[],stufe:{}});
  const ort=(R,raum,id)=>{const o=R[raum].orte.find(x=>x.id===id);if(!o)throw new Error('Ort fehlt: '+key(raum,id));return o};
  const fehlt=(z,o,benutzt)=>{
    const f=(o.braucht||[]).filter(n=>!z.flaggen[n]);
    if(o.mit&&benutzt!==o.mit)f.push(o.mit);
    return f};

  /* Alle gesprochenen Zeilen ("X|Text") eines Orts beziehungsweise einer Kombination */
  const zeilenVon=o=>[o.sperrgrund,...(o.lines||[]),...(o.nach||[]),...(o.hinweise||[]),...(o.reaktionen||[]).flat(),o.raetsel&&o.raetsel.why,o.raetsel&&o.raetsel.intro].filter(Boolean);
  const zeilenKombi=k=>[...(k.lines||[]),...(k.hinweise||[])];

  /* Wirkungen eines erfolgreich ausgelösten Orts */
  function wirkung(z,raum,o){
    if(o.gibt&&!z.tasche.includes(o.gibt))z.tasche.push(o.gibt);
    if(o.flagge)z.flaggen[o.flagge]=true;
    if(o.blatt&&!z.blaetter.includes(o.blatt))z.blaetter.push(o.blatt);
    z.erledigt[key(raum,o.id)]=true}

  /* Tippen auf einen Ort. benutzt = in der Leiste gewählter Gegenstand oder null. */
  function ausloesen(z,R,id,benutzt=null){
    const raum=z.raum,o=ort(R,raum,id),k=key(raum,id);
    const fe=fehlt(z,o,benutzt);
    if(fe.length)return{art:'gesperrt',sperrgrund:o.sperrgrund||'P|Das geht noch nicht.',fehlt:fe,hatGegenstand:!!o.mit&&z.tasche.includes(o.mit)&&benutzt!==o.mit};
    switch(o.art){
      case 'ausgang':{const[r,e]=o.ziel;z.erledigt[k]=true;z.raum=r;z.pos=R[r].eingaenge[e].slice();
        return{art:'ausgang',raum:r,eingang:e,darstellung:o.darstellung||'platz'}}
      case 'gegenstand':
        if(z.erledigt[k])return{art:'leer'};
        wirkung(z,raum,o);return{art:'gegenstand',gibt:o.gibt||null,blatt:o.blatt||null,lines:o.lines||[]};
      case 'raetsel':
        if(z.erledigt[k])return{art:'leer'};
        return{art:'raetsel',raetsel:o.raetsel,ort:id};
      case 'figur':{const n=z.stufe['r:'+k]||0,L=o.reaktionen;z.stufe['r:'+k]=n+1;wirkung(z,raum,o);
        return{art:'figur',lines:L[n%L.length]}}
      default:wirkung(z,raum,o);return{art:'ansehen',lines:o.lines||[]}}}

  /* Ein Rätsel-Ort wurde gelöst. */
  function geloest(z,R,id){
    const o=ort(R,z.raum,id);wirkung(z,z.raum,o);
    return{art:'geloest',gibt:o.gibt||null,blatt:o.blatt||null,lines:o.nach||[]}}

  /* Zwei Gegenstände aus der Tasche zusammenfügen. Der neue ersetzt beide. */
  function kombinieren(z,K,a,b){
    if(a===b||!z.tasche.includes(a)||!z.tasche.includes(b))return{ok:false};
    const e=K.find(k=>(k.a===a&&k.b===b)||(k.a===b&&k.b===a));
    if(!e)return{ok:false};
    z.tasche=z.tasche.filter(n=>n!==a&&n!==b);z.tasche.push(e.ergibt);
    return{ok:true,ergibt:e.ergibt,lines:e.lines||[]}}

  /* Pip: nächste Hinweisstufe für das, was gerade offen ist. Zählt je Sperre, bleibt auf Stufe 3. */
  function hinweis(z,R,K){
    let h=null,kk=null;
    const kb=K.find(k=>k.hinweise&&z.tasche.includes(k.a)&&z.tasche.includes(k.b));
    if(kb){h=kb.hinweise;kk='h:k:'+kb.a+'+'+kb.b}
    else{const o=R[z.raum].orte.find(x=>x.hinweise&&!z.erledigt[key(z.raum,x.id)]);if(o){h=o.hinweise;kk='h:'+key(z.raum,o.id)}}
    if(!h)return null;
    const n=Math.min(z.stufe[kk]||0,h.length-1);z.stufe[kk]=n+1;
    return{text:h[n],stufe:n}}

  return{neu,klon,ort,ausloesen,geloest,kombinieren,hinweis,key,zeilenVon,zeilenKombi};
})();
if(typeof module!=='undefined')module.exports=WELT;
```

- [ ] **Schritt 5: Tests laufen lassen, sie müssen bestehen**

Run: `node --test tests/welt.test.js`
Erwartet: `# tests 10`, `# pass 10`, `# fail 0`.

- [ ] **Schritt 6: Commit**

```sh
git add welt.js tests/beispielwelt.js tests/welt.test.js
git commit -m "kern: Regeln der Spielwelt (welt.js) mit Tests"
```

### Aufgabe K2: Datenprüfung und Suchlauf

**Dateien:** Create `tests/pruefung.test.js`, `pruefung.js`.

- [ ] **Schritt 1: Tests schreiben**

Sie prüfen gültige und kaputte Daten (unbekannte Ziele, Flaggen, Gegenstände, doppelte IDs, falsche Sprecherzeilen), das Einsammeln der gesprochenen Texte und den Suchlauf (lösbar, nicht lösbar, Sackgasse).

Datei `tests/pruefung.test.js`:

```js
/* Tests der Datenprüfung und des Suchlaufs (pruefung.js). */
const test=require('node:test'),assert=require('node:assert/strict');
const WELT=require('../welt.js'),PRUEFUNG=require('../pruefung.js');
const{welt,KOMBI,START}=require('./beispielwelt.js');

test('prüfen: gültige Daten ergeben keine Fehler',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(welt(),KOMBI,START),[]);
});

test('prüfen: findet kaputte Daten',()=>{
  const R=welt();
  R.a.orte[1].ziel=['nirgends','x'];
  R.b.orte[3].braucht=['gibt_es_nicht'];
  R.a.orte[0].hinweise=['nur eine'];
  R.b.orte.push({id:'hans',art:'ansehen',x:0,y:0,cap:'doppelt'});
  R.b.orte.push({id:'neu',art:'unsinn',x:0,y:0,cap:'?'});
  R.a.orte.push({id:'x',art:'ausgang',x:0,y:0,cap:'x',ziel:['b','kein_eingang'],mit:'luftschloss'});
  const f=PRUEFUNG.pruefen(R,KOMBI,START).join('\n');
  for(const s of['Zielraum fehlt: nirgends','unbekannte Flagge gibt_es_nicht','genau 3 Stufen','doppelte Ort-ID','unbekannte Art unsinn','Eingang fehlt: b.kein_eingang','unbekannter Gegenstand luftschloss'])
    assert.ok(f.includes(s),'fehlt: '+s+'\n'+f);
});

test('Suchlauf: lösbar, ohne Sackgasse, besucht alle Räume',()=>{
  const r=PRUEFUNG.loesbar(welt(),KOMBI,START,z=>z.flaggen.offen===true);
  assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.raeume.sort(),['a','b']);
});

test('Suchlauf: ohne Schlüsselquelle nicht lösbar',()=>{
  const R=welt();R.a.orte.shift();
  assert.equal(PRUEFUNG.loesbar(R,KOMBI,START,z=>z.flaggen.offen===true).loesbar,false);
});

test('Suchlauf: findet eine Sackgasse (Raum ohne Rückweg)',()=>{
  const R=welt();
  R.a.orte.push({id:'falle',art:'ausgang',x:50,y:50,cap:'Falle',ziel:['c','start']});
  R.c={titel:'C',bild:'z.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[]};
  const r=PRUEFUNG.loesbar(R,KOMBI,START,z=>z.flaggen.offen===true);
  assert.equal(r.loesbar,true);
  assert.ok(r.sackgassen.length>0&&r.sackgassen.every(s=>s.raum==='c'));
});

test('prüfen: erkennt ungültige Sprecherzeilen',()=>{
  const R=welt();
  R.a.orte[0].lines=['Z|falscher Sprecher','ohne Trennstrich'];
  KOMBI[0].lines=['X|auch falsch'];
  const f=PRUEFUNG.pruefen(R,KOMBI,START).join('\n');
  KOMBI[0].lines=['E|Zusammen.'];
  assert.ok(f.includes('Zeile ohne gültigen Sprecher: Z|falscher Sprecher'),f);
  assert.ok(f.includes('Zeile ohne gültigen Sprecher: ohne Trennstrich'),f);
  assert.ok(f.includes('Kombination stein+schluessel: Zeile ohne gültigen Sprecher: X|auch falsch'),f);
});

test('texte: sammelt gesprochene Sätze ohne Sprecherkürzel, samt Rätselfrage',()=>{
  const R=welt();
  const a=PRUEFUNG.texte(R.a),b=PRUEFUNG.texte(R.b);
  for(const t of['Zu.','Eine Dose.','d1','d3','t1','t3'])assert.ok(a.includes(t),'fehlt: '+t+' in '+a);
  for(const t of['?','Klick.','Eins','Zwei'])assert.ok(b.includes(t),'fehlt: '+t+' in '+b);
  assert.ok(!a.some(t=>/^[ETPK]\|/.test(t)),'Sprecherkürzel nicht entfernt');
});
```

- [ ] **Schritt 2: Test laufen lassen, er muss fehlschlagen**

Run: `node --test tests/pruefung.test.js`
Erwartet: `# fail 1`, Fehler `Cannot find module '../pruefung.js'`.

- [ ] **Schritt 3: Prüfung schreiben**

Datei `pruefung.js`:

```js
"use strict";
/* Prüfung der Spielwelt-Daten und Suchlauf auf Lösbarkeit. Nur für Tests in Node, wird nicht im Browser geladen. */
const WELT=require('./welt.js');

const ARTEN=['ansehen','gegenstand','figur','raetsel','ausgang'];
const ZEILE=/^[ETPK]\|\S/; // Sprecher E Erzählerin, T Tschaikowski, P Pip, K Mäusekönig, dann "|" und Text

/* Strukturfehler in den Daten, als Liste von Sätzen. Leer heißt: in Ordnung. */
function pruefen(R,K,start){
  const f=[],gibt=new Set(),flaggen=new Set();
  for(const[rid,r]of Object.entries(R)){
    if(!r.weg||r.weg.length<2)f.push(rid+': Laufbahn braucht mindestens 2 Punkte');
    const ids=new Set();
    for(const o of r.orte){
      const k=WELT.key(rid,o.id);
      if(ids.has(o.id))f.push(k+': doppelte Ort-ID');ids.add(o.id);
      if(!ARTEN.includes(o.art))f.push(k+': unbekannte Art '+o.art);
      if(o.gibt)gibt.add(o.gibt);if(o.flagge)flaggen.add(o.flagge);
      if(o.hinweise&&o.hinweise.length!==3)f.push(k+': Hinweise brauchen genau 3 Stufen');
      if(o.art==='ausgang'){const[zr,ze]=o.ziel||[];
        if(!R[zr])f.push(k+': Zielraum fehlt: '+zr);else if(!R[zr].eingaenge[ze])f.push(k+': Eingang fehlt: '+zr+'.'+ze)}
      if(o.art==='raetsel'&&!o.raetsel)f.push(k+': Rätsel fehlt');
      if(o.art==='figur'&&!(o.reaktionen&&o.reaktionen.length))f.push(k+': Figur ohne Reaktionen');
      for(const z of WELT.zeilenVon(o))if(!ZEILE.test(z))f.push(k+': Zeile ohne gültigen Sprecher: '+z)}}
  for(const k of K)gibt.add(k.ergibt);
  for(const[rid,r]of Object.entries(R))for(const o of r.orte){
    for(const n of o.braucht||[])if(!flaggen.has(n))f.push(WELT.key(rid,o.id)+': unbekannte Flagge '+n);
    if(o.mit&&!gibt.has(o.mit))f.push(WELT.key(rid,o.id)+': unbekannter Gegenstand '+o.mit)}
  for(const k of K){
    if(!gibt.has(k.a)||!gibt.has(k.b))f.push('Kombination '+k.a+'+'+k.b+': unbekannter Gegenstand');
    for(const z of WELT.zeilenKombi(k))if(!ZEILE.test(z))f.push('Kombination '+k.a+'+'+k.b+': Zeile ohne gültigen Sprecher: '+z)}
  if(!R[start.raum]||!R[start.raum].eingaenge[start.eingang])f.push('Start fehlt');
  return f}

/* Alle Texte eines Raums, die gesprochen werden (ohne Sprecherkürzel), samt Rätselfragen */
function texte(r){
  const aus=[];
  for(const o of r.orte){
    for(const z of WELT.zeilenVon(o))aus.push(z.slice(z.indexOf('|')+1));
    const q=o.raetsel,frage=q&&(q.code||q.choice||q.hear||q.order||q.pairs);
    if(frage)aus.push(frage)}
  return aus}

/* Suchlauf über alle Zustände. Ein Zustand ohne Weg zum Ziel ist eine Sackgasse. */
const zk=z=>[z.raum,[...z.tasche].sort(),Object.keys(z.flaggen).sort(),Object.keys(z.erledigt).sort(),[...z.blaetter].sort()].map(x=>JSON.stringify(x)).join('|');
function schritte(z,R,K){
  const aus=[];
  const probiere=f=>{const c=WELT.klon(z);f(c);if(zk(c)!==zk(z))aus.push(c)};
  for(const o of R[z.raum].orte)
    for(const b of[null,...(o.mit&&z.tasche.includes(o.mit)?[o.mit]:[])])
      probiere(c=>{const r=WELT.ausloesen(c,R,o.id,b);if(r.art==='raetsel')WELT.geloest(c,R,o.id)});
  for(const a of z.tasche)for(const b of z.tasche)if(a<b)probiere(c=>WELT.kombinieren(c,K,a,b));
  return aus}
function loesbar(R,K,start,ziel){
  const z0=WELT.neu(R,start),k0=zk(z0),zust=new Map([[k0,z0]]),kanten=new Map(),warte=[z0];
  while(warte.length){
    const z=warte.pop(),nach=new Set();
    for(const c of schritte(z,R,K)){const kc=zk(c);nach.add(kc);if(!zust.has(kc)){zust.set(kc,c);warte.push(c)}}
    kanten.set(zk(z),nach)}
  const gut=new Set([...zust].filter(([,z])=>ziel(z)).map(([k])=>k));
  for(let neuer=true;neuer;){neuer=false;
    for(const[k,nach]of kanten)if(!gut.has(k)&&[...nach].some(n=>gut.has(n))){gut.add(k);neuer=true}}
  return{
    loesbar:gut.has(k0),zustaende:zust.size,
    sackgassen:[...zust].filter(([k])=>!gut.has(k)).map(([,z])=>({raum:z.raum,tasche:z.tasche.slice(),flaggen:Object.keys(z.flaggen)})),
    raeume:[...new Set([...zust.values()].map(z=>z.raum))]}}

module.exports={pruefen,texte,loesbar};
```

- [ ] **Schritt 4: Tests laufen lassen**

Run: `node --test tests/pruefung.test.js`
Erwartet: `# tests 7`, `# pass 7`, `# fail 0`.

- [ ] **Schritt 5: Commit**

```sh
git add pruefung.js tests/pruefung.test.js
git commit -m "kern: Datenprüfung und Lösbarkeits-Suchlauf (pruefung.js)"
```

### Aufgabe K3: Inhalt des Prototyps

**Dateien:** Create `tests/raeume.test.js`, `tests/vertonung.test.js`. Replace `raeume.js` (bisher leeres Gerüst).

Der Prototyp: Markt (`szene0`), Theaterbüro (`szene2`), Arbeitszimmer (`szene1`). Pip erscheint, ein halbes Notenblatt liegt am Stand, die andere Hälfte im Papierkorb, die Schublade hat ein Zahlenschloss (Jahr vom Kalender), die Tür braucht den Schlüssel, am Klavier läuft ein Hörrätsel, am Notenpult endet der Prototyp. Alle drei Darstellungen von Ausgängen kommen vor (Karte, Tür, Platz).

- [ ] **Schritt 1: Test für den Inhalt schreiben**

Datei `tests/raeume.test.js`:

```js
/* Tests für den Inhalt in raeume.js (Prototyp): Struktur, Lösbarkeit, Dateien. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const PRUEFUNG=require('../pruefung.js');
const{RAEUME,KOMBI,GEGENSTAENDE,KARTE,START,ZIEL}=require('../raeume.js');
const wurzel=path.join(__dirname,'..');
const da=f=>assert.ok(fs.existsSync(path.join(wurzel,f)),'Datei fehlt: '+f);

test('Struktur der Räume ist in Ordnung',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(RAEUME,KOMBI,START),[]);
});

test('Der Prototyp ist lösbar, ohne Sackgasse, und führt durch alle Räume',()=>{
  const r=PRUEFUNG.loesbar(RAEUME,KOMBI,START,ZIEL);
  assert.equal(r.loesbar,true);
  assert.deepEqual(r.sackgassen,[]);
  assert.deepEqual(r.raeume.sort(),Object.keys(RAEUME).sort());
});

test('Alle drei Darstellungen von Ausgängen kommen vor',()=>{
  const d=new Set();
  for(const r of Object.values(RAEUME))for(const o of r.orte)if(o.art==='ausgang')d.add(o.darstellung);
  assert.deepEqual([...d].sort(),['karte','platz','tuer']);
});

test('Jeder Gegenstand, den ein Ort oder eine Kombination liefert oder verlangt, hat einen Namen und ein Zeichen',()=>{
  const ids=new Set();
  for(const r of Object.values(RAEUME))for(const o of r.orte){if(o.gibt)ids.add(o.gibt);if(o.mit)ids.add(o.mit)}
  for(const k of KOMBI){ids.add(k.a);ids.add(k.b);ids.add(k.ergibt)}
  for(const i of ids)assert.ok(GEGENSTAENDE[i]&&GEGENSTAENDE[i].name&&GEGENSTAENDE[i].e,'Gegenstand ohne Eintrag: '+i);
});

test('Bilder, Klänge und Figuren existieren',()=>{
  for(const r of Object.values(RAEUME)){
    da(r.bild);
    for(const o of r.orte)if(o.raetsel&&o.raetsel.clip)da('audio/'+o.raetsel.clip+'.mp3');
  }
  for(const f of['pip','tsch','erz','koenig'])da('img/fig/'+f+'.webp');
});

test('Die Karte kennt jeden Raum und jeder Kartenpunkt liegt auf dem Pfad',()=>{
  for(const raum of Object.keys(RAEUME))assert.ok(KARTE.punkte[KARTE.raumPunkt[raum]],'Raum ohne Kartenpunkt: '+raum);
  for(const[x,y]of Object.values(KARTE.punkte).map(p=>p.slice(0,2)))
    assert.ok(KARTE.pfad.some(([px,py])=>px===x&&py===y),'Kartenpunkt nicht auf dem Pfad: '+x+','+y);
});
```

- [ ] **Schritt 2: Test laufen lassen, er muss teilweise fehlschlagen**

Run: `node --test tests/raeume.test.js`
Erwartet: `# tests 6`, `# fail 3` (Struktur, Lösbarkeit, drei Darstellungen), solange `raeume.js` noch das leere Gerüst ist.

- [ ] **Schritt 3: Inhalt schreiben**

Datei `raeume.js` (ersetzt das Gerüst):

```js
"use strict";
/* Prototyp der Spielwelt: Markt → Theaterbüro → Arbeitszimmer. Koordinaten 160×100.
   Die Texte laufen ohne Aufnahme (fertig:false), außer wo ein vorhandener Satz wiederverwendet wird.
   Sprecher wie in data.js: E Erzählerin, T Tschaikowski, P Pip, K Mäusekönig. */
const RAEUME={
 markt:{titel:'Weihnachtsmarkt',bild:'img/szene0.jpg',fertig:false,snow:18,
  weg:[[8,88],[80,84],[152,88]],
  eingaenge:{start:[60,86],zurueck:[30,86]},
  orte:[
   {id:'hebel',art:'ansehen',x:137,y:45,cap:'Nussknacker',lines:[
     'E|Sankt Petersburg, Dezember 1892. Auf dem Weihnachtsmarkt riecht es nach Zimt und Schnee.',
     'E|An einem Stand steht ein geschnitzter Nussknacker. Du drückst den Hebel in seinem Rücken. Knack!',
     'P|Hallo! Ich bin Pip, die Maus aus dem Theater. Der Mäusekönig hat die Notenblätter gestohlen. Hilfst du mir, sie zurückzuholen?']},
   {id:'stand',art:'gegenstand',x:116,y:70,cap:'Marktstand',gibt:'blatt_a',lines:[
     'E|Unter dem Stand liegt ein halbes Notenblatt. Es ist in der Mitte abgerissen.',
     'P|Das war bestimmt der Mäusekönig! Behalte es, die andere Hälfte finden wir sicher.'],
    hinweise:['P|Sieh dich am Marktstand um.','P|Unter dem Stand liegt etwas Weißes.','P|Tippe auf den Marktstand, dort liegt ein halbes Notenblatt.']},
   {id:'zum_theater',art:'ausgang',x:22,y:62,cap:'Zum Theater',darstellung:'karte',ziel:['buero','markt']}]},

 buero:{titel:'Theaterbüro',bild:'img/szene2.jpg',fertig:false,
  weg:[[10,90],[70,86],[140,90]],
  eingaenge:{markt:[24,88],tuer:[132,88]},
  orte:[
   {id:'kalender',art:'ansehen',x:119,y:32,cap:'Kalender',lines:['E|Ein Wandkalender. Oben steht das Jahr: 1892.']},
   {id:'schublade',art:'raetsel',x:96,y:62,cap:'Schublade',gibt:'schluessel',
    raetsel:{code:'Die Schublade hat ein Zahlenschloss mit vier Stellen. Welches Jahr steht auf dem Kalender?',ans:'1892',why:'P|Sieh dir den Kalender an der Wand an.'},
    nach:['E|Klick! In der Schublade liegt ein kleiner Schlüssel.'],
    hinweise:['P|Die Schublade hat ein Zahlenschloss. Wo steht hier eine Jahreszahl?','P|Schau dir den Kalender an der Wand an.','P|Auf dem Kalender steht 1892. Gib die Zahl am Schloss ein.']},
   {id:'papierkorb',art:'gegenstand',x:30,y:80,cap:'Papierkorb',gibt:'blatt_b',lines:['E|Im Papierkorb liegt die andere Hälfte des Notenblatts!'],
    hinweise:['P|Im Papierkorb liegt manchmal etwas Wichtiges.','P|Sieh in den Papierkorb unten links.','P|Tippe auf den Papierkorb, dort liegt die zweite Hälfte.']},
   {id:'tuer',art:'ausgang',x:148,y:58,cap:'Tür',darstellung:'tuer',ziel:['arbeitszimmer','tuer'],mit:'schluessel',
    sperrgrund:'P|Die Tür zu Tschaikowskis Arbeitszimmer ist abgeschlossen. Wir brauchen einen Schlüssel!',
    hinweise:['P|Such im Büro nach einem Schlüssel.','P|Die Schublade am Schreibtisch hat ein Zahlenschloss.','P|Tippe unten den Schlüssel an und dann die Tür.']},
   {id:'zum_markt',art:'ausgang',x:12,y:62,cap:'Zum Markt',darstellung:'karte',ziel:['markt','zurueck']}]},

 arbeitszimmer:{titel:'Tschaikowskis Arbeitszimmer',bild:'img/szene1.jpg',fertig:false,
  weg:[[10,92],[70,88],[150,92]],
  eingaenge:{tuer:[18,90]},
  orte:[
   {id:'tsch',art:'figur',x:82,y:68,cap:'Tschaikowski',reaktionen:[
     ['T|Schön, dass du da bist! Der Mäusekönig hat auch mein erstes Notenblatt zerrissen.'],
     ['T|Spiel mir erst den Marsch auf dem Klavier vor, dann lege das Blatt auf das Notenpult.'],
     ['T|Ein Komponist braucht Geduld, mein Gehilfe.']]},
   {id:'klavier',art:'raetsel',x:126,y:56,cap:'Klavier',flagge:'klavier_gespielt',
    raetsel:{hear:'Welches ist das?',clip:'nk/marsch',a:['Marsch','Blumenwalzer','Arabischer Tanz'],why:'T|Gleichmäßige Schritte: der Marsch.'},
    nach:['T|Richtig, das war der Marsch! So beginnt das Fest im Ballett.'],
    hinweise:['P|Das Klavier spielt dir etwas vor.','P|Tippe auf das Klavier und höre genau hin.','P|Gleichmäßig wie Schritte: Das ist der Marsch.']},
   {id:'notenpult',art:'ansehen',x:112,y:46,cap:'Notenpult',braucht:['klavier_gespielt'],mit:'notenblatt',blatt:'b1',
    sperrgrund:'P|Das Notenpult ist noch leer. Hier fehlt etwas zum Spielen.',
    lines:['E|Du legst das Notenblatt auf das Pult. Es passt genau!','T|Das erste Blatt von sieben! Danke, mein Gehilfe.'],
    hinweise:['P|Auf dem Markt und im Büro lagen zwei Papierhälften.','P|Die Hälften lassen sich zusammenfügen: Tippe eine an und dann die andere.','P|Tippe das ganze Blatt unten an und dann das Notenpult.']},
   {id:'treppe',art:'ausgang',x:20,y:72,cap:'Zurück ins Büro',darstellung:'platz',ziel:['buero','tuer']}]}
};

const KOMBI=[
 {a:'blatt_a',b:'blatt_b',ergibt:'notenblatt',lines:['E|Die beiden Hälften passen genau zusammen: ein ganzes Notenblatt!'],
  hinweise:['P|Du hast zwei Papierhälften. Passen sie zusammen?','P|Tippe die eine Hälfte unten an und dann die andere.','P|Tippe das halbe Blatt an und danach die andere Hälfte.']}
];

const GEGENSTAENDE={
 blatt_a:{name:'Halbes Notenblatt (oben)',e:'📄'},
 blatt_b:{name:'Halbes Notenblatt (unten)',e:'📃'},
 notenblatt:{name:'Notenblatt',e:'📜'},
 schluessel:{name:'Schlüssel',e:'🔑'}
};

/* Karte für Ausgänge mit darstellung:'karte': Punkte (x, y, Name), Pfad dazwischen, Raum → Punkt */
const KARTE={
 punkte:{markt:[28,74,'Weihnachtsmarkt'],theater:[124,28,'Mariinski-Theater']},
 pfad:[[28,74],[58,68],[88,52],[124,28]],
 raumPunkt:{markt:'markt',buero:'theater',arbeitszimmer:'theater'}
};

const START={raum:'markt',eingang:'start'};
const ZIEL=z=>z.blaetter.includes('b1');
if(typeof module!=='undefined')module.exports={RAEUME,KOMBI,GEGENSTAENDE,KARTE,START,ZIEL};
```

- [ ] **Schritt 4: Test laufen lassen**

Run: `node --test tests/raeume.test.js`
Erwartet: `# tests 6`, `# pass 6`, `# fail 0`.

- [ ] **Schritt 5: Test für freigegebene Räume schreiben**

Räume mit `fertig:true` müssen vollständig vertont sein, Entwürfe (`fertig:false`) nicht. Dieser Test besteht sofort, weil kein Raum freigegeben ist. Er schützt spätere Freigaben.

Datei `tests/vertonung.test.js`:

```js
/* Räume mit fertig:true müssen vollständig vertont sein. Entwürfe (fertig:false) brauchen noch keine Aufnahmen. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const PRUEFUNG=require('../pruefung.js'),{RAEUME,KOMBI}=require('../raeume.js'),WELT=require('../welt.js');
const{welt}=require('./beispielwelt.js');
const wurzel=path.join(__dirname,'..');
/* wie hash() in app.js */
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(16).padStart(8,'0')};
const vertont=t=>fs.existsSync(path.join(wurzel,'audio/vo',hash(t)+'.mp3'));
const ohneAufnahme=raum=>PRUEFUNG.texte(raum).filter(t=>!vertont(t));

test('der Hash passt zu vorhandenen Aufnahmen',()=>{
  assert.ok(vertont('Richtig!'));
  assert.ok(!vertont('Dieser Satz wurde nie aufgenommen.'));
});

test('ohneAufnahme findet unvertonte Texte in der Beispielwelt',()=>{
  assert.deepEqual(ohneAufnahme(welt().a),PRUEFUNG.texte(welt().a));
});

test('freigegebene Räume sind vollständig vertont',()=>{
  for(const[id,r]of Object.entries(RAEUME))if(r.fertig)assert.deepEqual(ohneAufnahme(r),[],id+': Texte ohne Aufnahme');
});

test('Kombinationstexte sind vertont, sobald alle Räume freigegeben sind',()=>{
  if(!Object.values(RAEUME).every(r=>r.fertig))return;
  const fehlt=KOMBI.flatMap(WELT.zeilenKombi).map(z=>z.slice(z.indexOf('|')+1)).filter(t=>!vertont(t));
  assert.deepEqual(fehlt,[]);
});
```

- [ ] **Schritt 6: Gegenprobe, dass der Test wirkt**

```sh
sed -i '' "s/szene0.jpg',fertig:false/szene0.jpg',fertig:true/" raeume.js
node --test tests/vertonung.test.js
```
Erwartet: `# fail 1`, Meldung `markt: Texte ohne Aufnahme`.

```sh
sed -i '' "s/szene0.jpg',fertig:true/szene0.jpg',fertig:false/" raeume.js
node --test tests/vertonung.test.js
```
Erwartet: `# tests 4`, `# pass 4`, `# fail 0`.

- [ ] **Schritt 7: Commit**

```sh
git add raeume.js tests/raeume.test.js tests/vertonung.test.js
git commit -m "kern: Inhalt des Prototyps (drei Räume) mit Lösbarkeitstest"
```

### Aufgabe K4: Abschluss

**Dateien:** Modify `docs/arbeit/kern.md`.

- [ ] **Schritt 1: Alles zusammen laufen lassen**

Run: `npm test`
Erwartet: `OK: 171 Texte vertont, alle Dateien vorhanden` und `# tests 27`, `# pass 27`, `# fail 0` (welt 10, pruefung 7, raeume 6, vertonung 4).

- [ ] **Schritt 2: Strangdatei aktualisieren**

Datei `docs/arbeit/kern.md` komplett ersetzen:

```markdown
# Strang kern

Stand: Aufgaben K1 bis K4 sind erledigt. Regeln (`welt.js`), Prüfung (`pruefung.js`) und der Prototyp-Inhalt (`raeume.js`, drei Räume) liegen vor. 27 Tests sind grün (welt 10, pruefung 7, raeume 6, vertonung 4).
Plan: `docs/superpowers/plans/2026-12-13-spielwelt-02-kern.md`. Meine Dateien: Tabelle in `AGENTS.md`.

## Nächster Schritt
Warten auf die Zusammenführung durch den Auftraggeber. Danach beginnt das Drehbuch (M2 in `ROADMAP.md`): Raumplan aller Akte in `raeume.js`, jeder Raum mit `fertig:false`, bis der Auftraggeber freigibt.

## Blockiert durch
Nichts.

## Wünsche an andere Stränge
Strang ansicht kann ab jetzt `git merge strang/kern` nutzen.

## Notizen
Neue Texte bleiben ungesprochen, solange der Raum `fertig:false` hat. Die Hinweisstufen (`hinweise`) müssen genau drei Zeilen haben, sonst meldet `pruefen` einen Fehler.
```

- [ ] **Schritt 3: Commit**

```sh
git add docs/arbeit/kern.md
git commit -m "kern: Strangdatei aktualisiert"
```
