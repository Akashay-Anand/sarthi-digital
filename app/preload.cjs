const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("sarthi", {
  converse: (audio) => ipcRenderer.invoke("sarthi:converse", audio),
  pickLetter: () => ipcRenderer.invoke("sarthi:pick-letter"),
  readLetter: () => ipcRenderer.invoke("sarthi:read-letter"),
  openForm: () => ipcRenderer.invoke("sarthi:open-form"),
  answerForm: (audio) => ipcRenderer.invoke("sarthi:answer-form", audio),
  closeForm: () => ipcRenderer.invoke("sarthi:close-form"),
  startGuide: () => ipcRenderer.invoke("sarthi:start-guide"),
  answerGuide: (audio) => ipcRenderer.invoke("sarthi:answer-guide", audio),
  stopGuide: () => ipcRenderer.invoke("sarthi:stop-guide"),
  hasKey: () => ipcRenderer.invoke("sarthi:has-key"),
  saveKey: (key) => ipcRenderer.invoke("sarthi:save-key", key),
  getKey: () => ipcRenderer.invoke("sarthi:get-key"),
  changeKey: () => ipcRenderer.invoke("sarthi:change-key"),
  openSarthi: () => ipcRenderer.invoke("sarthi:open-sarthi"),
  onAlarm: (listener) => ipcRenderer.on("sarthi:alarm", (_event, alarm) => listener(alarm)),
  checkScreen: () => ipcRenderer.invoke("sarthi:check-screen"),
});
