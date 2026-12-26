const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('practikaElectron', {
  isElectron: true,
  print: () => ipcRenderer.invoke('practika:print'),
  getInfo: () => ipcRenderer.invoke('practika:get-info'),
  checkForUpdates: () => ipcRenderer.invoke('practika:check-update'),
  downloadAndInstallUpdate: assetUrl => ipcRenderer.invoke('practika:download-update', assetUrl),
  openReleasePage: url => ipcRenderer.invoke('practika:open-release', url),
  onUpdateProgress: cb => {
    if (typeof cb !== 'function') return () => {};
    const handler = (_event, payload) => cb(payload);
    ipcRenderer.on('practika:update-progress', handler);
    return () => ipcRenderer.removeListener('practika:update-progress', handler);
  },
  onTriggerUpdateCheck: cb => {
    if (typeof cb !== 'function') return () => {};
    const handler = () => cb();
    ipcRenderer.on('practika:trigger-update-check', handler);
    return () => ipcRenderer.removeListener('practika:trigger-update-check', handler);
  }
});
