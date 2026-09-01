import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  loadProjectFromFile,
  serializeProject,
  saveProjectToFile,
} from "@reel-composer/state/project";
import {
  IPCChannels,
  ProjectFilePayload,
  ProjectFileResult,
  ExportResult,
} from "../shared/ipc";

let mainWindow: BrowserWindow | null = null;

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
  payload: ProjectFilePayload
): Promise<ExportResult> {
  const focusedWindow = BrowserWindow.getFocusedWindow() ?? mainWindow;

  const { canceled, filePath } = await dialog.showSaveDialog(focusedWindow!, {
    title: "Export Timeline Snapshot",
    defaultPath: "timeline-export.json",
    filters: [{ name: "JSON", extensions: ["json"] }],
  });

  if (canceled || !filePath) {
    return { canceled: true };
  }

  try {
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, serializeProject({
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
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }), "utf-8");

    return {
      canceled: false,
      outputPath: filePath,
    };
  } catch (error) {
    return {
      canceled: false,
      outputPath: filePath,
      error: error instanceof Error ? error.message : "Failed to export project",
    };
  }
}

app.whenReady().then(() => {
  createWindow();

  ipcMain.handle(IPCChannels.NEW_PROJECT, async () => {});
  ipcMain.handle(IPCChannels.OPEN_PROJECT, handleOpenProject);
  ipcMain.handle(IPCChannels.SAVE_PROJECT, handleSaveProject);
  ipcMain.handle(IPCChannels.EXPORT_PROJECT, handleExportProject);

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
