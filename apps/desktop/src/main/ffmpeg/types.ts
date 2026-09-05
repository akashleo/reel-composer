import type { AssetProbeMetadata, Timeline } from "@reel-composer/shared-types";

/**
 * Metadata returned by FFprobe for a media file.
 * Mirrors AssetProbeMetadata so it can be stored directly on an Asset.
 */
export interface MediaMetadata extends AssetProbeMetadata {}

/**
 * Result of probing a single media file.
 */
export interface ProbeMediaResult {
  success: boolean;
  filePath: string;
  metadata?: MediaMetadata;
  error?: string;
}

/**
 * Progress update emitted during an export.
 */
export interface ExportProgress {
  percent: number;
  currentTimeMs: number;
}

/**
 * Status of an export operation.
 */
export type ExportStatus = "completed" | "failed" | "cancelled";

/**
 * Result of an export operation.
 */
export interface ExportResult {
  success: boolean;
  status: ExportStatus;
  outputPath?: string;
  error?: string;
}

/**
 * Serializable request to export a timeline.
 */
export interface ExportTimelineRequest {
  timeline: Timeline;
  outputPath: string;
}

/**
 * Callback invoked when export progress changes.
 */
export type ExportProgressCallback = (progress: ExportProgress) => void;
