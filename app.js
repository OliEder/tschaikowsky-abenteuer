"use strict";
/* ============ Hilfen ============ */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* Einzige Stelle, an der HTML eingesetzt wird: erst zerlegen, dann alles Ausführbare entfernen. */
function fragment(str,svg){
  const doc=new DOMParser().parseFromString(svg?'<svg>'+str+'</svg>':str,'text/html');
  const root=svg?doc.body.firstElementChild:doc.body;
  root.querySelectorAll('script,iframe,object,embed,link,meta,style').forEach(n=>n.remove());
  root.querySelectorAll('*').forEach(n=>[...n.attributes].forEach(a=>{
    if(/^on/i.test(a.name)||/^\s*javascript:/i.test(a.value))n.removeAttribute(a.name)}));
  return [...root.childNodes]}
const setHTML=(el,str)=>el.replaceChildren(...fragment(str,el instanceof SVGElement));
const addHTML=(el,str)=>el.append(...fragment(str));
const preHTML=(el,str)=>el.prepend(...fragment(str));

let P={st:0,done:{},open:false,mute:false,auto:true,slow:false};
let ERSTBESUCH=true;try{ERSTBESUCH=localStorage.getItem('nuss-v2')===null}catch(e){} // wer zum ersten Mal da ist, braucht keine Karte „Neu in dieser Version“
try{const r=JSON.parse(localStorage.getItem('nuss-v2'));if(r)P=Object.assign(P,r)}catch(e){}
const save=()=>{try{localStorage.setItem('nuss-v2',JSON.stringify(P))}catch(e){}$('#st').textContent='⭐ '+P.st};
const inst=id=>INSTR.find(i=>i[0]===id);

/* Jeder Szenenwechsel erhöht "gen": alte Timer und Stimmen verfallen dann. */
let gen=0;
const later=(f,ms)=>{const g=gen;return setTimeout(()=>{if(g===gen)f()},ms)};
const leave=()=>{gen++;talk=null;stopVoice();stopClip();document.onkeydown=null};
const readMs=t=>Math.max(2600,t.length*70);

/* ============ Ton ============ */
const vo=new Audio(), mu=new Audio();
let voDone=null,voText='',voSp='',voTimer=0;
function stopVoice(){voDone=null;clearTimeout(voTimer);vo.pause()}
/* done wird genau einmal gerufen: nach der Aufnahme, sonst (stumm, Fehler) nach der Lesezeit.
   sprecher: das Kürzel der Zeile („P“ bei „P|Hallo“); die Aufnahme heißt nach Sprecher und Text (aufnahmePfad in aufnahme.js), ohne Kürzel spricht die Erzählerin. */
function speak(text,done,sprecher){
  stopVoice();voDone=done||null;voText=text;voSp=sprecher;
  const read=()=>{clearTimeout(voTimer);voTimer=later(fin,readMs(text))};
  if(P.mute){if(done)read();return}
  vo.src=aufnahmePfad(sprecher,text);vo.onerror=read;
  const p=vo.play();if(p&&p.catch)p.catch(e=>{if(voDone&&e.name!=='AbortError')read()})}
