"use strict";
/* Browserprüfung der Seite werkstatt/fassungen/ (kein Teil von npm test; Aufruf aus dem Arbeitsordner, der Server der Werkstatt muss laufen):
     node werkstatt/fassungen/pruefen/browser.js [--browser chromium|webkit] [--viewport 1440x900] [--adresse http://localhost:8005] [--fotos ORDNER] [--nur marsch,trepak]
   Geprüft wird, was man ohne Ohren prüfen kann:
   1. Jede Karte zeichnet, ohne Fehler in der Konsole.
   2. „Diese Noten anhören“ startet je Fassung so viele Einzeltöne, wie Töne dastehen (ein Haltebogen zählt einmal), in der Reihenfolge der Zeit; die Startzeiten stammen aus den
      wirklichen Aufrufen von AudioBufferSourceNode.start (nicht aus dem Plan der Seite) und werden gegen die Taktzeiten der Aufnahme gehalten.
   3. Mit „Orchester leise dazu“ startet zusätzlich genau eine lange Quelle, die an derselben Zeit beginnt wie der erste Takt der Fassung.
   4. „Im Notenspiel spielen“ öffnet eine Runde; eine künstlich gespielte Runde endet mit einem Ergebnis.
   Die Abweichung der Einsätze gegen die Aufnahme (gerechnet aus den Taktzeiten gegen die Einsätze der Stimme in zeiten.json) steht im Bericht. */
