// Mochi on your desktop: a transparent, click-through window over your screen.
// The window can't see the mouse, so this file watches the real cursor and tells the page.
const { app, BrowserWindow, Tray, Menu, screen, globalShortcut, nativeImage, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

if (!app.requestSingleInstanceLock()) app.quit();

const DEFAULTS = { size: 4, sleepAfter: 6000, sitOnTyping: false, hoodieColor: '#c9b6ff', startAtLogin: false, hidden: false };
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
let settings = { ...DEFAULTS };
try {
  settings = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) };
} catch (e) {}
const save = () => {
  try {
    fs.writeFileSync(settingsFile(), JSON.stringify(settings));
  } catch (e) {}
};

let win = null;
let tray = null;
let hook = null;
let poll = null;
let last = { x: -1, y: -1 };

const config = () => ({
  size: settings.size,
  sleepAfter: settings.sleepAfter,
  sitOnTyping: settings.sitOnTyping,
  hoodieColor: settings.hoodieColor,
});
const send = (ch, ...a) => win && !win.isDestroyed() && win.webContents.send(ch, ...a);

// cursor position in window coordinates
const cursor = () => {
  const p = screen.getCursorScreenPoint();
  const b = win.getBounds();
  return { x: p.x - b.x, y: p.y - b.y };
};

function createWindow() {
  const wa = screen.getPrimaryDisplay().workArea; // work area = above the taskbar
  win = new BrowserWindow({
    x: wa.x,
    y: wa.y,
    width: wa.width,
    height: wa.height,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    focusable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true); // every click goes through to whatever is underneath
  win.loadFile(path.join(__dirname, 'renderer.html'));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  if (!settings.hidden) win.once('ready-to-show', () => win.showInactive());
}

function startWatching() {
  // movement: poll the cursor
  poll = setInterval(() => {
    if (!win || win.isDestroyed()) return;
    const c = cursor();
    if (c.x !== last.x || c.y !== last.y) {
      last = c;
      send('move', c.x, c.y);
    }
  }, 40);

  // clicks and typing: a global mouse/keyboard hook (the optional uiohook-napi module).
  // We only ever pass on "a click happened here" and "a key was pressed", never which key.
  try {
    const { uIOhook } = require('uiohook-napi');
    uIOhook.on('mousedown', () => {
      if (win && !win.isDestroyed()) {
        const c = cursor();
        send('click', c.x, c.y);
      }
    });
    uIOhook.on('keydown', () => settings.sitOnTyping && send('type'));
    uIOhook.start();
    hook = uIOhook;
  } catch (e) {
    console.warn('Global click hook unavailable, use Ctrl+Alt+M to call Mochi:', e.message);
  }
}

const callMochi = () => {
  if (!win) return;
  const c = cursor();
  send('click', c.x, c.y);
};

function apply() {
  save();
  send('config', config());
  app.setLoginItemSettings({ openAtLogin: !!settings.startAtLogin });
  buildMenu();
}

const SIZES = [['Small', 3], ['Medium', 4], ['Large', 6], ['Huge', 9]];
const HOODIES = [['Lavender', '#c9b6ff'], ['Pink', '#ffb3cf'], ['Mint', '#a8e6cf'], ['Sky', '#9ad0ff'], ['Peach', '#ffc8a2'], ['Butter', '#ffe58f']];
const SLEEPS = [['After 6 seconds', 6000], ['After 30 seconds', 30000], ['After 2 minutes', 120000]];
const radio = (list, key) =>
  list.map(([label, v]) => ({
    label,
    type: 'radio',
    checked: settings[key] === v,
    click: () => {
      settings[key] = v;
      apply();
    },
  }));

function buildMenu() {
  const menu = Menu.buildFromTemplate([
    { label: 'Call Mochi to my cursor', accelerator: 'CommandOrControl+Alt+M', click: callMochi },
    {
      label: settings.hidden ? 'Show Mochi' : 'Hide Mochi',
      click: () => {
        settings.hidden = !settings.hidden;
        settings.hidden ? win.hide() : win.showInactive();
        apply();
      },
    },
    { type: 'separator' },
    { label: 'Size', submenu: radio(SIZES, 'size') },
    { label: 'Hoodie colour', submenu: radio(HOODIES, 'hoodieColor') },
    { label: 'Falls asleep', submenu: radio(SLEEPS, 'sleepAfter') },
    {
      label: 'Sit on my typing (keys are never recorded)',
      type: 'checkbox',
      checked: settings.sitOnTyping,
      click: (i) => {
        settings.sitOnTyping = i.checked;
        apply();
      },
    },
    {
      label: 'Start with Windows',
      type: 'checkbox',
      checked: settings.startAtLogin,
      click: (i) => {
        settings.startAtLogin = i.checked;
        apply();
      },
    },
    { type: 'separator' },
    { label: 'Quit Mochi', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
}

app.whenReady().then(() => {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png')).resize({ width: 24, height: 24 });
  tray = new Tray(icon);
  tray.setToolTip('Mochi');
  tray.on('click', callMochi);
  createWindow();
  buildMenu();
  ipcMain.on('ready', () => send('config', config()));
  globalShortcut.register('CommandOrControl+Alt+M', callMochi);
  startWatching();
});

app.on('second-instance', () => callMochi());
app.on('window-all-closed', (e) => e.preventDefault());
app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  clearInterval(poll);
  try {
    hook && hook.stop();
  } catch (e) {}
});
