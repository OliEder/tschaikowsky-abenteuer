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
