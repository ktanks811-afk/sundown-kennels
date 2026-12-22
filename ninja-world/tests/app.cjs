// node app.cjs <folder>   the app parts: button, offline play, updating (works on the folder given: use a copy)
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path'),{execSync}=require('child_process');
const SITE=process.argv[2],T={js:'text/javascript',html:'text/html',json:'application/json',webmanifest:'application/manifest+json',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2'};let hits=[],down=false;
const srv=http.createServer((q,r)=>{if(down)return q.socket.destroy();let u=q.url.split('?')[0];if(u=='/')u='/index.html';hits.push(u);fs.readFile(path.join(SITE,u),(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',T[u.split('.').pop()]||'application/octet-stream');r.setHeader('cache-control','max-age=0, must-revalidate');r.end(d)})}).listen(0);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:740,height:360},deviceScaleFactor:1,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'}),p=await c.newPage();
p.on('console',m=>/Driver/.test(m.text())||console.log('>',m.text().slice(0,400)));p.on('pageerror',e=>console.log('ERR',e.message));p.on('requestfailed',r=>console.log('failed',r.url(),r.failure()?.errorText));p.on('request',r=>{if(!/localhost|^data:|^blob:/.test(r.url()))console.log('OUTSIDE',r.url())});
await p.addInitScript(()=>{window.__manual=1});const url='http://localhost:'+srv.address().port+'/';
const up=()=>p.waitForFunction(()=>window.__g?.explore||/could not/.test(document.getElementById('lmsg').textContent),null,{timeout:90000,polling:300}),step=n=>p.evaluate(n=>{for(let i=0;i<n;i++)__g.step(1/30);__g.draw()},n),stored=()=>p.evaluate(async()=>{let n=0;for(const k of await caches.keys())n+=(await(await caches.open(k)).keys()).length;return n});
await p.goto(url);await up();await step(5);await p.screenshot({path:'out/app1.png'});
await p.click('#install');await p.screenshot({path:'out/app2.png'});await p.click('#gotapp');
const cdp=await c.newCDPSession(p);console.log('install errors',JSON.stringify((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors),'manifest errors',JSON.stringify((await cdp.send('Page.getAppManifest')).errors));
let n=0;for(let i=0;i<60&&(n=await stored())<41;i++)await p.waitForTimeout(500);console.log('stored',n);
down=true;await p.reload();await up();await p.click('#enter');await p.waitForTimeout(700);await step(30);console.log('offline mode world',await p.evaluate(()=>document.body.className));await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'out/app3.png'});
await p.evaluate(()=>__g.setMode(__g.dojo));await p.click('#make');await p.waitForFunction(()=>document.body.classList.contains('making'),null,{timeout:60000});console.log('offline creator ok');
down=false;hits=[];fs.appendFileSync(path.join(SITE,'saves.js'),'\nself.__updated = 1;\n');execSync('node '+path.join(SITE,'tools/stamp.mjs'));
await p.reload();await up();await p.waitForTimeout(3000);const seen=()=>p.evaluate(()=>!!self.__updated);console.log('first start after update, new code:',await seen());await p.reload();await p.waitForTimeout(1500);await up();console.log('second start, new code:',await seen(),'fetched',[...new Set(hits)].join(' '),'stored',await stored());
await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
