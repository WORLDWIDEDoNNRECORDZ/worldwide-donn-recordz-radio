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
// PWA head injection (Expo single-output ignores +html.tsx)
{
  const idx = path.join('dist','index.html');
  let html = fs.readFileSync(idx,'utf8');
  if (!html.includes('manifest.webmanifest')) {
    const head = `<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover" />
    <meta name="description" content="The Voice of the Streets. The Sound of the World." />
    <link rel="manifest" href="/manifest.webmanifest" />
    <meta name="theme-color" content="#05050c" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="DoNN RADIO" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png" />
    <script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}</script>
  </head>`;
    html = html.replace(/<meta name="viewport"[^>]*\/>/, '').replace('</head>', head);
    fs.writeFileSync(idx, html);
  }
}
