/* Der Schlüssel der Sprachaufnahmen (aufnahme.js): Sprecher und Text, überall derselbe (Entscheidung vom 21.12.2026).
   Spiel, Prüfungen und Werkzeuge rechnen ihn mit derselben Funktion; zwei Sprecher mit gleichem Text haben verschiedene Dateien;
   die einmalige Umstellung (tools/aufnahmen-umstellen.js) und das Umschreiben gespeicherter Urteile auf der Abnahmeseite. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const{aufnahmeSchluessel,aufnahmePfad,AUFNAHME_ERZAEHLERIN}=require('../aufnahme.js');
const G=require('../tools/vertonung/gemeinsam.js'),Q=require('../tools/vertonung/quelle.js'),Bz=require('../tools/vertonung/besetzung.js');
const U=require('../tools/aufnahmen-umstellen.js'),{urteileUmschreiben}=require('../tools/vertonung/umschreiben.js'),{lade}=require('../tools/lade.js');
const wurzel=path.join(__dirname,'..');
const q=Q.zeilen(wurzel),alle=Q.waehle(q,{auchUnfertige:true,mitLeer:true});

test('(a) zwei Sprecher mit gleichem Text haben verschiedene Schlüssel und Dateien, derselbe Sprecher dieselben',()=>{
  const t='Um Mitternacht kommt der Kampf, und ganz am Ende reist der Prinz mit Clara durch den Schnee.';
  assert.notEqual(aufnahmeSchluessel('B',t),aufnahmeSchluessel('K',t));
  assert.notEqual(aufnahmePfad('B',t),aufnahmePfad('K',t));
  assert.equal(aufnahmeSchluessel('B',t),aufnahmeSchluessel('B',t));
  assert.match(aufnahmeSchluessel('B',t),/^[0-9a-f]{8}$/);
  assert.equal(aufnahmePfad('B',t),'audio/vo/'+aufnahmeSchluessel('B',t)+'.mp3');
  assert.notEqual(aufnahmeSchluessel('B',t),aufnahmeSchluessel('B',t+' '),'ändert sich der Text, passt keine alte Aufnahme mehr');
  assert.notEqual(aufnahmeSchluessel('B',t),aufnahmeSchluessel('B',t.replace('Clara','Klara')));
  /* ohne Sprecher spricht die Erzählerin */
  assert.equal(AUFNAHME_ERZAEHLERIN,'E');
  assert.equal(aufnahmeSchluessel('','Richtig!'),aufnahmeSchluessel('E','Richtig!'));
  assert.equal(aufnahmeSchluessel(undefined,'Richtig!'),aufnahmeSchluessel('E','Richtig!'));
  assert.notEqual(aufnahmeSchluessel('P','Richtig!'),aufnahmeSchluessel('E','Richtig!'));
  /* der Schlüssel ist die Prüfzahl der Zeile „Sprecher|Text“ */
  const roh=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(16).padStart(8,'0')};
  assert.equal(aufnahmeSchluessel('B',t),roh('B|'+t));
});

test('(a) im Spiel gesprochene Sätze, die zwei Sprecher teilen, haben je eigene Dateinamen; kein Schlüssel gehört zwei verschiedenen Sätzen',()=>{
  const jeText=new Map();for(const z of alle){if(!jeText.has(z.text))jeText.set(z.text,new Set());jeText.get(z.text).add(z.sprecher)}
  const geteilt=[...jeText].filter(([,s])=>s.size>1);
  assert.ok(geteilt.length>=5,'die bekannten Fälle (Buchhändler und Mäusekönig, Iwanow und Bühnenbauer …) stehen noch im Spiel');
  for(const[t,s]of geteilt)assert.equal(new Set([...s].map(sp=>aufnahmeSchluessel(sp,t))).size,s.size,t);
  const jeSchluessel=new Map();
  for(const[neu,x]of U.sammle(wurzel).paare){if(jeSchluessel.has(neu))assert.fail('doppelter Schlüssel '+neu);jeSchluessel.set(neu,x)}
  assert.ok(jeSchluessel.size>1400);
});

