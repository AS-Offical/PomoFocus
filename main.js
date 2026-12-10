/* PomoFocus desktop shell (Windows / macOS / Linux incl. Arch).
 *
 * The UI is the same index.html used in the browser, served from a private app:// scheme
 * (no network port is opened, and the origin is stable so localStorage persists).
 *
 * What makes it feel like an app rather than a web page:
 *   - No menu bar on Windows/Linux (Electron's default File/Edit/View/Window bar is what
 *     looked like browser chrome). macOS keeps its normal global menu, which it requires.
 *   - Native window frame, remembered size/position, proper app identity (name, icon,
 *     taskbar grouping, WM_CLASS) and single-instance behaviour.
 *   - Shortcuts that the removed menu used to carry are handled in the main process.
 *   - Text selection / zoom gestures behave like an app (see preload.js + index.html).
 */
const { app, BrowserWindow, Menu, protocol, shell, session, nativeImage, screen } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const core = require('./core');

const APP_NAME = 'PomoFocus';
const ORIGIN = 'app://pomofocus';
const isMac = process.platform === 'darwin';
const isLinux = process.platform === 'linux';
// Dev tools / reload only when started with `npm run app` (never in an installed build, even one
// that runs on a system-wide Electron where app.isPackaged is false, like the Arch package).
const DEV = !app.isPackaged && process.argv.includes('--dev');

// Identity. Must happen before 'ready'. The Linux WM_CLASS / Wayland app-id become "pomofocus",
// which matches StartupWMClass in the .desktop file so the taskbar groups and shows the right icon.
app.setName('pomofocus');
if (process.platform === 'win32') app.setAppUserModelId('io.github.as-offical.pomofocus');
if (isLinux) {
  app.commandLine.appendSwitch('class', 'pomofocus');          // X11 WM_CLASS (matches StartupWMClass)
  app.setDesktopName('pomofocus.desktop');                      // Wayland app-id -> finds the icon
  // Native Wayland when available (also gives client-side decorations on GNOME), X11 otherwise.
  app.commandLine.appendSwitch('ozone-platform-hint', 'auto');
  app.commandLine.appendSwitch('enable-features', 'WaylandWindowDecorations');
}

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();

let win = null;
const icon = nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png'));

/* ---------- remembered window geometry ---------- */
const DEFAULT_BOUNDS = { width: 900, height: 820 };
const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');
function loadWindowState() {
  try {
    const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    const out = { width: Math.max(380, +s.width || DEFAULT_BOUNDS.width), height: Math.max(560, +s.height || DEFAULT_BOUNDS.height) };
    // Only restore the position if that spot is still on a connected display.
    if (Number.isFinite(s.x) && Number.isFinite(s.y)) {
      const visible = screen.getAllDisplays().some(d => {
        const b = d.workArea;
        return s.x < b.x + b.width - 60 && s.x + out.width > b.x + 60 && s.y >= b.y - 10 && s.y < b.y + b.height - 60;
      });
      if (visible) { out.x = s.x; out.y = s.y; }
    }
    out.maximized = !!s.maximized;
    return out;
  } catch { return { ...DEFAULT_BOUNDS }; }
}
let saveTimer = null;
function saveWindowState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (!win || win.isDestroyed() || win.isFullScreen() || win.isMinimized()) return;
    const maximized = win.isMaximized();
    const b = maximized ? (win.getNormalBounds ? win.getNormalBounds() : win.getBounds()) : win.getBounds();
    try { fs.writeFileSync(stateFile(), JSON.stringify({ ...b, maximized })); } catch { /* non-fatal */ }
  }, 400);
}

/* ---------- app:// protocol ---------- */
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

