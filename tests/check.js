// Aufruf: node tests/check.js — prüft, dass alle Texte vertont sind und alle Dateien existieren.
const fs=require('fs'),path=require('path');process.chdir(path.join(__dirname,'..'));
const {WHO,CH,INSTR,STUECKE,QUIZ}=new Function(fs.readFileSync('data.js','utf8').replace('"use strict";','')+';return {WHO,CH,INSTR,STUECKE,QUIZ}')();
const{aufnahmeSchluessel}=require('../aufnahme.js'); // dieselbe Funktion wie im Spiel: Name der Aufnahme aus Sprecher und Text
const errors=[],texts=[];
const file=f=>{if(!fs.existsSync(f))errors.push('fehlt: '+f)};
const line=l=>{const[w,t]=[l.slice(0,l.indexOf('|')),l.slice(l.indexOf('|')+1)];if(!WHO[w])errors.push('unbekannte Figur: '+l);texts.push([w,t])};
const ohne=t=>texts.push(['',t]); // ohne Kürzel: spricht die Erzählerin (aufnahme.js)
for(const c of CH){file(`img/szene${c.img}.jpg`);for(const s of c.steps){
  (s.say||[]).forEach(line);(s.explore||[]).forEach(o=>{o.lines.forEach(line);if(o.snd)file(`audio/${o.snd}.mp3`);if(o.img)file(o.img)});
  const q=s.choice||s.code||s.order||s.pairs||s.hear;if(q)ohne(q);if(s.why)line(s.why);if(s.intro)line(s.intro);
  if(s.clip&&!s.clip.startsWith('syn:'))file(`audio/${s.clip}.mp3`);
  if(s.a&&new Set(s.a).size!==s.a.length)errors.push('doppelte Antwort: '+q)}}