test('(b) Werkzeug und Spiel rechnen für jede Zeile des Spiels denselben Schlüssel',()=>{
  /* das Werkzeug: jede Zeile trägt den Schlüssel aus Sprecher und Text (eine Funktion, aufnahme.js) */
  for(const z of alle)assert.equal(z.hash,aufnahmeSchluessel(z.sprecher,z.text),z.kennung);
  assert.equal(G.schluessel,aufnahmeSchluessel);
  /* das Spiel lädt dieselbe Funktion wie die Werkzeuge: aus skripte.json, vor app.js */
  const{aufnahmePfad:imSpiel}=lade(['aufnahmePfad']);
  assert.equal(imSpiel('P','Hallo!'),aufnahmePfad('P','Hallo!'));
  const skripte=JSON.parse(fs.readFileSync(path.join(wurzel,'skripte.json'),'utf8'));
  assert.ok(skripte.includes('aufnahme.js')&&skripte.indexOf('aufnahme.js')<skripte.indexOf('app.js'));
  /* jede Zeile „X|Text“ in den Daten der Spielwelt: Spiel (Kürzel und Text der Zeile, wie dialog() sie an speak() gibt) und Werkzeug kennen dieselbe Datei */
  const D=require('../raeume.js'),zeilen=new Set();
  (function sammle(x){if(typeof x==='string'){const m=x.match(/^([A-Z][A-Z0-9]?)\|([\s\S]+)$/);if(m)zeilen.add(m[1]+'|'+m[2])}else if(Array.isArray(x))x.forEach(sammle);else if(x&&typeof x==='object')Object.values(x).forEach(sammle)})(D);
  const imWerkzeug=new Set(alle.map(z=>z.hash));const ohne=[];
  for(const l of zeilen){const i=l.indexOf('|'),k=aufnahmeSchluessel(l.slice(0,i),l.slice(i+1));if(!imWerkzeug.has(k))ohne.push(l)}
  assert.ok(zeilen.size>1000,'die Daten der Spielwelt enthalten über tausend Zeilen');
  assert.deepEqual(ohne.slice(0,5),[],ohne.length+' Zeilen der Daten kennt das Werkzeug nicht (Schlüssel aus Sprecher und Text)');
  /* Rätselfragen ohne Kürzel (spricht die Erzählerin) und die Sätze der bisherigen Reise */
  for(const z of alle.filter(v=>v.art==='frage'))assert.equal(z.sprecher,AUFNAHME_ERZAEHLERIN);
  for(const[s,t]of U.kapitelPaare(wurzel))assert.ok(fs.existsSync(path.join(wurzel,aufnahmePfad(s,t))),'bisherige Reise: '+s+'|'+t.slice(0,40));
});

/* Quelltext: die Aufrufe von name(...) mit ihren Argumenten (oberste Ebene, Zeichenketten beachtet) */
function aufrufe(text,name){
  const aus=[];
  for(const m of text.matchAll(new RegExp('\\b'+name+'\\(','g'))){
    let i=m.index+m[0].length,tiefe=1,arg='',instr=null;const args=[];
    for(;i<text.length&&tiefe>0;i++){const c=text[i];
      if(instr){arg+=c;if(c==='\\'){arg+=text[++i]}else if(c===instr)instr=null;continue}
      if(c==="'"||c==='"'||c==='`'){instr=c;arg+=c;continue}
      if('([{'.includes(c)){tiefe++;arg+=c;continue}
      if(')]}'.includes(c)){tiefe--;if(tiefe>0)arg+=c;continue}
      if(c===','&&tiefe===1){args.push(arg);arg='';continue}
      arg+=c}
    args.push(arg);aus.push({stelle:text.slice(Math.max(0,m.index-12),m.index+60).replace(/\n/g,' '),args:args.map(a=>a.trim())})}
  return aus}
