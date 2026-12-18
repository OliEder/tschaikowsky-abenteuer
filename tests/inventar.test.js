/* Inventar (tools/inventar.js): Beschreibungen, „benutzt in“ an einer kleinen Beispielwelt, Kommentare, MP3-Dauer, Übereinstimmung der Figurentabellen
   mit tools/uebersichten.js und die Vollständigkeit der Pflichtbeschreibungen. Ob die Dateien unter docs/inventar/ aktuell sind, prüft pruefe:doku
   (node tools/inventar.js --pruefen). Der Test hängt nicht daran, ob eine bestimmte Datei gerade benutzt ist. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const I=require('../tools/inventar.js'),U=require('../tools/uebersichten.js');
const wurzel=path.join(__dirname,'..');
const quelle=fs.readFileSync(path.join(wurzel,'tools/uebersichten.js'),'utf8');
const tabelle=name=>{const m=quelle.match(new RegExp('const '+name+'=(\\{[^}]*\\}|\\[[^\\]]*\\])'));assert.ok(m,name+' nicht gefunden in tools/uebersichten.js');return new Function('return '+m[1])()};

test('die Tabellen der Figuren stimmen mit tools/uebersichten.js überein',()=>{
  assert.deepEqual(I.BILDER_JE,tabelle('BILDER_JE'));
  assert.deepEqual(I.FIGUR_VON,tabelle('FIGUR_VON'));
  assert.deepEqual(I.NAMEN,tabelle('NAMEN'));
});

test('die Gruppierung der Figuren stimmt mit uebersichten.sammle() überein',()=>{
  const eigene=I.figurenSammeln(),fremde=new Map(U.sammle());
  const art={bild:'bild',folge:'folge',kandidat:'kandidat'};
  assert.deepEqual([...eigene.keys()].sort(),[...fremde.keys()].sort());
  for(const[id,g]of eigene)for(const a of Object.keys(art))
    assert.deepEqual([...g[a]].sort(),fremde.get(id).filter(e=>e.art===a).map(e=>e.rel).sort(),id+': '+a);
});

test('beschreibung: genauer Pfad geht vor Muster, längeres Muster vor kürzerem, sonst null',()=>{
  const tab={'img/a/*.webp':'Muster kurz','img/a/x-*.webp':'Muster lang','img/a/x-1.webp':'genau'};
  assert.equal(I.beschreibung('img/a/x-1.webp',tab),'genau');
  assert.equal(I.beschreibung('img/a/x-2.webp',tab),'Muster lang');
  assert.equal(I.beschreibung('img/a/y.webp',tab),'Muster kurz');
  assert.equal(I.beschreibung('img/b/y.webp',tab),null);
  assert.equal(I.beschreibung('img/a/u/y.webp',tab),null,'* gilt nicht über Ordnergrenzen');
});

test('ohneKommentare: nimmt Kommentare weg, lässt Zeichenketten mit // und /* unberührt',()=>{
  const t="const a='http://x/img/a.jpg'; // img/k1.jpg\n/* img/k2.jpg */const b=\"img/b.jpg\";const c=`/*img/c.jpg*/`;";
  const r=I.ohneKommentare(t,'js');
  assert.ok(r.includes('http://x/img/a.jpg')&&r.includes('img/b.jpg')&&r.includes('img/c.jpg'));
  assert.ok(!r.includes('k1.jpg')&&!r.includes('k2.jpg'));
  assert.ok(!I.ohneKommentare('a /* img/z.png */ b','css').includes('z.png'));
});

