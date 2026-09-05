import type { Timeline, AssetProbeMetadata } from "@reel-composer/shared-types";

export const IPCChannels = {
  NEW_PROJECT: "project:new",
  OPEN_PROJECT: "project:open",
  SAVE_PROJECT: "project:save",
  EXPORT_PROJECT: "project:export",
  EXPORT_TIMELINE: "export:timeline",
  EXPORT_PROGRESS: "export:progress",
  CANCEL_EXPORT: "export:cancel",
  MEDIA_IMPORT: "media:import",
  PROBE_MEDIA: "media:probe",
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

export interface ExportTimelineRequest {
  timeline: Timeline;
  outputPath: string;
}

export type ExportStatus = "idle" | "exporting" | "completed" | "failed" | "cancelled";

export interface ExportProgressEvent {
  percent: number;
  currentTimeMs: number;
}

export interface ExportTimelineResult {
  success: boolean;
  status: "completed" | "failed" | "cancelled";
  outputPath?: string;
  error?: string;
}

export interface MediaFileInfo {
  path: string;
  name: string;
}

export interface MediaImportResult {
  canceled: boolean;
  files?: MediaFileInfo[];
  error?: string;
}

export interface ProbeMediaResult {
  success: boolean;
  filePath: string;
  metadata?: AssetProbeMetadata;
  error?: string;
}

export interface DesktopAPI {
  newProject: () => Promise<void>;
  openProject: () => Promise<ProjectFileResult>;
  saveProject: (payload: ProjectFilePayload) => Promise<ProjectFileResult>;
  exportProject: (payload: ProjectFilePayload) => Promise<ExportResult>;
  exportTimeline: (request: ExportTimelineRequest) => Promise<ExportTimelineResult>;
  cancelExport: () => void;
  onExportProgress: (callback: (event: ExportProgressEvent) => void) => () => void;
  selectMediaFiles: () => Promise<MediaImportResult>;
  probeMedia: (filePath: string) => Promise<ProbeMediaResult>;
  getMediaUrl: (filePath: string) => string;
}

declare global {
  interface Window {
    desktopAPI: DesktopAPI;
  }
}