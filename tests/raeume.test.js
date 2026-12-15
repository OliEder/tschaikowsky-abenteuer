/* Tests für den Inhalt in raeume.js (Akt-1-Ausschnitt): Struktur, Lösbarkeit, Dateien, Karte, Katalog. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const PRUEFUNG=require('../pruefung.js');
const WELT=require('../welt.js');
const{RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,START,ZIEL}=require('../raeume.js');
const extra={karte:KARTE,katalog:KATALOG};
const wurzel=path.join(__dirname,'..');
const da=f=>assert.ok(fs.existsSync(path.join(wurzel,f)),'Datei fehlt: '+f);
const alleOrte=()=>Object.entries(RAEUME).flatMap(([rid,r])=>r.orte.map(o=>[rid,o]));
const knoten=o=>Object.values(o.knoten||{});
const antworten=o=>knoten(o).flatMap(n=>n.optionen);

test('Struktur der Räume, der Karte und des Katalogs ist in Ordnung',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(RAEUME,KOMBI,START,extra),[]);
});

test('Der Ausschnitt ist lösbar, ohne Sackgasse, jeder Ort erreichbar, alle Räume besucht',()=>{
  const r=PRUEFUNG.loesbar(RAEUME,KOMBI,START,ZIEL,{karte:KARTE});
  assert.equal(r.loesbar,true);
  assert.deepEqual(r.sackgassen,[]);
  assert.deepEqual(r.nie,[]);
  assert.deepEqual(r.raeume.sort(),Object.keys(RAEUME).sort());
  assert.ok(r.zustaende<20000,'Zustände: '+r.zustaende);
});

test('Die kennt:-Antworten sind im Suchlauf erreichbar, jede Melodie lässt sich benennen',()=>{
  for(const id of Object.keys(KATALOG.melodien)){
    const r=PRUEFUNG.loesbar(RAEUME,KOMBI,START,z=>z.flaggen['kennt:'+id]===true,{karte:KARTE});
    assert.equal(r.loesbar,true,'kennt:'+id+' nicht erreichbar');
  }
});

test('Zu jeder Melodie gibt es eine Antwort, die kennt:<id> setzt, und gehoert:<id> kommt von einem Hören-Ort',()=>{
  const gesetzt=new Set(alleOrte().flatMap(([,o])=>antworten(o).flatMap(a=>a.setzt||[])));
  const hoeren=alleOrte().filter(([,o])=>o.art==='hoeren').map(([,o])=>o.melodie);
  for(const id of Object.keys(KATALOG.melodien)){
    assert.ok(gesetzt.has('kennt:'+id),'keine Antwort setzt kennt:'+id);
    assert.ok(hoeren.includes(id),'kein Hören-Ort für '+id);
  }
});

test('Jedes Wissen des Katalogs kommt vor, und jedes vorkommende Wissen steht im Katalog',()=>{
  const benutzt=new Set(alleOrte().flatMap(([,o])=>[
    ...(o.reaktionen||[]).filter(r=>!Array.isArray(r)).map(r=>r.wissen),
    ...knoten(o).map(n=>n.wissen)].filter(Boolean)));
  for(const id of Object.keys(KATALOG.wissen))assert.ok(benutzt.has(id),'Wissen ohne Ort: '+id);
  for(const id of benutzt)assert.ok(KATALOG.wissen[id],'Wissen nicht im Katalog: '+id);
});

test('Katalog-Ids sind nicht numerisch (die Reihenfolge der Schlüssel bliebe sonst nicht erhalten)',()=>{
  const ids=[...Object.keys(KATALOG.melodien),...Object.keys(KATALOG.wissen),...KATALOG.fragen.map(q=>q.id)];
  for(const id of ids)assert.ok(!/^\d+$/.test(id),'numerische Katalog-id: '+id);
});

test('Bilder, Ausschnitte und Figuren existieren',()=>{
  for(const r of Object.values(RAEUME))da(r.bild);
  for(const m of Object.values(KATALOG.melodien))da('audio/'+m.ausschnitt+'.mp3');
  for(const f of['pip','tsch','erz','koenig','buch','drehorgel'])da('img/fig/'+f+'.webp');
  da('img/karte.jpg');
});

test('Die Räume zeigen die neuen Bilder unter img/szenen',()=>{
  const bild={markt:'markt',buero:'buero',arbeitszimmer:'arbeitszimmer',buchladen:'buchladen',theater_aussen:'aussen-theater',buchladen_aussen:'aussen-buchladen'};
  assert.deepEqual(Object.keys(RAEUME).sort(),Object.keys(bild).sort());
  for(const[rid,n]of Object.entries(bild))assert.equal(RAEUME[rid].bild,'img/szenen/'+n+'.jpg');
});

test('Summen-Dateien existieren (medien liefert sie mit M2)',{todo:'bis der Strang medien die Summen liefert; danach todo entfernen'},()=>{
  for(const m of Object.values(KATALOG.melodien))da('audio/'+m.summen+'.mp3');
});

test('Jeder Raum gehört zu einer Station, und mindestens drei Stationen sind betretbar',()=>{
  for(const raum of Object.keys(RAEUME))assert.ok(KARTE.stationen[KARTE.raumStation[raum]],'Raum ohne Station: '+raum);
  assert.ok(Object.keys(KARTE.stationen).length>=3);
});

test('Die Karte betritt Theater und Buchladen von draußen',()=>{
  assert.deepEqual(KARTE.stationen.theater.einstieg,['theater_aussen','strasse']);
  assert.deepEqual(KARTE.stationen.buchladen.einstieg,['buchladen_aussen','strasse']);
  assert.equal(KARTE.raumStation.theater_aussen,'theater');
  assert.equal(KARTE.raumStation.buchladen_aussen,'buchladen');
});

test('Kein Innenraum springt auf die Karte, nur Markt und die beiden Außenansichten',()=>{
  const aussen=['markt','theater_aussen','buchladen_aussen'];
  for(const[rid,o]of alleOrte())if(o.art==='ausgang'&&o.ziel==='karte')
    assert.ok(aussen.includes(rid),rid+'.'+o.id+' springt aus einem Innenraum auf die Karte');
  for(const rid of aussen)assert.ok(RAEUME[rid].orte.some(o=>o.art==='ausgang'&&o.ziel==='karte'),rid+' ohne Kartenausgang');
  assert.deepEqual(RAEUME.buero.orte.find(o=>o.id==='strasse').ziel,['theater_aussen','tuer']);
  assert.deepEqual(RAEUME.buchladen.orte.find(o=>o.id==='tuer_raus').ziel,['buchladen_aussen','tuer']);
  assert.deepEqual(RAEUME.theater_aussen.orte.find(o=>o.id==='tuer').ziel,['buero','strasse']);
  assert.deepEqual(RAEUME.buchladen_aussen.orte.find(o=>o.id==='tuer').ziel,['buchladen','tuer']);
});

test('Die Außenansichten haben ihr Wissen: Theater (Mariinski) und Schaufenster (Erzgebirge)',()=>{
  const wissen=rid=>RAEUME[rid].orte.flatMap(o=>(o.reaktionen||[]).map(r=>r.wissen)).filter(Boolean);
  assert.deepEqual(wissen('theater_aussen'),['mariinski']);
  assert.deepEqual(wissen('buchladen_aussen'),['erzgebirge']);
  assert.ok(RAEUME.buchladen.orte.find(o=>o.id==='regal').sonst.length>=2,'Regal behält eine eigene Reaktion mit sonst');
});

test('Alle drei Darstellungen von Ausgängen kommen vor',()=>{
  const d=new Set();
  for(const r of Object.values(RAEUME))for(const o of r.orte)if(o.art==='ausgang')d.add(o.darstellung);
  assert.deepEqual([...d].sort(),['karte','platz','tuer']);
});

test('Jeder Gegenstand, den ein Ort oder eine Kombination liefert oder verlangt, hat einen Namen und ein Zeichen',()=>{
  const ids=new Set();
  for(const r of Object.values(RAEUME))for(const o of r.orte){if(o.gibt)ids.add(o.gibt);if(o.mit)ids.add(o.mit)}
  for(const k of KOMBI){ids.add(k.a);ids.add(k.b);ids.add(k.ergibt)}
  for(const i of ids)assert.ok(GEGENSTAENDE[i]&&GEGENSTAENDE[i].name&&GEGENSTAENDE[i].e,'Gegenstand ohne Eintrag: '+i);
});

test('Das Klavier verlangt alle drei gehörten Stücke, jedes hat einen Hören-Ort',()=>{
  const klavier=RAEUME.arbeitszimmer.orte.find(o=>o.id==='klavier');
  assert.deepEqual([...klavier.braucht].sort(),['gehoert:marsch','gehoert:walzer','gehoert:zuckerfee']);
  const hoeren=Object.values(RAEUME).flatMap(x=>x.orte.filter(o=>o.art==='hoeren').map(o=>o.melodie));
  assert.deepEqual(hoeren.sort(),['marsch','walzer','zuckerfee']);
});

test('Tippstellen liegen mindestens 20 Einheiten auseinander',()=>{
  for(const[id,r]of Object.entries(RAEUME))r.orte.forEach((a,i)=>r.orte.slice(i+1).forEach(b=>
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=20,id+': Beschriftungen von '+a.id+' und '+b.id+' überdecken sich (Abstand '+Math.hypot(a.x-b.x,a.y-b.y).toFixed(1)+')')));
});

/* ---- Nachbesserung nach der Prüfung (K12c) ---- */
const ort=(rid,id)=>RAEUME[rid].orte.find(o=>o.id===id);
const zeilen=o=>WELT.zeilenVon(o).join('\n');
const kopie=x=>JSON.parse(JSON.stringify(x));

