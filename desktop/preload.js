const { contextBridge, ipcRenderer } = require('electron');

// The only thing the page can do: listen for what the main process tells it.
contextBridge.exposeInMainWorld('mochiDesktop', {
  on(channel, cb) {
    if (!['config', 'move', 'click', 'type'].includes(channel)) return;
    ipcRenderer.on(channel, (_e, ...args) => cb(...args));
  },
  ready() {
    ipcRenderer.send('ready');
  },
});
