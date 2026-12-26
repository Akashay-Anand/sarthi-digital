const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("sarthi", {
  converse: (audio) => ipcRenderer.invoke("sarthi:converse", audio),
  checkScreen: () => ipcRenderer.invoke("sarthi:check-screen"),
});
