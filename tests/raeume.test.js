/* Tests für den Inhalt in raeume.js (Akt-1-Ausschnitt): Struktur, Lösbarkeit, Dateien, Karte, Katalog. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const PRUEFUNG=require('../pruefung.js');
const WELT=require('../welt.js');
const{RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,LEER,PIP_WARTE,KARTE_DRINNEN,HAND_SAETZE,START,ZIEL,ZIEL_AKT1,AKTE}=require('../raeume.js');
const extra={karte:KARTE,katalog:KATALOG,leer:LEER,warte:PIP_WARTE,drinnen:KARTE_DRINNEN,gegenstaende:GEGENSTAENDE,hand:HAND_SAETZE};
/* Der Suchlauf ist die teuerste Stelle der Tests: gleiche Läufe werden einmal gerechnet und geteilt. */
const laeufe=new Map();
const lauf=(schluessel,R,K,ziel)=>{if(!laeufe.has(schluessel))laeufe.set(schluessel,PRUEFUNG.loesbar(R,K,START,ziel,{karte:KARTE,max:50000}));return laeufe.get(schluessel)};
const hauptlauf=()=>{if(!laeufe.has('haupt'))laeufe.set('haupt',PRUEFUNG.loesbar(RAEUME,KOMBI,START,ZIEL,{karte:KARTE,max:50000,alle:true}));return laeufe.get('haupt')};
const hauptAlle=()=>hauptlauf().alle; // alle Zustände des Hauptlaufs: Fragen „gibt es einen Zustand, in dem …“ ohne eigenen Lauf
const wurzel=path.join(__dirname,'..');
const da=f=>assert.ok(fs.existsSync(path.join(wurzel,f)),'Datei fehlt: '+f);
const alleOrte=()=>Object.entries(RAEUME).flatMap(([rid,r])=>r.orte.map(o=>[rid,o]));
const AKT1=['markt','buero','arbeitszimmer','buchladen','foyer','theater_aussen','buchladen_aussen'],AKT2=['probensaal','suesswaren_aussen','suesswaren','buehnenbau_aussen','buehnenbau'];
const akt1Orte=()=>alleOrte().filter(([rid])=>AKT1.includes(rid)),AKT1_MELODIEN=['marsch','walzer','zuckerfee'];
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
  assert.ok(r.zustaende<50000,'Zustände: '+r.zustaende); // 50000 ist die Grenze von loesbar; die engere Grenze steht weiter unten
});

test('Die kennt:-Antworten sind im Suchlauf erreichbar, jede Melodie lässt sich benennen',()=>{
  const ids=Object.keys(KATALOG.melodien);
  const r=lauf('kennt',RAEUME,KOMBI,z=>ids.every(id=>z.flaggen['kennt:'+id]===true)); // ein Lauf: alle drei Namen lassen sich im selben Spiel nennen
  assert.equal(r.loesbar,true,'nicht alle kennt:-Flaggen erreichbar');
});

test('Zu jeder Melodie gibt es genau einen Hören-Ort, der sie spielt und ihren Namen nennt (gehoert und kennt)',()=>{
  const hoeren=alleOrte().filter(([,o])=>o.art==='hoeren');
  for(const id of Object.keys(KATALOG.melodien)){
    const h=hoeren.filter(([,o])=>o.melodie===id);
    assert.equal(h.length,1,'Hören-Orte für '+id);assert.equal(h[0][1].nennt,true,id);
  }
});

test('Jedes Wissen des Katalogs kommt vor, und jedes vorkommende Wissen steht im Katalog',()=>{
  const benutzt=new Set(alleOrte().flatMap(([,o])=>[
    ...(o.reaktionen||[]).filter(r=>!Array.isArray(r)).map(r=>r.wissen),
    ...knoten(o).map(n=>n.wissen),
    ...(o.art==='versteck'&&['wissen','tipp'].includes(o.lohn.art)?[o.lohn.id]:[]),(o.raetsel||{}).wissen].filter(Boolean)));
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
  const bild={markt:'markt',buero:'buero',arbeitszimmer:'arbeitszimmer',buchladen:'buchladen',theater_aussen:'aussen-theater',buchladen_aussen:'aussen-buchladen',foyer:'foyer',
    probensaal:'probensaal',suesswaren_aussen:'aussen-suesswaren',suesswaren:'suesswaren',buehnenbau_aussen:'aussen-buehnenbau',buehnenbau:'buehnenbau'};
  assert.deepEqual(Object.keys(RAEUME).sort(),Object.keys(bild).sort());
  for(const[rid,n]of Object.entries(bild))assert.equal(RAEUME[rid].bild,'img/szenen/'+n+'.jpg');
});

