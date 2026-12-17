/* Tests für tools/skripte.js: Block der <script>-Zeilen in index.html aus skripte.json, Version am Link des Stylesheets. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const{spawnSync}=require('node:child_process');
const{liste,version,block,setze,schreibe,meldungen,fehlende,ANFANG,ENDE}=require('../tools/skripte.js');

const INDEX=v=>`<!doctype html>\n<link rel="stylesheet" href="welt.css?v=${v}">\n<body>\n${ANFANG}\nalt\n${ENDE}\n</body>\n`;
function ordner(t,l=['a.js','ansicht/b.js','c.js']){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'skripte-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const datei=(rel,inhalt)=>{fs.mkdirSync(path.dirname(path.join(root,rel)),{recursive:true});fs.writeFileSync(path.join(root,rel),inhalt)};
  datei('index.html',INDEX('1.2.3'));datei('skripte.json',JSON.stringify(l));
  for(const f of l)datei(f,'//');
  return{root,datei}}

test('liste: liest die Reihenfolge; Unfug (keine Liste, doppelt, ../, nicht .js) ist ein klarer Fehler',(t)=>{
  const{root,datei}=ordner(t);
  assert.deepEqual(liste(root),['a.js','ansicht/b.js','c.js']);
  datei('skripte.json','{"a":1}');assert.throws(()=>liste(root),/Liste von Dateinamen/);
  datei('skripte.json','["a.js","a.js"]');assert.throws(()=>liste(root),/doppelt eingetragen: a\.js/);
  datei('skripte.json','["../x.js"]');assert.throws(()=>liste(root),/Liste von Dateinamen/);
  datei('skripte.json','["a.css"]');assert.throws(()=>liste(root),/Liste von Dateinamen/);
  datei('skripte.json','[]');assert.throws(()=>liste(root),/nicht leere Liste/);
  datei('skripte.json','kaputt');assert.throws(()=>liste(root),/skripte\.json nicht lesbar/);
});
test('version: steht am Link des Stylesheets; ohne diesen Link ein Fehler',()=>{
  assert.equal(version(INDEX('0.21.0-alpha')),'0.21.0-alpha');
  assert.throws(()=>version('<script src="a.js?v=1"></script>'),/welt\.css\?v=/);
});
test('block: je Skript eine Zeile mit der Version in Listenreihenfolge, bei gleichen Eingaben byteweise gleich',()=>{
  const b=block(['a.js','ansicht/b.js'],'1.2.3');
  assert.ok(b.startsWith(ANFANG+'\n')&&b.endsWith('\n'+ENDE));
  assert.deepEqual(b.split('\n').filter(z=>z.startsWith('<script')),['<script src="a.js?v=1.2.3"></script>','<script src="ansicht/b.js?v=1.2.3"></script>']);
  assert.equal(b,block(['a.js','ansicht/b.js'],'1.2.3'));
});
test('setze: ersetzt nur den Block; fehlende Marken sind ein Fehler',()=>{
  assert.equal(setze(INDEX('1'),ANFANG+'\nneu\n'+ENDE),INDEX('1').replace('alt','neu'));
  assert.throws(()=>setze('<html>','x'),/Marken/);
});
test('schreibe und meldungen: erst veraltet, nach dem Schreiben aktuell; neue Version am Stylesheet oder neue Liste macht es wieder veraltet',(t)=>{
  const{root,datei}=ordner(t);
  assert.match(meldungen(root).join('\n'),/npm run doku/);
  schreibe(root);
  assert.deepEqual(meldungen(root),[]);
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.ok(html.includes('<script src="ansicht/b.js?v=1.2.3"></script>')&&html.includes('<link rel="stylesheet" href="welt.css?v=1.2.3">'));
  datei('index.html',html.replace('welt.css?v=1.2.3','welt.css?v=1.2.4'));
  assert.equal(meldungen(root).length,1);
  schreibe(root);
  assert.ok(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('<script src="a.js?v=1.2.4"></script>'));
  assert.deepEqual(meldungen(root),[]);
  datei('skripte.json',JSON.stringify(['c.js','a.js','ansicht/b.js']));
  assert.equal(meldungen(root).length,1);
});
test('fehlende: eine genannte Datei, die es nicht gibt, und eine Teildatei unter ansicht/, die in der Liste fehlt',(t)=>{
  const{root,datei}=ordner(t);
  assert.deepEqual(fehlende(root,liste(root)),[]);
  datei('ansicht/raetsel/neu.js','//');
  assert.match(fehlende(root,liste(root)).join('\n'),/ansicht\/raetsel\/neu\.js fehlt in skripte\.json/);
  fs.rmSync(path.join(root,'c.js'));
  assert.match(fehlende(root,liste(root)).join('\n'),/skripte\.json nennt c\.js, die Datei gibt es nicht/);
  assert.throws(()=>schreibe(root),/neu\.js fehlt in skripte\.json/);
});
test('Aufruf --pruefen: Exit 1 mit klarer Meldung, wenn veraltet; Exit 0 nach dem Schreiben; ohne Marken Exit 1',(t)=>{
  const{root,datei}=ordner(t),lauf=a=>spawnSync(process.execPath,[path.join(__dirname,'../tools/skripte.js'),...a,'--quelle',root],{encoding:'utf8'});
  const rot=lauf(['--pruefen']);
  assert.equal(rot.status,1);assert.match(rot.stderr,/skripte\.json/);assert.match(rot.stderr,/npm run doku/);
  assert.equal(lauf([]).status,0);
  assert.equal(lauf(['--pruefen']).status,0);
  datei('index.html','<link rel="stylesheet" href="welt.css?v=1">');
  const ohne=lauf(['--pruefen']);assert.equal(ohne.status,1);assert.match(ohne.stderr,/Marken/);
});
test('das Projekt selbst: Block in index.html passt zu skripte.json, jede Datei der Liste gibt es',()=>{
  assert.deepEqual(meldungen(path.join(__dirname,'..')),[]);
});
