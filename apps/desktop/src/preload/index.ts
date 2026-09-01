import { contextBridge, ipcRenderer } from "electron";
import {
  DesktopAPI,
  IPCChannels,
  ProjectFilePayload,
  ProjectFileResult,
  ExportResult,
} from "../shared/ipc";

const api: DesktopAPI = {
  newProject: () => ipcRenderer.invoke(IPCChannels.NEW_PROJECT),
  openProject: () => ipcRenderer.invoke(IPCChannels.OPEN_PROJECT) as Promise<ProjectFileResult>,
  saveProject: (payload: ProjectFilePayload) =>
    ipcRenderer.invoke(IPCChannels.SAVE_PROJECT, payload) as Promise<ProjectFileResult>,
  exportProject: (payload: ProjectFilePayload) =>
    ipcRenderer.invoke(IPCChannels.EXPORT_PROJECT, payload) as Promise<ExportResult>,
};

contextBridge.exposeInMainWorld("desktopAPI", api);
