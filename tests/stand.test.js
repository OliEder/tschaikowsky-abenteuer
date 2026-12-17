/* Tests für tools/stand.js: Block „Stand“ in README.md und STATUS.md, Tabelle der Branches. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const{spawnSync}=require('node:child_process');
const{lese,block,setze,schreibe,veraltet,branches,ANFANG,ENDE}=require('../tools/stand.js');

const INDEX=v=>`<meta name="stand" content="16.12.2026">\n<script src="app.js?v=${v}"></script>\n<script src="welt.js?v=${v}"></script>\n`;
const RAEUME=`const RAEUME={a:{},b:{},c:{}};const AKTE=[{akt:1,titel:'Eins',freigegeben:true},{akt:2,titel:'Zwei',freigegeben:false}];module.exports={RAEUME,AKTE};\n`;
const DOKU=`# Titel\n\n${ANFANG}\nalt\n${ENDE}\n\nText danach\n`;
function ordner(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'stand-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const datei=(rel,inhalt)=>fs.writeFileSync(path.join(root,rel),inhalt);
  datei('index.html',INDEX('1.2.3'));datei('raeume.js',RAEUME);datei('README.md',DOKU);datei('STATUS.md',DOKU);
  return{root,datei}}

test('lese: Version, Datum, Räume, Akte',(t)=>{
  const{root}=ordner(t);
  assert.deepEqual(lese(root),{version:'1.2.3',datum:'16.12.2026',raeume:3,akte:[{akt:1,titel:'Eins',frei:true},{akt:2,titel:'Zwei',frei:false}]});
});
test('lese: verschiedene Versionen an ?v= sind ein Fehler',(t)=>{
  const{root,datei}=ordner(t);
  datei('index.html',INDEX('1.2.3')+'<script src="x.js?v=9"></script>');
  assert.throws(()=>lese(root),/genau eine Version/);
});
test('block: nennt Version, Datum, freigegebene und gesperrte Akte, bei gleichen Daten byteweise gleich',(t)=>{
  const{root}=ordner(t),b=block(lese(root));
  assert.ok(b.startsWith(ANFANG+'\n')&&b.endsWith('\n'+ENDE));
  assert.match(b,/Version 1\.2\.3 vom 16\.12\.2026/);
  assert.match(b,/3 Räume/);
  assert.match(b,/freigegeben: Akt 1 „Eins“/);
  assert.match(b,/noch gesperrt: Akt 2 „Zwei“/);
  assert.equal(b,block(lese(root)));
});
test('setze: ersetzt nur den Block; fehlende Marken sind ein Fehler',()=>{
  assert.equal(setze(DOKU,ANFANG+'\nneu\n'+ENDE),`# Titel\n\n${ANFANG}\nneu\n${ENDE}\n\nText danach\n`);
  assert.throws(()=>setze('# ohne Marken\n','x'),/Marken/);
});
test('schreibe und veraltet: nach dem Schreiben aktuell, nach geänderter Version veraltet mit Dateinamen',(t)=>{
  const{root,datei}=ordner(t);
  assert.deepEqual(veraltet(root),['README.md','STATUS.md']);
  schreibe(root);
  assert.deepEqual(veraltet(root),[]);
  assert.match(fs.readFileSync(path.join(root,'README.md'),'utf8'),/Text danach/);
  datei('index.html',INDEX('1.2.4'));
  assert.deepEqual(veraltet(root),['README.md','STATUS.md']);
});
test('Aufruf --pruefen: Exit 1 und Dateiname, wenn veraltet; Exit 0 nach dem Schreiben',(t)=>{
  const{root}=ordner(t),lauf=a=>spawnSync(process.execPath,[path.join(__dirname,'../tools/stand.js'),...a,'--quelle',root],{encoding:'utf8'});
  const rot=lauf(['--pruefen']);
  assert.equal(rot.status,1);assert.match(rot.stderr,/README\.md/);assert.match(rot.stderr,/npm run doku/);
  assert.equal(lauf([]).status,0);
  assert.equal(lauf(['--pruefen']).status,0);
});
test('--branches: voraus, zurück, Urteil; schreibt keine Datei',(t)=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'stand-git-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const git=(...a)=>{const r=spawnSync('git',['-c','user.name=t','-c','user.email=t@t','-c','commit.gpgsign=false','-c','core.hooksPath=/dev/null',...a],{cwd:root,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout};
  git('init','-q','-b','main');
  fs.writeFileSync(path.join(root,'a'),'1');git('add','.');git('commit','-q','-m','eins');
  git('branch','fertig');
  git('checkout','-q','-b','arbeit');fs.writeFileSync(path.join(root,'b'),'2');git('add','.');git('commit','-q','-m','zwei');
  git('checkout','-q','main');
  const aus=branches(root);
  assert.match(aus,/^arbeit\s+1\s+0\s+nein\s+\S+\s+wird gebraucht/m);
  assert.match(aus,/^fertig\s+0\s+0\s+nein\s+\S+\s+ganz in main/m);
  assert.match(aus,/^main\s/m);
  assert.equal(git('status','--porcelain'),'');
});

/* Überschneidungen: Wegwerf-Repository mit main als Basis (Rückfall, weil es integration/prototyp nicht gibt) */
const{ueberschneidungen,planpruefung,bericht,ERZEUGT,MIT_BLOECKEN}=require('../tools/stand.js');
const STAND=path.join(__dirname,'../tools/stand.js');
function repo(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'stand-ue-'));
  t.after(()=>{spawnSync('git',['worktree','prune'],{cwd:root});fs.rmSync(root,{recursive:true,force:true})});
  const git=(...a)=>{const r=spawnSync('git',['-c','user.name=t','-c','user.email=t@t','-c','commit.gpgsign=false','-c','core.hooksPath=/dev/null',...a],{cwd:root,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout};
  const datei=(rel,inhalt,wo=root)=>{fs.mkdirSync(path.dirname(path.join(wo,rel)),{recursive:true});fs.writeFileSync(path.join(wo,rel),inhalt)};
  git('init','-q','-b','main');
  for(const f of['a.js','b.js','paket.json','sw.js','README.md','ansicht/x.js'])datei(f,'0');
  git('add','.');git('commit','-q','-m','start');
  /* ein Branch mit Änderungen an den genannten Dateien, danach zurück auf main */
  const zweig=(name,dateien)=>{git('checkout','-q','-b',name,'main');for(const f of dateien)datei(f,name);git('add','.');git('commit','-q','-m',name);git('checkout','-q','main')};
  const lauf=a=>spawnSync(process.execPath,[STAND,...a,'--quelle',root],{encoding:'utf8'});
  return{root,git,datei,zweig,lauf}}

test('Überschneidung: zwei Branches ändern dieselbe Datei, gemeldet mit beiden Namen',(t)=>{
  const{root,zweig}=repo(t);
  zweig('strang/eins',['a.js','b.js']);zweig('strang/zwei',['a.js']);
  const u=ueberschneidungen(root);
  assert.equal(u.basis,'main');
  assert.deepEqual(u.treffer.map(x=>[x.datei,x.branches]),[['a.js',['strang/eins','strang/zwei']]]);
  assert.match(bericht(root),/a\.js\s+strang\/eins, strang\/zwei/);
});
test('Überschneidung: verschiedene Dateien ergeben keine',(t)=>{
  const{root,zweig}=repo(t);
  zweig('strang/eins',['a.js']);zweig('strang/zwei',['b.js']);
  const u=ueberschneidungen(root);
  assert.deepEqual(u.treffer,[]);
  assert.deepEqual(u.quellen.map(q=>q.name),['strang/eins','strang/zwei']);
  assert.match(bericht(root),/keine Überschneidung/);
});
test('Überschneidung: erzeugte Dateien zählen nicht, Dateien mit erzeugten Blöcken werden gekennzeichnet',(t)=>{
  const{root,zweig}=repo(t);
  assert.ok(ERZEUGT.includes('paket.json')&&ERZEUGT.includes('sw.js')&&ERZEUGT.includes('docs/drehbuch.md')&&ERZEUGT.includes('docs/drehbuch.html'));
  assert.ok(MIT_BLOECKEN.includes('README.md')&&MIT_BLOECKEN.includes('STATUS.md')&&MIT_BLOECKEN.includes('index.html'));
  zweig('strang/eins',['paket.json','sw.js','README.md']);zweig('strang/zwei',['paket.json','sw.js','README.md']);
  const u=ueberschneidungen(root);
  assert.deepEqual(u.treffer.map(x=>x.datei),['README.md']);
  assert.equal(u.treffer[0].bloecke,true);
  assert.match(bericht(root),/README\.md.*enthält erzeugte Blöcke/);
});
test('Überschneidung: ein Branch, der ganz in der Basis ist, zählt nicht; die Basis lässt sich wählen',(t)=>{
  const{root,git,zweig}=repo(t);
  git('branch','strang/fertig');
  zweig('strang/eins',['a.js']);
  git('checkout','-q','-b','basis','main');
  git('checkout','-q','main');
  zweig('strang/zwei',['a.js']);
  assert.deepEqual(ueberschneidungen(root).quellen.map(q=>q.name),['strang/eins','strang/zwei']);
  /* Basis „basis“ ist gleich main: strang/fertig und basis zählen auch dort nicht */
  const u=ueberschneidungen(root,{basis:'basis'});
  assert.equal(u.basis,'basis');
  assert.ok(!u.quellen.some(q=>q.name==='strang/fertig'||q.name==='basis'));
  assert.deepEqual(u.treffer.map(x=>x.datei),['a.js']);
});
test('Überschneidung: uncommittete Änderung in einem zweiten Arbeitsordner wird gemeldet und gekennzeichnet',(t)=>{
  const{root,git,datei,zweig}=repo(t);
  zweig('strang/eins',['a.js']);
  const wo=fs.mkdtempSync(path.join(os.tmpdir(),'stand-wt-'));
  t.after(()=>fs.rmSync(wo,{recursive:true,force:true}));
  git('worktree','add','-q',path.join(wo,'z'),'-b','strang/zwei','main');
  datei('a.js','offen',path.join(wo,'z'));datei('neu/n.js','neu',path.join(wo,'z'));
  const u=ueberschneidungen(root);
  assert.deepEqual(u.treffer.map(x=>[x.datei,x.branches,x.offen]),[['a.js',['strang/eins','strang/zwei'],['strang/zwei']]]);
  assert.match(bericht(root),/a\.js\s+strang\/eins, strang\/zwei.*noch nicht committet/);
  assert.ok(u.quellen.find(q=>q.name==='strang/zwei').dateien.has('neu/n.js'));
});
test('--plan: Datei und Ordner (Präfix) gegen aktive Branches und offene Änderungen',(t)=>{
  const{root,zweig}=repo(t);
  zweig('strang/eins',['ansicht/x.js']);zweig('strang/zwei',['b.js']);
  assert.deepEqual(planpruefung(root,['ansicht/x.js']).map(x=>[x.branch,x.dateien]),[['strang/eins',['ansicht/x.js']]]);
  assert.deepEqual(planpruefung(root,['ansicht/']).map(x=>x.branch),['strang/eins']);
  assert.deepEqual(planpruefung(root,['ansicht']).map(x=>x.branch),['strang/eins']);
  assert.deepEqual(planpruefung(root,['ans']),[]);
  assert.deepEqual(planpruefung(root,['a.js','paket.json']),[]);
  const r=spawnSync(process.execPath,[STAND,'--plan','ansicht/','b.js','--quelle',root],{encoding:'utf8'});
  assert.equal(r.status,0);assert.match(r.stdout,/strang\/eins.*ansicht\/x\.js/);assert.match(r.stdout,/strang\/zwei.*b\.js/);
  const frei=spawnSync(process.execPath,[STAND,'--plan','img/','--quelle',root],{encoding:'utf8'});
  assert.match(frei.stdout,/frei/);
});
test('--pruefen-ueberschneidung: Exit 1 bei Überschneidung, sonst 0; schreibt keine Datei',(t)=>{
  const{root,git,zweig,lauf}=repo(t);
  zweig('strang/eins',['a.js']);zweig('strang/zwei',['b.js']);
  assert.equal(lauf(['--pruefen-ueberschneidung']).status,0);
  zweig('strang/drei',['a.js']);
  const rot=lauf(['--pruefen-ueberschneidung']);
  assert.equal(rot.status,1);assert.match(rot.stdout+rot.stderr,/a\.js/);
  assert.equal(git('status','--porcelain'),'');
});
test('--branches zeigt zusätzlich den Abschnitt „Überschneidungen“, --basis wählt die Basis',(t)=>{
  const{zweig,lauf}=repo(t);
  zweig('strang/eins',['a.js']);
  const r=lauf(['--branches','--basis','main']);
  assert.equal(r.status,0);assert.match(r.stdout,/^strang\/eins\s/m);assert.match(r.stdout,/Überschneidungen \(Basis: main\)/);
});
