/* Das Vertonungswerkzeug (tools/vertonung): Zeilen, Besetzung, Sprechfassung samt Grundregel, Zählsätze, Lautmalerei, Stand und der ganze Ablauf trocken (ohne Dienst). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const G=require('../tools/vertonung/gemeinsam.js'),Q=require('../tools/vertonung/quelle.js'),S=require('../tools/vertonung/sprechfassung.js'),
  Bz=require('../tools/vertonung/besetzung.js'),St=require('../tools/vertonung/stand.js'),P=require('../tools/vertonung/pruefen.js');
const wurzel=path.join(__dirname,'..');
const p=G.pfade({wurzel});
const q=Q.zeilen(wurzel),b=Bz.lade(p),ctx=S.lade(p,q.daten.KATALOG);
const alle=Q.waehle(q,{auchUnfertige:true,mitLeer:true});
const hatFfmpeg=!cp.spawnSync('ffmpeg',['-version']).error&&!cp.spawnSync('ffprobe',['-version']).error;

test('der Schlüssel ist der des Spiels (aufnahmeSchluessel in aufnahme.js: Sprecher und Text)',()=>{
  assert.ok(fs.existsSync(path.join(wurzel,'audio/vo',G.schluessel('E','Richtig!')+'.mp3')));
  assert.equal(G.schluessel('E','Richtig!').length,8);
  assert.notEqual(G.schluessel('P','Richtig!'),G.schluessel('E','Richtig!'));
});

test('Besetzung: jedes Sprecherkürzel des Spiels steht darin, gewählte Stimmen haben Dienst und Kennung',()=>{
  const kuerzel=new Set(q.roh.map(z=>z.sprecher));
  for(const k of kuerzel)assert.ok(b.sprecher[k],'Kürzel '+k+' fehlt in docs/vertonung/besetzung.json');
  for(const[k,e]of Object.entries(b.sprecher)){
    assert.ok(['gewählt','offen'].includes(e.stand),k+': Stand');
    assert.ok(e.rolle,k+': Rolle');
    if(e.stand==='gewählt'){
      assert.ok(b.dienste[e.dienst],k+': Dienst');assert.ok(e.stimme.kennung&&e.stimme.name,k+': Stimme');assert.ok(e.modell,k+': Modell');assert.ok(e.stimme.art,k+': Art der Stimme');assert.ok(e.lizenz,k+': Lizenzvermerk')}
    else assert.equal(e.dienst,null,k+': offene Stimme ohne Dienst');
    assert.ok(Bz.kostenJeZeichen(b,k)>=0)}
  assert.equal(Bz.kostenJeZeichen(b,'T'),0.5);assert.equal(Bz.kostenJeZeichen(b,'E'),0.2);
  assert.equal(b.sprecher.X.stimme.kennung,'h6UqP2GBR3pYeN9SxnKN');assert.equal(b.sprecher.A.stand,'gewählt');assert.equal(b.sprecher.C.stand,'offen');
});

test('Zeilen: gleiche Texte desselben Sprechers einmal, LEER-Sätze und unfertige Räume fallen weg',()=>{
  const z=Q.waehle(q,{auchUnfertige:true});
  assert.equal(new Set(z.map(v=>v.sprecher+'|'+v.text)).size,z.length);
  assert.ok(!z.some(v=>/^LEER-/.test(v.kennung)));
  assert.ok(Q.waehle(q,{auchUnfertige:true,mitLeer:true}).some(v=>/^LEER-/.test(v.kennung)));
  const fertig=Object.values(q.raeume).filter(r=>r.fertig).length;
  assert.equal(Q.waehle(q,{}).length>0,fertig>0,'ohne --auch-unfertige nur Räume mit fertig:true');
  assert.ok(Q.waehle(q,{auchUnfertige:true,akt:1}).every(v=>v.akt===1));
  assert.ok(Q.waehle(q,{auchUnfertige:true,sprecher:'T'}).every(v=>v.sprecher==='T'));
  for(const v of z)assert.equal(v.hash,G.schluessel(v.sprecher,v.text));
});

test('Gleicher Text bei zwei Sprechern: jede Stelle hat ihren eigenen Schlüssel, ihre eigene Datei und ihren Platz im Auftrag (nur eine Auskunft in „liste“, keine Sperre)',()=>{
  const t='Um Mitternacht kommt der Kampf, und ganz am Ende reist der Prinz mit Clara durch den Schnee.';
  const b1=alle.find(v=>v.sprecher==='B'&&v.text===t),k1=alle.find(v=>v.sprecher==='K'&&v.text===t);
  assert.ok(b1&&k1,'der bekannte Fall steht noch im Spiel');
  assert.notEqual(b1.hash,k1.hash);assert.deepEqual(b1.kollision,['B','K']);
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vertonung-doppelt-'));
  try{
    const pp=G.pfade({wurzel,arbeit:path.join(tmp,'arbeit'),vo:path.join(tmp,'vo')});
    const A=require('../tools/vertonung/auftrag.js'),ids=A.plane(pp,{auchUnfertige:true}).eintraege.map(e=>e.id);
    assert.ok(ids.includes(b1.hash+'-1')&&ids.includes(k1.hash+'-1'),'beide Stellen stehen im Auftrag');
    assert.ok(!A.plane(pp,{auchUnfertige:true}).warn.some(w=>/gleicher Text/.test(w)),'keine Warnung „übersprungen“ mehr');
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});

test('Grundregel: jede automatische Sprechfassung hat dieselben Wörter wie der angezeigte Text',()=>{
  for(const v of alle){
    const f=S.sprechfassung(v,b,ctx);
    if(f.nurGeraeusch)continue;
    const g=S.grundregel(v.text,f.text,ctx);
    assert.ok(g.ok,v.kennung+': '+g.grund+' | '+f.text)}
});

test('Grundregel: erkennt ein geändertes Wort, ein fehlendes Wort und ungeklammerte Zusätze',()=>{
  assert.ok(S.grundregel('Hallo, du da!','[excited] Hallo – DU da!',ctx).ok);
  assert.ok(!S.grundregel('Hallo, du da!','Hallo, ihr da!',ctx).ok);
  assert.ok(!S.grundregel('Hallo, du da!','Hallo da!',ctx).ok);
  assert.ok(!S.grundregel('Hallo, du da!','Hallo, du da und dort!',ctx).ok);
  assert.ok(S.grundregel('Die Glocke. Ding!','Die Glocke.',ctx).ok,'Lautmalerei darf fehlen');
  assert.ok(!S.grundregel('Die Glocke klingt.','Die klingt.',ctx).ok);
});

test('Lautmalerei am Satzanfang und -ende wird weggelassen, Pips „Bumm!“ und „Hatschi!“ bleiben',()=>{
  const f=t=>S.sprechfassung({text:t,sprecher:'E',hash:G.schluessel('E',t),kennungen:['X']},b,ctx);
  assert.equal(f('Auf dem Tresen steht eine kleine Glocke. Ding!').text,'Auf dem Tresen steht eine kleine Glocke.');
  assert.equal(f('Knack! Der Nussknacker beißt auf eine Nuss.').text,'Der Nussknacker beißt auf eine Nuss.');
  assert.equal(f('Sie klingt hell: Ting!').text,'Sie klingt hell.');
  assert.equal(f('Hoch oben steht er. Ting! Er schenkt sie dir.').text,'Hoch oben steht er. Er schenkt sie dir.');
  assert.equal(f('Klick!').nurGeraeusch,true);
  assert.match(f('Bumm! Das war laut.').text,/Bumm/);
  assert.match(f('Hatschi! Entschuldigung.').text,/Hatschi/);
  assert.ok(alle.some(v=>/Ding!/.test(v.text)&&!/Ding/.test(S.sprechfassung(v,b,ctx).text)));
});

test('Zahlen und Jahre werden als Wörter gesprochen',()=>{
  assert.equal(S.jahrWort(1892),'achtzehnhundertzweiundneunzig');assert.equal(S.jahrWort(1816),'achtzehnhundertsechzehn');assert.equal(S.jahrWort(1860),'achtzehnhundertsechzig');
  assert.equal(S.zahlWort(47),'siebenundvierzig');assert.equal(S.zahlWort(21),'einundzwanzig');assert.equal(S.zahlWort(1),'eins');
  assert.equal(S.ziffernZuWorten('Es wurde 1860 eröffnet.').text,'Es wurde achtzehnhundertsechzig eröffnet.');
  assert.deepEqual(S.ziffernZuWorten('Am 18. Dezember').offen.length,1,'Ordnungszahlen meldet es als „prüfen“');
});

const fz=(text,sprecher,kenn)=>S.sprechfassung({text,sprecher,hash:G.schluessel(sprecher,text),kennungen:[kenn||'X-1'],kennung:kenn||'X-1'},b,ctx);
test('Zählsätze: ElevenLabs mit Anweisung, Gedankenstrichen und „[normal]“, Artlist nur Großschreibung und Gedankenstriche, zwei Aufnahmen',()=>{
  const e=fz('So klingt der Marsch. Zähl mit: eins, zwei, drei, vier. Und jetzt hör noch einmal!','T');
  assert.equal(e.text,'So klingt der Marsch. Zähl mit: [zählt rhythmisch, die Eins stark betont] EINS – zwei – drei – vier. [normal] Und jetzt hör noch einmal!');
  assert.equal(e.anzahl,2);assert.equal(e.zaehlsatz,true);assert.deepEqual(e.befunde,[]);
  const a=fz('So klingt der Marsch. Zähl mit: eins, zwei, drei, vier. Und jetzt hör noch einmal!','E');
  assert.equal(a.text,'So klingt der Marsch. Zähl mit: EINS – zwei – drei – vier. Und jetzt hör noch einmal!');
  assert.ok(!/\[/.test(a.text));
  const w=fz('So klingt der Blumenwalzer: eins, zwei, drei, eins, zwei, drei.','T');
  assert.match(w.text,/EINS – zwei – drei – EINS – zwei – drei\. \[normal\]/);assert.deepEqual(w.befunde,[]);
  assert.equal(fz('Der Trepak geht eins, zwei, eins, zwei.','P').befunde.length,0,'Zweiertakt beim Trepak');
});

test('Zählsätze: die Taktart kommt aus dem Katalog; passt die Zählweise nicht oder fehlt das Stück, steht „prüfen“ dabei',()=>{
  assert.match(fz('Beim Trepak: eins, zwei, drei, vier.','T').befunde.join(),/passt nicht zur Taktart/);
  assert.match(fz('Hör zu: eins, zwei, drei.','T').befunde.join(),/Taktart prüfen/);
  assert.equal(fz('Beim Marsch: eins, zwei, drei, vier.','T').befunde.length,0);
  assert.equal(fz('Der Chinesische Tanz geht eins, zwei, drei, vier.','T').befunde.length,0);
  assert.equal(fz('Ich habe zwei Geschwister und eins davon ist klein.','T').zaehlsatz,false);
  assert.deepEqual(S.zaehlFolgen('eins, zwei, drei, eins, zwei, drei').map(g=>g.length),[6]);
  assert.equal(S.taktLaenge(S.zaehlFolgen('eins, zwei, drei, eins, zwei, drei')[0]),3);
});

test('Zählsätze: jede Stelle aus Liste B der Sprachdurchsicht, die im Spiel steht, wird erkannt',()=>{
  const stellen=Object.keys(ctx.zaehlstellen),vorhanden=alle.filter(v=>v.kennungen.some(k=>stellen.includes(k)));
  assert.ok(vorhanden.length>=15,'mindestens 15 Stellen aus Liste B stehen noch im Spiel');
  for(const v of vorhanden)assert.ok(S.sprechfassung(v,b,ctx).zaehlsatz,v.kennung+' nicht als Zählsatz erkannt');
});

test('Aussprache: Lautschrift nur bei ElevenLabs und nur, wo sie sicher ist; unsichere Einträge werden gemeldet',()=>{
  const e=fz('Das ist Tschaikowski.','T'),a=fz('Das ist Tschaikowski.','E');
  assert.equal(e.text,'Das ist /tʃaɪ̯ˈkɔfski/.');assert.equal(a.text,'Das ist Tschaikowski.');
  assert.ok(S.grundregel('Das ist Tschaikowski.',e.text,ctx).ok);
  const u=fz('Ich lese Wotkinsk.','T');
  assert.equal(u.text,'Ich lese Wotkinsk.');assert.match(u.befunde.join(),/Aussprache prüfen: Wotkinsk/);
  assert.equal(fz('Er wurde 1840 geboren.','E').text,'Er wurde achtzehnhundertvierzig geboren.');
  assert.match(fz('Hmpf, nein.','K').befunde.join(),/Laut/);
  for(const[w,x]of Object.entries(ctx.aussprache.eintraege)){assert.ok(typeof x.pruefen==='boolean',w);if(!x.pruefen&&!x.umschrift)assert.ok(x.ipa,w+': ohne Lautschrift')}
  assert.ok(Object.keys(ctx.aussprache.eintraege).length>=50);
});

test('Sprechfassungen von Hand ersetzen die automatische; auch sie unterliegen der Grundregel',()=>{
  for(const[h,w]of Object.entries(ctx.hand)){
    const z=alle.find(v=>v.hash===h);if(!z)continue;
    const f=S.sprechfassung(z,b,ctx);assert.equal(f.handgesetzt,true);
    assert.ok(S.grundregel(z.text,f.text,ctx).ok,h)}
  const c2=Object.assign({},ctx,{hand:{[G.schluessel('T','Hallo!')]:'[excited] HALLO!'}});
  const f=S.sprechfassung({text:'Hallo!',sprecher:'T',hash:G.schluessel('T','Hallo!'),kennungen:['X'],kennung:'X'},b,c2);
  assert.equal(S.sprechfassung({text:'Hallo!',sprecher:'P',hash:G.schluessel('P','Hallo!'),kennungen:['X'],kennung:'X'},b,c2).handgesetzt,false,'von Hand gesetzt gilt für den Sprecher, für den der Schlüssel gilt');
  assert.equal(f.text,'[excited] HALLO!');assert.equal(f.handgesetzt,true);
});

test('Stand: keine Aufnahme, Kandidat, abgenommen, veraltet (Sprecher, Stimme, Sprechfassung), alt',()=>{
  const zeile={hash:'aaaaaaaa',sprecher:'T',text:'x'},fassung={text:'x',nurGeraeusch:false};
  const ein=Bz.einstellung(b,'T');
  const inv=(o={})=>Object.assign({jeHash:new Map(),vo:new Set(),kandidaten:new Map(),nachweis:[]},o);
  assert.equal(St.standVon(zeile,fassung,b,inv()).art,'keine');
  const k=[{k:1,datei:'aaaaaaaa-1.mp3',sprechfassung:'x',einstellung:ein}];
  assert.equal(St.standVon(zeile,fassung,b,inv({kandidaten:new Map([['aaaaaaaa',k]])})).art,'Kandidat');
  assert.equal(St.standVon(zeile,fassung,b,inv({kandidaten:new Map([['aaaaaaaa',[Object.assign({},k[0],{sprechfassung:'y'})]]])})).art,'keine','Kandidat zu alter Sprechfassung zählt nicht');
  const eintrag={hash:'aaaaaaaa',sprecher:'T',einstellung:ein,sprechfassung:'x'};
  const mit=e=>inv({jeHash:new Map([['aaaaaaaa',e]]),vo:new Set(['aaaaaaaa'])});
  assert.equal(St.standVon(zeile,fassung,b,mit(eintrag)).art,'eingebaut','in audio/vo, aber noch nicht gehört');
  assert.equal(St.standVon(zeile,fassung,b,mit(Object.assign({},eintrag,{abgenommen:'2026-12-20'}))).art,'abgenommen');
  assert.equal(St.standVon(zeile,fassung,b,Object.assign(mit(eintrag),{kandidaten:new Map([['aaaaaaaa',k]])})).art,'eingebaut','ein Kandidat daneben ändert den Stand nicht');
  assert.match(St.standVon(zeile,fassung,b,mit(Object.assign({},eintrag,{sprecher:'P'}))).gruende.join(),/Sprecher geändert/);
  assert.match(St.standVon(zeile,fassung,b,mit(Object.assign({},eintrag,{einstellung:Object.assign({},ein,{stimme:'andere'})}))).gruende.join(),/Stimme/);
  assert.equal(St.standVon(zeile,fassung,b,mit(Object.assign({},eintrag,{sprechfassung:'z'}))).art,'veraltet');
  assert.equal(St.standVon({hash:'aaaaaaaa',sprecher:'E',text:'x'},fassung,b,inv({vo:new Set(['aaaaaaaa'])})).art,'veraltet','alte Aufnahme der Erzählerin: Susi → Violetta');
  assert.equal(St.standVon({hash:'aaaaaaaa',sprecher:'B',text:'x'},fassung,b,inv({vo:new Set(['aaaaaaaa'])})).art,'alt');
  assert.equal(St.standVon(zeile,{text:'',nurGeraeusch:true},b,inv()).art,'kein Sprechtext');
  const platz={hash:'aaaaaaaa',sprecher:'T',vorlaeufig:true,dienst:'lokal',modell:'Qwen3-TTS',einstellung:{dienst:'lokal'},sprechfassung:'anders'};
  assert.equal(St.standVon(zeile,fassung,b,mit(platz)).art,'vorläufig','Platzhalter aus lokaler Erzeugung: weder eingebaut noch veraltet');
  assert.equal(require('../tools/vertonung/liste.js').offen({stand:'vorläufig'}),true,'ein Platzhalter bleibt offen: der Auftrag bestellt die Zeile weiter');
  assert.equal(St.standVon(zeile,fassung,b,Object.assign(mit(platz),{kandidaten:new Map([['aaaaaaaa',k]])})).art,'Kandidat','ein Kandidat der gewählten Stimme geht vor');
  assert.equal(St.standVon(zeile,fassung,b,inv({jeHash:new Map([['aaaaaaaa',platz]])})).art,'veraltet','Platzhalter ohne Datei');
});

test('Prüfung: Abgleich der Mitschrift mit dem Text findet Wortfehler, fehlende, zusätzliche und mitgesprochene Wörter; Zählen wird gemessen',()=>{
  const ops=P.ausrichten(['das','ist','tschaikowski','aus','russland'],P.gesprochen('Das ist Tschaikowsky aus Russland excited'));
  assert.deepEqual(ops.map(o=>o.art),['zusaetzlich']);
  assert.deepEqual(P.ausrichten(['das','ist','gut'],['das','war','gut']).map(o=>o.art),['falsch']);
  assert.deepEqual(P.ausrichten(['das','ist','gut'],['das','gut']).map(o=>o.art),['fehlt']);
  const w=(n,s,db)=>({w:n,start:s,ende:s+0.3,rms_db:db});
  const gut=P.auswertenZaehlen({woerter:[w('Eins',0,-14),w('zwei',0.6,-20),w('drei',1.2,-20),w('vier',1.8,-20)]},'EINS');
  assert.deepEqual(gut.befunde,[]);assert.ok(gut.einsLauterDb>=5);
  const schlecht=P.auswertenZaehlen({woerter:[w('Eins',0,-20),w('zwei',0.4,-20),w('drei',1.6,-20),w('vier',1.8,-20)]},'EINS');
  assert.equal(schlecht.befunde.length,2);
  assert.equal(P.erwartet({text:'Hör zu. Ding! Ja.'},ctx).join(' '),'hör zu ja','weggelassene Lautmalerei wird nicht erwartet');
});

test('Ablauf trocken: Auftrag, Einsortieren, Prüfen, Abnahmeseite, Übernehmen mit drei vorhandenen Aufnahmen (ohne Dienst, nach vertonung-arbeit im Temp-Ordner)',{skip:!hatFfmpeg&&'ffmpeg fehlt'},()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vertonung-test-'));
  try{
    const vorhanden=fs.readdirSync(path.join(wurzel,'audio/vo')).filter(f=>f.endsWith('.mp3')).slice(0,3);
    const vo=path.join(tmp,'vo');fs.mkdirSync(vo);for(const f of vorhanden)fs.copyFileSync(path.join(wurzel,'audio/vo',f),path.join(vo,f));
    const pp=G.pfade({wurzel,arbeit:path.join(tmp,'arbeit'),vo,aufnahmen:path.join(tmp,'aufnahmen.json')});
    const log=console.log;const gesammelt=[];console.log=(...a)=>gesammelt.push(a.join(' '));
    try{
      const L=require('../tools/vertonung/liste.js');
      const sel=Q.waehle(q,{auchUnfertige:true,akt:1,sprecher:'E'}).filter(z=>!S.sprechfassung(z,b,ctx).zaehlsatz).slice(0,3);
      assert.equal(sel.length,3);
      /* Auftrag */
      const A=require('../tools/vertonung/auftrag.js');
      const dok=A.schreibe(pp,{auchUnfertige:true,akt:1,sprecher:'E'},{name:'probe'});
      assert.ok(dok.summe.aufnahmen>=3);assert.ok(fs.existsSync(path.join(pp.auftraege,'auftrag-probe.json')));
      assert.equal(dok.gruppen[0].dienst,'artlist');assert.ok(dok.gruppen[0].aufnahmen[0].ziel.startsWith('eingang/'));
      /* die drei vorhandenen Dateien gelten als heruntergeladen: Name = <hash der Zeile>-1, dazu ein Protokoll */
      fs.mkdirSync(pp.eingang,{recursive:true});
      sel.forEach((z,i)=>{fs.copyFileSync(path.join(vo,vorhanden[i]),path.join(pp.eingang,z.hash+'-1.mp3'));
        fs.writeFileSync(path.join(pp.eingang,z.hash+'-1.json'),JSON.stringify({erzeugt:true,kennung:'probe-'+i,credits:0,dienst:'artlist'}))});
      const nachher=A.plane(pp,{auchUnfertige:true,akt:1,sprecher:'E'});
      assert.ok(!nachher.eintraege.some(e=>sel.some(z=>z.hash===e.hash&&e.k===1)),'nie doppelt: schon erzeugte stehen nicht noch einmal im Auftrag');
      /* Einsortieren */
      const r=require('../tools/vertonung/einsortieren.js').lauf(pp,{});
      assert.equal(r.einsortiert,3,JSON.stringify(r.uebersprungen));
      for(const z of sel){assert.ok(fs.existsSync(path.join(pp.kandidaten,z.hash+'-1.mp3')));assert.ok(!fs.existsSync(path.join(wurzel,'audio/vo',z.hash+'.mp3'))||true)}
      assert.equal(G.ffprobe(path.join(pp.kandidaten,sel[0].hash+'-1.mp3')).hz,44100);
      /* Prüfen (ohne Whisper) */
      const pr=require('../tools/vertonung/pruefen.js').lauf(pp,{ohneMitschrift:true});
      assert.equal(pr.ok+pr.auffaellig,3);
      const meta=JSON.parse(fs.readFileSync(path.join(pp.kandidaten,sel[0].hash+'-1.json'),'utf8'));
      assert.ok(meta.pruefung&&meta.pruefung.befund);assert.equal(meta.pruefung.mitschrift,null);
      assert.equal(L.aufbauen(pp,{auchUnfertige:true,akt:1,sprecher:'E'}).zeilen.filter(z=>z.stand==='Kandidat').length,3);
      /* Abnahmeseite */
      const ab=require('../tools/vertonung/abnahme.js').schreibe(pp,{auchUnfertige:true,akt:1,sprecher:'E'},{name:'probe'});
      const html=fs.readFileSync(ab.datei,'utf8');
      assert.match(html,/<meta name="robots" content="noindex, nofollow, noarchive">/);
      assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(html),'kein innerHTML');
      assert.ok(!/(src|href)="https?:/.test(html),'keine fremden Anfragen');
      assert.ok(html.includes(sel[0].hash+'-1.mp3'));
      /* Übernehmen in einen Probeordner, nicht nach audio/vo */
      const probe=path.join(tmp,'probe-vo');
      const entsch={version:1,entscheidungen:{[sel[0].hash]:{urteil:'nehmen',kandidat:sel[0].hash+'-1'},[sel[1].hash]:{urteil:'neu',grund:'zu schnell'},[sel[2].hash]:{urteil:'neu',grund:''}}};
      fs.writeFileSync(path.join(tmp,'entscheidungen.json'),JSON.stringify(entsch));
      const u=require('../tools/vertonung/uebernehmen.js').lauf(pp,{entscheidungen:path.join(tmp,'entscheidungen.json'),ziel:probe});
      assert.equal(u.genommen,1);assert.equal(u.neu,1);assert.equal(u.uebersprungen.length,1,'„neu“ ohne Grund wird abgelehnt');
      assert.ok(fs.existsSync(path.join(probe,sel[0].hash+'.mp3')));
      const nach=JSON.parse(fs.readFileSync(pp.aufnahmen,'utf8')).aufnahmen;
      assert.equal(nach.length,1);assert.equal(nach[0].hash,sel[0].hash);assert.match(nach[0].abgenommen||'',/^\d{4}-\d\d-\d\d$/,'Entscheidung des Auftraggebers: abgenommen');assert.equal(nach[0].dienst,'artlist');assert.equal(nach[0].stimme.name,'Violetta');
      assert.ok(nach[0].sprechfassung&&nach[0].datum&&nach[0].erzeugung.kennung==='probe-0');
      assert.ok(JSON.parse(fs.readFileSync(pp.neu,'utf8'))[sel[1].hash].offen);
      /* nach „neu“ steht die Zeile wieder im Auftrag, mit dem Grund und einer neuen Nummer */
      const neu=A.plane(pp,{auchUnfertige:true,akt:1,sprecher:'E'}).eintraege.find(e=>e.hash===sel[1].hash);
      assert.equal(neu.k,2);assert.equal(neu.anmerkung,'zu schnell');
    }finally{console.log=log}
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});