test('Summen- und Ausschnitt-Dateien existieren und kommen aus der Klangwerkstatt (audio/stuecke)',()=>{
  for(const[id,m]of Object.entries(KATALOG.melodien)){
    da('audio/'+m.summen+'.mp3');da('audio/'+m.ausschnitt+'.mp3');
    if(m.gehoertAls)assert.equal('audio/'+m.ausschnitt+'.mp3',m.klang[m.gehoertAls],id+': der Ausschnitt ist die gehörte Fassung (K26)');
    else assert.ok(Object.values(m.klang).includes('audio/'+m.ausschnitt+'.mp3'),id+': der Ausschnitt ist eine Fassung aus klang (nur bei Proben gehört)');
    assert.equal('audio/'+m.summen+'.mp3',m.klang.summen,id+': summen ist die Summen-Fassung');
    assert.ok(!/^nk\/|^mel\//.test(m.ausschnitt+' '+m.summen),id+': kein Verweis mehr auf die Schellack-Ausschnitte');
  }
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

test('Kein Innenraum springt auf die Karte, nur Markt und die Außenansichten',()=>{
  const aussen=['markt','theater_aussen','buchladen_aussen','suesswaren_aussen','buehnenbau_aussen'];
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
  for(const k of KOMBI){for(const t of WELT.teile(k))ids.add(t);ids.add(k.ergibt)}
  for(const i of ids)assert.ok(GEGENSTAENDE[i]&&GEGENSTAENDE[i].name&&GEGENSTAENDE[i].e,'Gegenstand ohne Eintrag: '+i);
});

test('Das Notenpult verlangt nur den Besuch bei Tschaikowski (kein gehörtes Stück), jedes Stück hat einen Hören-Ort',()=>{
  assert.deepEqual(ort('arbeitszimmer','notenpult').braucht,['tsch_blatt1']);
  const hoeren=Object.values(RAEUME).flatMap(x=>x.orte.filter(o=>o.art==='hoeren').map(o=>o.melodie));
  assert.deepEqual(hoeren.sort(),['marsch','ouverture','rohrfloeten','walzer','zuckerfee']);
});

/* Zwei Orte, die nie zugleich sichtbar sind (zeige: der eine nicht, der andere wenn dieselbe Flagge), dürfen an derselben Stelle liegen (Notenpult je Blatt, K24) */
const nieZugleich=(a,b)=>[[a,b],[b,a]].some(([x,y])=>((x.zeige||{}).nicht||[]).some(f=>((y.zeige||{}).wenn||[]).includes(f)));
test('Tippstellen liegen mindestens 20 Einheiten auseinander',()=>{
  for(const[id,r]of Object.entries(RAEUME))r.orte.forEach((a,i)=>r.orte.slice(i+1).filter(b=>!nieZugleich(a,b)).forEach(b=>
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

test('Der Sperrgrund am Notenpult sagt, was fehlt (K20); der Hinweis Stufe 1 der Kombination ist nur ein Anstoß',()=>{
  const g=ort('arbeitszimmer','notenpult').sperrgrund;
  assert.ok(/ganzes Notenblatt/.test(g)&&!/Zeit|reif/.test(g),'sperrgrund: '+g);
  assert.ok(!/Hälfte|passen|zusammen/.test(KOMBI[0].hinweise[0]),'Stufe 1 ist zu deutlich: '+KOMBI[0].hinweise[0]);
});

test('Gemälde und Plakat nennen nur, was im Bild zu sehen ist, und verraten das Schloss nicht',()=>{
  const bild=zeilen(ort('buero','bild'));
  assert.ok(!/Schloss|Zahl|steht/.test(bild),'Gemälde: '+bild);
  const plakat=zeilen(ort('theater_aussen','plakat'));
  assert.ok(!/Darunter|\d{4}.*Schloss|1892/.test(plakat),'Plakat: '+plakat); // seit K24 nennt das Plakat Titel, zwei Akte und Komponisten (steht darauf)
});

test('Gespräche: Wissen kommt einmal ganz, danach ein kurzer Verweis aufs Notizbuch; keine Antwort trägt eine Merkflagge nicht gelernt (die Anfangsszene läuft nur einmal)',()=>{
  for(const[rid,o]of alleOrte().filter(([,o])=>o.art==='gespraech')){
    for(const a of antworten(o))assert.ok(!(a.nicht||[]).some(f=>f.startsWith('gelernt:')),rid+'.'+o.id+': '+a.text+' trägt nicht '+a.nicht);
    if(o.id==='tsch_anfang')continue;
    for(const[kid,n]of Object.entries(o.knoten))if(n.wissen){
      const w=rid+'.'+o.id+':'+kid;
      assert.ok(Array.isArray(n.verweis)&&n.verweis.length===1,w+' ohne verweis');
      assert.ok(/Notizbuch/.test(n.verweis[0]),w+': der Verweis nennt das Notizbuch nicht');
      assert.ok(n.verweis[0].length<n.lines.join(' ').length,w+': der Verweis ist nicht kürzer als das Wissen');
      const z=WELT.neu(RAEUME,START);z.raum=rid;
      assert.deepEqual(WELT.knoten(z,RAEUME,o.id,kid).lines,n.lines,w);
      WELT.gelesen(z,n.wissen);
      const k=WELT.knoten(z,RAEUME,o.id,kid);
      assert.deepEqual(k.lines,n.verweis,w+': beim zweiten Mal der Verweis');assert.equal(k.wiederholt,true);
      assert.ok(k.optionen.length>=1,w+': nach dem Verweis geht es weiter');
    }
  }
  const verweise=alleOrte().flatMap(([,o])=>Object.values(o.knoten||{}).flatMap(n=>n.verweis||[]));
  assert.equal(new Set(verweise).size,verweise.length,'zwei Knoten verweisen mit demselben Satz');
});

test('Die Antwort „Ich habe Melodien gehört“ gibt es erst nach dem ersten Hören; jede Antwort, die eine Melodie benennt, braucht gehoert:<id>',()=>{
  const hoeren=alleOrte().filter(([,o])=>o.art==='hoeren');
  assert.equal(hoeren.length,5);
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
  WELT.ausloesen(z,RAEUME,'hebel'); // eine neue Handlung, sonst steigert Pip nicht (K16c)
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
/* Die übrigen Gespräche gehören nicht zum Hauptweg und blähen den Suchlauf auf; die Läufe hier lassen sie weg. Es bleiben die Anfangsszene (foyer.tsch_anfang,
   ohne sie kommt man nicht aus dem Foyer) und von Tschaikowski im Arbeitszimmer nur die Anlaufstelle (Antworten zum Knoten gefunden und die Ausstiege):
   erst nach ihr öffnet sich das Klavier (tsch_blatt1). Mit anlauf:false fällt auch sie weg (für Ziele, die das Klavier nicht brauchen). */
/* K24: Für Blatt 2 bleiben dazu der Weg zur Geschichte beim Buchhändler (Stück A) und Tschaikowskis Lebenslauf (Stück B). */
const HAUPTWEG_KNOTEN=['fund','gefunden','gefunden2','stueck','leben','hoffmann','geschichte1','geschichte2'];
const ohneGespraeche=(R,anlauf=true)=>{
  for(const[rid,r]of Object.entries(R))r.orte=r.orte.filter(o=>o.art!=='gespraech'||['tsch_anfang','dirigent_auftakt'].includes(o.id)||(anlauf&&['arbeitszimmer.tsch','buchladen.buchhaendler','suesswaren.haendlerin','buehnenbau.buehnenbauer'].includes(rid+'.'+o.id)));
  for(const t of[R.arbeitszimmer.orte.find(o=>o.id==='tsch'),R.buchladen.orte.find(o=>o.id==='buchhaendler')])
    if(t)for(const n of Object.values(t.knoten))n.optionen=n.optionen.filter(a=>a.ende||HAUPTWEG_KNOTEN.includes(a.weiter));
  for(const[,r]of Object.entries(R))for(const o of r.orte)if(o.leitet&&!r.orte.some(x=>x.id===o.leitet.ort))delete o.leitet; // ohne das Gespräch keine Umleitung dorthin
  return R};
const loesbarOhne=(f,n)=>{const R=ohneGespraeche(kopie(RAEUME)),K=kopie(KOMBI);f(R,K);return lauf('ohne:'+n,R,K,ZIEL).loesbar};
test('Ohne eine der Quellen ist das Ziel nicht erreichbar',()=>{
  assert.equal(loesbarOhne(()=>{},'nichts'),true);
  assert.equal(loesbarOhne(R=>{delete R.buero.orte.find(o=>o.id==='schublade').gibt},'schluessel'),false,'ohne Schlüssel');
  assert.equal(loesbarOhne(R=>{delete R.markt.orte.find(o=>o.id==='stand').gibt},'blatt_a'),false,'ohne oberes Blatt');
  assert.equal(loesbarOhne(R=>{delete R.buero.orte.find(o=>o.id==='papierkorb').gibt},'blatt_b'),false,'ohne unteres Blatt');
  assert.equal(loesbarOhne((R,K)=>{K.length=0},'kombi'),false,'ohne Kombination');
  assert.equal(loesbarOhne(R=>{delete R.arbeitszimmer.orte.find(o=>o.id==='notenpult').blatt},'pultblatt'),false,'ohne Blatt auf dem Pult');
  assert.equal(loesbarOhne(R=>{R.buero.orte.find(o=>o.id==='spieluhr').nennt=false},'spieluhrname'),false,'ohne den Namen an der Spieluhr');
  assert.equal(loesbarOhne(R=>{R.buero.orte.find(o=>o.id==='tuer').ziel=['buero','tuer']},'tuer'),false,'Tür führt nicht ins Arbeitszimmer');
  assert.equal(loesbarOhne(R=>{delete R.markt.orte.find(o=>o.id==='stand').flagge},'zehn_uhr'),false,'ohne die Turmuhr bleibt das Büro zu');
  assert.equal(loesbarOhne((R,K)=>{delete K[0].flagge},'blatt_ganz'),false,'ohne das ganze Blatt gibt es nichts zu zeigen');
  assert.equal(loesbarOhne(R=>{R.arbeitszimmer.orte=R.arbeitszimmer.orte.filter(o=>o.id!=='tsch');delete R.arbeitszimmer.orte.find(o=>o.id==='notenpult').leitet},'tsch'),false,'ohne Tschaikowski öffnet sich das Pult nicht');
});

test('Die Bedingungen der Hauptsperren stehen fest',()=>{
  const tuer=ort('buero','tuer'),pult=ort('arbeitszimmer','notenpult'),schublade=ort('buero','schublade');
  assert.equal(tuer.mit,'schluessel');
  assert.deepEqual(tuer.ziel,['arbeitszimmer','tuer']);
  assert.equal(schublade.raetsel.code!==undefined,true);
  assert.equal(schublade.gibt,'schluessel');
  assert.equal(pult.raetsel.benennen,'walzer');
  assert.equal(pult.flagge,'blatt1_benannt');
  assert.deepEqual(pult.braucht,['tsch_blatt1']);
  assert.equal(pult.blatt,'b1');
  assert.equal(KOMBI[0].ergibt,'notenblatt');
  assert.equal(KOMBI[0].flagge,'blatt_ganz');
  assert.equal(ort('arbeitszimmer','klavier').art,'ansehen','das Klavier sperrt nichts mehr');
  assert.deepEqual(ort('foyer','buerotuer').braucht,['pip_da','zehn_uhr']);
  assert.equal(ort('markt','stand').flagge,'zehn_uhr');
});

/* ---- K14 Teil 1: das Foyer als Verteiler ---- */
test('Das Foyer verteilt: Eingangstür nach draußen, Tür ins Büro, Türen zu noch fehlenden Räumen sind verschlossene Platzhalter',()=>{
  const f=RAEUME.foyer;
  assert.equal(f.titel,'Foyer des Theaters');
  assert.equal(f.fertig,false);
  assert.deepEqual(ort('foyer','eingangstuer').ziel,['theater_aussen','tuer']);
  assert.equal(ort('foyer','eingangstuer').darstellung,'tuer');
  assert.deepEqual(ort('foyer','buerotuer').ziel,['buero','strasse']);
  assert.deepEqual(Object.keys(f.eingaenge).sort(),['buero','eingang','probensaal']);
  for(const id of['buehne','zuschauerraum']){
    const o=ort('foyer',id);
    assert.equal(o.art,'ansehen',id+' ist noch kein Ausgang');
    assert.ok(o.reaktionen.some(r=>r.wissen),id+' ohne Wissensstück');
    assert.ok(o.sonst.length>=2,id+' ohne allgemeine Antworten');
  }
  for(const id of['garderobe','hausplan'])assert.equal(ort('foyer',id).art,'ansehen');
  assert.ok(ort('foyer','garderobe').reaktionen.some(r=>r.wissen),'Garderobe mit Zusatzwissen');
});

test('Von draußen führt die Tür ins Foyer, vom Foyer geht es zurück, und die Tür von draußen springt nicht mehr ins Büro',()=>{
  const z=WELT.neu(RAEUME,START);z.flaggen.pip_da=true;z.flaggen.zehn_uhr=true;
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
  const soll={foyer:['instrument','triangel'],markt:['wissen'],theater_aussen:['tipp'],buero:['wissen'],arbeitszimmer:['tipp'],buchladen_aussen:['instrument','tamburin'],buchladen:['wissen'],probensaal:['instrument','kleinetrommel'],suesswaren_aussen:['wissen'],suesswaren:['tipp'],buehnenbau_aussen:['wissen'],buehnenbau:['wissen']};
  assert.deepEqual(Object.keys(soll).sort(),Object.keys(RAEUME).sort());
  for(const[rid,[art,id]]of Object.entries(soll)){
    const l=ort(rid,'nuss').lohn;
    assert.equal(l.art,art,rid);
    if(id)assert.equal(l.id,id,rid);
  }
});

test('Die Zahl der Nussknacker ist 12 (sieben in Akt 1, fünf in Akt 2), alle lassen sich in einem Spiel finden, und der Zähler stimmt',()=>{
  const z=WELT.neu(RAEUME,START);z.flaggen.pip_da=true; // im Foyer ist der Nussknacker erst nach der Anfangsszene sichtbar
  assert.deepEqual(WELT.nussknacker(z,RAEUME),{gefunden:0,gesamt:12});
  let n=0;
  for(const rid of Object.keys(RAEUME)){
    z.raum=rid;
    const r=WELT.ausloesen(z,RAEUME,'nuss');
    assert.equal(r.art,'versteck');assert.equal(r.wiederholt,false);
    if(r.wissen)WELT.gelesen(z,r.wissen);
    assert.equal(WELT.nussknacker(z,RAEUME).gefunden,++n);
    assert.equal(WELT.ausloesen(z,RAEUME,'nuss').wiederholt,true,rid+': zweites Antippen');
  }
  assert.deepEqual(WELT.nussknacker(z,RAEUME),{gefunden:12,gesamt:12});
  const nb=WELT.notizbuch(z,KATALOG,RAEUME);
  assert.deepEqual(nb.instrumente.map(i=>i.id),['triangel','tamburin','kleinetrommel'],'die Verstecke schenken nur Schlagwerk; das Klavier bleibt an seinem Ort');
  assert.deepEqual(nb.nussknacker,{gefunden:12,gesamt:12});
  assert.equal(nb.gelernt.filter(w=>w.tipp).length,3);
});

test('Jeder Nussknacker ist im Suchlauf erreichbar und nichts hängt von ihm ab',()=>{
  assert.deepEqual(hauptlauf().nie,[]);
  for(const rid of Object.keys(RAEUME)){
    const R=ohneGespraeche(kopie(RAEUME),AKT2.includes(rid));for(const r of Object.values(R))r.orte=r.orte.filter(o=>!(o.art==='versteck'&&r!==R[rid])); // Akt 2 erst nach dem Ende von Akt 1 (Tschaikowski)
    const l=lauf('nuss:'+rid,R,KOMBI,z=>z.flaggen['nuss:'+rid]===true);
    assert.equal(l.loesbar,true,'nuss:'+rid+' nicht erreichbar');
  }
});

test('Katalog: Instrumente mit Bild, die Tipps verraten keine Lösung, das Wissen der Verstecke ist belegt (Zusatz oder Tipp)',()=>{
  assert.deepEqual(Object.keys(KATALOG.instrumente),['triangel','tamburin','kleinetrommel','glockenspiel','kontrabass','floete','klavier']);
  for(const i of Object.values(KATALOG.instrumente))if(!i.ort)da(i.bild);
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
  const alles=akt1Orte().map(([,o])=>zeilen(o)).join('\n')+'\n'+Object.values(KATALOG.wissen).map(w=>w.text).join('\n'); // Akt 1 (im Süßwarenladen gibt es Lebkuchen)
  for(const w of['Gesims','Jurist','Zungen','Urkunden','Bücherstapel','Rahmen eines Plakats','Lebkuchen'])assert.ok(!alles.includes(w),'Wort im Text: '+w);
  assert.ok(zeilen(ort('buchladen','nuss')).includes('Tintenfass'));
  assert.ok(zeilen(ort('buero','nuss')).includes('oberen Rand eines Plakats'));
  assert.ok(zeilen(ort('foyer','nuss')).includes('über der Rundbogentür'));
  assert.ok(/Richter/.test(KATALOG.wissen.hoffmann_vielseitig.text));
  assert.ok(/1434 wird er in alten Schriften erwähnt/.test(KATALOG.wissen.striezelmarkt.text));assert.ok(zeilen(ort('markt','nuss')).includes('Striezelmarkt'),'K27: wieder das Zusatzwissen');
  assert.ok(/dünnen Metallzinken/.test(KATALOG.wissen.spieluhr.text));
});

test('Der Tipp im Arbeitszimmer stupst zu den gehörten Melodien, ohne die Bedingungen des Klaviers aufzuzählen',()=>{
  const id=ort('arbeitszimmer','nuss').lohn.id,t=KATALOG.wissen[id].text;
  assert.ok(/Musik/.test(t)&&/gehört/.test(t));
  assert.ok(!/Notenblatt|Hälfte|Marsch|Walzer|Zuckerfee|drei/.test(t),t);
});

test('Büro: der Ausgang liegt auf der Innentür links, die Eingänge auf dem Boden',()=>{
  const s=ort('buero','strasse'); // die linke Tür reicht im gezeigten Ausschnitt von x 0 bis 17
  assert.ok(s.x>=2&&s.x<=16&&s.y>=35&&s.y<=65,'Ausgang nicht auf der linken Tür: '+s.x+','+s.y);
  assert.ok(RAEUME.buero.eingaenge.strasse[0]>=24,'Eingang strasse steht noch vor der Tür');
  assert.ok(RAEUME.buero.weg[0][0]>=18);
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
  for(const rid of Object.keys(RAEUME))if(rid!=='foyer'&&rid!=='probensaal'){const y=WELT.neu(RAEUME,START);y.raum=rid;assert.equal(WELT.eintritt(y,RAEUME),null,rid)}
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
    const o=ort('foyer',id);assert.deepEqual(o.braucht,id==='buerotuer'?['pip_da','zehn_uhr']:['pip_da'],id);
    assert.ok(/^E\|/.test(o.sperrgrund),id+': vor der Szene spricht die Erzählerin, nicht Pip');
  }
  for(const o of RAEUME.foyer.orte)if(!['tsch_anfang','eingangstuer','buerotuer'].includes(o.id))assert.deepEqual(o.zeige,{wenn:['pip_da']},o.id);
  const r=lauf('foyer',RAEUME,KOMBI,z=>z.raum!=='foyer'&&!z.flaggen.pip_da);
  assert.equal(r.loesbar,false,'ein Raum außer dem Foyer ist ohne pip_da erreichbar');
});

test('Figuren im Raum: Tschaikowski im Foyer und im Arbeitszimmer, Buchhändler, Drehorgelspieler; die Drehorgel bleibt der Hören-Ort',()=>{
  const soll={'foyer.tsch_anfang':'tsch','arbeitszimmer.tsch':'tsch','buchladen.buchhaendler':'buch','markt.spieler':'drehorgel',
    'probensaal.dirigent_auftakt':'dirigent','probensaal.dirigent':'dirigent','probensaal.warja':'warja','probensaal.kolja':'kolja','probensaal.sonja':'sonja',
    'suesswaren.haendlerin':'haendlerin','buehnenbau.buehnenbauer':'buehnenbauer'};
  const ist=Object.fromEntries(alleOrte().filter(([,o])=>o.figur).map(([rid,o])=>[rid+'.'+o.id,o.figur]));
  assert.deepEqual(ist,soll);
  for(const k of Object.keys(soll)){const[rid,id]=k.split('.');assert.equal(ort(rid,id).art,'gespraech',k)}
  assert.equal(ort('markt','drehorgel').art,'hoeren');assert.equal(ort('markt','drehorgel').figur,undefined);
  assert.equal(ort('arbeitszimmer','tsch').zeige,undefined,'im Arbeitszimmer ist Tschaikowski immer da');
  for(const k of Object.keys(soll)){const[rid,id]=k.split('.'),o=ort(rid,id);assert.ok(o.y>=75&&o.y<=95,k+': Fußpunkt auf dem Boden ('+o.y+')')}
});

test('Leerklicks: mindestens sechs allgemeine Antworten, je Raum vier bis sechs, nur Erzählerin und Pip, ohne Schimpfen',()=>{
  assert.ok(LEER.allgemein.length>=6);
  for(const rid of Object.keys(RAEUME))assert.ok(LEER[rid]&&LEER[rid].length>=4&&LEER[rid].length<=6,rid);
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
  assert.deepEqual(GEGENSTAENDE.karte,{name:'Stadtplan',e:'🗺️',knopf:'karte'});
  const k=alleOrte().filter(([,o])=>o.ziel==='karte');
  assert.deepEqual(k.map(([rid,o])=>rid+'.'+o.id).sort(),['buchladen_aussen.strasse','buehnenbau_aussen.strasse','markt.wegweiser','suesswaren_aussen.strasse','theater_aussen.strasse']);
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

/* ---- K16 Teil 2: Texte in der Reihenfolge des Wissens ---- */
/* pip_da setzt die Anfangsszene erst, wenn alles andere gesetzt ist (Test oben): wer pip_da hat, hat das ganze Vorwissen */
const abschluss=G=>{const s=new Set(G);if(s.has('pip_da'))for(const f of SZENE)s.add(f);return s};
/* Flaggen, die an jedem Knoten eines Gesprächs sicher gesetzt sind (über alle Wege dorthin): Start (wenn), Antworten (braucht, setzt), gelesenes Wissen.
   lehrt[knoten]: Flaggen, die ein Knoten selbst einführt (sie gelten ab ihm); schliesse: was aus einer Menge von Flaggen sicher folgt. */
const garantiert=(o,basis,lehrt={},schliesse=abschluss)=>{
  const G={},schnitt=(k,roh)=>{const s=schliesse([...roh,...(lehrt[k]||[])]);if(!G[k]){G[k]=s;return true}const n=new Set([...G[k]].filter(f=>s.has(f)));if(n.size<G[k].size){G[k]=n;return true}return false};
  for(const e of o.start)schnitt(e.knoten,[...basis,...(e.wenn||[])]);
  for(let neu=true;neu;){neu=false;
    for(const[kid,n]of Object.entries(o.knoten))if(G[kid])for(const a of n.optionen)if(a.weiter&&schnitt(a.weiter,[...G[kid],...(a.braucht||[]),...(a.setzt||[]),...(n.wissen?['gelernt:'+n.wissen]:[])]))neu=true}
  return G};
/* Die Anfangsszene lehrt das Vorwissen selbst: Jeder dieser Knoten führt ein, was ab ihm gesagt werden darf (Pip erst ab dem Stolpern, das Notizbuch erst
   ab notiz, der Stadtplan erst ab karte). Wer den Stadtplan hat, hat auch, was dieselbe Antwort setzt (nach einem Abbruch beginnt die Szene bei stolpern). */
const SZENE_LEHRT={anfang:['kennt_ballett'],tsch:['kennt_tsch'],weg:['blatt_geklaut'],karte:['hat_karte'],stolpern:['pip_da'],notiz:['nb_da']};
const szeneSchluss=o=>{const gabe=antworten(o).find(a=>(a.setzt||[]).includes('hat_karte'));return G=>{const s=new Set(G);if(s.has('hat_karte')&&gabe)for(const f of gabe.setzt)s.add(f);return s}};
/* Jede gesprochene Zeile mit den Flaggen, die beim Sprechen sicher gesetzt sind, und dem Wissen, das sie selbst lehrt.
   Außerhalb des Foyers gilt das ganze Vorwissen (aus dem Foyer kommt man nur mit pip_da), im Foyer nur an Orten mit zeige:{wenn:['pip_da']}.
   Pips Hinweise und Sätze beim Warten erscheinen erst ab pip_da (der Pip-Knopf, Ansicht). Die Anfangsszene gilt Knoten für Knoten (SZENE_LEHRT).
   im:<raum> heißt: die Zeile fällt in diesem Raum (wer dort steht, sieht seine Menschen); allgemeine Leerklicks und Pips Warten fallen überall. */
const zeilenMitWissen=(R=RAEUME,L=LEER,W=PIP_WARTE,D=KARTE_DRINNEN,G=GEGENSTAENDE)=>{
  const aus=[],nimm=(wo,zl,G,lehrt=[],schluss=abschluss)=>{for(const t of zl||[])aus.push({wo,t,G:schluss(G),lehrt})};
  for(const[rid,r]of Object.entries(R))for(const o of r.orte){
    const wo=rid+'.'+o.id,im='im:'+rid;
    if(rid==='foyer'&&o.id==='tsch_anfang'){const sl=szeneSchluss(o),G=garantiert(o,[im],SZENE_LEHRT,sl);
      for(const[kid,n]of Object.entries(o.knoten))nimm(wo+':'+kid,n.lines,G[kid]||[],[n.wissen].filter(Boolean),sl);
      continue}
    const basis=[im,...(rid!=='foyer'||((o.zeige||{}).wenn||[]).includes('pip_da')?SZENE:[]),...((o.zeige||{}).wenn||[])],mit=[...basis,...(o.braucht||[]),...(o.art==='hoeren'&&o.nennt?['kennt:'+o.melodie]:[])]; // ein Hören-Ort mit nennt lehrt den Namen selbst
    nimm(wo,[o.sperrgrund],basis);nimm(wo,o.hinweise,[...basis,'pip_da']);
    if(o.irre)nimm(wo,[o.irre.text,o.irre.gestaendnis],[...basis,'pip_da']);
    nimm(wo,o.lines,mit,o.art==='versteck'?[o.lohn.id]:[]);
    nimm(wo,o.nach,[...mit,...(o.raetsel&&(o.raetsel.passt||o.raetsel.benennen)?['kennt:'+(o.raetsel.passt||o.raetsel.benennen)]:[])]);
    if(o.raetsel&&o.raetsel.benennen){const q=o.raetsel; // Zeilen am Pult; ein Vergleich kommt nur nach einer Antwort, deren Namen das Kind kennt
      nimm(wo,[...q.summen,...q.vorspielen,...q.frage,...q.nochmal.lines,...q.spaeter.lines,...(q.falsch||[])],mit);
      for(const[m,l]of Object.entries(q.vergleich||{}))nimm(wo+':'+m,l,[...mit,'kennt:'+m])}
    if(o.raetsel)nimm(wo,[o.raetsel.why,o.raetsel.intro].filter(Boolean),mit);
    for(const r of(o.reaktionen||[]).filter(r=>!Array.isArray(r))){nimm(wo+':'+r.id,r.lines,[...mit,...(r.wenn||[])],[r.wissen].filter(Boolean));nimm(wo+':'+r.id,r.verweis,[...mit,...(r.wenn||[]),'gelernt:'+r.wissen])}
    nimm(wo,(o.sonst||[]).flat(),mit);
    for(const e of o.nachFund||[])nimm(wo+':nachFund',e.lines,mit); // K22: Zeile beim zweiten Stück
    for(const x of (o.rat||{}).reihen||[])nimm(wo+':rat:'+x.id,x.hinweise,[...mit,...(x.wenn||[])]); // K22: Tschaikowskis Rat
    if(o.art==='gespraech'){const G=garantiert(o,mit);for(const[kid,n]of Object.entries(o.knoten)){nimm(wo+':'+kid,n.lines,G[kid]||[],[n.wissen].filter(Boolean));nimm(wo+':'+kid,n.verweis,[...(G[kid]||[]),'gelernt:'+n.wissen])}}}
  for(const[k,v]of Object.entries(L))for(const a of v)for(const t of a)nimm('LEER.'+k,[t],[...(/^P\|/.test(t)?['pip_da']:k!=='foyer'&&k!=='allgemein'?SZENE:[]),...(k==='allgemein'?[]:['im:'+k])]);
  nimm('PIP_WARTE',W,['pip_da']);
  for(const t of D)nimm('KARTE_DRINNEN',[t],['hat_karte',...(/^P\|/.test(t)?['pip_da']:[])]); // nur wer den Stadtplan hat, tippt ihn an; Pip erst ab pip_da
  for(const[id,g]of Object.entries(G))nimm('GEGENSTAENDE.'+id,g.ansehen,SZENE); // Gegenstände hat das Kind erst nach der Anfangsszene
  return aus};
/* Was eine Zeile voraussetzt: [Muster, Flagge, Wissen, das die Zeile selbst lehren darf] */
const VORAUS=[[/^P\|/,'pip_da'],[/\bPip\b/,'pip_da'],[/Tschaikowski/,'kennt_tsch'],[/Notizbuch|aufgeschrieben|schreibst dir/,'nb_da'],[/Mäusekönig/,'blatt_geklaut'],[/Stadtplan/,'hat_karte'],[/Ballett/,'kennt_ballett'],
  [/Drehorgelspieler/,'im:markt'],[/Hoffmann/,'gelernt:hoffmann',['hoffmann','hoffmann_vielseitig']],[/Dumas/,'gelernt:ballett',['ballett']],[/Gehilfe/,'gelernt:tipp_gehilfe',['tipp_gehilfe']],
  [/Blumenwalzer/,'kennt:walzer'],[/Zuckerfee/,'kennt:zuckerfee'],[/\bMarsch\b/,'kennt:marsch'],
  [/Ouvertüre/,'kennt:ouverture'],[/Rohrflöten/,'kennt:rohrfloeten',['suessigkeiten']]]; // K28: die Händlerin erzählt vom Tanz der Rohrflöten (Wissen suessigkeiten)
const fehlerWissen=(...a)=>{const fehler=[];
  for(const{wo,t,G,lehrt}of zeilenMitWissen(...a))for(const[m,f,erlaubt=[]]of VORAUS)if(m.test(t)&&!G.has(f)&&!lehrt.some(w=>erlaubt.includes(w)))fehler.push(wo+' braucht '+f+': '+t);
  return fehler};

test('Reihenfolge des Wissens: keine Zeile setzt etwas voraus, das das Kind an dieser Stelle noch nicht wissen kann',()=>{
  assert.ok(zeilenMitWissen().length>150,'zu wenige Zeilen gesammelt: '+zeilenMitWissen().length);
  assert.deepEqual(fehlerWissen(),[]);
});

test('Reihenfolge des Wissens: die Prüfung selbst erkennt Zeilen, die zu früh kommen',()=>{
  const z=zeilenMitWissen(),finde=(wo,f)=>z.filter(x=>x.wo.startsWith(wo)).every(x=>x.G.has(f));
  assert.equal(finde('foyer.eingangstuer','kennt_tsch'),false,'der Sperrgrund der Foyertür gilt vor der Szene');
  assert.equal(finde('markt.stand','pip_da'),true,'außerhalb des Foyers gilt das Vorwissen');
  const G=garantiert(ort('buchladen','buchhaendler'),SZENE);
  assert.ok(!G.hallo.has('gelernt:hoffmann')&&G.ballett.has('gelernt:hoffmann'),'Hoffmann kennt man erst nach dem Knoten hoffmann');
  const lz=z.filter(x=>x.wo==='LEER.allgemein'&&/^E\|/.test(x.t));
  assert.ok(lz.length&&lz.every(x=>!x.G.has('kennt_tsch')),'allgemeine Leerklicks der Erzählerin gelten auch vor der Szene');
  assert.ok(z.some(x=>x.wo.startsWith('foyer.tsch_anfang:'))&&z.some(x=>x.wo==='PIP_WARTE'),'Anfangsszene und Pips Warten werden geprüft');
  const S=garantiert(ort('foyer','tsch_anfang'),[],SZENE_LEHRT,szeneSchluss(ort('foyer','tsch_anfang')));
  assert.ok(!S.anfang.has('kennt_tsch')&&!S.karte.has('pip_da')&&S.stolpern.has('pip_da')&&S.stolpern.has('kennt_tsch')&&!S.pip.has('nb_da')&&S.notiz.has('nb_da'),'Knoten für Knoten');
  /* Zeilen, die zu früh kommen, findet die Prüfung (je eine Änderung an einer Kopie) */
  const mit=(f,muster)=>{const R=kopie(RAEUME),L=kopie(LEER),W=kopie(PIP_WARTE);f(R,L,W);const fe=fehlerWissen(R,L,W);assert.ok(fe.some(m=>m.startsWith(muster)),muster+': '+fe.join(' | '))};
  const szene=R=>R.foyer.orte.find(o=>o.id==='tsch_anfang').knoten;
  mit(R=>{R.foyer.orte.find(o=>o.id==='eingangstuer').sperrgrund='E|Halt! Pip wartet noch auf dich.'},'foyer.eingangstuer braucht pip_da');
  mit(R=>{szene(R).anfang.lines[1]='E|Pip, die Theatermaus, schaut dir zu.'},'foyer.tsch_anfang:anfang braucht pip_da');
  mit(R=>{szene(R).tsch.lines[1]='T|Schreib alles in dein Notizbuch!'},'foyer.tsch_anfang:tsch braucht nb_da');
  mit(R=>{szene(R).pip.lines[0]='P|Schreib alles in dein Notizbuch!'},'foyer.tsch_anfang:pip braucht nb_da');
  mit(R=>{szene(R).weg.lines[0]='T|Nimm meinen Stadtplan!'},'foyer.tsch_anfang:weg braucht hat_karte');
  mit(R=>{szene(R).anfang.lines[0]='E|Tschaikowski kommt.'},'foyer.tsch_anfang:anfang braucht kennt_tsch');
  mit(R=>{R.buero.orte.find(o=>o.id==='schublade').hinweise[2]='P|Frag den Drehorgelspieler!'},'buero.schublade braucht im:markt');
  mit((R,L,W)=>{W.push('P|Frag den Drehorgelspieler!')},'PIP_WARTE braucht im:markt');
  mit((R,L)=>{L.foyer.push(['E|Pip huscht vorbei.'])},'LEER.foyer braucht pip_da');
  {const D=[...KARTE_DRINNEN,'E|Frag Tschaikowski.'];assert.ok(fehlerWissen(RAEUME,LEER,PIP_WARTE,D).some(m=>m.startsWith('KARTE_DRINNEN braucht kennt_tsch')))}
  {const G=kopie(GEGENSTAENDE);G.schluessel.ansehen=['E|Der Gehilfe hat ihn versteckt.'];assert.ok(fehlerWissen(RAEUME,LEER,PIP_WARTE,KARTE_DRINNEN,G).some(m=>m.startsWith('GEGENSTAENDE.schluessel braucht gelernt:tipp_gehilfe')))}
});

test('Pip stellt sich nur in der Anfangsszene vor; der Hebel am Markt ist ein Spaß ohne Fortschritt',()=>{
  for(const[rid,o]of alleOrte())if(o.id!=='tsch_anfang')assert.ok(!/Ich bin Pip/.test(zeilen(o)),rid+'.'+o.id);
  assert.ok(/Ich bin Pip/.test(zeilen(ort('foyer','tsch_anfang'))));
  const h=ort('markt','hebel');
  assert.ok(!h.reaktionen.some(r=>r.id==='start'));
  for(const n of['gibt','flagge','blatt','braucht','mit'])assert.equal(h[n],undefined,n);
  assert.ok(!h.reaktionen.some(r=>r.wissen));
});

test('Buchhändler: kennt das Ballett von sich aus, die Frage nach Tschaikowski entfällt, die Musik führt zu Tschaikowski',()=>{
  const b=ort('buchladen','buchhaendler'),alle=antworten(b).map(a=>a.text).join('\n');
  assert.ok(!/mit Tschaikowski zu tun/.test(alle),alle);
  assert.ok(/Ballett/.test(b.knoten.hallo.lines.join(' ')),'er spricht das Ballett von sich aus an');
  const m=Object.entries(b.knoten).find(([,n])=>/Tschaikowski/.test(n.lines.join(' ')));
  assert.ok(m,'ein Knoten nennt Tschaikowski');
  const zur=antworten(b).filter(a=>a.weiter===m[0]);
  assert.ok(zur.length>=2&&zur.every(a=>/Musik/.test(a.text)),'das Kind fragt nach der Musik, nach dem Ballett und beim Wiederkommen');
});

test('Tschaikowski im Arbeitszimmer setzt die Bekanntschaft voraus und kennt die Variante Hoffmann',()=>{
  const t=ort('arbeitszimmer','tsch'),z=zeilen(t);
  assert.ok(!/Wer sind Sie/.test(antworten(t).map(a=>a.text).join('\n')));
  assert.ok(!/Schön, dass du da bist/.test(z));
  assert.ok(!/Ich bin Peter Tschaikowski/.test(z),'er stellt sich nicht noch einmal vor');
  assert.ok(antworten(t).some(a=>(a.braucht||[]).includes('gelernt:hoffmann')),'Variante nach dem Buchladen');
});

test('Drehorgelspieler: eigenes Gespräch neben der Drehorgel, der Tipp zum Schloss ist Hilfe und keine Voraussetzung',()=>{
  const s=ort('markt','spieler'),d=ort('markt','drehorgel');
  assert.ok(Math.hypot(s.x-d.x,s.y-d.y)>=20);
  const k=Object.entries(s.knoten).find(([,n])=>n.wissen==='tipp_gehilfe');
  assert.ok(k,'ein Knoten lehrt den Tipp');
  assert.equal(KATALOG.wissen.tipp_gehilfe.tipp,true);
  const text=k[1].lines.join(' ')+' '+KATALOG.wissen.tipp_gehilfe.text;
  assert.ok(!/\d|Kalender|1892/.test(text),'der Tipp verrät zu viel: '+text);
  assert.ok(/Zahl/.test(text)&&/Gehilfe/.test(text));
  assert.ok(Array.isArray(k[1].verweis),'beim zweiten Mal ein kurzer Verweis statt einer Merkflagge an der Antwort');
  for(const a of antworten(s))if(a.weiter===k[0])assert.equal(a.nicht,undefined);
  for(const[rid,o]of alleOrte()){ // in keiner Bedingung
    const bed=[...(o.braucht||[]),...((o.zeige||{}).wenn||[]),...((o.zeige||{}).nicht||[]),...(o.reaktionen||[]).filter(r=>!Array.isArray(r)).flatMap(r=>[...(r.wenn||[]),...(r.nicht||[])]),
      ...(o.start||[]).flatMap(e=>[...(e.wenn||[]),...(e.nicht||[])]),...antworten(o).flatMap(a=>[...(a.braucht||[]),...(a.nicht||[])])];
    assert.ok(!bed.includes('gelernt:tipp_gehilfe'),rid+'.'+o.id);
  }
  assert.ok(!PRUEFUNG.wirksameFlaggen(RAEUME).has('gelernt:tipp_gehilfe'),'der Tipp verdoppelt den Suchlauf nicht');
  assert.ok(/^D\|/.test(k[1].lines[0]),'der Drehorgelspieler spricht selbst (Sprecher D)');
  assert.ok(Object.values(s.knoten).some(n=>/Kurbel|Drehorgel/.test(n.lines.join(' '))),'er verweist auf die Drehorgel');
});

/* ---- K16c: Hilfe kostet Aufwand ---- */
test('Pip wartet: mindestens sechs freundliche Sätze, nur Pip, ohne etwas zu verraten',()=>{
  assert.ok(Array.isArray(PIP_WARTE)&&PIP_WARTE.length>=6);
  assert.equal(new Set(PIP_WARTE).size,PIP_WARTE.length);
  for(const t of PIP_WARTE){
    assert.ok(/^P\|/.test(t),t);
    assert.ok(!/Notenblatt|Schlüssel|Kalender|Papierkorb|Schublade|Klavier|Zahl|\d/.test(t),'verrät: '+t);
    assert.ok(!/dumm|falsch|Quatsch|endlich/i.test(t),'schimpft: '+t);
  }
  assert.ok(PIP_WARTE.some(t=>/umgesehen|umsehen|schau dich/i.test(t))&&PIP_WARTE.some(t=>/geredet|frag/i.test(t)),'Pip stupst zum Umsehen und zum Fragen');
});

const ZUSTAENDE=8438; // genaue Zahl des Hauptlaufs: ändert sie sich, hat sich der Suchraum geändert (Verlauf in docs/arbeit/kern.md)
test('Die Zustandszahl des Suchlaufs ändert sich durch Pips Warten nicht (der Suchlauf kennt hinweis nicht)',()=>{
  assert.equal(hauptlauf().zustaende,ZUSTAENDE);
});

/* Grenze für Akt 1: loesbar bricht bei 50000 Zuständen ab. Jede weitere Flagge, die in einer Bedingung steht (wirksam), verdoppelt die Zahl ungefähr,
   ebenso jede weitere Antwort, die etwas gibt. Mit 25000 bleibt Akt 1 genau eine solche Verdopplung Luft. Die Akte 2 bis 4 werden je Akt mit eigenem
   Start und Ziel geprüft (eigener Lauf, eigene Grenze), ihr Wachstum zählt also nicht hier. Wer die Grenze reißt, prüft zuerst, ob die neue Flagge wirklich
   in einer Bedingung stehen muss (eine Merkflagge nicht gelernt an einer Antwort lässt sich fast immer durch einen verweis am Knoten ersetzen). */
test('Die Zustandszahl des Suchlaufs bleibt unter 25000',()=>{
  assert.ok(hauptlauf().zustaende<25000,'Zustände: '+hauptlauf().zustaende);
});

test('Pip im Spiel: ohne neue Handlung kein stärkerer Hinweis, nach einer neuen Handlung schon',()=>{
  const z=WELT.neu(RAEUME,{raum:'markt',eingang:'start'}),h=()=>WELT.hinweis(z,RAEUME,KOMBI,()=>0.5,PIP_WARTE);
  const s=ort('markt','stand').hinweise;
  assert.equal(h().text,s[0]);
  const w=h();assert.equal(w.wartet,true);assert.ok(PIP_WARTE.includes(w.text));
  WELT.ausloesen(z,RAEUME,'hebel');assert.equal(h().text,s[1]);
  WELT.ausloesen(z,RAEUME,'hebel');assert.equal(h().wartet,true,'derselbe Hebel noch einmal ist nichts Neues');
});

const reihe=(rid,id)=>ort(rid,id).hinweise;
test('Hinweisreihen: Stufe 3 verweist auf einen anderen Ort oder Menschen und nennt nicht die Lösung',()=>{
  const s3=(rid,id)=>reihe(rid,id)[2];
  assert.ok(/Markt/.test(s3('buero','schublade'))&&!/Kalender|Wand|Jahr|\d/.test(reihe('buero','schublade').join(' ')),'Schublade: '+reihe('buero','schublade').join(' | '));
  assert.ok(/Drehorgel/.test(s3('markt','stand')),'Marktstand: der Drehorgelspieler hat etwas gesehen');
  assert.ok(!/rechts|Stand rechts/.test(s3('markt','stand')));
  assert.ok(/Büro nebenan/.test(s3('arbeitszimmer','notenpult')),'Notenpult: Verweis auf die Spieluhr im Büro, ohne sie zu nennen');
  assert.ok(/Weihnachtsmarkt|Markt/.test(s3('foyer','buerotuer'))&&!/Stand|Notenblatt/.test(reihe('foyer','buerotuer').join(' ')),'Bürotür: Verweis auf den Markt, nicht auf die Lösung');
  assert.ok(!/Papierkorb|unten links/.test(reihe('buero','papierkorb').join(' ')),'Papierkorb nicht nennen');
  assert.ok(/Schublade/.test(s3('buero','tuer'))&&!/Leiste/.test(s3('buero','tuer')),'Bürotür: Verweis auf die Schublade');
  assert.ok(/Stadtplan/.test(s3('markt','wegweiser')));
  assert.ok(!/Papierkorb|unten links/.test(KOMBI[0].hinweise.join(' ')));
});

test('Hinweisreihen: der Drehorgelspieler hat das Blatt wirklich gesehen (Pips Verweis führt zu echter Hilfe)',()=>{
  const s=ort('markt','spieler'),k=Object.entries(s.knoten).find(([,n])=>/Blatt|Papier/.test(n.lines.join(' ')));
  assert.ok(k,'kein Knoten zum Blatt');
  assert.ok(antworten(s).some(a=>a.weiter===k[0]&&!a.braucht&&!a.nicht),'ohne Bedingung erreichbar');
  assert.ok(/Laterne/.test(k[1].lines.join(' '))&&!/rechts|unter dem Stand/.test(k[1].lines.join(' ')),'eine Richtung, nicht die Stelle');
  assert.ok(!k[1].wissen,'kein Wissen, keine Merkflagge');
});

/* ---- Hilfe darf nicht blockieren; alte Spielstände ---- */
test('Die Hilfe zum Zusammensetzen ist von der Sperre ausgenommen: wer beide Hälften hat, bekommt alle drei Stufen ohne neue Handlung',()=>{
  assert.equal(KOMBI[0].ohneAufwand,true);
  const z=WELT.neu(RAEUME,START);z.flaggen.pip_da=true;z.raum='buero';z.tasche=['karte','blatt_a','blatt_b'];
  const t=Array.from({length:4},()=>WELT.hinweis(z,RAEUME,KOMBI,()=>0.5,PIP_WARTE).text);
  assert.deepEqual(t,[...KOMBI[0].hinweise,KOMBI[0].hinweise[2]]);
  assert.equal(KOMBI[0].hinweise[0],'P|Wo fängt man beim Lesen an?');
  assert.match(KOMBI[0].hinweise[2],/^P\|Such das Stück mit dem geschwungenen Schlüssel/,'Stufe 3 zeigt aufs richtige Stück, ohne die Lösung zu legen');
});

/* Ein Stand im Büro, der alles erkundet hat: jeder Ort aller Räume angetippt, jeder Raum betreten, alles Wissen gelesen; nur das Schloss ist offen */
const allesErkundet=()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;z.tasche=['karte'];z.bekannt={};
  for(const[rid,r]of Object.entries(RAEUME)){z.bekannt['r:'+rid]=true;for(const o of r.orte)z.bekannt['o:'+rid+'.'+o.id]=true;z.flaggen['nuss:'+rid]=true}
  for(const id of Object.keys(KATALOG.wissen))z.flaggen['gelernt:'+id]=true;
  for(const[rid,o]of alleOrte())if(o.art==='gespraech')for(const k of Object.keys(o.knoten))z.bekannt['g:'+rid+'.'+o.id+':'+k]=true;
  z.erledigt['markt.stand']=true;z.erledigt['buero.papierkorb']=true;z.tasche.push('notenblatt');z.flaggen.zehn_uhr=true;z.flaggen.blatt_ganz=true;
  z.raum='buero';return z};
test('Wer alles erkundet hat und das Schloss nicht versteht, bekommt trotzdem alle drei Stufen',()=>{
  const z=allesErkundet();
  assert.equal(WELT.neuesMoeglich(z,RAEUME),false);
  const s=ort('buero','schublade').hinweise;
  assert.deepEqual(Array.from({length:3},()=>WELT.hinweis(z,RAEUME,KOMBI,()=>0.5,PIP_WARTE).text),s);
  const y=allesErkundet();delete y.bekannt['o:buchladen.musikdose'];
  assert.equal(WELT.neuesMoeglich(y,RAEUME),true,'die Musikdose ist noch neu');
  WELT.hinweis(y,RAEUME,KOMBI,()=>0.5,PIP_WARTE);
  assert.equal(WELT.hinweis(y,RAEUME,KOMBI,()=>0.5,PIP_WARTE).wartet,true);
});

test('migriere setzt genau das, was die Anfangsszene setzt, lehrt und gibt, dazu das Zehn-Uhr-Tor',()=>{
  const o=ort('foyer','tsch_anfang'),a=antworten(o),m=WELT.migriere({raum:'markt',flaggen:{},tasche:[]});
  const lehrt=knoten(o).filter(n=>n.wissen).map(n=>'gelernt:'+n.wissen);
  assert.deepEqual(lehrt,['gelernt:anfang']);
  assert.deepEqual(Object.keys(m.flaggen).sort(),[...new Set([...a.flatMap(x=>x.setzt||[]),...lehrt,ort('markt','stand').flagge])].sort());
  assert.deepEqual(m.tasche,a.filter(x=>x.gibt).map(x=>x.gibt));
  assert.deepEqual(Object.keys(m.flaggen).sort(),[...SZENE,'gelernt:anfang','zehn_uhr'].sort());
});
test('migriere passt zum Inhalt: der Fund, der zehn_uhr setzt, das Blatt, das blatt_ganz setzt, das Pult und seine Flaggen',()=>{
  const k16=WELT.migriere({raum:'foyer',pos:[24,88],tasche:['karte','blatt_a'],flaggen:Object.fromEntries(SZENE.map(f=>[f,true])),erledigt:{'markt.stand':true},blaetter:[],stufe:{}});
  assert.equal(WELT.ausloesen(k16,RAEUME,'buerotuer').raum,'buero','ein Stand mit geleertem Marktstand kommt ins Büro');
  const blatt=WELT.migriere({raum:'arbeitszimmer',pos:[26,92],tasche:['karte','schluessel','notenblatt'],
    flaggen:Object.fromEntries([...SZENE,'zehn_uhr','gehoert:marsch','gehoert:walzer','gehoert:zuckerfee'].map(f=>[f,true])),erledigt:{'markt.stand':true,'buero.papierkorb':true},blaetter:[],stufe:{}});
  assert.equal(WELT.ausloesen(blatt,RAEUME,'notenpult','notenblatt').art,'raetsel','ein Stand mit ganzem Blatt bleibt nicht vor dem Pult stehen (Blatt in der Hand)');
  assert.ok(WELT.pult(blatt,RAEUME,'notenpult',KATALOG).frage.optionen.some(o=>o.id==='walzer'),'gehört heißt beim Namen bekannt');
  const gespielt=WELT.migriere({raum:'arbeitszimmer',pos:[26,92],tasche:['karte','notenblatt'],flaggen:Object.fromEntries([...SZENE,'zehn_uhr','klavier_gespielt'].map(f=>[f,true])),erledigt:{},blaetter:[],stufe:{}});
  assert.ok(gespielt.blaetter.includes('b1'),'wer das Klavier schon gespielt hat, hat Blatt 1 auf dem Pult');
  assert.equal(WELT.ausloesen(gespielt,RAEUME,'notenpult').art,'unsichtbar','nach Blatt 1 steht dort das Pult für Blatt 2 (K24)');
  const p=ort('arbeitszimmer','notenpult');
  assert.equal(KOMBI.find(k=>k.ergibt==='notenblatt').flagge,'blatt_ganz');
  assert.equal(p.flagge,'blatt1_benannt');assert.equal(p.blatt,'b1');assert.equal(p.raetsel.benennen,'walzer');assert.deepEqual(p.braucht,['tsch_blatt1']);
});

test('Alte Spielstände (vor der Anfangsszene, ohne Stadtplan) kommen nach migriere aus jedem Raum wieder auf den Stadtplan',()=>{
  const altStand=raum=>({raum,pos:[60,88],tasche:['blatt_a'],flaggen:{hat_gehoert:true,'gehoert:marsch':true},erledigt:{'markt.stand':true},blaetter:[],stufe:{}});
  const raus=z=>{ // Breitensuche über Ausgänge ohne Gegenstand: öffnet sich irgendwo der Stadtplan?
    const warte=[z],gesehen=new Set();
    while(warte.length){const c=warte.shift();if(gesehen.has(c.raum))continue;gesehen.add(c.raum);
      if(c.raum!=='probensaal')assert.equal(WELT.eintritt(c,RAEUME),null,c.raum+': die Anfangsszene startet nicht noch einmal');
      for(const o of RAEUME[c.raum].orte)if(o.art==='ausgang'&&!o.mit){const d=WELT.klon(c),r=WELT.ausloesen(d,RAEUME,o.id);
        if(r.art==='karte')return true;if(r.art==='ausgang')warte.push(d)}}
    return false};
  const alt=altStand('markt');
  assert.equal(WELT.ausloesen(WELT.klon(alt),RAEUME,'wegweiser').art,'gesperrt','ohne migriere bleibt der Markt zu');
  for(const rid of Object.keys(RAEUME))if(rid!=='foyer'){
    const m=WELT.migriere(altStand(rid));
    assert.deepEqual(m.tasche,['blatt_a','karte'],rid);
    assert.ok(raus(m),rid+': kein Weg auf den Stadtplan');
  }
  const f=WELT.migriere(altStand('foyer'));
  assert.equal(WELT.eintritt(f,RAEUME),'tsch_anfang','im Foyer läuft die Szene');
});

/* ---- Texte von Akt 1 nach der Prüfung der Dramaturgie ---- */
const knotenText=(rid,id,kid)=>ort(rid,id).knoten[kid].lines.join(' ');
test('Der Tipp des Drehorgelspielers nennt nur die Art der Zahl, der Nussknacker vor dem Theater sagt etwas anderes; kein Tipp nennt die Wand',()=>{
  const g=knotenText('markt','spieler','gehilfe');
  assert.ok(!/Wand|Kalender|\d/.test(g),g);
  assert.ok(/vor Augen/.test(g)&&/hereinkommt|hineinkommt/.test(g),'die Art: Zahlen, die man beim Hereinkommen sieht');
  const l=ort('theater_aussen','nuss').lohn,t=KATALOG.wissen[l.id].text+' '+zeilen(ort('theater_aussen','nuss'));
  assert.ok(!/Wand|Büro|Zahl|Schloss/.test(t),t);
  assert.equal(KATALOG.wissen.tipp_wand,undefined);
  for(const[id,w]of Object.entries(KATALOG.wissen))assert.ok(!/Wand/.test(w.text),id);
});
test('Tipps im Notizbuch beginnen mit ihrer Quelle, damit Kinder sie von Wissen unterscheiden',()=>{
  const tipps=Object.entries(KATALOG.wissen).filter(([,w])=>w.tipp);
  assert.ok(tipps.length>=3);
  for(const[id,w]of tipps)assert.match(w.text,/^(Der|Die|Ein|Eine) [^:.]+ hat (erzählt|verraten): /,id);
  assert.match(KATALOG.wissen.tipp_gehilfe.text,/^Der Drehorgelspieler hat erzählt: /);
  for(const[id,w]of Object.entries(KATALOG.wissen))if(!w.tipp)assert.ok(!/hat (erzählt|verraten):/.test(w.text),id+': Wissen klingt wie ein Tipp');
});
test('Die Hälften des Notenblatts passen zu jeder Reihenfolge: keine Zeile spricht von der anderen Hälfte',()=>{
  const p=zeilen(ort('buero','papierkorb')),s=zeilen(ort('markt','stand'));
  assert.ok(!/andere Hälfte/.test(p+s),p+' | '+s);
  assert.ok(/halbe Seite|halbes/.test(p)&&/halbes Notenblatt/.test(s));
});
test('Tschaikowski im Arbeitszimmer scherzt über den Mäusekönig wie im Foyer, statt ihn anzuklagen',()=>{
  const h=knotenText('arbeitszimmer','tsch','hallo');
  assert.ok(!/Der Mäusekönig hat/.test(h),h);
  assert.ok(!/zerrissen/.test(h),'vom zerrissenen Blatt weiß er erst, wenn das Kind es zeigt (K21)');
});
test('Anfangsszene: kein Durchlaufknoten bitte, „Das wäre wunderbar!“ eröffnet den Knoten karte, den nur die Antwort mit dem Stadtplan erreicht',()=>{
  const o=ort('foyer','tsch_anfang');
  assert.equal(o.knoten.bitte,undefined);
  assert.match(o.knoten.karte.lines[0],/^T\|Das wäre wunderbar! /);
  assert.match(o.knoten.karte.lines.join(' '),/Stadtplan/);
  const zu=antworten(o).filter(a=>a.weiter==='karte');
  assert.equal(zu.length,1,'genau eine Antwort führt zum Stadtplan');
  assert.equal(zu[0].gibt,'karte');
});
test('Der Mäusekönig kommt aus der Geschichte vom Nussknacker, nicht aus einem unbekannten Märchen',()=>{
  const k=knotenText('foyer','tsch_anfang','koenig');
  assert.ok(!/Im Märchen/.test(k));
  assert.match(k,/In der Geschichte vom Nussknacker will der Mäusekönig/);
});
test('Buchhändler: die Musik führt zur Musikdose, und das Ballett erzählt „diese“ Geschichte (nicht „genau diese“)',()=>{
  assert.match(knotenText('buchladen','buchhaendler','musik'),/Musikdose/);
  const b=knotenText('buchladen','buchhaendler','ballett');
  assert.ok(!/genau diese/.test(b));assert.match(b,/erzählt diese Geschichte/);
});
test('Leerklicks: mindestens vier je Raum, keine Dopplung, keine Wendung zweimal, die gebrannten Mandeln nur einmal am Markt',()=>{
  for(const rid of Object.keys(RAEUME))assert.ok(LEER[rid].length>=4,rid+': '+LEER[rid].length);
  const alle=WELT.zeilenLeer(LEER);
  assert.equal(new Set(alle).size,alle.length,'eine Antwort doppelt');
  for(const w of[/\bPst\b/,/\bBrr\b/,/Hatschi/])assert.ok(alle.filter(z=>w.test(z)).length<=1,String(w));
  const markt=[...RAEUME.markt.orte.flatMap(o=>WELT.zeilenVon(o)),...WELT.zeilenLeer(LEER,'markt')];
  assert.ok(markt.filter(z=>/gebrannte/.test(z)).length<=1,markt.filter(z=>/gebrannte/.test(z)).join(' | '));
  assert.ok(markt.filter(z=>/Mandeln/.test(z)).length<=2);
});
test('Pip wartet mit mindestens acht Sätzen, die in jedem Raum passen, auch ohne Menschen',()=>{
  assert.ok(PIP_WARTE.length>=8,PIP_WARTE.length);
  for(const t of PIP_WARTE)assert.ok(!/herumstehen|herum!|mit allen|hier .*(steh|red)/.test(t),'setzt Menschen im Raum voraus: '+t);
});
test('Pips Motiv gehört zur Szene: Er nennt es gleich bei der Vorstellung, die Antwort dazu vertieft es nur',()=>{
  const o=ort('foyer','tsch_anfang'),p=o.knoten.pip.lines.join(' ');
  assert.ok(/Krümel/.test(p)&&/Familie/.test(p),p);
  const zu=antworten(o).filter(a=>a.weiter==='reste');
  assert.ok(zu.length===1&&antworten(o).some(a=>a.weiter==='notiz'&&o.knoten.pip.optionen.includes(a)),'die Vertiefung bleibt freiwillig');
  for(const z of o.knoten.reste.lines)assert.ok(!o.knoten.pip.lines.includes(z),'Wiederholung: '+z);
});

/* ---- K18: Anfang auf dem Markt, Zehn-Uhr-Tor, Anlaufstelle Tschaikowski ---- */
const REGEL='Komm zu mir, sobald du etwas Neues gefunden hast. Mein Arbeitszimmer ist gleich hinter dem Büro.'; // K21: mit dem Ort
test('Anfangsszene: Tschaikowski war zuletzt auf dem Weihnachtsmarkt, gibt den Stadtplan und nennt die Regel der Anlaufstelle; „Hör dich um“ entfällt',()=>{
  const o=ort('foyer','tsch_anfang'),alles=zeilen(o);
  assert.match(knotenText('foyer','tsch_anfang','weg'),/zuletzt.*Weihnachtsmarkt/i,'wo er die Blätter zuletzt hatte');
  const k=knotenText('foyer','tsch_anfang','karte');
  assert.match(k,/Weihnachtsmarkt/,'dort fängt die Suche an');
  assert.match(k,/damit du dich in Sankt Petersburg nicht verirrst/);
  assert.ok(o.knoten.karte.lines.some(l=>l==='T|'+REGEL),'die Regel steht als eigene Zeile im Knoten karte');
  assert.ok(!/Hör dich/.test(alles),'der alte Rat entfällt');
  assert.equal(o.knoten.anfangen,undefined,'kein Knoten „Wo soll ich anfangen?“ mehr');
  for(const[kid,n]of Object.entries(o.knoten))assert.ok(n.lines.length<=2,kid);
});
test('Anfangsszene: die Regel hört jedes Kind, das den Stadtplan bekommt, und der kürzeste Weg bleibt bei höchstens 9 Klicks',()=>{
  const o=ort('foyer','tsch_anfang');
  for(const a of antworten(o))if(a.gibt==='karte')assert.equal(a.weiter,'karte','der Stadtplan führt in den Knoten mit der Regel');
  const tiefe={},warte=[['anfang',0]];
  while(warte.length){const[k,d]=warte.shift();if(k in tiefe)continue;tiefe[k]=d;
    for(const a of o.knoten[k].optionen){if(a.ende&&(a.setzt||[]).includes('pip_da')){tiefe.ende=tiefe.ende??d+1}if(a.weiter)warte.push([a.weiter,d+1])}}
  assert.ok(tiefe.ende<=9,'kürzester Weg: '+tiefe.ende+' Klicks');
  assert.ok(tiefe.ende<=7,'nicht länger als vor K18 (7 Klicks): '+tiefe.ende);
});
test('Zehn-Uhr-Tor: die Bürotür ist beim Start zu, die Turmuhr schlägt beim Fund am Marktstand, danach ist sie offen',()=>{
  const t=ort('foyer','buerotuer');
  assert.match(t.sperrgrund,/^E\|Das Büro ist noch zugesperrt\. Die Verwaltung öffnet erst um zehn Uhr\.$/);
  assert.ok(ort('markt','stand').lines.includes('E|Irgendwo schlägt die Turmuhr zehn.'));
  const setzer=[...alleOrte().filter(([,o])=>o.flagge==='zehn_uhr').map(([rid,o])=>rid+'.'+o.id),
    ...alleOrte().flatMap(([rid,o])=>antworten(o).filter(a=>(a.setzt||[]).includes('zehn_uhr')).map(()=>rid+'.'+o.id)),...KOMBI.filter(k=>k.flagge==='zehn_uhr').map(()=>'KOMBI')];
  assert.deepEqual(setzer,['markt.stand'],'nur der Fund am Marktstand setzt zehn_uhr');
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;z.tasche=['karte'];
  const r=WELT.ausloesen(z,RAEUME,'buerotuer');
  assert.equal(r.art,'gesperrt');assert.deepEqual(r.fehlt,['zehn_uhr']);assert.equal(r.sperrgrund,t.sperrgrund);
  z.raum='markt';WELT.ausloesen(z,RAEUME,'stand');assert.equal(z.flaggen.zehn_uhr,true);
  z.raum='foyer';assert.equal(WELT.ausloesen(z,RAEUME,'buerotuer').raum,'buero');
});
test('Zehn-Uhr-Tor: ins Büro und ins Arbeitszimmer geht es nur über die Bürotür und nur nach zehn Uhr, der Buchladen ist frei',()=>{
  const zu=alleOrte().filter(([rid,o])=>o.art==='ausgang'&&Array.isArray(o.ziel)&&o.ziel[0]==='buero'&&rid!=='arbeitszimmer').map(([rid,o])=>rid+'.'+o.id);
  assert.deepEqual(zu,['foyer.buerotuer'],'der einzige Weg ins Büro (außer zurück aus dem Arbeitszimmer)');
  assert.ok(!Object.values(KARTE.stationen).some(s=>s.einstieg&&['buero','arbeitszimmer'].includes(s.einstieg[0])),'keine Station führt direkt hinein');
  const R=ohneGespraeche(kopie(RAEUME)),vor10=(n,ziel)=>lauf('vor10:'+n,R,KOMBI,z=>ziel(z)&&!z.flaggen.zehn_uhr).loesbar; // die Nebengespräche öffnen keine Tür
  assert.equal(vor10('innen',z=>z.raum==='buero'||z.raum==='arbeitszimmer'),false,'Büro oder Arbeitszimmer vor zehn Uhr');
  assert.equal(vor10('buchladen',z=>z.raum==='buchladen'&&z.flaggen['gehoert:zuckerfee']===true),true,'Buchladen samt Musikdose vor dem Markt');
  assert.equal(vor10('markt',z=>z.raum==='markt'),true,'der Markt vor dem Fund');
});
test('Anlaufstelle: „Ich habe etwas gefunden!“ erscheint mit dem ganzen Blatt und nur, bis Tschaikowski es gesehen hat; er schaltet genau ein Rätsel frei',()=>{
  const t=ort('arbeitszimmer','tsch');
  for(const kid of['hallo','wieder']){
    const a=t.knoten[kid].optionen.filter(a=>a.text==='Ich habe etwas gefunden!');
    assert.equal(a.length,1,kid);assert.deepEqual(a[0].nicht,['blatt2_benannt'],kid); // K24: auch für Blatt 2
    assert.deepEqual(t.knoten[a[0].weiter].optionen.find(x=>x.weiter==='gefunden').braucht,['blatt_ganz'],kid+': das ganze Blatt erst im Zwischenknoten');
    assert.ok(!(a[0].setzt||[]).includes('tsch_blatt1'),kid+': erst nach seiner Antwort');
    assert.match(t.knoten[kid].lines.join(' '),/gefunden/,kid+': er fragt nach dem Fund');
  }
  const g=t.knoten.gefunden,gz=g.lines.join(' ');
  assert.equal(g.lines.length,2);
  assert.match(gz,/Ballett/);assert.match(gz,/Notenpult/);assert.match(gz,/spiele ich es dir vor/);
  assert.ok(!/Marsch|Walzer|Zuckerfee|Drehorgel|Spieluhr|Musikdose/.test(gz),'nennt keine Melodie und keinen Fundort: '+gz);
  const setzen=alleOrte().flatMap(([rid,o])=>antworten(o).filter(a=>(a.setzt||[]).includes('tsch_blatt1')).map(()=>rid+'.'+o.id));
  assert.deepEqual(setzen,['arbeitszimmer.tsch']);
  assert.deepEqual(g.optionen.filter(a=>(a.setzt||[]).includes('tsch_blatt1')).length,g.optionen.length,'jede Antwort auf seine Reaktion schaltet frei');
  assert.equal(KOMBI[0].flagge,'blatt_ganz');
  assert.ok(!/Tschaikowski|Melodie/.test(ort('arbeitszimmer','notenpult').sperrgrund),'der Sperrgrund nennt nur, was fehlt');
});
test('Anlaufstelle im Spiel: Hälften zusammensetzen, Tschaikowski zeigen, dann das Pult (ohne eine Melodie gehört zu haben)',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;
  z.flaggen.zehn_uhr=true;
  z.tasche=['karte','blatt_a','blatt_b'];z.raum='arbeitszimmer';
  const texte=kid=>WELT.knoten(z,RAEUME,'tsch',kid).optionen.map(o=>o.text);
  const start=WELT.ausloesen(z,RAEUME,'tsch').knoten;
  assert.ok(texte('fund').includes('Ein zerrissenes Stück Notenblatt.')&&!texte('fund').includes('Ein ganzes Notenblatt!'),'mit zwei Hälften nur das Stück');
  assert.equal(WELT.ausloesen(z,RAEUME,'notenpult').art,'gesperrt');
  assert.deepEqual(WELT.kombinieren(z,KOMBI,'blatt_a','blatt_b'),{ok:false,zusammensetzen:'b1',vollstaendig:true},'Antippen öffnet das Zusammensetzen');
  assert.equal(WELT.zusammensetzen(z,KOMBI,'b1',WELT.loesung(KOMBI,'b1')).ok,true);assert.equal(z.flaggen.blatt_ganz,true);
  const i=WELT.knoten(z,RAEUME,'tsch',start).optionen.find(o=>o.text==='Ich habe etwas gefunden!').i;
  const f=WELT.waehle(z,RAEUME,'tsch',start,i);assert.equal(f.weiter,'fund');
  const w=WELT.waehle(z,RAEUME,'tsch','fund',WELT.knoten(z,RAEUME,'tsch','fund').optionen.find(o=>o.text==='Ein ganzes Notenblatt!').i);assert.equal(w.ok,true);
  assert.equal(WELT.ausloesen(z,RAEUME,'notenpult').art,'gespraech','erst nach seiner Antwort: das Pult führt zu ihm');
  assert.equal(WELT.waehle(z,RAEUME,'tsch',w.weiter,0).ok,true);assert.equal(z.flaggen.tsch_blatt1,true);
  assert.ok(!texte('fund').includes('Ein ganzes Notenblatt!'),'danach nimmt er Blatt 1 nicht noch einmal an');
  assert.equal(WELT.ausloesen(z,RAEUME,'notenpult','notenblatt').art,'raetsel');
});
test('Pip im Foyer verweist auf den Markt, solange die Bürotür zu ist; am Marktstand spricht er von zehn Uhr erst nach der Turmuhr',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;z.erledigt['foyer.eingangstuer']=true;
  const h=()=>WELT.hinweis(z,RAEUME,KOMBI,()=>0.5,null);
  const b=ort('foyer','buerotuer').hinweise;
  assert.equal(h().text,b[0]);
  assert.ok(!/Tür in der Mitte führt ins Büro\.$/.test(b[1]),'Stufe 2 verspricht kein offenes Büro');
  assert.match(ort('foyer','eingangstuer').hinweise[2],/Weihnachtsmarkt/,'die erste Reihe im Foyer führt zum Markt');
  const s=ort('markt','stand').lines,uhr=s.indexOf('E|Irgendwo schlägt die Turmuhr zehn.');
  for(const[i,l]of s.entries())if(/zehn Uhr/i.test(l))assert.ok(i>uhr,'zehn Uhr vor der Turmuhr: '+l);
});

/* ---- K19: Ausgänge zur Stadt mit großer Tippfläche ---- */
test('Die Ausgänge zur Stadt haben eine Fläche am Bildrand, ihr Ankerpunkt liegt darin, und kein anderer Ankerpunkt liegt darin',()=>{
  const k=alleOrte().filter(([,o])=>o.ziel==='karte');
  assert.equal(k.length,5);
  const drin=(f,x,y)=>f.some(([x1,y1,x2,y2])=>x>=x1&&x<=x2&&y>=y1&&y<=y2);
  for(const[rid,o]of k){
    assert.ok(Array.isArray(o.flaeche)&&o.flaeche.length>=1,rid);
    assert.ok(drin(o.flaeche,o.x,o.y),rid+': Ankerpunkt außerhalb');
    assert.ok(o.flaeche.some(([x1,,x2,y2])=>x1===0||x2===160||y2===100),rid+': keine Fläche reicht an den Bildrand');
    for(const a of RAEUME[rid].orte)if(a!==o)assert.ok(!drin(o.flaeche,a.x,a.y),rid+': '+a.id+' liegt in der Fläche');
    const groesse=o.flaeche.reduce((s,[x1,y1,x2,y2])=>s+(x2-x1)*(y2-y1),0);
    assert.ok(groesse>=300,rid+': Fläche zu klein ('+groesse+')');
  }
  const markt=ort('markt','wegweiser').flaeche;
  assert.ok(drin(markt,81,20),'am Markt deckt die Fläche den Wegweiser selbst');
  assert.ok(!akt1Orte().some(([rid,o])=>o.flaeche&&o.ziel!=='karte'&&!o.fuehrt&&!['arbeitszimmer.album','buchladen.buch','theater_aussen.plakat2'].includes(rid+'.'+o.id)),'Flächen haben in Akt 1 die Ausgänge zur Stadt, die Türen und die Fundorte von Blatt 2');
  for(const[rid,o]of alleOrte().filter(([rid])=>AKT2.includes(rid)))if(o.flaeche)assert.ok(drin(o.flaeche,o.x,o.y),rid+'.'+o.id+': Ankerpunkt außerhalb der eigenen Fläche');
});
test('Die Fläche ändert den Suchlauf nicht: gleiche Zustandszahl, gleiche wirksame Flaggen',()=>{
  const R=kopie(RAEUME);for(const r of Object.values(R))for(const o of r.orte)delete o.flaeche;
  assert.deepEqual([...PRUEFUNG.wirksameFlaggen(R)].sort(),[...PRUEFUNG.wirksameFlaggen(RAEUME)].sort());
  assert.equal(hauptlauf().zustaende,ZUSTAENDE);
});

/* ---- K19: Stadtplan in der Leiste, drinnen eine Antwort ---- */
test('Stadtplan in der Leiste: draußen ist es der Ausgang zur Stadt des Raums, drinnen gibt es keinen',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;z.tasche=['karte'];
  const soll={markt:'wegweiser',theater_aussen:'strasse',buchladen_aussen:'strasse',suesswaren_aussen:'strasse',buehnenbau_aussen:'strasse'};
  for(const rid of Object.keys(RAEUME)){
    z.raum=rid;const o=WELT.karteHier(RAEUME,z);
    if(!soll[rid]){assert.equal(o,null,rid);continue}
    assert.equal(o.id,soll[rid],rid);
    const a=WELT.klon(z),b=WELT.klon(z),ra=WELT.ausloesen(a,RAEUME,o.id),rb=WELT.ausloesen(b,RAEUME,soll[rid]);
    assert.deepEqual(ra,rb,rid);assert.deepEqual(a,b,rid+': derselbe Zustand wie beim Ausgang');assert.equal(ra.art,'karte');
  }
});
test('Stadtplan drinnen: drei bis vier kurze, freundliche Sätze, die nach draußen weisen, ohne etwas zu verraten',()=>{
  assert.ok(KARTE_DRINNEN.length>=3&&KARTE_DRINNEN.length<=4,KARTE_DRINNEN.length);
  assert.equal(new Set(KARTE_DRINNEN).size,KARTE_DRINNEN.length);
  assert.ok(KARTE_DRINNEN.some(t=>/^E\|/.test(t)),'die Erzählerin hat mindestens einen Satz');
  for(const t of KARTE_DRINNEN){
    assert.ok(/^[EP]\|/.test(t),t);assert.ok(t.length<=90,'zu lang: '+t);
    assert.ok(/draußen|hinaus|vor die Tür|raus/i.test(t),'weist nicht nach draußen: '+t);
    assert.ok(!/Notenblatt|Schlüssel|Kalender|Papierkorb|Markt|Buchladen|\d/.test(t),'verrät: '+t);
    assert.ok(!/dumm|falsch|Quatsch/i.test(t),'schimpft: '+t);
  }
  assert.ok(!WELT.zeilenLeer(LEER).some(t=>KARTE_DRINNEN.includes(t))&&!PIP_WARTE.some(t=>KARTE_DRINNEN.includes(t)),'eigene Sätze');
});
test('Stadtplan drinnen im Spiel: ändert weder Suchlauf noch Fortschritt, alte Stände nach migriere gehen',()=>{
  assert.equal(hauptlauf().zustaende,ZUSTAENDE);
  const z=WELT.migriere({raum:'buero',flaggen:{},tasche:['blatt_a'],erledigt:{'markt.stand':true}});
  assert.equal(WELT.karteHier(RAEUME,z),null);
  const r=WELT.karteDrinnen(z,KARTE_DRINNEN);assert.ok(KARTE_DRINNEN.includes(r.lines[0]));
  assert.equal(WELT.fortschritt(z),0);
});

/* ---- K19c: Maßstab je Raum ---- */
/* Höhe des Kindes wie in ansicht.js (PROPORTION: vorn y 92 30 Einheiten, hinten y 64 22, dazwischen linear) mal massstab des Raums */
const skala=y=>22+Math.min(1,Math.max(0,(y-64)/28))*8,kind=(rid,y)=>skala(y)*(RAEUME[rid].massstab??1);
const MASSSTAB={foyer:1.05,theater_aussen:0.95,buero:1.7,arbeitszimmer:1.45,markt:1.1,buchladen_aussen:1.05,buchladen:0.8,
  probensaal:1.4,suesswaren_aussen:1.15,suesswaren:1.2,buehnenbau_aussen:1.05,buehnenbau:1.0}; // gemessen an den Bildern (docs/arbeit/kern.md, K19c)
test('Jeder Raum hat seinen gemessenen Maßstab für die Figuren',()=>{
  assert.deepEqual(Object.keys(MASSSTAB).sort(),Object.keys(RAEUME).sort());
  for(const[rid,m]of Object.entries(MASSSTAB))assert.equal(RAEUME[rid].massstab,m,rid);
  assert.ok(RAEUME.buero.massstab>1.5&&RAEUME.arbeitszimmer.massstab>1.3,'Büro und Arbeitszimmer sind aus der Nähe gezeichnet');
});
test('Menschen haben keine eigene Höhe mehr: der Maßstab des Raums rechnet sie',()=>{
  for(const[rid,o]of alleOrte())if(o.figur)assert.equal(o.hoehe,undefined,rid+'.'+o.id);
});
test('Mit dem Maßstab ragt keine Figur oben aus dem Bild (Kind an jedem Eingang und Wegpunkt, Erwachsene 1,28 mal so groß)',()=>{
  for(const[rid,r]of Object.entries(RAEUME)){
    for(const[n,[,y]]of[...Object.entries(r.eingaenge),...r.weg.map((p,i)=>['weg'+i,p])])assert.ok(y-kind(rid,y)>=2,rid+'.'+n+': Kopf bei '+(y-kind(rid,y)).toFixed(1));
    for(const o of r.orte)if(o.figur)assert.ok(o.y-1.28*kind(rid,o.y)>=2,rid+'.'+o.id+': Kopf bei '+(o.y-1.28*kind(rid,o.y)).toFixed(1));
  }
});
/* Maße aus ansicht.js (strang/ansicht, A16c): PROPORTION.HELD_BASIS 20 (Kind 12 breit, 20 hoch im Grundmaß), Pip 6,1 breit und 10 hoch, 7,9 bis 14 neben der Mitte,
   links vom Kind (pipLinks), rechts, wenn er links aus dem Bild ragte. Der sichtbare Körper des Kindes ist etwa 0,4 seiner Höhe breit. */
const HELD_BASIS=20,PIP_NAH=7.9,PIP_FERN=14,PIP_HOCH=10,TIPPKREIS=9;
const kastenKreis=([x1,y1,x2,y2],o)=>Math.hypot(o.x-Math.max(x1,Math.min(o.x,x2)),o.y-Math.max(y1,Math.min(o.y,y2)))<TIPPKREIS;
const figurenAm=(rid,[x,y])=>{const h=kind(rid,y),f=h/HELD_BASIS,links=x-PIP_FERN*f>=0||x+PIP_FERN*f>160;
  return{kind:[x-0.2*h,y-h,x+0.2*h,y],pip:links?[x-PIP_FERN*f,y-PIP_HOCH*f,x-PIP_NAH*f,y]:[x+PIP_NAH*f,y-PIP_HOCH*f,x+PIP_FERN*f,y]}};
test('Beim Ankommen verdecken weder Kind noch Pip den Tippkreis eines Orts mit Fund, Rätsel oder Ausgang',()=>{
  for(const[rid,r]of Object.entries(RAEUME))for(const[n,p]of Object.entries(r.eingaenge)){
    const F=figurenAm(rid,p);
    for(const o of r.orte)if(o.gibt||o.blatt||o.art==='raetsel'||o.art==='ausgang')
      for(const[wer,k]of Object.entries(F))assert.ok(!kastenKreis(k,o),rid+'.'+n+': '+wer+' verdeckt '+o.id);
  }
});

/* ---- K19d: Lagen im gezeigten Bildausschnitt (x = (Pixel − 640)/7,14 + 80) ---- */
test('Die Figur steht an jedem Wegpunkt und Eingang ganz im Bild (Breite 0,6 der Höhe, Maßstab des Raums)',()=>{
  for(const[rid,r]of Object.entries(RAEUME))for(const[n,[x,y]]of[...Object.entries(r.eingaenge),...r.weg.map((p,i)=>['weg'+i,p])]){
    const b=0.3*kind(rid,y);
    assert.ok(x-b>=0&&x+b<=160,rid+'.'+n+' ragt seitlich aus dem Bild: '+(x-b).toFixed(1)+' bis '+(x+b).toFixed(1));
  }
});
test('Stichproben: Orte liegen auf ihrem Gegenstand im gezeigten Ausschnitt (aus den Kontrollbildern K19d)',()=>{
  const bei=(rid,id,[x1,x2],[y1,y2])=>{const o=ort(rid,id);assert.ok(o.x>=x1&&o.x<=x2&&o.y>=y1&&o.y<=y2,rid+'.'+id+' bei '+o.x+','+o.y)};
  bei('markt','hebel',[131,138],[55,70]);bei('markt','stand',[95,110],[65,75]);bei('markt','drehorgel',[58,72],[58,72]);
  bei('theater_aussen','tuer',[115,127],[50,75]);bei('theater_aussen','plakat',[146,154],[53,60]); // Mitte des sichtbaren Teils des rechten Plakats
  bei('buero','papierkorb',[23,33],[72,85]);bei('buero','kalender',[100,125],[12,35]);bei('buero','tuer',[149,158],[40,65]);
  bei('arbeitszimmer','klavier',[125,145],[60,72]);bei('arbeitszimmer','notenpult',[98,110],[42,55]);bei('arbeitszimmer','treppe',[3,12],[70,88]);
  bei('foyer','eingangstuer',[3,16],[45,75]);bei('foyer','buehne',[133,140],[55,70]);
  bei('buchladen','musikdose',[146,156],[18,30]);bei('buchladen_aussen','tuer',[98,110],[50,75]);
  const st=KARTE.stationen;
  assert.ok(st.markt.x>=25&&st.markt.x<=31,'Station Markt am Weihnachtsbaum: '+st.markt.x);
  assert.ok(st.theater.x>=132&&st.theater.x<=142,'Station Theater auf dem Gebäude: '+st.theater.x);
});

/* ---- K20 Teil A: das Blatt bei Tschaikowski (vorspielen, wiedererkennen, benennen) ---- */
const pultSoll=()=>ort('arbeitszimmer','notenpult');
const imZimmer=(flaggen={})=>{const z=WELT.neu(RAEUME,START);for(const f of[...SZENE,'zehn_uhr'])z.flaggen[f]=true;Object.assign(z.flaggen,flaggen);z.raum='arbeitszimmer';z.tasche=['karte','schluessel','notenblatt'];z.flaggen.blatt_ganz=true;return z};
test('Notenpult: Rätsel benennen (Blumenwalzer), braucht nur den Besuch bei Tschaikowski, Sperrgrund sagt, was fehlt, Umleitung ins Gespräch',()=>{
  const p=pultSoll();
  assert.equal(p.art,'raetsel');assert.equal(p.raetsel.benennen,'walzer');assert.equal(p.raetsel.nachhoeren,true);
  assert.deepEqual(p.braucht,['tsch_blatt1']);assert.equal(p.mit,'notenblatt','seit K23: das Blatt wird mit der Hand aufs Pult gelegt');
  assert.equal(p.blatt,'b1');assert.equal(p.flagge,'blatt1_benannt');
  assert.match(p.sperrgrund,/ganzes Notenblatt/);
  assert.deepEqual(p.leitet,{wenn:['blatt_ganz'],nicht:['tsch_blatt1'],ort:'tsch',knoten:'gefunden'});
  const z=imZimmer();
  assert.deepEqual(WELT.ausloesen(z,RAEUME,'notenpult'),{art:'gespraech',ort:'tsch',knoten:'gefunden',von:'notenpult'});
  const g=ort('arbeitszimmer','tsch').knoten.gefunden;
  assert.match(g.lines.join(' '),/Leg es auf das Notenpult, dann spiele ich es dir vor\./);
  assert.ok(!/Anfang meines Balletts/.test(g.lines.join(' ')),'auf Blatt 1 steht der Blumenwalzer, nicht der Anfang des Balletts');
  WELT.waehle(z,RAEUME,'tsch','gefunden',0);assert.equal(z.flaggen.tsch_blatt1,true);
  assert.equal(WELT.ausloesen(z,RAEUME,'notenpult','notenblatt').art,'raetsel','ohne Melodie gehört zu haben');
});
test('Am Pult: summen und vorspielen gehen immer, die Frage bietet nur bekannte Namen, falsch vergleicht, richtig legt Blatt 1 aufs Pult',()=>{
  const z=imZimmer({tsch_blatt1:true});WELT.ausloesen(z,RAEUME,'notenpult','notenblatt'); // ablegen (K23)
  let p=WELT.pult(z,RAEUME,'notenpult',KATALOG);
  assert.deepEqual(p.frage.optionen.map(o=>o.id),['nochmal','spaeter']);
  assert.ok(p.summen.lines.length&&p.vorspielen.lines.length&&p.frage.lines.length);
  for(const m of['marsch','walzer','zuckerfee'])z.flaggen['kennt:'+m]=true;
  p=WELT.pult(z,RAEUME,'notenpult',KATALOG);
  assert.deepEqual(p.frage.optionen.map(o=>o.text),['Marsch','Blumenwalzer','Tanz der Zuckerfee',pultSoll().raetsel.nochmal.text,pultSoll().raetsel.spaeter.text]);
  for(const m of['marsch','zuckerfee']){const r=WELT.benenne(z,RAEUME,'notenpult',KATALOG,m);assert.equal(r.art,'falsch');assert.ok(r.lines.length>=1);
    assert.ok(!/falsch|leider|nein/i.test(r.lines.join(' ')),'kein Tadel: '+r.lines)}
  assert.match(WELT.benenne(z,RAEUME,'notenpult',KATALOG,'spaeter').lines.join(' '),/Stadt/);
  const r=WELT.benenne(z,RAEUME,'notenpult',KATALOG,'walzer');
  assert.equal(r.art,'richtig');assert.match(r.lines.join(' '),/eins, zwei, drei/);assert.equal(r.wissen,'blatt1');
  assert.ok(z.blaetter.includes('b1'),'Blatt 1 liegt auf dem Pult');
  assert.ok(/Blumenwalzer/.test(KATALOG.wissen.blatt1.text)&&/eins, zwei, drei/.test(KATALOG.wissen.blatt1.text));
});
test('Die Namen erfährt das Kind an den Hören-Orten; Tschaikowskis Gespräch setzt kein kennt: und nimmt die Lösung nicht vorweg',()=>{
  const soll={'markt.drehorgel':['marsch',/Marsch/],'buero.spieluhr':['walzer',/Blumenwalzer/],'buchladen.musikdose':['zuckerfee',/Tanz der Zuckerfee/]};
  for(const[k,[m,muster]]of Object.entries(soll)){const[rid,id]=k.split('.'),o=ort(rid,id);
    assert.equal(o.art,'hoeren');assert.equal(o.melodie,m);assert.equal(o.nennt,true,k);assert.match(o.lines.join(' '),muster,k)}
  for(const[rid,o]of alleOrte())for(const a of antworten(o))assert.ok(!(a.setzt||[]).some(f=>f.startsWith('kennt:')),rid+'.'+o.id+': '+a.text);
  const t=ort('arbeitszimmer','tsch');
  assert.ok(!/eins, zwei, drei/.test(Object.values(t.knoten).map(n=>n.lines.join(' ')).join(' ')),'der Lernkern des Walzers kommt erst am Pult');
  for(const a of t.knoten.melodien.optionen)if(a.weiter)assert.ok((a.braucht||[]).some(f=>f.startsWith('kennt:')),a.text);
});
test('Das Klavier ist keine Sperre mehr: vorher verweist Tschaikowski aufs Pult, danach spielt er den Walzer noch einmal',()=>{
  const k=ort('arbeitszimmer','klavier');
  assert.equal(k.art,'ansehen');assert.equal(k.braucht,undefined);assert.equal(k.mit,undefined);
  const z=imZimmer();
  for(let i=0;i<3;i++){const r=WELT.ausloesen(z,RAEUME,'klavier',null,()=>0);assert.match(r.lines.join(' '),/Notenpult|Pult/);assert.equal(r.spielt,undefined)}
  z.flaggen.blatt1_benannt=true;z.flaggen['kennt:walzer']=true;
  for(let i=0;i<2;i++)assert.equal(WELT.ausloesen(z,RAEUME,'klavier',null,()=>0).spielt,'walzer');
});
test('Pips Hilfe am Pult: allgemein, dann Namen, zuletzt in der Welt verankert (Büro nebenan), ohne die Lösung zu nennen',()=>{
  const h=pultSoll().hinweise;
  assert.equal(h.length,3);assert.match(h[2],/Büro nebenan/);
  assert.ok(!/Blumenwalzer|Walzer|Spieluhr/.test(h.join(' ')),h.join(' | '));
});
test('Suchlauf: Vorspielen geht ohne einen einzigen Hören-Ort, die Lösung braucht genau die Spieluhr',()=>{
  const R=ohneGespraeche(kopie(RAEUME));for(const r of Object.values(R))r.orte=r.orte.filter(o=>o.art!=='hoeren');
  const pultOffen=z=>z.flaggen.tsch_blatt1===true&&z.raum==='arbeitszimmer';
  assert.equal(lauf('k20:vorspielen',R,KOMBI,pultOffen).loesbar,true);
  const blatt1=z=>z.blaetter.includes('b1'),ohneB1=(f,n)=>{const R=ohneGespraeche(kopie(RAEUME)),K=kopie(KOMBI);f(R);return lauf(n,R,K,blatt1).loesbar}; // Blatt 1 allein (seit K24 braucht ZIEL auch Blatt 2)
  assert.equal(ohneB1(R=>{R.buero.orte=R.buero.orte.filter(o=>o.id!=='spieluhr')},'k20:ohneSpieluhr'),false,'ohne Spieluhr');
  assert.equal(ohneB1(R=>{R.markt.orte=R.markt.orte.filter(o=>o.id!=='drehorgel');R.buchladen.orte=R.buchladen.orte.filter(o=>o.id!=='musikdose')},'k20:nurSpieluhr'),true,'Drehorgel und Musikdose sind nicht nötig');
});
test('Katalog: jede Melodie hat Klangfassungen aus der Klangwerkstatt (summen, klavier, spieluhr)',()=>{
  for(const[id,m]of Object.entries(KATALOG.melodien)){
    for(const f of['orchester','summen','klavier',...(AKT1_MELODIEN.includes(id)?['spieluhr']:[])])assert.match(m.klang[f],new RegExp('^audio/stuecke/'+id+'/'+id+'-'+f+'-\\d+-\\d+\\.mp3$'),id+'.'+f);
  }
  assert.deepEqual(KATALOG.fragen.map(q=>q.id).filter(i=>/^f_(marsch|walzer|zuckerfee)$/.test(i)),[],'die alten Namensfragen sind überholt');
  assert.deepEqual(KATALOG.fragen.find(q=>q.id==='f_blatt1'),{id:'f_blatt1',text:'Wie heißt das Stück auf dem ersten Notenblatt?',wenn:['tsch_blatt1'],nicht:['blatt1_benannt']});
});
test('Klangdateien der Klangwerkstatt liegen im Projekt',()=>{
  for(const m of Object.values(KATALOG.melodien))for(const d of Object.values(m.klang))da(d);
});

/* ---- K20 Teil B: Gegenstände ansehen, Blatt 1 selbst zusammensetzen ---- */
test('Blatt 1 besteht aus zwei Stücken: links die Hälfte aus dem Büro (Schlüssel, Taktangabe, Takte 1 und 2), rechts die vom Markt (Takt 3, Schlussstrich)',()=>{
  const k=KOMBI.find(x=>x.id==='b1');
  assert.ok(k);assert.equal(k.ergibt,'notenblatt');assert.equal(k.flagge,'blatt_ganz');assert.equal(k.melodie,'walzer');assert.equal(k.ohneAufwand,true);
  assert.deepEqual(k.stuecke,[{gegenstand:'blatt_b',takte:[1,2],schluessel:true,taktangabe:true},{gegenstand:'blatt_a',takte:[3,3],schluss:true}]);
  assert.equal(k.a,undefined);assert.equal(k.b,undefined);
  const z=WELT.neu(RAEUME,START),b=WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,'blatt_b').noten,a=WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,'blatt_a').noten;
  assert.deepEqual(b.noten.map(n=>n[0]),['a4','d5','f#5','g5']);assert.deepEqual([b.schluessel,b.taktangabe,b.schluss,b.riss],[true,true,false,{links:false,rechts:true}]);
  assert.deepEqual(a.noten.map(n=>n[0]),['f#5']);assert.deepEqual([a.schluessel,a.schluss,a.riss],[false,true,{links:true,rechts:false}]);
  for(let i=0;i<20;i++)assert.equal(WELT.lageRichtig(KOMBI,'b1',WELT.auslage(KOMBI,'b1',()=>(i*0.37)%1)),false);
  const z9=[0.9,0.1,0.1];let n=0;assert.equal(WELT.lageRichtig(KOMBI,'b1',WELT.auslage(KOMBI,'b1',()=>z9[n++%3])),false,'auch wenn der Zufall die Lösung würfelt');
});
test('Jeder Gegenstand außer dem Stadtplan lässt sich ansehen: ein bis zwei kurze Sätze, nichts verraten; das ganze Blatt summt erst nach dem Zeigen',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;
  for(const[id,g]of Object.entries(GEGENSTAENDE)){
    if(id==='karte'){assert.equal(g.ansehen,undefined);assert.equal(WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,id),null);continue}
    assert.ok(Array.isArray(g.ansehen)&&g.ansehen.length>=1&&g.ansehen.length<=2,id);
    for(const t of g.ansehen){assert.match(t,/^[EP]\|/);assert.ok(t.length<=120,'zu lang: '+t);assert.ok(!/Blumenwalzer|Walzer|links|rechts|1892/.test(t),'verrät: '+t)}
  }
  assert.deepEqual(GEGENSTAENDE.notenblatt.summen,{wenn:['tsch_blatt1']});
  assert.equal(WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,'notenblatt').summen,null);
  z.flaggen.tsch_blatt1=true;assert.equal(WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,'notenblatt').summen,'walzer');
  assert.match(GEGENSTAENDE.blatt_b.ansehen.join(' '),/geschwungen/,'die Hälfte mit dem Schlüssel passt zu Pips letzter Stufe');
  assert.ok(!/oben|unten/.test(GEGENSTAENDE.blatt_a.name+GEGENSTAENDE.blatt_b.name),'die Namen verraten die Lage nicht');
});

