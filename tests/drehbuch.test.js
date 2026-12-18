/* Drehbuch (tools/drehbuch.js). Hart geprüft wird nur, was nie passieren darf, damit neue Felder in den Daten keinen Strang blockieren:
   Der Generator bricht nicht ab; jede gesprochene Zeile der Daten steht im Drehbuch (an ihrem Platz oder unter „Noch nicht beschrieben“);
   keine „undefined“ oder „[object“; die Ausgabe ist wiederholbar; unbekannte Felder werden als Warnung gemeldet statt verschwiegen.
   Ob alles beschrieben ist (0 Warnungen, 0 Zeilen unter „Noch nicht beschrieben“), prüft die Integration mit node tools/drehbuch.js --pruefen --streng.
   Die Tests erzeugen das Drehbuch im Speicher und schreiben nichts ins Projekt. */
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const DB=require('../tools/drehbuch.js'),WELT=require('../welt.js'),DATEN=require('../raeume.js');
const wurzel=path.join(__dirname,'..');
const lauf=(zusatz={})=>DB.erzeuge({quelle:wurzel,stand:'Test',...zusatz});
const E=lauf();
const ZEILE=/^([A-Z][A-Z0-9]?)\|([\s\S]+)$/;
/* eigene Suche: alle gesprochenen Zeilen („X|…“) in allen Exporten von raeume.js, unabhängig vom Generator */
function zeilenDerDaten(D){
  const aus=[],gesehen=new Set();
  const gehe=x=>{if(typeof x==='string'){if(ZEILE.test(x))aus.push(x);return}
    if(x&&typeof x==='object'){if(gesehen.has(x)&&!Array.isArray(x))return;gesehen.add(x);for(const v of Object.values(x))gehe(v)}};
  for(const v of Object.values(D))gehe(v);
  return aus}
const text=z=>z.slice(z.indexOf('|')+1);
/* der Teil des Markdowns außerhalb von „Noch nicht beschrieben“ */
const ausserhalb=md=>{const a=md.indexOf('## Noch nicht beschrieben'),b=md.indexOf('## Zahlen und Stand');return a>0&&b>a?md.slice(0,a)+md.slice(b):md};

test('der Generator bricht mit den Daten des Projekts nicht ab und meldet seine Zahlen',t=>{
  assert.ok(E.md.length>1000&&E.html.length>1000);
  assert.ok(Array.isArray(E.warnungen));
  t.diagnostic(E.warnungen.length+' Warnungen, '+E.zahlen.ohneBeschreibung+' Zeilen noch nicht beschrieben (streng prüft: node tools/drehbuch.js --pruefen --streng)');
});

test('jede gesprochene Zeile der Daten steht im Drehbuch (Markdown und HTML), an ihrem Platz oder unter „Noch nicht beschrieben“',()=>{
  const daten=zeilenDerDaten(DATEN);
  assert.ok(daten.length>100,'zu wenige Zeilen gefunden: '+daten.length);
  for(const z of daten){
    assert.ok(E.md.includes(DB.mdEsc(text(z))),'fehlt im Markdown: '+z);
    assert.ok(E.html.includes(DB.esc(text(z))),'fehlt im HTML: '+z)}
  // auch die Zeilen, die die Regeln selbst kennen (welt.js), stehen darin
  for(const r of Object.values(DATEN.RAEUME))for(const o of r.orte||[])for(const z of WELT.zeilenVon(o))assert.ok(E.md.includes(DB.mdEsc(text(z))),'fehlt: '+z);
  assert.equal(E.zahlen.stellenDrehbuch,E.zahlen.stellenDaten,'jede Stelle ist abgedeckt');
  assert.equal(new Set(E.zeilen.map(z=>z.id)).size,E.zeilen.length,'Kennungen sind eindeutig');
});

test('kein „undefined“ und kein „[object“ in der Ausgabe; „NaN“ und „(nicht vorhanden)“ höchstens unter „Noch nicht beschrieben“',()=>{
  for(const[name,s]of[['md',E.md],['html',E.html]])for(const w of['undefined','[object'])assert.ok(!s.includes(w),name+' enthält '+w);
  for(const w of['NaN','(nicht vorhanden)'])assert.ok(!ausserhalb(E.md).includes(w),'md enthält '+w);
});

