import { rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, basename, dirname } from "node:path";
import { randomUUID } from "node:crypto";
import type { Timeline, Track, Clip, Asset } from "@reel-composer/shared-types";
import { getFFmpegPath } from "./ffmpeg-resolver";
import { runProcess, createProgressCallback, type ProcessHandle } from "./process";
import {
  canDirectConcat,
  writeConcatManifest,
  buildDirectConcatArgs,
  buildNormalizeArgs,
  createExportWorkspace,
  type NormalizeInput,
} from "./concat";
import type { ExportProgressCallback, ExportResult, ExportTimelineRequest } from "./types";

let activeExport: {
  handle: ProcessHandle;
  abortController: AbortController;
  workspacePath: string;
} | null = null;

/**
 * Exports a timeline to an MP4 file using FFmpeg.
 *
 * Supports two paths:
 * - Direct concat with stream copy when all source files are compatible.
 * - Normalization/re-encode path when sources differ.
 */
export async function exportTimeline(
  request: ExportTimelineRequest,
  onProgress?: ExportProgressCallback
): Promise<ExportResult> {
  const { timeline, outputPath } = request;

  const videoTrack = findVideoTrack(timeline);
  if (!videoTrack || videoTrack.clips.length === 0) {
    return {
      success: false,
      status: "failed",
      error: "Add at least one video clip before exporting.",
    };
  }

  const inputs = collectExportInputs(timeline, videoTrack);
  if (inputs.length === 0) {
    return {
      success: false,
      status: "failed",
      error: "Add at least one video clip before exporting.",
    };
  }

  const workspacePath = await createExportWorkspace(tmpdir(), randomUUID());
  const abortController = new AbortController();

  try {
    await mkdir(dirname(outputPath), { recursive: true }).catch(() => {
      // Parent directory creation is best-effort; ffmpeg will report real errors.
    });

    activeExport = { handle: null as unknown as ProcessHandle, abortController, workspacePath };

    const probes = inputs.map((input) => input.probe);
    const directConcat = canDirectConcat(probes);

    let result: ExportResult;

    if (directConcat) {
      result = await runDirectConcat(inputs, outputPath, workspacePath, timeline.duration, onProgress);
    } else {
      result = await runNormalizeConcat(inputs, outputPath, timeline, onProgress);
    }

    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Export failed";
    return {
      success: false,
      status: "failed",
      error: isExecutableMissingError(error)
        ? "FFmpeg is not available. Configure FFMPEG_PATH or install FFmpeg for development."
        : message,
    };
  } finally {
    await cleanupWorkspace(workspacePath);
    activeExport = null;
  }
}

function isExecutableMissingError(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    (error as { code: unknown }).code === "ENOENT"
  );
}

/**
 * Cancels the currently running export, if any.
 */
export function cancelExport(): void {
  activeExport?.abortController.abort();
  activeExport?.handle.kill();
}

interface ExportInput {
  filePath: string;
  probe: NonNullable<Asset["probe"]>;
}

function findVideoTrack(timeline: Timeline): Track | undefined {
  return timeline.tracks.find((track) => track.type === "video" && !track.hidden);
}

function collectExportInputs(timeline: Timeline, videoTrack: Track): ExportInput[] {
  const inputs: ExportInput[] = [];

  for (const clip of videoTrack.clips) {
    const asset = timeline.assets.find((a) => a.id === clip.assetId);
    if (!asset || asset.type !== "video" || !asset.probe) {
      continue;
    }
    inputs.push({
      filePath: asset.path,
      probe: asset.probe,
    });
  }

  return inputs;
}

async function runDirectConcat(
  inputs: ExportInput[],
  outputPath: string,
  workspacePath: string,
  totalDurationMs: number,
  onProgress?: ExportProgressCallback
): Promise<ExportResult> {
  const manifestPath = join(workspacePath, "concat.txt");
  await writeConcatManifest(inputs, manifestPath);

  const hasAudio = inputs.some((input) => input.probe.hasAudio);
  const ffmpegPath = await getFFmpegPath();
  const args = buildDirectConcatArgs(manifestPath, outputPath, hasAudio);

  const progressCallback = onProgress
    ? createProgressCallback(totalDurationMs, onProgress)
    : undefined;

  const handle = runProcess(ffmpegPath, args, {
    onProgress: progressCallback,
    signal: activeExport!.abortController.signal,
  });
  activeExport!.handle = handle;

  const { exitCode, stderr } = await handle.result;

  if (activeExport!.abortController.signal.aborted) {
    return {
      success: false,
      status: "cancelled",
    };
  }

  if (exitCode !== 0) {
    return {
      success: false,
      status: "failed",
      error: stderr.trim() || `ffmpeg exited with code ${exitCode}`,
    };
  }

  return {
    success: true,
    status: "completed",
    outputPath,
  };
}

async function runNormalizeConcat(
  inputs: ExportInput[],
  outputPath: string,
  timeline: Timeline,
  onProgress?: ExportProgressCallback
): Promise<ExportResult> {
  const normalizeInputs: NormalizeInput[] = inputs.map((input) => ({
    path: input.filePath,
    durationMs: input.probe.duration,
    hasAudio: input.probe.hasAudio,
  }));

  const ffmpegPath = await getFFmpegPath();
  const args = buildNormalizeArgs({
    inputs: normalizeInputs,
    outputPath,
    width: timeline.width,
    height: timeline.height,
    frameRate: timeline.frameRate,
  });

  const progressCallback = onProgress
    ? createProgressCallback(timeline.duration, onProgress)
    : undefined;

  const handle = runProcess(ffmpegPath, args, {
    onProgress: progressCallback,
    signal: activeExport!.abortController.signal,
  });
  activeExport!.handle = handle;

  const { exitCode, stderr } = await handle.result;

  if (activeExport!.abortController.signal.aborted) {
    return {
      success: false,
      status: "cancelled",
    };
  }

  if (exitCode !== 0) {
    return {
      success: false,
      status: "failed",
      error: stderr.trim() || `ffmpeg exited with code ${exitCode}`,
    };
  }

  return {
    success: true,
    status: "completed",
    outputPath,
  };
}

async function cleanupWorkspace(workspacePath: string): Promise<void> {
  try {
    await rm(workspacePath, { recursive: true, force: true });
  } catch {
    // Best-effort cleanup; don't fail the export because of temp cleanup.
  }
}

/**
 * Extracts a filename from a path.
 * Exported for testing.
 */
export function getOutputFileName(outputPath: string): string {
  return basename(outputPath);
}
