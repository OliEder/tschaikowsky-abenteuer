/* Tests für den Inhalt in raeume.js (Akt-1-Ausschnitt): Struktur, Lösbarkeit, Dateien, Karte, Katalog. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const PRUEFUNG=require('../pruefung.js');
const WELT=require('../welt.js');
const{RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,LEER,START,ZIEL}=require('../raeume.js');
const extra={karte:KARTE,katalog:KATALOG,leer:LEER};
/* Der Suchlauf ist die teuerste Stelle der Tests: gleiche Läufe werden einmal gerechnet und geteilt. */
const laeufe=new Map();
const lauf=(schluessel,R,K,ziel)=>{if(!laeufe.has(schluessel))laeufe.set(schluessel,PRUEFUNG.loesbar(R,K,START,ziel,{karte:KARTE,max:50000}));return laeufe.get(schluessel)};
const hauptlauf=()=>lauf('haupt',RAEUME,KOMBI,ZIEL);
const wurzel=path.join(__dirname,'..');
const da=f=>assert.ok(fs.existsSync(path.join(wurzel,f)),'Datei fehlt: '+f);
const alleOrte=()=>Object.entries(RAEUME).flatMap(([rid,r])=>r.orte.map(o=>[rid,o]));
const knoten=o=>Object.values(o.knoten||{});
const antworten=o=>knoten(o).flatMap(n=>n.optionen);

test('Struktur der Räume, der Karte und des Katalogs ist in Ordnung',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(RAEUME,KOMBI,START,extra),[]);
});

test('Der Ausschnitt ist lösbar, ohne Sackgasse, jeder Ort erreichbar, alle Räume besucht',()=>{
  const r=hauptlauf();
  assert.equal(r.loesbar,true);
  assert.deepEqual(r.sackgassen,[]);
  assert.deepEqual(r.nie,[]);
  assert.deepEqual(r.raeume.sort(),Object.keys(RAEUME).sort());
  /* Die Zahl wächst multiplikativ mit den gelernt:-Merkflaggen der Gespräche (jede Antwort mit nicht gelernt:<wissen> verdoppelt sie ungefähr);
     gemessen: ohne nicht gelernt:lebenslauf rund 9800, ohne alle rund 3100. 50000 ist die Grenze von loesbar.
     K16 (Start im Foyer mit Anfangsszene): 20010; mit zwei Antworten, die den Stadtplan geben, waren es 40019. */
  assert.ok(r.zustaende<50000,'Zustände: '+r.zustaende);
});

test('Die kennt:-Antworten sind im Suchlauf erreichbar, jede Melodie lässt sich benennen',()=>{
  const ids=Object.keys(KATALOG.melodien);
  const r=lauf('kennt',RAEUME,KOMBI,z=>ids.every(id=>z.flaggen['kennt:'+id]===true)); // ein Lauf: alle drei Namen lassen sich im selben Spiel nennen
  assert.equal(r.loesbar,true,'nicht alle kennt:-Flaggen erreichbar');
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
    ...knoten(o).map(n=>n.wissen),
    ...(o.art==='versteck'&&['wissen','tipp'].includes(o.lohn.art)?[o.lohn.id]:[])].filter(Boolean)));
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
  for(const[,o]of alleOrte())if(o.figur)da('img/fig/'+o.figur+'.webp');
  da('img/karte.jpg');
});

test('Die Räume zeigen die neuen Bilder unter img/szenen',()=>{
  const bild={markt:'markt',buero:'buero',arbeitszimmer:'arbeitszimmer',buchladen:'buchladen',theater_aussen:'aussen-theater',buchladen_aussen:'aussen-buchladen',foyer:'foyer'};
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
  assert.equal(KARTE.raumStation.foyer,'theater');
});