test('Grundgerüst: Warnhinweis, noindex, Stand, keine fremden Anfragen, Bilder neben der Seite',()=>{
  assert.match(E.md,/Achtung, verrät alle Lösungen\./);
  assert.match(E.html,/<meta name="robots" content="noindex, nofollow, noarchive">/); // nicht in Suchmaschinen, Links nicht verfolgen, keine Kopie im Zwischenspeicher
  for(const h of['## Räume','## Noch nicht beschrieben','## Zahlen und Stand'])assert.ok(E.md.includes(h),h);
  assert.ok((E.md.match(/^Stand der Daten: Test$/gm)||[]).length>=1);
  assert.ok(!/(src|href)="(https?:)?\/\//.test(E.html),'keine Adressen außerhalb');
  for(const b of E.bilder)assert.ok(E.html.includes('src="drehbuch-bilder/'+b.ziel+'"'),b.ziel);
});

test('unbekanntes Feld, unbekannte Ort-Art, unbekannter Export und neues Sprecherkürzel: kein Abbruch, Warnung, Zeilen unter „Noch nicht beschrieben“',()=>{
  const R=JSON.parse(JSON.stringify(DATEN.RAEUME)),raeume=Object.keys(R),r0=R[raeume[0]],r1=R[raeume[1]||raeume[0]];
  r0.orte[0].glitzer={farbe:'gold'};
  r0.orte.push({id:'zauberstab',art:'zauber',x:10,y:10,cap:'Zauberstab',lines:['P|Ein Satz an einem neuen Ort.']});
  r1.orte[0].neueZeilen=['E|Ein Satz in einem neuen Feld.'];
  r1.orte[0].lines=[...(Array.isArray(r1.orte[0].lines)?r1.orte[0].lines:[]),'XQ|Ein neuer Sprecher.'];
  const e=lauf({daten:{...DATEN,RAEUME:R,NEU:{saetze:['T|Ein Satz aus einem neuen Export.']}},welt:WELT});
  const rest=e.md.slice(e.md.indexOf('## Noch nicht beschrieben'));
  for(const s of['glitzer','zauber','neueZeilen','NEU'])assert.ok(rest.includes(s),s);
  for(const s of['Ein Satz an einem neuen Ort.','Ein Satz in einem neuen Feld.','Ein Satz aus einem neuen Export.','Ein neuer Sprecher.'])assert.ok(e.md.includes(s),s);
  assert.equal(e.zahlen.stellenDrehbuch,e.zahlen.stellenDaten,'auch die neuen Zeilen zählen');
  assert.ok(e.zahlen.ohneBeschreibung>=e.zahlen.ohneBeschreibung&&e.zahlen.ohneBeschreibung>E.zahlen.ohneBeschreibung);
  for(const w of[/glitzer/,/zauber/,/neueZeilen/,/NEU/,/Sprecherkürzel „XQ“/])assert.ok(e.warnungen.some(x=>w.test(x)),String(w));
  assert.ok(e.warnungen.length>E.warnungen.length);
});

test('fehlende Teile (fast leere Daten) brechen nicht ab',()=>{
  const e=lauf({daten:{RAEUME:{leer:{titel:'Leer',orte:[{art:'ansehen'}]}}},welt:WELT});
  assert.match(e.md,/## Räume/);
  for(const w of['undefined','[object'])assert.ok(!e.md.includes(w),w);
});

test('wiederholbar: gleiche Daten ergeben dieselbe Ausgabe; ein anderer Stand ändert nur die Standzeilen',()=>{
  const a=lauf(),b=lauf({stand:'Commit abc1234 vom 2026-12-31'});
  assert.equal(a.md,E.md);assert.equal(a.html,E.html);
  assert.notEqual(b.md,E.md);
  assert.equal(DB.ohneStand(b.md),DB.ohneStand(E.md));
  assert.equal(DB.ohneStand(b.html),DB.ohneStand(E.html));
});

test('„Texte der Bedienung“ liest ansicht.js, zählt nicht zu den Zeilen der Daten und bricht ohne Datei nicht ab',()=>{
  const ohne=lauf({ansicht:path.join(__dirname,'gibt-es-nicht.js')});
  assert.equal(ohne.zahlen.stellenDaten,E.zahlen.stellenDaten);
  assert.equal(ohne.zeilen.length,E.zeilen.length,'Texte der Bedienung bekommen keine Kennung');
  const tmp=path.join(os.tmpdir(),'drehbuch-ansicht-test-'+process.pid+'.js');
  fs.writeFileSync(tmp,"const a='P|Ein Satz der Bedienung.';\nconst b=`<button>Weiter spielen</button>`;\nthrow new Error('Interner Fehler hier');\n");
  try{const e=lauf({ansicht:tmp});
    assert.ok(e.md.includes('Ein Satz der Bedienung.'));
    assert.ok(e.md.includes('Weiter spielen'));
    assert.ok(!e.md.includes('Interner Fehler'));
    assert.equal(e.zahlen.stellenDaten,E.zahlen.stellenDaten)}
  finally{fs.rmSync(tmp,{force:true})}
});

test('„Texte der Bedienung“ liest auch die Teildateien unter ansicht/ aus skripte.json und nennt sie mit Dateinamen',()=>{
  assert.match(E.md,/Das hast du schon zugeordnet\. _\(ansicht\/raetsel\/zuordnen\.js, Zeile \d+\)_/);
  assert.match(E.md,/Das hast du schon geordnet\. _\(ansicht\/raetsel\/ordnen\.js, Zeile \d+\)_/);
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'drehbuch-quelle-'));
  try{
    fs.mkdirSync(path.join(tmp,'ansicht'));
    fs.writeFileSync(path.join(tmp,'skripte.json'),JSON.stringify(['raeume.js','ansicht.js','ansicht/teil.js']));
    fs.writeFileSync(path.join(tmp,'ansicht.js'),"const a='P|Satz im Hauptteil.';\n");
    fs.writeFileSync(path.join(tmp,'ansicht/teil.js'),"\nconst b='P|Satz im Hauptteil.';const c='P|Satz im Teil.';\n");
    const e=DB.erzeuge({quelle:tmp,daten:DATEN,stand:'Test'});
    assert.ok(e.md.includes('Satz im Hauptteil. _(ansicht.js, Zeile 1; ansicht/teil.js, Zeile 2)_'),'ein Satz in zwei Dateien nennt beide Fundstellen');
    assert.ok(e.md.includes('Satz im Teil. _(ansicht/teil.js, Zeile 2)_'))}
  finally{fs.rmSync(tmp,{recursive:true,force:true})}
});

