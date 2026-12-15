# Strang kern: Prototyp 2 Implementation Plan

> **Für Ausführende:** Nutze superpowers:subagent-driven-development oder superpowers:executing-plans. Die Schritte haben Kästchen. Test zuerst, dann Code. Übersicht und Regeln: `2026-12-14-ueberarbeitung-00-uebersicht.md`, `AGENTS.md`.

**Ziel:** Die Regeln und Daten für Karte, Hören-Orte, Notizbuch, Pips Irrweg und die Rätselart „Welches Stück passt?“ in `welt.js`, `pruefung.js` und `raeume.js`, dazu der Inhalt des Akt-1-Ausschnitts.

**Architektur:** `welt.js` bleibt ohne DOM. Neue Funktionen: `karteWeg`, `stationVon`, `reise`, `zaehle`, `notizbuch`; neue Ort-Art `hoeren`; `hinweis` kennt `irre`. `pruefung.js` prüft die neuen Daten und der Suchlauf rechnet mit der Karte und nur mit wirksamen Flaggen. Der Katalog liegt in `raeume.js`.

**Technik:** `node --test`. Arbeitsordner `.worktrees/kern`, Branch `strang/kern`. Qualitätstor vor jedem Commit: `npm test`.

**Teststand vorher:** 233 Unit-Tests grün (Stand `d97a524`).

Befehl für den Testlauf in diesem Plan: `npm test 2>&1 | grep -E "^# (tests|pass|fail)|^not ok"`. „Erwartet: rot“ heißt: mindestens ein `not ok`, und zwar mit dem genannten Namen.

---

### Aufgabe K7: Karte, Wege und Reise

**Dateien:** Ändern `welt.js`, `pruefung.js`, `tests/welt.test.js`, `tests/pruefung.test.js`.

Datenformat (kommt in `raeume.js` mit K12):
```js
const KARTE={
 stationen:{markt:{name:'Weihnachtsmarkt',x:28,y:74,einstieg:['markt','start']}, ...},
 wege:[['markt','theater',[[58,68],[88,52]]], ...], // [von, nach, Wegpunkte]
 raumStation:{markt:'markt',buero:'theater',arbeitszimmer:'theater'}
};
```
Ein Ausgang mit `ziel:'karte'` öffnet die Karte, ein fester Zielraum entfällt.

- [ ] **Schritt 1: Tests für `welt.js` schreiben** (an `tests/welt.test.js` anhängen)

```js
/* K7 Karte */
const KT={stationen:{a:{name:'A',x:10,y:10,einstieg:['r1','e']},b:{name:'B',x:50,y:10,einstieg:['r2','e']},c:{name:'C',x:90,y:10,einstieg:['r3','e']},d:{name:'D',x:90,y:60,einstieg:['r3','e']}},
  wege:[['a','b',[[30,14]]],['b','c',[]],['c','d',[[96,30],[92,45]]]],raumStation:{r1:'a',r2:'b',r3:'c'}};
const kartenWelt=()=>{
  const raum=p=>({titel:'R',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{e:p},orte:[]});
  const R={r1:raum([5,50]),r2:raum([6,50]),r3:raum([7,50])};
  R.r1.orte.push({id:'raus',art:'ausgang',x:90,y:50,cap:'Hinaus',darstellung:'karte',ziel:'karte'});
  return R};

test('karteWeg: kürzester Weg über die Wegpunkte, in beide Richtungen',()=>{
  assert.deepEqual(WELT.karteWeg(KT,'a','d'),[[10,10],[30,14],[50,10],[90,10],[96,30],[92,45],[90,60]]);
  assert.deepEqual(WELT.karteWeg(KT,'d','a'),[[90,60],[92,45],[96,30],[90,10],[50,10],[30,14],[10,10]]);
  assert.deepEqual(WELT.karteWeg(KT,'b','b'),[[50,10]]);
});

test('karteWeg: unbekannte oder nicht verbundene Station gibt null',()=>{
  assert.equal(WELT.karteWeg(KT,'a','x'),null);
  assert.equal(WELT.karteWeg(KT,'constructor','a'),null);
  assert.equal(WELT.karteWeg({...KT,wege:[]},'a','b'),null);
});

test('stationVon: Station eines Raums, sonst null',()=>{
  assert.equal(WELT.stationVon(KT,'r2'),'b');
  assert.equal(WELT.stationVon(KT,'zz'),null);
  assert.equal(WELT.stationVon(KT,'constructor'),null);
});

test('Ausgang mit ziel karte: meldet die Karte und ändert den Raum nicht',()=>{
  const R=kartenWelt(),z=WELT.neu(R,{raum:'r1',eingang:'e'});
  assert.deepEqual(WELT.ausloesen(z,R,'raus'),{art:'karte',von:'r1'});
  assert.equal(z.raum,'r1');
});

test('reise: Raum und Position am Einstieg der Station, eine unbekannte Station ändert nichts',()=>{
  const R=kartenWelt(),z=WELT.neu(R,{raum:'r1',eingang:'e'});
  assert.deepEqual(WELT.reise(z,R,KT,'b'),{ok:true,raum:'r2',eingang:'e'});
  assert.equal(z.raum,'r2');assert.deepEqual(z.pos,[6,50]);
  assert.deepEqual(WELT.reise(z,R,KT,'x'),{ok:false});assert.equal(z.raum,'r2');
});
```

- [ ] **Schritt 2: Testlauf, erwartet rot** (`karteWeg is not a function`, `reise is not a function`, der Ausgang wirft).

- [ ] **Schritt 3: Code in `welt.js`**

Im Kopfkommentar unter „Gespräch:“ ergänzen: `Karte: karteWeg liefert den Linienzug zwischen zwei Stationen, stationVon die Station eines Raums, reise setzt Raum und Position an den Einstieg einer Station. Ein Ausgang mit ziel:'karte' meldet {art:'karte'} und ändert nichts.` Dann in der IIFE, vor `return{...}`:

```js
  /* Karte: Stationen mit Wegen */
  const istStation=(K,s)=>Object.prototype.hasOwnProperty.call(K.stationen,s);
  function karteWeg(K,von,nach){
    if(!istStation(K,von)||!istStation(K,nach))return null;
    const S=K.stationen,pkt=s=>[S[s].x,S[s].y];
    if(von===nach)return[pkt(von)];
    const nachbarn=s=>K.wege.flatMap(([a,b,via])=>a===s?[[b,via]]:b===s?[[a,[...via].reverse()]]:[]);
    const vor=new Map([[von,null]]),warte=[von];
    while(warte.length){const s=warte.shift();
      for(const[t,via]of nachbarn(s))if(!vor.has(t)){vor.set(t,[s,via]);warte.push(t)}}
    if(!vor.has(nach))return null;
    const kette=[];
    for(let s=nach;vor.get(s);s=vor.get(s)[0])kette.unshift([vor.get(s)[1],s]);
    return kette.reduce((pts,[via,s])=>[...pts,...via,pkt(s)],[pkt(von)])}
  const stationVon=(K,raum)=>Object.prototype.hasOwnProperty.call(K.raumStation,raum)?K.raumStation[raum]:null;
  function reise(z,R,K,station){
    if(!istStation(K,station))return{ok:false};
    const[r,e]=K.stationen[station].einstieg;z.pos=eingang(R,r,e);z.raum=r;
    return{ok:true,raum:r,eingang:e}}
```
und in `ausloesen` im Fall `'ausgang'` als erste Zeile nach `case 'ausgang':{`:
```js
        if(o.ziel==='karte'){wirkung(z,raum,o);return{art:'karte',von:raum}}
```
Export-Zeile um `karteWeg,stationVon,reise` erweitern.

- [ ] **Schritt 4: Testlauf, erwartet grün** (alle 5 neuen und alle alten).

- [ ] **Schritt 5: Tests für `pruefung.js`** (an `tests/pruefung.test.js` anhängen)

```js
/* K7 Karte */
const karteT=()=>({stationen:{sa:{name:'Anfang',x:20,y:50,einstieg:['a','start']},sb:{name:'Ende',x:120,y:50,einstieg:['b','tuer']}},wege:[['sa','sb',[[70,40]]]],raumStation:{a:'sa',b:'sb'}});
const mitKarte=()=>{const R=welt();R.a.orte.push({id:'karte',art:'ausgang',x:50,y:20,cap:'Karte',darstellung:'karte',ziel:'karte'});return R};
const KARTENFAELLE=[
 ['Ausgang karte ohne Karte',(R,E)=>{delete E.karte},'a.karte: ziel karte, aber keine Karte übergeben'],
 ['Station ohne name',(R,E)=>{E.karte.stationen.sa.name=''},'Karte: Station sa: name fehlt'],
 ['Station x außerhalb',(R,E)=>{E.karte.stationen.sa.x=161},'Karte: Station sa: x muss eine Zahl von 0 bis 160 sein'],
 ['einstieg mit unbekanntem Raum',(R,E)=>{E.karte.stationen.sa.einstieg=['zz','start']},'Karte: Station sa: einstieg zz.start fehlt'],
 ['einstieg mit unbekanntem Eingang',(R,E)=>{E.karte.stationen.sa.einstieg=['a','nirgends']},'Karte: Station sa: einstieg a.nirgends fehlt'],
 ['Weg nennt unbekannte Station',(R,E)=>{E.karte.wege[0][1]='sx'},'Karte: Weg sa-sx: unbekannte Station sx'],
 ['Wegpunkt außerhalb',(R,E)=>{E.karte.wege[0][2]=[[200,40]]},'Karte: Weg sa-sb: Wegpunkt 1 muss [x,y] im Bereich sein'],
 ['raumStation mit unbekanntem Raum',(R,E)=>{E.karte.raumStation.zz='sa'},'Karte: raumStation nennt unbekannten Raum zz'],
 ['raumStation mit unbekannter Station',(R,E)=>{E.karte.raumStation.a='sx'},'Karte: raumStation nennt unbekannte Station sx'],
 ['Raum ohne Station',(R,E)=>{delete E.karte.raumStation.b},'Karte: Raum b gehört zu keiner Station'],
 ['Station ohne Verbindung',(R,E)=>{E.karte.stationen.sc={name:'C',x:5,y:5,einstieg:['a','start']}},'Karte: Station sc ist von sa aus nicht erreichbar'],
];
test('prüfen: eine gültige Karte und Ausgänge mit ziel karte ergeben keine Fehler',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(mitKarte(),KOMBI,START,{karte:karteT()}),[]);
});
for(const[wer,aendere,meldung]of KARTENFAELLE)test('prüfen: '+wer,()=>{
  const R=mitKarte(),E={karte:karteT()};aendere(R,E);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});

test('Suchlauf: ein Weg über die Karte ist lösbar, ohne Karte nicht',()=>{
  const bild=(id,o)=>({id,x:10,y:50,cap:id,...o});
  const R={
    a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[bild('raus',{art:'ausgang',darstellung:'karte',ziel:'karte'})]},
    b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte:[bild('da',{art:'ansehen',lines:['E|Angekommen.']})]}};
  const S={raum:'a',eingang:'start'},karte={stationen:{sa:{name:'A',x:10,y:10,einstieg:['a','start']},sb:{name:'B',x:50,y:10,einstieg:['b','e']}},wege:[['sa','sb',[]]],raumStation:{a:'sa',b:'sb'}};
  assert.deepEqual(PRUEFUNG.pruefen(R,[],S,{karte}),[]);
  const mit=PRUEFUNG.loesbar(R,[],S,z=>z.raum==='b',{karte});
  assert.equal(mit.loesbar,true);assert.deepEqual(mit.nie,[]);
  assert.equal(PRUEFUNG.loesbar(R,[],S,z=>z.raum==='b').loesbar,false);
});
```

