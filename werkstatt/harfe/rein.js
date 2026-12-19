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
  const NOTEN={g3:55,c4:60,g4:67,c5:72};
  const LISTEN={2:['c4','g4'],3:['c4','g4','c5'],4:['g3','c4','g4','c5']};
  const VOR={n:4,tol:6,tempo:.15,fein:.004,klang:'synth',hilfe:0,weg2:0,start:1,kammer:440};
  const GRENZEN={n:[2,4],tol:[2,20],tempo:[.05,.5],fein:[.001,.02],start:[1,9999]};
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
  const winkel=s=>420*(s-1);                                          // Drehung von Wirbel und Schlüssel in Grad (rechts herum = straffer)

  /* Halten ändert stetig, ein Tipp um einen Schritt. weg(dauer) ist die Spannungsänderung nach `dauer` Sekunden Halten (nach der Schwelle). */
  function weg(dauer,tempo){
    const t=Math.max(0,dauer), A=ANLAUF_START, T=ANLAUF;
    return tempo*(A*t+(1-A)*(t<T?t*t/(2*T):T/2+(t-T)));
  }
  /* Spannung nach dem Drücken von `dauer` Sekunden in Richtung r (+1 straffer, -1 lockerer), ausgehend von s0.
     Beim Drücken (losgelassen=false) ändert sich unter der Schwelle noch nichts; beim Loslassen unter der Schwelle gilt der Tipp. */
  function spannungNach(s0,r,dauer,o,losgelassen){
    const w={...VOR,...o};
    let d;
    if(dauer<HALTE_SCHWELLE)d=losgelassen?w.fein:0;
    else d=weg(dauer-HALTE_SCHWELLE,w.tempo);
    return klemme(s0+r*d,S_MIN,S_MAX);
  }

  /* Zufall mit Startzahl (mulberry32). */
  function zufall(seed){let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
  /* Anfangsspannungen: mal zu locker, mal zu straff (mindestens je eine, wenn n >= 2), verschieden weit, nie weniger als 120 Cent daneben,
     nie schon im Bereich „zu straff“. */
  function startSpannungen(seed,n){
    const r=zufall(seed*7919+n), vz=[];
    for(let i=0;i<n;i++)vz.push(i===0?1:i===1?-1:(r()<.5?1:-1));
    for(let i=vz.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[vz[i],vz[j]]=[vz[j],vz[i]]}   // mischen
    // je Richtung die Abstände gleichmäßig auf den Bereich verteilen (mit Streuung), damit sie verschieden weit sind; dann den Saiten zuordnen
    const BER={1:[130,330],'-1':[150,400]}, aus=new Array(n);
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

  /* Samples: Name der Datei zu einer MIDI-Nummer (deutsche Schreibung ohne Kreuz, h statt b), nächster vorhandener Ton g3 (55) bis c7 (96). */
  const NAMEN=['c','cis','d','dis','e','f','fis','g','gis','a','ais','h'];
  const SAMPLE_MIN=55, SAMPLE_MAX=96;
  const sampleMidi=f=>klemme(Math.round(69+12*Math.log2(f/440)),SAMPLE_MIN,SAMPLE_MAX);
  const sampleName=m=>NAMEN[((m%12)+12)%12]+(Math.floor(m/12)-1);

  /* Adresse und Text der Einstellungen. */
  function werteLesen(suche){
    const p=new URLSearchParams(suche||''), w={...VOR};
    const zahl=(k)=>{if(!p.has(k))return;const x=Number(p.get(k));if(Number.isFinite(x))w[k]=klemme(x,GRENZEN[k][0],GRENZEN[k][1])};
    zahl('n');w.n=Math.round(w.n);zahl('tol');zahl('tempo');zahl('fein');zahl('start');w.start=Math.round(w.start);
    if(KLANG.includes(p.get('klang')))w.klang=p.get('klang');
    if(KAMMER.includes(Number(p.get('kammer'))))w.kammer=Number(p.get('kammer'));
    w.hilfe=p.get('hilfe')==='1'?1:0;w.weg2=p.get('weg2')==='1'?1:0;
    return w;
  }
  function werteSchreiben(w){
    const p=new URLSearchParams();
    for(const k of Object.keys(VOR))if(w[k]!==VOR[k])p.set(k,String(w[k]));
    return p.toString();
  }
  const werteText=w=>['Harfe stimmen über die Spannung (Werkstatt)',
    'Saiten: '+w.n+', Toleranz: ±'+w.tol+' Cent, Tempo des Drehens: '+w.tempo+' Spannung je Sekunde, Feinschritt (Tipp): '+w.fein,
    'Klangquelle: '+(w.klang==='synth'?'gezupfte Saite aus Web Audio (Obertonreihe mit Abklingen)':'Harfentöne des Spiels (Sample)')+', Kammerton: a1 = '+w.kammer+' Hz',
    'Hilfe „Richtung zeigen“: '+(w.hilfe?'an':'aus')+', zweiter Weg (kleine Harfe): '+(w.weg2?'an':'aus')+', Startzahl: '+w.start].join('\n');

  const TEXTE={
    einfuehrung:['Je straffer die Saite gespannt ist, desto höher klingt sie. Das hörst du gleich selbst.',
      'Mit dem Stimmschlüssel drehe ich am Wirbel. Meine Stimmgabel gibt dir den richtigen Ton: Zupf die Saite und lass beide zusammen klingen.',
      'Hör auf das Wummern: Wird es langsamer, bist du nah dran. Wenn es ganz ruhig klingt, stimmt die Saite.'],
    warnung:'Vorsicht, nicht zu straff!',
    schluss:'Das hast du fein gemacht! Jede Saite singt jetzt ihren richtigen Ton.'};
  function ansage(nr,n,ok,w,s){
    let t='Saite '+nr+' von '+n+', '+(ok?'gestimmt':'noch nicht gestimmt');
    if(!ok&&w&&w.hilfe&&s!=null)t+=', '+(s<1?'noch zu locker':'noch zu straff');
    return t;
  }

  return{S_MIN,S_MAX,S_LOCKER,S_ZU_STRAFF,HALTE_SCHWELLE,ANLAUF,ANLAUF_START,PULS_MAX,KLANG,KAMMER,NOTEN,LISTEN,VOR,GRENZEN,TEXTE,
    klemme,frequenz,sollFrequenz,cent,centVonFrequenz,spannungVonCent,schwebung,gestimmt,richtung,zustand,durchhang,zittern,schrill,schwingAmplitude,schwingFrequenz,winkel,
    weg,spannungNach,zufall,startSpannungen,saiten,scheinArt,scheinWert,sampleMidi,sampleName,werteLesen,werteSchreiben,werteText,ansage};
})();
if(typeof module!=='undefined')module.exports=Harfe;
