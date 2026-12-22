// Makes the page an app: works offline after the first visit, updates itself on the next start, and can go on the home screen.
const $ = id => document.getElementById(id);
const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const hosted = self === top && 'serviceWorker' in navigator && isSecureContext;

// Runs before the game starts, so a waiting update can be switched on without interrupting play.
export async function prepare() {
  if (!hosted) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg?.waiting || !navigator.serviceWorker.controller) return;
    await new Promise(done => { navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }); reg.waiting.postMessage('update'); setTimeout(done, 3000); });
    location.reload(); await new Promise(() => {});
  } catch (e) { console.error(e); }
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
