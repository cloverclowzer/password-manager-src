const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("silly", {
    openVault: (password) => ipcRenderer.invoke("vault:open", password),
    saveVault: (password, entries) => ipcRenderer.invoke("vault:save", password, entries)
});
