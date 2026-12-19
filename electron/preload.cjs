const { contextBridge } = require('electron');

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
});