/* ---- K21: Nachbesserung nach der Prüfung von K18 ---- */
test('Pip an der Bürotür im Foyer: Stufe 1 und 2 deuten nur an, erst Stufe 3 nennt die Tür in der Mitte',()=>{
  const h=ort('foyer','buerotuer').hinweise;
  assert.ok(!/Mitte|Tür in der|Büro/.test(h[0]+' '+h[1]),h[0]+' | '+h[1]);
  assert.match(h[2],/Tür in der Mitte/);assert.match(h[2],/Weihnachtsmarkt/);
});
test('Tschaikowski: kein Wissen über das zerrissene Blatt vorab; „Ich habe etwas gefunden!“ führt zu einem Zwischenknoten, der das ganze Blatt oder ein Stück annimmt',()=>{
  const t=ort('arbeitszimmer','tsch');
  assert.ok(!/zerrissen/.test(t.knoten.hallo.lines.join(' ')),'er weiß es nicht, bevor das Kind etwas zeigt');
  for(const kid of['hallo','wieder']){const a=t.knoten[kid].optionen.filter(a=>a.text==='Ich habe etwas gefunden!');
    assert.equal(a.length,1,kid);assert.equal(a[0].weiter,'fund');assert.deepEqual(a[0].nicht,['blatt2_benannt'],kid);assert.equal(a[0].braucht,undefined,kid)}
  const f=t.knoten.fund;
  const ganz=f.optionen.find(a=>a.weiter==='gefunden'),stueck=f.optionen.find(a=>a.weiter==='stueck');
  assert.deepEqual(ganz.braucht,['blatt_ganz']);assert.equal(stueck.nicht,undefined,'K24: das Stück gilt für jedes Blatt');assert.ok(f.optionen.some(a=>a.ende&&!a.braucht&&!a.nicht));
  const s=t.knoten.stueck.lines.join(' ');
  assert.match(s,/zusammen/);assert.ok(!/Markt|Büro|Papierkorb|Stand|Schublade/.test(s),'verrät nicht, wo: '+s);
  const z=imZimmer();z.tasche=['karte','schluessel','blatt_a'];delete z.flaggen.blatt_ganz;
  const start=WELT.ausloesen(z,RAEUME,'tsch').knoten,i=WELT.knoten(z,RAEUME,'tsch',start).optionen.find(o=>o.text==='Ich habe etwas gefunden!').i;
  const w=WELT.waehle(z,RAEUME,'tsch',start,i);assert.deepEqual(WELT.knoten(z,RAEUME,'tsch',w.weiter).optionen.map(o=>o.text).filter(x=>/Stück|Notenblatt/.test(x)),['Ein zerrissenes Stück Notenblatt.']);
});
test('Die Regel der Anlaufstelle sagt, wo Tschaikowski zu finden ist, ohne das Zehn-Uhr-Tor zu verraten',()=>{
  const k=ort('foyer','tsch_anfang').knoten.karte;
  assert.equal(k.lines.length,2);
  const r=k.lines[1];
  assert.match(r,/^T\|Komm zu mir, sobald du etwas Neues gefunden hast\./);assert.match(r,/Arbeitszimmer/);assert.match(r,/hinter dem Büro/);
  assert.ok(!/zehn|Uhr|zugesperrt/i.test(r),r);
});
test('Die Anfangsszene und der Auftakt von Akt 2 sind geführt (gefuehrt:true): die Ansicht bietet kein Beenden; nur sie',()=>{
  assert.equal(ort('foyer','tsch_anfang').gefuehrt,true);assert.equal(ort('probensaal','dirigent_auftakt').gefuehrt,true,'K28: der Auftakt von Akt 2 ebenso');
  for(const[rid,o]of alleOrte())if(!['foyer.tsch_anfang','probensaal.dirigent_auftakt'].includes(rid+'.'+o.id))assert.equal(o.gefuehrt,undefined,rid+'.'+o.id);
});

