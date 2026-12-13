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