test('Das Jahr 1892 steht nur am Kalender und im Wissen dazu (die Zahl des Schlosses wird nicht vorab verraten)',()=>{
  for(const[rid,o]of alleOrte()){
    if(rid==='buero'&&o.id==='kalender')continue;
    assert.ok(!zeilen(o).includes('1892'),rid+'.'+o.id+' nennt das Jahr 1892 vor dem Kalender');
  }
  for(const[id,w]of Object.entries(KATALOG.wissen))if(id!=='jahr1892')assert.ok(!w.text.includes('1892'),'Wissen '+id+' nennt 1892');
});

test('Die Lösung des Zahlenschlosses steht im Kalender oder im Wissen dazu',()=>{
  const ans=ort('buero','schublade').raetsel.ans;
  assert.ok(zeilen(ort('buero','kalender')).includes(ans)||KATALOG.wissen.jahr1892.text.includes(ans));
});

test('Die Sperre am Klavier zählt ihre Bedingungen nicht auf, der Hinweis Stufe 1 der Kombination ist nur ein Anstoß',()=>{
  const g=ort('arbeitszimmer','klavier').sperrgrund;
  assert.ok(!/Notenblatt|Melodie|gehört/.test(g),'sperrgrund verrät die Bedingungen: '+g);
  assert.ok(!/Hälfte|passen|zusammen/.test(KOMBI[0].hinweise[0]),'Stufe 1 ist zu deutlich: '+KOMBI[0].hinweise[0]);
});

