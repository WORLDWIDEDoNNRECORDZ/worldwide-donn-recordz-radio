import fs from 'node:fs'; import path from 'node:path';
// Clean output: stale files from older generations must never ship.
fs.rmSync('dist',{recursive:true,force:true});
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
    // 2026-12-28 kill-switch: NO service worker registration. Old workers
    // trapped installed phones on a stale shell; /sw.js now unregisters
    // itself and purges caches, and this cleanup removes any registration
    // the kill-switch has not reached yet. Harmless no-op once clean.
    window.__donnCleanup=function(){var jobs=[];try{if('serviceWorker' in navigator){jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister().catch(function(){})}))}).catch(function(){}))}}catch(e){}try{if('caches' in window){jobs.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k).catch(function(){})}))}).catch(function(){}))}}catch(e){}return Promise.all(jobs)};
    window.__donnFresh=function(){var go=function(){try{location.replace(location.pathname+'?fresh='+Date.now().toString(36))}catch(e){location.reload()}};try{window.__donnCleanup().then(go,go)}catch(e){go()}};
    window.__donnCleanup();
    (function(){var n=0;var lastErr='';window.addEventListener('error',function(ev){lastErr=(ev&&ev.message)||'script error'},true);
    var iv=setInterval(function(){n++;var b=document.getElementById('boot');var root=document.getElementById('root');
    if(root&&root.children.length>0){clearInterval(iv);if(b)b.remove();try{sessionStorage.removeItem('donn-boot-retry')}catch(e){}return}
    if(n===100){var retried=false;try{retried=!!sessionStorage.getItem('donn-boot-retry');if(!retried)sessionStorage.setItem('donn-boot-retry','1')}catch(e){}
      if(!retried){clearInterval(iv);window.__donnFresh();return}
      var t=document.getElementById('boot-msg');if(t)t.textContent='Still loading — tap RELOAD to clear the old copy and fetch the station fresh.'+(lastErr?' ('+lastErr+')':'');
      var btn=document.getElementById('boot-btn');if(btn)btn.style.display='block';clearInterval(iv)}},100)})();
    </script>
  </head>`;
    html = html.replace(/<meta name="viewport"[^>]*\/>/, '').replace('</head>', head)
      .replace('<div id="root"></div>', '<div id="root"></div><div id="boot"><div class="disc"></div><div style="letter-spacing:2px;font-weight:800">WORLDWIDE <span style="color:#FF2400">D</span><span style="text-transform:none">o</span><span style="color:#FF2400">NN</span> RECORDZ RADIO</div><div id="boot-msg" style="opacity:.75">Tuning in…</div><button id="boot-btn" onclick="window.__donnFresh&&window.__donnFresh()">RELOAD</button></div>');
    fs.writeFileSync(idx, html);
  }
}
// Generation guard (2026-12-28): index.html once referenced an entry bundle
// that was not in the deployment (mixed generations) and the live app stuck
// on the boot screen everywhere. Fail the build instead of shipping that.
{
  const html = fs.readFileSync(path.join('dist','index.html'),'utf8');
  const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  const missing = srcs.filter(s => !fs.existsSync(path.join('dist', s.replace(/^\//,''))));
  if (missing.length) { console.error('BUILD FAILED: index.html references missing bundles:', missing); process.exit(1); }
  console.log('bundle guard ok:', srcs.join(', '));
}
// Generation prune (2026-12-31): snapshot pushes cannot delete, so the repo
// can retain stale hashed bundles from older generations and the b64 decode
// above would ship them. Keep only JS reachable from index.html (script srcs,
// then chunk filenames mentioned by kept bundles, to a fixpoint); delete rest.
{
  const jsDir = path.join('dist','_expo','static','js','web');
  const all = fs.readdirSync(jsDir).filter(f => f.endsWith('.js'));
  const html = fs.readFileSync(path.join('dist','index.html'),'utf8');
  const keep = new Set([...html.matchAll(/<script src="[^"]*\/([^"/]+\.js)"/g)].map(m => m[1]));
  let grew = true;
  while (grew) {
    grew = false;
    for (const f of [...keep]) {
      const p = path.join(jsDir, f);
      if (!fs.existsSync(p)) continue;
      const text = fs.readFileSync(p,'utf8');
      for (const name of all) if (!keep.has(name) && text.includes(name)) { keep.add(name); grew = true; }
    }
  }
  const pruned = all.filter(f => !keep.has(f));
  for (const f of pruned) fs.rmSync(path.join(jsDir, f));
  console.log('generation prune ok: kept', keep.size, 'pruned', pruned.length, pruned.join(', '));
}
// SPA deep links: Cloudflare ignores /* /index.html 200 (loop), so serve the
// app shell as 404.html; the router reads the path and renders the screen.
fs.copyFileSync(path.join('dist','index.html'), path.join('dist','404.html'));
console.log('404 app shell written');