- [ ] **Schritt 6: Testlauf, erwartet rot** (mehrere `prüfen: …`-Fälle und der Suchlauf-Test).

- [ ] **Schritt 7: Code in `pruefung.js`**

a) In `pruefeOrt`, Fall `ausgang`, die Zeile `if(!paar(o.ziel))fe('ziel fehlt oder ist kein Paar [Raum, Eingang]');` ersetzen durch:
```js
    if(o.ziel!=='karte'&&!paar(o.ziel))fe('ziel fehlt oder ist kein Paar [Raum, Eingang] (oder "karte")');
```
b) Neue Funktion vor `pruefen`:
```js
/* Die Karte: Stationen, Wege, Zuordnung der Räume; jede Station ist von der ersten aus erreichbar */
function pruefeKarte(K,R){
  const f=[],fe=m=>f.push('Karte: '+m);
  if(!(obj(K)&&obj(K.stationen)&&Array.isArray(K.wege)&&obj(K.raumStation)))return['Karte: stationen, wege und raumStation fehlen'];
  const ids=Object.keys(K.stationen);
  for(const[id,s]of Object.entries(K.stationen)){
    const m=t=>fe('Station '+id+': '+t);
    if(!obj(s)){m('kein Objekt');continue}
    if(!text(s.name))m('name fehlt');
    for(const[n,max]of[['x',BREITE],['y',HOEHE]])if(!zahl(s[n],max))m(n+' muss eine Zahl von 0 bis '+max+' sein');
    if(!paar(s.einstieg)||!hat((R[s.einstieg[0]]||{}).eingaenge,s.einstieg[1]))m('einstieg '+(Array.isArray(s.einstieg)?s.einstieg.join('.'):s.einstieg)+' fehlt')}
  K.wege.forEach((w,i)=>{
    if(!(Array.isArray(w)&&w.length===3&&Array.isArray(w[2])))return fe('Weg Nr. '+(i+1)+' muss [von, nach, [Wegpunkte]] sein');
    const[a,b,via]=w,m=t=>fe('Weg '+a+'-'+b+': '+t);
    for(const s of[a,b])if(!hat(K.stationen,s))m('unbekannte Station '+s);
    via.forEach((p,j)=>{if(!punkt(p))m('Wegpunkt '+(j+1)+' muss [x,y] im Bereich sein')})});
  for(const[raum,s]of Object.entries(K.raumStation)){
    if(!hat(R,raum))fe('raumStation nennt unbekannten Raum '+raum);
    if(!hat(K.stationen,s))fe('raumStation nennt unbekannte Station '+s)}
  for(const raum of Object.keys(R))if(!hat(K.raumStation,raum))fe('Raum '+raum+' gehört zu keiner Station');
  if(ids.length&&!f.length){
    const gut=new Set([ids[0]]),stapel=[ids[0]];
    while(stapel.length){const s=stapel.pop();for(const[a,b]of K.wege){const t=a===s?b:b===s?a:null;if(t&&!gut.has(t)){gut.add(t);stapel.push(t)}}}
    for(const id of ids)if(!gut.has(id))fe('Station '+id+' ist von '+ids[0]+' aus nicht erreichbar')}
  return f}
```
c) `pruefen(R,K,start)` wird `pruefen(R,K,start,extra={})`; vor `return f` einfügen `if(extra.karte)f.push(...pruefeKarte(extra.karte,R));` und den Aufruf `pruefeVerweise(R,K)` zu `pruefeVerweise(R,K,extra)` ändern. In `pruefeVerweise(R,K,extra={})` in der Schleife `for(const[,o,k]of orte){` nach der Zeile mit `o.art==='ausgang'&&paar(o.ziel)` einfügen:
```js
    if(o.art==='ausgang'&&o.ziel==='karte'&&!extra.karte)f.push(k+': ziel karte, aber keine Karte übergeben');
```
d) Suchlauf: `schritte` bekommt als letzten Parameter `karte`; in der Schleife `for(const b of[...])` nach dem Gespräch-Zweig einfügen:
```js
      if(o.art==='ausgang'&&o.ziel==='karte'&&karte)for(const s of Object.keys(karte.stationen))
        probiere(c=>{if(WELT.ausloesen(c,R,o.id,b).art==='karte')WELT.reise(c,R,karte,s)});
```
`loesbar(R,K,start,ziel,opt=50000)`: am Anfang
```js
  const max=typeof opt==='number'?opt:(opt&&opt.max)||50000,karte=opt&&typeof opt==='object'&&opt.karte||null;
```
die bisherige Verwendung von `max` bleibt, der Aufruf lautet `schritte(z,kz,R,K,wichtig,erreicht,karte)`.

- [ ] **Schritt 8: Testlauf, erwartet grün** (alle).

- [ ] **Schritt 9: Commit**
```bash
git add welt.js pruefung.js tests/welt.test.js tests/pruefung.test.js
git commit -m "kern: Karte mit Stationen, Wegen und Reise, Ausgang ziel karte (K7)"
```

---

### Aufgabe K8: Suchlauf mit wirksamen Flaggen

Warum: Flaggen, die in keiner Bedingung vorkommen (zum Beispiel `gelernt:…` ohne Folgen), verdoppeln sonst die Zustände. Ein Akt mit zehn solchen Flaggen überschreitet die Grenze von 50 000.

**Dateien:** Ändern `pruefung.js`, `tests/pruefung.test.js`.

- [ ] **Schritt 1: Test schreiben** (anhängen)

```js
test('Suchlauf: Flaggen ohne Bedingung bleiben aus dem Zustandsschlüssel',()=>{
  const info=Array.from({length:12},(_,i)=>({id:'i'+i,art:'ansehen',x:10+i*10,y:50,cap:'I'+i,lines:['E|x'],flagge:'info'+i}));
  const R={
    a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[...info,{id:'tor',art:'ausgang',x:5,y:5,cap:'Tor',ziel:['b','e']}]},
    b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte:[{id:'da',art:'ansehen',x:10,y:50,cap:'Da',lines:['E|Da.']}]}};
  const S={raum:'a',eingang:'start'};
  assert.deepEqual(PRUEFUNG.pruefen(R,[],S),[]);
  const r=PRUEFUNG.loesbar(R,[],S,z=>z.raum==='b');
  assert.equal(r.loesbar,true);assert.ok(r.zustaende<=4,'Zustände: '+r.zustaende);
});
```
- [ ] **Schritt 2: Testlauf, erwartet rot** (`Zustände: 8192` oder der Suchlauf bricht mit „mehr als 50000“ ab).

- [ ] **Schritt 3: Code in `pruefung.js`**

Neue Funktion vor `zk`:
```js
/* Flaggen, die irgendwo in einer Bedingung stehen. Nur sie gehören in den Zustandsschlüssel, die übrigen verdoppelten ihn nur. */
function wirksameFlaggen(R){
  const s=new Set(),liste=x=>Array.isArray(x)?x:[],nimm=x=>liste(x).forEach(f=>s.add(f));
  for(const r of Object.values(R))for(const o of r.orte){
    nimm(o.braucht);
    for(const x of liste(o.reaktionen))if(obj(x)){nimm(x.wenn);nimm(x.nicht)}
    for(const e of liste(o.start))if(obj(e)){nimm(e.wenn);nimm(e.nicht)}
    if(obj(o.knoten))for(const n of Object.values(o.knoten))for(const a of liste(n.optionen)){nimm(a.braucht);nimm(a.nicht)}}
  return s}
```
`zk` und alle Aufrufer bekommen einen Kontext statt `wichtig`:
```js
const zk=(z,ctx)=>JSON.stringify([z.raum,[...z.tasche].sort(),Object.keys(z.flaggen).filter(f=>ctx.wirksam.has(f)).sort(),Object.keys(z.erledigt).filter(k=>ctx.wichtig.has(k)).sort(),[...z.blaetter].sort()]);
```
In `schritte(z,kz,R,K,ctx,erreicht,karte)`, `gespraechZustaende(z,R,o,b,ctx)` und `loesbar` überall `wichtig` durch `ctx` ersetzen (`zk(c,ctx)`), in `loesbar` nach der Berechnung von `wichtig`: `const ctx={wichtig,wirksam:wirksameFlaggen(R)};`. Die Ausgabe der Sackgassen behält alle Flaggen (`Object.keys(z.flaggen)`).

