import type { Timeline } from "@reel-composer/shared-types";

export const IPCChannels = {
  NEW_PROJECT: "project:new",
  OPEN_PROJECT: "project:open",
  SAVE_PROJECT: "project:save",
  EXPORT_PROJECT: "project:export",
} as const;

export interface ProjectFilePayload {
  timeline: Timeline;
}

export interface ProjectFileResult {
  canceled: boolean;
  filePath?: string;
  timeline?: Timeline;
  error?: string;
}

export interface ExportResult {
  canceled: boolean;
  outputPath?: string;
  error?: string;
}

export interface DesktopAPI {
  newProject: () => Promise<void>;
  openProject: () => Promise<ProjectFileResult>;
  saveProject: (payload: ProjectFilePayload) => Promise<ProjectFileResult>;
  exportProject: (payload: ProjectFilePayload) => Promise<ExportResult>;
}

declare global {
  interface Window {
    desktopAPI: DesktopAPI;
  }
}