test('Gemälde und Plakat nennen nur, was im Bild zu sehen ist, und verraten das Schloss nicht',()=>{
  const bild=zeilen(ort('buero','bild'));
  assert.ok(!/Schloss|Zahl|steht/.test(bild),'Gemälde: '+bild);
  const plakat=zeilen(ort('theater_aussen','plakat'));
  assert.ok(!/Darunter|steht/.test(plakat),'Plakat: '+plakat);
});

test('Gespräche: eine Antwort, die Wissen bringt, verschwindet, sobald es gelernt ist',()=>{
  for(const[rid,o]of alleOrte().filter(([,o])=>o.art==='gespraech'))
    for(const[kid,n]of Object.entries(o.knoten))n.optionen.forEach((a,i)=>{
      const w=a.weiter&&o.knoten[a.weiter].wissen;
      if(w)assert.ok((a.nicht||[]).includes('gelernt:'+w),rid+'.'+o.id+':'+kid+' Antwort '+(i+1)+' wiederholt '+w+' ohne nicht gelernt');
    });
});

test('Die Antwort „Ich habe Melodien gehört“ gibt es erst nach dem ersten Hören; jede Antwort, die eine Melodie benennt, braucht gehoert:<id>',()=>{
  const hoeren=alleOrte().filter(([,o])=>o.art==='hoeren');
  assert.equal(hoeren.length,3);
  for(const[rid,o]of hoeren)assert.equal(o.flagge,'hat_gehoert',rid+'.'+o.id+' setzt hat_gehoert nicht');
  const tsch=ort('arbeitszimmer','tsch');
  for(const[kid,n]of Object.entries(tsch.knoten))n.optionen.forEach(a=>{
    if(a.weiter==='melodien'&&['hallo','wieder'].includes(kid))assert.ok((a.braucht||[]).includes('hat_gehoert'),kid+': melodien ohne hat_gehoert');
    for(const f of a.setzt||[]){const m=f.match(/^kennt:(.+)$/);if(m)assert.ok((a.braucht||[]).includes('gehoert:'+m[1]),kid+': '+f+' ohne gehoert:'+m[1])}});
});

test('Tschaikowskis Lebenslauf stimmt für Dezember 1892 (Orchestrion, Nussknacker noch in Arbeit)',()=>{
  const alles=zeilen(ort('arbeitszimmer','tsch'))+'\n'+Object.values(KATALOG.wissen).map(w=>w.text).join('\n');
  assert.ok(/Orchestrion/.test(alles));
  assert.ok(!/mechanisches Klavier|Ballette Nussknacker|Nussknacker und Schwanensee/.test(alles));
  assert.ok(/Dornröschen/.test(alles)&&/arbeite ich am Nussknacker/.test(alles));
});

test('Der Auftrag von 1891 ist ein Gesprächsknoten mit Wissen im Katalog',()=>{
  const tsch=ort('arbeitszimmer','tsch');
  assert.ok(Object.values(tsch.knoten).some(n=>n.wissen==='auftrag'));
  assert.ok(/1891/.test(KATALOG.wissen.auftrag.text));
});