- [ ] **Schritt 4: Testlauf, erwartet grün** (alle, auch die älteren Suchlauf-Tests).
- [ ] **Schritt 5: Commit** `git commit -am "kern: Suchlauf zählt nur Flaggen, die in einer Bedingung stehen (K8)"`

---

### Aufgabe K9: Hören-Orte, Katalog, Notizbuch, Zähler

**Dateien:** Ändern `welt.js`, `pruefung.js`, `tests/welt.test.js`, `tests/pruefung.test.js`.

Datenformat: Katalog (kommt in `raeume.js` mit K12):
```js
const KATALOG={
 melodien:{marsch:{name:'Marsch',fundort:'vom Weihnachtsmarkt',ausschnitt:'nk/marsch',summen:'mel/marsch-summen',takt:'4/4',noten:[['c5',2],…],aehnlich:[]}},
 wissen:{jahr1892:{text:'…',zusatz:false}},
 fragen:[{id:'f1',text:'…',wenn:['gehoert:marsch'],nicht:['kennt:marsch']}]
};
```
`noten`: Liste von `[Ton, Dauer in Achteln]`, Ton wie `c5`, `f#4`, `bb4` im Bereich **c4 bis c6** (so weit reicht das Notenbild); Dauer 1, 2, 3, 4, 6 oder 8. Die Töne füllen ganze Takte.

- [ ] **Schritt 1: Tests für `welt.js`** (anhängen an `tests/welt.test.js`)

```js
/* K9 Hören, Zähler, Notizbuch */
const KAT_T={
  melodien:{marsch:{name:'Marsch',fundort:'vom Weihnachtsmarkt',ausschnitt:'nk/marsch',summen:'mel/marsch-summen',takt:'4/4',noten:[['c5',2]],aehnlich:[]}},
  wissen:{jahr1892:{text:'Es ist das Jahr 1892.'},zar:{text:'Bis 1917 gab es einen Zaren.',zusatz:true}},
  fragen:[{id:'f1',text:'Was war das für eine Melodie?',wenn:['gehoert:marsch'],nicht:['kennt:marsch']}]};

test('Hören-Ort: setzt gehoert, meldet die Melodie, Zeilen nur beim ersten Mal',()=>{
  const{R,z}=ortWelt({art:'hoeren',melodie:'marsch',lines:['E|Eine Drehorgel.']});
  assert.deepEqual(tipp(z,R),{art:'hoeren',melodie:'marsch',erstmals:true,lines:['E|Eine Drehorgel.']});
  assert.equal(z.flaggen['gehoert:marsch'],true);
  assert.deepEqual(tipp(z,R),{art:'hoeren',melodie:'marsch',erstmals:false,lines:[]});
});

test('zaehle: zählt je Name und ergänzt fehlende oder kaputte Zähler',()=>{
  const{z}=ortWelt({});
  assert.deepEqual([WELT.zaehle(z,'eintraege'),WELT.zaehle(z,'eintraege'),WELT.zaehle(z,'andere')],[1,2,1]);
  z.zaehler=null;assert.equal(WELT.zaehle(z,'eintraege'),1);
  z.zaehler={verweise:'x',zuletzt:{},eintraege:'viele'};assert.equal(WELT.zaehle(z,'eintraege'),1);
});

test('notizbuch: Melodien erst ohne Namen, dann mit Namen; Gelerntes; offene Fragen verschwinden',()=>{
  const{z}=ortWelt({});
  assert.deepEqual(WELT.notizbuch(z,KAT_T),{melodien:[],gelernt:[],fragen:[]});
  z.flaggen['gehoert:marsch']=true;
  let n=WELT.notizbuch(z,KAT_T);
  assert.deepEqual(n.melodien.map(m=>[m.id,m.name,m.titel]),[['marsch',null,'Eine Melodie vom Weihnachtsmarkt']]);
  assert.deepEqual(n.fragen,[{id:'f1',text:'Was war das für eine Melodie?'}]);
  z.flaggen['kennt:marsch']=true;z.flaggen['gelernt:jahr1892']=true;z.flaggen['gelernt:zar']=true;
  n=WELT.notizbuch(z,KAT_T);
  assert.deepEqual(n.melodien.map(m=>[m.name,m.titel]),[['Marsch','Marsch']]);
  assert.deepEqual(n.gelernt,[{id:'jahr1892',text:'Es ist das Jahr 1892.',zusatz:false},{id:'zar',text:'Bis 1917 gab es einen Zaren.',zusatz:true}]);
  assert.deepEqual(n.fragen,[]);
});
```
- [ ] **Schritt 2: Testlauf, erwartet rot.**
- [ ] **Schritt 3: Code in `welt.js`**

In `wirkung` nach der Zeile mit `o.flagge`:
```js
    if(o.melodie)z.flaggen['gehoert:'+o.melodie]=true;
```
Im Kopfkommentar `Ort-Arten:` um `hoeren` ergänzen. In der IIFE neu:
```js
  /* Zähler im Spielstand (zaehler); fehlende oder kaputte Werte beginnen bei 0 */
  const zaehle=(z,name)=>{merke(z);z.zaehler[name]=(Number.isFinite(z.zaehler[name])?z.zaehler[name]:0)+1;return z.zaehler[name]};
  /* Notizbuch: eine Ansicht auf Flaggen und Katalog, kein eigener Speicher */
  function notizbuch(z,KAT){
    const f=n=>!!z.flaggen[n],ok=x=>(x.wenn||[]).every(f)&&!(x.nicht||[]).some(f);
    const melodien=Object.entries(KAT.melodien||{}).filter(([id])=>f('gehoert:'+id)).map(([id,m])=>{
      const benannt=f('kennt:'+id);
      return{id,name:benannt?m.name:null,titel:benannt?m.name:'Eine Melodie '+(m.fundort||'unterwegs'),ausschnitt:m.ausschnitt,summen:m.summen,takt:m.takt,noten:m.noten}});
    const gelernt=Object.entries(KAT.wissen||{}).filter(([id])=>f('gelernt:'+id)).map(([id,w])=>({id,text:w.text,zusatz:!!w.zusatz}));
    const fragen=(KAT.fragen||[]).filter(ok).map(q=>({id:q.id,text:q.text}));
    return{melodien,gelernt,fragen}}
```
In `ausloesen` im `switch` vor `default`:
```js
      case 'hoeren':{const erstmals=!z.flaggen['gehoert:'+o.melodie];wirkung(z,raum,o);return{art:'hoeren',melodie:o.melodie,erstmals,lines:erstmals?(o.lines||[]):[]}}
```
Export um `zaehle,notizbuch` erweitern.
- [ ] **Schritt 4: Testlauf, erwartet grün.**
- [ ] **Schritt 5: Tests für `pruefung.js`** (anhängen)

```js
/* K9 Hören-Orte und Katalog. Die Noten sind Testdaten, nicht die echten Melodien. */
const katOk=()=>({
  melodien:{
    marsch:{name:'Marsch',fundort:'vom Weihnachtsmarkt',ausschnitt:'nk/marsch',summen:'mel/marsch-summen',takt:'4/4',noten:[['c5',2],['e5',2],['g5',2],['e5',2]],aehnlich:[]},
    walzer:{name:'Blumenwalzer',fundort:'aus der Spieluhr',ausschnitt:'nk/walzer',summen:'mel/walzer-summen',takt:'3/4',noten:[['g4',1],['a4',1],['b4',2],['d5',2]],aehnlich:['marsch']}},
  wissen:{jahr:{text:'Es ist das Jahr 1892.'},zar:{text:'Bis 1917 gab es einen Zaren.',zusatz:true}},
  fragen:[{id:'f1',text:'Was war das für eine Melodie?',wenn:['gehoert:marsch'],nicht:['offen']}]});
const hoerWelt=()=>{const R=welt();R.a.orte.push({id:'orgel',art:'hoeren',x:50,y:50,cap:'Drehorgel',melodie:'marsch',lines:['E|Eine Drehorgel spielt.']});return R};
const orgelIn=R=>R.a.orte.find(o=>o.id==='orgel');
const HOERFAELLE=[
 ['Hören-Ort ohne melodie',(R,E)=>{delete orgelIn(R).melodie},'a.orgel: melodie fehlt'],
 ['Hören-Ort ohne lines',(R,E)=>{delete orgelIn(R).lines},'a.orgel: lines fehlt (Pflicht bei hoeren)'],
 ['Hören-Ort mit unbekannter Melodie',(R,E)=>{orgelIn(R).melodie='nirgends'},'a.orgel: unbekannte Melodie nirgends'],
 ['Melodie ohne name',(R,E)=>{E.katalog.melodien.marsch.name=''},'Katalog: Melodie marsch: name fehlt'],
 ['Melodie ohne summen',(R,E)=>{delete E.katalog.melodien.marsch.summen},'Katalog: Melodie marsch: summen fehlt'],
 ['takt kaputt',(R,E)=>{E.katalog.melodien.marsch.takt='vier'},'Katalog: Melodie marsch: takt muss wie 4/4 aussehen'],
 ['zu wenige Noten',(R,E)=>{E.katalog.melodien.marsch.noten=[['c5',2]]},'Katalog: Melodie marsch: noten brauchen mindestens 4 Töne'],
 ['Ton ungültig',(R,E)=>{E.katalog.melodien.marsch.noten[1]=['h5',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton h5'],
 ['Ton zu hoch (nur bis c6)',(R,E)=>{E.katalog.melodien.marsch.noten[1]=['d6',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton d6'],
 ['Ton zu tief (ab c4)',(R,E)=>{E.katalog.melodien.marsch.noten[1]=['b3',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton b3'],
 ['Dauer ungültig',(R,E)=>{E.katalog.melodien.marsch.noten[1]=['e5',5]},'Katalog: Melodie marsch: Note 2 hat eine ungültige Dauer 5'],
 ['Noten füllen keine ganzen Takte',(R,E)=>{E.katalog.melodien.marsch.noten[0]=['c5',1]},'Katalog: Melodie marsch: Noten füllen keine ganzen Takte (7 Achtel, Takt 4/4)'],
 ['aehnlich unbekannt',(R,E)=>{E.katalog.melodien.marsch.aehnlich=['x']},'Katalog: Melodie marsch: aehnlich nennt unbekannte Melodie x'],
 ['Wissen ohne text',(R,E)=>{E.katalog.wissen.jahr.text=''},'Katalog: Wissen jahr: text fehlt'],
 ['Frage ohne text',(R,E)=>{E.katalog.fragen[0].text=''},'Katalog: Frage f1: text fehlt'],
 ['Frage mit unbekannter Flagge',(R,E)=>{E.katalog.fragen[0].wenn=['gibt_es_nicht']},'Katalog: Frage f1: unbekannte Flagge gibt_es_nicht'],
];
test('prüfen: ein Hören-Ort und ein gültiger Katalog ergeben keine Fehler',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,{katalog:katOk()}),[]);
});
for(const[wer,aendere,meldung]of HOERFAELLE)test('prüfen: '+wer,()=>{
  const R=hoerWelt(),E={katalog:katOk()};aendere(R,E);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});
```
- [ ] **Schritt 6: Testlauf, erwartet rot.**
- [ ] **Schritt 7: Code in `pruefung.js`**

