import { app, BrowserWindow, dialog, ipcMain, net, protocol } from "electron";
import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { basename, dirname, join } from "node:path";
import {
  loadProjectFromFile,
  saveProjectToFile,
} from "@reel-composer/state/project";
import {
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
import {
  probeMedia,
  exportTimeline,
  cancelExport,
  type ExportProgressCallback,
} from "./ffmpeg";

let mainWindow: BrowserWindow | null = null;

function sendExportProgress(progress: ExportProgressEvent): void {
  mainWindow?.webContents.send(IPCChannels.EXPORT_PROGRESS, progress);
}

// Register a custom protocol for serving local media files to the renderer
// without disabling Electron security or exposing raw filesystem access.
protocol.registerSchemesAsPrivileged([
  {
    scheme: "reelmedia",
    privileges: {
      secure: true,
      corsEnabled: true,
      supportFetchAPI: true,
    },
  },
]);

function registerMediaProtocol(): void {
  protocol.handle("reelmedia", (request) => {
    const url = new URL(request.url);
    const filePath = decodeURIComponent(url.searchParams.get("path") ?? "");
    return net.fetch(pathToFileURL(filePath).toString());
  });
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: "#f6f4ef",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }
}

async function handleOpenProject(): Promise<ProjectFileResult> {
  const focusedWindow = BrowserWindow.getFocusedWindow() ?? mainWindow;

  const { canceled, filePaths } = await dialog.showOpenDialog(focusedWindow!, {
    properties: ["openFile"],
    filters: [{ name: "Reel Composer Project", extensions: ["rcproj", "json"] }],
  });

  if (canceled || filePaths.length === 0) {
    return { canceled: true };
  }

  const filePath = filePaths[0];

  try {
    const project = await loadProjectFromFile(filePath);
    return {
      canceled: false,
      filePath,
      timeline: project.timeline,
    };
  } catch (error) {
    return {
      canceled: false,
      filePath,
      error: error instanceof Error ? error.message : "Failed to open project",
    };
  }
}

async function handleSaveProject(
  _event: Electron.IpcMainInvokeEvent,
  payload: ProjectFilePayload
): Promise<ProjectFileResult> {
  const focusedWindow = BrowserWindow.getFocusedWindow() ?? mainWindow;

  const { canceled, filePath } = await dialog.showSaveDialog(focusedWindow!, {
    title: "Save Reel Composer Project",
    defaultPath: "project.rcproj",
    filters: [{ name: "Reel Composer Project", extensions: ["rcproj"] }],
  });

  if (canceled || !filePath) {
    return { canceled: true };
  }

  try {
    const now = Date.now();
    const project = {
      id: payload.timeline.id,
      name: payload.timeline.name,
      timeline: payload.timeline,
      settings: {
        fps: payload.timeline.frameRate,
        width: payload.timeline.width,
        height: payload.timeline.height,
        audioChannels: 2,
        audioSampleRate: 48000,
      },
      createdAt: now,
      updatedAt: now,
    };

    await saveProjectToFile(project, filePath);

    return {
      canceled: false,
      filePath,
      timeline: payload.timeline,
    };
  } catch (error) {
    return {
      canceled: false,
      filePath,
      error: error instanceof Error ? error.message : "Failed to save project",
    };
  }
}

async function handleExportProject(
  _event: Electron.IpcMainInvokeEvent,
  _payload: ProjectFilePayload
): Promise<ExportResult> {
  const focusedWindow = BrowserWindow.getFocusedWindow() ?? mainWindow;

  const { canceled, filePath } = await dialog.showSaveDialog(focusedWindow!, {
    title: "Export Video",
    defaultPath: "output.mp4",
    filters: [{ name: "MP4 Video", extensions: ["mp4"] }],
  });

  if (canceled || !filePath) {
    return { canceled: true };
  }

  return {
    canceled: false,
    outputPath: filePath,
  };
}

async function handleSelectMediaFiles(): Promise<MediaImportResult> {
  const focusedWindow = BrowserWindow.getFocusedWindow() ?? mainWindow;

  const { canceled, filePaths } = await dialog.showOpenDialog(focusedWindow!, {
    properties: ["openFile", "multiSelections"],
    filters: [
      {
        name: "Video Files",
        extensions: ["mp4", "mov", "avi", "mkv", "webm", "flv", "wmv", "m4v", "ts"],
      },
      {
        name: "All Files",
        extensions: ["*"],
      },
    ],
  });

  if (canceled || filePaths.length === 0) {
    return { canceled: true };
  }

  try {
    const files = filePaths.map((filePath) => ({
      path: filePath,
      name: basename(filePath),
    }));

    return {
      canceled: false,
      files,
    };
  } catch (error) {
    return {
      canceled: false,
      error: error instanceof Error ? error.message : "Failed to select media files",
    };
  }
}

async function handleProbeMedia(
  _event: Electron.IpcMainInvokeEvent,
  filePath: string
): Promise<ProbeMediaResult> {
  return probeMedia(filePath);
}

async function handleExportTimeline(
  _event: Electron.IpcMainInvokeEvent,
  request: ExportTimelineRequest
): Promise<ExportTimelineResult> {
  const onProgress: ExportProgressCallback = (progress) => {
    sendExportProgress({
      percent: progress.percent,
      currentTimeMs: progress.currentTimeMs,
    });
  };

  try {
    return await exportTimeline(request, onProgress);
  } catch (error) {
    return {
      success: false,
      status: "failed",
      error: error instanceof Error ? error.message : "Export failed",
    };
  }
}

async function handleCancelExport(): Promise<void> {
  cancelExport();
}

app.whenReady().then(() => {
  registerMediaProtocol();
  createWindow();

  ipcMain.handle(IPCChannels.NEW_PROJECT, async () => {});
  ipcMain.handle(IPCChannels.OPEN_PROJECT, handleOpenProject);
  ipcMain.handle(IPCChannels.SAVE_PROJECT, handleSaveProject);
  ipcMain.handle(IPCChannels.EXPORT_PROJECT, handleExportProject);
  ipcMain.handle(IPCChannels.EXPORT_TIMELINE, handleExportTimeline);
  ipcMain.handle(IPCChannels.CANCEL_EXPORT, handleCancelExport);
  ipcMain.handle(IPCChannels.MEDIA_IMPORT, handleSelectMediaFiles);
  ipcMain.handle(IPCChannels.PROBE_MEDIA, handleProbeMedia);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