/* ---- K22a: Hören-Orte spielen ihre Fassung ---- */
test('Hören-Orte: Spieluhr und Musikdose spielen die Spieluhr-Fassung, die Drehorgel das Orchester; jede Fassung gibt es im Katalog',()=>{
  const soll={'markt.drehorgel':'drehorgel','buero.spieluhr':'spieluhr','buchladen.musikdose':'spieluhr'}; // K23: eigene Drehorgel-Fassung des Marschs
  for(const[k,f]of Object.entries(soll)){const[rid,id]=k.split('.'),o=ort(rid,id);
    assert.equal(o.fassung||'orchester',f,k);assert.ok(KATALOG.melodien[o.melodie].klang[f],k+': keine Fassung '+f)}
});

/* ---- K22 Teil B1: Türen ganz antippbar, verschlossene Türen sagen wohin und wann ---- */
const TUEREN=['foyer.eingangstuer','foyer.buerotuer','foyer.probensaal','foyer.buehne','foyer.zuschauerraum','buero.strasse','buero.tuer','arbeitszimmer.treppe','buchladen.tuer_raus','theater_aussen.tuer','buchladen_aussen.tuer',
  'suesswaren_aussen.tuer','suesswaren.tuer','buehnenbau_aussen.tor','buehnenbau.tor'];
