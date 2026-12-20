/* Tests für tools/paket.js: Dateilisten, Version, paket.json und die Versionszeile in sw.js. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const{spawnSync}=require('node:child_process');
const{baue,schreibe,aktuell,wurzel,ORDNER}=require('../tools/paket.js');

const SW="const VERSION='dev';\n// Rest\n";
function werkstatt(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'paket-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const datei=(rel,inhalt)=>{fs.mkdirSync(path.dirname(path.join(root,rel)),{recursive:true});fs.writeFileSync(path.join(root,rel),inhalt)};
  datei('skripte.json',JSON.stringify(['data.js','ansicht.js','ansicht/raetsel/zuordnen.js','app.js'])); // Skripte kommen aus skripte.json; die Teildatei in einem Unterordner muss mit
  for(const f of wurzel(root))datei(f,'x');
  for(const o of ORDNER)fs.mkdirSync(path.join(root,o),{recursive:true});
  datei('sw.js',SW);
  datei('audio/vo/a.mp3','aaaa');datei('audio/nk/marsch.mp3','mm');datei('audio/nk/ganz/marsch.mp3','MMMMMM');
  datei('audio/stuecke/walzer/walzer-summen-38-60.mp3','ss');datei('audio/stuecke/zeiten.json','{}');datei('audio/spiel/floete/c5.mp3','tt'); // Musik der Spielwelt und ihre Zeiten gehören ins Grundpaket
  datei('img/szene0.jpg','jj');datei('img/fig/pip.webp','pp');datei('img/.DS_Store','müll');datei('img/.thumbs/b.jpg','tt');
  return{root,datei}}
const keinePaketJson=root=>assert.equal(fs.existsSync(path.join(root,'paket.json')),false);

test('baue: Grundpaket ohne ganze Stücke, versteckte Dateien und Ordner, Musikpaket getrennt',(t)=>{
  const{root}=werkstatt(t),p=baue(root);
  assert.deepEqual(p.grund,[...wurzel(root),'audio/vo/a.mp3','audio/nk/marsch.mp3','audio/stuecke/walzer/walzer-summen-38-60.mp3','audio/stuecke/zeiten.json','audio/spiel/floete/c5.mp3','img/fig/pip.webp','img/szene0.jpg']);
  assert.deepEqual(p.musik,['audio/nk/ganz/marsch.mp3']);
  assert.equal(p.bytes.musik,6);
});

test('baue: bytes.grund ist die Summe der Dateigrößen',(t)=>{
  const{root}=werkstatt(t);
  assert.equal(baue(root).bytes.grund,wurzel(root).length+4+2+2+2+2+2+2); // je 1 Byte pro Wurzeldatei, dann a.mp3, marsch.mp3, walzer-summen (stuecke), zeiten.json, c5.mp3 (spiel), szene0.jpg, pip.webp
});

test('baue: Version ändert sich mit dem Inhalt, nicht ohne',(t)=>{
  const{root,datei}=werkstatt(t),v1=baue(root).version;
  assert.equal(baue(root).version,v1);
  datei('audio/vo/a.mp3','verändert');
  assert.notEqual(baue(root).version,v1);
});

test('baue: Version ändert sich auch, wenn sich nur eine Datei im Musikpaket ändert',(t)=>{
  const{root,datei}=werkstatt(t),v1=baue(root).version;
  datei('audio/nk/ganz/marsch.mp3','anders');
  assert.notEqual(baue(root).version,v1);
});

test('baue: fehlende Pflichtdatei oder Pflichtordner ist ein Fehler, der Musikordner ist freiwillig',(t)=>{
  for(const p of['app.js','audio/instr']){
    const{root}=werkstatt(t);fs.rmSync(path.join(root,p),{recursive:true});
    assert.throws(()=>baue(root),new RegExp('fehlt: '+p.replace('.','\\.')))}
  const{root}=werkstatt(t);fs.rmSync(path.join(root,'audio/nk/ganz'),{recursive:true});
  assert.deepEqual(baue(root).musik,[]);
});

test('schreibe: paket.json und Versionszeile in sw.js, danach aktuell; Änderung macht es veraltet',(t)=>{
  const{root,datei}=werkstatt(t);
  assert.equal(aktuell(root),false);
  const p=schreibe(root);
  assert.equal(aktuell(root),true);
  assert.ok(fs.readFileSync(path.join(root,'sw.js'),'utf8').startsWith(`const VERSION='${p.version}';\n// Rest`));
  datei('img/szene0.jpg','neu');
  assert.equal(aktuell(root),false);
  schreibe(root);assert.equal(aktuell(root),true);
});

test('aktuell: false, wenn paket.json stimmt, aber die Versionszeile in sw.js wieder auf dev steht',(t)=>{
  const{root,datei}=werkstatt(t);schreibe(root);
  assert.equal(aktuell(root),true);
  datei('sw.js',SW);
  assert.equal(aktuell(root),false);
});

test('schreibe: sw.js ohne Versionszeile ist ein Fehler, paket.json entsteht nicht',(t)=>{
  const{root,datei}=werkstatt(t);datei('sw.js','// keine Zeile\n');
  for(const f of[schreibe,aktuell])assert.throws(()=>f(root),(e)=>/VERSION/.test(e.message)&&/nicht gefunden \(genau dieses Format, ohne Leerzeichen\)/.test(e.message)&&!/Merge-Konflikt/.test(e.message));
  keinePaketJson(root);
});

test('sw.js mit zwei Versionszeilen (Merge-Konflikt) oder fehlend: schreibe und aktuell werfen, nichts wird geschrieben',(t)=>{
  const{root,datei}=werkstatt(t),sw=path.join(root,'sw.js');
  schreibe(root);assert.equal(aktuell(root),true);
  fs.appendFileSync(sw,"const VERSION='fremd';\n"); // die richtige Version steht noch darin, trotzdem darf es nicht aktuell heißen
  const vorher=fs.readFileSync(sw,'utf8');
  for(const f of[schreibe,aktuell])assert.throws(()=>f(root),/genau einmal vorkommen, gefunden 2/);
  assert.equal(fs.readFileSync(sw,'utf8'),vorher);
  fs.rmSync(sw);
  for(const f of[schreibe,aktuell])assert.throws(()=>f(root),/fehlt: sw\.js/);
});

test('Kommandozeile: unbekanntes Argument Exit 2, kaputtes sw.js Exit 1, --pruefen meldet veraltet und danach aktuell',(t)=>{
  const{root,datei}=werkstatt(t);datei('tools/paket.js',fs.readFileSync(require.resolve('../tools/paket.js')));datei('tools/skripte.js',fs.readFileSync(require.resolve('../tools/skripte.js'))); // Kopie, damit nur die Werkstatt betroffen ist
  const lauf=(...a)=>spawnSync(process.execPath,[path.join(root,'tools/paket.js'),...a],{encoding:'utf8'});
  let r=lauf('--pruefe');
  assert.equal(r.status,2);assert.match(r.stderr,/Aufruf: npm run paket \| npm run pruefe:paket/);keinePaketJson(root);
  datei('sw.js','// keine Zeile\n');r=lauf();
  assert.equal(r.status,1);assert.match(r.stderr,/VERSION/);assert.doesNotMatch(r.stderr,/\n\s+at /);keinePaketJson(root);
  datei('sw.js',SW);r=lauf('--pruefen');
  assert.equal(r.status,1);assert.match(r.stdout,/npm run paket/);
  assert.equal(lauf().status,0);
  assert.equal(lauf('--pruefen').status,0);
});

test('baue: jede Datei aus skripte.json ist im Grundpaket (auch in Unterordnern), vor den Ordnern, in der Reihenfolge der Liste; eine fehlende ist ein Fehler',(t)=>{
  const{root}=werkstatt(t),g=baue(root).grund;
  assert.deepEqual(g.slice(0,8),['index.html','welt.css','manifest.webmanifest','rechtliches.html','data.js','ansicht.js','ansicht/raetsel/zuordnen.js','app.js']);
  fs.rmSync(path.join(root,'ansicht/raetsel/zuordnen.js'));
  assert.throws(()=>baue(root),/fehlt: ansicht\/raetsel\/zuordnen\.js/);
});

test('wurzel: die echte skripte.json steht vollständig in der Wurzel des Pakets',()=>{
  const root=path.join(__dirname,'..'),w=wurzel(root);
  for(const f of JSON.parse(fs.readFileSync(path.join(root,'skripte.json'),'utf8')))assert.ok(w.includes(f),f+' fehlt in der Wurzel des Pakets');
  assert.ok(baue(root).grund.includes('ansicht/raetsel/zuordnen.js'));
});

test('baue: der Ordner werkstatt gehört nicht zum Paket',(t)=>{
  const{root,datei}=werkstatt(t);
  datei('werkstatt/index.html','w');datei('werkstatt/takt/index.html','w');
  assert.equal(baue(root).grund.some(f=>f.startsWith('werkstatt')),false);
});

test('baue: Ruhebewegungen der Figuren, die das Spiel noch nicht zeigt, sind nicht im Paket; die Laufstreifen und andere Bildfolgen schon',(t)=>{
  const{root,datei}=werkstatt(t);
  datei('img/anim/fig/pip-ruhe.webp','a');datei('img/anim/fig/pip-rueck-ruhe.webp','a');datei('img/anim/spieler/junge-ruhe.webp','a');datei('img/anim/spieler/maedchen-rueck-ruhe.webp','a');
  datei('img/anim/spieler/junge-lauf-vorn.webp','b');datei('img/anim/spieler/maedchen-lauf-links.webp','b');datei('img/anim/fig/pip-lauf-hinten.webp','b');datei('img/anim/pip-fetzen.webp','c');
  const g=baue(root).grund;
  assert.deepEqual(g.filter(f=>/-ruhe\./.test(f)),[]);
  for(const f of['img/anim/spieler/junge-lauf-vorn.webp','img/anim/spieler/maedchen-lauf-links.webp','img/anim/fig/pip-lauf-hinten.webp','img/anim/pip-fetzen.webp'])assert.ok(g.includes(f),f);
});

test('baue: je Datei des Pakets eine Prüfsumme, die sich mit dem Inhalt ändert',()=>{
  const{baue}=require('../tools/paket.js'),root=require('path').resolve(__dirname,'..'),p=baue(root);
  for(const f of[...p.grund,...p.musik])assert.match(p.summen[f]||'',/^[0-9a-f]{10}$/,f);
  assert.equal(Object.keys(p.summen).length,p.grund.length+p.musik.length)});
