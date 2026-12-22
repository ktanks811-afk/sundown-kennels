// node run.cjs <script.cjs> [width height]   opens the game in headless Chromium with the clock stopped; TOUCH=1 emulates a phone, NEW=1 is a first-time player, NOACCOUNTS=1 leaves sign up and log in off
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const SITE=process.env.SITE||path.join(__dirname,'..'),T={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg',glb:'model/gltf-binary'};
const srv=http.createServer((q,r)=>{let u=q.url.split('?')[0];if(u=='/')u='/index.html';fs.readFile(path.join(SITE,u),(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',T[u.split('.').pop()]||'');r.end(d)})}).listen(0);
const [,,script,w=844,h=390]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const c=await b.newContext({hasTouch:!!process.env.TOUCH,isMobile:!!process.env.TOUCH,viewport:{width:+w,height:+h}}),p=await c.newPage();
p.on('console',m=>/Driver|fonts|ERR_FAILED/.test(m.text())||console.log('>',m.text().slice(0,900)));p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').slice(0,500)));
await p.route('https://fonts.g*/**',r=>r.abort());
await p.addInitScript(([new_,off])=>{window.__manual=1;if(!off)window.__accounts=true;if(!localStorage.getItem('ninja-game-v1')&&!new_)localStorage.setItem('ninja-game-v1','{"level":1,"power":"Ember"}')},[!!process.env.NEW,!!process.env.NOACCOUNTS]);
const boot=async()=>{await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>window.__g&&(__g.explore||/not load/.test(document.getElementById('enter').textContent))||/could not/.test(document.getElementById('lmsg').textContent),null,{timeout:90000,polling:200});};await boot();
const run=(n,dt=1/30)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)__g.step(dt);__g.draw()},[n,dt]),shot=n=>p.screenshot({path:path.join(__dirname,'out',n+'.jpg'),type:'jpeg',quality:80});
fs.mkdirSync(path.join(__dirname,'out'),{recursive:true});await require(path.resolve(script))({p,run,shot,boot,cdp:await c.newCDPSession(p)});await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,900));process.exit(1)});