test('Jeder Ausgang sagt mit fuehrt, wohin er führt; jede Tür ist auf ihrem ganzen Türblatt antippbar',()=>{
  for(const[rid,o]of alleOrte())if(o.art==='ausgang')assert.ok(typeof o.fuehrt==='string'&&o.fuehrt.trim(),rid+'.'+o.id+' ohne fuehrt');
  for(const k of TUEREN){const[rid,id]=k.split('.'),o=ort(rid,id);
    assert.ok(o.fuehrt,k);assert.ok(Array.isArray(o.flaeche)&&o.flaeche.length,k+' ohne Fläche');
    const gr=o.flaeche.reduce((s,[x1,y1,x2,y2])=>s+(x2-x1)*(y2-y1),0);assert.ok(gr>=150,k+': Fläche zu klein ('+gr+')')}
  const tuerOhne=alleOrte().filter(([rid,o])=>o.art==='ausgang'&&o.darstellung==='tuer'&&!TUEREN.includes(rid+'.'+o.id));
  assert.deepEqual(tuerOhne.map(([rid,o])=>rid+'.'+o.id),[],'eine Tür fehlt in der Liste');
});
test('Verschlossene Türen sagen, wohin sie führen und wann oder ob man hindurch kann',()=>{
  for(const[rid,o]of alleOrte())if(o.sperrgrund&&o.fuehrt)assert.ok(o.sperrgrund.includes(o.fuehrt),rid+'.'+o.id+': '+o.sperrgrund);
  for(const id of['buehne','zuschauerraum']){const o=ort('foyer',id),erst=o.reaktionen[0].lines.join(' ');
    assert.ok(erst.includes(o.fuehrt),id);assert.match(erst,/später|Vorstellung|heute|abends|Gleich/,id+': wann? '+erst)}
  assert.match(ort('foyer','buerotuer').sperrgrund,/Büro/);assert.match(ort('foyer','buerotuer').sperrgrund,/zehn Uhr/);
  assert.match(ort('foyer','eingangstuer').sperrgrund,/hinaus|Platz/);
});

