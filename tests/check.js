// Aufruf: node tests/check.js — prüft, dass alle Texte vertont sind und alle Dateien existieren.
const fs=require('fs'),path=require('path');process.chdir(path.join(__dirname,'..'));
const {WHO,CH,INSTR,STUECKE,QUIZ}=new Function(fs.readFileSync('data.js','utf8').replace('"use strict";','')+';return {WHO,CH,INSTR,STUECKE,QUIZ}')();
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(16).padStart(8,'0')};
const errors=[],texts=[];
const file=f=>{if(!fs.existsSync(f))errors.push('fehlt: '+f)};
const line=l=>{const[w,t]=[l.slice(0,l.indexOf('|')),l.slice(l.indexOf('|')+1)];if(!WHO[w])errors.push('unbekannte Figur: '+l);texts.push(t)};
for(const c of CH){file(`img/szene${c.img}.jpg`);for(const s of c.steps){
  (s.say||[]).forEach(line);(s.explore||[]).forEach(o=>{o.lines.forEach(line);if(o.snd)file(`audio/${o.snd}.mp3`);if(o.img)file(o.img)});
  const q=s.choice||s.code||s.order||s.pairs||s.hear;if(q)texts.push(q);if(s.why)line(s.why);if(s.intro)line(s.intro);
  if(s.clip&&!s.clip.startsWith('syn:'))file(`audio/${s.clip}.mp3`);
  if(s.a&&new Set(s.a).size!==s.a.length)errors.push('doppelte Antwort: '+q)}}
for(const i of INSTR){texts.push(i[1].replace(' (Geige)',', auch Geige genannt')+'. '+i[4]);file(`audio/instr/${i[0]}.mp3`)}
for(const f of ['erz','tsch','pip','koenig','clara','nuss','fee','maus'])file(`img/fig/${f}.webp`);
for(const s of STUECKE)file(`audio/nk/${s[0]}.mp3`);
/* Spielwelt: jede Sprecherkennung in raeume.js braucht einen Namen (WHO, data.js), eine Figur (FIG, app.js) und ihr Bild, sonst bricht die Sprechblase ab */
const FIG=new Function('return '+fs.readFileSync('app.js','utf8').match(/^const FIG=(\{.*?\});/m)[1])();
const welt=require('../raeume.js'),sprecher=new Set();
(function sammle(x){if(typeof x==='string'){const m=/^([A-Z])\|/.exec(x);if(m)sprecher.add(m[1])}else if(Array.isArray(x))x.forEach(sammle);else if(x&&typeof x==='object')Object.values(x).forEach(sammle)})(welt);
for(const w of sprecher){if(!WHO[w])errors.push('Spielwelt: Sprecher ohne Namen in WHO: '+w);if(!FIG[w])errors.push('Spielwelt: Sprecher ohne Figur in FIG: '+w);else file(`img/fig/${FIG[w][0]}.webp`)}
for(const[q,a]of QUIZ){texts.push(q);if(new Set(a).size!==4)errors.push('keine 4 verschiedenen Antworten: '+q)}
texts.push('Richtig!','Super gemacht!','Nicht ganz. Versuch es noch einmal.','Du hast ein Notenblatt zurückgeholt!');
texts.forEach(t=>file(`audio/vo/${hash(t)}.mp3`));
console.log(errors.length?errors.join('\n'):`OK: ${texts.length} Texte vertont, alle Dateien vorhanden`);process.exit(errors.length?1:0);