test('K29: Wohin-jetzt-Hinweise je Raum, Titel und Ausblick der Akte, Gesamtzahl der Blätter, später betretbare Stationen sind beschrieben',()=>{
  const R=JSON.parse(JSON.stringify(DATEN.RAEUME)),r0=Object.keys(R)[0],KA=JSON.parse(JSON.stringify(DATEN.KARTE||{stationen:{}})),st=Object.keys(KA.stationen||{})[0];
  R[r0].weiter=['P|Weiter eins im Test.','P|Weiter zwei im Test.','P|Weiter drei im Test.'];
  if(st)Object.assign(KA.stationen[st],{braucht:['testflagge'],sperrgrund:'E|Station im Test noch zu.'});
  const AKTE=[{akt:1,titel:'Testakt eins',ziel:()=>true,freigegeben:true,ausblick:['E|Ausblick im Test.']}];
  const e=lauf({daten:{...DATEN,RAEUME:R,KARTE:KA,AKTE,BLAETTER_GESAMT:8},welt:WELT}),md=ausserhalb(e.md);
  for(const s of['Weiter eins im Test.','Weiter drei im Test.','Ausblick im Test.','Testakt eins','8 Notenblätter',...(st?['Station im Test noch zu.']:[])])assert.ok(md.includes(s),s);
  for(const w of[/\.weiter/,/ausblick/,/sperrgrund/,/BLAETTER_GESAMT/,/AKTE\[0\]\.titel/])assert.ok(!e.warnungen.some(x=>w.test(x)),String(w)+': '+e.warnungen.filter(x=>w.test(x)).join(' | '));
  assert.equal(e.zahlen.stellenDrehbuch,e.zahlen.stellenDaten);
});