/* ---- K22 Teil B2 bis B6: Rückmeldungen aus der Beobachtung eines Kindes ---- */
test('Nussknacker drängen sich nicht vor: höchstens zwei Zeilen, Pip lenkt zurück; ein Instrument sagt, wo man es hört, und hat einen Klang',()=>{
  for(const[rid,[o]]of verstecke()){
    assert.ok(o.lines.length<=2,rid);assert.match(o.lines[o.lines.length-1],/^P\|.*weiter/i,rid+': Pip lenkt zurück');
    for(const t of o.lines)assert.ok(t.length<=150,rid+': zu lang: '+t);
    if(o.lohn.art==='instrument'){assert.match(o.lines.join(' '),/Im Notizbuch kannst du/,rid);const k=KATALOG.instrumente[o.lohn.id].klang;assert.equal(k,'audio/instr/'+o.lohn.id+'.mp3');da(k)}
  }
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;
  assert.equal(WELT.ausloesen(z,RAEUME,'nuss').zeigt,'notizbuch:instrumente','die Triangel im Foyer zeigt das Notizbuch');
});
test('Pip sagt in der Anfangsszene, dass man ihn antippen kann, und der Knoten lässt den Pip-Knopf aufleuchten',()=>{
  const n=ort('foyer','tsch_anfang').knoten.notiz;
  assert.match(n.lines.join(' '),/tipp mich einfach an/);assert.deepEqual(n.leuchtet,['pip']);assert.ok(n.lines.length<=2);
});
test('Tschaikowski gibt bei wiederholten Besuchen ohne Neues einen Rat, passend zum Stand und gestuft',()=>{
  const t=ort('arbeitszimmer','tsch');
  assert.equal(t.rat.ab,3);
  const besuche=(z,n)=>{let r;for(let i=0;i<n;i++)r=WELT.ausloesen(z,RAEUME,'tsch').rat;return r};
  const fall=(tasche,flaggen,reihe)=>{const z=imZimmer(flaggen);z.tasche=tasche;if(!tasche.includes('notenblatt'))delete z.flaggen.blatt_ganz;
    const r=besuche(z,3);assert.equal(r&&r.reihe,reihe,JSON.stringify([tasche,flaggen]));const r2=besuche(z,1);assert.equal(r2.stufe,1,reihe+': beim nächsten Mal genauer');return[r,r2]};
  fall(['karte','schluessel'],{},'kein');fall(['karte','schluessel','blatt_a'],{},'stueck_a');fall(['karte','schluessel','blatt_a','blatt_b'],{},'zusammen');
  fall(['karte','schluessel','notenblatt'],{},'zeigen');fall(['karte','schluessel','notenblatt'],{tsch_blatt1:true},'hoeren');
  const[n1,n2]=fall(['karte','schluessel','notenblatt'],{tsch_blatt1:true,'kennt:walzer':true},'nennen');
  for(const x of t.rat.reihen){assert.ok(x.hinweise.length>=2,x.id);assert.ok(!/Blumenwalzer|Walzer|Papierkorb|Spieluhr|1892/.test(x.hinweise[0]),x.id+': Stufe 1 verrät zu viel: '+x.hinweise[0])}
  const z=imZimmer({tsch_blatt1:true,'kennt:walzer':true,blatt1_benannt:true});assert.equal(besuche(z,4),undefined,'nach dem Blatt kein Rat mehr');
  assert.ok(!PRUEFUNG.wirksameFlaggen(RAEUME).has('rat'),'der Rat ist kein Zug');assert.equal(hauptlauf().zustaende,ZUSTAENDE);
});
test('Beim Fund des zweiten Stücks sagt Pip, dass die Stücke zusammengehören könnten, in jeder Reihenfolge',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;
  z.raum='buero';z.tasche=['karte'];assert.ok(!WELT.ausloesen(WELT.klon(z),RAEUME,'papierkorb').lines.some(l=>/zusammen/.test(l)),'als erstes Stück nicht');
  z.tasche=['karte','blatt_a'];const b=WELT.ausloesen(WELT.klon(z),RAEUME,'papierkorb').lines;assert.ok(b.some(l=>/^P\|.*zusammen/.test(l)),b.join(' | '));
  z.raum='markt';z.tasche=['karte','blatt_b'];const m=WELT.ausloesen(WELT.klon(z),RAEUME,'stand').lines;assert.ok(m.some(l=>/^P\|.*zusammen/.test(l)),m.join(' | '));
});
test('Der richtige Name: Tschaikowski stellt sich als Pjotr Iljitsch vor, das Notizbuch nennt die deutsche Form Peter',()=>{
  assert.match(knotenText('foyer','tsch_anfang','tsch'),/Ich bin Pjotr Iljitsch Tschaikowski, der Komponist\./);
  assert.match(KATALOG.wissen.anfang.text,/Pjotr Iljitsch Tschaikowski/);assert.match(KATALOG.wissen.anfang.text,/Im Deutschen sagt man oft Peter/);
  assert.ok(!/Peter Tschaikowski/.test(alleOrte().map(([,o])=>zeilen(o)).join('\n')),'gesprochen heißt er Pjotr');
  assert.match(KATALOG.wissen.lebenslauf.text,/Pjotr Iljitsch Tschaikowski/);
});


/* ---- K23: Tasche und Hand ---- */
test('Das Notenblatt verlässt die Tasche beim Ablegen auf dem Pult (vor dem Summen); ohne Blatt in der Hand weist ein Satz auf die Tasche',()=>{
  const p=pultSoll();assert.equal(p.mit,'notenblatt');assert.equal(p.nimmt,true);
  const z=imZimmer({tsch_blatt1:true,'kennt:walzer':true});
  const g=WELT.ausloesen(z,RAEUME,'notenpult',undefined,()=>0,HAND_SAETZE);
  assert.equal(g.art,'gesperrt');assert.equal(g.hatGegenstand,true);assert.match(g.lines[0],/Tasche/);assert.ok(z.tasche.includes('notenblatt'),'nichts von selbst');
  WELT.nimm(z,'notenblatt');const r=WELT.ausloesen(z,RAEUME,'notenpult');
  assert.equal(r.art,'raetsel');assert.equal(r.abgelegt,'notenblatt');assert.ok(!z.tasche.includes('notenblatt'));assert.equal(z.hand,null);
  assert.ok(!ZIEL(z),'Blatt 1 gilt erst nach der richtigen Antwort');
  assert.equal(WELT.benenne(z,RAEUME,'notenpult',KATALOG,'walzer').art,'richtig');assert.ok(z.blaetter.includes('b1'));
});
test('Der Schlüssel bleibt in der Tür zum Arbeitszimmer stecken; niemand braucht ihn danach',()=>{
  const t=ort('buero','tuer');assert.equal(t.nimmt,true);assert.equal(t.mit,'schluessel');
  const brauchen=alleOrte().filter(([,o])=>o.mit==='schluessel').map(([rid,o])=>rid+'.'+o.id);assert.deepEqual(brauchen,['buero.tuer']);
  const z=WELT.neu(RAEUME,START);for(const f of[...SZENE,'zehn_uhr'])z.flaggen[f]=true;z.raum='buero';z.tasche=['karte','schluessel'];
  WELT.nimm(z,'schluessel');const r=WELT.ausloesen(z,RAEUME,'tuer');assert.equal(r.raum,'arbeitszimmer');assert.deepEqual(z.tasche,['karte']);
  WELT.ausloesen(z,RAEUME,'treppe');assert.equal(WELT.ausloesen(z,RAEUME,'tuer').raum,'arbeitszimmer','die Tür bleibt offen');
  const h=t.hinweise;assert.ok(!/Hand/.test(h[0]+h[1]),'die Hand erst in Stufe 3');assert.match(h[2],/Hand/);assert.match(h[2],/Schublade/);
});
test('Hand-Sätze: freundlich, ohne Gegenstände zu nennen; die Erzählerin hat je einen Satz vor pip_da',()=>{
  assert.ok(HAND_SAETZE.passt.length>=3&&HAND_SAETZE.tasche.length>=2);
  for(const t of[...HAND_SAETZE.passt,...HAND_SAETZE.tasche]){assert.match(t,/^[EP]\|/);assert.ok(!/Schlüssel|Notenblatt|Stadtplan|dumm|falsch/.test(t),t)}
  for(const t of HAND_SAETZE.tasche)assert.match(t,/Tasche/);
  assert.equal(GEGENSTAENDE.karte.knopf,'karte','der Stadtplan hat einen eigenen Knopf');
});
test('Pip erklärt Tasche und Hand beim ersten Fund, einmal',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;z.raum='markt';z.tasche=['karte'];
  const a=WELT.ausloesen(z,RAEUME,'stand').lines;assert.ok(a.some(l=>/^P\|.*Tasche.*Hand|^P\|.*Hand.*Tasche/.test(l)),a.join(' | '));
  z.raum='buero';const b=WELT.ausloesen(z,RAEUME,'papierkorb').lines;assert.ok(!b.some(l=>/Hand/.test(l)),'beim zweiten Fund nicht noch einmal');
  const y=WELT.neu(RAEUME,START);for(const f of SZENE)y.flaggen[f]=true;y.raum='buero';y.tasche=['karte'];
  assert.ok(WELT.ausloesen(y,RAEUME,'papierkorb').lines.some(l=>/Hand/.test(l)),'auch wenn das Büro der erste Fund wäre');
});
test('Tasche und Notenblätter im Spiel: das abgelegte Blatt steht im Notizbuch beim Pult, mit Summen; der Stadtplan nicht in der Tasche',()=>{
  const z=imZimmer({tsch_blatt1:true});
  assert.deepEqual(WELT.taschenInhalt(z,GEGENSTAENDE,KOMBI,KATALOG).gegenstaende.map(g=>g.id),['schluessel','notenblatt']);
  assert.deepEqual(WELT.notenblaetter(z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE)[0].wo,{art:'tasche'});
  WELT.ausloesen(z,RAEUME,'notenpult','notenblatt');
  const b=WELT.notenblaetter(z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE)[0];
  assert.deepEqual(b.wo,{art:'pult',raum:'arbeitszimmer',ort:'notenpult'});assert.equal(b.summen,'walzer');assert.equal(b.melodie,'walzer');
});

test('Der Marsch hat eine Drehorgel-Fassung, und die Drehorgel spielt sie',()=>{
  assert.equal(KATALOG.melodien.marsch.klang.drehorgel,'audio/stuecke/marsch/marsch-drehorgel-1-16.mp3');da(KATALOG.melodien.marsch.klang.drehorgel);
  assert.equal(ort('markt','drehorgel').fassung,'drehorgel');
});

/* ---- K24c: Blatt 2, der Marsch ---- */
const nachBlatt1=(f={})=>{const z=imZimmer({tsch_blatt1:true,'kennt:walzer':true,blatt1_benannt:true,...f});z.tasche=['karte'];z.blaetter=['b1'];z.flaggen['abgelegt:arbeitszimmer.notenpult']=true;return z};
test('Katalog: der Marsch hat vier Takte (Takt 3 und 4 wiederholen 1 und 2), Blatt 2 hat drei Stücke mit Takten',()=>{
  const n=KATALOG.melodien.marsch.noten;assert.equal(n.length,14);assert.deepEqual(n.slice(7),n.slice(0,7));
  const k=KOMBI.find(x=>x.id==='b2');
  assert.deepEqual(k.stuecke,[{gegenstand:'blatt2_a',takte:[1,1],schluessel:true,taktangabe:true},{gegenstand:'blatt2_b',takte:[2,3]},{gegenstand:'blatt2_c',takte:[4,4],schluss:true}]);
  assert.equal(k.ergibt,'notenblatt2');assert.equal(k.flagge,'blatt2_ganz');assert.equal(k.melodie,'marsch');
  const z=WELT.neu(RAEUME,START),noten=id=>WELT.gegenstand(z,GEGENSTAENDE,KOMBI,KATALOG,id).noten.noten.map(x=>x[0]);
  assert.deepEqual(noten('blatt2_a'),['d5','d5','e5','e5']);assert.deepEqual(noten('blatt2_b'),['f#5','d5','e5','d5','d5','e5','e5']);assert.deepEqual(noten('blatt2_c'),['f#5','d5','e5']);
});
test('Auslöser: nach Blatt 1 beginnt Tschaikowskis Gespräch mit der Richtung für Blatt 2 (auch beim Betreten); vorher sind die Fundorte von Blatt 2 verborgen',()=>{
  const z=nachBlatt1();
  for(const[rid,id]of[['buchladen','buch'],['arbeitszimmer','album'],['theater_aussen','plakat2']])assert.equal(WELT.sichtbar(z,ort(rid,id)),false,id);
  assert.equal(WELT.eintritt(z,RAEUME),'tsch');
  const r=WELT.ausloesen(z,RAEUME,'tsch');assert.equal(r.knoten,'blatt2');
  assert.match(ort('arbeitszimmer','tsch').knoten.blatt2.lines.join(' '),/Anfang der Geschichte/);
  WELT.waehle(z,RAEUME,'tsch','blatt2',0);assert.equal(z.flaggen.blatt2_suche,true);assert.equal(WELT.eintritt(z,RAEUME),null);
  for(const[rid,id]of[['buchladen','buch'],['arbeitszimmer','album'],['theater_aussen','plakat2']])assert.equal(WELT.sichtbar(z,ort(rid,id)),true,id);
  assert.equal(WELT.sichtbar(z,ort('arbeitszimmer','notenpult2')),true);assert.equal(WELT.sichtbar(z,ort('arbeitszimmer','notenpult')),false);
});
test('Stück A: der Buchhändler erzählt die Geschichte (Marie, Clara, Droßelmeier, Mitternacht); erst dann gibt das Buch das Lesezeichen für vier Bilder in der richtigen Reihenfolge',()=>{
  const b=ort('buchladen','buchhaendler'),g=b.knoten.geschichte1.lines.join(' ')+' '+b.knoten.geschichte2.lines.join(' ');
  for(const w of['Weihnachtsabend','Droßelmeier','Marie','Clara','Mitternacht','Mäusekönig','Prinz','verschneiten'])assert.ok(g.includes(w),w);
  assert.ok(b.knoten.hoffmann.optionen.some(a=>a.weiter==='geschichte1'&&(a.braucht||[]).includes('blatt2_suche')));
  const o=ort('buchladen','buch');assert.deepEqual(o.braucht,['gelernt:handlung1']);assert.equal(o.gibt,'blatt2_a');
  assert.deepEqual(o.raetsel.karten.map(k=>k.id),['g_bescherung','g_nussknacker','g_mitternacht','g_prinz']);
  const z=nachBlatt1({blatt2_suche:true});z.raum='buchladen';
  assert.equal(WELT.ausloesen(z,RAEUME,'buch').art,'gesperrt');WELT.gelesen(z,'handlung1');
  assert.equal(WELT.lege(z,RAEUME,'buch',['g_nussknacker','g_bescherung','g_mitternacht','g_prinz']).art,'falsch');
  z.tasche.push('blatt2_c');const r=WELT.lege(z,RAEUME,'buch',['g_bescherung','g_nussknacker','g_mitternacht','g_prinz']);
  assert.equal(r.art,'richtig');assert.ok(z.tasche.includes('blatt2_a'));assert.ok(r.lines.some(l=>/zusammengehören/.test(l)),'das zweite Stück');
  assert.match(KATALOG.wissen.handlung1.text,/Marie/);assert.match(KATALOG.wissen.handlung1.text,/Clara/);
});
test('Stück B: Tschaikowskis Fotoalbum auf dem Klavier, braucht seinen Lebenslauf; vier Bilder seines Lebens',()=>{
  const o=ort('arbeitszimmer','album');assert.deepEqual(o.braucht,['gelernt:lebenslauf']);assert.equal(o.gibt,'blatt2_b');
  assert.deepEqual(o.raetsel.karten.map(k=>k.id),['l_wotkinsk','l_rubinstein','l_ballette','l_auftrag']);
  assert.ok(o.flaeche.some(([x1,y1,x2,y2])=>o.x>=x1&&o.x<=x2&&o.y>=y1&&o.y<=y2));assert.match(o.sperrgrund,/Komponist geworden/);
  const z=nachBlatt1({blatt2_suche:true});assert.equal(WELT.ausloesen(z,RAEUME,'album').art,'gesperrt');
  WELT.gelesen(z,'lebenslauf');assert.equal(WELT.lege(z,RAEUME,'album',['l_wotkinsk','l_rubinstein','l_ballette','l_auftrag']).art,'richtig');assert.ok(z.tasche.includes('blatt2_b'));
});
test('Stück C: das große Plakat nennt Titel, zwei Akte und den Komponisten und sagt, was ein Ballett ist; das lose Plakat fragt danach',()=>{
  const p=ort('theater_aussen','plakat').reaktionen[0].lines.join(' ');
  assert.match(p,/Der Nussknacker/);assert.match(p,/Ballett in zwei Akten/);assert.match(p,/Tschaikowski/);assert.match(p,/Geschichte, die getanzt wird/);
  const o=ort('theater_aussen','plakat2');assert.equal(o.gibt,'blatt2_c');assert.equal(o.raetsel.a.length,3);
  assert.equal(o.raetsel.a[0],'Der Nussknacker, Musik von Tschaikowski');assert.match(o.raetsel.why,/Plakat/);
});
test('Am Pult für Blatt 2: der Marsch, Vergleiche mit Walzer und Zuckerfee, Lernkern Schritte und Weihnachtsfeier',()=>{
  const p=ort('arbeitszimmer','notenpult2');
  assert.equal(p.raetsel.benennen,'marsch');assert.deepEqual(Object.keys(p.raetsel.vergleich).sort(),['walzer','zuckerfee']);
  assert.deepEqual([p.blatt,p.flagge,p.mit,p.nimmt],['b2','blatt2_benannt','notenblatt2',true]);assert.deepEqual(p.braucht,['tsch_blatt2']);
  assert.match(p.nach.join(' '),/eins, zwei, eins, zwei/);assert.match(p.nach.join(' '),/Weihnachtsfeier/);
  const z=nachBlatt1({blatt2_suche:true,blatt2_ganz:true,'kennt:marsch':true});z.tasche=['karte','notenblatt2'];
  assert.deepEqual(WELT.ausloesen(z,RAEUME,'notenpult2'),{art:'gespraech',ort:'tsch',knoten:'gefunden2',von:'notenpult2'});
  WELT.waehle(z,RAEUME,'tsch','gefunden2',0);assert.equal(z.flaggen.tsch_blatt2,true);
  WELT.nimm(z,'notenblatt2');assert.equal(WELT.ausloesen(z,RAEUME,'notenpult2').abgelegt,'notenblatt2');
  assert.equal(WELT.benenne(z,RAEUME,'notenpult2',KATALOG,'walzer').art,'falsch');
  assert.equal(WELT.benenne(z,RAEUME,'notenpult2',KATALOG,'marsch').art,'richtig');assert.ok(ZIEL_AKT1(z));
  const nb=WELT.notenblaetter(z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE);assert.deepEqual(nb.map(b=>[b.id,b.wo.art,b.benannt]),[['b1','pult',true],['b2','pult',true]],'beide Blätter liegen auf dem Pult');
});
test('Tschaikowski nimmt das zweite ganze Blatt im Zwischenknoten an; sein Rat kennt den Stand von Blatt 2',()=>{
  const f=ort('arbeitszimmer','tsch').knoten.fund;assert.equal(f.optionen.length,4);
  assert.ok(f.optionen.some(a=>a.weiter==='gefunden2'&&(a.braucht||[]).includes('blatt2_ganz')));
  const z=nachBlatt1({blatt2_suche:true});let r;for(let i=0;i<3;i++)r=WELT.ausloesen(z,RAEUME,'tsch').rat;
  assert.equal(r.reihe,'b2_suchen');
});
test('Suchläufe Blatt 2: jedes Stück ist nötig, die Reihenfolge der drei ist frei, Blatt 2 geht nicht vor Blatt 1',()=>{
  for(const[rid,id]of[['buchladen','buch'],['arbeitszimmer','album'],['theater_aussen','plakat2']])
    assert.equal(loesbarOhne(R=>{delete R[rid].orte.find(o=>o.id===id).gibt},'k24:ohne:'+id),false,'ohne '+id);
  const S=['blatt2_a','blatt2_b','blatt2_c'],R=ohneGespraeche(kopie(RAEUME));
  for(const s of S)assert.equal(lauf('k24:zuerst:'+s,R,KOMBI,z=>z.tasche.includes(s)&&S.filter(x=>x!==s).every(x=>!z.tasche.includes(x))).loesbar,true,s+' als erstes Stück');
  assert.equal(lauf('k24:vorB1',R,KOMBI,z=>S.some(x=>z.tasche.includes(x))&&!z.flaggen.blatt1_benannt).loesbar,false,'kein Stück von Blatt 2 vor Blatt 1');
});
test('Jede in den Daten genannte Bildkarte liegt als WebP im Projekt',()=>{
  const bilder=[];
  for(const[,o]of alleOrte())if(o.raetsel&&o.raetsel.karten)for(const k of o.raetsel.karten)if(k.bild)bilder.push(k.bild); // Klangstäbe haben kein Bild
  assert.equal(bilder.length,12,'acht Bildkarten zu Blatt 2, vier Kulissen in Akt 2');
  for(const b of bilder){
    da(b);
    const kopf=fs.readFileSync(path.join(wurzel,b)).subarray(0,12);
    assert.equal(kopf.toString('latin1',0,4)+kopf.toString('latin1',8,12),'RIFFWEBP','keine WebP-Datei: '+b);
  }
});
test('Bildkarten: Schwan und Schloss sind ohne Lesen den Balletten zuzuordnen, die Geschichte ordnet Bescherung vor Nussknacker',()=>{
  const h=ort('arbeitszimmer','album').hinweise[1];
  for(const w of['Schwan','Schloss','Schwanensee','Dornröschen'])assert.ok(h.includes(w),'Hinweisstufe 2 des Albums ohne '+w);
  const f=ort('buchladen','buch').raetsel.falsch[0];
  assert.ok(/Zuerst[^.]*Geschenke/.test(f)&&/Dann[^.]*Nussknacker/.test(f),'Falsch-Zeile ordnet Geschenke vor Nussknacker: '+f);
});

