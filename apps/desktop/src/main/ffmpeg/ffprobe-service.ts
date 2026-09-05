import { runProcess } from "./process";
import type { MediaMetadata, ProbeMediaResult } from "./types";
import { getFFprobePath } from "./ffmpeg-resolver";

export interface FFprobeStream {
  codec_type?: string;
  codec_name?: string;
  width?: number;
  height?: number;
  r_frame_rate?: string;
  avg_frame_rate?: string;
  pix_fmt?: string;
  sample_rate?: string;
  channel_layout?: string;
  duration?: string;
}

export interface FFprobeFormat {
  duration?: string;
}

export interface FFprobeOutput {
  streams?: FFprobeStream[];
  format?: FFprobeFormat;
}

/**
 * Probes a media file using ffprobe and returns normalized metadata.
 * Duration is converted to milliseconds for the domain layer.
 */
export async function probeMedia(filePath: string): Promise<ProbeMediaResult> {
  try {
    const ffprobePath = await getFFprobePath();
    const handle = runProcess(ffprobePath, [
      "-v",
      "error",
      "-print_format",
      "json",
      "-show_streams",
      "-show_format",
      filePath,
    ]);

    const { exitCode, stdout, stderr } = await handle.result;

    if (exitCode !== 0) {
      return {
        success: false,
        filePath,
        error: stderr.trim() || `ffprobe exited with code ${exitCode}`,
      };
    }

    const parsed: FFprobeOutput = JSON.parse(stdout);
    const metadata = normalizeMetadata(parsed);

    return {
      success: true,
      filePath,
      metadata,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown ffprobe error";
    return {
      success: false,
      filePath,
      error: isExecutableMissingError(error)
        ? "FFprobe is not available. Configure FFPROBE_PATH or install FFmpeg for development."
        : message,
    };
  }
}

function isExecutableMissingError(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    (error as { code: unknown }).code === "ENOENT"
  );
}

export function normalizeMetadata(output: FFprobeOutput): MediaMetadata {
  const videoStream = output.streams?.find((s) => s.codec_type === "video");
  const audioStream = output.streams?.find((s) => s.codec_type === "audio");

  const hasVideo = Boolean(videoStream);
  const hasAudio = Boolean(audioStream);

  const durationSeconds = Number.parseFloat(
    output.format?.duration ?? videoStream?.duration ?? "0"
  );
  const durationMs = Number.isFinite(durationSeconds) ? Math.round(durationSeconds * 1000) : 0;

  return {
    duration: durationMs,
    width: videoStream?.width ?? 0,
    height: videoStream?.height ?? 0,
    frameRate: parseFrameRate(videoStream?.r_frame_rate ?? videoStream?.avg_frame_rate ?? "0"),
    videoCodec: videoStream?.codec_name ?? null,
    audioCodec: audioStream?.codec_name ?? null,
    hasVideo,
    hasAudio,
    pixelFormat: videoStream?.pix_fmt ?? null,
    sampleRate: audioStream?.sample_rate ? Number.parseInt(audioStream.sample_rate, 10) : null,
    channelLayout: audioStream?.channel_layout ?? null,
  };
}

function parseFrameRate(rate: string): number {
  if (!rate) return 0;

  const parts = rate.split("/");
  if (parts.length === 2) {
    const numerator = Number.parseFloat(parts[0]);
    const denominator = Number.parseFloat(parts[1]);
    if (denominator === 0) return 0;
    return numerator / denominator;
  }

  const value = Number.parseFloat(rate);
  return Number.isFinite(value) ? value : 0;
}