`ARTEN` um `'hoeren'` erweitern. In `pruefeOrt` nach dem Block für `gespraech`:
```js
  if(o.art==='hoeren'){
    if(!text(o.melodie))fe('melodie fehlt');
    if(!(Array.isArray(o.lines)&&o.lines.length))fe('lines fehlt (Pflicht bei hoeren)')}
```
Neue Funktion vor `pruefen`:
```js
const TON=/^(?:[a-g][#b]?[45]|c6)$/,DAUERN=[1,2,3,4,6,8]; // Bereich c4 bis c6: so weit reicht das Notenbild (ansicht.js, tonStufe)
/* Katalog: Melodien (Noten füllen ganze Takte), Wissen, Fragen. Die Flaggen der Fragen prüft pruefeVerweise. */
function pruefeKatalog(KAT){
  const f=[];
  if(!(obj(KAT)&&obj(KAT.melodien)&&obj(KAT.wissen)&&Array.isArray(KAT.fragen)))return['Katalog: melodien, wissen und fragen fehlen'];
  for(const[id,m]of Object.entries(KAT.melodien)){
    const fe=t=>f.push('Katalog: Melodie '+id+': '+t);
    if(!obj(m)){fe('kein Objekt');continue}
    for(const n of['name','fundort','ausschnitt','summen'])if(!text(m[n]))fe(n+' fehlt');
    const t=typeof m.takt==='string'?m.takt.match(/^(\d{1,2})\/(\d{1,2})$/):null;
    if(!t)fe('takt muss wie 4/4 aussehen');
    if(!Array.isArray(m.noten)||m.noten.length<4)fe('noten brauchen mindestens 4 Töne');
    else{
      let summe=0;
      m.noten.forEach((n,i)=>{
        if(!(Array.isArray(n)&&n.length===2))return fe('Note '+(i+1)+' muss [Ton, Dauer] sein');
        if(!(typeof n[0]==='string'&&TON.test(n[0])))fe('Note '+(i+1)+' hat einen ungültigen Ton '+n[0]);
        if(!DAUERN.includes(n[1]))fe('Note '+(i+1)+' hat eine ungültige Dauer '+n[1]);else summe+=n[1]});
      if(t&&8%(+t[2])===0&&summe%((+t[1])*8/(+t[2]))!==0)fe('Noten füllen keine ganzen Takte ('+summe+' Achtel, Takt '+m.takt+')')}
    if(!Array.isArray(m.aehnlich))fe('aehnlich muss eine Liste sein');
    else for(const a of m.aehnlich)if(!hat(KAT.melodien,a)||a===id)fe('aehnlich nennt unbekannte Melodie '+a)}
  for(const[id,w]of Object.entries(KAT.wissen))if(!(obj(w)&&text(w.text)))f.push('Katalog: Wissen '+id+': text fehlt');
  KAT.fragen.forEach((q,i)=>{if(!(obj(q)&&text(q.id)))f.push('Katalog: Frage Nr. '+(i+1)+': id fehlt');else if(!text(q.text))f.push('Katalog: Frage '+q.id+': text fehlt')});
  return f}
```
In `pruefen(R,K,start,extra={})` vor `return f`: `if(extra.katalog)f.push(...pruefeKatalog(extra.katalog));`. In `pruefeVerweise`: Flaggenmenge um `gehoert:` erweitern, plus Katalog-Prüfungen:
```js
// in der Menge flaggen zusätzlich:
...orte.filter(([,o])=>o.art==='hoeren'&&text(o.melodie)).map(([,o])=>'gehoert:'+o.melodie),
// nach der Schleife über die Orte:
  const KAT=extra.katalog;
  if(KAT&&obj(KAT.melodien)){
    for(const[,o,k]of orte)if(o.art==='hoeren'&&text(o.melodie)&&!hat(KAT.melodien,o.melodie))f.push(k+': unbekannte Melodie '+o.melodie);
    for(const q of liste(KAT.fragen).filter(obj))
      for(const n of[...liste(q.wenn),...liste(q.nicht)])if(!flaggen.has(n))f.push('Katalog: Frage '+q.id+': unbekannte Flagge '+n)}
```
- [ ] **Schritt 8: Testlauf, erwartet grün.**
- [ ] **Schritt 9: Commit** `git commit -am "kern: Hören-Orte, Katalog, Notizbuch und Zähler (K9)"`

---

### Aufgabe K10: Pips Irrweg

**Dateien:** Ändern `welt.js`, `pruefung.js`, `tests/welt.test.js`, `tests/pruefung.test.js`.

Format am Ort mit Hinweisen: `irre:{text:'P|…',ort:'bild',gestaendnis:'P|…'}`. Leitplanken aus dem Entwurf: selten (Chance 0,2 je Hinweis), nie auf der letzten Stufe, höchstens einmal je Sperre, Geständnis beim nächsten Antippen, der Irrweg führt zu einem Ort im selben Raum.

- [ ] **Schritt 1: Test für `welt.js`** (anhängen)

```js
/* K10 Pips Irrweg */
const irreWelt=()=>{
  const R={a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[
    {id:'schloss',art:'raetsel',x:10,y:50,cap:'Schloss',raetsel:{code:'?',ans:'1892'},hinweise:['P|h1','P|h2','P|h3'],irre:{text:'P|Es steht auf dem Bild!',ort:'bild',gestaendnis:'P|Das war ein Scherz.'}},
    {id:'bild',art:'ansehen',x:40,y:50,cap:'Bild',lines:['E|Ein Bild.']}]}};
  return{R,z:WELT.neu(R,START_A)}};

test('Irrweg: selten, nie auf der letzten Stufe, mit Geständnis, je Sperre nur einmal',()=>{
  const{R,z}=irreWelt(),h=zufall=>WELT.hinweis(z,R,[],zufall);
  assert.deepEqual(h(()=>0.5),{text:'P|h1',stufe:0});
  assert.deepEqual(h(()=>0.1),{text:'P|Es steht auf dem Bild!',stufe:1,irre:true,ort:'bild'});
  assert.deepEqual(h(()=>0.1),{text:'P|Das war ein Scherz.',stufe:1,gestaendnis:true});
  assert.deepEqual(h(()=>0.1),{text:'P|h2',stufe:1});
  assert.deepEqual(h(()=>0.1),{text:'P|h3',stufe:2});
});

test('Irrweg: ohne irre bleibt alles wie bisher, auch bei kleinem Zufallswert',()=>{
  const{R,z}=irreWelt();delete R.a.orte[0].irre;
  assert.deepEqual([WELT.hinweis(z,R,[],()=>0).text,WELT.hinweis(z,R,[],()=>0).text],['P|h1','P|h2']);
});
```
- [ ] **Schritt 2: Testlauf, erwartet rot.**
- [ ] **Schritt 3: Code in `welt.js`**: `hinweis` ersetzen durch

```js
  /* Pip: nächste Hinweisstufe für das, was gerade offen ist. Zählt je Sperre, bleibt auf Stufe 3.
     Ein Ort mit irre kann Pip (selten, nie auf der letzten Stufe, einmal je Sperre) in die Irre führen; beim nächsten Antippen gesteht er es. */
  const IRRE_CHANCE=0.2;
  function hinweis(z,R,K,zufall=Math.random){
    let h=null,kk=null,o=null;
    const kb=K.find(k=>k.hinweise&&z.tasche.includes(k.a)&&z.tasche.includes(k.b));
    if(kb){h=kb.hinweise;kk='h:k:'+kb.a+'+'+kb.b}
    else{o=raumVon(R,z.raum).orte.find(x=>x.hinweise&&!z.erledigt[key(z.raum,x.id)]);if(o){h=o.hinweise;kk='h:'+key(z.raum,o.id)}}
    if(!h)return null;
    const n=Math.min(z.stufe[kk]||0,h.length-1);
    if(o&&o.irre){
      const ik='i:'+kk;
      if(z.stufe[ik]===1){z.stufe[ik]=2;return{text:o.irre.gestaendnis,stufe:n,gestaendnis:true}}
      if(!z.stufe[ik]&&n<h.length-1&&zufall()<IRRE_CHANCE){z.stufe[ik]=1;return{text:o.irre.text,stufe:n,irre:true,ort:o.irre.ort}}}
    z.stufe[kk]=n+1;return{text:h[n],stufe:n}}
```
Im Kopfkommentar eine Zeile zu `irre` ergänzen.
- [ ] **Schritt 4: Testlauf, erwartet grün.**
- [ ] **Schritt 5: Tests für `pruefung.js`** (anhängen)