test('(b) jeder Aufruf von speak() in ansicht/ und app.js nennt den Sprecher, sobald die Zeile einen hat; app.js hat keine eigene Prüfzahl',()=>{
  const app=fs.readFileSync(path.join(wurzel,'app.js'),'utf8');
  assert.ok(!/function hash\(|charCodeAt/.test(app.replace(/\/\*[\s\S]*?\*\//g,'')),'app.js rechnet keine Prüfzahl mehr');
  assert.ok(app.includes('aufnahmePfad(sprecher,text)'));
  const dateien=[];(function geh(d){for(const e of fs.readdirSync(path.join(wurzel,d),{withFileTypes:true})){const r=d+'/'+e.name;if(e.isDirectory())geh(r);else if(e.name.endsWith('.js'))dateien.push(r)}})('ansicht');
  let n=0;
  for(const f of dateien)for(const a of aufrufe(fs.readFileSync(path.join(wurzel,f),'utf8'),'speak')){
    n++;assert.ok(a.args.length>=3&&a.args[2],f+': speak ohne Sprecher: '+a.stelle)}
  assert.ok(n>=9,'die Aufrufe in ansicht/ gefunden ('+n+')');
  /* app.js: ohne Sprecher nur die Texte ohne Kürzel der bisherigen Reise (Erzählerin) */
  const ohneSprecher=aufrufe(app,'speak').filter(a=>!/function speak/.test(a.stelle)&&!(a.args.length>=3&&a.args[2])).map(a=>a.args[0]);
  assert.deepEqual(ohneSprecher.sort(),["'Super gemacht!'",'q.q','s.code','s.order','s.pairs','t','t','voiceText(i)','voiceText(i)'].sort());
});

test('(c) die Zuordnung der Umstellung: jede Zeile, die eine Aufnahme hatte, hat sie unter dem neuen Namen; kein alter Name bleibt für eine zugeordnete Zeile liegen',()=>{
  const z=JSON.parse(fs.readFileSync(path.join(wurzel,'docs/vertonung/umstellung-2026-12-21.json'),'utf8')).umstellung;
  assert.ok(z.length>1400);
  const vo=new Set(fs.readdirSync(path.join(wurzel,'audio/vo')).filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,8)));
  const mit=z.filter(x=>x.datei==='ja');
  assert.ok(mit.length>=932);
  for(const x of mit)assert.ok(vo.has(x.neu),'fehlt: audio/vo/'+x.neu+'.mp3 (alt '+x.alt+', '+x.sprecher+')');
  const neu=new Set(z.map(x=>x.neu));
  for(const x of mit)if(!neu.has(x.alt))assert.ok(!vo.has(x.alt),'alter Name liegt noch: '+x.alt);
  assert.equal(new Set(z.map(x=>x.sprecher+'|'+x.neu)).size,z.length,'eine Zeile je Sprecher und Schlüssel');
  for(const x of z)assert.notEqual(x.neu,x.alt);
});

test('(d) Urteile der Abnahmeseite mit alten Schlüsseln werden auf die neuen umgeschrieben, ohne Verlust',()=>{
  const um={aaaaaaaa:{B:'b0000001',K:'b0000002'},cccccccc:{T:'d0000001'}};
  const ent={
    aaaaaaaa:{urteil:'nehmen',kandidat:'aaaaaaaa-1',sprecher:'B',kennung:'BUC-buch-05',outtake:['aaaaaaaa-1','aaaaaaaa-2']},
    cccccccc:{urteil:'neu',grund:'zu schnell',sprecher:'T'},
    zzzzzzzz:{urteil:'neu',grund:'unbekannt',sprecher:'E'}};
  const r=urteileUmschreiben(ent,um);
  assert.equal(r.anders,true);
  assert.deepEqual(Object.keys(r.ent).sort(),['b0000001','d0000001','zzzzzzzz']);
  assert.deepEqual(r.ent.b0000001,{urteil:'nehmen',kandidat:'b0000001-1',sprecher:'B',kennung:'BUC-buch-05',outtake:['b0000001-1','b0000001-2']});
  assert.deepEqual(r.ent.d0000001,{urteil:'neu',grund:'zu schnell',sprecher:'T'},'ohne Kandidat bleibt alles andere');
  assert.deepEqual(ent.aaaaaaaa.outtake,['aaaaaaaa-1','aaaaaaaa-2'],'die Eingabe bleibt unverändert');
  /* der Sprecher im Urteil entscheidet: Mäusekönig bekommt seinen eigenen Schlüssel */
  assert.deepEqual(Object.keys(urteileUmschreiben({aaaaaaaa:{urteil:'neu',grund:'x',sprecher:'K'}},um).ent),['b0000002']);
  /* ohne Sprecher nur bei eindeutigem alten Schlüssel; mehrdeutig bleibt, wie es ist (nichts geht verloren) */
  assert.deepEqual(Object.keys(urteileUmschreiben({cccccccc:{urteil:'nehmen',kandidat:'cccccccc-1'}},um).ent),['d0000001']);
  assert.deepEqual(Object.keys(urteileUmschreiben({aaaaaaaa:{urteil:'nehmen'}},um).ent),['aaaaaaaa']);
  /* einmalig: ein zweiter Durchgang ändert nichts */
  const zweit=urteileUmschreiben(r.ent,um);assert.equal(zweit.anders,false);assert.deepEqual(zweit.ent,r.ent);
  /* schon unter dem neuen Schlüssel gespeichert: das Neuere bleibt */
  const beide=urteileUmschreiben({aaaaaaaa:{urteil:'neu',grund:'alt',sprecher:'B'},b0000001:{urteil:'nehmen',kandidat:'b0000001-2',sprecher:'B'}},um);
  assert.deepEqual(beide.ent,{b0000001:{urteil:'nehmen',kandidat:'b0000001-2',sprecher:'B'}});
  assert.deepEqual(urteileUmschreiben({},um),{ent:{},anders:false});
  assert.equal(urteileUmschreiben({aaaaaaaa:{urteil:'neu',sprecher:'B'}},undefined).anders,false,'ohne Zuordnung nichts zu tun');
});

test('(d) die Abnahmeseite trägt die Zuordnung und dieselbe Funktion; das Umschreiben läuft mit dem Quelltext der Seite',()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'abnahme-umstellung-'));
  try{
    const p=G.pfade({wurzel,arbeit:path.join(tmp,'arbeit')});
    const log=console.log;console.log=()=>{};let r;
    try{r=require('../tools/vertonung/abnahme.js').schreibe(p,{auchUnfertige:true,akt:2},{name:'probe'})}finally{console.log=log}
    const html=fs.readFileSync(r.datei,'utf8');
    assert.ok(html.includes(urteileUmschreiben.toString()));
    assert.ok(!html.includes('__UMSCHREIBEN__')&&!html.includes('__DATEN__'));
    const daten=JSON.parse(html.match(/<script type="application\/json" id="daten">([\s\S]*?)<\/script>/)[1]);
    assert.ok(Object.keys(daten.umstellung).length>300,'Zuordnung der Zeilen dieser Seite');
    const z=daten.zeilen.find(v=>v.sprecher==='I'&&v.hash);
    const alt=Object.entries(daten.umstellung).find(([,m])=>Object.values(m).includes(z.hash));
    assert.ok(alt,'zu jeder Zeile gibt es den alten Schlüssel');
    const aus=new Function('return '+urteileUmschreiben.toString())()({[alt[0]]:{urteil:'neu',grund:'g',sprecher:'I'}},daten.umstellung);
    assert.deepEqual(Object.keys(aus.ent),[z.hash]);
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});

