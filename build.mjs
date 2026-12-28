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
    <style>html,body{background:#05050c;color:#fff}#boot{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#05050c;z-index:9999;font-family:system-ui,sans-serif;text-align:center;padding:24px}#boot .disc{width:84px;height:84px;border-radius:50%;border:6px solid #DC143C;background:radial-gradient(circle,#66000F 0 26%,#111 27% 100%);animation:spin 1.6s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}#boot button{background:#DC143C;color:#fff;border:0;border-radius:999px;padding:12px 26px;font-weight:700;display:none}</style>
    <script>
    if('serviceWorker' in navigator){var reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',function(){if(reloaded)return;reloaded=true;location.reload()});window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(function(r){r.update()}).catch(function(){})})}
    (function(){var n=0;var iv=setInterval(function(){n++;var b=document.getElementById('boot');var root=document.getElementById('root');if(root&&root.children.length>0){clearInterval(iv);if(b)b.remove();return}if(n>=60){clearInterval(iv);var t=document.getElementById('boot-msg');if(t)t.textContent='Still loading — tap to refresh the station.';var btn=document.getElementById('boot-btn');if(btn)btn.style.display='block'}},100)})();
    </script>
  </head>`;
    html = html.replace(/<meta name="viewport"[^>]*\/>/, '').replace('</head>', head)
      .replace('<div id="root"></div>', '<div id="root"></div><div id="boot"><div class="disc"></div><div style="letter-spacing:2px;font-weight:800">WORLDWIDE <span style="color:#FF2400">D</span><span style="text-transform:none">o</span><span style="color:#FF2400">NN</span> RECORDZ RADIO</div><div id="boot-msg" style="opacity:.75">Tuning in…</div><button id="boot-btn" onclick="location.reload()">RELOAD</button></div>');
    fs.writeFileSync(idx, html);
  }
}
