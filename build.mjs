import fs from 'node:fs'; import path from 'node:path';
fs.cpSync('site','dist',{recursive:true});
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const parts={};
for(const f of walk('b64')){
  const m=f.match(/^(.*)\.b64\.part(\d+)$/);
  if(m){(parts[m[1]]??=[])[+m[2]]=fs.readFileSync(f,'utf8');continue;}
  const rel=path.relative('b64',f).replace(/\.b64$/,'');const dest=path.join('dist',rel);
  fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,Buffer.from(fs.readFileSync(f,'utf8'),'base64'));
}
for(const [base,chunks] of Object.entries(parts)){
  const rel=path.relative('b64',base);const dest=path.join('dist',rel);
  fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,Buffer.from(chunks.join(''),'base64'));
}
console.log('built dist');
