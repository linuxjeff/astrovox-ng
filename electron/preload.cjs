const { contextBridge, ipcRenderer } = require('electron');

let desktopVersion = '';
try {
  desktopVersion = String(require('./package.json').version || '').trim();
} catch {
  desktopVersion = '';
}

contextBridge.exposeInMainWorld('ASTROVOX_DESKTOP', {
  isDesktop: true,
  platform: process.platform,
  version: desktopVersion,
  isFullscreen: () => ipcRenderer.invoke('astrovox:get-fullscreen'),
  toggleFullscreen: () => ipcRenderer.invoke('astrovox:toggle-fullscreen'),
  onFullscreenChange: (callback) => {
    const listener = (_event, isFullscreen) => callback(Boolean(isFullscreen));
    ipcRenderer.on('astrovox:fullscreen-changed', listener);
    return () => ipcRenderer.removeListener('astrovox:fullscreen-changed', listener);
  },
});
