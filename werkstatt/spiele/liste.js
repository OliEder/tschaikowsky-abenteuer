"use strict";
/* Spielesammlung (werkstatt/spiele/): die Liste aller Aufgaben des Spiels, aus den Daten gebaut, nicht von Hand.
   Reine Funktionen, ohne Browser und ohne Seite: im Browser das Objekt SPIELE_LISTE, in Node module.exports (getestet in tests/werkstatt-spiele.test.js).
   Eine Aufgabe ist alles, was das Kind im Spiel lösen oder spielen kann: jedes Rätsel an einem Ort, das Notenblatt zusammensetzen, das Notenspiel je Instrument
   (und Stufe), das Ende eines Akts samt Tafel und Abspann, das Finale in der Loge. Dazu kommen Szenen, die die Sammlung nicht starten kann: Sie stehen mit Grund in der Liste.
   Neue Rätselart im Spiel: Hat sie in ansicht/raetsel/ oder ansicht/raum/ eine Datei, nennt der Test sie hier (ARTEN, dateien) beim Namen. Kommt ein Rätsel im Raum vor,
   dessen Art kein Eintrag erkennt, steht es als Art „unbekannt“ mit startbar:false in der Liste (nie still weg).
   Eingabe: daten = {RAEUME, KOMBI, KATALOG, AKTE, Takt}. Ausgabe von aufgaben(daten): Liste von
   {id, akt, raum, raumTitel, ort, cap, art, artName, name, satz, stich, start, startbar, grund}; start sagt der Seite, wie die Aufgabe beginnt:
   {typ:'ort', raum, ort}          den Ort antippen (tippe), so wie im Spiel; Stand mit den Voraussetzungen aus staende.json
   {typ:'blatt', blatt}            legen(blatt, stück): das Notenblatt zusammensetzen
   {typ:'notenspiel', instrument, stufe, melodie}   notenspielFenster({mel, ins}), die Stufe steht vorher im Speicher des Notenspiels
   {typ:'aktende', akt}            aktEnde(akt): Fenster am Ende des Akts, im letzten Akt Tafel „Ende“ und Abspann
   {typ:'finale'}                  programmzettel() in der Loge
   {typ:'nein'}                    nicht direkt startbar (grund, verweis) */
