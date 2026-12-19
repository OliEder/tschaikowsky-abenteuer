/* Tests für spielstand.js: Code packen und entpacken, Fehler benennen, Vorschau, Kennzeichnung „übernommen“, Gerätebindung. */
const test=require('node:test'),assert=require('node:assert/strict');
const{packe,entpacke,vorschau,fuerCode,fuerGeraet,markiere,uebernommenText,schranke,FEHLER,KOPF}=require('../spielstand.js');
const{AKTE}=require('../raeume.js');

const leer=()=>({p:{st:0,done:{},open:false,mute:false,auto:true,slow:false},takt:{}});
const akt2=()=>({p:{st:3,done:{0:true,1:true},open:false,mute:true,auto:false,slow:false,vneu:'0.23.0-alpha',
  welt:{spieler:'junge',raum:'buehnenbau',pos:[40,80],tasche:['karte','kolophonium'],flaggen:{kennt_tsch:true,'nuss:foyer':true,'nuss:markt':true},erledigt:{'markt.stand':true,'buehnenbau.kulisse':true},blaetter:['b1','b2','b3','b4'],stufe:{}}},
  takt:{versatz:123,tempoWahl:{triangel:'ruhig'},best:{'walzer|triangel|ruhig':88}}});
const ende=()=>{const d=akt2();d.p.welt.raum='loge';d.p.welt.blaetter=['b1','b2','b3','b4','b5','b6','b7','b8'];for(let i=0;i<40;i++)d.p.welt.flaggen['gelernt:'+i]=true;for(let i=0;i<8;i++)d.p.welt.flaggen['nuss:r'+i]=true;return d};
const FAELLE={leer,akt2,ende};

for(const[name,f]of Object.entries(FAELLE))for(const verdichtet of[true,false])
  test(`Hin und zurück (${name}, ${verdichtet?'verdichtet':'unverdichtet'}): dieselben Daten`,async()=>{
    const d=f(),c=await packe(d,{verdichten:verdichtet});
    assert.ok(c.startsWith(KOPF),'erkennbarer Anfang');
    assert.match(c,/^[A-Za-z0-9._-]+$/,'nur Zeichen, die beim Kopieren heil bleiben');
    assert.equal(c.charAt(KOPF.length),verdichtet?'z':'r','ein Zeichen sagt, welche Form');
    const r=await entpacke(c);assert.equal(r.ok,true);assert.deepEqual(r.daten,d)});

test('Längen des Codes (zur Kenntnis)',async t=>{
  const l={};for(const[n,f]of Object.entries(FAELLE))l[n]=(await packe(f())).length;
  t.diagnostic('Länge des Codes: '+JSON.stringify(l)); // nicht console.log: Ausgaben auf stdout bringen den Testläufer von Node gelegentlich aus dem Tritt („Unable to deserialize cloned data“)
  assert.ok(l.leer<400&&l.akt2<2000&&l.ende<3000)});

test('Leerzeichen, Zeilenumbrüche, Tabulatoren und Anführungszeichen drumherum stören nicht',async()=>{
  const d=akt2(),c=await packe(d);
  for(const x of['  '+c+'\n',c.replace(/(.{20})/g,'$1\n'),c.replace(/(.{7})/g,'$1 \t'),'„'+c+'“','﻿'+c]){
    const r=await entpacke(x);assert.equal(r.ok,true,x.slice(0,30));assert.deepEqual(r.daten,d)}});

test('ein verändertes Zeichen an jeder von vielen Stellen: beschädigt, nie angenommen',async()=>{
  for(const verdichtet of[true,false]){
    const c=await packe(akt2(),{verdichten:verdichtet});let n=0;
    for(let i=KOPF.length;i<c.length;i+=Math.max(1,Math.floor(c.length/60))){
      const alt=c[i],neu=alt==='A'?'B':'A',z=c.slice(0,i)+neu+c.slice(i+1);
      const r=await entpacke(z);n++;assert.equal(r.ok,false,'Stelle '+i);assert.equal(r.fehler,FEHLER.beschaedigt,'Stelle '+i)}
    assert.ok(n>30)}});