```js
/* K10 irre */
const irreOk=()=>{const R=welt();R.a.orte[0].irre={text:'P|Schau mal an der Tür!',ort:'tuer',gestaendnis:'P|Das war ein Scherz.'};return R};
const IRREFAELLE=[
 ['irre ohne Geständnis',R=>{delete R.a.orte[0].irre.gestaendnis},'a.dose: irre braucht text, gestaendnis und ort'],
 ['irre ohne Ort',R=>{delete R.a.orte[0].irre.ort},'a.dose: irre braucht text, gestaendnis und ort'],
 ['irre ohne Hinweise',R=>{delete R.a.orte[0].hinweise},'a.dose: irre braucht hinweise'],
 ['irre mit Zeile ohne Sprecher',R=>{R.a.orte[0].irre.text='Schau mal!'},'a.dose: Zeile ohne gültigen Sprecher: Schau mal!'],
 ['irre zeigt auf einen unbekannten Ort',R=>{R.a.orte[0].irre.ort='nirgends'},'a.dose: irre nennt unbekannten Ort nirgends'],
 ['irre zeigt auf den eigenen Ort',R=>{R.a.orte[0].irre.ort='dose'},'a.dose: irre darf nicht auf den eigenen Ort zeigen'],
];
test('prüfen: ein gültiger Irrweg ergibt keine Fehler',()=>{assert.deepEqual(PRUEFUNG.pruefen(irreOk(),KOMBI,START),[])});
for(const[wer,aendere,meldung]of IRREFAELLE)test('prüfen: '+wer,()=>{const R=irreOk();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START),meldung)});
```
- [ ] **Schritt 6: Testlauf, erwartet rot.**
- [ ] **Schritt 7: Code in `pruefung.js`**: in `pruefeOrt` nach dem Hören-Block
```js
  if(o.irre!==undefined){
    const ir=o.irre;
    if(!(obj(ir)&&text(ir.text)&&text(ir.gestaendnis)&&text(ir.ort)))fe('irre braucht text, gestaendnis und ort');
    else zl.push(ir.text,ir.gestaendnis);
    if(!Array.isArray(o.hinweise))fe('irre braucht hinweise')}
```
In `pruefeVerweise` die Schleife `for(const[,o,k]of orte)` zu `for(const[rid,o,k]of orte)` ändern und einfügen:
```js
    if(obj(o.irre)&&text(o.irre.ort)){
      if(o.irre.ort===o.id)f.push(k+': irre darf nicht auf den eigenen Ort zeigen');
      else if(!liste(R[rid].orte).some(x=>obj(x)&&x.id===o.irre.ort))f.push(k+': irre nennt unbekannten Ort '+o.irre.ort)}
```
- [ ] **Schritt 8: Testlauf, erwartet grün.**
- [ ] **Schritt 9: Commit** `git commit -am "kern: Pips Irrweg mit Geständnis (K10)"`

---

### Aufgabe K11: Rätselart „Welches Stück passt?“

**Dateien:** Ändern `pruefung.js`, `tests/pruefung.test.js`.

Format: `raetsel:{passt:'walzer',optionen:['marsch','walzer','zuckerfee'],why:'P|…'}`. Regeln: mindestens drei verschiedene Optionen, die richtige dabei, jede Option ist im Katalog, mindestens eine falsche ist der richtigen ähnlich (`aehnlich`), der Ort `braucht` für jede Option `gehoert:<id>`, und jede Option kann benannt werden (`kennt:<id>` kommt aus einer Gesprächsantwort).

- [ ] **Schritt 1: Tests** (anhängen)

```js
/* K11 Rätselart passt */
const passtWelt=()=>{
  const R=welt(),kat=katOk();
  kat.melodien.zuckerfee={name:'Tanz der Zuckerfee',fundort:'aus der Musikdose',ausschnitt:'nk/zuckerfee',summen:'mel/zuckerfee-summen',takt:'4/4',noten:[['g5',2],['f5',2],['e5',2],['c5',2]],aehnlich:['walzer']};
  kat.melodien.walzer.aehnlich=['zuckerfee'];
  const o=R.b.orte.find(x=>x.id==='raetsel');
  o.raetsel={passt:'walzer',optionen:['marsch','walzer','zuckerfee'],why:'P|Hör genau hin.'};
  o.braucht=['gehoert:marsch','gehoert:walzer','gehoert:zuckerfee'];o.sperrgrund='P|Erst hören.';
  for(const m of['marsch','walzer','zuckerfee'])R.a.orte.push({id:'h_'+m,art:'hoeren',x:1,y:1,cap:m,melodie:m,lines:['E|Musik.']});
  R.b.orte.push({id:'g2',art:'gespraech',x:2,y:2,cap:'G',start:[{knoten:'k'}],knoten:{k:{lines:['T|Hallo.'],optionen:[
    {text:'Marsch?',setzt:['kennt:marsch'],ende:true},{text:'Walzer?',setzt:['kennt:walzer'],ende:true},{text:'Zuckerfee?',setzt:['kennt:zuckerfee'],ende:true}]}}});
  return{R,kat}};
const raetselIn=R=>R.b.orte.find(x=>x.id==='raetsel');
const PASSTFAELLE=[
 ['passt ohne optionen',(R,E)=>{delete raetselIn(R).raetsel.optionen},'b.raetsel: passt braucht mindestens drei verschiedene optionen, die richtige dabei'],
 ['passt mit zwei Optionen',(R,E)=>{raetselIn(R).raetsel.optionen=['marsch','walzer']},'b.raetsel: passt braucht mindestens drei verschiedene optionen, die richtige dabei'],
 ['passt ohne die richtige Option',(R,E)=>{raetselIn(R).raetsel.optionen=['marsch','zuckerfee','x']},'b.raetsel: passt braucht mindestens drei verschiedene optionen, die richtige dabei'],
 ['passt mit unbekannter Melodie',(R,E)=>{raetselIn(R).raetsel.optionen=['marsch','walzer','x']},'b.raetsel: Rätsel passt: unbekannte Melodie x'],
 ['passt ohne ähnliches Stück',(R,E)=>{E.katalog.melodien.walzer.aehnlich=[]},'b.raetsel: Rätsel passt: kein ähnliches Stück unter den Optionen'],
 ['passt ohne gehoert in braucht',(R,E)=>{raetselIn(R).braucht=['gehoert:marsch','gehoert:walzer']},'b.raetsel: Rätsel passt: braucht gehoert:zuckerfee'],
 ['passt ohne Gespräch, das benennt',(R,E)=>{R.b.orte=R.b.orte.filter(x=>x.id!=='g2')},'b.raetsel: Rätsel passt: kein Gespräch benennt marsch'],
];
test('prüfen: ein gültiges Rätsel passt ergibt keine Fehler',()=>{
  const{R,kat}=passtWelt();assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat}),[]);
});
for(const[wer,aendere,meldung]of PASSTFAELLE)test('prüfen: '+wer,()=>{
  const{R,kat}=passtWelt(),E={katalog:kat};aendere(R,E);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});
```
- [ ] **Schritt 2: Testlauf, erwartet rot.**
- [ ] **Schritt 3: Code in `pruefung.js`**

`RAETSEL` um `'passt'` erweitern. In `pruefeRaetsel` nach der Zeile für `pairs` (die schließende Klammer der Funktion wandert ans Ende der neuen Zeile):
```js
  if(a==='passt'&&!(Array.isArray(q.optionen)&&q.optionen.length>=3&&q.optionen.every(text)&&new Set(q.optionen).size===q.optionen.length&&q.optionen.includes(q.passt)))fe('passt braucht mindestens drei verschiedene optionen, die richtige dabei')}
```
In `pruefeVerweise`, im Block `if(KAT&&obj(KAT.melodien)){…}` ergänzen:
```js
    for(const[,o,k]of orte)if(obj(o.raetsel)&&text(o.raetsel.passt)&&Array.isArray(o.raetsel.optionen)){
      const q=o.raetsel,m=KAT.melodien,fehler=t=>f.push(k+': Rätsel passt: '+t);
      for(const id of q.optionen){
        if(!hat(m,id))fehler('unbekannte Melodie '+id);
        if(!liste(o.braucht).includes('gehoert:'+id))fehler('braucht gehoert:'+id);
        if(!flaggen.has('kennt:'+id))fehler('kein Gespräch benennt '+id)}
      if(hat(m,q.passt)&&!q.optionen.some(id=>id!==q.passt&&liste(m[q.passt].aehnlich).includes(id)))fehler('kein ähnliches Stück unter den Optionen')}
```
- [ ] **Schritt 4: Testlauf, erwartet grün.**
- [ ] **Schritt 5: Commit** `git commit -am "kern: Rätselart passt, Datenprüfung (K11)"`

---

### Aufgabe K12: Inhalt des Akt-1-Ausschnitts

**Dateien:** Ändern `raeume.js`, `pruefung.js` (nur `ZEILE`), `tests/raeume.test.js`, `tests/pruefung.test.js`. Gemeinsam, nicht hier: `app.js` und `data.js` für den Sprecher `B` (Aufgabe Z der Übersicht).

Alle Räume haben `fertig:false`. Die Texte sind Entwurfstexte für den Kindertest, die Aufnahmen kommen mit der zweiten Stufe des Drehbuchs.

