/* End-to-end check of the real desktop shell (main.js + preload.js + index.html).
 * Launches Electron, drives it over the Chrome DevTools Protocol and asserts desktop behaviour.
 * Linux CI:  xvfb-run -a node test/desktop.js        (set SHOTS=dir to save screenshots)
 */
const { spawn } = require('node:child_process');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const electron = require('electron');

const PORT = 9300 + Math.floor(Math.random() * 400);
const SHOTS = process.env.SHOTS;
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'pomofocus-test-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let child, ws, id = 0; const pending = new Map();

async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find(t => t.type === 'page' && t.url.startsWith('app://pomofocus'));
      if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; }); break; }
    } catch { /* not up yet */ }
    await sleep(500);
  }
  assert.ok(ws, 'could not attach to the app window');
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
}
const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result.result.value;
}
async function shot(name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64'));
}

(async () => {
  const bin = process.env.APP_BIN; // set to test an installed/packaged binary instead of `electron .`
  const args = [...(bin ? [] : ['.']), '--no-sandbox', `--remote-debugging-port=${PORT}`, `--user-data-dir=${userData}`];
  child = spawn(bin || electron, args, { stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, ELECTRON_ENABLE_LOGGING: '0' } });
  await connect();
  await ev('new Promise(r=>document.readyState==="complete"?r():addEventListener("load",r))');
  await sleep(800);

  // 1. Identity + "no browser chrome": inner area fills the window (no menu/tab/address bar in it)
  const win = await ev('({title:document.title,dt:!!window.desktop,cls:document.documentElement.className,gap:outerHeight-innerHeight,gapW:outerWidth-innerWidth})');
  console.log('window:', win);
  assert.ok(/PomoFocus/.test(win.title), 'title carries the app name: ' + win.title);
  assert.ok(win.dt && /is-desktop/.test(win.cls), 'preload marked the page as desktop');
  assert.strictEqual(win.gap, 0, 'no menu bar / toolbar inside the window (gap=' + win.gap + ')');
  assert.ok(await ev('location.origin') === 'app://pomofocus', 'runs from app:// not a web page');
  await shot('01-start');

  // 2. Selects have a custom arrow and right padding
  await ev('document.querySelector("#addTask").click()');
  await sleep(700);
  const sel = await ev('(()=>{const s=document.querySelector("#taskProject");const c=getComputedStyle(s);return{ap:c.appearance,pr:parseFloat(c.paddingRight),bg:c.backgroundImage.slice(0,20),pos:c.backgroundPosition}})()');
  console.log('select:', sel);
  assert.ok(sel.ap === 'none' && sel.pr >= 40 && sel.bg.startsWith('url('), 'select uses the custom arrow');

  // 3. THE BUG: opening the editor / adding tasks must not rescale the wallpaper layer
  const png = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#2a6"/><circle cx="800" cy="450" r="300" fill="#fc3"/></svg>');
  await ev(`state.wallpaper=${JSON.stringify(png)};applyTheme();null`);
  await ev('document.querySelector("#closeModal")&&closeModal();null');
  await sleep(600);
  const rect = () => ev('(()=>{const r=document.querySelector("#bgLayer").getBoundingClientRect();return[r.x,r.y,r.width,r.height,document.documentElement.scrollHeight,innerHeight]})()');
  const before = await rect();
  await ev('document.querySelector("#addTask").click()'); await sleep(700);
  const during = await rect();
  await shot('02-editor-open');
  for (let n = 0; n < 8; n++) { // grow the page well past one screen
    await ev(`(()=>{const f=document.querySelector("#taskForm");f.elements.title.value="Task ${n}";f.requestSubmit()})()`); await sleep(250);
    if (n < 7) { await ev('document.querySelector("#addTask").click()'); await sleep(450); }
  }
  await sleep(600);
  const after = await rect();
  await shot('03-many-tasks');
  console.log('bg layer before/during/after:', before, during, after);
  assert.deepStrictEqual(before.slice(0, 4), during.slice(0, 4), 'wallpaper layer unchanged when the editor opens');
  assert.deepStrictEqual(before.slice(0, 4), after.slice(0, 4), 'wallpaper layer unchanged after adding many tasks');
  assert.ok(after[4] > after[5], 'page really did grow taller than the window (scrollHeight ' + after[4] + ' > ' + after[5] + ')');
  assert.strictEqual(await ev('getComputedStyle(document.body).backgroundImage'), 'none', 'body no longer paints the wallpaper');

  // 4. Wallpaper remove, storage, sound settings survive a restart
  await ev('state.volume=.4;state.ringtone="alarm-boom";save();saveNow();null');
  await ev('state.wallpaper="";applyTheme();saveNow();null');
  child.kill(); await sleep(1500);
  child = spawn(bin || electron, args, { stdio: ['ignore', 'inherit', 'inherit'] });
  ws = null; await connect(); await sleep(1000);
  const persisted = await ev('(()=>{const s=JSON.parse(localStorage.getItem("pomo-state"));return{tasks:s.tasks.length,vol:s.volume,tone:s.ringtone,wp:s.wallpaper}})()');
  console.log('after restart:', persisted);
  assert.deepStrictEqual(persisted, { tasks: 8, vol: .4, tone: 'alarm-boom', wp: '' }, 'tasks and sound settings persisted');
  assert.ok(fs.existsSync(path.join(userData, 'window-state.json')), 'window size/position remembered');
  await shot('04-after-restart');
  console.log('desktop tests passed');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => { try { child.kill(); } catch {} setTimeout(() => process.exit(process.exitCode || 0), 300); });
