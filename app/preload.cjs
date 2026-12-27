const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("sarthi", {
  converse: (audio) => ipcRenderer.invoke("sarthi:converse", audio),
  pickLetter: () => ipcRenderer.invoke("sarthi:pick-letter"),
  readLetter: () => ipcRenderer.invoke("sarthi:read-letter"),
  openForm: () => ipcRenderer.invoke("sarthi:open-form"),
  answerForm: (audio) => ipcRenderer.invoke("sarthi:answer-form", audio),
  closeForm: () => ipcRenderer.invoke("sarthi:close-form"),
  onAlarm: (listener) => ipcRenderer.on("sarthi:alarm", (_event, alarm) => listener(alarm)),
  checkScreen: () => ipcRenderer.invoke("sarthi:check-screen"),
});