test('Kein Innenraum springt auf die Karte, nur Markt und die beiden Außenansichten',()=>{
  const aussen=['markt','theater_aussen','buchladen_aussen'];
  for(const[rid,o]of alleOrte())if(o.art==='ausgang'&&o.ziel==='karte')
    assert.ok(aussen.includes(rid),rid+'.'+o.id+' springt aus einem Innenraum auf die Karte');
  for(const rid of aussen)assert.ok(RAEUME[rid].orte.some(o=>o.art==='ausgang'&&o.ziel==='karte'),rid+' ohne Kartenausgang');
  assert.deepEqual(RAEUME.buero.orte.find(o=>o.id==='strasse').ziel,['foyer','buero']);
  assert.deepEqual(RAEUME.buchladen.orte.find(o=>o.id==='tuer_raus').ziel,['buchladen_aussen','tuer']);
  assert.deepEqual(RAEUME.theater_aussen.orte.find(o=>o.id==='tuer').ziel,['foyer','eingang']);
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
  for(const r of Object.values(RAEUME))for(const o of r.orte){if(o.gibt)ids.add(o.gibt);if(o.mit)ids.add(o.mit);for(const a of antworten(o))if(a.gibt)ids.add(a.gibt)}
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

test('Die Lösung des Zahlenschlosses steht im Kalender und im Wissen dazu',()=>{
  const ans=ort('buero','schublade').raetsel.ans;
  assert.ok(zeilen(ort('buero','kalender')).includes(ans),'Kalendertext ohne '+ans);
  assert.ok(KATALOG.wissen.jahr1892.text.includes(ans),'Wissen jahr1892 ohne '+ans);
});

test('Die Anfänge der drei Melodien (erste drei Töne) sind paarweise verschieden',()=>{
  const anfang=Object.values(KATALOG.melodien).map(m=>m.noten.slice(0,3).map(n=>n[0]).join(' '));
  assert.equal(new Set(anfang).size,anfang.length,'gleiche Anfänge: '+anfang.join(' | '));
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

test('Gespräche: eine Antwort, die Wissen bringt, verschwindet, sobald es gelernt ist (die Anfangsszene läuft nur einmal und ist ausgenommen)',()=>{
  for(const[rid,o]of alleOrte().filter(([,o])=>o.art==='gespraech'&&o.id!=='tsch_anfang'))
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

test('Tschaikowskis Lebenslauf stimmt für Dezember 1892 (Orchestrion, Nussknacker wird einstudiert)',()=>{
  const alles=zeilen(ort('arbeitszimmer','tsch'))+'\n'+Object.values(KATALOG.wissen).map(w=>w.text).join('\n');
  assert.ok(/Orchestrion/.test(alles));
  assert.ok(!/mechanisches Klavier|Ballette Nussknacker|Nussknacker und Schwanensee/.test(alles));
  assert.ok(/Dornröschen/.test(alles)&&/Jetzt wird der Nussknacker einstudiert/.test(alles));
  assert.ok(!/arbeite ich am Nussknacker/.test(alles),'die Musik ist im Dezember 1892 fertig');
  assert.ok(!/Fassung/.test(alles+'\n'+zeilen(ort('buchladen','buchhaendler'))),'„Fassung“ ist für Klasse 4 zu schwer');
});

test('Der Auftrag ist ein Gesprächsknoten mit Wissen im Katalog; belegt ist nur, dass die Musik 1891 begann',()=>{
  const knoten=Object.values(ort('arbeitszimmer','tsch').knoten).find(n=>n.wissen==='auftrag');
  assert.ok(knoten);
  assert.ok(/1891 begann ich mit der Musik/.test(knoten.lines.join(' ')));
  assert.ok(/1891 begann Tschaikowski mit der Musik/.test(KATALOG.wissen.auftrag.text));
  assert.ok(!/1891 bat/.test(knoten.lines.join(' ')+KATALOG.wissen.auftrag.text),'1891 ist nicht das Jahr des Auftrags');
  assert.ok(!/wurde im Mariinski|\bsoll\b/.test(knoten.lines.join(' ')+KATALOG.wissen.auftrag.text),'Zeitform: die Uraufführung steht noch aus');
});

test('Pip hilft auf dem Markt nach dem Fund des Blatts mit dem Wegweiser, ohne gleich das Theater zu nennen',()=>{
  const z=WELT.neu(RAEUME,{raum:'markt',eingang:'start'});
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
  assert.equal(ort('buero','strasse').cap,'Ins Foyer');
});

/* Die Hauptsperren sind echte Sperren: fällt eine Quelle weg, ist das Ziel unerreichbar.
   (Fiele stattdessen die Bedingung an der Sperre weg, bliebe die Welt lösbar, und dieser Test schlüge an.) */
/* Die Gespräche gehören nicht zum Hauptweg (das Klavier verlangt nur gehoert:-Flaggen) und blähen den Suchlauf auf; die Läufe hier lassen sie weg. */
/* Die Anfangsszene (foyer.tsch_anfang) bleibt: ohne sie kommt man nicht aus dem Foyer (K16). */
const ohneGespraeche=R=>{for(const r of Object.values(R))r.orte=r.orte.filter(o=>o.art!=='gespraech'||o.id==='tsch_anfang');return R};
const loesbarOhne=(f,n)=>{const R=ohneGespraeche(kopie(RAEUME)),K=kopie(KOMBI);f(R,K);return lauf('ohne:'+n,R,K,ZIEL).loesbar};
test('Ohne eine der Quellen ist das Ziel nicht erreichbar',()=>{
  assert.equal(loesbarOhne(()=>{},'nichts'),true);
  assert.equal(loesbarOhne(R=>{delete R.buero.orte.find(o=>o.id==='schublade').gibt},'schluessel'),false,'ohne Schlüssel');
  assert.equal(loesbarOhne(R=>{delete R.markt.orte.find(o=>o.id==='stand').gibt},'blatt_a'),false,'ohne oberes Blatt');
  assert.equal(loesbarOhne(R=>{delete R.buero.orte.find(o=>o.id==='papierkorb').gibt},'blatt_b'),false,'ohne unteres Blatt');
  assert.equal(loesbarOhne((R,K)=>{K.length=0},'kombi'),false,'ohne Kombination');
  assert.equal(loesbarOhne(R=>{delete R.arbeitszimmer.orte.find(o=>o.id==='klavier').flagge},'klavier'),false,'ohne gespieltes Klavier');
  assert.equal(loesbarOhne(R=>{R.buero.orte.find(o=>o.id==='tuer').ziel=['buero','tuer']},'tuer'),false,'Tür führt nicht ins Arbeitszimmer');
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

/* ---- K14 Teil 1: das Foyer als Verteiler ---- */
test('Das Foyer verteilt: Eingangstür nach draußen, Tür ins Büro, Türen zu noch fehlenden Räumen sind verschlossene Platzhalter',()=>{
  const f=RAEUME.foyer;
  assert.equal(f.titel,'Foyer des Theaters');
  assert.equal(f.fertig,false);
  assert.deepEqual(ort('foyer','eingangstuer').ziel,['theater_aussen','tuer']);
  assert.equal(ort('foyer','eingangstuer').darstellung,'tuer');
  assert.deepEqual(ort('foyer','buerotuer').ziel,['buero','strasse']);
  assert.deepEqual(Object.keys(f.eingaenge).sort(),['buero','eingang']);
  for(const id of['probensaal','buehne','zuschauerraum']){
    const o=ort('foyer',id);
    assert.equal(o.art,'ansehen',id+' ist noch kein Ausgang');
    assert.ok(o.reaktionen.some(r=>r.wissen),id+' ohne Wissensstück');
    assert.ok(o.sonst.length>=2,id+' ohne allgemeine Antworten');
  }
  for(const id of['garderobe','hausplan'])assert.equal(ort('foyer',id).art,'ansehen');
  assert.ok(ort('foyer','garderobe').reaktionen.some(r=>r.wissen),'Garderobe mit Zusatzwissen');
});

test('Von draußen führt die Tür ins Foyer, vom Foyer geht es zurück, und die Tür von draußen springt nicht mehr ins Büro',()=>{
  const z=WELT.neu(RAEUME,START);z.flaggen.pip_da=true;
  z.raum='theater_aussen';
  let r=WELT.ausloesen(z,RAEUME,'tuer');
  assert.equal(r.raum,'foyer');assert.equal(z.raum,'foyer');
  r=WELT.ausloesen(z,RAEUME,'eingangstuer');
  assert.equal(r.raum,'theater_aussen');
  z.raum='foyer';
  r=WELT.ausloesen(z,RAEUME,'buerotuer');assert.equal(z.raum,'buero');
  r=WELT.ausloesen(z,RAEUME,'strasse');assert.equal(z.raum,'foyer');
});

/* ---- K14 Teil 3: je Raum ein versteckter Nussknacker ---- */
const verstecke=()=>Object.entries(RAEUME).map(([rid,r])=>[rid,r.orte.filter(o=>o.art==='versteck')]);

test('Jeder Raum hat genau einen versteckten Nussknacker, die Belohnungen sind gemischt',()=>{
  for(const[rid,v]of verstecke()){
    assert.equal(v.length,1,rid+' braucht genau ein Versteck');
    assert.equal(v[0].cap,'Versteckter Nussknacker');
    assert.equal(v[0].id,'nuss');
  }
  const soll={foyer:['instrument','triangel'],markt:['wissen'],theater_aussen:['tipp'],buero:['wissen'],arbeitszimmer:['tipp'],buchladen_aussen:['instrument','tamburin'],buchladen:['wissen']};
  assert.deepEqual(Object.keys(soll).sort(),Object.keys(RAEUME).sort());
  for(const[rid,[art,id]]of Object.entries(soll)){
    const l=ort(rid,'nuss').lohn;
    assert.equal(l.art,art,rid);
    if(id)assert.equal(l.id,id,rid);
  }
});

test('Die Zahl der Nussknacker ist 7, alle lassen sich in einem Spiel finden, und der Zähler stimmt',()=>{
  const z=WELT.neu(RAEUME,START);z.flaggen.pip_da=true; // im Foyer ist der Nussknacker erst nach der Anfangsszene sichtbar
  assert.deepEqual(WELT.nussknacker(z,RAEUME),{gefunden:0,gesamt:7});
  let n=0;
  for(const rid of Object.keys(RAEUME)){
    z.raum=rid;
    const r=WELT.ausloesen(z,RAEUME,'nuss');
    assert.equal(r.art,'versteck');assert.equal(r.wiederholt,false);
    if(r.wissen)WELT.gelesen(z,r.wissen);
    assert.equal(WELT.nussknacker(z,RAEUME).gefunden,++n);
    assert.equal(WELT.ausloesen(z,RAEUME,'nuss').wiederholt,true,rid+': zweites Antippen');
  }
  assert.deepEqual(WELT.nussknacker(z,RAEUME),{gefunden:7,gesamt:7});
  const nb=WELT.notizbuch(z,KATALOG,RAEUME);
  assert.deepEqual(nb.instrumente.map(i=>i.id),['triangel','tamburin']);
  assert.deepEqual(nb.nussknacker,{gefunden:7,gesamt:7});
  assert.equal(nb.gelernt.filter(w=>w.tipp).length,2);
});

test('Jeder Nussknacker ist im Suchlauf erreichbar und nichts hängt von ihm ab',()=>{
  assert.deepEqual(hauptlauf().nie,[]);
  for(const rid of Object.keys(RAEUME)){
    const R=ohneGespraeche(kopie(RAEUME));for(const r of Object.values(R))r.orte=r.orte.filter(o=>!(o.art==='versteck'&&r!==R[rid]));
    const l=lauf('nuss:'+rid,R,KOMBI,z=>z.flaggen['nuss:'+rid]===true);
    assert.equal(l.loesbar,true,'nuss:'+rid+' nicht erreichbar');
  }
});

test('Katalog: Instrumente mit Bild, die Tipps verraten keine Lösung, das Wissen der Verstecke ist belegt (Zusatz oder Tipp)',()=>{
  assert.deepEqual(Object.keys(KATALOG.instrumente),['triangel','tamburin']);
  for(const i of Object.values(KATALOG.instrumente))da(i.bild);
  for(const[,o]of alleOrte().filter(([,o])=>o.art==='versteck')){
    const l=o.lohn;
    if(l.art==='tipp'){
      assert.equal(KATALOG.wissen[l.id].tipp,true);
      assert.ok(!/\d|Schlüssel|Lösung|Zahl/.test(KATALOG.wissen[l.id].text),'Tipp verrät zu viel: '+KATALOG.wissen[l.id].text);
    }
    if(l.art==='wissen')assert.equal(KATALOG.wissen[l.id].zusatz,true);
  }
});

test('Die Zeilen der Verstecke sind für alle Räume gleich freundlich: mindestens drei Antworten für das zweite Antippen',()=>{
  for(const[rid,[o]]of verstecke())assert.ok(o.sonst.length>=3,rid);
});

test('Versteckte Nussknacker liegen im Bild und nicht auf dem Rand',()=>{
  for(const[rid,[o]]of verstecke())assert.ok(o.x>=5&&o.x<=155&&o.y>=5&&o.y<=95,rid+': '+o.x+','+o.y);
});

/* ---- K14b: Nachbesserung nach der Prüfung ---- */
test('Hauptlauf ohne alle Versteck-Orte ist lösbar: der Hauptweg hängt von keinem Nussknacker ab',()=>{
  assert.equal(loesbarOhne(R=>{for(const r of Object.values(R))r.orte=r.orte.filter(o=>o.art!=='versteck')},'ohneVerstecke'),true);
});

test('Die Texte der Verstecke passen zu den Bildern und sind für Klasse 4 verständlich',()=>{
  const alles=alleOrte().map(([,o])=>zeilen(o)).join('\n')+'\n'+Object.values(KATALOG.wissen).map(w=>w.text).join('\n');
  for(const w of['Gesims','Jurist','Zungen','Urkunden','Bücherstapel','Rahmen eines Plakats','Lebkuchen'])assert.ok(!alles.includes(w),'Wort im Text: '+w);
  assert.ok(zeilen(ort('buchladen','nuss')).includes('Tintenfass'));
  assert.ok(zeilen(ort('buero','nuss')).includes('oberen Rand eines Plakats'));
  assert.ok(zeilen(ort('foyer','nuss')).includes('über der Rundbogentür'));
  assert.ok(/Richter/.test(KATALOG.wissen.hoffmann_vielseitig.text));
  assert.ok(/1434 wird er in alten Schriften erwähnt/.test(KATALOG.wissen.striezelmarkt.text));
  assert.ok(/dünnen Metallzinken/.test(KATALOG.wissen.spieluhr.text));
});

test('Der Tipp im Arbeitszimmer stupst zu den gehörten Melodien, ohne die Bedingungen des Klaviers aufzuzählen',()=>{
  const id=ort('arbeitszimmer','nuss').lohn.id,t=KATALOG.wissen[id].text;
  assert.ok(/Musik/.test(t)&&/gehört/.test(t));
  assert.ok(!/Notenblatt|Hälfte|Marsch|Walzer|Zuckerfee|drei/.test(t),t);
});

test('Büro: der Ausgang liegt auf der Innentür links, die Eingänge auf dem Boden',()=>{
  const s=ort('buero','strasse');
  assert.ok(s.x>=8&&s.x<=22&&s.y>=35&&s.y<=65,'Ausgang nicht auf der linken Tür: '+s.x+','+s.y);
  assert.ok(RAEUME.buero.eingaenge.strasse[0]>=24,'Eingang strasse steht noch vor der Tür');
  assert.ok(RAEUME.buero.weg[0][0]>=24);
});

/* ---- K16 Teil 1: Start im Foyer, Anfangsszene beim Betreten, Figuren im Raum, Leerklicks, Stadtplan ---- */
const SZENE=['kennt_tsch','hat_karte','pip_da','nb_da','blatt_geklaut','kennt_ballett'];
/* Alle Stände eines Gesprächs: [Knoten, Zustand] für jede Stelle, die man erreichen kann, und die Zustände nach jedem Ende */
const gespraech=(z0,rid,id)=>{
  const o=ort(rid,id),start=WELT.ausloesen(WELT.klon(z0),RAEUME,id).knoten,stellen=[],enden=[],gesehen=new Set(),warte=[[start,WELT.klon(z0)]];
  while(warte.length){const[kid,z]=warte.pop(),s=kid+JSON.stringify(z.flaggen)+z.tasche;if(gesehen.has(s))continue;gesehen.add(s);
    const n=WELT.knoten(z,RAEUME,id,kid);if(n.wissen)WELT.gelesen(z,n.wissen);stellen.push([kid,z]);
    for(const{i}of n.optionen){const c=WELT.klon(z),a=WELT.waehle(c,RAEUME,id,kid,i);if(a.ende)enden.push(c);else warte.push([a.weiter,c])}}
  return{o,stellen,enden}};

test('Das Spiel beginnt im Foyer; beim Betreten löst die Ansicht die Anfangsszene aus, bis Pip dabei ist',()=>{
  assert.deepEqual(START,{raum:'foyer',eingang:'eingang'});
  assert.deepEqual(RAEUME.foyer.eintritt,[{nicht:['pip_da'],ort:'tsch_anfang'}]);
  const z=WELT.neu(RAEUME,START);
  assert.equal(WELT.eintritt(z,RAEUME),'tsch_anfang');
  const a=ort('foyer','tsch_anfang');
  assert.equal(a.art,'gespraech');assert.equal(a.figur,'tsch');assert.deepEqual(a.zeige,{nicht:['pip_da']});
  z.flaggen.pip_da=true;
  assert.equal(WELT.eintritt(z,RAEUME),null,'die Szene läuft nur einmal');
  assert.equal(WELT.sichtbar(z,a),false,'Tschaikowski ist danach fort');
  assert.equal(WELT.ausloesen(z,RAEUME,'tsch_anfang').art,'unsichtbar');
  for(const rid of Object.keys(RAEUME))if(rid!=='foyer'){const y=WELT.neu(RAEUME,START);y.raum=rid;assert.equal(WELT.eintritt(y,RAEUME),null,rid)}
});

test('Die Anfangsszene ist in einem Durchlauf beendbar und setzt alle Flaggen samt Stadtplan; Pip ist erst dabei, wenn alles andere gesetzt ist',()=>{
  const{stellen,enden}=gespraech(WELT.neu(RAEUME,START),'foyer','tsch_anfang');
  const fertig=enden.filter(z=>SZENE.every(f=>z.flaggen[f]));
  assert.ok(fertig.length>0,'kein Ende mit allen Flaggen');
  for(const z of fertig)assert.deepEqual(z.tasche,['karte']);
  for(const[kid,z]of[...stellen,...enden.map(z=>['ende',z])])
    if(z.flaggen.pip_da)assert.deepEqual(SZENE.filter(f=>!z.flaggen[f]),[],kid+': pip_da vor den anderen Flaggen');
  for(const z of enden)if(!z.flaggen.pip_da)assert.ok(!z.flaggen.nb_da,'Notizbuch ohne Pip');
});

test('Wer die Szene abbricht, beginnt beim nächsten Betreten neu, nach der Gabe des Stadtplans bei Pip; der Stadtplan kommt nur einmal',()=>{
  const z=WELT.neu(RAEUME,START),erst=WELT.ausloesen(z,RAEUME,'tsch_anfang').knoten;
  const{stellen}=gespraech(z,'foyer','tsch_anfang'); // abbrechen kann man an jeder Stelle
  const halb=(stellen.find(([,c])=>c.flaggen.hat_karte&&!c.flaggen.pip_da)||[])[1];
  assert.ok(halb,'keine Stelle nach der Gabe und vor Pip');
  {
    assert.equal(WELT.eintritt(halb,RAEUME),'tsch_anfang');
    const k=WELT.ausloesen(halb,RAEUME,'tsch_anfang').knoten;
    assert.notEqual(k,erst,'nach der Gabe beginnt die Szene nicht von vorn');
    const{enden:e2}=gespraech(halb,'foyer','tsch_anfang');
    for(const c of e2)assert.deepEqual(c.tasche,['karte']);
  }
  const vorher=WELT.neu(RAEUME,START);WELT.ausloesen(vorher,RAEUME,'tsch_anfang');
  assert.equal(WELT.eintritt(vorher,RAEUME),'tsch_anfang','Abbruch am Anfang: die Szene kommt wieder');
});

test('Aus dem Foyer kommt man erst nach der Anfangsszene; vorher sind die übrigen Orte des Foyers verborgen',()=>{
  for(const id of['eingangstuer','buerotuer']){
    const o=ort('foyer',id);assert.deepEqual(o.braucht,['pip_da'],id);
    assert.ok(/^E\|/.test(o.sperrgrund),id+': vor der Szene spricht die Erzählerin, nicht Pip');
  }
  for(const o of RAEUME.foyer.orte)if(!['tsch_anfang','eingangstuer','buerotuer'].includes(o.id))assert.deepEqual(o.zeige,{wenn:['pip_da']},o.id);
  const r=lauf('foyer',RAEUME,KOMBI,z=>z.raum!=='foyer'&&!z.flaggen.pip_da);
  assert.equal(r.loesbar,false,'ein Raum außer dem Foyer ist ohne pip_da erreichbar');
});

test('Figuren im Raum: Tschaikowski im Foyer und im Arbeitszimmer, Buchhändler, Drehorgelspieler; die Drehorgel bleibt der Hören-Ort',()=>{
  const soll={'foyer.tsch_anfang':'tsch','arbeitszimmer.tsch':'tsch','buchladen.buchhaendler':'buch','markt.spieler':'drehorgel'};
  const ist=Object.fromEntries(alleOrte().filter(([,o])=>o.figur).map(([rid,o])=>[rid+'.'+o.id,o.figur]));
  assert.deepEqual(ist,soll);
  for(const k of Object.keys(soll)){const[rid,id]=k.split('.');assert.equal(ort(rid,id).art,'gespraech',k)}
  assert.equal(ort('markt','drehorgel').art,'hoeren');assert.equal(ort('markt','drehorgel').figur,undefined);
  assert.equal(ort('arbeitszimmer','tsch').zeige,undefined,'im Arbeitszimmer ist Tschaikowski immer da');
  for(const k of Object.keys(soll)){const[rid,id]=k.split('.'),o=ort(rid,id);assert.ok(o.y>=75&&o.y<=95,k+': Fußpunkt auf dem Boden ('+o.y+')')}
});

test('Leerklicks: mindestens sechs allgemeine Antworten, je Raum zwei bis drei, nur Erzählerin und Pip, ohne Schimpfen',()=>{
  assert.ok(LEER.allgemein.length>=6);
  for(const rid of Object.keys(RAEUME))assert.ok(LEER[rid]&&LEER[rid].length>=2&&LEER[rid].length<=3,rid);
  assert.deepEqual(Object.keys(LEER).sort(),['allgemein',...Object.keys(RAEUME)].sort());
  for(const z of WELT.zeilenLeer(LEER)){
    assert.ok(/^[EP]\|/.test(z),z);
    assert.ok(!/dumm|falsch|Quatsch|nochmal|aufpassen/i.test(z),'schimpft: '+z);
    assert.ok(!/Notenblatt|Schlüssel|Kalender|Papierkorb|Zahl|\d/.test(z),'verrät: '+z);
  }
  const z=WELT.neu(RAEUME,START);z.flaggen.pip_da=true;
  const l=Array.from({length:40},()=>WELT.leer(z,LEER,'markt').lines.join());
  l.forEach((x,i)=>{if(i)assert.notEqual(x,l[i-1])});
});

test('Der Stadtplan ist eine Gabe der Anfangsszene: ohne hat_karte öffnet kein Ausgang die Karte',()=>{
  assert.deepEqual(GEGENSTAENDE.karte,{name:'Stadtplan',e:'🗺️'});
  const k=alleOrte().filter(([,o])=>o.ziel==='karte');
  assert.deepEqual(k.map(([rid,o])=>rid+'.'+o.id).sort(),['buchladen_aussen.strasse','markt.wegweiser','theater_aussen.strasse']);
  for(const[rid,o]of k){
    assert.deepEqual(o.braucht,['hat_karte'],rid);
    const z=WELT.neu(RAEUME,START);z.raum=rid;z.flaggen.pip_da=true;
    const r=WELT.ausloesen(z,RAEUME,o.id);
    assert.equal(r.art,'gesperrt',rid);assert.equal(r.sperrgrund,o.sperrgrund);assert.ok(/Stadtplan/.test(o.sperrgrund),rid);
    z.flaggen.hat_karte=true;
    assert.equal(WELT.ausloesen(z,RAEUME,o.id).art,'karte',rid);
  }
  const gibt=alleOrte().flatMap(([rid,o])=>antworten(o).filter(a=>a.gibt==='karte').map(a=>[rid+'.'+o.id,a]));
  assert.deepEqual(gibt.map(([k])=>k),['foyer.tsch_anfang'],'genau eine Antwort gibt den Stadtplan (jede gebende Antwort zählt im Suchlauf eigens und verdoppelt die Zustände)');
  for(const[,a]of gibt)assert.ok(a.setzt.includes('hat_karte'));
});