/* ---- K24d: Ende von Akt 1 ---- */
test('Ende von Akt 1: Tschaikowski fasst zusammen (Ballett, zwei Akte, Märchen, Musik), Notizbuch-Eintrag, Ausblick auf die Probe',()=>{
  const t=ort('arbeitszimmer','tsch'),e=t.knoten.ende1;
  assert.deepEqual(t.start[0],{wenn:['blatt2_benannt'],nicht:['akt1_ende'],knoten:'ende1'});
  const g=e.lines.join(' ');for(const w of['zwei Akten','Märchen','Musik','Probensaal'])assert.ok(g.includes(w),w);
  assert.equal(e.wissen,'akt1');assert.match(KATALOG.wissen.akt1.text,/Blumenwalzer/);assert.match(KATALOG.wissen.akt1.text,/Marsch/);
  assert.deepEqual(e.optionen.map(a=>a.setzt),[['akt1_ende']]);
  const z=nachBlatt1({blatt2_suche:true,blatt2_benannt:true,tsch_blatt2:true});z.blaetter=['b1','b2'];
  assert.equal(WELT.ausloesen(z,RAEUME,'tsch').knoten,'ende1');WELT.waehle(z,RAEUME,'tsch','ende1',0);assert.equal(z.flaggen.akt1_ende,true);
  assert.notEqual(WELT.ausloesen(z,RAEUME,'tsch').knoten,'ende1','danach wie gewohnt');
});
test('Die Tür zum Probensaal ist der Übergang: vor dem Ende von Akt 1 zu (mit Auskunft), danach führt sie hinein und meldet einmal akt_ende 1',()=>{
  const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;
  const vor=WELT.ausloesen(z,RAEUME,'probensaal',null);assert.equal(vor.art,'gesperrt');assert.match(vor.sperrgrund,/Probensaal/);assert.equal(vor.akt_ende,undefined);
  z.flaggen.akt1_ende=true;
  const r=WELT.ausloesen(z,RAEUME,'probensaal',null);
  assert.equal(r.art,'ausgang');assert.equal(r.raum,'probensaal');assert.equal(r.akt_ende,1);assert.match(r.lines.join(' '),/erste Akt ist geschafft/);
  z.raum='foyer';assert.equal(WELT.ausloesen(z,RAEUME,'probensaal',null).akt_ende,undefined,'nur beim ersten Mal');
});