for(const i of INSTR){ohne(i[1].replace(' (Geige)',', auch Geige genannt')+'. '+i[4]);file(`audio/instr/${i[0]}.mp3`)}
for(const f of ['erz','tsch','pip','koenig','clara','nuss','fee','maus'])file(`img/fig/${f}.webp`);
for(const s of STUECKE)file(`audio/nk/${s[0]}.mp3`);
/* Spielwelt: jede Sprecherkennung in raeume.js braucht einen Namen (WHO, data.js), eine Figur (FIG, app.js) und ihr Bild, sonst bricht die Sprechblase ab */
const FIG=new Function('return '+fs.readFileSync('app.js','utf8').match(/^const FIG=(\{.*?\});/m)[1])();
const welt=require('../raeume.js'),sprecher=new Set();
(function sammle(x){if(typeof x==='string'){const m=/^([A-Z])\|/.exec(x);if(m)sprecher.add(m[1])}else if(Array.isArray(x))x.forEach(sammle);else if(x&&typeof x==='object')Object.values(x).forEach(sammle)})(welt);
for(const w of sprecher){if(!WHO[w])errors.push('Spielwelt: Sprecher ohne Namen in WHO: '+w);if(!FIG[w])errors.push('Spielwelt: Sprecher ohne Figur in FIG: '+w);else file(`img/fig/${FIG[w][0]}.webp`)}
for(const[q,a]of QUIZ){ohne(q);if(new Set(a).size!==4)errors.push('keine 4 verschiedenen Antworten: '+q)}
['Richtig!','Super gemacht!','Du hast ein Notenblatt zurückgeholt!'].forEach(ohne);texts.push(['P','Nicht ganz. Versuch es noch einmal.']); // wie hintLine() in app.js
texts.forEach(([w,t])=>file(`audio/vo/${aufnahmeSchluessel(w,t)}.mp3`));
/* Versionsanzeige: alle ?v= in index.html tragen dieselbe Version (semantisch: Haupt.Neben.Fehler, z. B. 0.16.0), der Stand (Datum) steht daneben, und app.js zeigt beides an */
{const html=fs.readFileSync('index.html','utf8'),vs=[...html.matchAll(/\?v=([\w.-]+)/g)].map(m=>m[1]);
 if(!vs.length||new Set(vs).size!==1)errors.push('index.html: ?v= fehlt oder ist nicht überall gleich: '+[...new Set(vs)].join(', '));
 else if(!/^\d+\.\d+\.\d+(-[0-9a-z.]+)?$/.test(vs[0]))errors.push('index.html: ?v= ist keine semantische Version (Haupt.Neben.Fehler, wahlweise mit Zusatz wie -alpha): '+vs[0]);
 /* Was ist neu: der oberste Eintrag gehört zur Version und zum Stand in index.html, die Versionen fallen von oben nach unten, kein Eintrag ist leer */
 try{const{NEUIGKEITEN:N}=require('../neuigkeiten.js'),stand=(html.match(/<meta name="stand" content="([^"]*)"/)||[])[1],zahl=v=>{const[k,zusatz]=v.split('-');return k.split('.').reduce((a,x)=>a*1000+ +x,0)-(zusatz?0.5:0)}; /* eine Vorabversion (0.17.0-alpha) liegt vor ihrer fertigen Version (0.17.0) */
  if(!Array.isArray(N)||!N.length)errors.push('neuigkeiten.js: kein Eintrag');
  else{if(N[0].version!==vs[0])errors.push('neuigkeiten.js: oberster Eintrag ('+N[0].version+') passt nicht zur Version in index.html ('+vs[0]+')');
   if(N[0].datum!==stand)errors.push('neuigkeiten.js: Datum des obersten Eintrags ('+N[0].datum+') passt nicht zum Stand in index.html ('+stand+')');
   N.forEach((n,i)=>{if(!/^\d+\.\d+\.\d+(-[0-9a-z.]+)?$/.test(n.version||'')||!/^\d\d\.\d\d\.\d{4}$/.test(n.datum||''))errors.push('neuigkeiten.js: Eintrag '+i+' ohne gültige Version oder Datum');
    else if(i&&zahl(n.version)>=zahl(N[i-1].version))errors.push('neuigkeiten.js: Versionen nicht absteigend bei '+n.version);
    const zeilen=['neu','besser','bekannt'].flatMap(k=>n[k]||[]);if(!(n.neu||[]).length&&!(n.besser||[]).length)errors.push('neuigkeiten.js: '+n.version+' nennt nichts Neues und nichts Verbessertes');
    if(zeilen.some(z=>typeof z!=='string'||z.trim().length<8))errors.push('neuigkeiten.js: '+n.version+' hat eine leere oder zu kurze Zeile')})}
  if(!/neuigkeiten\.js\?v=/.test(html))errors.push('index.html lädt neuigkeiten.js nicht')}catch(e){errors.push('neuigkeiten.js nicht lesbar: '+e.message)}
 /* Update-Hinweis und App-Icon: die drei Teile des Hinweises sind da (sw.js wechselt auf Bitte, offline.js meldet und löst aus, app.js zeigt den Balken), das Manifest ist gültig und seine Icons liegen vor */
 {const sw=fs.readFileSync('sw.js','utf8'),off=fs.readFileSync('offline.js','utf8'),app=fs.readFileSync('app.js','utf8');
  if(!/addEventListener\('message'[\s\S]{0,120}skipWaiting\(\)/.test(sw))errors.push('sw.js: wechselt nicht auf Bitte der Seite (message → skipWaiting)');
  if(!/function offUpdateJetzt\(/.test(off)||!/updateBereit\(\)/.test(off))errors.push('offline.js: meldet eine wartende neue Fassung nicht (offUpdateJetzt, updateBereit)');
  if(!/function updateBereit\(/.test(app)||!/offUpdateJetzt\(\)/.test(app))errors.push('app.js: zeigt den Update-Hinweis nicht (updateBereit)');
  for(const m of html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g))file(m[1]);
  const mf=(html.match(/<link rel="manifest" href="([^"]+)"/)||[])[1];
  if(!mf)errors.push('index.html: kein Manifest verlinkt');
  else try{const j=JSON.parse(fs.readFileSync(mf,'utf8'));if(!j.name||!Array.isArray(j.icons)||!j.icons.length)errors.push(mf+': Name oder Icons fehlen');for(const i of j.icons||[])file(i.src)}catch(e){errors.push(mf+' nicht lesbar: '+e.message)}}
 if(!/<meta name="stand" content="\d{2}\.\d{2}\.\d{4}">/.test(html))errors.push('index.html: <meta name="stand" content="TT.MM.JJJJ"> fehlt');
 const app=fs.readFileSync('app.js','utf8');
 if(!/versionZeile\(\)/.test(app.slice(app.indexOf('function map()'),app.indexOf('function training()'))))errors.push('app.js: die Startseite zeigt die Version nicht (versionText)');
 if(!/versionText\(\)/.test(app.slice(app.indexOf('function info()'),app.indexOf('function draw()'))))errors.push('app.js: die Info-Seite zeigt die Version nicht (versionText)')}
console.log(errors.length?errors.join('\n'):`OK: ${texts.length} Texte vertont, alle Dateien vorhanden`);process.exit(errors.length?1:0);