(function(wurzel){

const einfach=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const sprecher=/^[A-Z]\|/;
/* gesprochene Zeile „X|Text“ ohne Kennung des Sprechers */
const ohneSprecher=z=>String(z==null?'':z).replace(sprecher,'').trim();
const kuerze=(t,n=150)=>{t=String(t).replace(/\s+/g,' ').trim();if(t.length<=n)return t;const s=t.slice(0,n),i=s.lastIndexOf(' ');return s.slice(0,i>n*.6?i:n)+' …'};
const erste=l=>Array.isArray(l)&&l.length?ohneSprecher(l[0]):'';
const zahl=(n,e,m)=>n+' '+(n===1?e:m);

/* ---------- die Arten ----------
   id, name (was das Kind tut, kurz), erkenne(o,daten): erkennt den Ort (Rätsel am Ort, art 'raetsel', oder ein anderer Ort mit Merkmal),
   satz(o,daten): ein Satz, was das Kind dabei tut (aus den Daten), dateien: die Dateien des Spiels, die diese Art zeichnen (der Test prüft, dass sie es gibt und dass jede Datei
   in ansicht/raetsel/ und ansicht/raum/ hier oder in OHNE_ART steht). Die Reihenfolge zählt: die erste passende Art gewinnt (Hörfrage vor Auswahl).
   ort:false = keine Art von Orten (kommt aus KOMBI, Takt, AKTE oder gar nicht aus den Daten), `veraltet`: gibt es nur in der alten Reise (app.js), im Spiel kommt sie nicht vor. */
const q=o=>einfach(o.raetsel)?o.raetsel:{};
const ARTEN=[
  {id:'hoerfrage',name:'Hörfrage (Auswahl mit Klängen)',dateien:['ansicht/raetsel/auswahl.js'],
   erkenne:o=>o.art==='raetsel'&&((q(o).choice!==undefined&&Array.isArray(q(o).klaenge)&&q(o).klaenge.length>0)||q(o).hear!==undefined),
   satz:o=>{const r=q(o),n=Array.isArray(r.a)?r.a.length:0;return 'Hört einen Klang und wählt unter '+zahl(n,'Antwort','Antworten')+': '+kuerze(r.choice||r.hear)}},
  {id:'auswahl',name:'Auswahlfrage',dateien:['ansicht/raetsel/auswahl.js'],
   erkenne:o=>o.art==='raetsel'&&q(o).choice!==undefined,
   satz:o=>{const r=q(o),n=Array.isArray(r.a)?r.a.length:0;return 'Wählt unter '+zahl(n,'Antwort','Antworten')+': '+kuerze(r.choice)}},
  {id:'zuordnen',name:'Zuordnen',dateien:['ansicht/raetsel/zuordnen.js'],
   erkenne:o=>o.art==='raetsel'&&q(o).zuordnen!==undefined,
   satz:o=>{const r=q(o),n=Array.isArray(r.paare)?r.paare.length:0,hoeren=(r.paare||[]).some(p=>p&&p.vorspiel);return 'Ordnet '+zahl(n,'Karte','Karten')+(hoeren?' nach Gehör':'')+' den Antworten zu: '+kuerze(erste(r.frage))}},
  {id:'harfe_stimmen',name:'Harfe stimmen (Spannung, Lichtzeichner)',dateien:['ansicht/raetsel/harfe.js','ansicht/harfe/seite.js','ansicht/harfe/rein.js','ansicht/harfe/ton.js'],
   erkenne:o=>o.art==='raetsel'&&q(o).reihenfolge!==undefined&&q(o).instrument==='harfe',
   satz:o=>'Stimmt die vier Saiten der großen Harfe: straffer oder lockerer halten, bis die Figur im Lichtzeichner stillsteht, dann „Die Saite stimmt!“ drücken'},
  {id:'reihenfolge_klang',name:'Nach Klang ordnen (Plättchen, Saiten, Stäbe)',dateien:['ansicht/raetsel/ordnen.js','ansicht/raetsel/instrumente.js'],
   erkenne:o=>o.art==='raetsel'&&q(o).reihenfolge!==undefined&&typeof q(o).instrument==='string',
   satz:o=>{const r=q(o),n=Array.isArray(r.karten)?r.karten.length:0;return 'Tippt '+zahl(n,'Teil','Teile')+' an, hört den Ton und legt sie der Länge nach in die Reihe: '+kuerze(erste(r.frage))}},
  {id:'reihenfolge',name:'Bilder in die Reihenfolge bringen',dateien:['ansicht/raetsel/ordnen.js'],
   erkenne:o=>o.art==='raetsel'&&q(o).reihenfolge!==undefined,
   satz:o=>{const r=q(o),n=Array.isArray(r.karten)?r.karten.length:0;return 'Bringt '+zahl(n,'Bildkarte','Bildkarten')+' in die richtige Reihenfolge: '+kuerze(erste(r.frage))}},
  {id:'benennen',name:'Notenpult: ein Stück benennen',dateien:['ansicht/notenpult.js'],
   erkenne:o=>o.art==='raetsel'&&q(o).benennen!==undefined,
   satz:(o,d)=>{const m=d.KATALOG&&d.KATALOG.melodien&&d.KATALOG.melodien[q(o).benennen];return 'Summt und hört das Stück vom Notenblatt und benennt es'+(m&&m.name?' („'+m.name+'“)':'')}},
  {id:'dirigieren',name:'Dirigentenpult',dateien:['ansicht/raetsel/dirigent.js'],
   erkenne:o=>o.art==='raetsel'&&q(o).dirigieren!==undefined,
   satz:o=>{const r=q(o),n=Array.isArray(r.durchgaenge)?r.durchgaenge.length:0;return 'Stellt Tempo und Lautstärke ein, um das Orchester zu dirigieren ('+zahl(n,'Durchgang','Durchgänge')+'): '+kuerze(erste((r.durchgaenge&&r.durchgaenge[0]||{}).auftrag))}},
  {id:'code',name:'Zahlenschloss',dateien:['app.js'],
   erkenne:o=>o.art==='raetsel'&&q(o).code!==undefined,
   satz:o=>'Gibt einen Zahlencode ein: '+kuerze(q(o).code)},
  /* Rätselarten, die der Verteiler (ansicht/raetsel/loese.js) kennt, die aber im Spiel zurzeit an keinem Ort vorkommen (Reste der alten Reise oder noch ohne Raum) */
  {id:'passt',name:'Welches Stück passt zu den Noten?',dateien:['ansicht/raetsel/stueck.js'],veraltet:true,
   erkenne:o=>o.art==='raetsel'&&q(o).passt!==undefined,
   satz:o=>'Hört mehrere Klänge und wählt den, der zu den Noten passt'},
  {id:'notenspiel_raetsel',name:'Notenspiel als Rätsel am Ort',dateien:['ansicht/raetsel/mittippen.js'],veraltet:true,
   erkenne:o=>o.art==='raetsel'&&q(o).notenspiel!==undefined,
   satz:o=>'Spielt ein Stück im Notenspiel mit'},
  {id:'ordnen_alt',name:'Reihenfolge, Paare, Spiel (alte Reise)',dateien:['ansicht/raetsel/loese.js'],veraltet:true,
   erkenne:o=>o.art==='raetsel'&&(q(o).order!==undefined||q(o).pairs!==undefined||q(o).game!==undefined),
   satz:o=>'Löst ein Rätsel der alten Reise'},
  /* Orte, die keine Rätsel sind, aber Aufgaben tragen */
  {id:'einrollen',name:'Plakat einrollen',dateien:['ansicht/raum/plakat.js'],
   erkenne:o=>o.art==='gegenstand'&&einfach(o.einrollen),
   satz:()=>'Löst in der Nahansicht das lose Plakat von der Wand, rollt es mit der Hand ein und steckt es ein'},
  {id:'selbst_spielen',name:'Selbst spielen am großen Instrument',dateien:['ansicht/raetsel/mittippen.js'],
   erkenne:o=>typeof o.spielbar==='string',
   satz:(o,d)=>{const i=d.KATALOG&&d.KATALOG.instrumente&&d.KATALOG.instrumente[o.spielbar];return 'Wählt ein bekanntes Stück und spielt es auf '+(i&&i.name?'dem Instrument „'+i.name+'“':'dem großen Instrument')+' im Notenspiel mit'}},
  /* keine Orte */
  {id:'zusammensetzen',name:'Notenblatt zusammensetzen',ort:false,dateien:['ansicht/raetsel/notenblatt.js','ansicht/raetsel/puzzle-rein.js','ansicht/raetsel/puzzle-tisch.js'],
   satz:()=>''},
  {id:'notenspiel',name:'Notenspiel mit einem Instrument',ort:false,dateien:['ansicht/raetsel/mittippen.js','ansicht/notenspiel/kern.js'],
   satz:()=>''},
  {id:'akt_ende',name:'Ende eines Akts',ort:false,dateien:['ansicht/ende.js'],
   satz:()=>''},
  {id:'finale',name:'Finale in der Loge',ort:false,dateien:['ansicht/raum/loge.js'],
   satz:()=>''},
  {id:'werkstatt',name:'Nur in der Werkstatt',ort:false,dateien:[],
   satz:()=>''},
  {id:'unbekannt',name:'Noch nicht startbar (Art unbekannt)',ort:false,dateien:[],
   satz:()=>''}
];
const ART=Object.fromEntries(ARTEN.map(a=>[a.id,a]));
/* Dateien in ansicht/raetsel/ und ansicht/raum/, die keine eigene Art zeichnen (Hilfen und Verteiler); der Test verlangt für jede andere Datei einen Eintrag in ARTEN */
const OHNE_ART={'ansicht/raetsel/loese.js':'Verteiler: wählt die Rätselart (kein eigenes Rätsel)'};

/* Eigene Namen und Suchwörter für Aufgaben, bei denen der Name aus den Daten nicht genügt (Beschriftung doppelt, Fachwort fehlt): Schlüssel 'raum.ort' */
const NAMEN={
  'probebuehne.celesta_b':{name:'Celesta: welcher Klang gehört zu welchem Instrument?',stich:'Celesta Klavier Harfe Klangfarbe Blatt 8'},
  'probebuehne.luecke':{name:'Celesta: die Lücke in der Tonleiter finden',stich:'Celesta Plättchen Tonleiter Lücke Generalprobe'},
  'probebuehne.reparatur':{name:'Celesta reparieren: Plättchen einsetzen und abstimmen',stich:'Celesta reparieren Plättchen Tonleiter abstimmen Mäusekönig Generalprobe'},
  'buehnenbau.modell_ordnen':{name:'Bühnenbild: Kulissen im Modelltheater ordnen',stich:'Bühnenbild Kulissen Modelltheater'},
  'buehnenbau.stimmung':{name:'Bühnenbild: jeder Kulisse ihre Stimmung geben',stich:'Bühnenbild Kulissen Stimmung Kontrabass'},
  'plakatwand.fetzen':{name:'Pip mit dem Notenfetzen',stich:'Plakat Notenfetzen Bildfolge Pip'},
  'plakatwand.plakat':{name:'Plakat einrollen',stich:'Plakat einrollen lose Plakat Nahansicht'},
  'suesswaren.ladentisch':{name:'Glockenspiel stimmen: Stäbe der Länge nach legen',stich:'Glockenspiel Stäbe Händlerin'},
  'instrumentenbauer.saiten':{name:'Harfe stimmen: Saiten der Länge nach legen',stich:'Harfe Saiten Instrumentenbauer'},
  'orchestergraben.pult':{name:'Dirigentenpult: das Orchester dirigieren',stich:'Dirigent Dirigieren Tempo Lautstärke Pult'},
  'buero.schublade':{name:'Zahlenschloss an der Schublade',stich:'Schublade Zahlenschloss Code 1892'}
};

/* ---------- Akt und Raum ---------- */
function aktVon(daten,rid,o){
  if(o&&Number.isInteger(o.akt))return o.akt;
  const a=(daten.AKTE||[]).find(x=>Array.isArray(x.raeume)&&x.raeume.includes(rid));
  return a?a.akt:1}
const raumFolge=daten=>(daten.AKTE||[]).flatMap(a=>a.raeume||[]);
const raumTitel=(daten,rid)=>daten.RAEUME&&daten.RAEUME[rid]?daten.RAEUME[rid].titel:rid;
const stichVon=(...t)=>t.filter(Boolean).join(' ');

/* ---------- die Liste ---------- */
function aufgaben(daten){
  const R=daten.RAEUME||{},K=daten.KOMBI||[],KAT=daten.KATALOG||{},AKTE=daten.AKTE||[],Takt=daten.Takt||null;
  const L=[];
  const folge=raumFolge(daten);
  /* 1. Orte */
  for(const rid of Object.keys(R)){
    const r=R[rid];
    for(const o of r.orte||[]){
      const art=ARTEN.find(a=>a.ort!==false&&a.erkenne&&a.erkenne(o,daten));
      if(!art&&o.art!=='raetsel')continue; // ein gewöhnlicher Ort ohne Aufgabe
      const k=rid+'.'+o.id,n=NAMEN[k]||{};
      if(!art){ // ein Rätsel einer Art, die niemand kennt
        const keys=Object.keys(q(o)).join(', ');
        L.push({id:k,akt:aktVon(daten,rid,o),raum:rid,raumTitel:raumTitel(daten,rid),ort:o.id,cap:o.cap||o.id,art:'unbekannt',artName:ART.unbekannt.name,name:n.name||(o.cap||o.id),
          satz:'Rätselart noch nicht eingetragen in der Spielesammlung (Merkmale: '+(keys||'keine')+')',stich:stichVon(o.cap,o.id,rid,keys),start:{typ:'nein'},startbar:false,
          grund:'Die Sammlung kennt diese Rätselart nicht: in werkstatt/spiele/liste.js (ARTEN) eintragen.'});
        continue}
      const m=art.id==='benennen'&&KAT.melodien&&KAT.melodien[q(o).benennen],name=n.name||(m&&m.name?(o.cap||o.id)+': '+m.name:art.id==='selbst_spielen'?(o.cap||o.id)+': selbst spielen':(o.cap||o.id));
      L.push({id:k,akt:aktVon(daten,rid,o),raum:rid,raumTitel:raumTitel(daten,rid),ort:o.id,cap:o.cap||o.id,art:art.id,artName:art.name,name,
        satz:art.satz(o,daten),stich:stichVon(n.name,n.stich,o.cap,o.id,rid,raumTitel(daten,rid),art.name),start:{typ:'ort',raum:rid,ort:o.id},startbar:true,grund:null})}}
  /* 2. Notenblätter zusammensetzen (KOMBI mit stuecke) */
  for(const k of K){
    if(!einfach(k))continue;
    if(!Array.isArray(k.stuecke)){
      L.push({id:'kombi.'+k.id,akt:0,raum:'',raumTitel:'In der Tasche',ort:k.id,cap:k.id,art:'unbekannt',artName:ART.unbekannt.name,name:'Gegenstände kombinieren ('+k.id+')',satz:'Zwei Gegenstände in der Tasche kombinieren',stich:'kombinieren Tasche '+k.id,
        start:{typ:'nein'},startbar:false,grund:'Die Sammlung kennt diese Kombination nicht (nur Notenblätter aus Stücken).'});
      continue}
    const m=KAT.melodien&&KAT.melodien[k.melodie],pult=L.find(x=>x.art==='benennen'&&R[x.raum]&&(R[x.raum].orte.find(o=>o.id===x.ort).raetsel||{}).benennen===k.melodie);
    L.push({id:'blatt.'+k.id,akt:pult?pult.akt:1,raum:'',raumTitel:'Notenblatt zusammensetzen',ort:k.id,cap:m&&m.name?m.name:k.id,art:'zusammensetzen',artName:ART.zusammensetzen.name,
      name:'Notenblatt zusammensetzen: '+(m&&m.name?m.name:k.id),satz:'Setzt '+zahl(k.stuecke.length,'Stück','Stücke')+' des Notenblatts „'+(m&&m.name?m.name:k.id)+'“ richtig zusammen: verschieben und drehen',
      stich:stichVon('Notenblatt zusammensetzen',m&&m.name,k.id,k.melodie),start:{typ:'blatt',blatt:k.id},startbar:true,grund:null})}
  /* 3. Notenspiel je Instrument und Stufe */
  if(Takt&&einfach(Takt.INSTRUMENTE)){
    for(const [ins,i] of Object.entries(Takt.INSTRUMENTE)){
      const stufen=Takt.hatTonhoehen&&Takt.hatTonhoehen(ins)?(Takt.STUFEN||[]).map(s=>s):[null];
      for(const s of stufen){
        const nr=s?s.nr:1;
        L.push({id:'notenspiel.'+ins+(s?'.'+nr:''),akt:0,raum:'',raumTitel:'Notenspiel',ort:ins,cap:i.name,art:'notenspiel',artName:ART.notenspiel.name,
          name:'Notenspiel: '+i.name+(s?', Stufe '+nr+' ('+s.name+')':''),
          satz:(Takt.melodisch&&Takt.melodisch(ins)?'Spielt die Melodie auf dem Instrument „'+i.name+'“ mit: Noten laufen auf einen Kreis zu, drücken und halten':'Schlägt den Takt auf dem Instrument „'+i.name+'“ mit: Noten laufen auf einen Kreis zu, drücken zur richtigen Zeit')+(s?'. '+(s.hilfe||''):'')+' (Stück: Marsch)',
          stich:stichVon('Notenspiel Mittippen',i.name,ins,s&&s.name),start:{typ:'notenspiel',instrument:ins,stufe:nr,melodie:'marsch'},startbar:true,grund:null})}}}
  /* 4. Finale */
  if(R.loge)L.push({id:'finale',akt:4,raum:'loge',raumTitel:raumTitel(daten,'loge'),ort:'programmzettel',cap:'Programmzettel',art:'finale',artName:ART.finale.name,name:'Finale in der Loge: Programmzettel und Bühne',
    satz:'Sucht auf dem Programmzettel eines der acht Stücke aus und hört es: Auf der Bühne erscheint jedes Mal das passende Bild',stich:'Finale Loge Programmzettel Bühne Uraufführung Vorhang',start:{typ:'finale'},startbar:true,grund:null});
  /* 5. Enden der Akte */
  const letzter=Math.max(0,...AKTE.map(a=>a.akt));
  for(const a of AKTE)L.push({id:'aktende.'+a.akt,akt:a.akt,raum:'',raumTitel:'Ende des Akts',ort:'akt'+a.akt,cap:'Ende von Akt '+a.akt,art:'akt_ende',artName:ART.akt_ende.name,
    name:'Ende von Akt '+a.akt+(a.titel?': '+a.titel:'')+(a.akt===letzter?' (Tafel „Ende“, Abspann, Schlussbild)':''),
    satz:a.akt===letzter?'Die Tafel „Ende“ erscheint wie ein Zwischentitel im Stummfilm, danach laufen die Endtitel, dann das Schlussbild mit allem, was das Kind geschafft hat':'Ein Fenster zeigt die geretteten Notenblätter, das Gelernte und einen Ausblick auf den nächsten Akt',
    stich:stichVon('Ende Akt',a.akt,a.titel,a.akt===letzter?'Abspann Tafel Ende Schlussbild Spielende':'Aktende Abschluss'),start:{typ:'aktende',akt:a.akt},startbar:true,grund:null});
  /* 6. nur in der Werkstatt */
  for(const w of [
    {id:'einstimmen',name:'Einstimmen vor dem Notenspiel',satz:'Ein ruhiger Schlag, ein Knopf blinkt einen Schlag vorher, das Kind drückt auf den nächsten Schlag: Daraus wird die Verzögerung des Geräts bestimmt (rund zehn Sekunden)'},
    {id:'kennenlernen',name:'Kennenlernen des Instruments vor dem Notenspiel',satz:'Jeden Knopf ausprobieren, dabei leuchtet seine Note auf; dann „Spiel mir das g“: Die Note wartet im Kreis auf den richtigen Knopf'}])
    L.push({id:'werkstatt.'+w.id,akt:0,raum:'',raumTitel:'Notenspiel',ort:w.id,cap:w.name,art:'werkstatt',artName:ART.werkstatt.name,name:w.name,satz:w.satz,stich:stichVon(w.name,'Einstimmen Kennenlernen Werkstatt Notenspiel'),
      start:{typ:'nein',verweis:'../takt/index.html'},startbar:false,
      grund:'Läuft nur auf der Werkstattseite des Notenspiels (Chip „Kennenlernen und Einstimmen vorher“); im Spiel selbst ist es noch nicht eingeschaltet. Dort in einem eigenen Fenster öffnen.'});
  /* Ordnung: Akt, Raumfolge der Akte, Ort in der Folge der Daten; ohne Raum (Notenspiel, Notenblätter, Enden) je Akt nach den Räumen */
  const ix=new Map();L.forEach((x,i)=>ix.set(x,i));
  const raumNr=x=>{const i=folge.indexOf(x.raum);return x.raum?(i<0?999:i):1000};
  L.sort((a,b)=>((a.akt||99)-(b.akt||99))||(raumNr(a)-raumNr(b))||(ix.get(a)-ix.get(b)));
  return L}

/* Anzahl je Art, in der Reihenfolge von ARTEN, auch Arten ohne Vorkommen (n:0); startbar: wie viele davon die Sammlung direkt startet */
function zaehle(liste){
  return ARTEN.map(a=>({id:a.id,name:a.name,veraltet:!!a.veraltet,n:liste.filter(x=>x.art===a.id).length,startbar:liste.filter(x=>x.art===a.id&&x.startbar).length}))}

/* Gliederung für die Seite: Akt → Raum → Aufgaben. akt 0: Aufgaben ohne Akt (Notenspiel), zuletzt. */
function gliedern(liste){
  const akte=[];
  for(const x of liste){
    let a=akte.find(k=>k.akt===x.akt);if(!a){a={akt:x.akt,raeume:[]};akte.push(a)}
    const t=x.raumTitel;let r=a.raeume.find(k=>k.titel===t);if(!r){r={titel:t,raum:x.raum,aufgaben:[]};a.raeume.push(r)}
    r.aufgaben.push(x)}
  akte.sort((a,b)=>(a.akt||99)-(b.akt||99));
  return akte}

/* Suche: alle Wörter müssen im Text der Aufgabe (Name, Beschriftung, Raum, Art, Satz, Suchwörter) vorkommen, ohne auf Groß- und Kleinschreibung zu achten */
const klein=t=>String(t).toLocaleLowerCase('de');
function trifft(x,suche){
  const w=klein(suche).split(/\s+/).filter(Boolean);
  if(!w.length)return true;
  const heu=klein([x.name,x.cap,x.raumTitel,x.artName,x.satz,x.stich,x.id].join(' '));
  return w.every(t=>heu.includes(t))}

/* ---------- Spielstände (staende.json) ----------
   Die Datei steht kompakt: Flaggen als Liste ihrer Namen (alle sind true). entpacke gibt einen vollständigen Zustand wie ihn WELT.neu baut, bereit für nuss-v2.welt. */
function entpacke(s){
  const flaggen={};for(const f of s.flaggen||[])flaggen[f]=true;
  const erledigt={};for(const f of s.erledigt||[])erledigt[f]=true;
  return {spieler:'maedchen',raum:s.raum,pos:s.pos.slice(),tasche:(s.tasche||[]).slice(),hand:s.hand===undefined?null:s.hand,flaggen,erledigt,blaetter:(s.blaetter||[]).slice(),stufe:Object.assign({},s.stufe),gesehen:{},zaehler:{verweise:0,zuletzt:{}}}}
function packe(z){
  return {raum:z.raum,pos:z.pos.slice(),tasche:z.tasche.slice(),hand:z.hand===undefined?null:z.hand,flaggen:Object.keys(z.flaggen).filter(f=>z.flaggen[f]).sort(),erledigt:Object.keys(z.erledigt).filter(f=>z.erledigt[f]).sort(),blaetter:z.blaetter.slice(),stufe:Object.assign({},z.stufe)}}

const api={ARTEN,ART,OHNE_ART,NAMEN,aufgaben,zaehle,gliedern,trifft,entpacke,packe,ohneSprecher,kuerze};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else wurzel.SPIELE_LISTE=api;
})(typeof window!=='undefined'?window:globalThis);