/* kleine Beispielwelt */
const sample=()=>I.baueKontext({
  welt:{
    RAEUME:{r:{bild:'img/szenen/a.jpg',bilder:[{wenn:['x'],nicht:['y'],bild:'img/szenen/a-x.jpg'}],orte:[{id:'o',art:'gespraech',figur:'tsch',gibt:'g'}]}},
    KATALOG:{melodien:{m:{summen:'stuecke/m/m-summen-1-16',klang:{klavier:'audio/stuecke/m/m-klavier-1-16.mp3'}}}},
    GEGENSTAENDE:{g:{name:'Ding',bild:'img/gegenstaende/ding.webp'}}},
  fig:{P:'pip'},
  code:{
    'ansicht/x.js':"const a='img/szenen/code.jpg'; // img/szenen/komm.jpg\nconst f='img/fig/'+n+'.webp';const o='img/ordner/';const n='img/nummer'+i+'.jpg';const q='clara';",
    'welt.css':'.a{background:url(img/ui/css.jpg)}'},
  werkstatt:{'werkstatt/w/index.html':'<img src="../../img/szenen/nurw.jpg">'},
  tests:{'tests/t.test.js':"x('img/szenen/nurt.jpg')"},
  doku:{'docs/d.md':'siehe img/szenen/nurd.jpg'},
  spiel:['audio/spiel/f/c5.mp3']});
const n=(rel,k=sample())=>I.nutzung(rel,k);

