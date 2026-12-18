"use strict";
/* Reine Rechenteile der Werkstatt „Atmen“ (laufen in Node und im Browser; getestet in tests/werkstatt-atmen.test.js).
   Alle Längen in Pixeln des gezeichneten Bilds (Höhe H, Zeile y von oben, Mitte der Zeile bei y+0,5), Zeiten in Sekunden. */
const Atmen=(()=>{
  const ARTEN=['ganz','rumpf','brust'];
  const VERLAEUFE=['gleich','ein'];
  const LID_MODI=['aus','i','ii'];
  const EIN_ANTEIL=.4;          // Verlauf „ein“: Einatmen dauert 40 Prozent des Atemzugs, Ausatmen 60
  const BRUST_MAX=.01;          // waagrechte Dehnung des Rumpfes höchstens 1 Prozent
  const LID_DAUER=.12;          // ein Lidschlag dauert 120 ms
  const NAHT=2;                 // Übergangszone (Pixel) am Hals, in der der Kopf auf den Rumpf trifft (nur für die Neigung)
  const klemme=(x,a,b)=>Math.max(a,Math.min(b,x));
  const zahl=(x,vor)=>typeof x==='number'&&Number.isFinite(x)?x:vor;

  /* Stelle im Atemzug (0 bis unter 1) zur Zeit t; der Versatz in Sekunden verschiebt die Figur im Atemzug */
  const phase=(t,dauer,versatz=0)=>{const x=(t+versatz)/dauer;return x-Math.floor(x)};
  /* Atemkurve: 0 = ausgeatmet, 1 = voll eingeatmet. gleich: Kosinus; ein: Einatmen schneller als Ausatmen (je ein Halbkosinus) */
  const kurve=(p,verlauf)=>{
    if(verlauf==='ein')return p<EIN_ANTEIL?(1-Math.cos(Math.PI*p/EIN_ANTEIL))/2:(1+Math.cos(Math.PI*(p-EIN_ANTEIL)/(1-EIN_ANTEIL)))/2;
    return(1-Math.cos(2*Math.PI*p))/2};
  /* Dehnung (Anteil, 0,005 = 0,5 Prozent) zur Zeit t */
  const dehnung=(t,o)=>o.staerke*kurve(phase(t,o.dauer,o.versatz||0),o.verlauf);

  /* Versatz der i-ten Figur (Anteil der Dauer), damit nicht alle im Gleichtakt atmen; golden: gut verteilt, unabhängig von der Anzahl */
  const versatzAnteil=i=>(i*.381966)%1;

  /* Trennhöhen als Anteil der Höhe von oben: Hals (Ende des Kopfs) über Hüfte; erzwingt hals<hueft mit Mindestabstand */
  const trennung=(hals,hueft)=>{
    let a=klemme(zahl(hals,.22),.05,.9),b=klemme(zahl(hueft,.55),.1,.95);
    if(b-a<.05){b=Math.min(.95,a+.05);a=Math.min(a,b-.05)}
    return{hals:a,hueft:b}};

  /* Der Abbildung dieser Werkstatt liegt ein stetiges Verschieben der Zeilen zugrunde (keine Naht):
     g={H,hals,hueft (Anteile von oben),anker (Anteil der Breite, an dem sich die Brust nach vorn dehnt),kipp (Bogenmaß, Neigung des Kopfs)}.
     Rückgabe für die Zielzeile y: src = Quellzeile (stetig), sx = waagrechter Maßstab um den Anker, shift = waagrechte Verschiebung in Pixeln. */
  const hub=(art,d,g)=>{            // Anheben des Kopfs (Pixel nach oben) in Höhe der Kopfmitte
    const H=g.H,hals=g.hals*H,hueft=g.hueft*H;
    if(art==='ganz')return d*(H-hals/2);
    return d*(hueft-hals)};
  const zeile=(y,art,d,g)=>{
    const H=g.H,hals=g.hals*H,hueft=g.hueft*H;
    let src=y;
    if(art==='ganz')src=H-(H-y)/(1+d);
    else{
      const lift=d*(hueft-hals);
      if(y>=hueft)src=y;
      else if(y>=hals-lift)src=hueft-(hueft-y)/(1+d);
      else src=y+lift}
    let sx=1;
    if(art==='brust'&&src>hals&&src<hueft)sx=1+Math.min(BRUST_MAX,d/2)*Math.sin(Math.PI*(src-hals)/(hueft-hals));
    let shift=0;
    if(g.kipp&&src<hals+NAHT*2){
      const w=klemme((hals+NAHT*2-src)/(NAHT*4),0,1);   // weich bis 4 Pixel unter den Hals
      shift=g.kipp*(hals-src)*w}
    return{src,sx,shift}};

  /* Kopfbewegung in Pixeln zwischen Aus- und Einatmen bei der gewählten Stärke */
  const kopfHub=(art,staerke,g)=>hub(art,staerke,g);

  /* Lidschlag: Schließgrad 0 bis 1 zur Zeit s seit Beginn des Blinzelns (Sinus, 120 ms) */
  const lidWert=s=>s>=0&&s<=LID_DAUER?Math.sin(Math.PI*s/LID_DAUER):0;
  /* Zeit des nächsten Blinzelns: 3 bis 7 Sekunden nach dem vorigen (z: Zufallszahl 0 bis unter 1) */
  const naechstesBlinzeln=(vorher,z)=>vorher+3+4*klemme(z,0,1);
  /* Zufallsfolge mit festem Startwert (mulberry32), damit Bögen und Tests wiederholbar sind */
  const zufall=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}};

  /* Werte der Seite <-> Adresse. Schlüssel kurz, Werte geprüft; fehlende oder unbrauchbare Werte fallen auf die Voreinstellung. */
  const VOR={art:'rumpf',st:.5,da:3.5,ve:'gleich',vs:1,lid:'aus',kopf:0,mass:1,modus:'atmen',szene:'foyer',extra:'clara',tr:{}};
  const MODI=['stand','atmen','ruhe','neu'];
  const werteLesen=(suche,voreinst=VOR)=>{
    const p=new URLSearchParams(suche||'');
    const wahl=(k,liste,v)=>{const x=p.get(k);return liste.includes(x)?x:v};
    const num=(k,a,b,v,schritt)=>{const s=p.get(k);if(s===null||s==='')return v;const x=Number(s.replace(',','.'));if(!Number.isFinite(x))return v;const r=klemme(x,a,b);return schritt?Math.round(r/schritt)*schritt:r};
    const tr={};
    for(const teil of(p.get('tr')||'').split(';')){const m=teil.split(':');if(m.length===3&&/^[a-z0-9-]+$/.test(m[0])){const h=Number(m[1]),w=Number(m[2]);if(Number.isFinite(h)&&Number.isFinite(w)){const t=trennung(w/100,h/100);tr[m[0]]={hals:Math.round(t.hals*100),hueft:Math.round(t.hueft*100)}}}}
    const fm={};
    for(const teil of(p.get('fm')||'').split(';')){const m=teil.split(':');if(m.length===2&&/^[a-z0-9-]+$/.test(m[0])&&MODI.includes(m[1]))fm[m[0]]=m[1]}
    return{
      art:wahl('art',ARTEN,voreinst.art),
      st:num('st',0,2,voreinst.st,.1),
      da:num('da',2,6,voreinst.da,.1),
      ve:wahl('ve',VERLAEUFE,voreinst.ve),
      vs:wahl('vs',['0','1'],String(voreinst.vs))==='1'?1:0,
      lid:wahl('lid',LID_MODI,voreinst.lid),
      kopf:num('kopf',0,.6,voreinst.kopf,.05),
      mass:wahl('mass',['1','3'],String(voreinst.mass))==='3'?3:1,
      modus:wahl('modus',MODI,voreinst.modus),
      szene:/^[a-z0-9-]{1,40}$/.test(p.get('szene')||'')?p.get('szene'):voreinst.szene,
      extra:/^[a-z0-9-]{1,40}$/.test(p.get('extra')||'')?p.get('extra'):voreinst.extra,
      tr,fm}};
  const werteSchreiben=(w,voreinst=VOR)=>{
    const p=new URLSearchParams();
    for(const k of['art','st','da','ve','vs','lid','kopf','mass','modus','szene','extra'])if(w[k]!==voreinst[k])p.set(k,String(w[k]));
    const tr=Object.keys(w.tr||{}).filter(k=>w.tr[k]).map(k=>k+':'+w.tr[k].hueft+':'+w.tr[k].hals);
    if(tr.length)p.set('tr',tr.join(';'));
    const fm=Object.keys(w.fm||{}).filter(k=>w.fm[k]&&w.fm[k]!==w.modus).map(k=>k+':'+w.fm[k]);
    if(fm.length)p.set('fm',fm.join(';'));
    return p.toString()};
  const komma=x=>String(x).replace('.',',');
  const ART_NAME={ganz:'ganze Figur dehnt sich',rumpf:'nur der Oberkörper',brust:'Oberkörper mit Brust nach vorn'};
  const VERLAUF_NAME={gleich:'gleichmäßig',ein:'einatmen schneller als ausatmen'};
  const LID_NAME={aus:'aus',i:'Weg i (Bild aus der Ruhe-Folge)',ii:'Weg ii (gezeichneter Lidstrich)'};
  const MODUS_NAME={stand:'Standbild',atmen:'Atmen im Code',ruhe:'bisherige Ruhe-Bildfolge',neu:'ruhigere Test-Bildfolge'};
  /* Text zum Kopieren und Weitergeben */
  const werteText=w=>[
    'Atmen (Werkstatt): '+ART_NAME[w.art],
    'Stärke '+komma(w.st)+' Prozent, Atemzug '+komma(w.da)+' s, Verlauf '+VERLAUF_NAME[w.ve]+(w.vs?', Figuren versetzt':', alle im Gleichtakt'),
    'Lidschlag: '+LID_NAME[w.lid]+', Kopf kippt höchstens '+komma(w.kopf)+' Grad',
    'Darstellung: '+MODUS_NAME[w.modus]+', Maßstab '+(w.mass===3?'groß (dreifach)':'Spielgröße'),
    Object.keys(w.tr||{}).length?'Trennhöhen (Hüfte, Hals in Prozent von oben): '+Object.keys(w.tr).map(k=>k+' '+w.tr[k].hueft+', '+w.tr[k].hals).join('; '):'Trennhöhen: Voreinstellung'].join('\n');
  return{ARTEN,VERLAEUFE,LID_MODI,MODI,VOR,EIN_ANTEIL,BRUST_MAX,LID_DAUER,klemme,phase,kurve,dehnung,versatzAnteil,trennung,hub,zeile,kopfHub,lidWert,naechstesBlinzeln,zufall,werteLesen,werteSchreiben,werteText};
})();
if(typeof module!=='undefined')module.exports=Atmen;
