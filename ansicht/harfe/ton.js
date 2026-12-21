"use strict";
/* Klang „Harfe stimmen“ (Spiel und Werkstatt, nur im Browser, Web Audio). HarfeTon.neu(ctx, opt) liefert die Klangquellen (opt.basis: Pfad zu audio/spiel/, opt.stumm(): true = kein Ton):
   saite(f)         gezupfte Saite, Frequenz f in Hz; während sie klingt, kann man ihre Frequenz weiterdrehen (setzeF), wie beim echten Stimmen
   gabel(f)         Stimmgabel: ein reiner Sinuston, klingt rund 5 s
   kleineHarfe(f)   die schon gestimmte kleine Harfe (zweiter Weg): Saitenklang, klingt rund 14 s
   Klangquellen für die Saite: 'synth' (Obertonreihe mit Abklingen, höhere Teiltöne klingen schneller ab) und 'sample' (die Einzeltöne
   audio/spiel/harfe/, immer der nächste Halbton, Abspielrate nach Frequenz, höchstens ±3 Prozent, mit der gemessenen Stimmung des Tons).
   Alles steht im `protokoll` (Art, Frequenz, Klangquelle, Zeit), damit man ohne Ohr prüfen kann, was angefangen hat zu klingen.
   Enthält auf oberster Ebene: HarfeTon (in Node: module.exports).
   Beim Laden: nichts; nur Deklarationen. */
