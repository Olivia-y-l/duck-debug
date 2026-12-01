const { app, BrowserWindow, ipcMain, dialog, screen, shell, Menu, Tray, nativeImage } = require('electron');
const { spawn } = require('node:child_process');
const { createWriteStream } = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const os = require('node:os');

const ROOT = path.resolve(__dirname, '..');
const SERVER = path.join(ROOT, 'server.js');
const DATA_DIR = path.join(app.getPath('userData'), 'data');

let serverProcess = null;
let mainWindow = null;
let petWindow = null;
let tray = null;
let port = 0;
let quitting = false;
let lastPetMood = { expression: 'skeptical', line: '代码还活着。', crash: 0, effect: '', badge: '' };

function findFreePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const value = probe.address().port;
      probe.close(() => resolve(value));
    });
  });
}

function portAvailable(value) {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.unref();
    probe.once('error', () => resolve(false));
    probe.once('listening', () => probe.close(() => resolve(true)));
    probe.listen(value, '127.0.0.1');
  });
}

function waitForServer(attempts = 80) {
  return new Promise((resolve, reject) => {
    const tick = (left) => {
      fetch(`http://127.0.0.1:${port}/api/health`)
        .then(() => resolve())
        .catch(() => {
          if (left <= 0) reject(new Error('local server did not start'));
          else setTimeout(() => tick(left - 1), 150);
        });
    };
    tick(attempts);
  });
}

async function startServer() {
  // A stable origin keeps localStorage (sessions, model setting) between
  // launches. Fall back to a random port only if 4175 is occupied.
  const preferred = Number(process.env.DUCK_DESKTOP_PORT || 4175);
  port = (await portAvailable(preferred)) ? preferred : await findFreePort();
  const logFile = path.join(app.getPath('userData'), 'server.log');
  const log = createWriteStream(logFile, { flags: 'a' });
  serverProcess = spawn(process.execPath, [SERVER], {
    cwd: ROOT,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PORT: String(port),
      DUCK_DATA_DIR: DATA_DIR,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  serverProcess.stdout.pipe(log, { end: false });
  serverProcess.stderr.pipe(log, { end: false });
  serverProcess.on('exit', () => {
    serverProcess = null;
  });
  await waitForServer();
}

function createTray() {
  if (tray) return tray;
  let image;
  try {
    image = nativeImage.createFromPath(path.join(__dirname, 'tray.png')).resize({
      width: 16,
      height: 16,
    });
  } catch {
    return null;
  }
  tray = new Tray(image);
  tray.setToolTip('duck-debug');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: '打开工作台',
        click: () => {
          mainWindow?.show();
          mainWindow?.focus();
        },
      },
      {
        label: '显示 / 隐藏宠物',
        click: () => togglePet(),
      },
      { type: 'separator' },
      { label: '退出', click: () => app.quit() },
    ]),
  );
  tray.on('click', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });
  return tray;
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 1080,
    minHeight: 720,
    show: false,
    backgroundColor: '#fbf6ec',
    title: 'duck-debug',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.loadURL(`http://127.0.0.1:${port}/desktop.html`);
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createPetWindow() {
  if (petWindow) return petWindow;
  const display = screen.getPrimaryDisplay();
  const work = display.workArea;
  petWindow = new BrowserWindow({
    width: 260,
    height: 300,
    x: work.x + work.width - 280,
    y: work.y + work.height - 320,
    transparent: true,
    frame: false,
    resizable: false,
    movable: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  petWindow.setAlwaysOnTop(true, 'floating');
  petWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  petWindow.loadURL(`http://127.0.0.1:${port}/pet.html`);
  petWindow.webContents.on('did-finish-load', () => {
    petWindow?.webContents.send('pet:mood', lastPetMood);
  });
  petWindow.once('ready-to-show', () => petWindow.showInactive());
  petWindow.on('closed', () => {
    petWindow = null;
  });
  return petWindow;
}

function togglePet(visible) {
  const win = createPetWindow();
  const next = typeof visible === 'boolean' ? visible : !win.isVisible();
  if (next) win.showInactive();
  else win.hide();
  return next;
}

function broadcastPetMood(payload) {
  lastPetMood = payload;
  if (petWindow && !petWindow.isDestroyed()) {
    petWindow.webContents.send('pet:mood', payload);
  }
}

async function boot() {
  Menu.setApplicationMenu(null);
  try {
    await startServer();
  } catch (error) {
    dialog.showErrorBox('duck-debug 启动失败', String(error.message || error));
    app.quit();
    return;
  }
  createMainWindow();
  createPetWindow();
  createTray();
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(boot);

  app.on('activate', () => {
    if (!mainWindow) createMainWindow();
  });

  app.on('before-quit', () => {
    quitting = true;
    tray?.destroy();
    tray = null;
    if (serverProcess) {
      serverProcess.kill();
      serverProcess = null;
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}

ipcMain.handle('pick-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择一个本地项目文件夹',
    properties: ['openDirectory', 'createDirectory'],
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('pick-log', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择要监听的日志文件',
    properties: ['openFile'],
    filters: [
      { name: 'Logs', extensions: ['log', 'txt', 'out', 'err'] },
      { name: 'All files', extensions: ['*'] },
    ],
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('pet-toggle', (_event, visible) => togglePet(visible));
ipcMain.handle('open-project-folder', (_event, target) => shell.openPath(target));

ipcMain.on('pet-mood', (_event, payload) => broadcastPetMood(payload));
ipcMain.on('pet-focus', () => {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  }
});
ipcMain.on('app-quit', () => app.quit());

module.exports = { ROOT };