/* ---------- window ---------- */
function createWindow() {
  const saved = loadWindowState();
  win = new BrowserWindow({
    ...saved,
    minWidth: 380, minHeight: 560,
    title: APP_NAME, icon, backgroundColor: '#a84336', show: false,
    autoHideMenuBar: false,          // there is no menu on Win/Linux at all (see applyMenu)
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      devTools: DEV,
      spellcheck: false,
      autoplayPolicy: 'no-user-gesture-required',   // alarm must sound when the timer ends
      backgroundThrottling: false                    // keep the timer accurate while minimized
    }
  });
  if (!isMac) win.removeMenu();
  if (saved.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { win = null; });
  for (const ev of ['resize', 'move', 'maximize', 'unmaximize']) win.on(ev, saveWindowState);

  const wc = win.webContents;
  wc.setVisualZoomLevelLimits(1, 1).catch(() => {});          // no pinch-zoom; Ctrl +/- still work
  // Keep the app locked to its own origin; send every external link to the system browser.
  wc.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  wc.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN)) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  wc.on('before-input-event', handleShortcut);
  wc.on('context-menu', (_e, params) => {
    // Native cut/copy/paste menu for text fields; nothing for the rest of the UI.
    if (!params.isEditable && !params.selectionText) return;
    Menu.buildFromTemplate(params.isEditable
      ? [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }]
      : [{ role: 'copy' }]).popup({ window: win });
  });
  win.loadURL(`${ORIGIN}/`);
}

/* Shortcuts. On Windows/Linux there is no menu to carry accelerators, so handle them here. */
function handleShortcut(event, input) {
  if (input.type !== 'keyDown' || !win) return;
  const mod = input.control || input.meta;
  const key = input.key.toLowerCase();
  const wc = win.webContents;
  if (input.key === 'F11' || (isMac && input.control && input.meta && key === 'f')) { win.setFullScreen(!win.isFullScreen()); event.preventDefault(); return; }
  if (!mod) return;
  if (input.shift && key === 't') { win.setAlwaysOnTop(!win.isAlwaysOnTop()); event.preventDefault(); return; }
  if (key === '=' || key === '+') { wc.setZoomLevel(Math.min(wc.getZoomLevel() + 0.5, 3)); event.preventDefault(); }
  else if (key === '-' || key === '_') { wc.setZoomLevel(Math.max(wc.getZoomLevel() - 0.5, -3)); event.preventDefault(); }
  else if (key === '0') { wc.setZoomLevel(0); event.preventDefault(); }
  else if (key === 'w' && !isMac) { win.close(); event.preventDefault(); }
  else if (DEV && key === 'r') { wc.reload(); event.preventDefault(); }
  else if (DEV && input.shift && key === 'i') { wc.toggleDevTools(); event.preventDefault(); }
}

/* macOS needs a real global menu (Cmd+C/V/Q, Hide, ...). Windows/Linux get none. */
function applyMenu() {
  if (!isMac) { Menu.setApplicationMenu(null); return; }
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' },
    { role: 'editMenu' },
    { label: 'Window', submenu: [
      { label: 'Always on Top', type: 'checkbox', checked: false, accelerator: 'Cmd+Shift+T', click: item => win && win.setAlwaysOnTop(item.checked) },
      { type: 'separator' },
      ...[['Small', 430, 770], ['Medium', 640, 820], ['Large', 900, 820]].map(([label, w, h]) => ({ label, click: () => win && win.setSize(w, h) })),
      { type: 'separator' },
      { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' },
      { type: 'separator' },
      { role: 'togglefullscreen' }, { role: 'minimize' }, { role: 'zoom' }, { role: 'front' }
    ] }
  ]));
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
if (gotLock) {
  app.whenReady().then(() => {
    protocol.handle('app', handleRequest);
    // Only the permissions the app actually uses.
    session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(permission === 'notifications'));
    session.defaultSession.setPermissionCheckHandler((_wc, permission) => permission === 'notifications');
    if (isMac && app.dock && !app.isPackaged) app.dock.setIcon(icon);
    applyMenu();
    createWindow();
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
}
app.on('window-all-closed', () => { if (!isMac) app.quit(); });
