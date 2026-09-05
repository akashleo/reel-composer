import { contextBridge, ipcRenderer, IpcRendererEvent } from "electron";
import {
  DesktopAPI,
  IPCChannels,
  ProjectFilePayload,
  ProjectFileResult,
  ExportResult,
  ExportTimelineRequest,
  ExportTimelineResult,
  ExportProgressEvent,
  MediaImportResult,
  ProbeMediaResult,
} from "../shared/ipc";

const api: DesktopAPI = {
  newProject: () => ipcRenderer.invoke(IPCChannels.NEW_PROJECT),
  openProject: () => ipcRenderer.invoke(IPCChannels.OPEN_PROJECT) as Promise<ProjectFileResult>,
  saveProject: (payload: ProjectFilePayload) =>
    ipcRenderer.invoke(IPCChannels.SAVE_PROJECT, payload) as Promise<ProjectFileResult>,
  exportProject: (payload: ProjectFilePayload) =>
    ipcRenderer.invoke(IPCChannels.EXPORT_PROJECT, payload) as Promise<ExportResult>,
  exportTimeline: (request: ExportTimelineRequest) =>
    ipcRenderer.invoke(IPCChannels.EXPORT_TIMELINE, request) as Promise<ExportTimelineResult>,
  cancelExport: () => ipcRenderer.invoke(IPCChannels.CANCEL_EXPORT),
  onExportProgress: (callback: (event: ExportProgressEvent) => void) => {
    const handler = (_event: IpcRendererEvent, data: ExportProgressEvent) => callback(data);
    ipcRenderer.on(IPCChannels.EXPORT_PROGRESS, handler);
    return () => {
      ipcRenderer.removeListener(IPCChannels.EXPORT_PROGRESS, handler);
    };
  },
  selectMediaFiles: () =>
    ipcRenderer.invoke(IPCChannels.MEDIA_IMPORT) as Promise<MediaImportResult>,
  probeMedia: (filePath: string) =>
    ipcRenderer.invoke(IPCChannels.PROBE_MEDIA, filePath) as Promise<ProbeMediaResult>,
  getMediaUrl: (filePath: string) => `reelmedia://open?path=${encodeURIComponent(filePath)}`,
};

contextBridge.exposeInMainWorld("desktopAPI", api);
