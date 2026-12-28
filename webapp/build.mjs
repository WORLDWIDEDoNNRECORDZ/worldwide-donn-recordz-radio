import fs from 'node:fs'; import path from 'node:path';
fs.rmSync('dist',{recursive:true,force:true}); fs.mkdirSync('dist',{recursive:true});
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const parts={};
for(const f of walk('.')){
 if(f.startsWith('dist/')||f==='build.mjs'||f==='package.json') continue;
 const m=f.match(/^(.*)\.b64\.part(\d+)$/);
 if(m){(parts[m[1]]??=[])[+m[2]]=fs.readFileSync(f,'utf8');continue;}
 if(f.endsWith('.b64')){const dest=path.join('dist',f.replace(/\.b64$/,''));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,Buffer.from(fs.readFileSync(f,'utf8'),'base64'));continue;}
 const dest=path.join('dist',f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(f,dest);
}
for(const [base,chunks] of Object.entries(parts)){const dest=path.join('dist',base);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,Buffer.from(chunks.join(''),'base64'));}
console.log('built web dist');
