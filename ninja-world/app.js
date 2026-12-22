// Makes the page an app: works offline after the first visit, updates itself when it starts or is opened again, and can go on the home screen.
const $ = id => document.getElementById(id);
const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const hosted = self === top && 'serviceWorker' in navigator && isSecureContext;

// Switches to a saved new version. The page starts again with it.
async function change(worker) {
  await new Promise(done => { navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }); worker.postMessage('update'); setTimeout(done, 3000); });
  location.reload(); await new Promise(() => {});
}
const within = (ms, promise) => Promise.race([promise, new Promise(done => setTimeout(done, ms))]);
const saved = worker => new Promise(done => { const look = () => { if (worker.state === 'installed') done(true); else if (worker.state !== 'installing') done(false); }; worker.addEventListener('statechange', look); look(); });

// Runs before the game starts: asks for a newer version and switches to it right away. On a slow or missing line the game starts with what it has.
export async function prepare() {
  if (!hosted) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg || !navigator.serviceWorker.controller) return;
    if (!reg.waiting && navigator.onLine) { await within(2500, reg.update().catch(() => {})); if (reg.installing) await within(8000, saved(reg.installing)); }
    if (reg.waiting) await change(reg.waiting);
  } catch (e) { console.error(e); }
}

// An app on the home screen can stay open for days. Coming back to it looks for a newer version, which takes over as soon as free() says nothing would be interrupted.
export function stayFresh(free) {
  if (!hosted) return; let asked = Date.now(), busy = false;
  const look = async () => {
    if (busy || document.hidden) return; busy = true;
    try { const reg = await navigator.serviceWorker.getRegistration(); if (reg && navigator.onLine && Date.now() - asked > 60000) { asked = Date.now(); await reg.update().catch(() => {}); if (reg.installing) await within(20000, saved(reg.installing)); } if (reg?.waiting && navigator.serviceWorker.controller && !document.hidden && free()) await change(reg.waiting); } catch (e) { console.error(e); }
    busy = false;
  };
  document.addEventListener('visibilitychange', look); setInterval(look, 15000);
}

// Runs once the game is up, so saving files for offline play does not slow the first load.
export async function ready() {
  if (!hosted) return;
  try {
    await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready;
    navigator.storage?.persist?.().catch(() => {}); reg.active.postMessage('fill');
  } catch (e) { console.error(e); }
}

export function installButton({ open, shut }) {
  if (!hosted || installed) return;
  const button = $('install'), apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); let prompt = self.installPrompt;
  const show = () => { button.hidden = !(apple || prompt); }; show();
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; show(); });
  addEventListener('appinstalled', () => { button.hidden = true; });
  button.onclick = async () => { if (!prompt) return open($('getapp')); prompt.prompt(); await prompt.userChoice; prompt = self.installPrompt = null; show(); };
  $('gotapp').onclick = () => shut($('getapp'));
}
