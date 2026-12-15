const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('ASTROVOX_DESKTOP', {
  isDesktop: true,
  platform: process.platform,
});