test('nutzung: Daten nennen den Pfad in der Welt, Varianten mit ihrer Bedingung',()=>{
  assert.deepEqual(n('img/szenen/a.jpg').daten.map(d=>d.label),['r.bild']);
  assert.deepEqual(n('img/szenen/a-x.jpg').daten.map(d=>d.label),['r.bilder[0 (wenn x; nicht y)].bild']);
  assert.deepEqual(n('img/gegenstaende/ding.webp').daten.map(d=>[d.label,d.name]),[['GEGENSTAENDE.g.bild','Ding']]);
  assert.ok(n('img/szenen/a.jpg').benutzt);
});
test('nutzung: Wege ohne audio/ und .mp3 und volle Pfade in den Katalogdaten',()=>{
  assert.ok(n('audio/stuecke/m/m-summen-1-16.mp3').benutzt);
  assert.ok(n('audio/stuecke/m/m-klavier-1-16.mp3').benutzt);
  assert.ok(!n('audio/stuecke/m/m-orchester-1-16.mp3').benutzt);
});
test('nutzung: Code, Kommentar zählt nicht, CSS, Ordner, Anfang mit Nummer',()=>{
  assert.deepEqual(n('img/szenen/code.jpg').code,['ansicht/x.js']);
  assert.ok(n('img/ui/css.jpg').benutzt);
  const k=n('img/szenen/komm.jpg');assert.ok(!k.benutzt);assert.deepEqual(k.kommentar,['ansicht/x.js']);
  assert.ok(n('img/ordner/irgendwas.jpg').benutzt,'Ordner, den eine Zeichenkette ganz nennt');
  assert.ok(n('img/nummer3.jpg').benutzt,'Anfang mit Nummer');
  assert.ok(!n('img/nummer3/x.jpg').benutzt);
});
test('nutzung: Figuren aus Feld figur, FIG und Namen im Code; nicht aus beliebigem Text',()=>{
  assert.deepEqual(n('img/fig/tsch.webp').daten.map(d=>d.label),['r.orte[o].figur']);
  assert.ok(n('img/fig/pip.webp').benutzt);
  assert.ok(n('img/fig/clara.webp').benutzt,"Name als Zeichenkette in einer Datei, die img/fig/ zusammensetzt");
  assert.ok(!n('img/fig/maus.webp').benutzt);
});
test('nutzung: Treffer nur in Werkstatt, Tests oder Doku gelten nicht als benutzt',()=>{
  for(const[rel,feld]of[['img/szenen/nurw.jpg','werkstatt'],['img/szenen/nurt.jpg','test'],['img/szenen/nurd.jpg','doku']]){
    const x=n(rel);assert.ok(!x.benutzt,rel);assert.equal(x[feld].length,1,rel);
    assert.match(I.benutztIn(x),/\*\*unbenutzt\*\* \(nur /,rel)}
});
test('nutzung: Töne aus audio/spiel/index.json zählen, wenn der Code den Ordner nennt',()=>{
  const k=I.baueKontext({welt:{},code:{'ansicht/i.js':"fetch('audio/spiel/'+d)"},spiel:['audio/spiel/f/c5.mp3']});
  assert.ok(I.nutzung('audio/spiel/f/c5.mp3',k).benutzt);
  assert.ok(!I.nutzung('audio/spiel/f/d5.mp3',k).benutzt);
  assert.ok(!n('audio/spiel/f/c5.mp3').benutzt,'ohne den Ordner im Code kein Treffer');
});
test('einstufung: jede Datei hat genau eine',()=>{
  const k=sample();
  for(const rel of['img/szenen/a.jpg','img/szenen/komm.jpg','img/szenen/nurw.jpg','img/szenen/nurt.jpg','img/szenen/nurd.jpg','img/szenen/nix.jpg'])
    assert.equal(typeof I.einstufung(I.nutzung(rel,k)),'string',rel);
  assert.equal(I.einstufung(n('img/szenen/nix.jpg')),'unbenutzt');
  assert.equal(I.einstufung(n('img/szenen/a.jpg')),'benutzt');
});

test('mp3Dauer: Xing-Kopf (Bildzahl mal Bildlänge durch Abtastrate); echte Datei plausibel; Müll gibt null',()=>{
  const kopf=Buffer.alloc(4+32+16+400);kopf.set([0xff,0xfb,0x90,0x00],0);kopf.write('Xing',36,'latin1');kopf.writeUInt32BE(1,40);kopf.writeUInt32BE(100,44);
  const tmp=path.join(require('node:os').tmpdir(),'inventar-test-'+process.pid+'.mp3');fs.writeFileSync(tmp,kopf);
  try{assert.ok(Math.abs(I.mp3Dauer(tmp)-100*1152/44100)<1e-9)}finally{fs.rmSync(tmp,{force:true})}
  const echt=path.join(wurzel,'audio/stuecke/marsch/marsch-klavier-1-16.mp3');
  if(fs.existsSync(echt)){const d=I.mp3Dauer(echt);assert.ok(d>10&&d<120,'Dauer '+d)}
  const muell=path.join(require('node:os').tmpdir(),'inventar-test-m-'+process.pid+'.mp3');fs.writeFileSync(muell,Buffer.from('kein mp3'));
  try{assert.equal(I.mp3Dauer(muell),null)}finally{fs.rmSync(muell,{force:true})}
});

test('der ganze Lauf: Pflichtbeschreibungen vollständig, Dateien nicht zu lang, zwei Läufe gleich, jede Datei genau eine Einstufung',()=>{
  const a=I.baueAlles(),b=I.baueAlles();
  assert.deepEqual(a.luecken.filter(l=>l.pflicht).map(l=>l.rel),[],'Szenenbild oder Standbild ohne Satz in docs/inventar/beschreibungen.json');
  assert.deepEqual(a.dateien,b.dateien,'der Lauf ist nicht stabil');
  for(const[name,text]of Object.entries(a.dateien))assert.ok(text.split('\n').length<=270,name+' hat '+text.split('\n').length+' Zeilen: teilen');
  for(const rel of fs.readdirSync(path.join(wurzel,'img/szenen')).filter(x=>/\.(jpg|webp|png)$/.test(x)).map(x=>'img/szenen/'+x))
    assert.ok(['benutzt','nur Werkstatt','nur Test','nur Doku','nur Kommentar','unbenutzt'].includes(I.einstufung(I.nutzung(rel,a.kontext))),rel);
});
test('ohne Satz für ein Szenenbild ist die Pflicht verletzt (Meldung nennt die Datei)',()=>{
  const voll=I.baueAlles().tab,tab={...voll};delete tab['img/szenen/markt.jpg'];
  const l=I.baueAlles({tab}).luecken.filter(x=>x.pflicht).map(x=>x.rel);
  assert.deepEqual(l,['img/szenen/markt.jpg']);
});
test('das Offline-Paket packt docs/inventar nicht mit',()=>{
  const p=JSON.parse(fs.readFileSync(path.join(wurzel,'paket.json'),'utf8'));
  assert.ok(![...p.grund,...p.musik].some(f=>f.startsWith('docs/')));
});
