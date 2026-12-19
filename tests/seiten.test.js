/* Übersicht der Test- und Dokuseiten (tools/seiten.js erzeugt docs/index.html). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const{sammle,seite,adresse,ZIEL}=require('../tools/seiten.js');
const root=path.resolve(__dirname,'..');
test('Übersicht: nicht für Suchmaschinen, ohne fremde Anfragen',()=>{
  const h=seite();
  assert.match(h,/<meta name="robots" content="noindex, nofollow, noarchive">/);
  assert.ok(!/(src|href)="https?:/.test(h),'keine fremden Adressen');
  assert.ok(!/<script/i.test(h),'kein Skript')});
test('Übersicht: jede Werkstattseite und jede HTML-Seite unter docs steht darin, jede Adresse führt zu einer Datei',()=>{
  const alle=sammle().flatMap(a=>a.seiten);
  const werkstatt=fs.readdirSync(path.join(root,'werkstatt'),{withFileTypes:true}).filter(e=>e.isDirectory()&&fs.existsSync(path.join(root,'werkstatt',e.name,'index.html'))).map(e=>'werkstatt/'+e.name+'/index.html');
  const docs=fs.readdirSync(path.join(root,'docs')).filter(n=>n.endsWith('.html')&&'docs/'+n!==ZIEL).map(n=>'docs/'+n);
  for(const rel of[...werkstatt,...docs,'index.html'])assert.ok(alle.some(s=>s.rel===rel),'fehlt: '+rel);
  for(const s of alle){
    assert.ok(s.titel,'Titel fehlt: '+s.rel);
    const ziel=path.join(root,'docs',adresse(s.rel)||'..');
    assert.ok(fs.existsSync(ziel),'Adresse führt ins Leere: '+s.rel+' → '+adresse(s.rel))}});
test('Übersicht: die Seite selbst steht nicht in ihrer Liste, zwei Läufe ergeben dasselbe',()=>{
  assert.ok(!sammle().flatMap(a=>a.seiten).some(s=>s.rel===ZIEL));
  assert.equal(seite(),seite())});