> **Änderung vom 14.12.2026 (Außenansichten und neue Bilder, Entwurf Abschnitt „Karte“, Commit 0992088).** Der Code unten bleibt die Grundlage, wird aber so angepasst:
> 1. **Vorher** `git merge strang/medien` (Bilder aus den Aufgaben M3 bis M3c liegen dann unter `img/szenen/`, `img/fig/`, `img/karte.jpg`, `img/instrumente/`; Galerie `docs/galerie.html`). Die Bildpfade im Code unten (`img/szene0.jpg` und so weiter) sind **überholt**: `markt` → `img/szenen/markt.jpg`, `buero` → `img/szenen/buero.jpg`, `arbeitszimmer` → `img/szenen/arbeitszimmer.jpg`, `buchladen` → `img/szenen/buchladen.jpg`, neue Außenräume `theater_aussen` → `img/szenen/aussen-theater.jpg`, `buchladen_aussen` → `img/szenen/aussen-buchladen.jpg`.
> 2. **Zwei neue Räume (Außenansichten).** `theater_aussen` (Titel „Vor dem Mariinski-Theater“): Ausgang `karte` („Zurück in die Stadt“, `darstellung:'karte'`), Tür ins Büro (`ziel:['buero','strasse']`), ein Ort `ansehen` mit Reaktion und Wissen (zum Beispiel Plakate: `wissen:'mariinski'`, Zusatzwissen: das Theater wurde 1860 eröffnet, dort fand 1892 die Uraufführung statt; Quelle prüfen). `buchladen_aussen` (Titel „Vor dem Buchladen“): Ausgang `karte`, Tür in den Laden (`ziel:['buchladen','tuer']`), Schaufenster mit dem kleinen Nussknacker als `ansehen` mit Reaktion (das Wissen `erzgebirge` wandert vom Regal hierher, im Regal bleibt eine eigene Reaktion mit `sonst`). Der Büroausgang `strasse` führt zu `['theater_aussen','tuer']`, der Ausgang des Buchladens zu `['buchladen_aussen','tuer']`; **kein** Innenraum hat mehr einen Ausgang `ziel:'karte'` (Entwurf: „Kein Knopf springt aus einem Innenraum auf die Karte“).
> 3. **Karte.** `KARTE.stationen.theater.einstieg:['theater_aussen','strasse']` und `...buchladen.einstieg:['buchladen_aussen','strasse']` (die Ausgänge der Außenräume heißen entsprechend `strasse` als Eingang); `raumStation` führt auch `theater_aussen:'theater'` und `buchladen_aussen:'buchladen'`. Die Lagen (`x`,`y` in 160×100) und die Wegpunkte der Wege setzt du nach dem Bild `img/karte.jpg` (ansehen: Weihnachtsmarkt unten links, Buchladen unten Mitte, Theater oben rechts, Süßwarengeschäft Mitte, Bühnenbau oben Mitte, Instrumentenbauer rechts Mitte, Hafen oben links). Nur die drei Stationen dieses Ausschnitts kommen in `KARTE`; die übrigen Wahrzeichen stehen im Bild, sind aber noch nicht betretbar (kein Eintrag, später Akt 2 bis 4).
> 4. **Koordinaten der Orte.** Die Zahlen im Code unten gehören zu den alten Bildern. Sieh dir jedes neue Bild an (Lesewerkzeug), rechne Bildposition in 160×100 um (Pixel x geteilt durch 8, Pixel y geteilt durch 7,14 bei 1280×714) und setze `x`,`y` auf die Gegenstände im Bild (Kalender, Gemälde, Schublade/Kommode, Spieluhr, Papierkorb, Klavier, Notenpult, Tür, Regal, Musikdose, Ladentisch, Schaufenster, Plakate, Hebel/Nussknacker am Marktstand, Drehorgel, Wegweiser). `weg` (die begehbare Linie) liegt im unteren Drittel auf dem freien Boden, `eingaenge` stehen auf dieser Linie. Notiere in `raeume.js` nichts über Bildpositionen außer den Zahlen; die Beschriftung (`cap`) bleibt.
> 5. **Figuren im Spiel.** Bilder liegen als `img/fig/<id>.webp` (`pip`, `tsch`, `erz`, `koenig`, `maus`, `buch`, `drehorgel` und weitere). Der Test „Bilder, Ausschnitte und Figuren existieren“ prüft zusätzlich `img/fig/buch.webp`, `img/fig/drehorgel.webp` und alle Raumbilder. Ein `gespraech`-Ort nennt keine Figur im Raum, die Darstellung bleibt Aufgabe der Ansicht.
> 6. **Hinweise aus den Prüfungen von K9 bis K11.** `pruefen` und `loesbar` bekommen `extra={karte:KARTE,katalog:KATALOG}`. Die Noten in K9 verlangen mindestens vier Töne (`noten:[]` besteht den Test erst nach Schritt 4). Jedes `passt`-Rätsel braucht drei bis vier Optionen, `braucht:['gehoert:<id>',…]` je Option, ein Gespräch mit `setzt:['kennt:<id>']` je Option, und `aehnlich` von der richtigen Melodie aus (`walzer`→`zuckerfee`). Der Irrweg `irre.ort` muss auf einen Ort mit nichtleerer `reaktionen` im selben Raum zeigen (`bild` im Büro tut es). `kennt:` wird nur „irgendwo gesetzt“ geprüft: ergänze im Raumtest eine Prüfung, dass die `kennt:`-Antworten im Suchlauf erreichbar sind (zum Beispiel: Ziel `z.flaggen['kennt:walzer']===true` ist lösbar). Die Frage des Rätsels („Welcher Klang passt zu den Noten auf deinem Blatt?“) steht fest in der Ansicht und wird dort nicht gesprochen; wird sie später gesprochen, muss `texte()` sie aufnehmen.
> 7. Die Anzahl der Räume steigt auf sechs, die Zustandsgrenze im Test (`zustaende<20000`) bleibt; steigt sie darüber, melde es.

- [ ] **Schritt 1: Sprecher `B` erlauben.** Test (anhängen an `tests/pruefung.test.js`):
```js
test('prüfen: der Sprecher B (Buchhändler) ist gültig',()=>{
  const R=welt();R.a.orte[0].lines=['B|Willkommen im Buchladen!'];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
});
```
Erwartet rot. In `pruefung.js` `const ZEILE=/^[ETPKB]\|\S/;` und den Kommentar „B Buchhändler“ ergänzen. Erwartet grün.

- [ ] **Schritt 2: Tests für den Inhalt umschreiben** (`tests/raeume.test.js`: ersetzt die Tests zu Struktur, Lösbarkeit, Bildern und Karte; „Darstellungen“, „Gegenstände“ und „Abstand 20“ bleiben):

```js
const{RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,START,ZIEL}=require('../raeume.js');
const extra={karte:KARTE,katalog:KATALOG};

test('Struktur der Räume, der Karte und des Katalogs ist in Ordnung',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(RAEUME,KOMBI,START,extra),[]);
});

test('Der Ausschnitt ist lösbar, ohne Sackgasse, jeder Ort erreichbar, alle Räume besucht',()=>{
  const r=PRUEFUNG.loesbar(RAEUME,KOMBI,START,ZIEL,{karte:KARTE});
  assert.equal(r.loesbar,true);
  assert.deepEqual(r.sackgassen,[]);
  assert.deepEqual(r.nie,[]);
  assert.deepEqual(r.raeume.sort(),Object.keys(RAEUME).sort());
  assert.ok(r.zustaende<20000,'Zustände: '+r.zustaende);
});

test('Bilder, Ausschnitte und Figuren existieren',()=>{
  for(const r of Object.values(RAEUME))da(r.bild);
  for(const m of Object.values(KATALOG.melodien))da('audio/'+m.ausschnitt+'.mp3');
  for(const f of['pip','tsch','erz','koenig'])da('img/fig/'+f+'.webp');
});

test('Summen-Dateien existieren (medien liefert sie mit M2)',{todo:'bis der Strang medien die Summen liefert; danach todo entfernen'},()=>{
  for(const m of Object.values(KATALOG.melodien))da('audio/'+m.summen+'.mp3');
});

test('Jeder Raum gehört zu einer Station, und mindestens drei Stationen sind betretbar',()=>{
  for(const raum of Object.keys(RAEUME))assert.ok(KARTE.stationen[KARTE.raumStation[raum]],'Raum ohne Station: '+raum);
  assert.ok(Object.keys(KARTE.stationen).length>=3);
});

test('Das Klavier verlangt alle drei gehörten Stücke, jedes hat einen Hören-Ort',()=>{
  const klavier=RAEUME.arbeitszimmer.orte.find(o=>o.id==='klavier');
  assert.deepEqual([...klavier.braucht].sort(),['gehoert:marsch','gehoert:walzer','gehoert:zuckerfee']);
  const hoeren=Object.values(RAEUME).flatMap(x=>x.orte.filter(o=>o.art==='hoeren').map(o=>o.melodie));
  assert.deepEqual(hoeren.sort(),['marsch','walzer','zuckerfee']);
});
```
(`da` und `PRUEFUNG` stehen schon im Kopf der Datei; der alte Test zu `KARTE.punkte`/`pfad` und der Klang-Test mit `clip` entfallen.) Erwartet rot (`KATALOG` nicht definiert).

- [ ] **Schritt 3: `raeume.js` neu schreiben**

Der gesamte Inhalt der Datei (die Noten bleiben leer, Schritt 4 trägt sie ein; der Test schlägt bis dahin mit „noten brauchen mindestens 4 Töne“ fehl):