test('Pip hilft auf dem Markt nach dem Fund des Blatts mit dem Wegweiser, ohne gleich das Theater zu nennen',()=>{
  const z=WELT.neu(RAEUME,START);
  assert.equal(WELT.hinweis(z,RAEUME,KOMBI).text,ort('markt','stand').hinweise[0]);
  WELT.ausloesen(z,RAEUME,'stand');
  const w=ort('markt','wegweiser').hinweise;
  assert.equal(w.length,3);
  assert.equal(WELT.hinweis(z,RAEUME,KOMBI).text,w[0]);
  assert.equal(WELT.hinweis(z,RAEUME,KOMBI).text,w[1]);
  assert.ok(!/Theater|Karte/.test(w[0]+w[1]),'Stufe 1 und 2 verraten das Ziel');
});

test('Jede Sperre und jeder Fundort hat drei Hinweisstufen',()=>{
  for(const[rid,o]of alleOrte())if(o.mit||(o.braucht&&o.braucht.length)||o.art==='raetsel'||o.gibt)
    assert.equal((o.hinweise||[]).length,3,rid+'.'+o.id+' ohne Hinweise');
});

test('Die Eingänge liegen auf der Laufbahn des Raums',()=>{
  const abstand=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
  for(const[rid,r]of Object.entries(RAEUME))for(const[n,p]of Object.entries(r.eingaenge)){
    const d=Math.min(...r.weg.slice(1).map((b,i)=>abstand(p,r.weg[i],b)));
    assert.ok(d<=1.5,rid+'.'+n+' liegt '+d.toFixed(1)+' neben der Laufbahn');
  }
});

test('Die Wegpunkte der Karte liegen im Bild der Karte, die Beschriftung des Büro-Ausgangs passt zur Glastür',()=>{
  for(const[a,b,via]of KARTE.wege)for(const[x,y]of via){
    assert.ok(x>=9&&x<=151&&y>=10&&y<=90,a+'-'+b+': Wegpunkt '+x+','+y+' außerhalb des Kartenbilds');
  }
  assert.equal(ort('buero','strasse').cap,'Zur Straße');
});

/* Die Hauptsperren sind echte Sperren: fällt eine Quelle weg, ist das Ziel unerreichbar.
   (Fiele stattdessen die Bedingung an der Sperre weg, bliebe die Welt lösbar, und dieser Test schlüge an.) */
const loesbarOhne=f=>{const R=kopie(RAEUME),K=kopie(KOMBI);f(R,K);return PRUEFUNG.loesbar(R,K,START,ZIEL,{karte:KARTE}).loesbar};
test('Ohne eine der Quellen ist das Ziel nicht erreichbar',()=>{
  assert.equal(loesbarOhne(()=>{}),true);
  assert.equal(loesbarOhne(R=>{delete R.buero.orte.find(o=>o.id==='schublade').gibt}),false,'ohne Schlüssel');
  assert.equal(loesbarOhne(R=>{delete R.markt.orte.find(o=>o.id==='stand').gibt}),false,'ohne oberes Blatt');
  assert.equal(loesbarOhne(R=>{delete R.buero.orte.find(o=>o.id==='papierkorb').gibt}),false,'ohne unteres Blatt');
  assert.equal(loesbarOhne((R,K)=>{K.length=0}),false,'ohne Kombination');
  assert.equal(loesbarOhne(R=>{delete R.arbeitszimmer.orte.find(o=>o.id==='klavier').flagge}),false,'ohne gespieltes Klavier');
  assert.equal(loesbarOhne(R=>{R.buero.orte.find(o=>o.id==='tuer').ziel=['buero','tuer']}),false,'Tür führt nicht ins Arbeitszimmer');
});

test('Die Bedingungen der Hauptsperren stehen fest',()=>{
  const tuer=ort('buero','tuer'),klavier=ort('arbeitszimmer','klavier'),pult=ort('arbeitszimmer','notenpult'),schublade=ort('buero','schublade');
  assert.equal(tuer.mit,'schluessel');
  assert.deepEqual(tuer.ziel,['arbeitszimmer','tuer']);
  assert.equal(schublade.raetsel.code!==undefined,true);
  assert.equal(schublade.gibt,'schluessel');
  assert.equal(klavier.mit,'notenblatt');
  assert.equal(klavier.flagge,'klavier_gespielt');
  assert.equal(klavier.raetsel.passt,'walzer');
  assert.equal(pult.mit,'notenblatt');
  assert.deepEqual(pult.braucht,['klavier_gespielt']);
  assert.equal(pult.blatt,'b1');
  assert.equal(KOMBI[0].ergibt,'notenblatt');
});
