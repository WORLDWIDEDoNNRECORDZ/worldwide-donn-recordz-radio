import fs from 'node:fs'; import path from 'node:path';
fs.cpSync('site','dist',{recursive:true});
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
for(const f of walk('b64')){const rel=path.relative('b64',f).replace(/\.b64$/,'');const dest=path.join('dist',rel);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,Buffer.from(fs.readFileSync(f,'utf8'),'base64'));}
console.log('built dist');
