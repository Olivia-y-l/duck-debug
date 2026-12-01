const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('duckDesktop', {
  isDesktop: true,
  platform: process.platform,
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
  pickLog: () => ipcRenderer.invoke('pick-log'),
  setPetMood: (payload) => ipcRenderer.send('pet-mood', payload),
  togglePet: (visible) => ipcRenderer.invoke('pet-toggle', visible),
  openProjectFolder: (folder) => ipcRenderer.invoke('open-project-folder', folder),
  focusMain: () => ipcRenderer.send('pet-focus'),
  quit: () => ipcRenderer.send('app-quit'),
  onPetMood: (callback) => {
    ipcRenderer.on('pet:mood', (_event, payload) => callback(payload));
  },
});
