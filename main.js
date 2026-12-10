/* Desktop shell (Windows / Linux / macOS). The UI is the same index.html used in the browser.
 * It is served from a custom app:// scheme instead of a local HTTP port, so:
 *   - no network port is opened on the user's machine
 *   - the origin is stable, so localStorage / IndexedDB persist between launches
 */
const { app, BrowserWindow, Menu, protocol, shell, session, nativeImage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const core = require('./core');

const ORIGIN = 'app://pomofocus';
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null;
const icon = nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png'));

function handleRequest(request) {
  const url = new URL(request.url);
  const headers = { 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': core.CSP, 'Referrer-Policy': 'no-referrer' };
  if (url.hostname !== 'pomofocus') return new Response('Not found', { status: 404, headers });

  if (url.pathname === '/api/notion/query') {
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST' } });
    return request.text().then(async text => {
      if (text.length > core.MAX_BODY) return jsonResponse(413, { error: 'Request too large.' }, headers);
      const { status, body } = await core.notionQuery(text);
      return jsonResponse(status, body, headers);
    });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers });
  const rel = core.resolveStatic(url.pathname);
  if (!rel) return new Response('Not found', { status: 404, headers });
  return fs.promises.readFile(path.join(core.root, rel))
    .then(data => new Response(request.method === 'HEAD' ? null : data, { status: 200, headers: { ...headers, ...core.staticHeaders(rel) } }))
    .catch(() => new Response('Not found', { status: 404, headers }));
}
function jsonResponse(status, value, base) {
  return new Response(JSON.stringify(value), { status, headers: { ...base, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

function createWindow() {
  win = new BrowserWindow({
    width: 900, height: 820, minWidth: 380, minHeight: 560,
    title: 'Pomofocus Clone', icon, backgroundColor: '#a84336', show: false,
    webPreferences: {
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      autoplayPolicy: 'no-user-gesture-required',   // alarm must sound when the timer ends
      backgroundThrottling: false                    // keep the timer accurate while minimized
    }
  });
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { win = null; });
  // Keep the app locked to its own origin; send every external link to the system browser.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN)) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.loadURL(`${ORIGIN}/`);
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { label: 'Window', submenu: [
      { label: 'Always on top', type: 'checkbox', checked: false, accelerator: 'CmdOrCtrl+Shift+T', click: item => win && win.setAlwaysOnTop(item.checked) },
      { type: 'separator' },
      ...[['Small', 430, 770], ['Medium', 640, 820], ['Large', 900, 820]].map(([label, w, h]) => ({ label, click: () => win && win.setSize(w, h) })),
      { type: 'separator' },
      { role: 'togglefullscreen' }, { role: 'minimize' }, { role: 'close' }
    ] },
    { label: 'View', submenu: [
      { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' },
      ...(app.isPackaged ? [] : [{ type: 'separator' }, { role: 'reload' }, { role: 'toggleDevTools' }])
    ] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  protocol.handle('app', handleRequest);
  // Only the permissions the app actually uses.
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(permission === 'notifications'));
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => permission === 'notifications');
  buildMenu();
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
