'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('gatewayAdmin', {
  getToken: () => ipcRenderer.invoke('gateway:get-admin-token')
});