/* Die einmalige Umstellung, an Kopien in einem Temp-Ordner (nichts im Projekt ändert sich) */
test('Umstellung: benennt Dateien und Schlüssel um, gibt geteilte Texte ihrem Sprecher, lässt Verwaiste liegen und ist idempotent',()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'umstellung-'));
  try{
    const vo=path.join(tmp,'vo'),doku=path.join(tmp,'doku'),arbeit=path.join(tmp,'arbeit');
    fs.mkdirSync(vo);fs.mkdirSync(doku);fs.mkdirSync(path.join(arbeit,'kandidaten'),{recursive:true});fs.mkdirSync(path.join(arbeit,'eingang','erledigt'),{recursive:true});fs.mkdirSync(path.join(arbeit,'alt'));
    for(const f of fs.readdirSync(path.join(wurzel,'docs/vertonung')))if(f.endsWith('.json')&&!/^(umstellung|aufnahmen|verlauf)/.test(f))fs.copyFileSync(path.join(wurzel,'docs/vertonung',f),path.join(doku,f));
    const{paare}=U.sammle(wurzel),b=Bz.lade(G.pfade({wurzel,doku}));
    const stimme=sp=>b.sprecher[sp].stimme;
    const text='Der Kaffee kam aus Arabien, und zur Schokolade gehört der Spanische Tanz.';
    const eigen=[...paare.values()].find(x=>x.sprecher==='T'&&x.zeile&&x.zeile.art==='zeile'),reise=[...paare.values()].find(x=>x.text==='Richtig!');
    const geteiltI=paare.get(aufnahmeSchluessel('I',text)),geteiltK=paare.get(aufnahmeSchluessel('K',text));
    assert.ok(eigen&&reise&&geteiltI&&geteiltK);
    const mp3=Buffer.from('ID3 probe');
    for(const h of[eigen.alt,reise.alt,geteiltI.alt,'deadbeef'])fs.writeFileSync(path.join(vo,h+'.mp3'),mp3);
    const nachweis=[
      {hash:eigen.alt,sprecher:'T',kennungen:[eigen.zeile.kennung],kandidat:eigen.alt+'-1',abgenommen:'2026-12-20'},
      /* der Nachweis nennt K, erzeugt wurde mit Iwanows Stimme: die Datei gehört Iwanow */
      {hash:geteiltI.alt,sprecher:'K',kennungen:[geteiltK.zeile.kennung],kandidat:geteiltI.alt+'-1',abgenommen:'2026-12-20',erzeugung:{erzeugt:true,dienst:'elevenlabs',stimme:stimme('I').kennung}}];
    fs.writeFileSync(path.join(doku,'aufnahmen.json'),'{"hinweis":"x","aufnahmen":[\n'+nachweis.map(x=>JSON.stringify(x)).join(',\n')+'\n]}\n');
    fs.writeFileSync(path.join(doku,'verlauf.json'),JSON.stringify({hinweis:'x',textwechsel:[{kennung:eigen.zeile.kennung,alt:'11111111',neu:eigen.alt,datum:'2026-12-20',grund:'g'}],
      saetze:{[eigen.alt]:{kennung:eigen.zeile.kennung,sprecher:'T',text:eigen.text,takes:[{kandidat:eigen.alt+'-1',urteil:'abgenommen'}]},
              [geteiltI.alt]:{kennung:geteiltK.zeile.kennung,sprecher:'K',text,takes:[{kandidat:geteiltI.alt+'-1',urteil:'abgenommen'}]}}}));
    const sf=JSON.parse(fs.readFileSync(path.join(doku,'sprechfassungen.json'),'utf8'));sf.saetze[geteiltI.alt]='[ruhig] '+text;fs.writeFileSync(path.join(doku,'sprechfassungen.json'),JSON.stringify(sf,null,1)+'\n');
    /* Arbeitsordner: Kandidat zum geteilten Text (Protokoll sagt K, die Erzeugung ist die von Iwanow) und ein einfacher */
    const kand=(h,meta)=>{fs.writeFileSync(path.join(arbeit,'kandidaten',h+'-1.mp3'),mp3);fs.writeFileSync(path.join(arbeit,'kandidaten',h+'-1.json'),JSON.stringify(Object.assign({hash:h,k:1},meta)))};
    kand(geteiltI.alt,{sprecher:'K',kennungen:[geteiltK.zeile.kennung],text,sprechfassung:'x',erzeugung:{erzeugt:true,dienst:'elevenlabs',stimme:stimme('I').kennung}});
    kand(eigen.alt,{sprecher:'T',kennungen:[eigen.zeile.kennung],text:eigen.text,sprechfassung:'x'});
    fs.writeFileSync(path.join(arbeit,'neu.json'),JSON.stringify({[eigen.alt]:{offen:true,grund:'x',anzahl:1}}));
    fs.writeFileSync(path.join(arbeit,'alt',eigen.alt+'-2026-12-20.mp3'),mp3);
    const opt={wurzel,vo,doku,arbeit,ohneGit:true};
    /* Probelauf ändert nichts */
    const plan=U.plane(opt);
    assert.equal(plan.vo.length,3);assert.deepEqual(plan.verwaist,['deadbeef']);
    assert.equal(plan.vo.find(v=>v.alt===geteiltI.alt).sprecher,'I');
    assert.ok(fs.existsSync(path.join(vo,eigen.alt+'.mp3'))&&!fs.existsSync(path.join(doku,U.ZUORDNUNG)));
    /* Umstellung */
    const r=U.fuehreAus(opt);
    assert.equal(r.bericht.vo,3);
    for(const x of[eigen,reise,geteiltI])assert.ok(!fs.existsSync(path.join(vo,x.alt+'.mp3')),x.alt);
    assert.ok(fs.existsSync(path.join(vo,eigen.neu+'.mp3'))&&fs.existsSync(path.join(vo,reise.neu+'.mp3'))&&fs.existsSync(path.join(vo,geteiltI.neu+'.mp3')));
    assert.ok(!fs.existsSync(path.join(vo,geteiltK.neu+'.mp3')),'die andere Stelle bleibt ohne Aufnahme');
    assert.ok(fs.existsSync(path.join(vo,'deadbeef.mp3')),'Verwaiste bleibt liegen');
    const an=JSON.parse(fs.readFileSync(path.join(doku,'aufnahmen.json'),'utf8')).aufnahmen;
    assert.deepEqual(an.map(a=>a.hash).sort(),[eigen.neu,geteiltI.neu].sort());
    const aI=an.find(a=>a.hash===geteiltI.neu);
    assert.equal(aI.sprecher,'I');assert.deepEqual(aI.kennungen,geteiltI.zeile.kennungen);assert.equal(aI.kandidat,geteiltI.neu+'-1');assert.equal(aI.abgenommen,'2026-12-20');
    assert.equal(aI.stimme.kennung,stimme('I').kennung);assert.equal(aI.einstellung.stimme,stimme('I').kennung);
    const vl=JSON.parse(fs.readFileSync(path.join(doku,'verlauf.json'),'utf8'));
    assert.deepEqual(Object.keys(vl.saetze).sort(),[eigen.neu,geteiltI.neu].sort());
    assert.equal(vl.saetze[geteiltI.neu].sprecher,'I');assert.equal(vl.saetze[geteiltI.neu].takes[0].kandidat,geteiltI.neu+'-1');
    assert.equal(vl.textwechsel[0].neu,eigen.neu);assert.equal(vl.textwechsel[0].alt,'11111111','alt gehört zum früheren Wortlaut und bleibt');
    const sf2=JSON.parse(fs.readFileSync(path.join(doku,'sprechfassungen.json'),'utf8')).saetze;
    assert.equal(sf2[geteiltI.neu],'[ruhig] '+text);assert.equal(sf2[geteiltK.neu],'[ruhig] '+text,'von Hand gesetzt für den Wortlaut: gilt für jeden, der ihn sagt');assert.ok(!(geteiltI.alt in sf2));
    /* Arbeitsordner */
    const kandidaten=fs.readdirSync(path.join(arbeit,'kandidaten')).sort();
    assert.deepEqual(kandidaten,[eigen.neu+'-1.json',eigen.neu+'-1.mp3',geteiltI.neu+'-1.json',geteiltI.neu+'-1.mp3'].sort());
    const kj=JSON.parse(fs.readFileSync(path.join(arbeit,'kandidaten',geteiltI.neu+'-1.json'),'utf8'));
    assert.equal(kj.hash,geteiltI.neu);assert.equal(kj.sprecher,'I','der Kandidat gehört nach seiner Erzeugung Iwanow');assert.deepEqual(kj.kennungen,geteiltI.zeile.kennungen);
    assert.equal(JSON.parse(fs.readFileSync(path.join(arbeit,'kandidaten',eigen.neu+'-1.json'),'utf8')).hash,eigen.neu);
    assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(arbeit,'neu.json'),'utf8'))),[eigen.neu]);
    assert.ok(fs.existsSync(path.join(arbeit,'alt',eigen.neu+'-2026-12-20.mp3')));
    /* die Zuordnung für die Abnahmeseite */
    const zu=JSON.parse(fs.readFileSync(path.join(doku,U.ZUORDNUNG),'utf8')).umstellung;
    assert.ok(zu.some(x=>x.alt===geteiltI.alt&&x.sprecher==='K'&&x.neu===geteiltK.neu&&x.datei==='nein'));
    assert.ok(zu.some(x=>x.alt===geteiltI.alt&&x.sprecher==='I'&&x.neu===geteiltI.neu&&x.datei==='ja'));
    /* ein zweiter Lauf findet nichts mehr */
    const zweit=U.fuehreAus(opt);
    assert.equal(zweit.bericht.vo,0);assert.equal(zweit.bericht.kandidaten,0);assert.equal(zweit.plan.mehrdeutig.length,0);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(doku,'aufnahmen.json'),'utf8')).aufnahmen.map(a=>a.hash).sort(),[eigen.neu,geteiltI.neu].sort());
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