/* ---- K26: Ganze Stücke nur im Finale, Orchester nur bei Proben, Klänge gehören an ihren Ort; Instrumente spielen ---- */
test('Katalog: gehoertAls ist die Fassung des Hören-Orts (Marsch Drehorgel, Walzer und Zuckerfee Spieluhr), ausschnitt (Rückfallklang) ist diese Fassung',()=>{
  assert.deepEqual(Object.fromEntries(Object.entries(KATALOG.melodien).filter(([id])=>AKT1_MELODIEN.includes(id)).map(([id,m])=>[id,m.gehoertAls])),{marsch:'drehorgel',walzer:'spieluhr',zuckerfee:'spieluhr'});
  for(const[id,m]of Object.entries(KATALOG.melodien).filter(([id])=>AKT1_MELODIEN.includes(id)))assert.equal(m.ausschnitt,m.klang[m.gehoertAls].replace(/^audio\//,'').replace(/\.mp3$/,''),id);
});
test('Akt 1: kein Ort spielt das Orchester, es gibt noch keine Probe; die Orchesterfassung bleibt im Katalog (für Proben und Tests)',()=>{
  for(const[rid,o]of akt1Orte()){
    assert.equal(o.probe,undefined,rid+'.'+o.id+': in Akt 1 gibt es keine Probe');
    if(o.art==='hoeren')assert.ok(o.fassung&&o.fassung!=='orchester',rid+'.'+o.id+': spielt '+(o.fassung||'orchester (Standard)'));
    assert.ok(!/-orchester-|fassung":"orchester/.test(JSON.stringify(o)),rid+'.'+o.id+' verweist auf eine Orchesterfassung');
  }
  for(const[id,m]of Object.entries(KATALOG.melodien)){assert.ok(m.klang.orchester,id+': Orchesterfassung fehlt im Katalog');da(m.klang.orchester)}
});
const alleFlaggen=()=>{const z=WELT.neu(RAEUME,START);
  for(const id of Object.keys(KATALOG.melodien)){z.flaggen['gehoert:'+id]=true;z.flaggen['kennt:'+id]=true}
  for(const id of Object.keys(KATALOG.instrumente))z.flaggen['instrument:'+id]=true;
  for(const[rid,o]of alleOrte())z.erledigt[rid+'.'+o.id]=true;
  return z};
test('Notizbuch: kein Eintrag liefert eine Fassung eines Orts (Orchester, Drehorgel, Spieluhr, Klavier); je Melodie nur Notenbild und Summen',()=>{
  const n=WELT.notizbuch(alleFlaggen(),KATALOG,RAEUME),alles=JSON.stringify(n);
  for(const f of['orchester','drehorgel','spieluhr','klavier'])assert.ok(!new RegExp('-'+f+'-').test(alles),'Fassung '+f+' im Notizbuch');
  for(const m of n.melodien){
    assert.equal(m.ausschnitt,undefined,m.id+': ohne ausschnitt zeigt die Ansicht keinen Anhören-Knopf');
    assert.equal('audio/'+m.summen+'.mp3',KATALOG.melodien[m.id].klang.summen,m.id);da('audio/'+m.summen+'.mp3');
  }
});
test('Notizbuch: die Flöte ist ein Melodieinstrument, Triangel und Tamburin tippen mit; erst gesammelt, und nur bei benannten Melodien',()=>{
  const z=alleFlaggen(),m=WELT.notizbuch(z,KATALOG,RAEUME).melodien[0];
  assert.deepEqual(m.spielbarMit,[{id:'glockenspiel',name:'Glockenspiel'},{id:'kontrabass',name:'Kontrabass'},{id:'floete',name:'Querflöte'}],'das Klavier zählt nicht, es bleibt bei Tschaikowski');
  assert.deepEqual(m.mittippenMit.map(i=>i.id),['triangel','tamburin','kleinetrommel']);
  delete z.flaggen['instrument:floete'];assert.deepEqual(WELT.notizbuch(z,KATALOG,RAEUME).melodien[0].spielbarMit.map(i=>i.id),['glockenspiel','kontrabass'],'ohne Flöte die übrigen');
  const f=KATALOG.instrumente.floete;assert.deepEqual([f.art,f.lage,f.umfang],['melodie',0,['c4','c7']]); // K28: Flöte wie notiert (Klangwerkstatt)da(f.bild);da(f.klang);
});
test('Klavier bei Tschaikowski: selbst spielen alle gehörten und benannten Melodien; Tschaikowskis Satz verrät kein Blatt; Spielen ändert nichts',()=>{
  const o=ort('arbeitszimmer','klavier');
  assert.equal(o.spielbar,'klavier');assert.equal(KATALOG.instrumente.klavier.ort,'arbeitszimmer.klavier');
  assert.deepEqual(Object.keys(o.spielsaetze).sort(),Object.keys(KATALOG.melodien).sort());
  for(const[m,l]of Object.entries(o.spielsaetze)){assert.equal(l.length,1,m);assert.match(l[0],/^T\|/);assert.ok(!/Blatt|Pult|Notenblatt/.test(l[0]),m+' verrät das Blatt: '+l[0])}
  const z=WELT.neu(RAEUME,START);z.raum='arbeitszimmer';z.flaggen['gehoert:walzer']=true;z.flaggen['kennt:walzer']=true;
  const vorher=JSON.stringify(z),r=WELT.spielen(z,RAEUME,'klavier',KATALOG);
  assert.deepEqual(r.melodien.map(m=>[m.id,m.name,m.takt]),[['walzer','Blumenwalzer','3/4']]);
  assert.equal(r.instrument,'klavier');assert.equal(JSON.stringify(z),vorher);
  assert.deepEqual(WELT.ausloesen(z,RAEUME,'klavier',null).lines,['T|Am Klavier spiele ich dir gern vor. Leg dein Notenblatt auf das Pult daneben!'],'die Reaktion bleibt');
});

/* ---- K27: Melodieinstrumente bekommt das Kind von Menschen: der Drehorgelspieler schenkt die Flöte ---- */
const amMarkt=(f={})=>{const z=WELT.neu(RAEUME,START);for(const n of SZENE)z.flaggen[n]=true;z.raum='markt';Object.assign(z.flaggen,f);return z};
test('Drehorgelspieler: erst nach dem Hören der Drehorgel bittet er ums Drehen; im Takt gedreht, schenkt er die Flöte, danach wieder wie immer',()=>{
  const s=ort('markt','spieler');
  assert.deepEqual(s.start[0],{wenn:['kennt:marsch'],nicht:['instrument:floete'],knoten:'bitte'});
  assert.equal(WELT.ausloesen(amMarkt(),RAEUME,'spieler').knoten,'hallo','vor dem Hören keine Bitte');
  const z=amMarkt({'gehoert:marsch':true,'kennt:marsch':true});
  assert.equal(WELT.ausloesen(z,RAEUME,'spieler').knoten,'bitte');
  const b=WELT.knoten(z,RAEUME,'spieler','bitte');assert.deepEqual(b.optionen.map(o=>o.text),['Ja, gern!','Später vielleicht.']);
  assert.equal(WELT.waehle(z,RAEUME,'spieler','bitte',1).weiter,'hallo','wer nicht will, kommt zu den übrigen Fragen');
  assert.equal(WELT.waehle(z,RAEUME,'spieler','bitte',0).weiter,'drehen');
  const d=WELT.knoten(z,RAEUME,'spieler','drehen');
  assert.deepEqual(d.takt,{melodie:'marsch',fassung:'drehorgel'});assert.match(d.lines.join(' '),/eins, zwei, eins, zwei/);
  assert.ok(!z.flaggen['instrument:floete']);
  assert.equal(WELT.waehle(z,RAEUME,'spieler','drehen',0).weiter,'geschenk');
  assert.equal(z.flaggen['instrument:floete'],true);
  const g=WELT.knoten(z,RAEUME,'spieler','geschenk');
  assert.equal(g.zeigt,'notizbuch:instrumente');assert.match(g.lines.join(' '),/Im Notizbuch kannst du damit deine Melodien spielen\./);assert.match(g.lines[0],/^D\|.*als Junge/);
  assert.deepEqual(WELT.notizbuch(z,KATALOG,RAEUME).melodien.find(m=>m.id==='marsch').spielbarMit,[{id:'floete',name:'Querflöte'}]);
  assert.equal(WELT.ausloesen(z,RAEUME,'spieler').knoten,'hallo','die Bitte kommt nur einmal');
});
test('Regel: kein Versteck schenkt ein Melodieinstrument; die Flöte kommt nur vom Drehorgelspieler',()=>{
  for(const[rid,o]of alleOrte())if(o.art==='versteck'&&o.lohn.art==='instrument')assert.equal(KATALOG.instrumente[o.lohn.id].art,'schlag',rid);
  const geber=alleOrte().filter(([,o])=>antworten(o).some(a=>(a.setzt||[]).includes('instrument:floete'))).map(([rid,o])=>rid+'.'+o.id);
  assert.deepEqual(geber,['markt.spieler']);
});
test('Suchlauf: die Flöte ist schon vor dem Fund am Marktstand zu haben; sie ändert die Lösbarkeit nicht',()=>{
  const R=ohneGespraeche(kopie(RAEUME),false);R.markt.orte=RAEUME.markt.orte.map(kopie);
  assert.equal(lauf('k27:floete_vor_stand',R,KOMBI,z=>z.flaggen['instrument:floete']===true&&!z.erledigt['markt.stand']).loesbar,true);
  const ohne=kopie(RAEUME);ohne.markt.orte.find(o=>o.id==='spieler').start.shift();
  assert.equal(lauf('k27:ohne_floete',ohne,KOMBI,ZIEL).loesbar,true,'ohne die Bitte bleibt das Spiel lösbar');
});

/* ---- K28 Etappe a: Akt 2, Räume und Auftakt ---- */
const nachAkt1=()=>{const z=WELT.neu(RAEUME,START);for(const f of[...SZENE,'akt1_ende','blatt1_benannt','blatt2_benannt','blatt2_suche','t_gruss','tsch_blatt1','tsch_blatt2','blatt_ganz','blatt2_ganz','zehn_uhr'])z.flaggen[f]=true;z.blaetter=['b1','b2'];return z};
test('Akt 2: fünf neue Räume, alle noch ohne Aufnahmen; zwei neue Stationen auf der Karte mit Wegen',()=>{
  for(const rid of AKT2){assert.equal(RAEUME[rid].fertig,false,rid);assert.ok(RAEUME[rid].massstab,rid)}
  assert.deepEqual(KARTE.stationen.suesswaren.einstieg,['suesswaren_aussen','strasse']);assert.deepEqual(KARTE.stationen.buehnenbau.einstieg,['buehnenbau_aussen','strasse']);
  for(const s of['suesswaren','buehnenbau'])assert.ok(WELT.karteWeg(KARTE,'markt',s),s+' ohne Weg');
  assert.equal(KARTE.raumStation.probensaal,'theater');
});
test('Akt 2: Laden und Werkstatt sind vor dem Auftrag des Dirigenten zu und sagen, wohin und wann; danach offen',()=>{
  for(const[rid,id]of[['suesswaren_aussen','tuer'],['buehnenbau_aussen','tor']]){
    const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;z.raum=rid;
    const r=WELT.ausloesen(z,RAEUME,id,null);assert.equal(r.art,'gesperrt',rid);assert.ok(r.sperrgrund.includes(ort(rid,id).fuehrt),rid);
    const y=nachAkt1();y.raum=rid;const u=WELT.klon(y);assert.equal(WELT.ausloesen(u,RAEUME,id,rid==='buehnenbau_aussen'?'requisiten':null).art==='ausgang',false,rid+': nicht schon mit dem Ende von Akt 1');
    y.flaggen.auftrag2=true;if(rid==='buehnenbau_aussen')y.tasche.push('requisiten'); // K28b: die Werkstatt öffnet mit den Requisiten der Händlerin
    assert.equal(WELT.ausloesen(y,RAEUME,id,rid==='buehnenbau_aussen'?'requisiten':null).art,'ausgang',rid)}
});
test('Auftakt: beim ersten Betreten probt das Orchester (Streicher, Probe), dann gibt der Dirigent den Auftrag und erklärt die drei Wortpaare',()=>{
  const z=nachAkt1();z.raum='foyer';WELT.ausloesen(z,RAEUME,'probensaal',null);
  assert.equal(z.raum,'probensaal');assert.equal(WELT.eintritt(z,RAEUME),'orchester');
  const o=ort('probensaal','orchester');assert.equal(o.fassung,'streicher');assert.ok(o.probe);assert.equal(o.nennt,true);
  const h=WELT.ausloesen(z,RAEUME,'orchester',null);assert.equal(h.art,'hoeren');assert.match(h.lines.join(' '),/Ouvertüre/);assert.ok(z.flaggen['kennt:ouverture']);
  assert.equal(WELT.eintritt(z,RAEUME),'dirigent_auftakt');
  const d=ort('probensaal','dirigent_auftakt');assert.equal(d.gefuehrt,true);
  let k='abbruch',schritte=0;
  while(k&&schritte++<10){const n=WELT.knoten(z,RAEUME,'dirigent_auftakt',k);if(n.wissen)WELT.gelesen(z,n.wissen);const a=WELT.waehle(z,RAEUME,'dirigent_auftakt',k,0);k=a.weiter}
  assert.ok(z.flaggen.auftrag2&&z.flaggen['gelernt:beschreiben']&&z.flaggen['gelernt:ouverture']);
  assert.equal(WELT.eintritt(z,RAEUME),null);
  assert.equal(WELT.ausloesen(z,RAEUME,'orchester',null).art,'pause','zwischen den Proben stimmen die Musiker');
  assert.match(KATALOG.wissen.ouverture.text,/Celli und die Kontrabässe/);
  assert.match(ort('probensaal','dirigent_auftakt').knoten.hell.lines.join(' '),/tiefsten Streicher Pause, die Celli und die Kontrabässe/,'der Dirigent begründet den hellen Klang');
});
test('Auftakt: die Frage nach der Ouvertüre hat drei Antworten, jede führt weiter, ohne Tadel',()=>{
  const n=ort('probensaal','dirigent_auftakt').knoten.frage;
  assert.equal(n.optionen.length,3);assert.ok(n.optionen.every(a=>a.weiter));
  assert.ok(!/falsch|nein/i.test(ort('probensaal','dirigent_auftakt').knoten.anders.lines.join(' ')));
});
test('Kinder der Tanzgruppe: Warja, Kolja und Sonja mit Bild und eigenem Sprecher; Sonja tanzt die Clara, Kolja träumt',()=>{
  const k={warja:'W',kolja:'N',sonja:'S'};
  for(const[id,sp]of Object.entries(k)){const o=ort('probensaal',id);assert.equal(o.figur,id);da('img/fig/'+id+'.webp');
    for(const n of Object.values(o.knoten))for(const l of n.lines)assert.ok(l.startsWith(sp+'|'),id+': '+l)}
  assert.match(zeilen(ort('probensaal','sonja')),/tanze die Clara/);assert.match(zeilen(ort('probensaal','kolja')),/geträumt/);
  assert.match(zeilen(ort('probensaal','warja')),/Tante hat den Süßwarenladen/);
});
test('Akt 2 beginnt nicht vor Akt 1: kein Ort im Probensaal, im Laden oder in der Werkstatt ist vor akt1_ende erreichbar',()=>{
  const l=lauf('k28:vorAkt2',RAEUME,KOMBI,z=>!z.flaggen.akt1_ende&&['probensaal','suesswaren','buehnenbau'].includes(z.raum));
  assert.equal(l.loesbar,false);
});

/* ---- K28 Etappe b: Blatt 3, die Ouvertüre ---- */
const imAkt2=(f={})=>{const z=nachAkt1();for(const n of['gehoert:ouverture','kennt:ouverture','gehoert:marsch','kennt:marsch','gehoert:walzer','kennt:walzer','auftrag2','gelernt:beschreiben','gelernt:ouverture','hat_gehoert'])z.flaggen[n]=true;Object.assign(z.flaggen,f);return z};
test('Blatt 3, Stück A: am Dirigentenpult zwei Durchgänge (leise und schnell, dann langsam und laut) mit Rückmeldung je Abweichung',()=>{
  const z=imAkt2();z.raum='probensaal';
  const d=WELT.dirigieren(z,RAEUME,'pult',KATALOG);assert.equal(d.fassung,'orchester');assert.equal(d.durchgaenge,2);da(d.klang);
  assert.equal(WELT.dirigiere(z,RAEUME,'pult',d.start).art,'noch','der Start passt nie');
  assert.match(WELT.dirigiere(z,RAEUME,'pult',{tempo:4,laut:4}).lines.join(' '),/Donnerwetter/);
  assert.equal(WELT.dirigiere(z,RAEUME,'pult',{tempo:4,laut:0}).art,'weiter');
  const r=WELT.dirigiere(z,RAEUME,'pult',{tempo:0,laut:4});assert.equal(r.art,'richtig');assert.equal(r.gibt,'blatt3_a');
});
test('Blatt 3, Stück B: Klangstäbe von tief nach hoch (Töne c6, e6, g6, c7 des Glockenspiels), danach schenkt die Händlerin das Glockenspiel',()=>{
  const o=ort('suesswaren','ladentisch');assert.deepEqual(o.raetsel.karten.map(k=>k.ton),['c6','e6','g6','c7']);
  for(const k of o.raetsel.karten)da(k.klang);
  assert.deepEqual(o.braucht,['gelernt:beschreiben']);
  const z=imAkt2();z.raum='suesswaren';
  assert.equal(WELT.lege(z,RAEUME,'ladentisch',['stab_c7','stab_g6','stab_e6','stab_c6']).art,'falsch');
  const r=WELT.lege(z,RAEUME,'ladentisch',['stab_c6','stab_e6','stab_g6','stab_c7']);assert.equal(r.art,'richtig');assert.equal(r.gibt,'blatt3_b');
  assert.equal(WELT.ausloesen(z,RAEUME,'haendlerin').knoten,'glocken');
  assert.equal(WELT.waehle(z,RAEUME,'haendlerin','glocken',0).weiter,'glocken2');assert.ok(z.flaggen['instrument:glockenspiel']);
  assert.equal(WELT.knoten(z,RAEUME,'haendlerin','glocken2').zeigt,'notizbuch:instrumente');
  assert.equal(WELT.ausloesen(z,RAEUME,'haendlerin').knoten,'hallo','das Geschenk kommt nur einmal');
  const g=KATALOG.instrumente.glockenspiel;assert.deepEqual([g.art,g.lage],['melodie',1]);
});
test('Blatt 3, Stück C: Botengang mit den Requisiten (Hand, Tor nimmt sie), dann die Beschreibungsfrage beim Bühnenbauer',()=>{
  const z=imAkt2();z.raum='suesswaren';
  const h=WELT.knoten(z,RAEUME,'haendlerin','hallo');assert.ok(h.optionen.some(a=>a.text==='Brauchen Sie Hilfe?'));
  const i=WELT.knoten(z,RAEUME,'haendlerin','hilfe').optionen.find(a=>/Mach ich/.test(a.text)).i;WELT.waehle(z,RAEUME,'haendlerin','hilfe',i);
  assert.ok(z.tasche.includes('requisiten'));
  z.raum='buehnenbau_aussen';
  assert.equal(WELT.ausloesen(z,RAEUME,'tor',null).art,'gesperrt','ohne die Requisiten in der Hand bleibt das Tor zu');
  const r=WELT.ausloesen(z,RAEUME,'tor','requisiten');assert.equal(r.art,'ausgang');assert.equal(r.abgelegt,'requisiten');assert.ok(!z.tasche.includes('requisiten'));
  const b=ort('buehnenbau','buehnenbauer').knoten.brummen;
  assert.deepEqual(b.vorspiel,{instrument:'kontrabass',melodie:'walzer'});
  const rich=b.optionen.find(a=>a.gibt==='blatt3_c');assert.equal(rich.text,'Tief und langsam');
  assert.ok(b.optionen.filter(a=>!a.gibt).every(a=>a.weiter==='nochmal'),'eine andere Antwort führt freundlich zurück');
  assert.equal(KATALOG.instrumente.kontrabass.gross,true);
});
test('Blatt 3: drei Stücke ergeben das Notenblatt, Tschaikowski erkennt es sofort (start), das Pult fragt nach der Ouvertüre',()=>{
  const t=ort('arbeitszimmer','tsch');
  const s=t.start.findIndex(e=>e.knoten==='gefunden3');assert.ok(s>=0);
  assert.deepEqual(t.start[s],{wenn:['blatt3_ganz'],nicht:['tsch_blatt3'],knoten:'gefunden3'});
  assert.ok(s<t.start.findIndex(e=>e.knoten==='wieder'),'vor der gewöhnlichen Begrüßung');
  const z=imAkt2();z.tasche=['blatt3_a','blatt3_b','blatt3_c'];z.raum='arbeitszimmer';
  WELT.zusammensetzen(z,KOMBI,'b3',WELT.loesung(KOMBI,'b3'));assert.ok(z.tasche.includes('notenblatt3')&&z.flaggen.blatt3_ganz);
  assert.equal(WELT.ausloesen(z,RAEUME,'tsch').knoten,'gefunden3');
  WELT.waehle(z,RAEUME,'tsch','gefunden3',0);assert.ok(z.flaggen.tsch_blatt3);
  const p=ort('arbeitszimmer','notenpult3');assert.equal(p.raetsel.benennen,'ouverture');assert.deepEqual(Object.keys(p.raetsel.vergleich).sort(),['marsch','walzer']);
  assert.match(p.nach.join(' '),/ganz am Anfang/);assert.match(p.nach.join(' '),/tiefen Streicher/);
  assert.equal(WELT.ausloesen(z,RAEUME,'notenpult3','notenblatt3').art,'raetsel');
  assert.equal(WELT.benenne(z,RAEUME,'notenpult3',KATALOG,'ouverture').art,'richtig');assert.ok(z.blaetter.includes('b3'));
});
test('Blatt 3: Tschaikowski rät mit losen Stücken, mit dem ganzen Blatt und am Pult; die start-Einträge sind eindeutig geordnet',()=>{
  const t=ort('arbeitszimmer','tsch'),ids=t.rat.reihen.map(r=>r.id);
  for(const id of['b3_nennen','b3_zeigen','b3_zusammen','b3_suchen'])assert.ok(ids.includes(id),id);
  assert.ok(ids.indexOf('b3_zusammen')<ids.indexOf('b3_suchen'));
  const knoten=t.start.map(e=>e.knoten);assert.equal(new Set(knoten).size,knoten.length,'jeder Startknoten einmal');
  assert.equal(t.start[t.start.length-1].knoten,'hallo');
});
test('Suchläufe Blatt 3: jedes Stück ist nötig, jedes kann als erstes kommen, Blatt 3 geht nicht vor Akt 2',()=>{
  const ziel=z=>z.blaetter.includes('b3');
  assert.equal(lauf('k28b:b3',RAEUME,KOMBI,ziel).loesbar,true);
  for(const[rid,id,feld]of[['probensaal','pult','gibt'],['suesswaren','ladentisch','gibt']]){const R=kopie(RAEUME);delete R[rid].orte.find(o=>o.id===id)[feld];assert.equal(lauf('k28b:ohne:'+id,R,KOMBI,ziel).loesbar,false,id)}
  const R=kopie(RAEUME);for(const a of R.buehnenbau.orte.find(o=>o.id==='buehnenbauer').knoten.brummen.optionen)delete a.gibt;assert.equal(lauf('k28b:ohne:brummen',R,KOMBI,ziel).loesbar,false,'brummen');
  const S=['blatt3_a','blatt3_b','blatt3_c'];
  for(const s of S)assert.equal(lauf('k28b:zuerst:'+s,RAEUME,KOMBI,z=>z.tasche.includes(s)&&S.filter(x=>x!==s).every(x=>!z.tasche.includes(x))).loesbar,true,s+' als erstes Stück');
  assert.equal(lauf('k28b:vorAkt2',RAEUME,KOMBI,z=>S.some(x=>z.tasche.includes(x))&&!z.flaggen.akt1_ende).loesbar,false);
});

/* ---- K28 Etappe c: die Katastrophe und Blatt 4, der Tanz der Rohrflöten ---- */
const nachBlatt3=(f={})=>{const z=imAkt2({blatt3_benannt:true,tsch_blatt3:true,blatt3_ganz:true,staebe_geordnet:true});z.blaetter.push('b3');Object.assign(z.flaggen,f);return z};
test('Katastrophe: nach Blatt 3 ist in der Werkstatt ein Seil gerissen; der Bühnenbauer erzählt die zweite Hälfte (Schluss vorsichtig)',()=>{
  const z=nachBlatt3();z.raum='buehnenbau';
  assert.equal(WELT.ausloesen(z,RAEUME,'buehnenbauer').knoten,'unglueck');
  const k=ort('buehnenbau','buehnenbauer').knoten;
  assert.match(k.unglueck.lines.join(' '),/Seil ist gerissen/);assert.equal(k.handlung2b.wissen,'handlung2');
  assert.match(k.handlung2b.lines.join(' '),/jede Aufführung/);assert.match(KATALOG.wissen.handlung2.text,/jede Aufführung zeigt das ein wenig anders/);
  assert.equal(WELT.sichtbar(z,ort('buehnenbau','kulissen')),false);assert.equal(WELT.sichtbar(z,ort('buehnenbau','stimmung')),true);
  const v=imAkt2();assert.equal(WELT.sichtbar(v,ort('buehnenbau','stimmung')),false,'vor Blatt 3 steht alles');
});
test('Katastrophe: Kulissen ordnen (vier Bildkarten in der Reihenfolge der Geschichte), dann die Stimmung zuordnen; Lohn Stück und Kontrabass',()=>{
  const o=ort('buehnenbau','modell_ordnen');assert.deepEqual(o.raetsel.karten.map(k=>k.id),['k_wald','k_schloss','k_fest','k_blumen']);
  for(const k of o.raetsel.karten)da(k.bild);
  const z=nachBlatt3({'gelernt:handlung2':true});z.raum='buehnenbau';
  assert.equal(WELT.ordneZu(z,RAEUME,'stimmung',{}).art,'gesperrt','erst ordnen');
  assert.equal(WELT.lege(z,RAEUME,'modell_ordnen',['k_wald','k_schloss','k_fest','k_blumen']).art,'richtig');
  const zu=WELT.zuordnung(z,RAEUME,'stimmung',()=>0);assert.equal(zu.paare.length,4);assert.ok(zu.paare.every(p=>p.vorspiel.instrument==='kontrabass'));
  assert.equal(WELT.ordneZu(z,RAEUME,'stimmung',{k_wald:'festlich',k_schloss:'zart',k_fest:'wirbelnd',k_blumen:'schwingend'}).art,'falsch');
  const r=WELT.ordneZu(z,RAEUME,'stimmung',{k_wald:'wirbelnd',k_schloss:'zart',k_fest:'festlich',k_blumen:'schwingend'});
  assert.equal(r.art,'richtig');assert.equal(r.gibt,'blatt4_a');assert.ok(z.flaggen.buehnenbild_steht);
  assert.equal(WELT.ausloesen(z,RAEUME,'buehnenbauer').knoten,'bass');
  assert.equal(WELT.waehle(z,RAEUME,'buehnenbauer','bass',0).weiter,'bass2');assert.ok(z.flaggen['instrument:kontrabass']);
  assert.equal(WELT.knoten(z,RAEUME,'buehnenbauer','bass2').zeigt,'notizbuch:instrumente');assert.match(zeilen(ort('buehnenbau','buehnenbauer')),/passt nie im Leben in die Tasche/);
  assert.ok(!/Süskind/.test(zeilen(ort('buehnenbau','buehnenbauer'))));
});
test('Blatt 4, Stück B: nach der Katastrophe proben die Flöten (Ortsfassung, nennt den Tanz der Rohrflöten), die Probe mit Bühnenbild spielt zwei Ausschnitte',()=>{
  const z=nachBlatt3({buehnenbild_steht:true,'gelernt:handlung2':true,kulissen_geordnet:true});z.raum='probensaal';
  assert.equal(WELT.eintritt(z,RAEUME),'floeten');
  const h=WELT.ausloesen(z,RAEUME,'floeten',null);assert.equal(h.art,'hoeren');assert.ok(z.flaggen['kennt:rohrfloeten']);assert.equal(ort('probensaal','floeten').fassung,'floeten');
  const p=ort('probensaal','probe2');assert.deepEqual(p.raetsel.klaenge.map(k=>k.fassung),['orchester','orchester']);
  for(const k of p.raetsel.klaenge)da(KATALOG.melodien[k.melodie].klang[k.fassung]);
  assert.equal(WELT.ausloesen(z,RAEUME,'probe2',null).art,'raetsel');assert.equal(WELT.geloest(z,RAEUME,'probe2').gibt,'blatt4_b');
});
test('Blatt 4, Stück C: die Händlerin erzählt von den Süßigkeiten der Tänze, in der Marzipanschachtel liegt das Stück',()=>{
  const z=nachBlatt3();z.raum='suesswaren';
  const n=WELT.knoten(z,RAEUME,'haendlerin','hallo');assert.ok(n.optionen.some(a=>/Süßes mit dem Ballett/.test(a.text)));
  const t=ort('suesswaren','haendlerin').knoten.taenze;assert.match(t.lines.join(' '),/in vielen Aufführungen Marzipan/);
  const s=ort('suesswaren','schachtel');assert.equal(s.raetsel.a[0],'Marzipan');assert.deepEqual(s.braucht,['gelernt:suessigkeiten']);
  const v=imAkt2();v.raum='suesswaren';assert.equal(WELT.ausloesen(v,RAEUME,'schachtel',null).art,'unsichtbar','vor Blatt 3 nicht da');
});
test('Blatt 4: Rohrflöten im Katalog (Takte 3 bis 6, eine Oktave tiefer notiert), Notenpult, Tschaikowski erkennt das Blatt, Lernkern',()=>{
  const m=KATALOG.melodien.rohrfloeten;assert.equal(m.takt,'2/2');assert.equal(m.noten.length,19);for(const f of Object.values(m.klang))da(f);
  const p=ort('arbeitszimmer','notenpult4');assert.equal(p.raetsel.benennen,'rohrfloeten');assert.match(p.nach.join(' '),/Drei Flöten/);assert.match(p.nach.join(' '),/hell und hüpfend/);
  const t=ort('arbeitszimmer','tsch');const i=t.start.findIndex(e=>e.knoten==='gefunden4');assert.deepEqual(t.start[i],{wenn:['blatt4_ganz'],nicht:['tsch_blatt4'],knoten:'gefunden4'});
  for(const id of['b4_nennen','b4_zeigen','b4_zusammen','unglueck','b4_suchen'])assert.ok(t.rat.reihen.some(r=>r.id===id),id);
  const z=nachBlatt3({tsch_blatt4:true,'kennt:rohrfloeten':true,'gehoert:rohrfloeten':true});z.tasche.push('notenblatt4');z.raum='arbeitszimmer';
  assert.equal(WELT.ausloesen(z,RAEUME,'notenpult4','notenblatt4').art,'raetsel');assert.equal(WELT.benenne(z,RAEUME,'notenpult4',KATALOG,'rohrfloeten').art,'richtig');
});
test('Suchläufe Blatt 4: jedes Stück nötig, Reihenfolge frei, kein Stück vor der Katastrophe, das Kulissenrätsel vor dem Bühnenbild',()=>{
  const ziel=z=>z.blaetter.includes('b4');
  assert.equal(lauf('k28c:b4',RAEUME,KOMBI,ziel).loesbar,true);
  for(const[rid,id]of[['buehnenbau','stimmung'],['probensaal','probe2'],['suesswaren','schachtel']]){const R=kopie(RAEUME);delete R[rid].orte.find(o=>o.id===id).gibt;assert.equal(lauf('k28c:ohne:'+id,R,KOMBI,ziel).loesbar,false,id)}
  const S=['blatt4_a','blatt4_b','blatt4_c'];
  for(const s of S)if(s!=='blatt4_b')assert.equal(lauf('k28c:zuerst:'+s,RAEUME,KOMBI,z=>z.tasche.includes(s)&&S.filter(x=>x!==s).every(x=>!z.tasche.includes(x))).loesbar,true,s+' als erstes Stück');
  assert.equal(lauf('k28c:vorKatastrophe',RAEUME,KOMBI,z=>S.some(x=>z.tasche.includes(x))&&!z.flaggen.blatt3_benannt).loesbar,false);
  assert.equal(lauf('k28c:bVorBild',RAEUME,KOMBI,z=>z.tasche.includes('blatt4_b')&&!z.flaggen.buehnenbild_steht).loesbar,false);
});

/* ---- K28 Etappe d: Ende von Akt 2 ---- */
test('Ende von Akt 2: mit vier Blättern fasst Tschaikowski zusammen, schickt zum Hafen und meldet akt_ende 2',()=>{
  const z=nachBlatt3({blatt4_benannt:true,tsch_blatt4:true,blatt4_ganz:true,buehnenbild_steht:true});z.blaetter.push('b4');z.raum='arbeitszimmer';
  assert.ok(ZIEL(z)&&ZIEL_AKT1(z));
  assert.equal(WELT.ausloesen(z,RAEUME,'tsch').knoten,'ende2');
  const n=ort('arbeitszimmer','tsch').knoten.ende2;assert.equal(n.wissen,'akt2');assert.match(n.lines.join(' '),/Hafen/);assert.match(n.lines.join(' '),/Paris/);
  const a=WELT.waehle(z,RAEUME,'tsch','ende2',0);assert.equal(a.akt_ende,2);assert.ok(z.flaggen.akt2_ende);
  assert.notEqual(WELT.ausloesen(z,RAEUME,'tsch').knoten,'ende2','danach wie gewohnt');
});
test('Ende von Akt 2: Hafen und Instrumentenbauer erscheinen auf der Karte, gesperrt mit Auskunft',()=>{
  const z=nachBlatt3();
  assert.ok(!WELT.stationen(z,KARTE).some(s=>['hafen','instrumentenbauer'].includes(s.id)),'vorher unsichtbar');
  z.flaggen.akt2_ende=true;
  const s=WELT.stationen(z,KARTE).filter(x=>['hafen','instrumentenbauer'].includes(x.id));
  assert.equal(s.length,2);assert.ok(s.every(x=>x.gesperrt&&x.lines.length));
  assert.equal(WELT.reise(z,RAEUME,KARTE,'hafen').gesperrt,true);
  for(const id of['hafen','instrumentenbauer'])assert.ok(WELT.karteWeg(KARTE,'markt',id),id+' ohne Weg');
});
test('Die Akte: Ziel je Akt, Akt 2 ist noch nicht freigegeben (der Ausschnitt endet nach Akt 1)',()=>{
  assert.deepEqual(AKTE.map(a=>[a.akt,a.freigegeben]),[[1,true],[2,false]]);
  assert.equal(AKTE[0].ziel,ZIEL_AKT1);assert.equal(AKTE[1].ziel,ZIEL);
  assert.equal(ort('foyer','probensaal').akt_ende,1,'die Tür in Akt 2 trägt das Ende von Akt 1');
});
test('Suchlauf Akt 2: vier Blätter sind erreichbar, ohne Sackgasse; kein Ort bleibt unerreicht',()=>{
  const r=hauptlauf();assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.nie,[]);
});
test('Alte Stände am Ende von Akt 1 (Rundbogentür schon als Ansehen-Ort angetippt) bekommen den Übergang in Akt 2',()=>{
  const alt={raum:'foyer',pos:[60,88],tasche:['karte'],blaetter:['b1','b2'],flaggen:{pip_da:true,hat_karte:true,akt1_ende:true,blatt1_benannt:true,blatt2_benannt:true},erledigt:{'foyer.probensaal':true},stufe:{}};
  const m=WELT.migriere(alt);assert.equal(m.erledigt['foyer.probensaal'],undefined);assert.equal(alt.erledigt['foyer.probensaal'],true,'migriere ändert den alten Stand nicht');
  assert.equal(WELT.ausloesen(m,RAEUME,'probensaal',null).akt_ende,1);
  const drin=WELT.migriere({...alt,flaggen:{...alt.flaggen,'gehoert:ouverture':true}});assert.equal(drin.erledigt['foyer.probensaal'],true,'wer schon im Probensaal war, behält den Stand');
});
test('ZIEL von Akt 2 braucht alle vier Blätter, ZIEL_AKT1 die ersten zwei',()=>{
  const z=WELT.neu(RAEUME,START);
  for(const[b,akt1,akt2]of[[['b1'],false,false],[['b1','b2'],true,false],[['b1','b2','b3'],true,false],[['b1','b2','b4'],true,false],[['b1','b2','b3','b4'],true,true]]){
    z.blaetter=b;assert.equal(ZIEL_AKT1(z),akt1,b.join());assert.equal(ZIEL(z),akt2,b.join())}
});

/* ---- K29 B1: Freigabe-Schnitt nach Akt 1 ---- */
test('Solange Akt 2 nicht freigegeben ist (die Rundbogentür führt nicht hinein), ist kein Ort eines Raums von Akt 2 auslösbar',()=>{
  const R=kopie(RAEUME);R.foyer.orte.find(o=>o.id==='probensaal').braucht=['akt2_freigegeben']; // die Ansicht tritt nicht ein
  const r=PRUEFUNG.loesbar(R,KOMBI,START,ZIEL_AKT1,{karte:KARTE,max:50000});
  assert.equal(r.loesbar,true,'Akt 1 bleibt lösbar');
  const akt2=AKT2.flatMap(rid=>RAEUME[rid].orte.map(o=>rid+'.'+o.id));
  assert.deepEqual(akt2.filter(k=>!r.nie.includes(k)),[],'auslösbar, obwohl Akt 2 nicht freigegeben ist');
  for(const id of['hafen','instrumentenbauer','suesswaren','buehnenbau'])assert.ok(KARTE.stationen[id].gesperrt||KARTE.stationen[id].braucht,id+' ist nicht gesperrt');
});
test('Ohne den Auftrag des Dirigenten ist kein Raum von Akt 2 außer dem Probensaal betretbar; Laden und Werkstatt sind auf der Karte gesperrt mit Auskunft',()=>{
  assert.ok(!hauptAlle().some(z=>!z.flaggen.auftrag2&&AKT2.filter(r=>r!=='probensaal').includes(z.raum)));
  for(const s of['suesswaren','buehnenbau']){assert.deepEqual(KARTE.stationen[s].braucht,['auftrag2'],s);assert.match(KARTE.stationen[s].sperrgrund,/^E\|/)}
  for(const[rid,id]of[['suesswaren_aussen','tuer'],['buehnenbau_aussen','tor']])assert.ok(ort(rid,id).braucht.includes('auftrag2'),rid+'.'+id);
  const z=nachAkt1();const s=WELT.reise(z,RAEUME,KARTE,'suesswaren');assert.equal(s.gesperrt,true);
  z.flaggen.auftrag2=true;assert.equal(WELT.reise(z,RAEUME,KARTE,'suesswaren').ok,true);
});

/* ---- K29 B3: Pips Hilfe kennt jeden Stand ---- */
const erreichbareRaeume=z=>{ // unabhängig von welt.js nachgespielt: Ausgänge antippen (mit passendem Gegenstand), über die Karte reisen
  const da=new Set([z.raum]),warte=[WELT.klon(z)];
  while(warte.length){const c=warte.pop();
    for(const o of RAEUME[c.raum].orte)if(o.art==='ausgang')for(const b of[null,...(o.mit&&c.tasche.includes(o.mit)?[o.mit]:[])]){
      const d=WELT.klon(c),r=WELT.ausloesen(d,RAEUME,o.id,b);
      const ziele=r.art==='ausgang'?[d]:r.art==='karte'?Object.keys(KARTE.stationen).map(s=>{const e=WELT.klon(c);return WELT.reise(e,RAEUME,KARTE,s).ok?e:null}).filter(Boolean):[];
      for(const e of ziele)if(!da.has(e.raum)){da.add(e.raum);warte.push(e)}}}
  return da};
test('Pips Hilfe: in keinem Zustand vor dem Ziel ist der Hinweis leer; ein Weg-Hinweis nennt einen erreichbaren Raum mit sichtbarem Ziel',()=>{
  for(const rid of Object.keys(RAEUME))assert.equal(RAEUME[rid].weiter.length,3,rid+' ohne weiter');
  let weg=0;
  for(const z of hauptAlle()){if(ZIEL(z))continue;
    const h=WELT.hinweis(WELT.klon(z),RAEUME,KOMBI,()=>0.5,null,KARTE);
    assert.ok(h&&h.text,'kein Hinweis in '+z.raum+' '+Object.keys(z.flaggen).join(','));
    if(h.weiter){weg++;
      assert.ok(erreichbareRaeume(z).has(h.weiter.raum),h.weiter.raum+' ist von '+z.raum+' aus nicht erreichbar');
      assert.ok(WELT.sichtbar(z,ort(h.weiter.raum,h.weiter.ort)),h.weiter.raum+'.'+h.weiter.ort+' ist nicht sichtbar')}}
  assert.ok(weg>1000,'der Weg-Hinweis wird geprüft ('+weg+')');
});
test('Pips Weg-Hinweis: drei Stufen, die erste sagt nur, dass es hier nichts mehr gibt; keine Stufe nennt eine Lösung',()=>{
  for(const[rid,r]of Object.entries(RAEUME)){assert.match(r.weiter[0],/Hier bist du fertig/);assert.match(r.weiter[1],/Ich glaube, es geht/,rid);
    assert.ok(!/\d|Schlüssel|Zahl|heißt/.test(r.weiter.join(' ')),rid)}
});