const path=require('node:path'),fs=require('node:fs');
const wurzel=path.join(__dirname,'..','..','..');
const{chromium,webkit}=require(path.join(wurzel,'node_modules','@playwright','test'));
const{spieleRunde}=require(path.join(wurzel,'tests','e2e','hilfen','notenspiel.js'));
const arg=(n,v)=>{const i=process.argv.indexOf('--'+n);return i>=0?process.argv[i+1]:v};
const browserName=arg('browser','chromium'),[vb,vh]=arg('viewport','1440x900').split('x').map(Number),adresse=arg('adresse','http://localhost:8005'),fotos=arg('fotos',null);
const nur=arg('nur',null)?arg('nur').split(','):null;
const URL_=adresse+'/werkstatt/fassungen/index.html';
const ok=[],schlecht=[];
const ausfuehrlich=process.argv.includes('--ausfuehrlich');
const pruefe=(bed,text)=>{(bed?ok:schlecht).push(text);if(!bed)console.log('  FEHLER: '+text);else if(ausfuehrlich)console.log('  ok: '+text)};
(async()=>{
  const b=await({chromium,webkit}[browserName]).launch(),ctx=await b.newContext({viewport:{width:vb,height:vh},reducedMotion:'reduce'});
  await ctx.addInitScript(()=>{window.__starts=[];const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(when,offset,dauer){window.__starts.push({when:when||0,offset:offset||0,puffer:this.buffer?this.buffer.duration:0});return o.apply(this,arguments)}});
  const p=await ctx.newPage(),fehler=[];
  p.on('pageerror',e=>fehler.push('pageerror '+e));p.on('console',m=>{if(m.type()==='error')fehler.push('console '+m.text())});
  await p.goto(URL_);await p.waitForFunction(()=>window.__fassungen&&window.__fassungen.bereit,null,{timeout:20000});
  const ids=await p.evaluate(()=>Fassungen.STUECKE.map(s=>s.id));
  console.log(`${browserName} ${vb}x${vh}: ${ids.length} Karten, ${await p.locator('.sys').count()} Zeilen Notenbild`);
  pruefe(await p.locator('.karte').count()===ids.length,'jede Stück hat eine Karte');
  for(const id of ids){
    if(nur&&!nur.includes(id))continue;
    const k=p.locator('#k-'+id);await k.scrollIntoViewIfNeeded();
    pruefe(await k.locator('.sys svg.noten').count()>0,id+': Notenbild gezeichnet');
    if(fotos)await k.screenshot({path:path.join(fotos,`karte-${id}-${browserName}-${vb}.png`)});
    for(const art of['heute','original','einfach']){
      const sek=k.locator(`.fassung[data-art=${art}]`);if(!await sek.count()||await sek.evaluate(e=>e.classList.contains('leer')))continue;
      const info=await p.evaluate(({id,art})=>{
        const T=window.__fassungen,d=Fassungen.STUECK[id],b=Fassungen.bauen(d,T.daten,document.querySelector('[data-wahl=laenge][aria-pressed=true]').dataset.wert);
        const f=b[art],m=Fassungen.zeitMarken(f),kl=Fassungen.toeneKlingend(f.noten);
        return{toene:kl.length,erste:m.t[kl[0].i],von:m.von,dauer:m.dauer,t:kl.map(x=>+(m.t[x.i]-m.von).toFixed(4)),klicks:Fassungen.zaehlzeitenPlan(f).length,aufnahme:f.aufnahme}},{id,art});
      for(const mitOrchester of[false,true]){
        await p.evaluate(()=>{const T=window.__fassungen;T.toene.length=0;T.klicks.length=0;T.lang.length=0;window.__starts.length=0;window.__toene.length=0});
        const schalter=p.locator('#leiste [data-schalter=orchester]');
        if((await schalter.getAttribute('aria-pressed')==='true')!==mitOrchester)await schalter.click();
        await sek.locator('[data-aktion=hoeren]').click();
        await p.waitForFunction(n=>window.__fassungen.toene.length>=n,info.toene,{timeout:20000}).catch(()=>{});
        const r=await p.evaluate(()=>({toene:window.__fassungen.toene.slice(),klicks:window.__fassungen.klicks.length,lang:window.__fassungen.lang.length,starts:window.__starts.slice(),laeuft:window.__fassungen.laeuft,gen:window.__toene.slice()}));
        const tag=`${id}/${art}${mitOrchester?'+Orchester':''}`;
        pruefe(r.toene.length===info.toene,`${tag}: ${r.toene.length} Töne gestartet, ${info.toene} stehen da`);
        pruefe(r.toene.every((x,i,l)=>!i||l[i-1].t<=x.t),`${tag}: Töne in zeitlicher Reihenfolge`);
        pruefe(r.lang===(mitOrchester?1:0),`${tag}: ${r.lang} lange Quelle(n)`);
        pruefe(r.klicks===info.klicks,`${tag}: ${r.klicks} Klicks, ${info.klicks} Zählzeiten`);
        const lang=r.starts.filter(s=>s.puffer>8);
        pruefe(lang.length===(mitOrchester?1:0),`${tag}: ${lang.length} Quellen länger als 8 Sekunden`);
        /* wirkliche Startzeiten: gegen den Plan, und der Anfang der Aufnahme gegen den ersten Takt */
        const ton=r.starts.slice(0,r.toene.length),t0=Math.min(...r.starts.map(s=>s.when));
        let md=0;ton.forEach((s,i)=>{md=Math.max(md,Math.abs((s.when-t0)-info.t[i]))});
        pruefe(md<.002,`${tag}: Startzeiten der Töne weichen höchstens ${(md*1000).toFixed(2)} ms vom Plan ab`);
        if(mitOrchester&&lang[0]){
          pruefe(Math.abs(lang[0].offset-info.von)<1e-6,`${tag}: die Aufnahme beginnt bei ${lang[0].offset.toFixed(3)} s (Anfang des ersten Takts ${info.von.toFixed(3)} s)`);
          pruefe(Math.abs(lang[0].when-t0)<.002,`${tag}: Aufnahme und erster Takt starten zur selben Zeit`)}
        if(fotos&&mitOrchester&&art==='original'&&id==='marsch')await k.screenshot({path:path.join(fotos,`laeuft-${id}-${browserName}-${vb}.png`)});
        await sek.locator('[data-aktion=hoeren]').click().catch(()=>{});   // anhalten
        await p.waitForFunction(()=>!window.__fassungen.laeuft,null,{timeout:5000}).catch(()=>{});
      }
    }
  }
  /* Tastatur: mit Tab erreichbar, Enter startet das Anhören, Leertaste wählt, die Wahl steht im Text und in der Adresse */
  {
    await p.evaluate(()=>{window.__fassungen.toene.length=0;window.__starts.length=0});
    const knopf=p.locator('#k-trepak .fassung[data-art=einfach] [data-aktion=hoeren]');
    await knopf.focus();await p.keyboard.press('Enter');
    await p.waitForFunction(()=>window.__fassungen.toene.length>=8,null,{timeout:20000}).catch(()=>{});
    pruefe(await p.evaluate(()=>window.__fassungen.toene.length)===8,'Tastatur: Enter auf „Diese Noten anhören“ startet die 8 Töne');
    await p.keyboard.press('Enter');
    const radio=p.locator('#w-trepak-original');await radio.focus();await p.keyboard.press('Space');
    pruefe(await radio.isChecked(),'Tastatur: Leertaste wählt „Original“ beim Trepak');
    pruefe(/Trepak: Original \(A\)/.test(await p.locator('#ausw-text').inputValue()),'Auswahl steht im Text');
    pruefe(/w=[^&]*trepak:original/.test(p.url()),'Auswahl steht in der Adresse: '+p.url().split('?')[1]);
    const fokus=await p.evaluate(()=>{const l=[...document.querySelectorAll('button,input,a,textarea')].filter(e=>!e.disabled&&e.offsetParent!==null);return l.length});
    pruefe(fokus>60,'viele Bedienelemente per Tab erreichbar ('+fokus+')');
    await p.evaluate(()=>{document.getElementById('w-trepak-original').checked=false});
  }
  /* Tempo: in der Schnecke (60 Prozent) liegen die Einsätze um den Faktor 1/0,6 weiter auseinander */
  if(!nur||nur.includes('marsch')){
    const sch=p.locator('#leiste [data-schalter=orchester]');if(await sch.getAttribute('aria-pressed')==='true')await sch.click();
    await p.evaluate(()=>{const T=window.__fassungen;T.toene.length=0;window.__starts.length=0});
    await p.locator('#leiste [data-wahl=tempo][data-wert=schnecke]').click();
    await p.locator('#k-marsch .fassung[data-art=einfach] [data-aktion=hoeren]').click();
    await p.waitForFunction(()=>window.__fassungen.toene.length>=14,null,{timeout:20000}).catch(()=>{});
    const r=await p.evaluate(()=>window.__fassungen.toene.map(x=>x.t));
    const o=await p.evaluate(()=>{const T=window.__fassungen,f=Fassungen.bauen(Fassungen.STUECK.marsch,T.daten,'spiel').einfach,m=Fassungen.zeitMarken(f);return Fassungen.toeneKlingend(f.noten).map(x=>m.t[x.i]-m.von)});
    pruefe(r.length===o.length&&r.every((t,i)=>Math.abs(t-o[i]/.6)<1e-6),'Tempo Schnecke: Einsätze durch 0,6 geteilt (letzter Ton bei '+r[r.length-1].toFixed(2)+' s statt '+o[o.length-1].toFixed(2)+' s)');
    await p.locator('#k-marsch .fassung[data-art=einfach] [data-aktion=hoeren]').click().catch(()=>{});
    await p.locator('#leiste [data-wahl=tempo][data-wert=original]').click()}
  /* gerenderte Aufnahme „Melodie vereinfacht“ (Marsch): eine lange Quelle, mit dem Orchester dazu zwei, beide beginnen im ersten Takt zur selben Zeit */
  if(!nur||nur.includes('marsch')){
    const knopf=p.locator('#k-marsch .fassung[data-art=einfach] [data-aktion=gerendert]');
    pruefe(await knopf.count()===1,'Marsch vereinfacht: Knopf für die gerenderte Aufnahme da');
    for(const mit of[false,true]){
      await p.evaluate(()=>{const T=window.__fassungen;T.toene.length=0;T.klicks.length=0;T.lang.length=0;window.__starts.length=0});
      const sch=p.locator('#leiste [data-schalter=orchester]');if((await sch.getAttribute('aria-pressed')==='true')!==mit)await sch.click();
      await knopf.click();await p.waitForFunction(m=>window.__fassungen.lang.length>=(m?2:1),mit,{timeout:20000}).catch(()=>{});
      const r=await p.evaluate(()=>({lang:window.__fassungen.lang.slice(),toene:window.__fassungen.toene.length,starts:window.__starts.filter(s=>s.puffer>8)}));
      pruefe(r.lang.length===(mit?2:1)&&r.toene===0,`gerenderte Aufnahme${mit?' + Orchester':''}: ${r.lang.length} lange Quelle(n), ${r.toene} Einzeltöne`);
      pruefe(r.starts.every(s=>Math.abs(s.offset-.012)<1e-6),'gerenderte Aufnahme: beginnt wie die Orchesteraufnahme im ersten Takt (0,012 s)');
      pruefe(r.starts.every(s=>Math.abs(s.when-r.starts[0].when)<.002),'gerenderte Aufnahme: alle langen Quellen starten zur selben Zeit');
      await knopf.click().catch(()=>{});await p.waitForFunction(()=>!window.__fassungen.laeuft,null,{timeout:5000}).catch(()=>{})}}
  /* Notenspiel: gesperrt, wo der Kern die Fassung nicht zeichnen kann; sonst öffnet eine Runde, und eine künstlich gespielte Runde endet mit Ergebnis */
  const spielen=[['marsch','heute','floete','mit'],['marsch','einfach','klavier','mit'],['rohrfloeten','einfach','floete','mit'],['chinesisch','original','floete','mit'],['trepak','einfach','klavier','mit'],['zuckerfee','einfach','floete','allein'],['rohrfloeten','original','triangel','mit']];
  for(const[id,art,inst,wie]of spielen){
    if(nur&&!nur.includes(id))continue;
    await p.evaluate(()=>{try{localStorage.removeItem('nuss-werkstatt-takt')}catch(e){}});
    await p.locator(`#leiste [data-wahl=spielInst][data-wert=${inst}]`).click();
    const sek=p.locator(`#k-${id} .fassung[data-art=${art}]`),knopf=sek.locator(`[data-aktion=${wie}]`),tag=`Notenspiel ${id}/${art} ${inst} ${wie}`;
    await knopf.scrollIntoViewIfNeeded();
    pruefe(await knopf.isEnabled(),`${tag}: Knopf frei`);if(!await knopf.isEnabled())continue;
    await knopf.click();
    await p.waitForFunction(()=>window.__takt&&window.__takt.phase==='lauf',null,{timeout:30000}).catch(()=>{});
    const phase=await p.evaluate(()=>window.__takt.phase);
    pruefe(phase==='lauf'&&await p.locator('#spiel').isVisible(),`${tag}: Runde läuft (Phase ${phase})`);
    if(fotos&&((id==='marsch'&&art==='einfach')||(id==='chinesisch'&&art==='original'))){await p.waitForFunction(()=>window.__takt.phase==='lauf'&&window.__takt.jetzt()>1.2,null,{timeout:30000}).catch(()=>{});await p.screenshot({path:path.join(fotos,`runde-${id}-${art}-${browserName}-${vb}.png`)})}
    if(wie==='allein'){await p.locator('#spiel-zu').click();pruefe(!await p.locator('#spiel').isVisible(),`${tag}: Schließen beendet die Runde`);continue}
    await spieleRunde(p,{art:'tastatur',grenze:120000});
    const erg=await p.evaluate(()=>({sichtbar:!document.getElementById('spiel-ergebnis').hidden,e:window.__takt.ergebnis,noten:window.__takt.letzte&&window.__takt.letzte.R?window.__takt.letzte.R.noten.length:null,toene:window.__takt.toene.length}));
    pruefe(erg.sichtbar&&erg.e&&erg.e.gesamt>0,`${tag}: Runde endet mit Ergebnis (${erg.e?erg.e.getroffen+'/'+erg.e.gesamt:'keins'})`);
    await p.locator('#spiel-ergebnis button',{hasText:'Schließen'}).click();
  }
  /* gesperrt: Original mit Sechzehnteln, Flöte */
  await p.locator('#leiste [data-wahl=spielInst][data-wert=floete]').click();
  if(!nur||nur.includes('rohrfloeten')){const g=p.locator('#k-rohrfloeten .fassung[data-art=original] [data-aktion=mit]');pruefe(await g.isDisabled(),'Rohrflöten Original: Notenspiel gesperrt (Sechzehntel)')}
  await b.close();
  console.log(`${ok.length} gut, ${schlecht.length} schlecht, Konsolenfehler: ${JSON.stringify(fehler)}`);
  process.exit(schlecht.length||fehler.length?1:0);
})();
