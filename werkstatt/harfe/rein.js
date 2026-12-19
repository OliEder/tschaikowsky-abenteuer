"use strict";
/* Reine Rechenteile der Werkstatt „Harfe stimmen über die Spannung“ (laufen in Node und im Browser; getestet in tests/werkstatt-harfe.test.js).
   Spannung s ist relativ: 1 = Sollspannung der Saite (dann klingt sie wie ihr Sollton f0). Länge und Masse der Saite bleiben gleich,
   darum gilt f = f0 * Wurzel(s) (Saitengesetz: Frequenz proportional zur Wurzel aus der Spannung). Zeiten in Sekunden, Abstände in Cent. */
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
  /* Stufen: 1 „mit Hilfe“ (Voreinstellung, alle Hilfen an), 2 „mit Lichtschein“ (die erste Probe), 3 „nach Gehör“ (kein Schein). Die Hilfen sind einzeln schaltbar. */
  const STUFEN={
    1:{name:'mit Hilfe',n:4,tol:15,max:200,skala:1,bauer:1,wellen:1,nah:1,auto:1,schein:1,hilfe:0,zahlen:1},
    2:{name:'mit Lichtschein',n:4,tol:6,max:400,skala:0,bauer:0,wellen:0,nah:0,auto:0,schein:1,hilfe:0,zahlen:0},
    3:{name:'nach Gehör',n:4,tol:6,max:400,skala:0,bauer:0,wellen:0,nah:0,auto:0,schein:0,hilfe:0,zahlen:0}};
  const GEMEINSAM={tempo:.15,fein:.004,klang:'synth',weg2:0,start:1,kammer:440,sperre2:0,frei:0};
  const GRUND=st=>{const p={...STUFEN[st]};delete p.name;return{stufe:st,...p,...GEMEINSAM}};
  const VOR=GRUND(1);
  const GRENZEN={n:[2,4],tol:[2,30],tempo:[.05,.5],fein:[.001,.02],start:[1,9999],max:[100,400],auto:[0,2]};
  const FLAGGEN=['skala','bauer','wellen','nah','schein','hilfe','weg2','zahlen','sperre2','frei'];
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
  /* Nahe am Ziel (Hilfe „nah“) wird das Halten von selbst feiner: ab 4 mal Toleranz Abstand langsamer, im Zielbereich nur noch 30 Prozent. */
  const NAH_MIN=.3;
  function tempoFaktor(c,tol){
    const a=Math.abs(c);
    if(a>=4*tol)return 1;if(a<=tol)return NAH_MIN;
    return NAH_MIN+(1-NAH_MIN)*(a-tol)/(3*tol);
  }
  const MECH={tempo:.15,fein:.004,tol:15,nah:0};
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
  const skalaPos=c=>Math.sign(c)*Math.min(1,Math.pow(Math.abs(c)/SKALA_R,.6));
  const imZiel=(c,tol)=>Math.abs(c)<=tol;
  /* Worte des Instrumentenbauers je Abstand (Cent) und Richtung; art: genau, fast, straffer, lockerer. */
  function richtungsWort(c,tol){
    const a=Math.abs(c);
    const art=a<=tol?'genau':a<=3*tol?'fast':c<0?'straffer':'lockerer';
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

  /* Schein an der Saite: ruhig (Ton stimmt), pulsierend im Takt der Schwebung (bis PULS_MAX) oder unruhig (zu weit weg, kein Takt). */
  function scheinArt(f,f0,tol){
    const c=Math.abs(centVonFrequenz(f,f0));
    if(c<=tol)return'ruhig';
    return schwebung(f,f0)<=PULS_MAX?'puls':'unruhig';
  }
  const scheinWert=phase=>.5+.5*Math.cos(phase);                      // 0 bis 1, weich (kein Ein/Aus)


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
  /* Freischaltung der Stufen: Stufe 1 immer; Stufe 2 von Anfang an (oder, mit Schalter sperre2, erst nach einer ganz gestimmten Stufe 1); Stufe 3 erst nach einer ganz gestimmten Stufe 2; frei=1 schaltet alles frei. */
  const STAND_LEER={fertig:{},zuletzt:null};
  function stufeFrei(st,stand,w){
    const f=(stand&&stand.fertig)||{};
    if(w&&w.frei)return true;
    if(st===1)return true;
    if(st===2)return!(w&&w.sperre2)||!!f[1];
    if(st===3)return!!f[2];
    return false;
  }
  const standFertig=(stand,st)=>({...STAND_LEER,...stand,fertig:{...((stand&&stand.fertig)||{}),[st]:true}});
  const standWahl=(stand,st)=>({...STAND_LEER,...stand,zuletzt:st});
  function standLesen(text){
    try{const o=JSON.parse(text);if(!o||typeof o!=='object')return{...STAND_LEER,fertig:{}};
      const fertig={};for(const k of [1,2,3])if(o.fertig&&o.fertig[k]===true)fertig[k]=true;
      return{fertig,zuletzt:[1,2,3].includes(o.zuletzt)?o.zuletzt:null}}catch(e){return{...STAND_LEER,fertig:{}}}
  }
  const SPERRSATZ={2:'Stimme die Harfe einmal mit Hilfe, dann kannst du es mit Lichtschein versuchen.',3:'Stimme die Harfe einmal mit Lichtschein, dann kannst du es nach Gehör versuchen.'};
  const FREISCHALT_SATZ='Du hast ein feines Ohr. Willst du es einmal ganz ohne Hilfe versuchen?';
  const WISSEN_HZ='Hertz zählt, wie oft die Saite in einer Sekunde hin- und herschwingt. Je straffer, desto öfter.';

  /* Samples: Name der Datei zu einer MIDI-Nummer (deutsche Schreibung ohne Kreuz, h statt b), nächster vorhandener Ton g3 (55) bis c7 (96). */
  const NAMEN=['c','cis','d','dis','e','f','fis','g','gis','a','ais','h'];
  const SAMPLE_MIN=55, SAMPLE_MAX=96;
  const sampleMidi=f=>klemme(Math.round(69+12*Math.log2(f/440)),SAMPLE_MIN,SAMPLE_MAX);
  const sampleName=m=>NAMEN[((m%12)+12)%12]+(Math.floor(m/12)-1);

  /* Adresse und Text der Einstellungen: erst die Voreinstellung der Stufe, dann einzelne Angaben der Adresse. */
  function werteLesen(suche){
    const p=new URLSearchParams(suche||'');
    const st=[1,2,3].includes(Number(p.get('stufe')))?Number(p.get('stufe')):1, w=GRUND(st);
    for(const k of ['n','tol','tempo','fein','start','max','auto']){
      if(!p.has(k)||p.get(k)==='')continue;const x=Number(p.get(k));if(Number.isFinite(x))w[k]=klemme(x,GRENZEN[k][0],GRENZEN[k][1])}
    w.n=Math.round(w.n);w.start=Math.round(w.start);w.auto=Math.round(w.auto);
    if(KLANG.includes(p.get('klang')))w.klang=p.get('klang');
    if(KAMMER.includes(Number(p.get('kammer'))))w.kammer=Number(p.get('kammer'));
    for(const k of FLAGGEN){if(p.get(k)==='1')w[k]=1;else if(p.get(k)==='0')w[k]=0}
    return w;
  }
  function werteSchreiben(w){
    const p=new URLSearchParams(), g=GRUND(w.stufe||1);
    if(g.stufe!==1)p.set('stufe',String(g.stufe));
    for(const k of Object.keys(g))if(k!=='stufe'&&w[k]!==g[k])p.set(k,String(w[k]));
    return p.toString();
  }
  const werteText=w=>['Harfe stimmen über die Spannung (Werkstatt)',
    'Stufe '+w.stufe+' „'+STUFEN[w.stufe].name+'“',
    'Saiten: '+w.n+', Toleranz: ±'+w.tol+' Cent, größte Verstimmung am Anfang: '+w.max+' Cent, Tempo des Drehens: '+w.tempo+' Spannung je Sekunde, Feinschritt (Tipp): '+w.fein,
    'Hilfen: Zahlen (Note, Frequenz) '+(w.zahlen?'an':'aus')+', Skala '+(w.skala?'an':'aus')+', Instrumentenbauer '+(w.bauer?'an':'aus')+', Wellenbild '+(w.wellen?'an':'aus')+', feiner nahe am Ziel '+(w.nah?'an':'aus')+', Klang beim Loslassen '+['aus','Saite','Saite und Stimmgabel'][w.auto]+', Lichtschein '+(w.schein?'an':'aus'),
    'Klangquelle: '+(w.klang==='synth'?'gezupfte Saite aus Web Audio (Obertonreihe mit Abklingen)':'Harfentöne des Spiels (Sample)')+', Kammerton: a1 = '+w.kammer+' Hz',
    'Richtung zeigen (Knopf mit Rand): '+(w.hilfe?'an':'aus')+', zweiter Weg (kleine Harfe): '+(w.weg2?'an':'aus')+', Startzahl: '+w.start,'Freischaltung: Stufe 2 '+(w.sperre2?'erst nach Stufe 1':'von Anfang an')+', Stufe 3 nach einmal ganz gestimmter Stufe 2'+(w.frei?' (hier alles frei geschaltet)':'')].join('\n');

  const TEXTE={
    einfuehrung:['Je straffer die Saite gespannt ist, desto höher klingt sie. Das hörst du gleich selbst.',
      'Mit dem Stimmschlüssel drehe ich am Wirbel. Meine Stimmgabel gibt dir den richtigen Ton: Zupf die Saite und lass beide zusammen klingen.',
      'Hör auf das Wummern: Wird es langsamer, bist du nah dran. Wenn es ganz ruhig klingt, stimmt die Saite.'],
    bauer:{genau:'Genau so!',fast:'Fast! Nur noch ein kleines Stück.',straffer:'Noch etwas straffer!',lockerer:'Ein wenig lockerer!'},
    intro0Locker:'Halte „lockerer“ gedrückt. Der Zeiger sinkt, und der Ton wird tiefer.',
    intro:['Halte „straffer“ gedrückt. Der Zeiger steigt, und der Ton wird höher.','Lass los, wenn der Zeiger im grünen Feld ist.','Jetzt du: Probier die nächste Saite.'],
    warnung:'Vorsicht, nicht zu straff!',
    schluss:'Das hast du fein gemacht! Jede Saite singt jetzt ihren richtigen Ton.'};
  function ansage(nr,n,ok,w,s){
    let t='Saite '+nr+' von '+n+', '+(ok?'gestimmt':'noch nicht gestimmt');
    if(!ok&&w&&w.hilfe&&s!=null)t+=', '+(s<1?'noch zu locker':'noch zu straff');
    return t;
  }

  return{S_MIN,S_MAX,S_LOCKER,S_ZU_STRAFF,HALTE_SCHWELLE,ANLAUF,ANLAUF_START,PULS_MAX,KLANG,KAMMER,NOTEN,LISTEN,VOR,GRENZEN,TEXTE,
    klemme,schluesselWinkel,frequenz,sollFrequenz,cent,centVonFrequenz,spannungVonCent,schwebung,gestimmt,richtung,zustand,durchhang,zittern,schrill,schwingAmplitude,schwingFrequenz,winkel,
    weg,anlauf,tempoFaktor,haltenSchritt,spannungNach,skalaPos,SKALA_R,imZiel,richtungsWort,wellenPerioden,WELLEN_N,STUFEN,GRUND,FLAGGEN,NAH_MIN,notenNamen,anzeigeZahlen,STAND_LEER,stufeFrei,standFertig,standWahl,standLesen,SPERRSATZ,FREISCHALT_SATZ,WISSEN_HZ,zufall,startSpannungen,saiten,scheinArt,scheinWert,sampleMidi,sampleName,werteLesen,werteSchreiben,werteText,ansage};
})();
if(typeof module!=='undefined')module.exports=Harfe;