const fin=()=>{const d=voDone;voDone=null;if(d)d()};
vo.onended=fin;
let AC=null,NB=null;
const ac=()=>{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC};
const hz=m=>440*Math.pow(2,(m-69)/12);
function tone(m,t,d,vol=.3,type='sine'){const a=ac(),o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=hz(m);o.connect(g);g.connect(a.destination);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.start(t);o.stop(t+d+.05)}
function bell(m,t,d=.6){tone(m,t,d,.3);tone(m+24,t,d*.4,.07);tone(m+17.6,t,d*.3,.03)}
function drum(t,loud){const a=ac();if(!NB){NB=a.createBuffer(1,a.sampleRate*.5,a.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter();s.buffer=NB;f.type='bandpass';f.frequency.value=loud?900:2200;s.connect(f);f.connect(g);g.connect(a.destination);g.gain.setValueAtTime(loud?.55:.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);s.start(t);s.stop(t+.16)}
const ding=()=>{const t=ac().currentTime+.02;bell(84,t,.35);bell(91,t+.11,.5)};
const buzz=()=>{const t=ac().currentTime+.02;tone(48,t,.25,.18,'square')};
function stopClip(){mu.pause()}
/* iOS: das zweite Audio-Element einmal durch eine Berührung freischalten, sonst bleibt Klang nach der Stimme stumm */
document.addEventListener('pointerdown',()=>{mu.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';const p=mu.play();if(p&&p.catch)p.catch(()=>{})},{once:true,capture:true});
/* "instr/oboe" oder "nk/walzer" */
function clip(c){
  stopVoice();stopClip();
  if(c==='syn:celesta')c='instr/celesta';
  mu.src='audio/'+c+'.mp3?v=2';const p=mu.play();if(p&&p.catch)p.catch(()=>{})}
const clipBtn=(c,l='🔊 Anhören')=>`<button class="btn sm alt" data-clip="${c}">${l}</button>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-clip]');if(b)clip(b.dataset.clip)});

/* ============ Sprechblasen ============ */
const split=l=>{const i=l.indexOf('|');return[l.slice(0,i),l.slice(i+1)]};
const FIG={E:['erz','l'],T:['tsch','l'],P:['pip','r'],K:['koenig','r'],B:['buch','l'],D:['drehorgel','l'],G:['dirigent','l'],H:['haendlerin','l'],Z:['buehnenbauer','l'],W:['warja','l'],N:['kolja','l'],S:['sonja','l'],I:['iwanow','l'],R:['wirt','l'],L:['teedame','l'],M:['matrose','l'],F:['hafenarbeiter','l'],C:['instrumentenbauer','l'],O:['musiker','l'],J:['schiffsjunge','l'],U:['wirtssohn','l'],Y:['teetochter','l'],X:['nuss','r'],A:['korrepetitor','l']};
const bubble=(w,t)=>`<div class="bub"><img class="av" src="img/fig/${FIG[w][0]}.webp" alt=""><div class="say"><span class="who">${WHO[w][1]}</span>${esc(t)}</div></div>`;
/* Figur, die gerade spricht, groß ins Bild stellen */
function cast(w,guest){
  const c=$('#cast');if(!c)return;
  if(!w){setHTML(c,'');return}
  const[f,side]=FIG[w];
  setHTML(c,`<img class="actor ${side}" src="img/fig/${f}.webp" alt="">${guest?`<img class="actor guest ${side==='l'?'r':'l'}" src="img/fig/${guest}.webp" alt="">`:''}`)}
const guestFor=t=>/Zuckerfee/.test(t)?'fee':/Clara/.test(t)?'clara':/Nussknacker(?!-)/.test(t)&&!/Ballett|Suite|Märchen|Geschichte/.test(t)?'nuss':'';
function mode(m){const p=$('.play');if(p)p.dataset.mode=m;const pz=$('#pz');if(pz)pz.hidden=m!=='talk'}
/* Dialog läuft von selbst weiter. Tippen überspringt, Pause hält an. */
let talk=null;
function dialog(box,lines,done,extra=''){
  let i=0,timer=0,paused=false,ended=false;const g=gen;
  const clear=()=>{clearTimeout(timer)};
  const finishLine=()=>{clear();if(P.auto&&!paused)timer=later(next,650)};
  const next=()=>{if(g!==gen||ended)return;clear();i++;
    if(i<lines.length)return line();
    ended=true;talk=null;stopVoice();cast(null);box.onclick=null;document.onkeydown=null;mode('task');done()};
  const line=()=>{const[w,t]=split(lines[i]);paused=false;pauseBtn(false);
    setHTML(box,bubble(w,t)+`<div class="row2">${extra}<button class="btn sm gold" id="nx" aria-label="Weiter">⏭</button></div>`);
    cast(w,guestFor(t));box.scrollTop=0;speak(t,finishLine,w);
    $('#nx').onclick=e=>{e.stopPropagation();next()}};
  const pause=()=>{paused=true;clear();clearTimeout(voTimer);vo.pause();pauseBtn(true)};
  const resume=()=>{paused=false;pauseBtn(false);if(voDone&&!P.mute&&!vo.ended&&vo.currentTime>0)vo.play();else if(voDone)speak(voText,finishLine,voSp);else next()};
  talk={toggle:()=>paused?resume():pause(),pause,replay:line,next};
  const born=Date.now();
  box.onclick=e=>{if(e.target.closest('[data-clip]'))return pause();if(Date.now()-born>250&&!e.target.closest('button'))next()};
  document.onkeydown=e=>{if(e.target.closest&&e.target.closest('button'))return;if(e.key===' '||e.key==='Enter'){e.preventDefault();next()}if(e.key==='Escape')talk.toggle()};
  mode('talk');line()}
function pauseBtn(p){const b=$('#pz');if(b){b.textContent=p?'▶':'⏸';b.setAttribute('aria-label',p?'Fortsetzen':'Anhalten')}}
/* Weiter nach einer Belohnung: von selbst, oder mit Knopf, wenn das Weiterlaufen aus ist */
function onward(box,next,ms){
  let gone=false;const go=()=>{if(!gone){gone=true;next()}};
  addHTML(box,'<button class="btn" id="nx">Weiter ➜</button>');const b=$('#nx');b.onclick=go;b.scrollIntoView({block:'nearest'});
  if(P.auto)later(()=>{if(b.isConnected)go()},ms)}

/* ============ Kapitel-Ablauf ============ */
let ch=-1,si=0,view='map';
const app=()=>$('#app');
/* Versionsanzeige: die Zahl hinter ?v= am eigenen Skript (zählt bei jeder Veröffentlichung hoch) und der Stand aus index.html.
   So sieht man, welche Fassung wirklich läuft, auch wenn der Browser oder das Offline-Paket noch eine ältere hält. */
const APPVERSION=(()=>{const s=document.currentScript,m=s&&/[?&]v=([\w.-]+)/.exec(s.src||''),d=document.querySelector('meta[name="stand"]');return{nr:m?m[1]:'?',stand:d?d.content:''}})();
/* Außerhalb der veröffentlichten Seite (Testserver im WLAN, localhost) steht dabei, dass es ein Entwicklungsstand ist, und von welchem Port */
const ENTWICKLUNG=/github\.io$/.test(location.hostname)?'':' · Entwicklungsstand'+(location.port?' (Port '+location.port+')':'');
const versionText=()=>'Version '+APPVERSION.nr+(APPVERSION.stand?' vom '+APPVERSION.stand:'')+ENTWICKLUNG;
/* Update-Hinweis: offline.js ruft updateBereit(), sobald eine neue Fassung fertig geladen ist und wartet. Ein Balken am unteren Rand, nicht während des Spiels
   (welt.css blendet ihn mit body.playing aus); „Jetzt aktualisieren“ lässt die neue Fassung übernehmen und lädt die Seite neu. */
function updateBereit(){
  if($('#updbalken'))return;
  const b=document.createElement('div');b.id='updbalken';b.setAttribute('role','status');
  setHTML(b,'<span>Es gibt eine neue Version.</span> <button class="btn" id="updjetzt">Jetzt aktualisieren</button> <button class="btn alt" id="updspaeter">Später</button>');
  document.body.appendChild(b);
  $('#updjetzt').onclick=()=>{$('#updjetzt').disabled=true;if(typeof offUpdateJetzt==='function')offUpdateJetzt();else location.reload()};
  $('#updspaeter').onclick=()=>b.remove()}
/* Was ist neu (NEUIGKEITEN aus neuigkeiten.js, neueste Version zuerst): immer unter „Info“, auf der Startseite einmal nach einem Update als Karte. Die Versionszeile führt dorthin. */
const NEU_TITEL={neu:'Neu',besser:'Verbessert',bekannt:'Noch nicht fertig'};
const neuListe=n=>Object.keys(NEU_TITEL).filter(k=>(n[k]||[]).length).map(k=>`<p class="note"><b>${NEU_TITEL[k]}</b></p><ul>${n[k].map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`).join('');
const neuAlle=()=>typeof NEUIGKEITEN==='undefined'?'':NEUIGKEITEN.map((n,i)=>`<details${i?'':' open'}><summary>Version ${esc(n.version)} vom ${esc(n.datum)}</summary>${neuListe(n)}</details>`).join('');
function neuKarte(){
  const n=typeof NEUIGKEITEN!=='undefined'&&NEUIGKEITEN[0];if(!n||P.vneu===n.version)return;
  if(ERSTBESUCH){P.vneu=n.version;ERSTBESUCH=false;save();return}
  const k=document.createElement('div');k.className='card';k.id='neukarte';
  setHTML(k,`<b>Neu in Version ${esc(n.version)}</b><ul>${(n.neu&&n.neu.length?n.neu:n.besser||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><button class="btn" id="neuok">Verstanden</button> <button class="btn alt" id="neualles">Alles ansehen</button>`);
  /* unter die Karte des neuen Abenteuers, nicht davor: Der Start-Knopf bleibt auch auf kleinen Bildschirmen oben im Bild */
  const start=$('#weltgo'),anker=start&&start.closest('.card');if(anker)anker.after(k);else app().prepend(k);
  const weg=()=>{P.vneu=n.version;save()};
  $('#neuok').onclick=()=>{weg();k.remove()};
  $('#neualles').onclick=()=>{weg();view='info';draw()}}
const versionZeile=()=>{const v=document.createElement('button');v.type='button';v.className='vers';v.textContent=versionText()+' · Was ist neu?';v.onclick=()=>{view='info';draw()};return v};
const stage=()=>$('#stage'), panel=()=>$('#p');
let _sd=7;const rnd=()=>{_sd=(_sd*16807)%2147483647;return _sd/2147483647};
const flakes=n=>{_sd=11;let o='';for(let i=0;i<n;i++)o+=`<circle class="fl" cx="${(rnd()*160).toFixed(1)}" cy="0" r="${(.5+rnd()*.9).toFixed(1)}" style="animation-duration:${(4+rnd()*5).toFixed(1)}s;animation-delay:-${(rnd()*6).toFixed(1)}s"/>`;return o};
const sceneSvg=c=>`<svg id="sc" viewBox="0 0 160 100" role="group" aria-label="${esc(c.t)}"><image href="img/szene${c.img}.jpg" width="160" height="100" preserveAspectRatio="xMidYMid slice"/>${c.snow?flakes(c.snow):''}<g id="spl"></g></svg>`;
const chName=i=>i?'Kapitel '+i:'Prolog';
const hud=title=>`<div class="hud"><button class="hb" id="sbk" aria-label="Zurück zur Übersicht">←</button><b>${title}</b><button class="hb" id="pz" aria-label="Anhalten" hidden>⏸</button><button class="hb" id="rp" aria-label="Noch einmal vorlesen">🔁</button><button class="hb" id="mute" aria-label="Ton an oder aus"></button>${document.fullscreenEnabled?'<button class="hb" id="fs" aria-label="Vollbild">⛶</button>':''}</div>`;
function hudWire(){
  document.body.classList.add('playing');muteBtn();
  $('#sbk').onclick=()=>draw();$('#pz').onclick=()=>talk&&talk.toggle();
  $('#rp').onclick=()=>{if(talk)talk.replay();else if(voText)speak(voText,undefined,voSp)};
  /* Vollbild: mit dem Präfix älterer Safari-Fassungen (iPad); wo der Browser kein Vollbild kennt (iPhone), ist der Knopf nicht zu sehen, dort geht es nur über „Zum Home-Bildschirm“ */
  const f=$('#fs');if(f){const el=document.documentElement,an=el.requestFullscreen||el.webkitRequestFullscreen,aus=document.exitFullscreen||document.webkitExitFullscreen;
    if(!an)f.hidden=true;
    else f.onclick=()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement)aus.call(document);
      else Promise.resolve(an.call(el)).then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{})}catch(e){}}}}
function startChapter(i){
  leave();ch=i;si=0;const c=CH[i];
  setHTML(app(),`<div class="play" data-mode="task">${hud(`${chName(i)}: ${esc(c.t)}`)}<div class="prog" id="cp"><i></i></div><div class="world"><div id="stage">${sceneSvg(c)}</div><div id="cast" aria-hidden="true"></div><div id="p" aria-live="polite"></div></div></div>`);
  $('.world').style.backgroundImage=`url(img/szene${c.img}.jpg)`;
  hudWire();step()}
function muteBtn(){const b=$('#mute');if(!b)return;b.textContent=P.mute?'🔇':'🔊';b.onclick=()=>{P.mute=!P.mute;save();if(P.mute)stopVoice();muteBtn()}}
function step(){
  const c=CH[ch],s=c.steps[si];
  if(!s)return finish();
  $('#cp i').style.width=(100*si/c.steps.length)+'%';
  stopClip();setHTML(panel(),'');cast(null);mode('task');panel().onclick=null;
  const next=()=>{si++;step()};
  if(s.say)return dialog(panel(),s.say,next);
  if(s.explore)return explore(s.explore,next);
  if(s.choice)return choice(panel(),{q:s.choice,a:s.a,why:s.why},next);
  if(s.code)return code(s,next);
  if(s.order)return order(s,next);
  if(s.pairs)return pairs(s,next);
  if(s.hear)return choice(panel(),{q:s.hear,a:s.a,why:s.why,clip:s.clip},next);
  if(s.meet)return meet(s.meet,next);
  if(s.game==='art')return art(next);
  if(s.game){const run=()=>GAMES[s.game](panel(),s,next);
    if(!s.intro)return run();
    return dialog(panel(),[s.intro],run)}
}
/* Szene erkunden: alle Orte antippen */
function explore(spots,next){
  const seen=new Set();let busy=false;
  const rd=()=>{setHTML($('#spl'),spots.map((s0,i)=>{const o=s0.cap==='Pip'?{...s0,e:'',img:'img/fig/pip.webp'}:s0;const s=o.e||o.img?15:14,d=seen.has(i);
    return `<g class="sp${o.e||o.img?'':' obj'}${d?' done':''}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(o.cap)}" transform="translate(${o.x} ${o.y})"><circle class="halo" r="${(s*.62).toFixed(1)}"/>${o.e?`<text class="em" font-size="${s}" text-anchor="middle" dominant-baseline="central">${o.e}</text>`:''}${o.img?`<image href="${o.img}" x="-8" y="-8" width="16" height="16"/>`:''}<text class="cap" y="${(s*.62+3.6).toFixed(1)}" text-anchor="middle">${esc(o.cap)}</text>${d?`<text class="ck" x="${s*.3}" y="${-s*.4}">✅</text>`:''}</g>`}).join(''))};
  const hint=()=>{const left=spots.length-seen.size;mode('hint');
    if(left)return setHTML(panel(),`<p class="note">Tippe auf alles, was blinkt. Noch ${left}.</p>`);
    setHTML(panel(),'');setHTML($('#spl'),'');$('#sc').onclick=null;later(next,500)};
  const open=i=>{if(busy)return;const o=spots[i];busy=true;stopClip();
    dialog(panel(),o.lines,()=>{busy=false;stopClip();seen.add(i);panel().onclick=null;rd();hint()},o.snd?clipBtn(o.snd,'🎵 Musik hören'):'')};
  const sc=$('#sc');
  sc.onclick=e=>{const g=e.target.closest('[data-i]');if(g)open(+g.dataset.i)};
  sc.onkeydown=e=>{const g=e.target.closest('[data-i]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open(+g.dataset.i)}};
  rd();hint()}

/* ============ Rätsel ============ */
function solved(box,next){ding();P.st++;save();
  const t='Richtig!';speak(t);addHTML(box,`<div class="fb">✅ ${t}</div>`);onward(box,next,1700)}
/* Hinweis in der Stimme, die die Antwort schon einmal erklärt hat */
function hintLine(why){buzz();const[w,t]=split(why||'P|Nicht ganz. Versuch es noch einmal.');setHTML($('#fb'),bubble(w,t));speak(t,undefined,w)}
const shake=b=>{b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake')};
function choice(box,q,next,onWrong){
  const o=shuf(q.a.map((x,i)=>({x,ok:i===0})));
  setHTML(box,(q.clip?`<div class="big">🎧</div><div class="center">${clipBtn(q.clip,'▶ Abspielen')}</div>`:'')+`<div class="q">${esc(q.q)}</div><div class="opts">${o.map((v,i)=>`<button class="opt" data-i="${i}">${esc(v.x)}</button>`).join('')}</div><div id="fb"></div>`);
  if(q.clip)clip(q.clip);else speak(q.q);
  let done=false;
  box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(done)return;const v=o[+b.dataset.i];
    if(v.ok){done=true;stopClip();b.classList.add('ok');box.querySelectorAll('.opt').forEach(x=>x.disabled=true);setHTML($('#fb'),'');solved(box,next)}
    else{shake(b);b.classList.add('bad');b.disabled=true;stopClip();if(onWrong)onWrong();hintLine(q.why)}})}
/* Zahlenschloss */
function code(s,next){
  let v='';const box=panel();
  setHTML(box,`<div class="q">${esc(s.code)}</div><div class="lockd" id="d">_ _ _ _</div><div class="keys">${[1,2,3,4,5,6,7,8,9,'⌫',0].map(k=>`<button class="opt" data-k="${k}">${k}</button>`).join('')}</div><div id="fb"></div>`);
  speak(s.code);
  box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{if(v===s.ans)return;const k=b.dataset.k;
    if(k==='⌫')v=v.slice(0,-1);else if(v.length<4){v+=k;tone(72+ +k,ac().currentTime,.12,.15)}
    $('#d').textContent=(v+'____').slice(0,4).split('').join(' ');setHTML($('#fb'),'');
    if(v.length===4){if(v===s.ans){$('#d').textContent='🔓 '+v;solved(box,next)}else{hintLine(s.why);v='';later(()=>{const d=$('#d');if(d&&!v)d.textContent='_ _ _ _'},600)}}})}
function order(s,next){
  const items=shuf(s.items.map((x,i)=>({x,i})));let got=0;const box=panel();
  setHTML(box,`<div class="q">${esc(s.order)}</div><div class="pick">${items.map(v=>`<button class="opt" data-i="${v.i}"><span>${esc(v.x)}</span></button>`).join('')}</div><div id="fb"></div>`);
  speak(s.order);
  box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(+b.dataset.i===got){got++;b.disabled=true;b.classList.add('ok');preHTML(b,`<span class="n">${got}</span>`);tone(60+got*3,ac().currentTime,.25,.2);setHTML($('#fb'),'');if(got===items.length)solved(box,next)}
    else{shake(b);hintLine(s.why)}})}
function pairs(s,next){
  const L=shuf(s.p.map((p,i)=>i)),R=shuf(s.p.map((p,i)=>i));let a=null,n=0;const box=panel();
  setHTML(box,`<div class="q">${esc(s.pairs)}</div><p class="note">Tippe links und dann rechts.</p><div class="cols"><div>${L.map(i=>`<button class="opt" data-l="${i}">${esc(s.p[i][0])}</button>`).join('')}</div><div>${R.map(i=>`<button class="opt" data-r="${i}">${esc(s.p[i][1])}</button>`).join('')}</div></div><div id="fb"></div>`);
  speak(s.pairs);
  box.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{box.querySelectorAll('[data-l]').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');a=b});
  box.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{if(!a)return;
    if(a.dataset.l===b.dataset.r){[a,b].forEach(x=>{x.disabled=true;x.classList.remove('sel');x.classList.add('ok')});a=null;n++;tone(64+n*3,ac().currentTime,.25,.2);setHTML($('#fb'),'');if(n===s.p.length)solved(box,next)}
    else{shake(b);hintLine(s.why)}})}
/* Instrumente kennenlernen: jedes antippen, Steckbrief und Klang */
const instrCard=i=>`<button class="icard" data-in="${i[0]}"><span class="ie">${i[3]}</span><b>${esc(i[1])}</b></button>`;
const voiceText=i=>i[1].replace(' (Geige)',', auch Geige genannt')+'. '+i[4];
function meet(ids,next){
  const box=panel(),list=ids.map(k=>INSTR[k]),seen=new Set();
  setHTML(box,`<div class="q">${esc(FAM[list[0][2]])}${list.some(i=>i[2]===4)?' und Tasten':''}: Tippe jedes Instrument an</div><div class="grid">${list.map(instrCard).join('')}</div><div id="info"></div><div id="more"></div>`);
  box.querySelectorAll('[data-in]').forEach(b=>b.onclick=()=>{const i=inst(b.dataset.in);
    seen.add(i[0]);b.classList.add('seen');showInstr(i);
    if(seen.size===list.length&&!$('#nx')){setHTML($('#more'),'<button class="btn" id="nx">Weiter ➜</button>');$('#nx').onclick=next}})}
function showInstr(i){
  stopClip();
  setHTML($('#info'),`<div class="fb"><b>${i[3]} ${esc(i[1])}</b> · ${esc(FAM[i[2]])}<br>${esc(i[4])}<br>${clipBtn('instr/'+i[0],'🎵 Klang hören')}<button class="btn sm alt" id="rd">🗣️ Vorlesen</button></div>`);
  $('#rd').onclick=()=>speak(voiceText(i));
  speak(voiceText(i),()=>{if($('#info'))clip('instr/'+i[0])});
  $('#info').scrollIntoView({block:'nearest'})}

/* ============ Spiele ============ */
const win=(box,next,msg)=>{ding();P.st+=3;save();speak('Super gemacht!');
  mode('task');setHTML(box,`<div class="center"><div class="big">🎉</div><div class="q">${esc(msg)}</div></div>`);onward(box,next,2800)};
const skipBtn=next=>{if(!$('#skip')){addHTML(panel(),'<button class="btn sm alt" id="skip">Überspringen</button>');$('#skip').onclick=next}};
const GAMES={
 /* Mäusejagd: nur Mäuse mit Note */
 mice(box,s,next){
  let n=0;const g=gen,goal=8,step=P.slow?3600:2400,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  setHTML(box,`<div class="q">Fange ${goal} Mäuse mit dem Notenschild ♪: <span id="n">0</span> / ${goal}</div><div class="arena" id="ar"></div>`);
  skipBtn(next);const ar=$('#ar');
  const move=m=>{const x=Math.random()*76;m.classList.toggle('left',x<parseFloat(m.style.left||0));m.style.left=x+'%';m.style.top=(Math.random()*66)+'%'};
  let made=0;
  const add=()=>{const note=made++%3!==2;const m=document.createElement('button');m.className='mouse';m.dataset.note=note?1:0;
    setHTML(m,`<span class="sign ${note?'note-s':'cheese-s'}">${note?'♪':'🧀'}</span><img src="img/fig/maus.webp" alt="">`);
    m.setAttribute('aria-label',note?'Maus mit Note':'Maus mit Käse');m.style.transitionDuration=(calm?0:step)+'ms';move(m);ar.appendChild(m);
    later(()=>move(m),60);const t=setInterval(()=>{if(g!==gen||!m.isConnected)return clearInterval(t);if(document.activeElement!==m)move(m)},step);
    later(()=>m.remove(),step*4)};
  const hit=m=>{if(!m||n>=goal||!m.isConnected)return;
    if(m.dataset.note==='1'){n++;tone(72+n,ac().currentTime,.2,.2,'triangle');m.remove();$('#n').textContent=n;if(n===goal)win(box,next,'Alle Noten gerettet!')}
    else{buzz();shake(m)}};
  ar.addEventListener('pointerdown',e=>hit(e.target.closest('.mouse')));
  ar.addEventListener('click',e=>{if(e.detail===0)hit(e.target.closest('.mouse'))});
  const tick=()=>{if(g!==gen||!ar.isConnected||n>=goal)return;if(ar.children.length<4)add();later(tick,900)};
  add();add();tick()},
 /* Noten fangen */
 catch(box,s,next){
  let n=0,x=50;const g=gen,goal=12,items=[];
  setHTML(box,`<div class="q">Fange ${goal} Noten: <span id="n">0</span> / ${goal}</div><div class="arena snow" id="ar"><div id="bk">🧺</div></div><div class="row2"><button class="btn sm alt" id="lf">◀ links</button><button class="btn sm alt" id="rt">rechts ▶</button></div>`);
  const ar=$('#ar'),bk=$('#bk');
  const set=v=>{x=Math.max(7,Math.min(93,v));bk.style.left=x+'%'};
  const pt=e=>{const r=ar.getBoundingClientRect();set((e.clientX-r.left)/r.width*100)};
  ar.onpointermove=pt;ar.onpointerdown=pt;
  $('#lf').onclick=()=>set(x-14);$('#rt').onclick=()=>set(x+14);
  document.onkeydown=e=>{if(e.key==='ArrowLeft')set(x-8);if(e.key==='ArrowRight')set(x+8)};
  set(50);skipBtn(next);let t=0,last=0;
  const loop=ts=>{if(g!==gen||!ar.isConnected)return;const dt=Math.min(50,ts-last||16);last=ts;t-=dt;
    if(t<=0){t=750;const cheese=Math.random()<.25,el=document.createElement('span');el.className='drop';el.textContent=cheese?'🧀':(Math.random()<.5?'🎵':'🎶');const o={el,cheese,x:8+Math.random()*84,y:-8};el.style.left=o.x+'%';el.style.top='-8%';ar.appendChild(el);items.push(o)}
    for(let i=items.length-1;i>=0;i--){const o=items[i];o.y+=dt*(P.slow?.017:.026);o.el.style.top=o.y+'%';
      if(o.y>74&&o.y<90&&Math.abs(o.x-x)<11){if(o.cheese){n=Math.max(0,n-1);buzz()}else{n++;tone(72+n,ac().currentTime,.2,.2,'triangle')}$('#n').textContent=n;o.el.remove();items.splice(i,1)}
      else if(o.y>100){o.el.remove();items.splice(i,1)}}
    if(n>=goal)return win(box,next,'Korb voller Noten!');
    requestAnimationFrame(loop)};
  requestAnimationFrame(loop)},
 /* Marsch dirigieren */
 conduct(box,s,next){
  let tries=0;const B=P.slow?.85:.66,N=16;
  setHTML(box,`<div class="q">Dirigiere den Marsch</div><p class="note">Höre 4 Schläge zum Einzählen. Dann tippe immer, wenn der weiße Ring den goldenen Kreis trifft.</p><div class="beat"><div class="core" id="core">🎼</div><div class="ring" id="ring"></div></div><div id="fb"></div><button class="btn" id="go">Start</button>`);
  $('#go').onclick=()=>{$('#go').hidden=true;const a=ac(),t0=a.currentTime+.6,g=gen;const hit=new Set();
    for(let i=0;i<4+N;i++){drum(t0+i*B,i%2===0);if(i>=4)tone([60,60,64,64,67,67,64,64][i%8],t0+i*B,.3,.18,'triangle')}
    const ring=$('#ring');
    const tap=()=>{const t=a.currentTime-t0,i=Math.round(t/B);if(i>=4&&i<4+N&&Math.abs(t-i*B)<(P.slow?.3:.22)){hit.add(i);$('#core').classList.add('hit');later(()=>{const c=$('#core');if(c)c.classList.remove('hit')},130)}};
    $('.beat').onpointerdown=tap;document.onkeydown=e=>{if(e.key===' '){e.preventDefault();tap()}};
    const done=()=>{ring.style.transform='scale(1)';if(hit.size>=9)return win(box,next,`Bravo! ${hit.size} von ${N} Schlägen im Takt.`);
      tries++;setHTML($('#fb'),`<div class="fb">${hit.size} von ${N}. Ein Marsch geht ganz gleichmäßig. Noch einmal!</div>`);$('#go').hidden=false;$('#go').textContent='Nochmal';};
    let shown='';
    const loop=()=>{if(g!==gen||!ring.isConnected)return;const t=a.currentTime-t0,i=Math.round(t/B);
      const f=1-((t/B)%1+1)%1;ring.style.transform=`scale(${1+f*1.4})`;
      const label=t<3.5*B?String(Math.max(1,i+1)):'Getroffen: '+hit.size;
      if(label!==shown){shown=label;setHTML($('#fb'),`<div class="center${t<3.5*B?' big':''}">${label}</div>`)}
      if(t<(4+N-.5)*B)requestAnimationFrame(loop);else done()};
    loop()};
  skipBtn(next)},
 /* Melodie nachspielen */
 melody(box,s,next){
  const N=[[72,'C','#ef6f6f'],[74,'D','#f2a14e'],[76,'E','#f2d94e'],[77,'F','#4cc38a'],[79,'G','#7fb5ff']];
  const lens=[3,4,5];let r=0,mel=[],got=0,miss=0,lock=true;
  setHTML(box,`<div class="q">Melodie nachspielen · Runde <span id="r">1</span> / 3</div><div class="stones">${N.map((n,i)=>`<button class="stone" data-i="${i}" style="--c:${n[2]};height:${70+i*22}px">♪<br>${n[1]}</button>`).join('')}</div><div id="fb"></div><div class="row2"><button class="btn sm alt" id="re">▶ Nochmal hören</button></div>`);
  const stones=$$('.stone');
  const light=(i,ms)=>later(()=>{if(stones[i])stones[i].classList.add('lit');later(()=>{if(stones[i])stones[i].classList.remove('lit')},300)},ms);
  const msg=t=>{const f=$('#fb');if(f)setHTML(f,`<div class="note center">${t}</div>`)};
  const playMel=()=>{lock=true;got=0;const t=ac().currentTime+.3,mine=mel;mel.forEach((i,k)=>{bell(N[i][0],t+k*.55,.5);light(i,300+k*550)});msg('Hör zu …');later(()=>{if(mine===mel){lock=false;msg('Jetzt du!')}},300+mel.length*550)};
  const round=()=>{$('#r').textContent=r+1;mel=Array.from({length:lens[r]},()=>Math.floor(Math.random()*5));for(let k=1;k<mel.length;k++)if(mel[k]===mel[k-1])mel[k]=(mel[k]+2)%5;playMel()};
  skipBtn(next);
  stones.forEach(b=>b.onclick=()=>{if(lock)return;const i=+b.dataset.i;bell(N[i][0],ac().currentTime+.01,.5);
    if(i===mel[got]){got++;if(got===mel.length){lock=true;r++;if(r===lens.length)return later(()=>win(box,next,'Du hast ein gutes Gehör!'),600);msg('✅ Stimmt!');later(round,900)}}
    else{lock=true;miss++;buzz();msg('Nicht ganz. Hör noch einmal.');later(playMel,900)}});
  $('#re').onclick=()=>{if(mel.length&&!lock)playMel()};
  round()},
 /* Familien sortieren */
 sort(box,s,next){
  const items=shuf(INSTR.filter(i=>s.fams.includes(i[2])));let k=0,streak=0;
  const one=()=>{const i=items[k];
    setHTML(box,`<div class="q">In welche Familie gehört es? (${k+1} / ${items.length})</div><div class="big">${i[3]}</div><div class="center"><b class="iname">${esc(i[1])}</b><br>${clipBtn('instr/'+i[0])}</div><div class="fams">${s.fams.map(f=>`<button class="opt" data-f="${f}">${FAM[f]}</button>`).join('')}</div><div id="fb"></div>`);
    clip('instr/'+i[0]);
    box.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{if(+b.dataset.f===i[2]){tone(76+Math.min(streak++,8),ac().currentTime,.25,.2);k++;if(k<items.length)return one();stopClip();return win(box,next,'Alle Instrumente sind wieder bei ihrer Familie!')}
      streak=0;buzz();shake(b);b.classList.add('bad');b.disabled=true;setHTML($('#fb'),`<div class="fb">${esc(i[1])}: ${esc(i[4])}</div>`)})};
  one()},
 /* Klang erkennen */
 klang(box,s,next){
  const pool=INSTR.filter(i=>s.fams.includes(i[2]));
  const Q=shuf(pool).slice(0,s.n||8);let k=0;const total=Q.length;
  const one=()=>{const i=Q[k];
    const opts=shuf([i,...shuf(pool.filter(x=>x!==i)).slice(0,3)]);
    setHTML(box,`<div class="q">Welches Instrument hörst du? (${k+1} / ${Q.length})</div><div class="big">🎧</div><div class="center">${clipBtn('instr/'+i[0],'▶ Nochmal hören')}</div><div class="fams">${opts.map(o=>`<button class="opt" data-id="${o[0]}">${o[3]} ${esc(o[1])}</button>`).join('')}</div><div id="fb"></div>`);
    clip('instr/'+i[0]);let missed=false,done=false;
    box.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{if(done)return;const o=inst(b.dataset.id);
      if(o===i){done=true;stopClip();ding();b.classList.add('ok');k++;setHTML($('#fb'),`<div class="fb">✅ ${esc(i[1])} · ${FAM[i[2]]}</div>`);
        onward($('#fb'),()=>k<Q.length?one():win(box,next,'Deine Ohren sind spitze!'),1600)}
      else{buzz();shake(b);b.classList.add('bad');b.disabled=true;if(!missed){missed=true;if(Q.length<total+4)Q.push(i)}
        setHTML($('#fb'),`<div class="fb">Vergleiche: ${clipBtn('instr/'+o[0],'🔊 '+esc(o[1]))} ${clipBtn('instr/'+i[0],'🔊 gesucht')}</div>`)}})};
  one()},
 /* Sitzordnung */
 orchestra(box,s,next){
  const G=[[0,'🎻 Streicher'],[1,'🪈 Holzbläser'],[2,'🎺 Blechbläser'],[3,'🥁 Schlagwerk']];let n=0;
  setHTML(box,`<div class="q">Wer sitzt wo? Tippe von vorne (beim Dirigenten) nach hinten.</div><div class="pit" id="pit"><div class="dir">🧑‍💼 Dirigent</div></div><div class="fams">${shuf(G).map(g=>`<button class="opt" data-g="${g[0]}">${g[1]}</button>`).join('')}</div><div id="fb"></div>`);
  box.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{if(+b.dataset.g===n){preHTML($('#pit'),`<div class="rowp" style="width:${62+n*12}%">${G[n][1]}</div>`);b.disabled=true;b.classList.add('ok');tone(55+n*5,ac().currentTime,.4,.2,'triangle');n++;setHTML($('#fb'),'');if(n===4)later(()=>win(box,next,'Vorne Streicher, dann Holz, dann Blech, ganz hinten Schlagwerk.'),900)}
    else{buzz();shake(b);setHTML($('#fb'),'<div class="fb">Denk daran: Die leisen sitzen vorne, die lauten hinten.</div>')}})},
 /* Klang-Memory */
 memory(box,s,next){
  const set=shuf(INSTR.filter(i=>i[2]<4)).slice(0,6);
  const cards=shuf(set.flatMap(i=>[{i,snd:true},{i,snd:false}]));let open=[],found=0,lock=false;
  setHTML(box,`<div class="q">Klang-Memory: 🔊 und Name gehören zusammen</div><div class="grid mem">${cards.map((c,k)=>`<button class="icard" data-k="${k}">❓</button>`).join('')}</div><div id="fb"></div>`);
  const els=$$('.mem .icard');
  els.forEach(b=>b.onclick=()=>{const k=+b.dataset.k,c=cards[k];if(b.classList.contains('seen'))return;
    if(c.snd)clip('instr/'+c.i[0]);
    if(lock||open.includes(k))return;
    setHTML(b,c.snd?'<span class="ie">🔊</span>':`<b>${esc(c.i[1])}</b>`);b.classList.add('sel');open.push(k);
    if(open.length<2)return;lock=true;const[a,z]=open.map(x=>cards[x]);
    if(a.i===z.i&&a.snd!==z.snd){open.forEach(x=>{els[x].classList.remove('sel');els[x].classList.add('seen');setHTML(els[x],`<span class="ie">${a.i[3]}</span><b>${esc(a.i[1])}</b>`)});open=[];lock=false;found++;ding();if(found===set.length)later(()=>win(box,next,'Alle Paare gefunden!'),900)}
    else later(()=>{open.forEach(x=>{els[x].classList.remove('sel');els[x].textContent='❓'});open=[];lock=false},1400)})},
 /* Endduell */
 duel(box,s,next){
  const earI=shuf(INSTR.filter(i=>i[2]<4)).slice(0,3).map(i=>({q:'Welches Instrument hörst du?',clip:'instr/'+i[0],a:[i[1],...shuf(INSTR.filter(x=>x!==i&&x[2]<4)).slice(0,3).map(x=>x[1])]}));
  const earT=shuf(STUECKE).slice(0,3).map(p=>({q:'Welcher Tanz ist das?',clip:'nk/'+p[0],a:[p[1],...shuf(STUECKE.filter(x=>x!==p)).slice(0,3).map(x=>x[1])]}));
  duel(box,shuf([...shuf(QUIZ).slice(0,10).map(q=>({q:q[0],a:q[1]})),...earI,...earT]),()=>win(box,next,'Der Mäusekönig ist besiegt! Alle Notenblätter sind zurück.'))}
};
/* Duell: falsche Fragen kommen wieder */
function duel(box,Q,done){
  const total=Q.length;let right=0;
  const one=()=>{const q=Q.shift();let missed=false;
    setHTML(box,`<div class="hp"><span>👑 Mäusekönig</span><div class="prog"><i style="width:${100-100*right/total}%"></i></div></div><div id="dq"></div>`);
    const after=()=>{if(!missed)right++;else Q.splice(Math.min(3,Q.length),0,q);if(Q.length)one();else done()};
    choice($('#dq'),{q:q.q,a:q.a,clip:q.clip},after,()=>{missed=true})};
  one()}
/* Bühnenbild */
function art(next){
  const SET=['❄️','🌲','🏰','🍬','🧁','🍭','🎄','🐭','💂','🧚','🎼','🌟','🌙','🎁','🔔','🎻'];
  let items=[],sel=-1,drag=false;const box=panel();mode('task');
  setHTML(box,`<div class="q">Baue dein Bühnenbild</div><div class="note">Tippe ein Bild an und ziehe es an die richtige Stelle.</div><svg id="art" viewBox="0 0 360 300"><g id="lay"></g></svg><div>${SET.map(e=>`<button class="sticker" data-e="${e}">${e}</button>`).join('')}</div><div><button class="btn sm alt" id="pl">＋ größer</button><button class="btn sm alt" id="mi">－ kleiner</button><button class="btn sm alt" id="dl">Löschen</button></div><button class="btn" id="nx">Fertig</button>`);
  const lay=$('#lay'),svg=$('#art');
  const rd=()=>setHTML(lay,items.map((it,i)=>`<text data-i="${i}" x="${it.x}" y="${it.y}" font-size="${it.s}" text-anchor="middle" dominant-baseline="central" style="cursor:grab" ${i===sel?'stroke="#f2c14e" stroke-width="1" stroke-dasharray="3"':''}>${it.e}</text>`).join(''));
  $$('.sticker').forEach(b=>b.onclick=()=>{items.push({e:b.dataset.e,x:180,y:150,s:56});sel=items.length-1;rd()});
  svg.onpointerdown=ev=>{const t=ev.target.closest('text');sel=t?+t.dataset.i:-1;drag=!!t;if(t)svg.setPointerCapture(ev.pointerId);rd()};
  svg.onpointermove=ev=>{if(!drag||sel<0)return;const r=svg.getBoundingClientRect();items[sel].x=Math.max(10,Math.min(350,(ev.clientX-r.left)*360/r.width));items[sel].y=Math.max(10,Math.min(290,(ev.clientY-r.top)*300/r.height));rd()};
  svg.onpointerup=()=>{drag=false};
  $('#pl').onclick=()=>{if(sel>=0){items[sel].s=Math.min(160,items[sel].s+12);rd()}};
  $('#mi').onclick=()=>{if(sel>=0){items[sel].s=Math.max(20,items[sel].s-12);rd()}};
  $('#dl').onclick=()=>{if(sel>=0){items.splice(sel,1);sel=-1;rd()}};
  $('#nx').onclick=next}
function finish(){
  leave();const c=CH[ch],first=!P.done[ch];P.done[ch]=1;if(first)P.st+=3;save();
  const t='Du hast ein Notenblatt zurückgeholt!',blatt=ch>0&&ch<8;if(blatt)speak(t);
  document.body.classList.remove('playing');
  setHTML(app(),`<div class="card"><div class="big">📜</div><div class="q center">${blatt?t:ch?'Die Vorstellung ist gerettet!':'Der Prolog ist geschafft!'}</div><div class="sheet"><h3>${esc(c.t)}</h3><ul>${c.sheet.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>${ch<CH.length-1?'<button class="btn" id="nc">Nächstes Kapitel ➜</button>':''}<button class="btn alt" id="bk">Zur Karte</button></div>`);
  const nc=$('#nc');if(nc)nc.onclick=()=>startChapter(ch+1);$('#bk').onclick=()=>draw();scrollTo(0,0)}

/* ============ Seiten ============ */
function map(){
  /* sieben Blätter: Kapitel 1 bis 7, das letzte Kapitel ist das Finale */
  const got=CH.filter((c,i)=>i&&i<8&&P.done[i]).length;
  setHTML(app(),`<div class="card"><b>Der Mäusekönig hat die Notenblätter gestohlen!</b><div class="note">Hol sie zurück, bevor die Uraufführung beginnt. Mit Ton und quer gehaltenem Gerät spielen!</div><div class="pages">${CH.slice(1,8).map((c,i)=>`<span class="${P.done[i+1]?'on':''}">📜</span>`).join('')}</div><div class="note">${got} von 7 Blättern</div></div>${CH.map((c,i)=>{const lock=!(P.open||i===0||P.done[i-1]||P.done[i]);return `<button class="chap${P.done[i]?' done':''}${lock?' lock':''}" data-c="${i}" ${lock?'disabled':''}><span class="em">${P.done[i]?'✅':lock?'🔒':'▶️'}</span><span><small>${chName(i)}</small>${esc(c.t)}</span></button>`}).join('')}`);
  $$('[data-c]').forEach(b=>b.onclick=()=>startChapter(+b.dataset.c));
  if(typeof weltKnopf==='function')weltKnopf();
  neuKarte();
  if(typeof spielstandHinweis==='function')spielstandHinweis(); // nur in der leeren App vom Home-Bildschirm (spielstand.js)
  app().appendChild(versionZeile())}
function training(){
  setHTML(app(),`<div class="card"><b>Üben für die Prüfung</b><div class="note">Alles ist sofort offen, ohne Geschichte.</div>
  <button class="btn" data-t="quiz">❓ Alle ${QUIZ.length} Fragen</button>
  <button class="btn" data-t="klang">🎧 Instrumente am Klang erkennen</button>
  <button class="btn" data-t="fam">🗂️ Instrumente nach Familien ordnen</button>
  <button class="btn" data-t="memory">🃏 Klang-Memory</button>
  <button class="btn" data-t="tanz">💃 Tänze am Klang erkennen</button>
  <button class="btn alt" data-t="lex">📖 Instrumente und Tänze nachschlagen</button></div>`);
  $$('[data-t]').forEach(b=>b.onclick=()=>practice(b.dataset.t))}
function practice(t){
  leave();setHTML(app(),`<div class="play free" data-mode="task">${hud('Üben')}<div class="world"><div id="cast" aria-hidden="true"></div><div id="p"></div></div></div>`);hudWire();
  const box=panel(),back=()=>draw();
  if(t==='quiz')duel(box,shuf(QUIZ).map(q=>({q:q[0],a:q[1]})),()=>win(box,back,'Alle Fragen richtig beantwortet!'));
  if(t==='klang')GAMES.klang(box,{fams:[0,1,2,3,4],n:INSTR.length},back);
  if(t==='fam')GAMES.sort(box,{fams:[0,1,2,3]},back);
  if(t==='memory')GAMES.memory(box,{},back);
  if(t==='tanz')duel(box,shuf(STUECKE).map(p=>({q:'Welches Stück ist das?',clip:'nk/'+p[0],a:[p[1],...shuf(STUECKE.filter(x=>x!==p)).slice(0,3).map(x=>x[1])]})),()=>win(box,back,'Alle Tänze erkannt!'));
  if(t==='lex'){setHTML(box,FAM.map((f,k)=>`<div class="card"><b>${f}</b><div class="grid">${INSTR.filter(i=>i[2]===k).map(instrCard).join('')}</div></div>`).join('')+`<div class="card"><b>Die Tänze</b>${STUECKE.map(p=>`<div class="fb">${p[2]} <b>${esc(p[1])}</b><br>${esc(p[3])}<br>${clipBtn('nk/'+p[0],'🎵 Hören')}</div>`).join('')}</div><div id="info" class="dock"></div>`);
    box.querySelectorAll('[data-in]').forEach(c=>c.onclick=()=>showInstr(inst(c.dataset.in)))}
  scrollTo(0,0)}
function sheets(){
  const got=CH.map((c,i)=>P.done[i]||P.open?`<div class="sheet"><h3>${esc(c.t)}</h3><ul>${c.sheet.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:'').join('');
  setHTML(app(),`<div class="card"><b>Notenmappe</b><div class="note">Das Wichtigste aus jedem Kapitel. Zum Lernen und zum Ausdrucken.</div><button class="btn sm alt noprint" id="all">${P.open?'Nur geschaffte Blätter':'Alle Blätter zeigen'}</button><button class="btn sm alt noprint" id="pr">Drucken</button></div><div class="shelf">${got||'<div class="card">Noch leer. Spiele ein Kapitel durch!</div>'}</div>`);
  $('#all').onclick=()=>{P.open=!P.open;save();sheets()};$('#pr').onclick=()=>print()}
const SRC=[['Klexikon: Peter Tschaikowski','https://klexikon.zum.de/wiki/Peter_Tschaikowski'],['Klexikon: Ballett','https://klexikon.zum.de/wiki/Ballett'],['Klexikon: Orchester','https://klexikon.zum.de/wiki/Orchester'],['Klexikon: Streichinstrument','https://klexikon.zum.de/wiki/Streichinstrument'],['Bachtrack: Der Nussknacker','https://bachtrack.com/de_DE/nutcracker-christmas-tchaikovsky-december-2014'],['WILL Clef Notes: The Nutcracker (englisch)','https://will.illinois.edu/clefnotes/entry/how-the-nutcracker-became-a-holiday-tradition'],['EBSCO: First Performance (englisch)','https://ebsco.com/research-starters/history/first-performance-tchaikovskys-nutcracker']];
function info(){
  setHTML(app(),`<div class="card" id="neu"><b>Was ist neu?</b>${neuAlle()}</div><div class="card"><p>Gedacht für den Musikunterricht der 4. Klasse an einer bayerischen Grundschule.</p><p>Die Rahmenhandlung mit Zeitreise, Maus Pip und gestohlenen Noten ist erfunden. Daten, Orte und Instrumente sind recherchiert.</p>
  <p><b>Vollbild:</b> Im Spiel gibt es in der Leiste oben einen Knopf für das Vollbild. Auf dem iPhone kann der Browser kein Vollbild: Tippe dort auf „Teilen“ und dann auf „Zum Home-Bildschirm“. Von dort startet das Spiel wie eine App, ohne Adressleiste.</p>
  <p><b>Musik:</b> Nussknacker-Ausschnitte aus einer gemeinfreien Aufnahme (National Symphony Orchestra of London, Dirigent Stanford Robinson, Decca), von Wikimedia Commons.</p>
  <p><b>Musik im neuen Abenteuer:</b> selbst aus den Noten gerendert (eigene Abschrift nach der Erstausgabe), mit frei lizenzierten Einzeltönen (siehe Liste unten).</p>
  <p><b>Instrumente:</b> Ausschnitte von Wikimedia Commons (gekürzt und in der Lautstärke angeglichen) und Einzeltöne aus VSCO 2 Community Edition (CC0).</p>
  <details><summary>Alle Aufnahmen mit Urhebern und Lizenzen</summary><ul>${CREDITS.map(c=>`<li>${esc(c[0])}: <a href="${c[3]}" target="_blank" rel="noopener noreferrer">${esc(c[1])}</a>, ${esc(c[2])}</li>`).join('')}</ul></details>
  <p><b>Stimmen und Bilder:</b> mit KI erzeugt.</p>
  <p><b>Fassung:</b> <span id="vers">${esc(versionText())}</span></p>
  <p><b>Datenschutz:</b> Keine Anmeldung, kein Tracking, keine Cookies. Der Spielstand liegt nur auf deinem Gerät. <a href="rechtliches.html#datenschutz" rel="nofollow">Datenschutzhinweis</a> · <a href="rechtliches.html#impressum" rel="nofollow">Impressum</a></p><button class="btn alt" id="au" aria-pressed="${P.auto}">Dialoge laufen von selbst: ${P.auto?'an':'aus'}</button><button class="btn alt" id="sl" aria-pressed="${P.slow}">Spiele langsamer: ${P.slow?'an':'aus'}</button><button class="btn alt" id="op">${P.open?'Kapitel wieder der Reihe nach':'Alle Kapitel freischalten'}</button><button class="btn alt" id="rs">Spielstand löschen</button></div><div class="card"><b>Quellen zum Weiterlesen</b><ul>${SRC.map(s=>`<li><a href="${s[1]}" target="_blank" rel="noopener noreferrer">${esc(s[0])}</a></li>`).join('')}</ul></div>`);
  $('#op').onclick=()=>{P.open=!P.open;save();info()};
  $('#au').onclick=()=>{P.auto=!P.auto;save();info();$('#au').focus()};
  $('#sl').onclick=()=>{P.slow=!P.slow;save();info();$('#sl').focus()};
  $('#rs').onclick=()=>{if(confirm('Wirklich alles löschen?')){P={st:0,done:{},open:false,mute:false,auto:true,slow:false};save();draw()}};
  if(typeof spielstandKarte==='function')spielstandKarte($('#app')); // Spielstand mitnehmen (spielstand.js)
  if(typeof offlineKarte==='function')offlineKarte($('#app'))}
function draw(){leave();ch=-1;document.body.classList.remove('playing');({map,train:training,sheets,info})[view]();$$('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===view));scrollTo(0,0)}
$$('#nav button').forEach(b=>b.onclick=()=>{view=b.dataset.v;draw()});
$('#anyway').onclick=()=>document.body.classList.add('anyway');
save();draw();
