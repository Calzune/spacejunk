// Ger sw.js ett nytt versionsnamn när något i spelet har ändrats: node tools/version.js. Med --prov ändras inget, den säger bara till om det är glömt.
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..'), at = f => path.join(dir, f), s = fs.readFileSync(at('sw.js'), 'utf8');
const F = eval(s.match(/F = (\[.*\]);/)[1]), h = require('crypto').createHash('sha256'); for (const f of F) h.update(f).update(fs.readFileSync(at(f === './' ? 'index.html' : f)));
const old = s.match(/const C = '([^']*)'/)[1], now = 'junkstronaut-' + h.digest('hex').slice(0, 10), miss = [...fs.readFileSync(at('index.html'), 'utf8').matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]).filter(f => !F.includes(f));
if (miss.length) { console.log('Saknas i sw.js:', miss.join(', ')); process.exit(1); }
if (old === now) console.log('Rätt version:', now); else if (process.argv[2] === '--prov') { console.log('Glömt: kör node tools/version.js'); process.exit(1); } else { fs.writeFileSync(at('sw.js'), s.replace(old, now)); console.log('Ny version:', now); }