```js
"use strict";
/* Akt-1-Ausschnitt der Spielwelt (Prototyp 2): Markt, Theater (Büro, Arbeitszimmer), Buchladen. Koordinaten 160×100.
   Die Texte laufen ohne Aufnahme (fertig:false). Sprecher wie in data.js: E Erzählerin, T Tschaikowski, P Pip, K Mäusekönig, B Buchhändler. */
const RAEUME={
 markt:{titel:'Weihnachtsmarkt',bild:'img/szene0.jpg',fertig:false,snow:18,
  weg:[[8,88],[80,84],[152,88]],
  eingaenge:{start:[60,86]},
  orte:[
   {id:'hebel',art:'ansehen',x:137,y:45,cap:'Nussknacker',
    reaktionen:[{id:'start',lines:[
      'E|Sankt Petersburg, Dezember 1892. Auf dem Weihnachtsmarkt riecht es nach Zimt und Schnee.',
      'E|An einem Stand steht ein geschnitzter Nussknacker. Du drückst den Hebel in seinem Rücken. Knack!',
      'P|Hallo! Ich bin Pip, die Maus aus dem Theater. Der Mäusekönig hat die Notenblätter gestohlen. Hilfst du mir, sie zurückzuholen?',
      'P|Und schreib dir alles ins Notizbuch auf, das Heft oben rechts. Dann kannst du später nachsehen, was du schon weißt.']}],
    sonst:[['E|Knack! Der Nussknacker beißt auf eine Nuss, die gar nicht da ist.'],['E|Es riecht nach gebrannten Mandeln.']]},
   {id:'stand',art:'gegenstand',x:116,y:70,cap:'Marktstand',gibt:'blatt_a',lines:[
     'E|Unter dem Stand liegt ein halbes Notenblatt. Es ist in der Mitte abgerissen.',
     'P|Das war bestimmt der Mäusekönig! Behalte es, die andere Hälfte finden wir sicher.'],
    hinweise:['P|Hier gibt es viel zu sehen. Was fällt dir an den Ständen auf?','P|Unter einem der Stände liegt etwas, das nicht dorthin gehört.','P|Der Stand rechts in der Mitte hat etwas verloren, sieh dort nach.']},
   {id:'drehorgel',art:'hoeren',melodie:'marsch',x:50,y:66,cap:'Drehorgel',e:'🎶',lines:[
     'E|Ein Mann dreht die Kurbel einer Drehorgel. Eine schwungvolle Melodie klingt über den Markt.',
     'E|Du schreibst dir die Noten auf, so gut du kannst.']},
   {id:'wegweiser',art:'ausgang',x:88,y:46,cap:'Wegweiser',darstellung:'karte',ziel:'karte'}]},

 buero:{titel:'Theaterbüro',bild:'img/szene2.jpg',fertig:false,
  weg:[[10,90],[70,86],[140,90]],
  eingaenge:{strasse:[24,88],tuer:[132,88]},
  orte:[
   {id:'kalender',art:'ansehen',x:119,y:32,cap:'Kalender',
    reaktionen:[{id:'jahr',wissen:'jahr1892',
      verweis:['P|Hast du dir dazu nicht etwas aufgeschrieben? Vielleicht steht im Notizbuch die Lösung.'],
      lines:['E|Ein Wandkalender. Oben steht das Jahr: 1892.','P|Das merken wir uns!']}],
    sonst:[['E|Die Tage sind mit Bleistift durchgestrichen.'],['E|Ein ganz normaler Wandkalender.']]},
   {id:'bild',art:'ansehen',x:62,y:34,cap:'Gemälde',
    reaktionen:[{id:'zar',wissen:'zar',lines:['E|Ein Gemälde: ein ernster Mann mit Uniform und Bart. Unter dem Bild steht: Zar von Russland.','E|Bis 1917 regierte in Russland ein Zar. Eine Zahl für ein Schloss steht hier nirgends.']}],
    sonst:[['E|Der Zar schaut streng.'],['E|Auf dem Bild gibt es keine Zahlen.']]},
   {id:'schublade',art:'raetsel',x:96,y:62,cap:'Schublade',gibt:'schluessel',klaert:['jahr1892'],
    raetsel:{code:'Das Zahlenschloss hat vier Stellen. Welche Zahl öffnet es?',ans:'1892',why:'P|Schau dir die Dinge im Raum genau an.'},
    nach:['E|Klick! In der Schublade liegt ein kleiner Schlüssel.'],
    hinweise:['P|Ein Zahlenschloss mit vier Stellen … wer sperrt so etwas ab?','P|Irgendwo hier hängt etwas, das uns sagt, in welchem Jahr wir sind.','P|Der Kalender an der Wand sieht aus, als hätte er etwas zu sagen.'],
    irre:{text:'P|Ich wette, die Zahl steht auf dem Gemälde an der Wand!',ort:'bild',gestaendnis:'P|Äh … da war keine Zahl. Das war nur ein kleiner Scherz. Fast.'}},
   {id:'spieluhr',art:'hoeren',melodie:'walzer',x:62,y:64,cap:'Spieluhr',e:'🎶',lines:[
     'E|Auf dem Regal steht eine Spieluhr. Du ziehst sie auf, und eine Melodie zum Drehen erklingt.',
     'E|Du schreibst dir die Noten auf.']},
   {id:'papierkorb',art:'gegenstand',x:30,y:80,cap:'Papierkorb',gibt:'blatt_b',lines:['E|Im Papierkorb liegt die andere Hälfte des Notenblatts!'],
    hinweise:['P|Manchmal landet etwas Wichtiges, wo man es nicht erwartet.','P|Dort, wo man Zettel wegwirft, könnte etwas liegen.','P|Der Papierkorb unten links ist nicht leer.']},
   {id:'tuer',art:'ausgang',x:148,y:58,cap:'Tür',darstellung:'tuer',ziel:['arbeitszimmer','tuer'],mit:'schluessel',
    sperrgrund:'P|Die Tür zu Tschaikowskis Arbeitszimmer ist abgeschlossen. Wir brauchen einen Schlüssel!',
    hinweise:['P|Eine Tür, die nicht aufgeht, wartet auf etwas.','P|Hier hilft dir etwas, das du im Büro gefunden hast.','P|Tippe den Schlüssel oben links in der Leiste an und dann die Tür.']},
   {id:'strasse',art:'ausgang',x:28,y:50,cap:'Hinaus auf die Straße',darstellung:'karte',ziel:'karte'}]},

 arbeitszimmer:{titel:'Tschaikowskis Arbeitszimmer',bild:'img/szene1.jpg',fertig:false,
  weg:[[34,92],[70,88],[128,92]],
  eingaenge:{tuer:[36,90]},
  orte:[
   {id:'tsch',art:'gespraech',x:82,y:68,cap:'Tschaikowski',
    start:[{wenn:['t_gruss'],knoten:'wieder'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['T|Schön, dass du da bist! Der Mäusekönig hat auch mein erstes Notenblatt zerrissen.'],optionen:[
       {text:'Wer sind Sie eigentlich?',setzt:['t_gruss'],weiter:'leben'},
       {text:'Ich habe unterwegs Melodien gehört.',setzt:['t_gruss'],weiter:'melodien'},
       {text:'Ich schaue mich noch um.',setzt:['t_gruss'],ende:true}]},
     wieder:{lines:['T|Da bist du ja wieder! Womit kann ich helfen?'],optionen:[
       {text:'Wer sind Sie eigentlich?',weiter:'leben'},
       {text:'Ich habe unterwegs Melodien gehört.',weiter:'melodien'},
       {text:'Ich schaue mich noch um.',ende:true}]},
     leben:{lines:['T|Ich bin Peter Tschaikowski, ein russischer Komponist. Geboren wurde ich 1840 in Wotkinsk.','T|Als Kind bekam ich ein mechanisches Klavier, später lernte ich bei Anton Rubinstein. Berühmt sind meine Ballette Nussknacker und Schwanensee.'],wissen:'lebenslauf',optionen:[
       {text:'Danke, das merke ich mir.',weiter:'wieder'}]},
     melodien:{lines:['T|Melodien? Die liebe ich! Welche ist dir im Kopf geblieben?'],optionen:[
       {text:'Die von der Drehorgel auf dem Markt.',braucht:['gehoert:marsch'],nicht:['kennt:marsch'],setzt:['kennt:marsch'],weiter:'marsch'},
       {text:'Die aus der Spieluhr im Büro.',braucht:['gehoert:walzer'],nicht:['kennt:walzer'],setzt:['kennt:walzer'],weiter:'walzer'},
       {text:'Die aus der Musikdose im Buchladen.',braucht:['gehoert:zuckerfee'],nicht:['kennt:zuckerfee'],setzt:['kennt:zuckerfee'],weiter:'zuckerfee'},
       {text:'Ich überlege noch.',ende:true}]},
     marsch:{lines:['T|Der Marsch! So beginnt im Ballett die Weihnachtsfeier der Kinder. Hör den gleichmäßigen Schritt.'],optionen:[{text:'Danke!',weiter:'melodien'}]},
     walzer:{lines:['T|Der Blumenwalzer! Dazu dreht man sich im Kreis: eins, zwei, drei, eins, zwei, drei.'],optionen:[{text:'Danke!',weiter:'melodien'}]},
     zuckerfee:{lines:['T|Der Tanz der Zuckerfee! Es klingt, als würden kleine Glöckchen tanzen.'],optionen:[{text:'Danke!',weiter:'melodien'}]}}},
   {id:'klavier',art:'raetsel',x:116,y:70,cap:'Klavier',mit:'notenblatt',flagge:'klavier_gespielt',
    braucht:['gehoert:marsch','gehoert:walzer','gehoert:zuckerfee'],
    sperrgrund:'T|Ich spiele dir gern etwas vor. Aber dafür brauche ich ein ganzes Notenblatt, und du solltest die Melodien der Stadt schon gehört haben.',
    raetsel:{passt:'walzer',optionen:['marsch','walzer','zuckerfee'],why:'P|Vergleiche die Noten mit dem Klang. Summ die Melodie noch einmal und zähl mit, wie viele Schläge ein Takt hat!'},
    nach:['T|Richtig, das war der Blumenwalzer! Nun gehört das Blatt auf das Notenpult.'],
    hinweise:['P|Tschaikowski will dir etwas vorspielen. Aber womit?','P|Er braucht ein ganzes Blatt, und du solltest in der Stadt Melodien gehört haben.','P|Such die beiden Hälften des Blattes, hör dich auf dem Markt, im Büro und im Buchladen um und lege das Blatt dann auf das Klavier.']},
   {id:'notenpult',art:'ansehen',x:121,y:45,cap:'Notenpult',braucht:['klavier_gespielt'],mit:'notenblatt',blatt:'b1',
    sperrgrund:'T|Das Pult bleibt leer, bis wir wissen, zu welchem Stück das Blatt gehört.',
    lines:['E|Du legst das Notenblatt auf das Pult. Es passt genau!','T|Das erste Blatt von acht! Danke dir.'],
    hinweise:['P|Das Pult wartet auf etwas.','P|Wenn das Klavier gespielt hat, gehört das ganze Blatt hierher.','P|Tippe das Notenblatt in der Leiste an und dann das Pult.']},
   {id:'treppe',art:'ausgang',x:40,y:82,cap:'Zurück ins Büro',darstellung:'platz',ziel:['buero','tuer']}]},

 buchladen:{titel:'Buchladen',bild:'img/szene3.jpg',fertig:false, /* Platzhalterbild, siehe Plan medien M2 */
  weg:[[10,90],[70,86],[150,90]],
  eingaenge:{tuer:[34,90]},
  orte:[
   {id:'regal',art:'ansehen',x:40,y:44,cap:'Bücherregal',
    reaktionen:[{id:'erz',wissen:'erzgebirge',lines:['E|Zwischen den Büchern steht ein geschnitzter Nussknacker. Solche Figuren kommen aus dem Erzgebirge und sind weltberühmt.']}],
    sonst:[['E|Bücher über Bücher. Hier könntest du Stunden verbringen.'],['E|Es riecht nach altem Papier.']]},
   {id:'musikdose',art:'hoeren',melodie:'zuckerfee',x:126,y:44,cap:'Musikdose',e:'🎶',lines:[
     'E|Auf dem Tisch steht eine Musikdose. Du drehst an der Kurbel, und kleine Glöckchen spielen eine zarte Melodie.',
     'E|Du schreibst dir die Noten auf.']},
   {id:'buchhaendler',art:'gespraech',x:96,y:66,cap:'Buchhändler',
    start:[{wenn:['b_gruss'],knoten:'wieder'},{knoten:'hallo'}],
    knoten:{
     hallo:{lines:['B|Willkommen in meinem Buchladen! Suchst du etwas Bestimmtes?'],optionen:[
       {text:'Was ist das für ein Buch im Schaufenster?',setzt:['b_gruss'],weiter:'hoffmann'},
       {text:'Ich schaue mich nur um.',setzt:['b_gruss'],ende:true}]},
     wieder:{lines:['B|Schön, dass du wiederkommst! Was darf es sein?'],optionen:[
       {text:'Erzähl mir von dem Buch im Schaufenster.',weiter:'hoffmann'},
       {text:'Ich schaue mich nur um.',ende:true}]},
     hoffmann:{lines:['B|Das ist „Nussknacker und Mausekönig“ von E. T. A. Hoffmann, geschrieben 1816.','B|Ein Märchen über ein Mädchen, einen Nussknacker und einen Mäusekönig mit sieben Köpfen.'],wissen:'hoffmann',optionen:[
       {text:'Und was hat das mit Tschaikowski zu tun?',weiter:'ballett'},
       {text:'Danke!',weiter:'wieder'}]},
     ballett:{lines:['B|Herr Tschaikowski hat dazu ein Ballett komponiert. Es folgt der Fassung des Franzosen Alexandre Dumas.','B|Ein Ballett ist eine Geschichte, die auf der Bühne getanzt wird, begleitet von einem Orchester.'],wissen:'ballett',optionen:[
       {text:'Danke!',weiter:'wieder'}]}}},
   {id:'tuer_raus',art:'ausgang',x:30,y:80,cap:'Hinaus auf die Straße',darstellung:'karte',ziel:'karte'}]}
};

const KOMBI=[
 {a:'blatt_a',b:'blatt_b',ergibt:'notenblatt',lines:['E|Die beiden Hälften passen genau zusammen: ein ganzes Notenblatt!'],
  hinweise:['P|Du hast zwei Papierhälften. Passen sie zusammen?','P|Tippe in der Leiste oben links die eine Hälfte an und dann die andere.','P|Tippe das halbe Blatt an und danach die andere Hälfte.']}
];

const GEGENSTAENDE={
 blatt_a:{name:'Halbes Notenblatt (oben)',e:'📄'},
 blatt_b:{name:'Halbes Notenblatt (unten)',e:'📃'},
 notenblatt:{name:'Notenblatt',e:'📜'},
 schluessel:{name:'Schlüssel',e:'🔑'}
};

/* Katalog: Melodien (Noten als [Ton, Dauer in Achteln], füllen ganze Takte), Wissen für das Notizbuch, offene Fragen */
const KATALOG={
 melodien:{
  marsch:{name:'Marsch',fundort:'vom Weihnachtsmarkt',ausschnitt:'nk/marsch',summen:'mel/marsch-summen',takt:'4/4',noten:[],aehnlich:[]},
  walzer:{name:'Blumenwalzer',fundort:'aus der Spieluhr',ausschnitt:'nk/walzer',summen:'mel/walzer-summen',takt:'3/4',noten:[],aehnlich:['zuckerfee']},
  zuckerfee:{name:'Tanz der Zuckerfee',fundort:'aus der Musikdose',ausschnitt:'nk/zuckerfee',summen:'mel/zuckerfee-summen',takt:'4/4',noten:[],aehnlich:['walzer']}},
 wissen:{
  jahr1892:{text:'Im Theaterbüro hängt ein Kalender. Es ist das Jahr 1892.'},
  lebenslauf:{text:'Peter Tschaikowski wurde 1840 in Wotkinsk geboren. Er ist ein russischer Komponist und schrieb die Ballette Nussknacker und Schwanensee.'},
  hoffmann:{text:'Das Märchen „Nussknacker und Mausekönig“ schrieb E. T. A. Hoffmann im Jahr 1816.'},
  ballett:{text:'Ein Ballett ist ein Tanzstück auf der Bühne mit Orchestermusik. Das Ballett Der Nussknacker folgt der Fassung von Alexandre Dumas.'},
  zar:{text:'Bis 1917 wurde Russland von einem Zaren regiert.',zusatz:true},
  erzgebirge:{text:'Geschnitzte Nussknacker aus dem Erzgebirge sind weltberühmt.',zusatz:true}},
 fragen:[
  {id:'f_marsch',text:'Was war das für eine Melodie auf dem Weihnachtsmarkt?',wenn:['gehoert:marsch'],nicht:['kennt:marsch']},
  {id:'f_walzer',text:'Wie heißt die Melodie aus der Spieluhr?',wenn:['gehoert:walzer'],nicht:['kennt:walzer']},
  {id:'f_zuckerfee',text:'Wie heißt die Melodie aus der Musikdose?',wenn:['gehoert:zuckerfee'],nicht:['kennt:zuckerfee']},
  {id:'f_schloss',text:'Welche Zahl öffnet das Schloss an der Schublade?',wenn:['gelernt:jahr1892'],nicht:['geklaert:jahr1892']}]
};

/* Karte: Stationen, Wege mit Wegpunkten, Raum → Station. Alle Stationen sind von Anfang an sichtbar und betretbar. */
const KARTE={
 stationen:{
  markt:{name:'Weihnachtsmarkt',x:28,y:74,einstieg:['markt','start']},
  theater:{name:'Mariinski-Theater',x:124,y:28,einstieg:['buero','strasse']},
  buchladen:{name:'Buchladen',x:92,y:78,einstieg:['buchladen','tuer']}},
 wege:[['markt','theater',[[58,68],[88,52]]],['markt','buchladen',[[60,80]]],['buchladen','theater',[[112,56]]]],
 raumStation:{markt:'markt',buero:'theater',arbeitszimmer:'theater',buchladen:'buchladen'}
};

const START={raum:'markt',eingang:'start'};
const ZIEL=z=>z.blaetter.includes('b1');
if(typeof module!=='undefined')module.exports={RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,START,ZIEL};
```
- [ ] **Schritt 4: Noten eintragen** (Daten kommen aus den Partituren, nicht aus dem Gedächtnis)

