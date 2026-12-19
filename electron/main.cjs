const { app, BrowserWindow, ipcMain, protocol, net, shell, session } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-webgl');

if (process.platform === 'linux') {
  app.commandLine.appendSwitch('ozone-platform-hint', 'auto');
  if (process.env.APPIMAGE) {
    // Avoid Ubuntu 24.04+/Debian AppArmor unprivileged userns sandbox errors on AppImage launch
    app.commandLine.appendSwitch('no-sandbox');
  }
}

// Keep saves alongside the executable when launched from Windows Portable (.exe)
if (process.env.PORTABLE_EXECUTABLE_DIR) {
  try {
    const portableDataDir = path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'ASTROVOX-data');
    fs.mkdirSync(portableDataDir, { recursive: true });
    app.setPath('userData', portableDataDir);
  } catch {
    // Fall back to default userData directory if launched from a read-only folder
  }
}

function resolveDistDir() {
  const packagedDist = path.join(__dirname, 'dist');
  if (fs.existsSync(packagedDist)) {
    return packagedDist;
  }
  return path.join(__dirname, '..', 'dist');
}

function createMainWindow() {
  const iconPath = path.join(__dirname, 'icon.png');
  const win = new BrowserWindow({
    width: 1366,
    height: 820,
    minWidth: 960,
    minHeight: 600,
    title: 'ASTROVOX NG — Sobrevivência e Construção Espacial em Voxel',
    backgroundColor: '#060913',
    autoHideMenuBar: true,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.setMenuBarVisibility(false);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });

  win.on('enter-full-screen', () => {
    if (!win.isDestroyed()) {
      win.webContents.send('astrovox:fullscreen-changed', true);
    }
  });

  win.on('leave-full-screen', () => {
    if (!win.isDestroyed()) {
      win.webContents.send('astrovox:fullscreen-changed', false);
    }
  });

  win.loadURL('app://astrovox/index.html');
}

app.whenReady().then(() => {
  const distDir = path.resolve(resolveDistDir());

  session.defaultSession.setPermissionCheckHandler((_wc, permission) => {
    return permission === 'pointerLock' || permission === 'fullscreen' || permission === 'clipboard-sanitized-write';
  });
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(
      permission === 'pointerLock' ||
        permission === 'fullscreen' ||
        permission === 'clipboard-sanitized-write',
    );
  });

  protocol.handle('app', (request) => {
    const reqUrl = new URL(request.url);
    let pathname = decodeURIComponent(reqUrl.pathname || '/index.html');
    if (pathname === '/' || pathname === '') {
      pathname = '/index.html';
    }
    const candidate = path.resolve(distDir, '.' + pathname);
    const safeFile =
      candidate.startsWith(distDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()
        ? candidate
        : path.join(distDir, 'index.html');

    return net.fetch(pathToFileURL(safeFile).toString());
  });

  ipcMain.handle('astrovox:get-fullscreen', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    return win ? win.isFullScreen() : false;
  });

  ipcMain.handle('astrovox:toggle-fullscreen', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win) return false;
    const next = !win.isFullScreen();
    win.setFullScreen(next);
    return next;
  });

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