test('abgeschnittener Code: beschädigt',async()=>{
  const c=await packe(akt2());
  for(const n of[c.length-1,c.length-4,c.length-9,Math.floor(c.length/2),KOPF.length+3]){
    const r=await entpacke(c.slice(0,n));assert.equal(r.ok,false,String(n));assert.equal(r.fehler,FEHLER.beschaedigt,String(n))}});

test('leer, fremder Text, Spielstand-Json statt Code, zu neue Version, zu groß: je der richtige Fehler',async()=>{
  for(const x of['','   \n ',null,undefined])assert.equal((await entpacke(x)).fehler,FEHLER.leer);
  for(const x of['Hallo Welt','{"st":3}','https://example.org/NUSS1.abc','NUSS.abc','nuss1.rz'])assert.equal((await entpacke(x)).fehler,FEHLER.fremd,x);
  const c=await packe(akt2());
  assert.equal((await entpacke(c.replace(KOPF,'NUSS2.'))).fehler,FEHLER.zuNeu);
  assert.equal((await entpacke('NUSS7.'+c.slice(KOPF.length))).fehler,FEHLER.zuNeu);
  assert.equal((await entpacke(KOPF+'r'+'A'.repeat(3e6))).fehler,FEHLER.zuGross)});

test('Daten, die keine Daten des Spiels sind, aber eine gültige Prüfsumme haben: beschädigt (kein Objekt p)',async()=>{
  for(const d of[[],{p:[]},{p:'x'},{x:1},{p:{},takt:[]}]){const r=await entpacke(await packe(d));assert.equal(r.ok,false,JSON.stringify(d));assert.equal(r.fehler,FEHLER.beschaedigt)}});

test('neuere Versionsnummer in den Daten: zu neu',async()=>{
  const d=akt2();d.v=99;const r=await entpacke(await packe(d));assert.equal(r.fehler,FEHLER.zuNeu)});

test('Schlüssel wie __proto__ und constructor aus dem Code gelangen nicht in die Daten',async()=>{
  const c=await packe(JSON.parse('{"p":{"st":1,"__proto__":{"boese":true},"constructor":{"x":1}},"takt":{"__proto__":{"y":1}}}'));
  const r=await entpacke(c);assert.equal(r.ok,true);
  assert.equal(({}).boese,undefined);assert.equal(r.daten.p.boese,undefined);assert.equal(Object.getPrototypeOf(r.daten.p),Object.prototype);
  assert.equal(Object.keys(r.daten.p).includes('__proto__'),false);assert.equal(Object.keys(r.daten.p).includes('constructor'),false)});

test('Kennzeichnung: markiere setzt das Datum, ergänzt bei erneuter Übernahme und bleibt beim Mitnehmen erhalten',async()=>{
  const heute=new Date(2026,11,18);
  const a=markiere(akt2().p,heute);assert.deepEqual(a.uebernommen,['18.12.2026']);
  assert.equal(uebernommenText(a),'Spielstand übernommen am 18.12.2026');
  assert.equal(uebernommenText(akt2().p),'');
  // mitnehmen und woanders übernehmen: die alten Daten wandern mit
  const r=await entpacke(await packe(fuerCode(a,{})));
  const b=markiere(r.daten.p,new Date(2026,11,20));
  assert.deepEqual(b.uebernommen,['18.12.2026','20.12.2026']);
  assert.equal(uebernommenText(b),'Spielstand übernommen am 18.12.2026 und 20.12.2026');
  assert.equal(akt2().p.uebernommen,undefined,'markiere ändert das Eingabeobjekt nicht');
  // Unfug im Feld wird ersetzt, nicht ergänzt
  assert.deepEqual(markiere({uebernommen:'x'},heute).uebernommen,['18.12.2026']);
  assert.deepEqual(markiere({uebernommen:[1,'a','19.12.2026']},heute).uebernommen,['19.12.2026','18.12.2026']);
  // höchstens zehn Einträge
  let p={};for(let i=1;i<=15;i++)p=markiere(p,new Date(2026,0,i));
  assert.equal(p.uebernommen.length,10);assert.equal(p.uebernommen[9],'15.01.2026')});

