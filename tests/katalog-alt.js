/* Der eingefrorene Katalog 0.28.0-alpha (tests/daten/katalog-0.28.js) für die Tests der alten Form des Notenspiels (Noten ohne takte, Zeitmarken je Note aus zeiten.json) */
const fs=require('node:fs'),path=require('node:path');
module.exports={KATALOG:new Function(fs.readFileSync(path.join(__dirname,'daten/katalog-0.28.js'),'utf8')+';return KATALOG')()};
