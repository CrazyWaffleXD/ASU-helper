const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('practikaElectron', {
  isElectron: true,
  print: () => ipcRenderer.invoke('practika:print')
});