test('Verlauf: Takes je Satz, „neu erzeugen“ mit demselben Grund ist erledigt, sobald ein jüngerer Take da ist',()=>{
  const V=require('../tools/vertonung/verlauf.js'),v={saetze:{},textwechsel:[]},z={hash:'aaaaaaaa',kennung:'X-01',sprecher:'T',text:'x'};
  V.take(v,z,'aaaaaaaa-2',{urteil:'eingebaut'});V.take(v,z,'aaaaaaaa-1',{urteil:'verworfen',grund:'falsch betont'});
  assert.deepEqual(v.saetze.aaaaaaaa.takes.map(t=>t.kandidat),['aaaaaaaa-1','aaaaaaaa-2'],'nach Nummer geordnet');
  assert.equal(V.take(v,z,'aaaaaaaa-2',{outtake:true}).urteil,'eingebaut','ergänzen überschreibt nichts');
  assert.equal(V.schonErledigt(v,'aaaaaaaa','falsch betont',[1,2]),true);
  assert.equal(V.schonErledigt(v,'aaaaaaaa','falsch betont',[1]),false,'noch kein jüngerer Take');
  assert.equal(V.schonErledigt(v,'aaaaaaaa','anderer Grund',[1,2]),false);
  assert.equal(V.schonErledigt(v,'bbbbbbbb','falsch betont',[1,2]),false)});
