/* Tests für tools/lade.js: Skripte aus skripte.json in Ladereihenfolge in einem gemeinsamen Kontext, so wie der Browser. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const{lade,liste}=require('../tools/lade.js');

function ordner(t,dateien,l){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'lade-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  for(const[rel,inhalt]of Object.entries(dateien)){fs.mkdirSync(path.dirname(path.join(root,rel)),{recursive:true});fs.writeFileSync(path.join(root,rel),inhalt)}
  fs.writeFileSync(path.join(root,'skripte.json'),JSON.stringify(l||Object.keys(dateien)));
  return root}

test('Ladereihenfolge und gemeinsamer Kontext: const, let und function der früheren Skripte sind in späteren sichtbar',(t)=>{
  const root=ordner(t,{'a.js':'"use strict";const A=2;let z=1;function plus(x){return x+A}','b.js':'"use strict";const B=plus(A)*3;z+=10;','c.js':'const C=[B,z];'});
  const r=lade(['A','B','C','plus'],{root,isoliert:true});
  assert.equal(r.A,2);assert.equal(r.B,12);assert.equal(JSON.stringify(r.C),'[12,11]');assert.equal(r.plus(1),3);
});
test('falsche Reihenfolge: ein Skript, das oben benutzt, was erst später kommt, scheitert mit Dateiname und Zeile',(t)=>{
  const root=ordner(t,{'a.js':'const X=1;\nconst Y=SPAETER+1;','b.js':'const SPAETER=2;'});
  assert.throws(()=>lade(['Y'],{root,isoliert:true}),e=>/^a\.js, Zeile 2: ReferenceError: SPAETER is not defined/.test(e.message));
});
test('Syntaxfehler nennt Datei und Zeile; nicht lesbare Datei und kaputte Liste sind klare Fehler',(t)=>{
  const root=ordner(t,{'a.js':'const a=1;\nconst b=;\n'});
  assert.throws(()=>lade([],{root,isoliert:true}),e=>/^a\.js, Zeile 2: SyntaxError/.test(e.message));
  fs.writeFileSync(path.join(root,'skripte.json'),'["fehlt.js"]');
  assert.throws(()=>lade([],{root,isoliert:true}),/fehlt\.js: Datei nicht lesbar/);
  fs.writeFileSync(path.join(root,'skripte.json'),'{}');
  assert.throws(()=>lade([],{root,isoliert:true}),/Liste von Dateinamen/);
});
test('unbekannter und ungültiger Name sind Fehler, die die geladenen Dateien nennen',(t)=>{
  const root=ordner(t,{'a.js':'const A=1;'});
  assert.throws(()=>lade(['B'],{root,isoliert:true}),/unbekannter Name: B .*a\.js/);
  assert.throws(()=>lade(['A;1'],{root,isoliert:true}),/ungültiger Name/);
});
test('nur und bis wählen eine Teilmenge in Listenreihenfolge; unbekannte Datei ist ein Fehler',(t)=>{
  const root=ordner(t,{'a.js':'const A=1;','b.js':'const B=A+1;','c.js':'const C=B+1;'});
  assert.equal(lade(['B'],{root,isoliert:true,bis:'b.js'}).B,2);
  assert.throws(()=>lade(['C'],{root,isoliert:true,bis:'b.js'}),/unbekannter Name: C/);
  assert.throws(()=>lade(['B'],{root,isoliert:true,nur:['b.js']}),/A is not defined/);
  assert.equal(lade(['C'],{root,isoliert:true,nur:['c.js','a.js','b.js']}).C,3,'die Reihenfolge der Liste gilt, nicht die von nur');
  assert.throws(()=>lade([],{root,isoliert:true,nur:['x.js']}),/nicht in skripte\.json: x\.js/);
  assert.throws(()=>lade([],{root,isoliert:true,bis:'x.js'}),/nicht in skripte\.json: x\.js/);
});
test('Teildateien in Unterordnern werden geladen; jeder isolierte Aufruf beginnt frisch',(t)=>{
  const root=ordner(t,{'a.js':'let n=0;n++;','u/b.js':'n++;const N=n;'});
  assert.equal(lade(['N'],{root,isoliert:true}).N,2);
  assert.equal(lade(['N'],{root,isoliert:true}).N,2);
});
test('Standardkontext: ein Skript läuft je Prozess höchstens einmal, ein zweiter Aufruf ergänzt nur',(t)=>{
  const root=ordner(t,{'a.js':'globalThis.LADE_ZAEHLER=(globalThis.LADE_ZAEHLER||0)+1;const LADE_A=LADE_ZAEHLER;','b.js':'const LADE_B=LADE_A+10;'});
  t.after(()=>{delete globalThis.LADE_ZAEHLER});
  assert.equal(lade(['LADE_A'],{root,bis:'a.js'}).LADE_A,1);
  const r=lade(['LADE_A','LADE_B'],{root});
  assert.deepEqual(r,{LADE_A:1,LADE_B:11});
  assert.equal(globalThis.LADE_ZAEHLER,1);
});
test('Standardkontext: Arrays und Objekte stammen aus demselben Realm, deepEqual mit Literalen geht',()=>{
  const{RAEUME,naechster}=lade(['RAEUME','naechster']);
  assert.deepEqual(naechster([[0,0],[10,0]],[4,3]).i,0);
  assert.deepEqual(Object.keys(RAEUME).slice(0,1).concat([]),[Object.keys(RAEUME)[0]]);
  assert.deepEqual(lade(['LEER']).LEER,require('../raeume.js').LEER);
});
test('das Projekt: alle Skripte außer app.js laden, ansicht.js und die Teildatei teilen den Kontext, app.js steht in NUR_BROWSER',()=>{
  const l=liste(path.join(__dirname,'..'));
  assert.ok(l.indexOf('ansicht/raetsel/zuordnen.js')>l.indexOf('ansicht.js'));
  const r=lade(['zuordnen','naechster','WELT','RAEUME','abspannZeilen']);
  assert.equal(typeof r.zuordnen,'function');assert.equal(typeof r.naechster,'function');
  assert.equal(String(r.naechster),String(require('../ansicht.js').naechster),'gleiche Funktion wie über require');
  assert.equal(Object.keys(r.RAEUME).length,Object.keys(require('../raeume.js').RAEUME).length);
  assert.throws(()=>lade([],{nur:['app.js']}),/app\.js, Zeile \d+: ReferenceError/);
});