test('K30 und K32: Musik und Raumbilder je Zustand, versteckte Orte, Lage je Zustand, Melodie ohne Blatt, Frage mit immer; Akt der Räume aus den Daten',()=>{
  const R=JSON.parse(JSON.stringify(DATEN.RAEUME)),ids=Object.keys(R),r0=R[ids[0]],o0=r0.orte.find(o=>o.art!=='ausgang')||r0.orte[0];
  r0.musik='klavier';r0.bilder=[{wenn:['testbild'],bild:r0.bild}];o0.versteckt=true;o0.figurBei=[{wenn:['testlage'],x:20,y:80,bis:70}];
  const g=Object.values(R).flatMap(r=>r.orte).find(o=>o.knoten);const n=Object.values(g.knoten).find(k=>Array.isArray(k.optionen)&&k.optionen.length);n.optionen[0].immer=true;
  const KAT=JSON.parse(JSON.stringify(DATEN.KATALOG));const m=Object.keys(KAT.melodien)[0];KAT.melodien.testmel={name:'Testwalzer',fundort:'im Test',ohneBlatt:true,takt:'3/4',noten:[['c5',2]]};
  // ein Raum hinter einer Tür mit akt_ende 1 gehört zu Akt 2
  const tuerRaum=ids[0];R[tuerRaum].orte.push({id:'testtuer',art:'ausgang',x:5,y:90,cap:'Testtür',ziel:['testraum','ein'],akt_ende:1});
  R.testraum={titel:'Testraum',orte:[{id:'zurueck',art:'ausgang',x:5,y:90,cap:'Zurück',ziel:[tuerRaum,ids[0]]}],eingaenge:{ein:[5,90]}};
  const AKTE=[{akt:1,titel:'Eins',ziel:()=>true,freigegeben:true},{akt:2,titel:'Zwei',ziel:()=>true,freigegeben:false}];
  const e=lauf({daten:{...DATEN,RAEUME:R,KATALOG:KAT,AKTE},welt:WELT}),md=ausserhalb(e.md);
  for(const s of['nur ein Klavier','Anderes Raumbild','versteckt: kein Tippkreis','an einer anderen Stelle','bleibt immer stehen','Ohne Notenblatt','### Testraum (Akt 2)'])assert.ok(md.includes(s),s);
  for(const w of[/musik/,/bilder/,/versteckt/,/figurBei/,/ohneBlatt/,/\.immer/])assert.ok(!e.warnungen.some(x=>w.test(x)),String(w)+': '+e.warnungen.filter(x=>w.test(x)).join(' | '));
  assert.ok(!/undefined|\[object/.test(md));
});

/* Akt 3 und Plakat (Stand 17.12.2026): neue Sprecher, Felder bildfolge, einrollen, folgt, spaeter, akt, Merkzeichen und Exporte sind beschrieben */
test('Akt 3: alle Sprecher haben Namen, die neuen Exporte und Merkzeichen sind bekannt',()=>{
  const md=ausserhalb(E.md);
  for(const w of[/Sprecherkürzel/,/Unbekannter Export/,/Merkzeichen ohne Beschreibung/])assert.ok(!E.warnungen.some(x=>w.test(x)),String(w)+': '+E.warnungen.filter(x=>w.test(x)).slice(0,3).join(' | '));
  for(const n of['Iwanow','Kaffeehauswirt','Teedame','Matrose','Hafenarbeiter','Instrumentenbauer','Schiffsjunge','Sohn des Kaffeehauswirts'])assert.ok(md.includes(n),n);
  assert.ok(!/\| unbekannt \|/.test(md));
  assert.ok(md.includes('sechs Notenblätter')||md.includes('Notenblatt 6'),'Ziel von Akt 3');
});

test('bildfolge: eine kleine Bewegung im Raumbild und am Ort ist beschrieben (Datei, Bilder, Folge, Takt, Pause)',()=>{
  const R=JSON.parse(JSON.stringify(DATEN.RAEUME)),ids=Object.keys(R),r0=R[ids[0]],o0=r0.orte.find(o=>o.art!=='ausgang')||r0.orte[0];
  r0.bilder=[{wenn:['testbild'],bild:r0.bild,bildfolge:{bild:'img/anim/test-ecke.webp',bilder:4,px:[10,20,30,40],folge:[0,1,2,1],takt:200,pause:1500}}];
  o0.bildfolge={bild:'img/anim/test-ort.webp',bilder:3,folge:[0,1,2],takt:100,pause:0};
  const e=lauf({daten:{...DATEN,RAEUME:R},welt:WELT}),md=ausserhalb(e.md);
  for(const s of['Im Bild bewegt sich','Bildfolge','test-ecke.webp','4 Bilder','200 Millisekunden','1,5 Sekunden Pause','test-ort.webp','ohne Pause'])assert.ok(md.includes(s),s);
  assert.ok(!e.warnungen.some(x=>/bildfolge/.test(x)),e.warnungen.filter(x=>/bildfolge/.test(x)).join(' | '));
  assert.ok(!/undefined|\[object/.test(md));
  // im Drehbuch des Projekts: das lose Plakat vor dem Theater
  assert.ok(ausserhalb(E.md).includes('plakat-ecke-theater.webp'));
});

test('einrollen und folgt: das Plakat rollt sich ein, der Notenfetzen fällt, danach geht es am nächsten Ort weiter',()=>{
  const md=ausserhalb(E.md);
  for(const s of['rollt sich ein','Notenfetzen','fällt','geht es gleich weiter bei'])assert.ok(md.includes(s),s);
  assert.ok(!E.warnungen.some(x=>/einrollen|\.folgt/.test(x)),E.warnungen.filter(x=>/einrollen|\.folgt/.test(x)).join(' | '));
  // ein erfundenes einrollen an einem anderen Gegenstand wird ebenfalls beschrieben, nicht verschwiegen
  const R=JSON.parse(JSON.stringify(DATEN.RAEUME)),o=Object.values(R).flatMap(r=>r.orte).find(x=>x.art==='gegenstand'&&!x.einrollen);
  o.einrollen={px:[1,2,3,4],fetzen:[5,6]};
  const e=lauf({daten:{...DATEN,RAEUME:R},welt:WELT});
  assert.ok(!e.warnungen.some(x=>/einrollen/.test(x)));
  assert.ok((ausserhalb(e.md).match(/rollt sich ein/g)||[]).length>(md.match(/rollt sich ein/g)||[]).length);
});

test('spaeter, akt und Verwandtes: Stationen, Orte, Eintritte und Proben eines späteren Akts sind beschrieben',()=>{
  const md=ausserhalb(E.md);
  for(const s of['Dieser Teil des Abenteuers kommt noch','Gehört zu Akt 3','Solange Akt 3 nicht freigegeben ist'])assert.ok(md.includes(s),s);
  for(const w of[/\.spaeter/,/\.akt\b/,/figurVorspiel/,/\.tiefe/,/\.nah\b/,/AKTE\[\d+\]\.raeume/,/Zeile ohne Beschreibung/])assert.ok(!E.warnungen.some(x=>w.test(x)),String(w)+': '+E.warnungen.filter(x=>w.test(x)).slice(0,3).join(' | '));
  assert.equal(E.zahlen.ohneBeschreibung,0);
  const KA=JSON.parse(JSON.stringify(DATEN.KARTE)),st=Object.keys(KA.stationen)[0];
  Object.assign(KA.stationen[st],{akt:3,spaeter:'E|Später im Test.'});
  const e=lauf({daten:{...DATEN,KARTE:KA},welt:WELT});
  assert.ok(ausserhalb(e.md).includes('Später im Test.'));
  assert.equal(e.zahlen.stellenDrehbuch,e.zahlen.stellenDaten);
});

test('Gegenstände mit Instrument, Bild und Schau, das Aufgabenbuch und die Figurengrößen sind beschrieben',()=>{
  const md=ausserhalb(E.md);
  for(const s of['Aufgabenbuch','Hilf Iwanow','Finde ein Kind, das im Chinesischen Tanz','Leg das ','Figurengröße'])assert.ok(md.includes(s),s);
  for(const w of[/KATALOG\.aufgaben/,/GEGENSTAENDE\.\w+\.(instrument|bild|schau)/])assert.ok(!E.warnungen.some(x=>w.test(x)),String(w));
  assert.deepEqual(E.warnungen,[]);
});
