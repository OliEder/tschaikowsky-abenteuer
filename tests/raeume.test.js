/* Raum-Tests: Grundlagen und Akt 1 bis K18 (aufgeteilt in K29, damit node --test die Dateien parallel ausführt; gemeinsame Hilfen in tests/raeume-hilfen.js) */
const{spaeterOrt,AKT4,RAUM_IDS,MELODIEN,test,assert,fs,path,PRUEFUNG,WELT,RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,LEER,PIP_WARTE,KARTE_DRINNEN,HAND_SAETZE,START,ZIEL,ZIEL_AKT1,AKTE,extra,laeufe,lauf,hauptlauf,hauptAlle,irgendwo,wurzel,da,alleOrte,AKT1,AKT2,akt1Orte,AKT1_MELODIEN,knoten,antworten,nieZugleich,ort,zeilen,kopie,HAUPTWEG_KNOTEN,ohneGespraeche,loesbarOhne,verstecke,SZENE,gespraech,abschluss,garantiert,SZENE_LEHRT,szeneSchluss,zeilenMitWissen,VORAUS,fehlerWissen,ZUSTAENDE,reihe,allesErkundet,knotenText,REGEL,skala,kind,MASSSTAB,HELD_BASIS,PIP_NAH,PIP_FERN,PIP_HOCH,TIPPKREIS,kastenKreis,figurenAm,pultSoll,imZimmer,TUEREN,nachBlatt1,alleFlaggen,amMarkt,nachAkt1,imAkt2,nachBlatt3,erreichbareRaeume,AKT3,AKT3_ALT,akt3Ort}=require('./raeume-hilfen.js');

test('Struktur der Räume, der Karte und des Katalogs ist in Ordnung',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(RAEUME,KOMBI,START,extra),[]);
});

test('Der Ausschnitt ist lösbar, ohne Sackgasse, jeder Ort erreichbar, alle Räume besucht',()=>{
  const r=hauptlauf();
  assert.equal(r.loesbar,true);
  assert.deepEqual(r.sackgassen,[]);
  assert.deepEqual(r.nie.filter(k=>!spaeterOrt(k)),[],'Akt 3 und Akt 4 haben eigene Suchläufe (tests/raeume-akt3.test.js, raeume-akt4.test.js)');
  assert.deepEqual(r.raeume.sort(),Object.keys(RAEUME).filter(rid=>!AKT3.includes(rid)&&!AKT4.includes(rid)).sort());
  assert.ok(r.zustaende<50000,'Zustände: '+r.zustaende); // 50000 ist die Grenze von loesbar; die engere Grenze steht weiter unten
});

test('Die kennt:-Antworten sind im Suchlauf erreichbar, jede Melodie lässt sich benennen',()=>{
  const ids=Object.keys(MELODIEN);
  assert.equal(irgendwo(z=>ids.every(id=>z.flaggen['kennt:'+id]===true)),true,'nicht alle kennt:-Flaggen erreichbar'); // alle Namen lassen sich im selben Spiel nennen
});

