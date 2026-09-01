import { contextBridge, ipcRenderer } from "electron";
const IPCChannels = {
  NEW_PROJECT: "project:new",
  OPEN_PROJECT: "project:open",
  SAVE_PROJECT: "project:save",
  EXPORT_PROJECT: "project:export"
};
const api = {
  newProject: () => ipcRenderer.invoke(IPCChannels.NEW_PROJECT),
  openProject: () => ipcRenderer.invoke(IPCChannels.OPEN_PROJECT),
  saveProject: (payload) => ipcRenderer.invoke(IPCChannels.SAVE_PROJECT, payload),
  exportProject: (payload) => ipcRenderer.invoke(IPCChannels.EXPORT_PROJECT, payload)
};
contextBridge.exposeInMainWorld("desktopAPI", api);
