"use strict";
/* Befehl „liste“: alle gesprochenen Zeilen mit Stand, Sprechfassung und geschätzten Credits, als Tabelle oder JSON. */
const Q=require('./quelle.js'),S=require('./sprechfassung.js'),St=require('./stand.js'),Bz=require('./besetzung.js');
const{deZahl}=require('./gemeinsam.js');

/* Alles, was die Befehle von einer Zeile brauchen: Zeile + Sprechfassung + Stand + Kosten */
function aufbauen(p,opt={}){
  const q=Q.zeilen(p.wurzel),b=Bz.lade(p),ctx=S.lade(p,q.daten.KATALOG),inv=St.inventar(p);
  const alle=Q.waehle(q,{auchUnfertige:true,mitLeer:true});
  const zeilen=Q.waehle(q,opt).map(z=>{
    const f=S.sprechfassung(z,b,ctx),st=St.standVon(z,f,b,inv),rate=Bz.kostenJeZeichen(b,z.sprecher);
    const gr=f.nurGeraeusch?{ok:true,grund:''}:S.grundregel(z.text,f.text,ctx);
    const zeichen=[...f.text].length,aufn=f.nurGeraeusch?0:f.anzahl;
    return Object.assign({},z,{sprechfassung:f.text,fassung:f,stand:st.art,standGruende:st.gruende,kandidaten:st.kandidaten,sprechZeichen:zeichen,aufnahmen:aufn,
      credits:Math.round(zeichen*aufn*rate*10)/10,grundregel:gr})});
  return{q,b,ctx,inv,zeilen,alle,verwaist:St.verwaist(alle,inv)}}

const offen=z=>z.stand==='keine'||z.stand==='veraltet'||z.stand==='vorläufig';
function summen(zeilen,b){
  const je={};
  for(const z of zeilen){
    const d=Bz.dienstVon(b,z.sprecher)||'offen',k=z.sprecher+'|'+d;
    const s=je[k]||(je[k]={sprecher:z.sprecher,rolle:(b.sprecher[z.sprecher]||{}).rolle||'?',dienst:d,saetze:0,zeichen:0,aufnahmen:0,credits:0,offenSaetze:0,offenCredits:0});
    if(z.stand==='kein Sprechtext')continue;
    s.saetze++;s.zeichen+=z.sprechZeichen;s.aufnahmen+=z.aufnahmen;s.credits+=z.credits;
    if(offen(z)){s.offenSaetze++;s.offenCredits+=z.credits}}
  return Object.values(je).sort((a,c)=>a.dienst.localeCompare(c.dienst)||c.credits-a.credits)}

function ausgeben(p,opt,args){
  const a=aufbauen(p,opt);
  const sum=summen(a.zeilen,a.b);
  if(args.json){console.log(JSON.stringify({zeilen:a.zeilen.map(z=>({kennung:z.kennung,kennungen:z.kennungen,raum:z.raum,akt:z.akt,fertig:z.fertig,sprecher:z.sprecher,text:z.text,hash:z.hash,zeichen:z.zeichen,sprechfassung:z.sprechfassung,sprechZeichen:z.sprechZeichen,aufnahmen:z.aufnahmen,credits:z.credits,stand:z.stand,standGruende:z.standGruende,befunde:z.fassung.befunde,zaehlsatz:z.fassung.zaehlsatz,kollision:z.kollision||null,kandidaten:z.kandidaten})),summen:sum,verwaist:a.verwaist},null,1));return a}
  const nur=args.nurOffen?a.zeilen.filter(offen):a.zeilen;
  const kurz=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t;
  if(!a.zeilen.length)console.log('Keine Zeilen. '+(opt.auchUnfertige?'':'Kein Raum ist fertig:true (das setzt nur der Auftraggeber); mit --auch-unfertige werden auch Entwürfe gelistet.'));
  else{
    console.log(['Kennung','Raum','Akt','Sp','Hash','Zeichen','Stand','Text'].join('\t'));
    for(const z of nur)console.log([z.kennung+(z.kennungen.length>1?' (+'+(z.kennungen.length-1)+')':''),z.raum,z.akt,z.sprecher,z.hash,z.zeichen,z.stand+(z.standGruende.length&&z.stand!=='kein Sprechtext'?' ('+z.standGruende.join('; ')+')':''),kurz(z.text,70)].join('\t'))}
  console.log('\nSummen je Sprecher und Dienst (verschiedene Sätze, Zeichen der Sprechfassung, Aufnahmen, geschätzte Credits; „offen“ = keine Aufnahme, veraltet oder vorläufig):');
  console.log(['Sp','Rolle','Dienst','Sätze','Zeichen','Aufnahmen','Credits','offen: Sätze','offen: Credits'].join('\t'));
  const jeDienst={};
  for(const s of sum){
    console.log([s.sprecher,s.rolle,s.dienst,s.saetze,s.zeichen,s.aufnahmen,deZahl(s.credits,0),s.offenSaetze,deZahl(s.offenCredits,0)].join('\t'));
    const d=jeDienst[s.dienst]||(jeDienst[s.dienst]={saetze:0,zeichen:0,aufnahmen:0,credits:0,offenCredits:0});
    d.saetze+=s.saetze;d.zeichen+=s.zeichen;d.aufnahmen+=s.aufnahmen;d.credits+=s.credits;d.offenCredits+=s.offenCredits}
  console.log('\nJe Dienst:');
  for(const[d,s]of Object.entries(jeDienst))console.log('  '+d+': '+s.saetze+' Sätze, '+s.zeichen+' Zeichen, '+s.aufnahmen+' Aufnahmen, rund '+deZahl(s.credits,0)+' Credits (offen: '+deZahl(s.offenCredits,0)+')');
  const stand={};for(const z of a.zeilen)stand[z.stand]=(stand[z.stand]||0)+1;
  console.log('\n'+a.zeilen.length+' verschiedene Sätze ('+a.zeilen.reduce((n,z)=>n+z.kennungen.length,0)+' Stellen), Stand: '+Object.entries(stand).map(([k,v])=>k+' '+v).join(', '));
  const prf=a.zeilen.filter(z=>z.fassung.befunde.length);
  console.log(prf.length+' Sätze mit Befund in der Sprechfassung (Aussprache prüfen, Taktart prüfen, Stimme offen …); '+a.zeilen.filter(z=>z.fassung.zaehlsatz).length+' Zählsätze (zwei Aufnahmen); '+a.zeilen.filter(z=>!z.grundregel.ok).length+' verletzen die Grundregel; '+a.zeilen.filter(z=>z.kollision).length+' Sätze, die auch ein anderer Sprecher sagt (Auskunft; jeder hat seine eigene Aufnahme).');
  if(a.verwaist.nachweis.length||a.verwaist.dateien.length)console.log('Verwaist: '+a.verwaist.nachweis.length+' Einträge in aufnahmen.json und '+a.verwaist.dateien.length+' Dateien in audio/vo ohne Zeile im Spiel (Text geändert oder entfallen).');
  return a}

module.exports={aufbauen,summen,ausgeben,offen};
