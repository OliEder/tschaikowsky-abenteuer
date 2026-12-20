/* Tests der reinen Funktionen: zustandAus aus offline.js, bereich (Range-Köpfe) aus sw.js. */
const test=require('node:test'),assert=require('node:assert/strict');
const{zustandAus,offZaehler}=require('../offline.js');
const{bereich,unveraendert}=require('../sw.js');

test('zustandAus: Grundpaket und Musikpaket',()=>{
  const p={grund:['a','b'],musik:['m1','m2']};
  assert.deepEqual(zustandAus(p,3,2),{grund:'bereit',musik:'bereit'});
  assert.deepEqual(zustandAus(p,2,1),{grund:'unvollstaendig',musik:'teilweise'});
  assert.deepEqual(zustandAus(p,3,0),{grund:'bereit',musik:'nicht'});
  assert.deepEqual(zustandAus({grund:['a'],musik:[]},2,0),{grund:'bereit',musik:'keine'});
  assert.deepEqual(zustandAus(p,0,0),{grund:'unvollstaendig',musik:'nicht'}); // leerer Speicher
  assert.deepEqual(zustandAus(p,3,5),{grund:'bereit',musik:'bereit'}); // mehr Dateien als in der Liste
});

test('bereich: gültige Bereiche, Ende hinter der Datei wird gekappt',()=>{
  assert.deepEqual(bereich('bytes=0-1',10),{a:0,b:1});
  assert.deepEqual(bereich('bytes=0-',10),{a:0,b:9});
  assert.deepEqual(bereich('bytes=-5',10),{a:5,b:9});
  assert.deepEqual(bereich('bytes=-50',10),{a:0,b:9}); // Suffix länger als die Datei: ganze Datei
  assert.deepEqual(bereich('bytes=10-19',15),{a:10,b:14});
});

test('bereich: nicht erfüllbar ist 416',()=>{
  assert.deepEqual(bereich('bytes=-0',10),{status:416});
  assert.deepEqual(bereich('bytes=10-',10),{status:416});
  assert.deepEqual(bereich('bytes=20-30',10),{status:416});
});

test('bereich: Ende vor Anfang, ungültige Köpfe und Mehrfachbereiche werden ignoriert (null = ganze Datei)',()=>{
  assert.equal(bereich('bytes=5-2',10),null);
  assert.equal(bereich('bytes=5-2',3),null); // auch wenn der Anfang hinter der Datei liegt
  for(const k of['bytes=-','bytes=','items=0-1','bytes=0-1,3-4','bytes=a-b','bytes=0-1 ','',null,undefined])assert.equal(bereich(k,10),null,String(k));
});

test('offZaehler: fünf Tipps in drei Sekunden melden einmal, langsame Tipps nie',()=>{
  const t=offZaehler();
  assert.deepEqual([0,300,600,900,1200].map(t),[false,false,false,false,true]);
  assert.equal(t(1300),false,'nach dem Auslösen beginnt die Zählung neu');
  const l=offZaehler();
  assert.ok([0,1000,2000,3000,4000,5000,6000].map(l).every(x=>x===false));
  const k=offZaehler(2,100);assert.deepEqual([0,50].map(k),[false,true])});

test('unveraendert: nur bei gleicher Prüfsumme in beiden Fassungen, nie paket.json, nie ohne Prüfsummen',()=>{
  const alt={'a.mp3':'11','b.webp':'22'},neu={'a.mp3':'11','b.webp':'33','c.mp3':'44','paket.json':'x'};
  assert.equal(unveraendert(alt,neu,'a.mp3'),true);
  assert.equal(unveraendert(alt,neu,'b.webp'),false,'geändert');
  assert.equal(unveraendert(alt,neu,'c.mp3'),false,'neu');
  assert.equal(unveraendert({'paket.json':'x'},neu,'paket.json'),false);
  assert.equal(unveraendert(undefined,neu,'a.mp3'),false,'alte Fassung ohne Prüfsummen');
  assert.equal(unveraendert(alt,undefined,'a.mp3'),false);
  assert.equal(unveraendert({},{},'a.mp3'),false)});