1. Partitur oder Klavierauszug des „Nussknacker“ (op. 71, Suite op. 71a) von IMSLP in einen neuen, leeren Ordner im Scratchpad laden. Tschaikowski starb 1893, das Werk ist gemeinfrei; die Datei nur lesen.
2. Je Stück (Marsch, Blumenwalzer, Tanz der Zuckerfee) die Hauptmelodie aus der Oberstimme übernehmen: die ersten ein bis zwei Takte, höchstens acht Töne. Takt, Töne und Dauern aus der Partitur ablesen. Die Dauern in Achteln: Achtel 1, Viertel 2, punktierte Viertel 3, Halbe 4, punktierte Halbe 6, Ganze 8. Nur Töne in der Tonart des Stücks; Kreuz als `#`, B als `b` (zum Beispiel `f#5`). Der Takt in `KATALOG` wird bei Bedarf an die Partitur angepasst.
3. In `KATALOG.melodien.<id>.noten` eintragen. Der Test „Struktur der Räume, der Karte und des Katalogs“ prüft Form, Töne, Dauern und ganze Takte.
4. Gegenhören: Der Auftraggeber hört den Ausschnitt (`audio/nk/<id>.mp3`) und die später gerenderten Summen-Dateien und bestätigt, dass es die Melodie ist. Das kann kein Test ersetzen.
5. Die Quelle (IMSLP-Seite und Ausgabe) in `docs/medien.md` unter „Noten“ eintragen (Aufgabe M2).

- [ ] **Schritt 5: Testlauf, erwartet grün**, außer dem Test „Summen-Dateien existieren“, der als `todo` gemeldet wird. Kein `not ok`.
- [ ] **Schritt 6: Commit**
```bash
git add raeume.js pruefung.js tests/raeume.test.js tests/pruefung.test.js
git commit -m "kern: Inhalt des Akt-1-Ausschnitts mit Karte, Katalog und Gesprächen (K12)"
```

---

### Aufgabe K13: Strangdatei aktualisieren

- [ ] In `docs/arbeit/kern.md`: unter „Stand“ K7 bis K12 als erledigt eintragen, die Testzahl nennen, unter „Nächster Schritt“ die Folgearbeiten (Art 2, Celesta, Instrumentensammlung, Pools je Art, Akte 2 bis 4) und unter „Wünsche“ eintragen: Strang ansicht: Ergebnisse `art:'karte'` (`von`), `art:'hoeren'` (`melodie`, `erstmals`, `lines`), `WELT.notizbuch`, `WELT.zaehle`, `WELT.karteWeg`, `WELT.reise`, `WELT.stationVon`, `hinweis` mit `irre`, `gestaendnis`; Auftraggeber: `app.js`/`data.js` Sprecher B, `?v=`, Paket. Das `todo` im Test „Summen-Dateien“ entfernen, sobald `audio/mel/` da ist.
- [ ] `git commit -am "kern: Strangdatei nach K7 bis K12"`