test('gerätegebundene Schlüssel: fuerCode nimmt nuss-v2 und Notenspiel ohne Einmessen, nichts sonst',()=>{
  const roh={'nuss-v2':JSON.stringify(akt2().p),'nuss-werkstatt-takt':JSON.stringify(akt2().takt),'nuss-sw':'1','nuss-offline-frage':'1'};
  const d=fuerGeraet(roh);
  assert.deepEqual(d.p,akt2().p);assert.equal(d.takt.versatz,undefined);assert.deepEqual(d.takt.tempoWahl,{triangel:'ruhig'});assert.deepEqual(d.takt.best,akt2().takt.best);
  assert.deepEqual(Object.keys(d).sort(),['erstellt','p','takt','v']);
  assert.equal(JSON.stringify(d).includes('nuss-sw'),false);
  // fuerCode: Einmessen fällt auch dann weg, wenn ein fremder Code es trägt
  assert.equal(fuerCode(akt2().p,akt2().takt).takt.versatz,undefined);
  // kaputter Speicher: kein Absturz
  assert.deepEqual(fuerGeraet({'nuss-v2':'kaputt','nuss-werkstatt-takt':'[1]'}).p,{});
  assert.equal(fuerGeraet({}).p,null)});

test('Vorschau: Figur, Akt, Notenblätter, Nussknacker, Erstellungsdatum, Kennzeichnung',()=>{
  const v=vorschau({...akt2(),erstellt:'2026-12-18T10:00:00.000Z'},AKTE);
  assert.equal(v.figur,'Junge');assert.equal(v.akt,2);assert.equal(v.blaetter,4);assert.equal(v.blaetterGesamt,8);assert.equal(v.nussknacker,2);
  assert.equal(v.erstellt,'18.12.2026');assert.equal(v.uebernommen,'');assert.equal(v.leer,false);
  const e=vorschau({...ende(),erstellt:'2026-12-18T10:00:00.000Z'},AKTE);assert.equal(e.akt,4);assert.equal(e.blaetter,8);assert.equal(e.nussknacker,10);
  const l=vorschau(leer(),AKTE);assert.equal(l.leer,true);assert.equal(l.figur,'');assert.equal(l.akt,0);
  const u=vorschau({p:markiere(akt2().p,new Date(2026,11,18)),takt:{}},AKTE);assert.equal(u.uebernommen,'Spielstand übernommen am 18.12.2026');
  assert.equal(vorschau({p:{welt:{raum:'xyz',spieler:'drache'}},takt:{}},AKTE).figur,'')});

test('Schranke: drei Aufgaben, Antwort stimmt, falsche und nichtzahlige Eingaben fallen durch, jede Runde neu',()=>{
  let z=7;const zufall=()=>(z=(z*16807)%2147483647)/2147483647;
  const s=schranke(zufall);assert.equal(s.length,3);
  for(const a of s){assert.match(a.frage,/^Was ist \d+ [×−] \d+ [+−] \d+\?$/);assert.ok(Number.isInteger(a.antwort));assert.ok(a.antwort>0)}
  assert.notDeepEqual(schranke(zufall).map(a=>a.frage),s.map(a=>a.frage));
  for(const a of s){const m=/(\d+) × (\d+) ([+−]) (\d+)/.exec(a.frage);assert.equal(a.antwort,m[3]==='+'?m[1]*m[2]+ +m[4]:m[1]*m[2]-m[4])}
  assert.equal(s[0].stimmt(String(s[0].antwort)),true);assert.equal(s[0].stimmt(' '+s[0].antwort+' '),true);
  for(const x of['',' ','abc',String(s[0].antwort+1),String(s[0].antwort)+'0','-'+s[0].antwort,'1e3',null])assert.equal(s[0].stimmt(x),false,String(x))});
