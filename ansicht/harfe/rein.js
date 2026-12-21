"use strict";
/* Reine Rechenteile „Harfe stimmen über die Spannung“ (laufen in Node und im Browser; getestet in tests/werkstatt-harfe.test.js). Das Spiel (ansicht/raetsel/harfe.js) und die Werkstatt-Seite
   werkstatt/harfe/ benutzen dieselbe Datei; sie lag bis zum Einbau (21.12.2026) in der Werkstatt.
   Spannung s ist relativ: 1 = Sollspannung der Saite (dann klingt sie wie ihr Sollton f0). Länge und Masse der Saite bleiben gleich,
   darum gilt f = f0 * Wurzel(s) (Saitengesetz: Frequenz proportional zur Wurzel aus der Spannung). Zeiten in Sekunden, Abstände in Cent.
   Enthält auf oberster Ebene: Harfe (in Node: module.exports).
   Beim Laden: nichts; nur Deklarationen. */
const Harfe=(()=>{
  const S_MIN=.45, S_MAX=2;            // Grenzen der Spannung (rund -690 bis +600 Cent); an den Grenzen hält der Wirbel an, nichts reißt
  const S_LOCKER=.9;                   // darunter hängt die Saite durch
  const S_ZU_STRAFF=1.5;               // darüber zittert sie und klingt schrill (rund +350 Cent)
  const HALTE_SCHWELLE=.25;            // kürzer gedrückt = Tipp (ein kleiner Schritt), länger = Halten (stetig)
  const ANLAUF=.8, ANLAUF_START=.3;    // beim Halten: erst langsam (30 Prozent des Tempos), nach 0,8 s volles Tempo
  const PULS_MAX=3;                    // schneller als 3 Schwebungen je Sekunde pulsiert der Schein nicht mehr (kein Flackern)
  const ZEIT_VIS=5;                    // sichtbare Schwingung in Hz bei s = 1 (Zeitlupe; echte Saiten schwingen hundertmal schneller)
  const KLANG=['synth','sample'];
  const KAMMER=[440,435];
  /* Töne der Saiten: der Name steht für die Dateien in audio/spiel/harfe/ und für die MIDI-Nummer (c4 = 60, a4 = 69). */
  const NOTEN={g3:55,c4:60,e4:64,g4:67,c5:72};
  const LISTEN={2:['c4','g4'],3:['c4','e4','g4'],4:['c4','e4','g4','c5']};
  /* Ablauf statt Stufen: Es beginnt immer mit dem Lichtzeichner (Lissajous-Figur). „latte“ = Lichtzeichner mit Messlatte (Skala, Worte, Zahlen), „gehoer“ = nur Saite und Stimmgabel.
     Die Messlatte wird dem Kind angeboten, wenn es länger nicht weiterkommt; „nach Gehör“ geht auf, wenn alle Saiten zügig und ohne Messlatte gestimmt sind. */
  const MODI={licht:{name:'Lichtzeichner'},latte:{name:'Lichtzeichner mit Messlatte'},gehoer:{name:'nach Gehör'}};
  const MAX_VERSTIMMUNG={licht:40,latte:40,gehoer:100};
  const GEMEINSAM={n:4,tolHz:.1,tempo:.15,fein:.0004,klang:'synth',weg2:0,start:1,kammer:440,nah:1,auto:2,zahlen:1,wellen:0,frei:0,latteBest:0,driftMax:2.5,wartS:40,wechsel:6,falsch:2,schnellS:25};
  const GRUND=m=>({modus:m,max:MAX_VERSTIMMUNG[m],...GEMEINSAM,nah:1,auto:m==='gehoer'?0:2});
  const VOR=GRUND('licht');
  const GRENZEN={n:[2,4],tolHz:[.05,1.5],tempo:[.05,.5],fein:[.0003,.01],start:[1,9999],max:[40,400],auto:[0,2],driftMax:[1,6],wartS:[10,300],wechsel:[2,20],falsch:[1,6],schnellS:[5,120]};
  const FLAGGEN=['nah','zahlen','wellen','weg2','frei','latteBest'];
  const klemme=(x,a,b)=>Math.max(a,Math.min(b,x));
  const gl=x=>{const t=klemme(x,0,1);return t*t*(3-2*t)};

  const frequenz=(f0,s)=>f0*Math.sqrt(klemme(s,S_MIN,S_MAX));
  const sollFrequenz=(midi,kammer=440)=>kammer*Math.pow(2,(midi-69)/12);
  const cent=s=>600*Math.log2(s);                       // Abstand zum Sollton: 1200*log2(f/f0) = 600*log2(s)
  const centVonFrequenz=(f,f0)=>1200*Math.log2(f/f0);
  const spannungVonCent=c=>Math.pow(2,c/600);
  const schwebung=(f1,f2)=>Math.abs(f1-f2);             // Schwebungen je Sekunde
  const gestimmt=(s,tol)=>Math.abs(cent(s))<=tol;
  const richtung=(s,tol)=>gestimmt(s,tol)?null:(s<1?'straffer':'lockerer');   // nur für die Hilfe „Richtung zeigen“

  /* Zustand der Saite fürs Auge. */
  const zustand=s=>s<S_LOCKER?'locker':s>=S_ZU_STRAFF?'zu_straff':'gespannt';
  const durchhang=s=>gl((S_LOCKER-s)/(S_LOCKER-S_MIN));               // 0 gerade, 1 ganz locker
  const zittern=s=>gl((s-S_ZU_STRAFF)/(S_MAX-S_ZU_STRAFF));           // 0 ruhig, 1 an der Grenze
  const schrill=zittern;                                              // dieselbe Größe für den Klang (Höhenanhebung)
  const schwingAmplitude=s=>1/Math.pow(klemme(s,S_MIN,S_MAX),.8);     // locker weit, straff eng (Faktor)
  const schwingFrequenz=s=>ZEIT_VIS*Math.sqrt(klemme(s,S_MIN,S_MAX)); // locker träge, straff schnell (sichtbar, in Hz)
  const winkel=s=>420*(s-1);
  /* Stimmschlüssel (Bild, waagerecht, Vierkant links): Ruhelage -35 Grad (schräg nach oben rechts), straffer = im Uhrzeigersinn, weich begrenzt auf rund -125 bis +55 Grad. */
  const schluesselWinkel=s=>-35+90*Math.tanh(cent(klemme(s,S_MIN,S_MAX))/250);                                          // Drehung von Wirbel und Schlüssel in Grad (rechts herum = straffer)

  /* Halten ändert stetig, ein Tipp um einen Schritt. weg(dauer) ist die Spannungsänderung nach `dauer` Sekunden Halten (nach der Schwelle) ohne Verlangsamung. */
  function weg(dauer,tempo){
    const t=Math.max(0,dauer), A=ANLAUF_START, T=ANLAUF;
    return tempo*(A*t+(1-A)*(t<T?t*t/(2*T):T/2+(t-T)));
  }
  const anlauf=t=>t<=0?ANLAUF_START:t<ANLAUF?ANLAUF_START+(1-ANLAUF_START)*t/ANLAUF:1;
  /* Nahe am Ziel (Hilfe „nah“) wird das Halten von selbst feiner: ab max(8 mal Toleranz, 30 Cent) Abstand langsamer, im Zielbereich nur noch 12 Prozent. */
  const NAH_MIN=.12;
  function tempoFaktor(c,tol){
    const a=Math.abs(c), oben=Math.max(8*tol,30);
    if(a>=oben)return 1;if(a<=tol)return NAH_MIN;
    return NAH_MIN+(1-NAH_MIN)*(a-tol)/(oben-tol);
  }
  const MECH={tempo:.15,fein:.0007,tol:2,nah:0};
  /* Ein Stück Halten: von der Spannung s, nach t Sekunden Halten (ab der Schwelle), dt Sekunden weiter, in Schritten von höchstens 1/120 s. */
  function haltenSchritt(s,r,t,dt,o){
    const w={...MECH,...o};let x=s,tt=t,rest=dt;
    while(rest>1e-9){
      const d=Math.min(rest,1/120), f=w.nah?tempoFaktor(cent(x),w.tol):1;
      x=klemme(x+r*w.tempo*anlauf(tt+d/2)*f*d,S_MIN,S_MAX);tt+=d;rest-=d;
    }
    return x;
  }
  /* Spannung nach dem Drücken von `dauer` Sekunden in Richtung r (+1 straffer, -1 lockerer), ausgehend von s0.
     Beim Drücken (losgelassen=false) ändert sich unter der Schwelle noch nichts; beim Loslassen unter der Schwelle gilt der Tipp. */
  function spannungNach(s0,r,dauer,o,losgelassen){
    const w={...MECH,...o};
    if(dauer<HALTE_SCHWELLE)return losgelassen?klemme(s0+r*w.fein,S_MIN,S_MAX):s0;
    return haltenSchritt(s0,r,0,dauer-HALTE_SCHWELLE,w);
  }

  /* Skala der Hilfe: Lage des Zeigers von -1 (ganz locker, unten) bis +1 (ganz straff, oben), gestaucht (Potenz 0,6), damit der Zielbereich groß genug ist. */
  const SKALA_R=300;
  const skalaPos=c=>Math.sign(c)*Math.min(1,Math.pow(Math.abs(c)/SKALA_R,.45));
  const imZiel=(c,tol)=>Math.abs(c)<=tol;
  /* Worte des Instrumentenbauers je Abstand (Cent) und Richtung; art: genau, fast, straffer, lockerer. */
  function richtungsWort(c,tol){
    const a=Math.abs(c);
    const art=a<=tol?'genau':a<=Math.max(3*tol,12)?'fast':c<0?'straffer':'lockerer';
    return{art,text:TEXTE.bauer[art],richtung:a<=tol?null:c<0?'straffer':'lockerer'};
  }
  /* Wellenbild: Perioden der Saitenwelle auf der Breite, in der die Gabelwelle WELLEN_N Perioden hat (Frequenzverhältnis = Wurzel(s)). */
  const WELLEN_N=7;
  const wellenPerioden=s=>WELLEN_N*Math.sqrt(klemme(s,S_MIN,S_MAX));

  /* Zufall mit Startzahl (mulberry32). */
  function zufall(seed){let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
  /* Anfangsspannungen: mal zu locker, mal zu straff (mindestens je eine, wenn n >= 2), verschieden weit, nie schon zu straff.
     max = größte Verstimmung in Cent (400 in der ersten Probe; Stufe 1: 200, rund ein Ganzton); zu locker 0,375 bis 1 mal max, zu straff 0,325 bis 0,825 mal max.
     ersteLocker: Saite 1 ist zu locker (die Einführung beginnt mit „straffer“). */
  function startSpannungen(seed,n,max=400,ersteLocker=false){
    const r=zufall(seed*7919+n), vz=[];
    for(let i=0;i<n;i++)vz.push(i===0?1:i===1?-1:(r()<.5?1:-1));
    for(let i=vz.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[vz[i],vz[j]]=[vz[j],vz[i]]}   // mischen
    if(ersteLocker&&vz[0]>0){const j=vz.indexOf(-1);vz[j]=1;vz[0]=-1}
    // je Richtung die Abstände gleichmäßig auf den Bereich verteilen (mit Streuung), damit sie verschieden weit sind; dann den Saiten zuordnen
    const BER={1:[.325*max,.825*max],'-1':[.375*max,max]}, aus=new Array(n);
    for(const z of [1,-1]){
      const idx=vz.map((v,i)=>v===z?i:-1).filter(i=>i>=0), m=idx.length;if(!m)continue;
      const slots=idx.map((_,k)=>BER[z][0]+(BER[z][1]-BER[z][0])*((k+.5+(r()-.5)*.5)/m));
      for(let i=slots.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]]}
      idx.forEach((i,k)=>{aus[i]=z*slots[k]});
    }
    return aus.map(spannungVonCent);
  }
  const saiten=(n,kammer=440)=>LISTEN[klemme(Math.round(n)||4,2,4)].map(id=>({id,midi:NOTEN[id],f0:sollFrequenz(NOTEN[id],kammer)}));

  /* Notennamen der Saiten wie im Notenspiel (`tonKnoepfe`): deutscher Name, je höherer Oktave bei gleichem Namen ein ′ mehr (g, c, g′, c′). */
  function notenNamen(ids){
    const ein=[...ids].sort((a,b)=>NOTEN[a]-NOTEN[b]), gesehen={}, aus={};
    for(const id of ein){const n=id[0]==='h'?'h':id[0];const r=gesehen[n]===undefined?0:gesehen[n]+1;gesehen[n]=r;aus[id]=n+'\u2032'.repeat(r)}
    return aus;
  }
  /* Zahlen als Zusatzwissen: Notenname, Zielfrequenz und jetzige Frequenz, auf ganze Hertz gerundet. */
  function anzeigeZahlen(sa,s,namen){
    return{note:namen[sa.id],ziel:Math.round(sa.f0),jetzt:Math.round(frequenz(sa.f0,s))};
  }
  /* Freischaltung: „nach Gehör“ geht auf, wenn alle Saiten zügig und ohne Messlatte gestimmt sind; frei=1 schaltet alles frei. */
  const STAND_LEER={gehoer:false,zuletzt:null};
  const gehoerFrei=(stand,w)=>!!(w&&w.frei)||!!(stand&&stand.gehoer);
  const standGehoer=stand=>({...STAND_LEER,...stand,gehoer:true});
  const standWahl=(stand,modus)=>({...STAND_LEER,...stand,zuletzt:modus});
  function standLesen(text){
    try{const o=JSON.parse(text);if(!o||typeof o!=='object')return{...STAND_LEER};
      return{gehoer:o.gehoer===true,zuletzt:['licht','gehoer'].includes(o.zuletzt)?o.zuletzt:null}}catch(e){return{...STAND_LEER}}
  }
  const SPERRSATZ='Stimme die Harfe mit dem Lichtzeichner, ohne Messlatte, und wenn es gut läuft, kannst du es nach Gehör versuchen.';
  const FREISCHALT_SATZ='Du hast ein feines Auge und ein feines Ohr. Willst du es einmal ganz ohne Lichtzeichner versuchen, nur mit der Stimmgabel?';
  const LOB_SATZ='Das hast du fein gemacht! Jede Saite singt jetzt ihren richtigen Ton.';
  const WISSEN_HZ='Hertz zählt, wie oft die Saite in einer Sekunde hin- und herschwingt. Je straffer, desto öfter.';
  const WISSEN_LISSAJOUS='Herr Lissajous aus Paris hat das vor über dreißig Jahren erfunden: Mit Stimmgabeln und Spiegeln malte er Töne mit Licht.';
  const WISSEN_RESONANZ='Ein Papierreiter hüpft nur, wenn die Saite genau den Ton der Gabel hat: Sie schwingt dann mit. Das nennt man Resonanz.';

  /* ---- Lichtfigur (Lissajous): x = sin(2π f_Saite t), y = sin(2π f_Gabel t + φ). Gezeichnet wird die Figur mit der Phasendrift der Schwebung, nicht der Ton selbst. ---- */
  const PHI_RUHE=.32*Math.PI;                          // feste Ruhelage bei gleichem Ton: eine schräge Ellipse
  const drift=(fSaite,fGabel)=>fSaite-fGabel;          // Hz, positiv = Saite zu hoch
  const drehrichtung=delta=>delta>0?'rechts':delta<0?'links':null;   // zu hoch: rechts herum, zu tief: links herum
  /* Sichtbare Drift: höchstens driftMax je Sekunde (bei größerem Abstand bleibt sie lesbar); darüber „zerfließt“ die Figur zu einem Rechteck (glatt 0 bis 1). */
  function driftAnzeige(delta,max){
    const a=Math.abs(delta);
    return{rate:Math.sign(delta)*Math.min(a,max),zerfliesst:klemme((a-max)/3,0,1)};
  }
  const figurZustand=(delta,tolHz,max)=>{const a=Math.abs(delta);return a<=tolHz?'steht':a<=max?'nah':'weit'};
  const figurPhi=theta=>PHI_RUHE-theta;                // theta: Drehwinkel der Drift (rechts herum positiv)
  function lissajousPunkte(phi,n){const p=[];for(let k=0;k<=n;k++){const t=2*Math.PI*k/n;p.push([Math.sin(t),Math.sin(t+phi)])}return p}
  const tolCent=(f0,hz)=>1200*Math.log2(1+hz/f0);       // Toleranz: erlaubte Drift in Hz, umgerechnet in Cent der jeweiligen Saite

  /* ---- Das Angebot der Messlatte: reine Regel mit einstellbaren Werten ---- */
  const angebotNeu=()=>({t0:null,letzteRichtung:0,wechsel:0,falsch:0,angeboten:false,abgelehntBis:null,angenommen:false});
  function angebotAktion(st,r,jetzt){                  // jede Bedienung (Halten oder Tipp) der Saite; r = +1 straffer, -1 lockerer
    if(st.t0==null)st.t0=jetzt;
    if(st.letzteRichtung&&r!==st.letzteRichtung)st.wechsel++;
    st.letzteRichtung=r;return st;
  }
  /* wartS Sekunden seit der ersten Bedienung dieser Saite oder mehr als `wechsel` Richtungswechsel; je Saite höchstens einmal, nach „Ich probiere noch“ frühestens wartS Sekunden später wieder;
     nie, wenn die Saite schon gestimmt ist oder die Messlatte steht. */
  function angebotFaellig(st,jetzt,o,ok,latte){
    if(ok||latte||st.t0==null||st.angenommen)return false;
    const grund=jetzt-st.t0>=o.wartS*1000||st.wechsel>o.wechsel||st.falsch>=o.falsch;
    if(st.abgelehntBis!=null)return jetzt>=st.abgelehntBis&&grund;
    if(st.angeboten)return false;
    return grund;
  }
  const angebotFalsch=(st,jetzt)=>{st.falsch++;if(st.t0==null&&jetzt!=null)st.t0=jetzt;return st};          // eine Bestätigung, die nicht stimmte (Probe mit dem Papier-Reiter)
  const angebotGemacht=st=>{st.angeboten=true;st.abgelehntBis=null;return st};
  const angebotAbgelehnt=(st,jetzt,o)=>{st.abgelehntBis=jetzt+o.wartS*1000;st.wechsel=0;st.falsch=0;st.t0=jetzt;return st};   // nach „Ich probiere noch“ zählt es neu
  /* Zügig und ohne Messlatte: Mittel der Zeiten je Saite (Sekunden) unter schnellS. */
  const schnellGeschafft=(zeiten,latteBenutzt,o)=>!latteBenutzt&&zeiten.length>0&&zeiten.reduce((a,b)=>a+b,0)/zeiten.length<o.schnellS;

  /* ---- Papier-Reiter ---- */
  const REITER_ZITTER_VIELFACH=4;
  const reiterZittern=(c,tolC)=>klemme(1-(Math.abs(c)-tolC)/(REITER_ZITTER_VIELFACH*tolC),0,1);   // 1 im Zielbereich, 0 ab 5 mal Toleranz
  const REITER_T_ZITTER=.5, REITER_T_FALL=.55;
  /* Hüpfen: erst Zittern (0,5 s), dann fällt er in einem Bogen nach unten (0,55 s) und liegt. fall = Höhe des Falls in Bildpunkten. */
  function reiterHupf(t,fall){
    if(t<=0)return{dx:0,dy:0,rot:0,fertig:false};
    if(t<REITER_T_ZITTER){const a=Math.sin(Math.PI*t/REITER_T_ZITTER);return{dx:3*a*Math.sin(2*Math.PI*22*t),dy:-5*a,rot:6*a*Math.sin(2*Math.PI*18*t),fertig:false}}
    const p=klemme((t-REITER_T_ZITTER)/REITER_T_FALL,0,1);
    return{dx:30*p,dy:fall*p*p,rot:80*p,fertig:p>=1};
  }

  /* Samples: Name der Datei zu einer MIDI-Nummer (deutsche Schreibung ohne Kreuz, h statt b), nächster vorhandener Ton g3 (55) bis c7 (96). */
  const NAMEN=['c','cis','d','dis','e','f','fis','g','gis','a','ais','h'];
  const SAMPLE_MIN=55, SAMPLE_MAX=96;
  const sampleMidi=f=>klemme(Math.round(69+12*Math.log2(f/440)),SAMPLE_MIN,SAMPLE_MAX);
  const sampleName=m=>NAMEN[((m%12)+12)%12]+(Math.floor(m/12)-1);

  /* Adresse und Text der Einstellungen: erst die Voreinstellung des Modus, dann einzelne Angaben der Adresse. */
  function werteLesen(suche){
    const p=new URLSearchParams(suche||'');
    const m=['licht','latte','gehoer'].includes(p.get('modus'))?p.get('modus'):'licht', w=GRUND(m);
    for(const k of ['n','tolHz','tempo','fein','start','max','auto','driftMax','wartS','wechsel','falsch','schnellS']){
      if(!p.has(k)||p.get(k)==='')continue;const x=Number(p.get(k));if(Number.isFinite(x))w[k]=klemme(x,GRENZEN[k][0],GRENZEN[k][1])}
    w.n=Math.round(w.n);w.start=Math.round(w.start);w.auto=Math.round(w.auto);w.wechsel=Math.round(w.wechsel);w.falsch=Math.round(w.falsch);
    if(KLANG.includes(p.get('klang')))w.klang=p.get('klang');
    if(KAMMER.includes(Number(p.get('kammer'))))w.kammer=Number(p.get('kammer'));
    for(const k of FLAGGEN){if(p.get(k)==='1')w[k]=1;else if(p.get(k)==='0')w[k]=0}
    return w;
  }
  function werteSchreiben(w){
    const p=new URLSearchParams(), g=GRUND(w.modus||'licht');
    if(g.modus!=='licht')p.set('modus',g.modus);
    for(const k of Object.keys(g))if(k!=='modus'&&w[k]!==g[k])p.set(k,String(w[k]));
    return p.toString();
  }
  const werteText=w=>['Harfe stimmen über die Spannung (Werkstatt)',
    'Start: '+MODI[w.modus].name,
    'Saiten: '+w.n+', Toleranz: '+w.tolHz+' Hz Drift (Stillstand der Figur), größte Verstimmung am Anfang: '+w.max+' Cent, Tempo des Drehens: '+w.tempo+' Spannung je Sekunde, Feinschritt (Tipp): '+w.fein,
    'Lichtfigur: größte sichtbare Drift '+w.driftMax+' Hz; Messlatte wird angeboten nach '+w.wartS+' s, mehr als '+w.wechsel+' Richtungswechseln oder '+w.falsch+' Bestätigungen, die nicht stimmten; „nach Gehör“ geht auf bei weniger als '+w.schnellS+' s je Saite im Mittel ohne Messlatte',
    'Hilfen: mit Messlatte auch erst bestätigen '+(w.latteBest?'an':'aus')+', Zahlen (Note, Frequenz) '+(w.zahlen?'an':'aus')+', feiner nahe am Ziel '+(w.nah?'an':'aus')+', Klang beim Halten und Loslassen '+['aus','Saite','Saite und Stimmgabel'][w.auto]+', Wellenbild zum Vergleich '+(w.wellen?'an':'aus'),
    'Klangquelle: '+(w.klang==='synth'?'gezupfte Saite aus Web Audio (Obertonreihe mit Abklingen)':'Harfentöne des Spiels (Sample)')+', Kammerton: a1 = '+w.kammer+' Hz',
    'Zweiter Weg (kleine Harfe): '+(w.weg2?'an':'aus')+', Startzahl: '+w.start+(w.frei?', alles freigeschaltet (frei=1)':'')].join('\n');


  /* ---- Dialog des Instrumentenbauers (ungesprochen; er duzt das Kind, das Kind siezt ihn; höchstens zwei Sätze je Sprechblase; nichts ist Pflicht) ---- */
  const DIALOG={
    start:{text:'Das ist mein Lichtzeichner aus Paris: Der Lichtpunkt malt, wie Saite und Stimmgabel zusammen schwingen. Dreh am Wirbel, bis die Figur ganz stillsteht.',
      optionen:[{text:'Zeigen Sie es mir!',ende:true},{text:'Warum klingt eine Saite höher, wenn man sie spannt?',weiter:'spannung'},{text:'Was ist das für ein Lichtzeichner?',weiter:'licht'},{text:'Wozu ist der Papierreiter da?',weiter:'reiter'}]},
    spannung:{text:'Eine straffe Saite federt schneller zurück. Darum schwingt sie öfter in der Sekunde, und der Ton wird höher.',
      optionen:[{text:'Aha! Zeigen Sie es mir!',ende:true},{text:'Und der Lichtzeichner?',weiter:'licht'}]},
    licht:{text:'Den hat Herr Lissajous in Paris erfunden: Er malt mit Licht, wie zwei Töne zusammenpassen. Klingen sie gleich, steht die Figur still.',
      optionen:[{text:'Und wenn die Figur wandert?',weiter:'wandert'},{text:'Und wie stimmen Sie, wenn das Licht aus ist?',weiter:'gehoer'},{text:'Zeigen Sie es mir!',ende:true}]},
    wandert:{text:'Dann klingen Saite und Gabel verschieden: Je schneller sie wandert, desto weiter sind sie auseinander. Wohin sie läuft, verrät dir, ob die Saite zu hoch oder zu tief ist.',
      optionen:[{text:'Das probiere ich aus. Zeigen Sie es mir!',ende:true},{text:'Und wozu der Papierreiter?',weiter:'reiter'}]},
    reiter:{text:'Siehst du den Papierstreifen auf der Saite? Er hüpft nur herunter, wenn die Saite genau den Ton der Gabel hat: Dann schwingt sie mit.',
      optionen:[{text:'Zeigen Sie es mir!',ende:true},{text:'Und wie stimmen Sie, wenn das Licht aus ist?',weiter:'gehoer'}]},
    gehoer:{text:'Dann höre ich auf das Wummern: Zwei fast gleiche Töne schwellen laut und leise. Wird es langsamer, bin ich nah dran.',
      optionen:[{text:'Zeigen Sie es mir!',ende:true},{text:'Noch etwas anderes?',weiter:'start'}]}};
  /* Notizbuch-Einträge, die das Kind beim Stimmen erwirbt (die Probe zeigt sie als kleine Meldung „Notiert“) */
  const NOTIZBUCH={
    spannung:{titel:'Spannung und Tonhöhe',text:'Je straffer eine Saite gespannt ist, desto höher klingt sie.'},
    lichtzeichner:{titel:'Der Lichtzeichner',text:'Wandert die Figur, klingen Saite und Gabel verschieden. Steht sie still, klingen sie gleich.'},
    reiter:{titel:'Der Papierreiter',text:'Er hüpft von der Saite, wenn sie genau den Ton der Gabel hat. Dann schwingt sie mit.'}};

  const TEXTE={
    einfuehrung:['Das ist mein Lichtzeichner aus Paris: Der Lichtpunkt malt, wie Saite und Stimmgabel zusammen schwingen.',
      'Dreh am Wirbel, bis die Figur ganz stillsteht. Dann stimmt die Saite.'],
    hinweis:'Dreh am Wirbel, bis die Figur ganz stillsteht. Wenn du meinst, dass es stimmt, sag es mir.',
    bestaetigen:'Die Saite stimmt!',
    probe:{start:'Ich schlage die Gabel an …',gestimmt:'Der Reiter hüpft: Die Saite stimmt!',noch:'Der Reiter bleibt sitzen. Die Figur wandert noch ein wenig: Schau genau hin.',nochGehoer:'Hör noch einmal auf das Wummern.'},
    reiterErstes:'Siehst du? Jetzt schwingt die Saite mit der Gabel mit, und der Papierreiter hüpft.',
    angebot:'Soll ich dir meine Messlatte danebenstellen?',angebotJa:'Ja, gern',angebotNein:'Ich probiere noch',
    bauer:{genau:'Genau so!',fast:'Fast! Nur noch ein kleines Stück.',straffer:'Noch etwas straffer!',lockerer:'Ein wenig lockerer!'},
    warnung:'Vorsicht, nicht zu straff!',
    schluss:'Das hast du fein gemacht! Jede Saite singt jetzt ihren richtigen Ton.',
    gehoer:'Jetzt nur mit der Stimmgabel: Zupf die Saite, lass die Gabel klingen und hör auf das Wummern.'};
  function ansage(nr,n,ok,w,s){
    let t='Saite '+nr+' von '+n+', '+(ok?'gestimmt':'noch nicht gestimmt');
    return t;
  }

  return{S_MIN,S_MAX,S_LOCKER,S_ZU_STRAFF,HALTE_SCHWELLE,ANLAUF,ANLAUF_START,KLANG,KAMMER,NOTEN,LISTEN,VOR,GRENZEN,TEXTE,
    klemme,schluesselWinkel,frequenz,sollFrequenz,cent,centVonFrequenz,spannungVonCent,schwebung,gestimmt,richtung,zustand,durchhang,zittern,schrill,schwingAmplitude,schwingFrequenz,winkel,
    weg,anlauf,tempoFaktor,haltenSchritt,spannungNach,skalaPos,SKALA_R,imZiel,richtungsWort,wellenPerioden,WELLEN_N,MODI,GRUND,FLAGGEN,NAH_MIN,notenNamen,anzeigeZahlen,STAND_LEER,gehoerFrei,standGehoer,standWahl,standLesen,SPERRSATZ,FREISCHALT_SATZ,PHI_RUHE,drift,drehrichtung,driftAnzeige,figurZustand,figurPhi,lissajousPunkte,tolCent,angebotNeu,angebotAktion,angebotFaellig,angebotGemacht,angebotAbgelehnt,angebotFalsch,schnellGeschafft,reiterZittern,reiterHupf,REITER_T_ZITTER,REITER_T_FALL,WISSEN_HZ,DIALOG,NOTIZBUCH,WISSEN_LISSAJOUS,WISSEN_RESONANZ,LOB_SATZ,zufall,startSpannungen,saiten,sampleMidi,sampleName,werteLesen,werteSchreiben,werteText,ansage};
})();
if(typeof module!=='undefined')module.exports=Harfe;