test('Zu jeder Melodie gibt es genau einen Hören-Ort, der sie spielt und ihren Namen nennt (gehoert und kennt)',()=>{
  const hoeren=alleOrte().filter(([,o])=>o.art==='hoeren');
  for(const id of Object.keys(MELODIEN)){
    const h=hoeren.filter(([rid,o])=>o.melodie===id&&o.akt!==4&&rid!=='loge'); // Akt 4: Probe des ganzen Orchesters und Programm des Finales spielen dieselben Melodien noch einmal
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
  for(const m of Object.values(MELODIEN))da('audio/'+m.ausschnitt+'.mp3');
  for(const f of['pip','tsch','erz','koenig','buch','drehorgel'])da('img/fig/'+f+'.webp');
  for(const[,o]of alleOrte())if(o.figur)da('img/fig/'+o.figur+'.webp');
  da('img/karte.jpg');
});

test('Die Räume zeigen die neuen Bilder unter img/szenen',()=>{
  const bild={markt:'markt',buero:'buero',arbeitszimmer:'arbeitszimmer',buchladen:'buchladen',theater_aussen:'aussen-theater',plakatwand:'plakatwand',buchladen_aussen:'aussen-buchladen',foyer:'foyer',
    probebuehne:'probebuehne',kulissenlager:'kulissenlager',loge:'loge',ballettsaal:'ballettsaal',zuschauerraum:'zuschauerraum',orchestergraben:'orchestergraben',suesswaren_aussen:'aussen-suesswaren',suesswaren:'suesswaren',buehnenbau_aussen:'aussen-buehnenbau',buehnenbau:'buehnenbau',
    kaffeehaus_aussen:'aussen-kaffeehaus',kaffeehaus:'kaffeehaus',teestube:'teestube',hafen:'aussen-hafen',instrumentenbauer_aussen:'aussen-instrumentenbauer',instrumentenbauer:'instrumentenbauer'};
  assert.deepEqual(Object.keys(RAEUME).sort(),Object.keys(bild).sort());
  for(const[rid,n]of Object.entries(bild))assert.equal(RAEUME[rid].bild,'img/szenen/'+n+'.jpg');
});

test('Summen- und Ausschnitt-Dateien existieren und kommen aus der Klangwerkstatt (audio/stuecke)',()=>{
  for(const[id,m]of Object.entries(MELODIEN)){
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
  const aussen=['markt','theater_aussen','buchladen_aussen','suesswaren_aussen','buehnenbau_aussen','kaffeehaus_aussen','hafen','instrumentenbauer_aussen'];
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
  const hoeren=Object.entries(RAEUME).filter(([rid])=>rid!=='loge').flatMap(([,x])=>x.orte.filter(o=>o.art==='hoeren'&&o.akt!==4).map(o=>o.melodie));
  assert.deepEqual(hoeren.sort(),['arabisch','chinesisch','marsch','ouverture','rohrfloeten','spanisch','trepak','trepak','walzer','zuckerfee']); // K31: den Trepak spielen der Pianist und die Drehorgel
});

test('Tippstellen liegen mindestens 20 Einheiten auseinander',()=>{
  for(const[id,r]of Object.entries(RAEUME))r.orte.forEach((a,i)=>r.orte.slice(i+1).filter(b=>!nieZugleich(a,b)).forEach(b=>
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=20,id+': Beschriftungen von '+a.id+' und '+b.id+' überdecken sich (Abstand '+Math.hypot(a.x-b.x,a.y-b.y).toFixed(1)+')')));
});

/* ---- Nachbesserung nach der Prüfung (K12c) ---- */
test('Das Jahr 1892 steht nur am Kalender und im Wissen dazu (die Zahl des Schlosses wird nicht vorab verraten)',()=>{
  for(const[rid,o]of alleOrte()){
    if(rid==='buero'&&o.id==='kalender')continue;
    assert.ok(!zeilen(o).includes('1892'),rid+'.'+o.id+' nennt das Jahr 1892 vor dem Kalender');
  }
  for(const[id,w]of Object.entries(KATALOG.wissen))if(!['jahr1892','urauffuehrung'].includes(id))assert.ok(!w.text.includes('1892'),'Wissen '+id+' nennt 1892');
});

test('Die Lösung des Zahlenschlosses steht im Kalender und im Wissen dazu',()=>{
  const ans=ort('buero','schublade').raetsel.ans;
  assert.ok(zeilen(ort('buero','kalender')).includes(ans),'Kalendertext ohne '+ans);
  assert.ok(KATALOG.wissen.jahr1892.text.includes(ans),'Wissen jahr1892 ohne '+ans);
});

test('Die Anfänge der drei Melodien (erste drei Töne) sind paarweise verschieden',()=>{
  const anfang=Object.values(MELODIEN).map(m=>m.noten.slice(0,3).map(n=>n[0]).join(' '));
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

test('Gespräche: Wissen kommt einmal ganz, danach eine kurze Wiederholung in anderen Worten (nie ein Verweis aufs Notizbuch, nie „das weißt du schon“); keine Antwort trägt eine Merkflagge nicht gelernt (die Anfangsszene läuft nur einmal)',()=>{
  for(const[rid,o]of alleOrte().filter(([,o])=>o.art==='gespraech')){
    /* Ausnahme (18.12.2026, Grischa): Führt jede Antwort auf einen Wissensknoten nur mit nicht gelernt:<wissen> hin, kann der Knoten nie ein zweites Mal kommen; er braucht dann keinen Verweis. */
    const nurEinmal=kid=>{const n=o.knoten[kid],hin=antworten(o).filter(a=>a.weiter===kid);return!!n.wissen&&hin.length>0&&hin.every(a=>(a.nicht||[]).includes('gelernt:'+n.wissen))};
    for(const[kid,n]of Object.entries(o.knoten))for(const a of n.optionen)for(const f of (a.nicht||[]).filter(f=>f.startsWith('gelernt:')))assert.ok(a.weiter&&nurEinmal(a.weiter)&&f==='gelernt:'+o.knoten[a.weiter].wissen,rid+'.'+o.id+': '+a.text+' trägt nicht '+a.nicht);
    if(o.id==='tsch_anfang')continue;
    for(const[kid,n]of Object.entries(o.knoten))if(n.wissen){
      const w=rid+'.'+o.id+':'+kid;
      if(nurEinmal(kid)){assert.equal(n.verweis,undefined,w+': die Wahl ist nach dem Lesen weg, kein verweis nötig');continue}
      assert.ok(Array.isArray(n.verweis)&&n.verweis.length===1,w+' ohne verweis');
      assert.ok(!/Notizbuch|schon (erzählt|gesagt|gefragt|gehört|aufgeschrieben)|habe ich dir|weißt du (doch|schon)|kennst du .* schon/i.test(n.verweis[0]),w+': der Verweis sagt dem Kind, dass es etwas schon weiß: '+n.verweis[0]); // Durchsicht 19.12.2026: erledigte Fragen verschwinden, bei offenem Rätsel eine Nachfrage in anderen Worten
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

/* ---- Durchsicht 19.12.2026: keine Figur sagt dem Kind, dass es etwas schon weiß; Fachliches ---- */
test('Kein gesprochener Satz sagt dem Kind, dass es etwas schon weiß, schon gehört oder schon gesehen hat, oder schickt es ins Notizbuch (Ausnahme: Pips Hinweise im Rätsel des Mäusekönigs und am Kalender)',()=>{
  const SCHON=/schon (einmal |mal )?(gehört|erzählt|gesagt|gefragt|aufgeschrieben|besprochen|gesehen)|habe ich dir|hab ich dir|hast du dir (doch )?(schon )?aufgeschrieben|das weißt du|weißt du (doch|schon)|du kennst .{0,40} schon|kennst du .{0,40} schon[.!]|(steht|stehen|steht es|stehen sie) (schon |bestimmt )?(auch )?(in deinem|im) Notizbuch|(schau|sieh|frag|frag das) (in dein|im|das) Notizbuch|Notizbuch nach|hast du schon gehört: /i;
  const ausnahme=(rid,o)=>rid==='kulissenlager'||(rid==='buero'&&o.id==='kalender');
  const gefunden=[];
  const fehlerhaft=l=>l.split(/(?<=[.!?])\s+/).some(t=>!/\?$/.test(t)&&SCHON.test(t)); // eine Frage („Hast du die Melodie schon gehört?“) ist keine Feststellung
  for(const[rid,o]of alleOrte()){if(ausnahme(rid,o))continue;for(const l of WELT.zeilenVon(o))if(fehlerhaft(l))gefunden.push(rid+'.'+o.id+': '+l)}
  for(const k of KOMBI)for(const l of WELT.zeilenKombi(k))if(fehlerhaft(l))gefunden.push('KOMBI '+k.id+': '+l);
  assert.deepEqual(gefunden,[]);
});
test('Fachliches: Streicher und Bläser sind die Musiker (man bläst in Instrumente, nicht in Bläser); Iwanow zählt nach dem Trepak im Zweiertakt',()=>{
  const alles=alleOrte().map(([,o])=>zeilen(o)).join('\n')+'\n'+Object.values(KATALOG.wissen).map(w=>w.text).join('\n');
  assert.ok(!/Holz- und Blechbläser bläst man/.test(alles),'„Holz- und Blechbläser bläst man“');
  assert.match(zeilen(ort('orchestergraben','dirigent')),/bei den Holz- und Blechbläsern bläst man hinein/);
  assert.match(KATALOG.wissen.familien.text,/bei den Holz- und Blechbläsern bläst man hinein/);
  const auftakt=ort('ballettsaal','iwanow_auftakt').knoten.probe.lines[0];
  assert.equal(KATALOG.melodien.trepak.takt,'2/4');assert.match(auftakt,/Eins, zwei, eins, zwei, und hopp!/);assert.ok(!/drei/.test(auftakt),'der Trepak hat zwei Schläge: '+auftakt);
});

/* ---- Durchsicht 19.12.2026 (Entscheidung des Auftraggebers): Schleifen auflösen ---- */
const BEGRUESSUNG=(o,kid)=>{const start=new Set(o.start.map(e=>e.knoten));return start.has(kid)&&(kid===o.start[o.start.length-1].knoten||/^(hallo|wieder)/.test(kid))};
test('Gespräche (alle): Kein Schluss führt zur Begrüßung zurück; ein Gespräch, das beendet ist, ist beendet',()=>{
  let n=0;
  for(const[rid,o]of alleOrte().filter(([,o])=>o.art==='gespraech'))
    for(const[kid,k]of Object.entries(o.knoten))for(const a of k.optionen)if(a.weiter&&a.weiter!==kid){
      n++;assert.ok(!BEGRUESSUNG(o,a.weiter),rid+'.'+o.id+':'+kid+': „'+a.text+'“ führt zur Begrüßung '+a.weiter+' zurück (statt ende:true)')}
  assert.ok(n>100,'Antworten geprüft: '+n);
});
const MIT_ANREDE=['buchladen.buchhaendler','arbeitszimmer.tsch','ballettsaal.iwanow','orchestergraben.dirigent','suesswaren.haendlerin','buehnenbau.buehnenbauer','kaffeehaus.wirt','teestube.teedame','hafen.hafenarbeiter','instrumentenbauer.instrumentenbauer'];
test('Gespräche mit Rückkehr: Nach dem Schluss spricht das nächste Ansprechen eine kurze, neutrale Anrede statt der ersten Begrüßung; die Frage zuvor wird nicht noch einmal gestellt',()=>{
  const SCHON=/wieder|schon|Notizbuch|erzählt|weg gewesen|gehört|vorbeischau|Willkommen|Herein/i;
  for(const k of MIT_ANREDE){
    const[rid,id]=k.split('.'),o=ort(rid,id),z=WELT.neu(RAEUME,START);z.raum=rid;for(const f of(o.zeige||{}).wenn||[])z.flaggen[f]=true;
    const k0=WELT.ausloesen(z,RAEUME,id).knoten,n0=WELT.knoten(z,RAEUME,id,k0);
    let kid=k0,ende=false,tief=0;
    for(let i=0;i<12&&!ende;i++){
      const n=WELT.knoten(z,RAEUME,id,kid),daten=o.knoten[kid].optionen;if(n.wissen)WELT.gelesen(z,n.wissen); // die Ansicht meldet das Wissen nach der letzten Zeile
      const frage=n.optionen.find(x=>daten[x.i].weiter&&daten[x.i].weiter!==kid&&!BEGRUESSUNG(o,daten[x.i].weiter)),schluss=n.optionen.find(x=>daten[x.i].ende===true);
      const wahl=tief<2&&frage?frage:schluss||frage||n.optionen[0];tief++;
      const r=WELT.waehle(z,RAEUME,id,kid,wahl.i);assert.equal(r.ok,true,k);
      if(r.ende)ende=true;else kid=r.weiter}
    assert.ok(ende,k+': das Gespräch endet');
    const k1=WELT.ausloesen(z,RAEUME,id).knoten,n1=WELT.knoten(z,RAEUME,id,k1);
    assert.ok(k1!==k0||n1.wiederholt===true,k+': beim nächsten Ansprechen kommt nicht dieselbe Begrüßung');
    assert.notDeepEqual(n1.lines,n0.lines,k);
    assert.ok(!SCHON.test(n1.lines.join(' ')),k+': die Anrede behauptet nichts über das Kind: '+n1.lines.join(' '));
    assert.ok(n1.lines.join(' ').split(/\s+/).length<=14,k+': kurz: '+n1.lines.join(' '));
    assert.ok(n1.optionen.length>=1,k);
  }
});

test('Die Antwort „Ich habe Melodien gehört“ gibt es erst nach dem ersten Hören; jede Antwort, die eine Melodie benennt, braucht gehoert:<id>',()=>{
  const hoeren=alleOrte().filter(([rid,o])=>o.art==='hoeren'&&o.akt!==4&&rid!=='loge');
  assert.equal(hoeren.length,10);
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
  assert.deepEqual(Object.keys(f.eingaenge).sort(),['ballettsaal','buero','eingang','zuschauerraum']);
  for(const id of['buehne']){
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
test('Jeder Raum hat genau einen versteckten Nussknacker, die Belohnungen sind gemischt',()=>{
  for(const[rid,v]of verstecke()){
    assert.equal(v.length,1,rid+' braucht genau ein Versteck');
    assert.equal(v[0].cap,'Versteckter Nussknacker');
    assert.equal(v[0].id,'nuss');
  }
  const soll={foyer:['instrument','triangel'],markt:['wissen'],theater_aussen:['tipp'],buero:['wissen'],arbeitszimmer:['tipp'],buchladen_aussen:['instrument','tamburin'],buchladen:['wissen'],ballettsaal:['wissen'],zuschauerraum:['wissen'],orchestergraben:['instrument','kleinetrommel'],suesswaren_aussen:['wissen'],suesswaren:['tipp'],buehnenbau_aussen:['wissen'],buehnenbau:['wissen'],
    kaffeehaus_aussen:['wissen','cafe_dominique'],kaffeehaus:['instrument','becken'],teestube:['wissen','samowar'],hafen:['wissen','schiff'],instrumentenbauer_aussen:['wissen','harfe_saiten'],instrumentenbauer:['wissen','geigenholz'],probebuehne:['wissen','probebuehne'],kulissenlager:['wissen','lager']};
  assert.deepEqual(Object.keys(soll).sort(),RAUM_IDS.filter(r=>r!=='loge').sort()); // die Loge hat keinen Nussknacker
  for(const[rid,[art,id]]of Object.entries(soll)){
    const l=ort(rid,'nuss').lohn;
    assert.equal(l.art,art,rid);
    if(id)assert.equal(l.id,id,rid);
  }
});

test('Die Zahl der Nussknacker ist 22 (sieben in Akt 1, sieben in Akt 2, sechs in Akt 3, zwei in Akt 4), alle lassen sich in einem Spiel finden, und der Zähler stimmt',()=>{
  const z=WELT.neu(RAEUME,START);z.flaggen.pip_da=true; // im Foyer ist der Nussknacker erst nach der Anfangsszene sichtbar
  assert.deepEqual(WELT.nussknacker(z,RAEUME),{gefunden:0,gesamt:22});
  let n=0;
  for(const rid of RAUM_IDS.filter(r=>r!=='loge')){
    z.raum=rid;
    const r=WELT.ausloesen(z,RAEUME,'nuss');
    assert.equal(r.art,'versteck');assert.equal(r.wiederholt,false);
    if(r.wissen)WELT.gelesen(z,r.wissen);
    assert.equal(WELT.nussknacker(z,RAEUME).gefunden,++n);
    assert.deepEqual(WELT.ausloesen(z,RAEUME,'nuss'),{art:'unsichtbar'},rid+': danach ist er fort');assert.equal(WELT.sichtbar(z,ort(rid,'nuss')),false,rid);
  }
  assert.deepEqual(WELT.nussknacker(z,RAEUME),{gefunden:22,gesamt:22});
  const nb=WELT.notizbuch(z,KATALOG,RAEUME);
  assert.deepEqual(nb.instrumente.map(i=>i.id),['triangel','tamburin','kleinetrommel','becken'],'die Verstecke schenken nur Schlagwerk; das Klavier bleibt an seinem Ort');
  assert.deepEqual(nb.nussknacker,{gefunden:22,gesamt:22});
  assert.equal(nb.gelernt.filter(w=>w.tipp).length,3);
});

test('Jeder Nussknacker ist im Suchlauf erreichbar und nichts hängt von ihm ab (Akt 3: tests/raeume-akt3.test.js)',()=>{
  assert.deepEqual(hauptlauf().nie.filter(k=>!spaeterOrt(k)),[]);
  for(const rid of RAUM_IDS.filter(rid=>!AKT3.includes(rid)&&!AKT4.includes(rid))){
    const R=ohneGespraeche(kopie(RAEUME),AKT2.includes(rid));for(const r of Object.values(R))r.orte=r.orte.filter(o=>!(o.art==='versteck'&&r!==R[rid])); // Akt 2 erst nach dem Ende von Akt 1 (Tschaikowski)
    const l=lauf('nuss:'+rid,R,KOMBI,z=>z.flaggen['nuss:'+rid]===true);
    assert.equal(l.loesbar,true,'nuss:'+rid+' nicht erreichbar');
  }
});

test('Katalog: Instrumente mit Bild, die Tipps verraten keine Lösung, das Wissen der Verstecke ist belegt (Zusatz oder Tipp)',()=>{
  assert.deepEqual(Object.keys(KATALOG.instrumente),['triangel','tamburin','kleinetrommel','becken','glockenspiel','kontrabass','floete','harfe','celesta','klavier']);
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

test('B15: Kein Versteck hat Sätze für ein zweites Antippen; nach dem Fund ist der Nussknacker fort',()=>{
  for(const[rid,[o]]of verstecke())assert.equal(o.sonst,undefined,rid);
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
  assert.ok(zeilen(ort('buero','nuss')).includes('hier oben am Plakat'),'der Nussknacker sitzt am Plakat (der Satz nennt den Ort selbst)');
  assert.ok(zeilen(ort('foyer','nuss')).includes('über der Rundbogentür'));
  assert.ok(/Richter/.test(KATALOG.wissen.hoffmann_vielseitig.text));
  assert.ok(/Oper „Iolanta“/.test(KATALOG.wissen.iolanta.text)&&KATALOG.wissen.iolanta.zusatz===true);assert.ok(zeilen(ort('markt','nuss')).includes('Iolanta'),'der Fund am Markt lehrt das Zusatzwissen');assert.equal(KATALOG.wissen.striezelmarkt,undefined,'kein deutscher Christbaummarkt im Sankt Petersburg von 1892');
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
  for(const rid of Object.keys(RAEUME))if(rid!=='foyer'&&rid!=='orchestergraben'){const y=WELT.neu(RAEUME,START);y.raum=rid;assert.equal(WELT.eintritt(y,RAEUME),null,rid)}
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
  assert.equal(irgendwo(z=>z.raum!=='foyer'&&!z.flaggen.pip_da),false,'ein Raum außer dem Foyer ist ohne pip_da erreichbar');
});

test('Figuren im Raum: Tschaikowski im Foyer und im Arbeitszimmer, Buchhändler, Drehorgelspieler; die Drehorgel bleibt der Hören-Ort',()=>{
  const soll={'foyer.tsch_anfang':'tsch','arbeitszimmer.tsch':'tsch','buchladen.buchhaendler':'buch','probebuehne.tsch_buehne':'tsch','kulissenlager.koenig':'koenig',
    'orchestergraben.dirigent_auftakt':'dirigent','orchestergraben.dirigent':'dirigent','ballettsaal.warja':'warja','ballettsaal.kolja':'kolja','ballettsaal.sonja':'sonja','ballettsaal.kolja_bank':'kolja-bank','ballettsaal.ersatz_wirtssohn':'wirtssohn','ballettsaal.ersatz_teetochter':'teetochter','ballettsaal.ersatz_schiffsjunge':'schiffsjunge','kaffeehaus.wirtssohn':'wirtssohn','teestube.teetochter':'teetochter','hafen.schiffsjunge':'schiffsjunge',
    'suesswaren.haendlerin':'haendlerin','buehnenbau.buehnenbauer':'buehnenbauer',
    'ballettsaal.iwanow_auftakt':'iwanow','ballettsaal.iwanow':'iwanow','kaffeehaus.wirt':'wirt','teestube.teedame':'teedame','hafen.hafenarbeiter':'hafenarbeiter','instrumentenbauer.instrumentenbauer':'instrumentenbauer'};
  const spielen={'ballettsaal.korrepetitor':'korrepetitor','kaffeehaus.musiker':'musiker','hafen.matrose':'matrose'}; // K31: wer Musik macht, ist der Hören-Ort selbst
  const ist=Object.fromEntries(alleOrte().filter(([,o])=>o.figur).map(([rid,o])=>[rid+'.'+o.id,o.figur]));
  assert.deepEqual(ist,{...soll,...spielen});
  for(const k of Object.keys(soll)){const[rid,id]=k.split('.');assert.equal(ort(rid,id).art,'gespraech',k)}
  for(const k of Object.keys(spielen)){const[rid,id]=k.split('.');assert.equal(ort(rid,id).art,'hoeren',k)}
  assert.equal(ort('markt','drehorgel').art,'hoeren');assert.equal(ort('markt','drehorgel').figur,undefined);
  assert.equal(ort('markt','spieler').figur,undefined,'der Drehorgelspieler ist ins Marktbild gemalt (Welle 16)');assert.ok(ort('markt','spieler').flaeche,'er hat eine Tippfläche');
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
  assert.deepEqual(GEGENSTAENDE.karte,{name:'Stadtplan',e:'🗺️',bild:'img/gegenstaende/stadtplan.webp',knopf:'karte'});
  const k=alleOrte().filter(([,o])=>o.ziel==='karte');
  assert.deepEqual(k.map(([rid,o])=>rid+'.'+o.id).sort(),['buchladen_aussen.strasse','buehnenbau_aussen.strasse','hafen.wegweiser','instrumentenbauer_aussen.strasse','kaffeehaus_aussen.strasse','markt.wegweiser','suesswaren_aussen.strasse','theater_aussen.strasse']);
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
  /* Entscheidung 18.12.2026: Die Theaterfrage steht nur, solange der Tipp nicht gehört und das Schloss nicht offen ist; dafür stehen gelernt:tipp_gehilfe und geklaert:jahr1892 in Bedingungen (mehr Zustände im Suchlauf, gewollt) */
  for(const a of antworten(s))if(a.weiter===k[0])assert.deepEqual(a.nicht,['gelernt:tipp_gehilfe','geklaert:jahr1892']);
  assert.equal(k[1].verweis,undefined,'kein Verweis: Die Wahl ist nach dem Tipp weg');
  for(const[rid,o]of alleOrte()){ // der Tipp ist Hilfe: kein Ort des Hauptwegs verlangt ihn
    const bed=[...(o.braucht||[]),...((o.zeige||{}).wenn||[]),...((o.zeige||{}).nicht||[]),...(o.reaktionen||[]).filter(r=>!Array.isArray(r)).flatMap(r=>[...(r.wenn||[]),...(r.nicht||[])])];
    assert.ok(!bed.includes('gelernt:tipp_gehilfe'),rid+'.'+o.id);
  }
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

test('Die Zustandszahl des Suchlaufs ändert sich durch Pips Warten nicht (der Suchlauf kennt hinweis nicht)',()=>{
  assert.equal(hauptlauf().zustaende,ZUSTAENDE);
});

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

test('Hinweisreihen: Stufe 3 verweist auf einen anderen Ort oder Menschen und nennt nicht die Lösung',()=>{
  const s3=(rid,id)=>reihe(rid,id)[2];
  assert.ok(/Markt/.test(s3('buero','schublade'))&&!/Kalender|Wand|Jahr|\d/.test(reihe('buero','schublade').join(' ')),'Schublade: '+reihe('buero','schublade').join(' | '));
  assert.ok(/Drehorgel/.test(s3('markt','stand')),'Marktstand: der Drehorgelspieler hat etwas gesehen');
  assert.ok(!/rechts|Stand rechts/.test(s3('markt','stand')));
  assert.ok(/Büro nebenan/.test(s3('arbeitszimmer','notenpult')),'Notenpult: Verweis auf die Spieluhr im Büro, ohne sie zu nennen');
  assert.ok(/Christbaummarkt|Markt/.test(s3('foyer','buerotuer'))&&!/Stand|Notenblatt/.test(reihe('foyer','buerotuer').join(' ')),'Bürotür: Verweis auf den Markt, nicht auf die Lösung');
  assert.ok(!/Papierkorb|unten links/.test(reihe('buero','papierkorb').join(' ')),'Papierkorb nicht nennen');
  assert.ok(/Schublade/.test(s3('buero','tuer'))&&!/Leiste/.test(s3('buero','tuer')),'Bürotür: Verweis auf die Schublade');
  assert.ok(/Stadtplan/.test(s3('markt','wegweiser')));
  assert.ok(!/Papierkorb|unten links/.test(KOMBI[0].hinweise.join(' ')));
});

test('Hinweisreihen: der Drehorgelspieler hat das Blatt wirklich gesehen (Pips Verweis führt zu echter Hilfe)',()=>{
  const s=ort('markt','spieler'),k=Object.entries(s.knoten).find(([,n])=>/Blatt|Papier/.test(n.lines.join(' ')));
  assert.ok(k,'kein Knoten zum Blatt');
  assert.ok(antworten(s).some(a=>a.weiter===k[0]&&!a.braucht&&(a.nicht||[]).every(f=>f==='zehn_uhr')),'erreichbar, solange das Blatt vom Markt nicht gefunden ist');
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
  assert.match(KOMBI[0].hinweise[2],/^P\|Such das Stück mit dem geschwungenen Notenschlüssel/,'Stufe 3 zeigt aufs richtige Stück, ohne die Lösung zu legen');
});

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
  assert.deepEqual(lehrt.sort(),['gelernt:anfang','gelernt:christbaummarkt']);
  assert.deepEqual(Object.keys(m.flaggen).sort(),[...new Set([...a.flatMap(x=>x.setzt||[]),...lehrt,ort('markt','stand').flagge])].sort());
  assert.deepEqual(m.tasche,a.filter(x=>x.gibt).map(x=>x.gibt));
  assert.deepEqual(Object.keys(m.flaggen).sort(),[...SZENE,'gelernt:anfang','gelernt:christbaummarkt','zehn_uhr'].sort());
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
      if(c.raum!=='orchestergraben')assert.equal(WELT.eintritt(c,RAEUME),null,c.raum+': die Anfangsszene startet nicht noch einmal');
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
test('Anfangsszene: kein Durchlaufknoten bitte; den Knoten karte (Tschaikowski sagt zu und gibt den Stadtplan) erreicht nur die Antwort mit dem Stadtplan',()=>{
  const o=ort('foyer','tsch_anfang');
  assert.equal(o.knoten.bitte,undefined);
  assert.match(o.knoten.karte.lines[0],/^T\|/,'Tschaikowski spricht');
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
test('Anfangsszene: Tschaikowski war zuletzt auf dem Christbaummarkt, gibt den Stadtplan und nennt die Regel der Anlaufstelle; „Hör dich um“ entfällt',()=>{
  const o=ort('foyer','tsch_anfang'),alles=zeilen(o);
  assert.match(knotenText('foyer','tsch_anfang','weg'),/zuletzt.*Christbaummarkt/i,'wo er die Blätter zuletzt hatte');
  const k=knotenText('foyer','tsch_anfang','karte');
  assert.match(k,/Christbaummarkt/,'dort fängt die Suche an');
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
  assert.equal(tiefe.ende,8,'vor K18 7 Klicks; seit K32 (B12) einer mehr für die Pflichtfrage zum Mäusekönig: '+tiefe.ende);
});
test('Zehn-Uhr-Tor: die Bürotür ist beim Start zu, die Turmuhr schlägt beim Fund am Marktstand, danach ist sie offen',()=>{
  const t=ort('foyer','buerotuer');
  assert.match(t.sperrgrund,/^E\|Das Büro ist noch zugesperrt\. Die Verwaltung öffnet erst um zehn Uhr\.$/);
  assert.ok(WELT.zeilenVon(ort('markt','stand')).includes('E|Irgendwo schlägt die Turmuhr zehn.')); // seit der Durchsicht vom 19.12.2026 als letzter Eintrag in nachFund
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
  assert.match(ort('foyer','eingangstuer').hinweise[2],/Christbaummarkt/,'die erste Reihe im Foyer führt zum Markt');
  const st=ort('markt','stand'),s=[...st.lines,...st.nachFund.flatMap(e=>e.lines)],uhr=s.indexOf('E|Irgendwo schlägt die Turmuhr zehn.');
  for(const[i,l]of s.entries())if(/zehn Uhr/i.test(l))assert.ok(i>uhr,'zehn Uhr vor der Turmuhr: '+l);
});

/* ---- K32: Befunde aus dem Spielen von Version 15 ---- */
test('B13: Pip ist braun, die Tür zum Zuschauerraum blau-golden; kein Text nennt etwas Graues oder die Tür nur blau',()=>{
  assert.match(knotenText('foyer','tsch_anfang','stolpern'),/Kleines, Braunes/);
  const alle=zeilenMitWissen().map(z=>typeof z==='string'?z:JSON.stringify(z));
  assert.deepEqual(alle.filter(t=>/grau/i.test(t)&&!/graues Haar/.test(t)),[]);
  assert.deepEqual(alle.filter(t=>/blaue[n]? (Doppel)?[Tt]ür/.test(t)),[]);
  assert.match(ort('foyer','zuschauerraum').uebergang.join(' '),/blau-goldenen Tür/);
});
test('B12: In der Anfangsszene fragt das Kind gleich nach dem Mäusekönig (einziger Weg), erst dann gibt es den Stadtplan; die Frage kommt nicht wieder',()=>{
  const o=ort('foyer','tsch_anfang');
  assert.deepEqual(o.knoten.weg.optionen.map(a=>[a.text,a.weiter]),[['Der Mäusekönig?','koenig']]);
  assert.deepEqual(o.knoten.koenig.optionen.map(a=>[a.gibt,a.weiter]),[['karte','karte']]);
  assert.ok(!o.knoten.karte.optionen.some(a=>a.weiter==='koenig'),'nach dem Stadtplan nicht noch einmal');
  assert.deepEqual(antworten(o).filter(a=>a.weiter==='koenig').length,1);
});
test('B12: Um die ganze Geschichte gebeten, hat Tschaikowski keine Zeit (Probe, viel Arbeit) und schickt zum Buchhändler; erst wenn die Geschichte gesucht wird',()=>{
  const t=ort('arbeitszimmer','tsch'),a=t.knoten.auftrag.optionen.find(x=>x.weiter==='keine_zeit');
  assert.deepEqual(a.braucht,['blatt2_suche']);assert.equal(a.setzt,undefined);
  const n=t.knoten.keine_zeit;assert.match(n.lines.join(' '),/Probe.*Arbeit.*Buchhändler/s);assert.equal(n.wissen,undefined);
  assert.deepEqual(n.optionen.map(x=>x.ende),[true],'ein Schluss, keine Rückkehr zur Begrüßung');assert.ok(t.knoten.auftrag.optionen.length<=4);
});
test('B4 im Inhalt: von jedem Knoten jedes Gesprächs führen Antworten ohne Bedingung zu einem Abschied; knoten() lässt nie die letzte Antwort weg, so bleibt immer ein Ausweg',()=>{
  for(const[rid,o]of alleOrte())if(o.art==='gespraech')for(const k of Object.keys(o.knoten)){
    const da=new Set([k]),warte=[k];let raus=false;
    while(warte.length&&!raus){const n=o.knoten[warte.pop()];for(const a of n.optionen){if((a.braucht||[]).length||(a.nicht||[]).length)continue;if(a.ende)raus=true;else if(!da.has(a.weiter)){da.add(a.weiter);warte.push(a.weiter)}}}
    assert.ok(raus,rid+'.'+o.id+':'+k)}
});
test('B4 im Spiel: Bei Tschaikowski verschwindet „Wie sind Sie Komponist geworden?“, wenn Lebenslauf, Werke und Auftrag gehört sind; der Abschied bleibt',()=>{
  const z=nachBlatt1();z.raum='arbeitszimmer';z.flaggen.t_gruss=true;
  const frag=()=>WELT.knoten(z,RAEUME,'tsch','wieder').optionen.map(o=>o.text);
  assert.ok(frag().includes('Wie sind Sie Komponist geworden?'));
  for(const k of['leben','werke','auftrag']){const n=WELT.knoten(z,RAEUME,'tsch',k);if(n.wissen)WELT.gelesen(z,n.wissen);WELT.waehle(z,RAEUME,'tsch',k,n.optionen.at(-1).i)}
  WELT.waehle(z,RAEUME,'tsch','wieder',RAEUME.arbeitszimmer.orte.find(o=>o.id==='tsch').knoten.wieder.optionen.findIndex(a=>a.weiter==='leben'));
  assert.ok(!frag().includes('Wie sind Sie Komponist geworden?'),frag().join(' / '));assert.ok(frag().includes('Ich schaue mich noch um.'));
});
test('B8: jeder Nussknacker ist versteckt (WELT.versteckt) und hat keine Fläche; sonst ist kein Ort versteckt',()=>{
  const v=alleOrte().filter(([,o])=>WELT.versteckt(o)).map(([rid,o])=>rid+'.'+o.id);
  assert.deepEqual(v,alleOrte().filter(([,o])=>o.art==='versteck').map(([rid,o])=>rid+'.'+o.id));
  for(const[rid,o]of alleOrte())if(WELT.versteckt(o))assert.equal(o.flaeche,undefined,rid);
});
test('B14: Erzählt der Buchhändler die Geschichte (ab blatt2_suche), steht er hinter dem Tresen; vorher vorn im Laden',()=>{
  const o=ort('buchladen','buchhaendler'),z=WELT.neu(RAEUME,START);z.raum='buchladen';
  assert.deepEqual(WELT.figurLage(z,o),{x:54,y:88});
  z.flaggen.blatt2_suche=true;const l=WELT.figurLage(z,o);assert.deepEqual(l,{x:84,y:84,bis:71});
  assert.ok(l.x>61&&l.x<107,'zwischen den Enden des Tresens');
});

/* ---- K33b: Aufgabenbuch (B16) ---- */
const aufg=(z,opt)=>WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE,opt);
const AKTE_BIS2=AKTE.map(a=>a.akt>=3?{...a,freigegeben:false}:a),aufg2=(z,opt)=>WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE_BIS2,opt); // Stand von 0.17 bis 0.19: Akt 3 gesperrt, prüft die Sperre weiter
/* die Regel der Freigabe hängt nicht am heutigen Stand: Ausschnitt, in dem nur Akt 1 freigegeben ist */
const NUR_AKT1=AKTE.map(a=>({...a,freigegeben:a.akt===1})),aufg1=(z,opt)=>WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,NUR_AKT1,opt);
test('B16: Vor der Anfangsszene steht nichts im Aufgabenbuch; danach der Auftrag und die Suche nach dem ersten Notenblatt (0 von 2), sonst nichts',()=>{
  const z=WELT.neu(RAEUME,START);assert.deepEqual(aufg(z).haupt,[]);
  for(const f of SZENE)z.flaggen[f]=true;
  assert.deepEqual(aufg(z).haupt,[{id:'auftrag1',akt:1,text:'Hilf Tschaikowski, seine verschwundenen Notenblätter wiederzufinden.',ende:true,status:'offen'},
    {id:'b1_finden',akt:1,text:'Finde die Stücke des ersten Notenblatts.',teil:{hat:0,von:2},status:'offen'}]);
  z.tasche.push('blatt_a');assert.deepEqual(aufg(z).haupt[1].teil,{hat:1,von:2});
});
test('B16: Die Schritte eines Blatts kommen nacheinander dazu, Erledigtes bleibt stehen; benannt trägt das Blatt seinen Namen',()=>{
  const z=nachBlatt1(),H=aufg(z).haupt,b1=H.filter(a=>a.id.startsWith('b1_'));
  assert.deepEqual(b1.map(a=>[a.id,a.status]),[['b1_finden','erledigt'],['b1_zusammen','erledigt'],['b1_zeigen','erledigt'],['b1_benennen','erledigt']]);
  assert.deepEqual(b1.map(a=>a.text),['Finde die Stücke des Notenblatts „Blumenwalzer“.','Setze das Notenblatt „Blumenwalzer“ zusammen.','Zeig das Notenblatt „Blumenwalzer“ Tschaikowski.','Leg das Notenblatt „Blumenwalzer“ auf das Notenpult und finde heraus, wie das Stück heißt.']);
  assert.ok(!H.some(a=>a.id.startsWith('b2_')),'vom zweiten Blatt weiß das Kind noch nichts');
  z.flaggen.blatt2_suche=true;assert.deepEqual(aufg(z).haupt.filter(a=>a.id.startsWith('b2_')).map(a=>[a.text,a.teil]),[['Finde die Stücke des zweiten Notenblatts.',{hat:0,von:3}]]);
});
test('B16: Die alten offenen Fragen sind Aufgaben; der Katalog hat keine eigene Liste mehr',()=>{
  assert.deepEqual(KATALOG.fragen,[]);
  const z=nachBlatt1();z.flaggen['gelernt:jahr1892']=true;delete z.flaggen['geklaert:jahr1892'];
  assert.equal(aufg(z).haupt.find(a=>a.id==='schloss').status,'offen');z.flaggen['geklaert:jahr1892']=true;assert.equal(aufg(z).haupt.find(a=>a.id==='schloss').status,'erledigt');
  for(const e of KATALOG.aufgaben.haupt)if(e.text)assert.ok(!/\?$/.test(e.text)&&e.text.length<=90,e.id);
});
test('B16: Nicht freigegebene Akte tauchen nicht auf (Akt 2), mit entwurf:true schon',()=>{
  const z=imAkt2();assert.ok(!aufg1(z).haupt.some(a=>a.akt===2));assert.ok(aufg1(z,{entwurf:true}).haupt.some(a=>a.id==='auftrag2'));
  assert.deepEqual(Object.keys(aufg1(z).neben.nussknacker.je),['1']);assert.deepEqual(Object.keys(aufg1(z,{entwurf:true}).neben.nussknacker.je),['1','2','3','4']);assert.deepEqual(Object.keys(aufg2(z).neben.nussknacker.je),['1','2'],'Akt 3 ist (in dieser Prüfung) gesperrt');assert.deepEqual(Object.keys(WELT.aufgaben(z,RAEUME,KOMBI,KATALOG,AKTE.map(x=>x.akt>=4?{...x,freigegeben:false}:x)).neben.nussknacker.je),['1','2','3'],'Akt 3 ist freigegeben, Akt 4 (in dieser Prüfung) gesperrt');assert.deepEqual(Object.keys(aufg(z).neben.nussknacker.je),['1','2','3','4'],'seit 0.21.0-alpha auch Akt 4');
  assert.ok(aufg2(z).haupt.some(a=>a.id==='auftrag2'),'Akt 2 ist seit 0.17.0-alpha freigegeben');
});
test('B16: Nebenaufgaben zählen je Akt, was es gibt und was gefunden ist: Nussknacker mit Fundort, Instrumente, gehörte Stücke (Namen erst, wenn bekannt)',()=>{
  const z=WELT.neu(RAEUME,START),n=aufg2(z).neben; // Akt 1 und 2 (freigegeben)
  assert.deepEqual([n.nussknacker.je,n.instrumente.je,n.stuecke.je],[{1:{gefunden:0,vorhanden:7},2:{gefunden:0,vorhanden:7}},{1:{gefunden:0,vorhanden:3},2:{gefunden:0,vorhanden:3}},{1:{gefunden:0,vorhanden:3},2:{gefunden:0,vorhanden:2}}]);
  z.flaggen['nuss:markt']=true;z.flaggen['instrument:floete']=true;z.flaggen['gehoert:marsch']=true;
  const m=aufg2(z).neben;assert.deepEqual(m.nussknacker.liste,[{raum:'markt',fundort:'Christbaummarkt',akt:1}]);
  assert.deepEqual(m.instrumente.liste,[{id:'floete',name:'Querflöte',akt:1}]);assert.deepEqual(m.stuecke.liste,[{id:'marsch',name:null,akt:1}]);
  z.flaggen['kennt:marsch']=true;assert.equal(aufg2(z).neben.stuecke.liste[0].name,'Marsch');
});
test('B16: Fortschritt: gewichteter Anteil (Haupt 0,7, je Nebenaufgabe 0,1), 0 am Anfang, wächst mit jeder Aufgabe',()=>{
  const z=WELT.neu(RAEUME,START),a0=aufg1(z).fortschritt;assert.deepEqual([a0.anteil,a0.haupt],[0,{erledigt:0,gesamt:10}]);
  assert.deepEqual(a0.gewichte,{haupt:0.7,nussknacker:0.1,instrumente:0.1,stuecke:0.1});
  z.flaggen['nuss:markt']=true;assert.equal(aufg1(z).fortschritt.anteil,Math.round(0.1/7*1000)/1000);
  const y=nachBlatt1();assert.deepEqual(aufg1(y).fortschritt.haupt,{erledigt:4,gesamt:10});assert.equal(aufg1(y).fortschritt.anteil,0.28,'vier von zehn Hauptaufgaben, 0,7 mal 0,4');
  assert.equal(aufg2(WELT.neu(RAEUME,START)).fortschritt.haupt.gesamt,20,'mit Akt 2 (freigegeben) zwanzig Hauptaufgaben');
});
test('B16: Fortschritt ohne eine Nebenaufgabe (eine Welt ohne Nussknacker): der Teil fällt weg, die übrigen Gewichte teilen sich den Anteil',()=>{
  const R=kopie(RAEUME);for(const r of Object.values(R))r.orte=r.orte.filter(o=>o.art!=='versteck');
  const y=nachBlatt1(),a=WELT.aufgaben(y,R,KOMBI,KATALOG,NUR_AKT1),n=a.neben;
  assert.deepEqual([n.nussknacker.vorhanden,a.fortschritt.haupt],[0,{erledigt:4,gesamt:10}]);assert.ok(n.instrumente.vorhanden>0&&n.stuecke.vorhanden>0);
  assert.equal(a.fortschritt.anteil,Math.round((0.7*4/10+0.1*n.instrumente.gefunden/n.instrumente.vorhanden+0.1*n.stuecke.gefunden/n.stuecke.vorhanden)/0.9*1000)/1000);
});
test('B16 im Suchlauf: jede Hauptaufgabe wird erledigt, und jede außer dem Auftrag ist erledigt, sobald das Ziel ihres Akts gilt',()=>{
  const von=z=>aufg(z,{entwurf:true}).haupt,alle=aufg(WELT.neu(RAEUME,START),{entwurf:true,alle:true}).haupt.filter(a=>a.akt<=2); // der Hauptlauf hält am Ende von Akt 2; die Aufgaben von Akt 3 prüft tests/raeume-akt3.test.js
  assert.equal(alle.length,20);assert.deepEqual(PRUEFUNG.pruefeAufgabenLauf(hauptAlle(),von,AKTE,alle),[]);
  const R=kopie(RAEUME);
  assert.ok(PRUEFUNG.pruefeAufgabenLauf(hauptAlle(),z=>von(z).map(a=>a.id==='kulissen'?{...a,status:'offen'}:a),AKTE,alle).includes('Aufgabe kulissen: im Suchlauf nie erledigt'));
});
test('B16: Räume je Akt: jeder Raum gehört zu genau einem Akt',()=>{
  assert.deepEqual([...AKTE.flatMap(a=>a.raeume)].sort(),Object.keys(RAEUME).sort());
});

/* ---- Takte und Zählweisen (18.12.2026, Entscheidung des Auftraggebers: In einem Lehrmittel keine falschen Takte) ---- */
/* Taktarten, Zahl der Takte und Länge je Melodie (K43): echte Taktart der Partitur; zwei lange Fassungen derselben Takte, erzeugt von docs/medien-quellen/notenschrift/aus_musicxml.py --katalog */
const ECHT={marsch:'4/4',walzer:'3/4',zuckerfee:'2/4',ouverture:'2/4',trepak:'2/4',chinesisch:'4/4',arabisch:'3/8',spanisch:'3/4',schneeflocken:'3/4',rohrfloeten:'2/4'};
const achtelJeTakt=m=>{const[a,b]=m.takt.split('/').map(Number);return a*8/b};
const gleichZahl=(a,b)=>Math.abs(a-b)<1e-6;
test('Katalog: Die Notenwerte füllen ganze Takte der Taktart des Katalogs, in der vereinfachten Fassung wie im Original; keine Note läuft über einen Taktstrich; beide Fassungen decken dieselben Takte',()=>{
  for(const[id,m]of Object.entries(KATALOG.melodien)){
    const takt=achtelJeTakt(m),summen=[];
    for(const[name,noten]of[['noten',m.noten],['profi',m.profi.noten]]){
      let pos=0;const ueber=[];
      noten.forEach(([,d],i)=>{if((gleichZahl(pos%takt,takt)?0:pos%takt)+d>takt+1e-6)ueber.push(i);pos+=d});
      assert.ok(gleichZahl(pos/takt,Math.round(pos/takt)),id+'.'+name+': '+pos+' Achtel sind keine ganzen Takte zu '+m.takt);
      assert.deepEqual(ueber,[],id+'.'+name+': Noten über den Taktstrich');summen.push(pos)}
    assert.ok(gleichZahl(summen[0],summen[1]),id+': noten und profi.noten haben verschiedene Längen');
    assert.equal(m.takte[1]-m.takte[0]+1,Math.round(summen[0]/takt),id+': takte nennt die Zahl der Takte');
  }
});
test('Katalog: Die vereinfachte Fassung hat nur Achtel und länger (auch punktiert), das Original darf Sechzehntel, Triolen und punktierte Werte; Pausen heißen r',()=>{
  const EINFACH=[1,1.5,2,3,4,6,8],PROFI=[.25,.5,.75,1,1.5,2,3,4,6,8,1/3,2/3,4/3];
  for(const[id,m]of Object.entries(KATALOG.melodien)){
    for(const n of m.noten)assert.ok(EINFACH.some(d=>gleichZahl(d,n[1])),id+': vereinfacht mit Dauer '+n[1]);
    for(const n of m.profi.noten)assert.ok(PROFI.some(d=>gleichZahl(d,n[1])),id+': Original mit Dauer '+n[1]);
    for(const n of[...m.noten,...m.profi.noten]){assert.ok(n[0]==='r'||/^[a-g][#b]?\d$/.test(n[0]),id+': Ton '+n[0]);if(n[2]!==undefined)assert.match(n[2],/^[bs]{1,2}$/,id+': Zeichen')}
  }
  assert.ok(Object.values(KATALOG.melodien).some(m=>m.profi.noten.some(n=>gleichZahl(n[1],.5))),'das Original hat Sechzehntel');
  assert.ok(Object.values(KATALOG.melodien).some(m=>m.profi.noten.some(n=>gleichZahl(n[1],2/3))),'das Original hat Triolen');
  assert.ok(Object.values(KATALOG.melodien).some(m=>m.profi.noten.some(n=>gleichZahl(n[1],.75)||gleichZahl(n[1],1.5))),'das Original hat punktierte Werte');
});
test('Katalog: Jeder Ton der vereinfachten Fassung steht im Original an derselben Stelle im Takt (dieselbe Zählzeit, dieselbe Tonhöhe); nichts ist erfunden',()=>{
  const toene=noten=>{let p=0;const l=[];for(const n of noten){if(n[0]!=='r')l.push([Math.round(p*1e6)/1e6,n[0]]);p+=n[1]}return l};
  for(const[id,m]of Object.entries(KATALOG.melodien)){
    const orig=new Set(toene(m.profi.noten).map(x=>x.join('@')));
    for(const x of toene(m.noten))assert.ok(orig.has(x.join('@')),id+': Ton '+x[1]+' bei '+x[0]+' Achteln steht nicht in der Partitur');
    assert.ok(toene(m.noten).length>=toene(m.profi.noten).length/2,id+': die vereinfachte Fassung behält mehr als die Hälfte der Töne');
  }
});
test('Katalog: Form der langen Fassungen: takte, anfang (zwei bis vier Takte, höchstens die Zahl der Takte), tonart, höchstens 16 Takte, die Takte liegen in jeder Aufnahme des Stücks (Taktzeiten in zeiten.json)',()=>{
  const Z=JSON.parse(fs.readFileSync(path.join(__dirname,'../audio/stuecke/zeiten.json'),'utf8')).dateien;
  for(const[id,m]of Object.entries(KATALOG.melodien)){
    const n=m.takte[1]-m.takte[0]+1;
    assert.ok(n>=8&&n<=16,id+': '+n+' Takte');assert.ok(Number.isInteger(m.anfang)&&m.anfang>=2&&m.anfang<=Math.min(4,n),id+': anfang '+m.anfang);assert.ok(Number.isInteger(m.tonart),id+': tonart');
    for(const[f,pfad]of Object.entries(m.klang||{})){const e=Z[pfad.slice('audio/stuecke/'.length)];assert.ok(e,pfad+': Eintrag in zeiten.json');
      assert.ok(e.erster_takt<=m.takte[0]&&m.takte[1]<=e.letzter_takt,id+'.'+f+': Takte '+m.takte+' liegen nicht in '+e.erster_takt+' bis '+e.letzter_takt);
      for(const b of[m.takte[0],m.takte[1]])assert.ok(e.takte.some(t=>t[0]===b),id+'.'+f+': Taktzeit von Takt '+b)}
  }
});
/* ausserUmfang: gesetzt genau dort, wo ein Ton außerhalb des Umfangs eines Melodieinstruments liegt (nie mehr als eine Oktave daneben) */
test('Katalog: ausserUmfang steht genau bei den Melodien, deren Töne außerhalb des Umfangs eines Melodieinstruments liegen, und sonst nirgends',()=>{
  const mid=t=>{const m=t.match(/^([a-g])(#|b)?(\d)$/);return 12*(+m[3]+1)+{c:0,d:2,e:4,f:5,g:7,a:9,b:11}[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)};
  const soll=[];
  for(const[id,m]of Object.entries(KATALOG.melodien)){
    const h=[...m.noten,...m.profi.noten].filter(n=>n[0]!=='r').map(n=>mid(n[0]));
    const aus=Object.values(KATALOG.instrumente).filter(i=>i.art==='melodie').some(i=>h.some(x=>{const y=x+12*i.lage;return y<mid(i.umfang[0])||y>mid(i.umfang[1])}));
    if(aus)soll.push(id);
    assert.equal(m.ausserUmfang===true,aus,id+': ausserUmfang');
  }
  assert.deepEqual(soll.sort(),['chinesisch','rohrfloeten','walzer'],'Töne der Partitur außerhalb der Umfänge (jeweils höchstens eine Oktave daneben, geprüft von pruefeKatalog)');
});
test('Katalog: Die Notenblätter teilen die langen Fassungen in ganze Takte, die Zahl der Stücke je Blatt bleibt (2, 3, 3, 3, 3, 3, 2, 2); die Taktangabe im Satz des ersten Stücks ist die echte',()=>{
  assert.deepEqual(KOMBI.filter(k=>Array.isArray(k.stuecke)).map(k=>k.stuecke.length),[2,3,3,3,3,3,2,2]);
  const ZAEHLER={2:'Zwei',3:'Drei',4:'Vier'},NENNER={2:'einer Zwei',4:'einer Vier',8:'einer Acht'};
  for(const k of KOMBI.filter(k=>Array.isArray(k.stuecke))){
    const m=KATALOG.melodien[k.melodie],[a,b]=m.takt.split('/').map(Number),erstes=k.stuecke[0].gegenstand;
    assert.equal(k.stuecke.at(-1).takte[1],m.takte[1]-m.takte[0]+1,k.id+': die Stücke reichen bis zum letzten Takt');
    const satz=GEGENSTAENDE[erstes].ansehen.join(' ');
    assert.ok(satz.includes(ZAEHLER[a]+' über '+NENNER[b]),k.id+' ('+m.takt+'): '+satz);
    for(const f of Object.values(ZAEHLER))if(f!==ZAEHLER[a])assert.ok(!satz.includes(f+' über'),k.id+': falsche Taktangabe im Satz');
  }
});
test('Katalog: raeume/katalog.js passt zum Skript docs/medien-quellen/notenschrift/aus_musicxml.py --katalog (nur mit der Quelle der Klangwerkstatt und python3)',(t)=>{
  const q='/Users/oliver-marcuseder/craft-out/klangwerkstatt/klang/noten';
  if(!fs.existsSync(q))return t.skip('Quelle der Klangwerkstatt nicht da');
  const r=require('node:child_process').spawnSync('python3',['-I',path.join(__dirname,'..','docs/medien-quellen/notenschrift/aus_musicxml.py'),'--katalog','--pruefen'],{encoding:'utf8'});
  if(r.error)return t.skip('python3 nicht da');
  assert.equal(r.status,0,r.stdout+r.stderr);
});
/* Die echten Taktarten nach der Partitur (eigene Abschrift nach der Erstausgabe Jurgenson 1892, MusicXML der Klangwerkstatt klang/noten/<stück>-melodie.musicxml, <time>; zweite Quelle:
   die Taktangaben der Notentexte klang/stuecke/<stück>.json). Seit K43 (18.12.2026) stehen alle Stücke im Katalog in der Taktart und mit den Notenwerten der Partitur. */
test('Katalog: Die Taktart jeder Melodie ist die der Partitur',()=>{
  assert.deepEqual(Object.keys(ECHT).sort(),Object.keys(KATALOG.melodien).sort(),'jede Melodie hat einen Eintrag');
  const falsch=Object.entries(KATALOG.melodien).filter(([id,m])=>m.takt!==ECHT[id]).map(([id,m])=>id+': '+m.takt+' statt '+ECHT[id]);
  assert.deepEqual(falsch,[]);
});
test('Katalog: Die Taktart der Stücke, die schon stimmen, bleibt (Marsch 4/4, Walzer 3/4, Ouvertüre 2/4, Spanischer Tanz 3/4)',()=>{
  for(const[id,t]of Object.entries({marsch:'4/4',walzer:'3/4',ouverture:'2/4',spanisch:'3/4'}))assert.equal(KATALOG.melodien[id].takt,t,id);
});
test('Zählweisen: Kein Satz zählt den Marsch „eins, zwei, eins, zwei“; der Marsch steht im Viervierteltakt',()=>{
  const marsch=[...RAEUME.arbeitszimmer.orte.flatMap(o=>WELT.zeilenVon(o)),KATALOG.wissen.blatt2.text].filter(t=>/Marsch|marschier|Schritt/.test(t)&&/eins, zwei/i.test(t));
  assert.ok(marsch.length>=5,'zu wenige Marschzeilen: '+marsch.length);
  for(const t of marsch)assert.ok(/eins, zwei, drei, vier/i.test(t),t);
  assert.ok(!/eins, zwei, eins, zwei/i.test(KATALOG.wissen.blatt2.text));
});
