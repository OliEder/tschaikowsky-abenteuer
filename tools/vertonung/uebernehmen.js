"use strict";
/* Befehl „uebernehmen“: liest die Entscheidungen der Abnahmeseite (JSON-Datei), kopiert die gewählten Kandidaten nach audio/vo/<hash>.mp3
   (oder in einen Probeordner mit --ziel), schreibt je Aufnahme eine Zeile in docs/vertonung/aufnahmen.json (Herkunftsnachweis)
   und merkt „neu erzeugen“ für den nächsten Auftrag vor. Entscheidungen des Auftraggebers setzen im Nachweis „abgenommen“ (Datum);
   mit --vorab (Einbau nach dem Befund der Prüfung, ohne dass er gehört hat) bleibt die Aufnahme „eingebaut“. „Neu erzeugen“ nimmt einer eingebauten Aufnahme die Abnahme wieder. Eine ersetzte Aufnahme wird vorher nach vertonung-arbeit/alt/ gesichert. */
const fs=require('fs'),path=require('path');
const L=require('./liste.js'),Bz=require('./besetzung.js');
const{liesJson,stelle,tag}=require('./gemeinsam.js');

/* aufnahmen.json: eine Zeile je Aufnahme (gut lesbar im Git-Verlauf) */
function schreibeAufnahmen(datei,liste){
  stelle(path.dirname(datei));
  const sortiert=[...liste].sort((a,b)=>a.hash.localeCompare(b.hash));
  fs.writeFileSync(datei,'{"hinweis":"Herkunftsnachweis der Aufnahmen in audio/vo, geschrieben von tools/vertonung (uebernehmen). Eine Zeile je Aufnahme. Nicht von Hand ändern.","aufnahmen":[\n'+sortiert.map(a=>JSON.stringify(a)).join(',\n')+'\n]}\n')}

function lauf(p,args){
  const d=args.entscheidungen;
  if(!d||d===true)throw new Error('--entscheidungen <Datei.json> fehlt (die Entscheidungen der Abnahmeseite, mit „Entscheidungen kopieren“ in eine Datei gelegt).');
  const eingabe=liesJson(path.resolve(d));
  const ent=eingabe.entscheidungen||eingabe;
  const zielOrdner=path.resolve(args.ziel&&args.ziel!==true?args.ziel:p.vo);
  const probe=zielOrdner!==p.vo;
  const a=L.aufbauen(p,{auchUnfertige:true,mitLeer:true});
  const jeHash=new Map(a.zeilen.map(z=>[z.hash,z]));
  const nachweis=liesJson(p.aufnahmen,{aufnahmen:[]}).aufnahmen||[];
  const neu=liesJson(p.neu,{});
  const vorab=!!args.vorab,bericht={genommen:0,neu:0,abgenommen:0,uebersprungen:[]};
  for(const[hash,e]of Object.entries(ent)){
    const z=jeHash.get(hash);
    if(!z){bericht.uebersprungen.push(hash+': kein Satz im Spiel mit diesem Hash');continue}
    if(e.urteil==='neu'){
      if(!e.grund||!String(e.grund).trim()){bericht.uebersprungen.push(hash+' ('+z.kennung+'): „neu erzeugen“ braucht einen Grund');continue}
      neu[hash]={offen:true,grund:String(e.grund).trim(),datum:tag(),anzahl:z.fassung.anzahl||1};bericht.neu++;
      const alt=nachweis.find(x=>x.hash===hash);if(alt&&!probe)delete alt.abgenommen;continue}
    if(e.urteil!=='nehmen'||!e.kandidat)continue;
    const id=e.kandidat,mp3=path.join(p.kandidaten,id+'.mp3'),metaPfad=path.join(p.kandidaten,id+'.json');
    if(!id.startsWith(hash+'-')||!fs.existsSync(mp3)||!fs.existsSync(metaPfad)){bericht.uebersprungen.push(hash+': Kandidat '+id+' fehlt');continue}
    const meta=liesJson(metaPfad);
    if(meta.sprechfassung!==z.sprechfassung){bericht.uebersprungen.push(hash+' ('+z.kennung+'): Sprechfassung seit der Erzeugung geändert, Kandidat veraltet');continue}
    const ziel=path.join(zielOrdner,hash+'.mp3');
    /* schon genau dieser Kandidat eingebaut: nur die Abnahme vermerken, nichts kopieren */
    const schon=nachweis.find(x=>x.hash===hash);
    if(!probe&&schon&&schon.kandidat===id&&schon.sprechfassung===z.sprechfassung&&fs.existsSync(ziel)){
      if(!vorab&&!schon.abgenommen){schon.abgenommen=tag();bericht.abgenommen++}
      delete neu[hash];continue}
    stelle(zielOrdner);
    if(fs.existsSync(ziel)){stelle(p.alt);fs.copyFileSync(ziel,path.join(p.alt,hash+'-'+tag()+'.mp3'))}
    fs.copyFileSync(mp3,ziel);
    const b=Bz.eintrag(a.b,z.sprecher);
    const eintrag={hash,sprecher:z.sprecher,kennungen:z.kennungen,stimme:b.stimme,dienst:b.dienst,modell:b.modell,nachbearbeitung:b.nachbearbeitung||{},einstellung:Bz.einstellung(a.b,z.sprecher),
      datum:tag(),sprechfassung:z.sprechfassung,erzeugung:meta.erzeugung||null,kandidat:id,befund:(meta.pruefung&&meta.pruefung.befund)||'ungeprüft'};
    if(!vorab){eintrag.abgenommen=tag();bericht.abgenommen++}
    const i=nachweis.findIndex(x=>x.hash===hash);if(i>=0)nachweis[i]=eintrag;else nachweis.push(eintrag);
    delete neu[hash];bericht.genommen++}
  schreibeAufnahmen(p.aufnahmen,nachweis);
  stelle(path.dirname(p.neu));fs.writeFileSync(p.neu,JSON.stringify(neu,null,1)+'\n');
  console.log(bericht.abgenommen+' Aufnahmen als abgenommen vermerkt'+(vorab?' (--vorab: eingebaut, nicht abgenommen)':'')+'.');
  console.log(bericht.genommen+' Aufnahmen übernommen nach '+zielOrdner+(probe?' (Probeordner, nicht audio/vo)':'')+', '+bericht.neu+' zum Neuerzeugen vorgemerkt (Auftrag: npm run vertonung -- auftrag ...).');
  for(const u of bericht.uebersprungen)console.log('Übersprungen: '+u);
  if(bericht.genommen&&!probe)console.log('Nächste Schritte: npm run paket && npm run doku, dann npm test (Nachweis in docs/vertonung/aufnahmen.json mit einchecken).');
  return bericht}

module.exports={lauf,schreibeAufnahmen};