const HarfeTon=(()=>{
  function neu(ctxVorgabe,opt){
    opt=opt||{};
    const R=opt.rein||Harfe, basis=opt.basis||'../../audio/spiel/';
    let ctx=ctxVorgabe||null, master=null, kammer=opt.kammer||440, ladet=null, stimmung={};
    const puffer={}, protokoll=[];

    function kontext(){
      if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;ctx=new AC()}
      if(!master){
        master=ctx.createGain();master.gain.value=.8;
        const k=ctx.createDynamicsCompressor();k.threshold.value=-10;k.ratio.value=4;
        master.connect(k);k.connect(ctx.destination);
      }
      return ctx;
    }
    function entsperren(){const c=kontext();if(c&&master&&opt.stumm)master.gain.value=opt.stumm()?0:.8;if(c&&c.resume)c.resume().catch(()=>{});return c}

    /* Einzeltöne der Harfe laden (nur wenn gebraucht); die Stimmung je Ton steht in audio/spiel/index.json (Cent gegen die gleichstufige Stimmung). */
    function laden(){
      if(ladet)return ladet;
      const c=kontext();
      ladet=(async()=>{
        if(!c)return;
        try{const j=await (await fetch(basis+'index.json')).json();const t=j.instrumente.harfe.toene;for(const k in t)stimmung[k]=t[k].stimmung_cent||0}catch(e){}
        const aufgaben=[];
        for(let m=55;m<=96;m++){const name=R.sampleName(m);
          aufgaben.push((async()=>{try{const b=await (await fetch(basis+'harfe/'+name+'.mp3')).arrayBuffer();puffer[name]=await c.decodeAudioData(b)}catch(e){}})())}
        await Promise.all(aufgaben);
      })();
      return ladet;
    }

    function huelle(c,f,o){   // gemeinsame Hülle: Höhenfilter (schrill/dumpf), Pegel, Abschluss
      const t0=o.t0!=null?o.t0:c.currentTime+.005;
      const aus=c.createGain();aus.gain.setValueAtTime(o.gain,t0);
      const sh=c.createBiquadFilter();sh.type='highshelf';sh.frequency.value=1800;sh.gain.value=o.hellDb||0;
      sh.connect(aus);aus.connect(master);
      return{c,t0,aus,sh};
    }
    function fertig(v,art,f,klang,h,dauer,teile){
      h.aus.gain.setValueAtTime(v.gain,h.t0+dauer-.25);h.aus.gain.linearRampToValueAtTime(0,h.t0+dauer);
      Object.assign(v,{art,f,klang,t0:h.t0,ende:h.t0+dauer,
        setzeHell(db){h.sh.gain.setTargetAtTime(db,h.c.currentTime,.03)},
        halt(){const j=h.c.currentTime;try{h.aus.gain.cancelScheduledValues(j);h.aus.gain.setValueAtTime(h.aus.gain.value,j);h.aus.gain.linearRampToValueAtTime(0,j+.05);v.ende=Math.min(v.ende,j+.05);teile.forEach(q=>{try{q.stop(j+.06)}catch(e){}})}catch(e){}}});
      protokoll.push({art,f,klang,t:h.t0});
      return v;
    }

    /* Obertonreihe: Teilton n mit Gewicht 1/n^1.7, Abklingzeit tau/(1+0.7(n-1)); N = 1 ist ein reiner Ton. */
    function synth(f,o,art,klang){
      const c=kontext(),h=huelle(c,f,o),osz=[],gs=[];
      for(let n=1;n<=o.teile;n++){
        if(n*f>=c.sampleRate*.45)break;
        const q=c.createOscillator();q.type='sine';q.frequency.setValueAtTime(n*f,h.t0);
        const g=c.createGain(),a=1/Math.pow(n,1.7),tau=o.tau/(1+.7*(n-1)),att=o.attack||.004;
        g.gain.setValueAtTime(0,h.t0);g.gain.linearRampToValueAtTime(a,h.t0+att);g.gain.setTargetAtTime(0,h.t0+att,tau);
        q.connect(g);g.connect(h.sh);q.start(h.t0);q.stop(h.t0+o.dauer+.05);osz.push(q);gs.push(g);
      }
      const v={gain:o.gain,
        setzeF(fn){v.f=fn;osz.forEach((q,i)=>q.frequency.setTargetAtTime((i+1)*fn,c.currentTime,.015))}};
      return fertig(v,art,f,klang,h,o.dauer,osz);
    }
    function probe(f,o){
      const c=kontext(),m=R.sampleMidi(f),name=R.sampleName(m),b=puffer[name];
      if(!b)return null;
      const h=huelle(c,f,o);
      const fnom=R.sollFrequenz(m,kammer)*Math.pow(2,(stimmung[name]||0)/1200);
      const q=c.createBufferSource();q.buffer=b;q.playbackRate.setValueAtTime(f/fnom,h.t0);q.connect(h.sh);q.start(h.t0);
      const dauer=Math.min(o.dauer,b.duration/(f/fnom));
      const v={gain:o.gain,setzeF(fn){v.f=fn;q.playbackRate.setTargetAtTime(fn/fnom,c.currentTime,.015)}};
      return fertig(v,'saite',f,'sample',h,dauer,[q]);
    }

    function saite(f,o){
      o=o||{};kontext();
      const gemeinsam={gain:.3,hellDb:o.hellDb,t0:o.t0};
      if(o.klang==='sample'){const v=probe(f,{...gemeinsam,gain:1.8,dauer:1.6});if(v)return v}
      return synth(f,{...gemeinsam,teile:10,tau:3,dauer:9},'saite','synth');
    }
    const gabel=(f,o)=>{kontext();return synth(f,{gain:.3,teile:1,tau:3.2,dauer:9,attack:.02,t0:o&&o.t0},'gabel','sinus')};
    const kleineHarfe=(f,o)=>{kontext();return synth(f,{gain:.3,teile:10,tau:7,dauer:14,t0:o&&o.t0},'harfe','synth')};

    return{get ctx(){return ctx},protokoll,entsperren,kontext,laden,saite,gabel,kleineHarfe,setzeKammer(k){kammer=k},puffer,
      geladen:()=>Object.keys(puffer).length,jetzt:()=>ctx?ctx.currentTime:0};
  }
  return{neu};
})();
if(typeof module!=='undefined')module.exports=HarfeTon;
