// node tests/retry.cjs   a file that fails to arrive is asked for again; one that never arrives leaves a clear message
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const SITE=path.join(__dirname,'..'),T={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg'};let fail={};
const srv=http.createServer((q,r)=>{let u=q.url.split('?')[0];if(u=='/')u='/index.html';if(fail[u]>0){fail[u]--;r.statusCode=403;return r.end()}fs.readFile(path.join(SITE,u),(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',T[u.split('.').pop()]||'application/octet-stream');r.end(d)})}).listen(0);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [f,n] of [['/game.js',1],['/app.js',2],['/stage.js',1],['/ninja.glb',1],['/app.js',99]]){fail={[f]:n};const c=await b.newContext({viewport:{width:740,height:360},serviceWorkers:'block'}),p=await c.newPage();await p.addInitScript(()=>{window.__manual=1});await p.goto('http://localhost:'+srv.address().port+'/');
const how=await p.waitForFunction(()=>document.getElementById('load').hidden?'started':/tap to try/.test(document.getElementById('lmsg').textContent)?'asks to tap':0,null,{timeout:60000,polling:200}).then(h=>h.jsonValue(),()=>'STUCK');console.log(f,'failing',n,'times:',how);
if(n>9){await p.screenshot({path:'/tmp/retry.png'});fail={};await p.mouse.click(300,150);await p.waitForFunction(()=>document.getElementById('load').hidden,null,{timeout:60000});console.log('after the tap: started')}await c.close()}
await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)});
